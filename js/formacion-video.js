// «Adivina la formación» (PF, 20/12/2026): la cancha en perspectiva, como en la tele, con los once titulares de un
// partido en sus puestos. Arriba, el partido: los dos escudos con el resultado y la tira con el torneo. Cada jugador va
// con su camiseta y su placa: «?» hasta que el hincha lo dice; ahí la placa gira como una moneda y aparece el nombre con
// un destello. Al terminar, los que no dijo aparecen de a uno, en gris. Al pie de la cancha, un cartel LED de
// MAPAFUT.COM, como los de los estadios, que sale de abajo de la cancha y se vuelve a meter donde se marque, en Cargar
// video o en Rondas, las veces que se quiera (r.carteles: ver «El cartel LED»).
//
// El mismo dibujo va en dos lugares:
// - La cancha (dibujarFormacionCancha): 1920 × 1080, sobre un fondo oscuro, para jugar con el celular acostado y en
//   las vistas previas.
// - El video (dibujarFormacionVideo): sin fondo (transparente o con fondo magenta, en 4K), en 1080 × 1920, más abajo
//   del medio, para ponerlo encima de la grabación, con su escala y su altura como Grande, Mediano, Chico.
//
// La ronda trae: club (clave), partido { titulo, tira, rival, local, gl, gr, titulares: [{ nombre, corto, l, u, v }] }
// (u y v: el lugar de cada uno en la cancha, de −1 a 1 a lo ancho y de 0 (el arco propio) a 1 a lo largo; visto: se
// ve con su nombre desde el principio y no hay que adivinarlo; los suplentes, al final, con l 'SUP' y su pista), banco
// (cuándo salen los suplentes, si se eligió), colores
// (los de COLORES_FORMACION), escudos { club, rival }, aciertos [{ i, momento }], fin (cuándo terminó), entra (cuándo
// aparece la cancha; si no está, en el 0) y carteles.

import { MAGENTA } from './motor-magenta.js';

// ---------- Las fotos y las letras ----------
const imagenes = new Map();
function cargar(src) {
    if (!src) return Promise.resolve(null);
    if (imagenes.has(src)) return Promise.resolve(imagenes.get(src));
    return new Promise((ok) => {
        const im = new Image();
        im.onload = () => {
            imagenes.set(src, im);
            ok(im);
        };
        im.onerror = () => ok(null);
        im.src = src;
    });
}
export async function prepararFormacion(r) {
    try {
        await Promise.all([document.fonts?.load('40px Anton'), document.fonts?.load('800 20px "Plus Jakarta Sans"')]);
    } catch {
        /* sigue con las del sistema */
    }
    await Promise.all([cargar(r.escudos?.club), cargar(r.escudos?.rival)]);
}

// ---------- Los colores (cada club arranca con los suyos y se cambian en «Los colores») ----------
const HEX = /^#[0-9a-f]{6}$/i;
const luz = (h) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const LUGARES_FORMACION = [
    ['cesped', 'Cancha'], ['lineas', 'Líneas'], ['borde', 'Borde'],
    ['camiseta', 'Camiseta'], ['arquero', 'Arquero'],
    ['placa', 'Placa'], ['letra', 'Su letra'], ['sombra', 'Su sombra'],
    ['incognita', 'Placa «?»'], ['incognitaLetra', 'El «?»'], ['noDijo', 'Los que no dijo'],
    ['marcador', 'Resultado'], ['marcadorLetra', 'Su letra'], ['tira', 'Tira del torneo'], ['tiraLetra', 'Su letra'],
    ['cartel', 'Cartel'], ['cartelLetra', 'Su letra'], ['cartelBrillo', 'Su brillo']
];
// Los de arranque de un club ({ camiseta, acento }, de js/formaciones.js).
export function coloresDeClub(club) {
    const acento = HEX.test(club?.acento ?? '') ? club.acento.toUpperCase() : '#19E065';
    const camiseta = HEX.test(club?.camiseta ?? '') ? club.camiseta.toUpperCase() : '#FFFFFF';
    const oscuro = '#0B0B0B';
    return {
        cesped: '#1F6B3A',
        lineas: '#FFFFFF',
        borde: acento,
        camiseta,
        arquero: acento.toUpperCase() === camiseta ? '#F2C94C' : acento,
        placa: '#FFFFFF',
        letra: oscuro,
        sombra: acento,
        incognita: '#0A0E1C',
        incognitaLetra: luz(acento) < 0.18 ? '#FFFFFF' : acento,
        noDijo: '#5A6075',
        marcador: oscuro,
        marcadorLetra: '#FFFFFF',
        tira: acento,
        tiraLetra: luz(acento) > 0.55 ? oscuro : '#FFFFFF',
        cartel: '#07090F',
        cartelLetra: luz(acento) < 0.18 ? '#FFFFFF' : acento,
        cartelBrillo: luz(acento) < 0.18 ? '#FFFFFF' : acento
    };
}
// Los colores de la ronda, completos (los que falten, los de arranque).
export const coloresDe = (r) => ({ ...coloresDeClub(null), ...(r.coloresBase ?? {}), ...Object.fromEntries(Object.entries(r.colores ?? {}).filter(([, v]) => HEX.test(v))) });

