// Practice generator: randomised, always-correct question sets with worked examples and answer keys. Every question is computed from
// its own numbers (kept in `data`) with integer arithmetic, so the same seed always gives the same sheet and the answers can be
// recomputed independently. Also a word-list cloze maker and a word-search maker. Pure: no DOM, no storage, no network.
import { rng, shuffled, pickOne } from "./util.js";

export const LEVELS = { support: "Support", core: "Core", stretch: "Stretch" };
export const MIXES = { balanced: "Balanced mix", fluency: "Fluency (practise the method)", reasoning: "Reasoning (explain, spot the error)", problem: "Problem solving (in context)" };
export const TOPICS = { number: "Number: four operations, negatives, place value, rounding", fractions: "Fractions: simplify, add, convert", percentages: "Percentages", ratio: "Ratio and proportion", equations: "Linear equations", expand: "Expanding brackets", area: "Area and perimeter", units: "Unit conversion", averages: "Averages and range", tables: "Times tables and number bonds", spelling: "Spelling and vocabulary (from your word list)" };
const MINUS = "−";
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const lv = (level, s, c, t) => (level === "support" ? s : level === "stretch" ? t : c);
export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const num = (n) => (n < 0 ? MINUS + Math.abs(n) : String(n));
const br = (n) => (n < 0 ? `(${num(n)})` : String(n));
/** An integer scaled by 10^dp as text: fixed(1250, 2) is "12.50"; with trim, trailing zeros are dropped ("12.5"). */
export function fixed(v, dp, trim = false) {
  const neg = v < 0; let s = String(Math.abs(v)).padStart(dp + 1, "0"); if (dp) s = s.slice(0, -dp) + "." + s.slice(-dp); if (trim && dp) s = s.replace(/\.?0+$/, ""); return (neg ? MINUS : "") + s;
}
const lin = (a, b) => `${a === 1 ? "" : a === -1 ? MINUS : a}x${b === 0 ? "" : b > 0 ? ` + ${b}` : ` ${MINUS} ${-b}`}`;
const term = (c, p, first) => { const sgn = c < 0 ? MINUS : first ? "" : "+"; const a = Math.abs(c); const body = p === 0 ? String(a) : `${a === 1 ? "" : a}x${p === 2 ? "²" : ""}`; return first ? sgn + body : ` ${sgn} ${body}`; };
export const poly = (c2, c1, c0) => { let s = ""; for (const [c, p] of [[c2, 2], [c1, 1], [c0, 0]]) { if (!c) continue; s += term(c, p, s === ""); } return s || "0"; };
const item = (topic, sub, q, answer, steps, data, story) => ({ topic, sub, q, answer, steps, data, ...(story ? { story } : {}) });

