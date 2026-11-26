/*
 * Model comparison: HSL vs CIE Lab vs OKLCH for the same hue and lightness,
 * plus per-model lightness ramps.
 */
import {
  rgbToHsl, rgbToCieLab, oklchToSrgb, rgbToOklch, rgbToHex, cssOklch, clipSrgb,
  hslToRgb, cieLabToRgb,
} from "./color.js";

const root = document.querySelector("[data-model]");
if (root) {
  const $ = (sel) => root.querySelector(sel);
  const hue = $("#md-hue");
  const hueOut = $("#md-hue-out");
  const light = $("#md-light");
  const lightOut = $("#md-light-out");
  const cells = {
    hsl: $("#md-hsl"),
    lab: $("#md-lab"),
    oklch: $("#md-oklch"),
    sHsl: $("#md-s-hsl"),
    sLab: $("#md-s-lab"),
    sOklch: $("#md-s-oklch"),
  };
  const ramps = $("#md-ramps");

  /* The one color all three models describe, fixed as sRGB so the swatches agree. */
  const color = (l, h) => clipSrgb(oklchToSrgb(l, 0.12, h));

  /* Paint a range input's track as a gradient of the values it walks through. */
  function paintTrack(input, stops) {
    input.dataset.painted = "";
    input.style.background = `linear-gradient(to right, ${stops.join(", ")})`;
    input.style.height = "0.6rem";
    input.style.borderRadius = "2px";
    input.style.border = "1px solid var(--rule)";
  }

  function paintTracks() {
    const h = parseFloat(hue.value);
    const l = parseFloat(light.value);
    const hueStops = Array.from({ length: 13 }, (_, i) => rgbToHex(clipSrgb(oklchToSrgb(l, 0.12, i * 30))));
    paintTrack(hue, hueStops);
    const lightStops = Array.from({ length: 13 }, (_, i) => rgbToHex(clipSrgb(oklchToSrgb(i / 12, 0.12, h))));
    paintTrack(light, lightStops);
  }

  function render() {
    const h = parseFloat(hue.value);
    const l = parseFloat(light.value);
    hueOut.textContent = `${h}°`;
    lightOut.textContent = l.toFixed(2);
    paintTracks();

    const rgb = color(l, h);
    const hsl = rgbToHsl(rgb);
    const lab = rgbToCieLab(rgb);
    const okl = rgbToOklch(rgb);

    cells.hsl.textContent = `hsl(${hsl.h.toFixed(0)} ${(hsl.s * 100).toFixed(0)}% ${(hsl.l * 100).toFixed(0)}%)`;
    cells.lab.textContent = `lab(${lab.L.toFixed(1)} ${lab.a.toFixed(1)} ${lab.b.toFixed(1)})`;
    cells.oklch.textContent = cssOklch(okl.l, okl.c, okl.h);

    const hex = rgbToHex(rgb);
    for (const el of [cells.sHsl, cells.sLab, cells.sOklch]) {
      el.style.background = hex;
    }

    ramps.querySelectorAll(".cmp-row:not(.cmp-head)").forEach((r) => r.remove());
    const row = document.createElement("div");
    row.className = "cmp-row";
    const label = document.createElement("span");
    label.textContent = "ramp";
    row.append(label);

    const n = 10;
    const models = [
      (t) => hslToRgb(hsl.h, hsl.s, 0.05 + t * 0.9),
      (t) => cieLabToRgb(5 + t * 92, lab.a, lab.b),
      (t) => oklchToSrgb(0.05 + t * 0.9, 0.12, h),
    ];
    for (const fn of models) {
      const cell = document.createElement("div");
      cell.style.background = `linear-gradient(to right, ${Array.from({ length: n }, (_, i) =>
        rgbToHex(clipSrgb(fn(i / (n - 1)))),
      ).join(", ")})`;
      row.append(cell);
    }
    ramps.append(row);
  }

  hue.addEventListener("input", render);
  light.addEventListener("input", render);
  render();
}
