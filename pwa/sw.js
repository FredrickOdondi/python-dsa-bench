// Offline support for Python DSA bench. The version and file list are filled in at build time.
const SHELL = "shell-__VERSION__";
const CDN = "cdn-v1";
const PRECACHE = __PRECACHE__;
const LIBS = __LIBS__;
const CDN_HOSTS = ["cdnjs.cloudflare.com", "cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com"];

// Files carry their version in the address, so a new deploy only downloads what changed.
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => Promise.all(PRECACHE.map(async (url) => {
    const old = url.includes("?v=") && (await caches.match(url));
    const res = old || (await fetch(url));
    if (!res.ok) throw new Error(url);
    await c.put(url, res);
  }))).then(() => self.skipWaiting()));
  // The editor's own files, so the very first visit is enough to work offline. Nice to have: a failure here changes nothing.
  event.waitUntil(caches.open(CDN).then((c) => Promise.all(LIBS.map(async (url) => { if (!(await c.match(url))) await c.add(url).catch(() => {}); }))).catch(() => {}));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("shell-") && k !== SHELL).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});
async function page(req) {
  // The newest page if the network answers quickly, else the saved one: a slow line never means a blank screen.
  const saved = await caches.match("./");
  const net = fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(SHELL).then((c) => c.put("./", copy)); } return res; });
  if (!saved) return net;
  net.catch(() => {});
  return Promise.race([net.catch(() => saved), new Promise((ok) => setTimeout(() => ok(saved), 1200))]);
}
async function first(name, req) {
  const c = await caches.open(name), hit = (await c.match(req)) || (await caches.match(req));
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === "opaque") c.put(req, res.clone());
  return res;
}
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url), own = url.origin === location.origin;
  if (own && (url.pathname.startsWith("/api/") || url.pathname === "/healthz")) return; // the tutor is always live
  if (req.mode === "navigate") event.respondWith(page(req));
  else if (own) event.respondWith(first(SHELL, req));
  else if (CDN_HOSTS.includes(url.hostname)) event.respondWith(first(CDN, req)); // versioned libraries, so Python also works offline after the first run
});
