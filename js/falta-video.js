// El tablero de «¿Qué equipo falta en la carrera de…?» dibujado para el video limpio (1920 × 1080), a partir de una ronda
// guardada. Es el de «¿De quién es esta carrera?» (js/carrera-video.js), con su motor propio (PF, 16/12/2026): el fondo
// es el de la edición (la imagen que PF arma en Canva), los colores del marco y de la placa son los de la edición, la
// foto y el nombre se ven desde el principio y uno de los escudos arranca como «?»: con ACERTÓ aparece; si no sabe,
// queda el «?» (que lo dejen en los comentarios).
//
// La ronda trae: edicion, nombreEdicion, fondo (la imagen de la edición), tonos: { marco, placa, sombra, marco2?,
// marco3? }, marco? (la forma del marco: { forma, tres, cantidad }, ver marcoDe), bandera? (la imagen del marco con
// forma «bandera»), seg,
// carreras: [{ id, nombre, placa, esc: [{ club, anios, src }], foto, falta (el índice del escudo que falta),
// fondo? (el propio del jugador, que va en lugar del de la edición: PF, 16/12/2026), opacidad?, mover? (cuánto se
// corre la foto: { x, y } y, si se agrandó o se achicó, z: ver cajaFoto) }],
// opacidad (de la edición y de cada jugador, de 10 a 100; si no está, 20): el fondo va aclarado como en los de Canva de
// PF, un blanco atrás (solo adentro del marco) y la foto encima a ese porcentaje; en 100, la imagen tal cual (un fondo
// que ya viene aclarado). PF lo ajusta en cada fondo (16/12/2026). Las rondas con aclarar: false son 100.
// pasos: [segundo en que aparece cada carrera], final (segundo del resultado) y las marcas:
// aciertos: [{ k, tipo: 'si' | 'no' | 'dicha' | 'tiempo', momento }] (ver js/respuestas.js).

import { cargarImagen } from './limpio.js';
import { ritmoDe, cambioA, avanza, filaDeEscudos } from './ritmo.js';
import { seMuestra, SELLOS } from './respuestas.js';

const W = 694, H = 390;
const EX = 1920 / W, EY = 1080 / H;
const TX = 10, TY = 10, TW = 674, TH = 370; // el tablero, adentro del marco

// ---------- Las curvas de las animaciones (como ease-out de CSS) ----------
function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const fx = (t) => ((ax * t + bx) * t + cx) * t;
    const fy = (t) => ((ay * t + by) * t + cy) * t;
    return (x) => {
        if (x <= 0) return 0;
        if (x >= 1) return 1;
        let t = x;
        for (let i = 0; i < 8; i++) {
            const d = (3 * ax * t + 2 * bx) * t + cx;
            if (Math.abs(d) < 1e-6) break;
            t -= (fx(t) - x) / d;
        }
        return fy(Math.min(1, Math.max(0, t)));
    };
}
const easeOut = bezier(0, 0, 0.58, 1);
// El escudo que faltaba entra con un rebotito (se pasa un poco y vuelve).
const rebote = (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const k = 1.70158 * 1.4;
    x -= 1;
    return x * x * ((k + 1) * x + k) + 1;
};

// ---------- Los colores de la edición ----------
// El marco, la placa del nombre y su sombra (que también es el acento: el reloj y la placa de «DEJALO EN LOS
// COMENTARIOS»). La letra de la placa, la elegida (tonos.placaLetra: PF, 22/12/2026) o, si no, oscura o blanca según el
// color de la placa.
export const TONOS = { marco: '#75AADB', placa: '#75AADB', sombra: '#FFFFFF' };
const HEX = /^#[0-9a-f]{6}$/i;
export const tonosDe = (r) => Object.fromEntries(Object.entries(TONOS).map(([k, v]) => [k, HEX.test(r?.tonos?.[k] ?? '') ? r.tonos[k].toUpperCase() : v]));
export function letraSobre(hex) {
    const n = parseInt(hex.slice(1), 16), [R, G, B] = [n >> 16, (n >> 8) & 255, n & 255];
    return 0.299 * R + 0.587 * G + 0.114 * B > 150 ? '#0A0F0C' : '#FFFFFF';
}
const luz = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
};
// ---------- La forma del marco (PF, 17/12/2026) ----------
// Liso (un color), Franjas (horizontales, como una bandera), Bastones (verticales, como una camiseta), Banda (en
// diagonal, en dos esquinas) o Bandera (una imagen que sube PF, horizontal, que llena todo el marco: r.bandera; sin
// imagen, liso). Los colores: el 1 es tonos.marco; el 2 y el 3, tonos.marco2 y tonos.marco3 (si no están, los de la
// placa y la sombra). `marco.tres`: si las franjas, los bastones o la banda usan el tercer color; `marco.cantidad`:
// cuántos bastones; `marco.franjas`: cuántas franjas (los colores se repiten en orden; si no está, una por color). Sin
// `marco`, liso, como siempre. «Franja» (un filete de otro color pegado a la gráfica) ya no se ofrece (PF, 17/12/2026:
// «me parece malísima»), pero lo guardado con ella se sigue dibujando igual.
export const FORMAS_MARCO = [['liso', 'Liso'], ['franjas', 'Franjas'], ['bastones', 'Bastones'], ['banda', 'Banda'], ['bandera', 'Bandera']];
export const FORMAS_VIEJAS = [['franja', 'Franja']];
export const BASTONES_MIN = 6, BASTONES_MAX = 40, FRANJAS_MAX = 20;
export function marcoDe(r) {
    const t = tonosDe(r);
    const m = r?.marco ?? {};
    const forma = [...FORMAS_MARCO, ...FORMAS_VIEJAS].some(([k]) => k === m.forma) ? m.forma : 'liso';
    const c2 = HEX.test(r?.tonos?.marco2 ?? '') ? r.tonos.marco2.toUpperCase() : t.placa;
    const c3 = HEX.test(r?.tonos?.marco3 ?? '') ? r.tonos.marco3.toUpperCase() : t.sombra;
    const n = Math.round(Number(m.cantidad));
    const cantidad = Number.isFinite(n) ? Math.max(BASTONES_MIN, Math.min(BASTONES_MAX, n)) : 20;
    const tres = Boolean(m.tres) && ['franjas', 'bastones', 'banda'].includes(forma);
    const colores = tres ? [t.marco, c2, c3] : forma === 'liso' || forma === 'bandera' ? [t.marco] : [t.marco, c2];
    const f = Math.round(Number(m.franjas));
    const franjas = Number.isFinite(f) ? Math.max(2, Math.min(FRANJAS_MAX, f)) : colores.length;
    return { forma, colores, cantidad, franjas, tres };
}
// Pinta el marco en todo el lienzo (en unidades de 694 × 390): la gráfica va encima y lo tapa en el medio.
// `bandera`: la imagen ya cargada, para la forma «bandera» (se estira a todo el lienzo: así se ven todas sus franjas).
export function pintarMarco(c, m, w = W, h = H, bandera = null) {
    const [c1, c2, c3] = m.colores;
    c.save();
    if (m.forma === 'franja') {
        c.fillStyle = c1;
        c.fillRect(0, 0, w, h);
        const g = 4; // de los 10 del marco, el filete de adentro
        c.fillStyle = c2;
        c.fillRect(TX - g, TY - g, w - 2 * TX + 2 * g, h - 2 * TY + 2 * g);
    } else if (m.forma === 'franjas') {
        for (let i = 0; i < m.franjas; i++) {
            c.fillStyle = m.colores[i % m.colores.length];
            c.fillRect(0, (h * i) / m.franjas, w, h / m.franjas + 0.5);
        }
    } else if (m.forma === 'bastones') {
        const ancho = w / m.cantidad;
        for (let i = 0; i < m.cantidad; i++) {
            c.fillStyle = m.colores[i % m.colores.length];
            c.fillRect(i * ancho, 0, ancho + 0.5, h);
        }
    } else if (m.forma === 'banda') {
        // A 45°, en la esquina de arriba a la derecha y en la de abajo a la izquierda, centrada en cada una: así ocupa lo
        // mismo de cada lado de la esquina (antes iba por la diagonal del lienzo, que no es de 45°, y quedaba torcida).
        c.fillStyle = c1;
        c.fillRect(0, 0, w, h);
        const k = h / H, ancho = 44 * k, borde = 9 * k, largo = 160 * k;
        for (const [x, y, giro] of [[w, 0, (3 * Math.PI) / 4], [0, h, -Math.PI / 4]]) {
            c.save();
            c.translate(x, y);
            c.rotate(giro);
            if (c3) {
                c.fillStyle = c3;
                c.fillRect(-largo, -ancho - borde, 2 * largo, 2 * (ancho + borde));
            }
            c.fillStyle = c2;
            c.fillRect(-largo, -ancho, 2 * largo, 2 * ancho);
            c.restore();
        }
    } else if (m.forma === 'bandera' && bandera) {
        c.drawImage(bandera, 0, 0, w, h);
    } else {
        c.fillStyle = c1;
        c.fillRect(0, 0, w, h);
    }
    c.restore();
}

