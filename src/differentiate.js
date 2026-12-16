// The differentiator: turns one text (and optional questions) into support, core and stretch versions using plain, checkable
// rules: sentence splitting at safe joins, a list of complex-to-simple word swaps, vocabulary pre-teach, sentence starters and
// hints. It counts and rewrites patterns; it does not understand the text, so a teacher must read every version.
import { paragraphsOf, splitSentences, wordsOf, readability, keywords, syllables, wordDiff, capitalise, stem, STOP } from "./text.js";
import { SUBSTITUTIONS, SUB_KEYS, UPGRADES, KNOWN_LONG, SENTENCE_STARTERS, questionKind } from "./lang.js";
import { glossaryFor } from "./subjects.js";
import { rng, pickN } from "./util.js";

export const LIMITS = { text: 12000, questions: 20 };
const SUBJECT_STARTS = new Set("he she it they we i you the this that these those there a an his her their its our my then people some many most all each one his".split(" "));
const SUBORDINATORS = /^(if|when|while|although|though|because|as|since|after|before|unless|until|whereas|once)\b/i;
const WHICH_VERBS = /^which (means|is|was|are|were|shows|makes|allows|helps|gives|causes|leads|meant|made|let|gave|has|have|had|can|could|will|would|did|does|led|produces|provides|enables|explains|helped|caused)\b/i;
const n = (s) => (s.match(/\S+/g) ?? []).length;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const CONNECT = new Set(["however", "nevertheless", "therefore", "consequently", "thus", "hence"]);
const SWAP_RE = new RegExp("\\b(" + SUB_KEYS.map(esc).join("|") + ")\\b(,?)", "gi");

/** Splits one over-long sentence into shorter ones at safe joins only (semicolons, ", and"/", but"/", so" before a new subject, ", which is/means…", "because"). */
export function splitLong(sentence, max = 16, depth = 0) {
  const s = sentence.trim();
  if (n(s) <= max || depth > 4 || /[?]$/.test(s)) return [s];
  const end = /[.!]['"”’)]*$/.test(s) ? "" : ".";
  const cands = [];
  const consider = (idx, len, kind) => { const left = s.slice(0, idx).trim(); const right = s.slice(idx + len).trim(); if (n(left) >= 4 && n(right) >= 4) cands.push({ left, right, kind }); };
  let m; const semi = /;\s+/g; while ((m = semi.exec(s))) consider(m.index, m[0].length, "semi");
  const join = /,\s+(and|but|so)\s+/gi; while ((m = join.exec(s))) { const rest = s.slice(m.index + m[0].length); const first = rest.split(/\s+/)[0]; if (startsClause(first, rest)) consider(m.index, m[0].length, m[1].toLowerCase()); }
  const which = /,\s+(?=which\s)/gi; while ((m = which.exec(s))) { if (WHICH_VERBS.test(s.slice(m.index + m[0].length))) consider(m.index, m[0].length, "which"); }
  const bec = /\s+because\s+/gi; while ((m = bec.exec(s))) { if (!SUBORDINATORS.test(s) && m.index > 0) consider(m.index, m[0].length, "because"); }
  if (!cands.length) return [s];
  cands.sort((a, b) => Math.abs(n(a.left) - n(a.right)) - Math.abs(n(b.left) - n(b.right)));
  const c = cands[0]; const left = c.left.replace(/[,;:]+$/, "") + "."; let right = c.right;
  if (c.kind === "but") right = "But " + right; else if (c.kind === "so") right = "So " + right; else if (c.kind === "because") right = "This is because " + right;
  else if (c.kind === "which") right = "This " + right.replace(/^which\s+/i, ""); else right = capitalise(right);
  right = right + end;
  return [...splitLong(left, max, depth + 1), ...splitLong(right, max, depth + 1)];
}
function startsClause(first, rest) { const w = first.toLowerCase().replace(/[^a-z]/g, ""); return SUBJECT_STARTS.has(w) || (/^[A-Z][a-z]+/.test(first) && !/^(Then|And|But)$/.test(first) && rest.length > 0); }

const fixArticles = (s) => s.replace(/\b(a|an)\s+([A-Za-z]+)/gi, (all, art, w) => { const vowel = /^[aeiou]/i.test(w) && !/^(uni|use|usu|eu|one|once|ubiq)/i.test(w) || /^(hour|honest|heir|honour)/i.test(w); const want = vowel ? "an" : "a"; return art.toLowerCase() === want ? all : (art[0] === art[0].toUpperCase() ? capitalise(want) : want) + " " + w; });
/** Replaces complex words and phrases with simpler ones, except the words in `keep`. Returns the new sentence and the swaps made. */
export function simplifyWords(sentence, keep = new Set()) {
  const swaps = [];
  let out = sentence.replace(SWAP_RE, (all, w, comma) => {
    const key = w.toLowerCase(); if (keep.has(key)) return all; let to = SUBSTITUTIONS.get(key); if (!to) return all;
    if (/^[A-Z]/.test(w)) to = capitalise(to);
    swaps.push({ from: w, to });
    const dropComma = comma && CONNECT.has(key) && ["but", "so"].includes(to.toLowerCase()); // "However," becomes "But", with no stray comma
    return to + (dropComma ? "" : comma);
  });
  if (swaps.length) out = fixArticles(out);
  return { text: out, swaps };
}

/** One entry per word worth pre-teaching: subject glossary matches first, then long unusual words, each with the sentence it appears in. */
export function preTeach(text, { subject = "other", keep = [], max = 8 } = {}) {
  const sents = paragraphsOf(text).flatMap((p) => p.sentences); const out = []; const seen = new Set();
  const context = (w) => { const k = stem(w.toLowerCase()); const s = sents.find((x) => wordsOf(x).some((t) => stem(t.toLowerCase()) === k)); return s && s.length > 150 ? s.slice(0, 147) + "…" : s ?? ""; };
  const textStems = new Set(wordsOf(text).map((w) => stem(w.toLowerCase())));
  for (const k of keep) { const w = String(k).trim().toLowerCase(); if (w && !seen.has(stem(w)) && textStems.has(stem(w))) { seen.add(stem(w)); out.push({ word: w, def: "", context: context(w), source: "yours" }); } }
  for (const g of glossaryFor(subject)) { const k = stem(g.word.toLowerCase()); if (!g.word.includes(" ") && textStems.has(k) && !seen.has(k)) { seen.add(k); out.push({ word: g.word, def: g.def, context: context(g.word), source: "glossary" }); } }
  const long = wordsOf(text).map((w) => w.toLowerCase()).filter((w) => (syllables(w) >= 3 || w.length >= 9) && !KNOWN_LONG.has(w) && !STOP.has(w) && !/^[0-9]/.test(w));
  const freq = new Map(); for (const w of long) freq.set(stem(w), { w, c: (freq.get(stem(w))?.c ?? 0) + 1 });
  for (const [k, v] of [...freq.entries()].sort((a, b) => b[1].c - a[1].c || b[1].w.length - a[1].w.length)) { if (!seen.has(k)) { seen.add(k); out.push({ word: v.w, def: "", context: context(v.w), source: "text" }); } }
  return out.slice(0, max);
}

const content = (q) => new Set(wordsOf(q).map((w) => w.toLowerCase()).filter((w) => w.length > 3 && !STOP.has(w)).map(stem));
/** Which paragraph shares the most content words with a question (1-based), or 0 when none do. */
export function bestParagraph(question, paras) {
  const qs = content(question); let best = 0, top = 0;
  paras.forEach((p, i) => { const ps = new Set(wordsOf(p.text).map((w) => stem(w.toLowerCase()))); let c = 0; for (const w of qs) if (ps.has(w)) c++; if (c > top) { top = c; best = i + 1; } });
  return best;
}
export function parseQuestions(raw) { return String(raw ?? "").split("\n").map((l) => l.replace(/^\s*(?:q?\d+[.):]|[-*•])\s*/i, "").trim()).filter(Boolean).slice(0, LIMITS.questions); }

