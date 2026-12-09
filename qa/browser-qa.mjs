import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs/promises";

const base = (process.env.BASE_URL || "http://127.0.0.1:4173/").replace(
  /\/?$/,
  "/",
);
const manifest = JSON.parse(
  await fs.readFile(new URL("../site-pages.json", import.meta.url), "utf8"),
);
const publishedBase = manifest.baseUrl.endsWith("/")
  ? manifest.baseUrl
  : manifest.baseUrl + "/";
if (new URL(publishedBase).protocol !== "https:") {
  throw new Error("site-pages.json must provide the HTTPS production base URL.");
}
const publicRoutes = (manifest.pages || [])
  .filter((page) => page.public !== false)
  .flatMap((page) =>
    ["en", "ja"].map((language) => {
      const entry = page[language];
      if (!entry?.path) {
        throw new Error(page.id + ": missing public " + language + " route.");
      }
      const routePath = entry.path.replace(/(^|\/)index\.html$/, "$1");
      return {
        language,
        path: entry.path,
        publishedUrl: new URL(routePath, publishedBase).href,
        localUrl: new URL(routePath, base).href,
      };
    }),
  );
if (
  !publicRoutes.length ||
  new Set(publicRoutes.map((route) => route.publishedUrl)).size !== publicRoutes.length
) {
  throw new Error("site-pages.json must contain unique public route URLs.");
}
const out = process.env.QA_OUTPUT || "qa-artifacts";
await fs.mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true });
const report = {
  baseUrl: base,
  startedAt: new Date().toISOString(),
  routes: [],
  checks: [],
  axe: [],
  screenshots: [],
  failures: [],
  warnings: [],
};

