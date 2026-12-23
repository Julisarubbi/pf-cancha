// «11 ideal» (PF, 21/12/2026): un solo equipo y el hincha va diciendo su once, puesto por puesto. La cámara entra al
// arquero y va pasando de puesto en puesto (el arquero, el lateral derecho, los centrales, el lateral izquierdo, los
// volantes y los delanteros, cada línea de derecha a izquierda, y el DT al final, si va): en cada uno, el lugar
// vacío y, cuando lo dice, aparece el jugador con un salto, su foto y su nombre. Al final la cámara se aleja y queda el
// once entero. El lugar del DT no está desde el comienzo (PF, 22/12/2026: «tiene que ser algo que aparezca después»): sale
// cuando ya están los once y la cámara va para ahí. Sin el cartel del puesto (PF, 21/12/2026: «queda mal»). El zoom va adentro de la forma de la cancha, así
// no tapa al hincha, y el cartel de arriba queda quieto. La cancha, las fichas y el cartel son los del pan y queso
// (js/panyqueso-video.js); lo que cambia la forma de jugar es de acá.
//
// Igual que el pan y queso: en la cancha (dibujarIdealCancha, 1920 × 1080, para jugar acostado y cargar video) y en el
// video sin fondo (dibujarIdealVideo, 1080 × 1920, transparente o con fondo magenta en 4K, con escala y altura).
//
// La ronda trae: formacion, conDT, titulo (lo que dice el cartel: «MI 11 IDEAL»), equipos [{ nombre, anio, tipo, img,
// color, letra? }] (uno), duelos [{ a: { nombre, foto } }] (uno por lugar, en el orden de la formación; después el DT, si va,
// y después los suplentes: `suplentes`, cuántos son), aciertos [{ k, momento }] (k: el lugar, en el orden en que los
// dijo), entra (cuándo aparece la cancha), zoom (cuándo se acerca la cámara al primero, si se marcó), zoomLibre (las rondas
// desde el 23/12/2026: la cancha queda entera hasta el zoom) y fin (si terminó antes de decirlos todos).

import { MAGENTA } from './motor-magenta.js';
import { PIEZAS, fichasDe, lugaresDe, formacionDe, LUGAR_DT } from './panyqueso-video.js';

const { E, X, quad, texto, inclinado, insignia, ficha, cancha, colorDe, av, eo, eio } = PIEZAS;

// ---------- El orden ----------
// Los lugares en el orden en que se dicen: el arquero, cada línea de atrás para adelante y de derecha a izquierda (el
// lateral derecho primero), y el DT al final.
export function ordenIdeal(r) {
    const n = formacionDe(r).lugares.length;
    const L = lugaresDe(r);
    const idx = Array.from({ length: n }, (_, i) => i).sort((a, b) => L[a].v - L[b].v || L[b].u - L[a].u);
    return r.conDT ? [...idx, n] : idx;
}
// Los suplentes (PF, 22/12/2026: «los podemos poner a la izquierda… cuando se los nombra, ahí sí aparecen»): van en
// `duelos` después de los once y del DT, y `suplentes` dice cuántos son. Se pueden nombrar en cualquier momento: por eso
// no están en ordenIdeal, que es el orden de los que se esperan.
export const SUPLENTES_MAX = 4;
export function suplentesIdeal(r) {
    const desde = lugaresDe(r).length;
    const n = r.suplentes ? Math.max(0, Math.min(SUPLENTES_MAX, (r.duelos ?? []).length - desde)) : 0;
    return Array.from({ length: n }, (_, j) => desde + j);
}
const esperados = (r) => ordenIdeal(r).filter((k) => k < (r.duelos ?? []).length);
export const todosIdeal = (r) => [...esperados(r), ...suplentesIdeal(r)];
// A quién espera la cámara, con estos ya dichos: al que sigue en el orden. Con los once completos y un suplente sin
// nombrar, a nadie (null): puede venir un suplente o el DT, y se queda en el último.
export function esperaIdeal(r, dichos) {
    const sigue = esperados(r).find((k) => !dichos.has(k));
    if (sigue === undefined) return null;
    const esElDT = r.conDT && sigue === lugaresDe(r).length - 1;
    return esElDT && suplentesIdeal(r).some((k) => !dichos.has(k)) ? null : sigue;
}

