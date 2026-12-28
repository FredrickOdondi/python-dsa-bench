"""Line-by-line tracer for the DSA bench.

run_trace(code) executes `code` under sys.settrace and returns a JSON string:
{"steps": [...], "error": str|None}

Each step: {"l": line, "e": event, "f": [frames], "h": heap, "o": stdout?, "x": error?}
  frame = {"n": function name, "l": line, "v": {name: value}, "r": return value?}
  value = ["N"] | ["b", bool] | ["i", int] | ["f", float] | ["s", str] | ["r", heap id]
  heap[id] = ["list"|"tuple"|"set"|"deque", [values]] | ["dict", [[k, v], ...]]
           | ["obj", class name, {attr: value}] | ["fn", name]
"""
import ast, sys, io, json, types, collections, warnings, builtins, random, re

MAX_STEPS = 1500
MAX_ITEMS = 64
FILE = "<user>"


class _Stop(Exception):
    pass


class _Halt(BaseException):
    """Ends a program that is waiting for a person, or running for ever. Not an Exception, so `except` can't swallow it."""


# ---------- thinking out loud: how Python works one line out, in small steps ----------
import ast

_PURE = {"len": len, "str": str, "int": int, "float": float, "bool": bool, "abs": abs, "min": min, "max": max, "sum": sum,
         "round": round, "range": range, "sorted": sorted, "list": list, "type": type, "tuple": tuple, "set": set, "dict": dict,
         "enumerate": enumerate, "zip": zip, "repr": repr}
