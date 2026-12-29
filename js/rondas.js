// Las rondas guardadas: cada hincha queda guardado en el celular con el audio del micrófono, los toques y lo que hace
// falta para dibujar el tablero. Después, en «Rondas guardadas», se marca cuándo dijo cada respuesta y se arma el
// video limpio. Van en IndexedDB (localStorage no alcanza para el audio): la lista por un lado y el audio por otro,
// así la lista abre rápido.
//
// Una ronda: { id, juego, fecha, nombre, seg, fin, items, aciertos: [{ i, toque, momento, movido }], eventos, video, peso }
//   fin, toque y momento en segundos desde la pantalla marca (el segundo 0 del video y de la pista de efectos).
//   eventos: los sonidos de la pista de efectos ({ tipo, t }); los «correcto» se rearman con los momentos marcados.
//   video: true cuando ya se armó el video alguna vez. peso: cuántos bytes ocupa, con su audio (las rondas de antes
//   no lo traen: pesoDeRonda lo calcula una vez y lo guarda).
//   pista: el id de su pista de efectos («Pistas de efectos»), que arrancó en la misma fecha.
// Su audio: { id, frecuencia, desde, muestras (Int16Array) }, con `desde` el segundo de la pista en que empieza.

import { aacDeMp4 } from './audio-mp4.js';
import { aBase64, deBase64 } from './comun.js';

const BASE = 'pf-cancha';
const VERSION = 2; // 2: suma «fotos»
const RONDAS = 'rondas';
const AUDIOS = 'audios';
const FOTOS = 'fotos'; // las fotos que puso PF para un jugador: { clave: '<club>:<jugador>', foto }; las de
// Leyenda, Ídolo, Crack: { clave: 'lic:<id>', foto, nombre, fecha }. `foto` es la imagen (Blob) desde el 17/12/2026; antes,
// un data URL (texto), que se sigue leyendo y se pasa solo a imagen (pasarFotosViejas).
export const FORMATO = 'pf-cancha-ronda';

let abierta = null;
function base() {
    if (!abierta) {
        abierta = new Promise((ok, mal) => {
            if (!window.indexedDB) return mal(new Error('Sin IndexedDB'));
            const pedido = indexedDB.open(BASE, VERSION);
            pedido.onupgradeneeded = () => {
                const db = pedido.result;
                if (!db.objectStoreNames.contains(RONDAS)) db.createObjectStore(RONDAS, { keyPath: 'id' });
                if (!db.objectStoreNames.contains(AUDIOS)) db.createObjectStore(AUDIOS, { keyPath: 'id' });
                if (!db.objectStoreNames.contains(FOTOS)) db.createObjectStore(FOTOS, { keyPath: 'clave' });
            };
            pedido.onsuccess = () => ok(pedido.result);
            pedido.onerror = () => mal(pedido.error);
        });
        abierta.catch(() => (abierta = null));
    }
    return abierta;
}

async function hacer(almacenes, modo, que) {
    const db = await base();
    return new Promise((ok, mal) => {
        const tx = db.transaction(almacenes, modo);
        let resultado;
        const pedido = que(tx);
        if (pedido) pedido.onsuccess = () => (resultado = pedido.result);
        tx.oncomplete = () => ok(resultado);
        tx.onerror = () => mal(tx.error);
        tx.onabort = () => mal(tx.error);
    });
}

// Que el celular no las borre solo cuando le falta lugar (si lo deja).
function pedirQueDuren() {
    try {
        navigator.storage?.persist?.().catch(() => {});
    } catch {
        /* no pasa nada */
    }
}

// El audio se guarda en 16 bits y a unas 24 000 muestras por segundo (sobra para escuchar y para Sincronizar):
// una ronda de un minuto ocupa unos 3 MB.
export function comprimirAudio({ muestras, frecuencia, desde }) {
    const paso = Math.max(1, Math.floor(frecuencia / 24000));
    const n = Math.floor(muestras.length / paso);
    const salida = new Int16Array(n);
    for (let k = 0; k < n; k++) {
        let suma = 0;
        for (let j = 0; j < paso; j++) suma += muestras[k * paso + j];
        const v = Math.max(-1, Math.min(1, suma / paso));
        salida[k] = v < 0 ? v * 0x8000 : v * 0x7fff;
    }
    return { frecuencia: frecuencia / paso, desde, muestras: salida };
}

