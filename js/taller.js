// El taller de gráficas (PF, 19/12/2026): en lugar de armar en Canva la gráfica de cada jugador, se sube la foto normal,
// se acomoda en el círculo con el aro de la bandera y sale el PNG de 3375 × 3375 con el fondo transparente, igual a las
// de Canva. El plan, con las pantallas y lo decidido: el documento «Taller de gráficas en PF Cancha: el plan».
//
// Direcciones: #/taller (la biblioteca) · #/taller/subir (nombre y país de las fotos elegidas) · #/taller/ajustar (el
// círculo para mover, agrandar y girar, con la tanda abajo) · #/taller/tanda (la tanda junta y guardar los PNG).
//
// Lo guardado, todo en el celular:
//   la foto original de cada jugador, en el almacén `fotos` con la clave 'taller:<id>' (como imagen, sin achicar salvo
//   que pase de 4000 px de lado);
//   los datos, en localStorage 'pfc:taller:jugadores': [{ id, nombre, pais, w, h, A, A0, hecha, fecha, auto }], donde A
//   es el encuadre (cómo va la foto original en la gráfica de 3375: [a, b, c, d, e, f], como setTransform del canvas), A0
//   el de entrada, al que vuelve «Automática», y auto si A0 es el de la automática (js/automatica.js) o, si no encontró
//   la cara, el de llenar el círculo;
//   la tanda que se está ajustando (los ids), en 'pfc:taller:tanda'.
// El respaldo general ya lleva todo esto (el almacén de fotos entero y todo lo de localStorage que empieza con «pfc:»).
//
// Las medidas son las de las gráficas de PF: la foto en un círculo de 1567 de radio, el aro de la bandera de 1567 a 1600
// (sacado de cada bandera redonda de banderas/, al 90 % del radio en cada ángulo) y afuera, transparente.
// Las guías (cabeza, ojos, mentón) son dónde quedan en sus 14 gráficas de Canva (la mediana), medidas el 19/12/2026.

import { BANDERAS } from './banderas.js';
import { guardarFoto, borrarFoto, moverFoto, fotoComoImagen, fotoComoTexto } from './rondas.js';
import { registrarEnPapelera, aLaPapelera, avisarBorrado, recuperarItem } from './papelera.js';
import { entregar, notaEn, preguntar, tamano } from './compartir.js';
import { abrirHoja, cerrarHoja, opcion } from './ajustes.js';
import { recibirDelTaller } from './categorias.js';
import { edicionesDeDuelos, llevarADuelos } from './duelos.js';
import { edicionesDeCalificar, llevarACalificar } from './calificar.js';
import { edicionesDeCuenta, llevarACuenta } from './cuenta.js';
import { prepararAutomatica, encuadreAutomatico } from './automatica.js';
import { puedeCompartir, bajarArchivo } from './sonidos.js';
import { AJUSTES_LUZ, luzLimpia, fotoConLuz } from './luz.js';
import { DIBUJOS_ARO, EQUIPOS_ARO, FRANJAS_MAX, franjasDe, aroLimpio, pintarDibujoAro } from './dibujos-aro.js';

const N = 3375;
const C = N / 2;
const R_FOTO = 1567;
const R_ARO = 1600;
const GUIAS = [[394, 'cabeza'], [1331, 'ojos'], [2305, 'mentón']];
const MAX_LADO = 4000; // la foto original se guarda así como mucho
const LADO_VISTA = 1400; // para dibujar mientras se ajusta (la original se usa al guardar el PNG)
const DATOS = 'pfc:taller:jugadores';
const TANDA = 'pfc:taller:tanda';
const ULTIMO_PAIS = 'pfc:taller:ultimo-pais';
const ORDEN = 'pfc:taller:orden'; // la biblioteca: 'tandas' (de entrada) o 'az'
const NOMBRES_TANDAS = 'pfc:taller:nombres-tandas'; // { grupo: nombre }
const FORMATO = 'pf-cancha-taller';
const VERSION = 1;
const MAX_RECIBIR = 300;

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const sinTildes = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';

// ---------- Cuentas del encuadre ----------
// Una matriz es [a, b, c, d, e, f]: x' = a x + c y + e, y' = b x + d y + f (como setTransform del canvas).
const mul = (M, A) => [M[0] * A[0] + M[2] * A[1], M[1] * A[0] + M[3] * A[1], M[0] * A[2] + M[2] * A[3], M[1] * A[2] + M[3] * A[3], M[0] * A[4] + M[2] * A[5] + M[4], M[1] * A[4] + M[3] * A[5] + M[5]];
// Agrandar `s`, girar `th` y correr (dx, dy), todo alrededor del punto p de la gráfica.
const op = (p, s, th, dx, dy) => {
    const a = s * Math.cos(th);
    const b = s * Math.sin(th);
    return [a, b, -b, a, p[0] + dx - (a * p[0] - b * p[1]), p[1] + dy - (b * p[0] + a * p[1])];
};
const inv = (A) => {
    const det = A[0] * A[3] - A[1] * A[2];
    return [A[3] / det, -A[1] / det, -A[2] / det, A[0] / det, (A[2] * A[5] - A[3] * A[4]) / det, (A[1] * A[4] - A[0] * A[5]) / det];
};
const ap = (A, p) => [A[0] * p[0] + A[2] * p[1] + A[4], A[1] * p[0] + A[3] * p[1] + A[5]];
const esMatriz = (A) => Array.isArray(A) && A.length === 6 && A.every((v) => Number.isFinite(v)) && Math.abs(A[0] * A[3] - A[1] * A[2]) > 1e-9;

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
const conLimite = (j) => (j.A = limitar(j.A, j.w, j.h));

