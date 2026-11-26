import test from "node:test";
import assert from "node:assert/strict";
import {
  oklchToSrgb, rgbToOklch, oklchToHex, hexToRgb, parseColor,
  maxChroma, inSrgbGamut, inP3Gamut, wcagRatio, wcagLevel, apcaLc,
  relativeLuminance, cssOklch, rgbToCieLab, cieLabToRgb, rgbToHsl, hslToRgb,
} from "../src/scripts/color.js";

const close = (a, b, eps = 1e-3) =>
  assert.ok(Math.abs(a - b) < eps, `${a} != ${b} (eps ${eps})`);

test("white round-trips: oklch(1 0 0) is #ffffff", () => {
  assert.equal(oklchToHex(1, 0, 0), "#ffffff");
});

test("black round-trips: oklch(0 0 0) is #000000", () => {
  assert.equal(oklchToHex(0, 0, 0), "#000000");
});

test("mid grey is achromatic and round-trips (#808080 is oklch L~0.6, not 0.5)", () => {
  const { l, c } = rgbToOklch(hexToRgb("#808080"));
  close(l, 0.5999, 1e-3);
  close(c, 0, 1e-4);
  assert.equal(oklchToHex(l, 0, 0), "#808080");
});

test("known reference conversion: #ff0000 -> oklch(0.6280 0.2577 29.23)", () => {
  const { l, c, h } = rgbToOklch(hexToRgb("#ff0000"));
  close(l, 0.628, 2e-3);
  close(c, 0.2577, 3e-3);
  close(h, 29.23, 0.1);
});

test("known reference conversion: #00ff00 -> oklch(0.8664 0.2948 142.5)", () => {
  const { l, c, h } = rgbToOklch(hexToRgb("#00ff00"));
  close(l, 0.8664, 2e-3);
  close(c, 0.2948, 3e-3);
  close(h, 142.5, 0.2);
});

test("known reference conversion: #0000ff -> oklch(0.4520 0.3132 264.05)", () => {
  const { l, c, h } = rgbToOklch(hexToRgb("#0000ff"));
  close(l, 0.452, 2e-3);
  close(c, 0.3132, 3e-3);
  close(h, 264.05, 0.2);
});

test("oklch(0.5 0.1 250) is a mid slate blue, verified by round trip", () => {
  const { r, g, b } = oklchToSrgb(0.5, 0.1, 250);
  assert.ok(b > g && g > r, "blue-dominant hue");
  const back = rgbToOklch({ r, g, b });
  close(back.l, 0.5, 1e-4);
  close(back.c, 0.1, 1e-4);
  close(back.h, 250, 0.5);
});

test("round trip srgb -> oklch -> srgb", () => {
  for (const hex of ["#123456", "#e8a13c", "#0b7a5d", "#b46ac9", "#f2ead2"]) {
    const rgb = hexToRgb(hex);
    const { l, c, h } = rgbToOklch(rgb);
    const back = oklchToSrgb(l, c, h);
    close(back.r, rgb.r, 1e-4);
    close(back.g, rgb.g, 1e-4);
    close(back.b, rgb.b, 1e-4);
  }
});

test("gamut: pure chroma limits", () => {
  assert.ok(inSrgbGamut(0.5, 0, 0));
  assert.ok(!inSrgbGamut(0.5, 0.4, 140), "c=0.4 at L=0.5 is outside sRGB");
  assert.ok(!inSrgbGamut(0.5, 0.25, 140), "c=0.25 at L=0.5 is outside sRGB");
  const ms = maxChroma(0.5, 140, "srgb");
  const mp = maxChroma(0.5, 140, "p3");
  assert.ok(ms > 0.1 && ms < 0.25, `srgb max ${ms}`);
  assert.ok(mp > ms, `p3 (${mp}) must exceed srgb (${ms})`);
  assert.ok(inP3Gamut(0.5, mp * 0.999, 140));
  assert.ok(!inP3Gamut(0.5, mp * 1.02, 140));
  assert.ok(inSrgbGamut(0.5, ms * 0.999, 140));
  assert.ok(!inSrgbGamut(0.5, ms * 1.02, 140));
});

test("gamut: boundaries at L=0 and L=1 collapse chroma", () => {
  assert.ok(maxChroma(0, 120, "srgb") < 0.02);
  assert.ok(maxChroma(1, 120, "srgb") < 0.02);
});

test("WCAG: black on white is 21:1", () => {
  close(wcagRatio({ r: 0, g: 0, b: 0 }, { r: 1, g: 1, b: 1 }), 21, 1e-9);
});

test("WCAG: white on white is 1:1", () => {
  close(wcagRatio({ r: 1, g: 1, b: 1 }, { r: 1, g: 1, b: 1 }), 1, 1e-9);
});

test("WCAG: #777 on white is 4.48:1 (MDN example)", () => {
  const ratio = wcagRatio(hexToRgb("#777777"), { r: 1, g: 1, b: 1 });
  close(ratio, 4.48, 0.01);
});

