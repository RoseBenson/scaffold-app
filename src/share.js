// Share and connect, as files and links only (Scaffold makes no network requests): lesson packs (a link or a file, validated and
// size-limited on the way in), a quiz that Rally opens, and a rubric draft that Feedforward imports. Pure apart from CompressionStream.
import { cleanLesson, LIMITS } from "./core.js";
import { makeId, today } from "./util.js";
import { SUBJECT_LABEL } from "./subjects.js";
import { checkObjective, bloomOf } from "./lang.js";
import { rng, shuffled } from "./util.js";

export const PACK_APP = "scaffold-pack";
export const MAX_HASH = 90000; export const MAX_JSON = 600000; export const MAX_FILE = 1500000;
const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);

// ---- lesson packs ------------------------------------------------------------------------------------------------------
/** A lesson stripped of everything personal to this teacher (class, dates, reflection, notes, curriculum links), ready to share. */
export function sharableLesson(l) {
  const c = structuredClone(l); for (const k of ["id", "classId", "unitId", "taught", "reflection", "retrieved", "notes", "links", "archived", "created", "updated"]) delete c[k];
  c.checklist = c.checklist.map((x) => ({ text: x.text, done: false })); c.phases = c.phases.map((p) => ({ ...p, id: undefined, locked: false })); return c;
}
/** A pack for one lesson, optionally with chosen adapted texts and question sets from the library. */
export function makePack(data, lessonId, { textIds = [], setIds = [] } = {}) {
  const l = data.lessons.find((x) => x.id === lessonId); if (!l) return null;
  return { app: PACK_APP, v: 1, lesson: sharableLesson(l), texts: data.texts.filter((t) => textIds.includes(t.id)).slice(0, 3).map(({ title, subject, text, questions, keep }) => ({ title, subject, text, questions, keep })), sets: data.sets.filter((s) => setIds.includes(s.id)).slice(0, 5).map(({ title, kind, items }) => ({ title, kind, items })) };
}
const b64 = (bytes) => { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const unb64 = (t) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
export const canCompress = () => typeof CompressionStream === "function" && typeof DecompressionStream === "function";
async function pipe(bytes, stream, limit = Infinity) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader(); const out = []; let n = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; n += value.length; if (n > limit) { await reader.cancel(); throw new RangeError("too large"); } out.push(value); }
  const all = new Uint8Array(n); let o = 0; for (const c of out) { all.set(c, o); o += c.length; } return all;
}
/** "c" plus deflated text, or "p" plus plain text where this browser cannot compress. Safe to put after a # in a link. */
export async function toPayload(obj, { compress = true } = {}) {
  const json = new TextEncoder().encode(JSON.stringify(obj));
  if (compress && canCompress()) { try { return "c" + b64(await pipe(json, new CompressionStream("deflate-raw"))); } catch { /* use plain */ } }
  return "p" + b64(json);
}
/** The reverse. Size-limited before and after unpacking; never throws. Returns { ok, value } or { ok: false, error }. */
export async function fromPayload(payload, { maxHash = MAX_HASH, maxJson = MAX_JSON } = {}) {
  const fail = (error) => ({ ok: false, error });
  if (typeof payload !== "string" || payload.length < 2) return fail("This link has no lesson in it.");
  if (payload.length > maxHash) return fail("This link is too big to be a lesson pack, so it was not opened.");
  if (!/^[cp][A-Za-z0-9_-]+$/.test(payload)) return fail("This link is damaged: it has characters a lesson pack never uses.");
  let json;
  try { const bytes = unb64(payload.slice(1)); if (payload[0] === "p") { if (bytes.length > maxJson) return fail("This link is too big to open."); json = bytes; } else { if (!canCompress()) return fail("This browser cannot open compressed links. Ask for the lesson as a file instead."); json = await pipe(bytes, new DecompressionStream("deflate-raw"), maxJson); } }
  catch (e) { return fail(e instanceof RangeError ? "This link unpacks to far more than a lesson should, so it was not opened." : "This link is damaged or incomplete. Ask for it to be sent again."); }
  try { return { ok: true, value: JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(json)) }; } catch { return fail("This link is damaged or incomplete. Ask for it to be sent again."); }
}
/** Validates an unpacked pack, rebuilding the lesson, texts and sets field by field so nothing unexpected gets in. */
export function validatePack(raw) {
  if (!isObj(raw) || raw.app !== PACK_APP || raw.v !== 1 || !isObj(raw.lesson)) return { ok: false, error: "This is not a Scaffold lesson pack." };
  const lesson = cleanLesson({ ...raw.lesson, id: "", classId: "", unitId: "", links: [], reflection: null, taught: "", retrieved: null, notes: "", archived: false });
  if (!lesson.phases.length) return { ok: false, error: "This pack has no lesson phases in it." };
  const texts = (Array.isArray(raw.texts) ? raw.texts : []).filter(isObj).slice(0, 3).map((t) => ({ title: String(t.title ?? "").slice(0, 140) || "Adapted text", subject: t.subject in SUBJECT_LABEL ? t.subject : "other", text: String(t.text ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").slice(0, 12000), questions: String(t.questions ?? "").slice(0, 3000), keep: String(t.keep ?? "").slice(0, 300) })).filter((t) => t.text);
  const sets = (Array.isArray(raw.sets) ? raw.sets : []).filter(isObj).slice(0, 5).map((s) => ({ title: String(s.title ?? "").slice(0, 140) || "Question set", kind: ["exit", "quiz", "starter"].includes(s.kind) ? s.kind : "quiz", items: (Array.isArray(s.items) ? s.items : []).filter(isObj).slice(0, 30).map((i) => ({ level: String(i.level ?? "").slice(0, 14), q: String(i.q ?? "").slice(0, 500), ...(typeof i.a === "string" && i.a.trim() ? { a: i.a.slice(0, 600) } : {}) })).filter((i) => i.q), ...(s.from === "rally" ? { from: "rally" } : {}) })).filter((s) => s.items.length);
  return { ok: true, lesson, texts, sets };
}
export async function unpackLink(payload) { const r = await fromPayload(payload); return r.ok ? validatePack(r.value) : r; }
export function unpackFile(text) {
  if (typeof text !== "string" || text.length > MAX_FILE) return { ok: false, error: "That file is too large to be a lesson pack." };
  let raw; try { raw = JSON.parse(text); } catch { return { ok: false, error: "That file is not a Scaffold lesson pack." }; } return validatePack(raw);
}
/** Adds a validated pack to the data. Everything gets a new id, so nothing here is ever overwritten or deleted. */
export function importPack(data, pack) {
  if (data.lessons.length >= LIMITS.lessons) return { ok: false, error: "There is no room for another lesson." };
  const id = makeId(); const lesson = { ...pack.lesson, id, created: today(), updated: today(), title: `${pack.lesson.title} (shared)`.slice(0, 140), tags: [...new Set([...pack.lesson.tags, "shared"])].slice(0, 12), phases: pack.lesson.phases.map((p, i) => ({ ...p, id: makeId() + i })) };
  const texts = pack.texts.map((t) => ({ ...t, id: makeId(), created: today() })); const sets = pack.sets.map((s) => ({ ...s, id: makeId(), created: today() }));
  return { ok: true, id, data: { ...data, lessons: [lesson, ...data.lessons], texts: [...texts, ...data.texts].slice(0, LIMITS.texts), sets: [...sets, ...data.sets].slice(0, LIMITS.sets) } };
}
export const packUrl = (base, payload) => `${base.replace(/#.*$/, "")}#/import/${payload}`;
export const payloadFromHash = (hash) => { const m = /^#\/import\/([^/?]*)/.exec(hash); return m ? m[1] : null; };

// ---- Rally -------------------------------------------------------------------------------------------------------------
export const RALLY_URL = "https://rosebenson.github.io/rally-app/";
const clip = (s, n) => { const t = String(s ?? "").replace(/\s+/g, " ").trim(); if (t.length <= n) return t; const cut = t.slice(0, n - 1); return cut.slice(0, Math.max(cut.lastIndexOf(" "), n - 30)).replace(/[,;:\s]+$/, "") + "…"; };
export const questionsOf = (l) => [...l.cfu.map((c, i) => ({ key: `cfu-${i}`, q: c.q, group: "Checking question" })), ...l.exit.filter((e) => e.level !== "confidence").map((e, i) => ({ key: `exit-${i}`, q: e.q, group: "Exit ticket" }))];
/**
 * A Rally quiz from a lesson. Vocabulary with meanings becomes a "which word means" multiple-choice set and a matching round, and any
 * checking or exit question for which you supply an accepted answer becomes a short-answer question. Rally needs a right answer for
 * every question, so a question with no answer is left out and never guessed.
 */
export function toRallyQuiz(l, { answers = {}, vocab = true, seed = 1 } = {}) {
  const r = rng(seed); const qs = []; const withDef = l.vocab.filter((v) => v.word && v.def && v.def.length <= 120 && v.word.length <= 60);
  if (vocab && withDef.length >= 4) for (const v of withDef.slice(0, 8)) { const others = shuffled(withDef.filter((x) => x.word !== v.word), r).slice(0, 3).map((x) => x.word); const opts = shuffled([v.word, ...others], r); qs.push({ id: `v${qs.length + 1}`, type: "mc", prompt: clip(`Which word means: ${v.def}`, 400), options: opts, correct: opts.indexOf(v.word), time: 0, points: 10, explain: "" }); }
  if (vocab && withDef.length >= 3) qs.push({ id: `m${qs.length + 1}`, type: "match", prompt: "Match each word to its meaning", pairs: withDef.slice(0, 6).map((v) => ({ a: v.word, b: clip(v.def, 120) })), time: 0, points: 10, explain: "" });
  for (const x of questionsOf(l)) { const ans = String(answers[x.key] ?? "").split("|").map((a) => a.trim()).filter(Boolean).slice(0, 10); if (!ans.length) continue; qs.push({ id: `q${qs.length + 1}`, type: "short", prompt: clip(x.q, 400), answers: ans.map((a) => clip(a, 120)), numeric: false, tolerance: 0, strict: false, time: 0, points: 10, explain: "" }); }
  return { id: `scaffold-${makeId()}`.slice(0, 40), title: clip(`${l.title}: quick check`, 80), subject: clip(SUBJECT_LABEL[l.subject] ?? "", 40), topic: clip(l.topic, 40), description: clip(`From a Scaffold lesson plan. ${l.objective}`, 300), questions: qs.slice(0, 100) };
}
/** Rally's plain-text quiz format (what Rally's text import reads). */
export function rallyText(q) {
  const one = (s) => String(s).replace(/\s+/g, " "); const out = [`Title: ${q.title}`]; if (q.subject) out.push(`Subject: ${q.subject}`); if (q.topic) out.push(`Topic: ${q.topic}`); if (q.description) out.push(`Description: ${one(q.description)}`); out.push("");
  for (const x of q.questions) {
    if (x.type === "mc") { out.push(`Q: ${one(x.prompt)}`); x.options.forEach((o, i) => out.push(`${i === x.correct ? "*" : ""}${"ABCDEF"[i]}: ${one(o)}`)); } else if (x.type === "short") out.push(`SA: ${one(x.prompt)}`, `Answer: ${x.answers.join(" | ")}`); else if (x.type === "match") { out.push(`MATCH: ${one(x.prompt)}`); x.pairs.forEach((p) => out.push(`${one(p.a)} = ${one(p.b)}`)); }
    out.push("");
  }
  return out.join("\n");
}
/** Rally's link payload, exactly as Rally's own share.js makes it: what a pupil needs to play, minus pictures. */
export async function rallyPayload(quiz, opts) { const qs = quiz.questions.map((x) => { const { img, ...rest } = x; void img; return { ...rest, time: x.time || undefined, explain: x.explain || undefined, points: x.points === 10 ? undefined : x.points }; }); return toPayload({ id: quiz.id, title: quiz.title, subject: quiz.subject || undefined, topic: quiz.topic || undefined, description: quiz.description || undefined, questions: qs }, opts); }
export const rallyLink = (payload) => `${RALLY_URL}#/s/${payload}`;

// ---- Feedforward -------------------------------------------------------------------------------------------------------
export const FF_LEVELS = ["Beginning", "Developing", "Secure", "Strong"];
const SKILL_BY_BLOOM = { remember: "knowledge", understand: "ideas", apply: "method", analyse: "analysis", evaluate: "evaluation", create: "ideas" };
const lowerFirst = (s) => s.replace(/^./, (c) => c.toLowerCase());
/** What a success criterion asks pupils to do, without the "I can" lead-in. */
export const actionOf = (c) => lowerFirst(String(c).replace(/^\s*(i can|i am able to|i will be able to)\s+/i, "").replace(/\s*\bwhen i do this\b/i, "").replace(/\bI\b/g, "they").replace(/\bmy\b/gi, "their").replace(/[.\s]+$/, ""));
/** A rubric draft: one criterion per success criterion, with four level descriptors in plain, original wording. For the teacher to edit. */
export function toRubric(l) {
  const subj = clip(SUBJECT_LABEL[l.subject] ?? "", 30); const items = l.successCriteria.length ? l.successCriteria : [l.objective]; const o = checkObjective(l.objective);
  const criteria = items.slice(0, 8).map((c, i) => { const act = actionOf(c); const skill = /\b(key words?|vocabulary)\b/i.test(act) ? "vocab" : SKILL_BY_BLOOM[bloomOf(act.split(" ")[0])] ?? SKILL_BY_BLOOM[o.level] ?? "knowledge";
    return { id: `c${i + 1}`, name: clip(act.replace(/^./, (x) => x.toUpperCase()), 80), skill: l.subject === "maths" && ["knowledge", "method"].includes(skill) ? "accuracy" : skill, weight: 1,
      desc: [`Needs a lot of support to ${act}; there are significant gaps or errors.`, `Can ${act} with some support; some parts are secure and others are not yet.`, `Can ${act} independently and accurately.`, `Can ${act} confidently and fluently, and can explain it or use it in an unfamiliar situation.`].map((d) => clip(d, 400)) }; });
  if (l.vocab.length >= 3 && !criteria.some((c) => c.skill === "vocab")) criteria.push({ id: `c${criteria.length + 1}`, name: "Key vocabulary", skill: "vocab", weight: 0.5, desc: ["Uses few of the key words, or uses them incorrectly.", "Uses some key words correctly with prompting.", "Uses the key words accurately and in context.", "Uses the key words precisely and explains what they mean."] });
  return { id: `r-${makeId()}`.slice(0, 40), name: clip(`${l.title}: success criteria`, 80), subject: subj, kind: "levels", levels: FF_LEVELS, criteria: criteria.slice(0, 20), template: "", task: "", scheme: { preset: "none", maxMarks: 0, bands: [] } };
}
/** A file in Feedforward's backup format that holds only this rubric, so its restore adds the rubric and nothing else. */
export const feedforwardBackup = (rubric) => JSON.stringify({ app: "feedforward", exportedAt: new Date().toISOString(), data: { v: 1, classes: [], assignments: [], rubrics: [rubric], records: [], bank: [], settings: { tone: "warm", voice: "older", person: "you", praise: true, name: "" }, meta: {} } });
