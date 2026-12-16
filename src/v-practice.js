// Practice generator views: the builder with a live preview, printable worksheet / answer sheet / word search, and a projectable
// one-question-at-a-time version. Sheets are reproduced from their seed, so only the options are ever saved.
import { ctx } from "./ctx.js";
import { h, icon, put, title, pencil, field, notice, download, slug, copyText, segmented, plural, val } from "./ui.js";
import { makeSheet, makeWordSearch, TOPICS, LEVELS, MIXES, sheetToText, answersToText, paramsToToken, tokenToParams, parseWords } from "./practice.js";
import { page, lines, nameLine } from "./v-print.js";
import { notFound } from "./v-lesson.js";
import { makeId, today } from "./util.js";

let draft = null;
const fresh = () => ({ topic: "number", level: "core", mix: "balanced", count: 10, seed: Math.floor(Math.random() * 2 ** 30) + 1, words: "" });
const KIND = { fluency: "Fluency", reasoning: "Reasoning", problem: "Problem solving" };
const sheetOf = (p) => makeSheet(p);

export function viewPractice(token) {
  const fromTok = token ? tokenToParams(token) : null; if (token && !fromTok) return notFound("practice sheet");
  const p = (draft = fromTok ?? draft ?? fresh()); const root = h("div", { class: "view practice" }); const msg = h("div", { role: "status", class: "flashmsg" }); const preview = h("div", { class: "pvwrap" });
  const say = (t) => { put(msg, notice("soft", t)); ctx.say(t); };
  const form = h("form", { class: "qform", novalidate: true, onsubmit: (e) => e.preventDefault() });
  function collect() { p.topic = val(form, "pr-topic") || p.topic; p.level = val(form, "pr-level") || p.level; p.mix = val(form, "pr-mix") || p.mix; p.count = Math.min(30, Math.max(1, Math.round(Number(val(form, "pr-count"))) || 10)); const w = form.querySelector("#pr-words"); if (w) p.words = w.value.slice(0, 1500); }
  function paintForm() {
    put(form, h("div", { class: "grid2" }, field({ id: "pr-topic", label: "Topic", type: "select", options: Object.entries(TOPICS), value: p.topic, onchange: () => { collect(); paintForm(); paintPreview(); } }),
      field({ id: "pr-level", label: "Difficulty", type: "select", options: Object.entries(LEVELS), value: p.level, onchange: () => { collect(); paintPreview(); } }),
      p.topic === "spelling" ? null : field({ id: "pr-mix", label: "Mix", type: "select", options: Object.entries(MIXES), value: p.mix, onchange: () => { collect(); paintPreview(); } }),
      field({ id: "pr-count", label: "Number of questions", type: "number", min: 1, max: 30, value: p.count, hint: "1 to 30", onchange: () => { collect(); paintPreview(); } })),
    p.topic === "spelling" ? field({ id: "pr-words", label: "Your word list", type: "textarea", rows: 6, value: p.words, hint: "One word per line, or separated by commas. Add a meaning after a colon (“volcano: a mountain that erupts”) or a sentence after a bar (“volcano | The volcano erupted.”).", oninput: () => { collect(); paintPreview(); } }) : null,
      h("div", { class: "actions" }, h("button", { class: "btn amber", type: "button", onclick: () => { collect(); p.seed = Math.floor(Math.random() * 2 ** 30) + 1; paintPreview(); say("Made a new set of questions."); } }, icon("shuffle"), "New questions"), h("span", { class: "muted small" }, `Seed ${p.seed}: the same seed always gives the same sheet.`)));
  }
  function paintPreview() {
    collect(); const s = sheetOf(p); const tok = paramsToToken(p); const empty = !s.items.length;
    put(preview, h("div", { class: "actions noprint" }, h("a", { class: `btn${empty ? " disabled" : ""}`, href: `#/print/sheet/${tok}`, "aria-disabled": empty ? "true" : false }, icon("print"), "Print worksheet"), h("a", { class: "btn ghost", href: `#/print/answers/${tok}` }, "Answer sheet"), h("a", { class: "btn ghost", href: `#/practice/show/${tok}` }, "Project it"),
      p.topic === "spelling" ? h("a", { class: "btn ghost", href: `#/print/wordsearch/${tok}` }, "Word search") : null,
      h("button", { class: "btn ghost", type: "button", onclick: async () => say((await copyText(sheetToText(s))) ? "Questions copied as plain text." : "Copying was blocked by this browser.") }, icon("copy"), "Copy as text"),
      h("button", { class: "btn ghost", type: "button", onclick: () => { ctx.data.sheets = [{ id: makeId(), title: `${s.title} (${LEVELS[p.level]})`, ...p, created: today() }, ...ctx.data.sheets].slice(0, 200); ctx.commit(ctx.data); say("Saved. Only the settings are stored, and the same questions come back from the seed."); paintSaved(); } }, icon("archive"), "Save these settings")),
      empty ? notice("soft", "Add a few words above and the sheet appears here.") : h("div", { class: "card sheetprev" }, h("h2", {}, s.title, " ", h("span", { class: "vlabel" }, LEVELS[p.level])),
        s.example ? h("div", { class: "box" }, h("h3", {}, "Worked example"), h("p", {}, s.example.q), h("ol", { class: "small" }, ...s.example.steps.map((x) => h("li", {}, x))), h("p", {}, h("strong", {}, "Answer: "), s.example.answer)) : null,
        h("ol", { class: "plain qlist" }, ...s.items.map((it) => h("li", { class: "qitem" }, h("span", { class: "qn" }, `${it.n}.`), h("span", { class: "grow" }, it.q, " ", p.topic === "spelling" ? null : h("span", { class: "tagk" }, KIND[it.kind])), h("span", { class: "ans" }, h("span", { class: "sr" }, "Answer: "), it.answer))))),
      h("p", { class: "muted small" }, "Answers are calculated by the app from the numbers in each question, not guessed, but please still glance at a sheet before you hand it out."));
  }
  const saved = h("section", { class: "card", "aria-labelledby": "pr-sv" });
  function paintSaved() {
    const list = ctx.data.sheets; saved.hidden = !list.length; put(saved, h("h2", { id: "pr-sv" }, "Saved settings"), h("ul", { class: "plain rows" }, ...list.slice(0, 12).map((s) => h("li", { class: "row" }, h("a", { class: "grow", href: `#/practice/${paramsToToken(s)}` }, s.title, h("span", { class: "muted small" }, ` · ${s.created}`)),
      h("button", { class: "btn ghost small", type: "button", "aria-label": `Delete saved settings ${s.title}`, onclick: () => { ctx.data.sheets = ctx.data.sheets.filter((x) => x.id !== s.id); ctx.commit(ctx.data); paintSaved(); ctx.say("Deleted."); } }, icon("trash"))))));
  }
  put(root, h("p", { class: "eyebrow" }, "Practice"), title("Questions that are ", pencil("always right")), h("p", { class: "lede" }, "Randomised practice sheets with a worked example and an answer key. Every answer is calculated from the numbers in the question, so a sheet is never wrong; the same seed always gives the same sheet."), msg, h("section", { class: "card", "aria-labelledby": "pr-set" }, h("h2", { id: "pr-set" }, "Build a sheet"), form), preview, saved);
  paintForm(); paintPreview(); paintSaved(); return root;
}

