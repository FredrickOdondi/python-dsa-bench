// The data course. Every program here is run by real pandas and matplotlib at build time, and every claim is checked against it.
//   ask    a question to guess first; the program then runs on the rack and proves the answer
//   watch  a program, one piece at a time; some pieces ask for a prediction before they move
//   play   the same program with parts you can swap; every combination was really run
//   write  tasks on real data, checked against what the model answer makes
import { SCIENCE } from "./data-science.mjs";
import { KIT_LESSONS } from "./data-kit.mjs";
const py = (s) => String.raw(s).replace(/^\n/, "").replace(/\s+$/, "");
const PD = "import pandas as pd\n", SALES = `${PD}sales = pd.read_csv("sales.csv")\n`, PLT = "import pandas as pd\nimport matplotlib.pyplot as plt\n";
const last = (r) => r.views[r.steps.at(-1).view], rows = (r) => last(r).rows.length, col = (r, c) => last(r).rows.map((x) => x.c[last(r).cols.indexOf(c)]);
const bars = (r) => last(r).marks.find((m) => m.b)?.b || [];
const MEET = "Data: meet the table", CLEAN = "Data: clean it", SUM = "Data: sum it up", DRAW = "Data: draw it", SCI = "First steps in data science";

export const DATA = [
  // ---------------------------------------------------------------- meet the table
  {
    id: "da-table", part: MEET, title: "A table is a rack of rows",
    goal: "Real data comes in tables. A table is a stack of rows that all have the same columns. In Python the tool for that is called pandas, and a table is called a DataFrame.",
    ask: {
      say: "This is one week at Asha's kiosk. Each bar in the rack is one row: one thing she sold on one day.",
      code: SALES + "print(len(sales))",
      q: "What does one row tell you?",
      options: ["Everything sold on one day", "One item, on one day, with how many and what price", "All the prices"], answer: 1, fixed: true,
      after: "Read a row across and you get one sale: Monday, chai, 12 cups, 30 shillings each. Read a column down and you get one kind of fact about every sale. Always ask what one row is before you do anything else.",
    },
    watch: {
      say: "Load the file, then look at it. That's how every piece of analysis starts.",
      code: SALES + "top = sales.head(3)\nprint(sales.shape)\nprint(sales.columns)",
      ask: [{ l: 3, op: "head", q: "`head(3)` keeps the top of the table. How many rows will be left?", get: "rows", no: ["4", "10"] }, { l: 4, op: "shape", q: "Shape says rows first, then columns. What is it?", get: "ans", no: ["(4, 10)", "(40, 1)"] }],
    },
    play: {
      say: "Swap the pieces and watch the rack.",
      code: SALES + "look = sales.{{end}}({{n}})",
      knobs: { end: ["head", "tail"], n: ["2", "5", "10"] },
      goals: [{ say: "Show only Friday's sales.", win: (r) => rows(r) === 2 && col(r, "day").every((d) => d === "Fri") }, { say: "Show Monday to Wednesday morning: the first 5 rows.", win: (r) => rows(r) === 5 && col(r, "day")[0] === "Mon" }],
    },
    write: [
      { title: "The first four", level: "Warm-up", prompt: "Keep the first 4 rows of `sales` and call them `answer`.", starter: SALES, solution: SALES + "answer = sales.head(4)", hint: "`head` takes the number of rows you want, in brackets." },
      { title: "How big is it?", level: "Core", prompt: "How many rows are in the file `visitors.csv`? Read it, then put the number in `answer`.", starter: PD, solution: PD + 'visitors = pd.read_csv("visitors.csv")\nanswer = len(visitors)', hint: "`pd.read_csv` reads a file. `len` counts rows, just as it counts items in a list." },
    ],
    habit: { name: "What is one row?", say: "Before you add, sort or draw anything, finish this sentence: “One row is one …”. If you can't, you don't know your data yet." },
  },
  {
    id: "da-pick", part: MEET, title: "Pick a column, pick a row",
    goal: "Square brackets with a name pick a column. `loc` picks a row by its label. `iloc` picks a row by its place, counting from 0.",
    ask: {
      say: "The brass tags on the left are the labels. They look like positions, but they are names tied to each row.",
      code: SALES + 'big = sales.sort_values("qty", ascending=False)\nprint(big.iloc[0]["item"])',
      q: "Asha lines the rows up, biggest `qty` first. Then she asks for `iloc[0]`. Which item is it?",
      options: ["chai", "mandazi", "samosa"], answer: 1,
      after: "`iloc[0]` means whoever is at the top now. That row still wears tag 7, because a tag stays with its row when the rows move. `loc[0]` would have found the chai, wherever it went.",
    },
    watch: {
      say: "One column, then two, then one row.",
      code: SALES + 'items = sales["item"]\nsmall = sales[["item", "qty"]]\nprint(small.loc[7])\nprint(small.iloc[1])',
      ask: [{ l: 4, op: "columns_pick", q: "A list of names goes inside the brackets. How many columns stay?", get: "cols", no: ["1", "4"] }],
    },
    play: {
      say: "The outer brackets say “pick”. The inner ones are an ordinary list.",
      code: SALES + "look = sales[{{which}}]",
      knobs: { which: ['"qty"', '["qty"]', '["item", "qty"]', '["qty", "item"]', '"item", "qty"', '"Qty"'] },
      tell: { '"item", "qty"': "Two names without a list. Python looked for one column with that whole pair as its name.", '"Qty"': "Capital letters count. The column is called `qty`.", '["qty"]': "A list with one name still gives a table, just a thin one.", '"qty"': "One name, no list: you get the column itself." },
      goals: [{ say: "Show `item` first, then `qty`, and nothing else.", win: (r) => !r.error && last(r).cols.join() === "item,qty" }, { say: "Make Python complain about a name that isn't there.", win: (r) => !!r.error && /called 'Qty'/.test(r.error) }],
    },
    write: [
      { title: "Two columns", level: "Warm-up", prompt: "Make `answer` a table with just the `day` and `price` columns.", starter: SALES, solution: SALES + 'answer = sales[["day", "price"]]', hint: "Two pairs of brackets: the outer pair picks, the inner pair is a list of names." },
      { title: "The last row's item", level: "Core", prompt: "Put the `item` from the very last row in `answer`, without counting the rows.", starter: SALES, solution: SALES + 'answer = sales.iloc[-1]["item"]', hint: "`iloc` counts places like a list does. What does -1 mean in a list?" },
    ],
    habit: { name: "Label or place?", say: "`loc` asks for a name. `iloc` asks for a place in the line. After sorting or filtering they give different answers, so decide which one you mean." },
  },
  {
    id: "da-filter", part: MEET, title: "Ask every row a question",
    goal: "Write one question. Every row answers True or False at the same moment. Then keep the rows that said True.",
    ask: {
      say: "In your algorithms you wrote a loop with an `if` and an `append`. Here one line does the same job.",
      code: SALES + 'print(len(sales[sales["price"] == 50]))',
      q: "How many rows have a price of exactly 50?",
      options: ["2", "3", "5"], answer: 1,
      after: "Three samosa rows. Two things happened: every row lit a lamp or left it dark, and then the dark ones fell out.",
    },
    watch: {
      say: "Watch the lamps at the left of each row. They are the answers.",
      code: SALES + 'busy = sales[sales["qty"] > 12]\nboth = sales[(sales["qty"] > 10) & (sales["price"] < 40)]',
      ask: [{ l: 3, op: "filter", q: "How many rows will stay in the rack?", get: "rows", no: ["4", "10"] }, { l: 4, op: "both", q: "With `&`, both answers must be True. How many lamps stay on?", get: "lamps", no: ["5", "7"] }],
    },
    play: {
      say: "Build your own question.",
      code: SALES + 'look = sales[sales["{{col}}"] {{how}} {{v}}]',
      knobs: { col: ["qty", "price"], how: [">", "<", "=="], v: ["10", "30", "50"] },
      goals: [{ say: "Keep only the chai rows, using the price.", win: (r) => rows(r) === 3 && col(r, "item").every((x) => x === "chai") }, { say: "Ask a question that nobody says True to.", win: (r) => rows(r) === 0 }, { say: "Keep the mandazi, which are the cheapest.", win: (r) => rows(r) === 2 && col(r, "item").every((x) => x === "mandazi") }],
    },
    write: [
      { title: "Slow sellers", level: "Warm-up", prompt: "Make `answer` the rows where fewer than 10 were sold.", starter: SALES, solution: SALES + 'answer = sales[sales["qty"] < 10]', hint: "Write the question first: `sales[\"qty\"] < 10`. Then put it inside `sales[ ]`." },
      { title: "Friday or cheap", level: "Core", prompt: "Make `answer` the rows that are from Friday (`Fri`) or cost 10 or less.", starter: SALES, solution: SALES + 'answer = sales[(sales["day"] == "Fri") | (sales["price"] <= 10)]', hint: "`|` means either one will do. Each question needs its own round brackets." },
    ],
    habit: { name: "Question first, rows second", say: "Say the question out loud, write it as a comparison, look at the lamps. Only then put it in the brackets." },
  },
  {
    id: "da-column", part: MEET, title: "Make a new column",
    goal: "A sum written with whole columns happens on every row at once. The answer can slide in as a new column.",
    ask: {
      say: "The table has how many were sold and the price of one. It doesn't have the money.",
      code: SALES + 'sales["total"] = sales["qty"] * sales["price"]\nprint(sales["total"].max())',
      q: "Which row earned the most money?",
      options: ["400", "900", "1250"], answer: 1,
      after: "18 samosas at 50 make 900. Mandazi sold more pieces, but at 10 each. That's why you make the column you need instead of guessing from the ones you were given.",
    },
    watch: {
      say: "Two columns light up, get multiplied row by row, and the result slides in.",
      code: SALES + 'sales["total"] = sales["qty"] * sales["price"]\nsales["big"] = sales["total"] >= 400\nprint(sales["big"].sum())',
      ask: [{ l: 3, op: "newcol", q: "Row 0 sold 12 chai at 30. What will its `total` be?", get: "cell:0:total", no: ["42", "1230"] }, { l: 5, op: "sum", q: "True counts as 1 and False as 0. What does adding up the lamps give?", get: "ans", no: ["10", "0"] }],
    },
    play: {
      say: "Change the sum. The column refills by itself.",
      code: SALES + 'sales["{{name}}"] = sales["{{a}}"] {{op}} {{b}}',
      knobs: { name: ["new", "qty"], a: ["qty", "price"], op: ["*", "+", "-"], b: ['sales["price"]', "2"] },
      tell: { "qty|": "You reused the name `qty`, so the old column was painted over. There's no undo: keep the original and make a new name." },
      goals: [{ say: "Make a column with the money each row earned.", win: (r) => col(r, "new")[8] === "900" }, { say: "Write over a column by accident, so you know how it looks.", win: (r) => last(r).cols.length === 4 && col(r, "qty")[0] !== "12" }],
    },
    write: [
      { title: "A discount", level: "Warm-up", prompt: "Add a column called `sale_price` that is each price minus 5. Then set `answer` to the whole table.", starter: SALES, solution: SALES + 'sales["sale_price"] = sales["price"] - 5\nanswer = sales', hint: "The new name goes in brackets on the left of `=`." },
      { title: "Asha's profit", level: "Core", prompt: "Asha keeps 40% of the money from each row. Add a column `profit` with that amount, then put the total profit for the week in `answer`.", starter: SALES, solution: SALES + 'sales["profit"] = sales["qty"] * sales["price"] * 0.4\nanswer = sales["profit"].sum()', hint: "40% of something is that thing times 0.4. `.sum()` adds a whole column up." },
    ],
    habit: { name: "Make the column you need", say: "If your question is about money and the table has pieces and prices, make the money first. Then ask." },
  },
  // ---------------------------------------------------------------- clean it
  {
    id: "da-missing", part: CLEAN, title: "Find the holes",
    goal: "Real tables have holes. pandas marks each one as NaN. You have to decide: drop the row, or fill the hole? Each choice changes the answer.",
    ask: {
      say: "Eight people ordered. Three of them haven't got a number in `paid`.",
      code: `${PD}orders = pd.read_csv("orders.csv")\nprint(orders["paid"].mean())`,
      q: "What does pandas do when you ask for the mean of `paid`?",
      options: ["36.0", "22.5", "An error"], answer: 0,
      after: "It quietly skipped the holes and averaged the five it knows. If those three people paid nothing, the true mean is 22.5. pandas won't warn you, so look for holes yourself.",
    },
    watch: {
      say: "Count the holes first. Then try both ways of dealing with them.",
      code: `${PD}orders = pd.read_csv("orders.csv")\nholes = orders["paid"].isna()\nprint(holes.sum())\nkept = orders.dropna()\norders["paid"] = orders["paid"].fillna(0)`,
      ask: [{ l: 4, op: "sum", q: "How many lamps are on?", get: "ans", no: ["4", "8"] }, { l: 5, op: "dropna", q: "`dropna` removes any row with a hole in any column. How many stay?", get: "rows", no: ["5", "8"] }],
    },
    play: {
      say: "Same table, different choices. Keep an eye on the mean.",
      code: `${PD}orders = pd.read_csv("orders.csv")\nclean = orders{{how}}\nprint(clean["paid"].mean())`,
      knobs: { how: ["", ".dropna()", '.dropna(subset=["paid"])', '.fillna({"paid": 0})', '.fillna({"paid": 30})'] },
      tell: { ".dropna()": "This threw Brian out too. He paid, but nobody wrote down his item.", '.dropna(subset=["paid"])': "Only a hole in `paid` counts against a row now, so Brian stays.", '.fillna({"paid": 0})': "Right if an empty box means they paid nothing.", '.fillna({"paid": 30})': "You made up a number. Do that only when you can defend it, and always say so.", "": "pandas skips the holes without a word." },
      goals: [{ say: "The empty boxes mean “paid nothing”. Get the true mean.", win: (r) => /22\.5/.test(r.out) }, { say: "Drop only the people whose payment is unknown.", win: (r) => r.views[r.steps.find((s) => s.name === "clean").view].n === 5 }],
    },
    write: [
      { title: "How many items are unknown?", level: "Warm-up", prompt: "Put the number of holes in the `item` column in `answer`.", starter: `${PD}orders = pd.read_csv("orders.csv")\n`, solution: `${PD}orders = pd.read_csv("orders.csv")\nanswer = orders["item"].isna().sum()`, hint: "`isna()` lights a lamp for every hole. `sum()` counts the lamps." },
      { title: "Name the mystery", level: "Core", prompt: "Fill the holes in `item` with the word `unknown`, then keep only rows that have a payment. Call the result `answer`.", starter: `${PD}orders = pd.read_csv("orders.csv")\n`, solution: `${PD}orders = pd.read_csv("orders.csv")\norders["item"] = orders["item"].fillna("unknown")\nanswer = orders.dropna(subset=["paid"])`, hint: "Two steps. Fill one column and put it back, then `dropna` with `subset`." },
    ],
    habit: { name: "Count the holes first", say: "Run `isna().sum()` on every new table. Then decide what an empty box means, and write that decision down." },
  },
  {
    id: "da-tidy", part: CLEAN, title: "One thing, one spelling",
    goal: "To Python, `Asha`, `ASHA` and `asha ` are three different stalls. Make every name match before you count anything.",
    ask: {
      say: "Three stalls sent in their prices. The red dots mark spaces you can't normally see.",
      code: `${PD}prices = pd.read_csv("messy.csv")\nprint(prices["stall"].nunique())`,
      q: "How many different stalls does pandas count?",
      options: ["3", "5", "7"], answer: 2,
      after: "Seven, because of capitals and stray spaces. Nothing crashed. You'd have written a report about seven stalls that are really three.",
    },
    watch: {
      say: "Trim, then capitals, then the numbers, then the repeats.",
      code: `${PD}prices = pd.read_csv("messy.csv")\nprices["stall"] = prices["stall"].str.strip().str.title()\nprices["price"] = prices["price"].str.replace("KSh ", "").astype(int)\nprices = prices.drop_duplicates()\nprint(prices["stall"].nunique())`,
      ask: [{ l: 5, op: "drop_duplicates", q: "Ben sent the same row twice. How many rows are left?", get: "rows", no: ["6", "8"] }, { l: 6, op: "nunique", q: "And now, how many stalls?", get: "ans", no: ["7", "5"] }],
    },
    play: {
      say: "Find the smallest clean-up that gives three stalls.",
      code: `${PD}prices = pd.read_csv("messy.csv")\nprices["stall"] = prices["stall"]{{a}}{{b}}\nprint(prices["stall"].value_counts())`,
      knobs: { a: ["", ".str.strip()"], b: ["", ".str.lower()", ".str.title()"] },
      tell: { ".str.strip()|": "The spaces are gone, but capitals still split them.", "|.str.title()": "The capitals match, but a space is still a character.", "|.str.lower()": "The capitals match, but a space is still a character." },
      goals: [{ say: "Get exactly three stalls, with names fit for a report.", win: (r) => rows(r) === 3 && last(r).rows.some((x) => x.c[0] === "Asha") }],
    },
    write: [
      { title: "Tidy the items", level: "Warm-up", prompt: "Make every `item` lower case, then put the number of different items in `answer`.", starter: `${PD}prices = pd.read_csv("messy.csv")\n`, solution: `${PD}prices = pd.read_csv("messy.csv")\nprices["item"] = prices["item"].str.lower()\nanswer = prices["item"].nunique()`, hint: "`.str.lower()` works on every row. `.nunique()` counts the different ones." },
      { title: "The dearest price", level: "Core", prompt: "The prices are text like `KSh 30`. Turn them into numbers and put the highest one in `answer`.", starter: `${PD}prices = pd.read_csv("messy.csv")\n`, solution: `${PD}prices = pd.read_csv("messy.csv")\nprices["price"] = prices["price"].str.replace("KSh ", "").astype(int)\nanswer = prices["price"].max()`, hint: "Swap `\"KSh \"` for nothing, then change the kind with `.astype(int)`." },
    ],
    habit: { name: "Count the names", say: "`value_counts()` on every text column. If you see the same name twice, clean it before you add anything up." },
  },
  // ---------------------------------------------------------------- sum it up
  {
    id: "da-typical", part: SUM, title: "What's typical? Mean and median",
    goal: "The mean is where a column balances. The median is the one in the middle. One very big number drags the mean, and leaves the median alone.",
    ask: {
      say: "Seven people work here. Six are paid between 20 and 28 (thousand shillings). The boss is paid 135.",
      code: `${PD}wages = pd.read_csv("wages.csv")\nprint(wages["pay"].mean())`,
      q: "The advert says “average pay is …”. What is the mean?",
      options: ["25.0", "40.0", "77.5"], answer: 1,
      after: "40, and not one of the six workers earns anywhere near it. The boss's weight sits far out on the plank, so the balance point slides towards it. The median, 25, tells you what a normal worker gets.",
    },
    watch: {
      say: "The column becomes weights on a plank. First find the balance point, then the middle one.",
      code: `${PD}wages = pd.read_csv("wages.csv")\nprint(wages["pay"].mean())\nprint(wages["pay"].median())\nstaff = wages[wages["pay"] < 100]\nprint(staff["pay"].mean())`,
      ask: [{ l: 4, op: "median", q: "Line all seven up. Who's in the middle?", get: "ans", no: ["40", "28"] }, { l: 6, op: "mean", q: "Take the boss off the plank. Where does it balance now?", get: "ans", no: ["40", "20"] }],
    },
    play: { tool: "beam", say: "Drag any weight along the plank. Watch which one moves: the yellow wedge (mean) or the pink flag (median)?", xs: [20, 22, 24, 25, 26, 28, 135], lo: 0, hi: 150, goals: [{ say: "Move one weight so the mean and the median are less than 1 apart.", when: "close" }, { say: "Get the mean above 45 without moving the median.", when: "pull" }] },
    write: [
      { title: "Typical takings", level: "Warm-up", prompt: "Put the median of the `qty` column in `answer`.", starter: SALES, solution: SALES + 'answer = sales["qty"].median()', hint: "Pick the column, then `.median()`." },
      { title: "How far off is the advert?", level: "Core", prompt: "Read `wages.csv`. Put the mean pay minus the median pay in `answer`.", starter: PD, solution: PD + 'wages = pd.read_csv("wages.csv")\nanswer = wages["pay"].mean() - wages["pay"].median()', hint: "Work out both, then take one from the other." },
    ],
    habit: { name: "Ask for both", say: "Look at the mean and the median together. If they're far apart, something big is pulling. Go and find it." },
  },
  {
    id: "da-sort", part: SUM, title: "Biggest first",
    goal: "Sorting puts the rows you care about at the top. `value_counts` counts how often each thing turns up, and sorts that for you.",
    ask: {
      say: "You've sorted lists by hand with bubble sort and merge sort. pandas does it with one word, and whole rows move together.",
      code: SALES + 'print(sales.sort_values("qty").iloc[0]["item"])',
      q: "Sort by `qty`. Which item ends up at the top?",
      options: ["mandazi", "chai", "samosa"], answer: 1,
      after: "Chai, with 7. `sort_values` goes smallest first unless you say `ascending=False`. Almost everybody forgets that once.",
    },
    watch: {
      say: "Rows slide past each other. Look at the brass tags: each row keeps its own.",
      code: SALES + 'by_qty = sales.sort_values("qty", ascending=False)\ntop = by_qty.head(3)\nprint(sales["item"].value_counts())',
      ask: [{ l: 3, op: "sort_values", q: "Biggest `qty` first. Which item takes the top slot?", get: "top:item", no: ["samosa", "chai"] }, { l: 5, op: "value_counts", q: "How many times does chai turn up?", get: "cellof:chai:1", no: ["2", "34"] }],
    },
    play: {
      say: "Find the exact order Asha wants.",
      code: SALES + 'look = sales.sort_values({{by}}, ascending={{up}}).head(4)',
      knobs: { by: ['"qty"', '"price"', '["price", "qty"]', '"day"'], up: ["True", "False"] },
      tell: { '"day"|': "Text sorts by the alphabet, so Friday comes before Monday. Python doesn't know they are days.", '["price", "qty"]|': "Sort by price. Where prices are equal, `qty` decides." },
      goals: [{ say: "Dearest items first, and among those, the best sellers first.", win: (r) => col(r, "price").join() === "50,50,50,40" && col(r, "qty").join() === "18,14,8,11" }, { say: "The four rows that sold the fewest pieces.", win: (r) => col(r, "qty").join() === "7,8,9,11" }],
    },
    write: [
      { title: "Top three by quantity", level: "Warm-up", prompt: "Make `answer` the 3 rows with the highest `qty`, biggest first.", starter: SALES, solution: SALES + 'answer = sales.sort_values("qty", ascending=False).head(3)', hint: "Sort the right way round, then keep the head." },
      { title: "Busiest day of all", level: "Core", prompt: "Read `visitors.csv`. Put the `date` with the most visitors in `answer`.", starter: PD, solution: PD + 'visitors = pd.read_csv("visitors.csv")\nanswer = visitors.sort_values("visitors", ascending=False).iloc[0]["date"]', hint: "Sort biggest first. `iloc[0]` is the top row, and a row has columns too." },
    ],
    habit: { name: "Say which way", say: "Write `ascending=` every time, even when you don't have to. The next reader won't have to wonder." },
  },
  {
    id: "da-group", part: SUM, title: "Deal into piles, then press",
    goal: "Most questions sound like “how much for each …?”. `groupby` deals the rows into piles. Then one word presses every pile into a single number.",
    ask: {
      say: "You did this with a dictionary: look up the key, add to its total. `groupby` is that dictionary.",
      code: SALES + 'print(sales.groupby("item")["qty"].sum().max())',
      q: "Which item sold the most pieces? Pick its total.",
      options: ["34", "40", "45"], answer: 2,
      after: "Mandazi: 20 and 25 make 45. Samosa is second with 40. You had to look at every row to know that. The rack just did it in one go.",
    },
    watch: {
      say: "Three moves: deal, choose a column, press.",
      code: SALES + 'sales["total"] = sales["qty"] * sales["price"]\nbest = sales.groupby("item")["total"].sum()\nbest = best.sort_values(ascending=False)\nprint(best)',
      ask: [{ l: 4, op: "groupby", q: "One pile for each different item. How many piles?", get: "groups", no: ["10", "5"] }, { l: 4, op: "sum", q: "One row per pile comes out. What will chai's be? Its rows are 360, 450 and 210.", get: "cellof:chai:1", no: ["340", "2000"] }],
    },
    play: {
      say: "The pattern never changes: piles, column, press.",
      code: SALES + 'out = sales.groupby("{{by}}")["{{col}}"].{{press}}()',
      knobs: { by: ["item", "day"], col: ["qty", "price"], press: ["sum", "mean", "max", "count"] },
      goals: [{ say: "How many pieces were sold on each day?", win: (r) => last(r).cols.join() === "day,qty" && last(r).rows[0].c[1] === "29" }, { say: "What does each item usually sell in a day?", win: (r) => last(r).cols.join() === "item,qty" && r.steps.at(-1).op === "mean" }],
    },
    write: [
      { title: "Takings for each day", level: "Warm-up", prompt: "Make a `total` column (`qty` times `price`). Then make `answer` the sum of `total` for each `day`.", starter: SALES, solution: SALES + 'sales["total"] = sales["qty"] * sales["price"]\nanswer = sales.groupby("day")["total"].sum()', hint: "Make the column first. Then: `groupby` what? Which column? Press how?" },
      { title: "The weakest item", level: "Core", prompt: "Put the name of the item with the lowest average `qty` in `answer`.", starter: SALES, solution: SALES + 'answer = sales.groupby("item")["qty"].mean().sort_values().index[0]', hint: "Press with `mean`, then sort. The names are down the side, in `.index`. (`idxmin()` also works.)" },
    ],
    habit: { name: "For each what?", say: "Turn the question into “press this column, for each that”. The word after “for each” goes in `groupby`." },
  },
  {
    id: "da-join", part: SUM, title: "Tie two tables together",
    goal: "What was sold is in one table. What it costs to make is in another. If they share a column, `merge` ties their rows together.",
    ask: {
      say: "The second table has costs for chai, samosa, mandazi and soda. Asha sells chapati too, but nobody wrote down its cost.",
      code: `${SALES}costs = pd.read_csv("costs.csv")\nprint(len(sales.merge(costs, on="item")))`,
      q: "There are 10 sales. After the merge, how many rows are left?",
      options: ["8", "10", "14"], answer: 0,
      after: "The two chapati rows found no partner, so they vanished without a word. That's how money goes missing from reports. Always count the rows before and after a merge.",
    },
    watch: {
      say: "Two racks. A cord joins every pair of rows that say the same item.",
      code: `${SALES}costs = pd.read_csv("costs.csv")\nboth = sales.merge(costs, on="item")\nboth["profit"] = (both["price"] - both["cost"]) * both["qty"]\nprint(both["profit"].sum())`,
      ask: [{ l: 4, op: "merge", q: "How many columns will the joined table have?", get: "cols", no: ["6", "4"] }, { l: 6, op: "sum", q: "Is that the whole profit for the week? Pick the number Python prints.", get: "ans", no: ["4270", "0"] }],
    },
    play: {
      say: "`how` decides what happens to a row with no partner.",
      code: `${SALES}costs = pd.read_csv("costs.csv")\nboth = sales.merge(costs, on="item", how="{{how}}")\nprint(both.shape)`,
      knobs: { how: ["inner", "left", "right", "outer"] },
      tell: { inner: "Only pairs. Chapati and soda are both gone.", left: "Every sale stays. Chapati has a hole where the cost should be, so you can see what's missing.", right: "Every cost stays. Soda has holes, because nobody bought any.", outer: "Everybody stays, holes and all." },
      goals: [{ say: "Keep all 10 sales, even the ones with no cost.", win: (r) => last(r).n === 10 }, { say: "Lose nothing from either table.", win: (r) => last(r).n === 11 }],
    },
    write: [
      { title: "Put the cost beside each sale", level: "Warm-up", prompt: "Join `costs` onto `sales` by `item`, keeping only rows that match. Call it `answer`.", starter: `${SALES}costs = pd.read_csv("costs.csv")\n`, solution: `${SALES}costs = pd.read_csv("costs.csv")\nanswer = sales.merge(costs, on="item")`, hint: "`left.merge(right, on=\"the shared column\")`." },
      { title: "Which items have no cost?", level: "Core", prompt: "Join and keep every sale. Then make `answer` only the rows where `cost` is a hole.", starter: `${SALES}costs = pd.read_csv("costs.csv")\n`, solution: `${SALES}costs = pd.read_csv("costs.csv")\nboth = sales.merge(costs, on="item", how="left")\nanswer = both[both["cost"].isna()]`, hint: "`how=\"left\"` keeps them. Then filter with `isna()`." },
    ],
    habit: { name: "Count before and after", say: "Write down the number of rows before a merge. If it changed, find out why before you go on." },
  },
  {
    id: "da-dates", part: SUM, title: "Dates that know what day it is",
    goal: "A date in a file is just text. Turn it into a real date and Python can tell you the weekday, the month, and how long between two of them.",
    ask: {
      say: "Two weeks of visitors at a shop. The dates are green, so pandas thinks they're text.",
      code: `${PD}visits = pd.read_csv("visitors.csv")\nvisits["date"] = pd.to_datetime(visits["date"])\nprint(visits.sort_values("visitors").iloc[-1]["date"].day_name())`,
      q: "Which weekday had the most visitors?",
      options: ["Friday", "Saturday", "Sunday"], answer: 1,
      after: "Saturday the 14th, with 96. The file never says “Saturday” anywhere. It was hiding inside the date.",
    },
    watch: {
      say: "See the header turn from green (text) to blue (date). Then the weekday comes out of it.",
      code: `${PD}visits = pd.read_csv("visitors.csv")\nvisits["date"] = pd.to_datetime(visits["date"])\nvisits["day"] = visits["date"].dt.day_name()\nusual = visits.groupby("day")["visitors"].mean()\nprint(usual.sort_values(ascending=False))`,
      ask: [{ l: 5, op: "groupby", q: "Two weeks of days. How many piles?", get: "groups", no: ["14", "2"] }, { l: 6, op: "sort_values", q: "Which day comes out on top?", get: "topcell:0", no: ["Friday", "Monday"] }],
    },
    play: {
      say: "Pull something different out of each date.",
      code: `${PD}visits = pd.read_csv("visitors.csv")\nvisits["date"] = pd.to_datetime(visits["date"])\nvisits["when"] = visits["date"].dt.{{part}}\nout = visits.groupby("when")["visitors"].{{press}}()`,
      knobs: { part: ["day_name()", "month_name()", "isocalendar().week"], press: ["sum", "mean"] },
      tell: { "month_name()|": "Everything is in March, so there's only one pile. A pile for everybody tells you nothing.", "isocalendar().week|": "Week 10 and week 11 of the year." },
      goals: [{ say: "Which week had more visitors in total?", win: (r) => rows(r) === 2 && r.steps.at(-1).op === "sum" }, { say: "What's a usual Monday like? And every other day?", win: (r) => rows(r) === 7 && r.steps.at(-1).op === "mean" }],
    },
    write: [
      { title: "Only the weekend", level: "Core", prompt: "Make `answer` the rows of `visits` that fall on a Saturday or a Sunday. (`day` is ready for you.)", starter: `${PD}visits = pd.read_csv("visitors.csv")\nvisits["date"] = pd.to_datetime(visits["date"])\nvisits["day"] = visits["date"].dt.day_name()\n`, solution: `${PD}visits = pd.read_csv("visitors.csv")\nvisits["date"] = pd.to_datetime(visits["date"])\nvisits["day"] = visits["date"].dt.day_name()\nanswer = visits[(visits["day"] == "Saturday") | (visits["day"] == "Sunday")]`, hint: "Two questions joined by `|`, each in its own brackets. `.isin([...])` works too." },
      { title: "A smoother line", level: "Stretch", prompt: "Daily numbers jump about. Put the mean of each 7 days in a row in `answer`, using `rolling(7)` on `visitors`. (You met this as a sliding window.)", starter: `${PD}visits = pd.read_csv("visitors.csv")\n`, solution: `${PD}visits = pd.read_csv("visitors.csv")\nanswer = visits["visitors"].rolling(7).mean()`, hint: "`column.rolling(7)` makes the window. Then press it with `.mean()`. The first six have no full window, so they stay empty." },
    ],
    habit: { name: "Make it a real date", say: "If a column holds dates, run `pd.to_datetime` on it straight away. Then ask which day, which week, which month." },
  },
  // ---------------------------------------------------------------- draw it
  {
    id: "da-bar", part: DRAW, title: "Bars compare",
    goal: "Use a bar chart to compare separate things: stalls, items, days. Your eye is very good at seeing which bar is taller.",
    ask: {
      say: "Here are the week's takings for each item, as a table.",
      code: `${PLT}sales = pd.read_csv("sales.csv")\nsales["total"] = sales["qty"] * sales["price"]\nbest = sales.groupby("item")["total"].sum()\nplt.bar(best.index, best)\nprint(best.idxmax())`,
      q: "Which item made the most money?",
      options: ["samosa", "chai", "chapati"], answer: 0,
      after: "In a table you read four numbers and compare them in your head. In the chart you just saw it. That's what a chart is for: it moves the work from thinking to looking.",
    },
    watch: {
      say: "Table, then numbers, then bars. The empty brass plates are waiting for words.",
      code: `${PLT}sales = pd.read_csv("sales.csv")\nsales["total"] = sales["qty"] * sales["price"]\nbest = sales.groupby("item")["total"].sum().sort_values(ascending=False)\nplt.bar(best.index, best)\nplt.title("Samosas earn the most")\nplt.ylabel("KSh in one week")`,
      ask: [{ l: 6, op: "chart", q: "How many bars will stand up?", get: "bars", no: ["10", "2"] }],
    },
    play: {
      say: "Same numbers, different order and direction. Which one is quickest to read?",
      code: `${PLT}sales = pd.read_csv("sales.csv")\nbest = sales.groupby("{{by}}")["qty"].sum(){{order}}\nplt.{{kind}}(best.index, best, color="{{color}}")`,
      knobs: { by: ["item", "day"], order: ["", ".sort_values()", ".sort_values(ascending=False)"], kind: ["bar", "barh"], color: ["steelblue", "tomato"] },
      tell: { "item|": "", "day|.sort": "Days have an order of their own. Sorting them by size hides the week.", "day||": "Without sorting, pandas puts days in alphabetical order: Fri, Mon, Thu… Not the order of the week either." },
      goals: [{ say: "Items, tallest bar on the left.", win: (r) => last(r).xt[0]?.[1] === "mandazi" && bars(r).length === 4 && last(r).marks[0].t === "bar" }, { say: "Lay the bars down with the longest at the top. (Good for long names.)", win: (r) => last(r).marks[0].t === "barh" && last(r).yt.at(-1)?.[1] === "mandazi" }],
    },
    write: [
      { title: "Pieces for each item", level: "Warm-up", chart: true, prompt: "Draw a bar chart of the total `qty` for each `item`. Put the items across.", starter: `${PLT}sales = pd.read_csv("sales.csv")\n`, solution: `${PLT}sales = pd.read_csv("sales.csv")\npieces = sales.groupby("item")["qty"].sum()\nplt.bar(pieces.index, pieces)`, hint: "Make the summary first. Then `plt.bar(names, heights)`: the names are in `.index`." },
      { title: "Biggest first, with a title", level: "Core", chart: true, needs: ["title", "ylabel"], prompt: "Draw the mean `price` for each `item` as bars, biggest first. Give it a title and say what goes up.", starter: `${PLT}sales = pd.read_csv("sales.csv")\n`, solution: `${PLT}sales = pd.read_csv("sales.csv")\nprices = sales.groupby("item")["price"].mean().sort_values(ascending=False)\nplt.bar(prices.index, prices)\nplt.title("Samosas cost the most")\nplt.ylabel("KSh each")`, hint: "Sort before you draw. `plt.title` and `plt.ylabel` each take some text." },
    ],
    habit: { name: "Sort the bars", say: "Biggest first, unless the things have an order of their own, like days or sizes. A sorted chart answers “who's top?” before anyone asks." },
  },
  {
    id: "da-line", part: DRAW, title: "Lines show change",
    goal: "A line says “and then, and then, and then”. Use it when the across-axis is time.",
    ask: {
      say: "Fourteen days of visitors. Each day is one row.",
      code: `${PLT}visits = pd.read_csv("visitors.csv")\nvisits["date"] = pd.to_datetime(visits["date"])\nplt.plot(visits["date"], visits["visitors"])\nprint("Two peaks")`,
      q: "If you walked along these days in order, what would you go over?",
      options: ["One long climb", "Two peaks", "A flat road"], answer: 1,
      after: "Two weekends, two peaks. You can't see a shape in a column of numbers. A line makes it the first thing you see.",
    },
    watch: {
      say: "The wire is drawn from left to right, one day after another.",
      code: `${PLT}visits = pd.read_csv("visitors.csv")\nvisits["date"] = pd.to_datetime(visits["date"])\nplt.plot(visits["date"], visits["visitors"], marker="o")\nplt.axhline(visits["visitors"].mean(), color="tomato")\nplt.title("Weekends are the busiest")\nplt.ylabel("Visitors a day")`,
      ask: [{ l: 5, op: "chart", q: "One pin for each day. How many pins?", get: "pins", no: ["7", "2"] }],
    },
    play: {
      say: "Try the wrong tool too. It's the fastest way to learn why the right one is right.",
      code: `${PLT}visits = pd.read_csv("visitors.csv")\nvisits["date"] = pd.to_datetime(visits["date"])\nvisits["show"] = visits["visitors"]{{smooth}}\nplt.{{kind}}(visits["date"], visits["show"])`,
      knobs: { smooth: ["", ".rolling(3).mean()", ".rolling(7).mean()"], kind: ["plot", "bar", "scatter"] },
      tell: { ".rolling(7).mean()|": "A 7-day window always holds one whole week, so the weekend bumps disappear and only the slow change is left.", "|scatter": "Loose dots. Your eye has to do the joining.", "|bar": "Not wrong, but fourteen bars are heavy when the story is the shape along the top." },
      goals: [{ say: "Show the weekend peaks as one clear line.", win: (r) => last(r).marks[0].t === "line" && last(r).marks[0].p.length === 14 }, { say: "Smooth the weekends away. Is the shop slowly growing?", win: (r) => last(r).marks[0].t === "line" && last(r).marks[0].p.length === 8 }],
    },
    write: [
      { title: "Draw the fortnight", level: "Warm-up", chart: true, prompt: "Turn `date` into real dates, then draw `visitors` as a line over time.", starter: `${PLT}visits = pd.read_csv("visitors.csv")\n`, solution: `${PLT}visits = pd.read_csv("visitors.csv")\nvisits["date"] = pd.to_datetime(visits["date"])\nplt.plot(visits["date"], visits["visitors"])`, hint: "`pd.to_datetime` first. Then `plt.plot(across, up)`." },
      { title: "Two lines on one chart", level: "Core", chart: true, prompt: "Draw `visitors` as a line over time, and then its 7-day rolling mean as a second line on the same chart.", starter: `${PLT}visits = pd.read_csv("visitors.csv")\nvisits["date"] = pd.to_datetime(visits["date"])\n`, solution: `${PLT}visits = pd.read_csv("visitors.csv")\nvisits["date"] = pd.to_datetime(visits["date"])\nplt.plot(visits["date"], visits["visitors"])\nplt.plot(visits["date"], visits["visitors"].rolling(7).mean())`, hint: "Call `plt.plot` twice. Both land on the same chart." },
    ],
    habit: { name: "Time goes across", say: "If you have dates, put them across the bottom and join them with a line. If you don't have an order, don't use a line: it invents a journey that never happened." },
  },
  {
    id: "da-hist", part: DRAW, title: "Histograms show the shape",
    goal: "One number can't describe sixty people. A histogram drops every value into a bin and shows where they pile up.",
    ask: {
      say: "A clinic wrote down how long 60 patients waited. The mean wait is 21 and a half minutes.",
      code: `${PLT}waits = pd.read_csv("waits.csv")\nplt.hist(waits["minutes"], bins=12)\nnear = waits[(waits["minutes"] >= 20) & (waits["minutes"] <= 25)]\nprint(len(near))`,
      q: "So how many of the 60 waited somewhere between 20 and 25 minutes?",
      options: ["40", "25", "2"], answer: 2,
      after: "Hardly anyone! There are two groups: quick visits around 15 minutes, and long ones around 36. The mean sits in the empty valley between them. Always look at the shape before you trust an average.",
    },
    watch: {
      say: "Sixty values, dropped into bins. The height of a bar is how many landed there.",
      code: `${PLT}waits = pd.read_csv("waits.csv")\nplt.hist(waits["minutes"], bins=12)\nplt.axvline(waits["minutes"].mean(), color="crimson")\nplt.title("Two kinds of visit")\nplt.xlabel("Minutes waiting")\nplt.ylabel("Patients")`,
      ask: [{ l: 4, op: "chart", q: "The red line goes at the mean. Where will it stand?", get: "text:In the gap between the two humps", no: ["On top of the tallest bar", "At the far right"] }],
    },
    play: {
      say: "The number of bins is your choice, and it changes the story.",
      code: `${PLT}waits = pd.read_csv("waits.csv")\nplt.hist(waits["minutes"], bins={{bins}})`,
      knobs: { bins: ["2", "5", "12", "40"] },
      tell: { 2: "Two bins. You can't tell there are two humps with a gap.", 5: "The two groups begin to show.", 12: "Two clear humps. This is about right.", 40: "So many bins that the shape turns into noise." },
      goals: [{ say: "Find the number of bins that shows two clear humps.", win: (r) => bars(r).length === 12 }, { say: "Hide the truth: make it look like most people just wait “a bit”.", win: (r) => bars(r).length === 2 }],
    },
    write: [
      { title: "The shape of the heights", level: "Warm-up", chart: true, prompt: "Read `heights.csv` (400 people) and draw a histogram of `height` with 15 bins.", starter: PLT, solution: `${PLT}heights = pd.read_csv("heights.csv")\nplt.hist(heights["height"], bins=15)`, hint: "`plt.hist(column, bins=15)`. One hump this time." },
      { title: "Only the long waits", level: "Core", chart: true, needs: ["title"], prompt: "Draw a histogram with 6 bins of the waits longer than 25 minutes. Give it a title.", starter: `${PLT}waits = pd.read_csv("waits.csv")\n`, solution: `${PLT}waits = pd.read_csv("waits.csv")\nlong = waits[waits["minutes"] > 25]\nplt.hist(long["minutes"], bins=6)\nplt.title("The long waits")`, hint: "Filter first, then draw what's left." },
    ],
    habit: { name: "Look before you average", say: "Draw the histogram before you say “on average”. If it has two humps, you have two stories, and one number will tell neither." },
  },
  {
    id: "da-scatter", part: DRAW, title: "Do two things move together?",
    goal: "Give every row one pin: across for one column, up for another. If the pins lean one way, the two columns move together.",
    ask: {
      say: "18 rooms to rent: how big each one is, and what it costs.",
      code: `${PLT}rents = pd.read_csv("rents.csv")\nplt.scatter(rents["size"], rents["rent"])\nprint("Up to the right")`,
      q: "If bigger rooms cost more, which way will the pins lean?",
      options: ["Up to the right", "Down to the right", "Flat"], answer: 0,
      after: "They lean up, but they aren't on a perfect line. Size matters, and something else does too. The next step will show you what.",
    },
    watch: {
      say: "One pin a room. Then we ask how closely the two move together, and add a third column as colour.",
      code: `${PLT}rents = pd.read_csv("rents.csv")\nprint(rents["size"].corr(rents["rent"]))\ntown = rents[rents["area"] == "Town"]\nestate = rents[rents["area"] == "Estate"]\nplt.scatter(town["size"], town["rent"], color="tomato", label="Town")\nplt.scatter(estate["size"], estate["rent"], color="steelblue", label="Estate")\nplt.legend()`,
      ask: [{ l: 4, op: "corr", q: "`corr` runs from -1 to 1. Bigger rooms cost more, but not exactly. What will it be close to?", get: "text:0.9", no: ["-0.9", "0"] }, { l: 8, op: "chart", q: "Same size of room. Which area costs more?", get: "text:Town", no: ["Estate", "No difference"] }],
    },
    play: {
      say: "Try other pairs. Not every pair has a story.",
      code: `${PLT}chai = pd.read_csv("chai.csv")\nchai["day"] = range(1, 31)\nprint(round(chai["{{x}}"].corr(chai["{{y}}"]), 2))\nplt.scatter(chai["{{x}}"], chai["{{y}}"])`,
      knobs: { x: ["temp", "day", "cups"], y: ["cups", "temp"] },
      tell: { "temp|cups": "Hotter days, fewer cups of chai. The pins lean down, so the number is below zero.", "day|cups": "A cloud with no lean. The day of the month has nothing to do with it.", "day|temp": "A cloud with no lean.", "cups|cups": "A column always agrees perfectly with itself. That tells you nothing.", "temp|temp": "A column always agrees perfectly with itself. That tells you nothing.", "cups|temp": "The same story with the axes swapped. Cups don't cause the weather, though. The number can't tell you which way it works." },
      goals: [{ say: "What does hot weather do to chai sales? Put the cause across.", win: (r) => last(r).marks[0].p[0][0] < 40 && Number(r.out) < -0.7 && Math.min(...last(r).marks[0].p.map((p) => p[1])) > 35 }, { say: "Find a pair with no story at all.", win: (r) => Math.abs(Number(r.out)) < 0.2 }],
    },
    write: [
      { title: "Heat and chai", level: "Warm-up", chart: true, needs: ["xlabel", "ylabel"], prompt: "Read `chai.csv`. Draw one pin a day: `temp` across, `cups` up. Label both axes.", starter: PLT, solution: `${PLT}chai = pd.read_csv("chai.csv")\nplt.scatter(chai["temp"], chai["cups"])\nplt.xlabel("Temperature")\nplt.ylabel("Cups sold")`, hint: "`plt.scatter(across, up)`, then `plt.xlabel` and `plt.ylabel`." },
      { title: "How close?", level: "Core", prompt: "Look only at the rooms in `Town`. Put how closely `size` and `rent` move together in `answer`.", starter: `${PD}rents = pd.read_csv("rents.csv")\n`, solution: `${PD}rents = pd.read_csv("rents.csv")\ntown = rents[rents["area"] == "Town"]\nanswer = town["size"].corr(town["rent"])`, hint: "Filter, then `one_column.corr(other_column)`." },
    ],
    habit: { name: "Together isn't because", say: "Two things can move together because one causes the other, because a third thing moves both, or by luck. The pins can't tell you which. Say “goes with”, not “causes”." },
  },
  {
    id: "da-honest", part: DRAW, title: "Charts that tell the truth",
    goal: "The same numbers can look like a landslide or like nothing at all. Learn the tricks so you can spot them, and so you never play them by accident.",
    ask: {
      showAt: "end",
      say: "Four stalls took 9,600, 9,200, 9,900 and 9,400 shillings. The chart's up-axis starts at 9,000.",
      code: `${PLT}stalls = pd.read_csv("stalls.csv")\nplt.bar(stalls["stall"], stalls["takings"])\nplt.ylim(9000, 10000)\nprint("About 1.1 times")`,
      q: "Chao's bar looks four times as tall as Ben's. How much more did Chao really take?",
      options: ["4 times", "2 times", "About 1.1 times"], answer: 2,
      after: "9,900 against 9,200. The white zigzag shows where the bars were cut off. A bar says “I'm this big” with its whole length, so cutting the bottom off is a lie, even when every number is right.",
    },
    watch: {
      say: "First the honest chart. Then somebody moves the floor.",
      code: `${PLT}stalls = pd.read_csv("stalls.csv")\nplt.bar(stalls["stall"], stalls["takings"])\nplt.ylim(9000, 10000)\nplt.ylim(0, 10000)\nplt.title("All four stalls took about the same")\nplt.ylabel("KSh in May")`,
      ask: [{ l: 5, op: "chart", q: "The floor moves up to 9,000. What happens to the bars?", get: "text:The differences look huge", no: ["Nothing changes", "They all look the same"] }],
    },
    play: {
      say: "You're the editor of a newspaper. Try each headline.",
      code: `${PLT}stalls = pd.read_csv("stalls.csv")\nplt.bar(stalls["stall"], stalls["takings"])\nplt.ylim({{floor}}, {{roof}})\nplt.title("{{title}}")`,
      knobs: { floor: ["0", "8000", "9100"], roof: ["10000", "60000"], title: ["Takings by stall", "Chao crushes the others!", "Four stalls, about equal"] },
      tell: { "9100|10000": "Ben has almost vanished. He took 9,200.", "0|60000": "So much empty wall that any difference disappears. That's a lie as well, in the other direction.", "0|10000": "The floor is at zero and the bars fill the wall. This is the honest one." },
      goals: [{ say: "Make the honest chart, with a title that says what it shows.", win: (r) => last(r).ylim.join() === "0,10000" && /equal/.test(last(r).title) }, { say: "Make the most misleading one you can.", win: (r) => last(r).ylim.join() === "9100,10000" && /crushes/.test(last(r).title) }],
    },
    write: [
      { title: "Fix the floor", level: "Warm-up", chart: true, prompt: "This chart cheats. Make its up-axis run from 0 to 10000.", starter: `${PLT}stalls = pd.read_csv("stalls.csv")\nplt.bar(stalls["stall"], stalls["takings"])\nplt.ylim(9000, 10000)\n`, solution: `${PLT}stalls = pd.read_csv("stalls.csv")\nplt.bar(stalls["stall"], stalls["takings"])\nplt.ylim(0, 10000)`, ylim: [0, 10000], hint: "`plt.ylim(floor, roof)`. Change the floor." },
      { title: "Say what you found", level: "Core", chart: true, needs: ["title", "ylabel"], prompt: "Draw the stalls as bars, biggest first, with the floor at zero. Give it a title that says the finding, and label the up-axis.", starter: `${PLT}stalls = pd.read_csv("stalls.csv")\n`, solution: `${PLT}stalls = pd.read_csv("stalls.csv")\nstalls = stalls.sort_values("takings", ascending=False)\nplt.bar(stalls["stall"], stalls["takings"])\nplt.title("All four stalls took about the same")\nplt.ylabel("KSh")`, hint: "Sort the table first. A good title is a sentence, not a label: say what the reader should see." },
    ],
    habit: { name: "Zero, labels, sentence", say: "Bars start at zero. Both axes say what they are. The title says what you found. Check those three before you show anyone." },
  },
  // ---------------------------------------------------------------- data science
  {
    id: "da-sample", part: SCI, title: "A few can stand for many",
    goal: "You can't ask everyone, so you ask some. How far can you trust them? The more you ask, the less your answer jumps about.",
    ask: {
      say: "The true mean height of these 400 people is about 164 cm. A hundred helpers each measure just 5 people and work out a mean.",
      code: `${PLT}heights = pd.read_csv("heights.csv")["height"]\nmeans = [heights.sample(5, random_state=k).mean() for k in range(100)]\nplt.hist(means, bins=range(146, 186, 2))\nprint("Often several centimetres off")`,
      q: "How close will the helpers get?",
      options: ["All within 1 cm", "Often several centimetres off", "Mostly over 20 cm off"], answer: 1,
      after: "Some helpers met five tall people, just by luck. None of them made a mistake. That jumping about is called sampling error, and you can shrink it.",
    },
    watch: {
      say: "Each helper's answer drops into a bin. With 5 people each the pile is wide. Then we give them 50 each.",
      code: `${PLT}heights = pd.read_csv("heights.csv")["height"]\nfew = [heights.sample(5, random_state=k).mean() for k in range(100)]\nmany = [heights.sample(50, random_state=k).mean() for k in range(100)]\nplt.hist(few, bins=range(146, 186, 2), color="tomato", label="5 people")\nplt.hist(many, bins=range(146, 186, 2), color="steelblue", label="50 people")\nplt.legend()`,
      ask: [{ l: 7, op: "chart", q: "Now 50 people each. What will the new pile look like?", get: "text:Narrow and tall, near the truth", no: ["Just as wide", "Wider than before"] }],
    },
    play: {
      say: "You have a budget. How many people should each helper measure?",
      code: `${PLT}heights = pd.read_csv("heights.csv")["height"]\nmeans = [heights.sample({{n}}, random_state=k).mean() for k in range(100)]\nplt.hist(means, bins=range(146, 186, 2))\nplt.axvline(heights.mean(), color="tomato")\nprint(round(max(means) - min(means), 1))`,
      knobs: { n: ["2", "5", "20", "80", "200"] },
      tell: { 2: "Two people each. The answers are all over the place.", 80: "Four times the people as 20, and about half the spread.", 200: "Even closer, but look how much more work it was." },
      goals: [{ say: "Get every helper within about 3 cm of the truth, with as few people as you can.", win: (r) => r.src.includes("sample(80") }],
    },
    write: [
      { title: "Ask thirty", level: "Warm-up", prompt: "Take a sample of 30 heights with `random_state=1` and put their mean in `answer`.", starter: `${PD}heights = pd.read_csv("heights.csv")["height"]\n`, solution: `${PD}heights = pd.read_csv("heights.csv")["height"]\nanswer = heights.sample(30, random_state=1).mean()`, hint: "`heights.sample(how_many, random_state=1)`. Then `.mean()`. The `random_state` makes the luck repeat, so we both get the same thirty." },
      { title: "How far off were you?", level: "Core", prompt: "Take 10 heights with `random_state=4`. Put the size of the miss in `answer`: how far their mean is from the mean of everyone, with no minus sign.", starter: `${PD}heights = pd.read_csv("heights.csv")["height"]\n`, solution: `${PD}heights = pd.read_csv("heights.csv")["height"]\nanswer = abs(heights.sample(10, random_state=4).mean() - heights.mean())`, hint: "Two means, one taken from the other. `abs( )` drops the minus sign." },
    ],
    habit: { name: "How many did you ask?", say: "When someone gives you an average, ask how many it came from. Ten people can be a fluke. A thousand rarely are." },
  },
  {
    id: "da-fit", part: SCI, title: "Let the springs find the line",
    goal: "A model is a simple rule that gets close to the data. The best straight line is the one that stretches the springs least.",
    ask: {
      showAt: "end",
      say: "Hot days sell less chai. We want a rule: tell me the temperature, and I'll tell you how many cups to brew.",
      code: `import pandas as pd\nimport numpy as np\nimport matplotlib.pyplot as plt\nchai = pd.read_csv("chai.csv")\nslope, start = np.polyfit(chai["temp"], chai["cups"], 1)\nguess = start + slope * chai["temp"]\nplt.scatter(chai["temp"], chai["cups"])\nplt.plot(chai["temp"], guess, color="tomato")\nplt.vlines(chai["temp"], guess, chai["cups"])\nprint(round(start + slope * 20))`,
      q: "The line passes near all 30 days. How many cups should we brew at 20 degrees? (No single day was exactly this.)",
      options: ["Around 97", "Around 60", "Around 150"], answer: 0,
      after: "The line gives an answer even for a day you've never seen. That's the step from describing data to predicting with it. Each spring shows how wrong the line is on one day.",
    },
    watch: {
      say: "Pins first. Then the line. Then hang a spring from each pin.",
      code: `import pandas as pd\nimport numpy as np\nimport matplotlib.pyplot as plt\nchai = pd.read_csv("chai.csv")\nslope, start = np.polyfit(chai["temp"], chai["cups"], 1)\nguess = start + slope * chai["temp"]\nplt.scatter(chai["temp"], chai["cups"])\nplt.plot(chai["temp"], guess, color="tomato")\nplt.vlines(chai["temp"], guess, chai["cups"])`,
      ask: [{ l: 5, op: "unpack", q: "More heat, less chai. What kind of number is `slope`?", get: "text:Below zero", no: ["Above zero", "Exactly zero"] }],
    },
    play: { tool: "fit", file: "chai", x: "temp", y: "cups", xlabel: "Temperature", ylabel: "Cups sold", say: "Drag either end of the line. Each spring pulls on it. Can you beat the computer?", goals: [{ say: "Get your usual miss within 10% of the best possible.", when: "near" }, { say: "Let the springs pull the line into place by themselves.", when: "settle" }] },
    write: [
      { title: "Fit the rents", level: "Warm-up", prompt: "Fit a straight line to `rents.csv`, with `size` across and `rent` up. Put the slope in `answer`: the extra rent for each extra square metre.", starter: `import pandas as pd\nimport numpy as np\nrents = pd.read_csv("rents.csv")\n`, solution: `import pandas as pd\nimport numpy as np\nrents = pd.read_csv("rents.csv")\nslope, start = np.polyfit(rents["size"], rents["rent"], 1)\nanswer = slope`, hint: "`np.polyfit(across, up, 1)` gives back two numbers. The 1 means a straight line." },
      { title: "What should this room cost?", level: "Core", prompt: "Use the line to predict the rent of a 50 square metre room. Put it in `answer`.", starter: `import pandas as pd\nimport numpy as np\nrents = pd.read_csv("rents.csv")\n`, solution: `import pandas as pd\nimport numpy as np\nrents = pd.read_csv("rents.csv")\nslope, start = np.polyfit(rents["size"], rents["rent"], 1)\nanswer = start + slope * 50`, hint: "Start, plus the slope for each square metre." },
    ],
    habit: { name: "Stay near your data", say: "A line is only good where you had pins. At 45 degrees ours says to brew a negative number of cups. Don't ask a model about places it has never been." },
  },
  {
    id: "da-test", part: SCI, title: "Test it on days it hasn't seen",
    goal: "Anyone can explain yesterday. Hide some of the data, build the model without it, then see how it does on the hidden part. That's how you know it learned something.",
    ask: {
      showAt: "end",
      say: "Two models for the chai. One is a straight line. The other is a wild curve that goes almost through every one of the 20 days it was shown.",
      code: `import pandas as pd\nimport numpy as np\nimport matplotlib.pyplot as plt\nchai = pd.read_csv("chai.csv")\ntrain, test = chai.iloc[:20], chai.iloc[20:]\nplt.scatter(train["temp"], train["cups"])\nplt.scatter(test["temp"], test["cups"], color="orange")\nline = np.polyfit(train["temp"], train["cups"], 1)\nwild = np.polyfit(train["temp"], train["cups"], 13)\na = (np.polyval(line, test["temp"]) - test["cups"]).abs().mean()\nb = (np.polyval(wild, test["temp"]) - test["cups"]).abs().mean()\nprint("The straight line" if a < b else "The wild curve")`,
      q: "Which one will do better on 10 new days?",
      options: ["The straight line", "The wild curve", "Both the same"], answer: 0,
      after: "The wild curve learned the 20 days by heart, luck and all. New days have different luck. A model that knows the past perfectly has usually learned the wrong thing.",
    },
    watch: {
      say: "20 days to learn from, 10 days locked away. Then measure the miss, and compare it with a lazy guess.",
      code: `import pandas as pd\nimport numpy as np\nchai = pd.read_csv("chai.csv")\ntrain = chai.iloc[:20]\ntest = chai.iloc[20:]\nslope, start = np.polyfit(train["temp"], train["cups"], 1)\nguess = start + slope * test["temp"]\nmiss = (test["cups"] - guess).abs().mean()\nlazy = (test["cups"] - train["cups"].mean()).abs().mean()\nprint(round(miss, 1), round(lazy, 1))`,
      ask: [{ l: 5, op: "iloc", q: "How many days are locked away for the test?", get: "n", no: ["20", "30"] }, { l: 9, op: "mean", q: "The lazy guess says “same as usual” every day. Will it miss by more or by less than the line?", get: "text:By more", no: ["By less", "The same"], when: "last" }],
    },
    play: {
      say: "Turn up how bendy the curve may be. Blue pins are the days it learned from. Orange pins are the days it hasn't seen.",
      code: `import pandas as pd\nimport numpy as np\nimport matplotlib.pyplot as plt\nchai = pd.read_csv("chai.csv")\ntrain, test = chai.iloc[:20], chai.iloc[20:]\nmodel = np.polyfit(train["temp"], train["cups"], {{bend}})\nknown = (np.polyval(model, train["temp"]) - train["cups"]).abs().mean()\nnew = (np.polyval(model, test["temp"]) - test["cups"]).abs().mean()\nprint("miss on known days:", round(known, 1))\nprint("miss on new days:  ", round(new, 1))\nx = np.linspace(train["temp"].min(), train["temp"].max(), 80)\nplt.scatter(train["temp"], train["cups"])\nplt.scatter(test["temp"], test["cups"], color="orange")\nplt.plot(x, np.polyval(model, x), color="tomato")\nplt.ylim(20, 160)`,
      knobs: { bend: ["0", "1", "3", "13"] },
      tell: { 0: "A flat line. Too simple: it ignores the temperature.", 1: "A straight line. The two misses are close together, which is what you want.", 3: "A gentle curve. A little better on the known days, and a little worse on the new ones.", 13: "It nearly touches every blue pin, and it's worse on the orange ones. That's called overfitting." },
      goals: [{ say: "Make the miss on known days as small as you can.", win: (r) => r.src.includes('train["cups"], 13)') }, { say: "Now the one that matters: the smallest miss on new days.", win: (r, all) => { const f = (x) => +x.out.match(/new days: +([\d.]+)/)[1]; return f(r) === Math.min(...all.map(f)); } }],
    },
    write: [
      { title: "Lock some away", level: "Warm-up", prompt: "Split `chai` in two: `train` is the first 24 rows, `answer` is all the rest.", starter: `${PD}chai = pd.read_csv("chai.csv")\n`, solution: `${PD}chai = pd.read_csv("chai.csv")\ntrain = chai.iloc[:24]\nanswer = chai.iloc[24:]`, hint: "`iloc` takes slices, just like a list." },
      { title: "An honest score", level: "Stretch", prompt: "Fit a line on `train`. Put its mean miss on `test`, with no minus signs, in `answer`.", starter: `import pandas as pd\nimport numpy as np\nchai = pd.read_csv("chai.csv")\ntrain = chai.iloc[:20]\ntest = chai.iloc[20:]\n`, solution: `import pandas as pd\nimport numpy as np\nchai = pd.read_csv("chai.csv")\ntrain = chai.iloc[:20]\ntest = chai.iloc[20:]\nslope, start = np.polyfit(train["temp"], train["cups"], 1)\nguess = start + slope * test["temp"]\nanswer = (test["cups"] - guess).abs().mean()`, hint: "Fit on `train` only. Guess for `test`. Then real minus guess, `.abs()`, `.mean()`." },
    ],
    habit: { name: "Beat the lazy guess", say: "Before you're proud of a model, compare it with something silly, like “same as usual”. If it can't beat that on data it hasn't seen, it hasn't learned anything." },
  },
  ...SCIENCE,
  ...KIT_LESSONS,
];

