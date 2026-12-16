// Unit planner: sequence a unit of lessons with a spiral of retrieval, edit the outline, and build each lesson from it.
import { ctx } from "./ctx.js";
import { h, icon, put, field, select, errorSummary, title, pencil, notice, plural } from "./ui.js";
import { SUBJECTS, SUBJECT_LABEL, YEARS, YEAR_LABEL } from "./subjects.js";
import { sequenceUnit, spiralFor, generateLesson } from "./planner.js";
import { makeLesson } from "./core.js";
import { notFound } from "./v-lesson.js";
import { makeId, today, clamp } from "./util.js";
import { movePhase } from "./planner.js";

export function viewUnits() {
  const root = h("div", { class: "view" }); let errors = {};
  function create(e) {
    e.preventDefault(); const q = (id) => root.querySelector("#" + CSS.escape(id)).value; errors = {};
    const topic = q("un-topic").trim(); if (!topic) errors["un-topic"] = "Tell us the topic of the unit.";
    if (Object.keys(errors).length) { paint(); document.getElementById("err-summary")?.focus(); return; }
    const count = clamp(Number(q("un-count")) || 6, 2, 12);
    const u = { id: makeId(), title: q("un-title").trim() || topic, subject: q("un-subject"), year: q("un-year"), topic, notes: "", outline: sequenceUnit({ topic, count }), lessonIds: Array(count).fill("") };
    ctx.data.units = [u, ...ctx.data.units]; ctx.commit(ctx.data); ctx.go(`#/units/${u.id}`);
  }
  function paint() {
    put(root, h("p", { class: "eyebrow" }, "Units"), title("Plan a ", pencil("unit")), h("p", { class: "lede" }, "Sequence a run of lessons from launch to review, with a spiral of retrieval so earlier learning keeps coming back. Then build each lesson from the outline."), errorSummary(errors, root),
      h("form", { class: "qform card", novalidate: true, onsubmit: create }, h("h2", {}, "A new unit"), h("div", { class: "grid2" }, field({ id: "un-topic", label: "Topic", value: "", required: true, maxlength: 140 }, errors), field({ id: "un-title", label: "Unit title (optional)", value: "", maxlength: 140 })),
        h("div", { class: "grid3" }, field({ id: "un-subject", label: "Subject", type: "select", options: SUBJECTS, value: "maths" }), field({ id: "un-year", label: "Year group", type: "select", options: YEARS, value: "Y8" }), field({ id: "un-count", label: "Number of lessons", type: "number", min: 2, max: 12, value: 6, hint: "Two to twelve." })), h("button", { class: "btn amber", type: "submit" }, icon("spark"), "Sequence the unit")),
      ctx.data.units.length ? h("section", { "aria-labelledby": "ul-h" }, h("h2", { id: "ul-h", class: "sec-title" }, "Your units"), h("div", { class: "lcards" }, ...ctx.data.units.map((u) => { const built = u.lessonIds.filter(Boolean).length; return h("article", { class: "lcard card" }, h("p", { class: "eyebrow" }, `${SUBJECT_LABEL[u.subject]} · ${YEAR_LABEL[u.year]}`), h("h3", { class: "lt" }, h("a", { href: `#/units/${u.id}` }, u.title)), h("p", { class: "muted small" }, `${plural(u.outline.length, "lesson")} planned, ${built} built.`)); }))) : h("p", { class: "muted" }, "No units yet."));
  }
  paint(); return root;
}

