import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://oklch-guide.pages.dev",
  output: "static",
  build: { assets: "_astro", inlineStylesheets: "never" },
  compressHTML: true,
});
