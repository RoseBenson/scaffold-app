// Lesson Coach: a rule-based review of a plan against well-known, evidence-informed teaching principles. It offers prompts, not a
// judgement: strengths and things to consider, each tied to a part of the plan, with a one-click fix where one can be automated.
// Original wording. No score, no AI, no DOM, no storage.
import { PHASE_TYPES } from "./patterns.js";
import { balance, allocate, ADAPT, successCriteria } from "./planner.js";
import { generateQuestions, exitTicket, buildStarter } from "./questions.js";
import { checkObjective, BLOOM_IDS } from "./lang.js";
import { keyStageOf, TALK_CAP, CONTEXT_LABEL } from "./subjects.js";
import { makeId } from "./util.js";
import { classNeeds } from "./model2.js";

const sum = (a) => a.reduce((x, y) => x + y, 0);
const mins = (l, ...types) => sum(l.phases.filter((p) => types.includes(p.type)).map((p) => p.mins));
const textOf = (p) => `${p.title} ${p.teacher} ${p.pupil}`;
const firstIdx = (l, ...types) => l.phases.findIndex((p) => types.includes(p.type));
const words = (s) => new Set(String(s).toLowerCase().match(/[a-z]{4,}/g) ?? []);
export const PRINCIPLES = ["Review of prior learning", "Small steps", "Frequent questioning", "Modelling and worked examples", "Guided practice before independence", "Checking understanding", "A high success rate", "Spaced retrieval", "Cognitive load", "Talk and pupil activity", "Assessment matched to the objective", "Access for your class", "Time protected for the close"];

