// El tablero de «Los últimos 7 campeones» dibujado en un lienzo de 1920 × 1080, para el video limpio.
// Copia el 16:9 del juego (694 × 390 en pantalla, ver .video-campeones en css/app.css), escalado.
// Dibuja los casilleros que se le pasan (los que quedaron guardados en la ronda): así una ronda vieja sale igual
// aunque después cambie la lista.

import { CAMPEONES } from './listas.js';
import { quietoAsi } from './nitidez.js';
import { cargarImagen, enGris, rebote } from './limpio.js';
import { marcarFija } from './grafica-quieta.js';

const W = 694;
const H = 390;
const EX = 1920 / W;
const EY = 1080 / H;
const CELESTE = '#75aadb';
const INCLINA = Math.tan((10 * Math.PI) / 180);

let preparado = null;
const escudos = new Map(); // dirección → { im, gris }

// Carga las letras, la foto y los escudos de `items`, y deja armado lo que no cambia (fondo, oscurecido y borde).
export async function prepararTablero(items = CAMPEONES.items) {
    const faltan = [...new Set(items.map((x) => x.escudo))].filter((src) => !escudos.has(src));
    await Promise.all(faltan.map(async (src) => {
        const im = await cargarImagen(src);
        escudos.set(src, { im, gris: quietoAsi(enGris(im)) });
    }));
    if (preparado) return preparado;
    try {
        await Promise.all([document.fonts?.load('40px Anton'), document.fonts?.load('800 10px "Plus Jakarta Sans"')]);
    } catch {
        /* sigue con las del sistema */
    }
    const fondo = await cargarImagen('img/campeones/fondo.webp');
    const base = document.createElement('canvas');
    base.width = 1920;
    base.height = 1080;
    const b = base.getContext('2d');
    b.scale(EX, EY);
    b.fillStyle = '#070b14';
    b.fillRect(0, 0, W, H);
    if (fondo) {
        const k = Math.max(W / fondo.naturalWidth, H / fondo.naturalHeight);
        const w = fondo.naturalWidth * k;
        const h = fondo.naturalHeight * k;
        b.drawImage(fondo, (W - w) / 2, (H - h) / 2, w, h);
    }
    const oscuro = b.createLinearGradient(0, 0, 0, H);
    oscuro.addColorStop(0, 'rgba(0,0,0,0.55)');
    oscuro.addColorStop(0.45, 'rgba(0,0,0,0.62)');
    oscuro.addColorStop(1, 'rgba(0,0,0,0.82)');
    b.fillStyle = oscuro;
    b.fillRect(0, 0, W, H);
    // El borde: celeste arriba y abajo; a los costados, celeste, blanco y celeste.
    const B = 7;
    const costado = b.createLinearGradient(0, 0, 0, H);
    costado.addColorStop(0, CELESTE);
    costado.addColorStop(0.334, CELESTE);
    costado.addColorStop(0.334, '#fff');
    costado.addColorStop(0.666, '#fff');
    costado.addColorStop(0.666, CELESTE);
    costado.addColorStop(1, CELESTE);
    b.fillStyle = costado;
    b.fillRect(0, B, B, H - 2 * B);
    b.fillRect(W - B, B, B, H - 2 * B);
    b.fillStyle = CELESTE;
    b.fillRect(0, 0, W, B);
    b.fillRect(0, H - B, W, B);
    preparado = { base: marcarFija(base) }; // no cambia más: la gráfica quieta la puede dar por igual (js/grafica-quieta.js)
    return preparado;
}

function redondeado(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
}

// Un paralelogramo inclinado como los skewX(-10deg) del CSS.
function inclinado(c, x0, x1, y, h, color) {
    const d = (INCLINA * h) / 2;
    c.beginPath();
    c.moveTo(x0 + d, y);
    c.lineTo(x1 + d, y);
    c.lineTo(x1 - d, y + h);
    c.lineTo(x0 - d, y + h);
    c.closePath();
    c.fillStyle = color;
    c.fill();
}

// centrado: y es el centro de las mayúsculas (sin contar los acentos), como en una placa del juego. Si no, y es la
// línea media de la letra.
function texto(c, t, x, y, { fuente, color, espacio = 0, centrado = false }) {
    c.font = fuente;
    c.fillStyle = color;
    c.textAlign = 'center';
    c.textBaseline = centrado ? 'alphabetic' : 'middle';
    const base = centrado ? y + c.measureText('H').actualBoundingBoxAscent / 2 : y;
    if ('letterSpacing' in c) c.letterSpacing = `${espacio}px`;
    c.fillText(t, x + ('letterSpacing' in c ? espacio / 2 : 0), base);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
}

