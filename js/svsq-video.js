// El cuadro de «¿Se va o se queda?» dibujado para el video limpio (1080 × 875), a partir de una ronda guardada.
// El mismo cuadro que se graba en el juego (390 × 316 en pantalla, ver .cuadro en css/app.css), escalado: el fondo del
// club oscurecido con sus bordes, la fila SE QUEDA arriba y SE VA abajo con las caras, y en el medio el jugador de
// turno con su aro y su apellido. Para la edición (PF, 21/12/2026), sin los botones de la cancha: antes, la
// presentación (las caras, grandes y sin nombre, pasan de derecha a izquierda como en «Mejor o peor»); en cada
// elección el aro se pinta de verde o de rojo, salta el sello ✓ / ✗ y la cara vuela a su fila, que se prende; al
// llegar, el color se va despacio («más amigable»). El que sigue entra desde la derecha.
//
// La ronda trae: slug, jugadores: [{ id, nombre, apellido, foto }] y las elecciones, en el orden en que se hicieron:
// aciertos: [{ id, zona: 'q' | 'v', momento, aparece? }] (aparece: cuándo entra ese jugador, si se eligió en Rondas). Y,
// si se eligió en Rondas: desde (cuándo arranca la presentación) y presentacion (los ids de los que pasan, en orden).

import { estiloDe } from './estilos.js';
import { cargarImagen } from './limpio.js';
import { ritmoDe, ritmoQueEntra } from './cuadros.js';
import { marcarFija } from './grafica-quieta.js';

const W = 390, H = 316;
const E = 1080 / W; // 2,769 (875 / 316 también)
const ANCHO = 346, ALTO = 108, GAP = 6, TOPE = 104;
const VERDE = '#19e065', ROJO = '#ff4757', BORDE = '#2a3d30', FONDO = '#0a0f0c';

export function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    return (x) => {
        if (x <= 0) return 0;
        if (x >= 1) return 1;
        let t = x;
        for (let i = 0; i < 8; i++) {
            const d = (3 * ax * t + 2 * bx) * t + cx;
            if (Math.abs(d) < 1e-6) break;
            t -= ((((ax * t + bx) * t + cx) * t) - x) / d;
        }
        return ((ay * t + by) * t + cy) * t;
    };
}

// El reparto de las caras de una fila (el mismo de app.js).
function medida(n) {
    if (!n) return { cols: 1, f: 0 };
    let mejor = { cols: 1, f: 0 };
    for (let c = 1; c <= n; c++) {
        const r = Math.ceil(n / c);
        const f = Math.floor(Math.min((ANCHO - (c - 1) * GAP) / c, (ALTO - (r - 1) * GAP) / r, TOPE));
        const resto = n % c;
        if (f > mejor.f || (f === mejor.f && (resto === 0 || resto >= 2))) mejor = { cols: c, f };
    }
    return mejor;
}

// ---------- Los fondos del club (los degradés de estilos.js) ----------
function partir(s) {
    const out = [];
    let nivel = 0, actual = '';
    for (const ch of s) {
        if (ch === '(') nivel++;
        if (ch === ')') nivel--;
        if (ch === ',' && nivel === 0) {
            out.push(actual.trim());
            actual = '';
        } else actual += ch;
    }
    if (actual.trim()) out.push(actual.trim());
    return out;
}
// Pinta un fondo de CSS (color, linear-gradient o repeating-linear-gradient) en el rectángulo, como si el
// rectángulo midiera w × h (para recortar una parte, se clipea afuera).
export function pintarFondo(c, css, x, y, w, h) {
    const m = /^(repeating-)?linear-gradient\((.*)\)$/.exec(css.trim());
    if (!m) {
        c.fillStyle = css;
        c.fillRect(x, y, w, h);
        return;
    }
    const args = partir(m[2]);
    let dir = '180deg';
    if (/^(to |\d)/.test(args[0])) dir = args.shift();
    const paradas = args.map((a) => {
        const partes = a.split(/\s+/);
        return { color: partes[0], pos: partes.slice(1) };
    });
    if (m[1]) {
        const periodo = parseFloat(paradas[paradas.length - 1].pos.at(-1));
        const vertical = dir !== '90deg';
        for (let p = 0; p < (vertical ? h : w); p += periodo) {
            for (const parada of paradas) {
                const a = parseFloat(parada.pos[0]), b = parseFloat(parada.pos[1] ?? parada.pos[0]);
                c.fillStyle = parada.color;
                if (vertical) c.fillRect(x, y + p + a, w, b - a);
                else c.fillRect(x + p + a, y, b - a, h);
            }
        }
        return;
    }
    let x0, y0, x1, y1;
    if (dir === 'to bottom right') {
        const d = Math.hypot(w, h), L = (2 * w * h) / d, ux = h / d, uy = w / d;
        x0 = x + w / 2 - (ux * L) / 2; y0 = y + h / 2 - (uy * L) / 2; x1 = x + w / 2 + (ux * L) / 2; y1 = y + h / 2 + (uy * L) / 2;
    } else if (dir === '90deg') {
        x0 = x; y0 = y; x1 = x + w; y1 = y;
    } else {
        x0 = x; y0 = y; x1 = x; y1 = y + h;
    }
    const largo = Math.hypot(x1 - x0, y1 - y0);
    const g = c.createLinearGradient(x0, y0, x1, y1);
    paradas.forEach((p, i) => {
        if (!p.pos.length) g.addColorStop(i / Math.max(1, paradas.length - 1), p.color);
        for (const pos of p.pos) g.addColorStop(Math.min(1, Math.max(0, pos.endsWith('%') ? parseFloat(pos) / 100 : parseFloat(pos) / largo)), p.color);
    });
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
}

