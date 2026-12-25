// «¿Qué equipo falta en la carrera de…?» (PF, 16/12/2026): la carrera de un jugador con sus escudos en orden, y uno
// arranca como «?»; el hincha dice cuál falta. Se juega como «¿De quién es esta carrera?» (el celular acostado, ACERTÓ
// y NO SUPO, el reloj, el micrófono y la ronda para marcar y armar el video), pero con su motor propio: la foto y el
// nombre se ven desde el principio, el escudo que falta aparece solo con ACERTÓ (si no sabe, queda el «?», para los
// comentarios) y todo sale de una edición que arma PF a mano, porque estas carreras no están en MapaFut.
//
// Una edición (por ejemplo, «Colombianos») tiene su fondo (la imagen que PF arma en Canva, en 1920 × 1080), los colores
// del marco y de la placa, y sus jugadores en orden: el nombre, la foto (PNG sin fondo), los equipos con sus años, de
// las carpetas de escudos de PF (escudos-pf/) o subidos aparte, con cuál es el que falta, y si quiere, un fondo propio
// (una foto de él, por ejemplo), que va en lugar del de la edición (PF, 16/12/2026).
//
// Direcciones: #/falta (las ediciones) · #/falta/<edición> (el fondo, los colores y los jugadores) ·
// #/falta/<edición>/jugador/<jugador> (uno, con sus equipos) · #/falta/<edición>/jugar (el juego, acostado).
//
// Se guarda en este celular: las ediciones en localStorage (pfc:falta:ediciones) y las imágenes (el fondo, las fotos y
// los escudos subidos) en el almacén de fotos, con claves que empiezan con «falta:<edición>:».
//
// Para pasarlas a otro equipo o a un amigo (PF, 17/12/2026): «Compartir edición» (en cada una) y «Guardar todas» (en la
// lista) arman un archivo .json con las imágenes adentro; «Recibir edición» lo abre. El archivo, en falta-archivo.js.

import { ESCUDOS_PF } from './escudos-pf.js';
import { leerCarrera, buscarEscudo, cinco, clave as claveClub } from './carrera-pegada.js';
import { BANDERAS_H } from './banderas.js';
import { elegirColoresDe, coloresDeImagen, paletaDe, htmlTomarColores, prepararTomarColores } from './colores-de.js';
import { mostrarMarca } from './marca.js';
import { sonar, empezarPista, deshacerSonido, anotarResultado, pistaActual, archivoDePista, puedeCompartir, soloEnviar, compartirArchivo, bajarArchivo, inicioDePista } from './sonidos.js';
import { htmlIndicador, conMicrofono, prenderMicrofono, apagarMicrofono, empezarRondaMicrofono, terminarRondaMicrofono, audioEntre, ADELANTO } from './limpio.js';
import { guardarRonda, conEncuadre, comprimirAudio, nombreNuevo, guardarFoto, borrarFoto, fotosQueEmpiezan } from './rondas.js';
import { abrirCargarVideo, salirDeCargarVideo } from './cargar-video.js';
import { encajarRotulos } from './pantalla.js';
import { seMuestra, SELLOS, botonesRespuesta } from './respuestas.js';
import { htmlFichas, fichaSonidos, fichaMicrofono, fichaReloj, abrirRelojFijo, abrirAjusteComun, abrirHoja, cerrarHoja, opcion } from './ajustes.js';
import { archivoDeEdiciones, nombreDeArchivo, leerEdiciones, conOtroId, nombreDeCopia } from './falta-archivo.js';
import { registrarEnPapelera, aLaPapelera, recuperarItem, avisarBorrado, DIAS_EN_PAPELERA } from './papelera.js';
import { entregar as entregarArchivo } from './compartir.js';
import { prepararQuien, dibujarQuien } from './quien-video.js';
import { prepararPase, dibujarPase, textoMonto, cajaDeFotoPase, marcarFotoPase, coloresFlecha, muestraCartel } from './pase-video.js';
import { prepararJuntos, dibujarJuntosCancha, coloresJuntos, LUGARES_JUNTOS, CLAVES_JUNTOS, colorDeEscudo, coloresDeEscudo, recorteDe, cuadroNuevo, muestraJuntos, dibujarRecorte, ZOOM_CARTA, GIRO_CARTA } from './juntos-video.js';
import { tonosDe, estiloDe, deCarrera, prepararFalta, dibujarFalta, opacidadDe, OPACIDAD_MIN, OPACIDAD_MAX, FORMAS_MARCO, FORMAS_VIEJAS, BASTONES_MIN, BASTONES_MAX, FRANJAS_MAX, marcoDe, pintarMarco, cajaDeFoto, moverDentro, conMover, FOTO_TAM, marcarFoto, cajaFondo, pintarFondo, ZOOM_MAX, letraSobre, piezas as PZ } from './falta-video.js';

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function leer(clave, porDefecto) {
    try {
        const v = localStorage.getItem(clave);
        return v ? JSON.parse(v) : porDefecto;
    } catch {
        return porDefecto;
    }
}
function guardar(clave, valor) {
    try {
        localStorage.setItem(clave, JSON.stringify(valor));
    } catch {
        /* sin lugar para guardar: no pasa nada */
    }
}
const CLAVE = 'pfc:falta:ediciones';
const CLAVE_RELOJ = 'pfc:falta:reloj';
const RELOJES = [0, 15, 30, 45, 60];
const MAX_EQUIPOS_FALTA = 5; // los que entran en la fila del tablero (como en la carrera)
const CLAVE_RECIENTES = 'pfc:falta:escudos-recientes'; // los últimos escudos de las carpetas que se eligieron
const MAX_RECIENTES = 12;
// Los escudos que PF eligió a mano para un club pegado de Wikipedia (el nombre de Wikipedia → [carpeta, escudo]): la
// próxima vez que aparezca ese club, sale ese (PF, 19/12/2026).
const CLAVE_APRENDIDOS = 'pfc:escudos:aprendidos';
const aprendidos = () => leer(CLAVE_APRENDIDOS, {});
function aprender(club, carpeta, nombre) {
    const k = claveClub(club);
    if (k) guardar(CLAVE_APRENDIDOS, { ...aprendidos(), [k]: [carpeta, nombre] });
}

const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const iconoSi = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const iconoNo = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const iconoOjo = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const iconoSigue = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const iconoVolver = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/></svg>';
const iconoOtro = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/></svg>';
const iconoBajar = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>';
const iconoCompartir = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M5 12v7.5h14V12"/></svg>';
const iconoOnda = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2"/></svg>';
const iconoComentario = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 01-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1121 12z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01" stroke-width="3.2"/></svg>';
const flechaCarrera = '<svg class="flecha-carrera" width="30" height="14" viewBox="0 0 30 14" aria-hidden="true"><path d="M1 7h25M20 1.5L27 7l-7 5.5" fill="none" stroke="#0b0b0b" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// ---------- Las ediciones ----------
const ediciones = () => leer(CLAVE, []).filter((e) => e && typeof e.id === 'string');
const edicionDe = (id) => ediciones().find((e) => e.id === id) ?? null;
function guardarEdicion(ed) {
    const todas = ediciones();
    const i = todas.findIndex((e) => e.id === ed.id);
    i >= 0 ? (todas[i] = ed) : todas.push(ed);
    guardar(CLAVE, todas);
}
const nuevoId = (letra) => letra + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
// Una edición de «Adivinar la transferencia» armada desde la página de un club (js/transferencias-club.js, PF,
// 20/12/2026): las ventas o las compras más caras, con los escudos, el monto y el año; la foto la pone PF después. Si ya
// hay una de ese club y esa lista (`origen`), se le suman al final los pases que no tenía (`deMapaFut`: el id del pase en
// MapaFut). Devuelve la edición y cuántos se sumaron.
export function edicionDeClub(origen, nombre, pases) {
    const ed = ediciones().find((e) => e.juego === 'pase' && e.origen === origen) ?? { id: nuevoId('e'), nombre, tonos: null, jugadores: [], juego: 'pase', origen };
    const ya = new Set((ed.jugadores ?? []).map((j) => j.deMapaFut).filter(Boolean));
    const nuevos = pases.filter((p) => !ya.has(p.id)).map((p) => ({
        id: nuevoId('j'), nombre: p.jugador, esc: p.esc.map((e) => ({ club: e.club, anios: '', src: e.src })), falta: null, monto: p.monto, anio: p.anio, deMapaFut: p.id
    }));
    ed.jugadores = [...(ed.jugadores ?? []), ...nuevos];
    guardarEdicion(ed);
    return { ed, sumados: nuevos.length };
}

// ---------- Los juegos de ediciones (PF, 19/12/2026) ----------
// Estas pantallas (las ediciones, la edición con su fondo, marco y colores, cada jugador, el juego acostado y «Cargar
// video») son compartidas por tres formatos, cada uno con su motor: lo que cambia la forma de jugar lo dice el motor,
// nunca una regla de otro. Cada edición es de un juego (`ed.juego`; las de antes, sin juego, son de falta) y se guarda
// con las demás en pfc:falta:ediciones. El dibujo de cada uno, en su *-video.js; su ronda, en js/juegos-ronda.js.
const MOTOR_FALTA = {
    id: 'falta',
    ruta: '#/falta',
    titulo: '¿Qué equipo falta?',
    pregunta: '¿QUÉ EQUIPO FALTA?',
    bajada: 'La carrera de un jugador con un escudo tapado: el hincha dice cuál falta. Cada edición (por ejemplo, «Colombianos») tiene su fondo, sus colores y sus jugadores.',
    notaJugadores: 'Salen en este orden. Tocá uno para cambiar su foto, sus equipos, cuál se tapa o sus colores.',
    maxEquipos: 5,
    tapar: true,
    anios: true,
    wiki: true,
    // Listo para jugar: nombre, al menos dos equipos y cuál falta.
    listo: (j) => Boolean(j.nombre?.trim()) && j.esc?.length >= 2 && Number.isInteger(j.falta) && j.falta >= 0 && j.falta < j.esc.length,
    aviso: (j) => (!j.nombre?.trim() ? 'Falta el nombre' : (j.esc?.length ?? 0) < 2 ? 'Faltan los equipos (al menos 2)' : !MOTOR_FALTA.listo(j) ? 'Falta elegir cuál se tapa' : ''),
    resumen: (j) => (j.esc ?? []).map((e, i) => (i === j.falta ? '?' : e.club)).join(' → '),
    datos: (j) => ({ falta: j.falta }),
    preparar: (r) => prepararFalta(r),
    dibujar: (c, t, r, m) => dibujarFalta(c, t, r, m),
    enLienzo: false, // el juego acostado se arma con el tablero de siempre (pintarCarrera)
    fraseAcierto: 'aparece el escudo que falta',
    queAparece: 'la carrera'
};
const MOTOR_QUIEN = {
    id: 'quien',
    ruta: '#/quien',
    titulo: '¿Quién es? Por su carrera',
    pregunta: '¿QUIÉN ES?',
    bajada: 'La carrera de un jugador, escudo por escudo, con su silueta: el hincha dice quién es. Con ACERTÓ aparece la foto y el nombre. Cada edición tiene su fondo, sus colores y sus jugadores.',
    notaJugadores: 'Salen en este orden. Tocá uno para cambiar su foto, sus equipos o sus colores.',
    maxEquipos: 5,
    tapar: false,
    anios: true,
    wiki: true,
    // Con un solo equipo alcanza (PF, 20/12/2026: «si es un solo equipo, que me deje colocarlo», como Giggs).
    listo: (j) => Boolean(j.nombre?.trim()) && j.esc?.length >= 1,
    aviso: (j) => (!j.nombre?.trim() ? 'Falta el nombre' : !j.esc?.length ? 'Falta al menos un equipo' : ''),
    resumen: (j) => (j.esc ?? []).map((e) => e.club).join(' → '),
    datos: () => ({ falta: null }),
    preparar: (r) => prepararQuien(r),
    dibujar: (c, t, r, m) => dibujarQuien(c, t, r, m),
    enLienzo: true,
    fraseAcierto: 'aparecen la foto y el nombre',
    queAparece: 'la carrera'
};
const MOTOR_PASE = {
    id: 'pase',
    ruta: '#/pase',
    titulo: 'Adivinar la transferencia',
    pregunta: 'ADIVINAR LA TRANSFERENCIA',
    bajada: 'Un pase: de qué club salió, a cuál fue y cuánto se pagó (o «LIBRE»), con la silueta del jugador. El hincha dice quién es; con ACERTÓ aparece la foto y el nombre.',
    notaJugadores: 'Salen en este orden. Tocá uno para cambiar su foto, su pase, el monto o sus colores.',
    maxEquipos: 2,
    tapar: false,
    anios: false,
    wiki: false,
    listo: (j) => Boolean(j.nombre?.trim()) && j.esc?.length === 2 && Boolean(String(j.monto ?? '').trim()),
    aviso: (j) => (!j.nombre?.trim() ? 'Falta el nombre' : (j.esc?.length ?? 0) < 2 ? 'Faltan los dos clubes' : !String(j.monto ?? '').trim() ? 'Falta el monto (o LIBRE)' : ''),
    resumen: (j) => `${(j.esc ?? []).map((e) => e.club).join(' → ')}${j.monto ? ` · ${textoMonto(j.monto)}` : ''}${j.anio ? ` · ${j.anio}` : ''}`,
    datos: (j) => ({ falta: null, monto: String(j.monto ?? '').trim(), anio: String(j.anio ?? '').trim() }),
    preparar: (r) => prepararPase(r),
    dibujar: (c, t, r, m) => dibujarPase(c, t, r, m),
    caja: (cc) => cajaDeFotoPase(cc), // la foto va apenas más chica que en los otros y se corta en la placa
    marcar: (c, cc) => marcarFotoPase(c, cc),
    enLienzo: true,
    fraseAcierto: 'aparecen la foto y el nombre',
    queAparece: 'el pase'
};
// ¿Dónde jugaron juntos? (PF, 20/12/2026): cada uno de la lista es una pareja (dos nombres y dos fotos, con su
// encuadre en la figurita) y un solo club, el que hay que adivinar. Se juega acostado con las figuritas (el tablero de
// la edición) y el video sale sin fondo, para encima de la grabación (js/juntos-video.js y su ronda en
// js/juegos-ronda.js).
const nombre2De = (j) => String(j.nombre2 ?? '').trim();
const MOTOR_JUNTOS = {
    id: 'juntos',
    ruta: '#/juntos',
    titulo: '¿Dónde jugaron juntos?',
    pregunta: '¿DÓNDE JUGARON JUNTOS?',
    bajada: 'Dos jugadores en dos figuritas: el hincha dice en qué club jugaron juntos. Con ACERTÓ, el escudo con «?» gira y aparece el del club. Cada edición tiene su fondo, sus colores y sus parejas; el video sale sin fondo, para ponerlo encima de la grabación.',
    notaJugadores: 'Salen en este orden. Tocá una para cambiar los nombres, las fotos o el club.',
    maxEquipos: 1,
    tapar: false,
    anios: false,
    wiki: false,
    pareja: true,
    listo: (j) => Boolean(j.nombre?.trim()) && Boolean(nombre2De(j)) && j.esc?.length === 1,
    aviso: (j) => (!j.nombre?.trim() || !nombre2De(j) ? 'Faltan los nombres' : (j.esc?.length ?? 0) < 1 ? 'Falta el club' : ''),
    resumen: (j) => j.esc?.[0]?.club ?? '',
    datos: (j) => ({ falta: null, nombre2: nombre2De(j), placa2: (nombre2De(j) || 'Nombre y apellido').toUpperCase(), cuadro: j.cuadro ?? null, cuadro2: j.cuadro2 ?? null, color: j.color ?? null, color2: j.color2 ?? null, placaColor: j.placaColor ?? null, placaSombra: j.placaSombra ?? null, placaLetra: j.placaLetra ?? null }),
    extra: (ed, j, imgs) => ({ foto2: imgs.get(claveFoto2(ed.id, j.id)) ?? null }),
    preparar: (r) => prepararJuntos(r),
    dibujar: (c, t, r, m) => dibujarJuntosCancha(c, t, r, m),
    caja: () => null, // las fotos se encuadran en su figurita, en el bloque 1
    enLienzo: true,
    fraseAcierto: 'aparece el escudo del club',
    queAparece: 'la pareja'
};
const MOTORES = { falta: MOTOR_FALTA, quien: MOTOR_QUIEN, pase: MOTOR_PASE, juntos: MOTOR_JUNTOS };
// Los nombres de una pareja («Enzo Fernández y Julián Álvarez»); en los otros, el del jugador.
const nombreDe = (j) => (M.pareja ? [j.nombre?.trim(), nombre2De(j)].filter(Boolean).join(' y ') : j.nombre?.trim() ?? '');
export const motorDe = (ed) => MOTORES[ed?.juego] ?? MOTOR_FALTA;
let M = MOTOR_FALTA; // el juego de la pantalla que está abierta
// Las del juego que está abierto.
const delJuego = (ed) => motorDe(ed) === M;
const listo = (j) => M.listo(j);

// Los escudos de las carpetas que usa una edición se piden al abrirla, así quedan guardados para jugar sin señal en
// la cancha (los guarda sw.js, y pasan de una versión a la siguiente: PF, 17/12/2026).
function guardarEscudosSinSenal(ed) {
    if (!navigator.onLine) return;
    const srcs = new Set((ed.jugadores ?? []).flatMap((j) => (j.esc ?? []).map((e) => e.src)).filter((s) => s?.startsWith('escudos-pf/')));
    for (const s of srcs) fetch(s).catch(() => {});
}

// Las imágenes de una edición: el fondo, las fotos y los escudos subidos (claves «falta:<edición>:…»).
const claveFondo = (ed) => `falta:${ed}:fondo`;
const claveBandera = (ed) => `falta:${ed}:bandera`; // la imagen del marco con forma «Bandera», si se subió una
// La bandera del marco: la del país elegido (ed.marco.pais, de banderas-h/, las horizontales de PF, que andan sin
// señal) o, si no se eligió país, la que se subió.
function banderaDe(ed, imgs) {
    const pais = ed?.marco?.pais;
    if (pais && BANDERAS_H.includes(pais)) return encodeURI(`banderas-h/${pais}.webp`);
    return imgs.get(claveBandera(ed.id)) ?? null;
}
const claveFoto = (ed, j) => `falta:${ed}:foto:${j}`;
const claveFoto2 = (ed, j) => `falta:${ed}:foto2:${j}`; // la del segundo jugador, en ¿Dónde jugaron juntos?
// El fondo del ACERTÓ (de la edición y propio de un jugador) y la bandera del marco propio de un jugador (PF, 19/12/2026).
const claveFondoAcerto = (ed) => `falta:${ed}:fondo-acerto`;
const claveFondoAcertoJugador = (ed, j) => `falta:${ed}:fondo-acerto-jugador:${j}`;
const claveBanderaJugador = (ed, j) => `falta:${ed}:bandera-jugador:${j}`;
// El marco y los colores propios de un jugador, como van a la ronda (ver deCarrera en js/falta-video.js): copiados
// enteros de otra edición (j.estilo: { tonos, marco, desde, nombre }) o elegidos a mano (j.estilo: { tonos, marco, mano },
// ver suyosDe).
function estiloDeJugador(ed, j, imgs) {
    const e = j?.estilo;
    if (!e) return null;
    const bandera = banderaDeJugador(ed, j, imgs);
    if (!Array.isArray(e.mano)) return { tonos: e.tonos ?? null, marco: e.marco ?? null, bandera };
    const v = edicionDeJugador(ed, j);
    return { tonos: v.tonos, marco: v.marco ?? null, bandera };
}
// La bandera del marco de un jugador: si el marco es suyo, la del país que eligió, la que subió o la que se copió; si no,
// la de la edición.
function banderaDeJugador(ed, j, imgs) {
    if (!suyosDe(j).includes('marco')) return banderaDe(ed, imgs);
    const pais = j.estilo.marco?.pais;
    if (pais && BANDERAS_H.includes(pais)) return encodeURI(`banderas-h/${pais}.webp`);
    return imgs.get(claveBanderaJugador(ed.id, j.id)) ?? (Array.isArray(j.estilo.mano) ? imgs.get(claveBandera(ed.id)) : null) ?? null;
}
// Si hay una bandera subida para su marco: la suya o, si no se copió de otra edición, la de la edición.
const conBanderaSubida = (ed, j, imgs) => imgs.has(claveBanderaJugador(ed.id, j.id)) || ((!j.estilo || Array.isArray(j.estilo.mano)) && imgs.has(claveBandera(ed.id)));
// Lo de cada jugador que va a la ronda además de lo de siempre: su estilo y su fondo del ACERTÓ, si tiene.
const extrasDe = (ed, j, imgs) => {
    const x = {};
    const estilo = estiloDeJugador(ed, j, imgs);
    if (estilo) x.estilo = estilo;
    const fa = imgs.get(claveFondoAcertoJugador(ed.id, j.id));
    if (fa) x.fondoAcerto = fa;
    return x;
};
const claveFondoJugador = (ed, j) => `falta:${ed}:fondo-jugador:${j}`;
const claveEscudo = (ed, n) => `falta:${ed}:escudo:${n}`;
async function imagenesDe(ed) {
    const lista = await fotosQueEmpiezan(`falta:${ed}:`);
    return new Map(lista.map((f) => [f.clave, f.foto]));
}
// El src de un escudo: los de las carpetas, su archivo; los subidos, «idb:<clave>», que se busca en las imágenes.
const srcDe = (src, imgs) => (src?.startsWith('idb:') ? imgs.get(src.slice(4)) ?? '' : src ?? '');
const srcCarpeta = (carpeta, nombre) => encodeURI(`escudos-pf/${carpeta}/${nombre}.webp`);

// Achica una imagen subida: el fondo hasta 1920 de ancho en JPEG; las fotos y los escudos, sin el aire transparente
// de alrededor y hasta `lado`, en WebP (o PNG si el navegador no hace WebP).
// La foto de un jugador puesta después, en la pantalla de la ronda (PF, 17/12/2026: «muchas veces capaz que grabemos sin
// la foto del jugador y después se la agregamos»): se achica igual que en la edición y queda también en ese jugador de
// la edición (si sigue estando), así la próxima ronda ya sale con ella.
export const fotoDeJugador = (archivo) => achicar(archivo, { lado: 700, recortar: true });
export function guardarMoverDeJugador(edId, jid, mover) {
    const ed = edicionDe(edId);
    const j = ed?.jugadores?.find((x) => x.id === jid);
    if (!j) return false;
    if (conMover(mover)) j.mover = { x: mover.x ?? 0, y: mover.y ?? 0, ...(mover.z && mover.z !== 1 ? { z: mover.z } : {}) };
    else delete j.mover;
    guardarEdicion(ed);
    return true;
}
export async function guardarFotoDeJugador(edId, jid, foto) {
    if (!edicionDe(edId)?.jugadores?.some((j) => j.id === jid)) return false;
    await guardarFoto(claveFoto(edId, jid), foto, { fecha: Date.now() });
    guardarMoverDeJugador(edId, jid, null); // una foto nueva arranca en el medio
    return true;
}

// En Rondas, «Traer lo que cambié en la edición» (como en «Mano a mano»): el marco, los colores (los de la edición y los
// de cada jugador), los fondos, las fotos, los nombres y los escudos como están ahora. Las marcas y el equipo que se tapa
// quedan como se grabó. Los jugadores van por su id: el que ya no está en la edición queda como estaba. Devuelve solo lo
// que cambia; null si esa edición ya no está.
export async function aspectoDeFalta(r) {
    const ed = edicionDe(r.edicion);
    if (!ed) return null;
    M = motorDe(ed);
    const imgs = await imagenesDe(ed.id);
    const ahora = new Map(listaDeJuego(ed, imgs).map((j) => [j.id, j]));
    return {
        fondo: imgs.get(claveFondo(ed.id)) ?? null,
        fondoAcerto: imgs.get(claveFondoAcerto(ed.id)) ?? null,
        opacidad: opacidadDe(ed),
        encuadre: ed.encuadre ?? null,
        tonos: tonosCompletos(ed),
        marco: ed.marco ?? null,
        bandera: banderaDe(ed, imgs),
        carreras: (r.carreras ?? []).map((cc) => {
            const j = ahora.get(cc.id);
            if (!j) return cc;
            const { estilo, fondoAcerto, ...lo } = cc; // lo que pudo tener propio y ahora no
            return { ...lo, ...j, foto: j.foto ?? cc.foto ?? null, falta: cc.falta, esc: j.esc.length === cc.esc?.length ? j.esc : cc.esc };
        })
    };
}

