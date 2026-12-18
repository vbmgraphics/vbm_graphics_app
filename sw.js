const CACHE_NAME = "vbm-graphics-v3";
const SCOPE_PATH = "/vbm_graphics_app/";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll([
        SCOPE_PATH,
        `${SCOPE_PATH}index.html`,
        `${SCOPE_PATH}manifest.json`,
        `${SCOPE_PATH}icon-192.png`,
        `${SCOPE_PATH}icon-512.png`
      ])
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((c) => c || caches.match(`${SCOPE_PATH}index.html`)))
  );
});

self.addEventListener("sync", (event) => {
  if (event.tag === "vbm-order-sync") {
    event.waitUntil(Promise.resolve());
  }
});

self.addEventListener("periodicsync", (event) => {
  if (event.tag === "vbm-content-sync") {
    event.waitUntil(Promise.resolve());
  }
});

self.addEventListener("push", (event) => {
  const text = event.data ? event.data.text() : "VBM GRAPHICS update";
  event.waitUntil(
    self.registration.showNotification("VBM GRAPHICS", {
      body: text,
      icon: `${SCOPE_PATH}icon-192.png`,
      badge: `${SCOPE_PATH}icon-192.png`
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow(SCOPE_PATH));
});
