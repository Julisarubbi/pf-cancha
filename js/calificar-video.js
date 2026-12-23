// «Calificá del 1 al 10» (PF, 22/12/2026), para «calificá a los argentinos que pasaron por Nacional»: el dibujo, los
// tiempos y los sonidos. Es un formato aparte, con su motor completo. Cómo va (lo aprobó PF en la maqueta 4):
//   - La presentación: pasan algunos, sin nombre, de derecha a izquierda, con la misma función de Grande, Mediano, Chico
//     (xPresentacion: el primero 5 cuadros quieto; 20 para salir y, a la vez, 20 para entrar; 10 en el centro). Arriba,
//     la consigna («CALIFICÁ DEL 1 AL 10»), un renglón después del otro.
//   - Cada jugador entra por la derecha en 20 cuadros y se para en el centro, grande, con su nombre, encima de los que ya
//     tienen nota. Cuando el hincha la dice, aparece el número en el medio, con saltito.
//   - Para dejarle el lugar al que sigue, se achica y va a su lugar de la grilla: el nombre se va y el número queda en el
//     medio y grande. El que sigue entra recién cuando el anterior casi llegó: nunca se cruzan ni se empujan.
//   - Al final se ordenan solos, de mayor a menor (r.ordenar === false: quedan como salieron).
// La grilla siempre va pareja (PF: «13: 4 arriba, 5 en el centro y 4 abajo»): ver filasParejas.
//
// La ronda trae: jugadores [{ id, nombre, foto }] en el orden en que se preguntan (la foto, la gráfica entera del taller),
// aciertos [{ k, cat, momento, aparece? }] (k: el jugador; cat: la nota, de 0 a 10 para 1 a 11, y 11 sin nota; con medio
// punto, medio más: 6.5 es un 7,5; aparece: cuándo entra, si se eligió), promedio (si al final sale el promedio), consigna [renglones], placa { fondo, letra } (y tonos, si se cambió en Rondas), desde
// (cuándo arranca la presentación; null, sola), presentacion (los ids que pasan; si no está, los `pasan` que siguen al
// primero), cierra (cuándo va a su lugar el último, si se eligió), ordenar, filas (0 o nada: automático) y fin (cuándo
// terminó). `vivo`: se está jugando en la cancha.

import { cargarFuente, MAGENTA, ANCHO, ALTO, T, seg, CX, GRANDE, FUERA_D, FUERA_I, tramo, suave, xPresentacion, entraPrimero } from './motor-magenta.js';
import { ritmoDe, ritmoQueEntra } from './cuadros.js';

// La coma de los medios puntos sale de la de los títulos (la de los números trae solo los dígitos).
const NUMEROS = '"Montserrat Numeros", "Montserrat Titulos", Montserrat, "Plus Jakarta Sans", sans-serif';
const TITULOS = '"Montserrat Titulos", Montserrat, "Plus Jakarta Sans", sans-serif';
const PLACAS = '"Alfa Slab One", Rockwell, Georgia, serif';
export const PLACA_NORMAL = { fondo: '#22336F', letra: '#FFFFFF' };
const HEX = /^#[0-9a-f]{6}$/i;
export const placaDe = (r) => Object.fromEntries(Object.entries(PLACA_NORMAL).map(([k, v]) => [k, [r?.tonos?.[k], r?.placa?.[k], v].find((x) => HEX.test(x ?? ''))]));

