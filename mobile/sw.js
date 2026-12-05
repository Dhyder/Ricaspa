const key = "rica-mobile-offline-v1";
self.addEventListener("install", event => {
  event.waitUntil(caches.open(key).then(cache => cache.add("/offline.html")));
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || event.request.mode !== "navigate") return;
  event.respondWith(fetch(event.request).catch(async () => {
    const cache = await caches.open(key);
    return (await cache.match("/offline.html")) || Response.error();
  }));
});