// El acento va sobre negro (el «X DE N» del final, el nombre de la edición al costado): el más claro de la placa y la
// sombra, para que se lea (con Colombia, el amarillo y no el azul).
export function estiloDe(r) {
    const t = tonosDe(r);
    const letra = HEX.test(r?.tonos?.placaLetra ?? '') ? r.tonos.placaLetra.toUpperCase() : letraSobre(t.placa);
    return { acento: luz(t.sombra) >= luz(t.placa) ? t.sombra : t.placa, placa: t.placa, placaTxt: letra, placaSombra: t.sombra, marco: t.marco };
}
const avance = (t, desde, dura) => easeOut((t - desde) / dura);

// El fondo adentro del marco (en unidades del tablero): un blanco y la foto encima a su opacidad (en 100, tal cual),
// con su encuadre. Sin foto, el gris de siempre. Lo usan el video y las vistas chicas de la edición.
export function pintarFondo(c, im, opacidad, encuadre) {
    c.fillStyle = im && opacidad < OPACIDAD_MAX ? '#ffffff' : '#d9d9d9';
    c.fillRect(TX, TY, TW, TH);
    if (!im) return;
    c.save();
    c.beginPath();
    c.rect(TX, TY, TW, TH);
    c.clip();
    c.globalAlpha = opacidad / 100;
    const k = cajaFondo(im.naturalWidth, im.naturalHeight, encuadre);
    c.drawImage(im, k.x, k.y, k.w, k.h);
    c.restore();
}

// ---------- Cargar todo una vez ----------
const imagenes = new Map(); // src → { im }
// Cada tablero de fondo ya armado (el marco con su color y el fondo con su opacidad), guardado por su clave: así dos
// preparaciones a la vez (la vista previa mientras se mueve la opacidad) no se pisan. Se guardan los últimos 16.
const bases = new Map();
const claveBase = (r, f) => `${JSON.stringify(marcoDe(r))}|${(r.bandera ?? '').length}|${(r.bandera ?? '').slice(-40)}|${f.length}|${f.slice(0, f.indexOf('|', f.indexOf('|') + 1))}|${f.slice(-60)}`;
// El fondo de cada carrera: el propio del jugador o, si no tiene, el de la edición. En el resultado, el de la edición
// (o, si la edición no tiene, el del último jugador). Cada uno con si va aclarado: «1:imagen» o «0:imagen».
export const OPACIDAD = 20; // la foto, al 20 % sobre el blanco, como en las gráficas de Canva de PF
export const OPACIDAD_MIN = 10, OPACIDAD_MAX = 100;
export function opacidadDe(x) {
    const n = Number(x?.opacidad);
    if (Number.isFinite(n)) return Math.max(OPACIDAD_MIN, Math.min(OPACIDAD_MAX, Math.round(n)));
    return x?.aclarar === false ? OPACIDAD_MAX : OPACIDAD;
}
// ---------- El encuadre del fondo (PF, 17/12/2026: «que uno pueda mover la imagen para cualquier lado, como también
// agrandarla») ----------
// `encuadre`: { zoom, x, y }. zoom, de 1 (como entra siempre: cubre todo el cuadro) a ZOOM_MAX; x e y, cuánto se corre
// la imagen (en unidades del tablero de 694 × 390). Límite: la imagen siempre cubre todo el cuadro (nunca queda un hueco
// en un borde): por eso no se achica de 1 y se corre hasta que un borde suyo llega al del cuadro. Sin encuadre, al
// medio y del tamaño de siempre. Va en la edición (`encuadre`) y en cada jugador con fondo propio (`encuadre`).
export const ZOOM_MAX = 3;
export function cajaFondo(ancho, alto, encuadre) {
    const n = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
    const zoom = Math.round(Math.max(1, Math.min(ZOOM_MAX, n(encuadre?.zoom, 1))) * 100) / 100;
    const s = Math.max(TW / ancho, TH / alto) * zoom;
    const w = ancho * s, h = alto * s;
    const mx = Math.floor((w - TW) / 2), my = Math.floor((h - TH) / 2);
    const x = Math.max(-mx, Math.min(mx, Math.round(n(encuadre?.x, 0))));
    const y = Math.max(-my, Math.min(my, Math.round(n(encuadre?.y, 0))));
    return { x: TX + (TW - w) / 2 + x, y: TY + (TH - h) / 2 + y, w, h, encuadre: { zoom, x, y } };
}
const textoEncuadre = (e) => (e && (e.zoom > 1 || e.x || e.y) ? `${Number(e.zoom) || 1},${Number(e.x) || 0},${Number(e.y) || 0}` : '');
const encuadreDeTexto = (t) => {
    const [zoom, x, y] = String(t || '').split(',').map(Number);
    return t ? { zoom, x, y } : null;
};
// El fondo de una carrera o del final, como texto: «opacidad|encuadre|imagen» (así sirve de clave para no armarlo dos
// veces).
const fondoDe = (r, cc) => (cc?.fondo ? `${opacidadDe(cc)}|${textoEncuadre(cc.encuadre)}|${cc.fondo}` : `${opacidadDe(r)}|${textoEncuadre(r.encuadre)}|${r.fondo || ''}`);
const fondoFinal = (r) => (r.fondo ? fondoDe(r, null) : fondoDe(r, r.carreras.at(-1)));
// El fondo del ACERTÓ (PF, 19/12/2026: «el estadio antes y, al acertar, otra imagen»): el propio del jugador
// (cc.fondoAcerto) o el de la edición (r.fondoAcerto), al mismo porcentaje que el fondo de antes. Sin ninguno, null.
const fondoAcertoDe = (r, cc) => (cc?.fondoAcerto ? `${opacidadDe(cc.fondo ? cc : r)}||${cc.fondoAcerto}` : r.fondoAcerto ? `${opacidadDe(r)}||${r.fondoAcerto}` : null);
// El marco y los colores propios de un jugador (cc.estilo: { tonos, marco, bandera }, copiados de otra edición, PF,
// 19/12/2026: «5 colombianos con el marco de Colombia y un boliviano con el de Bolivia», o elegidos a mano, PF,
// 22/12/2026). Sin estilo, los de la edición.
export const deCarrera = (r, cc) => (cc?.estilo ? { ...r, tonos: cc.estilo.tonos ?? null, marco: cc.estilo.marco ?? null, bandera: cc.estilo.bandera ?? null } : r);

