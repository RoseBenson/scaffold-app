// Plain data about language: Bloom's levels and their observable verbs, vague objective verbs, and complex-to-simple word swaps.
// No DOM, no storage. Original wording throughout.

export const BLOOM = [
  { id: "remember", label: "Remember", verbs: "define list name recall state label identify match recognise select spell repeat find tell".split(" ") },
  { id: "understand", label: "Understand", verbs: "explain describe summarise classify compare paraphrase interpret illustrate discuss predict outline translate".split(" ") },
  { id: "apply", label: "Apply", verbs: "use solve calculate demonstrate construct carry complete apply perform measure draw practise sketch show share divide simplify convert estimate round count order add subtract multiply work read listen cut fold mix".split(" ") },
  { id: "analyse", label: "Analyse", verbs: "analyse contrast categorise differentiate examine distinguish organise investigate deconstruct test sort".split(" ") },
  { id: "evaluate", label: "Evaluate", verbs: "justify critique judge defend assess argue prioritise recommend evaluate rate decide".split(" ") },
  { id: "create", label: "Create", verbs: "design compose produce plan invent devise write develop build create propose".split(" ") },
];
export const BLOOM_IDS = BLOOM.map((b) => b.id);
export const bloomLabel = (id) => BLOOM.find((b) => b.id === id)?.label ?? id;
const LEVEL_OF = new Map(BLOOM.flatMap((b) => b.verbs.map((v) => [v, b.id])));
/** The Bloom level of an observable verb, or "" when the verb is not on the list. "compare" counts as understand. */
export const bloomOf = (verb) => LEVEL_OF.get(String(verb ?? "").toLowerCase().replace(/[^a-z]/g, "")) ?? "";

// vague phrase -> observable replacements (each tagged with its level)
export const VAGUE = {
  "understand": ["explain:understand", "describe:understand", "use:apply", "compare:understand"],
  "know": ["state:remember", "recall:remember", "identify:remember", "explain:understand"],
  "learn about": ["describe:understand", "explain:understand", "identify:remember", "compare:understand"],
  "learn": ["describe:understand", "explain:understand", "use:apply", "identify:remember"],
  "appreciate": ["justify:evaluate", "evaluate:evaluate", "explain:understand", "compare:understand"],
  "be aware of": ["identify:remember", "describe:understand", "list:remember", "explain:understand"],
  "be familiar with": ["identify:remember", "describe:understand", "use:apply", "recognise:remember"],
  "grasp": ["explain:understand", "use:apply", "summarise:understand", "solve:apply"],
  "realise": ["explain:understand", "justify:evaluate", "identify:remember", "predict:understand"],
  "get to grips with": ["use:apply", "solve:apply", "explain:understand", "demonstrate:apply"],
  "think about": ["discuss:understand", "justify:evaluate", "compare:understand", "evaluate:evaluate"],
  "look at": ["describe:understand", "compare:understand", "examine:analyse", "identify:remember"],
  "explore": ["investigate:analyse", "compare:understand", "describe:understand", "test:analyse"],
  "enjoy": ["describe:understand", "evaluate:evaluate", "create:create", "perform:apply"],
  "become more confident": ["use:apply", "solve:apply", "explain:understand", "demonstrate:apply"],
  "have a go at": ["use:apply", "attempt:apply", "solve:apply", "create:create"],
  "cover": ["explain:understand", "describe:understand", "identify:remember", "use:apply"],
};
export const VAGUE_KEYS = Object.keys(VAGUE).sort((a, b) => b.length - a.length);