// ---------- Dónde va cada uno (lo arma solo; después se puede mover a mano) ----------
const ALTURA = { ARQ: 0.1, DEF: 0.325, MED: 0.575, DEL: 0.81 }; // los delanteros, con su camiseta adentro de la cancha
const ANCHOS = { 1: [0], 2: [0.3, -0.3], 3: [0.55, 0, -0.55], 4: [0.72, 0.25, -0.25, -0.72], 5: [0.8, 0.4, 0, -0.4, -0.8], 6: [0.85, 0.51, 0.17, -0.17, -0.51, -0.85] };
// titulares: [[nombre, apellido, línea, orden], …] (js/formaciones.js) → el lugar de cada uno ({ u, v }). El orden va de
// derecha a izquierda: el 1 de los defensores es el lateral derecho, que en la cancha va a la derecha.
export function lugaresSolos(titulares) {
    const porLinea = {};
    for (const t of titulares) (porLinea[t[2]] ??= []).push(t);
    return titulares.map((t) => {
        const linea = porLinea[t[2]].slice().sort((a, b) => a[3] - b[3]);
        const n = linea.length;
        const us = ANCHOS[n] ?? Array.from({ length: n }, (_, k) => 0.9 - (1.8 * k) / (n - 1));
        return { u: us[linea.indexOf(t)], v: ALTURA[t[2]] ?? 0.5 };
    });
}

// ---------- La cancha (en medidas de la escena: 1080 de ancho) ----------
const ESC = { cx: 540, yb: 1440, yt: 850, Wb: 1040, d: 0.5, marcador: 740 }; // marcador: la tira termina antes de la cancha y no tapa las camisetas de los delanteros
const s1 = 1 / (1 + ESC.d);
const sv = (v) => 1 / (1 + ESC.d * v);
const Y = (v) => ESC.yb - ((ESC.yb - ESC.yt) * (1 - sv(v))) / (1 - s1);
const X = (u, v) => ESC.cx + ((u * ESC.Wb) / 2) * sv(v);
// El punto de la escena donde va un lugar de la cancha, y al revés (para mover a los jugadores con el dedo).
export const escenaDe = (u, v) => ({ x: X(u, v), y: Y(v) });
export function lugarDe(x, y) {
    const f = Math.max(0, Math.min(1, (ESC.yb - y) / (ESC.yb - ESC.yt)));
    const s = 1 - f * (1 - s1);
    const v = (1 / s - 1) / ESC.d;
    const u = (x - ESC.cx) / ((ESC.Wb / 2) * s);
    return { u: Math.max(-0.95, Math.min(0.95, u)), v: Math.max(0.04, Math.min(0.96, v)) };
}

// ---------- Los suplentes ----------
// Los que entraron (PF, 22/12/2026) van al final de la formación, con la línea 'SUP' y su pista (x.pista: «Volante
// ofensivo», «Gol a los 81'»), en una franja que sale de abajo de la cancha: hasta cuatro, en una fila; más, en dos.
export const suplentesDe = (r) => (r.partido?.titulares ?? []).filter((x) => x.l === 'SUP');
const BANCO = { y: ESC.yb + 4, fila: 112, aire: 26, ancho: 1000 };
const columnasBanco = (n) => (n <= 4 ? Math.max(1, n) : Math.ceil(n / 2));
export const altoBanco = (n) => (n ? BANCO.aire + Math.ceil(n / columnasBanco(n)) * BANCO.fila : 0);
function lugarBanco(n, j) {
    const cols = columnasBanco(n), fila = Math.floor(j / cols), enFila = Math.min(cols, n - fila * cols), paso = BANCO.ancho / cols;
    return { x: ESC.cx + ((j % cols) - (enFila - 1) / 2) * paso, y: BANCO.y + 88 + fila * BANCO.fila, max: paso - 26 };
}
// Cuándo salen en «Adivina la formación» (PF, 22/12/2026: «que no estén constantemente, sino que aparecen después»):
// cuando se eligió (r.banco) o, solos, un poco antes del primero que dijo; si no dijo a ninguno, al terminar.
export function saleBanco(r, marcas = r.aciertos) {
    if (!suplentesDe(r).length) return Infinity;
    const min = (r.entra ?? 0) + 0.6, ts = r.partido.titulares;
    const primero = Math.min(Infinity, ...(marcas ?? []).filter((a) => ts[a.i]?.l === 'SUP').map((a) => a.momento));
    if (Number.isFinite(r.banco)) return Math.max(min, Math.min(r.banco, primero - 0.3));
    const t = Math.min(primero, Number.isFinite(r.fin) ? r.fin : Infinity);
    return Number.isFinite(t) ? Math.max(min, t - 0.7) : Infinity;
}
// Dónde y de qué tamaño va la placa del jugador i.
export function sitioDe(r, i) {
    const ts = r.partido.titulares, x = ts[i];
    const s = x.l === 'SUP' ? 0.92 : sv(x.v);
    const tam0 = Math.round(34 * (0.78 + 0.22 * s)), minimo = 120 * (0.8 + 0.2 * s);
    if (x.l === 'SUP') {
        const sup = suplentesDe(r);
        return { ...lugarBanco(sup.length, sup.indexOf(x)), s, tam0, minimo, sup: true };
    }
    // Cuántos hay en cada línea, para el ancho que tiene cada placa.
    const enLinea = ts.filter((y) => y.l === x.l).length;
    return { x: X(x.u, x.v), y: Y(x.v), max: Math.min(300, (ESC.Wb * s) / enLinea - 12), s, tam0, minimo, sup: false };
}