// Qué se le corrigió desde como entró, en palabras.
function corregido(j) {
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
const leerJugadores = () => leerLista(DATOS).filter(jugadorValido).map((j) => ({ ...j, pais: BANDERAS.includes(j.pais) ? j.pais : '', aro: aroLimpio(j.aro), luz: luzLimpia(j.luz) }));
function guardarJugadores(lista) {
    try {
        localStorage.setItem(DATOS, JSON.stringify(lista.map(({ id, nombre, pais, w, h, A, A0, hecha, fecha, auto, aro, grupo, luz }) => ({ id, nombre, pais, w, h, A, A0, hecha: !!hecha, fecha, auto: !!auto, ...(typeof grupo === 'string' ? { grupo } : {}), ...(luzLimpia(luz) ? { luz: luzLimpia(luz) } : {}), ...(aroLimpio(aro) ? { aro: aroLimpio(aro) } : {}) }))));
        return true;
    } catch {
        alert('No se pudo guardar: el celular no tiene lugar. Liberá espacio (por ejemplo, borrando rondas que ya tienen video) y probá de nuevo.');
        return false;
    }
}
const leerTanda = () => leerLista(TANDA).filter((x) => typeof x === 'string');
function guardarTanda(ids) {
    try {
        localStorage.setItem(TANDA, JSON.stringify(ids));
    } catch {
        /* sin lugar: la tanda queda solo mientras está abierta */
    }
}
const nuevoId = () => `j${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const claveFoto = (id) => `taller:${id}`;

// ---------- Las imágenes ----------
// La foto de un jugador lista para dibujar: { vista (canvas de hasta 1400 de lado), f (vista / original) }.
const vistas = new Map();
function cargarImagen(blob) {
    return new Promise((ok, mal) => {
        const url = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(url);
            ok(img);
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            mal(new Error('No se pudo abrir la imagen.'));
        };
        img.src = url;
    });
}
function achicada(img, lado) {
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const f = Math.min(1, lado / Math.max(w, h));
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w * f));
    cv.height = Math.max(1, Math.round(h * f));
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, cv.width, cv.height);
    return { cv, f: cv.width / w };
}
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
async function vistaDe(j) {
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
function coloresDe(pais, k) {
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
function dibujar(cv, j, vista, guias) {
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

// ---------- Para otros juegos (el pan y queso, PF, 21/12/2026) ----------
// La biblioteca, la miniatura de uno (como en la biblioteca) y la foto recortada en su círculo, sin el aro: un cuadrado
// de `lado` px con lo que entra en el círculo de la gráfica, en WebP. La de un archivo subido va con la automática
// (si no encuentra la cara, como entra al subirla en el taller).
export const jugadoresDelTaller = () => leerJugadores().map(({ id, nombre, pais, aro }) => ({ id, nombre, pais, aro }));
export function pintarMiniDelTaller(cv, id) {
    const j = leerJugadores().find((x) => x.id === id);
    if (!j) return;
    dibujar(cv, j, null, false);
    vistaDe(j).then((v) => cv.isConnected && dibujar(cv, j, v, false));
}
function lienzoDe(img, A, lado) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = lado;
    const ctx = cv.getContext('2d');
    const u = lado / (2 * R_FOTO);
    const M = mul([u, 0, 0, u, -(C - R_FOTO) * u, -(C - R_FOTO) * u], A);
    ctx.setTransform(M[0], M[1], M[2], M[3], M[4], M[5]);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0);
    return cv;
}
const circuloDe = (img, A, lado) => lienzoDe(img, A, lado).toDataURL('image/webp', 0.9);
export async function circuloDeArchivo(archivo, lado = 768) {
    const img = await cargarImagen(archivo);
    const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    let A = null;
    try {
        A = await encuadreAutomatico(img, w, h);
    } catch {
        /* sin la automática: como entra al subirla */
    }
    return circuloDe(img, limitar(A ?? encuadreInicial(w, h), w, h), lado);
}

// ---------- Ajustar la foto ahí mismo (el 11 ideal y el pan y queso; PF, 22/12/2026) ----------
// «Más útil si ya estando en el 11 ideal pueda modificar la gráfica». Una foto ajustable es { img, w, h, A, A0, luz }: la
// imagen entera, sus medidas, el encuadre (la matriz de siempre), cómo entró y la luz.
//
// Una subida: `blob` es la entera, para guardarla (como en el taller, tal cual), y entra con la automática.
export async function ajustableDeArchivo(archivo) {
    const { blob, w, h, img } = await fotoParaGuardar(archivo);
    const auto = await encuadreAutomatico(img, w, h).catch(() => null); // sin la automática: como entra al subirla
    const A = limitar(auto ?? encuadreInicial(w, h), w, h);
    return { img, blob, w, h, A, A0: A.slice(), luz: null };
}
// Uno de la biblioteca, con el encuadre y la luz que tiene allá, o con los suyos (`ya`) si acá ya se ajustó. Lo que se
// ajuste acá no cambia el del taller. null si ya no está en la biblioteca.
export async function ajustableDelTaller(id, ya = null) {
    const j = leerJugadores().find((x) => x.id === id);
    const blob = j ? await fotoComoImagen(claveFoto(j.id)) : null;
    if (!blob) return null;
    const img = await cargarImagen(blob);
    const suyo = (A, aca) => limitar(aca ? conOtraFoto(aca, ya.w, ya.h, j.w, j.h) : A, j.w, j.h); // si allá le cambiaron la foto, encimada
    return { img, w: j.w, h: j.h, A: suyo(j.A, ya?.A), A0: suyo(j.A, ya?.A0), luz: ya ? luzLimpia(ya.luz) : j.luz ?? null };
}
// Una guardada, con su encuadre (`ya`); sin encuadre, entera adentro del círculo.
export async function ajustableDe(blob, ya = null) {
    const img = await cargarImagen(blob);
    const w = img.naturalWidth, h = img.naturalHeight;
    const k = (2 * R_FOTO) / Math.min(w, h);
    const entera = [k, 0, 0, k, C - (k * w) / 2, C - (k * h) / 2];
    const de = (A) => limitar(esMatriz(A) ? A : entera, w, h);
    return { img, w, h, A: de(ya?.A), A0: de(ya?.A0), luz: luzLimpia(ya?.luz) };
}
const conSuLuz = (f) => (f.luz ? (f.conLuz ??= fotoConLuz(f.img, f.luz)) : f.img);
// El encuadre llevado a una imagen de otra medida (la entera guardada o la vista).
const encuadreEn = (f, im) => mul(f.A, [f.w / (im.naturalWidth || im.width), 0, 0, f.h / (im.naturalHeight || im.height), 0, 0]);
export const lienzoAjustado = (f, lado) => lienzoDe(conSuLuz(f), encuadreEn(f, conSuLuz(f)), lado); // sin comprimir, para seguir armando
export const circuloAjustado = (f, lado = 768) => circuloDe(conSuLuz(f), encuadreEn(f, conSuLuz(f)), lado);

// El ajuste, adentro de `caja`: la foto se arrastra (con dos dedos, o pellizcando el trackpad, se agranda y se gira), y
// los botones. Cómo se ve lo dice el juego: `marco` = { ancho, alto, x, y }, en radios del círculo, y
// `dibujar(ctx, x, y, r, foto)` la pinta como sale en el video. `alCambiar()` se llama con cada cambio. Devuelve
// { poner(f), pintar() }: poner cambia la foto (null: sin foto).
export function montarAjuste(caja, { marco, dibujar: dibujarMarco, alCambiar }) {
    const pct = (v) => `${(v * 100).toFixed(3)}%`;
    caja.innerHTML = `<div class="foto-ajuste-lienzo" style="aspect-ratio:${marco.ancho} / ${marco.alto}"><canvas aria-hidden="true"></canvas><div class="foto-ajuste-zona" tabindex="0" role="img" aria-label="La foto: arrastrala para moverla, o con las flechas" style="left:${pct((marco.x - 1) / marco.ancho)};top:${pct((marco.y - 1) / marco.alto)};width:${pct(2 / marco.ancho)};height:${pct(2 / marco.alto)}"></div></div>
<div class="foto-ajuste-controles"><div class="taller-botones taller-gestos"><button type="button" data-paso="menos" aria-label="Achicar" title="Achicar">−</button><button type="button" data-paso="mas" aria-label="Agrandar" title="Agrandar">+</button><button type="button" data-paso="izq" aria-label="Girar a la izquierda" title="Girar a la izquierda">↺</button><button type="button" data-paso="der" aria-label="Girar a la derecha" title="Girar a la derecha">↻</button></div>
<div class="taller-botones"><button type="button" data-ajuste-atras>Deshacer</button><button type="button" data-ajuste-cero>Como entró</button></div></div>`;
    const cv = caja.querySelector('canvas'), zona = caja.querySelector('.foto-ajuste-zona'), controles = caja.querySelector('.foto-ajuste-controles');
    const atras = caja.querySelector('[data-ajuste-atras]'), cero = caja.querySelector('[data-ajuste-cero]');
    const chico = document.createElement('canvas');
    let f = null, vista = null, pila = [], pedido = 0;
    const pintar = () => {
        if (pedido) return;
        pedido = requestAnimationFrame(() => {
            pedido = 0;
            const px = Math.round(cv.clientWidth * (window.devicePixelRatio || 1));
            if (!px) return;
            const alto = Math.round((px * marco.alto) / marco.ancho), r = px / marco.ancho;
            if (cv.width !== px || cv.height !== alto) {
                cv.width = px;
                cv.height = alto;
            }
            if (f) {
                const lado = Math.round(2 * r), u = lado / (2 * R_FOTO);
                if (chico.width !== lado) chico.width = chico.height = lado;
                const c = chico.getContext('2d');
                c.setTransform(1, 0, 0, 1, 0, 0);
                c.clearRect(0, 0, lado, lado);
                c.setTransform(...mul([u, 0, 0, u, -(C - R_FOTO) * u, -(C - R_FOTO) * u], encuadreEn(f, vista)));
                c.imageSmoothingQuality = 'high';
                c.drawImage(vista, 0, 0);
            }
            const ctx = cv.getContext('2d');
            ctx.clearRect(0, 0, px, alto);
            dibujarMarco(ctx, marco.x * r, marco.y * r, r, f ? chico : null);
            zona.hidden = controles.hidden = !f;
            atras.disabled = !pila.length;
            cero.disabled = !f || f.A.every((v, i) => Math.abs(v - f.A0[i]) < 1e-6);
        });
    };
    const recordar = () => {
        pila.push(f.A.slice());
        if (pila.length > 50) pila.shift();
    };
    const poner = (A) => {
        f.A = limitar(A, f.w, f.h);
        pintar();
        alCambiar();
    };
    const mover = (p, s, th, dx, dy) => poner(mul(op(p, s, th, dx, dy), f.A));
    // Dónde está el dedo, en las medidas de la gráfica. Solo cuenta adentro del círculo (la zona está recortada).
    const lugar = (e) => {
        const r = zona.getBoundingClientRect();
        return [C - R_FOTO + ((e.clientX - r.left) / r.width) * 2 * R_FOTO, C - R_FOTO + ((e.clientY - r.top) / r.height) * 2 * R_FOTO];
    };
    const dedos = new Map();
    let previo = null;
    const resumen = () => {
        const [p, q] = [...dedos.values()];
        return q ? { c: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], d: Math.hypot(q[0] - p[0], q[1] - p[1]), a: Math.atan2(q[1] - p[1], q[0] - p[0]), n: 2 } : { c: p, d: 1, a: 0, n: 1 };
    };
    zona.addEventListener('pointerdown', (e) => {
        if (!f || dedos.size >= 2 || e.button > 0) return;
        zona.setPointerCapture(e.pointerId);
        dedos.set(e.pointerId, lugar(e));
        previo = resumen();
        zona.classList.add('agarrado');
    });
    let empezado = false; // lo de antes se guarda recién con el primer movimiento: un toque solo no se «deshace»
    zona.addEventListener('pointermove', (e) => {
        if (!f || !dedos.has(e.pointerId)) return;
        dedos.set(e.pointerId, lugar(e));
        const ya = resumen();
        if (previo?.n === ya.n) {
            if (!empezado) recordar();
            empezado = true;
            mover(previo.c, ya.n === 2 && previo.d > 0 ? ya.d / previo.d : 1, ya.a - previo.a, ya.c[0] - previo.c[0], ya.c[1] - previo.c[1]);
        }
        previo = ya;
    });
    const soltar = (e) => {
        dedos.delete(e.pointerId);
        previo = dedos.size ? resumen() : null;
        if (dedos.size) return;
        empezado = false;
        zona.classList.remove('agarrado');
    };
    zona.addEventListener('pointerup', soltar);
    zona.addEventListener('pointercancel', soltar);
    // Pellizcar el trackpad (llega como rueda con Ctrl); deslizar con dos dedos mueve la página, como siempre.
    let rueda = 0;
    zona.addEventListener('wheel', (e) => {
        if (!f || !e.ctrlKey) return;
        e.preventDefault();
        if (Date.now() - rueda > 400) recordar();
        rueda = Date.now();
        mover(lugar(e), Math.exp(-e.deltaY * 0.01), 0, 0, 0);
    }, { passive: false });
    // Safari en la Mac: pellizcar y girar en el trackpad.
    let gesto = null;
    zona.addEventListener('gesturestart', (e) => {
        if (!f || dedos.size) return;
        e.preventDefault();
        recordar();
        gesto = { s: 1, r: 0 };
    });
    zona.addEventListener('gesturechange', (e) => {
        if (!gesto || dedos.size) return;
        e.preventDefault();
        mover(lugar(e), e.scale / gesto.s, ((e.rotation - gesto.r) * Math.PI) / 180, 0, 0);
        gesto = { s: e.scale, r: e.rotation };
    });
    zona.addEventListener('gestureend', () => (gesto = null));
    zona.addEventListener('keydown', (e) => {
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (!f || !d) return;
        e.preventDefault();
        if (!e.repeat) recordar();
        const paso = e.shiftKey ? 100 : 20;
        mover([C, C], 1, 0, d[0] * paso, d[1] * paso);
    });
    // Un toque, un paso; apretado, sigue solo.
    const GIRO = Math.PI / 180, PASOS = { menos: [1 / 1.03, 0], mas: [1.03, 0], izq: [1, -GIRO], der: [1, GIRO] };
    for (const b of caja.querySelectorAll('[data-paso]')) {
        const paso = () => mover([C, C], ...PASOS[b.dataset.paso], 0, 0);
        let espera = 0, sigue = 0;
        const parar = () => {
            clearTimeout(espera);
            clearInterval(sigue);
        };
        b.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            parar();
            recordar();
            paso();
            espera = setTimeout(() => (sigue = setInterval(() => (b.isConnected && f ? paso() : parar()), 60)), 350);
        });
        for (const x of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(x, parar);
        b.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault();
            recordar();
            paso();
        });
    }
    atras.onclick = () => pila.length && poner(pila.pop());
    cero.onclick = () => {
        recordar();
        poner(f.A0.slice());
    };
    return {
        pintar,
        poner(nueva) {
            f = nueva;
            pila = [];
            vista = f ? achicada(conSuLuz(f), LADO_VISTA).cv : null;
            pintar();
        }
    };
}

// La gráfica entera de uno de la biblioteca (la foto con su aro, transparente afuera), de `lado` × `lado`, en WebP:
// «Mano a mano» (js/duelos.js) y «Calificá del 1 al 10» (js/calificar.js) usan las gráficas tal cual salen del taller.
export async function graficaDelTaller(id, lado = 768) {
    const j = leerJugadores().find((x) => x.id === id);
    if (!j) return null;
    const img = await cargarImagen(await armarPNG(j, lado));
    const cv = document.createElement('canvas');
    cv.width = cv.height = lado;
    cv.getContext('2d').drawImage(img, 0, 0, lado, lado);
    const url = cv.toDataURL('image/webp', 0.92);
    cv.width = cv.height = 1;
    return url;
}

// ---------- El PNG ----------
// La gráfica entera, de `lado` × `lado` (3375 como las de Canva), con la foto original: transparente afuera del aro.
async function armarPNG(j, lado) {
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
const nombrePNG = (nombre) => `${String(nombre).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 _-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Jugador'}.png`;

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
async function borrarJugador(j) {
    const guardada = `papelera:taller:${j.id}:${Date.now()}`;
    if (!(await moverFoto(claveFoto(j.id), guardada))) await borrarFoto(claveFoto(j.id)).catch(() => {});
    const item = aLaPapelera({ tipo: 'taller', nombre: j.nombre, jugador: j, guardada });
    guardarJugadores(leerJugadores().filter((x) => x.id !== j.id));
    guardarTanda(leerTanda().filter((x) => x !== j.id));
    vistas.delete(j.id);
    return item;
}

// ---------- Las pantallas ----------
let app = null;
let elegidos = new Set(); // en la biblioteca
let porSubir = []; // las fotos elegidas, con su nombre y país, antes de guardarlas
let buscar = '';
let filtroPais = '';

export function pantallaTaller(raiz, partes) {
    app = raiz;
    app.onclick = null;
    pintarAjustar = null;
    if (partes[1] !== 'ajustar') prestada = null;
    if (partes[1] === 'subir') return pantallaSubir();
    if (partes[1] === 'ajustar') return pantallaAjustar();
    if (partes[1] === 'tanda') return pantallaTanda();
    return pantallaBiblioteca();
}

// Una lista de círculos chiquitos que se dibujan cuando llega cada foto.
function htmlMinis(lista, { marcados, actual, hechas } = {}) {
    return lista
        .map(
            (j) => `<button type="button" class="taller-mini${marcados?.has(j.id) ? ' elegido' : ''}${actual === j.id ? ' actual' : ''}${hechas && j.hecha ? ' hecha' : ''}" data-jugador="${esc(j.id)}" aria-pressed="${marcados ? marcados.has(j.id) : actual === j.id}">
  <canvas aria-hidden="true"></canvas><span>${esc(j.nombre)}</span><b class="taller-tilde" aria-hidden="true">✓</b>
</button>`
        )
        .join('');
}
function pintarMinis(contenedor, lista) {
    for (const b of contenedor.querySelectorAll('[data-jugador]')) {
        const j = lista.find((x) => x.id === b.dataset.jugador);
        const cv = b.querySelector('canvas');
        if (!j || !cv) continue;
        dibujar(cv, j, null, false);
        vistaDe(j).then((v) => b.isConnected && dibujar(cv, j, v, false));
    }
}

// ---------- Las tandas de la biblioteca ----------
// PF, 21/12/2026: armando una tanda, los jugadores se le mezclaban con el resto (la biblioteca iba por orden
// alfabético). Ahora van por tanda, la última arriba de todo, y adentro en el orden en que se subieron. Cada jugador
// lleva su `grupo` ('g' y la hora en que arrancó); los que no lo tienen lo toman por la hora en que se subieron: lo que
// se sube con menos de dos horas de diferencia es la misma tanda.
const CORTE_TANDA = 2 * 3600 * 1000;
const horaDe = (j) => Number(j.fecha) || 0;
function conGrupos() {
    const lista = leerJugadores();
    if (lista.every((j) => typeof j.grupo === 'string')) return lista;
    let antes = null;
    const grupos = new Map();
    for (const j of lista.slice().sort((a, b) => horaDe(a) - horaDe(b))) {
        const grupo = typeof j.grupo === 'string' ? j.grupo : antes && horaDe(j) - horaDe(antes) <= CORTE_TANDA ? grupos.get(antes.id) : `g${horaDe(j)}`;
        grupos.set(j.id, grupo);
        antes = j;
    }
    const nueva = lista.map((j) => ({ ...j, grupo: grupos.get(j.id) }));
    guardarJugadores(nueva);
    return nueva;
}
const porNombre = (a, b) => sinTildes(a.nombre).localeCompare(sinTildes(b.nombre));
function gruposDe(lista) {
    const grupos = new Map();
    for (const j of lista) {
        if (!grupos.has(j.grupo)) grupos.set(j.grupo, { id: j.grupo, hora: Number(j.grupo.slice(1)) || 0, jugadores: [] });
        const g = grupos.get(j.grupo);
        g.jugadores.push(j);
        g.hora = Math.max(g.hora, horaDe(j));
    }
    const out = [...grupos.values()].sort((a, b) => b.hora - a.hora);
    for (const g of out) g.jugadores.sort((a, b) => horaDe(a) - horaDe(b));
    return out;
}
function ordenBiblioteca() {
    try {
        return localStorage.getItem(ORDEN) === 'az' ? 'az' : 'tandas';
    } catch {
        return 'tandas';
    }
}
// Los jugadores en el orden en que se ven: así pasan también a «Ajustar» y «Ver juntos».
const enOrden = () => (ordenBiblioteca() === 'az' ? conGrupos().sort(porNombre) : gruposDe(conGrupos()).flatMap((g) => g.jugadores));
function nombresTandas() {
    try {
        const v = JSON.parse(localStorage.getItem(NOMBRES_TANDAS));
        return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    } catch {
        return {};
    }
}
function nombreTanda(g) {
    const puesto = nombresTandas()[g.id];
    if (typeof puesto === 'string' && puesto.trim()) return puesto;
    if (!g.hora) return 'Sin fecha';
    const d = new Date(g.hora), hoy = new Date(), ayer = new Date();
    ayer.setDate(ayer.getDate() - 1);
    const hora = d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
    if (d.toDateString() === hoy.toDateString()) return `Hoy, ${hora}`;
    if (d.toDateString() === ayer.toDateString()) return `Ayer, ${hora}`;
    return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', ...(d.getFullYear() === hoy.getFullYear() ? {} : { year: 'numeric' }) });
}
function nombrarTanda(g) {
    const poner = () => {
        const nombres = nombresTandas();
        const v = document.getElementById('taller-tanda-nombre')?.value.trim().slice(0, 40) ?? '';
        if (v) nombres[g.id] = v;
        else delete nombres[g.id];
        try {
            localStorage.setItem(NOMBRES_TANDAS, JSON.stringify(nombres));
        } catch {
            alert('No se pudo guardar: el celular no tiene lugar.');
        }
        return 'cerrar';
    };
    abrirHoja(app, {
        armar: () => ({
            titulo: 'El nombre de la tanda',
            cuerpo: `<label class="taller-campo"><span>Nombre (vacío, la fecha)</span><input type="text" id="taller-tanda-nombre" value="${esc(nombresTandas()[g.id] ?? '')}" placeholder="Defensores de Maxi López" maxlength="40" autocomplete="off"></label>
  <button type="button" class="boton hoja-listo" data-guardar>Guardar</button>`
        }),
        tocar: (e) => (e.target.closest('[data-guardar]') ? poner() : undefined),
        alCerrar: pantallaBiblioteca
    });
    setTimeout(() => document.getElementById('taller-tanda-nombre')?.focus(), 50);
}
// Pasar los elegidos a otra tanda, o a una nueva.
async function moverATanda() {
    const lista = conGrupos();
    const grupos = gruposDe(lista);
    const que = await preguntar(app, `Pasar ${elegidos.size === 1 ? 'el elegido' : `los ${elegidos.size} elegidos`} a…`, [
        ['nueva', 'Una tanda nueva', 'Queda arriba de todo.'],
        ...grupos.map((g) => [g.id, nombreTanda(g), `${g.jugadores.length} ${g.jugadores.length === 1 ? 'jugador' : 'jugadores'}`])
    ]);
    if (que === 'cancelar') return;
    const grupo = que === 'nueva' ? `g${Date.now()}` : que;
    guardarJugadores(lista.map((j) => (elegidos.has(j.id) ? { ...j, grupo } : j)));
    pantallaBiblioteca();
}

// ---------- La biblioteca ----------
function pantallaBiblioteca() {
    const todos = conGrupos();
    const porTandas = ordenBiblioteca() === 'tandas';
    const grupos = porTandas ? gruposDe(todos) : [];
    elegidos = new Set([...elegidos].filter((id) => todos.some((j) => j.id === id)));
    const paises = [...new Set(todos.map((j) => j.pais).filter(Boolean))].sort((a, b) => sinTildes(a).localeCompare(sinTildes(b)));
    if (filtroPais && !paises.includes(filtroPais)) filtroPais = '';
    const orden = porTandas ? grupos.flatMap((g) => g.jugadores) : todos.slice().sort(porNombre);
    const pasa = (j) => (!filtroPais || j.pais === filtroPais) && (!buscar || sinTildes(j.nombre).includes(sinTildes(buscar)));
    const visibles = () => orden.filter(pasa);
    const textoTodos = () => {
        const v = visibles();
        return v.length && v.every((j) => elegidos.has(j.id)) ? 'No elegir ninguno' : `Elegir ${v.length === todos.length ? 'todos' : `los ${v.length} que se ven`}`;
    };
    app.innerHTML = `
<section class="pagina taller">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="marca">PF CANCHA</p></div>
  <h1 class="titulo">Taller de gráficas</h1>
  <p class="bajada">${todos.length ? `${todos.length} ${todos.length === 1 ? 'jugador' : 'jugadores'} en la biblioteca. ` : ''}Subís la foto del jugador, la acomodás en el círculo con la bandera y sale el PNG como el de Canva. Tocá los jugadores para elegirlos y ajustarlos o guardarlos.</p>
  <div class="taller-herramientas">
  <label class="boton taller-subir">+ Subir fotos<input id="taller-archivos" type="file" accept="image/*" multiple hidden></label>
  ${todos.length ? `<div class="taller-filtros">
    <input id="taller-buscar" type="search" placeholder="Buscar jugador" aria-label="Buscar jugador" value="${esc(buscar)}" autocomplete="off">
    <select id="taller-filtro" aria-label="Filtrar por país"><option value="">Todos</option>${paises.map((p) => `<option${p === filtroPais ? ' selected' : ''}>${esc(p)}</option>`).join('')}</select>
  </div>
  <div class="taller-elegir"><span class="taller-orden" role="radiogroup" aria-label="Orden"><button type="button" class="chip${porTandas ? ' activo' : ''}" role="radio" aria-checked="${porTandas}" data-orden="tandas">Por tanda</button><button type="button" class="chip${porTandas ? '' : ' activo'}" role="radio" aria-checked="${!porTandas}" data-orden="az">A–Z</button></span><button type="button" class="ronda-texto" data-mover-tanda${porTandas && elegidos.size ? '' : ' hidden'}>Mover a…</button><button type="button" class="ronda-texto" data-todos>${textoTodos()}</button></div>` : ''}
  </div>
  ${todos.length ? `${porTandas ? `<div id="taller-grilla">${grupos.map((g) => `<section class="taller-grupo" data-grupo="${esc(g.id)}">
    <div class="taller-grupo-cabeza"><h2>${esc(nombreTanda(g))}</h2><small>${g.jugadores.length}</small><button type="button" class="ronda-texto" data-nombrar>Nombre</button><button type="button" class="ronda-texto" data-elegir-grupo>Elegir</button></div>
    <div class="taller-grilla">${htmlMinis(g.jugadores, { marcados: elegidos })}</div>
  </section>`).join('')}</div>` : `<div class="taller-grilla" id="taller-grilla">${htmlMinis(orden, { marcados: elegidos })}</div>`}
  <p class="nota" id="taller-ninguno" hidden>No hay jugadores con ese nombre o ese país.</p>` : '<p class="nota">Todavía no hay jugadores. Empezá subiendo las fotos.</p>'}
  <h2 class="rotulo">Pasar la biblioteca</h2>
  <div class="taller-pasar">
    ${todos.length ? '<button type="button" class="boton gris" id="taller-compartir">Compartir biblioteca</button>' : ''}
    <label class="boton gris">Recibir biblioteca<input id="taller-recibir" type="file" accept=".json,application/json" hidden></label>
  </div>
  <p class="nota" id="taller-nota" hidden></p>
  <div class="taller-espacio"></div>
  <div class="barra-abajo" id="taller-barra"${elegidos.size ? '' : ' hidden'}><div>
    <p class="contador"><b>${elegidos.size}</b><br>${elegidos.size === 1 ? 'elegido' : 'elegidos'}</p>
    <button type="button" class="boton gris taller-ver" data-ir="tanda">Ver juntos</button>
    <button type="button" class="boton" data-ir="ajustar">Ajustar</button>
  </div></div>
</section>`;
    const grilla = document.getElementById('taller-grilla');
    const filtrar = () => {
        if (!grilla) return;
        for (const b of grilla.querySelectorAll('[data-jugador]')) b.hidden = !pasa(orden.find((j) => j.id === b.dataset.jugador) ?? {});
        for (const s of grilla.querySelectorAll('[data-grupo]')) s.hidden = !s.querySelector('[data-jugador]:not([hidden])');
        const ninguno = document.getElementById('taller-ninguno');
        if (ninguno) ninguno.hidden = visibles().length > 0;
        const bt = app.querySelector('[data-todos]');
        if (bt) bt.textContent = textoTodos();
    };
    if (grilla) {
        pintarMinis(grilla, orden);
        filtrar();
    }
    document.getElementById('taller-archivos').onchange = (e) => elegirFotos([...e.target.files]);
    const campoBuscar = document.getElementById('taller-buscar');
    if (campoBuscar) {
        campoBuscar.oninput = () => {
            buscar = campoBuscar.value;
            filtrar();
        };
    }
    const filtro = document.getElementById('taller-filtro');
    if (filtro) filtro.onchange = () => {
        filtroPais = filtro.value;
        filtrar();
    };
    const decir = notaEn('taller-nota');
    document.getElementById('taller-recibir').onchange = (e) => {
        const archivo = e.target.files?.[0];
        e.target.value = '';
        if (archivo) recibirBiblioteca(archivo, decir);
    };
    const compartir = document.getElementById('taller-compartir');
    if (compartir) compartir.onclick = () => compartirBiblioteca(compartir, decir);
    // Elegir (o soltar, si ya estaban todos) los de una lista: los que se ven o los de una tanda.
    const elegirLista = (v) => {
        const ya = v.length && v.every((j) => elegidos.has(j.id));
        for (const j of v) {
            if (ya) elegidos.delete(j.id);
            else elegidos.add(j.id);
        }
        for (const b of grilla.querySelectorAll('[data-jugador]')) {
            b.classList.toggle('elegido', elegidos.has(b.dataset.jugador));
            b.setAttribute('aria-pressed', String(elegidos.has(b.dataset.jugador)));
        }
        actualizarBarra(textoTodos());
    };
    app.onclick = (e) => {
        const nuevoOrden = e.target.closest('[data-orden]')?.dataset.orden;
        if (nuevoOrden) {
            try {
                localStorage.setItem(ORDEN, nuevoOrden);
            } catch {
                /* sigue con el de antes */
            }
            return pantallaBiblioteca();
        }
        const grupo = grupos.find((g) => g.id === e.target.closest('[data-grupo]')?.dataset.grupo);
        if (grupo && e.target.closest('[data-nombrar]')) return nombrarTanda(grupo);
        if (grupo && e.target.closest('[data-elegir-grupo]')) return elegirLista(grupo.jugadores.filter(pasa));
        if (e.target.closest('[data-mover-tanda]')) return moverATanda();
        const b = e.target.closest('[data-jugador]');
        if (b) {
            const id = b.dataset.jugador;
            if (elegidos.has(id)) elegidos.delete(id);
            else elegidos.add(id);
            b.classList.toggle('elegido', elegidos.has(id));
            b.setAttribute('aria-pressed', String(elegidos.has(id)));
            return actualizarBarra(textoTodos());
        }
        if (e.target.closest('[data-todos]')) return elegirLista(visibles());
        const ir = e.target.closest('[data-ir]')?.dataset.ir;
        if (ir && elegidos.size) {
            guardarTanda(enOrden().filter((j) => elegidos.has(j.id)).map((j) => j.id));
            location.hash = `#/taller/${ir}`;
        }
    };
}
function actualizarBarra(textoTodos) {
    const barra = document.getElementById('taller-barra');
    if (!barra) return;
    barra.hidden = !elegidos.size;
    const c = barra.querySelector('.contador');
    if (c) c.innerHTML = `<b>${elegidos.size}</b><br>${elegidos.size === 1 ? 'elegido' : 'elegidos'}`;
    const mover = app.querySelector('[data-mover-tanda]');
    if (mover) mover.hidden = !elegidos.size || ordenBiblioteca() === 'az';
    const todosB = app.querySelector('[data-todos]');
    if (todosB) todosB.textContent = textoTodos;
}

// ---------- Subir fotos ----------
// El nombre que sale del archivo, si tiene uno de verdad (no «IMG_2889» ni «image»): sin la extensión, sin «-si» y con
// espacios en lugar de guiones.
export function nombreDesdeArchivo(nombre) {
    const base = String(nombre ?? '').replace(/\.[^.]+$/, '').replace(/-si\d*$/i, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (!base || /^(img|image|imagen|photo|foto|dsc|pxl|screenshot|captura|whatsapp)\b/i.test(base) || /^[\d\s]+$/.test(base)) return '';
    // Si trae el país («Enzo Fernández Argentina»), el país va al aro y no al nombre.
    const pais = paisDesdeNombre(base);
    const sinPais = pais ? base.split(' ').filter((w) => sinTildes(w) !== sinTildes(pais)).join(' ').trim() : base;
    return (pais && !/\s/.test(pais) ? sinPais : base).slice(0, 60);
}
function paisDesdeNombre(nombre) {
    const s = sinTildes(nombre);
    return BANDERAS.find((p) => s.includes(sinTildes(p))) ?? '';
}
function ultimoPais() {
    try {
        const p = localStorage.getItem(ULTIMO_PAIS);
        return BANDERAS.includes(p) ? p : '';
    } catch {
        return '';
    }
}
function elegirFotos(archivos) {
    const imagenes = archivos.filter((f) => /^image\//.test(f.type) || /\.(jpe?g|png|webp|heic|heif|gif)$/i.test(f.name));
    if (!imagenes.length) return;
    const pais = ultimoPais();
    porSubir = imagenes.map((archivo) => ({ archivo, nombre: nombreDesdeArchivo(archivo.name), pais: paisDesdeNombre(archivo.name) || pais, url: URL.createObjectURL(archivo) }));
    location.hash = '#/taller/subir';
}
function pantallaSubir() {
    if (!porSubir.length) return (location.hash = '#/taller');
    const opcionesPais = (actual) => `<option value=""${actual ? '' : ' selected'}>Sin bandera</option>${BANDERAS.map((p) => `<option${p === actual ? ' selected' : ''}>${esc(p)}</option>`).join('')}`;
    app.innerHTML = `
<section class="pagina taller">
  <div class="arriba"><a class="volver" href="#/taller">${flecha} Biblioteca</a><p class="marca">PF CANCHA</p></div>
  <h1 class="titulo">Subir fotos</h1>
  <p class="bajada">${porSubir.length} ${porSubir.length === 1 ? 'foto elegida' : 'fotos elegidas'}. Revisá el nombre y el aro de cada una: va con la bandera del país o con los colores del equipo.</p>
  <div class="taller-subidas">${porSubir
      .map(
          (s, i) => `<div class="taller-subida">
    <img src="${s.url}" alt="">
    <div class="taller-subida-datos">
      <input type="text" data-nombre="${i}" value="${esc(s.nombre)}" placeholder="Nombre del jugador" aria-label="Nombre del jugador" maxlength="60" autocomplete="off">
      <select data-pais="${i}" aria-label="${s.aro ? 'País' : 'País del aro'}">${opcionesPais(s.pais)}</select>
      <button type="button" class="taller-subida-aro${s.aro ? ' activo' : ''}" data-aro-de="${i}">${s.aro ? `<canvas width="44" height="44" aria-hidden="true"></canvas><span>Aro: ${esc(s.aro.nombre || 'colores a mano')}</span><b>Cambiar</b>` : '<span>Colores del equipo</span><b>Elegir</b>'}</button>
    </div>
    <button type="button" class="taller-quitar" data-quitar="${i}" aria-label="Quitar esta foto"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
  </div>`
      )
      .join('')}</div>
  <p class="nota" id="taller-nota" hidden></p>
  <div class="taller-espacio"></div>
  <div class="barra-abajo"><div><button type="button" class="boton" id="taller-guardar">Guardar y ajustar</button></div></div>
</section>`;
    for (const campo of app.querySelectorAll('[data-nombre]')) campo.oninput = () => (porSubir[+campo.dataset.nombre].nombre = campo.value);
    for (const campo of app.querySelectorAll('[data-pais]')) campo.onchange = () => (porSubir[+campo.dataset.pais].pais = campo.value);
    for (const b of app.querySelectorAll('[data-aro-de].activo')) pintarDibujoAro(b.querySelector('canvas').getContext('2d'), porSubir[+b.dataset.aroDe].aro, 22, 22, 0, 22);
    const decir = notaEn('taller-nota');
    app.onclick = (e) => {
        const aroDe = e.target.closest('[data-aro-de]');
        if (aroDe) return aroDeSubida(porSubir[+aroDe.dataset.aroDe]);
        const quitar = e.target.closest('[data-quitar]');
        if (quitar) {
            const [s] = porSubir.splice(+quitar.dataset.quitar, 1);
            if (s) URL.revokeObjectURL(s.url);
            return porSubir.length ? pantallaSubir() : (location.hash = '#/taller');
        }
        if (e.target.closest('#taller-guardar')) guardarSubidas(e.target.closest('#taller-guardar'), decir);
    };
}
// El ajuste de una foto llevado a otra foto del mismo jugador (w2 × h2): la misma, más grande o más chica (la de Gemini),
// queda exactamente igual; si cambió un poco la forma, con el mismo tamaño y los centros encimados. A lleva los píxeles
// de la foto a la gráfica: x de la vieja = x de la nueva × (w / w2).
export function conOtraFoto(A, w, h, w2, h2) {
    const sx = w / w2, sy = h / h2;
    if (Math.abs(sx / sy - 1) < 0.02) return [A[0] * sx, A[1] * sx, A[2] * sy, A[3] * sy, A[4], A[5]];
    const k = Math.sqrt(sx * sy);
    const dx = w / 2 - (k * w2) / 2, dy = h / 2 - (k * h2) / 2;
    return [A[0] * k, A[1] * k, A[2] * k, A[3] * k, A[0] * dx + A[2] * dy + A[4], A[1] * dx + A[3] * dy + A[5]];
}
// Dos ajustes uno después del otro (primero B, después A) y el ajuste al revés.
function componer(A, B) {
    return [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
}
function invertir(A) {
    const d = A[0] * A[3] - A[1] * A[2];
    return [A[3] / d, -A[1] / d, -A[2] / d, A[0] / d, (A[2] * A[5] - A[3] * A[4]) / d, (A[1] * A[4] - A[0] * A[5]) / d];
}
// La foto como se guarda: tal cual, salvo que pase de 4000 px de lado o no sea JPEG, PNG o WebP (entonces, JPEG al 92 %).
async function fotoParaGuardar(archivo) {
    const img = await cargarImagen(archivo);
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (!w || !h) throw new Error('La imagen está vacía.');
    if (Math.max(w, h) <= MAX_LADO && /^image\/(jpeg|png|webp)$/.test(archivo.type)) return { blob: archivo, w, h, img };
    const { cv } = achicada(img, MAX_LADO);
    const conTransparencia = archivo.type === 'image/png' || archivo.type === 'image/webp';
    const blob = await new Promise((ok) => cv.toBlob(ok, conTransparencia ? 'image/png' : 'image/jpeg', 0.92));
    if (!blob) throw new Error('No se pudo guardar la imagen.');
    return { blob, w: cv.width, h: cv.height, img: cv };
}
async function guardarSubidas(boton, decir) {
    const vacios = porSubir.filter((s) => !s.nombre.trim());
    if (vacios.length) {
        for (const campo of app.querySelectorAll('[data-nombre]')) campo.classList.toggle('falta', !porSubir[+campo.dataset.nombre].nombre.trim());
        return decir(vacios.length === 1 ? 'Falta el nombre de una foto.' : `Faltan los nombres de ${vacios.length} fotos.`, true);
    }
    let lista = leerJugadores();
    const repetidos = porSubir.filter((s) => lista.some((j) => sinTildes(j.nombre) === sinTildes(s.nombre)));
    let reemplazar = false;
    if (repetidos.length) {
        const que = await preguntar(app, repetidos.length === 1 ? `Ya hay un «${repetidos[0].nombre.trim()}»` : `Ya hay ${repetidos.length} de estos jugadores`, [
            ['reemplazar', 'Reemplazar', 'Queda la foto nueva, en lugar de la que estaba.'],
            ['dejar', 'Dejar los dos', 'Queda el que estaba y se suma el nuevo con el mismo nombre.']
        ]);
        if (que === 'cancelar') return;
        reemplazar = que === 'reemplazar';
    }
    boton.disabled = true;
    boton.textContent = 'Preparando la automática…';
    const conAutomatica = await prepararAutomatica().then(() => true, () => false);
    const ids = [];
    let fallaron = 0;
    let sinCara = 0;
    for (let i = 0; i < porSubir.length; i++) {
        const s = porSubir[i];
        boton.textContent = `Acomodando ${i + 1} de ${porSubir.length}…`;
        try {
            const { blob, w, h, img } = await fotoParaGuardar(s.archivo);
            const nombre = s.nombre.trim();
            const viejo = reemplazar ? lista.find((j) => sinTildes(j.nombre) === sinTildes(nombre)) : null;
            const id = viejo?.id ?? nuevoId();
            await guardarFoto(claveFoto(id), blob, { nombre, fecha: Date.now() });
            const auto = conAutomatica ? await encuadreAutomatico(img, w, h).catch(() => null) : null;
            if (conAutomatica && !auto) sinCara++;
            const A0 = limitar(auto ?? encuadreInicial(w, h), w, h);
            const j = { id, nombre, pais: s.pais, ...(s.aro ? { aro: s.aro } : {}), w, h, A: A0.slice(), A0, hecha: false, fecha: Date.now(), auto: !!auto };
            lista = viejo ? lista.map((x) => (x.id === id ? j : x)) : [...lista, j];
            if (!guardarJugadores(lista)) break;
            const vista = achicada(img, LADO_VISTA);
            vistas.set(id, Promise.resolve({ vista: vista.cv, f: vista.f }));
            ids.push(id);
        } catch {
            fallaron++;
        }
    }
    try {
        if (porSubir.at(-1)?.pais !== undefined) localStorage.setItem(ULTIMO_PAIS, porSubir.at(-1).pais);
    } catch {
        /* no pasa nada */
    }
    for (const s of porSubir) URL.revokeObjectURL(s.url);
    porSubir = [];
    if (!ids.length) {
        boton.disabled = false;
        boton.textContent = 'Guardar y ajustar';
        return decir('No se pudo guardar ninguna foto. Probá con otras (JPEG o PNG).', true);
    }
    if (fallaron) alert(`${fallaron === 1 ? 'Una foto no se pudo abrir' : `${fallaron} fotos no se pudieron abrir`}: las demás quedaron guardadas.`);
    else if (sinCara) alert(`En ${sinCara === 1 ? 'una foto' : `${sinCara} fotos`} la automática no encontró la cara: ${sinCara === 1 ? 'entró' : 'entraron'} llenando el círculo. Acomodala${sinCara === 1 ? '' : 's'} a mano.`);
    else if (!conAutomatica) alert('La automática no pudo arrancar en este navegador: las fotos entraron llenando el círculo.');
    // Los nuevos se suman a los que ya estaban elegidos, al final de la tanda (PF, 20/12/2026: que no haya que volver a
    // elegirlos uno por uno para compararlos), y el ajuste abre en el primero nuevo.
    const antes = enOrden()
        .map((j) => j.id)
        .filter((id) => elegidos.has(id) && !ids.includes(id));
    guardarTanda([...antes, ...ids]);
    elegidos = new Set([...antes, ...ids]);
    actual = antes.length;
    location.hash = '#/taller/ajustar';
}

// ---------- Ajustar ----------
let actual = 0; // en la tanda
let conGuias = true;
let ajusteLuz = 'brillo'; // el que se está moviendo en «Luz y color»
const pilas = new Map(); // lo que se puede deshacer, por jugador
const rehechas = new Map(); // lo que se deshizo y se puede rehacer (⌘⇧Z), por jugador
let guardarLuego = 0;

// Ajustar desde otro juego (PF, 21/12/2026: «que yo pueda ajustarla ya estando acá, en el Mano a mano»): la misma
// pantalla, con los jugadores de esa edición en lugar de la tanda del taller, que queda como estaba. Al volver, por el
// botón o por donde sea, el juego pregunta con ajustadosDesdeJuego() cuáles cambiaron, para armar de nuevo su gráfica.
let prestada = null; // { ids, titulo, volver, firmas, otraFoto }
const firmaDe = (j) => JSON.stringify([j.A, j.luz, j.aro, j.pais, j.w, j.h]);
export function ajustarDesdeJuego({ ids, cual, titulo, volver }) {
    const todos = leerJugadores();
    const van = ids.filter((id) => todos.some((j) => j.id === id));
    prestada = { ids: van, titulo, volver, firmas: new Map(todos.filter((j) => van.includes(j.id)).map((j) => [j.id, firmaDe({ ...j, A: limitar(j.A, j.w, j.h) })])), otraFoto: new Set() };
    actual = Math.max(0, van.indexOf(cual));
    location.hash = '#/taller/ajustar';
}
export function ajustadosDesdeJuego() {
    if (!prestada) return [];
    guardarYa();
    const { firmas, otraFoto } = prestada;
    prestada = null;
    return leerJugadores().filter((j) => firmas.has(j.id) && (otraFoto.has(j.id) || firmas.get(j.id) !== firmaDe({ ...j, A: limitar(j.A, j.w, j.h) }))).map((j) => j.id);
}
// Cuál de la biblioteca es la gráfica de un juego, para las que se sumaron antes de guardar de quién eran: por el
// nombre (SCHIAVI es Flaco Schiavi) y, si no alcanza, por la imagen.
export async function buscarEnTaller(nombre, foto) {
    const todos = leerJugadores();
    const palabras = (t) => sinTildes(t).split(/[^a-z0-9]+/).filter(Boolean);
    const mias = palabras(nombre);
    const porNombre = mias.length ? todos.filter((j) => { const p = palabras(j.nombre); return mias.every((x) => p.includes(x)); }) : [];
    if (porNombre.length === 1) return porNombre[0].id;
    if (!foto) return null;
    const N = 40;
    const leer = async (src) => {
        const cv = document.createElement('canvas');
        cv.width = cv.height = N;
        const c = cv.getContext('2d', { willReadFrequently: true });
        c.imageSmoothingQuality = 'high';
        c.drawImage(await cargarImagen(typeof src === 'string' ? await (await fetch(src)).blob() : src), 0, 0, N, N);
        return c.getImageData(0, 0, N, N).data;
    };
    let mejor = null, menos = 14; // lo que se acepta de diferencia, de 0 a 255
    try {
        const mia = await leer(foto);
        for (const j of porNombre.length ? porNombre : todos) {
            const otra = await armarPNG(j, 160).then(leer).catch(() => null);
            if (!otra) continue;
            let s = 0;
            for (let k = 0; k < mia.length; k++) s += Math.abs(mia[k] - otra[k]);
            if (s / mia.length < menos) [mejor, menos] = [j.id, s / mia.length];
        }
    } catch {
        return null;
    }
    return mejor;
}

function tandaActual() {
    const todos = leerJugadores();
    const ids = prestada ? prestada.ids : leerTanda();
    return ids.map((id) => todos.find((j) => j.id === id)).filter(Boolean);
}
let porGuardar = null;
function guardarYa() {
    clearTimeout(guardarLuego);
    const j = porGuardar;
    porGuardar = null;
    if (j) guardarJugadores(leerJugadores().map((x) => (x.id === j.id ? { ...x, A: j.A, luz: j.luz, hecha: j.hecha, nombre: j.nombre, pais: j.pais } : x)));
}
function guardarCambio(j) {
    if (porGuardar && porGuardar.id !== j.id) guardarYa();
    clearTimeout(guardarLuego);
    porGuardar = j;
    guardarLuego = setTimeout(guardarYa, 250);
}

// Los íconos de los botones del jugador (editar, otra foto, borrar), del mismo trazo que los demás.
const icono = (d) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONO_EDITAR = icono('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>');
const ICONO_FOTO = icono('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/>');
const ICONO_DUPLICAR = icono('<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 00-2-2H5a2 2 0 00-2 2v9a2 2 0 002 2h3"/>');
const ICONO_BORRAR = icono('<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14h10l1-14"/>');
function pantallaAjustar() {
    const tanda = tandaActual();
    if (!tanda.length) return (location.hash = '#/taller');
    if (actual >= tanda.length) actual = 0;
    for (const j of tanda) {
        const antes = j.A.join();
        conLimite(j);
        j.A0 = limitar(j.A0, j.w, j.h);
        if (j.A.join() !== antes) guardarJugadores(leerJugadores().map((x) => (x.id === j.id ? { ...x, A: j.A, A0: j.A0 } : x)));
    }
    const toque = matchMedia('(pointer: coarse)').matches;
    app.innerHTML = `
<section class="pagina taller taller-ajustar">
  <div class="arriba"><a class="volver" href="${prestada ? prestada.volver : '#/taller'}">${flecha} ${prestada ? esc(prestada.titulo) : 'Biblioteca'}</a><p class="marca">PF CANCHA</p></div>
  <h1 class="titulo" id="taller-titulo"></h1>
  <p class="taller-pais"><img class="taller-bandera" id="taller-bandera" alt="" hidden><canvas class="taller-bandera taller-colores" id="taller-colores" width="44" height="44" hidden></canvas><span id="taller-pais"></span></p>
  <div class="taller-acciones" role="group" aria-label="El jugador">
    <button type="button" data-datos title="Nombre, país y aro">${ICONO_EDITAR}Editar</button>
    <label title="Otra foto del mismo jugador, con el mismo ajuste">${ICONO_FOTO}Otra foto<input type="file" id="taller-otra-foto" accept="image/*" hidden></label>
    ${prestada ? '' : `<button type="button" data-duplicar title="Una copia, para hacerla con otro aro">${ICONO_DUPLICAR}Duplicar</button>
    <button type="button" class="peligro" data-borrar-aca>${ICONO_BORRAR}Borrar</button>`}
  </div>
  <p class="taller-ayuda">${toque ? 'Movela con un dedo; con dos, agrandala o girala. También con los botones ↺ ↻ − +.' : 'Arrastrala para moverla; con ↺ ↻ la girás y con − + la agrandás. También pellizcando el trackpad sobre la foto, o con las flechas del teclado.'} La foto no se sale de sus bordes: si se frena, es que llegó al borde de la foto.</p>
  <div class="taller-lienzo" id="taller-lienzo"><canvas id="taller-grande"></canvas></div>
  <p class="taller-estado" id="taller-estado" aria-live="polite"></p>
  <div class="taller-botones">
    <button type="button" id="taller-guias">Sin guías</button>
    <button type="button" id="taller-deshacer" title="⌘Z deshace · ⌘⇧Z rehace">Deshacer</button>
    <button type="button" id="taller-cero">Automática</button>
  </div>
  <div class="taller-botones taller-gestos">
    <button type="button" data-gesto="izq" aria-label="Girar a la izquierda">↺</button>
    <button type="button" data-gesto="der" aria-label="Girar a la derecha">↻</button>
    <button type="button" data-gesto="menos" aria-label="Achicar">−</button>
    <button type="button" data-gesto="mas" aria-label="Agrandar">+</button>
  </div>
  <div class="taller-luz" role="group" aria-label="Luz y color">
    <div class="taller-luz-cuales" role="radiogroup" aria-label="Qué se ajusta">${AJUSTES_LUZ.map(([k, t]) => `<button type="button" class="chip" role="radio" data-luz="${k}">${t}</button>`).join('')}</div>
    <div class="taller-luz-fila"><input type="range" id="taller-luz-valor" min="-100" max="100" step="1" aria-label="Cuánto"><output id="taller-luz-numero" for="taller-luz-valor">0</output></div>
    <div class="taller-luz-pie"><button type="button" class="ronda-texto" data-luz-cero>Volver a la foto original</button>${tanda.length > 1 ? '<button type="button" class="ronda-texto" data-luz-todos>Poner en toda la tanda</button>' : ''}</div>
  </div>
  <button type="button" class="boton taller-listo" id="taller-listo">Listo, el siguiente</button>
  <p class="taller-chica" id="taller-chica" hidden></p>
  <div class="taller-tanda-lado">
    <h2 class="rotulo">${prestada ? `Los de ${esc(prestada.titulo)}` : 'La tanda'}</h2>
    <p class="taller-ayuda">Así se ven juntos. El que estás ajustando cambia acá mientras lo movés. Tocá cualquiera para ajustarlo.</p>
    <div class="taller-grilla taller-grilla-tanda" id="taller-tanda">${htmlMinis(tanda, { actual: tanda[actual].id, hechas: true })}</div>
    ${prestada ? '' : '<button type="button" class="boton gris" data-ir-tanda>Ver la tanda y guardar los PNG</button>'}
  </div>
</section>`;
    const lienzo = document.getElementById('taller-lienzo');
    const grande = document.getElementById('taller-grande');
    const contTanda = document.getElementById('taller-tanda');
    pintarMinis(contTanda, tanda);
    const jug = () => tanda[actual];
    // Cambiar la foto y que quede el mismo ajuste (PF, 19/12/2026: la misma foto mejorada con Gemini, más grande): ver
    // conOtraFoto.
    app.onchange = async (e) => {
        if (e.target.id !== 'taller-otra-foto') return;
        const archivo = e.target.files?.[0];
        e.target.value = '';
        if (!archivo) return;
        const j = jug();
        const estado = document.getElementById('taller-estado');
        try {
            const { blob, w, h, img } = await fotoParaGuardar(archivo);
            // Con la misma forma, la cuenta alcanza. Si cambió la forma (la recortaron, o Gemini la devolvió de otra
            // medida), se encima por la cara: la automática en las dos dice cómo se corresponden (si no hay cara, por
            // el centro).
            let paso = null;
            if (Math.abs((j.w / w) / (j.h / h) - 1) >= 0.02) {
                if (estado) estado.textContent = 'Encimando la foto nueva por la cara…';
                const vieja = await fotoComoImagen(claveFoto(j.id)).then((b) => (b ? cargarImagen(b) : null)).catch(() => null);
                await prepararAutomatica().catch(() => {});
                const a1 = vieja ? await encuadreAutomatico(vieja, j.w, j.h).catch(() => null) : null;
                const a2 = a1 ? await encuadreAutomatico(img, w, h).catch(() => null) : null;
                if (a1 && a2) paso = componer(invertir(a1), a2); // de la nueva a la vieja
            }
            const llevar = (A) => (paso ? componer(A, paso) : conOtraFoto(A, j.w, j.h, w, h));
            await guardarFoto(claveFoto(j.id), blob, { nombre: j.nombre, fecha: Date.now() });
            const nuevo = { w, h, luz: null, A: limitar(llevar(j.A), w, h), A0: limitar(llevar(j.A0 ?? j.A), w, h) };
            Object.assign(j, nuevo);
            guardarJugadores(leerJugadores().map((x) => (x.id === j.id ? { ...x, ...nuevo } : x)));
            prestada?.otraFoto.add(j.id);
            pilas.delete(j.id); // lo de antes de deshacer era de la otra foto
            rehechas.delete(j.id);
            const vista = achicada(img, LADO_VISTA);
            vistas.set(j.id, Promise.resolve({ vista: vista.cv, f: vista.f }));
            cargarActual();
        } catch (err) {
            alert(err?.message || 'No se pudo usar esa imagen.');
        }
    };
    const pilaDe = (j) => (pilas.has(j.id) ? pilas.get(j.id) : pilas.set(j.id, []).get(j.id));
    const rehacerDe = (j) => (rehechas.has(j.id) ? rehechas.get(j.id) : rehechas.set(j.id, []).get(j.id));
    let vistaActual = null;
    const cargarActual = () => {
        const j = jug();
        vistaActual = null;
        vistaDe(j).then((v) => {
            if (jug() !== j) return;
            vistaActual = v;
            pintar();
        });
    };
    let pedido = false;
    function pintar() {
        if (pedido) return;
        pedido = true;
        requestAnimationFrame(() => {
            pedido = false;
            if (!grande.isConnected) return;
            const j = jug();
            document.getElementById('taller-titulo').textContent = `Ajustá a ${j.nombre}`;
            document.getElementById('taller-pais').textContent = j.aro ? j.aro.nombre || 'Colores del equipo' : j.pais || 'Sin bandera';
            const bandera = document.getElementById('taller-bandera');
            const colores = document.getElementById('taller-colores');
            const src = j.pais && !j.aro ? encodeURI(`banderas/${j.pais}.webp`) : '';
            if (bandera.getAttribute('src') !== src) {
                bandera.hidden = !src;
                if (src) bandera.src = src;
                else bandera.removeAttribute('src');
            }
            colores.hidden = !j.aro;
            if (j.aro) {
                const c = colores.getContext('2d');
                c.clearRect(0, 0, 44, 44);
                pintarDibujoAro(c, j.aro, 22, 22, 0, 22);
            }
            dibujar(grande, j, vistaActual, conGuias);
            const mini = contTanda.querySelector(`[data-jugador="${CSS.escape(j.id)}"] canvas`);
            if (mini) dibujar(mini, j, vistaActual, false);
            for (const b of contTanda.querySelectorAll('[data-jugador]')) {
                b.classList.toggle('actual', b.dataset.jugador === j.id);
                b.classList.toggle('hecha', !!tanda.find((x) => x.id === b.dataset.jugador)?.hecha);
            }
            // Lo corregido, en el lugar de dos líneas siempre (PF, 19/12/2026: que la gráfica no salte al cambiar el texto).
            const t = corregido(j);
            const estado = document.getElementById('taller-estado');
            estado.textContent = t ? `Corregida: ${t}` : j.auto ? 'Como la dejó la automática' : 'Como entró';
            estado.classList.toggle('tocada', !!t);
            // Una foto chica, agrandada más de 4 veces, en la gráfica de 3375 se ve borrosa: una línea abajo, sin cartel.
            const k = Math.sqrt(Math.abs(j.A[0] * j.A[3] - j.A[1] * j.A[2]));
            const chica = document.getElementById('taller-chica');
            chica.hidden = k <= 4;
            if (!chica.hidden) chica.textContent = `Foto chica (${j.w} × ${j.h}): en la gráfica grande puede verse borrosa.`;
            const valor = j.luz?.[ajusteLuz] ?? 0;
            const deslizador = document.getElementById('taller-luz-valor');
            if (Number(deslizador.value) !== valor) deslizador.value = valor;
            document.getElementById('taller-luz-numero').textContent = valor > 0 ? `+${valor}` : String(valor);
            for (const x of app.querySelectorAll('[data-luz]')) {
                x.classList.toggle('activo', x.dataset.luz === ajusteLuz);
                x.classList.toggle('tocado', !!j.luz?.[x.dataset.luz]);
                x.setAttribute('aria-checked', String(x.dataset.luz === ajusteLuz));
            }
            app.querySelector('[data-luz-cero]').disabled = !j.luz;
            document.getElementById('taller-deshacer').disabled = !pilaDe(j).length;
            document.getElementById('taller-cero').disabled = (!t && j.auto) || automaticaCorriendo;
            const bGuias = document.getElementById('taller-guias');
            bGuias.textContent = conGuias ? 'Sin guías' : 'Con guías';
            bGuias.classList.toggle('activo', conGuias);
            const quedan = tanda.filter((x) => !x.hecha && x !== j).length;
            document.getElementById('taller-listo').textContent = prestada ? 'Listo, volver al juego' : quedan ? 'Listo, el siguiente' : 'Listo, ver la tanda';
        });
    }
    const cambio = () => {
        conLimite(jug());
        guardarCambio(jug());
        pintar();
    };
    // Lo que se deshace: el encuadre y la luz.
    const estadoDe = (j) => ({ A: j.A.slice(), luz: j.luz ? { ...j.luz } : null });
    const recordar = () => {
        const p = pilaDe(jug());
        p.push(estadoDe(jug()));
        if (p.length > 50) p.shift();
        rehacerDe(jug()).length = 0; // lo que se había deshecho ya no se puede rehacer
    };

    // Gestos: un dedo mueve; dos dedos agrandan y giran. Solo cuenta lo que se hace sobre el círculo (el lienzo está
    // recortado en círculo: afuera, la página se mueve normal).
    const punteros = new Map();
    let previo = null;
    const aGrafica = (e) => {
        const r = lienzo.getBoundingClientRect();
        return [((e.clientX - r.left) / r.width) * N, ((e.clientY - r.top) / r.height) * N];
    };
    const sobreCirculo = (e) => {
        const p = aGrafica(e);
        return Math.hypot(p[0] - C, p[1] - C) <= R_ARO;
    };
    const resumen = () => {
        const ps = [...punteros.values()];
        if (ps.length === 1) return { c: ps[0], d: 1, a: 0, n: 1 };
        const [p, q] = ps;
        return { c: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], d: Math.hypot(q[0] - p[0], q[1] - p[1]), a: Math.atan2(q[1] - p[1], q[0] - p[0]), n: 2 };
    };
    lienzo.addEventListener('pointerdown', (e) => {
        if (punteros.size >= 2 || !sobreCirculo(e)) return;
        lienzo.setPointerCapture(e.pointerId);
        if (!punteros.size) recordar();
        punteros.set(e.pointerId, aGrafica(e));
        previo = resumen();
        lienzo.classList.add('agarrado');
    });
    lienzo.addEventListener('pointermove', (e) => {
        if (!punteros.has(e.pointerId)) return;
        punteros.set(e.pointerId, aGrafica(e));
        const ahora = resumen();
        if (previo && previo.n === ahora.n) {
            const s = ahora.n === 2 && previo.d > 0 ? ahora.d / previo.d : 1;
            const th = ahora.n === 2 ? ahora.a - previo.a : 0;
            jug().A = mul(op(previo.c, s, th, ahora.c[0] - previo.c[0], ahora.c[1] - previo.c[1]), jug().A);
            cambio();
        }
        previo = ahora;
    });
    const soltar = (e) => {
        punteros.delete(e.pointerId);
        previo = punteros.size ? resumen() : null;
        if (!punteros.size) lienzo.classList.remove('agarrado');
    };
    lienzo.addEventListener('pointerup', soltar);
    lienzo.addEventListener('pointercancel', soltar);
    // Pellizcar el trackpad (Chrome y Firefox lo mandan como rueda con Ctrl): agranda. Deslizar con dos dedos mueve la página.
    let ruedaQuieta = 0;
    lienzo.addEventListener(
        'wheel',
        (e) => {
            if (!e.ctrlKey || !sobreCirculo(e)) return;
            e.preventDefault();
            if (Date.now() - ruedaQuieta > 400) recordar();
            ruedaQuieta = Date.now();
            jug().A = mul(op(aGrafica(e), Math.exp(-e.deltaY * 0.01), 0, 0, 0), jug().A);
            cambio();
        },
        { passive: false }
    );
    // Safari en la Mac: pellizcar y girar con dos dedos en el trackpad.
    let gesto = null;
    lienzo.addEventListener('gesturestart', (e) => {
        if (punteros.size || !sobreCirculo(e)) return;
        e.preventDefault();
        recordar();
        gesto = { s: 1, r: 0 };
    });
    lienzo.addEventListener('gesturechange', (e) => {
        if (!gesto || punteros.size) return;
        e.preventDefault();
        jug().A = mul(op(aGrafica(e), e.scale / gesto.s, ((e.rotation - gesto.r) * Math.PI) / 180, 0, 0), jug().A);
        gesto = { s: e.scale, r: e.rotation };
        cambio();
    });
    lienzo.addEventListener('gestureend', () => (gesto = null));

    // Los botones ↺ ↻ − +: de a medio grado y de a 1 %; apretados, siguen solos.
    const CENTRO = [C, 1350];
    const PASO_GIRO = (0.5 * Math.PI) / 180;
    const PASO_TAM = 1.01;
    ajustarConTecla = (s, th, dx = 0, dy = 0) => {
        jug().A = mul(op(CENTRO, s, th, dx, dy), jug().A);
        cambio();
    };
    recordarConTecla = recordar;
    const HACER = { izq: [1, -PASO_GIRO], der: [1, PASO_GIRO], menos: [1 / PASO_TAM, 0], mas: [PASO_TAM, 0] };
    for (const b of app.querySelectorAll('[data-gesto]')) {
        const [s, th] = HACER[b.dataset.gesto];
        let espera = 0;
        let rep = 0;
        const parar = () => {
            clearTimeout(espera);
            clearInterval(rep);
            espera = rep = 0;
        };
        b.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            parar();
            recordar();
            ajustarConTecla(s, th);
            espera = setTimeout(() => (rep = setInterval(() => (b.isConnected ? ajustarConTecla(s, th) : parar()), 50)), 350);
        });
        for (const x of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(x, parar);
        b.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault();
            recordar();
            ajustarConTecla(s, th);
        });
    }

    // «Luz y color»: se elige cuál y se mueve; doble clic en la barra lo deja en 0. Cada movida se puede deshacer.
    const deslizador = document.getElementById('taller-luz-valor');
    let moviendoLuz = false;
    const ponerLuz = (v) => {
        jug().luz = luzLimpia({ ...(jug().luz ?? {}), [ajusteLuz]: v });
        guardarCambio(jug());
        pintar();
    };
    deslizador.oninput = () => {
        if (!moviendoLuz) recordar();
        moviendoLuz = true;
        ponerLuz(Math.abs(Number(deslizador.value)) <= 2 ? 0 : Number(deslizador.value));
    };
    deslizador.onchange = () => (moviendoLuz = false);
    deslizador.ondblclick = () => {
        recordar();
        ponerLuz(0);
    };
    for (const b of app.querySelectorAll('[data-luz]')) b.onclick = () => {
        ajusteLuz = b.dataset.luz;
        pintar();
    };
    app.querySelector('[data-luz-cero]').onclick = () => {
        recordar();
        jug().luz = null;
        guardarCambio(jug());
        pintar();
    };
    const luzTodos = app.querySelector('[data-luz-todos]');
    if (luzTodos) luzTodos.onclick = () => {
        const luz = jug().luz;
        if (!confirm(luz ? `¿Poner esta luz en los ${tanda.length} de la tanda? Reemplaza la que tenga cada uno.` : `¿Sacarle los ajustes de luz a los ${tanda.length} de la tanda?`)) return;
        const ids = new Set(tanda.map((j) => j.id));
        for (const j of tanda) {
            pilaDe(j).push(estadoDe(j));
            rehacerDe(j).length = 0;
            j.luz = luz ? { ...luz } : null;
        }
        clearTimeout(guardarLuego);
        guardarJugadores(leerJugadores().map((x) => (ids.has(x.id) ? { ...x, A: tanda.find((j) => j.id === x.id).A, luz } : x)));
        armados = null;
        pintarMinis(contTanda, tanda);
        pintar();
    };

    document.getElementById('taller-guias').onclick = () => {
        conGuias = !conGuias;
        pintar();
    };
    const deshacer = () => {
        const p = pilaDe(jug());
        if (!p.length) return;
        rehacerDe(jug()).push(estadoDe(jug()));
        Object.assign(jug(), p.pop());
        cambio();
    };
    const rehacer = () => {
        const r = rehacerDe(jug());
        if (!r.length) return;
        pilaDe(jug()).push(estadoDe(jug()));
        Object.assign(jug(), r.pop());
        cambio();
    };
    document.getElementById('taller-deshacer').onclick = deshacer;
    deshacerConTecla = (atras) => (atras ? deshacer() : rehacer());
    // «Automática»: vuelve a como la dejó la automática; si entró sin ella (de antes, o sin cara), la corre ahora.
    document.getElementById('taller-cero').onclick = async () => {
        const j = jug();
        if (j.auto) {
            recordar();
            j.A = j.A0.slice();
            return cambio();
        }
        const b = document.getElementById('taller-cero');
        automaticaCorriendo = true;
        b.disabled = true;
        b.textContent = 'Acomodando…';
        let A = null;
        try {
            const blob = await fotoComoImagen(claveFoto(j.id));
            if (blob) A = await encuadreAutomatico(await cargarImagen(blob), j.w, j.h);
        } catch {
            A = null;
        }
        automaticaCorriendo = false;
        if (!b.isConnected) return;
        b.textContent = 'Automática';
        if (!A) {
            pintar();
            return alert('La automática no encontró la cara en esta foto: acomodala a mano.');
        }
        recordar();
        j.A0 = limitar(A, j.w, j.h);
        j.A = j.A0.slice();
        j.auto = true;
        clearTimeout(guardarLuego);
        guardarJugadores(leerJugadores().map((x) => (x.id === j.id ? { ...x, A: j.A, A0: j.A0, auto: true } : x)));
        pintar();
    };
    document.getElementById('taller-listo').onclick = () => {
        jug().hecha = true;
        guardarCambio(jug());
        if (prestada) return (location.hash = prestada.volver);
        const sig = tanda.findIndex((x, i) => i > actual && !x.hecha);
        const otro = tanda.findIndex((x) => !x.hecha);
        if (sig < 0 && otro < 0) {
            clearTimeout(guardarLuego);
            guardarJugadores(leerJugadores().map((x) => (x.id === jug().id ? { ...x, A: jug().A, hecha: true } : x)));
            location.hash = '#/taller/tanda';
            return;
        }
        actual = sig >= 0 ? sig : otro;
        cargarActual();
        pintar();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    app.onclick = (e) => {
        const b = e.target.closest('[data-jugador]');
        if (b) {
            const i = tanda.findIndex((x) => x.id === b.dataset.jugador);
            if (i >= 0 && i !== actual) {
                actual = i;
                cargarActual();
                pintar();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
            return;
        }
        if (e.target.closest('[data-ir-tanda]')) {
            clearTimeout(guardarLuego);
            guardarJugadores(leerJugadores().map((x) => (x.id === jug().id ? { ...x, A: jug().A, hecha: jug().hecha } : x)));
            location.hash = '#/taller/tanda';
            return;
        }
        if (e.target.closest('[data-datos]')) cambiarDatos(jug(), () => pantallaAjustar());
        // Borrar el que está abierto (PF, 19/12/2026: «si quiero borrar una gráfica, ¿cómo hago?»): a la papelera.
        if (e.target.closest('[data-duplicar]')) {
            duplicarJugador(jug())
                .then((copia) => {
                    actual = Math.max(0, tandaActual().findIndex((x) => x.id === copia.id));
                    pantallaAjustar();
                    cambiarDatos(tandaActual()[actual], () => pantallaAjustar());
                })
                .catch((err) => alert(err?.message || 'No se pudo duplicar.'));
            return;
        }
        if (e.target.closest('[data-borrar-aca]') && confirm(`¿Borrar «${jug().nombre}» de la biblioteca? Va a la papelera: lo podés recuperar.`)) borrarConAviso(jug());
    };
    pintarAjustar = pintar;
    cargarActual();
    pintar();
}
let pintarAjustar = null;
let automaticaCorriendo = false;
addEventListener('resize', () => pintarAjustar?.());
// Las flechas del teclado mueven, [ y ] giran, + y − agrandan (solo en Ajustar y fuera de los campos de texto).
let ajustarConTecla = null;
let recordarConTecla = null;
let deshacerConTecla = null;
let teclaQuieta = 0;
addEventListener('keydown', (e) => {
    if (!location.hash.startsWith('#/taller/ajustar') || !ajustarConTecla || document.querySelector('.hoja-fondo')) return;
    if (e.target.closest?.('input:not([type="range"]), select, textarea')) return;
    // ⌘Z deshace y ⌘⇧Z rehace (en Windows, Ctrl+Z y Ctrl+Shift+Z o Ctrl+Y).
    const tecla = e.key.toLowerCase();
    if ((e.metaKey || e.ctrlKey) && (tecla === 'z' || (tecla === 'y' && e.ctrlKey))) {
        e.preventDefault();
        return deshacerConTecla?.(tecla === 'z' && !e.shiftKey);
    }
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input')) return; // en la barra de luz, las flechas mueven la barra
    const m = e.shiftKey ? 40 : 8;
    const mover = { ArrowLeft: [-m, 0], ArrowRight: [m, 0], ArrowUp: [0, -m], ArrowDown: [0, m] }[e.key];
    const g = (0.5 * Math.PI) / 180;
    const otra = { '[': [1, -g], ']': [1, g], '-': [1 / 1.01, 0], '+': [1.01, 0], '=': [1.01, 0] }[e.key];
    if (!mover && !otra) return;
    e.preventDefault();
    if (Date.now() - teclaQuieta > 500) recordarConTecla?.();
    teclaQuieta = Date.now();
    if (mover) ajustarConTecla(1, 0, mover[0], mover[1]);
    else ajustarConTecla(otra[0], otra[1]);
});

// Borrar un jugador de la biblioteca (va a la papelera, y el aviso deja deshacerlo).
function borrarConAviso(j) {
    borrarJugador(j).then((item) => {
        avisarBorrado(`Se borró «${j.nombre}»`, async () => {
            const porque = await recuperarItem(item.id);
            if (!porque) {
                guardarTanda([...leerTanda(), j.id]);
                if (location.hash.startsWith('#/taller')) pantallaTaller(app, location.hash.replace(/^#\/?/, '').split('/'));
            }
            return porque;
        });
        actual = 0;
        if (tandaActual().length) pantallaAjustar();
        else location.hash = '#/taller';
    });
}
// ---------- Editar: el nombre, el país y el aro ----------
// El borrador de la hoja (se guarda con «Guardar»): `todos` es para «El aro de todos» de la tanda (sin nombre ni país).
const aroDeBorrador = (b) => (b.colores ? aroLimpio(b.aro) : null);
function htmlAro(b, todos) {
    const a = b.aro;
    return `<div class="taller-aro-modo" role="radiogroup" aria-label="El aro">
    <button type="button" class="chip${b.colores ? '' : ' activo'}" role="radio" aria-checked="${!b.colores}" data-modo="pais">${todos ? 'La bandera de cada uno' : 'Bandera del país'}</button>
    <button type="button" class="chip${b.colores ? ' activo' : ''}" role="radio" aria-checked="${b.colores}" data-modo="colores">Colores del equipo</button>
  </div>
  <div class="taller-aro-vista"><span class="taller-aro-muestra"><canvas id="taller-aro-grueso" aria-hidden="true"></canvas><canvas id="taller-aro-muestra" aria-label="Cómo queda"></canvas></span>${b.colores ? `<div class="taller-aro-campos">
    <label class="taller-campo"><span>Equipo (si querés)</span><input type="text" id="taller-aro-nombre" value="${esc(a.nombre)}" placeholder="Racing" maxlength="40" autocomplete="off"></label>
    <div class="taller-aro-colores">${a.colores.map((c, i) => `<input type="color" data-aro-color="${i}" value="${c.toLowerCase()}" aria-label="Color ${i + 1}">`).join('')}${a.colores.length > 1 ? '<button type="button" class="chip" data-aro-menos aria-label="Un color menos">−</button>' : ''}${a.colores.length < 3 ? '<button type="button" class="chip" data-aro-mas>+ Color</button>' : ''}</div>
  </div>` : ''}</div>
  ${b.colores ? `<div class="taller-equipos" role="group" aria-label="Equipos">${EQUIPOS_ARO.map((q, i) => `<button type="button" class="chip${a.nombre === q.nombre ? ' activo' : ''}" data-equipo-aro="${i}"><canvas width="40" height="40" aria-hidden="true"></canvas>${esc(q.nombre)}</button>`).join('')}</div>
  <div class="taller-aro-dibujos" role="radiogroup" aria-label="Cómo se pinta">${DIBUJOS_ARO.map(([k, t]) => `<button type="button" class="chip${a.dibujo === k ? ' activo' : ''}" role="radio" aria-checked="${a.dibujo === k}" data-aro-dibujo="${k}">${t}</button>`).join('')}</div>
  ${a.dibujo === 'banda' ? `<div class="taller-aro-dibujos" role="radiogroup" aria-label="Hacia dónde va la banda"><button type="button" class="chip${a.sentido !== 'sube' ? ' activo' : ''}" role="radio" aria-checked="${a.sentido !== 'sube'}" data-aro-sentido="baja">↘ Baja</button><button type="button" class="chip${a.sentido === 'sube' ? ' activo' : ''}" role="radio" aria-checked="${a.sentido === 'sube'}" data-aro-sentido="sube">↗ Sube</button></div>` : ''}
  ${a.dibujo === 'franjas' ? `<label class="taller-campo taller-aro-cantidad"><span>Franjas: <b>${franjasDe(a)}</b></span><input type="range" min="2" max="${FRANJAS_MAX}" step="1" value="${franjasDe(a)}" data-aro-franjas></label>` : ''}
  ${['bastones', 'salvavidas'].includes(a.dibujo) ? `<label class="taller-campo taller-aro-cantidad"><span>${a.dibujo === 'bastones' ? 'Bastones' : 'Pedazos de cada color'}: <b>${a.cantidad}</b></span><input type="range" min="4" max="24" step="1" value="${a.cantidad}" data-aro-cantidad></label>` : ''}` : ''}`;
}
// `subida`: la foto todavía no está en la biblioteca (pantalla «Subir fotos»): sin «Borrar» y, si hay varias, con
// «Poner en todas» (guardarTodas).
function hojaDatos({ titulo, j, b, todos, subida, guardarTodas, guardar, despues }) {
    // La muestra: la gráfica chica y, alrededor, el aro bien grueso (en la gráfica es finito y no se llegan a ver los
    // colores en chiquito).
    const muestra = () => {
        const cv = document.getElementById('taller-aro-muestra');
        const grueso = document.getElementById('taller-aro-grueso');
        if (!cv || !grueso) return;
        for (const chip of document.querySelectorAll('[data-equipo-aro]')) pintarDibujoAro(chip.querySelector('canvas').getContext('2d'), aroLimpio(EQUIPOS_ARO[+chip.dataset.equipoAro]), 20, 20, 0, 20);
        const x = { ...j, pais: b.pais, aro: aroDeBorrador(b) };
        dibujar(cv, x, null, false);
        vistaDe(j).then((v) => cv.isConnected && dibujar(cv, { ...j, pais: b.pais, aro: aroDeBorrador(b) }, v, false));
        const px = Math.round(grueso.clientWidth * (window.devicePixelRatio || 1));
        if (!px) return;
        grueso.width = grueso.height = px;
        const c = grueso.getContext('2d');
        c.clearRect(0, 0, px, px);
        if (x.aro) pintarDibujoAro(c, x.aro, px / 2, px / 2, px / 2 - px * 0.09, px / 2);
        else coloresDe(x.pais, 360).then((lista) => {
            const ancho = px * 0.09;
            c.lineWidth = ancho;
            lista.forEach((color, i) => {
                c.strokeStyle = color;
                c.beginPath();
                c.arc(px / 2, px / 2, px / 2 - ancho / 2, (i / lista.length) * 2 * Math.PI, ((i + 2) / lista.length) * 2 * Math.PI);
                c.stroke();
            });
        });
    };
    abrirHoja(app, {
        armar: () => ({
            titulo,
            cuerpo: `${todos ? '' : `<label class="taller-campo"><span>Nombre</span><input type="text" id="taller-nombre" value="${esc(b.nombre)}" maxlength="60" autocomplete="off"></label>
  <label class="taller-campo"><span>${b.colores ? 'País (para la ficha y «El mejor, por país»)' : 'País del aro'}</span><select id="taller-pais-elegir"><option value=""${b.pais ? '' : ' selected'}>Sin bandera</option>${BANDERAS.map((p) => `<option${p === b.pais ? ' selected' : ''}>${esc(p)}</option>`).join('')}</select></label>`}
  ${htmlAro(b, todos)}
  <button type="button" class="boton hoja-listo" data-guardar>${todos ? 'Poner en todos' : 'Guardar'}</button>
  ${guardarTodas ? '<button type="button" class="boton gris" data-guardar-todas>Poner este aro en todas</button>' : ''}
  ${todos || subida ? '' : '<button type="button" class="ronda-texto rojo" data-borrar>Borrar de la biblioteca</button>'}`
        }),
        tocar: (e) => {
            const t = e.target;
            const modo = t.closest('[data-modo]')?.dataset.modo;
            if (modo) b.colores = modo === 'colores';
            else if (t.closest('[data-aro-mas]')) b.aro.colores.push(b.aro.colores.length === 1 ? '#FFFFFF' : '#0B0B0B');
            else if (t.closest('[data-aro-menos]')) b.aro.colores.pop();
            else if (t.closest('[data-aro-dibujo]')) b.aro.dibujo = t.closest('[data-aro-dibujo]').dataset.aroDibujo;
            else if (t.closest('[data-aro-sentido]')) b.aro.sentido = t.closest('[data-aro-sentido]').dataset.aroSentido;
            else if (t.closest('[data-equipo-aro]')) {
                const q = EQUIPOS_ARO[+t.closest('[data-equipo-aro]').dataset.equipoAro];
                b.aro = { cantidad: 8, sentido: 'baja', ...q, colores: [...q.colores] };
            } else if (t.closest('[data-guardar-todas]')) return guardarTodas();
            else if (t.closest('[data-guardar]')) return guardar();
            else if (t.closest('[data-borrar]')) {
                cerrarHoja();
                return borrarConAviso(j);
            } else return;
            requestAnimationFrame(muestra);
            return 'pintar';
        },
        alCerrar: despues
    });
    // Lo que se escribe o se elige va al borrador, y la muestra cambia en el momento.
    const fondo = document.querySelector('.hoja-fondo');
    const leer = (e) => {
        const t = e.target;
        if (t.id === 'taller-nombre') b.nombre = t.value;
        else if (t.id === 'taller-pais-elegir') b.pais = t.value;
        else if (t.id === 'taller-aro-nombre') b.aro.nombre = t.value;
        else if (t.dataset.aroColor !== undefined) b.aro.colores[+t.dataset.aroColor] = t.value.toUpperCase();
        else if (t.dataset.aroFranjas !== undefined) {
            b.aro.franjas = +t.value;
            t.value = franjasDe(b.aro);
            const rotulo = t.previousElementSibling?.querySelector('b');
            if (rotulo) rotulo.textContent = t.value;
        } else if (t.dataset.aroCantidad !== undefined) {
            b.aro.cantidad = +t.value;
            const rotulo = t.previousElementSibling?.querySelector('b');
            if (rotulo) rotulo.textContent = t.value;
        } else return;
        muestra();
    };
    fondo?.addEventListener('input', leer);
    fondo?.addEventListener('change', leer);
    requestAnimationFrame(muestra);
}
const borradorDe = (j) => ({ nombre: j.nombre, pais: j.pais, colores: Boolean(j.aro), aro: j.aro ? { ...j.aro, colores: [...j.aro.colores] } : { colores: ['#75AADB', '#FFFFFF'], dibujo: 'mitades', cantidad: 8, sentido: 'baja', nombre: '' } });
// El aro de una foto antes de guardarla, en «Subir fotos» (PF, 21/12/2026: ahí solo se podía elegir el país). La muestra
// usa la foto elegida, llenando el círculo; la automática la acomoda después, al guardar.
async function aroDeSubida(s) {
    const img = await cargarImagen(s.archivo).catch(() => null);
    if (!img || !porSubir.includes(s)) return;
    const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    const { cv, f } = achicada(img, LADO_VISTA);
    const A = encuadreInicial(w, h);
    const j = { id: 'subida', nombre: s.nombre, pais: s.pais, aro: s.aro ?? null, w, h, A, A0: A };
    vistas.set('subida', Promise.resolve({ vista: cv, f }));
    const b = { ...borradorDe(j), colores: true };
    const aplicar = () => {
        s.nombre = b.nombre;
        s.pais = b.pais;
        s.aro = aroDeBorrador(b);
        return 'cerrar';
    };
    hojaDatos({
        titulo: s.nombre.trim() || 'El aro',
        j,
        b,
        subida: true,
        guardar: aplicar,
        guardarTodas: porSubir.length > 1 ? () => {
            aplicar();
            for (const x of porSubir) x.aro = s.aro ? { ...s.aro, colores: [...s.aro.colores] } : null;
            return 'cerrar';
        } : null,
        despues: () => {
            vistas.delete('subida');
            pantallaSubir();
        }
    });
}
// Cambiar el nombre, el país o el aro, o borrarlo de la biblioteca.
function cambiarDatos(j, despues) {
    const b = borradorDe(j);
    hojaDatos({
        titulo: j.nombre,
        j,
        b,
        despues,
        guardar: () => {
            const nombre = b.nombre.trim();
            if (!nombre) return document.getElementById('taller-nombre')?.classList.add('falta');
            j.nombre = nombre;
            j.pais = b.pais;
            j.aro = aroDeBorrador(b);
            clearTimeout(guardarLuego);
            guardarJugadores(leerJugadores().map((x) => (x.id === j.id ? { ...x, nombre: j.nombre, pais: j.pais, aro: j.aro, A: j.A } : x)));
            return 'cerrar';
        }
    });
    setTimeout(() => document.getElementById('taller-nombre')?.focus(), 50);
}
// El aro de toda la tanda de una vez (PF, 19/12/2026: «una tanda de jugadores del mismo club»).
function aroDeTodos(tanda, despues) {
    const conAro = tanda.find((j) => j.aro);
    const b = borradorDe(conAro ?? tanda[0]);
    hojaDatos({
        titulo: `El aro de ${tanda.length === 1 ? 'la tanda' : `los ${tanda.length}`}`,
        j: tanda[0],
        b,
        todos: true,
        despues,
        guardar: () => {
            const aro = aroDeBorrador(b);
            const ids = new Set(tanda.map((j) => j.id));
            for (const j of tanda) j.aro = aro;
            guardarJugadores(leerJugadores().map((x) => (ids.has(x.id) ? { ...x, aro } : x)));
            armados = null;
            return 'cerrar';
        }
    });
}
// Duplicar un jugador (PF, 19/12/2026: el mismo con la bandera y con los colores de su club): la misma foto y el mismo
// ajuste, con «2» en el nombre; queda al lado en la tanda y se abre para cambiarle el aro.
async function duplicarJugador(j) {
    const blob = await fotoComoImagen(claveFoto(j.id));
    if (!blob) throw new Error('No está la foto.');
    const lista = leerJugadores();
    const base = j.nombre.replace(/\s+\d+$/, '');
    let n = 2;
    while (lista.some((x) => sinTildes(x.nombre) === sinTildes(`${base} ${n}`))) n++;
    const copia = { ...j, id: nuevoId(), nombre: `${base} ${n}`, A: j.A.slice(), A0: j.A0.slice(), fecha: horaDe(j) + 1 }; // en la misma tanda, al lado del original
    await guardarFoto(claveFoto(copia.id), blob, { nombre: copia.nombre, fecha: Date.now() });
    const pos = lista.findIndex((x) => x.id === j.id);
    lista.splice(pos + 1, 0, copia);
    guardarJugadores(lista);
    const tanda = leerTanda();
    const enTanda = tanda.indexOf(j.id);
    tanda.splice(enTanda < 0 ? tanda.length : enTanda + 1, 0, copia.id);
    guardarTanda(tanda);
    return copia;
}

// ---------- La tanda y guardar los PNG ----------
let armados = null; // { archivos, lado, ids }: los PNG ya armados, esperando el toque para guardarlos
function pantallaTanda() {
    const tanda = tandaActual();
    if (!tanda.length) return (location.hash = '#/taller');
    const listos = tanda.filter((j) => j.hecha).length;
    if (armados && armados.ids.join() !== tanda.map((j) => j.id).join()) armados = null;
    app.innerHTML = `
<section class="pagina taller taller-pagina-tanda">
  <div class="arriba"><a class="volver" href="#/taller/ajustar">${flecha} Ajustar</a><p class="marca">PF CANCHA</p></div>
  <h1 class="titulo">La tanda</h1>
  <p class="bajada">${listos} de ${tanda.length} ${tanda.length === 1 ? 'listo' : 'listos'}. Así se ven juntos: tocá uno para volver a ajustarlo.</p>
  <div class="taller-grilla" id="taller-tanda">${htmlMinis(tanda, { hechas: true })}</div>
  <div class="taller-guardar">
  <section class="taller-caja">
    <div class="taller-caja-cabeza"><div><h2>El aro</h2><p>${tanda.some((j) => j.aro) ? `${tanda.filter((j) => j.aro).length} de ${tanda.length} con los colores del equipo` : 'Cada uno con la bandera de su país'}</p></div><button type="button" class="taller-caja-boton" id="taller-aro-todos">Cambiar el de todos</button></div>
  </section>
  <section class="taller-caja">
    <div class="taller-caja-cabeza"><div><h2>Usar en un juego</h2><p>Directo al paso 1, sin guardar ni subir nada</p></div><button type="button" class="taller-caja-boton" id="taller-usar">Elegir el juego</button></div>
  </section>
  <section class="taller-caja">
    <div class="taller-caja-cabeza"><div><h2>Guardar los PNG</h2><p>Fondo transparente y el nombre de cada jugador. En el iPhone, «Guardar en Archivos».</p></div></div>
    <div class="taller-botones taller-lado" role="group" aria-label="Tamaño">
      <button type="button" data-lado="3375" class="${(armados?.lado ?? ladoElegido) === 3375 ? 'activo' : ''}">3375 · como Canva</button>
      <button type="button" data-lado="1200" class="${(armados?.lado ?? ladoElegido) === 1200 ? 'activo' : ''}">1200 · liviana</button>
    </div>
    <button type="button" class="boton taller-guardar-png" id="taller-png">${armados ? `Guardar ${armados.archivos.length === 1 ? 'el PNG' : `los ${armados.archivos.length}`} (${tamano(armados.archivos.reduce((t, f) => t + f.size, 0))})` : `Armar ${tanda.length === 1 ? 'el PNG' : `los ${tanda.length} PNG`}`}</button>
    <p class="nota" id="taller-nota" hidden></p>
  </section>
  <a class="taller-volver" href="#/taller">${flecha} Volver a la biblioteca</a>
  </div>
</section>`;
    pintarMinis(document.getElementById('taller-tanda'), tanda);
    const decir = notaEn('taller-nota');
    app.onclick = async (e) => {
        const b = e.target.closest('[data-jugador]');
        if (b) {
            actual = Math.max(0, tanda.findIndex((x) => x.id === b.dataset.jugador));
            location.hash = '#/taller/ajustar';
            return;
        }
        const lado = e.target.closest('[data-lado]')?.dataset.lado;
        if (lado) {
            ladoElegido = +lado;
            armados = null;
            return pantallaTanda();
        }
        if (e.target.closest('#taller-usar')) return elegirJuego(tanda, e.target.closest('#taller-usar'), decir);
        if (e.target.closest('#taller-aro-todos')) return aroDeTodos(tanda, () => pantallaTanda());
        const boton = e.target.closest('#taller-png');
        if (!boton || boton.disabled) return;
        if (armados) return guardarArmados(decir);
        boton.disabled = true;
        const archivos = [];
        try {
            for (let i = 0; i < tanda.length; i++) {
                boton.textContent = `Armando ${i + 1} de ${tanda.length}…`;
                const png = await armarPNG(tanda[i], ladoElegido);
                archivos.push(new File([png], nombrePNG(tanda[i].nombre), { type: 'image/png' }));
            }
        } catch (err) {
            boton.disabled = false;
            boton.textContent = 'Armar los PNG';
            return decir(err?.message || 'No se pudieron armar los PNG.', true);
        }
        armados = { archivos, lado: ladoElegido, ids: tanda.map((j) => j.id) };
        if (!location.hash.startsWith('#/taller/tanda')) return;
        pantallaTanda();
        decir(`Listos. Tocá «Guardar» para ${matchMedia('(pointer: fine)').matches ? 'bajarlos a Descargas' : 'abrir el menú de compartir'}.`);
    };
}
let ladoElegido = 3375;

// ---------- Usar en un juego ----------
// Los juegos que usan este círculo. Las gráficas entran por el «+ Subir» de su paso 1 (recibirDelTaller, en
// js/categorias.js), con el nombre que espera cada uno: el del jugador, o en «El mejor, por país», el país y «-si»
// (Brasil-si.png; si hay dos del mismo país, Brasil-si2.png, hasta 4). Van en 1400, que es lo que guardan.
// «Mano a mano» y «Calificá del 1 al 10» no pasan por ahí: la tanda se suma, en orden, a una edición nueva o a una que ya
// está (js/duelos.js y js/calificar.js).
const JUEGOS = [
    { id: 'duelos', nombre: 'Mano a mano', detalle: 'Los suma en orden a una edición, con su nombre.', ediciones: edicionesDeDuelos, llevar: llevarADuelos },
    { id: 'calificar', nombre: 'Calificá del 1 al 10', detalle: 'Los suma en orden a una edición, con su nombre.', ediciones: edicionesDeCalificar, llevar: llevarACalificar },
    { id: 'cuenta', nombre: '5, 4, 3, 2, 1', detalle: 'Los suma en orden a los círculos libres de una edición, con su nombre.', ediciones: edicionesDeCuenta, llevar: llevarACuenta },
    { id: 'lic', nombre: 'Leyenda, Ídolo, Crack', href: '#/categorias/jugadores', detalle: 'Con el nombre del jugador.' },
    { id: 'pais', nombre: 'Grilla · El mejor, por país', href: '#/grilla/pais', detalle: 'Como el jugador que nombró para su país (Brasil-si).' },
    { id: 'mejor', nombre: 'Mejor o peor', href: '#/escala/mejor', detalle: 'Con el nombre del jugador.' },
    { id: 'piramide', nombre: 'Pirámide', href: '#/piramide', detalle: 'Con el nombre del jugador.' }
];
export function nombresParaJuego(id, tanda) {
    if (id !== 'pais') return { van: tanda.map((j) => ({ j, nombre: j.nombre })), quedan: [] };
    const van = [];
    const quedan = [];
    const cuantos = {};
    for (const j of tanda) {
        if (!j.pais) {
            quedan.push(`${j.nombre} (sin país)`);
            continue;
        }
        const n = (cuantos[j.pais] = (cuantos[j.pais] ?? 0) + 1);
        if (n > 4) quedan.push(`${j.nombre} (ya hay 4 de ${j.pais})`);
        else van.push({ j, nombre: `${j.pais}-si${n > 1 ? n : ''}` });
    }
    return { van, quedan };
}
function elegirJuego(tanda, boton, decir) {
    abrirHoja(app, {
        armar: () => ({ titulo: 'Usar en un juego', cuerpo: JUEGOS.map((x) => opcion(`data-juego="${x.id}"`, x.nombre, x.detalle, false)).join('') }),
        tocar: (e) => {
            const id = e.target.closest('[data-juego]')?.dataset.juego;
            if (!id) return;
            cerrarHoja();
            const juego = JUEGOS.find((x) => x.id === id);
            if (juego.llevar) return elegirEdicionDe(juego, tanda, boton, decir);
            mandarAlJuego(juego, tanda, boton, decir);
        }
    });
}
// Con alguna edición armada, primero se elige a cuál; si no, van derecho a una nueva.
function elegirEdicionDe(juego, tanda, boton, decir) {
    const lista = juego.ediciones();
    if (!lista.length) return mandarAEdicion(juego, null, tanda, boton, decir);
    abrirHoja(app, {
        armar: () => ({ titulo: `¿A qué ${juego.nombre}?`, cuerpo: opcion('data-edicion=""', 'Una edición nueva', `Con ${tanda.length === 1 ? 'este jugador' : `estos ${tanda.length}`}.`, false) + lista.map((ed) => opcion(`data-edicion="${esc(ed.id)}"`, ed.nombre, ed.jugadores ? `Tiene ${ed.jugadores}: se suman al final los que no están.` : 'Todavía sin jugadores.', false)).join('') }),
        tocar: (e) => {
            const b = e.target.closest('[data-edicion]');
            if (!b) return;
            cerrarHoja();
            mandarAEdicion(juego, b.dataset.edicion || null, tanda, boton, decir);
        }
    });
}
async function mandarAEdicion(juego, edId, tanda, boton, decir) {
    boton.disabled = true;
    try {
        const ir = await juego.llevar(edId, tanda, (i, n) => (boton.textContent = `Armando ${i} de ${n}…`));
        if (ir) return (location.hash = ir);
    } catch (err) {
        decir(err?.message || 'No se pudieron armar las gráficas.', true);
    }
    boton.disabled = false;
    boton.textContent = 'Elegir el juego';
}
async function mandarAlJuego(juego, tanda, boton, decir) {
    const { van, quedan } = nombresParaJuego(juego.id, tanda);
    if (!van.length) return decir(`Ninguno tiene país: en «El mejor, por país» van con el nombre del país. Elegilo en Ajustar › «Cambiar nombre o país».`, true);
    if (quedan.length && !confirm(`No van: ${quedan.join(', ')}. ¿Sigo con los otros ${van.length}?`)) return;
    boton.disabled = true;
    const archivos = [];
    try {
        for (let i = 0; i < van.length; i++) {
            boton.textContent = `Armando ${i + 1} de ${van.length}…`;
            archivos.push(new File([await armarPNG(van[i].j, 1400)], `${van[i].nombre}.png`, { type: 'image/png' }));
        }
    } catch (err) {
        boton.disabled = false;
        boton.textContent = 'Elegir el juego';
        return decir(err?.message || 'No se pudieron armar las gráficas.', true);
    }
    recibirDelTaller(archivos);
    location.hash = juego.href;
}
// En el celular, el menú de compartir con todos juntos (el iPhone pide que sea enseguida de un toque: por eso primero se
// arman y después se toca «Guardar»); en la compu, a Descargas, uno atrás de otro.
function guardarArmados(decir) {
    const { archivos } = armados;
    const enCompu = matchMedia('(pointer: fine)').matches;
    const peso = tamano(archivos.reduce((t, f) => t + f.size, 0));
    if (!enCompu && puedeCompartirVarios(archivos)) {
        navigator.share({ files: archivos }).then(
            () => decir(`Listo: ${archivos.length === 1 ? 'el PNG' : `los ${archivos.length} PNG`} (${peso}).`),
            (e) => {
                if (e?.name === 'AbortError') return;
                bajarTodos(archivos);
                decir(`Quedaron en Archivos › Descargas (${peso}).`);
            }
        );
        return;
    }
    bajarTodos(archivos);
    decir(`Listo: ${archivos.length === 1 ? 'quedó' : `quedaron los ${archivos.length}`} en Descargas (${peso}).${enCompu && archivos.length > 1 ? ' Si el navegador pregunta si dejás bajar varios archivos, decile que sí.' : ''}`);
}
function puedeCompartirVarios(archivos) {
    try {
        return !!navigator.canShare?.({ files: archivos });
    } catch {
        return archivos.length === 1 && puedeCompartir(archivos[0]);
    }
}
function bajarTodos(archivos) {
    archivos.forEach((f, i) => setTimeout(() => bajarArchivo(f), i * 400));
}

// ---------- Compartir y recibir la biblioteca ----------
// Un archivo .json con todos los jugadores: { formato, version, fecha, jugadores: [{ nombre, pais, w, h, A, A0, hecha, foto }] },
// con la foto original como data:image/…. Recibir suma: no borra ninguno, y si llega uno que ya está (el mismo nombre),
// pregunta una vez «Reemplazar» o «Dejar las mías».
let preparada = null; // el archivo armado, esperando el toque (el iPhone solo deja compartir enseguida de un toque)
async function compartirBiblioteca(boton, decir) {
    if (preparada) {
        const archivo = preparada;
        preparada = null;
        boton.textContent = 'Compartir biblioteca';
        return entregar(archivo, decir, { que: 'la biblioteca', donde: 'Taller de gráficas › «Recibir biblioteca»' });
    }
    const todos = leerJugadores();
    boton.disabled = true;
    try {
        const jugadores = [];
        for (let i = 0; i < todos.length; i++) {
            boton.textContent = `Preparando ${i + 1} de ${todos.length}…`;
            const blob = await fotoComoImagen(claveFoto(todos[i].id));
            if (!blob) continue;
            const { nombre, pais, w, h, A, A0, hecha, auto, aro, luz } = todos[i];
            jugadores.push({ nombre, pais, w, h, A, A0, hecha: !!hecha, auto: !!auto, ...(aro ? { aro } : {}), ...(luz ? { luz } : {}), foto: await fotoComoTexto(blob) });
        }
        const dia = new Date().toISOString().slice(0, 10);
        preparada = new File([JSON.stringify({ formato: FORMATO, version: VERSION, fecha: Date.now(), jugadores })], `Taller de graficas ${dia} - PF Cancha.json`, { type: 'application/json' });
        boton.textContent = `Enviar la biblioteca (${tamano(preparada.size)})`;
        decir(`Lista: ${jugadores.length} ${jugadores.length === 1 ? 'jugador' : 'jugadores'}. Tocá «Enviar la biblioteca».`);
    } catch {
        boton.textContent = 'Compartir biblioteca';
        decir('No se pudo armar el archivo. Probá de nuevo.', true);
    } finally {
        boton.disabled = false;
    }
}
const IMAGEN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
// Lo que llega lo pudo armar cualquiera: se revisa campo por campo y se deja solo lo que tiene la forma de un jugador.
export function leerBiblioteca(texto) {
    let datos;
    try {
        datos = JSON.parse(texto);
    } catch {
        throw new Error('Este archivo no es una biblioteca del taller de gráficas.');
    }
    if (datos?.formato !== FORMATO || !Array.isArray(datos.jugadores)) throw new Error('Este archivo no es una biblioteca del taller de gráficas.');
    if (!(datos.version <= VERSION)) throw new Error('Este archivo es de una versión más nueva de PF Cancha: abrí PF Cancha con señal para que se actualice y probá de nuevo.');
    const jugadores = [];
    for (const j of datos.jugadores.slice(0, MAX_RECIBIR)) {
        const nombre = typeof j?.nombre === 'string' ? j.nombre.trim().slice(0, 60) : '';
        const w = Math.round(Number(j?.w));
        const h = Math.round(Number(j?.h));
        if (!nombre || !(w > 0 && w <= 20000 && h > 0 && h <= 20000) || !esMatriz(j.A) || !esMatriz(j.A0) || typeof j.foto !== 'string' || !IMAGEN.test(j.foto)) continue;
        jugadores.push({ nombre, pais: BANDERAS.includes(j.pais) ? j.pais : '', w, h, A: j.A.map(Number), A0: j.A0.map(Number), hecha: j.hecha === true, auto: j.auto === true, aro: aroLimpio(j.aro), luz: luzLimpia(j.luz), foto: j.foto });
    }
    if (!jugadores.length) throw new Error('Este archivo no tiene ningún jugador.');
    return jugadores;
}
async function recibirBiblioteca(archivo, decir) {
    let llegan;
    try {
        llegan = leerBiblioteca(await archivo.text());
    } catch (err) {
        return decir(err?.message || 'No se pudo leer el archivo.', true);
    }
    let lista = leerJugadores();
    const repetidos = llegan.filter((n) => lista.some((j) => sinTildes(j.nombre) === sinTildes(n.nombre)));
    let reemplazar = false;
    if (repetidos.length) {
        const que = await preguntar(app, repetidos.length === 1 ? `Ya tenés a «${repetidos[0].nombre}»` : `Ya tenés ${repetidos.length} de estos jugadores`, [
            ['reemplazar', 'Reemplazar', 'Quedan los que llegan, en lugar de los tuyos.'],
            ['dejar', 'Dejar las mías', 'Quedan los tuyos; se suman solo los que no tenías.']
        ]);
        if (que === 'cancelar') return;
        reemplazar = que === 'reemplazar';
    }
    let sumados = 0;
    let cambiados = 0;
    const grupo = `g${Date.now()}`; // los que llegan, juntos en una tanda
    for (const n of llegan) {
        const viejo = lista.find((j) => sinTildes(j.nombre) === sinTildes(n.nombre));
        if (viejo && !reemplazar) continue;
        const id = viejo?.id ?? nuevoId();
        try {
            await guardarFoto(claveFoto(id), n.foto, { nombre: n.nombre, fecha: Date.now() });
        } catch {
            decir('No entró todo: el celular no tiene lugar.', true);
            break;
        }
        const j = { id, nombre: n.nombre, pais: n.pais, w: n.w, h: n.h, A: n.A, A0: n.A0, hecha: n.hecha, auto: n.auto, aro: n.aro, luz: n.luz, fecha: Date.now(), grupo: viejo?.grupo ?? grupo };
        lista = viejo ? lista.map((x) => (x.id === id ? j : x)) : [...lista, j];
        vistas.delete(id);
        if (viejo) cambiados++;
        else sumados++;
    }
    guardarJugadores(lista);
    pantallaBiblioteca();
    notaEn('taller-nota')(
        sumados || cambiados
            ? `Listo: ${sumados ? `${sumados} ${sumados === 1 ? 'jugador nuevo' : 'jugadores nuevos'}` : ''}${sumados && cambiados ? ' y ' : ''}${cambiados ? `${cambiados} ${cambiados === 1 ? 'reemplazado' : 'reemplazados'}` : ''}.`
            : 'No había jugadores nuevos: quedaron los tuyos.'
    );
}
