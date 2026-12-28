# Everything scikit-learn offers: what each part of it has to import, and what every model can do once it's made.
# Run inside the Python the site uses (Pyodide), like make-names.py. Kept in data-sklearn.json.
# The descriptions are scikit-learn's own docstrings (BSD 3-Clause).
import importlib, inspect, json, pkgutil, re, types, warnings
warnings.simplefilter("ignore")
import sklearn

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

def learned(cls):
    """What a model knows after fit: the names ending in _ that its notes list under Attributes."""
    m = re.search(r"\nAttributes\n-+\n(.*?)(?=\n\S[^\n]*\n-{3,}\n|\Z)", inspect.cleandoc(cls.__doc__ or ""), re.S)
    if not m: return []
    out = []
    for name, body in re.findall(r"^(\w+_) ?:[^\n]*\n((?:[ \t]+[^\n]*\n?|\n)*)", m.group(1) + "\n", re.M):
        out.append([name, "", first_line(name, inspect.cleandoc(body)) or "learned from the data"])
    return out

parts, models, shared = {}, {}, {}
SKIP = {"conftest", "externals", "tests", "setup_module", "test"}
top = [m.name for m in pkgutil.iter_modules(sklearn.__path__) if not m.name.startswith("_") and m.name not in SKIP]
home = []
top += ["feature_extraction.text", "feature_extraction.image", "metrics.pairwise", "metrics.cluster", "utils.class_weight", "utils.multiclass", "utils.validation"]
for part in top:
    try: mod = importlib.import_module("sklearn." + part)
    except Exception: continue
    if "." not in part: home.append([part, "", first_line(part, mod.__doc__).replace("The sklearn.%s module " % part, "").strip() or "a part of scikit-learn"])
    rows = []
    for name in getattr(mod, "__all__", None) or [n for n in dir(mod) if not n.startswith("_") and getattr(getattr(mod, n), "__module__", "").startswith("sklearn." + part)]:
        thing = getattr(mod, name, None)
        if thing is None or isinstance(thing, types.ModuleType) or name in SKIP: continue
        doc = first_line(name, thing.__doc__)
        if re.match(r"DEPRECATED|Deprecated", doc): continue
        rows.append([name, call_of(thing, mod) if callable(thing) else "", doc or "something to use"])
        if inspect.isclass(thing) and (hasattr(thing, "fit") or hasattr(thing, "split") or hasattr(thing, "from_predictions")):
            can = []
            for n in dir(thing):
                if n.startswith("_") or n in ("set_fit_request", "set_predict_request", "set_score_request", "set_transform_request", "set_partial_fit_request", "set_decision_function_request", "set_predict_proba_request", "set_predict_log_proba_request", "set_inverse_transform_request", "set_split_request"): continue
                f = inspect.getattr_static(thing, n); g = getattr(thing, n, None)
                call = not isinstance(f, property) and (callable(g) or callable(getattr(f, "fn", None)))
                row = [n, call_of(getattr(f, "fn", g) if g is None else g, thing) if call else "", first_line(n, getattr(f, "__doc__", "") or getattr(g, "__doc__", "")) or "something it can do"]
                can.append(row)
            have = {r[0] for r in can}; can += [r for r in learned(thing) if r[0] not in have]
            models[name] = can
    if rows: parts["sklearn." + part] = rows
# Words that read the same on most models are written once.
from collections import Counter
for n in {r[0] for rows in models.values() for r in rows}:
    said = Counter(tuple(r[1:]) for rows in models.values() for r in rows if r[0] == n); shared[n] = list(said.most_common(1)[0][0])
small = {k: [r[0] if [r[1], r[2]] == shared[r[0]] else r for r in rows] for k, rows in models.items()}
json.dumps({"versions": {"scikit-learn": sklearn.__version__}, "home": home, "parts": parts, "models": small, "shared": shared}, ensure_ascii=False)