async function imagen(src) {
    if (!src) return null;
    if (!imagenes.has(src)) {
        const im = await cargarImagen(src).catch(() => null);
        imagenes.set(src, im ? { im } : null);
    }
    return imagenes.get(src);
}

export async function prepararFalta(r) {
    try {
        await Promise.all([document.fonts?.load('40px Anton'), document.fonts?.load('800 17px "Plus Jakarta Sans"')]);
    } catch {
        /* sigue con las del sistema */
    }
    const srcs = new Set();
    r.carreras.forEach((cc) => cc.esc.forEach((e) => srcs.add(e.src)));
    await Promise.all([...srcs].map((s) => imagen(s)));
    await Promise.all(r.carreras.map((cc) => imagen(cc.foto)));
    // Cada marco (el de la edición, o el propio del jugador) con cada fondo que va con él (el de antes, el del ACERTÓ y
    // el del resultado).
    const pares = [];
    for (const cc of r.carreras) {
        const rc = deCarrera(r, cc);
        pares.push([rc, fondoDe(r, cc)]);
        const fa = fondoAcertoDe(r, cc);
        if (fa) pares.push([rc, fa]);
    }
    pares.push([r, fondoFinal(r)]);
    // Lo que no cambia: el marco con el color de la edición y cada fondo (sin el velo blanco del estadio de la carrera).
    for (const [rc, f] of pares) {
        const clave = claveBase(rc, f);
        if (bases.has(clave)) continue;
        const bandera = marcoDe(rc).forma === 'bandera' ? (await imagen(rc.bandera))?.im ?? null : null;
        const base = document.createElement('canvas');
        base.width = 1920;
        base.height = 1080;
        const c = base.getContext('2d');
        c.setTransform(EX, 0, 0, EY, 0, 0);
        pintarMarco(c, marcoDe(rc), W, H, bandera);
        const c1 = f.indexOf('|'), c2 = f.indexOf('|', c1 + 1);
        const opacidad = Number(f.slice(0, c1));
        const est = (await imagen(f.slice(c2 + 1)))?.im;
        pintarFondo(c, est, opacidad, encuadreDeTexto(f.slice(c1 + 1, c2)));
        bases.set(clave, base);
        while (bases.size > 16) bases.delete(bases.keys().next().value);
    }
}

// ---------- Piezas ----------
function conEspacio(c, espacio) {
    if ('letterSpacing' in c) c.letterSpacing = `${espacio}px`;
}
function anchoTexto(c, t, espacio) {
    conEspacio(c, espacio);
    const w = c.measureText(t).width;
    conEspacio(c, 0);
    return w;
}
// Un rectángulo inclinado 10° (skewX(-10deg)) centrado en cx, cy.
function inclinado(c, cx, cy, w, h, color) {
    const d = Math.tan((10 * Math.PI) / 180) * (h / 2);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(cx - w / 2 + d, cy - h / 2);
    c.lineTo(cx + w / 2 + d, cy - h / 2);
    c.lineTo(cx + w / 2 - d, cy + h / 2);
    c.lineTo(cx - w / 2 - d, cy + h / 2);
    c.closePath();
    c.fill();
}
// Texto centrado en cx con sus mayúsculas centradas en cy.
function textoCentrado(c, t, cx, cy, fuente, color, espacio = 0) {
    c.font = fuente;
    c.fillStyle = color;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    conEspacio(c, espacio);
    c.fillText(t, cx + espacio / 2, cy + c.measureText('H').actualBoundingBoxAscent / 2);
    conEspacio(c, 0);
}

const comentario = new Path2D('M21 12a8 8 0 01-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1121 12z');
// Al contestar (anim), la placa nueva ya está entera en el cuadro de la respuesta y se acomoda con un golpecito: antes
// arrancaba transparente cuando la de antes ya no estaba, así que en ese cuadro no había ninguna (PF, 22/12/2026:
// «estoy parado sobre donde acertó… se le va el container de repente»).
const GOLPE = 0.08, DURA_GOLPE = 0.25;
function placa(c, t, { bg, txt, sombra, texto, tam, icono, anim, desde }) {
    const golpe = anim ? 1 - easeOut((t - desde) / DURA_GOLPE) : 0;
    const fuente = `${tam}px Anton, Impact, sans-serif`;
    c.font = fuente;
    const wTexto = anchoTexto(c, texto, 1) + (icono ? 34 : 0);
    const w = Math.max(340, wTexto + 40), h = 44;
    const cx = TX + TW / 2, cy = TY + 168 + h / 2;
    c.save();
    c.translate(cx, cy);
    const s = 1 + GOLPE * golpe;
    c.scale(s, s);
    inclinado(c, 5, 5, w, h, sombra);
    inclinado(c, 0, 0, w, h, bg);
    const x0 = -wTexto / 2;
    if (icono) {
        c.save();
        c.translate(x0, -12);
        c.strokeStyle = txt;
        c.lineWidth = 2.4;
        c.lineCap = 'round';
        c.lineJoin = 'round';
        c.stroke(comentario);
        c.lineWidth = 3.2;
        for (const x of [8.5, 12, 15.5]) {
            c.beginPath();
            c.moveTo(x, 12);
            c.lineTo(x + 0.01, 12);
            c.stroke();
        }
        c.restore();
    }
    textoCentrado(c, texto, icono ? x0 + 34 + (wTexto - 34) / 2 : 0, 0, fuente, txt, 1);
    c.restore();
}

