/*
 * Picker: three sliders + a text field driving one oklch color.
 * All colors are applied through CSSOM (element.style) so the page needs no
 * inline style attributes and the CSP can stay strict.
 */
import {
  oklchToSrgb, oklchToP3, cssOklch, cssP3, maxChroma, inSrgbGamut,
  inP3Gamut, oklchToHex, parseColor, inkFor,
} from "./color.js";

const root = document.querySelector("[data-picker]");
if (root) {
  const $ = (sel) => root.querySelector(sel);
  const sliders = { l: $("#pk-l"), c: $("#pk-c"), h: $("#pk-h") };
  const outs = { l: $("#pk-l-out"), c: $("#pk-c-out"), h: $("#pk-h-out") };
  const text = $("#pk-text");
  const badge = $("#pk-gamut");
  const fitBtn = $("#pk-fit");
  const swatchSrgb = $("#pk-swatch-srgb");
  const swatchP3 = $("#pk-swatch-p3");
  const css = $("#pk-css");
  const hex = $("#pk-hex");
  const hueOut2 = $("#pk-hue");
  const p3Out = $("#pk-p3");
  const maxc = $("#pk-maxc");
  const maxp3 = $("#pk-maxp3");

  const state = {
    l: parseFloat(root.dataset.l),
    c: parseFloat(root.dataset.c),
    h: parseFloat(root.dataset.h),
  };

  const fmt = {
    l: (v) => v.toFixed(3),
    c: (v) => v.toFixed(3),
    h: (v) => `${Math.round(v)}°`,
  };

  /* Slider tracks are gradients in oklch, generated as data once. */
  function paintTracks() {
    const stops = (axis) => {
      const n = 12;
      const parts = [];
      for (let i = 0; i <= n; i += 1) {
        const t = i / n;
        const v = axis === "h" ? t * 360 : axis === "l" ? t : t * 0.37;
        parts.push(cssOklch(
          axis === "l" ? v : state.l,
          axis === "c" ? v : state.c,
          axis === "h" ? v : state.h,
        ));
      }
      return parts.join(", ");
    };
    for (const axis of ["l", "c", "h"]) {
      sliders[axis].dataset.painted = "";
      sliders[axis].style.background = `linear-gradient(to right, ${stops(axis)})`;
      sliders[axis].style.height = "0.6rem";
      sliders[axis].style.borderRadius = "2px";
      sliders[axis].style.border = "1px solid var(--rule)";
    }
  }

  function render() {
    const { l, c, h } = state;
    const srgb = oklchToSrgb(l, c, h);
    const p3 = oklchToP3(l, c, h);
    const okSrgb = inSrgbGamut(l, c, h);
    const okP3 = inP3Gamut(l, c, h);

    swatchSrgb.style.background = cssOklch(l, c, h);
    swatchSrgb.style.color = inkFor(srgb);
    swatchSrgb.firstElementChild.innerHTML = `sRGB<br>${oklchToHex(l, c, h)}`;

    swatchP3.style.background = cssP3(p3);
    swatchP3.style.color = inkFor(p3);
    swatchP3.firstElementChild.innerHTML = okP3 ? "P3<br>in gamut" : "P3<br>clipped";

    if (okSrgb) {
      badge.textContent = "inside sRGB";
      badge.dataset.tone = "ok";
    } else if (okP3) {
      badge.textContent = "outside sRGB, inside P3";
      badge.dataset.tone = "warn";
    } else {
      badge.textContent = "outside P3, will be clipped";
      badge.dataset.tone = "bad";
    }
    fitBtn.hidden = okSrgb;

    css.textContent = cssOklch(l, c, h);
    hex.textContent = oklchToHex(l, c, h);
    hueOut2.textContent = `${Math.round(h)}°`;
    p3Out.textContent = cssP3(p3);
    maxc.textContent = maxChroma(l, h, "srgb").toFixed(3);
    maxp3.textContent = maxChroma(l, h, "p3").toFixed(3);

    for (const axis of ["l", "c", "h"]) {
      outs[axis].textContent = fmt[axis](state[axis]);
      sliders[axis].value = state[axis];
    }
    text.value = cssOklch(l, c, h);
  }

  for (const axis of ["l", "c", "h"]) {
    sliders[axis].addEventListener("input", () => {
      state[axis] = parseFloat(sliders[axis].value);
      paintTracks();
      render();
    });
  }

  text.addEventListener("change", () => {
    const parsed = parseColor(text.value);
    if (!parsed) {
      text.setAttribute("aria-invalid", "true");
      return;
    }
    text.removeAttribute("aria-invalid");
    state.l = Math.min(1, Math.max(0, parsed.l));
    state.c = Math.max(0, parsed.c);
    state.h = parsed.h;
    paintTracks();
    render();
  });

  fitBtn.addEventListener("click", () => {
    state.c = maxChroma(state.l, state.h, "srgb");
    paintTracks();
    render();
  });

  paintTracks();
  render();
}
