// One lesson: the editable plan. Every part can be edited in place; phases can be resized, reordered, locked and regenerated.
import { ctx } from "./ctx.js";
import { h, icon, put, field, select, download, slug, copyText, debounce, notice, title, pencil, plural, fmtDate } from "./ui.js";
import { timeline, balanceMeter } from "./timeline.js";
import { PHASE_TYPES, PHASE_TYPE_IDS, PATTERN_BY_ID } from "./patterns.js";
import { resizePhase, scaleTo, movePhase, regenerateLesson, lessonToMarkdown, lessonToText, MIN_DURATION, MAX_DURATION, totalMins, allocate, successCriteria } from "./planner.js";
import { checkObjective, applyVerb, BLOOM, bloomLabel } from "./lang.js";
import { SUBJECTS, YEARS, SUBJECT_LABEL, YEAR_LABEL, KEY_STAGES, keyStageOf, CONTEXTS, CONTEXT_LABEL } from "./subjects.js";
import { today, makeId, mondayOf, addDays } from "./util.js";
import { carryForward, placeSlot, DAYS } from "./core.js";
import { tick } from "./motion.js";
import { objectiveHelper } from "./objective.js";
import { linkPicker } from "./v-curriculum.js";
import { classAdaptations } from "./classes.js";

export const notFound = (what) => h("div", { class: "view" }, title("Not ", pencil("here")), h("p", { class: "lede" }, `That ${what} could not be found. It may have been deleted.`), h("a", { class: "btn", href: "#/lessons" }, "Go to my lessons"));

/** A list of text rows that can be edited, removed and added to. `arr` is edited in place. */
export function listEditor(arr, { label, add = "Add", long = false, onChange, idp }) {
  const box = h("div", { class: "listed" });
  function paint(focusIdx) {
    put(box, h("ul", { class: "plain rows" }, ...arr.map((v, i) => h("li", { class: "row" },
      h(long ? "textarea" : "input", { class: "grow", "aria-label": `${label} ${i + 1}`, rows: long ? 2 : false, value: v, oninput: (e) => { arr[i] = e.target.value; onChange(); } }),
      h("button", { class: "btn ghost small", type: "button", "aria-label": `Remove ${label.toLowerCase()} ${i + 1}`, onclick: () => { arr.splice(i, 1); onChange(); paint(Math.max(0, i - 1)); ctx.say(`${label} removed.`); } }, icon("x"))))),
    h("button", { class: "btn ghost small", type: "button", onclick: () => { arr.push(""); onChange(); paint(arr.length - 1); } }, icon("plus"), add));
    if (focusIdx != null) box.querySelectorAll(".row .grow")[focusIdx]?.focus();
  }
  paint(); return box;
}

