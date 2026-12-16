// The differentiator page: paste a text, get support, core and stretch versions with reading scores before and after,
// a diff of what changed and why, vocabulary to pre-teach, and scaffolded questions. Rule-based; the teacher must read everything.
import { ctx } from "./ctx.js";
import { h, icon, put, field, errorSummary, title, pencil, notice, download, slug, copyText, emphasise, segmented, plural, fmtDate } from "./ui.js";
import { differentiate, LIMITS } from "./differentiate.js";
import { versionToMarkdown } from "./export.js";
import { SUBJECTS } from "./subjects.js";
import { makeId, today } from "./util.js";
import { LIMITS as DATA_LIMITS } from "./core.js";

const SAMPLE = `The water cycle describes how water moves around our planet. The sun heats the surface of the oceans, and this causes a large amount of water to evaporate into the air as water vapour. As the vapour rises, it cools and condenses into tiny droplets, which means that clouds begin to form.

When the droplets in a cloud become sufficiently heavy, they fall to the ground as precipitation; this may be rain, snow, sleet or hail depending on the temperature. Some of this water flows over the land into rivers, and some soaks into the soil where plants can obtain it through their roots.

Eventually, almost all of the water returns to the sea, and the whole process begins again. Scientists consider the water cycle to be essential because every living thing requires water in order to survive.`;
const SAMPLE_Q = "1. Explain why clouds form.\n2. What is precipitation?\n3. Describe what happens to water that soaks into the soil.\n4. How far do you agree that the water cycle is essential for life?";
let result = null; let draft = { title: "", subject: "science", text: "", keep: "", questions: "" }; let shown = "support";

const statsRow = (label, s, base) => { const d = (k, good) => (base && base[k] !== s[k] ? h("span", { class: "delta" }, ` (${s[k] > base[k] ? "+" : "−"}${Math.abs(Math.round((s[k] - base[k]) * 10) / 10)})`) : null); return h("tr", {}, h("th", { scope: "row" }, label), h("td", {}, s.words), h("td", {}, s.sentences), h("td", {}, s.wordsPerSentence, d("wordsPerSentence")), h("td", {}, s.fk, d("fk")), h("td", {}, s.ease, h("span", { class: "small block" }, s.easeBand), d("ease")), h("td", {}, s.smog, d("smog"), s.smogReliable ? null : h("span", { class: "small block" }, "rough")), h("td", {}, s.readingAge)); };
function diffLine(it) {
  return h("li", { class: "dl" }, h("p", { class: "dl-o" }, h("span", { class: "tagl" }, "Original"), " ", ...it.diff.filter((d) => d.op !== "add").map((d) => [d.op === "del" ? h("del", {}, d.text) : d.text, " "])),
    h("p", { class: "dl-n" }, h("span", { class: "tagl" }, "Adapted"), " ", ...it.diff.filter((d) => d.op !== "del").map((d) => [d.op === "add" ? h("ins", {}, d.text) : d.text, " "])),
    h("ul", { class: "why small" }, ...it.notes.map((n) => h("li", {}, n.text))));
}

