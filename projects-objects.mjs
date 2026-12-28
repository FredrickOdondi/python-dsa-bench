// Three more whole programs, built from the learner's own objects. Same format as projects.mjs, plus
//   has     in a case: what the learner's objects should hold at the end, as [class, { attribute: value }]
//   class   a rule: this class exists, has these methods, and hangs from this parent
const py = (s) => String.raw(s).replace(/^\n/, "").replace(/\s+$/, "");
const times = (n, w) => Array(n).fill(w);

// ---------- the pet ----------
const PET1 = py`
class Pet:
    def __init__(self, name):
        self.name = name
        self.food = 3`;
const PET3 = `${PET1}\n\n` + py`
    def feed(self):
        if self.food == 5:
            return self.name + " is full"
        self.food += 1
        return f"{self.name} has {self.food} food"

    def play(self):
        if self.food == 0:
            return self.name + " is too hungry to play"
        self.food -= 1
        return f"{self.name} has {self.food} food"`;
const PET4 = `${PET3}\n\n` + py`
    def __str__(self):
        return f"{self.name}, food {self.food} of 5"`;
const KINDS = py`
class Dog(Pet):
    def speak(self):
        return "Woof"

class Cat(Pet):
    def speak(self):
        return "Meow"`;
const HOUSE = `pets = [Dog("Rex"), Cat("Milo"), Dog("Bo")]`;
const pet = {
  id: "pet", title: "The hungry pet", file: "pet.py", line: "A pet that eats, plays, gets hungry and talks. Then a whole house of them.",
  intro: "Your first program built from your own objects. You write the blueprint, and the pet comes alive.",
  machine: "The machine looks inside your program for a Pet and builds it here. The bowl shows its food.",
  show: ["speak", "play", "bye"],
  steps: [
    {
      title: "Bring it to life", uses: ["py-objects"],
      ask: "Ask for a name and build a Pet with it. Every pet keeps its `name`, and starts with a `food` of 3. Then say it's here.",
      move: ["Start with the thing", "Before you write what a pet does, decide what a pet is. Two facts are enough today."],
      cases: [{ name: "Type Rex and Rex arrives, with 3 food", type: ["Rex"], say: [[1, "rex"]], has: [["Pet", { name: "Rex", food: 3 }]] }, { name: "It works for Milo too", type: ["Milo"], say: [[1, "milo"]], has: [["Pet", { name: "Milo", food: 3 }]] }],
      needs: [{ rule: "class", called: "Pet", does: ["__init__"], name: "There's a blueprint called `Pet`" }],
      nudge: "The name comes from outside, so it goes through the brackets. The food is always 3, so the blueprint can write it by itself.",
      shape: `class Pet:\n    def __init__(self, name):\n        self.name = ____\n        self.food = ____\n\npet = Pet(input("Name your pet: "))\nprint(pet.____, "is here")`,
      ref: `${PET1}\n\n` + py`
pet = Pet(input("Name your pet: "))
print(pet.name, "is here")`,
      alts: [`class Pet:\n    def __init__(self, name, food=3):\n        self.name = name\n        self.food = food\n\nname = input("? ")\np = Pet(name)\nprint(f"Hello, {p.name}!")`],
      bad: [[`class Pet:\n    def __init__(self, name):\n        name = name\n        self.food = 3\npet = Pet(input())\nprint("Rex Milo")`, "nothing called `name`"], [`name = input("Name? ")\nprint(name, "is here")`, "no class called `Pet`"], [`class Pet:\n    def __init__(self, name):\n        self.name = name\n        self.food = 0\npet = Pet(input())\nprint(pet.name)`, "should be 3"]],
    },
    {
      title: "Feed it", uses: ["py-self", "py-while"],
      ask: "Keep asking what to do until they type “bye”. When they type “feed”, the pet gets 1 more food. Say how much it has now.",
      move: ["Let the object do its own work", "The program hears “feed”. The pet knows what eating means. So the program only says `pet.feed()`."],
      cases: [{ name: "Feed once: 4 food", type: ["Rex", "feed", "bye"], say: [[2, "4"]], has: [["Pet", { name: "Rex", food: 4 }]] }, { name: "Feed twice: 5 food", type: ["Rex", "feed", "feed", "bye"], say: [[3, "5"]], has: [["Pet", { name: "Rex", food: 5 }]] }, { name: "“bye” straight away works", type: ["Rex", "bye"], has: [["Pet", { name: "Rex", food: 3 }]] }],
      needs: [{ rule: "class", called: "Pet", does: ["feed"], name: "The pet has a `feed` method" }],
      nudge: "Asking comes before the first check of the loop, and again at the end of every round. You did that in the till.",
      shape: `    def feed(self):\n        self.food = ____\n\npet = Pet(input("Name your pet: "))\nword = input("What now? ")\nwhile word != "bye":\n    if word == "feed":\n        pet.____()\n        print(pet.name, "has", pet.food, "food")\n    word = ____`,
      ref: `${PET1}\n\n` + py`
    def feed(self):
        self.food += 1

pet = Pet(input("Name your pet: "))
word = input("What now? ")
while word != "bye":
    if word == "feed":
        pet.feed()
        print(pet.name, "has", pet.food, "food")
    word = input("What now? ")`,
      alts: [`${PET1}\n    def feed(self):\n        self.food = self.food + 1\n        return self.food\n\nmine = Pet(input("Name? "))\nwhile True:\n    say = input("> ")\n    if say == "bye":\n        break\n    if say == "feed":\n        print("Food:", mine.feed())`],
      bad: [[`${PET1}\n    def feed(self):\n        food += 1\n\npet = Pet(input("Name? "))\nword = input("? ")\nwhile word != "bye":\n    pet.feed()\n    print(pet.food)\n    word = input("? ")`, "It crashed"], [`${PET1}\n    def feed(self):\n        self.food += 1\n\npet = Pet(input("Name? "))\nword = input("? ")\nwhile word != "bye":\n    pet.feed\n    print(pet.food)\n    word = input("? ")`, "should say “4”"]],
    },
    {
      title: "Hungry and full", uses: ["py-guard"],
      ask: "Add “play”: it uses up 1 food. At 0 the pet is too hungry to play, so say “hungry”. At 5 it can't eat any more, so say “full”.",
      move: ["The object keeps its own rules", "Food is never below 0 or above 5. If `feed` and `play` see to that, the rest of the program can't break it."],
      cases: [{ name: "Play once: 2 food left", type: ["Rex", "play", "bye"], say: [[2, "2"]], has: [["Pet", { name: "Rex", food: 2 }]] }, { name: "A full pet says “full” and stays at 5", type: ["Rex", "feed", "feed", "feed", "bye"], say: [[4, "full"]], has: [["Pet", { name: "Rex", food: 5 }]] }, { name: "An empty pet says “hungry” and stays at 0", type: ["Rex", "play", "play", "play", "play", "bye"], say: [[5, "hungry"]], not: [[4, "hungry"]], has: [["Pet", { name: "Rex", food: 0 }]] }],
      needs: [{ rule: "class", called: "Pet", does: ["feed", "play"], name: "The pet has `feed` and `play`" }],
      nudge: "Check first, change after. What does each method hand back when the answer is no?",
      shape: `    def play(self):\n        if self.food == ____:\n            return self.name + " is too hungry to play"\n        self.food -= 1\n        return f"{self.name} has {self.food} food"`,
      ref: `${PET3}\n\n` + py`
pet = Pet(input("Name your pet: "))
word = input("What now? ")
while word != "bye":
    if word == "feed":
        print(pet.feed())
    elif word == "play":
        print(pet.play())
    word = input("What now? ")`,
      alts: [`${PET1}\n    def feed(self):\n        if self.food < 5:\n            self.food += 1\n            print("Yum", self.food)\n        else:\n            print("I'm full")\n    def play(self):\n        if self.food > 0:\n            self.food -= 1\n            print("Fun!", self.food)\n        else:\n            print("Too hungry")\n\npet = Pet(input("Name? "))\nwhile (w := input("> ")) != "bye":\n    if w == "feed":\n        pet.feed()\n    if w == "play":\n        pet.play()`],
      bad: [[`${PET1}\n    def feed(self):\n        self.food += 1\n        if self.food > 5:\n            return "full"\n        return self.food\n    def play(self):\n        if self.food == 0:\n            return "hungry"\n        self.food -= 1\n        return self.food\n\npet = Pet(input("Name? "))\nword = input("? ")\nwhile word != "bye":\n    print(pet.feed() if word == "feed" else pet.play())\n    word = input("? ")`, "`food` on Rex should be 5. It's 6."]],
    },
    {
      title: "Show me", uses: ["py-dunder"],
      ask: "“look” should show the pet, like “Rex, food 3 of 5”. Make plain `print(pet)` do it.",
      move: ["Say it in one place", "How a pet looks as text belongs to the pet. Then every `print` in the program agrees."],
      cases: [{ name: "A new pet: “3 of 5”", type: ["Rex", "look", "bye"], say: [[2, "3 of 5"], [2, "rex"]] }, { name: "After playing: “2 of 5”", type: ["Milo", "play", "look", "bye"], say: [[3, "2 of 5"], [3, "milo"]] }],
      needs: [{ rule: "class", called: "Pet", does: ["__str__"], name: "The pet knows how to show itself" }],
      nudge: "Which method does `print` look for? It hands back the text. It doesn't print it.",
      shape: `    def ____(self):\n        return f"{self.name}, food {self.food} of 5"\n\n# ... in the loop:\n    elif word == "look":\n        print(pet)`,
      ref: `${PET4}\n\n` + py`
pet = Pet(input("Name your pet: "))
word = input("What now? ")
while word != "bye":
    if word == "feed":
        print(pet.feed())
    elif word == "play":
        print(pet.play())
    elif word == "look":
        print(pet)
    word = input("What now? ")`,
      alts: [`${PET3}\n    def __str__(self):\n        return self.name + " " + str(self.food) + " of 5"\n\npet = Pet(input("Name? "))\nwhile True:\n    w = input("> ")\n    if w == "bye":\n        break\n    print({"feed": pet.feed, "play": pet.play, "look": pet.__str__}[w]())`],
      bad: [[`${PET3}\n    def __str__(self):\n        print(self.name, self.food, "of 5")\n\npet = Pet(input("Name? "))\nw = input("> ")\nwhile w != "bye":\n    if w == "look":\n        print(pet)\n    else:\n        pet.play()\n    w = input("> ")`, "__str__ returned non-string"]],
    },
    {
      title: "Dogs and cats", uses: ["py-is", "py-alike"],
      ask: "After the name, ask “Dog or cat?”. When they type “speak”, a dog says Woof and a cat says Meow. In every other way they're the same.",
      move: ["Write only the difference", "Dogs and cats share everything you've written so far. Hang both from Pet, and each needs one short method."],
      cases: [{ name: "A dog says “Woof”", type: ["Rex", "dog", "speak", "bye"], say: [[3, "woof"]], not: [[3, "meow"]], has: [["Dog", { name: "Rex" }]] }, { name: "A cat says “Meow”", type: ["Milo", "cat", "speak", "bye"], say: [[3, "meow"]], not: [[3, "woof"]], has: [["Cat", { name: "Milo" }]] }, { name: "A cat still plays and eats", type: ["Milo", "cat", "play", "play", "feed", "bye"], say: [[5, "2"]], has: [["Cat", { name: "Milo", food: 2 }]] }],
      needs: [{ rule: "class", called: "Dog", from: "Pet", does: ["speak"], not: ["feed", "play"], name: "`Dog` is a kind of `Pet`, and copies nothing" }, { rule: "class", called: "Cat", from: "Pet", does: ["speak"], not: ["feed", "play"], name: "`Cat` is too" }],
      nudge: "Choose the blueprint once, at the start. After that, nobody needs to ask which kind it is.",
      shape: `class Dog(____):\n    def speak(self):\n        return "Woof"\n\nname = input("Name your pet: ")\nif input("Dog or cat? ") == "dog":\n    pet = ____(name)\nelse:\n    pet = Cat(name)\n\n# ... in the loop:\n    elif word == "speak":\n        print(pet.speak())`,
      ref: `${PET4}\n\n${KINDS}\n\n` + py`
name = input("Name your pet: ")
if input("Dog or cat? ") == "dog":
    pet = Dog(name)
else:
    pet = Cat(name)
word = input("What now? ")
while word != "bye":
    if word == "feed":
        print(pet.feed())
    elif word == "play":
        print(pet.play())
    elif word == "look":
        print(pet)
    elif word == "speak":
        print(pet.speak())
    word = input("What now? ")`,
      alts: [`${PET4}\n    def speak(self):\n        return "..."\n\n${KINDS}\n\nname = input("Name? ")\npet = {"dog": Dog, "cat": Cat}[input("Kind? ")](name)\nwhile True:\n    w = input("> ")\n    if w == "bye":\n        break\n    if w in ["feed", "play", "speak"]:\n        print(getattr(pet, w)())`],
      bad: [[`${PET4}\n\nclass Dog:\n    def speak(self):\n        return "Woof"\nclass Cat(Pet):\n    def speak(self):\n        return "Meow"\n\nname = input()\npet = Dog(name) if input() == "dog" else Cat(name)\nw = input()\nwhile w != "bye":\n    print(pet.speak() if w == "speak" else pet.play() if w == "play" else pet.feed())\n    w = input()`, "should be a kind of `Pet`"], [`${PET4}\n\n${KINDS}\n\nname = input()\npet = Dog(name)\ninput()\nw = input()\nwhile w != "bye":\n    print(pet.speak() if w == "speak" else pet.play() if w == "play" else pet.feed())\n    w = input()`, "should say “meow”"]],
    },
    {
      title: "A full house", uses: ["py-has", "py-loops"], given: HOUSE,
      ask: "Three pets live here now, so stop asking for a name and a kind. Whatever somebody types, every pet does it.",
      move: ["Many is one, in a loop", "Each pet already knows how to eat, play and speak. To look after three, or thirty, you only need to go round them."],
      cases: [{ name: "“speak”: you hear a dog and a cat", type: ["speak", "bye"], say: [[1, "woof"], [1, "meow"]] }, { name: "“play”: all three use up 1 food", type: ["play", "bye"], has: [["Dog", { name: "Rex", food: 2 }], ["Cat", { name: "Milo", food: 2 }], ["Dog", { name: "Bo", food: 2 }]] }, { name: "“look” shows all three", type: ["feed", "look", "bye"], say: [[2, "rex, food 4|rex 4"], [2, "milo, food 4|milo 4"], [2, "bo, food 4|bo 4"]] }],
      nudge: "Where does the loop over the pets go: around the asking, or inside it, after each word?",
      shape: `${HOUSE}\nword = input("What now? ")\nwhile word != "bye":\n    for pet in ____:\n        if word == "feed":\n            print(pet.feed())\n        # ... and the others\n    word = input("What now? ")`,
      ref: `${PET4}\n\n${KINDS}\n\n${HOUSE}\n` + py`
word = input("What now? ")
while word != "bye":
    for pet in pets:
        if word == "feed":
            print(pet.feed())
        elif word == "play":
            print(pet.play())
        elif word == "look":
            print(pet)
        elif word == "speak":
            print(pet.name, "says", pet.speak())
    word = input("What now? ")`,
      alts: [`${PET4}\n\n${KINDS}\n\n${HOUSE}\ndef all_do(word):\n    for p in pets:\n        print(p if word == "look" else getattr(p, word)())\nw = input("> ")\nwhile w != "bye":\n    all_do(w)\n    w = input("> ")`],
      bad: [[`${PET4}\n\n${KINDS}\n\n${HOUSE}\nw = input("> ")\nwhile w != "bye":\n    for pet in pets:\n        if w == "speak":\n            print(pet.speak())\n        elif w == "look":\n            print(pet)\n    pet.play() if w == "play" else pet.feed()\n    w = input("> ")`, "`food` on Rex should be 2. It's 3."]],
    },
  ],
  own: ["Add a third kind of pet. How few lines does it take?", "Give every pet an age that goes up by 1 each time it plays.", "Let them type a name to choose which pet to feed.", "Give a Puppy that is a kind of Dog, and says “Woof” twice, with `super()`.", "Print a warning when any pet in the house has 0 food."],
};