const NON_VERBS = new Set("the a an how what why when where who which about our my your their this that these those pupils students children it there".split(" "));
const LEAD_IN = /^\s*(?:(?:lo|wilf|walt|obj|objective|learning objective|learning intention|learning outcome)\b\s*[:\-–.]*\s*|we are learning to\s+|we will learn to\s+|today we (?:will|are going to|are learning to)\s+|pupils will be able to\s+|students will be able to\s+|children will\s+|by the end of the lesson[^,]*,\s*(?:pupils|students|children|i|we)?\s*(?:will|can|should)?\s*(?:be able to)?\s*|i can\s+|swbat\s+|to\s+)/i;
/** Strips lead-ins such as "LO:", "We are learning to" and "To" so what is left starts with the verb. */
export function objectiveBody(text) {
  let t = String(text ?? "").trim().replace(/\s+/g, " "); let prev;
  do { prev = t; t = t.replace(LEAD_IN, ""); } while (t !== prev && t);
  return t.replace(/[.\s]+$/, "");
}
/** Looks at a learning objective and says whether it is observable, which vague phrases it uses, and what could replace them. */
export function checkObjective(text) {
  const body = objectiveBody(text); const lower = body.toLowerCase();
  const found = [];
  for (const k of VAGUE_KEYS) { const m = new RegExp("(^|[^a-z])" + k + "(?![a-z])").exec(lower); if (m && !found.some((f) => f.phrase.includes(k))) found.push({ phrase: k, at: m.index + m[1].length, suggestions: VAGUE[k].map((s) => { const [verb, level] = s.split(":"); return { verb, level }; }) }); }
  const first = lower.split(" ")[0] ?? "";
  const level = bloomOf(first);
  const words = body ? body.split(" ").length : 0;
  const tips = [];
  if (!body) tips.push("Write what pupils will be able to do by the end of the lesson.");
  else {
    if (found.length) tips.push(`"${found[0].phrase}" cannot be seen or checked. Choose a verb that shows what pupils will say, write, make or do.`);
    if (!level && !found.length && NON_VERBS.has(first)) tips.push("Start with an action verb (for example explain, calculate, compare, design) so that success is visible.");
    if (words < 4) tips.push("Add what the verb is applied to, for example the topic, the text or the type of problem.");
    if (words > 22) tips.push("A shorter objective is easier for pupils to hold in mind. Aim for one clear action.");
    if (/\band\b/.test(lower) && words > 12 && level) tips.push("Two verbs make two objectives. Keep one here and move the other into success criteria.");
  }
  return { body, ok: !!body && !found.length && (!!level || !NON_VERBS.has(first)) && words >= 4, vague: found, level, verb: first, tips };
}
/** Swaps a vague phrase in the objective for a chosen verb, keeping the rest of the sentence. */
export function applyVerb(text, phrase, verb) {
  const body = objectiveBody(text); const re = new RegExp("(^|[^A-Za-z])" + phrase.replace(/ /g, "\\s+") + "(?![A-Za-z])", "i");
  const fixed = body.replace(re, (_, pre) => pre + verb);
  return /^to /i.test(String(text).trim()) ? "To " + fixed : fixed;
}

// ---- complex to simple word swaps ----------------------------------------------------------------------------------
const VERBS = `utilise utilises utilised utilising = use uses used using
commence commences commenced commencing = start starts started starting
terminate terminates terminated terminating = end ends ended ending
obtain obtains obtained obtaining = get gets got getting
acquire acquires acquired acquiring = get gets got getting
require requires required requiring = need needs needed needing
assist assists assisted assisting = help helps helped helping
facilitate facilitates facilitated facilitating = help helps helped helping
purchase purchases purchased purchasing = buy buys bought buying
demonstrate demonstrates demonstrated demonstrating = show shows showed showing
indicate indicates indicated indicating = show shows showed showing
exhibit exhibits exhibited exhibiting = show shows showed showing
attempt attempts attempted attempting = try tries tried trying
endeavour endeavours endeavoured endeavouring = try tries tried trying
construct constructs constructed constructing = build builds built building
locate locates located locating = find finds found finding
reside resides resided residing = live lives lived living
inform informs informed informing = tell tells told telling
possess possesses possessed possessing = have has had having
retain retains retained retaining = keep keeps kept keeping
permit permits permitted permitting = let lets let letting
prohibit prohibits prohibited prohibiting = ban bans banned banning
depart departs departed departing = leave leaves left leaving
modify modifies modified modifying = change changes changed changing
amend amends amended amending = change changes changed changing
transmit transmits transmitted transmitting = send sends sent sending
anticipate anticipates anticipated anticipating = expect expects expected expecting
accumulate accumulates accumulated accumulating = collect collects collected collecting
conceal conceals concealed concealing = hide hides hid hiding
ascend ascends ascended ascending = climb climbs climbed climbing`;
const WORDS = `approximately=about|numerous=many|sufficient=enough|sufficiently=enough|additional=extra|subsequently=later|previously=before|currently=now|presently=now|consequently=so|therefore=so|thus=so|hence=so|however=but|furthermore=also|moreover=also|additionally=also|nevertheless=but|whilst=while|amongst=among|upon=on|regarding=about|concerning=about|individuals=people|majority=most|initial=first|initially=at first|primarily=mainly|predominantly=mostly|particularly=especially|substantial=large|considerable=large|fundamental=basic|adequate=enough|beneficial=helpful|detrimental=harmful|apparent=clear|evident=clear|assistance=help|residence=home|commencement=start|component=part|components=parts|frequently=often|typically=usually|generally=usually|ultimately=in the end|alternatively=or|entire=whole|rapidly=quickly|rapid=quick|inhabitants=people|numerous=many|proceed=go on|proceeds=goes on|proceeded=went on|prior to=before|in order to=to|due to the fact that=because|in addition to=as well as|a large number of=many|in the event that=if|with regard to=about|for the purpose of=to|at this point in time=now|is able to=can|are able to=can|the majority of=most|a great deal of=a lot of|as a result of=because of|in close proximity to=near|endeavour=try|vicinity=area|commodities=goods|magnitude=size|abundant=plentiful|ample=plenty of|predominant=main|principal=main|crucial=very important|imperative=vital|eventually=in the end|immediately=straight away|simultaneously=at the same time|attempt=try|attempts=tries`;
export const SUBSTITUTIONS = (() => {
  const m = new Map();
  for (const line of VERBS.split("\n")) { const [l, r] = line.split(" = "); const from = l.split(" "); const to = r.includes("|") ? r.split("|") : r.split(" "); from.forEach((f, i) => m.set(f, to[i])); }
  for (const pair of WORDS.split("|")) { const i = pair.indexOf("="); m.set(pair.slice(0, i), pair.slice(i + 1)); }
  return m;
})();
// the phrase entries first (longest first) so "in order to" wins over "to"
export const SUB_KEYS = [...SUBSTITUTIONS.keys()].sort((a, b) => b.length - a.length);

