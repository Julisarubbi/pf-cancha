// El tablero de «Adivinar la transferencia» (PF, 19/12/2026), dibujado para el video limpio (1920 × 1080) y para la
// cancha. Es un juego de ediciones como «¿Qué equipo falta?» (mismo fondo, marco, colores, transiciones, placa y reloj:
// ver dibujarTablero en js/falta-video.js), con su motor propio: el jugador va como silueta negra con la placa sin el
// nombre («———», como en «Adivinar el jugador por su carrera», js/quien-video.js), y abajo el pase: el escudo del club
// de donde salió, una flecha negra gruesa y el escudo del club al que fue. Encima de la flecha, lo que se pagó
// («€45.000.000») o «LIBRE»; debajo, el año (si se escribió), que sigue en la gráfica del ACERTÓ. Con ACERTÓ, la silueta
// se vuelve la foto y la placa dice el nombre; si no sabe, «DEJALO EN LOS COMENTARIOS».
//
// La ronda es la de falta con juego: 'pase'; cada carrera trae esc: [de dónde salió, adónde fue], monto y anio.

import { prepararFalta, dibujarTablero, pasosDe, piezas as P } from './falta-video.js';
import { figuraOculta, placaOculta, selloYReloj } from './quien-video.js';

export const prepararPase = (r) => prepararFalta(r);

// ---------- Medidas (en el tablero de 694 × 390) ----------
const ESCUDO = 112; // el lado de cada escudo
const SEPARA = 178; // del centro del tablero al centro de cada escudo
const FLECHA = 92; // media flecha
const FILA = P.TY + 232; // arriba de los escudos
const MEDIO = FILA + ESCUDO / 2; // la altura de la flecha
const CX = P.TX + P.TW / 2;
export const MONTO_MAX = 220; // lo más ancho que puede ser el monto (se achica si no entra)

// El monto como va escrito: «LIBRE», o el número con sus puntos y el signo que haya puesto PF («€45.000.000»).
export function textoMonto(m) {
    const t = String(m ?? '').trim();
    if (!t) return '';
    if (/^libre$/i.test(t)) return 'LIBRE';
    return t.toUpperCase();
}

