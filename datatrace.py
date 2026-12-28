# Runs a data program one piece at a time and says what every piece made. The same file runs at build time
# (to check the lessons) and in the learner's browser (on their own code), so the machines only ever show real results.
import ast, base64, io, json, math, re, sys, warnings

warnings.filterwarnings("ignore")
SHOW, WIDE = 10, 7
SEEN_ATTRS = {"month", "day", "hour", "year", "dayofweek", "weekday", "shape", "columns", "size", "date"}
FOLDS = {"mean", "median", "sum", "min", "max", "count", "std", "nunique", "size"}


def num(v):
    try:
        f = float(v)
    except Exception:
        return None
    return None if math.isnan(f) or math.isinf(f) else f


def text(v):
    import pandas as pd
    if v is None or v is pd.NaT:
        return "NaN"
    if isinstance(v, pd.Timestamp):
        return v.strftime("%Y-%m-%d") if v == v.normalize() else v.strftime("%Y-%m-%d %H:%M")
    if isinstance(v, bool) or type(v).__name__ in ("bool_", "bool"):
        return str(bool(v))
    if isinstance(v, str):
        return v
    f = num(v)
    if f is None:
        return "NaN" if isinstance(v, float) or type(v).__name__.startswith("float") else str(v)
    if f == int(f) and abs(f) < 1e12:
        return f"{int(f):,}" if abs(f) >= 10000 else str(int(f))
    return f"{f:,.2f}".rstrip("0").rstrip(".") if abs(f) >= 0.01 else f"{f:.4f}"


def kind(s):
    import pandas as pd
    if pd.api.types.is_bool_dtype(s):
        return "b"
    if pd.api.types.is_numeric_dtype(s):
        return "n"
    if pd.api.types.is_datetime64_any_dtype(s):
        return "d"
    return "s"


def plural(n, one, many=None):
    return f"{n:,} {one if n == 1 else many or one + 's'}"