// From structures to tables: each thing they built by hand, and the line that does it here. Both are run, and must agree.
export const TWINS = [
  { id: "count", name: "Counting with a dictionary", by: py`
seen = {}
for item in items:
    seen[item] = seen.get(item, 0) + 1`, line: 'sales["item"].value_counts()', say: "The dictionary is still there. pandas keeps it for you, and sorts it too." },
  { id: "filter", name: "A loop with an if and an append", by: py`
big = []
for row in rows:
    if row["qty"] > 12:
        big.append(row)`, line: 'sales[sales["qty"] > 12]', say: "One question, asked of every row at once." },
  { id: "sort", name: "Sorting with a key", by: py`
rows.sort(
    key=lambda row: row["qty"])`, line: 'sales.sort_values("qty")', say: "Your merge sort, on whole rows." },
  { id: "group", name: "A dictionary of totals", by: py`
totals = {}
for row in rows:
    k = row["item"]
    totals[k] = totals.get(k, 0) + row["qty"]`, line: 'sales.groupby("item")["qty"].sum()', say: "Hash the key, find the drawer, add. That's what a pile is." },
  { id: "join", name: "Looking up a match in a hash map", by: py`
cost = {c["item"]: c["cost"] for c in costs}
for row in rows:
    if row["item"] in cost:
        row["cost"] = cost[row["item"]]`, line: 'sales.merge(costs, on="item")', say: "Two Sum taught you this: don't search the other list, look it up." },
];