// ---------- the bank ----------
const ACC1 = py`
class Account:
    def __init__(self, owner):
        self.owner = owner
        self.balance = 0

    def put(self, amount):
        self.balance += amount`;
const ACC2 = `${ACC1}\n\n` + py`
    def take(self, amount):
        if amount > self.balance:
            return False
        self.balance -= amount
        return True`;
const ACC4 = py`
class Account:
    def __init__(self, owner):
        self.owner = owner
        self.balance = 0
        self.history = []

    def put(self, amount):
        self.balance += amount
        self.history.append(f"in {amount}")

    def take(self, amount):
        if amount > self.balance:
            return False
        self.balance -= amount
        self.history.append(f"out {amount}")
        return True`;
const ACC5 = `${ACC4}\n\n` + `    def send(self, other, amount):
        if not self.take(amount):
            return False
        other.put(amount)
        return True`;
const FIND = py`
accounts = {}

def find(name):
    if name not in accounts:
        accounts[name] = Account(name)
    return accounts[name]`;
const FIND6 = py`
accounts = {}

def find(name):
    if name not in accounts:
        kind = input("Normal or savings? ")
        accounts[name] = Savings(name) if kind == "savings" else Account(name)
    return accounts[name]`;
const LOOP5 = py`
name = input("Whose account? ")
while name != "stop":
    account = find(name)
    word = input("put, take, send or show? ")
    if word == "show":
        for line in account.history:
            print(line)
    elif word == "send":
        other = find(input("To whom? "))
        if not account.send(other, int(input("How much? "))):
            print("Not enough money")
    else:
        amount = int(input("How much? "))
        if word == "put":
            account.put(amount)
        elif not account.take(amount):
            print("Not enough money")
    print(account.owner, "has", account.balance)
    name = input("Whose account? ")`;