// ---------- Cargar todo una vez ----------
const fotos = new Map(); // src → imagen
let actual = null; // { slug, base, k }

export async function prepararSvsq(r) {
    try {
        await Promise.all([document.fonts?.load('28px Anton'), document.fonts?.load('800 13px "Plus Jakarta Sans"')]);
    } catch {
        /* sigue con las del sistema */
    }
    await Promise.all(r.jugadores.map(async (j) => {
        if (j.foto && !fotos.has(j.foto)) fotos.set(j.foto, await cargarImagen(j.foto).catch(() => null));
    }));
    if (actual?.slug === r.slug) return;
    const k = r.estilo ?? estiloDe(r.slug, { nombre: r.slug, colores: { principal: '#444', secundario: '#fff', letra: '#fff' } });
    // Lo que no cambia: el fondo oscurecido, los dos bordes y las dos filas vacías.
    const base = document.createElement('canvas');
    base.width = 1080;
    base.height = 875;
    const c = base.getContext('2d');
    c.setTransform(E, 0, 0, E, 0, 0);
    c.fillStyle = FONDO;
    c.fillRect(0, 0, W, H);
    pintarFondo(c, k.fondo, 0, 0, W, H);
    c.fillStyle = 'rgba(10,15,12,0.72)';
    c.fillRect(0, 0, W, H);
    for (const y of [0, H - 6]) {
        c.save();
        c.beginPath();
        c.rect(0, y, W, 6);
        c.clip();
        pintarFondo(c, k.fondo, 0, 0, W, H);
        c.restore();
    }
    for (const y of [8, 162]) {
        c.fillStyle = 'rgba(13,20,16,0.78)';
        c.beginPath();
        c.roundRect(10, y, 370, 146, 14);
        c.fill();
        c.strokeStyle = BORDE;
        c.lineWidth = 1;
        c.beginPath();
        c.roundRect(10.5, y + 0.5, 369, 145, 13.5);
        c.stroke();
    }
    actual = { slug: r.slug, base: marcarFija(base), k }; // no cambia más (js/grafica-quieta.js)
}

// ---------- Piezas ----------
function conEspacio(c, e) {
    if ('letterSpacing' in c) c.letterSpacing = `${e}px`;
}