// ---- number ----------------------------------------------------------------------------------------------------------
function number(r, level) {
  const sub = pickOne(lv(level, ["add", "sub", "mul", "div", "place", "round"], ["add", "sub", "mul", "div", "neg", "place", "round"], ["add", "sub", "mul", "div", "neg", "place", "round", "neg"]), r);
  if (sub === "add" || sub === "sub") {
    const dp = lv(level, 0, 0, ri(r, 0, 1) * 2); const hi = lv(level, 99, 999, 9999); let a = ri(r, 10, hi), b = ri(r, 10, hi); if (sub === "sub" && b > a) [a, b] = [b, a];
    const res = sub === "add" ? a + b : a - b; const sg = sub === "add" ? "+" : MINUS; const ans = fixed(res, dp);
    return item("number", sub, `${fixed(a, dp)} ${sg} ${fixed(b, dp)} =`, ans, [`Line up the digits by place value${dp ? " and the decimal points" : ""}.`, `${fixed(a, dp)} ${sg} ${fixed(b, dp)} = ${ans}.`], { op: sub, a, b, dp },
      sub === "add" ? `A shop sold ${fixed(a, dp)} items in the morning and ${fixed(b, dp)} in the afternoon. How many items altogether?` : `A shop had ${fixed(a, dp)} items and sold ${fixed(b, dp)}. How many are left?`);
  }
  if (sub === "mul") {
    const a = ri(r, lv(level, 12, 12, 101), lv(level, 99, 99, 999)), b = lv(level, ri(r, 2, 9), ri(r, 11, 25), ri(r, 11, 99)); const ans = String(a * b);
    return item("number", sub, `${a} × ${b} =`, ans, [`Break ${b} into parts, or use a grid or column method.`, `${a} × ${b} = ${ans}.`], { op: "mul", a, b }, `There are ${b} boxes with ${a} pencils in each. How many pencils are there altogether?`);
  }
  if (sub === "div") {
    const b = ri(r, 2, lv(level, 9, 12, 15)), k = ri(r, 3, lv(level, 12, 60, 150)); let a = b * k; let ans = String(k);
    if (level === "stretch" && r() < 0.5) { const rem = ri(r, 1, b - 1); a += rem; ans = `${k} remainder ${rem}`; }
    return item("number", sub, `${a} ÷ ${b} =`, ans, [`Think of multiples of ${b}.`, `${a} ÷ ${b} = ${ans}.`], { op: "div", a, b }, `${a} sweets are shared equally between ${b} children. How many does each child get${ans.includes("rem") ? ", and how many are left over" : ""}?`);
  }
  if (sub === "neg") {
    const a = ri(r, -12, 12), b = ri(r, -12, 12), op = pickOne(["+", "-"], r); const res = op === "+" ? a + b : a - b;
    return item("number", sub, `${num(a)} ${op === "+" ? "+" : MINUS} ${br(b)} =`, num(res), ["Use a number line: adding moves right, subtracting moves left.", "Subtracting a negative is the same as adding the positive."], { op: "neg", a, b, sign: op });
  }
  if (sub === "place") {
    const dec = level === "stretch" && r() < 0.6; const len = lv(level, 4, 6, 5); const digs = shuffled([1, 2, 3, 4, 5, 6, 7, 8, 9], r).slice(0, len); const s = digs.join(""); const text = dec ? s.slice(0, 2) + "." + s.slice(2) : s;
    const k = ri(r, 0, len - 1); const intLen = dec ? 2 : len; const pos = k < intLen ? intLen - 1 - k : -(k - intLen + 1); const d = digs[k]; const val = pos >= 0 ? String(d * 10 ** pos) : "0." + "0".repeat(-pos - 1) + d;
    return item("number", sub, `What is the value of the digit ${d} in ${text}?`, val, [`Find which column the ${d} is in, then say its value.`], { n: text, digit: String(d), pos });
  }
  const opts = lv(level, [{ pow: 1 }, { pow: 2 }], [{ pow: 1 }, { pow: 2 }, { pow: 3 }], [{ pow: 2 }, { pow: 3 }, { sf: 1 }, { sf: 2 }, { dp1: 1 }]); const o = pickOne(opts, r);
  if (o.dp1) { const x = ri(r, 1000, 99999); return item("number", sub, `Round ${fixed(x, 2)} to 1 decimal place.`, fixed(Math.floor((x + 5) / 10), 1), ["Look at the digit after the place you are rounding to: 5 or more rounds up."], { n: x, dp: 2, to: { dp: 1 } }); }
  const n = ri(r, 100, lv(level, 9999, 99999, 999999));
  if (o.sf) { const p = 10 ** (String(n).length - o.sf); return item("number", sub, `Round ${n} to ${o.sf} significant figure${o.sf > 1 ? "s" : ""}.`, String(Math.floor((n + p / 2) / p) * p), ["The first significant figure is the first non-zero digit."], { n, dp: 0, to: { sf: o.sf } }); }
  const p = 10 ** o.pow; return item("number", sub, `Round ${n} to the nearest ${p}.`, String(Math.floor((n + p / 2) / p) * p), ["Look at the digit after the place you are rounding to: 5 or more rounds up."], { n, dp: 0, to: { pow: o.pow } });
}

// ---- fractions -------------------------------------------------------------------------------------------------------
const frac = (n, d) => `${n}/${d}`;
const mixed = (n, d) => (n > d && n % d ? `${Math.floor(n / d)} ${n % d}/${d}` : "");
function fractions(r, level) {
  const sub = pickOne(lv(level, ["simplify", "add", "convert", "of"], ["simplify", "add", "convert", "of"], ["simplify", "add", "add", "convert"]), r);
  if (sub === "simplify") { let a, b; do { b = ri(r, 3, lv(level, 8, 12, 20)); a = ri(r, 1, b - 1); } while (gcd(a, b) !== 1); const g = ri(r, 2, lv(level, 4, 8, 12)); return item("fractions", sub, `Simplify ${frac(a * g, b * g)}.`, frac(a, b), [`Find the highest common factor of ${a * g} and ${b * g}, which is ${g}.`, `Divide the top and bottom by ${g}.`], { n: a * g, d: b * g }); }
  if (sub === "add") {
    let a, b, c, d; const kind = lv(level, "same", ri(r, 0, 1) ? "same" : "multiple", "any");
    if (kind === "same") { b = d = ri(r, 3, 12); a = ri(r, 1, b - 1); c = ri(r, 1, b - 1); } else if (kind === "multiple") { b = ri(r, 2, 6); d = b * ri(r, 2, 4); a = ri(r, 1, b - 1); c = ri(r, 1, d - 1); } else { b = ri(r, 2, 9); do d = ri(r, 2, 9); while (d === b); a = ri(r, 1, b - 1); c = ri(r, 1, d - 1); }
    const n = a * d + c * b, den = b * d, g = gcd(n, den), sn = n / g, sd = den / g; const m = mixed(sn, sd);
    return item("fractions", sub, `${frac(a, b)} + ${frac(c, d)} =`, `${frac(sn, sd)}${m ? ` (${m})` : ""}`, [`Write both fractions over a common denominator, ${den}.`, `${a * d}/${den} + ${c * b}/${den} = ${n}/${den}.`, g > 1 ? `Simplify by dividing by ${g}.` : "It is already in its simplest form."], { a, b, c, d }, `Sam ate ${frac(a, b)} of a pizza and Priya ate ${frac(c, d)} of the same pizza. What fraction did they eat altogether?`);
  }
  if (sub === "of") { const d = ri(r, 2, 10), n = ri(r, 1, d - 1), k = ri(r, 2, 12); return item("fractions", sub, `Find ${frac(n, d)} of ${d * k}.`, String(n * k), [`Divide ${d * k} by ${d} to find one part: ${k}.`, `Multiply by ${n}.`], { n, d, whole: d * k }, `A class has ${d * k} pupils. ${frac(n, d)} of them walk to school. How many walk?`); }
  const k = pickOne(lv(level, ["mi", "fd"], ["mi", "fd", "df"], ["mi", "fd", "df", "df"]), r);
  if (k === "mi") { const d = ri(r, 2, 9), w = ri(r, 1, lv(level, 3, 5, 9)), n = ri(r, 1, d - 1); return item("fractions", sub, `Write ${w} ${frac(n, d)} as an improper fraction.`, frac(w * d + n, d), [`${w} whole${w > 1 ? "s are" : " is"} ${w * d}/${d}.`, `Add ${n}/${d}.`], { kind: "mi", w, n, d }); }
  const dd = pickOne([2, 4, 5, 8, 10, 20, 25], r); const nn = ri(r, 1, dd - 1); const thousandths = nn * (1000 / dd);
  if (k === "fd") return item("fractions", sub, `Write ${frac(nn, dd)} as a decimal.`, fixed(thousandths, 3, true), [`Divide ${nn} by ${dd}.`], { kind: "fd", n: nn, d: dd });
  const g = gcd(thousandths, 1000); return item("fractions", sub, `Write ${fixed(thousandths, 3, true)} as a fraction in its simplest form.`, frac(thousandths / g, 1000 / g), ["Write the decimal over a power of ten, then simplify."], { kind: "df", thousandths });
}

