// Settings: your name, themes, backup and restore, the example, and clearing everything.
import { ctx } from "./ctx.js";
import { h, icon, put, plural, download, field, val, title, pencil, notice, segmented } from "./ui.js";
import { exportJson, parseImport, mergeData, newData, LIMITS } from "./core.js";
import { persistent } from "./store.js";
import { THEMES, getTheme, setTheme } from "./theme.js";
import { motionOn, setMotion } from "./motion.js";
import { today } from "./util.js";

export function viewYou({ loadExample, startFresh }) {
  const d = ctx.data; const box = h("div", { class: "view formview" });
  const nameForm = h("form", { class: "qform", novalidate: true, onsubmit: (e) => { e.preventDefault(); ctx.data.profile = { name: val(nameForm, "pf-name").trim().slice(0, 40) }; ctx.commit(ctx.data); ctx.say("Name saved."); } },
    field({ id: "pf-name", label: "What should Scaffold call you?", value: d.profile.name, hint: "Used in the greeting on Home. Optional.", maxlength: 40 }, {}), h("button", { class: "btn", type: "submit" }, "Save name"));
  const status = h("p", { class: "muted", role: "status" }); const note = (t) => { status.textContent = t; ctx.say(t); };
  const exportBtn = h("button", { class: "btn", type: "button", onclick: () => { download(`scaffold-backup-${today()}.json`, exportJson(ctx.data), "application/json"); note("Backup downloaded."); } }, icon("download"), "Download a backup");
  const importIn = h("input", { id: "restore", type: "file", accept: "application/json,.json", "aria-describedby": "restore-h", onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return; if (f.size > LIMITS.maxBytes) { note("That file is too large to be a Scaffold backup."); return; }
    const r = parseImport(await f.text()); if (!r.ok) { note(r.error); return; } const m = mergeData(ctx.data, r.data); ctx.commit(m.data); note(m.added ? `Restored. ${plural(m.added, "item")} added.` : "Restored. Everything in that backup was already here."); } });
  const cur = getTheme(); const stats = [["lessons", "lesson"], ["units", "unit"], ["classes", "class", "classes"], ["bank", "saved question"], ["texts", "saved text"]].map(([k, a, b]) => plural(d[k].length, a, b)).join(", ");
  put(box, title("Your ", pencil("settings")), h("p", { class: "lede" }, "Everything lives in this browser on this device. A backup keeps a copy you can restore anywhere."),
    h("section", { class: "card", "aria-labelledby": "yh-1" }, h("h2", { id: "yh-1" }, "About you"), nameForm),
    h("section", { class: "card", "aria-labelledby": "yh-2" }, h("h2", { id: "yh-2" }, "Back up and restore"), h("p", { class: "muted" }, `Currently stored: ${stats}. A backup is a plain file; restoring adds what is missing and never removes anything you already have.`), h("div", { class: "actions" }, exportBtn),
      h("p", { class: "muted small" }, "Received a lesson pack from a colleague? ", h("a", { href: "#/import" }, "Open a lesson pack"), "."),
      h("div", { class: "field" }, h("label", { for: "restore" }, "Restore from a backup file"), h("p", { class: "hint", id: "restore-h" }, "Choose a file made by Scaffold."), importIn), status, !persistent ? notice("soft", "This browser is blocking storage, so changes will be lost when you close the tab. Download a backup before you leave.") : null),
    h("section", { class: "card", "aria-labelledby": "yh-th" }, h("h2", { id: "yh-th" }, "Look and feel"), h("p", { class: "muted" }, "Paper is the default. Kept on this device."), segmented(Object.entries(THEMES), cur, (k) => { setTheme(k); ctx.say(`${THEMES[k]} theme on.`); }, "Theme"),
      h("label", { class: "chk" }, h("input", { type: "checkbox", checked: motionOn(), onchange: (e) => { setMotion(e.target.checked); ctx.say(e.target.checked ? "Pencil animation on." : "Pencil animation off."); } }), h("span", {}, "Pencil-stroke animation (always off when your device asks for reduced motion)"))),
    h("section", { class: "card", "aria-labelledby": "yh-3" }, h("h2", { id: "yh-3" }, "A fresh start"), h("p", { class: "muted" }, "Explore a lived-in example with an invented teacher, or clear everything and begin with your own."),
      h("div", { class: "actions" }, h("button", { class: "btn ghost", type: "button", onclick: () => { if (!ctx.data.lessons.length || confirm("Replace what is here with the example? Download a backup first if you want to keep it.")) loadExample(); } }, "Explore an example"), h("button", { class: "btn danger", type: "button", onclick: () => { if (confirm("Delete everything in Scaffold on this device? This cannot be undone.")) startFresh(); } }, icon("trash"), "Clear everything"))));
  return box;
}
