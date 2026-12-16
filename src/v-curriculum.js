// Curriculum bank: your own frameworks (pasted or imported), a coverage map, and the link picker used in lessons and the wizard.
import { ctx } from "./ctx.js";
import { h, icon, put, title, pencil, field, notice, download, slug, select, segmented, plural, debounce, val } from "./ui.js";
import { parseStatements, newFramework, suggestStatements, coverage, coverageCsv, STATUS_LABEL, STATUS_MARK, toggleLink, linksFor, MODES } from "./curriculum.js";
import { notFound } from "./v-lesson.js";
import { SUBJECTS, SUBJECT_LABEL } from "./subjects.js";
import { today } from "./util.js";
import { L2 } from "./model2.js";

const MODE_LABEL = { taught: "Taught", assessed: "Assessed", revisited: "Revisited" };
const stmtText = (s) => (s.code ? `${s.code} ` : "") + s.text;

/**
 * A picker that links a lesson (or a lesson being planned) to statements. `get/set` read and write the links list; `ctxInfo` gives
 * the topic and objective used for suggestions. The same component is used on the lesson page and in the planning wizard.
 */
export function linkPicker({ get, set, info, idp = "lk" }) {
  const box = h("div", { class: "linkpick" }); let fid = get()[0]?.f ?? ctx.data.frameworks[0]?.id ?? ""; let q = "";
  function paint() {
    const fws = ctx.data.frameworks; const links = get();
    if (!fws.length) { put(box, h("p", { class: "muted" }, "No curriculum framework yet. Paste your own scheme-of-work objectives in "), h("a", { href: "#/curriculum" }, "Curriculum"), h("span", {}, ", then link lessons here.")); return; }
    const fw = fws.find((f) => f.id === fid) ?? fws[0]; fid = fw.id;
    const fsel = select(fws.map((f) => [f.id, f.name]), fid); fsel.id = idp + "-fw"; fsel.addEventListener("change", () => { fid = fsel.value; paint(); });
    const sug = suggestStatements(fw, info(), 5); const row = (s, tag) => { const mine = linksFor(links, fw.id, s.id); const on = mine.length > 0;
      const mode = select(MODES.map((m) => [m, MODE_LABEL[m]]), mine[0] ?? "taught"); mode.setAttribute("aria-label", `How this lesson covers ${stmtText(s)}`);
      const cb = h("input", { type: "checkbox", checked: on, id: `${idp}-${tag}-${s.id}`, onchange: () => { let l = get().filter((k) => !(k.f === fw.id && k.s === s.id)); if (cb.checked) l = toggleLink(l, fw.id, s.id, mode.value, true); set(l); ctx.say(cb.checked ? "Linked." : "Link removed."); paint(); } });
      mode.addEventListener("change", () => { if (!cb.checked) return; set(toggleLink(get().filter((k) => !(k.f === fw.id && k.s === s.id)), fw.id, s.id, mode.value, true)); ctx.say(`Marked ${mode.value}.`); });
      return h("li", { class: "linkrow" }, h("label", { class: "chk grow", for: cb.id }, cb, h("span", {}, stmtText(s))), mode); };
    const matches = fw.statements.filter((s) => !q || stmtText(s).toLowerCase().includes(q.toLowerCase())).slice(0, 25);
    const linked = links.filter((k) => k.f === fw.id).map((k) => fw.statements.find((s) => s.id === k.s)).filter(Boolean);
    const qin = h("input", { id: idp + "-q", type: "search", value: q, placeholder: "Search this framework", "aria-describedby": idp + "-qh" }); qin.addEventListener("input", debounce(() => { q = qin.value; paint(); document.getElementById(idp + "-q")?.focus(); }, 250));
    put(box, h("div", { class: "field" }, h("label", { for: idp + "-fw" }, "Framework"), fsel),
      linked.length ? h("p", { class: "small" }, h("strong", {}, `Linked in this framework (${linked.length}): `), linked.map((s) => stmtText(s)).join(" · ")) : h("p", { class: "muted small" }, "Nothing linked yet in this framework."),
      sug.length ? [h("h3", {}, "Likely matches"), h("p", { class: "hint" }, "Suggested from the topic and objective by shared words. Check each one."), h("ul", { class: "plain" }, ...sug.map((x) => row(x.statement, "s")))] : null,
      h("h3", {}, "Search all statements"), h("div", { class: "field" }, h("label", { for: idp + "-q" }, "Find a statement"), h("p", { class: "hint", id: idp + "-qh" }, `${plural(fw.statements.length, "statement")} in this framework. Showing up to 25 matches.`), qin), h("ul", { class: "plain" }, ...matches.map((s) => row(s, "m"))));
  }
  paint(); return box;
}

