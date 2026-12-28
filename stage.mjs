// Runs one independent part of the build's checks in its own thread, so the parts can go side by side.
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { fileURLToPath } from "node:url";
const PARTS = {
  course: async (here) => (await import("./compile-course.mjs")).compileCourse(here),
  projects: async (here, ids) => (await import("./compile-projects.mjs")).compileProjects(here, ids),
};
export const stage = (part, here, arg) => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { part, here, arg } }); w.on("message", ok); w.on("error", no); w.on("exit", (c) => c && no(new Error(`${part} stopped with ${c}`))); });
if (!isMainThread && workerData?.part) parentPort.postMessage(JSON.parse(JSON.stringify(await PARTS[workerData.part](workerData.here, workerData.arg))));
