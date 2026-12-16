// Motion that adds delight without getting in the way: a pencil stroke that draws under headings and timelines. All of it is
// decoration, and every animation is switched off in CSS when the device asks for reduced motion.
const KEY = "scaffold.motion";
export const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export function motionOn() { try { const v = localStorage.getItem(KEY); if (v) return v === "on"; } catch { /* default below */ } return !reduced(); }
export function setMotion(on) { try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* ignore */ } document.documentElement.dataset.motion = on ? "on" : "off"; }
export const initMotion = () => { document.documentElement.dataset.motion = motionOn() ? "on" : "off"; };
/** A small pencil tick drawn beside an element, to say "done". */
export function tick(el) {
  if (!el || reduced() || document.documentElement.dataset.motion === "off") return;
  el.classList.remove("ticked"); void el.offsetWidth; el.classList.add("ticked"); setTimeout(() => el.classList.remove("ticked"), 1200);
}
