// El taller de gráficas: las cuentas del encuadre, lo guardado en el celular, las imágenes (la foto, el círculo, el aro), el PNG y la papelera.
// Es una parte de js/taller.js (partido el 25/12/2026). Importa de la base (js/taller-base.js) y de las partes de más abajo; lo que necesita
// de más arriba lo pide por `pantalla`, el registro de la base.

import { BANDERAS } from './banderas.js';
import { fotoComoImagen, borrarFoto, moverFoto } from './rondas.js';
import { registrarEnPapelera, aLaPapelera } from './papelera.js';
import { luzLimpia, fotoConLuz } from './luz.js';
import { aroLimpio, DIBUJOS_ARO, pintarDibujoAro } from './dibujos-aro.js';
import { C, R_FOTO, DATOS, TANDA, LADO_VISTA, cargarImagen, achicada, R_ARO, N, GUIAS, sinTildes } from './taller-base.js';
import { cartelAviso } from './cartel.js';

// ---------- Cuentas del encuadre ----------
// Una matriz es [a, b, c, d, e, f]: x' = a x + c y + e, y' = b x + d y + f (como setTransform del canvas).
export const mul = (M, A) => [M[0] * A[0] + M[2] * A[1], M[1] * A[0] + M[3] * A[1], M[0] * A[2] + M[2] * A[3], M[1] * A[2] + M[3] * A[3], M[0] * A[4] + M[2] * A[5] + M[4], M[1] * A[4] + M[3] * A[5] + M[5]];
// Agrandar `s`, girar `th` y correr (dx, dy), todo alrededor del punto p de la gráfica.
export const op = (p, s, th, dx, dy) => {
    const a = s * Math.cos(th);
    const b = s * Math.sin(th);
    return [a, b, -b, a, p[0] + dx - (a * p[0] - b * p[1]), p[1] + dy - (b * p[0] + a * p[1])];
};
const inv = (A) => {
    const det = A[0] * A[3] - A[1] * A[2];
    return [A[3] / det, -A[1] / det, -A[2] / det, A[0] / det, (A[2] * A[5] - A[3] * A[4]) / det, (A[1] * A[4] - A[0] * A[5]) / det];
};
const ap = (A, p) => [A[0] * p[0] + A[2] * p[1] + A[4], A[1] * p[0] + A[3] * p[1] + A[5]];
export const esMatriz = (A) => Array.isArray(A) && A.length === 6 && A.every((v) => Number.isFinite(v)) && Math.abs(A[0] * A[3] - A[1] * A[2]) > 1e-9;

// Cómo entra una foto si la automática no encuentra la cara (o no puede arrancar): llena el círculo, centrada a lo ancho
// y con la parte de arriba de la foto arriba del círculo, que es donde suele estar la cabeza. Las acostadas, más cerca.
export function encuadreInicial(w, h) {
    const D = 2 * R_FOTO;
    const k = h >= w ? D / w : (D / h) * 1.3;
    return [k, 0, 0, k, C - (w * k) / 2, C - R_FOTO];
}

// La foto nunca se sale de sus bordes (PF, 19/12/2026): así ninguna gráfica queda con cuadritos, difuminado o negro.
// Visto desde la foto, el círculo de la gráfica es un círculo de radio 1567 / k (k, cuánto se agrandó), y el giro no lo
// cambia: alcanza con que no se achique más de lo que da la foto y con que ese círculo quede adentro del rectángulo de
// la foto. Si se pasa, se agranda lo justo y se corre hasta el borde.
export function limitar(A, w, h) {
    let M = A.slice();
    const k = Math.sqrt(Math.abs(M[0] * M[3] - M[1] * M[2]));
    const minimo = ((2 * R_FOTO) / Math.min(w, h)) * 1.000001;
    if (k < minimo) M = mul(op([C, C], minimo / k, 0, 0, 0), M);
    const r = R_FOTO / Math.sqrt(Math.abs(M[0] * M[3] - M[1] * M[2]));
    const centro = ap(inv(M), [C, C]);
    const adentro = [Math.min(Math.max(centro[0], r), w - r), Math.min(Math.max(centro[1], r), h - r)];
    if (adentro[0] === centro[0] && adentro[1] === centro[1]) return M;
    const p = ap(M, adentro);
    return mul([1, 0, 0, 1, C - p[0], C - p[1]], M);
}
export const conLimite = (j) => (j.A = limitar(j.A, j.w, j.h));

