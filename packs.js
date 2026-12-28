// Lesson content arrives when a page needs it. PACKS maps each file to its version on the hosted app;
// in the single-file copy it is null and everything is already here. Inlined first.
const packs = { have: new Set(), wait: {}, tracer: null };
const fileUrl = (name) => (PACKS ? `${name}?v=${PACKS[name]}` : name);
const getJson = (name) => fetch(fileUrl(name)).then((r) => { if (!r.ok) throw new Error(name); return r.json(); });
function need(name) {
  if (!PACKS || packs.have.has(name)) return Promise.resolve();
  return (packs.wait[name] ||= getJson(`${name}.json`).then((d) => {
    const fill = (list, extra) => { for (const x of list) if (extra && extra[x.id]) Object.assign(x, extra[x.id]); };
    fill(COURSE, d.course); fill(LESSONS, d.lessons); fill(TASKS, d.tasks);
    if (d.traces) Object.assign(TRACES, d.traces);
    if (d.warm) WARM.push(...d.warm);
    if (d.stand) Object.assign(STAND, d.stand);
    if (d.tracer) packs.tracer = d.tracer;
    fill(DATA, d.data); fill(REPORTS, d.reports);
    if (d.twins) { TWINS.push(...d.twins); Object.assign(DFILES, d.files); DATATRACE.push(d.datatrace); }
    if (d.words) Object.assign(DATA_ALL, d.words); // the full pandas, numpy and matplotlib lists
    packs.have.add(name);
  }).catch((err) => { delete packs.wait[name]; throw err; }));
}
const packFor = ({ page, warm, project, lesson, data }) => (data ? "data" : page || project ? null : warm ? "warm" : lesson.course ? "course" : "dsa");