function achicar(archivo, { lado, recortar = false, jpeg = false }) {
    return new Promise((ok, mal) => {
        const url = URL.createObjectURL(archivo);
        const im = new Image();
        im.onload = () => {
            let [sx, sy, sw, sh] = [0, 0, im.naturalWidth, im.naturalHeight];
            if (recortar) {
                const k = Math.min(1, 400 / Math.max(sw, sh));
                const m = document.createElement('canvas');
                m.width = Math.max(1, Math.round(sw * k));
                m.height = Math.max(1, Math.round(sh * k));
                const mc = m.getContext('2d', { willReadFrequently: true });
                mc.drawImage(im, 0, 0, m.width, m.height);
                const d = mc.getImageData(0, 0, m.width, m.height).data;
                let x0 = m.width, y0 = m.height, x1 = -1, y1 = -1;
                for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) if (d[(y * m.width + x) * 4 + 3] > 12) {
                    if (x < x0) x0 = x;
                    if (x > x1) x1 = x;
                    if (y < y0) y0 = y;
                    if (y > y1) y1 = y;
                }
                if (x1 >= 0) {
                    sx = Math.max(0, Math.floor((x0 - 1) / k));
                    sy = Math.max(0, Math.floor((y0 - 1) / k));
                    sw = Math.min(im.naturalWidth, Math.ceil((x1 + 2) / k)) - sx;
                    sh = Math.min(im.naturalHeight, Math.ceil((y1 + 2) / k)) - sy;
                }
            }
            const e = Math.min(1, jpeg ? lado / sw : lado / Math.max(sw, sh));
            const c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(sw * e));
            c.height = Math.max(1, Math.round(sh * e));
            const cc = c.getContext('2d');
            cc.imageSmoothingQuality = 'high';
            cc.drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height);
            URL.revokeObjectURL(url);
            if (jpeg) return ok(c.toDataURL('image/jpeg', 0.9));
            const webp = c.toDataURL('image/webp', 0.92);
            ok(webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/png'));
        };
        im.onerror = () => {
            URL.revokeObjectURL(url);
            mal(new Error('No se pudo abrir esa imagen.'));
        };
        im.src = url;
    });
}

// Estas pantallas escuchan cambios en #app (onchange, oninput…): al ir a otra pantalla se sacan, para que no
// agarren los campos de otro formato (salirDeFalta, que app.js llama en cada cambio de pantalla).
let escuchando = null;
function escuchar(app) {
    escuchando = app;
}
function dejarDeEscuchar() {
    if (!escuchando) return;
    escuchando.onchange = escuchando.oninput = escuchando.onfocusin = escuchando.onpointerdown = null;
    escuchando = null;
}

// ---------- Lista de ediciones ----------
export function faltaEdiciones(app, juego = 'falta') {
    M = MOTORES[juego] ?? MOTOR_FALTA;
    app.onclick = null;
    const todas = ediciones().filter(delJuego);
    const tarjetas = todas.map((ed) => {
        const t = tonosDe(ed);
        const n = (ed.jugadores ?? []).length;
        return `<a class="club" href="${M.ruta}/${encodeURIComponent(ed.id)}">
  <span class="franjas"><span style="background:${t.marco}"></span><span style="background:${t.placa}"></span><span style="background:${t.sombra}"></span></span>
  <strong>${esc(ed.nombre || 'Sin nombre')}</strong>
  <small>${n} ${n === 1 ? 'jugador' : 'jugadores'}</small>
</a>`;
    }).join('');
    app.innerHTML = `
<section class="pagina falta-inicio">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="marca">PF CANCHA</p></div>
  <p class="paso">CON EL CELULAR ACOSTADO</p>
  <h1 class="titulo">${esc(M.titulo)}</h1>
  <p class="bajada">${esc(M.bajada)}</p>
  ${todas.length ? `<div class="clubes">${tarjetas}</div>` : '<p class="nota">Todavía no hay ediciones. Creá la primera acá abajo.</p>'}
  <form class="cat-nombre falta-nueva" id="falta-nueva">
    <input id="falta-nueva-nombre" type="text" placeholder="Nombre de la edición nueva" aria-label="Nombre de la edición nueva" maxlength="40">
    <button class="boton" type="submit">+ Crear</button>
  </form>
  <div class="falta-archivos">
    <label class="boton gris">Recibir edición<input id="falta-recibir" type="file" accept=".json,application/json" hidden></label>
    ${todas.length ? '<button class="boton gris" type="button" id="falta-guardar-todas">Guardar todas</button>' : ''}
  </div>
  <p class="ronda-nota falta-archivo-nota" id="falta-archivo-nota" role="status" hidden></p>
</section>`;
    document.getElementById('falta-nueva').onsubmit = (e) => {
        e.preventDefault();
        const nombre = document.getElementById('falta-nueva-nombre').value.trim();
        if (!nombre) return document.getElementById('falta-nueva-nombre').focus();
        const ed = { id: nuevoId('e'), nombre, tonos: null, jugadores: [], ...(M.id === 'falta' ? {} : { juego: M.id }) };
        guardarEdicion(ed);
        location.hash = `${M.ruta}/${encodeURIComponent(ed.id)}`;
    };
    const decir = notaEn('falta-archivo-nota');
    // Las imágenes de todas se piden ya, así al tocar «Guardar todas» el archivo sale en el momento (el iPhone solo deja
    // abrir el menú de compartir enseguida del toque).
    const imagenesDeTodas = todas.length ? fotosQueEmpiezan('falta:') : null;
    const guardarTodas = document.getElementById('falta-guardar-todas');
    if (guardarTodas) guardarTodas.onclick = async () => {
        try {
            const fotos = await imagenesDeTodas;
            const lista = ediciones().filter(delJuego).map((ed) => ({ ed, imgs: new Map(fotos.filter((f) => f.clave.startsWith(`falta:${ed.id}:`)).map((f) => [f.clave, f.foto])) }));
            const dia = new Date().toISOString().slice(0, 10);
            entregar(archivoDeEdiciones(lista, nombreDeArchivo(`Ediciones ${dia}`)), decir, lista.length);
        } catch (err) {
            decir(`No se pudo armar el archivo (${err?.message || err}). Mandale una captura de esto a Claude.`, true);
        }
    };
    document.getElementById('falta-recibir').onchange = async (e) => {
        const archivo = e.target.files?.[0];
        e.target.value = '';
        if (archivo) await recibir(app, archivo, decir);
    };
}

// ---------- La papelera (js/papelera.js) ----------
// Las imágenes de lo que está en la papelera quedan guardadas hasta que se borra del todo. Al borrar del todo, solo se
// borran si no volvió a aparecer lo mismo (por ejemplo, la edición recibida de nuevo con «Recibir edición»).
registrarEnPapelera('falta-edicion', {
    rotulo: (it) => `Edición de «${motorDe(it.edicion).titulo}» · ${(it.edicion?.jugadores ?? []).length} jugadores`,
    recuperar: (it) => {
        if (edicionDe(it.edicion.id)) return `«${it.nombre}» ya está en tus ediciones.`;
        guardarEdicion(it.edicion);
        return '';
    },
    borrar: (it) => {
        if (edicionDe(it.edicion.id)) return;
        fotosQueEmpiezan(`falta:${it.edicion.id}:`).then((fs) => fs.forEach((f) => borrarFoto(f.clave).catch(() => {})));
    }
});
registrarEnPapelera('falta-jugador', {
    rotulo: (it) => `Jugador de «${it.nombreEdicion}» (${motorDe(edicionDe(it.edicion)).titulo})`,
    recuperar: (it) => {
        const ed = edicionDe(it.edicion);
        if (!ed) return `Primero recuperá la edición «${it.nombreEdicion}».`;
        if ((ed.jugadores ?? []).some((j) => j.id === it.jugador.id)) return `${it.nombre} ya está en «${ed.nombre}».`;
        ed.jugadores = ed.jugadores ?? [];
        ed.jugadores.splice(Math.min(it.pos, ed.jugadores.length), 0, it.jugador);
        guardarEdicion(ed);
        return '';
    },
    borrar: (it) => {
        const ed = edicionDe(it.edicion);
        if (ed?.jugadores?.some((j) => j.id === it.jugador.id)) return;
        for (const f of [claveFoto, claveFoto2, claveFondoJugador, claveFondoAcertoJugador, claveBanderaJugador]) borrarFoto(f(it.edicion, it.jugador.id)).catch(() => {});
    }
});

// ---------- Compartir y recibir ediciones (el archivo, en falta-archivo.js) ----------
function notaEn(id) {
    return (texto, mal) => {
        const nota = document.getElementById(id);
        if (!nota) return;
        nota.hidden = false;
        nota.classList.toggle('rojo', !!mal);
        nota.textContent = texto;
    };
}
// Como «Guardar en Archivos» de las rondas: en el celular, el menú de compartir; en la compu, a Descargas (compartir.js).
function entregar(archivo, decir, cuantas) {
    entregarArchivo(archivo, decir, { que: cuantas === 1 ? 'la edición' : 'las ediciones', donde: `${M.titulo} › «Recibir edición»` });
}

// Si ya está (el mismo id: se la pasó uno mismo o se la devolvió un amigo), pregunta. Devuelve 'reemplazar', 'copia' o
// 'cancelar' (también si cierra la hoja sin elegir).
function preguntar(app, nombre, copia, varias) {
    return new Promise((ok) => {
        let que = 'cancelar';
        abrirHoja(app, {
            armar: () => ({
                titulo: `«${nombre}» ya está`,
                cuerpo:
                    opcion('data-que="reemplazar"', 'Reemplazar', 'Queda la que llegó. La que tenías se borra, con sus fotos.', false) +
                    opcion('data-que="copia"', 'Guardar como copia', `Quedan las dos: la que llegó se llama «${copia}».`, false) +
                    opcion('data-que="cancelar"', varias ? 'No guardar esta' : 'Cancelar', varias ? 'Sigue con las demás.' : 'No se guarda nada.', false)
            }),
            tocar: (e) => {
                const b = e.target.closest('[data-que]');
                if (!b) return;
                que = b.dataset.que;
                return 'cerrar';
            },
            alCerrar: () => ok(que)
        });
    });
}

// Guarda una edición que llegó: primero las imágenes y después la edición; si no hay lugar, no queda nada a medias
// (salvo al reemplazar, donde las imágenes que ya se pisaron quedan, y la edición sigue como estaba).
async function guardarRecibida(ed, imagenes, reemplazar) {
    const prefijo = `falta:${ed.id}:`;
    const viejas = reemplazar ? (await fotosQueEmpiezan(prefijo)).map((f) => f.clave) : [];
    const puestas = [];
    try {
        for (const [clave, foto] of Object.entries(imagenes)) {
            await guardarFoto(prefijo + clave, foto, { fecha: Date.now() });
            puestas.push(prefijo + clave);
        }
        const todas = ediciones();
        const i = todas.findIndex((x) => x.id === ed.id);
        i >= 0 ? (todas[i] = ed) : todas.push(ed);
        localStorage.setItem(CLAVE, JSON.stringify(todas));
    } catch (err) {
        if (!reemplazar) for (const c of puestas) borrarFoto(c).catch(() => {});
        throw err;
    }
    for (const c of viejas) if (!puestas.includes(c)) borrarFoto(c).catch(() => {});
}

async function recibir(app, archivo, decir) {
    let lista;
    try {
        lista = leerEdiciones(await archivo.text());
    } catch (err) {
        return decir(err?.message || 'No se pudo abrir ese archivo.', true);
    }
    const hechas = [];
    for (const { ed, imagenes } of lista) {
        const ya = edicionDe(ed.id);
        let que = 'nueva';
        if (ya) {
            que = await preguntar(app, ya.nombre, nombreDeCopia(ed.nombre, ediciones().map((x) => x.nombre)), lista.length > 1);
            if (que === 'cancelar') continue;
        }
        let final = ed;
        if (que === 'copia') {
            final = conOtroId(ed, nuevoId('e'));
            final.nombre = nombreDeCopia(ed.nombre, ediciones().map((x) => x.nombre));
        }
        try {
            await guardarRecibida(final, imagenes, que === 'reemplazar');
        } catch {
            decir(`No se pudo guardar «${final.nombre}»: no hay lugar en este ${matchMedia('(pointer: fine)').matches ? 'equipo' : 'celular'}. Liberá espacio y probá de nuevo.${hechas.length ? ` Las anteriores sí quedaron.` : ''}`, true);
            if (hechas.length && location.hash === M.ruta) faltaEdiciones(app, M.id);
            return;
        }
        hechas.push({ ed: final, que });
    }
    if (!hechas.length) return decir('No se guardó nada.');
    if (lista.length === 1) return (location.hash = `${motorDe(hechas[0].ed).ruta}/${encodeURIComponent(hechas[0].ed.id)}`);
    if (location.hash === M.ruta) faltaEdiciones(app, M.id);
    const cuenta = (q) => hechas.filter((h) => h.que === q).length;
    const n = hechas.length;
    const partes = [[cuenta('nueva'), 'nueva', 'nuevas'], [cuenta('reemplazar'), 'reemplazada', 'reemplazadas'], [cuenta('copia'), 'como copia', 'como copia']]
        .filter(([k]) => k)
        .map(([k, uno, varios]) => (n === 1 ? uno : `${k} ${k === 1 ? uno : varios}`));
    notaEn('falta-archivo-nota')(`Listo: ${n === 1 ? 'llegó 1 edición' : `llegaron ${n} ediciones`} (${partes.join(', ')}).`);
}

