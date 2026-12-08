/* ==========================================================================
   MODO SIN CONEXIÓN · LSEC San Agustín
   --------------------------------------------------------------------------
   Guarda la plataforma en el teléfono para que abra al instante y funcione sin internet.
   · No cambia nada de lo que ves ni de cómo funciona: solo decide de dónde se leen los archivos.
   · Solo trabaja en https:// o localhost (con doble clic sobre index.html no se activa, y no pasa nada).
   · Si cambias el CÓDIGO (textos, CSS, JS), sube VERSION (node build.js lo hace solo).
   · Si cambias o reemplazas una IMAGEN, sube también IMG_VERSION (ej. "i1" → "i2").
   Estrategias:
   · Al instalar solo se guarda lo esencial (página, estilos, scripts y el escudo): pocos KB.
   · HTML, CSS y JS → primero la red (versión más nueva); si no responde en ~2,5 s o no hay internet, la guardada.
   · Imágenes, íconos y tipografías → primero lo guardado; lo demás (letras, glosario, portada…) se guarda
     la primera vez que se usa.
   · Subir VERSION NO vuelve a descargar las imágenes: solo subir IMG_VERSION lo hace.
   · Videos de YouTube y otros sitios externos → no se tocan.
   ========================================================================== */
const VERSION = "lsec-v40";
const IMG_VERSION = "i1";
const CACHE_CORE = VERSION + "-core";
const CACHE_RUNTIME = "lsec-img-" + IMG_VERSION;

const PRECACHE = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/lsec.min.css",
  "js/tema.min.js",
  "js/lsec.min.js",
  "assets/images/logos/logo-san-agustin-144.webp",
  "assets/images/logos/icon-192.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_CORE);
    // Uno por uno: si algún archivo fallara, los demás se guardan igual y la instalación no se cae.
    await Promise.all(PRECACHE.map((url) => cache.add(new Request(url, { cache: "reload" })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE_CORE && k !== CACHE_RUNTIME).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

function networkFirst(request, timeoutMs) {
  return new Promise((resolve) => {
    let settled = false;
    const fromCache = async () => (await caches.match(request, { ignoreSearch: true })) ||
      (request.mode === "navigate" ? (await caches.match("index.html")) || (await caches.match("./")) : undefined);
    const timer = setTimeout(async () => {
      const hit = await fromCache();
      if (hit && !settled) { settled = true; resolve(hit); }
    }, timeoutMs);
    fetch(request).then(async (res) => {
      clearTimeout(timer);
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE_CORE).then((c) => c.put(request, copy)).catch(() => {});
      }
      if (!settled) { settled = true; resolve(res); }
    }).catch(async () => {
      clearTimeout(timer);
      const hit = await fromCache();
      if (!settled) { settled = true; resolve(hit || Response.error()); }
    });
  });
}

async function cacheFirst(request) {
  const hit = await caches.match(request);
  if (hit) return hit;
  try {
    const res = await fetch(request);
    if (res && (res.ok || res.type === "opaque")) {
      const copy = res.clone();
      caches.open(CACHE_RUNTIME).then((c) => c.put(request, copy)).catch(() => {});
    }
    return res;
  } catch (e) {
    return Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  if (!sameOrigin && !FONT_HOSTS.includes(url.hostname)) return;   // YouTube, miniaturas externas, etc.
  if (req.headers.has("range")) return;                            // videos/archivos por partes

  if (!sameOrigin) { event.respondWith(cacheFirst(req)); return; }

  if (req.mode === "navigate" || /\.(html|css|js|webmanifest)$/i.test(url.pathname) || url.pathname.endsWith("/")) {
    event.respondWith(networkFirst(req, 2500));
    return;
  }
  event.respondWith(cacheFirst(req));
});
