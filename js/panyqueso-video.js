// «Pan y queso» (PF, 21/12/2026): dos equipos (Argentina 2022 contra Francia 2022, por ejemplo) y, puesto por puesto,
// el hincha elige con cuál de los dos se queda. Arriba, el cartel del partido; abajo, la cancha en perspectiva con los
// lugares de la formación. Es lo que PF aprobó en las maquetas del 20 y 21/12/2026:
//   - La presentación: desde el primer cuadro ya están la cancha, el cartel y el primer par en el centro. Cada par
//     (sin nombres) se queda un instante y se va, cada uno para su lado, mientras entran los dos siguientes. El último
//     par es el de los arqueros, que se queda: es el primer duelo.
//   - Cada duelo: los dos grandes en el centro, la cancha un poco más oscura; los nombres aparecen con un fundido
//     cuando ya están quietos, y después el VS. Al elegir, el otro se pone gris y se va; el elegido late, vuela a su
//     lugar y se queda ahí con su placa. Ahí entra el par siguiente.
//   - Al final, la cancha queda con los once elegidos, cada uno con el aro y la bandera de su equipo.
//
// El mismo dibujo va en dos lugares:
// - La cancha (dibujarPanYQuesoCancha): 1920 × 1080, sobre un fondo oscuro, para jugar con el celular acostado y en
//   la pantalla de cargar video.
// - El video (dibujarPanYQuesoVideo): sin fondo (transparente o con fondo magenta, en 4K), en 1080 × 1920, para ponerlo
//   encima de la grabación, con su escala y su altura como Grande, Mediano, Chico.
//
// La ronda trae: formacion (una de FORMACIONES_PYQ, o una propia: «4-1-3-2»), presenta (cuántos pares pasan antes de los arqueros), equipos
// [{ nombre, anio, tipo ('bandera' o 'escudo'), img, color, letra? }] (el de la izquierda y el de la derecha), duelos
// [{ a: { nombre, foto }, b: { nombre, foto } }] (uno por puesto, en el orden de los lugares: el arquero primero; la
// foto, el círculo ya recortado), aciertos [{ k, cat, momento }] (k: el duelo; cat: 0, el de la izquierda, o 1, el
// de la derecha), entra (cuándo aparece todo; si no está, en el 0) y fin (cuándo terminó: si quedaron duelos sin
// elegir, el que estaba se va ahí).

import { MAGENTA } from './motor-magenta.js';
import { enGrupo } from './sombras.js';

// ---------- Las imágenes y las letras ----------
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
export async function prepararPanYQueso(r) {
    try {
        await Promise.all([document.fonts?.load('40px Anton'), document.fonts?.load('800 20px "Plus Jakarta Sans"')]);
    } catch {
        /* sigue con las del sistema */
    }
    const srcs = [...(r.equipos ?? []).map((e) => e?.img), ...(r.duelos ?? []).flatMap((d) => [d?.a?.foto, d?.b?.foto])];
    await Promise.all(srcs.map(cargar));
}

// ---------- La cancha en perspectiva ----------
// u: de −1 a 1 a lo ancho; v: de 0 (el arco propio, abajo) a 1 (el del frente, arriba). La cancha va del borde de
// abajo (yb) al de arriba (yt), que se ve más angosto (d: cuánto se achica).
const E = { cx: 540, yb: 1440, yt: 760, Wb: 1040, d: 0.32 };
const s1 = 1 / (1 + E.d);
const sv = (v) => 1 / (1 + E.d * v);
const Y = (v) => E.yb - ((E.yb - E.yt) * (1 - sv(v))) / (1 - s1);
const X = (u, v) => E.cx + ((u * E.Wb) / 2) * sv(v);
const vDeY = (y) => {
    const s = 1 - ((E.yb - y) * (1 - s1)) / (E.yb - E.yt);
    return (1 / s - 1) / E.d;
};

