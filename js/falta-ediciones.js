// Los juegos de ediciones (¿Qué equipo falta?, ¿Quién es?, Adivinar la transferencia, ¿Dónde jugaron juntos?): las ediciones guardadas
// y lo que cambia de un juego a otro (el motor de cada uno).
// Es una parte de js/falta.js, que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la base (js/falta-base.js) y de las
// partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { BANDERAS_H } from './banderas.js';
import { fotosQueEmpiezan, guardarFoto } from './rondas.js';
import { prepararQuien, dibujarQuien } from './quien-video.js';
import { prepararPase, dibujarPase, textoMonto, cajaDeFotoPase, marcarFotoPase } from './pase-video.js';
import { prepararJuntos, dibujarJuntosCancha } from './juntos-video.js';
import { conMover, opacidadDe } from './falta-video.js';
import { leer, CLAVE, guardar, MOTOR_FALTA, M, suyosDe, ponerMotor, tonosCompletos, pantalla } from './falta-base.js';

// ---------- Las ediciones ----------
export const ediciones = () => leer(CLAVE, []).filter((e) => e && typeof e.id === 'string');
export const edicionDe = (id) => ediciones().find((e) => e.id === id) ?? null;
export function guardarEdicion(ed) {
    const todas = ediciones();
    const i = todas.findIndex((e) => e.id === ed.id);
    i >= 0 ? (todas[i] = ed) : todas.push(ed);
    guardar(CLAVE, todas);
}
export const nuevoId = (letra) => letra + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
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
const MOTOR_QUIEN = {
    id: 'quien',
    ruta: '#/quien',
    portada: 'quien',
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
    portada: 'pase',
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
    portada: 'juntos',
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
export const MOTORES = { falta: MOTOR_FALTA, quien: MOTOR_QUIEN, pase: MOTOR_PASE, juntos: MOTOR_JUNTOS };
// Los nombres de una pareja («Enzo Fernández y Julián Álvarez»); en los otros, el del jugador.
export const nombreDe = (j) => (M.pareja ? [j.nombre?.trim(), nombre2De(j)].filter(Boolean).join(' y ') : j.nombre?.trim() ?? '');
export const motorDe = (ed) => MOTORES[ed?.juego] ?? MOTOR_FALTA;
// Las del juego que está abierto.
export const delJuego = (ed) => motorDe(ed) === M;
export const listo = (j) => M.listo(j);

// Los escudos de las carpetas que usa una edición se piden al abrirla, así quedan guardados para jugar sin señal en
// la cancha (los guarda sw.js, y pasan de una versión a la siguiente: PF, 17/12/2026).
export function guardarEscudosSinSenal(ed) {
    if (!navigator.onLine) return;
    const srcs = new Set((ed.jugadores ?? []).flatMap((j) => (j.esc ?? []).map((e) => e.src)).filter((s) => s?.startsWith('escudos-pf/')));
    for (const s of srcs) fetch(s).catch(() => {});
}

// Las imágenes de una edición: el fondo, las fotos y los escudos subidos (claves «falta:<edición>:…»).
export const claveFondo = (ed) => `falta:${ed}:fondo`;
export const claveBandera = (ed) => `falta:${ed}:bandera`; // la imagen del marco con forma «Bandera», si se subió una
// La bandera del marco: la del país elegido (ed.marco.pais, de banderas-h/, las horizontales de PF, que andan sin
// señal) o, si no se eligió país, la que se subió.
export function banderaDe(ed, imgs) {
    const pais = ed?.marco?.pais;
    if (pais && BANDERAS_H.includes(pais)) return encodeURI(`banderas-h/${pais}.webp`);
    return imgs.get(claveBandera(ed.id)) ?? null;
}
export const claveFoto = (ed, j) => `falta:${ed}:foto:${j}`;
export const claveFoto2 = (ed, j) => `falta:${ed}:foto2:${j}`; // la del segundo jugador, en ¿Dónde jugaron juntos?
// El fondo del ACERTÓ (de la edición y propio de un jugador) y la bandera del marco propio de un jugador (PF, 19/12/2026).
export const claveFondoAcerto = (ed) => `falta:${ed}:fondo-acerto`;
export const claveFondoAcertoJugador = (ed, j) => `falta:${ed}:fondo-acerto-jugador:${j}`;
export const claveBanderaJugador = (ed, j) => `falta:${ed}:bandera-jugador:${j}`;
// El marco y los colores propios de un jugador, como van a la ronda (ver deCarrera en js/falta-video.js): copiados
// enteros de otra edición (j.estilo: { tonos, marco, desde, nombre }) o elegidos a mano (j.estilo: { tonos, marco, mano },
// ver suyosDe).
function estiloDeJugador(ed, j, imgs) {
    const e = j?.estilo;
    if (!e) return null;
    const bandera = banderaDeJugador(ed, j, imgs);
    if (!Array.isArray(e.mano)) return { tonos: e.tonos ?? null, marco: e.marco ?? null, bandera };
    const v = pantalla.edicionDeJugador(ed, j);
    return { tonos: v.tonos, marco: v.marco ?? null, bandera };
}
// La bandera del marco de un jugador: si el marco es suyo, la del país que eligió, la que subió o la que se copió; si no,
// la de la edición.
export function banderaDeJugador(ed, j, imgs) {
    if (!suyosDe(j).includes('marco')) return banderaDe(ed, imgs);
    const pais = j.estilo.marco?.pais;
    if (pais && BANDERAS_H.includes(pais)) return encodeURI(`banderas-h/${pais}.webp`);
    return imgs.get(claveBanderaJugador(ed.id, j.id)) ?? (Array.isArray(j.estilo.mano) ? imgs.get(claveBandera(ed.id)) : null) ?? null;
}
// Si hay una bandera subida para su marco: la suya o, si no se copió de otra edición, la de la edición.
export const conBanderaSubida = (ed, j, imgs) => imgs.has(claveBanderaJugador(ed.id, j.id)) || ((!j.estilo || Array.isArray(j.estilo.mano)) && imgs.has(claveBandera(ed.id)));
// Lo de cada jugador que va a la ronda además de lo de siempre: su estilo y su fondo del ACERTÓ, si tiene.
export const extrasDe = (ed, j, imgs) => {
    const x = {};
    const estilo = estiloDeJugador(ed, j, imgs);
    if (estilo) x.estilo = estilo;
    const fa = imgs.get(claveFondoAcertoJugador(ed.id, j.id));
    if (fa) x.fondoAcerto = fa;
    return x;
};
export const claveFondoJugador = (ed, j) => `falta:${ed}:fondo-jugador:${j}`;
export const claveEscudo = (ed, n) => `falta:${ed}:escudo:${n}`;
export async function imagenesDe(ed) {
    const lista = await fotosQueEmpiezan(`falta:${ed}:`);
    return new Map(lista.map((f) => [f.clave, f.foto]));
}
// El src de un escudo: los de las carpetas, su archivo; los subidos, «idb:<clave>», que se busca en las imágenes.
export const srcDe = (src, imgs) => (src?.startsWith('idb:') ? imgs.get(src.slice(4)) ?? '' : src ?? '');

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
    ponerMotor(motorDe(ed));
    const imgs = await imagenesDe(ed.id);
    const ahora = new Map(pantalla.listaDeJuego(ed, imgs).map((j) => [j.id, j]));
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

export function achicar(archivo, { lado, recortar = false, jpeg = false }) {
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
export function escuchar(app) {
    escuchando = app;
}
export function dejarDeEscuchar() {
    if (!escuchando) return;
    escuchando.onchange = escuchando.oninput = escuchando.onfocusin = escuchando.onpointerdown = null;
    escuchando = null;
}