test("WCAG: #767676 on white passes AA at 4.54:1", () => {
  const ratio = wcagRatio(hexToRgb("#767676"), { r: 1, g: 1, b: 1 });
  close(ratio, 4.54, 0.01);
  assert.equal(wcagLevel(ratio), "AA");
});

test("WCAG levels", () => {
  assert.equal(wcagLevel(21), "AAA");
  assert.equal(wcagLevel(4.6), "AA");
  assert.equal(wcagLevel(3.2), "fail");
  assert.equal(wcagLevel(3.2, { large: true }), "AA");
  assert.equal(wcagLevel(4.6, { large: true }), "AAA");
});

test("relative luminance: white is 1, black is 0", () => {
  close(relativeLuminance({ r: 1, g: 1, b: 1 }), 1);
  close(relativeLuminance({ r: 0, g: 0, b: 0 }), 0);
});

test("APCA: black on white is about +106", () => {
  close(apcaLc({ r: 0, g: 0, b: 0 }, { r: 1, g: 1, b: 1 }), 106.04, 0.1);
});

test("APCA: white on black is about -108", () => {
  close(apcaLc({ r: 1, g: 1, b: 1 }, { r: 0, g: 0, b: 0 }), -107.88, 0.1);
});

test("APCA: identical colors are 0", () => {
  assert.equal(apcaLc({ r: 0.4, g: 0.4, b: 0.4 }, { r: 0.4, g: 0.4, b: 0.4 }), 0);
});

test("APCA and WCAG disagree: #777 on white just fails WCAG AA, APCA rates it large-text only", () => {
  const fg = hexToRgb("#777777");
  const bg = { r: 1, g: 1, b: 1 };
  close(wcagRatio(fg, bg), 4.478, 0.01);
  assert.equal(wcagLevel(wcagRatio(fg, bg)), "fail");
  const lc = apcaLc(fg, bg);
  close(lc, 71.1, 0.2);
  assert.ok(lc >= 60 && lc < 75, "passes APCA large-text (60), misses body minimum (75)");
});

test("parseColor: hex, rgb, hsl, oklch, p3", () => {
  const fromHex = parseColor("#ff0000");
  assert.ok(fromHex && Math.abs(fromHex.h - 29.23) < 0.1);
  const fromRgb = parseColor("rgb(255 0 0)");
  close(fromRgb.l, fromHex.l, 1e-9);
  close(fromRgb.c, fromHex.c, 1e-9);
  const fromHsl = parseColor("hsl(0 100% 50%)");
  close(fromHsl.l, fromHex.l, 1e-9);
  const fromOklch = parseColor("oklch(0.628 0.2577 29.23deg)");
  close(fromOklch.l, 0.628);
  const withAlpha = parseColor("oklch(62.8% 0.2577 29.23 / 0.5)");
  close(withAlpha.l, 0.628, 1e-6);
  assert.equal(withAlpha.alpha, 0.5);
  const p3 = parseColor("color(display-p3 1 0 0)");
  assert.ok(p3 && p3.h > 15 && p3.h < 45, "p3 red is a warm red");
});

test("parseColor: rejects garbage", () => {
  for (const bad of ["", "nope", "#12", "rgb(1 2)", "lab(50 0 0)", "oklch(1 0)"]) {
    assert.equal(parseColor(bad), null, bad);
  }
});

test("CIE Lab round trip", () => {
  for (const hex of ["#123456", "#e8a13c", "#0b7a5d"]) {
    const rgb = hexToRgb(hex);
    const lab = rgbToCieLab(rgb);
    const back = cieLabToRgb(lab.L, lab.a, lab.b);
    close(back.r, rgb.r, 1e-4);
    close(back.g, rgb.g, 1e-4);
    close(back.b, rgb.b, 1e-4);
  }
});

test("HSL round trip", () => {
  for (const hex of ["#123456", "#e8a13c", "#0b7a5d", "#b46ac9"]) {
    const rgb = hexToRgb(hex);
    const { h, s, l } = rgbToHsl(rgb);
    const back = hslToRgb(h, s, l);
    close(back.r, rgb.r, 1e-9);
    close(back.g, rgb.g, 1e-9);
    close(back.b, rgb.b, 1e-9);
  }
});

test("CSS hslToRgb matches the classic example: hsl(120 100% 50%) is lime", () => {
  const { r, g, b } = hslToRgb(120, 1, 0.5);
  close(r, 0);
  close(g, 1);
  close(b, 0);
});

test("cssOklch formatting", () => {
  assert.equal(cssOklch(0.628, 0.2577, 29.23), "oklch(0.628 0.2577 29.2)");
  assert.equal(cssOklch(0.7, 0.1, -10), "oklch(0.7 0.1 350)");
  assert.equal(cssOklch(0.7, 0.1, 10, 0.5), "oklch(0.7 0.1 10 / 0.5)");
});
