// The data model: an empty store, cleaning of everything that comes in (from storage or a backup file), backup and restore that
// never deletes, searching and filtering lessons, the timetable, and carry-forward actions. No DOM, no storage, no network.
import { isIso, makeId, today, addDays, mondayOf, clamp } from "./util.js";
import { SUBJECT_LABEL, YEAR_LABEL, CONTEXT_LABEL } from "./subjects.js";
import { PHASE_TYPES, PATTERN_BY_ID } from "./patterns.js";
import { BLOOM_IDS } from "./lang.js";
import { allocate, MIN_DURATION, MAX_DURATION } from "./planner.js";
import { L2, cleanFramework, cleanLinks, cleanClassExtra, cleanSheet, cleanPrefs } from "./model2.js";

export const LIMITS = { lessons: 800, units: 120, classes: 60, slots: 3000, bank: 3000, sets: 400, texts: 80, title: 140, short: 80, note: 1500, long: 6000, phases: 12, list: 30, tags: 12, maxBytes: 25e6 };
export const RESOURCE_IDS = ["tech", "practical", "outdoors"];
export const LOCK_KEYS = ["vocab", "cfu", "misconceptions", "assessment", "homework", "successCriteria", "exit", "checklist", "adaptations"];
export const PERIODS = [4, 5, 6, 7, 8];
export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export const newData = () => ({ v: 1, profile: { name: "" }, lessons: [], units: [], classes: [], slots: [], bank: [], sets: [], texts: [], frameworks: [], sheets: [], prefs: cleanPrefs({}, 6), meta: { example: false } });
const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);
const ID = /^[\w-]{1,40}$/;
export const clean = (v, n = LIMITS.note) => String(typeof v === "string" ? v : "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n);
const str = (v, n) => clean(v, n);
const strs = (a, n = LIMITS.short * 4, m = LIMITS.list) => (Array.isArray(a) ? a.filter((x) => typeof x === "string").map((x) => clean(x, n)).filter(Boolean).slice(0, m) : []);
const iso = (v) => (isIso(v) ? v : "");
const id = (v) => (typeof v === "string" && ID.test(v) && !["__proto__", "constructor", "prototype"].includes(v) ? v : "");
const int = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? clamp(n, lo, hi) : d; };

