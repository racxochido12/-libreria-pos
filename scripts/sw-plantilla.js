/* Service worker de Librería POS (generado en cada build por vite.config.ts).
 * - Guarda la aplicación completa en caché para que abra sin internet.
 * - Pantallas: red primero, con la copia guardada si no hay conexión.
 * - Archivos de /assets (nombres con hash): caché primero.
 * - No intercepta las llamadas a Supabase: los datos sin conexión los maneja la app. */
const VERSION = "__VERSION__";
const CACHE = `libreria-pos-${VERSION}`;
const PRECACHE = __PRECACHE__;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("libreria-pos-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(() => caches.match("/index.html", { ignoreSearch: true }))
    );
    return;
  }

  event.respondWith(
    // ignoreVary: los scripts de módulo llevan encabezado Origin y el servidor
    // responde "Vary: Origin"; sin esto la copia guardada no coincide.
    caches.match(req, { ignoreVary: true }).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && url.pathname.startsWith("/assets/")) {
            const copia = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copia));
          }
          return res;
        })
    )
  );
});
