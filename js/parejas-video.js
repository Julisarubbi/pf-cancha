// «¿Quién es más grande?» (PF, 24/12/2026, con un video suyo de ejemplo): las parejas de escudos están todas desde el primer cuadro, de a
// tres por renglón, y el hincha dice en cada una cuál es más grande. El que elige crece y pasa adelante; el otro queda en gris, más
// chico y atrás. Lo que PF aprobó en la muestra:
//   - Tres parejas por renglón, con el mismo espacio y centradas (nunca una sola); ver `renglones`.
//   - En qué orden se preguntan se elige aparte de dónde está cada una (ver `ordenDe`). La que se pregunta se enciende, de a poco.
//   - Está todo puesto desde el primer cuadro, siempre (PF: «la presentación ya tiene que estar; no puede aparecer así de golpe»).
//   - Todos los escudos ocupan más o menos lo mismo (por superficie, no por alto) y van tal cual: sin borde agregado.
//   - Con «Iguales», los dos quedan en color.
//   - Al terminar, los elegidos hacen una ola: el repaso.
//   - El título (r.titulo): 'chico' (arranca grande y queda chico arriba, así el que entra a mitad del video sabe de qué se trata),
//     'grande' (siempre grande), 'sale' (se va a los dos segundos, como en su ejemplo) o 'no'. Se achica antes de que se encienda la
//     primera. El tamaño y la altura se cambian a mano (r.tituloK y r.tituloY).
//
// El mismo dibujo va en dos lugares: la cancha (dibujarParejasCancha, 1920 × 1080, sobre un fondo oscuro) y el video sin fondo
// (dibujarParejasVideo, transparente o magenta, en 4K, con su escala y su altura).
//
// La ronda trae: parejas [{ a, b }] (la imagen de cada uno, de arriba a abajo como se ven), orden (en cuál se pregunta), titulo y texto (lo que dice), entra (cuándo está todo puesto), aciertos
// [{ k, cat, momento, aparece? }] (k: la pareja; cat: 0, el de la izquierda; 1, el de la derecha; 2, iguales; aparece: cuándo se enciende, si se
// eligió) y fin (cuándo terminó: ahí va la ola).

import { MAGENTA } from './motor-magenta.js';
import { quietoAsi } from './nitidez.js';

export const TEXTO = '¿Quién es más grande?';
export const TITULOS = [['chico', 'Grande y después chico'], ['grande', 'Siempre grande'], ['sale', 'Se va a los 2 segundos'], ['no', 'Sin título']];
export const MAX_PAREJAS = 16;

