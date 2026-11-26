/*
 * Captures full-page screenshots of dist/ at desktop and mobile widths for
 * visual review. Writes into reports/shots/.
 */
import puppeteer from "puppeteer-core";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const dist = path.join(process.cwd(), "dist");
const out = path.join(process.cwd(), "reports", "shots");
fs.mkdirSync(out, { recursive: true });

const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json", ".xml": "application/xml" };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  let p = path.join(dist, decodeURIComponent(url.pathname));
  if (url.pathname.endsWith("/")) p = path.join(p, "index.html");
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) {
    res.writeHead(404, { "content-type": "text/html; charset=utf-8" });
    res.end(fs.readFileSync(path.join(dist, "404.html")));
    return;
  }
  res.writeHead(200, { "content-type": TYPES[path.extname(p)] ?? "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(4323, r));

const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});

const views = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];

for (const v of views) {
  const page = await browser.newPage();
  await page.setViewport({ width: v.width, height: v.height });
  await page.goto("http://localhost:4323/", { waitUntil: "load" });
  await page.evaluate(() => { document.documentElement.dataset.theme = "light"; });
  await new Promise((r) => setTimeout(r, 300));
  await page.screenshot({ path: path.join(out, `${v.name}.png`), fullPage: true });
  await page.goto("http://localhost:4323/404.html", { waitUntil: "load" });
  await page.evaluate(() => { document.documentElement.dataset.theme = "light"; });
  await page.screenshot({ path: path.join(out, `${v.name}-404.png`) });
  // dark theme variant
  await page.goto("http://localhost:4323/", { waitUntil: "load" });
  await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
  await new Promise((r) => setTimeout(r, 200));
  await page.screenshot({ path: path.join(out, `${v.name}-dark.png`), fullPage: true });
  await page.close();
}

await browser.close();
server.close();
console.log("screenshots in", out);