// ---- percentages -----------------------------------------------------------------------------------------------------
function percentages(r, level) {
  const sub = pickOne(lv(level, ["of", "of", "express"], ["of", "inc", "dec", "express"], ["of", "inc", "dec", "express", "rev"]), r);
  const ps = lv(level, [10, 20, 25, 50, 75], [5, 10, 15, 20, 25, 30, 40, 50, 60, 75], [2, 3, 7, 12, 15, 35, 45, 65, 80, 85, 90]); const p = pickOne(ps, r); const step = 100 / gcd(p, 100);
  const amt = () => step * ri(r, 1, lv(level, 6, 12, 30));
  if (sub === "of") { const a = amt(); return item("percentages", sub, `Find ${p}% of ${a}.`, fixed(p * a, 2, true), [`Find 10% by dividing by 10, or use ${p}/100 × ${a}.`], { kind: "of", p, a }, `A jumper costs £${a}. In a sale, ${p}% is taken off. How much is taken off?`); }
  if (sub === "inc" || sub === "dec") { const a = amt(); const f = sub === "inc" ? 100 + p : 100 - p; return item("percentages", sub, `${sub === "inc" ? "Increase" : "Decrease"} ${a} by ${p}%.`, fixed(f * a, 2, true), [`${sub === "inc" ? "Add" : "Subtract"} ${p}% of ${a} ${sub === "inc" ? "to" : "from"} ${a}, or multiply by ${f / 100}.`], { kind: sub, p, a }, `A game costs £${a}. The price ${sub === "inc" ? "goes up" : "is reduced"} by ${p}%. What is the new price?`); }
  if (sub === "express") { const t = pickOne([10, 20, 25, 40, 50, 100, 200], r); const part = ri(r, 1, t - 1); return item("percentages", sub, `Write ${part} out of ${t} as a percentage.`, `${fixed((part * 1000) / t, 1, true)}%`, [`Divide ${part} by ${t}, then multiply by 100.`], { kind: "express", part, total: t }); }
  const o = step * ri(r, 1, 10); const res = (o * (100 + p)) / 100; return item("percentages", sub, `After a ${p}% increase, a price is £${res}. What was the original price?`, `£${o}`, [`The new price is ${100 + p}% of the original.`, `Divide by ${100 + p} and multiply by 100.`], { kind: "rev", p, result: res });
}