export function viewUnit(id) {
  const u = ctx.data.units.find((x) => x.id === id); if (!u) return notFound("unit");
  const root = h("div", { class: "view" }); const save = () => ctx.commit(ctx.data);
  const lessonOf = (i) => ctx.data.lessons.find((l) => l.id === u.lessonIds[i]);
  function build(i, silent) {
    const o = u.outline[i]; const sources = (spiralFor(i)).map((j) => lessonOf(j)).filter(Boolean);
    const gen = generateLesson({ subject: u.subject, year: u.year, topic: u.topic, objective: o.objective, title: o.title, duration: 50, contexts: [], resources: [], groupSize: 28, seed: Math.floor(Math.random() * 2 ** 30) + 1, lessons: sources, today: today() });
    const l = makeLesson(gen, { unitId: u.id, title: o.title }); ctx.data.lessons = [l, ...ctx.data.lessons]; u.lessonIds[i] = l.id; if (!silent) { save(); ctx.say(`Lesson ${i + 1} built.`); paint(); } return l;
  }
  function move(i, d) {
    const j = i + d; if (j < 0 || j >= u.outline.length) return; u.outline = movePhase(u.outline, i, j); u.lessonIds = movePhase(u.lessonIds, i, j); u.outline.forEach((o, k) => { o.retrieveFrom = spiralFor(k); }); save(); paint(); root.querySelector(`[data-mv="${d}"][data-i="${j}"]`)?.focus(); ctx.say(`Moved to lesson ${j + 1}.`);
  }
  function matrix() {
    const n = u.outline.length;
    return h("div", { class: "tablewrap", role: "region", "aria-label": "Retrieval spiral table", tabindex: "0" }, h("table", { class: "spiral" }, h("caption", {}, "Retrieval spiral: a filled marker means the lesson in that row opens with questions from the lesson in that column."),
      h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Lesson"), ...u.outline.map((_, j) => h("th", { scope: "col" }, `L${j + 1}`)))), h("tbody", {}, ...u.outline.map((o, i) => h("tr", {}, h("th", { scope: "row" }, `Lesson ${i + 1}`), ...u.outline.map((_, j) => h("td", { class: o.retrieveFrom.includes(j) ? "hit" : "" }, o.retrieveFrom.includes(j) ? h("span", {}, "●", h("span", { class: "sr" }, `Lesson ${i + 1} revisits lesson ${j + 1}`)) : j >= i ? h("span", { class: "sr" }, "not applicable") : h("span", { class: "sr" }, "no")))))))); }
  function paint() {
    const built = u.lessonIds.filter(Boolean).length; const unbuilt = u.outline.map((_, i) => i).filter((i) => !lessonOf(i));
    put(root, h("p", { class: "eyebrow" }, `Unit · ${SUBJECT_LABEL[u.subject]} · ${YEAR_LABEL[u.year]}`), title(u.title), h("p", { class: "lede" }, `${plural(u.outline.length, "lesson")} sequenced from launch to review. ${built} built so far.`),
      h("div", { class: "grid2" }, field({ id: "uv-title", label: "Unit title", value: u.title, maxlength: 140, oninput: (e) => { u.title = e.target.value.trim() || "Unit"; save(); } }), field({ id: "uv-topic", label: "Topic", value: u.topic, maxlength: 140, oninput: (e) => { u.topic = e.target.value; save(); } })),
      field({ id: "uv-notes", label: "Unit notes", type: "textarea", rows: 2, value: u.notes, oninput: (e) => { u.notes = e.target.value; save(); } }),
      h("section", { class: "card", "aria-labelledby": "ol-h" }, h("h2", { id: "ol-h" }, "Outline"), h("p", { class: "muted small" }, "Each lesson opens with retrieval from the one before, one from a few lessons back, and (later in the unit) the very first. Edit the titles and objectives, then build the lessons."),
        h("ol", { class: "outline plain" }, ...u.outline.map((o, i) => { const l = lessonOf(i); return h("li", { class: "ol-row" }, h("span", { class: "ol-n", "aria-hidden": "true" }, i + 1), h("div", { class: "grow" }, h("p", { class: "eyebrow" }, o.stageLabel ?? o.stage), field({ id: `ou-t${i}`, label: `Lesson ${i + 1} title`, value: o.title, maxlength: 140, oninput: (e) => { o.title = e.target.value; save(); } }), field({ id: `ou-o${i}`, label: `Lesson ${i + 1} objective`, value: o.objective, maxlength: 300, oninput: (e) => { o.objective = e.target.value; save(); } }),
          h("p", { class: "small muted" }, o.retrieveFrom.length ? `Revisits lesson${o.retrieveFrom.length > 1 ? "s" : ""} ${o.retrieveFrom.map((x) => x + 1).join(", ")}.` : "Nothing to revisit yet.")),
          h("div", { class: "ol-tools" }, h("button", { class: "btn ghost small", type: "button", "data-mv": "-1", "data-i": i, disabled: i === 0, "aria-label": `Move lesson ${i + 1} earlier`, onclick: () => move(i, -1) }, icon("up")), h("button", { class: "btn ghost small", type: "button", "data-mv": "1", "data-i": i, disabled: i === u.outline.length - 1, "aria-label": `Move lesson ${i + 1} later`, onclick: () => move(i, 1) }, icon("down")),
            l ? h("a", { class: "btn small", href: `#/lesson/${l.id}` }, "Open lesson") : h("button", { class: "btn amber small", type: "button", onclick: () => build(i) }, icon("pencil"), "Build lesson")));
        })), unbuilt.length ? h("button", { class: "btn amber", type: "button", onclick: () => { for (const i of unbuilt) build(i, true); save(); ctx.say(`${plural(unbuilt.length, "lesson")} built.`); paint(); } }, icon("spark"), `Build all ${unbuilt.length} remaining lessons`) : h("p", { class: "ok" }, icon("check"), "Every lesson in this unit has been built.")),
      h("section", { class: "card", "aria-labelledby": "sp-h" }, h("h2", { id: "sp-h" }, "Retrieval spiral"), matrix()),
      h("div", { class: "actions" }, h("button", { class: "btn danger", type: "button", onclick: () => { if (confirm(`Delete the unit "${u.title}"? Its lessons are kept.`)) { ctx.data.units = ctx.data.units.filter((x) => x !== u); for (const l of ctx.data.lessons) if (l.unitId === u.id) l.unitId = ""; save(); ctx.go("#/units"); } } }, icon("trash"), "Delete unit")));
  }
  paint(); return root;
}
