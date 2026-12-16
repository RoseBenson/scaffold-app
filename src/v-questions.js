// Questions: the question bank builder (by Bloom level), exit tickets, and the retrieval starter generator, which draws
// spaced "do now" questions from lessons the teacher has saved.
import { ctx } from "./ctx.js";
import { h, icon, put, field, select, errorSummary, title, pencil, notice, plural, chip, segmented, copyText, fmtDate } from "./ui.js";
import { generateQuestions, exitTicket, buildStarter, ageWords, BUCKETS } from "./questions.js";
import { vocabFor } from "./planner.js";
import { BLOOM, bloomLabel } from "./lang.js";
import { SUBJECTS, SUBJECT_LABEL } from "./subjects.js";
import { makeId, today } from "./util.js";
import { setText } from "./export.js";

const tabs = (cur) => h("nav", { class: "subnav", "aria-label": "Question tools" }, ...[["#/questions", "Question bank", "bank"], ["#/questions/exit", "Exit tickets", "exit"], ["#/questions/starter", "Retrieval starters", "starter"]].map(([href, label, k]) => h("a", { href, "aria-current": cur === k ? "page" : false }, label)));
const head = (cur, t, em, lede) => [h("p", { class: "eyebrow" }, "Questions"), title(t, pencil(em)), h("p", { class: "lede" }, lede), tabs(cur)];
const memo = { bank: { topic: "", subject: "science", levels: BLOOM.map((b) => b.id), count: 6, res: [] }, exit: { topic: "", objective: "", subject: "science", from: "", res: null }, starter: { subject: "", classId: "", n: 5, seed: 1, res: null } };

function saveSet(kind, titleText, items) {
  const s = { id: makeId(), title: titleText.trim().slice(0, 140) || (kind === "exit" ? "Exit ticket" : "Question set"), kind, items: items.map((i) => ({ level: i.level, q: i.q })), created: today() };
  ctx.data.sets = [s, ...ctx.data.sets].slice(0, 400); ctx.commit(ctx.data); return s;
}
function questionRows(items, { editable = true, onChange }) {
  return h("ol", { class: "qlist" }, ...items.map((it, i) => h("li", { class: "qrow" }, h("span", { class: `lvl lv-${it.level}` }, bloomLabel(it.level)), editable ? h("textarea", { "aria-label": `Question ${i + 1}`, rows: 2, class: "grow", value: it.q, oninput: (e) => { it.q = e.target.value; onChange?.(); } }) : h("span", { class: "grow" }, it.q),
    it.look ? h("span", { class: "small muted block" }, it.look) : null)));
}