// Qué se le corrigió desde como entró, en palabras.
export function corregido(j) {
    const s = Math.sqrt((j.A[0] * j.A[3] - j.A[1] * j.A[2]) / (j.A0[0] * j.A0[3] - j.A0[1] * j.A0[2]));
    const giro = ((Math.atan2(j.A[1], j.A[0]) - Math.atan2(j.A0[1], j.A0[0])) * 180) / Math.PI;
    const ref = [C, 1350];
    const d = ap(j.A, ap(inv(j.A0), ref));
    const dx = d[0] - ref[0];
    const dy = d[1] - ref[1];
    const partes = [];
    const pct = Math.round((s - 1) * 100);
    if (Math.abs(pct) >= 1) partes.push(`${Math.abs(pct)}% más ${pct > 0 ? 'grande' : 'chica'}`);
    const lado = (v, mas, menos) => (Math.abs(v) < 20 ? null : (Math.abs(v) < 90 ? 'un poco ' : '') + (v > 0 ? mas : menos));
    const v = lado(dy, 'más abajo', 'más arriba');
    const h = lado(dx, 'a la derecha', 'a la izquierda');
    if (v) partes.push(v);
    if (h) partes.push(h);
    const g = Math.round(((giro + 540) % 360) - 180);
    if (Math.abs(g) >= 1) partes.push(`girada ${Math.abs(g)}°`);
    return partes.length ? partes.join(' · ') : '';
}

// ---------- Lo guardado ----------
function leerLista(clave) {
    try {
        const v = JSON.parse(localStorage.getItem(clave) || '[]');
        return Array.isArray(v) ? v : [];
    } catch {
        return [];
    }
}
const jugadorValido = (j) =>
    j && typeof j.id === 'string' && typeof j.nombre === 'string' && Number(j.w) > 0 && Number(j.h) > 0 && esMatriz(j.A) && esMatriz(j.A0);