// El audio de un archivo (un video ya grabado, o solo su audio), en una sola pista: para guardar una ronda marcada
// mirando el video (lo usan «Cargar video» de los juegos y el video de las categorías). Si el navegador no puede leer
// el archivo entero (PF, 21/12/2026: un .mov del iPhone en HDR), se saca la pista de sonido AAC del contenedor y se lee
// esa (js/audio-mp4.js), recortada y corrida como en el video, así queda sincronizada igual.
export async function leerAudioDeArchivo(archivo) {
    const datos = await archivo.arrayBuffer();
    let sacado = null;
    try {
        sacado = aacDeMp4(datos); // antes de leer: decodeAudioData se queda con los bytes aunque falle
    } catch {
        sacado = null;
    }
    let buf, recorte = 0, silencio = 0;
    try {
        buf = await new OfflineAudioContext(1, 1, 24000).decodeAudioData(datos);
    } catch (e) {
        if (!sacado) throw e;
        buf = await new OfflineAudioContext(1, 1, 24000).decodeAudioData(sacado.aac.buffer);
        ({ recorte, silencio } = sacado);
    }
    const saltar = Math.min(buf.length, Math.round(recorte * buf.sampleRate)), antes = Math.round(silencio * buf.sampleRate);
    const n = buf.length - saltar;
    const muestras = new Float32Array(antes + n);
    for (let c = 0; c < buf.numberOfChannels; c++) {
        const canal = buf.getChannelData(c);
        for (let k = 0; k < n; k++) muestras[antes + k] += canal[saltar + k] / buf.numberOfChannels;
    }
    return { frecuencia: buf.sampleRate, muestras };
}

// El audio de nuevo en números de -1 a 1, para escucharlo o meterlo en el video.
export function audioComoNumeros(a) {
    if (!a) return null;
    const muestras = new Float32Array(a.muestras.length);
    for (let k = 0; k < muestras.length; k++) muestras[k] = a.muestras[k] / 0x8000;
    return { frecuencia: a.frecuencia, desde: a.desde, muestras };
}

const pesoDe = (ronda, audio) => (audio?.muestras?.byteLength ?? 0) + JSON.stringify({ ...ronda, peso: 0 }).length;

// El tamaño y la altura con que arranca la gráfica de una ronda nueva: los últimos que se usaron en ESE juego o, si no, los de
// entrada. El 11 ideal, al 94 %: así la cancha entra justo entre los costados de la plantilla (PF, 23/12/2026). Hasta ese día, achicar
// uno de estos les cambiaba el tamaño a las rondas nuevas de los formatos de categorías, que llevan el suyo en
// `pfc:categorias:encuadre` (js/categorias.js). Una ronda ya guardada no cambia: sin `escala`, va al 100 %.
export const DE_ENTRADA = { ideal: 0.94 };
const CLAVE_ENCUADRES = 'pfc:encuadres'; // { <juego>: { escala, posY } }
const leerEncuadres = () => {
    try {
        return JSON.parse(localStorage.getItem(CLAVE_ENCUADRES) || 'null') ?? {};
    } catch {
        return {};
    }
};
export function recordarEncuadreDe(juego, { escala, posY }) {
    try {
        localStorage.setItem(CLAVE_ENCUADRES, JSON.stringify({ ...leerEncuadres(), [juego]: { escala: escala ?? 1, posY: posY ?? 0 } }));
    } catch {
        /* queda solo en la ronda */
    }
}
export function conEncuadre(ronda) {
    if (ronda.escala !== undefined || ronda.posY !== undefined) return ronda;
    const e = leerEncuadres()[ronda.juego] ?? (DE_ENTRADA[ronda.juego] ? { escala: DE_ENTRADA[ronda.juego], posY: 0 } : null);
    return e && Number.isFinite(e.escala) && Number.isFinite(e.posY) ? { ...ronda, escala: e.escala, posY: e.posY } : ronda;
}

export async function guardarRonda(ronda, audio) {
    pedirQueDuren();
    ronda.peso = pesoDe(ronda, audio);
    await hacer([RONDAS, AUDIOS], 'readwrite', (tx) => {
        tx.objectStore(RONDAS).put(ronda);
        if (audio) tx.objectStore(AUDIOS).put({ id: ronda.id, ...audio });
    });
    return ronda;
}

