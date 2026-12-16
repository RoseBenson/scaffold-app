// Present mode: a full-screen classroom presentation generated from a lesson plan. One slide per phase, a countdown per phase that
// matches the planned minutes, a time-check strip, keyboard control, projector themes and a blank screen. Works offline.
import { ctx } from "./ctx.js";
import { h, icon, put, segmented } from "./ui.js";
import { notFound } from "./v-lesson.js";
import { buildSlides, makeTimer, timerTick, timerToggle, timerPlus, timerReset, fmtClock, timeCheck, keyAction, KEYS, THEMES, SCALES, cleanPresent } from "./present.js";
import { PHASE_TYPES } from "./patterns.js";

let audio = null;
function chime() { // two soft tones; only when the teacher has turned the chime on
  try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === "suspended") audio.resume(); [660, 880].forEach((f, i) => { const o = audio.createOscillator(), g = audio.createGain(); o.type = "sine"; o.frequency.value = f; const t = audio.currentTime + i * 0.28; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.3); }); } catch { /* no audio available */ }
}

export function viewPresent(id) {
  const l = ctx.data.lessons.find((x) => x.id === id); if (!l) return notFound("lesson");
  const slides = buildSlides(l); const timers = Object.fromEntries(slides.filter((s) => s.mins).map((s) => [s.id, makeTimer(s.mins)]));
  let i = 0, blank = false, showTimer = true, helpOpen = false, optsOpen = false, last = Date.now(), warned = false;
  const pr = () => cleanPresent(ctx.data.prefs.present); const root = h("div", { class: "present", role: "region", "aria-label": `Presentation: ${l.title}` });
  const slideBox = h("div", { class: "pres-slide" }); const clockBox = h("div", { class: "pres-clock" }); const stripBox = h("div", { class: "pres-stripwrap" }); const bar = h("div", { class: "pres-bar", role: "toolbar", "aria-label": "Presentation controls" });
  const panel = h("div", { class: "pres-panel", hidden: true }); const help = h("div", { class: "pres-panel", hidden: true }); const cover = h("div", { class: "pres-blank", hidden: true }, h("p", {}, "Screen blanked. Press B to bring the slide back."));
  const s = () => slides[i]; const t = () => timers[s().id];
  const savePrefs = (p) => { ctx.data.prefs.present = cleanPresent({ ...pr(), ...p }); ctx.commit(ctx.data); applyLook(); };
  function applyLook() { const p = pr(); root.dataset.pt = p.theme; root.classList.toggle("pres-dys", p.dys); root.style.setProperty("--ps", String(p.scale)); stripBox.hidden = !p.strip; }
  const say = (m) => ctx.say(m);
  const btn = (label, onclick, extra = {}) => h("button", { class: "pbtn", type: "button", onclick, ...extra }, label);

  function paintSlide() {
    const sl = s(); const head = sl.type === "intro" ? "Today" : `Phase ${sl.index + 1} of ${l.phases.length} · ${sl.label}${sl.mins ? ` · ${sl.mins} min` : ""}`;
    const qHead = sl.type === "starter" ? "Do now" : sl.type === "plenary" ? "Exit ticket" : "Think about";
    put(slideBox, h("p", { class: "pres-eyebrow" }, head), h("h1", { tabindex: "-1" }, sl.title), ...sl.lines.map((x) => h("p", { class: "pres-lead" }, x)),
      sl.tasks.length ? [h("h2", {}, sl.taskHeading), h("ul", { class: "pres-list" }, ...sl.tasks.map((x) => h("li", {}, x)))] : null,
      sl.vocab.length ? [h("h2", {}, "Key words"), h("dl", { class: "pres-vocab" }, ...sl.vocab.map((v) => h("div", {}, h("dt", {}, v.word), h("dd", {}, v.def || " "))))] : null,
      sl.questions.length ? [h("h2", {}, qHead), h("ol", { class: "pres-list" }, ...sl.questions.map((x) => h("li", {}, x)))] : null);
  }
  function paintClock() {
    const tm = t(); if (!tm || !showTimer) { put(clockBox, null); clockBox.hidden = true; return; } clockBox.hidden = false; clockBox.classList.toggle("ended", tm.ended); clockBox.classList.toggle("low", !tm.ended && tm.left <= 60 && tm.running);
    put(clockBox, h("span", { class: "pres-digits", role: "timer", "aria-label": `${s().title}: ${fmtClock(tm.left)} left` }, fmtClock(tm.left)), h("span", { class: "pres-clocknote" }, tm.ended ? "Time is up" : tm.running ? "running" : tm.left === tm.total ? `${s().mins} min planned` : "paused"));
  }
  function paintStrip() {
    const ph = l.phases; const chk = timeCheck(ph, Math.max(0, i - 1), timers);
    put(stripBox, h("ol", { class: "pres-strip", "aria-label": "Lesson time check" }, ...ph.map((p, k) => { const tm = timers[p.id]; const done = tm ? Math.min(1, (tm.total - tm.left) / Math.max(1, tm.total)) : 0; const cur = slides[i].id === p.id;
        const li = h("li", { class: `pseg t-${p.type}${cur ? " cur" : ""}` }, h("button", { type: "button", "aria-current": cur ? "step" : false, "aria-label": `Go to ${p.title}, ${p.mins} minutes`, onclick: () => go(k + 1) }, h("span", { class: "pfill" }), h("span", { class: "plabel" }, `${PHASE_TYPES[p.type].mark} ${p.mins}`)));
        li.style.flexGrow = String(p.mins); li.querySelector(".pfill").style.width = `${Math.round(done * 100)}%`; return li; })),
      h("p", { class: "pres-check" }, `Time check: ${i === 0 ? chk.text : `phase ${i} of ${ph.length}. ${chk.text}`}.`));
  }
  function paintBar() {
    const tm = t(); const p = pr();
    put(bar, h("a", { class: "pbtn", href: `#/lesson/${l.id}` }, icon("left"), "Exit"), btn("Previous", () => go(i), { disabled: i === 0, "aria-label": "Previous slide" }), h("span", { class: "pres-count", role: "status" }, `Slide ${i + 1} of ${slides.length}`), btn("Next", () => go(i + 2), { disabled: i === slides.length - 1, "aria-label": "Next slide" }),
      tm ? [btn(tm.running ? "Pause" : tm.ended ? "Finished" : "Start", () => act("toggle"), { disabled: tm.ended, "aria-keyshortcuts": "Space" }), btn("+1 min", () => act("plus"), { "aria-keyshortcuts": "+" }), btn("Reset", () => act("reset")), btn(showTimer ? "Hide timer" : "Show timer", () => act("timer"), { "aria-pressed": String(showTimer), "aria-keyshortcuts": "T" })] : null,
      btn("Blank", () => act("blank"), { "aria-pressed": String(blank), "aria-keyshortcuts": "B" }), btn(document.fullscreenElement ? "Leave full screen" : "Full screen", () => act("full"), { "aria-keyshortcuts": "F" }),
      btn(p.theme === "lights" ? "Lights up: on" : "Lights up", () => act("lights"), { "aria-pressed": String(p.theme === "lights"), "aria-keyshortcuts": "L" }), btn("Options", () => { optsOpen = !optsOpen; paintPanels(); }, { "aria-expanded": String(optsOpen) }), btn("Keys", () => act("help"), { "aria-expanded": String(helpOpen) }));
  }
  function paintPanels() {
    panel.hidden = !optsOpen; help.hidden = !helpOpen; cover.hidden = !blank; slideBox.hidden = blank; stripBox.hidden = blank || !pr().strip; clockBox.hidden = blank || clockBox.hidden;
    if (optsOpen) { const p = pr(); put(panel, h("h2", {}, "Presentation options"), h("p", { class: "pres-small" }, "Kept on this device."),
      h("p", { class: "pres-small" }, "Theme"), segmented(Object.entries(THEMES), p.theme, (k) => savePrefs({ theme: k }), "Presentation theme"),
      h("p", { class: "pres-small" }, "Text size"), segmented(SCALES.map((x, n) => [String(x), ["Normal", "Large", "Larger", "Largest"][n]]), String(p.scale), (k) => savePrefs({ scale: Number(k) }), "Text size"),
      h("label", { class: "chk" }, h("input", { type: "checkbox", checked: p.dys, onchange: (e) => savePrefs({ dys: e.target.checked }) }), h("span", {}, "Dyslexia-friendly text (wide letters, open spacing, left-aligned)")),
      h("label", { class: "chk" }, h("input", { type: "checkbox", checked: p.chime, onchange: (e) => { savePrefs({ chime: e.target.checked }); if (e.target.checked) chime(); } }), h("span", {}, "Play a soft chime when a timer ends (off by default)")),
      h("label", { class: "chk" }, h("input", { type: "checkbox", checked: p.strip, onchange: (e) => savePrefs({ strip: e.target.checked }) }), h("span", {}, "Show the time-check strip")), btn("Close", () => { optsOpen = false; paintPanels(); paintBar(); })); }
    if (helpOpen) put(help, h("h2", {}, "Keyboard shortcuts"), h("dl", { class: "pres-keys" }, ...KEYS.map(([k, d]) => h("div", {}, h("dt", {}, k), h("dd", {}, d)))), btn("Close", () => { helpOpen = false; paintPanels(); paintBar(); }));
  }
  function paintAll(focus) { paintSlide(); paintClock(); paintStrip(); paintBar(); paintPanels(); if (focus) slideBox.querySelector("h1")?.focus({ preventScroll: true }); }
  function go(n, quiet) { const to = Math.min(slides.length - 1, Math.max(0, n - 1)); if (to === i && !quiet) return; i = to; warned = false; paintAll(true); say(`Slide ${i + 1} of ${slides.length}: ${s().title}${s().mins ? `, ${s().mins} minutes` : ""}.`); }
  function act(a) {
    const tm = t();
    if (a === "next") go(i + 2); else if (a === "prev") go(i); else if (a === "first") go(1); else if (a === "last") go(slides.length);
    else if (a === "toggle" && tm) { timers[s().id] = timerToggle(tm); if (timers[s().id].running && pr().chime) chime(); say(timers[s().id].running ? "Timer started." : "Timer paused."); paintClock(); paintBar(); }
    else if (a === "plus" && tm) { timers[s().id] = timerPlus(tm); warned = false; say("One minute added."); paintClock(); paintBar(); paintStrip(); }
    else if (a === "reset" && tm) { timers[s().id] = timerReset(tm); warned = false; say("Timer reset."); paintClock(); paintBar(); paintStrip(); }
    else if (a === "timer") { showTimer = !showTimer; say(showTimer ? "Timer shown." : "Timer hidden."); paintClock(); paintBar(); }
    else if (a === "blank") { blank = !blank; say(blank ? "Screen blanked." : "Slide shown."); paintPanels(); paintBar(); }
    else if (a === "full") { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => say("This browser would not go full screen.")); }
    else if (a === "lights") { savePrefs({ theme: pr().theme === "lights" ? "paper" : "lights" }); say(pr().theme === "lights" ? "Lights up theme on." : "Paper theme on."); paintBar(); }
    else if (a === "help") { helpOpen = !helpOpen; paintPanels(); paintBar(); }
    else if (a === "exit") { if (document.fullscreenElement) document.exitFullscreen?.(); ctx.go(`#/lesson/${l.id}`); }
  }
  const onKey = (e) => {
    if (!root.isConnected) { document.removeEventListener("keydown", onKey); return; }
    if (e.target.closest?.("input, select, textarea")) return; const a = keyAction(e); if (!a) return;
    if (a === "toggle" && e.target.closest?.("button, a")) return; // Space on a focused button presses it
    e.preventDefault(); act(a);
  };
  document.addEventListener("keydown", onKey);
  const tick = setInterval(() => {
    if (!root.isConnected) { clearInterval(tick); return; } const now = Date.now(); const dt = (now - last) / 1000; last = now; const tm = t(); if (!tm?.running) return;
    const was = tm.left; timers[s().id] = timerTick(tm, dt); const nx = timers[s().id];
    if (!warned && was > 60 && nx.left <= 60 && tm.total > 120) { warned = true; say("One minute left."); }
    if (nx.ended) { say(`Time is up for ${s().title}.`); if (pr().chime) chime(); paintBar(); }
    if (Math.ceil(was) !== Math.ceil(nx.left) || nx.ended) { paintClock(); if (Math.ceil(nx.left) % 15 === 0 || nx.ended) paintStrip(); }
  }, 250);
  root.append(bar, panel, help, cover, h("div", { class: "pres-main" }, slideBox, clockBox), stripBox); applyLook(); paintAll(false);
  return root;
}
