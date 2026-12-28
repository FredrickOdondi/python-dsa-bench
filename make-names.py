# Every name pandas, numpy and matplotlib offer, with their arguments and the first line of their own notes.
# Run this inside the Python the site uses (Pyodide), not the Mac's: versions differ. The result is kept in data-names.json.
# The descriptions are each library's own docstrings (pandas and numpy: BSD 3-Clause; matplotlib: its PSF-style licence).
import inspect, json, re, types, warnings
warnings.simplefilter("ignore")
import matplotlib; matplotlib.use("agg")
import matplotlib.pyplot as plt, numpy as np, pandas as pd
import matplotlib.axes, matplotlib.figure
import pandas.core.groupby, pandas.core.window

when = pd.Series(pd.to_datetime(["2024-01-01"]))
KINDS = {
    "pd": pd, "np": np, "plt": plt, "table": pd.DataFrame, "column": pd.Series, "index": pd.Index, "str": pd.Series(["a"]).str, "dt": when.dt, "date": pd.Timestamp,
    "group": pandas.core.groupby.DataFrameGroupBy, "pile": pandas.core.groupby.SeriesGroupBy, "roll": pandas.core.window.Rolling, "plot": pd.DataFrame.plot,
    "array": np.ndarray, "random": np.random, "rng": np.random.Generator, "linalg": np.linalg, "axes": matplotlib.axes.Subplot, "figure": matplotlib.figure.Figure,
}

def first_line(name, doc):
    """The first sentence of the notes, skipping the call written out on top (numpy does that)."""
    for part in re.split(r"\n\s*\n", inspect.cleandoc(doc or "")):
        part = " ".join(part.split())
        if not part or re.match(r"(?:\w+(?:, \w+)* = )?[\w.]+\s*\((?!s\))", part) or part.startswith(("Call signature", ".. ", "----")): continue
        part = re.sub(r":\w+:`~?\.?(?:[\w.]*\.)?([\w]+)`", r"\1", part); part = re.sub(r"`+~?([^`]*)`+_?", r"\1", part).replace("*", "").replace("|", "or"); part = re.sub(r"(?<![\w.])\.(?=[A-Za-z])", "", part)
        one = re.split(r"(?<=[a-z0-9)\]'\"])\.(?:\s|$)|:$| ::", part)[0].strip().rstrip(".")
        return one if len(one) <= 96 else one[:94].rsplit(" ", 1)[0] + "…"
    return ""

def call_of(thing, box):
    """The arguments worth showing: the ones you must give, then a hint that there's more."""
    try: ps = list(inspect.signature(thing).parameters.values())
    except (ValueError, TypeError):
        # Written in C: the arguments are only in the notes, as "power(x1, x2, /, out=None, …)".
        top = re.match(r"\s*(?:[\w, ]+ = )?[\w.]+\s*\(([^()=]*)", getattr(thing, "__doc__", None) or "")
        if not top: return "(…)"
        words = [w.strip() for w in top.group(1).split(",")]; more = "=" in (thing.__doc__[top.end():top.end() + 1]); words = words[:-1] if more else words
        words = [w for w in words if re.fullmatch(r"\*?\w+", w)]
        return "(" + ", ".join(words[:3] + (["…"] if more or len(words) > 3 else [])) + ")"
    if ps and ps[0].name in ("self", "cls"): ps = ps[1:]
    ps = [p for p in ps if not p.name.startswith("_") and p.name != "data" or p.default is p.empty]
    must = [("*" if p.kind is p.VAR_POSITIONAL else "") + p.name for p in ps if p.default is p.empty and p.kind is not p.VAR_KEYWORD]
    more = len(must) < len(ps)
    if not must and ps and ps[0].kind is not ps[0].VAR_KEYWORD: must = [ps[0].name]; more = len(ps) > 1
    return "(" + ", ".join(must[:3] + (["…"] if more or len(must) > 3 else [])) + ")"

