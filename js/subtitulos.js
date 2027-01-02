// Los subtítulos, al comienzo o en cualquier parte, encima del video de la cámara (PF, 23/12/2026: «subtítulos solamente al comienzo… ¿se va o se
// queda de Boca? Después ya no tiene más… así ya no tengo que volver a CapCut»). Como los suyos de CapCut: Montserrat en
// mayúscula, blanca, tamaño 10, trazo negro de 30, sombra negra al 90 % con desenfoque de 10 % y sin distancia, al medio y en
// Y 45, de a dos o tres palabras. Las medidas salen de su grabación de pantalla.
//
// Se escribe la frase una vez: se parte sola en renglones cortos y se reparte mientras la dicen, mirando el sonido. Lo que queda:
// Qué palabras van juntas se cambia tocando entre ellas (juntar y separar).
// { lineas: ['¿SE VA O', 'SE QUEDA', 'DE BOCA?'], marcas: [t0, t1, t2, t3] }: la línea i va de marcas[i] a marcas[i + 1], en
// segundos de la cámara (como los cortes: si se corta algo, los subtítulos siguen a lo que se dice).
// Acá están las cuentas y el dibujo; la pantalla, en js/camara-pantalla.js (solapa «Texto»).

import { marcarFija } from './grafica-quieta.js';

export const LETRA = '800 100px "Montserrat Subtitulos"';
export const cargarLetra = () => document.fonts?.load(LETRA, '¿SE VA O ÁÑ?').catch(() => {}) ?? Promise.resolve();
// tam e y, con los números de CapCut (y, para arriba, en un proyecto 4K).
export const COMO_CAPCUT_TEXTO = { tam: 10, y: 45 };
export const LIMITES = { tam: { min: 5, max: 24 }, y: { min: -1700, max: 1700 } };
const EM = 0.0046; // lo que mide la letra por cada punto de tamaño, contra el ancho del video
const TRAZO = 0.073, AURA = 0.045, BORROSO = 0.049, SOMBRA = 0.9; // contra la letra
const ANCHO_MAX = 0.9; // una línea más larga que esto se achica: con el trazo, queda entre los costados de la plantilla

export const enMayuscula = (t) => String(t ?? '').toLocaleUpperCase('es').replace(/\s+/g, ' ').trim();
// La frase en renglones: los que se escribieron (con Enter) o, si es de un solo renglón, partida sola en líneas parejas, de hasta 12
// letras contando los espacios («¿SE VA O», «SE QUEDA», «DE BOCA?») y sin dejar un «DE» o un «LA» colgando si se puede. Una palabra
// más larga va sola, y un año va siempre con lo que tiene antes («INDEPENDIENTE 2002»).
const CUELGAN = new Set(['DE', 'DEL', 'LA', 'EL', 'LOS', 'LAS', 'UN', 'UNA', 'EN', 'CON', 'POR', 'AL', 'TU', 'SU', 'MI']);
export function partir(texto, tope = 12) {
    const puestos = String(texto ?? '').split('\n').map(enMayuscula).filter(Boolean);
    if (puestos.length !== 1 || esAMano(texto)) return puestos;
    const P = [], mejor = [{ costo: 0, lineas: [] }];
    for (const x of puestos[0].split(' ')) P.length && /^\d{4}\D*$/.test(x) ? (P[P.length - 1] += ` ${x}`) : P.push(x);
    for (let b = 1; b <= P.length; b++) {
        for (let a = b - 1; a >= 0; a--) {
            const linea = P.slice(a, b).join(' ');
            if (linea.length > tope && a < b - 1) break;
            const costo = mejor[a].costo + Math.max(0, tope - linea.length) ** 2 + (b < P.length && CUELGAN.has(P[b - 1]) ? 12 : 0);
            if (!mejor[b] || costo < mejor[b].costo) mejor[b] = { costo, lineas: [...mejor[a].lineas, linea] };
        }
    }
    return mejor.at(-1).lineas;
}

