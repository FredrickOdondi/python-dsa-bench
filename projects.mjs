// Whole programs the learner writes themselves (three here, three built from objects in projects-objects.mjs), one small version at a time. The code carries over from version to version.
//   ask     the request, the way a person would say it
//   move    the programmer's habit this version practises
//   cases   the checklist: what a person types and what the program should say (see check_project in tracer.py)
//   needs   rules about how the program is written
//   tool    something new, shown at work
//   nudge   a question that points the way;  shape  the plan with gaps;  ref  one way to write it
//   alts    other right answers, and bad: wrong ones with the words the learner should get back. Only the build uses these.
import { OBJECT_PROJECTS } from "./projects-objects.mjs";
const py = (s) => String.raw(s).replace(/^\n/, "").replace(/\s+$/, "");

const INPUT = {
  name: "input", say: "`input` prints a question, then waits. What the person types comes back as text, so tie a name to it.",
  code: `name = input("Your name? ")\nprint("Hello", name)`, type: ["Asha"],
};
const NUMBER = {
  name: "int(input( ))", say: "`input` always hands back text, even for “7”. Wrap it in `int` when you need a number to compare or add.",
  code: `age = int(input("How old are you? "))\nprint(age + 1)`, type: ["7"],
};

const till = {
  id: "till", title: "The kiosk till", file: "till.py", line: "A till that takes orders, adds them up, gives change and prints a receipt.",
  intro: "Asha's kiosk needs a till. You'll write it from an empty page.",
  machine: "Every number on the till comes from what your program prints. The drawer opens once the customer has paid.",
  steps: [
    {
      title: "Hear the order", plan: { kind: "full", steps: ["Ask what they'd like, and keep the answer", "Say it back"] }, uses: ["py-names"], tool: INPUT,
      ask: "Asha's hands are full. Ask the customer what they'd like, then say it back so nobody gets it wrong.",
      move: ["Start with something tiny that works", "Two lines that run beat two hundred that don't. Everything else gets added to this."],
      cases: [{ name: "Order “chai”, and it says chai back", type: ["chai"], say: [[1, "chai"]] }, { name: "Order “samosa”, and it says samosa", type: ["samosa"], say: [[1, "samosa"]] }],
      nudge: "What does the program have to remember between asking and answering?",
      shape: `____ = input("What would you like? ")\nprint("One", ____)`,
      ref: py`
item = input("What would you like? ")
print("One", item)`,
      alts: [`x = input()\nprint(x.upper())`, `print("Hi! Order?")\norder = input("> ")\nprint(f"You said {order}.")`],
      bad: [[`item = "chai"\nprint("One", item)`, "without asking"], [`input("What would you like? ")\nprint("One item")`, "should say “chai”"], [`item = input("What? ")\nprint("One", itm)`, "NameError"]],
    },
    {
      title: "Know the prices", plan: { kind: "full", steps: ["Keep the three prices where you can look them up by name", "Ask what they'd like", "Say the item and its price"] }, uses: ["py-dicts"],
      ask: "A chai is 3, a samosa is 2 and a mandazi is 1. Say the price of what they order.",
      move: ["Choose where things live first", "Decide how to keep the facts, and the code that uses them gets short."],
      cases: [{ name: "“chai” costs 3", type: ["chai"], say: [[1, "3"]] }, { name: "“samosa” costs 2", type: ["samosa"], say: [[1, "2"]] }, { name: "“mandazi” costs 1", type: ["mandazi"], say: [[1, "1"]] }],
      nudge: "You have a name and want its price. Which shape lets you look things up by name?",
      shape: `menu = {"chai": 3, ____}\n\nitem = input("What would you like? ")\nprint(item, "costs", menu[____])`,
      ref: py`
menu = {"chai": 3, "samosa": 2, "mandazi": 1}

item = input("What would you like? ")
print(item, "costs", menu[item])`,
      alts: [`item = input("? ")\nif item == "chai":\n    print(3)\nelif item == "samosa":\n    print(2)\nelse:\n    print(1)`],
      bad: [[`menu = {"chai": 3, "samosa": 2, "mandazi": 1}\nitem = input("? ")\nprint(menu)`, null], [`menu = {"chai": 3, "samosa": 3, "mandazi": 1}\nitem = input("? ")\nprint(menu[item])`, "should say “2”"], [`menu = {"chai": 3, "samosa": 2, "mandazi": 1}\nitem = input("? ")\nprint(menu["item"])`, "KeyError"]],
    },
    {
      title: "Say sorry", plan: { kind: "full", steps: ["Ask what they'd like", "Check: is it on the menu?", "If it is, say its price", "If it isn't, say sorry"] }, uses: ["py-decide"],
      ask: "Someone asked for pizza and the till crashed. If it isn't on the menu, say sorry. Don't fall over.",
      move: ["Ask what could go wrong", "People type things you didn't plan for. A good program has an answer for them too."],
      cases: [{ name: "“pizza” gets a sorry, not a crash", type: ["pizza"], say: [[1, "sorry"]] }, { name: "“chai” still costs 3, with no sorry", type: ["chai"], say: [[1, "3"]], not: [[1, "sorry"]] }],
      nudge: "Before you look up the price, what yes/no question should you ask about the menu?",
      shape: `if item in ____:\n    print(item, "costs", menu[item])\nelse:\n    print("Sorry, no", ____, "today")`,
      ref: py`
menu = {"chai": 3, "samosa": 2, "mandazi": 1}

item = input("What would you like? ")
if item in menu:
    print(item, "costs", menu[item])
else:
    print("Sorry, no", item, "today")`,
      alts: [`menu = {"chai": 3, "samosa": 2, "mandazi": 1}\nitem = input("? ")\ntry:\n    print(menu[item])\nexcept KeyError:\n    print("So sorry")`, `menu = {"chai": 3, "samosa": 2, "mandazi": 1}\nitem = input("? ")\nprice = menu.get(item)\nif price is None:\n    print("SORRY!")\nelse:\n    print(price)`],
      bad: [[`menu = {"chai": 3, "samosa": 2, "mandazi": 1}\nitem = input("? ")\nprint("Sorry", item)`, "should say “3”"], [`menu = {"chai": 3, "samosa": 2, "mandazi": 1}\nitem = input("? ")\nif item in menu\n    print(3)`, "SyntaxError"]],
    },
    {
      title: "Serve the whole order", plan: { kind: "part", steps: ["Ask what they'd like", "Keep going until they type “done”", "Each time round: say the price, or say sorry", "Then, before going round again: …"] }, uses: ["py-while"],
      ask: "Nobody buys just one thing. Keep asking until the customer types “done”.",
      move: ["What repeats, and what stops it?", "Answer both before you write a loop. The second answer is the one people forget."],
      cases: [{ name: "chai, then samosa, then done", type: ["chai", "samosa", "done"], say: [[1, "3"], [2, "2"]], not: [[3, "sorry"]] }, { name: "“pizza” doesn't end the order", type: ["pizza", "mandazi", "done"], say: [[1, "sorry"], [2, "1"]] }, { name: "“done” straight away is fine", type: ["done"], not: [[1, "sorry"]] }],
      nudge: "You don't know how many things they'll buy. Which loop is for that? And where does the next question go?",
      shape: `item = input("What would you like? ")\nwhile item != ____:\n    # your if / else goes in here\n    item = input("Anything else? ")`,
      ref: py`
menu = {"chai": 3, "samosa": 2, "mandazi": 1}

item = input("What would you like? ")
while item != "done":
    if item in menu:
        print(item, "costs", menu[item])
    else:
        print("Sorry, no", item, "today")
    item = input("Anything else? ")`,
      alts: [`menu = {"chai": 3, "samosa": 2, "mandazi": 1}\nwhile True:\n    item = input("Next? ")\n    if item == "done":\n        break\n    if item in menu:\n        print(menu[item])\n    else:\n        print("Sorry")`],
      bad: [[`menu = {"chai": 3, "samosa": 2, "mandazi": 1}\nitem = input("? ")\nwhile item != "done":\n    if item in menu:\n        print(menu[item])\n    else:\n        print("Sorry")`, "never stops"], [`menu = {"chai": 3, "samosa": 2, "mandazi": 1}\nwhile True:\n    item = input("? ")\n    if item in menu:\n        print(menu[item])\n    else:\n        print("Sorry")`, "shouldn't say “sorry”"]],
    },
    {
      title: "Add it up", plan: { kind: "part", steps: ["Before the loop: start the total at 0", "Each time round: …", "After the loop: …"] }, uses: ["py-build"],
      ask: "When they say “done”, tell them the total.",
      move: ["Start, update, finish", "Tie the total to 0 before the loop, change it inside, use it after."],
      cases: [{ name: "chai and samosa come to 5", type: ["chai", "samosa", "done"], say: [[3, "5"]] }, { name: "Two chais come to 6", type: ["chai", "chai", "done"], say: [[3, "6"]] }, { name: "“pizza” adds nothing", type: ["pizza", "mandazi", "done"], say: [[3, "1"]] }, { name: "Buying nothing comes to 0", type: ["done"], say: [[1, "0"]] }],
      nudge: "Three places need a line: before the loop, inside the `if`, and after the loop. What does each one do to the total?",
      shape: `total = ____\n# ... the loop, and inside the if:\n        total = total + ____\n# ... after the loop:\nprint("Total:", total)`,
      ref: py`
menu = {"chai": 3, "samosa": 2, "mandazi": 1}

total = 0
item = input("What would you like? ")
while item != "done":
    if item in menu:
        print(item, "costs", menu[item])
        total = total + menu[item]
    else:
        print("Sorry, no", item, "today")
    item = input("Anything else? ")

print("Total:", total)`,
      alts: [`menu = {"chai": 3, "samosa": 2, "mandazi": 1}\nbought = []\nwhile True:\n    item = input("Next? ")\n    if item == "done":\n        break\n    if item in menu:\n        bought.append(menu[item])\n        print(menu[item])\n    else:\n        print("Sorry")\nprint("That's", sum(bought), "please")`],
      bad: [[`menu = {"chai": 3, "samosa": 2, "mandazi": 1}\nitem = input("? ")\nwhile item != "done":\n    total = 0\n    if item in menu:\n        total = total + menu[item]\n    item = input("? ")\nprint(total)`, "should say “5”"]],
    },
    {
      title: "Give change", plan: { kind: "own", steps: ["What do I still need to ask? …", "What kind of thing will the answer be? …", "What do I work out, and what do I say? …"] }, uses: ["py-kinds"], tool: NUMBER,
      ask: "After the total, ask how much money they're giving you. Then say how much change they get.",
      move: ["Know what kind of thing you have", "“20” from a keyboard is text. You can't take a total away from text."],
      cases: [{ name: "Total 5, they give 20, change is 15", type: ["chai", "samosa", "done", "20"], say: [[3, "5"], [4, "15"]] }, { name: "Total 3, they give 5, change is 2", type: ["chai", "done", "5"], say: [[2, "3"], [3, "2"]] }, { name: "The exact money gives change of 0", type: ["samosa", "done", "2"], say: [[3, "0"]] }],
      nudge: "What two numbers do you need to work out the change, and are both of them really numbers?",
      shape: `paid = int(input("How much are you giving me? "))\nprint("Change:", ____ - ____)`,
      ref: py`
menu = {"chai": 3, "samosa": 2, "mandazi": 1}

total = 0
item = input("What would you like? ")
while item != "done":
    if item in menu:
        print(item, "costs", menu[item])
        total = total + menu[item]
    else:
        print("Sorry, no", item, "today")
    item = input("Anything else? ")

print("Total:", total)
paid = int(input("How much are you giving me? "))
print("Change:", paid - total)`,
      alts: [`menu = {"chai": 3, "samosa": 2, "mandazi": 1}\ntotal = 0\nwhile (item := input("? ")) != "done":\n    if item in menu:\n        total += menu[item]\n        print(menu[item])\n    else:\n        print("Sorry")\nmoney = float(input(f"That's {total}. Money? "))\nprint(money - total)`],
      bad: [[`menu = {"chai": 3, "samosa": 2, "mandazi": 1}\ntotal = 0\nitem = input("? ")\nwhile item != "done":\n    total = total + menu[item]\n    print(menu[item])\n    item = input("? ")\nprint(total)\npaid = input("Money? ")\nprint(paid - total)`, "TypeError"], [`menu = {"chai": 3, "samosa": 2, "mandazi": 1}\ntotal = 0\nitem = input("? ")\nwhile item != "done":\n    total = total + menu[item]\n    print(menu[item])\n    item = input("? ")\nprint(total)\npaid = int(input("Money? "))\nprint(total - paid)`, "should say “15”"]],
    },
    {
      title: "Print the receipt", plan: { kind: "own", steps: ["What do I need to remember that I'm forgetting now? …", "Where in the loop do I remember it? …", "What happens after they pay? …"] }, uses: ["py-lists", "py-loops"],
      ask: "Customers want a receipt. After they pay, print every item they bought with its price, one per line. Then the total.",
      move: ["Remember it now, use it later", "The program forgets each item as soon as the next one is typed. If you'll need it later, keep it in a list."],
      cases: [{ name: "chai, samosa, chai: three lines, in order, then 8", type: ["chai", "samosa", "chai", "done", "10"], lines: [["chai", "3"], ["samosa", "2"], ["chai", "3"], ["8"]], say: [[5, "2"]] }, { name: "“pizza” isn't on the receipt", type: ["mandazi", "pizza", "done", "5"], lines: [["mandazi", "1"]], not: [[4, "pizza"]] }],
      nudge: "By the time they pay, which name still knows the first thing they ordered? If none does, what could collect them as you go?",
      shape: `order = []\n# ... when something is on the menu:\n        order.____(item)\n# ... after they pay:\nfor ____ in order:\n    print(____, menu[____])\nprint("Total", total)`,
      ref: py`
menu = {"chai": 3, "samosa": 2, "mandazi": 1}

order = []
total = 0
item = input("What would you like? ")
while item != "done":
    if item in menu:
        print(item, "costs", menu[item])
        total = total + menu[item]
        order.append(item)
    else:
        print("Sorry, no", item, "today")
    item = input("Anything else? ")

print("Total:", total)
paid = int(input("How much are you giving me? "))
print("Change:", paid - total)

print("--- Receipt ---")
for item in order:
    print(item, menu[item])
print("Total", total)`,
      alts: [`menu = {"chai": 3, "samosa": 2, "mandazi": 1}\nreceipt = ""\ntotal = 0\nwhile True:\n    item = input("? ")\n    if item == "done":\n        break\n    if item in menu:\n        total += menu[item]\n        receipt += f"{menu[item]}  {item}\\n"\n        print(menu[item])\n    else:\n        print("Sorry")\nprint(total)\npaid = int(input("Money? "))\nprint(receipt + "TOTAL " + str(total))\nprint("Change", paid - total)`],
      bad: [[`menu = {"chai": 3, "samosa": 2, "mandazi": 1}\norder = []\ntotal = 0\nitem = input("? ")\nwhile item != "done":\n    if item in menu:\n        total = total + menu[item]\n        order.append(item)\n    item = input("? ")\nprint(total)\npaid = int(input("Money? "))\nprint("Change", paid - total)\nprint(order)\nprint(total)`, "receipt needs a line"]],
    },
  ],
  own: ["If they don't give enough money, ask again.", "Ask how many they want, and multiply.", "Happy hour: take one off every chai.", "On the receipt, count the same things together: “chai x 2”.", "Put your own favourite food on the menu."],
};