function fail(type, route, viewport, detail) {
  report.failures.push({ type, route, viewport, detail });
}
function slug(url) {
  return (
    new URL(url).pathname
      .replace(new URL(base).pathname, "")
      .replace(/\/$/, "")
      .replace(/\//g, "-")
      .replace(/\.html$/, "") || "home"
  );
}

async function test(url, label, size, audit) {
  const context = await browser.newContext({
    viewport: size,
    isMobile: label !== "desktop",
    hasTouch: label !== "desktop",
  });
  const p = await context.newPage();
  const route = slug(url),
    errors = [],
    jsErrors = [],
    consoleErrors = [],
    failedRequests = [];
  p.on("response", (r) => {
    try {
      if (new URL(r.url()).origin === new URL(base).origin && r.status() >= 400)
        errors.push({ url: r.url(), status: r.status() });
    } catch {}
  });
  p.on("pageerror", (e) => jsErrors.push(e.message));
  p.on("console", (message) => {
    if (message.type() !== "error") return;
    const location = message.location();
    try {
      if (
        !location.url ||
        new URL(location.url).origin === new URL(base).origin
      ) {
        consoleErrors.push({ text: message.text(), location });
      }
    } catch {
      consoleErrors.push({ text: message.text(), location });
    }
  });
  p.on("requestfailed", (request) => {
    try {
      if (new URL(request.url()).origin === new URL(base).origin) {
        failedRequests.push({
          url: request.url(),
          failure: request.failure()?.errorText || "request failed",
        });
      }
    } catch {}
  });
  let res;
  try {
    res = await p.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
    await p.waitForTimeout(300);
    await p.evaluate(() =>
      Promise.race([
        document.fonts?.ready || Promise.resolve(),
        new Promise((r) => setTimeout(r, 2000)),
      ]),
    );
  } catch (e) {
    fail("navigation", route, label, String(e));
    await p.close();
    return;
  }

  const d = await p.evaluate(() => {
    const main = document.querySelector("main"),
      skip = document.querySelector(".skip-link"),
      lang = document.querySelector("a.language-switcher");
    const missingImages = Array.from(document.images)
      .filter((i) => {
        try {
          return (
            new URL(i.src).origin === location.origin &&
            !(i.complete && i.naturalWidth > 0)
          );
        } catch {
          return false;
        }
      })
      .map((i) => i.src);
    const untitledFrames = Array.from(document.querySelectorAll("iframe"))
      .filter((frame) => !(frame.getAttribute("title") || "").trim())
      .map((frame) => frame.src || frame.outerHTML.slice(0, 160));
    const unnamed = Array.from(document.querySelectorAll("a,button"))
      .filter(
        (e) =>
          !(
            (e.innerText || "").trim() ||
            e.getAttribute("aria-label") ||
            e.getAttribute("title") ||
            e.querySelector("img[alt]")?.alt
          ),
      )
      .map((e) => e.outerHTML.slice(0, 160));
    const brokenFragments = Array.from(
      document.querySelectorAll('a[href^="#"]'),
    )
      .map((a) => a.hash)
      .filter(
        (h) =>
          h.length > 1 &&
          !document.getElementById(decodeURIComponent(h.slice(1))),
      );
    return {
      title: document.title,
      description:
        document.querySelector('meta[name="description"]')?.content || "",
      canonicalLinks: Array.from(
        document.querySelectorAll('link[rel="canonical"]'),
      ).map((link) => link.href),
      ogUrl: document.querySelector('meta[property="og:url"]')?.content || "",
      robots: document.querySelector('meta[name="robots"]')?.content || "",
      hreflangs: Array.from(
        document.querySelectorAll('link[rel="alternate"][hreflang]'),
      ).map((link) => ({ lang: link.hreflang, href: link.href })),
      lang: document.documentElement.lang,
      width: document.documentElement.scrollWidth,
      viewport: innerWidth,
      h1: document.querySelectorAll("h1").length,
      main: document.querySelectorAll("main").length,
      mainVisible: !!main && main.getBoundingClientRect().width > 0,
      skip: skip?.getAttribute("href"),
      skipTarget: !!(
        skip?.getAttribute("href") &&
        document.querySelector(skip.getAttribute("href"))
      ),
      languageHref: lang?.getAttribute("href"),
      missingImages,
      untitledFrames,
      unnamed,
      brokenFragments,
    };
  });
  report.checks.push({
    route,
    viewport: label,
    status: res?.status(),
    ...d,
    resourceErrors: errors,
    jsErrors,
    consoleErrors,
    failedRequests,
  });
  if (res?.status() !== 200) fail("http", route, label, res?.status());
  if (!d.title.trim()) fail("title", route, label, "missing title");
  if (d.description.length < 70 || d.description.length > 180)
    fail("meta-description", route, label, d.description.length);
  const currentPath = new URL(url).pathname.slice(
    new URL(base).pathname.length,
  );
  const productionCanonical = new URL(currentPath, publishedBase).href;
  if (
    d.canonicalLinks.length !== 1 ||
    d.canonicalLinks[0] !== productionCanonical
  )
    fail("canonical", route, label, {
      expected: productionCanonical,
      actual: d.canonicalLinks,
    });
  if (d.ogUrl !== productionCanonical)
    fail("og-url", route, label, {
      expected: productionCanonical,
      actual: d.ogUrl,
    });
  if (d.robots !== "index,follow") fail("robots", route, label, d.robots);
  const alternates = Object.fromEntries(
    d.hreflangs.map((item) => [item.lang, item.href]),
  );
  const englishPath = currentPath.replace(/^ja\//, "");
  const expectedEnglish = new URL(englishPath, publishedBase).href;
  const expectedJapanese = new URL("ja/" + englishPath, publishedBase).href;
  if (
    alternates.en !== expectedEnglish ||
    alternates.ja !== expectedJapanese ||
    alternates["x-default"] !== expectedEnglish ||
    d.hreflangs.length !== 3
  ) {
    fail("hreflang", route, label, {
      expectedEnglish,
      expectedJapanese,
      actual: d.hreflangs,
    });
  }
  if (d.h1 !== 1) fail("heading-count", route, label, d.h1);
  if (d.main !== 1 || !d.mainVisible)
    fail("main-landmark", route, label, {
      count: d.main,
      visible: d.mainVisible,
    });
  const expected = new URL(url).pathname.includes("/ja/") ? "ja" : "en";
  if (d.lang !== expected)
    fail("document-language", route, label, { expected, actual: d.lang });
  if (d.skip !== "#main-content" || !d.skipTarget)
    fail("skip-link", route, label, { href: d.skip, target: d.skipTarget });
  if (d.width > size.width + 1)
    fail("horizontal-overflow", route, label, {
      doc: d.width,
      viewport: size.width,
    });
  if (d.missingImages.length)
    fail("broken-local-images", route, label, d.missingImages);
  if (d.untitledFrames.length)
    fail("untitled-iframe", route, label, d.untitledFrames);
  if (d.unnamed.length) fail("unnamed-interactive", route, label, d.unnamed);
  if (d.brokenFragments.length)
    fail("broken-fragments", route, label, d.brokenFragments);
  if (errors.length) fail("resource-errors", route, label, errors);
  if (jsErrors.length) fail("javascript-errors", route, label, jsErrors);
  if (consoleErrors.length) fail("console-errors", route, label, consoleErrors);
  if (failedRequests.length) fail("failed-requests", route, label, failedRequests);

  const shot = out + "/" + route + "-" + label + ".png";
  try {
    await p.screenshot({
      path: shot,
      fullPage: true,
      animations: "disabled",
      timeout: 30000,
    });
    report.screenshots.push(shot);
  } catch (e) {
    report.warnings.push({
      route,
      viewport: label,
      error: "screenshot: " + String(e),
    });
  }

  await p.keyboard.press("Tab");
  const focus = await p.evaluate(() => ({
    href: document.activeElement?.getAttribute?.("href"),
    outline: getComputedStyle(document.activeElement).outlineStyle,
    width: getComputedStyle(document.activeElement).outlineWidth,
  }));
  if (focus.href !== "#main-content")
    fail("first-keyboard-focus", route, label, focus);
  if (focus.outline === "none" || focus.width === "0px")
    fail("focus-indicator", route, label, focus);

  if (d.languageHref) {
    const target = new URL(d.languageHref, url).href;
    try {
      const lr = await p.context().request.get(target, { timeout: 20000 });
      if (lr.status() !== 200)
        fail("language-switch-target", route, label, {
          target,
          status: lr.status(),
        });
    } catch (e) {
      fail("language-switch-target", route, label, {
        target,
        error: String(e),
      });
    }
  } else fail("language-switch-missing", route, label, null);

  if (audit) {
    try {
      const result = await new AxeBuilder({ page: p })
        .exclude("iframe")
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      const findings = result.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        help: v.help,
        nodes: v.nodes
          .slice(0, 10)
          .map((n) => ({ target: n.target, summary: n.failureSummary })),
      }));
      report.axe.push({ route, viewport: label, findings });
      for (const f of findings)
        fail("axe-" + f.impact, route, label, {
          id: f.id,
          help: f.help,
          nodes: f.nodes,
        });
    } catch (e) {
      report.warnings.push({
        route,
        viewport: label,
        error: "axe: " + String(e),
      });
    }
  }
  await p.close();
  await context.close();
}