export function viewLesson(id) {
  const l = ctx.data.lessons.find((x) => x.id === id); if (!l) return notFound("lesson");
  const root = h("div", { class: "view lesson" }); const undo = [];
  const saved = h("span", { class: "saved muted", role: "status" }, "");
  const commit = debounce(() => { l.updated = today(); ctx.commit(ctx.data); saved.textContent = "Saved on this device"; }, 250);
  const touch = () => { saved.textContent = "Saving…"; commit(); };
  let tl, bal; const minInputs = new Map(); let phaseBox; const msg = h("div", { "aria-live": "polite", class: "flashmsg" });
  const say = (t, kind = "soft") => { put(msg, notice(kind, t)); ctx.say(t); };
  const syncMins = () => { for (const p of l.phases) { const i = minInputs.get(p.id); if (i && document.activeElement !== i) i.value = p.mins; } tl.refresh(); bal.refresh(); };
  const lockBtn = (key, what) => { const b = h("button", { class: "lockbtn", type: "button", "aria-pressed": String(!!l.locks[key]), onclick: () => { l.locks[key] = !l.locks[key]; if (!l.locks[key]) delete l.locks[key]; b.setAttribute("aria-pressed", String(!!l.locks[key])); b.replaceChildren(icon(l.locks[key] ? "lock" : "unlock"), l.locks[key] ? "Locked" : "Lock"); touch(); ctx.say(`${what} ${l.locks[key] ? "locked: it will be kept when you try another structure" : "unlocked"}.`); } }, icon(l.locks[key] ? "lock" : "unlock"), l.locks[key] ? "Locked" : "Lock"); b.setAttribute("aria-label", `Lock ${what} so it is kept when you try another structure`); return b; };
  const section = (hid, heading, lockKey, lockWhat, ...kids) => h("section", { class: "card sec", "aria-labelledby": hid }, h("div", { class: "sechead" }, h("h2", { id: hid }, heading), lockKey ? lockBtn(lockKey, lockWhat) : null), ...kids);

  // ---- header and actions
  const pat = PATTERN_BY_ID[l.patternId];
  const head = h("header", { class: "lhead" });
  function paintHead() {
    put(head, h("p", { class: "eyebrow" }, `${SUBJECT_LABEL[l.subject]} · ${YEAR_LABEL[l.year]} · ${KEY_STAGES[keyStageOf(l.year)]} · ${l.duration} min`), title(l.title), pat ? h("p", { class: "lede" }, h("strong", {}, `Structure: ${pat.name}.`), " ", pat.blurb) : null,
      h("p", { class: "muted small" }, "Planned from built-in teaching patterns on this device (not a generative AI). Check and adapt everything before you teach it. ", saved));
  }
  const restructure = () => {
    undo.push(JSON.stringify(l));
    const r = regenerateLesson(l, { lessons: ctx.data.lessons.filter((x) => x.id !== l.id), today: today(), classId: l.classId });
    if (r.patternId === l.patternId && r.phases.every((p) => p.locked)) { say("Every phase is locked, so there is nothing to change. Unlock a phase to try another structure.", "soft"); undo.pop(); return; }
    Object.assign(l, r); l.updated = today(); ctx.commit(ctx.data); build(); const np = PATTERN_BY_ID[l.patternId];
    say(`Now using "${np?.name}". Locked parts were kept.`); put(root.querySelector(".undoslot"), h("button", { class: "btn ghost small", type: "button", onclick: () => { const prev = JSON.parse(undo.pop()); for (const k of Object.keys(l)) delete l[k]; Object.assign(l, prev); ctx.commit(ctx.data); build(); say("Restored the previous structure."); } }, "Undo"));
  };
  const actions = h("div", { class: "actions wrap noprint" },
    h("a", { class: "btn amber", href: `#/present/${l.id}` }, icon("spark"), "Present"), h("a", { class: "btn", href: `#/lesson/${l.id}/coach` }, icon("check"), "Lesson Coach"), h("a", { class: "btn ghost", href: `#/lesson/${l.id}/share` }, icon("download"), "Share and connect"),
    h("button", { class: "btn amber", type: "button", onclick: restructure }, icon("shuffle"), "Try another structure"), h("span", { class: "undoslot" }),
    h("a", { class: "btn ghost", href: `#/print/plan/${l.id}` }, icon("print"), "Print plan"), h("a", { class: "btn ghost", href: `#/print/worksheet/${l.id}` }, "Worksheet"), h("a", { class: "btn ghost", href: `#/print/vocab/${l.id}` }, "Vocabulary mat"), h("a", { class: "btn ghost", href: `#/print/exit/${l.id}` }, "Exit ticket"), h("a", { class: "btn ghost", href: `#/print/slides/${l.id}` }, "Slide handout"),
    h("button", { class: "btn ghost", type: "button", onclick: async () => say((await copyText(lessonToText(l))) ? "Lesson copied as plain text." : "Copying was blocked by this browser. Use Download instead.") }, icon("copy"), "Copy as text"),
    h("button", { class: "btn ghost", type: "button", onclick: () => { download(`${slug(l.title)}.md`, lessonToMarkdown(l), "text/markdown"); ctx.say("Markdown file downloaded."); } }, icon("download"), "Download .md"),
    h("a", { class: "btn ghost", href: `#/lesson/${l.id}/reflect` }, icon("note"), l.reflection ? "Edit reflection" : "Reflect after teaching"));

  // ---- details and objective
  function details() {
    const box = h("details", { class: "card sec", open: true }); let objHelper;
    const num = h("input", { id: "ls-duration", type: "number", min: MIN_DURATION, max: MAX_DURATION, step: 5, value: l.duration, "aria-describedby": "ls-duration-h" });
    num.addEventListener("change", () => { const d = Math.min(MAX_DURATION, Math.max(MIN_DURATION, Math.round(Number(num.value) || l.duration))); num.value = d; l.duration = d; const m = scaleTo(l.phases, d); l.phases.forEach((p, i) => (p.mins = m[i])); syncMins(); paintHead(); touch(); ctx.say(`Lesson is now ${d} minutes. Phases re-balanced.`); });
    const classSel = select([["", "No class"], ...ctx.data.classes.map((c) => [c.id, c.name])], l.classId); classSel.id = "ls-class"; classSel.addEventListener("change", () => { l.classId = classSel.value; touch(); });
    const unitSel = select([["", "No unit"], ...ctx.data.units.map((u) => [u.id, u.title])], l.unitId); unitSel.id = "ls-unit"; unitSel.addEventListener("change", () => { l.unitId = unitSel.value; touch(); });
    const bind = (id, key, fn = (v) => v) => (e) => { l[key] = fn(e.target.value); touch(); paintHead(); };
    objHelper = objectiveHelper({ get: () => l.objective, set: (v) => { l.objective = v; obj.querySelector("textarea").value = v; touch(); }, onAdopt: () => { l.successCriteria = successCriteria(l.objective, l.topic); put(scBox, listEditor(l.successCriteria, { label: "Success criterion", add: "Add a criterion", onChange: touch })); ctx.say("Success criteria updated from the objective."); } });
    const obj = field({ id: "ls-objective", label: "Learning objective", type: "textarea", rows: 2, value: l.objective, oninput: (e) => { l.objective = e.target.value; objHelper.refresh(); touch(); } });
    const scBox = h("div", {}); put(scBox, listEditor(l.successCriteria, { label: "Success criterion", add: "Add a criterion", onChange: touch }));
    const tagBox = h("div", {}); const tagIn = h("input", { id: "ls-tags", value: l.tags.join(", "), "aria-describedby": "ls-tags-h" }); tagIn.addEventListener("change", () => { l.tags = [...new Set(tagIn.value.split(",").map((t) => t.trim().toLowerCase().slice(0, 24)).filter(Boolean))].slice(0, 12); tagIn.value = l.tags.join(", "); touch(); });
    put(box, h("summary", {}, h("h2", { class: "inl", id: "ls-d" }, "Details and objective")),
      h("div", { class: "grid2" },
        field({ id: "ls-title", label: "Lesson title", value: l.title, maxlength: 140, oninput: bind("ls-title", "title", (v) => v.trim().slice(0, 140) || "Untitled lesson") }),
        field({ id: "ls-topic", label: "Topic", value: l.topic, maxlength: 140, oninput: bind("ls-topic", "topic") }),
        field({ id: "ls-subject", label: "Subject", type: "select", options: SUBJECTS, value: l.subject, onchange: (e) => { l.subject = e.target.value; touch(); paintHead(); } }),
        field({ id: "ls-year", label: "Year group", type: "select", options: YEARS, value: l.year, onchange: (e) => { l.year = e.target.value; touch(); paintHead(); bal.refresh(); } }),
        h("div", { class: "field" }, h("label", { for: "ls-duration" }, "Length (minutes)"), h("p", { class: "hint", id: "ls-duration-h" }, `${MIN_DURATION} to ${MAX_DURATION}. Phases re-balance to fit.`), num),
        h("div", { class: "field" }, h("label", { for: "ls-class" }, "Class"), classSel), h("div", { class: "field" }, h("label", { for: "ls-unit" }, "Unit"), unitSel),
        h("div", { class: "field" }, h("label", { for: "ls-tags" }, "Tags"), h("p", { class: "hint", id: "ls-tags-h" }, "Separate with commas, for example: retrieval, assessment."), tagIn)),
      obj, objHelper.el, h("h3", {}, "Success criteria"), scBox, h("p", { class: "muted small" }, "Success criteria are written with an observable verb, even when your objective uses a vaguer one."));
    return box;
  }

  // ---- phases
  function phaseCard(p, i) {
    const li = h("li", { class: `phase t-${p.type}`, id: "ph-" + p.id });
    const mins = h("input", { id: "pm-" + p.id, type: "number", min: 1, max: l.duration, value: p.mins, "aria-label": `Minutes for ${p.title}` }); minInputs.set(p.id, mins);
    mins.addEventListener("change", () => { const out = resizePhase(l.phases, i, Number(mins.value) || p.mins, l.duration); l.phases.forEach((q, k) => (q.mins = out[k])); mins.value = p.mins; syncMins(); touch(); ctx.say(`${p.title} is now ${p.mins} minutes. The other phases re-balanced to keep ${l.duration} minutes.`); });
    const mv = (d) => { const to = i + d; if (to < 0 || to >= l.phases.length) return; l.phases = movePhase(l.phases, i, to); touch(); paintPhases(); tl.refresh(); bal.refresh(); document.querySelector(`#ph-${p.id} [data-mv="${d}"]`)?.focus(); ctx.say(`${p.title} moved to position ${to + 1} of ${l.phases.length}.`); };
    const lock = h("button", { class: "lockbtn", type: "button", "aria-pressed": String(!!p.locked), "aria-label": `Lock ${p.title} so it is kept when you try another structure`, onclick: () => { p.locked = !p.locked; lock.setAttribute("aria-pressed", String(p.locked)); lock.replaceChildren(icon(p.locked ? "lock" : "unlock"), p.locked ? "Locked" : "Lock"); touch(); ctx.say(`${p.title} ${p.locked ? "locked" : "unlocked"}.`); } }, icon(p.locked ? "lock" : "unlock"), p.locked ? "Locked" : "Lock");
    const typeSel = select(PHASE_TYPE_IDS.map((k) => [k, PHASE_TYPES[k].label]), p.type); typeSel.id = "pt-" + p.id; typeSel.addEventListener("change", () => { p.type = typeSel.value; li.className = `phase t-${p.type}`; li.querySelector(".ph-mark").textContent = PHASE_TYPES[p.type].mark; touch(); tl.refresh(); bal.refresh(); const seg = tl.el.querySelectorAll(".tl-seg")[i]; if (seg) seg.className = `tl-seg t-${p.type}`; });
    put(li, h("div", { class: "ph-head" }, h("span", { class: "ph-mark", "aria-hidden": "true" }, PHASE_TYPES[p.type].mark), h("h3", { class: "ph-h" }, h("span", { class: "sr" }, `Phase ${i + 1}: `), h("input", { class: "ph-title", "aria-label": `Phase ${i + 1} title`, value: p.title, maxlength: 80, oninput: (e) => { p.title = e.target.value.slice(0, 80) || "Activity"; tl.refresh(); touch(); } })),
      h("label", { class: "ph-mins" }, h("span", {}, "Minutes"), mins),
      h("div", { class: "ph-tools noprint" }, h("button", { class: "btn ghost small", type: "button", "data-mv": "-1", disabled: i === 0, "aria-label": `Move ${p.title} earlier`, onclick: () => mv(-1) }, icon("up")), h("button", { class: "btn ghost small", type: "button", "data-mv": "1", disabled: i === l.phases.length - 1, "aria-label": `Move ${p.title} later`, onclick: () => mv(1) }, icon("down")), lock,
        h("button", { class: "btn ghost small", type: "button", disabled: l.phases.length <= 2, "aria-label": `Remove ${p.title}`, onclick: () => { if (l.phases.length <= 2) return; l.phases.splice(i, 1); const m = allocate(l.phases.map((q) => q.mins), l.duration, 1); l.phases.forEach((q, k) => (q.mins = m[k])); touch(); paintPhases(); tl.refresh(); bal.refresh(); ctx.say("Phase removed. Time re-balanced."); } }, icon("trash")))),
      h("div", { class: "grid2" }, h("div", { class: "field" }, h("label", { for: "pt-" + p.id }, "Kind of phase"), typeSel)),
      field({ id: "pa-" + p.id, label: "Teacher script and prompts", type: "textarea", rows: Math.min(10, Math.max(4, p.teacher.split("\n").length + 1)), value: p.teacher, oninput: (e) => { p.teacher = e.target.value; touch(); } }),
      field({ id: "pb-" + p.id, label: "What pupils do", type: "textarea", rows: 2, value: p.pupil, oninput: (e) => { p.pupil = e.target.value; touch(); } }),
      p.access?.length ? h("div", { class: "access" }, h("p", { class: "eyebrow" }, "Access for your class"), h("ul", {}, ...p.access.map((a) => h("li", {}, a)))) : null);
    return li;
  }
  function paintPhases() { minInputs.clear(); put(phaseBox, ...l.phases.map(phaseCard)); }
  function addPhaseForm() {
    const sel = select(PHASE_TYPE_IDS.map((k) => [k, PHASE_TYPES[k].label]), "independent"); sel.id = "add-phase-type";
    return h("div", { class: "addphase noprint" }, h("label", { for: "add-phase-type" }, "Add a phase"), sel, h("button", { class: "btn ghost", type: "button", onclick: () => { if (l.phases.length >= 12) { ctx.say("A lesson can have up to twelve phases."); return; } const t = sel.value; l.phases.push({ id: makeId(), type: t, title: PHASE_TYPES[t].label, mins: 1, teacher: "", pupil: "", access: [], locked: false }); const m = allocate(l.phases.map((q) => (q.mins === 1 && q === l.phases.at(-1) ? Math.max(3, Math.round(l.duration / l.phases.length)) : q.mins)), l.duration, 1); l.phases.forEach((q, k) => (q.mins = m[k])); touch(); paintPhases(); tl.refresh(); bal.refresh(); document.getElementById("pa-" + l.phases.at(-1).id)?.focus(); ctx.say("Phase added. Time re-balanced."); } }, icon("plus"), "Add"));
  }

  // ---- other sections
  function vocab() {
    const box = h("div", {}); function paint() {
      put(box, l.vocab.length ? h("ul", { class: "plain rows" }, ...l.vocab.map((v, i) => h("li", { class: "row vrow" }, h("input", { "aria-label": `Word ${i + 1}`, value: v.word, maxlength: 60, oninput: (e) => { v.word = e.target.value; touch(); } }), h("input", { class: "grow", "aria-label": `Meaning of word ${i + 1}`, value: v.def, placeholder: "Add a pupil-friendly meaning", maxlength: 300, oninput: (e) => { v.def = e.target.value; touch(); } }), h("button", { class: "btn ghost small", type: "button", "aria-label": `Remove ${v.word || "word " + (i + 1)}`, onclick: () => { l.vocab.splice(i, 1); touch(); paint(); } }, icon("x"))))) : h("p", { class: "muted" }, "No vocabulary yet."),
        h("button", { class: "btn ghost small", type: "button", onclick: () => { l.vocab.push({ word: "", def: "", source: "you" }); touch(); paint(); box.querySelectorAll(".vrow input")[(l.vocab.length - 1) * 2]?.focus(); } }, icon("plus"), "Add a word"));
    } paint(); return box;
  }
  function cfu() {
    const box = h("div", {}); function paint() {
      put(box, h("ul", { class: "plain rows" }, ...l.cfu.map((c, i) => h("li", { class: "row cfurow" }, select(BLOOM.map((b) => [b.id, b.label]), c.level), h("textarea", { class: "grow", rows: 2, "aria-label": `Question ${i + 1}`, value: c.q, oninput: (e) => { c.q = e.target.value; touch(); } }), h("button", { class: "btn ghost small", type: "button", "aria-label": `Remove question ${i + 1}`, onclick: () => { l.cfu.splice(i, 1); touch(); paint(); } }, icon("x"))))),
        h("button", { class: "btn ghost small", type: "button", onclick: () => { l.cfu.push({ level: "understand", q: "", look: "" }); touch(); paint(); box.querySelectorAll(".cfurow textarea")[l.cfu.length - 1]?.focus(); } }, icon("plus"), "Add a question"), h("p", { class: "muted small" }, "Levels follow Bloom's taxonomy, from remembering up to creating. Ask a mix."));
      box.querySelectorAll(".cfurow select").forEach((s, i) => { s.setAttribute("aria-label", `Level of question ${i + 1}`); s.addEventListener("change", () => { l.cfu[i].level = s.value; touch(); }); });
    } paint(); return box;
  }
  function classBlock() {
    const cls = ctx.data.classes.find((c) => c.id === l.classId); const a = cls ? classAdaptations(cls) : []; if (!a.length) return null;
    return h("div", { class: "classadapt" }, h("h3", {}, `Adaptations for ${cls.name}`), h("p", { class: "muted small" }, "From the needs you noted in the class profile. Only counts are shown, never names."), h("ul", { class: "plain" }, ...a.map((x) => h("li", {}, h("strong", {}, `${x.label} (${plural(x.n, "pupil")})`), h("ul", {}, ...x.items.map((i) => h("li", { class: "small" }, i)))))), h("a", { class: "small", href: `#/lesson/${l.id}/coach` }, "Ask the Lesson Coach to add these to the plan"));
  }
  function adaptations() {
    const box = h("div", {}); function paint() {
      const free = CONTEXTS.filter(([k]) => !l.adaptations.some((a) => a.tag === k)); const sel = select(free, free[0]?.[0]); sel.id = "add-adapt";
      put(box, l.adaptations.length ? l.adaptations.map((a, gi) => h("div", { class: "agroup" }, h("h3", {}, a.label), listEditor(a.items, { label: `${a.label} idea`, long: true, add: "Add an idea", onChange: touch }), h("button", { class: "btn ghost small", type: "button", onclick: () => { l.adaptations.splice(gi, 1); touch(); paint(); } }, `Remove ${a.label}`))) : h("p", { class: "muted" }, "No specific needs chosen for this lesson."),
        free.length ? h("div", { class: "addphase" }, h("label", { for: "add-adapt" }, "Add class context"), sel, h("button", { class: "btn ghost", type: "button", onclick: async () => { const { ADAPT } = await import("./planner.js"); const k = sel.value; l.adaptations.push({ tag: k, label: CONTEXT_LABEL[k], items: [...(ADAPT[k]?.general ?? [])] }); touch(); paint(); } }, icon("plus"), "Add")) : null,
        classBlock(), h("p", { class: "muted small" }, "These are general ideas, not a substitute for a pupil's own plan or advice from your SENCo. You know your class best."));
    } paint(); return box;
  }
  function checklist() {
    const box = h("div", {}); function paint() {
      put(box, h("ul", { class: "plain checks" }, ...l.checklist.map((c, i) => h("li", { class: "row" }, h("label", { class: "chk grow" }, h("input", { type: "checkbox", checked: c.done, onchange: (e) => { c.done = e.target.checked; touch(); } }), h("input", { class: "grow plainin", "aria-label": `Checklist item ${i + 1}`, value: c.text, oninput: (e) => { c.text = e.target.value; touch(); } })), h("button", { class: "btn ghost small", type: "button", "aria-label": `Remove item ${i + 1}`, onclick: () => { l.checklist.splice(i, 1); touch(); paint(); } }, icon("x"))))),
        h("button", { class: "btn ghost small", type: "button", onclick: () => { l.checklist.push({ text: "", done: false }); touch(); paint(); box.querySelectorAll(".plainin")[l.checklist.length - 1]?.focus(); } }, icon("plus"), "Add an item"));
    } paint(); return box;
  }
  function scheduler() {
    const periods = ctx.data.prefs.periods; const d = h("input", { id: "sc-date", type: "date", value: today() });
    const cls = select([["", "No class"], ...ctx.data.classes.map((c) => [c.id, c.name])], l.classId); cls.id = "sc-class"; const per = select(Array.from({ length: periods }, (_, i) => [String(i), `Period ${i + 1}`]), "0"); per.id = "sc-period";
    const out = h("p", { class: "muted", role: "status" });
    return h("details", { class: "card sec noprint" }, h("summary", {}, h("h2", { class: "inl" }, "Put it in the week planner")), h("div", { class: "grid3" }, h("div", { class: "field" }, h("label", { for: "sc-date" }, "Date"), d), h("div", { class: "field" }, h("label", { for: "sc-period" }, "Period"), per), h("div", { class: "field" }, h("label", { for: "sc-class" }, "Class"), cls)),
      h("button", { class: "btn", type: "button", onclick: () => { if (!d.value) { out.textContent = "Choose a date first."; return; } ctx.data.slots = placeSlot(ctx.data.slots, { date: d.value, period: Number(per.value), classId: cls.value, lessonId: l.id }); if (cls.value && !l.classId) l.classId = cls.value; ctx.commit(ctx.data); out.textContent = `Added to ${fmtDate(d.value, true)}, period ${Number(per.value) + 1}.`; ctx.say(out.textContent); } }, icon("calendar"), "Add to the planner"), out, h("a", { class: "small", href: "#/week" }, "Open the week planner"));
  }
  const taughtBox = () => { const t = h("input", { id: "ls-taught", type: "date", value: l.taught }); t.addEventListener("change", () => { l.taught = t.value; touch(); }); return h("section", { class: "card sec noprint", "aria-labelledby": "taught-h" }, h("h2", { id: "taught-h" }, "Taught"), h("div", { class: "grid2" }, h("div", { class: "field" }, h("label", { for: "ls-taught" }, "Taught on"), h("p", { class: "hint" }, "Lessons you have taught feed your retrieval starters."), t), h("div", {}, h("button", { class: "btn ghost", type: "button", onclick: () => { l.taught = today(); t.value = l.taught; touch(); ctx.say("Marked as taught today."); } }, "Mark as taught today"))), l.reflection ? h("p", {}, "Reflection: ", h("a", { href: `#/lesson/${l.id}/reflect` }, l.reflection.well ? "went well: " + l.reflection.well.slice(0, 80) : "open it")) : null); };

  function build() {
    tl = timeline(l, (done, dragging) => { if (!dragging) { } for (const p of l.phases) { const i = minInputs.get(p.id); if (i && document.activeElement !== i) i.value = p.mins; } bal?.refresh(); touch(); if (done) ctx.say(`Timeline updated: ${l.phases.map((p) => `${p.title} ${p.mins}`).join(", ")} minutes.`); });
    bal = balanceMeter(l); phaseBox = h("ol", { class: "phases plain" }); paintHead();
    const carry = carryForward(ctx.data, { subject: l.subject, classId: l.classId, excludeId: l.id });
    put(root, head, msg, actions,
      carry.length ? h("section", { class: "card carry", "aria-labelledby": "cf-h" }, h("h2", { id: "cf-h" }, "From your earlier reflections"), h("ul", { class: "plain" }, ...carry.map((c) => h("li", {}, h("label", { class: "chk" }, h("input", { type: "checkbox", onchange: (e) => { const src = ctx.data.lessons.find((x) => x.id === c.lessonId); if (src?.reflection?.actions[c.index]) { src.reflection.actions[c.index].done = e.target.checked; ctx.commit(ctx.data); ctx.say(e.target.checked ? "Action ticked off." : "Action reopened."); } } }), h("span", {}, c.text, h("span", { class: "muted small" }, ` (from ${c.title})`))))))) : null,
      h("section", { class: "card sec", "aria-labelledby": "tl-h" }, h("h2", { id: "tl-h" }, "Timeline"), h("p", { class: "muted" }, `${l.duration} minutes in ${plural(l.phases.length, "phase")}. Timings always add up to the length of the lesson.`), tl.el), bal.el,
      details(),
      h("details", { class: "card sec noprint" }, h("summary", {}, h("h2", { class: "inl", id: "lk-h" }, `Curriculum links${l.links?.length ? ` (${l.links.length})` : ""}`)), linkPicker({ get: () => (l.links ??= []), set: (v) => { l.links = v; touch(); }, info: () => ({ topic: l.topic, objective: l.objective }), idp: "lk" })),
      h("section", { "aria-labelledby": "ph-h" }, h("h2", { id: "ph-h", class: "sec-title" }, "Phases"), phaseBox, addPhaseForm()),
      section("vh", "Key vocabulary", "vocab", "vocabulary", vocab(), h("p", { class: "muted small" }, "Words come from the topic and a built-in subject glossary. Add or adjust meanings for your class.")),
      section("qh", "Checking for understanding", "cfu", "questions", cfu()),
      section("mh", "Common misconceptions", "misconceptions", "misconceptions", listEditor(l.misconceptions, { label: "Misconception", long: true, add: "Add a misconception", onChange: touch }), h("p", { class: "muted small" }, "From a built-in list for the subject. They may or may not apply to your class.")),
      section("ah", "Adaptations and access", "adaptations", "adaptations", adaptations()),
      section("sh", "Assessment ideas", "assessment", "assessment ideas", listEditor(l.assessment, { label: "Assessment idea", long: true, add: "Add an idea", onChange: touch })),
      section("xh", "Exit ticket", "exit", "exit ticket", h("ul", { class: "plain rows" }, ...l.exit.map((e, i) => h("li", { class: "row" }, h("textarea", { class: "grow", rows: 2, "aria-label": `Exit ticket question ${i + 1}`, value: e.q, oninput: (ev) => { e.q = ev.target.value; touch(); } })))), h("a", { class: "small", href: `#/print/exit/${l.id}` }, "Print the exit ticket")),
      section("hh", "Homework (optional)", "homework", "homework", field({ id: "ls-hw", label: "Homework idea", type: "textarea", rows: 2, value: l.homework, hint: "Optional. Only set it if it helps learning.", oninput: (e) => { l.homework = e.target.value; touch(); } })),
      section("rh", "Resource checklist", "checklist", "checklist", checklist()),
      section("nh", "Notes", null, "", field({ id: "ls-notes", label: "Your notes", type: "textarea", rows: 3, value: l.notes ?? "", oninput: (e) => { l.notes = e.target.value; touch(); } })),
      taughtBox(), scheduler());
    tl.refresh(); bal.refresh(); paintPhases();
  }
  build(); return root;
}
