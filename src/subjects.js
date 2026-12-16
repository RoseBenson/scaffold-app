// Subject data: the pickers, a small glossary per subject, common misconceptions, and the wording each subject uses for the
// parts of a lesson. All of it is original and general; it is not curriculum text. No DOM, no storage.

export const SUBJECTS = [["english", "English"], ["maths", "Maths"], ["science", "Science"], ["history", "History"], ["geography", "Geography"], ["computing", "Computing"], ["art", "Art"], ["music", "Music"], ["pe", "PE"], ["mfl", "MFL (languages)"], ["re", "RE"], ["pshe", "PSHE"], ["drama", "Drama"], ["dt", "D&T"], ["other", "Other"]];
export const SUBJECT_LABEL = Object.fromEntries(SUBJECTS);
export const YEARS = [["R", "Reception"], ["Y1", "Year 1"], ["Y2", "Year 2"], ["Y3", "Year 3"], ["Y4", "Year 4"], ["Y5", "Year 5"], ["Y6", "Year 6"], ["Y7", "Year 7"], ["Y8", "Year 8"], ["Y9", "Year 9"], ["Y10", "Year 10"], ["Y11", "Year 11"], ["Y12", "Year 12"], ["Y13", "Year 13"]];
export const YEAR_LABEL = Object.fromEntries(YEARS);
export const KEY_STAGES = { ks1: "Key Stage 1", ks2: "Key Stage 2", ks3: "Key Stage 3", ks4: "Key Stage 4", ks5: "Key Stage 5" };
export const keyStageOf = (year) => ({ R: "ks1", Y1: "ks1", Y2: "ks1", Y3: "ks2", Y4: "ks2", Y5: "ks2", Y6: "ks2", Y7: "ks3", Y8: "ks3", Y9: "ks3", Y10: "ks4", Y11: "ks4", Y12: "ks5", Y13: "ks5" })[year] ?? "ks3";
// the longest sensible unbroken stretch of teacher talk, in minutes
export const TALK_CAP = { ks1: 8, ks2: 12, ks3: 18, ks4: 20, ks5: 25 };

export const CONTEXTS = [["mixed", "Mixed ability"], ["eal", "EAL (English as an additional language)"], ["dyslexia", "Dyslexia"], ["asd", "Autism (ASD)"], ["adhd", "ADHD"], ["hearing", "Hearing impairment"], ["vision", "Vision impairment"], ["lowprior", "Low prior attainment"], ["highprior", "High prior attainment"]];
export const CONTEXT_LABEL = Object.fromEntries(CONTEXTS);
export const RESOURCES = [["tech", "Technology (projector, devices)"], ["practical", "Practical equipment"], ["outdoors", "Outdoor space"]];

