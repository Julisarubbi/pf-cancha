// La base del taller de gráficas (js/taller.js): su estado y las piezas chicas que usan todas sus partes.
//
// js/taller.js se partió el 25/12/2026 (PF: «partir el taller»; tenía 2165 líneas). Cada parte (js/taller-imagenes.js, -juegos, -biblioteca,
// -ajustar, -editar y -usar) importa de acá y de las partes de más abajo, nunca de una de más arriba: lo que necesita de más arriba lo pide
// por `pantalla`, el registro. Lo que cambia mientras se usa vive acá, cada cosa con su «poner».


// Lo que una parte le pide a las de más arriba (a otra parte o a la pantalla). Cada archivo anota acá, al cargarse, las funciones suyas
// que piden los de abajo; se usan recién cuando la pantalla está andando.
export const pantalla = {};

export const N = 3375;
export const C = N / 2;
export const R_FOTO = 1567;
export const R_ARO = 1600;
export const GUIAS = [[394, 'cabeza'], [1331, 'ojos'], [2305, 'mentón']];
const MAX_LADO = 4000; // la foto original se guarda así como mucho
export const LADO_VISTA = 1400; // para dibujar mientras se ajusta (la original se usa al guardar el PNG)
export const DATOS = 'pfc:taller:jugadores';
export const TANDA = 'pfc:taller:tanda';
export const ULTIMO_PAIS = 'pfc:taller:ultimo-pais';
export const ORDEN = 'pfc:taller:orden'; // la biblioteca: 'tandas' (de entrada) o 'az'
export const NOMBRES_TANDAS = 'pfc:taller:nombres-tandas'; // { grupo: nombre }
export const FORMATO = 'pf-cancha-taller';
export const VERSION = 1;
export const MAX_RECIBIR = 300;
export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const sinTildes = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
export function cargarImagen(blob) {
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
export function achicada(img, lado) {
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
export let app = null;
export const ponerApp = (x) => (app = x);
export let elegidos = new Set(); // en la biblioteca
export const ponerElegidos = (x) => (elegidos = x);
export let porSubir = []; // las fotos elegidas, con su nombre y país, antes de guardarlas
export const ponerPorSubir = (x) => (porSubir = x);
export let buscar = '';
export const ponerBuscar = (x) => (buscar = x);
export let filtroPais = '';
export const ponerFiltroPais = (x) => (filtroPais = x);
// Una lista de círculos chiquitos que se dibujan cuando llega cada foto.
export function htmlMinis(lista, { marcados, actual, hechas } = {}) {
    return lista
        .map(
            (j) => `<button type="button" class="taller-mini${marcados?.has(j.id) ? ' elegido' : ''}${actual === j.id ? ' actual' : ''}${hechas && j.hecha ? ' hecha' : ''}" data-jugador="${esc(j.id)}" aria-pressed="${marcados ? marcados.has(j.id) : actual === j.id}">
  <canvas aria-hidden="true"></canvas><span>${esc(j.nombre)}</span><b class="taller-tilde" aria-hidden="true">✓</b>
</button>`
        )
        .join('');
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
// La foto como se guarda: tal cual, salvo que pase de 4000 px de lado o no sea JPEG, PNG o WebP (entonces, JPEG al 92 %).
export async function fotoParaGuardar(archivo) {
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
export let actual = 0; // en la tanda
export const ponerActual = (x) => (actual = x);
export let guardarLuego = 0;
export const ponerGuardarLuego = (x) => (guardarLuego = x);
// Ajustar desde otro juego (PF, 21/12/2026: «que yo pueda ajustarla ya estando acá, en el Mano a mano»): la misma
// pantalla, con los jugadores de esa edición en lugar de la tanda del taller, que queda como estaba. Al volver, por el
// botón o por donde sea, el juego pregunta con ajustadosDesdeJuego() cuáles cambiaron, para armar de nuevo su gráfica.
export let prestada = null; // { ids, titulo, volver, firmas, otraFoto }
export const ponerPrestada = (x) => (prestada = x);
export let pintarAjustar = null;
export const ponerPintarAjustar = (x) => (pintarAjustar = x);
export let armados = null; // { archivos, lado, ids }: los PNG ya armados, esperando el toque para guardarlos
export const ponerArmados = (x) => (armados = x);
