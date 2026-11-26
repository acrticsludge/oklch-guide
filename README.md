# oklch.guide

An interactive field guide to modern CSS color: OKLCH, `color-mix()`, relative color
syntax, the P3 gamut, and contrast (WCAG 2 + APCA). Built with Astro; the tools are plain
ES modules, no UI framework, no third-party requests.

## Develop

```sh
npm install
npm run dev        # http://localhost:4321
npm run build      # static output in dist/
npm run test       # color math unit tests (node:test)
```

## Test the built site

Requires local Chrome (path configured at the top of `test/site.test.js`).

```sh
npm run build
node test/site.test.js               # html-validate + axe + lighthouse
node test/site.test.js --html --axe  # subset, fast
node test/shots.mjs                 # screenshots into reports/shots/
```

Reports land in `reports/` (`html-validate.json`, `axe.json`, `lighthouse.json`,
`lighthouse-summary.json`).

## Deploy

Static output, so `dist/` goes to Cloudflare Pages as-is:

```sh
npx wrangler pages deploy dist --project-name oklch-guide
```

`public/_headers` (copied into `dist/`) carries the CSP, HSTS and caching rules.

## Status

Built and tested locally. Not yet deployed: the Cloudflare MCP and the local
wrangler session both fail authentication in this environment (HTTP 503,
code 10001). Once authenticated:

```sh
npx wrangler pages project create oklch-guide --production-branch main
npx wrangler pages deploy dist --project-name oklch-guide
```

## Layout

```
src/styles/global.css   design tokens and every component style
src/scripts/color.js    the color math (conversions, gamut, WCAG, APCA), unit-tested
src/scripts/*.js        one module per interactive tool
src/components/*.astro  tool shells and explainer sections
test/color.test.js     node:test for the math
test/site.test.js      built-site validator / axe / lighthouse harness
```

## Provenance

- OG card (`public/og.png`): rendered from `src/og.html` by `src/og.js` (local Chrome, 1200x630).
- Favicon: hand-written SVG (`public/favicon.svg`).
- No stock imagery, no fonts, no analytics.
