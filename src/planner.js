// The lesson planner: builds a complete plan from a pattern, keeps timings adding up to the lesson length, re-balances when a phase
// is resized or moved, measures the teacher-talk balance, regenerates around locked parts, and writes the plan out as text.
// Everything is rule-based and deterministic for a given seed. No DOM, no storage.
import { rng, shuffled, pickN, clamp, makeId } from "./util.js";
import { keywords, wordsOf, stem, capitalise } from "./text.js";
import { objectiveBody, checkObjective, applyVerb, bloomOf } from "./lang.js";
import { PATTERNS, PATTERN_BY_ID, GENERIC, PHASE_TYPES } from "./patterns.js";
import { keyStageOf, TALK_CAP, glossaryFor, misconceptionsFor, flavourFor, PRACTICAL_KIT, CONTEXT_LABEL, SUBJECT_LABEL, YEAR_LABEL } from "./subjects.js";
import { generateQuestions, exitTicket, buildStarter } from "./questions.js";

export const MIN_DURATION = 20, MAX_DURATION = 120;

/** Shares `total` minutes between phases in proportion to `weights`, as whole minutes that always add up, each at least `min` when possible. */
export function allocate(weights, total, min = 1) {
  const k = weights.length; if (!k) return []; total = Math.max(0, Math.round(total));
  const floor = Math.min(min, Math.floor(total / k)); const rest = total - floor * k;
  const pos = weights.map((x) => Math.max(0, x)); const w = pos.some((v) => v > 0) ? pos : pos.map(() => 1);
  const wsum = w.reduce((a, b) => a + b, 0) || 1; const exact = w.map((x) => (x / wsum) * rest);
  const out = exact.map((x) => floor + Math.floor(x)); let left = total - out.reduce((a, b) => a + b, 0);
  const order = exact.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let i = 0; left > 0; i = (i + 1) % k, left--) out[order[i][1]]++;
  return out;
}
export const totalMins = (phases) => phases.reduce((a, p) => a + p.mins, 0);

/** Sets one phase to `mins` and re-balances the others in proportion, so the total is unchanged. Returns new minutes only. */
export function resizePhase(phases, idx, mins, total = totalMins(phases)) {
  const k = phases.length; if (k === 1) return [total];
  const m = clamp(Math.round(mins), 1, total - (k - 1));
  const others = phases.map((p, i) => [p.mins, i]).filter(([, i]) => i !== idx);
  const alloc = allocate(others.map(([v]) => v), total - m, 1);
  const out = []; let j = 0; for (let i = 0; i < k; i++) out.push(i === idx ? m : alloc[j++]);
  return out;
}
/** Moves the boundary between phase i and i+1 by `delta` minutes (positive makes phase i longer). Both stay at least a minute. */
export function moveBoundary(phases, i, delta) {
  const out = phases.map((p) => p.mins); if (i < 0 || i >= out.length - 1) return out;
  const d = clamp(Math.round(delta), 1 - out[i], out[i + 1] - 1); out[i] += d; out[i + 1] -= d; return out;
}
/** Re-scales every phase when the lesson length changes. */
export const scaleTo = (phases, total) => allocate(phases.map((p) => p.mins), total, 1);
export function movePhase(arr, from, to) { const a = [...arr]; if (from < 0 || from >= a.length) return a; const t = clamp(to, 0, a.length - 1); const [x] = a.splice(from, 1); a.splice(t, 0, x); return a; }

/** How much of the lesson is teacher talk, with gentle advice. */
export function balance(phases, ks = "ks3") {
  const total = totalMins(phases) || 1; let talk = 0; const advice = [];
  for (const p of phases) talk += p.mins * (PHASE_TYPES[p.type]?.talk ?? 0.4);
  const teacher = Math.round((talk / total) * 100); const pupil = 100 - teacher;
  const cap = TALK_CAP[ks] ?? 18; const long = phases.filter((p) => ["input"].includes(p.type) && p.mins > cap);
  const indep = phases.filter((p) => ["independent", "practical", "discussion"].includes(p.type)).reduce((a, p) => a + p.mins, 0);
  let tone = "good";
  if (teacher > 60) { tone = "high"; advice.push("A great deal of this lesson is teacher-led. Consider shortening the input or giving pupils something to do part-way through."); }
  else if (teacher > 45) { tone = "watch"; advice.push("This leans towards teacher talk. That can be right for new content; check pupils get enough turns to think and respond."); }
  else if (teacher <= 15) { tone = "low"; advice.push("Almost all of this lesson is pupil-led. Make sure the modelling and instructions are secure before pupils work alone."); }
  else advice.push("A healthy balance between your talk and pupil activity.");
  for (const p of long) advice.push(`"${p.title}" runs for ${p.mins} minutes. For this age group, around ${cap} minutes of continuous teacher talk is a sensible ceiling; break it up with questions or a quick task.`);
  if (indep / total < 0.2 && total >= 30) advice.push("Pupils have little time to practise on their own or in talk. A longer task would help the learning stick.");
  return { teacher, pupil, tone, advice };
}