// ---------- Las imágenes ----------
// Cada escudo se recorta a lo que se ve y se guarda en color, en gris y con su sombra (a mano: el Safari del iPhone no tiene filtros en el
// lienzo). En color va a su tamaño original (600; PF, 24/12/2026: «en la máxima calidad posible»): en 4K, el que gana llega a 470 puntos,
// así que nunca se estira. En gris va más chico (LADO_GRIS), que es más de lo que ocupa: así no se come la memoria del iPhone.
const LADO_IMAGEN = 600, LADO_GRIS = 420;
// La sombra, suave (PF: «que no parezca de golpe»): dos capas, una ancha y tenue y otra más cerca del borde. Va en una hoja aparte, chica
// (es toda difusa), con lugar para que se apague del todo. En partes del lado del escudo: [transparencia, qué tan difusa, cuánto baja].
const LADO_SOMBRA = 160, AIRE = 0.3, CAPAS = [[0.3, 0.17, 0.035], [0.2, 0.065, 0.014]];
const imagenes = new Map();
function recortar(im) {
    const N = 200, c = Object.assign(document.createElement('canvas'), { width: N, height: N }), x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, 0, N, N);
    const d = x.getImageData(0, 0, N, N).data;
    let y0 = N, y1 = -1, x0 = N, x1 = -1, area = 0;
    for (let i = 0; i < N * N; i++) {
        if (d[i * 4 + 3] < 60) continue;
        const u = i % N, v = (i / N) | 0;
        y0 = Math.min(y0, v);
        y1 = Math.max(y1, v);
        x0 = Math.min(x0, u);
        x1 = Math.max(x1, u);
        area++;
    }
    if (!area) return null;
    // Un punto más de cada lado: el borde suavizado no se corta.
    [x0, y0, x1, y1] = [Math.max(0, x0 - 1), Math.max(0, y0 - 1), Math.min(N, x1 + 2), Math.min(N, y1 + 2)];
    const kx = im.naturalWidth / N, ky = im.naturalHeight / N, w = (x1 - x0) * kx, h = (y1 - y0) * ky;
    const a = (lado) => {
        const k = Math.min(1, lado / Math.max(w, h)), W = Math.round(w * k), H = Math.round(h * k);
        const limpio = Object.assign(document.createElement('canvas'), { width: W, height: H }), q = limpio.getContext('2d', { willReadFrequently: true });
        q.imageSmoothingQuality = 'high';
        q.drawImage(im, x0 * kx, y0 * ky, w, h, 0, 0, W, H);
        return { limpio, q, W, H };
    };
    const S = a(LADO_SOMBRA), L = Math.max(S.W, S.H), aire = Math.ceil(L * AIRE);
    // La sombra sola, sin el escudo: se dibuja de un lado y su sombra cae en el otro, que es el que se guarda.
    const SW = S.W + 2 * aire, SH = S.H + 2 * aire, doble = Object.assign(document.createElement('canvas'), { width: 2 * SW, height: SH }), z = doble.getContext('2d');
    for (const [alfa, difusa, baja] of CAPAS) {
        z.shadowColor = `rgba(0,0,0,${alfa})`;
        z.shadowBlur = difusa * L;
        z.shadowOffsetX = SW;
        z.shadowOffsetY = baja * L;
        z.drawImage(S.limpio, aire, aire);
    }
    const sombra = Object.assign(document.createElement('canvas'), { width: SW, height: SH });
    sombra.getContext('2d').drawImage(doble, SW, 0, SW, SH, 0, 0, SW, SH);
    const G = a(LADO_GRIS), px = G.q.getImageData(0, 0, G.W, G.H), p = px.data;
    for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = (0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2]) * 0.92;
    G.q.putImageData(px, 0, 0);
    return { color: quietoAsi(a(LADO_IMAGEN).limpio), gris: quietoAsi(G.limpio), sombra, aire: aire / L, w, h, raiz: Math.sqrt(area * kx * ky) };
}
function cargar(src) {
    if (!src) return Promise.resolve(null);
    if (!imagenes.has(src)) {
        const p = new Promise((ok) => {
            const im = new Image();
            im.onload = () => {
                try {
                    ok(recortar(im));
                } catch {
                    ok(null);
                }
            };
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
    return x?.color ? x : null;
};
const LETRA = "800 100px 'Montserrat Subtitulos'";
export async function prepararParejas(r) {
    await Promise.all([document.fonts?.load(LETRA, TEXTO).catch(() => {}), ...(r.parejas ?? []).flatMap((x) => [cargar(x.a), cargar(x.b)])]);
}

// ---------- Los tiempos ----------
export const PREVIA = 0.35; // si no arranca con el video, entra todo junto en estos segundos de antes
const OLA = { de: 0, cada: 0.02, dura: 0.35 }; // el saltito del comienzo, de la primera a la última
const TITULO = { queda: 2, dura: 0.35 }; // cuánto queda grande, como mucho, y lo que tarda en achicarse (o en irse)
const ELIGE = 0.42, SE_ENCIENDE = 0.45, ANTES = 0.35, DESPUES = 0.7;
export const PRIMERA = 0.8; // lo menos entre que está todo puesto y la primera respuesta
export const ENTRE = 0.5; // y entre una respuesta y la siguiente
const REPASO = { cada: 0.07, dura: 0.45 };
export const AL_FINAL = 2.4;
const finito = (x) => Number.isFinite(x) && x < 1e8; // 1e9: todavía sin marcar (en cargar video)
const cuantas = (r) => (r.parejas ?? []).length;
const marcadas = (r, marcas = r.aciertos) => (marcas ?? []).filter((a) => a.k >= 0 && a.k < cuantas(r) && finito(a.momento)).sort((a, b) => a.momento - b.momento);
// Cuándo se enciende cada una y cuándo la contestan: [{ k, de, m, a }], en el orden en que se contestaron. Mientras se juega o se marca,
// al final va la que se está preguntando, con m = Infinity.
export function tiemposParejas(r, marcas = r.aciertos) {
    const e0 = r.entra ?? 0, out = [], A = marcadas(r, marcas);
    const cuando = (a, m) => {
        const antes = out.at(-1)?.m, piso = (antes ?? e0) + 0.05;
        // La primera, sola: enseguida, o un ratito antes de la respuesta si el video arranca mucho antes.
        const solo = antes === undefined ? Math.max(e0 + 0.6, m < Infinity ? m - 2.2 : 0) : antes + DESPUES;
        return Math.max(piso, Math.min(finito(a?.aparece) ? a.aparece : solo, m - (finito(a?.aparece) ? 0.1 : ANTES)));
    };
    for (const a of A) out.push({ k: a.k, de: cuando(a, a.momento), m: a.momento, a });
    if (!finito(r.fin)) {
        const ya = new Set(A.map((a) => a.k)), abierta = (marcas ?? []).find((a) => !finito(a.momento) && !ya.has(a.k));
        const k = abierta?.k ?? ordenDe(cuantas(r), r.orden).find((i) => !ya.has(i)) ?? -1;
        // `espera`: al cargar un video, la primera no se enciende hasta que se marca.
        if (k >= 0 && k < cuantas(r) && !(abierta?.espera && !finito(abierta.aparece))) out.push({ k, de: cuando(abierta, Infinity), m: Infinity, a: null });
    }
    return out;
}
// Cuándo se achica el título: a los dos segundos o, si la primera se enciende antes, justo antes de eso.
const achicaEn = (r, marcas) => {
    const e0 = r.entra ?? 0, de = tiemposParejas(r, marcas)[0]?.de ?? Infinity;
    return Math.max(e0 + 0.2, Math.min(e0 + TITULO.queda, de - 0.25));
};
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
// Cuándo termina con todas contestadas: cuando la última ya se acomodó.
export const finCompleto = (r, marcas = r.aciertos) => Math.round((Math.max(r.entra ?? 0, ...marcadas(r, marcas).map((a) => a.momento)) + 1) * 1000) / 1000;
export const finParejas = (r) => (finito(r.fin) ? r.fin : finCompleto(r));
export const eventosParejas = (r) => marcadas(r).map((a) => ({ tipo: 'pop', t: a.momento }));

// ---------- El reparto ----------
// Cuántas van en cada renglón (PF, 24/12/2026): de a tres, y cuatro renglones como mucho, que si no queda muy largo; con más de doce, hay
// renglones de cuatro, más chicos. Abajo nunca queda una sola; con trece, la que sobra va arriba, más grande: es la final.
const RENGLONES = [
    [], [1], [2], [3], [2, 2], [2, 3], [3, 3], [2, 3, 2], [2, 3, 3], [3, 3, 3], [2, 3, 3, 2], [2, 3, 3, 3], [3, 3, 3, 3],
    [1, 4, 4, 4], [2, 4, 4, 4], [3, 4, 4, 4], [4, 4, 4, 4]
];
export const renglones = (n) => RENGLONES[Math.min(n, RENGLONES.length - 1)];
// En qué orden se preguntan (PF, 24/12/2026: «capaz que en otro momento arranca con las dos potentes; tengo que poder ajustarlo»), que no
// depende de dónde está cada una: 'final' (el renglón de arriba queda para el final), 'arriba' (de arriba a abajo) o una lista de
// lugares, a mano (las que no están en la lista van después). Devuelve los lugares, del primero al último.
export const ORDENES = [['final', 'Las de arriba, al final'], ['arriba', 'Las de arriba, primero'], ['mano', 'Lo elijo yo']];
export function ordenDe(n, orden) {
    const todas = Array.from({ length: n }, (_, k) => k), R = renglones(n);
    if (Array.isArray(orden)) {
        const van = orden.filter((k, i) => k >= 0 && k < n && orden.indexOf(k) === i);
        return [...van, ...todas.filter((k) => !van.includes(k))];
    }
    return orden === 'arriba' || R.length < 2 ? todas : [...todas.slice(R[0]), ...todas.slice(0, R[0])];
}
export const ANCHO = 1080, ALTO = 1920;
export const CENTRO = 1212;
const CELDA = 320, PASO = 205, LADO = 122, TOPE = 150;
// { lugares: [[x, y, tamaño]] (el de cada pareja, de arriba a abajo), arriba (la altura del primer renglón) }.
export function reparto(n) {
    const R = renglones(n), de4 = Math.max(...R, 0) > 3, k = de4 ? 0.8 : 1, celda = de4 ? 256 : CELDA, paso = de4 ? 178 : PASO, arriba = CENTRO - ((R.length - 1) / 2) * paso;
    const L = R.flatMap((m, f) => Array.from({ length: m }, (_, i) => [ANCHO / 2 + (i - (m - 1) / 2) * celda, arriba + f * paso, k]));
    if (R.length > 1 && R[0] === 1) L[0] = [ANCHO / 2, arriba - 22, 1.15];
    return { arriba, lugares: L };
}

// ---------- El dibujo ----------
const cl = (x) => Math.max(0, Math.min(1, x));
const tramo = (t, a, d) => cl((t - a) / d);
const frena = (q) => 1 - (1 - q) ** 3;
const rebote = (q) => 1 + 2.9 * (q - 1) ** 3 + 1.9 * (q - 1) ** 2;
const monte = (q) => Math.sin(Math.PI * q);

function escudo(c, src, x, y, k, gris, alfa) {
    const e = lista(src);
    if (!e) return;
    const f = Math.min((LADO * k) / e.raiz, (TOPE * k) / Math.max(e.w, e.h));
    const poner = (im, a, aire = 0) => {
        if (a <= 0.003) return;
        const w = e.w * f + 2 * aire, h = e.h * f + 2 * aire;
        c.save();
        c.globalAlpha *= a;
        c.drawImage(im, x - w / 2, y - h / 2, w, h);
        c.restore();
    };
    poner(e.sombra, alfa, e.aire * Math.max(e.w, e.h) * f);
    if (gris < 1) poner(e.color, alfa);
    poner(e.gris, alfa * gris);
}
// Los límites de lo que se le cambia a mano al título: el tamaño (1: como viene) y cuánto se corre para arriba.
export const TITULO_A_MANO = { tituloK: { min: 0.5, max: 1.5 }, tituloY: { min: -100, max: 500 } };
const entreTitulo = (k, x, normal) => (Number.isFinite(x) ? Math.max(TITULO_A_MANO[k].min, Math.min(TITULO_A_MANO[k].max, x)) : normal);
// Dónde va: pegado al primer renglón (los elegidos crecen, y no lo tapan). q: 0, grande; 1, chico.
function dondeTitulo(r, arriba, lugares, q) {
    const tam = lugares[0]?.[2] ?? 1, k = entreTitulo('tituloK', r.tituloK, 1), chico = 1 - 0.46 * q;
    return { y: arriba - 100 * tam - 60 * k * chico - entreTitulo('tituloY', r.tituloY, 0), k, chico };
}
// Lo que ocupa en la vista previa (de 0 a 1), para agarrarlo: { y, alto }.
export function tituloEn(r) {
    if (r.titulo === 'no') return null;
    const { lugares, arriba } = reparto(cuantas(r)), { y, k, chico } = dondeTitulo(r, arriba, lugares, r.titulo === 'chico' ? 1 : 0);
    return { y: (y - (CENTRO - 75)) / VISTA_PAREJAS.alto + 0.5, alto: (100 * k * chico) / VISTA_PAREJAS.alto };
}
function titulo(c, t, r, arriba, lugares, marcas) {
    const modo = r.titulo ?? 'chico', q = modo === 'grande' || modo === 'no' ? 0 : frena(tramo(t, modo === 'sale' ? (r.entra ?? 0) + TITULO.queda : achicaEn(r, marcas), TITULO.dura));
    if (modo === 'no' || (modo === 'sale' && q >= 1)) return;
    const texto = String(r.texto || TEXTO).toLocaleUpperCase('es'), { y, k, chico } = dondeTitulo(r, arriba, lugares, modo === 'chico' ? q : 0);
    c.save();
    c.font = LETRA;
    const ancho = Math.max(1, c.measureText(texto).width), tam = Math.min(Math.min(92, (960 / ancho) * 100) * k * chico, (1050 / ancho) * 100);
    if (modo === 'sale') c.globalAlpha *= 1 - q;
    c.translate(ANCHO / 2, y);
    c.transform(1, 0, -0.16, 1, 0, 0);
    c.scale(tam / 100, tam / 100);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.strokeStyle = '#0b0b0b';
    c.lineWidth = 17;
    c.strokeText(texto, 0, 0);
    c.fillStyle = '#FFE600';
    c.fillText(texto, 0, 0);
    c.restore();
}
function escena(c, t, r, marcas) {
    const e0 = r.entra ?? 0, n = cuantas(r), { lugares, arriba } = reparto(n);
    c.save();
    if (t < e0) {
        if (e0 < PREVIA || t < e0 - PREVIA) return c.restore();
        const q = frena(tramo(t, e0 - PREVIA, PREVIA)), s = 0.94 + 0.06 * q;
        c.globalAlpha *= q;
        c.translate(ANCHO / 2, CENTRO + 40 * (1 - q));
        c.scale(s, s);
        c.translate(-ANCHO / 2, -CENTRO);
    }
    titulo(c, t, r, arriba, lugares, marcas);
    const T = new Map(tiemposParejas(r, marcas).map((x) => [x.k, x])), cierra = finito(r.fin) ? r.fin : Infinity;
    let orden = 0;
    const turno = r.parejas.map((_, k) => (T.get(k)?.a ? orden++ : 0));
    r.parejas.forEach((p, k) => {
        const [x, y, tam] = lugares[k], T0 = T.get(k), m = T0?.m ?? Infinity, cat = T0?.a?.cat, e = tramo(t, m, ELIGE);
        const luz = T0 ? frena(tramo(t, T0.de, SE_ENCIENDE)) * (1 - frena(tramo(t, Math.min(m, cierra) + 0.25, 0.35))) : 0;
        const salta = monte(tramo(t, e0 + OLA.de + k * OLA.cada, OLA.dura)), ola = T0?.a && t > cierra ? monte(tramo(t, cierra + turno[k] * REPASO.cada, REPASO.dura)) : 0;
        if (luz > 0) {
            c.save();
            c.globalAlpha *= luz;
            const g = c.createRadialGradient(x, y, 10, x, y, 190 * tam);
            g.addColorStop(0, 'rgba(255,230,0,.62)');
            g.addColorStop(1, 'rgba(255,230,0,0)');
            c.fillStyle = g;
            c.fillRect(x - 190 * tam, y - 190 * tam, 380 * tam, 380 * tam);
            c.restore();
        }
        const base = tam * (1 + 0.12 * luz + 0.08 * salta), sep = (66 + 8 * luz) * tam;
        const uno = (l) => {
            const gana = cat === 2 || cat === l, q = frena(e), signo = l ? 1 : -1;
            if (!(e > 0)) return { gana: false, x: x + signo * sep, k: base, gris: 0, alfa: 1, src: l ? p.b : p.a };
            if (gana) return { gana, x: x + signo * (sep - (cat === 2 ? 0 : 12 * q * tam)), k: base * (1 + (cat === 2 ? 0.1 : 0.26) * rebote(e) + 0.1 * ola), gris: 0, alfa: 1, src: l ? p.b : p.a };
            return { gana, x: x + signo * (sep + 6 * q * tam), k: base * (1 - 0.2 * q), gris: q, alfa: 1 - 0.08 * q, src: l ? p.b : p.a };
        };
        // El elegido, adelante.
        for (const u of [uno(0), uno(1)].sort((a, b) => a.gana - b.gana)) escudo(c, u.src, u.x, y, u.k, u.gris, u.alfa);
    });
    c.restore();
}

// El orden, sobre la vista previa de la edición: el número de cada pareja. `firmes`: cuántos se eligieron a mano (los demás, apagados).
export function dibujarOrden(c, n, orden, firmes = n) {
    const S = c.canvas.width / ANCHO, { lugares } = reparto(n);
    c.save();
    c.setTransform(S, 0, 0, S, 0, c.canvas.height / 2 - (CENTRO - 75) * S);
    ordenDe(n, orden).forEach((k, i) => {
        const [x, y, tam] = lugares[k];
        c.globalAlpha = i < firmes ? 1 : 0.45;
        c.beginPath();
        c.arc(x, y + 52 * tam, 30, 0, 7);
        c.fillStyle = '#FFE600';
        c.fill();
        c.lineWidth = 5;
        c.strokeStyle = '#0b0b0b';
        c.stroke();
        c.fillStyle = '#0b0b0b';
        c.font = "800 34px 'Montserrat Subtitulos'";
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(String(i + 1), x, y + 54 * tam);
    });
    c.restore();
}
// El marco de una pareja, al elegirla o al llevarla de un lugar a otro.
export function marcarPareja(c, n, k, punteado = false) {
    const S = c.canvas.width / ANCHO, [x, y, tam] = reparto(n).lugares[k] ?? [];
    if (!tam) return;
    c.save();
    c.setTransform(S, 0, 0, S, 0, c.canvas.height / 2 - (CENTRO - 75) * S);
    c.beginPath();
    c.roundRect(x - 150 * tam, y - 88 * tam, 300 * tam, 176 * tam, 26);
    c.lineWidth = 6;
    c.strokeStyle = '#19e065';
    if (punteado) c.setLineDash([16, 12]);
    c.stroke();
    c.restore();
}
// Qué pareja está en un punto de la vista previa (x, y de 0 a 1), o -1.
export function parejaEn(n, x, y) {
    const { lugares } = reparto(n), X = x * ANCHO, Y = (y - 0.5) * VISTA_PAREJAS.alto + CENTRO - 75;
    return lugares.findIndex(([lx, ly, tam]) => Math.abs(X - lx) < 145 * tam && Math.abs(Y - ly) < 96 * tam);
}

// ---------- La cancha: 1920 × 1080, para jugar acostado ----------
const CANCHA = 1.02;
export function dibujarParejasCancha(c, t, r, marcas = r.aciertos) {
    const S = c.canvas.width / 1920;
    c.save();
    c.setTransform(S, 0, 0, S, 0, 0);
    const g = c.createRadialGradient(960, 600, 100, 960, 540, 1150);
    g.addColorStop(0, '#1c2a22');
    g.addColorStop(1, '#070a08');
    c.fillStyle = g;
    c.fillRect(0, 0, 1920, 1080);
    c.translate(960, 540 + (r.titulo === 'no' ? 0 : 70));
    c.scale(CANCHA, CANCHA);
    c.translate(-ANCHO / 2, -CENTRO);
    escena(c, t, r, marcas);
    c.restore();
}

// ---------- El video: sin fondo, para encima de la grabación ----------
// La vista previa de Rondas: la franja de los escudos.
export const VISTA_PAREJAS = { ancho: ANCHO, alto: 1080 };
export const SALIDA_PAREJAS = { ancho: ANCHO * 2, alto: ALTO * 2 };
export const ENCUADRE_PAREJAS = { escala: { min: 0.5, max: 1 }, posY: { min: -1600, max: 1600 } };
function encuadreDe(r) {
    const E = ENCUADRE_PAREJAS, k = Math.max(E.escala.min, Math.min(E.escala.max, Number(r.escala) || 1));
    const dy = -Math.max(E.posY.min, Math.min(E.posY.max, Number(r.posY) || 0)) / 2;
    return { k, ox: (ANCHO / 2) * (1 - k), oy: CENTRO * (1 - k) + dy };
}
export function dibujarParejasVideo(c, t, r, marcas = r.aciertos, { fondo = true, recorte = false } = {}) {
    const S0 = c.canvas.width / ANCHO, vista = c.canvas.height < ALTO * S0 - 1;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (fondo && !recorte) {
        c.fillStyle = MAGENTA;
        c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    } else c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    if (vista) {
        c.translate(0, c.canvas.height / 2 - (CENTRO - 75) * S0);
        c.scale(S0, S0);
    } else {
        const Q = encuadreDe(r);
        c.translate(Q.ox * S0, Q.oy * S0);
        c.scale(S0 * Q.k, S0 * Q.k);
    }
    escena(c, t, r, marcas);
    c.restore();
}
