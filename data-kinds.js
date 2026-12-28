// On the Data pages: is this thing a table, a column, some piles, an array, a chart? Then what can come after its dot?
// dataKind(expression, { code, upto }) → a key of DATA_ALL (or "model"), or null when it can't tell.
// Inlined after data-words.js. DATA_ALL holds every name in the site's pandas, numpy and matplotlib; it arrives with words.json.
const KIND_SAYS = { pd: "What pandas can do", np: "What numpy can do", plt: "What a chart can have", random: "Random numbers from numpy", linalg: "Matrix maths from numpy", table: "a table", column: "a column", index: "a set of labels", str: "What you can do to a column of text", dt: "What you can ask a column of dates", date: "a date", group: "a table dealt into piles", pile: "a column dealt into piles", roll: "a sliding window", plot: "Kinds of chart", array: "a numpy array", rng: "a random number maker", axes: "a chart", figure: "the whole picture", model: "a ready-made model", number: "a number" };
const LEADS = { group: "press", pile: "press", roll: "press" };
const setOf = (s) => new Set(s.split(" "));
const COUNTS = setOf("mean median std var sum count nunique corr"); // these press a column into one number
const PRESS = setOf("sum mean median min max count nunique std var sem prod first last any all idxmin idxmax skew quantile");
const MAKES = {
  pd: { table: setOf("DataFrame merge concat crosstab pivot pivot_table get_dummies melt json_normalize read_clipboard read_csv read_excel read_feather read_fwf read_json read_parquet read_pickle read_sql read_table"), column: setOf("Series cut qcut to_numeric"), index: setOf("Index RangeIndex MultiIndex DatetimeIndex date_range period_range"), date: setOf("Timestamp") },
  plt: { axes: setOf("gca subplot axes"), figure: setOf("figure gcf") },
  np: { array: setOf("array asarray arange linspace logspace zeros ones full empty eye polyfit concatenate stack vstack hstack column_stack append sort argsort unique cumsum diff reshape repeat tile where zeros_like ones_like full_like histogram") },
  random: { rng: setOf("default_rng"), array: setOf("rand randn permutation") },
  table: { group: setOf("groupby"), roll: setOf("rolling expanding ewm"), axes: setOf("plot"), column: setOf("squeeze duplicated memory_usage pop stack"), array: setOf("to_numpy"), self: setOf("abs add agg aggregate apply assign astype bfill clip copy corr cov cummax cummin cumprod cumsum describe diff div drop drop_duplicates dropna explode ffill fillna filter head interpolate isin isna isnull join map mask melt merge mod mul nlargest notna notnull nsmallest pct_change pivot pivot_table pow query rank reindex rename rename_axis replace reset_index round sample select_dtypes set_index shift sort_index sort_values sub tail transpose truncate unstack where") },
  column: { pile: setOf("groupby"), roll: setOf("rolling expanding ewm"), table: setOf("to_frame reset_index unstack"), axes: setOf("plot"), array: setOf("to_numpy unique"), self: setOf("abs add apply astype between bfill clip copy cummax cummin cumprod cumsum describe diff div drop drop_duplicates dropna duplicated eq explode ffill fillna ge gt head interpolate isin isna isnull le lt map mask mod mode mul ne nlargest notna notnull nsmallest pct_change pow quantile rank reindex rename rename_axis replace round sample shift sort_index sort_values sub tail truncate value_counts where") },
  index: { self: setOf("append astype copy delete difference drop dropna insert intersection map rename sort_values union unique"), array: setOf("to_numpy") },
  array: { self: setOf("astype clip copy cumprod cumsum flatten ravel repeat reshape round squeeze transpose") },
  rng: { array: setOf("random permutation permuted") },
};
const LIBS = { pandas: "pd", numpy: "np", "matplotlib.pyplot": "plt" };

