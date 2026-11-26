/*
 * Contrast checker: WCAG 2 ratio + APCA Lc on a text/background pair.
 */
import {
  parseColor, oklchToSrgb, clipSrgb, wcagRatio, wcagLevel, apcaLc, apcaLevel,
} from "./color.js";
const root = document.querySelector("[data-contrast]");
if (root) {
  const $ = (sel) => root.querySelector(sel);
  const fgInput = $("#ct-fg");
  const bgInput = $("#ct-bg");
  const swap = $("#ct-swap");
  const demo = $("#ct-demo");
  const ratioOut = $("#ct-ratio");
  const wcagOut = $("#ct-wcag");
  const apcaOut = $("#ct-apca");
  const apcaLevelOut = $("#ct-apca-level");
  const preview = $("#ct-preview");
  const rows = {
    aa: $("#ct-r-aa"),
    laa: $("#ct-r-laa"),
    aaa: $("#ct-r-aaa"),
    ui: $("#ct-r-ui"),
  };

  const verdict = (pass) => (pass ? "pass" : "fail");

  function toRgb(input) {
    const parsed = parseColor(input.value);
    if (!parsed) return null;
    return clipSrgb(oklchToSrgb(parsed.l, parsed.c, parsed.h));
  }

  function render() {
    const fg = toRgb(fgInput);
    const bg = toRgb(bgInput);
    fgInput.toggleAttribute("aria-invalid", !fg);
    bgInput.toggleAttribute("aria-invalid", !bg);
    if (!fg || !bg) return;

    preview.style.color = fgInput.value;
    preview.style.background = bgInput.value;

    const ratio = wcagRatio(fg, bg);
    ratioOut.textContent = `${ratio.toFixed(2)}:1`;
    wcagOut.textContent = `AA body: ${wcagLevel(ratio)}`;

    const lc = apcaLc(fg, bg);
    apcaOut.textContent = lc.toFixed(1);
    apcaLevelOut.textContent = apcaLevel(lc);

    rows.aa.textContent = verdict(ratio >= 4.5);
    rows.laa.textContent = verdict(ratio >= 3);
    rows.aaa.textContent = verdict(ratio >= 7);
    rows.ui.textContent = verdict(ratio >= 3);
  }

  fgInput.addEventListener("input", render);
  bgInput.addEventListener("input", render);
  swap.addEventListener("click", () => {
    [fgInput.value, bgInput.value] = [bgInput.value, fgInput.value];
    render();
  });
  demo.addEventListener("click", () => {
    fgInput.value = "#8a8a8a";
    bgInput.value = "#ffffff";
    render();
  });

  render();
}