// ---- vocabulary, misconceptions -----------------------------------------------------------------------------------
/** Key vocabulary for a topic: subject glossary matches first, then keywords drawn from the topic and objective text. */
export function vocabFor(topic, objective, subject, { max = 8, seed = 1 } = {}) {
  const text = `${topic} ${objectiveBody(objective)}`; const stems = new Set(wordsOf(text).map((w) => stem(w.toLowerCase())));
  const out = []; const seen = new Set();
  for (const g of glossaryFor(subject)) { const k = stem(g.word.toLowerCase().split(" ")[0]); if ((stems.has(k) || g.word.split(" ").some((p) => stems.has(stem(p.toLowerCase())))) && !seen.has(k)) { seen.add(k); out.push({ word: g.word, def: g.def, source: "glossary" }); } }
  for (const w of keywords(text, { max: 8 })) { const k = stem(w); if (!seen.has(k)) { seen.add(k); out.push({ word: w, def: "", source: "topic" }); } }
  if (out.length < 4) { const r = rng(seed); for (const g of shuffled(glossaryFor(subject), r)) { const k = stem(g.word.toLowerCase().split(" ")[0]); if (!seen.has(k) && out.length < 4) { seen.add(k); out.push({ word: g.word, def: g.def, source: "subject" }); } } }
  return out.slice(0, max);
}
export function misconceptionsMatching(topic, objective, subject, { n = 3, seed = 1 } = {}) {
  const text = `${topic} ${objectiveBody(objective)}`.toLowerCase(); const list = misconceptionsFor(subject);
  const hits = list.filter((m) => m.kw.some((k) => text.includes(k.toLowerCase()))); const rest = shuffled(list.filter((m) => !hits.includes(m)), rng(seed));
  return [...hits, ...rest].slice(0, n).map((m) => ({ text: m.text, fix: m.fix, matched: hits.includes(m) }));
}

