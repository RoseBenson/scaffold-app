// Additional common misconceptions. Original wording. Format per line: keywords|misconception|what to do about it.
const mc = (s) => s.trim().split("\n").map((l) => { const [kw, text, fix] = l.split("|").map((x) => x.trim()); return { kw: kw.split(",").map((k) => k.trim()).filter(Boolean), text, fix }; });

export const EXTRA_MISC = {
  english: mc(`its,it's,apostrophe|It's and its are interchangeable.|Teach the swap test: say "it is" or "it has" in its place. If that works, use it's; otherwise use its.
comma,splice,clause|A comma is enough to join two complete sentences.|Show a comma splice and fix it three ways: full stop, semicolon, or a joining word.
paragraph,structure,essay|A new paragraph starts whenever the page looks full.|Link each paragraph to one idea, and mark where the time, place, topic or speaker changes.
metaphor,simile,language|A simile and a metaphor are the same thing.|Sort examples by whether they use like or as, and rewrite each simile as a metaphor.
verb,tense,past|Every past tense verb ends in -ed.|List irregular verbs from the class's own writing and sort them by pattern.
there,their,they're,homophone|Homophones can be fixed by guessing which looks right.|Give a memory hook for each word and have pupils proofread a short passage for only one pair.
narrator,viewpoint,first person|The narrator is always the author.|Write the same scene from two narrators and ask what each knows and misses.
quote,quotation,evidence|A long quotation is stronger evidence than a short one.|Model trimming a quotation to the key words and explaining only those words.
speech,dialogue,punctuation|Speech marks go around a whole sentence, including who said it.|Colour the spoken words only, then punctuate the line before the tag.
conjunction,and,because|Never start a sentence with a conjunction.|Show published sentences starting with 'But' or 'And' and discuss when it works.
adverb,ly|Adverbs always end in -ly.|Find adverbs like 'fast' and 'often' and test with: does it tell how, when or where?
capital,proper noun|Important words need a capital letter.|Teach the rule: names of particular people, places and days. Sort words into two piles.
character,personality,trait|A character's feelings are always stated outright.|Practise reading actions and speech for clues before naming the emotion.
plan,planning,draft|Good writers do not plan, they just write.|Show a writer's messy plan and compare two drafts, one planned and one not.
proofread,edit,redraft|Proofreading means fixing spelling only.|Give a proofreading checklist covering meaning, punctuation and word choice in separate passes.
topic sentence,point|The first sentence has to be a hook.|Compare a hooky opener with a clear topic sentence and decide which job each does.
alliteration,sound,technique|Spotting a technique earns marks by itself.|Always follow 'what' with 'effect': what does this make the reader think or feel?
fact,opinion,persuasive|If it sounds sure, it must be a fact.|Sort statements by what could be checked, and underline signal words such as 'clearly'.
synonym,vocabulary,word|A bigger word is always a better word.|Replace a long word with a plain one in a sentence and decide which fits the reader.
pronoun,reference|A pronoun can point at any noun nearby.|Read a sentence with a vague 'it' and ask pupils to name what it points to.
skim,scan,reading|Reading well means reading every word at the same pace.|Model skimming for gist and scanning for a name or date, and say when to use which.
rhyme scheme,stanza|Every stanza has to be the same length.|Show a poem with uneven stanzas and discuss why the poet chose each break.
semicolon,colon|A colon and a semicolon do the same job.|A colon introduces; a semicolon joins two balanced sentences. Give each a sentence frame.
plural,singular,agreement|A group word always takes a plural verb.|Read aloud 'the team is' and 'the team are' and discuss when each is used.`),
  maths: mc(`percent,percentage|A percentage cannot be more than 100.|Use a growth example, such as a price rise to 120% of its old value, and show it on a bar.
estimate,rounding|Estimating means guessing.|Round each number to one significant figure and show how the estimate checks the exact answer.
divide,division,quotient|Division always makes a number smaller.|Divide 6 by 0.5 on a number line and ask what the answer shows.
angle,triangle,degrees|The angles of a triangle depend on its size.|Cut off the corners of several triangles and fit them along a line.
square,root,power,index|Squaring a number means doubling it.|Draw 4 by 4 and 4 plus 4 as squares and rows. Read 4 squared aloud as four fours.
brackets,order,bidmas,bodmas|Calculations are always done left to right.|Rewrite 2 + 3 x 4 with a worked tree and show why the multiplication is done first.
inequality,less than,greater|The inequality sign always points to the bigger number.|Read it as a mouth that opens towards the bigger value, then test with a number line.
probability,chance,random|If it has not happened for a while, it is due.|Flip a coin 20 times in pairs and discuss streaks. Each flip is independent.
coordinate,graph,axes|You can read coordinates in any order.|Use 'along the corridor, then up the stairs' and plot points in both orders to see the difference.
scale,enlargement,similar|Enlarging a shape by 2 doubles its area.|Enlarge a square on squared paper and count the unit squares.
rounding,decimal places,significant|Significant figures and decimal places are the same.|Round 0.004567 both ways and say which digits count.
prime,factor,multiple|1 is a prime number, and every odd number is prime.|Test with the definition: exactly two factors. List the factors of 1, 9 and 15.
remainder,division,share|A remainder must always be written as a decimal.|Match each context to the form of remainder that makes sense: whole items, a fraction or a decimal.
sequence,nth term|The nth term is the next term in the sequence.|Substitute n = 1, 2, 3 and compare with the sequence to show what the rule is.
volume,capacity,cube|Volume is measured in the same units as area.|Fill a cuboid with unit cubes and name the unit as cubic.
ratio,proportion,part|A ratio of 2:3 means one part is two-thirds.|Draw a bar with five equal parts and shade two and three.
simplify,expression,like terms|You can add any terms with letters together.|Use objects such as apples and bananas to show which terms are alike.
bar,chart,graph,axis|A graph axis can start anywhere without changing the message.|Draw the same data with a truncated and a full axis, and ask which one is fair.
circle,circumference,diameter,radius|The diameter is half of the radius.|Draw a circle, mark both, and make pupils label them from memory.
speed,distance,time|Speed means how far something has gone.|Give two journeys with the same distance and different times, and ask which one is faster and why.
subtract,take away,difference|Subtraction is always 'big minus small'.|Show 5 - 8 on a number line and explain the result in context, such as money owed.
zero,place holder,place value|Zero means nothing so it can be left out.|Write 305 and 35 with place-value counters and compare what changes.
rate,unit,price|The better deal is always the one with the bigger number.|Compare unit prices side by side and decide which is bigger value per gram.`),
  science: mc(`force,motion,friction|A force is needed to keep an object moving.|Use a sliding puck on ice and ask what makes it stop. Balanced forces mean no change in speed.
heavy,mass,weight|Mass and weight are the same thing.|Compare an object on Earth and on the Moon using a newton meter and a balance.
cell,organism,plant|Plant cells and animal cells have no differences beyond shape.|Label both on a diagram and make a Venn comparison of the parts and their jobs.
food chain,energy,producer|Energy is made by the animals at the top of the chain.|Trace the energy from the Sun, through producers, and show what is lost at each step.
gas,air,matter|Gases have no mass because they cannot be seen.|Weigh a balloon before and after inflating, and a flat versus a pumped ball.
melt,dissolve,solution|Melting and dissolving are the same.|Compare ice melting with sugar dissolving and ask what each one needs.
circuit,current,electric|Current is used up as it goes round the circuit.|Measure current either side of a bulb and talk about energy being transferred.
photosynthesis,plant,food|Plants take in food through their roots.|Weigh soil before and after a plant grows and discuss where the mass came from.
reaction,chemical,change|If a substance looks different, it must be a chemical change.|Compare melting wax with burning wax and list the evidence of a new substance.
atom,particle,element|Atoms are the same as molecules.|Use particle diagrams to sort elements, compounds and mixtures.
evaporate,boil,water|Boiling and evaporation are the same.|Show a puddle drying at room temperature and compare it with a kettle boiling.
seasons,earth,sun|Summer happens because the Earth is nearer the Sun.|Use a lamp and globe to show how tilt changes the angle and length of the day.
sound,vibration,wave|Sound travels faster through air than through a solid.|Tap a desk with an ear to it and contrast it with sound across the room.
variable,fair test,control|A fair test means changing as many things as possible.|Change one variable and keep the others the same; practise naming them for a given test.
magnet,magnetic,metal|All metals are attracted by magnets.|Test coins, foil and paper clips and sort the results.
gravity,fall,drop|Heavier objects fall faster in all situations.|Drop a sheet of paper flat and scrunched, then discuss air resistance.
acid,alkali,ph|Acids are always dangerous and alkalis are always safe.|Test household substances and say that concentration matters, not only the label.
respiration,breathing,energy|Respiration is the same as breathing.|Separate gas exchange from the release of energy in cells with two labelled diagrams.
heat,temperature,thermal|Heat and temperature mean the same thing.|Compare a bath and a cup of water at the same temperature and discuss the energy in each.
speed,graph,distance time|A line going up on a distance-time graph means the object is speeding up.|Read the gradient: a steeper line means faster, a flat line means stopped.
inherit,gene,dna|Characteristics are inherited from only one parent.|Use a family-trait example and trace which comes from each parent.
decompose,rot,microbe|Things rot because they get old.|Compare covered and uncovered food and discuss the role of microbes.
moon,phase,shadow|Moon phases are caused by the Earth's shadow.|Use a ball and lamp to show that half of the Moon is always lit.`),
};
