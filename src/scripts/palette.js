/*
 * Palette generator: harmony hues x a lightness ramp, emitted as CSS tokens.
 */
import {
  parseColor, cssOklch, oklchToHex,
} from "./color.js";

const root = document.querySelector("[data-palette]");
if (root) {
  const $ = (sel) => root.querySelector(sel);
  const baseInput = $("#pl-base");
  const rule = $("#pl-rule");
  const steps = $("#pl-steps");
  const stepsOut = $("#pl-steps-out");
  const strip = $("#pl-strip");
  const code = $("#pl-code");

  const RULES = {
    mono: [0],
    complement: [0, 180],
    triad: [0, 120, 240],
    split: [0, 150, 210],
    analog: [-30, 0, 30],
  };

  const NAMES = ["tint", "soft", "base", "deep", "dark", "ink"];

  function hues(baseHue) {
    return RULES[rule.value].map((d) => (baseHue + d + 360) % 360);
  }

  function ramp(l, c, h, n) {
    const out = [];
    for (let i = 0; i < n; i += 1) {
      const t = n === 1 ? 0.5 : i / (n - 1);
      const li = 0.95 - t * 0.75; // 0.95 -> 0.20
      // chroma peaks mid-ramp: the gamut is widest around L 0.55-0.75
      const bell = 1 - Math.abs(li - 0.65) * 1.1;
      const ci = Math.max(0, c * Math.max(0.15, bell));
      out.push({ l: li, c: ci, h, name: NAMES[i] ?? `step-${i + 1}` });
    }
    return out;
  }

  function render() {
    const parsed = parseColor(baseInput.value);
    baseInput.toggleAttribute("aria-invalid", !parsed);
    if (!parsed) return;

    const n = parseInt(steps.value, 10);
    stepsOut.textContent = String(n);

    const groups = hues(parsed.h).map((h) => ramp(parsed.l, parsed.c, h, n));

    strip.replaceChildren();
    let i = 0;
    for (const group of groups) {
      for (const { l, c, h } of group) {
        const cell = document.createElement("div");
        cell.style.background = cssOklch(l, c, h);
        cell.style.setProperty("--i", String(i));
        i += 1;
        const chip = document.createElement("span");
        chip.className = "chip";
        chip.textContent = oklchToHex(l, c, h);
        cell.append(chip);
        strip.append(cell);
      }
    }

    const lines = [":root {"];
    groups.forEach((group, gi) => {
      const suffix = groups.length > 1 ? `-${gi + 1}` : "";
      group.forEach(({ l, c, h, name }) => {
        lines.push(`  --${name}${suffix}: ${cssOklch(l, c, h)};`);
      });
    });
    lines.push("}");
    code.textContent = lines.join("\n");
  }

  baseInput.addEventListener("change", render);
  rule.addEventListener("change", render);
  steps.addEventListener("input", render);

  // the step slider is a plain control: paint it as a discrete ramp
  steps.dataset.painted = "";
  steps.style.background = "linear-gradient(to right, #111 12.5%, #f9f7f3 12.5%)";
  steps.style.height = "0.6rem";
  steps.style.borderRadius = "2px";
  steps.style.border = "1px solid var(--rule)";

  render();
}