// Todas, la más nueva primero (sin el audio). Las que están en la papelera (con `borrada`) no: esas, rondasEnPapelera.
// Lo último que se tocó justo antes de recargar o cerrar la página: la base no llega a escribirse, así que queda anotado aparte (que
// es al instante) y se pasa a la ronda al volver a abrir (PF, 24/12/2026: «que no se me borre nada de todo lo que ya marqué»).
const PENDIENTE = 'pf-cancha:pendiente';
export function dejarPendiente(id, cambios) {
    try {
        localStorage.setItem(PENDIENTE, JSON.stringify({ id, cambios }));
    } catch {
        /* sin lugar: queda lo que ya estaba guardado */
    }
}
export function sinPendiente() {
    try {
        localStorage.removeItem(PENDIENTE);
    } catch {
        /* nada */
    }
}
let alDia = null; // una vez por cada vez que se abre la página
const ponerPendiente = () => (alDia ??= (async () => {
    let x = null;
    try {
        x = JSON.parse(localStorage.getItem(PENDIENTE) ?? 'null');
    } catch {
        /* nada */
    }
    if (!x?.id || !x.cambios) return;
    const r = await hacer([RONDAS], 'readonly', (tx) => tx.objectStore(RONDAS).get(x.id));
    if (r) await hacer([RONDAS], 'readwrite', (tx) => tx.objectStore(RONDAS).put({ ...r, ...x.cambios }));
    sinPendiente();
})().catch(() => {}));

export async function listaDeRondas() {
    await ponerPendiente();
    const todas = (await hacer([RONDAS], 'readonly', (tx) => tx.objectStore(RONDAS).getAll())) ?? [];
    return todas.filter((r) => !r.borrada).sort((a, b) => b.fecha - a.fecha);
}
export async function rondasEnPapelera() {
    const todas = (await hacer([RONDAS], 'readonly', (tx) => tx.objectStore(RONDAS).getAll())) ?? [];
    return todas.filter((r) => r.borrada).sort((a, b) => b.borrada - a.borrada);
}

export async function leerRonda(id) {
    await ponerPendiente();
    return hacer([RONDAS], 'readonly', (tx) => tx.objectStore(RONDAS).get(id));
}
export const leerAudio = (id) => hacer([AUDIOS], 'readonly', (tx) => tx.objectStore(AUDIOS).get(id));

// Se lee y se guarda en una sola operación: dos cambios seguidos a la misma ronda no se pisan. (Antes eran dos, y el
// segundo cambio podía guardar la ronda como la había leído, sin el primero: el 29/12/2026 apareció en una prueba, con un
// cambio hecho justo cuando la lista le anotaba el peso a la ronda.)
export async function cambiarRonda(id, cambios) {
    await ponerPendiente();
    let nueva = null;
    await hacer([RONDAS], 'readwrite', (tx) => {
        const almacen = tx.objectStore(RONDAS);
        almacen.get(id).onsuccess = (e) => {
            if (!e.target.result) return;
            nueva = { ...e.target.result, ...cambios };
            almacen.put(nueva);
        };
    });
    return nueva;
}

// Lo que ocupa una ronda, en bytes. Si es de antes y no lo tiene, lee su audio una vez y lo deja guardado.
export async function pesoDeRonda(r) {
    if (Number.isFinite(r.peso)) return r.peso;
    const peso = pesoDe(r, await leerAudio(r.id));
    await cambiarRonda(r.id, { peso }).catch(() => {});
    r.peso = peso;
    return peso;
}

export function borrarRonda(id) {
    return hacer([RONDAS, AUDIOS], 'readwrite', (tx) => {
        tx.objectStore(RONDAS).delete(id);
        tx.objectStore(AUDIOS).delete(id);
    });
}

// El nombre que se le pone sola: «Hincha 1», «Hincha 2»… contando las de ese día.
export async function nombreNuevo(fecha) {
    const dia = new Date(fecha).toDateString();
    try {
        const delDia = (await listaDeRondas()).filter((r) => new Date(r.fecha).toDateString() === dia);
        return `Hincha ${delDia.length + 1}`;
    } catch {
        return 'Hincha';
    }
}

