// Plan a lesson: a four-step wizard (the lesson, the objective, time and class, resources), then a complete plan is built.
import { ctx } from "./ctx.js";
import { h, icon, put, field, errorSummary, chip, select, title, pencil, notice, plural } from "./ui.js";
import { SUBJECTS, YEARS, CONTEXTS, RESOURCES, keyStageOf, KEY_STAGES, YEAR_LABEL } from "./subjects.js";
import { generateLesson, MIN_DURATION, MAX_DURATION, ADAPT } from "./planner.js";
import { classNeeds } from "./model2.js";
import { makeLesson, carryForward } from "./core.js";
import { objectiveHelper } from "./objective.js";
import { checkObjective } from "./lang.js";
import { today, makeId } from "./util.js";
import { tick } from "./motion.js";
import { linkPicker } from "./v-curriculum.js";

const STEPS = [["The lesson", "Subject, year group and topic"], ["The objective", "What pupils will be able to do"], ["Time and class", "Length, group size and who is in the room"], ["Resources", "What you have to hand, then build"]];
let state = null; // kept while moving between steps, and when the user leaves and returns
const fresh = (over = {}) => ({ step: 0, subject: "english", year: "Y7", topic: "", title: "", objective: "", duration: 50, groupSize: 28, contexts: [], resources: [], classId: "", useRetrieval: true, links: [], ...over });