// ---------- Las formaciones ----------
// Por líneas, de atrás para adelante (cuántos hay en cada una). Las líneas quedan a la misma distancia en la pantalla,
// del arquero (V0) a los delanteros (V1), y cada una se abre a lo ancho según cuántos tiene. La 4-2-3-1 va con los
// volantes adelantados (la «tercera imagen» que eligió PF el 21/12/2026), para que las fichas sean más grandes.
// escala: el tamaño de las fichas, el más grande en que ninguna placa pisa a otra (medido con seTocan y los nombres
// largos de la maqueta, de 0,02 en 0,02; la 4-2-3-1, de 0,01 en 0,01): los tamaños que aprobó PF.
const V0 = 0.07, V1 = 0.8;
const ABRE = { 1: 0, 2: 0.34, 3: 0.58, 4: 0.76, 5: 0.84 };
const PUESTO = { ARQ: 'Arquero', DEF: 'Defensor', VOL: 'Volante', MED: 'Mediocampista', ENG: 'Enganche', DEL: 'Delantero', DT: 'DT' };
const LADOS = { 1: [''], 2: ['izquierda', 'derecha'], 3: ['izquierda', 'centro', 'derecha'], 4: ['izquierda', 'centro izquierda', 'centro derecha', 'derecha'], 5: ['izquierda', 'centro izquierda', 'centro', 'centro derecha', 'derecha'] };
function porLineas(lineas, puestos, alturas = null, anchos = null) {
    const y0 = Y(V0), y1 = Y(V1);
    const out = [];
    lineas.forEach((n, k) => {
        const h = alturas ? alturas[k] : k / (lineas.length - 1);
        const v = vDeY(y0 + (y1 - y0) * h);
        const us = anchos?.[k] ?? Array.from({ length: n }, (_, i) => (n === 1 ? 0 : -ABRE[n] + (2 * ABRE[n] * i) / (n - 1)));
        us.forEach((u, i) => out.push({ u, v, puesto: puestos[k], lado: LADOS[n][i] }));
    });
    return out;
}
export const FORMACIONES_PYQ = {
    '4-3-3': { texto: '4-3-3', escala: 0.86, lugares: porLineas([1, 4, 3, 3], ['ARQ', 'DEF', 'MED', 'DEL']) },
    '4-4-2': { texto: '4-4-2', escala: 0.86, lugares: porLineas([1, 4, 4, 2], ['ARQ', 'DEF', 'MED', 'DEL']) },
    '3-5-2': { texto: '3-5-2', escala: 0.86, lugares: porLineas([1, 3, 5, 2], ['ARQ', 'DEF', 'MED', 'DEL']) },
    '3-4-3': { texto: '3-4-3', escala: 0.86, lugares: porLineas([1, 3, 4, 3], ['ARQ', 'DEF', 'MED', 'DEL']) },
    '4-2-3-1': { texto: '4-2-3-1', escala: 0.77, lugares: porLineas([1, 4, 2, 3, 1], ['ARQ', 'DEF', 'VOL', 'ENG', 'DEL'], [0, 0.3, 0.6, 0.7, 1], [null, [-0.76, -0.25, 0.25, 0.76], [-0.36, 0.36], [-0.74, 0, 0.74], null]) },
    '2-3-1': { texto: 'Fútbol 7 · 2-3-1', escala: 0.74, lugares: porLineas([1, 2, 3, 1], ['ARQ', 'DEF', 'MED', 'DEL']) }
};
// Las formaciones propias (PF, 22/12/2026: «si quiero hacer 4-1-3-2, la ponga»): los números de cada línea, de atrás para
// adelante y sin el arquero. Suman 10 (once jugadores) o 6 (fútbol 7), con hasta cinco líneas y hasta cinco por línea.
// Vale escribirla como salga: «4-1-3-2», «4132», «4 1 3 2». Devuelve { clave, error }: la clave, si es buena.
export const LINEAS_MAX = 5, POR_LINEA_MAX = 5;
export function leerFormacion(t) {
    const L = (String(t ?? '').match(/\d/g) ?? []).map(Number);
    const suma = L.reduce((a, b) => a + b, 0);
    if (!L.length) return { clave: null, suma: 0, error: '' };
    if (L.some((n) => n < 1 || n > POR_LINEA_MAX)) return { clave: null, suma, error: `De 1 a ${POR_LINEA_MAX} jugadores por línea.` };
    if (L.length > LINEAS_MAX) return { clave: null, suma, error: `Hasta ${LINEAS_MAX} líneas.` };
    if (suma > 10) return { clave: null, suma, error: `Suman ${suma}: tienen que sumar 10, sin contar al arquero.` };
    if (L.length < 2 || (suma !== 10 && suma !== 6)) return { clave: null, suma, error: suma < 10 ? `Suman ${suma}: ${suma === 9 ? 'falta 1' : `faltan ${10 - suma}`} para llegar a 10, sin contar al arquero${suma < 6 ? ' (o a 6, para fútbol 7)' : ''}.` : 'Poné al menos dos líneas.' };
    return { clave: L.join('-'), suma, error: '' };
}
// El puesto de cada línea: la primera, defensores; la última, delanteros; y las del medio, según cuántas son.
function puestosPropios(L) {
    const medio = L.slice(1, -1);
    const m = medio.length === 2 ? (medio[0] > 2 ? ['MED', 'ENG'] : ['VOL', medio[0] === 2 ? 'ENG' : 'MED']) : medio.length === 3 ? ['VOL', 'MED', 'ENG'] : medio.map(() => 'MED');
    return ['ARQ', 'DEF', ...m, 'DEL'];
}
// Dónde va cada uno en una formación propia. Con hasta tres líneas, a la misma distancia, como las de arriba. Con más, se
// busca el lugar de cada línea (cuánto se adelanta y cuánto se abre) con que las fichas quedan más grandes sin que
// ninguna placa pise a otra, ni al DT; entre dos parecidos, el más parejo. Son cuentas: da lo mismo en todos lados.
const MEDIA_PLACA = 1.21, SEPARA = 0.15;
function acomodar(L) {
    const n = L.length;
    const base = L.reduce((a, b) => a + b, 0) > 7 ? 86 : 100;
    const tope = base === 86 ? 0.86 : 0.74; // las fichas, como mucho, del tamaño de las formaciones de arriba
    const radio = (v) => base * (0.84 + 0.16 * sv(v));
    // Con qué escala se empiezan a tocar dos fichas (con su placa): de costado o una arriba de la otra.
    const toca = (a, b) => {
        const [abajo, arriba] = a.y >= b.y ? [a, b] : [b, a];
        return Math.max((Math.abs(a.x - b.x) - 6) / (MEDIA_PLACA * (a.r + b.r)), (abajo.y - arriba.y - 6) / (1.45 * abajo.r + 0.775 * arriba.r));
    };
    const dt = { x: X(LUGAR_DT.u, LUGAR_DT.v), y: Y(LUGAR_DT.v), r: radio(LUGAR_DT.v) * LUGAR_DT.escala };
    const parejo = (k) => k / (n - 1);
    // Dos entre uno y uno (el rombo del 4-1-2-1-2) van más abiertos, así se lee el rombo.
    const abre = L.map((m, k) => (m === 2 && L[k - 1] === 1 && L[k + 1] === 1 ? 0.52 : ABRE[m]));
    const anchos = L.map((m, k) => (m === 1 ? [0] : [...new Set((n > 4 ? [1, 0.9, 1.1, 1.2] : [1]).map((z) => Math.min(abre[k] * z, m >= 4 ? ABRE[5] : 0.8)))]));
    let y0 = Y(V0), y1 = Y(V1), mejor = null;
    // Con las fichas más chicas queda lugar arriba y abajo: las puntas se corren y se vuelve a buscar.
    for (let vuelta = 0; vuelta < 4; vuelta++) {
        mejor = { puntos: -1 };
        const poner = (k, hAntes, ya, escala, raro) => {
            if (escala - raro <= mejor.puntos) return;
            if (k === n) return void (mejor = { puntos: escala - raro, escala, lugares: ya.slice(1) });
            let hs = [parejo(k)];
            if (n > 4 && k > 0 && k < n - 1) {
                for (let i = 1; i < 40; i++) if (i / 40 >= hAntes + SEPARA - 1e-9 && i / 40 <= 1 - SEPARA * (n - 1 - k) + 1e-9) hs.push(i / 40);
                hs = hs.sort((a, b) => Math.abs(a - parejo(k)) - Math.abs(b - parejo(k)));
            }
            for (const h of hs) for (const ancho of anchos[k]) {
                const v = vDeY(y0 + (y1 - y0) * h);
                const linea = Array.from({ length: L[k] }, (_, i) => {
                    const u = L[k] === 1 ? 0 : -ancho + (2 * ancho * i) / (L[k] - 1);
                    return { u, v, x: X(u, v), y: Y(v), r: radio(v), k, i };
                });
                let e = escala;
                linea.forEach((p, i) => [...ya, ...linea.slice(0, i)].forEach((q) => (e = Math.min(e, toca(p, q)))));
                poner(k + 1, h, [...ya, ...linea], e, raro + 0.03 * (Math.abs(h - parejo(k)) + Math.abs(ancho - abre[k])));
            }
        };
        poner(0, 0, [dt], tope + 0.005, 0);
        const menos = tope - Math.min(tope, mejor.escala);
        y0 = Y(V0) + menos * radio(V0) * 0.775;
        y1 = Y(V1) - menos * radio(V1) * 1.45;
    }
    return mejor;
}
const propias = new Map();
// Una formación por su clave: una de las de arriba, una propia (se arma la primera vez) o null si no es ninguna.
export function formacionPorClave(clave) {
    if (Object.hasOwn(FORMACIONES_PYQ, clave ?? '')) return FORMACIONES_PYQ[clave];
    if (typeof clave !== 'string' || leerFormacion(clave).clave !== clave) return null;
    if (!propias.has(clave)) {
        const L = [1, ...clave.split('-').map(Number)];
        const puestos = puestosPropios(L.slice(1));
        const m = acomodar(L);
        propias.set(clave, { texto: L.reduce((a, b) => a + b, 0) > 7 ? clave : `Fútbol 7 · ${clave}`, escala: Math.floor(m.escala * 100) / 100, lugares: m.lugares.map(({ u, v, k, i }) => ({ u, v, puesto: puestos[k], lado: LADOS[L[k]][i] })), propia: true });
    }
    return propias.get(clave);
}
export const formacionDe = (r) => formacionPorClave(r?.formacion) ?? FORMACIONES_PYQ['4-3-3'];
// El DT (PF, 21/12/2026: «habría que agregarle la ubicación al entrenador»; «yo lo pondría a la derecha» y que el
// nombre quede arriba de la línea blanca): abajo a la derecha, donde ninguna formación tiene a nadie, un poco más chico
// que los jugadores (escala), así su ficha y su nombre entran enteros adentro de la cancha (medido con nombres de hasta
// «MARTÍNEZ QUARTA», en todas las formaciones). Va último, después de los delanteros.
export const LUGAR_DT = { u: 0.7, v: 0.075, puesto: 'DT', lado: '', escala: 0.85 };
// Los lugares de una ronda: los de la formación y, si va con DT (r.conDT), el suyo al final.
export const lugaresDe = (r) => (r?.conDT ? [...formacionDe(r).lugares, LUGAR_DT] : formacionDe(r).lugares);
// Cómo se llama cada lugar («Defensor · izquierda»), para la edición y los botones.
export const nombreDelLugar = (l) => (l.lado ? `${PUESTO[l.puesto]} · ${l.lado}` : PUESTO[l.puesto]);
export const puestoCorto = (l) => PUESTO[l.puesto];

