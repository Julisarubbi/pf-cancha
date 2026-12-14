// El motor común de los formatos con fondo magenta (ver docs/formatos-magenta.md). Todo se piensa en 1080 × 1920 y se
// dibuja multiplicado por la escala S del lienzo (1 para la vista previa, 2 para el video en 4K). Lo probado en
// CapCut el 13/12/2026: escudos con el borde preparado para el magenta, sombra solo sobre la placa, curvas y tiempos.

import { cargarImagen } from './limpio.js';
import { colorPalabra } from './placas.js';

export const MAGENTA = '#FF00FF';
export const CUADROS = 60;
export const ANCHO = 1080;
export const ALTO = 1920;
// Los tiempos, en cuadros a 60 por segundo.
export const T = { mover: 20, quieto: 10, entraJuego: 30, aFila: 20 };
export const seg = (cuadros) => cuadros / CUADROS;

// La geometría (en 1080 × 1920): la placa, el centro, el tamaño grande y por dónde entran y salen.
export const PLACA = { x: 90, y: 880, w: 900, h: 750 };
export const GRANDE = 520;
export const CX = PLACA.x + PLACA.w / 2;
export const CY = PLACA.y + PLACA.h / 2;
export const FUERA_D = ANCHO + GRANDE / 2 + 20; // apenas afuera del borde derecho
export const FUERA_I = -GRANDE / 2 - 20; // apenas afuera del borde izquierdo
const TOPE = 0.83; // en su franja, como mucho este tanto del alto de la franja
const GAP = 16;
const ANCHO_FILA = PLACA.w - 40;

// ---------- Curvas ----------
export const tramo = (f, a, b) => Math.max(0, Math.min(1, (f - a) / (b - a)));
export const suave = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2); // arranca suave, acelera, frena
export const frena = (x) => 1 - Math.pow(1 - x, 3); // arranca rápido y frena

// ---------- Cargar ----------
let fuente = null;
export function cargarFuente() {
    if (!fuente) {
        fuente = (async () => {
            try {
                const f = new FontFace('Alfa Slab One', "url('fonts/alfa-slab-one.woff2') format('woff2')");
                document.fonts.add(await f.load());
            } catch {
                /* sigue con la del sistema */
            }
        })();
    }
    return fuente;
}
// Escudos de escudos-pf/ que cambiaron de nombre (carpeta/nombre viejo → nombre nuevo): las rondas guardadas con el
// nombre viejo siguen encontrando la imagen.
export const RENOMBRADOS = { 'Bolivia/SAN JOSÉ ORURO': 'GV SAN JOSÉ', 'MLS/SAND DIEGO FC': 'SAN DIEGO FC' };
function srcActual(src) {
    let ruta;
    try {
        ruta = decodeURI(src);
    } catch {
        return src;
    }
    const m = /^escudos-pf\/([^/]+)\/(.+)\.webp$/.exec(ruta.normalize('NFC'));
    const nuevo = m && RENOMBRADOS[`${m[1]}/${m[2]}`];
    return nuevo ? encodeURI(`escudos-pf/${m[1]}/${nuevo}.webp`) : src;
}
const imagenes = new Map();
export async function cargarEscudos(srcs) {
    await Promise.all(srcs.filter((s) => s && !imagenes.has(s)).map(async (s) => imagenes.set(s, await cargarImagen(srcActual(s)).catch(() => null))));
}
export const imagen = (src) => imagenes.get(src) ?? null;

// ---------- Las filas ----------
// Tamaño de los escudos de una franja según cuántos hay, y dónde va cada uno (centrados).
export function filaTam(n, franjas = 3) {
    const alto = PLACA.h / franjas;
    return Math.min(alto * TOPE, (ANCHO_FILA - (n - 1) * GAP) / Math.max(1, n));
}
export function filaPos(fila, i, n, franjas = 3) {
    const f = filaTam(n, franjas);
    const alto = PLACA.h / franjas;
    return { x: CX - (n * f + (n - 1) * GAP) / 2 + i * (f + GAP) + f / 2, y: PLACA.y + alto * fila + alto / 2, f };
}

