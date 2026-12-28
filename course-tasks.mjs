// "Your turn" tasks for the Python course. Two styles:
//   script: no function needed. The first lines are given; the check re-runs the program with other values for them
//           (cases) and compares what it prints, or one variable (want).
//   fn:     write a function; checked like the DSA tasks (tests are its arguments).
const py = (s) => String.raw(s).replace(/^\n/, "").replace(/\s+$/, "");
const tasks = [];
const lit = (v) => (typeof v === "string" ? JSON.stringify(v) : Array.isArray(v) ? `[${v.map(lit).join(", ")}]` : v === true ? "True" : v === false ? "False" : v && typeof v === "object" ? `{${Object.entries(v).map(([k, x]) => `${lit(k)}: ${lit(x)}`).join(", ")}}` : String(v));
const given = (o) => Object.entries(o).map(([k, v]) => `${k} = ${lit(v)}`).join("\n");

// inputs: the given values (first case); more: other values to test with.
const S = (lesson, level, title, { prompt, data, inputs = {}, more = [], want = "print", start = "# Write your code here", answer, hint }) => {
  const cases = [inputs, ...more];
  const head = Object.keys(inputs).length ? given(inputs) + "\n\n" : "";
  tasks.push({
    lesson, level, title, prompt, data, hint, cases, want, fn: null,
    ask: want === "print" ? "Make the program print the right thing" : `Make a variable called \`${want}\` hold the answer`,
    tests: cases.map((c) => (Object.keys(c).length ? Object.entries(c).map(([k, v]) => `${k} = ${lit(v)}`).join(", ") : "run the program")),
    starter: head + start + "\n", solutionCode: head + answer + "\n",
  });
};
const F = (lesson, level, title, { fn, prompt, data, setup = "", args, body, answer, call, tests, hint, check }) => tasks.push({
  lesson, level, title, prompt, data, hint, fn, tests, check,
  starter: (setup ? setup + "\n\n" : "") + `def ${fn}(${args}):\n${body || "    # Write your steps here\n    return None"}\n\n${call}\n`,
  solutionCode: (setup ? setup + "\n\n" : "") + answer + `\n\n${call}\n`,
});