// Cada edición se abre en la dirección de su juego (una de «¿Quién es?» que llega por #/falta/… pasa a #/quien/…).
function enSuJuego(ed) {
    M = motorDe(ed);
    if (location.hash.startsWith(`${M.ruta}/`)) return true;
    location.hash = M.ruta + location.hash.replace(/^#\/[^/]+/, '');
    return false;
}

// ---------- Una edición: el fondo, los colores y los jugadores ----------
// De dónde se toman los colores en la pantalla que está abierta: `ref`, la bandera o el escudo elegido (js/colores-de.js),
// y `a`, el color marcado. Cada edición y cada jugador recuerda el suyo mientras la app está abierta (por su dirección).
let pipeta = { ref: null, a: 'marco' };
const referencias = new Map();
const abrirPipeta = (hash, ed) => (pipeta = { ref: referencias.get(hash) ?? null, a: marcoDe(ed).forma === 'bandera' ? 'placa' : 'marco' });
// Los colores de la edición con los del marco (marco2 y marco3), si los tiene: así viajan a la ronda y al video.
const HEX = /^#[0-9A-F]{6}$/i;
function tonosCompletos(ed) {
    const t = { ...tonosDe(ed) };
    for (const k of ['marco2', 'marco3', 'flecha', 'flechaSombra', 'flechaLetra', 'placaLetra', ...CLAVES_JUNTOS]) if (HEX.test(ed?.tonos?.[k] ?? '')) t[k] = ed.tonos[k].toUpperCase();
    if (['club', 'todas'].includes(ed?.alAcertar)) t.alAcertar = ed.alAcertar; // ¿Dónde jugaron juntos?: los colores al acertar
    return t;
}
// Los colores que se eligen en «El marco y los colores», según la forma: los del marco que usa, la placa y la sombra.
function lugaresDe(ed) {
    const m = marcoDe(ed);
    // Con una bandera, el color solo se ve en la franja del barrido (y en el juego acostado de «¿Qué equipo falta?»).
    const marco = m.colores.length === 1 ? [['marco', m.forma === 'bandera' ? 'Color del barrido' : 'Color']] : m.colores.map((_, i) => [i ? `marco${i + 1}` : 'marco', `Color ${i + 1}`]);
    // En la transferencia, también los colores del cartel con forma de flecha (PF, 19/12/2026).
    const flecha = motorDe(ed).id === 'pase' ? [['flecha', 'Flecha'], ['flechaSombra', 'Su sombra'], ['flechaLetra', 'Su letra']] : [];
    // En ¿Dónde jugaron juntos?, los de las figuritas, el escudo del «?» y la placa del ACERTÓ (PF, 20/12/2026).
    // (Sin marco: en la cancha va uno genérico, del color del borde, y en el video no sale: PF, 20/12/2026.)
    if (motorDe(ed).id === 'juntos') return [['placa', 'Placa'], ['sombra', 'Sombra'], ['placaLetra', 'Letra'], ...LUGARES_JUNTOS.filter(([k]) => ed?.alAcertar !== 'club' || !['bordeSi', 'acerto', 'acertoLetra'].includes(k))];
    return [...marco, ['placa', 'Placa'], ['sombra', 'Sombra'], ['placaLetra', 'Letra'], ...flecha];
}

// ---------- El marco y los colores de un jugador (PF, 22/12/2026) ----------
// «Si yo quiero hacer cada color personalizado, para cada una de las gráficas, tendría que poder cambiarlo acá»: en el
// jugador están los mismos controles que en la edición (htmlMarcoColores) y lo que se toca queda solo en él. Va por
// grupo (el marco, la placa del nombre y el cartel del monto): al tocar un color, los otros de su grupo quedan como se
// ven; los grupos que no se tocaron siguen a la edición, aunque después cambie. En j.estilo: `mano`, los grupos que son
// suyos, y `tonos` y `marco` completos (así una versión anterior de la app también lo dibuja). Lo copiado entero de otra
// edición (sin `mano`) son los tres.
const GRUPOS_SUYOS = ['marco', 'placa', 'flecha'];
const grupoDe = (k) => (k.startsWith('marco') ? 'marco' : k.startsWith('flecha') ? 'flecha' : 'placa');
const suyosDe = (j) => (!j?.estilo ? [] : Array.isArray(j.estilo.mano) ? GRUPOS_SUYOS.filter((g) => j.estilo.mano.includes(g)) : GRUPOS_SUYOS);
// La edición como se ve en ese jugador. Los colores van todos sueltos, también los que en la edición salen de otro (el
// segundo y el tercero del marco, los de la flecha): así, al cambiar uno, los demás no se mueven.
function edicionDeJugador(ed, j) {
    if (!j?.estilo) return ed;
    const suyos = suyosDe(j);
    const sueltos = (x) => {
        const t = tonosCompletos(x);
        return { ...t, marco2: t.marco2 ?? t.placa, marco3: t.marco3 ?? t.sombra, ...(motorDe(ed).id === 'pase' ? coloresFlecha({ tonos: t }) : {}) };
    };
    const de = sueltos(ed), su = sueltos({ ...ed, tonos: j.estilo.tonos });
    const tonos = {};
    for (const k of new Set([...Object.keys(de), ...Object.keys(su)])) {
        const v = (suyos.includes(grupoDe(k)) ? su : de)[k];
        if (v !== undefined) tonos[k] = v;
    }
    return { ...ed, tonos, marco: (suyos.includes('marco') ? j.estilo.marco : ed.marco) ?? null };
}
// Cambia colores (`tonos`) o la forma del marco (`marco`) solo en ese jugador.
function ponerSuyo(ed, j, { tonos = {}, marco = null }) {
    const v = edicionDeJugador(ed, { ...j, estilo: j.estilo ?? { mano: [] } });
    const suyos = new Set([...suyosDe(j), ...Object.keys(tonos).map(grupoDe), ...(marco ? ['marco'] : [])]);
    j.estilo = { tonos: { ...v.tonos, ...tonos }, marco: marco ? { ...v.marco, ...marco } : v.marco, mano: GRUPOS_SUYOS.filter((g) => suyos.has(g)) };
}
// Ese grupo vuelve a ser el de la edición.
function soltarSuyo(j, grupo) {
    const quedan = suyosDe(j).filter((g) => g !== grupo);
    if (quedan.length) j.estilo = { tonos: j.estilo.tonos ?? null, marco: j.estilo.marco ?? null, mano: quedan };
    else delete j.estilo;
}

// Los colores en grupos (PF, 20/12/2026: «que te aparezcan bien diferenciados y que te muestre cómo quedaría»): el
// marco, la placa del nombre y, en la transferencia, el cartel del monto; la placa y el cartel con su muestra, que se
// redibuja mientras se mueve el color (pintarMuestras). Los inputs son los de siempre (data-lugar). El último dato, el
// grupo de cada jugador (ver GRUPOS_SUYOS).
const GRUPOS_COLORES = [
    ['Marco', (k) => k.startsWith('marco'), null, 'marco'],
    ['Placa del nombre', (k) => k === 'placa' || k === 'sombra' || k === 'placaLetra', 'placa', 'placa'],
    ['Cartel del monto', (k) => k.startsWith('flecha'), 'flecha', 'flecha']
];
// En ¿Dónde jugaron juntos? (sin marco): las figuritas, la placa, el escudo del «?» y el ¡ACERTÓ!, cada uno con su muestra.
// «Al acertar» (PF, 20/12/2026): de entrada, los colores del club de cada pareja (se eligen en cada pareja: salen del
// escudo); o los mismos para todas, elegidos acá.
const GRUPOS_JUNTOS = [
    ['Figuritas al entrar', (k) => k === 'borde', 'figurita'],
    ['Placa del nombre', (k) => k === 'placa' || k === 'sombra' || k === 'placaLetra', 'placa'],
    ['Escudo «?»', (k) => k.startsWith('incognita'), 'escudo'],
    ['Al acertar', (k) => k === 'bordeSi' || k.startsWith('acerto'), 'alAcertar']
];
const ALTO_MUESTRA = { placa: 110, flecha: 170, figurita: 200, escudo: 150, alAcertar: 180 };
const ROTULO_EN_GRUPO = { placa: 'Placa', sombra: 'Sombra', placaLetra: 'Letra', flecha: 'Cartel', flechaSombra: 'Sombra', flechaLetra: 'Letra', borde: 'Borde', bordeSi: 'Borde', incognita: 'Fondo', incognitaBorde: 'Borde y «?»', acerto: '¡ACERTÓ!', acertoLetra: 'Letra' };
// El nombre del color marcado, con su grupo: «Cartel del monto» o «Cartel del monto, letra».
function nombreLugar(ed, a) {
    const grupo = (motorDe(ed).id === 'juntos' ? GRUPOS_JUNTOS : GRUPOS_COLORES).find(([, es]) => es(a))?.[0] ?? '';
    const suyo = grupo === 'Marco' ? lugaresDe(ed).find(([k]) => k === a)?.[1] : ROTULO_EN_GRUPO[a];
    return !suyo || suyo === 'Color' || a === 'placa' || a === 'flecha' ? grupo : `${grupo}, ${suyo.toLowerCase()}`;
}
// `suyos`, en un jugador: los grupos que son suyos, con «Como la edición» para que dejen de serlo. `forma`: los controles
// de la forma del marco, que van en su grupo.
function gruposDeColores(ed, t, m, { suyos = null, forma = '' } = {}) {
    const juntos = motorDe(ed).id === 'juntos';
    const valor = (k) => (t[k] ?? (k === 'placaLetra' ? letraSobre(t.placa) : undefined) ?? (juntos ? coloresJuntos({ tonos: t, marco: ed.marco }, {})[k] : undefined) ?? coloresFlecha({ tonos: t })[k] ?? (k === 'marco2' ? m.colores[1] : m.colores[2])).toLowerCase();
    const lugares = lugaresDe(ed);
    // Cada color, con los de la bandera o el escudo elegido al lado, para tocar.
    const campo = (k, rotulo) => {
        const v = valor(k);
        const paleta = pipeta.ref ? `<span class="colores-paleta">${paletaDe(pipeta.ref.colores).map((h) => `<button type="button" class="${h === v.toUpperCase() ? 'activo' : ''}" style="background:${h}" data-tomar-color="${k}" data-color="${h}" aria-label="${esc(rotulo)}: ${h}"></button>`).join('')}</span>` : '';
        return `<span class="falta-campo"><label data-label-lugar="${k}"${pipeta.ref && pipeta.a === k ? ' class="apuntado"' : ''}><input type="color" data-lugar="${k}" value="${v}"${k === 'placaLetra' && !t.placaLetra ? ' data-sola' : ''}> ${esc(rotulo)}</label>${paleta}</span>`;
    };
    return `<div class="falta-grupos${pipeta.ref ? ' con-ref' : ''}">${(juntos ? GRUPOS_JUNTOS : GRUPOS_COLORES).map(([titulo, es, muestra, grupo]) => {
        const susLugares = lugares.filter(([k]) => es(k));
        if (muestra === 'alAcertar') {
            const club = t.alAcertar === 'club';
            const modo = `<span class="falta-formas" role="radiogroup" aria-label="Al acertar">${[['club', 'Del club de cada pareja'], ['todas', 'Los mismos para todas']].map(([k, r]) => `<button class="chip${(club ? 'club' : 'todas') === k ? ' activo' : ''}" role="radio" aria-checked="${(club ? 'club' : 'todas') === k}" data-al-acertar="${k}">${r}</button>`).join('')}</span>`;
            const parejas = (ed.jugadores ?? []).filter((j) => j.esc?.length);
            const muestras = club ? (parejas.length ? `<span class="juntos-acertos">${parejas.map((j) => `<span class="juntos-acerto" data-pareja="${esc(j.id)}" style="background:${HEX.test(j.color ?? '') ? j.color : '#2b2b2b'};color:${HEX.test(j.color2 ?? '') ? j.color2 : '#ffffff'}">¡ACERTÓ! <small>${esc(j.esc[0].club)}</small></span>`).join('')}</span>` : '<small class="falta-grupo-nota">Cuando sumes parejas, acá vas a ver el ¡ACERTÓ! de cada una.</small>') : '';
            const etiquetas = club ? '' : susLugares.map(([k, rotulo]) => campo(k, k === 'bordeSi' && !t.bordeSi ? 'Borde (del club)' : ROTULO_EN_GRUPO[k] ?? rotulo)).join('');
            return `<span class="falta-grupo"><b class="falta-grupo-titulo">Al acertar</b>${modo}${club ? `<small class="falta-grupo-nota">Cada pareja usa los colores de su club: el primero en el borde y en el ¡ACERTÓ!, el segundo en la letra. Salen del escudo y se cambian en cada pareja.</small>${muestras}` : `<canvas class="falta-muestra" data-muestra="alAcertar" width="560" height="${ALTO_MUESTRA.alAcertar}" aria-label="Cómo queda al acertar"></canvas><span class="falta-grupo-colores">${etiquetas}</span>`}</span>`;
        }
        if (!susLugares.length) return '';
        const etiquetas = susLugares.map(([k, rotulo]) => campo(k, k === 'bordeSi' && !t.bordeSi ? 'Al acertar (del club)' : ROTULO_EN_GRUPO[k] ?? rotulo)).join('');
        const volver = suyos?.includes(grupo) ? `<button type="button" class="ronda-texto" data-como-edicion="${grupo}">Como la edición</button>` : '';
        const cabeza = `<span class="falta-grupo-cabeza"><b class="falta-grupo-titulo">${titulo}</b>${volver}</span>`;
        if (grupo === 'marco') return `<div class="falta-grupo falta-grupo-marco${volver ? ' suyo' : ''}">${cabeza}<div class="falta-marco-fila"><canvas id="falta-marco-vista" width="384" height="216" aria-label="Cómo queda el marco"></canvas><div class="falta-marco-datos">${forma}<span class="falta-grupo-colores">${etiquetas}</span></div></div></div>`;
        return `<span class="falta-grupo${volver ? ' suyo' : ''}">${cabeza}${muestra ? `<canvas class="falta-muestra" data-muestra="${muestra}" width="560" height="${ALTO_MUESTRA[muestra]}" aria-label="Cómo queda: ${titulo.toLowerCase()}"></canvas>` : ''}<span class="falta-grupo-colores">${etiquetas}</span></span>`;
    }).join('')}</div>`;
}
// Las muestras de la placa y del cartel, con los colores que están puestos en los inputs (así cambian mientras se
// elige), sobre un gris claro como el del tablero sin fondo.
const juntosAbierto = () => M.id === 'juntos';
async function pintarMuestras() {
    const lienzos = [...document.querySelectorAll('canvas[data-muestra]')];
    if (!lienzos.length) return;
    try {
        await document.fonts.load('30px Anton');
    } catch {
        /* sin la letra, con la de reemplazo */
    }
    const color = (k) => document.querySelector(`input[data-lugar="${k}"]`)?.value?.toUpperCase();
    // La letra de la placa que no se eligió es la que se lee sola: cambia con la placa mientras se elige.
    const sola = document.querySelector('input[data-lugar="placaLetra"][data-sola]');
    if (sola) sola.value = letraSobre(color('placa') ?? '#75AADB').toLowerCase();
    for (const lienzo of lienzos) {
        const c = lienzo.getContext('2d');
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.fillStyle = '#DCDCDC';
        c.fillRect(0, 0, lienzo.width, lienzo.height);
        const cual = lienzo.dataset.muestra;
        if (juntosAbierto()) {
            const placa = color('placa') ?? '#75AADB';
            const col = { borde: color('borde'), bordeSi: color('bordeSi') ?? color('borde'), incognita: color('incognita'), incognitaBorde: color('incognitaBorde'), acerto: color('acerto'), acertoLetra: color('acertoLetra'), placa, placaTxt: color('placaLetra') ?? letraSobre(placa), placaSombra: color('sombra') ?? '#FFFFFF' };
            const k = { figurita: 0.3, placa: 1.2, escudo: 0.52, alAcertar: 0.5 }[cual];
            c.setTransform(k, 0, 0, k, lienzo.width / 2, lienzo.height / 2 + (cual === 'figurita' ? -6 : 0));
            muestraJuntos(c, cual, col);
            continue;
        }
        if (cual === 'placa') {
            const bg = color('placa') ?? '#75AADB', sombra = color('sombra') ?? '#FFFFFF';
            c.setTransform(1.35, 0, 0, 1.35, lienzo.width / 2, lienzo.height / 2);
            PZ.inclinado(c, 5, 5, 340, 44, sombra);
            PZ.inclinado(c, 0, 0, 340, 44, bg);
            PZ.textoCentrado(c, 'NOMBRE Y APELLIDO', 0, 0, '28px Anton, Impact, sans-serif', color('placaLetra') ?? letraSobre(bg), 1);
        } else {
            c.setTransform(1.3, 0, 0, 1.3, 0, lienzo.height / 2);
            muestraCartel(c, lienzo.width / 2 / 1.3, 0, { flecha: color('flecha') ?? '#0B0B0B', flechaSombra: color('flechaSombra') ?? '#FFFFFF', flechaLetra: color('flechaLetra') ?? '#FFFFFF' });
        }
    }
}

// ---------- El bloque del marco y los colores, para la edición y para cada jugador ----------
// De dónde tomar los colores (una bandera o un club) y los colores en grupos: el marco, con su forma y su vista chica, la
// placa del nombre y el cartel del monto. `v`: la edición (en un jugador, edicionDeJugador). `suyos`: en un jugador, los
// grupos que son suyos. `subida`: si hay una bandera subida. `rapidos`: los clubes del jugador, [{ nombre, src }].
function htmlMarcoColores(v, { suyos = null, subida = false, rapidos = [] } = {}) {
    const t = tonosCompletos(v), m = marcoDe(v);
    const forma = M.pareja ? '' : `<div class="falta-formas" role="radiogroup" aria-label="Forma del marco">${[...FORMAS_VIEJAS.filter(([k]) => k === m.forma), ...FORMAS_MARCO].map(([k, rotulo]) => `<button class="chip${m.forma === k ? ' activo' : ''}" role="radio" aria-checked="${m.forma === k}" data-forma="${k}">${rotulo}</button>`).join('')}</div>
      ${m.forma === 'bandera' ? `<div class="falta-marco-opciones"><select id="falta-bandera-pais" class="falta-bandera-pais" aria-label="La bandera del marco"><option value="">${subida ? 'La que subiste' : 'Elegí el país…'}</option>${BANDERAS_H.map((n) => `<option${n === v.marco?.pais ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select><label class="boton gris falta-subir">${subida ? 'Subir otra' : '+ Subir una'}<input id="falta-bandera-archivo" type="file" accept="image/*" hidden></label></div>` : ''}
      ${['franjas', 'bastones', 'banda'].includes(m.forma) ? `<div class="falta-marco-opciones"><button class="chip${m.tres ? ' activo' : ''}" data-marco-tres aria-pressed="${m.tres}">${m.tres ? '✓ ' : ''}Con un tercer color</button>${m.forma === 'bastones' ? `<label class="falta-opacidad"><span>Bastones: <b>${m.cantidad}</b></span><input id="falta-bastones" data-cuantos="cantidad" type="range" min="${BASTONES_MIN}" max="${BASTONES_MAX}" step="1" value="${m.cantidad}"></label>` : ''}${m.forma === 'franjas' ? `<label class="falta-opacidad"><span>Franjas: <b>${m.franjas}</b></span><input id="falta-franjas" data-cuantos="franjas" type="range" min="2" max="${FRANJAS_MAX}" step="1" value="${m.franjas}"></label>` : ''}</div>` : ''}`;
    const lugares = lugaresDe(v).map(([k]) => k);
    if (!lugares.includes(pipeta.a)) pipeta.a = lugares[0];
    return `${htmlTomarColores(pipeta.ref, { a: nombreLugar(v, pipeta.a), rapidos })}
      <div class="cat-tonos-fila falta-tonos">${gruposDeColores(v, t, m, { suyos, forma })}${M.pareja && t.bordeSi ? '<button class="ronda-texto" data-borde-club>Borde al acertar: el del club</button>' : ''}</div>`;
}
// Lo que se toca en ese bloque. `de` dice de quién son los colores: ver() da la edición (en un jugador, con lo suyo
// encima), poner({ tonos, marco }) guarda lo que cambió, vivo({ tonos, marco }) lo muestra sin guardarlo (mientras se
// mueve un color o una barra), `clave` es la de la bandera que se sube, `rapidos` sus clubes y pintar() redibuja la
// pantalla (`hash`, para no tocar otra si se fue).
function prepararColores(de) {
    pintarMuestras();
    prepararTomarColores(pipeta.ref, (hex) => {
        const lugares = lugaresDe(de.ver()).map(([k]) => k), a = pipeta.a;
        pipeta.a = lugares[(lugares.indexOf(a) + 1) % lugares.length]; // la marca pasa al siguiente
        de.poner({ tonos: tonosAlTomar(de.ver(), a, hex) });
        de.pintar();
    });
}
// Lo que cambia al tomar un color de la imagen: el campo y, si la placa, el cartel (o, en ¿Dónde jugaron juntos?, el
// ¡ACERTÓ! o el escudo con «?») iban a quedar con la letra de su mismo color, también el otro: se cambian entre ellos,
// como en «Mano a mano».
const PARES = { flecha: 'flechaLetra', flechaLetra: 'flecha', placa: 'placaLetra', placaLetra: 'placa', acerto: 'acertoLetra', acertoLetra: 'acerto', incognita: 'incognitaBorde', incognitaBorde: 'incognita' };
function tonosAlTomar(v, k, hex) {
    const elegidos = tonosCompletos(v), otro = PARES[k];
    // Con los que no se eligieron, como se ven.
    const t = { ...(motorDe(v).id === 'juntos' ? Object.fromEntries(['acerto', 'acertoLetra', 'incognita', 'incognitaBorde'].map((q) => [q, coloresJuntos({ tonos: elegidos, marco: v.marco }, {})[q]])) : {}), ...elegidos, ...(motorDe(v).id === 'pase' ? coloresFlecha({ tonos: elegidos }) : {}) };
    const sola = letraSobre(t.placa); // la letra de la placa, si no se eligió
    if (!otro || (t[otro] ?? hex) !== hex || (k === 'placa' && !t.placaLetra)) return { [k]: hex };
    const antes = t[k] ?? (k === 'placaLetra' ? sola : null);
    return antes && antes !== hex ? { [k]: hex, [otro]: antes } : { [k]: hex };
}
// Al pasar a franjas, bastones o banda, si el segundo color es el mismo que el primero (de entrada, la placa y el marco son
// del mismo celeste) no se vería ninguna diferencia: arranca con el de la sombra o, si también es igual, blanco o negro.
function segundoColor(v, forma) {
    const [uno, dos] = marcoDe({ ...v, marco: { ...v.marco, forma } }).colores;
    if (!dos || dos !== uno) return {};
    const { sombra } = tonosDe(v);
    return { tonos: { marco2: sombra !== uno ? sombra : letraSobre(uno) === '#FFFFFF' ? '#FFFFFF' : '#0B0B0B' } };
}
function tomarDe(ref, de) {
    if (location.hash !== de.hash || !ref.colores.length) return;
    pipeta.ref = ref;
    referencias.set(de.hash, ref);
    de.pintar();
}
function tocarColores(app, e, de) {
    const b = e.target.closest('[data-forma], [data-marco-tres], [data-tomar-de], [data-tomar-rapido], [data-tomar-color], [data-sin-tomar]');
    if (!b) return false;
    const d = b.dataset;
    if (d.tomarDe) {
        elegirColoresDe(app, { titulo: 'Tomar los colores', que: d.tomarDe, elegir: (ref) => tomarDe(ref, de) });
        return true;
    }
    if (d.tomarRapido !== undefined) {
        const x = de.rapidos?.()[Number(d.tomarRapido)];
        if (x) coloresDeImagen(x.src).then((colores) => tomarDe({ ...x, colores }, de));
        return true;
    }
    if (d.sinTomar !== undefined) {
        pipeta.ref = null;
        referencias.delete(de.hash);
    } else if (d.forma) de.poner({ marco: { forma: d.forma }, ...segundoColor(de.ver(), d.forma) });
    else if (d.marcoTres !== undefined) de.poner({ marco: { tres: !marcoDe(de.ver()).tres } });
    else {
        pipeta.a = d.tomarColor;
        de.poner({ tonos: tonosAlTomar(de.ver(), d.tomarColor, d.color) });
    }
    de.pintar();
    return true;
}
// Los cambios de los campos: devuelve una promesa si era de este bloque; si no, null.
function cambiarColores(e, de) {
    const t = e.target, lugar = t.dataset?.lugar, cuantos = t.dataset?.cuantos; // cuantos: «cantidad» (bastones) o «franjas»
    if (t.id === 'falta-bandera-archivo') return (async () => {
        const archivo = t.files?.[0];
        t.value = '';
        if (!archivo) return;
        try {
            const foto = await achicar(archivo, { lado: 1920, jpeg: true });
            await guardarFoto(de.clave, foto, { fecha: Date.now() });
            de.imgs.set(de.clave, foto);
            de.poner({ marco: { pais: '' } }); // la subida le gana al país
        } catch (err) {
            alert(err.message || 'No se pudo subir esa imagen.');
        }
        de.pintar();
    })();
    if (t.id === 'falta-bandera-pais') de.poner({ marco: { pais: t.value } });
    else if (lugar && t.type === 'color') de.poner({ tonos: { [lugar]: t.value.toUpperCase() } });
    else if (cuantos) de.poner({ marco: { [cuantos]: Number(t.value) } });
    else return null;
    de.pintar();
    return Promise.resolve();
}
// Mientras se elige un color o se mueve la barra de las franjas, las muestras cambian en vivo (se guarda al soltar).
function moverColores(e, de) {
    const t = e.target, lugar = t.dataset?.lugar, cuantos = t.dataset?.cuantos;
    if (lugar && t.type === 'color') {
        delete t.dataset.sola; // la letra que se está eligiendo ya no es la que se lee sola
        pintarMuestras();
        de.vivo({ tonos: { [lugar]: t.value.toUpperCase() } });
    } else if (cuantos) {
        t.previousElementSibling.querySelector('b').textContent = Number(t.value);
        de.vivo({ marco: { [cuantos]: Number(t.value) } });
    } else return false;
    return true;
}
// Con una bandera o un escudo a la vista, el color que se toca queda marcado: ahí va el que se toma de la imagen.
function marcarLugar(e, de) {
    const lugar = e.target.dataset?.lugar ?? e.target.closest?.('label[data-label-lugar]')?.dataset.labelLugar;
    if (!lugar || !pipeta.ref) return;
    pipeta.a = lugar;
    for (const l of document.querySelectorAll('.falta-tonos label')) l.classList.toggle('apuntado', l.dataset.labelLugar === lugar);
    const cual = document.getElementById('colores-marcado');
    if (cual) cual.textContent = nombreLugar(de.ver(), lugar);
}

export async function faltaEdicion(app, id) {
    let ed = edicionDe(id);
    if (!ed) return (location.hash = M.ruta);
    if (!enSuJuego(ed)) return;
    if (motorDe(ed).id === 'juntos' && !['club', 'todas'].includes(ed.alAcertar)) {
        ed.alAcertar = ['bordeSi', 'acerto', 'acertoLetra'].some((k) => HEX.test(ed.tonos?.[k] ?? '')) ? 'todas' : 'club';
        guardarEdicion(ed);
    }
    // Los jugadores que quedaron vacíos (se entró a «Sumar jugador» y no se puso nada) se van.
    const vacios = (ed.jugadores ?? []).filter((j) => !j.nombre?.trim() && !j.esc?.length);
    if (vacios.length) {
        ed.jugadores = ed.jugadores.filter((j) => !vacios.includes(j));
        guardarEdicion(ed);
        for (const j of vacios) {
            borrarFoto(claveFoto(ed.id, j.id)).catch(() => {});
            borrarFoto(claveFoto2(ed.id, j.id)).catch(() => {});
            borrarFoto(claveFondoJugador(ed.id, j.id)).catch(() => {});
        }
    }
    const hash = location.hash;
    const imgs = await imagenesDe(ed.id);
    if (location.hash !== hash) return; // se fue mientras cargaba
    guardarEscudosSinSenal(ed);
    const pintar = () => {
        ed = edicionDe(id);
        if (!ed) return;
        const y = window.scrollY;
        pintarEdicion(app, ed, imgs, de);
        window.scrollTo(0, y);
    };
    abrirPipeta(hash, ed);
    const con = (x, { tonos, marco }) => ({ ...x, ...(tonos ? { tonos: { ...tonosCompletos(x), ...tonos } } : {}), ...(marco ? { marco: { ...x.marco, ...marco } } : {}) });
    const de = {
        hash,
        imgs,
        clave: claveBandera(id),
        ver: () => edicionDe(id),
        poner: (cambio) => {
            const x = edicionDe(id);
            if (x) guardarEdicion(con(x, cambio));
        },
        vivo: (cambio) => {
            const x = edicionDe(id);
            if (x) dibujarMarcoChico(con(x, cambio), imgs.get(claveFondo(id)), banderaDe(x, imgs));
        },
        pintar
    };
    pintarEdicion(app, ed, imgs, de);
    escuchar(app);

    app.onclick = async (e) => {
        ed = edicionDe(id);
        if (!ed) return;
        if (e.target.closest('[data-jugar]')) {
            if (!(ed.jugadores ?? []).some(listo)) return e.preventDefault();
            if (conMicrofono()) prenderMicrofono();
            return;
        }
        const ajuste = e.target.closest('[data-ajuste]')?.dataset.ajuste;
        if (ajuste === 'reloj') {
            return abrirRelojFijo(app, { relojes: RELOJES, actual: () => leer(CLAVE_RELOJ, 0), elegir: (v) => guardar(CLAVE_RELOJ, v), alCerrar: pintar });
        }
        if (ajuste) return abrirAjusteComun(app, ajuste, pintar);
        const mover = e.target.closest('[data-mover]');
        if (mover) {
            const [k, d] = mover.dataset.mover.split(':').map(Number);
            const js = ed.jugadores;
            if (k + d < 0 || k + d >= js.length) return;
            [js[k], js[k + d]] = [js[k + d], js[k]];
            guardarEdicion(ed);
            return pintar();
        }
        const sacar = e.target.closest('[data-sacar-jugador]');
        if (sacar) {
            const pos = Number(sacar.dataset.sacarJugador);
            const j = ed.jugadores[pos];
            if (!j || !confirm(`¿Sacar a ${j.nombre || 'este jugador'} de la edición? Va a la papelera con su foto, su fondo y sus equipos: lo podés recuperar durante ${DIAS_EN_PAPELERA} días.`)) return;
            ed.jugadores = ed.jugadores.filter((x) => x !== j);
            guardarEdicion(ed);
            const it = aLaPapelera({ tipo: 'falta-jugador', nombre: j.nombre || 'Sin nombre', edicion: ed.id, nombreEdicion: ed.nombre, pos, jugador: j });
            avisarBorrado(`Se sacó a ${j.nombre || 'este jugador'}`, async () => {
                const porque = await recuperarItem(it.id);
                if (!porque && location.hash === hash) pintar();
                return porque;
            });
            return pintar();
        }
        if (e.target.closest('[data-sacar-fondo-acerto]')) {
            await borrarFoto(claveFondoAcerto(ed.id)).catch(() => {});
            imgs.delete(claveFondoAcerto(ed.id));
            return pintar();
        }
        if (e.target.closest('[data-sacar-fondo]')) {
            await borrarFoto(claveFondo(ed.id)).catch(() => {});
            imgs.delete(claveFondo(ed.id));
            delete ed.encuadre;
            guardarEdicion(ed);
            return pintar();
        }
        if (e.target.closest('[data-compartir-edicion]')) {
            const decir = notaEn('falta-compartir-nota');
            try {
                return entregar(archivoDeEdiciones([{ ed, imgs }], nombreDeArchivo(ed.nombre)), decir, 1);
            } catch (err) {
                return decir(`No se pudo armar el archivo (${err?.message || err}). Mandale una captura de esto a Claude.`, true);
            }
        }
        if (e.target.closest('[data-duplicar-edicion]')) {
            const nueva = conOtroId(ed, nuevoId('e'));
            nueva.nombre = nombreDeCopia(ed.nombre, ediciones().map((x) => x.nombre));
            try {
                for (const [clave, foto] of imgs) await guardarFoto(clave.replace(`falta:${ed.id}:`, `falta:${nueva.id}:`), foto, { fecha: Date.now() });
                guardarEdicion(nueva);
            } catch {
                return alert('No se pudo duplicar: no hay lugar. Liberá espacio y probá de nuevo.');
            }
            return (location.hash = `${M.ruta}/${encodeURIComponent(nueva.id)}`);
        }
        const alAcertar = e.target.closest('[data-al-acertar]')?.dataset.alAcertar;
        if (alAcertar) {
            ed.alAcertar = alAcertar;
            guardarEdicion(ed);
            return pintar();
        }
        if (tocarColores(app, e, de)) return;
        if (e.target.closest('[data-borde-club]')) {
            const t = tonosCompletos(ed);
            delete t.bordeSi;
            ed.tonos = t;
            guardarEdicion(ed);
            return pintar();
        }
        if (e.target.closest('[data-tonos-cero]')) {
            ed.tonos = null;
            ed.marco = null;
            guardarEdicion(ed);
            return pintar();
        }
        if (e.target.closest('[data-borrar-edicion]')) {
            if (!confirm(`¿Borrar la edición «${ed.nombre}»? Va a la papelera con su fondo, sus jugadores y sus fotos: la podés recuperar durante ${DIAS_EN_PAPELERA} días. Las rondas que ya jugaste quedan.`)) return;
            guardar(CLAVE, ediciones().filter((x) => x.id !== ed.id));
            const it = aLaPapelera({ tipo: 'falta-edicion', nombre: ed.nombre, edicion: ed });
            location.hash = M.ruta;
            avisarBorrado(`Se borró «${ed.nombre}»`, async () => {
                const porque = await recuperarItem(it.id);
                if (!porque) location.hash = `${M.ruta}/${encodeURIComponent(ed.id)}`;
                return porque;
            });
        }
    };
    app.onchange = async (e) => {
        ed = edicionDe(id);
        if (!ed) return;
        if (e.target.id === 'falta-nombre') {
            ed.nombre = e.target.value.trim() || ed.nombre;
            guardarEdicion(ed);
            return pintar();
        }
        if (e.target.id === 'falta-fondo-archivo') {
            const archivo = e.target.files?.[0];
            e.target.value = '';
            if (!archivo) return;
            try {
                const foto = await achicar(archivo, { lado: 1920, jpeg: true });
                await guardarFoto(claveFondo(ed.id), foto, { fecha: Date.now() });
                imgs.set(claveFondo(ed.id), foto);
                delete ed.encuadre; // un fondo nuevo arranca como entra
                guardarEdicion(ed);
            } catch (err) {
                alert(err.message || 'No se pudo subir esa imagen.');
            }
            return pintar();
        }
        if (e.target.id === 'falta-fondo-acerto-archivo') {
            const archivo = e.target.files?.[0];
            e.target.value = '';
            if (!archivo) return;
            try {
                const foto = await achicar(archivo, { lado: 1920, jpeg: true });
                await guardarFoto(claveFondoAcerto(ed.id), foto, { fecha: Date.now() });
                imgs.set(claveFondoAcerto(ed.id), foto);
            } catch (err) {
                alert(err.message || 'No se pudo subir esa imagen.');
            }
            return pintar();
        }
        if (e.target.dataset?.opacidad === 'edicion') {
            ed.opacidad = Number(e.target.value);
            delete ed.aclarar;
            guardarEdicion(ed);
            return pintar();
        }
        return cambiarColores(e, de) ?? undefined;
    };
    // Mientras se mueve la opacidad, la miniatura del fondo cambia en vivo (se guarda al soltar).
    app.oninput = (e) => {
        if (e.target.dataset?.opacidad) moverOpacidad(e.target, imgs.get(claveFondo(id)));
        else moverColores(e, de);
    };
    app.onfocusin = app.onpointerdown = (e) => marcarLugar(e, de);
}

function pintarEdicion(app, ed, imgs, de) {
    const fondo = imgs.get(claveFondo(ed.id));
    const js = ed.jugadores ?? [];
    const listos = js.filter(listo).length;
    const filas = js.map((j, k) => {
        const foto = imgs.get(claveFoto(ed.id, j.id));
        const falta = j.esc?.[j.falta]?.club;
        const aviso = M.aviso(j);
        const sinFoto = M.pareja ? (!foto || !imgs.has(claveFoto2(ed.id, j.id)) ? ' · falta una foto' : '') : M.enLienzo && !foto ? ' · sin foto' : ''; // sin foto no hay silueta
        return `<div class="falta-jugador${aviso ? ' incompleto' : ''}">
  <span class="turno">${k + 1}</span>
  <span class="falta-cara">${foto ? `<img src="${foto}" alt="">` : ''}</span>
  <a class="datos" href="${M.ruta}/${encodeURIComponent(ed.id)}/jugador/${encodeURIComponent(j.id)}"><b>${esc(nombreDe(j) || 'Sin nombre')}</b><small>${aviso ? `<em>${esc(aviso)}</em>` : `${imgs.has(claveFondoJugador(ed.id, j.id)) ? 'Fondo propio · ' : ''}${j.estilo ? 'Colores propios · ' : ''}${esc(M.resumen(j))}${M.tapar ? ` · falta ${esc(falta)}` : ''}${sinFoto}`}</small></a>
  <span class="falta-botones">
    <button data-mover="${k}:-1" aria-label="Más arriba"${k === 0 ? ' disabled' : ''}>↑</button>
    <button data-mover="${k}:1" aria-label="Más abajo"${k === js.length - 1 ? ' disabled' : ''}>↓</button>
    <button data-sacar-jugador="${k}" aria-label="Sacar">×</button>
  </span>
</div>`;
    }).join('');
    const fichas = htmlFichas([fichaReloj(leer(CLAVE_RELOJ, 0)), fichaSonidos(), fichaMicrofono()]);
    app.innerHTML = `
<section class="pagina falta-pagina">
  <div class="arriba"><a class="volver" href="${M.ruta}">${flecha} Ediciones</a><p class="paso" style="margin:0">${esc(M.pregunta)}</p></div>
  <label class="cat-campo cat-titulo falta-titulo"><span>Nombre de la edición</span><input id="falta-nombre" type="text" value="${esc(ed.nombre)}" maxlength="40"></label>
  <div class="cat-bloques">
    ${M.pareja ? '' : `<section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>1</span>El fondo</h2>${fondo ? '<button class="ronda-texto" data-sacar-fondo>Sacar</button>' : ''}</div>
      <div class="falta-fondo-fila">
        ${fondo ? lienzoFondo('edicion') : '<span class="falta-fondo">Sin fondo</span>'}
        <label class="boton falta-subir">${fondo ? 'Cambiar el fondo' : '+ Subir el fondo'}<input id="falta-fondo-archivo" type="file" accept="image/*" hidden></label>
      </div>
      ${fondo ? htmlEncuadre('edicion') : ''}
      ${fondo ? controlOpacidad('edicion', opacidadDe(ed)) : ''}
      ${htmlFondoAcerto(imgs.get(claveFondoAcerto(ed.id)), 'falta-fondo-acerto-archivo', 'data-sacar-fondo-acerto', 'Va en lugar del fondo cuando acierta (en todos los jugadores que no tengan uno propio), al mismo porcentaje. Si no subís uno, queda el mismo.')}
      <p class="cat-bloque-nota">Lo armás en Canva, en 1920 × 1080 («Presentación 16:9»). Va en todos los jugadores que no tengan un fondo propio (se lo ponés en cada jugador). Va aclarado: un blanco atrás y la foto encima al porcentaje que elijas (20 %, como en tus gráficas de Canva; en 100 %, tal cual, si ya viene aclarado). El marco tapa un borde finito: no pongas nada importante pegado a los bordes.</p>
    </section>`}
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>${M.pareja ? 1 : 2}</span>${M.pareja ? 'Los colores' : 'El marco y los colores'}</h2>${ed.tonos || ed.marco ? '<button class="ronda-texto" data-tonos-cero>Volver a los de siempre</button>' : ''}</div>
      ${htmlMarcoColores(ed, { subida: imgs.has(claveBandera(ed.id)) })}
      <p class="cat-bloque-nota">${M.pareja ? 'Cada muestra cambia mientras elegís el color. Figuritas: el borde cuando entran y cuando acierta (si no elegís uno, el del club de cada pareja). En el video van solo las figuritas, el escudo y las placas, sin fondo.' : 'Son para todos los jugadores; si uno va con otros, se cambian en él. Bandera: la del país llena todo el marco; si no está, subís una horizontal (la ideal, 1920 × 1080). La letra de la placa se pone oscura o blanca sola, salvo que la elijas.'}</p>
    </section>
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>${M.pareja ? 2 : 3}</span>${M.pareja ? 'Las parejas' : 'Los jugadores'}</h2></div>
      <p class="cat-bloque-nota">${esc(M.notaJugadores)}</p>
      <div class="falta-jugadores">${filas}</div>
      <a class="boton falta-sumar" href="${M.ruta}/${encodeURIComponent(ed.id)}/jugador/nuevo">+ Sumar ${M.pareja ? 'pareja' : 'jugador'}</a>
    </section>
  </div>
  <div class="falta-pie-botones">
    <button class="boton gris" type="button" data-compartir-edicion>Compartir edición</button>
    <button class="boton gris" type="button" data-duplicar-edicion>Duplicar edición</button>
  </div>
  <p class="ronda-nota falta-archivo-nota" id="falta-compartir-nota" role="status" hidden></p>
  <button class="ronda-texto falta-borrar" data-borrar-edicion>Borrar la edición</button>
</section>
<div class="barra-abajo"><div class="barra-tanda">
  ${fichas}
  <div class="barra-fila">
    <p class="contador"><b>${listos}</b><br>${M.pareja ? (listos === 1 ? 'pareja' : 'parejas') : listos === 1 ? 'jugador' : 'jugadores'}</p>
    <a class="boton gris${listos ? '' : ' apagado'}" href="${M.ruta}/${encodeURIComponent(ed.id)}/video">Cargar video</a>
    <a class="boton${listos ? '' : ' apagado'}" href="${M.ruta}/${encodeURIComponent(ed.id)}/jugar" data-jugar>A jugar</a>
  </div>
</div></div>`;
    dibujarMarcoChico(ed, fondo, banderaDe(ed, imgs));
    prepararColores(de);
    for (const chip of document.querySelectorAll('.juntos-acerto[data-pareja]')) {
        const j = (ed.jugadores ?? []).find((x) => x.id === chip.dataset.pareja);
        const e0 = j?.esc?.[0];
        if (!e0?.src || (HEX.test(j.color ?? '') && HEX.test(j.color2 ?? ''))) continue;
        imagenChica(srcDe(e0.src, imgs)).then((im) => {
            const { uno, dos } = coloresDeEscudo(im);
            const c1 = HEX.test(j.color ?? '') ? j.color : uno;
            if (!c1 || !chip.isConnected) return;
            chip.style.background = c1;
            chip.style.color = HEX.test(j.color2 ?? '') ? j.color2 : dos ?? letraSobre(c1);
        });
    }
    if (fondo) prepararEncuadre({
        cual: 'edicion',
        src: fondo,
        opacidad: () => opacidadDe(edicionDe(ed.id)),
        leer: () => edicionDe(ed.id)?.encuadre,
        guardar: (encuadre) => {
            const e2 = edicionDe(ed.id);
            if (!e2) return;
            if (encuadre) e2.encuadre = encuadre;
            else delete e2.encuadre;
            guardarEdicion(e2);
        },
        alCambiar: () => {
            const e2 = edicionDe(ed.id);
            if (e2) dibujarMarcoChico(e2, fondo, banderaDe(e2, imgs));
        }
    });
}

// La vista chica del marco: la forma con sus colores y, adentro, el fondo de la edición aclarado como va en el video.
function dibujarMarcoChico(ed, fondo, bandera) {
    const lienzo = document.getElementById('falta-marco-vista');
    if (!lienzo) return;
    const c = lienzo.getContext('2d');
    let imBandera = null;
    const pintar = (im) => {
        c.setTransform(lienzo.width / 694, 0, 0, lienzo.height / 390, 0, 0);
        pintarMarco(c, marcoDe(ed), 694, 390, imBandera);
        pintarFondo(c, im, opacidadDe(ed), ed.encuadre);
    };
    const cargar = (src) => (src ? imagenChica(src) : null);
    Promise.all([cargar(fondo), cargar(marcoDe(ed).forma === 'bandera' ? bandera : null)]).then(([im, b]) => {
        imBandera = b;
        pintar(im);
    });
}
// La de un jugador: con su marco y su fondo, si los tiene.
function dibujarMarcoDeJugador(ed, j, imgs) {
    const v = edicionDeJugador(ed, j), propio = imgs.get(claveFondoJugador(ed.id, j.id));
    dibujarMarcoChico(propio ? { ...v, opacidad: opacidadDe(j), encuadre: j.encuadre } : v, propio ?? imgs.get(claveFondo(ed.id)), banderaDeJugador(ed, j, imgs));
}
// Los clubes de un jugador, para tomarles los colores de una.
const clubesDe = (j, imgs) => [...new Map((j?.esc ?? []).map((e) => [e.src, { nombre: e.club, src: srcDe(e.src, imgs) }])).values()].filter((x) => x.src);

// ---------- La vista previa (PF, 16/12/2026): el tablero como va a salir en el video, mientras se arma ----------
// «Antes»: con el «?»; «Con ACERTÓ»: con el escudo ya aparecido. Se dibuja con el mismo motor del video
// (js/falta-video.js), con el fondo (el propio del jugador o el de la edición) y los colores de la edición.
let vistaAcerto = false;
let vistaTurno = 0;
function rondaDeVista(ed, j, imgs) {
    return {
        edicion: ed.id,
        fondo: imgs.get(claveFondo(ed.id)) ?? null,
        fondoAcerto: imgs.get(claveFondoAcerto(ed.id)) ?? null,
        opacidad: opacidadDe(ed),
        encuadre: ed.encuadre ?? null,
        tonos: tonosCompletos(ed),
        marco: ed.marco ?? null,
        bandera: banderaDe(ed, imgs),
        seg: 0,
        carreras: [{
            id: j.id,
            nombre: j.nombre,
            placa: (j.nombre?.trim() || 'Nombre y apellido').toUpperCase(),
            esc: (j.esc ?? []).map((e) => ({ club: e.club, anios: e.anios, src: srcDe(e.src, imgs) })),
            foto: imgs.get(claveFoto(ed.id, j.id)) ?? null,
            ...M.datos(j),
            ...(M.extra?.(ed, j, imgs) ?? {}),
            ...(M.tapar ? { falta: Number.isInteger(j.falta) ? j.falta : -1 } : {}),
            ...extrasDe(ed, j, imgs),
            fondo: imgs.get(claveFondoJugador(ed.id, j.id)) ?? null,
            opacidad: opacidadDe(j),
            encuadre: j.encuadre ?? null,
            mover: j.mover ?? null
        }],
        pasos: [0],
        final: 1e9,
        aciertos: vistaAcerto ? [{ k: 0, tipo: 'si', momento: 0 }] : []
    };
}
async function pintarVista(ed, j, imgs) {
    const lienzo = document.getElementById('falta-vista');
    if (!lienzo || !ed || !j) return;
    const turno = ++vistaTurno;
    const r = rondaDeVista(ed, j, imgs);
    await M.preparar(r).catch(() => {});
    if (turno !== vistaTurno || !lienzo.isConnected) return; // ya hay una más nueva, o se fue de la pantalla
    M.dibujar(lienzo.getContext('2d'), vistaAcerto ? 3 : 2, r);
    vistaActual = r;
    if (fotoMarcada) (M.marcar ?? marcarFoto)(lienzo.getContext('2d'), r.carreras[0]);
}

// ---------- Correr y agrandar la foto (PF, 17/12/2026: «que uno pueda mover esa foto para la derecha, para la
// izquierda, para arriba y para abajo»; 21/12/2026: «que uno también pueda agrandar la imagen») ----------
// Se toca la foto en la vista previa y se mueve con las flechas del teclado (con Shift, de a 10) y se agranda o se
// achica con + y −, o con los botones de abajo (el celular no tiene teclado). Se guarda en el jugador (`mover`, ver
// cajaFoto en falta-video.js), dentro de sus límites. Al cambiar o sacar la foto, vuelve al medio y a su tamaño.
let fotoMarcada = false;
let vistaActual = null;
let moverActual = null; // (dx, dy, dz) → corre (y agranda o achica) la foto del jugador que está abierto
const PASO_BOTON = 3;
function teclasFoto(e) {
    if (!fotoMarcada || !moverActual || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest?.('input, textarea, select')) return;
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (e.key === 'Escape') {
        fotoMarcada = false;
        return moverActual(0, 0);
    }
    const dz = { '+': 1, '=': 1, '-': -1, _: -1 }[e.key];
    if (dz) {
        e.preventDefault();
        return moverActual(0, 0, dz);
    }
    if (!d) return;
    e.preventDefault();
    const paso = e.shiftKey ? 10 : 1;
    moverActual(d[0] * paso, d[1] * paso);
}
addEventListener('keydown', teclasFoto);

// ---------- Un jugador: el nombre, la foto y los equipos ----------
let buscador = { abierto: false, carpeta: 'Argentina', texto: '', para: null }; // para: el equipo al que se le cambia el escudo
// La carrera pegada de Wikipedia: el texto y, ya leída, sus clubes con el escudo que les va (js/carrera-pegada.js).
let pegado = { jid: null, abierto: false, texto: '', filas: null };

export async function faltaJugador(app, id, jid) {
    const ed = edicionDe(id);
    if (!ed) return (location.hash = M.ruta);
    if (!enSuJuego(ed)) return;
    if (jid === 'nuevo') {
        const j = { id: nuevoId('j'), nombre: '', esc: [], falta: null };
        ed.jugadores = [...(ed.jugadores ?? []), j];
        guardarEdicion(ed);
        buscador = { ...buscador, abierto: false, texto: '', para: null };
        history.replaceState(null, '', `${M.ruta}/${encodeURIComponent(id)}/jugador/${encodeURIComponent(j.id)}`);
        jid = j.id;
    }
    if (!ed.jugadores?.some((j) => j.id === jid)) return (location.hash = `${M.ruta}/${encodeURIComponent(id)}`);
    const hash = location.hash;
    if (pegado.jid !== jid) {
        pegado = { jid, abierto: false, texto: '', filas: null };
        buscador = { ...buscador, abierto: false, texto: '', para: null };
    }
    const imgs = await imagenesDe(ed.id);
    if (location.hash !== hash) return;
    const jugador = () => edicionDe(id)?.jugadores?.find((j) => j.id === jid);
    const cambiar = (f) => {
        const e2 = edicionDe(id);
        const j = e2?.jugadores?.find((x) => x.id === jid);
        if (!j) return;
        f(j, e2);
        guardarEdicion(e2);
    };
    const vista = () => pintarVista(edicionDe(id), jugador(), imgs);
    // El marco y los colores, solo de él (ver htmlMarcoColores y prepararColores).
    abrirPipeta(hash, edicionDeJugador(ed, jugador()));
    const de = {
        hash,
        imgs,
        clave: claveBanderaJugador(id, jid),
        rapidos: () => clubesDe(jugador(), imgs),
        ver: () => edicionDeJugador(edicionDe(id), jugador()),
        poner: (cambio) => cambiar((j, e2) => ponerSuyo(e2, j, cambio)),
        vivo: (cambio) => {
            const e2 = edicionDe(id), j = e2?.jugadores?.find((x) => x.id === jid);
            if (!j) return;
            ponerSuyo(e2, j, cambio); // en esta copia, sin guardarla
            dibujarMarcoDeJugador(e2, j, imgs);
            pintarVista(e2, j, imgs);
        },
        pintar: () => pintar()
    };
    // Vuelve a los de la edición, entero o un grupo, con «Deshacer» unos segundos.
    const volverAEdicion = (grupo = null, nuevo = null, texto = 'Volvieron los de la edición') => {
        const antes = jugador()?.estilo, foto = imgs.get(de.clave);
        cambiar((j) => {
            if (nuevo) j.estilo = nuevo;
            else if (grupo) soltarSuyo(j, grupo);
            else delete j.estilo;
        });
        const sinBandera = foto && !suyosDe(jugador()).includes('marco');
        if (sinBandera) {
            borrarFoto(de.clave).catch(() => {});
            imgs.delete(de.clave);
        }
        pintar();
        if (!antes) return;
        avisarBorrado(texto, async () => {
            if (imgs.get(de.clave) !== foto) {
                await (foto ? guardarFoto(de.clave, foto, { fecha: Date.now() }) : borrarFoto(de.clave)).catch(() => {});
                foto ? imgs.set(de.clave, foto) : imgs.delete(de.clave);
            }
            cambiar((j) => (j.estilo = antes));
            if (location.hash === hash) pintar();
        });
    };
    fotoMarcada = false;
    moverActual = (dx, dy, dz = 0) => {
        if (location.hash !== hash) return (moverActual = null);
        if (dx || dy || dz) cambiar((j) => {
            const z = Math.round(((j.mover?.z ?? 1) + dz * FOTO_TAM.paso) * 100) / 100;
            const mover = moverDentro({ foto: imgs.get(claveFoto(id, jid)), mover: j.mover }, { x: (j.mover?.x ?? 0) + dx, y: (j.mover?.y ?? 0) + dy, z });
            if (conMover(mover)) j.mover = mover;
            else delete j.mover;
        });
        vista();
        const tam = document.getElementById('falta-foto-tam');
        if (tam) tam.textContent = `${Math.round((jugador()?.mover?.z ?? 1) * 100)} %`;
    };
    const pintar = (foco) => {
        const y = window.scrollY;
        pintarJugador(app, edicionDe(id), jugador(), imgs, de);
        window.scrollTo(0, y);
        if (foco) document.getElementById(foco)?.focus();
        vista();
    };
    pintar();
    escuchar(app);

    app.onclick = (e) => {
        // Tocar la foto en la vista previa la marca; tocar afuera (salvo los botones de mover), la desmarca.
        if (e.target.id === 'falta-vista') {
            const r = e.target.getBoundingClientRect();
            const k = vistaActual ? (M.caja ?? cajaDeFoto)(vistaActual.carreras[0]) : null;
            const x = ((e.clientX - r.left) / r.width) * 694, y = ((e.clientY - r.top) / r.height) * 390;
            fotoMarcada = Boolean(k) && x >= k.x && x <= k.x + k.w && y >= k.y && y <= k.y + k.h;
            return vista();
        }
        if (fotoMarcada && !e.target.closest('[data-mover], [data-centrar], [data-tam]')) {
            fotoMarcada = false;
            vista();
        }
        if (tocarColores(app, e, de)) return;
        // El campo al que va el color que se toma del escudo: el que se tocó último.
        const destino = e.target.closest('label[data-destino]')?.dataset.destino;
        if (destino) {
            destinoPipeta = destino;
            for (const l of document.querySelectorAll('label[data-destino]')) l.classList.toggle('apuntado', l.dataset.destino === destino);
        }
        const b = e.target.closest('button, [data-escudo]');
        if (!b) return;
        const d = b.dataset;
        if (d.zoom) {
            const l = document.getElementById(`juntos-carta-${d.carta}`);
            if (d.zoom === 'centrar') l?.cuadro?.centrar();
            else if (d.zoom === 'derecho') l?.cuadro?.mover({ r: 0 });
            return;
        }
        if (d.comoEdicion) return volverAEdicion(d.comoEdicion, null, { marco: 'El marco volvió al de la edición', placa: 'La placa volvió a la de la edición', flecha: 'El cartel volvió al de la edición' }[d.comoEdicion]);
        if (d.estiloCero !== undefined) return volverAEdicion();
        // ¿Dónde jugaron juntos?: la foto de uno de la biblioteca del taller (PF, 24/12/2026: «todos los juegos tienen que tener acceso al
        // taller»). Va su foto original, entera, como una subida: acá se encuadra en la figurita.
        if (d.delTaller && !M.pareja) {
            // Los de silueta (¿Qué equipo falta?, ¿Quién es?, Adivinar la transferencia; PF, 25/12/2026: «hacelo»): acá el jugador va
            // recortado, sin fondo. Si su foto del taller es un PNG sin fondo, va esa; si tiene fondo, quedaría un rectángulo negro de
            // silueta, así que va su gráfica del taller, que es transparente afuera del círculo.
            return elegirDelTaller(app, {
                titulo: 'De tu taller',
                nota: 'Si su foto es un PNG sin fondo, va recortada. Si tiene fondo, va su gráfica del taller, en círculo.'
            }, async (x, original, taller) => {
                const fuente = (await tieneTransparencia(original)) ? original : await (await fetch(await taller.graficaDelTaller(x.id, 1024))).blob();
                const foto = await achicar(fuente, { lado: 700, recortar: true });
                await guardarFoto(claveFoto(id, jid), foto, { fecha: Date.now() });
                imgs.set(claveFoto(id, jid), foto);
                cambiar((j) => {
                    delete j.mover; // una foto nueva arranca en el medio
                    if (!String(j.nombre ?? '').trim()) j.nombre = String(x.nombre ?? '').slice(0, 30);
                });
                pintar();
            });
        }
        if (d.delTaller) {
            const dos = d.delTaller === '2';
            return elegirDelTaller(app, { titulo: `Jugador ${dos ? 2 : 1}: de tu taller`, nota: 'Va su foto entera, sin el círculo: la encuadrás en la figurita.' }, async (x, original) => {
                const foto = await achicar(original, { lado: 1800 });
                const clave = dos ? claveFoto2(id, jid) : claveFoto(id, jid);
                await guardarFoto(clave, foto, { fecha: Date.now() });
                imgs.set(clave, foto);
                cambiar((j) => {
                    delete j[dos ? 'cuadro2' : 'cuadro']; // una foto nueva arranca en el medio
                    if (!String(j[dos ? 'nombre2' : 'nombre'] ?? '').trim()) j[dos ? 'nombre2' : 'nombre'] = String(x.nombre ?? '').slice(0, 30);
                });
                pintar();
            });
        }
        if (d.sacarFoto2 !== undefined) {
            borrarFoto(claveFoto2(id, jid)).catch(() => {});
            imgs.delete(claveFoto2(id, jid));
            cambiar((j) => delete j.cuadro2);
            return pintar();
        }
        if (d.placaEdicion !== undefined) {
            cambiar((j) => {
                delete j.placaColor;
                delete j.placaSombra;
                delete j.placaLetra;
            });
            return pintar();
        }
        if (d.colorEscudo !== undefined) {
            cambiar((j) => {
                delete j.color;
                delete j.color2;
            });
            return pintar();
        }
        if (d.mover) {
            const [dx, dy] = d.mover.split(',').map(Number);
            return moverActual?.(dx * PASO_BOTON, dy * PASO_BOTON);
        }
        if (d.tam) return moverActual?.(0, 0, Number(d.tam));
        if (d.centrar !== undefined) {
            // Vuelve al medio; el tamaño queda (para eso está «100 %»).
            cambiar((j) => {
                if (j.mover?.z && j.mover.z !== 1) j.mover = { x: 0, y: 0, z: j.mover.z };
                else delete j.mover;
            });
            return vista();
        }
        if (d.tamOriginal !== undefined) {
            cambiar((j) => {
                if (j.mover?.x || j.mover?.y) j.mover = { x: j.mover.x, y: j.mover.y };
                else delete j.mover;
            });
            return moverActual?.(0, 0, 0);
        }
        if (d.vista) {
            vistaAcerto = d.vista === 'acerto';
            for (const x of document.querySelectorAll('[data-vista]')) x.classList.toggle('activo', x === b);
            return vista();
        }
        if (d.falta !== undefined) {
            // Tocando el que ya está tapado, se destapa (PF, 16/12/2026: para ver la carrera entera, limpia).
            cambiar((j) => (j.falta = j.falta === Number(d.falta) ? null : Number(d.falta)));
            return pintar();
        }
        if (d.subir !== undefined || d.bajar !== undefined) {
            const k = Number(d.subir ?? d.bajar), dir = d.subir !== undefined ? -1 : 1;
            cambiar((j) => {
                if (k + dir < 0 || k + dir >= j.esc.length) return;
                [j.esc[k], j.esc[k + dir]] = [j.esc[k + dir], j.esc[k]];
                if (j.falta === k) j.falta = k + dir;
                else if (j.falta === k + dir) j.falta = k;
            });
            return pintar();
        }
        if (d.sacarEquipo !== undefined) {
            const k = Number(d.sacarEquipo);
            cambiar((j) => {
                const [fuera] = j.esc.splice(k, 1);
                if (fuera?.src?.startsWith('idb:') && !j.esc.some((x) => x.src === fuera.src)) borrarFoto(fuera.src.slice(4)).catch(() => {});
                if (j.falta === k) j.falta = null;
                else if (Number.isInteger(j.falta) && j.falta > k) j.falta -= 1;
            });
            return pintar();
        }
        if (d.abrirBuscador !== undefined) {
            buscador.abierto = buscador.para !== null ? true : !buscador.abierto;
            buscador.para = null;
            return pintar(buscador.abierto ? 'falta-buscar' : null);
        }
        if (d.escudo !== undefined) {
            const [carpeta, nombre] = JSON.parse(d.escudo);
            anotarReciente(carpeta, nombre);
            if (buscador.para !== null) {
                // Cambiar el escudo de un equipo que ya está (tocando su escudo): queda en su lugar, con sus años.
                const k = buscador.para;
                cambiar((j) => {
                    const x = j.esc[k];
                    if (!x) return;
                    if (x.src?.startsWith('idb:') && !j.esc.some((y, i) => i !== k && y.src === x.src)) borrarFoto(x.src.slice(4)).catch(() => {});
                    if (x.wiki) aprender(x.wiki, carpeta, nombre);
                    x.club = nombre;
                    x.src = srcCarpeta(carpeta, nombre);
                });
                buscador = { ...buscador, abierto: false, texto: '', para: null };
                return pintar();
            }
            cambiar((j) => {
                if (j.esc.length >= M.maxEquipos) return;
                j.esc.push({ club: nombre, anios: '', src: srcCarpeta(carpeta, nombre) });
                if (j.esc.length >= M.maxEquipos) buscador.abierto = false;
            });
            return pintar();
        }
        if (d.libre !== undefined) {
            cambiar((j) => (j.monto = 'LIBRE'));
            return pintar();
        }
        if (d.cambiarEscudo !== undefined) {
            const k = Number(d.cambiarEscudo);
            buscador = buscador.para === k ? { ...buscador, abierto: false, para: null } : { ...buscador, abierto: true, texto: '', para: k };
            return pintar(buscador.abierto ? 'falta-buscar' : null);
        }
        if (d.pegarWiki !== undefined) {
            pegado.abierto = !pegado.abierto;
            return pintar(pegado.abierto && !pegado.filas ? 'falta-wiki' : null);
        }
        if (d.leerWiki !== undefined) {
            const texto = document.getElementById('falta-wiki')?.value ?? pegado.texto;
            pegado.texto = texto;
            const filas = leerCarrera(texto);
            const ya = aprendidos();
            const van = new Set(cinco(filas, M.maxEquipos));
            pegado.filas = filas.map((f, i) => ({ ...f, escudo: buscarEscudo(f.club, ya), va: van.has(i) }));
            return pintar();
        }
        if (d.otraWiki !== undefined) {
            pegado.filas = null;
            return pintar('falta-wiki');
        }
        if (d.ponerWiki !== undefined) {
            const elegidas = (pegado.filas ?? []).filter((f) => f.va);
            if (!elegidas.length) return;
            cambiar((j) => {
                for (const x of j.esc) if (x.src?.startsWith('idb:')) borrarFoto(x.src.slice(4)).catch(() => {});
                j.esc = elegidas.slice(0, M.maxEquipos).map((f) => ({
                    club: f.escudo?.nombre ?? f.club,
                    anios: f.anios,
                    src: f.escudo ? srcCarpeta(f.escudo.carpeta, f.escudo.nombre) : '',
                    wiki: f.club
                }));
                j.falta = null;
            });
            for (const f of elegidas) if (f.escudo) anotarReciente(f.escudo.carpeta, f.escudo.nombre);
            pegado = { ...pegado, abierto: false, texto: '', filas: null };
            buscador = { ...buscador, abierto: false, para: null };
            return pintar();
        }
        if (d.duplicarJugador !== undefined) {
            // Una copia justo debajo, con su foto, su fondo y sus equipos (PF, 17/12/2026), y se abre la copia.
            const e2 = edicionDe(id);
            const pos = e2?.jugadores?.findIndex((x) => x.id === jid) ?? -1;
            if (pos < 0) return;
            const copia = { ...JSON.parse(JSON.stringify(e2.jugadores[pos])), id: nuevoId('j') };
            (async () => {
                try {
                    for (const [desde, hasta] of [claveFoto, claveFoto2, claveFondoJugador, claveFondoAcertoJugador, claveBanderaJugador].map((f) => [f(id, jid), f(id, copia.id)])) {
                        if (imgs.has(desde)) await guardarFoto(hasta, imgs.get(desde), { fecha: Date.now() });
                    }
                    const e3 = edicionDe(id);
                    e3.jugadores.splice(Math.min(pos + 1, e3.jugadores.length), 0, copia);
                    guardarEdicion(e3);
                    location.hash = `${M.ruta}/${encodeURIComponent(id)}/jugador/${encodeURIComponent(copia.id)}`;
                } catch {
                    alert('No se pudo duplicar: no hay lugar. Liberá espacio y probá de nuevo.');
                }
            })();
            return;
        }
        if (d.sacarFoto !== undefined) {
            borrarFoto(claveFoto(id, jid)).catch(() => {});
            imgs.delete(claveFoto(id, jid));
            cambiar((j) => {
                delete j.mover;
                delete j.cuadro;
            });
            return pintar();
        }
        if (d.sacarFondoAcertoJugador !== undefined) {
            borrarFoto(claveFondoAcertoJugador(id, jid)).catch(() => {});
            imgs.delete(claveFondoAcertoJugador(id, jid));
            return pintar();
        }
        if (d.sacarFondoJugador !== undefined) {
            borrarFoto(claveFondoJugador(id, jid)).catch(() => {});
            imgs.delete(claveFondoJugador(id, jid));
            cambiar((j) => delete j.encuadre);
            return pintar();
        }
    };
    app.oninput = (e) => {
        if (/^falta-j-(color2?|placa|placa-sombra|placa-letra)$/.test(e.target.id)) return pintarMuestraPareja(edicionDe(id)); // en vivo; se guarda al soltar
        if (moverColores(e, de)) return;
        // El tamaño y el giro de la foto en su figurita, con las barras (de a poco).
        const tamCarta = e.target.dataset?.tamCarta, giroCarta = e.target.dataset?.giroCarta;
        if (tamCarta) return document.getElementById(`juntos-carta-${tamCarta}`)?.cuadro?.mover({ z: Number(e.target.value) });
        if (giroCarta) return document.getElementById(`juntos-carta-${giroCarta}`)?.cuadro?.mover({ r: Number(e.target.value) });
        if (e.target.dataset?.opacidad === 'jugador') {
            // En vivo: la miniatura y la vista previa (se guarda al soltar).
            moverOpacidad(e.target, imgs.get(claveFondoJugador(id, jid)));
            const j = jugador();
            if (j) pintarVista(edicionDe(id), { ...j, opacidad: Number(e.target.value) }, imgs);
            return;
        }
        if (e.target.id === 'falta-j-nombre' || e.target.id === 'falta-j-nombre2' || e.target.dataset?.anios !== undefined) {
            const t = e.target;
            const j = jugador();
            if (!j) return;
            const copia = { ...j, esc: j.esc.map((x) => ({ ...x })) };
            if (t.id === 'falta-j-nombre') copia.nombre = t.value;
            else if (t.id === 'falta-j-nombre2') copia.nombre2 = t.value;
            else if (copia.esc[Number(t.dataset.anios)]) copia.esc[Number(t.dataset.anios)].anios = t.value;
            return pintarVista(edicionDe(id), copia, imgs);
        }
        if (e.target.id === 'falta-wiki') pegado.texto = e.target.value;
        if (e.target.id === 'falta-buscar') {
            buscador.texto = e.target.value;
            const caja = document.getElementById('falta-resultados');
            if (caja) caja.innerHTML = htmlResultados();
        }
    };
    app.onfocusin = app.onpointerdown = (e) => marcarLugar(e, de);
    app.onchange = async (e) => {
        const t = e.target;
        const deColores = cambiarColores(e, de);
        if (deColores) return deColores;
        if (t.id === 'falta-j-nombre' || t.id === 'falta-j-nombre2') {
            cambiar((j) => (j[t.id === 'falta-j-nombre' ? 'nombre' : 'nombre2'] = t.value.trim()));
            const h1 = document.querySelector('.falta-jugador-pagina .titulo');
            if (h1) h1.textContent = nombreDe(jugador() ?? {}) || (M.pareja ? 'Pareja nueva' : 'Jugador nuevo');
            return vista();
        }
        if (t.id === 'falta-j-monto' || t.id === 'falta-j-anio') {
            const campo = t.id === 'falta-j-monto' ? 'monto' : 'anio';
            cambiar((j) => {
                const v = t.value.trim();
                if (v) j[campo] = v;
                else delete j[campo];
            });
            return vista();
        }
        if (t.dataset?.wikiVa !== undefined) {
            const f = pegado.filas?.[Number(t.dataset.wikiVa)];
            if (!f) return;
            const van = pegado.filas.filter((x) => x.va).length;
            f.va = t.checked && (f.va || van < M.maxEquipos);
            return pintar();
        }
        if (t.dataset?.wikiAnios !== undefined) {
            const f = pegado.filas?.[Number(t.dataset.wikiAnios)];
            if (f) f.anios = t.value.trim();
            return;
        }
        if (t.dataset?.anios !== undefined) {
            cambiar((j) => {
                const x = j.esc[Number(t.dataset.anios)];
                if (x) x.anios = t.value.trim();
            });
            return vista();
        }
        if (t.id === 'falta-carpeta') {
            buscador.carpeta = t.value;
            buscador.texto = '';
            return pintar('falta-buscar');
        }
        if (CAMPOS_PLACA.includes(t.id)) {
            // La placa de la pareja: al elegir uno, los otros quedan como se ven, así no cambian solos.
            const vistos = Object.fromEntries(CAMPOS_PLACA.map((id) => [id, document.getElementById(id)?.value?.toUpperCase()]));
            cambiar((j) => {
                for (const id of CAMPOS_PLACA) if (id === t.id || (!HEX.test(j[CAMPOS_PAREJA[id]] ?? '') && HEX.test(vistos[id] ?? ''))) j[CAMPOS_PAREJA[id]] = id === t.id ? t.value.toUpperCase() : vistos[id];
            });
            return pintar();
        }
        if (t.id === 'falta-j-color' || t.id === 'falta-j-color2') {
            const campo = t.id === 'falta-j-color' ? 'color' : 'color2';
            // Al elegir uno a mano, el otro queda como se ve (el del escudo), así no cambia solo.
            const otro = document.getElementById(t.id === 'falta-j-color' ? 'falta-j-color2' : 'falta-j-color')?.value?.toUpperCase();
            cambiar((j) => {
                j[campo] = t.value.toUpperCase();
                const k = campo === 'color' ? 'color2' : 'color';
                if (!HEX.test(j[k] ?? '') && HEX.test(otro ?? '')) j[k] = otro;
            });
            return pintar();
        }
        if (M.pareja && (t.id === 'falta-j-foto' || t.id === 'falta-j-foto2')) {
            // ¿Dónde jugaron juntos?: una foto común, entera (hasta 1800 de lado), que se encuadra en su figurita.
            const archivo = t.files?.[0];
            t.value = '';
            if (!archivo) return;
            const dos = t.id === 'falta-j-foto2';
            try {
                const foto = await achicar(archivo, { lado: 1800 });
                const clave = dos ? claveFoto2(id, jid) : claveFoto(id, jid);
                await guardarFoto(clave, foto, { fecha: Date.now() });
                imgs.set(clave, foto);
                cambiar((j) => delete j[dos ? 'cuadro2' : 'cuadro']); // una foto nueva arranca en el medio
            } catch (err) {
                alert(err.message || 'No se pudo subir esa imagen.');
            }
            return pintar();
        }
        if (t.id === 'falta-j-foto') {
            const archivo = t.files?.[0];
            t.value = '';
            if (!archivo) return;
            try {
                const foto = await achicar(archivo, { lado: 700, recortar: true });
                await guardarFoto(claveFoto(id, jid), foto, { fecha: Date.now() });
                imgs.set(claveFoto(id, jid), foto);
                cambiar((j) => delete j.mover); // una foto nueva arranca en el medio
            } catch (err) {
                alert(err.message || 'No se pudo subir esa imagen.');
            }
            return pintar();
        }
        if (t.dataset?.opacidad === 'jugador') {
            cambiar((j) => {
                j.opacidad = Number(t.value);
                delete j.aclarar;
            });
            return pintar();
        }
        if (t.id === 'falta-j-fondo-acerto') {
            const archivo = t.files?.[0];
            t.value = '';
            if (!archivo) return;
            try {
                const foto = await achicar(archivo, { lado: 1920, jpeg: true });
                await guardarFoto(claveFondoAcertoJugador(id, jid), foto, { fecha: Date.now() });
                imgs.set(claveFondoAcertoJugador(id, jid), foto);
            } catch (err) {
                alert(err.message || 'No se pudo subir esa imagen.');
            }
            return pintar();
        }
        if (t.id === 'falta-j-estilo') {
            // Se copian el marco y los colores de otra edición (y su bandera subida, si la tiene) solo para él.
            if (!t.value) return volverAEdicion();
            const otra = edicionDe(t.value);
            if (!otra) return pintar();
            const antes = imgs.get(de.clave), pais = otra.marco?.pais;
            let subida = null;
            if (marcoDe(otra).forma === 'bandera' && !(pais && BANDERAS_H.includes(pais))) subida = (await fotosQueEmpiezan(claveBandera(otra.id))).find((f) => f.clave === claveBandera(otra.id))?.foto ?? null;
            volverAEdicion(null, { tonos: tonosCompletos(otra), marco: otra.marco ?? null, desde: otra.id, nombre: otra.nombre }, `Se copiaron los de «${otra.nombre}»`);
            if (subida) {
                await guardarFoto(de.clave, subida, { fecha: Date.now() }).catch(() => {});
                imgs.set(de.clave, subida);
            } else if (antes) {
                await borrarFoto(de.clave).catch(() => {});
                imgs.delete(de.clave);
            }
            return location.hash === hash ? pintar() : undefined;
        }
        if (t.id === 'falta-j-fondo') {
            const archivo = t.files?.[0];
            t.value = '';
            if (!archivo) return;
            try {
                const foto = await achicar(archivo, { lado: 1920, jpeg: true });
                await guardarFoto(claveFondoJugador(id, jid), foto, { fecha: Date.now() });
                imgs.set(claveFondoJugador(id, jid), foto);
                cambiar((j) => delete j.encuadre); // un fondo nuevo arranca como entra
            } catch (err) {
                alert(err.message || 'No se pudo subir esa imagen.');
            }
            return pintar();
        }
        if (t.id === 'falta-escudo-archivo') {
            const archivos = [...(t.files ?? [])];
            t.value = '';
            if (buscador.para !== null && archivos[0]) {
                const k = buscador.para;
                try {
                    const foto = await achicar(archivos[0], { lado: 600, recortar: true });
                    const clave = claveEscudo(id, nuevoId('s'));
                    await guardarFoto(clave, foto, { fecha: Date.now() });
                    imgs.set(clave, foto);
                    cambiar((j) => {
                        const x = j.esc[k];
                        if (!x) return;
                        if (x.src?.startsWith('idb:') && !j.esc.some((y, i) => i !== k && y.src === x.src)) borrarFoto(x.src.slice(4)).catch(() => {});
                        x.src = `idb:${clave}`;
                        if (!x.wiki) x.club = archivos[0].name.replace(/\.[^.]+$/, '').trim() || x.club;
                    });
                } catch (err) {
                    alert(err.message || 'No se pudo subir esa imagen.');
                }
                buscador = { ...buscador, abierto: false, para: null };
                return pintar();
            }
            for (const archivo of archivos) {
                if ((jugador()?.esc.length ?? M.maxEquipos) >= M.maxEquipos) break;
                try {
                    const foto = await achicar(archivo, { lado: 600, recortar: true });
                    const clave = claveEscudo(id, nuevoId('s'));
                    await guardarFoto(clave, foto, { fecha: Date.now() });
                    imgs.set(clave, foto);
                    const club = archivo.name.replace(/\.[^.]+$/, '').trim() || 'Escudo';
                    cambiar((j) => j.esc.push({ club, anios: '', src: `idb:${clave}` }));
                } catch (err) {
                    alert(err.message || 'No se pudo subir esa imagen.');
                }
            }
            buscador.abierto = false;
            return pintar();
        }
    };
}

// Los escudos para elegir: los de la carpeta, o los de todas las carpetas que tengan lo que se escribió. Sin buscar,
// arriba van los que se eligieron hace poco (PF, 17/12/2026), para no buscarlos cada vez.
const sinTildes = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const recientes = () => leer(CLAVE_RECIENTES, []).filter((x) => Array.isArray(x) && ESCUDOS_PF[x[0]]?.includes(x[1]));
function anotarReciente(carpeta, nombre) {
    guardar(CLAVE_RECIENTES, [[carpeta, nombre], ...recientes().filter(([c, n]) => c !== carpeta || n !== nombre)].slice(0, MAX_RECIENTES));
}
// El nombre del equipo en su renglón (hasta dos) y, si va, la carpeta abajo, más chica (PF, 17/12/2026: «que no quede
// tan sobre los bordes»).
const botonEscudo = ([c, n], conCarpeta) => `<button class="falta-escudo-elegir" data-escudo="${esc(JSON.stringify([c, n]))}" title="${esc(n)}${conCarpeta ? ` · ${esc(c)}` : ''}"><img src="${srcCarpeta(c, n)}" alt="" loading="lazy"><small>${esc(n)}</small>${conCarpeta ? `<span class="falta-escudo-carpeta">${esc(c)}</span>` : ''}</button>`;
function htmlResultados() {
    const q = sinTildes(buscador.texto);
    const lista = q
        ? Object.entries(ESCUDOS_PF).flatMap(([c, ns]) => ns.filter((n) => sinTildes(n).includes(q)).map((n) => [c, n])).slice(0, 60)
        : (ESCUDOS_PF[buscador.carpeta] ?? []).map((n) => [buscador.carpeta, n]);
    if (!lista.length) return '<p class="nota">No hay escudos con ese nombre. Si no lo tenés en las carpetas, subí su PNG.</p>';
    const usados = q ? [] : recientes();
    return (usados.length ? `<p class="falta-resultados-rotulo">Usados hace poco</p>${usados.map((x) => botonEscudo(x, true)).join('')}<p class="falta-resultados-rotulo">${esc(buscador.carpeta)}</p>` : '')
        + lista.map((x) => botonEscudo(x, Boolean(q))).join('');
}

// El cuadro para pegar la carrera de Wikipedia y, ya leída, la lista para elegir los que van (PF, 19/12/2026).
function htmlWiki(j) {
    if (!pegado.filas) return `<div class="falta-wiki">
  <p class="cat-bloque-nota">En Wikipedia, copiá la parte de los clubes de la ficha de la derecha (o la tabla de su carrera) y pegala acá. Las inferiores y la selección no se cuentan.</p>
  <textarea id="falta-wiki" rows="6" placeholder="2019-2020  Birmingham City\n2020-2023  Borussia Dortmund\n2023-  Real Madrid" aria-label="La carrera, pegada de Wikipedia">${esc(pegado.texto)}</textarea>
  <button class="boton falta-sumar" data-leer-wiki>Leer la carrera</button>
</div>`;
    if (!pegado.filas.length) return `<div class="falta-wiki">
  <p class="falta-sin-escudo-nota">No encontré clubes con años en lo que pegaste. Copiá los renglones de los clubes, con sus años (por ejemplo «2015-2018 Racing Club»).</p>
  <button class="boton gris falta-sumar" data-otra-wiki>Pegar de nuevo</button>
</div>`;
    const van = pegado.filas.filter((f) => f.va).length;
    const filas = pegado.filas.map((f, i) => `<label class="falta-wiki-fila${f.va ? ' va' : ''}">
  <input type="checkbox" data-wiki-va="${i}"${f.va ? ' checked' : ''}${!f.va && van >= M.maxEquipos ? ' disabled' : ''} aria-label="Que vaya ${esc(f.club)}">
  <span class="falta-wiki-escudo${f.escudo ? '' : ' sin'}">${f.escudo ? `<img src="${srcCarpeta(f.escudo.carpeta, f.escudo.nombre)}" alt="">` : '?'}</span>
  <span class="falta-wiki-nombres"><b>${esc(f.escudo?.nombre ?? f.club)}</b><small>${f.escudo ? `${esc(f.club)}${f.escudo.seguro ? '' : ' · mirá si es este'}` : 'Sin escudo en las carpetas'}${f.cedido ? ' · a préstamo' : ''}</small></span>
  <input class="falta-anios" type="text" data-wiki-anios="${i}" value="${esc(f.anios)}" aria-label="Años en ${esc(f.club)}" maxlength="14">
</label>`).join('');
    return `<div class="falta-wiki">
  <p class="cat-bloque-nota">Encontré ${pegado.filas.length === 1 ? '1 club' : `${pegado.filas.length} clubes`}. Van los tildados (hasta ${M.maxEquipos}): ${van} de ${M.maxEquipos}. Si un escudo no es el que va, cambialo después tocándolo en la lista.</p>
  <div class="falta-wiki-lista">${filas}</div>
  <div class="falta-sumar-fila">
    <button class="boton falta-sumar" data-poner-wiki${van ? '' : ' disabled'}>${j.esc.length ? `Reemplazar con ${van === 1 ? 'este' : `estos ${van}`}` : `Poner ${van === 1 ? 'este' : `estos ${van}`}`}</button>
    <button class="boton gris falta-sumar" data-otra-wiki>Pegar otra</button>
  </div>
</div>`;
}

// Los botones para correr y agrandar la foto (también en la pantalla de la ronda, js/rondas-pantalla.js). `z`: el tamaño
// que tiene ahora.
export function htmlMoverFoto(k = '', z = 1) {
    const mk = k === '' ? '' : ` data-mover-k="${k}"`;
    const dato = (dx, dy) => `data-mover="${dx},${dy}"${mk}`;
    return `<div class="falta-mover" role="group" aria-label="Mover la foto">
  <span class="falta-mover-rotulo">Mover la foto</span>
  <button class="ronda-chico" ${dato(-1, 0)} aria-label="A la izquierda">◀</button><button class="ronda-chico" ${dato(0, -1)} aria-label="Arriba">▲</button><button class="ronda-chico" ${dato(0, 1)} aria-label="Abajo">▼</button><button class="ronda-chico" ${dato(1, 0)} aria-label="A la derecha">▶</button>
  <button class="ronda-texto" data-centrar${mk}>Centrar</button>
</div>
<div class="falta-mover" role="group" aria-label="El tamaño de la foto">
  <span class="falta-mover-rotulo">Tamaño</span>
  <button class="ronda-chico" data-tam="-1"${mk} aria-label="Más chica">−</button><b class="falta-foto-tam"${k === '' ? ' id="falta-foto-tam"' : ''}>${Math.round(z * 100)} %</b><button class="ronda-chico" data-tam="1"${mk} aria-label="Más grande">+</button>
  <button class="ronda-texto" data-tam-original${mk}>100 %</button>
</div>
<p class="falta-mover-nota">${k === '' ? 'En la compu, también: tocá la foto en el cuadro y movela con las flechas del teclado (con Shift, de a 10); con + y − la agrandás o la achicás.' : 'En la compu, también: con «Mover» abierto, las flechas del teclado corren la foto (con Shift, de a 10) y + y − la agrandan o la achican.'}</p>`;
}

// Si una imagen tiene partes transparentes (un PNG recortado, sin fondo): más del 3 % de lo que mide.
async function tieneTransparencia(blob) {
    const im = await createImageBitmap(blob), k = Math.min(1, 200 / Math.max(im.width, im.height));
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(im.width * k));
    cv.height = Math.max(1, Math.round(im.height * k));
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(im, 0, 0, cv.width, cv.height);
    im.close?.();
    const d = ctx.getImageData(0, 0, cv.width, cv.height).data;
    let vacios = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 16) vacios++;
    return vacios > (d.length / 4) * 0.03;
}

// La biblioteca del taller de gráficas, para elegir la foto de un jugador. El taller se carga recién acá.
// usar(jugador, su foto original, el taller): el taller, por si hace falta su gráfica (graficaDelTaller).
async function elegirDelTaller(app, { titulo, nota }, usar) {
    const [taller, { fotoComoImagen }] = await Promise.all([import('./taller.js'), import('./rondas.js')]);
    const { jugadoresDelTaller, pintarMiniDelTaller } = taller;
    const sinTildes = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const biblioteca = jugadoresDelTaller().sort((a, b) => sinTildes(a.nombre).localeCompare(sinTildes(b.nombre)));
    let ocupado = false;
    abrirHoja(app, {
        armar: () => ({
            titulo,
            cuerpo: biblioteca.length
                ? `<input type="search" class="pyq-buscar" id="falta-taller-buscar" placeholder="Buscar un jugador" autocomplete="off">
<div class="colores-lista"><div class="colores-grilla">${biblioteca.map((x) => `<button type="button" class="colores-uno fv-uno" data-taller="${esc(x.id)}" data-clave="${esc(sinTildes(x.nombre))}"><canvas aria-hidden="true"></canvas><span>${esc(x.nombre)}</span></button>`).join('')}</div></div>
<p class="hoja-nota" id="falta-taller-estado" role="status">${esc(nota)}</p>`
                : '<p class="hoja-nota">Tu biblioteca está vacía. Los jugadores que subas al <a href="#/taller">taller de gráficas</a> aparecen acá.</p><button type="button" class="boton" data-cerrar>Volver</button>'
        }),
        tocar: (e) => {
            const x = biblioteca.find((y) => y.id === e.target.closest('[data-taller]')?.dataset.taller), estado = document.getElementById('falta-taller-estado');
            if (!x || ocupado) return;
            ocupado = true;
            estado.textContent = 'Preparando la foto…';
            fotoComoImagen(`taller:${x.id}`).then((original) => {
                if (!original) throw new Error('sin foto');
                cerrarHoja();
                return usar(x, original, taller).catch((err) => alert(err?.message || 'No se pudo usar esa foto.'));
            }).catch(() => {
                ocupado = false;
                estado.textContent = 'No se pudo usar esa foto. Probá con otra.';
            });
        }
    });
    const hoja = app.querySelector('.hoja-fondo'), campo = document.getElementById('falta-taller-buscar');
    hoja.querySelector('.hoja').classList.add('hoja-colores');
    for (const b of hoja.querySelectorAll('[data-taller]')) pintarMiniDelTaller(b.querySelector('canvas'), b.dataset.taller);
    if (!campo) return;
    campo.oninput = () => {
        for (const b of hoja.querySelectorAll('.fv-uno')) b.hidden = !b.dataset.clave.includes(sinTildes(campo.value));
    };
    if (matchMedia('(pointer: fine)').matches) campo.focus();
}

// ---------- ¿Dónde jugaron juntos?: los dos jugadores de una pareja (PF, 20/12/2026) ----------
// Cada uno con su nombre y su foto (cualquiera, no hace falta PNG), encuadrada en su figurita (PF, 20/12/2026: «más
// movilidad, poder rotar, que el agrande no sea tan fuerte»): se arrastra con un dedo o con el mouse; con dos dedos se
// agranda y se gira; en la compu, la ruedita agranda y con Mayúscula gira. Abajo, el tamaño y el giro en barras, de a
// poco, «Enderezar» y «Como entró». Se guarda en la pareja (cuadro y cuadro2: ver recorteDe y dibujarRecorte en
// js/juntos-video.js).
function htmlPareja(ed, j, imgs) {
    const uno = (n) => {
        const f = imgs.get(n === 1 ? claveFoto(ed.id, j.id) : claveFoto2(ed.id, j.id));
        const sufijo = n === 1 ? '' : '2';
        return `<div class="juntos-jugador">
  <label class="cat-campo"><span>Jugador ${n}</span><input id="falta-j-nombre${sufijo}" type="text" value="${esc((n === 1 ? j.nombre : j.nombre2) ?? '')}" placeholder="${n === 1 ? 'Enzo Fernández' : 'Julián Álvarez'}" maxlength="30"></label>
  <div class="juntos-carta">${f ? `<canvas id="juntos-carta-${n}" width="352" height="472" aria-label="La foto en su figurita: arrastrala para encuadrarla; con dos dedos, agrandala o girala"></canvas>` : '<span class="juntos-sin">Sin foto</span>'}</div>
  ${f ? (() => {
        const q = (n === 1 ? j.cuadro : j.cuadro2) ?? {};
        const z = Math.max(ZOOM_CARTA.min, Math.min(ZOOM_CARTA.max, Number(q.z) || 1)), r = Number(q.r) || 0;
        return `<div class="juntos-ajuste">
    <label class="juntos-barra"><span>Tamaño <b data-valor-tam="${n}">${Math.round(z * 100)} %</b></span><input type="range" data-tam-carta="${n}" min="${ZOOM_CARTA.min}" max="${ZOOM_CARTA.max}" step="0.01" value="${z}"></label>
    <label class="juntos-barra"><span>Giro <b data-valor-giro="${n}">${String(r).replace('.', ',')}°</b></span><input type="range" data-giro-carta="${n}" min="-${GIRO_CARTA}" max="${GIRO_CARTA}" step="0.5" value="${r}"></label>
    <div class="juntos-ajuste-botones"><button class="ronda-texto" data-carta="${n}" data-zoom="derecho">Enderezar</button><button class="ronda-texto" data-carta="${n}" data-zoom="centrar">Como entró</button></div>
  </div>`;
    })() : ''}
  <div class="juntos-foto-botones"><label class="boton falta-subir">${f ? 'Cambiar la foto' : '+ Subir su foto'}<input id="falta-j-foto${sufijo}" type="file" accept="image/*" hidden></label><button type="button" class="boton gris falta-subir" data-del-taller="${n}">De tu taller</button>${f ? `<button class="ronda-texto" data-sacar-foto${sufijo}>Sacar</button>` : ''}</div>
</div>`;
    };
    return `<section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>1</span>Los dos jugadores</h2></div>
      <div class="juntos-jugadores">${uno(1)}${uno(2)}</div>
      <p class="cat-bloque-nota">Cualquier foto (no hace falta PNG); mejor una que no dé pistas, como una con la selección. Arrastrala en su figurita para encuadrar la cara; con dos dedos (o con las barras) la agrandás y la girás.</p>
    </section>`;
}
// Los colores de la pareja (PF, 20/12/2026). Los del club salen solos del escudo y se pueden elegir a mano: van cuando
// acierta, el primero en el borde de las figuritas y en la placa del ¡ACERTÓ!, el segundo en su letra. La placa del
// nombre puede tener los suyos (si no, la de la edición). El escudo va al lado: tocándolo se toma el color, que va al
// campo marcado (así la ventanita del color no lo tapa). Con la muestra arriba.
const CAMPOS_PAREJA = { 'falta-j-color': 'color', 'falta-j-color2': 'color2', 'falta-j-placa': 'placaColor', 'falta-j-placa-sombra': 'placaSombra', 'falta-j-placa-letra': 'placaLetra' };
const CAMPOS_PLACA = ['falta-j-placa', 'falta-j-placa-sombra', 'falta-j-placa-letra'];
const placaPropia = (j) => ['placaColor', 'placaSombra', 'placaLetra'].some((k) => HEX.test(j[k] ?? ''));
let destinoPipeta = 'falta-j-color';
const htmlColorClub = (ed, j) => {
    const aMano = HEX.test(j.color ?? '') || HEX.test(j.color2 ?? '');
    const t = tonosCompletos(ed);
    const campo = (id, valor, rotulo) => `<label data-destino="${id}"${destinoPipeta === id ? ' class="apuntado"' : ''}><input type="color" id="${id}" value="${esc(valor.toLowerCase())}"> ${rotulo}</label>`;
    return `<div class="juntos-color">
  <canvas id="juntos-color-muestra" class="falta-muestra" width="560" height="180" aria-label="Cómo queda al acertar"></canvas>
  <div class="juntos-color-fila">
    <div class="juntos-pipeta"><canvas id="juntos-escudo-pipeta" width="220" height="220" aria-label="El escudo: tocalo para tomar un color"></canvas><small>Tocá el escudo: el color va al marcado</small></div>
    <div class="juntos-color-campos">
      <span class="falta-grupo-titulo">Del club, al acertar</span>
      <span class="falta-grupo-colores">${campo('falta-j-color', j.color ?? '#808080', 'Borde y ¡ACERTÓ!')}${campo('falta-j-color2', j.color2 ?? '#ffffff', 'Letra del ¡ACERTÓ!')}</span>
      <span class="falta-grupo-titulo">Placa del nombre, al acertar</span>
      <span class="falta-grupo-colores">${campo('falta-j-placa', j.placaColor ?? t.placa, 'Placa')}${campo('falta-j-placa-sombra', j.placaSombra ?? t.sombra, 'Sombra')}${campo('falta-j-placa-letra', j.placaLetra ?? (HEX.test(j.placaColor ?? '') ? letraSobre(j.placaColor.toUpperCase()) : t.placaLetra ?? letraSobre(t.placa)), 'Letra')}</span>
    </div>
  </div>
  <small id="juntos-color-nota">${aMano ? 'Los del club, elegidos a mano.' : 'Los del club salen del escudo.'} ${ed.alAcertar === 'todas' ? 'Esta edición usa los mismos colores al acertar para todas (se cambia en la edición, en «Al acertar»): los del club quedan guardados para cuando vuelvas a «Del club de cada pareja».' : 'Al acertar: el borde de las figuritas y el ¡ACERTÓ! con el primero, la letra del ¡ACERTÓ! con el segundo.'} ${placaPropia(j) ? 'Al acertar, la placa del nombre pasa a sus colores; antes, la de la edición.' : 'La placa del nombre usa la de la edición (antes y al acertar).'}</small>
  <span class="juntos-ajuste-botones">${aMano ? '<button class="ronda-texto" data-color-escudo>Los del club, del escudo</button>' : ''}${placaPropia(j) ? '<button class="ronda-texto" data-placa-edicion>Placa como la edición</button>' : ''}</span>
</div>`;
};
// La muestra de la pareja al acertar, con los colores que están en los dos campos (cambia mientras se eligen).
function pintarMuestraPareja(ed) {
    const lienzo = document.getElementById('juntos-color-muestra');
    if (!lienzo) return;
    const c = lienzo.getContext('2d');
    const v = (id) => document.getElementById(id)?.value?.toUpperCase();
    const t = tonosCompletos(ed);
    const base = coloresJuntos({ tonos: t, marco: ed.marco }, {});
    const club = ed.alAcertar !== 'todas';
    const placa = v('falta-j-placa') ?? base.placa;
    const col = { ...base, placaSi: placa, placaSiTxt: v('falta-j-placa-letra') ?? letraSobre(placa), placaSombraSi: v('falta-j-placa-sombra') ?? base.placaSombra, nombre: (document.getElementById('falta-j-nombre')?.value.trim() || 'Nombre y apellido').toUpperCase(), bordeSi: club ? v('falta-j-color') : base.bordeSi, acerto: club ? v('falta-j-color') : base.acerto, acertoLetra: club ? v('falta-j-color2') : base.acertoLetra };
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#DCDCDC';
    c.fillRect(0, 0, lienzo.width, lienzo.height);
    c.setTransform(0.5, 0, 0, 0.5, lienzo.width / 2, lienzo.height / 2);
    muestraJuntos(c, 'alAcertar', col);
}
function prepararPareja(ed, j, imgs) {
    // Los colores del escudo, si no se eligieron a mano; después, la muestra.
    const campo = document.getElementById('falta-j-color'), campo2 = document.getElementById('falta-j-color2');
    const e0 = j.esc?.[0];
    document.fonts.load('30px Anton').catch(() => {}).then(() => pintarMuestraPareja(ed));
    if (campo && e0?.src && (!HEX.test(j.color ?? '') || !HEX.test(j.color2 ?? ''))) imagenChica(srcDe(e0.src, imgs)).then((im) => {
        const { uno, dos } = coloresDeEscudo(im);
        if (!campo.isConnected) return;
        if (uno && !HEX.test(j.color ?? '')) campo.value = uno.toLowerCase();
        if (campo2 && !HEX.test(j.color2 ?? '')) campo2.value = (dos ?? letraSobre(campo.value.toUpperCase())).toLowerCase();
        pintarMuestraPareja(ed);
    });
    // El escudo para tomar colores: tocándolo, el color va al campo marcado y se pasa al siguiente.
    const pip = document.getElementById('juntos-escudo-pipeta');
    if (pip && e0?.src) imagenChica(srcDe(e0.src, imgs)).then((im) => {
        if (!im || !pip.isConnected) return;
        const c = pip.getContext('2d', { willReadFrequently: true });
        const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height;
        const k = Math.min((pip.width - 20) / W, (pip.height - 20) / H);
        c.clearRect(0, 0, pip.width, pip.height);
        c.drawImage(im, (pip.width - W * k) / 2, (pip.height - H * k) / 2, W * k, H * k);
        pip.onclick = (ev) => {
            const r = pip.getBoundingClientRect();
            const x = Math.floor(((ev.clientX - r.left) / r.width) * pip.width), y = Math.floor(((ev.clientY - r.top) / r.height) * pip.height);
            let px;
            try {
                px = c.getImageData(x, y, 1, 1).data;
            } catch {
                return; // un escudo de otro origen no se deja leer
            }
            if (px[3] < 200) return; // afuera del escudo
            const hex = `#${[px[0], px[1], px[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
            const campo = document.getElementById(destinoPipeta);
            if (!campo) return;
            const orden = Object.keys(CAMPOS_PAREJA);
            campo.value = hex;
            destinoPipeta = orden[(orden.indexOf(destinoPipeta) + 1) % orden.length];
            campo.dispatchEvent(new Event('change', { bubbles: true }));
        };
    });
    for (const n of [1, 2]) {
        const lienzo = document.getElementById(`juntos-carta-${n}`);
        const src = imgs.get(n === 1 ? claveFoto(ed.id, j.id) : claveFoto2(ed.id, j.id));
        if (!lienzo || !src) continue;
        const cual = n === 1 ? 'cuadro' : 'cuadro2';
        imagenChica(src).then((im) => {
            if (!im || !lienzo.isConnected) return;
            let actual = j[cual] ?? null;
            const tam = document.querySelector(`[data-tam-carta="${n}"]`), giro = document.querySelector(`[data-giro-carta="${n}"]`);
            const dibujar = () => {
                const c = lienzo.getContext('2d');
                c.fillStyle = '#2b2b2b';
                c.fillRect(0, 0, lienzo.width, lienzo.height);
                dibujarRecorte(c, im, actual, 0, 0, lienzo.width, lienzo.height);
                // Las barras y sus números siguen a la foto (también al arrastrar o con dos dedos).
                const z = recorteDe(im, actual).z, r = Number(actual?.r) || 0;
                if (tam && document.activeElement !== tam) tam.value = z;
                if (giro && document.activeElement !== giro) giro.value = r;
                const vt = document.querySelector(`[data-valor-tam="${n}"]`), vg = document.querySelector(`[data-valor-giro="${n}"]`);
                if (vt) vt.textContent = `${Math.round(z * 100)} %`;
                if (vg) vg.textContent = `${String(r).replace('.', ',')}°`;
            };
            let reloj = 0;
            const poner = (nuevo) => {
                actual = nuevo;
                dibujar();
                clearTimeout(reloj);
                reloj = setTimeout(() => {
                    const e2 = edicionDe(ed.id);
                    const j2 = e2?.jugadores?.find((x) => x.id === j.id);
                    if (!j2) return;
                    if (actual) j2[cual] = actual;
                    else delete j2[cual];
                    guardarEdicion(e2);
                    pintarVista(e2, j2, imgs);
                }, 150);
            };
            lienzo.cuadro = { mover: (o) => poner(cuadroNuevo(im, actual, o)), centrar: () => poner(null) };
            dibujar();
            // Un dedo corre la foto; dos dedos la agrandan (por la distancia entre ellos) y la giran (por el ángulo).
            const dedos = new Map();
            let antes = null;
            const medida = () => {
                const [a, b] = [...dedos.values()];
                return { d: Math.hypot(b.x - a.x, b.y - a.y), ang: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
            };
            lienzo.onpointerdown = (e) => {
                dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
                try {
                    lienzo.setPointerCapture?.(e.pointerId);
                } catch {
                    /* sin captura: el arrastre sigue igual mientras el dedo esté encima */
                }
                antes = dedos.size === 2 ? medida() : { x: e.clientX, y: e.clientY };
            };
            lienzo.onpointermove = (e) => {
                if (!dedos.has(e.pointerId)) return;
                dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
                const r = lienzo.getBoundingClientRect();
                if (dedos.size === 2) {
                    const m = medida();
                    let dr = m.ang - antes.ang;
                    if (dr > 180) dr -= 360;
                    if (dr < -180) dr += 360;
                    lienzo.cuadro.mover({ k: antes.d ? m.d / antes.d : 1, dr, dx: -(m.x - antes.x) / r.width, dy: -(m.y - antes.y) / r.height });
                    antes = m;
                    return;
                }
                const dx = -(e.clientX - antes.x) / r.width, dy = -(e.clientY - antes.y) / r.height;
                antes = { x: e.clientX, y: e.clientY };
                if (dx || dy) lienzo.cuadro.mover({ dx, dy });
            };
            lienzo.onpointerup = lienzo.onpointercancel = (e) => {
                dedos.delete(e.pointerId);
                const [a] = [...dedos.values()];
                antes = a ? { x: a.x, y: a.y } : null;
            };
            lienzo.onwheel = (e) => {
                e.preventDefault();
                if (e.shiftKey) lienzo.cuadro.mover({ dr: (e.deltaY || e.deltaX) < 0 ? 1 : -1 });
                else lienzo.cuadro.mover({ k: e.deltaY < 0 ? 1.02 : 1 / 1.02 });
            };
        });
    }
}

