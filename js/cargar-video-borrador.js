// «Cargar video»: lo que queda guardado de un video a medio marcar.
// Es una parte de js/cargar-video.js, que se partió el 28/12/2026 (PF: «partir las cuatro pantallas grandes que quedaron enteras»). Importa de la base
// (js/cargar-video-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { leerRonda } from './rondas.js';
import { vaciarVideo } from './comun.js';
import { ponerSeguir, fv, pintarEstadoV, ponerVideo, ponerEnMano, redondo, avisarV, DESPUES_DE_RESPUESTA, ANTES_DE_RESPUESTA, AL_FINAL, pantalla } from './cargar-video-base.js';

// ---------- Lo que queda ----------
// Las marcas de un video sin guardar no se pierden al salir (PF, 21/12/2026: «que yo vaya a la edición, modifique el
// orden, vuelva y ya esté el mismo video con las anotaciones que tenía puestas»). Quedan en pfc:cargar-video:borradores,
// por la dirección de la pantalla, con el nombre y el peso del archivo. El video no se guarda (pesa cientos de megas):
// mientras no se recarga la página vuelve solo; si se recargó, se elige de nuevo el mismo y siguen las marcas.
// Las que ya se guardaron quedan igual (PF, 23/12/2026: «si yo elijo el mismo video, me va a aparecer sin los cortes. ¿Cómo
// sería en ese caso?»), con `ronda`: { id, nombre, huella, marcas }. Si se siguen y se vuelve a guardar, se corrige esa misma
// ronda, con sus cortes, su nombre y su tamaño; si en Rondas se le corrigió algo más (su huella ya no es la misma), no se
// pisa: va a una nueva, que se lleva los cortes.
const CLAVE_BORRADORES = 'pfc:cargar-video:borradores';
export const MAX_BORRADORES = 12;
function leerBorradores() {
    try {
        const v = JSON.parse(localStorage.getItem(CLAVE_BORRADORES));
        return Array.isArray(v) ? v.filter((b) => b && typeof b.clave === 'string' && Array.isArray(b.marcas)) : [];
    } catch {
        return [];
    }
}
function escribirBorradores(lista) {
    try {
        // Primero las que no se guardaron: de las otras ya está la ronda.
        const orden = lista.sort((a, b) => Number(guardadaV(a)) - Number(guardadaV(b)) || b.fecha - a.fecha);
        localStorage.setItem(CLAVE_BORRADORES, JSON.stringify(orden.slice(0, MAX_BORRADORES)));
    } catch {
        /* sin lugar: quedan mientras no se cierre la pantalla */
    }
}
export const borradorDeV = (clave) => leerBorradores().find((b) => b.clave === clave && (b.marcas.length || b.presentacion || b.carteles?.length || Object.keys(b.aparece ?? {}).length || Object.keys(b.momentos ?? {}).length || Number.isFinite(b.termina))) ?? null;
export const borrarBorradorV = (clave) => escribirBorradores(leerBorradores().filter((b) => b.clave !== clave));
// Un número corto que cambia si cambia el texto.
const resumenDe = (texto) => {
    let h = 5381;
    for (let i = 0; i < texto.length; i++) h = ((h * 33) ^ texto.charCodeAt(i)) >>> 0;
    return `${texto.length}-${h.toString(36)}`;
};
export const lasMarcas = (b) => resumenDe(JSON.stringify([b.marcas.map(({ nombre, ...m }) => m), b.aparece ?? {}, b.termina ?? null, b.momentos ?? {}, b.carteles ?? [], b.presentacion ?? null]));
// ¿Ya están en una ronda, tal como están?
export const guardadaV = (b) => Boolean(b?.ronda) && b.ronda.marcas === lasMarcas(b);
// Lo de la ronda que se cambia en Rondas o al cortar, y no toca las marcas.
export const DE_LA_RONDA = ['id', 'fecha', 'nombre', 'camara', 'escala', 'posY', 'video', 'cuadros'];
export const huellaDe = (r) => resumenDe(JSON.stringify(Object.entries(r).filter(([k, x]) => !DE_LA_RONDA.includes(k) && k !== 'peso' && x !== undefined).sort(([a], [b]) => (a < b ? -1 : 1))));
// La pantalla donde se marcó esta ronda, si sus marcas siguen ahí; y volver a ella con todo puesto (js/camara-pantalla.js).
export const dondeSeMarco = (id) => leerBorradores().find((b) => b.ronda?.id === id)?.clave ?? null;
export const seguirMarcando = (clave) => (ponerSeguir(clave));
export function guardarBorradorV() {
    if (!fv?.archivo || fv.guardada) return;
    const { clave, archivo, aparece, termina, terminaN, orden, momentos, carteles } = fv;
    const marcas = fv.marcas.map((m) => ({ ...m, nombre: fv.lista[m.k]?.nombre ?? '' }));
    escribirBorradores([...leerBorradores().filter((b) => b.clave !== clave), { clave, archivo: archivo.name, peso: archivo.size, marcas, aparece, termina: termina ?? null, terminaN: terminaN ?? 0, orden: orden ?? 0, momentos: momentos ?? {}, carteles: carteles ?? [], presentacion: fv.presentacion ?? null, ...(fv.ronda ? { ronda: fv.ronda } : {}), t: ahoraV(), fecha: Date.now() }]);
}
// Pone las marcas guardadas. De a uno en orden, van por el lugar (si cambió quién va en ese lugar, el momento y lo que
// contestó siguen siendo esos); con `elegir`, cada marca es de quien se nombró, así que se busca por su nombre.
export function ponerBorradorV(b) {
    const n = fv.lista.length;
    const libre = fv.motor.libre;
    fv.momentos = Object.fromEntries(Object.entries(b.momentos ?? {}).filter(([id, x]) => fv.motor.momentos?.some((y) => y.id === id) && Number.isFinite(x?.t)));
    fv.carteles = fv.motor.cartel && Array.isArray(b.carteles) ? fv.motor.cartel.limpiar(b.carteles) : [];
    // Las marcas de antes de que el juego tuviera su propio panel, si el motor las sabe leer (`libre.deAntes`).
    const suyas = libre?.deAntes ? b.marcas.map((m) => (m.tipo === 'libre' ? m : { ...m, k: 0, tipo: 'libre', d: libre.deAntes(m) })) : b.marcas;
    const bien = suyas.filter((m) => Number.isFinite(m.momento) && (libre ? m.tipo === 'libre' && m.d && libre.sirve(m) : fv.motor.botones.some((x) => x.cat === m.tipo) || fv.motor.medio?.boton(m.tipo)));
    if (libre) fv.marcas = bien.map(({ nombre, ...m }) => m).sort((x, y) => x.momento - y.momento);
    else fv.marcas = bien.map(({ nombre, ...m }) => (fv.motor.elegir ? { ...m, k: fv.lista.findIndex((j) => j.nombre === nombre) } : m)).filter((m, i) => m.k >= 0 && m.k < n && (fv.motor.elegir || m.k === i));
    fv.aparece = Object.fromEntries(Object.entries(b.aparece ?? {}).filter(([k, t]) => Number(k) < n && Number.isFinite(t)));
    Object.assign(fv, { termina: Number.isFinite(b.termina) ? b.termina : null, terminaN: b.terminaN ?? 0, orden: b.orden ?? 0, presentacion: Array.isArray(b.presentacion) ? b.presentacion.filter((x) => typeof x === 'string') : null, volverA: Number(b.t) || 0, ronda: b.ronda ?? null });
    leerCortesV();
}
// Lo que se sacó al cortar el video, para verlo rayado en la línea de tiempo.
async function leerCortesV() {
    const yo = fv, r = yo.ronda ? await leerRonda(yo.ronda.id).catch(() => null) : null;
    if (fv !== yo || !yo.archivo || r?.camara?.peso !== yo.archivo.size) return;
    yo.cortes = (r.camara.tramos ?? []).filter((x) => x.fuera).map(({ desde, hasta }) => ({ desde, hasta }));
    yo.lineaDibujada = '';
    pintarEstadoV();
}
export function salirDelVideo() {
    if (!fv) return;
    if (fv.archivo) {
        guardarBorradorV();
        ponerEnMano({ clave: fv.clave, archivo: fv.archivo, audio: fv.audio, picos: fv.picos, cuadros: fv.cuadros, guardada: Boolean(fv.guardada) });
    }
    cancelAnimationFrame(fv.cuadro);
    clearTimeout(fv.dormido);
    fv.video?.pause();
    fv.video?.cerrar?.();
    // El video se vacía antes de soltar su dirección: si no, el navegador lo sigue pidiendo y anota que no lo encontró.
    if (fv.video instanceof HTMLVideoElement) vaciarVideo(fv.video);
    if (fv.url) URL.revokeObjectURL(fv.url);
    removeEventListener('keydown', pantalla.teclasVideo);
    ponerVideo(null);
}
export const duracionV = () => fv?.video?.duration || (fv?.audio ? fv.audio.muestras.length / fv.audio.frecuencia : 0) || 1;
// Un salto por vez: al arrastrar la línea se pedían cientos seguidos, y con un .mov pesado el reproductor de Chrome se
// caía (PF, 21/12/2026: «de un momento a otro no me lo reproduce más»). Mientras busca uno, queda anotado el último.
export const ahoraV = () => fv?.pendiente ?? fv?.video?.currentTime ?? 0;
// El cuadro donde está el cursor, el mismo que dice el reloj: con ese se dibuja el tablero y se cuentan las marcas. El
// navegador guarda el segundo con seis decimales (3,183333 y no 3,1833333…): con ese número, parado justo sobre una
// marca se veía lo de antes de la respuesta (PF, 22/12/2026).
export const cuadroV = () => redondo(ahoraV());
export function irAV(t) {
    if (!fv?.video) return;
    const a = Math.max(0, Math.min(duracionV(), Math.round(t * 60) / 60));
    if (fv.video.seeking && performance.now() - (fv.salto ?? 0) < 1200) fv.pendiente = a;
    else saltarYaV(a);
}
export function saltarYaV(t) {
    fv.pendiente = null;
    fv.salto = performance.now();
    fv.video.currentTime = t;
}
// Si el reproductor se cae después de haber andado, se arma de nuevo en el mismo momento. Si se cae otra vez enseguida,
// se sigue con el sonido, que ya está leído: las marcas no se tocan.
export function seCayoV() {
    const t = ahoraV(), sonaba = fv.sonaba;
    const ahora = performance.now();
    fv.caidas = [...(fv.caidas ?? []).filter((x) => ahora - x < 20000), ahora];
    fv.pendiente = null;
    fv.volverA = t;
    if (fv.caidas.length > 2 && fv.audio) {
        fv.soloSonido = true; // solo por esta vez: no se guarda
        pantalla.pintarPantallaVideo();
        return avisarV('El navegador no pudo seguir mostrando el video: seguís con el sonido. Para volver a verlo, tocá «Ver el video».');
    }
    if (fv.video instanceof HTMLVideoElement) vaciarVideo(fv.video);
    URL.revokeObjectURL(fv.url);
    fv.url = URL.createObjectURL(fv.archivo);
    pantalla.pintarPantallaVideo();
    if (sonaba) fv.video?.addEventListener('seeked', (e) => e.target.play().catch(() => {}), { once: true });
}
// Cuándo aparece cada carrera (lo marcado, o lo que sale solo) y las respuestas, como en una ronda.
export function tiemposDelVideo() {
    if (fv.motor.libre) {
        const aciertos = fv.marcas.map((m) => ({ d: m.d, toque: m.momento, momento: m.momento, movido: false }));
        return { pasos: [Math.max(0, (aciertos[0]?.momento ?? 0) - ANTES_DE_RESPUESTA)], aciertos };
    }
    const resp = (k) => fv.marcas.find((m) => m.k === k);
    const pasos = [];
    for (let i = 0; i < fv.lista.length; i++) {
        const r = resp(i);
        let p;
        if (Number.isFinite(fv.aparece[i])) p = fv.aparece[i];
        else if (i === 0) p = r ? Math.max(0, r.momento - ANTES_DE_RESPUESTA) : 0;
        else {
            const antes = resp(i - 1)?.momento;
            p = Number.isFinite(antes) ? antes + DESPUES_DE_RESPUESTA : Infinity;
            if (r) p = Math.min(p, r.momento - 0.5);
        }
        pasos.push(Math.max(i ? pasos[i - 1] + 0.1 : 0, p));
    }
    const aciertos = fv.marcas.map((m) => ({ k: m.k, tipo: m.tipo, toque: m.momento, momento: m.momento, movido: false }));
    return { pasos, aciertos };
}
export function rondaDelVideo({ cerrada = false } = {}) {
    const { pasos, aciertos } = tiemposDelVideo();
    const n = cerrada ? aciertos.length : fv.lista.length;
    const ultimo = aciertos.at(-1)?.momento;
    const final = Number.isFinite(fv.termina) ? fv.termina : cerrada || (!fv.motor.libre && aciertos.length === fv.lista.length) ? (ultimo ?? 0) + AL_FINAL : 1e9;
    // `marcados`: los APARECE que se tocaron (los demás pasos son los que pone la pantalla sola).
    const r = fv.motor.ronda({ n, pasos: pasos.slice(0, n), aciertos, final, marcados: { ...fv.aparece }, presentacion: fv.presentacion ?? null, momentos: Object.fromEntries(Object.entries(fv.momentos ?? {}).map(([id, x]) => [id, x.t])), carteles: (fv.carteles ?? []).map(({ desde, hasta }) => ({ desde, hasta })) });
    // Los tiempos, en cuadros del video. Una ronda de antes que se corrige sigue como estaba.
    return fv.motor.cuadros && fv.cuadros && !(fv.ronda && !fv.ronda.cuadros) ? { ...r, cuadros: fv.ronda?.cuadros ?? fv.cuadros } : r;
}