// ---------- Las notas ----------
// Del 1 al 10, más el 11 (en el video de PF, a Atilio García le pusieron 11) y «sin nota», para el que no lo vio jugar.
export const SIN_NOTA = 11;
export const NOTAS = [...Array.from({ length: 11 }, (_, i) => String(i + 1)), 'SIN NOTA'];
export const valorDe = (cat) => (cat >= 0 && cat < SIN_NOTA ? cat + 1 : null);
// Los medios puntos (PF, 22/12/2026; «siete y medio»): del 1,5 al 10,5. `conMedio` le pone el medio a una nota, o se lo
// saca si ya lo tenía; null: a esa no se le puede (un 11, o sin nota).
export const tieneMedio = (cat) => cat >= 0 && cat < SIN_NOTA && cat % 1 !== 0;
export const conMedio = (cat) => (tieneMedio(cat) ? Math.floor(cat) : cat >= 0 && cat <= SIN_NOTA - 2 ? cat + 0.5 : null);
export const textoDeNota = (cat) => (valorDe(cat) === null ? 'SIN NOTA' : String(valorDe(cat)).replace('.', ','));
export const colorDeNota = (cat) => {
    const n = valorDe(cat);
    return n === null ? '#FFFFFF' : n >= 7 ? '#17F03A' : n >= 4 ? '#FFE100' : '#FF1744';
};
// Los de los botones y las marcas: los de la app, con la letra oscura, así se leen de un vistazo.
export const colorBoton = (cat) => {
    const n = valorDe(cat);
    return n === null ? '#AEB8B1' : n >= 7 ? '#19E065' : n >= 4 ? '#FFD23F' : '#FF6B77';
};
export function promedioDe(marcas) {
    const v = marcas.map((a) => valorDe(a.cat)).filter((x) => x !== null);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}
export const conComa = (n) => n.toLocaleString('es-AR', { maximumFractionDigits: 1 });
// «8 notas · promedio 7,1», o «5 de 8 · promedio 6» si terminó antes.
export function resumenDeNotas(marcas, total) {
    const p = promedioDe(marcas);
    return `${marcas.length === total ? `${total} notas` : `${marcas.length} de ${total}`}${p === null ? '' : ` · promedio ${conComa(p)}`}`;
}

// ---------- Las imágenes ----------
const imagenes = new Map();
function cargar(src) {
    if (!src) return Promise.resolve(null);
    if (imagenes.has(src)) return Promise.resolve(imagenes.get(src));
    const p = new Promise((ok) => {
        const im = new Image();
        im.onload = () => ok(im);
        im.onerror = () => ok(null);
        im.src = src;
    });
    imagenes.set(src, p);
    p.then((im) => (im ? imagenes.set(src, im) : imagenes.delete(src)));
    return p;
}
export async function prepararCalificar(r) {
    try {
        await Promise.all([document.fonts?.load('900 90px "Montserrat Numeros"', '0123456789'), document.fonts?.load('900 46px "Montserrat Titulos"', 'CALIFICÁ–'), cargarFuente()]);
    } catch {
        /* sigue con la del sistema */
    }
    await Promise.all((r.jugadores ?? []).map((j) => cargar(j.foto)));
}

