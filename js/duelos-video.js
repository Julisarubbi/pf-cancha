// «Mano a mano» (PF, 21/12/2026): «el mejor defensor que enfrentaste», por ejemplo. Dos gráficas, una a la izquierda y
// otra a la derecha; el hincha dice cuál es mejor y el otro se va. El que gana se queda a la izquierda y por la derecha
// entra el siguiente, hasta que queda uno. Es lo que PF aprobó en las maquetas del 21/12/2026:
//   - Las gráficas, como las del taller (la foto llena el círculo y alrededor va el aro fino), lo más grandes posible
//     sin salirse de los márgenes de los costados de la plantilla de portada (46 y 1034 de 1080). El nombre, en su
//     placa, termina justo en la parte de abajo del círculo, sombra incluida.
//   - Al elegir aparece la flecha, una V acostada que se abre hacia el elegido (> si es el de la izquierda, < si es el
//     de la derecha), siempre encima de las dos gráficas. Cae como un sello (la A de las maquetas): aparece un poco
//     más grande y se asienta en su tamaño, sin rebote; se va achicándose un poco mientras se desvanece, justo antes
//     de que empiecen a moverse.
//   - Si gana el de la izquierda, el de la derecha sigue de largo hacia la derecha y, mientras se va, entra el
//     siguiente. Si gana el de la derecha, los dos se corren juntos hacia la izquierda, a la misma velocidad, como si
//     lo empujara: el de la izquierda sale de la pantalla y el ganador queda en su lugar.
//   - Al final, el último que quedó se va despacio al centro.
//   - La presentación (opcional; qué jugadores pasan y en qué orden se elige en Rondas): pasan de a dos, sin nombres,
//     el de la izquierda desde la izquierda y el de la derecha desde la derecha; se quedan un instante y cada uno se va
//     para su lado mientras entran los dos siguientes, como en el pan y queso. Mientras tanto, en el medio, la flecha
//     da vueltas. Al final entran los dos del primer duelo y se quedan.
//   - La flecha se pinta como un aro del taller: uno a tres colores y un dibujo (un color, mitades, franjas, bastones,
//     banda, salvavidas), con su borde (r.flecha).
//
// El mismo dibujo va en dos lugares:
// - La cancha (dibujarDuelosCancha): 1920 × 1080, sobre un fondo oscuro, para jugar con el celular acostado y en la
//   pantalla de cargar video.
// - El video (dibujarDuelosVideo): sin fondo (transparente o magenta, en 4K), en 1080 × 1920, para ponerlo encima de la
//   grabación, con su escala y su altura.
//
// La ronda trae: jugadores [{ id, nombre, foto, placa? }] en orden (los dos primeros son el primer duelo; la foto, la gráfica
// entera con su aro; placa, si sus colores se eligieron a mano), placas ('iguales': todos con `placa` { fondo, letra,
// sombra }; si no, cada uno con los colores de su aro), flecha { colores, dibujo, cantidad, sentido, borde }, flechas
// ('propias': cada elección, con la del que ganó; ver flechaDeJugador), aciertos
// [{ k, cat, momento, aparece? }] (k: el duelo; cat: 0 si eligió al de la izquierda, 1 si eligió al de la derecha;
// aparece: cuándo entra el de la derecha de ese duelo, si se eligió), desde (cuándo arranca la presentación; null, sola),
// presentacion (los ids que pasan, en orden; si no está, los `tandas` pares que siguen en la lista) y fin (cuándo
// terminó, si quedó un duelo sin elegir).

import { MAGENTA } from './motor-magenta.js';
import { quietoAsi } from './nitidez.js';
import { aroLimpio, pintarDibujoAro, dibujoDeColores } from './dibujos-aro.js';

