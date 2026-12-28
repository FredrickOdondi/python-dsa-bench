// Autocomplete: typing "x." opens a dropdown of what x can do, chosen by x's real type.
// Inlined after app.js in the same block (sees state, deref). Uses CodeMirror's show-hint add-on.

// [name, signature, what it does]. A signature of "" means an attribute, not a call.
const M = (rows) => rows.trim().split("\n").map((r) => r.split("|")).map(([name, sig, ...say]) => [name, sig, say.join("|")].map((x) => x.trim()));
const METHODS = {
  list: M(`
append | (x) | add x to the end · O(1)
extend | (iterable) | add every item of iterable to the end
insert | (i, x) | put x at index i, shifting the rest right · O(n)
pop | ([i]) | remove and return the item at i (last by default)
remove | (x) | delete the first x · O(n)
index | (x) | position of the first x
count | (x) | how many times x appears
sort | (key=None, reverse=False) | sort in place · O(n log n)
reverse | () | reverse in place
copy | () | a shallow copy
clear | () | remove everything`),
  tuple: M(`
index | (x) | position of the first x
count | (x) | how many times x appears`),
  dict: M(`
get | (key, default=None) | value for key, or default if missing
keys | () | all keys
values | () | all values
items | () | (key, value) pairs, for looping
pop | (key[, default]) | remove key and return its value
setdefault | (key, default) | get key, inserting default if missing
update | (other) | add or overwrite keys from other
popitem | () | remove and return the last pair
copy | () | a shallow copy
clear | () | remove everything
fromkeys | (keys, value=None) | a new dict: every key gets the same value`),
  set: M(`
add | (x) | add x · O(1)
remove | (x) | delete x (KeyError if missing)
discard | (x) | delete x if present
pop | () | remove and return any item
union | (other) | items in either · also a | b
intersection | (other) | items in both · also a & b
difference | (other) | items in this but not other · also a - b
symmetric_difference | (other) | items in exactly one
issubset | (other) | True if every item is in other
issuperset | (other) | True if other's items are all here
update | (other) | add every item of other
copy | () | a shallow copy
clear | () | remove everything
isdisjoint | (other) | True if they share nothing
intersection_update | (other) | keep only the items also in other
difference_update | (other) | delete every item of other
symmetric_difference_update | (other) | keep the items in exactly one`),
  str: M(`
split | (sep=None) | list of words (or parts between sep)
join | (iterable) | glue strings together with this one between
strip | () | remove spaces at both ends
lower | () | lowercase copy
upper | () | uppercase copy
replace | (old, new) | copy with old swapped for new
find | (sub) | index of sub, or -1
index | (sub) | index of sub (ValueError if missing)
count | (sub) | how many times sub appears
startswith | (prefix) | True if it begins with prefix
endswith | (suffix) | True if it ends with suffix
isdigit | () | True if all characters are digits
isalpha | () | True if all characters are letters
isalnum | () | True if all letters or digits
isspace | () | True if it's only spaces
isupper | () | True if the letters are all capitals
islower | () | True if the letters are all small
isnumeric | () | True if all characters are numbers, even ½
isdecimal | () | True if all characters are 0 to 9
lstrip | () | remove spaces on the left
rstrip | () | remove spaces on the right
title | () | Title Case copy
capitalize | () | first letter uppercase
zfill | (width) | pad with zeros on the left
partition | (sep) | (before, sep, after)
format | (*args) | fill {} placeholders
swapcase | () | capitals become small, small become capitals
istitle | () | True if Every Word Starts Like This
center | (width) | put spaces on both sides to reach width
ljust | (width) | put spaces on the right to reach width
rjust | (width) | put spaces on the left to reach width
splitlines | () | list of lines
rsplit | (sep=None) | like split, counting from the right
rpartition | (sep) | (before, sep, after), at the last sep
rfind | (sub) | index of the last sub, or -1
rindex | (sub) | index of the last sub (ValueError if missing)
removeprefix | (prefix) | copy without this start
removesuffix | (suffix) | copy without this end
casefold | () | lowercase, made for comparing text
isidentifier | () | True if it could be a variable name
isascii | () | True if there are only plain keyboard characters
isprintable | () | True if every character can be shown
expandtabs | (tabsize=8) | swap tabs for spaces
encode | () | turn the text into bytes
translate | (table) | swap characters using a table from maketrans
maketrans | (old, new) | make a table for translate
format_map | (dict) | fill {} placeholders from a dict`),
  deque: M(`
append | (x) | add x on the right · O(1)
appendleft | (x) | add x on the left · O(1)
pop | () | remove and return the rightmost item · O(1)
popleft | () | remove and return the leftmost item · O(1)
extend | (iterable) | add items on the right
extendleft | (iterable) | add items on the left (reversed)
rotate | (n=1) | move n items from the right end to the left
remove | (x) | delete the first x
count | (x) | how many times x appears
reverse | () | reverse in place
clear | () | remove everything
maxlen | | the size limit, or None
insert | (i, x) | put x at index i
index | (x) | position of the first x
copy | () | a shallow copy`),
  int: M(`
bit_length | () | number of bits needed
bit_count | () | number of 1 bits
is_integer | () | always True for a whole number
as_integer_ratio | () | the number as (top, bottom)
to_bytes | (length) | turn it into bytes
from_bytes | (bytes) | make a number from bytes
numerator | | the top of the fraction: the number itself
denominator | | the bottom of the fraction: 1
real | | the number itself (complex numbers have a second part)
imag | | the imaginary part: 0 here
conjugate | () | the number itself (matters for complex numbers)`),
  float: M(`
is_integer | () | True if it has no fractional part
as_integer_ratio | () | the number as a fraction (top, bottom)
hex | () | exactly how it is stored, as text
fromhex | (text) | read a number written by hex()
real | | the number itself (complex numbers have a second part)
imag | | the imaginary part: 0 here
conjugate | () | the number itself (matters for complex numbers)`),
  heapq: M(`
heappush | (heap, item) | push item, keeping the heap order · O(log n)
heappop | (heap) | pop the smallest item · O(log n)
heapify | (list) | turn a list into a heap in place · O(n)
heappushpop | (heap, item) | push then pop the smallest, faster than both
heapreplace | (heap, item) | pop the smallest then push item
nlargest | (k, iterable) | the k largest items
nsmallest | (k, iterable) | the k smallest items
merge | (*sorted_lists) | join sorted lists, keeping the order`),
  collections: M(`
deque | (iterable=()) | double-ended queue: fast at both ends
Counter | (iterable) | dict that counts items
defaultdict | (factory) | dict with a default value for missing keys
OrderedDict | () | dict that remembers insertion order
namedtuple | (name, fields) | a tuple with named fields
ChainMap | (*dicts) | look things up in several dicts at once`),
  math: M(`
sqrt | (x) | square root
isqrt | (n) | integer square root
floor | (x) | round down
ceil | (x) | round up
inf | | infinity
gcd | (a, b) | greatest common divisor
log | (x, base) | logarithm
log2 | (x) | base-2 logarithm
factorial | (n) | n!
comb | (n, k) | n choose k
pow | (x, y) | x to the power y
pi | | 3.14159…
dist | (p, q) | straight distance between two points
hypot | (x, y) | the long side of a right triangle
prod | (iterable) | multiply everything together
fsum | (iterable) | add decimals up exactly
lcm | (a, b) | lowest common multiple
perm | (n, k) | ways to pick k of n when order matters
trunc | (x) | cut off the decimals
fabs | (x) | absolute value, as a float
log10 | (x) | base-10 logarithm
exp | (x) | e to the power x
cbrt | (x) | cube root
isclose | (a, b) | True if two decimals are nearly equal
isnan | (x) | True if x is nan (not a number)
isinf | (x) | True if x is infinity
isfinite | (x) | True if x is an ordinary number
radians | (degrees) | degrees to radians
degrees | (radians) | radians to degrees
sin | (radians) | sine
cos | (radians) | cosine
tan | (radians) | tangent
asin | (x) | angle whose sine is x
acos | (x) | angle whose cosine is x
atan | (x) | angle whose tangent is x
atan2 | (y, x) | angle of the point (x, y)
sinh | (x) | hyperbolic sine
cosh | (x) | hyperbolic cosine
tanh | (x) | hyperbolic tangent
asinh | (x) | inverse of sinh
acosh | (x) | inverse of cosh
atanh | (x) | inverse of tanh
e | | 2.71828…
tau | | 6.28318…, twice pi
nan | | not a number
fmod | (x, y) | what is left after dividing, for floats
modf | (x) | (the decimals, the whole part)
remainder | (x, y) | how far x is from the nearest multiple of y
copysign | (x, y) | x with the sign of y
sumprod | (p, q) | multiply in pairs, then add up
exp2 | (x) | 2 to the power x
expm1 | (x) | e to the power x, minus 1
log1p | (x) | logarithm of 1 + x
gamma | (x) | factorial that also works for decimals
lgamma | (x) | logarithm of gamma
erf | (x) | error function
erfc | (x) | 1 minus erf
frexp | (x) | split x into (m, e), where x = m * 2**e
ldexp | (m, e) | m * 2**e
nextafter | (x, y) | the next float after x, towards y
ulp | (x) | the gap between x and the next float`),
  random: M(`
randint | (a, b) | random int from a to b
random | () | random float in [0, 1)
choice | (seq) | a random item
shuffle | (list) | shuffle in place
sample | (seq, k) | k distinct random items
choices | (seq, k=1) | k random items, repeats allowed
randrange | (start, stop, step) | a random number from a range
uniform | (a, b) | a random decimal between a and b
seed | (n) | get the same random numbers every run
gauss | (mean, spread) | a random number near mean
normalvariate | (mean, spread) | a random number near mean
triangular | (low, high, mode) | a random decimal, most often near mode
expovariate | (rate) | a random waiting time
binomialvariate | (n, p) | wins in n tries, each with chance p
betavariate | (alpha, beta) | a random number between 0 and 1, in a chosen shape
gammavariate | (alpha, beta) | a random number from the gamma curve
lognormvariate | (mean, spread) | a random number whose logarithm is near mean
vonmisesvariate | (mu, kappa) | a random angle near mu
paretovariate | (alpha) | a random number from the Pareto curve
weibullvariate | (alpha, beta) | a random number from the Weibull curve
getrandbits | (k) | a random whole number of k bits
randbytes | (n) | n random bytes
getstate | () | remember where the generator is
setstate | (state) | go back to a remembered place
Random | (seed) | a separate random generator
SystemRandom | () | random numbers from the computer itself`),
  itertools: M(`
permutations | (iterable, r=None) | all orderings
combinations | (iterable, r) | all r-sized groups
product | (*iterables) | every combination across lists
accumulate | (iterable) | running totals
chain | (*iterables) | one iterable after another
count | (start=0) | 0, 1, 2, … forever
cycle | (iterable) | go round the items for ever
repeat | (x, times) | the same thing again and again
pairwise | (iterable) | neighbours: (a, b), (b, c), …
batched | (iterable, n) | groups of n items
groupby | (iterable, key=None) | runs of items that share a key
islice | (iterable, stop) | a slice of any iterable
zip_longest | (*iterables, fillvalue=None) | zip until the longest one ends
takewhile | (fn, iterable) | items until fn says no
dropwhile | (fn, iterable) | skip items until fn says no
filterfalse | (fn, iterable) | items where fn is false
compress | (iterable, flags) | items whose flag is true
starmap | (fn, tuples) | apply fn to each tuple's values
combinations_with_replacement | (iterable, r) | groups of r, repeats allowed
tee | (iterable, n=2) | n separate copies of an iterator`),
  bisect: M(`
bisect_left | (a, x) | index to insert x before equal items
bisect_right | (a, x) | index to insert x after equal items
insort | (a, x) | insert x keeping a sorted
bisect | (a, x) | same as bisect_right
insort_left | (a, x) | insert x before equal items
insort_right | (a, x) | insert x after equal items`),
  datetime: M(`
date | (year, month, day) | a date
datetime | (year, month, day, hour, minute) | a date with a time
timedelta | (days=0, hours=0) | a length of time
time | (hour, minute) | a time of day
timezone | (offset) | how far from universal time
UTC | | universal time`),
  json: M(`
dumps | (value, indent=2) | turn a value into JSON text
loads | (text) | turn JSON text into a value
dump | (value, file) | write a value to a file as JSON
load | (file) | read a value from a JSON file`),
  re: M(`
search | (pattern, text) | the first place the pattern fits
findall | (pattern, text) | a list of every match
match | (pattern, text) | does the text start with the pattern?
fullmatch | (pattern, text) | does the whole text fit the pattern?
sub | (pattern, new, text) | swap every match for new
split | (pattern, text) | cut the text at every match
finditer | (pattern, text) | every match, one at a time
compile | (pattern) | get a pattern ready to use many times
escape | (text) | make special characters ordinary
IGNORECASE | | capitals and small letters count as the same`),
  time: M(`
time | () | seconds since 1970
perf_counter | () | a precise stopwatch reading
sleep | (seconds) | wait
strftime | (format) | the time now, written your way
localtime | () | the time now, in parts`),
  string: M(`
ascii_lowercase | | abcdefghijklmnopqrstuvwxyz
ascii_uppercase | | ABCDEFGHIJKLMNOPQRSTUVWXYZ
ascii_letters | | small letters, then capitals
digits | | 0123456789
punctuation | | ! " # $ % & and the rest
whitespace | | space, tab and new lines
hexdigits | | 0 to 9, a to f, A to F
octdigits | | 01234567
printable | | everything you can print
capwords | (text) | a capital at the start of every word
Template | (text) | text with $gaps to fill in`),
  statistics: M(`
mean | (data) | the average
median | (data) | the middle value
mode | (data) | the most common value
stdev | (data) | how spread out a sample is
pstdev | (data) | how spread out a whole group is
variance | (data) | stdev squared
pvariance | (data) | pstdev squared
multimode | (data) | every most common value
fmean | (data) | the average, as a quick float
quantiles | (data, n=4) | cut points that split the data evenly
median_low | (data) | the lower of the two middle values
median_high | (data) | the higher of the two middle values
geometric_mean | (data) | the average for growth rates
harmonic_mean | (data) | the average for speeds
correlation | (x, y) | how closely two lists move together
linear_regression | (x, y) | the best straight line`),
  functools: M(`
reduce | (fn, iterable) | fold a list down to one value
lru_cache | (maxsize=128) | remember answers a function already gave
cache | (fn) | remember every answer a function gave
partial | (fn, *args) | a function with some values filled in
wraps | (fn) | keep a function's name inside a decorator
cmp_to_key | (fn) | use a compare function for sorting
total_ordering | (cls) | fill in the missing < > methods
cached_property | (fn) | a property worked out once`),
  copy: M(`
copy | (x) | a copy of the outside only
deepcopy | (x) | a copy of everything inside too`),
  file: M(`
read | () | everything in the file, as text
readline | () | the next line
readlines | () | a list of every line
write | (text) | put text in the file
close | () | finished with the file`),
};
METHODS.bool = METHODS.int;
METHODS.frozenset = METHODS.set.filter((r) => !/^(add|remove|discard|pop|update|clear)$|_update$/.test(r[0]));
METHODS.OrderedDict = [...METHODS.dict, ["move_to_end", "(key)", "move a key to the end"]];
METHODS.defaultdict = [...METHODS.dict, ["default_factory", "", "what makes the value for a new key"]];
METHODS.Counter = [["most_common", "(n)", "the n most common items, with their counts"], ["elements", "()", "each item, as many times as it was counted"], ["total", "()", "all the counts added up"], ["subtract", "(other)", "take counts away"], ...METHODS.dict.filter((r) => r[0] !== "fromkeys")];
const MODULES = new Set(["heapq", "collections", "math", "random", "itertools", "bisect", "datetime", "json", "re", "time", "string", "statistics", "functools", "copy"]);

