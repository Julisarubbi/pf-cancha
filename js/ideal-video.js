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
// color }] (uno), duelos [{ a: { nombre, foto } }] (uno por lugar, en el orden de la formación, y el DT al final),
// aciertos [{ k, momento }] (k: el lugar), entra (cuándo aparece la cancha) y fin (si terminó antes de decirlos todos).

import { MAGENTA } from './motor-magenta.js';
import { PIEZAS, fichasDe, lugaresDe, formacionDe } from './panyqueso-video.js';

const { E, quad, texto, inclinado, insignia, ficha, cancha, colorDe, av, eo, eio } = PIEZAS;

// ---------- El orden ----------
// Los lugares en el orden en que se dicen: el arquero, cada línea de atrás para adelante y de derecha a izquierda (el
// lateral derecho primero), y el DT al final.
export function ordenIdeal(r) {
    const n = formacionDe(r).lugares.length;
    const L = lugaresDe(r);
    const idx = Array.from({ length: n }, (_, i) => i).sort((a, b) => L[a].v - L[b].v || L[b].u - L[a].u);
    return r.conDT ? [...idx, n] : idx;
}

// ---------- Los tiempos ----------
// La cancha entera ENTRA; la cámara entra al primero en ZOOM. En cada puesto la cámara llega y se queda hasta que el
// hincha lo dice (al menos MIN después de llegar); el jugador aparece, se queda QUEDA y la cámara pasa al siguiente en
// PASA. Después del último (o de TERMINAR) se aleja en ALEJA.
export const ENTRA = 0.8, ZOOM = 0.8, MIN = 0.3, QUEDA = 0.45, PASA = 0.6, ALEJA = 1;
const Z = 2.1;
// [{ k, llega, m }] por puesto, en orden (m = Infinity si todavía no lo dijo; los que siguen no están).
export function tiemposIdeal(r, marcas = r.aciertos) {
    const orden = ordenIdeal(r).filter((k) => k < (r.duelos ?? []).length);
    const out = [];
    let llega = (r.entra ?? 0) + ENTRA + ZOOM;
    for (const k of orden) {
        const a = (marcas ?? []).find((x) => x.k === k);
        if (!a) {
            out.push({ k, llega, m: Infinity });
            break;
        }
        const m = Math.max(a.momento, llega + MIN);
        out.push({ k, llega, m });
        llega = m + QUEDA + PASA;
    }
    return out;
}
// Cuándo empieza a alejarse la cámara: después del último dicho, o en `fin` si terminó antes.
export function alejaIdeal(r, marcas = r.aciertos) {
    const T = tiemposIdeal(r, marcas);
    const total = ordenIdeal(r).filter((k) => k < (r.duelos ?? []).length).length;
    const dichos = T.filter((x) => Number.isFinite(x.m));
    if (dichos.length === total && total) return dichos.at(-1).m + QUEDA + 0.3;
    return Number.isFinite(r.fin) ? Math.max(r.fin, (r.entra ?? 0) + ENTRA) : Infinity;
}

// ---------- La cámara ----------
// Centrada en el lugar que va, agrandada Z veces, y sin salirse de la cancha (así la cancha llena siempre su lugar).
const C0 = { x: 540, y: 1100, z: 1 };
const mezclar = (a, b, q) => ({ x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q, z: a.z + (b.z - a.z) * q });
function camara(r, t, K, T, aleja) {
    const foco = (i) => {
        const p = K[T[i].k];
        return { x: p.x, y: p.y + p.r * 0.25, z: Z };
    };
    const entra = r.entra ?? 0;
    let cam;
    if (!T.length || t < entra + ENTRA) cam = C0;
    else if (t >= aleja) cam = mezclar(foco(T.length - 1 - (Number.isFinite(T.at(-1).m) ? 0 : 0)), C0, eio(av(t, aleja, ALEJA)));
    else if (t < entra + ENTRA + ZOOM) cam = mezclar(C0, foco(0), eio(av(t, entra + ENTRA, ZOOM)));
    else {
        cam = foco(T.length - 1);
        for (let i = 0; i < T.length - 1; i++) {
            const sigue = T[i].m + QUEDA;
            if (t < sigue) {
                cam = foco(i);
                break;
            }
            if (t < sigue + PASA) {
                cam = mezclar(foco(i), foco(i + 1), eio(av(t, sigue, PASA)));
                break;
            }
        }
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
    const K = fichasDe(r);
    const T = tiemposIdeal(r, marcas);
    const aleja = alejaIdeal(r, marcas);
    const cam = camara(r, t, K, T, aleja);
    const eq = r.equipos?.[0] ?? null;
    const esDT = (k) => Boolean(r.conDT) && k === K.length - 1;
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
    const saleDT = (k) => (T.find((x) => x.k === k)?.llega ?? Infinity) - PASA;
    c.save();
    quad(c, -1 - 0.12 * suelto, -0.2 * suelto, 1 + 0.12 * suelto, 1);
    c.clip();
    conCamara();
    for (let k = 0; k < Math.min(K.length, (r.duelos ?? []).length); k++) {
        const p = K[k];
        const m = dicho.get(k);
        if (m === undefined || t < m) {
            ficha(c, p.x, p.y, p.r * 0.8, null, null, { dt: esDT(k), alfa: esDT(k) ? av(t, saleDT(k), 0.3) * (1 - av(t, aleja, 0.3)) : 1 });
            continue;
        }
        // Lo dijo: aparece con un salto, brilla y sale su nombre.
        const q = av(t, m, 0.45);
        const s = 0.55 + 0.45 * atras(q);
        ficha(c, p.x, p.y, p.r * s, r.duelos[k]?.a, eq, { tam: p.tam, py: p.y + p.r * s * 0.86, brillo: 1 - av(t, m, 0.9), nombreAlfa: av(t, m + 0.15, 0.3), dt: esDT(k) });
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