// ---------- Las imágenes ----------
const imagenes = new Map();
function cargar(src) {
    if (!src) return Promise.resolve(null);
    if (imagenes.has(src)) return imagenes.get(src);
    const p = new Promise((ok) => {
        const im = new Image();
        im.onload = () => ok(im);
        im.onerror = () => ok(null);
        im.src = src;
    });
    imagenes.set(src, p);
    p.then((im) => imagenes.set(src, im ?? null));
    return p;
}
const lista = (src) => {
    const im = src ? imagenes.get(src) : null;
    return im instanceof Image ? im : null;
};
export async function prepararDuelos(r) {
    try {
        await document.fonts?.load('46px Anton');
    } catch {
        /* sigue con la del sistema */
    }
    await Promise.all((r.jugadores ?? []).map((j) => cargar(j?.foto)));
    for (const j of r.jugadores ?? []) placaDeGrafica(j?.foto);
}

// ---------- La placa de cada uno ----------
// PF, 21/12/2026: «los nombres de cada gráfica deben ser personalizados de acuerdo a la gráfica». Los colores salen del
// aro de su gráfica, leído en la imagen (así anda igual con las del taller y con las subidas): el fondo es el que más
// ocupa; la letra, otro color del aro si se lee bien encima (si no, blanco o negro), y la sombra, el que queda.
const placasLeidas = new Map();
const radios = new Map(); // de la misma lectura, dónde termina el círculo adentro de la imagen (ver ladoDe)
const flechasLeidas = new Map(); // de la misma lectura, el dibujo de su flecha (ver flechaDeJugador)
const luz = (c) => {
    const [r, g, b] = c.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a, b) => (Math.max(luz(a), luz(b)) + 0.05) / (Math.min(luz(a), luz(b)) + 0.05);
const aHex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
function placaDeGrafica(src) {
    if (!src) return null;
    if (placasLeidas.has(src)) return placasLeidas.get(src);
    const im = lista(src);
    if (!im) return null; // todavía no cargó
    const N = 600, medio = N / 2;
    const cv = document.createElement('canvas');
    cv.width = cv.height = N;
    const c = cv.getContext('2d', { willReadFrequently: true });
    c.drawImage(im, 0, 0, N, N);
    const px = c.getImageData(0, 0, N, N).data;
    const grupos = [], hasta = [];
    for (let i = 0; i < 720; i++) {
        const cos = Math.cos((i / 360) * Math.PI), sen = Math.sin((i / 360) * Math.PI);
        const en = (radio) => (Math.floor(medio + radio * sen) * N + Math.floor(medio + radio * cos)) * 4;
        // De afuera para adentro, hasta el borde de la gráfica; el aro mide unos 6 px, así que se lee 3 más adentro.
        let radio = medio - 1;
        while (radio > medio * 0.6 && px[en(radio) + 3] < 200) radio--;
        if (radio <= medio * 0.6) continue;
        hasta.push((radio + 1) / medio);
        const o = en(radio - 2.5);
        const color = [px[o], px[o + 1], px[o + 2]];
        const g = grupos.find((x) => Math.hypot(...x.suma.map((v, k) => v / x.n - color[k])) < 70);
        if (g) {
            g.n++;
            g.suma = g.suma.map((v, k) => v + color[k]);
            g.x += cos;
            g.y += sen;
        } else grupos.push({ n: 1, suma: color, x: cos, y: sen });
    }
    const borde = hasta.sort((a, b) => a - b)[hasta.length >> 1];
    if (hasta.filter((x) => Math.abs(x - borde) < 0.02).length > 560) radios.set(src, borde);
    const total = grupos.reduce((s, g) => s + g.n, 0);
    const colores = grupos.filter((g) => g.n > total * 0.05).sort((a, b) => b.n - a.n).map((g) => {
        const m = g.suma.map((v) => v / g.n);
        return Math.min(...m) > 235 ? [255, 255, 255] : m;
    });
    // Si el blanco le gana por poco a un color (los bastones de Racing), el fondo es el color.
    const cuenta = grupos.map((g) => g.n).sort((a, b) => b - a);
    if (colores.length > 1 && colores[0].every((v) => v === 255) && cuenta[0] < cuenta[1] * 1.6) colores.unshift(...colores.splice(1, 1));
    const placa = placaDeColores(colores);
    placasLeidas.set(src, placa);
    const deFlecha = grupos.filter((g) => g.n > total * 0.05).sort((a, b) => b.n - a.n).map((g) => {
        const m = g.suma.map((v) => v / g.n);
        const rgb = Math.min(...m) > 235 ? [255, 255, 255] : m;
        return { hex: aHex(rgb), gris: Math.max(...rgb) - Math.min(...rgb) < 28, parte: g.n / total, x: (g.x / g.n + 1) / 2, y: (g.y / g.n + 1) / 2 };
    });
    flechasLeidas.set(src, dibujoDeColores([...deFlecha.filter((c) => !c.gris), ...deFlecha.filter((c) => c.gris)]));
    return placa;
}
// La misma, para una gráfica de otro juego.
export async function placaDeImagen(src) {
    await cargar(src);
    return placaDeGrafica(src);
}
// La placa con unos colores ([r, g, b], el principal primero): los del aro, o los de una bandera o un escudo.
export function placaDeColores(colores) {
    if (!colores.length) return null;
    const [fondo, ...otros] = colores;
    const seLee = otros.filter((x) => contraste(fondo, x) >= 3.5).sort((a, b) => contraste(fondo, b) - contraste(fondo, a))[0];
    const letra = seLee ?? (contraste(fondo, [255, 255, 255]) >= 3.5 ? [255, 255, 255] : [11, 11, 11]);
    const sombra = otros.find((x) => x !== seLee) ?? letra;
    return { fondo: aHex(fondo), letra: aHex(letra), sombra: aHex(sombra) };
}
// La que va: la misma para todos (r.placas 'iguales'), la elegida a mano para ese jugador (j.placa) o la de su gráfica.
export function placaDeJugador(r, j) {
    if (r?.placas === 'iguales') return placaDe(r);
    return placaDe({ placa: { ...(placaDeGrafica(j?.foto) ?? {}), ...(j?.placa ?? {}) } });
}

