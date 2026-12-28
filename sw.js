// firmar-pdf sin conexión: solo guarda los archivos de la propia página.
// Nunca guarda documentos del usuario ni firmas: eso vive en su navegador.
const CACHE = 'firmar-pdf-v20261228-2';
const ARCHIVOS = [
  './', 'index.html', 'styles.css?v=20261228-2', 'app.js?v=20261228-2',
  'manifest.webmanifest', 'icon.svg',
  'vendor/pdf-lib.min.js', 'vendor/autoscript.js',
  'vendor/pdf.min.mjs', 'vendor/pdf.worker.min.mjs',
];
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((claves) => Promise.all(
    claves.filter((clave) => clave !== CACHE).map((clave) => caches.delete(clave)),
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request).then((guardado) => guardado || fetch(event.request)),
  );
});
