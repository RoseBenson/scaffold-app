// Curriculum bank and coverage map. Teachers paste or import THEIR OWN statements (nothing is built in), link lessons to them, mark
// each link taught, assessed or revisited, and see what is covered, never planned or not revisited lately. Pure: no DOM or storage.
import { makeId, daysBetween, isIso } from "./util.js";
import { MODES, L2, okId } from "./model2.js";

export const MAX_TEXT = 400000;
const clip = (s, n) => String(s ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/\s+/g, " ").trim().slice(0, n);

/** Splits delimited text into rows, honouring "quoted, fields" and quotes inside quotes. */
export function parseRows(text, delim) {
  const rows = []; let row = [], cur = "", q = false; const src = String(text).slice(0, MAX_TEXT);
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) { if (c === '"') { if (src[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"' && cur === "") q = true; else if (c === delim) { row.push(cur); cur = ""; } else if (c === "\n" || c === "\r") { if (c === "\r" && src[i + 1] === "\n") i++; row.push(cur); cur = ""; if (row.some((x) => x.trim())) rows.push(row); row = []; } else cur += c;
  }
  row.push(cur); if (row.some((x) => x.trim())) rows.push(row); return rows;
}
const HEAD = { code: /^(code|ref|reference|id|number|no)$/i, text: /^(statement|text|objective|description|outcome|content|learning objective|aim)$/i, term: /^(term|half term|when|timing|planned term)$/i, group: /^(group|strand|topic|unit|area|domain|heading|theme)$/i };
const CODE_LINE = /^\s*(?:[-*•]\s+)?((?:[A-Za-z]{1,5}[\s-]?)?\d+(?:\.\d+)*[a-z]?)[.):]?\s+(\S.*)$/;
/**
 * Reads pasted text or a CSV into statements: { code, text, term, group }. A header row (code, statement, term, group) is used if
 * present. Otherwise each line is a statement, an optional leading code such as "N2.1" is split off, and a line ending in a colon or
 * starting with # becomes the heading (group) for the lines after it.
 */
export function parseStatements(input) {
  const text = String(input ?? ""); const problems = []; let truncated = false;
  if (text.length > MAX_TEXT) { problems.push("That text is very long, so only the first part was read."); }
  const lines = text.slice(0, MAX_TEXT).split(/\r?\n/).filter((x) => x.trim()); const out = [];
  if (!lines.length) return { statements: [], problems: ["There was nothing to read. Paste one statement per line, or a CSV with a header row."], truncated };
  const delim = [",", "\t", ";"].map((d) => [d, lines[0].split(d).length]).sort((a, b) => b[1] - a[1])[0];
  const headCells = delim[1] > 1 ? parseRows(lines[0], delim[0])[0].map((x) => x.trim()) : [];
  const map = {}; headCells.forEach((c, i) => { for (const k of Object.keys(HEAD)) if (map[k] === undefined && HEAD[k].test(c)) map[k] = i; });
  if (map.text !== undefined) {
    for (const r of parseRows(text, delim[0]).slice(1)) { const t = clip(r[map.text], 300); if (!t) continue; out.push({ code: clip(r[map.code], 16), text: t, term: clip(r[map.term], 20), group: clip(r[map.group], 60) }); }
  } else {
    let group = "";
    for (const raw of lines) {
      let line = raw.replace(/\t+/g, "\t").trim(); if (!line) continue;
      const h = /^#+\s*(.+)$/.exec(line); if (h) { group = clip(h[1], 60); continue; }
      if (/:$/.test(line) && line.length < 70) { group = clip(line.replace(/:$/, ""), 60); continue; }
      if (line.includes("\t")) { const [a, ...b] = line.split("\t"); if (a.trim().length <= 16 && b.join(" ").trim()) { out.push({ code: clip(a, 16), text: clip(b.join(" "), 300), term: "", group }); continue; } line = line.replace(/\t/g, " "); }
      const m = CODE_LINE.exec(line);
      if (m && m[1].length <= 16) out.push({ code: clip(m[1], 16), text: clip(m[2], 300), term: "", group }); else out.push({ code: "", text: clip(line.replace(/^[-*•]\s+/, ""), 300), term: "", group });
    }
  }
  const seen = new Set(); const statements = [];
  for (const s of out) { if (!s.text) continue; const k = `${s.code}|${s.text.toLowerCase()}`; if (seen.has(k)) continue; seen.add(k); statements.push(s); }
  if (statements.length > L2.statements) { statements.length = L2.statements; truncated = true; problems.push(`Only the first ${L2.statements} statements were kept.`); }
  if (!statements.length) problems.push("No statements could be read from that.");
  return { statements, problems, truncated };
}
/** A framework ready to store, with fresh ids for each statement. */
export const newFramework = (name, statements, extra = {}) => ({ id: makeId(), name: clip(name, 80) || "My framework", subject: extra.subject ?? "", year: extra.year ?? "", note: clip(extra.note ?? "", 300), created: extra.created ?? "", statements: statements.map((s, i) => ({ id: "s" + (i + 1), code: s.code ?? "", text: s.text, term: s.term ?? "", group: s.group ?? "" })) });

// ---- fuzzy suggestions -------------------------------------------------------------------------------------------------
const STOP = new Set("the a an and or of to in on for with by is are be can how what why when about from that this these those their our your it its as at into use using understand know pupils learn lesson".split(" "));
const stem = (w) => (w.length > 5 ? w.replace(/(ing|ed|es|ly|s)$/, "") : w.length > 3 ? w.replace(/s$/, "") : w);
export const tokens = (s) => String(s ?? "").toLowerCase().match(/[a-z0-9]+/g)?.filter((w) => w.length > 2 && !STOP.has(w)).map(stem) ?? [];
/** The statements most likely to match a lesson's topic and objective: shared stems, rarer words counting for more. */
export function suggestStatements(framework, { topic = "", objective = "" }, n = 5) {
  const st = framework.statements; if (!st.length) return [];
  const docs = st.map((s) => new Set(tokens(`${s.text} ${s.group}`))); const df = new Map(); for (const d of docs) for (const t of d) df.set(t, (df.get(t) ?? 0) + 1);
  const tq = new Set(tokens(topic)), oq = new Set(tokens(objective)); const topicL = clip(topic, 80).toLowerCase();
  return st.map((s, i) => { let sc = 0; for (const t of docs[i]) { const w = Math.log(1 + st.length / (df.get(t) ?? 1)); if (tq.has(t)) sc += 1.5 * w; if (oq.has(t)) sc += w; } sc /= Math.sqrt(docs[i].size || 1); if (topicL.length > 3 && s.text.toLowerCase().includes(topicL)) sc += 1; return { statement: s, score: Math.round(sc * 100) / 100 }; })
    .filter((x) => x.score > 0.35).sort((a, b) => b.score - a.score).slice(0, n);
}

// ---- terms and coverage -------------------------------------------------------------------------------------------------
/** UK-style terms: Autumn (Sep-Dec), Spring (Jan-Mar), Summer (Apr-Aug). An index that increases by one per term. */
export function termIndex(date) { const y = Number(date.slice(0, 4)), m = Number(date.slice(5, 7)); return m >= 9 ? y * 3 : m <= 3 ? (y - 1) * 3 + 1 : (y - 1) * 3 + 2; }
export const termLabel = (i) => { const a = Math.floor(i / 3), p = i % 3; return p === 0 ? `Autumn ${a}` : p === 1 ? `Spring ${a + 1}` : `Summer ${a + 1}`; };
/** When a lesson happened or will happen: taught date, else earliest timetable slot, else created date. */
export function lessonDate(data, l) { if (l.taught) return l.taught; const s = data.slots.filter((x) => x.lessonId === l.id).map((x) => x.date).sort()[0]; return s || l.created; }
export const STALE_DAYS = 56;
/** Per statement: every linked lesson event, a status, and counts per term. Status words: never, planned, covered, assessed, stale. */
export function coverage(data, fid, today, { staleDays = STALE_DAYS, maxTerms = 8 } = {}) {
  const fw = data.frameworks.find((f) => f.id === fid); if (!fw) return null;
  const events = new Map(fw.statements.map((s) => [s.id, []]));
  for (const l of data.lessons) { if (l.archived) continue; const date = lessonDate(data, l); const done = !!l.taught && l.taught <= today; for (const k of l.links ?? []) if (k.f === fid && events.has(k.s)) events.get(k.s).push({ lessonId: l.id, title: l.title, mode: k.m, date, done }); }
  const all = [...events.values()].flat(); const cur = termIndex(today); const lo = Math.min(cur - 1, ...all.map((e) => termIndex(e.date))); const hi = Math.max(cur, ...all.map((e) => termIndex(e.date)));
  const first = Math.max(lo, hi - maxTerms + 1); const terms = Array.from({ length: hi - first + 1 }, (_, i) => ({ index: first + i, label: termLabel(first + i), current: first + i === cur }));
  const rows = fw.statements.map((s) => {
    const ev = events.get(s.id).sort((a, b) => a.date.localeCompare(b.date)); const doneEv = ev.filter((e) => e.done); const lastDone = doneEv.length ? doneEv[doneEv.length - 1].date : "";
    const cells = Object.fromEntries(terms.map((t) => [t.index, { taught: 0, assessed: 0, revisited: 0, planned: 0 }]));
    for (const e of ev) { const c = cells[termIndex(e.date)]; if (c) c[e.done ? e.mode : "planned"]++; }
    let status = "never"; if (ev.length) status = !doneEv.length ? "planned" : daysBetween(lastDone, today) > staleDays && !ev.some((e) => !e.done) ? "stale" : doneEv.some((e) => e.mode === "assessed") ? "assessed" : "covered";
    return { statement: s, events: ev, status, last: lastDone, cells, counts: { taught: doneEv.filter((e) => e.mode === "taught").length, assessed: doneEv.filter((e) => e.mode === "assessed").length, revisited: doneEv.filter((e) => e.mode === "revisited").length, planned: ev.length - doneEv.length } };
  });
  const summary = { total: rows.length, never: 0, planned: 0, covered: 0, assessed: 0, stale: 0 }; for (const r of rows) summary[r.status]++;
  summary.percent = rows.length ? Math.round(((summary.covered + summary.assessed + summary.stale) / rows.length) * 100) : 0;
  return { framework: fw, terms, rows, summary };
}
export const STATUS_LABEL = { never: "Never planned", planned: "Planned, not yet taught", covered: "Taught", assessed: "Taught and assessed", stale: "Not revisited lately" };
export const STATUS_MARK = { never: "–", planned: "P", covered: "T", assessed: "A", stale: "!" };
const csvCell = (v) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
/** The coverage report as CSV, one row per statement. Cells that could be read as formulas are neutralised. */
export function coverageCsv(cov) {
  const head = ["Framework", "Code", "Statement", "Group", "Planned term", "Status", "Taught", "Assessed", "Revisited", "Planned, not yet taught", "Last taught", "Lessons"];
  const rows = cov.rows.map((r) => [cov.framework.name, r.statement.code, r.statement.text, r.statement.group, r.statement.term, STATUS_LABEL[r.status], r.counts.taught, r.counts.assessed, r.counts.revisited, r.counts.planned, r.last, [...new Set(r.events.map((e) => e.title))].join("; ")]);
  return [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
}
/** Adds or removes one link on a list of links, returning a new list. */
export function toggleLink(links, f, s, m, on) { const rest = links.filter((k) => !(k.f === f && k.s === s && k.m === m)); return on ? [...rest, { f, s, m }].slice(0, L2.links) : rest; }
export const linksFor = (links, f, s) => links.filter((k) => k.f === f && k.s === s).map((k) => k.m);
export const validLinkTarget = (data, f, s) => data.frameworks.some((fw) => fw.id === f && fw.statements.some((x) => x.id === s));
export { MODES, isIso, okId };