const CHALLENGES = [
  (a, b) => `What is the strongest point the text makes about ${a}, and what evidence supports it?`,
  (a, b) => `How far do you agree that ${a} matters more than ${b}? Use evidence from the text.`,
  (a, b) => `What question does the text leave unanswered about ${a}? How could you find out?`,
  (a, b) => `Compare how the text treats ${a} and ${b}. What connects them?`,
  (a, b) => `Write a short paragraph for a younger reader about ${a}. What will you keep and what will you leave out, and why?`,
  (a, b) => `Someone disagrees with the text about ${a}. What might they say, and how would you reply?`,
];
const EXTEND = { explain: "Now go further: give a second, different reason and say which is stronger.", why: "Now go further: give a second, different reason and say which is stronger.", describe: "Now go further: add a detail the text only hints at, and say how you know.", compare: "Now go further: which similarity or difference matters most, and why?", summarise: "Now go further: shorten your summary to one sentence without losing the main idea.", how: "Now go further: what could go wrong in this process, and what would change?", evaluate: "Now go further: write the best argument against your view and respond to it.", predict: "Now go further: what would have to be true for your prediction to be wrong?", what: "Now go further: say how you know, using a word-for-word quotation.", generic: "Now go further: give evidence for your answer and one reason someone might disagree." };

function rewrite(paras, { max, swap, keep, chunk }) {
  const items = []; const paraOut = [];
  for (const p of paras) {
    const outSentences = [];
    for (const s of p.sentences) {
      const notes = []; let parts = max ? splitLong(s, max) : [s];
      if (parts.length > 1) notes.push({ kind: "split", text: `Split a ${n(s)}-word sentence into ${parts.length} shorter ones (${parts.map(n).join(" + ")} words).` });
      if (swap) parts = parts.map((x) => { const r = simplifyWords(x, keep); for (const w of r.swaps) notes.push({ kind: "swap", text: `"${w.from}" became "${w.to}".` }); return r.text; });
      items.push({ orig: s, out: parts, notes, diff: wordDiff(s, parts.join(" ")) });
      outSentences.push(...parts);
    }
    if (chunk) for (let i = 0; i < outSentences.length; i += chunk) paraOut.push(outSentences.slice(i, i + chunk).join(" ")); else paraOut.push(outSentences.join(" "));
  }
  return { items, text: paraOut.join("\n\n") };
}

