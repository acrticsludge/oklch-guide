# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: plain HTML/CSS/JS with native ES modules, no framework, no bundler, no runtime dependencies. Static output deployable to Cloudflare Pages (build command none, output at repo root).

## Users

*(inferred from the brief)* Frontend engineers, CSS-savvy designers, and design-system authors who have moved past hex/rgb and need one trustworthy place to reason about OKLCH, `color-mix()`, relative color syntax, the P3 gamut, and contrast. They arrive with a specific question ("why does my oklch lightness feel wrong", "is this pair accessible") and want an answer they can copy.

## Product Purpose

An interactive reference for modern CSS color. It teaches the oklch model, perceptual uniformity, mixing, relative color syntax, gamut mapping (sRGB vs Display-P3), and contrast (WCAG 2 and APCA), and gives working tools: a live oklch picker with gamut warnings, a contrast checker, and a palette generator that outputs copyable CSS. Success means a reader leaves with correct mental models and working code.

## Positioning

Tools and explanation live in one page. Every tool computes from the real formulas in the browser, and every claim links to MDN or the spec. No third-party requests, no trackers, tiny payload.

## Operating Context

Read and operate in a browser; static hosting on Cloudflare Pages; content read on desktop and phone; core content must remain readable without JavaScript.

## Capabilities and Constraints

- oklch picker (L, C, H) with live preview, sRGB/P3 gamut warnings.
- Contrast checker with WCAG 2.x ratio and APCA (Lc) scores.
- Palette generator producing copyable CSS (oklch values + color-mix).
- Explainer sections: oklch, color-mix, relative color syntax, P3 gamut, contrast.
- No invented statistics; all numeric claims derived or cited.
- No third-party requests; system font stack.
- Target: Lighthouse 100/100/100/100 mobile, LCP < 1.5s, CLS 0, < 100KB page weight.

## Evidence on Hand

No customer evidence, testimonials, or press exist. Do not fabricate them. The subject matter itself (CSS Color 4/5 spec, MDN, WCAG 2.2, APCA) is the evidence base.

## Product Principles

1. Correctness is the brand: every number shown is computed or cited.
2. Tools and teaching share one page; the tool demonstrates what the text claims.
3. Works without JS for reading; tools enhance.
4. Zero third-party requests; small and fast is part of the pitch.
5. Copyable output: anything the site computes can leave as CSS.

## Accessibility & Inclusion

WCAG 2.2 AA is a hard requirement (keyboard-complete, visible focus, skip link, 24px targets, correct ARIA only where needed), and the site itself practices what it preaches on contrast.