// ---------- Los tiempos ----------
// La cancha queda entera hasta que se marca el acercamiento (r.zoom; PF, 23/12/2026: «tiene que arrancar normal… yo digo
// cuándo»); si no se marcó, la cámara sale sola, a tiempo para llegar AIRE antes de que diga al primero. Las rondas de antes
// (sin zoomLibre) siguen como estaban: ENTRA después de aparecer. Al primero llega en ZOOM. En cada puesto la cámara llega y se queda hasta que el
// hincha lo dice (al menos MIN después de llegar); el jugador aparece, se queda QUEDA y la cámara pasa al siguiente en
// PASA. Después del último (o de TERMINAR) se aleja en ALEJA. Si nombra a uno que no se esperaba (un suplente), la cámara
// sale para ahí justo a tiempo, y después sigue con el que esperaba.
export const ENTRA = 0.8, ZOOM = 0.8, MIN = 0.3, QUEDA = 0.45, PASA = 0.6, ALEJA = 1;
const AIRE = 0.5;
const Z = 2.1;
// Lo que hay que esperar en la cancha, desde el toque, para que la cámara vaya hasta uno que no se esperaba.
export const VA_A_BUSCARLO = PASA + MIN;
// Desde cuándo puede salir la cámara para el que sigue, y cuánto tarda en llegar.
const saleDesde = (r, ultimo, primero) => (ultimo === undefined ? { sale: saleElPrimero(r, primero), viaje: ZOOM } : { sale: ultimo + QUEDA, viaje: PASA });
// Cuándo sale la cámara de la cancha entera, si al primero lo dice en `primero` (Infinity: todavía no dijo a nadie). Nunca
// tan tarde que no llegue.
function saleElPrimero(r, primero = Infinity) {
    const piso = (r.entra ?? 0) + ENTRA, justo = primero - MIN - ZOOM;
    if (Number.isFinite(r.zoom)) return Math.max(piso, Math.min(r.zoom, justo));
    return r.zoomLibre ? Math.max(piso, justo - AIRE) : piso;
}
// Lo más temprano que puede aparecer el que sigue, con estas marcas ya puestas.
export function minimoIdeal(r, antes) {
    const ultimo = tiemposIdeal(r, antes).filter((x) => Number.isFinite(x.m)).at(-1)?.m;
    if (ultimo === undefined) return (r.entra ?? 0) + ENTRA + ZOOM + MIN; // el primero: la cámara sale cuando haga falta
    const { sale, viaje } = saleDesde(r, ultimo);
    return sale + viaje + MIN;
}
// Por dónde va la cámara: [{ k, sale, viaje, llega, m }] (m = Infinity si todavía no lo dijo; `paso`: esperaba a ese y
// nombró a otro, así que se fue sin que aparezca). Los que siguen no están.
export function tiemposIdeal(r, marcas = r.aciertos) {
    const todos = new Set(todosIdeal(r));
    const dichos = new Set();
    const out = [];
    let ultimo;
    const enOrden = [...(marcas ?? [])].filter((a) => todos.has(a.k)).sort((x, y) => x.momento - y.momento);
    const primero = enOrden[0]?.momento;
    for (const a of enOrden) {
        if (dichos.has(a.k)) continue;
        const espera = esperaIdeal(r, dichos);
        const { sale, viaje } = saleDesde(r, ultimo, primero);
        const m = Math.max(a.momento, sale + viaje + MIN);
        if (espera === a.k) out.push({ k: a.k, sale, viaje, llega: sale + viaje, m });
        else {
            // Justo a tiempo. Si da para llegar antes al que se esperaba y verlo un momento, pasa por ahí.
            const tarde = m - MIN - PASA;
            const pasa = espera !== null && tarde >= sale + viaje + 0.3;
            if (pasa) out.push({ k: espera, sale, viaje, llega: sale + viaje, m: Infinity, paso: true });
            const v = pasa || tarde >= sale ? PASA : viaje;
            const s = Math.max(sale, m - MIN - v);
            out.push({ k: a.k, sale: s, viaje: v, llega: s + v, m });
        }
        dichos.add(a.k);
        ultimo = m;
    }
    const espera = esperaIdeal(r, dichos);
    if (espera !== null) {
        const { sale, viaje } = saleDesde(r, ultimo);
        out.push({ k: espera, sale, viaje, llega: sale + viaje, m: Infinity });
    }
    return out;
}
// Cuándo empieza a alejarse la cámara: después del último dicho, o en `fin` si terminó antes.
export function alejaIdeal(r, marcas = r.aciertos) {
    const dichos = tiemposIdeal(r, marcas).filter((x) => Number.isFinite(x.m));
    const total = todosIdeal(r).length;
    if (dichos.length === total && total) return dichos.at(-1).m + QUEDA + 0.3;
    return Number.isFinite(r.fin) ? Math.max(r.fin, (r.entra ?? 0) + ENTRA) : Infinity;
}

