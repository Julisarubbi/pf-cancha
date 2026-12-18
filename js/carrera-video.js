// El tablero de «¿De quién es esta carrera?» dibujado para el video limpio (1920 × 1080), a partir de una ronda
// guardada. Copia el 16:9 del juego (694 × 390 en pantalla, ver .placa-video y .tablero en css/app.css), escalado:
// el marco del club, el estadio, la foto (negra hasta que acierta), la placa, los escudos con sus años, el sello,
// el reloj y, al final, «ACERTÓ X DE N» con una tarjeta por carrera. Las animaciones son las del juego.
//
// La ronda trae: slug, seg, estadio, carreras: [{ id, nombre, placa, esc: [{ club, anios, src }], foto }],
// pasos: [segundo en que aparece cada carrera], final (segundo del resultado) y las marcas:
// aciertos: [{ k, tipo: 'si' | 'no' | 'tiempo', momento }].

import { estiloDe, marcoDe } from './estilos.js';
import { cargarImagen } from './limpio.js';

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
const avance = (t, desde, dura) => easeOut((t - desde) / dura);

// ---------- Los degradés del marco (los mismos de estilos.js) ----------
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
function rellenoDe(c, css, x, y, w, h) {
    const m = /^(repeating-)?linear-gradient\((.*)\)$/.exec(css.trim());
    if (!m) return css; // un color
    const args = partir(m[2]);
    let dir = '180deg';
    if (/^(to |\d)/.test(args[0])) dir = args.shift();
    const repite = Boolean(m[1]);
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
    const paradas = args.map((a) => {
        const partes = a.split(/\s+/);
        return { color: partes[0], pos: partes.slice(1) };
    });
    const aFraccion = (p) => (p.endsWith('%') ? parseFloat(p) / 100 : parseFloat(p) / largo);
    if (repite) {
        // Franjas: «a 0 39px, b 39px 78px»; se dibujan como rectángulos para que no se borroneen.
        const periodo = parseFloat(paradas[paradas.length - 1].pos.at(-1));
        const vertical = dir !== '90deg';
        for (let p = 0, i = 0; p < (vertical ? h : w); p += periodo, i++) {
            for (const parada of paradas) {
                const a = parseFloat(parada.pos[0]), b = parseFloat(parada.pos[1] ?? parada.pos[0]);
                c.fillStyle = parada.color;
                if (vertical) c.fillRect(x, y + p + a, w, b - a);
                else c.fillRect(x + p + a, y, b - a, h);
            }
        }
        return null;
    }
    const g = c.createLinearGradient(x0, y0, x1, y1);
    paradas.forEach((p, i) => {
        if (!p.pos.length) g.addColorStop(i / Math.max(1, paradas.length - 1), p.color);
        for (const pos of p.pos) g.addColorStop(Math.min(1, Math.max(0, aFraccion(pos))), p.color);
    });
    return g;
}
function pintarFondo(c, css, x, y, w, h) {
    if (!css || css === 'none') return;
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    const relleno = rellenoDe(c, css, x, y, w, h);
    if (relleno) {
        c.fillStyle = relleno;
        c.fillRect(x, y, w, h);
    }
    c.restore();
}

// ---------- Cargar todo una vez ----------
const imagenes = new Map(); // src → { im, negra }
let actual = null; // { clave, base }

