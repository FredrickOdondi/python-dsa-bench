// The third part of the Python course: objects and classes. Ten lessons, same five beats and the same build checks as course.mjs.
const py = (s) => String.raw(s).replace(/^\n/, "").replace(/\s+$/, "");
const p = (t, what, why, to, broke) => ({ t, what, why, ...(to === undefined ? {} : { to, broke }) });
const IN = p("    ", "Inside the class.", "Everything pushed in belongs to the blueprint above it."), IN2 = p("        ", "Inside the method.", "Eight spaces: in the class, then in the method.");
// Every order of these blocks of lines that is just as right. blocks: groups of line numbers; free: positions that may be swapped about.
const mix = (total, ...groups) => { let all = [Array.from({ length: total }, (_, i) => i)]; for (const g of groups) { const perms = g.reduce((ps, _, i) => (i ? ps.flatMap((x) => g.filter((b) => !x.includes(b)).map((b) => [...x, b])) : g.map((b) => [b])), []); const from = Math.min(...g.flat()), size = g.flat().length; all = all.flatMap((o) => perms.map((q) => { const n = [...o]; n.splice(from, size, ...q.flat().map((i) => o[i])); return n; })); } return all.slice(1); };

export const OBJECTS = [
  {
    id: "py-objects", title: "One blueprint, many robots",
    goal: "A class is a blueprint. An object is a real thing built from it. Build as many as you like: each one keeps its own facts.",
    feel: {
      guess: py`
names = ["Pip", "Zed"]
power = [3, 9]
names.sort(reverse=True)
print(names[0], power[0])`,
      say: "Two robots. Pip has 3 power, Zed has 9. Somebody sorted the names.",
      q: "What does Python print?",
      options: ["Zed 9", "Zed 3", "Pip 3"], answer: 1,
      after: "Zed just lost 6 power. The two lists never knew they were about the same robots. An object keeps one thing's facts together, so they can't drift apart.",
    },
    run: {
      say: "Watch the wall and the shelf. The blueprint goes up first. Then two robots get built from it.",
      code: py`
class Robot:
    def __init__(self, name):
        self.name = name
        self.power = 3

    def work(self):
        self.power = self.power - 1

pip = Robot("Pip")
zed = Robot("Zed")
pip.work()
print(pip.power, zed.power)`,
      ask: [[9, "next"], [11, "next"], [7, ["3", "1"]], [12, ["2 2", "3 3"]]],
    },
    apart: [{
      program: "class Robot:\n    def __init__(self, name):\n        self.name = name\n\npip = Robot(\"Pip\")\nprint(pip.name)", line: 5,
      parts: [
        p("pip", "The tag for the finished robot.", "Without a tag, you'd build a robot and have no way to find it again."),
        p("=", "Tie it.", "Right side first: build, then tie."),
        p("Robot", "Which blueprint to build from.", "Classes start with a capital, so a reader can tell a blueprint from an ordinary name.", "robot", "Python has a blueprint called `Robot`. It has never heard of `robot`."),
        p("(\"Pip\")", "Build one, and hand this to its set-up.", "The brackets are what does the building. What's inside goes to `__init__`.", "", "No brackets, no building. You tied `pip` to the blueprint itself, and a blueprint has no name of its own."),
      ],
    }, {
      program: "class Robot:\n    def __init__(self):\n        self.power = 3\n    def work(self):\n        self.power = self.power - 1\n\npip = Robot()\npip.work()\nprint(pip.power)", line: 8,
      parts: [
        p("pip", "Which robot should do it.", "The object comes first, because the job happens to that object.", "Robot", "You asked the blueprint to work. Python wants to know which robot, and there wasn't one."),
        p(".", "Look on this object.", "The dot means “belonging to”."),
        p("work", "The job.", "It's written once on the blueprint. Every robot can do it."),
        p("()", "Do it now.", "The brackets press the button.", "", "No error, and no work either. You pointed at the button and didn't press it."),
      ],
    }],
    build: {
      say: "A desk lamp that starts off, then gets switched on.",
      lines: ["class Lamp:", "    def __init__(self):", "        self.on = False", "desk = Lamp()", "desk.on = True", "print(desk.on)"],
      extra: { line: "Lamp.on = True", why: "That writes on the blueprint. You wanted to switch on one real lamp." },
    },
    habit: { name: "One thing, one object", say: "When several facts are about the same thing, put them on one object. Then they move together and nobody mixes them up." },
  },
  {
    id: "py-self", title: "Who is self?",
    goal: "One blueprint serves every robot. `self` is how a method knows which robot it's working on right now.",
    feel: {
      guess: py`
class Robot:
    def __init__(self, name):
        self.name = name
    def hello(self):
        print("I am", name)

Robot("Pip").hello()`,
      say: "The robot was given a name, and now it should say it.",
      q: "What happens?",
      options: ["I am Pip", "NameError: name 'name' is not defined", "I am name"], answer: 1,
      after: "Inside `hello`, plain `name` is nobody's. The robot has one, but the method has to say whose: `self.name`.",
    },
    run: {
      say: "Follow the cord from `self`. The robot with yellow eyes is the one being worked on.",
      code: py`
class Robot:
    def __init__(self, name):
        self.name = name

    def wave(self, other):
        print(self.name, "waves at", other.name)

pip = Robot("Pip")
zed = Robot("Zed")
pip.wave(zed)
zed.wave(pip)
Robot.wave(pip, pip)`,
      ask: [[10, "next"], [6, ["Zed waves at Pip", "Pip waves at Zed", "Pip waves at Pip"]]],
    },
    apart: [{
      program: "class Robot:\n    def __init__(self, name):\n        self.name = name\n    def hello(self):\n        print(\"I am\", self.name)\n\npip = Robot(\"Pip\")\npip.hello()", line: 4,
      parts: [
        p("    ", "Inside the class.", "That's what makes it a robot's skill, not a loose function.", "", "Now `hello` stands outside the blueprint. Robots can't do it any more."),
        p("def", "Teach a new job.", "The same word as for any function."),
        p("hello", "Its name.", "You'll call it after a dot: `pip.hello()`."),
        p("(", "What it's handed.", "The brackets at the call look empty, but something is always handed over."),
        p("self", "The robot in front of the dot.", "`pip.hello()` really means `Robot.hello(pip)`. Python puts `pip` here for you.", "", "Python handed over the robot, as it always does, and there was no name to catch it."),
        p("):", "Steps coming.", "The promise, as always."),
      ],
    }, {
      program: "class Robot:\n    def __init__(self, name):\n        self.name = name\n    def hello(self):\n        print(\"I am\", self.name)\n\npip = Robot(\"Pip\")\npip.hello()", line: 5,
      parts: [
        IN2,
        p("print(", "Show it.", "Nothing new here."),
        p("\"I am\",", "Some text first.", "The comma puts a space between."),
        p("self.", "On this robot…", "Whoever was in front of the dot.", "", "Whose name? Without `self.` Python looks for a loose tag called `name`, and there isn't one."),
        p("name", "…read what's under name.", "It was written there when the robot was built.", "nme", "The robot is there, but nothing on it is called `nme`."),
        p(")", "Close.", "Done."),
      ],
    }],
    build: {
      say: "Two robots with 1 power each. Only Zed gets charged.",
      lines: ["class Robot:", "    def __init__(self):", "        self.power = 1", "    def charge(self):", "        self.power = self.power + 5", "pip = Robot()", "zed = Robot()", "zed.charge()", "print(pip.power, zed.power)"],
      extra: { line: "        power = power + 5", why: "Whose power? A method has to say `self.` to reach the robot." },
      alts: mix(9, [[1, 2], [3, 4]], [[5], [6]]),
    },
    habit: { name: "Ask: whose?", say: "`name` belongs to this room. `self.name` belongs to this object. `other.name` belongs to that one. When code confuses you, ask whose value each word is." },
  },
  {
    id: "py-shared", title: "On the blueprint, or on the robot?",
    goal: "A value written on the blueprint is shared by everyone. A value written on `self` belongs to one. Mixing them up causes a famous bug.",
    feel: {
      guess: py`
class Bag:
    things = []

red = Bag()
blue = Bag()
red.things.append("map")
print(blue.things)`,
      say: "Two bags. A map goes into the red one.",
      q: "What's in the blue bag?",
      options: ["[]", "['map']", "An error"], answer: 1,
      after: "There was only ever one list, written on the blueprint. Both bags were pointing at it. To give each bag its own, make the list in `__init__`.",
    },
    run: {
      say: "`made` lives on the blueprint. Watch the wall, not the robots.",
      code: py`
class Robot:
    made = 0

    def __init__(self, name):
        self.name = name
        Robot.made = Robot.made + 1

pip = Robot("Pip")
print(Robot.made)
zed = Robot("Zed")
print(pip.made, zed.made)`,
      ask: [[8, "next"], [9, ["0", "2"]], [11, ["1 2", "1 1"]]],
    },
    apart: [{
      program: "class Bag:\n    def __init__(self):\n        self.things = []\n\nred = Bag()\nblue = Bag()\nred.things.append(\"map\")\nprint(blue.things)", line: 3,
      parts: [
        IN2,
        p("self.", "On this one bag…", "`__init__` runs once for each bag, so each gets its own.", "Bag.", "Now the list hangs on the blueprint again. Red's map turned up in blue's bag."),
        p("things", "…something called things.", "The object's own label."),
        p("=", "Store it.", "Right side first."),
        p("[]", "A brand new, empty list.", "New each time this line runs. That's the whole trick.", "None", "`None` isn't a bag you can put things in. Start with an empty list."),
      ],
    }, {
      program: "class Robot:\n    legs = 2\n\npip = Robot()\nzed = Robot()\nRobot.legs = 4\nprint(pip.legs, zed.legs)", line: 6,
      parts: [
        p("Robot", "The blueprint itself.", "Change it here and everyone who shares it sees the change.", "pip", "Now only Pip changed. Writing through one robot gives that robot its own value, and hides the shared one."),
        p(".legs", "The shared value.", "Robots look on themselves first, then on their blueprint."),
        p("=", "Replace it.", "One write, seen by all."),
        p("4", "The new value.", "Good for facts that are true of every robot."),
      ],
    }],
    build: {
      say: "A shop with two doors. Count everybody, whichever door they use.",
      lines: ["class Door:", "    visitors = 0", "    def enter(self):", "        Door.visitors = Door.visitors + 1", "front = Door()", "back = Door()", "front.enter()", "back.enter()", "print(Door.visitors)"],
      extra: { line: "        self.visitors = self.visitors + 1", why: "Each door would keep its own count of 1, and the shared one would stay at 0." },
      alts: [...mix(9, [[1], [2, 3]], [[4], [5]], [[6], [7]]), [0, 1, 2, 3, 4, 6, 5, 7, 8], [0, 1, 2, 3, 5, 7, 4, 6, 8]],
    },
    habit: { name: "Shared, or its own?", say: "Before you write a value, ask who it's true of. Every robot? The blueprint. Just this one? `self`. Lists almost always belong on `self`." },
  },
  {
    id: "py-guard", title: "Let objects guard themselves",
    goal: "If a value has a rule, let the object keep the rule. Then no code anywhere can break it by accident.",
    feel: {
      guess: py`
class Robot:
    def __init__(self):
        self.power = 5

pip = Robot()
pip.power = -40
print(pip.power)`,
      say: "A battery can't hold less than nothing.",
      q: "What does Python do?",
      options: ["0", "-40", "ValueError: power can't be negative"], answer: 1,
      after: "Python doesn't know your rules. If only one place in the program changes the power, that place can check. So give the robot a method, and always go through it.",
    },
    run: {
      say: "`use` is the only door to the power, and it checks everyone who comes through.",
      code: py`
class Robot:
    def __init__(self):
        self._power = 5

    def use(self, amount):
        if amount > self._power:
            return "Too tired"
        self._power = self._power - amount
        return "Done"

pip = Robot()
print(pip.use(3))
print(pip.use(3))
print(pip._power)`,
      ask: [[6, "next"], [8, ["5", "3"]], [7, ["'Done'", "None"]], [14, ["-1", "5"]]],
    },
    apart: [{
      program: "class Robot:\n    def __init__(self):\n        self._power = 5\n    def use(self, amount):\n        if amount > self._power:\n            return \"Too tired\"\n        self._power = self._power - amount\n        return \"Done\"\n\npip = Robot()\npip.use(3)\nprint(pip.use(3), pip._power)", line: 5,
      parts: [
        IN2,
        p("if", "The guard asks a question.", "Check first, change after. Never the other way round."),
        p("amount", "What they want to take.", "It comes from outside, so don't trust it."),
        p(">", "Is it more than…", "Taking exactly all of it is fine, so not `>=`.", "<", "The guard is backwards. It turned away the small request and would wave through the big one."),
        p("self._power", "…what this robot has left?", "The `_` in front is a sign for programmers: private, please use the door.", "5", "True on the first day only. After one job it has 2 left, and the guard was still comparing with 5."),
        p(":", "Then do this.", "The promise."),
      ],
    }],
    build: {
      say: "An oven that ignores silly temperatures.",
      lines: ["class Oven:", "    def __init__(self):", "        self.heat = 20", "    def set(self, heat):", "        if heat <= 250:", "            self.heat = heat", "oven = Oven()", "oven.set(900)", "print(oven.heat)"],
      extra: { line: "oven.heat = 900", why: "That climbs in through the window. The guard in `set` never sees it." },
      alts: mix(9, [[1, 2], [3, 4, 5]]),
    },
    habit: { name: "Use the door", say: "Values with rules get changed by one method, and that method checks. When something is wrong later, there's one place to look." },
  },
  {
    id: "py-has", title: "Objects made of objects",
    goal: "Real things are made of parts. An object can hold other objects and ask them to do their share.",
    feel: {
      guess: null,
      say: "“We need a robot with a battery, two arms and a voice.”",
      q: "How does an engineer design it?",
      options: ["One huge blueprint with every wire on it", "A small blueprint for each part, and a robot that holds the parts", "Copy the battery's plans into everything that needs power"], answer: 1,
      after: "Small parts can be tested alone, swapped, and used again in the next machine. Code works the same way.",
    },
    run: {
      say: "The robot doesn't store a number for its power. It holds a battery. Watch the cord between them.",
      code: py`
class Battery:
    def __init__(self, level):
        self.level = level

class Robot:
    def __init__(self, name):
        self.name = name
        self.battery = Battery(5)

    def work(self):
        self.battery.level -= 2

pip = Robot("Pip")
pip.work()
print(pip.battery.level)`,
      ask: [[8, "next"], [11, ["5", "-2"]], [15, ["5", "Battery"]]],
    },
    apart: [{
      program: "class Battery:\n    def __init__(self, level):\n        self.level = level\n\nclass Robot:\n    def __init__(self):\n        self.battery = Battery(5)\n\npip = Robot()\nprint(pip.battery.level)", line: 10,
      parts: [
        p("print(", "Show it.", "As ever."),
        p("pip", "Start at the robot.", "Read a chain of dots from left to right, one step at a time."),
        p(".battery", "Go to its battery.", "Now you're standing at a different object.", "", "The robot has no level. Its battery does, and you skipped it."),
        p(".level", "Read the battery's level.", "The last step is the value you wanted.", "", "You stopped at the battery itself. That's how Python shows an object it knows nothing about: its blueprint and an address in memory."),
        p(")", "Close.", "Done."),
      ],
    }, {
      program: "class Battery:\n    def __init__(self, level):\n        self.level = level\n\nclass Robot:\n    def __init__(self):\n        self.battery = Battery(5)\n\npip = Robot()\nprint(pip.battery.level)", line: 7,
      parts: [
        IN2,
        p("self.", "On this robot…", "The robot keeps the battery, so it's there next time.", "", "The battery was built, tied to a tag in the side room, and thrown away with the room."),
        p("battery", "…in a place called battery.", "Name the part by the job it does."),
        p("=", "Keep…", "Right side first."),
        p("Battery", "…a new battery…", "Each robot builds its own, so they don't share one."),
        p("(5)", "…with level 5.", "The brackets build it.", "", "You gave the robot the battery's blueprint, not a battery."),
      ],
    }],
    build: {
      say: "Asha joins the team.",
      lines: ["class Player:", "    def __init__(self, name):", "        self.name = name", "class Team:", "    def __init__(self):", "        self.players = []", "    def join(self, player):", "        self.players.append(player)", "reds = Team()", "reds.join(Player(\"Asha\"))", "print(reds.players[0].name)"],
      extra: { line: "print(reds.name)", why: "The team has players, not a name. Go to the player first, then ask." },
      alts: [[3, 4, 5, 6, 7, 0, 1, 2, 8, 9, 10], [0, 1, 2, 3, 6, 7, 4, 5, 8, 9, 10], [3, 6, 7, 4, 5, 0, 1, 2, 8, 9, 10]],
    },
    habit: { name: "Small parts, joined up", say: "Give each part one job. When a class starts doing two jobs, one of them wants to be a part of its own." },
  },
  {
    id: "py-is", title: "A special kind of",
    goal: "A dog is a kind of animal. Say that once, and a dog can do everything an animal can, plus its own tricks.",
    feel: {
      guess: py`
class Animal:
    def eat(self):
        return "Munch"

class Dog(Animal):
    pass

print(Dog().eat())`,
      say: "The Dog blueprint is empty. `pass` means “nothing here”.",
      q: "What happens?",
      options: ["AttributeError: 'Dog' object has no attribute 'eat'", "Munch", "None"], answer: 1,
      after: "`Dog(Animal)` hangs Dog's blueprint from Animal's. When Dog doesn't know something, Python climbs up and asks Animal.",
    },
    run: {
      say: "When a method starts, look at the wall. An orange lamp means “not here, look further up”.",
      code: py`
class Animal:
    def __init__(self, name):
        self.name = name

    def eat(self):
        return self.name + " eats"

class Dog(Animal):
    def speak(self):
        return "Woof"

rex = Dog("Rex")
print(rex.speak())
print(rex.eat())`,
      ask: [[12, "next"], [14, "next"], [6, ["'Dog eats'", "'Rex'"]]],
    },
    apart: [{
      program: "class Animal:\n    def __init__(self, name):\n        self.name = name\n\nclass Dog(Animal):\n    pass\n\nrex = Dog(\"Rex\")\nprint(rex.name)", line: 5,
      parts: [
        p("class", "A new blueprint.", "Dog is still a class of its own."),
        p("Dog", "Its name.", "The special kind is called the child."),
        p("(Animal)", "Hang it from this one.", "Animal is the parent. Dog gets everything Animal has, without copying a line.", "", "Now Dog is on its own. It has no `__init__`, so it can't even take a name."),
        p(":", "What's different about a dog?", "Only the differences go below."),
      ],
    }, {
      program: "class Animal:\n    pass\n\nclass Dog(Animal):\n    pass\n\nrex = Dog()\nprint(isinstance(rex, Animal))", line: 8,
      parts: [
        p("print(", "Show the answer.", "It'll be True or False."),
        p("isinstance(", "Is this one of those?", "Handy when you need to check. You'll need it less than you think."),
        p("rex,", "This object…", "Built from Dog."),
        p("Animal", "…is it an animal?", "Yes: a dog is a kind of animal, so rex counts as both.", "str", "Rex is a Dog and an Animal. He isn't a piece of text."),
        p("))", "Close both.", "Two opened, two closed."),
      ],
    }],
    build: {
      say: "A bike is a vehicle with a bell.",
      lines: ["class Vehicle:", "    def __init__(self, wheels):", "        self.wheels = wheels", "class Bike(Vehicle):", "    def ring(self):", "        return \"Ting\"", "b = Bike(2)", "print(b.wheels, b.ring())"],
      extra: { line: "class Bike:", why: "That bike isn't a vehicle, so it wouldn't know what to do with the 2." },
    },
    habit: { name: "Is a, or has a?", say: "Say it out loud. A dog is an animal: hang one from the other. A robot has a battery: hold one. If the sentence sounds silly, so will the code." },
  },
  {
    id: "py-super", title: "Add to it, don't copy it",
    goal: "A child can write its own version of something its parent does. `super()` lets it use the parent's version too.",
    feel: {
      guess: py`
class Animal:
    def __init__(self):
        self.legs = 4

class Dog(Animal):
    def __init__(self):
        self.trick = "roll"

print(Dog().legs)`,
      say: "A dog is an animal, and animals get 4 legs.",
      q: "What happens?",
      options: ["4", "AttributeError: 'Dog' object has no attribute 'legs'", "0"], answer: 1,
      after: "Dog wrote its own `__init__`, so Python found that one first and never climbed to Animal's. The legs were never put on. `super()` fixes it.",
    },
    run: {
      say: "Watch two rooms open for one dog. Both cords lead to the same robot.",
      code: py`
class Animal:
    def __init__(self, name):
        self.name = name

    def hello(self):
        return "I am " + self.name

class Dog(Animal):
    def __init__(self, name, trick):
        super().__init__(name)
        self.trick = trick

    def hello(self):
        return super().hello() + ", I " + self.trick

rex = Dog("Rex", "roll")
print(rex.hello())`,
      ask: [[16, "next"], [10, "next"], [14, "next"], [6, ["'I am Dog'", "'Rex'"]]],
    },
    apart: [{
      program: "class Animal:\n    def __init__(self, name):\n        self.name = name\n\nclass Dog(Animal):\n    def __init__(self, name, trick):\n        super().__init__(name)\n        self.trick = trick\n\nrex = Dog(\"Rex\", \"roll\")\nprint(rex.name, rex.trick)", line: 7,
      parts: [
        IN2,
        p("super()", "Go one blueprint up.", "It means: the parent's version, but still working on this same dog.", "self", "`self` starts looking at Dog again, finds this very method, and it wants a trick as well."),
        p(".__init__", "Its set-up step.", "Animal already knows how to store a name. Don't write that twice."),
        p("(name)", "Pass on what the parent needs.", "Animal needs a name. The trick is Dog's own business.", "()", "Animal's set-up needs a name, and nobody passed it on."),
      ],
    }, {
      program: "class Animal:\n    def hello(self):\n        return \"Hello\"\n\nclass Dog(Animal):\n    def hello(self):\n        return super().hello() + \", woof\"\n\nprint(Dog().hello())", line: 7,
      parts: [
        IN2,
        p("return", "Hand back…", "The caller gets one finished answer.", "", "The text was put together and then dropped, so the caller got None."),
        p("super().hello()", "…what the parent says…", "If Animal's hello changes one day, Dog's changes with it.", "\"Hello\"[:4]", "Now it's a copy, and it's already slightly wrong. Copies drift apart. That's why you call the original."),
        p("+", "…joined to…", "Text plus text."),
        p("\", woof\"", "…the dog's own part.", "Only the difference is written here."),
      ],
    }],
    build: {
      say: "A savings account is an account with a rate.",
      lines: ["class Account:", "    def __init__(self, owner):", "        self.owner = owner", "class Savings(Account):", "    def __init__(self, owner, rate):", "        super().__init__(owner)", "        self.rate = rate", "mine = Savings(\"Asha\", 2)", "print(mine.owner, mine.rate)"],
      extra: { line: "        Account(owner)", why: "That builds a second account and throws it away. `super()` sets up this one." },
      alts: mix(9, [[5], [6]]),
    },
    habit: { name: "Write only the difference", say: "If you're about to copy a method and change one line, stop. Call the parent's version, then add your line." },
  },
  {
    id: "py-alike", title: "Same question, different answers",
    goal: "Ask every object the same thing and let each answer in its own way. Your code stays short however many kinds there are.",
    feel: {
      guess: py`
def sound(kind):
    if kind == "dog":
        return "Woof"
    elif kind == "cat":
        return "Meow"

print(sound("robot"))`,
      say: "This worked for months. Then somebody brought a robot.",
      q: "What does it print?",
      options: ["Beep", "None", "NameError: name 'robot' is not defined"], answer: 1,
      after: "Every new kind means finding every `if` like this one and adding to it. Miss one and you get a silent None. Better: let each kind carry its own answer.",
    },
    run: {
      say: "One line asks three different robots. Watch which blueprint lights up.",
      code: py`
class Dog:
    def speak(self):
        return "Woof"

class Cat:
    def speak(self):
        return "Meow"

class Robot:
    def speak(self):
        return "Beep"

pets = [Dog(), Cat(), Robot()]
for pet in pets:
    print(pet.speak())`,
      ask: [[14, "next"], [15, "next"], [7, ["'Woof'", "'Cat'"]]],
    },
    apart: [{
      program: "class Dog:\n    def speak(self):\n        return \"Woof\"\n\nclass Cat:\n    def speak(self):\n        return \"Meow\"\n\nfor pet in [Dog(), Cat()]:\n    print(pet.speak())", line: 10,
      parts: [
        p("    ", "Inside the loop.", "Once for each pet."),
        p("print(", "Show the answer.", "Whatever comes back."),
        p("pet", "Whoever's turn it is.", "You don't know which kind it is, and you don't need to.", "Dog()", "Now you're asking a new dog each time, and the cat never gets a word in."),
        p(".speak()", "Speak, in your own way.", "Python looks at this object's own blueprint to find the steps."),
        p(")", "Close.", "Done."),
      ],
    }, {
      program: "class Dog:\n    def speak(self):\n        return \"Woof\"\n\nclass Cat:\n    def speak(self):\n        return \"Meow\"\n\nfor pet in [Dog(), Cat()]:\n    print(pet.speak())", line: 6,
      parts: [
        IN,
        p("def", "Cat's own version.", "Same question, its own steps."),
        p("speak", "The same name as Dog's.", "The shared name is the agreement. Anything that can `speak` may join the list.", "meow", "The dog answered. Then the cat didn't know the question, because it uses a different word."),
        p("(self):", "This cat.", "As with every method."),
      ],
    }],
    build: {
      say: "Tea is 3 and cake is 5. Add up the order without a single `if`.",
      lines: ["class Tea:", "    def price(self):", "        return 3", "class Cake:", "    def price(self):", "        return 5", "total = 0", "for thing in [Tea(), Cake()]:", "    total = total + thing.price()", "print(total)"],
      extra: { line: "    if thing == Tea:", why: "No need to ask what kind it is. Each thing knows its own price." },
      alts: mix(10, [[0, 1, 2], [3, 4, 5], [6]]),
    },
    habit: { name: "Ask, don't check", say: "When you're writing `if it's this kind… elif it's that kind…`, give every kind a method with the same name and just ask." },
  },
  {
    id: "py-dunder", title: "Teach Python about your thing",
    goal: "`print`, `+`, `==` and `len` can work on your objects too. You only have to say what they mean for your kind of thing.",
    feel: {
      guess: py`
class Money:
    def __init__(self, amount):
        self.amount = amount

print(Money(5) == Money(5))`,
      say: "Five shillings here, five shillings there.",
      q: "Are they equal?",
      options: ["True", "False", "An error"], answer: 1,
      after: "Python only knows they're two separate objects. What makes two amounts of money equal is your decision, so you have to write it down.",
    },
    run: {
      say: "Nobody calls these methods by name. Watch who does.",
      code: py`
class Money:
    def __init__(self, amount):
        self.amount = amount

    def __str__(self):
        return f"{self.amount} shillings"

    def __add__(self, other):
        return Money(self.amount + other.amount)

    def __eq__(self, other):
        return self.amount == other.amount

a = Money(3)
b = a + Money(4)
print(b)
print(b == Money(7))`,
      ask: [[9, "next"], [16, "next"], [12, ["False", "7"]]],
    },
    apart: [{
      program: "class Money:\n    def __init__(self, amount):\n        self.amount = amount\n    def __str__(self):\n        return f\"{self.amount} shillings\"\n\nprint(Money(5))", line: 4,
      parts: [
        IN,
        p("def", "Another method.", "Nothing special about the word."),
        p("__str__", "The name `print` looks for.", "Two underscores each side means: Python calls this one itself. People say “dunder str”.", "show", "`print` doesn't know about `show`. So you get what Python says for anything it hasn't been told about."),
        p("(self):", "The thing being printed.", "As always."),
      ],
    }, {
      program: "class Money:\n    def __init__(self, amount):\n        self.amount = amount\n    def __str__(self):\n        return f\"{self.amount} shillings\"\n\nprint(Money(5))", line: 5,
      parts: [
        IN2,
        p("return", "Hand the text back.", "`print` does the printing. This only says what the text is.", "", "`print` asked for text and got None. It says so."),
        p("f", "Fill in the blanks.", "The `f` makes the curly brackets work.", "", "Without the `f` the curly brackets are just more letters."),
        p("\"{self.amount} shillings\"", "How money should look.", "Decide it once. It looks the same everywhere you print it."),
      ],
    }],
    build: {
      say: "A toy box that `len` can count.",
      lines: ["class Box:", "    def __init__(self, things):", "        self.things = things", "    def __len__(self):", "        return len(self.things)", "toys = Box([\"car\", \"kite\"])", "print(len(toys))"],
      extra: { line: "    def len(self):", why: "`len(toys)` looks for `__len__`. A plain `len` is just another method nobody calls." },
      alts: mix(7, [[1, 2], [3, 4]]),
    },
    habit: { name: "Make it feel built in", say: "Give your classes a `__str__` early. When something goes wrong, printing an object will tell you what's in it." },
  },
  {
    id: "py-design", title: "From a story to classes",
    goal: "Nobody hands you the classes. You find them in the story: nouns, verbs and rules.",
    feel: {
      guess: null,
      say: "“The library lends books to members. A member can hold three books at most.”",
      q: "Where are the classes hiding?",
      options: ["In the numbers: three", "In the nouns: book, member", "In the verbs: lends, hold"], answer: 1,
      after: "Nouns become classes. Verbs become their methods. Words like “at most” become a check inside a method. Underline the story, and the design is half done.",
    },
    run: {
      say: "The story, as code. Ben wants a book that Asha already has.",
      code: py`
class Book:
    def __init__(self, title):
        self.title = title
        self.holder = None

class Member:
    def __init__(self, name):
        self.name = name
        self.books = []

    def borrow(self, book):
        if book.holder or len(self.books) == 3:
            return False
        book.holder = self.name
        self.books.append(book)
        return True

asha = Member("Asha")
ben = Member("Ben")
atlas = Book("Atlas")
print(asha.borrow(atlas))
print(ben.borrow(atlas))`,
      ask: [[21, "next"], [12, "next"], [14, ["'Atlas'", "True"]]],
    },
    apart: [{
      program: "class Book:\n    def __init__(self):\n        self.holder = None\n\nclass Member:\n    def __init__(self, name):\n        self.name = name\n        self.books = []\n    def borrow(self, book):\n        if book.holder or len(self.books) == 3:\n            return False\n        book.holder = self.name\n        self.books.append(book)\n        return True\n\natlas = Book()\nprint(Member(\"Asha\").borrow(atlas))\nprint(Member(\"Ben\").borrow(atlas))", line: 10,
      parts: [
        IN2,
        p("if", "The rules come first.", "Say no early, then the rest of the method can relax."),
        p("book.holder", "Does somebody have it?", "None counts as no. A name counts as yes.", "self.name", "Every member has a name, so now everybody is turned away."),
        p("or", "Either reason is enough.", "Two rules from the story, one line.", "and", "Now it refuses only if both are true. Asha and Ben walked out with the same book."),
        p("len(self.books)", "How many has this member got?", "Ask the list. Don't keep a separate count that could be wrong."),
        p("== 3", "Is that the most?", "The “three at most” from the story."),
        p(":", "Then refuse.", "The promise."),
      ],
    }],
    build: {
      say: "“A kettle boils, but only once it's been filled.”",
      lines: ["class Kettle:", "    def __init__(self):", "        self.full = False", "    def fill(self):", "        self.full = True", "    def boil(self):", "        if self.full:", "            return \"Boiling\"", "        return \"Fill me first\"", "k = Kettle()", "print(k.boil())", "k.fill()", "print(k.boil())"],
      extra: { line: "print(boil(k))", why: "Boiling is something the kettle does. Ask the kettle: `k.boil()`." },
      alts: mix(13, [[1, 2], [3, 4], [5, 6, 7, 8]]),
    },
    habit: { name: "Nouns, verbs, rules", say: "Read the request with a pencil. Nouns: classes and values. Verbs: methods. Rules: an `if` at the top of the method that could break them." },
  },
].map((l) => ({ section: "Objects and classes", ...l }));
