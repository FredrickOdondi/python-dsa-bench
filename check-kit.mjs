// The sums inside the scikit-learn lessons' machines (learn-core.js), held against scikit-learn itself. A machine that disagrees stops the build.
import { readFileSync } from "node:fs"; import { join } from "node:path"; import { pythonJobs } from "./python.mjs";
export async function checkKit(here, data) {
  const problems = [], read = (f) => readFileSync(join(here, f), "utf8"), table = (f) => { const [head, ...rows] = read(join("data", f)).trim().split(/\r?\n/).map((l) => l.split(",")); return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]]))); };
  const K = new Function(`${read("learn-core.js")}\nreturn { wordsIn, teachWords, reachGroups, roadOf, curveAt, surprise, fairRuler, shadowKeeps, recipe, boostAt };`)();
  const J = new Function(`${read("trymore.js").split("// ---------- the loans")[0]}\nreturn { loanSum, breadDay, inShift };`)(), work = (id) => data.reports.find((r) => r.id === id).lab;
  const play = (id) => data.lessons.find((l) => l.id === id).play, near = (at, a, b, by = 1e-3) => { count++; if (!(Math.abs(a - b) <= by)) problems.push(`${at}: the machine says ${a}, scikit-learn says ${b}`); }; let count = 0;
  const texts = play("ds-words").texts, tests = play("ds-words").tests, marks = Array.from({ length: 254 }, (_, i) => texts.map((_, k) => ((i + 1) >> k) & 1)), river = table("river.csv").map((r) => [+r.east, +r.north]), reach = []; for (let e = 2; e <= 30; e++) for (let k = 2; k <= 10; k++) reach.push([e / 10, k]);
  const PY = `import sys, json, os, warnings
warnings.filterwarnings("ignore"); os.chdir(${JSON.stringify(join(here, "data"))})
import numpy as np, pandas as pd
from sklearn.cluster import DBSCAN
from sklearn.decomposition import PCA
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.metrics import log_loss
from sklearn.naive_bayes import MultinomialNB
from sklearn.neighbors import KNeighborsClassifier
from sklearn.preprocessing import StandardScaler
out = []
for j in json.load(sys.stdin):
    if j["do"] == "words":
        X = CountVectorizer().fit(j["texts"])
        out.append([[float(p) for p in MultinomialNB().fit(X.transform(j["texts"]), m).predict_proba(X.transform(j["tests"]))[:, 1]] for m in j["marks"]])
    elif j["do"] == "reach":
        h = pd.read_csv("river.csv"); out.append([[int(g) for g in DBSCAN(eps=e + 1e-9, min_samples=k).fit_predict(h)] for e, k in j["all"]])
    elif j["do"] == "belt":
        m = pd.read_csv("mangoes.csv"); c = ["weight", "soft"]; S = StandardScaler().fit(m[c]); a, b = KNeighborsClassifier(5).fit(S.transform(m[c]), m["state"]), KNeighborsClassifier(5).fit(m[c].values, m["state"]); q = np.array(j["ask"])
        out.append([[bool(x) for x in a.predict(S.transform(q)) == "ripe"], [bool(x) for x in b.predict(q) == "ripe"]])
    elif j["do"] == "curve":
        d = pd.read_csv("clinic.csv"); out.append([float(log_loss(d["sick"], 1 / (1 + np.exp(-s * (d["score"] - m))))) for m, s in j["all"]])
    elif j["do"] == "money":
        r = []
        for people in (j["known"], j["locked"]):
            d = pd.DataFrame(people, columns=["chance", "amount", "paid"])
            for bar, extra in j["bars"]:
                on = d["chance"] > bar; gain = d["amount"] * d["paid"].map({1: extra, 0: -1}); r.append([float(gain[on].sum()), int(on.sum()), int((on & (d["paid"] == 0)).sum()), int((~on & (d["paid"] == 1)).sum())])
        b = pd.DataFrame(j["days"], columns=["bake", "wanted"]); sold = b["wanted"].clip(upper=b["bake"]); c = pd.read_csv("crashes.csv")
        out.append([r, [int(x) for x in 60 * sold - 40 * b["bake"]], [int(c["hour"].isin([(s + k) % 24 for k in range(4)]).sum()) for s in range(24)]])
print(json.dumps(out))`;
  const mango = table("mangoes.csv"), lab = play("ds-chain").lab, clinic = table("clinic.csv").map((r) => [+r.score, r.sick === "yes" ? 1 : 0]), ask = [], bends = []; for (let w = 160; w <= 420; w += 4) for (let s = 10; s <= 90; s += 4) ask.push([w, s / 10]); for (let m = 0; m <= 100; m += 10) for (const s of [0.02, 0.1, 0.18, 0.3, 0.45]) bends.push([m, s]);
  const run = (j) => pythonJobs(["-I", "-c", PY], [j]).then((r) => r[0]), [words, groups, belt, curve] = await Promise.all([run({ do: "words", texts: texts.map((t) => t[0]), tests, marks }), run({ do: "reach", all: reach }), run({ do: "belt", ask }), run({ do: "curve", all: bends })]);
  marks.forEach((m, i) => { const T = K.teachWords(texts.map(([t], k) => [t, m[k]])); tests.forEach((t, k) => near(`words ${m.join("")} “${t}”`, 1 / (1 + Math.exp(-(T.start + K.wordsIn(t).reduce((n, w) => n + (T.words[w] ?? 0), 0)))), words[i][k], 1e-6)); });
  reach.forEach(([e, k], i) => { count++; const mine = K.reachGroups(river, e, k).g; if (JSON.stringify(mine) !== JSON.stringify(groups[i])) problems.push(`reach ${e} km, ${k}: ${mine.filter((g, j) => g !== groups[i][j]).length} homes differ`); });
  const p = mango.map((r) => [+r.weight, +r.soft, r.state === "ripe"]), f = ([w, s]) => [(w - lab.mean[0]) / lab.scale[0], (s - lab.mean[1]) / lab.scale[1]], fp = p.map(f), five = (all, q) => { const d = all.map((a, i) => [Math.hypot(a[0] - q[0], a[1] - q[1]), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); return { yes: d.slice(0, 5).filter(([, i]) => p[i][2]).length > 2, tie: Math.abs(d[4][0] - d[5][0]) < 1e-9 }; };
  ask.forEach((q, i) => [five(fp, f(q)), five(p, q)].forEach((r, k) => { count++; if (!r.tie && r.yes !== belt[k][i]) problems.push(`belt ${q} ${k ? "without" : "with"} the ruler`); }));
  bends.forEach(([m, s], i) => near(`curve ${m} ${s}`, K.surprise(clinic, m, s), curve[i], 2e-3));
  const C = play("ds-sure").lab; near("best curve", K.surprise(clinic, C.mid, C.steep), C.loss, 1e-4);
  const G = table("goats.csv"), g = G.map((r) => [+r.chest, +r.length, +r.kg]), D = play("ds-lines").lab; near("goat recipe", K.recipe(g, D.a, D.b).off, D.off, 1e-6);
  const H = play("ds-shadow").lab, a = K.fairRuler(g.map((r) => r[0])), b = K.fairRuler(g.map((r) => r[1])), fair = a.map((x, i) => [x, b[i]]); near("shadow", K.shadowKeeps(fair, Math.atan2(H.way[1], H.way[0])), H.best, 1e-6); for (let t = 0; t < 180; t++) if (K.shadowKeeps(fair, (t * Math.PI) / 180) > H.best + 1e-9) problems.push(`shadow: ${t}° beats PCA`);
  const bars = [0, 0.3, 0.5, 0.75, 0.8, 0.9, 0.98].flatMap((b) => [0.1, 0.2, 0.3, 0.5].map((x) => [b, x])), days = work("bread").days.flatMap((d) => [d[5], 0, 120, 250].map((b) => [b, d[4]])), [people, money, shifts] = await run({ do: "money", known: work("loans").known, locked: work("loans").locked, bars, days });
  [work("loans").known, work("loans").locked].forEach((list, i) => bars.forEach(([b, x], k) => { const m = J.loanSum(list, b, x); [m.made, m.yes, m.bad, m.missed].forEach((v, n) => near(`loans ${i} ${b} ${x}`, v, people[i * bars.length + k][n], 1e-6)); }));
  days.forEach(([b, w], i) => near(`bread ${b} ${w}`, J.breadDay(b, w).made, money[i])); shifts.forEach((n, s) => near(`shift from ${s}`, table("crashes.csv").filter((r) => J.inShift(+r.hour, s, 4)).length, n));
  const N = table("notes.csv").map((r) => [+r.thread, +r.shine, r.kind === "real" ? 1 : 0]), R = play("ds-road").lab, at = (x) => (-R.b - R.w[0] * x) / R.w[1]; near("road", K.roadOf(N, [0, at(0)], [16, at(16)]).wide, R.wide, 5e-3);
  for (let i = 0; i <= 32; i++) for (let k = 0; k <= 32; k++) if (K.roadOf(N, [0, 1 + i / 4], [16, 1 + k / 4]).wide > R.wide + 5e-3) problems.push(`road: a line beats SVC (${i}, ${k})`);
  const S = play("ds-boost").lab; for (const r in S.rates) for (const n of [0, 1, 5, 40, 150]) near(`boosting ${r}, ${n} trees`, S.train.reduce((t, [x, y]) => t + Math.abs(y - K.boostAt(S, r, n, x)), 0) / S.train.length, S.rates[r].known[n], 5e-3);
  return { problems: problems.slice(0, 40), count };
}
