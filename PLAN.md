# PLAN

## Deliverable

`oklch.guide`: one static page that is both a reference for modern CSS color and a set of working tools. Deployed to Cloudflare Pages, source on GitHub.

## Stack

- **Astro** (user chose "best framework for static sites"): content in `.astro` components, zero client framework, scripts are plain ES modules bundled by Astro at build time.
- Dev-only tooling: `html-validate`, `axe-core` + `puppeteer-core`, `lighthouse`. Nothing runtime ships from npm.
- Output: static HTML, one CSS file, small module JS. No fonts, no third-party requests.

## File tree

```
oklch-guide/
  PLAN.md  PRODUCT.md  DESIGN.md  README.md
  astro.config.mjs  package.json
  public/
    _headers  favicon.svg  og.png  manifest.webmanifest
    robots.txt  sitemap.xml  theme-init.js
  src/
    layouts/Base.astro
    components/  Masthead Footer Picker ContrastChecker PaletteGenerator
                 MixDemo RelativeDemo GamutDemo ModelCompare MathDialog
    pages/       index.astro  404.astro
    styles/      global.css
    scripts/     color.js  picker.js  contrast.js  palette.js
                 mix.js  relative.js  model.js  theme.js  copy.js
  test/color.test.js
  reports/   (validator, axe, lighthouse output)
```

## Decisions

- **Direction:** "the colorimeter": achromatic editorial chrome (paper/ink, hairline rules, mono data layer); color appears only as specimen fields and spectral ribbons. Serif for running prose, mono for data and labels. Rationale in DESIGN.md.
- **All color math in one module** (`color.js`): oklch ↔ sRGB / P3, gamut boundary search, WCAG 2 ratio, APCA Lc. Unit-tested with node:test against known values.
- **No inline styles or inline scripts** so the CSP can stay strict (`script-src 'self'; style-src 'self'`): static colors are classes, dynamic values are set through CSSOM by JS from external modules.
- **Gamut warning is about rendering, not validity:** out-of-gamut `oklch()` is valid CSS; the badge says where it will be clipped and shows the clipped sRGB swatch next to it.
- **Progressive enhancement:** every explainer is complete without JS; tools render fallback content and upgrade.
- **Theme** via `color-scheme` + `light-dark()`, manual override persisted in localStorage, no FOUC via a tiny external init script.
- **Deploy:** GitHub repo via GitHub MCP; Cloudflare Pages project via Cloudflare MCP, deployed by direct upload (`wrangler pages deploy`) because a Git-connected Pages project needs the GitHub App authorized in the Cloudflare dashboard, which an agent cannot do.
