// Scaffold: routing, the sidebar and bottom navigation, the example teacher, and the shell.
import { ctx } from "./ctx.js";
import { load, save } from "./store.js";
import { newData, isEmpty } from "./core.js";
import { buildExample } from "./demo.js";
import { today } from "./util.js";
import { h, icon, put, title, pencil } from "./ui.js";
import { applyTheme, setTheme } from "./theme.js";
import { initMotion } from "./motion.js";
import { viewHome } from "./v-home.js";
import { viewPlan } from "./v-plan.js";
import { viewLesson } from "./v-lesson.js";
import { viewLessons, viewReflect } from "./v-lessons.js";
import { viewAdapt } from "./v-adapt.js";
import { viewBank, viewExit, viewStarter } from "./v-questions.js";
import { viewWeek } from "./v-week.js";
import { viewUnits, viewUnit } from "./v-units.js";
import { viewPrint } from "./v-print.js";
import { viewAbout } from "./v-about.js";
import { viewYou } from "./v-you.js";
import { viewPresent } from "./v-present.js";
import { viewCoach } from "./v-coach.js";
import { viewFrameworks, viewFramework } from "./v-curriculum.js";
import { viewPractice, viewShow, printSheet, printAnswers, printWordSearch } from "./v-practice.js";
import { viewClasses, viewClass } from "./v-classes.js";
import { viewShare, viewImport } from "./v-share.js";
import { openPalette, showShortcuts, startTour, isOpen } from "./dialogs.js";

const $ = (id) => document.getElementById(id);
const NAV = [["#/", "Home", "home"], ["#/plan", "Plan", "plan"], ["#/lessons", "Lessons", "lessons"], ["#/adapt", "Adapt", "adapt"], ["#/week", "Week", "week"], ["#/classes", "Classes", "classes", true], ["#/practice", "Practice", "practice", true], ["#/curriculum", "Curriculum", "curriculum", true], ["#/questions", "Questions", "questions", true], ["#/units", "Units", "units", true], ["#/you", "Settings", "you", true], ["#/about", "About", "about", true]];

ctx.data = load();
ctx.commit = (d) => { ctx.data = d; save(d); };
ctx.say = (m) => { const l = $("live"); l.textContent = ""; setTimeout(() => (l.textContent = m), 30); };
ctx.go = (hash) => { if (location.hash === hash) render(true); else location.hash = hash; };
ctx.refresh = () => render(false);

function loadExample() { ctx.commit(buildExample(today())); ctx.flash = "Example loaded: everything here belongs to an invented teacher."; ctx.go("#/"); }
function startFresh() { ctx.commit({ ...newData(), prefs: ctx.data.prefs }); ctx.flash = "Started fresh."; ctx.go("#/"); }