export function cleanPhases(list, duration) {
  const arr = (Array.isArray(list) ? list : []).filter(isObj).slice(0, LIMITS.phases).map((p, i) => ({
    id: id(p.id) || makeId() + i, type: p.type in PHASE_TYPES ? p.type : "independent", title: str(p.title, LIMITS.short) || "Activity", mins: int(p.mins, 1, MAX_DURATION, 5),
    teacher: str(p.teacher, LIMITS.long), pupil: str(p.pupil, LIMITS.note), access: strs(p.access, 300, 8), locked: !!p.locked,
    ...(Array.isArray(p.retrieval) ? { retrieval: p.retrieval.filter(isObj).slice(0, 8).map((x) => ({ q: str(x.q, 300), from: str(x.from, LIMITS.short), age: int(x.age, 0, 99999, 0) })) } : {}),
  }));
  if (arr.length && arr.reduce((a, p) => a + p.mins, 0) !== duration) { const m = allocate(arr.map((p) => p.mins), duration, 1); arr.forEach((p, i) => (p.mins = m[i])); } // timings must always add up
  return arr;
}
export function cleanLesson(x) {
  const duration = int(x.duration, MIN_DURATION, MAX_DURATION, 50);
  const r = isObj(x.reflection) ? x.reflection : null;
  return {
    id: id(x.id), title: str(x.title, LIMITS.title) || "Untitled lesson", subject: x.subject in SUBJECT_LABEL ? x.subject : "other", year: x.year in YEAR_LABEL ? x.year : "Y7", topic: str(x.topic, LIMITS.title), objective: str(x.objective, 400),
    duration, contexts: strs(x.contexts, 20, 12).filter((c) => c in CONTEXT_LABEL), groupSize: int(x.groupSize, 1, 40, 28), resources: strs(x.resources, 20, 3).filter((c) => RESOURCE_IDS.includes(c)),
    seed: int(x.seed, 1, 2 ** 31, 1), patternId: x.patternId in PATTERN_BY_ID ? x.patternId : "", successCriteria: strs(x.successCriteria, 300, 8), phases: cleanPhases(x.phases, duration),
    vocab: (Array.isArray(x.vocab) ? x.vocab : []).filter(isObj).slice(0, 20).map((v) => ({ word: str(v.word, 60), def: str(v.def, 300), source: str(v.source, 12) })).filter((v) => v.word),
    cfu: (Array.isArray(x.cfu) ? x.cfu : []).filter(isObj).slice(0, 30).map((c) => ({ level: BLOOM_IDS.includes(c.level) ? c.level : "understand", q: str(c.q, 400), look: str(c.look, 200) })).filter((c) => c.q),
    misconceptions: strs(x.misconceptions, 600, 12), adaptations: (Array.isArray(x.adaptations) ? x.adaptations : []).filter(isObj).slice(0, 12).map((a) => ({ tag: str(a.tag, 20), label: str(a.label, 60), items: strs(a.items, 400, 8) })),
    assessment: strs(x.assessment, 400, 10), homework: str(x.homework, 600), exit: (Array.isArray(x.exit) ? x.exit : []).filter(isObj).slice(0, 6).map((e) => ({ level: str(e.level, 14), q: str(e.q, 400) })).filter((e) => e.q),
    checklist: (Array.isArray(x.checklist) ? x.checklist : []).filter(isObj).slice(0, 40).map((c) => ({ text: str(c.text, 200), done: !!c.done })).filter((c) => c.text),
    locks: Object.fromEntries(LOCK_KEYS.filter((k) => isObj(x.locks) && x.locks[k]).map((k) => [k, true])),
    tags: strs(x.tags, 24, LIMITS.tags).map((t) => t.toLowerCase()), archived: !!x.archived, created: iso(x.created) || today(), updated: iso(x.updated) || iso(x.created) || today(), taught: iso(x.taught),
    classId: id(x.classId), unitId: id(x.unitId), links: cleanLinks(x.links), notes: str(x.notes, LIMITS.note),
    reflection: r ? { well: str(r.well, LIMITS.note), even: str(r.even, LIMITS.note), date: iso(r.date), actions: (Array.isArray(r.actions) ? r.actions : []).filter(isObj).slice(0, 10).map((a) => ({ text: str(a.text, 300), done: !!a.done })).filter((a) => a.text) } : null,
    retrieved: isObj(x.retrieved) ? { n: int(x.retrieved.n, 0, 9999, 0), last: iso(x.retrieved.last) } : null,
  };
}
const cleanAll = (d) => {
  const arr = (a, max, fn) => (Array.isArray(a) ? a.filter((x) => isObj(x) && id(x.id)).slice(0, max).map((x) => ({ ...fn(x), id: x.id })) : []);
  const classes = arr(d.classes, LIMITS.classes, (c) => ({ name: str(c.name, LIMITS.short) || "Class", subject: c.subject in SUBJECT_LABEL ? c.subject : "other", year: c.year in YEAR_LABEL ? c.year : "Y7", ...cleanClassExtra(c) }));
  return {
    v: 1, profile: { name: str(d.profile?.name, 40) }, classes,
    lessons: arr(d.lessons, LIMITS.lessons, cleanLesson),
    units: arr(d.units, LIMITS.units, (u) => ({ title: str(u.title, LIMITS.title) || "Unit", subject: u.subject in SUBJECT_LABEL ? u.subject : "other", year: u.year in YEAR_LABEL ? u.year : "Y7", topic: str(u.topic, LIMITS.title), notes: str(u.notes, LIMITS.note), lessonIds: (Array.isArray(u.lessonIds) ? u.lessonIds : []).slice(0, 14).map((x) => id(x)), outline: (Array.isArray(u.outline) ? u.outline : []).filter(isObj).slice(0, 14).map((o) => ({ title: str(o.title, LIMITS.title), objective: str(o.objective, 300), stage: str(o.stage, 20), retrieveFrom: (Array.isArray(o.retrieveFrom) ? o.retrieveFrom : []).filter((n) => Number.isInteger(n) && n >= 0 && n < 14).slice(0, 4) })) })),
    slots: arr(d.slots, LIMITS.slots, (s) => ({ date: iso(s.date), period: int(s.period, 0, 9, 0), classId: id(s.classId), lessonId: id(s.lessonId) })).filter((s) => s.date),
    bank: arr(d.bank, LIMITS.bank, (b) => ({ subject: b.subject in SUBJECT_LABEL ? b.subject : "other", topic: str(b.topic, LIMITS.title), level: BLOOM_IDS.includes(b.level) ? b.level : "understand", q: str(b.q, 500), tags: strs(b.tags, 24, 8), created: iso(b.created) || today() })).filter((b) => b.q),
    sets: arr(d.sets, LIMITS.sets, (s) => ({ title: str(s.title, LIMITS.title) || "Question set", kind: ["exit", "quiz", "starter"].includes(s.kind) ? s.kind : "quiz", items: (Array.isArray(s.items) ? s.items : []).filter(isObj).slice(0, 30).map((i) => ({ level: str(i.level, 14), q: str(i.q, 500), ...(str(i.a, 600) ? { a: str(i.a, 600) } : {}) })).filter((i) => i.q), ...(s.from === "rally" ? { from: "rally" } : {}), created: iso(s.created) || today() })),
    texts: arr(d.texts, LIMITS.texts, (t) => ({ title: str(t.title, LIMITS.title) || "Adapted text", subject: t.subject in SUBJECT_LABEL ? t.subject : "other", text: str(t.text, 12000), questions: str(t.questions, 3000), keep: str(t.keep, 300), created: iso(t.created) || today() })).filter((t) => t.text),
    frameworks: arr(d.frameworks, L2.frameworks, cleanFramework), sheets: arr(d.sheets, L2.sheets, cleanSheet),
    prefs: cleanPrefs(d.prefs, PERIODS.includes(d.prefs?.periods) ? d.prefs.periods : 6), meta: { example: !!d.meta?.example },
  };
};
export const cleanData = (d) => cleanAll(isObj(d) ? d : {});

