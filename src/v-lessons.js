// My lessons: search, filter, tag, duplicate, archive. And the reflection after a lesson.
import { ctx } from "./ctx.js";
import { h, icon, put, field, select, title, pencil, notice, plural, fmtDate, debounce } from "./ui.js";
import { SUBJECTS, SUBJECT_LABEL, YEAR_LABEL } from "./subjects.js";
import { PHASE_TYPES } from "./patterns.js";
import { searchLessons, allTags, duplicateLesson } from "./core.js";
import { today } from "./util.js";
import { notFound, listEditor } from "./v-lesson.js";

const filters = { q: "", subject: "", tag: "", archived: false, sort: "updated" };
function miniBar(l) { const bar = h("span", { class: "minibar", "aria-hidden": "true" }); for (const p of l.phases) { const s = h("span", { class: `t-${p.type}` }); s.style.flexGrow = p.mins; bar.append(s); } return bar; }

export function viewLessons() {
  const root = h("div", { class: "view" }); const list = h("div", { class: "lcards" }); const count = h("p", { class: "muted", role: "status" });
  function paintList() {
    const res = searchLessons(ctx.data, filters);
    count.textContent = `${plural(res.length, filters.archived ? "archived lesson" : "lesson")}${filters.q || filters.subject || filters.tag ? " match" + (res.length === 1 ? "es" : "") : ""}.`;
    put(list, res.length ? res.map(card) : h("div", { class: "empty card" }, h("p", {}, filters.q || filters.subject || filters.tag ? "Nothing matches those filters." : filters.archived ? "No archived lessons." : "No lessons yet."), !filters.archived && !filters.q ? h("a", { class: "btn amber", href: "#/plan" }, icon("pencil"), "Plan your first lesson") : null));
  }
  function card(l) {
    return h("article", { class: "lcard card" }, h("p", { class: "eyebrow" }, `${SUBJECT_LABEL[l.subject]} · ${YEAR_LABEL[l.year]} · ${l.duration} min`), h("h2", { class: "lt" }, h("a", { href: `#/lesson/${l.id}` }, l.title)), h("p", { class: "muted small obj" }, l.objective), miniBar(l),
      h("p", { class: "small meta" }, l.taught ? `Taught ${fmtDate(l.taught)}` : "Not taught yet", l.reflection ? " · reflected" : "", l.classId ? ` · ${ctx.data.classes.find((c) => c.id === l.classId)?.name ?? ""}` : ""),
      l.tags.length ? h("p", { class: "tagrow" }, ...l.tags.map((t) => h("button", { class: "tag", type: "button", "aria-label": `Filter by tag ${t}`, onclick: () => { filters.tag = t; render(); } }, "#" + t))) : null,
      h("div", { class: "actions wrap" }, h("a", { class: "btn small", href: `#/lesson/${l.id}` }, "Open"),
        h("button", { class: "btn ghost small", type: "button", "aria-label": `Duplicate ${l.title}`, onclick: () => { const c = duplicateLesson(l); ctx.data.lessons = [c, ...ctx.data.lessons]; ctx.commit(ctx.data); ctx.say(`Duplicated as ${c.title}.`); paintList(); } }, icon("dup"), "Duplicate"),
        h("button", { class: "btn ghost small", type: "button", "aria-label": `${l.archived ? "Restore" : "Archive"} ${l.title}`, onclick: () => { l.archived = !l.archived; ctx.commit(ctx.data); ctx.say(l.archived ? "Archived." : "Restored."); paintList(); } }, icon("archive"), l.archived ? "Restore" : "Archive"),
        l.archived ? h("button", { class: "btn danger small", type: "button", "aria-label": `Delete ${l.title} for good`, onclick: () => { if (confirm(`Delete "${l.title}" for good? This cannot be undone.`)) { ctx.data.lessons = ctx.data.lessons.filter((x) => x !== l); ctx.data.slots = ctx.data.slots.filter((s) => s.lessonId !== l.id); ctx.commit(ctx.data); ctx.say("Deleted."); paintList(); } } }, icon("trash"), "Delete") : null));
  }
  const q = field({ id: "lq", label: "Search my lessons", type: "search", value: filters.q, oninput: debounce((e) => { filters.q = e.target.value; paintList(); }, 150), hint: "Title, topic, objective or tag." });
  const sub = field({ id: "lsub", label: "Subject", type: "select", options: [["", "All subjects"], ...SUBJECTS], value: filters.subject, onchange: (e) => { filters.subject = e.target.value; paintList(); } });
  const tags = allTags(ctx.data); const tagSel = field({ id: "ltag", label: "Tag", type: "select", options: [["", "Any tag"], ...tags.map((t) => [t, "#" + t])], value: filters.tag, onchange: (e) => { filters.tag = e.target.value; paintList(); } });
  const sort = field({ id: "lsort", label: "Sort by", type: "select", options: [["updated", "Recently edited"], ["title", "Title"], ["taught", "Recently taught"]], value: filters.sort, onchange: (e) => { filters.sort = e.target.value; paintList(); } });
  const arch = h("label", { class: "chk" }, h("input", { type: "checkbox", checked: filters.archived, onchange: (e) => { filters.archived = e.target.checked; paintList(); } }), h("span", {}, "Show archived lessons"));
  const render = () => ctx.refresh();
  put(root, h("p", { class: "eyebrow" }, "My lessons"), title("Your ", pencil("lessons")), h("p", { class: "lede" }, "Everything you have planned, stored on this device. Lessons you save and teach feed your retrieval starters."),
    h("div", { class: "filters card" }, h("div", { class: "grid4" }, q, sub, tagSel, sort), h("div", { class: "actions" }, arch, h("a", { class: "btn amber", href: "#/plan" }, icon("plus"), "Plan a lesson"))), count, list);
  paintList(); return root;
}