const parse = (s) => s.trim().split("\n").map((l) => { const i = l.indexOf(":"); return { word: l.slice(0, i).trim(), def: l.slice(i + 1).trim() }; });
export const GLOSSARY = {
  english: parse(`noun: a word that names a person, place, thing or idea
verb: a word that tells you what someone or something does or is
adjective: a word that describes a noun
adverb: a word that tells you more about a verb, such as how or when
metaphor: saying something is something else to make a picture in the mind
simile: comparing two things using like or as
narrator: the voice that tells the story
character: a person, animal or creature in a story
setting: where and when a story happens
plot: the events of a story in order
theme: a big idea that runs through a text
paragraph: a group of sentences about one idea
punctuation: marks such as full stops and commas that organise writing
inference: an idea you work out from clues rather than being told
audience: the people a text is written for
purpose: the reason a text was written
synonym: a word with nearly the same meaning as another
alliteration: words close together that start with the same sound
dialogue: the words characters say to each other
tense: the form of a verb that shows when something happens`),
  maths: parse(`numerator: the top number of a fraction, which says how many parts we have
denominator: the bottom number of a fraction, which says how many equal parts make the whole
fraction: a part of a whole, written as one number over another
decimal: a number that uses a point to show parts smaller than one
percentage: an amount out of one hundred
ratio: a way of comparing amounts of two or more things
proportion: a part compared with the whole, or two ratios that are equal
equation: a statement that two things are equal, using an equals sign
expression: numbers and letters combined with operations but no equals sign
variable: a letter that stands for a number that can change
coefficient: the number multiplied by a letter in a term
perimeter: the distance all the way around a shape
area: the amount of flat space inside a shape
volume: the amount of space inside a solid shape
angle: the amount of turn between two lines that meet
factor: a whole number that divides exactly into another number
multiple: a number in the times table of another number
prime: a number with exactly two factors, one and itself
mean: the total of the values shared out equally between them
median: the middle value when values are in order
probability: how likely it is that something will happen`),
  science: parse(`hypothesis: a testable idea about what will happen and why
variable: something in an investigation that can change
control: the thing kept the same so a test is fair
conclusion: what the results tell us
evidence: facts or results that support an idea
force: a push or a pull
energy: what is needed to make things happen or change
particle: a very tiny piece of matter
cell: the smallest unit of life
organism: a living thing
photosynthesis: how plants make food using light, water and carbon dioxide
respiration: the process that releases energy from food in living cells
atom: the smallest part of an element that can exist on its own
element: a substance made of only one type of atom
compound: a substance made of two or more elements joined together
circuit: a complete path that electricity can flow around
current: the flow of electric charge
habitat: the place where a plant or animal lives
adaptation: a feature that helps a living thing survive where it lives
reaction: a process in which new substances are made`),
  history: parse(`chronology: the order in which events happened
source: something from the past that gives us information
evidence: information used to support a claim about the past
interpretation: a view of the past based on evidence
significance: how much something mattered then or matters now
cause: a reason why something happened
consequence: something that happens as a result of an event
change: when things become different over time
continuity: when things stay the same over time
empire: a group of lands ruled by one government or ruler
monarch: a king or queen
parliament: a group of people who make or agree laws
revolution: a sudden and big change, often in how a country is ruled
invasion: when an army enters a land to take control
settlement: a place where people have made their homes
century: a period of one hundred years
primary source: a source made at the time of the event
secondary source: a source made later by someone who was not there
bias: a one-sided view that is unfair to other views
propaganda: information used to push people towards a view`),
  geography: parse(`erosion: the wearing away of land by water, wind or ice
deposition: when moving material is dropped in a new place
river: a natural flow of water towards the sea
source: where a river begins
mouth: where a river meets the sea
climate: the usual weather of a place over many years
weather: what the sky and air are like at a certain time
settlement: a place where people live
urban: to do with a town or city
rural: to do with the countryside
population: the number of people living in a place
migration: the movement of people from one place to another
biome: a large area with a similar climate, plants and animals
ecosystem: living things and their environment, working together
sustainable: able to carry on without harming the future
continent: one of the seven very large areas of land on Earth
latitude: how far north or south a place is
longitude: how far east or west a place is
scale: how a map relates to real distances
renewable: a resource that will not run out`),
  computing: parse(`algorithm: a set of clear steps to solve a problem
program: a set of instructions a computer can follow
sequence: instructions carried out one after another in order
selection: choosing which instructions to run, using a condition
iteration: repeating instructions, also called a loop
variable: a named place that stores a value
debug: to find and fix mistakes in a program
decomposition: breaking a problem into smaller parts
abstraction: hiding detail to focus on what matters
condition: a statement that is either true or false
input: data going into a computer
output: data coming out of a computer
data: facts and figures a computer stores or uses
network: computers connected so they can share information
internet: a very large network of networks
password: a secret set of characters that protects an account
binary: a number system that uses only 0 and 1
function: a named block of code that does one job
sprite: a character or object that a program can control
bug: a mistake in a program`),
  art: parse(`line: a mark made by a moving point, such as a pencil
shape: a flat area with an outline
form: a shape that has depth, such as a cube
tone: how light or dark something is
texture: how a surface feels or looks as if it feels
colour: what we see when light bounces off things; hues such as red or blue
primary colours: red, yellow and blue, which cannot be mixed from others
composition: how the parts of a picture are arranged
pattern: a design that repeats
perspective: a way of showing depth on a flat surface
sketch: a quick, rough drawing
medium: the material an artist uses, such as paint or clay
portrait: a picture of a person
landscape: a picture of the countryside or scenery
sculpture: art made in three dimensions
printmaking: making copies of an image using a block or plate
mixed media: art made using more than one material
tint: a colour made lighter by adding white
shade: a colour made darker by adding black
proportion: how the sizes of parts compare with each other`),
  music: parse(`pulse: the steady beat of a piece of music
rhythm: a pattern of long and short sounds
pitch: how high or low a sound is
tempo: how fast or slow the music is
dynamics: how loud or quiet the music is
timbre: the quality of a sound that tells instruments apart
texture: how many layers of sound are played together
melody: a tune, made of notes one after another
harmony: notes played together at the same time
chord: three or more notes played together
scale: a ladder of notes in order of pitch
structure: how a piece of music is organised in sections
ostinato: a short pattern repeated again and again
unison: everyone playing or singing the same notes
ensemble: a group of musicians playing together
notation: written symbols that show music
crescendo: getting gradually louder
rest: a silence in music
beat: one count in the pulse of music
improvise: to make up music as you play`),
  pe: parse(`warm-up: gentle exercise that prepares the body for activity
cool-down: gentle exercise that helps the body recover
stamina: the ability to keep going for a long time
strength: how much force a muscle can use
flexibility: how far your joints can move
coordination: using different parts of the body smoothly together
balance: staying steady and in control of your body
agility: changing direction quickly and easily
accuracy: how close you get to your target
tactics: plans used to try to win or score
technique: the correct way to perform a skill
teamwork: working well with others towards a goal
fair play: following the rules and respecting others
pulse: the number of times your heart beats in a minute
posture: how you hold your body
aerobic: exercise that uses oxygen to keep going
anaerobic: short, fast exercise that does not rely on oxygen
possession: having control of the ball
space: an open area on the pitch or court
rally: a series of shots in racket sports`),
  mfl: parse(`noun: a word that names a person, place or thing
gender: whether a noun is masculine or feminine in some languages
verb: a word for an action or state
infinitive: the basic form of a verb, such as to play
conjugate: to change a verb to match who is doing it
article: a small word such as a, an or the
adjective: a word that describes a noun
agreement: matching the endings of words, such as noun and adjective
tense: the form of a verb that shows when something happens
pronoun: a word that replaces a noun, such as he or they
cognate: a word that looks or sounds similar in two languages
opinion: what you think or feel about something
vocabulary: the words you know in a language
pronunciation: the way a word is said
accent: a mark above a letter that changes how it is said or written
translate: to change words from one language into another
phrase: a small group of words that go together
question word: a word that begins a question, such as who or where
negative: a word or phrase that says something is not so
connective: a word that links ideas, such as and or but`),
  re: parse(`belief: something a person thinks is true
faith: strong trust in a religion or in God
worship: showing love and respect for God or gods
sacred: holy, treated with great respect
scripture: the holy writings of a religion
prayer: speaking or listening to God
festival: a special day or season of celebration
ritual: a set way of doing a religious act
pilgrimage: a journey to a holy place
symbol: something that stands for something else
community: a group of people who share something in common
commitment: a promise or strong dedication
moral: to do with right and wrong
values: ideas about what matters most
tradition: a custom passed on over time
sacrifice: giving something up for a greater purpose
interfaith: involving people of different religions
secular: not connected with a religion
interpretation: a way of understanding a text or idea
reflection: thinking carefully about something`),
  pshe: parse(`respect: treating others and their feelings with care
consent: freely agreeing to something
boundary: a limit that keeps a person comfortable and safe
bullying: repeated, unkind behaviour meant to hurt someone
empathy: understanding how another person feels
resilience: coping with and bouncing back from difficulties
stereotype: an over-simple idea about a group of people
discrimination: treating people unfairly because of who they are
wellbeing: being healthy, safe and happy
emotion: a feeling such as joy, anger or worry
peer pressure: feeling pushed by others to do something
budget: a plan for how to spend money
risk: the chance that something harmful could happen
trusted adult: a grown-up you can talk to about a problem
assertive: standing up for yourself calmly and respectfully
online safety: staying safe when using the internet
identity: who a person is
diversity: the differences between people
rights: things everyone should be able to expect
responsibility: something you are expected to do or look after`),
  drama: parse(`role: the character a performer plays
freeze frame: a still picture made by actors with their bodies
hot-seating: asking questions of a character who answers in role
improvisation: acting without a script
script: the written words and directions of a play
stage directions: instructions in a script about movement and delivery
audience: the people who watch a performance
proxemics: the use of distance between performers
gesture: a movement of the hands or body that carries meaning
facial expression: showing feeling through the face
projection: speaking so everyone can hear without shouting
tone of voice: the way the voice sounds to show feeling
pace: the speed of speech or action
pause: a silence used to create an effect
levels: using high, medium and low positions on stage
blocking: planning where actors move on stage
monologue: a long speech by one character
ensemble: a group of performers working as a team
rehearsal: practice before a performance
evaluate: to judge how well something worked`),
  dt: parse(`design brief: a short description of what you need to design
specification: a list of what a product must do
prototype: a first working model of a design
user: the person who will use a product
function: what a product is meant to do
aesthetics: how a product looks and feels
material: what something is made from
properties: what a material is like, for example strong or flexible
mechanism: parts that work together to make movement
lever: a rigid bar that turns around a fixed point
tolerance: the small amount a measurement can vary
evaluate: to judge how well a design works
iterate: to improve a design by repeating the process
sustainability: using resources without harming the future
ergonomics: designing things to fit people comfortably
template: a pattern used to mark out shapes
joint: a way of fixing two parts together
nutrition: how food helps the body
hygiene: keeping clean to stay healthy and safe
research: finding out information before designing`),
  other: parse(`objective: what pupils are aiming to be able to do
define: to say exactly what something means
explain: to give reasons or say how something works
describe: to say what something is like
compare: to say how things are alike and different
evidence: facts that support an idea
example: a case that shows what you mean
summary: a short version of the main points
question: something asked to find out more
answer: a reply that gives the information asked for
process: a series of steps
method: a planned way of doing something
result: what you find out at the end
conclusion: a decision reached after thinking
review: to look back and check
feedback: comments on how to improve
target: something to aim for
skill: something you can do well
revise: to go over work to remember it
improve: to make better`),
};