export function viewFrameworks() {
  const root = h("div", { class: "view curric" }); let errors = {}; let draft = { name: "", subject: "", text: "", note: "" };
  const msg = h("div", { role: "status", class: "flashmsg" });
  function importForm() {
    const f = h("form", { class: "qform", novalidate: true, onsubmit: (e) => { e.preventDefault(); draft = { name: val(f, "fw-name"), subject: val(f, "fw-subject"), text: val(f, "fw-text") }; const r = parseStatements(draft.text); errors = {};
      if (!draft.name.trim()) errors["fw-name"] = "Give the framework a name, for example “Year 7 maths scheme of work”."; if (!r.statements.length) errors["fw-text"] = "Paste at least one statement, or choose a file."; if (ctx.data.frameworks.length >= L2.frameworks) errors["fw-name"] = `You can keep up to ${L2.frameworks} frameworks.`;
      if (Object.keys(errors).length) { paint(); document.getElementById("err-summary")?.focus(); return; }
      const fw = newFramework(draft.name, r.statements, { subject: draft.subject, created: today() }); ctx.data.frameworks = [...ctx.data.frameworks, fw]; ctx.commit(ctx.data); ctx.flash = `Added “${fw.name}” with ${plural(fw.statements.length, "statement")}.${r.problems.length ? " " + r.problems.join(" ") : ""}`; ctx.go(`#/curriculum/${fw.id}`); } });
    const file = h("input", { id: "fw-file", type: "file", accept: ".csv,.txt,text/csv,text/plain", "aria-describedby": "fw-file-h", onchange: async (e) => { const fl = e.target.files[0]; if (!fl) return; if (fl.size > 400000) { msg.replaceChildren(notice("bad", "That file is too large. Keep it under 400 KB.")); return; } const t = await fl.text(); draft.text = t; draft.name ||= fl.name.replace(/\.\w+$/, ""); paint(); ctx.say("File read. Check the preview, then add."); } });
    const prev = draft.text ? parseStatements(draft.text) : null;
    put(f, h("div", { class: "grid2" }, field({ id: "fw-name", label: "Framework name", value: draft.name, required: true, maxlength: 80, hint: "For example “Y8 science scheme” or “KS2 reading objectives”." }, errors), field({ id: "fw-subject", label: "Subject (optional)", type: "select", options: [["", "Any"], ...SUBJECTS], value: draft.subject }, errors)),
      field({ id: "fw-text", label: "Paste statements", type: "textarea", rows: 8, value: draft.text, required: true, hint: "One per line. A leading code such as N1.2 is kept as the code, and a line ending in a colon is used as a heading. Or paste a CSV with a header row (code, statement, term, group)." }, errors),
      h("div", { class: "field" }, h("label", { for: "fw-file" }, "Or choose a CSV or text file"), h("p", { class: "hint", id: "fw-file-h" }, "Read on this device only. Nothing is uploaded."), file),
      prev ? h("p", { class: "muted", role: "status" }, `Preview: ${plural(prev.statements.length, "statement")} found.${prev.statements[0] ? ` First: “${stmtText(prev.statements[0])}”.` : ""} ${prev.problems.join(" ")}`) : null,
      h("button", { class: "btn amber", type: "submit" }, icon("plus"), "Add this framework"));
    return f;
  }
  function paint() {
    const fws = ctx.data.frameworks;
    put(root, h("p", { class: "eyebrow" }, "Curriculum"), title("Your curriculum, ", pencil("mapped")), h("p", { class: "lede" }, "Paste or import your own curriculum statements or scheme-of-work objectives, link lessons to them, and see at a glance what is covered, what has never been planned and what has not been revisited lately."),
      notice("soft", h("p", {}, h("strong", {}, "Nothing is built in. "), "Scaffold ships no curriculum or exam-specification text. Everything here is what you add, kept on this device, and you can delete a framework at any time.")), msg, errorSummaryOf(errors),
      fws.length ? h("section", { "aria-labelledby": "fw-list" }, h("h2", { id: "fw-list", class: "sec-title" }, "Your frameworks"), h("ul", { class: "plain cards" }, ...fws.map((f) => { const c = coverage(ctx.data, f.id, today()); return h("li", {}, h("a", { class: "card qcard", href: `#/curriculum/${f.id}` }, h("strong", {}, f.name), h("span", { class: "muted small" }, `${plural(f.statements.length, "statement")} · ${c.summary.percent}% taught · ${c.summary.never} never planned`))); }))) : null,
      h("section", { class: "card", "aria-labelledby": "fw-new" }, h("h2", { id: "fw-new" }, fws.length ? "Add another framework" : "Add your first framework"), importForm()));
  }
  paint(); return root;
}
const errorSummaryOf = (errors) => Object.keys(errors).length ? h("div", { class: "notice bad", role: "alert", tabindex: "-1", id: "err-summary" }, h("p", {}, h("strong", {}, `Please fix ${plural(Object.keys(errors).length, "thing")}:`)), h("ul", {}, ...Object.entries(errors).map(([k, m]) => h("li", {}, h("a", { href: "#", onclick: (e) => { e.preventDefault(); document.getElementById(k)?.focus(); } }, m))))) : null;