export const leerJugadores = () => leerLista(DATOS).filter(jugadorValido).map((j) => ({ ...j, pais: BANDERAS.includes(j.pais) ? j.pais : '', aro: aroLimpio(j.aro), luz: luzLimpia(j.luz) }));
export function guardarJugadores(lista) {
    try {
        localStorage.setItem(DATOS, JSON.stringify(lista.map(({ id, nombre, pais, w, h, A, A0, hecha, fecha, auto, aro, grupo, luz }) => ({ id, nombre, pais, w, h, A, A0, hecha: !!hecha, fecha, auto: !!auto, ...(typeof grupo === 'string' ? { grupo } : {}), ...(luzLimpia(luz) ? { luz: luzLimpia(luz) } : {}), ...(aroLimpio(aro) ? { aro: aroLimpio(aro) } : {}) }))));
        return true;
    } catch {
        cartelAviso('No se pudo guardar: el celular no tiene lugar. Liberá espacio (por ejemplo, borrando rondas que ya tienen video) y probá de nuevo.');
        return false;
    }
}
export const leerTanda = () => leerLista(TANDA).filter((x) => typeof x === 'string');
export function guardarTanda(ids) {
    try {
        localStorage.setItem(TANDA, JSON.stringify(ids));
    } catch {
        /* sin lugar: la tanda queda solo mientras está abierta */
    }
}
export const nuevoId = () => `j${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
export const claveFoto = (id) => `taller:${id}`;

// ---------- Las imágenes ----------
// La foto de un jugador lista para dibujar: { vista (canvas de hasta 1400 de lado), f (vista / original) }.
export const vistas = new Map();
// La vista con la luz de ese jugador (js/luz.js): se arma una vez por cada ajuste y queda junto a la vista.
function vistaConLuz(vista, luz) {
    const clave = JSON.stringify(luzLimpia(luz));
    if (clave === 'null') return vista.vista;
    if (vista.claveLuz !== clave) {
        vista.conLuz = fotoConLuz(vista.vista, luz);
        vista.claveLuz = clave;
    }
    return vista.conLuz;
}
export async function vistaDe(j) {
    if (vistas.has(j.id)) return vistas.get(j.id);
    const pedido = (async () => {
        const blob = await fotoComoImagen(claveFoto(j.id));
        if (!blob) return null;
        const img = await cargarImagen(blob);
        const { cv, f } = achicada(img, LADO_VISTA);
        return { vista: cv, f };
    })().catch(() => null);
    vistas.set(j.id, pedido);
    return pedido;
}

// El aro con los colores del equipo: los dibujos están en js/dibujos-aro.js.
export { DIBUJOS_ARO };

// El aro de un jugador, en un canvas con la gráfica a escala u: el dibujo de su equipo, o la bandera de su país.
const claveAro = (j) => (j.aro ? `aro:${JSON.stringify(j.aro)}` : j.pais);
async function pintarAroDe(ctx, u, j, k) {
    if (j.aro) return pintarDibujoAro(ctx, j.aro, C * u, C * u, R_ADENTRO * u, R_ARO * u);
    dibujarAro(ctx, u, await coloresDe(j.pais, k));
}

// Los colores del aro de una bandera, por ángulo (k pedazos), sacados de su bandera redonda al 90 % del radio.
const colores = new Map();
export function coloresDe(pais, k) {
    const clave = `${pais}:${k}`;
    if (colores.has(clave)) return colores.get(clave);
    const pedido = new Promise((ok) => {
        if (!pais) return ok(new Array(k).fill('#ffffff'));
        const img = new Image();
        img.onload = () => {
            const lado = img.naturalWidth;
            const cv = document.createElement('canvas');
            cv.width = cv.height = lado;
            const ctx = cv.getContext('2d');
            ctx.drawImage(img, 0, 0);
            const px = ctx.getImageData(0, 0, lado, lado).data;
            const fc = lado / 2;
            const lista = [];
            for (let i = 0; i < k; i++) {
                const th = ((i + 0.5) / k) * 2 * Math.PI;
                const x = Math.min(lado - 1, Math.floor(fc + fc * 0.9 * Math.cos(th)));
                const y = Math.min(lado - 1, Math.floor(fc + fc * 0.9 * Math.sin(th)));
                const o = (y * lado + x) * 4;
                lista.push(`rgb(${px[o]},${px[o + 1]},${px[o + 2]})`);
            }
            ok(lista);
        };
        img.onerror = () => ok(new Array(k).fill('#ffffff'));
        img.src = `banderas/${encodeURIComponent(pais)}.webp`;
    });
    colores.set(clave, pedido);
    return pedido;
}
// El aro, en un canvas que ya tiene la gráfica a escala `u` (lado / 3375). Cada pedazo pisa el siguiente y el aro entra 2
// px debajo de la foto: así no quedan rayitas transparentes entre los pedazos ni entre la foto y el aro.
const R_ADENTRO = R_FOTO - 2;
function dibujarAro(ctx, u, lista) {
    const k = lista.length;
    ctx.save();
    ctx.lineWidth = (R_ARO - R_ADENTRO) * u;
    ctx.lineCap = 'butt';
    for (let i = 0; i < k; i++) {
        ctx.strokeStyle = lista[i];
        ctx.beginPath();
        ctx.arc(C * u, C * u, ((R_ADENTRO + R_ARO) / 2) * u, (i / k) * 2 * Math.PI, ((i + 2) / k) * 2 * Math.PI);
        ctx.stroke();
    }
    ctx.restore();
}
// El aro ya dibujado, por país y tamaño, para no rehacerlo en cada movimiento.
const aros = new Map();
async function aroListo(j, lado) {
    const clave = `${claveAro(j)}:${lado}`;
    if (aros.has(clave)) return aros.get(clave);
    const cv = document.createElement('canvas');
    cv.width = cv.height = lado;
    await pintarAroDe(cv.getContext('2d'), lado / N, j, 720);
    aros.set(clave, cv);
    return cv;
}
const aroSiEsta = (j, lado) => {
    const a = aros.get(`${claveAro(j)}:${lado}`);
    return a instanceof HTMLCanvasElement ? a : null;
};

// Los cuadritos donde a la foto le falta imagen.
const tiles = new Map();
function cuadros(ctx, ancho) {
    const t = Math.max(5, Math.round(ancho / 28));
    if (!tiles.has(t)) {
        const c = document.createElement('canvas');
        c.width = c.height = 2 * t;
        const x = c.getContext('2d');
        x.fillStyle = '#3a3f3b';
        x.fillRect(0, 0, 2 * t, 2 * t);
        x.fillStyle = '#545a55';
        x.fillRect(0, 0, t, t);
        x.fillRect(t, t, t, t);
        tiles.set(t, c);
    }
    return ctx.createPattern(tiles.get(t), 'repeat');
}

// La gráfica en un canvas de la pantalla (del tamaño en que se ve), con o sin guías.
export function dibujar(cv, j, vista, guias) {
    const px = Math.round(cv.clientWidth * (window.devicePixelRatio || 1));
    if (!px) return;
    if (cv.width !== px) cv.width = cv.height = px;
    const ctx = cv.getContext('2d');
    const u = px / N;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, px, px);
    ctx.save();
    ctx.beginPath();
    ctx.arc(C * u, C * u, R_FOTO * u, 0, 2 * Math.PI);
    ctx.clip();
    ctx.fillStyle = cuadros(ctx, px);
    ctx.fillRect(0, 0, px, px);
    if (vista) {
        const A = mul(j.A, [1 / vista.f, 0, 0, 1 / vista.f, 0, 0]);
        ctx.setTransform(A[0] * u, A[1] * u, A[2] * u, A[3] * u, A[4] * u, A[5] * u);
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(vistaConLuz(vista, j.luz), 0, 0);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    if (guias) {
        ctx.lineWidth = Math.max(1, px / 300);
        ctx.setLineDash([px / 60, px / 90]);
        ctx.strokeStyle = 'rgba(255,255,255,.75)';
        ctx.shadowColor = 'rgba(0,0,0,.6)';
        ctx.shadowBlur = 3;
        ctx.beginPath();
        ctx.moveTo(C * u, 0);
        ctx.lineTo(C * u, px);
        ctx.stroke();
        ctx.font = `700 ${Math.round(px / 26)}px 'Plus Jakarta Sans', sans-serif`;
        ctx.fillStyle = 'rgba(255,255,255,.9)';
        ctx.textBaseline = 'bottom';
        for (const [y, nombre] of GUIAS) {
            ctx.beginPath();
            ctx.moveTo(0, y * u);
            ctx.lineTo(px, y * u);
            ctx.stroke();
            const x = C * u - Math.sqrt(Math.max(0, (R_FOTO * u) ** 2 - (y * u - C * u) ** 2)) + px / 30 + (y < 700 ? px / 14 : 0);
            ctx.fillText(nombre, x, y * u - px / 120);
        }
    }
    ctx.restore();
    const aro = aroSiEsta(j, px);
    if (aro) ctx.drawImage(aro, 0, 0);
    else aroListo(j, px).then(() => dibujar(cv, j, vista, guias));
}

// ---------- El PNG ----------
// La gráfica entera, de `lado` × `lado` (3375 como las de Canva), con la foto original: transparente afuera del aro.
export async function armarPNG(j, lado) {
    const blob = await fotoComoImagen(claveFoto(j.id));
    if (!blob) throw new Error(`No está la foto de ${j.nombre}.`);
    const img = fotoConLuz(await cargarImagen(blob), j.luz);
    const cv = document.createElement('canvas');
    cv.width = cv.height = lado;
    const ctx = cv.getContext('2d');
    const u = lado / N;
    ctx.save();
    ctx.beginPath();
    ctx.arc(C * u, C * u, R_FOTO * u, 0, 2 * Math.PI);
    ctx.clip();
    const A = limitar(j.A, j.w, j.h);
    ctx.setTransform(A[0] * u, A[1] * u, A[2] * u, A[3] * u, A[4] * u, A[5] * u);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0);
    ctx.restore();
    if (img instanceof HTMLCanvasElement) img.width = img.height = 1;
    await pintarAroDe(ctx, u, j, Math.max(720, Math.round((2 * Math.PI * R_ARO * u) / 3)));
    const png = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
    cv.width = cv.height = 1; // libera la memoria enseguida (el iPhone tiene poca para canvas)
    if (!png) throw new Error(`No se pudo armar la gráfica de ${j.nombre}.`);
    return png;
}
// El nombre del archivo: el del jugador, sin tildes (con tildes, Chrome lo bajaba como «download»), como los demás de
// PF Cancha.
export const nombrePNG = (nombre) => `${String(nombre).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 _-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Jugador'}.png`;

// ---------- La papelera ----------
// Al borrar un jugador, su foto queda en el almacén con la clave 'papelera:taller:…' y sus datos van en la papelera.
registrarEnPapelera('taller', {
    rotulo: () => 'Jugador del taller de gráficas',
    recuperar: async (it) => {
        const lista = leerJugadores();
        if (!jugadorValido(it.jugador)) return 'No se pudo recuperar.';
        if (lista.some((j) => sinTildes(j.nombre) === sinTildes(it.jugador.nombre)))
            return `Ya hay un «${it.jugador.nombre}» en el taller. Si querés recuperar este, primero borrá el otro.`;
        if (!(await moverFoto(it.guardada, claveFoto(it.jugador.id)))) return 'No se pudo recuperar: ya no está guardada.';
        guardarJugadores([...lista, it.jugador]);
        return '';
    },
    borrar: (it) => borrarFoto(it.guardada)
});
export async function borrarJugador(j) {
    const guardada = `papelera:taller:${j.id}:${Date.now()}`;
    if (!(await moverFoto(claveFoto(j.id), guardada))) await borrarFoto(claveFoto(j.id)).catch(() => {});
    const item = aLaPapelera({ tipo: 'taller', nombre: j.nombre, jugador: j, guardada });
    guardarJugadores(leerJugadores().filter((x) => x.id !== j.id));
    guardarTanda(leerTanda().filter((x) => x !== j.id));
    vistas.delete(j.id);
    return item;
}