// El que falta: «?» (en la letra de los años, PF 16/12/2026) hasta que acierta; ahí se va y entra el escudo.
function signo(c, cx, cy, q) {
    if (q >= 1) return;
    c.save();
    c.globalAlpha *= 1 - q;
    c.translate(cx, cy);
    c.scale(1 - q * 0.8, 1 - q * 0.8);
    c.font = '800 96px "Plus Jakarta Sans", system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    const m = c.measureText('?');
    const y = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    c.lineJoin = 'round';
    c.lineWidth = 6;
    c.strokeStyle = '#fff';
    c.strokeText('?', 0, y);
    c.fillStyle = '#0b0b0b';
    c.fillText('?', 0, y);
    c.restore();
}
// La fila de escudos, flechas y años: con el mismo espacio arriba (hasta la placa del nombre, con su sombra) que abajo
// (hasta el borde del tablero): la fila mide 121 (escudo 98, aire 4, años 17 y su contorno); la placa termina en
// TY + 217 y el tablero en TY + 370, así que arranca en TY + 233 (antes, TY + 228: quedaba 11 arriba y 21 abajo).
const FILA_Y = 233, FLECHA = 16;
// `entrada`: { comienzos: [cuándo entra cada uno], dura } (ver js/ritmo.js); sin ella, los tiempos de antes.
function escudos(c, t, cc, desde, resp, entrada = null) {
    const n = cc.esc.length;
    const anchoFila = n * 104 + (n - 1) * 30;
    let x = TX + TW / 2 - anchoFila / 2;
    const y = TY + FILA_Y;
    // El ancho de cada año (con el contorno de 4) y la altura de los números, para centrar las flechas entre ellos.
    c.font = '800 17px "Plus Jakarta Sans", system-ui, sans-serif';
    const anchos = cc.esc.map((e) => anchoTexto(c, e.anios, -0.2) + 4);
    const sube = c.measureText('2001').actualBoundingBoxAscent || 12.4;
    cc.esc.forEach((e, j) => {
        const pw = 104 + (j < n - 1 ? 30 : 0);
        const p = entrada ? avanza(t, entrada.comienzos[j], entrada.dura) : avance(t, desde + 0.1 + j * 0.12, 0.35);
        if (p > 0) {
            c.save();
            c.globalAlpha *= entrada ? Math.min(1, 1.5 * p) : p;
            const cx = x + pw / 2, cy = y + 62;
            c.translate(cx, cy + 14 * (1 - p));
            const s = 0.7 + 0.3 * p;
            c.scale(s, s);
            c.translate(-cx, -cy);
            const im = imagenes.get(e.src)?.im;
            const falta = j === cc.falta;
            const acerto = falta && seMuestra(resp) && t >= resp.momento; // o se la dijeron: el escudo entra igual
            if (falta) signo(c, x + 52, y + 49, acerto ? Math.min(1, (t - resp.momento) / 0.18) : 0);
            const sale = falta ? (acerto ? rebote((t - resp.momento - 0.12) / 0.45) : 0) : 1;
            if (im && sale > 0) {
                const r = Math.min(98 / im.naturalWidth, 98 / im.naturalHeight) * sale;
                const dw = im.naturalWidth * r, dh = im.naturalHeight * r;
                const ex = x + 3 + (98 - dw) / 2, ey = y + (98 - dh) / 2;
                // Al entrar, un brillo blanco que se apaga en menos de un segundo. Va debajo y aparte: el escudo entra
                // ya con su sombra de siempre, y el brillo se apaga sin que la sombra aparezca de golpe (PF, 18/12/2026).
                const brillo = acerto ? Math.max(0, 1 - (t - resp.momento - 0.12) / 0.9) : 0;
                if (brillo > 0) {
                    c.save();
                    c.shadowColor = `rgba(255,255,255,${0.95 * brillo})`;
                    c.shadowBlur = 22 * brillo * EY;
                    c.drawImage(im, ex, ey, dw, dh);
                    c.restore();
                }
                c.save();
                c.shadowColor = 'rgba(0,0,0,0.35)';
                c.shadowOffsetY = 3 * EY;
                c.shadowBlur = 4 * EY;
                c.drawImage(im, ex, ey, dw, dh);
                c.restore();
            }
            // Los años, con contorno negro redondeado.
            c.font = '800 17px "Plus Jakarta Sans", system-ui, sans-serif';
            c.textAlign = 'center';
            c.textBaseline = 'alphabetic';
            conEspacio(c, -0.2);
            c.lineJoin = 'round';
            c.lineCap = 'round';
            c.lineWidth = 4;
            c.strokeStyle = '#000';
            c.strokeText(e.anios, x + 52, y + 98 + 4 + 17);
            c.fillStyle = '#fff';
            c.fillText(e.anios, x + 52, y + 98 + 4 + 17);
            conEspacio(c, 0);
            if (j < n - 1) {
                // La flecha, en el medio exacto entre el final de este año y el comienzo del siguiente (con el ancho
                // real de cada texto, contorno incluido) y a la altura del centro de los números (PF, 18/12/2026).
                const der = x + 52 + anchos[j] / 2, izq = x + pw + 52 - anchos[j + 1] / 2;
                const mx = (der + izq) / 2, my = y + 98 + 4 + 17 - sube / 2;
                // Si los años son tan largos que no entra con aire (en falta los escribe PF), la flecha se achica.
                const largo = Math.max(8, Math.min(FLECHA, izq - der - 12));
                c.save();
                c.strokeStyle = '#0b0b0b';
                c.lineWidth = 3.2;
                c.lineCap = 'round';
                c.lineJoin = 'round';
                c.beginPath();
                c.moveTo(mx - largo / 2, my);
                c.lineTo(mx + largo / 2, my);
                c.moveTo(mx + largo / 2 - 5.5, my - 5);
                c.lineTo(mx + largo / 2, my);
                c.lineTo(mx + largo / 2 - 5.5, my + 5);
                c.stroke();
                c.restore();
            }
            c.restore();
        }
        x += pw;
    });
}