export function viewFramework(fid) {
  const fw = ctx.data.frameworks.find((f) => f.id === fid); if (!fw) return notFound("framework");
  const root = h("div", { class: "view curric" }); let mode = "grid"; let filter = ""; let edit = ""; const msg = h("div", { role: "status", class: "flashmsg" });
  const say = (t, k = "soft") => { put(msg, notice(k, t)); ctx.say(t); };
  const rowsOf = (cov) => cov.rows.filter((r) => !filter || r.status === filter);
  function grid(cov) {
    const rows = rowsOf(cov); let last = null;
    const wrap = h("div", { class: "heatwrap", role: "region", "aria-label": "Coverage grid, scrolls sideways on small screens", tabindex: "0" });
    put(wrap, h("table", { class: "heat" }, h("caption", { class: "sr" }, `Coverage of ${fw.name} by term`), h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Statement"), h("th", { scope: "col" }, "Status"), ...cov.terms.map((t) => h("th", { scope: "col", class: t.current ? "cur" : "" }, t.label, t.current ? h("span", { class: "sr" }, " (this term)") : null)))),
      h("tbody", {}, ...rows.flatMap((r) => { const out = []; if (r.statement.group && r.statement.group !== last) { last = r.statement.group; out.push(h("tr", { class: "heatgroup" }, h("th", { scope: "colgroup", colspan: String(2 + cov.terms.length) }, r.statement.group))); }
        out.push(h("tr", {}, h("th", { scope: "row", class: "hs" }, stmtText(r.statement)), h("td", { class: `hst st-${r.status}` }, h("span", { class: "hmark", "aria-hidden": "true" }, STATUS_MARK[r.status]), " ", STATUS_LABEL[r.status]),
          ...cov.terms.map((t) => { const c = r.cells[t.index]; const done = c.taught + c.assessed + c.revisited; const txt = [c.taught && `T${c.taught}`, c.assessed && `A${c.assessed}`, c.revisited && `R${c.revisited}`, c.planned && `P${c.planned}`].filter(Boolean).join(" ");
            const lbl = [c.taught && `${c.taught} taught`, c.assessed && `${c.assessed} assessed`, c.revisited && `${c.revisited} revisited`, c.planned && `${c.planned} planned`].filter(Boolean).join(", ") || "nothing";
            return h("td", { class: `hc h${Math.min(3, done)}${c.planned && !done ? " hp" : ""}`, "aria-label": `${t.label}: ${lbl}` }, h("span", { "aria-hidden": "true" }, txt || "·")); }))); return out; }))));
    return wrap;
  }
  function list(cov) {
    const rows = rowsOf(cov); const order = ["never", "stale", "planned", "covered", "assessed"];
    return h("div", {}, ...order.map((st) => { const rs = rows.filter((r) => r.status === st); return rs.length ? h("section", { "aria-labelledby": "ls-" + st }, h("h3", { id: "ls-" + st }, `${STATUS_LABEL[st]} (${rs.length})`), h("ul", { class: "plain statlist" }, ...rs.map((r) => h("li", {}, h("span", { class: `badge st-${r.status}` }, STATUS_MARK[r.status]), h("span", {}, stmtText(r.statement), r.last ? h("span", { class: "muted small" }, ` · last taught ${r.last}`) : null, r.events.length ? h("span", { class: "muted small block" }, [...new Set(r.events.map((e) => e.title))].slice(0, 4).join("; ")) : null))))) : null; }));
  }
  function manage() {
    const box = h("div", {}); let more = "";
    function paintM() {
      const shown = fw.statements.filter((s) => !edit || stmtText(s).toLowerCase().includes(edit.toLowerCase())).slice(0, 30); const q = h("input", { id: "ed-q", type: "search", value: edit, "aria-describedby": "ed-qh" }); q.addEventListener("input", debounce(() => { edit = q.value; paintM(); document.getElementById("ed-q")?.focus(); }, 300));
      const ta = h("textarea", { id: "ed-more", rows: 4, value: more, "aria-describedby": "ed-more-h" }); ta.addEventListener("input", () => { more = ta.value; });
      put(box, h("div", { class: "field" }, h("label", { for: "ed-q" }, "Find a statement to edit"), h("p", { class: "hint", id: "ed-qh" }, `Showing up to 30 of ${fw.statements.length}.`), q),
        h("ul", { class: "plain rows" }, ...shown.map((s) => h("li", { class: "row" }, h("input", { class: "codein", "aria-label": `Code for ${s.text.slice(0, 30)}`, value: s.code, maxlength: 16, oninput: (e) => { s.code = e.target.value; ctx.commit(ctx.data); } }), h("input", { class: "grow", "aria-label": `Statement ${s.code || ""} ${s.text.slice(0, 30)}`, value: s.text, maxlength: 300, oninput: (e) => { s.text = e.target.value; ctx.commit(ctx.data); } }),
          h("input", { class: "termin", "aria-label": `Planned term for ${s.code || s.text.slice(0, 30)}`, placeholder: "Term", value: s.term, maxlength: 20, oninput: (e) => { s.term = e.target.value; ctx.commit(ctx.data); } }),
          h("button", { class: "btn ghost small", type: "button", "aria-label": `Remove ${stmtText(s).slice(0, 40)}`, onclick: () => { fw.statements = fw.statements.filter((x) => x !== s); for (const l of ctx.data.lessons) l.links = (l.links ?? []).filter((k) => !(k.f === fw.id && k.s === s.id)); ctx.commit(ctx.data); say("Statement removed, and its lesson links with it."); build(); } }, icon("x"))))),
        h("div", { class: "field" }, h("label", { for: "ed-more" }, "Add more statements"), h("p", { class: "hint", id: "ed-more-h" }, "Paste more lines or CSV rows. New statements are added to the end."), ta),
        h("button", { class: "btn small", type: "button", onclick: () => { const r = parseStatements(more); if (!r.statements.length) { say("Nothing to add yet.", "bad"); return; } const room = L2.statements - fw.statements.length; const ids = new Set(fw.statements.map((s) => s.id)); let n = fw.statements.length; const fresh = r.statements.slice(0, Math.max(0, room)).map((s) => { let id; do id = "s" + ++n; while (ids.has(id)); ids.add(id); return { id, code: s.code, text: s.text, term: s.term, group: s.group }; }); fw.statements.push(...fresh); ctx.commit(ctx.data); say(`Added ${plural(fresh.length, "statement")}.`); build(); } }, icon("plus"), "Add these"));
    } paintM(); return box;
  }
  function build() {
    const cov = coverage(ctx.data, fw.id, today()); const s = cov.summary; const sf = segmented([["", "All"], ...Object.entries(STATUS_LABEL)], filter, (k) => { filter = k; build(); document.querySelector(".seg .segbtn[aria-pressed=true]")?.focus(); }, "Show statements");
    const nameIn = h("input", { id: "fw-rn", value: fw.name, maxlength: 80 }); nameIn.addEventListener("change", () => { fw.name = nameIn.value.trim().slice(0, 80) || "My framework"; ctx.commit(ctx.data); say("Renamed."); });
    put(root, h("p", { class: "eyebrow" }, "Curriculum"), title(fw.name), h("p", { class: "lede" }, `${plural(s.total, "statement")}. “Taught” counts lessons you have marked as taught; planned lessons are shown separately until they have happened.`), msg,
      h("div", { class: "actions noprint" }, h("a", { class: "btn ghost", href: "#/curriculum" }, icon("left"), "All frameworks"), h("a", { class: "btn ghost", href: `#/print/coverage/${fw.id}` }, icon("print"), "Print report"), h("button", { class: "btn ghost", type: "button", onclick: () => { download(`${slug(fw.name)}-coverage.csv`, coverageCsv(coverage(ctx.data, fw.id, today())), "text/csv"); ctx.say("Coverage report downloaded."); } }, icon("download"), "Download CSV")),
      h("ul", { class: "plain stats", "aria-label": "Summary" }, ...[["covered", s.covered + s.assessed], ["assessed", s.assessed], ["planned", s.planned], ["stale", s.stale], ["never", s.never]].map(([k, n]) => h("li", { class: `stat st-${k}` }, h("strong", {}, String(n)), h("span", {}, { covered: "taught", assessed: "also assessed", planned: "planned only", stale: "not revisited lately", never: "never planned" }[k])))),
      h("section", { class: "card", "aria-labelledby": "cv-h" }, h("h2", { id: "cv-h" }, "Coverage map"), h("p", { class: "muted small" }, "Symbols: T taught, A assessed, R revisited, P planned (not yet taught). “Not revisited lately” means nothing taught or revisited in the last eight weeks and nothing planned. Darker cells mean more lessons in that term."),
        h("div", { class: "actions" }, segmented([["grid", "Heat grid"], ["list", "List"]], mode, (k) => { mode = k; build(); document.querySelector(".seg .segbtn[aria-pressed=true]")?.focus(); }, "View"), sf), mode === "grid" ? grid(cov) : list(cov)),
      h("details", { class: "card" }, h("summary", {}, h("span", { class: "inl h2like" }, "Edit statements")), manage()),
      h("details", { class: "card" }, h("summary", {}, h("span", { class: "inl h2like" }, "Rename or delete this framework")), h("div", { class: "field" }, h("label", { for: "fw-rn" }, "Name"), nameIn), h("p", { class: "muted small" }, "Deleting a framework removes its statements and the links from your lessons. Lessons themselves are kept."), h("button", { class: "btn danger", type: "button", onclick: () => { if (!confirm(`Delete “${fw.name}” and its links from your lessons? This cannot be undone.`)) return; ctx.data.frameworks = ctx.data.frameworks.filter((f) => f.id !== fw.id); for (const l of ctx.data.lessons) l.links = (l.links ?? []).filter((k) => k.f !== fw.id); ctx.commit(ctx.data); ctx.flash = "Framework deleted."; ctx.go("#/curriculum"); } }, icon("trash"), "Delete this framework")));
  }
  build(); return root;
}