const reloj = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// t: segundo del video. aciertos: [{ i, momento }]. fin: segundo en que terminó la ronda. seg: el reloj (0 = sin).
// Antes, prepararTablero(items) (si no, dibuja sin escudos).
export function dibujarTablero(c, t, { items = CAMPEONES.items, aciertos, fin, seg }) {
    if (!preparado) return;
    const { base } = preparado;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(base, 0, 0);
    c.setTransform(EX, 0, 0, EY, 0, 0);
    const termino = t >= fin;

    // Arriba: el título y, si se juega con reloj, el tiempo.
    let x1 = W - 28;
    if (seg && !termino) {
        const queda = Math.max(0, seg - Math.floor(t));
        c.font = '26px Anton, Impact, sans-serif';
        const ancho = c.measureText('0:00').width + 24 + 2;
        inclinado(c, x1 - ancho, x1, 22, 52, queda <= 10 ? '#ff4757' : '#0b0b0b');
        texto(c, reloj(queda), x1 - ancho / 2, 22 + 26, { fuente: '26px Anton, Impact, sans-serif', color: '#fff', espacio: 1, centrado: true });
        x1 -= ancho + 12;
    }
    inclinado(c, 28 + 5, x1 + 5, 22 + 5, 52, CELESTE);
    inclinado(c, 28, x1, 22, 52, '#fff');
    texto(c, 'LOS ÚLTIMOS 7 CAMPEONES', (28 + x1) / 2, 22 + 26, { fuente: '40px Anton, Impact, sans-serif', color: '#0b0b0b', espacio: 2, centrado: true });

    // Los 7 casilleros.
    const w = (W - 50 - 6 * 8) / 7;
    const y = 100;
    const h = H - 100 - 27;
    items.forEach((x, i) => {
        const cx = 25 + i * (w + 8);
        const acierto = aciertos.find((a) => a.i === i && a.momento <= t);
        const visto = !!acierto || termino;
        const falto = !acierto && termino;
        c.save();
        redondeado(c, cx, y, w, h, 10);
        c.fillStyle = visto ? 'rgba(20,28,44,0.7)' : 'rgba(8,12,20,0.55)';
        c.fill();
        c.clip();
        const largo = x.torneo.length > 10;
        texto(c, x.torneo, cx + w / 2, y + 1 + 10 + 7, {
            fuente: `800 ${largo ? 8.5 : 10}px "Plus Jakarta Sans", system-ui, sans-serif`, color: CELESTE, espacio: largo ? 0 : 0.3
        });
        texto(c, String(x.anio), cx + w / 2, y + 1 + 10 + 14 + 4 + 15, { fuente: '30px Anton, Impact, sans-serif', color: '#fff' });
        const banda = y + h - 1 - 34;
        const medio = (y + 1 + 10 + 14 + 4 + 30 + banda) / 2;
        if (visto) {
            const im = escudos.get(x.escudo)?.[falto ? 'gris' : 'im'];
            if (im) {
                const iw = im.naturalWidth || im.width;
                const ih = im.naturalHeight || im.height;
                const k = (74 / Math.max(iw, ih)) * (acierto && !termino ? rebote((t - acierto.momento) / 0.22) : 1);
                c.save();
                c.globalAlpha = falto ? 0.45 : 1;
                c.shadowColor = 'rgba(0,0,0,0.5)';
                c.shadowBlur = 8 * EX;
                c.shadowOffsetY = 4 * EY;
                c.drawImage(im, cx + w / 2 - (iw * k) / 2, medio - (ih * k) / 2, iw * k, ih * k);
                c.restore();
            }
        } else {
            c.beginPath();
            c.arc(cx + w / 2, medio, 30, 0, Math.PI * 2);
            c.setLineDash([5, 4]);
            c.lineWidth = 2;
            c.strokeStyle = 'rgba(255,255,255,0.3)';
            c.stroke();
            c.setLineDash([]);
            texto(c, '?', cx + w / 2, medio + 1, { fuente: '32px Anton, Impact, sans-serif', color: 'rgba(255,255,255,0.35)' });
        }
        c.fillStyle = visto ? (falto ? '#5d6470' : x.color) : 'rgba(255,255,255,0.08)';
        c.fillRect(cx, banda, w, 34 + 1);
        if (visto) texto(c, x.corto, cx + w / 2, banda + 17 + 1, { fuente: '15px Anton, Impact, sans-serif', color: '#fff', espacio: 0.5 });
        c.restore();
        redondeado(c, cx + 0.5, y + 0.5, w - 1, h - 1, 10);
        c.lineWidth = 1;
        c.strokeStyle = visto ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.18)';
        c.stroke();
    });
}