// ---- access and adaptation ------------------------------------------------------------------------------------------
export const ADAPT = {
  mixed: { general: ["Offer tasks at three levels of support (support, core, stretch) and let pupils choose, with permission to move up or down.", "Plan two or three ‘hinge’ questions so you can see who is ready to move on."], input: "Keep the pace steady and check with whiteboards so you can see the range before moving on.", independent: "Offer tasks at three levels of challenge; pupils choose a starting point and can move up." },
  eal: { general: ["Pre-teach the key words with pictures before the lesson or during the starter.", "Give sentence frames for spoken and written answers, and allow rehearsal in pairs before sharing with the class.", "Where it helps, let pupils use their home language to plan and discuss; ask for English in the final answer."], starter: "Show key words with a picture each and let pupils rehearse their answers with a partner first.", guided: "Provide sentence frames and a word bank for talking through each step.", independent: "Offer a word bank and sentence starters; accept a diagram with labels as part of the answer." },
  dyslexia: { general: ["Print on cream or pastel paper in a clear sans-serif font at 12 to 14 point with generous spacing.", "Avoid asking pupils to read aloud unprepared; offer to let them volunteer or prepare first.", "Accept answers in a range of forms (spoken, bullet points, diagrams) when the aim is not the writing itself."], input: "Share the key points on a printed or on-screen handout so pupils are not copying from the board.", independent: "Offer bullet points, a mind map or spoken recording as ways to show understanding, and a word bank for tricky spellings." },
  asd: { general: ["Show the sequence of the lesson visually and warn before each change of activity.", "Be explicit and literal in instructions and avoid sarcasm or ambiguous phrases.", "Agree in advance how pupils can take a short break if the room becomes overwhelming."], input: "Show the lesson plan at the start and say clearly what will happen next and for how long.", discussion: "Give clear roles and sentence prompts for group talk, and allow a quiet alternative where possible." },
  adhd: { general: ["Chunk tasks into short steps with a visible timer, and mark progress so pupils see how far they have come.", "Build in purposeful movement, such as giving out equipment or handing in work.", "Keep instructions short and give them in the order they are needed, ideally written as well as spoken."], input: "Break the input into short bursts of a few minutes with a question or response between them.", independent: "Split the task into two or three short, numbered steps with a visible timer." },
  hearing: { general: ["Face the class when speaking and check that the pupil has a clear view of your face and any signer or support.", "Repeat the questions and answers that other pupils give, and provide written key instructions.", "Reduce background noise and use captions with any audio or video."], input: "Face the class, avoid talking while writing on the board, and repeat pupils' contributions.", discussion: "Take turns to speak one at a time and make sure the pupil can see the speaker." },
  vision: { general: ["Check seating and lighting, and provide enlarged or high-contrast copies of any text.", "Read aloud or describe anything you display and avoid pointing at the board without saying what it shows.", "Offer pupils their own copy of any slide or image to view up close."], input: "Describe what you show on the board in words and share an enlarged or digital copy.", independent: "Provide enlarged print or a digital version that can be zoomed." },
  lowprior: { general: ["Pre-teach the vocabulary and the first step before the lesson if you can.", "Keep a worked example visible while pupils practise and use concrete or visual models where possible.", "Start with a short, achievable task so pupils experience early success before the harder questions."], guided: "Keep a worked example on view and check understanding with whiteboards before releasing pupils to work alone.", independent: "Begin with fluency tasks that build confidence, and offer a scaffold such as a partly completed example." },
  highprior: { general: ["Offer depth rather than speed: tasks that ask pupils to justify, generalise or connect ideas, not just do more questions.", "Ask for ‘another way’ and ‘what if’ as routine follow-ups.", "Invite pupils to explain their reasoning to others, which tests understanding as well as extending it."], independent: "Offer an open-ended challenge that asks for justification or generalisation, not more of the same." },
};
export function adaptationsFor(contexts) { return contexts.filter((c) => ADAPT[c]).map((tag) => ({ tag, label: CONTEXT_LABEL[tag] ?? tag, items: ADAPT[tag].general })); }
export const accessFor = (contexts, type) => contexts.filter((c) => ADAPT[c]?.[type]).map((c) => ADAPT[c][type]);

// ---- checklist, success criteria -------------------------------------------------------------------------------------
export function successCriteria(objective, topic) {
  const c = checkObjective(objective); let body = c.body || `work with ${topic || "today's topic"}`;
  if (c.vague.length) body = applyVerb(body, c.vague[0].phrase, c.vague[0].suggestions[0].verb); // success criteria always use an observable verb
  return [`I can say or write the key words for ${topic || "this topic"}.`, `I can ${body}.`, `I can ${c.level === "create" ? "explain why I made my choices" : "give a reason or a new example when I do this"}.`];
}
function checklist({ resources, contexts, subject, pattern, phases, groupSize }) {
  const f = flavourFor(subject); const items = ["Learning objective and success criteria ready to display", "Retrieval starter questions ready", "Mini whiteboards and pens, or answer slips for the exit ticket"];
  if (resources.includes("tech")) items.push("Slides, visualiser or devices tested; backup copy printed");
  if (resources.includes("practical")) items.push(...(PRACTICAL_KIT[subject] ?? ["Practical equipment counted and set out in advance"]), "Risk assessment and safety rules checked");
  else items.push(...f.kit.slice(0, 2));
  if (resources.includes("outdoors")) items.push("Weather back-up plan and suitable footwear and clothing", "Register or headcount method, boundaries agreed, first-aid kit");
  if (contexts.includes("eal")) items.push("Picture vocabulary cards or bilingual word list");
  if (contexts.includes("dyslexia")) items.push("Handouts printed on cream paper in a clear font");
  if (contexts.includes("vision")) items.push("Enlarged or digital copies of any text or image");
  if (contexts.includes("hearing")) items.push("Written key instructions and captions ready");
  if (contexts.includes("adhd") || contexts.includes("asd")) items.push("Visual timetable and a visible timer");
  if (groupSize >= 28) items.push("A seating or grouping plan for a larger class");
  if (phases.some((p) => p.type === "discussion")) items.push("Sentence stems for talk on the board");
  return [...new Set(items)].map((text) => ({ text, done: false }));
}

