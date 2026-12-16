// Import a quiz that Rally made (a link or a file) as question sets with an answer key. Read on this device only; nothing is uploaded.
import { ctx } from "./ctx.js";
import { h, icon, put, notice, plural, fmtDate } from "./ui.js";
import { importRallyLink, importRallyFile, setsFromQuiz, addSets, RALLY_MAX_FILE, SKIPPED_LABEL, SET_SIZE } from "./rallyin.js";

const KINDS = [["quiz", "Question set"], ["exit", "Exit ticket"], ["starter", "Retrieval starter"]];

export function rallyImportCard(auto = null) {
  const box = h("div", {}); const prev = h("div", {}); const saved = h("div", {}); const msg = h("div", { role: "status", class: "flashmsg" });
  let kind = "quiz";

  function note(q) {
    const sk = Object.entries(q.skipped).map(([t, n]) => `${plural(n, "question")} of the ${SKIPPED_LABEL[t] ?? t} kind`).join(" and ");
    return [sk ? `${sk} could not come across, because it needs the picture.` : "", q.unusable ? `${plural(q.unusable, "question")} had no usable answer and was left out.` : "", q.left > 0 ? `${plural(q.left, "question")} beyond the first ${SET_SIZE * 4} were left out.` : ""].filter(Boolean).join(" ");
  }
  function showQuiz(q) {
    const parts = Math.ceil(q.items.length / SET_SIZE);
    const kinds = h("fieldset", { class: "chipset" }, h("legend", {}, "Add it as"), ...KINDS.map(([k, label]) => h("label", { class: "chip" }, h("input", { type: "radio", name: "rl-kind", value: k, checked: k === kind, onchange: () => { kind = k; } }), " ", label)));
    put(prev, h("section", { class: "card", "aria-labelledby": "rl-ph" }, h("h2", { id: "rl-ph" }, "Ready to add"), h("p", {}, h("strong", {}, q.title), ` · ${plural(q.items.length, "question")}${parts > 1 ? ` · will be saved in ${parts} parts` : ""}`),
      note(q) ? h("p", { class: "muted small" }, note(q)) : null,
      h("ol", { class: "small" }, ...q.items.slice(0, 3).map((i) => h("li", {}, i.q, h("span", { class: "muted block" }, `Answer: ${i.a}`)))), q.items.length > 3 ? h("p", { class: "muted small" }, `…and ${q.items.length - 3} more.`) : null,
      kinds, h("p", { class: "small" }, "The answers come from the person who wrote the quiz. Read them through before you use them with pupils."),
      h("button", { class: "btn amber", type: "button", onclick: () => {
        const out = addSets(ctx.data, setsFromQuiz(q, kind)); if (!out.ok) { put(prev, notice("bad", out.error)); ctx.say(out.error); return; }
        ctx.commit(out.data); put(prev); put(msg, notice("soft", `Added ${plural(parts, "question set")} from “${q.title}”.`)); ctx.say("Question sets added."); paintSaved();
      } }, icon("plus"), "Add to my question sets")));
    ctx.say(`Found “${q.title}”.`);
  }
  function showMany(res) {
    if (!res.ok) { put(prev, notice("bad", res.error)); ctx.say(res.error); return; }
    if (res.quizzes) {
      if (res.quizzes.length === 1) return showQuiz(res.quizzes[0]);
      put(prev, h("section", { class: "card", "aria-labelledby": "rl-mh" }, h("h2", { id: "rl-mh" }, `This file holds ${res.quizzes.length} quizzes`), h("p", { class: "muted small" }, "Choose one to look at."),
        h("ul", { class: "plain rows" }, ...res.quizzes.map((q) => h("li", { class: "row" }, h("span", { class: "grow" }, q.title, h("span", { class: "muted small" }, ` ${plural(q.items.length, "question")}`)), h("button", { class: "btn ghost small", type: "button", "aria-label": `Look at ${q.title}`, onclick: () => showQuiz(q) }, "Look"))))));
      return;
    }
    showQuiz(res);
  }
  function paintSaved() {
    const list = ctx.data.sets.filter((s) => s.from === "rally");
    put(saved, list.length ? h("section", { class: "card", "aria-labelledby": "rl-sh" }, h("h2", { id: "rl-sh" }, "Question sets from Rally"),
      h("ul", { class: "plain rows" }, ...list.slice(0, 20).map((s) => h("li", { class: "row" }, h("span", { class: "grow" }, s.title, h("span", { class: "muted small" }, ` ${plural(s.items.length, "question")} · ${fmtDate(s.created)}`)),
        h("a", { class: "btn ghost small", href: `#/print/set/${s.id}`, "aria-label": `Print the questions: ${s.title}` }, "Questions"), h("a", { class: "btn ghost small", href: `#/print/setkey/${s.id}`, "aria-label": `Print the answer key: ${s.title}` }, "Answer key"),
        h("button", { class: "btn ghost small", type: "button", "aria-label": `Delete ${s.title}`, onclick: () => { ctx.data.sets = ctx.data.sets.filter((x) => x !== s); ctx.commit(ctx.data); put(msg); paintSaved(); ctx.say("Question set deleted."); } }, icon("trash")))))) : null);
  }

  const link = h("textarea", { id: "rl-link", rows: 3, "aria-describedby": "rl-link-h" });
  const file = h("input", { id: "rl-file", type: "file", accept: ".json,application/json", "aria-describedby": "rl-file-h", onchange: async (e) => {
    const f = e.target.files?.[0]; if (!f) return; if (f.size > RALLY_MAX_FILE) { showMany({ ok: false, error: "That file is too large to be a Rally quiz." }); return; }
    showMany(importRallyFile(await f.text())); e.target.value = "";
  } });
  put(box, h("section", { class: "card", "aria-labelledby": "rl-a" }, h("h2", { id: "rl-a" }, "A quiz from Rally"),
    h("p", { class: "muted" }, "Bring in a quiz you or a colleague built in Rally. Each question becomes a printable question with its answer in a separate answer key. Pictures cannot come across."),
    h("div", { class: "field" }, h("label", { for: "rl-link" }, "Paste a Rally link"), h("p", { class: "hint", id: "rl-link-h" }, "It contains #/s/ followed by letters and numbers."), link),
    h("div", { class: "actions" }, h("button", { class: "btn", type: "button", onclick: async () => showMany(await importRallyLink(link.value)) }, "Read the Rally link")),
    h("div", { class: "field" }, h("label", { for: "rl-file" }, "Or choose a Rally file"), h("p", { class: "hint", id: "rl-file-h" }, "A quiz file or a Rally backup (.json). Read on this device only."), file)), msg, prev, saved);
  paintSaved();
  // arrived from Rally's "Send to Scaffold": read the quiz that came in the link, as if it had been pasted
  if (auto && /^[A-Za-z0-9_-]{4,24000}$/.test(auto)) { link.value = "#/s/" + auto; importRallyLink(link.value).then(showMany); }
  return box;
}