S("py-steps", "Warm-up", "Open the kiosk", {
  prompt: "Print these two lines, exactly: “Kiosk open” and then “Chai: 3”.", data: "A sign for the kiosk window.",
  answer: py`
print("Kiosk open")
print("Chai: 3")`, hint: "One print for each line. Capitals and the colon count.",
});
S("py-steps", "Core", "Sum or text?", {
  prompt: "On the first line print the answer to 12 * 7. On the second line print the words 12 * 7.", data: "One sum, shown two ways.",
  answer: py`
print(12 * 7)
print("12 * 7")`, hint: "Quotes tell Python not to work it out.",
});
S("py-names", "Warm-up", "Total for the table", {
  prompt: "Work out the cost of all the cups and keep it under the name total.", data: "price and cups are already tied for you.",
  inputs: { price: 3, cups: 4 }, more: [{ price: 5, cups: 2 }, { price: 10, cups: 0 }], want: "total",
  answer: "total = price * cups", hint: "Use the names, not the numbers. The check will change the numbers.",
});
S("py-names", "Core", "Swap the labels", {
  prompt: "The two jars got mixed up. Swap them so left holds what right had, and right holds what left had. Then print left and right.", data: "left and right: what's in each jar.",
  inputs: { left: "sugar", right: "salt" }, more: [{ left: "a", right: "b" }], start: "# Swap them here\n\nprint(left, right)",
  answer: py`
spare = left
left = right
right = spare
print(left, right)`, hint: "The moment you move the tag left, its old value has no tag. Tie a third tag to it first.",
});
S("py-work", "Warm-up", "Give the change", {
  prompt: "The customer hands over some money. Work out the change and keep it under the name change.", data: "price of one cup, cups bought, and the money paid.",
  inputs: { price: 3, cups: 4, paid: 20 }, more: [{ price: 7, cups: 2, paid: 50 }, { price: 5, cups: 1, paid: 5 }], want: "change",
  answer: "change = paid - price * cups", hint: "Multiplying happens before subtracting, so you don't need brackets.",
});
S("py-work", "Core", "Minutes to hours", {
  prompt: "Print the whole hours and the minutes left over, with a space between. 135 minutes gives: 2 15", data: "minutes: how long the kettle was on this week.",
  inputs: { minutes: 135 }, more: [{ minutes: 60 }, { minutes: 59 }, { minutes: 200 }],
  answer: "print(minutes // 60, minutes % 60)", hint: "`//` is how many times it fits. `%` is what's left over.",
});
S("py-kinds", "Warm-up", "The till sends text", {
  prompt: "The price arrived as text. Work out the total as a number and keep it under the name total.", data: "price_text is text; cups is a number.",
  inputs: { price_text: "45", cups: 3 }, more: [{ price_text: "7", cups: 2 }], want: "total",
  answer: "total = int(price_text) * cups", hint: "\"45\" * 3 repeats the text: 454545. Turn it into a number first.",
});
S("py-kinds", "Core", "Write the bill", {
  prompt: "Print a line like: Asha owes 12", data: "name is text; total is a number.",
  inputs: { name: "Asha", total: 12 }, more: [{ name: "Ben", total: 7 }],
  answer: "print(f\"{name} owes {total}\")", hint: "Put an f before the quotes, and the names in { }.",
});
S("py-decide", "Warm-up", "Odd or even", {
  prompt: "Print even if the number is even, otherwise print odd.", data: "n: a raffle ticket number.",
  inputs: { n: 14 }, more: [{ n: 7 }, { n: 0 }, { n: 101 }],
  answer: py`
if n % 2 == 0:
    print("even")
else:
    print("odd")`, hint: "The question: is there nothing left over when I divide by 2?",
});
S("py-decide", "Core", "Ticket price", {
  prompt: "Under 12 pays 5. Aged 60 or more pays 6. Everyone else pays 10. Keep the answer under the name price.", data: "age: the visitor's age.",
  inputs: { age: 9 }, more: [{ age: 12 }, { age: 30 }, { age: 60 }, { age: 75 }], want: "price",
  answer: py`
if age < 12:
    price = 5
elif age >= 60:
    price = 6
else:
    price = 10`, hint: "Three outcomes: if, elif, else. Check the edges, 12 and 60, by hand.",
});
S("py-lists", "Warm-up", "First and last", {
  prompt: "Print the first and the last person in the queue, with a space between.", data: "queue: names in order.",
  inputs: { queue: ["Asha", "Ben", "Cy"] }, more: [{ queue: ["Dee", "Eli"] }, { queue: ["Flo"] }],
  answer: "print(queue[0], queue[-1])", hint: "Zero steps from the start; -1 counts back from the end.",
});
S("py-lists", "Core", "Average cup", {
  prompt: "Work out the average price and keep it under the name average.", data: "prices: today's prices.",
  inputs: { prices: [3, 5, 4] }, more: [{ prices: [10] }, { prices: [1, 2, 3, 4] }], want: "average",
  answer: "average = sum(prices) / len(prices)", hint: "Python knows the words sum and len.",
});
S("py-loops", "Warm-up", "Label every drink", {
  prompt: "Print each drink on its own line with “Hot ” in front.", data: "drinks: what's on the menu.",
  inputs: { drinks: ["chai", "coffee"] }, more: [{ drinks: ["cocoa", "tea", "soup"] }, { drinks: [] }],
  answer: py`
for drink in drinks:
    print("Hot " + drink)`, hint: "What stays the same? “Hot ”. What changes? The drink.",
});
S("py-loops", "Core", "Count up", {
  prompt: "Print the numbers from 1 up to and including n, one per line.", data: "n: how many numbers.",
  inputs: { n: 5 }, more: [{ n: 1 }, { n: 8 }],
  answer: py`
for i in range(1, n + 1):
    print(i)`, hint: "range(1, n) stops before n. Which edge do you need to move?",
});
S("py-build", "Warm-up", "Count the big orders", {
  prompt: "Count how many orders are bigger than 5 and keep it under the name big.", data: "orders: cups in each order.",
  inputs: { orders: [2, 8, 5, 6] }, more: [{ orders: [1, 2] }, { orders: [9, 9, 9] }, { orders: [] }], want: "big",
  answer: py`
big = 0
for cups in orders:
    if cups > 5:
        big += 1`, hint: "Start at 0. Each round, only sometimes add 1.",
});
S("py-build", "Core", "Longest name", {
  prompt: "Find the longest name and keep it under the name longest. If two tie, keep the first.", data: "names: people on the tab.",
  inputs: { names: ["Asha", "Benjamin", "Cy"] }, more: [{ names: ["Dee"] }, { names: ["Abe", "Bob", "Christina", "Dominique"] }], want: "longest",
  answer: py`
longest = names[0]
for name in names:
    if len(name) > len(longest):
        longest = name`, hint: "The same shape as finding the biggest number, but compare len(name).",
});
S("py-while", "Warm-up", "Lift-off", {
  prompt: "Count down from n to 1, one number per line, then print Go", data: "n: where the countdown starts.",
  inputs: { n: 3 }, more: [{ n: 1 }, { n: 5 }],
  answer: py`
while n > 0:
    print(n)
    n -= 1
print("Go")`, hint: "What changes each round? What stops it?",
});
S("py-while", "Core", "Halve it down", {
  prompt: "Keep halving n (whole numbers, with //) until it reaches 1. Keep the number of halvings under the name steps.", data: "n: pages in a phone book. This is why binary search is fast.",
  inputs: { n: 16 }, more: [{ n: 1 }, { n: 1000 }, { n: 7 }], want: "steps",
  answer: py`
steps = 0
while n > 1:
    n = n // 2
    steps += 1`, hint: "Two things change each round: n gets smaller, steps gets bigger.",
});
S("py-functions", "Warm-up", "Teach it to cheer", {
  prompt: "Teach Python the word cheer. It takes a name and prints “Go Asha!” for whatever name it's given.", data: "name: who to cheer for.",
  inputs: { name: "Asha" }, more: [{ name: "Ben" }], start: "def cheer(who):\n    pass  # your steps go here\n\ncheer(name)",
  answer: py`
def cheer(who):
    print("Go " + who + "!")

cheer(name)`, hint: "Inside the function, use its own blank: who.",
});
S("py-functions", "Core", "A receipt", {
  prompt: "Teach Python the word receipt. It prints the name on one line, then the cost on the next: 3 for every cup.", data: "customer and cups.",
  inputs: { customer: "Asha", cups: 2 }, more: [{ customer: "Ben", cups: 5 }], start: "def receipt(name, count):\n    pass  # your steps go here\n\nreceipt(customer, cups)",
  answer: py`
def receipt(name, count):
    print(name)
    print(3 * count)

receipt(customer, cups)`, hint: "Two print lines, both pushed in under the def.",
});
F("py-return", "Warm-up", "Work out the bill", {
  fn: "bill", args: "price, cups", prompt: "Return the total cost. Return it, don't print it.", data: "A price and a number of cups.",
  answer: py`
def bill(price, cups):
    return price * cups`, call: "print(bill(3, 4))", tests: ["3, 4", "10, 0", "7, 7"], hint: "One line: return, then the sum.",
});
F("py-return", "Core", "Is it a big order?", {
  fn: "is_big", args: "cups", prompt: "Return True if the order is for more than 10 cups, otherwise False.", data: "cups: how many were ordered.",
  answer: py`
def is_big(cups):
    return cups > 10`, call: "print(is_big(12))", tests: ["12", "10", "3"], hint: "The question cups > 10 already is True or False. You can return the question itself.",
});
F("py-return", "Stretch", "Bulk discount", {
  fn: "final_price", args: "price, cups", prompt: "Return the total. For 10 cups or more, take 5 off the total.", data: "The kiosk's group offer.",
  answer: py`
def final_price(price, cups):
    total = price * cups
    if cups >= 10:
        total -= 5
    return total`, call: "print(final_price(3, 10))", tests: ["3, 10", "3, 9", "2, 20"], hint: "Work out the total, maybe change it, then return it once at the end.",
});
F("py-dicts", "Warm-up", "Check the menu", {
  fn: "price_of", args: "menu, drink", setup: `menu = {"chai": 3, "coffee": 5}`, prompt: "Return the price of the drink, or 0 if it isn't on the menu.", data: "menu: drinks and their prices.",
  answer: py`
def price_of(menu, drink):
    return menu.get(drink, 0)`, call: "print(price_of(menu, \"chai\"))", tests: ["menu, 'chai'", "menu, 'coffee'", "menu, 'soup'", "{}, 'chai'"], hint: "Either ask `if drink in menu`, or use menu.get with a fallback.",
});
F("py-dicts", "Core", "Count the letters", {
  fn: "count_letters", args: "word", check: "dict", prompt: "Return a dictionary of how many times each letter appears.", data: "word: any text.",
  answer: py`
def count_letters(word):
    count = {}
    for letter in word:
        count[letter] = count.get(letter, 0) + 1
    return count`, call: "print(count_letters(\"banana\"))", tests: ["'banana'", "''", "'aa'"], hint: "Start with {}. Each round, file one more under that letter.",
});
F("py-share", "Warm-up", "Don't touch the original", {
  fn: "with_extra", args: "items, extra", check: "with_arg", setup: `basket = ["chai", "samosa"]`, prompt: "Return a new list with extra added at the end. The original list must stay as it was.", data: "basket: what's being bought.",
  answer: py`
def with_extra(items, extra):
    new = items.copy()
    new.append(extra)
    return new`, call: "print(with_extra(basket, \"cake\"))\nprint(basket)", tests: ["basket, 'cake'", "[], 1", "[1, 2], 3"], hint: "Copy, change the copy, return the copy. Watch out: append hands back None.",
});
F("py-share", "Core", "Change it in place", {
  fn: "raise_prices", args: "prices", check: "inplace", setup: "today = [3, 5, 4]", prompt: "Add 1 to every price in the list itself. Everyone holding a tag on it should see the change.", data: "today: today's prices.",
  body: "    # Change the list itself\n    pass", answer: py`
def raise_prices(prices):
    for i in range(len(prices)):
        prices[i] += 1`, call: "raise_prices(today)\nprint(today)", tests: ["today", "[]", "[10]"], hint: "Changing the loop tag only moves a tag. You need to change a slot: prices[i].",
});
S("py-classes", "Core", "A click counter", {
  prompt: "Finish the blueprint. Every Counter starts with count at 0, and press adds 1 to its own count.", data: "presses: how many times the button is pushed.",
  inputs: { presses: 3 }, more: [{ presses: 0 }, { presses: 7 }],
  start: py`
class Counter:
    def __init__(self):
        self.count = None  # every counter should start at 0

    def press(self):
        pass  # add 1 to this counter

c = Counter()
for i in range(presses):
    c.press()
print(c.count)`,
  answer: py`
class Counter:
    def __init__(self):
        self.count = 0

    def press(self):
        self.count += 1

c = Counter()
for i in range(presses):
    c.press()
print(c.count)`, hint: "Both lines are about this particular counter, so both start with self.",
});
F("py-errors", "Warm-up", "Mend the average", {
  fn: "average", args: "nums", setup: "scores = [4, 6, 5]", prompt: "This should return the average, but it leaves too early. Find the bug and fix it.", data: "scores: the average is 5.0.",
  body: "    total = 0\n    for n in nums:\n        total += n\n        return total / len(nums)", answer: py`
def average(nums):
    total = 0
    for n in nums:
        total += n
    return total / len(nums)`, call: "print(average(scores))", tests: ["scores", "[10]", "[1, 2, 3, 4]"], hint: "Press Run and step through. How many rounds does the loop get?",
});
F("py-errors", "Core", "Mend the counter", {
  fn: "count_long", args: "words, size", setup: `words = ["tea", "coffee", "chai"]`, prompt: "This should count the words with at least size letters. It gives the wrong number. There are two bugs.", data: "words and a size.",
  body: "    count = 1\n    for w in words:\n        if len(w) > size:\n            count += 1\n    return count", answer: py`
def count_long(words, size):
    count = 0
    for w in words:
        if len(w) >= size:
            count += 1
    return count`, call: "print(count_long(words, 4))", tests: ["words, 4", "words, 3", "[], 2", "['a'], 1"], hint: "What's the count before you've looked at anything? And what does “at least” mean at the edge?",
});
F("py-plan", "Warm-up", "The whole bill", {
  fn: "order_total", args: "menu, order", setup: `menu = {"chai": 3, "coffee": 5, "cocoa": 4}`, prompt: "Return the cost of everything in the order.", data: "menu gives the prices; the order is a list of drinks, and may repeat.",
  answer: py`
def order_total(menu, order):
    total = 0
    for drink in order:
        total += menu[drink]
    return total`, call: "print(order_total(menu, [\"chai\", \"chai\", \"cocoa\"]))", tests: ["menu, ['chai', 'chai', 'cocoa']", "menu, []", "menu, ['coffee']"], hint: "Start, update, finish. Each round looks up one price.",
});
F("py-plan", "Core", "Chai-Cake", {
  fn: "chai_cake", args: "n", prompt: "Go from 1 to n. Multiples of 3 become “chai”, multiples of 5 become “cake”, and multiples of both become “chaicake”. Everything else stays a number. Return the list.", data: "n: where to stop. A classic interview question in disguise.",
  answer: py`
def chai_cake(n):
    out = []
    for i in range(1, n + 1):
        if i % 15 == 0:
            out.append("chaicake")
        elif i % 3 == 0:
            out.append("chai")
        elif i % 5 == 0:
            out.append("cake")
        else:
            out.append(i)
    return out`, call: "print(chai_cake(5))", tests: ["5", "15", "0", "1"], hint: "The first yes wins, so ask the strictest question first.",
});
F("py-plan", "Stretch", "Today's favourite", {
  fn: "favourite", args: "orders", setup: `orders = ["chai", "cocoa", "chai", "coffee", "cocoa", "chai"]`, prompt: "Return the drink ordered most often. If there's a tie, return whichever was ordered first. Return None if there are no orders.", data: "orders: today's drinks, in order.",
  answer: py`
def favourite(orders):
    count = {}
    for drink in orders:
        count[drink] = count.get(drink, 0) + 1
    best = None
    for drink in count:
        if best is None or count[drink] > count[best]:
            best = drink
    return best`, call: "print(favourite(orders))", tests: ["orders", "[]", "['tea', 'soup']", "['a', 'b', 'b']"], hint: "Two small jobs you've already done: count them, then find the biggest count.",
});