// ---------- Ayudas ----------
export const cl = (x) => Math.max(0, Math.min(1, x));
export const av = (t, a, d) => cl((t - a) / d);
const easeOut = (p) => 1 - Math.pow(1 - p, 3);
export const atras = (p) => {
    const s = 1.70158;
    return 1 + (s + 1) * Math.pow(p - 1, 3) + s * Math.pow(p - 1, 2);
};
export function texto(c, t, x, y, fuente, color) {
    c.font = fuente;
    c.fillStyle = color;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillText(t, x, y + c.measureText('H').actualBoundingBoxAscent / 2);
}
function inclinado(c, cx, cy, w, h, color) {
    const d = Math.tan((10 * Math.PI) / 180) * (h / 2);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(cx - w / 2 + d, cy - h / 2);
    c.lineTo(cx + w / 2 + d, cy - h / 2);
    c.lineTo(cx + w / 2 - d, cy + h / 2);
    c.lineTo(cx - w / 2 - d, cy + h / 2);
    c.closePath();
    c.fill();
}
// La letra que entra en `max` de ancho (de `tam` para abajo, hasta `min`).
export function tamQueEntra(c, t, tam, max, min = 18) {
    c.font = `${tam}px Anton, Impact, sans-serif`;
    const w = c.measureText(t).width;
    return w + tam * 1.1 > max ? Math.max(min, Math.floor((tam * (max - tam * 0.2)) / (w + tam * 0.9))) : tam;
}
// Una placa inclinada centrada en (0, 0), con su sombra (si hay) y un ancho mínimo.
export function placa(c, t, tam, fondo, letra, sombra, minW = 0) {
    c.font = `${tam}px Anton, Impact, sans-serif`;
    const w = Math.max(minW, c.measureText(t).width + tam * 1.1), h = tam * 1.45;
    if (sombra) inclinado(c, tam * 0.16, tam * 0.16, w, h, sombra);
    inclinado(c, 0, 0, w, h, fondo);
    texto(c, t, 0, 0, `${tam}px Anton, Impact, sans-serif`, letra);
    return w;
}
// El borde de una placa de ancho w, centrada en (0, 0).
export function marco(c, w, tam, color, grueso) {
    const h = tam * 1.45, d = Math.tan((10 * Math.PI) / 180) * (h / 2);
    c.save();
    c.shadowColor = 'transparent';
    c.strokeStyle = color;
    c.lineWidth = grueso;
    c.beginPath();
    c.moveTo(-w / 2 + d, -h / 2);
    c.lineTo(w / 2 + d, -h / 2);
    c.lineTo(w / 2 - d, h / 2);
    c.lineTo(-w / 2 - d, h / 2);
    c.closePath();
    c.stroke();
    c.restore();
}
export function camiseta(c, x, y, cs, color) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x - cs * 0.5, y - cs * 0.6);
    c.lineTo(x - cs * 0.2, y - cs * 0.75);
    c.lineTo(x + cs * 0.2, y - cs * 0.75);
    c.lineTo(x + cs * 0.5, y - cs * 0.6);
    c.lineTo(x + cs * 0.38, y - cs * 0.3);
    c.lineTo(x + cs * 0.3, y - cs * 0.35);
    c.lineTo(x + cs * 0.3, y + cs * 0.15);
    c.lineTo(x - cs * 0.3, y + cs * 0.15);
    c.lineTo(x - cs * 0.3, y - cs * 0.35);
    c.lineTo(x - cs * 0.38, y - cs * 0.3);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(0,0,0,.25)';
    c.lineWidth = 1.5;
    c.stroke();
}
function escudo(c, im, cx, cy, lado) {
    if (!im) return;
    const s = Math.min(lado / im.naturalWidth, lado / im.naturalHeight);
    c.save();
    c.shadowColor = 'rgba(0,0,0,.45)';
    c.shadowBlur = 14;
    c.shadowOffsetY = 4;
    c.drawImage(im, cx - (im.naturalWidth * s) / 2, cy - (im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s);
    c.restore();
}
const quad = (c, u0, v0, u1, v1) => {
    c.beginPath();
    c.moveTo(X(u0, v0), Y(v0));
    c.lineTo(X(u1, v0), Y(v0));
    c.lineTo(X(u1, v1), Y(v1));
    c.lineTo(X(u0, v1), Y(v1));
    c.closePath();
};
const conAlfa = (hex, a) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',')},${a})`;

// En qué orden entran y se destapan al final: del arquero a los delanteros, y en cada línea de derecha a izquierda.
export const ordenDe = (ts) => ts.map((t, i) => i).sort((a, b) => ts[a].v - ts[b].v || ts[b].u - ts[a].u);

// ---------- La escena, por partes (en medidas de la escena) ----------
// Cómo arranca (PF, 23/12/2026: «evitemos que la pantalla aparezca así, o sea, sin nada… que ya estén los cuadros ahí… que haga un
// brillo sobre el marco»): en e0 (r.entra: en los videos cargados, unos segundos antes de la primera respuesta; en vivo, al
// arrancar) está todo puesto, la cancha, el resultado y cada puesto con su camiseta y su «?», y un brillo la recorre del arquero a
// los delanteros. Si no arranca con el video sino más adelante, entra toda junta en los PREVIA segundos de antes. Lo usa también
// «Arma y comprueba» (js/arma-video.js).
export const PREVIA = 0.35;
export const BRILLO = { de: 0.1, sube: 0.62, lado: 0.1, dura: 0.5 }; // termina a los 1,32 s: antes de que se prenda el primer puesto
export function asoma(c, t, e0) {
    if (t >= e0) return true;
    if (e0 < PREVIA || t < e0 - PREVIA) return false;
    const q = easeOut(av(t, e0 - PREVIA, PREVIA)), s = 0.9 + 0.1 * q;
    c.globalAlpha *= q;
    c.translate(ESC.cx, ESC.yb + 60 * (1 - q));
    c.scale(s, s);
    c.translate(-ESC.cx, -ESC.yb);
    return true;
}
// Cuánto brilla lo que está en (u, v), de 0 a 1, y por dónde va (p). null si no le toca.
export function brilloEn(t, e0, u, v) {
    const p = (t - e0 - BRILLO.de - BRILLO.sube * v - BRILLO.lado * (1 - u) * 0.5) / BRILLO.dura;
    return p > 0 && p < 1 ? { p, q: Math.sin(Math.PI * p) } : null;
}
// La luz es del color del «?», salvo que sea rojo u oscuro (River, Independiente…): el rojo es de los que están mal y
// sobre la placa casi no se ve. Ahí es blanca.
export function colorLuz(color) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
    const rojo = r > 140 && r > 1.8 * Math.max(g, b), oscuro = 0.2126 * r + 0.7152 * g + 0.0722 * b < 77;
    return rojo || oscuro ? '#FFFFFF' : color;
}
// La camiseta da un saltito y se aclara.
export function brillaCamiseta(c, x, y, cs, luz) {
    c.save();
    c.globalAlpha *= 0.7 * luz.q;
    camiseta(c, x, y, cs, '#FFFFFF');
    c.restore();
}
// La placa (de ancho w, en (0, 0)): se enciende el borde y le cruza un reflejo.
export function brillaPlaca(c, w, tam, color, luz) {
    const h = tam * 1.45, d = Math.tan((10 * Math.PI) / 180) * (h / 2), escala = Math.abs(c.getTransform().a);
    const forma = () => {
        c.beginPath();
        c.moveTo(-w / 2 + d, -h / 2);
        c.lineTo(w / 2 + d, -h / 2);
        c.lineTo(w / 2 - d, h / 2);
        c.lineTo(-w / 2 - d, h / 2);
        c.closePath();
    };
    c.save();
    c.save();
    forma();
    c.clip();
    c.shadowColor = 'transparent';
    const x = (luz.p * 1.5 - 0.25) * (w + 2 * d) - w / 2 - d, g = c.createLinearGradient(x - w * 0.28, -h * 0.15, x + w * 0.28, h * 0.15);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,255,255,.5)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(-w / 2 - 2 * d, -h / 2, w + 4 * d, h);
    c.restore();
    c.globalAlpha *= luz.q;
    c.lineJoin = 'round';
    c.strokeStyle = color;
    c.lineWidth = 5;
    c.shadowColor = color;
    c.shadowBlur = 22 * escala;
    forma();
    c.stroke();
    c.stroke();
    c.restore();
}
// El reflejo que sube por el césped, y el borde de la cancha, que se enciende donde va pasando.
function brillaCancha(c, t, e0) {
    const p = (t - e0 - BRILLO.de) / (BRILLO.sube + BRILLO.dura);
    if (p <= 0 || p >= 1) return;
    const alto = Y(0) - Y(1), y = Y(0) + alto * 0.2 - p * alto * 1.4, banda = alto * 0.24;
    const luz = (a) => {
        const g = c.createLinearGradient(0, y - banda, 0, y + banda);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.5, `rgba(255,255,255,${a})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        return g;
    };
    quad(c, -1, 0, 1, 1);
    c.fillStyle = luz(0.16);
    c.fill();
    c.strokeStyle = luz(0.95);
    c.lineWidth = 8;
    c.stroke();
}
export function cancha(c, t, k, e0) {
    c.save();
    c.save();
    c.shadowColor = 'rgba(0,0,0,.55)';
    c.shadowBlur = 40;
    c.shadowOffsetY = 18;
    quad(c, -1, 0, 1, 1);
    c.fillStyle = k.cesped;
    c.fill();
    c.restore();
    for (let f = 0; f < 8; f++) {
        quad(c, -1, f / 8, 1, (f + 1) / 8);
        c.fillStyle = f % 2 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.06)';
        c.fill();
    }
    c.strokeStyle = conAlfa(k.lineas, 0.6);
    c.lineWidth = 4;
    quad(c, -0.96, 0.02, 0.96, 0.98);
    c.stroke();
    quad(c, -0.45, 0.02, 0.45, 0.2);
    c.stroke();
    quad(c, -0.2, 0.02, 0.2, 0.08);
    c.stroke();
    c.beginPath();
    for (let a = 0; a <= 1.001; a += 0.02) {
        const u = -0.22 + 0.44 * a, v = 0.98 - 0.12 * Math.sin(Math.PI * a);
        a ? c.lineTo(X(u, v), Y(v)) : c.moveTo(X(u, v), Y(v));
    }
    c.stroke();
    c.strokeStyle = k.borde;
    c.lineWidth = 8;
    quad(c, -1, 0, 1, 1);
    c.stroke();
    brillaCancha(c, t, e0);
    c.restore();
}

