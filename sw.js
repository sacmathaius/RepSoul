const prefix = "repsoul-" + self.registration.scope,
  cacheName = prefix + "-great-lakes-01";
const files = [
  "./",
  "index.html",
  "opening.html",
  "opening.js",
  "players.png",
  "winter.png",
  "style.css",
  "camp.css",
  "camp.webp",
  "qr.js",
  "social.js",
  "camp.js",
  "sound.js",
  "pixel.woff2",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "fire.png",
  "gold.png",
  "forest.webp",
  "port.webp",
  ...[
    "vendor",
    "guides",
    "exercises",
    "config",
    "play",
    "intro",
    "journey",
    "training",
    "account",
    "online",
  ].map((x) => x + ".js"),
];
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open(cacheName).then((c) => c.addAll(files))),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(prefix) && k !== cacheName)
            .map((k) => caches.delete(k)),
        ),
      ),
  ),
);
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (
    e.request.method !== "GET" ||
    !files.some(
      (f) => new URL(f, self.registration.scope).href === u.origin + u.pathname,
    )
  )
    return;
  e.respondWith(
    caches
      .open(cacheName)
      .then(
        async (c) =>
          (await c.match(e.request, { ignoreSearch: true })) ||
          fetch(e.request),
      ),
  );
});
