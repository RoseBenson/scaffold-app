// Cleaning for the newer parts of the data: curriculum frameworks and lesson links, class profiles (pupils as initials, seating,
// groupings), saved practice sheets and preferences. Everything arriving from storage or a backup passes through here. Pure.
import { isIso, makeId, clamp, today } from "./util.js";
import { CONTEXT_LABEL } from "./subjects.js";
import { cleanPrint } from "./printprefs.js";
import { cleanPresent } from "./present.js";

export const L2 = { frameworks: 20, statements: 1500, pupils: 45, groupings: 12, rules: 60, sheets: 200, links: 40, room: { cols: 12, rows: 10 } };
export const MODES = ["taught", "assessed", "revisited"];
export const BANDS = { "": "Not set", low: "Lower attainment", mid: "Middle", high: "Higher attainment" };
const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);
const ID = /^[\w-]{1,40}$/;
const BAD = ["__proto__", "constructor", "prototype"];
export const okId = (v) => typeof v === "string" && ID.test(v) && !BAD.includes(v);
const id = (v) => (okId(v) ? v : "");
const str = (v, n) => String(typeof v === "string" ? v : "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n);
const int = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? clamp(n, lo, hi) : d; };
const iso = (v) => (isIso(v) ? v : "");

export function cleanFramework(f) {
  const seen = new Set();
  const statements = (Array.isArray(f.statements) ? f.statements : []).filter(isObj).slice(0, L2.statements).map((s, i) => {
    let sid = id(s.id) || "s" + (i + 1); while (seen.has(sid)) sid += "x"; seen.add(sid);
    return { id: sid.slice(0, 40), code: str(s.code, 16), text: str(s.text, 300), term: str(s.term, 20), group: str(s.group, 60) };
  }).filter((s) => s.text);
  return { name: str(f.name, 80) || "My framework", subject: str(f.subject, 20), year: str(f.year, 12), note: str(f.note, 300), created: iso(f.created) || today(), statements };
}
export function cleanLinks(a) {
  const seen = new Set(); const out = [];
  for (const x of Array.isArray(a) ? a : []) {
    if (!isObj(x) || !okId(x.f) || !okId(x.s)) continue; const m = MODES.includes(x.m) ? x.m : "taught"; const k = `${x.f}|${x.s}|${m}`; if (seen.has(k)) continue; seen.add(k); out.push({ f: x.f, s: x.s, m });
  }
  return out.slice(0, L2.links);
}
export function cleanClassExtra(c) {
  const room = { cols: int(c.room?.cols, 2, L2.room.cols, 6), rows: int(c.room?.rows, 1, L2.room.rows, 5) };
  const seenP = new Set();
  const pupils = (Array.isArray(c.pupils) ? c.pupils : []).filter((p) => isObj(p) && okId(p.id) && str(p.tag, 20)).filter((p) => !seenP.has(p.id) && seenP.add(p.id)).slice(0, L2.pupils)
    .map((p) => ({ id: p.id, tag: str(p.tag, 20), band: Object.hasOwn(BANDS, p.band) ? p.band : "", needs: (Array.isArray(p.needs) ? p.needs : []).filter((n) => typeof n === "string" && Object.hasOwn(CONTEXT_LABEL, n)).filter((n, i, a) => a.indexOf(n) === i).slice(0, 6) }));
  const have = new Set(pupils.map((p) => p.id)); const gaps = (Array.isArray(c.gaps) ? c.gaps : []).filter((g) => typeof g === "string" && /^\d{1,2},\d{1,2}$/.test(g)).filter((g) => { const [x, y] = g.split(",").map(Number); return x < room.cols && y < room.rows; }).slice(0, 120);
  const seats = {}; const used = new Set();
  if (isObj(c.seats)) for (const [k, v] of Object.entries(c.seats).slice(0, 200)) { if (!/^\d{1,2},\d{1,2}$/.test(k) || !have.has(v) || used.has(v) || gaps.includes(k)) continue; const [x, y] = k.split(",").map(Number); if (x < room.cols && y < room.rows) { seats[k] = v; used.add(v); } }
  const rules = (Array.isArray(c.rules) ? c.rules : []).filter((r) => isObj(r) && have.has(r.a) && have.has(r.b) && r.a !== r.b && ["apart", "together"].includes(r.kind)).slice(0, L2.rules).map((r) => ({ a: r.a, b: r.b, kind: r.kind }));
  const groupings = (Array.isArray(c.groupings) ? c.groupings : []).filter((g) => isObj(g) && okId(g.id)).slice(0, L2.groupings).map((g) => ({ id: g.id, name: str(g.name, 60) || "Groups", mode: ["mixed", "similar", "random"].includes(g.mode) ? g.mode : "random", size: int(g.size, 2, 12, 4), seed: int(g.seed, 1, 2 ** 31, 1), created: iso(g.created) || today(),
    groups: (Array.isArray(g.groups) ? g.groups : []).slice(0, 24).map((gr) => (Array.isArray(gr) ? gr.filter((p) => have.has(p)).slice(0, 45) : [])).filter((gr) => gr.length) }));
  return { pupils, room, gaps, seats, rules, groupings };
}
export function cleanSheet(s) {
  return { title: str(s.title, 100) || "Practice sheet", topic: str(s.topic, 30) || "number", level: ["support", "core", "stretch"].includes(s.level) ? s.level : "core", mix: ["fluency", "reasoning", "problem", "balanced"].includes(s.mix) ? s.mix : "balanced", count: int(s.count, 4, 30, 10), seed: int(s.seed, 1, 2 ** 31, 1), words: str(s.words, 1500), created: iso(s.created) || today() };
}
export function cleanPrefs(p, periods) {
  return { periods, print: cleanPrint(p?.print), present: cleanPresent(p?.present) };
}
export { makeId };
/** Counts of each need tag across a class's pupils, for example { dyslexia: 2, eal: 3 }. Names are never involved. */
export function classNeeds(cls) { const out = {}; for (const p of cls?.pupils ?? []) for (const n of p.needs ?? []) out[n] = (out[n] ?? 0) + 1; return out; }
