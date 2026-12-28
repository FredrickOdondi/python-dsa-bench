// The last part of the data course: models that learn from examples. Same shape and same rules as data-lessons.mjs:
// real pandas, numpy, matplotlib and scikit-learn run every program at build time.
const PD = "import pandas as pd\n", NP = "import pandas as pd\nimport numpy as np\n", PLT = "import pandas as pd\nimport matplotlib.pyplot as plt\n", ALL = "import pandas as pd\nimport numpy as np\nimport matplotlib.pyplot as plt\n";
export const MODELS = "Data science: models that learn";
const M = `mangoes = pd.read_csv("mangoes.csv")\n`, R = `riders = pd.read_csv("riders.csv")\n`, C = `clinic = pd.read_csv("clinic.csv")\n`, D = `runs = pd.read_csv("deliveries.csv")\nkm, minutes = runs["km"], runs["minutes"]\n`, S = `shoppers = pd.read_csv("shoppers.csv")\n`, SIGNS = `signs = pd.read_csv("signs.csv")\n`;
const PAINT = `colour = mangoes["state"].map({"ripe": "orange", "not yet": "seagreen"})\n`;
const num = (r, re) => +r.out.match(re)[1];

export const SCIENCE = [
  {
    id: "ds-luck", part: MODELS, title: "Was it just luck?",
    goal: "Two groups are never exactly equal. Before you believe a difference, find out how big a difference plain luck can make.",
    ask: {
      say: "Asha tried two shop signs, a bright one and a plain one, on 48 days. On bright-sign days she sold about 5 more samosas. Maybe the sign works. Maybe she had some lucky days.",
      code: `${PD}${SIGNS}means = signs.groupby("sign")["sold"].mean()\ngap = means["bright"] - means["plain"]\nlucky = 0\nfor k in range(500):\n    mixed = signs["sign"].sample(frac=1, random_state=k).values\n    fake = signs.groupby(mixed)["sold"].mean()\n    if abs(fake["bright"] - fake["plain"]) >= gap:\n        lucky = lucky + 1\nprint("Almost never" if lucky < 25 else "Quite often")`,
      q: "We shuffle the sign labels like cards and deal them back onto the days, 500 times. Now the signs mean nothing. How often will luck alone make a gap this big?",
      options: ["Almost never", "Quite often", "Every time"], answer: 0,
      after: "The shuffled labels can't have an effect, so any gap they make is pure luck. Luck almost never made one this big. That's good evidence that the sign did something.",
    },
    watch: {
      say: "First the real gap. Then 500 gaps made by shuffling. Then we see where the real one stands.", end: "Luck makes gaps around 0, and rarely past 4 either way. The real gap stands alone at 5.4.",
      code: `${PLT}${SIGNS}means = signs.groupby("sign")["sold"].mean()\ngap = means["bright"] - means["plain"]\nfakes = []\nfor k in range(500):\n    mixed = signs["sign"].sample(frac=1, random_state=k).values\n    m = signs.groupby(mixed)["sold"].mean()\n    fakes.append(m["bright"] - m["plain"])\nplt.hist(fakes, bins=range(-8, 9))\nplt.axvline(gap, color="tomato")`,
      ask: [{ l: 5, op: "maths", q: "Bright days sold about 35, plain days about 30. What's `gap`?", get: "ans", no: ["0.5", "65"] }, { l: 12, op: "chart", q: "The bars are gaps made by luck. Where will the real gap stand?", get: "text:Out past nearly all the bars", no: ["Right in the middle", "Exactly on 0"] }],
    },
    play: {
      say: "Swap what we compare, and how many days we look at. The program prints how often luck alone makes a gap at least as big as the real one.",
      code: `${PLT}signs = pd.read_csv("signs.csv").head({{days}})\nmeans = signs.groupby("sign")[{{what}}].mean()\ngap = abs(means["bright"] - means["plain"])\nfakes = []\nfor k in range(500):\n    mixed = signs["sign"].sample(frac=1, random_state=k).values\n    m = signs.groupby(mixed)[{{what}}].mean()\n    fakes.append(m["bright"] - m["plain"])\nplt.hist(fakes, bins=24)\nplt.axvline(gap, color="tomato")\nplt.axvline(-gap, color="tomato")\nprint(sum(abs(f) >= gap for f in fakes) / 500)`,
      knobs: { what: ['"sold"', '"tips"'], days: ["8", "16", "48"] },
      tell: { '"sold"|8': "A gap of 5, but only 8 days. Luck makes one this big more than 1 time in 10, so you can't be sure yet.", '"sold"|16': "Twice the days, and luck can hardly ever do it.", '"sold"|48': "48 days. In 500 shuffles, luck never got there.", '"tips"|16': "Luck does this more often than not. No news here.", '"tips"|8': "The gap in tips looks big, but luck makes a gap like that all the time. Tips jump about a lot.", '"tips"|48': "Even after 48 days there's nothing here. The sign doesn't change the tips." },
      goals: [{ say: "Find a gap that luck makes more than half the time.", win: (r) => +r.out > 0.5 }, { say: "Find the fewest days that make the `sold` gap believable: luck gets there less than 1 time in 100.", win: (r) => r.src.includes('["sold"]') && r.src.includes("head(16)") && +r.out < 0.01 }],
    },
    write: [
      { title: "Measure the gap", level: "Warm-up", prompt: "Put the gap in `answer`: the mean `sold` on bright days, minus the mean `sold` on plain days.", starter: `${PD}${SIGNS}`, solution: `${PD}${SIGNS}means = signs.groupby("sign")["sold"].mean()\nanswer = means["bright"] - means["plain"]`, hint: "Group by `sign`, take the mean of `sold`, then look up `\"bright\"` and `\"plain\"` by name." },
      { title: "How often is it luck?", level: "Core", prompt: "This is only the first 8 days. `gap` and 200 shuffled gaps in `fakes` are ready. Put the share of fakes that are at least as big as `gap`, in either direction, in `answer`. For example, 50 out of 200 is 0.25.", starter: `${PD}signs = pd.read_csv("signs.csv").head(8)\nmeans = signs.groupby("sign")["sold"].mean()\ngap = means["bright"] - means["plain"]\nfakes = []\nfor k in range(200):\n    mixed = signs["sign"].sample(frac=1, random_state=k).values\n    m = signs.groupby(mixed)["sold"].mean()\n    fakes.append(m["bright"] - m["plain"])\n`, solution: `${PD}signs = pd.read_csv("signs.csv").head(8)\nmeans = signs.groupby("sign")["sold"].mean()\ngap = means["bright"] - means["plain"]\nfakes = []\nfor k in range(200):\n    mixed = signs["sign"].sample(frac=1, random_state=k).values\n    m = signs.groupby(mixed)["sold"].mean()\n    fakes.append(m["bright"] - m["plain"])\ncount = 0\nfor f in fakes:\n    if abs(f) >= gap:\n        count = count + 1\nanswer = count / 200`, hint: "Count with a loop, like you did in the fundamentals. `abs(f)` drops the minus sign. Then divide the count by 200." },
    ],
    habit: { name: "Ask luck first", say: "When two groups differ, shuffle the labels and see what luck can do. If luck does it easily, you haven't found anything yet. Scientists call the share a p-value." },
  },
  {
    id: "ds-near", part: MODELS, title: "Ask the nearest neighbours",
    goal: "The simplest model that learns: to guess something new, find the examples most like it and copy their answer.",
    ask: {
      say: "40 mangoes. Someone pressed each one (`soft`, 0 to 10), smelled it (`smell`, 0 to 10), then cut it open to see if it was ripe. Now there's a new mango: soft 6, smell 7. We don't want to cut it.",
      code: `${NP}${M}mangoes["far"] = np.hypot(mangoes["soft"] - 6, mangoes["smell"] - 7)\nnear = mangoes.nsmallest(5, "far")\nprint(near["state"].mode()[0])`,
      q: "How can the other 40 tell us if it's ripe?",
      options: ["Find the ones most like it and see what they were", "Take the mean of all 40", "They can't. We have to cut it"], answer: 0, fixed: true,
      after: "`far` says how different each mango is from ours. The five least different were all ripe, so ours probably is too. That's a whole model, and it's called k-nearest neighbours.",
    },
    watch: {
      say: "Measure how far every mango is from the new one, keep the five nearest, let them vote. Then see it on a chart.", end: "On the chart, “nearest” is just what it sounds like. The red wires are the five votes, and all five say ripe.",
      code: `${ALL}${M}mangoes["far"] = np.hypot(mangoes["soft"] - 6, mangoes["smell"] - 7)\nnear = mangoes.nsmallest(5, "far")\nprint(near["state"].value_counts())\n${PAINT}plt.scatter(mangoes["soft"], mangoes["smell"], c=colour)\nplt.scatter([6], [7], c="tomato", s=90)\nfor i in near.index:\n    plt.plot([6, near["soft"][i]], [7, near["smell"][i]], color="tomato")`,
      ask: [{ l: 6, op: "nsmallest", q: "Which five mangoes should we ask?", get: "text:The five with the smallest far", no: ["The five with the biggest far", "The first five in the table"] }, { l: 11, op: "chart", q: "Our mango is the red pin. Where are its five neighbours on the chart?", get: "text:Right around it", no: ["Spread over the whole chart", "All in a row at the bottom"] }],
    },
    play: { tool: "near", file: "mangoes", x: "soft", y: "smell", cls: "state", yes: "ripe", xlabel: "Softness", ylabel: "Smell", say: "Drag the red mango anywhere. Orange pins were ripe, green ones not yet. The wires go to its nearest neighbours, and they vote.", goals: [{ say: "Find a spot where five neighbours are split 3 to 2.", when: "split" }, { say: "Find a spot where asking 1 neighbour and asking 9 give different answers.", when: "differ" }] },
    write: [
      { title: "Find the three nearest", level: "Warm-up", prompt: "A new mango is soft 5 and smells 5. The `far` column is ready. Put the 3 nearest mangoes in `answer`, as a table.", starter: `${NP}${M}mangoes["far"] = np.hypot(mangoes["soft"] - 5, mangoes["smell"] - 5)\n`, solution: `${NP}${M}mangoes["far"] = np.hypot(mangoes["soft"] - 5, mangoes["smell"] - 5)\nanswer = mangoes.nsmallest(3, "far")`, hint: "`nsmallest(how_many, \"column\")` keeps the rows with the smallest values in that column." },
      { title: "Let seven vote", level: "Core", prompt: "Another mango: soft 4, smell 6. Ask its 7 nearest neighbours. Put the word that wins the vote in `answer`.", starter: `${NP}${M}`, solution: `${NP}${M}mangoes["far"] = np.hypot(mangoes["soft"] - 4, mangoes["smell"] - 6)\nnear = mangoes.nsmallest(7, "far")\nanswer = near["state"].mode()[0]`, hint: "Three steps: make `far`, keep the 7 nearest, then `.mode()[0]` on their `state`. The mode is the value that turns up most." },
    ],
    habit: { name: "Like goes with like", say: "Films you might enjoy, a price for a house, the next word you'll type: many good guesses start with “what happened in the cases most like this one?”" },
  },
  {
    id: "ds-scale", part: MODELS, title: "Put them on the same ruler",
    goal: "Grams run into the hundreds. Softness stops at 10. If you mix them as they are, the big numbers win every argument.",
    ask: {
      say: "This time we compare mangoes by `weight` in grams and by `soft`, 0 to 10. A new one weighs 300 g and is soft 7.",
      code: `${NP}${M}by_weight = (mangoes["weight"] - 300).abs().mean()\nby_soft = (mangoes["soft"] - 7).abs().mean()\nprint("Weight" if by_weight > 10 * by_soft else "Both the same")`,
      q: "Which one will decide who counts as near?",
      options: ["Weight", "Softness", "Both the same"], answer: 0,
      after: "The mangoes differ by dozens of grams, but only by a few points of softness. So “nearest” means “weighs nearly the same”, and softness is ignored. That's bad: weight says nothing about being ripe.",
    },
    watch: {
      say: "The fix: slide each column down to start at 0, then divide by its range so it ends at 1.", end: "Both columns now run from 0 to 1. The ripe ones sit high, because they're soft. Left or right makes no difference, so weight doesn't matter.", quick: [7],
      code: `${PLT}${M}w = mangoes["weight"]\nmangoes["w"] = (w - w.min()) / (w.max() - w.min())\ns = mangoes["soft"]\nmangoes["s"] = (s - s.min()) / (s.max() - s.min())\n${PAINT}plt.scatter(mangoes["w"], mangoes["s"], c=colour)`,
      ask: [{ l: 5, op: "newcol", q: "The heaviest mango weighs 419 g. What will it be in the new column?", get: "text:1", no: ["419", "0"] }, { l: 9, op: "chart", q: "Orange is ripe, green is not yet. What will split them?", get: "text:Softness, up and down", no: ["Weight, left and right", "Nothing at all"] }],
    },
    play: {
      say: "Every mango takes a turn as the new one, and its 5 nearest neighbours guess its state. Change the two rulers and see how many they get right out of 40.",
      code: `${ALL}${M}w = mangoes["weight"]\ns = mangoes["soft"]\nw = {{weight}}\ns = {{soft}}\nright = 0\nfor i in mangoes.index:\n    far = np.hypot(w - w[i], s - s[i]).drop(i)\n    vote = mangoes["state"][far.nsmallest(5).index].mode()[0]\n    if vote == mangoes["state"][i]:\n        right = right + 1\nprint(right, "of 40 right")\n${PAINT}top = max(w.max(), s.max())\nplt.scatter(w, s, c=colour)\nplt.xlim(-0.05 * top, 1.05 * top)\nplt.ylim(-0.05 * top, 1.05 * top)`,
      knobs: { weight: ["w", "w / 1000", "(w - w.min()) / (w.max() - w.min())"], soft: ["s", "(s - s.min()) / (s.max() - s.min())"] },
      tell: { "w|s": "Grams against points. On a fair square, every pin lies flat on the floor: softness has no say. The votes are little better than tossing a coin.", "w|(s - s.min()) / (s.max() - s.min())": "You squeezed the wrong one. Softness was already the quiet one, and it still has no say.", "w / 1000|s": "Now it's in kilos, and weight has no say. That works here only because weight doesn't matter for ripeness. You can't count on that luck.", "w / 1000|(s - s.min()) / (s.max() - s.min())": "Kilos only spread over a quarter of a kilo, so softness still decides nearly everything.", "(w - w.min()) / (w.max() - w.min())|s": "Weight now runs from 0 to 1, but softness still runs to 9. Now softness wins every argument.", "(w - w.min()) / (w.max() - w.min())|(s - s.min()) / (s.max() - s.min())": "Both run from 0 to 1. The pins fill the square and each one gets an equal say." },
      goals: [{ say: "Make the neighbours guess as badly as you can.", win: (r, all) => num(r, /(\d+) of/) === Math.min(...all.map((x) => num(x, /(\d+) of/))) }, { say: "Give weight and softness an equal say, so the pins fill the square.", win: (r) => r.src.includes("w = (w - w.min())") && r.src.includes("s = (s - s.min())") }],
    },
    write: [
      { title: "Squeeze a column", level: "Warm-up", prompt: "Squeeze the `smell` column so its smallest value becomes 0 and its biggest becomes 1. Put the new column in `answer`.", starter: `${PD}${M}`, solution: `${PD}${M}smell = mangoes["smell"]\nanswer = (smell - smell.min()) / (smell.max() - smell.min())`, hint: "Take the smallest away from every value. Then divide by the range, which is the biggest minus the smallest. Mind the brackets." },
      { title: "Squeeze the new one too", level: "Stretch", prompt: "A new mango weighs 200 g and is soft 6. The columns `w` and `s` are already squeezed. Squeeze the new mango with the same rulers, then let its 5 nearest neighbours vote. Put the winning word in `answer`.", starter: `${NP}${M}weight = mangoes["weight"]\nsoft = mangoes["soft"]\nmangoes["w"] = (weight - weight.min()) / (weight.max() - weight.min())\nmangoes["s"] = (soft - soft.min()) / (soft.max() - soft.min())\n`, solution: `${NP}${M}weight = mangoes["weight"]\nsoft = mangoes["soft"]\nmangoes["w"] = (weight - weight.min()) / (weight.max() - weight.min())\nmangoes["s"] = (soft - soft.min()) / (soft.max() - soft.min())\nnew_w = (200 - weight.min()) / (weight.max() - weight.min())\nnew_s = (6 - soft.min()) / (soft.max() - soft.min())\nmangoes["far"] = np.hypot(mangoes["w"] - new_w, mangoes["s"] - new_s)\nanswer = mangoes.nsmallest(5, "far")["state"].mode()[0]`, hint: "200 g on the new ruler is `(200 - weight.min()) / (weight.max() - weight.min())`. Do the same for softness, then it's the last lesson again." },
    ],
    habit: { name: "Same ruler first", say: "Before a model measures distance, put every column on the same scale. And use the old rulers for anything new: a new mango doesn't get a ruler of its own." },
  },
  {
    id: "ds-tree", part: MODELS, title: "Ask good questions, in order",
    goal: "A decision tree plays twenty questions. It tries every yes-or-no question it could ask, keeps the one that splits people best, then asks again on each side.",
    ask: {
      say: "80 people waited for a delivery. We know how long they waited, how old they are, and whether they ever ordered again. You may ask one question to guess who comes back.",
      code: `${PD}${R}back = riders["back"] == "yes"\nby_wait = ((riders["wait"] < 9) != back).sum()\nby_age = ((riders["age"] > 34) != back).sum()\nprint("Are you over 34?" if by_age < by_wait else "Did you wait under 9 minutes?")`,
      q: "Which question makes fewer mistakes?",
      options: ["Did you wait under 9 minutes?", "Are you over 34?"], answer: 1,
      after: "Age makes 14 mistakes. The wait makes 29. A guess is easy to say, but counting settles it. And nothing stops us asking a second question afterwards.",
    },
    watch: {
      say: "One question first. Then a loop asks all 50 of them, and the lowest point on the chart is the best one.", end: "The lowest point is 14 mistakes, at “over 34”. A computer finds it by trying them all. That's what a tree does at every step.",
      code: `${PLT}${R}back = riders["back"] == "yes"\nguess = riders["age"] > 50\nprint((guess != back).sum())\nages = list(range(18, 68))\nwrong = [((riders["age"] > a) != back).sum() for a in ages]\nplt.plot(ages, wrong)\nplt.xlabel("over this age?")\nplt.ylabel("mistakes")\nbest = ages[wrong.index(min(wrong))]\nplt.axvline(best, color="tomato")`,
      ask: [{ l: 6, op: "sum", q: "We guess that people over 50 come back. A lamp lights wherever the guess is wrong. How many mistakes?", get: "ans", no: ["0", "80"] }, { l: 13, op: "chart", q: "Where on the curve is the best question?", get: "text:At the lowest point", no: ["At the highest point", "Always in the middle"] }],
    },
    play: { tool: "tree", file: "riders", x: "wait", y: "age", cls: "back", yes: "yes", xlabel: "Minutes waited", ylabel: "Age", say: "Orange riders came back, green ones didn't. Slide the wall to split them. Each side guesses whatever most of its pins are. Rings mark the mistakes.", goals: [{ say: "With one question, get down to 15 mistakes or fewer.", when: "one" }, { say: "With two questions, get down to 6 or fewer. The best single question isn't always the best start, so you may have to start again.", when: "two" }] },
    write: [
      { title: "Count the mistakes", level: "Warm-up", prompt: "The rule: “people who waited under 12 minutes come back”. Put the number of riders it gets wrong in `answer`.", starter: `${PD}${R}back = riders["back"] == "yes"\n`, solution: `${PD}${R}back = riders["back"] == "yes"\nguess = riders["wait"] < 12\nanswer = (guess != back).sum()`, hint: "Make a column of guesses: `riders[\"wait\"] < 12`. A mistake is wherever the guess and `back` differ, and `!=` asks that of every row." },
      { title: "Find the best wall", level: "Core", prompt: "Look only at riders who are 45 or younger. For which whole number of minutes, from 2 to 24, does “waited less than this” make the fewest mistakes? Put that number in `answer`. If two are equally good, take the smaller.", starter: `${PD}${R}young = riders[riders["age"] <= 45]\nback = young["back"] == "yes"\n`, solution: `${PD}${R}young = riders[riders["age"] <= 45]\nback = young["back"] == "yes"\nanswer = 2\nfewest = 100\nfor cut in range(2, 25):\n    wrong = ((young["wait"] < cut) != back).sum()\n    if wrong < fewest:\n        fewest = wrong\n        answer = cut`, hint: "It's the “find the smallest” loop: keep the best so far, and replace it only when you find one with fewer mistakes." },
    ],
    habit: { name: "Questions you can read", say: "You can read a tree out loud and argue with it. When people have to trust a decision, that's often worth more than one extra point of accuracy." },
  },
  {
    id: "ds-wrong", part: MODELS, title: "Two ways to be wrong",
    goal: "Missing a sick person and frightening a healthy one are different mistakes. “Percent right” hides which one your model makes.",
    ask: {
      say: "A clinic saw 120 people. 15 of them were sick. Someone sells the clinic a cheap test. It says “you're well” to everybody.",
      code: `${PD}${C}well = clinic["sick"] == "no"\nprint(f"{round(well.mean() * 100)}% right, and useless")`,
      q: "How good is that test?",
      options: ["0% right", "88% right, and useless", "88% right, so buy it"], answer: 1,
      after: "It's right about every healthy person, and most people are healthy. It also misses all 15 who need help. When one answer is rare, “percent right” tells you almost nothing.",
    },
    watch: {
      say: "A better test gives a score, and an alarm rings at 50 or more. Four things can happen, so we count four boxes.", end: "The four boxes tell the whole story: 13 caught, 2 missed, 12 false alarms, and 93 left in peace.",
      code: `${PD}${C}sick = clinic["sick"] == "yes"\nalarm = clinic["score"] >= 50\nprint(pd.crosstab(clinic["sick"], alarm))\ncaught = (sick & alarm).sum()\nrecall = caught / sick.sum()\nprecision = caught / alarm.sum()\nprint("share of the sick we caught:", round(recall, 2))\nprint("share of alarms that were real:", round(precision, 2))`,
      ask: [{ l: 6, op: "sum", q: "Read it off the four boxes. How many sick people set off the alarm?", get: "ans", no: ["15", "2"] }, { l: 8, op: "maths", q: "The alarm rang 25 times, and 13 of those people were sick. About what share of the alarms were real?", get: "text:About half", no: ["Nearly all", "Almost none"] }],
    },
    play: { tool: "alarm", file: "clinic", x: "score", cls: "sick", yes: "yes", xlabel: "Test score", ylabel: "People", say: "Red is sick, blue is well. The alarm rings for everyone on the right of the wire. Slide it.", goals: [{ say: "Miss nobody, with as few false alarms as you can.", when: "all" }, { say: "Now the other way: no false alarms at all, and still catch as many as you can.", when: "none" }] },
    write: [
      { title: "How many did we catch?", level: "Warm-up", prompt: "The alarm now rings at 55 or more. Put the share of sick people it catches in `answer`, between 0 and 1. This number is called recall.", starter: `${PD}${C}sick = clinic["sick"] == "yes"\n`, solution: `${PD}${C}sick = clinic["sick"] == "yes"\nalarm = clinic["score"] >= 55\nanswer = (sick & alarm).sum() / sick.sum()`, hint: "People who are sick and set off the alarm, divided by all the sick people. `&` needs both to be True." },
      { title: "Can you believe the alarm?", level: "Core", prompt: "The alarm rings at 60 or more. Of the people it rings for, what share are really sick? Put it in `answer`. This number is called precision.", starter: `${PD}${C}sick = clinic["sick"] == "yes"\n`, solution: `${PD}${C}sick = clinic["sick"] == "yes"\nalarm = clinic["score"] >= 60\nanswer = (sick & alarm).sum() / alarm.sum()`, hint: "The same people on top. This time divide by everyone the alarm rang for." },
    ],
    habit: { name: "Which mistake costs more?", say: "Recall asks “how many did we catch?” Precision asks “can I believe the alarm?” Pushing one up usually pulls the other down, so decide which mistake is worse before you pick the line." },
  },
  {
    id: "ds-down", part: MODELS, title: "Walk downhill in the fog",
    goal: "How does a model find its best number? It stands somewhere, feels which way is down, takes a step, and does it again.",
    ask: {
      showAt: "end",
      say: "We think a delivery takes `b` minutes for every kilometre. The chart shows how wrong each `b` is: high means a big miss. You're standing at b = 1 in thick fog, so you can only feel the ground under your feet.",
      code: `${ALL}${D}tries = np.linspace(0, 8, 33)\nmiss = [((b * km - minutes) ** 2).mean() for b in tries]\nplt.plot(tries, miss)\nplt.xlabel("b")\nplt.ylabel("how wrong")\nplt.scatter([1], [((1 * km - minutes) ** 2).mean()], c="tomato", s=90)\nprint("Right, to a bigger b" if miss[8] < miss[4] else "Left, to a smaller b")`,
      q: "Which way should you step?",
      options: ["Right, to a bigger b", "Left, to a smaller b", "Stay here"], answer: 0,
      after: "The ground falls to the right, so that's the way. You never have to see the whole valley. The slope under your feet is enough.",
    },
    watch: {
      say: "Find the slope, take one step the other way. Then a loop does it ten more times.", end: "Nobody told `b` where the bottom was. The ground gets flatter near it, so the steps shrink by themselves.",
      code: `${ALL}${D}b = 1\nslope = (2 * (b * km - minutes) * km).mean()\nb = b - 0.005 * slope\npath = [1, b]\nfor step in range(10):\n    slope = (2 * (b * km - minutes) * km).mean()\n    b = b - 0.005 * slope\n    path.append(b)\ntries = np.linspace(0, 8, 33)\nplt.plot(tries, [((t * km - minutes) ** 2).mean() for t in tries])\nplt.scatter(path, [((p * km - minutes) ** 2).mean() for p in path], c="tomato")`,
      ask: [{ l: 7, op: "mean", q: "At b = 1 the ground falls away to the right. What kind of number is `slope`?", get: "text:Below zero", no: ["Above zero", "Exactly zero"] }, { l: 16, op: "chart", q: "Each red pin is one step. How will the steps change on the way down?", get: "text:They get smaller near the bottom", no: ["They get bigger and bigger", "They're all the same size"] }],
    },
    play: { tool: "down", file: "deliveries", x: "km", y: "minutes", xlabel: "b: minutes for each km", ylabel: "How wrong", say: "The arrow shows which way is down. Choose how big your steps are, then walk.", goals: [{ say: "Reach the bottom in 6 steps or fewer.", when: "quick" }, { say: "Now take steps so big that you climb out of the valley.", when: "fly" }] },
    write: [
      { title: "Feel the slope", level: "Warm-up", prompt: "You're at `b = 6`. Work out the slope there and put it in `answer`. Use the same formula as before.", starter: `${PD}${D}b = 6\n`, solution: `${PD}${D}b = 6\nanswer = (2 * (b * km - minutes) * km).mean()`, hint: "`(2 * (b * km - minutes) * km).mean()`. Before you run it: you're past the bottom, so should it be above or below zero?" },
      { title: "Walk to the bottom", level: "Core", prompt: "Start at `b = 0`. Take 50 steps. Each step takes away 0.01 times the slope. Put where you end up in `answer`.", starter: `${PD}${D}b = 0\n`, solution: `${PD}${D}b = 0\nfor step in range(50):\n    slope = (2 * (b * km - minutes) * km).mean()\n    b = b - 0.01 * slope\nanswer = b`, hint: "A loop with two lines inside: find the slope where you are now, then move `b`. Both have to happen every time round." },
    ],
    habit: { name: "Small steps downhill", say: "This walk is called gradient descent. The big language models learned the same way: billions of numbers instead of one `b`, all stepping downhill together." },
  },
  {
    id: "ds-groups", part: MODELS, title: "Find groups nobody told you about",
    goal: "So far every example came with an answer. Sometimes there aren't any. You can still ask: which of these belong together?",
    ask: {
      say: "48 shoppers. We know how many times each one visits in a month, and how many items they buy each time. Nobody has sorted them into kinds.",
      code: `${PLT}${S}plt.scatter(shoppers["visits"], shoppers["items"])\nplt.xlabel("visits a month")\nplt.ylabel("items each time")`,
      showAt: "end",
      q: "Look at the pins. How many kinds of shopper do you see?",
      options: ["1", "3", "10"], answer: 1, fixed: true,
      after: "Your eye found them straight away: people who pop in often for a little, people who come rarely for a little, and people who fill a basket. Now let's get Python to see it, because with ten columns your eye can't.",
    },
    watch: {
      say: "Put down three pegs, `a`, `b` and `c`, in poor places. Every shopper goes to the nearest peg. Then each peg moves to the middle of its shoppers.", end: "That's one round. The red pegs are already closer to the groups. Do it a few more times and they stop moving, which you'll see next.", quick: [6, 7],
      code: `${ALL}${S}shoppers["a"] = np.hypot(shoppers["visits"] - 3, shoppers["items"] - 10)\nshoppers["b"] = np.hypot(shoppers["visits"] - 8, shoppers["items"] - 10)\nshoppers["c"] = np.hypot(shoppers["visits"] - 18, shoppers["items"] - 10)\nshoppers["peg"] = shoppers[["a", "b", "c"]].idxmin(axis=1)\npegs = shoppers.groupby("peg")[["visits", "items"]].mean()\ncolour = shoppers["peg"].map({"a": "orange", "b": "seagreen", "c": "steelblue"})\nplt.scatter(shoppers["visits"], shoppers["items"], c=colour)\nplt.scatter(pegs["visits"], pegs["items"], c="tomato", s=200)`,
      ask: [{ l: 8, op: "idxmin", q: "Each row now has three distances. Which peg does a shopper go to?", get: "text:The one with the smallest distance", no: ["The one with the biggest distance", "Always peg a"] }, { l: 9, op: "mean", q: "Where should each peg move?", get: "text:To the mean of its own shoppers", no: ["To the mean of all 48", "To the shopper who buys most"] }],
    },
    play: { tool: "groups", file: "shoppers", x: "visits", y: "items", xlabel: "Visits a month", ylabel: "Items each time", start: [[3, 10], [8, 10], [18, 10]], say: "Drag the pegs yourself, or press the two buttons in turn: everyone picks a peg, then every peg moves to the middle of its group.", goals: [{ say: "Place three pegs by hand so the total distance is within 10% of the best.", when: "hand" }, { say: "Start from the poor places and let the buttons do it, until nothing moves.", when: "settle" }] },
    write: [
      { title: "Pick a peg", level: "Warm-up", prompt: "The three distances are ready. Put how many shoppers each peg gets in `answer`.", starter: `${NP}${S}shoppers["a"] = np.hypot(shoppers["visits"] - 5, shoppers["items"] - 4)\nshoppers["b"] = np.hypot(shoppers["visits"] - 9, shoppers["items"] - 15)\nshoppers["c"] = np.hypot(shoppers["visits"] - 20, shoppers["items"] - 5)\n`, solution: `${NP}${S}shoppers["a"] = np.hypot(shoppers["visits"] - 5, shoppers["items"] - 4)\nshoppers["b"] = np.hypot(shoppers["visits"] - 9, shoppers["items"] - 15)\nshoppers["c"] = np.hypot(shoppers["visits"] - 20, shoppers["items"] - 5)\nshoppers["peg"] = shoppers[["a", "b", "c"]].idxmin(axis=1)\nanswer = shoppers["peg"].value_counts()`, hint: "`shoppers[[\"a\", \"b\", \"c\"]].idxmin(axis=1)` gives the name of the smallest one in each row. Then count them." },
      { title: "Move the pegs", level: "Core", prompt: "Everyone has a peg. Move each peg to the middle of its own shoppers: put a table in `answer` with the mean `visits` and mean `items` for each `peg`.", starter: `${NP}${S}shoppers["a"] = np.hypot(shoppers["visits"] - 3, shoppers["items"] - 10)\nshoppers["b"] = np.hypot(shoppers["visits"] - 8, shoppers["items"] - 10)\nshoppers["c"] = np.hypot(shoppers["visits"] - 18, shoppers["items"] - 10)\nshoppers["peg"] = shoppers[["a", "b", "c"]].idxmin(axis=1)\n`, solution: `${NP}${S}shoppers["a"] = np.hypot(shoppers["visits"] - 3, shoppers["items"] - 10)\nshoppers["b"] = np.hypot(shoppers["visits"] - 8, shoppers["items"] - 10)\nshoppers["c"] = np.hypot(shoppers["visits"] - 18, shoppers["items"] - 10)\nshoppers["peg"] = shoppers[["a", "b", "c"]].idxmin(axis=1)\nanswer = shoppers.groupby("peg")[["visits", "items"]].mean()`, hint: "It's a groupby you already know. To press two columns at once, put a list of names in the brackets." },
    ],
    habit: { name: "The names are up to you", say: "The method, called k-means, finds groups. It doesn't know what they mean, or if they're useful. You look at the middles and give them names people understand." },
  },
  {
    id: "ds-kit", part: MODELS, title: "The professional's toolbox",
    goal: "You've built these models by hand, so you know what's inside them. Now meet scikit-learn, which does it in three lines: make a model, `fit` it, ask it.",
    ask: {
      say: "The same 80 riders, and a real decision tree that may ask two questions. A new customer is 30 and waited 5 minutes.",
      code: `${PD}from sklearn.tree import DecisionTreeClassifier\n${R}model = DecisionTreeClassifier(max_depth=2, random_state=0)\nmodel.fit(riders[["wait", "age"]], riders["back"])\nnew = pd.DataFrame({"wait": [5], "age": [30]})\nprint(model.predict(new)[0])`,
      q: "You found the two good questions yourself, a few lessons ago. Will this customer come back?",
      options: ["yes", "no"], answer: 0,
      after: "`fit` tried every wall on every column, just like your loop did. `predict` walked the new customer through the questions. A short wait means yes, even at 30.",
    },
    watch: {
      say: "The whole routine: lock some riders away, fit on the rest, score both, then read what the tree learned.", end: "Read it from the top: 45 or younger and waited 8 minutes or less, yes. Waited longer, no. Over 45, yes either way, so that last question changed nothing.",
      code: `${PD}from sklearn.model_selection import train_test_split\nfrom sklearn.tree import DecisionTreeClassifier, export_text\n${R}train, test = train_test_split(riders, test_size=20, random_state=3)\ncols = ["wait", "age"]\nmodel = DecisionTreeClassifier(max_depth=2, random_state=0)\nmodel.fit(train[cols], train["back"])\nprint(round(model.score(train[cols], train["back"]), 2))\nprint(round(model.score(test[cols], test["back"]), 2))\nprint(export_text(model, feature_names=cols))`,
      ask: [{ l: 5, op: "train_test_split", q: "80 riders, and 20 are locked away for the test. How many are left to learn from?", get: "n", no: ["20", "80"] }, { l: 10, op: "score", q: "Which score tells you how it will do on new customers?", get: "text:The one on the locked-away riders", no: ["The one on the riders it learned from", "Neither"] }],
    },
    play: {
      say: "Every model has the same `fit` and `score`, so you can swap one for another. The chart asks the model about every kind of rider: an orange pin means it says they'll come back. Which would you trust with new customers?",
      code: `${PLT}from sklearn.dummy import DummyClassifier\nfrom sklearn.model_selection import train_test_split\nfrom sklearn.neighbors import KNeighborsClassifier\nfrom sklearn.tree import DecisionTreeClassifier\n${R}train, test = train_test_split(riders, test_size=20, random_state=3)\ncols = ["wait", "age"]\nmodel = {{model}}\nmodel.fit(train[cols], train["back"])\nknown = model.score(train[cols], train["back"])\nnew = model.score(test[cols], test["back"])\nprint("right on known riders:", round(known, 2))\nprint("right on new riders:  ", round(new, 2))\neverywhere = pd.DataFrame([[w, a] for w in range(1, 25, 2) for a in range(16, 72, 4)], columns=cols)\npaint = {"yes": "orange", "no": "seagreen"}\nplt.scatter(everywhere["wait"], everywhere["age"], c=[paint[says] for says in model.predict(everywhere)])\nplt.xlabel("minutes waited")\nplt.ylabel("age")`,
      knobs: { model: ["DummyClassifier()", "DecisionTreeClassifier(max_depth=1)", "DecisionTreeClassifier(max_depth=2)", "DecisionTreeClassifier(random_state=0)", "KNeighborsClassifier(1)"] },
      tell: { "DummyClassifier()": "The lazy one: the whole chart is one colour. It gives the commonest answer every time. Anything you build has to beat this.", "DecisionTreeClassifier(max_depth=1)": "One question, so one straight wall. Better than lazy, and there's more to find.", "DecisionTreeClassifier(max_depth=2)": "Two questions cut out one corner. It misses a few known riders and does best on the new ones.", "DecisionTreeClassifier(random_state=0)": "No limit on questions, so it cuts little corners and strips until every known rider is right. It learned them by heart, and the new riders show it.", "KNeighborsClassifier(1)": "One neighbour, so every odd rider paints a patch of their own. Each known rider's nearest neighbour is itself, so of course that score is perfect." },
      goals: [{ say: "Find a model that is perfect on the riders it knows.", win: (r) => num(r, /known riders: +([\d.]+)/) === 1 }, { say: "Find the best one on new riders.", win: (r, all) => { const f = (x) => num(x, /new riders: +([\d.]+)/); return f(r) === Math.max(...all.map(f)); } }],
    },
    write: [
      { title: "Fit and ask", level: "Warm-up", prompt: "Make a `DecisionTreeClassifier(max_depth=2, random_state=0)` and fit it on `wait` and `age` to learn `back`. Then ask it about `new`: put `model.predict(new)[0]` in `answer`.", starter: `${PD}from sklearn.tree import DecisionTreeClassifier\n${R}new = pd.DataFrame({"wait": [20], "age": [25]})\n`, solution: `${PD}from sklearn.tree import DecisionTreeClassifier\n${R}new = pd.DataFrame({"wait": [20], "age": [25]})\nmodel = DecisionTreeClassifier(max_depth=2, random_state=0)\nmodel.fit(riders[["wait", "age"]], riders["back"])\nanswer = model.predict(new)[0]`, hint: "Three lines: make the model, `model.fit(the_columns, the_answers)`, then `model.predict(new)[0]`. The columns go in as a table, so use double brackets." },
      { title: "Neighbours, the short way", level: "Core", prompt: "Fit a `KNeighborsClassifier(5)` on `train`, using `soft` and `smell` to learn `state`. Put its score on `test` in `answer`.", starter: `${PD}from sklearn.neighbors import KNeighborsClassifier\n${M}train = mangoes.iloc[:30]\ntest = mangoes.iloc[30:]\n`, solution: `${PD}from sklearn.neighbors import KNeighborsClassifier\n${M}train = mangoes.iloc[:30]\ntest = mangoes.iloc[30:]\ncols = ["soft", "smell"]\nmodel = KNeighborsClassifier(5)\nmodel.fit(train[cols], train["state"])\nanswer = model.score(test[cols], test["state"])`, hint: "Fit on `train` only. Then `model.score(columns_of_test, answers_of_test)`." },
    ],
    habit: { name: "Know what's in the box", say: "Three lines will fit almost any model. The work that's left is yours: a fair question, clean data, an honest test, and saying plainly what it can't do." },
  },
];