// El tamaño de cada ficha en su lugar (más chica al fondo) y dónde va su placa.
let escalaMedida = null; // la que se está probando (seTocan)
function medida(n, v, escala) {
    const r = (escalaMedida ?? escala) * (n > 7 ? 86 : 100) * (0.84 + 0.16 * sv(v));
    return { r, tam: Math.round(r * 0.38) };
}
export function fichasDe(r) {
    const f = formacionDe(r);
    const n = f.lugares.length; // el tamaño, por los de la formación (el DT no cuenta)
    return lugaresDe(r).map((l) => {
        const m = medida(n, l.v, f.escala);
        const r = m.r * (l.escala ?? 1), tam = l.escala ? Math.round(r * 0.38) : m.tam;
        const x = X(l.u, l.v), y = Y(l.v) - r * 0.35;
        return { x, y, r, tam, py: y + r * 0.86 };
    });
}
// Para medir la escala: si alguna placa pisa a otra, con estos nombres y esta escala.
export function seTocan(c, formacion, nombres, escala, conDT = false) {
    escalaMedida = escala;
    const k = fichasDe({ formacion, conDT }).map((p, i) => {
        c.font = `${p.tam}px Anton`;
        const w = Math.min(c.measureText(nombres[i % nombres.length]).width, maxTexto(p)) + p.tam, h = p.tam * 1.38;
        return [Math.min(p.x - p.r * 1.1, p.x - w / 2), p.y - p.r * 1.1, Math.max(p.x + p.r * 1.1, p.x + w / 2), p.py + h / 2];
    });
    escalaMedida = null;
    const pisa = (a, b, m = 6) => a[0] < b[2] + m && b[0] < a[2] + m && a[1] < b[3] + m && b[1] < a[3] + m;
    for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) if (pisa(k[i], k[j])) return true;
    return false;
}
// El nombre no pasa de este ancho (si es más largo, se achica la letra).
const maxTexto = (p) => p.r * 2.5;

