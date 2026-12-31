// El cuadro de «El top» dibujado para el video limpio (1080 × 1080), a partir de una ronda guardada.
// Copia el cuadro que se graba en el juego (390 × 390 en pantalla, ver .top-cuadro en css/app.css y pintar() en
// js/top.js), escalado: el fondo del club oscurecido, el escudo, la placa con el título y la cuenta, la época y el
// reloj, y las filas. En la marca de cada acierto su fila se destapa con la barra del club y da un saltito (como en el
// juego); al terminar, los que faltaron aparecen en gris.
//
// La ronda trae: club { nombre, escudo, colores }, lista { cabecera, corta }, items: [{ corto, valor }], seg (el
// reloj, 0 si no hubo), fin (cuándo terminó, desde que arrancó) y aciertos: [{ i, momento }].

import { cargarImagen } from './limpio.js';
import { bezier, pintarFondo } from './svsq-video.js';
import { marcarFija } from './grafica-quieta.js';

const W = 390;
const E = 1080 / W;
const NEGRO = '#0b0b0b';
const easeOut = bezier(0, 0, 0.58, 1);
const TAN = Math.tan((10 * Math.PI) / 180);
const reloj = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;

const escudos = new Map(); // src → imagen
let base = null; // { clave, lienzo }: el fondo, que no cambia