// ---- patterns --------------------------------------------------------------------------------------------------------
/** Patterns that suit this subject, key stage, resources and group size. */
export function candidatePatterns({ subject, ks, resources = [], groupSize = 28 }) {
  return PATTERNS.filter((p) => p.use.includes(subject) && (!p.ks || p.ks.includes(ks)) && (!p.needs || resources.includes(p.needs)) && (!p.minGroup || groupSize >= p.minGroup));
}
const fillText = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? `{${k}}`);

function buildPhases(pattern, { total, ks, v, r, contexts, retrieval }) {
  let defs = pattern.phases.map((d) => ({ ...d }));
  // short lessons drop the optional extras: remove the smallest shared phases until each phase has at least 4 minutes
  while (defs.length > 3 && total / defs.length < 4.5) { const drop = defs.map((d, i) => [d, i]).filter(([d]) => !["starter", "independent"].includes(d.type) && d.type !== "input").sort((a, b) => a[0].frac - b[0].frac)[0] ?? defs.map((d, i) => [d, i]).sort((a, b) => a[0].frac - b[0].frac)[0]; defs.splice(drop[1], 1); }
  let mins = allocate(defs.map((d) => d.frac), total, 2);
  // cap the longest stretch of teacher input for the key stage, and give the minutes back to practice
  const cap = TALK_CAP[ks]; const practise = defs.findIndex((d) => ["independent", "practical", "guided"].includes(d.type));
  defs.forEach((d, i) => { if (d.type === "input" && mins[i] > cap && practise >= 0) { mins[practise] += mins[i] - cap; mins[i] = cap; } });
  return defs.map((d, i) => {
    const g = GENERIC[d.type]; const specific = (d.t ?? []).slice(0, 2); const nT = d.type === "plenary" || d.type === "starter" ? 3 : 4;
    const teacher = [...specific, ...pickN(g.t.filter((x) => !specific.includes(x)), Math.max(1, nT - specific.length), r)].map((s) => fillText(s, v));
    const pupil = [...(d.p ?? []).slice(0, 1), ...pickN(g.p, 2, r)].slice(0, 2).map((s) => fillText(s, v));
    const out = { id: makeId() + i, type: d.type, title: d.title, mins: mins[i], teacher: teacher.join("\n"), pupil: pupil.join(" "), access: accessFor(contexts, d.type), locked: false };
    if (d.type === "starter" && retrieval?.items?.length) { out.retrieval = retrieval.items.map((x) => ({ q: x.q, from: x.title, age: x.age })); out.teacher = `Retrieval ‘do now’, drawn from your saved lessons:\n${retrieval.items.map((x, n2) => `${n2 + 1}. ${x.q}  (${x.label.toLowerCase()}: ${x.title})`).join("\n")}\n` + out.teacher.split("\n").slice(0, 2).join("\n"); }
    return out;
  });
}

/**
 * Builds a whole lesson plan. `input`: { subject, year, topic, objective, duration, contexts, groupSize, resources, seed,
 * avoidPattern, lessons (saved, for retrieval), classId, today }.
 */
