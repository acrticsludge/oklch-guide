/**
 * color.js: the color math behind oklch.guide.
 * Pure functions, no DOM. Shared by the browser, the Astro build and node:test.
 *
 * Conversions follow CSS Color 4 (oklch), Björn Ottosson's OKLab reference
 * implementation, and the APCA 0.98G-4g reference code.
 */

export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/* ---------------------------------------------------------------- transfer */

export const srgbToLinear = (c) =>
  c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;

export const linearToSrgb = (c) =>
  c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;

/* ------------------------------------------------------------------- oklab */

export function linearSrgbToOklab(r, g, b) {
  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;
  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);
  return {
    L: 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_,
    a: 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_,
    b: 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_,
  };
}

export function oklabToLinearSrgb(L, a, b) {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  return {
    r: 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    b: -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  };
}

/* --------------------------------------------------------------- oklch <-> */

export function oklchToOklab(l, c, h) {
  const rad = (h * Math.PI) / 180;
  return { L: l, a: c * Math.cos(rad), b: c * Math.sin(rad) };
}

export function oklabToOklch({ L, a, b }) {
  const c = Math.hypot(a, b);
  let h = (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { l: L, c, h: c < 1e-6 ? 0 : h };
}

/* ------------------------------------------------------------- xyz bridges */

const XYZ_D65_FROM_LINEAR_SRGB = [
  [0.41239079926595934, 0.357584339383878, 0.1804807884018343],
  [0.21263900587151027, 0.715168678767756, 0.07219231536073371],
  [0.01933081871559182, 0.11919477979462598, 0.9505321522496607],
];

const LINEAR_SRGB_FROM_XYZ_D65 = [
  [3.2409699419045226, -1.537383177570094, -0.4986107602930034],
  [-0.9692436362808796, 1.8759675015077202, 0.04155505740717559],
  [0.05563007969699366, -0.20397695888897652, 1.0569715142428786],
];

const XYZ_D65_FROM_LINEAR_P3 = [
  [0.4865709486482162, 0.26566769316909306, 0.1982172852343625],
  [0.2289745640697488, 0.6917385218365064, 0.079286914093745],
  [0.0, 0.04511338185890264, 1.043944368900976],
];

const LINEAR_P3_FROM_XYZ_D65 = [
  [2.493496911941425, -0.9313836179191239, -0.40271078445071684],
  [-0.8294889695615747, 1.7626640603183463, 0.023624685841943577],
  [0.03584583024378447, -0.07617238926804182, 0.9568845240076872],
];

const mul = (m, [x, y, z]) => [
  m[0][0] * x + m[0][1] * y + m[0][2] * z,
  m[1][0] * x + m[1][1] * y + m[1][2] * z,
  m[2][0] * x + m[2][1] * y + m[2][2] * z,
];

/* --------------------------------------------------------------- to display */

/** oklch -> encoded sRGB {r,g,b} (unclipped, may be outside 0..1). */
export function oklchToSrgbLinear(l, c, h) {
  const { L, a, b } = oklchToOklab(l, c, h);
  return oklabToLinearSrgb(L, a, b);
}

export function oklchToSrgb(l, c, h) {
  const lin = oklchToSrgbLinear(l, c, h);
  return {
    r: linearToSrgb(lin.r),
    g: linearToSrgb(lin.g),
    b: linearToSrgb(lin.b),
  };
}

export function oklchToP3(l, c, h) {
  const lin = oklchToSrgbLinear(l, c, h);
  const xyz = mul(XYZ_D65_FROM_LINEAR_SRGB, [lin.r, lin.g, lin.b]);
  const p3 = mul(LINEAR_P3_FROM_XYZ_D65, xyz);
  return {
    r: linearToSrgb(p3[0]),
    g: linearToSrgb(p3[1]),
    b: linearToSrgb(p3[2]),
  };
}

const inRange = ({ r, g, b }, eps = 1e-4) =>
  r >= -eps && r <= 1 + eps && g >= -eps && g <= 1 + eps && b >= -eps && b <= 1 + eps;

export const inSrgbGamut = (l, c, h) => inRange(oklchToSrgb(l, c, h));
export const inP3Gamut = (l, c, h) => inRange(oklchToP3(l, c, h));

/** Largest chroma reachable at (L, H) inside a gamut. Binary search. */
export function maxChroma(l, h, space = "srgb") {
  const inside = space === "p3" ? inP3Gamut : inSrgbGamut;
  if (!inside(l, 0, h)) return 0;
  let lo = 0;
  let hi = 0.5;
  for (let i = 0; i < 22; i += 1) {
    const mid = (lo + hi) / 2;
    if (inside(l, mid, h)) lo = mid;
    else hi = mid;
  }
  return lo;
}

/**
 * Chroma-reduce (keep L and H) until the color fits the sRGB gamut.
 * This is a simple binary-search mapping, not the local-MINDE algorithm in
 * CSS Color 4; browsers may render out-of-gamut colors differently.
 */
export function toSrgbGamut(l, c, h) {
  if (inSrgbGamut(l, c, h)) return { l, c, h };
  const cmax = maxChroma(clamp(l, 0, 1), h, "srgb");
  return { l: clamp(l, 0, 1), c: cmax, h };
}

/** Per-channel clip, what many browsers do when painting out-of-gamut sRGB. */
export function clipSrgb({ r, g, b }) {
  return { r: clamp(r), g: clamp(g), b: clamp(b) };
}

/* -------------------------------------------------------------------- hex */

export function rgbToHex({ r, g, b }) {
  const to255 = (v) => Math.round(clamp(v) * 255);
  return (
    "#" +
    [to255(r), to255(g), to255(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

export function hexToRgb(hex) {
  let h = String(hex).trim().replace(/^#/, "");
  if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(h)) return null;
  return {
    r: parseInt(h.slice(0, 2), 16) / 255,
    g: parseInt(h.slice(2, 4), 16) / 255,
    b: parseInt(h.slice(4, 6), 16) / 255,
  };
}

export function rgbToOklch({ r, g, b }) {
  const lab = linearSrgbToOklab(srgbToLinear(r), srgbToLinear(g), srgbToLinear(b));
  return oklabToOklch(lab);
}

export function oklchToHex(l, c, h) {
  return rgbToHex(clipSrgb(oklchToSrgb(l, c, h)));
}

/* -------------------------------------------------------------- css values */

const round = (v, p) => {
  const f = 10 ** p;
  return Math.round(v * f) / f;
};

export function cssOklch(l, c, h, alpha) {
  const base = `oklch(${round(clamp(l), 3)} ${round(Math.max(c, 0), 4)} ${round(((h % 360) + 360) % 360, 1)}`;
  return alpha === undefined || alpha >= 1 ? `${base})` : `${base} / ${round(alpha, 2)})`;
}

export function cssP3({ r, g, b }) {
  return `color(display-p3 ${round(clamp(r), 3)} ${round(clamp(g), 3)} ${round(clamp(b), 3)})`;
}

/* ------------------------------------------------------ comparison models */

/** CIE XYZ (D65) from encoded sRGB. */
export function rgbToXyzD65({ r, g, b }) {
  return mul(XYZ_D65_FROM_LINEAR_SRGB, [
    srgbToLinear(r),
    srgbToLinear(g),
    srgbToLinear(b),
  ]);
}

/** CIE Lab (D65 white point). L* 0..100. */
export function rgbToCieLab(rgb) {
  const [x, y, z] = rgbToXyzD65(rgb);
  const white = [0.95047, 1.0, 1.08883];
  const f = (t) =>
    t > (6 / 29) ** 3 ? Math.cbrt(t) : t / (3 * (6 / 29) ** 2) + 4 / 29;
  return {
    L: 116 * f(y / white[1]) - 16,
    a: 500 * (f(x / white[0]) - f(y / white[1])),
    b: 200 * (f(y / white[1]) - f(z / white[2])),
  };
}

/** HSL as CSS defines it: h in degrees, s and l in 0..1. */
export function rgbToHsl({ r, g, b }) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  return { h, s, l };
}

export function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return { r: f(0), g: f(8), b: f(4) };
}

/** CIE Lab (D65) to encoded sRGB, unclipped. */
export function cieLabToRgb(L, a, b) {
  const white = [0.95047, 1.0, 1.08883];
  const fy = (L + 16) / 116;
  const fx = fy + a / 500;
  const fz = fy - b / 200;
  const finv = (t) => (t ** 3 > (6 / 29) ** 3 ? t ** 3 : 3 * (6 / 29) ** 2 * (t - 4 / 29));
  const xyz = [finv(fx) * white[0], finv(fy) * white[1], finv(fz) * white[2]];
  const [r, g, bb] = mul(LINEAR_SRGB_FROM_XYZ_D65, xyz);
  return { r: linearToSrgb(r), g: linearToSrgb(g), b: linearToSrgb(bb) };
}

/* ------------------------------------------------------------------ parsing */

export function parseAngle(v) {
  const m = String(v).trim().match(/^(-?[\d.]+)(deg|grad|rad|turn)?$/);
  if (!m) return NaN;
  const n = parseFloat(m[1]);
  switch (m[2]) {
    case "grad":
      return (n * 360) / 400;
    case "rad":
      return (n * 180) / Math.PI;
    case "turn":
      return n * 360;
    default:
      return n;
  }
}

const num = (v, scale = 1) => {
  const s = String(v).trim();
  if (s.endsWith("%")) return (parseFloat(s) / 100) * scale;
  return parseFloat(s);
};

const splitArgs = (inner) => {
  const [body, alpha] = inner.split("/");
  const parts = body.trim().split(/\s*[, ]\s*|\s+/).filter(Boolean);
  return { parts, alpha: alpha === undefined ? undefined : num(alpha) };
};

/**
 * Parse hex, rgb(), hsl(), oklch() and color(display-p3 ...) into oklch.
 * Returns { l, c, h, alpha } or null. Other CSS functions are rejected.
 */
export function parseColor(input) {
  const s = String(input).trim().toLowerCase();
  if (!s) return null;

  if (s.startsWith("#") || /^[0-9a-f]{3,8}$/.test(s)) {
    const rgb = hexToRgb(s);
    if (!rgb) return null;
    return { ...rgbToOklch(rgb), alpha: 1 };
  }

  const fn = s.match(/^([a-z-]+)\((.*)\)$/);
  if (!fn) return null;
  const [, name, inner] = fn;

  if (name === "rgb" || name === "rgba") {
    const { parts, alpha } = splitArgs(inner);
    if (parts.length < 3) return null;
    const [r, g, b] = parts.map((p) => num(p, 255) / 255);
    return { ...rgbToOklch({ r, g, b }), alpha: alpha ?? 1 };
  }

  if (name === "hsl" || name === "hsla") {
    const { parts, alpha } = splitArgs(inner);
    if (parts.length < 3) return null;
    const h = parseAngle(parts[0]);
    const sat = num(parts[1], 1);
    const light = num(parts[2], 1);
    return { ...rgbToOklch(hslToRgb(h, sat, light)), alpha: alpha ?? 1 };
  }

  if (name === "oklch") {
    const { parts, alpha } = splitArgs(inner);
    if (parts.length < 3) return null;
    const l = num(parts[0]);
    const c = parseFloat(parts[1]);
    const h = parseAngle(parts[2]);
    if ([l, c, h].some(Number.isNaN)) return null;
    return { l, c, h, alpha: alpha ?? 1 };
  }

  if (name === "color") {
    const { parts, alpha } = splitArgs(inner);
    if (parts.length < 4 || parts[0] !== "display-p3") return null;
    const [r, g, b] = parts.slice(1).map((p) => num(p));
    const lin = {
      r: srgbToLinear(r),
      g: srgbToLinear(g),
      b: srgbToLinear(b),
    };
    const xyz = mul(XYZ_D65_FROM_LINEAR_P3, [lin.r, lin.g, lin.b]);
    const s2 = mul(LINEAR_SRGB_FROM_XYZ_D65, xyz);
    const lab = linearSrgbToOklab(s2[0], s2[1], s2[2]);
    return { ...oklabToOklch(lab), alpha: alpha ?? 1 };
  }

  return null;
}

/* ------------------------------------------------------------- contrast ---- */

/** WCAG 2 relative luminance from encoded sRGB. */
export function relativeLuminance({ r, g, b }) {
  return (
    0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b)
  );
}

/** Black or white, whichever is guaranteed to clear 4.5:1 where possible. */
export function inkFor(rgb) {
  // ratio(black) >= 4.5  <=>  Y >= 0.175 ; prefer white above that midpoint
  return relativeLuminance(clipSrgb(rgb)) > 0.175 ? "#111111" : "#ffffff";
}

export function wcagRatio(fg, bg) {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

export function wcagLevel(ratio, { large = false } = {}) {
  if (large) return ratio >= 4.5 ? "AAA" : ratio >= 3 ? "AA" : "fail";
  return ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : "fail";
}

/* APCA 0.98G-4g, as published at git.apcacontrast.com. Y uses a simple 2.4 exponent. */
const APCA = {
  mainTRC: 2.4,
  normBG: 0.56,
  normTXT: 0.57,
  revTXT: 0.62,
  revBG: 0.65,
  blkThrs: 0.022,
  blkClmp: 1.414,
  scaleBoW: 1.14,
  scaleWoB: 1.14,
  loBoWoffset: 0.027,
  loWoBoffset: 0.027,
  loClip: 0.1,
  deltaYmin: 0.0005,
};

function apcaY({ r, g, b }) {
  const t = APCA.mainTRC;
  return 0.2126729 * r ** t + 0.7151522 * g ** t + 0.072175 * b ** t;
}

/** APCA lightness contrast Lc. Positive: dark text on light. Negative: light on dark. */
export function apcaLc(text, bg) {
  let txtY = apcaY(text);
  let bgY = apcaY(bg);
  if (txtY < APCA.blkThrs) txtY += (APCA.blkThrs - txtY) ** APCA.blkClmp;
  if (bgY < APCA.blkThrs) bgY += (APCA.blkThrs - bgY) ** APCA.blkClmp;
  if (Math.abs(bgY - txtY) < APCA.deltaYmin) return 0;
  let out;
  if (bgY > txtY) {
    const sapc = (bgY ** APCA.normBG - txtY ** APCA.normTXT) * APCA.scaleBoW;
    out = sapc < APCA.loClip ? 0 : sapc - APCA.loBoWoffset;
  } else {
    const sapc = (bgY ** APCA.revBG - txtY ** APCA.revTXT) * APCA.scaleWoB;
    out = sapc > -APCA.loClip ? 0 : sapc + APCA.loWoBoffset;
  }
  return out * 100;
}

export function apcaLevel(lc) {
  const a = Math.abs(lc);
  if (a >= 90) return "body, fluent";
  if (a >= 75) return "body, min";
  if (a >= 60) return "large text";
  if (a >= 45) return "headline";
  if (a >= 30) return "non-text";
  if (a >= 15) return "disabled";
  return "unusable";
}