function dataKind(e, C, n = 0) {
  e = (e || "").trim(); if (!e || n > 9) return null;
  const k = maskOf(e); e = e.slice(0, k.length); let m;
  if (/^\(·*\)$/.test(k)) return dataKind(e.slice(1, -1), C, n + 1);
  if (/^[~-]/.test(k)) return dataKind(e.slice(1), C, n + 1);
  if (/[,"'{]/.test(k[0]) || / if | and | or |^not |^lambda\b/.test(k) || k.includes(",")) return null;
  if ((m = /^(.*?[^\s*\/%+\-<>=!&|(,])\s*(\*\*|\/\/|[<>=!]=|[+\-*\/%<>&|])\s*(\S.*)$/.exec(k))) {
    const two = [dataKind(e.slice(0, m[1].length), C, n + 1), dataKind(e.slice(k.length - m[3].length), C, n + 1)];
    return ["table", "column", "array"].find((x) => two.includes(x)) || null; // maths with a column gives a column
  }
  if ((m = /^(.*?)([A-Za-z_]\w*)\(·*\)$/.exec(k))) {
    const args = e.slice(m[1].length + m[2].length + 1, -1), name = m[2];
    if (!m[1]) { const made = learnMade(learnBrought(name, C)?.real || name); if (made) return made; if (/^(round|abs)$/.test(name)) return dataKind(partsOf(args)[0], C, n + 1); return new RegExp(`^\\s*def\\s+${name}\\s*\\(`, "m").test(C.code) ? dataReturn(name, C, n) : null; }
    const own = dataKind(e.slice(0, m[1].length - 1), C, n + 1), makes = MAKES[own]; if (!own) return null;
    if (own === "pd" && name === "to_datetime") return dataKind(partsOf(args)[0], C, n + 1) === "column" ? "column" : /^\s*["']/.test(args) ? "date" : null;
    if (own === "plot") return "axes"; if (own === "str" || own === "dt") return "column"; if (/^model/.test(own)) return learnDoes(own, name); if (/^sk\b/.test(own)) return learnMade(name);
    if (own === "group") return name === "size" ? "column" : PRESS.has(name) || /^(agg|head|tail|describe|cumsum|shift|transform)$/.test(name) ? "table" : /^rolling$/.test(name) ? "roll" : null;
    if (own === "pile") return PRESS.has(name) || /^(size|head|tail|cumsum|shift|transform|value_counts|cumcount|rank|diff)$/.test(name) ? "column" : /^(agg|describe)$/.test(name) ? (/^\s*[\[]/.test(args) || name === "describe" ? "table" : "column") : null;
    if (own === "roll") return PRESS.has(name) ? (rollOf(e, C, n) || "column") : null;
    if (own === "np" && !makes.array.has(name)) { const kinds = partsOf(args).map((a) => dataKind(a, C, n + 1)); return kinds.includes("column") && !PRESS.has(name) && !/^(average|percentile|corrcoef|dot|size|ptp|argmax|argmin)$/.test(name) ? "column" : null; }
    if (own === "table" && PRESS.has(name)) return "column";
    if ((own === "column" && COUNTS.has(name)) || (own === "array" && /^(mean|std|var|sum)$/.test(name) && !args.trim())) return "number";
    if (own === "column" && name === "quantile" && !/^\s*\[/.test(args)) return null; if (own === "random" && /^(rand|randn|permutation)$/.test(name) && !args.trim()) return null;
    if (own === "random" || own === "rng") return makes.rng?.has(name) ? "rng" : /^(rand|randn|permutation|permuted)$/.test(name) || /size\s*=|\[/.test(args) || partsOf(args).length > 2 ? "array" : null;
    for (const to in makes || {}) if (makes[to].has(name)) return to === "self" ? own : to;
    return null;
  }
  if ((m = /^(.+)\[·*\]$/.exec(k))) {
    const own = e.slice(0, m[1].length), inside = e.slice(m[1].length + 1, -1).trim(), shape = maskOf(inside), many = /^\[/.test(shape), text = /^["'][^"']*["']$/.test(inside), at = /^(.+)\.(loc|iloc|at|iat)$/.exec(maskOf(own));
    if (at) {
      const base = dataKind(own.slice(0, at[1].length), C, n + 1), bits = partsOf(inside), wide = (x) => x === undefined || /^:|:/.test(maskOf(x)) || /^\[/.test(x) || dataKind(x, C, n + 1) === "column" || dataKind(x, C, n + 1) === "array" || /[<>]|[=!]=/.test(maskOf(x));
      if (/^i?at$/.test(at[2])) return null; if (base === "column") return wide(bits[0]) ? "column" : null; if (base !== "table") return null;
      return bits.length < 2 ? (wide(bits[0]) ? "table" : "column") : wide(bits[0]) && wide(bits[1]) ? "table" : wide(bits[0]) || wide(bits[1]) ? "column" : null;
    }
    const base = dataKind(own, C, n + 1);
    if (base === "table") return many || /:/.test(shape) ? "table" : text ? "column" : /[<>~]|[=!]=/.test(shape) || dataKind(inside, C, n + 1) === "column" ? "table" : /^[A-Za-z_]\w*$/.test(inside) ? (listName(inside, C) ? "table" : "column") : null;
    if (base === "group") return many || listName(inside, C) ? "group" : text ? "pile" : null; if (base === "pile" || base === "roll") return base;
    if (base === "column" || base === "index" || base === "array") return many || /:|[<>~]|[=!]=/.test(shape) || dataKind(inside, C, n + 1) === "column" ? base : null;
    return null;
  }
  if ((m = /^(.+)\.([A-Za-z_]\w*)$/.exec(k))) {
    const own = dataKind(e.slice(0, m[1].length), C, n + 1), at = m[2];
    if (own === "np") return at === "random" ? "random" : at === "linalg" ? "linalg" : null; if (e === "matplotlib.pyplot") return "plt"; if (!own) return null; if (own === "sk") return `sk.${at}`; if (/^sk\./.test(own)) return SK().models[at] ? `model:${at}` : null; if (/^model/.test(own)) return LEARN_ARRAYS.test(at) ? "array" : null;
    if (/^(str|dt)$/.test(at) && /^(column|index)$/.test(own)) return at; if (at === "plot" && /^(table|column|group)$/.test(own)) return "plot"; if (at === "T") return own;
    if (/^(table|column)$/.test(own) && (at === "index" || (own === "table" && at === "columns"))) return "index"; if (at === "values" && /^(table|column|index)$/.test(own)) return "array"; if (own === "dt") return "column"; if (own === "table" && at === "dtypes") return "column";
    if (own === "table" && columnsIn(C.code).has(at)) return "column"; if (own === "group" && columnsIn(C.code).has(at)) return "pile"; return null;
  }
  if (!/^[A-Za-z_]\w*$/.test(k)) return null;
  for (const lib in LIBS) if (new RegExp(`^\\s*import\\s+${lib.replace(".", "\\.")}\\s+as\\s+${k}\\b`, "m").test(C.code) || (LIBS[lib] === k && !new RegExp(`^\\s*${k}\\s*=(?!=)`, "m").test(C.code)) || lib === k) return LIBS[lib];
  for (m of C.code.matchAll(/^\s*(?:(\w+)\s*,\s*)?\(?\[?\s*(\w[\w\s,]*)\)?\]?\s*=\s*\w+\.subplots\(/gm)) { if (m[1] === k) return "figure"; if (m[2].split(/\W+/).includes(k)) return "axes"; }
  if ((m = new RegExp(`\\bfor\\s+\\w+\\s*,\\s*${k}\\s+in\\s+(.+?):`).exec(C.code))) { const own = dataKind(m[1], { code: C.code, upto: m.index }, n + 1); if (own === "group") return "table"; if (own === "pile") return "column"; if (/\.iterrows\(\)$/.test(m[1])) return "column"; }
  const learned = learnKind(k, C); if (learned) return learned;
  for (const b of bindingsOf(k, C)) if (b.expr && b.of === "value" && /\btrain_test_split\(/.test(b.expr)) return learnSplit(b, k, C, n); else if (b.expr && !b.of) { const got = dataKind(b.expr, { code: C.code, upto: b.at }, n + 1); return got; }
  const p = paramOf(k, C, n); return p ? p.seen(dataKind) : null;
}
// table[cols] is a table when cols is a list of names.
const listName = (name, C) => /^[A-Za-z_]\w*$/.test(name) && /^(\[|list\()/.test((bindingsOf(name, C)[0] || {}).expr || "") && bindingsOf(name, C)[0].of !== "key";
// A window over a column gives a column; over a table, a table.
function rollOf(e, C, n) { const at = maskOf(e).search(/\.(rolling|expanding|ewm)\(/); return at > 0 ? { group: "table", pile: "column" }[dataKind(e.slice(0, at), C, n + 1)] || dataKind(e.slice(0, at), C, n + 1) : null; }
function dataReturn(name, C, n) { const m = new RegExp(`^([ \\t]*)def\\s+${name}\\s*\\([^]*?^\\1[ \\t]+return\\s+(.+)$`, "m").exec(C.code); return m ? dataKind(m[2], { code: C.code, upto: m.index + m[0].length - m[2].length }, n + 2) : null; }
// Column names: the first line of every file that's read, and every column the code makes.
function columnsIn(code) {
  const cols = new Set();
  for (const m of code.matchAll(/read_csv\(["']([\w.]+)["']/g)) if (DFILES[m[1]]) DFILES[m[1]].split("\n")[0].trim().split(",").forEach((c) => cols.add(c));
  for (const m of code.matchAll(/\w+\[["'](\w+)["']\]\s*=(?!=)/g)) cols.add(m[1]);
  return cols;
}
// Everything of one kind: the words the lessons use first, in plain English, then all the rest from A to Z.
const kindRows = {};
function rowsFor(kind) {
  if (/^model:/.test(kind)) return learnRows(kind.slice(6)); if (kind === "sk") return homeRows(); if (/^sk\./.test(kind)) return partFirst(SK().parts[kind.replace("sk", "sklearn")] || []);
  if (kindRows[kind]?.full === !!DATA_ALL[kind]) return kindRows[kind].rows;
  const lead = DATA_WORDS[LEADS[kind] || kind] || [], have = new Set(lead.map((r) => r[0])), all = DATA_ALL[kind] || [], real = new Set(all.map((r) => r[0]));
  if (kind === "number") return METHODS.float;
  const rows = [...(all.length && LEADS[kind] ? lead.filter((r) => real.has(r[0])) : lead), ...all.filter((r) => !have.has(r[0])).sort((a, b) => /^[A-Z]/.test(a[0]) - /^[A-Z]/.test(b[0]))];
  kindRows[kind] = { full: !!DATA_ALL[kind], rows }; return rows;
}
// What to list after "receiver." on a Data page. undefined = it's plain Python, so the ordinary list takes over.
function dataMembers(own, C) {
  const kind = own && dataKind(own, C), short = own && own.length <= 24 ? own : "This";
  const cols = kind === "table" || kind === "group" ? [...columnsIn(C.code)].filter((c) => !rowsFor(kind).some((r) => r[0] === c)).map((c) => [c, "", "a column in your table"]) : [];
  if (/^(model:|sk\b)/.test(kind)) return { label: "learn", rows: rowsFor(kind), head: kind === "sk" ? "The parts of scikit-learn" : /^sk/.test(kind) ? `What ${kind.replace("sk", "sklearn")} has` : `${short} is a ${kind.slice(6)}`.replace(/^(\w+) is a \1$/, "What $1 can do").replace(/ a ([AEIOU])/, " an $1"), sure: true };
  if (kind) return { label: kind, rows: [...rowsFor(kind).slice(0, 10), ...cols, ...rowsFor(kind).slice(10)], head: /^(What|Kinds|Random|Matrix)/.test(KIND_SAYS[kind]) ? KIND_SAYS[kind] : `${short} is ${KIND_SAYS[kind]}`, sure: true };
  if (!own || own === "self" || kindOf(own, C)) return undefined;
  const have = new Set(), rows = []; for (const k of ["table", "column", "array", "date"]) for (const r of DATA_WORDS[k]) if (!have.has(r[0])) { have.add(r[0]); rows.push(r); }
  for (const k of ["table", "column", "array"]) for (const r of DATA_ALL[k] || []) if (!have.has(r[0])) { have.add(r[0]); rows.push(r); }
  return { label: "data", rows, head: "Tables and columns can do this" };
}
