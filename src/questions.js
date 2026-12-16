// Question generation: stems by Bloom level filled with a topic and its key words, exit tickets, and the retrieval ("do now")
// starter that draws on lessons the teacher has already saved, spaced by how long ago they were taught. No DOM, no storage.
import { BLOOM_IDS, bloomOf, objectiveBody } from "./lang.js";
import { rng, shuffled, daysBetween } from "./util.js";
import { capitalise } from "./text.js";

export const STEMS = {
  remember: ["What is the meaning of {term}?", "Define {term} in one sentence.", "List three facts you remember about {topic}.", "Name two key words linked to {topic}.", "What does {term} mean? Give one clue that helps you remember.", "Write down everything you can remember about {topic} in one minute."],
  understand: ["In your own words, explain {topic}.", "Give an example of {term} and say why it fits.", "Describe {topic} to someone who has never met it.", "Summarise {topic} in two sentences.", "Why does {term} matter when we study {topic}?", "Explain the difference between {term} and {term2}."],
  apply: ["Use {term} correctly in a sentence about {topic}.", "Show how {term} works using an example you make up.", "Where might you see {topic} outside school? Explain how it applies.", "Use what you know about {topic} to deal with a new case. Show your steps.", "How would you use {term} to solve a problem about {topic}?"],
  analyse: ["How are {term} and {term2} connected?", "What patterns can you spot in {topic}?", "What would change if {term} were taken away from {topic}?", "Which part of {topic} is hardest to explain, and why?", "Sort ideas about {topic} into groups and explain your rule.", "What is the difference between {term} and {term2}? Which features show it?"],
  evaluate: ["How far do you agree that {term} is the most important idea in {topic}? Justify your view.", "What is the strongest argument against your view of {topic}?", "Judge this answer about {topic}: what is good, and what would improve it?", "Which explanation of {topic} is stronger? Use evidence.", "Argue for or against: 'Learning about {topic} matters in everyday life.'"],
  create: ["Write a question that would test whether a friend understands {topic}.", "Design a diagram or poster that explains {term} to a younger pupil.", "Invent a new example of {term} and explain why it fits.", "Compose a short explanation of {topic} using at least three key words.", "Plan a way to find out more about {topic}."],
};
export const SUBJECT_STEMS = {
  maths: { apply: ["Work out an answer to a new problem on {topic}. Show every step.", "Write a problem about {topic} for a partner to solve, then write its answer."], analyse: ["Find the mistake in this working about {topic} and explain how to fix it.", "Are there two different methods for this {topic} problem? Compare them."], evaluate: ["Which method for {topic} is the most efficient here, and why?"] },
  science: { apply: ["Predict what would happen if you changed one variable in an investigation about {topic}."], analyse: ["What does this result tell you about {topic}? What does it not tell you?"], evaluate: ["How could an investigation into {topic} be made fairer or more accurate?"] },
  history: { analyse: ["What causes of {topic} were long-term, and what causes were short-term?"], evaluate: ["Which source tells us most about {topic}, and what are its limits?"] },
  geography: { analyse: ["What factors make {topic} different between two places?"], evaluate: ["How sustainable is the approach to {topic}? Weigh benefits and costs."] },
  english: { apply: ["Write two sentences about {topic}, using {term} in each."], analyse: ["What effect does the writer's choice of words have on the reader? Use {term}."], evaluate: ["Which of two openings is more effective for {topic}, and why?"] },
  computing: { apply: ["Trace this short program step by step and write what it outputs."], analyse: ["Find the bug in this code about {topic} and say how you found it."] },
  re: { understand: ["How might a believer explain {topic}?"], evaluate: ["Give two different views on {topic} and say which you find more convincing, and why."] },
  pshe: { apply: ["What would you do or say in a situation involving {topic}? Give a reason."], evaluate: ["Which choice would be the safest and kindest in a situation about {topic}?"] },
};
export const LOOK = { remember: "Listen for: accurate recall of the key word or fact.", understand: "Listen for: the idea in the pupil's own words, with an example.", apply: "Look for: the idea used correctly in a new situation.", analyse: "Listen for: links, patterns or differences backed by reasons.", evaluate: "Listen for: a clear view, supported by reasons or evidence, and a fair counter-point.", create: "Look for: a new, workable idea that uses the key words accurately." };

const fill = (stem, topic, terms, i) => stem.replaceAll("{topic}", topic).replaceAll("{term}", terms.length ? `‘${terms[i % terms.length]}’` : topic).replaceAll("{term2}", terms.length > 1 ? `‘${terms[(i + 1) % terms.length]}’` : "a related idea");