// Arriba, el partido: los escudos (el local a la izquierda), el resultado y la tira. Va antes que los jugadores: si a
// uno se lo sube hasta el borde, su camiseta queda por delante (PF, 22/12/2026: la tira tapaba las de los delanteros).
export function marcador(c, r, k) {
    const p = r.partido;
    const y = ESC.marcador;
    c.save();
    c.save();
    c.shadowColor = 'rgba(0,0,0,.5)';
    c.shadowBlur = 24;
    c.shadowOffsetY = 8;
    inclinado(c, ESC.cx, y, 560, 92, k.marcador);
    c.restore();
    const club = imagenes.get(r.escudos?.club) ?? null, rival = imagenes.get(r.escudos?.rival) ?? null;
    const [izq, der] = p.local ? [club, rival] : [rival, club];
    const [gi, gd] = p.local ? [p.gl, p.gr] : [p.gr, p.gl];
    escudo(c, izq, ESC.cx - 205, y, 76);
    escudo(c, der, ESC.cx + 205, y, 76);
    texto(c, `${gi} - ${gd}`, ESC.cx, y - 6, '64px Anton, Impact, sans-serif', k.marcadorLetra);
    const tira = String(p.tira || p.titulo || '').toUpperCase();
    if (tira) {
        c.translate(ESC.cx, y + 64);
        placa(c, tira, tamQueEntra(c, tira, 30, 640), k.tira, k.tiraLetra, null);
    }
    c.restore();
}