function scaffoldQuestions(questions, paras, level, { bank, seed }) {
  return questions.map((q, i) => {
    const kind = questionKind(q); const o = { n: i + 1, text: q, kind, hint: "", starters: [], bank: [], challenge: "", notes: [] };
    if (level === "support") {
      const simplified = simplifyWords(q); if (simplified.swaps.length) { o.text = simplified.text; o.notes.push(`Wording simplified: ${simplified.swaps.map((s) => `"${s.from}" to "${s.to}"`).join(", ")}.`); }
      const p = bestParagraph(q, paras); if (p) { o.hint = `Hint: look again at paragraph ${p}.`; const kws = keywords(paras[p - 1].text, { max: 6 }); if (/^(what|which|who|name|state|list|identify|find)/.test(kind) || kind === "what") o.bank = kws; }
      o.starters = SENTENCE_STARTERS[kind] ?? SENTENCE_STARTERS.generic; if (!o.bank.length && bank.length) o.bank = bank.slice(0, 5);
    } else if (level === "stretch") o.challenge = EXTEND[kind] ?? EXTEND.generic;
    return o;
  });
}

/** The whole job: three versions of the text with scores, changes, pre-teach words, scaffolded questions and honest cautions. */
export function differentiate(text, { subject = "other", keep = [], questions = "", seed = 7, supportMax = 15, coreMax = 32 } = {}) {
  const clean = String(text ?? "").replace(/\r/g, "").slice(0, LIMITS.text);
  const paras = paragraphsOf(clean);
  const keepSet = new Set(keep.map((k) => String(k).toLowerCase().trim()).filter(Boolean));
  for (const g of glossaryFor(subject)) keepSet.add(g.word.toLowerCase());
  const qs = parseQuestions(questions); const r = rng(seed);
  const kws = keywords(clean, { max: 8 });
  const original = { text: paras.map((p) => p.text).join("\n\n"), stats: readability(clean) };
  const sup = rewrite(paras, { max: supportMax, swap: true, keep: keepSet, chunk: 3 });
  const core = rewrite(paras, { max: coreMax, swap: false, keep: keepSet, chunk: 0 });
  const str = rewrite(paras, { max: 0, swap: false, keep: keepSet, chunk: 0 });
  const upgrades = []; const seen = new Set();
  for (const w of wordsOf(clean)) { const lw = w.toLowerCase(); if (UPGRADES[lw] && !seen.has(lw) && !keepSet.has(lw)) { seen.add(lw); upgrades.push({ from: lw, to: UPGRADES[lw] }); } }
  const pre = preTeach(clean, { subject, keep }); const supLower = sup.text.toLowerCase();
  const a = kws[0] ?? "the main idea", b = kws[1] ?? "the other ideas";
  const challenge = pickN(CHALLENGES, 3, r).map((f) => f(a, b));
  const versions = {
    support: { id: "support", label: "Support", ...sup, stats: readability(sup.text), pre: pre.filter((p) => supLower.includes(p.word.toLowerCase())).slice(0, 8), questions: scaffoldQuestions(qs, paras, "support", { bank: kws, seed }), extras: { wordBank: kws.slice(0, 8) }, summary: "Shorter sentences, simpler everyday words, paragraphs of no more than three sentences, vocabulary to pre-teach, hints and sentence starters." },
    core: { id: "core", label: "Core", ...core, stats: readability(core.text), pre: pre.slice(0, 6), questions: scaffoldQuestions(qs, paras, "core", { bank: kws, seed }), extras: {}, summary: "Your text as written, apart from very long sentences split at safe points. Key vocabulary listed to pre-teach." },
    stretch: { id: "stretch", label: "Stretch", ...str, stats: readability(str.text), pre: pre.filter((p) => p.source !== "glossary").slice(0, 6), questions: scaffoldQuestions(qs, paras, "stretch", { bank: kws, seed }), extras: { challenge, upgrades: upgrades.slice(0, 10) }, summary: "Your text exactly as written. The extra challenge comes from the questions, the vocabulary and the suggested word upgrades, which you can use or ignore." },
  };
  const warnings = ["This tool counts, splits and swaps words by rules. It does not understand your text, so it can change meaning, tone or accuracy. Read every version before it goes to a pupil."];
  if (original.stats.words < 60) warnings.push("The text is very short, so the reading scores are only rough.");
  else if (!original.stats.smogReliable) warnings.push("SMOG needs about 30 sentences to be reliable, so treat that score as a rough guide here.");
  if (!sup.items.some((x) => x.notes.length)) warnings.push("Nothing needed changing in the support version, so it matches your text apart from the paragraph spacing.");
  warnings.push("Reading scores come from sentence and word length. They cannot see layout, background knowledge or how interesting a text is.");
  return { original, versions, keywords: kws, warnings, questionCount: qs.length };
}
