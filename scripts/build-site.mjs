import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MANIFEST_PATH = path.join(ROOT, "site-pages.json");
const manifest = JSON.parse(await fs.readFile(MANIFEST_PATH, "utf8"));
const BASE_URL = manifest.baseUrl.endsWith("/")
  ? manifest.baseUrl
  : manifest.baseUrl + "/";
const productionBase = new URL(BASE_URL);
if (
  productionBase.protocol !== "https:" ||
  productionBase.username ||
  productionBase.password ||
  productionBase.search ||
  productionBase.hash
) {
  throw new Error(
    "site-pages.json baseUrl must be an absolute HTTPS production URL without credentials, query parameters or a fragment: " +
      BASE_URL,
  );
}
const pages = (manifest.pages || []).filter((page) => page.public !== false);

function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char],
  );
}
function escapeXML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[char],
  );
}
function readAttributes(tag) {
  const attributes = {};
  for (const match of tag.matchAll(
    /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g,
  )) {
    attributes[match[1].toLowerCase()] = match[2] ?? match[3] ?? "";
  }
  return attributes;
}
function getMeta(html, attribute, key) {
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
    const attributes = readAttributes(tag);
    if (attributes[attribute] === key) return attributes.content || "";
  }
  return "";
}
function describeSocialImage(source, language) {
  if (!source) return "";
  let imagePath = source;
  try {
    imagePath = decodeURIComponent(new URL(source, BASE_URL).pathname);
  } catch {
    // Keep the original source string for the conservative filename check.
  }
  const assetPath = imagePath.split("/assets/").pop() || imagePath;
  const isReGeneration = /友人RE|eugene(?:[-_:]?re)/i.test(assetPath);
  const isOriginalGeneration = /友人|eugene/i.test(assetPath);
  if (!isReGeneration && !isOriginalGeneration) return "";
  if (language === "ja") {
    return isReGeneration
      ? "友人REの公式キャラクターイラスト"
      : "友人の公式キャラクターイラスト";
  }
  return isReGeneration
    ? "Official character artwork of 友人RE"
    : "Official character artwork of 友人";
}
function insertBeforeHeadEnd(html, fragment) {
  const index = html.toLowerCase().lastIndexOf("</head>");
  if (index < 0) throw new Error("Missing </head> element.");
  return html.slice(0, index) + fragment + html.slice(index);
}
function removeMeta(html, attribute, key) {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const attrs = readAttributes(tag);
    if (attrs[attribute] === key) html = html.replace(tag, "");
  }
  return html;
}
function setMeta(html, attribute, key, value) {
  html = removeMeta(html, attribute, key);
  const tag =
    "    <meta " +
    attribute +
    '="' +
    escapeHTML(key) +
    '" content="' +
    escapeHTML(value) +
    '" />\n';
  return insertBeforeHeadEnd(html, tag);
}
function removeCanonical(html) {
  const tags = html.match(/<link\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const attrs = readAttributes(tag);
    if (attrs.rel?.toLowerCase() === "canonical") html = html.replace(tag, "");
  }
  return html;
}
function setCanonical(html, url) {
  html = removeCanonical(html);
  return insertBeforeHeadEnd(
    html,
    '    <link rel="canonical" href="' + escapeHTML(url) + '" />\n',
  );
}
function setAlternates(html, englishUrl, japaneseUrl) {
  const tags = html.match(/<link\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const attrs = readAttributes(tag);
    if (attrs.rel?.toLowerCase() === "alternate" && attrs.hreflang)
      html = html.replace(tag, "");
  }
  const links = [
    ["en", englishUrl],
    ["ja", japaneseUrl],
    ["x-default", englishUrl],
  ]
    .map(
      ([lang, href]) =>
        '    <link rel="alternate" hreflang="' +
        lang +
        '" href="' +
        escapeHTML(href) +
        '" />\n',
    )
    .join("");
  return insertBeforeHeadEnd(html, links);
}
function setTitle(html, title) {
  if (!/<title\b[^>]*>[\s\S]*?<\/title>/i.test(html)) {
    return insertBeforeHeadEnd(
      html,
      "    <title>" + escapeHTML(title) + "</title>\n",
    );
  }
  return html.replace(
    /<title\b[^>]*>[\s\S]*?<\/title>/i,
    "<title>" + escapeHTML(title) + "</title>",
  );
}
function setLanguage(html, language) {
  if (/<html\b[^>]*\blang\s*=/i.test(html)) {
    return html.replace(
      /(<html\b[^>]*\blang\s*=\s*)(["'])[^"']*\2/i,
      '$1"' + language + '"',
    );
  }
  return html.replace(/<html\b/i, '<html lang="' + language + '"');
}
function publicUrl(filePath) {
  const route = filePath
    .replace(/\\/g, "/")
    .replace(/(^|\/)index\.html$/, "$1");
  return new URL(route, BASE_URL).href;
}
function validateManifest() {
  const ids = new Set();
  const paths = new Set();
  for (const page of pages) {
    if (!page.id || ids.has(page.id))
      throw new Error("Missing or duplicate page id: " + page.id);
    ids.add(page.id);
    for (const language of ["en", "ja"]) {
      const entry = page[language];
      if (!entry?.path || !entry.title || !entry.description) {
        throw new Error(
          page.id + ": incomplete " + language + " page metadata.",
        );
      }
      if (paths.has(entry.path))
        throw new Error("Duplicate page path: " + entry.path);
      paths.add(entry.path);
      if (entry.description.length < 70 || entry.description.length > 180) {
        throw new Error(
          entry.path +
            ": description length must be 70–180 characters; got " +
            entry.description.length,
        );
      }
    }
  }
}
validateManifest();

const generated = [];
const urls = [];
for (const page of pages) {
  const englishUrl = publicUrl(page.en.path);
  const japaneseUrl = publicUrl(page.ja.path);
  for (const [language, entry] of [
    ["en", page.en],
    ["ja", page.ja],
  ]) {
    const absolutePath = path.join(ROOT, entry.path);
    let html = await fs.readFile(absolutePath, "utf8");
    const canonicalUrl = publicUrl(entry.path);
    html = setLanguage(html, language);
    html = setTitle(html, entry.title);
    html = setMeta(html, "name", "description", entry.description);
    html = setMeta(html, "name", "author", "Ilya Minin");
    html = setMeta(html, "name", "robots", "index,follow");
    html = setMeta(html, "property", "og:type", "website");
    html = setMeta(
      html,
      "property",
      "og:site_name",
      "友人 (Eugene) Voicebank Archive",
    );
    html = setMeta(html, "property", "og:title", entry.title);
    html = setMeta(html, "property", "og:description", entry.description);
    html = setMeta(html, "property", "og:url", canonicalUrl);
    html = setMeta(html, "name", "twitter:card", "summary_large_image");
    html = setMeta(html, "name", "twitter:title", entry.title);
    html = setMeta(html, "name", "twitter:description", entry.description);
    const ogImage = getMeta(html, "property", "og:image");
    const twitterImage = getMeta(html, "name", "twitter:image");
    const ogImageAlt = describeSocialImage(ogImage, language);
    const twitterImageAlt = describeSocialImage(twitterImage, language);
    if (ogImageAlt && !getMeta(html, "property", "og:image:alt")) {
      html = setMeta(html, "property", "og:image:alt", ogImageAlt);
    }
    if (
      twitterImageAlt &&
      !getMeta(html, "name", "twitter:image:alt")
    ) {
      html = setMeta(html, "name", "twitter:image:alt", twitterImageAlt);
    }
    html = setCanonical(html, canonicalUrl);
    html = setAlternates(html, englishUrl, japaneseUrl);
    await fs.writeFile(absolutePath, html, "utf8");
    generated.push({
      path: entry.path,
      language,
      title: entry.title,
      canonical: canonicalUrl,
    });
    urls.push({ url: canonicalUrl, englishUrl, japaneseUrl });
  }
}

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ...urls.map((entry) =>
    [
      "  <url>",
      "    <loc>" + escapeXML(entry.url) + "</loc>",
      '    <xhtml:link rel="alternate" hreflang="en" href="' +
        escapeXML(entry.englishUrl) +
        '" />',
      '    <xhtml:link rel="alternate" hreflang="ja" href="' +
        escapeXML(entry.japaneseUrl) +
        '" />',
      '    <xhtml:link rel="alternate" hreflang="x-default" href="' +
        escapeXML(entry.englishUrl) +
        '" />',
      "  </url>",
    ].join("\n"),
  ),
  "</urlset>",
  "",
].join("\n");
await fs.writeFile(path.join(ROOT, "sitemap.xml"), xml, "utf8");
await fs.writeFile(
  path.join(ROOT, "robots.txt"),
  [
    "User-agent: *",
    "Allow: /",
    "",
    "Sitemap: " + new URL("sitemap.xml", BASE_URL).href,
    "",
  ].join("\n"),
  "utf8",
);

console.log(
  JSON.stringify(
    {
      updatedPages: generated.length,
      languagePairs: pages.length,
      sitemapUrls: urls.length,
      baseUrl: BASE_URL,
    },
    null,
    2,
  ),
);