class Run:
    def __init__(self):
        self.ns, self.steps, self.views, self.keep = {"__name__": "__main__"}, [], [], {}
        self.fresh, self.out, self.nodes, self.fig = 0, "", [], None
        self.src = ""

    # ---------- who is who: rows keep their identity from table to table ----------
    def keys(self, v):
        k = self.keep.get(id(v))
        return k["keys"] if k else None

    def parent(self, v):
        k = self.keep.get(id(v))
        return k.get("parent") if k else None

    def remember(self, v, keys, parent=None, **more):
        self.keep[id(v)] = {"obj": v, "keys": keys, "parent": parent, **more}

    def new_keys(self, n):
        self.fresh += 1
        return [f"{self.fresh}.{i}" for i in range(n)]

    def keys_from(self, v, src, op):
        n = len(v)
        old = self.keys(src) if src is not None else None
        if old is not None:
            if op in ("reset_index", "rename", "set_index") and n == len(old):
                return old
            try:
                if src.index.is_unique and v.index.isin(src.index).all() and not (op in FOLDS):
                    at = {lab: k for lab, k in zip(src.index, old)}
                    ks = [at[lab] for lab in v.index]
                    if len(set(ks)) == n:
                        return ks
            except Exception:
                pass
        return self.new_keys(n)

    # ---------- pictures of values ----------
    def put(self, view):
        s = json.dumps(view, ensure_ascii=False)
        for i, (t, _) in enumerate(self.views):
            if t == s:
                return i
        self.views.append((s, view))
        return len(self.views) - 1

    def table(self, df, focus=None, extra=None, lamps=None, group=None, joined=None):
        import pandas as pd
        n, keys = len(df), self.keys(df) or self.new_keys(len(df))
        cols = list(df.columns)[:WIDE]
        plain = isinstance(df.index, pd.RangeIndex) or (df.index.name is None and all(isinstance(x, (int,)) or type(x).__name__.startswith("int") for x in df.index[:SHOW]))
        order = list(range(n))
        glabs = None
        if group is not None:
            by, labels = group
            glabs = labels
            first = sorted({l for l in labels if l == l and l is not None}, key=lambda x: (str(type(x)), x))
            rank = {l: i for i, l in enumerate(first)}
            order = sorted((i for i in range(n) if labels[i] in rank), key=lambda i: rank[labels[i]])
            if n > SHOW:
                counts = [sum(1 for l in labels if l == g) for g in first]
                rows = [{"id": f"g:{g}", "lab": "", "c": [text(g), str(c)], "v": [num(g), c], "g": text(g), "pile": c} for g, c in list(zip(first, counts))[:SHOW + 2]]
                return {"k": "df", "cols": [str(by), "rows"], "kinds": ["s", "n"], "rows": rows, "n": len(first), "m": 2, "group": str(by), "piles": n, "ix": False}
        cut = order if len(order) <= SHOW else order[:SHOW - 2]
        rows = []
        for i in cut:
            r = {"id": keys[i], "lab": text(df.index[i]), "c": [], "v": []}
            for c in cols:
                x = df[c].iloc[i] if list(df.columns).count(c) == 1 else df.iloc[i, list(df.columns).index(c)]
                r["c"].append(text(x)), r["v"].append(None if isinstance(x, str) else num(x))
            if extra is not None:
                x = extra.iloc[i]
                r["c"].append(text(x)), r["v"].append(None if isinstance(x, str) else num(x))
            if lamps is not None:
                r["on"] = bool(lamps.iloc[i])
            if glabs is not None:
                r["g"] = text(glabs[i])
            rows.append(r)
        kinds = [kind(df[c]) if list(df.columns).count(c) == 1 else "s" for c in cols]
        out = {"k": "df", "cols": [str(c) for c in cols] + (["…"] if extra is not None else []), "kinds": kinds + ([kind(extra)] if extra is not None else []), "rows": rows, "n": n, "m": len(df.columns), "ix": bool(plain)}
        # one scale per number column, over the whole column, so the level in a plate is honest
        spans = []
        for c in [df[c] if list(df.columns).count(c) == 1 else None for c in cols] + ([extra] if extra is not None else []):
            lo = hi = None
            if c is not None and kind(c) == "n" and len(c):
                lo, hi = num(c.min()), num(c.max())
            spans.append([lo, hi])
        out["span"] = spans
        if not plain:
            out["ixname"] = str(df.index.name or "")
        if focus:
            out["focus"] = [str(f) for f in focus]
        if group is not None:
            out["group"] = str(group[0])
        if joined:
            out["joined"] = joined
        if len(order) > SHOW:
            out["more"] = len(order) - len(cut)
        return out

    def series(self, s, op=None, src=None):
        """A column belongs to its table: show it there, lit. A lone column gets a rack of its own."""
        import pandas as pd
        p = self.parent(s)
        if p is not None and len(p) == len(s) and p.index.equals(s.index):
            if kind(s) == "b" and not (s.name in p.columns and p[s.name] is s):
                return self.table(p, lamps=s)
            if s.name in list(p.columns) and list(p.columns).count(s.name) == 1 and p[s.name].equals(s):
                return self.table(p, focus=[s.name])
            return self.table(p, extra=s)
        n, keys = len(s), self.keys(s) or self.new_keys(len(s))
        cut = range(n) if n <= SHOW + 2 else range(SHOW)
        rows = [{"id": keys[i], "lab": "", "c": [text(s.index[i]), text(s.iloc[i])], "v": [None, None if isinstance(s.iloc[i], str) else num(s.iloc[i])]} for i in cut]
        lo = hi = None
        if kind(s) == "n" and n:
            lo, hi = num(s.min()), num(s.max())
        return {"k": "df", "cols": [str(s.index.name or ""), str(s.name if s.name is not None else "value")], "kinds": ["i", kind(s)], "rows": rows, "n": n, "m": 1, "ix": False, "span": [[None, None], [lo, hi]], "lone": True, **({"more": n - len(cut)} if n > len(cut) else {})}

    # ---------- one piece of a line has just produced a value ----------
    def see(self, i, value):
        import pandas as pd
        from pandas.core.groupby import DataFrameGroupBy, SeriesGroupBy
        node, outer = self.nodes[i]
        op, src = self.what(node)
        made = isinstance(value, (pd.DataFrame, pd.Series, DataFrameGroupBy, SeriesGroupBy))
        if isinstance(value, pd.Index) and op != "columns":
            made = False
        step = None
        if isinstance(value, pd.DataFrame):
            if id(value) not in self.keep:
                self.remember(value, self.merge_keys(node, value) if op == "merge" else self.group_keys(value, src) if isinstance(src, (DataFrameGroupBy, SeriesGroupBy)) else self.keys_from(value, src if isinstance(src, (pd.DataFrame, pd.Series)) else None, op))
            step = {"view": self.table(value)}
        elif isinstance(value, pd.Series):
            base = src if isinstance(src, pd.DataFrame) else self.parent(src) if isinstance(src, pd.Series) else None
            if base is None and isinstance(node, (ast.BinOp, ast.Compare, ast.UnaryOp)):
                for side in ast.walk(node):
                    v = self.value_of(side)
                    if isinstance(v, pd.DataFrame):
                        base = v
                        break
                    if isinstance(v, pd.Series) and self.parent(v) is not None:
                        base = self.parent(v)
                        break
            if base is not None and not (len(base) == len(value) and base.index.equals(value.index)):
                base = None
            if op in FOLDS and base is not None and isinstance(src, pd.DataFrame):
                base = None
            ks = self.keys(base) if base is not None else self.group_keys(value, src) if isinstance(src, (DataFrameGroupBy, SeriesGroupBy)) or op == "value_counts" else self.keys_from(value, src if isinstance(src, (pd.DataFrame, pd.Series)) else None, op)
            self.remember(value, ks, base)
            step = {"view": self.series(value, op, src)}
        elif isinstance(value, (DataFrameGroupBy, SeriesGroupBy)):
            whole = src if isinstance(src, pd.DataFrame) else (self.keep.get(id(src)) or {}).get("whole")
            if whole is None and isinstance(src, pd.Series):
                whole = self.parent(src)
            by, labels = self.group_of(value, whole)
            self.keep[id(value)] = {"obj": value, "keys": None, "whole": whole, "by": by, "labels": labels}
            if whole is not None:
                v = self.table(whole, group=(by, labels), focus=[value.obj.name] if isinstance(value, SeriesGroupBy) and len(whole) <= SHOW else None)
                step = {"view": v}
        elif op == "train_test_split" and isinstance(value, list) and value and isinstance(value[0], pd.DataFrame):
            for v in value:
                if isinstance(v, pd.DataFrame):
                    self.remember(v, self.keys_from(v, src if isinstance(src, pd.DataFrame) else None, op))
            step = {"view": self.table(value[0])}
        elif op == "cross_val_score":
            v = pd.Series(value, index=[f"turn {j + 1}" for j in range(len(value))], name="right")
            self.remember(v, self.new_keys(len(v)))
            step = {"view": self.series(v)}
        elif op == "fit" and hasattr(value, "fit"):
            step = {}
        elif op == "predict" and hasattr(src, "predict"):
            step = {"ans": ", ".join(text(x) for x in list(value)[:3]) + ("…" if len(value) > 3 else "")}
        elif num(value) is not None and not isinstance(value, (str, list, tuple, dict)):
            if isinstance(src, pd.Series) and op in ("mean", "median") and kind(src) == "n" and 2 <= src.notna().sum() <= 40:
                xs = [num(x) for x in src.dropna()]
                step = {"view": {"k": "beam", "xs": xs, "ids": [str(j) for j in range(len(xs))], "mean": num(src.mean()), "median": num(src.median()), "mark": op, "name": str(src.name or "")}, "ans": text(value)}
            elif outer or op in ("score", "len", "nunique") or isinstance(src, (pd.Series, pd.DataFrame)):
                step = {"ans": text(value)}
        elif op in ("shape", "columns", "dtypes", "len") or outer:
            t = str(value) if isinstance(value, (tuple, list)) else ", ".join(map(str, value)) if isinstance(value, pd.Index) else value if isinstance(value, str) else None
            if t is not None:
                step = {"ans": t if len(t) <= 60 else t[:57] + "…"}
        self.vals[id(node)] = value
        if step is not None and op != "print":
            if op == "merge":
                self.pair(node, src)
            if "view" in step:
                step["view"] = self.put(step["view"])
            say = self.say(op, node, value, src)
            self.add({**step, "op": op, "say": say, "span": self.span(node)})
        return value

    def pair(self, node, left):
        import pandas as pd
        right = self.value_of(node.args[0]) if node.args else None
        on = next((self.plain(k.value) for k in node.keywords if k.arg == "on"), None)
        if not isinstance(right, pd.DataFrame) or not isinstance(on, str) or on not in left.columns or on not in right.columns:
            return
        if self.keys(right) is None:
            self.remember(right, self.new_keys(len(right)))
        a, b = self.table(left, focus=[on]), self.table(right, focus=[on])
        ka, kb = a["cols"].index(on), b["cols"].index(on)
        links = [[i, j] for i, r in enumerate(a["rows"]) for j, q in enumerate(b["rows"]) if r["c"][ka] == q["c"][kb]]
        self.add({"view": self.put({"k": "pair", "a": a, "b": b, "on": on, "links": links}), "op": "pair", "say": f"Two tables, one shared column: `{on}`. A cord joins every pair that agrees.", "span": self.span(node)})

    def add(self, s):
        s["l"] = s["span"][0]
        if "view" not in s:
            s["view"] = self.steps[-1]["view"] if self.steps else None
        self.steps.append(s)

    @staticmethod
    def span(n):
        return [n.lineno, n.col_offset, n.end_lineno, n.end_col_offset]

    def value_of(self, node):
        if id(node) in self.vals:
            return self.vals[id(node)]
        if isinstance(node, ast.Name):
            return self.ns.get(node.id)
        return None

    def group_of(self, g, whole):
        gr = getattr(g, "_grouper", None) or g.grouper
        names = [str(x) for x in gr.names]
        size = len(g.obj)
        labels = [None] * size
        for key, at in g.indices.items():
            for i in at:
                labels[i] = key if not isinstance(key, tuple) or len(key) > 1 else key[0]
        labels = [", ".join(map(str, l)) if isinstance(l, tuple) else l for l in labels]
        return " and ".join(names), labels

    def group_keys(self, v, src):
        return [f"g:{', '.join(map(text, l)) if isinstance(l, tuple) else text(l)}" for l in v.index] if v.index.is_unique else self.new_keys(len(v))

    def merge_keys(self, node, value):
        """Which row of the left table is each joined row? Join again with the rows numbered."""
        try:
            left = self.value_of(node.func.value)
            old = self.keys(left)
            args = [self.plain(a) for a in node.args]
            kw = {k.arg: self.plain(k.value) for k in node.keywords}
            again = left.assign(**{"__k": range(len(left))}).merge(*args, **kw)
            ks, seen = [], {}
            for x in again["__k"]:
                x = -1 if x != x else int(x)
                seen[x] = seen.get(x, 0) + 1
                ks.append(old[x] if x >= 0 and seen[x] == 1 else f"{old[x] if x >= 0 else 'new'}+{seen[x]}")
            return ks if len(ks) == len(value) else self.new_keys(len(value))
        except Exception:
            return self.new_keys(len(value))

    def plain(self, node):
        v = self.value_of(node)
        return v if v is not None else ast.literal_eval(node)

    # ---------- what kind of step was that? ----------
    def what(self, node):
        import pandas as pd
        if isinstance(node, ast.Subscript):
            base = self.value_of(node.value)
            at = node.slice
            if isinstance(node.value, ast.Attribute) and node.value.attr in ("loc", "iloc"):
                return node.value.attr, self.value_of(node.value.value)
            if isinstance(at, ast.List):
                return "columns_pick", base
            if isinstance(at, ast.Constant):
                return "column", base
            key = self.value_of(at)
            return ("filter" if isinstance(key, pd.Series) else "columns_pick" if isinstance(key, list) else "column"), base
        if isinstance(node, ast.Compare):
            return "compare", self.value_of(node.left)
        if isinstance(node, ast.BinOp):
            both = isinstance(node.op, (ast.BitAnd, ast.BitOr))
            return "both" if both else "sum_up" if False else "maths", self.value_of(node.left) if self.value_of(node.left) is not None else self.value_of(node.right)
        if isinstance(node, ast.UnaryOp):
            return "flip", self.value_of(node.operand)
        if isinstance(node, ast.Attribute):
            inner = node.value
            if isinstance(inner, ast.Attribute):
                inner = inner.value
            return node.attr, self.value_of(inner)
        if isinstance(node, ast.Call):
            f = node.func
            if isinstance(f, ast.Name):
                return f.id, self.value_of(node.args[0]) if node.args else None
            if isinstance(f, ast.Attribute):
                inner = f.value
                if isinstance(inner, ast.Name) and inner.id in ("pd", "np", "plt"):
                    return f.attr, self.value_of(node.args[0]) if node.args else None
                if isinstance(inner, ast.Attribute) and inner.attr in ("str", "dt"):
                    inner = inner.value
                return f.attr, self.value_of(inner)
        return "line", None

    def code(self, node):
        return ast.get_source_segment(self.src, node) or ""

    def say(self, op, node, v, src):
        import pandas as pd
        kw = {k.arg: k.value for k in getattr(node, "keywords", [])}
        lit = lambda n: ast.literal_eval(n) if n is not None else None
        n = len(v) if hasattr(v, "__len__") else 0
        was = len(src) if isinstance(src, (pd.DataFrame, pd.Series)) else 0
        try:
            if op == "read_csv":
                return f"Read the file into a table: {plural(n, 'row')}, {plural(len(v.columns), 'column')}."
            if op == "DataFrame":
                return f"Build a table: {plural(n, 'row')}, {plural(len(v.columns), 'column')}."
            if op == "column" and isinstance(v, pd.DataFrame) and isinstance(src, pd.DataFrame) and list(v.columns) == list(src.columns):
                return f"Keep the rows the answer is True for: {len(v)} of {len(src)}."
            if op == "column":
                if isinstance(v, pd.Series):
                    return f"Pick the `{v.name}` column. The other columns wait."
                if isinstance(src, (list, tuple)):
                    return f"Go to that place in the list: {text(v)}."
                if isinstance(src, pd.Series):
                    return f"Take the first: {text(v)}." if self.code(node.slice) == "0" else f"Look up {self.code(node.slice)}: {text(v)}."
                if not hasattr(v, "indices"):
                    return f"Take the {'first' if lit(node.slice) == 0 else 'one you asked for'}: {text(v)}."
                return f"In every pile, look only at `{lit(node.slice)}`."
            if op == "columns_pick":
                return f"Keep {plural(len(v.columns), 'column')}: {', '.join(f'`{c}`' for c in v.columns)}." if isinstance(v, pd.DataFrame) else "Pick those columns."
            if op == "compare":
                yes = int(v.sum())
                return f"Ask every row at once. {plural(yes, 'row says', 'rows say')} True, {len(v) - yes} False."
            if op == "both":
                yes = int(v.sum())
                word = "Both must be True" if isinstance(node.op, ast.BitAnd) else "Either one will do"
                return f"{word}. That leaves {plural(yes, 'lamp')} on."
            if op == "flip":
                return f"Flip every lamp. Now {int(v.sum())} are on." if isinstance(v, pd.Series) and kind(v) == "b" else "Change the sign."
            if op == "filter":
                return f"Rows with a lit lamp stay: {n} of {was}." if was else f"{plural(n, 'row')} stay."
            if op == "maths":
                return "Work it out for every row at once. No loop needed." if isinstance(v, pd.Series) else f"Work it out: {text(v)}."
            if op in ("head", "tail", "nlargest", "nsmallest"):
                return {"head": f"Keep the first {n}.", "tail": f"Keep the last {n}.", "nlargest": f"Keep the {n} biggest.", "nsmallest": f"Keep the {n} smallest."}[op]
            if op == "sort_values":
                asc = lit(kw.get("ascending")) if "ascending" in kw else True
                by = lit(node.args[0]) if node.args else lit(kw.get("by")) if "by" in kw else (v.name or "value")
                return f"Line the rows up by `{by}`, {'smallest first' if asc else 'biggest first'}. Each row keeps its own number tag."
            if op == "sort_index":
                return "Line the rows up by their labels."
            if op == "groupby":
                by, labels = self.group_of(v, None)
                return f"Deal the rows into {plural(len(set(l for l in labels if l is not None)), 'pile')}, one for each `{by}`."
            if op in FOLDS and hasattr(src, "indices"):
                word = {"sum": "Add up", "mean": "Average", "count": "Count", "size": "Count", "median": "Find the middle of", "max": "Find the biggest in", "min": "Find the smallest in", "std": "Measure the spread of", "nunique": "Count the different values in"}[op]
                return f"{word} each pile. One row per pile comes out: {n}."
            if op == "agg":
                return f"Press each pile into one row: {plural(n, 'row')} left."
            if op == "value_counts":
                return f"Count how often each value turns up. `{text(v.index[0])}` leads with {text(v.iloc[0])}."
            if op == "isna":
                m = int(v.sum()) if isinstance(v, pd.Series) else int(v.sum().sum())
                return f"Which ones are empty? {m} {'is' if m == 1 else 'are'}."
            if op == "notna":
                return f"Which ones are filled in? {int(v.sum())} are."
            if op == "sum" and isinstance(src, pd.Series):
                return (f"Count the lamps that are on: {text(v)}." if kind(src) == "b" else f"Add the whole column up: {text(v)}.")
            if op == "sum" and isinstance(src, pd.DataFrame):
                return "Add up each column."
            if op == "mean" and num(v) is not None:
                return f"The beam balances at {text(v)}. That's the mean: share everything out equally." if isinstance(src, pd.Series) and kind(src) == "n" else f"The mean is {text(v)}." if kind(src) != "b" else f"{text(num(v) * 100)}% of the lamps are on."
            if op == "median" and num(v) is not None:
                return f"The one in the middle is {text(v)}. That's the median: half are below it, half above."
            if op in ("min", "max") and num(v) is not None:
                return f"The {'smallest' if op == 'min' else 'biggest'} is {text(v)}."
            if op == "std" and num(v) is not None:
                return f"The values usually sit about {text(v)} away from the mean."
            if op == "corr" and num(v) is not None:
                r = num(v)
                how = "They hardly move together" if abs(r) < 0.3 else ("They move together a little" if abs(r) < 0.6 else "They move together closely") if r > 0 else "When one goes up, the other goes down"
                return f"{how}: {text(v)}, where 1 is perfectly together and 0 is not at all."
            if op == "dropna":
                return f"Take out rows with a hole: {plural(was - n, 'row')} gone, {n} left."
            if op == "fillna":
                return f"Put {self.code(node.args[0]) if node.args else 'a value'} in every hole."
            if op == "drop_duplicates":
                return f"Take out exact repeats: {plural(was - n, 'row')} gone, {n} left."
            if op == "duplicated":
                return f"Which rows have been seen before? {plural(int(v.sum()), 'row')}."
            if op in ("strip", "title", "lower", "upper", "replace", "capitalize"):
                return {"strip": "Trim the spaces off both ends of every one.", "title": "Give every one a capital letter at the front.", "lower": "Make every letter small.", "upper": "Make every letter a capital.", "capitalize": "Give every one a capital letter at the front.", "replace": f"In every one, swap {self.code(node.args[0]) if node.args else 'that'} for {self.code(node.args[1]) if len(node.args) > 1 else 'this'}."}[op]
            if op in ("to_numeric", "astype"):
                return "Turn the text into real numbers. Now it can be added up." if isinstance(v, pd.Series) and kind(v) == "n" else "Change what kind of value it is."
            if op == "to_datetime":
                return "Turn the text into real dates. Now Python knows about weeks and months."
            if op in ("day_name", "month_name", "month", "hour", "day", "year", "dayofweek", "weekday"):
                return f"Read the {op.replace('_name', '').replace('dayofweek', 'day of the week')} off every date."
            if op == "merge":
                how = lit(kw.get("how")) if "how" in kw else "inner"
                lost = was - n
                return f"Match rows that share the same `{lit(kw.get('on')) if 'on' in kw else 'key'}`. " + (f"{plural(lost, 'row')} had no partner and dropped out." if how == "inner" and lost > 0 else "Every row on the left stays, partner or not." if how == "left" else f"{plural(n, 'row')} come out.")
            if op == "reset_index":
                return "Number the rows from 0 again."
            if op == "rename":
                return "Give the column a clearer name."
            if op == "sample":
                return f"Pull {plural(n, 'row')} out at random."
            if op == "shape":
                return f"{plural(v[0], 'row')}, {plural(v[1], 'column')}. Rows always come first." if len(v) == 2 else f"{v[0]} values."
            if op == "columns":
                return "The names on the header rail."
            if op == "len":
                return f"Count them: {v}."
            if op == "round":
                return "Round it so people can read it."
            if op == "loc":
                return f"Find it by its label: `{self.code(node.slice)}`."
            if op == "iloc":
                return f"Find it by its place, counting from 0: `{self.code(node.slice)}`."
            if op == "rolling":
                return "Look at a few days at a time."
            if op == "abs":
                return "Forget the minus signs. Only the size matters."
            if op in ("idxmin", "idxmax") and isinstance(v, pd.Series) and isinstance(src, pd.DataFrame):
                return f"In each row, which column has the {'smallest' if op == 'idxmin' else 'biggest'} value? Write down its name."
            if op == "nunique" and num(v) is not None:
                return f"Count the different values: {text(v)}."
            if op in FOLDS and type(src).__name__ == "Rolling":
                return "Slide a window down the column and press each windowful into one number. The first few have too little to look back on, so they stay empty."
            if op == "hypot":
                return "How far apart are they on the chart? Straight across and straight up make two sides, and this is the slanted one."
            if op == "map":
                return "Look every value up in the dictionary and put what it finds in its place."
            if op == "mode":
                return f"Which value turns up most? {text(v.iloc[0])}." if len(v) else "Which value turns up most?"
            if op == "crosstab":
                return f"Count every pair. {len(v) * len(v.columns)} boxes, and every row lands in just one of them."
            if op == "train_test_split":
                return f"Shuffle the rows, then lock {len(v[1])} away. These {len(v[0])} are for learning."
            if op == "fit" and hasattr(v, "best_params_"):
                return f"Try every setting and keep the best: {', '.join(f'{k} = {x}' for k, x in v.best_params_.items())}."
            if op == "cross_val_score":
                return f"Cut the rows into {n} parts. Each part takes a turn as the test while the rest teach the model, so {n} scores come back."
            if op == "Series" and node.args and "coef_" in self.code(node.args[0]):
                return "What one more of each column does to the answer. This is the whole recipe, apart from where it starts."
            if op == "fit" and not hasattr(v, "predict"):
                return "Learn from the columns: what is usual, and how far they spread. Nothing has changed yet."
            if op == "fit" and len(node.args) < 2:
                return "Show the model the columns. There are no right answers to learn from this time."
            if op == "fit":
                return "Show the model the columns and the right answers. It works out the rest by itself."
            if op == "predict":
                return f"Ask the model. It says {', '.join(text(x) for x in list(v)[:3])}{'…' if len(v) > 3 else ''}."
            if op == "score" and isinstance(node, ast.Call) and isinstance(node.func, ast.Name):
                return f"Run your function. It hands back {text(v)}." if num(v) is not None else "Run your function."
            if op == "score" and getattr(src, "_estimator_type", "") == "regressor":
                return f"How good are the guesses? {text(v)}, where 1 is perfect and 0 is no better than the mean."
            if op == "mean_absolute_error":
                return f"On a usual row, the guess is off by {text(v)}."
            if op.endswith("_score") and num(v) is not None:
                return f"Mark the answers: {text(v)}, where 1 is the best you can get."
            if op == "score":
                return f"Let it guess, then count: {text(num(v) * 100)}% right."
            if op == "idxmax":
                return f"Which label has the biggest value? `{text(v)}`."
            if op == "idxmin":
                return f"Which label has the smallest value? `{text(v)}`."
            if op == "polyfit":
                return "Find the straight line with the least stretch in the springs."
        except Exception:
            pass
        return f"Python works out `{self.code(node)[:60]}`."

    # ---------- the chart, read off the real figure ----------
    def chart(self):
        plt = sys.modules.get("matplotlib.pyplot")
        if plt is None or not plt.get_fignums():
            return None
        from matplotlib.colors import to_hex
        from matplotlib.container import BarContainer
        from matplotlib.collections import LineCollection, PathCollection
        fig = plt.gcf()
        if not fig.axes:
            return None
        ax = fig.axes[0]
        r6 = lambda x: round(float(x), 6)
        marks, taken = [], set()
        for c in ax.containers:
            if isinstance(c, BarContainer):
                ps = list(c.patches)
                taken.update(id(p) for p in ps)
                flat = getattr(c, "orientation", "vertical") == "horizontal"
                bars = [[r6(p.get_x()), r6(p.get_y()), r6(p.get_width()), r6(p.get_height()), to_hex(p.get_facecolor())] for p in ps]
                side = 1 if flat else 0
                touch = len(bars) > 1 and all(abs(bars[i][side] + bars[i][side + 2] - bars[i + 1][side]) < 1e-6 * max(1, abs(bars[i + 1][side])) for i in range(len(bars) - 1))
                marks.append({"t": "hist" if touch and not flat else "barh" if flat else "bar", "b": bars, "name": "" if str(c.get_label()).startswith("_") else str(c.get_label())})
        for l in ax.lines:
            free = l.get_transform() != ax.transData
            xy = [[r6(a), r6(b)] for a, b in l.get_xydata() if a == a and b == b]
            if free:
                ys = {b for _, b in xy}
                marks.append({"t": "rule", "way": "h" if len(ys) == 1 else "v", "at": xy[0][1] if len(ys) == 1 else xy[0][0], "c": to_hex(l.get_color()), "name": "" if str(l.get_label()).startswith("_") else str(l.get_label())})
                continue
            marks.append({"t": "line" if l.get_linestyle() not in ("None", "", " ") else "dots", "p": xy, "c": to_hex(l.get_color()), "pins": l.get_marker() not in ("None", None, "", " "), "name": "" if str(l.get_label()).startswith("_") else str(l.get_label())})
        for c in ax.collections:
            if isinstance(c, PathCollection):
                c.update_scalarmappable()
                off, fc, sz = c.get_offsets(), c.get_facecolors(), c.get_sizes()
                pts = [[r6(a), r6(b)] for a, b in off]
                cs = [to_hex(fc[i % len(fc)]) for i in range(len(pts))] if len(fc) else ["#1f77b4"] * len(pts)
                marks.append({"t": "dots", "p": pts, "cs": cs if len(set(cs)) > 1 else None, "c": cs[0] if cs else "#1f77b4", "s": [r6(sz[i % len(sz)]) for i in range(len(pts))] if len(sz) > 1 or (len(sz) == 1 and abs(sz[0] - 36) > 1) else None, "name": "" if str(c.get_label()).startswith("_") else str(c.get_label())})
            elif isinstance(c, LineCollection):
                marks.append({"t": "springs", "p": [[[r6(a), r6(b)] for a, b in seg] for seg in c.get_segments()]})
        if not marks and not ax.get_title() and not ax.get_xlabel():
            return None

        def ticks(axis, lim):
            at = [float(t) for t in axis.get_majorticklocs()]
            try:
                labs = axis.get_major_formatter().format_ticks(at)
            except Exception:
                labs = [text(t) for t in at]
            lo, hi = min(lim), max(lim)
            return [[r6(t), str(s).replace("\u2212", "-").replace("$\\mathdefault{", "").replace("}$", "")] for t, s in zip(at, labs) if lo - 1e-9 <= t <= hi + 1e-9]
        xl, yl = [r6(v) for v in ax.get_xlim()], [r6(v) for v in ax.get_ylim()]
        return {"k": "chart", "marks": marks, "xlim": xl, "ylim": yl, "xt": ticks(ax.xaxis, xl), "yt": ticks(ax.yaxis, yl), "title": ax.get_title(), "xlabel": ax.get_xlabel(), "ylabel": ax.get_ylabel(), "legend": [t.get_text() for t in ax.get_legend().get_texts()] if ax.get_legend() else [], "notes": [[r6(t.get_position()[0]), r6(t.get_position()[1]), t.get_text()] for t in ax.texts]}

    def chart_say(self, stmt, call):
        name = call.func.attr if isinstance(call, ast.Call) and isinstance(call.func, ast.Attribute) else ""
        fig = self.fig or {}
        m = fig.get("marks") or [{}]
        last = m[-1]
        return {
            "bar": lambda: f"Stand up {plural(len(last.get('b', [])), 'bar')}. Each one is exactly as tall as its number.",
            "barh": lambda: f"Lay out {plural(len(last.get('b', [])), 'bar')}. Each one is exactly as long as its number.",
            "plot": lambda: "Join the points in order with one line.",
            "scatter": lambda: "One pin for each row: across for the first column, up for the second.",
            "hist": lambda: f"Sort the values into {plural(len(last.get('b', [])), 'bin')} and count what lands in each.",
            "title": lambda: "Say what the chart is about.",
            "xlabel": lambda: "Say what goes across.",
            "ylabel": lambda: "Say what goes up, and in what units.",
            "ylim": lambda: "Choose where the up-axis starts and stops.",
            "axhline": lambda: "Draw a level line to compare against.",
            "axvline": lambda: "Draw an upright line to compare against.",
            "vlines": lambda: "Hang a spring from every point to the line. Long springs are big misses.",
            "legend": lambda: "Say which colour is which.",
            "xlim": lambda: "Choose where the across-axis starts and stops.",
        }.get(name, lambda: "Each turn of the loop draws one more." if isinstance(stmt, ast.For) else "The chart changes.")()

    def loop_say(self, stmt):
        """What a loop left behind: how often it went round, and what the last name it changed holds now."""
        if isinstance(stmt, ast.Assign):
            v = self.ns.get(stmt.targets[0].id)
            return f"Do that once for each, and keep every answer: {len(v)} of them in `{stmt.targets[0].id}`."
        turns, it = "", stmt.iter
        try:
            if isinstance(it, ast.Call) and getattr(it.func, "id", "") == "range":
                turns = f" {plural(len(range(*[self.ns[a.id] if isinstance(a, ast.Name) else ast.literal_eval(a) for a in it.args])), 'time')}"
        except Exception:
            pass
        said = f"Go round the loop{turns}."
        names = [n.func.value.id for n in ast.walk(stmt) if isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute) and n.func.attr == "append" and isinstance(n.func.value, ast.Name)]
        if names and isinstance(self.ns.get(names[-1]), list):
            return f"{said} `{names[-1]}` now holds {plural(len(self.ns[names[-1]]), 'number')}." if all(num(x) is not None for x in self.ns[names[-1]]) else said
        names = [t.id for n in ast.walk(stmt) if isinstance(n, (ast.Assign, ast.AugAssign)) for t in (n.targets if isinstance(n, ast.Assign) else [n.target]) if isinstance(t, ast.Name)]
        last = next((n for n in reversed(names) if num(self.ns.get(n)) is not None), None)
        return f"{said} `{last}` ends up as {text(self.ns[last])}." if last else said

    # ---------- run it all ----------
    def go(self, code):
        import builtins
        self.src, self.vals = code, {}
        run = self

        def shown(*a, sep=" ", end="\n", **k):
            run.out += sep.join(map(str, a)) + end
        self.ns["print"] = shown
        self.ns["__see"] = self.see
        plt = sys.modules.get("matplotlib.pyplot")
        if plt:
            plt.close("all")
        try:
            tree = ast.parse(code)
        except SyntaxError as e:
            return {"steps": [], "views": [], "error": f"SyntaxError on line {e.lineno}: {e.msg}", "out": ""}
        error = None
        for stmt in tree.body:
            before, had = self.out, len(self.steps)
            try:
                self.one(stmt, had)
            except Exception as e:
                line = stmt.lineno
                tb = e.__traceback__
                while tb:
                    if tb.tb_frame.f_code.co_filename == "<yours>":
                        line = tb.tb_lineno
                    tb = tb.tb_next
                msg = str(e).strip().split("\n")[0]
                if isinstance(e, KeyError):
                    msg = msg.strip("'\"")
                    msg = f"there is no column or label called '{msg}'" if "not in index" not in msg and "None of" not in msg else msg
                error = f"{type(e).__name__} on line {line}: {msg}"
                break
            for s in self.steps[had:]:
                s.setdefault("out", before)
            if len(self.steps) == had:
                first = self.steps[-1]["view"] if self.steps else None
                imp = isinstance(stmt, (ast.Import, ast.ImportFrom))
                if self.out != before:
                    self.add({"op": "print", "say": "Show it.", "span": self.span(stmt), "view": first})
                elif imp:
                    self.add({"op": "import", "say": "Open the toolbox and give it a short name.", "span": self.span(stmt), "view": first})
                elif isinstance(stmt, ast.For) or (isinstance(stmt, ast.Assign) and isinstance(stmt.value, ast.ListComp) and isinstance(stmt.targets[0], ast.Name)):
                    self.add({"op": "loop", "say": self.loop_say(stmt), "span": self.span(stmt), "view": first})
                else:
                    self.add({"op": "line", "say": "Python runs this line.", "span": self.span(stmt), "view": first})
            elif self.out != before:
                last = self.steps[-1]
                if isinstance(stmt, ast.Expr) and isinstance(stmt.value, ast.Call) and getattr(stmt.value.func, "id", "") == "print" and last["op"] != "print":
                    last["printed"] = True
            self.steps[-1]["out"] = self.out
            self.steps[-1]["end"] = True
        return {"steps": self.steps, "views": [v for _, v in self.views], "error": error, "out": self.out}

    def one(self, stmt, had):
        import pandas as pd
        simple = isinstance(stmt, (ast.Assign, ast.Expr, ast.AugAssign))
        whole = stmt.value if simple else None
        body = stmt
        if simple:
            body = Wrap(self, whole).visit(stmt)
            ast.fix_missing_locations(body)
        exec(compile(ast.Module([body], []), "<yours>", "exec"), self.ns)
        fig = self.chart()
        if fig is not None and fig != self.fig:
            self.fig = fig
            call = whole if simple else None
            del self.steps[had:]
            self.add({"op": "chart", "say": self.chart_say(stmt, call), "span": self.span(stmt), "view": self.put(fig)})
            return
        if isinstance(stmt, ast.Assign):
            to = stmt.targets[0]
            if isinstance(to, ast.Name):
                v = self.ns.get(to.id)
                if len(self.steps) > had:
                    self.steps[-1]["name"] = to.id
                elif isinstance(v, (pd.DataFrame,)):
                    if id(v) not in self.keep:
                        self.remember(v, self.new_keys(len(v)))
                    self.add({"op": "line", "say": f"Tie the name `{to.id}` to it.", "span": self.span(stmt), "view": self.put(self.table(v)), "name": to.id})
            elif isinstance(to, ast.Subscript):
                base = self.value_of(to.value)
                if base is None and isinstance(to.value, ast.Attribute):
                    base = self.value_of(to.value.value)
                if isinstance(base, pd.DataFrame):
                    old = self.keys(base)
                    if old is None or len(old) != len(base):
                        self.remember(base, self.new_keys(len(base)))
                    key = to.slice.value if isinstance(to.slice, ast.Constant) else None
                    fresh = key is not None and not any(s["op"] != "x" and self.views[s["view"]][1].get("k") == "df" and key in self.views[s["view"]][1]["cols"] for s in self.steps if s["view"] is not None)
                    self.add({"op": "newcol" if fresh else "setcol", "say": f"{'Slide it in as a new column called' if fresh else 'Put it back over the old'} `{key}`{'' if fresh else ' column'}." if key else "Write into those cells.", "span": self.span(stmt), "view": self.put(self.table(base, focus=[key] if key else None))})
            elif isinstance(to, ast.Tuple) and all(isinstance(t, ast.Name) for t in to.elts):
                parts = [f"`{t.id}` is {text(self.ns[t.id])}" for t in to.elts if num(self.ns[t.id]) is not None]
                if parts:
                    self.add({"op": "unpack", "say": self.say(self.what(whole)[0], whole, None, None), "span": self.span(stmt)})
                if parts:
                    self.steps[-1]["say"] += " " + ", ".join(parts) + "."
                    self.steps[-1]["ans"] = ", ".join(text(self.ns[t.id]) for t in to.elts)
        elif isinstance(stmt, ast.Expr) and isinstance(whole, ast.Call) and getattr(whole.func, "id", "") == "print" and len(self.steps) == had and whole.args:
            v = self.value_of(whole.args[-1])
            if isinstance(v, pd.DataFrame):
                if self.keys(v) is None:
                    self.remember(v, self.new_keys(len(v)))
                self.add({"op": "print", "say": "Show the table.", "span": self.span(stmt), "view": self.put(self.table(v))})
            elif isinstance(v, pd.Series):
                if self.keys(v) is None:
                    self.remember(v, self.new_keys(len(v)))
                self.add({"op": "print", "say": "Show it.", "span": self.span(stmt), "view": self.put(self.series(v))})


