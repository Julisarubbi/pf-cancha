// «Más grande o más chico» dibujado desde una ronda, sobre el fondo magenta o sin fondo (ver docs/formatos-magenta.md).
// La usan la vista previa de la pantalla de marcar (1080 de ancho, la parte de la barra), el video en 4K y la pantalla
// del video de la cámara.
//
// Cómo va (lo decidió PF el 15/12/2026, sobre los bocetos «regla»):
// - Arriba, una barra con el color del equipo y, adentro, el escudo del equipo del hincha (Bolivia) en un círculo del
//   otro color, que mide de alto lo mismo que la barra. Arriba de la barra, «MÁS CHICO» a la izquierda y «MÁS GRANDE»
//   a la derecha. Arranca con 2 lugares vacíos de cada lado.
// - Abajo de la barra, a la misma distancia siempre, entra grande el rival de turno, de derecha a izquierda y seco.
//   Antes, la presentación: los rivales pasan por ahí mismo, como en Grande, Mediano, Chico.
// - La pregunta es siempre sobre el equipo del hincha: «¿Bolivia es más grande o más chica que Brasil?» (PF,
//   15/12/2026). Con la respuesta, el rival se achica y se mete en la barra, pegado al escudo del equipo, debajo de la
//   palabra que dijo el hincha: MÁS GRANDE a la derecha, MÁS CHICO a la izquierda. Los iguales, chiquitos adentro del círculo, uno a la derecha y
//   otro a la izquierda, así el escudo del equipo queda en el medio. Cuando un lado pasa de 2, la barra se estira y el
//   escudo del equipo se corre: dónde queda dice cómo le fue. Si no entran a buen tamaño, pasa a dos filas.
// - Nada pasa los bordes de la plantilla de PF: 4,24 % del ancho de cada lado (143 de 3375).
//
// La ronda trae lo mismo que Grande, Mediano, Chico (items, presentacion, desde, escala, posY, woosh, aciertos con cat
// 0 = MÁS GRANDE, 1 = IGUAL, 2 = MÁS CHICO: lo que dijo el hincha de su equipo) y además propio: { nombre, src } (el equipo del hincha) y tonos?: { barra,
// circulo } (si no están, salen de la placa del país).

import { MAGENTA, ANCHO, ALTO, T, seg, CX, tramo, suave, frena, cargarEscudos, imagen, dibujarSuelto, bordesSuaves, xPresentacion, bloque } from './motor-magenta.js';
import { tiempos, cuantosPasan, presentacionQuePasa } from './categorias-video.js';
import { placaDe, luminancia } from './placas.js';
import { conSuNombre, pintarVolando, EN_EL_MEDIO } from './grafica-nombre.js';
import { ritmoDe } from './cuadros.js';

export { tiempos, cuantosPasan, presentacionQuePasa };
export { minimoRespuesta, maximoRespuesta, limitesAparece, apareceDe, limitesPresentacion, inicioVideo } from './categorias-video.js';

export const VISTA = { ancho: ANCHO, alto: 900 };
export const SALIDA = { ancho: ANCHO * 2, alto: ALTO * 2 };

