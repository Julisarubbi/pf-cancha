// La grilla de gráficas («¿Te hubiese gustado que juegue en…?», «el mejor que enfrentaste, por país»…), dibujada desde
// una ronda, sobre el fondo magenta o sin fondo (ver docs/formatos-magenta.md). La usan la vista previa de la pantalla
// de marcar (1080 de ancho, la parte de la grilla), el video en 4K y la pantalla del video de la cámara.
//
// Cómo va (lo decidió PF el 14/12/2026, sobre el boceto «Grilla de gráficas»):
// - La grilla está puesta desde el principio: los círculos, en filas lo más parejas posible (las que llevan uno más,
//   en el medio: ver reparto), del tamaño más grande que entre en la zona. `r.filas` fuerza cuántas filas (si no, automático).
// - Presentación como Grande, Mediano, Chico: encima de la grilla pasan grandes, de derecha a izquierda, uno cada medio
//   segundo, los que entren en el tiempo hasta que crece el primero.
// - Cada uno, en orden: crece desde su lugar hasta el centro (medio segundo); grande, mide de alto lo mismo que la
//   grilla. En la respuesta: SÍ (cat 0) cambia de golpe, con saltito, a la segunda gráfica; NO (cat 1) le aparece
//   encima el círculo rojo con la X. 1 s después vuelve a su lugar, y recién cuando llegó crece el siguiente: nunca se
//   pisan. Cuándo crece (`aparece`) y cuándo vuelve (`vuelve`) se corren a mano en la pantalla de marcar.
// - En RESPONDIÓ (el formato de Saviola: «el mejor con el que compartiste cancha, por país»: la de antes es la bandera,
//   la segunda es el jugador que nombra), si nombra un segundo del mismo país, en `otro` (segundo del video) aparece de
//   golpe, con saltito, la gráfica de los dos juntos: la del primero (src2) y la del segundo (src3), lado a lado y más
//   chicas. Al volver a su lugar, a mitad de camino pasa a un solo círculo partido al medio: el primero a la
//   izquierda y el segundo a la derecha, con una raya blanca en el medio (como en el video de Saviola).
//   Puede nombrar hasta 4: el tercero aparece en `otro2` (src4) y el cuarto en `otro3` (src5); el círculo se parte
//   en tantas franjas como jugadores.
//
// La ronda trae: titulo, items: [{ id, nombre, src, src2?, src3?, src4?, src5?, clave?, sinFoto?, sinFoto2? }] en el orden en que se
// preguntaron (es también su lugar en la grilla), presentacion: [src] (los que pueden pasar, en orden), desde (cuándo
// arranca la presentación; si no está, se calcula), filas, escala, posY, woosh y
// aciertos: [{ i, cat, toque, momento, movido, aparece?, vuelve?, otro?, otro2?, otro3? }].

import { MAGENTA, ANCHO, ALTO, T, seg, CX, tramo, suave, cargarEscudos, imagen, dibujarSuelto, bordesSuaves, xPresentacion } from './motor-magenta.js';
import { ritmoDe, ritmoQueEntra } from './cuadros.js';
import { fotoConNombre } from './foto-nombre.js';

export const VISTA = { ancho: ANCHO, alto: 1100 };
export const SALIDA = { ancho: ANCHO * 2, alto: ALTO * 2 };
// Los botones: SÍ (cambia a la segunda gráfica) y NO (la X), o, en «el mejor que enfrentaste, por país» y parecidos
// (r.botones === 'respondio'), RESPONDIÓ (cambia a la gráfica de lo que nombró, que se pone después en Rondas) y
// NO SABE (queda como estaba).
export const BOTONES = ['SÍ', 'NO'];
export const COLORES = ['#19e065', '#ff4757'];
export const esRespondio = (r) => r?.botones === 'respondio';
export const botonesDe = (r) => (esRespondio(r) ? ['RESPONDIÓ', 'NO SABE'] : BOTONES);
export const coloresDe = (r) => (esRespondio(r) ? ['#19e065', '#8a96a0'] : COLORES);
const conCruz = (r, a) => a.cat === 1 && !esRespondio(r);