class Wrap(ast.NodeTransformer):
    """Puts a window round every piece worth watching, from the inside out."""
    def __init__(self, run, outer):
        self.run, self.outer = run, outer

    def wrap(self, node):
        outer = node is self.outer
        self.generic_visit(node)
        name = node.func.id if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) else None
        if name in ("print", "zip", "list", "dict", "range", "str", "sorted", "enumerate", "int", "float"):
            return node
        self.run.nodes.append((node, outer))
        # the window keeps the original piece, so its place in the code is still known
        w = ast.Call(ast.Name("__see", ast.Load()), [ast.Constant(len(self.run.nodes) - 1), node], [])
        self.run.vals.setdefault("wraps", {})[id(w)] = node
        ast.copy_location(w, node)
        w.inner = node
        return w

    visit_Call = visit_Compare = visit_BinOp = visit_UnaryOp = wrap

    def visit_UnaryOp(self, node):
        return self.wrap(node) if isinstance(node.op, ast.Invert) else node

    def visit_Subscript(self, node):
        return self.wrap(node) if isinstance(node.ctx, ast.Load) else node

    def visit_Attribute(self, node):
        if isinstance(node.ctx, ast.Load) and node.attr in SEEN_ATTRS:
            return self.wrap(node)
        return self.generic_visit(node)

    def skip(self, node):
        return node

    visit_Lambda = visit_ListComp = visit_GeneratorExp = visit_DictComp = visit_SetComp = visit_JoinedStr = skip


