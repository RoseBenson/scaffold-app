// The lesson timeline: coloured bars sized by minutes, with dividers you can drag or move with the arrow keys, and the lesson
// balance meter (teacher talk against pupil activity). Updates in place while dragging so focus and pointer capture survive.
import { h } from "./ui.js";
import { PHASE_TYPES } from "./patterns.js";
import { moveBoundary, totalMins, balance } from "./planner.js";
import { keyStageOf } from "./subjects.js";

const sig = (ph) => ph.map((p) => p.id + p.type + p.title).join("|");

export function timeline(lesson, onChange) {
  const el = h("div", { class: "tl-wrap" }); let segs = [], handles = [], bar, ruler, signature = "";
  const total = () => lesson.duration;
  const cum = (i) => lesson.phases.slice(0, i).reduce((a, p) => a + p.mins, 0);
  function paint() {
    signature = sig(lesson.phases); segs = []; handles = [];
    const kids = [];
    lesson.phases.forEach((p, i) => {
      const seg = h("button", { class: `tl-seg t-${p.type}`, type: "button", onclick: () => { const t = document.getElementById("ph-" + p.id); if (t) { t.scrollIntoView({ block: "start", behavior: "auto" }); t.querySelector("input,textarea")?.focus({ preventScroll: true }); } } },
        h("span", { class: "tl-mark", "aria-hidden": "true" }, PHASE_TYPES[p.type]?.mark ?? "?"), h("span", { class: "tl-t" }, p.title), h("span", { class: "tl-m" }));
      seg.style.setProperty("--i", i); segs.push(seg); kids.push(seg);
      if (i < lesson.phases.length - 1) { const hd = handle(i); handles.push(hd); kids.push(hd); }
    });
    bar = h("div", { class: "tl", role: "group" }, kids); ruler = h("div", { class: "tl-ruler", "aria-hidden": "true" });
    el.replaceChildren(bar, ruler, h("p", { class: "hint tl-hint" }, "Drag a divider to move time between two phases, or focus a divider and use the arrow keys (one minute at a time, five with Shift)."));
    update();
  }
  function handle(i) {
    const hd = h("div", { class: "tl-h", role: "separator", "aria-orientation": "vertical", tabindex: "0" }, h("span", { class: "tl-grip", "aria-hidden": "true" }));
    hd.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 5 : 1; let d = 0;
      if (e.key === "ArrowLeft" || e.key === "ArrowDown") d = -step; else if (e.key === "ArrowRight" || e.key === "ArrowUp") d = step; else if (e.key === "Home") d = -999; else if (e.key === "End") d = 999; else return;
      e.preventDefault(); apply(moveBoundary(lesson.phases, i, d), false);
    });
    hd.addEventListener("pointerdown", (e) => {
      e.preventDefault(); hd.setPointerCapture(e.pointerId); const startX = e.clientX; const start = lesson.phases.map((p) => ({ mins: p.mins })); const perMin = bar.getBoundingClientRect().width / total(); hd.classList.add("drag");
      const move = (ev) => apply(moveBoundary(start, i, Math.round((ev.clientX - startX) / perMin)), true);
      const up = () => { hd.removeEventListener("pointermove", move); hd.removeEventListener("pointerup", up); hd.removeEventListener("pointercancel", up); hd.classList.remove("drag"); onChange?.(true); };
      hd.addEventListener("pointermove", move); hd.addEventListener("pointerup", up); hd.addEventListener("pointercancel", up);
    });
    return hd;
  }
  function apply(mins, dragging) {
    if (mins.every((m, k) => m === lesson.phases[k].mins)) return;
    mins.forEach((m, k) => (lesson.phases[k].mins = m)); update(); if (!dragging) onChange?.(false); else onChange?.(false, true);
  }
  function update() {
    const t = total();
    lesson.phases.forEach((p, i) => { const s = segs[i]; s.style.flexGrow = p.mins; s.querySelector(".tl-m").textContent = `${p.mins} min`; s.querySelector(".tl-t").textContent = p.title; s.setAttribute("aria-label", `${p.title}, ${p.mins} minutes. Go to this phase.`); });
    handles.forEach((hd, i) => { const a = cum(i + 1); hd.setAttribute("aria-valuenow", a); hd.setAttribute("aria-valuemin", cum(i) + 1); hd.setAttribute("aria-valuemax", cum(i + 2) - 1); hd.setAttribute("aria-valuetext", `${a} minutes in`); hd.setAttribute("aria-label", `Divider between ${lesson.phases[i].title} and ${lesson.phases[i + 1].title}`); });
    bar.setAttribute("aria-label", `Lesson timeline: ${t} minutes in ${lesson.phases.length} phases`);
    const step = t > 70 ? 10 : 5; ruler.replaceChildren(...Array.from({ length: Math.floor(t / step) + 1 }, (_, k) => { const m = k * step; const tk = h("span", { class: "tl-tick" }, m === 0 || m % (step * (t > 70 ? 1 : 2)) === 0 ? String(m) : ""); tk.style.left = (m / t) * 100 + "%"; return tk; }));
  }
  function refresh() { if (sig(lesson.phases) !== signature || totalMins(lesson.phases) !== total() || !bar) paint(); else update(); }
  paint(); return { el, refresh };
}

/** Teacher talk against pupil activity, with gentle advice. */
export function balanceMeter(lesson) {
  const el = h("section", { class: "balance card", "aria-labelledby": "bal-h" }); let t, p, adv, num;
  const build = () => {
    t = h("span", { class: "bal-t" }); p = h("span", { class: "bal-p" }); adv = h("ul", { class: "plain bal-advice" }); num = h("p", { class: "bal-num" });
    el.replaceChildren(h("h2", { id: "bal-h" }, "Lesson balance"), num, h("div", { class: "bal-bar", "aria-hidden": "true" }, t, p), adv);
  };
  function refresh() {
    if (!t) build(); const b = balance(lesson.phases, keyStageOf(lesson.year));
    t.style.flexGrow = Math.max(1, b.teacher); p.style.flexGrow = Math.max(1, b.pupil); el.dataset.tone = b.tone;
    num.replaceChildren(h("strong", {}, `${b.teacher}% teacher talk`), " and ", h("strong", {}, `${b.pupil}% pupil activity`), h("span", { class: "muted" }, " (an estimate from the type of each phase)"));
    adv.replaceChildren(...b.advice.map((a) => h("li", {}, a)));
  }
  refresh(); return { el, refresh };
}
