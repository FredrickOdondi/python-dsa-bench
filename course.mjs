// "Be the computer": the Python course. Sixteen lessons, a five-lesson bridge to DSA and ten on objects (course-objects.mjs), five beats each.
//   feel   the job done the clumsy way, or a surprise          { taps } or { guess }
//   run    a program the learner predicts line by line          ask: [line, mode or distractors, distractors]
//   apart  one or two lines taken apart; every broken version is really run at build time
//   build  shuffled lines to put in order (extra = a line that doesn't belong)
//   habit  the programmer's way of thinking this lesson installs
// The build checks everything here against real Python: guesses, breakages, puzzles and distractors.
import { OBJECTS } from "./course-objects.mjs";
const py = (s) => String.raw(s).replace(/^\n/, "").replace(/\s+$/, "");
// A part of a line: text, what it does, why it's there, what to swap in when it's pulled out ("" removes it), what that shows.
const p = (t, what, why, to, broke) => ({ t, what, why, ...(to === undefined ? {} : { to, broke }) });

const LESSONS = [
  {
    id: "py-steps", title: "One line at a time",
    goal: "Python is fast, but it has no common sense. It does exactly what you wrote, in the order you wrote it.",
    feel: {
      guess: py`
print("Pour the tea")
print("Boil the water")`,
      say: "A tea robot got these two instructions. You know the water should boil first.",
      q: "What does Python do?",
      options: ["Boil the water\nPour the tea", "Pour the tea\nBoil the water", "An error: the order makes no sense"], answer: 1,
      after: "Python never asks what you meant. Line 1, then line 2, then stop. Every program you'll ever write is built on that one rule.",
    },
    run: {
      say: "Four lines. Before the tricky ones, the machine waits for your prediction.",
      code: py`
print("Good morning!")
print("Chai is ready")
print(2 + 3)
print("2 + 3")`,
      ask: [[2, ["\"Chai is ready\"", "Good morning!"]], [3, ["2 + 3", "23"]], [4, ["5", "23"]]],
    },
    apart: [{
      program: py`print("Chai is ready")`, line: 1,
      parts: [
        p("print", "A word Python already knows. It means: put this on the paper.", "Working something out and showing it are two separate jobs. You have to ask for the showing.", "", "No error, but the paper stays empty. Python made the text, then had no instruction to do anything with it."),
        p("(", "Opens the hand-over: what goes to `print` starts here.", "Python needs to know exactly where the hand-over begins.", "", "Without the bracket Python can't tell that the text belongs to `print`."),
        p("\"", "Opens a piece of text.", "Outside quotes, Python reads words as instructions. Quotes say: don't read this, just carry it.", "", "Python tried to read Chai is ready as code, then met a lonely quote at the end."),
        p("Chai is ready", "The text itself.", "Python doesn't read inside quotes, so spelling, spaces and emoji are all up to you.", "Chia iz reedy", "It prints your typo faithfully. Python checks code, never text."),
        p("\"", "Closes the text.", "Without an end mark the text would swallow the rest of the line.", "", "The text never ended, so Python ran off the end of the line looking for the closing quote."),
        p(")", "Closes the hand-over.", "Every opening bracket needs a partner. Forgetting one is among the most common slips there is.", "", "Python tells you exactly which bracket is still open."),
      ],
    }],
    build: {
      say: "Put the tea steps in the right order.",
      lines: ["print(\"Boil the water\")", "print(\"Add the tea leaves\")", "print(\"Pour into a cup\")"],
      extra: { line: "Print(\"Drink it\")", why: "Capital P. Python knows `print`, but `Print` is a stranger. Capitals always matter." },
    },
    habit: { name: "Be literal", say: "When a program is wrong, read it the way Python does: one line at a time, assuming nothing." },
  },
  {
    id: "py-names", title: "Names are tags",
    goal: "A name lets you point at a value. Change the value in one place, and everything that uses the name follows.",
    feel: {
      taps: py`
print("One chai:", 3)
print("Two chai:", 3 * 2)
print("Five chai:", 3 * 5)
print("Ten chai:", 3 * 10)`,
      from: "3", to: "4",
      say: "Chai just went up from 3 to 4. Tap every price that has to change.",
      better: py`
price = 3
print("One chai:", price)
print("Two chai:", price * 2)
print("Five chai:", price * 5)
print("Ten chai:", price * 10)`,
      again: "Same price rise, same kiosk. This version gave the price a name.",
      after: "One tap instead of four. And no chance of missing one, which is how real shops end up charging the wrong price.",
    },
    run: {
      say: "Watch the tags. A name isn't a box that fills up: it's a tag tied to a value, and it can be moved.",
      code: py`
price = 3
cups = 4
price = 5
print(price * cups)`,
      ask: [[1, ["nothing yet", "price"]], [3, ["8", "3", "3 and 5"]], [4, ["12", "price * cups", "32"]]],
    },
    apart: [{
      program: "cup_price = 3\nprint(cup_price)", line: 1,
      parts: [
        p("cup_price", "A name you chose. Python doesn't care what it is; the next person reading does.", "`cup_price` explains itself. `x` makes you go and hunt for what it means.", "cup price", "A space ends the name, so Python saw two names side by side and gave up. That's why we join words with `_`."),
        p("=", "An order: tie the tag on the left to the value on the right.", "It isn't the equals sign from maths. Say it as “becomes”.", "==", "Two equals signs ask a question: are these the same? Python went to look up `cup_price` to compare it, and it didn't exist yet."),
        p("3", "The value.", "Values live on the right because Python works out the right side first.", "", "You asked for a tag to be tied, but gave it nothing to be tied to."),
      ],
    }],
    build: {
      say: "Six cups at 3 each. Make Python show the cost.",
      lines: ["price = 3", "cups = 6", "print(price * cups)"], alts: [[1, 0, 2]],
      extra: { line: "3 = price", why: "Backwards. The tag goes on the left, the value on the right." },
    },
    habit: { name: "Name it once", say: "If the same value appears twice, give it a name. Then there's only one place to change, and one place to be wrong." },
  },
  {
    id: "py-work", title: "Right side first",
    goal: "Python works out the right side completely, and only then moves the tag. That's why `total = total + 5` makes sense.",
    feel: {
      guess: py`
total = 10
total = total + 5
print(total)`,
      say: "In maths, total = total + 5 is impossible.",
      q: "What does Python print?",
      options: ["10", "15", "An error: nothing equals itself plus 5"], answer: 1,
      after: "`=` isn't a claim, it's an order. Work out the right side using the old total (10 + 5), then move the tag to the answer.",
    },
    run: {
      say: "Here's the trap to look out for: does `total` remember how it was worked out?",
      code: py`
price = 3
cups = 4
total = price * cups
total = total + 10
price = 100
print(total)`,
      ask: [[3, ["price * cups", "7", "34"]], [4, ["12", "10", "1210"]], [6, ["410", "100", "12"]]],
    },
    apart: [{
      program: "price = 3\ncups = 4\ntotal = price * cups + 2\nprint(total)", line: 3,
      parts: [
        p("total", "The tag that will hold the answer.", "It only gets tied at the very end, after the right side is finished.", "totl", "Python happily made a tag called `totl`. The trouble came a line later, when you asked for `total`. Errors often show up after the real mistake."),
        p("=", "Work out the right, then tie the left.", "Right to left is the direction Python thinks in here.", "", "Without the order, it's just two names standing next to each other."),
        p("price", "Python swaps the name for its value: 3.", "Names on the right are looked up. Names on the left are tied.", "\"price\"", "Quotes turned the name into the five letters p-r-i-c-e. Repeating a word 4 times works; adding 2 to a word doesn't."),
        p("*", "Multiply.", "Keyboards had no × key, so programmers picked the star.", "x", "Python read `x` as another name, not as “times”."),
        p("cups", "Swapped for its value: 4.", "Same look-up as `price`.", "cup", "Close isn't good enough. `cup` and `cups` are two different names."),
        p("+", "Add, after the multiplying is done.", "Python keeps the school order: × and ÷ before + and −. Use brackets when you want something else first.", "", "Python reached a number with nothing telling it what to do with it."),
        p("2", "A delivery charge.", "A bare number like this is a small mystery to the next reader. `delivery` would be kinder.", "\"2\"", "Text and number again. Python won't guess whether you wanted 14 or 122."),
      ],
    }],
    build: {
      say: "A customer pays with 20 and buys 4 cups at 3 each. Show the change.",
      lines: ["paid = 20", "cost = 3 * 4", "change = paid - cost", "print(change)"], alts: [[1, 0, 2, 3]],
      extra: { line: "paid - cost = change", why: "The working-out goes on the right. The left is only for the tag." },
    },
    habit: { name: "Read = as “becomes”", say: "Cover the left side. Work out the right. Then move the tag. Do it in that order and code stops looking like broken maths." },
  },
  {
    id: "py-kinds", title: "What kind of thing is it?",
    goal: "Every value has a kind, and the kind decides what you can do with it. Most beginner errors are the wrong kind in the right place.",
    feel: {
      guess: `print("2" + "3")`,
      say: "Two numbers? Look closely.",
      q: "What gets printed?",
      options: ["5", "23", "An error"], answer: 1,
      after: "The quotes made them text, and `+` joins text end to end. Same symbol, different job, because the kind is different.",
    },
    run: {
      say: "Anything a person types arrives as text, even when it looks like a number. Watch the shape on the bench change.",
      code: py`
age = "30"
print(age + "1")
years = int(age)
print(years + 1)
print(f"Next year: {years + 1}")`,
      ask: [[2, ["31", "30 1", "An error"]], [3, ["\"30\"", "int"]], [4, ["301", "30"]], [5, ["Next year: {years + 1}", "Next year: years + 1", "Next year: 301"]]],
    },
    apart: [{
      program: "total = 12\nprint(f\"You owe {total}\")", line: 2,
      parts: [
        p("print(", "Show this on the paper.", "You know this one."),
        p("f", "Turns on fill-in-the-blanks.", "Without a signal, Python would have to guess whether you wanted a real { on the paper.", "", "The blanks weren't filled. Python printed the curly brackets as plain text."),
        p("\"", "The text starts.", "Same quotes as always."),
        p("You owe ", "Plain text, copied as it is.", "Mind the space at the end: Python won't add one for you.", "You owe", "The words ran together. Spaces are characters too."),
        p("{", "Opens a blank.", "Inside the curly brackets you're back in code.", "", "A closing } with no partner. Python noticed."),
        p("total", "Looked up and turned into text for you.", "This saves you writing `\"You owe \" + str(total)`.", "totl", "Inside the blank it's real code, so a misspelled name is a real error."),
        p("}", "Closes the blank.", "Back to plain text.", "", "The blank never closed."),
        p("\")", "The text and the hand-over end.", "In the reverse order they were opened. Always."),
      ],
    }],
    build: {
      say: "The till sent the number 15 as text. Add 5 to it.",
      lines: ["text = \"15\"", "number = int(text)", "print(number + 5)"],
      extra: { line: "print(text + 5)", why: "Text plus a number: Python refuses to guess, and stops with a TypeError." },
    },
    habit: { name: "Ask what kind it is", say: "When a line surprises you, don't stare at the maths. Ask what kind of thing each piece is. `type(x)` will tell you." },
  },
  {
    id: "py-decide", title: "Yes or no?",
    goal: "A program makes choices by asking questions with only two answers. The spaces at the start of a line say what belongs to the answer.",
    feel: {
      guess: py`
rain = False
if rain:
    print("Take an umbrella")
print("Go outside")`,
      say: "It isn't raining.",
      q: "What gets printed?",
      options: ["Take an umbrella\nGo outside", "Go outside", "Nothing"], answer: 1,
      after: "Only the line pushed in belongs to the `if`. The last line starts at the edge, so it runs whatever the weather.",
    },
    run: {
      say: "This time, don't guess a value. Tap the line Python will jump to next.",
      code: py`
money = 8
price = 10
if money >= price:
    print("Here you go")
elif money >= 5:
    print("Half a cup?")
else:
    print("Come back later")
print("Next, please")`,
      ask: [[3, "next"], [5, "next"], [6, "next"]],
    },
    apart: [{
      program: "money = 12\nprice = 10\nif money >= price:\n    print(\"Sold\")", line: 3,
      parts: [
        p("if", "Only do the next part when the answer is yes.", "Without it, every line always runs. A program that can't choose can't do much.", "", "Python saw a comparison with a stray colon after it."),
        p("money", "Looked up: 12.", "Names keep a question readable: “if money is at least price”.", "\"money\"", "Is the word “money” bigger than 10? Python can't compare a word with a number."),
        p(">=", "Is the left at least as big as the right? The answer is True or False.", "It copies ≥, written in the order you say it: greater, or equal.", "=>", "The order matters. `=>` means nothing in Python."),
        p("price", "Looked up: 10.", "Change the price above and this question still works."),
        p(":", "Here comes the part that depends on the answer.", "It promises an indented block. Every line that opens a block ends this way: if, for, while, def, class.", "", "Python was waiting for the promise. The message even says what it expected."),
      ],
    }, {
      program: "money = 12\nprice = 10\nif money >= price:\n    print(\"Sold\")", line: 4,
      parts: [
        p("    ", "Four spaces: this line belongs to the `if`.", "Many languages use { } for this and indent only to be tidy. Python uses the tidying itself, so what you see is what runs.", "", "The colon promised something inside, and there was nothing inside."),
        p("print(\"Sold\")", "Runs only when the answer was True.", "Anything else with the same four spaces would belong here too."),
      ],
    }],
    build: {
      say: "Under 12 gets a child ticket. Everyone else pays the adult price. Set the spaces with the arrows.",
      lines: ["age = 9", "if age < 12:", "    print(\"Child ticket\")", "else:", "    print(\"Adult ticket\")"],
      extra: { line: "if age < 12", why: "No colon, so Python doesn't know a block is coming." },
    },
    habit: { name: "Make it a yes/no question", say: "Stuck on a decision? Say it out loud as a question that can only be answered yes or no. That sentence is your `if`." },
  },
  {
    id: "py-lists", title: "Many things, one name",
    goal: "A list keeps things in order under one name. You pick one out by counting steps from the start.",
    feel: {
      guess: py`
drinks = ["chai", "coffee", "cocoa"]
print(drinks[1])`,
      say: "Three drinks in a row.",
      q: "Which one is number 1?",
      options: ["chai", "coffee", "cocoa"], answer: 1,
      after: "The number isn't “which one”. It's “how many steps from the start”. The first drink is zero steps away, so it's number 0.",
    },
    run: {
      say: "Look at the little numbers under the tray while you predict.",
      code: py`
drinks = ["chai", "coffee", "cocoa"]
first = drinks[0]
last = drinks[-1]
drinks.append("juice")
print(len(drinks))
print(drinks[3])`,
      ask: [[2, ["'coffee'", "0"]], [3, ["'chai'", "-1", "An error"]], [5, ["3", "5"]], [6, ["cocoa", "An error", "3"]]],
    },
    apart: [{
      program: "drinks = [\"chai\", \"coffee\"]\nprint(drinks[0])", line: 1,
      parts: [
        p("drinks", "One tag for the whole tray.", "A plural name is a hint to the reader: there are several in here."),
        p("=", "Tie the tag to the tray.", "Same `=` as ever."),
        p("[", "Start of a list.", "Square brackets mean “in order, in slots”.", "", "Without the bracket the closing one has no partner."),
        p("\"chai\"", "The first item, zero steps from the start.", "Items can be any kind: text, numbers, even other lists.", "chai", "No quotes, so Python went looking for something named `chai`."),
        p(",", "Ends one item, starts the next.", "Python needs to see where each item stops.", "", "No error! Two texts side by side get glued together, so the list has one odd item. This one hides well."),
        p("\"coffee\"", "One step from the start.", "Its number is 1."),
        p("]", "End of the list.", "Everything between the brackets is one value.", "", "Python kept waiting for the list to end."),
      ],
    }, {
      program: "drinks = [\"chai\", \"coffee\"]\nprint(drinks[0])", line: 2,
      parts: [
        p("print(", "Show this.", "Same as before."),
        p("drinks", "Look up the tray.", "Then we can reach into it."),
        p("[", "Reach in.", "Straight after a name, square brackets mean “pick out” rather than “make”.", "", "Python saw a name and a number stuck together."),
        p("0", "Walk zero steps from the start.", "Counting from 0 makes the last slot length − 1, and it's how the computer really finds the item: start + steps.", "2", "Two drinks fill slots 0 and 1. Slot 2 is one step past the end: the most common list error there is."),
        p("]", "Done reaching.", "Partner of the bracket before."),
        p(")", "Done handing over.", "Closed in reverse order."),
      ],
    }],
    build: {
      say: "Two people are queueing, then Cy arrives. Print the third person.",
      lines: ["queue = [\"Asha\", \"Ben\"]", "queue.append(\"Cy\")", "print(queue[2])"],
      extra: { line: "print(queue[3])", why: "Three people sit in slots 0, 1 and 2. Slot 3 is past the end." },
    },
    habit: { name: "Count the steps, not the things", say: "The first is 0 steps away, the last is length − 1. Nearly every off-by-one bug is someone forgetting this." },
  },
  {
    id: "py-loops", title: "Say it once",
    goal: "A loop lets you describe one round, and Python repeats it for every item. Three or three million, the code stays the same size.",
    feel: {
      taps: py`
print("Hello Asha")
print("Hello Ben")
print("Hello Cy")
print("Hello Dee")`,
      from: "Hello", to: "Welcome",
      say: "The boss prefers “Welcome”. Tap every greeting to change it.",
      better: py`
for name in ["Asha", "Ben", "Cy", "Dee"]:
    print("Hello " + name)`,
      again: "Now the version that describes the pattern once.",
      after: "One tap. With 400 customers, the first way needs 400 taps. This way still needs one.",
    },
    run: {
      say: "The tag `name` moves from item to item. You say where it goes next, and when it stops.",
      code: py`
names = ["Asha", "Ben", "Cy"]
for name in names:
    print("Chai for " + name)
print("All served")`,
      ask: [[2, ["names", "0", "'Asha'", "'Cy'"]], [3, ["Chai for name", "Chai for Cy", "Chai for Asha"]]],
    },
    apart: [{
      program: "names = [\"Asha\", \"Ben\"]\nfor name in names:\n    print(\"Chai for \" + name)", line: 2,
      parts: [
        p("for", "Do the block once per item.", "Read the whole line aloud: “for each name in names”. Python was designed to sound like that.", "fro", "A typo in a keyword. Python has only about 35 of these words, and each must be exact."),
        p("name", "A tag you choose. It's tied to a new item each round.", "One item, so a singular name. The list gets the plural.", "person", "The loop was fine, but the line inside still asked for `name`, and nothing was called that."),
        p("in", "Take them from here.", "It joins the single tag to the many things.", "of", "Reasonable English, but not the word Python uses."),
        p("names", "The things to go through. No brackets.", "The list is already made, and you want all of it. You only write brackets to make something, pick something out, or do something.", "[names]", "You made a new list with one thing in it: the whole old list. So `name` was all the names at once, and Python can't glue a list onto text."),
        p(":", "The part to repeat is coming.", "The same promise you saw with `if`.", "", "The promise was missing."),
      ],
    }, {
      program: "names = [\"Asha\", \"Ben\"]\nfor name in names:\n    print(\"Chai for \" + name)", line: 3,
      parts: [
        p("    ", "Inside the loop.", "Spaces decide what repeats. Lines back at the edge run once, after the loop.", "", "A loop with nothing inside to repeat."),
        p("print(", "Show this, every round.", "It's written once and runs once per name. `print` is a job, so round brackets.", "print[", "Square brackets mean “pick something out”. There's nothing in `print` to pick. And now the brackets don't match either."),
        p("\"Chai for \"", "The part that never changes.", "Finding what stays the same is half of writing a loop."),
        p("+", "Join.", "Both sides are text, so `+` glues.", "", "Two things side by side with nothing joining them."),
        p("name", "The part that changes.", "And this is the other half: what's different each time?", "names", "`names` is the whole list. You can't glue a list onto text; you wanted one item."),
        p(")", "Done.", "On to the next round."),
      ],
    }],
    build: {
      say: "Print double each price, then “Done” once.",
      lines: ["prices = [3, 5, 2]", "for price in prices:", "    print(price * 2)", "print(\"Done\")"],
      extra: { line: "for prices in price:", why: "Swapped. First the new tag for one item, then the list to take it from." },
    },
    habit: { name: "Never write it twice", say: "Copying and pasting a line? Stop. Ask what stays the same and what changes. The same part is the loop body; the changing part is the tag." },
  },
  {
    id: "py-build", title: "Build up an answer",
    goal: "Start with something, improve it every round, use it at the end. This one pattern sits inside most algorithms you'll meet.",
    feel: {
      guess: py`
prices = [3, 5, 2]
for price in prices:
    total = 0
    total = total + price
print(total)`,
      say: "Someone tried to add up a bill of 3 + 5 + 2.",
      q: "What gets printed?",
      options: ["10", "2", "0"], answer: 1,
      after: "Each round starts by wiping `total` back to 0, so only the last price survives. The starting value belongs before the loop.",
    },
    run: {
      say: "Now with the start in the right place. Keep the running total in your head before Python does.",
      code: py`
prices = [3, 5, 2]
total = 0
for price in prices:
    total += price
print(total)`,
      ask: [[4, ["5", "2", "35"]], [5, ["2", "[3, 5, 2]", "0"]]],
    },
    apart: [{
      program: "prices = [3, 5, 2]\ntotal = 0\nfor price in prices:\n    total += price\nprint(total)", line: 2,
      parts: [
        p("total", "The answer so far.", "Before the loop, the answer so far is “nothing yet”."),
        p("=", "Start it here, once.", "Outside the loop, so it happens one time."),
        p("0", "The honest total of no prices.", "Pick a start that's true before any work: 0 for sums and counts, an empty list for collecting, the first item for a best.", "\"\"", "An empty text looks like “nothing” too, but it's the wrong kind of nothing. You can't add 3 to it."),
      ],
    }, {
      program: "prices = [3, 5, 2]\ntotal = 0\nfor price in prices:\n    total += price\nprint(total)", line: 4,
      parts: [
        p("    ", "Every round.", "Updating is the repeated part.", "", "The loop had nothing inside it."),
        p("total", "Look up the answer so far, then move this tag to the improved one.", "It's on both sides of the work at once."),
        p("+=", "Short for `total = total + price`.", "Programmers do this so often that it earned its own symbol.", "=", "Now each round replaces the total rather than growing it, so you get the last price."),
        p("price", "This round's item.", "It changes every round, which is what moves the answer along.", "prices", "The whole list again. One letter, and Python is trying to add a list to a number."),
      ],
    }],
    build: {
      say: "Find the biggest number.",
      lines: ["nums = [4, 9, 2, 7]", "best = nums[0]", "for n in nums:", "    if n > best:", "        best = n", "print(best)"],
      extra: { line: "best = 0", why: "It works today, then fails on [-5, -2], where 0 isn't even in the list. Start from a real item." },
    },
    habit: { name: "Start, update, finish", say: "Before writing a loop, fill in three blanks: I start with __, each round I __, at the end I have __." },
  },
  {
    id: "py-while", title: "Know when to stop",
    goal: "Use `while` when you don't know how many rounds you'll need. Something inside must move you towards the end.",
    feel: {
      guess: py`
cups = 3
while cups > 0:
    print("Pour")`,
      say: "Three cups to fill.",
      q: "How many times does it pour?",
      options: ["Three times", "It never stops", "Once"], answer: 1, forever: true,
      after: "Nothing inside the loop changes `cups`, so 3 > 0 is true forever. Python won't notice. Noticing is your job.",
    },
    run: {
      say: "One extra line fixes it. Follow the question each time round.",
      code: py`
cups = 3
while cups > 0:
    print("Pour", cups)
    cups -= 1
print("Pot empty")`,
      ask: [[2, "next"], [4, ["4", "0", "-1"]]],
    },
    apart: [{
      program: "cups = 3\nwhile cups > 0:\n    print(\"Pour\", cups)\n    cups -= 1", line: 2,
      parts: [
        p("while", "Ask, do the block, come back and ask again.", "`for` is for “each of these”. `while` is for “until something happens”.", "if", "`if` asks once and moves on, so you poured a single cup."),
        p("cups", "Looked up fresh every time.", "That's why changing it inside the loop can end the loop."),
        p(">", "The question.", "Check the edges by hand: what happens at 1? At 0?", ">=", "One extra round, pouring cup 0. The edge is where loops go wrong."),
        p("0", "The finish line.", "Say when it stops in words: “when there are no cups left”."),
        p(":", "The block to repeat.", "By now you can hear Python expecting it.", "", "Still expecting it."),
      ],
    }, {
      program: "cups = 3\nwhile cups > 0:\n    print(\"Pour\", cups)\n    cups -= 1", line: 4,
      parts: [
        p("    ", "Inside the loop.", "The step towards the end has to happen every round.", "", "Now the step happens after the loop, but the loop never ends. We stopped it for you."),
        p("cups", "The thing the question is about.", "Change something else and the question never changes its answer."),
        p("-=", "Take away and re-tie.", "Each round gets one closer to 0.", "=-", "That reads as `cups = -1`. One pour and it's over. Two swapped symbols, no error, wrong answer."),
        p("1", "How big a step.", "Too big and you might jump past the finish, so ask `> 0` rather than `!= 0`."),
      ],
    }],
    build: {
      say: "Save 4 a day until you have at least 10. How many days?",
      lines: ["saved = 0", "days = 0", "while saved < 10:", "    saved += 4", "    days += 1", "print(days)"],
      alts: [[1, 0, 2, 3, 4, 5], [0, 1, 2, 4, 3, 5], [1, 0, 2, 4, 3, 5]],
      extra: { line: "while saved = 10:", why: "One `=` ties a tag, so it can't be a question. And 4, 8, 12 never lands exactly on 10 anyway." },
    },
    habit: { name: "What changes? What stops it?", say: "Answer both before you run any `while` loop. If you can't, neither can Python." },
  },
  {
    id: "py-functions", title: "Teach Python a new word",
    goal: "A function is a named set of steps. Write the steps once, then use the word wherever you need them.",
    feel: {
      taps: py`
print("--- Asha ---")
print("Total:", 3 * 2)
print("--- Ben ---")
print("Total:", 3 * 5)
print("--- Cy ---")
print("Total:", 3 * 1)`,
      from: "3", to: "4",
      say: "Three receipts, and chai is now 4. Tap every price.",
      better: py`
def receipt(name, cups):
    print("---", name, "---")
    print("Total:", 3 * cups)

receipt("Asha", 2)
receipt("Ben", 5)
receipt("Cy", 1)`,
      again: "Someone taught Python the word `receipt`.",
      after: "The steps live in one place. The bottom now reads like a to-do list, which is how good programs feel.",
    },
    run: {
      say: "Where does Python go? Tap the next line. The first one catches almost everybody.",
      code: py`
def greet(name):
    print("Hello", name)
    print("Chai?")

greet("Asha")
greet("Ben")`,
      ask: [[1, "next"], [5, "next"], [2, ["Hello name", "Hello Ben", "Hello Asha"]], [6, "next"]],
    },
    apart: [{
      program: "def greet(name):\n    print(\"Hello\", name)\n\ngreet(\"Asha\")", line: 1,
      parts: [
        p("def", "Short for define: here's a new word.", "Python only learns it here. Nothing inside runs until you use the word.", "", "Python thought you were using a word called `greet`, not teaching one."),
        p("greet", "The word you're teaching.", "Functions do things, so name them with a verb.", "hello", "You taught `hello`, then used `greet`. Python only knows the words you actually taught."),
        p("(", "Opens the list of what this job needs.", "Even a job that needs nothing keeps its empty brackets."),
        p("name", "A blank to be filled in by whoever uses the word.", "That's what lets one function greet everyone.", "", "The caller handed over “Asha”, and the function had nowhere to put it."),
        p(")", "Closes the list of blanks.", "Partner to the first."),
        p(":", "The steps are coming.", "The promise again.", "", "And the same complaint when it's missing."),
      ],
    }, {
      program: "def greet(name):\n    print(\"Hello\", name)\n\ngreet(\"Asha\")", line: 4,
      parts: [
        p("greet", "Use the word.", "No spaces before it: we're outside the function now.", "Greet", "Capitals matter for your words too."),
        p("(\"Asha\")", "Do it now, with “Asha” in the blank.", "The name alone just points at the steps. The brackets are what set them going.", "", "No error, and nothing happens. You mentioned the word without asking Python to do it."),
      ],
    }],
    build: {
      say: "Teach Python to double, then use it on 4 and on 10.",
      lines: ["def double(n):", "    print(n * 2)", "double(4)", "double(10)"],
      extra: { line: "double 4", why: "Python needs brackets to know you're handing something over." },
    },
    habit: { name: "Small jobs with names", say: "If you can describe a few lines with one verb, they want to be a function. If you need the word “and”, they want to be two." },
  },
  {
    id: "py-return", title: "Give the answer back",
    goal: "`print` shows something to a person. `return` hands it to the rest of the program. They are not the same.",
    feel: {
      guess: py`
def add(a, b):
    print(a + b)

answer = add(2, 3)
print(answer)`,
      say: "It looks right. It isn't.",
      q: "What gets printed?",
      options: ["5\n5", "5\nNone", "5"], answer: 1,
      after: "`add` told the paper, but handed nothing back. So `answer` got Python's word for nothing: None. It's like a cashier announcing your change and keeping it.",
    },
    run: {
      say: "A call opens a side room with its own tags. When it returns, the answer leaves and the room is cleared.",
      code: py`
def with_tip(price):
    tip = price // 10
    return price + tip

bill = with_tip(50)
print(bill * 2)`,
      ask: [[5, "next"], [2, ["0", "10", "5.5"]], [3, ["50", "None", "505"]], [6, ["55", "100", "None"]]],
    },
    apart: [{
      program: "def with_tip(price):\n    tip = price // 10\n    return price + tip\n\nbill = with_tip(50)\nprint(bill * 2)", line: 3,
      parts: [
        p("    ", "Still inside the function.", "Answers are handed back from inside the room.", "", "Outside any function there's no one to hand an answer to."),
        p("return", "Hand this back, and leave right now.", "Any line after a `return` that has run is never reached.", "", "The sum was worked out and dropped on the floor. The function handed back None, and None can't be doubled."),
        p("price", "This room's own tag.", "It exists only while the room is open. That's why functions can't mess up each other's names."),
        p("+", "Work it out first.", "Return hands back a finished value, not the working."),
        p("tip", "Made in here, forgotten when we leave.", "If something outside needs it, return it.", "tips", "Python looked in the room, then outside, and found no `tips`."),
      ],
    }, {
      program: "def with_tip(price):\n    tip = price // 10\n    return price + tip\n\nbill = with_tip(50)\nprint(bill * 2)", line: 5,
      parts: [
        p("bill =", "Catch the answer.", "Whatever comes back lands on the right side, and gets a tag like any value.", "", "The function did its job, and nobody kept the answer."),
        p("with_tip", "The word you taught.", "In its place, imagine the answer it will leave behind."),
        p("(50)", "Go, with 50 as the price.", "When it's done, this whole call is replaced by 55.", "", "Without brackets you tied `bill` to the recipe itself, not to a cooked meal."),
      ],
    }],
    build: {
      say: "Three squared plus four squared.",
      lines: ["def square(n):", "    return n * n", "total = square(3) + square(4)", "print(total)"],
      extra: { line: "    print(n * n)", why: "Printed answers can't be added together. The program needs them handed back." },
    },
    habit: { name: "One job in, one answer out", say: "Default to `return`. Let one place decide what to print. Then you can test, reuse and combine every function you write." },
  },
  {
    id: "py-dicts", title: "Look it up by name",
    goal: "A dictionary ties each value to a name of your choosing, so you can ask for “the price of chai” rather than “slot 4”.",
    feel: {
      guess: py`
names = ["coffee", "chai"]
prices = [5, 3]
names.sort()
print(names[0], prices[0])`,
      say: "Two matching lists. Then someone tidied one of them.",
      q: "What gets printed?",
      options: ["chai 3", "chai 5", "coffee 5"], answer: 1,
      after: "The names moved and the prices didn't. Chai now costs 5. Things that belong together should be tied together.",
    },
    run: {
      say: "Each price is filed under its own name. Predict what's filed.",
      code: py`
menu = {"chai": 3, "coffee": 5}
menu["cocoa"] = 4
menu["chai"] = 6
print(menu["chai"])
for drink in menu:
    print(drink, menu[drink])`,
      ask: [[3, ["3", "9", "3 and 6"]], [4, ["3", "chai", "An error"]], [5, ["3", "6", "'chai': 6"]]],
    },
    apart: [{
      program: "menu = {\"chai\": 3, \"coffee\": 5}\nprint(menu[\"chai\"])", line: 1,
      parts: [
        p("menu =", "One tag for the whole cabinet.", "A dictionary is a single value, however many entries it has."),
        p("{", "Start of a dictionary.", "Curly brackets: things filed by name, rather than in slots.", "", "The closing bracket lost its partner."),
        p("\"chai\"", "The key: the name to file under.", "Keys are what you'll search by, so choose what you'll have in your hand when you ask."),
        p(":", "“is filed as”. It joins a key to its value.", "This is what stops the price coming loose from the name.", "=", "`=` ties tags. Inside a dictionary, the colon does the joining."),
        p("3", "The value.", "It can be any kind, even a list or another dictionary."),
        p(",", "Next entry.", "Same job as in a list.", "", "Two entries ran together."),
        p("\"coffee\": 5", "Another pair.", "Each key can appear only once, so there's never any doubt which price is right."),
        p("}", "End of the dictionary.", "Closed.", "", "Never closed."),
      ],
    }, {
      program: "menu = {\"chai\": 3, \"coffee\": 5}\nprint(menu[\"chai\"])", line: 2,
      parts: [
        p("print(", "Show this.", "An old friend."),
        p("menu", "Go to the cabinet.", "Python opens the right drawer directly, without searching. That speed is why dictionaries are everywhere in DSA."),
        p("[", "Look up…", "The same brackets as a list, but you hand over a key instead of a number."),
        p("\"chai\"", "…what's filed under this.", "It must match the key exactly.", "\"tea\"", "Nothing is filed under “tea”. A KeyError names the key it couldn't find."),
        p("])", "Done.", "Lookup closed, then the hand-over."),
      ],
    }],
    build: {
      say: "Count the votes.",
      lines: ["votes = [\"yes\", \"no\", \"yes\"]", "count = {}", "for v in votes:", "    count[v] = count.get(v, 0) + 1", "print(count)"], alts: [[1, 0, 2, 3, 4]],
      extra: { line: "    count[v] += 1", why: "The first time a vote appears, nothing is filed under it yet: KeyError. `.get(v, 0)` says “or 0 if it's missing”." },
    },
    habit: { name: "Let the question pick the shape", say: "“What's in position 3?” wants a list. “What belongs to this name?” wants a dictionary. Choose by the question you'll ask most." },
  },
  {
    id: "py-share", title: "Two tags, one list",
    goal: "`b = a` doesn't copy anything. It ties a second tag to the same thing. This explains a hundred mysterious bugs.",
    feel: {
      guess: py`
mine = [1, 2]
yours = mine
yours.append(3)
print(mine)`,
      say: "You only changed `yours`.",
      q: "What does `mine` look like?",
      options: ["[1, 2]", "[1, 2, 3]", "[3]"], answer: 1,
      after: "There was only ever one list, wearing two tags. Change it through either tag and both see it.",
    },
    run: {
      say: "Follow the cords on the bench. Two cords to one tray means one list.",
      code: py`
mine = [1, 2]
yours = mine
spare = mine.copy()
yours.append(3)
print(mine)
print(spare)
mine = mine.append(4)
print(mine)`,
      ask: [[5, ["[1, 2]", "[3]"]], [6, ["[1, 2, 3]", "[]"]], [7, ["[1, 2, 3, 4]", "[1, 2, 4]", "4"]]],
    },
    apart: [{
      program: "mine = [1, 2]\nyours = mine.copy()\nyours.append(3)\nprint(mine)", line: 2,
      parts: [
        p("yours", "The second tag.", "A tag is cheap. The list behind it might be huge."),
        p("=", "Tie it.", "`=` never copies. Python would rather share than duplicate a million items without asking."),
        p("mine", "The original list.", "We ask it to do something for us."),
        p(".copy", "…make a new list with the same items.", "The dot means “you do this”. Lists know how to copy, sort and append themselves.", "", "Now you're trying to call the list itself, as if it were a function."),
        p("()", "Do it now.", "Same rule as for your own functions: no brackets, no action.", "", "`yours` was tied to the copying tool, not to a copy. Tools can't `append`."),
      ],
    }, {
      program: "mine = [1, 2]\nyours = mine.copy()\nyours.append(3)\nprint(mine)", line: 3,
      parts: [
        p("yours", "The copy.", "It has its own tray now, so `mine` is safe."),
        p(".append", "Change yourself: add this at the end.", "It changes the list in place and hands back None. So never write `x = x.append(3)`."),
        p("(3)", "With 3.", "One item at a time.", "(3, 4)", "`append` takes exactly one thing. The message counts what you gave it."),
      ],
    }],
    build: {
      say: "Keep a backup of the team from before Ben joined.",
      lines: ["team = [\"Asha\"]", "backup = team.copy()", "team.append(\"Ben\")", "print(backup)"],
      extra: { line: "backup = team", why: "That's a second tag on the same list, so Ben would turn up in the backup too." },
    },
    habit: { name: "New thing, or same thing changed?", say: "Ask it for every list and dictionary you pass around. If the answer is “same thing”, everyone holding a tag will see the change." },
  },
  {
    id: "py-classes", title: "Make your own kind of thing",
    goal: "A class is a blueprint: it says what every order, node or player has, and what it can do. Linked lists and trees are built from these.",
    feel: {
      guess: py`
order = {"drink": "chai", "cups": 2}
print(order["cup"])`,
      say: "An order kept in a dictionary, with a small slip.",
      q: "What happens?",
      options: ["2", "KeyError: 'cup'", "None"], answer: 1,
      after: "A dictionary accepts any keys, so nothing protects you from forgetting how you spelled one. A class writes down once what every order has.",
    },
    run: {
      say: "One blueprint, two real orders. Watch where Python goes when an order is made.",
      code: py`
class Order:
    def __init__(self, drink, cups):
        self.drink = drink
        self.cups = cups

    def total(self, price):
        return self.cups * price

first = Order("chai", 2)
second = Order("cocoa", 5)
print(first.total(3))`,
      ask: [[9, "next"], [4, ["cups", "5", "3"]], [11, "next"], [7, ["15", "2", "9"]]],
    },
    apart: [{
      program: "class Order:\n    def __init__(self, cups):\n        self.cups = cups\n\nfirst = Order(2)\nprint(first.cups)", line: 2,
      parts: [
        p("    ", "Inside the blueprint.", "Everything pushed in belongs to `Order`."),
        p("def", "A function that belongs to the class.", "Functions inside a class are called methods."),
        p("__init__", "The set-up step. Python runs it by itself whenever you make a new one.", "The double underscores mark names Python treats as special.", "init", "Just an ordinary method now, so Python never ran it, and had no place for the 2."),
        p("(", "What it needs.", "As with any function."),
        p("self,", "The particular order being set up.", "One blueprint, many orders. `self` says which one we mean. Python fills it in for you.", "", "Python always hands over the new object first. With no `self` to catch it, there was one thing too many."),
        p("cups", "What the caller gives.", "`Order(2)` puts 2 here."),
        p("):", "Steps coming.", "The promise, as always."),
      ],
    }, {
      program: "class Order:\n    def __init__(self, cups):\n        self.cups = cups\n\nfirst = Order(2)\nprint(first.cups)", line: 3,
      parts: [
        p("        ", "Eight spaces: inside the method, inside the class.", "Each level in adds four."),
        p("self.", "On this order…", "A plain tag dies when the room closes. Something stored on `self` stays with the object.", "", "You tied a tag in the side room, and it vanished with the room. The order never got its cups."),
        p("cups", "…store something called cups.", "This is the object's own label."),
        p("=", "Store it.", "Right side first, as ever."),
        p("cups", "The value the caller gave.", "Same word, different place: the left belongs to the object, the right to this room."),
      ],
    }],
    build: {
      say: "A cup that remembers its size.",
      lines: ["class Cup:", "    def __init__(self, size):", "        self.size = size", "small = Cup(200)", "print(small.size)"],
      extra: { line: "        size = size", why: "This ties a tag in the side room, which is then thrown away. `self.` is what makes it stick." },
    },
    habit: { name: "Keep data with its actions", say: "When some values always travel together, and the same functions always use them, they're asking to be a class." },
  },
  {
    id: "py-errors", title: "Errors are clues",
    goal: "An error isn't Python telling you off. It names the problem and the line. Good programmers read it first and panic never.",
    feel: {
      guess: py`
prices = [3, 5]
print(prices[2])`,
      say: "This one stops with an error.",
      q: "Which clue does Python give?",
      options: ["SyntaxError: invalid syntax", "IndexError: list index out of range", "NameError: name 'prices' is not defined"], answer: 1,
      after: "Before the colon: what kind of problem. After it: the reason. You asked for slot 2, and there are only slots 0 and 1. The message had the answer all along.",
    },
    run: {
      say: "The nastiest bugs give no error at all. The average of 4, 6 and 5 should be 5.0. Find the first line that does something you didn't expect.",
      code: py`
prices = [4, 6, 5]
total = 0
for p in prices:
    total = p
print(total / len(prices))`,
      ask: [[4, ["10", "0", "15"]], [5, ["5.0", "15.0", "1.0"]]],
    },
    apart: [{
      program: "total = 12\nprint(\"Total: \" + str(total))", line: 2,
      parts: [
        p("print", "Show it.", "Break it and see what a NameError looks like.", "prnt", "NameError: Python doesn't know this word. Nearly always a typo, or a tag you haven't tied yet."),
        p("(", "Open.", "Brackets come in pairs.", "", "SyntaxError: Python couldn't even read the line, so nothing ran at all."),
        p("\"Total: \"", "Text.", "This is a kind of thing."),
        p("+", "Join.", "It needs the same kind on both sides."),
        p("str", "Turn the number into text.", "So both sides match.", "", "TypeError: right idea, wrong kind of thing. Python names the two kinds it couldn't mix."),
        p("(total)", "The number to convert.", "An `int` goes in, a `str` comes out."),
        p(")", "Close.", "Count them: two opened, two closed.", "", "SyntaxError again, pointing at the bracket that never closed."),
      ],
    }],
    build: {
      say: "The customer typed “abc” where a number should be. Don't crash.",
      lines: ["text = \"abc\"", "if text.isdigit():", "    print(int(text) + 1)", "else:", "    print(\"Not a number\")"],
      extra: { line: "print(int(text) + 1)", why: "Without the check first, int(\"abc\") stops the whole program with a ValueError." },
    },
    habit: { name: "Read the last line first", say: "Last line: what went wrong. Line number: where to look. No error but a wrong answer? Step through and find the first moment it differs from what you expected." },
  },
  {
    id: "py-plan", title: "From a sentence to code",
    goal: "Programming isn't typing. It's turning a fuzzy request into small, exact steps. Do that first and the code nearly writes itself.",
    feel: {
      guess: null,
      say: "“Find the cheapest drink on the menu.”",
      q: "What does an experienced programmer do first?",
      options: ["Open the editor and start typing", "Do it by hand on a tiny menu, and notice the steps", "Search for finished code"], answer: 1,
      after: "Coffee 5, chai 3, cocoa 4. Your eyes went along the list, remembering the cheapest so far. You just wrote the algorithm. Now you only need to translate it.",
    },
    run: {
      say: "The plan is written first, as comments. Then each step became a line or two.",
      code: py`
# 1. nothing is the best yet
# 2. look at every drink
# 3. if it's cheaper, it's the new best
# 4. hand back the best
def cheapest(menu):
    best = None
    for drink in menu:
        if best is None or menu[drink] < menu[best]:
            best = drink
    return best

print(cheapest({"coffee": 5, "chai": 3, "cocoa": 4}))`,
      ask: [[8, "next"], [9, ["'cocoa'", "3", "None"]], [10, ["3", "'cocoa'", "'coffee'"]]],
    },
    apart: [{
      program: py`
def cheapest(menu):
    best = None
    for drink in menu:
        if best is None or menu[drink] < menu[best]:
            best = drink
    return best

print(cheapest({"coffee": 5, "chai": 3, "cocoa": 4}))`, line: 4,
      parts: [
        p("        ", "Inside the loop, inside the function.", "Two levels in."),
        p("if", "Only sometimes.", "The plan said “if it's cheaper”. The word was already there."),
        p("best is None or", "The first drink is always the best so far.", "It covers the moment before there's anything to compare with. Beginnings and endings are where plans have holes.", "", "On the first drink there was no best to look up. Python searched the menu for None."),
        p("menu[drink]", "This drink's price.", "The loop gives the name; the dictionary gives the price."),
        p("<", "Is it cheaper?", "One symbol holds the whole meaning of the function.", ">", "No error, and now it finds the most expensive. This is why you check with an example you worked out by hand."),
        p("menu[best]", "The best price so far.", "We keep the name, because the name gets you the price but not the other way round."),
        p(":", "Then do this.", "You've earned this one.", "", "And you know this one by heart."),
      ],
    }],
    build: {
      say: "Plan: start at nothing, add each price, hand back the total.",
      lines: ["def total_cost(prices):", "    total = 0", "    for p in prices:", "        total += p", "    return total", "print(total_cost([3, 5]))"],
      extra: { line: "        return total", why: "That's inside the loop, so it would leave after the first price." },
    },
    habit: { name: "Solve it by hand first", say: "Tiny example, by hand, slowly. Write the steps you took in plain words. Translate each one. Then test with the example you already know." },
  },
  // ---------- bridge to DSA: the Python that data structures and algorithms lean on ----------
  {
    id: "py-range", section: "Bridge to DSA", title: "Count the rounds",
    goal: "`range` hands out numbers. Use it when you need to know where things are, not just what they are.",
    feel: {
      guess: py`
for i in range(3):
    print(i)`,
      say: "You asked for three numbers.",
      q: "Which three?",
      options: ["1\n2\n3", "0\n1\n2", "0\n1\n2\n3"], answer: 1,
      after: "It starts at 0 and stops before 3. That's a perfect fit: a list of three things has slots 0, 1 and 2.",
    },
    run: {
      say: "To change a list as you go, you need positions. `i` is a slot number here, not a price.",
      code: py`
prices = [3, 5, 4]
for i in range(len(prices)):
    prices[i] = prices[i] + 1
print(prices)
for n in range(1, 4):
    print(n)`,
      ask: [[2, ["3", "5"]], [3, ["3", "1", "5"]], [4, ["[3, 5, 4]", "[4, 5, 4]"]], [5, ["0", "4", "3"]]],
    },
    apart: [{
      program: "prices = [3, 5]\nfor i in range(len(prices)):\n    print(i, prices[i])", line: 2,
      parts: [
        p("for i in", "For each position…", "Programmers use `i` for index, the slot number. It's one of the few good one-letter names."),
        p("range", "Turns a count into a row of numbers.", "A loop needs a row of things to walk along. One number isn't a row.", "", "You asked Python to walk along the number 2. There's nothing to walk along."),
        p("(", "How many?", "What goes in here decides how many rounds there are."),
        p("len", "Counts the items.", "Asking for the length means the loop still fits when the list grows.", "", "`range` wants a number and you handed it a whole list."),
        p("(prices)", "The list to measure.", "The inner brackets are worked out first: length, then range."),
        p(")", "That many rounds.", "Two items, two rounds: 0 and 1.", " + 1)", "One round too many. It worked for 0 and 1, then reached for a slot that isn't there."),
        p(":", "The round follows.", "The usual promise."),
      ],
    }, {
      program: "prices = [3, 5]\nfor i in range(len(prices)):\n    print(i, prices[i])", line: 3,
      parts: [
        p("    ", "Every round.", "Same as always.", "", "Nothing inside the loop."),
        p("print(", "Show two things.", "A comma puts a space between them."),
        p("i,", "Where we are.", "A plain `for price in prices` could never tell you this."),
        p("prices", "The whole list…", "…that we're about to reach into."),
        p("[i]", "…the item in this slot.", "Position in, item out. Most algorithms are built on this small move.", "[i + 1]", "Looking at the next slot is useful, but on the last round there is no next slot. Loops that look ahead must stop one early."),
        p(")", "Done.", "Next round."),
      ],
    }],
    build: {
      say: "Number the queue for real people, who count from 1.",
      lines: ["queue = [\"Asha\", \"Ben\"]", "for i in range(len(queue)):", "    print(i + 1, queue[i])"],
      extra: { line: "for i in range(queue):", why: "`range` needs a count. A list isn't a number, but its length is." },
    },
    habit: { name: "Item or position?", say: "Only need the things? Loop over the things. Need to know where they are, or change them? Loop over positions with `range(len(...))`." },
  },
  {
    id: "py-nested", section: "Bridge to DSA", title: "Loops inside loops",
    goal: "Put one loop inside another and the inner one runs all the way through for every single step of the outer one.",
    feel: {
      guess: py`
for size in ["small", "big"]:
    for drink in ["chai", "cocoa"]:
        print(size, drink)`,
      say: "Two sizes, two drinks.",
      q: "In what order do they come out?",
      options: ["small chai\nbig cocoa", "small chai\nsmall cocoa\nbig chai\nbig cocoa", "small chai\nbig chai\nsmall cocoa\nbig cocoa"], answer: 1,
      after: "Think of a clock. The minute hand goes all the way round before the hour hand moves one step.",
    },
    run: {
      say: "Two rows of three seats. Watch which tag moves quickly and which one waits.",
      code: py`
for row in range(2):
    for seat in range(3):
        print("row", row, "seat", seat)
    print("---")`,
      ask: [[2, ["1", "3", "2"]], [4, "next"]],
    },
    apart: [{
      program: "for row in range(2):\n    for seat in range(3):\n        print(row, seat)", line: 2,
      parts: [
        p("    ", "Inside the outer loop.", "So the whole inner loop is what gets repeated.", "", "The outer loop promised something inside and found nothing."),
        p("for", "Start going round again.", "A loop is allowed anywhere a line is allowed, including inside another loop."),
        p("seat", "The inner loop's own tag.", "Each loop needs its own, because both are in use at the same time.", "row", "The inner loop grabbed `row`, so nobody ever tied `seat`."),
        p("in range(3)", "Three rounds, every time we get here.", "It starts from 0 again for each new row.", "in range(row)", "No error, and a famous trick. Now the inner count depends on the outer tag. Bubble sort does this to do less work each round."),
        p(":", "The inner block.", "One more level in."),
      ],
    }, {
      program: "for row in range(2):\n    for seat in range(3):\n        print(row, seat)", line: 3,
      parts: [
        p("        ", "Eight spaces: inside both loops.", "The spaces alone decide how often this line runs: 2 × 3 = 6 times.", "    ", "One level out, so the inner loop had nothing left inside it. Where a line sits decides which loop owns it."),
        p("print(row, seat)", "Both tags, right now.", "At every moment, each loop has its own current value."),
      ],
    }],
    build: {
      say: "Everyone shakes hands with everyone else, once.",
      lines: ["people = [\"Asha\", \"Ben\", \"Cy\"]", "for i in range(len(people)):", "    for j in range(i + 1, len(people)):", "        print(people[i], people[j])"],
      extra: { line: "for j in range(len(people)):", why: "Starting at 0 makes people shake their own hand, and every pair meets twice. Start just after `i`." },
    },
    habit: { name: "Multiply the rounds", say: "10 outside and 10 inside is 100 rounds. 1,000 of each is a million. Feeling that number grow is where thinking about speed begins." },
  },
  {
    id: "py-slices", section: "Bridge to DSA", title: "Cut and swap",
    goal: "Take a piece of a list with two numbers, and swap two things in one line. Sorting and searching are made of these moves.",
    feel: {
      guess: py`
a = 1
b = 2
a = b
b = a
print(a, b)`,
      say: "Someone tried to swap two values.",
      q: "What gets printed?",
      options: ["2 1", "2 2", "1 2"], answer: 1,
      after: "By the last step `a` is already 2, and nothing is tied to 1 any more. Python has a one-line swap, `a, b = b, a`. It works out the whole right side before it moves any tag.",
    },
    run: {
      say: "A slice takes a start and a stop. Look at the slot numbers under the tray.",
      code: py`
queue = ["Asha", "Ben", "Cy", "Dee"]
front = queue[0:2]
rest = queue[2:]
queue[0], queue[3] = queue[3], queue[0]
print(queue)
print(front)`,
      ask: [[2, ["['Asha', 'Ben', 'Cy']", "['Ben', 'Cy']", "'Asha'"]], [3, ["['Dee']", "['Asha', 'Ben']", "'Cy'"]], [5, ["['Asha', 'Ben', 'Cy', 'Dee']", "['Dee', 'Ben', 'Cy', 'Dee']"]], [6, ["['Dee', 'Ben']", "['Asha', 'Ben', 'Cy']"]]],
    },
    apart: [{
      program: "cups = [4, 9, 2, 7]\nprint(cups[1:3])", line: 2,
      parts: [
        p("print(", "Show it.", "As ever."),
        p("cups", "The list to cut from.", "It isn't changed. A slice is a new list."),
        p("[", "Reach in.", "The same bracket as picking one item."),
        p("1", "Start here, and include it.", "Slot 1 is the 9.", "", "No start means from the very beginning. That's a shortcut you'll see everywhere."),
        p(":", "A piece, not just one item.", "The colon is the only thing that separates “item 1” from “from 1 up to…”.", ",", "Two numbers and no colon. Python thought you wanted a slot called “1 and 3”."),
        p("3", "Stop here, and leave it out.", "Then 3 − 1 is exactly how many you get, and `[:3]` and `[3:]` fit together with no overlap.", "", "No stop means right to the end."),
        p("])", "Cut finished.", "And print it."),
      ],
    }, {
      program: "a = 1\nb = 2\na, b = b, a\nprint(a, b)", line: 3,
      parts: [
        p("a, b", "Two tags to tie, in this order.", "Left tag gets the first value, right tag gets the second.", "a", "One tag for two values, so `a` got both of them, packed together. `b` never moved."),
        p("=", "Right side first. All of it.", "That's the secret: both values are safely in hand before either tag moves."),
        p("b", "The first value: 2.", "It goes to the first tag."),
        p(", a", "The second value: 1.", "It goes to the second tag.", "", "Two tags, one value. Python couldn't share it out."),
      ],
    }],
    build: {
      say: "Turn t-a-p into p-a-t.",
      lines: ["word = [\"t\", \"a\", \"p\"]", "word[0], word[2] = word[2], word[0]", "print(word)"],
      extra: { line: "word[0] = word[2]", why: "That writes over the first letter, and the t is gone for good." },
    },
    habit: { name: "Start is in, stop is out", say: "It's the same rule for every slice and every range. Stop minus start tells you how many. Check that and off-by-one bugs disappear." },
  },
  {
    id: "py-grids", section: "Bridge to DSA", title: "Rows and columns",
    goal: "A grid is a list whose items are lists. Say the row first, then the column, and you can reach any square.",
    feel: {
      guess: py`
grid = [[0] * 2] * 2
grid[0][0] = 9
print(grid)`,
      say: "A 2 by 2 grid of zeros. One square is changed to 9.",
      q: "What does the grid look like?",
      options: ["[[9, 0], [0, 0]]", "[[9, 0], [9, 0]]", "[[9, 9], [0, 0]]"], answer: 1,
      after: "Two tags, one list, back again. `* 2` didn't make a second row, it pointed at the same row twice. The fix is to build each row fresh, and you'll take that line apart in a moment.",
    },
    run: {
      say: "A little cinema: 1 is taken, 0 is free. Rows go down the side, columns along the bottom.",
      code: py`
seats = [[1, 0, 1], [0, 0, 1]]
print(seats[1])
print(seats[0][2])
seats[1][0] = 1
taken = 0
for row in seats:
    taken += sum(row)
print(taken)`,
      ask: [[2, ["[1, 0, 1]", "0"]], [3, ["0", "[0, 0, 1]", "An error"]], [6, ["1", "0", "[1, 0]"]], [8, ["3", "2", "6"]]],
    },
    apart: [{
      program: "seats = [[1, 0, 1], [0, 0, 1]]\nprint(seats[0][2])", line: 2,
      parts: [
        p("print(", "Show it.", "As ever."),
        p("seats", "The whole grid.", "One tag for all the rows."),
        p("[0]", "First pick a row.", "`seats[0]` is a complete list by itself. That's why another bracket can follow it.", "[2]", "There are only rows 0 and 1. You asked for a column where the row belongs, the classic grid mistake."),
        p("[2]", "Then pick a slot in that row.", "Two small steps rather than one big one.", "", "You stopped after the first step, so you got the whole row."),
        p(")", "Done.", "One square."),
      ],
    }, {
      program: "grid = [[0] * 2 for _ in range(2)]\ngrid[0][0] = 9\nprint(grid)", line: 1,
      parts: [
        p("grid =", "The tag for the finished grid.", "Right side first, as always."),
        p("[", "Build a list.", "This is a loop squeezed into the brackets. It's called a list comprehension."),
        p("[0] * 2", "What to make each round: a fresh row.", "It runs again every round, so every row is a new list. That's the whole fix."),
        p("for _ in range(2)", "How many rounds.", "`_` is the name people use for a tag they don't need.", "", "No loop, so only one row was made."),
        p("]", "End of the list.", "Read the line as: a list of new rows, two times.", "", "Never closed."),
      ],
    }],
    build: {
      say: "Visit every square, and say where it is.",
      lines: ["grid = [[1, 2], [3, 4]]", "for r in range(len(grid)):", "    for c in range(len(grid[r])):", "        print(r, c, grid[r][c])"],
      extra: { line: "print(r, c, grid[c][r])", why: "Column before row reads the grid on its side. Row first, always." },
    },
    habit: { name: "Row first, then column", say: "Down, then across. Say it aloud while you type `grid[r][c]`. Mazes, maps, images and spreadsheets all work this way." },
  },
  {
    id: "py-import", section: "Bridge to DSA", title: "Borrow a toolbox",
    goal: "Python ships with hundreds of tested tools, packed away in boxes. `import` puts one on your bench.",
    feel: {
      guess: `print(sqrt(16))`,
      say: "Python can work out square roots. Can it do this one?",
      q: "What happens?",
      options: ["4.0", "NameError: name 'sqrt' is not defined", "4"], answer: 1,
      after: "The tool exists, but it's still in its box. If Python unpacked everything each time, every program would start slowly and names would clash. So you ask: `from math import sqrt`.",
    },
    run: {
      say: "Two toolboxes you'll use all through DSA: a fast queue, and a heap that always knows the smallest.",
      code: py`
from collections import deque
import heapq

line = deque(["Asha", "Ben"])
line.append("Cy")
first = line.popleft()
print(first, len(line))

sizes = [5, 2, 8]
heapq.heapify(sizes)
small = heapq.heappop(sizes)
print(small)`,
      ask: [[6, ["'Cy'", "'Ben'"]], [7, ["Asha 3", "Cy 2"]], [11, ["5", "8", "[2, 5, 8]"]]],
    },
    apart: [{
      program: "from collections import deque\nline = deque([1, 2])\nprint(line.popleft())", line: 1,
      parts: [
        p("from", "Open this box…", "Use this form when you want one tool, by its short name."),
        p("collections", "The name of the box.", "Boxes are called modules. Someone had to name them, and you have to match it exactly.", "collection", "There's no box with that name. Python looked everywhere it knows."),
        p("import", "…and take out…", "Imports go at the top of the file, so a reader sees at once what you're using."),
        p("deque", "…this tool.", "It's said “deck”. A queue that's quick at both ends.", "dequeue", "Right box, wrong tool. Everybody misspells this one."),
      ],
    }, {
      program: "import heapq\nsizes = [5, 2, 8]\nheapq.heapify(sizes)\nprint(sizes[0])", line: 3,
      parts: [
        p("heapq.", "From the heapq box…", "`import heapq` puts the whole box on the bench, so you say which box each tool comes from.", "", "The tool is still in the box. Without `heapq.` Python doesn't know where to look."),
        p("heapify", "…this tool: rearrange the list so the smallest comes first.", "You'll build one of these yourself in the heap lesson."),
        p("(sizes)", "On this list.", "It changes the list itself and hands back None.", "", "You pointed at the tool and never used it, so the list stayed as it was."),
      ],
    }],
    build: {
      say: "Cy joins the back of the queue. Serve whoever is at the front.",
      lines: ["from collections import deque", "line = deque([\"Asha\", \"Ben\"])", "line.append(\"Cy\")", "print(line.popleft())"],
      extra: { line: "print(line.pop(0))", why: "That's how you'd ask a list. A deque has its own tool for the front: `popleft`." },
    },
    habit: { name: "Look for the tool first", say: "Common problems already have tested answers. In DSA you'll learn how those tools work inside. At work, you'll reach for the box." },
  },
];
export const COURSE = [...LESSONS, ...OBJECTS];
