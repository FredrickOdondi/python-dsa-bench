// The Data pages' drop-down, held against real pandas, numpy and matplotlib. Every lesson program runs with a recorder on each dot:
// it notes what really stood there. The editor's guess has to match, and the word after the dot has to be on offer.
import { readFileSync } from "node:fs"; import { join } from "node:path"; import { pythonJobs } from "./python.mjs"; import { programsIn } from "./check-words.mjs";
const MORE = `import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
df = pd.read_csv("market.csv")
num = df.select_dtypes("number").columns[0]
word = df.select_dtypes("object").columns[0]
df.head(3).describe().T.shape
df.dtypes.index.tolist()
df.columns.tolist()
df["a"] = 1.5
df["b"] = np.arange(len(df))
df["w"] = "Ab c"
df[["a", "b"]].mean().round(1).max()
df.groupby("w")["a"].mean().sort_values().index.tolist()
df.groupby("w")[["a", "b"]].sum().reset_index().head()
df.groupby("w").size().max()
df.groupby("w")["a"].agg(["mean", "max"]).columns
(df["a"] + df["b"]).clip(0, 3).cumsum()
(df["a"] > 1).sum()
df[df["a"] > 1]["b"].median()
df[(df["a"] > 1) & (df["b"] < 9)].tail()
df.loc[df["a"] > 1, "b"].std()
df.loc[df["a"] > 1].shape
df.iloc[0].to_dict()
df.iloc[2:5].index
df.iloc[:, 0].unique().tolist()
df["w"].str.lower().str.split(" ").str.len()
df["d"] = pd.to_datetime(["2024-01-02"] * len(df))
when = pd.to_datetime(df["d"])
when.dt.day_name().value_counts().head()
day = pd.Timestamp("2024-01-02")
day.strftime("%d")
df["a"].rolling(3).mean().dropna()
df.a.fillna(0).astype(int).to_numpy().reshape(-1, 1)
marks = np.array([3, 1, 2])
marks.sort()
marks[marks > 1].mean()
(marks * 2).round().tolist()
np.random.rand(3).max()
maker = np.random.default_rng(1)
maker.integers(0, 5, size=3).sum()
np.linalg.norm(marks)
np.where(df["a"] > 1, 1, 0).sum()
np.sqrt(df["a"]).max()
np.linspace(0, 1, 5).shape
fig, ax = plt.subplots()
ax.set_title("x")
ax.legend
fig.suptitle("y")
two, (left, right) = plt.subplots(1, 2)
left.bar(["a"], [1])
df["a"].plot().set_ylabel("n")
plt.gca().get_xlim()
for name, pile in df.groupby("w"):
    pile["a"].sum()
    pile.shape
for i, row in df.head(2).iterrows():
    row.to_dict()
def top(table, n=2):
    return table.nlargest(n, "a")
top(df).index
pd.concat([df, df]).drop_duplicates().merge(df, on="b").columns
pd.DataFrame({"x": [1]}).assign(y=2).to_string()
pd.crosstab(df["w"], df["a"]).values.sum()
df["a"].mean().is_integer()
names = df["w"].tolist()
names.append("z")
names[0].isdigit()
total = 0
for w in names:
    w.strip().upper()
gap = df["a"].max() - df["a"].min()
`;
const LEARN = `import pandas as pd
import sklearn
from sklearn import metrics, tree
from sklearn.cluster import KMeans
from sklearn.compose import make_column_transformer
from sklearn.decomposition import PCA
from sklearn.ensemble import RandomForestClassifier as Forest, GradientBoostingRegressor
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.linear_model import LinearRegression, LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix
from sklearn.model_selection import GridSearchCV, cross_val_score, train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
df = pd.read_csv("members.csv")
cols = ["visits", "months"]
train, test = train_test_split(df, test_size=60, random_state=1)
train.head().shape
X_train, X_test, y_train, y_test = train_test_split(df[cols], df["left"], random_state=1)
X_test.mean()
y_train.value_counts()
model = Forest(n_estimators=5, random_state=0).fit(X_train, y_train)
model.score(X_test, y_test)
model.feature_importances_.round(2)
model.predict(X_test).tolist()
model.predict_proba(X_test).max()
model.classes_.tolist()
model.estimators_
one = tree.DecisionTreeClassifier(max_depth=2)
one.fit(train[cols], train["left"]).get_depth()
one.get_n_leaves()
metrics.accuracy_score(y_test, model.predict(X_test))
line = LinearRegression()
line.fit(df[["visits"]], df["months"])
line.coef_.round(1)
line.intercept_
ruler = StandardScaler()
flat = ruler.fit_transform(df[cols])
flat.mean()
ruler.mean_.round(1)
ruler.inverse_transform(flat).shape
pegs = KMeans(3, n_init=3, random_state=0).fit(flat)
pegs.cluster_centers_.round(1)
pegs.labels_.tolist()
pegs.inertia_
steps = make_pipeline(StandardScaler(), LogisticRegression())
steps.fit(X_train, y_train).score(X_test, y_test)
steps.named_steps
hunt = GridSearchCV(tree.DecisionTreeClassifier(), {"max_depth": [1, 2]}, cv=3)
hunt.fit(X_train, y_train)
hunt.best_params_
hunt.best_estimator_
cross_val_score(one, df[cols], df["left"], cv=3).mean()
confusion_matrix(y_test, model.predict(X_test)).ravel()
mix = make_column_transformer((OneHotEncoder(), ["left"]), remainder="passthrough")
mix.fit(df).get_feature_names_out()
PCA(1).fit(flat).components_.shape
words = CountVectorizer()
words.fit(["a cat", "a dog"])
words.vocabulary_
sklearn.metrics.accuracy_score(y_test, y_test)
`;
const PY = `import sys, json, ast, io, os, contextlib, warnings
warnings.simplefilter("ignore"); os.chdir(DATADIR)
import matplotlib; matplotlib.use("agg")
import matplotlib.pyplot as plt, numpy as np, pandas as pd
from matplotlib.axes import Axes
from matplotlib.figure import Figure
from pandas.core.groupby import DataFrameGroupBy, SeriesGroupBy
from pandas.core.window import Rolling
S = pd.Series(["a"]); STR = type(S.str)
KINDS = [(pd.DataFrame, "table"), (pd.Series, "column"), (pd.Index, "index"), (STR, "str"), (DataFrameGroupBy, "group"), (SeriesGroupBy, "pile"), (Rolling, "roll"), (np.ndarray, "array"), (np.random.Generator, "rng"), (Axes, "axes"), (Figure, "figure"), (pd.Timestamp, "date"), (pd.plotting.PlotAccessor, "plot")]
def kind(v):
    if v is pd: return "pd"
    if v is np: return "np"
    if v is plt: return "plt"
    if v is np.random: return "random"
    if v is np.linalg: return "linalg"
    for t, k in KINDS:
        if isinstance(v, t): return k
    if "Properties" in type(v).__name__: return "dt"
    if v.__class__.__module__.startswith("sklearn") and type(v).__name__ != "Bunch": return "model:" + type(v).__name__
    if isinstance(v, type(sys)) and v.__name__.startswith("sklearn"): return v.__name__.replace("sklearn", "sk", 1)
    return "py:" + type(v).__name__
def record(code):
    seen = {}
    class W(ast.NodeTransformer):
        def visit_Attribute(self, node):
            v = node.value; key = (v.end_lineno, v.end_col_offset, node.attr); self.generic_visit(node)
            node.value = ast.copy_location(ast.Call(ast.Name("__rec", ast.Load()), [node.value, ast.Constant(key)], []), v); return node
    def rec(v, key): seen.setdefault(key, set()).add(kind(v)); return v
    err = ""
    try:
        tree = ast.fix_missing_locations(W().visit(ast.parse(code)))
        with contextlib.redirect_stdout(io.StringIO()): exec(compile(tree, "x", "exec"), {"__rec": rec, "__name__": "__main__"})
    except Exception as e: err = type(e).__name__ + ": " + str(e)[:90]
    plt.close("all"); return {"dots": [[*k, sorted(v)] for k, v in seen.items()], "err": err}
print(json.dumps([record(c) for c in json.load(sys.stdin)]))`;
export async function checkDataWords(here, content, names) {
  const read = (f) => readFileSync(join(here, f), "utf8"), problems = [], files = content.files;
  const K = new Function("DATA_ALL", "DFILES", `const state = { trace: null }, PJ = { open: false }, DT = { open: true }, deref = () => null, esc = String, definedNames = () => new Set(), CodeMirror = {};\n${["autocomplete.js", "kinds.js", "data-words.js", "data-kinds.js", "learn-kinds.js"].map(read).join("\n")}\nreturn { DATA_WORDS, LEADS, KIND_SAYS, METHODS, receiverOf, dataKind, dataMembers, membersFor, kindOf, learnNames, learnRows, homeRows, SK, PART_SAYS, LEARN_SAYS, MODEL_SAYS };`)(names, files);
  for (const k in K.DATA_WORDS) for (const r of K.DATA_WORDS[k]) { const where = k === "press" ? ["group"] : [k]; if (r.length !== 3 || !r[2]) problems.push(`${k}.${r[0]}: the row is broken`); if (k !== "model" && !where.some((w) => names[w].some((x) => x[0] === r[0]))) problems.push(`${k}.${r[0]} is offered, but the site's Python doesn't have it`); }
  // scikit-learn: every plain-English line has to be about something the site's version really has.
  const all = K.learnNames(), can = new Set(Object.values(names.sk.models).flat().map((r) => (typeof r === "string" ? r : r[0])));
  for (const n in K.LEARN_SAYS) if (!all.has(n)) problems.push(`scikit-learn has no ${n}`); for (const n in K.MODEL_SAYS) if (!can.has(n)) problems.push(`no model has ${n}`);
  for (const [n] of names.sk.home) if (!K.PART_SAYS[n]) problems.push(`nothing to say about sklearn.${n}`); for (const n in names.sk.models) for (const r of K.learnRows(n)) if (r.length !== 3 || !r[0] || !r[2] || r.some((x) => typeof x !== "string")) problems.push(`${n}.${r[0]}: the row is broken`);
  for (const k in names) if (k !== "sk" && !K.KIND_SAYS[k]) problems.push(`nothing to say about ${k}`);
  const programs = [MORE, LEARN, ...new Set(programsIn([content.lessons, content.reports]).filter((c) => /import (pandas|numpy|matplotlib)|^\s*import .* as (pd|np|plt)/m.test(c)))];
  const got = await pythonJobs(["-I", "-c", PY.replace("DATADIR", JSON.stringify(join(here, "data")))], programs);
  for (const g of got.slice(0, 2)) if (g.err) problems.push(`the check's own program stops: ${g.err}`);
  let count = 0, sure = 0; const seen = new Set(), lost = new Set(), say = (s, line) => { if (!seen.has(s)) { seen.add(s); problems.push(`${s}\n      ${line.trim()}`); } };
  got.forEach((g, i) => {
    const code = programs[i], lines = code.split("\n"), starts = []; let at = 0; for (const l of lines) { starts.push(at); at += l.length + 1; }
    for (const [row, col, attr, real] of g.dots) {
      const line = lines[row - 1], near = Buffer.from(line).subarray(0, col).toString(), left = near + /^[\s)]*/.exec(line.slice(near.length))[0].trimEnd(), own = K.receiverOf(left); if (!own || attr.startsWith("_")) continue; count++;
      const C = { code, upto: starts[row - 1] + left.length - own.length }, guess = K.dataKind(own, C), rows = K.dataMembers(own, C) || K.membersFor(own, code, C.upto);
      if (guess) sure++; else if (!real[0].startsWith("py:")) lost.add(`${own} is ${real}`);
      if (guess && !real.includes(guess) && !(guess === "model" && real[0].startsWith("model:")) && !(guess === "number" && real.every((r) => /^py:(float|int)/.test(r)))) say(`${own} looks like ${guess}, but it's really ${real}`, line);
      const plain = !guess && K.kindOf(own, C); if (typeof plain === "string" && !real[0].startsWith("py:")) say(`${own} looks like ${plain}, but it's really ${real}`, line);
      if (!rows.rows.some((r) => r[0] === attr) && !real[0].startsWith("py:")) say(`${own}.${attr} isn't offered (${rows.head})`, line);
    }
  });
  return { problems, count, sure, lost: [...lost], programs: programs.length, words: Object.entries(names).reduce((n, [k, r]) => n + (k === "sk" ? 0 : r.length), 0), learn: all.size, models: Object.keys(names.sk.models).length };
}