// La franja de los suplentes: sale de abajo de la cancha en `desde`. Devuelve cuánto baja desde el pie de la cancha: el
// cartel LED va pegado a la cancha mientras no salió y, si está puesto cuando sale, la franja lo empuja para abajo (PF,
// 22/12/2026: «poder ponerlo antes de que aparezcan los 3 suplentes»).
export function franjaBanco(c, t, r, k, desde) {
    const n = suplentesDe(r).length;
    const q = n ? av(t, desde, 0.5) : 0;
    if (q <= 0) return 0;
    const alto = altoBanco(n), y1 = BANCO.y + alto, metida = (alto + 12) * (1 - atras(q));
    c.save();
    c.beginPath();
    c.rect(-100, BANCO.y, 1280, alto + 140);
    c.clip();
    c.translate(0, -metida);
    c.save();
    c.shadowColor = 'rgba(0,0,0,.5)';
    c.shadowBlur = 20;
    c.shadowOffsetY = 8;
    c.beginPath();
    c.moveTo(12, BANCO.y - 60);
    c.lineTo(1068, BANCO.y - 60);
    c.lineTo(1040, y1);
    c.lineTo(40, y1);
    c.closePath();
    c.fillStyle = k.marcador;
    c.fill();
    c.restore();
    c.fillStyle = k.borde;
    c.fillRect(40, y1 - 4, 1000, 5);
    c.restore();
    return Math.max(0, alto - metida);
}
// La pista de un suplente, arriba de su placa (en (0, 0)).
export function pistaBanco(c, pista, max, k) {
    const t = String(pista || 'Suplente').toUpperCase();
    c.font = '700 21px "Plus Jakarta Sans", system-ui, sans-serif';
    const w = c.measureText(t).width;
    texto(c, t, 0, -46, `700 ${w > max ? Math.max(12, (21 * max) / w) : 21}px "Plus Jakarta Sans", system-ui, sans-serif`, conAlfa(k.marcadorLetra, 0.8));
}

// La letra de cada placa: la que entra en su lugar y, si dos de al lado se tocan, la más larga se achica hasta que no.
function letrasDe(c, r) {
    const ancho = (p) => {
        c.font = `${p.tam}px Anton, Impact, sans-serif`;
        return c.measureText(p.nombre).width + p.tam * 1.1;
    };
    const P = r.partido.titulares.map((x, i) => {
        const S = sitioDe(r, i), nombre = String(x.corto || x.nombre || '').toUpperCase(), p = { ...S, nombre, tam: tamQueEntra(c, nombre, S.tam0, S.max) };
        return { ...p, w: ancho(p) };
    });
    P.forEach((a, i) => P.slice(i + 1).forEach((b) => {
        if (Math.abs(a.y - b.y) > a.tam0) return;
        const pisan = (a.w + b.w) / 2 - Math.abs(a.x - b.x), larga = a.w >= b.w ? a : b;
        if (pisan <= 0) return;
        larga.tam = tamQueEntra(c, larga.nombre, larga.tam, larga.w - 2 * (pisan + 12), 14);
        larga.w = ancho(larga);
    }));
    return P.map((p) => p.tam);
}

// ---------- La escena entera ----------
// La placa de cada jugador: su caja (para tocarla en la cancha) se anota en `cajas`.
function escena(c, t, r, marcas, cajas) {
    const k = coloresDe(r);
    const ts = r.partido.titulares;
    const e0 = Number.isFinite(r.entra) ? r.entra : 0;
    c.save();
    if (!asoma(c, t, e0)) return c.restore();
    const banco = saleBanco(r, marcas);
    const baja = franjaBanco(c, t, r, k, banco);
    cancha(c, t, k, e0);
    marcador(c, r, k);

    // Los jugadores.
    const orden = ordenDe(ts), letras = letrasDe(c, r);
    const dijo = new Map(marcas.filter((a) => t >= a.momento).map((a) => [a.i, a.momento]));
    const terminado = Number.isFinite(r.fin) && t >= r.fin;
    const faltan = orden.filter((i) => !dijo.has(i) && !ts[i].visto);
    orden.forEach((i, j) => {
        const x = ts[i];
        const { x: px, y: py, s, max, tam0, minimo, sup } = sitioDe(r, i);
        const aparece = sup ? av(t, banco + 0.3 + (j - orden.findIndex((n) => ts[n].l === 'SUP')) * 0.08, 0.3) : 1, luz = sup || dijo.has(i) ? null : brilloEn(t, e0, x.u, x.v);
        if (aparece <= 0) return;
        const nombre = String(x.corto || x.nombre || '').toUpperCase(), tam = letras[i];
        c.save();
        c.translate(px, py);
        const pop = 0.6 + 0.4 * atras(aparece);
        c.scale(pop, pop);
        c.globalAlpha *= cl(aparece * 1.6);
        if (sup) pistaBanco(c, x.pista, max, k);
        else {
            const cs = 30 * (0.8 + 0.2 * s) * (1 + 0.22 * (luz?.q ?? 0));
            camiseta(c, 0, -tam0 * 1.55, cs, x.l === 'ARQ' ? k.arquero : k.camiseta);
            if (luz) brillaCamiseta(c, 0, -tam0 * 1.55, cs, luz);
        }
        // ¿Cómo va su placa? Dicho: gira y aparece el nombre. Al terminar, los que no dijo, de a uno, en gris.
        let gira = 0, cara = 'incognita', brillo = 0;
        if (x.visto) cara = 'si'; // se ve desde el principio: no hay que adivinarlo
        else if (dijo.has(i)) {
            const q = av(t, dijo.get(i), 0.42);
            gira = q;
            if (q >= 0.5) cara = 'si';
            brillo = Math.max(0, 1 - (t - dijo.get(i)) / 0.9);
        } else if (terminado) {
            const q = av(t, Math.max(r.fin, sup ? banco + 0.6 : 0) + 0.25 + faltan.indexOf(i) * 0.12, 0.42);
            gira = q;
            if (q >= 0.5) cara = 'no';
        }
        c.scale(Math.max(0.03, Math.abs(Math.cos(Math.PI * gira))), 1);
        if (luz) c.scale(1 + 0.07 * luz.q, 1 + 0.07 * luz.q);
        if (cara === 'incognita') {
            const w = placa(c, '?', tam0, k.incognita, k.incognitaLetra, null, minimo);
            if (sup) marco(c, w, tam0, conAlfa(k.marcadorLetra, 0.35), 2); // sobre la franja oscura, la placa oscura se perdía
            if (luz) brillaPlaca(c, w, tam0, colorLuz(k.incognitaLetra), luz);
        }
        else if (cara === 'no') placa(c, nombre, tam, k.noDijo, '#FFFFFF', 'rgba(0,0,0,.45)');
        else {
            if (brillo > 0) {
                c.shadowColor = `rgba(255,255,255,${0.95 * brillo})`;
                c.shadowBlur = 40 * brillo;
            }
            const w = placa(c, nombre, tam, k.placa, k.letra, k.sombra);
            if (luz) brillaPlaca(c, w, tam, '#FFFFFF', luz);
        }
        c.restore();
        if (cajas) {
            c.font = `${tam}px Anton, Impact, sans-serif`;
            const w = Math.max(minimo, c.measureText(cara === 'incognita' ? '?' : nombre).width + tam * 1.1);
            cajas[i] = { x: px - w / 2, y: py - tam0 * 2.2, w, h: tam0 * 3 };
        }
    });

    // El cartel LED al pie de la cancha (o de los suplentes), en sus tramos.
    cartel(c, t, r, k, baja);
    c.restore();
}