// ---------- Las palabras y los colores ----------
// cat 0 = MÁS GRANDE (a la derecha), 1 = IGUAL (adentro del círculo), 2 = MÁS CHICO (a la izquierda): siempre lo que
// dijo el hincha de su equipo, y el rival va debajo de esa palabra. En selecciones, MÁS CHICA.
export const palabrasDe = (r) => (r.palabras?.length === 3 ? r.palabras : ['MÁS GRANDE', 'IGUAL', r.tipo === 'selecciones' ? 'MÁS CHICA' : 'MÁS CHICO']);
const HEX = /^#[0-9a-f]{6}$/i;
// Los de la bandera que piden otra cosa que la regla de abajo.
const TONOS = {
    Bolivia: { barra: '#007A33', circulo: '#F4E400' },
    Brasil: { barra: '#009C3B', circulo: '#FFDF00' },
    Argentina: { barra: '#74ACDF', circulo: '#FFFFFF' }
};
// La barra, del color más oscuro de la placa; el círculo, del más claro que no sea ese.
export function tonosDePais(pais) {
    if (TONOS[pais]) return { ...TONOS[pais] };
    const franjas = [...new Set((placaDe(pais).mini ?? placaDe(pais).franjas).map((x) => x.toUpperCase()))];
    const orden = [...franjas].sort((a, b) => luminancia(a) - luminancia(b));
    const barra = orden[0] ?? '#111111';
    const circulo = orden.length > 1 ? orden[orden.length - 1] : '#FFFFFF';
    return { barra, circulo: circulo === barra ? '#FFFFFF' : circulo };
}
export function tonosDe(r) {
    const t = tonosDePais(r.pais);
    if (HEX.test(r.tonos?.barra ?? '')) t.barra = r.tonos.barra;
    if (HEX.test(r.tonos?.circulo ?? '')) t.circulo = r.tonos.circulo;
    return t;
}
// Los botones (en la cancha y en la pantalla de marcar): los extremos con el color de la barra, IGUAL con el del círculo.
export const coloresDe = (r) => {
    const t = tonosDe(r);
    return [t.barra, t.circulo, t.barra];
};

// ---------- Tamaño y lugar ----------
const GR = 376; // el rival, grande, abajo de la barra
export const ENCUADRE = { escala: { min: 0.6, max: 1.1 }, posY: { min: -1600, max: 1600 } };
export function encuadreDe(r) {
    const k = Math.max(ENCUADRE.escala.min, Math.min(ENCUADRE.escala.max, Number(r.escala) || 1));
    const dy = -Math.max(ENCUADRE.posY.min, Math.min(ENCUADRE.posY.max, Number(r.posY) || 0)) / 2;
    const ox = (ANCHO / 2) * (1 - k), oy = (ALTO / 2) * (1 - k) + dy;
    const derecha = (ANCHO + (GR * k) / 2 + 20 - ox) / k, izquierda = (-(GR * k) / 2 - 20 - ox) / k;
    return { k, ox, oy, derecha, izquierda };
}