export function viewBank() {
  const m = memo.bank; const root = h("div", { class: "view" }); const out = h("div", {}); let errors = {};
  const levelChips = h("fieldset", { class: "chipset" }, h("legend", {}, "Bloom levels"), h("div", { class: "chips" }, ...BLOOM.map((b) => chip(m.levels.includes(b.id), "levels", b.id, b.label))));
  function generate() {
    m.topic = root.querySelector("#qb-topic").value; m.subject = root.querySelector("#qb-subject").value; m.count = Math.max(1, Math.min(20, Number(root.querySelector("#qb-count").value) || 6)); m.levels = [...root.querySelectorAll('input[name="levels"]:checked')].map((x) => x.value);
    errors = {}; if (!m.topic.trim()) errors["qb-topic"] = "Add a topic so the questions are about something."; if (!m.levels.length) errors["qb-topic"] = errors["qb-topic"] ?? "Choose at least one Bloom level.";
    if (Object.keys(errors).length) { paint(); document.getElementById("err-summary")?.focus(); return; }
    const terms = vocabFor(m.topic, "", m.subject).map((x) => x.word); m.seed = (m.seed ?? 0) + 1 + Math.floor(Math.random() * 1000);
    m.res = generateQuestions({ topic: m.topic.trim(), terms, subject: m.subject, levels: m.levels, count: m.count, seed: m.seed }); paint(); ctx.say(`${plural(m.res.length, "question")} drafted.`);
  }
  function paint() {
    put(out, errorSummary(errors, root), h("form", { class: "qform card", novalidate: true, onsubmit: (e) => { e.preventDefault(); generate(); } }, h("div", { class: "grid3" }, field({ id: "qb-topic", label: "Topic", value: m.topic, required: true, maxlength: 140 }, errors), field({ id: "qb-subject", label: "Subject", type: "select", options: SUBJECTS, value: m.subject }), field({ id: "qb-count", label: "How many", type: "number", min: 1, max: 20, value: m.count })), levelChips, h("button", { class: "btn amber", type: "submit" }, icon("spark"), m.res.length ? "Draft a different set" : "Draft questions")),
      m.res.length ? h("section", { class: "card", "aria-labelledby": "qr-h" }, h("h2", { id: "qr-h" }, "Drafted questions"), h("p", { class: "muted small" }, "Built from question stems for each level, filled with your topic and key words. Edit anything, then save the ones you want."), questionRows(m.res, {}),
        h("div", { class: "actions wrap" }, h("button", { class: "btn", type: "button", onclick: () => { const add = m.res.filter((x) => x.q.trim()).map((x) => ({ id: makeId(), subject: m.subject, topic: m.topic.trim(), level: x.level, q: x.q.trim(), tags: [], created: today() })); ctx.data.bank = [...add, ...ctx.data.bank].slice(0, 3000); ctx.commit(ctx.data); ctx.say(`${plural(add.length, "question")} saved to your bank.`); paintBank(); } }, "Save all to my bank"),
          h("button", { class: "btn ghost", type: "button", onclick: () => { const s = saveSet("quiz", `${m.topic.trim()}: questions`, m.res); ctx.go(`#/print/set/${s.id}`); } }, icon("print"), "Make a printable set"),
          h("button", { class: "btn ghost", type: "button", onclick: async () => ctx.say((await copyText(m.res.map((q, i) => `${i + 1}. ${q.q}`).join("\n"))) ? "Copied." : "Copy was blocked.") }, icon("copy"), "Copy"))) : null, bankBox);
    paintBank();
  }
  const bankBox = h("section", { class: "card", "aria-labelledby": "bk-h" }); const f = { level: "", q: "" }; const bankList = h("div", {}); const bankHead = h("h2", { id: "bk-h" });
  function paintBank() {
    const list = ctx.data.bank.filter((b) => (!f.level || b.level === f.level) && (!f.q || `${b.q} ${b.topic}`.toLowerCase().includes(f.q.toLowerCase())));
    bankHead.textContent = `My question bank (${ctx.data.bank.length})`;
    put(bankList, list.length ? [h("ul", { class: "plain rows" }, ...list.slice(0, 60).map((b) => h("li", { class: "row" }, h("span", { class: `lvl lv-${b.level}` }, bloomLabel(b.level)), h("span", { class: "grow" }, b.q, h("span", { class: "muted small block" }, `${SUBJECT_LABEL[b.subject]} \u00b7 ${b.topic}`)), h("button", { class: "btn ghost small", type: "button", "aria-label": `Remove question: ${b.q.slice(0, 40)}`, onclick: () => { ctx.data.bank = ctx.data.bank.filter((x) => x !== b); ctx.commit(ctx.data); paintBank(); ctx.say("Removed."); } }, icon("trash"))))),
      h("button", { class: "btn ghost", type: "button", onclick: () => { const s = saveSet("quiz", "Question bank selection", list.slice(0, 12)); ctx.go(`#/print/set/${s.id}`); } }, icon("print"), "Print the first 12 shown")] : h("p", { class: "muted" }, ctx.data.bank.length ? "No questions match." : "Questions you save appear here."));
  }
  put(bankBox, bankHead, h("div", { class: "grid2" }, field({ id: "bk-q", label: "Search the bank", type: "search", value: f.q, oninput: (e) => { f.q = e.target.value; paintBank(); } }), field({ id: "bk-l", label: "Level", type: "select", options: [["", "All levels"], ...BLOOM.map((b) => [b.id, b.label])], value: f.level, onchange: (e) => { f.level = e.target.value; paintBank(); } })), bankList);
  put(root, head("bank", "A bank of ", "questions", "Draft questions at every level of Bloom's taxonomy from question stems, edit them, and keep the best."), out); paint(); return root;
}