_PURE_METHODS = {
    str: {"upper", "lower", "strip", "title", "split", "join", "replace", "startswith", "endswith", "count", "find", "index", "isdigit", "isalpha", "capitalize",
          "isalnum", "isspace", "isupper", "islower", "isnumeric", "isdecimal", "istitle", "isascii", "isidentifier", "isprintable", "lstrip", "rstrip", "swapcase",
          "casefold", "splitlines", "rsplit", "rfind", "rindex", "partition", "rpartition", "removeprefix", "removesuffix"},
    tuple: {"count", "index"},
    float: {"is_integer"},
    list: {"count", "index", "copy"},
    dict: {"get", "keys", "values", "items", "copy"},
}
_PLAIN = (int, float, str, bool, type(None), list, tuple, dict, set, range, collections.deque)
_OPS = {ast.Add: "+", ast.Sub: "-", ast.Mult: "*", ast.Div: "/", ast.FloorDiv: "//", ast.Mod: "%", ast.Pow: "**"}
_OPF = {ast.Add: lambda a, b: a + b, ast.Sub: lambda a, b: a - b, ast.Mult: lambda a, b: a * b, ast.Div: lambda a, b: a / b,
        ast.FloorDiv: lambda a, b: a // b, ast.Mod: lambda a, b: a % b, ast.Pow: lambda a, b: a ** b}
_CMP = {ast.Eq: lambda a, b: a == b, ast.NotEq: lambda a, b: a != b, ast.Lt: lambda a, b: a < b, ast.LtE: lambda a, b: a <= b,
        ast.Gt: lambda a, b: a > b, ast.GtE: lambda a, b: a >= b, ast.In: lambda a, b: a in b, ast.NotIn: lambda a, b: a not in b,
        ast.Is: lambda a, b: a is b, ast.IsNot: lambda a, b: a is not b}


class _Stuck(Exception):
    """This part can't be worked out ahead of time (a call to the learner's own function, for example)."""


def _short(value, limit=46):
    if isinstance(value, range):
        items = list(value[:9])
        text = ", ".join(map(str, items)) + (", …" if len(value) > 9 else "")
        return "(" + text + ")" if items else "(nothing)"
    if type(value).__name__ in ("dict_keys", "dict_values", "dict_items", "enumerate", "zip"):
        value = list(value)
    if not isinstance(value, _PLAIN) and not isinstance(value, type):
        return "‹" + type(value).__name__ + "›"
    if isinstance(value, type):
        return value.__name__
    text = repr(value)
    return text if len(text) <= limit else text[: limit - 1] + "…"


class _Tape:
    """Reduces an expression one step at a time, in the order Python does it."""

    def __init__(self, node, env):
        self.env = env
        self.root = ast.Module(body=[ast.Expr(value=ast.parse(ast.unparse(node), mode="eval").body)], type_ignores=[])
        self.values = {}
        self.rows = []

    @property
    def expr(self):
        return self.root.body[0].value

    def text(self):
        return ast.unparse(self.expr)

    def done(self, node):
        return isinstance(node, ast.Constant) or id(node) in self.values

    def val(self, node):
        return node.value if isinstance(node, ast.Constant) else self.values[id(node)]

    def replace(self, parent, field, index, node, value, note):
        before = self.text()
        mark = ast.Name(id="\x01")
        self._set(parent, field, index, mark)
        left, _, right = self.text().partition("\x01")
        start, end = len(left), len(before) - len(right)
        new = ast.Name(id=_short(value))
        self.values[id(new)] = value
        self.keep = getattr(self, "keep", []) + [new]
        self._set(parent, field, index, new)
        self.rows.append([before, start, end, note])

    @staticmethod
    def _set(parent, field, index, node):
        if index is None:
            setattr(parent, field, node)
        else:
            getattr(parent, field)[index] = node

    def step(self, parent, field, index):
        """Do the next piece of work under this slot. True if something changed."""
        node = getattr(parent, field) if index is None else getattr(parent, field)[index]
        if self.done(node):
            return False
        if isinstance(node, ast.Name):
            if node.id not in self.env:
                raise _Stuck(node.id)
            value = self.env[node.id]
            if callable(value):
                raise _Stuck(node.id)
            self.replace(parent, field, index, node, value, "look up `%s`" % node.id)
            return True
        if isinstance(node, ast.BinOp):
            if self.step(node, "left", None) or self.step(node, "right", None):
                return True
            a, b = self.val(node.left), self.val(node.right)
            if not isinstance(a, _PLAIN) or not isinstance(b, _PLAIN):
                raise _Stuck()
            op = _OPS[type(node.op)]
            note = {"+": "join them" if isinstance(a, (str, list)) else "add", "-": "subtract", "*": "repeat" if isinstance(a, (str, list)) or isinstance(b, str) else "multiply",
                    "/": "divide", "//": "divide, whole part only", "%": "what's left over", "**": "to the power"}[op]
            self.replace(parent, field, index, node, _OPF[type(node.op)](a, b), note)
            return True
        if isinstance(node, ast.UnaryOp):
            if isinstance(node.op, ast.USub) and isinstance(node.operand, ast.Constant):
                self.values[id(node)] = -node.operand.value
                return False
            if self.step(node, "operand", None):
                return True
            v = self.val(node.operand)
            self.replace(parent, field, index, node, (not v) if isinstance(node.op, ast.Not) else -v, "flip it" if isinstance(node.op, ast.Not) else "make it negative")
            return True
        if isinstance(node, ast.BoolOp):
            stop_on = isinstance(node.op, ast.Or)
            word = "or" if stop_on else "and"
            for k in range(len(node.values)):
                if self.step(node, "values", k):
                    return True
                v = self.val(node.values[k])
                if bool(v) == stop_on or k == len(node.values) - 1:
                    early = k < len(node.values) - 1
                    self.replace(parent, field, index, node, v, "`%s` can stop here, the answer is already known" % word if early else "both sides are in")
                    return True
        if isinstance(node, ast.Compare):
            if self.step(node, "left", None):
                return True
            for k in range(len(node.comparators)):
                if self.step(node, "comparators", k):
                    return True
            ok, a = True, self.val(node.left)
            for op, c in zip(node.ops, node.comparators):
                b = self.val(c)
                ok = _CMP[type(op)](a, b)
                a = b
                if not ok:
                    break
            self.replace(parent, field, index, node, ok, "true or false?")
            return True
        if isinstance(node, ast.Subscript):
            if self.step(node, "value", None):
                return True
            box = self.val(node.value)
            if not isinstance(box, _PLAIN):
                raise _Stuck()
            if isinstance(node.slice, ast.Slice):
                for part in ("lower", "upper", "step"):
                    if getattr(node.slice, part) is not None and self.step(node.slice, part, None):
                        return True
                s = [None if getattr(node.slice, p) is None else self.val(getattr(node.slice, p)) for p in ("lower", "upper", "step")]
                self.replace(parent, field, index, node, box[slice(*s)], "cut out that part")
                return True
            if self.step(node, "slice", None):
                return True
            key = self.val(node.slice)
            self.replace(parent, field, index, node, box[key], "what's filed under %s" % _short(key) if isinstance(box, dict) else "what's in slot %s" % _short(key))
            return True
        if isinstance(node, ast.Attribute):
            if self.step(node, "value", None):
                return True
            box = self.val(node.value)
            if isinstance(box, _PLAIN) or not node.attr in getattr(box, "__dict__", {}):
                raise _Stuck()
            self.replace(parent, field, index, node, box.__dict__[node.attr], "read its `%s`" % node.attr)
            return True
        if isinstance(node, (ast.List, ast.Tuple, ast.Set)):
            for k in range(len(node.elts)):
                if self.step(node, "elts", k):
                    return True
            vals = [self.val(e) for e in node.elts]
            self.values[id(node)] = vals if isinstance(node, ast.List) else tuple(vals) if isinstance(node, ast.Tuple) else set(vals)
            self.keep = getattr(self, "keep", []) + [node]
            return False
        if isinstance(node, ast.Dict):
            for k in range(len(node.values)):
                if self.step(node, "keys", k) or self.step(node, "values", k):
                    return True
            self.values[id(node)] = {self.val(a): self.val(b) for a, b in zip(node.keys, node.values)}
            self.keep = getattr(self, "keep", []) + [node]
            return False
        if isinstance(node, ast.JoinedStr):
            text = eval(compile(ast.fix_missing_locations(ast.Expression(body=self._pure(node))), "<f>", "eval"), {"__builtins__": _PURE}, dict(self.env))
            self.replace(parent, field, index, node, text, "fill in the { } blanks")
            return True
        if isinstance(node, (ast.ListComp, ast.GeneratorExp, ast.SetComp, ast.DictComp)):
            if isinstance(node, ast.GeneratorExp):
                raise _Stuck()
            value = eval(compile(ast.fix_missing_locations(ast.Expression(body=self._pure(node))), "<c>", "eval"), dict(self.env, __builtins__=_PURE))
            self.replace(parent, field, index, node, value, "build it item by item")
            return True
        if isinstance(node, ast.Call) and not node.keywords:
            fn = None
            if isinstance(node.func, ast.Name):
                if node.func.id in _PURE and node.func.id not in self.env:
                    fn, note = _PURE[node.func.id], "do `%s`" % node.func.id
            elif isinstance(node.func, ast.Attribute):
                if self.step(node.func, "value", None):
                    return True
                box = self.val(node.func.value)
                for kind, names in _PURE_METHODS.items():
                    if type(box) is kind and node.func.attr in names:
                        fn, note = getattr(box, node.func.attr), "ask it to `%s`" % node.func.attr
            for k in range(len(node.args)):
                if self.step(node, "args", k):
                    return True
            if fn is None:
                raise _Stuck()
            value = fn(*[self.val(a) for a in node.args])
            if type(value).__name__ in ("dict_keys", "dict_values", "dict_items", "enumerate", "zip"):
                value = list(value)
            self.replace(parent, field, index, node, value, note)
            return True
        raise _Stuck()

    @staticmethod
    def _pure(node):
        for sub in ast.walk(node):
            if isinstance(sub, ast.Call):
                ok = (isinstance(sub.func, ast.Name) and sub.func.id in _PURE) or (isinstance(sub.func, ast.Attribute) and sub.func.attr in _PURE_METHODS[str])
                if not ok:
                    raise _Stuck()
        return node

    def run(self, limit=9):
        """Returns (rows, value, finished). A row is [text, start, end, note]: what gets worked on next."""
        try:
            while len(self.rows) < limit and self.step(self.root.body[0], "value", None):
                pass
            if self.done(self.expr):
                self.rows.append([self.text(), 0, 0, ""])
                return self.rows, self.val(self.expr), True
        except Exception:  # noqa: BLE001  the real line will raise it; the tape just stops
            pass
        self.rows.append([self.text(), 0, 0, ""])
        return self.rows, None, False


class _Thinker:
    """Says what a line is about to do, in plain words, with its real values."""

    def __init__(self, code):
        self.lines = {}
        self.loops = {}
        self.last = {}
        for node in ast.walk(ast.parse(code)):
            if isinstance(node, ast.stmt):
                self.lines.setdefault(node.lineno, node)

    def tape(self, node, env):
        rows, value, ok = _Tape(node, env).run()
        return {"tape": rows, "ok": ok, **({"val": _short(value)} if ok else {})}, value

    def __call__(self, frame):
        prev = self.last.get(id(frame))
        self.last[id(frame)] = frame.f_lineno
        node = self.lines.get(frame.f_lineno)
        if node is None:
            return None
        env = dict(frame.f_globals)
        env.update(frame.f_locals)
        env = {k: v for k, v in env.items() if not k.startswith("__")}
        try:
            return self.explain(node, env, frame, prev)
        except Exception:  # noqa: BLE001  never let the narrator break the program
            return None

    def explain(self, node, env, frame, prev):
        kind = type(node).__name__
        if isinstance(node, ast.Assign) and any(isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == "input" for n in ast.walk(node.value)):
            return {"k": "assign", "target": ast.unparse(node.targets[0]), "say": "Ask the person and wait. Then tie the tag `%s` to what they typed." % ast.unparse(node.targets[0]), "tape": [], "ok": True}
        if isinstance(node, ast.Assign):
            out, _ = self.tape(node.value, env)
            target = ast.unparse(node.targets[0])
            again = isinstance(node.targets[0], ast.Name) and target in frame.f_locals
            say = ("Work out the right side, then move the tag `%s` to the answer." if again else "Work out the right side, then tie the tag `%s` to the answer.") % target
            made = node.value.func.id if isinstance(node.value, ast.Call) and isinstance(node.value.func, ast.Name) else None
            if made and isinstance(env.get(made), type) and _mine(env[made]):
                where = "store it on this object as `%s`." % target if isinstance(node.targets[0], ast.Attribute) else "tie the tag `%s` to it." % target
                return {"k": "assign", "target": target, "say": "Build a new `%s` from its blueprint and set it up. Then %s" % (made, where), **out}
            if isinstance(node.targets[0], ast.Subscript):
                say = "Work out the right side, then put the answer into `%s`." % target
            if isinstance(node.targets[0], ast.Attribute):
                say = "Work out the right side, then store it on the object as `%s`." % target
            if isinstance(node.targets[0], ast.Tuple):
                say = "Work out the right side first, all of it. Then tie the tags in order."
            return {"k": "assign", "target": target, "say": say, **out}
        if isinstance(node, ast.AugAssign):
            both = ast.BinOp(left=node.target, op=node.op, right=node.value)
            out, _ = self.tape(both, env)
            target = ast.unparse(node.target)
            return {"k": "assign", "target": target, "say": "Take what `%s` is now, change it, and tie `%s` to the new answer." % (target, target), **out}
        if isinstance(node, (ast.If, ast.While)):
            out, value = self.tape(node.test, env)
            if out["ok"]:
                out["cond"] = bool(value)
            word = "if" if isinstance(node, ast.If) else "while"
            if out["ok"]:
                say = ("The answer is yes, so go inside." if value else "The answer is no, so skip the indented part.") if word == "if" else ("Still true, so go round again." if value else "Not true any more, so leave the loop.")
            else:
                say = "Ask the question. Yes means go inside, no means skip."
            return {"k": word, "say": say, **out}
        if isinstance(node, ast.For):
            key = (id(frame), node.lineno)
            inside = prev is not None and node.lineno <= prev <= node.end_lineno
            if key not in self.loops or not inside:
                rows, value, ok = _Tape(node.iter, env).run()
                items = None
                if ok:
                    items = list(value)[:200]
                self.loops[key] = [items, 0, rows]
            items, lap, rows = self.loops[key]
            self.loops[key][1] += 1
            target = ast.unparse(node.target)
            out = {"k": "for", "target": target, "lap": lap + 1, "tape": rows if lap == 0 else [], "ok": items is not None}
            if items is not None:
                out["of"] = len(items)
                if lap < len(items):
                    out["val"] = _short(items[lap])
                    out["say"] = "Take the next item, %s, and tie the tag `%s` to it. Then go inside." % (_short(items[lap]), target)
                else:
                    out["end"] = True
                    del self.loops[key]
                    out["say"] = "No items left, so leave the loop." if lap else "There is nothing to loop over, so skip it."
            else:
                out["say"] = "Take the next item and tie `%s` to it." % target
            return out
        if isinstance(node, ast.Return):
            if node.value is None:
                return {"k": "return", "say": "Stop here and go back to the line that called.", "tape": [], "ok": True, "val": "None"}
            out, _ = self.tape(node.value, env)
            return {"k": "return", "say": "Work out the answer, hand it back to the line that called, and close this room.", **out}
        if isinstance(node, ast.FunctionDef):
            return {"k": "def", "say": "Learn the new word `%s`. Remember the steps, but don't do them yet." % node.name, "tape": [], "ok": True}
        if isinstance(node, ast.ClassDef):
            return {"k": "class", "say": "Learn the blueprint `%s`. Nothing is built from it yet." % node.name, "tape": [], "ok": True}
        if isinstance(node, ast.Expr) and isinstance(node.value, ast.Call):
            call = node.value
            if isinstance(call.func, ast.Name) and call.func.id == "print":
                args = ast.Tuple(elts=call.args, ctx=ast.Load()) if len(call.args) != 1 else call.args[0]
                out, value = self.tape(args, env) if call.args else ({"tape": [], "ok": True}, "")
                return {"k": "print", "say": "Work out what's in the brackets, then print it on the paper.", **out}
            if isinstance(call.func, ast.Attribute):
                args = call.args[0] if len(call.args) == 1 else None
                out, _ = self.tape(args, env) if args is not None else ({"tape": [], "ok": True}, None)
                owner = ast.unparse(call.func.value)
                words = {"append": "Tell `%s` to add this to its own end. No new list is made." % owner, "sort": "Tell `%s` to sort itself." % owner,
                         "pop": "Tell `%s` to remove its last item." % owner, "remove": "Tell `%s` to remove this item." % owner, "popleft": "Tell `%s` to let the first one go." % owner}
                if owner == "super()":
                    words = {call.func.attr: "Do `%s` from the parent blueprint, on this same object." % call.func.attr}
                elif isinstance(call.func.value, ast.Name) and _mine(type(env.get(owner))):
                    words = {}
                if isinstance(env.get(owner), types.ModuleType):
                    words = {call.func.attr: "Use the tool `%s` from the `%s` box." % (call.func.attr, owner)}
                return {"k": "method", "say": words.get(call.func.attr, "Tell `%s` to `%s`." % (owner, call.func.attr)), **out}
            return {"k": "call", "say": "Go and do the steps of `%s`, then come back here." % ast.unparse(call.func), "tape": [], "ok": True}
        words = {"Break": "Leave the loop right now.", "Continue": "Skip the rest and start the next lap.", "Pass": "Do nothing. This line just holds the place.",
                 "Import": "Bring in a toolbox of ready-made code.", "ImportFrom": "Bring in one tool from a toolbox.", "Raise": "Stop and report a problem.", "Try": "Try these lines, and catch a problem if one happens."}
        return {"k": kind.lower(), "say": words.get(kind, ""), "tape": [], "ok": True}


def _mine(kind):
    """Is this a class the learner wrote?"""
    return getattr(kind, "__module__", None) == "__main__"


def run_trace(code, learn=False, typed=None, seed=1):
    """typed: what a person answers to each input(). The trace ends quietly at the first input nobody has answered."""
    steps = []
    out = io.StringIO()
    ids = {}
    keep = []
    last_out = [""]

    def small_id(obj):
        key = id(obj)
        if key not in ids:
            ids[key] = len(ids) + 1
            keep.append(obj)
        return ids[key]

    def enc(value, heap, depth=0):
        if value is None:
            return ["N"]
        if isinstance(value, bool):
            return ["b", value]
        if isinstance(value, int):
            return ["i", value] if abs(value) < 2 ** 53 else ["s", str(value)]
        if isinstance(value, float):
            return ["f", value] if value == value and abs(value) != float("inf") else ["s", repr(value)]
        if isinstance(value, str):
            return ["s", value if len(value) <= 80 else value[:77] + "..."]
        if isinstance(value, (types.FunctionType, types.BuiltinFunctionType, type, types.ModuleType)):
            return None
        ref = small_id(value)
        if ref in heap or depth > 40:
            return ["r", ref]
        heap[ref] = None
        if isinstance(value, (list, tuple, collections.deque)):
            kind = "list" if isinstance(value, list) else "tuple" if isinstance(value, tuple) else "deque"
            heap[ref] = [kind, [enc(item, heap, depth + 1) or ["s", "?"] for item in list(value)[:MAX_ITEMS]]]
        elif isinstance(value, (set, frozenset)):
            items = sorted(value, key=lambda item: (str(type(item)), repr(item)))[:MAX_ITEMS]
            heap[ref] = ["set", [enc(item, heap, depth + 1) or ["s", "?"] for item in items]]
        elif isinstance(value, dict):
            pairs = []
            for key, item in list(value.items())[:MAX_ITEMS]:
                pairs.append([enc(key, heap, depth + 1) or ["s", "?"], enc(item, heap, depth + 1) or ["s", "?"]])
            heap[ref] = ["dict", pairs]
        elif hasattr(value, "__dict__") or hasattr(type(value), "__slots__"):
            fields = {}
            names = list(getattr(value, "__dict__", {}).keys())
            for slot in getattr(type(value), "__slots__", ()) or ():
                if slot not in names:
                    names.append(slot)
            for name in names[:16]:
                try:
                    item = getattr(value, name)
                except AttributeError:
                    continue
                coded = enc(item, heap, depth + 1)
                if coded is not None:
                    fields[name] = coded
            heap[ref] = ["obj", type(value).__name__, fields]
        else:
            heap[ref] = ["obj", type(value).__name__, {"repr": ["s", repr(value)[:60]]}]
        return ["r", ref]

    def frames_of(frame):
        stack = []
        while frame is not None:
            if frame.f_code.co_filename == FILE:
                stack.append(frame)
            frame = frame.f_back
        stack.reverse()
        return stack

    def blueprints(frame, heap):
        """The learner's own classes so far: parents, methods and what the class itself holds."""
        found = {}
        for name, kind in list(frame.f_globals.items()):
            if not isinstance(kind, type) or not _mine(kind) or kind.__name__ != name:
                continue
            methods, held = [], {}
            for key, value in vars(kind).items():
                if isinstance(value, (types.FunctionType, property, staticmethod, classmethod)):
                    methods.append(key)
                elif not key.startswith("__"):
                    coded = enc(value, heap)
                    if coded is not None:
                        held[key] = coded
            found[name] = {"b": [b.__name__ for b in kind.__bases__ if b is not object], "m": methods, "v": held}
        return found

    def snapshot(frame, event, arg):
        heap = {}
        frames = []
        for f in frames_of(frame):
            name = f.f_code.co_name
            if name == "<module>":
                name = "main"
            if name.startswith("<") and name != "main":
                continue
            local = {}
            for key, value in list(f.f_locals.items()):
                if key.startswith("__") or key == "_" or key.startswith("."):
                    continue
                coded = enc(value, heap)
                if coded is not None:
                    local[key] = coded
            frames.append({"n": name, "l": f.f_lineno, "v": local})
            path = f.f_code.co_qualname if learn else ""
            if "." in path and "<" not in path:
                frames[-1]["q"] = path
        if event == "return" and frames:
            coded = enc(arg, heap)
            frames[-1]["r"] = coded if coded is not None else ["s", "<function>"]
        plans = blueprints(frame, heap) if learn else None
        step = {"l": frame.f_lineno, "e": event, "f": frames, "h": {str(k): v for k, v in heap.items()}}
        if plans:
            step["k"] = plans
        if thinker is not None and event == "line":
            thought = thinker(frame)
            if thought:
                step["t"] = thought
        text = out.getvalue()
        if text != last_out[0]:
            step["o"] = text
            last_out[0] = text
        steps.append(step)
        if len(steps) >= MAX_STEPS:
            raise _Stop()

    def tracer(frame, event, arg):
        if frame.f_code.co_filename != FILE:
            return None
        if frame.f_code.co_name.startswith("<") and frame.f_code.co_name != "<module>":
            return tracer
        if learn and frame.f_code.co_name != "<module>" and not frame.f_code.co_flags & 1:
            return tracer  # a class body being read isn't a step a beginner needs to see
        if event in ("line", "return"):
            snapshot(frame, event, arg)
        return tracer

    error = None
    try:
        compiled = compile(code, FILE, "exec")
    except SyntaxError as exc:
        return json.dumps({"steps": [], "error": "%s on line %s: %s" % (type(exc).__name__, exc.lineno, exc.msg), "line": exc.lineno})

    thinker = _Thinker(code) if learn else None
    scope = {"__name__": "__main__", "__builtins__": __builtins__}
    if typed is not None:
        answers = list(json.loads(typed) if isinstance(typed, str) else typed)

        def answer(prompt=""):
            out.write(str(prompt))
            if not answers:
                raise _Halt("waiting")
            text = answers.pop(0)
            out.write(text + "\n")
            return text
        compiled = compile(_gentle(code), FILE, "exec")
        scope["__builtins__"] = _person(answer)
        random.seed(seed)
    real_out = sys.stdout
    sys.stdout = out
    warnings.simplefilter("ignore")
    sys.settrace(tracer)
    try:
        exec(compiled, scope)
    except _Halt:
        pass
    except _Stop:
        error = "Stopped after %d steps (is there an infinite loop?)" % MAX_STEPS
    except Exception as exc:  # noqa: BLE001
        tb = exc.__traceback__
        line = None
        while tb is not None:
            if tb.tb_frame.f_code.co_filename == FILE:
                line = tb.tb_lineno
            tb = tb.tb_next
        error = "%s%s: %s" % (type(exc).__name__, " on line %s" % line if line else "", exc)
    finally:
        sys.settrace(None)
        sys.stdout = real_out
    if steps and error:
        steps[-1]["x"] = error
    if steps:
        text = out.getvalue()
        if text != last_out[0]:
            steps[-1]["o"] = text
    return json.dumps({"steps": steps, "error": error}, separators=(",", ":"))


def _plain(x):
    if isinstance(x, tuple):
        return [_plain(v) for v in x]
    if isinstance(x, list):
        return [_plain(v) for v in x]
    return x


def _norm(x, mode):
    if mode == "float" and isinstance(x, (int, float)) and not isinstance(x, bool):
        return repr(round(float(x), 4))
    if mode == "sorted" and isinstance(x, (list, tuple, set)):
        return repr(sorted(_plain(list(x))))
    if mode == "dict" and isinstance(x, dict):
        return repr(sorted(x.items()))
    if mode == "groups" and isinstance(x, (list, tuple)):
        try:
            return repr(sorted(sorted(g) for g in x))
        except TypeError:
            return repr(x)
    return repr(_plain(x))


def _check_script(code, spec, counter, budget):
    """Beginner tasks without functions: replace the given inputs, re-run the program, compare what it prints or a variable."""
    names = set()
    for case in spec["cases"]:
        names |= set(case)
    tree = ast.parse(code)
    body, given = [], set()
    for n in tree.body:  # drop only the first, literal assignment of each given name
        if isinstance(n, ast.Assign) and len(n.targets) == 1 and isinstance(n.targets[0], ast.Name) and n.targets[0].id in names - given:
            try:
                ast.literal_eval(n.value)
                given.add(n.targets[0].id)
                continue
            except ValueError:
                pass
        body.append(n)
    tree.body = body
    program = compile(tree, "<task>", "exec")
    results = []
    import copy
    for case in spec["cases"]:
        budget[0] = 300000
        out = io.StringIO()
        sys.stdout = out
        ns = {"__name__": "__main__", "__builtins__": __builtins__, **copy.deepcopy(case)}
        try:
            exec(program, ns)
            if spec["want"] == "print":
                results.append(out.getvalue().rstrip())
            elif spec["want"] in ns:
                results.append(repr(_plain(ns[spec["want"]])))
            else:
                results.append("Error: there is no variable called %s" % spec["want"])
        except _Stop:
            results.append("Error: it never stops (infinite loop?)")
        except Exception as exc:  # noqa: BLE001
            results.append("Error: %s: %s" % (type(exc).__name__, exc))
    return results


def check_task(code, spec_json):
    """Run `code`, then call spec['fn'] on each test's arguments; return the normalised results."""
    import copy
    spec = json.loads(spec_json)
    budget = [int(spec.get("budget", 3000000))]

    def counter(frame, event, arg):
        if frame.f_code.co_filename != "<task>":
            return None
        if event == "line":
            budget[0] -= 1
            if budget[0] < 0:
                raise _Stop()
        return counter

    real_out = sys.stdout
    sys.stdout = io.StringIO()
    warnings.simplefilter("ignore")
    ns = {"__name__": "__main__", "__builtins__": __builtins__}
    results, error = [], None
    if spec.get("cases"):
        sys.settrace(counter)
        try:
            results = _check_script(code, spec, counter, budget)
        except SyntaxError as exc:
            error = "SyntaxError on line %s: %s" % (exc.lineno, exc.msg)
        finally:
            sys.settrace(None)
            sys.stdout = real_out
        return json.dumps({"results": results, "error": error})
    sys.settrace(counter)
    try:
        try:
            exec(compile(code, "<task>", "exec"), ns)
        except _Stop:
            error = "Your code ran too long before the tests started (infinite loop?)."
        except SyntaxError as exc:
            error = "SyntaxError on line %s: %s" % (exc.lineno, exc.msg)
        except Exception as exc:  # noqa: BLE001
            error = "%s while running your file: %s" % (type(exc).__name__, exc)
        fn = ns.get(spec["fn"])
        if error is None and not callable(fn):
            error = "Define a function called %s." % spec["fn"]
        if error is None:
            for src in spec["tests"]:
                budget[0] = int(spec.get("budget", 3000000))
                try:
                    args = list(copy.deepcopy(eval("(" + src + ",)", ns)))
                    if spec.get("prep"):
                        args[0] = ns[spec["prep"]](args[0])
                    got = fn(*args)
                    if spec.get("check") == "inplace":
                        got = args[0]
                    elif spec.get("check") == "with_arg":
                        got = (got, args[0])
                    if spec.get("post"):
                        got = ns[spec["post"]](got)
                    results.append(_norm(got, spec.get("check")))
                except _Stop:
                    results.append("Error: too many steps (infinite loop or far too slow)")
                except RecursionError:
                    results.append("Error: RecursionError (missing base case?)")
                except Exception as exc:  # noqa: BLE001
                    results.append("Error: %s: %s" % (type(exc).__name__, exc))
    finally:
        sys.settrace(None)
        sys.stdout = real_out
    return json.dumps({"results": results, "error": error})


# ---------- projects: whole programs that talk to a person ----------
def _gentle(code):
    """Bare `except:` would also catch the bench's own stop signal, so it is read as `except Exception:`."""
    tree = ast.parse(code)
    for node in ast.walk(tree):
        if isinstance(node, ast.ExceptHandler) and (node.type is None or (isinstance(node.type, ast.Name) and node.type.id == "BaseException")):
            node.type = ast.copy_location(ast.Name(id="Exception", ctx=ast.Load()), node)
    return tree


def _person(answer):
    names = dict(vars(builtins))
    names["input"] = answer
    return names


def _show(value, depth=0):
    """A value as text. The learner's own objects show what they hold, not where they are in memory."""
    if _mine(type(value)) and hasattr(value, "__dict__"):
        return "%s(%s)" % (type(value).__name__, ", ".join("%s=%s" % (k, _show(v, depth + 1)) for k, v in list(vars(value).items())[:8]) if depth < 3 else "…")
    if type(value) in (list, tuple, dict, collections.deque) and depth < 3:
        if isinstance(value, dict):
            return "{%s}" % ", ".join("%s: %s" % (_show(k, depth + 1), _show(v, depth + 1)) for k, v in list(value.items())[:20])
        inside = ", ".join(_show(v, depth + 1) for v in list(value)[:20])
        return "[%s]" % inside if type(value) is list else "deque([%s])" % inside if type(value) is collections.deque else "(%s%s)" % (inside, "," if len(value) == 1 else "")
    return repr(value)


def _simple(value, depth=0):
    if value is None or isinstance(value, (bool, int, float, str)):
        return value if not isinstance(value, float) or value == value and abs(value) != float("inf") else str(value)
    if isinstance(value, (list, tuple, collections.deque)) and depth < 3:
        return [_simple(v, depth + 1) for v in list(value)[:80]]
    return {"is": type(value).__name__}


def _things(frame):
    """The learner's own objects, and the plain lists beside them: what the machine shows."""
    things, data, seen = [], {}, set()

    def add(name, value):
        if _mine(type(value)) and hasattr(value, "__dict__") and id(value) not in seen and len(things) < 12:
            seen.add(id(value))
            things.append({"as": name, "kind": type(value).__name__, "kinds": [k.__name__ for k in type(value).__mro__ if _mine(k)],
                           "has": {k: _simple(v) for k, v in list(vars(value).items())[:12]}})
            for key, inner in list(vars(value).items()):
                if type(inner) in (list, tuple, dict):
                    add(key, inner)
        elif type(value) in (list, tuple):
            for item in list(value)[:12]:
                if _mine(type(item)):
                    add(name, item)
        elif type(value) is dict:
            for item in list(value.values())[:12]:
                if _mine(type(item)):
                    add(name, item)

    rooms = []
    while frame is not None and frame.f_code.co_filename == FILE:
        rooms.append(frame)
        frame = frame.f_back
    for room in rooms[::-1]:
        for key, value in list(room.f_locals.items()):
            if key.startswith("_") or isinstance(value, (types.FunctionType, types.ModuleType, type)):
                continue
            add(key, value)
            if type(value) in (list, tuple):
                data[key] = _simple(value)
    return {"things": things, "data": data}


def _names(frame):
    """What the program remembers right now: [[room, [[name, kind, value], ...]], ...], the outside first."""
    rooms = []
    while frame is not None and frame.f_code.co_filename == FILE:
        if frame.f_code.co_name == "<module>" or not frame.f_code.co_name.startswith("<"):
            rows = []
            for key, value in frame.f_locals.items():
                if key.startswith("_") or isinstance(value, (types.FunctionType, types.BuiltinFunctionType, types.ModuleType, type)):
                    continue
                text = _show(value)
                rows.append([key, type(value).__name__, text if len(text) <= 160 else text[:157] + "..."])
            rooms.append(["main" if frame.f_code.co_name == "<module>" else frame.f_code.co_name, rows])
        frame = frame.f_back
    return rooms[::-1]


def _talk(code, reply, seed=1, budget=150000, track=None):
    """Runs a program with a person on the other side. reply(said) is what they type next, or None if they say nothing.

    Returns {"events": [["out"|"ask"|"in", text], ...], "status": "done"|"waiting"|"error"|"forever", "error", "line", "names"}."""
    events, left, seen = [], [budget, 20000], {"line": None, "names": [], "things": [], "data": {}}
    since = [0]

    def emit(kind, text):
        left[1] -= len(text)
        if left[1] < 0:
            raise _Halt("forever")
        if events and events[-1][0] == kind and kind == "out":
            events[-1][1] += text
        elif text:
            events.append([kind, text])

    class Paper(io.TextIOBase):
        def write(self, text):
            emit("out", text)
            return len(text)

    def answer(prompt=""):
        emit("ask", str(prompt))
        text = reply("".join(e[1] for e in events[since[0]:]))
        if text is None:
            frame = sys._getframe(1)
            while frame.f_code.co_filename != FILE and frame.f_back:
                frame = frame.f_back
            seen["line"], seen["names"] = frame.f_lineno, _names(frame)
            seen.update(_things(frame))
            raise _Halt("waiting")
        events.append(["in", text])
        since[0] = len(events)
        return text

    last = [None]

    def counter(frame, event, arg):
        if frame.f_code.co_filename != FILE:
            return None
        if frame.f_code.co_name == "<module>":
            last[0] = frame
        left[0] -= 1
        if track is not None and left[0] > budget - 20000 and len(track) < 400:
            for value in list(frame.f_globals.values()):
                if _mine(type(value)) and isinstance(getattr(value, "row", None), int) and isinstance(getattr(value, "col", None), int):
                    if not track or track[-1] != [value.row, value.col]:
                        track.append([value.row, value.col])
                    break
        if left[0] < 0:
            seen["line"], seen["names"] = frame.f_lineno, _names(frame)
            raise _Halt("forever")
        return counter

    def result(status, error=None):
        return {"events": events, "status": status, "error": error, **seen}

    try:
        program = compile(_gentle(code), FILE, "exec")
    except SyntaxError as exc:
        seen["line"] = exc.lineno
        return result("error", "%s on line %s: %s" % (type(exc).__name__, exc.lineno, exc.msg))
    import time
    real_out, real_sleep, real_err = sys.stdout, time.sleep, sys.stderr
    warnings.simplefilter("ignore")
    random.seed(seed)
    time.sleep = lambda seconds: None
    sys.stdout = Paper()
    status, error = "done", None
    sys.settrace(counter)
    try:
        exec(program, {"__name__": "__main__", "__builtins__": _person(answer)})
    except _Halt as halt:
        status = halt.args[0]
    except SystemExit:
        pass
    except RecursionError:
        status, error = "error", "RecursionError: a function kept calling itself"
    except BaseException as exc:  # noqa: BLE001
        line, room, tb = None, None, exc.__traceback__
        while tb is not None:
            if tb.tb_frame.f_code.co_filename == FILE:
                line, room = tb.tb_lineno, tb.tb_frame
            tb = tb.tb_next
        seen["line"], seen["names"] = line, _names(room) if room else []
        if room:
            seen.update(_things(room))
        status, error = "error", "%s%s: %s" % (type(exc).__name__, " on line %s" % line if line else "", exc)
    finally:
        sys.settrace(None)
        sys.stdout, time.sleep = real_out, real_sleep
    if status == "done" and last[0] is not None:
        seen["names"] = _names(last[0])
        seen.update(_things(last[0]))
    return result(status, error)


def play_project(code, spec_json):
    """One sitting with the learner at the keyboard: run from the top with everything typed so far."""
    spec = json.loads(spec_json)
    typed = iter(spec.get("typed", []))
    track = []
    talk = _talk(code, lambda said: next(typed, None), spec.get("seed", 1), track=track)
    return json.dumps({**talk, "track": track})


def _parts(events):
    """What the program said before the first answer, after the first answer, and so on."""
    parts = [""]
    for kind, text in events:
        if kind == "in":
            parts.append("")
        else:
            parts[-1] += text
    return parts


def _says(text, want):
    """Does the text say it? Capitals and extra spaces don't matter; a number must stand on its own. a|b means either."""
    flat = " ".join(text.casefold().split())
    for one in want.split("|"):
        if re.fullmatch(r"\d+", one):
            if re.search(r"(?<![\d.])(?<!\s-)(?<!^-)%s(?:\.0+)?(?![\d]|\.\d)" % one, flat):
                return True
        elif " ".join(one.casefold().split()) in flat:
            return True
    return False


def _quote(text):
    text = " / ".join(line.strip() for line in text.strip().splitlines() if line.strip())
    return "“%s”" % (text if len(text) <= 90 else "…" + text[-88:])


def _trouble(talk, wants_more=False):
    """What went wrong with the whole run, if anything did."""
    if talk["status"] == "error":
        return "It crashed. %s" % talk["error"]
    if talk["status"] == "forever":
        return "It never stops. Something inside the loop has to change."
    typed = [t for k, t in talk["events"] if k == "in"]
    if talk["status"] == "waiting" and not wants_more:
        return "It asked for something more after %s. It should have finished there." % _quote(typed[-1]) if typed else "It's still waiting for an answer."
    if talk["status"] == "done" and wants_more:
        return "It stopped after %s. It should have asked again." % _quote(typed[-1]) if typed else "It finished without asking anything."
    return None


def _case(code, case):
    """(ok, why, talk) for one line of the step's checklist."""
    who = case.get("player")
    if who == "count":  # counts up from 1 until the program is satisfied
        lengths, talk = set(), None
        for seed in case["seeds"]:
            first = list(case.get("first", []))
            n = [0]

            def count_up(said):
                if first:
                    return first.pop(0)
                if n[0] and _says(said, "got it"):
                    return None
                n[0] += 1
                return str(n[0]) if n[0] <= 25 else None
            talk = _talk(code, count_up, seed)
            bad = None
            if n[0] > 20:
                bad = "Someone guessed every number from 1 to 20, and it never said “Got it”."
            bad = bad or _trouble(talk)
            parts = _parts(talk["events"])
            extra = len(case.get("first", []))
            if not bad:
                for k in range(1, extra + 1):
                    if k < len(parts) and not _says(parts[k], case["firstSays"]):
                        bad = "After %s it should mention “%s”. It said %s." % (_quote(case["first"][k - 1]), case["firstSays"], _quote(parts[k]) if parts[k].strip() else "nothing")
            if not bad:
                for k in range(extra + 1, len(parts) - 1):
                    if not _says(parts[k], "too low"):
                        bad = "The guess %s was too low, but it said %s." % (k - extra, _quote(parts[k]) if parts[k].strip() else "nothing")
                        break
            if not bad and not _says(parts[-1], "got it"):
                bad = "At the end it should say “Got it”. It said %s." % (_quote(parts[-1]) if parts[-1].strip() else "nothing")
            if not bad and not _says(parts[-1], str(n[0])):
                bad = "That took %d %s, but it said %s." % (n[0], "try" if n[0] == 1 else "tries", _quote(parts[-1]))
            if bad:
                return False, bad, talk
            lengths.add(n[0])
        if case.get("vary") and len(lengths) < 2:
            return False, "Every game had the same secret number: %d." % lengths.pop(), talk
        return True, None, talk
    if who == "think":  # has a secret number and answers low, high or yes
        talk = None
        for secret in case["secrets"]:
            asked = [0, None]

            def judge(said):
                numbers = re.findall(r"\d+", said)
                asked[0] += 1
                if not numbers or asked[0] > 25:
                    asked[1] = None if numbers else "I couldn't find a guess in what it said: %s." % (_quote(said) if said.strip() else "nothing")
                    return None
                guess = int(numbers[-1])
                return "yes" if guess == secret else "low" if guess < secret else "high"
            talk = _talk(code, judge)
            tries = len([1 for k, _ in talk["events"] if k == "in"])
            bad = asked[1]
            if not bad and asked[0] > 25:
                bad = "The number was %d. After 25 guesses it still hadn't found it." % secret
            bad = bad or _trouble(talk)
            answers = [t for k, t in talk["events"] if k == "in"]
            if not bad and (not answers or answers[-1] != "yes"):
                bad = "The number was %d, but it stopped before finding it." % secret
            if not bad and case.get("most") and tries > case["most"]:
                bad = "For %d it needed %d guesses. Asking for the middle never needs more than %d." % (secret, tries, case["most"])
            if not bad and case.get("tells") and not _says(_parts(talk["events"])[-1], str(tries)):
                bad = "It took %d %s to find %d, but at the end it said %s." % (tries, "guess" if tries == 1 else "guesses", secret, _quote(_parts(talk["events"])[-1]) if _parts(talk["events"])[-1].strip() else "nothing")
            if bad:
                return False, bad, talk
        return True, None, talk
    if who == "know":  # knows the answers, but misses some of them a few times first
        misses, turns, lost = dict(case.get("miss", {})), [0], [None]

        def knower(said):
            flat, turns[0] = said.casefold(), turns[0] + 1
            found = [(flat.rfind(key), key) for key in case["answers"] if key in flat]
            if not found or turns[0] > 20:
                lost[0] = None if found else "I couldn't tell which question this was: %s." % (_quote(said) if said.strip() else "nothing")
                return None
            key = max(found)[1]
            if misses.get(key):
                misses[key] -= 1
                return "no idea"
            return case["answers"][key]
        talk = _talk(code, knower)
        asked = len([1 for k, _ in talk["events"] if k == "in"])
        should = len(case["answers"]) + sum(case.get("miss", {}).values())
        bad = lost[0] or ("It kept asking, even after every answer was right." if turns[0] > 20 else None)
        if not bad and talk["status"] == "done" and asked < should:
            bad = "It stopped after %d questions. A question that was missed should come back until it's right." % asked
        bad = bad or _trouble(talk)
        if not bad and asked > should:
            bad = "It asked %d questions. %d would do: only the missed ones come back." % (asked, should)
        said = _parts(talk["events"])[-1]
        if not bad and not _says(said, str(should)):
            bad = "It asked %d questions in all, but at the end it said %s." % (should, _quote(said) if said.strip() else "nothing")
        return not bad, bad, talk
    typed = list(case["type"])
    feed = iter(typed)
    talk = _talk(code, lambda said: next(feed, None))
    parts = _parts(talk["events"])
    heard = len(parts) - 1
    trouble = _trouble(talk, bool(case.get("asks")))
    where = lambda k: "After %s" % _quote(typed[k - 1]) if k else "At the start"
    said = lambda k: "It said %s." % _quote(parts[k]) if parts[k].strip() else "It said nothing."
    if trouble and talk["status"] in ("error", "forever"):
        return False, trouble, talk
    if heard < len(typed):
        return False, ("It stopped after %s. It should have asked again." % _quote(typed[heard - 1]) if heard else "It finished without asking anything. Use input."), talk
    for k, want in case.get("say", []):
        if not _says(parts[k], want):
            return False, "%s it should say “%s”. %s" % (where(k), want.split("|")[0], said(k)), talk
    for k, want in case.get("not", []):
        if _says(parts[k], want):
            return False, "%s it shouldn't say “%s”. %s" % (where(k), want.split("|")[0], said(k)), talk
    if case.get("lines"):
        rows, at = parts[-1].splitlines(), 0
        for facts in case["lines"]:
            while at < len(rows) and not all(_says(rows[at], fact) for fact in facts):
                at += 1
            if at == len(rows):
                return False, "The receipt needs a line with %s, in the order they were bought. %s" % (" and ".join("“%s”" % f for f in facts), said(-1)), talk
            at += 1
    if trouble:
        return False, trouble, talk
    for want in case.get("has", []):
        kind, facts = want[0], want[1]
        made = [t for t in talk["things"] if kind in t["kinds"] and all(k not in t["has"] or t["has"][k] == v for k, v in facts.items() if k in ("name", "owner"))]
        who = facts.get("name") or facts.get("owner")
        if not made:
            return False, "At the end there should be a `%s`%s." % (kind, " called %s" % who if who else ""), talk
        for key, value in facts.items():
            if key not in made[0]["has"]:
                return False, "Your `%s` has nothing called `%s`. Store it with `self.%s = …`." % (kind, key, key), talk
            if made[0]["has"][key] != value:
                return False, "At the end, `%s` on %s should be %r. It's %s." % (key, who or "the " + kind.lower(), value, "%r" % (made[0]["has"][key],)), talk
    return True, None, talk


def _need(code, need):
    """(ok, why) for a rule about how the program is written."""
    try:
        tree = ast.parse(code)
    except SyntaxError as exc:
        return False, "SyntaxError on line %s: %s" % (exc.lineno, exc.msg)
    calls = [n.func.id for n in ast.walk(tree) if isinstance(n, ast.Call) and isinstance(n.func, ast.Name)]
    if need["rule"] == "one_input":
        n = calls.count("input")
        return n == 1, None if n == 1 else "`input` appears %d times. Write it once, inside a loop." % n if n else "Use `input` to ask."
    if need["rule"] == "class":
        kinds = {c.name: c for c in ast.walk(tree) if isinstance(c, ast.ClassDef)}
        made = kinds.get(need["called"])
        if made is None:
            return False, "There's no class called `%s` yet. Start with `class %s:`." % (need["called"], need["called"])
        has = [f.name for f in made.body if isinstance(f, ast.FunctionDef)]
        missing = [m for m in need.get("does", []) if m not in has]
        if missing:
            return False, "`%s` can't `%s` yet. Write `def %s(self…)` inside the class." % (need["called"], missing[0], missing[0])
        extra = [m for m in need.get("not", []) if m in has]
        if extra:
            return False, "`%s` writes its own `%s`. Leave it out, and it uses the parent's." % (need["called"], extra[0])
        if need.get("from") and need["from"] not in [b.id for b in made.bases if isinstance(b, ast.Name)]:
            return False, "`%s` should be a kind of `%s`: `class %s(%s):`." % (need["called"], need["from"], need["called"], need["from"])
        if need.get("super") and not any(isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == "super" for n in ast.walk(made)):
            return False, "`%s` should let its parent do the shared part. Use `super()`." % need["called"]
        return True, None
    if need["rule"] == "gives_back":
        made = [f for f in ast.walk(tree) if isinstance(f, ast.FunctionDef)]
        good = [f for f in made if any(isinstance(n, ast.Return) and n.value is not None for n in ast.walk(f)) and any(isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == "input" for n in ast.walk(f))]
        if not made:
            return False, "There's no function yet. Start with `def`."
        if not good:
            return False, "The function should do the asking, and `return` True or False."
        return (True, None) if any(f.name in calls for f in good) else (False, "`%s` is made but never used." % good[0].name)
    raise ValueError(need["rule"])


def check_project(code, spec_json):
    """The step's checklist: one {"ok", "why", "talk"} for every case, then one for every rule."""
    spec = json.loads(spec_json)
    rows = []
    for case in spec["cases"]:
        ok, why, talk = _case(code, case)
        rows.append({"ok": ok, "why": why, "events": talk["events"] if talk and not ok else None})
    for need in spec.get("needs", []):
        ok, why = _need(code, need)
        rows.append({"ok": ok, "why": why, "events": None})
    return json.dumps(rows)


if __name__ == "__main__" and sys.platform != "emscripten":
    if len(sys.argv) > 2 and sys.argv[1] == "--check":
        print(check_task(sys.stdin.read(), sys.argv[2]))
    else:
        print(run_trace(sys.stdin.read()))
