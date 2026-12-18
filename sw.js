const CACHE_NAME = "vbm-graphics-v4";
const SCOPE_PATH = "/vbm_graphics_app/";

const PRECACHE_URLS = [
  SCOPE_PATH,
  `${SCOPE_PATH}index.html`,
  `${SCOPE_PATH}manifest.json`,
  `${SCOPE_PATH}icon-192.png`,
  `${SCOPE_PATH}icon-512.png`,
  `${SCOPE_PATH}screenshot-mobile.png`
];

const OFFLINE_HTML = `<!doctype html>
<html lang="hi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>VBM GRAPHICS — Offline</title>
  <style>
    body{margin:0;background:#0a0a0a;color:#fff;font-family:system-ui,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px;text-align:center}
    .card{max-width:380px;background:#161616;border:1px solid #2b2b2b;border-radius:16px;padding:24px}
    h1{margin:0 0 8px;font-size:20px;color:#e50914}
    p{margin:0 0 18px;color:#cfcfcf;font-size:14px;line-height:1.5}
    button{background:#e50914;color:#fff;border:0;border-radius:10px;padding:12px 18px;font-weight:600;cursor:pointer}
  </style>
</head>
<body>
  <div class="card">
    <h1>ऑफ़लाइन मोड</h1>
    <p>इंटरनेट कनेक्शन नहीं है। सेव किया हुआ डेटा उपलब्ध होने पर दोबारा कोशिश करें।</p>
    <button onclick="location.reload()">दोबारा लोड करें</button>
  </div>
</body>
</html>`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      for (const url of PRECACHE_URLS) {
        try {
          await cache.add(url);
        } catch (_) {}
      }
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(req);
          if (cached) return cached;
          const indexCached = await caches.match(`${SCOPE_PATH}index.html`);
          if (indexCached) return indexCached;
          return new Response(OFFLINE_HTML, {
            headers: { "Content-Type": "text/html; charset=utf-8" }
          });
        })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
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
