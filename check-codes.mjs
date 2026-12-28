// The cheat codes of "Do it by hand" (hands-codes.js), held against real Python: every choice in every place, what each box owns,
// what a function shows and hands back, and every error message word for word.
import { readFileSync } from "node:fs"; import { join } from "node:path"; import { pythonJobs } from "./python.mjs";
const PY = `import sys, json, io, contextlib, ast, traceback, linecache, builtins
out = []; linecache.checkcache = lambda *a: None
def run(code, names=()):
    b = io.StringIO(); err = ""; tb = ""; env = {"__name__": "__main__"}
    linecache.cache["kiosk.py"] = (len(code), 0, [l + "\\n" for l in code.split("\\n")], "kiosk.py")
    try:
        with contextlib.redirect_stdout(b): exec(compile(code, "kiosk.py", "exec"), env)
    except BaseException as e:
        err = type(e).__name__; msg = str(e)
        t = e.__traceback__.tb_next if not isinstance(e, SyntaxError) else None
        tb = "".join(traceback.format_exception(type(e), e, t)) if t else msg
    return {"err": err, "tb": tb, "out": b.getvalue().rstrip(), "names": {n: repr(env[n]) for n in names if n in env}}
def lines(code):
    b = io.StringIO(); seen = []
    def tr(f, e, a):
        if f.f_code.co_filename != "kiosk.py": return None
        if e == "line": seen.append([f.f_lineno, b.getvalue().count("\\n")])
        return tr
    c = compile(code, "kiosk.py", "exec")
    with contextlib.redirect_stdout(b):
        sys.settrace(tr)
        try: exec(c, {})
        finally: sys.settrace(None)
    return {"seen": seen + [[0, b.getvalue().count("\\n")]], "out": b.getvalue().rstrip().split("\\n")}
def boxes(code):
    own = {}
    for n in ast.walk(ast.parse(code)):
        if isinstance(n, (ast.For, ast.If, ast.FunctionDef)): own[n.lineno] = sorted({x.lineno for s in n.body for x in ast.walk(s) if hasattr(x, "lineno")})
    return own
for j in json.load(sys.stdin): out.append(boxes(j["code"]) if j["do"] == "boxes" else lines(j["code"]) if j["do"] == "lines" else run(j["code"], j.get("names", [])))
print(json.dumps(out))`;
export async function checkCodes(here) {
  const read = (f) => readFileSync(join(here, f), "utf8"), K = new Function(`${read("hands-core.js")}\n${read("hands-more.js")}\n${read("hands-codes.js")}\nreturn { putPicks, EQ_KEYS, EQ_ASKS, COLON_KEYS, COLONS, boxOf, OUT_KEYS, OUT_TRY, OUTS, ERRS };`)();
  const problems = [], jobs = [], tests = [], add = (job, test) => { jobs.push(job); tests.push(test); }, bad = (t) => problems.push(`cheat codes: ${t}`), py = (v) => (v === true ? "True" : String(v));
  // = and ==: each program starts from what the ones before it left
  const before = [];
  for (const c of K.EQ_ASKS) {
    const good = K.putPicks(c.code, c.want), names = Object.keys(c.tags), want = JSON.stringify(Object.fromEntries(names.map((n) => [n, py(c.tags[n])]))), head = [...before]; let right;
    if (c.want.length !== c.yes.length || c.want.length !== c.no.length || c.want.length !== c.say.length) bad(`${c.code[0]}: the texts don't match its places`);
    add({ code: [...head, ...good].join("\n"), names }, (r) => { right = JSON.stringify(r.names); if (r.err || right !== want || (c.out !== undefined && r.out.split("\n").at(-1) !== c.out && !(c.out === "" && !/Low/.test(r.out)))) bad(`${good.join(" / ")} gives ${JSON.stringify(r)}`); });
    if (c.oops) add({ code: [...before, `right = ${good[0].split(" = ")[1]}`].join("\n"), names: ["power", "right"] }, (r) => { if (String(Object.values(r.names)) !== String(c.oops)) bad(`${good[0]}: the scale holds ${c.oops}, Python has ${Object.values(r.names)}`); });
    if (c.weigh) add({ code: [...before, ...(c.want.length > 1 ? good : [])].join("\n"), names: ["power"] }, (r) => { if (r.names.power !== String(c.weigh[0])) bad(`the scale for ${good[0]} holds ${c.weigh[0]}, power is ${r.names.power}`); });
    c.want.forEach((w, i) => { for (const k of K.EQ_KEYS) if (k !== w) { const code = K.putPicks(c.code, c.want.map((x, j) => (j === i ? k : x))), said = c.no[i][k]; if (!said) { bad(`${code[0]}: nothing to say`); continue; } add({ code: [...head, ...code].join("\n"), names }, (r) => { if (said[0] === "quiet" ? r.err || JSON.stringify(r.names) === right : r.err !== said[0]) bad(`${code[0]}: said ${said[0]}, Python ${r.err || JSON.stringify(r.names)}`); if (said[0] === "quiet" && c.oopsTags && JSON.stringify(r.names) !== JSON.stringify(Object.fromEntries(names.map((n) => [n, py(c.oopsTags[n])])))) bad(`${code[0]}: the tags are ${JSON.stringify(r.names)}`); if (/Maybe you meant/.test(said[1]) && !/Maybe you meant '==' /.test(r.tb)) bad(`${code[0]}: Python says ${r.tb}`); }); } });
    before.push(...good);
  }
  for (const c of K.COLONS) {
    const good = K.putPicks(c.code, c.want), code = [...c.setup, ...good].join("\n"), n = c.setup.length;
    if ([c.ask, c.yes, c.no].some((x) => x.length !== c.want.length)) bad(`${good[0]}: the texts don't match its places`);
    add({ code }, (r) => { if (r.err) bad(`${good[0]} stops: ${r.tb}`); });
    add({ do: "lines", code }, (r) => { if (JSON.stringify(r.seen) !== JSON.stringify(c.run) || String(r.out) !== String(c.out)) bad(`${good[0]}: Python does ${JSON.stringify(r)}`); });
    add({ do: "boxes", code }, (own) => { for (const o of c.own) if (String((own[o + n] || []).map((x) => x - n)) !== String(K.boxOf(good, o))) bad(`${good[o - 1]}: the page says it owns ${K.boxOf(good, o)}, Python says ${own[o + n]}`); });
    c.want.forEach((w, i) => { for (const k of K.COLON_KEYS) if (k !== w) add({ code: [...c.setup, ...K.putPicks(c.code, c.want.map((x, j) => (j === i ? k : x)))].join("\n") }, (r) => { if (r.err !== c.no[i][k][0]) bad(`${good[0]} place ${i + 1}: said ${c.no[i][k][0]}, Python ${r.err || "is happy"}`); if (/expected ':'/.test(c.no[i][k][1]) && !/expected ':'/.test(r.tb)) bad(`${good[0]}: Python says ${r.tb}`); }); });
  }
  const text = (v) => (v.startsWith("'") ? v.slice(1, -1) : v);
  for (const c of [{ ...K.OUT_TRY, after: [K.OUT_TRY.call] }, ...K.OUTS]) for (const k of K.OUT_KEYS) {
    const head = `${c.def}\n${c.lines[k]}\n`;
    add({ code: `${head}back = ${c.fn}(${c.arg})`, names: ["back"] }, (r) => { if (r.err || r.out !== c.got[k].shown || text(r.names.back) !== c.got[k].back) bad(`${c.fn} with ${k}: shows ${r.out}, hands back ${r.names.back}`); });
    if (c.paper) add({ code: `${head}\n${c.after.join("\n")}` }, (r) => { if ((r.err || r.out) !== c.paper[k]) bad(`${c.after[0]} with ${k}: ${r.err || r.out}`); });
  }
  // word for word, apart from the little ^^^^ marks, which the page leaves out
  for (const c of K.ERRS) add({ code: c.code.join("\n") }, (r) => { const got = r.tb.trimEnd().split("\n").filter((l) => !/^\s*[~^]+\s*$/.test(l)).join("\n"); if (got !== c.says.join("\n")) bad(`error message:\n${got}\n— the page has —\n${c.says.join("\n")}`); if (c.paper && r.out !== c.paper) bad(`${c.code.at(-1)} printed ${r.out}`); const last = c.says.filter((l) => /^ {2}File/.test(l)).at(-1); if (!last.includes(`line ${c.line},`)) bad(`${c.code[0]}: line ${c.line}?`); });
  const got = await pythonJobs(["-I", "-c", PY], jobs.map((j) => ({ do: "run", ...j }))); got.forEach((r, i) => tests[i](r));
  // the right programs go to the editor checks too: nothing in them may be marked
  const programs = [...K.COLONS.map((c) => [...c.setup, ...K.putPicks(c.code, c.want)].join("\n")), ...K.OUTS.map((c) => `${c.def}\n${c.lines[c.want]}\n\n${c.after.join("\n")}`), before.join("\n")];
  return { problems, count: jobs.length, programs };
}
if (process.argv[1].endsWith("check-codes.mjs")) { const r = await checkCodes(new URL(".", import.meta.url).pathname.replace(/\/$/, "")); console.log(r.count, "programs", r.problems.join("\n") || "all true"); }
