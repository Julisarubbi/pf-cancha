// El cuadro de «¿Se va o se queda?» dibujado para el video limpio (1080 × 875), a partir de una ronda guardada.
// Copia el cuadro que se graba en el juego (390 × 316 en pantalla, ver .cuadro en css/app.css), escalado: el fondo
// del club oscurecido con sus bordes, la fila SE QUEDA arriba y SE VA abajo con las caras (la última, resaltada y
// cayendo), y en el medio el jugador de turno con su aro, su apellido y los dos botones.
//
// La ronda trae: slug, jugadores: [{ id, nombre, apellido, foto }] y las elecciones, en el orden en que se hicieron:
// aciertos: [{ id, zona: 'q' | 'v', momento }].

import { estiloDe } from './estilos.js';
import { cargarImagen } from './limpio.js';

const W = 390, H = 316;
const E = 1080 / W; // 2,769 (875 / 316 también)
const ANCHO = 346, ALTO = 108, GAP = 6, TOPE = 104;
const VERDE = '#19e065', ROJO = '#ff4757', BORDE = '#2a3d30', FONDO = '#0a0f0c';

export function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    return (x) => {
        if (x <= 0) return 0;
        if (x >= 1) return 1;
        let t = x;
        for (let i = 0; i < 8; i++) {
            const d = (3 * ax * t + 2 * bx) * t + cx;
            if (Math.abs(d) < 1e-6) break;
            t -= ((((ax * t + bx) * t + cx) * t) - x) / d;
        }
        return ((ay * t + by) * t + cy) * t;
    };
}
const easeOut = bezier(0, 0, 0.58, 1);
const avance = (t, desde, dura) => easeOut((t - desde) / dura);

// El reparto de las caras de una fila (el mismo de app.js).
function medida(n) {
    if (!n) return { cols: 1, f: 0 };
    let mejor = { cols: 1, f: 0 };
    for (let c = 1; c <= n; c++) {
        const r = Math.ceil(n / c);
        const f = Math.floor(Math.min((ANCHO - (c - 1) * GAP) / c, (ALTO - (r - 1) * GAP) / r, TOPE));
        const resto = n % c;
        if (f > mejor.f || (f === mejor.f && (resto === 0 || resto >= 2))) mejor = { cols: c, f };
    }
    return mejor;
}

// ---------- Los fondos del club (los degradés de estilos.js) ----------
function partir(s) {
    const out = [];
    let nivel = 0, actual = '';
    for (const ch of s) {
        if (ch === '(') nivel++;
        if (ch === ')') nivel--;
        if (ch === ',' && nivel === 0) {
            out.push(actual.trim());
            actual = '';
        } else actual += ch;
    }
    if (actual.trim()) out.push(actual.trim());
    return out;
}
// Pinta un fondo de CSS (color, linear-gradient o repeating-linear-gradient) en el rectángulo, como si el
// rectángulo midiera w × h (para recortar una parte, se clipea afuera).
export function pintarFondo(c, css, x, y, w, h) {
    const m = /^(repeating-)?linear-gradient\((.*)\)$/.exec(css.trim());
    if (!m) {
        c.fillStyle = css;
        c.fillRect(x, y, w, h);
        return;
    }
    const args = partir(m[2]);
    let dir = '180deg';
    if (/^(to |\d)/.test(args[0])) dir = args.shift();
    const paradas = args.map((a) => {
        const partes = a.split(/\s+/);
        return { color: partes[0], pos: partes.slice(1) };
    });
    if (m[1]) {
        const periodo = parseFloat(paradas[paradas.length - 1].pos.at(-1));
        const vertical = dir !== '90deg';
        for (let p = 0; p < (vertical ? h : w); p += periodo) {
            for (const parada of paradas) {
                const a = parseFloat(parada.pos[0]), b = parseFloat(parada.pos[1] ?? parada.pos[0]);
                c.fillStyle = parada.color;
                if (vertical) c.fillRect(x, y + p + a, w, b - a);
                else c.fillRect(x + p + a, y, b - a, h);
            }
        }
        return;
    }
    let x0, y0, x1, y1;
    if (dir === 'to bottom right') {
        const d = Math.hypot(w, h), L = (2 * w * h) / d, ux = h / d, uy = w / d;
        x0 = x + w / 2 - (ux * L) / 2; y0 = y + h / 2 - (uy * L) / 2; x1 = x + w / 2 + (ux * L) / 2; y1 = y + h / 2 + (uy * L) / 2;
    } else if (dir === '90deg') {
        x0 = x; y0 = y; x1 = x + w; y1 = y;
    } else {
        x0 = x; y0 = y; x1 = x; y1 = y + h;
    }
    const largo = Math.hypot(x1 - x0, y1 - y0);
    const g = c.createLinearGradient(x0, y0, x1, y1);
    paradas.forEach((p, i) => {
        if (!p.pos.length) g.addColorStop(i / Math.max(1, paradas.length - 1), p.color);
        for (const pos of p.pos) g.addColorStop(Math.min(1, Math.max(0, pos.endsWith('%') ? parseFloat(pos) / 100 : parseFloat(pos) / largo)), p.color);
    });
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
}

