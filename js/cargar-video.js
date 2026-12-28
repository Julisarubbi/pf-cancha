// Cargar un video ya grabado (PF, 18/12/2026: «además de a jugar, cargar video… a medida que voy escuchándolo lo voy
// anotando»; «que se vea como el de Neymar»: la misma estructura que la pantalla del video de la pirámide y los demás,
// js/categorias.js). La pantalla es una sola; cada juego trae su motor (como los formatos de categorías: un formato es
// un formato): qué botones tiene, cómo se llama lo que aparece, cómo se arma su ronda y cómo se dibuja su tablero.
// A la izquierda el video; a la derecha cómo va quedando el tablero y los pasos; abajo, de punta a punta, la línea de
// tiempo como en CapCut: la onda de todo el video (arriba) y la de cerca (abajo), con el cursor en el medio y las
// marcas, que se arrastran. Uno por uno se marca cuándo aparece (APARECE, opcional) y qué contestó (los botones del
// motor). Si no se marca APARECE, sale solo: el primero, 4 s antes de su respuesta; los demás, 1,5 s después de la
// respuesta anterior. Al guardar queda como ronda con el audio del video (tiempos del video, sin reloj) y se abre en
// la pantalla de marcar.
// Teclado: Espacio reproducir o pausar · ← → un cuadro (con Mayús, 1 s) · ↑ ↓ la marca anterior o la siguiente ·
// A aparece · 1, 2… los botones · ⌫ deshacer · ⌘+ ⌘− acercar o alejar · ⌘Z deshacer y ⌘⇧Z rehacer.
//
// El motor: {
//   juego: 'falta',                      el juego de la ronda (y el principio de su id)
//   rotulo: '¿QUÉ EQUIPO FALTA?',        arriba de la pantalla
//   volver: { texto, hash },             adónde vuelve (las marcas quedan guardadas: ver «Lo que queda»)
//   lista: [...],                        uno por uno, en orden (con nombre; cara(j) da su imagen)
//   cara(j),                             la imagen de cada uno («ahora va» y la lista de arranque)
//   caraLista(j),                        otra para la lista de arranque (opcional)
//   queAparece: 'la carrera',            lo que aparece de cada uno (null: sin APARECE; el que sigue sale con la
//                                        respuesta anterior, como en ¿Se va o se queda?)
//   aparece: { boton, marca },           cómo se le dice, si no es «aparece» (en ¿Quién es más grande?, SE ENCIENDE)
//   botones: [{ cat, texto, color, tecla, letra, detalle }],   letra: el color del texto (opcional; de entrada, blanco);
//                                        detalle: un renglón chico abajo (opcional)
//   medio: { texto, tecla, de(cat), boton(cat) }  un botón que le cambia algo a la última marca (el medio punto de
//                                        «Calificá»): de(cat) da su nueva cat (null: a esa no se puede) y boton(cat), cómo
//                                        se ve (opcional).
//   clase                                la clase de la caja de los botones, si van de otra manera (opcional)
//   elegir: { texto(j), detalle(j), color(j) }  en vez de uno por uno en orden: un botón por cada uno, y se toca el que
//                                        nombró el hincha, en cualquier orden y los que sean (Los últimos 7
//                                        campeones, El Top). Las marcas van con el primer botón de `botones`.
//   libre: { html(ctx), tocar(e, ctx), tecla(k, ctx), de(m), sirve(m) }  en vez de los botones, su propio panel, que
//                                        marca lo que quiera, las veces que quiera y en el orden que sea («Arma y
//                                        comprueba»). Cada marca es { momento, d }, con d lo que le dio el panel;
//                                        de(m): { texto, color }; sirve(m): si una guardada todavía va; deAntes(m), si
//                                        antes iba con `botones`: lo que es ahora una marca de aquellas. ctx: { t, marcas,
//                                        marcar(d), sacar(marca), avisar(texto), pintar() }. `lista` es solo la de arranque.
//                                        de(m) recibe también todas las marcas, en orden. `pegada`: lo menos entre dos
//                                        marcas, si no es 0,15 s (en «5, 4, 3, 2, 1» los números se dicen muy seguido)
//   ancha: true                          en la compu, el panel de marcar más ancho que el tablero (los que tienen muchos
//                                        para tocar: la formación), así entra todo sin bajar
//   momentos: [{ id, texto, tecla, linea }]  botones de un solo momento cada uno (cuándo salen los suplentes); la ronda
//                                        los recibe en `momentos`: { id: segundo }. Con `oculto`, sin botón: uno que ya
//                                        no se marca, pero puede haber quedado en lo que se estaba haciendo
//   cartel: { texto: { sale, seVa }, linea: { sale, seVa }, tecla, atajo, que, ...sus cuentas }  algo que se prende y se apaga las
//                                        veces que se quiera (el cartel LED de la formación): un botón que dice lo que
//                                        toca hacer en ese momento del video. En la línea de tiempo, una franja con sus
//                                        dos puntas, que se corren. Las cuentas (tocar, mover, tramos, esta, limpiar,
//                                        fin, color) son las de su motor (CARTELES, en js/formacion-video.js). La
//                                        ronda los recibe en `carteles`: [{ desde, hasta }]
//   textos: { bajada, nota, paso1, teclas, sola(k), marcada(t) },
//   termina: true                        con el botón TERMINÓ (tecla T): cuándo termina la ronda (los que no dijo se
//                                        destapan ahí); si no se marca, 3 s después del último. Lo usan los de `elegir`
//   tablero: { ancho, alto },
//   ronda({ n, pasos, aciertos, final }) la ronda para dibujar (y, cerrada, para guardar)
//   preparar(r), dibujar(c, t, r),       su motor de video
//   guardar(r)                           lo que se suma a la ronda guardada (opcional)
//   presentacion: { pueden: [{ id, nombre, foto }], normal: [ids], entran(r), desde(r), limite(r) }  las duplas de la
//                                        presentación, que se editan acá (opcional). La ronda recibe `presentacion`,
//                                        los ids en orden, de a dos (null: la de siempre)
//   cambiar(k)                           abre la hoja para cambiar al que va ahora (opcional; hoy, «Mano a mano»)
// La ronda guardada lleva `fin`: el que trae la del motor o, si no trae, 4 s después de `final`.
// }

import { htmlVelocidad, ponerVelocidad, cambiarVelocidad } from './velocidad.js';
import { abrirHoja, cerrarHoja } from './ajustes.js';
import { guardarRonda, conEncuadre, leerRonda, comprimirAudio, nombreNuevo, leerAudioDeArchivo } from './rondas.js';
import { ReproductorSonido } from './reproductor-sonido.js';
import { recordarCamara } from './camara.js';
import { campoDeVideo, soltarVideo, htmlMarco, videoRecordado, abrirRecordado } from './elegir-video.js';
import { cuadrosDeRonda, cuadrosDelArchivo } from './cuadros.js';
import { flecha } from './iconos.js';
import { esc, pesoTexto, vaciarVideo, conColorDeClub } from './comun.js';
import { cartelPregunta } from './cartel.js';

