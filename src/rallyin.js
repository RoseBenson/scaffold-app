// Reads a Rally quiz (a link or a file) into Scaffold question sets that carry an answer key. Pure: no DOM, no storage, no network.
// Everything that arrives here is untrusted, so it is size-limited first and then rebuilt field by field. Rally's own formats are
// read exactly as Rally writes them (see Rally's share.js and quiz.js); a question type Scaffold cannot show is counted, never guessed.
import { fromPayload } from "./share.js";
import { rng, shuffled, makeId, today } from "./util.js";

export const RALLY_MAX_HASH = 24000;      // the same ceiling Rally applies to its own links
export const RALLY_MAX_JSON = 250000;
export const RALLY_MAX_FILE = 1500000;
export const SET_SIZE = 30;               // Scaffold sets hold up to 30 questions, so a long quiz is split into parts
export const MAX_PARTS = 4;

const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);
const one = (v, n) => String(typeof v === "string" || typeof v === "number" ? v : "").replace(/[\u0000-\u001f\u007f-\u009f‪-‮⁦-⁩]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const list = (v, max, n) => (Array.isArray(v) ? v.slice(0, max).map((x) => one(x, n)).filter(Boolean) : []);
const L = "ABCDEF";

export const SKIPPED_LABEL = { hotspot: "label-the-diagram" };

/** Rally's skill tag to the Bloom level Scaffold uses, falling back on what the question type asks of a pupil. */
const SKILL_LEVEL = { recall: "remember", vocabulary: "remember", understand: "understand", apply: "apply", method: "apply", analyse: "analyse" };
const TYPE_LEVEL = { tf: "remember", mc: "remember", match: "remember", cloze: "remember", short: "understand", order: "understand", multi: "understand", sort: "analyse", timeline: "understand", unit: "apply" };
export const levelFor = (q) => SKILL_LEVEL[String(q.skill ?? "").toLowerCase()] ?? TYPE_LEVEL[q.type] ?? "remember";

const clozeText = (t) => String(t).replace(/\{\{([^{}]{1,120})\}\}/g, "______");
const clozeKey = (t) => [...String(t).matchAll(/\{\{([^{}]{1,120})\}\}/g)].map((m) => m[1].split("|").map((x) => x.trim()).filter(Boolean).join(" or ")).filter(Boolean);

/**
 * One Rally question as a Scaffold item: { level, q, a } where q is what the pupil reads on paper and a is the answer key.
 * Returns null for a question that cannot be shown on paper (a picture is needed) or that has no usable answer.
 */
export function itemFromQuestion(raw, r = rng(1)) {
  if (!isObj(raw)) return null;
  const type = one(raw.type, 12); const prompt = one(raw.prompt, 400); let q = prompt; let a = "";
  if (type === "mc") {
    const opts = list(raw.options, 6, 120); const c = Number.isInteger(raw.correct) ? raw.correct : -1; if (opts.length < 2 || c < 0 || c >= opts.length) return null;
    q = `${prompt}  ${opts.map((o, i) => `${L[i]}) ${o}`).join("   ")}`; a = `${L[c]}) ${opts[c]}`;
  } else if (type === "tf") { q = `True or false: ${prompt}`; a = raw.answer === true || raw.answer === "true" ? "True" : "False"; }
  else if (type === "short") { const ans = list(raw.answers, 10, 120); if (!ans.length) return null; a = ans.join(" / "); }
  else if (type === "order") {
    const items = list(raw.items, 8, 120); if (items.length < 2) return null;
    let mix = shuffled(items, r); if (mix.join("|") === items.join("|")) mix = [...items].reverse(); q = `${prompt}  Put in order: ${mix.map((x, i) => `${L[i]}) ${x}`).join("   ")}`; a = items.join(" → ");
  } else if (type === "match") {
    const pairs = (Array.isArray(raw.pairs) ? raw.pairs.slice(0, 6) : []).filter(isObj).map((p) => ({ a: one(p.a, 120), b: one(p.b, 120) })).filter((p) => p.a && p.b); if (pairs.length < 2) return null;
    const rights = shuffled(pairs.map((p) => p.b), r); q = `${prompt || "Match each one to its partner."}  ${pairs.map((p, i) => `${i + 1}) ${p.a}`).join("   ")}  with  ${rights.map((x, i) => `${L[i]}) ${x}`).join("   ")}`;
    a = pairs.map((p, i) => `${i + 1} → ${L[rights.indexOf(p.b)]}`).join(",  ");
  } else if (type === "cloze") { const t = one(raw.text, 600); const key = clozeKey(t); if (!key.length) return null; q = `Fill the gaps: ${clozeText(t)}`; a = key.map((k, i) => `${i + 1}) ${k}`).join("   "); }
  else if (type === "multi") {
    const opts = list(raw.options, 8, 120); const set = [...new Set((Array.isArray(raw.correctSet) ? raw.correctSet : []).filter((n) => Number.isInteger(n) && n >= 0 && n < opts.length))].sort((x, y) => x - y);
    if (opts.length < 3 || !set.length) return null; q = `${prompt}  Tick all that apply: ${opts.map((o, i) => `${L[i]}) ${o}`).join("   ")}`; a = set.map((i) => `${L[i]}) ${opts[i]}`).join("   ");
  } else if (type === "sort") {
    const groups = (Array.isArray(raw.groups) ? raw.groups.slice(0, 6) : []).filter(isObj).map((g) => ({ name: one(g.name, 40), items: list(g.items, 12, 60) })).filter((g) => g.name && g.items.length); if (groups.length < 2) return null;
    const all = shuffled(groups.flatMap((g) => g.items), r); q = `${prompt || "Sort these into the right groups."}  Groups: ${groups.map((g) => g.name).join(", ")}.  Items: ${all.join(", ")}.`; a = groups.map((g) => `${g.name}: ${g.items.join(", ")}`).join("   ");
  } else if (type === "timeline") {
    const ev = (Array.isArray(raw.events) ? raw.events.slice(0, 8) : []).filter(isObj).map((e) => ({ label: one(e.label, 100), year: Number.isFinite(e.year) ? Math.trunc(e.year) : 0 })).filter((e) => e.label); if (ev.length < 3) return null;
    const sorted = [...ev].sort((x, y) => x.year - y.year); let mix = shuffled(ev, r); if (mix.map((e) => e.label).join("|") === sorted.map((e) => e.label).join("|")) mix = [...sorted].reverse();
    q = `${prompt || "Put these events in order, earliest first."}  ${mix.map((e, i) => `${L[i]}) ${e.label}`).join("   ")}`; a = sorted.map((e) => `${e.label} (${e.year})`).join(" → ");
  } else if (type === "unit") { const ans = list(raw.answers, 5, 24); const unit = one(raw.unit, 20); if (!ans.length || !unit) return null; q = `${prompt}  (Give the unit.)`; a = `${ans.join(" or ")} ${unit}`; }
  else return null;
  if (!prompt && !["cloze", "match", "sort", "timeline"].includes(type)) return null;
  const why = one(raw.explain, 300); if (why) a = `${a}  (${why})`;
  return { level: levelFor(raw), q: q.slice(0, 500), a: a.slice(0, 600) };
}