// ---------- Las medidas (en el cuadro de 1080 × 1920) ----------
// Las gráficas tocan los márgenes de los costados de la plantilla de portada (46 y 1034).
export const R = 232, Y = 1330, XI = 46 + R, XD = 1034 - R, CX = 540;
const FUERA = R + 70; // del borde de la pantalla para afuera
// Las del taller miden 3375 y el aro llega a 1600 del centro: la imagen va un poco más grande que el círculo.
const IMAGEN = 3375 / 3200;

// ---------- Los tiempos ----------
// Cada duelo k: el de la derecha entra en e (ENTRA, frenando); se elige en d (la marca, al menos ELIGE_MIN después de
// que llegó); la flecha está de d a m = d + MUESTRA y ahí todo se mueve: el que pierde a la derecha se va en SALE, o los
// dos se corren en CORRE. El siguiente entra un poco después de m (o cuando se eligió en Rondas, con «Entra»).
// La presentación: cada tanda entra en ENTRA_T, se queda QUEDA_T y se va en SALE_T; la siguiente entra PASO después.
export const ENTRA = 0.5, ELIGE_MIN = 0.1, MUESTRA = 0.45, SALE = 0.4, CORRE = 0.6, CENTRO = 0.6;
const DESPUES = { 0: 0.2, 1: 0.18 }; // cuánto después de m entra el siguiente (según quién ganó)
export const PASO = 0.7, ESPERA = 0.6;
const ENTRA_T = 0.3, QUEDA_T = 0.3, SALE_T = 0.25, GIRO = 1.2; // GIRO: lo que tarda la flecha en dar una vuelta
export const SELLO = 0.16, SE_VA = 0.14;
const MAX_TANDAS = 8;