// ---------- Qué palabras van en cada subtítulo ----------
// (PF, 23/12/2026: «yo quiero que Independiente 2002 esté todo junto… ajustar puntualmente qué entra en cada subtítulo».) Partida a
// mano, la frase lleva un Enter entre uno y otro; si quedó todo en un solo subtítulo, un Enter al final (si no, se partiría sola).
export const esAMano = (frase) => String(frase ?? '').includes('\n');
const pal = (t) => String(t ?? '').split(/\s+/).filter(Boolean);
// Como se ve en el campo donde se escribe: de corrido.
export const deCorrido = (frase) => pal(frase).join(' ');
export const escrita = (lineas) => (lineas.length === 1 ? `${lineas[0]}\n` : lineas.join('\n'));
// Dónde corta un texto con Enter: después de cuántas palabras.
function cortesDe(filas) {
    const C = [];
    let van = 0;
    for (const f of filas) C.push((van += pal(f).length));
    return [...new Set(C)].filter((c) => c > 0 && c < van);
}
// Se cambió lo escrito (antes, `habia`; ahora, `texto`): lo que se había juntado o separado a mano queda, y se corre con sus
// palabras. Los Enter que se ven en el campo mandan solos: se ponen y se sacan ahí.
export function seguirEscribiendo(frase, habia, texto) {
    const aLaVista = cortesDe(texto.split('\n')), V = pal(texto);
    let cortes = aLaVista, junto = false;
    if (esAMano(frase)) {
        const W = pal(frase), ya = new Set(cortesDe(String(habia ?? '').split('\n')));
        let p = 0, q = 0;
        while (p < Math.min(W.length, V.length) && W[p].toUpperCase() === V[p].toUpperCase()) p++;
        while (q < Math.min(W.length, V.length) - p && W[W.length - 1 - q].toUpperCase() === V[V.length - 1 - q].toUpperCase()) q++;
        const corre = cortesDe(frase.split('\n')).filter((c) => !ya.has(c)).map((c) => (c <= p ? c : c >= W.length - q ? c + V.length - W.length : -1));
        cortes = [...aLaVista, ...corre.filter((c) => c > 0 && c < V.length)];
        junto = !cortes.length && p + q > 0 && !ya.size;
    }
    if (!cortes.length) return junto ? `${V.join(' ')}\n` : texto.replace(/\n+$/, '');
    const L = [], C = [...new Set(cortes)].sort((a, b) => a - b);
    [...C, V.length].forEach((c, i) => L.push(V.slice(i ? C[i - 1] : 0, c).join(' ')));
    return L.join('\n');
}
// Juntar el subtítulo i con el que sigue: dura lo de los dos.
export const juntar = ({ lineas, marcas }, i) => ({ lineas: [...lineas.slice(0, i), `${lineas[i]} ${lineas[i + 1]}`, ...lineas.slice(i + 2)], marcas: marcas.filter((_, k) => k !== i + 1) });
// Separar el i después de n palabras. Los demás no se mueven; `cuando(dos, a, b)` dice en qué momento cambia, entre a y b.
export function separar({ lineas, marcas }, i, n, cuando) {
    const P = lineas[i].split(' '), dos = [P.slice(0, n).join(' '), P.slice(n).join(' ')], [a, b] = [marcas[i], marcas[i + 1]];
    const t = Math.max(a + Math.min(MINIMO, (b - a) / 2), Math.min(b - Math.min(MINIMO, (b - a) / 2), cuando(dos, a, b)));
    return { lineas: [...lineas.slice(0, i), ...dos, ...lineas.slice(i + 1)], marcas: [...marcas.slice(0, i + 1), t, ...marcas.slice(i + 1)] };
}