// ---------- Los tiempos fijos ----------
const CRECE = 30; // cuadros: de su lugar al centro
const VUELVE = 27; // cuadros: del centro a su lugar
const MIRA = 1; // segundos: después de la respuesta, hasta que vuelve (si no se eligió)
const HUECO = 0.25; // segundos: entre que llegó a su lugar y que crece el siguiente (si no se eligió)
export const ESPERA = 1; // el primero llega al centro 1 s antes de que el hincha conteste (si no se eligió)
const MINIMO = 0.25; // lo menos que se queda grande después de la respuesta

// ---------- La grilla ----------
// Zona de la grilla: 960 de ancho, hasta 700 de alto, centrada en y 1330 (en la gráfica de 1080 × 1920).
export const ZONA = { w: 960, h: 700, cy: 1330 };
const tamDe = (filas, cols) => Math.min(ZONA.w / (cols + (cols - 1) * 0.1), ZONA.h / (filas + (filas - 1) * 0.1), 300);
// Las filas que llevan uno más van en el medio (PF, 20/12/2026: 13 → 4 + 5 + 4, así queda más parejo): primero la del
// centro y después las más cercanas; entre dos igual de cerca, la de abajo.
export function reparto(n, filas) {
    const base = Math.floor(n / filas), mas = n % filas;
    const medio = (filas - 1) / 2;
    const orden = Array.from({ length: filas }, (_, i) => i).sort((a, b) => Math.abs(a - medio) - Math.abs(b - medio) || b - a);
    const conUnoMas = new Set(orden.slice(0, mas));
    return Array.from({ length: filas }, (_, i) => base + (conUnoMas.has(i) ? 1 : 0));
}
// Cuántas filas van: las que dejan los círculos más grandes (o las elegidas).
export function filasDe(n, elegidas) {
    if (Number.isInteger(elegidas) && elegidas >= 1) return Math.min(elegidas, Math.max(1, n));
    let mejor = 1, tam = 0;
    for (let f = 1; f <= 6; f++) {
        const t = tamDe(f, Math.ceil(n / f));
        if (t > tam + 0.5) {
            tam = t;
            mejor = f;
        }
    }
    return Math.min(mejor, Math.max(1, n));
}
const grillas = new Map();
export function grillaDe(n, elegidas) {
    const clave = `${n}|${elegidas}`;
    if (grillas.has(clave)) return grillas.get(clave);
    const filas = filasDe(n, elegidas);
    const fila = reparto(Math.max(1, n), filas);
    const d = tamDe(filas, Math.max(...fila));
    const gap = d * 0.1;
    const alto = filas * d + (filas - 1) * gap;
    const top = ZONA.cy - alto / 2;
    const lugares = [];
    fila.forEach((cant, i) => {
        const ancho = cant * d + (cant - 1) * gap;
        for (let j = 0; j < cant; j++) lugares.push({ x: ANCHO / 2 - ancho / 2 + d / 2 + j * (d + gap), y: top + d / 2 + i * (d + gap), d });
    });
    const g = { filas, fila, lugares, grande: { x: ANCHO / 2, y: ZONA.cy, d: Math.min(alto, ZONA.w + 40) } };
    grillas.set(clave, g);
    return g;
}
const filasDeRonda = (r) => (Number.isInteger(r.filas) ? r.filas : 'auto');
export const grillaDeRonda = (r) => grillaDe(r.items.length, filasDeRonda(r));

// ---------- Tamaño y lugar ----------
// Como en Grande, Mediano, Chico: escala y posY con los números de CapCut en un proyecto 4K; en CapCut, 100 % y 0.
export const ENCUADRE = { escala: { min: 0.6, max: 1.1 }, posY: { min: -1600, max: 1600 } };
export function encuadreDe(r) {
    const k = Math.max(ENCUADRE.escala.min, Math.min(ENCUADRE.escala.max, Number(r.escala) || 1));
    const dy = -Math.max(ENCUADRE.posY.min, Math.min(ENCUADRE.posY.max, Number(r.posY) || 0)) / 2;
    const ox = (ANCHO / 2) * (1 - k), oy = (ALTO / 2) * (1 - k) + dy;
    const D = grillaDeRonda(r).grande.d;
    // La presentación entra y sale apenas afuera del borde de la pantalla, aunque la gráfica esté achicada.
    const derecha = (ANCHO + (D * k) / 2 + 20 - ox) / k, izquierda = (-(D * k) / 2 - 20 - ox) / k;
    return { k, ox, oy, derecha, izquierda };
}