let ctx,
  xml = "",
  routes = [];
try {
  ctx = await browser.newContext();
  const sr = await ctx.request.get(new URL("sitemap.xml", base).href, {
    timeout: 30000,
  });
  if (!sr.ok()) throw new Error("sitemap HTTP " + sr.status());
  xml = await sr.text();
  const sitemapUrls = [...xml.matchAll(/<loc>\s*(https?:\/\/[^<]+)\s*<\/loc>/g)].map(
    (match) => match[1].trim(),
  );
  const sitemapSet = new Set(sitemapUrls);
  if (sitemapSet.size !== sitemapUrls.length) {
    fail("sitemap-duplicates", "sitemap.xml", "n/a", "duplicate <loc> URLs found");
  }
  const expectedSet = new Set(publicRoutes.map((route) => route.publishedUrl));
  for (const expectedUrl of expectedSet) {
    if (!sitemapSet.has(expectedUrl)) {
      fail("sitemap-missing-route", "sitemap.xml", "n/a", expectedUrl);
    }
  }
  for (const actualUrl of sitemapSet) {
    if (!expectedSet.has(actualUrl)) {
      fail("sitemap-unmanifested-route", "sitemap.xml", "n/a", actualUrl);
    }
  }
  routes = publicRoutes.map((route) => route.localUrl);
} catch (e) {
  fail("sitemap", "sitemap.xml", "n/a", String(e));
} finally {
  if (ctx) await ctx.close();
}

routes = [...new Set(routes)].filter((x) => x.startsWith(base)).sort();
report.routes = routes;
if (routes.length !== publicRoutes.length)
  fail("route-inventory", "sitemap.xml", "n/a", {
    expected: publicRoutes.length,
    actual: routes.length,
  });
for (const url of routes) {
  await test(url, "desktop", { width: 1440, height: 900 }, false);
  await test(url, "mobile-390", { width: 390, height: 844 }, true);
  await test(url, "mobile-360", { width: 360, height: 800 }, false);
  const shortPath = new URL(url).pathname.replace(new URL(base).pathname, "/");
  if (
    [
      "/",
      "/technical.html",
      "/eugene-re.html",
      "/ja/",
      "/ja/technical.html",
      "/ja/eugene-re.html",
    ].includes(shortPath)
  ) {
    await test(url, "mobile-320", { width: 320, height: 740 }, false);
  }
}
report.finishedAt = new Date().toISOString();
report.axeViolationCount = report.axe.reduce(
  (n, a) => n + a.findings.length,
  0,
);
await fs.writeFile(
  out + "/browser-qa-report.json",
  JSON.stringify(report, null, 2),
);
const lines = [
  "# Eugene UTAU browser QA",
  "- Routes: " + routes.length,
  "- Page/viewport checks: " + report.checks.length,
  "- axe scans: " + report.axe.length,
  "- Note: external iframe contents (e.g. YouTube player UI) are excluded from axe; iframe title attributes are checked separately.",
  "- axe violations: " + report.axeViolationCount,
  "- failures: " + report.failures.length,
  "- screenshots: " + report.screenshots.length,
  "",
  "## Failures",
  ...(report.failures.length
    ? report.failures.map(
        (x) =>
          "- " +
          x.type +
          " — " +
          x.route +
          " (" +
          x.viewport +
          "): " +
          JSON.stringify(x.detail),
      )
    : ["- None"]),
  "",
  "## Axe findings",
  ...report.axe.flatMap((a) =>
    a.findings.map(
      (f) => "- " + f.impact + " / " + f.id + " — " + a.route + ": " + f.help,
    ),
  ),
];
await fs.writeFile(out + "/browser-qa-summary.md", lines.join("\n"));
await browser.close();
console.log(
  JSON.stringify(
    {
      routes: routes.length,
      checks: report.checks.length,
      axeScans: report.axe.length,
      axeViolations: report.axeViolationCount,
      failures: report.failures.length,
      screenshots: report.screenshots.length,
    },
    null,
    2,
  ),
);
if (report.failures.length) process.exitCode = 1;
