// What the learner's own code can say on these pages, for the drop-downs.
const DATA_WORDS = {
  pd: M(`
read_csv | (file) | read a file into a table
to_datetime | (column) | turn text into real dates
DataFrame | (data) | make a table from a dictionary or a list
crosstab | (column, column) | count every pair of values
Series | (list) | make one column
concat | (tables) | stack tables on top of each other
merge | (left, right, on=column) | tie two tables together
cut | (column, edges) | sort numbers into bands
pivot_table | (table, index=, columns=, values=) | a summary table, across and down`),
  np: M(`
hypot | (across, up) | how far apart: the slanted distance
polyfit | (across, up, 1) | the best line: slope, then start
polyval | (model, x) | what the model says at x
linspace | (from, to, n) | n evenly spaced numbers
array | (list) | make an array
arange | (start, stop, step) | numbers in even steps
where | (question, yes, no) | pick a value depending on the answer
mean | (values) | the average
median | (values) | the middle value
sum | (values) | add everything up
sqrt | (x) | square root
round | (x, decimals) | round the numbers
zeros | (n) | an array of zeros
ones | (n) | an array of ones
unique | (values) | the different values
random |  | random numbers
nan |  | a hole: not a number`),
  plt: M(`
bar | (names, heights) | one bar for each name
barh | (names, lengths) | bars lying down
plot | (across, up) | a line
scatter | (across, up) | one pin for each row
hist | (column, bins=12) | how the values pile up
title | (text) | say what you found
xlabel | (text) | what goes across
ylabel | (text) | what goes up
legend | () | say which colour is which
ylim | (floor, roof) | where the up-axis starts and stops
axhline | (y) | a level line
axvline | (x) | an upright line
vlines | (x, from, to) | springs from one height to another
figure | () | start a new chart
subplots | (rows, columns) | several charts side by side
show | () | show the chart now
savefig | (name) | save the picture in a file
pie | (sizes, labels=names) | slices of a whole
boxplot | (columns) | the middle and the spread
xticks | (places, labels) | the marks along the bottom
yticks | (places, labels) | the marks up the side
xlim | (left, right) | where the across-axis starts and stops
grid | () | faint lines behind the chart
text | (x, y, words) | write on the chart
annotate | (words, xy=(x, y)) | write next to a point
tight_layout | () | stop things from overlapping`),
  str: M(`
strip | () | take the spaces off both ends
lower | () | small letters
upper | () | capital letters
title | () | Capital At The Start
replace | (old, new) | swap one piece of text for another
contains | (text) | True where the text is inside
startswith | (text) | True where it begins like this
endswith | (text) | True where it ends like this
split | (sep) | cut each one into a list of parts
len | () | how many characters in each one
count | (text) | how many times it turns up in each one
slice | (start, stop) | a piece of each one
get | (place) | the character or part at a place
isdigit | () | True where it's all digits
isalpha | () | True where it's all letters
isalnum | () | True where it's all letters or digits
isnumeric | () | True where it's all numbers
isdecimal | () | True where it's all 0 to 9
isspace | () | True where it's only spaces
isupper | () | True where the letters are all capitals
islower | () | True where the letters are all small
istitle | () | True where Every Word Starts Like This
capitalize | () | one capital at the start
swapcase | () | capitals become small, small become capitals
casefold | () | small letters, made for comparing
lstrip | () | take the spaces off the left
rstrip | () | take the spaces off the right
zfill | (width) | put zeros on the left to reach width
pad | (width) | add spaces to reach width
center | (width) | spaces on both sides to reach width
ljust | (width) | spaces on the right to reach width
rjust | (width) | spaces on the left to reach width
find | (text) | the place it starts, or -1
extract | (pattern) | pull out the part that fits a pattern
findall | (pattern) | every part that fits a pattern
match | (pattern) | True where it starts with a pattern
fullmatch | (pattern) | True where all of it fits a pattern
join | (sep) | glue the parts of each list together
cat | (sep) | glue the whole column into one text
repeat | (n) | say each one n times
removeprefix | (text) | drop this start
removesuffix | (text) | drop this end
partition | (sep) | before, sep and after, in three columns`),
  dt: M(`
day_name | () | Monday, Tuesday…
month_name | () | January, February…
hour |  | the hour
day |  | the day of the month
month |  | the month as a number
year |  | the year
date |  | the date without the time`),
  array: M(`
mean | () | the average
sum | () | add everything up
min | () | the smallest
max | () | the biggest
argmin | () | the place of the smallest
argmax | () | the place of the biggest
round | (decimals) | round the numbers
shape |  | how long and how wide
reshape | (rows, columns) | lay the same numbers out differently
tolist | () | turn it into a Python list`),
  axes: M(`
set_title | (text) | say what you found
set_xlabel | (text) | what goes across
set_ylabel | (text) | what goes up
bar | (names, heights) | one bar for each name
plot | (across, up) | a line
scatter | (across, up) | one pin for each row
hist | (column, bins=12) | how the values pile up
legend | () | say which colour is which
set_ylim | (floor, roof) | where the up-axis starts and stops
axhline | (y) | a level line
axvline | (x) | an upright line`),
  figure: M(`
savefig | (name) | save the picture in a file
suptitle | (text) | one title over every chart
tight_layout | () | stop the charts from overlapping
add_subplot | () | add a chart`),
  date: M(`
day_name | () | Monday, Tuesday…
month_name | () | January, February…
strftime | (format) | the date as text, written your way
year |  | the year
month |  | the month as a number
day |  | the day of the month
hour |  | the hour`),
  random: M(`
randint | (low, high, size=n) | random whole numbers, high left out
rand | (n) | random decimals from 0 to 1
normal | (mean, spread, size=n) | random numbers near mean
choice | (list) | pick one at random
shuffle | (list) | shuffle it in place
seed | (n) | get the same random numbers every run
default_rng | (seed) | the newer way to make random numbers`),
  rng: M(`
integers | (low, high, size=n) | random whole numbers, high left out
random | (n) | random decimals from 0 to 1
normal | (mean, spread, size=n) | random numbers near mean
choice | (list) | pick one at random
shuffle | (list) | shuffle it in place`),
  index: M(`
tolist | () | turn the labels into a Python list
unique | () | the different labels`),
  model: M(`
fit | (columns, answers) | learn from examples
predict | (columns) | ask it for answers
score | (columns, answers) | the share it gets right`),
  press: M(`
sum | () | add each pile up
mean | () | the average of each pile
median | () | the middle of each pile
count | () | how many in each pile
max | () | the biggest in each pile
min | () | the smallest in each pile
size | () | how many rows in each pile`),
  column: M(`
sum | () | add them up
mean | () | the average
median | () | the one in the middle
max | () | the biggest
min | () | the smallest
count | () | how many aren't holes
value_counts | () | how often each one turns up
mode | () | the value that turns up most
map | (dictionary) | swap each value for another
nunique | () | how many different ones
unique | () | the different ones
isna | () | True where there's a hole
fillna | (value) | fill the holes
astype | (kind) | change the kind, like int
isin | (list) | True where the value is in the list
corr | (other) | how closely two columns move together
rolling | (n) | a sliding window of n rows
round | (n) | round the numbers
abs | () | drop the minus signs
sort_values | (ascending=False) | biggest first
sample | (n, random_state=1) | pick some at random
head | (n) | the first n
index |  | the labels down the side
str |  | things you can do to text
dt |  | things you can ask a date
std | () | how spread out they are
describe | () | a quick summary
quantile | (0.25) | the value a quarter of the way up
idxmax | () | the label of the biggest
idxmin | () | the label of the smallest
between | (low, high) | True where it's in between
replace | (old, new) | swap one value for another
cumsum | () | a running total
diff | () | the change from the row before
shift | (n) | slide everything down n rows
apply | (function) | run your function on each value
tolist | () | turn it into a Python list
plot |  | draw it straight away`),
  table: M(`
head | (n) | the first n rows
tail | (n) | the last n rows
shape |  | rows, columns
columns |  | the names of the columns
sort_values | (column, ascending=False) | put the rows in order
nsmallest | (n, column) | the n rows with the smallest values
nlargest | (n, column) | the n rows with the biggest values
idxmin | (axis=1) | in each row, the column with the smallest value
groupby | (column) | deal the rows into piles
merge | (other, on=column) | tie two tables together
dropna | () | drop rows with a hole
fillna | (value) | fill the holes
drop_duplicates | () | drop repeated rows
isna | () | True where there's a hole
loc | [label] | a row by its label
iloc | [place] | a row by its place
sample | (n, random_state=1) | pick some rows at random
describe | () | a quick summary of the numbers
info | () | the columns and what they hold
drop | (columns=names) | leave some columns out
rename | (columns={old: new}) | give columns new names
assign | (name=values) | a copy with a new column
query | (question) | keep the rows that answer yes
reset_index | () | turn the labels back into a column
set_index | (column) | use a column as the labels
mean | (numeric_only=True) | the average of every column
sum | () | add up every column
corr | (numeric_only=True) | which columns move together
pivot_table | (index=, columns=, values=) | a summary table, across and down
plot |  | draw it straight away
to_csv | (name) | save it in a file`),
};
// The drop-down after a dot, and the column names after ["
function dataHint(cm) {
  const cur = cm.getCursor(), line = cm.getLine(cur.line).slice(0, cur.ch), prior = cm.prior || "", code = prior + cm.getValue();
  const fits = (rows, typed) => rows.filter((r) => r[0].toLowerCase().startsWith(typed.toLowerCase()));
  const inName = /(?:\[|by=|on=|groupby\(|sort_values\(|merge\([^)]*)\s*\[?(["'])(\w*)$/.exec(line);
  if (inName) { const list = fits([...columnsIn(code)].map((c) => [c, "", "a column in your table"]), inName[2]).filter((r) => r[0] !== inName[2]); return list.length ? hintList(list, inName[2], cur, "column", "Columns in your table") : null; }
  if (/^\s*(from|import)\s/.test(line)) return bringHint(cm);
  const m = /^(.*)\.([A-Za-z_]\w*)?$/.exec(line); if (!m || /comment|string/.test(cm.getTokenTypeAt(cur) || "")) return undefined;
  const typed = m[2] || "", own = receiverOf(m[1]); if (!own || /^\d/.test(own)) return undefined;
  const got = dataMembers(own, { code, upto: prior.length + cm.indexFromPos({ line: cur.line, ch: m[1].length - own.length }) }); if (!got) return undefined;
  const mine = fits(got.rows, typed); if (mine.length) return hintList(mine, typed, cur, got.label, got.head);
  if (typed.length < 2) return null; if (!got.sure || /^(pd|np|plt|random|linalg)$/.test(got.label)) return got.sure ? null : undefined;
  // This kind of thing can't do that. Show who can.
  const others = []; for (const k of ["column", "table", "str", "dt", "array", "axes"]) if (k !== got.label) for (const r of fits(rowsFor(k), typed)) if (!others.some((x) => x[0] === r[0])) others.push([k === "str" || k === "dt" ? `${k}.${r[0]}` : r[0], r[1], `${k === "str" ? "a column of text" : k === "dt" ? "a column of dates" : KIND_SAYS[k].replace(/^an? /, "")}: ${r[2]}`]);
  for (const r of fits(othersFor(null), typed)) if (!others.some((x) => x[0] === r[0])) others.push(r);
  return others.length ? hintList(others, typed, cur, "other", `${got.head}, and it can't do this. These can:`) : null;
}