// ---------- La grilla ----------
// Cuántos van en cada una de `filas` filas: todas iguales o, si no da justo, uno más en las que la dejan simétrica
// (13 → 4 + 5 + 4; 11 → 4 + 3 + 4; 18 en cuatro → 4 + 5 + 5 + 4).
export function filasParejas(n, filas) {
    const base = Math.floor(n / filas), out = Array(filas).fill(base);
    let mas = n % filas;
    const medio = (filas - 1) / 2;
    if (mas % 2 && filas % 2) {
        out[medio]++;
        mas--;
    }
    // De a dos, una arriba y otra abajo, desde el medio para afuera. Si queda uno solo (no se puede simétrica), va en la
    // de abajo: 7 → 3 + 4.
    for (let d = filas % 2 ? 1 : 0.5; mas > 0 && d <= medio; d++) {
        if (mas >= 2) out[medio - d]++;
        out[medio + d]++;
        mas -= 2;
    }
    return out;
}
const simetrica = (f) => f.every((x, i) => x === f[f.length - 1 - i]);
export const ZONA = { w: 960, h: 560, cy: 1330 }; // 960 × 560: que no la tapen los botones de TikTok y de Reels
const SEPARA = 0.1, MAXIMO = 260;
const grillas = new Map();
export function grillaDe(n, filasElegidas = 0) {
    const pedidas = Math.min(n, Math.max(0, Math.round(Number(filasElegidas) || 0)));
    const clave = `${n}|${pedidas}`;
    if (grillas.has(clave)) return grillas.get(clave);
    let mejor = null;
    for (let filas = pedidas || 1; filas <= (pedidas || Math.min(6, Math.max(1, n))); filas++) {
        const fila = filasParejas(n, filas), cols = Math.max(...fila);
        const d = Math.min(ZONA.w / (cols + (cols - 1) * SEPARA), ZONA.h / (filas + (filas - 1) * SEPARA), MAXIMO);
        // Lo más grande posible, pero prefiere las parejas, y que a los costados del que está en el centro se vean otros.
        const puntos = d * (simetrica(fila) ? 1 : 0.95) * (n > 3 && cols < 3 ? 0.8 : 1);
        if (!mejor || puntos > mejor.puntos + 0.5) mejor = { puntos, fila, d };
    }
    const { fila, d } = mejor, paso = d * (1 + SEPARA);
    const lugares = fila.flatMap((c, i) => Array.from({ length: c }, (_, j) => ({ x: CX + (j - (c - 1) / 2) * paso, y: ZONA.cy + (i - (fila.length - 1) / 2) * paso, d })));
    const g = { fila, d, lugares };
    grillas.set(clave, g);
    return g;
}
// La de una ronda: la de todos mientras se juega o se marca; en una terminada, la de los que tienen nota.
export const cuantosVan = (r, marcas = r.aciertos) => Math.max(1, finito(r.fin) && !r.vivo ? (marcas ?? []).filter((a) => finito(a.momento)).length : (r.jugadores ?? []).length);
export const grillaDeRonda = (r, marcas) => grillaDe(cuantosVan(r, marcas), r.filas);

// ---------- Los tiempos ----------
export const CRUZA = seg(T.mover); // lo que tarda en entrar (y en salir): 20 cuadros
const VA = 0.5; // del centro a su lugar
const DEJA = 0.42; // cuánto antes de que entre el que sigue arranca a irse el anterior
const MIRA = 1.2; // cuánto queda grande con la nota, si no se eligió cuándo entra el que sigue
export const ELIGE_MIN = 0.1; // lo menos entre que llega al centro y la nota
const QUEDA_MIN = 0.25; // lo menos que se ve la nota en grande
export const ENTRE = QUEDA_MIN + DEJA + CRUZA + ELIGE_MIN; // entre una nota y la siguiente
const ESPERA = 1; // sin elegir, el primero llega al centro 1 s antes de su nota
const ORDENA = 0.8, ANTES_DE_ORDENAR = 0.6, MAS_CON_PROMEDIO = 0.4;
export const AL_FINAL = 2.2; // lo que queda la grilla final
const finito = (x) => Number.isFinite(x) && x < 1e8; // 1e9: todavía sin marcar (en cargar video)