const finito = (x) => Number.isFinite(x) && x < 1e8; // 1e9: todavía sin marcar (en cargar video)
const primeraRespuesta = (r) => {
    const a = (r.aciertos ?? []).find((x) => x.k === 0);
    return a && finito(a.momento) ? a.momento : Infinity;
};
// Los que pueden pasar en la presentación (todos menos los del primer duelo, que entran al final y se quedan) y los que
// pasan: los elegidos en Rondas o, si no se eligió, los que siguen en la lista (r.tandas pares).
export const puedenPasarDuelos = (r) => (r.jugadores ?? []).slice(2).map((j) => j.id);
export function listaPresentacionDuelos(r) {
    const pueden = puedenPasarDuelos(r);
    if (Array.isArray(r.presentacion)) return r.presentacion.filter((id, i, a) => pueden.includes(id) && a.indexOf(id) === i);
    const n = Math.max(0, Math.min(MAX_TANDAS, Math.round(Number(r.tandas) || 0)));
    return pueden.slice(0, 2 * n);
}
// La presentación: { desde, ids (los que llegan a pasar), tandas: [[id, id?]…], e0 (cuándo entran los del primer duelo) }.
// Sola (r.desde null), termina para que los del primer duelo lleguen ESPERA antes de la primera respuesta. Pasan las
// tandas que entran antes de eso; si se la corre más tarde, pasan menos.
export function presentacionDuelos(r) {
    const todos = listaPresentacionDuelos(r);
    const T = Math.ceil(todos.length / 2);
    const a0 = primeraRespuesta(r);
    let desde;
    if (r.desde != null && Number.isFinite(Number(r.desde))) desde = Math.max(0, Number(r.desde));
    else desde = Number.isFinite(a0) ? Math.max(0, a0 - ESPERA - ENTRA - T * PASO) : 0;
    const caben = Number.isFinite(a0) ? Math.max(0, Math.min(T, Math.floor((a0 - ELIGE_MIN - ENTRA - desde) / PASO + 1e-6))) : T;
    const ids = todos.slice(0, caben * 2);
    const tandas = [];
    for (let i = 0; i < ids.length; i += 2) tandas.push(ids.slice(i, i + 2));
    return { desde, ids, tandas, e0: desde + tandas.length * PASO };
}
// Hasta dónde puede arrancar la presentación: que los del primer duelo lleguen antes de la primera respuesta.
export const limitesPresentacionDuelos = (r) => [0, Math.max(0, primeraRespuesta(r) - ELIGE_MIN - ENTRA)];

// Los tiempos de cada duelo con estas marcas: [{ k, e, d, m, cat, izq, der }] (d y m Infinity si todavía no se eligió).
// Los duelos que vienen después de uno sin elegir no aparecen.
export function tiemposDuelos(r, marcas = r.aciertos) {
    const n = (r.jugadores ?? []).length;
    const out = [];
    let e = presentacionDuelos(r).e0;
    let izq = 0;
    for (let k = 0; k < n - 1; k++) {
        const a = (marcas ?? []).find((x) => x.k === k);
        if (k > 0) {
            const antes = out[k - 1];
            const solo = antes.m + DESPUES[antes.cat];
            e = a && Number.isFinite(a.aparece) ? Math.max(solo, a.aparece) : solo;
        }
        if (!a || !finito(a.momento)) {
            out.push({ k, e, d: Infinity, m: Infinity, cat: null, izq, der: k + 1 });
            break;
        }
        const d = Math.max(a.momento, e + ENTRA + ELIGE_MIN);
        const cat = a.cat === 1 ? 1 : 0;
        out.push({ k, e, d, m: d + MUESTRA, cat, izq, der: k + 1 });
        if (cat === 1) izq = k + 1;
    }
    return out;
}
// Cuándo arranca a irse al centro el que quedó: después del último duelo o, si quedó uno sin elegir, cuando terminó.
export function alCentroDuelos(r, D = tiemposDuelos(r)) {
    const n = (r.jugadores ?? []).length;
    const ultimo = D.at(-1);
    if (!ultimo) return Infinity;
    // Si el último lo ganó el de la derecha, va derecho al centro, sin pasar por la izquierda (PF, 21/12/2026).
    if (D.length === n - 1 && Number.isFinite(ultimo.m)) return ultimo.cat === 1 ? ultimo.m : ultimo.m + 0.7;
    return Number.isFinite(r.fin) ? r.fin + 0.2 : Infinity;
}
// Hasta cuándo se mueve algo (para la duración).
export function finDuelos(r) {
    const D = tiemposDuelos(r);
    const c = alCentroDuelos(r, D);
    return Math.max(Number.isFinite(c) ? c + CENTRO : 0, Number.isFinite(r.fin) ? r.fin : 0, ...D.filter((x) => Number.isFinite(x.m)).map((x) => x.m + CORRE));
}
// Los sonidos: un woosh cada vez que asoma una tanda de la presentación o el que entra por la derecha, y el pop cuando
// aparece la flecha.
export function eventosDuelos(r) {
    const P = presentacionDuelos(r);
    const ev = P.tandas.map((_, i) => ({ tipo: 'otra', t: P.desde + i * PASO + 0.1 }));
    for (const x of tiemposDuelos(r)) {
        ev.push({ tipo: 'otra', t: x.e + 0.1 });
        if (Number.isFinite(x.d)) ev.push({ tipo: 'pop', t: x.d });
    }
    return ev.sort((a, b) => a.t - b.t);
}