out = {}
for kind, box in KINDS.items():
    rows = []
    for name in dir(box):
        if name.startswith("_"): continue
        with warnings.catch_warnings(record=True) as told:
            warnings.simplefilter("always")
            try: thing = inspect.getattr_static(box, name) if inspect.isclass(box) and isinstance(inspect.getattr_static(box, name), property) else getattr(box, name)
            except Exception: continue
        if any(issubclass(w.category, (DeprecationWarning, FutureWarning)) for w in told): continue
        if isinstance(thing, types.ModuleType):
            if kind == "plt" or not thing.__name__.startswith(("numpy.", "pandas.")): continue
            rows.append([name, "", "a toolbox inside this one"]); continue
        if name == "test": continue
        home = getattr(thing, "__module__", "") or ""
        if kind == "plt" and not home.startswith("matplotlib"): continue
        told_by = getattr(type(box), name, thing) if kind in ("dt", "str") else thing
        doc = getattr(told_by, "__doc__", "") or ""
        doc = "" if thing is None or (not isinstance(told_by, type) and doc == type(told_by).__doc__) else first_line(name, doc)
        if re.match(r"\[\*?Deprecated|Deprecated", doc): continue
        works = callable(thing) and not isinstance(thing, property) and not (inspect.isclass(box) and type(thing).__name__ in ("AxisProperty",)) and not name in ("plot", "str", "dt", "cat", "sparse")
        if isinstance(thing, type) and issubclass(thing, BaseException): doc = doc or "a kind of error"
        if not works and isinstance(thing, (int, float)) and not isinstance(thing, bool) and kind in ("np", "pd"): doc = f"the value {thing:.6g}" if isinstance(thing, float) else doc
        rows.append([name, call_of(thing, box) if works else "", doc or ("something you call" if works else "a value to read")])
    out[kind] = rows
SAY = {"day": "the day of the month", "month": "the month as a number", "year": "the year", "hour": "the hour", "minute": "the minute", "second": "the second", "microsecond": "millionths of a second", "nanosecond": "billionths of a second", "tz": "the time zone", "tzinfo": "the time zone", "fold": "0 or 1, for hours that happen twice",
       "pi": "3.14159…", "e": "2.71828…", "inf": "infinity", "nan": "not a number: a hole", "euler_gamma": "0.57721…", "newaxis": "add a new direction to an array", "NA": "a missing value", "True_": "true, as numpy keeps it", "False_": "false, as numpy keeps it", "flags": "settings of this object",
       "c_": "glue things together as columns", "r_": "glue things together as rows", "s_": "make a slice to use later", "index_exp": "make a slice to use later", "mgrid": "a grid of points, filled in", "ogrid": "a grid of points, kept small", "NaT": "a missing date", "IndexSlice": "pick rows and columns by label",
       "options": "settings for how pandas shows things", "rcParams": "settings for every chart", "rcParamsDefault": "the settings matplotlib starts with", "rcParamsOrig": "the settings before anything changed", "colormaps": "every set of colours", "empty": "True if there's nothing in it", "ndim": "how many directions it has", "names": "the names of the labels",
       "ngroups": "how many piles there are", "keys": "what the piles were made from", "level": "which label the piles were made from", "freq": "how far apart the dates are", "unit": "the smallest step of time it keeps", "min": "the earliest date it can hold", "max": "the latest date it can hold", "value_counts": "how often each value turns up in each pile", "dot": "multiply two arrays as matrices",
       "artists": "everything extra drawn on the chart", "collections": "the groups of dots drawn", "images": "the pictures drawn", "lines": "the lines drawn", "patches": "the bars and shapes drawn", "tables": "the tables drawn", "texts": "the words drawn", "zorder": "what's drawn on top of what", "clear": "wipe the figure clean", "draw": "draw it now", "typecodes": "the letters numpy uses for each kind of number"}
for kind, rows in out.items():
    for r in rows:
        if r[2] == "a value to read" and kind == "np" and r[0].isupper(): r[2] = "a setting numpy uses inside"
        if r[2] in ("something you call", "a value to read") or r[0] in ("pi", "e", "inf", "nan"): r[2] = SAY.get(r[0], r[2])
json.dumps({"versions": {"pandas": pd.__version__, "numpy": np.__version__, "matplotlib": matplotlib.__version__}, "names": out}, ensure_ascii=False)