S("py-range", "Warm-up", "Every second table", {
  prompt: "Print the even numbers from 2 up to and including n, one per line.", data: "n: how many tables there are.",
  inputs: { n: 8 }, more: [{ n: 2 }, { n: 7 }, { n: 1 }],
  answer: "for t in range(2, n + 1, 2):\n    print(t)", hint: "range can take a third number: the size of each step.",
});
S("py-range", "Core", "Where is Ben?", {
  prompt: "Find which slot the name is in and keep it under the name place. If it isn't there, place should be -1.", data: "queue: names in order; who: the person to find.",
  inputs: { queue: ["Asha", "Ben", "Cy"], who: "Ben" }, more: [{ queue: ["Asha", "Ben", "Cy"], who: "Asha" }, { queue: ["Asha"], who: "Zed" }, { queue: [], who: "Ben" }], want: "place",
  answer: "place = -1\nfor i in range(len(queue)):\n    if queue[i] == who:\n        place = i", hint: "Start with “not found yet”. You need the position, so loop over positions.",
});
S("py-nested", "Warm-up", "Every combination", {
  prompt: "Print every size with every drink, one per line, like: small chai", data: "sizes and drinks.",
  inputs: { sizes: ["small", "big"], drinks: ["chai", "cocoa"] }, more: [{ sizes: ["one"], drinks: ["a", "b", "c"] }, { sizes: [], drinks: ["chai"] }],
  answer: "for size in sizes:\n    for drink in drinks:\n        print(size, drink)", hint: "Which one stays still while the other goes all the way round?",
});
S("py-nested", "Core", "Pairs that add up", {
  prompt: "Count the pairs of prices that add up to target, and keep the count under the name pairs. Count each pair once.", data: "prices and a target.",
  inputs: { prices: [1, 4, 3, 2], target: 5 }, more: [{ prices: [2, 2, 2], target: 4 }, { prices: [5], target: 10 }, { prices: [], target: 0 }], want: "pairs",
  answer: "pairs = 0\nfor i in range(len(prices)):\n    for j in range(i + 1, len(prices)):\n        if prices[i] + prices[j] == target:\n            pairs += 1", hint: "The handshake loop, plus start, update, finish.",
});
S("py-slices", "Warm-up", "Split the queue", {
  prompt: "Print the first n people as a list, then everyone else as a list on the next line.", data: "queue and n.",
  inputs: { queue: ["Asha", "Ben", "Cy", "Dee"], n: 1 }, more: [{ queue: ["Asha", "Ben"], n: 2 }, { queue: ["Asha", "Ben"], n: 0 }],
  answer: "print(queue[:n])\nprint(queue[n:])", hint: "The same number can be the stop of one slice and the start of the other.",
});
F("py-slices", "Core", "Flip it round", {
  fn: "flip", args: "items", check: "inplace", setup: `beads = ["a", "b", "c", "d"]`, prompt: "Reverse the list itself by swapping: first with last, second with second-last, and so on. No reverse() and no slicing.", data: "beads: a string of beads.",
  body: "    # Swap pairs, working inwards\n    pass", answer: py`
def flip(items):
    for i in range(len(items) // 2):
        items[i], items[-1 - i] = items[-1 - i], items[i]`, call: "flip(beads)\nprint(beads)", tests: ["beads", "[1, 2, 3]", "[7]", "[]"], hint: "Only go halfway. If you go all the way, you swap everything back again.",
});
S("py-grids", "Warm-up", "Count the free seats", {
  prompt: "0 means free. Count the free seats and keep the count under the name free.", data: "seats: rows of 0s and 1s.",
  inputs: { seats: [[1, 0, 1], [0, 0, 1]] }, more: [{ seats: [[1, 1]] }, { seats: [[0], [0], [0]] }, { seats: [] }], want: "free",
  answer: "free = 0\nfor row in seats:\n    for seat in row:\n        if seat == 0:\n            free += 1", hint: "One loop for the rows, one inside it for the seats in that row.",
});
S("py-grids", "Core", "A grid that behaves", {
  prompt: "Make a grid of zeros with the right number of rows and cols, so that changing one square changes only that square. Keep it under the name grid.", data: "rows and cols.",
  inputs: { rows: 2, cols: 3 }, more: [{ rows: 1, cols: 1 }, { rows: 3, cols: 2 }], start: "# Make the grid here\ngrid = [[0]]\n\ngrid[0][0] = 9\nprint(grid)",
  answer: "grid = [[0] * cols for _ in range(rows)]\n\ngrid[0][0] = 9\nprint(grid)", hint: "If every row shows a 9, you made one row with many tags.",
});
S("py-import", "Warm-up", "Serve the first few", {
  prompt: "Serve n people from the front of the line. Then print how many are left.", data: "names: the line, front first.",
  inputs: { names: ["Asha", "Ben", "Cy"], n: 2 }, more: [{ names: ["Asha", "Ben"], n: 0 }, { names: ["Asha"], n: 1 }], start: "from collections import deque\nline = deque(names)\n\n# Write your code here",
  answer: "from collections import deque\nline = deque(names)\n\nfor _ in range(n):\n    line.popleft()\nprint(len(line))", hint: "Do popleft n times. You don't need the round number, so call it _.",
});
F("py-import", "Core", "The two smallest", {
  fn: "two_smallest", args: "nums", setup: "import heapq\nsizes = [5, 2, 8, 1]", prompt: "Return a list of the two smallest numbers, smallest first. Use heapq, and leave the original list as it was.", data: "sizes: at least two numbers.",
  answer: py`
def two_smallest(nums):
    heap = nums.copy()
    heapq.heapify(heap)
    return [heapq.heappop(heap), heapq.heappop(heap)]`, call: "print(two_smallest(sizes))\nprint(sizes)", check: "with_arg", tests: ["sizes", "[3, 3]", "[9, -1, 4]"], hint: "Copy first. Heapify the copy. Then pop twice.",
});