// ---------- La foto del jugador, corrida y agrandada (PF, 17/12/2026 y 21/12/2026) ----------
// Va en una caja de 300 × 190 arriba del nombre, apoyada abajo y al medio. `mover` ({ x, y }, en unidades del tablero
// de 694 × 390) la corre desde ahí, y `mover.z` la agranda o la achica (PF: «que uno también pueda agrandar la imagen
// cuando la coloca, tipo de la escala»), de FOTO_TAM.min a FOTO_TAM.max, sin pasar el ancho ni el alto del cuadro.
// Achicada, sigue apoyada abajo y al medio; agrandada, la cabeza queda donde estaba y crece para abajo, detrás de la
// placa del nombre (así no se corta arriba). Límites: abajo, el pie no pasa el borde de abajo del recuadro rojo del
// nombre (la placa: centro en TY + 190, alto 44), más lo que creció; a los costados, no sale del cuadro; arriba,
// quedan al menos 40 a la vista. Sin `mover`, donde estuvo siempre y de su tamaño.
const CAJA_FOTO = { x: TX + 185, y: TY, w: 300, h: 190 };
const PIE_MAX = TY + 190 + 44 / 2;
const A_LA_VISTA = 40;
export const FOTO_TAM = { min: 0.6, max: 2, paso: 0.1 };
export function cajaFoto(ancho, alto, mover) {
    const r = Math.min(CAJA_FOTO.w / ancho, CAJA_FOTO.h / alto);
    const zMax = Math.max(1, Math.min(FOTO_TAM.max, TW / (ancho * r), TH / (alto * r)));
    const z0 = Number(mover?.z);
    const z = Number.isFinite(z0) && z0 > 0 ? Math.round(Math.max(FOTO_TAM.min, Math.min(zMax, z0)) * 100) / 100 : 1;
    const w = ancho * r * z, h = alto * r * z, h1 = alto * r, crece = Math.max(0, h - h1);
    const x0 = CAJA_FOTO.x + (CAJA_FOTO.w - w) / 2, y0 = CAJA_FOTO.y + CAJA_FOTO.h - h + crece;
    const entre = (v, a, b) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), v));
    const n = (v) => (Number.isFinite(Number(v)) ? Math.round(Number(v)) : 0);
    const x = entre(n(mover?.x), Math.ceil(TX - x0), Math.floor(TX + TW - x0 - w));
    const y = entre(n(mover?.y), Math.ceil(TY + A_LA_VISTA - (y0 + h)), Math.floor(PIE_MAX + crece - (y0 + h)));
    return { x: x0 + x, y: y0 + y, w, h, mover: { x, y, ...(z !== 1 ? { z } : {}) } };
}
// Si un `mover` cambia algo (si no, no se guarda).
export const conMover = (m) => Boolean(m && (m.x || m.y || (Number.isFinite(m.z) && m.z !== 1)));
// La caja de la foto de un jugador ya cargada (para marcarla en la vista previa), o null si no tiene foto.
export function cajaDeFoto(cc) {
    const im = imagenes.get(cc?.foto)?.im;
    return im ? cajaFoto(im.naturalWidth, im.naturalHeight, cc.mover) : null;
}
// El corrimiento dentro de los límites, con la foto ya cargada (si no está cargada, como vino).
export function moverDentro(cc, mover) {
    const im = imagenes.get(cc?.foto)?.im;
    return im ? cajaFoto(im.naturalWidth, im.naturalHeight, mover).mover : mover;
}

// La foto del jugador, a color desde el principio (acá no es la pregunta).
function figura(c, cc) {
    const e = imagenes.get(cc.foto);
    if (!e) return;
    const { im } = e;
    const k = cajaFoto(im.naturalWidth, im.naturalHeight, cc.mover);
    c.drawImage(im, k.x, k.y, k.w, k.h);
}
// El borde de la foto marcada, en la vista previa (no va en el video).
export function marcarFoto(c, cc) {
    const k = cajaDeFoto(cc);
    if (!k) return;
    c.save();
    c.setTransform(c.canvas.width / W, 0, 0, c.canvas.height / H, 0, 0);
    c.strokeStyle = '#19e065';
    c.lineWidth = 2.5;
    c.setLineDash([8, 5]);
    c.strokeRect(k.x - 2, k.y - 2, k.w + 4, k.h + 4);
    c.restore();
}

// `ya`: entero desde el cuadro de la respuesta, como la placa (en los juegos de la silueta: ver js/quien-video.js).
function sello(c, t, texto, color, desde, ya = false) {
    const p = ya ? 1 : avance(t, desde, 0.35);
    if (p <= 0) return;
    c.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
    const w = c.measureText(texto).width + 28 + 6, h = 22 * 1.26 + 6 + 6;
    const x = TX + 18, y = TY + 18;
    c.save();
    c.globalAlpha *= p;
    c.translate(x + w / 2, y + h / 2);
    c.rotate((-6 * Math.PI) / 180);
    const s = ya ? 1.25 - 0.25 * easeOut((t - desde) / DURA_GOLPE) : 1.8 - 0.8 * p;
    c.scale(s, s);
    c.fillStyle = '#0b0b0b';
    c.fillRect(-w / 2 + 4, -h / 2 + 4, w, h);
    c.fillStyle = color;
    c.fillRect(-w / 2, -h / 2, w, h);
    c.strokeStyle = '#0b0b0b';
    c.lineWidth = 3;
    c.strokeRect(-w / 2 + 1.5, -h / 2 + 1.5, w - 3, h - 3);
    c.fillStyle = '#0b0b0b';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(texto, 0, 1);
    c.restore();
}

function reloj(c, queda, seg, acento) {
    const x = TX + TW - 16 - 56, y = TY + 14, cx = x + 28, cy = y + 28;
    const urgente = queda <= 5;
    const color = urgente ? '#ff4757' : acento;
    c.fillStyle = '#3a3a3a';
    c.beginPath();
    c.arc(cx, cy, 28, 0, Math.PI * 2);
    c.fill();
    const a = (queda / seg) * Math.PI * 2;
    if (a > 0) {
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(cx, cy);
        c.arc(cx, cy, 28, -Math.PI / 2, -Math.PI / 2 + a);
        c.closePath();
        c.fill();
    }
    c.fillStyle = '#0b0b0b';
    c.beginPath();
    c.arc(cx, cy, 23, 0, Math.PI * 2);
    c.fill();
    c.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
    c.fillStyle = urgente ? '#ff8a94' : '#fff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(queda), cx, cy + 1);
}

// «Diego Milito» cabe; si el apellido es largo, «D. MILITO» (como en el juego).
const corto = (placa) => {
    if (placa.length <= 14) return placa;
    const partes = placa.split(' ');
    return partes.length > 1 ? `${partes[0][0]}. ${partes[partes.length - 1]}` : placa;
};