function pintarJugador(app, ed, j, imgs, de) {
    if (!ed || !j) return (location.hash = M.ruta);
    const suyos = suyosDe(j), aMano = Array.isArray(j.estilo?.mano);
    const foto = imgs.get(claveFoto(ed.id, j.id));
    const fondoPropio = imgs.get(claveFondoJugador(ed.id, j.id));
    const fondoEdicion = imgs.get(claveFondo(ed.id));
    const otras = ediciones().filter((o) => o.id !== ed.id && (o.tonos || o.marco)); // las que tienen marco o colores propios
    const lleno = j.esc.length >= M.maxEquipos;
    const equipos = j.esc.map((e, k) => {
        const falta = k === j.falta;
        return `<div class="falta-equipo${falta ? ' falta' : ''}">
  <span class="turno">${k + 1}</span>
  <button class="falta-equipo-escudo${e.src ? '' : ' sin'}${buscador.para === k ? ' activo' : ''}" data-cambiar-escudo="${k}" title="${e.src ? 'Cambiar el escudo' : 'Elegir el escudo'}" aria-label="${e.src ? `Cambiar el escudo de ${esc(e.club)}` : `Elegir el escudo de ${esc(e.club)}`}">${e.src ? `<img src="${srcDe(e.src, imgs)}" alt="">` : '<span>?</span>'}</button>
  <b class="falta-club">${esc(e.club)}</b>
  ${M.anios ? `<input class="falta-anios" type="text" data-anios="${k}" value="${esc(e.anios)}" placeholder="Años (2011-2015)" aria-label="Años en ${esc(e.club)}" maxlength="14">` : `<span class="falta-de-a">${M.pareja ? 'Acá jugaron juntos' : k === 0 ? 'De acá salió' : 'Acá fue'}</span>`}
  ${M.tapar ? `<button class="falta-tapar${falta ? ' activo' : ''}" data-falta="${k}" aria-pressed="${falta}" title="${falta ? 'Tocalo de nuevo para destaparlo' : 'Que arranque con «?»'}">${falta ? '? Este se tapa' : 'Tapar este'}</button>` : ''}
  <span class="falta-botones">
    <button data-subir="${k}" aria-label="Antes"${k === 0 ? ' disabled' : ''}>↑</button>
    <button data-bajar="${k}" aria-label="Después"${k === j.esc.length - 1 ? ' disabled' : ''}>↓</button>
    <button data-sacar-equipo="${k}" aria-label="Sacar">×</button>
  </span>
</div>`;
    }).join('');
    const cambiando = buscador.para !== null && j.esc[buscador.para] ? j.esc[buscador.para] : null;
    if (!cambiando) buscador.para = null;
    const sinEscudo = j.esc.filter((e) => !e.src).length;
    const buscadorHtml = buscador.abierto && (!lleno || cambiando) ? `<div class="falta-buscador">
  ${cambiando ? `<div class="falta-buscador-cabeza"><b>El escudo de ${esc(cambiando.wiki || cambiando.club)}</b><button class="ronda-texto" data-cambiar-escudo="${buscador.para}">Cancelar</button></div>` : ''}
  <div class="falta-buscador-fila">
    <select id="falta-carpeta" aria-label="Carpeta de escudos">${Object.keys(ESCUDOS_PF).map((c) => `<option${c === buscador.carpeta ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select>
    <input id="falta-buscar" type="search" placeholder="Buscar en todas las carpetas" value="${esc(buscador.texto)}" aria-label="Buscar un escudo">
    <label class="boton falta-subir">+ Subir PNG<input id="falta-escudo-archivo" type="file" accept="image/png,image/webp,image/*"${cambiando ? '' : ' multiple'} hidden></label>
  </div>
  <div class="falta-resultados" id="falta-resultados">${htmlResultados()}</div>
</div>` : '';
    app.innerHTML = `
<section class="pagina falta-pagina falta-jugador-pagina">
  <div class="arriba"><a class="volver" href="${M.ruta}/${encodeURIComponent(ed.id)}">${flecha} ${esc(ed.nombre)}</a><p class="paso" style="margin:0">${esc(M.pregunta)}</p></div>
  <h1 class="titulo" style="margin-top: 14px">${esc(nombreDe(j) || (M.pareja ? 'Pareja nueva' : 'Jugador nuevo'))}</h1>
  <div class="falta-jugador-cuerpo">
  <aside class="falta-vista-caja">
    <div class="filtros falta-vista-modo"><span>Así va quedando</span><button class="chip${vistaAcerto ? '' : ' activo'}" data-vista="antes">Antes</button><button class="chip${vistaAcerto ? ' activo' : ''}" data-vista="acerto">Con ACERTÓ</button></div>
    <canvas id="falta-vista" width="1920" height="1080" aria-label="Vista previa del tablero"></canvas>
    ${foto && !M.pareja ? htmlMoverFoto('', j.mover?.z ?? 1) : ''}
  </aside>
  <div class="cat-bloques">
    ${M.pareja ? htmlPareja(ed, j, imgs) : `<section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>1</span>Nombre y foto</h2>${foto ? '<button class="ronda-texto" data-sacar-foto>Sacar la foto</button>' : ''}</div>
      <label class="cat-campo cat-titulo"><span>Nombre y apellido</span><input id="falta-j-nombre" type="text" value="${esc(j.nombre)}" placeholder="Julián Álvarez" maxlength="30"></label>
      <div class="falta-foto-fila">
        <span class="falta-foto">${foto ? `<img src="${foto}" alt="">` : ''}</span>
        <label class="boton falta-subir">${foto ? 'Cambiar el PNG' : '+ Subir su PNG'}<input id="falta-j-foto" type="file" accept="image/png,image/webp,image/*" hidden></label>
        <button type="button" class="boton gris falta-subir" data-del-taller="0">De tu taller</button>
      </div>
      <p class="cat-bloque-nota">${M.enLienzo ? 'Un PNG sin fondo: va arriba, como silueta negra hasta que acierta. Sin foto no hay silueta.' : 'Un PNG sin fondo, como en la carrera: va arriba, encima del nombre.'}</p>
    </section>`}
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>2</span>${M.pareja ? 'El club donde jugaron juntos' : M.id === 'pase' ? 'El pase' : 'Su carrera'}</h2></div>
      <p class="cat-bloque-nota">${M.pareja ? 'Elegí su escudo de las carpetas (o subí el PNG); tocándolo, se cambia. Con ACERTÓ, el escudo con «?» gira y aparece este, y los bordes de las figuritas se pintan del color del club.' : M.id === 'pase' ? 'Primero el club de donde salió y después al que fue (con ↑ y ↓ se dan vuelta). Tocando un escudo, se cambia.' : `Los equipos en orden, del primero al último (hasta ${M.maxEquipos}), con sus años.${M.tapar ? ' Tocá «Tapar este» en el que arranca con «?»; tocándolo de nuevo, se destapa.' : ''} Tocando un escudo, se cambia.`}</p>
      <div class="falta-equipos">${equipos}</div>
      ${sinEscudo ? `<p class="falta-sin-escudo-nota">${sinEscudo === 1 ? 'A un equipo le falta el escudo' : `A ${sinEscudo} equipos les falta el escudo`}: tocá el «?» y elegilo de las carpetas o subí su PNG.</p>` : ''}
      <div class="falta-sumar-fila">
        ${lleno ? '' : `<button class="boton falta-sumar" data-abrir-buscador>${buscador.abierto && !cambiando ? 'Cerrar' : M.pareja ? '+ Elegir el club' : '+ Sumar equipo'}</button>`}
        ${M.wiki ? `<button class="boton gris falta-sumar" data-pegar-wiki aria-expanded="${pegado.abierto}">${pegado.abierto ? 'Cerrar Wikipedia' : 'Pegar de Wikipedia'}</button>` : ''}
      </div>
      ${M.wiki && pegado.abierto ? htmlWiki(j) : ''}
      ${buscadorHtml}
      ${M.pareja && j.esc.length ? htmlColorClub(ed, j) : ''}
      ${M.id === 'pase' ? `<div class="falta-pase-datos">
        <label class="cat-campo"><span>Cuánto se pagó</span><input id="falta-j-monto" type="text" value="${esc(j.monto ?? '')}" placeholder="€45.000.000 o LIBRE" maxlength="24"></label>
        <label class="cat-campo"><span>Año (si querés)</span><input id="falta-j-anio" type="text" inputmode="numeric" value="${esc(j.anio ?? '')}" placeholder="2025" maxlength="9"></label>
        <button class="chip" data-libre>LIBRE</button>
      </div>` : ''}
    </section>
    ${M.pareja ? '' : `<section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>3</span>Su fondo</h2>${fondoPropio ? '<button class="ronda-texto" data-sacar-fondo-jugador>Sacar</button>' : ''}</div>
      <div class="falta-fondo-fila">
        ${fondoPropio ? lienzoFondo('jugador') : fondoEdicion ? lienzoFondo('jugador-edicion', ' de-edicion') : '<span class="falta-fondo">Sin fondo</span>'}
        <label class="boton falta-subir">${fondoPropio ? 'Cambiar su fondo' : (M.pareja ? '+ Subir un fondo para ellos' : '+ Subir un fondo para él')}<input id="falta-j-fondo" type="file" accept="image/*" hidden></label>
      </div>
      ${fondoPropio ? htmlEncuadre('jugador') : ''}
      ${fondoPropio ? controlOpacidad('jugador', opacidadDe(j)) : ''}
      ${htmlFondoAcerto(imgs.get(claveFondoAcertoJugador(ed.id, j.id)), 'falta-j-fondo-acerto', 'data-sacar-fondo-acerto-jugador', imgs.has(claveFondoAcerto(ed.id)) ? 'Uno para él, en lugar del de ACERTÓ de la edición (una foto con la camiseta, por ejemplo).' : 'Va en lugar de su fondo cuando acierta (una foto con la camiseta, por ejemplo). Si no subís uno, queda el mismo.')}
      <p class="cat-bloque-nota">${fondoPropio ? 'Tiene su fondo propio: va en lugar del de la edición, aclarado al porcentaje que elijas (100 %, tal cual). Con «Sacar» vuelve al de la edición.' : 'Si no subís uno, va el de la edición. Si subís uno (una foto de él, por ejemplo), va solo en este jugador.'} En 1920 × 1080, como el de la edición.</p>
    </section>
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>4</span>Su marco y colores</h2>${j.estilo ? '<button class="ronda-texto" data-estilo-cero>Volver a los de la edición</button>' : ''}</div>
      <p class="cat-bloque-nota">${!j.estilo ? `Van los de la edición. Tocá cualquiera y cambia solo en ${esc(j.nombre?.trim() || 'este jugador')}: la edición y los demás quedan como están.` : aMano ? `Lo que está con borde verde es solo de ${esc(j.nombre?.trim() || 'este jugador')}. Lo demás sigue a la edición, aunque después la cambies.` : `Son los de «${esc(j.estilo.nombre || 'otra edición')}», copiados solo para ${esc(j.nombre?.trim() || 'este jugador')}. Podés cambiar cualquiera.`}</p>
      ${otras.length || (j.estilo && !aMano) ? `<label class="cat-campo falta-estilo-campo"><span>El marco y los colores</span><select id="falta-j-estilo">
        <option value="">Los de la edición («${esc(ed.nombre)}»)</option>
        ${aMano ? '<option value="mano" selected>Los suyos, elegidos acá</option>' : ''}
        ${otras.map((o) => `<option value="${esc(o.id)}"${!aMano && j.estilo?.desde === o.id ? ' selected' : ''}>Como «${esc(o.nombre)}»</option>`).join('')}
        ${j.estilo && !aMano && !otras.some((o) => o.id === j.estilo.desde) ? `<option value="${esc(j.estilo.desde || 'propio')}" selected>Como «${esc(j.estilo.nombre || 'otra edición')}»</option>` : ''}
      </select></label>` : ''}
      ${htmlMarcoColores(edicionDeJugador(ed, j), { suyos, subida: conBanderaSubida(ed, j, imgs), rapidos: clubesDe(j, imgs) })}
    </section>`}
  </div>
  </div>
  <div class="falta-pie-botones">
    <button class="boton gris" type="button" data-duplicar-jugador>${M.pareja ? 'Duplicar pareja' : 'Duplicar jugador'}</button>
    <a class="boton" href="${M.ruta}/${encodeURIComponent(ed.id)}">Listo</a>
  </div>
</section>`;
    if (M.pareja) prepararPareja(ed, j, imgs);
    else {
        dibujarMarcoDeJugador(ed, j, imgs);
        prepararColores(de);
    }
    if (fondoPropio) prepararEncuadre({
        cual: 'jugador',
        src: fondoPropio,
        opacidad: () => opacidadDe(edicionDe(ed.id)?.jugadores?.find((x) => x.id === j.id)),
        leer: () => edicionDe(ed.id)?.jugadores?.find((x) => x.id === j.id)?.encuadre,
        guardar: (encuadre) => {
            const e2 = edicionDe(ed.id);
            const j2 = e2?.jugadores?.find((x) => x.id === j.id);
            if (!j2) return;
            if (encuadre) j2.encuadre = encuadre;
            else delete j2.encuadre;
            guardarEdicion(e2);
        },
        alCambiar: () => {
            const e2 = edicionDe(ed.id), j2 = e2?.jugadores?.find((x) => x.id === j.id);
            if (!j2) return;
            pintarVista(e2, j2, imgs);
            dibujarMarcoDeJugador(e2, j2, imgs);
        }
    });
    else if (fondoEdicion) dibujarFondoChico(document.getElementById('falta-fondo-vista-jugador-edicion'), fondoEdicion, opacidadDe(ed), ed.encuadre);
}

// ---------- El juego ----------
let juego = null;
let guardando = 0; // tandas que todavía esperan su audio

function apagarSiSeFue() {
    if (!juego && !guardando) apagarMicrofono();
}

export function salirDeFalta() {
    salirDeCargarVideo();
    dejarDeEscuchar();
    if (!juego) return;
    clearInterval(juego.intervalo);
    cancelAnimationFrame(juego.cuadro ?? 0);
    removeEventListener('resize', acomodar);
    visualViewport?.removeEventListener('resize', acomodar);
    document.body.style.overflow = '';
    juego = null;
    apagarSiSeFue();
}

const anotacionNueva = () => ({ aparecen: [null], resp: [], final: 0, ronda: null });

function guardarLaRonda(g) {
    const a = g.anota;
    if (a.ronda) return;
    const inicio = inicioDePista();
    const seg = (h) => Math.round(h - inicio) / 1000;
    const p = pistaActual();
    const fecha = p?.fecha ?? Date.now();
    const pasos = a.aparecen.map((h) => (h === null ? 0 : seg(h)));
    const final = seg(a.final);
    const aciertos = a.resp.map((x) => {
        const toque = seg(x.hora);
        const minimo = (pasos[x.k] ?? 0) + 0.3;
        const momento = x.tipo === 'tiempo' ? toque : Math.max(minimo, Math.min(toque, toque - ADELANTO));
        return { k: x.k, tipo: x.tipo, toque, momento: Math.round(momento * 1000) / 1000, movido: false };
    });
    const carreras = g.lista.map((j) => ({ id: j.id, nombre: j.nombre, placa: j.placa, esc: j.esc.map((e) => ({ club: e.club, anios: e.anios, src: e.src })), foto: j.foto, falta: j.falta, ...(j.monto !== undefined ? { monto: j.monto, anio: j.anio } : {}), ...(j.nombre2 !== undefined ? { nombre2: j.nombre2, placa2: j.placa2, foto2: j.foto2 ?? null, cuadro: j.cuadro ?? null, cuadro2: j.cuadro2 ?? null, color: j.color ?? null, color2: j.color2 ?? null, placaColor: j.placaColor ?? null, placaSombra: j.placaSombra ?? null, placaLetra: j.placaLetra ?? null } : {}), ...(j.estilo ? { estilo: j.estilo } : {}), ...(j.fondoAcerto ? { fondoAcerto: j.fondoAcerto } : {}), fondo: j.fondo, opacidad: j.opacidad, encuadre: j.encuadre ?? null, mover: j.mover ?? null }));
    const eventos = (p?.eventos ?? []).map((e) => ({ ...e }));
    const esta = { estado: 'guardando' };
    a.ronda = esta;
    guardando += 1;
    const finHora = a.final;
    setTimeout(async () => {
        const audio = conMicrofono() ? audioEntre(inicio - 4000, finHora + 4500) : null;
        if (!juego || juego.anota === a) terminarRondaMicrofono();
        guardando -= 1;
        apagarSiSeFue();
        const ronda = { id: `${g.motor.id}-${fecha}`, juego: g.motor.id, fecha, pista: p?.id ?? null, nombre: await nombreNuevo(fecha), edicion: g.ed.id, nombreEdicion: g.ed.nombre, fondo: g.fondo, ...(g.fondoAcerto ? { fondoAcerto: g.fondoAcerto } : {}), opacidad: g.opacidad, encuadre: g.encuadre ?? null, tonos: tonosCompletos(g.ed), marco: g.ed.marco ?? null, bandera: g.bandera ?? null, seg: g.seg, carreras, pasos, final, fin: final + 4, aciertos, eventos, video: false };
        try {
            await guardarRonda(conEncuadre(ronda), audio ? comprimirAudio({ ...audio, desde: -4 }) : null);
            Object.assign(esta, { estado: 'guardada', id: ronda.id });
        } catch {
            esta.estado = 'no';
        }
        if (juego === g && g.anota === a) pintarCostados();
    }, 4600);
}

// Los jugadores listos de una edición, con sus imágenes, como van al juego y a la ronda.
const listaDeJuego = (ed, imgs) => (ed.jugadores ?? []).filter(listo).map((j) => ({
    id: j.id,
    nombre: j.nombre,
    placa: j.nombre.toUpperCase(),
    esc: j.esc.map((e) => ({ club: e.club, anios: e.anios, src: srcDe(e.src, imgs) })),
    foto: imgs.get(claveFoto(ed.id, j.id)) ?? null,
    ...M.datos(j),
    ...(M.extra?.(ed, j, imgs) ?? {}),
    ...extrasDe(ed, j, imgs),
    fondo: imgs.get(claveFondoJugador(ed.id, j.id)) ?? null,
    opacidad: opacidadDe(j),
    encuadre: j.encuadre ?? null,
    mover: j.mover ?? null
}));

export async function faltaJugar(app, id) {
    const ed = edicionDe(id);
    if (!ed) return (location.hash = M.ruta);
    if (!enSuJuego(ed)) return;
    const hash = location.hash;
    const imgs = await imagenesDe(ed.id);
    if (location.hash !== hash) return;
    const lista = (ed.jugadores ?? []).filter(listo).map((j) => ({
        id: j.id,
        nombre: j.nombre,
        placa: j.nombre.toUpperCase(),
        esc: j.esc.map((e) => ({ club: e.club, anios: e.anios, src: srcDe(e.src, imgs) })),
        foto: imgs.get(claveFoto(ed.id, j.id)) ?? null,
        ...M.datos(j),
        ...(M.extra?.(ed, j, imgs) ?? {}),
        ...extrasDe(ed, j, imgs),
        fondo: imgs.get(claveFondoJugador(ed.id, j.id)) ?? null,
        opacidad: opacidadDe(j),
        encuadre: j.encuadre ?? null,
        mover: j.mover ?? null
    }));
    if (!lista.length) return (location.hash = `${M.ruta}/${encodeURIComponent(id)}`);
    for (const j of lista) {
        for (const e of j.esc) new Image().src = e.src;
        if (j.foto) new Image().src = j.foto;
    }
    const estilo = { ...estiloDe(ed), corto: (ed.nombre || '').toUpperCase() };
    const fondo = imgs.get(claveFondo(ed.id)) ?? null;
    juego = { ed, lista, estilo, fondo, fondoAcerto: imgs.get(claveFondoAcerto(ed.id)) ?? null, bandera: banderaDe(ed, imgs), encuadre: ed.encuadre ?? null, opacidad: opacidadDe(ed), seg: leer(CLAVE_RELOJ, 0), i: 0, res: {}, rev: false, t: 0, intervalo: 0, efectos: null, anota: anotacionNueva(), motor: M, t0: performance.now(), hasta: 0 };
    if (conMicrofono()) {
        prenderMicrofono();
        empezarRondaMicrofono();
    }
    juego.t = juego.seg;
    document.body.style.overflow = 'hidden';
    app.onchange = app.oninput = app.onfocusin = app.onpointerdown = null;
    app.innerHTML = `
<div class="escena-h">
  <div class="lienzo-h" id="lienzo-h">
    <div class="placa-video" style="background-color: ${estilo.marco}">
      ${M.enLienzo ? '<canvas class="tablero-vivo" id="tablero-vivo" width="1920" height="1080" aria-hidden="true"></canvas>' : ''}
      <div class="tablero${M.enLienzo ? ' sobre-vivo' : ''}" id="tablero" style="background-position: center"></div>
    </div>
    <div class="costado izq" id="izq"></div>
    <div class="costado der" id="der"></div>
  </div>
  <div class="girar" id="girar">
    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M3 9a9 9 0 004 9M21 15a9 9 0 00-4-9"/></svg>
    <p>Girá el celular</p>
    <small>Este juego se graba con el celular acostado.</small>
    <a href="${M.ruta}/${encodeURIComponent(id)}">Volver a la edición</a>
  </div>
</div>`;
    app.onclick = tocar;
    addEventListener('resize', acomodar);
    visualViewport?.addEventListener('resize', acomodar);
    acomodar();
    empezarPista(M.id);
    mostrarMarca();
    if (M.enLienzo) empezarVivo(juego);
    pintarCarrera();
    juego.intervalo = setInterval(tic, 1000);
}

// El lienzo de 844 × 390 se escala para ocupar la pantalla acostada, centrado.
function acomodar() {
    const lienzo = document.getElementById('lienzo-h');
    const girar = document.getElementById('girar');
    if (!juego || !lienzo) return;
    const W = visualViewport?.width ?? innerWidth;
    const H = visualViewport?.height ?? innerHeight;
    const parado = H > W;
    girar.hidden = !parado;
    lienzo.style.visibility = parado ? 'hidden' : 'visible';
    const s = Math.min(W / 844, H / 390);
    lienzo.style.transform = `translate(${(W - 844 * s) / 2}px, ${(H - 390 * s) / 2}px) scale(${s})`;
}

function tic() {
    const g = juego;
    if (!g || !g.seg || g.rev || g.i >= g.lista.length || g.t <= 0 || !document.getElementById('girar')?.hidden) return;
    g.t -= 1;
    if (g.t <= 0) {
        g.res[g.lista[g.i].id] = 'tiempo';
        g.rev = true;
        g.anota.resp.push({ k: g.i, tipo: 'tiempo', hora: performance.now() });
        sonar('tiempo');
        pintarRespuesta();
    } else {
        if (g.t <= 5) sonar('tic');
        pintarReloj();
    }
}

function tocar(e) {
    const g = juego;
    if (!g) return;
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    const cur = g.lista[g.i];
    if (accion === 'bajar' || accion === 'compartir') {
        const archivo = g.efectos?.archivo;
        if (archivo) accion === 'bajar' ? bajarArchivo(archivo) : compartirArchivo(archivo);
    } else if ((accion === 'si' || accion === 'no') && cur && !g.rev) {
        g.res[cur.id] = accion;
        g.rev = true;
        g.anota.resp.push({ k: g.i, tipo: accion, hora: performance.now() });
        sonar(accion);
        pintarRespuesta();
    } else if (accion === 'dicha' && cur && g.rev && ['no', 'tiempo'].includes(g.res[cur.id])) {
        // No la sacó y se la dijeron: se muestra desde ahora, en lugar de «dejalo en los comentarios».
        g.res[cur.id] = 'dicha';
        const ultima = g.anota.resp.at(-1);
        if (ultima?.k === g.i) Object.assign(ultima, { tipo: 'dicha', hora: performance.now() });
        pintarRespuesta();
    } else if (accion === 'sigue' && g.rev) {
        if (g.i + 1 < g.lista.length) sonar('otra');
        if (g.i + 1 < g.lista.length) g.anota.aparecen.push(performance.now());
        else g.anota.final = performance.now();
        g.i += 1;
        g.rev = false;
        g.t = g.seg;
        pintarCarrera();
    } else if (accion === 'volver' && g.rev) {
        deshacerSonido();
        if (g.anota.resp.at(-1)?.k === g.i) g.anota.resp.pop();
        delete g.res[cur.id];
        g.rev = false;
        g.t = g.seg;
        pintarRespuesta();
    } else if (accion === 'otro') {
        if (conMicrofono()) {
            prenderMicrofono();
            empezarRondaMicrofono();
        }
        empezarPista(g.motor.id);
        mostrarMarca();
        g.anota = anotacionNueva();
        g.t0 = performance.now();
        g.efectos = null;
        g.i = 0;
        g.res = {};
        g.rev = false;
        g.t = g.seg;
        pintarCarrera();
    }
}

// ---------- El tablero dibujado (los juegos con enLienzo: «¿Quién es?» y «Adivinar la transferencia») ----------
// En la cancha se ve el mismo dibujo que después va al video (su motor, en su *-video.js): una ronda «en vivo» armada
// con lo que se va anotando (cuándo apareció cada jugador y cada respuesta), dibujada en cada cuadro. Se dibuja
// mientras hay algo moviéndose (2 s después de cada toque, y 2,5 s en el resultado), para no gastar batería.
function rondaViva(g) {
    const s = (h) => (h - g.t0) / 1000;
    const a = g.anota;
    return {
        ...g.viva,
        pasos: a.aparecen.map((h) => (h === null ? 0 : s(h))),
        final: a.final ? s(a.final) : 1e9,
        aciertos: a.resp.map((x) => ({ k: x.k, tipo: x.tipo, momento: s(x.hora) }))
    };
}
function empezarVivo(g) {
    g.viva = { edicion: g.ed.id, fondo: g.fondo, fondoAcerto: g.fondoAcerto, opacidad: g.opacidad, encuadre: g.encuadre, tonos: tonosCompletos(g.ed), marco: g.ed.marco ?? null, bandera: g.bandera, seg: 0, carreras: g.lista, pasos: [0], final: 1e9, aciertos: [] };
    g.listo = false;
    g.motor.preparar(g.viva).catch(() => {}).then(() => {
        if (juego !== g) return;
        g.listo = true;
        moverVivo(g, 2);
    });
    const cuadro = () => {
        if (juego !== g) return;
        g.cuadro = requestAnimationFrame(cuadro);
        const lienzo = document.getElementById('tablero-vivo');
        const t = (performance.now() - g.t0) / 1000;
        if (!g.listo || !lienzo || t > g.hasta) return;
        const c = lienzo.getContext('2d');
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, 1920, 1080);
        g.motor.dibujar(c, t, rondaViva(g), rondaViva(g).aciertos);
    };
    g.cuadro = requestAnimationFrame(cuadro);
}
// Que se dibuje los próximos `seg` segundos.
function moverVivo(g, seg) {
    g.hasta = Math.max(g.hasta, (performance.now() - g.t0) / 1000 + seg);
}

// Una carrera nueva: el tablero entero (los escudos entran de a uno). El que falta, con su «?» encima del escudo
// escondido: con ACERTÓ, el «?» se va y el escudo entra con un rebotito.
function pintarCarrera() {
    const g = juego;
    const tablero = document.getElementById('tablero');
    if (!g || !tablero) return;
    if (g.i >= g.lista.length) return pintarFinal();
    if (g.motor.enLienzo) {
        tablero.innerHTML = '<div id="reloj"></div>';
        return pintarRespuesta();
    }
    const cur = g.lista[g.i];
    ponerFondo(tablero, cur.fondo || g.fondo, cur.fondo ? cur.opacidad : g.opacidad, cur.fondo ? cur.encuadre : g.encuadre);
    tablero.parentElement.style.backgroundColor = estiloCarrera(g, cur).marco; // su marco propio, si tiene
    const escudos = cur.esc.map((e, j) => `
<div class="paso-carrera" style="animation-delay:${(0.1 + j * 0.12).toFixed(2)}s">
  <div class="escudo${j === cur.falta ? ' falta-hueco' : ''}"${j === cur.falta ? ' id="falta-hueco"' : ''}>${j === cur.falta ? '<b class="falta-signo" aria-hidden="true">?</b>' : ''}<img src="${e.src}" alt="${j === cur.falta ? '' : esc(e.club)}"><svg class="anios" width="104" height="22" viewBox="0 0 104 22" role="img" aria-label="${esc(e.anios)}"><text x="52" y="17" text-anchor="middle">${esc(e.anios)}</text></svg></div>
  ${j < cur.esc.length - 1 ? flechaCarrera : ''}
</div>`).join('');
    tablero.innerHTML = `
<div class="figura" id="figura"></div>
<div class="zocalo" id="zocalo"></div>
<div class="fila-escudos">${escudos}</div>
<div id="sello"></div>
<div id="reloj"></div>`;
    pintarRespuesta();
}

// El fondo del tablero: el propio del jugador o el de la edición; en el resultado, el de la edición (o el del último).
// Aclarado: un blanco al 80 % encima de la foto, que es lo mismo que la foto al 20 % sobre blanco (como en el video).
// Aclarado: un blanco encima de la foto, a 100 − opacidad, que es lo mismo que la foto a esa opacidad sobre blanco.
const cssFondo = (fondo, opacidad) => {
    if (!fondo) return 'none';
    const velo = (1 - opacidad / 100).toFixed(2);
    return `${opacidad < OPACIDAD_MAX ? `linear-gradient(rgba(255,255,255,${velo}), rgba(255,255,255,${velo})), ` : ''}url('${fondo}')`;
};
// En la cancha, el fondo con su encuadre, igual que en el video: el tamaño y la posición en px del tablero (674 × 370).
function ponerFondo(tablero, fondo, opacidad, encuadre) {
    tablero.style.backgroundImage = cssFondo(fondo, opacidad);
    tablero.style.backgroundSize = '';
    tablero.style.backgroundPosition = 'center'; // sin encuadre, como siempre
    if (!fondo || !encuadre) return;
    imagenChica(fondo).then((im) => {
        if (!im || !tablero.isConnected || !tablero.style.backgroundImage.includes(fondo.slice(0, 40))) return;
        const k = cajaFondo(im.naturalWidth, im.naturalHeight, encuadre);
        const tam = `${k.w.toFixed(1)}px ${k.h.toFixed(1)}px`, pos = `${(k.x - 10).toFixed(1)}px ${(k.y - 10).toFixed(1)}px`;
        const velo = opacidad < OPACIDAD_MAX;
        tablero.style.backgroundSize = velo ? `100% 100%, ${tam}` : tam;
        tablero.style.backgroundPosition = velo ? `0 0, ${pos}` : pos;
    });
}
// El control de la opacidad del fondo, en una línea: «Foto al 20 %» y la barra.
const controlOpacidad = (cual, valor) => `<label class="falta-opacidad"><span>Foto al <b id="falta-opacidad-${cual}">${valor} %</b></span><input type="range" min="${OPACIDAD_MIN}" max="${OPACIDAD_MAX}" step="5" value="${valor}" data-opacidad="${cual}" aria-label="Opacidad de la foto del fondo"></label>`;
function moverOpacidad(control, fondo) {
    const v = Number(control.value);
    const rotulo = document.getElementById(`falta-opacidad-${control.dataset.opacidad}`);
    if (rotulo) rotulo.textContent = `${v} %`;
    const mini = control.closest('.cat-bloque')?.querySelector('canvas.falta-fondo');
    if (mini && fondo) dibujarFondoChico(mini, fondo, v, mini.encuadre);
}

// ---------- Encuadrar el fondo (PF, 17/12/2026): moverlo y agrandarlo; ver cajaFondo en falta-video.js ----------
// La vista chica del fondo (el tablero sin el marco) se toca para marcarla; marcada, las flechas del teclado la corren
// (con Shift, de a 10) y + y − la agrandan o la achican; también se arrastra (con el mouse o con el dedo). En el
// celular, los botones ◀ ▲ ▼ ▶ − + y «Centrar». Siempre cubre todo el cuadro.
const PASO_ZOOM = 0.05;
const imagenesChicas = new Map();
function imagenChica(src) {
    if (!imagenesChicas.has(src)) imagenesChicas.set(src, new Promise((ok) => {
        const im = new Image();
        im.onload = () => ok(im);
        im.onerror = () => ok(null);
        im.src = src;
    }));
    return imagenesChicas.get(src);
}
// El fondo del ACERTÓ: una miniatura, subir o cambiar, y sacar.
const htmlFondoAcerto = (src, idArchivo, sacar, nota) => `<div class="falta-acerto-fila">
  <span class="falta-acerto-mini">${src ? `<img src="${src}" alt="">` : 'Igual'}</span>
  <div class="falta-acerto-textos"><b>Fondo del ACERTÓ</b><small>${esc(nota)}</small></div>
  <span class="falta-acerto-botones"><label class="boton falta-subir">${src ? 'Cambiar' : '+ Subir'}<input id="${idArchivo}" type="file" accept="image/*" hidden></label>${src ? `<button class="ronda-texto" ${sacar}>Sacar</button>` : ''}</span>
</div>`;
const lienzoFondo = (cual, extra = '') => `<canvas class="falta-fondo falta-fondo-lienzo${extra}" id="falta-fondo-vista-${cual}" width="674" height="370" aria-label="El fondo"></canvas>`;
function dibujarFondoChico(lienzo, src, opacidad, encuadre, marcado = false) {
    if (!lienzo) return;
    lienzo.encuadre = encuadre ?? null;
    imagenChica(src).then((im) => {
        if (!lienzo.isConnected) return;
        const c = lienzo.getContext('2d');
        c.setTransform(lienzo.width / 674, 0, 0, lienzo.height / 370, -10 * (lienzo.width / 674), -10 * (lienzo.height / 370));
        pintarFondo(c, im, opacidad, lienzo.encuadre);
        if (marcado) {
            c.setTransform(1, 0, 0, 1, 0, 0);
            c.strokeStyle = '#19e065';
            c.lineWidth = 6;
            c.setLineDash([16, 10]);
            c.strokeRect(3, 3, lienzo.width - 6, lienzo.height - 6);
        }
    });
}
export function htmlEncuadre(cual) {
    const b = (que, texto, rotulo) => `<button class="ronda-chico" data-encuadre="${que}" data-encuadre-cual="${cual}" aria-label="${rotulo}">${texto}</button>`;
    return `<div class="falta-mover falta-encuadre" role="group" aria-label="Encuadrar el fondo">
  <span class="falta-mover-rotulo">Encuadrar el fondo</span>
  ${b('-1,0', '◀', 'A la izquierda')}${b('0,-1', '▲', 'Arriba')}${b('0,1', '▼', 'Abajo')}${b('1,0', '▶', 'A la derecha')}${b('menos', '−', 'Más chico')}${b('mas', '+', 'Más grande')}
  <button class="ronda-texto" data-encuadre="centrar" data-encuadre-cual="${cual}">Centrar</button>
</div>
<p class="falta-mover-nota">En la compu, también: tocá el fondo y movelo con las flechas del teclado (con Shift, de a 10) o arrastralo; + y − lo agrandan o lo achican. Siempre cubre todo el cuadro.</p>`;
}
let encuadre = null; // el que está en pantalla: { cual, mover(dx, dy, dzoom), centrar(), marcado }
function teclasEncuadre(e) {
    if (!encuadre?.marcado || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest?.('input, textarea, select')) return;
    if (!document.getElementById(`falta-fondo-vista-${encuadre.cual}`)) return (encuadre = null);
    const paso = e.shiftKey ? 10 : 1;
    const d = { ArrowLeft: [-paso, 0, 0], ArrowRight: [paso, 0, 0], ArrowUp: [0, -paso, 0], ArrowDown: [0, paso, 0], '+': [0, 0, PASO_ZOOM], '=': [0, 0, PASO_ZOOM], '-': [0, 0, -PASO_ZOOM], _: [0, 0, -PASO_ZOOM] }[e.key];
    if (e.key === 'Escape') return encuadre.marcar(false);
    if (!d) return;
    e.preventDefault();
    encuadre.mover(...d);
}
addEventListener('keydown', teclasEncuadre);
// Tocar afuera de la vista y de sus botones la desmarca.
addEventListener('pointerdown', (e) => {
    if (encuadre?.marcado && !e.target.closest?.(`#falta-fondo-vista-${encuadre.cual}, [data-encuadre-cual="${encuadre.cual}"]`)) encuadre.marcar(false);
});
function prepararEncuadre({ cual, src, opacidad, leer, guardar, alCambiar }) {
    const lienzo = document.getElementById(`falta-fondo-vista-${cual}`);
    if (!lienzo) return;
    const seguia = encuadre?.cual === cual && encuadre.marcado;
    const dibujar = () => dibujarFondoChico(lienzo, src, opacidad(), leer(), encuadre?.marcado);
    let reloj = 0;
    const poner = (nuevo, guardarYa) => {
        const limpio = nuevo.zoom > 1 || nuevo.x || nuevo.y ? nuevo : null;
        lienzo.encuadre = limpio;
        clearTimeout(reloj);
        const hacer = () => {
            guardar(limpio);
            alCambiar();
        };
        if (guardarYa) hacer();
        else reloj = setTimeout(hacer, 250);
        dibujarFondoChico(lienzo, src, opacidad(), limpio, encuadre?.marcado);
    };
    encuadre = {
        cual,
        marcado: seguia,
        marcar(si) {
            this.marcado = si;
            dibujar();
        },
        async mover(dx, dy, dzoom) {
            const im = await imagenChica(src);
            if (!im) return;
            const actual = lienzo.encuadre ?? { zoom: 1, x: 0, y: 0 };
            poner(cajaFondo(im.naturalWidth, im.naturalHeight, { zoom: (actual.zoom ?? 1) + dzoom, x: (actual.x ?? 0) + dx, y: (actual.y ?? 0) + dy }).encuadre);
        },
        centrar() {
            poner({ zoom: 1, x: 0, y: 0 }, true);
        }
    };
    lienzo.encuadre = leer() ?? null;
    dibujar();
    // Arrastrar: con el mouse o con el dedo, la imagen sigue al puntero (en unidades del tablero).
    let arrastre = null;
    lienzo.onpointerdown = (e) => {
        encuadre.marcar(true);
        arrastre = { x: e.clientX, y: e.clientY };
        lienzo.setPointerCapture?.(e.pointerId);
    };
    lienzo.onpointermove = (e) => {
        if (!arrastre) return;
        const k = 674 / lienzo.getBoundingClientRect().width;
        const dx = Math.round((e.clientX - arrastre.x) * k), dy = Math.round((e.clientY - arrastre.y) * k);
        if (!dx && !dy) return;
        arrastre = { x: arrastre.x + dx / k, y: arrastre.y + dy / k };
        encuadre.mover(dx, dy, 0);
    };
    lienzo.onpointerup = lienzo.onpointercancel = () => (arrastre = null);
    for (const b of document.querySelectorAll(`[data-encuadre-cual="${cual}"]`)) {
        b.onclick = (e) => {
            e.stopPropagation();
            const que = b.dataset.encuadre;
            if (que === 'centrar') return encuadre.centrar();
            if (que === 'mas' || que === 'menos') return encuadre.mover(0, 0, que === 'mas' ? PASO_ZOOM * 2 : -PASO_ZOOM * 2);
            const [dx, dy] = que.split(',').map(Number);
            encuadre.mover(dx * 3, dy * 3, 0);
        };
    }
}