// ---------- El dibujo ----------
const cl = (x) => Math.max(0, Math.min(1, x));
const tramo = (t, a, d) => cl((t - a) / d);
const lerp = (a, b, q) => a + (b - a) * q;
const suave = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const sale = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * x); // arranca despacio y se va rápido
const llega = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3)); // entra rápido y frena
const HEX = /^#[0-9a-f]{6}$/i;
export const PLACA_NORMAL = { fondo: '#0B0B0B', letra: '#FFFFFF', sombra: '#FFD23F' };
export const FLECHA_NORMAL = { colores: ['#FFD23F'], dibujo: 'uno', cantidad: 8, sentido: 'baja', borde: '#0A0F0C' };
export const placaDe = (r) => Object.fromEntries(Object.entries(PLACA_NORMAL).map(([k, v]) => [k, HEX.test(r?.placa?.[k] ?? '') ? r.placa[k] : v]));
export function flechaDe(r) {
    const a = aroLimpio({ ...FLECHA_NORMAL, ...(r?.flecha ?? {}) }) ?? aroLimpio(FLECHA_NORMAL);
    return { ...a, borde: HEX.test(r?.flecha?.borde ?? '') ? r.flecha.borde : FLECHA_NORMAL.borde };
}

// La flecha de una elección: la misma para todas o, con r.flechas 'propias', la del que ganó (PF, 21/12/2026: «si gana
// Rafa Márquez, que aparezca la flecha con los colores de México»): la elegida a mano (j.flecha), la de la bandera de su
// país (j.bandera, el dibujo ya sacado: ver flechasDePais en js/duelos.js) o la que sale de los colores del aro de su
// gráfica, con el borde de la de todos.
export function flechaDeJugador(r, j) {
    const comun = flechaDe(r);
    if (r?.flechas !== 'propias' || !j) return comun;
    if (j.flecha) return flechaDe({ flecha: j.flecha });
    if (j.foto) placaDeGrafica(j.foto);
    const suya = j.bandera ?? flechasLeidas.get(j.foto);
    return suya ? flechaDe({ flecha: { ...FLECHA_NORMAL, ...suya, borde: comun.borde } }) : comun;
}