const mc = (s) => s.trim().split("\n").map((l) => { const [kw, text, fix] = l.split("|").map((x) => x.trim()); return { kw: kw.split(",").map((k) => k.trim()).filter(Boolean), text, fix }; });
import { EXTRA_MISC } from "./misc2.js";
const BASE_MISC = {
  english: mc(`apostrophe,possessive|An apostrophe is used whenever a word ends in s.|Use two quick tests: has a letter been left out, or does something belong to someone? Plurals alone need no apostrophe.
sentence,punctuation,paragraph|A sentence has to be long to be a good one.|Show powerful short sentences next to long ones and ask which one does the job. Length is not quality.
adjective,description,detail|More adjectives always make better writing.|Compare an over-stuffed sentence with one precise noun and one strong verb; ask pupils to cut to improve.
read,text,comprehension,inference|The answer is always written in the text word for word.|Contrast retrieval questions with inference questions and model finding clues that point to an idea.
poem,poetry,rhyme|Poems must rhyme.|Share a poem that does not rhyme and ask what makes it a poem instead (rhythm, imagery, line breaks).
spelling,phonics|If a word sounds a certain way, that is how it is spelled.|Point out the patterns and the exceptions; teach the few tricky bits of each word explicitly.`),
  maths: mc(`fraction,numerator,denominator|A bigger denominator means a bigger fraction.|Use fraction walls or bars to show that the more parts a whole is cut into, the smaller each part.
decimal,place value,tenth|A longer decimal is a bigger decimal (0.35 is larger than 0.4).|Place both on a number line or in a place-value grid and compare digit by digit.
multiply,multiplication,times|Multiplying always makes a number bigger.|Try multiplying by 0.5 and by a fraction and ask what happens to the size.
area,perimeter|Area and perimeter are the same thing, or one tells you the other.|Build rectangles with the same perimeter and different areas on squared paper.
equals,equation,algebra,expression|The equals sign means "the answer is".|Use balance pictures to show that both sides have the same value.
negative,integer|Taking away always makes a number smaller.|Use a number line and a temperature context to show subtracting a negative.
angle,triangle,shape|A shape turned to a new position is a different shape.|Rotate shapes physically and ask pupils what has stayed the same.
percentage,percent|A percentage must be less than 100.|Give a context where growth is above 100% and discuss.
mean,average,median|Average always means the mean.|Compare mean, median and mode on the same data with one extreme value.`),
  science: mc(`force,gravity,fall,weight|Heavier objects fall faster.|Drop two objects of different mass together and discuss the effect of air resistance separately.
plant,photosynthesis,food,soil|Plants take their food from the soil.|Use the classic idea of a growing tree: where does its extra mass come from? Introduce air and water.
circuit,electric,current,bulb|Electricity is used up as it goes around a circuit.|Use ammeter readings before and after a bulb, or a loop of rope as a model: the current is the same all the way round and it is energy that is transferred.
season,earth,sun,orbit|Seasons are caused by the Earth being closer to the Sun.|Use a lamp and globe to show the tilt of the Earth's axis.
heat,temperature,cold,energy|Cold flows into things; heat and temperature are the same.|Show thermal energy moving from hot to cold and compare measuring temperature with energy transferred.
atom,particle,solid,liquid,gas,matter|Particles in a solid do not move at all, and particles themselves expand or melt.|Model with learners acting as particles; the arrangement and movement change, the particles do not.
light,see,eye,mirror|We see because light comes out of our eyes.|Trace rays from a light source to an object to the eye on a diagram.
cell,organism,living|All living things are made of the same kind of cell, so plants and animals have identical cells.|Compare plant, animal and bacterial cells with microscope pictures and ask what is the same and what is different.
evolution,adaptation,natural selection|Animals change because they want or need to.|Describe variation in a population and survival of those best suited to the environment.`),
  history: mc(`past,change,time,chronology|People in the past were less intelligent than us.|Compare their solutions with the knowledge and tools they had; ask what we would do with the same resources.
source,evidence,bias,propaganda|A biased source is useless.|Ask what the source is useful for, even when it is one-sided: it tells us about the author's view.
cause,consequence,war,revolution|Big events have one simple cause.|Sort causes into long-term, short-term and trigger, and debate their links.
empire,king,queen,monarch|Everyone in the past lived the way the rulers did.|Compare the sources for ordinary people with those for rulers.
change,continuity|If something changed, everything changed.|Use a timeline and ask what stayed the same during the period.
interpretation,historian|There is one correct story of the past.|Compare two accounts and ask what each chose to include and why.`),
  geography: mc(`climate,weather|Weather and climate are the same.|Compare today's weather with decades of averages for the same place.
river,erosion,deposition|Rivers flow in a straight line and only erode.|Look at the long profile and meanders; sketch where erosion and deposition happen.
map,scale,latitude,longitude|North is always at the top of every map and the world map shows true sizes.|Compare different map projections and discuss what each distorts.
population,migration,city,urban|Cities are always growing and rural places always empty.|Look at case studies of both growth and decline, and the reasons for each.
earthquake,volcano,tectonic,plate|Earthquakes and volcanoes happen randomly all over the world.|Plot events on a map and notice the patterns along plate boundaries.
resource,energy,renewable,sustainable|Renewable energy has no environmental impact.|Compare benefits and costs of different sources, including making and installing them.
development,poverty,country|Poor countries are the same as each other.|Use data and stories from two places in the same continent to show variety.`),
  computing: mc(`program,algorithm,code|A computer understands what we mean.|Give a precise instruction set to a "robot" classmate and watch it do exactly what is said.
variable,store,value|A variable is a label that cannot change.|Trace a counter through a loop and see how its value changes.
bug,debug,error|A program that runs is a program that works.|Test with different inputs and check expected against actual output.
internet,web,network|The internet and the web are the same thing.|Draw the internet as the network and the web as a service that runs on it.
loop,repeat,iteration|A loop always runs a fixed number of times.|Compare count-controlled and condition-controlled loops.
password,security,safe|A long word is a good password.|Compare a long random phrase with a short common word and discuss why.
binary,data,image,text|Computers store pictures, sound and words as pictures, sound and words.|Show that all of them are stored as patterns of 0 and 1, with an agreed code that turns the patterns back into something we can see or hear.`),
  art: mc(`draw,sketch,skill|Being good at art is a talent you either have or do not.|Show a sketchbook of attempts and model practice and improvement.
colour,mix,paint|Black is needed to make a colour darker.|Mix a colour with its complement or a darker colour and compare with adding black.
shade,tone,light|Shading means pressing harder.|Show a tonal scale using layers and different pencil grades.
perspective,proportion,portrait|You should draw what you know about something, not what you see.|Use looking exercises (contour drawing, measuring with a pencil).
abstract,modern|Abstract art is something anyone could do and has no skill.|Look at the decisions in composition, colour and edge in an abstract work.`),
  music: mc(`beat,pulse,rhythm|Pulse and rhythm are the same thing.|Clap the pulse while a partner claps the rhythm of the words in a song.
pitch,high,low,loud|High-pitched means loud.|Play a high quiet note and a low loud note and compare.
note,notation,score|You have to read notation to be a musician.|Compare listening, memory and reading and discuss where each is used.
major,minor,scale,harmony|Major is happy and minor is sad, always.|Listen to examples that break the rule and discuss other musical cues.
tempo,fast,slow|Fast music has to be loud and difficult.|Perform the same piece slowly and quickly and discuss the change.`),
  pe: mc(`fitness,exercise,health|Only sporty pupils can be fit.|Discuss many kinds of fitness and personal goals, for everyone.
warm-up,stretch,injury|Warming up is only about stretching.|Explain raising pulse and temperature, mobility and rehearsing movements.
tactics,game,team|Winning is the only goal of a game.|Set a mini-game where cooperation or improvement is what scores.
heart,pulse,rate|A fast heart rate means you are unfit.|Compare resting heart rate and recovery time over time.
muscle,strength,training|Lifting weights is the only way to build strength.|Show body weight, resistance and age-appropriate approaches.`),
  mfl: mc(`word,translate,order|Every word has a perfect one-to-one translation and the same word order.|Translate a sentence word for word and compare it with a natural version.
gender,noun,article,agreement|Gender in nouns is random and not worth learning.|Learn nouns with their articles and look for ending patterns.
verb,tense,conjugate|You can just use the infinitive for every sentence.|Show a sentence with and without a conjugated verb and ask which one communicates.
pronunciation,accent,sound|Words are said the way they are spelled in English.|Teach the sound patterns of the language explicitly and practise them aloud.
dictionary,translate|A dictionary gives the right word every time.|Show a word with several meanings and choose by context.`),
  re: mc(`belief,religion,faith|Everyone who belongs to a religion believes and practises exactly the same things.|Look at the variety within one tradition through case studies and voices.
god,gods,worship|All religions believe in one God, or all say the same thing.|Compare beliefs about the divine in several traditions accurately.
scripture,holy,book,text|Holy books are always read literally.|Show different ways believers interpret texts, including symbolic readings.
festival,ritual,celebration|Religious practices are just old customs with no meaning today.|Ask a believer's voice or a source about what the practice means to them.
atheist,humanist,secular|Non-religious people have no morals.|Look at the ethical reasoning in humanist thinking.`),
  pshe: mc(`friend,friendship,relationship|Friends should always agree and never argue.|Discuss healthy disagreement and how to repair a friendship.
bullying,banter,online|If it is a joke, it cannot be bullying.|Focus on the impact on the person on the receiving end, not the intent.
money,budget,saving|Spending money is bad and saving is the only good.|Plan a budget that includes needs, wants and saving.
emotion,feeling,anger,worry|Some feelings are bad and should be hidden.|Name feelings as information, then choose what to do next.
consent,boundary,respect|Saying nothing means yes.|Explain that consent is clear, freely given and can change.
media,online,social,safe|Everything online is true if lots of people share it.|Use a checking routine for sources, and talk about why things spread.`),
  drama: mc(`role,character,acting|Acting is pretending to be someone else, so nothing real is involved.|Show how real feelings and observation make a role believable.
voice,projection,loud|Louder is always better on stage.|Compare shouting with clear projection and use variety in tone and pace.
script,improvisation|Improvisation is just making things up without any preparation.|Teach the rules, such as accepting offers and building on them.
audience,performance|A performance has to be perfect without mistakes.|Practise recovering from a mistake in character.
stage,blocking,position|You should always face the front.|Experiment with levels, angles and what the audience sees.`),
  dt: mc(`design,brief,idea|The first idea is the best idea.|Generate several ideas and test them against the specification.
material,strong,properties|Heavier materials are always stronger.|Test a light and a heavy material and compare strength to weight.
mechanism,lever,gear|A bigger gear always makes a faster output.|Count teeth and turns to compare speed and force.
food,nutrition,healthy,diet|Fresh food is always healthier than any processed food.|Look at labels and nutritional content to compare.
prototype,test,evaluate|A prototype has to look exactly like the finished product.|Explain how prototypes test ideas quickly and cheaply.`),
  other: mc(`practice,skill,improve|If you are not good at something straight away, you never will be.|Show a short record of improvement and talk about effort and strategy.
revise,memory,learn|Re-reading notes is the best way to learn.|Compare re-reading with quizzing yourself and spacing practice over time.
group,work,team|Group work means one person does it and others watch.|Give roles and individual accountability.
answer,question,exam|There is only one right way to answer a question.|Look at several strong answers that take different routes.`),
};

