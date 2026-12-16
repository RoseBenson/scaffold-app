// Print views: lesson plan (one page), student worksheet, vocabulary mat, exit tickets, adapted texts and question sets.
// The same markup is the on-screen preview; the print stylesheet hides the app around it.
import { ctx } from "./ctx.js";
import { h, icon, put, title, pencil, download, slug, copyText, emphasise } from "./ui.js";
import { notFound } from "./v-lesson.js";
import { PHASE_TYPES, PATTERN_BY_ID } from "./patterns.js";
import { SUBJECT_LABEL, YEAR_LABEL } from "./subjects.js";
import { lessonToText } from "./planner.js";
import { worksheetText, vocabText, exitText, setText, setKeyText, versionToMarkdown, starterQuestions, taskText } from "./export.js";
import { differentiate } from "./differentiate.js";
import { bloomLabel } from "./lang.js";
import { printOptions, applyPrint } from "./v-printopts.js";
import { buildSlides, slidesToText } from "./present.js";
import { coverage, STATUS_LABEL, STATUS_MARK, coverageCsv } from "./curriculum.js";
import { keyOf } from "./classes.js";
import { today } from "./util.js";

export const lines = (n = 1) => Array.from({ length: n }, () => h("div", { class: "wline" }));
const bar = (l) => { const b = h("div", { class: "pbar", "aria-hidden": "true" }); for (const p of l.phases) { const s = h("span", { class: `t-${p.type}` }, `${p.mins}`); s.style.flexGrow = p.mins; b.append(s); } return b; };
export function page(heading, sub, text, filename, ...kids) {
  const status = h("span", { class: "muted", role: "status" }); const sheet = h("article", { class: "sheet", role: "region", "aria-label": "Page preview", tabindex: "0" }, ...kids); applyPrint(sheet);
  return h("div", { class: "view printview" }, h("div", { class: "toolbar noprint" }, h("a", { class: "btn ghost", href: typeof sub === "string" && sub.startsWith("#") ? sub : "#/lessons" }, icon("left"), "Back"), h("button", { class: "btn", type: "button", onclick: () => window.print() }, icon("print"), "Print"),
    h("button", { class: "btn ghost", type: "button", onclick: async () => { status.textContent = (await copyText(text())) ? "Copied as plain text." : "Copying was blocked. Use Download."; ctx.say(status.textContent); } }, icon("copy"), "Copy as text"),
    h("button", { class: "btn ghost", type: "button", onclick: () => { download(filename, text(), "text/plain"); ctx.say("Text file downloaded."); } }, icon("download"), "Download text"), status),
    h("h1", { class: "sr", tabindex: "-1" }, heading), printOptions(sheet), sheet);
}
export const nameLine = () => h("p", { class: "nameline" }, "Name (initials only): ", h("span", { class: "blank" }), "   Date: ", h("span", { class: "blank short" }));