// ---- ratio -----------------------------------------------------------------------------------------------------------
function ratio(r, level) {
  const sub = pickOne(lv(level, ["simplify", "share", "missing"], ["simplify", "share", "missing", "unit"], ["simplify", "share", "missing", "unit", "share"]), r);
  if (sub === "simplify") { const parts = level === "stretch" && r() < 0.5 ? 3 : 2; let base; do base = Array.from({ length: parts }, () => ri(r, 1, 9)); while (base.reduce((a, b) => gcd(a, b)) !== 1); const g = ri(r, 2, 9); return item("ratio", sub, `Simplify the ratio ${base.map((x) => x * g).join(" : ")}.`, base.join(" : "), [`Divide every part by the highest common factor, ${g}.`], { parts: base.map((x) => x * g) }); }
  if (sub === "share") { const parts = level === "stretch" && r() < 0.5 ? 3 : 2; const rt = Array.from({ length: parts }, () => ri(r, 1, 7)); const s = rt.reduce((a, b) => a + b, 0); const k = ri(r, 2, lv(level, 8, 12, 25)); const total = s * k; return item("ratio", sub, `Share ${total} in the ratio ${rt.join(" : ")}.`, rt.map((x) => x * k).join(" and "), [`Add the parts: ${s}.`, `One part is ${total} ÷ ${s} = ${k}.`, `Multiply each part of the ratio by ${k}.`], { total, ratio: rt }, `${total} stickers are shared between ${parts} children in the ratio ${rt.join(" : ")}. How many does each child get?`); }
  if (sub === "missing") { const a = ri(r, 1, 9), b = ri(r, 1, 9), k = ri(r, 2, 9); return item("ratio", sub, `Fill the gap: ${a} : ${b} = ${a * k} : ?`, String(b * k), [`${a} was multiplied by ${k}, so multiply ${b} by ${k} too.`], { a, b, c: a * k }, `A recipe uses ${a} cups of flour for every ${b} cups of milk. How much milk is needed for ${a * k} cups of flour?`); }
  const n = ri(r, 2, 9), unit = ri(r, 20, 150), m = ri(r, 2, 15); return item("ratio", sub, `${n} pens cost £${fixed(n * unit, 2)}. How much do ${m} pens cost?`, `£${fixed(m * unit, 2)}`, [`Find the cost of one pen: £${fixed(unit, 2)}.`, `Multiply by ${m}.`], { n, cost: n * unit, m });
}

// ---- equations -------------------------------------------------------------------------------------------------------
function equations(r, level) {
  const form = pickOne(lv(level, ["add", "sub", "mul", "div"], ["add", "sub", "mul", "div", "two", "two"], ["two", "brackets", "both", "both"]), r); const x = ri(r, lv(level, 1, -5, -8), lv(level, 15, 12, 12));
  if (form === "add") { const a = ri(r, 1, 20); return item("equations", form, `Solve x + ${a} = ${num(x + a)}.`, `x = ${num(x)}`, [`Subtract ${a} from both sides.`], { form, a, rhs: x + a }, `I think of a number and add ${a}. I get ${num(x + a)}. What was my number?`); }
  if (form === "sub") { const a = ri(r, 1, 20); return item("equations", form, `Solve x ${MINUS} ${a} = ${num(x - a)}.`, `x = ${num(x)}`, [`Add ${a} to both sides.`], { form, a, rhs: x - a }, `I think of a number and subtract ${a}. I get ${num(x - a)}. What was my number?`); }
  if (form === "mul") { const a = ri(r, 2, 9); return item("equations", form, `Solve ${a}x = ${num(a * x)}.`, `x = ${num(x)}`, [`Divide both sides by ${a}.`], { form, a, rhs: a * x }, `I think of a number and multiply by ${a}. I get ${num(a * x)}. What was my number?`); }
  if (form === "div") { const a = ri(r, 2, 9), y = ri(r, 1, 12); return item("equations", form, `Solve x ÷ ${a} = ${y}.`, `x = ${a * y}`, [`Multiply both sides by ${a}.`], { form, a, rhs: y }, `I think of a number and divide by ${a}. I get ${y}. What was my number?`); }
  if (form === "two") { const a = ri(r, 2, 9), b = ri(r, level === "core" ? 1 : -12, 12) || 1; return item("equations", form, `Solve ${lin(a, b)} = ${num(a * x + b)}.`, `x = ${num(x)}`, [b > 0 ? `Subtract ${b} from both sides.` : `Add ${-b} to both sides.`, `Divide both sides by ${a}.`], { form, a, b, rhs: a * x + b }, `I think of a number, multiply it by ${a}, then ${b > 0 ? "add" : "subtract"} ${Math.abs(b)}. I get ${num(a * x + b)}. What was my number?`); }
  if (form === "brackets") { const a = ri(r, 2, 8), b = ri(r, -9, 9) || 2; return item("equations", form, `Solve ${a}(x ${b > 0 ? "+" : MINUS} ${Math.abs(b)}) = ${num(a * (x + b))}.`, `x = ${num(x)}`, [`Divide both sides by ${a}, or expand the bracket first.`], { form, a, b, rhs: a * (x + b) }); }
  let a, c; do { a = ri(r, 3, 9); c = ri(r, 1, 8); } while (a <= c); const b = ri(r, -9, 9), d = a * x + b - c * x; return item("equations", form, `Solve ${lin(a, b)} = ${lin(c, d)}.`, `x = ${num(x)}`, [`Subtract ${c}x from both sides to collect the x terms.`, "Then solve the two-step equation."], { form, a, b, c, d });
}