// ---------- La barra ----------
// En medidas de 1080 × 1920 (los bocetos se hicieron en 804 de ancho: todo por 1,343).
const BX0 = Math.round(ANCHO * 0.0424), BX1 = ANCHO - BX0; // los bordes de la plantilla de PF
const ARRIBA = 1115; // dónde empieza la barra
const LUGAR_MAX = 124; // lo más que mide el lugar de cada escudo
const LUGAR_MIN = 97; // por debajo de esto, pasa a dos filas
// «Mejor o peor» (PF, 23/12/2026: «al comienzo se ve todo chico cuando podría verse más grande»): la barra arranca del alto que
// antes tenía recién al final y mide siempre lo mismo de ancho, y los que ya fueron ocupan todo el lugar que hay. Con pocos van más grandes; pasan a dos filas
// cuando así quedan igual o más grandes que en una.
const ALTO_MEJOR = 240, ALTO_MEJOR_MIN = 168; // con muchísimos, baja: así los equipos se siguen leyendo
const AIRE_MEJOR = 15;
const HUECO = 13; // entre los escudos y el círculo
const MINIMO_LADO = 2; // lugares de cada lado al arrancar
const LETRA = 38; // MÁS CHICO / MÁS GRANDE
const DEBAJO = 48; // entre la barra y el rival
const aire = (s) => Math.max(15, s * 0.17); // arriba, entre filas y abajo: lo mismo
const altoDe = (filas, s) => filas * s * 0.8 + (filas + 1) * aire(s);
// Lo que se deja en cada punta para que los escudos de las esquinas queden en la parte recta, no en la curva.
function punta(s, bh) {
    const R = bh / 2, dy = Math.min(R - 1, bh / 2 - aire(s) - s * 0.02);
    const hueco = R - Math.sqrt(R * R - dy * dy);
    return Math.max(13, hueco + 13 - (s / 2 - s * 0.42));
}
// izq, der, igu: los índices de los items, en el orden en que llegaron. El último que llegó queda pegado al círculo.
export function armar(izq, der, igu, mejor = false) {
    const nl = izq.length, nr = der.length, ne = igu.length;
    let filas = 1, cl = MINIMO_LADO, cr = MINIMO_LADO, s = LUGAR_MAX;
    for (filas of [1, 2]) {
        cl = Math.max(MINIMO_LADO, Math.ceil(nl / filas));
        cr = Math.max(MINIMO_LADO, Math.ceil(nr / filas));
        s = LUGAR_MAX;
        for (let i = 0; i < 8; i++) {
            const bh = altoDe(filas, s), rb = bh / 2, cap = 2 * rb + ne * rb * 0.62;
            s = Math.min(LUGAR_MAX, (BX1 - BX0 - 2 * punta(s, bh) - cap - 2 * HUECO) / Math.max(1, cl + cr));
        }
        if (filas === 2 || s >= LUGAR_MIN) break;
    }
    let bh, rb, eqw, cap, tot, altoBarra = 0;
    if (mejor) {
        const lugar = (f, alto) => {
            const A = Math.ceil(nl / f), D = Math.ceil(nr / f), a = Math.max(D > 2 ? 1 : MINIMO_LADO, A), b = Math.max(A > 2 ? 1 : MINIMO_LADO, D); // con muchos de un lado, el otro cede lugar
            const sobra = (z) => BX1 - BX0 - 2 * punta(z, alto) - alto * (1 + ne * 0.31) - 2 * HUECO - (a + b) * z;
            let v = (alto - (f + 1) * AIRE_MEJOR) / f / 0.8;
            while (v > 20 && sobra(v) < 0) v -= 0.5;
            return { f, a, b, v, alto };
        };
        // Siempre del mismo alto; solo si los equipos quedan chicos (menos de 82 de ancho), baja hasta que se lean.
        let asi = null;
        for (let alto = ALTO_MEJOR; alto >= ALTO_MEJOR_MIN && !(asi?.v * 0.8 >= 82); alto -= 12) {
            const una = lugar(1, alto), dos = lugar(2, alto), x = una.v > dos.v * 1.02 ? una : dos;
            if (!asi || x.v > asi.v) asi = x;
        }
        ({ f: filas, a: cl, b: cr, v: s, alto: altoBarra } = asi);
    }
    for (;;) {
        bh = altoBarra || altoDe(filas, s);
        rb = bh / 2;
        eqw = rb * 0.62;
        cap = 2 * rb + ne * eqw;
        tot = (cl + cr) * s + cap + 2 * HUECO;
        if (tot + 2 * punta(s, bh) <= BX1 - BX0 || s < 20) break;
        s -= 0.5;
    }
    const x = ANCHO / 2 - tot / 2, P = punta(s, bh), by = ARRIBA + bh / 2, d = s * 0.8, g = mejor ? (bh - filas * d) / (filas + 1) : aire(s);
    const fy = (f) => by - bh / 2 + g + d / 2 + f * (d + g);
    const pos = new Map();
    // En una fila, el último que llegó va pegado al círculo y los demás se corren hacia afuera. En dos filas, cada uno
    // tiene su fila fija (por orden de llegada: 1.º arriba, 2.º abajo, 3.º arriba…) y el que llega se pone pegado al
    // círculo en la suya: solo esa fila se corre, de costado. Antes, en dos filas, con cada uno nuevo todos cambiaban de
    // fila y se cruzaban en diagonal (PF, 16/12/2026, el video de Ecuador: al entrar Brasil).
    const ubicar = (lista, columna) => {
        if (filas === 1) return [...lista].reverse().forEach((k, j) => pos.set(k, { x: columna(j), y: fy(0), d }));
        [0, 1].forEach((f) => lista.filter((_, i) => i % 2 === f).reverse().forEach((k, j) => pos.set(k, { x: columna(j), y: fy(f), d })));
    };
    ubicar(izq, (j) => x + (cl - 1 - j) * s + s / 2);
    const c0 = x + cl * s + HUECO;
    const igDer = igu.filter((_, i) => i % 2 === 0), igIzq = igu.filter((_, i) => i % 2 === 1);
    const cb = c0 + igIzq.length * eqw + rb;
    igDer.forEach((k, i) => pos.set(k, { x: cb + rb + (i + 0.5) * eqw - rb * 0.32, y: by, d: rb * 0.6 }));
    igIzq.forEach((k, i) => pos.set(k, { x: cb - rb - (i + 0.5) * eqw + rb * 0.32, y: by, d: rb * 0.6 }));
    ubicar(der, (j) => c0 + cap + HUECO + j * s + s / 2);
    return { x0: mejor ? BX0 : x - P, x1: mejor ? BX1 : x + tot + P, by, bh, rb, cb, c0, cap, pos };
}
const mezcla = (a, b, p) => a + (b - a) * p;
function entre(A, B, q) {
    if (q >= 1) return B;
    const L = {};
    for (const k of ['x0', 'x1', 'by', 'bh', 'rb', 'cb', 'c0', 'cap']) L[k] = mezcla(A[k], B[k], q);
    L.pos = new Map();
    for (const [k, p] of B.pos) {
        const a = A.pos.get(k);
        L.pos.set(k, a ? { x: mezcla(a.x, p.x, q), y: mezcla(a.y, p.y, q), d: mezcla(a.d, p.d, q) } : p);
    }
    return L;
}
const debajo = (L) => L.by + L.bh / 2 + DEBAJO + GR / 2; // el centro del rival

