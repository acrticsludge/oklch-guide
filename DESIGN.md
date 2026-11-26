# Design

## Rationale (5 lines)

1. **The colorimeter.** A color reference is judged by the colors it shows, so the chrome is deliberately achromatic: warm near-paper and near-ink neutrals, hairline rules, mono data labels. Saturation appears only in specimen fields and spectral ribbons, so every colored thing on screen is content, never brand decoration.
2. **Type carries the hierarchy, not color.** A serif for running prose (readable at length), mono for every number, label and code token (the substance of the page), system sans only for tool annotations. Fluid `clamp()` scale with a tight tracking on display sizes.
3. **Edge-to-edge specimen fields.** Swatches, spectra and gamut fields are full-bleed blocks inside ruled containers; tools read as instruments on a page, not cards floating on a background.
4. **Tools mirror the math.** Every readout (oklch, hex, P3, max chroma, WCAG ratio, APCA Lc) is computed from the tested module `src/scripts/color.js`, never hardcoded, so the page cannot drift from its own claims.
5. **Light and dark are equal citizens.** `light-dark()` plus `color-scheme`, a manual toggle that persists, and no first-paint flash; contrast holds in both themes and `prefers-contrast: more` thickens the rules.

## Tokens (source of truth: `src/styles/global.css`, `@layer tokens`)

### Color
Chrome is near-achromatic (chroma ≤ 0.006). Functional signal colors carry meaning, not mood.

| Token | Light | Dark | Role |
|---|---|---|---|
| `--paper` | `oklch(0.985 0.002 90)` | `oklch(0.155 0.004 270)` | page ground |
| `--paper-2` | `oklch(0.962 0.003 90)` | `oklch(0.19 0.005 270)` | raised / hover |
| `--paper-3` | `oklch(0.93 0.004 90)` | `oklch(0.235 0.006 270)` | pressed |
| `--ink` | `oklch(0.22 0.006 270)` | `oklch(0.94 0.004 90)` | primary text |
| `--ink-2` | `oklch(0.42 0.006 270)` | `oklch(0.76 0.005 90)` | secondary text |
| `--ink-3` | `oklch(0.56 0.006 270)` | `oklch(0.62 0.005 90)` | labels, faint |
| `--rule` | `oklch(0.84 0.004 270)` | `oklch(0.32 0.006 270)` | hairline border |
| `--ok / --warn / --bad` | L 0.48-0.5, C 0.12-0.16 | L 0.8-0.84 | gamut/contrast status |
| `--accent` | `oklch(0.32 0.09 260)` | `oklch(0.85 0.1 260)` | reserved, links stay ink |

### Type
- Serif: `"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif` (prose).
- Mono: `ui-monospace, "SF Mono", Menlo, Consolas, monospace` (data, labels, code).
- Sans: `system-ui, …` (only `.tool-head p` annotations).
- Scale: `--step--1 … --step-5`, fluid via `clamp()`. Display headings `--step-4/5` with `letter-spacing: -0.03em`.

### Space, shape, motion
- `--space-3xs … --space-2xl` (0.25rem → 7rem). Sections separated by `--space-xl` with a hairline.
- `--radius: 0.25rem`; instruments are square-cornered, only buttons/badges soften.
- Motion is minimal: 120ms background transitions, smooth scroll (disabled under `prefers-reduced-motion`).

## Layout
- Single page, `--page` max 76rem, single column of sections; tools split into two columns at ≥ 52rem via `container`-free media queries.
- Sticky masthead with section jump links; skip link; footer with source links.

## Component vocabulary
- `.tool`: ruled container with a mono title head and a body; the page's instrument.
- `.swatch--split`: sRGB vs Display-P3 halves, labelled with hex / gamut state.
- `.readouts`: a `<dl>` grid of labelled numeric outputs.
- `.compare`: model/model/space comparison rows (HSL / Lab / OKLCH).
- `.chip`: paper label on a colored field (contrast guaranteed by construction).
- `.badge[data-tone]`: status pills, always with text, never color alone.

## Rules
- No inline `style` attributes in authored markup; static colors are classes, dynamic values are set via CSSOM by external modules (CSP: no `unsafe-inline`).
- Every number shown is computed or cited; no decorative statistics.
- Color never carries meaning alone (badges have text, rows have labels).