// ---------- Los tiempos ----------
// La presentación: el primer par ya está en el centro en `entra`; cada par se queda QUEDA y se va en SALE mientras
// entra el siguiente (en ENTRA, 0,25 s después de que empezó a irse el anterior). Los arqueros entran como el último.
// Cada duelo: k arranca en t (los arqueros, cuando entran; los demás, cuando aterriza el elegido del anterior); se
// elige en e (la marca, al menos ELIGE_MIN después de que arrancó); el elegido vuela de e + ANTES_DE_VOLAR a
// e + ANTES_DE_VOLAR + VUELO.
const PASO = 1, PRIMERO = 0.5, ENTRA_PAR = 0.3, SALE_PAR = 0.25;
export const ELIGE_MIN = 0.8, ANTES_DE_VOLAR = 0.25, VUELO = 0.75;
export const SIGUE = ANTES_DE_VOLAR + VUELO; // cuánto después de elegir arranca el duelo siguiente
// Los pares de la presentación (los índices de los duelos): de adelante para atrás, los delanteros primero, y al final
// los arqueros (el 0), que se quedan.
export function presentacionDe(r) {
    const n = Math.min((r.duelos ?? []).length, formacionDe(r).lugares.length); // el DT no pasa en la presentación
    const N = Math.max(0, Math.min(Math.round(Number(r.presenta) || 0), n - 1));
    return [...Array.from({ length: N }, (_, j) => n - 1 - j), 0];
}
const saleDe = (r, j) => (r.entra ?? 0) + PRIMERO + j * PASO;
const entraDe = (r, j) => (j === 0 ? (r.entra ?? 0) : saleDe(r, j - 1) + SALE_PAR);
// Cuándo arranca el primer duelo (cuando entran los arqueros).
export const inicioDuelos = (r) => entraDe(r, presentacionDe(r).length - 1);
// Los tiempos de cada duelo con estas marcas: [{ t, e, cat }] (e = Infinity si todavía no se eligió). Los duelos que
// vienen después de uno sin elegir no aparecen.
export function tiemposDuelos(r, marcas = r.aciertos) {
    const n = (r.duelos ?? []).length;
    const out = [];
    let t = inicioDuelos(r);
    for (let k = 0; k < n; k++) {
        const a = (marcas ?? []).find((x) => x.k === k);
        if (!a) {
            out.push({ t, e: Infinity, cat: null });
            break;
        }
        const e = Math.max(a.momento, t + ELIGE_MIN);
        out.push({ t, e, cat: a.cat === 1 ? 1 : 0 });
        t = e + SIGUE;
    }
    return out;
}
// Cuándo aterriza el último elegido (para la duración).
export function ultimoAterriza(r, marcas = r.aciertos) {
    const d = tiemposDuelos(r, marcas).filter((x) => Number.isFinite(x.e));
    return d.length ? d.at(-1).e + SIGUE : inicioDuelos(r);
}