// ---- expanding brackets ----------------------------------------------------------------------------------------------
function expand(r, level) {
  const double = level === "stretch" || (level === "core" && r() < 0.25);
  if (!double) { const a = ri(r, 2, 9), b = ri(r, level === "support" ? 1 : -9, 9) || 3; return item("expand", "single", `Expand ${a}(x ${b > 0 ? "+" : MINUS} ${Math.abs(b)}).`, poly(0, a, a * b), [`Multiply each term inside the bracket by ${a}.`], { kind: "single", a, b }); }
  const a = ri(r, -8, 8) || 3, b = ri(r, -8, 8) || 4; const s = (n) => (n > 0 ? `+ ${n}` : `${MINUS} ${-n}`);
  return item("expand", "double", `Expand and simplify (x ${s(a)})(x ${s(b)}).`, poly(1, a + b, a * b), ["Multiply each term in the first bracket by each term in the second.", "Collect the like terms."], { kind: "double", a, b });
}

// ---- area and perimeter ----------------------------------------------------------------------------------------------
function area(r, level) {
  const shape = pickOne(lv(level, ["rect", "rectp", "square"], ["rect", "rectp", "tri", "para", "L"], ["tri", "trap", "L", "circle", "circlec"]), r); const m = lv(level, 9, 15, 20);
  if (shape === "rect" || shape === "rectp") { const l = ri(r, 3, m), w = ri(r, 2, m); return item("area", shape, `A rectangle is ${l} cm long and ${w} cm wide. Find its ${shape === "rect" ? "area" : "perimeter"}.`, shape === "rect" ? `${l * w} cm²` : `${2 * (l + w)} cm`, [shape === "rect" ? "Area = length × width." : "Perimeter = 2 × (length + width)."], { shape, l, w }); }
  if (shape === "square") { const s = ri(r, 2, m); return item("area", shape, `A square has sides of ${s} cm. Find its area.`, `${s * s} cm²`, ["Area = side × side."], { shape, s }); }
  if (shape === "tri") { const b = ri(r, 3, m), h = ri(r, 3, m); return item("area", shape, `A triangle has a base of ${b} cm and a perpendicular height of ${h} cm. Find its area.`, `${fixed(b * h * 5, 1, true)} cm²`, ["Area = ½ × base × height."], { shape, b, h }); }
  if (shape === "para") { const b = ri(r, 3, m), h = ri(r, 3, m); return item("area", shape, `A parallelogram has a base of ${b} cm and a perpendicular height of ${h} cm. Find its area.`, `${b * h} cm²`, ["Area = base × perpendicular height."], { shape, b, h }); }
  if (shape === "trap") { const a = ri(r, 3, m), b = ri(r, 3, m), h = ri(r, 2, m); return item("area", shape, `A trapezium has parallel sides of ${a} cm and ${b} cm and a height of ${h} cm. Find its area.`, `${fixed((a + b) * h * 5, 1, true)} cm²`, ["Area = ½ × (a + b) × h."], { shape, a, b, h }); }
  if (shape === "L") { const W = ri(r, 6, m), H = ri(r, 6, m), w = ri(r, 2, W - 2), h = ri(r, 2, H - 2); return item("area", shape, `An L-shape is made by cutting a ${w} cm by ${h} cm rectangle from the corner of a ${W} cm by ${H} cm rectangle. Find the area of the L-shape.`, `${W * H - w * h} cm²`, ["Area of the large rectangle minus the area of the part cut out."], { shape, W, H, w, h }); }
  const rad = ri(r, 2, 12); return shape === "circle" ? item("area", shape, `Find the area of a circle with radius ${rad} cm. Leave your answer in terms of π.`, `${rad * rad}π cm²`, ["Area = πr²."], { shape, rad }) : item("area", shape, `Find the circumference of a circle with radius ${rad} cm. Leave your answer in terms of π.`, `${2 * rad}π cm`, ["Circumference = 2πr."], { shape, rad });
}

// ---- unit conversion -------------------------------------------------------------------------------------------------
export const UNITS = [["m", "cm", 100], ["cm", "mm", 10], ["km", "m", 1000], ["m", "mm", 1000], ["kg", "g", 1000], ["t", "kg", 1000], ["l", "ml", 1000], ["h", "min", 60], ["min", "s", 60], ["km", "cm", 100000]];
function units(r, level) {
  const [big, small, f] = pickOne(UNITS.filter((u) => level === "stretch" || u[2] <= 1000), r); const down = level === "support" ? true : r() < 0.5;
  if (down) { const dp = level === "support" || f === 60 ? 0 : ri(r, 0, 1); const v = ri(r, 1, 99); return item("units", "down", `Convert ${fixed(v, dp)} ${big} to ${small}.`, fixed(v * f, dp, true), [`1 ${big} = ${f} ${small}, so multiply by ${f}.`], { dir: "down", f, v, dp }, `A journey is ${fixed(v, dp)} ${big} long. How many ${small} is that?`); }
  const dpA = f === 60 ? 0 : f === 10 ? 1 : 2; const k = ri(r, 1, 99); const val = (k * f) / 10 ** dpA;
  return item("units", "up", `Convert ${val} ${small} to ${big}.`, fixed(k, dpA, true), [`1 ${big} = ${f} ${small}, so divide by ${f}.`], { dir: "up", f, v: val });
}