// ---------- Los tiempos de la ronda (en segundos) ----------
// Cuánto dura la presentación con m que pasan (hasta que sale el último): el 0 arranca quieto en el centro y sale a
// los 5 cuadros; cada uno, 30 cuadros después.
const largoPres = (m) => (m ? seg((T.mover + T.quieto) * (m - 1) + 5 + T.mover) : 0);
const fin = (x) => Number.isFinite(x);
// Los jugadores de más de un mismo país (RESPONDIÓ): cuándo aparece cada uno (el 2.º, el 3.º y el 4.º) y su gráfica.
export const OTROS = ['otro', 'otro2', 'otro3'];
export const SRC_OTROS = ['src3', 'src4', 'src5'];
// Los momentos de los que se sumaron, en orden (si falta uno, los de después no cuentan).
export function otrosDe(r, a) {
    if (!a || a.cat !== 0 || !esRespondio(r)) return [];
    const t = [];
    for (const q of OTROS) {
        if (!fin(a[q])) break;
        t.push(a[q]);
    }
    return t;
}
const ultimoDe = (r, a) => Math.max(a.momento, ...otrosDe(r, a));

// Con el video a 30 cuadros (js/cuadros.js), crecer, volver y la presentación duran el doble, salvo que no entre. Los límites de las
// marcas son siempre los de 60.
export function tiempos(r) {
    const A = r.aciertos, n = r.items.length, ritmo30 = ritmoDe(r);
    const elegidoAparece = (k) => (fin(A[k]?.aparece) ? A[k].aparece : fin(r.aparece?.[k]) ? r.aparece[k] : null);
    const entra = [], llega = [], vuelve = [], fuera = [];
    // El primero que crece solo, a 30 cuadros: crecer y la presentación comparten el lugar que hay, así pasan los mismos que a 60.
    const pasan60 = ritmo30 > 1 ? tiempos(a60(r)).n : 0;
    const crece0 = ritmo30 > 1 && A[0] ? ritmoQueEntra(ritmo30, largoPres(pasan60) + seg(CRECE), A[0].momento - ESPERA - 0.1 - (r.desde ?? 0)) : 1;
    for (let k = 0; k < n; k++) {
        const a = A[k], el = elegidoAparece(k);
        // Sin respuesta, no crece (salvo en la pantalla del video, que trae r.aparece: el que va ahora sí).
        if (!a && !r.aparece) entra.push(Infinity);
        else if (k === 0) entra.push(el ?? (a ? Math.max(0, a.momento - ESPERA - seg(CRECE) * crece0) : Infinity));
        else if (!fin(fuera[k - 1])) entra.push(Infinity);
        else entra.push(el !== null ? Math.max(el, fuera[k - 1] + 0.02) : fuera[k - 1] + HUECO);
        llega.push(entra[k] + seg(CRECE) * ritmoQueEntra(ritmo30, seg(CRECE), (a?.momento ?? Infinity) - 0.05 - entra[k]));
        // Cuándo vuelve: el elegido, o 1 s después de la respuesta (menos, si el siguiente no llega a crecer antes de su
        // respuesta).
        let v = Infinity;
        if (a) {
            if (fin(a.vuelve)) v = Math.max(a.vuelve, a.momento + 0.05);
            else {
                // Con un segundo jugador (RESPONDIÓ), 1 s después de que aparece él.
                v = ultimoDe(r, a) + MIRA;
                const sig = A[k + 1], ap = elegidoAparece(k + 1);
                if (ap !== null) v = Math.min(v, ap - seg(VUELVE) - 0.02);
                else if (sig) v = Math.min(v, sig.momento - 0.05 - seg(CRECE) - HUECO - seg(VUELVE));
                v = Math.max(v, a.momento + MINIMO);
            }
        }
        vuelve.push(v);
        // Hasta cuándo puede tardar en volver: que el que sigue llegue a crecer.
        const sigue = A[k + 1], ap = elegidoAparece(k + 1);
        const hay = ap !== null ? ap - 0.02 - v : sigue ? sigue.momento - 0.05 - seg(CRECE) - HUECO - v : Infinity;
        fuera.push(v + seg(VUELVE) * ritmoQueEntra(ritmo30, seg(VUELVE), hay));
    }
    // La presentación: termina 0,1 s antes de que crezca el primero.
    const total = r.presentacion?.length ?? 0;
    const hasta = fin(entra[0]) ? entra[0] - 0.1 : Infinity;
    // Con el arranque marcado, pasan TODOS los elegidos, a su ritmo de siempre, aunque los últimos sigan pasando mientras
    // crece el primero (PF, 15/12/2026: «que no me saque ninguno»; «no tiene que acelerarse»). Sin arranque marcado
    // (van solos), arrancan lo antes que haga falta para terminar antes de que crezca el primero.
    let m = total, desde, ritmo;
    if (r.desde != null) {
        desde = r.desde;
        ritmo = ritmoQueEntra(ritmo30, largoPres(m), hasta - desde);
    } else {
        if (ritmo30 > 1) m = pasan60;
        else while (m > 0 && largoPres(m) > hasta) m--;
        ritmo = m ? ritmoQueEntra(ritmo30, largoPres(m), hasta) : 1;
        desde = fin(hasta) ? Math.max(0, hasta - largoPres(m) * ritmo) : 0;
    }
    return { desde, n: m, ritmo, entra, llega, vuelve, fuera };
}
export const cuantosPasan = (r) => tiempos(r).n;
export const presentacionQuePasa = (r) => (r.presentacion ?? []).slice(0, cuantosPasan(r));