// ---------- La placa ----------
// Los bordes que tocan el magenta caen en bloques enteros de píxeles (de 4 × 4 en el 4K, que al exportar en 1080 son de
// 2 × 2): así el MP4 no mezcla el color del borde con el magenta y la clave cromática no deja una raya rosa.
export const bloque = (S) => (S >= 1.5 ? 4 : 2);
const alBloque = (v, B) => Math.round(v / B) * B;
export function placaEnPixeles(S) {
    const B = bloque(S);
    const px = alBloque(PLACA.x * S, B), py = alBloque(PLACA.y * S, B);
    return { px, py, pw: alBloque((PLACA.x + PLACA.w) * S, B) - px, ph: alBloque((PLACA.y + PLACA.h) * S, B) - py };
}
const tamPalabras = new Map();
// `factor`: las palabras, más chicas que la medida de siempre (1 = la de siempre).
export function dibujarPlaca(c, S, placa, palabras, factor = 1) {
    const P = PLACA;
    const n = placa.franjas.length;
    const alto = P.h / n;
    const R = placaEnPixeles(S);
    placa.franjas.forEach((col, k) => {
        c.fillStyle = col;
        const y0 = k ? Math.round(R.py + (R.ph * k) / n) : R.py, y1 = k === n - 1 ? R.py + R.ph : Math.round(R.py + (R.ph * (k + 1)) / n);
        c.fillRect(R.px, y0, R.pw, y1 - y0);
    });
    placa.adorno?.(c, { x: R.px, y: R.py, w: R.pw, h: R.ph });
    if (placa.lineas) {
        c.fillStyle = placa.lineas;
        for (let k = 1; k < n; k++) c.fillRect(R.px, (P.y + alto * k) * S - 3 * S, R.pw, 6 * S);
    }
    // Alfa Slab One, la misma medida en las tres: mayúsculas de la mitad de la franja, y la palabra más ancha hasta el
    // 80 % de la placa. Centradas a lo alto por la altura de las mayúsculas.
    const clave = `${palabras.join('|')}|${factor}`;
    if (!tamPalabras.has(clave)) {
        c.save();
        c.font = "100px 'Alfa Slab One', Georgia, serif";
        const mayus = c.measureText('H').actualBoundingBoxAscent || 72;
        const ancho = Math.max(...palabras.map((p) => c.measureText(p).width));
        c.restore();
        const tam = Math.min((100 * alto * 0.5) / mayus, (100 * P.w * 0.8) / ancho) * factor;
        tamPalabras.set(clave, { tam, mayus: (mayus * tam) / 100 });
    }
    const { tam, mayus } = tamPalabras.get(clave);
    c.save();
    c.font = `${tam * S}px 'Alfa Slab One', Georgia, serif`;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    palabras.forEach((p, k) => {
        const y = (P.y + alto * k + alto / 2 + mayus / 2) * S;
        // Franjas paradas: cada pedazo de la palabra, en el tono de la franja que tiene atrás.
        if (placa.zonas) {
            for (const z of placa.zonas({ x: R.px, y: R.py, w: R.pw, h: R.ph })) {
                c.save();
                c.beginPath();
                c.rect(z.x0, R.py, z.x1 - z.x0, R.ph);
                c.clip();
                c.fillStyle = colorPalabra(z.color);
                c.fillText(p, CX * S, y);
                c.restore();
            }
            return;
        }
        c.fillStyle = placa.palabra ?? colorPalabra(placa.franjas[k] ?? placa.franjas[0]);
        c.fillText(p, CX * S, y);
    });
    c.restore();
}