const letras = (t) => Math.max(1, t.replace(/[^\p{L}\p{N}]/gu, '').length);
const POR_LETRA = 0.068; // segundos por letra, medido en su video
export const MINIMO = 0.08; // lo más corto que puede durar una línea
// Cuándo va cada línea, desde el segundo `desde`: arranca con la voz, dura lo que se tarda en decirla y los cambios caen donde
// baja el sonido. `onda`: el volumen de cada centésima, de 0 a 1 (null: solo las cuentas). `tope`: hasta dónde puede llegar.
// `fin`: si se sabe dónde termina la frase (entonces también se sabe que arranca justo en `desde`).
export function repartir(lineas, desde, onda = null, tope = Infinity, fin = null) {
    const pesos = lineas.map((x) => letras(x) + 1), total = pesos.reduce((a, b) => a + b, 0), estima = Math.max(0.5, total * POR_LETRA * 0.92);
    let a = desde, b = desde + estima;
    const suave = onda && ((t) => {
        const k = Math.round(t * 100);
        let v = 0, n = 0;
        for (let i = Math.max(0, k - 2); i <= Math.min(onda.length - 1, k + 2); i++) (v += onda[i]), n++;
        return n ? v / n : 0;
    });
    let piso = 0;
    if (suave) {
        const V = [];
        for (let t = desde; t < desde + 5; t += 0.02) V.push(suave(t));
        V.sort((x, y) => x - y);
        piso = Math.max(0.03, V[Math.floor(V.length * 0.9)] * 0.22);
    }
    if (suave && fin === null) {
        const hay = (t) => [0, 0.03, 0.06].every((d) => suave(t + d) > piso);
        for (let t = desde; t < desde + 3; t += 0.01) if (hay(t)) {
            a = t - desde < 0.06 ? desde : t - 0.04;
            break;
        }
        b = a + estima;
        // El final: el primer silencio de verdad cerca de lo que tendría que durar.
        for (let t = a + estima * 0.72; t < a + estima * 1.7; t += 0.01) if ([0, 0.04, 0.08, 0.12].every((d) => suave(t + d) < piso)) {
            b = t + 0.04;
            break;
        }
    }
    b = Math.min(fin ?? b, tope);
    const marcas = [a];
    let van = 0;
    for (let i = 0; i < lineas.length - 1; i++) {
        van += pesos[i];
        let t = a + ((b - a) * van) / total;
        if (suave) {
            let mejor = Infinity, donde = t;
            for (let d = -0.09; d <= 0.0901; d += 0.01) {
                const v = suave(t + d) + Math.abs(d) * 0.8;
                if (v < mejor) [mejor, donde] = [v, t + d];
            }
            t = donde;
        }
        marcas.push(Math.max(marcas[i] + MINIMO, t));
    }
    marcas.push(Math.max(marcas.at(-1) + MINIMO, b));
    return marcas.map((t) => Math.round(t * 1000) / 1000);
}
// La línea que va en el segundo t (−1, ninguna). Con un pelo de aire: `t` es el comienzo de un cuadro, y las marcas también.
const PELO = 0.002;
export function cualVa(sub, t) {
    if (!sub?.lineas?.length) return -1;
    for (let i = 0; i < sub.lineas.length; i++) if (t >= sub.marcas[i] - PELO && t < sub.marcas[i + 1] - PELO) return i;
    return -1;
}
// Correr una marca: la 0 lleva a todas; las del medio, entre sus vecinas; la última, el final.
export function correrMarca(marcas, j, t, piso = 0, tope = Infinity) {
    if (j === 0) return correrTodo(marcas, t - marcas[0], piso, tope);
    const m = [...marcas];
    m[j] = Math.max(m[j - 1] + MINIMO, Math.min(j + 1 < m.length ? m[j + 1] - MINIMO : tope, t));
    return m;
}
export function correrTodo(marcas, dt, piso = 0, tope = Infinity) {
    const d = Math.max(piso - marcas[0], Math.min(tope - marcas.at(-1), dt));
    return marcas.map((t) => t + d);
}
// El final en t, con las del medio en proporción.
export function terminarEnMarca(marcas, t, tope = Infinity) {
    const a = marcas[0], n = marcas.length - 1, b = Math.max(a + n * MINIMO, Math.min(tope, t)), k = (b - a) / (marcas.at(-1) - a);
    return marcas.map((x) => a + (x - a) * k);
}

