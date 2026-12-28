// scikit-learn in the drop-down. DATA_ALL.sk holds every name in the site's version (data-sklearn.json): what each part has
// to import, and what every model can do. Inlined after data-kinds.js. A made model is "model:KMeans"; a part is "sk.cluster".
const SK = () => DATA_ALL.sk || { home: [], parts: {}, models: {}, shared: {} };
const plain = (text) => Object.fromEntries(text.trim().split("\n").map((l) => l.split(" | ")));
const PART_SAYS = plain(`
base | the pieces every model is built from
calibration | make a model's percentages honest
cluster | find groups nobody labelled
compose | treat different columns in different ways
covariance | how columns move together
cross_decomposition | match two tables of columns
datasets | small sets to practise on
decomposition | squeeze many columns into a few
discriminant_analysis | draw lines between groups
dummy | the lazy guess every model has to beat
ensemble | many trees voting together
exceptions | the warnings scikit-learn can give
experimental | things still being tried out
feature_extraction | turn text and pictures into numbers
feature_selection | keep only the columns that help
gaussian_process | smooth guesses that say how sure they are
impute | fill the holes
inspection | see what a model really uses
isotonic | a line that only goes up
kernel_approximation | quick shortcuts for curved models
kernel_ridge | a curved line, held back from going wild
linear_model | straight lines, and yes-or-no from a line
manifold | flatten many columns into a map
metrics | mark the answers: scores and mistakes
mixture | groups that may overlap
model_selection | split, test and tune fairly
multiclass | more than two answers
multioutput | more than one answer at once
naive_bayes | quick guesses from counting
neighbors | ask the nearest rows
neural_network | small neural networks
pipeline | join the steps into one model
preprocessing | get columns ready: scale them, turn words into numbers
random_projection | squash many columns quickly
semi_supervised | learn when only a few rows are labelled
svm | draw the widest street between two groups
tree | trees of questions
utils | small helpers`);
const LEARN_SAYS = plain(`
train_test_split | shuffle the rows and lock some away
cross_val_score | test it several times, each time on different rows
cross_val_predict | an honest guess for every row
GridSearchCV | try every setting and keep the best
RandomizedSearchCV | try some settings and keep the best
KFold | cut the rows into equal parts to take turns
StratifiedKFold | the same, with a fair share of each answer in every part
TimeSeriesSplit | always learn from the past, test on what came next
learning_curve | does it get better with more rows?
validation_curve | scores for each value of one setting
DecisionTreeClassifier | a tree of questions that picks an answer
DecisionTreeRegressor | a tree of questions that guesses a number
export_text | read a tree's questions as text
plot_tree | draw a tree
RandomForestClassifier | many trees that vote
RandomForestRegressor | many trees that share out a number
GradientBoostingClassifier | trees that fix each other's mistakes
GradientBoostingRegressor | the same, for guessing a number
KNeighborsClassifier | the nearest rows vote
KNeighborsRegressor | the average of the nearest rows
NearestNeighbors | find the rows most like this one
LinearRegression | the best straight line through the points
Ridge | a straight line, held back from going wild
Lasso | a straight line that drops columns it doesn't need
LogisticRegression | how likely is a yes?
KMeans | find groups and their middles
DBSCAN | find crowded spots, whatever their shape
AgglomerativeClustering | join the closest rows until groups are left
StandardScaler | put columns on one ruler: how far from the mean
MinMaxScaler | put columns on one ruler: 0 to 1
OneHotEncoder | one column of 0 and 1 for each word
OrdinalEncoder | give each word a number
LabelEncoder | give each answer a number
PolynomialFeatures | add squares, so a line can bend
SimpleImputer | fill holes with the mean, the middle or the commonest
PCA | squeeze many columns into a few
make_pipeline | join steps into one model, in order
Pipeline | steps joined into one model, each with a name
make_column_transformer | treat different columns in different ways
ColumnTransformer | treat different columns in different ways
DummyClassifier | always gives the commonest answer
DummyRegressor | always gives the average
MultinomialNB | guesses from word counts
GaussianNB | quick guesses from means and spreads
CountVectorizer | count the words in each message
TfidfVectorizer | count words, and make rare ones matter more
SVC | the widest street between two groups
MLPClassifier | a small neural network
accuracy_score | the share it got right
precision_score | when it says yes, how often is it right?
recall_score | of the real ones, how many did it catch?
f1_score | precision and recall in one number
confusion_matrix | count each kind of right and wrong
classification_report | precision and recall for every answer
ConfusionMatrixDisplay | draw the table of rights and wrongs
mean_absolute_error | how far off, on a usual guess
mean_squared_error | the average miss, squared
root_mean_squared_error | the usual miss, with big ones counting more
r2_score | 1 is perfect, 0 is no better than the mean
silhouette_score | how well apart are the groups? 1 is best
roc_auc_score | how well it puts yes above no
permutation_importance | shuffle a column and see how much worse it gets
make_blobs | make practice groups
make_classification | make practice rows with answers
load_iris | 150 flowers of three kinds`);
// What a model can do, in plain English. Shown only where scikit-learn means the same thing.
const MODEL_SAYS = plain(`
fit_predict | find the groups and give each row its number
fit_transform | learn from the columns, then change them
transform | change the columns the way it learned
inverse_transform | turn them back into the real numbers
predict_proba | how likely is each answer?
decision_function | how far each row is from the border
kneighbors | how far away the nearest rows are, and which ones
classes_ | the answers it can give
coef_ | how much each column counts
intercept_ | where the line starts when every column is 0
feature_importances_ | how much it leaned on each column
feature_names_in_ | the columns it learned from
n_features_in_ | how many columns it learned from
cluster_centers_ | the middle of each group
labels_ | the group each row landed in
inertia_ | how far the rows are from their middles, in total
mean_ | the mean of each column
scale_ | the spread of each column
components_ | how the old columns mix into the new ones
explained_variance_ratio_ | how much each new column keeps
best_params_ | the settings that won
best_score_ | the winner's score
best_estimator_ | the model that won
cv_results_ | every setting and its score
named_steps | the steps, by name
vocabulary_ | the words it knows
get_depth | how many questions deep it goes
get_n_leaves | how many boxes it ends in
get_params | its settings
set_params | change its settings
from_predictions | draw it from the right answers and the guesses
from_estimator | draw it from the model and the rows`);
const LEARN_FIRST = "fit predict score predict_proba transform fit_transform fit_predict from_predictions from_estimator plot split best_params_ best_score_ best_estimator_ coef_ intercept_ feature_importances_ cluster_centers_ labels_ inertia_ classes_ named_steps".split(" ");
const partRow = ([name, sig, doc]) => [name, sig, LEARN_SAYS[name] || doc];
const partFirst = (rows) => [...rows.filter((r) => LEARN_SAYS[r[0]]), ...rows.filter((r) => !LEARN_SAYS[r[0]])].map(partRow);
const homeRows = () => SK().home.map(([n]) => [n, "", PART_SAYS[n] || "a part of scikit-learn"]);
// Every importable name → the parts that have it.
let learnAll = null;
function learnNames() {
  if (learnAll?.size) return learnAll; learnAll = new Map();
  for (const part in SK().parts) for (const r of SK().parts[part]) if (!learnAll.has(r[0])) learnAll.set(r[0], { part, row: partRow(r), model: !!SK().models[r[0]] });
  return learnAll;
}
// Everything one model can do: the useful things first, in plain English.
const modelRows = {};
function learnRows(name) {
  if (modelRows[name]) return modelRows[name]; const own = SK().models[name]; if (!own) return DATA_WORDS.model;
  const lead = Object.fromEntries(DATA_WORDS.model.map((r) => [r[0], r]));
  const rows = own.map((r) => (typeof r === "string" ? [r, ...SK().shared[r]] : r)).map(([n, sig, doc]) => {
    if (n === "fit") return [n, LEARN_GROUPS.test(name) ? "(columns)" : lead.fit[1], LEARN_GROUPS.test(name) ? "learn from the columns" : lead.fit[2]];
    if (n === "predict") return [n, lead.predict[1], LEARN_GROUPS.test(name) ? "which group is each row in?" : lead.predict[2]];
    if (n === "score") return LEARN_GROUPS.test(name) ? [n, "(columns)", doc] : [n, lead.score[1], /coefficient of determination/i.test(doc) ? "1 is perfect, 0 is no better than the mean" : /accuracy/i.test(doc) ? lead.score[2] : "how well it does"];
    return [n, sig.replace(/\bX\b/, "columns").replace(/\by\b/, "answers"), MODEL_SAYS[n] || doc];
  });
  const rank = (r) => { const i = LEARN_FIRST.indexOf(r[0]); return i < 0 ? 99 : i; };
  return (modelRows[name] = rows.map((r, i) => [r, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map((x) => x[0]));
}
const LEARN_GROUPS = /(KMeans|Clustering|DBSCAN|OPTICS|MeanShift|Birch|AffinityPropagation|Mixture|PCA|NMF|SVD|Scaler|Encoder|Imputer|Vectorizer|Transformer|PolynomialFeatures|NearestNeighbors|KernelDensity|IsolationForest|OneClassSVM|TSNE|Isomap|MDS|Normalizer|Binarizer|KBinsDiscretizer)$/;
const LEARN_ARRAYS = /^(coef_|feature_importances_|classes_|labels_|cluster_centers_|components_|explained_variance_ratio_|mean_|scale_|feature_names_in_|support_vectors_)$/;
const LEARN_NUMBERS = /_(score|error|loss)$/;
// A name brought in from scikit-learn: a model, one of its parts, or a function.
function learnBrought(name, C) {
  for (const m of C.code.matchAll(/^\s*from\s+(sklearn(?:\.\w+)*)\s+import\s+(.+)$/gm)) for (const bit of m[2].replace(/[()]|#.*/g, "").split(",")) {
    const [real, as] = bit.trim().split(/\s+as\s+/); if ((as || real) === name) return { part: m[1], real };
  }
  const m = new RegExp(`^\\s*import\\s+(sklearn(?:\\.\\w+)*)(?:\\s+as\\s+${name}\\b|\\s*$)`, "m").exec(C.code);
  return m && (name === "sklearn" || new RegExp(`\\bas\\s+${name}\\b`).test(m[0])) ? { part: name === "sklearn" ? "sklearn" : m[1], real: null } : null;
}
// The kind of a bare name, before the ordinary rules look at it.
function learnKind(name, C) {
  const got = learnBrought(name, C); if (!got) return null;
  if (!got.real) return got.part.replace("sklearn", "sk"); if (got.part === "sklearn") return `sk.${got.real}`;
  return SK().models[got.real] ? `model:${got.real}` : null;
}
// What a scikit-learn call hands back: a model, numbers, one number.
function learnMade(name) {
  if (SK().models[name]) return `model:${name}`; if (/(Classifier|Regressor|Regression|KMeans|Scaler)$/.test(name)) return "model";
  if (name === "make_pipeline") return "model:Pipeline"; if (name === "make_column_transformer") return "model:ColumnTransformer";
  if (/^(cross_val_score|cross_val_predict|confusion_matrix)$/.test(name)) return "array"; return LEARN_NUMBERS.test(name) && learnNames().has(name) ? "number" : null;
}
const learnDoes = (own, name) => (name === "fit" || name === "set_params" || name === "partial_fit" ? own : /^(predict|fit_predict|decision_function)/.test(name) ? "array" : /^(fit_)?transform$|^inverse_transform$/.test(name) ? (/(Vectorizer|Encoder|Transformer|Pipeline)$/.test(own) ? null : "array") : name === "score" ? "number" : null);
// train, test = train_test_split(table) → each piece is the same kind of thing as what went in.
function learnSplit(b, name, C, n) {
  const line = C.code.slice(b.at, (C.code + "\n").indexOf("\n", b.at)), m = /^\s*([\w\s,]+?)\s*=\s*(?:\w+\.)*train_test_split\((.*)$/.exec(line); if (!m) return null;
  const spot = m[1].split(",").map((x) => x.trim()).indexOf(name), args = partsOf(m[2].replace(/\)\s*(#.*)?$/, "")); return dataKind(args[spot >> 1], { code: C.code, upto: b.at }, n + 1);
}
// Import lines: which part, then what's in it. undefined = not ours.
const LIB_SAYS = { pandas: "tables and columns", numpy: "fast maths on lists of numbers", matplotlib: "charts", sklearn: "ready-made models: scikit-learn" };
function bringHint(cm) {
  const cur = cm.getCursor(), line = cm.getLine(cur.line).slice(0, cur.ch); let m;
  const list = (rows, typed, head) => { const fit = rows.filter((r) => r[0].toLowerCase().startsWith(typed.toLowerCase()) && !(r[0] === typed)).map((r) => [r[0], "", r[2]]); return fit.length ? hintList(fit, typed, cur, "import", head) : null; };
  if ((m = /^\s*(?:from|import)\s+(\w+)$/.exec(line))) return list([...Object.keys(LIB_SAYS), ...MODULES].map((k) => [k, "", LIB_SAYS[k] || MODULE_SAYS[k]]), m[1], "Toolboxes you can bring in");
  if ((m = /^\s*(?:from|import)\s+sklearn\.(\w*)$/.exec(line))) return list(homeRows(), m[1], "The parts of scikit-learn");
  if ((m = /^\s*(?:from|import)\s+(sklearn\.\w+)\.(\w*)$/.exec(line))) return list(Object.keys(SK().parts).filter((k) => k.startsWith(m[1] + ".")).map((k) => [k.slice(m[1].length + 1), "", (SK().parts[k].slice(0, 3).map((r) => r[0]).join(", "))]), m[2], `Inside ${m[1]}`);
  if ((m = /^\s*(?:from|import)\s+matplotlib\.(\w*)$/.exec(line))) return list([["pyplot", "", "draw charts"]], m[1], "The part you need");
  if (!(m = /^\s*from\s+([\w.]+)\s+import\s+\(?(?:.*,\s*)?(\w*)$/.exec(line))) return undefined;
  if (m[1] === "sklearn") return list(homeRows(), m[2], "The parts of scikit-learn");
  if (SK().parts[m[1]]) return list(partFirst(SK().parts[m[1]]), m[2], `What ${m[1]} has`);
  const kind = LIBS[m[1]]; return kind ? list(rowsFor(kind), m[2], `What ${m[1]} has`) : undefined;
}
// Names while typing: what the code brought in, then what it could bring in.
function learnTyped(code, typed) {
  const rows = [], all = learnNames(); if (!all.size) return rows;
  for (const m of code.matchAll(/^\s*from\s+sklearn[\w.]*\s+import\s+(.+)$/gm)) for (const bit of m[1].replace(/[()]|#.*/g, "").split(",")) { const [real, as] = bit.trim().split(/\s+as\s+/), got = all.get(real); if (got) rows.push([as || real, got.row[1] || "()", got.row[2], got.model ? "model" : "function"]); }
  if (typed.length > 2) for (const [n, { part, row }] of all) if (LEARN_SAYS[n]) rows.push([n, "", `${row[2]}. First: from ${part} import ${n}`, "sklearn"]);
  return rows;
}
