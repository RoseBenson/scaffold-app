// Present mode, the logic: slides built from a lesson plan (one per phase), per-phase countdown timers that match the planned
// minutes, the time check across the whole lesson, key bindings, and the presentation preferences. Pure: no DOM, no audio, no storage.
import { PHASE_TYPES } from "./patterns.js";

export const THEMES = { paper: "Paper", slate: "Slate (dark)", lights: "Lights up (very high contrast)" };
export const SCALES = [1, 1.25, 1.5, 1.8];
export const PRESENT_DEFAULT = { theme: "paper", scale: 1, dys: false, chime: false, strip: true };
export function cleanPresent(p) {
  const o = p && typeof p === "object" && !Array.isArray(p) ? p : {}; const d = PRESENT_DEFAULT;
  return { theme: Object.hasOwn(THEMES, o.theme) ? o.theme : d.theme, scale: SCALES.includes(o.scale) ? o.scale : d.scale, dys: o.dys === true, chime: o.chime === true, strip: o.strip !== false };
}

const SLOT_TYPES = ["input", "guided", "discussion"]; // where checking questions are spread
/** Which checking-question indexes go on which phase: spread over the teaching phases, round-robin, each question exactly once. */
export function distributeQuestions(phases, count) {
  const out = Object.fromEntries(phases.map((p) => [p.id, []]));
  let slots = phases.filter((p) => SLOT_TYPES.includes(p.type)); if (!slots.length) slots = phases.filter((p) => !["starter", "plenary"].includes(p.type)); if (!slots.length) slots = phases.slice(0, 1);
  if (!slots.length) return out;
  for (let i = 0; i < count; i++) out[slots[i % slots.length].id].push(i);
  return out;
}
const sentences = (t) => String(t ?? "").split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
const has = (text, word) => new RegExp("\\b" + word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i").test(text);
/** One slide for the lesson as a whole, then one per phase: title, instruction, key words, questions and tasks. */
export function buildSlides(l) {
  const dist = distributeQuestions(l.phases, l.cfu.length);
  const slides = [{ id: "intro", type: "intro", title: l.title, label: "Today", mins: 0, lines: [l.objective ? (/^to\b/i.test(l.objective) ? `We are learning ${l.objective.replace(/^./, (c) => c.toLowerCase())}` : `We are learning to ${l.objective}`) : ""].filter(Boolean), tasks: l.successCriteria.slice(0, 5), taskHeading: "Success criteria", vocab: [], questions: [] }];
  l.phases.forEach((p, i) => {
    const questions = p.type === "starter" ? (p.retrieval ?? []).map((r) => r.q).slice(0, 5) : p.type === "plenary" ? l.exit.map((e) => e.q) : (dist[p.id] ?? []).map((n) => l.cfu[n].q);
    const body = `${p.title} ${p.pupil} ${p.teacher} ${questions.join(" ")}`;
    let vocab = l.vocab.filter((v) => v.word && has(body, v.word)); if (!vocab.length && p.type === "input") vocab = l.vocab.slice(0, 6);
    const task = ["independent", "practical"].includes(p.type) ? sentences(p.pupil) : [];
    slides.push({ id: p.id, type: p.type, index: i, title: p.title, label: PHASE_TYPES[p.type]?.label ?? p.type, mins: p.mins, lines: task.length ? [] : sentences(p.pupil), tasks: task, taskHeading: "Your task", vocab: vocab.slice(0, 6).map((v) => ({ word: v.word, def: v.def })), questions });
  });
  return slides;
}

// ---- timers ----------------------------------------------------------------------------------------------------------
export const makeTimer = (mins) => ({ total: Math.max(0, Math.round(mins * 60)), left: Math.max(0, Math.round(mins * 60)), running: false, ended: false });
/** Advances a running timer by dt seconds. When it reaches zero it stops and is marked ended (once). */
export function timerTick(t, dt) {
  if (!t.running || t.ended) return t; const left = Math.max(0, t.left - dt);
  return left === 0 ? { ...t, left: 0, running: false, ended: true } : { ...t, left };
}
export const timerToggle = (t) => (t.ended ? t : { ...t, running: !t.running });
export const timerPlus = (t, mins = 1) => ({ ...t, total: t.total + mins * 60, left: t.left + mins * 60, ended: false });
export const timerReset = (t) => ({ ...t, left: t.total, running: false, ended: false });
export const elapsedOf = (t) => Math.max(0, t.total - t.left);
export const fmtClock = (sec) => { const s = Math.max(0, Math.ceil(sec)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
/** The time check: how the lesson is running against the plan, judged at the start of the current phase. */
export function timeCheck(phases, idx, timers) {
  const planned = phases.slice(0, idx).reduce((a, p) => a + p.mins * 60, 0);
  const actual = phases.slice(0, idx).reduce((a, p) => a + elapsedOf(timers[p.id] ?? { total: 0, left: 0 }), 0);
  const total = phases.reduce((a, p) => a + p.mins, 0);
  if (idx === 0 || actual === 0) return { diff: 0, known: false, total, text: `${total} minutes planned` };
  const diff = Math.round((actual - planned) / 60);
  return { diff, known: true, total, text: diff === 0 ? "On time so far" : diff > 0 ? `${diff} ${diff === 1 ? "minute" : "minutes"} behind the plan` : `${-diff} ${diff === -1 ? "minute" : "minutes"} ahead of the plan` };
}

// ---- keys ------------------------------------------------------------------------------------------------------------
export const KEYS = [["Right arrow, Page Down", "Next slide", "next"], ["Left arrow, Page Up", "Previous slide", "prev"], ["Space", "Start or pause the timer", "toggle"], ["+", "Add one minute", "plus"], ["R", "Reset this timer", "reset"], ["T", "Show or hide the timer", "timer"], ["B", "Blank the screen", "blank"], ["F", "Full screen on or off", "full"], ["L", "Lights up theme on or off", "lights"], ["Home, End", "First or last slide", "first"], ["? or H", "Show these keys", "help"], ["Esc", "Leave Present mode", "exit"]];
/** Maps a key press to an action name, or null. Modified keys (Ctrl, Alt, Meta) are left to the browser. */
export function keyAction(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  switch (e.key) {
    case "ArrowRight": case "PageDown": return "next"; case "ArrowLeft": case "PageUp": return "prev"; case " ": case "Spacebar": return "toggle";
    case "+": case "=": return "plus"; case "Home": return "first"; case "End": return "last"; case "Escape": return "exit"; case "?": return "help";
    default: { const k = String(e.key).toLowerCase(); return { r: "reset", t: "timer", b: "blank", f: "full", l: "lights", h: "help" }[k] ?? null; }
  }
}
export function slidesToText(slides) {
  return slides.map((s, i) => [`Slide ${i + 1}: ${s.title}${s.mins ? ` (${s.mins} min)` : ""}`, ...s.lines, ...s.tasks.map((t) => `  - ${t}`), ...s.vocab.map((v) => `  Word: ${v.word}${v.def ? ` - ${v.def}` : ""}`), ...s.questions.map((q, n) => `  ${n + 1}. ${q}`)].join("\n")).join("\n\n");
}
