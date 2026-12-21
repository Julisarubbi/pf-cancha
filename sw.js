// Para que PF Cancha ande sin señal en la cancha.
// La primera vez que se abre con internet guarda todo (pantallas, letras y fotos). Después:
// - las pantallas se piden a internet y, si no hay señal, salen de lo guardado;
// - las fotos y las letras salen de lo guardado, sin esperar a internet.
// Cada versión lee solo lo que guardó ella. Al llegar una versión nueva, se baja solo lo que cambió: cada archivo tiene
// su huella (self.HUELLAS, en sw-archivos.js) y lo que tiene la misma huella que en la versión anterior se copia de lo
// guardado, sin volver a bajarlo (PF, 17/12/2026: antes se bajaban los 12,8 MB en cada versión). Lo mismo con los
// escudos de escudos-pf/, que se guardan la primera vez que se ven: pasan a la versión nueva si no cambiaron, así no
// se pierden al actualizar (y andan sin señal en la cancha). La línea de abajo la cambia scripts/preparar-imagenes.py
// en cada versión, para que el celular note que hay una nueva aunque sw.js no cambie.
// versión: pfc-20261221125330

importScripts('sw-archivos.js');

const CACHE = self.VERSION;
const FIJOS = /\.(webp|png|jpg|woff2|wasm|onnx)$/; // y el motor y los modelos de la automática (11 MB): de lo guardado, sin gastar datos

const HUELLAS = self.HUELLAS ?? {};
const LISTA = 'huellas.json'; // en cada versión guardada, las huellas con las que se guardó
const BASE = new URL('./', self.location).pathname;
// El archivo de una dirección guardada, como lo nombra sw-archivos.js (con tildes en NFC).
const archivoDe = (url) => {
    const ruta = decodeURIComponent(new URL(url).pathname);
    return ruta.startsWith(BASE) ? (ruta.slice(BASE.length) || './').normalize('NFC') : null;
};

// De a varios a la vez, no los 666 juntos.
async function deAVarios(lista, cuantos, hacer) {
    let i = 0;
    const uno = async () => {
        while (i < lista.length) await hacer(lista[i++]);
    };
    await Promise.all(Array.from({ length: cuantos }, uno));
}

async function instalar() {
    const nueva = await caches.open(CACHE);
    // La versión anterior que tenga sus huellas (la más nueva, si hay varias).
    let vieja = null, antes = {};
    for (const nombre of (await caches.keys()).filter((n) => n !== CACHE).sort()) {
        const c = await caches.open(nombre);
        const r = await c.match(LISTA);
        if (r) {
            try {
                antes = await r.json();
                vieja = c;
            } catch {
                /* lista rota: como si no hubiera */
            }
        }
    }
    const igual = (archivo) => vieja && HUELLAS[archivo] && antes[archivo] === HUELLAS[archivo];
    let copiados = 0, bajados = 0;
    // cache: 'reload' pide cada archivo de nuevo a internet, sin usar lo que el navegador ya tenía guardado:
    // si no, una foto o un escudo que cambió con el mismo nombre podía quedar el viejo.
    await deAVarios(self.ARCHIVOS, 8, async (archivo) => {
        if (igual(archivo)) {
            const r = await vieja.match(archivo);
            if (r) {
                await nueva.put(archivo, r);
                copiados++;
                return;
            }
        }
        const r = await fetch(new Request(archivo, { cache: 'reload' }));
        if (!r.ok) throw new Error(`${archivo}: ${r.status}`);
        await nueva.put(archivo, r);
        bajados++;
    });
    // Los escudos de escudos-pf/ que ya estaban guardados pasan si no cambiaron.
    if (vieja) {
        const pedidos = (await vieja.keys()).filter((q) => (archivoDe(q.url) ?? '').startsWith('escudos-pf/'));
        await deAVarios(pedidos, 8, async (q) => {
            if (!igual(archivoDe(q.url))) return;
            const r = await vieja.match(q);
            if (r) await nueva.put(q, r);
        });
    }
    await nueva.put(LISTA, new Response(JSON.stringify(HUELLAS), { headers: { 'Content-Type': 'application/json' } }));
    return { copiados, bajados };
}

self.addEventListener('install', (e) => {
    e.waitUntil(instalar().then(() => self.skipWaiting()));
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