// ---------- El cartel LED ----------
// En cada tramo sale desde abajo de la cancha (como si estuviera guardado detrás del borde) y baja hasta su lugar con
// un rebotito; al terminar, sube y se vuelve a meter (PF, 20/12/2026). Mientras está, el texto pasa. Con suplentes, sale
// de abajo de su franja (`pie`: lo que la franja baja desde la cancha).
//
// r.carteles: [{ desde, hasta }], en segundos. Se marca cuándo sale y cuándo se va (PF, 22/12/2026: «tanto marcar cuándo
// quiero que aparezca como cuándo quiero que desaparezca»): mientras no se marca cuándo se va, `hasta` es null y queda
// puesto hasta el que sigue o, si no hay otro, hasta el final. CARTELES son las cuentas, para las pantallas que lo
// marcan (js/cargar-video.js, js/rondas-pantalla.js y js/camara-pantalla.js): así ninguna tiene una regla suya.
const CARTEL = { prende: 0.5, apaga: 0.4, velocidad: 70, minimo: 0.5, alto: 84 };
const cierra = (x) => Number.isFinite(x.hasta);
const centesimas = (x) => Math.round(x * 100) / 100, PELO = 0.006; // lo que se puede correr una marca al redondearla
const AIRE = CARTEL.apaga + 0.05; // lo menos entre que uno se va y sale el otro: lo que tarda en meterse
const enElTiempo = (lista) => (lista ?? []).filter((x) => Number.isFinite(x?.desde)).map((x) => ({ ...x })).sort((a, b) => a.desde - b.desde);
export const CARTELES = {
    color: '#B794F6',
    // Como se ven: en orden y, los que se tocan, en uno solo (si no, el cartel se metería y saldría de golpe).
    tramos(lista) {
        const v = enElTiempo(lista), juntos = [];
        v.forEach((x, i) => {
            const hasta = cierra(x) ? x.hasta : v[i + 1]?.desde ?? Infinity, u = juntos.at(-1);
            if (u && x.desde <= u.hasta + CARTEL.apaga) u.hasta = Math.max(u.hasta, hasta);
            else juntos.push({ desde: x.desde, hasta });
        });
        return juntos;
    },
    // El que está puesto en el segundo t, si hay (parado justo donde se lo marcó, ya cuenta).
    esta: (lista, t) => CARTELES.tramos(lista).find((x) => t >= x.desde - PELO && t < x.hasta - PELO) ?? null,
    // Como se guardan: en orden, de al menos medio segundo y sin pisarse.
    limpiar(lista) {
        return enElTiempo(lista).map((x) => {
            const desde = centesimas(Math.max(0, cierra(x) ? Math.min(x.desde, x.hasta) : x.desde));
            return { ...x, desde, hasta: cierra(x) ? Math.max(centesimas(desde + CARTEL.minimo), centesimas(Math.max(x.desde, x.hasta))) : null };
        }).sort((a, b) => a.desde - b.desde).reduce((v, x) => {
            const u = v.at(-1);
            if (!u || x.desde > (cierra(u) ? u.hasta + CARTEL.apaga : u.desde + CARTEL.minimo)) v.push(x);
            else u.hasta = !cierra(x) ? null : cierra(u) ? Math.max(u.hasta, x.hasta) : x.hasta;
            return v;
        }, []);
    },
    // El botón, en el segundo t: si no está, sale; si está, se va. Si recién salía, se saca (tocarlo dos veces en el mismo
    // lugar no deja nada). `n`: el turno del toque, para deshacer lo último.
    tocar(lista, t, n) {
        const v = enElTiempo(lista), puesto = CARTELES.esta(v, t);
        if (!puesto) return CARTELES.limpiar([...v, { desde: t, hasta: null, ...(n ? { n } : {}) }]);
        // Si otro salía enseguida, sale cuando este se terminó de ir.
        const primero = v.find((x) => x.desde === puesto.desde), afuera = v.filter((x) => x.desde < puesto.desde || x.desde > t + PELO);
        for (const x of afuera) if (x.desde > t && x.desde < t + AIRE) Object.assign(x, { desde: t + AIRE, hasta: cierra(x) ? Math.max(x.hasta, t + AIRE + CARTEL.minimo) : null });
        return CARTELES.limpiar(t - puesto.desde < CARTEL.minimo ? afuera : [...afuera, { ...primero, hasta: t, ...(n ? { m: n } : {}) }]);
    },
    // Corre una punta del i (cual: 'desde' o 'hasta') sin pasarse de la otra ni pisar al de al lado.
    mover(lista, i, cual, t, largo = Infinity) {
        const v = enElTiempo(lista), x = v[i], antes = v[i - 1], sigue = v[i + 1];
        if (!x) return v;
        const [min, max] = cual === 'desde'
            ? [!antes ? 0 : cierra(antes) ? antes.hasta + AIRE : antes.desde + CARTEL.minimo + 0.05, (cierra(x) ? x.hasta : sigue?.desde ?? largo) - CARTEL.minimo - 0.05]
            : [x.desde + CARTEL.minimo, sigue ? sigue.desde - AIRE : largo];
        x[cual] = centesimas(Math.max(min, Math.min(max, t)));
        return v;
    },
    // Con el video de la cámara cortado (PF, 23/12/2026: «el cartel como que baja y sube porque me quedó cortado… y acá dura mucho
    // menos»): sale en su momento, ya corrido (`pasar`), y dura lo mismo que se le puso, aunque se haya borrado algo del medio. Dos
    // que quedan tocándose son uno solo (tramos).
    enOtroTiempo: (lista, pasar) => enElTiempo(lista).map((x) => {
        const desde = pasar(x.desde);
        return { ...x, desde, hasta: cierra(x) ? desde + x.hasta - x.desde : null };
    }),
    // Uno nuevo en el segundo t, de `dura` segundos (menos, si enseguida sale otro).
    sumar: (lista, t, dura) => CARTELES.durar([...enElTiempo(lista).filter((x) => Math.abs(x.desde - t) > PELO), { desde: t, hasta: null }], (x) => x.desde === t, dura),
    // Los que elige `cuales(x, i)` pasan a durar `dura`, sin pisar al que sigue.
    durar(lista, cuales, dura) {
        const v = enElTiempo(lista);
        return CARTELES.limpiar(v.map((x, i) => (cuales(x, i) ? { ...x, hasta: x.desde + Math.max(CARTEL.minimo, Math.min(dura, (v[i + 1]?.desde ?? Infinity) - AIRE - x.desde)) } : x)));
    },
    // Corre el i entero, con lo que dura, entre los de al lado y sin salirse de [min, max].
    correr(lista, i, cuanto, [min, max]) {
        const v = enElTiempo(lista), x = v[i], antes = v[i - 1], sigue = v[i + 1];
        if (!x) return v;
        const largo = cierra(x) ? x.hasta - x.desde : CARTEL.minimo;
        const a = Math.max(min, !antes ? min : cierra(antes) ? antes.hasta + AIRE : antes.desde + CARTEL.minimo + 0.05), b = Math.min(max - CARTEL.minimo, (sigue?.desde ?? Infinity) - AIRE - largo);
        const desde = centesimas(Math.max(a, Math.min(Math.max(a, b), x.desde + cuanto)));
        v[i] = { ...x, desde, hasta: cierra(x) ? desde + largo : null };
        return v;
    },
    // Hasta cuándo hace falta el video: el último que se va, con lo que tarda en meterse; si queda puesto, 2 s.
    fin: (r) => Math.max(0, ...enElTiempo(r.carteles).map((x) => (cierra(x) ? x.hasta + 0.6 : x.desde + 2)))
};
export function cartel(c, t, r, k, pie = 0) {
    const tramos = r.verCartel ? [{ desde: -1, hasta: Infinity }] : CARTELES.tramos(r.carteles);
    const tr = tramos.find((x) => t >= x.desde && t < x.hasta + CARTEL.apaga);
    if (!tr) return;
    const baja = r.verCartel ? 1 : atras(av(t, tr.desde, CARTEL.prende));
    const sube = r.verCartel ? 0 : Math.pow(av(t, tr.hasta, CARTEL.apaga), 2);
    const x0 = ESC.cx - ESC.Wb / 2, w = ESC.Wb, h = 54, y0 = ESC.yb + 30 + pie;
    const corrido = (1 - baja + sube) * (h + 30); // cuánto está metido debajo de la cancha
    if (corrido >= h + 30) return;
    c.save();
    // Lo que queda arriba del pie de la cancha no se ve: el cartel sale de atrás del borde.
    c.beginPath();
    c.rect(x0 - 40, ESC.yb + 5 + pie, w + 80, h + 90);
    c.clip();
    c.translate(0, -corrido);
    c.save();
    c.shadowColor = 'rgba(0,0,0,.5)';
    c.shadowBlur = 18;
    c.shadowOffsetY = 6;
    c.beginPath();
    c.roundRect(x0, y0, w, h, 6);
    c.fillStyle = k.cartel;
    c.fill();
    c.restore();
    c.beginPath();
    c.rect(x0 + 4, y0 + 4, w - 8, h - 8);
    c.clip();
    c.font = '34px Anton, Impact, sans-serif';
    const paso = c.measureText('MAPAFUT.COM').width + 90;
    const corre = -((t * CARTEL.velocidad) % paso);
    for (let x = x0 - paso + corre; x < x0 + w + paso; x += paso) {
        c.save();
        c.shadowColor = conAlfa(k.cartelBrillo, 0.85);
        c.shadowBlur = 12;
        texto(c, 'MAPAFUT.COM', x + paso / 2 - 45, y0 + h / 2, '34px Anton, Impact, sans-serif', k.cartelLetra);
        c.restore();
        c.fillStyle = conAlfa(k.cartelLetra, 0.55);
        c.beginPath();
        c.arc(x + paso - 45, y0 + h / 2, 5, 0, Math.PI * 2);
        c.fill();
    }
    // La trama de los LED.
    c.fillStyle = 'rgba(0,0,0,.28)';
    for (let yy = y0; yy < y0 + h; yy += 4) c.fillRect(x0, yy, w, 1.4);
    for (let xx = x0; xx < x0 + w; xx += 4) c.fillRect(xx, y0, 1.4, h);
    c.restore();
}

