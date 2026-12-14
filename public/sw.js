/*
 * Code Hub service worker. Deliberately small:
 *  - Page loads go to the network. If the device is offline, the cached /offline page is shown instead.
 *  - Build files under /_next/static/ never change (their names carry a hash), so they are kept after the first load.
 *  - Nothing else is stored. In particular /api/ and signed-in pages are never cached, so an account's data cannot be
 *    left behind on a shared device or shown to someone else.
 * Change VERSION to throw the old caches away.
 */
const VERSION = "code-hub-v1";
const STATIC = `${VERSION}-static`;
const OFFLINE_URL = "/offline";
const MAX_STATIC_ENTRIES = 200;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC)
      .then((cache) => cache.addAll([OFFLINE_URL, "/icon-192.png"]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("code-hub-") && k !== STATIC).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function staticFile(request) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) {
    await cache.put(request, res.clone());
    const keys = await cache.keys();
    // Old builds leave their files behind: drop the oldest ones past the cap.
    if (keys.length > MAX_STATIC_ENTRIES) await Promise.all(keys.slice(0, keys.length - MAX_STATIC_ENTRIES).map((k) => cache.delete(k)));
  }
  return res;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)));
    return;
  }
  if (url.pathname.startsWith("/_next/static/")) event.respondWith(staticFile(request));
});