let fv = null;
const DESPUES_DE_RESPUESTA = 1.5, ANTES_DE_RESPUESTA = 4, AL_FINAL = 3, MARGEN_AUDIO = 2;
const CUADRO_V = () => 1 / cuadrosDeRonda(fv); // un cuadro del video: 30 o 60 por segundo (js/cuadros.js)
const PEGADA = 0.15; // con `libre`, lo menos entre dos marcas (o lo que diga su `pegada`)
const pegadaV = () => fv?.motor.libre?.pegada ?? PEGADA;
const VENTANAS_V = [2, 4, 8, 16, 32, 64];
const PESADO_V = 1.5e9;
const botonDe = (cat) => fv?.motor.botones.find((b) => b.cat === cat) ?? fv?.motor.medio?.boton(cat) ?? { color: '#888', texto: '' };
const iconoPlayV = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>';
const iconoPausaV = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
export const tc = (t) => {
    const C = cuadrosDeRonda(fv), f = Math.max(0, Math.round(t * C));
    return `${String(Math.floor(f / (60 * C))).padStart(2, '0')}:${String(Math.floor(f / C) % 60).padStart(2, '0')}:${String(f % C).padStart(2, '0')}`;
};
// Sin los minutos mientras no hacen falta: «04:30» es a los 4 segundos y 30 cuadros; al minuto, «01:04:30».
const tcCorto = (t) => tc(t).replace(/^00:/, '');
export const claroV = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};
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
let enMano = null; // el último video abierto: { clave, archivo, audio, picos, guardada? }
let seguir = null; // la pantalla a la que se vuelve desde los cortes, con sus marcas puestas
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
const borradorDeV = (clave) => leerBorradores().find((b) => b.clave === clave && (b.marcas.length || b.presentacion || b.carteles?.length || Object.keys(b.aparece ?? {}).length || Object.keys(b.momentos ?? {}).length || Number.isFinite(b.termina))) ?? null;
const borrarBorradorV = (clave) => escribirBorradores(leerBorradores().filter((b) => b.clave !== clave));
// Un número corto que cambia si cambia el texto.
const resumenDe = (texto) => {
    let h = 5381;
    for (let i = 0; i < texto.length; i++) h = ((h * 33) ^ texto.charCodeAt(i)) >>> 0;
    return `${texto.length}-${h.toString(36)}`;
};
const lasMarcas = (b) => resumenDe(JSON.stringify([b.marcas.map(({ nombre, ...m }) => m), b.aparece ?? {}, b.termina ?? null, b.momentos ?? {}, b.carteles ?? [], b.presentacion ?? null]));
// ¿Ya están en una ronda, tal como están?
const guardadaV = (b) => Boolean(b?.ronda) && b.ronda.marcas === lasMarcas(b);
// Lo de la ronda que se cambia en Rondas o al cortar, y no toca las marcas.
const DE_LA_RONDA = ['id', 'fecha', 'nombre', 'camara', 'escala', 'posY', 'video', 'cuadros'];
const huellaDe = (r) => resumenDe(JSON.stringify(Object.entries(r).filter(([k, x]) => !DE_LA_RONDA.includes(k) && k !== 'peso' && x !== undefined).sort(([a], [b]) => (a < b ? -1 : 1))));
// La pantalla donde se marcó esta ronda, si sus marcas siguen ahí; y volver a ella con todo puesto (js/camara-pantalla.js).
export const dondeSeMarco = (id) => leerBorradores().find((b) => b.ronda?.id === id)?.clave ?? null;
export const seguirMarcando = (clave) => (seguir = clave);
function guardarBorradorV() {
    if (!fv?.archivo || fv.guardada) return;
    const { clave, archivo, aparece, termina, terminaN, orden, momentos, carteles } = fv;
    const marcas = fv.marcas.map((m) => ({ ...m, nombre: fv.lista[m.k]?.nombre ?? '' }));
    escribirBorradores([...leerBorradores().filter((b) => b.clave !== clave), { clave, archivo: archivo.name, peso: archivo.size, marcas, aparece, termina: termina ?? null, terminaN: terminaN ?? 0, orden: orden ?? 0, momentos: momentos ?? {}, carteles: carteles ?? [], presentacion: fv.presentacion ?? null, ...(fv.ronda ? { ronda: fv.ronda } : {}), t: ahoraV(), fecha: Date.now() }]);
}
// Pone las marcas guardadas. De a uno en orden, van por el lugar (si cambió quién va en ese lugar, el momento y lo que
// contestó siguen siendo esos); con `elegir`, cada marca es de quien se nombró, así que se busca por su nombre.
function ponerBorradorV(b) {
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
function salirDelVideo() {
    if (!fv) return;
    if (fv.archivo) {
        guardarBorradorV();
        enMano = { clave: fv.clave, archivo: fv.archivo, audio: fv.audio, picos: fv.picos, cuadros: fv.cuadros, guardada: Boolean(fv.guardada) };
    }
    cancelAnimationFrame(fv.cuadro);
    clearTimeout(fv.dormido);
    fv.video?.pause();
    fv.video?.cerrar?.();
    if (fv.url) URL.revokeObjectURL(fv.url);
    removeEventListener('keydown', teclasVideo);
    fv = null;
}
const duracionV = () => fv?.video?.duration || (fv?.audio ? fv.audio.muestras.length / fv.audio.frecuencia : 0) || 1;
// Un salto por vez: al arrastrar la línea se pedían cientos seguidos, y con un .mov pesado el reproductor de Chrome se
// caía (PF, 21/12/2026: «de un momento a otro no me lo reproduce más»). Mientras busca uno, queda anotado el último.
const ahoraV = () => fv?.pendiente ?? fv?.video?.currentTime ?? 0;
// El cuadro donde está el cursor, el mismo que dice el reloj: con ese se dibuja el tablero y se cuentan las marcas. El
// navegador guarda el segundo con seis decimales (3,183333 y no 3,1833333…): con ese número, parado justo sobre una
// marca se veía lo de antes de la respuesta (PF, 22/12/2026).
const cuadroV = () => redondo(ahoraV());
function irAV(t) {
    if (!fv?.video) return;
    const a = Math.max(0, Math.min(duracionV(), Math.round(t * 60) / 60));
    if (fv.video.seeking && performance.now() - (fv.salto ?? 0) < 1200) fv.pendiente = a;
    else saltarYaV(a);
}
function saltarYaV(t) {
    fv.pendiente = null;
    fv.salto = performance.now();
    fv.video.currentTime = t;
}
// Si el reproductor se cae después de haber andado, se arma de nuevo en el mismo momento. Si se cae otra vez enseguida,
// se sigue con el sonido, que ya está leído: las marcas no se tocan.
function seCayoV() {
    const t = ahoraV(), sonaba = fv.sonaba;
    const ahora = performance.now();
    fv.caidas = [...(fv.caidas ?? []).filter((x) => ahora - x < 20000), ahora];
    fv.pendiente = null;
    fv.volverA = t;
    if (fv.caidas.length > 2 && fv.audio) {
        fv.soloSonido = true; // solo por esta vez: no se guarda
        pintarPantallaVideo();
        return avisarV('El navegador no pudo seguir mostrando el video: seguís con el sonido. Para volver a verlo, tocá «Ver el video».');
    }
    URL.revokeObjectURL(fv.url);
    fv.url = URL.createObjectURL(fv.archivo);
    pintarPantallaVideo();
    if (sonaba) fv.video?.addEventListener('seeked', (e) => e.target.play().catch(() => {}), { once: true });
}
// Cuándo aparece cada carrera (lo marcado, o lo que sale solo) y las respuestas, como en una ronda.
function tiemposDelVideo() {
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
function rondaDelVideo({ cerrada = false } = {}) {
    const { pasos, aciertos } = tiemposDelVideo();
    const n = cerrada ? aciertos.length : fv.lista.length;
    const ultimo = aciertos.at(-1)?.momento;
    const final = Number.isFinite(fv.termina) ? fv.termina : cerrada || (!fv.motor.libre && aciertos.length === fv.lista.length) ? (ultimo ?? 0) + AL_FINAL : 1e9;
    // `marcados`: los APARECE que se tocaron (los demás pasos son los que pone la pantalla sola).
    const r = fv.motor.ronda({ n, pasos: pasos.slice(0, n), aciertos, final, marcados: { ...fv.aparece }, presentacion: fv.presentacion ?? null, momentos: Object.fromEntries(Object.entries(fv.momentos ?? {}).map(([id, x]) => [id, x.t])), carteles: (fv.carteles ?? []).map(({ desde, hasta }) => ({ desde, hasta })) });
    // Los tiempos, en cuadros del video. Una ronda de antes que se corrige sigue como estaba.
    return fv.motor.cuadros && fv.cuadros && !(fv.ronda && !fv.ronda.cuadros) ? { ...r, cuadros: fv.ronda?.cuadros ?? fv.cuadros } : r;
}
// ---------- La presentación (PF, 21/12/2026: «marcar cuándo arranca, y sacar o agregar una dupla acá mismo») ----------
// Los ids en orden, de a dos. Los que ya no pueden pasar (por ejemplo, porque ahora están en el primer duelo) se van.
function duplasV() {
    const P = fv.motor.presentacion;
    const ids = (fv.presentacion ?? P.normal).filter((id, i, a) => P.pueden.some((j) => j.id === id) && a.indexOf(id) === i);
    return Array.from({ length: Math.ceil(ids.length / 2) }, (_, i) => ids.slice(2 * i, 2 * i + 2));
}
const quedanV = () => {
    const estan = new Set(duplasV().flat());
    return fv.motor.presentacion.pueden.filter((j) => !estan.has(j.id));
};
function ponerDuplasV(duplas) {
    fv.presentacion = duplas.flat();
    pintarMarcasV();
    anotarV();
}
function arrancaPresentacionV() {
    if (!fv.video || !fv.motor.presentacion) return;
    const t = redondo(ahoraV());
    if (t > fv.motor.presentacion.limite(rondaDelVideo())) return avisarV('La presentación tiene que arrancar antes de la primera respuesta.');
    fv.aparece[0] = t;
    pintarMarcasV();
}
function elegirDeDuplaV(i, lado) {
    const P = fv.motor.presentacion;
    const duplas = duplasV();
    const actual = duplas[i]?.[lado];
    const estan = new Set(duplas.flat());
    fv.video?.pause();
    abrirHoja(fv.app, {
        armar: () => ({ titulo: `Dupla ${i + 1}: ¿quién va?`, cuerpo: `<p class="hoja-nota">Los que ya pasan en otra dupla cambian de lugar con este.</p><div class="colores-lista"><div class="colores-grilla">${P.pueden.map((j) => `<button type="button" class="colores-uno fv-uno${j.id === actual ? ' activo' : ''}" data-id="${esc(j.id)}">${j.foto ? `<img src="${j.foto}" alt="">` : ''}<span>${esc(j.nombre)}${estan.has(j.id) && j.id !== actual ? '<small>ya pasa</small>' : ''}</span></button>`).join('')}</div></div>` }),
        tocar: (e) => {
            const id = e.target.closest('[data-id]')?.dataset.id;
            if (!id || !fv) return;
            cerrarHoja();
            if (id === actual) return;
            const nuevas = duplas.map((d) => d.map((x) => (x === id && actual ? actual : x)));
            if (!actual) nuevas.forEach((d, k) => (nuevas[k] = d.filter((x) => x !== id)));
            nuevas[i][lado] = id;
            ponerDuplasV(nuevas.map((d) => d.filter(Boolean)).filter((d) => d.length));
        }
    });
}
function pintarPresentacionV() {
    const caja = document.getElementById('fv-pres');
    if (!caja || !fv.motor.presentacion) return;
    const P = fv.motor.presentacion;
    const r = rondaDelVideo();
    const duplas = duplasV(), quien = new Map(P.pueden.map((j) => [j.id, j]));
    const marcada = Number.isFinite(fv.aparece[0]);
    const entran = Math.ceil(P.entran(r) / 2);
    const cara = (id, i, lado) => {
        const j = quien.get(id);
        return `<button type="button" class="fv-cara" data-dupla="${i}:${lado}" title="Cambiar">${j?.foto ? `<img src="${j.foto}" alt="">` : '<i>+</i>'}<span>${esc(j?.nombre ?? 'Elegir')}</span></button>`;
    };
    caja.innerHTML = `
<div class="fv-pres-cuando"><span>${duplas.length ? (marcada ? `Arranca en <b>${tc(fv.aparece[0])}</b>` : fv.marcas.length ? `Arranca sola, en <b>${tc(P.desde(r))}</b>` : 'Arranca sola, justo antes de la primera respuesta') : 'Sin presentación: los del primer duelo entran solos'}</span>
  <button type="button" class="ronda-chico" data-pres="aca"${fv.video ? '' : ' disabled'}>${duplas.length ? 'Que arranque acá' : 'Que entren acá'} <kbd>P</kbd></button>${marcada ? '<button type="button" class="ronda-chico" data-pres="sola">Que arranque sola</button>' : ''}${marcada || fv.marcas.length ? '<button type="button" class="ronda-chico" data-pres="ver">Verla</button>' : ''}</div>
${duplas.length ? `<ol class="fv-duplas">${duplas.map((d, i) => `<li${i >= entran ? ' class="afuera"' : ''}><b>${i + 1}</b>${cara(d[0], i, 0)}${cara(d[1], i, 1)}<span class="fv-dupla-botones"><button type="button" class="chip" data-dupla-sube="${i}" aria-label="Que pase antes"${i ? '' : ' disabled'}>↑</button><button type="button" class="chip" data-dupla-saca="${i}" aria-label="Sacar la dupla ${i + 1}">×</button></span></li>`).join('')}</ol>` : ''}
${entran < duplas.length ? `<p class="ronda-nota">Antes de la primera respuesta ${entran ? `entran ${entran} de las ${duplas.length}` : 'no entra ninguna'}: hacé que arranque antes o sacá duplas.</p>` : ''}
<div class="fv-pres-pie"><button type="button" class="ronda-chico" data-pres="mas"${quedanV().length ? '' : ' disabled'}>+ Dupla</button>${duplas.length ? '<button type="button" class="ronda-texto" data-pres="nada">Sin presentación</button>' : ''}</div>`;
}
function tocarPresentacionV(e) {
    const d = e.target.closest('[data-dupla], [data-dupla-sube], [data-dupla-saca], [data-pres]')?.dataset;
    if (!d) return false;
    const duplas = duplasV();
    if (d.dupla) elegirDeDuplaV(...d.dupla.split(':').map(Number));
    else if (d.duplaSaca) ponerDuplasV(duplas.filter((_, i) => i !== Number(d.duplaSaca)));
    else if (d.duplaSube) {
        const i = Number(d.duplaSube);
        // Una dupla de a uno solo puede ir última: se completa con la que baja.
        [duplas[i - 1], duplas[i]] = [duplas[i], duplas[i - 1]];
        ponerDuplasV(duplas);
    } else if (d.pres === 'mas') {
        const [a, b] = quedanV();
        const ultima = duplas.at(-1);
        if (ultima?.length === 1) ultima.push(a.id);
        else duplas.push([a, b].filter(Boolean).map((j) => j.id));
        ponerDuplasV(duplas);
    } else if (d.pres === 'nada') ponerDuplasV([]);
    else if (d.pres === 'aca') {
        arrancaPresentacionV();
        anotarV();
    } else if (d.pres === 'sola') {
        delete fv.aparece[0];
        pintarMarcasV();
        anotarV();
    } else if (d.pres === 'ver') {
        irAV(fv.motor.presentacion.desde(rondaDelVideo()) - 0.5);
        fv.video?.play().catch(() => {});
    }
    return true;
}
// ---------- Las marcas ----------
const redondo = (x) => Math.round(x * 60) / 60;
const mayuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function marcarV(tipo) {
    const k = fv.marcas.length;
    if (!fv.video || k >= fv.lista.length) return;
    const t = redondo(ahoraV());
    const antes = fv.marcas[k - 1]?.momento ?? -Infinity;
    const minimo = Math.max(antes + 0.3, Number.isFinite(fv.aparece[k]) ? fv.aparece[k] + 0.3 : -Infinity);
    if (t < minimo) return avisarV(`La respuesta tiene que ir después de que ${fv.motor.aparece?.marca ?? 'aparece'} ${fv.motor.queAparece} y de la respuesta anterior.`);
    fv.marcas.push({ k, tipo, momento: t });
    tocoV(`[data-cat="${tipo}"]`);
    pintarMarcasV();
}
// Con `medio`: se lo pone a la última marca, o se lo saca.
function medioV() {
    const ultima = fv.marcas.at(-1), nueva = ultima ? fv.motor.medio?.de(ultima.tipo) : null;
    if (nueva === null || nueva === undefined) return;
    ultima.tipo = nueva;
    tocoV('#fv-medio');
    pintarMarcasV();
}
// Con `elegir`: el hincha nombró al k (en cualquier orden). Va después de la marca anterior, como las demás.
function elegirV(k) {
    if (!fv.video || !fv.lista[k]) return;
    if (fv.marcas.some((m) => m.k === k)) return avisarV(`${fv.lista[k].nombre} ya está marcado: si quedó mal, deshacé o corré su marca.`);
    const t = redondo(ahoraV());
    // Va a su lugar en el tiempo, aunque se marque después de otra más adelante (PF, 18/12/2026: «si se te pasa uno»).
    const i = fv.marcas.findIndex((m) => m.momento > t);
    const antes = fv.marcas[(i < 0 ? fv.marcas.length : i) - 1]?.momento ?? -Infinity;
    const despues = i < 0 ? Infinity : fv.marcas[i].momento;
    if (t < antes + 0.3 || t > despues - 0.3) return avisarV('Está pegada a otra marca: corré el video un poco.');
    if (Number.isFinite(fv.termina) && t > fv.termina - 0.1) return avisarV('Va antes de TERMINÓ: corré o deshacé TERMINÓ.');
    fv.orden = (fv.orden ?? 0) + 1;
    fv.marcas.splice(i < 0 ? fv.marcas.length : i, 0, { k, tipo: fv.motor.botones[0].cat, momento: t, n: fv.orden });
    tocoV(`[data-elige="${k}"]`);
    pintarMarcasV();
}
// Con `libre`: una marca del panel del motor, en el cursor. Va a su lugar en el tiempo, como las de `elegir`.
function marcarLibreV(d) {
    if (!fv.video) return false;
    const t = redondo(ahoraV());
    const i = fv.marcas.findIndex((m) => m.momento > t);
    const antes = fv.marcas[(i < 0 ? fv.marcas.length : i) - 1]?.momento ?? -Infinity, despues = i < 0 ? Infinity : fv.marcas[i].momento;
    if (t < antes + pegadaV() || t > despues - pegadaV()) return avisarV('Está pegada a otra marca: corré el video un poco.'), false;
    if (Number.isFinite(fv.termina) && t > fv.termina - 0.1) return avisarV('Va antes de TERMINÓ: corré o deshacé TERMINÓ.'), false;
    fv.orden = (fv.orden ?? 0) + 1;
    fv.marcas.splice(i < 0 ? fv.marcas.length : i, 0, { k: 0, tipo: 'libre', d, momento: t, n: fv.orden });
    pintarMarcasV();
    return true;
}
const ctxLibreV = () => ({ t: cuadroV(), marcas: fv.marcas, marcar: marcarLibreV, sacar: (m) => (fv.marcas = fv.marcas.filter((x) => x !== m)), avisar: avisarV, pintar: () => pintarLibreV() });
function pintarLibreV() {
    const caja = document.getElementById('fv-libre');
    if (!caja || !fv) return;
    fv.libreVa = fv.marcas.filter((m) => m.momento <= cuadroV()).length;
    caja.innerHTML = fv.motor.libre.html(ctxLibreV());
}
// Con `momentos`: ese momento, en el cursor (si ya estaba, se corre ahí).
function momentoV(id) {
    if (!fv.video || !fv.motor.momentos?.some((x) => x.id === id)) return;
    fv.orden = (fv.orden ?? 0) + 1;
    fv.momentos = { ...(fv.momentos ?? {}), [id]: { t: redondo(ahoraV()), n: fv.orden } };
    tocoV(`[data-momento="${id}"]`);
    pintarMarcasV();
}
// Con `cartel`: sale o se va en el cursor, según cómo esté en ese momento.
function cartelV() {
    const C = fv.motor.cartel;
    if (!fv.video || !C) return;
    fv.orden = (fv.orden ?? 0) + 1;
    fv.carteles = C.tocar(fv.carteles, redondo(ahoraV()), fv.orden);
    tocoV('#fv-cartel');
    pintarMarcasV();
}
// El botón dice lo que va a pasar si se lo toca en este momento del video.
function pintarCartelV() {
    const C = fv.motor.cartel, b = document.getElementById('fv-cartel');
    if (!C || !b) return;
    const puesto = Boolean(C.esta(fv.carteles, cuadroV()));
    fv.cartelVa = puesto;
    b.disabled = !fv.video;
    b.classList.toggle('prendido', puesto);
    b.querySelector('span').textContent = puesto ? C.texto.seVa : C.texto.sale;
}
// TERMINÓ (con `termina`): cuándo termina la ronda. Después de la última marca.
function terminaV() {
    if (!fv.video || !fv.motor.termina) return;
    const t = redondo(ahoraV());
    const ultimo = fv.marcas.reduce((x, m) => Math.max(x, m.momento), -Infinity);
    if (t < ultimo + 0.1) return avisarV('TERMINÓ va después de la última marca.');
    fv.orden = (fv.orden ?? 0) + 1;
    fv.termina = t;
    fv.terminaN = fv.orden;
    tocoV('#fv-termina');
    pintarMarcasV();
}
function apareceV() {
    const k = fv.marcas.length;
    if (!fv.video || k >= fv.lista.length || !fv.motor.queAparece) return;
    const t = redondo(ahoraV());
    const antes = fv.marcas[k - 1]?.momento ?? -Infinity;
    if (t < antes + 0.1) return avisarV(`${mayuscula(fv.motor.queAparece)} tiene que ${fv.motor.aparece ? 'encenderse' : 'aparecer'} después de la respuesta anterior.`);
    fv.aparece[k] = t;
    tocoV('#fv-aparece');
    pintarMarcasV();
}
function deshacerV() {
    const k = fv.marcas.length;
    if (fv.motor.elegir || fv.motor.libre) {
        // Lo último que se tocó (las marcas van ordenadas por tiempo, no por cuándo se tocaron): cada cosa, con su turno y
        // cómo se saca.
        const cosas = fv.marcas.map((m, i) => ({ n: m.n ?? 0, sacar: () => fv.marcas.splice(i, 1) }));
        for (const [id, x] of Object.entries(fv.momentos ?? {})) cosas.push({ n: x.n ?? 0, sacar: () => (fv.momentos = Object.fromEntries(Object.entries(fv.momentos).filter(([otro]) => otro !== id))) });
        // El cartel: primero se va lo de cuándo se va (queda puesto) y después, el cartel.
        (fv.carteles ?? []).forEach((x, i) => {
            const cierra = Number.isFinite(x.hasta);
            cosas.push({ n: (cierra ? x.m : x.n) ?? 0, sacar: () => (fv.carteles = fv.carteles.flatMap((y, j) => (j !== i ? [y] : cierra ? [{ desde: y.desde, hasta: null, n: y.n }] : []))) });
        });
        if (Number.isFinite(fv.termina)) cosas.push({ n: fv.terminaN ?? 0, sacar: () => (fv.termina = null) });
        if (!cosas.length) return;
        cosas.reduce((a, b) => (b.n >= a.n ? b : a)).sacar();
        return pintarMarcasV();
    }
    if (Number.isFinite(fv.aparece[k])) delete fv.aparece[k];
    else if (k) fv.marcas.pop();
    else return;
    pintarMarcasV();
}
function tocoV(sel) {
    const b = document.querySelector(sel);
    if (!b) return;
    b.classList.remove('toco');
    void b.offsetWidth;
    b.classList.add('toco');
}
// Las marcas que se ven en la línea: cada respuesta (con su color) y, si se marcó, cuándo aparece cada carrera.
function marcasDeLineaV() {
    const lista = fv.marcas.map((m, i) => (fv.motor.libre ? { que: i, t: m.momento, ...fv.motor.libre.de(m, fv.marcas) } : { que: i, t: m.momento, color: botonDe(m.tipo).color, texto: `${fv.lista[m.k]?.nombre ?? ''} · ${botonDe(m.tipo).texto}` }));
    for (const x of fv.motor.momentos ?? []) if (Number.isFinite(fv.momentos?.[x.id]?.t)) lista.push({ que: `m${x.id}`, t: fv.momentos[x.id].t, color: '#FFFFFF', texto: x.linea ?? x.texto.toLowerCase(), sola: true, abajo: true });
    for (const [k, t] of Object.entries(fv.aparece)) if (Number.isFinite(t)) lista.push({ que: `a${k}`, t, color: '#FFFFFF', texto: k === '0' && fv.motor.presentacion && duplasV().length ? 'arranca la presentación' : `${fv.motor.aparece?.marca ?? 'aparece'} ${fv.lista[k]?.nombre ?? ''}`, sola: true, abajo: true });
    if (Number.isFinite(fv.termina)) lista.push({ que: 'fin', t: fv.termina, color: '#FFFFFF', texto: 'termina', sola: true, abajo: true });
    // Las dos puntas de cada cartel, con sus nombres un renglón más arriba: así no tapan a los otros.
    (fv.carteles ?? []).forEach((x, i) => {
        const C = fv.motor.cartel;
        lista.push({ que: `c${i}:desde`, t: x.desde, color: C.color, texto: C.linea.sale, sola: true, abajo: true, piso: 1 });
        if (Number.isFinite(x.hasta)) lista.push({ que: `c${i}:hasta`, t: x.hasta, color: C.color, texto: C.linea.seVa, sola: true, abajo: true, piso: 1 });
    });
    return lista;
}
// Corre una marca sin pasarse: una respuesta, después de que aparece su carrera y de la anterior, y antes de la
// siguiente; cuándo aparece, después de la respuesta anterior y antes de la suya.
function moverMarcaV(que, t) {
    if (que === 'fin') {
        const ultimo = fv.marcas.reduce((x, m) => Math.max(x, m.momento), 0);
        fv.termina = redondo(Math.max(ultimo + 0.1, Math.min(duracionV(), t)));
    } else if (String(que).startsWith('m')) {
        const id = String(que).slice(1);
        fv.momentos = { ...fv.momentos, [id]: { ...fv.momentos[id], t: redondo(Math.max(0, Math.min(duracionV(), t))) } };
    } else if (String(que).startsWith('c')) {
        const [i, cual] = String(que).slice(1).split(':');
        fv.carteles = fv.motor.cartel.mover(fv.carteles, Number(i), cual, t, duracionV());
    } else if (String(que).startsWith('a')) {
        const k = Number(String(que).slice(1));
        const min = (fv.marcas[k - 1]?.momento ?? -Infinity) + 0.1;
        const max = (fv.marcas[k]?.momento ?? Infinity) - 0.3;
        fv.aparece[k] = redondo(Math.max(0, min, Math.min(max, duracionV(), t)));
    } else {
        const i = Number(que), m = fv.marcas[i];
        const libre = fv.motor.libre ? pegadaV() : 0.3;
        const min = Math.max((fv.marcas[i - 1]?.momento ?? -Infinity) + libre, Number.isFinite(fv.aparece[m.k]) ? fv.aparece[m.k] + 0.3 : -Infinity, 0);
        const sig = fv.marcas[i + 1];
        const max = Math.min(sig ? sig.momento - libre : Infinity, Number.isFinite(fv.aparece[m.k + 1]) ? fv.aparece[m.k + 1] - 0.1 : Infinity, Number.isFinite(fv.termina) ? fv.termina - 0.1 : Infinity, duracionV());
        m.momento = redondo(Math.max(min, Math.min(max, t)));
    }
}
// ⌘Z y ⌘⇧Z: cada cambio queda anotado (hasta 200).
const fotoV = () => JSON.stringify({ marcas: fv.marcas, aparece: fv.aparece, termina: fv.termina ?? null, terminaN: fv.terminaN ?? 0, momentos: fv.momentos ?? {}, carteles: fv.carteles ?? [], presentacion: fv.presentacion ?? null });
function anotarV() {
    if (!fv) return;
    const f = fotoV();
    if (!fv.historia) {
        fv.historia = [f];
        fv.paso = 0;
        return;
    }
    if (fv.historia[fv.paso] === f) return;
    fv.historia = fv.historia.slice(0, fv.paso + 1);
    fv.historia.push(f);
    if (fv.historia.length > 200) fv.historia.shift();
    fv.paso = fv.historia.length - 1;
    guardarBorradorV();
}
function volverAV(paso) {
    if (!fv?.historia || paso < 0 || paso >= fv.historia.length) return;
    fv.paso = paso;
    const e = JSON.parse(fv.historia[paso]);
    fv.marcas = e.marcas;
    fv.aparece = e.aparece;
    fv.termina = e.termina;
    fv.terminaN = e.terminaN;
    fv.momentos = e.momentos ?? {};
    fv.carteles = e.carteles ?? [];
    fv.presentacion = e.presentacion ?? null;
    guardarBorradorV();
    pintarMarcasV();
}
function aLaMarcaV(sentido) {
    const t = ahoraV();
    const ts = [...new Set(marcasDeLineaV().map((mk) => redondo(mk.t)))].sort((a, b) => a - b);
    const destino = sentido < 0 ? ts.filter((x) => x < t - 0.5 / 60).pop() : ts.find((x) => x > t + 0.5 / 60);
    if (destino !== undefined) {
        fv.video?.pause();
        irAV(destino);
    }
}
function avisarV(texto) {
    fv.aviso = texto;
    pintarEstadoV();
    clearTimeout(fv.relojAviso);
    fv.relojAviso = setTimeout(() => {
        if (!fv) return;
        fv.aviso = '';
        pintarEstadoV();
    }, 3500);
}
function teclasVideo(e) {
    if (!fv?.video || e.target.closest?.('input, textarea, select') || document.querySelector('.hoja-fondo')) return;
    if ((e.metaKey || e.ctrlKey) && !e.altKey) {
        if (e.key.toLowerCase() === 'z') {
            e.preventDefault();
            anotarV();
            return volverAV(fv.paso + (e.shiftKey ? 1 : -1));
        }
        if (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '_') {
            e.preventDefault();
            return acercarV(e.key === '-' || e.key === '_' ? 1 : -1);
        }
        return;
    }
    if (e.altKey) return;
    const k = e.key;
    const boton = fv.motor.botones.find((b) => b.tecla?.toLowerCase() === k.toLowerCase());
    const momento = fv.motor.momentos?.find((x) => x.tecla?.toLowerCase() === k.toLowerCase());
    if (momento) {
        e.preventDefault();
        momentoV(momento.id);
    } else if (fv.motor.libre?.tecla?.(k, ctxLibreV())) {
        e.preventDefault();
    } else if (boton && !fv.motor.elegir && !fv.motor.libre) {
        e.preventDefault();
        marcarV(boton.cat);
    } else if (fv.motor.elegir && /^[0-9]$/.test(k) && (k === '0' ? 9 : Number(k) - 1) < fv.lista.length) {
        e.preventDefault();
        elegirV(k === '0' ? 9 : Number(k) - 1);
    } else if ((k === 'p' || k === 'P') && fv.motor.presentacion) {
        e.preventDefault();
        arrancaPresentacionV();
    } else if (k === fv.motor.medio?.tecla) {
        e.preventDefault();
        medioV();
    } else if ((k === 't' || k === 'T') && fv.motor.termina) {
        e.preventDefault();
        terminaV();
    } else if (k.toLowerCase() === fv.motor.cartel?.tecla.toLowerCase()) {
        e.preventDefault();
        cartelV();
    } else if ((k === 'a' || k === 'A') && fv.motor.queAparece) {
        e.preventDefault();
        apareceV();
    } else if (k === 'Backspace' || k === 'Delete') {
        e.preventDefault();
        deshacerV();
    } else if (k === 'v' || k === 'V') {
        e.preventDefault();
        cambiarVelocidad(fv.video);
    } else if (k === ' ') {
        e.preventDefault();
        alternarV();
    } else if (k === 'ArrowLeft' || k === 'ArrowRight') {
        e.preventDefault();
        saltarV((e.shiftKey ? 1 : CUADRO_V()) * (k === 'ArrowLeft' ? -1 : 1));
    } else if (k === 'ArrowUp' || k === 'ArrowDown') {
        e.preventDefault();
        aLaMarcaV(k === 'ArrowUp' ? -1 : 1);
    } else if (k === 'Home' || k === 'End') {
        e.preventDefault();
        fv.video.pause();
        irAV(k === 'Home' ? 0 : duracionV());
    } else return;
    anotarV();
}
function saltarV(d) {
    fv.video?.pause();
    irAV(ahoraV() + d);
    fv.video?.oir?.(); // en «Solo el sonido», un pedacito del momento al que llegó
}
function alternarV() {
    const video = fv?.video;
    if (!video) return;
    if (video.paused) {
        if (Number.isFinite(fv.pendiente)) saltarYaV(fv.pendiente);
        video.play().catch(() => {});
    } else video.pause();
}
function acercarV(paso) {
    const k = Math.max(0, Math.min(VENTANAS_V.length - 1, VENTANAS_V.indexOf(fv.ventana) + paso));
    fv.ventana = VENTANAS_V[k];
}
// ---------- La línea de tiempo (como la de js/categorias.js) ----------
export function picosV(audio, paso) {
    const n = Math.max(1, Math.round(audio.frecuencia * paso));
    const salida = new Float32Array(Math.ceil(audio.muestras.length / n));
    for (let k = 0; k < salida.length; k++) {
        let p = 0;
        const fin = Math.min(audio.muestras.length, (k + 1) * n);
        for (let i = k * n; i < fin; i++) {
            const a = Math.abs(audio.muestras[i]);
            if (a > p) p = a;
        }
        salida[k] = p;
    }
    const orden = Float32Array.from(salida).sort();
    const tope = orden[Math.floor(orden.length * 0.995)] || 1;
    for (let k = 0; k < salida.length; k++) salida[k] = Math.min(1, salida[k] / tope);
    return { paso, valores: salida };
}
function lienzoV(id) {
    const c = document.getElementById(id);
    if (!c) return null;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
    }
    const x = c.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { c, x, w: c.clientWidth, h: c.clientHeight };
}
export function barrasV(x, p, t0, t1, w, h, color) {
    if (!p) return;
    x.fillStyle = color;
    const porPx = (t1 - t0) / w;
    for (let px = 0; px < w; px++) {
        const a = t0 + px * porPx, b = a + porPx;
        if (b < 0) continue;
        let m = 0;
        for (let k = Math.max(0, Math.floor(a / p.paso)); k <= Math.floor(b / p.paso) && k < p.valores.length; k++) m = Math.max(m, p.valores[k]);
        const alto = Math.max(1, m * (h - 6));
        x.fillRect(px, (h - alto) / 2, 1, alto);
    }
}
// Mientras el cartel está puesto: una franja de su color.
function franjasV(x, enX, w, h, raya) {
    const C = fv.motor.cartel;
    for (const tr of (C && fv.carteles?.length ? C.tramos(fv.carteles) : [])) {
        const a = Math.max(0, enX(tr.desde)), b = Math.min(w, enX(Math.min(tr.hasta, duracionV())));
        if (b <= a) continue;
        x.save();
        x.fillStyle = C.color;
        x.globalAlpha = 0.18;
        x.fillRect(a, 0, b - a, h);
        x.globalAlpha = 1;
        x.fillRect(a, h - raya, b - a, raya);
        x.restore();
    }
}
// Lo que se sacó al cortar: oscuro y rayado, para saber qué parte no sale.
function cortesV(x, enX, w, h) {
    for (const { desde, hasta } of fv.cortes ?? []) {
        const a = Math.max(0, enX(desde)), b = Math.min(w, enX(hasta));
        if (b - a < 1) continue;
        x.save();
        x.beginPath();
        x.rect(a, 0, b - a, h);
        x.clip();
        x.fillStyle = 'rgba(6,10,8,0.72)';
        x.fillRect(a, 0, b - a, h);
        x.strokeStyle = 'rgba(255,255,255,0.14)';
        x.lineWidth = 1;
        x.beginPath();
        for (let q = a - h; q < b; q += 8) {
            x.moveTo(q, h);
            x.lineTo(q + h, 0);
        }
        x.stroke();
        x.restore();
    }
}
function dibujarLejosV(t) {
    const l = lienzoV('fv-lejos');
    if (!l) return;
    const { x, w, h } = l;
    const D = duracionV();
    x.clearRect(0, 0, w, h);
    x.fillStyle = '#0d1410';
    x.fillRect(0, 0, w, h);
    barrasV(x, fv.picos?.lejos, 0, D, w, h, '#3d5a48');
    const enX = (s2) => (s2 / D) * w;
    cortesV(x, enX, w, h);
    franjasV(x, enX, w, h, 3);
    x.fillStyle = 'rgba(117,170,219,0.16)';
    x.fillRect(enX(t - fv.ventana / 2), 0, enX(fv.ventana), h);
    for (const mk of marcasDeLineaV()) {
        x.fillStyle = mk.color;
        x.fillRect(Math.round(enX(mk.t)) - 1, 0, 2, h);
    }
    x.fillStyle = '#ffd34d';
    x.fillRect(Math.round(enX(t)) - 1, 0, 2, h);
    if (fv.leyendo) {
        x.fillStyle = 'rgba(255,255,255,0.75)';
        x.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
        x.textBaseline = 'middle';
        x.fillText('Leyendo el audio…', 10, h / 2);
    }
}
function dibujarCercaV(t) {
    const l = lienzoV('fv-cerca');
    if (!l) return;
    const { x, w, h } = l;
    const V = fv.ventana, t0 = t - V / 2, t1 = t + V / 2;
    const enX = (s2) => ((s2 - t0) / V) * w;
    x.clearRect(0, 0, w, h);
    x.fillStyle = '#0d1410';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#060a08';
    if (t0 < 0) x.fillRect(0, 0, enX(0), h);
    if (t1 > duracionV()) x.fillRect(enX(duracionV()), 0, w - enX(duracionV()), h);
    const C = cuadrosDeRonda(fv), pxCuadro = w / (V * C);
    x.font = '600 10px "Plus Jakarta Sans", system-ui, sans-serif';
    x.textBaseline = 'top';
    if (pxCuadro >= 3) {
        x.fillStyle = 'rgba(255,255,255,0.07)';
        for (let f = Math.ceil(Math.max(0, t0) * C); f <= t1 * C; f++) if (f % C) x.fillRect(Math.round(enX(f / C)), h - (f % 10 ? 5 : 10), 1, f % 10 ? 5 : 10);
    }
    const cada = V <= 8 ? 1 : V <= 32 ? 5 : 10;
    for (let s2 = Math.ceil(Math.max(0, t0) / cada) * cada; s2 <= t1; s2 += cada) {
        x.fillStyle = 'rgba(255,255,255,0.12)';
        x.fillRect(Math.round(enX(s2)), 0, 1, h);
        x.fillStyle = 'rgba(255,255,255,0.45)';
        if (s2 < 60 || (w / V) * cada > 52 || s2 % (2 * cada) === 0) x.fillText(tcCorto(s2), Math.round(enX(s2)) + 3, 3); // con los minutos, en el celular no entran todos
    }
    barrasV(x, fv.picos?.cerca, t0, t1, w, h, '#5d8f6e');
    cortesV(x, enX, w, h);
    franjasV(x, enX, w, h, 4);
    x.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
    for (const mk of marcasDeLineaV()) {
        const px = Math.round(enX(mk.t));
        if (px < -200 || px > w + 200) continue;
        x.fillStyle = mk.color;
        if (mk.sola) for (let y = 0; y < h; y += 6) x.fillRect(px - 1, y, 2, 3);
        else x.fillRect(px - 1, 0, 3, h);
        const ancho = x.measureText(mk.texto).width + 10;
        const y = mk.abajo ? h - 22 - 20 * (mk.piso ?? 0) : 16;
        x.fillRect(px, y, ancho, 18);
        x.fillStyle = claroV(mk.color) > 0.5 ? '#0a0f0c' : '#fff';
        x.textBaseline = 'middle';
        x.fillText(mk.texto, px + 5, y + 9);
        x.textBaseline = 'top';
    }
    x.fillStyle = '#ffd34d';
    x.fillRect(Math.round(w / 2) - 1, 0, 2, h);
    x.beginPath();
    x.moveTo(w / 2 - 6, 0);
    x.lineTo(w / 2 + 6, 0);
    x.lineTo(w / 2, 8);
    x.fill();
}
function manejarLejosV(c) {
    if (!c) return;
    const tiempo = (e) => {
        const caja = c.getBoundingClientRect();
        return Math.max(0, Math.min(1, (e.clientX - caja.left) / caja.width)) * duracionV();
    };
    c.onpointerdown = (e) => {
        c.setPointerCapture(e.pointerId);
        irAV(tiempo(e));
        c.onpointermove = (ev) => irAV(tiempo(ev));
    };
    c.onpointerup = c.onpointercancel = () => (c.onpointermove = null);
}
function manejarCercaV(c) {
    if (!c) return;
    const enT = (clientX) => {
        const caja = c.getBoundingClientRect();
        return ahoraV() + ((clientX - caja.left) / caja.width - 0.5) * fv.ventana;
    };
    // La que está más cerca del dedo. Si hay dos juntas (el cartel que sale con los suplentes), la del nombre que se tocó.
    const marcaEn = ({ clientX, clientY }) => {
        const caja = c.getBoundingClientRect(), piso = clientY < caja.top + 40 ? -1 : caja.bottom - clientY > 24 ? 1 : 0;
        const cerca = marcasDeLineaV().map((mk) => ({ mk, d: Math.abs(caja.left + ((mk.t - ahoraV()) / fv.ventana + 0.5) * caja.width - clientX) })).filter((x) => x.d <= 8);
        const suyas = cerca.filter(({ mk }) => (mk.abajo ? mk.piso ?? 0 : -1) === piso);
        return (suyas.length ? suyas : cerca).reduce((a, b) => (a && a.d < b.d ? a : b), null)?.mk ?? null;
    };
    c.onpointermove = (e) => {
        if (c.dataset.arrastra) return;
        c.style.cursor = marcaEn(e) ? 'ew-resize' : 'grab';
    };
    c.onpointerdown = (e) => {
        fv.video?.pause();
        c.setPointerCapture(e.pointerId);
        const mk = marcaEn(e);
        const x0 = e.clientX, t0 = ahoraV();
        let movio = false;
        c.dataset.arrastra = '1';
        c.style.cursor = mk ? 'ew-resize' : 'grabbing';
        c.onpointermove = (ev) => {
            if (Math.abs(ev.clientX - x0) > 3) movio = true;
            if (!movio) return;
            if (mk) moverMarcaV(mk.que, enT(ev.clientX));
            else irAV(t0 - ((ev.clientX - x0) / c.getBoundingClientRect().width) * fv.ventana);
        };
        c.onpointerup = c.onpointercancel = (ev) => {
            c.onpointermove = null;
            delete c.dataset.arrastra;
            if (!movio && !mk) irAV(enT(ev.clientX));
            if (mk && movio) {
                pintarMarcasV();
                anotarV();
            }
            manejarCercaV(c);
        };
    };
    let pellizco = 0;
    c.onwheel = (e) => {
        e.preventDefault();
        if (e.ctrlKey) {
            pellizco += e.deltaY;
            if (Math.abs(pellizco) < 40) return;
            const paso = pellizco > 0 ? 1 : -1;
            pellizco = 0;
            return acercarV(paso);
        }
        const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        irAV(ahoraV() + (d / c.getBoundingClientRect().width) * fv.ventana);
    };
}
// Cada cuadro: el reloj, la línea y el tablero (solo si algo cambió).
function dibujarTodoV() {
    if (!fv) return;
    const t = ahoraV();
    const reloj = document.getElementById('fv-reloj');
    const texto = `${tc(t)} / ${tc(duracionV())}`;
    if (reloj && reloj.textContent !== texto) reloj.textContent = texto; // si no cambió, no se toca (no rearma la página)
    const lejos = document.getElementById('fv-lejos');
    const estado = `${JSON.stringify(fv.aparece)}|${fv.marcas.map((m) => `${m.k}:${m.momento}${m.tipo}${m.d ? JSON.stringify(m.d) : ''}`).join(',')}|${fv.termina ?? ''}|${fv.presentacion ?? '-'}|${JSON.stringify(fv.momentos ?? {})}|${JSON.stringify(fv.carteles ?? [])}`;
    const clave = `${t}|${fv.ventana}|${estado}|${lejos?.clientWidth}|${Boolean(fv.picos)}|${fv.video?.duration}|${fv.leyendo}`;
    if (clave !== fv.lineaDibujada) {
        fv.lineaDibujada = clave;
        dibujarLejosV(t);
        dibujarCercaV(t);
    }
    const cuadro = cuadroV();
    // El panel del motor (`libre`) muestra cómo está todo en este momento del video.
    if (fv.motor.libre && fv.marcas.filter((m) => m.momento <= cuadro).length !== fv.libreVa) pintarLibreV();
    if (fv.motor.cartel && Boolean(fv.motor.cartel.esta(fv.carteles, cuadro)) !== fv.cartelVa) pintarCartelV();
    const claveTablero = `${cuadro}|${estado}|${fv.listoTablero}`;
    if (claveTablero !== fv.tableroDibujado && fv.listoTablero) {
        fv.tableroDibujado = claveTablero;
        const c = document.getElementById('fv-tablero');
        if (c) fv.motor.dibujar(c.getContext('2d'), cuadro, rondaDelVideo());
    }
}
// ---------- Lo que se ve ----------
function pintarEstadoV() {
    const caja = document.getElementById('fv-estado');
    if (!caja || !fv) return;
    const t = fv.aviso ? `<span class="rojo">${esc(fv.aviso)}</span>`
        : fv.errorVideo ? '<span class="rojo">Este navegador no puede mostrar este video. Probá en Safari, o con una copia en H.264 (por ejemplo, exportada desde CapCut).</span>'
        : fv.error ? `<span class="rojo">${esc(fv.error)}</span>`
        : fv.leyendo ? `Leyendo el audio del video… (${pesoTexto(fv.archivo.size)}${fv.archivo.size > PESADO_V ? '; es pesado, puede tardar o no llegar' : ''}). Mientras, ya podés buscar dónde arranca.`
        : fv.cortes?.length ? 'Tus cortes están guardados: lo rayado en la línea es lo que sacaste, y no sale en el video.'
        : '';
    caja.innerHTML = t;
    caja.hidden = !t;
}
function pintarMarcasV() {
    if (!fv) return;
    const n = fv.lista.length, k = fv.marcas.length;
    const caja = document.getElementById('fv-ahora');
    if (caja) {
        const j = fv.lista[k];
        const cara = j ? fv.motor.cara(j) || '' : '';
        const fin = Number.isFinite(fv.termina) ? `Termina en ${tcCorto(fv.termina)} (corré la raya «termina» o deshacela)` : null;
        if (fv.motor.libre) caja.innerHTML = `<span><small>${k === 1 ? '1 MARCA' : `${k} MARCAS`}</small><b>${esc(fv.motor.textos.va?.(fv.marcas, fin) ?? '')}</b><small class="cat-cuando">${fin ?? esc(fv.motor.textos.sola(k))}</small></span>`;
        else if (fv.motor.elegir) caja.innerHTML = `<span><small>${k < n ? 'NOMBRADOS' : 'LISTO'}</small><b>${k} de ${n}</b><small class="cat-cuando">${fin ?? (k < n ? fv.motor.textos.sola(k) : 'Nombró a todos. Tocá «Guardar y ajustar».')}</small></span>`;
        else caja.innerHTML = k < n
            ? `${cara ? `<img src="${cara}" alt="">` : ''}<span><small>${k + 1} DE ${n} · AHORA VA</small><b>${esc(j.nombre)}</b><small class="cat-cuando">${Number.isFinite(fv.aparece[k]) ? fv.motor.textos.marcada(tcCorto(fv.aparece[k])) : fv.motor.textos.sola(k)}</small></span>${fv.motor.cambiar ? '<button type="button" class="ronda-chico fv-cambiar" data-accion="cambiar">Cambiar</button>' : ''}`
            : `<span><small>LISTO</small><b>Los ${n} marcados</b><small class="cat-cuando">Tocá «Guardar y ajustar».</small></span>`;
    }
    const marcas = document.getElementById('fv-marcas');
    if (marcas && fv.motor.libre) marcas.innerHTML = fv.marcas.map((m) => { const x = fv.motor.libre.de(m, fv.marcas); return `<button class="ronda-acierto" data-ir="${m.momento}" style="--club:${x.color}"><b>${esc(x.texto)}</b><small>${esc(x.detalle ?? '')} · ${tcCorto(m.momento)}</small></button>`; }).join('');
    else if (marcas) marcas.innerHTML = fv.marcas.map((m) => `<button class="ronda-acierto" data-ir="${m.momento}" style="--club:${botonDe(m.tipo).color}"><b>${esc(fv.lista[m.k]?.nombre ?? '')}</b><small>${botonDe(m.tipo).texto} · ${tcCorto(m.momento)}</small></button>`).join('');
    for (const b of document.querySelectorAll('[data-cat]')) b.disabled = k >= n || !fv.video;
    // Los botones que cambian con el que va (`enBoton`: su texto y su imagen).
    if (fv.motor.enBoton) for (const b of document.querySelectorAll('.cat-categoria[data-cat]')) {
        const x = k < n ? fv.motor.enBoton(fv.lista[k], b.dataset.cat) : null;
        if (x) b.innerHTML = `<kbd>${botonDe(b.dataset.cat).tecla}</kbd><img src="${esc(x.img)}" alt=""><span>${esc(x.texto)}</span>`;
    }
    for (const b of document.querySelectorAll('[data-elige]')) b.disabled = !fv.video || fv.marcas.some((m) => m.k === Number(b.dataset.elige));
    const ap = document.getElementById('fv-aparece');
    if (ap) ap.disabled = k >= n || !fv.video;
    const te = document.getElementById('fv-termina');
    if (te) te.disabled = !fv.video;
    const me = document.getElementById('fv-medio');
    if (me) {
        const u = fv.marcas.at(-1), a = u ? fv.motor.medio.de(u.tipo) : null;
        me.disabled = !fv.video || a === null;
        me.querySelector('span').textContent = a === null ? fv.motor.medio.texto : `${botonDe(u.tipo).texto} → ${botonDe(a).texto}`;
    }
    for (const b of document.querySelectorAll('[data-momento]')) {
        b.disabled = !fv.video;
        b.classList.toggle('puesto', Number.isFinite(fv.momentos?.[b.dataset.momento]?.t));
    }
    pintarCartelV();
    if (fv.motor.libre) pintarLibreV();
    const g = document.getElementById('fv-guardar');
    if (g) {
        g.disabled = !k || !fv.audio;
        g.textContent = k && k < n && !fv.motor.elegir && !fv.motor.libre ? `GUARDAR ${k === 1 ? 'EL PRIMERO' : `LOS ${k}`} Y AJUSTAR` : 'GUARDAR Y AJUSTAR';
    }
    for (const id of ['fv-cortar', 'fv-guardar-arriba']) {
        const b = document.getElementById(id);
        if (b) b.disabled = !k || !fv.audio;
    }
    pintarPresentacionV();
    fv.tableroDibujado = '';
}
function pintarPlayV() {
    const b = document.getElementById('fv-play');
    if (b && fv?.video) b.innerHTML = fv.video.paused ? `${iconoPlayV}Reproducir` : `${iconoPausaV}Pausa`;
}
// `nuevo`: sin mirar las marcas que habían quedado. `previo`: el que estaba abierto, con su audio ya leído. `sigue`: con las
// marcas que ya se habían guardado.
async function elegirVideo(archivo, { nuevo = false, previo = null, sigue = false } = {}) {
    if (!archivo || !fv) return;
    let queda = nuevo ? null : borradorDeV(fv.clave);
    if (queda && !sigue && guardadaV(queda)) {
        // Ya están en su ronda: otro video es otro hincha. Con el mismo, puede ser cualquiera de las dos cosas.
        const mismo = queda.peso === archivo.size;
        if (!mismo || !(await cartelPregunta(`¿Seguís con las marcas de «${queda.ronda.nombre}»? Con este video ya guardaste esa ronda (${cuantasV(queda)}). Podés seguir con esas marcas y sus cortes, o empezar de cero (por ejemplo, con otro hincha).`, { si: 'Seguir con esas', no: 'Empezar de cero', obligatorio: true }))) queda = null;
    } else if (queda && (queda.archivo !== archivo.name || queda.peso !== archivo.size)) {
        // En el iPhone el mismo video puede llegar con otro nombre.
        if (!(await cartelPregunta(`¿Este es el mismo video? Tenías ${cuantasV(queda)} de «${queda.archivo}». Si es el mismo, seguís con esas marcas; si es otro, empezás de cero.`, { si: 'Es el mismo', no: 'Es otro', obligatorio: true }))) queda = null;
    }
    if (fv.url) {
        // Primero se suelta el video que lo estaba mostrando: si sigue andando mientras se pregunta (el cartel de PF Cancha no
        // frena la página, como hacía el del navegador), le quedaba pidiendo datos a una dirección que ya no existe.
        const viejo = document.getElementById('fv-video');
        if (viejo?.src === fv.url) vaciarVideo(viejo);
        URL.revokeObjectURL(fv.url);
    }
    Object.assign(fv, { archivo, url: URL.createObjectURL(archivo), marcas: [], aparece: {}, termina: null, terminaN: 0, orden: 0, momentos: {}, carteles: [], audio: null, picos: null, error: '', errorVideo: false, aviso: '', leyendo: true, historia: null, paso: 0, volverA: 0, presentacion: null, pendiente: null, anduvo: false, caidas: [], sonaba: false, ronda: null, cortes: [], cuadros: previo?.cuadros ?? null });
    if (queda) ponerBorradorV(queda);
    else borrarBorradorV(fv.clave);
    if (previo?.audio) Object.assign(fv, { audio: previo.audio, picos: previo.picos, leyendo: false });
    anotarV();
    pintarPantallaVideo();
    const yo = fv;
    if (!fv.cuadros) cuadrosDelArchivo(archivo).then((c) => {
        if (fv !== yo || yo.archivo !== archivo || !c) return;
        yo.cuadros = c;
        yo.lineaDibujada = yo.tableroDibujado = '';
        pintarMarcasV();
    });
    if (previo?.audio) return;
    try {
        const audio = await leerAudioDeArchivo(archivo);
        if (fv !== yo) return;
        fv.audio = audio;
        fv.picos = { lejos: picosV(audio, 0.02), cerca: picosV(audio, 1 / 240) };
        if (fv.soloSonido) {
            fv.leyendo = false;
            pintarPantallaVideo(); // ya está el sonido: arma su reproductor
        }
    } catch {
        if (fv !== yo) return;
        fv.error = `No se pudo leer el audio de este archivo${archivo.size > PESADO_V ? ` (pesa ${pesoTexto(archivo.size)})` : ''}. Probá con una copia más liviana del mismo video (por ejemplo, exportada en 720p) o solo con su audio.`;
    }
    fv.leyendo = false;
    pintarEstadoV();
    pintarMarcasV();
}
const cuantasV = (b) => `${b.marcas.length} ${b.marcas.length === 1 ? 'marca' : 'marcas'}`;
// `cortar`: en vez de a la ronda, va directo a cortar el video con la gráfica puesta (js/camara-pantalla.js).
async function guardarVideoYAjustar({ cortar = false } = {}) {
    if (!fv?.audio || !fv.marcas.length) return;
    fv.video?.pause();
    const r = rondaDelVideo({ cerrada: true });
    const { pasos, aciertos } = tiemposDelVideo(); // los de la pantalla: cada motor arma su ronda a su manera
    const { frecuencia, muestras } = fv.audio;
    const desde = Math.max(0, Math.floor(Math.min(pasos[0], aciertos[0].momento, Number.isFinite(r.entra) ? r.entra : Infinity) - MARGEN_AUDIO));
    const final = Number.isFinite(fv.termina) ? fv.termina : aciertos.at(-1).momento + AL_FINAL; // el mismo `final` que le llega al motor
    const hasta = Math.min(muestras.length / frecuencia, Math.max(final, fv.motor.cartel?.fin(r) ?? 0) + 4);
    const audio = comprimirAudio({ muestras: muestras.subarray(Math.round(desde * frecuencia), Math.round(hasta * frecuencia)), frecuencia, desde });
    const fecha = Date.now();
    const ronda = { ...r, id: `${fv.motor.juego}-${fecha}`, juego: fv.motor.juego, fecha, pista: null, nombre: await nombreNuevo(fecha), origen: 'video', archivo: fv.archivo.name, fin: r.fin ?? final + 4, eventos: [], video: false, ...(fv.motor.guardar?.(r) ?? {}) };
    // Si estas marcas ya eran de una ronda, es esa misma, corregida (ver «Lo que queda»).
    const huella = huellaDe(ronda), antes = fv.ronda ? await leerRonda(fv.ronda.id).catch(() => null) : null;
    if (antes) {
        const esLaMisma = !antes.borrada && huellaDe(antes) === fv.ronda.huella;
        for (const k of esLaMisma ? DE_LA_RONDA : ['escala', 'posY']) if (antes[k] !== undefined) ronda[k] = antes[k];
        if (antes.camara?.peso === fv.archivo.size) ronda.camara = antes.camara;
        else delete ronda.camara;
        if (antes.cuadros) ronda.cuadros = antes.cuadros;
        else delete ronda.cuadros; // una de antes sigue a 60
        if (huella !== fv.ronda.huella) ronda.video = false; // cambió algo: el video hay que armarlo de nuevo
    }
    const boton = document.getElementById('fv-guardar');
    if (boton) {
        boton.disabled = true;
        boton.textContent = 'GUARDANDO…';
    }
    try {
        await guardarRonda(antes ? ronda : conEncuadre(ronda), audio);
    } catch {
        if (boton) boton.textContent = 'GUARDAR Y AJUSTAR';
        return avisarV('No se pudo guardar la ronda en este navegador (¿falta lugar?).');
    }
    recordarCamara(ronda.id, fv.archivo); // para ponerle la gráfica encima sin volver a elegirlo
    // Ya es una ronda. Las marcas quedan acá, por si hay que volver a corregirlas.
    fv.ronda = { id: ronda.id, nombre: ronda.nombre, huella, marcas: lasMarcas(fv), ...(ronda.cuadros ? { cuadros: ronda.cuadros } : {}) };
    guardarBorradorV();
    fv.guardada = true;
    salirDelVideo();
    location.hash = `#/rondas/${encodeURIComponent(ronda.id)}${cortar ? '/camara' : ''}`;
}
// «Solo el sonido» (PF, 21/12/2026: un .mov del iPhone en HDR iba a los saltos, unos 14 cuadros por segundo): sin el
// video, suena el audio ya leído para la onda con js/reproductor-sonido.js (el <audio> del iPhone no salta bien de a un
// cuadro), así el celular no decodifica la imagen, cada cuadro es exacto y al moverse suena un pedacito del momento.
// Se recuerda en este celular (pfc:cargar-video:solo-sonido).
const CLAVE_SONIDO = 'pfc:cargar-video:solo-sonido';
const soloSonidoGuardado = () => {
    try {
        return localStorage.getItem(CLAVE_SONIDO) === '1';
    } catch {
        return false;
    }
};
function cambiarSoloSonido() {
    const t = ahoraV();
    fv.pendiente = null;
    fv.caidas = [];
    fv.errorVideo = false;
    fv.video?.pause();
    fv.soloSonido = !fv.soloSonido;
    try {
        localStorage.setItem(CLAVE_SONIDO, fv.soloSonido ? '1' : '0');
    } catch {
        /* sin lugar: vale para esta vez */
    }
    pintarPantallaVideo();
    // Al mismo segundo en que estaba.
    const m = fv.video;
    if (!m) return;
    const volver = () => {
        m.currentTime = Math.min(t, Number.isFinite(m.duration) ? m.duration : t);
        fv.lineaDibujada = '';
    };
    if (m.readyState >= 1) volver();
    else m.addEventListener('loadedmetadata', volver, { once: true });
}
const iconoSonido = '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
function pintarPantallaVideo() {
    const app = fv.app;
    fv.soloSonido ??= soloSonidoGuardado();
    const M = fv.motor;
    cancelAnimationFrame(fv.cuadro);
    clearTimeout(fv.dormido);
    fv.dormido = null;
    if (!fv.url) {
        // Antes de elegir el video: qué va a pasar y el botón (y, si quedaron marcas de antes, cuáles).
        const yo = fv, queda = borradorDeV(fv.clave), hecha = guardadaV(queda), aMano = hecha && enMano?.clave === fv.clave;
        // ¿El navegador se acuerda de dónde está ese video? Se fija una vez y, si está, suma el botón.
        if (queda && fv.recordado === undefined) {
            fv.recordado = null;
            videoRecordado(queda.archivo, queda.peso).then((x) => {
                if (!x || fv !== yo || fv.url) return;
                fv.recordado = x;
                pintarPantallaVideo();
            });
        }
        const x = queda ? fv.recordado : null;
        const elCampo = (id, texto, clase) => `<label class="${clase}">${texto}<input type="file" id="${id}" accept="video/*,audio/*" hidden></label>`;
        app.innerHTML = `
<section class="pagina falta-pagina fv-pagina">
  <div class="arriba"><a class="volver" href="${M.volver.hash}">${flecha} ${esc(M.volver.texto)}</a><p class="paso" style="margin:0">${esc(M.rotulo)} · CARGAR VIDEO</p></div>
  <div class="ev-cuerpo">
  ${htmlMarco('fv-archivo')}
  <div class="ev-lado">
  <h1 class="titulo">Cargá el video</h1>
  <p class="bajada">${esc(M.textos.bajada)}</p>
  <div class="ev-caja">
  ${hecha ? `<p class="ev-cual"><b>Ya guardaste «${esc(queda.ronda.nombre)}»</b> con «${esc(queda.archivo)}» (${cuantasV(queda)}). Si querés corregir algo, seguís donde estabas y los cortes del video no se pierden.</p>${aMano || x
      ? '<button type="button" class="ronda-chico" data-seguir>Seguir con esas marcas</button>'
      : elCampo('fv-sigue', 'Elegir ese video y seguir', 'ronda-chico ev-chico')}` : ''}
  ${queda && !hecha ? `<p class="ev-cual"><b>Quedaron ${cuantasV(queda)}</b> de «${esc(queda.archivo)}». ${x ? 'Seguís donde estabas.' : 'Elegí el mismo video y seguís donde estabas.'}</p>` : ''}
  <p class="ronda-nota rojo" id="ev-error" role="alert">${esc(fv.porque ?? '')}</p>
  ${x && !hecha ? '<button type="button" class="boton fv-elegir" data-seguir>Seguir con ese video</button>' : ''}
  ${elCampo('fv-archivo', hecha ? 'Cargar otro video' : x ? 'Elegir otro video' : queda ? 'Elegir el mismo video' : 'Elegir el video', `boton fv-elegir${x && !hecha ? ' gris' : ''}`)}
  ${queda && !hecha ? '<button type="button" class="ronda-texto" data-de-cero>Borrar esas marcas y empezar de cero</button>' : ''}
  <p class="ronda-nota">Si es muy pesado (por ejemplo, 4K largo), mejor una copia en 720p o solo su audio.</p>
  </div>
  <ol class="fv-orden">${fv.lista.map((j, i) => { const cara = (M.caraLista ?? M.cara)(j); return `<li><span class="turno">${i + 1}</span>${cara ? `<img src="${cara}" alt="">` : '<i></i>'}<b>${esc(j.nombre)}</b></li>`; }).join('')}</ol>
  <p class="nota">${esc(M.textos.nota)}</p>
  </div>
  </div>
</section>`;
        const avisar = (porque) => (document.getElementById('ev-error').textContent = porque ?? '');
        const usar = (archivo, porque) => (archivo ? elegirVideo(archivo) : avisar(porque));
        campoDeVideo(document.getElementById('fv-archivo'), usar);
        campoDeVideo(document.getElementById('fv-sigue'), (archivo) => elegirVideo(archivo, { sigue: true }));
        soltarVideo(document.getElementById('ev-marco'), usar, { sonido: true });
        pintarVistaV();
        app.onclick = async (e) => {
            if (e.target.closest('[data-seguir]')) {
                if (aMano) return elegirVideo(enMano.archivo, { previo: enMano, sigue: true });
                return abrirRecordado(x).then((archivo) => fv === yo && elegirVideo(archivo, { sigue: true }), (error) => {
                    if (fv !== yo) return;
                    if (!/permiso/.test(error.message)) fv.recordado = null;
                    fv.porque = error.message;
                    pintarPantallaVideo();
                });
            }
            if (!e.target.closest('[data-de-cero]') || !(await cartelPregunta('¿Borrar esas marcas?'))) return;
            borrarBorradorV(fv.clave);
            pintarPantallaVideo();
        };
        return;
    }
    app.innerHTML = `
<section class="pagina cat-marcar fv-marcar${M.ancha ? ' fv-ancha' : ''}">
  <div class="arriba"><button class="volver" data-volver>${flecha} ${esc(M.volver.texto)}</button><p class="paso cat-paso">${esc(M.rotulo)} · EL VIDEO · <span>${esc(fv.archivo.name)} · ${pesoTexto(fv.archivo.size)}</span></p><p class="marca">PF CANCHA</p></div>
  <div class="cat-cuerpo">
    <div class="cat-izq">
      ${fv.soloSonido
          ? `<div class="cat-pantalla fv-solo-sonido" id="fv-pantalla"><span>${iconoSonido}<b>${fv.audio ? 'Solo el sonido' : 'Leyendo el sonido…'}</b><small>${fv.audio ? 'Sin la imagen, va más fluido. Al ir de a un cuadro suena un pedacito.' : 'En un momento aparece la onda.'}</small></span></div>`
          : '<div class="cat-pantalla" id="fv-pantalla"><video id="fv-video" playsinline preload="auto"></video></div>'}
      <button class="ronda-texto fv-ver" data-accion="ver">${fv.soloSonido ? 'Ver el video' : 'Solo el sonido'}</button>
    </div>
    <div class="cat-linea">
      <div class="cat-transporte">
        <button class="ronda-chico" data-saltar="-5" title="5 segundos para atrás">−5 s</button>
        <button class="ronda-chico" data-saltar="-c" title="Un cuadro para atrás (←)">◀ 1 cuadro</button>
        <button class="ronda-chico fuerte" data-accion="play" id="fv-play">${iconoPlayV}Reproducir</button>
        ${htmlVelocidad('data-accion="velocidad"')}
        <button class="ronda-chico" data-saltar="c" title="Un cuadro para adelante (→)">1 cuadro ▶</button>
        <button class="ronda-chico" data-saltar="5" title="5 segundos para adelante">+5 s</button>
        <span class="cat-reloj" id="fv-reloj">00:00:00</span>
        ${fv.archivo?.type.startsWith('audio/') ? '' : '<button class="ronda-chico cortar-video" data-accion="cortar" id="fv-cortar" title="Guarda las marcas y te lleva a cortar el video, con la gráfica ya puesta"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6.5" r="2.8"/><circle cx="6" cy="17.5" r="2.8"/><path d="M8.3 8.3L20 18M8.3 15.7L20 6"/></svg>CORTAR EL VIDEO</button>'}
        <button class="ronda-chico guardar-video" data-accion="guardar" id="fv-guardar-arriba" title="Se abre la ronda, para ajustar y armar el video">GUARDAR Y AJUSTAR</button>
        <span class="cat-zoom"><button class="ronda-chico" data-zoom="1" title="Ver más tiempo">−</button><button class="ronda-chico" data-zoom="-1" title="Ver más de cerca">+</button></span>
      </div>
      <canvas class="cat-lejos" id="fv-lejos" aria-label="Todo el video: clic para ir a ese momento"></canvas>
      <canvas class="cat-cerca" id="fv-cerca" aria-label="De cerca: arrastrá para moverte, o arrastrá una marca para correrla"></canvas>
      <p class="ronda-teclas">Arriba, todo el video: clic para ir ahí. Abajo, de cerca: arrastrá para moverte (o con el trackpad), arrastrá una marca para correrla. Teclado: <kbd>←</kbd> <kbd>→</kbd> un cuadro (con <kbd>Mayús</kbd>, 1 s) · <kbd>↑</kbd> <kbd>↓</kbd> la marca anterior o la siguiente · <kbd>⌘+</kbd> <kbd>⌘−</kbd> acercar o alejar · <kbd>Espacio</kbd> reproducir o pausar · <kbd>V</kbd> más rápido · ${M.queAparece ? `<kbd>A</kbd> ${M.aparece?.marca ?? 'aparece'} ${esc(M.queAparece)} · ` : ''}${M.libre ? M.textos.teclas ?? '' : M.elegir ? `<kbd>1</kbd> a <kbd>${Math.min(fv.lista.length, 10) % 10}</kbd> ${esc(M.textos.tecla)}` : M.botones.map((b) => `<kbd>${b.tecla}</kbd> ${esc(b.texto.toLowerCase())}`).join(' · ')}${(M.momentos ?? []).map((x) => ` · <kbd>${x.tecla}</kbd> ${esc(x.linea ?? x.texto.toLowerCase())}`).join('')}${M.cartel ? ` · <kbd>${M.cartel.tecla}</kbd> ${esc(M.cartel.atajo)}` : ''}${M.termina ? ' · <kbd>T</kbd> terminó' : ''}${M.presentacion ? ' · <kbd>P</kbd> arranca la presentación' : ''} · <kbd>⌫</kbd> deshacer · <kbd>⌘Z</kbd> deshacer y <kbd>⌘⇧Z</kbd> rehacer.</p>
    </div>
    <div class="cat-der">
      <p class="ronda-nota" id="fv-estado"></p>
      <div class="cat-seccion fv-s-tablero">
        <h2>Así va quedando</h2>
        <canvas class="fv-tablero" id="fv-tablero" width="${M.tablero.ancho}" height="${M.tablero.alto}" style="aspect-ratio: ${M.tablero.ancho} / ${M.tablero.alto}; --forma: ${M.tablero.ancho / M.tablero.alto}" aria-label="El tablero, como va quedando en este momento del video"></canvas>
      </div>
      <div class="fv-pasos">
      <div class="cat-seccion fv-s-marcar">
        <h2><span>1</span>${esc(M.textos.paso1)}</h2>
        <div class="cat-ahora" id="fv-ahora"></div>
        ${M.queAparece ? `<button class="ronda-chico cat-aparece" data-accion="aparece" id="fv-aparece">${M.aparece?.boton ?? 'APARECE'} <kbd>A</kbd></button>` : ''}
        ${M.libre ? '<div id="fv-libre"></div>' : M.elegir
            ? `<div class="cat-botones cat-botones-dos fv-elige">${fv.lista.map((j, i) => `<button class="cat-categoria" data-elige="${i}" style="${conColorDeClub(M.elegir.color(j))}">${i < 10 ? `<kbd>${(i + 1) % 10}</kbd>` : ''}${esc(M.elegir.texto(j))}${M.elegir.detalle ? `<small>${esc(M.elegir.detalle(j))}</small>` : ''}</button>`).join('')}</div>`
            : `<div class="cat-botones cat-botones-dos${M.clase ? ` ${M.clase}` : ''}">${M.botones.map((b) => `<button class="cat-categoria" data-cat="${b.cat}" style="${conColorDeClub(b.color)}${b.letra ? `;color:${b.letra};text-shadow:none` : ''}"><kbd>${b.tecla}</kbd>${esc(b.texto)}${b.detalle ? `<small>${esc(b.detalle)}</small>` : ''}</button>`).join('')}</div>`}
        ${M.momentos?.length || M.cartel || M.termina || M.medio ? `<div class="fv-momentos">
          ${M.medio ? `<button class="ronda-chico cat-aparece" data-accion="medio" id="fv-medio"><span>${esc(M.medio.texto)}</span> <kbd>${M.medio.tecla}</kbd></button>` : ''}
          ${(M.momentos ?? []).filter((x) => !x.oculto).map((x) => `<button class="ronda-chico cat-aparece" data-momento="${x.id}" title="${esc(x.que ?? '')}">${esc(x.texto)} <kbd>${x.tecla}</kbd></button>`).join('')}
          ${M.cartel ? `<button class="ronda-chico cat-aparece" data-accion="cartel" id="fv-cartel" title="${esc(M.cartel.que ?? '')}"><i></i><span>${esc(M.cartel.texto.sale)}</span> <kbd>${M.cartel.tecla}</kbd></button>` : ''}
          ${M.termina ? '<button class="ronda-chico cat-aparece" data-accion="termina" id="fv-termina">TERMINÓ <kbd>T</kbd></button>' : ''}
        </div>` : ''}
        <div class="cat-dos">
          <button class="ronda-chico" data-accion="deshacer" title="Deshacer la última marca">Deshacer <kbd>⌫</kbd></button>
          <label class="ronda-chico fv-otro">Otro video<input type="file" id="fv-archivo" accept="video/*,audio/*" hidden></label>
        </div>
        <div class="ronda-aciertos" id="fv-marcas"></div>
      </div>
      ${M.presentacion ? '<div class="cat-seccion fv-s-pres"><h2>La presentación</h2><div id="fv-pres"></div></div>' : ''}
      <div class="cat-seccion fv-s-guardar">
        <h2><span>2</span>Guardá y armá el video</h2>
        <button class="boton" data-accion="guardar" id="fv-guardar">GUARDAR Y AJUSTAR</button>
        <p class="ronda-nota">Se abre la ronda: si algo quedó corrido lo corregís ahí, ponés las fotos que falten y tocás ARMAR VIDEO.</p>
      </div>
      </div>
    </div>
  </div>
</section>`;
    if (fv.soloSonido) {
        // El sonido ya leído, con su reproductor (se arma cuando termina de leerse: ver elegirVideo).
        if (!(fv.video instanceof ReproductorSonido) || fv.video.muestras !== fv.audio?.muestras) {
            fv.video?.cerrar?.();
            fv.video = fv.audio ? new ReproductorSonido(fv.audio) : null;
            ponerVelocidad(fv.video);
        }
        if (fv.video) fv.video.onplay = fv.video.onpause = () => pintarPlayV();
        if (fv.video && fv.volverA) {
            irAV(fv.volverA);
            fv.volverA = 0;
        }
    } else {
        fv.video?.cerrar?.();
        const video = document.getElementById('fv-video');
        fv.video = video;
        ponerVelocidad(video);
        video.src = fv.url;
        video.onloadedmetadata = () => {
            fv.lineaDibujada = '';
            fv.errorVideo = false;
            fv.anduvo = true;
            if (fv.volverA) irAV(fv.volverA); // donde estaba
            fv.volverA = 0;
            pintarEstadoV();
        };
        video.onseeked = () => {
            if (fv?.video === video && Number.isFinite(fv.pendiente)) saltarYaV(fv.pendiente);
        };
        video.onerror = () => {
            if (fv?.video !== video) return;
            if (fv.anduvo && (!fv.caidas || fv.caidas.length < 6)) return seCayoV();
            fv.errorVideo = true;
            pintarEstadoV();
        };
        video.onplay = video.onpause = () => {
            if (fv?.video !== video) return;
            if (!video.error) fv.sonaba = !video.paused;
            pintarPlayV();
        };
    }
    campoDeVideo(document.getElementById('fv-archivo'), async (archivo) => {
        if (fv.marcas.length && !(await cartelPregunta('¿Cargar otro video? Se pierden las marcas de este.'))) return;
        elegirVideo(archivo, { nuevo: true });
    });
    app.onclick = (e) => {
        if (!fv) return;
        e.target.closest('button')?.blur(); // que Espacio no vuelva a tocar el último botón
        if (tocarPresentacionV(e)) return;
        if (M.libre && e.target.closest('#fv-libre')) {
            M.libre.tocar(e, ctxLibreV());
            return anotarV();
        }
        const momento = e.target.closest('[data-momento]')?.dataset.momento;
        if (momento) {
            momentoV(momento);
            return anotarV();
        }
        const accion = e.target.closest('[data-accion]')?.dataset.accion;
        const cat = e.target.closest('[data-cat]')?.dataset.cat;
        const elige = e.target.closest('[data-elige]')?.dataset.elige;
        const salto = e.target.closest('[data-saltar]')?.dataset.saltar;
        const zoom = e.target.closest('[data-zoom]')?.dataset.zoom;
        const ir = e.target.closest('[data-ir]')?.dataset.ir;
        if (e.target.closest('[data-volver]')) {
            salirDelVideo();
            location.hash = M.volver.hash;
            return;
        }
        if (cat) marcarV(cat);
        else if (elige !== undefined) elegirV(Number(elige));
        else if (salto) saltarV(salto.endsWith('c') ? (salto[0] === '-' ? -1 : 1) * CUADRO_V() : Number(salto));
        else if (zoom) acercarV(Number(zoom));
        else if (ir !== undefined) irAV(Number(ir));
        else if (accion === 'play') alternarV();
        else if (accion === 'velocidad') cambiarVelocidad(fv.video);
        else if (accion === 'ver') return cambiarSoloSonido();
        else if (accion === 'aparece') apareceV();
        else if (accion === 'termina') terminaV();
        else if (accion === 'medio') medioV();
        else if (accion === 'cartel') cartelV();
        else if (accion === 'deshacer') deshacerV();
        else if (accion === 'cambiar') {
            fv.video?.pause();
            return M.cambiar(fv.marcas.length);
        } else if (accion === 'guardar') return guardarVideoYAjustar();
        else if (accion === 'cortar') return guardarVideoYAjustar({ cortar: true });
        else return;
        anotarV();
    };
    manejarLejosV(document.getElementById('fv-lejos'));
    manejarCercaV(document.getElementById('fv-cerca'));
    pintarEstadoV();
    pintarMarcasV();
    pintarPlayV();
    despertarV();
    fv.cuadro = requestAnimationFrame(vueltaV);
}
// El redibujo de la pantalla (PF, 18/12/2026: la batería). 60 veces por segundo mientras el video suena, se lee su
// audio o se acaba de tocar algo, igual que antes; en pausa y sin tocar nada, se fija 4 veces por segundo si cambió
// algo (en 5 s quieta gastaba 963 ms de trabajo y rearmaba la página 300 veces). Cualquier toque, tecla, ruedita o
// cambio del video la despierta al instante.
function vueltaV() {
    if (!fv) return;
    fv.dormido = null;
    dibujarTodoV();
    const activo = (fv.video && !fv.video.paused) || fv.leyendo || performance.now() < (fv.despierto ?? 0);
    if (activo) fv.cuadro = requestAnimationFrame(vueltaV);
    else fv.dormido = setTimeout(vueltaV, 250);
}
function despertarV() {
    if (!fv) return;
    fv.despierto = performance.now() + 1500;
    if (fv.dormido) {
        clearTimeout(fv.dormido);
        fv.dormido = null;
        fv.cuadro = requestAnimationFrame(vueltaV);
    }
}
// Los eventos del video no suben: se escuchan al bajar (con captura), una sola vez para siempre.
for (const ev of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'play', 'pause', 'seeking', 'seeked', 'loadeddata', 'durationchange']) document.addEventListener(ev, despertarV, { capture: true, passive: true });
addEventListener('resize', despertarV);
// La abre cada juego con su motor (ver arriba). Devuelve cuando el tablero está listo para dibujar.
export async function abrirCargarVideo(app, motor) {
    salirDelVideo();
    app.onchange = app.oninput = app.onfocusin = app.onpointerdown = null;
    fv = { app, motor, clave: location.hash, lista: motor.lista, marcas: [], aparece: {}, url: '', video: null, audio: null, picos: null, leyendo: false, error: '', aviso: '', ventana: 8, listoTablero: false, cuadro: 0, lineaDibujada: '', tableroDibujado: '', historia: null, paso: 0 };
    addEventListener('keydown', teclasVideo);
    const vuelve = seguir === fv.clave;
    seguir = null;
    if (enMano?.clave === fv.clave && (vuelve || !enMano.guardada)) elegirVideo(enMano.archivo, { previo: enMano, sigue: true });
    else pintarPantallaVideo();
    const yo = fv;
    await motor.preparar(rondaDelVideo()).catch(() => {});
    if (fv !== yo) return;
    fv.listoTablero = true;
    pintarVistaV();
}
// Antes de elegir el video: el tablero, en el marco parado, donde va a ir la gráfica.
function pintarVistaV() {
    const lienzo = document.getElementById('ev-vista');
    if (!lienzo || !fv?.listoTablero) return;
    const { ancho, alto } = fv.motor.tablero, c = Object.assign(document.createElement('canvas'), { width: ancho, height: alto });
    try {
        fv.motor.dibujar(c.getContext('2d'), 4, rondaDelVideo());
    } catch {
        return; // este juego no tiene qué mostrar sin marcas
    }
    // Los bordes de arriba y de abajo se funden con el marco: algunos tableros traen su fondo.
    const f = c.getContext('2d'), borde = f.createLinearGradient(0, 0, 0, alto);
    for (const [p, a] of [[0, 0], [0.07, 1], [0.93, 1], [1, 0]]) borde.addColorStop(p, `rgba(0,0,0,${a})`);
    f.setTransform(1, 0, 0, 1, 0, 0);
    f.globalAlpha = 1;
    f.globalCompositeOperation = 'destination-in';
    f.fillStyle = borde;
    f.fillRect(0, 0, ancho, alto);
    const w = 1080, h = Math.round((w * alto) / ancho), x = lienzo.getContext('2d');
    Object.assign(lienzo, { width: w, height: 1920 });
    x.imageSmoothingQuality = 'high';
    x.drawImage(c, 0, Math.min(1920 - h, 1240 - h / 2), w, h);
}
export const salirDeCargarVideo = () => salirDelVideo();