// Lo que cambia dentro de una carrera: el escudo que falta, la placa, el sello, el reloj y los botones.
// Los colores de un jugador en la cancha: los propios, si tiene (ver deCarrera en js/falta-video.js), o los de la edición.
const estiloCarrera = (g, cur) => (cur.estilo ? estiloDe(deCarrera(g.ed, cur)) : g.estilo);
function pintarRespuesta() {
    const g = juego;
    if (!g || g.i >= g.lista.length) return;
    const cur = g.lista[g.i];
    const k = estiloCarrera(g, cur);
    const r = g.res[cur.id];
    const acerto = g.rev && r === 'si', ve = g.rev && seMuestra({ tipo: r }); // `ve`: se muestra (lo sacó, o se lo dijeron)
    if (g.motor.enLienzo) {
        moverVivo(g, 2);
        pintarReloj();
        return pintarCostados();
    }

    const figura = document.getElementById('figura');
    figura.innerHTML = cur.foto ? `<img src="${cur.foto}" alt="">` : '';
    // Corrida y agrandada como en el video: la misma cuenta (cajaFoto), adentro de su caja.
    const im = figura.querySelector('img');
    const encajar = () => {
        const k = PZ.cajaFoto(im.naturalWidth, im.naturalHeight, cur.mover);
        Object.assign(im.style, { inset: 'auto', left: `${k.x - PZ.TX - figura.offsetLeft}px`, top: `${k.y - PZ.TY}px`, width: `${k.w}px`, height: `${k.h}px` });
    };
    if (im && cur.mover) im.complete && im.naturalWidth ? encajar() : im.addEventListener('load', encajar);
    document.getElementById('falta-hueco')?.classList.toggle('revelado', ve);
    // El fondo del ACERTÓ (el suyo o el de la edición), si hay; con VOLVER, el de antes.
    const fondoAcerto = cur.fondoAcerto || g.fondoAcerto;
    if (fondoAcerto) {
        const tablero = document.getElementById('tablero');
        if (acerto) ponerFondo(tablero, fondoAcerto, cur.fondoAcerto && cur.fondo ? cur.opacidad : g.opacidad, null);
        else ponerFondo(tablero, cur.fondo || g.fondo, cur.fondo ? cur.opacidad : g.opacidad, cur.fondo ? cur.encuadre : g.encuadre);
    }

    const z = g.rev && !ve
        ? { bg: '#0b0b0b', txt: '#ffffff', sombra: k.acento, texto: 'DEJALO EN LOS COMENTARIOS', tam: 24, icono: true, anim: true }
        : { bg: k.placa, txt: k.placaTxt, sombra: k.placaSombra, texto: cur.placa, tam: cur.placa.length > 16 ? 28 : cur.placa.length > 12 ? 31 : 34, icono: false, anim: false };
    document.getElementById('zocalo').innerHTML = `<p class="${z.anim ? 'entra' : ''}" style="background:${z.bg};color:${z.txt};box-shadow:5px 5px 0 ${z.sombra}"><span style="font-size:${z.tam}px">${z.icono ? iconoComentario : ''}${esc(z.texto)}</span></p>`;

    const sello = g.rev ? SELLOS[r] : null;
    document.getElementById('sello').innerHTML = sello ? `<p class="sello" style="background:${sello[1]}">${sello[0]}</p>` : '';
    pintarReloj();
    pintarCostados();
}