// Lo más temprano que puede ir cada respuesta: cuando su gráfica ya llegó al centro.
const a60 = (r) => (ritmoDe(r) === 1 ? r : { ...r, cuadros: 60 });
export function minimoRespuesta(r, k) {
    const l = tiempos(a60(r)).llega[k];
    return fin(l) ? l + 0.05 : 0;
}
// Lo más tarde: que vuelva (como mínimo 0,25 s después) antes de lo elegido, y que el que sigue llegue a crecer antes de
// su respuesta.
export function maximoRespuesta(r, k) {
    const a = r.aciertos[k], sig = r.aciertos[k + 1];
    let max = Infinity;
    if (fin(a?.vuelve)) max = Math.min(max, a.vuelve - MINIMO);
    if (fin(sig?.aparece)) max = Math.min(max, sig.aparece - seg(VUELVE) - 0.02 - MINIMO);
    else if (sig) max = Math.min(max, sig.momento - 0.05 - seg(CRECE) - HUECO - seg(VUELVE) - MINIMO);
    return max;
}
// Entre qué segundos puede crecer cada uno: después de que el anterior volvió a su lugar, y a tiempo para llegar al
// centro antes de su respuesta.
export function limitesAparece(r, k) {
    const a = r.aciertos[k], antes = r.aciertos[k - 1];
    let min = 0;
    if (antes) min = (fin(antes.vuelve) ? antes.vuelve : antes.momento + MINIMO) + seg(VUELVE) + 0.02;
    return [min, a ? a.momento - seg(CRECE) - 0.05 : Infinity];
}
// Entre qué segundos puede volver: un poco después de la respuesta, y a tiempo para que el que sigue crezca antes de la
// suya.
export function limitesVuelve(r, k) {
    const a = r.aciertos[k], sig = r.aciertos[k + 1];
    if (!a) return [0, 0];
    let max = Infinity;
    if (fin(sig?.aparece)) max = sig.aparece - seg(VUELVE) - 0.02;
    else if (sig) max = sig.momento - 0.05 - seg(CRECE) - HUECO - seg(VUELVE);
    return [a.momento + MINIMO, Math.max(a.momento + MINIMO, max)];
}
// Entre qué segundos puede aparecer el jugador j de más del k (0: el segundo, 1: el tercero…): después del anterior y
// antes del siguiente, y antes de que vuelva (si se eligió cuándo; si vuelve solo, se corre con él).
export function limitesOtro(r, k, j = 0) {
    const a = r.aciertos[k];
    if (!a) return [0, 0];
    const antes = j ? a[OTROS[j - 1]] : a.momento;
    const despues = a[OTROS[j + 1]];
    const max = Math.min(fin(despues) ? despues - 0.1 : Infinity, fin(a.vuelve) ? a.vuelve - 0.1 : Infinity);
    return [antes + 0.1, Math.max(antes + 0.1, max)];
}
// Entre qué segundos puede arrancar la presentación: que pase al menos uno antes de que crezca el primero.
export function limitesPresentacion(r) {
    const e = tiempos(a60(r)).entra[0];
    return [0, fin(e) ? Math.max(0, e - 0.1 - largoPres(1)) : Infinity];
}
// El video limpio arranca un segundo antes de la presentación, en un cuadro justo.
export const inicioVideo = (r) => Math.max(0, Math.floor((tiempos(r).desde - 1) * 60) / 60);

