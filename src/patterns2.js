// Further lesson structures. Original wording. Phase shares of each pattern add up to 1.
const ph = (type, title, frac, extra = {}) => ({ type, title, frac, ...extra });
const ALL = ["english", "maths", "science", "history", "geography", "computing", "art", "music", "pe", "mfl", "re", "pshe", "drama", "dt", "other"];
const CORE = ["english", "maths", "science", "history", "geography", "computing", "mfl", "re", "other"];

export const EXTRA_PATTERNS = [
  { id: "jigsaw", name: "Expert jigsaw", blurb: "Each pupil becomes expert in one part, then teaches it to a mixed group. Needs groups of three or more.", use: CORE, minGroup: 6, phases: [
    ph("starter", "Retrieval starter", 0.1), ph("input", "Frame the big picture", 0.12), ph("independent", "Expert groups master one part", 0.28, { t: ["Give each expert group one part of {topic} and a checklist of what a teacher of it must be able to say."] }),
    ph("discussion", "Home groups: teach each other", 0.3, { t: ["Pupils return to mixed groups and teach their part in two minutes each, while the others take notes."] }), ph("plenary", "Individual check", 0.2)] },
  { id: "flipped-follow", name: "Flipped follow-up", blurb: "Pupils met the idea beforehand. The lesson goes straight to questions, misconceptions and application.", use: CORE, phases: [
    ph("starter", "Quiz on the pre-learning", 0.15, { t: ["Open with five quick questions on what pupils were asked to read or watch, to show who prepared."] }), ph("input", "Address what went wrong", 0.15),
    ph("guided", "Apply with support", 0.25), ph("independent", "Apply alone", 0.3), ph("plenary", "Exit ticket", 0.15)] },
  { id: "station-rotation", name: "Rotation with a teacher table", blurb: "Three rotations: teacher-led, independent practice, and a hands-on or digital task.", use: CORE, phases: [
    ph("starter", "Whole-class retrieval", 0.1), ph("guided", "Rotation one", 0.23), ph("guided", "Rotation two", 0.23), ph("independent", "Rotation three", 0.23), ph("plenary", "Whole-class wrap-up", 0.21)] },
  { id: "socratic", name: "Structured discussion", blurb: "A prepared question set and sentence stems lead a whole-class conversation that everyone joins.", use: ["english", "history", "re", "pshe", "science", "geography", "other"], phases: [
    ph("starter", "Individual thinking time", 0.12), ph("input", "Set the ground rules and the question", 0.12), ph("discussion", "Pairs, then fours, then whole class", 0.4, { t: ["Hand out stems: “I agree because…”, “I see it differently because…”, “Can you say more about…”."] }),
    ph("independent", "Write your considered view", 0.24), ph("plenary", "What changed my mind?", 0.12)] },
  { id: "spiral-review", name: "Spaced and mixed review", blurb: "A lesson built from questions across several topics to strengthen long-term recall.", use: ALL.filter((s) => !["pe", "music", "art", "drama"].includes(s)), phases: [
    ph("starter", "Mixed quiz", 0.3), ph("guided", "Go over what slipped", 0.25), ph("independent", "Targeted practice on the gaps", 0.33), ph("plenary", "Plan the next review", 0.12)] },
  { id: "error-analysis", name: "Error analysis", blurb: "Pupils spot, explain and repair mistakes in worked answers, then write their own.", use: ["maths", "science", "english", "computing", "other"], phases: [
    ph("starter", "Spot the mistake", 0.14), ph("input", "How errors happen", 0.14), ph("guided", "Fix and explain together", 0.22), ph("independent", "Repair a set of answers", 0.3), ph("discussion", "Write a trap for a partner", 0.1), ph("plenary", "Exit ticket", 0.1)] },
  { id: "compare-contrast", name: "Compare and contrast", blurb: "Two examples side by side. Pupils name what is the same, what differs and why it matters.", use: ["english", "history", "geography", "science", "re", "art", "music", "other"], phases: [
    ph("starter", "Look closely", 0.12), ph("input", "Introduce the pair and the frame", 0.15), ph("independent", "Fill the comparison grid", 0.3), ph("discussion", "Why does the difference matter?", 0.2), ph("independent", "Write a comparison paragraph", 0.13), ph("plenary", "Exit ticket", 0.1)] },
  { id: "model-text-edit", name: "Edit a model, then write", blurb: "Pupils improve a flawed model before drafting their own.", use: ["english", "history", "re", "mfl", "other"], phases: [
    ph("starter", "Spot the weak sentence", 0.1), ph("input", "Annotate a strong model", 0.15), ph("guided", "Improve the flawed model together", 0.2), ph("independent", "Draft", 0.35), ph("discussion", "Swap and give kind, specific feedback", 0.12), ph("plenary", "One improvement to make next", 0.08)] },
  { id: "inquiry-investigation", name: "Fair test investigation", blurb: "Plan, predict, carry out and evaluate a controlled investigation.", use: ["science", "dt", "geography", "other"], needs: "practical", phases: [
    ph("starter", "Variables recap", 0.1), ph("input", "Pose the question and plan the test", 0.2), ph("practical", "Carry out and record", 0.3), ph("independent", "Process the results", 0.2), ph("discussion", "Evaluate: how could we trust it more?", 0.12), ph("plenary", "Exit ticket", 0.08)] },
  { id: "vocab-first", name: "Words first", blurb: "Teach the key vocabulary explicitly before it is needed, with frequent oral rehearsal.", use: ["english", "science", "history", "geography", "mfl", "computing", "re", "other"], phases: [
    ph("starter", "Retrieval of earlier words", 0.12), ph("input", "Introduce the new words", 0.2, { t: ["Say it, pupils say it, then give a plain meaning, an example and a non-example."] }), ph("guided", "Use the words in speech", 0.25), ph("independent", "Use the words in writing", 0.3), ph("plenary", "Word check", 0.13)] },
  { id: "mastery-check", name: "Teach, check, reteach", blurb: "A tight loop of teaching, checking understanding and reteaching to a small group while others stretch.", use: CORE, phases: [
    ph("starter", "Retrieval starter", 0.1), ph("input", "Teach a small step", 0.15), ph("guided", "Check for understanding", 0.2), ph("independent", "Independent practice; reteach a small group", 0.4), ph("plenary", "Exit ticket", 0.15)] },
  { id: "project-checkpoint", name: "Project checkpoint", blurb: "A work-in-progress lesson with a mini-lesson, a set goal, working time and a peer check.", use: ["dt", "art", "computing", "english", "science", "geography", "drama", "music", "other"], phases: [
    ph("starter", "Where am I? Set today's goal", 0.1), ph("input", "Mini-lesson on one skill", 0.15), ph("practical", "Work on the project", 0.5), ph("discussion", "Peer check against the criteria", 0.15), ph("plenary", "Plan the next step", 0.1)] },
];