export function coachReview(l, env = {}) {
  const ks = keyStageOf(l.year); const cap = TALK_CAP[ks] ?? 18; const total = l.duration; const good = []; const ask = [];
  const S = (principle, text, where) => good.push({ principle, text, where });
  const C = (principle, title, detail, where, fix = null) => ask.push({ principle, title, detail, where, fix });
  const starter = l.phases.find((p) => p.type === "starter");

  // 1 review of prior learning, and 8 spaced retrieval
  const recalls = starter && (starter.retrieval?.length || /retriev|recall|do now|quiz|quick-fire|from memory|spiral/i.test(textOf(starter)));
  if (recalls) S(PRINCIPLES[0], "The lesson opens by bringing earlier learning back to mind, which gives new ideas something to attach to.", "Starter");
  else C(PRINCIPLES[0], "Open with a look back", "Pupils learn new material more securely when they first recall what they already know. A short do-now of three questions would do it.", "Starter", { type: "addStarter", label: "Add a short retrieval starter" });
  const spaced = (starter?.retrieval ?? []).some((r) => r.age >= 14);
  if (spaced) S(PRINCIPLES[7], "The retrieval starter reaches back a fortnight or more. Spacing like this helps knowledge last.", "Starter");
  else if (recalls || starter) C(PRINCIPLES[7], "Space some of the retrieval", "Mix at least one question from weeks ago, not only last lesson. Forgetting a little before recalling is what makes memory stronger.", "Starter", (env.lessons ?? []).filter((x) => x.id !== l.id && !x.archived).length >= 2 ? { type: "addRetrieval", label: "Draw spaced questions from my saved lessons" } : null);

  // 2 small steps
  const longInput = l.phases.filter((p) => p.type === "input" && p.mins > cap); const inputShare = mins(l, "input") / total;
  if (longInput.length || inputShare > 0.4) C(PRINCIPLES[1], "Break the teaching into smaller steps", `${longInput[0] ? `“${longInput[0].title}” runs for ${longInput[0].mins} minutes. ` : ""}Teacher input takes ${Math.round(inputShare * 100)}% of the lesson. Short explanations, each followed by something for pupils to do, keep attention and show you who is ready.`, longInput[0]?.title ?? "Teacher input", { type: "capInput", cap, label: `Cap each input at ${cap} minutes and give the time to practice` });
  else if (l.phases.length >= 4) S(PRINCIPLES[1], "Teaching is shared across several shorter phases rather than one long explanation.", "Timeline");

  // 3 frequent questioning
  const levels = new Set(l.cfu.map((c) => c.level).filter((x) => BLOOM_IDS.includes(x)));
  if (l.cfu.length >= 4 && levels.size >= 3) S(PRINCIPLES[2], `There are ${l.cfu.length} checking questions across ${levels.size} levels of thinking.`, "Checking for understanding");
  else C(PRINCIPLES[2], "Plan more questions, across more levels", `There ${l.cfu.length === 1 ? "is one question" : `are ${l.cfu.length} questions`}. Aim for a question every few minutes and a mix from recall up to reasoning.`, "Checking for understanding", { type: "addCfu", label: "Add checking questions at the missing levels" });

  // 4 modelling
  const models = l.phases.some((p) => ["input", "guided"].includes(p.type) && /model|worked example|think aloud|think-aloud|i do\b|demonstrate|walk through/i.test(textOf(p)));
  if (models) S(PRINCIPLES[3], "There is a modelling or worked-example moment, so pupils see the thinking and not only the answer.", "Teacher input");
  else if (firstIdx(l, "independent", "practical") >= 0) C(PRINCIPLES[3], "Show the thinking first", "Before pupils work alone, a worked example with you thinking aloud shows what good looks like and cuts the chance of practising mistakes.", "Phases", { type: "addPhase", label: "Add a worked-example phase" });

  // 5 guided before independent
  const gi = firstIdx(l, "guided"), ii = firstIdx(l, "independent", "practical");
  if (ii >= 0) { if (gi >= 0 && gi < ii) S(PRINCIPLES[4], "Pupils practise together with support before they work alone.", "Guided practice"); else C(PRINCIPLES[4], "Add practice with support first", "Pupils do better alone once they have tried it with you and a partner. A short guided phase before the independent task is a bridge.", "Phases", { type: "addGuided", label: "Add a guided-practice phase before the task" }); }

  // 6 checking understanding
  const checks = l.phases.some((p) => /whiteboard|cold call|show me|thumb|hinge|signal|all pupils respond|fingers/i.test(textOf(p)));
  if (checks && l.cfu.length) S(PRINCIPLES[5], "Responses are gathered from everyone (for example whiteboards or a signal), not only the volunteers.", "Teacher input");
  else if (l.cfu.length) C(PRINCIPLES[5], "Get a response from everyone", "Hands up tells you about the keen few. Mini whiteboards, a show-me signal or cold calling tell you about the room.", "Teacher input", { type: "appendCheck", label: "Add an all-pupil check to the input" });

  // 7 high success rate
  if (l.successCriteria.length < 2) C(PRINCIPLES[6], "Say what success looks like", "With two or three clear success criteria pupils can tell whether they are on track. Plan for most to be right most of the time when they first practise alone.", "Details and objective", { type: "regenCriteria", label: "Write success criteria from the objective" });
  else if (ii >= 0 && gi >= 0 && gi < ii && mins(l, "guided") / total >= 0.12) S(PRINCIPLES[6], "Enough supported practice is planned that most pupils should succeed when they start alone, and the success criteria say what good looks like.", "Success criteria");

  // 9 cognitive load
  const maxVocab = ks === "ks1" || ks === "ks2" ? 5 : 8;
  if (l.vocab.length > maxVocab) C(PRINCIPLES[8], "Keep new words to a manageable few", `${l.vocab.length} key words is a lot to hold at once. Pre-teach the three or four that matter most, and bring the others back in later lessons.`, "Key vocabulary");
  else if (l.phases.length > 7 && total < 70) C(PRINCIPLES[8], "Fewer switches between activities", `${l.phases.length} phases in ${total} minutes means lots of changes. Each switch costs attention and time.`, "Timeline");
  else S(PRINCIPLES[8], "The amount of new vocabulary and the number of activity changes look manageable.", "Key vocabulary");

  // 10 talk and pupil activity
  const bal = balance(l.phases, ks); const hasTalk = l.phases.some((p) => p.type === "discussion");
  if (bal.teacher > 45 || (!hasTalk && total >= 40)) C(PRINCIPLES[9], "Give pupils more of the talking", bal.teacher > 45 ? `Roughly ${bal.teacher}% of the lesson is teacher talk. Partner talk with a clear question lets every pupil rehearse an answer.` : "There is no discussion phase. Structured partner talk helps pupils process and explain.", "Lesson balance", { type: "addTalk", label: "Add a short partner-talk phase" });
  else if (bal.teacher <= 45 && bal.teacher > 15) S(PRINCIPLES[9], `The balance looks healthy, at about ${bal.teacher}% teacher talk and ${bal.pupil}% pupil activity.`, "Lesson balance");

  // 11 assessment matched to the objective
  const obj = checkObjective(l.objective); const exitQs = l.exit.filter((e) => e.level !== "confidence"); const ow = words(`${l.objective} ${l.topic}`); const ew = words(exitQs.map((e) => e.q).join(" "));
  const overlap = [...ow].filter((w) => ew.has(w)).length;
  if (!obj.ok) C(PRINCIPLES[10], "Make the objective something you can check", obj.tips[0] ?? "An objective with an observable verb makes it easier to design the exit question.", "Details and objective");
  else if (exitQs.length >= 2 && overlap >= 1) S(PRINCIPLES[10], "The objective is measurable and the exit ticket asks about the same content.", "Exit ticket");
  else C(PRINCIPLES[10], "Match the exit ticket to the objective", exitQs.length < 2 ? "The exit ticket has fewer than two questions on the learning. One recall and one application is a good minimum." : "The exit questions do not seem to mention the topic of the objective. Check that they test what you taught.", "Exit ticket", { type: "regenExit", label: "Write a new exit ticket from the objective" });

  // 12 access
  const need = new Set(l.contexts); const cls = env.cls; const fromClass = Object.keys(classNeeds(cls)).filter((k) => !need.has(k) && k in ADAPT);
  const missing = [...need].filter((k) => k in ADAPT && !l.adaptations.some((a) => a.tag === k));
  if (missing.length || fromClass.length) C(PRINCIPLES[11], "Add access ideas for the whole class", `${missing.length ? `No ideas yet for ${missing.map((k) => CONTEXT_LABEL[k]).join(", ")}. ` : ""}${fromClass.length ? `Your class profile includes ${fromClass.map((k) => CONTEXT_LABEL[k]).join(", ")}, which this plan does not mention. ` : ""}These are general ideas; you know the individual pupils.`, "Adaptations and access", { type: "addAdaptation", tags: [...missing, ...fromClass], label: "Add the general ideas to this plan" });
  else if (need.size) S(PRINCIPLES[11], `Access ideas are in place for ${[...need].map((k) => CONTEXT_LABEL[k]).join(", ")}.`, "Adaptations and access");
  else C(PRINCIPLES[11], "Name who is in the room", "No class context is chosen, so the plan holds no access ideas. Choose the contexts that apply (or link a class profile) and general ideas appear.", "Adaptations and access");

  // 13 time protected for the close
  const plen = mins(l, "plenary");
  if (total >= 35 && plen < 3) C(PRINCIPLES[12], "Protect time for the close", `The plenary has ${plen} minute${plen === 1 ? "" : "s"}. Three minutes is enough for an exit ticket and a look back at the objective.`, "Timeline", { type: "plenaryMin", label: "Give the plenary three minutes" });
  else if (plen >= 3) S(PRINCIPLES[12], "There is time to close the lesson and check what pupils learnt.", "Timeline");

  return { strengths: good, considerations: ask, headline: `${good.length} ${good.length === 1 ? "strength" : "strengths"} and ${ask.length} ${ask.length === 1 ? "thing" : "things"} to consider. These are prompts to think with, not a verdict on the lesson.` };
}

