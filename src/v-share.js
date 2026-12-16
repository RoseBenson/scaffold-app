// Share and connect: lesson packs (link or file), a quiz for Rally, a rubric draft for Feedforward, and importing a pack.
// All of it is files and links made on this device. Nothing is uploaded and Scaffold makes no network requests.
import { ctx } from "./ctx.js";
import { h, icon, put, title, pencil, notice, download, slug, copyText, plural } from "./ui.js";
import { notFound } from "./v-lesson.js";
import { makePack, toPayload, packUrl, unpackLink, unpackFile, importPack, toRallyQuiz, rallyText, rallyPayload, rallyLink, questionsOf, toRubric, feedforwardBackup, RALLY_URL, MAX_FILE } from "./share.js";
import { today } from "./util.js";
import { rallyImportCard } from "./v-rallyin.js";

const copyBtn = (label, get, say) => h("button", { class: "btn ghost", type: "button", onclick: async () => say((await copyText(get())) ? `${label} copied.` : "Copying was blocked by this browser. Select the text and copy it yourself.") }, icon("copy"), `Copy ${label.toLowerCase()}`);

export function viewShare(id) {
  const l = ctx.data.lessons.find((x) => x.id === id); if (!l) return notFound("lesson");
  const root = h("div", { class: "view share" }); const msg = h("div", { role: "status", class: "flashmsg" }); const say = (t, k = "soft") => { put(msg, notice(k, t)); ctx.say(t); };
  const sec = (hid, heading, ...kids) => h("section", { class: "card sec", "aria-labelledby": hid }, h("h2", { id: hid }, heading), ...kids);

  // ---- lesson pack
  const picks = { texts: new Set(), sets: new Set() }; const linkBox = h("div", { class: "linkout" });
  const packSec = () => {
    const mk = () => makePack(ctx.data, l.id, { textIds: [...picks.texts], setIds: [...picks.sets] });
    const pick = (kind, id, label) => h("label", { class: "chk" }, h("input", { type: "checkbox", onchange: (e) => (e.target.checked ? picks[kind].add(id) : picks[kind].delete(id)) }), h("span", {}, label));
    return sec("sh-pack", "Lesson pack", h("p", { class: "muted" }, "Share this lesson with a colleague as a link or a file. The pack holds the plan only: no class, dates, reflections, notes or curriculum links."),
      ctx.data.texts.length ? h("fieldset", { class: "chipset" }, h("legend", {}, "Include adapted texts (optional, up to 3)"), ...ctx.data.texts.map((t) => pick("texts", t.id, t.title))) : null,
      ctx.data.sets.length ? h("fieldset", { class: "chipset" }, h("legend", {}, "Include question sets (optional, up to 5)"), ...ctx.data.sets.map((s) => pick("sets", s.id, s.title))) : null,
      h("div", { class: "actions" }, h("button", { class: "btn amber", type: "button", onclick: async () => { const pay = await toPayload(mk()); const url = packUrl(location.href, pay); const ta = h("textarea", { id: "sh-link", readonly: true, rows: 4, "aria-label": "Lesson pack link", value: url }); put(linkBox, ta, h("p", { class: "muted small" }, `${url.length.toLocaleString("en-GB")} characters. ${pay[0] === "c" ? "Compressed." : "Not compressed: this browser cannot compress."} Anyone who opens it needs this app, on any device; the link holds the lesson itself, not a place online.`), copyBtn("Link", () => url, say)); say("Link made. It lives in this page only; nothing was uploaded."); } }, icon("spark"), "Make a link"),
        h("button", { class: "btn ghost", type: "button", onclick: () => { download(`${slug(l.title)}.scaffold-pack.json`, JSON.stringify(mk()), "application/json"); say("Lesson pack downloaded."); } }, icon("download"), "Download as a file")), linkBox);
  };

  // ---- Rally
  const answers = {}; let useVocab = true; const rallyOut = h("div", { class: "linkout" });
  const rallySec = () => {
    const qs = questionsOf(l);
    return sec("sh-rally", "Send to Rally", h("p", { class: "muted" }, "Rally is the sibling quiz app. Vocabulary with meanings becomes multiple-choice and matching questions automatically. A checking or exit question needs an accepted answer before it can be a quiz question, so type one (separate alternatives with a bar) or leave it out. Scaffold never guesses an answer."),
      h("label", { class: "chk" }, h("input", { type: "checkbox", checked: true, onchange: (e) => (useVocab = e.target.checked) }), h("span", {}, `Include vocabulary questions (${l.vocab.filter((v) => v.def).length} words with meanings)`)),
      qs.length ? h("ul", { class: "plain rallyq" }, ...qs.map((x, i) => h("li", {}, h("label", { for: `ra-${i}` }, h("span", { class: "muted small" }, `${x.group}: `), x.q), h("input", { id: `ra-${i}`, "aria-label": `Accepted answer for: ${x.q}`, placeholder: "Accepted answer (optional)", maxlength: 120, oninput: (e) => (answers[x.key] = e.target.value) })))) : null,
      h("div", { class: "actions" }, h("button", { class: "btn amber", type: "button", onclick: async () => { const quiz = toRallyQuiz(l, { answers, vocab: useVocab, seed: l.seed }); if (!quiz.questions.length) { say("Nothing to send yet: add accepted answers above, or add key words with meanings to the lesson.", "bad"); return; }
          const pay = await rallyPayload(quiz); const url = rallyLink(pay); const text = rallyText(quiz); put(rallyOut, h("p", {}, h("strong", {}, plural(quiz.questions.length, "question")), " ready for Rally."), h("textarea", { id: "ra-link", readonly: true, rows: 3, "aria-label": "Rally link", value: url }), h("div", { class: "actions" }, copyBtn("Rally link", () => url, say), h("a", { class: "btn ghost", href: url, target: "_blank", rel: "noopener noreferrer" }, "Open in Rally"), h("button", { class: "btn ghost", type: "button", onclick: () => { download(`${slug(l.title)}-rally.txt`, text, "text/plain"); say("Quiz file downloaded. In Rally, choose Import and select it."); } }, icon("download"), "Download as a Rally file")), h("p", { class: "muted small" }, `The link holds the quiz itself. Rally lives at ${RALLY_URL} and opens it there; Scaffold does not contact it.`)); say(`Made a Rally quiz with ${plural(quiz.questions.length, "question")}.`); } }, icon("spark"), "Make the quiz")), rallyOut);
  };

  // ---- Feedforward
  const rub = toRubric(l);
  const ffSec = () => sec("sh-ff", "Send to Feedforward", h("p", { class: "muted" }, "A draft marking rubric made from this lesson's success criteria, with four levels of plain-wording descriptors for you to edit. In Feedforward, restore the file from Settings: it adds the rubric and removes nothing."),
    h("div", { class: "heatwrap", tabindex: "0", role: "region", "aria-label": "Rubric draft, scrolls sideways on small screens" }, h("table", { class: "ptable ffprev" }, h("caption", { class: "sr" }, "Rubric draft"), h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Criterion"), ...rub.levels.map((x) => h("th", { scope: "col" }, x)))), h("tbody", {}, ...rub.criteria.map((c) => h("tr", {}, h("th", { scope: "row" }, c.name), ...c.desc.map((d) => h("td", { class: "small" }, d))))))),
    h("div", { class: "actions" }, h("button", { class: "btn amber", type: "button", onclick: () => { download(`${slug(l.title)}-rubric.feedforward.json`, feedforwardBackup(rub), "application/json"); say("Rubric file downloaded."); } }, icon("download"), "Download for Feedforward")),
    h("p", { class: "muted small" }, "The descriptors are generic templates built from your wording. They are a starting point, not a mark scheme."));

  put(root, h("p", { class: "eyebrow" }, "Share and connect"), title("Take it ", pencil("further")), h("p", { class: "lede" }, l.title), msg, h("div", { class: "actions noprint" }, h("a", { class: "btn ghost", href: `#/lesson/${l.id}` }, icon("left"), "Back to the lesson")),
    notice("soft", h("p", {}, h("strong", {}, "Files and links only. "), "Everything on this page is made on your device and handed to you as text or a file. Scaffold sends nothing anywhere. Remove anything you would not want a colleague to see before you share it.")), packSec(), rallySec(), ffSec());
  return root;
}

/** Importing a lesson pack: from a link in the address, a pasted link, or a file. */
export function viewImport(payload, rally = null) {
  const root = h("div", { class: "view" }); const msg = h("div", { role: "status", class: "flashmsg" }); const prev = h("div", {});
  function show(r) {
    if (!r.ok) { put(prev, notice("bad", r.error)); ctx.say(r.error); return; }
    const l = r.lesson; put(prev, h("section", { class: "card", "aria-labelledby": "im-h" }, h("h2", { id: "im-h" }, "Ready to add"), h("p", {}, h("strong", {}, l.title), ` · ${l.duration} minutes · ${plural(l.phases.length, "phase")}`), h("p", { class: "muted" }, l.objective),
      h("p", { class: "small" }, `Also holds ${plural(r.texts.length, "adapted text")} and ${plural(r.sets.length, "question set")}. It will be added as a new lesson tagged “shared”; nothing you already have is changed. Read it through before you teach it.`),
      h("button", { class: "btn amber", type: "button", onclick: () => { const out = importPack(ctx.data, r); if (!out.ok) { put(prev, notice("bad", out.error)); return; } ctx.commit(out.data); ctx.flash = "Lesson added to your library."; ctx.go(`#/lesson/${out.id}`); } }, icon("plus"), "Add to my lessons")));
    ctx.say(`Found “${l.title}”.`);
  }
  const link = h("textarea", { id: "im-link", rows: 3, "aria-describedby": "im-link-h" }); const file = h("input", { id: "im-file", type: "file", accept: ".json,application/json", "aria-describedby": "im-file-h", onchange: async (e) => { const f = e.target.files[0]; if (!f) return; if (f.size > MAX_FILE) { show({ ok: false, error: "That file is too large to be a lesson pack." }); return; } show(unpackFile(await f.text())); } });
  put(root, h("p", { class: "eyebrow" }, "Import"), title("Open a shared ", pencil("lesson")), h("p", { class: "lede" }, "Add a lesson pack that someone sent you, as a link or a file, or bring in a quiz from Rally further down this page. Everything is checked and size-limited before anything is added."), msg,
    h("section", { class: "card", "aria-labelledby": "im-a" }, h("h2", { id: "im-a" }, "From a link"), h("div", { class: "field" }, h("label", { for: "im-link" }, "Paste the link"), h("p", { class: "hint", id: "im-link-h" }, "The part after #/import/ is the lesson."), link), h("button", { class: "btn", type: "button", onclick: async () => { const m = /#\/import\/([^/?\s]+)/.exec(link.value) ?? /^\s*([cp][A-Za-z0-9_-]+)\s*$/.exec(link.value); show(m ? await unpackLink(m[1]) : { ok: false, error: "That does not look like a Scaffold lesson link." }); } }, "Check the link")),
    h("section", { class: "card", "aria-labelledby": "im-b" }, h("h2", { id: "im-b" }, "From a file"), h("div", { class: "field" }, h("label", { for: "im-file" }, "Choose a lesson pack file"), h("p", { class: "hint", id: "im-file-h" }, "A .scaffold-pack.json file. Read on this device only."), file)), prev);
  root.append(rallyImportCard(rally));
  if (payload) unpackLink(payload).then(show);
  return root;
}