// ---------- La cancha: 1920 × 1080, sobre un fondo oscuro ----------
// La escena (de y 690 a 1540, con el cartel) entra a lo alto, centrada; con suplentes, más chica, así entra su franja (y
// el cartel, si está puesto o si se lo puede marcar: r.lugarCartel, en Cargar video).
function canchaDe(r) {
    const alto = altoBanco(suplentesDe(r).length);
    if (!alto) return { s: 1.2, cx: 960, cy: 545, ex: 540, ey: 1118 };
    const y0 = ESC.marcador - 46, y1 = BANCO.y + alto + (r.verCartel || r.lugarCartel ? CARTEL.alto : 0);
    return { s: Math.min(1.2, 1016 / (y1 - y0)), cx: 960, cy: 540, ex: 540, ey: (y0 + y1) / 2 };
}
export function aEscena(x, y, r) {
    const Q = canchaDe(r);
    return { x: (x - Q.cx) / Q.s + Q.ex, y: (y - Q.cy) / Q.s + Q.ey };
}
export const dibujarFormacionCancha = (c, t, r, marcas = r.aciertos, cajas = null) => enCancha(c, r, cajas, (cj) => escena(c, t, r, marcas, cj));
// Pone una escena (la de «Adivina la formación» o la de «Arma y comprueba») en la cancha del juego.
export function enCancha(c, r, cajas, dibujo) {
    const CANCHA = canchaDe(r);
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
    const enEscena = cajas ? [] : null;
    dibujo(enEscena);
    c.restore();
    // Las cajas, en medidas del lienzo de 1920 × 1080.
    if (cajas) for (const [i, b] of Object.entries(enEscena)) cajas[i] = { x: (b.x - CANCHA.ex) * CANCHA.s + CANCHA.cx, y: (b.y - CANCHA.ey) * CANCHA.s + CANCHA.cy, w: b.w * CANCHA.s, h: b.h * CANCHA.s };
}

