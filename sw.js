/* Service worker: la app funciona sin conexión.
   Al subir una versión nueva a GitHub, cambia VERSION para forzar la actualización. */
const VERSION = '1.9.58';
const CACHE = 'kine-sw-' + VERSION;

const ARCHIVOS = [
  './', './index.html', './manifest.webmanifest',
  './css/app.css', './css/report.css',
  './js/store.js', './js/calc.js', './js/categorias.js', './js/icons.js', './js/bodymap.js',
  './js/report.js', './js/epi.js', './js/totales.js', './js/pdf.js', './js/ui.js', './js/forms.js', './js/manual.js', './js/screens.js', './js/bitacora.js', './js/foco.js', './js/jug-herr.js', './js/excel.js', './js/navegacion.js', './js/kine.js', './js/seguro.js', './js/seguro-informe.js', './js/equipos.js', './js/partidos.js', './js/torneos.js', './js/torneo-carga.js', './js/torneo-informe.js', './js/conmocion.js', './js/scat5-datos.js', './js/scat5.js', './js/firebase-config.js', './js/nube.js', './js/chat.js', './js/importar-asistencia.js', './js/bloques.js', './js/avisos.js', './js/fuentes.js', './js/salud.js', './js/fechas.js', './js/temporadas.js', './js/temporada-ui.js', './js/ficha-clinica.js', './js/foto.js', './js/ficha-nueva.js', './js/revision.js', './js/historial.js', './js/diario.js', './js/bn-core.js', './js/bn-nube.js', './js/bn-admin.js', './js/bn-informes.js', './js/app.js', './js/recordatorios.js',
  './fonts/Inter-Regular.woff', './fonts/Inter-SemiBold.woff', './fonts/Inter-Bold.woff', './fonts/Caladea-Regular.woff', './fonts/InterDisplay-Bold.woff', './fonts/InterDisplay-Regular.woff', './fonts/Poppins-Bold.woff', './fonts/YaHeiLight-Stand.woff', './fonts/YaHeiBold-Stand.woff', './fonts/Poppins-Regular.woff', './fonts/Pagella-Italic.woff', './fonts/Pagella-Bold.woff', './fonts/Pagella-Regular.woff', './fonts/Carlito-Bold.woff', './fonts/Carlito-Regular.woff', './fonts/Lora-Italic.woff', './fonts/Lora-Bold.woff', './fonts/Lora-Regular.woff', './fonts/Caladea-Bold.woff', './fonts/Caladea-Italic.woff',
  './img/borg.png', './bienestar/', './bienestar/index.html', './bienestar/app.js', './bienestar/app.css', './bienestar/manifest.webmanifest', './bienestar/icon-192.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png', './favicon.png',
  './img/insignia-512.png', './img/insignia-kinesiologia.png', './img/escudo-sw-verde.png', './img/escudo-sw-vs.png', './img/escudo-sw-blanco.png', './img/escudo-generico.png', './img/fondo-ficha.jpg',
  './img/iconos/atenciones.png', './img/iconos/termoterapia.png', './img/iconos/crioterapia.png',
  './img/iconos/vendaje.png', './img/iconos/ejercicio.png', './img/iconos/presoterapia.png',
  './img/iconos/masaje.png', './img/iconos/puncion.png', './img/iconos/mok.png',
  './img/rivales/palestino.png', './img/rivales/audax.png', './img/rivales/everton.png',
  './img/rivales/coquimbo.png', './img/rivales/iquique.png', './img/rivales/u-de-chile.png',
  './img/rivales/temuco.png', './img/rivales/cobreloa.png', './img/rivales/ohiggins.png',
  './img/rivales/colo-colo.png', './img/rivales/union-espanola.png', './img/rivales/u-de-concepcion.png',
  './img/rivales/recoleta.png', './img/rivales/u-catolica.png', './img/rivales/huachipato.png',
  './img/rivales/antofagasta.png', './img/rivales/chile.png', './img/rivales/cobresal.png', './img/rivales/colchagua.png', './img/rivales/copiapo.png', './img/rivales/curico-unido.png', './img/rivales/deportes-concepcion.png', './img/rivales/general-velasquez.png', './img/rivales/iberia.png', './img/rivales/independiente-cauquenes.png', './img/rivales/la-serena.png', './img/rivales/limache.png', './img/rivales/magallanes.png', './img/rivales/nublense.png', './img/rivales/puerto-montt.png', './img/rivales/quintero-unido.png', './img/rivales/rangers.png', './img/rivales/real-san-joaquin.png', './img/rivales/rengo.png', './img/rivales/san-luis.png', './img/rivales/san-marcos.png', './img/rivales/santa-cruz.png', './img/rivales/santiago-morning.png', './img/rivales/union-la-calera.png', './img/rivales/union-san-felipe.png', './img/rivales/santiago-wanderers.png',
  './docs/scat5-es.pdf'
];

// Librerías de Firebase (se cargan desde Google): se guardan aparte para que la app abra sin conexión.
const SDK_CACHE = 'kine-sdk';
const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
const SDK_ARCHIVOS = ['firebase-app-compat.js', 'firebase-auth-compat.js', 'firebase-firestore-compat.js'].map((f) => SDK + f);

self.addEventListener('install', (e) => {
  e.waitUntil(Promise.all([
    caches.open(CACHE).then((c) => c.addAll(ARCHIVOS.map((u) => new Request(u, { cache: 'reload' })))), // siempre lo último de GitHub, no una copia vieja del navegador
    caches.open(SDK_CACHE).then((c) => Promise.all(SDK_ARCHIVOS.map((u) => fetch(new Request(u, { mode: 'no-cors' })).then((r) => c.put(u, r)).catch(() => {})))) // v1.9.4: cache.add() rechaza las respuestas «opacas» (no-cors); con fetch + put sí se guardan
  ]));
});

// La versión nueva espera a que la persona toque “Actualizar” en el aviso de la app.
self.addEventListener('message', (e) => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('kine-sw-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Primero lo guardado (rápido y sin conexión); en segundo plano se actualiza.
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method === 'GET' && url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/')) {
    e.respondWith(caches.open(SDK_CACHE).then((c) => c.match(req).then((hit) => hit || fetch(req).then((res) => { c.put(req, res.clone()); return res; }))));
    return;
  }
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      const red = fetch(req).then((res) => {
        if (res && res.ok) { const copia = res.clone(); caches.open(CACHE).then((c) => c.put(req, copia)); }
        return res;
      }).catch(() => hit);
      return hit || red;
    })
  );
});