// What is `name`? Ask the last run first (exact), then read the code.
function typeFromValue(v, step) {
  if (!v) return null;
  if (v[0] === "s") return "str";
  if (v[0] === "i") return "int";
  if (v[0] === "b") return "bool";
  if (v[0] === "f") return "float";
  const e = deref(v, step);
  if (!e) return null;
  if (e[0] === "obj") return { obj: e[1], fields: Object.keys(e[2]) };
  return e[0];
}
function typeFromTrace(name) {
  if (DT.open) return null; // those pages have no recorded run
  if (PJ.open) { for (const [, rows] of [...PJ.names].reverse()) { const row = rows.find((r) => r[0] === name); if (row) return METHODS[row[1]] && !MODULES.has(row[1]) ? row[1] : null; } return null; }
  const steps = state.trace ? state.trace.steps : [];
  for (let k = steps.length - 1; k >= 0; k--) {
    for (let f = steps[k].f.length - 1; f >= 0; f--) {
      const v = steps[k].f[f].v[name];
      if (v) return typeFromValue(v, steps[k]);
    }
  }
  return null;
}
function elementTypeFromTrace(name) {
  if (PJ.open || DT.open) return null;
  const steps = state.trace ? state.trace.steps : [];
  for (let k = steps.length - 1; k >= 0; k--) {
    for (const fr of steps[k].f) {
      const e = deref(fr.v[name], steps[k]);
      if (!e) continue;
      const first = e[0] === "dict" ? e[1][0] && e[1][0][1] : e[0] === "list" || e[0] === "tuple" || e[0] === "deque" ? e[1][0] : null;
      if (first) return typeFromValue(first, steps[k]);
    }
  }
  return null;
}
// Fields and methods of a user class, read from its source.
function classMembers(cls, code, deep = 0) {
  const out = [], lines = code.split("\n"), at = lines.findIndex((l) => new RegExp(`^\\s*class\\s+${cls}\\b`).test(l)); if (at < 0) return out;
  const pad = lines[at].search(/\S/), parent = /\(\s*([A-Za-z_]\w*)/.exec(lines[at]), block = [lines[at].replace(/^[^:]*:/, "")]; let inner = -1;
  for (const l of lines.slice(at + 1)) { const d = l.search(/\S/); if (d >= 0 && d <= pad) break; if (d > pad && inner < 0) inner = d; block.push(l); }
  const add = (n, sig, say) => { if (!n.startsWith("__") && !out.some((r) => r[0] === n)) out.push([n, sig, say]); };
  for (const l of block) {
    for (const m of l.matchAll(/\bself\.([A-Za-z_]\w*)\s*(?=,|:\s*\w[^=]*=|[-+*\/]?=(?!=))/g)) add(m[1], "", "attribute of " + cls);
    const own = /^\s*([A-Za-z_]\w*)\s*(?::[^=]*)?=(?!=)/.exec(l); if (own && (l.search(/\S/) === inner || l === block[0])) add(own[1], "", `shared by every ${cls}`);
  }
  for (const m of block.join("\n").matchAll(/def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)/g)) add(m[1], `(${m[2].split(",").map((x) => x.trim()).filter((x, i) => x && !(i === 0 && /^(self|cls)$/.test(x))).join(", ")})`, "method of " + cls);
  if (parent && parent[1] !== cls && deep < 5) for (const r of classMembers(parent[1], code, deep + 1)) add(...r);
  return out;
}
const aKind = (t) => `${/^[aeiou]/i.test(t) ? "an" : "a"} ${t}`;
const PLAIN = ["str", "list", "dict", "set", "tuple", "deque", "int", "float"];
// What can come after "receiver."? { label, rows, head }. `sure` rows first; everything else is still there, marked with its own type.
function membersFor(receiver, code, upto) {
  const short = receiver.length > 24 ? "This" : receiver;
  if (receiver === "self") {
    const mine = [...code.slice(0, upto).matchAll(/^class\s+([A-Za-z_]\w*)/gm)].at(-1);
    if (mine) return { label: mine[1], rows: classMembers(mine[1], code), head: `self is ${aKind(mine[1])}` };
  }
  const kin = receiver === "super()" && [...code.slice(0, upto).matchAll(/^\s*class\s+[A-Za-z_]\w*\s*\(\s*([A-Za-z_]\w*)/gm)].at(-1);
  if (kin) return { label: kin[1], rows: [["__init__", "(…)", `set it up the way ${kin[1]} does`], ...classMembers(kin[1], code)], head: `super() is the parent, ${kin[1]}` };
  if (/^[A-Za-z_]\w*$/.test(receiver) && new RegExp(`^\\s*class\\s+${receiver}\\b`, "m").test(code)) return { label: receiver, rows: classMembers(receiver, code), head: `${receiver} is your class` };
  let t = kindOf(receiver, { code, upto });
  if (t && typeof t === "object") {
    const rows = classMembers(t.obj, code);
    for (const f of t.fields) if (!rows.some((r) => r[0] === f)) rows.unshift([f, "", "attribute of " + t.obj]);
    return { label: t.obj, rows, head: `${short} is ${aKind(t.obj)}` };
  }
  if (t && METHODS[t]) return { label: t, rows: METHODS[t], head: MODULES.has(t) ? `What ${t} can do` : `${short} is ${aKind(t)}` };
  t = guessKind(receiver);
  // Not sure: it could be one of the learner's own objects (cur.next), so those come first.
  const mine = []; if (!t && !DT.open) for (const c of code.matchAll(/^class\s+([A-Za-z_]\w*)/gm)) for (const r of classMembers(c[1], code)) if (!mine.some((x) => x[0] === r[0])) mine.push(r);
  return { label: "any", rows: [...mine, ...othersFor(t, true).filter((r) => !mine.some((x) => x[0] === r[0]))], head: t ? `${short} is probably ${aKind(t)}` : `What can ${short} do? It depends on its type` };
}
// The methods of every ordinary type. The likely type leads; the rest carry their type's name.
function othersFor(first, lead) {
  const rows = [];
  for (const kind of first ? [first, ...PLAIN.filter((k) => k !== first)] : ["list", "dict", "str", ...PLAIN.filter((k) => !/^(list|dict|str)$/.test(k))]) for (const r of METHODS[kind]) {
    const old = rows.find((x) => x[0] === r[0]);
    if (!old) rows.push([r[0], r[1], lead && kind === first ? r[2] : `${kind}: ${r[2]}`]);
  }
  return rows;
}

function pyHint(cm) {
  const cur = cm.getCursor(), line = cm.getLine(cur.line).slice(0, cur.ch), m = /^(.*)\.([A-Za-z_]\w*)?$/.exec(line);
  if (!m || /comment|string/.test(cm.getTokenTypeAt(cur) || "")) return null;
  const from = /^\s*from\s+(\w+)$/.exec(m[1]), typed = m[2] || "", receiver = receiverOf(m[1]), prior = cm.prior || "";
  if (from || !receiver || /^\d/.test(receiver)) return null;
  const { label, rows, head } = membersFor(receiver, prior + cm.getValue(), prior.length + cm.indexFromPos({ line: cur.line, ch: m[1].length - receiver.length }));
  const fits = (list) => list.filter((r) => r[0].toLowerCase().startsWith(typed.toLowerCase()));
  const mine = fits(rows); if (mine.length) return hintList(mine, typed, cur, label, head);
  // Nothing this type can do starts that way. Say so, and show which type does have it.
  return typed.length > 1 && label !== "any" && !MODULES.has(label) ? hintList(fits(othersFor(null)), typed, cur, "other", `${head}, and it can't do this. These types can:`) : null;
}
const LOT = 60; let showAll = false; // drawing 500 rows at once makes a phone stutter
function hintList(rows, typed, cur, label, head) {
  const every = showAll || rows.length <= LOT + 10, list = (every ? rows : rows.slice(0, LOT)).map(([name, sig, doc]) => ({
    text: name,
    sig, doc, label,
    render(el) {
      el.innerHTML = `<span class="h-name">${esc(name)}</span><span class="h-sig">${esc(sig)}</span><span class="h-doc">${esc(doc)}</span>`;
    },
    hint(cm2, data) {
      const call = sig !== "", square = sig[0] === "[";
      const empty = sig === "()";
      cm2.replaceRange(name + (square ? "[]" : call ? "()" : ""), data.from, data.to);
      if (call && !empty) { const c = cm2.getCursor(); cm2.setCursor({ line: c.line, ch: c.ch - 1 }); }
    },
  }));
  if (!list.length) return null;
  showAll = false;
  if (!every) list.push({ text: "", render(el) { el.innerHTML = `<span class="h-name">${rows.length - LOT} more</span><span class="h-sig"></span><span class="h-doc">Type a letter to search them, or pick this to see them all</span>`; }, hint(cm2) { setTimeout(() => { showAll = true; cm2.state.openHints(cm2); }, 0); } });
  const result = { list, from: { line: cur.line, ch: cur.ch - typed.length }, to: cur };
  CodeMirror.on(result, "shown", () => {
    const box = document.querySelector(".CodeMirror-hints");
    if (box && !box.querySelector(".h-head")) box.insertAdjacentHTML("afterbegin", `<li class="h-head">${esc(head)}${rows.length > 8 ? ` · ${rows.length} choices, type to narrow` : ""}</li>`);
  });
  return result;
}

// ---------- names while typing: your variables and functions first, then keywords and built-ins ----------
const KEYWORDS = M(`
def | | define a function
return | | send a value back from a function
if | | run a block when a condition is true
elif | | another condition after if
else | | the block when nothing above matched
for | | loop over every item: for x in items
while | | loop while a condition stays true
in | | membership test, or the items to loop over
not | | logical not
and | | both are true
or | | either is true
break | | leave the loop now
continue | | skip to the next loop round
pass | | do nothing (a placeholder)
class | | define a new type
import | | load a module
from | | import names from a module
lambda | | a small unnamed function
None | | the "no value" value
True | | boolean true
False | | boolean false
is | | same object (use for None)
global | | assign to a module-level name
nonlocal | | assign to an enclosing function's name
with | | open something and close it afterwards
try | | catch errors in a block
except | | handle an error from try
raise | | throw an error
yield | | produce one value from a generator
assert | | stop if a condition is false`);
const BUILTIN_FNS = M(`
len | (x) | number of items
range | (start, stop, step) | a sequence of numbers for loops
print | (*values) | show values in the output
sorted | (iterable, key=None, reverse=False) | a new sorted list
sum | (iterable) | add the numbers up
min | (iterable) | the smallest item
max | (iterable) | the largest item
abs | (x) | absolute value
enumerate | (iterable) | (index, item) pairs for loops
zip | (*iterables) | pair items up across lists
list | (iterable) | make a list
dict | () | make a dict
set | (iterable) | make a set
tuple | (iterable) | make a tuple
str | (x) | make a string
int | (x) | make a whole number
float | (x) | make a decimal number
bool | (x) | True or False
reversed | (seq) | iterate backwards
map | (fn, iterable) | apply fn to every item
filter | (fn, iterable) | keep items where fn is true
any | (iterable) | True if any item is true
all | (iterable) | True if every item is true
isinstance | (x, type) | is x of this type?
round | (x, digits) | round a number
divmod | (a, b) | (a // b, a % b)
pow | (x, y) | x to the power y
ord | (ch) | the number of a character
chr | (n) | the character for a number
input | (prompt) | read a line from the user
type | (x) | the type of x
hash | (x) | the hash of x
id | (x) | identity of an object
iter | (x) | an iterator
next | (it) | next item of an iterator
open | (file) | open a file
repr | (x) | the text Python would show for x
format | (x, spec) | x as text, laid out your way
super | () | the parent class, inside a method
property | (fn) | a method you use like an attribute
staticmethod | (fn) | a method that needs no self
classmethod | (fn) | a method that gets the class
hasattr | (obj, name) | does it have this attribute?
getattr | (obj, name) | read an attribute by name
setattr | (obj, name, value) | set an attribute by name
delattr | (obj, name) | delete an attribute by name
issubclass | (cls, parent) | is one class built from the other?
callable | (x) | True if you can call it with ( )
dir | (x) | list everything x can do
help | (x) | Python's own notes about x
vars | (x) | an object's attributes, as a dict
bin | (n) | the number in binary, as text
hex | (n) | the number in base 16, as text
oct | (n) | the number in base 8, as text
frozenset | (iterable) | a set that can't change
slice | (start, stop, step) | the thing inside [a:b]
complex | (real, imag) | a complex number
bytes | (iterable) | raw bytes
bytearray | (iterable) | raw bytes you can change
memoryview | (bytes) | look at bytes without copying
object | () | the plainest object there is
ascii | (x) | like repr, with only plain characters
eval | (text) | work out an expression written as text
exec | (text) | run code written as text
compile | (text, name, mode) | get code ready to run
globals | () | every name in the program, as a dict
locals | () | every name right here, as a dict
breakpoint | () | stop here and look around
aiter | (x) | an async iterator
anext | (it) | next item of an async iterator`);
const ERRORS = M(`
Exception | | any ordinary error
ValueError | | the right type, but a value that makes no sense
TypeError | | the wrong type for this job
IndexError | | no such place in the list
KeyError | | no such key in the dict
NameError | | a name Python doesn't know
AttributeError | | this type can't do that
ZeroDivisionError | | divided by zero
FileNotFoundError | | no such file
ImportError | | couldn't load a module
ModuleNotFoundError | | no such module
RuntimeError | | something went wrong while running
RecursionError | | a function called itself too many times
NotImplementedError | | this part isn't written yet
StopIteration | | an iterator has nothing left
OverflowError | | the number is too big
AssertionError | | an assert was false
KeyboardInterrupt | | the person stopped the program`);
const MODULE_SAYS = { heapq: "always get the smallest first", collections: "Counter, deque and friends", math: "square roots, pi, rounding", random: "dice, shuffles, choices", itertools: "clever loops", bisect: "find places in a sorted list", datetime: "dates and times", json: "save and load data as text", re: "find patterns in text", time: "clocks and waiting", string: "the alphabet and digits", statistics: "mean, median, spread", functools: "tools for functions", copy: "real copies" };
function userNames(code) {
  const kinds = new Map();
  for (const m of code.matchAll(/^\s*from\s+(\w+)\s+import\s+(.+)$/gm)) for (const n of m[2].split(",").map((x) => x.trim())) { const r = MODULES.has(m[1]) && METHODS[m[1]].find((x) => x[0] === n); if (r) kinds.set(n, ["function", r[1], `${m[1]}: ${r[2]}`]); }
  for (const m of code.matchAll(/^\s*class\s+([A-Za-z_]\w*)/gm)) kinds.set(m[1], ["class", "", "your class"]);
  for (const m of code.matchAll(/^\s*def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)/gm)) {
    kinds.set(m[1], ["function", `(${m[2].split(",").map((p) => p.trim()).filter((p) => p && p !== "self").join(", ")})`, "your function"]);
    for (const p of m[2].split(",")) { const n = p.trim().split(/[:=\s]/)[0].replace(/^\*+/, ""); if (n && n !== "self" && !kinds.has(n)) kinds.set(n, ["parameter", "", "parameter"]); }
  }
  for (const n of definedNames(code)) if (!kinds.has(n)) kinds.set(n, ["variable", "", "your variable"]);
  return [...kinds].map(([name, [kind, sig, doc]]) => {
    const t = typeFromTrace(name);
    const typeName = t && typeof t === "object" ? t.obj : t;
    return [name, kind === "function" ? sig : "", typeName ? `${doc} · ${typeName}` : doc, kind];
  });
}
function nameHint(cm) {
  const cur = cm.getCursor();
  const token = cm.getTokenAt(cur);
  if (token.type && /string|comment/.test(token.type)) return null;
  const line = cm.getLine(cur.line).slice(0, cur.ch);
  const m = line.match(/(^|[^\w.])([A-Za-z_]\w*)$/);
  if (!m) return null;
  const typed = m[2];
  const code = cm.getValue();
  const seen = new Set();
  const rows = [], late = [];
  const push = (name, sig, doc, kind) => {
    if (seen.has(name) || name === typed || !name.toLowerCase().startsWith(typed.toLowerCase())) return;
    seen.add(name);
    rows.push({ name, sig, doc, kind });
  };
  const bring = /^\s*from\s+(\w+)\s+import\s/.exec(line);
  if (/^\s*(import|from)\s+\w*$/.test(line)) { for (const mod of MODULES) push(mod, "", MODULE_SAYS[mod], "module"); }
  else if (bring) { if (!METHODS[bring[1]] || !MODULES.has(bring[1])) return null; for (const [name, , doc] of METHODS[bring[1]]) push(name, "", doc, bring[1]); }
  else { const learn = DT.open ? learnTyped((cm.prior || "") + code, typed) : []; for (const [name, sig, doc, kind] of learn) if (kind !== "sklearn") push(name, sig, doc, kind); for (const [name, sig, doc, kind] of userNames(code)) push(name, sig, doc, kind); late.push(...learn.filter((r) => r[3] === "sklearn")); }
  if (!/^\s*(import|from)\s/.test(line)) {
  for (const [name, , doc] of KEYWORDS) push(name, "", doc, "keyword");
  for (const [name, sig, doc] of BUILTIN_FNS) push(name, sig, doc, "built-in");
  for (const [name, , doc] of ERRORS) push(name, "", doc, "error");
  for (const mod of MODULES) if (new RegExp(`^\\s*(import|from)\\s+${mod}\\b`, "m").test(code)) push(mod, "", "module", "module");
  }
  for (const [name, sig, doc, kind] of late) push(name, sig, doc, kind);
  if (!rows.length) return null;
  const list = rows.slice(0, 40).map((r) => ({
    text: r.name,
    render(el) {
      el.innerHTML = `<span class="h-name">${esc(r.name)}</span><span class="h-sig">${esc(r.sig)} <em class="h-kind" data-kind="${r.kind}">${esc(r.kind)}</em></span><span class="h-doc">${esc(r.doc)}</span>`;
    },
    hint(cm2, data) {
      const call = (r.kind === "function" || r.kind === "built-in" || r.kind === "model") && r.sig !== "";
      cm2.replaceRange(r.name + (call ? "()" : ""), data.from, data.to);
      if (call && r.sig !== "()") { const c = cm2.getCursor(); cm2.setCursor({ line: c.line, ch: c.ch - 1 }); }
    },
  }));
  return { list, from: { line: cur.line, ch: cur.ch - typed.length }, to: cur };
}
// One hint source for the editor: members after a dot, names otherwise.
function anyHint(cm) {
  if (DT.open) { const d = dataHint(cm); if (d !== undefined) return d; }
  return pyHint(cm) || nameHint(cm);
}

