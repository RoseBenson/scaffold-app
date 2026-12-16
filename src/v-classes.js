// Classes: pupils as initials or nicknames, optional needs tags and attainment bands, keep-apart and pair-up rules, reproducible
// groupings, and a keyboard-friendly seating plan editor. Everything stays on this device, and a class can be deleted in one click.
import { ctx } from "./ctx.js";
import { h, icon, put, title, pencil, field, notice, select, segmented, plural, val } from "./ui.js";
import { notFound } from "./v-lesson.js";
import { SUBJECTS, YEARS, CONTEXTS, SUBJECT_LABEL, YEAR_LABEL } from "./subjects.js";
import { BANDS, L2 } from "./model2.js";
import { parsePupils, NAME_NUDGE, makeGroups, saveGrouping, autoSeat, moveSeat, nudgeSeat, seatOf, unseated, unseat, seatConflicts, resizeRoom, toggleGap, keyOf, parseKey, isDesk, classAdaptations, clearPupils, deleteClass } from "./classes.js";
import { makeId } from "./util.js";

const NEEDS = CONTEXTS.filter(([k]) => k !== "mixed");
const PRIVACY = "Pupils are stored only as the initials or nicknames you type, in this browser on this device. Nothing is uploaded or shared. You can remove every pupil, or the whole class, with one button below.";

export function viewClasses() {
  const root = h("div", { class: "view" }); let errors = {};
  function paint() {
    const cs = ctx.data.classes;
    const f = h("form", { class: "qform", novalidate: true, onsubmit: (e) => { e.preventDefault(); const name = val(f, "cl-name").trim(); errors = {}; if (!name) errors["cl-name"] = "Give the class a name, for example “9B maths”."; if (cs.length >= 60) errors["cl-name"] = "You can keep up to 60 classes."; if (Object.keys(errors).length) { paint(); document.getElementById("cl-name")?.focus(); return; }
      const c = { id: makeId(), name: name.slice(0, 80), subject: val(f, "cl-subject"), year: val(f, "cl-year"), pupils: [], room: { cols: 6, rows: 5 }, gaps: [], seats: {}, rules: [], groupings: [] }; ctx.data.classes = [...cs, c]; ctx.commit(ctx.data); ctx.flash = `Class “${c.name}” created.`; ctx.go(`#/classes/${c.id}`); } },
      h("div", { class: "grid3" }, field({ id: "cl-name", label: "Class name", required: true, maxlength: 80, hint: "For example “9B maths”." }, errors), field({ id: "cl-subject", label: "Subject", type: "select", options: SUBJECTS, value: "maths" }), field({ id: "cl-year", label: "Year group", type: "select", options: YEARS, value: "Y7" })), h("button", { class: "btn amber", type: "submit" }, icon("plus"), "Add a class"));
    put(root, h("p", { class: "eyebrow" }, "Classes"), title("Your classes, ", pencil("kept private")), h("p", { class: "lede" }, "Add the pupils in a class as initials or nicknames, then make groups and seating plans, and let lesson plans show adaptations for the class."), notice("soft", h("p", {}, h("strong", {}, "Privacy. "), PRIVACY)),
      errors["cl-name"] ? h("div", { class: "notice bad", role: "alert", tabindex: "-1", id: "err-summary" }, h("p", {}, errors["cl-name"])) : null,
      cs.length ? h("ul", { class: "plain cards" }, ...cs.map((c) => h("li", {}, h("a", { class: "card qcard", href: `#/classes/${c.id}` }, h("strong", {}, c.name), h("span", { class: "muted small" }, `${SUBJECT_LABEL[c.subject]} · ${YEAR_LABEL[c.year]} · ${plural(c.pupils.length, "pupil")}`))))) : null,
      h("section", { class: "card", "aria-labelledby": "cl-new" }, h("h2", { id: "cl-new" }, "Add a class"), f));
  }
  paint(); return root;
}