function negraDe(im) {
    const l = document.createElement('canvas');
    l.width = im.naturalWidth || im.width;
    l.height = im.naturalHeight || im.height;
    const x = l.getContext('2d');
    x.drawImage(im, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = '#000';
    x.fillRect(0, 0, l.width, l.height);
    return l;
}

async function imagen(src, conNegra = false) {
    if (!src) return null;
    if (!imagenes.has(src)) {
        const im = await cargarImagen(src).catch(() => null);
        imagenes.set(src, im ? { im, negra: null } : null);
    }
    const e = imagenes.get(src);
    if (e && conNegra && !e.negra) e.negra = negraDe(e.im);
    return e;
}

export async function prepararCarrera(r) {
    try {
        await Promise.all([document.fonts?.load('40px Anton'), document.fonts?.load('800 17px "Plus Jakarta Sans"')]);
    } catch {
        /* sigue con las del sistema */
    }
    const srcs = new Set();
    r.carreras.forEach((cc) => cc.esc.forEach((e) => srcs.add(e.src)));
    await Promise.all([...srcs].map((s) => imagen(s)));
    await Promise.all(r.carreras.map((cc) => imagen(cc.foto, true)));
    const clave = `${r.slug}|${r.estadio}`;
    if (actual?.clave === clave) return;
    // Lo que no cambia: el marco del club y el estadio con el velo blanco.
    const base = document.createElement('canvas');
    base.width = 1920;
    base.height = 1080;
    const c = base.getContext('2d');
    c.setTransform(EX, 0, 0, EY, 0, 0);
    c.fillStyle = '#0b0b0b';
    c.fillRect(0, 0, W, H);
    const estilo = estiloDe(r.slug, { nombre: r.slug, colores: { principal: '#444', secundario: '#fff', letra: '#fff' } });
    const m = marcoDe(r.slug, estilo);
    pintarFondo(c, m.marco, 0, 0, W, H);
    if (m.tiras) {
        pintarFondo(c, m.lado, 0, 0, 10, H);
        pintarFondo(c, m.lado, W - 10, 0, 10, H);
        pintarFondo(c, m.borde, 0, 0, W, 10);
        pintarFondo(c, m.borde, 0, H - 10, W, 10);
    }
    c.fillStyle = '#d9d9d9';
    c.fillRect(TX, TY, TW, TH);
    const est = (await imagen(r.estadio))?.im;
    if (est) {
        c.save();
        c.beginPath();
        c.rect(TX, TY, TW, TH);
        c.clip();
        const s = Math.max(TW / est.naturalWidth, TH / est.naturalHeight);
        const dw = est.naturalWidth * s, dh = est.naturalHeight * s;
        c.drawImage(est, TX + (TW - dw) * 0.5, TY + (TH - dh) * 0.35, dw, dh);
        c.restore();
    }
    c.fillStyle = 'rgba(255,255,255,0.64)';
    c.fillRect(TX, TY, TW, TH);
    actual = { clave, base };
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
function placa(c, t, { bg, txt, sombra, texto, tam, icono, anim, desde }) {
    const p = anim ? avance(t, desde, 0.4) : 1;
    if (p <= 0) return;
    const fuente = `${tam}px Anton, Impact, sans-serif`;
    c.font = fuente;
    const wTexto = anchoTexto(c, texto, 1) + (icono ? 34 : 0);
    const w = Math.max(340, wTexto + 40), h = 44;
    const cx = TX + TW / 2, cy = TY + 168 + h / 2 - 10 * (1 - p);
    c.save();
    c.globalAlpha = p;
    c.translate(cx, cy);
    const s = 1.15 - 0.15 * p;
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

// La fila de escudos, flechas y años: con el mismo espacio arriba (hasta la placa del nombre, con su sombra) que abajo
// (hasta el borde del tablero): la fila mide 121 (escudo 98, aire 4, años 17 y su contorno); la placa termina en
// TY + 217 y el tablero en TY + 370, así que arranca en TY + 233 (antes, TY + 228: quedaba 11 arriba y 21 abajo).
const FILA_Y = 233, FLECHA = 16;
function escudos(c, t, cc, desde) {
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
        const p = avance(t, desde + 0.1 + j * 0.12, 0.35);
        if (p > 0) {
            c.save();
            c.globalAlpha = p;
            const cx = x + pw / 2, cy = y + 62;
            c.translate(cx, cy + 14 * (1 - p));
            const s = 0.7 + 0.3 * p;
            c.scale(s, s);
            c.translate(-cx, -cy);
            const im = imagenes.get(e.src)?.im;
            if (im) {
                const r = Math.min(98 / im.naturalWidth, 98 / im.naturalHeight);
                const dw = im.naturalWidth * r, dh = im.naturalHeight * r;
                c.save();
                c.shadowColor = 'rgba(0,0,0,0.35)';
                c.shadowOffsetY = 3 * EY;
                c.shadowBlur = 4 * EY;
                c.drawImage(im, x + 3 + (98 - dw) / 2, y + (98 - dh) / 2, dw, dh);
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

function figura(c, t, cc, revelada) {
    const e = imagenes.get(cc.foto);
    if (!e) return;
    const { im } = e;
    const bx = TX + 185, by = TY, bw = 300, bh = 190;
    const r = Math.min(bw / im.naturalWidth, bh / im.naturalHeight);
    const dw = im.naturalWidth * r, dh = im.naturalHeight * r;
    const dx = bx + (bw - dw) / 2, dy = by + bh - dh;
    if (revelada?.tipo === 'si' && t >= revelada.momento) {
        const p = avance(t, revelada.momento, 0.45);
        c.save();
        c.globalAlpha = p;
        const s = 1.08 - 0.08 * p, cx = bx + bw / 2, cy = by + bh / 2;
        c.translate(cx, cy);
        c.scale(s, s);
        c.translate(-cx, -cy);
        c.drawImage(im, dx, dy, dw, dh);
        c.restore();
    } else {
        c.drawImage(e.negra ?? im, dx, dy, dw, dh);
    }
}

function sello(c, t, texto, color, desde) {
    const p = avance(t, desde, 0.35);
    if (p <= 0) return;
    c.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
    const w = c.measureText(texto).width + 28 + 6, h = 22 * 1.26 + 6 + 6;
    const x = TX + 18, y = TY + 18;
    c.save();
    c.globalAlpha = p;
    c.translate(x + w / 2, y + h / 2);
    c.rotate((-6 * Math.PI) / 180);
    const s = 1.8 - 0.8 * p;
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

function final(c, t, r, k, marcas) {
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
        const si = marcas.some((a) => a.k === i && a.tipo === 'si');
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
        const nEsc = cc.esc.length;
        let ex = cx - (nEsc * mini + (nEsc - 1) * 2) / 2;
        for (const e of cc.esc) {
            const im = imagenes.get(e.src)?.im;
            if (im) {
                const rr = Math.min(mini / im.naturalWidth, mini / im.naturalHeight);
                c.drawImage(im, ex + (mini - im.naturalWidth * rr) / 2, y + 12 + (mini - im.naturalHeight * rr) / 2, im.naturalWidth * rr, im.naturalHeight * rr);
            }
            ex += mini + 2;
        }
        const texto = si ? corto(cc.placa) : '¿ ? ?';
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

// t: segundo del video. marcas: las respuestas que ya cuentan (todas, o las ya marcadas en «Marcar escuchando»).
export function dibujarCarrera(c, t, r, marcas = r.aciertos) {
    if (!actual) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(actual.base, 0, 0);
    c.setTransform(EX, 0, 0, EY, 0, 0);
    const k = estiloDe(r.slug, { nombre: r.slug, colores: { principal: '#444', secundario: '#fff', letra: '#fff' } });
    c.save();
    c.beginPath();
    c.rect(TX, TY, TW, TH);
    c.clip();
    if (t >= r.final) {
        final(c, t, r, k, marcas);
        c.restore();
        return;
    }
    let i = 0;
    while (i + 1 < r.pasos.length && t >= r.pasos[i + 1]) i++;
    const cc = r.carreras[i];
    const desde = r.pasos[i];
    const resp = marcas.find((a) => a.k === i && t >= a.momento);
    figura(c, t, cc, resp);
    const z = resp?.tipo === 'si'
        ? { bg: k.placa, txt: k.placaTxt, sombra: k.placaSombra, texto: cc.placa, tam: cc.placa.length > 16 ? 28 : cc.placa.length > 12 ? 31 : 34, icono: false, anim: true, desde: resp.momento }
        : resp
            ? { bg: '#0b0b0b', txt: '#ffffff', sombra: k.acento, texto: 'DEJALO EN LOS COMENTARIOS', tam: 24, icono: true, anim: true, desde: resp.momento }
            : { bg: '#0b0b0b', txt: '#ffffff', sombra: k.acento, texto: '¿QUIÉN ES?', tam: 30, icono: false, anim: false };
    placa(c, t, z);
    escudos(c, t, cc, desde);
    if (resp?.tipo === 'si') sello(c, t, '¡ACERTÓ!', '#19e065', resp.momento);
    else if (resp?.tipo === 'tiempo') sello(c, t, '¡TIEMPO!', '#ffb020', resp.momento);
    if (r.seg && !resp) reloj(c, Math.max(0, r.seg - Math.floor(t - desde)), r.seg, k.acento);
    c.restore();
}