// ---------- objects and classes ----------
S("py-objects", "Warm-up", "Two lamps", {
  prompt: "Build two lamps called desk and hall. Switch on only the hall lamp. Then print whether each is on: desk first, then hall, on one line.", data: "Nothing to read. The blueprint is ready.",
  start: py`
class Lamp:
    def __init__(self):
        self.on = False

# Build the two lamps here`,
  answer: py`
class Lamp:
    def __init__(self):
        self.on = False

desk = Lamp()
hall = Lamp()
hall.on = True
print(desk.on, hall.on)`, hint: "`desk = Lamp()` builds one. Do it twice, with two tags. Then set `hall.on`.",
});
S("py-objects", "Core", "A robot for every name", {
  prompt: "Build one Robot for each name and put them in a list called team. Then print every robot's name, one on each line.", data: "names: what to call them.",
  inputs: { names: ["Pip", "Zed", "Kit"] }, more: [{ names: ["Bo"] }, { names: ["Ada", "Max"] }],
  start: py`
class Robot:
    def __init__(self, name):
        self.name = name

team = []
# Build the robots here`,
  answer: py`
class Robot:
    def __init__(self, name):
        self.name = name

team = []
for name in names:
    team.append(Robot(name))
for robot in team:
    print(robot.name)`, hint: "Loop over the names. Each time round, build a robot and append it. The robot remembers its own name.",
});
S("py-self", "Warm-up", "Whose name?", {
  prompt: "Finish hello, so each robot returns “I am ” and its own name.", data: "a and b: two names.",
  inputs: { a: "Pip", b: "Zed" }, more: [{ a: "Bo", b: "Kit" }],
  start: py`
class Robot:
    def __init__(self, name):
        self.name = name

    def hello(self):
        return "I am"  # and who?

print(Robot(a).hello())
print(Robot(b).hello())`,
  answer: py`
class Robot:
    def __init__(self, name):
        self.name = name

    def hello(self):
        return "I am " + self.name

print(Robot(a).hello())
print(Robot(b).hello())`, hint: "The name is written on the robot. Reach it with `self.name`.",
});
S("py-self", "Core", "Share the power", {
  prompt: "Write give, a method that takes power from this robot and adds the same amount to the other one.", data: "amount: how much power moves from pip to zed. Both start with 10.",
  inputs: { amount: 4 }, more: [{ amount: 0 }, { amount: 10 }],
  start: py`
class Robot:
    def __init__(self):
        self.power = 10

    def give(self, other, amount):
        pass  # move the power here

pip = Robot()
zed = Robot()
pip.give(zed, amount)
print(pip.power, zed.power)`,
  answer: py`
class Robot:
    def __init__(self):
        self.power = 10

    def give(self, other, amount):
        self.power -= amount
        other.power += amount

pip = Robot()
zed = Robot()
pip.give(zed, amount)
print(pip.power, zed.power)`, hint: "Two lines: `self` loses it, `other` gains it.",
});
S("py-shared", "Warm-up", "A bag each", {
  prompt: "Both bags share one list, so everything ends up in both. Fix the blueprint so every bag has its own.", data: "thing: what goes into the red bag.",
  inputs: { thing: "map" }, more: [{ thing: "torch" }],
  start: py`
class Bag:
    things = []

red = Bag()
blue = Bag()
red.things.append(thing)
print(red.things, blue.things)`,
  answer: py`
class Bag:
    def __init__(self):
        self.things = []

red = Bag()
blue = Bag()
red.things.append(thing)
print(red.things, blue.things)`, hint: "Make the list inside `__init__`, on `self`. That line then runs once for every bag.",
});
S("py-shared", "Core", "Ticket numbers", {
  prompt: "Give every ticket its own number: the first gets 1, the next gets 2, and so on. Count them on the blueprint.", data: "people: who is buying, in order.",
  inputs: { people: ["Asha", "Ben", "Cy"] }, more: [{ people: ["Dee"] }, { people: ["Eve", "Finn"] }],
  start: py`
class Ticket:
    made = 0

    def __init__(self, person):
        self.person = person
        self.number = 0  # what should it be?

for person in people:
    ticket = Ticket(person)
    print(ticket.number, ticket.person)`,
  answer: py`
class Ticket:
    made = 0

    def __init__(self, person):
        Ticket.made += 1
        self.person = person
        self.number = Ticket.made

for person in people:
    ticket = Ticket(person)
    print(ticket.number, ticket.person)`, hint: "First add 1 to `Ticket.made`, which everyone shares. Then copy it to `self.number`.",
});
S("py-guard", "Warm-up", "A full jug", {
  prompt: "A jug holds 10 at most. Change pour so that water over 10 is lost.", data: "first and second: two pours into the same jug.",
  inputs: { first: 6, second: 7 }, more: [{ first: 2, second: 3 }, { first: 10, second: 1 }],
  start: py`
class Jug:
    def __init__(self):
        self.water = 0

    def pour(self, amount):
        self.water += amount

jug = Jug()
jug.pour(first)
jug.pour(second)
print(jug.water)`,
  answer: py`
class Jug:
    def __init__(self):
        self.water = 0

    def pour(self, amount):
        self.water = min(10, self.water + amount)

jug = Jug()
jug.pour(first)
jug.pour(second)
print(jug.water)`, hint: "After adding, check if it's more than 10. If so, make it 10.",
});
S("py-guard", "Core", "An account that says no", {
  prompt: "Write take. If there's enough money, take it and return True. If there isn't, leave the balance alone and return False.", data: "amounts: what somebody tries to take, one after another. The account starts with 100.",
  inputs: { amounts: [60, 60, 40] }, more: [{ amounts: [100] }, { amounts: [101, 1] }],
  start: py`
class Account:
    def __init__(self):
        self.balance = 100

    def take(self, amount):
        return True  # is it, though?

mine = Account()
for amount in amounts:
    print(mine.take(amount), mine.balance)`,
  answer: py`
class Account:
    def __init__(self):
        self.balance = 100

    def take(self, amount):
        if amount > self.balance:
            return False
        self.balance -= amount
        return True

mine = Account()
for amount in amounts:
    print(mine.take(amount), mine.balance)`, hint: "The guard goes first: if the amount is more than the balance, return False. Only after that change anything.",
});
S("py-has", "Warm-up", "A car with an engine", {
  prompt: "A car holds an engine. Write drive so it burns 1 fuel in the car's engine.", data: "trips: how many times it drives. The engine starts with 9 fuel.",
  inputs: { trips: 3 }, more: [{ trips: 0 }, { trips: 5 }],
  start: py`
class Engine:
    def __init__(self):
        self.fuel = 9

class Car:
    def __init__(self):
        self.engine = Engine()

    def drive(self):
        pass  # burn 1 fuel in the engine

car = Car()
for _ in range(trips):
    car.drive()
print(car.engine.fuel)`,
  answer: py`
class Engine:
    def __init__(self):
        self.fuel = 9

class Car:
    def __init__(self):
        self.engine = Engine()

    def drive(self):
        self.engine.fuel -= 1

car = Car()
for _ in range(trips):
    car.drive()
print(car.engine.fuel)`, hint: "Two dots: this car, its engine, the engine's fuel.",
});
S("py-has", "Core", "Fill the cart", {
  prompt: "Write add, which puts an item in the cart, and total, which returns what all the items cost together.", data: "prices: one item is made for each price.",
  inputs: { prices: [3, 5] }, more: [{ prices: [] }, { prices: [2, 2, 8] }],
  start: py`
class Item:
    def __init__(self, price):
        self.price = price

class Cart:
    def __init__(self):
        self.items = []

    def add(self, item):
        pass

    def total(self):
        return 0

cart = Cart()
for price in prices:
    cart.add(Item(price))
print(len(cart.items), cart.total())`,
  answer: py`
class Item:
    def __init__(self, price):
        self.price = price

class Cart:
    def __init__(self):
        self.items = []

    def add(self, item):
        self.items.append(item)

    def total(self):
        total = 0
        for item in self.items:
            total += item.price
        return total

cart = Cart()
for price in prices:
    cart.add(Item(price))
print(len(cart.items), cart.total())`, hint: "The list holds items, not prices. Go round the items and add up each `item.price`.",
});
S("py-is", "Warm-up", "Cats are animals too", {
  prompt: "Make a Cat that is a kind of Animal and can purr: purr returns “Purr”. Then make the pet a Cat, and print its purr on a second line. Don't write eat again.", data: "name: what the cat is called.",
  inputs: { name: "Milo" }, more: [{ name: "Tiger" }],
  start: py`
class Animal:
    def __init__(self, name):
        self.name = name

    def eat(self):
        return self.name + " eats"

# Make the Cat blueprint here

pet = Animal(name)
print(pet.eat())`,
  answer: py`
class Animal:
    def __init__(self, name):
        self.name = name

    def eat(self):
        return self.name + " eats"

class Cat(Animal):
    def purr(self):
        return "Purr"

pet = Cat(name)
print(pet.eat())
print(pet.purr())`, hint: "`class Cat(Animal):` hangs it from Animal. Then write only what's new: purr.",
});
S("py-is", "Core", "Count the vehicles with wheels", {
  prompt: "Bike and Boat are both kinds of Vehicle. Bikes have 2 wheels, boats keep the Vehicle's 0. Finish both blueprints with as little code as you can.", data: "bikes and boats: how many of each.",
  inputs: { bikes: 2, boats: 1 }, more: [{ bikes: 0, boats: 2 }, { bikes: 1, boats: 0 }],
  start: py`
class Vehicle:
    wheels = 0

class Bike:
    wheels = 0

class Boat:
    wheels = 0

yard = [Bike() for _ in range(bikes)] + [Boat() for _ in range(boats)]
print(sum([v.wheels for v in yard]))
print(all([isinstance(v, Vehicle) for v in yard]))`,
  answer: py`
class Vehicle:
    wheels = 0

class Bike(Vehicle):
    wheels = 2

class Boat(Vehicle):
    pass

yard = [Bike() for _ in range(bikes)] + [Boat() for _ in range(boats)]
print(sum([v.wheels for v in yard]))
print(all([isinstance(v, Vehicle) for v in yard]))`, hint: "Put `(Vehicle)` after both names. Then only Bike has something different to say.",
});
S("py-super", "Warm-up", "A dog with a trick", {
  prompt: "This dog has lost its name: it says Nobody. Fix Dog's set-up so Animal's set-up runs too.", data: "name and trick.",
  inputs: { name: "Rex", trick: "roll" }, more: [{ name: "Simba", trick: "sit" }],
  start: py`
class Animal:
    name = "Nobody"

    def __init__(self, name):
        self.name = name

class Dog(Animal):
    def __init__(self, name, trick):
        self.trick = trick

pet = Dog(name, trick)
print(pet.name, "can", pet.trick)`,
  answer: py`
class Animal:
    def __init__(self, name):
        self.name = name

class Dog(Animal):
    def __init__(self, name, trick):
        super().__init__(name)
        self.trick = trick

pet = Dog(name, trick)
print(pet.name, "can", pet.trick)`, hint: "One line does it: `super().__init__(name)`.",
});
S("py-super", "Core", "Members get 10 off", {
  prompt: "A member pays 10 less than the normal price, but never less than 0. Write Member's price using the one Customer already has.", data: "cost: what the shopping comes to. Every order adds 5 for delivery.",
  inputs: { cost: 40 }, more: [{ cost: 2 }, { cost: 5 }],
  start: py`
class Customer:
    def price(self, cost):
        return cost + 5

class Member(Customer):
    pass  # write price here

print(Customer().price(cost))
print(Member().price(cost))`,
  answer: py`
class Customer:
    def price(self, cost):
        return cost + 5

class Member(Customer):
    def price(self, cost):
        return max(0, super().price(cost) - 10)

print(Customer().price(cost))
print(Member().price(cost))`, hint: "Ask the parent first: `super().price(cost)`. Take 10 off that. If it's below 0, use 0.",
});
S("py-alike", "Warm-up", "Add a cow", {
  prompt: "Write a Cow blueprint that can join in: its speak returns “Moo”. Then put a cow in the list, after the dog. Nothing else in the loop needs to change.", data: "Nothing to read.",
  start: py`
class Dog:
    def speak(self):
        return "Woof"

# Make the Cow here

for pet in [Dog()]:
    print(pet.speak())`,
  answer: py`
class Dog:
    def speak(self):
        return "Woof"

class Cow:
    def speak(self):
        return "Moo"

for pet in [Dog(), Cow()]:
    print(pet.speak())`, hint: "Give Cow a method with exactly the same name: speak.",
});
S("py-alike", "Core", "Add up the shapes", {
  prompt: "Square and Oblong both know their own area. Write both area methods, so the loop can add them up without any if.", data: "a: the side of the square. b and c: the sides of the oblong.",
  inputs: { a: 3, b: 2, c: 5 }, more: [{ a: 1, b: 1, c: 1 }, { a: 4, b: 10, c: 2 }],
  start: py`
class Square:
    def __init__(self, side):
        self.side = side

    def area(self):
        return 0

class Oblong:
    def __init__(self, width, height):
        self.width = width
        self.height = height

    def area(self):
        return 0

total = 0
for shape in [Square(a), Oblong(b, c)]:
    total += shape.area()
print(total)`,
  answer: py`
class Square:
    def __init__(self, side):
        self.side = side

    def area(self):
        return self.side * self.side

class Oblong:
    def __init__(self, width, height):
        self.width = width
        self.height = height

    def area(self):
        return self.width * self.height

total = 0
for shape in [Square(a), Oblong(b, c)]:
    total += shape.area()
print(total)`, hint: "The same name, `area`, in both classes. Each works it out from its own `self` values.",
});
S("py-dunder", "Warm-up", "Print a book", {
  prompt: "Make print show a book as “Title by Author”.", data: "title and author.",
  inputs: { title: "Atlas", author: "Asha" }, more: [{ title: "Rain", author: "Ben" }],
  start: py`
class Book:
    def __init__(self, title, author):
        self.title = title
        self.author = author

print(Book(title, author))`,
  answer: py`
class Book:
    def __init__(self, title, author):
        self.title = title
        self.author = author

    def __str__(self):
        return f"{self.title} by {self.author}"

print(Book(title, author))`, hint: "`print` looks for a method called `__str__`. It must return the text, not print it.",
});
S("py-dunder", "Core", "Sort the players", {
  prompt: "Python can sort anything that knows what “smaller” means. Write __lt__ (less than), so players are sorted by score, lowest first.", data: "scores: one player is made for each score.",
  inputs: { scores: [7, 2, 5] }, more: [{ scores: [1] }, { scores: [4, 4, 0] }],
  start: py`
class Player:
    def __init__(self, score):
        self.score = score

    def __lt__(self, other):
        return False  # is this one smaller than the other?

players = [Player(score) for score in scores]
players.sort()
print([player.score for player in players])`,
  answer: py`
class Player:
    def __init__(self, score):
        self.score = score

    def __lt__(self, other):
        return self.score < other.score

players = [Player(score) for score in scores]
players.sort()
print([player.score for player in players])`, hint: "Compare the two scores and return the answer: this one's, then the other one's.",
});
S("py-design", "Warm-up", "A door with a lock", {
  prompt: "“A door can be locked and unlocked. It opens only when it isn't locked.” Write open: it returns “Open”, or “Locked” if it can't.", data: "locked: how the door starts.",
  inputs: { locked: true }, more: [{ locked: false }],
  start: py`
class Door:
    def __init__(self, locked):
        self.locked = locked

    def unlock(self):
        self.locked = False

    def open(self):
        return "Open"

door = Door(locked)
print(door.open())
door.unlock()
print(door.open())`,
  answer: py`
class Door:
    def __init__(self, locked):
        self.locked = locked

    def unlock(self):
        self.locked = False

    def open(self):
        if self.locked:
            return "Locked"
        return "Open"

door = Door(locked)
print(door.open())
door.unlock()
print(door.open())`, hint: "The rule becomes an `if` at the top of the method.",
});
S("py-design", "Core", "A parking space", {
  prompt: "“A car park has a number of spaces. A car can enter if there's a space. When a car leaves, its space is free again.” Fill in the blueprint: enter returns True or False, and cars lists the plates inside.", data: "spaces: how many there are. The last lines show how it will be used.",
  inputs: { spaces: 1 }, more: [{ spaces: 2 }, { spaces: 0 }],
  start: py`
class CarPark:
    def __init__(self, spaces):
        self.cars = []

    def enter(self, plate):
        return False

    def leave(self, plate):
        pass

park = CarPark(spaces)
print(park.enter("KBA 1"))
print(park.enter("KBB 2"))
park.leave("KBA 1")
print(park.enter("KBC 3"))
print(park.cars)`,
  answer: py`
class CarPark:
    def __init__(self, spaces):
        self.spaces = spaces
        self.cars = []

    def enter(self, plate):
        if len(self.cars) >= self.spaces:
            return False
        self.cars.append(plate)
        return True

    def leave(self, plate):
        if plate in self.cars:
            self.cars.remove(plate)

park = CarPark(spaces)
print(park.enter("KBA 1"))
print(park.enter("KBB 2"))
park.leave("KBA 1")
print(park.enter("KBC 3"))
print(park.cars)`, hint: "It has two values: spaces, and a list of cars. Enter returns True or False. Leave checks that the car is really there before removing it.",
});

