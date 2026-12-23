// 앱 파일을 기기에 보관해 인터넷이 없어도 열리게 한다. 앱을 고쳐 올릴 때는 VERSION 값을 바꾼다.
const VERSION = "clinic-notes-v6";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // 사진 읽기 요청 등 외부 요청은 건드리지 않는다
  const isPage = e.request.mode === "navigate" || url.pathname.endsWith("/index.html");
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request, isPage ? { cache: "no-cache" } : undefined).then(res => { if (res.ok) cache.put(e.request, res.clone()); return res; });
    if (!isPage) { fresh.catch(() => {}); return hit || fresh; }
    // 앱 화면은 항상 최신 파일을 먼저 받는다. 3초 안에 못 받으면 보관해 둔 파일로 연다.
    if (!hit) return fresh;
    return Promise.race([fresh, new Promise(r => setTimeout(() => r(hit), 3000))]).catch(() => hit);
  }));
});