// Cuánto mide la imagen para que su círculo termine justo en R, y la placa con él (PF, 23/12/2026: «el final de la gráfica del
// nombre tiene que terminar con el final del círculo»). Las del taller y las de Canva traen un margen (IMAGEN); un PNG
// recortado al ras, no: ahí el círculo quedaba más grande y asomaba por abajo de la placa.
function ladoDe(src) {
    const borde = radios.get(src);
    return borde && Math.abs(borde - 1 / IMAGEN) > 0.012 ? (2 * R) / borde : 2 * R * IMAGEN;
}
// Una gráfica: la imagen del taller (con su aro) y, si va, la placa con el nombre.
function grafica(c, j, x, y, placa, { nombre = true } = {}) {
    const im = lista(j?.foto);
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.45)';
    c.shadowOffsetY = 8;
    c.shadowBlur = 26;
    c.beginPath();
    c.arc(x, y, R - 1, 0, Math.PI * 2);
    c.fillStyle = '#FFFFFF';
    c.fill();
    c.restore();
    if (im) {
        const lado = ladoDe(j.foto);
        c.drawImage(im, x - lado / 2, y - lado / 2, lado, lado);
    } else {
        c.save();
        c.lineWidth = 7;
        c.strokeStyle = '#9AA39D';
        c.beginPath();
        c.arc(x, y, R - 3.5, 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = '#C9CFCB';
        c.font = '150px Anton, Impact, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('?', x, y - 20);
        c.restore();
    }
    const texto = String(j?.nombre ?? '').toUpperCase();
    if (!nombre || !texto) return;
    // La placa, con su sombra, termina en la parte de abajo del círculo.
    const tam = 46, h = tam * 1.3;
    c.save();
    c.font = `${tam}px Anton, Impact, sans-serif`;
    if ('letterSpacing' in c) c.letterSpacing = '3px';
    const w = Math.max(R * 1.15, c.measureText(texto).width + 80);
    const d = Math.tan(Math.PI / 18) * (h / 2);
    c.translate(x, y + R - 5 - h / 2);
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
    para(5, 5, placa.sombra);
    para(0, 0, placa.fondo);
    c.fillStyle = placa.letra;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillText(texto, 1.5, c.measureText('H').actualBoundingBoxAscent / 2);
    c.restore();
}

// La flecha: una V acostada (L de largo cada brazo, ANG de abertura a cada lado), con el borde y adentro el dibujo de
// sus colores. Se arma una vez por cada forma y sentido, en un lienzo aparte (3 veces el tamaño del cuadro de 1080).
const L = 190, ANG = 0.62, GRUESO = 40, BORDE = 62;
const MEDIO_ANCHO = 0.405 * L + BORDE / 2 + 8, MEDIO_ALTO = L * Math.sin(ANG) + BORDE / 2 + 8;
const flechas = new Map();
export function lienzoFlecha(f, abre) {
    const clave = `${JSON.stringify(f)}|${abre}`;
    if (flechas.has(clave)) return flechas.get(clave);
    const Q = 3;
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(2 * MEDIO_ANCHO * Q);
    cv.height = Math.ceil(2 * MEDIO_ALTO * Q);
    const x = cv.getContext('2d');
    const ab = abre === 'i' ? -1 : 1; // hacia dónde se abre
    const camino = (ctx) => {
        const vx = -ab * L * 0.405, dx = ab * L * Math.cos(ANG), dy = L * Math.sin(ANG);
        ctx.beginPath();
        ctx.moveTo(vx + dx, -dy);
        ctx.lineTo(vx, 0);
        ctx.lineTo(vx + dx, dy);
    };
    x.setTransform(Q, 0, 0, Q, MEDIO_ANCHO * Q, MEDIO_ALTO * Q);
    x.lineCap = 'round';
    x.lineJoin = 'round';
    camino(x);
    x.strokeStyle = f.borde;
    x.lineWidth = BORDE;
    x.stroke();
    // Adentro, el dibujo: se pintan los colores en todo el cuadro y se deja solo lo que cae en el trazo.
    const adentro = document.createElement('canvas');
    adentro.width = cv.width;
    adentro.height = cv.height;
    const a = adentro.getContext('2d');
    a.setTransform(Q, 0, 0, Q, MEDIO_ANCHO * Q, MEDIO_ALTO * Q);
    pintarDibujoAro(a, f, 0, 0, 0, Math.hypot(MEDIO_ANCHO, MEDIO_ALTO) + 4, L * Math.sin(ANG) + GRUESO / 2);
    a.globalCompositeOperation = 'destination-in';
    a.lineCap = 'round';
    a.lineJoin = 'round';
    camino(a);
    a.strokeStyle = '#FFFFFF';
    a.lineWidth = GRUESO;
    a.stroke();
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.drawImage(adentro, 0, 0);
    adentro.width = adentro.height = 1;
    // Quedan las últimas: cada una ocupa unos 4 MB.
    if (flechas.size >= 24) {
        const [vieja, lienzo] = flechas.entries().next().value;
        lienzo.width = lienzo.height = 1;
        flechas.delete(vieja);
    }
    flechas.set(clave, quietoAsi(cv));
    return cv;
}
export function flecha(c, f, abre, x, y, { escala = 1, giro = 0, alfa = 1 } = {}) {
    if (alfa <= 0 || escala <= 0) return;
    const cv = lienzoFlecha(f, abre);
    c.save();
    c.globalAlpha *= alfa;
    c.translate(x, y);
    c.rotate(giro);
    c.scale(escala, escala);
    c.shadowColor = 'rgba(0,0,0,0.6)';
    c.shadowBlur = 22;
    c.shadowOffsetY = 8;
    c.drawImage(cv, -MEDIO_ANCHO, -MEDIO_ALTO, 2 * MEDIO_ANCHO, 2 * MEDIO_ALTO);
    c.restore();
}
// Cae como un sello: aparece un 35 % más grande y se asienta en SELLO; se va en SE_VA, achicándose un poco.
const sello = (t, d, m) => {
    const q = tramo(t, d, SELLO), qs = tramo(t, m - 0.02, SE_VA);
    return { escala: 1.35 - 0.35 * llega(q) - 0.15 * sale(qs), alfa: Math.min(1, q * 2.5) * (1 - qs) };
};