// ---------- loops where the bracket is the point ----------
// mend: the starting program has wrong brackets in it (bad: how many). The editor keeps quiet about them until something is changed.
const B = (lesson, level, title, o) => { S(lesson, level, title, o); Object.assign(tasks.at(-1), { brackets: true, ...(o.bad ? { bad: o.bad } : {}) }); };
B("py-loops", "Warm-up", "Make the row, then use it", {
  prompt: "Make a list called foods with chai, samosa and whatever extra holds, in that order. Then loop over it and print each food on its own line.", data: "extra: today's special. It's a name, so it goes in without quotes.",
  inputs: { extra: "cake" }, more: [{ extra: "soup" }, { extra: "mandazi" }],
  answer: py`
foods = ["chai", "samosa", extra]
for food in foods:
    print(food)`, hint: "Square brackets make the row. In the for line it's already made, so just say its name.",
});
B("py-loops", "Warm-up", "Mend it: the silent menu", {
  prompt: "This should print every drink on its own line, but Python stops. One pair of brackets is wrong. Mend it.", data: "drinks: what's on the menu.", bad: 1,
  inputs: { drinks: ["chai", "coffee"] }, more: [{ drinks: ["cocoa", "tea", "soup"] }, { drinks: ["water"] }],
  start: "for drink in drinks:\n    print[drink]",
  answer: "for drink in drinks:\n    print(drink)", hint: "“Not subscriptable” means there's nothing in it to pick out. Which name is a job, not a row?",
});
B("py-loops", "Core", "Mend it: all in one lump", {
  prompt: "This should print one drink per line. It prints the whole list at once instead. Python isn't complaining, but one pair of brackets shouldn't be there. Mend it.", data: "drinks: what's on the menu.", bad: 1,
  inputs: { drinks: ["chai", "coffee", "cocoa"] }, more: [{ drinks: ["tea", "soup"] }, { drinks: ["water"] }],
  start: "for drink in [drinks]:\n    print(drink)",
  answer: "for drink in drinks:\n    print(drink)", hint: "How many times does the loop go round? What is it being given to go through?",
});
B("py-build", "Warm-up", "Keep the cheap ones", {
  prompt: "Make a new list called cheap that holds only the prices under 5, in the same order.", data: "prices: today's prices.",
  inputs: { prices: [3, 9, 4, 5] }, more: [{ prices: [8, 7] }, { prices: [1, 2] }, { prices: [] }], want: "cheap",
  answer: py`
cheap = []
for price in prices:
    if price < 5:
        cheap.append(price)`, hint: "Make an empty row before the loop. append is a job, so it takes round brackets.",
});
B("py-build", "Core", "Mend it: double them all", {
  prompt: "The list doubled should hold every price times 2. Python stops instead. One pair of brackets is wrong. Mend it.", data: "prices: today's prices.", bad: 1,
  inputs: { prices: [3, 5, 4] }, more: [{ prices: [10] }, { prices: [1, 2, 3] }], want: "doubled",
  start: "doubled = []\nfor price in prices:\n    doubled.append[price * 2]\nprint(doubled)",
  answer: "doubled = []\nfor price in prices:\n    doubled.append(price * 2)\nprint(doubled)", hint: "Look at the word right next to each bracket. Which of those words is a job?",
});
B("py-dicts", "Warm-up", "Read out the menu", {
  prompt: "Print every drink with its price, one per line, like: chai 3", data: "menu: drinks and their prices.",
  inputs: { menu: { chai: 3, coffee: 5 } }, more: [{ menu: { soup: 7, tea: 2, cake: 4 } }, { menu: { water: 1 } }],
  answer: py`
for drink in menu:
    print(drink, menu[drink])`, hint: "The loop hands you the names on the drawers. Open each drawer with square brackets.",
});
B("py-dicts", "Warm-up", "Add up the bill", {
  prompt: "Work out what the whole order costs and keep it under the name total.", data: "menu: drinks and their prices. order: what the table asked for.",
  inputs: { menu: { chai: 3, coffee: 5 }, order: ["chai", "coffee", "chai"] }, more: [{ menu: { tea: 2, cake: 4 }, order: ["cake"] }, { menu: { tea: 2 }, order: [] }], want: "total",
  answer: py`
total = 0
for drink in order:
    total += menu[drink]`, hint: "Go through the order, not the menu. For each drink, open its drawer and add what's inside.",
});
B("py-dicts", "Core", "Names of the cheap ones", {
  prompt: "Make a list called cheap with the names of the drinks that cost less than limit, in menu order.", data: "menu: drinks and their prices. limit: a price.",
  inputs: { menu: { chai: 3, coffee: 5, water: 1 }, limit: 4 }, more: [{ menu: { chai: 3, coffee: 5 }, limit: 3 }, { menu: { cake: 9, tea: 2 }, limit: 10 }], want: "cheap",
  answer: py`
cheap = []
for drink in menu:
    if menu[drink] < limit:
        cheap.append(drink)`, hint: "Three different jobs: make a row, open a drawer, add to the row. Which bracket does each one take?",
});
B("py-dicts", "Core", "Everything goes up", {
  prompt: "Add rise to every price in the menu. Change the menu itself.", data: "menu: drinks and their prices. rise: how much more each one costs.",
  inputs: { menu: { chai: 3, coffee: 5 }, rise: 2 }, more: [{ menu: { tea: 2, cake: 4, soup: 7 }, rise: 1 }, { menu: { water: 1 }, rise: 10 }], want: "menu",
  answer: py`
for drink in menu:
    menu[drink] = menu[drink] + rise`, hint: "Square brackets open a drawer to look in it, and to put something new in it.",
});
B("py-dicts", "Core", "Mend it: count the votes", {
  prompt: "This should count the votes for each name. Python stops instead. One pair of brackets is wrong. Mend it.", data: "votes: one name for each vote.", bad: 1,
  inputs: { votes: ["Asha", "Ben", "Asha"] }, more: [{ votes: ["Cy"] }, { votes: ["Dee", "Dee", "Eli", "Dee"] }], want: "count",
  start: "count = []\nfor name in votes:\n    if name not in count:\n        count[name] = 0\n    count[name] = count[name] + 1\nprint(count)",
  answer: "count = {}\nfor name in votes:\n    if name not in count:\n        count[name] = 0\n    count[name] = count[name] + 1\nprint(count)", hint: "The counts are filed by name. Which bracket makes something with names on?",
});
B("py-range", "Warm-up", "Number the menu", {
  prompt: "Print each place's number and the drink there, one per line, starting from 0, like: 0 chai", data: "drinks: what's on the menu.",
  inputs: { drinks: ["chai", "coffee"] }, more: [{ drinks: ["cocoa", "tea", "soup"] }, { drinks: [] }],
  answer: py`
for i in range(len(drinks)):
    print(i, drinks[i])`, hint: "range and len are jobs. Then i is a number, so use it to pick one out of the row.",
});
B("py-range", "Core", "Mend it: call the queue", {
  prompt: "This should print each person's number and name, starting from 1. Two pairs of brackets are wrong. Mend them both.", data: "queue: names in order.", bad: 2,
  inputs: { queue: ["Asha", "Ben", "Cy"] }, more: [{ queue: ["Dee"] }, { queue: ["Eli", "Flo"] }],
  start: "for i in range[len(queue)]:\n    print(i + 1, queue(i))",
  answer: "for i in range(len(queue)):\n    print(i + 1, queue[i])", hint: "Say each one aloud. Is it doing a job, or picking one out of a row?",
});
B("py-range", "Core", "Two rows into drawers", {
  prompt: "The first food goes with the first price, the second with the second, and so on. Make a dictionary called menu that files each price under its food.", data: "foods and prices: two lists of the same length.",
  inputs: { foods: ["chai", "samosa"], prices: [3, 6] }, more: [{ foods: ["cake"], prices: [9] }, { foods: ["tea", "soup", "water"], prices: [2, 7, 1] }, { foods: [], prices: [] }], want: "menu",
  answer: py`
menu = {}
for i in range(len(foods)):
    menu[foods[i]] = prices[i]`, hint: "Start with empty drawers. The same number i picks the food from one row and its price from the other.",
});
B("py-nested", "Core", "What did each table order?", {
  prompt: "Print one line for every thing ordered, with the name first, like: Asha chai", data: "orders: each name goes with a list of what they asked for.",
  inputs: { orders: { Asha: ["chai", "cake"], Ben: ["soup"] } }, more: [{ orders: { Cy: ["tea", "tea"] } }, { orders: { Dee: [], Eli: ["water"] } }],
  answer: py`
for name in orders:
    for food in orders[name]:
        print(name, food)`, hint: "The outer loop hands you a name. Open that person's drawer, and there's a list inside to go through.",
});

const counts = {};
const LESSON_ORDER = [...new Set(tasks.map((t) => t.lesson))];
export const COURSE_TASKS = tasks.map((t) => { counts[t.lesson] = (counts[t.lesson] || 0) + 1; return { id: `${t.lesson}-task-${counts[t.lesson]}`, ...t }; })
  .sort((a, b) => LESSON_ORDER.indexOf(a.lesson) - LESSON_ORDER.indexOf(b.lesson)); // each lesson's tasks side by side, in the order they were written