const head = (s, p) => h("header", { class: "sheethead" }, h("h2", {}, s.title, " ", h("span", { class: "vlabel" }, LEVELS[p.level])), nameLine());
export function printSheet(token) {
  const p = tokenToParams(token); if (!p) return notFound("practice sheet"); const s = sheetOf(p);
  return page(`Worksheet: ${s.title}`, "#/practice", () => sheetToText(s), `${slug(s.title)}-worksheet.txt`, head(s, p),
    s.example ? h("div", { class: "box" }, h("h3", {}, "Worked example"), h("p", {}, s.example.q), h("ol", { class: "small" }, ...s.example.steps.map((x) => h("li", {}, x))), h("p", {}, h("strong", {}, "Answer: "), s.example.answer)) : null,
    h("ol", { class: "wsq" }, ...s.items.map((it) => h("li", {}, it.q, ...lines(p.topic === "spelling" ? 1 : it.kind === "fluency" ? 1 : 3)))), h("p", { class: "small pfoot" }, "Questions made by Scaffold from a seed. Teacher to check before use."));
}
export function printAnswers(token) {
  const p = tokenToParams(token); if (!p) return notFound("practice sheet"); const s = sheetOf(p);
  return page(`Answer sheet: ${s.title}`, "#/practice", () => answersToText(s), `${slug(s.title)}-answers.txt`, h("header", { class: "sheethead" }, h("h2", {}, s.title, " ", h("span", { class: "vlabel" }, "answers"))),
    h("ol", { class: "ansl" }, ...s.items.map((it) => h("li", {}, h("strong", {}, it.answer), h("span", { class: "small block" }, it.kind === "reasoning" ? "" : it.steps.slice(0, 2).join(" "))))));
}
export function printWordSearch(token) {
  const p = tokenToParams(token); if (!p) return notFound("practice sheet"); const words = parseWords(p.words).map((w) => w.word); const ws = makeWordSearch(words, { level: p.level, seed: p.seed });
  const inKey = new Set(); for (const w of ws.words) for (let i = 0; i < w.word.length; i++) inKey.add(`${w.row + w.dr * i},${w.col + w.dc * i}`);
  const gridEl = (key) => h("table", { class: "wsgrid", role: "img", "aria-label": `Word search grid, ${ws.size} by ${ws.size}. Find the words listed beside it.` }, h("tbody", {}, ...ws.grid.map((row, y) => h("tr", {}, ...row.map((c, x) => h("td", { class: key && inKey.has(`${y},${x}`) ? "found" : "" }, c))))));
  return page("Word search", "#/practice", () => `Word search\n${ws.grid.map((r) => r.join(" ")).join("\n")}\n\nFind: ${ws.words.map((w) => w.word).join(", ")}`, "word-search.txt", h("header", { class: "sheethead" }, h("h2", {}, "Word search"), nameLine()),
    ws.unplaced.length ? notice("soft", `These words did not fit and were left out: ${ws.unplaced.join(", ")}.`) : null, h("div", { class: "wsbox" }, gridEl(false), h("div", {}, h("h3", {}, "Find these words"), h("ul", { class: "cols" }, ...ws.words.map((w) => h("li", {}, w.word))), h("p", { class: "small" }, { support: "Words run across or down.", core: "Words run across, down or diagonally down.", stretch: "Words can run in any direction, including backwards." }[p.level]))),
    h("div", { class: "pagebreak" }), h("h3", {}, "Answer key"), gridEl(true));
}

