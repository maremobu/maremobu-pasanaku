// Service worker mínimo: permite instalar la app y muestra una página sin conexión.
const CACHE = "pasanaku-v3";
const OFFLINE = "/offline.html";
const LOGO = "/brand/simbolo.png";

// Se guarda una copia "limpia" (Cloudflare puede redirigir /offline.html a /offline,
// y una respuesta redirigida no sirve para mostrarla al navegar).
async function store(cache, url, type) {
  const r = await fetch(url, { cache: "reload" });
  if (!r.ok) return;
  await cache.put(url, new Response(await r.blob(), { headers: { "Content-Type": type } }));
}

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all([store(c, OFFLINE, "text/html; charset=utf-8"), store(c, LOGO, "image/png")])));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).catch(() => caches.match(OFFLINE)));
  } else if (new URL(e.request.url).pathname === LOGO) {
    e.respondWith(fetch(e.request).catch(() => caches.match(LOGO)));
  }
});
