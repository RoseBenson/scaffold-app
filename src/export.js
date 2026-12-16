// Plain-text and markdown versions of the printable pages, so anything on screen can be copied or downloaded. Pure functions.
import { SUBJECT_LABEL, YEAR_LABEL } from "./subjects.js";
import { bloomLabel } from "./lang.js";

const lines = (a) => a.filter((x) => x != null).join("\n");
export function starterQuestions(l) {
  const st = l.phases.find((p) => p.type === "starter");
  if (st?.retrieval?.length) return st.retrieval.map((r) => r.q);
  return l.cfu.filter((c) => c.level === "remember").slice(0, 3).map((c) => c.q);
}
export function taskText(l) { const t = l.phases.find((p) => ["independent", "practical"].includes(p.type)); return t ? `${t.title}: ${t.pupil}` : ""; }
export function worksheetText(l) {
  return lines([`${l.title}`, `${SUBJECT_LABEL[l.subject]} | ${YEAR_LABEL[l.year]}`, "Name (initials): ________   Date: ________", "", `Learning objective: ${l.objective}`, "Success criteria:", ...l.successCriteria.map((s) => `[ ] ${s}`), "", "Do now:", ...starterQuestions(l).map((q, i) => `${i + 1}. ${q}\n   ______________________________`), "", `Task: ${taskText(l)}`, "", "Check your understanding:", ...l.cfu.slice(0, 5).map((c, i) => `${i + 1}. ${c.q}\n   ______________________________`), "", "Key words:", ...l.vocab.map((v) => `- ${v.word}${v.def ? ": " + v.def : ""}`), "", "How confident am I? 1 (not yet) 2 3 4 (very)"]);
}
export const vocabText = (l) => lines([`Vocabulary mat: ${l.title}`, "", ...l.vocab.map((v) => `${v.word}\n  Meaning: ${v.def || "______________________"}\n  My sentence: ______________________`)]);
export const exitText = (l) => lines([`Exit ticket: ${l.title}`, "Name (initials): ________", "", ...l.exit.map((e, i) => `${i + 1}. ${e.q}\n   ______________________________`)]);
export const setText = (s) => lines([s.title, "", ...s.items.map((i, n) => `${n + 1}. ${i.q}${i.level && i.level !== "confidence" ? `  [${bloomLabel(i.level)}]` : ""}`)]);
export const setKeyText = (s) => lines([`${s.title}: answer key`, "", ...s.items.map((i, n) => `${n + 1}. ${i.a ?? "(no answer recorded)"}`)]);
export function versionToMarkdown(title, v, original) {
  const L = [`# ${title}: ${v.label} version`, "", `Reading scores: Flesch-Kincaid grade ${v.stats.fk}, reading ease ${v.stats.ease}, SMOG ${v.stats.smog}${original ? ` (original: ${original.fk}, ${original.ease}, ${original.smog})` : ""}.`, ""];
  if (v.pre.length) L.push("## Words to know", ...v.pre.map((p) => `- **${p.word}**${p.def ? `: ${p.def}` : ""}`), "");
  L.push("## Text", "", v.text, "");
  if (v.questions.length) { L.push("## Questions"); for (const q of v.questions) { L.push(`${q.n}. ${q.text}`); if (q.hint) L.push(`   - ${q.hint}`); if (q.starters.length) L.push(`   - Start with: ${q.starters.join(" / ")}`); if (q.bank.length) L.push(`   - Word bank: ${q.bank.join(", ")}`); if (q.challenge) L.push(`   - ${q.challenge}`); } L.push(""); }
  if (v.extras.challenge?.length) L.push("## Challenge questions", ...v.extras.challenge.map((c, i) => `${i + 1}. ${c}`), "");
  if (v.extras.upgrades?.length) L.push("## Word upgrades to try", ...v.extras.upgrades.map((u) => `- ${u.from} -> ${u.to}`), "");
  if (v.extras.wordBank?.length) L.push("## Word bank", v.extras.wordBank.join(", "), "");
  L.push("_Drafted by rules in Scaffold. The teacher must read and check this version before use._");
  return L.join("\n");
}