// ---------- Formas sobre el magenta ----------
// La barra y las palabras tocan el magenta: sus bordes caen en bloques enteros (como la placa y los escudos), sin
// píxeles mitad color y mitad fondo, así la clave cromática no deja una raya rosa. Sin magenta, bordes suaves.
function enBloques(cv, B) {
    const x = cv.getContext('2d', { willReadFrequently: true });
    const d = x.getImageData(0, 0, cv.width, cv.height);
    const a = d.data, W = cv.width, H = cv.height;
    const op = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) {
        if (a[i * 4 + 3] >= 128) {
            a[i * 4 + 3] = 255;
            op[i] = 1;
        } else a[i * 4 + 3] = 0;
    }
    for (let yy = 0; yy < H; yy += B) {
        for (let xx = 0; xx < W; xx += B) {
            let n = 0, total = 0, ref = -1;
            for (let dy = 0; dy < B && yy + dy < H; dy++) {
                for (let dx = 0; dx < B && xx + dx < W; dx++) {
                    const i = (yy + dy) * W + xx + dx;
                    total++;
                    if (op[i]) {
                        n++;
                        if (ref < 0) ref = i;
                    }
                }
            }
            if (n === 0 || n === total) continue;
            for (let dy = 0; dy < B && yy + dy < H; dy++) {
                for (let dx = 0; dx < B && xx + dx < W; dx++) {
                    const i = (yy + dy) * W + xx + dx;
                    if (n * 2 >= total) {
                        if (!op[i]) {
                            a[i * 4] = a[ref * 4];
                            a[i * 4 + 1] = a[ref * 4 + 1];
                            a[i * 4 + 2] = a[ref * 4 + 2];
                            a[i * 4 + 3] = 255;
                        }
                    } else a[i * 4 + 3] = 0;
                }
            }
        }
    }
    x.putImageData(d, 0, 0);
}
const formas = new Map();
let formasEnBloques = false; // sobre el magenta pintado (no en el recorte, que ya sale en bloques de 2 × 2)
// Dibuja lo que hace `pintar` (en píxeles del lienzo, dentro del rectángulo) y lo pone en su lugar; en bloques si va
// sobre el magenta. Se guarda, así lo que no cambia de un cuadro a otro no se vuelve a hacer.
function forma(c, S, liso, caja, clave, pintar) {
    const B = bloque(S);
    const px0 = Math.floor((caja.x0 * S) / B) * B - B, py0 = Math.floor((caja.y0 * S) / B) * B - B;
    const px1 = Math.ceil((caja.x1 * S) / B) * B + B, py1 = Math.ceil((caja.y1 * S) / B) * B + B;
    const k = `${clave}|${px0}|${py0}|${px1}|${py1}|${S}|${liso}|${formasEnBloques}`;
    let cv = formas.get(k);
    if (!cv) {
        cv = document.createElement('canvas');
        cv.width = px1 - px0;
        cv.height = py1 - py0;
        const x = cv.getContext('2d');
        x.translate(-px0, -py0);
        pintar(x);
        if (formasEnBloques) enBloques(cv, B);
        formas.set(k, cv);
        if (formas.size > 80) formas.delete(formas.keys().next().value);
    }
    c.drawImage(cv, px0, py0);
}
function redondeado(x, x0, y0, x1, y1, r) {
    r = Math.max(0, Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2));
    x.beginPath();
    x.moveTo(x0 + r, y0);
    x.lineTo(x1 - r, y0);
    x.arc(x1 - r, y0 + r, r, -Math.PI / 2, Math.PI / 2);
    x.lineTo(x0 + r, y1);
    x.arc(x0 + r, y0 + r, r, Math.PI / 2, (Math.PI * 3) / 2);
    x.closePath();
}
function dibujarBarra(c, S, liso, L, tonos) {
    const y0 = L.by - L.bh / 2, y1 = L.by + L.bh / 2;
    const r1 = (v) => Math.round(v * S * 2) / 2;
    const clave = `barra|${tonos.barra}|${tonos.circulo}|${r1(L.x0)}|${r1(L.x1)}|${r1(y0)}|${r1(y1)}|${r1(L.c0)}|${r1(L.cap)}|${r1(L.rb)}`;
    forma(c, S, liso, { x0: L.x0, y0, x1: L.x1, y1 }, clave, (x) => {
        x.fillStyle = tonos.barra;
        redondeado(x, L.x0 * S, y0 * S, L.x1 * S, y1 * S, (L.bh / 2) * S);
        x.fill();
        x.fillStyle = tonos.circulo;
        redondeado(x, L.c0 * S, (L.by - L.rb) * S, (L.c0 + L.cap) * S, (L.by + L.rb) * S, L.rb * S);
        x.fill();
    });
}
const LETRA_FAMILIA = "Anton, Impact, 'Arial Narrow', sans-serif";
function dibujarPalabra(c, S, liso, texto, x, base, alinear) {
    c.save();
    c.font = `${LETRA * S}px ${LETRA_FAMILIA}`;
    const ancho = c.measureText(texto).width / S;
    c.restore();
    const x0 = alinear === 'right' ? x - ancho : x;
    // Blancas con un borde oscuro fino y, sin el magenta (el PNG transparente), una sombra suave: así no se pierden sobre
    // fondos claros, como una remera blanca (PF, 16/12/2026). Sobre el magenta, solo el borde, sin difuminar, para que
    // no quede un halo violeta.
    const M = 10;
    forma(c, S, liso, { x0: x0 - M, y0: base - LETRA - M, x1: x0 + ancho + M, y1: base + LETRA * 0.15 + M }, `palabra2|${texto}|${Math.round(x0 * S)}|${Math.round(base * S)}`, (k) => {
        k.font = `${LETRA * S}px ${LETRA_FAMILIA}`;
        k.textBaseline = 'alphabetic';
        k.lineJoin = 'round';
        if (liso) {
            k.save();
            k.shadowColor = 'rgba(0, 0, 0, 0.55)';
            k.shadowBlur = 6 * S;
            k.shadowOffsetY = 1.5 * S;
            k.fillStyle = '#FFFFFF';
            k.fillText(texto, x0 * S, base * S);
            k.restore();
        }
        k.strokeStyle = liso ? 'rgba(0, 0, 0, 0.6)' : '#151515';
        k.lineWidth = 3 * S;
        k.strokeText(texto, x0 * S, base * S);
        k.fillStyle = '#FFFFFF';
        k.fillText(texto, x0 * S, base * S);
    });
}
// Un escudo encima de la barra (no toca el magenta): bordes suaves.
function dibujarAdentro(c, S, im, x, y, f, optico = false, justa = false) {
    if (!im) return;
    if (justa) return c.drawImage(im, Math.round(x * S - im.width / 2), Math.round(y * S - im.height / 2)); // ya está a su medida
    const s0 = Math.min(f / im.naturalWidth, f / im.naturalHeight);
    const w = im.naturalWidth * s0 * S, h = im.naturalHeight * s0 * S;
    // El del círculo, centrado por su peso: un escudo ancho arriba y en punta abajo (Ecuador) se ve subido aunque su
    // cuadrado esté centrado (PF, 16/12/2026). Los rivales van con su cuadrado tal cual.
    const dy = optico ? corrimientoDe(im) * h : 0;
    c.drawImage(im, x * S - w / 2, y * S - h / 2 + dy, w, h);
}
// Cuánto bajar (o subir) una imagen, en fracción de su alto, para que el centro de lo pintado quede en el medio. Como
// mucho un 6 %, para no correr de más un escudo raro.
const corrimientos = new WeakMap();
function corrimientoDe(im) {
    if (corrimientos.has(im)) return corrimientos.get(im);
    let v = 0;
    try {
        const L = 96, cv = document.createElement('canvas');
        cv.width = cv.height = L;
        const x = cv.getContext('2d', { willReadFrequently: true });
        const k = Math.min(L / im.naturalWidth, L / im.naturalHeight);
        const w = im.naturalWidth * k, h = im.naturalHeight * k, oy = (L - h) / 2;
        x.drawImage(im, (L - w) / 2, oy, w, h);
        const d = x.getImageData(0, 0, L, L).data;
        let sy = 0, n = 0;
        for (let yy = 0; yy < L; yy++) for (let xx = 0; xx < L; xx++) {
            const a = d[(yy * L + xx) * 4 + 3];
            if (a > 40) {
                sy += (yy + 0.5) * a;
                n += a;
            }
        }
        if (n) v = Math.max(-0.06, Math.min(0.06, 0.5 - (sy / n - oy) / h));
    } catch {
        v = 0;
    }
    corrimientos.set(im, v);
    return v;
}

