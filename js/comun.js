// Lo que usan muchos archivos y no es de ningún juego (PF, 27/12/2026: estaba copiado en cada uno): escribir un texto en el HTML,
// comparar sin tildes, un id nuevo, pesos, y las cuentas chicas de los dibujos. Nada de acá sabe de un formato.

export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const sinTildes = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export const nuevoId = (letra) => `${letra}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export const HEX = /^#[0-9a-f]{6}$/i;
export const aHex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
export function aBase64(bytes) {
    let s = '';
    for (let k = 0; k < bytes.length; k += 0x8000) s += String.fromCharCode(...bytes.subarray(k, k + 0x8000));
    return btoa(s);
}
export function deBase64(texto) {
    const s = atob(texto);
    const bytes = new Uint8Array(s.length);
    for (let k = 0; k < s.length; k++) bytes[k] = s.charCodeAt(k);
    return bytes;
}
export const tamano = (bytes) => (bytes < 1048576 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1048576).toFixed(1).replace('.', ',')} MB`);
export const pesoTexto = (b) => (b >= 1e9 ? `${(b / 1e9).toLocaleString('es-AR', { maximumFractionDigits: 1 })} GB` : `${Math.round(b / 1e6)} MB`);
export function notaEn(id) {
    return (texto, mal) => {
        const nota = document.getElementById(id);
        if (!nota) return;
        nota.hidden = false;
        nota.classList.toggle('rojo', !!mal);
        nota.textContent = texto;
    };
}
export const cl = (x) => Math.max(0, Math.min(1, x));
export const lerp = (a, b, q) => a + (b - a) * q;
export const finito = (x) => Number.isFinite(x) && x < 1e8;
export function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const fx = (t) => ((ax * t + bx) * t + cx) * t;
    const fy = (t) => ((ay * t + by) * t + cy) * t;
    return (x) => {
        if (x <= 0) return 0;
        if (x >= 1) return 1;
        let t = x;
        for (let i = 0; i < 8; i++) {
            const d = (3 * ax * t + 2 * bx) * t + cx;
            if (Math.abs(d) < 1e-6) break;
            t -= (fx(t) - x) / d;
        }
        return fy(Math.min(1, Math.max(0, t)));
    };
}

// Deja un <video> sin nada cargado. Va antes de URL.revokeObjectURL: un video que sigue mostrando esa dirección (aunque ya no
// esté en la pantalla) le sigue pidiendo datos, y el navegador anota «Failed to load resource» por cada pedido.
export function vaciarVideo(v) {
    if (!v) return;
    v.pause();
    v.removeAttribute('src');
    v.load();
}

// Qué tan claro es un color (#rrggbb), de 0 a 1, y el contraste entre dos, como los mide WCAG (4,5 o más se lee bien).
export const luzDe = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrasteDe = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
// La letra que más se distingue de un fondo: blanca u oscura. Para lo que se lee en la pantalla (PF, 28/12/2026: que todo se
// lea); las gráficas del video tienen su propia regla, que no se toca.
export const LETRA_OSCURA = '#0a0f0c', LETRA_CLARA = '#ffffff';
export function letraQueSeLee(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex ?? '')) return LETRA_CLARA;
    const l = luzDe(hex);
    return contrasteDe(l, luzDe(LETRA_CLARA)) > contrasteDe(l, luzDe(LETRA_OSCURA)) ? LETRA_CLARA : LETRA_OSCURA;
}
// Para pintar con el color de un club (o de una categoría) un botón que lleva letra encima: el color, la letra que se lee
// sobre él y su sombra (la letra oscura va sin sombra). css/app.css las usa en .cat-categoria y .ronda-opcion.activo.
export function conColorDeClub(color) {
    const clara = letraQueSeLee(color) === LETRA_CLARA;
    return `--club:${color};--club-letra:${clara ? '#fff' : LETRA_OSCURA};--club-sombra:${clara ? '0 1px 2px rgba(0,0,0,0.45)' : 'none'}`;
}