const guess = {
  id: "guess", title: "The guessing game", file: "guess.py", line: "The program hides a number and you hunt for it. Then you swap seats, and it hunts for yours.",
  intro: "The program thinks of a number from 1 to 20. The player hunts for it.",
  machine: "The pointer stops at every guess. Blocks drop when your program's own clues rule them out, so a wrong clue shows at once.",
  steps: [
    {
      title: "One guess", uses: ["py-decide", "py-kinds"], tool: NUMBER,
      ask: "Let the secret be 7 for now. Ask for one guess. Say “Got it” if it's right and “No” if it isn't.",
      move: ["Fake the hard part first", "A real game picks a random secret. While you're building, a secret you know is much easier to test."],
      cases: [{ name: "Guess 7, and it says “Got it”", type: ["7"], say: [[1, "got it"]] }, { name: "Guess 4, and it says “No”", type: ["4"], say: [[1, "no"]], not: [[1, "got it"]] }],
      nudge: "A program chooses with a yes/no question. What's the question here?",
      shape: `secret = 7\n\nguess = int(input("Guess a number from 1 to 20: "))\nif ____ == ____:\n    print("Got it")\nelse:\n    print("No")`,
      ref: py`
secret = 7

guess = int(input("Guess a number from 1 to 20: "))
if guess == secret:
    print("Got it")
else:
    print("No")`,
      alts: [`g = input("? ")\nif g == "7":\n    print("GOT IT!!")\nelse:\n    print("Nope")`],
      bad: [[`secret = 7\nguess = input("? ")\nif guess == secret:\n    print("Got it")\nelse:\n    print("No")`, "should say “got it”"], [`secret = 7\nguess = int(input("? "))\nif guess = secret:\n    print("Got it")`, "SyntaxError"]],
    },
    {
      title: "Give a clue", uses: ["py-decide"],
      ask: "“No” doesn't help anybody. Say “Too low” or “Too high” instead.",
      move: ["List every case before you write one", "Smaller, bigger, or equal. Three cases, so three branches."],
      cases: [{ name: "3 is “Too low”", type: ["3"], say: [[1, "too low"]], not: [[1, "too high"], [1, "got it"]] }, { name: "15 is “Too high”", type: ["15"], say: [[1, "too high"]], not: [[1, "too low"], [1, "got it"]] }, { name: "7 is still “Got it”", type: ["7"], say: [[1, "got it"]], not: [[1, "too low"], [1, "too high"]] }],
      nudge: "`if` handles one case and `else` handles the rest. What goes between them for a third case?",
      shape: `if guess < secret:\n    print(____)\nelif guess > secret:\n    print(____)\nelse:\n    print("Got it")`,
      ref: py`
secret = 7

guess = int(input("Guess a number from 1 to 20: "))
if guess < secret:
    print("Too low")
elif guess > secret:
    print("Too high")
else:
    print("Got it")`,
      alts: [`n = int(input("? "))\nif n == 7:\n    print("Got it!")\nif n > 7:\n    print("too high")\nif n < 7:\n    print("too low")`],
      bad: [[`secret = 7\nguess = int(input("? "))\nif guess > secret:\n    print("Too low")\nelif guess < secret:\n    print("Too high")\nelse:\n    print("Got it")`, "should say “too low”"]],
    },
    {
      title: "Keep going", uses: ["py-while"],
      ask: "One guess isn't a game. Keep asking until they get it.",
      move: ["What repeats, and what stops it?", "Asking and giving a clue repeat. A right guess stops it."],
      cases: [{ name: "After “Too low” it asks again", type: ["3"], say: [[1, "too low"]], asks: true }, { name: "3, then 15, then 7: low, high, got it", type: ["3", "15", "7"], say: [[1, "too low"], [2, "too high"], [3, "got it"]] }, { name: "7 first time: it stops at once", type: ["7"], say: [[1, "got it"]] }],
      nudge: "Finish this sentence: “while the guess is not the secret…”. Then ask yourself where the next guess gets typed.",
      shape: `guess = int(input("Guess a number from 1 to 20: "))\nwhile guess != ____:\n    # give a clue\n    guess = int(input("Guess again: "))\nprint("Got it")`,
      ref: py`
secret = 7

guess = int(input("Guess a number from 1 to 20: "))
while guess != secret:
    if guess < secret:
        print("Too low")
    else:
        print("Too high")
    guess = int(input("Guess again: "))
print("Got it")`,
      alts: [`secret = 7\nwhile True:\n    guess = int(input("? "))\n    if guess == secret:\n        print("Got it")\n        break\n    elif guess < secret:\n        print("Too low")\n    else:\n        print("Too high")`],
      bad: [[`secret = 7\nguess = int(input("? "))\nwhile guess != secret:\n    if guess < secret:\n        print("Too low")\n    else:\n        print("Too high")\nprint("Got it")`, "never stops"], [`secret = 7\nwhile True:\n    guess = int(input("? "))\n    if guess == secret:\n        print("Got it")\n    elif guess < secret:\n        print("Too low")\n    else:\n        print("Too high")`, "asked for something more"]],
    },
    {
      title: "Count the tries", uses: ["py-build"],
      ask: "Players want to beat their friends. At the end, say how many tries it took.",
      move: ["Start, update, finish", "A count is the smallest version of it: start at a number, add 1 each time."],
      cases: [{ name: "3, 15, 7 is 3 tries", type: ["3", "15", "7"], say: [[3, "got it"], [3, "3"]] }, { name: "7 first time is 1 try", type: ["7"], say: [[1, "1"]] }, { name: "1, 2, 20, 9, 7 is 5 tries", type: ["1", "2", "20", "9", "7"], say: [[5, "5"]] }],
      nudge: "The first guess happens before the loop. So what should the count be when the loop starts?",
      shape: `tries = ____\n# ... inside the loop, after each new guess:\n    tries = tries + 1\n# ... at the end:\nprint("Got it in", tries, "tries")`,
      ref: py`
secret = 7
tries = 1

guess = int(input("Guess a number from 1 to 20: "))
while guess != secret:
    if guess < secret:
        print("Too low")
    else:
        print("Too high")
    guess = int(input("Guess again: "))
    tries = tries + 1
print("Got it in", tries, "tries")`,
      alts: [`secret = 7\ngot = []\nwhile secret not in got:\n    guess = int(input("? "))\n    got.append(guess)\n    if guess < secret:\n        print("Too low")\n    elif guess > secret:\n        print("Too high")\nprint(f"Got it! Tries: {len(got)}")`],
      bad: [[`secret = 7\ntries = 0\nguess = int(input("? "))\nwhile guess != secret:\n    if guess < secret:\n        print("Too low")\n    else:\n        print("Too high")\n    guess = int(input("? "))\n    tries = tries + 1\nprint("Got it in", tries)`, "should say “3”"]],
    },
    {
      title: "Hide the number", uses: ["py-import"],
      tool: { name: "random.randint", say: "The `random` box has a tool that picks a whole number for you. Both ends can come up.", code: `import random\n\ndice = random.randint(1, 6)\nprint("You rolled", dice)`, type: [] },
      ask: "Everyone knows it's 7 by now. Pick a new secret from 1 to 20 every game.",
      move: ["Look for the tool first", "Now the fake part can go. One line changes and the rest of the game doesn't notice."],
      cases: [{ name: "Someone who counts up from 1 always gets there", player: "count", seeds: [1, 2, 3, 4, 5, 6] }, { name: "The secret changes from game to game", player: "count", seeds: [1, 2, 3, 4, 5, 6, 7, 8], vary: true }],
      nudge: "Only one line of your game knows the secret. Which one?",
      shape: `import ____\n\nsecret = random.randint(____, ____)`,
      ref: py`
import random

secret = random.randint(1, 20)
tries = 1

guess = int(input("Guess a number from 1 to 20: "))
while guess != secret:
    if guess < secret:
        print("Too low")
    else:
        print("Too high")
    guess = int(input("Guess again: "))
    tries = tries + 1
print("Got it in", tries, "tries")`,
      alts: [`from random import choice\nsecret = choice(range(1, 21))\ntries = 0\nwhile True:\n    guess = int(input("? "))\n    tries += 1\n    if guess == secret:\n        print("Got it", tries)\n        break\n    print("Too low" if guess < secret else "Too high")`],
      bad: [[`import random\nsecret = random.randint(1, 100)\ntries = 1\nguess = int(input("? "))\nwhile guess != secret:\n    if guess < secret:\n        print("Too low")\n    else:\n        print("Too high")\n    guess = int(input("? "))\n    tries = tries + 1\nprint("Got it in", tries)`, "every number from 1 to 20"], [`secret = random.randint(1, 20)\nguess = int(input("? "))`, "NameError"]],
    },
    {
      title: "Survive silly answers", uses: ["py-errors"],
      tool: { name: ".isdigit( )", say: "Text can tell you if it's all digits. Ask first, and turn it into a number only when the answer is True.", code: `print("12".isdigit())\nprint("five".isdigit())`, type: [] },
      ask: "Someone typed “five” and the game crashed. Tell them to type a number, and don't count it as a try.",
      move: ["Check it before you trust it", "Anything a person types can be wrong. Look at it first, then use it."],
      cases: [{ name: "“five” gets “Type a number”, not a crash", player: "count", first: ["five"], firstSays: "number", seeds: [1, 2, 3] }, { name: "Two silly answers aren't counted as tries", player: "count", first: ["", "seven"], firstSays: "number", seeds: [4, 5] }],
      nudge: "Keep what they typed as text first. What can you ask that text before you call `int` on it?",
      shape: `text = input("Guess a number from 1 to 20: ")\nif text.____():\n    guess = int(text)\n    # count it and give a clue\nelse:\n    print("Type a number, like 12")`,
      ref: py`
import random

secret = random.randint(1, 20)
tries = 0

guess = 0
while guess != secret:
    text = input("Guess a number from 1 to 20: ")
    if text.isdigit():
        guess = int(text)
        tries = tries + 1
        if guess < secret:
            print("Too low")
        elif guess > secret:
            print("Too high")
    else:
        print("Type a number, like 12")
print("Got it in", tries, "tries")`,
      alts: [`import random\nsecret = random.randint(1, 20)\ntries = 0\nwhile True:\n    try:\n        guess = int(input("? "))\n    except:\n        print("That's not a number")\n        continue\n    tries += 1\n    if guess == secret:\n        print("Got it", tries)\n        break\n    print("Too low" if guess < secret else "Too high")`],
      bad: [[`import random\nsecret = random.randint(1, 20)\ntries = 0\nguess = 0\nwhile guess != secret:\n    text = input("? ")\n    tries = tries + 1\n    if text.isdigit():\n        guess = int(text)\n        if guess < secret:\n            print("Too low")\n        elif guess > secret:\n            print("Too high")\n    else:\n        print("Type a number")\nprint("Got it in", tries)`, "but it said"]],
    },
    {
      title: "Swap seats", uses: ["py-while", "py-range"], fresh: true,
      ask: "Now you think of a number and the program does the guessing. You answer “low” if its guess is too low, “high” if it's too high, and “yes” when it's right. It should say how many guesses it took.",
      move: ["Throw away half, every time", "Always guess the middle. Whatever the answer is, half the numbers are gone."],
      cases: [{ name: "It finds any number from 1 to 20", player: "think", secrets: Array.from({ length: 20 }, (_, k) => k + 1) }, { name: "It never needs more than 5 guesses", player: "think", secrets: Array.from({ length: 20 }, (_, k) => k + 1), most: 5 }, { name: "It says how many guesses it took", player: "think", secrets: [10, 1, 20, 13], tells: true }],
      nudge: "Keep two names, `low` and `high`: the smallest and largest it could still be. If 10 is too low, what's the new `low`?",
      shape: `low = 1\nhigh = 20\nguess = (low + high) // 2\nanswer = input(f"Is it {guess}? ")\nwhile answer != "yes":\n    if answer == "low":\n        low = ____\n    else:\n        high = ____\n    guess = (low + high) // 2\n    answer = input(f"Is it {guess}? ")`,
      ref: py`
low = 1
high = 20
tries = 1

guess = (low + high) // 2
answer = input(f"Is it {guess}? ")
while answer != "yes":
    if answer == "low":
        low = guess + 1
    else:
        high = guess - 1
    guess = (low + high) // 2
    tries = tries + 1
    answer = input(f"Is it {guess}? ")
print("Got it in", tries, "guesses")`,
      alts: [`left = list(range(1, 21))\nn = 0\nwhile True:\n    n += 1\n    mid = left[len(left) // 2]\n    print("I think it's", mid)\n    a = input("low, high or yes? ")\n    if a == "yes":\n        break\n    left = [x for x in left if (x > mid if a == "low" else x < mid)]\nprint(n)`],
      bad: [[`guess = 1\ntries = 1\nanswer = input(f"Is it {guess}? ")\nwhile answer != "yes":\n    guess = guess + 1\n    tries = tries + 1\n    answer = input(f"Is it {guess}? ")\nprint(tries)`, "Asking for the middle"], [`low = 1\nhigh = 20\nguess = 10\nanswer = input(f"Is it {guess}? ")\nwhile answer != "yes":\n    if answer == "low":\n        high = guess - 1\n    else:\n        low = guess + 1\n    guess = (low + high) // 2\n    answer = input(f"Is it {guess}? ")\nprint("Got it")`, "hadn't found it"]],
      after: "You just wrote binary search, one of the most famous algorithms there is. It's waiting for you in the DSA lessons.", link: "binary-search",
    },
  ],
  own: ["Let the player choose how high the numbers go.", "Give up after 6 tries, and show the secret.", "Say “Very close” when they're only 1 away.", "Ask “Play again?” and keep the best score.", "Make the numbers go up to 1,000. How many guesses does the program need now?"],
};