// Quiénes pasan en la presentación (no el primero: entra al final y se queda).
export const puedenPasar = (r) => (r.jugadores ?? []).slice(1).map((j) => j.id);
export function listaPresentacion(r) {
    const pueden = puedenPasar(r);
    if (Array.isArray(r.presentacion)) return r.presentacion.filter((id, i, a) => pueden.includes(id) && a.indexOf(id) === i);
    return pueden.slice(0, Math.max(0, Number.isFinite(r.pasan) ? r.pasan : 5));
}
// Cuánto pasa desde que arranca hasta que empieza a entrar el primero, con m que pasan.
const largoPres = (m) => (m ? seg(entraPrimero(m)) : 0);
// Con el video a 30 cuadros (js/cuadros.js), pasar y entrar duran el doble, salvo que no entre antes de la nota. Los límites de las
// marcas son siempre los de 60.
// Cuándo pasa todo. Por jugador que se ve, en orden: entra (empieza a entrar), llega (está en el centro), m (la nota), va
// (arranca a su lugar) y puesto. Lo que no pasa, Infinity. Mientras se juega o se marca, después del último con nota
// viene uno más: el que está en el centro esperando la suya.
export function tiempos(r, marcas = r.aciertos) {
    const n = (r.jugadores ?? []).length, cerrada = finito(r.fin);
    const A = (marcas ?? []).filter((a) => a.k >= 0 && a.k < n).sort((a, b) => a.k - b.k);
    const conNota = A.filter((a) => finito(a.momento));
    const sigue = (conNota.at(-1)?.k ?? -1) + 1;
    const van = [...conNota];
    if (sigue < n && (!cerrada || r.vivo)) van.push(A.find((a) => a.k === sigue) ?? { k: sigue, momento: Infinity });
    const lista = listaPresentacion(r);
    const m0 = conNota[0]?.momento, ritmo = ritmoDe(r);
    let pasan = lista.length, desde, pres = ritmo;
    if (r.desde != null) {
        desde = r.desde;
        // Con el arranque elegido, pasan los que entran antes de la primera nota.
        if (finito(m0)) while (pasan > 0 && desde + largoPres(pasan) + CRUZA + ELIGE_MIN > m0 + 0.002) pasan--;
        if (finito(m0)) pres = ritmoQueEntra(ritmo, largoPres(pasan) + CRUZA, m0 - 0.3 - desde);
    } else {
        const hasta = finito(m0) ? m0 - ESPERA - CRUZA : Infinity;
        if (finito(hasta)) while (pasan > 0 && largoPres(pasan) > hasta) pasan--;
        if (finito(m0)) pres = ritmoQueEntra(ritmo, largoPres(pasan) + CRUZA, m0 - ESPERA);
        desde = finito(hasta) ? Math.max(0, m0 - ESPERA - CRUZA * pres - largoPres(pasan) * pres) : 0;
    }
    const J = [];
    for (const a of van) {
        const antes = J.at(-1), m = finito(a.momento) ? a.momento : Infinity;
        let entra = desde + largoPres(pasan) * pres, cruza = CRUZA * pres;
        if (antes) {
            entra = finito(a.aparece) ? a.aparece : antes.m + MIRA + DEJA;
            if (finito(m)) entra = Math.min(entra, m - (finito(a.aparece) ? CRUZA : Math.min(CRUZA * ritmo, Math.max(CRUZA, m - antes.m - QUEDA_MIN - DEJA - ELIGE_MIN))) - ELIGE_MIN);
            entra = Math.max(entra, antes.m + QUEDA_MIN + DEJA);
            cruza = CRUZA * ritmoQueEntra(ritmo, CRUZA, m - ELIGE_MIN - entra);
            antes.va = entra - DEJA;
        }
        if (cerrada && !finito(m) && entra >= r.fin) break; // terminó antes de que entre
        J.push({ k: a.k, cat: a.cat ?? null, entra, llega: entra + cruza, m, va: Infinity });
    }
    // El último con nota: 1,2 s después, o cuando se eligió.
    const ultimo = J.filter((x) => finito(x.m)).at(-1), espera = J.find((x) => !finito(x.m));
    let orden = Infinity;
    if (ultimo && (cerrada || conNota.length === n)) {
        if (!espera) ultimo.va = Math.max(ultimo.m + QUEDA_MIN, finito(r.cierra) ? r.cierra : ultimo.m + MIRA);
        // Si terminó con uno sin nota en el centro, se ordenan cuando ese ya se fue.
        orden = Math.max(ultimo.va + VA + ANTES_DE_ORDENAR, espera ? r.fin + CRUZA + 0.2 : 0);
    }
    for (const x of J) x.puesto = x.va + VA;
    return { desde, pasan, lista: lista.slice(0, pasan), J, orden, cerrada, pres };
}
// El promedio, arriba de la grilla final, si la edición lo pide: sale cuando ya quedaron acomodados.
const conPromedio = (r, X) => (r.promedio === true && finito(X.orden) ? promedioDe(X.J.filter((x) => finito(x.m))) : null);
const salePromedio = (r, X) => X.orden + (r.ordenar === false ? 0 : ORDENA) + 0.05;
// Hasta cuándo se mueve algo, y lo que queda quieta la grilla final.
export function finCalificar(r) {
    const X = tiempos(r);
    return Math.max(finito(X.orden) ? X.orden + (r.ordenar === false ? 0 : ORDENA) + AL_FINAL + (conPromedio(r, X) ? MAS_CON_PROMEDIO : 0) : 0, finito(r.fin) ? r.fin : 0);
}
// Cuándo termina una ronda en la que todos tienen nota: cuando quedaron ordenados.
export const finCompleto = (r, marcas) => tiempos({ ...r, fin: Infinity }, marcas).orden + ORDENA;
// Entre qué segundos puede arrancar la presentación, para que el primero llegue antes de su nota.
export function limitesDesde(r) {
    const m0 = (r.aciertos ?? []).map((a) => a.momento).filter(finito).sort((a, b) => a - b)[0];
    return [0, finito(m0) ? Math.max(0, m0 - CRUZA - ELIGE_MIN) : Infinity];
}
// Entre qué segundos puede entrar el de la marca i (no la primera), y cuándo puede irse a su lugar el último.
export const limitesEntra = (r, i) => {
    const min = (r.aciertos[i - 1]?.momento ?? 0) + QUEDA_MIN + DEJA;
    return [min, Math.max(min, (r.aciertos[i]?.momento ?? Infinity) - CRUZA - ELIGE_MIN)];
};
export const limitesCierra = (r) => [(r.aciertos.at(-1)?.momento ?? 0) + QUEDA_MIN, Infinity];
// Entre qué segundos puede ir la nota de la marca i.
export function limitesNota(r, i) {
    const antes = r.aciertos[i - 1], sigue = r.aciertos[i + 1];
    const min = antes ? antes.momento + ENTRE : (r.desde ?? 0) + CRUZA + ELIGE_MIN;
    return [min, sigue ? Math.max(min, sigue.momento - ENTRE) : Infinity];
}
// Las notas con sus momentos de verdad: nunca antes de que ese jugador esté en el centro. En la cancha (`vivo`), con la
// presentación entera y cada uno entrando solo, como se ve ahí; en un video, el jugador entra antes para llegar a tiempo.
export function conMomentos(r, marcas, vivo = false) {
    const out = [];
    for (const a of [...marcas].sort((x, y) => x.k - y.k)) {
        if (!finito(a.momento)) {
            out.push(a);
            continue;
        }
        const antes = out.at(-1);
        const entra = antes ? antes.momento + (vivo ? MIRA : QUEDA_MIN) + DEJA : (r.desde ?? 0) + (vivo ? largoPres(listaPresentacion(r).length) : 0);
        out.push({ ...a, momento: Math.round(Math.max(a.momento, entra + CRUZA + ELIGE_MIN) * 1000) / 1000 });
    }
    return out;
}
// Los sonidos: un woosh por cada uno que entra (y al ordenarse) y el pop con cada nota.
export function eventosCalificar(r) {
    const X = tiempos(r), ev = [];
    for (let i = 1; i < X.pasan; i++) ev.push({ tipo: 'otra', t: X.desde + seg(30 * i - 25) * X.pres + 0.05 });
    for (const x of X.J) {
        if (finito(x.entra)) ev.push({ tipo: 'otra', t: x.entra + 0.05 });
        if (finito(x.m)) ev.push({ tipo: 'pop', t: x.m });
    }
    if (finito(X.orden) && r.ordenar !== false) ev.push({ tipo: 'otra', t: X.orden + 0.1 });
    if (conPromedio(r, X) !== null) ev.push({ tipo: 'pop', t: salePromedio(r, X) });
    return ev.sort((a, b) => a.t - b.t);
}