_value_of = Run.value_of
def value_of(self, node):
    return _value_of(self, getattr(node, "inner", node))
Run.value_of = value_of


def ready():
    if "matplotlib" in sys.modules:
        return
    import matplotlib
    matplotlib.use("agg")


# ---------- checking an answer ----------
def canon(v):
    import pandas as pd
    if isinstance(v, pd.DataFrame):
        cols = sorted(map(str, v.columns))
        named = {str(c): v[c] for c in v.columns}
        return {"k": "table", "cols": cols, "rows": [[canon(named[c].iloc[i]) for c in cols] for i in range(len(v))]}
    if isinstance(v, pd.Series):
        plain = v.index.name is None and all(isinstance(x, int) or type(x).__name__.startswith("int") for x in v.index)
        return {"k": "column", "labels": None if plain else [canon(x) for x in v.index], "vals": [canon(x) for x in v]}
    if isinstance(v, (list, tuple)) or type(v).__name__ == "ndarray":
        return {"k": "list", "vals": [canon(x) for x in v]}
    if isinstance(v, str):
        return v
    if isinstance(v, bool) or type(v).__name__ in ("bool", "bool_"):
        return bool(v)
    f = num(v)
    if f is not None:
        return float(f"{f:.6g}")
    return text(v)


def canon_chart(c):
    if not c:
        return None
    out = []
    for m in c["marks"]:
        if m["t"] in ("bar", "hist", "barh"):
            tall = 2 if m["t"] == "barh" else 3
            place = 1 if m["t"] == "barh" else 0
            ticks = dict((round(t, 3), s) for t, s in (c["yt"] if m["t"] == "barh" else c["xt"]))
            named = [ticks.get(round(b[place] + b[place + 2] / 2, 3)) for b in m["b"]]
            out.append([m["t"], [[named[i] if m["t"] != "hist" and all(named) else float(f"{b[place]:.5g}"), float(f"{b[tall]:.5g}")] for i, b in enumerate(m["b"])]])
        elif m["t"] in ("line", "dots"):
            out.append([m["t"], [[float(f"{a:.5g}"), float(f"{b:.5g}")] for a, b in m["p"]]])
        elif m["t"] == "rule":
            out.append(["rule" + m["way"], float(f"{m['at']:.5g}")])
        elif m["t"] == "springs":
            out.append(["springs", len(m["p"])])
    return out


