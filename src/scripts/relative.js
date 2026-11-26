/*
 * Relative color syntax demo: a table of derivations from one base color.
 * The swatches are painted by the browser's own CSS parser; JS only
 * inserts the base color into each expression.
 */
const root = document.querySelector("[data-relative]");
if (root) {
  const base = root.querySelector("#rl-base");
  const rows = root.querySelector("#rl-rows");

  const DERIVATIONS = [
    ["Hover (darker)", "oklch(from BASE calc(l - 0.08) c h)"],
    ["Pressed", "oklch(from BASE calc(l - 0.16) c h)"],
    ["Border", "oklch(from BASE l calc(c * 0.5) h)"],
    ["Muted fill", "oklch(from BASE calc(l + 0.25) calc(c * 0.35) h)"],
    ["Disabled", "oklch(from BASE calc(l * 0.8) calc(c * 0.3) h)"],
    ["Complement", "oklch(from BASE l c calc(h + 180))"],
    ["Inverted lightness", "oklch(from BASE calc(1 - l) c h)"],
    ["60% tint", "oklch(from BASE l c h / 0.6)"],
  ];

  function render() {
    rows.replaceChildren();
    for (const [intent, expr] of DERIVATIONS) {
      const css = expr.replace("BASE", base.value);
      const supported = CSS.supports("background-color", css);
      const tr = document.createElement("tr");

      const tdIntent = document.createElement("td");
      tdIntent.textContent = intent;

      const tdCss = document.createElement("td");
      tdCss.className = "n";
      const codeEl = document.createElement("code");
      codeEl.textContent = css;
      tdCss.append(codeEl);
      if (!supported) {
        const note = document.createElement("span");
        note.className = "badge";
        note.dataset.tone = "bad";
        note.textContent = "not supported here";
        tdCss.append(" ", note);
      }

      const tdSwatch = document.createElement("td");
      const chip = document.createElement("span");
      chip.className = "rel-chip";
      if (supported) chip.style.background = css;
      else chip.dataset.invalid = "";
      tdSwatch.append(chip);

      tr.append(tdIntent, tdCss, tdSwatch);
      rows.append(tr);
    }
  }

  base.addEventListener("change", (e) => {
    const valid = CSS.supports("color", e.target.value);
    e.target.toggleAttribute("aria-invalid", !valid);
    if (valid) render();
  });
  render();
}
