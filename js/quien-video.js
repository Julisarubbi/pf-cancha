// El tablero de «Adivinar el jugador por su carrera» (PF, 19/12/2026), dibujado para el video limpio (1920 × 1080) y
// para la cancha. Es un juego de ediciones como «¿Qué equipo falta?» (mismo fondo, marco, colores, transiciones, placa
// y reloj: ver dibujarTablero en js/falta-video.js), con su motor propio: acá la pregunta es el jugador. Su foto va como
// silueta negra y la placa sin el nombre («———»); los escudos de la carrera, con sus años, se ven desde el principio.
// Con ACERTÓ, la silueta se vuelve la foto y la placa dice el nombre; si no sabe (o se acaba el tiempo), queda la
// silueta y «DEJALO EN LOS COMENTARIOS».
//
// La ronda es la de falta (js/falta-video.js) con juego: 'quien' y las carreras sin `falta`.

import { prepararFalta, dibujarTablero, pasosDe, piezas as P } from './falta-video.js';

export const prepararQuien = (r) => prepararFalta(r);

// ---------- La silueta ----------
// La foto (un PNG sin fondo) pintada de negro, una vez por foto.
const siluetas = new Map();
function silueta(im) {
    if (siluetas.has(im)) return siluetas.get(im);
    const s = document.createElement('canvas');
    s.width = im.naturalWidth;
    s.height = im.naturalHeight;
    const x = s.getContext('2d');
    x.drawImage(im, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = '#0b0b0b';
    x.fillRect(0, 0, s.width, s.height);
    siluetas.set(im, s);
    while (siluetas.size > 40) siluetas.delete(siluetas.keys().next().value);
    return s;
}
// La foto del jugador: negra hasta que acierta; ahí la foto aparece encima de la silueta con un brillo blanco que se
// apaga (como el escudo que entra en falta). También la usa «Adivinar la transferencia».
export function figuraOculta(c, cc, t, resp) {
    const im = P.imagenDe(cc.foto);
    if (!im) return;
    const k = P.cajaFoto(im.naturalWidth, im.naturalHeight, cc.mover);
    const acerto = resp?.tipo === 'si';
    const q = acerto ? P.easeOut((t - resp.momento) / 0.35) : 0;
    if (q < 1) c.drawImage(silueta(im), k.x, k.y, k.w, k.h);
    if (q > 0) {
        const brillo = Math.max(0, 1 - (t - resp.momento) / 0.9);
        c.save();
        c.globalAlpha *= q;
        if (brillo > 0) {
            c.shadowColor = `rgba(255,255,255,${0.95 * brillo})`;
            c.shadowBlur = 26 * brillo * P.EY;
        }
        c.drawImage(im, k.x, k.y, k.w, k.h);
        c.restore();
    }
}
// La placa: «———» hasta que acierta (ahí entra el nombre); si no sabe, «DEJALO EN LOS COMENTARIOS».
export const SIN_NOMBRE = '———';
export function placaOculta(c, t, cc, k, resp) {
    const tam = (texto) => (texto.length > 16 ? 28 : texto.length > 12 ? 31 : 34);
    if (resp && resp.tipo !== 'si') return P.placa(c, t, { bg: '#0b0b0b', txt: '#ffffff', sombra: k.acento, texto: 'DEJALO EN LOS COMENTARIOS', tam: 24, icono: true, anim: true, desde: resp.momento });
    if (resp?.tipo === 'si') return P.placa(c, t, { bg: k.placa, txt: k.placaTxt, sombra: k.placaSombra, texto: cc.placa, tam: tam(cc.placa), icono: false, anim: true, desde: resp.momento });
    P.placa(c, t, { bg: k.placa, txt: k.placaTxt, sombra: k.placaSombra, texto: SIN_NOMBRE, tam: 34, icono: false, anim: false });
}
export function selloYReloj(c, t, r, k, i, resp, desde, pasos) {
    if (resp?.tipo === 'si') P.sello(c, t, '¡ACERTÓ!', '#19e065', resp.momento);
    else if (resp?.tipo === 'tiempo') P.sello(c, t, '¡TIEMPO!', '#ffb020', resp.momento);
    if (r.seg && !resp && t >= desde) P.reloj(c, Math.max(0, r.seg - Math.floor(t - pasos[i])), r.seg, k.acento);
}

// ---------- Las piezas de este motor ----------
// Cuándo entra cada escudo en el barrido: cuando la franja le pasa por encima (como en falta).
function comienzos(r, i, n, pasos) {
    const anchoFila = n * 104 + (n - 1) * 30;
    const x0 = P.TX + P.TW / 2 - anchoFila / 2, y = P.TY + P.FILA_Y + 49;
    return Array.from({ length: n }, (_, j) => pasos[i] + P.pasaBarrido(x0 + j * 134 + 8, y));
}
function tarjeta(c, t, r, k, i, marcas, pasos) {
    const cc = r.carreras[i];
    const desde = P.entraDesde(r, i);
    const resp = marcas.find((a) => a.k === i && t >= a.momento);
    figuraOculta(c, cc, t, resp);
    placaOculta(c, t, cc, k, resp);
    // La carrera entera a la vista (sin escudo tapado), con los escudos entrando de a uno.
    P.escudos(c, t, { ...cc, falta: null }, desde, resp, P.transicionDe(r) === 'barrido' && i > 0 ? comienzos(r, i, cc.esc.length, pasos) : null);
    selloYReloj(c, t, r, k, i, resp, desde, pasos);
}
// En el resultado, cada tarjeta: los escudos y el nombre si lo sacó; si no, «?» (que lo dejen en los comentarios).
function minis(c, cc, si, cx, y, mini) {
    const n = cc.esc.length;
    let ex = cx - (n * mini + (n - 1) * 2) / 2;
    for (const e of cc.esc) {
        const im = P.imagenDe(e.src);
        if (im) {
            const rr = Math.min(mini / im.naturalWidth, mini / im.naturalHeight);
            c.drawImage(im, ex + (mini - im.naturalWidth * rr) / 2, y + 12 + (mini - im.naturalHeight * rr) / 2, im.naturalWidth * rr, im.naturalHeight * rr);
        }
        ex += mini + 2;
    }
}
const QUIEN = {
    tarjeta: (c, t, r, k, i, marcas) => tarjeta(c, t, r, k, i, marcas, pasosDe(r)),
    final: (c, t, r, k, marcas) => P.finalCon(c, t, r, k, marcas, { minis, texto: (cc, si) => (si ? P.corto(cc.placa) : '?') })
};
export const dibujarQuien = (c, t, r, marcas = r.aciertos) => dibujarTablero(c, t, r, marcas, QUIEN);