// Lo de adentro de cada tarjeta del resultado: en falta, los escudos (el que faltaba, «?» si no lo sacó) y el nombre
// siempre. Los otros motores pasan lo suyo (ver finalCon).
function minisFalta(c, cc, si, cx, y, mini) {
    const nEsc = cc.esc.length;
    let ex = cx - (nEsc * mini + (nEsc - 1) * 2) / 2;
    for (const [j, e] of cc.esc.entries()) {
        const im = imagenes.get(e.src)?.im;
        if (j === cc.falta && !si) {
            // El que faltaba, si no lo sacó: el «?» (para los comentarios).
            c.font = `800 ${mini}px "Plus Jakarta Sans", system-ui, sans-serif`;
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            c.fillStyle = '#0b0b0b';
            c.fillText('?', ex + mini / 2, y + 12 + mini / 2 + 1);
        } else if (im) {
            const rr = Math.min(mini / im.naturalWidth, mini / im.naturalHeight);
            c.drawImage(im, ex + (mini - im.naturalWidth * rr) / 2, y + 12 + (mini - im.naturalHeight * rr) / 2, im.naturalWidth * rr, im.naturalHeight * rr);
        }
        ex += mini + 2;
    }
}
const final = (c, t, r, k, marcas) => finalCon(c, t, r, k, marcas, { minis: minisFalta, texto: (cc) => corto(cc.placa) });
function finalCon(c, t, r, k, marcas, { minis, texto: textoDe }) {
    const bien = marcas.filter((a) => a.tipo === 'si').length;
    const n = r.carreras.length;
    const cols = n <= 4 ? n : n <= 8 ? 4 : 5;
    const ancho = Math.floor((640 - (cols - 1) * 12) / cols);
    const mini = ancho >= 140 ? 26 : 22;
    const filas = Math.ceil(n / cols);
    const altoTarjeta = 12 + mini + 9 + (15 * 1.15 + 5) + 10;
    const altoPlaca = 44 * 1.15 + 6;
    const total = altoPlaca + 26 + filas * altoTarjeta + (filas - 1) * 16;
    const arriba = TY + (TH - total) / 2;

    // «ACERTÓ X DE N»
    const p = avance(t, r.final, 0.4);
    if (p > 0) {
        const f = '44px Anton, Impact, sans-serif';
        c.font = f;
        const a1 = anchoTexto(c, 'ACERTÓ ', 1), a2 = anchoTexto(c, `${bien} DE ${n}`, 1);
        const w = a1 + a2 + 52;
        c.save();
        c.globalAlpha = p;
        c.translate(TX + TW / 2, arriba + altoPlaca / 2 - 10 * (1 - p));
        const s = 1.15 - 0.15 * p;
        c.scale(s, s);
        inclinado(c, 6, 6, w, altoPlaca, k.acento);
        inclinado(c, 0, 0, w, altoPlaca, '#0b0b0b');
        c.textAlign = 'left';
        c.textBaseline = 'alphabetic';
        const base = c.measureText('H').actualBoundingBoxAscent / 2;
        conEspacio(c, 1);
        c.fillStyle = '#fff';
        c.fillText('ACERTÓ ', -(a1 + a2) / 2, base);
        c.fillStyle = k.acento;
        c.fillText(`${bien} DE ${n}`, -(a1 + a2) / 2 + a1, base);
        conEspacio(c, 0);
        c.restore();
    }

    // Una tarjeta por carrera.
    r.carreras.forEach((cc, i) => {
        const fila = Math.floor(i / cols), enFila = Math.min(cols, n - fila * cols), col = i % cols;
        const anchoFila = enFila * ancho + (enFila - 1) * 12;
        const x = TX + TW / 2 - anchoFila / 2 + col * (ancho + 12);
        const y = arriba + altoPlaca + 26 + fila * (altoTarjeta + 16);
        const q = avance(t, r.final + 0.25 + i * 0.08, 0.35);
        if (q <= 0) return;
        const si = marcas.some((a) => a.k === i && a.tipo === 'si'), ve = marcas.some((a) => a.k === i && seMuestra(a)); // `ve`: se muestra, aunque no la haya sacado
        c.save();
        c.globalAlpha = q;
        const cx = x + ancho / 2, cy = y + altoTarjeta / 2;
        c.translate(cx, cy + 14 * (1 - q));
        const s = 0.7 + 0.3 * q;
        c.scale(s, s);
        c.translate(-cx, -cy);
        c.save();
        c.shadowColor = 'rgba(0,0,0,0.18)';
        c.shadowOffsetY = 4 * EY;
        c.shadowBlur = 12 * EY;
        c.fillStyle = 'rgba(255,255,255,0.78)';
        c.beginPath();
        c.roundRect(x, y, ancho, altoTarjeta, 12);
        c.fill();
        c.restore();
        minis(c, cc, ve, cx, y, mini);
        const texto = textoDe(cc, ve); // en falta, el nombre siempre: acá la pregunta es el escudo
        const f = '15px Anton, Impact, sans-serif';
        c.font = f;
        let tw = anchoTexto(c, texto, 0.5);
        let mostrado = texto;
        while (tw + 18 > ancho - 16 && mostrado.length > 2) {
            mostrado = mostrado.slice(0, -2) + '…';
            tw = anchoTexto(c, mostrado, 0.5);
        }
        const pw = Math.min(ancho - 16, tw + 18), ph = 15 * 1.15 + 5;
        const py = y + 12 + mini + 9 + ph / 2;
        inclinado(c, cx + 3, py + 3, pw, ph, si ? k.placaSombra : 'rgba(11,11,11,0.33)');
        inclinado(c, cx, py, pw, ph, si ? k.placa : '#0b0b0b');
        textoCentrado(c, mostrado, cx, py, f, si ? k.placaTxt : '#fff', 0.5);
        // La tilde, arriba a la derecha.
        const tx = x + ancho + 10 - 13, ty = y - 10 + 13;
        c.fillStyle = si ? '#19e065' : '#ff4757';
        c.beginPath();
        c.arc(tx, ty, 13, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#0b0b0b';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(tx, ty, 12, 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = '#0b0b0b';
        c.font = '800 14px "Plus Jakarta Sans", system-ui, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(si ? '✓' : '✗', tx, ty + 1);
        c.restore();
    });
}

// ---------- El paso de una gráfica a la otra (PF, 18/12/2026) ----------
// Cuatro transiciones, en r.transicion (si no está, «sale»); se elige en la pantalla de Rondas:
// - sale: la anterior se va hacia la izquierda apagándose (dura) y el fondo se funde; la nueva, entera, llega desde la
//   derecha hasta el centro apareciendo, cruzándose con ella (desde `entra`, antes de que la otra termine, así la
//   gráfica nunca queda vacía, que se veía como un blanco), y sus escudos entran de a uno.
// - corte: como era al principio: todo cambia de un cuadro al otro y los escudos entran de a uno.
// - barrido: una franja inclinada del color del marco cruza la gráfica y deja la nueva detrás; sus escudos entran de
//   a uno a medida que la franja les pasa por encima.
// - fundido: la anterior (con su fondo) se apaga encima de la nueva, que ya está.
// entra: cuándo arrancan los escudos de la nueva (y el final), contando desde el cambio. La primera carrera no tiene
// nada antes: queda como estaba. En «sale», llega: cuánto tarda la nueva hasta el centro, y aclara: en cuánto se ve
// entera (si no está, lo mismo que `llega`).
// Cada motor puede traer sus propios tiempos (piezas.ritmo(r, i, tipo), para la carrera i: ver js/pase-video.js), que
// valen de una gráfica a la otra; al resultado se pasa siempre con estos.
const TRANSICIONES = {
    sale: { dura: 0.3, entra: 0.08, llega: 0.4 },
    corte: { dura: 0, entra: 0 },
    barrido: { dura: 0.5, entra: 0.2 },
    fundido: { dura: 0.35, entra: 0 }
};
export const TIPOS_TRANSICION = [
    { id: 'sale', texto: 'Sale y entra' },
    { id: 'corte', texto: 'Corte' },
    { id: 'barrido', texto: 'Barrido' },
    { id: 'fundido', texto: 'Fundido' }
];
export const transicionDe = (r) => (Object.hasOwn(TRANSICIONES, r?.transicion ?? '') ? r.transicion : 'sale');
const CORRE = 120, BANDA = 90;

// Cuándo aparece cada carrera: lo que se pasó en la cancha (r.pasos) o, si se corrió en la pantalla de Rondas, la marca
// «aparece» de su respuesta (a.aparece). La primera no se corre: es el arranque.
export function pasosDe(r) {
    const p = r.pasos.slice();
    for (const a of r.aciertos ?? []) if (a.k > 0 && Number.isFinite(a.aparece)) p[a.k] = a.aparece;
    return p;
}
// Entre qué segundos puede aparecer la carrera j (j > 0): después de la respuesta de la anterior (o de que apareció la
// anterior) y antes de su propia respuesta (o de que aparezca la siguiente o el final).
export function limitesPaso(r, j) {
    const p = pasosDe(r);
    const resp = (k) => r.aciertos.find((a) => a.k === k)?.momento;
    const min = Math.max(p[j - 1] + 0.6, (resp(j - 1) ?? -Infinity) + 0.25);
    const max = resp(j) !== undefined ? resp(j) - 0.35 : (p[j + 1] ?? r.final) - 0.6;
    return [min, Math.max(min, max)];
}
// Cuándo pasa el borde derecho de la franja del barrido por el punto (x, y) del tablero, contando desde el cambio. Con
// eso, en el barrido cada escudo de la nueva entra cuando la franja le pasa por encima (PF, 18/12/2026).
const curvaBarrido = bezier(0.4, 0, 0.6, 1);
const DIAG = H * Math.tan((14 * Math.PI) / 180);
function pasaBarrido(x, y, dura = TRANSICIONES.barrido.dura) {
    const objetivo = (x + DIAG * (y / H) + 6) / (W + BANDA + DIAG + 12);
    let a = 0, b = 1;
    for (let n = 0; n < 24; n++) {
        const m = (a + b) / 2;
        if (curvaBarrido(m) < objetivo) a = m;
        else b = m;
    }
    return ((a + b) / 2) * dura;
}
const entraDesde = (r, i) => pasosDe(r)[i] + (i > 0 ? TRANSICIONES[transicionDe(r)].entra : 0);
// El ritmo de la transferencia, en ¿Qué equipo falta? y en ¿Quién es? (PF, 22/12/2026): el cambio de tablero y la fila de
// escudos se acomodan al tiempo que haya hasta la respuesta. En el barrido, cada escudo entra cuando la franja le pasa
// por encima.
const ritmoFila = (r, i, tipo) => cambioA(ritmoDe(r, i, pasosDe(r)), tipo);
function entradaDeFila(r, i, n) {
    const tipo = i > 0 ? transicionDe(r) : 'corte', p = pasosDe(r), k = ritmoDe(r, i, p);
    if (tipo !== 'barrido') return filaDeEscudos(k, n, p[i], tipo === 'corte');
    const anchoFila = n * 104 + (n - 1) * 30, { dura } = cambioA(k, tipo);
    const x0 = TX + TW / 2 - anchoFila / 2, y = TY + FILA_Y + 49;
    return { comienzos: Array.from({ length: n }, (_, j) => p[i] + pasaBarrido(x0 + j * 134 + 8, y, dura)), dura: 0.2 * Math.min(1, k) };
}

// Una carrera entera, sobre el fondo ya pintado.
function tarjeta(c, t, r, k, i, marcas) {
    const cc = r.carreras[i];
    const desde = entraDesde(r, i);
    const resp = marcas.find((a) => a.k === i && t >= a.momento);
    figura(c, cc);
    // La placa: el nombre desde el principio; si no sabe (o se acaba el tiempo), «DEJALO EN LOS COMENTARIOS».
    const z = resp && !seMuestra(resp)
        ? { bg: '#0b0b0b', txt: '#ffffff', sombra: k.acento, texto: 'DEJALO EN LOS COMENTARIOS', tam: 24, icono: true, anim: true, desde: resp.momento }
        : { bg: k.placa, txt: k.placaTxt, sombra: k.placaSombra, texto: cc.placa, tam: cc.placa.length > 16 ? 28 : cc.placa.length > 12 ? 31 : 34, icono: false, anim: false };
    placa(c, t, z);
    escudos(c, t, cc, desde, resp, entradaDeFila(r, i, cc.esc.length));
    if (SELLOS[resp?.tipo]) sello(c, t, ...SELLOS[resp.tipo], resp.momento);
    if (r.seg && !resp && t >= desde) reloj(c, Math.max(0, r.seg - Math.floor(t - pasosDe(r)[i])), r.seg, k.acento);
}

// Lo de antes (la carrera j o, con j < 0, nada), dibujado entero en una capa aparte: así se apaga de una vez. En la Mac,
// Chrome dibujaba los escudos (que llevan sombra) sin la transparencia, y se quedaban trabados mientras lo demás se iba
// (PF, 18/12/2026). conFondo: también el fondo (para el barrido y el fundido).
const capas = [];
function capaVieja(t, r, k, j, marcas, conFondo, cual = 0, piezas = FALTA) {
    capas[cual] ??= Object.assign(document.createElement('canvas'), { width: 1920, height: 1080 });
    const capa = capas[cual];
    const x = capa.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, 1920, 1080);
    if (conFondo) {
        const b = baseDe(r, j, t, marcas);
        if (b) x.drawImage(b, 0, 0);
    }
    x.setTransform(EX, 0, 0, EY, 0, 0);
    x.save();
    x.beginPath();
    x.rect(TX, TY, TW, TH);
    x.clip();
    piezas.tarjeta(x, t, r, kDe(r, j, k), j, marcas);
    x.restore();
    return capa;
}