// Dónde está cada jugador (por su lugar en la lista) en el momento t: su x, o null si no se ve.
function xDe(p, t, r, D, P, centro) {
    const fin = Number.isFinite(r.fin) ? r.fin : Infinity;
    let x, desde;
    if (p === 0) {
        if (!D[0] || t < P.e0) return null;
        x = lerp(-FUERA, XI, llega(tramo(t, P.e0, ENTRA)));
        desde = 0;
    } else {
        const d = D[p - 1];
        if (!d || t < d.e) return null;
        x = lerp(1080 + FUERA, XD, llega(tramo(t, d.e, ENTRA)));
        if (!Number.isFinite(d.m)) {
            // Sin elegir: si terminó, se va para la derecha y el otro queda.
            if (t < fin) return x;
            const q = tramo(t, fin, SALE);
            return q >= 1 ? null : lerp(x, 1080 + FUERA, sale(q));
        }
        if (t < d.m) return x;
        if (d.cat === 0) {
            const q = tramo(t, d.m, SALE);
            return q >= 1 ? null : lerp(XD, 1080 + FUERA, sale(q)); // sigue de largo
        }
        if (p === (r.jugadores ?? []).length - 1) return lerp(XD, CX, suave(tramo(t, d.m, CENTRO))); // el último: derecho al centro
        x = lerp(XD, XI, suave(tramo(t, d.m, CORRE))); // lo corre de su lugar
        desde = p;
    }
    for (let j = desde; j < D.length; j++) {
        const d = D[j];
        if (!Number.isFinite(d.m)) break; // el duelo que va, sin elegir
        if (t < d.m) return x;
        if (d.cat === 1) {
            const q = tramo(t, d.m, CORRE);
            return q >= 1 ? null : lerp(XI, -FUERA, suave(q)); // lo sacan
        }
    }
    // El que quedó: al centro, al final.
    return Number.isFinite(centro) ? lerp(x, CX, suave(tramo(t, centro, CENTRO))) : x;
}

