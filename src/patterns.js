// Built-in lesson structures. Each pattern is a sequence of phases with a share of the time, and the prompts a teacher might use.
// Placeholders: {topic} {obj} {term} {term2} {model} {task} {stim} {evidence} {misc} {subject}. Original wording; not curriculum text.
// No DOM, no storage.

// Phase kinds. `talk` is how much of that time is typically teacher talk, used by the lesson-balance meter.
export const PHASE_TYPES = {
  starter: { label: "Starter / retrieval", talk: 0.25, mark: "S" },
  input: { label: "Teacher input", talk: 0.85, mark: "T" },
  guided: { label: "Guided practice", talk: 0.45, mark: "G" },
  independent: { label: "Independent task", talk: 0.1, mark: "I" },
  discussion: { label: "Talk and discussion", talk: 0.2, mark: "D" },
  practical: { label: "Practical / making", talk: 0.15, mark: "P" },
  plenary: { label: "Plenary / exit ticket", talk: 0.35, mark: "E" },
};
export const PHASE_TYPE_IDS = Object.keys(PHASE_TYPES);

// generic prompts for each kind of phase (a pattern adds its own on top)
export const GENERIC = {
  starter: {
    t: ["Display {stim}. Say: “You have three minutes. Write down everything you remember about {topic}.”", "Run a low-stakes quiz: five questions, mini whiteboards up together on your signal. Revisit anything fewer than three-quarters of the room get right.", "Ask: “What is one word you would use for {topic}? Tell your partner why.” Take two or three answers.", "Have a ‘do now’ on the board as pupils enter, so the start needs no instructions and no talking.", "Spiral back: include one question from a lesson a fortnight ago and one from last term, not only from last lesson."],
    p: ["Pupils answer from memory first, then check and correct in a different colour.", "Pupils write in silence, then compare with a partner.", "Pupils answer on whiteboards and hold them up together."],
  },
  input: {
    t: ["Share the objective: “Today we are learning to {obj}.” Link it to what pupils already know about {topic}.", "Present {model}. Think aloud: “First I notice… so I decide… because…”", "Introduce {term} and {term2}: say each word, pupils repeat it, then give a plain meaning and an example.", "Check as you go: “Show me on your whiteboard…” before moving on. Aim for only a few minutes of talk before pupils do something.", "Name the common trap before pupils meet it: “{misc}”", "Ask: “What do you notice? What is the same, and what is different?” Take answers before you explain."],
    p: ["Pupils listen and respond on whiteboards, noting key words.", "Pupils annotate their own copy as you go.", "Pupils give a signal (thumb, whiteboard) to show they have followed each step."],
  },
  guided: {
    t: ["Work through a second example together, with pupils doing more of the thinking: “You tell me the next step.”", "Use cold calling so everyone takes part: pose the question, pause, then name a pupil.", "Circulate and prompt with questions rather than answers: “What would you try first? What does {term} tell you here?”", "Fade the support: first example fully modelled, second with a step missing, third mostly pupil-led.", "Stop the class to share one good idea you have seen and one misconception worth fixing."],
    p: ["Pupils work in pairs on shared examples, talking through each step.", "Pupils attempt the step, check with a partner, then compare with yours.", "Pupils complete the missing steps and explain them aloud to a partner."],
  },
  independent: {
    t: ["Set the task: {task}. Say how long they have and what finished looks like, then stay quiet for the first two minutes so everyone starts.", "Circulate on a planned route: begin with pupils who need most support, check the rest, then stretch those who are ready.", "Keep the success criteria visible and refer back: “You are on track if you can…”", "Pull two or three pupils together for a short, focused mini-input while the others carry on.", "Hold back from helping at once: wait ten seconds, then ask a question that moves the pupil on."],
    p: ["Pupils complete {task} independently, using the success criteria to check their work.", "Pupils attempt the task, then self-check against the success criteria.", "Pupils work in silence for the first ten minutes, then may confer."],
  },
  discussion: {
    t: ["Pose the question and give thinking time before talk: “Think for 30 seconds, then tell your partner.”", "Set clear talk roles: one speaks, one listens and then summarises, then swap.", "Put sentence stems on the board: “I think … because …”, “I agree with … because …”, “Another way to see it is …”", "Listen in and choose two or three ideas to share, naming the thinking rather than the pupil.", "Ask pupils to build on each other: “Who can add to that? Who sees it differently?”"],
    p: ["Pupils talk in pairs or threes, then share one idea with the class.", "Pupils record one point on which they changed their mind.", "Pupils agree a group answer and choose a spokesperson."],
  },
  practical: {
    t: ["Demonstrate the safe method once, then check pupils can say the first two steps back to you before they begin.", "Give clear roles in each group (manager, equipment, recorder, speaker) and a time check at the halfway point.", "Circulate and ask: “What are you noticing? What do you expect next? Why?” rather than telling.", "Agree a firm stop signal and a clear-up routine, and rehearse it."],
    p: ["Pupils carry out the practical task in groups, recording what they see, hear or make.", "Pupils record observations as they work and note one question that comes up."],
  },
  plenary: {
    t: ["Run an exit ticket of two or three questions on {topic} and collect or scan the answers.", "Return to the objective: “Show me with fingers, one to four, how confident you are that you can {obj}.” Ask one pupil to explain their number.", "Ask pupils to teach a partner the key idea in thirty seconds, using {term}.", "Pose one challenge for next lesson and say how this learning will be used again.", "Ask: “What is one thing you were unsure about at the start that you are surer about now?”"],
    p: ["Pupils complete the exit ticket silently.", "Pupils give a confidence check and say why.", "Pupils write one sentence that sums up the lesson, using {term}."],
  },
};