// La carrera j yéndose hacia la izquierda: p de 0 a 1.
function sale(c, t, r, k, j, marcas, p, piezas) {
    const q = easeOut(p);
    const v = capaVieja(t, r, k, j, marcas, false, 0, piezas);
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha *= 1 - q;
    c.drawImage(v, -CORRE * q * EX, 0);
    c.restore();
}

// t: segundo del video. marcas: las respuestas que ya cuentan (todas, o las ya marcadas en «Marcar escuchando»).
export const dibujarFalta = (c, t, r, marcas = r.aciertos) => dibujarTablero(c, t, r, marcas, FALTA);
// Lo de este motor: cada carrera (tarjeta) y el resultado (final). Los otros juegos de ediciones («Adivinar el jugador
// por su carrera», «Adivinar la transferencia») dibujan con lo mismo (fondo, marco, transiciones, placa, reloj) pero
// con sus propias piezas: dibujarTablero(c, t, r, marcas, { tarjeta, final }), en js/quien-video.js y js/pase-video.js.
const FALTA = { ritmo: ritmoFila, tarjeta: (...a) => tarjeta(...a), final: (...a) => final(...a) };
// Los colores de la carrera j: los propios del jugador, si tiene, o los de la edición (k).
const kDe = (r, j, k) => (r.carreras[j]?.estilo ? estiloDe(deCarrera(r, r.carreras[j])) : k);
// El fondo ya pintado de la carrera j (con j < 0, el del resultado) en el segundo t: si acertó y tiene fondo del ACERTÓ,
// ese, que entra fundiéndose en 0,35 s. `parte`: cuánto del de ACERTÓ (0 a 1), para el fundido.
const ACERTO_FUNDE = 0.35;
function baseDe(r, j, t, marcas, conParte = false) {
    if (j < 0) return conParte ? [bases.get(claveBase(r, fondoFinal(r))), null, 0] : bases.get(claveBase(r, fondoFinal(r)));
    const cc = r.carreras[j];
    const rc = deCarrera(r, cc);
    const antes = bases.get(claveBase(rc, fondoDe(r, cc)));
    const fa = fondoAcertoDe(r, cc);
    const si = fa ? marcas.find((a) => a.k === j && a.tipo === 'si' && t >= a.momento) : null;
    if (!si) return conParte ? [antes, null, 0] : antes;
    const despues = bases.get(claveBase(rc, fa));
    const parte = easeOut((t - si.momento) / ACERTO_FUNDE);
    if (conParte) return [antes, despues, parte];
    return parte >= 1 ? despues : antes;
}
// Pinta el fondo de la carrera j: el de antes y, encima, el del ACERTÓ a su parte.
function pintarBase(c, r, j, t, marcas, alfa = 1) {
    const [antes, despues, parte] = baseDe(r, j, t, marcas, true);
    if (antes && parte < 1) {
        c.globalAlpha = alfa;
        c.drawImage(antes, 0, 0);
    }
    if (despues && parte > 0) {
        c.globalAlpha = alfa * (antes ? parte : 1);
        c.drawImage(despues, 0, 0);
    }
    c.globalAlpha = 1;
    return Boolean(antes || despues);
}
export function dibujarTablero(c, t, r, marcas, piezas) {
    const P = pasosDe(r);
    let i = 0;
    while (i + 1 < P.length && t >= P[i + 1]) i++;
    const fin = t >= r.final;
    const tipo = transicionDe(r), T = { ...TRANSICIONES[tipo], ...(fin ? null : piezas.ritmo?.(r, i, tipo)) };
    // Cuánto va del cambio: desde que aparece esta carrera (si no es la primera) o desde el final.
    const cambio = fin ? t - r.final : i > 0 ? t - P[i] : Infinity;
    const enCambio = cambio < T.dura;
    const fondo = (j) => baseDe(r, j, t, marcas);
    const ahora = fin ? -1 : i;
    const antes = fin ? r.carreras.length - 1 : i - 1;
    // 1. Lo nuevo: el fondo (en «sale y entra», fundiéndose desde el de antes) y su carrera (o el final).
    c.setTransform(1, 0, 0, 1, 0, 0);
    const b1 = fondo(ahora);
    if (tipo === 'sale' && enCambio) {
        const b0 = fondo(antes);
        if (b0) c.drawImage(b0, 0, 0);
        if (b1 && b1 !== b0) {
            c.globalAlpha = easeOut(cambio / T.dura);
            c.drawImage(b1, 0, 0);
            c.globalAlpha = 1;
        }
    } else pintarBase(c, r, ahora, t, marcas);
    c.setTransform(EX, 0, 0, EY, 0, 0);
    const k = estiloDe(r);
    c.save();
    c.beginPath();
    c.rect(TX, TY, TW, TH);
    c.clip();
    if (tipo === 'sale' && enCambio) sale(c, t, r, k, antes, marcas, cambio / T.dura, piezas);
    if (tipo !== 'sale' || !enCambio || cambio >= T.entra) {
        const e = cambio - T.entra;
        if (fin) piezas.final(c, t - T.entra, r, k, marcas);
        else if (tipo === 'sale' && i > 0 && e < T.llega) {
            // El nuevo, entero (foto, nombre y escudos, que igual entran de a uno), llega desde la derecha hasta el
            // centro apareciendo, mientras el anterior se va por la izquierda (PF, 18/12/2026).
            const q = (T.curva ?? easeOut)(e / T.llega);
            const v = capaVieja(t, r, k, i, marcas, false, 1, piezas);
            c.save();
            c.setTransform(1, 0, 0, 1, 0, 0);
            c.globalAlpha *= T.aclara ? easeOut(e / T.aclara) : q;
            c.drawImage(v, CORRE * (1 - q) * EX, 0);
            c.restore();
        } else piezas.tarjeta(c, t, r, kDe(r, i, k), i, marcas);
    }
    c.restore();
    // 2. Lo de antes, encima, en el barrido y el fundido.
    if (!enCambio || tipo === 'sale' || tipo === 'corte') return;
    const v = capaVieja(t, r, k, antes, marcas, true, 0, piezas);
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (tipo === 'fundido') {
        c.globalAlpha = 1 - easeOut(cambio / T.dura);
        c.drawImage(v, 0, 0);
    } else {
        // La franja va de izquierda a derecha, inclinada como las placas; a su derecha sigue lo de antes.
        // La misma curva y la misma inclinación que usan los escudos para saber cuándo les pasa por encima.
        const p = curvaBarrido(Math.min(1, cambio / T.dura));
        const d = DIAG;
        const x0 = (-6 + p * (W + BANDA + d + 12)) * EX; // el borde derecho de la franja, arriba: arranca asomando
        const inc = d * EX, ancho = BANDA * EX, alto = H * EY;
        c.beginPath();
        c.moveTo(x0, 0);
        c.lineTo(W * EX + inc, 0);
        c.lineTo(W * EX + inc, alto);
        c.lineTo(x0 - inc, alto);
        c.closePath();
        c.save();
        c.clip();
        c.drawImage(v, 0, 0);
        c.restore();
        // La franja: su sombra negra y el color del marco encima (si no es un color, el acento).
        const franja = (dx, color) => {
            c.beginPath();
            c.moveTo(x0 + dx, 0);
            c.lineTo(x0 + dx - ancho, 0);
            c.lineTo(x0 + dx - ancho - inc, alto);
            c.lineTo(x0 + dx - inc, alto);
            c.closePath();
            c.fillStyle = color;
            c.fill();
        };
        franja(0, '#0b0b0b');
        franja(-6 * EX, /^#[0-9a-f]{6}$/i.test(k.marco ?? '') ? k.marco : k.acento);
    }
    c.restore();
}

// ---------- Para los otros motores de ediciones (js/quien-video.js, js/pase-video.js) ----------
export const piezas = {
    W, H, EX, EY, TX, TY, TW, TH, FILA_Y,
    avance, easeOut, rebote, bezier, conEspacio, anchoTexto, inclinado, textoCentrado, placa, sello, reloj, corto,
    escudos, entradaDeFila, ritmoFila, cajaFoto, entraDesde, finalCon, pasaBarrido, transicionDe,
    imagenDe: (src) => imagenes.get(src)?.im ?? null
};