const bank = {
  id: "bank", title: "The little bank", file: "bank.py", line: "Accounts that guard their own money, keep a history and send to each other.",
  intro: "A bank where no shilling is ever lost. Every account is an object that looks after itself.",
  machine: "Every Account in your program gets a tray in front of the bank. The coins and the number are its real balance.",
  show: ["Asha", "savings", "put", "50", "Ben", "normal", "put", "30", "Cy", "savings", "put", "120", "stop"],
  steps: [
    {
      title: "Open an account", uses: ["py-objects", "py-kinds"],
      ask: "Ask for a name and how much to put in. Build an Account: it keeps its `owner` and a `balance` that starts at 0. Use a method called `put` to add the money, then say what's there.",
      move: ["One way in", "The balance starts at 0 and only `put` adds to it. If the number is ever wrong, you know where to look."],
      cases: [{ name: "Asha puts in 50", type: ["Asha", "50"], say: [[2, "50"]], has: [["Account", { owner: "Asha", balance: 50 }]] }, { name: "Ben puts in 5", type: ["Ben", "5"], say: [[2, "5"]], has: [["Account", { owner: "Ben", balance: 5 }]] }],
      needs: [{ rule: "class", called: "Account", does: ["put"], name: "There's an `Account` that can `put`" }],
      nudge: "What people type is text. What does it have to become before you can add it to a balance?",
      shape: `class Account:\n    def __init__(self, owner):\n        self.owner = owner\n        self.balance = ____\n\n    def put(self, amount):\n        self.balance += ____\n\naccount = Account(input("Your name? "))\naccount.put(____(input("How much? ")))\nprint(account.owner, "has", account.balance)`,
      ref: `${ACC1}\n\n` + py`
account = Account(input("Your name? "))
account.put(int(input("How much? ")))
print(account.owner, "has", account.balance)`,
      alts: [`class Account:\n    def __init__(self, owner, balance=0):\n        self.owner = owner\n        self.balance = balance\n    def put(self, amount):\n        self.balance = self.balance + amount\n        return self.balance\n\nwho = input("Name: ")\nn = int(input("Amount: "))\na = Account(who)\nprint(f"{who}: {a.put(n)} shillings")`],
      bad: [[`${ACC1}\n\naccount = Account(input("Name? "))\naccount.put(input("How much? "))\nprint(account.balance)`, "It crashed. TypeError"], [`class Account:\n    def __init__(self, owner):\n        self.owner = owner\n        self.balance = 0\n    def put(self, amount):\n        balance = self.balance + amount\n        print(balance)\n\na = Account(input())\na.put(int(input()))`, "`balance` on Asha should be 50. It's 0."]],
    },
    {
      title: "Take some out", uses: ["py-guard", "py-while"],
      ask: "After the name, keep asking “put, take or bye?”, and then how much. Nobody can take more than they have: say “Not enough” and leave the money alone.",
      move: ["Yes or no, handed back", "Let `take` return True or False. The account decides. The program outside only passes on the news."],
      cases: [{ name: "Put 50, take 20: 30 left", type: ["Asha", "put", "50", "take", "20", "bye"], say: [[5, "30"]], has: [["Account", { owner: "Asha", balance: 30 }]] }, { name: "Take 80 out of 50: “Not enough”, and still 50", type: ["Asha", "put", "50", "take", "80", "bye"], say: [[5, "not enough"]], has: [["Account", { owner: "Asha", balance: 50 }]] }, { name: "Taking all of it is fine", type: ["Asha", "put", "50", "take", "50", "bye"], say: [[5, "0"]], not: [[5, "not enough"]], has: [["Account", { owner: "Asha", balance: 0 }]] }],
      needs: [{ rule: "class", called: "Account", does: ["put", "take"], name: "The account has `take`, with the guard inside" }],
      nudge: "Try the three cases with a pencil: less than the balance, more, and exactly the same. Which sign gets all three right?",
      shape: `    def take(self, amount):\n        if amount ____ self.balance:\n            return False\n        self.balance -= amount\n        return ____\n\n# ... in the loop:\n    elif not account.take(amount):\n        print("Not enough money")`,
      ref: `${ACC2}\n\n` + py`
account = Account(input("Your name? "))
word = input("put, take or bye? ")
while word != "bye":
    amount = int(input("How much? "))
    if word == "put":
        account.put(amount)
    elif not account.take(amount):
        print("Not enough money")
    print(account.owner, "has", account.balance)
    word = input("put, take or bye? ")`,
      alts: [`${ACC1}\n    def take(self, amount):\n        ok = self.balance >= amount\n        if ok:\n            self.balance -= amount\n        return ok\n\na = Account(input("Name? "))\nwhile True:\n    w = input("put/take/bye ")\n    if w == "bye":\n        break\n    n = int(input("n "))\n    if w == "put":\n        a.put(n)\n    elif w == "take" and not a.take(n):\n        print("Sorry, not enough")\n    print("Balance", a.balance)`],
      bad: [[`${ACC1}\n    def take(self, amount):\n        if amount >= self.balance:\n            return False\n        self.balance -= amount\n        return True\n\na = Account(input())\nw = input()\nwhile w != "bye":\n    n = int(input())\n    if w == "put":\n        a.put(n)\n    elif not a.take(n):\n        print("Not enough")\n    print(a.balance)\n    w = input()`, "should say “0”"], [`${ACC1}\n    def take(self, amount):\n        self.balance -= amount\n        return self.balance >= 0\n\na = Account(input())\nw = input()\nwhile w != "bye":\n    n = int(input())\n    if w == "put":\n        a.put(n)\n    elif not a.take(n):\n        print("Not enough")\n    print(a.balance)\n    w = input()`, "It's -30."]],
    },
    {
      title: "More than one customer", uses: ["py-dicts", "py-functions"],
      ask: "Now start each round with “Whose account?”. A new name gets a new account. A name you've seen before gets the same account back. “stop” closes the bank.",
      move: ["A name for finding, an object for doing", "Keep the accounts in a dictionary: the name is how you find one, and the object does the rest. Put the finding in a function."],
      cases: [{ name: "Asha and Ben each have their own money", type: ["Asha", "put", "50", "Ben", "put", "30", "stop"], has: [["Account", { owner: "Asha", balance: 50 }], ["Account", { owner: "Ben", balance: 30 }]] }, { name: "Asha comes back and her money is still there", type: ["Asha", "put", "50", "Ben", "put", "30", "Asha", "take", "20", "stop"], say: [[9, "30"]], has: [["Account", { owner: "Asha", balance: 30 }], ["Account", { owner: "Ben", balance: 30 }]] }],
      nudge: "What's the difference between a name that's in the dictionary and one that isn't? Only one of them needs a new account.",
      shape: `accounts = {}\n\ndef find(name):\n    if name not in ____:\n        accounts[name] = Account(name)\n    return accounts[____]\n\nname = input("Whose account? ")\nwhile name != "stop":\n    account = find(name)\n    # ... put or take, as before\n    name = input("Whose account? ")`,
      ref: `${ACC2}\n\n${FIND}\n\n` + py`
name = input("Whose account? ")
while name != "stop":
    account = find(name)
    word = input("put or take? ")
    amount = int(input("How much? "))
    if word == "put":
        account.put(amount)
    elif not account.take(amount):
        print("Not enough money")
    print(account.owner, "has", account.balance)
    name = input("Whose account? ")`,
      alts: [`${ACC2}\n\npeople = []\nwhile (name := input("Who? ")) != "stop":\n    found = None\n    for a in people:\n        if a.owner == name:\n            found = a\n    if found is None:\n        found = Account(name)\n        people.append(found)\n    if input("put or take? ") == "put":\n        found.put(int(input("? ")))\n    elif not found.take(int(input("? "))):\n        print("Not enough")\n    print(found.balance)`],
      bad: [[`${ACC2}\n\naccounts = {}\nname = input("Who? ")\nwhile name != "stop":\n    accounts[name] = Account(name)\n    a = accounts[name]\n    w = input("? ")\n    n = int(input("? "))\n    if w == "put":\n        a.put(n)\n    elif not a.take(n):\n        print("Not enough")\n    print(a.balance)\n    name = input("Who? ")`, "should say “30”"]],
    },
    {
      title: "Remember everything", uses: ["py-shared", "py-build"],
      ask: "Customers want to see what happened. Each account keeps a list of what went in and out, and “show” prints it. A refused “take” isn't on the list, because nothing happened.",
      move: ["Write it where it happens", "The same method that changes the balance writes the line. Then the list and the money can't disagree."],
      cases: [{ name: "“show” prints 50 in and 20 out", type: ["Asha", "put", "50", "Asha", "take", "20", "Asha", "show", "stop"], say: [[8, "50"], [8, "20"]] }, { name: "Ben's list doesn't show Asha's money", type: ["Asha", "put", "50", "Ben", "show", "stop"], not: [[5, "50"]] }, { name: "A refused “take” isn't on the list", type: ["Asha", "put", "10", "Asha", "take", "90", "Asha", "show", "stop"], say: [[8, "10"]], not: [[8, "90"]] }],
      nudge: "Every account needs a list of its own. Where do you make it, so they don't all share one?",
      shape: `    def __init__(self, owner):\n        self.owner = owner\n        self.balance = 0\n        self.history = ____\n\n    def put(self, amount):\n        self.balance += amount\n        self.history.____(f"in {amount}")\n\n# ... in the loop:\n    if word == "show":\n        for line in account.history:\n            print(line)`,
      ref: `${ACC4}\n\n${FIND}\n\n` + py`
name = input("Whose account? ")
while name != "stop":
    account = find(name)
    word = input("put, take or show? ")
    if word == "show":
        for line in account.history:
            print(line)
    else:
        amount = int(input("How much? "))
        if word == "put":
            account.put(amount)
        elif not account.take(amount):
            print("Not enough money")
    print(account.owner, "has", account.balance)
    name = input("Whose account? ")`,
      alts: [`class Account:\n    def __init__(self, owner):\n        self.owner, self.balance, self.moves = owner, 0, []\n    def put(self, n):\n        self.balance += n\n        self.moves.append(n)\n    def take(self, n):\n        if n > self.balance:\n            return False\n        self.balance -= n\n        self.moves.append(-n)\n        return True\n\nbook = {}\nwhile (name := input("Who? ")) != "stop":\n    a = book.setdefault(name, Account(name))\n    w = input("? ")\n    if w == "show":\n        for m in a.moves:\n            print("in" if m > 0 else "out", abs(m))\n    elif w == "put":\n        a.put(int(input("? ")))\n    elif not a.take(int(input("? "))):\n        print("Not enough")`],
      bad: [[`${ACC4.replace("        self.history = []\n", "").replace("class Account:\n", "class Account:\n    history = []\n")}\n\n${FIND}\n\nname = input()\nwhile name != "stop":\n    a = find(name)\n    w = input()\n    if w == "show":\n        for line in a.history:\n            print(line)\n    elif w == "put":\n        a.put(int(input()))\n    else:\n        a.take(int(input()))\n    name = input()`, "shouldn't say “50”"]],
    },
    {
      title: "Send it to a friend", uses: ["py-self", "py-has"],
      ask: "Add “send”. Ask to whom, then how much. The money leaves one account and arrives in the other. If there isn't enough, nothing moves at all.",
      move: ["Build from what already works", "`take` already checks and `put` already adds. Sending is one of each. Don't touch a balance yourself."],
      cases: [{ name: "Asha sends Ben 20: she has 30, he has 20", type: ["Asha", "put", "50", "Asha", "send", "Ben", "20", "stop"], has: [["Account", { owner: "Asha", balance: 30 }], ["Account", { owner: "Ben", balance: 20 }]] }, { name: "Not enough: nobody's money changes", type: ["Ben", "put", "5", "Asha", "put", "50", "Asha", "send", "Ben", "80", "stop"], say: [[10, "not enough"]], has: [["Account", { owner: "Asha", balance: 50 }], ["Account", { owner: "Ben", balance: 5 }]] }],
      needs: [{ rule: "class", called: "Account", does: ["put", "take", "send"], name: "An account can `send`" }],
      nudge: "Two accounts are involved. One is `self`. Where does the other one come from?",
      shape: `    def send(self, other, amount):\n        if not self.____(amount):\n            return False\n        other.____(amount)\n        return True\n\n# ... in the loop:\n    elif word == "send":\n        other = find(input("To whom? "))\n        if not account.send(other, int(input("How much? "))):\n            print("Not enough money")`,
      ref: `${ACC5}\n\n${FIND}\n\n${LOOP5}`,
      alts: [`${ACC4}\n    def send(self, to, n):\n        ok = self.take(n)\n        if ok:\n            to.put(n)\n        return ok\n\n${FIND}\n\nname = input("Who? ")\nwhile name != "stop":\n    a = find(name)\n    w = input("? ")\n    to = find(input("To? ")) if w == "send" else None\n    if w != "show":\n        n = int(input("? "))\n        ok = a.send(to, n) if to else a.take(n) if w == "take" else (a.put(n), True)[1]\n        if not ok:\n            print("Not enough")\n    name = input("Who? ")`],
      bad: [[`${ACC4}\n    def send(self, other, amount):\n        other.put(amount)\n        return self.take(amount)\n\n${FIND}\n\n${LOOP5}`, "`balance` on Ben should be 5. It's 85."]],
    },
    {
      title: "Savings accounts", uses: ["py-super"],
      ask: "When a name is new, ask “Normal or savings?”. A savings account adds a gift: 1 extra for every 10 you put in. Everything else is the same.",
      move: ["Add, don't copy", "Savings changes one thing about one method. Let `super()` do the usual work, and give it a slightly bigger number."],
      cases: [{ name: "Savings: put in 50, get 55", type: ["Asha", "savings", "put", "50", "stop"], say: [[4, "55"]], has: [["Savings", { owner: "Asha", balance: 55 }]] }, { name: "Normal: 50 is 50", type: ["Ben", "normal", "put", "50", "stop"], say: [[4, "50"]], has: [["Account", { owner: "Ben", balance: 50 }]] }, { name: "Savings still says “Not enough”", type: ["Asha", "savings", "put", "50", "Asha", "take", "60", "stop"], say: [[7, "not enough"]], has: [["Savings", { owner: "Asha", balance: 55 }]] }],
      needs: [{ rule: "class", called: "Savings", from: "Account", does: ["put"], not: ["take", "send"], super: true, name: "`Savings` is a kind of `Account` and only changes `put`" }],
      nudge: "How many tens are in 57? `//` tells you. That's the gift.",
      shape: `class Savings(____):\n    def put(self, amount):\n        gift = amount // ____\n        super().put(amount + gift)`,
      ref: `${ACC5}\n\n` + py`
class Savings(Account):
    def put(self, amount):
        gift = amount // 10
        super().put(amount + gift)` + `\n\n${FIND6}\n\n${LOOP5}`,
      alts: [`${ACC5}\n\nclass Savings(Account):\n    def put(self, amount):\n        super().put(amount)\n        self.balance += amount // 10\n\n${FIND6}\n\n${LOOP5}`],
      bad: [[`${ACC5}\n\nclass Savings(Account):\n    def put(self, amount):\n        self.balance += amount + amount // 10\n\n${FIND6}\n\n${LOOP5}`, "Use `super()`"], [`${ACC5}\n\nclass Savings(Account):\n    def put(self, amount):\n        super().put(amount + amount / 10)\n\n${FIND6}\n\n${LOOP5}`, null]],
    },
  ],
  own: ["Print a list of everybody and what they have.", "Refuse amounts below 0. What could somebody do today with “put” and -50?", "Add a Student account that can take at most 20 at a time.", "Give each account a secret number and ask for it before “take”.", "Add up all the money in the bank. Sending should never change that total."],
};