// ---------- Los suplentes, abajo a la izquierda ----------
// A la misma altura que el DT, entre la raya del costado y el arquero. Uno solo va justo enfrente del DT y de su tamaño;
// con más, se reparten el lugar (y si no entran, se achican). Devuelve lo mismo que fichasDe, con `tope`: lo que puede
// medir su nombre sin pisar al de al lado.
export function fichasSuplentes(r) {
    const n = suplentesIdeal(r).length;
    if (!n) return [];
    const dt = fichasDe({ ...r, conDT: true }).at(-1);
    const arq = fichasDe(r)[0];
    const piso = dt.y + dt.r * 0.35; // la línea de donde cuelgan
    const izq = X(-0.97, LUGAR_DT.v);
    let der = arq.x - arq.r * 1.25 - 8;
    // En una formación propia con dos atrás puede quedar un defensor casi a la altura del arquero: van a su izquierda.
    const cerca = fichasDe(r).slice(1).filter((q) => q.x < E.cx && q.py + q.tam * 0.7 + 4 > piso - dt.r * 1.45);
    if (cerca.length) der = Math.min(der, ...cerca.map((q) => q.x - q.r * 1.45 - 8));
    const celda = (der - izq) / n;
    const enfrente = 2 * E.cx - dt.x; // justo enfrente del DT
    const donde = (j) => (n === 1 && enfrente + dt.r * 1.25 < der ? enfrente : izq + celda * (j + 0.5));
    const rr = Math.min(dt.r, (celda - 6) / 2.42);
    return Array.from({ length: n }, (_, j) => {
        const y = piso - rr * 0.35, tam = Math.round(rr * 0.38);
        return { x: donde(j), y, r: rr, tam, py: y + rr * 0.86, tope: Math.min(rr * 2.5, celda - tam - 6) };
    });
}

// ---------- La cámara ----------
// Centrada en el lugar que va, agrandada Z veces (a un suplente, que es más chico, un poco más), y sin salirse de la
// cancha (así la cancha llena siempre su lugar).
const C0 = { x: 540, y: 1100, z: 1 };
const mezclar = (a, b, q) => (q >= 1 ? b : { x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q, z: a.z + (b.z - a.z) * q });
function camara(t, K, T, aleja, chico) {
    const foco = (i) => {
        const p = K[T[i].k];
        return { x: p.x, y: p.y + p.r * 0.25, z: Z * (chico && p.r < chico ? Math.min(1.6, chico / p.r) : 1) };
    };
    let cam;
    if (!T.length || t < T[0].sale || aleja <= T[0].sale) cam = C0; // sin nadie dicho, puede terminar antes de acercarse
    else if (t >= aleja) cam = mezclar(foco(T.length - 1), C0, eio(av(t, aleja, ALEJA)));
    else {
        let i = T.length - 1;
        while (i > 0 && t < T[i].sale) i--;
        cam = mezclar(i ? foco(i - 1) : C0, foco(i), eio(av(t, T[i].sale, T[i].viaje)));
    }
    const lim = (v, a, b) => Math.max(a, Math.min(b, v));
    const libre = 520 - 520 / cam.z;
    return { z: cam.z, x: lim(cam.x, 540 - libre, 540 + libre), y: lim(cam.y, E.yt + (C0.y - E.yt) / cam.z, E.yb - (E.yb - C0.y) / cam.z) };
}