function pintarReloj() {
    const g = juego;
    const caja = document.getElementById('reloj');
    if (!g || !caja) return;
    if (!g.seg || g.rev) {
        caja.innerHTML = '';
        return;
    }
    const urgente = g.t <= 5;
    const color = urgente ? '#ff4757' : g.estilo.acento;
    caja.innerHTML = `<div class="reloj" style="background: conic-gradient(${color} ${Math.round((g.t / g.seg) * 360)}deg, #3a3a3a 0)"><span style="color:${urgente ? '#ff8a94' : '#fff'}">${g.t}</span></div>`;
}

// ACERTÓ y NO SUPO a la derecha, uno arriba del otro; al tocar uno, OTRA y VOLVER (y con NO SUPO, MOSTRAR, por si le dicen
// la respuesta: PF, 23/12/2026). A la izquierda, volver a la
// edición, el tanteo y, al final, MARCAR y la pista de efectos (como en la carrera).
function pintarCostados() {
    const g = juego;
    const valores = Object.values(g.res);
    const bien = valores.filter((v) => v === 'si').length;
    const mal = valores.length - bien;
    const fin = g.i >= g.lista.length;
    const sinSaber = !fin && ['no', 'tiempo'].includes(g.res[g.lista[g.i].id]); // todavía se le puede decir
    const ef = g.efectos;
    const r = fin ? g.anota.ronda : null;
    const marcar = r?.estado === 'guardada' ? `<a class="grande marcar" href="#/rondas/${encodeURIComponent(r.id)}">${iconoOnda}MARCAR<small>Y VIDEO</small></a>`
        : r?.estado === 'guardando' ? `<button class="grande marcar" disabled>${iconoOnda}<small>GUARDANDO</small></button>` : '';
    const izq = fin
        ? marcar + (ef?.archivo
            ? `<p class="club-corto">EFECTOS</p>${soloEnviar(ef.archivo) ? '' : `<button class="grande efectos" data-accion="bajar">${iconoBajar}BAJAR</button>`}${puedeCompartir(ef.archivo) ? `<button class="grande efectos" data-accion="compartir">${iconoCompartir}ENVIAR</button>` : ''}`
            : ef?.estado === 'armando'
                ? `<p class="club-corto">EFECTOS</p><button class="grande efectos" disabled>${iconoBajar}…</button>`
                : '<span class="relleno"></span>')
        : '<span class="relleno"></span>';
    const der = fin
        ? `<button class="grande si" data-accion="otro">${iconoOtro}OTRO<br>HINCHA</button>`
        : g.rev
            ? `<button class="grande sigue" data-accion="sigue">${iconoSigue}${g.i === g.lista.length - 1 ? 'FINAL' : 'OTRA'}</button>${sinSaber ? `<button class="grande dicha" data-accion="dicha">${iconoOjo}MOSTRAR</button>` : ''}<button class="grande volver" data-accion="volver">${iconoVolver}VOLVER</button>`
            : `<button class="grande si" data-accion="si">${iconoSi}ACERTÓ</button><button class="grande no" data-accion="no">${iconoNo}NO SUPO</button>`;
    document.getElementById('izq').innerHTML = `
<a class="cuadrado" href="${M.ruta}/${encodeURIComponent(g.ed.id)}" aria-label="Volver a la edición">${flecha}</a>
<p class="tanteo bien">✓ ${bien}</p><p class="tanteo mal">✗ ${mal}</p>${conMicrofono() ? htmlIndicador() : ''}${izq}`;
    document.getElementById('der').innerHTML = `
<p class="cuadrado">${Math.min(g.i + 1, g.lista.length)}/${g.lista.length}</p>
<p class="club-corto" style="color:${g.estilo.acento}">${esc(g.estilo.corto)}</p>${der}`;
    encajarRotulos(document.getElementById('lienzo-h') ?? document);
}