// ---------- the rover ----------
const MAP = py`
MAP = [
    ".......",
    "..#..*.",
    ".*##...",
    "....#..",
    "..#...*",
]`;
const MOVES = `MOVES = {"up": (-1, 0), "down": (1, 0), "left": (0, -1), "right": (0, 1)}`;
const rover = {
  id: "rover", title: "The rover", file: "rover.py", line: "Drive a rover round a map of rocks, pick up crystals, and find the way home.",
  intro: "A rover has landed on a red planet, in the top left square. It does exactly what your program tells it.",
  machine: "The machine follows your Rover's `row` and `col`, step by step. Rocks and crystals come from the MAP in your program.",
  show: ["down", "down", "right", "up", "up", ...times(4, "right"), "stop"],
  steps: [
    {
      title: "The first step", uses: ["py-objects", "py-grids"],
      ask: "Build a Rover that keeps its `row` and `col`. Both start at 0. Ask which way once. “right” adds 1 to col, and “down” adds 1 to row. Say where it is, like “row 0 col 1”.",
      move: ["Two numbers are a place", "Rows count down, columns count across. Get this straight on paper first, because everybody mixes them up."],
      cases: [{ name: "“right” takes it to row 0, col 1", type: ["right"], say: [[1, "col 1"]], has: [["Rover", { row: 0, col: 1 }]] }, { name: "“down” takes it to row 1, col 0", type: ["down"], say: [[1, "row 1"]], has: [["Rover", { row: 1, col: 0 }]] }],
      needs: [{ rule: "class", called: "Rover", does: ["move"], name: "There's a `Rover` that can `move`" }],
      nudge: "Draw a small grid and put your finger on the corner. Move it right. Which of the two numbers changed?",
      shape: `class Rover:\n    def __init__(self):\n        self.row = ____\n        self.col = ____\n\n    def move(self, way):\n        if way == "right":\n            self.____ += 1\n        elif way == "down":\n            self.____ += 1\n\nrover = Rover()\nrover.move(input("Which way? "))\nprint("row", rover.row, "col", rover.col)`,
      ref: py`
class Rover:
    def __init__(self):
        self.row = 0
        self.col = 0

    def move(self, way):
        if way == "right":
            self.col += 1
        elif way == "down":
            self.row += 1

rover = Rover()
rover.move(input("Which way? "))
print("row", rover.row, "col", rover.col)`,
      alts: [`class Rover:\n    def __init__(self):\n        self.row, self.col = 0, 0\n    def move(self, way):\n        self.col += way == "right"\n        self.row += way == "down"\n\nr = Rover()\nr.move(input("? "))\nprint(f"Now at row {r.row} col {r.col}")`],
      bad: [[`class Rover:\n    def __init__(self):\n        self.row = 0\n        self.col = 0\n    def move(self, way):\n        if way == "right":\n            self.row += 1\n        else:\n            self.col += 1\n\nr = Rover()\nr.move(input("? "))\nprint("row", r.row, "col", r.col)`, "should say “col 1”"]],
    },
    {
      title: "Keep driving", uses: ["py-dicts", "py-while"],
      tool: { name: "a pair in a dictionary", say: "A dictionary can hold a pair of numbers for each word. `a, b = pair` unties the pair into two names.", code: `STEPS = {"up": (-1, 0), "right": (0, 1)}\ndown, across = STEPS["right"]\nprint(down, across)`, type: [] },
      ask: "Keep asking until they type “stop”, and learn “up” and “left” too. If somebody types a word you don't know, stay where you are.",
      move: ["Turn ifs into facts", "Four ways could be four branches. Or they're four facts in a dictionary, and one line of work."],
      cases: [{ name: "right, right, down: row 1, col 2", type: ["right", "right", "down", "stop"], say: [[3, "row 1"], [3, "col 2"]], has: [["Rover", { row: 1, col: 2 }]] }, { name: "“up” and “left” bring it back", type: ["down", "right", "up", "left", "stop"], has: [["Rover", { row: 0, col: 0 }]] }, { name: "“fly” does nothing, and doesn't crash", type: ["fly", "right", "stop"], has: [["Rover", { row: 0, col: 1 }]] }],
      nudge: "“up” means row minus 1 and col plus 0. Write all four down like that and look at the pattern.",
      shape: `${MOVES}\n\n    def move(self, way):\n        if way in MOVES:\n            down, across = MOVES[____]\n            self.row += down\n            self.col += ____`,
      ref: `${MOVES}\n\n` + py`
class Rover:
    def __init__(self):
        self.row = 0
        self.col = 0

    def move(self, way):
        if way in MOVES:
            down, across = MOVES[way]
            self.row += down
            self.col += across

rover = Rover()
way = input("Which way? ")
while way != "stop":
    rover.move(way)
    print("row", rover.row, "col", rover.col)
    way = input("Which way? ")`,
      alts: [`class Rover:\n    def __init__(self):\n        self.row = 0\n        self.col = 0\n    def move(self, way):\n        if way == "right":\n            self.col += 1\n        elif way == "left":\n            self.col -= 1\n        elif way == "down":\n            self.row += 1\n        elif way == "up":\n            self.row -= 1\n\nr = Rover()\nwhile (w := input("? ")) != "stop":\n    r.move(w)\n    print("row", r.row, "col", r.col)`],
      bad: [[`${MOVES}\nclass Rover:\n    def __init__(self):\n        self.row = 0\n        self.col = 0\n    def move(self, way):\n        down, across = MOVES[way]\n        self.row += down\n        self.col += across\n\nr = Rover()\nw = input()\nwhile w != "stop":\n    r.move(w)\n    print("row", r.row, "col", r.col)\n    w = input()`, "KeyError"]],
    },
    {
      title: "Rocks and edges", uses: ["py-grids", "py-guard"], given: MAP,
      ask: "Here's the map. “#” is a rock. The rover can't drive into a rock or off the map: say “blocked” and stay put.",
      move: ["Look before you leap", "Work out where the rover would land. Check that square. Only then move. Moving first and jumping back is how rovers get lost."],
      cases: [{ name: "A rock below: “blocked”, and it stays", type: ["right", "right", "down", "stop"], say: [[3, "blocked"]], not: [[2, "blocked"]], has: [["Rover", { row: 0, col: 2 }]] }, { name: "It can't leave at the top", type: ["up", "right", "stop"], say: [[1, "blocked"]], has: [["Rover", { row: 0, col: 1 }]] }, { name: "It can't leave on the right", type: [...times(7, "right"), "stop"], say: [[7, "blocked"]], not: [[6, "blocked"]], has: [["Rover", { row: 0, col: 6 }]] }, { name: "It can't leave at the bottom", type: [...times(5, "down"), "stop"], say: [[5, "blocked"]], has: [["Rover", { row: 4, col: 0 }]] }],
      nudge: "Python lets you ask for row -1: it's the last row! So check the numbers before you look at the map.",
      shape: `            row = self.row + down\n            col = self.col + across\n            if not (0 <= row < len(MAP) and 0 <= col < len(MAP[0])):\n                return "blocked"\n            if MAP[row][col] == ____:\n                return "blocked"\n            self.row, self.col = ____, ____`,
      ref: `${MAP}\n${MOVES}\n\n` + py`
class Rover:
    def __init__(self):
        self.row = 0
        self.col = 0

    def move(self, way):
        if way not in MOVES:
            return "I don't know that way"
        down, across = MOVES[way]
        row = self.row + down
        col = self.col + across
        if not (0 <= row < len(MAP) and 0 <= col < len(MAP[0])):
            return "blocked"
        if MAP[row][col] == "#":
            return "blocked"
        self.row, self.col = row, col
        return f"row {row} col {col}"

rover = Rover()
way = input("Which way? ")
while way != "stop":
    print(rover.move(way))
    way = input("Which way? ")`,
      alts: [`${MAP}\n${MOVES}\nclass Rover:\n    def __init__(self):\n        self.row = 0\n        self.col = 0\n    def free(self, r, c):\n        return r in range(5) and c in range(7) and MAP[r][c] != "#"\n    def move(self, way):\n        r, c = MOVES[way]\n        if self.free(self.row + r, self.col + c):\n            self.row += r\n            self.col += c\n        else:\n            print("blocked!")\n\nr = Rover()\nw = input("? ")\nwhile w != "stop":\n    r.move(w)\n    w = input("? ")`],
      bad: [[`${MAP}\n${MOVES}\nclass Rover:\n    def __init__(self):\n        self.row = 0\n        self.col = 0\n    def move(self, way):\n        r, c = MOVES[way]\n        if MAP[self.row + r][self.col + c] == "#":\n            print("blocked")\n        else:\n            self.row += r\n            self.col += c\n\nr = Rover()\nw = input()\nwhile w != "stop":\n    r.move(w)\n    w = input()`, "After “up” it should say “blocked”"]],
    },
    {
      title: "Pick up crystals", uses: ["py-lists", "py-self"],
      ask: "“*” is a crystal. When the rover drives onto one, say “crystal” and add 1 to its `crystals`. Each crystal can only be picked up once.",
      move: ["Remember where you've been", "The map never changes, so the rover has to remember which squares it has already emptied."],
      cases: [{ name: "Down, down, right: 1 crystal", type: ["down", "down", "right", "stop"], say: [[3, "crystal"]], has: [["Rover", { crystals: 1, row: 2, col: 1 }]] }, { name: "Driving over the same square again finds nothing", type: ["down", "down", "right", "left", "right", "stop"], has: [["Rover", { crystals: 1 }]] }, { name: "Two different crystals are 2", type: ["down", "down", "right", "up", "up", ...times(4, "right"), "down", "stop"], say: [[10, "crystal"]], has: [["Rover", { crystals: 2 }]] }],
      nudge: "Keep a list of squares you've emptied. A square is a pair: `(row, col)`. How do you ask if a pair is already in the list?",
      shape: `        self.crystals = 0\n        self.emptied = []\n\n# ... at the end of move, after it has moved:\n        here = (row, col)\n        if MAP[row][col] == "*" and here not in ____:\n            self.emptied.append(____)\n            self.crystals += 1\n            return "You found a crystal!"`,
      ref: `${MAP}\n${MOVES}\n\n` + py`
class Rover:
    def __init__(self):
        self.row = 0
        self.col = 0
        self.crystals = 0
        self.emptied = []

    def move(self, way):
        if way not in MOVES:
            return "I don't know that way"
        down, across = MOVES[way]
        row = self.row + down
        col = self.col + across
        if not (0 <= row < len(MAP) and 0 <= col < len(MAP[0])):
            return "blocked"
        if MAP[row][col] == "#":
            return "blocked"
        self.row, self.col = row, col
        if MAP[row][col] == "*" and (row, col) not in self.emptied:
            self.emptied.append((row, col))
            self.crystals += 1
            return "You found a crystal!"
        return f"row {row} col {col}"

rover = Rover()
way = input("Which way? ")
while way != "stop":
    print(rover.move(way))
    way = input("Which way? ")
print("Crystals:", rover.crystals)`,
      alts: [`${MAP}\nMAP = [list(line) for line in MAP]\n${MOVES}\nclass Rover:\n    def __init__(self):\n        self.row = self.col = self.crystals = 0\n    def move(self, way):\n        r, c = self.row + MOVES[way][0], self.col + MOVES[way][1]\n        if r < 0 or c < 0 or r > 4 or c > 6 or MAP[r][c] == "#":\n            return "blocked"\n        self.row, self.col = r, c\n        if MAP[r][c] == "*":\n            MAP[r][c] = "."\n            self.crystals += 1\n            return "crystal"\n        return "ok"\n\nr = Rover()\nwhile (w := input("? ")) != "stop":\n    print(r.move(w))`],
      bad: [[`${MAP}\n${MOVES}\nclass Rover:\n    def __init__(self):\n        self.row = self.col = self.crystals = 0\n    def move(self, way):\n        r, c = self.row + MOVES[way][0], self.col + MOVES[way][1]\n        if r < 0 or c < 0 or r > 4 or c > 6 or MAP[r][c] == "#":\n            return "blocked"\n        self.row, self.col = r, c\n        if MAP[r][c] == "*":\n            self.crystals += 1\n            return "crystal"\n        return "ok"\n\nr = Rover()\nw = input()\nwhile w != "stop":\n    print(r.move(w))\n    w = input()`, "`crystals` on the rover should be 1. It's 2."]],
    },
    {
      title: "Go back one", uses: ["py-lists"],
      ask: "Drivers make mistakes. “back” takes the rover to the square it was on before. Type it again and it goes back one more. At the start, there's nothing to go back to, so it stays.",
      move: ["Leave breadcrumbs", "Before every move, put the square you're leaving on a pile. To go back, take the top one off."],
      cases: [{ name: "Right, down, back: row 0, col 1", type: ["right", "down", "back", "stop"], has: [["Rover", { row: 0, col: 1 }]] }, { name: "Back twice: home", type: ["right", "down", "back", "back", "stop"], has: [["Rover", { row: 0, col: 0 }]] }, { name: "“back” at the start doesn't crash", type: ["back", "right", "stop"], has: [["Rover", { row: 0, col: 1 }]] }, { name: "A blocked move leaves no breadcrumb", type: ["right", "right", "down", "back", "stop"], has: [["Rover", { row: 0, col: 1 }]] }],
      needs: [{ rule: "class", called: "Rover", does: ["move", "back"], name: "The rover can go `back`" }],
      nudge: "`append` puts a square on the end of a list. What takes the last one off again?",
      shape: `        self.path = []\n\n# ... in move, just before it moves:\n        self.path.append((self.row, self.col))\n\n    def back(self):\n        if not self.path:\n            return "This is where you started"\n        self.row, self.col = self.path.____()\n        return f"back to row {self.row} col {self.col}"`,
      ref: "",
      alts: [], bad: [],
      after: "That pile, last in and first out, is called a stack. Every undo button in the world works like this.", link: "stack",
    },
    {
      title: "Home for tea", uses: ["py-while", "py-self"],
      ask: "“home” drives all the way back, square by square, the way it came. Then say how many steps that took. After that, the rover can go out again.",
      move: ["Use your own methods", "You already have `back`. Going home is only `back`, again and again, until there are no breadcrumbs left."],
      cases: [{ name: "Two steps out, home in 2", type: ["right", "down", "home", "stop"], say: [[3, "2"]], has: [["Rover", { row: 0, col: 0 }]] }, { name: "It can go out again: home in 1", type: ["right", "down", "home", "down", "home", "stop"], say: [[5, "1"]], has: [["Rover", { row: 0, col: 0 }]] }, { name: "Already home: 0 steps", type: ["home", "stop"], say: [[1, "0"]], has: [["Rover", { row: 0, col: 0 }]] }],
      needs: [{ rule: "class", called: "Rover", does: ["back", "home"], name: "The rover can go `home`" }],
      nudge: "You don't know how many steps it will be. Which loop is for that? And what's true for as long as you're not home?",
      shape: `    def home(self):\n        steps = 0\n        while ____:\n            self.____()\n            steps += 1\n        return f"Home in {steps} steps"`,
      ref: "", alts: [], bad: [],
    },
  ],
  own: ["Draw your own map, bigger, with more rocks.", "Give the rover a battery: 20 steps, and then it needs to be home.", "Print the map with an “R” where the rover is.", "Let people type “right 3” to go three squares.", "Send two rovers. Can they block each other?"],
};
{ // the last two versions grow out of version 4
  const s = rover.steps, v4 = s[3].ref;
  const v5 = v4.replace("        self.emptied = []\n", "        self.emptied = []\n        self.path = []\n").replace("        self.row, self.col = row, col\n", "        self.path.append((self.row, self.col))\n        self.row, self.col = row, col\n")
    .replace("\nrover = Rover()", `
    def back(self):
        if not self.path:
            return "This is where you started"
        self.row, self.col = self.path.pop()
        return f"back to row {self.row} col {self.col}"

rover = Rover()`).replace("    print(rover.move(way))\n", `    if way == "back":\n        print(rover.back())\n    else:\n        print(rover.move(way))\n`);
  s[4].ref = v5;
  s[4].alts = [v5.replace("if not self.path:", "if len(self.path) == 0:").replace("self.path.pop()", "self.path[-1]").replace("        return f\"back to", "        self.path = self.path[:-1]\n        return f\"back to")];
  s[4].bad = [[v5.replace("self.path.pop()", "self.path[-1]"), "`col` on the rover should be 0. It's 1."], [v5.replace(/        if not self.path:\n.*\n/, ""), "IndexError"], [v5.replace("self.path.pop()", "self.path.pop(0)"), "`col` on the rover should be 1. It's 0."]];
  const v6 = v5.replace("\nrover = Rover()", `
    def home(self):
        steps = 0
        while self.path:
            self.back()
            steps += 1
        return f"Home in {steps} steps"

rover = Rover()`).replace("    else:\n        print(rover.move", "    elif way == \"home\":\n        print(rover.home())\n    else:\n        print(rover.move");
  s[5].ref = v6;
  s[5].alts = [v6.replace("        steps = 0\n        while self.path:\n            self.back()\n            steps += 1\n", "        steps = len(self.path)\n        for _ in range(steps):\n            self.back()\n")];
  s[5].bad = [[v6.replace("while self.path:", "while self.row != 0 and self.col != 0:"), "should say “2”"], [v6.replace(/        while self.path:\n            self.back\(\)\n            steps \+= 1\n/, "        steps = len(self.path)\n        self.row = self.col = 0\n"), "should say “1”"]];
}

export const OBJECT_PROJECTS = [pet, bank, rover];