// ---------- Las fotos de los jugadores ----------
// Las que PF pone desde una ronda quedan acá, para que la próxima vez el juego ya las tenga.
//
// Se guardan como imagen (Blob) y no como texto (data URL), que ocupa un tercio más: la misma imagen, byte por byte,
// en menos lugar (PF, 17/12/2026). Afuera de este archivo todo sigue igual: se guardan y se leen como data URL.
function imagenDe(foto) {
    if (typeof foto !== 'string' || !foto.startsWith('data:')) return foto;
    const coma = foto.indexOf(',');
    const cabeza = foto.slice(5, coma);
    const tipo = cabeza.split(';')[0] || 'application/octet-stream';
    if (!cabeza.includes(';base64')) return new Blob([decodeURIComponent(foto.slice(coma + 1))], { type: tipo });
    const bin = atob(foto.slice(coma + 1));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: tipo });
}
const textoDe = (foto) =>
    foto instanceof Blob
        ? new Promise((ok, mal) => {
              const lector = new FileReader();
              lector.onload = () => ok(lector.result);
              lector.onerror = () => mal(lector.error);
              lector.readAsDataURL(foto);
          })
        : Promise.resolve(foto);
const comoTexto = async (f) => ({ ...f, foto: await textoDe(f.foto) });

export async function fotosDe(claves) {
    const fotos = new Map();
    try {
        const todas = (await hacer([FOTOS], 'readonly', (tx) => tx.objectStore(FOTOS).getAll())) ?? [];
        const quiero = new Set(claves);
        for (const f of todas) if (quiero.has(f.clave)) fotos.set(f.clave, await textoDe(f.foto));
    } catch {
        /* sin base: sin fotos */
    }
    return fotos;
}
// Avisa que cambió una foto guardada: el deshacer de las ediciones (js/pasos-edicion.js) empieza de nuevo, porque los
// pasos de antes apuntaban a las fotos de antes (las fotos no vuelven al deshacer).
const avisarFoto = () => {
    try {
        globalThis.dispatchEvent?.(new Event('pfc-foto-cambiada'));
    } catch {
        /* sin ventana (una prueba suelta): no hay a quién avisar */
    }
};
export function guardarFoto(clave, foto, extra = {}) {
    avisarFoto();
    let imagen = foto;
    try {
        imagen = imagenDe(foto);
    } catch {
        /* no se pudo pasar a imagen: se guarda como vino */
    }
    return hacer([FOTOS], 'readwrite', (tx) => tx.objectStore(FOTOS).put({ ...extra, clave, foto: imagen }));
}
// Lo que ocupan, en bytes: las que se usan y las que están en la papelera ('papelera:…'). De a una, sin tenerlas todas a la vez.
export async function pesoDeFotos() {
    const peso = { enUso: 0, enPapelera: 0 };
    await hacer([FOTOS], 'readonly', (tx) => {
        const pedido = tx.objectStore(FOTOS).openCursor();
        pedido.onsuccess = () => {
            const c = pedido.result;
            if (!c) return;
            const { clave, foto } = c.value;
            peso[String(clave).startsWith('papelera:') ? 'enPapelera' : 'enUso'] += foto instanceof Blob ? foto.size : foto?.length ?? 0;
            c.continue();
        };
    });
    return peso;
}
// Todas las que empiezan con `prefijo` (por ejemplo 'lic:'), en el orden en que se subieron.
export async function fotosQueEmpiezan(prefijo) {
    try {
        const todas = (await hacer([FOTOS], 'readonly', (tx) => tx.objectStore(FOTOS).getAll())) ?? [];
        const lista = todas.filter((f) => typeof f.clave === 'string' && f.clave.startsWith(prefijo)).sort((a, b) => (a.fecha ?? 0) - (b.fecha ?? 0));
        return await Promise.all(lista.map(comoTexto));
    } catch {
        return [];
    }
}
// Las que quedaron guardadas como texto se pasan a imagen, una sola vez (al abrir la app, sin apuro). Cada una se pasa
// adentro de la misma operación en que se lee, así nunca pisa una que se acaba de cambiar.
const PASADAS = 'pfc:fotos-como-imagen';
export async function pasarFotosViejas() {
    try {
        if (localStorage.getItem(PASADAS)) return 0;
    } catch {
        return 0;
    }
    let pasadas = 0;
    try {
        await hacer([FOTOS], 'readwrite', (tx) => {
            const pedido = tx.objectStore(FOTOS).openCursor();
            pedido.onsuccess = () => {
                const c = pedido.result;
                if (!c) return;
                const v = c.value;
                if (typeof v.foto === 'string' && v.foto.startsWith('data:')) {
                    try {
                        c.update({ ...v, foto: imagenDe(v.foto) });
                        pasadas++;
                    } catch {
                        /* esa queda como texto: se sigue leyendo igual */
                    }
                }
                c.continue();
            };
        });
        localStorage.setItem(PASADAS, '1');
    } catch {
        /* sin lugar o sin base: se prueba la próxima vez */
    }
    return pasadas;
}
export const borrarFoto = (clave) => (avisarFoto(), hacer([FOTOS], 'readwrite', (tx) => tx.objectStore(FOTOS).delete(clave)));
// Una foto como imagen (Blob), sin pasarla a texto: el taller de gráficas guarda las fotos originales, que son grandes, y
// las dibuja directo (js/taller.js). Si no está, null.
export async function fotoComoImagen(clave) {
    const f = await hacer([FOTOS], 'readonly', (tx) => tx.objectStore(FOTOS).get(clave));
    return f?.foto ? imagenDe(f.foto) : null;
}
// Cambia dos fotos de lugar, tal como están, en una sola operación: la de `una` queda en `otra` y al revés. Si una de las
// dos no está, la otra pasa sola. Para pasar a un jugador a otro puesto con su foto (PF, 28/12/2026).
export function cambiarFotos(una, otra) {
    avisarFoto();
    return hacer([FOTOS], 'readwrite', (tx) => {
        const almacen = tx.objectStore(FOTOS);
        almacen.get(una).onsuccess = (e) => {
            const a = e.target.result;
            almacen.get(otra).onsuccess = (e2) => {
                const b = e2.target.result;
                if (a) almacen.put({ ...a, clave: otra });
                else almacen.delete(otra);
                if (b) almacen.put({ ...b, clave: una });
                else almacen.delete(una);
            };
        };
    });
}
// Le cambia la clave a una foto, tal como está (para la papelera: 'lic:…' ⇄ 'papelera:…'), en una sola operación.
// Devuelve si estaba. Si ya hay una con la clave nueva, no la pisa: queda todo como estaba y devuelve false.
export async function moverFoto(desde, hasta) {
    let movida = false;
    await hacer([FOTOS], 'readwrite', (tx) => {
        const almacen = tx.objectStore(FOTOS);
        almacen.get(desde).onsuccess = (e) => {
            const f = e.target.result;
            if (!f) return;
            almacen.count(hasta).onsuccess = (e2) => {
                if (e2.target.result) return;
                almacen.put({ ...f, clave: hasta });
                almacen.delete(desde);
                movida = true;
            };
        };
    });
    return movida;
}

