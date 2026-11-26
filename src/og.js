/*
 * Renders src/og.html to public/og.png at 1200x630 (2x) using local Chrome.
 * Dev tooling only: run `node src/og.js` after changing the card.
 */
import puppeteer from "puppeteer-core";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: ["--force-color-profile=srgb", "--hide-scrollbars"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
await page.goto("file:///" + path.join(here, "og.html").replaceAll("\\", "/"));
await page.screenshot({ path: path.join(here, "..", "public", "og.png"), type: "png" });
await browser.close();
console.log("wrote public/og.png");