// ---------- El dibujo ----------
// Cada línea se arma una vez, en su propio lienzo, y después se pega: la sombra (del trazo un poco más ancho, borrosa), el trazo
// y la letra.
const hechas = new Map();
function hoja(texto, em) {
    const clave = `${em}|${texto}`;
    if (hechas.has(clave)) return hechas.get(clave);
    const cv = document.createElement('canvas'), c = cv.getContext('2d'), fuente = `800 ${em}px "Montserrat Subtitulos", Montserrat, sans-serif`;
    c.font = fuente;
    const m = c.measureText(texto), aire = Math.ceil(em * (TRAZO + AURA + BORROSO * 3.2) + 2), alto = c.measureText('E').actualBoundingBoxAscent;
    const izq = Math.ceil(m.actualBoundingBoxLeft), der = Math.ceil(m.actualBoundingBoxRight), sube = Math.ceil(m.actualBoundingBoxAscent), baja = Math.ceil(m.actualBoundingBoxDescent);
    cv.width = izq + der + 2 * aire;
    cv.height = sube + baja + 2 * aire;
    const x = aire + izq, y = aire + sube, lejos = cv.width + 1000;
    c.font = fuente;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.save();
    c.shadowColor = `rgba(0,0,0,${SOMBRA})`;
    c.shadowBlur = em * BORROSO * 2;
    c.shadowOffsetX = lejos;
    c.lineWidth = 2 * em * (TRAZO + AURA);
    c.strokeText(texto, x - lejos, y);
    c.restore();
    c.lineWidth = 2 * em * TRAZO;
    c.strokeStyle = '#000';
    c.strokeText(texto, x, y);
    c.fillStyle = '#fff';
    c.fillText(texto, x, y);
    const h = { cv: marcarFija(cv), medio: y - alto / 2, ancho: izq + der, x: aire + (izq + der) / 2 }; // (fija: la hoja no cambia más; para la huella del cuadro)
    if (hechas.size > 60) hechas.clear();
    hechas.set(clave, h);
    return h;
}
// `sub`: { lineas, marcas, tam, y }. Las mayúsculas quedan centradas en su altura.
export function dibujarSubtitulo(c, sub, t, ancho, alto) {
    const i = cualVa(sub, t);
    if (i < 0) return;
    let em = Math.max(8, Math.round((sub.tam ?? COMO_CAPCUT_TEXTO.tam) * EM * ancho)), h = hoja(sub.lineas[i], em);
    if (h.ancho > ANCHO_MAX * ancho) h = hoja(sub.lineas[i], (em = Math.max(8, Math.floor((em * ANCHO_MAX * ancho) / h.ancho))));
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.drawImage(h.cv, Math.round(ancho / 2 - h.x), Math.round(alto / 2 - ((sub.y ?? COMO_CAPCUT_TEXTO.y) / 3840) * alto - h.medio));
}

// ---------- Un título ----------
// Un título de varios renglones, con la letra, el trazo y la sombra de los subtítulos (la portada, js/camara-portada.js; PF,
// 26/12/2026). Cada renglón escrito (con Enter) se parte solo si no entra entre los costados de la plantilla, y una palabra que no
// entra achica todo el título. `tam`, como el de los subtítulos; `y`, el centro, de 0 (arriba) a 1 (abajo).
// Devuelve { arriba, abajo }, en puntos del lienzo, o null si no hay nada escrito.
const ANCHO_TITULO = 0.86, RENGLON = 1.16;
export function dibujarTitulo(c, texto, { tam, y }, ancho, alto) {
    const escritos = String(texto ?? '').split('\n').map(enMayuscula).filter(Boolean);
    if (!escritos.length) return null;
    const medir = document.createElement('canvas').getContext('2d'), tope = ANCHO_TITULO * ancho;
    let em = Math.max(8, Math.round(tam * EM * ancho)), lineas = [];
    for (let vuelta = 0; vuelta < 8; vuelta++) {
        medir.font = `800 ${em}px "Montserrat Subtitulos", Montserrat, sans-serif`;
        const mide = (t) => medir.measureText(t).width;
        lineas = [];
        let larga = 0;
        for (const renglon of escritos) {
            let va = '';
            for (const p of renglon.split(' ')) {
                larga = Math.max(larga, mide(p));
                if (va && mide(`${va} ${p}`) > tope) lineas.push(va), (va = p);
                else va = va ? `${va} ${p}` : p;
            }
            lineas.push(va);
        }
        if (larga <= tope || em <= 8) break;
        em = Math.max(8, Math.floor((em * tope) / larga)); // una palabra sola no entra: todo más chico
    }
    const paso = em * RENGLON, primero = y * alto - ((lineas.length - 1) * paso) / 2;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    lineas.forEach((l, i) => {
        const h = hoja(l, em);
        c.drawImage(h.cv, Math.round(ancho / 2 - h.x), Math.round(primero + i * paso - h.medio));
    });
    c.restore();
    return { arriba: primero - paso / 2, abajo: primero + (lineas.length - 1) * paso + paso / 2 };
}
