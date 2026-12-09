import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(
  await fs.readFile(path.join(ROOT, "site-pages.json"), "utf8"),
);
const BASE_URL = manifest.baseUrl.endsWith("/")
  ? manifest.baseUrl
  : manifest.baseUrl + "/";
const base = new URL(BASE_URL);
const pages = (manifest.pages || []).filter((page) => page.public !== false);
const errors = [];
const warnings = [];
let jsonLdBlocksChecked = 0;
let socialImagesChecked = 0;
const read = (file) => fs.readFile(path.join(ROOT, file), "utf8");
const exists = async (file) => {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
};

function attrs(tag) {
  const output = {};
  for (const match of tag.matchAll(
    /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g,
  )) {
    output[match[1].toLowerCase()] = match[2] ?? match[3] ?? "";
  }
  return output;
}
function decodeHtml(value) {
  return String(value ?? "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}
function title(html) {
  const lower = html.toLowerCase();
  const start = lower.indexOf("<title");
  if (start < 0) return "";
  const openEnd = lower.indexOf(">", start);
  const closeStart = lower.indexOf("</title>", openEnd + 1);
  if (openEnd < 0 || closeStart < 0) return "";
  const value = html
    .slice(openEnd + 1, closeStart)
    .replace(/<[^>]*>/g, "")
    .trim();
  return decodeHtml(value);
}
function meta(html, key, type = "name") {
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
    const a = attrs(tag);
    if (a[type] === key) return decodeHtml(a.content || "");
  }
  return "";
}
function canonicalTags(html) {
  return (html.match(/<link\b[^>]*>/gi) || [])
    .map((tag) => ({ tag, attrs: attrs(tag) }))
    .filter((entry) => entry.attrs.rel?.toLowerCase() === "canonical");
}
function alternates(html) {
  return (html.match(/<link\b[^>]*>/gi) || [])
    .map((tag) => attrs(tag))
    .filter((a) => a.rel?.toLowerCase() === "alternate" && a.hreflang);
}
function htmlIds(html) {
  return new Set([
    ...[...html.matchAll(/\bid=["']([^"']+)["']/gi)].map((m) => m[1]),
    ...[...html.matchAll(/\bname=["']([^"']+)["']/gi)].map((m) => m[1]),
  ]);
}
function publicUrl(filePath) {
  const route = filePath
    .replace(/\\/g, "/")
    .replace(/(^|\/)index\.html$/, "$1");
  return new URL(route, BASE_URL).href;
}
function addError(message) {
  errors.push(message);
}

if (
  base.protocol !== "https:" ||
  base.username ||
  base.password ||
  base.search ||
  base.hash
) {
  addError(
    "site-pages.json baseUrl must be an absolute HTTPS production URL without credentials, query parameters or a fragment.",
  );
}

const expectedByLanguage = { en: [], ja: [] };
const htmlByPublicUrl = new Map();
const pagesByPath = new Map();
for (const page of pages) {
  for (const language of ["en", "ja"]) {
    const entry = page[language];
    const file = entry.path;
    pagesByPath.set(file, { page, language, entry });
    const expectedUrl = publicUrl(file);
    const html = await read(file);
    for (const match of html.matchAll(
      /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
    )) {
      try {
        const parsed = JSON.parse(match[1].trim());
        if (!parsed || typeof parsed !== "object") {
          throw new Error("JSON-LD root must be an object or array.");
        }
        jsonLdBlocksChecked++;
      } catch (error) {
        addError(file + ": invalid JSON-LD: " + error.message);
      }
    }

    const socialImages = [
      {
        label: "og:image",
        url: meta(html, "og:image", "property"),
        alt: meta(html, "og:image:alt", "property"),
      },
      {
        label: "twitter:image",
        url: meta(html, "twitter:image"),
        alt: meta(html, "twitter:image:alt"),
      },
    ];
    for (const image of socialImages) {
      if (!image.url) {
        addError(file + ": missing " + image.label + ".");
        continue;
      }
      if (!image.alt) addError(file + ": missing alt text for " + image.label + ".");
      socialImagesChecked++;
      try {
        const imageUrl = new URL(image.url, expectedUrl);
        if (imageUrl.origin === base.origin) {
          if (!imageUrl.pathname.startsWith(base.pathname)) {
            addError(file + ": " + image.label + " leaves the production site base path.");
          } else {
            const relativeImagePath = decodeURIComponent(
              imageUrl.pathname.slice(base.pathname.length),
            );
            const absoluteImagePath = path.resolve(ROOT, relativeImagePath);
            if (
              !absoluteImagePath.startsWith(ROOT + path.sep) ||
              !(await exists(absoluteImagePath))
            ) {
              addError(file + ": " + image.label + " asset does not exist: " + image.url);
            }
          }
        }
      } catch (error) {
        addError(file + ": invalid " + image.label + " URL: " + error.message);
      }
    }
    htmlByPublicUrl.set(expectedUrl, html);
    expectedByLanguage[language].push({ file, expectedUrl, entry });
  }
}

for (const language of ["en", "ja"]) {
  const titles = new Map();
  const descriptions = new Map();
  for (const item of expectedByLanguage[language]) {
    const { file, expectedUrl, entry } = item;
    const html = htmlByPublicUrl.get(expectedUrl);
    const actualTitle = title(html);
    const description = meta(html, "description");
    const canonicals = canonicalTags(html);
    if (actualTitle !== entry.title) addError(file + ": title mismatch.");
    if (!description || description !== entry.description)
      addError(file + ": meta description mismatch.");
    if (description.length < 70 || description.length > 180)
      addError(file + ": description is outside the 70–180 character range.");
    if (titles.has(actualTitle))
      addError(
        language +
          ": duplicate page title for " +
          file +
          " and " +
          titles.get(actualTitle),
      );
    titles.set(actualTitle, file);
    if (descriptions.has(description))
      addError(
        language +
          ": duplicate page description for " +
          file +
          " and " +
          descriptions.get(description),
      );
    descriptions.set(description, file);

    if (canonicals.length !== 1)
      addError(
        file +
          ": expected exactly one canonical link; found " +
          canonicals.length,
      );
    else if (canonicals[0].attrs.href !== expectedUrl)
      addError(
        file +
          ": canonical mismatch. Expected " +
          expectedUrl +
          ", received " +
          canonicals[0].attrs.href,
      );

    const expectedRobots = "index,follow";
    if (meta(html, "robots") !== expectedRobots)
      addError(file + ": robots directive must be " + expectedRobots);
    if (meta(html, "og:title", "property") !== entry.title)
      addError(file + ": og:title does not match page title.");
    if (meta(html, "og:description", "property") !== entry.description)
      addError(file + ": og:description does not match page description.");
    if (meta(html, "og:url", "property") !== expectedUrl)
      addError(file + ": og:url does not match canonical.");
    if (meta(html, "twitter:title") !== entry.title)
      addError(file + ": twitter:title does not match page title.");
    if (meta(html, "twitter:description") !== entry.description)
      addError(file + ": twitter:description does not match page description.");
    if (!meta(html, "twitter:card")) addError(file + ": missing twitter:card.");
    const lang = (html.match(/<html\b[^>]*\blang=["']([^"']+)["']/i) || [])[1];
    if (lang !== language)
      addError(file + ": html lang is " + lang + ", expected " + language);
    if (!html.includes('class="skip-link"'))
      addError(file + ": missing skip navigation link.");
    const main = (html.match(/<main\b[^>]*>/i) || [])[0] || "";
    if (!/\bid=["']main-content["']/i.test(main))
      addError(file + ": main landmark must use id=main-content.");

    const otherEntry = pages.find(
      (candidate) => candidate.id === pagesByPath.get(file).page.id,
    );
    const englishUrl = publicUrl(otherEntry.en.path);
    const japaneseUrl = publicUrl(otherEntry.ja.path);
    const alt = alternates(html);
    const altMap = new Map(alt.map((a) => [a.hreflang, a.href]));
    if (alt.length !== 3 || altMap.size !== 3)
      addError(file + ": expected exactly 3 unique hreflang declarations.");
    if (altMap.get("en") !== englishUrl)
      addError(file + ": hreflang=en does not point to " + englishUrl);
    if (altMap.get("ja") !== japaneseUrl)
      addError(file + ": hreflang=ja does not point to " + japaneseUrl);
    if (altMap.get("x-default") !== englishUrl)
      addError(
        file + ": hreflang=x-default does not point to the English page.",
      );
  }
}

let localLinksChecked = 0;
let localFragmentsChecked = 0;
const allHtml = [...htmlByPublicUrl.entries()];
for (const [currentUrl, html] of allHtml) {
  const sourcePath = new URL(currentUrl).pathname.slice(base.pathname.length);
  const currentFile = sourcePath
    ? sourcePath + (sourcePath.endsWith("/") ? "index.html" : "")
    : "index.html";
  for (const tag of html.match(
    /<(?:a|link|script|img|iframe|source|video|audio|form)\b[^>]*>/gi,
  ) || []) {
    const a = attrs(tag);
    for (const key of ["href", "src", "poster", "action"]) {
      if (!a[key]) continue;
      const raw = a[key].trim();
      if (
        !raw ||
        /^(?:https?:|mailto:|tel:|data:|blob:|javascript:|\/\/)/i.test(raw)
      )
        continue;
      let targetUrl;
      try {
        targetUrl = new URL(raw, currentUrl);
      } catch {
        addError(
          currentFile + ": malformed internal " + key + " reference: " + raw,
        );
        continue;
      }
      if (targetUrl.origin !== base.origin) continue;
      if (!targetUrl.pathname.startsWith(base.pathname)) {
        addError(
          currentFile + ": same-origin URL leaves the site base path: " + raw,
        );
        continue;
      }
      let targetRelative = decodeURIComponent(
        targetUrl.pathname.slice(base.pathname.length),
      );
      if (!targetRelative) targetRelative = "index.html";
      if (targetRelative.endsWith("/")) targetRelative += "index.html";
      const targetFile = path.normalize(targetRelative).replace(/\\/g, "/");
      if (!(await exists(targetFile))) {
        addError(
          currentFile +
            ": broken internal " +
            key +
            " reference " +
            raw +
            " (missing " +
            targetFile +
            ")",
        );
        continue;
      }
      localLinksChecked++;
      if (targetUrl.hash && targetFile.endsWith(".html")) {
        const targetHtml =
          htmlByPublicUrl.get(publicUrl(targetFile)) ||
          (await read(targetFile).catch(() => ""));
        const fragment = decodeURIComponent(targetUrl.hash.slice(1));
        if (targetHtml && !htmlIds(targetHtml).has(fragment))
          addError(
            currentFile +
              ": missing fragment #" +
              fragment +
              " in " +
              targetFile,
          );
        localFragmentsChecked++;
      }
      if (
        targetFile === "ja/index.html" &&
        targetUrl.pathname.endsWith("/ja/index.html")
      ) {
        warnings.push(
          currentFile +
            ": use the directory URL /ja/ instead of /ja/index.html for internal navigation.",
        );
      }
    }
  }
}

const sitemap = await read("sitemap.xml");
if (
  !/^<\?xml\s+version=["']1\.0["']/i.test(sitemap.trim()) ||
  !/<urlset\b[^>]*>/i.test(sitemap) ||
  !/<\/urlset>\s*$/.test(sitemap)
) {
  addError("sitemap.xml is not a complete XML urlset document.");
}
const sitemapUrls = [...sitemap.matchAll(/<loc>([\s\S]*?)<\/loc>/gi)].map((m) =>
  m[1].trim(),
);
const expectedSitemap = expectedByLanguage.en
  .concat(expectedByLanguage.ja)
  .map((item) => item.expectedUrl);
if (new Set(sitemapUrls).size !== sitemapUrls.length)
  addError("sitemap.xml contains duplicate URLs.");
if (sitemapUrls.length !== expectedSitemap.length)
  addError(
    "sitemap.xml has " +
      sitemapUrls.length +
      " URLs; expected " +
      expectedSitemap.length +
      ".",
  );
for (const url of expectedSitemap)
  if (!sitemapUrls.includes(url)) addError("sitemap.xml is missing " + url);
for (const url of sitemapUrls)
  if (!expectedSitemap.includes(url))
    addError("sitemap.xml contains unmanifested URL " + url);

const sitemapEntries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/gi)].map(
  (m) => m[1],
);
const expectedAlternatesByUrl = new Map();
for (const page of pages) {
  const englishUrl = publicUrl(page.en.path);
  const japaneseUrl = publicUrl(page.ja.path);
  const defaultEntry = page[manifest.defaultLanguage || "en"];
  if (!defaultEntry?.path) {
    addError(page.id + ": defaultLanguage does not resolve to a public page.");
    continue;
  }
  const xDefaultUrl = publicUrl(defaultEntry.path);
  for (const url of [englishUrl, japaneseUrl]) {
    expectedAlternatesByUrl.set(url, {
      en: englishUrl,
      ja: japaneseUrl,
      xDefault: xDefaultUrl,
    });
  }
}
for (const entry of sitemapEntries) {
  const loc = (entry.match(/<loc>([\s\S]*?)<\/loc>/i) || [])[1]?.trim();
  const english = (entry.match(/hreflang="en"\s+href="([^"]+)"/i) || [])[1];
  const japanese = (entry.match(/hreflang="ja"\s+href="([^"]+)"/i) || [])[1];
  const xdefault = (entry.match(/hreflang="x-default"\s+href="([^"]+)"/i) ||
    [])[1];
  if (!loc || !english || !japanese || !xdefault)
    addError("sitemap entry is missing loc or a language alternate.");
  else if (![english, japanese, xdefault].includes(loc))
    addError("sitemap entry loc is not one of its language alternates: " + loc);
  else {
    const expected = expectedAlternatesByUrl.get(loc);
    if (!expected) {
      addError("sitemap entry has no matching public manifest route: " + loc);
    } else {
      if (english !== expected.en)
        addError("sitemap hreflang=en mismatch for " + loc);
      if (japanese !== expected.ja)
        addError("sitemap hreflang=ja mismatch for " + loc);
      if (xdefault !== expected.xDefault)
        addError("sitemap hreflang=x-default mismatch for " + loc);
    }
  }
}
const robots = await read("robots.txt");
if (!robots.includes(new URL("sitemap.xml", BASE_URL).href))
  addError("robots.txt does not reference the generated sitemap.");

const result = {
  publicPagePairs: pages.length,
  htmlRoutes: pages.length * 2,
  uniqueTitles: expectedByLanguage.en.length + expectedByLanguage.ja.length,
  canonicalDeclarationsChecked: expectedSitemap.length,
  hreflangDeclarationsChecked: expectedSitemap.length * 3,
  jsonLdBlocksChecked,
  socialImagesChecked,
  sitemapUrls: sitemapUrls.length,
  internalReferencesChecked: localLinksChecked,
  fragmentReferencesChecked: localFragmentsChecked,
  errors: errors.length,
  warnings: warnings.length,
  errorDetails: errors,
  warningDetails: warnings,
};
console.log(JSON.stringify(result, null, 2));
if (errors.length) process.exitCode = 1;