// ---------- Cargar todo una vez ----------
const fotos = new Map(); // src → imagen
let actual = null; // { slug, base, k }
let capa = null; // para fundir al jugador que entra

export async function prepararSvsq(r) {
    try {
        await Promise.all([document.fonts?.load('28px Anton'), document.fonts?.load('800 13px "Plus Jakarta Sans"')]);
    } catch {
        /* sigue con las del sistema */
    }
    await Promise.all(r.jugadores.map(async (j) => {
        if (j.foto && !fotos.has(j.foto)) fotos.set(j.foto, await cargarImagen(j.foto).catch(() => null));
    }));
    if (actual?.slug === r.slug) return;
    const k = r.estilo ?? estiloDe(r.slug, { nombre: r.slug, colores: { principal: '#444', secundario: '#fff', letra: '#fff' } });
    // Lo que no cambia: el fondo oscurecido, los dos bordes y las dos filas vacías.
    const base = document.createElement('canvas');
    base.width = 1080;
    base.height = 875;
    const c = base.getContext('2d');
    c.setTransform(E, 0, 0, E, 0, 0);
    c.fillStyle = FONDO;
    c.fillRect(0, 0, W, H);
    pintarFondo(c, k.fondo, 0, 0, W, H);
    c.fillStyle = 'rgba(10,15,12,0.72)';
    c.fillRect(0, 0, W, H);
    for (const y of [0, H - 6]) {
        c.save();
        c.beginPath();
        c.rect(0, y, W, 6);
        c.clip();
        pintarFondo(c, k.fondo, 0, 0, W, H);
        c.restore();
    }
    for (const y of [8, 162]) {
        c.fillStyle = 'rgba(13,20,16,0.78)';
        c.beginPath();
        c.roundRect(10, y, 370, 146, 14);
        c.fill();
        c.strokeStyle = BORDE;
        c.lineWidth = 1;
        c.beginPath();
        c.roundRect(10.5, y + 0.5, 369, 145, 13.5);
        c.stroke();
    }
    actual = { slug: r.slug, base, k };
}

// ---------- Piezas ----------
function conEspacio(c, e) {
    if ('letterSpacing' in c) c.letterSpacing = `${e}px`;
}

