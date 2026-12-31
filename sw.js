// Para que PF Cancha ande sin señal en la cancha, y con señal floja.
// La primera vez que se abre con internet guarda todo (pantallas, letras y fotos). Después todo sale de lo guardado, sin
// esperar a internet (ver «Todo sale de lo guardado», abajo).
// Cada versión lee solo lo que guardó ella. Al llegar una versión nueva, se baja solo lo que cambió: cada archivo tiene
// su huella (self.HUELLAS, en sw-archivos.js) y lo que tiene la misma huella que en la versión anterior se copia de lo
// guardado, sin volver a bajarlo (PF, 17/12/2026: antes se bajaban los 12,8 MB en cada versión). Lo mismo con los
// escudos de escudos-pf/, que se guardan la primera vez que se ven: pasan a la versión nueva si no cambiaron, así no
// se pierden al actualizar (y andan sin señal en la cancha). La línea de abajo la cambia scripts/preparar-imagenes.py
// en cada versión, para que el celular note que hay una nueva aunque sw.js no cambie.
// versión: pfc-20261231121659

importScripts('sw-archivos.js');

const CACHE = self.VERSION;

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
    // Si esta misma versión ya quedó guardada entera, no hay nada que bajar ni que copiar. Safari a veces instala dos veces la
    // misma versión, una atrás de la otra: la segunda ya no encontraba la versión anterior (la primera la había borrado al
    // activarse) y bajaba todo de nuevo, los 18 MB (lo mostró la revisión de GitHub con WebKit, el 27/12/2026). Las huellas se
    // guardan al final de la instalación: si están y son estas, está todo.
    try {
        const ya = await nueva.match(LISTA);
        if (ya && JSON.stringify(await ya.json()) === JSON.stringify(HUELLAS) && Object.keys(HUELLAS).length) return { copiados: 0, bajados: 0 };
    } catch {
        /* lista rota: se instala como siempre */
    }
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
        // Lo que esta misma versión ya guardó (otra instalación de la misma, que en Safari puede ir a la par, o una que quedó a
        // medias por la señal) no se baja ni se copia de nuevo: se sigue desde donde quedó.
        if (await nueva.match(archivo)) {
            copiados++;
            return;
        }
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

// Todo sale de lo guardado, con cualquier señal (PF, 26/12/2026). Antes las pantallas (el HTML, el CSS y los .js) se le pedían
// primero a internet y recién si no había señal salían de lo guardado: sin señal andaba, pero con señal floja (una cancha llena)
// se quedaba esperando a internet por cada archivo, y abrir podía tardar medio minuto o no abrir. Y si el servidor contestaba un
// error, ese error se guardaba encima de la pantalla buena. Ahora:
//   - lo guardado de esta versión se entrega sin preguntarle a internet. Lo guardado es de una sola versión, entera: la versión
//     nueva llega por sw.js (el navegador lo mira al abrir, y la app al volver a ella o al inicio: js/app.js), se guarda aparte
//     y recién completa reemplaza a la anterior;
//   - lo que no estaba guardado se pide a internet, y se guarda solo si vino bien (un 200 entero): nunca un error;
//   - sw.js y sw-archivos.js no se guardan ni se entregan de lo guardado: son los que dicen qué versión hay publicada;
//   - un pedido de un pedazo de un archivo (Range: un video o un audio que se va leyendo) sigue como antes, primero a internet.
const NUNCA = /(^|\/)sw(-archivos)?\.js$/;
const guardar = (c, pedido, r) => {
    if (r.ok && r.status === 200 && r.type === 'basic') c.put(pedido, r.clone()).catch(() => {});
    return r;
};
// Safari no acepta, para abrir una página, una respuesta guardada que había llegado dando una vuelta (una redirección): se entrega
// la misma, armada de nuevo. (GitHub Pages no da vueltas para la carpeta ni para index.html: es por las dudas.)
const sinVueltas = (r) => (r.redirected ? new Response(r.body, { status: r.status, statusText: r.statusText, headers: r.headers }) : r);
async function responder(pedido) {
    const c = await caches.open(CACHE), entera = pedido.mode === 'navigate';
    const inicio = async () => {
        const g = await c.match('index.html');
        return g && sinVueltas(g);
    };
    if (pedido.headers.has('range')) {
        try {
            return await fetch(pedido);
        } catch (e) {
            const g = await c.match(pedido);
            if (g) return g;
            throw e;
        }
    }
    // Una página entera se busca sin lo que venga después del «?» (un enlace con algo agregado abre igual).
    const guardado = await c.match(pedido, { ignoreSearch: entera });
    if (guardado) return entera ? sinVueltas(guardado) : guardado;
    try {
        const r = await fetch(pedido);
        // Una página que no vino bien (el servidor con un error) no tapa a la app: va la guardada.
        if (entera && !r.ok) return (await inicio()) ?? r;
        return guardar(c, pedido, r);
    } catch (e) {
        const g = entera ? await inicio() : null;
        if (g) return g;
        throw e;
    }
}

self.addEventListener('fetch', (e) => {
    const pedido = e.request, url = new URL(pedido.url);
    if (pedido.method !== 'GET' || url.origin !== location.origin || NUNCA.test(url.pathname)) return;
    e.respondWith(responder(pedido));
});
