// «5, 4, 3, 2, 1» (PF, 24/12/2026, con un video suyo de ejemplo): una pirámide de 15 círculos, 5 abajo y 1 arriba. El que pregunta dice
// «cinco, cuatro, tres, dos, uno» y cada fila tiene su consigna (cinco jugadores de…, cuatro estadios…): cada respuesta llena un círculo
// con su gráfica. Lo que PF aprobó en las muestras:
//   - La pirámide está entera desde el primer cuadro, apagada.
//   - El número de cada fila aparece cuando lo dice y se queda: uno solo, en el medio de la fila, en Montserrat derecha y amarillo, del
//     mismo alto los cinco y nunca más grande que la bola (ver `altoNumero`). Se van los cinco juntos cuando arranca la primera consigna
//     (r.salen, que se marca).
//   - Cada fila se enciende cuando arranca su consigna (se marca; si no, sola): el círculo que sigue brilla en amarillo y las de arriba
//     quedan opacas.
//   - Cada respuesta crece con su nombre abajo y después se acomoda; si la que sigue llega enseguida, se acomoda antes.
//   - Si no sabe una: el círculo rojo con la cruz blanca.
//   - Arriba no va nada: la consigna va en los subtítulos. Tampoco hay tanteo al final.
//   - Las sombras, suaves (dos capas).
//
// El mismo dibujo va en dos lugares: la cancha (dibujarCuentaCancha, 1920 × 1080, sobre un fondo oscuro: el tablero de «Cargar video») y
// el video sin fondo (dibujarCuentaVideo, transparente o magenta, en 4K, con su escala y su altura).
//
// La ronda trae: bolas (15, de abajo a arriba y de izquierda a derecha: cómo es el círculo de cada lugar, ver `bolaLimpia`), puestos (15:
// la gráfica y el nombre de cada respuesta, o null), consignas (5: lo que dice en cada fila; no se dibuja acá: al cortar el video sale como
// subtítulo), cuenta (cuándo dice cada número: [5, 4, 3, 2, 1]), salen (cuándo se van los
// números; sin marcar, cuando se enciende la primera fila), aciertos [{ k, cat, momento, aparece? }] (k: el lugar, en orden; cat: 0, la
// dijo; 1, no supo; aparece, en la primera de cada fila: cuándo se enciende la fila) y fin (cuándo terminó: ahí va la ola).

import { MAGENTA } from './motor-magenta.js';
import { quietoAsi } from './nitidez.js';
import { pintarDibujoAro, aroLimpio } from './dibujos-aro.js';

export const FILAS = [5, 4, 3, 2, 1]; // de abajo a arriba
export const PUESTOS = 15;
const PRIMERO = [0, 5, 9, 12, 14];
export const primeroDe = (f) => PRIMERO[f];
export const filaDe = (k) => (k < 5 ? 0 : k < 9 ? 1 : k < 12 ? 2 : k < 14 ? 3 : 4);
export const ANCHO = 1080, ALTO = 1920;
const D = 166, PX = 181, PY = 171, BASE = 1560;
export const CENTRO = 1205; // el medio de la pirámide, con lugar para la de arriba cuando crece
export const lugar = (k) => {
    const f = filaDe(k);
    return [ANCHO / 2 + (k - PRIMERO[f] - (FILAS[f] - 1) / 2) * PX, BASE - f * PY];
};