export function generateLesson(input) {
  const subject = input.subject in SUBJECT_LABEL ? input.subject : "other"; const year = input.year in YEAR_LABEL ? input.year : "Y7"; const ks = keyStageOf(year);
  const duration = clamp(Math.round(Number(input.duration) || 50), MIN_DURATION, MAX_DURATION);
  const contexts = (input.contexts ?? []).filter((c) => c in CONTEXT_LABEL); const resources = input.resources ?? []; const groupSize = clamp(Math.round(Number(input.groupSize) || 28), 1, 40);
  const topic = String(input.topic ?? "").trim() || "today's topic"; const objective = String(input.objective ?? "").trim();
  const seed = Number(input.seed) || 1; const r = rng(seed); const body = objectiveBody(objective) || `explain ${topic}`;
  const vocab = vocabFor(topic, objective, subject, { seed }); const terms = vocab.map((x) => x.word);
  const misc = misconceptionsMatching(topic, objective, subject, { seed });
  const cands = candidatePatterns({ subject, ks, resources, groupSize }); const options = cands.filter((p) => p.id !== input.avoidPattern); const pool = options.length ? options : cands.length ? cands : [PATTERN_BY_ID.iwy];
  // outdoor and practical-needing patterns are favoured when those resources are chosen
  const weighted = pool.flatMap((p) => Array(p.needs && resources.includes(p.needs) ? 3 : 1).fill(p));
  const pattern = weighted[Math.floor(r() * weighted.length)];
  const f = flavourFor(subject);
  const retrieval = input.lessons && input.today ? buildStarter(input.lessons, { today: input.today, subject, year, classId: input.classId, n: 3, seed }) : null;
  const v = { topic, obj: body, term: terms[0] ?? topic, term2: terms[1] ?? "a related idea", model: f.model, task: f.task, stim: f.stim, evidence: f.evidence, misc: misc[0]?.text ?? "Pupils may hold a common misconception about this topic.", subject: SUBJECT_LABEL[subject] };
  const phases = buildPhases(pattern, { total: duration, ks, v, r, contexts, retrieval });
  const cfuLevels = ks === "ks1" ? ["remember", "understand", "apply"] : ks === "ks2" ? ["remember", "understand", "apply", "analyse"] : ["remember", "understand", "apply", "analyse", "evaluate"];
  const cfu = generateQuestions({ topic, terms, subject, levels: cfuLevels, count: cfuLevels.length + 1, seed: seed + 3 });
  return {
    title: input.title || capitalise(topic), subject, year, topic, objective: objective || `To ${body}`, duration, contexts, groupSize, resources, seed, patternId: pattern.id,
    successCriteria: successCriteria(objective || body, topic), phases, vocab, cfu, misconceptions: misc.map((m) => `${m.text} ${m.fix}`),
    adaptations: adaptationsFor(contexts), assessment: pickN(f.assess, 3, r), homework: pickN(f.homework, 1, r)[0] ?? "", exit: exitTicket({ topic, terms, subject, objective, seed: seed + 5 }), checklist: checklist({ resources, contexts, subject, pattern, phases, groupSize }), locks: {},
  };
}

/**
 * "Try another structure": a new pattern and new prompts, keeping anything locked. Locked phases stay as they are (content and
 * length); the other phases are re-planned in the remaining time. Locked sections (vocab, cfu, ...) are kept too.
 */
export function regenerateLesson(lesson, extra = {}) {
  const fresh = generateLesson({ ...lesson, ...extra, seed: (lesson.seed ?? 1) + 17 + (extra.bump ?? 0), avoidPattern: lesson.patternId });
  const out = { ...lesson, seed: fresh.seed, patternId: fresh.patternId };
  const locked = lesson.phases.map((p, i) => ({ p, i })).filter((x) => x.p.locked);
  if (locked.length === lesson.phases.length) return { ...lesson, phases: lesson.phases.map((p) => ({ ...p })) }; // everything is locked: nothing to change
  let phases = fresh.phases.filter((np) => !locked.some((x) => x.p.type === np.type));
  // put each locked phase back near its old position
  for (const { p, i } of locked) { const at = Math.min(i, phases.length); phases.splice(at, 0, { ...p }); }
  if (!phases.length) phases = lesson.phases.map((p) => ({ ...p }));
  const fixed = phases.reduce((a, p) => a + (p.locked ? p.mins : 0), 0);
  const free = phases.filter((p) => !p.locked); const room = lesson.duration - fixed;
  if (free.length && room >= free.length) { const m = allocate(free.map((p) => p.mins), room, 1); let j = 0; phases = phases.map((p) => (p.locked ? p : { ...p, mins: m[j++] })); }
  else if (fixed > 0 || free.length) { const m = allocate(phases.map((p) => p.mins), lesson.duration, 1); phases = phases.map((p, i) => ({ ...p, mins: m[i] })); }
  out.phases = phases;
  const L = lesson.locks ?? {};
  for (const k of ["vocab", "cfu", "misconceptions", "assessment", "homework", "successCriteria", "exit", "checklist", "adaptations"]) out[k] = L[k] ? lesson[k] : fresh[k];
  return out;
}

