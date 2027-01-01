// Changer ce numéro à chaque mise en ligne : c'est lui qui déclenche la mise à jour sur l'iPhone.
const CACHE = "budget3c-v30";
const FILES = ["./", "index.html", "styles.css", "mono.css", "pro.css", "native.css", "simple.css", "core.js", "charts.js", "views.js", "cours.js", "bourse.js", "plus.js", "app.js", "futur.js", "pro.js", "tuto.js", "simple.js", "native.js",
  "fonts/plex-400.woff2", "fonts/plex-500.woff2", "fonts/plex-600.woff2", "manifest.webmanifest",
  "icons/logo-192.png", "icons/logo-512.png", "icons/logo-180.png"];

// « reload » : on prend les fichiers sur le serveur, pas dans le cache du navigateur, pour ne jamais mélanger deux versions.
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("budget3c-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Fichiers de la version installée d'abord (rapide, hors ligne), réseau seulement s'il en manque un.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  if (new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request)));
});
