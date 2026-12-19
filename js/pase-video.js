// El tablero de «Adivinar la transferencia» (PF, 19/12/2026), dibujado para el video limpio (1920 × 1080) y para la
// cancha. Es un juego de ediciones como «¿Qué equipo falta?» (mismo fondo, marco, colores, transiciones, placa y reloj:
// ver dibujarTablero en js/falta-video.js), con su motor propio: el jugador va como silueta negra con la placa sin el
// nombre («———», como en «Adivinar el jugador por su carrera», js/quien-video.js), y abajo el pase: el escudo del club
// de donde salió, una flecha negra gruesa y el escudo del club al que fue. Encima de la flecha, lo que se pagó
// («€45.000.000») o «LIBRE»; debajo, el año (si se escribió), que sigue en la gráfica del ACERTÓ. Con ACERTÓ, la silueta
// se vuelve la foto y la placa dice el nombre; si no sabe, «DEJALO EN LOS COMENTARIOS».
//
// La ronda es la de falta con juego: 'pase'; cada carrera trae esc: [de dónde salió, adónde fue], monto y anio.

import { prepararFalta, dibujarTablero, pasosDe, cajaDeFoto, piezas as P } from './falta-video.js';
import { figuraOculta, placaOculta, selloYReloj } from './quien-video.js';

export const prepararPase = (r) => prepararFalta(r);

