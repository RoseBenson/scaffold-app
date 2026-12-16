// Small DOM helpers and shared components. Text only, never HTML, so nothing typed can run as code.
export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag); const late = {};
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v === false || v == null) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k === "style") el.style.cssText = v; // set through the style object: the page's CSP forbids style attributes
    else if (k === "value" || k === "checked" || k === "selected") late[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  for (const [k, v] of Object.entries(late)) el[k] = v;
  return el;
}
const NS = "http://www.w3.org/2000/svg";
export function svg(tag, attrs, ...kids) { const el = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs ?? {})) el.setAttribute(k, v); el.append(...kids.flat().map((k) => (k.nodeType ? k : document.createTextNode(String(k))))); return el; }
const ICONS = {
  "#/": "M3.5 9.5L10 4l6.5 5.5V16h-4v-4.5h-5V16h-4V9.5z",
  "#/plan": "M4 16l.8-3.4L13.5 4a1.5 1.5 0 012.1 2.1l-8.7 8.6L4 16zM11.5 6l2.5 2.5",
  "#/lessons": "M4 4.5h12v11H4v-11zM4 8h12M7 4.5v11",
  "#/adapt": "M4 5h6M4 9h12M4 13h8M14 11.5l2 2-2 2",
  "#/week": "M4 5.5h12V16H4V5.5zM4 9h12M7.5 3.5v3M12.5 3.5v3M7 12h2M11 12h2",
  "#/questions": "M10 17a7 7 0 100-14 7 7 0 000 14zM8.2 8a1.9 1.9 0 113.2 1.4c-.8.6-1.4.9-1.4 1.8M10 13.3v.2",
  "#/units": "M3.5 14.5h13M5 14.5V10h3v4.5M8.5 14.5V6.5h3v8M12 14.5V8.5h3v6",
  "#/you": "M10 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM10 3v1.7M10 15.3V17M3 10h1.7M15.3 10H17M5.1 5.1l1.2 1.2M13.7 13.7l1.2 1.2M14.9 5.1l-1.2 1.2M6.3 13.7l-1.2 1.2",
  "#/about": "M10 17a7 7 0 100-14 7 7 0 000 14zM10 9v4.5M10 6.7v.1",
  "#/classes": "M7 9a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM2.5 16c.4-2.6 2.2-4 4.5-4s4.1 1.4 4.5 4M14 8.5a2 2 0 100-4 2 2 0 000 4zM13 12c2.2 0 3.6 1.1 4 3.2",
  "#/practice": "M4 4h12v12H4V4zM7 8l2 2 3.5-3.5M7 13h6",
  "#/curriculum": "M3.5 5l4-1.5 5 1.5 4-1.5v11l-4 1.5-5-1.5-4 1.5V5zM7.5 3.5v11M12.5 5v11",
  "#/more": "M4.5 10h.1M10 10h.1M15.5 10h.1",
  plus: "M10 4v12M4 10h12", check: "M5 10.5l3.2 3.2L15 6.5", x: "M5.5 5.5l9 9M14.5 5.5l-9 9", trash: "M4.5 6h11M8 6V4h4v2M6 6l.7 10h6.6L14 6", left: "M12 5l-5 5 5 5", right: "M8 5l5 5-5 5", up: "M5 12l5-5 5 5", down: "M5 8l5 5 5-5",
  copy: "M7 7h9v9H7V7zM4 13V4h9", download: "M10 3v9M6.5 8.5L10 12l3.5-3.5M4 16h12", print: "M6 7V3.5h8V7M6 14H4V8h12v6h-2M6 11.5h8V17H6v-5.5z", lock: "M5.5 9V7a4.5 4.5 0 119 0v2M4.5 9h11v7.5h-11V9z", unlock: "M5.5 9V7a4.5 4.5 0 018.6-1.8M4.5 9h11v7.5h-11V9z",
  shuffle: "M3 6h3l7 8h4M3 14h3l1.5-1.7M11.5 7.7L13 6h4M15 4l2 2-2 2M15 12l2 2-2 2", archive: "M3.5 5h13v3h-13V5zM4.5 8v8h11V8M8 11.5h4", spark: "M10 3l1.4 4.6L16 9l-4.6 1.4L10 15l-1.4-4.6L4 9l4.6-1.4L10 3z", pencil: "M4 16l.8-3.4L13.5 4a1.5 1.5 0 012.1 2.1l-8.7 8.6L4 16z", clock: "M10 17a7 7 0 100-14 7 7 0 000 14zM10 6.5V10l2.5 1.5",
  search: "M9 15a6 6 0 100-12 6 6 0 000 12zM13.5 13.5L17 17", calendar: "M4 5.5h12V16H4V5.5zM4 9h12M7.5 3.5v3M12.5 3.5v3", note: "M5 3.5h10v13H5v-13zM7.5 7h5M7.5 10h5M7.5 13h3", dup: "M7 7h9v9H7V7zM4 13V4h9",
};
export const icon = (key) => svg("svg", { viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", focusable: "false", class: "ico" }, svg("path", { d: ICONS[key] ?? ICONS.spark }));
export const put = (el, ...kids) => el.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false));
export const plural = (n, w, ws) => `${n} ${n === 1 ? w : ws ?? w + "s"}`;
export const fmtDate = (isoDate, long = false) => { if (!isoDate) return ""; const d = new Date(isoDate + "T12:00:00"); const y = d.getFullYear() !== new Date().getFullYear(); return d.toLocaleDateString("en-GB", { weekday: long ? "long" : "short", day: "numeric", month: long ? "long" : "short", ...(y ? { year: "numeric" } : {}) }); };
export const download = (name, text, type) => { const url = URL.createObjectURL(new Blob([text], { type })); const a = h("a", { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); };
export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "scaffold";
export const val = (root, id) => root.querySelector("#" + CSS.escape(id))?.value ?? "";
export const eyebrow = (t) => h("p", { class: "eyebrow" }, t);
export const notice = (kind, ...kids) => h("div", { class: "notice " + kind, role: kind === "bad" ? "alert" : false }, ...kids);
/** The h1 of a view: serif, focusable for navigation, with the pencil underline on the part wrapped in <em>. */
export const title = (...kids) => h("h1", { tabindex: "-1" }, ...kids);
export const pencil = (t) => h("em", { class: "pencil" }, t);

// a labelled form control with its hint and error wired up for screen readers
export function field(o, errors = {}) {
  const err = errors[o.errKey ?? o.id];
  const desc = [o.hint ? o.id + "-hint" : "", err ? o.id + "-err" : ""].filter(Boolean).join(" ") || false;
  const common = { id: o.id, name: o.id, "aria-describedby": desc, "aria-invalid": err ? "true" : false, "aria-required": o.required ? "true" : false, autocomplete: o.autocomplete ?? "off", list: o.list, maxlength: o.maxlength };
  let ctl;
  if (o.type === "textarea") ctl = h("textarea", { ...common, rows: o.rows ?? 3, value: o.value ?? "", oninput: o.oninput });
  else if (o.type === "select") { ctl = h("select", { ...common, onchange: o.onchange }, ...o.options.map(([v, l]) => h("option", { value: v }, l))); ctl.value = o.value ?? ""; }
  else ctl = h("input", { ...common, type: o.type ?? "text", min: o.min, max: o.max, step: o.step, inputmode: o.inputmode, value: o.value ?? "", oninput: o.oninput });
  return h("div", { class: "field" + (o.class ? " " + o.class : "") }, h("label", { for: o.id }, o.label, o.required ? h("span", { class: "sr" }, " (required)") : ""), o.hint && h("p", { class: "hint", id: o.id + "-hint" }, o.hint), ctl, err && h("p", { class: "err", id: o.id + "-err" }, err));
}
export const errorSummary = (errors, root) => Object.keys(errors).length > 0 ? h("div", { class: "notice bad", role: "alert", tabindex: "-1", id: "err-summary" }, h("p", {}, h("strong", {}, `Please fix ${plural(Object.keys(errors).length, "thing")}:`)),
  h("ul", {}, ...Object.entries(errors).map(([k, m]) => h("li", {}, h("a", { href: "#", onclick: (e) => { e.preventDefault(); (root ?? document).querySelector("#" + CSS.escape(k))?.focus(); } }, m))))) : null;
export const chip = (checked, name, value, label, extra = {}) => h("label", { class: "chipbtn" }, h("input", { type: extra.radio ? "radio" : "checkbox", class: "sr", name, value, checked, onchange: extra.onchange }), h("span", {}, label));
/** A group of buttons where exactly one is pressed. */
export function segmented(options, current, onPick, label) {
  const box = h("div", { class: "seg", role: "group", "aria-label": label });
  const paint = (cur) => put(box, ...options.map(([k, l]) => h("button", { class: "segbtn", type: "button", "aria-pressed": String(k === cur), onclick: () => { paint(k); onPick(k); } }, l)));
  paint(current); return box;
}
export const select = (options, value) => { const s = h("select", {}, ...options.map(([v, l]) => h("option", { value: v }, l))); s.value = value ?? ""; return s; };
/** Copies text and says so. Falls back to a hidden textarea where the clipboard API is unavailable. */
export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* try the fallback */ }
  const t = h("textarea", { class: "sr", "aria-hidden": "true" }); t.value = text; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand("copy"); } catch { ok = false; } t.remove(); return ok;
}
export const debounce = (fn, ms = 350) => { let t; const d = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; d.flush = (...a) => { clearTimeout(t); fn(...a); }; return d; };
/** Splits text around the given terms so they can be shown in bold without any HTML. */
export function emphasise(text, terms) {
  const ts = [...new Set(terms.map((t) => String(t).trim()).filter((t) => t.length > 2))].sort((a, b) => b.length - a.length); if (!ts.length) return [text];
  const re = new RegExp("\\b(" + ts.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")\\b", "gi"); const out = []; let last = 0, m;
  while ((m = re.exec(text))) { out.push(text.slice(last, m.index), h("strong", {}, m[0])); last = m.index + m[0].length; } out.push(text.slice(last)); return out;
}
