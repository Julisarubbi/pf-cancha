// Los videos ya armados, guardados en este aparato hasta que se bajan (PF, 31/12/2026: «guardar el video terminado adentro
// de la app»: antes, si se salía de la pantalla sin bajarlo, había que armarlo de nuevo).
//   · Van en su propia base (`pf-cancha-armados`), aparte de lo guardado: pesan mucho, así que no van en el respaldo.
//     Dos almacenes: `datos` (qué es cada uno: liviano, para las listas) y `videos` (el archivo).
//   · Uno por ronda: armar de nuevo esa ronda pisa el anterior.
//   · Se van cuando se borran a mano (#/armados), cuando la ronda ya no está (se borró del todo) y, los que ya se bajaron
//     o enviaron, solos a los 7 días.
//   · Si no entra (el aparato sin lugar), no se guarda y se dice: el video recién armado sigue en la pantalla, como siempre.
//   No sale del aparato.

import { leerRonda } from './rondas.js';

const BASE = 'pf-cancha-armados', DATOS = 'datos', VIDEOS = 'videos';
export const DIAS_BAJADO = 7;
const DIA = 86400000;

let abierta = null;
function base() {
    abierta ??= new Promise((ok, mal) => {
        const p = indexedDB.open(BASE, 1);
        p.onupgradeneeded = () => {
            p.result.createObjectStore(DATOS, { keyPath: 'id' });
            p.result.createObjectStore(VIDEOS);
        };
        p.onsuccess = () => ok(p.result);
        p.onerror = () => mal(p.error);
    }).catch((e) => {
        abierta = null;
        throw e;
    });
    return abierta;
}
async function hacer(almacenes, modo, que) {
    const db = await base();
    return new Promise((ok, mal) => {
        const tx = db.transaction(almacenes, modo), pedido = que(tx);
        tx.oncomplete = () => ok(pedido?.result);
        tx.onerror = tx.onabort = () => mal(tx.error);
    });
}
// Las pantallas que muestran lo guardado se enteran y se pintan de nuevo.
const avisar = () => dispatchEvent(new CustomEvent('pfc-armados'));

// Guarda el video armado de una ronda. Devuelve '' si quedó, 'lugar' si no entra en el aparato o 'no' si no se pudo.
//   datos: { texto ('1080 × 1920, 0:24'), titulo (el juego), hincha }
export async function guardarArmado(id, archivo, datos = {}) {
    try {
        const dato = { ...datos, id, nombre: archivo.name, tipo: archivo.type || 'video/mp4', peso: archivo.size, fecha: Date.now(), bajado: 0 };
        await hacer([DATOS, VIDEOS], 'readwrite', (tx) => {
            tx.objectStore(VIDEOS).put(new Blob([archivo], { type: dato.tipo }), id);
            tx.objectStore(DATOS).put(dato);
        });
        avisar();
        return '';
    } catch (e) {
        return e?.name === 'QuotaExceededError' ? 'lugar' : 'no';
    }
}

// Lo que hay, del más nuevo al más viejo: [{ id, nombre, tipo, peso, fecha, bajado, texto, titulo, hincha }], sin los archivos.
export async function listaDeArmados() {
    try {
        return ((await hacer([DATOS], 'readonly', (tx) => tx.objectStore(DATOS).getAll())) ?? []).sort((a, b) => b.fecha - a.fecha);
    } catch {
        return [];
    }
}
// El de una ronda, sin el archivo, o null.
export async function armadoDe(id) {
    try {
        return (await hacer([DATOS], 'readonly', (tx) => tx.objectStore(DATOS).get(id))) ?? null;
    } catch {
        return null;
    }
}
// El archivo de uno, listo para bajar, enviar o mirar; null si ya no está.
export async function archivoDeArmado(id) {
    try {
        let dato = null;
        const video = await hacer([DATOS, VIDEOS], 'readonly', (tx) => {
            tx.objectStore(DATOS).get(id).onsuccess = (e) => (dato = e.target.result);
            return tx.objectStore(VIDEOS).get(id);
        });
        return dato && video ? new File([video], dato.nombre, { type: dato.tipo, lastModified: dato.fecha }) : null;
    } catch {
        return null;
    }
}
export async function borrarArmados(ids) {
    if (!ids.length) return;
    try {
        await hacer([DATOS, VIDEOS], 'readwrite', (tx) => {
            for (const id of ids) tx.objectStore(DATOS).delete(id), tx.objectStore(VIDEOS).delete(id);
        });
    } catch {
        /* sin base: no había nada */
    }
    avisar();
}
// Ya se bajó o se envió: desde ahí corren los 7 días.
export async function marcarBajado(id) {
    try {
        await hacer([DATOS], 'readwrite', (tx) => {
            const a = tx.objectStore(DATOS);
            a.get(id).onsuccess = (e) => e.target.result && a.put({ ...e.target.result, bajado: Date.now() });
        });
        avisar();
    } catch {
        /* no pasa nada: queda como sin bajar */
    }
}
// «hoy 10:41», «ayer 18:20», «29/12 10:41».
export function cuandoFue(fecha, ahora = Date.now()) {
    const d = new Date(fecha), hora = d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
    const dia = (x) => new Date(x).setHours(0, 0, 0, 0), dias = Math.round((dia(ahora) - dia(fecha)) / 86400000);
    return `${dias === 0 ? 'hoy' : dias === 1 ? 'ayer' : d.toLocaleDateString('es-AR', { day: 'numeric', month: 'numeric' })} ${hora}`;
}
// Cuántos días le quedan a uno que ya se bajó.
export const quedan = (x, ahora = Date.now()) => Math.max(1, Math.ceil((x.bajado + DIAS_BAJADO * DIA - ahora) / DIA));

// Saca los que ya no hacen falta: los de rondas que ya no están y los que se bajaron hace más de 7 días. Al abrir la app y
// al abrir la lista.
export async function limpiarArmados(ahora = Date.now()) {
    const sobran = [];
    for (const x of await listaDeArmados()) {
        if (x.bajado && ahora - x.bajado > DIAS_BAJADO * DIA) sobran.push(x.id);
        else if (!(await leerRonda(x.id).catch(() => true))) sobran.push(x.id);
    }
    await borrarArmados(sobran);
    return sobran.length;
}