function planSheet(l) {
  const pat = PATTERN_BY_ID[l.patternId];
  return page(`Lesson plan: ${l.title}`, "", () => lessonToText(l), `${slug(l.title)}-plan.txt`,
    h("header", { class: "sheethead" }, h("h2", {}, l.title), h("p", { class: "meta" }, `${SUBJECT_LABEL[l.subject]} · ${YEAR_LABEL[l.year]} · ${l.duration} minutes${pat ? " · " + pat.name : ""}`)),
    h("div", { class: "psplit" }, h("div", {}, h("h3", {}, "Learning objective"), h("p", {}, l.objective), h("h3", {}, "Success criteria"), h("ul", {}, ...l.successCriteria.map((s) => h("li", {}, s)))), h("div", {}, h("h3", {}, "Key vocabulary"), h("p", {}, l.vocab.map((v) => v.word).join(", ")), h("h3", {}, "Resources"), h("ul", {}, ...l.checklist.slice(0, 8).map((c) => h("li", {}, "☐ " + c.text))))),
    bar(l), h("table", { class: "ptable" }, h("caption", { class: "sr" }, "Lesson phases"), h("thead", {}, h("tr", {}, ...["Min", "Phase", "Teacher", "Pupils"].map((t) => h("th", { scope: "col" }, t)))),
      h("tbody", {}, ...l.phases.map((p) => h("tr", {}, h("td", {}, p.mins), h("td", {}, h("strong", {}, p.title), h("span", { class: "small block" }, PHASE_TYPES[p.type]?.label)), h("td", { class: "pre" }, p.teacher), h("td", {}, p.pupil, p.access?.length ? h("span", { class: "small block" }, "Access: " + p.access.join(" ")) : null))))),
    h("div", { class: "psplit" }, h("div", {}, h("h3", {}, "Checking for understanding"), h("ol", {}, ...l.cfu.map((c) => h("li", {}, c.q, h("span", { class: "small" }, ` (${bloomLabel(c.level)})`)))), h("h3", {}, "Likely misconceptions"), h("ul", {}, ...l.misconceptions.map((m) => h("li", {}, m)))), h("div", {}, h("h3", {}, "Adaptations"), h("ul", {}, ...l.adaptations.map((a) => h("li", {}, h("strong", {}, a.label + ": "), a.items[0] ?? ""))), h("h3", {}, "Assessment"), h("ul", {}, ...l.assessment.map((a) => h("li", {}, a))), l.homework ? h("p", {}, h("strong", {}, "Homework: "), l.homework) : null)),
    h("p", { class: "small pfoot" }, "Drafted with Scaffold's built-in teaching patterns. Teacher to check before use."));
}
function worksheetSheet(l) {
  return page(`Worksheet: ${l.title}`, "", () => worksheetText(l), `${slug(l.title)}-worksheet.txt`,
    h("header", { class: "sheethead" }, h("h2", {}, l.title), h("p", { class: "meta" }, `${SUBJECT_LABEL[l.subject]} · ${YEAR_LABEL[l.year]}`), nameLine()),
    h("div", { class: "box" }, h("h3", {}, "Today I am learning to…"), h("p", {}, l.objective), h("ul", { class: "tick" }, ...l.successCriteria.map((s) => h("li", {}, "☐ " + s)))),
    h("h3", {}, "Do now"), h("ol", {}, ...starterQuestions(l).map((q) => h("li", {}, q, ...lines(2)))),
    h("h3", {}, "Task"), h("p", {}, taskText(l)), ...lines(4),
    h("h3", {}, "Check your understanding"), h("ol", {}, ...l.cfu.slice(0, 4).map((c) => h("li", {}, c.q, ...lines(2)))),
    h("div", { class: "box" }, h("h3", {}, "Key words"), h("ul", { class: "cols" }, ...l.vocab.map((v) => h("li", {}, h("strong", {}, v.word), v.def ? ": " + v.def : "")))),
    h("p", {}, "How confident am I?  ○ 1 not yet   ○ 2   ○ 3   ○ 4 very confident"));
}
function vocabSheet(l) {
  return page(`Vocabulary mat: ${l.title}`, "", () => vocabText(l), `${slug(l.title)}-vocabulary.txt`, h("header", { class: "sheethead" }, h("h2", {}, "Vocabulary mat: ", l.title), h("p", { class: "meta" }, `${SUBJECT_LABEL[l.subject]} · ${YEAR_LABEL[l.year]}`)),
    h("div", { class: "vgrid" }, ...l.vocab.map((v) => h("div", { class: "vcard" }, h("h3", {}, v.word), h("p", {}, v.def || "Meaning: ______________________"), h("div", { class: "drawbox" }, h("span", { class: "small" }, "Draw it")), h("p", { class: "small" }, "My sentence:"), ...lines(2)))));
}
const ticket = (l, items) => h("div", { class: "ticket" }, h("p", { class: "tkh" }, h("strong", {}, "Exit ticket"), ` · ${l.title}`), h("p", { class: "nameline" }, "Initials: ", h("span", { class: "blank short" })), h("ol", {}, ...items.map((e) => h("li", {}, e.q, e.level === "confidence" ? h("span", { class: "scale" }, " ○ 1  ○ 2  ○ 3  ○ 4") : [...lines(1)]))));
function exitSheet(l) { return page(`Exit tickets: ${l.title}`, "", () => exitText(l), `${slug(l.title)}-exit-ticket.txt`, h("p", { class: "small noprint" }, "Prints three tickets to a page. Cut along the dashed lines."), h("div", { class: "tickets" }, ticket(l, l.exit), ticket(l, l.exit), ticket(l, l.exit))); }
function setKeySheet(s) {
  return page(`Answer key: ${s.title}`, `#/print/set/${s.id}`, () => setKeyText(s), `${slug(s.title)}-answer-key.txt`, h("header", { class: "sheethead" }, h("h2", {}, s.title, " ", h("span", { class: "vlabel" }, "answer key"))),
    h("ol", {}, ...s.items.map((i) => h("li", {}, i.a ?? "No answer recorded."))), h("p", { class: "small pfoot" }, s.from === "rally" ? "Imported from a Rally quiz. Check every answer before you use it." : "Check every answer before you use it."));
}
function setSheet(s) {
  const fake = { title: s.title }; const isExit = s.kind === "exit";
  return page(s.title, "", () => setText(s), `${slug(s.title)}.txt`, isExit ? h("div", { class: "tickets" }, ticket(fake, s.items), ticket(fake, s.items), ticket(fake, s.items)) : [h("header", { class: "sheethead" }, h("h2", {}, s.title), nameLine()), h("ol", {}, ...s.items.map((i) => h("li", {}, i.q, h("span", { class: "small" }, i.level && i.level !== "confidence" ? ` (${bloomLabel(i.level)})` : ""), ...lines(2))))]);
}
function adaptSheet(t) {
  const res = differentiate(t.text, { subject: t.subject, keep: t.keep.split(",").map((x) => x.trim()).filter(Boolean), questions: t.questions });
  return page(`Adapted text: ${t.title}`, "", () => ["support", "core", "stretch"].map((k) => versionToMarkdown(t.title, res.versions[k], res.original.stats)).join("\n\n---\n\n"), `${slug(t.title)}-adapted.md`,
    ...["support", "core", "stretch"].map((k) => { const v = res.versions[k]; return h("section", { class: "version" }, h("header", { class: "sheethead" }, h("h2", {}, t.title, " ", h("span", { class: "vlabel" }, v.label)), nameLine()),
      v.pre.length ? h("div", { class: "box" }, h("h3", {}, "Words to know"), h("ul", { class: "cols" }, ...v.pre.map((p) => h("li", {}, h("strong", {}, p.word), p.def ? ": " + p.def : "")))) : null,
      ...v.text.split("\n\n").map((p) => h("p", { class: "para" }, ...emphasise(p, v.pre.map((x) => x.word)))),
      v.questions.length ? [h("h3", {}, "Questions"), h("ol", {}, ...v.questions.map((q) => h("li", {}, q.text, q.hint ? h("span", { class: "small block" }, q.hint) : null, q.starters.length ? h("span", { class: "small block" }, "Start with: " + q.starters.join("  /  ")) : null, q.bank.length ? h("span", { class: "small block" }, "Word bank: " + q.bank.join(", ")) : null, q.challenge ? h("span", { class: "small block" }, q.challenge) : null, ...lines(q.starters.length ? 3 : 2))))] : null,
      v.extras.challenge?.length ? [h("h3", {}, "Challenge"), h("ol", {}, ...v.extras.challenge.map((c) => h("li", {}, c, ...lines(2))))] : null);
    }));
}
function slidesSheet(l) {
  const slides = buildSlides(l);
  return page(`Slide handout: ${l.title}`, "", () => slidesToText(slides), `${slug(l.title)}-slides.txt`, h("header", { class: "sheethead" }, h("h2", {}, l.title, " ", h("span", { class: "vlabel" }, "slide handout")), nameLine()),
    h("div", { class: "hgrid" }, ...slides.map((sl, n) => h("section", { class: "hslide", "aria-label": `Slide ${n + 1}` }, h("p", { class: "small hnum" }, `Slide ${n + 1}${sl.mins ? ` · ${sl.mins} min` : ""} · ${sl.label}`), h("h3", {}, sl.title), ...sl.lines.map((x) => h("p", {}, x)), sl.tasks.length ? h("ul", {}, ...sl.tasks.map((x) => h("li", {}, x))) : null, sl.vocab.length ? h("p", { class: "small" }, h("strong", {}, "Key words: "), sl.vocab.map((v) => v.word).join(", ")) : null, sl.questions.length ? h("ol", {}, ...sl.questions.map((x) => h("li", {}, x))) : null, h("p", { class: "small" }, "Notes:"), ...lines(2)))));
}
function seatingSheet(cid) {
  const c = ctx.data.classes.find((x) => x.id === cid); if (!c) return notFound("class"); const tag = (id) => c.pupils.find((p) => p.id === id)?.tag ?? "";
  return page(`Seating plan: ${c.name}`, `#/classes/${cid}`, () => Array.from({ length: c.room.rows }, (_, y) => Array.from({ length: c.room.cols }, (_, x) => tag(c.seats[keyOf(x, y)]) || (c.gaps.includes(keyOf(x, y)) ? "  " : "--")).join("\t")).join("\n"), `${slug(c.name)}-seating.txt`,
    h("header", { class: "sheethead" }, h("h2", {}, c.name, " ", h("span", { class: "vlabel" }, "seating plan"))), h("p", { class: "frontbar" }, "Front of the room"),
    h("table", { class: "seatprint" }, h("caption", { class: "sr" }, `Seating plan for ${c.name}, front of the room at the top`), h("tbody", {}, ...Array.from({ length: c.room.rows }, (_, y) => h("tr", {}, ...Array.from({ length: c.room.cols }, (_, x) => { const k = keyOf(x, y); const gap = c.gaps.includes(k); return h("td", { class: gap ? "gapc" : "" }, gap ? "" : tag(c.seats[k])); }))))),
    h("p", { class: "small pfoot" }, "Pupils are shown as initials or nicknames only."));
}
function groupsSheet(cid, gid) {
  const c = ctx.data.classes.find((x) => x.id === cid); const g = c?.groupings.find((x) => x.id === gid); if (!g) return notFound("grouping"); const tag = (id) => c.pupils.find((p) => p.id === id)?.tag ?? "";
  return page(`Group cards: ${g.name}`, `#/classes/${cid}`, () => g.groups.map((gr, i) => `Group ${i + 1}: ${gr.map(tag).join(", ")}`).join("\n"), `${slug(g.name)}-groups.txt`, h("header", { class: "sheethead" }, h("h2", {}, c.name, ": ", g.name)),
    h("div", { class: "gcards" }, ...g.groups.map((gr, i) => h("section", { class: "gcardp" }, h("h3", {}, `Group ${i + 1}`), h("ul", {}, ...gr.map((id) => h("li", {}, tag(id))))))), h("p", { class: "small pfoot" }, "Initials or nicknames only. Made by Scaffold from a seed."));
}
function coverageSheet(fid) {
  const cov = coverage(ctx.data, fid, today()); if (!cov) return notFound("framework"); const s = cov.summary;
  return page(`Coverage report: ${cov.framework.name}`, `#/curriculum/${fid}`, () => coverageCsv(cov), `${slug(cov.framework.name)}-coverage.csv`, h("header", { class: "sheethead" }, h("h2", {}, cov.framework.name, " ", h("span", { class: "vlabel" }, "coverage report")), h("p", { class: "meta" }, `Printed ${today()} · ${s.total} statements: ${s.covered + s.assessed} taught, ${s.planned} planned only, ${s.stale} not revisited lately, ${s.never} never planned`)),
    h("table", { class: "ptable covtable" }, h("caption", { class: "sr" }, "Coverage by statement"), h("thead", {}, h("tr", {}, ...["Code", "Statement", "Status", "T", "A", "R", "Planned", "Last taught"].map((t) => h("th", { scope: "col" }, t)))),
      h("tbody", {}, ...cov.rows.map((r) => h("tr", {}, h("td", {}, r.statement.code), h("td", {}, r.statement.text), h("td", {}, `${STATUS_MARK[r.status]} ${STATUS_LABEL[r.status]}`), h("td", {}, r.counts.taught), h("td", {}, r.counts.assessed), h("td", {}, r.counts.revisited), h("td", {}, r.counts.planned), h("td", {}, r.last))))), h("p", { class: "small pfoot" }, "T taught, A assessed, R revisited. Status words are given in text as well as symbols."));
}
export function viewPrint(kind, id, id2) {
  if (kind === "seating") return seatingSheet(id); if (kind === "groups") return groupsSheet(id, id2); if (kind === "coverage") return coverageSheet(id);
  if (kind === "adapt") { const t = ctx.data.texts.find((x) => x.id === id); return t ? adaptSheet(t) : notFound("text"); }
  if (kind === "setkey") { const s = ctx.data.sets.find((x) => x.id === id); return s ? setKeySheet(s) : notFound("question set"); }
  if (kind === "set") { const s = ctx.data.sets.find((x) => x.id === id); return s ? setSheet(s) : notFound("question set"); }
  const l = ctx.data.lessons.find((x) => x.id === id); if (!l) return notFound("lesson");
  return { plan: planSheet, worksheet: worksheetSheet, vocab: vocabSheet, exit: exitSheet, slides: slidesSheet }[kind]?.(l) ?? notFound("print view");
}