// El resultado: «ACERTÓ 2 DE 3» y una tarjeta por carrera, con sus escudos y el nombre (acá el nombre va siempre:
// la pregunta es el escudo). El que faltaba, si no lo sacó, queda como «?» (para los comentarios).
const corto = (placa) => {
    if (placa.length <= 14) return placa;
    const partes = placa.split(' ');
    return partes.length > 1 ? `${partes[0][0]}. ${partes[partes.length - 1]}` : placa;
};
function pintarFinal() {
    const g = juego;
    const k = g.estilo;
    const bien = Object.values(g.res).filter((v) => v === 'si').length;
    const n = g.lista.length;
    if (g.motor.enLienzo) {
        document.getElementById('tablero').innerHTML = '';
        moverVivo(g, 2.5 + n * 0.08);
        anotarResultado(`Acertó ${bien} de ${n}`);
        if (g.anota.final) guardarLaRonda(g);
        prepararPista(g);
        return pintarCostados();
    }
    const cols = n <= 4 ? n : n <= 8 ? 4 : 5;
    const ancho = Math.floor((640 - (cols - 1) * 12) / cols);
    const mini = ancho >= 140 ? 26 : 22;
    const tarjetas = g.lista.map((j, i) => {
        const si = g.res[j.id] === 'si', ve = seMuestra({ tipo: g.res[j.id] });
        const escudos = j.esc.map((e, x) => (x === j.falta && !ve ? '<b class="mini-signo">?</b>' : `<img src="${e.src}" alt="">`)).join('');
        const placa = si
            ? `<p class="mini-placa" style="background:${k.placa};color:${k.placaTxt};box-shadow:3px 3px 0 ${k.placaSombra}"><span>${esc(corto(j.placa))}</span></p>`
            : `<p class="mini-placa" style="background:#0b0b0b;color:#fff;box-shadow:3px 3px 0 #0b0b0b55"><span>${esc(corto(j.placa))}</span></p>`;
        return `<div class="tarjeta-final" style="width:${ancho}px;animation-delay:${(0.25 + i * 0.08).toFixed(2)}s">
  <span class="tilde-final" style="background:${si ? '#19e065' : '#ff4757'}">${si ? '✓' : '✗'}</span>
  <div class="mini-escudos" style="--mini:${mini}px">${escudos}</div>
  ${placa}
</div>`;
    }).join('');
    ponerFondo(document.getElementById('tablero'), g.fondo || g.lista.at(-1)?.fondo, g.fondo ? g.opacidad : g.lista.at(-1)?.opacidad, g.fondo ? g.encuadre : g.lista.at(-1)?.encuadre);
    document.getElementById('tablero').innerHTML = `
<div class="final-carrera">
  <p class="final-placa" style="box-shadow:6px 6px 0 ${k.acento}"><span>ACERTÓ <b style="color:${k.acento}">${bien} DE ${n}</b></span></p>
  <div class="final-tarjetas" style="max-width:${cols * ancho + (cols - 1) * 12}px">${tarjetas}</div>
</div>`;
    anotarResultado(`Acertó ${bien} de ${n}`);
    if (g.anota.final) guardarLaRonda(g);
    prepararPista(g);
    pintarCostados();
}

