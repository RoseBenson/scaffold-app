// Class profiles, groupings and seating. Pupils are initials or nicknames only. Groupings and seating plans are reproducible from a
// seed, honour "keep apart" and "pair up" rules, and can be edited by hand. Pure: no DOM, no storage, no network.
import { rng, shuffled, makeId } from "./util.js";
import { BANDS, L2, okId, classNeeds } from "./model2.js";
import { ADAPT } from "./planner.js";
import { CONTEXT_LABEL } from "./subjects.js";

export const NAME_NUDGE = "Please use initials or a nickname, not a full name. Scaffold never needs a real name, and keeping names out means a lost device or a shared screen reveals nothing about a child.";
/** True for things that look like a full name ("Sarah Jones") or an email address, so the app can nudge. */
export const looksLikeFullName = (s) => /^\s*[A-Z][a-z]{2,}\s+[A-Z][a-z'-]{2,}/.test(String(s)) || /@/.test(String(s)) || /\d{4,}/.test(String(s));
const BAND_RANK = { low: 0, "": 1, mid: 1, high: 2 };
const rank = (p) => BAND_RANK[p.band ?? ""] ?? 1;

/** Reads pupil tags from lines or commas. Returns { pupils (new), nudged (tags that look like full names), skipped }. */
export function parsePupils(text, existing = []) {
  const have = new Set(existing.map((p) => p.tag.toLowerCase())); const pupils = []; const nudged = []; let skipped = 0;
  for (const raw of String(text ?? "").slice(0, 4000).split(/[\n,;]+/)) {
    const tag = raw.replace(/[\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim().slice(0, 20); if (!tag) continue;
    if (have.has(tag.toLowerCase()) || existing.length + pupils.length >= L2.pupils) { skipped++; continue; } have.add(tag.toLowerCase()); if (looksLikeFullName(tag)) nudged.push(tag);
    pupils.push({ id: makeId(), tag, band: "", needs: [] });
  }
  return { pupils, nudged, skipped };
}

// ---- grouping ----------------------------------------------------------------------------------------------------------
const pairsOf = (rules, kind) => rules.filter((x) => x.kind === kind);
function costOf(groups, byId, rules, mode) {
  const where = new Map(); groups.forEach((g, i) => g.forEach((id) => where.set(id, i))); let c = 0;
  for (const x of pairsOf(rules, "apart")) if (where.has(x.a) && where.get(x.a) === where.get(x.b)) c += 100;
  for (const x of pairsOf(rules, "together")) if (where.has(x.a) && where.has(x.b) && where.get(x.a) !== where.get(x.b)) c += 12;
  if (mode === "mixed") { const sums = groups.map((g) => g.reduce((a, id) => a + rank(byId[id]), 0) / Math.max(1, g.length)); const m = sums.reduce((a, b) => a + b, 0) / (sums.length || 1); c += sums.reduce((a, s) => a + (s - m) ** 2, 0) * 6; }
  if (mode === "similar") for (const g of groups) { const rs = g.map((id) => rank(byId[id])); if (rs.length) c += (Math.max(...rs) - Math.min(...rs)) * 3; }
  return c;
}
/**
 * Splits pupils into groups of about `size`. Modes: "mixed" (spread attainment evenly), "similar" (like with like) or "random". The
 * same seed always gives the same groups. Rules: { a, b, kind: "apart" | "together" } on pupil ids. Group sizes differ by at most one.
 */
export function makeGroups(pupils, { mode = "random", size = 4, seed = 1, rules = [] } = {}) {
  const r = rng(seed); const n = pupils.length; if (!n) return { groups: [], violations: [] }; const byId = Object.fromEntries(pupils.map((p) => [p.id, p]));
  const k = Math.max(1, Math.min(n, Math.round(n / Math.max(2, size)))); const groups = Array.from({ length: k }, () => []);
  const jitter = shuffled(pupils, r); let order = jitter;
  if (mode === "mixed" || mode === "similar") order = [...jitter].sort((a, b) => rank(a) - rank(b));
  if (mode === "mixed") order.forEach((p, i) => { const round = Math.floor(i / k), pos = i % k; groups[round % 2 ? k - 1 - pos : pos].push(p.id); });
  else { const base = Math.floor(n / k), extra = n % k; let at = 0; groups.forEach((g, i) => { const take = base + (i < extra ? 1 : 0); g.push(...order.slice(at, at + take).map((p) => p.id)); at += take; }); }
  let best = costOf(groups, byId, rules, mode);
  for (let it = 0; it < 1500 && k > 1 && best > 0; it++) {
    const a = Math.floor(r() * k); let b = Math.floor(r() * (k - 1)); if (b >= a) b++; if (!groups[a].length || !groups[b].length) continue; const i = Math.floor(r() * groups[a].length), j = Math.floor(r() * groups[b].length);
    [groups[a][i], groups[b][j]] = [groups[b][j], groups[a][i]]; const c = costOf(groups, byId, rules, mode); if (c <= best) best = c; else [groups[a][i], groups[b][j]] = [groups[b][j], groups[a][i]];
  }
  const where = new Map(); groups.forEach((g, i) => g.forEach((id) => where.set(id, i)));
  const violations = rules.filter((x) => where.has(x.a) && where.has(x.b) && ((x.kind === "apart" && where.get(x.a) === where.get(x.b)) || (x.kind === "together" && where.get(x.a) !== where.get(x.b))));
  return { groups, violations };
}
export const saveGrouping = (cls, { name, mode, size, seed, groups }) => ({ ...cls, groupings: [{ id: makeId(), name: String(name || "Groups").slice(0, 60), mode, size, seed, created: new Date().toISOString().slice(0, 10), groups }, ...cls.groupings].slice(0, L2.groupings) });

// ---- seating -----------------------------------------------------------------------------------------------------------
export const keyOf = (x, y) => `${x},${y}`;
export const parseKey = (k) => k.split(",").map(Number);
export const isDesk = (cls, k) => { if (!/^\d+,\d+$/.test(k)) return false; const [x, y] = parseKey(k); return x >= 0 && y >= 0 && x < cls.room.cols && y < cls.room.rows && !cls.gaps.includes(k); };
export const deskKeys = (cls) => { const out = []; for (let y = 0; y < cls.room.rows; y++) for (let x = 0; x < cls.room.cols; x++) if (!cls.gaps.includes(keyOf(x, y))) out.push(keyOf(x, y)); return out; };
export const seatOf = (cls, pid) => Object.entries(cls.seats).find(([, v]) => v === pid)?.[0] ?? null;
export const unseated = (cls) => cls.pupils.filter((p) => !seatOf(cls, p.id));
const adjacent = (a, b) => { const [ax, ay] = parseKey(a), [bx, by] = parseKey(b); return Math.max(Math.abs(ax - bx), Math.abs(ay - by)) <= 1; };
/** "Keep apart" pairs who are sitting next to each other (including diagonally). */
export function seatConflicts(cls) { return cls.rules.filter((x) => x.kind === "apart").filter((x) => { const a = seatOf(cls, x.a), b = seatOf(cls, x.b); return a && b && adjacent(a, b); }); }
/** Moves a pupil to a desk. An occupied desk swaps places. Returns the new seats, or null if the desk does not exist. */
export function moveSeat(cls, pid, to) {
  if (!isDesk(cls, to) || !cls.pupils.some((p) => p.id === pid)) return null; const from = seatOf(cls, pid); const seats = { ...cls.seats }; const other = seats[to]; if (other === pid) return seats;
  if (from) delete seats[from]; seats[to] = pid; if (other && from) seats[from] = other; return seats;
}
/** One step in a direction, jumping over gaps in the room. Stays put at the edge. */
export function nudgeSeat(cls, pid, dx, dy) {
  const from = seatOf(cls, pid); if (!from) return cls.seats; let [x, y] = parseKey(from);
  for (let n = 0; n < 12; n++) { x += dx; y += dy; if (x < 0 || y < 0 || x >= cls.room.cols || y >= cls.room.rows) return cls.seats; if (isDesk(cls, keyOf(x, y))) return moveSeat(cls, pid, keyOf(x, y)); }
  return cls.seats;
}
export const unseat = (cls, pid) => Object.fromEntries(Object.entries(cls.seats).filter(([, v]) => v !== pid));
/**
 * Seats every pupil who fits. Modes: "random"; "front" (lower-attainment pupils nearer the front, which is row 1); "mixed" (bands
 * spread so neighbours differ). Keep-apart pairs are separated where possible. Reproducible from the seed.
 */
export function autoSeat(cls, { mode = "random", seed = 1 } = {}) {
  const r = rng(seed); const desks = deskKeys(cls); let order = shuffled(cls.pupils, r);
  if (mode === "front") order = [...order].sort((a, b) => rank(a) - rank(b)); else if (mode === "mixed") { const s = [...order].sort((a, b) => rank(a) - rank(b)); const lo = s.filter((p) => rank(p) === 0), mid = s.filter((p) => rank(p) === 1), hi = s.filter((p) => rank(p) === 2); order = []; while (lo.length || mid.length || hi.length) for (const g of [lo, hi, mid]) if (g.length) order.push(g.shift()); }
  const list = order.slice(0, desks.length); const seats = {}; list.forEach((p, i) => (seats[desks[i]] = p.id));
  const trial = { ...cls, seats }; let bad = seatConflicts(trial).length;
  for (let it = 0; it < 800 && bad > 0; it++) { const a = desks[Math.floor(r() * desks.length)], b = desks[Math.floor(r() * desks.length)]; if (a === b || (!seats[a] && !seats[b])) continue; const sa = seats[a], sb = seats[b]; if (sb) seats[a] = sb; else delete seats[a]; if (sa) seats[b] = sa; else delete seats[b];
    const c = seatConflicts({ ...cls, seats }).length; if (c <= bad) bad = c; else { if (sa) seats[a] = sa; else delete seats[a]; if (sb) seats[b] = sb; else delete seats[b]; } }
  return seats;
}
/** Changes the room size, keeping seats that still fit. */
export function resizeRoom(cls, cols, rows) {
  const room = { cols: Math.max(2, Math.min(L2.room.cols, Math.round(cols) || cls.room.cols)), rows: Math.max(1, Math.min(L2.room.rows, Math.round(rows) || cls.room.rows)) }; const next = { ...cls, room };
  const gaps = cls.gaps.filter((g) => { const [x, y] = parseKey(g); return x < room.cols && y < room.rows; }); const seats = Object.fromEntries(Object.entries(cls.seats).filter(([k]) => { const [x, y] = parseKey(k); return x < room.cols && y < room.rows && !gaps.includes(k); }));
  return { ...next, gaps, seats };
}
/** Turns a desk into a gap (aisle, table, door) or back again. A pupil sitting there becomes unseated. */
export function toggleGap(cls, key) {
  if (!/^\d+,\d+$/.test(key)) return cls; const [x, y] = parseKey(key); if (x >= cls.room.cols || y >= cls.room.rows) return cls;
  if (cls.gaps.includes(key)) return { ...cls, gaps: cls.gaps.filter((g) => g !== key) }; const seats = { ...cls.seats }; delete seats[key]; return { ...cls, gaps: [...cls.gaps, key], seats };
}

// ---- adaptations from the class profile --------------------------------------------------------------------------------
/** General ideas for the needs present in a class, as counts only: no pupil is named. */
export function classAdaptations(cls) {
  const counts = classNeeds(cls); return Object.entries(counts).filter(([k]) => ADAPT[k]).sort((a, b) => b[1] - a[1]).map(([tag, n]) => ({ tag, label: CONTEXT_LABEL[tag], n, items: ADAPT[tag].general.slice(0, 2) }));
}
// ---- privacy -----------------------------------------------------------------------------------------------------------
/** Removes every pupil, seat and grouping from a class but keeps the class itself. */
export const clearPupils = (data, cid) => ({ ...data, classes: data.classes.map((c) => (c.id === cid ? { ...c, pupils: [], seats: {}, rules: [], groupings: [] } : c)) });
/** Removes a class entirely, with its timetable slots, and unlinks lessons from it. Lessons themselves are kept. */
export const deleteClass = (data, cid) => ({ ...data, classes: data.classes.filter((c) => c.id !== cid), slots: data.slots.filter((s) => s.classId !== cid), lessons: data.lessons.map((l) => (l.classId === cid ? { ...l, classId: "" } : l)) });
export { BANDS, okId };