// ---------- El cartel: la insignia, «MI 11 IDEAL» y el equipo, con la raya de su color ----------
const CARTEL = { alto: 84, aire: 22 };
function encabezado(c, r) {
    const eq = r.equipos?.[0] ?? {};
    const col = colorDe(eq);
    const ancho = E.Wb / (1 + E.d) - 10, alto = CARTEL.alto, y = E.yt - CARTEL.aire - alto / 2, x0 = E.cx - ancho / 2;
    const d = (Math.tan(Math.PI / 18) * alto) / 2;
    c.save();
    c.save();
    c.shadowColor = 'rgba(0,0,0,.5)';
    c.shadowBlur = 24;
    c.shadowOffsetY = 8;
    inclinado(c, E.cx, y, ancho, alto, '#0B0B0B');
    c.restore();
    c.save();
    c.beginPath();
    c.moveTo(x0 + d, y - alto / 2);
    c.lineTo(x0 + ancho + d, y - alto / 2);
    c.lineTo(x0 + ancho - d, y + alto / 2);
    c.lineTo(x0 - d, y + alto / 2);
    c.closePath();
    c.clip();
    c.fillStyle = col;
    c.fillRect(x0 - 20, y + alto / 2 - 7, ancho + 40, 7);
    c.restore();
    const titulo = String(r.titulo ?? '').trim().toUpperCase() || 'MI 11 IDEAL';
    const nombre = String(eq.nombre ?? '').trim().toUpperCase();
    const anio = String(eq.anio ?? '').trim();
    const segundo = [nombre, anio].filter(Boolean).join(' ');
    const yc = y - 3.5, lado = 22, aire = 14;
    let tp = 40;
    const medir = () => {
        c.font = `${tp}px Anton`;
        const w1 = c.measureText(titulo).width;
        c.font = `${Math.round(tp * 0.7)}px Anton`;
        const w2 = segundo ? c.measureText(segundo).width : 0;
        return { w1, w2, total: lado * 2 + aire + w1 + (segundo ? 14 + w2 : 0) };
    };
    let m = medir();
    while (m.total > ancho - 60 && tp > 18) {
        tp -= 1;
        m = medir();
    }
    let ix = E.cx - m.total / 2;
    insignia(c, eq, ix + lado, yc, lado);
    ix += lado * 2 + aire;
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.font = `${tp}px Anton`;
    const sube = c.measureText('H').actualBoundingBoxAscent / 2;
    c.fillStyle = '#FFFFFF';
    c.fillText(titulo, ix, yc + sube);
    if (segundo) {
        c.font = `${Math.round(tp * 0.7)}px Anton`;
        c.fillStyle = col;
        c.fillText(segundo, ix + m.w1 + 14, yc + sube);
    }
    c.restore();
}

