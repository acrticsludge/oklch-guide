/*
 * Copy buttons: [data-copy="#selector"] copies the text of the target element.
 * Enhanced with the Clipboard API; falls back to selecting the text.
 */
const buttons = document.querySelectorAll("[data-copy]");

function flash(btn, text) {
  const original = btn.textContent;
  btn.textContent = text;
  btn.disabled = true;
  setTimeout(() => {
    btn.textContent = original;
    btn.disabled = false;
  }, 1200);
}

buttons.forEach((btn) => {
  btn.addEventListener("click", async () => {
    const target = document.querySelector(btn.dataset.copy);
    if (!target) return;
    const text = target.textContent;
    try {
      await navigator.clipboard.writeText(text);
      flash(btn, "Copied");
    } catch {
      const range = document.createRange();
      range.selectNodeContents(target);
      const sel = getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      flash(btn, "Selected");
    }
  });
});
