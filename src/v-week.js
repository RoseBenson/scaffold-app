// The week and term planner: a timetable grid you can fill by drag and drop or with buttons, class management,
// and a twelve-week overview.
import { ctx } from "./ctx.js";
import { h, icon, put, field, select, title, pencil, notice, plural, fmtDate, segmented, errorSummary } from "./ui.js";
import { SUBJECTS, SUBJECT_LABEL, YEARS, YEAR_LABEL } from "./subjects.js";
import { weekDates, slotAt, placeSlot, nudgeSlot, DAYS, PERIODS, termWeeks } from "./core.js";
import { today, mondayOf, addDays, makeId } from "./util.js";

const st = { week: null, mode: "week" };
const shortDay = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

export function viewWeek() {
  st.week ??= mondayOf(today());
  const root = h("div", { class: "view weekview" }); const body = h("div", {}); const live = h("p", { class: "sr", role: "status" });
  const d = ctx.data; const periods = d.prefs.periods;
  const lessonName = (id) => d.lessons.find((l) => l.id === id)?.title; const className = (id) => d.classes.find((c) => c.id === id)?.name;
  const commit = (msg) => { ctx.commit(d); if (msg) ctx.say(msg); paint(); };
  let openCell = null; // "date|period" of the cell whose editor is open

  function editor(date, period, slot) {
    const cls = select([["", "No class"], ...d.classes.map((c) => [c.id, c.name])], slot?.classId ?? ""); const les = select([["", "No lesson yet"], ...d.lessons.filter((l) => !l.archived).map((l) => [l.id, l.title])], slot?.lessonId ?? "");
    const idp = `ce-${date}-${period}`; cls.id = idp + "-c"; les.id = idp + "-l";
    cls.addEventListener("change", () => { if (!les.value) { const first = d.lessons.find((l) => !l.archived && l.classId === cls.value); if (first) les.value = first.id; } });
    return h("form", { class: "cell-editor", novalidate: true, onsubmit: (e) => { e.preventDefault(); if (!cls.value && !les.value) { ctx.say("Choose a class or a lesson first."); return; } const lessonId = les.value; const lesson = d.lessons.find((l) => l.id === lessonId);
      if (slot) { slot.classId = cls.value; slot.lessonId = lessonId; } else d.slots = placeSlot(d.slots, { date, period, classId: cls.value || lesson?.classId || "", lessonId });
      if (lesson && cls.value && !lesson.classId) lesson.classId = cls.value; openCell = null; commit(`Saved for ${shortDay(date)}, period ${period + 1}.`); } },
      h("label", { for: cls.id }, "Class"), cls, h("label", { for: les.id }, "Lesson"), les, h("div", { class: "actions" }, h("button", { class: "btn small", type: "submit" }, "Save"), h("button", { class: "btn ghost small", type: "button", onclick: () => { openCell = null; paint(); document.getElementById(`cell-${date}-${period}`)?.querySelector("button")?.focus(); } }, "Cancel")));
  }
  function slotCard(s, date, period) {
    const lesson = d.lessons.find((l) => l.id === s.lessonId); const label = `${className(s.classId) ?? "Class"}${lesson ? ": " + lesson.title : ""}`;
    const mv = (o, msg) => (e) => { d.slots = nudgeSlot(d.slots, s.id, { ...o, periods }); const ns = d.slots.find((x) => x.id === s.id); ctx.commit(d); live.textContent = `${msg} Now ${shortDay(ns.date)}, period ${ns.period + 1}.`; ctx.say(live.textContent); if (ns.date < st.week || ns.date >= addDays(st.week, 7)) st.week = mondayOf(ns.date); paint(); document.querySelector(`[data-slot="${s.id}"] .mvb`)?.focus(); };
    return h("div", { class: "slotcard", draggable: "true", "data-slot": s.id, ondragstart: (e) => { e.dataTransfer.setData("text/plain", "slot:" + s.id); e.dataTransfer.effectAllowed = "move"; } },
      h("p", { class: "sc-class" }, className(s.classId) ?? "Class"), lesson ? h("a", { class: "sc-less", href: `#/lesson/${lesson.id}` }, lesson.title) : h("span", { class: "muted small" }, "No lesson chosen"),
      h("div", { class: "sc-tools noprint" }, h("button", { class: "iconbtn mvb", type: "button", "aria-label": `Move ${label} to the previous period`, onclick: mv({ dPeriod: -1 }, "Moved earlier.") }, icon("up")), h("button", { class: "iconbtn", type: "button", "aria-label": `Move ${label} to the next period`, onclick: mv({ dPeriod: 1 }, "Moved later.") }, icon("down")),
        h("button", { class: "iconbtn", type: "button", "aria-label": `Move ${label} to the previous day`, onclick: mv({ dDay: -1 }, "Moved to the previous day.") }, icon("left")), h("button", { class: "iconbtn", type: "button", "aria-label": `Move ${label} to the next day`, onclick: mv({ dDay: 1 }, "Moved to the next day.") }, icon("right")),
        h("button", { class: "iconbtn", type: "button", "aria-label": `Change ${label}`, onclick: () => { openCell = `${date}|${period}`; paint(); document.getElementById(`ce-${date}-${period}-c`)?.focus(); } }, icon("pencil")), h("button", { class: "iconbtn", type: "button", "aria-label": `Remove ${label} from the planner`, onclick: () => { d.slots = d.slots.filter((x) => x.id !== s.id); commit("Removed from the planner."); } }, icon("trash"))));
  }
  function cell(date, period) {
    const s = slotAt(d, date, period); const td = h("td", { id: `cell-${date}-${period}`, class: "gcell" + (date === today() ? " is-today" : "") });
    td.addEventListener("dragover", (e) => { e.preventDefault(); td.classList.add("over"); }); td.addEventListener("dragleave", () => td.classList.remove("over"));
    td.addEventListener("drop", (e) => { e.preventDefault(); td.classList.remove("over"); const [k, id] = (e.dataTransfer.getData("text/plain") || "").split(":"); if (k === "slot") d.slots = placeSlot(d.slots, { slotId: id, date, period }); else if (k === "lesson") { const l = d.lessons.find((x) => x.id === id); if (!l) return; d.slots = placeSlot(d.slots, { date, period, classId: l.classId, lessonId: l.id }); } else return; commit(`Placed on ${shortDay(date)}, period ${period + 1}.`); });
    if (openCell === `${date}|${period}`) td.append(editor(date, period, s)); else if (s) td.append(slotCard(s, date, period));
    else td.append(h("button", { class: "addcell noprint", type: "button", "aria-label": `Add a lesson on ${shortDay(date)}, period ${period + 1}`, onclick: () => { openCell = `${date}|${period}`; paint(); document.getElementById(`ce-${date}-${period}-c`)?.focus(); } }, icon("plus"), h("span", { class: "sr" }, "Add")));
    return td;
  }
  function weekView() {
    const dates = weekDates(st.week); const tray = d.lessons.filter((l) => !l.archived && !d.slots.some((s) => s.lessonId === l.id && s.date >= today())).slice(0, 14);
    return [h("div", { class: "weeknav noprint" }, h("button", { class: "btn ghost small", type: "button", onclick: () => { st.week = addDays(st.week, -7); paint(); ctx.say(`Week of ${fmtDate(st.week, true)}.`); } }, icon("left"), "Previous"), h("strong", { class: "weeklabel" }, `Week of ${fmtDate(st.week, true)}`), h("button", { class: "btn ghost small", type: "button", onclick: () => { st.week = addDays(st.week, 7); paint(); ctx.say(`Week of ${fmtDate(st.week, true)}.`); } }, "Next", icon("right")), h("button", { class: "btn ghost small", type: "button", onclick: () => { st.week = mondayOf(today()); paint(); } }, "This week")),
      h("div", { class: "tablewrap", role: "region", "aria-label": "Week timetable", tabindex: "0" }, h("table", { class: "grid" }, h("caption", { class: "sr" }, `Timetable for the week of ${fmtDate(st.week, true)}`), h("thead", {}, h("tr", {}, h("th", { scope: "col" }, h("span", { class: "sr" }, "Period")), ...dates.map((dt) => h("th", { scope: "col", class: dt === today() ? "is-today" : "" }, shortDay(dt))))),
        h("tbody", {}, ...Array.from({ length: periods }, (_, p) => h("tr", {}, h("th", { scope: "row" }, `P${p + 1}`), ...dates.map((dt) => cell(dt, p))))))),
      tray.length ? h("section", { class: "card noprint", "aria-labelledby": "tray-h" }, h("h2", { id: "tray-h" }, "Not yet scheduled"), h("p", { class: "muted small" }, "Drag a lesson onto the grid, or use the plus button in any cell to choose a lesson with the keyboard."), h("ul", { class: "plain tray" }, ...tray.map((l) => h("li", { class: "trayitem", draggable: "true", ondragstart: (e) => { e.dataTransfer.setData("text/plain", "lesson:" + l.id); e.dataTransfer.effectAllowed = "copy"; } }, h("a", { href: `#/lesson/${l.id}` }, l.title), h("span", { class: "muted small" }, ` ${SUBJECT_LABEL[l.subject]}`))))) : null];
  }
  function termView() {
    const weeks = termWeeks(st.week, 12);
    return [h("p", { class: "muted" }, "Twelve weeks from the week you are viewing. Select a week to open it."), h("div", { class: "tablewrap", role: "region", "aria-label": "Term overview", tabindex: "0" }, h("table", { class: "termtable" }, h("caption", { class: "sr" }, "Term overview"), h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Week beginning"), h("th", { scope: "col" }, "Lessons"), h("th", { scope: "col" }, "What is planned"))),
      h("tbody", {}, ...weeks.map((w) => { const sl = d.slots.filter((s) => s.date >= w && s.date < addDays(w, 7)).sort((a, b) => a.date.localeCompare(b.date) || a.period - b.period); return h("tr", {}, h("th", { scope: "row" }, h("button", { class: "linkbtn", type: "button", onclick: () => { st.week = w; st.mode = "week"; paint(); ctx.say(`Week of ${fmtDate(w, true)}.`); } }, fmtDate(w))), h("td", {}, sl.length), h("td", {}, sl.length ? h("ul", { class: "plain pills" }, ...sl.map((s) => h("li", { class: "pill" }, `${new Date(s.date + "T12:00:00").toLocaleDateString("en-GB", { weekday: "short" })} P${s.period + 1} ${className(s.classId) ?? ""}${lessonName(s.lessonId) ? ": " + lessonName(s.lessonId) : ""}`))) : h("span", { class: "muted" }, "Nothing yet"))); }))))];
  }
  function classes() {
    const name = h("input", { id: "cl-name", maxlength: 60, "aria-describedby": "cl-name-h" }); const sub = select(SUBJECTS, "maths"); sub.id = "cl-sub"; const yr = select(YEARS, "Y9"); yr.id = "cl-yr"; const per = select(PERIODS.map((n) => [String(n), `${n} periods a day`]), String(periods)); per.id = "cl-per";
    per.addEventListener("change", () => { d.prefs.periods = Number(per.value); commit(`${per.value} periods a day.`); });
    const err = h("p", { class: "err", role: "alert" });
    return h("details", { class: "card noprint", open: d.classes.length === 0 }, h("summary", {}, h("h2", { class: "inl" }, `Classes (${d.classes.length})`)),
      h("p", { class: "muted small" }, "Name classes the way you speak about them, for example “9B maths”. Please do not put pupil names here."),
      d.classes.length ? h("ul", { class: "plain rows" }, ...d.classes.map((c) => h("li", { class: "row" }, h("span", { class: "grow" }, h("strong", {}, c.name), h("span", { class: "muted small" }, ` ${SUBJECT_LABEL[c.subject]} · ${YEAR_LABEL[c.year]}`)), h("button", { class: "btn ghost small", type: "button", "aria-label": `Delete class ${c.name}`, onclick: () => { if (confirm(`Delete the class "${c.name}"? Lessons stay, but they will no longer be linked to it.`)) { d.classes = d.classes.filter((x) => x !== c); for (const l of d.lessons) if (l.classId === c.id) l.classId = ""; d.slots = d.slots.map((s) => (s.classId === c.id ? { ...s, classId: "" } : s)); commit("Class deleted."); } } }, icon("trash"))))) : null,
      h("form", { class: "qform", novalidate: true, onsubmit: (e) => { e.preventDefault(); const n = name.value.trim(); if (!n) { err.textContent = "Give the class a name, for example 9B maths."; name.setAttribute("aria-invalid", "true"); name.focus(); return; } d.classes.push({ id: makeId(), name: n.slice(0, 60), subject: sub.value, year: yr.value }); commit(`Class ${n} added.`); } },
        h("div", { class: "grid3" }, h("div", { class: "field" }, h("label", { for: "cl-name" }, "Class name"), h("p", { class: "hint", id: "cl-name-h" }, "For example 9B maths or Year 4 Kingfishers."), name, err), h("div", { class: "field" }, h("label", { for: "cl-sub" }, "Subject"), sub), h("div", { class: "field" }, h("label", { for: "cl-yr" }, "Year group"), yr)),
        h("button", { class: "btn", type: "submit" }, icon("plus"), "Add class")), h("div", { class: "field" }, h("label", { for: "cl-per" }, "Periods in the day"), per));
  }
  function paint() { put(body, st.mode === "week" ? weekView() : termView()); }
  const modeSeg = segmented([["week", "Week"], ["term", "Term overview"]], st.mode, (k) => { st.mode = k; paint(); }, "View");
  put(root, h("p", { class: "eyebrow" }, "Planner"), title("Your ", pencil("week")), h("p", { class: "lede" }, "Place lessons on a timetable by dragging, or with the buttons on each card. Classes keep your plans and reflections together."), classes(), modeSeg, live, body, h("p", { class: "muted small noprint" }, h("button", { class: "linkbtn", type: "button", onclick: () => window.print() }, "Print this view")));
  paint(); return root;
}