// ---- averages --------------------------------------------------------------------------------------------------------
function averages(r, level) {
  const kind = pickOne(lv(level, ["mean", "mode", "range", "median"], ["mean", "median", "mode", "range"], ["mean", "median", "range", "missing"]), r); const n = kind === "median" ? (level === "support" || r() < 0.5 ? 5 : 6) : ri(r, 4, 6); const hi = lv(level, 12, 30, 60);
  let nums = Array.from({ length: n }, () => ri(r, 1, hi));
  if (kind === "mean" || kind === "missing") { const rem = nums.reduce((a, b) => a + b, 0) % n; if (rem) nums[n - 1] += n - rem; }
  if (kind === "mode") { const m = ri(r, 1, hi); const others = shuffled(Array.from({ length: hi + 3 }, (_, i) => i + 1).filter((x) => x !== m), r).slice(0, n - 3); nums = [m, m, m, ...others]; }
  nums = shuffled(nums, r); const list = nums.join(", "); const sum = nums.reduce((a, b) => a + b, 0);
  if (kind === "mean") return item("averages", kind, `Find the mean of ${list}.`, String(sum / n), [`Add the values, then divide by ${n}.`], { kind, nums }, `${n} pupils scored ${list} in a quiz. What was the mean score?`);
  if (kind === "range") return item("averages", kind, `Find the range of ${list}.`, String(Math.max(...nums) - Math.min(...nums)), ["Range = largest value minus smallest value."], { kind, nums });
  if (kind === "median") { const s = [...nums].sort((a, b) => a - b); const md = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; return item("averages", kind, `Find the median of ${list}.`, String(md), ["Put the values in order first, then find the middle one (or the mean of the middle two)."], { kind, nums }); }
  if (kind === "mode") { const m = nums.reduce((best, v) => (nums.filter((x) => x === v).length > nums.filter((x) => x === best).length ? v : best), nums[0]); return item("averages", kind, `Find the mode of ${list}.`, String(m), ["The mode is the value that appears most often."], { kind, nums }); }
  const known = nums.slice(0, n - 1); return item("averages", "missing", `The mean of ${n} numbers is ${sum / n}. ${n - 1} of them are ${known.join(", ")}. Find the missing number.`, String(nums[n - 1]), [`Total = mean × ${n} = ${sum}.`, "Subtract the numbers you know."], { kind: "missing", mean: sum / n, known, n });
}

// ---- times tables and number bonds -----------------------------------------------------------------------------------
function tables(r, level) {
  if (r() < 0.5) {
    const a = ri(r, 2, 12), b = lv(level, pickOne([2, 5, 10, 3, 4], r), ri(r, 2, 12), ri(r, 2, 12)); const form = level === "stretch" ? pickOne(["x", "div", "miss"], r) : level === "core" ? pickOne(["x", "x", "div"], r) : "x";
    if (form === "div") return item("tables", "div", `${a * b} ÷ ${b} =`, String(a), [`Think: ${b} × ? = ${a * b}.`], { form, a, b });
    if (form === "miss") return item("tables", "miss", `? × ${b} = ${a * b}`, String(a), [`Use the ${b} times table backwards.`], { form, a, b });
    return item("tables", "x", `${a} × ${b} =`, String(a * b), [`Use the ${b} times table.`], { form: "x", a, b }, `There are ${a} bags with ${b} apples in each. How many apples altogether?`);
  }
  const total = pickOne(lv(level, [10, 10, 20], [10, 20, 100], [100, 1000, 1]), r);
  if (total === 1) { const t = ri(r, 1, 9); return item("tables", "bonddec", `${fixed(t, 1)} + ? = 1`, fixed(10 - t, 1), ["Think of tenths: ten tenths make one whole."], { form: "bonddec", tenths: t }); }
  const step = total === 100 ? 5 : total === 1000 ? 50 : 1; const a = step * ri(r, 1, total / step - 1); return item("tables", "bond", `${a} + ? = ${total}`, String(total - a), [`Subtract ${a} from ${total}.`], { form: "bond", a, total });
}

export const GENERATORS = { number, fractions, percentages, ratio, equations, expand, area, units, averages, tables };
export const MATH_TOPICS = Object.keys(GENERATORS);

