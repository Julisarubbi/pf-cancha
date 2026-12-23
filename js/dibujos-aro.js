// Los dibujos del aro con colores elegidos a mano (PF, 19/12/2026), sacados de js/taller.js para usarlos también en
// la flecha de «Mano a mano» (js/duelos-video.js) sin cargar todo el taller.
// ---------- El aro con los colores del equipo (PF, 19/12/2026) ----------
// En lugar de la bandera del país, el aro puede ir con colores elegidos a mano (j.aro: { colores: 1 a 3, dibujo,
// cantidad, nombre }). El país queda igual (para la bandera de la ficha y los nombres de «El mejor, por país»).
// Los dibujos son una bandera redonda recortada por el aro (PF, 19/12/2026: «los bastones siempre verticales»): un
// color; mitades (izquierda y derecha); franjas (de arriba abajo, en el orden de los colores); bastones (rayas
// verticales que alternan los colores, como la camiseta de Racing); banda (en diagonal: «baja», de arriba a la
// izquierda a abajo a la derecha, o «sube», de abajo a la izquierda a arriba a la derecha; con 3 colores, la banda
// lleva bordes del tercero); y salvavidas (pedazos iguales alrededor del aro que alternan los colores).
export const DIBUJOS_ARO = [['uno', 'Un color'], ['mitades', 'Mitades'], ['franjas', 'Franjas'], ['bastones', 'Bastones'], ['banda', 'Banda'], ['salvavidas', 'Salvavidas']];
// Los equipos ya armados, para ponerlos de un toque y después cambiarlos si hace falta (PF, 21/12/2026: «personalizar
// como Boca, etc.»), con los colores de js/estilos.js.
export const EQUIPOS_ARO = [
    { nombre: 'Boca', colores: ['#003399', '#F5C400', '#003399'], dibujo: 'franjas' },
    { nombre: 'River', colores: ['#FFFFFF', '#E1001A'], dibujo: 'banda', sentido: 'sube' }, // como en su escudo y su camiseta (PF, 23/12/2026)
    { nombre: 'Racing', colores: ['#5BC0F8', '#FFFFFF'], dibujo: 'bastones', cantidad: 9 },
    { nombre: 'Independiente', colores: ['#C8102E'], dibujo: 'uno' },
    { nombre: 'San Lorenzo', colores: ['#1D3A8A', '#D4002A'], dibujo: 'bastones', cantidad: 9 },
    { nombre: 'Central', colores: ['#003D7D', '#FFD100'], dibujo: 'bastones', cantidad: 9 },
    { nombre: 'Real Madrid', colores: ['#FFFFFF', '#FEBE10', '#FFFFFF'], dibujo: 'franjas' },
    { nombre: 'Barcelona', colores: ['#A50044', '#004D98'], dibujo: 'bastones', cantidad: 9 }
];
// Cuántas franjas (PF, 21/12/2026: «celeste, blanco, celeste, blanco, celeste»): a.franjas, que alternan los colores. Sin
// elegir, una por color. Nunca menos que los colores.
export const FRANJAS_MAX = 12;
export const franjasDe = (a) => Math.max(a.colores.length, Math.min(FRANJAS_MAX, Math.round(Number(a.franjas)) || 0));
const HEX_ARO = /^#[0-9a-f]{6}$/i;
export function aroLimpio(a) {
    if (!a || typeof a !== 'object') return null;
    const colores = (Array.isArray(a.colores) ? a.colores : []).filter((c) => HEX_ARO.test(c ?? '')).slice(0, 3).map((c) => c.toUpperCase());
    if (!colores.length) return null;
    const dibujo = DIBUJOS_ARO.some(([k]) => k === a.dibujo) ? a.dibujo : 'uno';
    const n = Math.round(Number(a.cantidad));
    const franjas = Math.round(Number(a.franjas));
    return { colores, dibujo, ...(franjas >= 2 ? { franjas: Math.min(FRANJAS_MAX, franjas) } : {}), cantidad: Number.isFinite(n) ? Math.max(4, Math.min(24, n)) : 8, sentido: a.sentido === 'sube' ? 'sube' : 'baja', nombre: typeof a.nombre === 'string' ? a.nombre.trim().slice(0, 40) : '' };
}
// Pinta el dibujo del aro en el anillo de centro (cx, cy) entre los radios r1 y r2 (r1 = 0: el círculo entero, para la
// muestra de la ficha). Lo de cada color pisa un poquito al de al lado, para que no queden rayitas entre medio.
// medioAlto: hasta dónde llega de verdad el dibujo, para que las franjas salgan parejas (la flecha es más baja que ancha).
export function pintarDibujoAro(ctx, aro, cx, cy, r1, r2, medioAlto = r2) {
    const c = aro.colores;
    const x0 = cx - r2, y0 = cy - r2, lado = 2 * r2, pisa = Math.max(0.5, r2 / 800);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r2, 0, 2 * Math.PI);
    if (r1 > 0) ctx.arc(cx, cy, r1, 0, 2 * Math.PI, true);
    ctx.clip('evenodd');
    ctx.fillStyle = c[0];
    ctx.fillRect(x0 - 2, y0 - 2, lado + 4, lado + 4);
    if (aro.dibujo === 'mitades' && c[1]) {
        ctx.fillStyle = c[1];
        ctx.fillRect(cx - pisa, y0 - 2, r2 + 2 + pisa, lado + 4);
    } else if (aro.dibujo === 'franjas') {
        const n = franjasDe(aro), alto = (2 * medioAlto) / n;
        for (let i = 1; i < n; i++) {
            const y = cy - medioAlto + i * alto - pisa;
            ctx.fillStyle = c[i % c.length];
            ctx.fillRect(x0 - 2, y, lado + 4, i === n - 1 ? cy + r2 + 2 - y : alto + 2 * pisa);
        }
    } else if (aro.dibujo === 'bastones') {
        const ancho = lado / aro.cantidad;
        for (let i = 0; i < aro.cantidad; i++) {
            const color = c[i % c.length];
            if (color === c[0]) continue;
            ctx.fillStyle = color;
            ctx.fillRect(x0 + i * ancho - pisa, y0 - 2, ancho + 2 * pisa, lado + 4);
        }
    } else if (aro.dibujo === 'banda' && c[1]) {
        ctx.translate(cx, cy);
        ctx.rotate(((aro.sentido === 'sube' ? -1 : 1) * Math.PI) / 4);
        const banda = lado * 0.27;
        if (c[2]) {
            ctx.fillStyle = c[2];
            ctx.fillRect(-lado, -banda / 2 - lado * 0.035, 2 * lado, banda + lado * 0.07);
        }
        ctx.fillStyle = c[1];
        ctx.fillRect(-lado, -banda / 2, 2 * lado, banda);
    } else if (aro.dibujo === 'salvavidas') {
        const n = aro.cantidad * c.length; // «cantidad» pedazos de cada color
        for (let i = 0; i < n; i++) {
            const color = c[i % c.length];
            if (color === c[0]) continue;
            const a = -Math.PI / 2 + ((i - 0.5) / n) * 2 * Math.PI;
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, r2 + 2, a - pisa / r2, a + (2 * Math.PI) / n + pisa / r2);
            ctx.closePath();
            ctx.fill();
        }
    }
    ctx.restore();
}
// El dibujo con los colores de una bandera, un escudo o el aro de una gráfica: [{ hex, parte, x, y }] (parte: cuánto
// ocupa; x, y: dónde está su centro, de 0 a 1), el principal primero. Van hasta tres, los que ocupan lugar de verdad (el
// sol de la bandera argentina no), en franjas y en su orden: de arriba abajo o de izquierda a derecha. Dos con el mismo
// centro van con uno en el medio del otro: celeste, blanco y celeste.
export function dibujoDeColores(colores) {
    const van = colores.filter((c, i) => !i || c.parte >= 0.12).slice(0, 3);
    if (!van.length) return null;
    const largo = (k) => Math.max(...van.map((c) => c[k])) - Math.min(...van.map((c) => c[k]));
    const eje = largo('y') >= largo('x') ? 'y' : 'x';
    const orden = largo(eje) > 0.15 ? [...van].sort((a, b) => a[eje] - b[eje]) : van;
    return { colores: orden.map((c) => c.hex), dibujo: van.length < 2 ? 'uno' : 'franjas', ...(van.length === 2 && largo(eje) <= 0.15 ? { franjas: 3 } : {}) };
}
