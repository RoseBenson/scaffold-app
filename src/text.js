// Text analysis with no DOM and no storage: words, syllables, sentences, readability formulas, keyword extraction and a
// word-level diff. These are honest heuristics: they count and compare, they do not understand meaning.

export const WORD_RE = /[A-Za-z]+(?:['’][A-Za-z]+)*(?:-[A-Za-z]+)*/g;
export const wordsOf = (text) => String(text ?? "").match(WORD_RE) ?? [];

const SYLLABLE_OVERRIDES = { created: 3, creating: 3, creative: 3, create: 2, idea: 3, area: 3, being: 2, science: 2, scientist: 3, quiet: 2, poem: 2, poet: 2, video: 3, radio: 3, giant: 2, real: 1, really: 2, people: 2, every: 2, different: 3, evening: 2, business: 2, family: 3, camera: 3, interesting: 3, usually: 4, various: 3, variable: 4, experience: 4, riot: 2, diet: 2, cruel: 2, fuel: 2, duel: 2, lion: 2, violet: 3, ocean: 2, society: 4, period: 3, serious: 3, curious: 3, previous: 3, obvious: 3, genius: 2, medium: 3, museum: 3, theatre: 3, theater: 3 };

/** An estimate of the number of syllables in an English word (always at least 1). */
export function syllables(word) {
  let w = String(word).toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (SYLLABLE_OVERRIDES[w]) return SYLLABLE_OVERRIDES[w];
  if (w.length <= 3) return 1;
  w = w.replace(/(?:[^laeiouy]es|[^tdaeiouy]ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  const m = w.match(/[aeiouy]{1,2}/g);
  return Math.max(1, m ? m.length : 1);
}

const ABBR = /\b(Mr|Mrs|Ms|Dr|Prof|St|Mt|vs|etc|approx|Fig|No|Jr|Sr|Rev|Gen|Capt|Col|Lt|Sgt|Ltd|Co|Inc|e\.g|i\.e|c|ca|cf|p|pp)\./gi;
const DOT = "\u0001";
/** Splits one paragraph into sentences. Handles abbreviations (Mr., e.g.), initials and decimals. */
export function splitSentences(text) {
  let t = String(text ?? "").replace(/\s+/g, " ").trim();
  if (!t) return [];
  t = t.replace(ABBR, (m) => m.slice(0, -1) + DOT).replace(/\b([A-Z])\./g, "$1" + DOT).replace(/(\d)\.(\d)/g, "$1" + DOT + "$2");
  return t.split(/(?<=[.!?]['"”’)\]]*)\s+(?=[A-Z0-9"'“‘(])/).map((s) => s.replaceAll(DOT, ".").trim()).filter(Boolean);
}
/** Paragraphs are separated by blank lines; each has its sentences. */
export function paragraphsOf(text) {
  return String(text ?? "").split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean).map((p) => ({ text: p, sentences: splitSentences(p) }));
}
export const allSentences = (text) => paragraphsOf(text).flatMap((p) => p.sentences);

const round1 = (n) => Math.round(n * 10) / 10;
/** Flesch-Kincaid grade, Flesch reading ease and SMOG grade, with the counts they are based on. */
export function readability(text) {
  const sents = allSentences(text); const ws = wordsOf(text);
  if (!sents.length || !ws.length) return { sentences: 0, words: 0, syllables: 0, polysyllables: 0, wordsPerSentence: 0, fk: 0, ease: 0, smog: 0, readingAge: 0, smogReliable: false, easeBand: "No text yet" };
  const syl = ws.map(syllables); const total = syl.reduce((a, b) => a + b, 0); const poly = syl.filter((s) => s >= 3).length;
  const wps = ws.length / sents.length, spw = total / ws.length;
  const fk = Math.max(0, 0.39 * wps + 11.8 * spw - 15.59);
  const ease = Math.max(0, Math.min(120, 206.835 - 1.015 * wps - 84.6 * spw));
  const smog = 1.043 * Math.sqrt(poly * (30 / sents.length)) + 3.1291;
  return { sentences: sents.length, words: ws.length, syllables: total, polysyllables: poly, wordsPerSentence: round1(wps), fk: round1(fk), ease: round1(ease), smog: round1(smog), readingAge: Math.max(5, Math.round(fk + 5)), smogReliable: sents.length >= 30, easeBand: easeBand(ease) };
}
export function easeBand(e) { return e >= 90 ? "Very easy" : e >= 80 ? "Easy" : e >= 70 ? "Fairly easy" : e >= 60 ? "Plain English" : e >= 50 ? "Fairly difficult" : e >= 30 ? "Difficult" : "Very difficult"; }

export const STOP = new Set(("a about above after again all also am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers him his how i if in into is it its just me more most my no nor not now of off on once only or other our out over own same she should so some such than that the their theirs them then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours lets let us may might must shall one two three four five first second third will today lesson learn learning able using use used make makes made want need needs get gets got like many much well really").split(" "));
export const stem = (w) => w.replace(/(ies)$/, "y").replace(/(ing|ed|es|s|ly)$/, "");

/** The most characteristic content words in a text: frequent, longer and multi-syllable words score higher. */
export function keywords(text, { max = 8, exclude = [] } = {}) {
  const skip = new Set(exclude.map((x) => String(x).toLowerCase()));
  const groups = new Map();
  for (const raw of wordsOf(text)) {
    const w = raw.toLowerCase(); if (w.length < 4 || STOP.has(w) || skip.has(w)) continue;
    const k = stem(w); const g = groups.get(k) ?? { forms: new Map(), n: 0, w };
    g.n++; g.forms.set(w, (g.forms.get(w) ?? 0) + 1); groups.set(k, g);
  }
  const scored = [...groups.values()].map((g) => { const best = [...g.forms.entries()].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0][0]; return { word: best, score: g.n * (1 + best.length / 10) + (syllables(best) >= 3 ? 1.2 : 0) }; });
  return scored.sort((a, b) => b.score - a.score || a.word.localeCompare(b.word)).slice(0, max).map((x) => x.word);
}

/** Word-level diff (longest common subsequence). Returns [{ op: "same"|"del"|"add", text }]. Inputs are capped so it stays quick. */
export function wordDiff(a, b) {
  const x = String(a).split(/\s+/).filter(Boolean).slice(0, 400), y = String(b).split(/\s+/).filter(Boolean).slice(0, 400);
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, "");
  const n = x.length, m = y.length; const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = norm(x[i]) === norm(y[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0;
  while (i < n && j < m) {
    if (norm(x[i]) === norm(y[j])) { out.push({ op: "same", text: y[j] }); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) out.push({ op: "del", text: x[i++] });
    else out.push({ op: "add", text: y[j++] });
  }
  while (i < n) out.push({ op: "del", text: x[i++] }); while (j < m) out.push({ op: "add", text: y[j++] });
  return out;
}
export const capitalise = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const lcFirst = (s) => (s ? s[0].toLowerCase() + s.slice(1) : s);
