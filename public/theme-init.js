/*
 * Runs before first paint so the stored theme choice is applied without a flash.
 * External (not inline) to keep the CSP free of 'unsafe-inline'.
 */
try {
  const stored = localStorage.getItem("oklch-guide-theme");
  if (stored === "light" || stored === "dark") {
    document.documentElement.dataset.theme = stored;
  }
} catch {
  /* storage can throw in private modes; the media query default still applies */
}
/* marks that scripts run, so CSS can hide controls that only work upgraded */
document.documentElement.classList.add("js");