// ---------- Los escudos ----------
// Afuera de la placa, sobre el magenta, el borde del escudo se prepara: sin píxeles mitad escudo y mitad fondo,
// engordado 2 px con sus propios colores y acomodado a bloques de 2 × 2 (así guarda el color el MP4). Sobre la placa,
// el escudo va normal (bordes suaves) y con sombra.
const preparados = new Map();
// `guardar`: false para los tamaños que cambian en cada cuadro (un círculo que crece), que si no llenan la memoria.
function preparado(im, f, B = 2, guardar = true) {
    const clave = `${im.src}|${Math.round(f)}|${B}`;
    if (preparados.has(clave)) return preparados.get(clave);
    const s = Math.min(f / im.naturalWidth, f / im.naturalHeight);
    const w = Math.round((im.naturalWidth * s) / B) * B;
    const h = Math.round((im.naturalHeight * s) / B) * B;
    const M = B; // se engorda lo que mide un bloque (y queda lugar para hacerlo también en los bordes de la imagen)
    const cv = document.createElement('canvas');
    cv.width = w + 2 * M;
    cv.height = h + 2 * M;
    const x = cv.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, M, M, w, h);
    const d = x.getImageData(0, 0, cv.width, cv.height);
    const a = d.data;
    const W2 = cv.width, H2 = cv.height;
    const op = new Uint8Array(W2 * H2);
    for (let i = 0; i < W2 * H2; i++) {
        if (a[i * 4 + 3] >= 128) {
            const al = a[i * 4 + 3] / 255;
            if (al < 1) for (let k = 0; k < 3; k++) a[i * 4 + k] = Math.min(255, a[i * 4 + k] / al);
            a[i * 4 + 3] = 255;
            op[i] = 1;
        } else {
            a[i * 4 + 3] = 0;
        }
    }
    for (let paso = 0; paso < M; paso++) {
        const nuevo = op.slice();
        for (let yy = 0; yy < H2; yy++) {
            for (let xx = 0; xx < W2; xx++) {
                const i = yy * W2 + xx;
                if (op[i]) continue;
                for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                    const X = xx + dx, Y = yy + dy;
                    if (X < 0 || Y < 0 || X >= W2 || Y >= H2) continue;
                    const j = Y * W2 + X;
                    if (op[j]) {
                        a[i * 4] = a[j * 4];
                        a[i * 4 + 1] = a[j * 4 + 1];
                        a[i * 4 + 2] = a[j * 4 + 2];
                        a[i * 4 + 3] = 255;
                        nuevo[i] = 1;
                        break;
                    }
                }
            }
        }
        op.set(nuevo);
    }
    for (let yy = 0; yy < H2; yy += B) {
        for (let xx = 0; xx < W2; xx += B) {
            const ids = [];
            let n = 0;
            for (let dy = 0; dy < B; dy++) {
                for (let dx = 0; dx < B; dx++) {
                    const X = xx + dx, Y = yy + dy;
                    if (X < W2 && Y < H2) {
                        const i = Y * W2 + X;
                        ids.push(i);
                        n += op[i];
                    }
                }
            }
            if (n === 0 || n === ids.length) continue;
            const ref = ids.find((i) => op[i]);
            for (const i of ids) {
                if (n * 2 >= ids.length) {
                    if (!op[i]) {
                        a[i * 4] = a[ref * 4];
                        a[i * 4 + 1] = a[ref * 4 + 1];
                        a[i * 4 + 2] = a[ref * 4 + 2];
                        a[i * 4 + 3] = 255;
                        op[i] = 1;
                    }
                } else {
                    a[i * 4 + 3] = 0;
                    op[i] = 0;
                }
            }
        }
    }
    x.putImageData(d, 0, 0);
    const r = { cv, w: W2, h: H2 };
    if (!guardar) return r;
    preparados.set(clave, r);
    if (preparados.size > 400) preparados.delete(preparados.keys().next().value); // que no crezca sin fin
    return r;
}

function conSombra(c, f, dibujo) {
    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.32)';
    c.shadowBlur = f * 0.06;
    c.shadowOffsetY = f * 0.03;
    dibujo();
    c.restore();
}

// Un escudo (o una foto) centrado en (x, y), de `f` de alto como mucho, todo en medidas de 1080 × 1920.
// Sin magenta (video transparente o la vista encima de la cámara) no hace falta el borde en bloques: afuera de la placa
// el escudo va con bordes suaves, como adentro (sin la sombra, que es solo sobre la placa).
let suaves = false;
export function bordesSuaves(si) {
    suaves = !!si;
}