def close(a, b):
    if isinstance(a, bool) or isinstance(b, bool):
        return a == b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return abs(a - b) <= 1e-4 * max(1, abs(a), abs(b))
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(close(x, y) for x, y in zip(a, b))
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(close(a[k], b[k]) for k in a)
    return a == b


NAMES = {"bar": "a bar chart", "barh": "a bar chart lying down", "line": "a line chart", "dots": "a scatter chart", "hist": "a histogram", "springs": "springs", "ruleh": "a level line", "rulev": "an upright line"}


def judge(got, want, var="answer"):
    """A sentence that says what is different, never what to type."""
    if got is None:
        return f"There's no `{var}` yet. Tie your result to that name."
    def what(x):
        if isinstance(x, dict):
            return {"table": "a table", "column": "one column", "list": "a list"}[x["k"]]
        return "some text" if isinstance(x, str) else "True or False" if isinstance(x, bool) else "one number"
    if what(got) != what(want):
        return f"`{var}` is {what(got)}. The question needs {what(want)}."
    if not isinstance(got, dict):
        return f"`{var}` is {text(got) if not isinstance(got, str) else repr(got)}. That isn't it yet."
    if got["k"] == "table":
        gone = [c for c in want["cols"] if c not in got["cols"]]
        extra = [c for c in got["cols"] if c not in want["cols"]]
        if gone:
            return f"The table is missing the `{gone[0]}` column."
        if extra:
            return f"The table has a column nobody asked for: `{extra[0]}`."
        a, b = got["rows"], want["rows"]
    else:
        a, b = got["vals"], want["vals"]
    if len(a) != len(b):
        return f"`{var}` has {plural(len(a), 'row')}. It should have {len(b)}."
    key = lambda x: json.dumps(x, sort_keys=True)
    if got["k"] == "column" and got.get("labels") != want.get("labels") and got.get("labels") and want.get("labels") and sorted(map(key, got["labels"])) != sorted(map(key, want["labels"])):
        return "The labels down the side are not the ones asked for."
    if sorted(map(key, a)) == sorted(map(key, b)):
        return "Right rows, wrong order."
    return "The shape is right, but some of the values are different. Watch the rack one step at a time."


