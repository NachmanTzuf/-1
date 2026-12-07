const SHELL_CACHE = "makolet_tzivon_shell_v28";
const MEDIA_CACHE = "makolet_tzivon_media_v28";

const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./sync-bridge.js",
  "./photo_paths.json",
  "./logo_circle.png",
  "./og_thumb.jpg",
  "./og_share.jpg",
  "./manifest.json",
  "./favicon_64.png",
  "./apple_touch_icon_180.png",
  "./icon_192.png",
  "./icon_512.png",
  "./icon_maskable_512.png",
  "./screenshot_mobile.jpg",
  "./screenshot_wide.jpg",
  "./catalog_e33b.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(async (cache) => {
      await Promise.allSettled(PRECACHE_URLS.map((u) => cache.add(u)));
      await self.skipWaiting();
    })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== SHELL_CACHE && key !== MEDIA_CACHE)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (
    url.pathname.endsWith("/admin.html") ||
    url.pathname.endsWith("/admin-manifest.json") ||
    url.pathname.endsWith("/admin-sw.js")
  ) {
    return;
  }

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put(req, clone));
          }
          return res;
        })
        .catch(() => caches.match(req).then((m) => m || caches.match("./index.html")))
    );
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const netFetch = fetch(req)
          .then((res) => {
            if (res && res.status === 200) {
              caches.open(SHELL_CACHE).then((c) => c.put(req, res.clone()));
            }
            return res;
          })
          .catch(() => cached);
        return cached || netFetch;
      })
    );
  }
});