// ---------- Los círculos ----------
// Cómo es el círculo de un lugar: { tipo: 'dibujo', aro } (los colores con su dibujo, como el aro del taller: js/dibujos-aro.js),
// { tipo: 'imagen', src } (una bandera redonda de la app), { tipo: 'escudo', src } (el escudo sobre una bola blanca) o { tipo: 'foto', foto }
// (una imagen de PF, ya en círculo; con `logo`, una suelta y sin fondo, que va entera sobre una bola blanca). `color`: el del aro de las respuestas que no traen el suyo.
const HEX = /^#[0-9a-f]{6}$/i;
const DE_LA_APP = /^(escudos-pf|banderas)\/[^?#]+\.webp$/;
export const esDeLaApp = (src) => DE_LA_APP.test(src ?? '');
export const BOLA_NORMAL = { tipo: 'dibujo', aro: { colores: ['#E9B62B'], dibujo: 'uno' }, color: '#D9A21B' };
export function bolaLimpia(b) {
    const color = HEX.test(b?.color ?? '') ? b.color.toUpperCase() : null;
    if (b?.tipo === 'imagen' || b?.tipo === 'escudo') return DE_LA_APP.test(b.src ?? '') ? { tipo: b.tipo, src: b.src, color: color ?? '#FFFFFF' } : null;
    if (b?.tipo === 'foto') return typeof b.foto === 'string' && b.foto.startsWith('data:image/') ? { tipo: 'foto', foto: b.foto, ...(b.logo ? { logo: true } : {}), color: color ?? '#FFFFFF' } : null;
    const aro = b?.tipo === 'dibujo' ? aroLimpio(b.aro) : null;
    if (!aro) return null;
    const { nombre, ...limpio } = aro;
    return { tipo: 'dibujo', aro: limpio, color: color ?? limpio.colores[0] };
}
// La gráfica de una respuesta: { nombre, foto (la gráfica en círculo, tal cual) o src (un escudo o una bandera de la app), aro (la foto
// no trae aro: se le pone el de su fila) }.
export function puestoLimpio(p) {
    if (!p || typeof p !== 'object') return null;
    const nombre = typeof p.nombre === 'string' ? p.nombre.slice(0, 30) : '';
    if (typeof p.foto === 'string' && p.foto.startsWith('data:image/')) return { nombre, foto: p.foto, ...(p.aro ? { aro: true } : {}) };
    if (DE_LA_APP.test(p.src ?? '')) return { nombre, src: p.src };
    return nombre ? { nombre } : null;
}

const lienzo = (w, h = w) => {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    return [c, c.getContext('2d')];
};
const imagenes = new Map();
function cargar(src) {
    if (!src) return Promise.resolve(null);
    if (!imagenes.has(src)) {
        const p = new Promise((ok) => {
            const im = new Image();
            im.onload = () => ok(im);
            im.onerror = () => ok(null);
            im.src = src;
        });
        imagenes.set(src, p);
        // Si no cargó (sin señal), la próxima vez se vuelve a pedir.
        p.then((x) => (x ? imagenes.set(src, x) : imagenes.delete(src)));
    }
    return imagenes.get(src);
}
const lista = (src) => {
    const x = src ? imagenes.get(src) : null;
    return x instanceof HTMLImageElement ? x : null;
};
// Los círculos ya armados. Por el objeto (el mismo en cada cuadro) y, si es otro igual, por su clave; con tope, para no comerse la memoria
// del iPhone mientras se prueban colores.
const LADO_BOLA = 432, LADO_RESPUESTA = 600; // en 4K la bola mide 332 y la respuesta, cuando crece, 600 (PF: «en la máxima calidad posible»)
const guardados = (tope) => {
    const porObjeto = new WeakMap(), porClave = new Map();
    return (objeto, clave, armar) => {
        const ya = porObjeto.get(objeto);
        if (ya) return ya;
        const k = clave();
        let c = porClave.get(k);
        if (!c) {
            c = armar();
            if (!c) return null;
            porClave.set(k, c);
            if (porClave.size > tope) {
                porClave.delete(porClave.keys().next().value); // el más viejo; si alguien lo sigue usando, lo tiene por su objeto
            }
        }
        porObjeto.set(objeto, c);
        return c;
    };
};
const recortar = (x, T, borde = 1) => {
    x.beginPath();
    x.arc(T / 2, T / 2, T / 2 - borde, 0, 7);
    x.clip();
};
const fuenteDe = (b) => (b?.tipo === 'foto' ? b.foto : b?.tipo === 'imagen' || b?.tipo === 'escudo' ? b.src : null);
const bolas = guardados(40);
function bolaDe(b) {
    if (!b) return null;
    return bolas(b, () => (b.tipo === 'dibujo' ? `d${JSON.stringify(b.aro)}` : `${b.tipo[0]}${b.logo ? 'l' : ''}${fuenteDe(b)}`), () => {
        const T = LADO_BOLA, im = lista(fuenteDe(b));
        if (b.tipo !== 'dibujo' && !im) return null;
        const [c, x] = lienzo(T);
        recortar(x, T);
        x.imageSmoothingQuality = 'high';
        if (b.tipo === 'dibujo') pintarDibujoAro(x, b.aro, T / 2, T / 2, 0, T / 2);
        else if (b.tipo === 'escudo' || b.logo) {
            x.fillStyle = '#F4F6F8';
            x.fillRect(0, 0, T, T);
            const k = (T * 0.66) / Math.max(im.naturalWidth, im.naturalHeight);
            x.drawImage(im, T / 2 - (im.naturalWidth * k) / 2, T / 2 - (im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k);
        } else x.drawImage(im, 0, 0, T, T);
        // El brillo de bola: una luz arriba a la izquierda y el borde apenas más oscuro.
        const g = x.createRadialGradient(T * 0.36, T * 0.24, 0, T * 0.5, T * 0.5, T * 0.62);
        g.addColorStop(0, 'rgba(255,255,255,.34)');
        g.addColorStop(0.45, 'rgba(255,255,255,0)');
        g.addColorStop(1, 'rgba(0,0,0,.28)');
        x.fillStyle = g;
        x.fillRect(0, 0, T, T);
        return quietoAsi(c);
    });
}
const respuestas = guardados(32);
function respuestaDe(p, color) {
    const fuente = p?.foto ?? p?.src;
    if (!fuente) return null;
    const escudo = !p.foto && p.src.startsWith('escudos-pf/'), conAro = escudo || Boolean(p.foto && p.aro);
    return respuestas(p, () => `${conAro ? color : ''}${fuente}`, () => {
        const T = LADO_RESPUESTA, im = lista(fuente);
        if (!im) return null;
        const [c, x] = lienzo(T);
        recortar(x, T);
        x.imageSmoothingQuality = 'high';
        if (!conAro) x.drawImage(im, 0, 0, T, T);
        else {
            // Con el aro del color de su fila: adentro, la foto o el escudo sobre blanco.
            x.fillStyle = color;
            x.fillRect(0, 0, T, T);
            x.beginPath();
            x.arc(T / 2, T / 2, T / 2 - T * 0.042, 0, 7);
            x.clip();
            // De fondo, blanco: el escudo va suelto, y una foto recortada puede venir sin fondo.
            const g = x.createLinearGradient(0, 0, 0, T);
            g.addColorStop(0, '#ffffff');
            g.addColorStop(1, '#dfe7ee');
            x.fillStyle = g;
            x.fillRect(0, 0, T, T);
            if (escudo) {
                const k = (T * 0.68) / Math.max(im.naturalWidth, im.naturalHeight);
                x.drawImage(im, T / 2 - (im.naturalWidth * k) / 2, T / 2 - (im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k);
            } else x.drawImage(im, T * 0.03, T * 0.03, T * 0.94, T * 0.94);
        }
        return quietoAsi(c);
    });
}
// La muestra de un círculo, en la edición.
export async function pintarMuestra(cv, b) {
    await cargar(fuenteDe(b));
    const im = bolaDe(b), c = cv.getContext('2d');
    c.clearRect(0, 0, cv.width, cv.height);
    if (!im) return;
    c.imageSmoothingQuality = 'high';
    c.drawImage(im, 0, 0, cv.width, cv.height);
}
// Sin gráfica todavía: la bola de la fila con el aro amarillo y el tilde.
const tildes = new WeakMap();
function conTilde(base) {
    if (!base) return null;
    if (!tildes.has(base)) {
        const T = LADO_BOLA, [c, x] = lienzo(T);
        x.drawImage(base, 0, 0);
        x.lineCap = x.lineJoin = 'round';
        x.strokeStyle = '#FFE600';
        x.lineWidth = T * 0.07;
        x.beginPath();
        x.arc(T / 2, T / 2, T / 2 - T * 0.035 - 1, 0, 7);
        x.stroke();
        for (const [color, ancho] of [['#0b0b0b', 0.15], ['#ffffff', 0.085]]) {
            x.strokeStyle = color;
            x.lineWidth = T * ancho;
            x.beginPath();
            x.moveTo(T * 0.32, T * 0.52);
            x.lineTo(T * 0.45, T * 0.65);
            x.lineTo(T * 0.69, T * 0.37);
            x.stroke();
        }
        tildes.set(base, quietoAsi(c));
    }
    return tildes.get(base);
}
// No supo (PF, 24/12/2026: «que tenga el fondo rojo y la X que sea blanca»).
let cruz = null;
function fallo() {
    if (cruz) return cruz;
    const T = LADO_BOLA, [c, x] = lienzo(T);
    recortar(x, T);
    const g = x.createLinearGradient(0, 0, 0, T);
    g.addColorStop(0, '#F0364A');
    g.addColorStop(1, '#B9121F');
    x.fillStyle = g;
    x.fillRect(0, 0, T, T);
    x.strokeStyle = '#ffffff';
    x.lineWidth = T * 0.095;
    x.lineCap = 'round';
    const a = T * 0.34, b = T * 0.66;
    x.beginPath();
    x.moveTo(a, a);
    x.lineTo(b, b);
    x.moveTo(b, a);
    x.lineTo(a, b);
    x.stroke();
    return (cruz = quietoAsi(c));
}
// La sombra, suave (PF: «que no parezca de golpe»): dos capas, una ancha y tenue y otra más cerca del borde. Va en una hoja aparte, con
// lugar para que se apague del todo: [transparencia, qué tan difusa, cuánto baja], en partes del lado del círculo.
let sombra = null;
function laSombra() {
    if (sombra) return sombra;
    const L = 200, aire = 60, w = L + 2 * aire, [doble, x] = lienzo(2 * w, w), [s, y] = lienzo(w);
    for (const [alfa, difusa, baja] of [[0.34, 0.2, 0.05], [0.22, 0.07, 0.018]]) {
        x.shadowColor = `rgba(0,0,0,${alfa})`;
        x.shadowBlur = difusa * L;
        x.shadowOffsetX = w;
        x.shadowOffsetY = baja * L;
        x.beginPath();
        x.arc(w / 2, w / 2, L / 2, 0, 7);
        x.fillStyle = '#000';
        x.fill();
    }
    y.drawImage(doble, w, 0, w, w, 0, 0, w, w);
    return (sombra = { c: s, k: w / L });
}

// ---------- El número de cada fila ----------
// Derecho, centrado por lo que se ve (con su borde negro) y nunca más grande que la bola (PF, 24/12/2026: «el tope superior e inferior
// tiene que ser la bola»): los cinco del mismo alto, el más grande con el que todos entran enteros en el círculo.
const LETRA = "800 100px 'Montserrat Subtitulos'";
const numeros = new Map(), LADO_NUMERO = 900, ALTO_GUARDADO = 320; // en 4K mide 268 de alto
function numero(n) {
    if (numeros.has(n)) return numeros.get(n);
    const L = LADO_NUMERO, c = Object.assign(document.createElement('canvas'), { width: L, height: L }), x = c.getContext('2d', { willReadFrequently: true });
    x.font = LETRA.replace('100px', '640px');
    const conSuLetra = document.fonts?.check?.(x.font) ?? true;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    x.strokeStyle = '#0b0b0b';
    x.lineWidth = 92;
    x.strokeText(n, L / 2, L / 2);
    x.fillStyle = '#FFE600';
    x.fillText(n, L / 2, L / 2);
    const d = x.getImageData(0, 0, L, L).data;
    let a = L, b = 0, q = L, z = 0;
    for (let i = 3; i < d.length; i += 4) {
        if (d[i] <= 8) continue;
        const p = (i - 3) / 4, X = p % L, Y = (p / L) | 0;
        a = Math.min(a, X);
        b = Math.max(b, X);
        q = Math.min(q, Y);
        z = Math.max(z, Y);
    }
    if (b < a) return null; // todavía sin la letra
    const w = b - a + 1, h = z - q + 1;
    // Cuánto se aleja del centro, por cada 1 de alto: lo que tiene que entrar en el radio de la bola.
    let lejos = 0;
    for (let i = 3; i < d.length; i += 4) {
        if (d[i] <= 8) continue;
        const p = (i - 3) / 4;
        lejos = Math.max(lejos, ((p % L) - a - w / 2) ** 2 + (((p / L) | 0) - q - h / 2) ** 2);
    }
    // Se guarda recortado y al tamaño que hace falta: la hoja grande es solo para medirlo.
    const k = ALTO_GUARDADO / h, [chico, y] = lienzo(Math.ceil(w * k), ALTO_GUARDADO);
    y.imageSmoothingQuality = 'high';
    y.drawImage(c, a, q, w, h, 0, 0, chico.width, chico.height);
    c.width = c.height = 1;
    const r = { c: quietoAsi(chico), w: chico.width, h: chico.height, radio: Math.sqrt(lejos) / h };
    if (conSuLetra) numeros.set(n, r); // con otra letra (todavía no cargó la suya) no se guarda
    return r;
}
let alto = 0;
export function altoNumero() {
    if (!alto) {
        const N = FILAS.map((n) => numero(String(n)));
        if (N.some((x) => !x)) return 134;
        const medido = Math.floor(D / 2 / Math.max(...N.map((x) => x.radio)));
        if (numeros.size < FILAS.length) return medido;
        alto = medido;
    }
    return alto;
}
function ponerNumero(c, n, x, y, k) {
    const g = numero(n);
    if (!g) return;
    const h = altoNumero() * k, w = (g.w * h) / g.h;
    c.imageSmoothingQuality = 'high';
    c.drawImage(g.c, x - w / 2, y - h / 2, w, h);
}

export async function prepararCuenta(r) {
    const fuentes = [...(r.bolas ?? []).map(fuenteDe), ...(r.puestos ?? []).map((p) => p?.foto ?? p?.src)].filter(Boolean);
    await Promise.all([document.fonts?.load(LETRA, '54321Á').catch(() => {}), ...[...new Set(fuentes)].map(cargar)]);
    laSombra();
    altoNumero();
}

// ---------- Los tiempos ----------
export const PREVIA = 0.35; // si no arranca con el video, entra todo junto en estos segundos de antes
export const PRIMERA = 0.3; // lo menos entre que está todo puesto y la primera respuesta
export const ENTRE = 0.3; // y entre una respuesta y la siguiente
const SIGUE = 1.1; // sin marcarla, la fila que sigue se enciende esto después de completar la anterior
export const AL_FINAL = 2.4;
const finito = (x) => Number.isFinite(x) && x < 1e8; // 1e9: todavía sin marcar (en cargar video)
const marcadas = (r, marcas = r.aciertos) => (marcas ?? []).filter((a) => a.k >= 0 && a.k < PUESTOS && finito(a.momento)).sort((a, b) => a.momento - b.momento);
// { cuenta: cuándo dice cada número, salen: cuándo se van, de: cuándo se enciende cada fila, hecha: cuándo se completó, A: las respuestas
// en orden }. Lo que todavía no pasó, Infinity.
export function tiemposCuenta(r, marcas = r.aciertos) {
    const e0 = r.entra ?? 0, A = marcadas(r, marcas), fin = finito(r.fin) ? r.fin : Infinity;
    const cuenta = FILAS.map((_, f) => (finito(r.cuenta?.[f]) ? r.cuenta[f] : Infinity));
    const ultimo = Math.max(e0, ...cuenta.filter(finito));
    const de = [], hecha = [];
    for (let f = 0; f < FILAS.length; f++) {
        const suyas = A.filter((a) => filaDe(a.k) === f), primera = suyas[0]?.momento ?? Infinity, antes = f ? hecha[f - 1] : -Infinity;
        const pedida = (marcas ?? []).find((a) => a.k === PRIMERO[f] && finito(a.aparece))?.aparece;
        let d = finito(pedida) ? pedida : f ? antes + SIGUE : finito(primera) ? Math.max(ultimo + 0.5, primera - 2.2) : Infinity;
        d = Math.max(d, f ? antes + 0.05 : ultimo + 0.1);
        if (finito(primera)) d = Math.min(d, primera - 0.1);
        de.push(d);
        hecha.push(suyas.length >= FILAS[f] ? suyas.at(-1).momento : Infinity);
    }
    const salen = Math.min(Math.max(finito(r.salen) ? r.salen : de[0], ultimo + 0.2), A[0]?.momento ?? Infinity, fin);
    return { cuenta, salen, de, hecha, A };
}
// Las respuestas con sus momentos de verdad: después de que está todo puesto y sin pisarse.
export function conMomentos(r, marcas) {
    let piso = (r.entra ?? 0) + PRIMERA;
    return marcas.map((a) => {
        if (!finito(a.momento)) return a;
        const momento = Math.round(Math.max(piso, a.momento) * 1000) / 1000;
        piso = momento + ENTRE;
        return { ...a, momento };
    });
}
// Cuándo termina con todo contestado: cuando la última ya se acomodó.
export const finCompleto = (r, marcas = r.aciertos) => Math.round((Math.max(r.entra ?? 0, ...marcadas(r, marcas).map((a) => a.momento)) + 1.3) * 1000) / 1000;
export const finCuenta = (r) => (finito(r.fin) ? r.fin : finCompleto(r));
// Un pop suave con cada número, otro con cada respuesta y el «no» si no supo.
export function eventosCuenta(r) {
    const T = tiemposCuenta(r);
    return [...T.cuenta.filter(finito).map((t) => ({ tipo: 'pop', t, vol: 0.5 })), ...T.A.map((a) => ({ tipo: a.cat === 1 ? 'no' : 'pop', t: a.momento }))].sort((a, b) => a.t - b.t);
}

// ---------- El dibujo ----------
const cl = (x) => Math.max(0, Math.min(1, x));
const tramo = (t, a, d) => (t >= a ? cl((t - a) / d) : 0); // con a = Infinity, 0
const frena = (q) => 1 - (1 - q) ** 3;
const suave = (q) => q * q * (3 - 2 * q);
const rebote = (q) => 1 + 2.7 * (q - 1) ** 3 + 1.7 * (q - 1) ** 2;
const monte = (q) => Math.sin(Math.PI * q);

function bola(c, im, x, y, k, alfa = 1) {
    if (!im || alfa <= 0.003) return;
    const d = D * k, S = laSombra(), s = d * S.k;
    c.save();
    c.globalAlpha *= alfa;
    c.drawImage(S.c, x - s / 2, y - s / 2, s, s);
    c.drawImage(im, x - d / 2, y - d / 2, d, d);
    c.restore();
}
// El nombre de la respuesta, abajo, mientras está grande: como en la muestra, inclinado y en blanco.
function nombre(c, texto, x, y) {
    c.save();
    c.font = LETRA;
    const tam = 42, ancho = (c.measureText(texto).width * tam) / 100, lx = Math.max(ancho / 2 + 40, Math.min(ANCHO - ancho / 2 - 40, x));
    c.translate(lx, y);
    c.transform(1, 0, -0.16, 1, 0, 0);
    c.scale(tam / 100, tam / 100);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.strokeStyle = '#0b0b0b';
    c.lineWidth = 20;
    c.strokeText(texto, 0, 0);
    c.fillStyle = '#ffffff';
    c.fillText(texto, 0, 0);
    c.restore();
}
function escena(c, t, r, marcas) {
    const e0 = r.entra ?? 0;
    c.save();
    if (t < e0) {
        if (e0 < PREVIA || t < e0 - PREVIA) return c.restore();
        const q = frena(tramo(t, e0 - PREVIA, PREVIA)), s = 0.94 + 0.06 * q;
        c.globalAlpha *= q;
        c.translate(ANCHO / 2, CENTRO + 40 * (1 - q));
        c.scale(s, s);
        c.translate(-ANCHO / 2, -CENTRO);
    }
    const T = tiemposCuenta(r, marcas), fin = finito(r.fin) ? r.fin : Infinity, alFinal = suave(tramo(t, fin, 0.35));
    const porLugar = new Map(T.A.map((a, i) => [a.k, { a, sigue: T.A[i + 1]?.momento ?? Infinity }]));
    const arriba = [], opacas = suave(tramo(t, T.de[0], 0.4)) * (1 - alFinal), sale = suave(tramo(t, T.salen, 0.28));
    FILAS.forEach((n, f) => {
        const pulso = monte(tramo(t, T.cuenta[f], 0.32)), yaEsta = suave(tramo(t, T.de[f], 0.3));
        // Encendida: desde que arranca su consigna hasta que se completa (o termina la ronda).
        const activa = suave(tramo(t, T.de[f], 0.35)) * (1 - suave(tramo(t, Math.min(T.hecha[f] + 0.3, fin), 0.3)));
        const prendida = Math.max(suave(tramo(t, T.cuenta[f], 0.14)), yaEsta, alFinal), opaca = opacas * (1 - yaEsta);
        for (let i = 0; i < n; i++) {
            const k = PRIMERO[f] + i, [x, y] = lugar(k), L = porLugar.get(k), m = L?.a.momento ?? Infinity;
            const brinco = monte(tramo(t, T.hecha[f] + 0.75 + i * 0.05, 0.36)), ola = monte(tramo(t, fin + f * 0.09 + i * 0.03, 0.42));
            let tam = 1 + 0.13 * pulso + 0.07 * brinco + 0.1 * ola;
            const b = r.bolas?.[k] ?? BOLA_NORMAL, fondo = bolaDe(b);
            if (t < m) {
                // La que sigue en la fila encendida brilla en amarillo, de a poco.
                const luz = activa * (i ? suave(tramo(t, porLugar.get(k - 1)?.a.momento ?? Infinity, 0.25)) : 1);
                if (luz > 0.003) {
                    const late = luz * (0.75 + 0.25 * Math.sin((t - T.de[f]) * 5)), g = c.createRadialGradient(x, y, D * 0.3, x, y, D * 0.86);
                    g.addColorStop(0, `rgba(255,230,0,${0.85 * late})`);
                    g.addColorStop(1, 'rgba(255,230,0,0)');
                    c.fillStyle = g;
                    c.fillRect(x - D, y - D, 2 * D, 2 * D);
                    tam += 0.05 * luz;
                }
                bola(c, fondo, x, y, tam, (0.45 + 0.55 * prendida) * (1 - 0.32 * opaca));
                continue;
            }
            // La respuesta: crece con su nombre y se acomoda; si la que sigue llega enseguida, antes.
            const mal = L.a.cat === 1, e = tramo(t, m, 0.34), p = r.puestos?.[k];
            const baja = L.sigue < m + 0.95 ? suave(tramo(t, Math.max(m + 0.3, L.sigue - 0.06), 0.2)) : suave(tramo(t, m + 0.95, 0.32));
            const grande = mal ? 0.16 * monte(tramo(t, m, 0.4)) : 0.62 * Math.min(1.12, rebote(e)) * (1 - baja);
            const im = mal ? fallo() : respuestaDe(p, b.color) ?? conTilde(fondo), dice = mal ? '' : String(p?.nombre ?? '').trim().toLocaleUpperCase('es');
            const pinta = () => {
                if (e < 0.35) bola(c, fondo, x, y, tam, 1);
                bola(c, im, x, y, tam + grande, cl(e * 3.2));
                if (!dice || baja >= 1) return;
                c.save();
                c.globalAlpha *= suave(tramo(t, m + 0.1, 0.18)) * (1 - baja);
                nombre(c, dice, x, y + D * 0.5 * (1 + grande) + 12);
                c.restore();
            };
            if (grande > 0.02) arriba.push(pinta);
            else pinta();
        }
        // El número: aparece cuando lo dice y se queda; se van los cinco juntos.
        const q = tramo(t, T.cuenta[f], 0.2);
        if (q > 0 && sale < 1) arriba.unshift(() => {
            c.save();
            c.globalAlpha *= cl(q * 4) * (1 - sale);
            ponerNumero(c, String(n), ANCHO / 2, BASE - f * PY, (0.6 + 0.4 * frena(q)) * (1 - 0.12 * sale));
            c.restore();
        });
    });
    for (const p of arriba) p();
    c.restore();
}

// ---------- Para la edición: sobre la vista previa ----------
// El marco de un lugar (o de toda su fila), al elegirlo.
export function marcarLugares(c, lugares) {
    const S = c.canvas.width / ANCHO;
    c.save();
    c.setTransform(S, 0, 0, S, 0, c.canvas.height / 2 - CENTRO * S);
    c.lineWidth = 7;
    c.strokeStyle = '#19e065';
    for (const k of lugares) {
        const [x, y] = lugar(k);
        c.beginPath();
        c.arc(x, y, D / 2 + 7, 0, 7);
        c.stroke();
    }
    c.restore();
}
// El número de cada lugar, chiquito: en qué orden se llenan.
export function dibujarOrden(c, cuales) {
    const S = c.canvas.width / ANCHO;
    c.save();
    c.setTransform(S, 0, 0, S, 0, c.canvas.height / 2 - CENTRO * S);
    c.font = "800 30px 'Montserrat Subtitulos'";
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const k of cuales) {
        const [x, y] = lugar(k);
        c.beginPath();
        c.arc(x + 52, y + 52, 23, 0, 7);
        c.fillStyle = '#FFE600';
        c.fill();
        c.lineWidth = 4;
        c.strokeStyle = '#0b0b0b';
        c.stroke();
        c.fillStyle = '#0b0b0b';
        c.fillText(String(k + 1), x + 52, y + 54);
    }
    c.restore();
}
// Qué lugar está en un punto de la vista previa (x, y de 0 a 1), o -1.
export function lugarEn(x, y) {
    const X = x * ANCHO, Y = (y - 0.5) * VISTA_CUENTA.alto + CENTRO;
    for (let k = 0; k < PUESTOS; k++) {
        const [lx, ly] = lugar(k);
        if (Math.hypot(X - lx, Y - ly) < D / 2 + 6) return k;
    }
    return -1;
}

// ---------- La cancha: 1920 × 1080, el tablero de «Cargar video» ----------
export function dibujarCuentaCancha(c, t, r, marcas = r.aciertos) {
    const S = c.canvas.width / 1920;
    c.save();
    c.setTransform(S, 0, 0, S, 0, 0);
    const g = c.createRadialGradient(960, 600, 100, 960, 540, 1150);
    g.addColorStop(0, '#1c2a22');
    g.addColorStop(1, '#070a08');
    c.fillStyle = g;
    c.fillRect(0, 0, 1920, 1080);
    c.translate(960, 540);
    c.scale(0.98, 0.98);
    c.translate(-ANCHO / 2, -CENTRO);
    escena(c, t, r, marcas);
    c.restore();
}

// ---------- El video: sin fondo, para encima de la grabación ----------
// La vista previa de Rondas: la franja de la pirámide.
export const VISTA_CUENTA = { ancho: ANCHO, alto: 1080 };
export const SALIDA_CUENTA = { ancho: ANCHO * 2, alto: ALTO * 2 };
export const ENCUADRE_CUENTA = { escala: { min: 0.5, max: 1 }, posY: { min: -1600, max: 1600 } };
function encuadreDe(r) {
    const E = ENCUADRE_CUENTA, k = Math.max(E.escala.min, Math.min(E.escala.max, Number(r.escala) || 1));
    const dy = -Math.max(E.posY.min, Math.min(E.posY.max, Number(r.posY) || 0)) / 2;
    return { k, ox: (ANCHO / 2) * (1 - k), oy: CENTRO * (1 - k) + dy };
}
export function dibujarCuentaVideo(c, t, r, marcas = r.aciertos, { fondo = true, recorte = false } = {}) {
    const S0 = c.canvas.width / ANCHO, vista = c.canvas.height < ALTO * S0 - 1;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (fondo && !recorte) {
        c.fillStyle = MAGENTA;
        c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    } else c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    if (vista) {
        c.translate(0, c.canvas.height / 2 - CENTRO * S0);
        c.scale(S0, S0);
    } else {
        const Q = encuadreDe(r);
        c.translate(Q.ox * S0, Q.oy * S0);
        c.scale(S0 * Q.k, S0 * Q.k);
    }
    escena(c, t, r, marcas);
    c.restore();
}
