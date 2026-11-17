/*
 * Rezlify service worker.
 * Kept deliberately small: pages and data always come fresh from the network
 * (prices and stock change all the time). It only steps in when the phone is offline,
 * showing a friendly "you're offline" page instead of the browser's error.
 */
const CACHE = "rezlify-v1";
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll([OFFLINE_URL, "/icons/icon-192.png"]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  // Only page loads; everything else goes straight to the network as normal.
  if (req.mode !== "navigate" || req.method !== "GET") return;

  event.respondWith(
    fetch(req).catch(async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match(OFFLINE_URL)) || Response.error();
    }),
  );
});
