// The "make it measurable" helper: reads a learning objective as it is typed, flags vague verbs such as "understand", and offers
// observable ones by Bloom level. Used by the planning wizard and the lesson editor.
import { h, put, icon } from "./ui.js";
import { ctx } from "./ctx.js";
import { checkObjective, applyVerb, objectiveBody, BLOOM, bloomLabel } from "./lang.js";

/** Replaces the first word of the objective with a chosen verb, keeping a leading "To" if there was one. */
export function replaceLeadVerb(text, verb) {
  const body = objectiveBody(text); const rest = body.split(" ").slice(1).join(" ");
  const out = rest ? `${verb} ${rest}` : verb; return /^to\b/i.test(String(text).trim()) ? "To " + out : out;
}
export function objectiveHelper({ get, set, onAdopt }) {
  const el = h("div", { class: "objhelp", "aria-live": "polite" }); const bank = h("details", { class: "verbbank" });
  function refresh() {
    const c = checkObjective(get()); const kids = [];
    if (!c.body) kids.push(h("p", { class: "muted" }, "Type an objective above. Scaffold will check that success would be visible."));
    else if (c.ok) kids.push(h("p", { class: "ok" }, icon("check"), h("span", {}, h("strong", {}, "Measurable. "), `Starts with an action verb (${c.verb}${c.level ? ", Bloom level: " + bloomLabel(c.level).toLowerCase() : ""}).`)));
    else kids.push(h("p", { class: "warn" }, icon("pencil"), h("span", {}, h("strong", {}, "Could be more measurable. "), c.tips[0] ?? "")));
    for (const v of c.vague) kids.push(h("div", { class: "vague" }, h("p", { class: "small" }, `Instead of “${v.phrase}”, try:`), h("div", { class: "chips" }, ...v.suggestions.map((s) => h("button", { class: "btn ghost small", type: "button", onclick: () => { set(applyVerb(get(), v.phrase, s.verb)); refresh(); ctx.say(`Objective now uses "${s.verb}".`); onAdopt?.(); } }, `${s.verb}`, h("span", { class: "muted small" }, ` (${bloomLabel(s.level).toLowerCase()})`))))));
    if (c.tips.length > (c.ok ? 0 : 1)) kids.push(h("ul", { class: "small tips" }, ...c.tips.slice(c.ok ? 0 : 1).map((t) => h("li", {}, t))));
    if (c.body && !c.ok && !c.vague.length) kids.push(h("p", { class: "small muted" }, "Or pick a verb below to start the objective with."));
    put(el, kids, bank);
  }
  put(bank, h("summary", {}, "Observable verbs by Bloom level"), h("div", { class: "bloomlist" }, ...BLOOM.map((b) => h("div", {}, h("p", { class: "eyebrow" }, b.label), h("div", { class: "chips" }, ...b.verbs.slice(0, 10).map((v) => h("button", { class: "btn ghost small", type: "button", onclick: () => { set(replaceLeadVerb(get(), v)); refresh(); ctx.say(`Objective now starts with "${v}".`); onAdopt?.(); } }, v)))))));
  refresh(); return { el, refresh };
}