// ---------- Preparar ----------
let anton = null;
function cargarAnton() {
    anton ??= document.fonts?.load(`100px ${LETRA_FAMILIA}`).catch(() => {}) ?? Promise.resolve();
    return anton;
}
export async function prepararEscala(r) {
    await cargarAnton();
    await cargarEscudos([...(r.presentacion ?? []), ...r.items.map((x) => x.src), r.propio?.src].filter(Boolean));
}

// ---------- Dibujar ----------
// «Mejor o peor», las armadas en PF Cancha (it.placa): con el nombre abajo, más grande en proporción cuando están chiquitas en
// la barra (js/grafica-nombre.js). `k` agranda el lugar: la imagen trae aire alrededor del círculo. Las demás van tal cual.
// `justo`: el círculo quieto va a medir eso, en píxeles: se arma a esa medida.
const gr = (it, modo, justo = 0) => conSuNombre(imagen(it?.src), it ?? {}, modo, justo);
const ENTRA = 13; // cuadros: el rival entra seco, de derecha a izquierda (como en los videos de PF)
const lado = (cat) => (cat === 0 ? 'der' : cat === 2 ? 'izq' : 'igu');
// Cómo está la barra en el segundo t: con los que ya llegaron (A) y con los que vienen volando (B), y entre una y otra.
function barraEn(t, r, marcas) {
    const f = t * 60, dura = T.aFila * ritmoDe(r);
    const todos = { izq: [], der: [], igu: [] }, quietos = { izq: [], der: [], igu: [] };
    const vuelan = [];
    r.items.forEach((_, k) => {
        const a = marcas[k];
        if (!a || t < a.momento) return;
        const q = frena(tramo(f, a.momento * 60, a.momento * 60 + dura));
        todos[lado(a.cat)].push(k);
        if (q < 1) vuelan.push({ k, q });
        else quietos[lado(a.cat)].push(k);
    });
    const mejor = r.estilo === 'mejor', B = armar(todos.izq, todos.der, todos.igu, mejor);
    if (!vuelan.length) return { L: B, A: B, B, vuelan };
    const A = armar(quietos.izq, quietos.der, quietos.igu, mejor);
    return { L: entre(A, B, Math.min(...vuelan.map((v) => v.q))), A, B, vuelan };
}