export function viewExit() {
  const m = memo.exit; const root = h("div", { class: "view" }); const out = h("div", {}); let errors = {};
  const lessons = ctx.data.lessons.filter((l) => !l.archived);
  function build(fromLesson) {
    if (fromLesson) { const l = lessons.find((x) => x.id === fromLesson); if (l) { m.res = l.exit.map((e) => ({ ...e })); m.topic = l.topic; m.objective = l.objective; m.subject = l.subject; m.title = l.title; paint(); return; } }
    m.topic = root.querySelector("#ex-topic").value; m.objective = root.querySelector("#ex-obj").value; m.subject = root.querySelector("#ex-subject").value; errors = {};
    if (!m.topic.trim()) { errors["ex-topic"] = "Add the topic the ticket is about."; paint(); document.getElementById("err-summary")?.focus(); return; }
    const terms = vocabFor(m.topic, m.objective, m.subject).map((x) => x.word); m.seed = (m.seed ?? 0) + 1 + Math.floor(Math.random() * 1000); m.title = m.topic.trim();
    m.res = exitTicket({ topic: m.topic.trim(), terms, subject: m.subject, objective: m.objective, seed: m.seed }); paint(); ctx.say("Exit ticket drafted.");
  }
  function paint() {
    const sel = select([["", "Or take one from a saved lesson…"], ...lessons.map((l) => [l.id, l.title])], ""); sel.id = "ex-from"; sel.addEventListener("change", () => { if (sel.value) build(sel.value); });
    put(out, errorSummary(errors, root), h("form", { class: "qform card", novalidate: true, onsubmit: (e) => { e.preventDefault(); build(); } }, h("div", { class: "grid2" }, field({ id: "ex-topic", label: "Topic", value: m.topic, required: true, maxlength: 140 }, errors), field({ id: "ex-subject", label: "Subject", type: "select", options: SUBJECTS, value: m.subject })), field({ id: "ex-obj", label: "Learning objective (optional)", value: m.objective, hint: "Used to word the confidence question.", maxlength: 300 }), h("div", { class: "actions" }, h("button", { class: "btn amber", type: "submit" }, icon("spark"), m.res ? "Draft another" : "Draft an exit ticket"), lessons.length ? h("div", { class: "field inl" }, h("label", { class: "sr", for: "ex-from" }, "Take an exit ticket from a saved lesson"), sel) : null)),
      m.res ? h("section", { class: "card", "aria-labelledby": "et-h" }, h("h2", { id: "et-h" }, "Your exit ticket"), h("p", { class: "muted small" }, "Short, low-stakes and quick to mark: one question to recall, one to apply, and a confidence check. Edit the wording as you like."), questionRows(m.res.filter((x) => x.level !== "confidence"), {}), h("p", { class: "muted" }, m.res.find((x) => x.level === "confidence")?.q),
        h("div", { class: "actions wrap" }, h("button", { class: "btn", type: "button", onclick: () => { const s = saveSet("exit", `Exit ticket: ${m.title ?? m.topic}`, m.res); ctx.go(`#/print/set/${s.id}`); } }, icon("print"), "Save and print (3 to a page)"), h("button", { class: "btn ghost", type: "button", onclick: async () => ctx.say((await copyText(m.res.map((q, i) => `${i + 1}. ${q.q}`).join("\n"))) ? "Copied." : "Copy was blocked.") }, icon("copy"), "Copy"))) : null,
      ctx.data.sets.filter((s) => s.kind === "exit").length ? h("section", { class: "card", "aria-labelledby": "sv-h" }, h("h2", { id: "sv-h" }, "Saved exit tickets"), h("ul", { class: "plain rows" }, ...ctx.data.sets.filter((s) => s.kind === "exit").slice(0, 10).map((s) => h("li", { class: "row" }, h("span", { class: "grow" }, s.title, h("span", { class: "muted small" }, ` ${fmtDate(s.created)}`)), h("a", { class: "btn ghost small", href: `#/print/set/${s.id}`, "aria-label": `Print ${s.title}` }, "Print"), h("button", { class: "btn ghost small", type: "button", "aria-label": `Delete ${s.title}`, onclick: () => { ctx.data.sets = ctx.data.sets.filter((x) => x !== s); ctx.commit(ctx.data); paint(); } }, icon("trash")))))) : null);
  }
  put(root, head("exit", "Exit tickets: a quick ", "check", "Find out what stuck in the last few minutes. Print three to a page, or project the questions."), out); paint(); return root;
}