function cara(c, im, x, y, f, { borde = BORDE, brillo = null } = {}) {
    if (brillo) {
        c.save();
        c.shadowColor = brillo;
        c.shadowBlur = 16 * E * SOMBRA;
        c.fillStyle = brillo;
        c.beginPath();
        c.arc(x + f / 2, y + f / 2, f / 2 + 3, 0, Math.PI * 2);
        c.fill();
        c.restore();
    }
    c.save();
    c.beginPath();
    c.arc(x + f / 2, y + f / 2, f / 2, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = '#fff';
    c.fillRect(x, y, f, f);
    if (im) {
        const s = Math.max(f / im.naturalWidth, f / im.naturalHeight);
        c.drawImage(im, x + (f - im.naturalWidth * s) / 2, y + (f - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s);
    }
    c.restore();
    c.strokeStyle = borde;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x + f / 2, y + f / 2, f / 2 - 1, 0, Math.PI * 2);
    c.stroke();
}

// ---------- Los tiempos ----------
// La presentación, con los de «Mejor o peor» (js/motor-magenta.js, en cuadros de 60 por segundo): cada cara entra en
// MOVER, queda QUIETO en el centro y sale en MOVER mientras entra la otra. Después entra el primer jugador, como una
// más, y espera al menos ESPERA antes de su elección (si hay tiempo). En cada elección: el sello en SELLO, el vuelo a la
// fila en VUELA y el color se va en DESVANECE. El que sigue entra ANTES_ENTRA después de la elección anterior y tarda
// ENTRA en llegar; si el hincha contestó rápido, todo eso se achica (y lo mínimo es MINIMO entre una y otra).
const CPS = 60, MOVER = 20, QUIETO = 10;
const seg = (cuadros) => cuadros / CPS;
const entraPrimero = (n) => (MOVER + QUIETO) * n - (MOVER + 5);
const llegaCon = (n) => seg(Math.max(0, entraPrimero(n)) + MOVER);
export const ESPERA = 0.6, SELLO = 0.22, VUELA = 0.4, DESVANECE = 0.8, ANTES_ENTRA = 0.45, ENTRA = 0.45, MINIMO = 0.5;
const MAX_PRESENTACION = 6;
// Los que pueden pasar en la presentación: todos menos el primero, que entra último y se queda.
export function puedenPasarSvsq(r) {
    const primero = r.aciertos[0]?.id;
    const orden = [...r.aciertos.map((a) => a.id), ...(r.jugadores ?? []).map((j) => j.id)];
    return orden.filter((id, i) => id !== primero && orden.indexOf(id) === i && (r.jugadores ?? []).some((j) => j.id === id));
}
// Los que pasan: los elegidos en Rondas (r.presentacion) o, si no se eligió, los que se eligen después del primero,
// del último para atrás, 6 como mucho.
function candidatos(r) {
    const pueden = puedenPasarSvsq(r);
    if (Array.isArray(r.presentacion)) return r.presentacion.filter((id, i, l) => pueden.includes(id) && l.indexOf(id) === i);
    return r.aciertos.slice(1).map((a) => a.id).reverse().filter((id, i, l) => l.indexOf(id) === i).slice(0, MAX_PRESENTACION);
}
export const listaPresentacionSvsq = (r) => candidatos(r);
// Cuándo arranca la presentación y cuántos pasan: los que entren antes de que el primero tenga que estar en el centro.
function presentacion(r) {
    const total = candidatos(r).length;
    // Mientras se marca un video cargado, el que falta va con momento 1e9 (ver svsqVideo, en js/app.js): sin hora.
    const m0 = r.aciertos[0]?.momento < 1e8 ? r.aciertos[0].momento : Infinity;
    const entran = (desde, hasta) => {
        let n = total;
        while (n > 0 && desde + llegaCon(n) > hasta) n--;
        return n;
    };
    // Con el video a 30 cuadros (js/cuadros.js) va al doble de lento, salvo que no entre.
    const ritmo = ritmoDe(r);
    if (Number.isFinite(r.desde)) {
        const n = entran(r.desde, m0 - ESPERA);
        return { desde: r.desde, n, pres: ritmoQueEntra(ritmo, llegaCon(n), m0 - 0.3 - r.desde) };
    }
    const n = Number.isFinite(m0) ? entran(0, m0 - ESPERA) : total, pres = ritmoQueEntra(ritmo, llegaCon(n), m0 - ESPERA);
    return { desde: Number.isFinite(m0) ? Math.max(0, m0 - ESPERA - llegaCon(n) * pres) : 0, n, pres };
}
// Por elección: cuándo entra su jugador, cuándo llega al centro, el momento de verdad (m: nunca antes de que llegue) y
// cuándo aterriza su cara en la fila.
export function tiemposSvsq(r, marcas = r.aciertos) {
    const { desde, n, pres } = presentacion(r), ENTRA_EN = ENTRA * ritmoDe(r);
    const out = [];
    marcas.forEach((a, i) => {
        let entra, llega;
        if (i === 0) {
            entra = desde + seg(Math.max(0, entraPrimero(n))) * pres;
            llega = entra + seg(MOVER) * pres;
        } else if (Number.isFinite(a.aparece)) {
            // Elegido en Rondas (PF, 21/12/2026: «poder elegir cuándo entraría cada jugador»): si entra más tarde, mientras
            // tanto se ve la tabla entera.
            const m = out[i - 1].m;
            entra = Math.max(m + 0.15, a.aparece);
            const dura = Math.max(0.3, Math.min(ENTRA_EN, a.momento - entra - 0.05));
            llega = entra + dura;
        } else {
            const m = out[i - 1].m;
            const dura = Math.max(0.3, Math.min(ENTRA_EN, a.momento - m - 0.25));
            entra = Math.max(m + 0.15, Math.min(m + ANTES_ENTRA, a.momento - 0.05 - dura));
            llega = entra + dura;
        }
        const m = Math.max(a.momento, llega + 0.05);
        out.push({ entra, llega, m, aterriza: m + SELLO + VUELA });
    });
    return out;
}
export const presentacionSvsq = (r) => ({ ...presentacion(r), ids: candidatos(r).slice(0, presentacion(r).n) });

// ---------- Piezas ----------
const suave = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const tramo = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const CX = 195, CY = 140, R0 = 78, FOTO0 = 69; // el aro y la foto del jugador grande
// Por dónde entran y salen las caras: apenas afuera del cuadro o, en el video sin fondo, de la pantalla (ver bordesDe).
let FUERA_D = W + R0 + 12;
// Las sombras no se achican ni se agrandan con el lienzo: se multiplican por su escala (1 en el cuadro de 1080).
let SOMBRA = 1;
// La presentación (PF: «centrada y más grande, que ocupe mucho más espacio»): en el medio del cuadro, 1,7 veces el aro.
const S_PRES = 1.7, CY_PRES = H / 2;
let FUERA_DP = W + R0 * S_PRES + 14, FUERA_IP = -R0 * S_PRES - 14;
function xPresentacion(k, fr) {
    const ciclo = MOVER + QUIETO, sale = ciclo * k + 5;
    if (k === 0) return fr > sale + MOVER ? null : CX + (FUERA_IP - CX) * suave(tramo(fr, sale, sale + MOVER));
    const entra = ciclo * k - (MOVER + 5), centro = ciclo * k - 5;
    if (fr < entra || fr > sale + MOVER) return null;
    return fr < centro ? FUERA_DP + (CX - FUERA_DP) * suave(tramo(fr, entra, centro)) : CX + (FUERA_IP - CX) * suave(tramo(fr, sale, sale + MOVER));
}
// Dónde va la cara i de n en su fila (el reparto de medida()).
function lugarEnFila(zona, i, n) {
    const y0 = zona === 'q' ? 8 : 162;
    const m = medida(n);
    const filas = Math.ceil(n / m.cols);
    const altoGrupo = filas * m.f + (filas - 1) * GAP;
    const arriba = zona === 'q' ? y0 + 1 + 24 : y0 + 1;
    const yG = arriba + (146 - 2 - 24 - altoGrupo) / 2;
    const f = Math.floor(i / m.cols), enFila = Math.min(m.cols, n - f * m.cols), col = i % m.cols;
    const x = W / 2 - (enFila * m.f + (enFila - 1) * GAP) / 2 + col * (m.f + GAP);
    return { x, y: yG + f * (m.f + GAP), f: m.f };
}
// El jugador grande: el aro del club (o verde / rojo al elegir), la foto, la placa con el apellido y el sello.
function jugador(c, k, j, cx, cy, s, { decide = null, q = 0, placa = 1, sello = 0 } = {}) {
    const R = R0 * s;
    const col = decide === 'q' ? VERDE : ROJO;
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.6)';
    c.shadowOffsetY = 10 * s * SOMBRA;
    c.shadowBlur = 30 * s * SOMBRA;
    c.beginPath();
    c.arc(cx, cy, R, 0, Math.PI * 2);
    c.fillStyle = '#000';
    c.fill();
    c.restore();
    if (decide && q > 0) {
        c.save();
        c.shadowColor = col;
        c.shadowBlur = 40 * s * q * SOMBRA;
        c.beginPath();
        c.arc(cx, cy, R, 0, Math.PI * 2);
        c.fillStyle = col;
        c.fill();
        c.restore();
    }
    c.save();
    c.beginPath();
    c.arc(cx, cy, R, 0, Math.PI * 2);
    c.clip();
    c.globalAlpha *= decide ? 1 - q : 1;
    pintarFondo(c, k.aro, cx - R, cy - R, 2 * R, 2 * R);
    c.restore();
    const im = fotos.get(j.foto);
    c.save();
    c.beginPath();
    c.arc(cx, cy, 69 * s, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = '#fff';
    c.fillRect(cx - 69 * s, cy - 69 * s, 138 * s, 138 * s);
    if (im) {
        const sc = Math.max((132 * s) / im.naturalWidth, (132 * s) / im.naturalHeight);
        c.drawImage(im, cx - (im.naturalWidth * sc) / 2, cy - (im.naturalHeight * sc) / 2, im.naturalWidth * sc, im.naturalHeight * sc);
    }
    c.restore();
    c.strokeStyle = decide ? '#FFFFFF' : k.aroInt;
    c.lineWidth = 3 * s;
    c.beginPath();
    c.arc(cx, cy, 67.5 * s, 0, Math.PI * 2);
    c.stroke();
    if (placa > 0) {
        c.save();
        c.globalAlpha *= placa;
        const h = 28 * 1.15 + 2;
        c.translate(cx, cy + (228 - 140) * s + (h / 2) * s);
        c.scale(s, s);
        c.font = '28px Anton, Impact, sans-serif';
        conEspacio(c, 1);
        const tw = c.measureText(j.apellido).width;
        conEspacio(c, 0);
        const w = tw + 36;
        const d = Math.tan((10 * Math.PI) / 180) * (h / 2);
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
        const pinta = decide && q > 0.5;
        para(5, 5, k.placaSombra);
        para(0, 0, pinta ? col : k.placa);
        c.fillStyle = pinta ? FONDO : k.placaTxt;
        c.textAlign = 'center';
        c.textBaseline = 'alphabetic';
        conEspacio(c, 1);
        c.fillText(j.apellido, 0.5, 1 + c.measureText('H').actualBoundingBoxAscent / 2);
        conEspacio(c, 0);
        c.restore();
    }
    // El sello ✓ / ✗, arriba a la derecha del aro.
    if (decide && sello > 0) {
        const bx = cx + 58 * s, by = cy - 58 * s, br = 26 * s * (0.6 + 0.4 * suave(sello));
        c.save();
        c.globalAlpha *= Math.min(1, sello * 2);
        c.save();
        c.shadowColor = 'rgba(0,0,0,0.5)';
        c.shadowBlur = 10 * s * SOMBRA;
        c.beginPath();
        c.arc(bx, by, br, 0, Math.PI * 2);
        c.fillStyle = col;
        c.fill();
        c.restore();
        c.lineWidth = 3;
        c.strokeStyle = '#FFFFFF';
        c.beginPath();
        c.arc(bx, by, br, 0, Math.PI * 2);
        c.stroke();
        c.save();
        c.translate(bx, by);
        c.scale(br / 26, br / 26);
        c.strokeStyle = FONDO;
        c.lineWidth = 5.5;
        c.lineCap = 'round';
        c.lineJoin = 'round';
        c.beginPath();
        if (decide === 'q') {
            c.moveTo(-11, 1);
            c.lineTo(-3, 9);
            c.lineTo(12, -7);
        } else {
            c.moveTo(-9, -9);
            c.lineTo(9, 9);
            c.moveTo(9, -9);
            c.lineTo(-9, 9);
        }
        c.stroke();
        c.restore();
        c.restore();
    }
}
// Una fila: se prende mientras le llega una cara (prende), su pestaña late al llegar (pulso) y deja lugar para la que
// viene volando: `abre` va de 0 a 1 mientras vuela, y las que ya están se corren y se achican de a poco a su lugar
// nuevo (PF, 21/12/2026: «que todo se mueva más suavemente, no tan brusco»). La cara recién llegada se queda con su
// color, que se va despacio.
function fila(c, t, r, k, zona, enFila, pulso, prende, abre) {
    const y0 = zona === 'q' ? 8 : 162;
    const col = zona === 'q' ? VERDE : ROJO;
    if (prende > 0) {
        c.save();
        c.globalAlpha *= prende;
        c.fillStyle = zona === 'q' ? 'rgba(25,224,101,0.10)' : 'rgba(255,71,87,0.10)';
        c.beginPath();
        c.roundRect(10, y0, 370, 146, 14);
        c.fill();
        c.strokeStyle = col;
        c.lineWidth = 2;
        c.beginPath();
        c.roundRect(11, y0 + 1, 368, 144, 13);
        c.stroke();
        c.restore();
    }
    const n = enFila.length;
    c.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
    conEspacio(c, 2);
    const texto = `${zona === 'q' ? 'SE QUEDA' : 'SE VA'} · ${n}`;
    const tw = c.measureText(texto).width;
    conEspacio(c, 0);
    const pw = tw + 36, ph = 13 * 1.26 + 8;
    const px = W / 2 - pw / 2, py = zona === 'q' ? y0 + 1 : y0 + 146 - 1 - ph;
    c.save();
    const late = Math.sin(Math.PI * pulso);
    c.translate(W / 2, py + ph / 2);
    c.scale(1 + 0.18 * late, 1 + 0.18 * late);
    c.translate(-W / 2, -(py + ph / 2));
    if (late > 0) {
        c.shadowColor = col;
        c.shadowBlur = 14 * E * late * SOMBRA;
    }
    c.fillStyle = col;
    c.beginPath();
    c.roundRect(px, py, pw, ph, zona === 'q' ? [0, 0, 10, 10] : [10, 10, 0, 0]);
    c.fill();
    c.shadowBlur = 0;
    c.fillStyle = FONDO;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    conEspacio(c, 2);
    c.fillText(texto, W / 2 + 1, py + (zona === 'q' ? 3 : 5) + 13 * 0.98);
    conEspacio(c, 0);
    c.restore();
    enFila.forEach((a, i) => {
        const L0 = lugarEnFila(zona, i, n), L1 = abre > 0 ? lugarEnFila(zona, i, n + 1) : L0;
        const L = { x: L0.x + (L1.x - L0.x) * abre, y: L0.y + (L1.y - L0.y) * abre, f: L0.f + (L1.f - L0.f) * abre };
        const j = r.jugadores.find((x) => x.id === a.id);
        cara(c, j ? fotos.get(j.foto) : null, L.x, L.y, L.f);
        // PF: que «no sea tan brusca la desaparición del verde»: el aro de color con su brillo se funde despacio.
        const q = 1 - suave(tramo(t, a.aterriza, a.aterriza + DESVANECE));
        if (q > 0 && j) {
            c.save();
            c.globalAlpha *= q;
            jugador(c, k, j, L.x + L.f / 2, L.y + L.f / 2, L.f / 2 / FOTO0, { decide: zona, q: 1, placa: 0 });
            c.restore();
        }
    });
}

// ---------- El video sin fondo (PF, 21/12/2026: achicado en CapCut, las caras que entran y salen quedaban cortadas en
// el borde del cuadro) ----------
// En 1080 × 1920 (o 4K), sin fondo: el cuadro con su escala y su altura (los mismos números que Escala y Posición Y de
// CapCut en un proyecto 4K: positivo, arriba) y las caras que entran y salen desde el borde de la pantalla, por encima
// de la cámara. Sin tocar nada, el cuadro va al 80 % (PF, 21/12/2026: «recomendado 75 a 80 %… de predeterminado 80 %»)
// y un poco abajo de la mitad; en CapCut se deja en 100 % y 0, y el tamaño y la altura se eligen en Rondas («Tamaño y
// lugar de la gráfica»).
export const ANCHO_VIDEO = 1080, ALTO_VIDEO = 1920;
export const SALIDA_SVSQ = { ancho: ANCHO_VIDEO * 2, alto: ALTO_VIDEO * 2 };
export const ENCUADRE_SVSQ = { escala: { min: 0.5, max: 1 }, posY: { min: -1600, max: 1600 }, normal: { escala: 0.8 }, recomendado: 'Recomendado: de 75 a 80 %.' };
const CENTRO_Y = 1180; // el centro del cuadro en la pantalla, sin tocar la altura
const MAGENTA = '#FF00FF';
function encuadreSvsq(r) {
    const e = ENCUADRE_SVSQ;
    const k = Math.max(e.escala.min, Math.min(e.escala.max, Number(r.escala) || e.normal.escala));
    const dy = -Math.max(e.posY.min, Math.min(e.posY.max, Number(r.posY) || 0)) / 2;
    return { k, x0: (ANCHO_VIDEO - 1080 * k) / 2, y0: CENTRO_Y - (875 * k) / 2 + dy };
}
// Por dónde entran y salen las caras, en las medidas del cuadro: la pantalla va de x0 a 1080 (en píxeles del cuadro).
function ponerBordes(izq, der) {
    FUERA_D = der + R0 + 12;
    FUERA_DP = der + R0 * S_PRES + 14;
    FUERA_IP = izq - R0 * S_PRES - 14;
}

// t: segundo del video. marcas: las elecciones que ya cuentan (todas, o las ya marcadas en «Marcar escuchando»).
// En un lienzo del tamaño del cuadro (1080 × 875: la vista previa de Rondas), el cuadro solo; en uno parado (el video
// sin fondo), el cuadro en su lugar de la pantalla. `fondo`: con el magenta atrás; `recorte`: sin nada atrás (para los
// bordes suaves del fondo en bloques).
export function dibujarSvsq(c, t, r, marcas = r.aciertos, { fondo = true, recorte = false } = {}) {
    if (!actual || !marcas.length) return;
    const { base, k } = actual;
    const parado = c.canvas.height > c.canvas.width * 1.2;
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (parado) {
        if (fondo && !recorte) {
            c.fillStyle = MAGENTA;
            c.fillRect(0, 0, c.canvas.width, c.canvas.height);
        } else c.clearRect(0, 0, c.canvas.width, c.canvas.height);
        const S0 = c.canvas.width / ANCHO_VIDEO;
        const Q = encuadreSvsq(r);
        const z = S0 * Q.k; // de píxeles del cuadro a píxeles del lienzo
        c.setTransform(z, 0, 0, z, Q.x0 * S0, Q.y0 * S0);
        c.drawImage(base, 0, 0);
        c.setTransform(z * E, 0, 0, z * E, Q.x0 * S0, Q.y0 * S0);
        ponerBordes(-Q.x0 / Q.k / E, (ANCHO_VIDEO - Q.x0) / Q.k / E);
        SOMBRA = z;
    } else {
        const s0 = c.canvas.width / 1080;
        c.setTransform(s0, 0, 0, s0, 0, 0);
        c.drawImage(base, 0, 0);
        c.setTransform(s0 * E, 0, 0, s0 * E, 0, 0);
        ponerBordes(0, W);
        SOMBRA = s0;
    }
    const T = tiemposSvsq(r, marcas);
    const A = marcas.map((a, i) => ({ ...a, ...T[i] }));
    const zonas = { q: [], v: [] };
    const pulso = { q: 0, v: 0 }, prende = { q: 0, v: 0 }, extra = { q: 0, v: 0 };
    for (const a of A) {
        const z = a.zona === 'v' ? 'v' : 'q';
        if (t >= a.aterriza) zonas[z].push(a);
        else if (t >= a.m + SELLO) extra[z] = Math.max(extra[z], suave(tramo(t, a.m + SELLO, a.aterriza)));
        if (t >= a.aterriza && t < a.aterriza + 0.5) pulso[z] = Math.max(pulso[z], (t - a.aterriza) / 0.5);
        // La fila se prende cuando sale la cara y se apaga despacio, junto con el color de la cara.
        const ini = a.m + SELLO * 0.5, fin = a.aterriza + DESVANECE;
        if (t >= ini && t < fin) prende[z] = Math.max(prende[z], suave(Math.min(1, (t - ini) / 0.2, (fin - t) / DESVANECE)));
    }
    fila(c, t, r, k, 'q', zonas.q, pulso.q, prende.q, extra.q);
    fila(c, t, r, k, 'v', zonas.v, pulso.v, prende.v, extra.v);
    // El velo oscuro mientras hay alguien en el medio (y en la presentación). Cuando no hay nadie (al final, o si el que
    // sigue entra más tarde), se va y se ve la tabla entera.
    // El velo va con el jugador (PF, 21/12/2026: «primero se oscurece y después entra el jugador»): se oscurece mientras
    // entra (de que asoma a que llega al centro) y se aclara despacio después de que su cara llegó a la fila. Si el que
    // sigue entra enseguida (antes de 1 s), queda oscuro, sin aclararse y oscurecerse de nuevo.
    const tramos = [];
    for (const [a, b, sube] of [[-1, A[0].entra, 0.25], ...A.map((x) => [x.entra, x.aterriza, Math.max(0.2, x.llega - x.entra)])]) {
        const ultimo = tramos.at(-1);
        if (ultimo && a <= ultimo[1] + 1) ultimo[1] = Math.max(ultimo[1], b);
        else tramos.push([a, b, sube]);
    }
    const velo = Math.max(0, ...tramos.map(([a, b, sube]) => Math.max(0, Math.min(1, (t - a) / sube, (b + 0.5 - t) / 0.5))));
    if (velo > 0) {
        c.save();
        c.globalAlpha = velo;
        c.fillStyle = 'rgba(10,15,12,0.62)';
        c.fillRect(0, 0, W, H);
        c.restore();
        // La fila que se prende va arriba del velo, así se ve adónde va la cara.
        for (const z of ['q', 'v']) {
            if (prende[z] <= 0) continue;
            c.save();
            c.globalAlpha = prende[z];
            fila(c, t, r, k, z, zonas[z], pulso[z], prende[z], extra[z]);
            c.restore();
        }
    }
    // La presentación: caras grandes, sin nombre, de derecha a izquierda.
    const P = presentacionSvsq({ ...r, aciertos: marcas });
    const fr = ((t - P.desde) * CPS) / P.pres;
    if (t >= P.desde) {
        P.ids.forEach((id, i) => {
            const x = xPresentacion(i, fr);
            const j = r.jugadores.find((y) => y.id === id);
            if (x !== null && j) jugador(c, k, j, x, CY_PRES, S_PRES, { placa: 0 });
        });
    }
    // Los del juego: entran desde la derecha, esperan, se eligen y vuelan a su fila.
    for (const a of A) {
        const j = r.jugadores.find((x) => x.id === a.id);
        if (!j || t < a.entra || t >= a.aterriza) continue;
        if (t < a.m) {
            const q = suave(tramo(t, a.entra, a.llega));
            jugador(c, k, j, FUERA_D + (CX - FUERA_D) * q, CY, 1, { placa: tramo(t, a.llega - 0.1, a.llega + 0.15) });
            continue;
        }
        const z = a.zona === 'v' ? 'v' : 'q';
        const qd = tramo(t, a.m, a.m + SELLO);
        const qv = suave(tramo(t, a.m + SELLO, a.aterriza));
        if (qv <= 0) {
            // Sin agrandarse (PF, 21/12/2026: «que sea más clean»): el aro y la placa toman el color y aparece el sello.
            jugador(c, k, j, CX, CY, 1, { decide: z, q: suave(qd), sello: qd, placa: 1 });
            continue;
        }
        // Vuela a su lugar, con la fila como va a quedar.
        const n = zonas[z].length + 1;
        const L = lugarEnFila(z, n - 1, n);
        const tx = L.x + L.f / 2, ty = L.y + L.f / 2;
        const mx = (CX + tx) / 2 + (z === 'q' ? 40 : -40), my = (CY + ty) / 2;
        const x = (1 - qv) * (1 - qv) * CX + 2 * (1 - qv) * qv * mx + qv * qv * tx;
        const y = (1 - qv) * (1 - qv) * CY + 2 * (1 - qv) * qv * my + qv * qv * ty;
        // Llega con la foto del tamaño justo de la cara de la fila: al aterrizar no cambia de tamaño, solo se va el color.
        const s = 1 + (L.f / 2 / FOTO0 - 1) * qv;
        jugador(c, k, j, x, y, s, { decide: z, q: 1, sello: 1 - tramo(qv, 0.5, 0.9), placa: 1 - tramo(qv, 0, 0.35) });
    }
}

// ---------- Sonidos ----------
// Un woosh ('otra') cada vez que asoma una cara, de la presentación o un jugador que entra (6 cuadros después de que
// empieza a moverse), como en «Mejor o peor», y el pop en el momento de cada elección.
export function eventosSvsq(r) {
    const P = presentacionSvsq(r);
    const T = tiemposSvsq(r);
    const ev = [];
    P.ids.forEach((_, i) => {
        if (i > 0) ev.push({ tipo: 'otra', t: P.desde + seg((MOVER + QUIETO) * i - (MOVER + 5) + 6) * P.pres });
    });
    T.forEach((x) => ev.push({ tipo: 'otra', t: x.entra + seg(6) }, { tipo: 'pop', t: x.m }));
    return ev;
}