// t: segundo del video. marcas: las respuestas que cuentan (en «Marcar escuchando», solo las ya marcadas).
// Con fondo: false, sin el magenta (el video transparente, o la vista encima de la cámara). Con recorte: true, como
// sobre el magenta (sin sombra en las palabras) pero sin fondo y con bordes suaves: el video le pone el fondo en
// bloques (motor-magenta.js).
export function dibujarEscala(c, t, r, marcas = r.aciertos, { fondo = true, recorte = false } = {}) {
    const S0 = c.canvas.width / ANCHO;
    const vista = c.canvas.height < ALTO * S0 - 1;
    const liso = !fondo || vista;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (fondo && !recorte) {
        c.fillStyle = MAGENTA;
        c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    } else {
        c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    }
    formasEnBloques = !liso && !recorte;
    bordesSuaves(liso || recorte);
    const E = encuadreDe(r);
    if (vista) c.translate(0, -Math.round((((ARRIBA - 130) * E.k + E.oy) * S0) / 4) * 4);
    c.translate(Math.round((E.ox * S0) / 4) * 4, Math.round((E.oy * S0) / 4) * 4);
    const S = S0 * E.k;
    const tonos = tonosDe(r);
    const palabras = palabrasDe(r);
    const { L, A, B, vuelan } = barraEn(t, r, marcas);
    const quieta = !vuelan.length; // la barra no se está acomodando
    dibujarBarra(c, S, liso, L, tonos);
    const base = L.by - L.bh / 2 - 13;
    dibujarPalabra(c, S, liso, palabras[2], L.x0 + 24, base, 'left');
    dibujarPalabra(c, S, liso, palabras[0], L.x1 - 24, base, 'right');
    const volando = new Set(vuelan.map((v) => v.k));
    for (const [k, p] of L.pos) if (!volando.has(k)) {
        const g = gr(r.items[k], 'barra', quieta ? p.d * S : 0);
        dibujarAdentro(c, S, g.im, p.x, p.y, p.d * g.k, false, quieta && g.k !== 1);
    }
    const medio = gr(r.propio, 'centro', quieta ? L.rb * 2 * EN_EL_MEDIO * S : 0);
    // Un escudo deja aire alrededor; una gráfica con su nombre llena el círculo: queda un borde blanco parejo (PF, 23/12/2026: con
    // más aire, el nombre se salía por los costados y parecía corrida).
    dibujarAdentro(c, S, medio.im, L.cb, L.by, L.rb * (medio.k === 1 ? 1.5 : 2 * EN_EL_MEDIO) * medio.k, medio.k === 1, quieta && medio.k !== 1);
    // El rival de turno, abajo de la barra: entra de derecha a izquierda y espera la respuesta.
    const ti = tiempos(r);
    const yc = debajo(L);
    r.items.forEach((it, k) => {
        const a = marcas[k];
        if (a && t >= a.momento) return;
        if (!Number.isFinite(ti.entra[k]) || t < ti.entra[k]) return;
        const f = (t - ti.entra[k]) * 60;
        const p = k === 0 ? suave(tramo(f, 0, T.mover * ti.ritmos[k])) : frena(tramo(f, 0, ENTRA * ti.ritmos[k]));
        const g = gr(it, 'grande', GR * S);
        dibujarSuelto(c, S, g.im, E.derecha + (CX - E.derecha) * p, yc, GR * g.k, p >= 1);
    });
    // El que contestó: de abajo, grande, a su lugar en la barra.
    for (const v of vuelan) {
        const p = B.pos.get(v.k);
        if (!p) continue;
        const y0 = debajo(A), g = gr(r.items[v.k], 'grande'), x = mezcla(CX, p.x, v.q), y = mezcla(y0, p.y, v.q), d = mezcla(GR, p.d, v.q);
        if (g.k === 1) dibujarSuelto(c, S, g.im, x, y, d, false);
        else pintarVolando(c, imagen(r.items[v.k].src), r.items[v.k], x * S, y * S, (d * S) / 2, v.q);
    }
    // La presentación: pasan por donde va el rival.
    const f0 = ((t - ti.desde) * 60) / ti.pres;
    presentacionQuePasa(r).forEach((src, k) => {
        const px = xPresentacion(k, f0, E);
        if (px === null || t < ti.desde) return;
        const g = gr(r.items.find((it) => it.src === src) ?? { src }, 'grande', GR * S);
        dibujarSuelto(c, S, g.im, px, yc, GR * g.k, true);
    });
    c.restore();
    bordesSuaves(false);
}