const Q = py`
quiz = {
    "Which word starts a function?": "def",
    "Which word goes round a list?": "for",
    "What number is the first slot in a list?": "0",
}`;
const KNOWS = { "function": "def", "round": "for", "slot": "0" };
const quiz = {
  id: "quiz", title: "The quiz", file: "quiz.py", line: "A quiz that forgives messy typing, keeps score and brings back the questions you missed.",
  intro: "A quiz show about Python, with you writing the host.",
  machine: "Every question your program asks gets a card. Its lamp turns green when your program says “Right” and red when it says “Wrong”.",
  steps: [
    {
      title: "Ask one question", uses: ["py-decide"], tool: INPUT,
      ask: "Ask “Which word starts a function?”. Say “Right” if they type def, and “Wrong” if they don't.",
      move: ["Start with something tiny that works", "One question is already a quiz. Get it right before you make ten."],
      cases: [{ name: "“def” is “Right”", type: ["def"], say: [[1, "right"]], not: [[1, "wrong"]] }, { name: "“class” is “Wrong”", type: ["class"], say: [[1, "wrong"]], not: [[1, "right"]] }],
      nudge: "What do you compare, and what are the only two things that can happen?",
      shape: `reply = input("Which word starts a function? ")\nif reply == ____:\n    print("Right")\nelse:\n    print("Wrong")`,
      ref: py`
reply = input("Which word starts a function? ")
if reply == "def":
    print("Right")
else:
    print("Wrong, it's def")`,
      alts: [`print("Which word starts a function?")\nprint("Right!" if input() == "def" else "Wrong!")`],
      bad: [[`reply = input("Which word starts a function? ")\nif reply == def:\n    print("Right")\nelse:\n    print("Wrong")`, "SyntaxError"], [`reply = input("Which word starts a function? ")\nif reply == "def":\n    print("Right")\nprint("Wrong")`, "shouldn't say “wrong”"]],
    },
    {
      title: "Forgive messy typing", uses: ["py-kinds"],
      tool: { name: ".strip( ) and .lower( )", say: "`strip` cuts the spaces off both ends and `lower` makes every letter small. Each hands back new text, so you can put one after the other.", code: `text = "  Chai "\nprint(text.strip().lower())`, type: [] },
      ask: "A player typed “DEF ” and was told it was wrong. That isn't fair. Capitals and extra spaces shouldn't matter.",
      move: ["Tidy it once, as it comes in", "Clean the reply where you catch it. Then no other line has to worry about it."],
      cases: [{ name: "“DEF” is right", type: ["DEF"], say: [[1, "right"]] }, { name: "“  def ” with spaces is right", type: ["  def "], say: [[1, "right"]] }, { name: "“class” is still wrong", type: ["class"], say: [[1, "wrong"]], not: [[1, "right"]] }],
      nudge: "You could list every way to type it. Or you could change what they typed so there's only one way left.",
      shape: `reply = input("Which word starts a function? ")\nreply = reply.strip().____()`,
      ref: py`
reply = input("Which word starts a function? ").strip().lower()
if reply == "def":
    print("Right")
else:
    print("Wrong, it's def")`,
      alts: [`reply = input("Which word starts a function? ")\nif "def" == reply.upper().lower().replace(" ", ""):\n    print("Right")\nelse:\n    print("Wrong")`],
      bad: [[`reply = input("Which word starts a function? ")\nreply.strip().lower()\nif reply == "def":\n    print("Right")\nelse:\n    print("Wrong")`, "should say “right”"], [`reply = input("Which word starts a function? ").lower\nif reply == "def":\n    print("Right")\nelse:\n    print("Wrong")`, "should say “right”"]],
    },
    {
      title: "Three questions", uses: ["py-dicts", "py-loops"], given: Q,
      ask: "Now ask three questions, in this order. But write the asking only once.",
      move: ["Never write it twice", "Questions are facts, and asking is work. Keep the facts in one place and write the work once. Adding question four should take one line."],
      cases: [{ name: "def, for, 0: three times “Right”", type: ["def", "for", "0"], say: [[1, "right"], [2, "right"], [3, "right"]] }, { name: "def, while, 0: only the second is “Wrong”", type: ["def", "while", "0"], say: [[1, "right"], [2, "wrong"], [3, "right"]], not: [[1, "wrong"], [3, "wrong"]] }],
      needs: [{ rule: "one_input", name: "`input` is written only once" }],
      nudge: "When you loop over a dictionary, each lap gives you one key. How do you get from that key to the right answer?",
      shape: `for question in quiz:\n    answer = quiz[____]\n    reply = input(question + " ").strip().lower()\n    if reply == ____:\n        print("Right")\n    else:\n        print("Wrong, it's", answer)`,
      ref: `${Q}\n\n` + py`
for question in quiz:
    answer = quiz[question]
    reply = input(question + " ").strip().lower()
    if reply == answer:
        print("Right")
    else:
        print("Wrong, it's", answer)`,
      alts: [`questions = ["Which word starts a function?", "Which word goes round a list?", "What number is the first slot in a list?"]\nanswers = ["def", "for", "0"]\nfor i in range(len(questions)):\n    print(questions[i])\n    if input("> ").strip().lower() == answers[i]:\n        print("Right")\n    else:\n        print("Wrong")`],
      bad: [[`for q, a in [("function", "def"), ("round", "for"), ("slot", 0)]:\n    reply = input(q + " ").strip().lower()\n    if reply == a:\n        print("Right")\n    else:\n        print("Wrong")`, "After “0” it should say “right”"], [`a = input("Which word starts a function? ")\nprint("Right" if a == "def" else "Wrong")\nb = input("Which word goes round a list? ")\nprint("Right" if b == "for" else "Wrong")\nc = input("What number is the first slot in a list? ")\nprint("Right" if c == "0" else "Wrong")`, "appears 3 times"]],
    },
    {
      title: "Keep score", uses: ["py-build"],
      ask: "At the end, say how many they got right, out of how many. Like “2 of 3”.",
      move: ["Let the program do the counting", "Ask `len` how many questions there are. If you type 3, the score is wrong the day you add a question."],
      cases: [{ name: "Two right answers: “2 of 3”", type: ["def", "while", "0"], say: [[3, "2 of 3|2 out of 3|2/3|2 / 3"]] }, { name: "All right: “3 of 3”", type: ["def", "for", "0"], say: [[3, "3 of 3|3 out of 3|3/3|3 / 3"]] }, { name: "None right: “0 of 3”", type: ["a", "b", "c"], say: [[3, "0 of 3|0 out of 3|0/3|0 / 3"]] }],
      nudge: "It's a count again. Which branch of your `if` should change it, and where should you print it?",
      shape: `score = ____\n# ... in the loop, when they're right:\n        score = score + 1\n# ... after the loop:\nprint(score, "of", len(____))`,
      ref: `${Q}\n\n` + py`
score = 0
for question in quiz:
    answer = quiz[question]
    reply = input(question + " ").strip().lower()
    if reply == answer:
        print("Right")
        score = score + 1
    else:
        print("Wrong, it's", answer)
print(score, "of", len(quiz))`,
      alts: [`${Q}\nright = []\nfor q, a in quiz.items():\n    if input(q).lower().strip() == a:\n        print("Right")\n        right.append(q)\n    else:\n        print("Wrong")\nprint(f"{len(right)}/{len(quiz)}")`],
      bad: [[`${Q}\nfor question in quiz:\n    score = 0\n    if input(question).strip().lower() == quiz[question]:\n        print("Right")\n        score = score + 1\n    else:\n        print("Wrong")\nprint(score, "of", len(quiz))`, "should say “2 of 3”"], [`${Q}\nscore = 0\nfor question in quiz:\n    if input(question).strip().lower() == quiz[question]:\n        print("Right")\n        score = score + 1\n    else:\n        print("Wrong")\n    print(score, "of", len(quiz))`, null]],
    },
    {
      title: "Give the job a name", uses: ["py-functions", "py-return"],
      ask: "Nothing changes for the player this time. Move the asking into a function that hands back True when they're right and False when they aren't. You'll need it in the last version.",
      move: ["Make it work, then make it tidy", "Change how it's written without changing what it does. The checklist tells you if you broke something."],
      cases: [{ name: "It still plays the same: “2 of 3”", type: ["def", "while", "0"], say: [[1, "right"], [2, "wrong"], [3, "2 of 3|2 out of 3|2/3|2 / 3"]] }, { name: "And all right is still “3 of 3”", type: ["DEF", "for", " 0"], say: [[3, "3 of 3|3 out of 3|3/3|3 / 3"]] }],
      needs: [{ rule: "gives_back", name: "A function asks, and returns True or False" }],
      nudge: "What does the function need to be told to ask one question? Those are its parameters. What should it hand back?",
      shape: `def ask(question, answer):\n    reply = input(question + " ").strip().lower()\n    if reply == answer:\n        print("Right")\n        return ____\n    print("Wrong, it's", answer)\n    return ____\n\nscore = 0\nfor question in quiz:\n    if ask(question, quiz[question]):\n        score = score + 1`,
      ref: `${Q}\n\n` + py`
def ask(question, answer):
    reply = input(question + " ").strip().lower()
    if reply == answer:
        print("Right")
        return True
    print("Wrong, it's", answer)
    return False

score = 0
for question in quiz:
    if ask(question, quiz[question]):
        score = score + 1
print(score, "of", len(quiz))`,
      alts: [`${Q}\ndef check(q):\n    ok = input(q).strip().lower() == quiz[q]\n    print("Right" if ok else "Wrong")\n    return ok\nprint(sum([check(q) for q in quiz]), "out of", len(quiz))`],
      bad: [[`${Q}\ndef ask(question, answer):\n    reply = input(question + " ").strip().lower()\n    if reply == answer:\n        print("Right")\n    else:\n        print("Wrong")\n\nscore = 0\nfor question in quiz:\n    if ask(question, quiz[question]):\n        score = score + 1\nprint(score, "of", len(quiz))`, "should say “2 of 3”"]],
    },
    {
      title: "Bring back the missed ones", uses: ["py-while", "py-lists"],
      ask: "You learn most from what you got wrong. When a question is missed, ask it again later, until every one is right. Then say how many questions you asked in all.",
      move: ["Solve it by hand first", "Hold three cards. Take the top one. Right? Put it down. Wrong? Slide it under the pile. Stop when your hand is empty. Now write that."],
      cases: [{ name: "Know everything: it stops after 3", player: "know", answers: KNOWS }, { name: "Miss one: it comes back, 4 in all", player: "know", answers: KNOWS, miss: { round: 1 } }, { name: "Miss one twice and another once: 6 in all", player: "know", answers: KNOWS, miss: { slot: 2, function: 1 } }],
      nudge: "You need a pile that shrinks when they're right and grows when they're wrong. What takes the first item off a list, and what puts one on the end?",
      shape: `todo = list(quiz)\nasked = 0\nwhile len(todo) > 0:\n    question = todo.pop(____)\n    asked = asked + 1\n    if not ask(question, quiz[question]):\n        todo.____(question)\nprint("All right, after", asked, "questions")`,
      ref: `${Q}\n\n` + py`
def ask(question, answer):
    reply = input(question + " ").strip().lower()
    if reply == answer:
        print("Right")
        return True
    print("Wrong, it's", answer)
    return False

todo = list(quiz)
asked = 0
while len(todo) > 0:
    question = todo.pop(0)
    asked = asked + 1
    if not ask(question, quiz[question]):
        todo.append(question)
print("All right, after", asked, "questions")`,
      alts: [`${Q}\nleft = quiz\ncount = 0\nwhile left:\n    missed = {}\n    for q in left:\n        count += 1\n        if input(q).strip().lower() == left[q]:\n            print("Right")\n        else:\n            print("Wrong")\n            missed[q] = left[q]\n    left = missed\nprint(count)`],
      bad: [[`${Q}\nasked = 0\nfor question in quiz:\n    asked = asked + 1\n    if input(question).strip().lower() == quiz[question]:\n        print("Right")\n    else:\n        print("Wrong")\nprint(asked)`, "It stopped after 3 questions"], [`${Q}\ntodo = list(quiz)\nasked = 0\nwhile len(todo) > 0:\n    question = todo[0]\n    asked = asked + 1\n    if input(question).strip().lower() == quiz[question]:\n        print("Right")\n    else:\n        print("Wrong")\nprint(asked)`, "kept asking"]],
      after: "That pile, first in and first out, is called a queue. It's one of the first data structures in the DSA lessons.", link: "queue",
    },
  ],
  own: ["Write ten questions of your own, about anything you like.", "Shuffle them with `random.shuffle` so the order is new each time.", "Allow three misses, then end the game.", "Give a hint after a wrong answer: the first letter.", "Ask two friends to play, and keep both scores in a dictionary."],
};

export const PROJECTS = [till, guess, quiz, ...OBJECT_PROJECTS];
