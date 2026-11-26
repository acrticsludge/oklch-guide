/*
 * Theme: media query by default, manual override persisted in localStorage.
 * The CSS does the work through color-scheme + light-dark(); this only flips
 * data-theme and the pressed state of the toggle buttons.
 */
const KEY = "oklch-guide-theme";
const root = document.documentElement;
const buttons = document.querySelectorAll("[data-theme-choice]");

function current() {
  const stored = root.dataset.theme;
  return stored === "light" || stored === "dark" ? stored : "auto";
}

function render() {
  const choice = current();
  buttons.forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.themeChoice === choice));
  });
}

function set(choice) {
  if (choice === "auto") {
    delete root.dataset.theme;
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  } else {
    root.dataset.theme = choice;
    try {
      localStorage.setItem(KEY, choice);
    } catch {
      /* ignore */
    }
  }
  render();
}

buttons.forEach((b) => {
  b.addEventListener("click", () => set(b.dataset.themeChoice));
});

render();

/* Masthead lifts a shadow once the page scrolls under it. */
const masthead = document.querySelector(".masthead");
if (masthead) {
  const lift = () => masthead.toggleAttribute("data-lifted", window.scrollY > 8);
  window.addEventListener("scroll", lift, { passive: true });
  lift();
}

/* Reading progress bar: rAF-throttled, writes --progress for the CSS to scale. */
{
  const root = document.documentElement;
  let ticking = false;
  const update = () => {
    const max = root.scrollHeight - root.clientHeight;
    root.style.setProperty("--progress", max > 0 ? (root.scrollTop / max).toFixed(4) : "0");
    ticking = false;
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
}