/** The projectable version: one question at a time, large, with the answer hidden until you reveal it. */
export function viewShow(token) {
  const p = tokenToParams(token); if (!p) return notFound("practice sheet"); const s = sheetOf(p); const all = [...(s.example ? [{ ...s.example, example: true }] : []), ...s.items]; if (!all.length) return notFound("practice sheet");
  let i = 0, shown = false, scale = 1; const root = h("div", { class: "present show", "data-pt": ctx.data.prefs.present.theme });
  const box = h("div", { class: "pres-slide" }); const bar = h("div", { class: "pres-bar", role: "toolbar", "aria-label": "Controls" });
  const btn = (l, f, x = {}) => h("button", { class: "pbtn", type: "button", onclick: f, ...x }, l);
  function paint(focus) {
    const it = all[i]; root.style.setProperty("--ps", String(scale)); root.classList.toggle("pres-dys", !!ctx.data.prefs.present.dys);
    put(box, h("p", { class: "pres-eyebrow" }, it.example ? "Worked example" : `Question ${it.n} of ${s.items.length}`), h("h1", { tabindex: "-1" }, it.q), shown ? h("div", { class: "pres-answer", role: "status" }, h("h2", {}, "Answer"), h("p", { class: "pres-lead" }, it.answer), it.steps?.length ? h("ol", { class: "pres-list" }, ...it.steps.map((x) => h("li", {}, x))) : null) : null);
    put(bar, h("a", { class: "pbtn", href: "#/practice" }, icon("left"), "Exit"), btn("Previous", () => go(i - 1), { disabled: i === 0 }), h("span", { class: "pres-count", role: "status" }, `${i + 1} of ${all.length}`), btn("Next", () => go(i + 1), { disabled: i === all.length - 1 }), btn(shown ? "Hide answer" : "Show answer", () => { shown = !shown; paint(); ctx.say(shown ? "Answer shown." : "Answer hidden."); }, { "aria-pressed": String(shown), "aria-keyshortcuts": "A" }),
      btn("Bigger", () => { scale = Math.min(1.8, scale + 0.25); paint(); }), btn("Smaller", () => { scale = Math.max(0.75, scale - 0.25); paint(); }), btn("Full screen", () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}); }, { "aria-keyshortcuts": "F" }));
    if (focus) box.querySelector("h1")?.focus({ preventScroll: true });
  }
  function go(n) { const to = Math.min(all.length - 1, Math.max(0, n)); if (to === i) return; i = to; shown = false; paint(true); ctx.say(`${all[i].example ? "Worked example" : `Question ${all[i].n}`}.`); }
  const onKey = (e) => { if (!root.isConnected) { document.removeEventListener("keydown", onKey); return; } if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input, select, textarea")) return; const k = e.key.toLowerCase();
    if (k === "arrowright" || k === "pagedown") { e.preventDefault(); go(i + 1); } else if (k === "arrowleft" || k === "pageup") { e.preventDefault(); go(i - 1); } else if (k === "a" || (k === " " && !e.target.closest?.("button, a"))) { e.preventDefault(); shown = !shown; paint(); } else if (k === "f") { e.preventDefault(); if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}); } else if (k === "escape") ctx.go("#/practice"); };
  document.addEventListener("keydown", onKey); root.append(bar, h("div", { class: "pres-main" }, box)); paint(false); return root;
}