// ---- one-click fixes ---------------------------------------------------------------------------------------------------
/** Takes `n` minutes from the longest unlocked phases (keeping every phase at 2 or more), or re-spreads time if that cannot be done. */
function fit(l, newPhase, at) {
  const phases = l.phases.map((p) => ({ ...p })); phases.splice(at, 0, newPhase); let need = newPhase.mins;
  while (need > 0) { const donor = phases.filter((p) => p !== newPhase && !p.locked && p.mins > 2).sort((a, b) => b.mins - a.mins)[0]; if (!donor) break; donor.mins -= 1; need -= 1; }
  if (need > 0 || sum(phases.map((p) => p.mins)) !== l.duration) { const m = allocate(phases.map((p) => p.mins), l.duration, 1); phases.forEach((p, i) => (p.mins = m[i])); }
  return phases;
}
const newPhase = (type, title, teacher, pupil, m) => ({ id: makeId(), type, title, mins: m, teacher, pupil, access: [], locked: false });
/** Applies a fix returned by coachReview. Returns { lesson, message } with a new lesson object, or the same lesson and a reason. */
export function applyFix(lesson, fix, env = {}) {
  const l = structuredClone(lesson); const ks = keyStageOf(l.year); const terms = l.vocab.map((v) => v.word); const seed = (l.seed ?? 1) + 31;
  const same = (message) => ({ lesson, message, changed: false }); const done = (message) => ({ lesson: l, message, changed: true });
  const share = (f) => Math.max(3, Math.round(l.duration * f));
  if (["addPhase", "addGuided", "addTalk"].includes(fix?.type) && l.phases.length >= 12) return same("A lesson can have up to twelve phases, so nothing was added.");
  switch (fix?.type) {
    case "addStarter": {
      const s = l.phases.findIndex((p) => p.type === "starter"); const qs = (env.lessons ?? []).filter((x) => x.id !== l.id && !x.archived).length >= 2 ? buildStarter(env.lessons.filter((x) => x.id !== l.id), { today: env.today, subject: l.subject, n: 3, seed }).items.map((x) => x.q) : generateQuestions({ topic: l.topic, terms, subject: l.subject, levels: ["remember"], count: 3, seed }).map((x) => x.q);
      const text = `Retrieval do-now. Pupils answer from memory before checking:\n${qs.map((q, n) => `${n + 1}. ${q}`).join("\n")}`;
      if (s >= 0) { if (l.phases[s].locked) return same("The starter is locked, so it was not changed."); l.phases[s].teacher = `${text}\n${l.phases[s].teacher}`; l.phases[s].retrieval = qs.map((q) => ({ q, from: "", age: 0 })); return done("Added a retrieval do-now to the start of your starter."); }
      const p = newPhase("starter", "Retrieval starter", text, "Pupils answer from memory in silence, then check and correct in a different colour.", Math.min(share(0.1), 6)); p.retrieval = qs.map((q) => ({ q, from: "", age: 0 })); l.phases = fit(l, p, 0); return done("Added a short retrieval starter and took the time from the longest phase."); }
    case "addRetrieval": {
      const items = buildStarter((env.lessons ?? []).filter((x) => x.id !== l.id), { today: env.today, subject: l.subject, n: 4, seed }).items; if (!items.length) return same("There are not enough saved lessons to draw from yet.");
      const s = l.phases.find((p) => p.type === "starter"); if (!s) return same("There is no starter to add them to."); if (s.locked) return same("The starter is locked, so it was not changed.");
      s.retrieval = items.map((x) => ({ q: x.q, from: x.title, age: x.age })); s.teacher = `Retrieval do-now, spaced over time:\n${items.map((x, n) => `${n + 1}. ${x.q}  (${x.label.toLowerCase()})`).join("\n")}\n${s.teacher.split("\n").filter((x) => !/^\d+\./.test(x) && !/^Retrieval/.test(x)).join("\n")}`.trim(); return done("Replaced the starter questions with spaced ones from your saved lessons."); }
    case "capInput": {
      const cap = fix.cap ?? TALK_CAP[ks] ?? 18; let freed = 0; const unl = l.phases.filter((p) => p.type === "input" && !p.locked && p.mins > cap); if (!unl.length) return same("Nothing to change, or the long input is locked.");
      for (const p of unl) { freed += p.mins - cap; p.mins = cap; } const to = l.phases.find((p) => ["guided"].includes(p.type) && !p.locked) ?? l.phases.find((p) => ["independent", "practical"].includes(p.type) && !p.locked) ?? l.phases.find((p) => !p.locked && !unl.includes(p)); if (!to) return same("There was no unlocked phase to give the time to."); to.mins += freed;
      return done(`Shortened the long input to ${cap} minutes and gave ${freed} minutes to “${to.title}”.`); }
    case "addCfu": {
      if (l.locks?.cfu) return same("The checking questions are locked, so they were not changed.");
      const have = new Set(l.cfu.map((c) => c.level)); const want = (ks === "ks1" ? ["remember", "understand", "apply"] : ["remember", "understand", "apply", "analyse", "evaluate"]); const missing = want.filter((x) => !have.has(x)); const levels = missing.length ? missing : want;
      const need = Math.max(2, 5 - l.cfu.length); const add = generateQuestions({ topic: l.topic, terms, subject: l.subject, levels, count: need, seed }).filter((q) => !l.cfu.some((c) => c.q === q.q)); if (!add.length) return same("No new questions could be made."); l.cfu.push(...add.slice(0, 6)); return done(`Added ${add.length} checking question${add.length === 1 ? "" : "s"}.`); }
    case "addPhase": { const at = Math.max(0, firstIdx(l, "guided", "independent", "practical")); const p = newPhase("input", "Worked example (I do)", `Model one example in full and think aloud: “First I notice… so I decide… because…”. Leave one deliberate slip for pupils to spot.\nAsk: “Why did I do that step?” before you reveal the reason.`, "Pupils watch, then explain each step to a partner in their own words.", share(0.12)); l.phases = fit(l, p, at); return done("Added a worked-example phase before the practice."); }
    case "addGuided": { const at = Math.max(0, firstIdx(l, "independent", "practical")); const p = newPhase("guided", "Practise together (we do)", "Work a second example with pupils doing more of the thinking: “You tell me the next step.” Fade your support, then circulate and prompt with questions.", "Pupils attempt each step on mini whiteboards, check with a partner, then compare with you.", share(0.2)); l.phases = fit(l, p, at); return done("Added a guided-practice phase before the independent task."); }
    case "appendCheck": {
      const i = l.phases.findIndex((p) => p.type === "input" && !p.locked); const j = i >= 0 ? i : l.phases.findIndex((p) => !p.locked && ["guided", "starter"].includes(p.type)); if (j < 0) return same("There was no unlocked phase to add this to.");
      l.phases[j].teacher = `${l.phases[j].teacher}\nCheck everyone, not only volunteers: ask${l.cfu[0] ? ` “${l.cfu[0].q}”` : " a hinge question"} and have all pupils show an answer on mini whiteboards at your signal.`.trim(); return done(`Added an all-pupil check to “${l.phases[j].title}”.`); }
    case "regenCriteria": { if (l.locks?.successCriteria) return same("Success criteria are locked."); l.successCriteria = successCriteria(l.objective, l.topic); return done("Wrote success criteria from your objective."); }
    case "addTalk": { const at = Math.max(1, firstIdx(l, "independent", "practical")); const p = newPhase("discussion", "Partner talk", "Pose one question and give thirty seconds of silent thinking time. Pupils then talk in pairs: one speaks, one listens and summarises, then swap.\nListen in and pick two ideas to share, naming the thinking rather than the pupil.", "Pupils rehearse an answer aloud with a partner, then share one idea.", share(0.1)); l.phases = fit(l, p, at); return done("Added a short partner-talk phase."); }
    case "regenExit": { if (l.locks?.exit) return same("The exit ticket is locked."); l.exit = exitTicket({ topic: l.topic, terms, subject: l.subject, objective: l.objective, seed }); return done("Wrote a new exit ticket from your objective and topic."); }
    case "addAdaptation": { if (l.locks?.adaptations) return same("Adaptations are locked."); let n = 0; for (const t of fix.tags ?? []) { if (!(t in ADAPT)) continue; if (!l.contexts.includes(t)) l.contexts.push(t); if (!l.adaptations.some((a) => a.tag === t)) { l.adaptations.push({ tag: t, label: CONTEXT_LABEL[t], items: [...ADAPT[t].general] }); n++; } } return n ? done(`Added general ideas for ${n} ${n === 1 ? "context" : "contexts"}.`) : same("Nothing to add."); }
    case "plenaryMin": { const p = l.phases.find((x) => x.type === "plenary" && !x.locked); if (!p) return same("The plenary is locked or missing."); const need = 3 - p.mins; if (need <= 0) return same("The plenary already has three minutes."); const donor = l.phases.filter((x) => x !== p && !x.locked && x.mins - need >= 2).sort((a, b) => b.mins - a.mins)[0]; if (!donor) return same("There was no phase to take the time from."); donor.mins -= need; p.mins += need; return done(`Gave the plenary three minutes, taken from “${donor.title}”.`); }
    default: return same("That suggestion cannot be applied automatically.");
  }
}