export function viewStarter() {
  const m = memo.starter; const root = h("div", { class: "view" }); const out = h("div", {});
  const lessons = ctx.data.lessons.filter((l) => !l.archived);
  function generate(reroll) {
    if (!reroll) { m.subject = root.querySelector("#st-subject")?.value ?? ""; m.classId = root.querySelector("#st-class")?.value ?? ""; m.n = Math.max(2, Math.min(8, Number(root.querySelector("#st-n")?.value) || 5)); }
    m.seed = (m.seed ?? 1) + 1 + Math.floor(Math.random() * 1000); m.res = buildStarter(ctx.data.lessons, { today: today(), subject: m.subject, classId: m.classId, n: m.n, seed: m.seed }); paint(); ctx.say(m.res.items.length ? `${plural(m.res.items.length, "question")} drawn from your saved lessons.` : "No saved lessons to draw from yet.");
  }
  function paint() {
    put(out, lessons.length ? h("form", { class: "qform card", novalidate: true, onsubmit: (e) => { e.preventDefault(); generate(false); } }, h("div", { class: "grid3" }, field({ id: "st-subject", label: "Subject", type: "select", options: [["", "Any subject"], ...SUBJECTS], value: m.subject }), field({ id: "st-class", label: "Class", type: "select", options: [["", "Any class"], ...ctx.data.classes.map((c) => [c.id, c.name])], value: m.classId }), field({ id: "st-n", label: "Questions", type: "number", min: 2, max: 8, value: m.n })), h("button", { class: "btn amber", type: "submit" }, icon("clock"), m.res ? "Draw again" : "Build a retrieval starter"))
      : h("div", { class: "card empty" }, h("h2", {}, "Nothing to draw from yet"), h("p", {}, "Retrieval practice works best when it revisits earlier lessons. Save and teach a few lessons and Scaffold will turn their objectives and checking questions into spaced ‘do now’ questions."), h("a", { class: "btn amber", href: "#/plan" }, icon("pencil"), "Plan a lesson")),
      m.res?.items.length ? h("section", { class: "card", "aria-labelledby": "sr-h" }, h("h2", { id: "sr-h" }, "Your ‘do now’"), h("p", { class: "muted small" }, "Questions are spaced: one from a recent lesson, one from the past fortnight, one from this half-term, one from longer ago. Lessons you have not revisited lately are more likely to be chosen."),
        h("ol", { class: "qlist" }, ...m.res.items.map((x, i) => h("li", { class: "qrow" }, h("span", { class: "lvl" }, x.label), h("textarea", { class: "grow", rows: 2, "aria-label": `Question ${i + 1}`, value: x.q, oninput: (e) => { x.q = e.target.value; } }), h("span", { class: "small muted block" }, `${x.title} (${ageWords(x.age)})`)))), m.res.note ? h("p", { class: "muted small" }, m.res.note) : null,
        h("div", { class: "actions wrap" }, h("button", { class: "btn", type: "button", onclick: () => { for (const x of m.res.items) { const l = ctx.data.lessons.find((q) => q.id === x.lessonId); if (l) l.retrieved = { n: (l.retrieved?.n ?? 0) + 1, last: today() }; } ctx.commit(ctx.data); ctx.say("Marked as used. These lessons will be less likely next time."); } }, icon("check"), "I used this"), h("button", { class: "btn ghost", type: "button", onclick: () => generate(true) }, icon("shuffle"), "Try different ones"),
          h("button", { class: "btn ghost", type: "button", onclick: () => { const s = saveSet("starter", "Retrieval starter", m.res.items.map((x) => ({ level: "remember", q: x.q }))); ctx.go(`#/print/set/${s.id}`); } }, icon("print"), "Print"), h("button", { class: "btn ghost", type: "button", onclick: async () => ctx.say((await copyText(m.res.items.map((q, i) => `${i + 1}. ${q.q}`).join("\n"))) ? "Copied." : "Copy was blocked.") }, icon("copy"), "Copy"))) : m.res ? notice("soft", m.res.note || "Nothing matched those choices.") : null);
  }
  put(root, head("starter", "Retrieval ", "starters", "Spaced ‘do now’ questions drawn from the lessons you have saved: a real reason to keep your plans."), out); paint(); return root;
}
