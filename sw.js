const prefix = "repsoul-" + self.registration.scope,
  cacheName = prefix + "-great-lakes-06";
const files = [
  "./",
  "index.html",
  "opening.html",
  "opening.js",
  "first-light.mp3",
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
  "icon-32.png",
  "icon-180.png",
  "winter-camp.mp3",
  "Guild-Hall.mp3",
  "Boss-Chainmail.mp3",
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
  e.waitUntil(caches.open(cacheName).then((c) => c.addAll(files.map(f => new Request(f + (["social.js","camp.js","play.js","sound.js","camp.css","Guild-Hall.mp3","Boss-Chainmail.mp3"].includes(f) ? "?v=gl06" : ["opening.js","first-light.mp3"].includes(f) ? "?v=gl05" : "?v=gl04"), {cache:"reload"}))))),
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
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request, {cache:"no-cache"}).catch(async () =>
      (await caches.open(cacheName)).match(e.request, {ignoreSearch:true})
    ));
    return;
  }
  if (u.search && u.search !== "?v=gl04" && u.search !== "?v=gl05" && u.search !== "?v=gl06") return;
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