def judge_chart(got, want, fig, needs):
    if not got:
        return "There's no chart yet."
    if not close(got, want):
        kinds, asked = [m[0] for m in got], [m[0] for m in want]
        if sorted(kinds) != sorted(asked):
            missing = next((k for k in asked if kinds.count(k) < asked.count(k)), None)
            return f"The chart needs {NAMES.get(missing, missing)}." if missing else f"There's something extra on the chart: {NAMES.get(next(k for k in kinds if kinds.count(k) > asked.count(k)), 'one more mark')}."
        if not all(any(close(g, w) for g in got) for w in want):
            g, w = next((g, w) for w in want for g in got if g[0] == w[0] and not close(g, w))
            if isinstance(g[1], list) and isinstance(w[1], list) and len(g[1]) != len(w[1]):
                return f"The right kind of chart, but it shows {len(g[1])} marks instead of {len(w[1])}."
            return "The right kind of chart, but it isn't showing the right numbers yet."
    for n in needs:
        if not fig.get(n):
            return {"title": "The numbers are right. Now give it a title.", "xlabel": "The numbers are right. Say what goes across with `plt.xlabel`.", "ylabel": "The numbers are right. Say what goes up with `plt.ylabel`."}[n]
    return None


LAST = {}


def clean(x):
    """JSON has no NaN: a value that isn't a number becomes nothing."""
    if isinstance(x, float):
        return x if math.isfinite(x) else None
    if isinstance(x, dict):
        return {k: clean(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)):
        return [clean(v) for v in x]
    return x