// simple word -> a more precise word, offered as a suggestion for stretch readers (never applied automatically)
export const UPGRADES = { show: "demonstrate", big: "substantial", huge: "immense", enough: "sufficient", about: "approximately", get: "obtain", help: "assist", start: "commence", end: "conclude", but: "however", so: "therefore", also: "furthermore", many: "numerous", bad: "detrimental", good: "beneficial", important: "significant", main: "principal", clear: "evident", change: "alter", use: "employ", think: "consider", find: "discover", need: "require", idea: "concept", cause: "result in", mostly: "predominantly", often: "frequently" };

// words too ordinary to pre-teach even when they are long
export const KNOWN_LONG = new Set("important different together another everything beautiful something remember usually probably certain several because between through thought brought animals family morning evening country children interesting understand sometimes anything everyone question following explain example everybody tomorrow yesterday different afternoon dangerous themselves favourite favorite comfortable especially especially available including already actually without suddenly unfortunately".split(" "));

export const SENTENCE_STARTERS = {
  explain: ["This happens because…", "One reason is…", "This shows that…", "As a result,…"],
  why: ["This happens because…", "One reason is…", "This is important because…"],
  describe: ["It looks / sounds / feels like…", "First,… Then,…", "One feature is…"],
  compare: ["Both … and …", "One difference is…", "However,…", "Similarly,…"],
  summarise: ["The main idea is…", "In short,…", "The key points are…"],
  how: ["It works by…", "First,… Next,…", "This is done by…"],
  evaluate: ["I agree / disagree because…", "On one hand… on the other hand…", "The strongest point is…"],
  predict: ["I think … will happen because…", "If …, then…", "I predict that…"],
  what: ["The text says…", "One example is…", "It is…"],
  generic: ["I think … because…", "The text says…", "One example is…"],
};
export function questionKind(q) {
  const t = String(q).toLowerCase().replace(/^[\s\d.)(a-z]{0,4}[.)]\s*/, "").trim(); const w = t.split(/\s+/)[0] ?? "";
  if (/^(how far|to what extent|do you agree|evaluate|justify|which is (the )?(best|better|most)|assess|argue|judge|decide)/.test(t) || ["evaluate", "justify", "assess", "argue", "judge", "decide"].includes(w)) return "evaluate";
  if (["explain", "why"].includes(w)) return w; if (w === "describe") return "describe"; if (["compare", "contrast"].includes(w)) return "compare";
  if (["summarise", "summarize", "outline"].includes(w)) return "summarise"; if (w === "how") return "how"; if (["predict", "suggest"].includes(w)) return "predict";
  if (["what", "which", "who", "when", "where", "name", "state", "list", "give", "identify", "find", "write", "copy", "underline", "circle"].includes(w)) return "what";
  return "generic";
}