function viewMore() {
  return h("div", { class: "view" }, h("p", { class: "eyebrow" }, "More"), title("More from ", pencil("Scaffold")), h("ul", { class: "plain morelist" }, ...NAV.filter((n) => n[3]).map(([href, label, , , ]) => h("li", {}, h("a", { class: "qcard card", href }, h("span", { class: "qic" }, icon(href)), h("strong", {}, { "#/classes": "Classes, groups and seating", "#/practice": "Practice sheets", "#/curriculum": "Curriculum and coverage", "#/questions": "Questions and exit tickets", "#/units": "Unit planner", "#/you": "Settings and backup", "#/about": "About and privacy" }[href] ?? label))))));
}
function route() {
  const p = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent); const [a, b, c] = p; const R = (view, nav, t) => ({ view, nav, title: t });
  if (!a) return R(() => viewHome(loadExample), "home", "Home");
  if (a === "plan") return R(viewPlan, "plan", "Plan a lesson");
  if (a === "lessons") return R(viewLessons, "lessons", "My lessons");
  if (a === "lesson") return c === "reflect" ? R(() => viewReflect(b), "lessons", "Reflection") : c === "coach" ? R(() => viewCoach(b), "lessons", "Lesson Coach") : c === "share" ? R(() => viewShare(b), "lessons", "Share and connect") : R(() => viewLesson(b), "lessons", "Lesson");
  if (a === "present") return R(() => viewPresent(b), "lessons", "Present");
  if (a === "curriculum") return b ? R(() => viewFramework(b), "curriculum", "Curriculum") : R(viewFrameworks, "curriculum", "Curriculum");
  if (a === "classes") return b ? R(() => viewClass(b), "classes", "Class") : R(viewClasses, "classes", "Classes");
  if (a === "practice") return b === "show" ? R(() => viewShow(c), "practice", "Practice slideshow") : R(() => viewPractice(b), "practice", "Practice");
  if (a === "import") return b === "rally" && c ? R(() => viewImport(null, c), "lessons", "Import a Rally quiz") : R(() => viewImport(b), "lessons", "Import a lesson");
  if (a === "adapt") return R(viewAdapt, "adapt", "Differentiate a text");
  if (a === "questions") return b === "exit" ? R(viewExit, "questions", "Exit tickets") : b === "starter" ? R(viewStarter, "questions", "Retrieval starters") : R(viewBank, "questions", "Question bank");
  if (a === "week") return R(viewWeek, "week", "Week planner");
  if (a === "units") return b ? R(() => viewUnit(b), "units", "Unit") : R(viewUnits, "units", "Units");
  if (a === "print") return ["sheet", "answers", "wordsearch"].includes(b) ? R(() => ({ sheet: printSheet, answers: printAnswers, wordsearch: printWordSearch })[b](c), "practice", "Print") : R(() => viewPrint(b, c, p[3]), "lessons", "Print");
  if (a === "more") return R(viewMore, "more", "More");
  if (a === "about") return R(viewAbout, "about", "About");
  if (a === "you") return R(() => viewYou({ loadExample, startFresh }), "you", "Settings");
  return R(() => h("div", { class: "view" }, title("Not ", pencil("here")), h("p", { class: "lede" }, "That page does not exist."), h("a", { class: "btn", href: "#/" }, "Go home")), "home", "Not found");
}
function paintChrome(active) {
  put($("nav"), ...NAV.map(([href, label, k, sec]) => h("li", { class: sec ? "sec" : "" }, h("a", { href, class: "navitem", "aria-current": active === k ? "page" : false }, h("span", { class: "nav-i" }, icon(href)), h("span", { class: "nav-l" }, label)))),
    h("li", { class: "morelink" }, h("a", { href: "#/more", class: "navitem", "aria-current": ["more", "questions", "units", "you", "about", "classes", "practice", "curriculum"].includes(active) ? "page" : false }, h("span", { class: "nav-i" }, icon("#/more")), h("span", { class: "nav-l" }, "More"))));
}
function banner() {
  if (!ctx.data.meta.example) return null;
  return h("div", { class: "notice soft banner" }, h("p", {}, h("strong", {}, "You are exploring an example. "), "Ms Rivers and everything here is invented."), h("button", { class: "btn small", type: "button", onclick: () => { if (confirm("Clear the example and begin with your own planner?")) startFresh(); } }, "Begin with my own"));
}
function render(focus = true) {
  const r = route(); const main = $("main"); const y = window.scrollY;
  const flash = ctx.flash ? h("div", { class: "notice soft", role: "status" }, ctx.flash) : null; ctx.flash = "";
  document.body.dataset.route = r.nav; document.body.classList.toggle("printing", location.hash.startsWith("#/print/")); document.body.classList.toggle("presenting", /^#\/(present\/|practice\/show\/)/.test(location.hash));
  put(main, flash, banner(), r.view());
  paintChrome(r.nav); document.title = `${r.title} · Scaffold`;
  if (focus) { (main.querySelector("h1") ?? main).focus({ preventScroll: true }); window.scrollTo(0, 0); } else window.scrollTo(0, y);
}
// ---- keyboard: command palette and shortcuts
function commands() {
  const pages = [["#/", "Home"], ["#/plan", "Plan a lesson"], ["#/lessons", "My lessons"], ["#/adapt", "Differentiate a text"], ["#/week", "Week planner"], ["#/classes", "Classes, groups and seating"], ["#/practice", "Practice sheets"], ["#/curriculum", "Curriculum and coverage"], ["#/questions", "Question bank"], ["#/questions/exit", "Exit tickets"], ["#/questions/starter", "Retrieval starters"], ["#/units", "Unit planner"], ["#/import", "Import a shared lesson"], ["#/you", "Settings and backup"], ["#/about", "About and privacy"]].map(([hash, label]) => ({ label: "Go to " + label, hint: "page", run: () => ctx.go(hash) }));
  const ls = ctx.data.lessons.filter((l) => !l.archived).flatMap((l) => [{ label: "Open lesson: " + l.title, hint: "lesson", run: () => ctx.go("#/lesson/" + l.id) }, { label: "Present: " + l.title, hint: "start Present mode", run: () => ctx.go("#/present/" + l.id) }, { label: "Lesson Coach: " + l.title, hint: "review the plan", run: () => ctx.go("#/lesson/" + l.id + "/coach") }, { label: "Share: " + l.title, hint: "link, Rally, Feedforward", run: () => ctx.go("#/lesson/" + l.id + "/share") }]);
  const more = [{ label: "Keyboard shortcuts", hint: "help", run: showShortcuts }, { label: "Take the tour", hint: "help", run: startTour }, { label: "Theme: Paper", hint: "look", run: () => { setTheme("paper"); ctx.say("Paper theme on."); } }, { label: "Theme: Slate (dark)", hint: "look", run: () => { setTheme("slate"); ctx.say("Slate theme on."); } }, { label: "Theme: High contrast", hint: "look", run: () => { setTheme("contrast"); ctx.say("High contrast theme on."); } }];
  return [...pages, ...ls, ...more];
}
let gPending = false;
addEventListener("keydown", (e) => {
  if (isOpen() || e.defaultPrevented) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openPalette(commands()); return; }
  if (e.ctrlKey || e.metaKey || e.altKey || location.hash.startsWith("#/present/") || location.hash.startsWith("#/practice/show/") || e.target.closest?.("input, select, textarea, [contenteditable]")) return;
  if (e.key === "?") { e.preventDefault(); showShortcuts(); return; }
  if (gPending) { gPending = false; const to = { h: "#/", p: "#/plan", l: "#/lessons", w: "#/week" }[e.key.toLowerCase()]; if (to) { e.preventDefault(); ctx.go(to); } return; }
  if (e.key === "g") { gPending = true; setTimeout(() => (gPending = false), 1200); }
});
applyTheme(); initMotion();
if ("serviceWorker" in navigator && (location.protocol === "https:" || ["127.0.0.1", "localhost"].includes(location.hostname))) navigator.serviceWorker.register("sw.js").catch(() => {});
addEventListener("hashchange", () => render(true));
render(true);