export function viewReflect(id) {
  const l = ctx.data.lessons.find((x) => x.id === id); if (!l) return notFound("lesson");
  const r = l.reflection ?? { well: "", even: "", date: "", actions: [] }; const saved = h("span", { class: "muted", role: "status" });
  const commit = debounce(() => { r.date = today(); l.reflection = r; if (!l.taught) l.taught = today(); ctx.commit(ctx.data); saved.textContent = "Saved on this device"; }, 250); const touch = () => { saved.textContent = "Saving…"; commit(); };
  const actions = r.actions.map((a) => a.text); // edit as strings, write back as objects
  const sync = () => { const old = r.actions; r.actions = actions.map((t, i) => ({ text: t, done: !!old[i]?.done })).filter((a) => a.text.trim()); touch(); };
  const root = h("div", { class: "view formview" });
  put(root, h("p", { class: "eyebrow" }, "Reflection"), title("How did ", pencil("it go?")), h("p", { class: "lede" }, `${l.title}. A few honest lines now will make the next plan better. Please keep pupil names out: use initials or no names.`),
    h("form", { class: "qform", novalidate: true, onsubmit: (e) => e.preventDefault() },
      field({ id: "rf-taught", label: "Taught on", type: "date", value: l.taught || today(), onchange: (e) => { l.taught = e.target.value; touch(); } }),
      field({ id: "rf-well", label: "What went well", type: "textarea", rows: 3, value: r.well, oninput: (e) => { r.well = e.target.value; touch(); } }),
      field({ id: "rf-even", label: "Even better if", type: "textarea", rows: 3, value: r.even, oninput: (e) => { r.even = e.target.value; touch(); } }),
      h("fieldset", { class: "chipset" }, h("legend", {}, "Carry-forward actions"), h("p", { class: "hint" }, "Things to do or change next time. They will appear when you plan your next lesson for this class or subject."), listEditor(actions, { label: "Action", add: "Add an action", onChange: sync })),
      h("div", { class: "actions" }, h("a", { class: "btn", href: `#/lesson/${l.id}` }, "Back to the lesson"), saved)));
  return root;
}