// ---------- El dibujo ----------
const cl = (x) => Math.max(0, Math.min(1, x));
const av = (t, a, d) => cl((t - a) / d);
const eo = (p) => 1 - Math.pow(1 - p, 3);
const eio = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const HEX = /^#[0-9a-f]{6}$/i;
const luz = (h) => {
    if (!HEX.test(h ?? '')) return 0;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const colorDe = (eq) => (HEX.test(eq?.color ?? '') ? eq.color : '#FFFFFF');
// La letra de la placa: la que eligió PF para el equipo (`letra`) o, si no eligió, negra o blanca, la que se lee mejor
// sobre su color.
export const letraSola = (color) => (luz(color) > 0.5 ? '#0B0B0B' : '#FFFFFF');
export const letraDe = (eq) => (HEX.test(eq?.letra ?? '') ? eq.letra : letraSola(colorDe(eq)));
function quad(c, u0, v0, u1, v1) {
    c.beginPath();
    c.moveTo(X(u0, v0), Y(v0));
    c.lineTo(X(u1, v0), Y(v0));
    c.lineTo(X(u1, v1), Y(v1));
    c.lineTo(X(u0, v1), Y(v1));
    c.closePath();
}
function texto(c, t, x, y, fuente, color) {
    c.font = fuente;
    c.fillStyle = color;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillText(t, x, y + c.measureText('H').actualBoundingBoxAscent / 2);
}
const INCLINA = Math.tan(Math.PI / 18);
function inclinado(c, cx, cy, w, h, color) {
    const d = (INCLINA * h) / 2;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(cx - w / 2 + d, cy - h / 2);
    c.lineTo(cx + w / 2 + d, cy - h / 2);
    c.lineTo(cx + w / 2 - d, cy + h / 2);
    c.lineTo(cx - w / 2 - d, cy + h / 2);
    c.closePath();
    c.fill();
}
// La bandera o el escudo de un equipo, en un círculo con un borde blanco. La bandera llena el círculo; el escudo va
// entero, sobre blanco.
function insignia(c, eq, x, y, r) {
    const im = lista(eq?.img);
    c.save();
    c.beginPath();
    c.arc(x, y, r + Math.max(2, r * 0.12), 0, Math.PI * 2);
    c.fillStyle = '#FFFFFF';
    c.fill();
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.clip();
    if (im && eq.tipo === 'escudo') {
        const k = Math.min((r * 1.6) / im.width, (r * 1.6) / im.height);
        c.drawImage(im, x - (im.width * k) / 2, y - (im.height * k) / 2, im.width * k, im.height * k);
    } else if (im) {
        const lado = Math.min(im.width, im.height);
        c.drawImage(im, (im.width - lado) / 2, (im.height - lado) / 2, lado, lado, x - r, y - r, 2 * r, 2 * r);
    } else {
        c.fillStyle = colorDe(eq);
        c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    c.restore();
}
// Una ficha: la foto en círculo con el aro de su equipo, la insignia arriba a la derecha y la placa inclinada montada
// sobre la parte de abajo. Sin jugador (eq null), un lugar vacío: una silueta clarita.
// A medio borrar se borra toda junta (enGrupo): nunca se ve el disco a través de la foto.
function ficha(c, x, y, r, jug, eq, como = {}) {
    const { tam, py, gris = 0, alfa = 1, brillo = 0, nombreAlfa = 1, conNombre = true, dt = false, sup = false, tope = r * 2.5, foto = null } = como;
    if (alfa <= 0) return;
    if (alfa < 0.999) {
        const lado = Math.max(r * 1.7, tope / 2 + (tam ?? 0) * 1.6), abajo = Math.max(y + r * 1.3, (py ?? y) + (tam ?? 0) * 1.6 + 10);
        return enGrupo(c, alfa, { x0: x - lado, y0: y - r * 1.5, x1: x + lado, y1: abajo }, r + 100 * brillo + 4, (q) => ficha(q, x, y, r, jug, eq, { ...como, alfa: 1 }));
    }
    c.save();
    const aro = eq ? colorDe(eq) : 'rgba(255,255,255,.3)';
    // La sombra está siempre y el brillo va aparte, encima, y se apaga: antes el brillo iba en lugar de la sombra, y cuando
    // terminaba la sombra aparecía de golpe (PF, 23/12/2026).
    const disco = (color, borroso, baja) => {
        c.save();
        c.shadowColor = color;
        c.shadowBlur = borroso;
        c.shadowOffsetY = baja;
        c.beginPath();
        c.arc(x, y, r * 1.08, 0, Math.PI * 2);
        c.fillStyle = aro;
        c.fill();
        c.restore();
    };
    // Solo lo que hace la sombra, sin el disco: el disco se dibuja lejos, afuera del lienzo, y su sombra cae acá.
    const soloSombra = (...cual) => {
        const m = c.getTransform(), lejos = c.canvas.width * 2 + 4000;
        c.save();
        c.setTransform(m.a, m.b, m.c, m.d, m.e - lejos, m.f);
        c.shadowOffsetX = lejos;
        disco(...cual);
        c.restore();
    };
    if (brillo > 0) {
        soloSombra('rgba(0,0,0,.45)', r * 0.3, r * 0.1);
        soloSombra(`rgba(255,255,255,${0.9 * brillo})`, 46 * brillo, 0);
        disco('rgba(0,0,0,0)', 0, 0);
    } else disco('rgba(0,0,0,.45)', r * 0.3, r * 0.1);
    c.save();
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.clip();
    const im = foto ?? (jug ? lista(jug.foto) : null);
    if (im) {
        c.drawImage(im, x - r, y - r, 2 * r, 2 * r);
        if (gris > 0) {
            c.globalAlpha = gris;
            c.globalCompositeOperation = 'saturation';
            c.fillStyle = '#888';
            c.fillRect(x - r, y - r, 2 * r, 2 * r);
            c.globalCompositeOperation = 'source-over';
            c.fillStyle = `rgba(0,0,0,${0.3 * gris})`;
            c.fillRect(x - r, y - r, 2 * r, 2 * r);
        }
    } else {
        c.fillStyle = 'rgba(8,12,24,.8)';
        c.fillRect(x - r, y - r, 2 * r, 2 * r);
        c.fillStyle = 'rgba(255,255,255,.14)';
        c.beginPath();
        c.arc(x, y - r * 0.2, r * 0.32, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.ellipse(x, y + r * 0.6, r * 0.6, r * 0.4, 0, Math.PI, 0);
        c.fill();
    }
    c.restore();
    if (eq) insignia(c, eq, x + r * 0.74, y - r * 0.7, r * 0.22);
    // El DT lleva su cartelito, arriba a la izquierda (también su lugar vacío, así se ve que es el del DT).
    if (dt) {
        const tt = Math.round(r * 0.34);
        inclinado(c, x - r * 0.72, y - r * 0.78, tt * 1.9, tt * 1.25, '#FFD23F');
        texto(c, 'DT', x - r * 0.72, y - r * 0.78 - 1, `${tt}px Anton`, '#0B0B0B');
    }
    // Y un suplente del 11 ideal, el suyo.
    if (sup) {
        const tt = Math.round(r * 0.32);
        inclinado(c, x - r * 0.72, y - r * 0.78, tt * 2.4, tt * 1.25, '#FFFFFF');
        texto(c, 'SUP', x - r * 0.72, y - r * 0.78 - 1, `${tt}px Anton`, '#0B0B0B');
    }
    const nombre = String(jug?.nombre ?? '').trim().toUpperCase();
    if (eq && conNombre && nombre && nombreAlfa > 0) {
        c.save();
        c.globalAlpha *= nombreAlfa;
        const y0 = py + (1 - nombreAlfa) * 10;
        c.font = `${tam}px Anton`;
        const ancho = c.measureText(nombre).width;
        const t2 = ancho > tope ? Math.max(8, Math.floor((tam * tope) / ancho)) : tam;
        c.font = `${t2}px Anton`;
        const w = c.measureText(nombre).width + tam, h = tam * 1.38;
        inclinado(c, x + tam * 0.1, y0 + tam * 0.12, w, h, 'rgba(0,0,0,.5)');
        inclinado(c, x, y0, w, h, aro);
        texto(c, nombre, x, y0 - 1, `${t2}px Anton`, letraDe(eq));
        c.restore();
    }
    c.restore();
}
function cancha(c) {
    c.save();
    c.shadowColor = 'rgba(0,0,0,.55)';
    c.shadowBlur = 40;
    c.shadowOffsetY = 18;
    quad(c, -1, 0, 1, 1);
    c.fillStyle = '#1F6B3A';
    c.fill();
    c.restore();
    for (let f = 0; f < 8; f++) {
        quad(c, -1, f / 8, 1, (f + 1) / 8);
        c.fillStyle = f % 2 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.06)';
        c.fill();
    }
    c.strokeStyle = 'rgba(255,255,255,.55)';
    c.lineWidth = 4;
    quad(c, -0.96, 0.02, 0.96, 0.98);
    c.stroke();
    quad(c, -0.45, 0.02, 0.45, 0.2);
    c.stroke();
    quad(c, -0.2, 0.02, 0.2, 0.08);
    c.stroke();
    c.beginPath();
    for (let a = 0; a <= 1.001; a += 0.02) {
        const u = -0.22 + 0.44 * a, v = 0.98 - 0.12 * Math.sin(Math.PI * a);
        if (a) c.lineTo(X(u, v), Y(v));
        else c.moveTo(X(u, v), Y(v));
    }
    c.stroke();
    c.strokeStyle = '#FFFFFF';
    c.lineWidth = 8;
    quad(c, -1, 0, 1, 1);
    c.stroke();
}
// El cartel del partido: del ancho del borde de arriba de la cancha, apoyado sobre ella con un aire chico. Una barra
// negra inclinada; cada mitad con su insignia, el nombre y el año (centrados en su mitad; el de la derecha, espejado),
// y una raya de su color abajo; el VS amarillo en el medio.
const CARTEL = { alto: 84, aire: 22, vs: 70 };
function encabezado(c, r) {
    const ancho = E.Wb * s1 - 10, alto = CARTEL.alto, y = E.yt - CARTEL.aire - alto / 2, x0 = E.cx - ancho / 2;
    const d = (INCLINA * alto) / 2;
    c.save();
    c.save();
    c.shadowColor = 'rgba(0,0,0,.5)';
    c.shadowBlur = 24;
    c.shadowOffsetY = 8;
    inclinado(c, E.cx, y, ancho, alto, '#0B0B0B');
    c.restore();
    const yc = y - 3.5; // el medio de la barra, sin la raya de color de abajo
    const mitad = (ancho - CARTEL.vs) / 2;
    [0, 1].forEach((k) => {
        const eq = r.equipos?.[k] ?? {};
        const col = colorDe(eq);
        c.save();
        c.beginPath();
        c.moveTo(x0 + d, y - alto / 2);
        c.lineTo(x0 + ancho + d, y - alto / 2);
        c.lineTo(x0 + ancho - d, y + alto / 2);
        c.lineTo(x0 - d, y + alto / 2);
        c.closePath();
        c.clip();
        c.fillStyle = col;
        c.fillRect(k ? E.cx : x0 - 20, y + alto / 2 - 7, ancho / 2 + 20, 7);
        c.restore();
        // La insignia, el nombre y el año, juntos y centrados en su mitad (si no entran, la letra se achica).
        const pais = String(eq.nombre ?? '').trim().toUpperCase();
        const anio = String(eq.anio ?? '').trim();
        const lado = 20, aire = 14;
        let tp = 38;
        const medir = () => {
            c.font = `${tp}px Anton`;
            const wp = c.measureText(pais).width;
            c.font = `${Math.round(tp * 0.68)}px Anton`;
            const wa = anio ? c.measureText(anio).width : 0;
            return { wp, wa, total: lado * 2 + aire + wp + (anio ? 10 + wa : 0) };
        };
        let m = medir();
        const cabe = mitad - 40;
        while (m.total > cabe && tp > 18) {
            tp -= 1;
            m = medir();
        }
        const centro = k ? E.cx + CARTEL.vs / 2 + mitad / 2 : x0 + mitad / 2;
        // El de la derecha, espejado: el nombre, el año y la insignia del lado de afuera.
        let ix = centro - m.total / 2;
        if (k) insignia(c, eq, ix + m.total - lado, yc, lado);
        else {
            insignia(c, eq, ix + lado, yc, lado);
            ix += lado * 2 + aire;
        }
        c.textAlign = 'left';
        c.textBaseline = 'alphabetic';
        c.font = `${tp}px Anton`;
        const sube = c.measureText('H').actualBoundingBoxAscent / 2;
        c.fillStyle = '#FFFFFF';
        c.fillText(pais, ix, yc + sube);
        if (anio) {
            c.font = `${Math.round(tp * 0.68)}px Anton`;
            c.fillStyle = col;
            c.fillText(anio, ix + m.wp + 10, yc + sube);
        }
    });
    inclinado(c, E.cx, y, CARTEL.vs, alto, '#FFD23F');
    texto(c, 'VS', E.cx, y - 3.5, '32px Anton', '#0B0B0B');
    c.restore();
}

// Los duelos y la presentación van grandes, en el centro.
const GRANDE = { cy: 1080, r: 200, gap: 262 };
function escena(c, t, r, marcas) {
    const K = fichasDe(r);
    const esDT = (k) => Boolean(r.conDT) && k === K.length - 1;
    const duelos = r.duelos ?? [];
    const n = Math.min(K.length, duelos.length);
    const entra = r.entra ?? 0;
    if (t < entra) return;
    const fin = Number.isFinite(r.fin) ? r.fin : Infinity;
    const D = tiemposDuelos(r, marcas).slice(0, n);
    const jug = (k, cat) => (cat === 1 ? duelos[k]?.b : duelos[k]?.a);
    const eq = (cat) => r.equipos?.[cat] ?? null;
    cancha(c);
    // Los que ya están en su lugar, y los lugares vacíos.
    for (let k = 0; k < K.length; k++) {
        const p = K[k];
        const d = D[k];
        const aterriza = d && Number.isFinite(d.e) ? d.e + SIGUE : Infinity;
        if (k < n && t >= aterriza) {
            ficha(c, p.x, p.y, p.r, jug(k, d.cat), eq(d.cat), { tam: p.tam, py: p.py, brillo: 1 - av(t, aterriza, 0.5), dt: esDT(k) });
        } else if (!esDT(k)) ficha(c, p.x, p.y, p.r * 0.8, null, null);
        // El lugar del DT aparece recién cuando le toca, después de los once (PF, 22/12/2026, como en el 11 ideal); si se
        // terminó sin elegirlo, se va.
        else if (d) ficha(c, p.x, p.y, p.r * 0.8, null, null, { dt: true, alfa: av(t, d.t, 0.3) * (Number.isFinite(d.e) ? 1 : 1 - av(t, fin, 0.35)) });
    }
    // La cancha un poco más oscura mientras pasan los grandes del centro.
    const t0 = D[0]?.t ?? Infinity;
    let oscuro = t < t0 ? 1 : 0;
    D.forEach((d, k) => {
        if (t < d.t) return;
        const llega = k === 0 ? 1 : eo(av(t, d.t, 0.3));
        const va = Number.isFinite(d.e) ? 1 - av(t, d.e + 0.3, 0.4) : 1 - av(t, fin, 0.4);
        oscuro = Math.max(oscuro, llega * va);
    });
    if (oscuro > 0) {
        c.save();
        quad(c, -1, 0, 1, 1);
        c.fillStyle = `rgba(4,7,5,${0.55 * oscuro})`;
        c.fill();
        c.restore();
    }
    // La presentación: pasan de a dos, el de la izquierda desde la izquierda y el de la derecha desde la derecha, al
    // mismo tiempo; se quedan un instante y cada uno se va para su lado mientras entran los dos siguientes. El último
    // par (los arqueros) lo dibuja su duelo.
    const pares = presentacionDe(r);
    pares.forEach((k, j) => {
        if (j === pares.length - 1) return;
        const ent = j === 0 ? 1 : eo(av(t, entraDe(r, j), ENTRA_PAR));
        const sal = eio(av(t, saleDe(r, j), SALE_PAR));
        if (ent <= 0 || sal >= 1) return;
        [0, 1].forEach((cat) => {
            const lado = cat ? 1 : -1;
            const x = E.cx + lado * GRANDE.gap + lado * (1 - ent) * 640 + lado * sal * 640;
            ficha(c, x, GRANDE.cy, GRANDE.r, jug(k, cat), eq(cat), { conNombre: false });
        });
    });
    // Los duelos.
    const tam = Math.round(GRANDE.r * 0.27);
    D.forEach((d, k) => {
        const elegido = Number.isFinite(d.e);
        if (t < d.t || (elegido && t > d.e + SIGUE + 0.05) || (!elegido && t > fin + 0.4)) return;
        const sinPresentacion = k === 0 && pares.length === 1; // sin presentación: los arqueros ya están en el cuadro 0
        const llega = sinPresentacion ? 1 : eo(av(t, d.t, 0.3)); // entran de los costados, sin rebote
        const nom = eo(av(t, d.t + 0.32, 0.35)); // los nombres, con un fundido cuando ya están quietos
        const vuelo = elegido ? av(t, d.e + ANTES_DE_VOLAR, VUELO) : 0;
        const sale = elegido ? eio(av(t, d.e + 0.05, 0.5)) : 0;
        const seVa = elegido ? 0 : av(t, fin, 0.35); // terminó sin elegir: se van los dos
        [0, 1].forEach((cat) => {
            const lado = cat ? 1 : -1;
            let x = E.cx + lado * GRANDE.gap + lado * (1 - llega) * 700, y = GRANDE.cy, rr = GRANDE.r;
            const j = jug(k, cat), e = eq(cat);
            if (elegido && cat === d.cat) {
                const p = K[k];
                if (t >= d.e && vuelo <= 0) rr *= 1 + 0.05 * Math.sin(av(t, d.e, 0.3) * Math.PI);
                if (vuelo > 0) {
                    const q = eio(vuelo);
                    x += (p.x - x) * q;
                    y += (p.y - y) * q - Math.sin(Math.PI * q) * 90;
                    rr += (p.r - rr) * q;
                }
                if (vuelo >= 1) return;
                const g = 1 - eio(vuelo);
                ficha(c, x, y, rr, j, e, { nombreAlfa: vuelo > 0 ? 1 : nom, tam: Math.round(tam * g + p.tam * (1 - g)), py: y + rr * 0.86, brillo: t >= d.e ? 0.6 * (1 - av(t, d.e + 0.25, 0.5)) : 0, dt: esDT(k) });
            } else if (elegido) {
                if (sale >= 1) return;
                rr = GRANDE.r * (1 - 0.12 * sale);
                y = GRANDE.cy + sale * 60;
                ficha(c, x, y, rr, j, e, { nombreAlfa: nom, tam, py: y + rr * 0.86, alfa: 1 - sale, gris: av(t, d.e, 0.3), dt: esDT(k) });
            } else ficha(c, x, y, rr, j, e, { nombreAlfa: nom, tam, py: y + rr * 0.86, alfa: 1 - seVa, dt: esDT(k) });
        });
        // El VS, después de los nombres, ya quietos.
        const vs = eo(av(t, d.t + 0.55, 0.3)) * (elegido ? 1 - av(t, d.e, 0.25) : 1 - seVa);
        if (vs > 0) {
            c.save();
            c.globalAlpha = vs;
            c.translate(E.cx, GRANDE.cy);
            c.scale(0.75 + 0.25 * vs, 0.75 + 0.25 * vs);
            c.shadowColor = 'rgba(0,0,0,.5)';
            c.shadowBlur = 18;
            c.shadowOffsetY = 6;
            inclinado(c, 0, 0, 104, 76, '#FFD23F');
            c.shadowColor = 'transparent';
            texto(c, 'VS', 0, 0, '46px Anton', '#0B0B0B');
            c.restore();
        }
    });
    encabezado(c, r);
}

// ---------- La cancha: 1920 × 1080, para jugar acostado ----------
// La escena entera (del cartel al pie de la cancha) llena el alto.
const CANCHA = { s: 1.28, cx: 960, cy: 540, ex: 540, ey: 1062 };
export function dibujarPanYQuesoCancha(c, t, r, marcas = r.aciertos) {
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
    c.translate(-CANCHA.ex, -CANCHA.ey);
    escena(c, t, r, marcas);
    c.restore();
}

// ---------- El video: sin fondo, para encima de la grabación ----------
export const ANCHO = 1080, ALTO = 1920;
export const VISTA_PANYQUESO = { ancho: ANCHO, alto: 960 };
export const SALIDA_PANYQUESO = { ancho: ANCHO * 2, alto: ALTO * 2 };
export const ENCUADRE_PANYQUESO = { escala: { min: 0.6, max: 1.2 }, posY: { min: -1600, max: 1600 } };
// Como en las maquetas: la escena entera, con el pie de la cancha a 1800 de 1920.
const VIDEO = { s: 1, pie: 1800 };
function encuadreDe(r) {
    const k = Math.max(ENCUADRE_PANYQUESO.escala.min, Math.min(ENCUADRE_PANYQUESO.escala.max, Number(r.escala) || 1));
    const dy = -Math.max(ENCUADRE_PANYQUESO.posY.min, Math.min(ENCUADRE_PANYQUESO.posY.max, Number(r.posY) || 0)) / 2;
    return { k, ox: (ANCHO / 2) * (1 - k), oy: (ALTO / 2) * (1 - k) + dy };
}
export function dibujarPanYQuesoVideo(c, t, r, marcas = r.aciertos, { fondo = true, recorte = false } = {}) {
    const S0 = c.canvas.width / ANCHO;
    const vista = c.canvas.height < ALTO * S0 - 1; // la vista previa de Rondas: la parte de la gráfica
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (fondo && !recorte) {
        c.fillStyle = MAGENTA;
        c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    } else c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    const Q = encuadreDe(r);
    if (vista) c.translate(0, -Math.round((((VIDEO.pie - 840) * Q.k + Q.oy) * S0) / 2) * 2);
    c.translate(Q.ox * S0, Q.oy * S0);
    c.scale(S0 * Q.k, S0 * Q.k);
    c.translate(ANCHO / 2, VIDEO.pie);
    c.scale(VIDEO.s, VIDEO.s);
    c.translate(-E.cx, -E.yb);
    escena(c, t, r, marcas);
    c.restore();
}

// Las piezas que comparte el 11 ideal (js/ideal-video.js): la cancha, las fichas, la insignia y las cuentas.
export const PIEZAS = { E, X, Y, sv, quad, texto, inclinado, insignia, ficha, cancha, colorDe, luz, cl, av, eo, eio };
