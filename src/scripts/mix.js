/*
 * color-mix() demo. The swatches use the browser's own color-mix(); the JS
 * interpolation is only there to print a number next to each space.
 */
import {
  parseColor, oklchToSrgb, rgbToOklch, rgbToHex, clipSrgb, oklchToOklab,
  oklabToOklch,
} from "./color.js";

const root = document.querySelector("[data-mix]");
if (root) {
  const $ = (sel) => root.querySelector(sel);
  const aInput = $("#mx-a");
  const bInput = $("#mx-b");
  const pct = $("#mx-pct");
  const pctOut = $("#mx-pct-out");
  const row = $("#mx-row");
  const code = $("#mx-code");

  const spaces = ["srgb", "oklab", "oklch"];

  /* oklab a/b interpolation mirrored for the printed value */
  function mixIn(mixSpace, A, B, shareA) {
    const shareB = 1 - shareA;
    if (mixSpace === "srgb") {
      const ra = clipSrgb(oklchToSrgb(A.l, A.c, A.h));
      const rb = clipSrgb(oklchToSrgb(B.l, B.c, B.h));
      return {
        r: ra.r * shareA + rb.r * shareB,
        g: ra.g * shareA + rb.g * shareB,
        b: ra.b * shareA + rb.b * shareB,
      };
    }
    if (mixSpace === "oklab") {
      const oa = oklchToOklab(A.l, A.c, A.h);
      const ob = oklchToOklab(B.l, B.c, B.h);
      const mixed = oklabToOklch({
        L: oa.L * shareA + ob.L * shareB,
        a: oa.a * shareA + ob.a * shareB,
        b: oa.b * shareA + ob.b * shareB,
      });
      return clipSrgb(oklchToSrgb(mixed.l, mixed.c, mixed.h));
    }
    // oklch: interpolate hue the short way
    let dh = B.h - A.h;
    if (dh > 180) dh -= 360;
    if (dh < -180) dh += 360;
    const l = A.l * shareA + B.l * shareB;
    const c = A.c * shareA + B.c * shareB;
    const h = A.h + dh * shareB;
    return clipSrgb(oklchToSrgb(l, c, h));
  }

  function render() {
    const A = parseColor(aInput.value);
    const B = parseColor(bInput.value);
    aInput.toggleAttribute("aria-invalid", !A);
    bInput.toggleAttribute("aria-invalid", !B);
    if (!A || !B) return;

    const share = parseInt(pct.value, 10);
    pctOut.textContent = `${share}%`;

    row.replaceChildren();
    const label = document.createElement("span");
    label.textContent = "result";
    row.append(label);

    for (const space of spaces) {
      const cell = document.createElement("div");
      const css = `color-mix(in ${space}, ${aInput.value} ${share}%, ${bInput.value})`;
      cell.style.background = css;
      const rgb = mixIn(space, A, B, share / 100);
      const chip = document.createElement("span");
      chip.className = "chip";
      chip.textContent = rgbToHex(rgb);
      cell.append(chip);
      const o = rgbToOklch(rgb);
      cell.title = `oklch(${o.l.toFixed(3)} ${o.c.toFixed(3)} ${o.h.toFixed(0)})`;
      row.append(cell);
    }

    code.textContent = `background: color-mix(in oklab, ${aInput.value} ${share}%, ${bInput.value});`;
  }

  aInput.addEventListener("change", render);
  bInput.addEventListener("change", render);
  pct.addEventListener("input", render);
  render();
}