// ---- reasoning prompts and sheets ------------------------------------------------------------------------------------
const asNumber = (s) => { const t = String(s).replace(/−/g, "-"); return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN; };
/** A wrong answer that a pupil might plausibly give, never equal to the right one; null when the answer is not a plain number. */
export function plausibleWrong(answer, r) {
  const v = asNumber(answer); if (Number.isNaN(v)) return null; const dp = (String(answer).split(".")[1] ?? "").length; const cands = [v + 1, v - 1, v + 10, v - 10, v + 2].map((x) => Math.round(x * 10 ** dp) / 10 ** dp).filter((x) => x !== v);
  return num(pickOne(cands, r)).replace(/^−?(\d+)$/, (m) => m);
}
function reasoning(base, r) {
  const wrong = plausibleWrong(base.answer, r); const correct = wrong === null || r() < 0.5; const claim = correct ? base.answer : wrong; const qtext = base.q.replace(/\s*=$/, "");
  return { topic: base.topic, sub: base.sub, kind: "reasoning", q: `A pupil says the answer to “${qtext}” is ${claim}. Are they correct? Show how you know.`, answer: correct ? `Yes: the answer is ${base.answer}.` : `No: the correct answer is ${base.answer}.`, steps: base.steps, data: { base: base.data, baseAnswer: base.answer, claim, correct } };
}
function make(topic, level, kind, r) {
  for (let tries = 0; tries < 30; tries++) {
    const base = GENERATORS[topic](r, level); if (kind === "fluency") return { ...base, kind };
    if (kind === "problem" && base.story) return { ...base, kind, q: base.story };
    if (kind === "reasoning" || (kind === "problem" && tries > 6)) return reasoning(base, r);
  }
  return { ...GENERATORS[topic](r, level), kind: "fluency" };
}
export function kindsFor(mix, count) {
  if (mix !== "balanced") return Array(count).fill(mix);
  const nR = Math.max(count >= 8 ? 1 : 0, Math.round(count * 0.25)), nP = Math.max(count >= 8 ? 1 : 0, Math.round(count * 0.15));
  const kinds = [...Array(Math.max(0, count - nR - nP)).fill("fluency"), ...Array(nR).fill("reasoning"), ...Array(nP).fill("problem")].slice(0, count); while (kinds.length < count) kinds.push("fluency"); return kinds;
}
/**
 * A practice sheet: a worked example, then `count` questions with answers. The same options and seed always give the same sheet.
 * For topic "spelling", pass `words` (one per line, optionally "word: meaning" or "word | sentence").
 */
export function makeSheet({ topic = "number", level = "core", mix = "balanced", count = 10, seed = 1, words = "" } = {}) {
  const r = rng(seed); count = Math.max(1, Math.min(30, Math.round(count))); if (!LEVELS[level]) level = "core";
  if (topic === "spelling") { const w = parseWords(words); const items = clozeItems(w, level, r).slice(0, count); return { topic, level, mix, seed, title: "Spelling and vocabulary", example: items[0] ? { ...items[0], steps: ["Read the clue, say the word aloud, then write it with every letter."] } : null, items, words: w }; }
  if (!GENERATORS[topic]) topic = "number";
  const ex = { ...GENERATORS[topic](r, level), kind: "fluency" }; const kinds = shuffled(kindsFor(mix, count), r); const items = []; const seen = new Set([ex.q]); let guard = 0;
  for (const k of kinds) { let it; do it = make(topic, level, k, r); while (seen.has(it.q) && guard++ < 200); seen.add(it.q); items.push(it); }
  return { topic, level, mix, seed, title: TOPICS[topic].split(":")[0], example: ex, items: items.map((it, i) => ({ ...it, n: i + 1 })) };
}