export async function prepararTop(r) {
    try {
        await Promise.all([document.fonts?.load('28px Anton')]);
    } catch {
        /* sigue con las del sistema */
    }
    const src = r.club?.escudo;
    if (src && !escudos.has(src)) escudos.set(src, await cargarImagen(src).catch(() => null));
    const clave = `${r.club?.colores?.fondo}`;
    if (base?.clave === clave) return;
    const lienzo = document.createElement('canvas');
    lienzo.width = lienzo.height = 1080;
    const c = lienzo.getContext('2d');
    c.setTransform(E, 0, 0, E, 0, 0);
    c.fillStyle = NEGRO;
    c.fillRect(0, 0, W, W);
    pintarFondo(c, r.club?.colores?.fondo ?? '#333', 0, 0, W, W);
    const g = c.createLinearGradient(0, 0, 0, W);
    g.addColorStop(0, 'rgba(0,0,0,0.40)');
    g.addColorStop(1, 'rgba(0,0,0,0.52)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, W);
    base = { clave, lienzo: marcarFija(lienzo) }; // no cambia más (js/grafica-quieta.js)
}

// ---------- Texto ----------
// Anton con line-height 1: la línea mide lo que la letra y se centra; la base queda según la fuente.
function fuente(c, px) {
    c.font = `${px}px Anton, Impact, sans-serif`;
}
function base0(c, cy) {
    const m = c.measureText('H');
    const a = m.fontBoundingBoxAscent, d = m.fontBoundingBoxDescent;
    if (!Number.isFinite(a) || !Number.isFinite(d)) {
        c.textBaseline = 'middle';
        return cy;
    }
    c.textBaseline = 'alphabetic';
    return cy + (a - d) / 2;
}
// Con letter-spacing a mano (letra por letra), que el lienzo de Safari no tiene: como en CSS, el espacio va
// después de cada letra, también de la última.
function ancho(c, texto, esp) {
    let w = 0;
    for (const ch of texto) w += c.measureText(ch).width + esp;
    return w;
}
function escribir(c, texto, x, y, esp) {
    c.textAlign = 'left';
    for (const ch of texto) {
        c.fillText(ch, x, y);
        x += c.measureText(ch).width + esp;
    }
    return x;
}

// Un rectángulo inclinado como skewX(-10deg) alrededor de su centro.
function inclinado(c, x, y, w, h, color, sombra = null, d = 0) {
    const cy = y + h / 2;
    const forma = (dx, dy) => {
        c.beginPath();
        c.moveTo(x + dx + TAN * (cy - y - dy), y + dy);
        c.lineTo(x + dx + w + TAN * (cy - y - dy), y + dy);
        c.lineTo(x + dx + w - TAN * (y + dy + h - cy), y + dy + h);
        c.lineTo(x + dx - TAN * (y + dy + h - cy), y + dy + h);
        c.closePath();
    };
    if (sombra) {
        c.fillStyle = sombra;
        forma(d, d);
        c.fill();
    }
    c.fillStyle = color;
    forma(0, 0);
    c.fill();
}

// ---------- Dibujar ----------
// t: segundo de la ronda (0 = cuando arrancó). marcas: los aciertos que cuentan (en «Marcar escuchando», los ya
// marcados).
export function dibujarTop(c, t, r, marcas = r.aciertos) {
    const col = r.club?.colores ?? {};
    const n = r.items.length;
    const fin = t >= r.fin;
    const dichos = marcas.filter((a) => fin || a.momento <= t);
    const dicho = new Set(dichos.map((a) => a.i));
    const ultimo = fin ? null : dichos.reduce((u, a) => (!u || a.momento >= u.momento ? a : u), null);

    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (base) c.drawImage(base.lienzo, 0, 0, c.canvas.width, c.canvas.height);
    c.setTransform(c.canvas.width / W, 0, 0, c.canvas.height / W, 0, 0);
    const S = c.canvas.width / W;

    // El escudo, con su sombra.
    const im = escudos.get(r.club?.escudo);
    if (im) {
        const s = Math.min(70 / im.naturalWidth, 70 / im.naturalHeight);
        const w = im.naturalWidth * s, h = im.naturalHeight * s;
        c.save();
        c.shadowColor = 'rgba(0,0,0,0.45)';
        c.shadowOffsetY = 3 * S;
        c.shadowBlur = 5 * S;
        c.drawImage(im, 10 + (70 - w) / 2, 8 + (70 - h) / 2, w, h);
        c.restore();
    }

    // La placa: el título a la izquierda y la cuenta a la derecha.
    inclinado(c, 90, 12, 286, 40, NEGRO, col.sombra, 5);
    c.fillStyle = '#fff';
    fuente(c, 28);
    escribir(c, r.lista?.cabecera ?? '', 104, base0(c, 32), 1.5);
    fuente(c, 24);
    const y = base0(c, 32);
    const resto = `/${n}`;
    const wResto = ancho(c, resto, 0), wCuenta = ancho(c, String(dichos.length), 0);
    c.fillStyle = '#fff';
    escribir(c, String(dichos.length), 362 - wResto - wCuenta, y, 0);
    c.fillStyle = col.acento ?? '#fff';
    escribir(c, resto, 362 - wResto, y, 0);

    // La época (izquierda) y el reloj (derecha).
    fuente(c, 14);
    const epoca = r.lista?.corta ?? '';
    const wEpoca = ancho(c, epoca, 1) + 20;
    inclinado(c, 96, 58, wEpoca, 22, col.tira ?? '#fff', col.sombraTira ?? NEGRO, 3);
    c.fillStyle = col.tiraTxt ?? NEGRO;
    escribir(c, epoca, 106, base0(c, 69), 1);
    let pildora = null;
    if (fin) pildora = { texto: 'TERMINÓ', fondo: '#19e065', letra: NEGRO };
    else if (r.seg) {
        const quedan = Math.max(0, r.seg - Math.max(0, Math.floor(t)));
        pildora = { texto: reloj(quedan), fondo: quedan <= 15 ? '#ff4757' : NEGRO, letra: '#fff' };
    }
    if (pildora) {
        fuente(c, 15);
        const w = ancho(c, pildora.texto, 1) + 20;
        inclinado(c, 370 - w, 58, w, 22, pildora.fondo);
        c.fillStyle = pildora.letra;
        escribir(c, pildora.texto, 380 - w, base0(c, 69), 1);
    }

    // Las filas.
    const max = Math.max(...r.items.map((x) => x.valor));
    const alto = Math.min(n <= 5 ? 52 : n <= 7 ? 46 : 40, Math.floor((W - 92 - 12 - (n - 1) * 4) / n));
    const letra = n <= 5 ? 24 : n <= 8 ? 20 : 15;
    const hueco = n > 1 ? (286 - n * alto) / (n - 1) : 0;
    r.items.forEach((x, i) => {
        const fy = 92 + i * (alto + hueco);
        const visto = dicho.has(i) || fin;
        // El número.
        c.fillStyle = NEGRO;
        c.fillRect(12, fy, alto, alto);
        fuente(c, letra);
        c.fillStyle = '#fff';
        const num = String(i + 1);
        escribir(c, num, 12 + (alto - ancho(c, num, 0)) / 2, base0(c, fy + alto / 2), 0);
        // La pista, con el saltito del último que acertó (de 1,06 a 1 en medio segundo).
        const px = 12 + alto + 6, pw = 366 - alto - 6;
        c.save();
        if (ultimo && ultimo.i === i && t - ultimo.momento < 0.5) {
            const k = 1.06 - 0.06 * easeOut((t - ultimo.momento) / 0.5);
            c.translate(px + pw / 2, fy + alto / 2);
            c.scale(k, k);
            c.translate(-(px + pw / 2), -(fy + alto / 2));
        }
        c.save();
        c.shadowColor = 'rgba(0,0,0,0.18)';
        c.shadowOffsetY = 2 * S;
        c.shadowBlur = 6 * S;
        c.fillStyle = col.pista ?? '#f3f3f3';
        c.fillRect(px, fy, pw, alto);
        c.restore();
        c.beginPath();
        c.rect(px, fy, pw, alto);
        c.clip();
        if (visto) {
            c.fillStyle = dicho.has(i) ? col.barra ?? '#333' : '#9a9a9a';
            c.fillRect(px, fy, (pw * Math.max(38, Math.round((x.valor / max) * 100))) / 100, alto);
        }
        fuente(c, letra);
        const yb = base0(c, fy + alto / 2);
        c.fillStyle = visto ? '#fff' : col.pregunta ?? 'rgba(11,11,11,0.35)';
        escribir(c, visto ? x.corto : '?', px + 8, yb, 0.5);
        if (visto) {
            const v = String(x.valor);
            const wv = ancho(c, v, 0) + 16;
            c.fillStyle = NEGRO;
            c.fillRect(px + pw - wv, fy, wv, alto);
            c.fillStyle = '#fff';
            escribir(c, v, px + pw - wv + 8, yb, 0);
        }
        c.restore();
    });
    c.restore();
}