// How each subject talks about the parts of a lesson. Used to fill the patterns, so a maths plan sounds like maths.
export const MISCONCEPTIONS = Object.fromEntries(Object.entries(BASE_MISC).map(([k, v]) => [k, [...v, ...(EXTRA_MISC[k] ?? [])]]));

export const FLAVOUR = {
  english: { model: "a model text, annotated on the board", task: "a piece of writing or a written response", stim: "a short, striking sentence or image on the board", evidence: "quotations or examples from the text", kit: ["Copies of the model text", "Whiteboards or books for drafting", "Dictionaries or word mats"], assess: ["Read a sample of the drafts during the independent task and note one strength and one target each", "Peer edit with a checklist of two agreed success criteria", "Collect the opening paragraph as a quick diagnostic"], homework: ["Re-read the model text and write two sentences using this week's vocabulary", "Read for 15 minutes and note one word you would like to use in your own writing", "Finish the paragraph begun in class"] },
  maths: { model: "a worked example with the thinking aloud", task: "a set of graded problems", stim: "a diagnostic question on the board", evidence: "worked steps and answers", kit: ["Mini whiteboards, pens and wipes", "Graded practice questions (fluency, reasoning, problem solving)", "Manipulatives or squared paper if needed"], assess: ["Mini whiteboard checks at three moments in the lesson", "Hinge question with plausible wrong answers to reveal misconceptions", "Mark five selected questions to see who is secure"], homework: ["A short set of mixed retrieval questions from this unit and earlier ones", "Three questions like today's, then explain which one was hardest and why", "Create a question for a friend and write the worked answer"] },
  science: { model: "a demonstration or a model with the thinking aloud", task: "a short investigation or written explanation", stim: "a surprising demonstration or a prediction question", evidence: "observations and results", kit: ["Equipment for the demonstration or investigation, checked in advance", "Results table and graph paper or a spreadsheet", "Safety information, and the risk assessment checked"], assess: ["Ask pupils to predict, observe and explain, then compare their explanation with the science", "Use a diagram to label and annotate, and mark for key terms", "A six-mark explanation, with a success checklist"], homework: ["Write an explanation of today's idea for a younger child", "Revise the key terms with a self-test (cover, say, check)", "Find an example of today's idea at home and describe it"] },
  history: { model: "a modelled analysis of a source, thinking aloud", task: "a written answer or a decision backed by evidence", stim: "a puzzling source or image, with a question beneath it", evidence: "sources and details from them", kit: ["Source packs, cut and ready to use", "A timeline to place today's events", "Key dates and vocabulary list"], assess: ["Collect a one-paragraph answer using evidence and mark for reasoning, not length", "Ask pupils to rank causes and justify the order in talk", "A quiz of dates, people and terms"], homework: ["Write a short paragraph answering the enquiry question using two pieces of evidence", "Make a timeline of the events from this lesson, with one sentence on why each mattered", "Read a short extract and note what it tells us and what it does not"] },
  geography: { model: "a modelled reading of a map, graph or photograph", task: "a map, data or case-study task", stim: "an unusual photograph or map with the question 'what do you notice?'", evidence: "maps, data and photographs", kit: ["Maps, atlases or devices with mapping tools", "Data sheets or graphs", "Photographs or case-study material"], assess: ["Pupils annotate a map or diagram, and the labels are checked", "A short extended answer that uses case-study detail", "Ask 'where, what, why' questions around the room"], homework: ["Annotate a photograph or map with three geographical features and explain each", "Find a news story linked to today's topic and summarise it in three sentences", "Sketch a labelled diagram of the process and add the key terms"] },
  computing: { model: "live coding or a modelled trace of the program", task: "a program to read, change or make", stim: "a short program to predict the output of", evidence: "the program's output and tests", kit: ["Devices working and logged in, tested before the lesson", "Starter code or unplugged cards", "A debugging checklist"], assess: ["Pupils predict output before they run and compare", "Check their tests against expected and actual outputs", "A short quiz of terms with a code snippet to trace"], homework: ["Trace a short program on paper and write the output", "Write down three real-life algorithms (for example making toast) as steps", "Explain a key term in your own words with an example"] },
  art: { model: "a live demonstration of the technique", task: "a piece of making that tries the technique", stim: "a work by an artist or craftsperson projected large", evidence: "pupils' own work and the artist's choices", kit: ["Materials set out and checked by tables", "Examples of the artist or technique to look at", "Sketchbooks and pencils"], assess: ["Gallery walk with two stars and a wish on sticky notes", "Pupils annotate their sketchbook page with what worked", "Ask pupils to talk about one decision they made"], homework: ["Observational drawing of an object at home for 15 minutes", "Collect three images that connect to the project and say why", "Write three sentences about how your work compares with the artist's"] },
  music: { model: "a performance or modelled rhythm or melody", task: "a short piece to rehearse, compose or perform", stim: "a short piece of music to listen to closely", evidence: "what pupils can hear and perform", kit: ["Instruments or devices set up", "Notation or listening material", "Recording device (optional)"], assess: ["Listen to each group and give one specific point", "Ask pupils to describe the music using the key terms", "Record a short performance for self-review"], homework: ["Listen to a piece and describe it using three musical terms", "Practise the rhythm and clap it for someone at home", "Write a few sentences about what you would change in your performance"] },
  pe: { model: "a demonstration of the skill by the teacher or a pupil", task: "a drill or game that uses the skill", stim: "a quick, active warm-up game", evidence: "what pupils can show and say", kit: ["Equipment set out and checked", "Cones, bibs and a whistle", "First aid and the register"], assess: ["Observe five pupils with a simple criteria checklist", "Pupil self-assessment with a thumbs scale and one word", "Peer observation with two criteria cards"], homework: ["Practise the skill for ten minutes", "Do a short fitness challenge and note how you felt", "Teach the skill to someone at home"] },
  mfl: { model: "a spoken and written model with the thinking aloud", task: "speaking and writing practice using the new language", stim: "a picture and a question in the target language", evidence: "what pupils can say and write", kit: ["Vocabulary list and flashcards", "Audio or a clear teacher model", "Mini whiteboards"], assess: ["Quick-fire translation on whiteboards", "Listen to pairs speak and note accuracy and fluency", "A short dictation or gap-fill"], homework: ["Learn ten words using look, cover, say, write, check", "Write five sentences using today's structure", "Complete a short listening or reading task"] },
  re: { model: "a modelled reading of a text or artefact, thinking aloud", task: "a written reflection or a discussion", stim: "an artefact, image or quotation and the question 'what might this mean to a believer?'", evidence: "texts, practices and voices of believers", kit: ["Texts or artefacts, handled respectfully", "Key terms list", "Discussion rules visible"], assess: ["Ask pupils to give two views and say why each person holds it", "A short written reflection marked for reasoning", "Cold-call questions on key terms"], homework: ["Write a paragraph that explains a belief and how it affects a person's life", "Find out one fact about a festival or practice and explain its meaning", "Note two questions the topic raises for you"] },
  pshe: { model: "a modelled scenario and how to respond to it", task: "a role-play, discussion or reflection", stim: "a short scenario with the question 'what would you do?'", evidence: "pupils' reasoning and the facts given", kit: ["Scenario cards", "Ground rules visible (no personal disclosures, respect, right to pass)", "Signposting information for support"], assess: ["Listen for pupils applying the language and strategies", "Anonymous question box to find out what to follow up", "A short written action plan"], homework: ["Talk with a trusted adult about one idea from the lesson", "Write down two strategies you could use in a similar situation", "Notice an example of today's idea this week"] },
  drama: { model: "a demonstration of the technique in role", task: "a scene to make, rehearse and share", stim: "a freeze frame or a short piece of text to bring to life", evidence: "what pupils show and what the audience notices", kit: ["Space cleared and checked", "Script extracts or stimulus", "Props if needed"], assess: ["Peer feedback using two agreed drama terms", "Watch each group and note one strength", "Pupils write a short evaluation using key terms"], homework: ["Learn your lines or your part of the scene", "Write about how you used voice and movement to show your character", "Watch a short performance and describe one technique"] },
  dt: { model: "a demonstration of the technique, safely", task: "a making, testing or design task", stim: "an everyday product and the question 'who is it for and how does it work?'", evidence: "tests, measurements and the specification", kit: ["Tools and materials checked and counted", "Safety equipment and rules visible", "Design brief and specification"], assess: ["Check the product against the specification, point by point", "Pupils annotate their design with what and why", "Ask pupils to explain one decision and the alternative they rejected"], homework: ["Sketch two more ideas and annotate them", "Research an existing product and note three features", "Write an evaluation of what you made so far"] },
  other: { model: "a worked example with the thinking aloud", task: "a short task that uses the new idea", stim: "a question or image on the board", evidence: "examples and reasons", kit: ["Task sheets or slides", "Mini whiteboards or paper", "Timer"], assess: ["Mini whiteboard check during the lesson", "Short written exit task", "Questioning around the room"], homework: ["A short retrieval quiz on today's key ideas", "Explain today's idea to someone at home", "No homework this time; use the time to rest"] },
};
export const PRACTICAL_KIT = {
  science: ["Equipment for each group, counted out", "Goggles and any protective equipment", "Clean-up materials and a labelled waste container"],
  maths: ["Cubes, counters, rulers or protractors for each pair"], art: ["Aprons and covered tables", "Water pots, cloths, paper towels"], dt: ["Tools counted out and back", "Aprons, goggles and the correct safety equipment"],
  pe: ["Equipment for the whole class", "Suitable footwear and kit checked"], music: ["Enough instruments for all pairs", "Space for groups to rehearse"], computing: ["Physical computing or unplugged cards"], geography: ["Fieldwork equipment, clipboards and recording sheets"],
};
export const glossaryFor = (subject) => GLOSSARY[subject] ?? GLOSSARY.other;
export const misconceptionsFor = (subject) => MISCONCEPTIONS[subject] ?? MISCONCEPTIONS.other;
export const flavourFor = (subject) => FLAVOUR[subject] ?? FLAVOUR.other;
