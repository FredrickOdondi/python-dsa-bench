// Run Python with its input in a file. Piping it from Node now and then never arrived, and Python waited for ever.
import { execFileSync, spawn } from "node:child_process";
import { closeSync, mkdtempSync, openSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
// Only there to end a Python that hangs. On a busy Mac a healthy one has taken more than a minute.
const LIMIT = 240000;
export function python(args, input) {
  const dir = mkdtempSync(join(tmpdir(), "dsa-bench-")), file = join(dir, "in");
  writeFileSync(file, input);
  const fd = openSync(file, "r");
  try { return execFileSync("python3", args, { stdio: [fd, "pipe", "inherit"], maxBuffer: 512 << 20, timeout: LIMIT }).toString(); }
  finally { closeSync(fd); rmSync(dir, { recursive: true, force: true }); }
}
// The same for a list of independent jobs, shared between a few Pythons at once. Answers come back in order.
export async function pythonJobs(args, jobs, workers = 4) {
  const lots = Array.from({ length: workers }, (_, w) => jobs.map((j, i) => [i, j]).filter(([i]) => i % workers === w)), out = [];
  await Promise.all(lots.filter((l) => l.length).map((lot) => new Promise((ok, no) => {
    const dir = mkdtempSync(join(tmpdir(), "dsa-bench-")), file = join(dir, "in");
    writeFileSync(file, JSON.stringify(lot.map(([, j]) => j)));
    const fd = openSync(file, "r"), child = spawn("python3", args, { stdio: [fd, "pipe", "inherit"], timeout: LIMIT }), got = [];
    child.stdout.on("data", (d) => got.push(d)); child.on("error", no);
    child.on("close", (code) => { closeSync(fd); rmSync(dir, { recursive: true, force: true }); if (code !== 0) return no(new Error(code === null ? `python took longer than ${LIMIT / 1000} seconds and was stopped` : `python stopped with ${code}`)); JSON.parse(Buffer.concat(got).toString()).forEach((r, k) => { out[lot[k][0]] = r; }); ok(); });
  })));
  return out;
}