function prepararPista(g) {
    const p = pistaActual();
    if (g.efectos || !p) return;
    g.efectos = { estado: 'armando' };
    archivoDePista(p)
        .catch(() => null)
        .then((archivo) => {
            if (juego !== g || g.efectos?.estado !== 'armando') return;
            g.efectos = archivo ? { estado: 'listo', archivo } : { estado: 'no' };
            pintarCostados();
        });
}

// ---------- Cargar video (PF, 18/12/2026: «además de a jugar, cargar video… a medida que voy escuchándolo lo voy
// anotando») ----------
// La pantalla es la de js/cargar-video.js, compartida con los demás juegos; acá va el motor de ¿Qué equipo falta?:
// jugador por jugador, cuándo aparece su carrera (APARECE, opcional) y qué contestó (ACERTÓ, NO SABE o NO ACERTÓ, si le dicen la respuesta).
export async function faltaVideo(app, id) {
    salirDeCargarVideo();
    const ed = edicionDe(id);
    if (!ed) return (location.hash = M.ruta);
    if (!enSuJuego(ed)) return;
    const hash = location.hash;
    const imgs = await imagenesDe(ed.id);
    if (location.hash !== hash) return;
    const lista = listaDeJuego(ed, imgs);
    if (!lista.length) return (location.hash = `${M.ruta}/${encodeURIComponent(id)}`);
    const fondo = imgs.get(claveFondo(ed.id)) ?? null;
    const bandera = banderaDe(ed, imgs);
    const su = M.pareja ? 'La pareja' : M.id === 'pase' ? 'Su pase' : 'Su carrera';
    return abrirCargarVideo(app, {
        juego: M.id,
        rotulo: M.pregunta,
        volver: { texto: ed.nombre, hash: `${M.ruta}/${encodeURIComponent(ed.id)}` },
        lista,
        cara: (j) => j.foto || j.esc.find((e, i) => i !== j.falta)?.src || '',
        caraLista: (j) => j.foto || '',
        queAparece: M.queAparece,
        botones: botonesRespuesta('NO SABE'),
        clase: 'fv-tres',
        textos: {
            bajada: 'Para un video que ya grabaste. Lo mirás con el tablero al lado y marcás, jugador por jugador, cuándo aparece su carrera y si acertó, no sabe o le dicen la respuesta. Después lo ajustás en Rondas y armás el video.',
            nota: 'Van en el orden de la edición.',
            paso1: `Cuando aparece ${M.queAparece}, tocá APARECE (si querés); cuando el hincha contesta, el botón que va`,
            sola: (k) => `${su} aparece sol${M.id === 'pase' ? 'o' : 'a'}, ${k === 0 ? '4 s antes de la respuesta' : '1,5 s después de la respuesta anterior'} (con APARECE ${M.id === 'pase' ? 'lo' : 'la'} corrés)`,
            marcada: (t) => `${su} aparece en ${t}`
        },
        tablero: { ancho: 1920, alto: 1080 },
        ronda: ({ n, pasos, aciertos, final }) => ({
            edicion: ed.id,
            nombreEdicion: ed.nombre,
            fondo,
            fondoAcerto: imgs.get(claveFondoAcerto(ed.id)) ?? null,
            opacidad: opacidadDe(ed),
            encuadre: ed.encuadre ?? null,
            tonos: tonosCompletos(ed),
            marco: ed.marco ?? null,
            bandera,
            seg: 0,
            carreras: lista.slice(0, n),
            pasos,
            final,
            aciertos
        }),
        preparar: M.preparar,
        dibujar: M.dibujar
    });
}