// ---- unit sequencing -------------------------------------------------------------------------------------------------
const STAGES = [
  { id: "launch", label: "Launch and prior knowledge", verb: "identify and describe", tail: "the key ideas of" },
  { id: "core", label: "Core knowledge", verb: "explain", tail: "the key ideas in" },
  { id: "model", label: "Model and practise", verb: "use", tail: "what we know to work with" },
  { id: "deepen", label: "Deepen", verb: "compare and categorise", tail: "ideas within" },
  { id: "apply", label: "Apply to new contexts", verb: "apply", tail: "what we know about" },
  { id: "analyse", label: "Analyse and connect", verb: "analyse", tail: "how the parts of" },
  { id: "evaluate", label: "Evaluate", verb: "justify a view on", tail: "" },
  { id: "review", label: "Review and assess", verb: "show what we know about", tail: "" },
];
/** Which earlier lessons (by position) a lesson in a unit should revisit: the one before, one three back, and the first once the unit is under way. */
export const spiralFor = (i) => [...new Set([i - 1, i - 3, i >= 4 ? 0 : -1].filter((x) => x >= 0 && x < i))];
/** A sequence of lesson outlines for a unit, with a spiral of retrieval: each lesson revisits the one before, one from a few lessons back, and the first. */
export function sequenceUnit({ topic, count = 6 }) {
  const n = clamp(Math.round(count), 2, 12); const t = String(topic ?? "").trim() || "the topic";
  const pick = (i) => (i === 0 ? 0 : i === n - 1 ? 7 : i === n - 2 && n > 3 ? 6 : Math.min(5, 1 + Math.floor(((i - 1) / Math.max(1, n - 3)) * 5)));
  return Array.from({ length: n }, (_, i) => {
    const st = STAGES[pick(i)]; const retrieveFrom = spiralFor(i);
    return { n: i + 1, stage: st.id, stageLabel: st.label, title: `${t}: ${st.label.toLowerCase()}`, topic: t, objective: `To ${st.verb} ${st.tail ? st.tail + " " : ""}${t}`.replace(/\s+/g, " "), retrieveFrom };
  });
}

// ---- text export -----------------------------------------------------------------------------------------------------
const ul = (a) => a.map((x) => `- ${x}`).join("\n");
export function lessonToMarkdown(l) {
  const ks = keyStageOf(l.year); const pat = PATTERN_BY_ID[l.patternId];
  const L = [`# ${l.title}`, "", `${SUBJECT_LABEL[l.subject] ?? l.subject} | ${YEAR_LABEL[l.year] ?? l.year} | ${l.duration} minutes${pat ? ` | structure: ${pat.name}` : ""}`, "", "## Learning objective", l.objective, "", "## Success criteria", ul(l.successCriteria ?? []), "", "## Lesson timeline"];
  L.push(...l.phases.map((p, i) => `${i + 1}. **${p.title}** (${p.mins} min, ${PHASE_TYPES[p.type]?.label ?? p.type})`));
  for (const p of l.phases) { L.push("", `### ${p.title} (${p.mins} min)`, "", "Teacher:", ...String(p.teacher).split("\n").filter(Boolean).map((x) => `- ${x.replace(/^\d+\.\s/, "")}`), "", `Pupils: ${p.pupil}`); if (p.access?.length) L.push("", "Access:", ul(p.access)); }
  L.push("", "## Key vocabulary", ...l.vocab.map((v) => `- **${v.word}**${v.def ? `: ${v.def}` : ""}`), "", "## Checking for understanding", ...l.cfu.map((c, i) => `${i + 1}. [${c.level}] ${c.q}`));
  L.push("", "## Common misconceptions", ul(l.misconceptions), "", "## Adaptations and access");
  for (const a of l.adaptations ?? []) L.push(`**${a.label}**`, ul(a.items));
  if (!l.adaptations?.length) L.push("No specific needs chosen.");
  L.push("", "## Assessment ideas", ul(l.assessment), "", "## Exit ticket", ...(l.exit ?? []).map((e, i) => `${i + 1}. ${e.q}`), "", "## Homework (optional)", l.homework || "None set.", "", "## Resource checklist", ...l.checklist.map((c) => `- [${c.done ? "x" : " "}] ${c.text}`));
  if (l.reflection && (l.reflection.well || l.reflection.even)) L.push("", "## Reflection", `Went well: ${l.reflection.well}`, `Even better if: ${l.reflection.even}`, ...(l.reflection.actions ?? []).map((a) => `- [${a.done ? "x" : " "}] ${a.text}`));
  L.push("", "_Drafted with Scaffold's built-in teaching patterns. Check everything before use._");
  return L.join("\n");
}
export const lessonToText = (l) => lessonToMarkdown(l).replace(/^#{1,3} (.*)$/gm, (_, h) => h.toUpperCase()).replace(/\*\*/g, "").replace(/^_(.*)_$/gm, "$1");
export { objectiveBody, bloomOf };