// ---------- Medidas (en el tablero de 694 × 390) ----------
const ESCUDO = 112; // el lado de cada escudo
const SEPARA = 178; // del centro del tablero al centro de cada escudo
const FLECHA = 92; // media flecha
// La fila del pase, con el mismo aire arriba (hasta la placa del nombre, con su sombra) que abajo (hasta el borde de la
// gráfica): PF, 19/12/2026. La placa (alto 44, sombra 5) termina en TY + 190 − SUBE_PLACA + 22 + 5.
const SUBE_PLACA = 18; // cuánto más arriba va la placa del nombre
const ACHICA = (190 - SUBE_PLACA) / 190; // la foto, para que siga apoyada en la placa
const FIN_PLACA = 190 - SUBE_PLACA + 22 + 5;
const FILA = P.TY + FIN_PLACA + (P.TH - FIN_PLACA - ESCUDO) / 2; // arriba de los escudos (y del monto)
const MEDIO = FILA + ESCUDO / 2; // la altura de la flecha
const CX = P.TX + P.TW / 2;
export const MONTO_MAX = 236; // lo más ancho que puede ser el monto (se achica si no entra)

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
// La flecha negra gruesa, que crece de izquierda a derecha: un trazo con las puntas redondeadas y la punta abierta,
// como en las gráficas de Canva de PF (19/12/2026).
function flecha(c, t, desde) {
    const p = P.easeOut((t - desde) / 0.35);
    if (p <= 0) return;
    const x0 = CX - FLECHA + 5, largo = (2 * FLECHA - 10) * p;
    const punta = Math.min(18, largo * 0.5);
    c.save();
    c.strokeStyle = '#0b0b0b';
    c.lineWidth = 9;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(x0, MEDIO);
    c.lineTo(x0 + largo, MEDIO);
    c.moveTo(x0 + largo - punta, MEDIO - punta);
    c.lineTo(x0 + largo, MEDIO);
    c.lineTo(x0 + largo - punta, MEDIO + punta);
    c.stroke();
    c.restore();
}
// El texto del monto y del año: blanco, bien grueso, con un brillo oscuro y suave alrededor (no un contorno duro), como
// en Canva; el signo de la moneda, más finito. `partes`: [texto, peso] en orden. Centrado en cx, con las mayúsculas
// centradas en cy; entra creciendo un poco.
function brillante(c, partes, cx, cy, tam, p) {
    if (p <= 0 || !partes.some(([t]) => t)) return;
    const fuente = (peso) => `${peso} ${tam}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const anchos = partes.map(([t, peso]) => {
        c.font = fuente(peso);
        return c.measureText(t).width;
    });
    const total = anchos.reduce((a, b) => a + b, 0);
    c.save();
    c.globalAlpha *= p;
    c.translate(cx, cy);
    const s = 1.2 - 0.2 * p;
    c.scale(s, s);
    c.font = fuente(800);
    const y = c.measureText('H').actualBoundingBoxAscent / 2;
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.fillStyle = '#ffffff';
    // El brillo, en dos pasadas (una ancha y otra más pegada) para que se note sobre los fondos claros.
    for (const [blur, alfa] of [[14, 0.55], [5, 0.7]]) {
        c.shadowColor = `rgba(0,0,0,${alfa})`;
        c.shadowBlur = blur * P.EY;
        let x = -total / 2;
        partes.forEach(([t, peso], k) => {
            c.font = fuente(peso);
            c.fillText(t, x, y);
            x += anchos[k];
        });
    }
    c.restore();
}
// El monto en partes: el signo de la moneda (€, US$, $…) finito y el número grueso. «LIBRE», todo grueso.
function partesMonto(texto) {
    const m = texto.match(/^([^\d]*?)\s*(\d[\d.,]*\s*\S*)$/);
    return m && m[1] ? [[m[1], 400], [m[2], 800]] : [[texto, 800]];
}
// La letra del monto: 36 (el número, como en Canva), más chica si no entra entre los escudos.
function tamMonto(c, partes) {
    let ancho = 0;
    for (const [t, peso] of partes) {
        c.font = `${peso} 36px "Plus Jakarta Sans", system-ui, sans-serif`;
        ancho += c.measureText(t).width;
    }
    return ancho > MONTO_MAX ? Math.max(18, Math.floor((36 * MONTO_MAX) / ancho)) : 36;
}
// El pase: los dos escudos, la flecha, el monto y el año. `comienzos`: cuándo entra cada pieza (en el barrido, cuando
// la franja le pasa por encima); si no, de a una desde que aparece.
function fila(c, t, cc, desde, comienzos) {
    const [de, a] = cc.esc;
    const cuando = comienzos ?? [desde + 0.1, desde + 0.25, desde + 0.4, desde + 0.55];
    if (de) escudo(c, t, de.src, CX - SEPARA, cuando[0]);
    flecha(c, t, cuando[1]);
    if (a) escudo(c, t, a.src, CX + SEPARA, cuando[2]);
    const partes = partesMonto(textoMonto(cc.monto));
    brillante(c, partes, CX, MEDIO - 43, tamMonto(c, partes), P.avance(t, cuando[3], 0.35));
    brillante(c, [[String(cc.anio ?? '').trim(), 800]], CX, MEDIO + 41, 28, P.avance(t, cuando[1] + 0.2, 0.35));
}
function comienzos(r, i) {
    const p = pasosDe(r)[i];
    return [CX - SEPARA - ESCUDO / 2, CX - FLECHA, CX + SEPARA - ESCUDO / 2, CX - 60].map((x) => p + P.pasaBarrido(x + 8, MEDIO));
}
function tarjeta(c, t, r, k, i, marcas) {
    const cc = r.carreras[i];
    const desde = P.entraDesde(r, i);
    const resp = marcas.find((a) => a.k === i && t >= a.momento);
    // La placa del nombre, más arriba que en las otras gráficas (PF, 19/12/2026: que abajo no quede todo apretado), y
    // la foto apenas más chica para seguir apoyada en ella.
    c.save();
    c.translate(CX, P.TY);
    c.scale(ACHICA, ACHICA);
    c.translate(-CX, -P.TY);
    figuraOculta(c, cc, t, resp);
    c.restore();
    c.save();
    c.translate(0, -SUBE_PLACA);
    placaOculta(c, t, cc, k, resp);
    c.restore();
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
// La caja de la foto en este tablero (más chica, ver ACHICA), para marcarla y tocarla en las vistas previas.
export function cajaDeFotoPase(cc) {
    const k = cajaDeFoto(cc);
    return k ? { ...k, x: CX + (k.x - CX) * ACHICA, y: P.TY + (k.y - P.TY) * ACHICA, w: k.w * ACHICA, h: k.h * ACHICA } : null;
}
export function marcarFotoPase(c, cc) {
    const k = cajaDeFotoPase(cc);
    if (!k) return;
    c.save();
    c.setTransform(c.canvas.width / P.W, 0, 0, c.canvas.height / P.H, 0, 0);
    c.strokeStyle = '#19e065';
    c.lineWidth = 2.5;
    c.setLineDash([8, 5]);
    c.strokeRect(k.x - 2, k.y - 2, k.w + 4, k.h + 4);
    c.restore();
}
export const dibujarPase = (c, t, r, marcas = r.aciertos) => dibujarTablero(c, t, r, marcas, PASE);