function attachHints(cm0) {
  if (!CodeMirror.showHint) return;
  const open = (cm) => cm.showHint({ hint: anyHint, completeSingle: false, closeCharacters: /[\s()\[\]{};:>,=+\-*/]/ });
  cm0.state.openHints = open;
  cm0.on("inputRead", (cm, change) => {
    if (change.text.length !== 1) return;
    const text = change.text[0];
    const before = cm.getLine(change.from.line).slice(0, change.from.ch + text.length);
    // Typing (or pasting) text that ends in "." right after a name, a ] or a string.
    if (text.endsWith(".")) {
      const left = before.slice(0, -1);
      if (/[\w\]"')]$/.test(left) && !/\d$/.test(left.replace(/[A-Za-z_]\w*$/, "x"))) open(cm);
      return;
    }
    // On a Data page, a space after "from sklearn.tree import" opens what's in that part.
    if (text === " " && DT.open && /^\s*from\s+[\w.]+\s+import\s+(.*,\s*)?$/.test(before)) { setTimeout(() => open(cm), 0); return; }
    // Typing a name: suggest once it is two letters long, unless the list is already open.
    if (/^[A-Za-z_0-9]+$/.test(text) && !cm.state.completionActive) {
      const word = before.match(/(^|[^\w.])([A-Za-z_]\w*)$/);
      if (word && (word[2].length >= 2 || (DT.open && /["'][A-Za-z_]$/.test(before))) && !/^\s*(def|class)\s+\w*$/.test(before)) open(cm);
    }
  });
  cm0.addKeyMap({ "Ctrl-Space": open, "Cmd-I": open });
}