function cara(c, im, x, y, f, { borde = BORDE, brillo = null } = {}) {
    if (brillo) {
        c.save();
        c.shadowColor = brillo;
        c.shadowBlur = 16 * E;
        c.fillStyle = brillo;
        c.beginPath();
        c.arc(x + f / 2, y + f / 2, f / 2 + 3, 0, Math.PI * 2);
        c.fill();
        c.restore();
    }
    c.save();
    c.beginPath();
    c.arc(x + f / 2, y + f / 2, f / 2, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = '#fff';
    c.fillRect(x, y, f, f);
    if (im) {
        const s = Math.max(f / im.naturalWidth, f / im.naturalHeight);
        c.drawImage(im, x + (f - im.naturalWidth * s) / 2, y + (f - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s);
    }
    c.restore();
    c.strokeStyle = borde;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x + f / 2, y + f / 2, f / 2 - 1, 0, Math.PI * 2);
    c.stroke();
}

function fila(c, t, r, zona, elegidas, ultimo, brilla) {
    const y0 = zona === 'q' ? 8 : 162;
    const js = elegidas.filter((a) => a.zona === zona);
    const n = js.length;
    // La pestaña.
    c.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
    conEspacio(c, 2);
    const texto = `${zona === 'q' ? 'SE QUEDA' : 'SE VA'} · ${n}`;
    const tw = c.measureText(texto).width;
    conEspacio(c, 0);
    const pw = tw + 36, ph = 13 * 1.26 + 8;
    const px = W / 2 - pw / 2, py = zona === 'q' ? y0 + 1 : y0 + 146 - 1 - ph;
    c.fillStyle = zona === 'q' ? VERDE : ROJO;
    c.beginPath();
    c.roundRect(px, py, pw, ph, zona === 'q' ? [0, 0, 10, 10] : [10, 10, 0, 0]);
    c.fill();
    c.fillStyle = FONDO;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    conEspacio(c, 2);
    c.fillText(texto, W / 2 + 1, py + (zona === 'q' ? 3 : 5) + 13 * 0.98);
    conEspacio(c, 0);
    if (!n) return;
    // Las caras, centradas en lo que queda de la fila.
    const m = medida(n);
    const filas = Math.ceil(n / m.cols);
    const altoGrupo = filas * m.f + (filas - 1) * GAP;
    const arriba = zona === 'q' ? y0 + 1 + 24 : y0 + 1;
    const alto = 146 - 2 - 24;
    const yG = arriba + (alto - altoGrupo) / 2;
    js.forEach((a, i) => {
        const f = Math.floor(i / m.cols), enFila = Math.min(m.cols, n - f * m.cols), col = i % m.cols;
        const x = W / 2 - (enFila * m.f + (enFila - 1) * GAP) / 2 + col * (m.f + GAP);
        const y = yG + f * (m.f + GAP);
        const j = r.jugadores.find((x) => x.id === a.id);
        const im = j ? fotos.get(j.foto) : null;
        if (a === ultimo && t - a.momento < 0.35) {
            const p = avance(t, a.momento, 0.35);
            c.save();
            c.globalAlpha = p;
            const s = 1.5 - 0.5 * p;
            c.translate(x + m.f / 2, y + m.f / 2);
            c.scale(s, s);
            c.translate(-(x + m.f / 2), -(y + m.f / 2));
            cara(c, im, x, y, m.f, brilla ? { borde: '#fff', brillo: zona === 'q' ? VERDE : ROJO } : {});
            c.restore();
        } else if (a === ultimo && brilla) {
            cara(c, im, x, y, m.f, { borde: '#fff', brillo: zona === 'q' ? VERDE : ROJO });
        } else {
            cara(c, im, x, y, m.f);
        }
    });
}

function boton(c, x, texto, color, fondo, borde, si) {
    const y = 84, w = 92, h = 112;
    c.fillStyle = fondo;
    c.beginPath();
    c.roundRect(x, y, w, h, 14);
    c.fill();
    c.strokeStyle = BORDE;
    c.lineWidth = 1;
    c.beginPath();
    c.roundRect(x + 0.5, y + 0.5, w - 1, h - 1, 13.5);
    c.stroke();
    // El borde grueso de color, del lado de afuera.
    c.save();
    c.beginPath();
    c.roundRect(x, y, w, h, 14);
    c.clip();
    c.fillStyle = borde;
    c.fillRect(si ? x : x + w - 5, y, 5, h);
    c.restore();
    // Ícono de 22 y texto, centrados. El texto se corta en renglones como en el botón (86 de ancho menos el
    // relleno de 6 de cada lado): «SE QUEDA» va en dos.
    const cx = x + w / 2 + (si ? 2 : -2); // el borde grueso corre el contenido
    c.font = '800 14px "Plus Jakarta Sans", system-ui, sans-serif';
    conEspacio(c, 1);
    const renglones = [];
    for (const palabra of texto.split(' ')) {
        const junto = renglones.length ? `${renglones[renglones.length - 1]} ${palabra}` : palabra;
        if (renglones.length && c.measureText(junto).width <= 74) renglones[renglones.length - 1] = junto;
        else renglones.push(palabra);
    }
    conEspacio(c, 0);
    const LH = 14 * 1.26;
    const arriba = y + h / 2 - (22 + 8 + renglones.length * LH) / 2;
    c.save();
    c.translate(cx - 11, arriba);
    c.scale(22 / 24, 22 / 24);
    c.strokeStyle = color;
    c.lineWidth = 2.8;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    if (si) {
        c.moveTo(5, 12.5);
        c.lineTo(9.5, 17);
        c.lineTo(19, 7.5);
    } else {
        c.moveTo(6, 6);
        c.lineTo(18, 18);
        c.moveTo(18, 6);
        c.lineTo(6, 18);
    }
    c.stroke();
    c.restore();
    c.fillStyle = color;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    conEspacio(c, 1);
    renglones.forEach((r, i) => c.fillText(r, cx + 0.5, arriba + 22 + 8 + i * LH + 13.5));
    conEspacio(c, 0);
}

function centro(c, t, k, j, desde) {
    c.fillStyle = 'rgba(10,15,12,0.68)';
    c.fillRect(0, 0, W, H);
    // El brillo de atrás.
    const g = c.createRadialGradient(195, 140, 0, 195, 140, 120 * Math.SQRT2);
    g.addColorStop(0, k.brillo);
    g.addColorStop(0.66, 'rgba(10,15,12,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(195, 140, 120, 0, Math.PI * 2);
    c.fill();
    const p = avance(t, desde, 0.3);
    // El aro con la foto y la placa aparecen cada uno como una pieza (como en el juego): se dibujan enteros en una
    // capa aparte y la capa se funde.
    const fundir = p < 1;
    const destino = c;
    if (fundir) {
        capa ??= document.createElement('canvas');
        capa.width = 1080;
        capa.height = 875;
        c = capa.getContext('2d');
        c.setTransform(E, 0, 0, E, 0, 0);
    }
    c.save();
    const s = 0.8 + 0.2 * p;
    c.translate(195, 140);
    c.scale(s, s);
    c.translate(-195, -140);
    // El aro, con su sombra, y la foto adentro.
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.6)';
    c.shadowOffsetY = 10 * E;
    c.shadowBlur = 30 * E;
    c.beginPath();
    c.arc(195, 140, 78, 0, Math.PI * 2);
    c.fillStyle = '#000';
    c.fill();
    c.restore();
    c.save();
    c.beginPath();
    c.arc(195, 140, 78, 0, Math.PI * 2);
    c.clip();
    pintarFondo(c, k.aro, 117, 62, 156, 156);
    c.restore();
    const im = fotos.get(j.foto);
    c.save();
    c.beginPath();
    c.arc(195, 140, 69, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = '#fff';
    c.fillRect(126, 71, 138, 138);
    if (im) {
        const sc = Math.max(132 / im.naturalWidth, 132 / im.naturalHeight);
        c.drawImage(im, 195 - (im.naturalWidth * sc) / 2, 140 - (im.naturalHeight * sc) / 2, im.naturalWidth * sc, im.naturalHeight * sc);
    }
    c.restore();
    c.strokeStyle = k.aroInt;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(195, 140, 67.5, 0, Math.PI * 2);
    c.stroke();
    c.restore();
    // La placa con el apellido.
    c.save();
    const cy = 228 + (28 * 1.15 + 2) / 2;
    c.translate(195, cy);
    c.scale(s, s);
    c.font = '28px Anton, Impact, sans-serif';
    conEspacio(c, 1);
    const tw = c.measureText(j.apellido).width;
    conEspacio(c, 0);
    const w = tw + 36, h = 28 * 1.15 + 2;
    const d = Math.tan((10 * Math.PI) / 180) * (h / 2);
    const para = (dx, dy, color) => {
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(-w / 2 + d + dx, -h / 2 + dy);
        c.lineTo(w / 2 + d + dx, -h / 2 + dy);
        c.lineTo(w / 2 - d + dx, h / 2 + dy);
        c.lineTo(-w / 2 - d + dx, h / 2 + dy);
        c.closePath();
        c.fill();
    };
    para(5, 5, k.placaSombra);
    para(0, 0, k.placa);
    c.fillStyle = k.placaTxt;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    conEspacio(c, 1);
    c.fillText(j.apellido, 0.5, 1 + c.measureText('H').actualBoundingBoxAscent / 2);
    conEspacio(c, 0);
    c.restore();
    if (fundir) {
        c = destino;
        c.save();
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.globalAlpha = p;
        c.drawImage(capa, 0, 0);
        c.restore();
    }
    boton(c, 10, 'SE QUEDA', VERDE, '#13241a', VERDE, true);
    boton(c, W - 10 - 92, 'SE VA', '#ff6b78', '#26161a', ROJO, false);
}

// t: segundo del video. marcas: las elecciones que ya cuentan (todas, o las ya marcadas en «Marcar escuchando»).
export function dibujarSvsq(c, t, r, marcas = r.aciertos) {
    if (!actual) return;
    const { base, k } = actual;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(base, 0, 0);
    c.setTransform(E, 0, 0, E, 0, 0);
    // Las que ya se eligieron, en el orden de la cancha: si una marca quedó antes que la anterior, sale con ella.
    const elegidas = [];
    for (const a of marcas) {
        if (t < a.momento) break;
        elegidas.push(a);
    }
    const termino = elegidas.length === r.aciertos.length;
    const ultimo = elegidas[elegidas.length - 1] ?? null;
    fila(c, t, r, 'q', elegidas, ultimo, !termino);
    fila(c, t, r, 'v', elegidas, ultimo, !termino);
    if (!termino) {
        // El de turno: el que se elige después (en el orden en que se eligieron).
        const sigue = r.aciertos[elegidas.length];
        const j = r.jugadores.find((x) => x.id === sigue.id);
        if (j) centro(c, t, k, j, ultimo ? ultimo.momento : 0);
    }
}