// La escena entera, en el cuadro de 1080 × 1920.
function escena(c, t, r, marcas) {
    const jug = r.jugadores ?? [];
    if (jug.length < 2) return;
    const porId = new Map(jug.map((j) => [j.id, j]));
    const f = flechaDe(r);
    const P = presentacionDuelos(r);
    const D = tiemposDuelos(r, marcas);
    const centro = alCentroDuelos({ ...r, aciertos: marcas }, D);
    // La presentación: de a dos, sin nombres.
    P.tandas.forEach((tanda, i) => {
        const ent = P.desde + i * PASO;
        const qe = llega(tramo(t, ent, ENTRA_T));
        const qs = suave(tramo(t, ent + ENTRA_T + QUEDA_T, SALE_T));
        if (t < ent || qs >= 1) return;
        tanda.forEach((id, lado) => {
            const x = lado ? lerp(1080 + FUERA, XD, qe) + qs * (FUERA + 1080 - XD) : lerp(-FUERA, XI, qe) - qs * (XI + FUERA);
            grafica(c, porId.get(id), x, Y, null, { nombre: false });
        });
    });
    // Los del duelo.
    jug.forEach((j, p) => {
        const x = xDe(p, t, r, D, P, centro);
        if (x !== null) grafica(c, j, x, Y, placaDeJugador(r, j));
    });
    // La flecha, siempre encima: en la presentación da vueltas en el medio; en cada elección cae como un sello.
    if (P.tandas.length) {
        const llegan = P.e0 + ENTRA;
        if (t >= P.desde && t < llegan + SE_VA) {
            const s = sello(t, P.desde, llegan);
            flecha(c, f, 'i', CX, Y, { ...s, giro: ((t - P.desde) / GIRO) * Math.PI * 2 });
        }
    }
    for (const d of D) {
        if (!Number.isFinite(d.d) || t < d.d || t >= d.m + SE_VA) continue;
        flecha(c, flechaDeJugador(r, jug[d.cat === 1 ? d.der : d.izq]), d.cat === 1 ? 'd' : 'i', CX, Y, sello(t, d.d, d.m));
    }
}

// ---------- La cancha: 1920 × 1080, para jugar acostado ----------
const CANCHA = { s: 1.45, cx: 960, cy: 560 };
export function dibujarDuelosCancha(c, t, r, marcas = r.aciertos) {
    const S = c.canvas.width / 1920;
    c.save();
    c.setTransform(S, 0, 0, S, 0, 0);
    const g = c.createRadialGradient(960, 600, 100, 960, 540, 1150);
    g.addColorStop(0, '#1c2a22');
    g.addColorStop(1, '#070a08');
    c.fillStyle = g;
    c.fillRect(0, 0, 1920, 1080);
    c.translate(CANCHA.cx, CANCHA.cy);
    c.scale(CANCHA.s, CANCHA.s);
    c.translate(-CX, -Y);
    escena(c, t, r, marcas);
    c.restore();
}

// ---------- El video: sin fondo, para encima de la grabación ----------
export const ANCHO = 1080, ALTO = 1920;
// La vista previa de Rondas: la franja de las gráficas.
export const VISTA_DUELOS = { ancho: ANCHO, alto: 640 };
export const SALIDA_DUELOS = { ancho: ANCHO * 2, alto: ALTO * 2 };
export const ENCUADRE_DUELOS = { escala: { min: 0.5, max: 1 }, posY: { min: -1600, max: 1600 } };
function encuadreDe(r) {
    const k = Math.max(ENCUADRE_DUELOS.escala.min, Math.min(ENCUADRE_DUELOS.escala.max, Number(r.escala) || 1));
    const dy = -Math.max(ENCUADRE_DUELOS.posY.min, Math.min(ENCUADRE_DUELOS.posY.max, Number(r.posY) || 0)) / 2;
    return { k, ox: (ANCHO / 2) * (1 - k), oy: (ALTO / 2) * (1 - k) + dy };
}
export function dibujarDuelosVideo(c, t, r, marcas = r.aciertos, { fondo = true, recorte = false } = {}) {
    const S0 = c.canvas.width / ANCHO;
    const vista = c.canvas.height < ALTO * S0 - 1;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (fondo && !recorte) {
        c.fillStyle = MAGENTA;
        c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    } else c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    if (vista) {
        // La franja, con las gráficas en el medio y a su tamaño (sin la escala ni la altura).
        c.translate(0, c.canvas.height / 2 - Y * S0);
        c.scale(S0, S0);
    } else {
        const Q = encuadreDe(r);
        c.translate(Q.ox * S0, Q.oy * S0);
        c.scale(S0 * Q.k, S0 * Q.k);
    }
    escena(c, t, r, marcas);
    c.restore();
}