export function viewPlan() {
  const s = (state ??= fresh());
  const root = h("div", { class: "view wizard" }); let errors = {};
  const savedCount = ctx.data.lessons.filter((l) => !l.archived).length;
  function collect() {
    const q = (id) => root.querySelector("#" + CSS.escape(id));
    if (s.step === 0) { s.subject = q("pl-subject")?.value ?? s.subject; s.year = q("pl-year")?.value ?? s.year; s.topic = q("pl-topic")?.value ?? s.topic; s.title = q("pl-title")?.value ?? s.title; }
    if (s.step === 1) s.objective = q("pl-objective")?.value ?? s.objective;
    if (s.step === 2) { s.duration = Number(q("pl-duration")?.value) || s.duration; s.groupSize = Number(q("pl-group")?.value) || s.groupSize; s.contexts = [...root.querySelectorAll('input[name="contexts"]:checked')].map((x) => x.value); }
    if (s.step === 3) { s.resources = [...root.querySelectorAll('input[name="resources"]:checked')].map((x) => x.value); s.classId = q("pl-class")?.value ?? ""; s.useRetrieval = !!q("pl-retr")?.checked; }
  }
  function validate() {
    const e = {};
    if (s.step === 0 && !s.topic.trim()) e["pl-topic"] = "Tell us the topic, for example “fractions” or “the causes of the First World War”.";
    if (s.step === 1 && !s.objective.trim()) e["pl-objective"] = "Write a learning objective. Start with a verb, for example “explain how…”.";
    if (s.step === 2) { if (s.duration < MIN_DURATION || s.duration > MAX_DURATION) e["pl-duration"] = `Choose between ${MIN_DURATION} and ${MAX_DURATION} minutes.`; if (!(s.groupSize >= 1 && s.groupSize <= 40)) e["pl-group"] = "Group size should be between 1 and 40."; }
    return e;
  }
  function go(to) { s.step = to; errors = {}; paint(); }
  function next() { collect(); errors = validate(); if (Object.keys(errors).length) { paint(); document.getElementById("err-summary")?.focus(); return; } if (s.step < 3) { go(s.step + 1); ctx.say(`Step ${s.step + 1} of 4: ${STEPS[s.step][0]}.`); } else build(); }
  function build() {
    const seed = Math.floor(Math.random() * 2 ** 30) + 1;
    const cls = ctx.data.classes.find((c) => c.id === s.classId); const fromClass = Object.keys(classNeeds(cls)).filter((k) => k in ADAPT);
    const gen = generateLesson({ ...s, contexts: [...new Set([...s.contexts, ...fromClass])], seed, lessons: s.useRetrieval ? ctx.data.lessons : null, today: today() });
    const lesson = makeLesson(gen, { classId: s.classId, title: gen.title, links: s.links ?? [] });
    ctx.data.lessons = [lesson, ...ctx.data.lessons]; ctx.commit(ctx.data); state = null; ctx.flash = "Your lesson plan is ready. Everything is editable; nothing is final until you say so."; ctx.go(`#/lesson/${lesson.id}`);
  }
  function paint() {
    const [name, blurb] = STEPS[s.step]; const body = [];
    if (s.step === 0) body.push(
      h("div", { class: "grid2" }, field({ id: "pl-subject", label: "Subject", type: "select", options: SUBJECTS, value: s.subject }, errors), field({ id: "pl-year", label: "Year group", type: "select", options: YEARS, value: s.year, hint: `Used to choose the right pace and amount of teacher talk (${KEY_STAGES[keyStageOf(s.year)]}).` }, errors)),
      field({ id: "pl-topic", label: "Topic", value: s.topic, required: true, hint: "What the lesson is about, in a few words.", maxlength: 140 }, errors), field({ id: "pl-title", label: "Lesson title (optional)", value: s.title, hint: "Leave blank to use the topic.", maxlength: 140 }, errors));
    if (s.step === 1) {
      const ta = field({ id: "pl-objective", label: "Learning objective", type: "textarea", rows: 3, value: s.objective, required: true, hint: "For example: “To explain how plants make food”. Avoid verbs like understand or know: they cannot be seen.", oninput: (e) => { s.objective = e.target.value; helper.refresh(); } }, errors);
      const helper = objectiveHelper({ get: () => s.objective, set: (v) => { s.objective = v; ta.querySelector("textarea").value = v; } });
      body.push(ta, helper.el);
    }
    if (s.step === 2) body.push(
      h("div", { class: "grid2" }, field({ id: "pl-duration", label: "Lesson length (minutes)", type: "number", min: MIN_DURATION, max: MAX_DURATION, step: 5, value: s.duration, hint: `${MIN_DURATION} to ${MAX_DURATION}. Timings will always add up to this.` }, errors), field({ id: "pl-group", label: "Group size", type: "number", min: 1, max: 40, value: s.groupSize, hint: "How many pupils are in the room." }, errors)),
      h("fieldset", { class: "chipset" }, h("legend", {}, "Class context"), h("p", { class: "hint", id: "ctx-h" }, "Choose any that apply. Scaffold will add general access ideas for each. Please do not enter pupil names here."), h("div", { class: "chips" }, ...CONTEXTS.map(([k, l]) => chip(s.contexts.includes(k), "contexts", k, l)))));
    if (s.step === 3) {
      const cls = select([["", "No class chosen"], ...ctx.data.classes.map((c) => [c.id, c.name])], s.classId); cls.id = "pl-class";
      const carry = carryForward(ctx.data, { subject: s.subject, classId: s.classId });
      body.push(h("fieldset", { class: "chipset" }, h("legend", {}, "Resources available"), h("p", { class: "hint" }, "These change which structures are suggested and what goes on your checklist."), h("div", { class: "chips" }, ...RESOURCES.map(([k, l]) => chip(s.resources.includes(k), "resources", k, l)))),
        h("div", { class: "field" }, h("label", { for: "pl-class" }, "Class (optional)"), h("p", { class: "hint" }, "Links the lesson to a class for your timetable and carries forward your reflections. If the class profile notes any needs, general access ideas for them are added to the plan."), cls),
        savedCount ? h("label", { class: "chk" }, h("input", { id: "pl-retr", type: "checkbox", checked: s.useRetrieval }), h("span", {}, `Draw the starter from my saved lessons (${plural(savedCount, "lesson")} so far)`)) : h("p", { class: "muted" }, "Once you have saved some lessons, the starter can quiz pupils on them, spaced over time."),
        h("details", { class: "card" }, h("summary", {}, h("span", { class: "inl h2like" }, `Curriculum links (optional${s.links.length ? `, ${s.links.length} chosen` : ""})`)), linkPicker({ get: () => s.links, set: (v) => { s.links = v; }, info: () => ({ topic: s.topic, objective: s.objective }), idp: "pl-lk" })),
        carry.length ? h("div", { class: "notice soft" }, h("p", {}, h("strong", {}, "From your earlier reflections:")), h("ul", {}, ...carry.slice(0, 3).map((c) => h("li", {}, c.text)))) : null,
        h("div", { class: "summary card" }, h("h3", {}, "Your lesson so far"), h("dl", {}, ...[["Topic", s.topic], ["Objective", s.objective], ["Subject and year", `${SUBJECTS.find(([k]) => k === s.subject)[1]}, ${YEAR_LABEL[s.year]}`], ["Length", `${s.duration} minutes, ${plural(s.groupSize, "pupil")}`], ["Context", s.contexts.length ? s.contexts.length + " chosen" : "None chosen"]].flatMap(([a, b]) => [h("dt", {}, a), h("dd", {}, b)]))));
    }
    put(root, h("p", { class: "eyebrow" }, "Plan a lesson"), title("Plan a lesson in ", pencil("four steps")), h("p", { class: "lede" }, "Answer a few questions and Scaffold drafts a complete plan from built-in teaching patterns. You can edit, resize, reorder and lock every part afterwards."),
      h("ol", { class: "steps", "aria-label": "Steps" }, ...STEPS.map(([n], i) => h("li", { "aria-current": i === s.step ? "step" : false, class: i < s.step ? "done" : "" }, h("button", { class: "stepbtn", type: "button", disabled: i > s.step, onclick: () => { collect(); go(i); } }, h("span", { class: "stepn", "aria-hidden": "true" }, i < s.step ? "✓" : String(i + 1)), h("span", {}, n))))),
      errorSummary(errors, root),
      h("form", { class: "qform", novalidate: true, onsubmit: (e) => { e.preventDefault(); next(); } }, h("h2", { id: "wiz-h" }, `Step ${s.step + 1}: ${name}`), h("p", { class: "muted" }, blurb), ...body,
        h("div", { class: "actions" }, s.step > 0 ? h("button", { class: "btn ghost", type: "button", onclick: () => { collect(); go(s.step - 1); } }, icon("left"), "Back") : null, h("button", { class: "btn" + (s.step === 3 ? " amber" : ""), type: "submit" }, s.step === 3 ? [icon("spark"), "Build my lesson plan"] : ["Next", icon("right")]))));
    if (Object.keys(errors).length) document.getElementById("err-summary")?.focus();
  }
  paint(); return root;
}
export const resetWizard = (over) => { state = fresh(over); };