const seedOf = (s) => { let h = 7; for (const ch of String(s)) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0; return h || 1; };

/** A Rally quiz object (already parsed) as { title, items, skipped, parts }. Never throws. */
export function quizToItems(raw) {
  if (!isObj(raw) || !Array.isArray(raw.questions)) return { ok: false, error: "That does not hold a Rally quiz." };
  const title = one(raw.title, 80) || "Rally quiz"; const r = rng(seedOf(title)); const items = []; const skipped = {}; let unusable = 0;
  for (const q of raw.questions.slice(0, 200)) {
    const it = itemFromQuestion(q, r);
    if (it) items.push(it); else if (isObj(q) && SKIPPED_LABEL[q.type]) skipped[q.type] = (skipped[q.type] ?? 0) + 1; else unusable++;
  }
  if (!items.length) return { ok: false, error: "There were no questions in it that Scaffold can show on paper." };
  const cap = SET_SIZE * MAX_PARTS; const used = items.slice(0, cap);
  return { ok: true, title, subject: one(raw.subject, 40), topic: one(raw.topic, 40), items: used, left: items.length - used.length, skipped, unusable };
}

/** Rally's own link: "c" or "p" plus text, after #/s/. Accepts the bare payload or a whole pasted link. */
export const payloadFromRallyText = (text) => { const m = /#\/s\/([A-Za-z0-9_-]+)/.exec(String(text ?? "")) ?? /^\s*([cp][A-Za-z0-9_-]{4,})\s*$/.exec(String(text ?? "")); return m ? m[1] : null; };

const rename = (e) => String(e).replace(/lesson pack/g, "Rally quiz").replace(/lesson/g, "quiz");
export async function importRallyLink(text) {
  const payload = payloadFromRallyText(text); if (!payload) return { ok: false, error: "That does not look like a Rally quiz link. It should contain #/s/ followed by letters and numbers." };
  const r = await fromPayload(payload, { maxHash: RALLY_MAX_HASH, maxJson: RALLY_MAX_JSON }); if (!r.ok) return { ok: false, error: rename(r.error) };
  return quizToItems(r.value);
}

/** A file from Rally: a single quiz file or a whole backup. A backup holds several quizzes, so each is returned for the teacher to choose. */
export function importRallyFile(text) {
  if (typeof text !== "string" || text.length > RALLY_MAX_FILE) return { ok: false, error: "That file is too large to be a Rally quiz." };
  let raw; try { raw = JSON.parse(text); } catch { return { ok: false, error: "That file is not a Rally quiz." }; }
  const quizzes = isObj(raw) && raw.app === "rally" && isObj(raw.data) && Array.isArray(raw.data.quizzes) ? raw.data.quizzes : isObj(raw) && Array.isArray(raw.questions) ? [raw] : null;
  if (!quizzes) return { ok: false, error: "That file is not a Rally quiz." };
  const found = quizzes.slice(0, 60).map(quizToItems).filter((q) => q.ok);
  return found.length ? { ok: true, quizzes: found } : { ok: false, error: "There were no questions in it that Scaffold can show on paper." };
}

/** Question sets ready to add: parts of at most 30, each carrying the answer key. New ids, so nothing already saved is touched. */
export function setsFromQuiz(q, kind = "quiz") {
  const parts = Math.ceil(q.items.length / SET_SIZE);
  return Array.from({ length: parts }, (_, i) => ({ id: makeId(), title: (parts > 1 ? `${q.title} (part ${i + 1} of ${parts})` : q.title).slice(0, 140), kind, from: "rally", items: q.items.slice(i * SET_SIZE, (i + 1) * SET_SIZE), created: today() }));
}
export function addSets(data, sets) {
  const room = 400 - data.sets.length; if (room < sets.length) return { ok: false, error: "There is no room for more question sets." };
  return { ok: true, data: { ...data, sets: [...sets, ...data.sets] } };
}