function escudo(c, t, src, cx, desde, brillo = 0) {
    const p = P.avance(t, desde, 0.35);
    if (p <= 0) return;
    const im = P.imagenDe(src);
    if (!im) return;
    c.save();
    c.globalAlpha *= p;
    const cy = FILA + ESCUDO / 2;
    c.translate(cx, cy + 14 * (1 - p));
    const s = 0.7 + 0.3 * p;
    c.scale(s, s);
    const r = Math.min(ESCUDO / im.naturalWidth, ESCUDO / im.naturalHeight);
    const dw = im.naturalWidth * r, dh = im.naturalHeight * r;
    c.shadowColor = 'rgba(0,0,0,0.35)';
    c.shadowOffsetY = 3 * P.EY;
    c.shadowBlur = 4 * P.EY;
    c.drawImage(im, -dw / 2, -dh / 2, dw, dh);
    c.restore();
}
// La flecha negra gruesa, que crece de izquierda a derecha.
function flecha(c, t, desde) {
    const p = P.easeOut((t - desde) / 0.35);
    if (p <= 0) return;
    const x0 = CX - FLECHA, largo = 2 * FLECHA * p;
    const punta = Math.min(26, largo), alto = 7, ala = 19;
    c.save();
    c.fillStyle = '#0b0b0b';
    c.beginPath();
    c.moveTo(x0, MEDIO - alto);
    c.lineTo(x0 + largo - punta, MEDIO - alto);
    c.lineTo(x0 + largo - punta, MEDIO - ala);
    c.lineTo(x0 + largo, MEDIO);
    c.lineTo(x0 + largo - punta, MEDIO + ala);
    c.lineTo(x0 + largo - punta, MEDIO + alto);
    c.lineTo(x0, MEDIO + alto);
    c.closePath();
    c.lineJoin = 'round';
    c.strokeStyle = '#ffffff';
    c.lineWidth = 3;
    c.stroke();
    c.fill();
    c.restore();
}
// Un texto blanco con contorno negro, centrado en cx con sus mayúsculas centradas en cy (como los años de falta).
function contorneado(c, texto, cx, cy, fuente, grosor, espacio, p) {
    if (p <= 0 || !texto) return;
    c.save();
    c.globalAlpha *= p;
    c.translate(cx, cy);
    const s = 1.25 - 0.25 * p;
    c.scale(s, s);
    c.font = fuente;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    P.conEspacio(c, espacio);
    const y = c.measureText('H').actualBoundingBoxAscent / 2;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.lineWidth = grosor;
    c.strokeStyle = '#000';
    c.strokeText(texto, espacio / 2, y);
    c.fillStyle = '#fff';
    c.fillText(texto, espacio / 2, y);
    P.conEspacio(c, 0);
    c.restore();
}
// La fuente del monto: Anton de 34, más chica si no entra.
function fuenteMonto(c, texto) {
    let tam = 34;
    c.font = `${tam}px Anton, Impact, sans-serif`;
    const w = P.anchoTexto(c, texto, 1);
    if (w > MONTO_MAX) tam = Math.max(18, Math.floor((tam * MONTO_MAX) / w));
    return `${tam}px Anton, Impact, sans-serif`;
}
// El pase: los dos escudos, la flecha, el monto y el año. `comienzos`: cuándo entra cada pieza (en el barrido, cuando
// la franja le pasa por encima); si no, de a una desde que aparece.
function fila(c, t, cc, desde, comienzos) {
    const [de, a] = cc.esc;
    const cuando = comienzos ?? [desde + 0.1, desde + 0.25, desde + 0.4, desde + 0.55];
    if (de) escudo(c, t, de.src, CX - SEPARA, cuando[0]);
    flecha(c, t, cuando[1]);
    if (a) escudo(c, t, a.src, CX + SEPARA, cuando[2]);
    const monto = textoMonto(cc.monto);
    contorneado(c, monto, CX, MEDIO - 34, fuenteMonto(c, monto), 6, 1, P.avance(t, cuando[3], 0.35));
    contorneado(c, String(cc.anio ?? '').trim(), CX, MEDIO + 34, '800 20px "Plus Jakarta Sans", system-ui, sans-serif', 4, -0.2, P.avance(t, cuando[1] + 0.2, 0.35));
}
function comienzos(r, i) {
    const p = pasosDe(r)[i];
    return [CX - SEPARA - ESCUDO / 2, CX - FLECHA, CX + SEPARA - ESCUDO / 2, CX - 60].map((x) => p + P.pasaBarrido(x + 8, MEDIO));
}
function tarjeta(c, t, r, k, i, marcas) {
    const cc = r.carreras[i];
    const desde = P.entraDesde(r, i);
    const resp = marcas.find((a) => a.k === i && t >= a.momento);
    figuraOculta(c, cc, t, resp);
    placaOculta(c, t, cc, k, resp);
    fila(c, t, cc, desde, P.transicionDe(r) === 'barrido' && i > 0 ? comienzos(r, i) : null);
    selloYReloj(c, t, r, k, i, resp, desde, pasosDe(r));
}
// En el resultado, cada tarjeta: los dos escudos con una flechita, y el nombre si lo sacó (si no, «?»).
function minis(c, cc, si, cx, y, mini) {
    const ancho = mini * 2 + 22;
    const x0 = cx - ancho / 2;
    cc.esc.slice(0, 2).forEach((e, j) => {
        const im = P.imagenDe(e.src);
        if (!im) return;
        const rr = Math.min(mini / im.naturalWidth, mini / im.naturalHeight);
        const ex = x0 + j * (mini + 22);
        c.drawImage(im, ex + (mini - im.naturalWidth * rr) / 2, y + 12 + (mini - im.naturalHeight * rr) / 2, im.naturalWidth * rr, im.naturalHeight * rr);
    });
    const my = y + 12 + mini / 2;
    c.save();
    c.strokeStyle = '#0b0b0b';
    c.lineWidth = 2.6;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(cx - 6, my);
    c.lineTo(cx + 6, my);
    c.moveTo(cx + 2, my - 4);
    c.lineTo(cx + 6, my);
    c.lineTo(cx + 2, my + 4);
    c.stroke();
    c.restore();
}
const PASE = {
    tarjeta,
    final: (c, t, r, k, marcas) => P.finalCon(c, t, r, k, marcas, { minis, texto: (cc, si) => (si ? P.corto(cc.placa) : '?') })
};
export const dibujarPase = (c, t, r, marcas = r.aciertos) => dibujarTablero(c, t, r, marcas, PASE);