// ---------- La escena ----------
const atras = (q) => 1 + 2.2 * Math.pow(q - 1, 3) + 1.2 * Math.pow(q - 1, 2);
function escena(c, t, r, marcas) {
    const entra = r.entra ?? 0;
    if (t < entra) return;
    const once = fichasDe(r);
    const banco = fichasSuplentes(r);
    const K = [...once, ...banco];
    const T = tiemposIdeal(r, marcas);
    const aleja = alejaIdeal(r, marcas);
    const cam = camara(t, K, T, aleja, banco.length ? fichasDe({ ...r, conDT: true }).at(-1).r : 0);
    const eq = r.equipos?.[0] ?? null;
    const esDT = (k) => Boolean(r.conDT) && k === once.length - 1;
    const esSup = (k) => k >= once.length;
    const dicho = new Map(T.filter((x) => Number.isFinite(x.m)).map((x) => [x.k, x.m]));
    // El pasto con su sombra, quieto; adentro de su forma, la cancha con la cámara.
    c.save();
    c.shadowColor = 'rgba(0,0,0,.55)';
    c.shadowBlur = 40;
    c.shadowOffsetY = 18;
    quad(c, -1, 0, 1, 1);
    c.fillStyle = '#1F6B3A';
    c.fill();
    c.restore();
    const conCamara = () => {
        c.translate(C0.x, C0.y);
        c.scale(cam.z, cam.z);
        c.translate(-cam.x, -cam.y);
    };
    c.save();
    quad(c, -1, 0, 1, 1);
    c.clip();
    conCamara();
    cancha(c);
    c.restore();
    // El borde blanco, siempre abajo de las fichas.
    const borde = (alfa) => {
        if (alfa <= 0) return;
        c.save();
        c.globalAlpha = alfa;
        c.strokeStyle = '#FFFFFF';
        c.lineWidth = 8;
        quad(c, -1, 0, 1, 1);
        c.stroke();
        c.restore();
    };
    borde(1);
    // Las fichas, adentro de la cancha mientras la cámara está cerca; con la cancha entera (la cámara lejos), se pueden
    // salir un poco por abajo y por los costados, así no se cortan los nombres de los de atrás ni el DT.
    const cerca = Math.max(0, Math.min(1, (cam.z - 1) / (Z - 1)));
    const suelto = 1 - cerca;
    // El lugar del DT, todavía vacío: aparece cuando la cámara sale para ahí y, si terminó sin nombrarlo, se va.
    const saleDT = (k) => T.find((x) => x.k === k)?.sale ?? Infinity;
    c.save();
    quad(c, -1 - 0.12 * suelto, -0.2 * suelto, 1 + 0.12 * suelto, 1);
    c.clip();
    conCamara();
    for (let k = 0; k < Math.min(K.length, (r.duelos ?? []).length); k++) {
        const p = K[k];
        const m = dicho.get(k);
        if (m === undefined || t < m) {
            if (esSup(k)) continue; // un suplente no se ve hasta que lo nombra
            ficha(c, p.x, p.y, p.r * 0.8, null, null, { dt: esDT(k), alfa: esDT(k) ? av(t, saleDT(k), 0.3) * (1 - av(t, aleja, 0.3)) : 1 });
            continue;
        }
        // Lo dijo: aparece con un salto, brilla y sale su nombre.
        const q = av(t, m, 0.45);
        const s = 0.55 + 0.45 * atras(q);
        ficha(c, p.x, p.y, p.r * s, r.duelos[k]?.a, eq, { tam: p.tam, py: p.y + p.r * s * 0.86, brillo: 1 - av(t, m, 0.9), nombreAlfa: av(t, m + 0.15, 0.3), dt: esDT(k), sup: esSup(k), tope: p.tope });
    }
    c.restore();
    encabezado(c, r);
}

// ---------- La cancha: 1920 × 1080, para jugar acostado ----------
const CANCHA = { s: 1.28, cx: 960, cy: 540, ex: 540, ey: 1062 };
export function dibujarIdealCancha(c, t, r, marcas = r.aciertos) {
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
export const VISTA_IDEAL = { ancho: ANCHO, alto: 960 };
export const SALIDA_IDEAL = { ancho: ANCHO * 2, alto: ALTO * 2 };
export const ENCUADRE_IDEAL = { escala: { min: 0.6, max: 1.2 }, posY: { min: -1600, max: 1600 } };
const VIDEO = { s: 1, pie: 1800 };
function encuadreDe(r) {
    const k = Math.max(ENCUADRE_IDEAL.escala.min, Math.min(ENCUADRE_IDEAL.escala.max, Number(r.escala) || 1));
    const dy = -Math.max(ENCUADRE_IDEAL.posY.min, Math.min(ENCUADRE_IDEAL.posY.max, Number(r.posY) || 0)) / 2;
    return { k, ox: (ANCHO / 2) * (1 - k), oy: (ALTO / 2) * (1 - k) + dy };
}
export function dibujarIdealVideo(c, t, r, marcas = r.aciertos, { fondo = true, recorte = false } = {}) {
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