export function dibujarEscudo(c, S, im, x, y, f) {
    if (!im) return;
    const P = PLACA;
    const s0 = Math.min(f / im.naturalWidth, f / im.naturalHeight);
    const w0 = im.naturalWidth * s0 * S, h0 = im.naturalHeight * s0 * S;
    const X = x * S, Y = y * S;
    const { px, py, pw, ph } = placaEnPixeles(S);
    const B = bloque(S);
    const adentro = X - w0 / 2 >= px && X + w0 / 2 <= px + pw && Y - h0 / 2 >= py && Y + h0 / 2 <= py + ph;
    if (adentro) {
        conSombra(c, f * S, () => c.drawImage(im, X - w0 / 2, Y - h0 / 2, w0, h0));
        return;
    }
    // Cruza el borde de la placa: sobre la placa, normal y con sombra; afuera, la versión preparada.
    c.save();
    c.beginPath();
    c.rect(px, py, pw, ph);
    c.clip();
    conSombra(c, f * S, () => c.drawImage(im, X - w0 / 2, Y - h0 / 2, w0, h0));
    c.restore();
    if (suaves) {
        c.save();
        c.beginPath();
        c.rect(-c.canvas.width, -c.canvas.height, c.canvas.width * 3, c.canvas.height * 3);
        c.rect(px, py, pw, ph);
        c.clip('evenodd');
        c.drawImage(im, X - w0 / 2, Y - h0 / 2, w0, h0);
        c.restore();
        return;
    }
    const pr = preparado(im, f * S, B);
    const x0 = Math.round((X - pr.w / 2) / B) * B, y0 = Math.round((Y - pr.h / 2) / B) * B;
    c.save();
    c.beginPath();
    c.rect(-c.canvas.width, -c.canvas.height, c.canvas.width * 3, c.canvas.height * 3); // todo el lienzo, aunque esté corrido
    c.rect(px, py, pw, ph);
    c.clip('evenodd');
    c.imageSmoothingEnabled = false;
    c.drawImage(pr.cv, x0, y0);
    c.restore();
}

// Una imagen suelta sobre el magenta (sin placa abajo: la grilla), centrada en (x, y), de `f` de alto como mucho.
// Con magenta, el borde en bloques (como afuera de la placa); sin magenta, con bordes suaves. `quieta`: si va a quedar
// de ese tamaño (se guarda la versión preparada) o si está cambiando de tamaño (no se guarda).
export function dibujarSuelto(c, S, im, x, y, f, quieta = true) {
    if (!im) return;
    const s0 = Math.min(f / im.naturalWidth, f / im.naturalHeight);
    const w0 = im.naturalWidth * s0 * S, h0 = im.naturalHeight * s0 * S;
    const X = x * S, Y = y * S;
    if (suaves) {
        c.drawImage(im, X - w0 / 2, Y - h0 / 2, w0, h0);
        return;
    }
    const B = bloque(S);
    const pr = preparado(im, f * S, B, quieta);
    const x0 = Math.round((X - pr.w / 2) / B) * B, y0 = Math.round((Y - pr.h / 2) / B) * B;
    c.save();
    c.imageSmoothingEnabled = false;
    c.drawImage(pr.cv, x0, y0);
    c.restore();
}

// ---------- La presentación ----------
// Escudo k de la presentación en el cuadro `fr` (desde que arranca): su x, o null si no se ve. El 0 arranca quieto en
// el centro; cada uno entra en 20 cuadros, queda 10 quieto y sale en 20; uno nuevo cada 30.
// `bordes`: desde dónde entran y hasta dónde salen (si la gráfica está achicada, más afuera, para que igual entren y
// salgan por el borde de la pantalla).
export function xPresentacion(k, fr, { derecha = FUERA_D, izquierda = FUERA_I } = {}) {
    const FUERA_D = derecha, FUERA_I = izquierda;
    const { mover, quieto } = T;
    const ciclo = mover + quieto;
    const sale = ciclo * k + 5;
    if (k === 0) {
        if (fr > sale + mover) return null;
        return CX + (FUERA_I - CX) * suave(tramo(fr, sale, sale + mover));
    }
    const entra = ciclo * k - (mover + 5), centro = ciclo * k - 5;
    if (fr < entra || fr > sale + mover) return null;
    return fr < centro ? FUERA_D + (CX - FUERA_D) * suave(tramo(fr, entra, centro)) : CX + (FUERA_I - CX) * suave(tramo(fr, sale, sale + mover));
}
// El cuadro en que empieza a entrar el escudo que sigue a los `n` de la presentación (el primero del juego).
export const entraPrimero = (n) => (T.mover + T.quieto) * n - (T.mover + 5);