// En qué está: sin marcar, marcada (se movió algún escudo) o con el video hecho.
export function estadoDe(r) {
    if (r.video) return 'video';
    return r.aciertos.some((a) => a.movido) ? 'marcada' : 'sin-marcar';
}

// ---------- El respaldo de todo (js/respaldo.js) ----------
// Lee los tres almacenes enteros, tal cual (las fotos, como imagen o como texto, según estén).
export async function leerTodo() {
    const db = await base();
    return new Promise((ok, mal) => {
        const tx = db.transaction([RONDAS, AUDIOS, FOTOS], 'readonly');
        const sale = {};
        for (const [nombre, almacen] of [['rondas', RONDAS], ['audios', AUDIOS], ['fotos', FOTOS]]) {
            const pedido = tx.objectStore(almacen).getAll();
            pedido.onsuccess = () => (sale[nombre] = pedido.result ?? []);
        }
        tx.oncomplete = () => ok(sale);
        tx.onerror = () => mal(tx.error);
        tx.onabort = () => mal(tx.error);
    });
}
// Reemplaza los tres almacenes por lo del respaldo, todo junto: si algo falla, queda como estaba.
export async function reemplazarTodo({ rondas, audios, fotos }) {
    const db = await base();
    return new Promise((ok, mal) => {
        const tx = db.transaction([RONDAS, AUDIOS, FOTOS], 'readwrite');
        const [r, a, f] = [tx.objectStore(RONDAS), tx.objectStore(AUDIOS), tx.objectStore(FOTOS)];
        r.clear();
        a.clear();
        f.clear();
        for (const x of rondas) r.put(x);
        for (const x of audios) a.put(x);
        for (const x of fotos) f.put({ ...x, foto: imagenDe(x.foto) });
        tx.oncomplete = () => ok();
        tx.onerror = () => mal(tx.error);
        tx.onabort = () => mal(tx.error);
    });
}
export { textoDe as fotoComoTexto };
// Para sumar un respaldo (js/sumar-respaldo.js): qué hay en cada almacén (solo las claves), una foto como está guardada, y
// poner cosas sin vaciar nada (todo lo de un pedido, junto).
export async function clavesDeTodo() {
    const db = await base();
    return new Promise((ok, mal) => {
        const tx = db.transaction([RONDAS, AUDIOS, FOTOS], 'readonly');
        const sale = {};
        for (const [nombre, almacen] of [['rondas', RONDAS], ['audios', AUDIOS], ['fotos', FOTOS]]) {
            const pedido = tx.objectStore(almacen).getAllKeys();
            pedido.onsuccess = () => (sale[nombre] = pedido.result ?? []);
        }
        tx.oncomplete = () => ok(sale);
        tx.onerror = tx.onabort = () => mal(tx.error);
    });
}
export const leerFotoCruda = (clave) => hacer([FOTOS], 'readonly', (tx) => tx.objectStore(FOTOS).get(clave));
export function ponerEnLaBase({ rondas = [], audios = [], fotos = [], sacarFotos = [] }) {
    pedirQueDuren();
    return hacer([RONDAS, AUDIOS, FOTOS], 'readwrite', (tx) => {
        for (const x of rondas) tx.objectStore(RONDAS).put(x);
        for (const x of audios) tx.objectStore(AUDIOS).put(x);
        for (const x of fotos) tx.objectStore(FOTOS).put({ ...x, foto: imagenDe(x.foto) });
        for (const clave of sacarFotos) tx.objectStore(FOTOS).delete(clave);
    });
}