/** Questions for a topic by Bloom level. Spread across the chosen levels; never repeats a stem. */
export function generateQuestions({ topic, terms = [], subject = "other", levels = BLOOM_IDS, count = 6, seed = 1 } = {}) {
  const t = String(topic ?? "").trim() || "this topic"; const r = rng(seed); const lv = levels.filter((l) => BLOOM_IDS.includes(l)); const use = lv.length ? lv : BLOOM_IDS;
  const pools = Object.fromEntries(use.map((l) => [l, shuffled([...(SUBJECT_STEMS[subject]?.[l] ?? []), ...STEMS[l]], r).filter((s) => terms.length >= 2 || !s.includes("{term2}") || STEMS[l].filter((x) => !x.includes("{term2}")).length === 0)]));
  const out = []; let i = 0, guard = 0;
  while (out.length < count && guard++ < count * 6) {
    const l = use[i % use.length]; const stem = pools[l].shift(); i++;
    if (stem) out.push({ level: l, q: fill(stem, t, terms, out.length), look: LOOK[l] });
    if (use.every((x) => !pools[x].length)) break;
  }
  return out;
}

/** Exit ticket: one recall, one application, and a confidence check. */
export function exitTicket({ topic, terms = [], subject = "other", objective = "", seed = 1 }) {
  const [a] = generateQuestions({ topic, terms, subject, levels: ["remember"], count: 1, seed }); const [b] = generateQuestions({ topic, terms, subject, levels: ["apply"], count: 1, seed: seed + 1 });
  const body = objectiveBody(objective);
  return [{ level: "remember", q: a?.q ?? `What is one key idea about ${topic}?` }, { level: "apply", q: b?.q ?? `Show how you would use today's learning about ${topic}.` }, { level: "confidence", q: body ? `How confident are you that you can ${body}? Circle 1 (not yet) to 4 (very), and write one reason.` : "How confident do you feel about today's learning? Circle 1 (not yet) to 4 (very), and write one reason." }];
}

// ---- retrieval starter ------------------------------------------------------------------------------------------
export const BUCKETS = [{ id: "recent", max: 3, label: "From a recent lesson" }, { id: "fortnight", max: 14, label: "From the last two weeks" }, { id: "month", max: 45, label: "From this half-term" }, { id: "older", max: 9999, label: "From longer ago" }];
const bucketOf = (age) => BUCKETS.find((b) => age <= b.max);
const ageOf = (l, today) => daysBetween(l.taught || l.created || today, today);
/** A question that asks about a saved lesson: one of its own checking questions when it has one, or its objective turned into a prompt. */
export function questionFromLesson(l, r) {
  const cands = (l.cfu ?? []).filter((c) => ["remember", "understand"].includes(c.level) && c.q);
  if (cands.length) return cands[Math.floor(r() * cands.length)].q;
  const body = objectiveBody(l.objective); const verb = body.split(" ")[0];
  if (body && bloomOf(verb)) return `Without looking at your notes: ${body}.`.replace(/^Without looking at your notes: (\w)/, (m, c) => "Without looking at your notes, " + c.toLowerCase());
  return `What do you remember about ${l.topic || l.title}? Write down three things.`;
}
/**
 * Spaced "do now" questions drawn from saved lessons: one per time bucket first (recent, fortnight, month, older), then fill.
 * `retrieved` on a lesson ({n, last}) makes lessons that have not been used recently more likely.
 */
export function buildStarter(lessons, { today, subject = "", year = "", classId = "", n = 5, seed = 1 } = {}) {
  const r = rng(seed);
  let pool = lessons.filter((l) => !l.archived && !(subject && l.subject !== subject)).map((l) => ({ l, age: ageOf(l, today) })).filter((x) => x.age >= 0);
  if (classId) { const same = pool.filter((x) => x.l.classId === classId); if (same.length >= 2) pool = same; }
  if (!pool.length) return { items: [], note: "Save a few lessons first and Scaffold will draw spaced questions from them." };
  const weight = (x) => (1 + (x.l.retrieved?.last ? Math.min(6, daysBetween(x.l.retrieved.last, today) / 7) : 3)) * (year && x.l.year === year ? 1.5 : 1) + r() * 0.5;
  const picked = []; const used = new Set();
  const take = (x) => { used.add(x.l.id); picked.push(x); };
  for (const b of BUCKETS) { const inB = pool.filter((x) => bucketOf(x.age).id === b.id && !used.has(x.l.id)).sort((a, c) => weight(c) - weight(a)); if (inB[0] && picked.length < n) take(inB[0]); }
  const rest = pool.filter((x) => !used.has(x.l.id)).sort((a, c) => weight(c) - weight(a));
  for (const x of rest) { if (picked.length >= n) break; take(x); }
  const items = picked.sort((a, b) => a.age - b.age).map((x) => ({ q: questionFromLesson(x.l, r), lessonId: x.l.id, title: x.l.title, age: x.age, bucket: bucketOf(x.age).id, label: bucketOf(x.age).label }));
  return { items, note: items.length < n ? `Only ${items.length} saved lesson${items.length === 1 ? "" : "s"} to draw from so far. The more you save, the more varied your starters become.` : "" };
}
export const ageWords = (age) => (age <= 0 ? "today" : age === 1 ? "yesterday" : age < 14 ? `${age} days ago` : age < 60 ? `${Math.round(age / 7)} weeks ago` : `${Math.round(age / 30)} months ago`);
export { capitalise };
