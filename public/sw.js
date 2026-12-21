const fallback = "mart-offline-1";
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open(fallback).then((c) => c.add("/offline.html"))),
);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (
    e.request.mode === "navigate" &&
    e.request.method === "GET" &&
    url.origin === location.origin &&
    !/^\/(admin|api)/.test(url.pathname)
  )
    e.respondWith(fetch(e.request).catch(() => caches.match("/offline.html")));
});
