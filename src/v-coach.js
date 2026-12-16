// Lesson Coach view: strengths and things to consider for one lesson, each tied to a part of the plan, with one-click fixes.
import { ctx } from "./ctx.js";
import { h, icon, put, title, pencil, notice } from "./ui.js";
import { notFound } from "./v-lesson.js";
import { coachReview, applyFix } from "./coach.js";
import { today } from "./util.js";

export function viewCoach(id) {
  const l = ctx.data.lessons.find((x) => x.id === id); if (!l) return notFound("lesson");
  const root = h("div", { class: "view coach" }); let undo = null; let msg = null;
  const env = () => ({ lessons: ctx.data.lessons, today: today(), cls: ctx.data.classes.find((c) => c.id === l.classId) });
  function paint() {
    const r = coachReview(l, env());
    put(root, h("p", { class: "eyebrow" }, "Lesson Coach"), title("A second pair of ", pencil("eyes")), h("p", { class: "lede" }, l.title),
      notice("soft", h("p", {}, h("strong", {}, "Prompts, not a judgement. "), "The Coach compares this plan with well-known, evidence-informed teaching ideas using built-in rules on this device. It is not a generative AI, it cannot see your pupils, and you may have good reasons to do things differently. Use what helps and ignore the rest.")),
      h("p", { class: "muted" }, r.headline), msg ? h("div", { role: "status", class: "flashmsg" }, notice("soft", msg, undo ? [" ", h("button", { class: "btn ghost small", type: "button", onclick: () => { const prev = JSON.parse(undo); for (const k of Object.keys(l)) delete l[k]; Object.assign(l, prev); undo = null; msg = "Restored the plan as it was."; ctx.commit(ctx.data); ctx.say(msg); paint(); } }, "Undo")] : null)) : h("div", { role: "status", class: "flashmsg" }),
      h("div", { class: "actions noprint" }, h("a", { class: "btn ghost", href: `#/lesson/${l.id}` }, icon("left"), "Back to the lesson")),
      h("div", { class: "grid2 coachcols" },
        h("section", { class: "card", "aria-labelledby": "co-s" }, h("h2", { id: "co-s" }, "Strengths"), r.strengths.length ? h("ul", { class: "plain coachlist" }, ...r.strengths.map((s) => h("li", {}, h("span", { class: "cmark", "aria-hidden": "true" }, icon("check")), h("div", {}, h("strong", {}, s.principle), h("p", { class: "small" }, s.text), h("p", { class: "muted small" }, `In the plan: ${s.where}`))))) : h("p", { class: "muted" }, "Nothing stands out yet. Try the suggestions and review again.")),
        h("section", { class: "card", "aria-labelledby": "co-c" }, h("h2", { id: "co-c" }, "Things to consider"), r.considerations.length ? h("ul", { class: "plain coachlist" }, ...r.considerations.map((c) => h("li", {}, h("span", { class: "cmark cmark-ask", "aria-hidden": "true" }, icon("spark")), h("div", {}, h("strong", {}, c.title), h("p", { class: "small" }, c.detail), h("p", { class: "muted small" }, `${c.principle} · look at: ${c.where}`),
          c.fix ? h("button", { class: "btn small amber", type: "button", onclick: () => { const before = JSON.stringify(l); const out = applyFix(l, c.fix, env()); if (out.changed) { undo = before; Object.assign(l, out.lesson); l.updated = today(); ctx.commit(ctx.data); } msg = out.message; ctx.say(out.message); paint(); root.querySelector("#co-c")?.focus?.(); } }, "Apply this suggestion", h("span", { class: "sr" }, `: ${c.fix.label}`)) : h("p", { class: "muted small" }, "No one-click fix: this one is for you to decide."),
          c.fix ? h("p", { class: "muted small" }, c.fix.label) : null)))) : h("p", { class: "muted" }, "No prompts this time. A different pair of eyes, such as a colleague, is always worth having too."))),
      h("p", { class: "muted small" }, "Principles used: review of prior learning, small steps, frequent questioning, modelling, guided practice before independence, checking every pupil, a high success rate, spaced retrieval, cognitive load, talk and activity balance, assessment matched to the objective, access for the class and a protected close. Phrased in our own words."));
  }
  paint(); return root;
}