// ---- backup and restore ---------------------------------------------------------------------------------------------
export const exportJson = (data) => JSON.stringify({ app: "scaffold", exportedAt: new Date().toISOString(), data });
export function parseImport(text) {
  if (typeof text !== "string" || text.length > LIMITS.maxBytes) return { ok: false, error: "That file is too large to be a Scaffold backup." };
  let raw; try { raw = JSON.parse(text); } catch { return { ok: false, error: "That file is not a Scaffold backup." }; }
  if (!isObj(raw) || raw.app !== "scaffold" || !isObj(raw.data) || raw.data.v !== 1) return { ok: false, error: "That file is not a Scaffold backup." };
  return { ok: true, data: cleanAll(raw.data) };
}
const KEYS = ["lessons", "units", "classes", "slots", "bank", "sets", "texts", "frameworks", "sheets"];
/** Adds what the backup has and this device lacks. Never removes or overwrites anything already here. */
export function mergeData(base, inc) {
  const out = { ...base, profile: base.profile?.name ? base.profile : inc.profile, meta: { ...inc.meta, ...base.meta } }; let added = 0;
  for (const k of KEYS) { const ids = new Set(base[k].map((x) => x.id)); const fresh = inc[k].filter((x) => !ids.has(x.id)); added += fresh.length; out[k] = [...base[k], ...fresh]; }
  return { data: out, added };
}
export const isEmpty = (d) => !KEYS.some((k) => d[k].length);

