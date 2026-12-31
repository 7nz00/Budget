const CACHE = "budget3c-v20";
const FILES = ["./", "index.html", "styles.css", "mono.css", "pro.css", "core.js", "charts.js", "views.js", "bourse.js", "plus.js", "app.js", "pro.js", "fonts/plex-300.woff2", "fonts/plex-400.woff2", "fonts/plex-500.woff2", "fonts/plex-600.woff2", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("budget3c-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Cache d'abord (rapide, hors ligne), puis mise à jour en arrière-plan pour le prochain lancement.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE).then((cache) =>
      cache.match(e.request).then((hit) => {
        const net = fetch(e.request.url, { cache: "no-cache", credentials: "same-origin" }).then((res) => {
          if (res && res.ok) cache.put(e.request, res.clone());
          return res;
        }).catch(() => hit);
        return hit || net;
      })
    )
  );
});
