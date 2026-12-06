const key = "rica-mobile-offline-v3";
const offlinePage = "/offline";
self.addEventListener("install", event => {
  event.waitUntil(caches.open(key).then(cache => cache.add(offlinePage)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(name => name.startsWith("rica-mobile-offline-") && name !== key)
    .map(name => caches.delete(name)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || event.request.mode !== "navigate") return;
  event.respondWith(fetch(event.request).catch(async () => {
    const cache = await caches.open(key);
    return (await cache.match(offlinePage)) || Response.error();
  }));
});