export function archivoDeRonda(ronda, audio, nombre) {
    const datos = {
        formato: FORMATO,
        version: 1,
        ronda,
        audio: audio ? { frecuencia: audio.frecuencia, desde: audio.desde, muestras: aBase64(new Uint8Array(audio.muestras.buffer, audio.muestras.byteOffset, audio.muestras.byteLength)) } : null
    };
    return new File([JSON.stringify(datos)], nombre, { type: 'application/json' });
}

// Lee un archivo guardado con archivoDeRonda. Devuelve { ronda, audio } o tira un error con un texto para mostrar.
export async function leerArchivoDeRonda(archivo) {
    let datos;
    try {
        datos = JSON.parse(await archivo.text());
    } catch {
        throw new Error('Ese archivo no es una ronda de PF Cancha.');
    }
    const r = datos?.ronda;
    // Cada formato guarda lo suyo con su nombre (items, carreras, jugadores, partido, equipos…): si dice de qué juego es, no
    // se mira cuál tiene (antes, una de la formación o de Pan y queso no abría: 22/12/2026) y la pantalla avisa si es de un
    // juego que este equipo no conoce. Las rondas de campeones más viejas no tienen `juego`, pero sí items.
    const lista = r?.juego !== undefined || Array.isArray(r?.items);
    if (datos?.formato !== FORMATO || !r || typeof r.id !== 'string' || (r.juego !== undefined && typeof r.juego !== 'string') || !lista || !Array.isArray(r.aciertos)) {
        throw new Error('Ese archivo no es una ronda de PF Cancha.');
    }
    let audio = null;
    if (datos.audio) {
        const bytes = deBase64(datos.audio.muestras);
        audio = { frecuencia: Number(datos.audio.frecuencia), desde: Number(datos.audio.desde), muestras: new Int16Array(bytes.buffer, 0, Math.floor(bytes.length / 2)) };
    }
    return { ronda: r, audio };
}
