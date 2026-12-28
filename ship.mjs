// Turns the single-file page into the hosted app in dist/: a small page that shows the home screen at once,
// the app beside it, and lesson content in files that load when opened. Everything is compressed ahead of time.
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { brotliCompressSync, constants } from "node:zlib";

const J = (x) => JSON.stringify(x).replace(/</g, "\\u003c");
const hash = (s) => createHash("sha1").update(s).digest("hex").slice(0, 10);
const pick = (o, keys) => Object.fromEntries(Object.entries(o).filter(([k]) => keys.includes(k)));
const omit = (o, keys) => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));
const byId = (list, f) => Object.fromEntries(list.map((x) => [x.id, f(x)]));

// The rules the first screen uses. The whole stylesheet follows, so this only has to be enough, never exact.
function firstCss(css, markup) {
  const seen = new Set(["iso", "course", "hub", "booting", "folded", "col", "on", ...[...markup.matchAll(/(?:class|id)="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/))]);
  const body = css.replace(/\/\*[\s\S]*?\*\//g, ""), rules = (text) => {
    let out = "", i = 0;
    while (i < text.length) {
      const open = text.indexOf("{", i); if (open < 0) break;
      let d = 1, j = open + 1; while (d && j < text.length) { if (text[j] === "{") d++; if (text[j] === "}") d--; j++; }
      const head = text.slice(i, open).trim(), inner = text.slice(open + 1, j - 1); i = j;
      if (/^@media/.test(head)) { const kept = rules(inner); if (kept) out += `${head}{${kept}}`; continue; }
      if (head.startsWith("@")) continue;
      const plain = head.replace(/:not\([^)]*\)/g, "").replace(/:is\(([^)]*)\)/g, (_, a) => { const hit = a.split(",").find((s) => [...s.matchAll(/[.#]([\w-]+)/g)].every((t) => seen.has(t[1]))); return hit ?? ".none"; });
      if (plain.split(",").some((s) => [...s.matchAll(/[.#]([\w-]+)/g)].every((t) => seen.has(t[1])))) out += `${head}{${inner}}`;
    }
    return out;
  };
  return rules(body);
}

export function ship({ here, html, data, rigs, homeHtml, tillRest, libs, cssLibs }) {
  const DIST = join(here, "dist"), files = {}, url = (n) => `${n}?v=${hash(files[n])}`;
  mkdirSync(join(DIST, "icons"), { recursive: true });
  for (const f of readdirSync(DIST)) if (/\.(html|js|json|css|br|webmanifest)$/.test(f)) rmSync(join(DIST, f));
  // content
  const { LESSONS, TASKS, COURSE, TRACES, TRACER, WARM, STAND, PROJECTS, DATA, REPORTS, TWINS, DFILES, DATATRACE, DATA_ALL } = data, isPy = (id) => LESSONS.some((l) => l.id === id && l.course);
  const TASK = ["id", "lesson", "title", "level"], CARD = ["id", "title", "goal", "habit", "section"];
  const pack = (py) => ({ lessons: byId(LESSONS.filter((l) => !!l.course === py), (l) => pick(l, ["code", "notes"])), tasks: byId(TASKS.filter((t) => isPy(t.lesson) === py), (t) => omit(t, TASK)) });
  files["course.json"] = JSON.stringify({ course: byId(COURSE, (c) => omit(c, CARD)), ...pack(true) });
  files["dsa.json"] = JSON.stringify({ ...pack(false), traces: TRACES });
  files["warm.json"] = JSON.stringify({ warm: WARM, stand: STAND });
  files["data.json"] = JSON.stringify({ data: byId(DATA, (d) => omit(d, CARD)), reports: byId(REPORTS, (r) => omit(r, ["id", "title", "line", "cover", "part"])), twins: TWINS, files: DFILES, datatrace: DATATRACE[0] });
  files["words.json"] = JSON.stringify({ words: DATA_ALL });
  files["tracer.json"] = JSON.stringify({ tracer: TRACER });
  for (const id in rigs) files[`rig-${id}.json`] = JSON.stringify(id === "till" ? { ...rigs.till, rest: tillRest } : rigs[id]);
  for (const f of ["task-traces.json", "warm-traces.json"]) files[f] = readFileSync(join(here, f), "utf8");
  const PACKS = Object.fromEntries(Object.keys(files).map((f) => [f, hash(files[f])]));
  // the app
  const css = html.match(/<style>([\s\S]*?)<\/style>/)[1], mark = '\n<script type="module">\n', at = html.indexOf(mark);
  if (at < 0 || html.indexOf(mark, at + 1) > 0) throw new Error("the page should have one module script");
  let app = html.slice(at + mark.length, html.lastIndexOf("</script>")).replaceAll("<\\/script", "</script");
  const light = { PACKS, LESSONS: LESSONS.map((l) => omit(l, ["code", "notes"])), TASKS: TASKS.map((t) => pick(t, TASK)), COURSE: COURSE.map((c) => pick(c, CARD)), TRACES: {}, TRACER: null, DATA_ALL: {}, WARM: [], STAND: {}, PROJECTS, DATA: DATA.map((d) => pick(d, CARD)), REPORTS: REPORTS.map((r) => ({ ...pick(r, ["id", "title", "line", "cover", "part"]), steps: r.steps.map((s) => ({ title: s.title })) })), TWINS: [], DFILES: {}, DATATRACE: [] };
  for (const n in light) { const re = new RegExp(`^const ${n} = .*$`, "m"); if (!re.test(app)) throw new Error(`no ${n} in the page`); app = app.replace(re, () => `const ${n} = ${JSON.stringify(light[n])};`); }
  files["app.js"] = app.replace(/^[ \t]*\/\/.*$\n?/gm, "");
  files["app.css"] = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\n+/g, "\n");
  // the page
  const BOOT = `{
const b=document.body,h=location.hash.slice(1),home=!h||h==="home",t=document.documentElement.dataset.theme;
b.dataset.theme=t||(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");b.classList.add("booting");if(home)b.classList.add("course","hub");
}`;
  const LOAD = `{
const $=(s)=>document.querySelector(s),home=document.body.classList.contains("hub"),add=(tag,o)=>new Promise((ok,no)=>{const e=Object.assign(document.createElement(tag),o);e.onload=ok;e.onerror=no;document.head.append(e)});
if(home){$('#tabs [data-tab="home"]').setAttribute("aria-current","page");
try{const r=JSON.parse(localStorage.getItem("dsa-bench:resume"));if(r){const [a,c]=document.querySelectorAll(".h-words .btn");a.textContent="Continue: "+r.title;a.href="#"+r.id;c.textContent=r.warm?"Today's warm-up":"All the lessons";c.href=r.warm?"#warmup":"#python"}}catch{}
$(".h-order").addEventListener("click",(e)=>{const g=e.target.dataset.g;if(g&&document.body.classList.contains("booting"))window.__order=g});
window.__till=fetch(${J(url("rig-till.json"))}).then((r)=>r.json()).catch(()=>null)}
const libs=[...${J(cssLibs)}.map((href)=>add("link",{rel:"stylesheet",href})),...${J(libs)}.map((src)=>add("script",{src,async:false}))].map((p)=>p.catch(()=>{}));
const go=()=>{add("link",{rel:"modulepreload",href:${J(url("app.js"))}}).catch(()=>{});
return Promise.all([add("link",{rel:"stylesheet",href:${J(url("app.css"))}}),...libs]).then(()=>import(${J("./" + url("app.js"))})).catch((err)=>{console.error(err);const l=$("#loading");l.innerHTML="The app didn't finish loading. Check your connection. <button class='btn'>Try again</button>";l.className="bad";l.lastChild.onclick=()=>location.reload()})};
home?window.__till.then((t)=>{if(t&&!$("#h-till").firstChild)$("#h-till").innerHTML='<g class="col enamel">'+t.back+'</g><g class="col enamel">'+t.rest.replace("\\u0001",t.printerFront).replace("\\u0002",t.front)+'</g>'}).then(go):go();
}`;
  let page = html.slice(0, at).replace(/\n<script src="[^"]*"><\/script>/g, "").replace(/<link rel="stylesheet" href="https:\/\/cdnjs[^>]*>\n/g, "");
  page = page.replace(/<link rel="stylesheet" (href="https:\/\/fonts[^"]*")>/, '<link rel="stylesheet" $1 media="print" onload="this.media=\'all\'">');
  const once = (a, b) => { if (page.split(a).length !== 2) throw new Error(`page: ${a}`); page = page.replace(a, () => b); };
  once('<main id="hub" hidden></main>', `<p id="loading" role="status">Loading the lesson…</p>\n  <main id="hub">${homeHtml}</main>`);
  page = page.replace(/(<body[^>]*>)/, `$1\n<script>${BOOT}</script>`);
  page = page.replace(/<style>[\s\S]*?<\/style>/, () => `<style>${firstCss(css, homeHtml + tillRest + rigs.till.back + page.slice(page.indexOf("<header"), page.indexOf("</header>")))}
body.booting :is(.stage,.side,#nav,#fold,#pick,#ask-tutor),body:not(.hub) #hub,body:not(.booting) #loading,body.hub #loading:not(.bad),#solved:not([open]){display:none!important}#loading{grid-column:1/-1;padding:48px 24px;font-size:18px;text-align:center}</style>`);
  files["index.html"] = page.trimEnd() + `\n<script>${LOAD}</script>\n</body>\n</html>\n`;
  files["manifest.webmanifest"] = readFileSync(join(here, "pwa", "manifest.webmanifest"), "utf8");
  const keep = ["./", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/favicon-64.png", ...Object.keys(files).filter((f) => !/index\.html|webmanifest/.test(f)).map(url)];
  const version = hash(Object.values(files).join());
  files["sw.js"] = readFileSync(join(here, "pwa", "sw.js"), "utf8").replaceAll("__VERSION__", version).replace("__PRECACHE__", JSON.stringify(keep)).replace("__LIBS__", JSON.stringify([...cssLibs, ...libs]));
  const sizes = [];
  for (const f in files) {
    writeFileSync(join(DIST, f), files[f]);
    const br = brotliCompressSync(Buffer.from(files[f]), { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } });
    writeFileSync(join(DIST, `${f}.br`), br); sizes.push(`${f} ${(br.length / 1024).toFixed(0)}`);
  }
  cpSync(join(here, "pwa", "icons"), join(DIST, "icons"), { recursive: true });
  console.log("dist/ ready, version", version, "\n  compressed KB:", sizes.join(", "));
}