// ---------- Preparar ----------
// Las imágenes, la X (hecha una vez, como imagen, para que tenga el mismo borde en bloques que las fotos) y, para los
// que dicen SÍ sin segunda gráfica todavía, el círculo con el nombre en verde.
let cruz = null;
const verdes = new Map(); // nombre → src del círculo verde
async function hacerCruz() {
    const L = 600, c = document.createElement('canvas');
    c.width = c.height = L;
    const x = c.getContext('2d');
    x.fillStyle = '#ffffff';
    x.beginPath();
    x.arc(L / 2, L / 2, L / 2 - 4, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = '#e53935';
    x.beginPath();
    x.arc(L / 2, L / 2, L / 2 - 34, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = '#ffffff';
    x.lineCap = 'round';
    x.lineWidth = 70;
    const a = 125;
    x.beginPath();
    x.moveTo(L / 2 - a, L / 2 - a);
    x.lineTo(L / 2 + a, L / 2 + a);
    x.moveTo(L / 2 + a, L / 2 - a);
    x.lineTo(L / 2 - a, L / 2 + a);
    x.stroke();
    return c.toDataURL('image/png');
}
export const segundaDe = (it) => it.src2 || verdes.get(it.nombre) || it.src;
// Los jugadores del mismo país juntos, en el centro: casi del tamaño de uno solo cada uno, lado a lado y un poco
// encimados (cada uno adelante del anterior), en un lienzo LADO(n) veces más ancho que alto.
const LADO = (n) => 1 + 0.8 * (n - 1);
const dos = new Map(); // srcs unidas con | → la gráfica de todos, lado a lado
const partidos = new Map(); // srcs unidas con | → el círculo partido en franjas
// Las gráficas de los n primeros que nombró (si falta la de alguno, un círculo verde con «+1», «+2»…).
const losDe = (it, n) => [segundaDe(it), ...SRC_OTROS.slice(0, n - 1).map((q, j) => it[q] || verdes.get(`${it.nombre}·${j + 2}`))];
export const dosDe = (it, n = 2) => dos.get(losDe(it, n).join('|')) ?? segundaDe(it);
export const partidoDe = (it, n = 2) => partidos.get([it.src, ...losDe(it, n)].join('|')) ?? dosDe(it, n);
const cargar = (src) => new Promise((ok, mal) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = mal;
    im.src = src;
});
async function hacerDos(srcs) {
    const ims = await Promise.all(srcs.map(cargar));
    const L = 800, f = L * 0.96, n = ims.length;
    const c = document.createElement('canvas');
    c.width = Math.round(L * LADO(n));
    c.height = L;
    const x = c.getContext('2d');
    const poner = (im, cx) => {
        const k = Math.min(f / im.naturalWidth, f / im.naturalHeight);
        const w = im.naturalWidth * k, h = im.naturalHeight * k;
        x.drawImage(im, cx - w / 2, L / 2 - h / 2, w, h);
    };
    ims.forEach((im, j) => poner(im, L / 2 + j * L * 0.8));
    return c.toDataURL('image/png');
}
// Dónde está el círculo adentro del PNG: el cuadro de lo que no es transparente.
function circuloDe(im) {
    const L = 200, c = document.createElement('canvas');
    c.width = c.height = L;
    const x = c.getContext('2d', { willReadFrequently: true });
    const k = Math.min(L / im.naturalWidth, L / im.naturalHeight);
    const w = im.naturalWidth * k, h = im.naturalHeight * k, ox = (L - w) / 2, oy = (L - h) / 2;
    x.drawImage(im, ox, oy, w, h);
    const d = x.getImageData(0, 0, L, L).data;
    let x0 = L, y0 = L, x1 = -1, y1 = -1;
    for (let y = 0; y < L; y++) for (let i = 0; i < L; i++) if (d[(y * L + i) * 4 + 3] > 40) {
        x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    if (x1 < 0) return { cx: im.naturalWidth / 2, cy: im.naturalHeight / 2, r: Math.min(im.naturalWidth, im.naturalHeight) / 2 };
    return { cx: ((x0 + x1 + 1) / 2 - ox) / k, cy: ((y0 + y1 + 1) / 2 - oy) / k, r: Math.max(x1 - x0 + 1, y1 - y0 + 1) / 2 / k };
}
// Un solo círculo partido en franjas, una por jugador, de izquierda a derecha en el orden en que los nombró, armado
// como las gráficas de PF: la bandera del país (la gráfica de antes) como círculo entero atrás, y encima las fotos, en
// un círculo apenas más chico (ADENTRO), así alrededor queda el aro fino con los colores de la bandera, igual que en
// cada gráfica suelta (en la de Pirlo mide un 2 % del radio). Cada franja lleva su gráfica a tamaño real, corrida para
// que la cara quede en el medio, y entre franjas va una raya blanca fina que no pisa el aro.
// (PF, 15/12/2026: el aro blanco agregado tapaba la bandera y las rayas sobresalían del círculo.)
const ADENTRO = 0.975;
async function hacerPartido(srcs, fondo) {
    const ims = await Promise.all(srcs.map(cargar));
    const atras = fondo ? await cargar(fondo).catch(() => null) : null;
    const n = ims.length;
    const L = 800, R = L / 2, raya = L * 0.012, ancho = L / n;
    const c = document.createElement('canvas');
    c.width = c.height = L;
    const x = c.getContext('2d');
    // Cada gráfica, con su círculo del tamaño de este, con el centro en (cx, R).
    const poner = (im, cx) => {
        const o = circuloDe(im);
        const k = R / o.r;
        x.drawImage(im, cx - o.cx * k, R - o.cy * k, im.naturalWidth * k, im.naturalHeight * k);
    };
    x.save();
    x.beginPath();
    x.arc(R, R, R, 0, Math.PI * 2);
    x.clip();
    if (atras) poner(atras, R);
    // Las fotos, adentro del aro de la bandera (si no hay bandera, ocupan el círculo entero).
    x.beginPath();
    x.arc(R, R, atras ? R * ADENTRO : R, 0, Math.PI * 2);
    x.clip();
    ims.forEach((im, j) => {
        x.save();
        x.beginPath();
        x.rect(j * ancho, 0, ancho, L);
        x.clip();
        poner(im, (j + 0.5) * ancho);
        x.restore();
    });
    x.fillStyle = '#ffffff';
    for (let j = 1; j < n; j++) x.fillRect(j * ancho - raya / 2, 0, raya, L);
    x.restore();
    return c.toDataURL('image/png');
}
export async function prepararGrilla(r) {
    cruz ??= await hacerCruz();
    for (const it of r.items) {
        if (!it.src2 && !verdes.has(it.nombre)) verdes.set(it.nombre, await fotoConNombre(it.nombre, { fondo: '#0b6b2e', borde: '#ffffff' }));
    }
    // Los que nombraron a más de uno: la gráfica de todos para cada cantidad que se va viendo (2, después 3…). Si falta
    // la gráfica de alguno, un círculo verde con «+1», «+2»…
    const pedidas = [];
    for (const [k, it] of r.items.entries()) {
        const n = 1 + otrosDe(r, r.aciertos.find((a) => a.i === k)).length;
        for (let j = 0; j < n - 1; j++) {
            const q = `${it.nombre}·${j + 2}`;
            if (!it[SRC_OTROS[j]] && !verdes.has(q)) verdes.set(q, await fotoConNombre(`+${j + 1}`, { fondo: '#0b6b2e', borde: '#ffffff' }));
        }
        for (let m = 2; m <= n; m++) {
            const srcs = losDe(it, m), clave = srcs.join('|');
            if (!dos.has(clave)) dos.set(clave, await hacerDos(srcs).catch(() => segundaDe(it)));
            const conFondo = [it.src, ...srcs].join('|');
            if (!partidos.has(conFondo)) partidos.set(conFondo, await hacerPartido(srcs, it.src).catch(() => dosDe(it, m)));
            pedidas.push(dosDe(it, m), partidoDe(it, m));
        }
    }
    await cargarEscudos([cruz, ...(r.presentacion ?? []), ...r.items.flatMap((it) => [it.src, segundaDe(it)]), ...pedidas]);
}

// ---------- Dibujar ----------
const mezcla = (a, b, p) => a + (b - a) * p;
const salto = (p) => 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2); // se pasa un poco y vuelve
// t: segundo del video. marcas: las respuestas que cuentan (en «Marcar escuchando», solo las ya marcadas).
// Con fondo: false, sin el magenta (el video transparente, o la vista encima de la cámara). Con recorte: true, como
// sobre el magenta pero sin fondo y con bordes suaves: el video le pone el fondo en bloques (motor-magenta.js).
export function dibujarGrilla(c, t, r, marcas = r.aciertos, { fondo = true, recorte = false } = {}) {
    const S0 = c.canvas.width / ANCHO;
    const vista = c.canvas.height < ALTO * S0 - 1;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (fondo && !recorte) {
        c.fillStyle = MAGENTA;
        c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    } else {
        c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    }
    // En la vista previa, bordes suaves (los bloques solo hacen falta en el video, y así anda fluida).
    bordesSuaves(!fondo || vista || recorte);
    const E = encuadreDe(r);
    const G = grillaDeRonda(r);
    if (vista) c.translate(0, -Math.round((((ZONA.cy - 550) * E.k + E.oy) * S0) / 4) * 4);
    c.translate(Math.round((E.ox * S0) / 4) * 4, Math.round((E.oy * S0) / 4) * 4);
    const S = S0 * E.k;
    const ti = tiempos(r);
    const quietos = [], moviendo = [];
    r.items.forEach((it, k) => {
        const lugar = G.lugares[k];
        if (!lugar) return;
        // (Sin respuesta todavía, no crece, o no vuelve: Infinity daría NaN.)
        const ida = fin(ti.entra[k]) ? suave(tramo(t, ti.entra[k], ti.llega[k])) : 0;
        const vuelta = fin(ti.vuelve[k]) ? suave(tramo(t, ti.vuelve[k], ti.fuera[k])) : 0;
        const p = ida * (1 - vuelta);
        const a = marcas[k];
        const contesto = a && t >= a.momento;
        let d = mezcla(lugar.d, G.grande.d, p);
        const x = mezcla(lugar.x, G.grande.x, p), y = mezcla(lugar.y, G.grande.y, p);
        // El saltito del SÍ (y el del segundo jugador, en RESPONDIÓ).
        let quieta = p === 0 || p === 1;
        // Cuántos hay a la vista (1 + los que ya se sumaron) y desde cuándo está el último.
        const otros = contesto ? otrosDe(r, a).filter((x) => t >= x) : [];
        const n = 1 + otros.length;
        const conOtro = n > 1;
        if (contesto && a.cat === 0) {
            const desde = conOtro ? otros[otros.length - 1] : a.momento;
            const q = tramo(t, desde, desde + 0.35);
            if (q < 1) {
                d *= 1 + 0.07 * Math.sin(q * Math.PI);
                quieta = false;
            }
        }
        const dibujo = () => {
            // En el centro, lado a lado (más ancho, sin pasarse de la pantalla); en su lugar, partido al medio.
            const ladoALado = conOtro && p >= 0.5 && dosDe(it, n) !== segundaDe(it);
            const f = ladoALado ? Math.min(d * LADO(n), ANCHO - 60) : d;
            dibujarSuelto(c, S, imagen(conOtro ? (ladoALado ? dosDe(it, n) : partidoDe(it, n)) : contesto && a.cat === 0 ? segundaDe(it) : it.src), x, y, f, quieta);
            if (contesto && conCruz(r, a)) {
                const q = tramo(t, a.momento, a.momento + 0.3);
                const f = d * 0.62 * Math.max(0, salto(q));
                if (f > 1) dibujarSuelto(c, S, imagen(cruz), x, y, f, quieta && q >= 1);
            }
        };
        (p > 0 ? moviendo : quietos).push({ k, entra: ti.entra[k], dibujo });
    });
    quietos.forEach((q) => q.dibujo());
    moviendo.sort((a, b) => a.entra - b.entra).forEach((q) => q.dibujo());
    // La presentación, encima de todo: grandes, de derecha a izquierda, a la altura del centro de la grilla.
    const f0 = ((t - ti.desde) * 60) / ti.ritmo;
    presentacionQuePasa(r).forEach((src, k) => {
        const px = xPresentacion(k, f0, E);
        if (px !== null && t >= ti.desde) dibujarSuelto(c, S, imagen(src), px + (G.grande.x - CX), G.grande.y, G.grande.d, false);
    });
    c.restore();
    bordesSuaves(false);
}

// ---------- Sonidos y duración ----------
// Woosh ('otra') cuando asoma cada uno de la presentación y cuando sale el último (si no, ahí quedaba en silencio), más
// r.woosh cuadros; «correcto» ('si') en cada SÍ y «error» ('no') en cada NO. Cuando crece cada jugador, nada: con un
// woosh más por jugador era mucho (PF, 14/12/2026, que probó también una subida, un golpe grave, un brillo y un blip, y
// no le gustó ninguno). Con r.wooshCrece, un woosh a mitad de camino de cada uno que crece (en «Woosh», en Ajustes).
const WOOSH_CRECE = 15; // cuadros desde que arranca a crecer (de 30)
const WOOSH_ASOMA = 8; // cuadros desde que arranca a moverse uno de la presentación
export const WOOSH = { min: -10, max: 20 };
export function eventosGrilla(r) {
    const ti = tiempos(r);
    const mas = seg(Math.max(WOOSH.min, Math.min(WOOSH.max, Number(r.woosh) || 0)));
    const ev = [];
    const pasan = presentacionQuePasa(r).length;
    for (let k = 1; k < pasan; k++) ev.push({ tipo: 'otra', t: ti.desde + seg(((T.mover + T.quieto) * k - (T.mover + 5) + WOOSH_ASOMA) * ti.ritmo) + mas });
    // El último, cuando sale (los demás salen mientras entra el que sigue, que ya tiene su woosh).
    if (pasan) ev.push({ tipo: 'otra', t: ti.desde + seg(((T.mover + T.quieto) * (pasan - 1) + 5 + WOOSH_ASOMA) * ti.ritmo) + mas });
    if (r.wooshCrece === true) ti.entra.forEach((t) => fin(t) && ev.push({ tipo: 'otra', t: t + seg(WOOSH_CRECE) + mas }));
    // En RESPONDIÓ, el NO SABE no suena.
    r.aciertos.forEach((a) => {
        if (a.cat === 0) ev.push({ tipo: 'si', t: a.momento });
        otrosDe(r, a).forEach((t) => ev.push({ tipo: 'si', t }));
        if (conCruz(r, a)) ev.push({ tipo: 'no', t: a.momento });
    });
    return ev.filter((e) => e.t >= 0).sort((a, b) => a.t - b.t);
}
export function duracionGrilla(r) {
    const ti = tiempos(r);
    const ultimo = Math.max(0, ...ti.fuera.filter(fin), ...r.aciertos.map((a) => ultimoDe(r, a) + MIRA));
    return Math.round((ultimo + 1.5) * 10) / 10;
}