export function viewClass(cid) {
  const cls = ctx.data.classes.find((c) => c.id === cid); if (!cls) return notFound("class");
  const root = h("div", { class: "view classview" }); const msg = h("div", { role: "status", class: "flashmsg" }); const say = (t, k = "soft") => { put(msg, notice(k, t)); ctx.say(t); };
  const save = () => ctx.commit(ctx.data); const tagOf = (id) => cls.pupils.find((p) => p.id === id)?.tag ?? "?";
  const st = { mode: "mixed", size: 4, seed: Math.floor(Math.random() * 2 ** 30) + 1, groups: null, violations: [], seatMode: "mixed", picked: "", edit: false };

  function pupilsSection() {
    const box = h("div", {}); const add = h("textarea", { id: "pp-add", rows: 3, "aria-describedby": "pp-add-h" }); const note = h("div", { role: "status" });
    const rows = h("ul", { class: "plain pupilrows" }, ...cls.pupils.map((p) => h("li", { class: "prow" }, h("input", { "aria-label": `Initials or nickname for pupil ${p.tag}`, value: p.tag, maxlength: 20, onchange: (e) => { p.tag = e.target.value.trim().slice(0, 20) || p.tag; save(); say("Saved."); } }),
      select(Object.entries(BANDS), p.band), h("details", { class: "needs" }, h("summary", {}, p.needs.length ? `${plural(p.needs.length, "need")} noted` : "Needs (optional)"), h("div", { class: "chips" }, ...NEEDS.map(([k, l]) => h("label", { class: "chk" }, h("input", { type: "checkbox", checked: p.needs.includes(k), onchange: (e) => { p.needs = e.target.checked ? [...p.needs, k] : p.needs.filter((x) => x !== k); save(); } }), h("span", {}, l))))),
      h("button", { class: "btn ghost small", type: "button", "aria-label": `Remove pupil ${p.tag}`, onclick: () => { cls.pupils = cls.pupils.filter((x) => x !== p); cls.seats = unseat(cls, p.id); cls.rules = cls.rules.filter((x) => x.a !== p.id && x.b !== p.id); for (const g of cls.groupings) g.groups = g.groups.map((gr) => gr.filter((x) => x !== p.id)).filter((gr) => gr.length); save(); say(`Removed ${p.tag}.`); build(); } }, icon("x")))));
    rows.querySelectorAll("select").forEach((s, i) => { s.setAttribute("aria-label", `Attainment band for ${cls.pupils[i].tag}`); s.addEventListener("change", () => { cls.pupils[i].band = s.value; save(); }); });
    put(box, h("div", { class: "notice soft" }, h("p", {}, h("strong", {}, "Initials or nicknames only. "), NAME_NUDGE)),
      h("div", { class: "field" }, h("label", { for: "pp-add" }, "Add pupils"), h("p", { class: "hint", id: "pp-add-h" }, `One per line, or separated by commas. Up to ${L2.pupils} per class.`), add),
      h("button", { class: "btn", type: "button", onclick: () => { const r = parsePupils(add.value, cls.pupils); if (!r.pupils.length) { put(note, notice("soft", r.skipped ? "Those were already in the class." : "Type some initials or nicknames first.")); return; } cls.pupils.push(...r.pupils); save(); say(`Added ${plural(r.pupils.length, "pupil")}.${r.nudged.length ? " Some look like full names. Consider shortening them to initials." : ""}`); build(); } }, icon("plus"), "Add"), note,
      cls.pupils.length ? [h("p", { class: "muted small" }, "Attainment bands are your own broad judgement and are used only for grouping and seating. They are never shown in a plan."), rows] : h("p", { class: "muted" }, "No pupils yet."));
    return box;
  }
  function rulesSection() {
    if (cls.pupils.length < 2) return h("p", { class: "muted" }, "Add at least two pupils to set rules.");
    const a = select(cls.pupils.map((p) => [p.id, p.tag]), cls.pupils[0].id), b = select(cls.pupils.map((p) => [p.id, p.tag]), cls.pupils[1].id), k = select([["apart", "keep apart"], ["together", "sit or work together"]], "apart"); a.id = "ru-a"; b.id = "ru-b"; k.id = "ru-k";
    return h("div", {}, h("div", { class: "grid3" }, h("div", { class: "field" }, h("label", { for: "ru-a" }, "Pupil"), a), h("div", { class: "field" }, h("label", { for: "ru-k" }, "Rule"), k), h("div", { class: "field" }, h("label", { for: "ru-b" }, "Pupil"), b)),
      h("button", { class: "btn", type: "button", onclick: () => { if (a.value === b.value) { say("Choose two different pupils.", "bad"); return; } if (cls.rules.length >= L2.rules) { say("That is the most rules a class can hold.", "bad"); return; } cls.rules.push({ a: a.value, b: b.value, kind: k.value }); save(); say("Rule added."); build(); } }, icon("plus"), "Add rule"),
      cls.rules.length ? h("ul", { class: "plain rows" }, ...cls.rules.map((r, i) => h("li", { class: "row" }, h("span", { class: "grow" }, `${tagOf(r.a)} and ${tagOf(r.b)}: ${r.kind === "apart" ? "keep apart" : "sit or work together"}`), h("button", { class: "btn ghost small", type: "button", "aria-label": `Remove rule: ${tagOf(r.a)} and ${tagOf(r.b)}`, onclick: () => { cls.rules.splice(i, 1); save(); build(); } }, icon("x"))))) : h("p", { class: "muted small" }, "No rules yet. They are used by both groups and seating."));
  }
  function groupsSection() {
    const out = h("div", { class: "groupsout" }); const nm = h("input", { id: "gr-name", value: "Groups", maxlength: 60 });
    function paintG() {
      const g = st.groups; const sg = segmented([["mixed", "Mixed attainment"], ["similar", "Similar attainment"], ["random", "Random"]], st.mode, (m) => { st.mode = m; run(false); }, "Grouping style");
      put(out, h("div", { class: "actions" }, sg), h("div", { class: "grid3" }, field({ id: "gr-size", label: "Group size", type: "number", min: 2, max: 12, value: st.size, hint: "About this many per group", onchange: (e) => { st.size = Math.min(12, Math.max(2, Math.round(Number(e.target.value)) || 4)); run(false); } })), h("div", { class: "actions" }, h("button", { class: "btn amber", type: "button", onclick: () => run(true) }, icon("shuffle"), "Make groups"), h("span", { class: "muted small" }, `Seed ${st.seed}: the same seed gives the same groups.`)),
        g ? [st.violations.length ? notice("soft", `Could not honour every rule: ${st.violations.map((v) => `${tagOf(v.a)} and ${tagOf(v.b)} (${v.kind === "apart" ? "keep apart" : "together"})`).join("; ")}.`) : null,
          h("ol", { class: "plain groupcards" }, ...g.map((gr, i) => h("li", { class: "card gcard" }, h("h3", {}, `Group ${i + 1}`), h("p", {}, gr.map(tagOf).join(", "))))),
          h("div", { class: "field" }, h("label", { for: "gr-name" }, "Name for these groups"), nm), h("button", { class: "btn", type: "button", onclick: () => { Object.assign(cls, saveGrouping(cls, { name: nm.value, mode: st.mode, size: st.size, seed: st.seed, groups: g })); save(); say("Groups saved."); build(); } }, icon("archive"), "Save these groups")] : null,
        cls.groupings.length ? [h("h3", {}, "Saved groups"), h("ul", { class: "plain rows" }, ...cls.groupings.map((s) => h("li", { class: "row" }, h("a", { class: "grow", href: `#/print/groups/${cls.id}/${s.id}` }, `${s.name}`, h("span", { class: "muted small" }, ` · ${s.groups.length} groups · ${s.created} · print group cards`)), h("button", { class: "btn ghost small", type: "button", "aria-label": `Delete saved groups ${s.name}`, onclick: () => { cls.groupings = cls.groupings.filter((x) => x !== s); save(); build(); } }, icon("trash"))))) ] : null);
    }
    function run(newSeed) { if (cls.pupils.length < 2) { say("Add at least two pupils first.", "bad"); return; } if (newSeed) st.seed = Math.floor(Math.random() * 2 ** 30) + 1; const r = makeGroups(cls.pupils, { mode: st.mode, size: st.size, seed: st.seed, rules: cls.rules }); st.groups = r.groups; st.violations = r.violations; paintG(); say(`Made ${plural(r.groups.length, "group")}.`); }
    paintG(); return out;
  }
  function seatingSection() {
    const box = h("div", {}); const grid = h("div", { class: "seatgrid", role: "group", "aria-label": "Seating plan. The front of the room is at the top." }); const info = h("div", { class: "seatinfo", role: "status" });
    const pick = (pid) => { st.picked = st.picked === pid ? "" : pid; paintSeats(); };
    function place(key) { if (!st.picked) { const occ = Object.entries(cls.seats).find(([k]) => k === key)?.[1]; if (occ) pick(occ); else say("Choose a pupil first, then a desk."); return; } const s = moveSeat(cls, st.picked, key); if (!s) return; cls.seats = s; save(); const n = parseKey(key); say(`${tagOf(st.picked)} moved to row ${n[1] + 1}, seat ${n[0] + 1}.`); paintSeats(); }
    function paintSeats() {
      grid.style.setProperty("--cols", String(cls.room.cols)); const conf = seatConflicts(cls);
      put(grid, ...Array.from({ length: cls.room.rows }, (_, y) => Array.from({ length: cls.room.cols }, (_, x) => { const k = keyOf(x, y); const gap = cls.gaps.includes(k); const pid = cls.seats[k]; const label = `Row ${y + 1}, seat ${x + 1}`;
        if (gap && !st.edit) return h("span", { class: "gapcell", "aria-hidden": "true" });
        return h("button", { type: "button", class: `desk${gap ? " isgap" : ""}${pid && pid === st.picked ? " picked" : ""}${pid && conf.some((c) => c.a === pid || c.b === pid) ? " clash" : ""}`, "aria-label": st.edit ? `${label}: ${gap ? "no desk (press to add one)" : "desk (press to remove)"}` : `${label}: ${pid ? tagOf(pid) : "empty desk"}`, "aria-pressed": pid && !st.edit ? String(pid === st.picked) : false, onclick: () => { if (st.edit) { Object.assign(cls, toggleGap(cls, k)); save(); paintSeats(); ctx.say(cls.gaps.includes(k) ? "Desk removed." : "Desk added."); } else place(k); } }, st.edit ? (gap ? "×" : "□") : pid ? tagOf(pid) : ""); })));
      const left = unseated(cls); const cur = st.picked ? cls.pupils.find((p) => p.id === st.picked) : null; const at = cur ? seatOf(cls, cur.id) : null;
      const mv = (dx, dy, label) => h("button", { class: "btn ghost small", type: "button", disabled: !at, onclick: () => { const s = nudgeSeat(cls, cur.id, dx, dy); cls.seats = s; save(); const n = parseKey(seatOf(cls, cur.id)); say(`${cur.tag} is now in row ${n[1] + 1}, seat ${n[0] + 1}.`); paintSeats(); setTimeout(() => info.querySelector(`[data-d="${label}"]`)?.focus(), 0); }, "data-d": label }, label);
      put(info, cur ? h("p", {}, h("strong", {}, `${cur.tag} is picked up.`), at ? ` Now in row ${parseKey(at)[1] + 1}, seat ${parseKey(at)[0] + 1}. Press a desk to move or swap, or use the buttons:` : " Press a desk to seat them.") : h("p", { class: "muted" }, "Press a pupil's desk to pick them up, then press another desk to move or swap."),
        cur ? h("div", { class: "actions" }, mv(0, -1, "Forward"), mv(0, 1, "Back"), mv(-1, 0, "Left"), mv(1, 0, "Right"), h("button", { class: "btn ghost small", type: "button", onclick: () => { cls.seats = unseat(cls, cur.id); st.picked = ""; save(); say(`${cur.tag} removed from the plan.`); paintSeats(); } }, "Take off the plan"), h("button", { class: "btn ghost small", type: "button", onclick: () => { st.picked = ""; paintSeats(); } }, "Put down")) : null,
        conf.length ? notice("soft", `Sitting next to each other although marked keep apart: ${conf.map((c) => `${tagOf(c.a)} and ${tagOf(c.b)}`).join("; ")}.`) : null,
        left.length ? h("div", {}, h("p", { class: "small" }, `Not yet seated (${left.length}): `), h("ul", { class: "plain chips" }, ...left.map((p) => h("li", {}, h("button", { class: "btn ghost small", type: "button", "aria-pressed": String(p.id === st.picked), onclick: () => pick(p.id) }, p.tag))))) : cls.pupils.length ? h("p", { class: "muted small" }, "Everyone is seated.") : null);
    }
    const mode = select([["mixed", "Mixed attainment next to each other"], ["front", "Lower attainment nearer the front"], ["random", "Random"]], st.seatMode); mode.id = "se-mode"; mode.addEventListener("change", () => { st.seatMode = mode.value; });
    const cols = h("input", { id: "se-cols", type: "number", min: 2, max: L2.room.cols, value: cls.room.cols }), rows = h("input", { id: "se-rows", type: "number", min: 1, max: L2.room.rows, value: cls.room.rows });
    const resize = () => { Object.assign(cls, resizeRoom(cls, Number(cols.value), Number(rows.value))); cols.value = cls.room.cols; rows.value = cls.room.rows; save(); paintSeats(); ctx.say(`Room is ${cls.room.cols} seats wide and ${cls.room.rows} rows deep.`); }; cols.addEventListener("change", resize); rows.addEventListener("change", resize);
    put(box, h("div", { class: "grid3" }, h("div", { class: "field" }, h("label", { for: "se-cols" }, "Seats across"), cols), h("div", { class: "field" }, h("label", { for: "se-rows" }, "Rows deep"), rows), h("div", { class: "field" }, h("label", { for: "se-mode" }, "Seat the class"), mode)),
      h("div", { class: "actions" }, h("button", { class: "btn amber", type: "button", onclick: () => { if (!cls.pupils.length) { say("Add pupils first.", "bad"); return; } cls.seats = autoSeat(cls, { mode: st.seatMode, seed: Math.floor(Math.random() * 2 ** 30) + 1 }); st.picked = ""; save(); say(`Seated ${Object.keys(cls.seats).length} of ${cls.pupils.length} pupils.`); paintSeats(); } }, icon("shuffle"), "Seat the class"),
        h("button", { class: "btn ghost", type: "button", "aria-pressed": String(st.edit), onclick: (e) => { st.edit = !st.edit; st.picked = ""; e.currentTarget.setAttribute("aria-pressed", String(st.edit)); e.currentTarget.textContent = st.edit ? "Finish editing the room" : "Edit the room layout"; paintSeats(); ctx.say(st.edit ? "Room layout editing. Press a desk to remove it or add it back." : "Seating again."); } }, "Edit the room layout"), h("a", { class: "btn ghost", href: `#/print/seating/${cls.id}` }, icon("print"), "Print seating plan")),
      h("p", { class: "muted small" }, "Front of the room is at the top. No dragging is needed: press a pupil, then a desk, or use the direction buttons."), grid, info);
    paintSeats(); return box;
  }
  function adaptSection() { const a = classAdaptations(cls); return a.length ? h("div", {}, h("p", { class: "muted" }, "Lessons linked to this class can show these general ideas automatically. Only counts appear, never names."), h("ul", { class: "plain" }, ...a.map((x) => h("li", {}, h("strong", {}, `${x.label} (${plural(x.n, "pupil")})`), h("ul", {}, ...x.items.map((i) => h("li", { class: "small" }, i))))))) : h("p", { class: "muted" }, "Mark any needs in the pupil list and general ideas will appear here and in linked lesson plans."); }
  function build() {
    const sec = (id, hd, ...kids) => h("section", { class: "card sec", "aria-labelledby": id }, h("h2", { id }, hd), ...kids);
    put(root, h("p", { class: "eyebrow" }, "Class"), title(cls.name), h("p", { class: "lede" }, `${SUBJECT_LABEL[cls.subject]} · ${YEAR_LABEL[cls.year]} · ${plural(cls.pupils.length, "pupil")}`), msg, h("div", { class: "actions noprint" }, h("a", { class: "btn ghost", href: "#/classes" }, icon("left"), "All classes")),
      notice("soft", h("p", {}, h("strong", {}, "Privacy. "), PRIVACY)),
      sec("c-pupils", "Pupils", pupilsSection()), sec("c-rules", "Keep apart and pair up", rulesSection()), sec("c-groups", "Groups", groupsSection()), sec("c-seats", "Seating plan", seatingSection()), sec("c-adapt", "Adaptations for this class", adaptSection()),
      sec("c-del", "Remove this class's data", h("p", { class: "muted" }, "Removing pupils deletes every initial, band, need, rule, seat and group for this class. Deleting the class also removes its timetable slots; your lessons are kept."),
        h("div", { class: "actions" }, h("button", { class: "btn danger", type: "button", onclick: () => { if (!confirm(`Remove every pupil from “${cls.name}”? This cannot be undone.`)) return; ctx.commit(Object.assign(ctx.data, clearPupils(ctx.data, cls.id))); ctx.flash = "All pupils removed from this class."; ctx.go(`#/classes/${cls.id}`); } }, icon("trash"), "Remove all pupils"),
          h("button", { class: "btn danger", type: "button", onclick: () => { if (!confirm(`Delete the class “${cls.name}”, its pupils and its timetable slots? This cannot be undone.`)) return; ctx.commit(Object.assign(ctx.data, deleteClass(ctx.data, cls.id))); ctx.flash = "Class deleted."; ctx.go("#/classes"); } }, icon("trash"), "Delete this class"))));
  }
  build(); return root;
}
