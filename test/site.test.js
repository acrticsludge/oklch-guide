/*
 * Test harness: serves dist/, validates HTML, runs axe-core, and runs
 * Lighthouse (mobile, CI mode). Writes JSON results to reports/.
 *
 *   node test/site.test.js [--axe] [--lighthouse] [--html]
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import lighthouse from "lighthouse";
import * as chromeLauncher from "chrome-launcher";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const reports = path.join(root, "reports");
const chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
  ".xml": "application/xml",
  ".txt": "text/plain",
  ".json": "application/json",
};

function serve(port) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    let p = path.join(dist, decodeURIComponent(url.pathname));
    if (p.endsWith(path.sep) || url.pathname.endsWith("/")) p = path.join(p, "index.html");
    if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) {
      const notFound = path.join(dist, "404.html");
      res.writeHead(404, { "content-type": "text/html; charset=utf-8" });
      res.end(fs.existsSync(notFound) ? fs.readFileSync(notFound) : "404");
      return;
    }
    res.writeHead(200, { "content-type": TYPES[path.extname(p)] ?? "application/octet-stream" });
    fs.createReadStream(p).pipe(res);
  });
  return new Promise((resolve) => server.listen(port, () => resolve(server)));
}

const run = { axe: false, lighthouse: false, html: false };
for (const a of process.argv.slice(2)) {
  if (a === "--axe") run.axe = true;
  if (a === "--lighthouse") run.lighthouse = true;
  if (a === "--html") run.html = true;
}
if (!run.axe && !run.lighthouse && !run.html) {
  run.axe = run.lighthouse = run.html = true;
}

fs.mkdirSync(reports, { recursive: true });
const PORT = 4319;
const base = `http://localhost:${PORT}`;
const server = await serve(PORT);
const failures = [];

// A hung page (or a browser that will not exit) must never hang the run.
const watchdog = setTimeout(() => {
  console.error("watchdog: run exceeded 240s, forcing exit");
  process.exit(3);
}, 240_000);
watchdog.unref?.();

let browser;
try {
  if (run.html) {
    const { HtmlValidate } = await import("html-validate");
    const hv = new HtmlValidate({
      extends: ["html-validate:recommended"],
      rules: {
        "no-inline-style": "error",
        "attribute-boolean-style": "off",
        "void-style": "off",
        "no-trailing-whitespace": "off",
      },
    });
    const pages = ["index.html", "404.html"];
    const all = [];
    for (const page of pages) {
      const report = await hv.validateFile(path.join(dist, page));
      all.push({ page, valid: report.valid, messages: report.results.flatMap((r) => r.messages) });
    }
    fs.writeFileSync(path.join(reports, "html-validate.json"), JSON.stringify(all, null, 2));
    for (const r of all) {
      for (const m of r.messages) {
        if (m.severity === 2) failures.push(`html ${r.page}: ${m.ruleId} ${m.message} (line ${m.line})`);
      }
    }
    // CSP guard: no inline scripts or event-handler attributes may ship,
    // because the production policy has no 'unsafe-inline'.
    for (const page of pages) {
      const html = fs.readFileSync(path.join(dist, page), "utf8");
      const inlineScripts = [...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")[^>]*>([\s\S]*?)<\/script>/g)]
        .filter((m) => m[1].trim().length > 0);
      if (inlineScripts.length) failures.push(`csp ${page}: ${inlineScripts.length} inline script(s) would be blocked`);
      const onAttrs = [...html.matchAll(/\son[a-z]+="/g)];
      if (onAttrs.length) failures.push(`csp ${page}: ${onAttrs.length} inline event handler attribute(s)`);
    }

    // Address guard: every absolute URL must point at the deployed host.
    const deployed = "https://oklch-guide.pages.dev";    const files = [...pages, "sitemap.xml", "robots.txt", "manifest.webmanifest"];
    for (const f of files) {
      const text = fs.readFileSync(path.join(dist, f), "utf8");
      for (const m of text.matchAll(/https?:\/\/[a-z0-9.-]+\.[a-z]{2,}/gi)) {
        // cited documentation (MDN, the specs) is allowed; our own addresses are not
        if (/w3\.org|mozilla\.org|schema\.org|github\.com|bottosson|apcacontrast|sitemaps\.org/i.test(m[0])) continue;
        if (!m[0].startsWith(deployed)) failures.push(`address ${f}: ${m[0]} is not on ${deployed}`);
      }
    }

    // Section-number guard: numbers must be non-decreasing down the page,
    // and an intro may share its number with the tool that follows it.
    const pageHtml = fs.readFileSync(path.join(dist, "index.html"), "utf8");
    const numbers = [...pageHtml.matchAll(/<p class="kicker"><b>(\d+)<\/b>/g)].map((m) => parseInt(m[1], 10));
    for (let i = 1; i < numbers.length; i += 1) {
      if (numbers[i] < numbers[i - 1]) failures.push(`order: section ${numbers[i]} follows ${numbers[i - 1]}`);
    }
    const counts = numbers.reduce((acc, n) => ({ ...acc, [n]: (acc[n] ?? 0) + 1 }), {});
    for (const [n, count] of Object.entries(counts)) {
      if (count > 2) failures.push(`order: section ${n} appears ${count} times`);
    }
    console.log("html-validate:", all.map((r) => `${r.page}=${r.valid}`).join(" "));
  }

  const browserInstance = run.axe || run.lighthouse
    ? await puppeteer.launch({ executablePath: chrome, headless: true, protocolTimeout: 30_000 })
    : null;
  browser = browserInstance;

  if (run.axe) {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844 });

    // axe-core is injected directly: the library's internal require.resolve
    // breaks on a project path containing spaces (Windows).
    const axeSource = fs.readFileSync(
      path.join(root, "node_modules", "axe-core", "axe.min.js"),
      "utf8",
    );
    const scan = async (tags) => {
      // settle entrance animations first: axe must judge the resting state,
      // not elements caught mid-fade
      await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))));
      await page.evaluate(axeSource);
      return page.evaluate((t) => window.axe.run(document, { runOnly: { type: "tag", values: t } }), tags);
    };

    await page.goto(`${base}/`, { waitUntil: "load", timeout: 30000 });
    const results = await scan(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]);
    await page.goto(`${base}/404.html`, { waitUntil: "load", timeout: 30000 });
    const notFound = await scan(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]);

    // Progressive enhancement: with JS off the content must still be present
    // in the HTML (axe itself is JS, so it cannot run in this state).
    await page.setJavaScriptEnabled(false);
    await page.goto(`${base}/`, { waitUntil: "load", timeout: 30000 });
    const html = await page.content();
    const required = [
      "oklch picker", "contrast checker", "palette generator",
      "Mixing happens in a chosen space", "Derive, don't duplicate",
      "Not every color can be shown", "Small print",
      "local MINDE", "APCA",
    ];
    for (const needle of required) {
      if (!html.includes(needle)) failures.push(`no-js: missing content "${needle}"`);
    }
    const links = await page.$$eval("a", (as) => as.length);
    console.log(`no-js: ${links} links, ${required.filter((n) => html.includes(n)).length}/${required.length} required passages present`);
    await page.setJavaScriptEnabled(true);

    const summarize = (r) => ({
      url: r.url,
      violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help })),
      passes: r.passes.length,
      incomplete: r.incomplete.map((v) => v.id),
    });
    const out = { home: summarize(results), notFound: summarize(notFound) };
    fs.writeFileSync(path.join(reports, "axe.json"), JSON.stringify(out, null, 2));
    for (const [k, v] of Object.entries(out)) {
      console.log(`axe ${k}: ${v.violations.length} violations, ${v.passes} passes`);
      for (const vio of v.violations) failures.push(`axe ${k}: ${vio.id} (${vio.impact}) on ${vio.nodes} nodes`);
    }
    await page.close();
  }

  if (run.lighthouse) {
    const chromeInst = await chromeLauncher.launch({ chromePath: chrome, chromeFlags: ["--headless=new"] });
    const result = await lighthouse(`${base}/`, {
      port: chromeInst.port,
      output: ["json", "html"],
      logLevel: "error",
      onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
      screenEmulation: { mobile: true, width: 390, height: 844, deviceScaleFactor: 1, disabled: false },
      formFactor: "mobile",
      throttlingMethod: "simulate",
    });
    await chromeInst.kill();
    const cat = result.lhr.categories;
    const scores = Object.fromEntries(Object.entries(cat).map(([k, v]) => [k, Math.round(v.score * 100)]));
    const audits = Object.values(result.lhr.audits)
      .filter((a) => a.score !== null && a.score < 1 && a.scoreDisplayMode !== "informative" && a.scoreDisplayMode !== "notApplicable")
      .map((a) => ({ id: a.id, score: a.score, title: a.title, display: a.displayValue }));
    const metrics = {
      FCP: result.lhr.audits["first-contentful-paint"].displayValue,
      LCP: result.lhr.audits["largest-contentful-paint"].displayValue,
      TBT: result.lhr.audits["total-blocking-time"].displayValue,
      CLS: result.lhr.audits["cumulative-layout-shift"].displayValue,
      SI: result.lhr.audits["speed-index"].displayValue,
    };
    fs.writeFileSync(path.join(reports, "lighthouse.json"), JSON.stringify(result.lhr, null, 2));
    const htmlReport = [result.report].flat().find((r) => typeof r === "string" && r.includes("<html"));
    if (htmlReport) fs.writeFileSync(path.join(reports, "lighthouse.html"), htmlReport);
    console.log("lighthouse:", scores, metrics);
    for (const [k, v] of Object.entries(scores)) {
      if (v < 100) failures.push(`lighthouse ${k}: ${v}`);
    }
    for (const a of audits) failures.push(`lighthouse audit: ${a.id} ${a.display ?? ""}`);
    fs.writeFileSync(path.join(reports, "lighthouse-summary.json"), JSON.stringify({ scores, metrics, audits }, null, 2));
  }

  if (browser) await browser.close();
} finally {
  server.close();
  if (browser?.connected) await browser.close().catch(() => {});
  clearTimeout(watchdog);
}

fs.writeFileSync(path.join(reports, "failures.txt"), failures.join("\n"));
console.log(failures.length ? `\n${failures.length} failure(s):\n` + failures.join("\n") : "\nall checks clean");
process.exit(failures.length ? 1 : 0);
