// The "Print options" panel shown above every printable sheet. Choices are saved as a preference on this device and applied to the
// sheet as CSS custom properties, so what you see is what prints.
import { ctx } from "./ctx.js";
import { h, put, field } from "./ui.js";
import { FONTS, PAPERS, LINE_SIZES, PRINT_DEFAULT, DYSLEXIA_PRESET, cleanPrint, printVars, isDyslexiaPreset } from "./printprefs.js";

export const applyPrint = (el) => { const vars = printVars(ctx.data.prefs.print); const dense = el.querySelector(".ptable:not(.ffprev)") && cleanPrint(ctx.data.prefs.print).size === PRINT_DEFAULT.size; if (dense) vars["--pp-size"] = "9.5pt"; for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v); el.classList.toggle("pp-left", cleanPrint(ctx.data.prefs.print).left); el.classList.toggle("pp-noital", cleanPrint(ctx.data.prefs.print).noItalic); };
export function printOptions(sheet) {
  const box = h("details", { class: "card printopts noprint" }); const set = (patch, say) => { ctx.data.prefs.print = cleanPrint({ ...ctx.data.prefs.print, ...patch }); ctx.commit(ctx.data); applyPrint(sheet); if (say) ctx.say(say); };
  function paint() {
    const p = cleanPrint(ctx.data.prefs.print); const sel = (id, label, obj, val, key, i = 0) => field({ id, label, type: "select", options: Object.entries(obj).map(([k, v]) => [k, v[i]]), value: val, onchange: (e) => set({ [key]: e.target.value }) });
    put(box, h("summary", {}, h("span", { class: "inl h2like" }, "Print options")),
      h("p", { class: "muted small" }, "Make this sheet easier to read. Saved on this device and used for every worksheet, vocabulary mat and handout."),
      h("div", { class: "actions" }, h("button", { class: "btn amber small", type: "button", "aria-pressed": String(isDyslexiaPreset(p)), onclick: () => { set(DYSLEXIA_PRESET, "Dyslexia-friendly preset applied."); paint(); box.querySelector("summary")?.focus(); } }, "Dyslexia-friendly preset"), h("button", { class: "btn ghost small", type: "button", onclick: () => { set(PRINT_DEFAULT, "Print options reset."); paint(); } }, "Reset to standard")),
      h("div", { class: "grid3" }, sel("po-font", "Font", FONTS, p.font, "font", 0), field({ id: "po-size", label: "Text size (points)", type: "number", min: 9, max: 24, step: 1, value: p.size, onchange: (e) => set({ size: e.target.value }) }),
        field({ id: "po-line", label: "Line spacing", type: "number", min: 1.2, max: 2.4, step: 0.1, value: p.line, onchange: (e) => set({ line: e.target.value }) }),
        field({ id: "po-sp", label: "Letter spacing (em)", type: "number", min: 0, max: 0.16, step: 0.02, value: p.spacing, hint: "0 to 0.16", onchange: (e) => set({ spacing: e.target.value }) }), sel("po-paper", "Paper tint", PAPERS, p.paper, "paper", 0), sel("po-lines", "Lined answer space", LINE_SIZES, p.lines, "lines", 0)),
      h("label", { class: "chk" }, h("input", { type: "checkbox", checked: p.left, onchange: (e) => set({ left: e.target.checked }) }), h("span", {}, "Always left-aligned")), h("label", { class: "chk" }, h("input", { type: "checkbox", checked: p.noItalic, onchange: (e) => set({ noItalic: e.target.checked }) }), h("span", {}, "No italics")),
      h("p", { class: "muted small" }, "Tinted paper is shown on screen and prints as chosen in Chrome and Edge. In other browsers, turn on “Background graphics” in the print dialogue."));
  }
  paint(); return box;
}
