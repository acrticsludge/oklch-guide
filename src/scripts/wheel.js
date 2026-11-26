/*
 * Scroll wheel: as the section scrolls past, the saturated hue ring settles
 * down onto the sRGB boundary.
 *
 * The scroll progress comes from the one external module the page uses
 * (`motion`); everything else is plain CSS.
 */
import { scroll } from "motion";

const section = document.querySelector("[data-scroll-wheel]");
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

if (section && !reduce.matches) {
  const hues = section.querySelector(".wheel-ring--hues");
  const srgb = section.querySelector(".wheel-ring--srgb");
  const state = section.querySelector(".wheel-state");

  scroll(
    (progress) => {
      // 0 when the section enters the viewport, 1 when it has left
      const t = Math.min(1, Math.max(0, (progress - 0.15) / 0.6));
      hues.style.opacity = String(1 - t * 0.75);
      hues.style.transform = `rotate(${t * 24}deg) scale(${1 + t * 0.1})`;
      srgb.style.opacity = String(0.5 + t * 0.5);
      srgb.style.transform = `scale(${1 - t * 0.08})`;
      if (t > 0.85) section.setAttribute("data-settled", "");
      else section.removeAttribute("data-settled");
      state.setAttribute("aria-label", t > 0.85 ? "settled: this is what an sRGB screen can show" : "scrolling: comparing the full hue circle with sRGB");
    },
    { target: section, offset: ["start end", "end start"] },
  );
}