// ---- lessons ---------------------------------------------------------------------------------------------------------
export function makeLesson(generated, extra = {}) { return cleanLesson({ ...generated, id: makeId(), created: today(), updated: today(), ...extra, phases: generated.phases }); }
export function duplicateLesson(l) {
  const c = cleanLesson({ ...l, id: makeId(), title: `${l.title} (copy)`, created: today(), updated: today(), taught: "", reflection: null, retrieved: null, archived: false, classId: "", unitId: "" });
  return { ...c, id: makeId(), phases: c.phases.map((p, i) => ({ ...p, id: makeId() + i })) };
}
export function searchLessons(data, { q = "", subject = "", tag = "", archived = false, sort = "updated" } = {}) {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const out = data.lessons.filter((l) => !!l.archived === archived && (!subject || l.subject === subject) && (!tag || l.tags.includes(tag)) && terms.every((t) => `${l.title} ${l.topic} ${l.objective} ${l.tags.join(" ")} ${SUBJECT_LABEL[l.subject]}`.toLowerCase().includes(t)));
  const by = { updated: (a, b) => b.updated.localeCompare(a.updated), title: (a, b) => a.title.localeCompare(b.title), taught: (a, b) => (b.taught || "").localeCompare(a.taught || "") };
  return out.sort(by[sort] ?? by.updated);
}
export const allTags = (data) => [...new Set(data.lessons.flatMap((l) => l.tags))].sort();
/** Actions from earlier reflections that are still open, newest first. Narrowed to the same class or subject when given. */
export function carryForward(data, { subject = "", classId = "", excludeId = "", limit = 8 } = {}) {
  const out = [];
  for (const l of [...data.lessons].sort((a, b) => (b.reflection?.date || b.taught || "").localeCompare(a.reflection?.date || a.taught || ""))) {
    if (l.id === excludeId || l.archived || !l.reflection) continue;
    if ((classId && l.classId === classId) || (subject && l.subject === subject) || (!classId && !subject)) l.reflection.actions.forEach((a, i) => { if (!a.done) out.push({ lessonId: l.id, title: l.title, index: i, text: a.text }); });
  }
  return out.slice(0, limit);
}
export const retrievalReady = (data) => data.lessons.filter((l) => !l.archived).length;

// ---- timetable -------------------------------------------------------------------------------------------------------
export const weekDates = (monday) => DAYS.map((_, i) => addDays(monday, i));
export const slotAt = (data, date, period) => data.slots.find((s) => s.date === date && s.period === period);
/** Puts (or moves) a lesson-and-class pair into a cell. An occupied cell is swapped with the source cell. Returns new slots. */
export function placeSlot(slots, { slotId = "", date, period, classId = "", lessonId = "" }) {
  const src = slotId ? slots.find((s) => s.id === slotId) : null; const dst = slots.find((s) => s.date === date && s.period === period && s.id !== slotId);
  if (src) return slots.map((s) => (s.id === src.id ? { ...s, date, period } : dst && s.id === dst.id ? { ...s, date: src.date, period: src.period } : s));
  if (dst) return slots.map((s) => (s.id === dst.id ? { ...s, classId: classId || s.classId, lessonId: lessonId || s.lessonId } : s));
  return [...slots, { id: makeId(), date, period, classId, lessonId }];
}
/** Move a slot one step: previous/next period (wrapping to the neighbouring day) or day. */
export function nudgeSlot(slots, slotId, { dPeriod = 0, dDay = 0, periods = 6 }) {
  const s = slots.find((x) => x.id === slotId); if (!s) return slots;
  let period = s.period + dPeriod, date = s.date;
  if (period < 0) { period = periods - 1; date = addDays(date, -1); } else if (period >= periods) { period = 0; date = addDays(date, 1); }
  date = addDays(date, dDay); const wd = (new Date(date + "T12:00:00Z").getUTCDay() + 6) % 7;
  if (wd > 4) date = addDays(date, wd === 5 ? (dPeriod > 0 || dDay > 0 ? 2 : -1) : (dPeriod > 0 || dDay > 0 ? 1 : -2));
  return placeSlot(slots, { slotId, date, period });
}
export const lessonsOnDay = (data, date) => data.slots.filter((s) => s.date === date).sort((a, b) => a.period - b.period).map((s) => ({ slot: s, lesson: data.lessons.find((l) => l.id === s.lessonId), cls: data.classes.find((c) => c.id === s.classId) }));
export const termWeeks = (from, count = 12) => Array.from({ length: count }, (_, i) => addDays(mondayOf(from), i * 7));