// ---------- El video: sin fondo, para encima de la grabación ----------
export const ANCHO = 1080, ALTO = 1920;
export const VISTA_FORMACION = { ancho: ANCHO, alto: 1100 };
export const SALIDA_FORMACION = { ancho: ANCHO * 2, alto: ALTO * 2 };
export const ENCUADRE_FORMACION = { escala: { min: 0.6, max: 1.2 }, posY: { min: -1600, max: 1600 } };
// La escena va un poco más chica (86 %) y más abajo: el pie de la cancha a 1660 de 1920.
// Con suplentes, el pie sube lo que ocupa su franja, así el conjunto termina a la misma altura.
const VIDEO = { s: 0.86, pie: 1660, conBanco: 1700 };
const pieDe = (r) => {
    const alto = altoBanco(suplentesDe(r).length);
    return alto ? Math.round((VIDEO.conBanco - alto * VIDEO.s) / 2) * 2 : VIDEO.pie;
};
function encuadreDe(r) {
    const k = Math.max(ENCUADRE_FORMACION.escala.min, Math.min(ENCUADRE_FORMACION.escala.max, Number(r.escala) || 1));
    const dy = -Math.max(ENCUADRE_FORMACION.posY.min, Math.min(ENCUADRE_FORMACION.posY.max, Number(r.posY) || 0)) / 2;
    return { k, ox: (ANCHO / 2) * (1 - k), oy: (ALTO / 2) * (1 - k) + dy };
}
export const dibujarFormacionVideo = (c, t, r, marcas = r.aciertos, opciones = {}) => enVideo(c, r, opciones, () => escena(c, t, r, marcas, null));
export function enVideo(c, r, { fondo = true, recorte = false }, dibujo) {
    const pie = pieDe(r);
    const S0 = c.canvas.width / ANCHO;
    const vista = c.canvas.height < ALTO * S0 - 1; // la vista previa de Rondas: la parte de la cancha
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (fondo && !recorte) {
        c.fillStyle = MAGENTA;
        c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    } else c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    const E = encuadreDe(r);
    if (vista) c.translate(0, -Math.round((((pie - (pie === VIDEO.pie ? 840 : 740)) * E.k + E.oy) * S0) / 2) * 2);
    c.translate(E.ox * S0, E.oy * S0);
    c.scale(S0 * E.k, S0 * E.k);
    c.translate(ANCHO / 2, pie);
    c.scale(VIDEO.s, VIDEO.s);
    c.translate(-ESC.cx, -ESC.yb);
    dibujo();
    c.restore();
}