// ---- spelling and vocabulary -----------------------------------------------------------------------------------------
/** Reads a word list: "word", "word: meaning", "word - meaning" or "word | a sentence using the word". Letters, hyphens and apostrophes only. */
export function parseWords(text) {
  const seen = new Set(); const out = [];
  for (const raw of String(text ?? "").slice(0, 20000).split(/\r?\n/)) {
    const lines = /[:|]|\s[-–]\s/.test(raw) ? [raw] : raw.split(",");
    for (const part of lines) {
      const line = part.trim(); if (!line) continue; const m = /^([A-Za-z][A-Za-z'’-]{1,24})\s*(?:([:|])|[-–](?=\s))?\s*(.*)$/.exec(line); if (!m) continue;
      const word = m[1]; const hasSep = /[:|]|\s[-–]\s/.test(line); const rest = hasSep ? m[3].replace(/\s+/g, " ").trim().slice(0, 200) : ""; const sentence = m[2] === "|" || (/\|/.test(line) && hasSep) ? rest : "";
      if (seen.has(word.toLowerCase())) continue; seen.add(word.toLowerCase()); out.push({ word, def: sentence ? "" : rest, sentence }); if (out.length >= 40) return out;
    }
  }
  return out;
}
/** The word with some letters replaced by underscores. Support hides one or two inner letters, core hides the vowels, stretch keeps only the first letter. */
export function maskWord(word, level, r) {
  const L = [...word]; const idx = L.map((c, i) => [c, i]).filter(([c]) => /[A-Za-z]/.test(c)).map(([, i]) => i); const hidden = new Set();
  if (level === "stretch") idx.slice(1).forEach((i) => hidden.add(i));
  else if (level === "core") { idx.filter((i) => i !== idx[0] && /[aeiou]/i.test(L[i])).forEach((i) => hidden.add(i)); if (hidden.size < 2) hidden.add(idx[Math.floor(idx.length / 2)]); hidden.delete(idx[0]); }
  else { const pool = idx.slice(1, -1); shuffled(pool, r).slice(0, Math.max(1, Math.min(2, Math.floor(pool.length / 3) || 1))).forEach((i) => hidden.add(i)); }
  if (!hidden.size && idx.length > 1) hidden.add(idx[idx.length - 1]); return L.map((c, i) => (hidden.has(i) ? "_" : c)).join("");
}
export function clozeItems(words, level, r) {
  return words.map((w, i) => {
    if (w.sentence && new RegExp(w.word, "i").test(w.sentence)) return { topic: "spelling", sub: "sentence", kind: "fluency", n: i + 1, q: `Complete the sentence: ${w.sentence.replace(new RegExp(w.word, "i"), "________")}`, answer: w.word, steps: [], data: { word: w.word, sentence: w.sentence } };
    const mask = maskWord(w.word, level, r); return { topic: "spelling", sub: "mask", kind: "fluency", n: i + 1, q: `${w.def ? `${w.def}: ` : "Fill in the missing letters: "}${mask}`, answer: w.word, steps: [], data: { word: w.word, mask } };
  });
}
const DIRS = { 1: [[0, 1], [1, 0]], 2: [[0, 1], [1, 0], [1, 1]], 3: [[0, 1], [1, 0], [1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1], [-1, 1]] };
/** A word search: every word is placed (the grid grows if needed) and its position recorded, so the answer key is exact. */
export function makeWordSearch(words, { level = "core", seed = 1 } = {}) {
  const r = rng(seed); const list = Array.isArray(words) ? words : parseWords(words).map((w) => w.word);
  const clean = [...new Set(list.map((w) => String(w).toUpperCase().replace(/[^A-Z]/g, "")).filter((w) => w.length >= 3 && w.length <= 14))].slice(0, 20);
  const dirs = DIRS[lv(level, 1, 2, 3)]; const longest = Math.max(0, ...clean.map((w) => w.length)); let size = Math.min(18, Math.max(10, longest + 2, Math.ceil(Math.sqrt(clean.join("").length * 2.2))));
  for (let attempt = 0; attempt < 6; attempt++, size = Math.min(18, size + 1)) {
    const grid = Array.from({ length: size }, () => Array(size).fill("")); const placed = [];
    for (const word of [...clean].sort((a, b) => b.length - a.length)) {
      let ok = false;
      for (let t = 0; t < 300 && !ok; t++) {
        const [dr, dc] = pickOne(dirs, r); const row = ri(r, 0, size - 1), col = ri(r, 0, size - 1); const er = row + dr * (word.length - 1), ec = col + dc * (word.length - 1); if (er < 0 || ec < 0 || er >= size || ec >= size) continue;
        let fits = true; for (let i = 0; i < word.length; i++) { const c = grid[row + dr * i][col + dc * i]; if (c && c !== word[i]) { fits = false; break; } } if (!fits) continue;
        for (let i = 0; i < word.length; i++) grid[row + dr * i][col + dc * i] = word[i]; placed.push({ word, row, col, dr, dc }); ok = true;
      }
    }
    if (placed.length === clean.length || attempt === 5) { const key = grid.map((row) => [...row]); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!grid[y][x]) grid[y][x] = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[Math.floor(r() * 26)]; return { size, grid, key, words: placed.sort((a, b) => a.word.localeCompare(b.word)), unplaced: clean.filter((w) => !placed.some((p) => p.word === w)) }; }
  }
  return { size, grid: [], key: [], words: [], unplaced: clean };
}
export const sheetToText = (s) => [`${s.title} (${LEVELS[s.level]})`, "", ...(s.example ? ["Worked example", s.example.q, ...(s.example.steps ?? []).map((x) => `  ${x}`), `  Answer: ${s.example.answer}`, ""] : []), ...s.items.map((it) => `${it.n}. ${it.q}`)].join("\n");
export const answersToText = (s) => [`${s.title}: answers`, ...s.items.map((it) => `${it.n}. ${it.answer}`)].join("\n");

// ---- sheet parameters in a link ---------------------------------------------------------------------------------------
const b64u = (bytes) => { let s = ""; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const unb64u = (t) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
/** Sheet options as a short link-safe token, so print, answer and projector views can be reproduced from the address alone. */
export const paramsToToken = (p) => b64u(new TextEncoder().encode(JSON.stringify({ t: p.topic, l: p.level, m: p.mix, c: p.count, s: p.seed, w: p.topic === "spelling" ? String(p.words ?? "").slice(0, 1500) : undefined })));
/** The reverse, with every field checked and clamped. Returns null for anything that is not a sensible token. */
export function tokenToParams(token) {
  try {
    if (typeof token !== "string" || token.length > 3000 || !/^[A-Za-z0-9_-]+$/.test(token)) return null; const j = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(unb64u(token))); if (!j || typeof j !== "object") return null;
    const seed = Math.round(Number(j.s)); return { topic: Object.hasOwn(TOPICS, j.t) ? j.t : "number", level: Object.hasOwn(LEVELS, j.l) ? j.l : "core", mix: Object.hasOwn(MIXES, j.m) ? j.m : "balanced", count: Math.min(30, Math.max(1, Math.round(Number(j.c)) || 10)), seed: Number.isFinite(seed) && seed >= 1 && seed < 2 ** 31 ? seed : 1, words: typeof j.w === "string" ? j.w.slice(0, 1500) : "" };
  } catch { return null; }
}