// ---------- El dibujo ----------
const lerp = (a, b, q) => a + (b - a) * q;
const Y = ZONA.cy;
// El número entra con un saltito: de chico a apenas más grande, y se asienta.
const salto = (x) => (x >= 1 ? 1 : x <= 0 ? 0 : x < 0.35 ? lerp(0.4, 1.12, x / 0.35) : 1 + 0.12 * Math.cos(((x - 0.35) / 0.65) * Math.PI / 2) ** 2);
// Las sombras no siguen la escala del lienzo: se les pone a mano, así el video en 4K es igual a la vista previa.
const escalaDe = (c) => c.getTransform().a;
function circulo(c, j, x, y, d) {
    const im = j?.foto ? imagenes.get(j.foto) : null;
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.42)';
    c.shadowBlur = d * 0.05 * escalaDe(c);
    c.shadowOffsetY = d * 0.015 * escalaDe(c);
    c.beginPath();
    c.arc(x, y, d / 2 - 1, 0, Math.PI * 2);
    c.fillStyle = '#FFFFFF';
    c.fill();
    c.restore();
    if (im instanceof Image) {
        c.imageSmoothingQuality = 'high';
        const lado = (d * 3375) / 3200; // la gráfica del taller lleva un poco de aire alrededor del aro
        // Siempre en círculo: si se subió una foto cuadrada, no se le ven las puntas.
        c.save();
        c.beginPath();
        c.arc(x, y, lado / 2, 0, Math.PI * 2);
        c.clip();
        c.drawImage(im, x - lado / 2, y - lado / 2, lado, lado);
        c.restore();
        return;
    }
    // Sin gráfica todavía: el círculo con la inicial.
    c.save();
    c.beginPath();
    c.arc(x, y, d / 2 - 1, 0, Math.PI * 2);
    c.fillStyle = '#24352A';
    c.fill();
    c.fillStyle = '#FFFFFF';
    c.font = `${d * 0.45}px Anton, Impact, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(j?.nombre || '?').slice(0, 1).toUpperCase(), x, y + d * 0.02);
    c.restore();
}
// La tipografía de la placa no trae las letras con acentos de otros lados (MODRIĆ): van sin el acento.
const conLetras = (t) => t.replace(/[^\u0000-\u00ff]/g, (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
function placa(c, nombre, x, y, esc, alfa, P) {
    const texto = conLetras(nombre);
    if (alfa <= 0 || !texto) return;
    c.save();
    c.globalAlpha = alfa;
    let tam = 46 * esc;
    c.font = `${tam}px ${PLACAS}`;
    const ancho = c.measureText(texto).width, max = 640 * esc;
    if (ancho > max) c.font = `${(tam *= max / ancho)}px ${PLACAS}`;
    const w = Math.min(ancho, max) + 36 * esc, h = 66 * esc;
    c.fillStyle = P.fondo;
    c.shadowColor = 'rgba(0,0,0,0.35)';
    c.shadowBlur = 12 * esc * escalaDe(c);
    c.beginPath();
    c.roundRect(x - w / 2, y - h / 2, w, h, 14 * esc);
    c.fill();
    c.shadowColor = 'transparent';
    c.fillStyle = P.letra;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillText(texto, x, y + c.measureText('H').actualBoundingBoxAscent / 2);
    c.restore();
}
// `cabe`: el ancho que puede ocupar (un 10,5 es más ancho que el círculo: se achica).
function numero(c, cat, x, y, tam, cabe = Infinity) {
    if (tam <= 1) return;
    const n = valorDe(cat), s = n === null ? '–' : textoDeNota(cat);
    c.save();
    c.font = `900 ${tam}px ${n === null ? TITULOS : NUMEROS}`;
    if (tieneMedio(cat)) {
        const ancho = c.measureText(s).width;
        if (ancho > cabe) c.font = `900 ${(tam *= cabe / ancho)}px ${NUMEROS}`;
    }
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.lineJoin = 'round';
    c.shadowColor = '#000000';
    c.shadowBlur = tam * 0.14 * escalaDe(c);
    c.strokeStyle = '#000000';
    c.lineWidth = tam * 0.2;
    const yy = y + tam * 0.35;
    c.strokeText(s, x, yy);
    c.shadowColor = 'transparent';
    c.fillStyle = colorDeNota(cat);
    c.fillText(s, x, yy);
    c.restore();
}
// El orden final: de mayor a menor (los empatados, como salieron) y los que no tienen nota, al final.
export const ordenFinal = (J) => J.slice().sort((a, b) => (valorDe(b.cat) ?? -1) - (valorDe(a.cat) ?? -1) || a.k - b.k);

function escena(c, t, r, marcas, { derecha = FUERA_D, izquierda = FUERA_I } = {}) {
    const X = tiempos(r, marcas), jug = r.jugadores ?? [], P = placaDe(r);
    const porId = new Map(jug.map((j) => [j.id, j]));
    // La presentación, con la consigna arriba hasta que entra el primero.
    const entra0 = X.J[0]?.entra ?? Infinity;
    X.lista.forEach((id, i) => {
        const x = t < X.desde ? null : xPresentacion(i, ((t - X.desde) * 60) / X.pres, { derecha, izquierda });
        if (x !== null) circulo(c, porId.get(id), x, Y, GRANDE);
    });
    const renglones = (Array.isArray(r.consigna) ? r.consigna : []).map((s) => String(s).trim().toUpperCase()).filter(Boolean);
    if (renglones.length && X.pasan && t >= X.desde && t < entra0 + CRUZA / 2) {
        const s = renglones[Math.min(renglones.length - 1, Math.floor(((t - X.desde) / (entra0 + CRUZA / 2 - X.desde)) * renglones.length))];
        c.save();
        c.font = `900 46px ${TITULOS}`;
        c.font = `900 ${46 * Math.min(1, 960 / c.measureText(s).width)}px ${TITULOS}`;
        c.textAlign = 'center';
        c.textBaseline = 'alphabetic';
        c.lineJoin = 'round';
        c.lineWidth = 9;
        c.strokeStyle = '#000000';
        c.strokeText(s, CX, Y - GRANDE / 2 - 34);
        c.fillStyle = '#FFFFFF';
        c.fillText(s, CX, Y - GRANDE / 2 - 34);
        c.restore();
    }
    const conNota = X.J.filter((x) => finito(x.m));
    const G = grillaDeRonda(r, marcas).lugares, final = grillaDe(Math.max(1, conNota.length), r.filas).lugares;
    const lugarDe = (x) => G[Math.min(X.cerrada && !r.vivo ? conNota.indexOf(x) : x.k, G.length - 1)];
    const q = suave(tramo(t, X.orden, X.orden + ORDENA));
    const orden = r.ordenar === false ? conNota : ordenFinal(conNota);
    // Abajo, los que ya están en su lugar; arriba, el que se va y el que está en el centro.
    const van = X.J.filter((x) => t >= x.entra).sort((a, b) => (t >= a.puesto ? 0 : 1) - (t >= b.puesto ? 0 : 1) || a.k - b.k);
    for (const x of van) {
        const j = jug[x.k], tieneNota = finito(x.m);
        // En la cancha, si se terminó sin ponerle nota, sigue de largo por la izquierda.
        const afuera = !tieneNota && X.cerrada ? suave(tramo(t, r.fin, r.fin + CRUZA)) : 0;
        if (afuera >= 1) continue;
        const enCentro = derecha + (CX - derecha) * suave(tramo(t, x.entra, x.llega)) + (izquierda - CX) * afuera;
        const v = tieneNota ? suave(tramo(t, x.va, x.puesto)) : 0;
        let px = enCentro, py = Y, d = GRANDE;
        if (v > 0) {
            const g = lugarDe(x);
            [px, py, d] = [lerp(enCentro, g.x, v), lerp(Y, g.y, v), lerp(GRANDE, g.d, v)];
        }
        if (q > 0 && tieneNota) {
            const o = final[orden.indexOf(x)];
            [px, py, d] = [lerp(px, o.x, q), lerp(py, o.y, q), lerp(d, o.d, q)];
        }
        circulo(c, j, px, py, d);
        placa(c, String(j?.nombre ?? '').toUpperCase(), px, py + d / 2 - 8 * (d / GRANDE), d / GRANDE, 1 - tramo(v, 0, 0.34), P);
        if (tieneNota && t >= x.m) numero(c, x.cat, px, py, d * lerp(0.46, 0.6, v) * salto((t - x.m) / 0.28), d * 0.86);
    }
    const p = conPromedio(r, X), desde = p === null ? 0 : salePromedio(r, X);
    if (p !== null && t >= desde) {
        const arriba = Math.min(...final.map((g) => g.y - g.d / 2));
        promedio(c, p, CX, arriba - 50, salto((t - desde) / 0.28));
    }
}
// «PROMEDIO 7,3»: la palabra en blanco y el número con el color de su nota.
function promedio(c, valor, x, y, esc) {
    const partes = [['PROMEDIO', `900 46px ${TITULOS}`, '#FFFFFF', 9], [conComa(Math.round(valor * 10) / 10), `900 84px ${NUMEROS}`, colorDeNota(Math.round(valor * 10) / 10 - 1), 15]];
    const aire = 18;
    c.save();
    c.translate(x, y);
    c.scale(esc, esc);
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.lineJoin = 'round';
    c.strokeStyle = '#000000';
    const anchos = partes.map(([s, f]) => ((c.font = f), c.measureText(s).width));
    let px = -(anchos[0] + aire + anchos[1]) / 2;
    partes.forEach(([s, f, color, linea], i) => {
        c.font = f;
        c.lineWidth = linea;
        const py = c.measureText('0').actualBoundingBoxAscent / 2;
        c.strokeText(s, px, py);
        c.fillStyle = color;
        c.fillText(s, px, py);
        px += anchos[i] + aire;
    });
    c.restore();
}

// ---------- La cancha: 1920 × 1080, para jugar acostado ----------
const CANCHA = { s: 1.5, cx: 960, cy: 548 };
export function dibujarCalificarCancha(c, t, r, marcas = r.aciertos) {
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
export const VISTA_CALIFICAR = { ancho: ANCHO, alto: 800 }; // en Rondas, la franja de la gráfica
const VISTA_DESDE = 940;
export const SALIDA_CALIFICAR = { ancho: ANCHO * 2, alto: ALTO * 2 };
export const ENCUADRE_CALIFICAR = { escala: { min: 0.5, max: 1.1 }, posY: { min: -1600, max: 1600 } };
function encuadreDe(r) {
    const { escala, posY } = ENCUADRE_CALIFICAR;
    const k = Math.max(escala.min, Math.min(escala.max, Number(r.escala) || 1));
    const dy = -Math.max(posY.min, Math.min(posY.max, Number(r.posY) || 0)) / 2;
    const ox = (ANCHO / 2) * (1 - k), oy = (ALTO / 2) * (1 - k) + dy;
    // Entran y salen apenas afuera del borde de la pantalla, aunque la gráfica esté achicada.
    return { k, ox, oy, derecha: (ANCHO + (GRANDE * k) / 2 + 20 - ox) / k, izquierda: (-(GRANDE * k) / 2 - 20 - ox) / k };
}
export function dibujarCalificarVideo(c, t, r, marcas = r.aciertos, { fondo = true, recorte = false } = {}) {
    const S0 = c.canvas.width / ANCHO;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (fondo && !recorte) {
        c.fillStyle = MAGENTA;
        c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    } else c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    let bordes;
    if (c.canvas.height < ALTO * S0 - 1) {
        c.scale(S0, S0);
        c.translate(0, -VISTA_DESDE);
    } else {
        bordes = encuadreDe(r);
        c.translate(bordes.ox * S0, bordes.oy * S0);
        c.scale(S0 * bordes.k, S0 * bordes.k);
    }
    escena(c, t, r, marcas, bordes);
    c.restore();
}