const ph = (type, title, frac, extra = {}) => ({ type, title, frac, ...extra });
const ALL = ["english", "maths", "science", "history", "geography", "computing", "art", "music", "pe", "mfl", "re", "pshe", "drama", "dt", "other"];

import { EXTRA_PATTERNS } from "./patterns2.js";
export const BASE_PATTERNS = [
  { id: "iwy", name: "I do, we do, you do", blurb: "Model it, practise it together, then try it alone. A dependable structure for new content.", use: ["english", "maths", "science", "history", "geography", "computing", "art", "mfl", "re", "dt", "other"], phases: [
    ph("starter", "Retrieval starter", 0.12), ph("input", "Model it (I do)", 0.25, { t: ["Write out {model} in full and say why each step is taken, not only what it is."] }),
    ph("guided", "Practise together (we do)", 0.25), ph("independent", "Try it yourself (you do)", 0.28), ph("plenary", "Plenary and exit ticket", 0.1)] },
  { id: "retrieval-led", name: "Retrieval first, then apply", blurb: "A longer retrieval start strengthens memory, with short input and most of the time spent using the idea.", use: ALL, phases: [
    ph("starter", "Retrieval practice", 0.2, { t: ["Mix in old and new: three questions from this week, two from earlier in the term."] }), ph("input", "Short input", 0.18),
    ph("independent", "Apply it", 0.38), ph("discussion", "Compare and discuss", 0.12), ph("plenary", "Exit ticket", 0.12)] },
  { id: "enquiry", name: "Enquiry question", blurb: "A big question drives the lesson. Pupils gather evidence, then reach and defend a view.", use: ["history", "geography", "re", "pshe", "science", "english", "other"], phases: [
    ph("starter", "Hook: a puzzle to look at", 0.1, { t: ["Show {stim} and ask only: “What do you notice? What do you wonder?”"] }), ph("input", "Introduce the enquiry question", 0.15),
    ph("independent", "Investigate the evidence", 0.35, { t: ["Give each pair {evidence} and a note-taking frame: what it says, what it suggests, what it cannot tell us."] }), ph("discussion", "Share and challenge", 0.2), ph("plenary", "Answer the question", 0.2, { t: ["Pupils write a short answer to the enquiry question and give one reason and one piece of evidence."] })] },
  { id: "worked-example", name: "Worked examples, fading support", blurb: "Full worked example, then examples with steps removed, then independent practice with fluency and reasoning.", use: ["maths", "computing", "science", "dt", "other"], phases: [
    ph("starter", "Retrieval starter", 0.12, { t: ["Include a question on the earlier skill this lesson builds on."] }), ph("input", "Worked example", 0.2, { t: ["Show a worked example with one deliberate error and ask pupils to find it before you correct it."] }),
    ph("guided", "Faded examples", 0.25), ph("independent", "Fluency, then reasoning", 0.32, { t: ["Order the task so that fluency questions come first and reasoning or problem solving come later."] }), ph("plenary", "Check and exit ticket", 0.11)] },
  { id: "cpa", name: "Concrete, pictorial, abstract", blurb: "Start with objects, move to pictures, finish with the written method.", use: ["maths", "science", "dt", "other"], phases: [
    ph("starter", "Retrieval starter", 0.1), ph("practical", "Concrete: handle it", 0.25, { t: ["Pupils build or arrange the idea with equipment before any symbols appear."] }), ph("guided", "Pictorial: draw it", 0.2),
    ph("independent", "Abstract: write it", 0.33), ph("plenary", "Explain it back", 0.12)] },
  { id: "problem-first", name: "Problem first, then explain", blurb: "Pupils struggle productively with a problem before you teach the method that unlocks it.", use: ["maths", "computing", "science", "dt", "other"], phases: [
    ph("starter", "Quick retrieval", 0.1), ph("independent", "Try the problem cold", 0.25, { t: ["Give the problem with no method. Say: “I expect this to feel hard. Have a go and note where you get stuck.”"] }), ph("input", "Unpack the strategy", 0.2),
    ph("independent", "Return to the problem", 0.27), ph("plenary", "Reflect and exit ticket", 0.18)] },
  { id: "diagnostic", name: "Misconception first", blurb: "Open with a diagnostic question, teach straight at the common errors, then practise.", use: ALL.filter((s) => !["pe", "music", "art", "drama"].includes(s)), phases: [
    ph("starter", "Diagnostic question", 0.15, { t: ["Ask a hinge question where each wrong answer points to a specific misconception, and scan the room for the pattern."] }), ph("input", "Teach to the misconceptions", 0.22),
    ph("guided", "Practise with contrasts", 0.2), ph("independent", "Independent practice", 0.28), ph("plenary", "Re-ask the question", 0.15, { t: ["Ask the opening question again and see how many answers have changed."] })] },
  { id: "predict-observe-explain", name: "Predict, observe, explain", blurb: "A practical lesson with a prediction before and an explanation after.", use: ["science", "dt", "geography", "other"], needs: "practical", phases: [
    ph("starter", "Retrieval and prediction", 0.12, { t: ["Ask pupils to predict the outcome and write down why before any equipment appears."] }), ph("input", "Set up and safety", 0.12),
    ph("practical", "Investigate", 0.38), ph("discussion", "Explain the results", 0.2), ph("plenary", "Exit ticket", 0.18)] },
  { id: "writing-workshop", name: "Writing workshop", blurb: "Read a model, write together, write alone, then edit.", use: ["english", "mfl", "history", "re"], phases: [
    ph("starter", "Sentence play and retrieval", 0.12), ph("input", "Read and unpick a model", 0.2, { t: ["Highlight three features of the model that pupils will borrow, and ask why each works."] }),
    ph("guided", "Shared writing", 0.18, { t: ["Compose a paragraph together, saying your choices aloud as you write."] }), ph("independent", "Write independently", 0.35), ph("plenary", "Edit and peer review", 0.15, { t: ["Pupils check their writing against two agreed criteria and make one improvement."] })] },
  { id: "reading-journey", name: "Read, question, respond", blurb: "Preview, read closely with questions, then write or talk a response.", use: ["english", "mfl", "history", "re", "other"], phases: [
    ph("starter", "Retrieval and prediction", 0.1), ph("input", "Preview and read aloud", 0.15, { t: ["Read the first section aloud, modelling expression and fluency, pausing at one hard word."] }),
    ph("guided", "Close reading with questions", 0.25, { t: ["Use a ladder of questions: retrieve, infer, then explain the writer's choices."] }), ph("independent", "Written response", 0.3), ph("discussion", "Talk about the text", 0.1), ph("plenary", "Exit ticket", 0.1)] },
  { id: "debate", name: "Discussion and debate", blurb: "A stimulus, structured talk, then a written reflection. Good for contested questions.", use: ["history", "geography", "re", "pshe", "english", "drama", "other"], phases: [
    ph("starter", "Retrieval and stimulus", 0.12), ph("input", "Set the question and the rules of talk", 0.13), ph("discussion", "Structured discussion", 0.32, { t: ["Use an agreed structure such as four corners, line debate or paired talk, and keep ground rules visible."] }),
    ph("independent", "Write a reasoned view", 0.28), ph("plenary", "Reflect on how views changed", 0.15)] },
  { id: "read-change-make", name: "Read, change, make", blurb: "Read and predict a program, change it, then make something new.", use: ["computing"], phases: [
    ph("starter", "Retrieval and predict", 0.12), ph("input", "Read and trace the code", 0.18, { t: ["Show a short program and ask pupils to predict its output before you run it."] }), ph("guided", "Change it", 0.22),
    ph("independent", "Make your own", 0.35), ph("plenary", "Debug and exit ticket", 0.13)] },
  { id: "studio", name: "Look, model, make, critique", blurb: "Look at a work, learn a technique, make, then discuss what worked.", use: ["art", "dt", "music", "drama", "english"], phases: [
    ph("starter", "Look closely", 0.1, { t: ["Show a work and ask pupils to describe it using three key words before they interpret it."] }), ph("input", "Demonstrate the technique", 0.15),
    ph("practical", "Make", 0.5, { t: ["Set a short first task (five minutes) so everyone starts with something achievable."] }), ph("discussion", "Critique and gallery", 0.15), ph("plenary", "Evaluate and reflect", 0.1)] },
  { id: "pe-skills", name: "Warm up, skill, game, cool down", blurb: "A classic physical lesson: prepare, practise a skill, use it in a game, recover.", use: ["pe"], phases: [
    ph("starter", "Warm-up", 0.15, { t: ["Choose a warm-up that rehearses the movements used later, with a short active game."] }), ph("input", "Introduce the skill", 0.12, { t: ["Demonstrate the skill with two or three coaching points, and let pupils try it straight away."] }),
    ph("guided", "Skill practice", 0.25), ph("practical", "Small-sided game", 0.38), ph("plenary", "Cool-down and reflect", 0.1)] },
  { id: "rehearse-perform", name: "Rehearse, refine, perform", blurb: "Warm up, learn the material, rehearse in groups, share, and give feedback.", use: ["music", "drama", "pe", "pshe", "mfl"], phases: [
    ph("starter", "Warm-up", 0.12), ph("input", "Introduce the material", 0.15), ph("practical", "Group rehearsal", 0.33), ph("discussion", "Feedback and refine", 0.15), ph("practical", "Perform", 0.15), ph("plenary", "Reflect", 0.1)] },
  { id: "ppp", name: "Present, practise, produce", blurb: "Meet the language, practise it with support, then use it more freely.", use: ["mfl"], phases: [
    ph("starter", "Retrieve earlier vocabulary", 0.12), ph("input", "Present the new language", 0.2, { t: ["Say, show and repeat: introduce each item with a picture, a gesture and chorusing."] }), ph("guided", "Controlled practice", 0.25),
    ph("independent", "Freer production", 0.28), ph("plenary", "Quick-fire check", 0.15)] },
  { id: "listening-led", name: "Listen, speak, write", blurb: "Begin with listening, move into paired speaking, then write what was practised.", use: ["mfl"], phases: [
    ph("starter", "Retrieval warm-up", 0.1), ph("input", "Listen and spot", 0.2), ph("discussion", "Paired speaking", 0.25), ph("independent", "Write it down", 0.3), ph("plenary", "Exit ticket", 0.15)] },
  { id: "mystery", name: "Mystery and decision", blurb: "Groups sort clues, build a case and make a decision they can explain.", use: ["history", "geography", "re", "pshe", "science", "other"], phases: [
    ph("starter", "Retrieval starter", 0.1), ph("input", "Introduce the mystery", 0.1), ph("discussion", "Sort the clues in groups", 0.4, { t: ["Give each group a set of cards: some relevant, some not. They decide which and why."] }),
    ph("independent", "Write the explanation", 0.25), ph("plenary", "Compare conclusions", 0.15)] },
  { id: "outdoor", name: "Outdoor investigation", blurb: "A short indoor brief, then work outdoors, then bring the evidence back.", use: ["science", "geography", "pe", "art", "maths", "english", "pshe", "other"], needs: "outdoors", phases: [
    ph("starter", "Brief and boundaries", 0.1, { t: ["Agree boundaries, the stop signal and the task indoors, and do a headcount before leaving."] }), ph("input", "Model the task", 0.1),
    ph("practical", "Work outdoors", 0.45), ph("discussion", "Share findings", 0.2), ph("plenary", "Reflect", 0.15)] },
  { id: "stations", name: "Station rotation", blurb: "Groups rotate around short, varied tasks, one of which is teacher-led.", use: ["maths", "science", "english", "mfl", "dt", "pe", "computing", "other"], minGroup: 12, phases: [
    ph("starter", "Starter", 0.1), ph("input", "Explain the stations", 0.12), ph("independent", "Rotate through stations", 0.55, { t: ["Plan three or four stations of equal length. Keep one teacher-led and make the others self-checking.", "Use a timer and a clear signal to rotate, and put instructions on each table."] }),
    ph("discussion", "Bring it together", 0.1), ph("plenary", "Exit ticket", 0.13)] },
  { id: "exam-practice", name: "Retrieve, mark, practise", blurb: "For older classes: retrieval quiz, analyse a model answer, then timed practice.", use: ALL.filter((s) => !["pe", "music", "drama", "art"].includes(s)), ks: ["ks4", "ks5"], phases: [
    ph("starter", "Retrieval quiz", 0.22), ph("guided", "Unpick a model answer", 0.28, { t: ["Mark a sample answer together against the criteria, then improve it."] }), ph("independent", "Timed practice", 0.35), ph("plenary", "Self-mark and next steps", 0.15)] },
];
export const PATTERNS = [...BASE_PATTERNS, ...EXTRA_PATTERNS];
export const PATTERN_BY_ID = Object.fromEntries(PATTERNS.map((p) => [p.id, p]));