// ---------- Sonidos y duración ----------
// Woosh ('otra') cuando ya se ve un tercio del rival que entra (de la presentación o del juego), más r.woosh cuadros;
// pop en cada respuesta, cuando el rival arranca a ir a la barra.
export const WOOSH = { min: -10, max: 20 };
const cuandoAsoma = (E, dura, curva) => {
    for (let f = 0; f <= dura; f++) {
        const x = E.ox + E.k * (E.derecha + (CX - E.derecha) * curva(tramo(f, 0, dura)));
        if (ANCHO - (x - (GR * E.k) / 2) >= (GR * E.k) / 3) return f;
    }
    return 0;
};
export function eventosEscala(r) {
    const ti = tiempos(r);
    const E = encuadreDe(r);
    const PRES = cuandoAsoma(E, T.mover, suave), JUEGO = cuandoAsoma(E, ENTRA, frena);
    const mas = Math.max(WOOSH.min, Math.min(WOOSH.max, Number(r.woosh) || 0));
    const ev = [];
    presentacionQuePasa(r).forEach((_, k) => {
        if (k > 0) ev.push({ tipo: 'otra', t: ti.desde + seg(((T.mover + T.quieto) * k - (T.mover + 5) + PRES) * ti.pres + mas) });
    });
    ti.entra.forEach((t, k) => Number.isFinite(t) && ev.push({ tipo: 'otra', t: t + seg((k === 0 ? PRES : JUEGO) * ti.ritmos[k] + mas) }));
    r.aciertos.forEach((a) => ev.push({ tipo: 'pop', t: a.momento }));
    return ev.filter((e) => e.t >= 0).sort((a, b) => a.t - b.t);
}
export function duracionEscala(r) {
    const ultimo = Math.max(0, ...r.aciertos.map((a) => a.momento));
    return Math.round((ultimo + seg(T.aFila) * ritmoDe(r) + 2.5) * 10) / 10;
}
