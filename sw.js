// Para que PF Cancha ande sin señal en la cancha.
// La primera vez que se abre con internet guarda todo (pantallas, letras y fotos). Después:
// - las pantallas se piden a internet y, si no hay señal, salen de lo guardado;
// - las fotos y las letras salen de lo guardado, sin esperar a internet.
// Cada versión lee solo lo que guardó ella: si quedó guardado algo de una versión vieja (por ejemplo, el escudo
// anterior), no se usa. La línea de abajo la cambia scripts/preparar-imagenes.py en cada versión, para que el
// celular note que hay una nueva aunque sw.js no cambie.
// versión: pfc-202612151625

importScripts('sw-archivos.js');

const CACHE = self.VERSION;
const FIJOS = /\.(webp|png|jpg|woff2)$/;

self.addEventListener('install', (e) => {
    // cache: 'reload' pide cada archivo de nuevo a internet, sin usar lo que el navegador ya tenía guardado:
    // si no, una foto o un escudo que cambió con el mismo nombre podía quedar el viejo.
    e.waitUntil(caches.open(CACHE)
        .then((c) => c.addAll(self.ARCHIVOS.map((a) => new Request(a, { cache: 'reload' }))))
        .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys()
            .then((nombres) => Promise.all(nombres.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (e) => {
    const pedido = e.request;
    if (pedido.method !== 'GET' || new URL(pedido.url).origin !== location.origin) return;

    if (FIJOS.test(new URL(pedido.url).pathname)) {
        e.respondWith(
            caches.open(CACHE).then((c) => c.match(pedido)).then((guardado) => guardado || fetch(pedido).then((r) => {
                const copia = r.clone();
                caches.open(CACHE).then((c) => c.put(pedido, copia));
                return r;
            }))
        );
        return;
    }

    e.respondWith(
        fetch(pedido)
            .then((r) => {
                const copia = r.clone();
                caches.open(CACHE).then((c) => c.put(pedido, copia));
                return r;
            })
            .catch(() => caches.open(CACHE).then((c) => c.match(pedido).then((g) => g || c.match('index.html'))))
    );
});
