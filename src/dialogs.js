// Dialogs: a small accessible modal helper, the command palette (Ctrl or Cmd + K), the keyboard shortcuts help ("?") and the
// first-run tour. Each traps focus, closes with Escape and gives focus back to where it came from.
import { h, put } from "./ui.js";
import { ctx } from "./ctx.js";

let open = null;
/** Opens a modal. `build(close)` returns the content. Returns the close function. */
export function modal(label, build, { wide = false } = {}) {
  if (open) open.close(); const from = document.activeElement; const back = h("div", { class: "modal-back" }); const box = h("div", { class: `modal${wide ? " wide" : ""}`, role: "dialog", "aria-modal": "true", "aria-label": label });
  const close = () => { document.removeEventListener("keydown", onKey, true); back.remove(); document.body.classList.remove("has-modal"); for (const el of document.querySelectorAll(".shell, .skip")) el.removeAttribute("inert"); open = null; if (from?.isConnected) from.focus(); };
  const focusables = () => [...box.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])')].filter((e) => !e.closest("[hidden]"));
  function onKey(e) { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); } else if (e.key === "Tab") { const f = focusables(); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } else if (!box.contains(document.activeElement)) { e.preventDefault(); a.focus(); } } }
  box.append(build(close)); back.append(box); back.addEventListener("mousedown", (e) => { if (e.target === back) close(); }); document.body.append(back); document.body.classList.add("has-modal");
  for (const el of document.querySelectorAll(".shell, .skip")) el.setAttribute("inert", ""); document.addEventListener("keydown", onKey, true); open = { close };
  (box.querySelector("[data-first]") ?? focusables()[0] ?? box).focus(); return close;
}
export const isOpen = () => !!open;

export const SHORTCUTS = [["Ctrl or Cmd + K", "Open the command palette: jump anywhere or start something"], ["?", "Show this list of shortcuts"], ["g then h", "Go to Home"], ["g then p", "Go to Plan a lesson"], ["g then l", "Go to My lessons"], ["g then w", "Go to the week planner"], ["Esc", "Close a dialogue, or leave Present mode"], ["In Present mode", "Arrows move between slides, Space starts or pauses the timer, T hides the timer, B blanks the screen, F is full screen, L is Lights up, ? shows its keys"]];
export function showShortcuts() {
  return modal("Keyboard shortcuts", (close) => h("div", {}, h("h2", { "data-first": "", tabindex: "-1" }, "Keyboard shortcuts"), h("dl", { class: "keylist" }, ...SHORTCUTS.map(([k, d]) => h("div", {}, h("dt", {}, k), h("dd", {}, d)))), h("div", { class: "actions" }, h("button", { class: "btn", type: "button", onclick: close }, "Close"))));
}

/** commands: [{ label, hint, run }]. Matches when every typed word appears in the label. */
export function openPalette(commands) {
  return modal("Command palette", (close) => {
    let results = commands.slice(0, 10), at = 0; const list = h("ul", { id: "pal-list", class: "plain pal-list", role: "listbox", "aria-label": "Matching commands" }); const status = h("p", { class: "sr", role: "status" });
    const input = h("input", { id: "pal-in", type: "text", role: "combobox", "aria-expanded": "true", "aria-controls": "pal-list", "aria-autocomplete": "list", "aria-label": "Type to find a page or action", placeholder: "Type to find a page or action", autocomplete: "off", "data-first": "" });
    const choose = (c) => { close(); c.run(); };
    function paint() {
      put(list, ...results.map((c, i) => h("li", { id: `pal-${i}`, role: "option", class: i === at ? "on" : "", "aria-selected": String(i === at), onmousedown: (e) => { e.preventDefault(); choose(c); } }, h("span", {}, c.label), c.hint ? h("span", { class: "muted small" }, c.hint) : null)));
      input.setAttribute("aria-activedescendant", results.length ? `pal-${at}` : ""); status.textContent = results.length ? `${results.length} ${results.length === 1 ? "match" : "matches"}` : "No matches"; list.children[at]?.scrollIntoView?.({ block: "nearest" });
    }
    input.addEventListener("input", () => { const t = input.value.toLowerCase().split(/\s+/).filter(Boolean); results = commands.filter((c) => t.every((w) => `${c.label} ${c.hint ?? ""}`.toLowerCase().includes(w))).slice(0, 12); at = 0; paint(); });
    input.addEventListener("keydown", (e) => { if (e.key === "ArrowDown") { e.preventDefault(); at = Math.min(results.length - 1, at + 1); paint(); } else if (e.key === "ArrowUp") { e.preventDefault(); at = Math.max(0, at - 1); paint(); } else if (e.key === "Enter" && results[at]) { e.preventDefault(); choose(results[at]); } });
    paint(); return h("div", {}, h("h2", { class: "sr" }, "Command palette"), input, status, list, h("p", { class: "muted small" }, "Up and down to choose, Enter to go, Esc to close."));
  });
}

export const TOUR = [
  ["Welcome to Scaffold", "A calm place to plan lessons, differentiate texts and ask good questions. Everything is made on this device from built-in teaching patterns (not a generative AI) and nothing is uploaded. This tour takes about a minute and you can skip it any time."],
  ["Plan in four steps", "Choose Plan, answer four short questions, and a complete lesson appears: starter, input, practice, task and plenary, with timings that add up. Drag the timeline, lock the parts you like and try another structure for the rest."],
  ["Present and Coach", "From any lesson, Present turns the plan into classroom slides with a timer per phase and a Lights up theme for bright rooms. Lesson Coach reviews the plan against well-known teaching ideas and offers one-click suggestions. They are prompts, not a verdict."],
  ["Curriculum, classes and practice", "Paste your own scheme-of-work objectives into Curriculum to see coverage. Add classes as initials or nicknames for groups and seating plans. Practice makes worksheets whose answers are always calculated, never guessed."],
  ["Share, print and keep safe", "Share a lesson as a link or file, send questions to Rally or a rubric to Feedforward, and print with options for dyslexia-friendly layouts. Back up from Settings. Press ? for shortcuts, or Ctrl or Cmd + K to jump anywhere. You can replay this tour from About."],
];
export const TOUR_KEY = "scaffold.tour";
export const tourSeen = () => { try { return !!localStorage.getItem(TOUR_KEY); } catch { return true; } };
export const markTour = () => { try { localStorage.setItem(TOUR_KEY, "done"); } catch { /* ignore */ } };
export function startTour() {
  let i = 0;
  return modal("Tour of Scaffold", (close) => {
    const body = h("div", {}); const finish = () => { markTour(); close(); ctx.refresh?.(); };
    function paint() {
      const [t, p] = TOUR[i]; put(body, h("p", { class: "eyebrow" }, `Step ${i + 1} of ${TOUR.length}`), h("h2", { id: "tour-h", tabindex: "-1" }, t), h("p", {}, p),
        h("div", { class: "actions" }, i > 0 ? h("button", { class: "btn ghost", type: "button", onclick: () => { i--; paint(); } }, "Back") : null, i < TOUR.length - 1 ? h("button", { class: "btn amber", type: "button", "data-first": "", onclick: () => { i++; paint(); document.getElementById("tour-h")?.focus(); } }, "Next") : h("button", { class: "btn amber", type: "button", "data-first": "", onclick: finish }, "Finish"), h("button", { class: "linkbtn", type: "button", onclick: finish }, "Skip the tour")));
      ctx.say(`Tour step ${i + 1} of ${TOUR.length}: ${t}.`);
    }
    paint(); return body;
  });
}