def run_data(code, check=None):
    if "plt" in code or "matplotlib" in code:
        ready()
    r = Run()
    LAST["run"] = r
    res = r.go(code)
    if check is not None:
        want = json.loads(check) if isinstance(check, str) else check
        if res["error"]:
            res["check"] = {"ok": False, "msg": res["error"]}
        elif want.get("chart") is not None:
            msg = judge_chart(canon_chart(r.fig), want["chart"], r.fig or {}, want.get("needs", []))
            if msg is None and want.get("ylim") and not close(list((r.fig or {}).get("ylim", [])), want["ylim"]):
                msg = f"The up-axis runs from {text(r.fig['ylim'][0])} to {text(r.fig['ylim'][1])}. That isn't what was asked for."
            res["check"] = {"ok": msg is None, "msg": msg or ""}
        else:
            var = want.get("var", "answer")
            got = canon(r.ns[var]) if var in r.ns else None
            a, b = got, want["value"]
            if want.get("loose") and isinstance(a, dict) and a.get("k") == b.get("k") == "table" and len(a["rows"]) == len(b["rows"]) and a["cols"] == b["cols"]:
                key = lambda x: json.dumps(x, sort_keys=True)
                a, b = {**a, "rows": sorted(a["rows"], key=key)}, {**b, "rows": sorted(b["rows"], key=key)}
            ok = got is not None and close(a, b)
            res["check"] = {"ok": ok, "msg": "" if ok else judge(got, want["value"], var)}
    return json.dumps(clean(res), ensure_ascii=False)


def answer_of(code, var="answer", needs=None):
    """Build time: what the model answer produces, in the form run_data checks against."""
    r = Run()
    ready()
    res = r.go(code)
    if res["error"]:
        return {"error": res["error"]}
    if var in r.ns:
        return {"value": canon(r.ns[var]), "var": var}
    return {"chart": canon_chart(r.fig), "needs": needs or [], "fig": r.fig}


def picture():
    """The flat picture Python itself draws of the current chart."""
    plt = sys.modules.get("matplotlib.pyplot")
    if plt is None or not plt.get_fignums():
        return ""
    b = io.BytesIO()
    fig = plt.gcf()
    fig.set_size_inches(6.4, 4.2)
    fig.savefig(b, format="png", dpi=110, bbox_inches="tight")
    return base64.b64encode(b.getvalue()).decode()