export function viewAdapt() {
  const root = h("div", { class: "view adapt" }); let errors = {}; const out = h("div", { "aria-live": "polite" });
  const count = h("span", { class: "muted small", id: "ad-count" });
  function run() {
    const q = (id) => root.querySelector("#" + CSS.escape(id))?.value ?? "";
    draft = { title: q("ad-title"), subject: q("ad-subject"), text: q("ad-text"), keep: q("ad-keep"), questions: q("ad-questions") };
    errors = {}; if (draft.text.trim().split(/\s+/).filter(Boolean).length < 8) errors["ad-text"] = "Paste a text of at least a couple of sentences.";
    if (Object.keys(errors).length) { paintForm(); document.getElementById("err-summary")?.focus(); return; }
    result = differentiate(draft.text, { subject: draft.subject, keep: draft.keep.split(",").map((x) => x.trim()).filter(Boolean), questions: draft.questions });
    paintForm(); paintResult(); ctx.say("Three versions are ready: support, core and stretch. Please read each one before using it.");
    root.querySelector("#ad-results")?.focus();
  }
  const formBox = h("div", {});
  function paintForm() {
    const ta = field({ id: "ad-text", label: "The text", type: "textarea", rows: 10, value: draft.text, required: true, maxlength: LIMITS.text, hint: `Paste a reading passage (up to ${LIMITS.text.toLocaleString("en-GB")} characters). It stays on this device.`, oninput: (e) => { count.textContent = `${e.target.value.length.toLocaleString("en-GB")} / ${LIMITS.text.toLocaleString("en-GB")} characters`; } }, errors);
    put(formBox, errorSummary(errors, root), h("form", { class: "qform", novalidate: true, onsubmit: (e) => { e.preventDefault(); run(); } },
      h("div", { class: "grid2" }, field({ id: "ad-title", label: "Name for this text (optional)", value: draft.title, maxlength: 120 }, errors), field({ id: "ad-subject", label: "Subject", type: "select", options: SUBJECTS, value: draft.subject, hint: "Used to protect subject words from being simplified and to find words to pre-teach." }, errors)),
      ta, count,
      h("div", { class: "grid2" }, field({ id: "ad-keep", label: "Key words to keep as they are (optional)", value: draft.keep, hint: "Separate with commas. These are never swapped for simpler words and are listed to pre-teach.", maxlength: 300 }, errors), field({ id: "ad-questions", label: "Questions about the text (optional, one per line)", type: "textarea", rows: 4, value: draft.questions, hint: "Scaffold adds hints, sentence starters and challenge." }, errors)),
      h("div", { class: "actions" }, h("button", { class: "btn amber", type: "submit" }, icon("spark"), "Create three versions"), h("button", { class: "btn ghost", type: "button", onclick: () => { draft = { title: "The water cycle (sample)", subject: "science", text: SAMPLE, keep: "precipitation", questions: SAMPLE_Q }; result = null; put(out); paintForm(); ctx.say("Sample text loaded."); } }, "Use a sample text"), h("button", { class: "btn ghost", type: "button", onclick: () => { draft = { title: "", subject: draft.subject, text: "", keep: "", questions: "" }; result = null; put(out); paintForm(); } }, "Clear"))));
    count.textContent = `${draft.text.length.toLocaleString("en-GB")} / ${LIMITS.text.toLocaleString("en-GB")} characters`;
  }
  function save() {
    const name = (draft.title.trim() || draft.text.trim().split(/\s+/).slice(0, 6).join(" ")).slice(0, 120);
    const rec = { id: makeId(), title: name, subject: draft.subject, text: draft.text.slice(0, 12000), questions: draft.questions.slice(0, 3000), keep: draft.keep.slice(0, 300), created: today() };
    ctx.data.texts = [rec, ...ctx.data.texts].slice(0, DATA_LIMITS.texts); ctx.commit(ctx.data); return rec;
  }
  function paintResult() {
    const r = result; if (!r) return put(out);
    const v = r.versions[shown]; const base = r.original.stats; const name = draft.title.trim() || "Text";
    put(out, h("section", { id: "ad-results", tabindex: "-1", "aria-labelledby": "ar-h" }, h("h2", { id: "ar-h" }, "Your three versions"),
      h("div", { class: "notice soft" }, h("p", {}, h("strong", {}, "Please read every version before it goes to a pupil. ")), h("ul", {}, ...r.warnings.map((w) => h("li", {}, w)))),
      h("div", { class: "tablewrap", tabindex: "0", role: "region", "aria-label": "Reading scores" }, h("table", { class: "scores" }, h("caption", {}, "Reading scores before and after (differences from the original in brackets)"), h("thead", {}, h("tr", {}, ...["Version", "Words", "Sentences", "Words per sentence", "Flesch-Kincaid grade", "Reading ease", "SMOG grade", "Approx. reading age"].map((t) => h("th", { scope: "col" }, t)))),
        h("tbody", {}, statsRow("Original", base), statsRow("Support", r.versions.support.stats, base), statsRow("Core", r.versions.core.stats, base), statsRow("Stretch", r.versions.stretch.stats, base)))),
      h("p", { class: "muted small" }, "Flesch-Kincaid and SMOG are US-style grade estimates and “reading age” is grade plus five: a rough guide only. Higher reading ease means easier."),
      segmented([["support", "Support"], ["core", "Core"], ["stretch", "Stretch"]], shown, (k) => { shown = k; paintVersion(); }, "Version"), h("div", { id: "ad-version" })));
    paintVersion();
  }
  function paintVersion() {
    const r = result; const v = r.versions[shown]; const name = draft.title.trim() || "Text"; const host = out.querySelector("#ad-version"); const changed = v.items.filter((i) => i.notes.length);
    const md = () => versionToMarkdown(name, v, r.original.stats);
    put(host, h("div", { class: "card vpanel" }, h("h3", {}, `${v.label} version`), h("p", { class: "muted" }, v.summary),
      v.pre.length ? h("div", { class: "box" }, h("h4", {}, "Words to pre-teach"), h("table", { class: "pretable" }, h("caption", { class: "sr" }, "Words to pre-teach"), h("thead", {}, h("tr", {}, ...["Word", "Meaning", "In the text"].map((t) => h("th", { scope: "col" }, t)))), h("tbody", {}, ...v.pre.map((p) => h("tr", {}, h("td", {}, h("strong", {}, p.word)), h("td", {}, p.def || h("span", { class: "muted" }, "Add your own meaning")), h("td", { class: "small" }, p.context))))), h("p", { class: "muted small" }, "Meanings come from a small built-in subject glossary. Words without one need your definition.")) : null,
      h("div", { class: "vtext" }, ...v.text.split("\n\n").map((p) => h("p", {}, ...emphasise(p, v.pre.map((x) => x.word))))),
      v.questions.length ? [h("h4", {}, "Questions"), h("ol", { class: "qs" }, ...v.questions.map((q) => h("li", {}, h("span", {}, q.text), q.notes.map((n) => h("span", { class: "small block muted" }, n)), q.hint ? h("span", { class: "small block" }, q.hint) : null, q.starters.length ? h("span", { class: "small block" }, h("em", {}, "Start with: "), q.starters.join("  /  ")) : null, q.bank.length ? h("span", { class: "small block" }, h("em", {}, "Word bank: "), q.bank.join(", ")) : null, q.challenge ? h("span", { class: "small block" }, q.challenge) : null)))] : null,
      v.extras.wordBank?.length ? h("p", {}, h("strong", {}, "Word bank: "), v.extras.wordBank.join(", ")) : null,
      v.extras.challenge?.length ? [h("h4", {}, "Challenge questions"), h("ol", {}, ...v.extras.challenge.map((c) => h("li", {}, c)))] : null,
      v.extras.upgrades?.length ? [h("h4", {}, "Word upgrades you could try"), h("p", { class: "muted small" }, "Suggestions only. None of these has been applied to the text."), h("ul", { class: "chips plain" }, ...v.extras.upgrades.map((u) => h("li", { class: "tag" }, `${u.from} → ${u.to}`)))] : null,
      h("div", { class: "actions wrap noprint" }, h("button", { class: "btn ghost", type: "button", onclick: async () => ctx.say((await copyText(v.text)) ? "Text copied." : "Copying was blocked by this browser.") }, icon("copy"), "Copy the text"), h("button", { class: "btn ghost", type: "button", onclick: () => { download(`${slug(name)}-${shown}.md`, md(), "text/markdown"); ctx.say("Markdown file downloaded."); } }, icon("download"), "Download .md"),
        h("button", { class: "btn", type: "button", onclick: () => { const rec = save(); ctx.go(`#/print/adapt/${rec.id}`); } }, icon("print"), "Save all three and print"), h("button", { class: "btn ghost", type: "button", onclick: () => { save(); ctx.say("Saved to your texts."); paintSaved(); } }, "Save")),
      shown !== "stretch" || changed.length ? [h("h4", {}, "What changed, and why"), changed.length ? h("p", { class: "muted small" }, `${plural(changed.length, "sentence")} changed. Removed words are struck through; added words are underlined.`) : null, changed.length ? h("ol", { class: "dlist" }, ...changed.map(diffLine)) : h("p", { class: "muted" }, shown === "stretch" ? "The stretch version keeps your text as written." : "No sentences needed changing in this version.")] : h("p", { class: "muted" }, "The stretch version keeps your text exactly as written. The challenge is in the questions and vocabulary.")));
  }
  const saved = h("section", { class: "card", "aria-labelledby": "st-h" });
  function paintSaved() {
    put(saved, h("h2", { id: "st-h" }, "Saved texts"), ctx.data.texts.length ? h("ul", { class: "plain rows" }, ...ctx.data.texts.map((t) => h("li", { class: "row" }, h("span", { class: "grow" }, h("strong", {}, t.title), h("span", { class: "muted small" }, ` ${fmtDate(t.created)}`)),
      h("button", { class: "btn ghost small", type: "button", "aria-label": `Open ${t.title}`, onclick: () => { draft = { title: t.title, subject: t.subject, text: t.text, keep: t.keep, questions: t.questions }; result = null; put(out); paintForm(); ctx.say("Text loaded. Press create to rebuild the versions."); root.querySelector("#ad-text")?.focus(); } }, "Open"), h("a", { class: "btn ghost small", href: `#/print/adapt/${t.id}`, "aria-label": `Print ${t.title}` }, "Print"),
      h("button", { class: "btn ghost small", type: "button", "aria-label": `Delete ${t.title}`, onclick: () => { ctx.data.texts = ctx.data.texts.filter((x) => x !== t); ctx.commit(ctx.data); paintSaved(); ctx.say("Deleted."); } }, icon("trash"))))) : h("p", { class: "muted" }, "Texts you save appear here so you can rebuild their versions later."));
  }
  put(root, h("p", { class: "eyebrow" }, "Differentiate"), title("Three versions of ", pencil("one text")), h("p", { class: "lede" }, "Paste a passage and Scaffold builds support, core and stretch versions using readability formulas, sentence splitting at safe points, plain-word swaps and scaffolded questions."),
    notice("soft", h("strong", {}, "How this works. "), "Scaffold applies rules: it counts syllables and sentences, splits long sentences at safe joins, swaps a built-in list of complex words, and adds hints and starters. It does not understand your text and is not a generative AI. Nothing leaves your device."), formBox, out, saved);
  paintForm(); paintSaved(); if (result) paintResult(); return root;
}
