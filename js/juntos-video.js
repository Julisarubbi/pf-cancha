// «¿Dónde jugaron juntos?» (PF, 20/12/2026): dos jugadores en dos figuritas y el hincha dice en qué club jugaron
// juntos. Las fotos no dan pistas a propósito (pueden ser de la selección, para confundir). Es un juego de ediciones
// como «¿Qué equipo falta?» (las mismas pantallas, con su motor propio en js/falta.js), con dos dibujos del mismo motor:
//
// - La cancha (dibujarJuntosCancha): el tablero de 1920 × 1080 (dibujarTablero, en js/falta-video.js), siempre con el
//   mismo fondo gris y el marco del color del borde, para jugar con el celular acostado, en la vista previa de la
//   edición y en «Cargar video».
// - El video (dibujarJuntosVideo): solo las figuritas, el escudo y las placas, sin fondo (transparente o con fondo
//   magenta), en 1080 × 1920, para ponerlo encima de la grabación (como Grande, Mediano, Chico).
//
// Cada pareja: dos figuritas redondeadas con borde blanco y el borde del color de la edición, inclinadas una hacia la
// otra, con el nombre en su placa; arriba de las dos, un escudo negro con «?». Entran desde los costados con un rebote y
// un brillo que las cruza; el escudo baja apareciendo y flota. Con ACERTÓ las figuritas se acercan, el escudo gira como una
// moneda y del otro lado está el del club (con un destello), los bordes se pintan del color del club y abajo salta
// «¡ACERTÓ!». Si no sabe, queda el «?» y sale «DEJALO EN LOS COMENTARIOS»; si se la dicen, el escudo aparece con «NO ACERTÓ». Entre una pareja y la otra, el escudo se va
// para arriba y las figuritas se dan vuelta (se ve el dorso) y del otro lado ya están los nuevos (PF, 20/12/2026).
//
// La ronda es la de falta con juego: 'juntos'; cada carrera trae nombre y placa (el primero), nombre2 y placa2 (el
// segundo), foto y foto2 (fotos comunes, no hace falta PNG), cuadro y cuadro2 (el encuadre de cada foto en su figurita:
// { x, y, z }), esc: [el club] y color (el del club, si se eligió a mano; si no, sale del escudo).

import { prepararFalta, dibujarTablero, pasosDe, estiloDe, deCarrera, tonosDe, letraSobre, piezas as P } from './falta-video.js';
import { MAGENTA } from './motor-magenta.js';
import { seMuestra, SELLOS } from './respuestas.js';

// ---------- Las fotos (en su propia memoria: son fotos comunes, sin recortar) ----------
const fotos = new Map();
function cargar(src) {
    if (!src) return Promise.resolve(null);
    if (fotos.has(src)) return Promise.resolve(fotos.get(src));
    return new Promise((ok) => {
        const im = new Image();
        im.onload = () => {
            fotos.set(src, im);
            while (fotos.size > 80) fotos.delete(fotos.keys().next().value);
            ok(im);
        };
        im.onerror = () => ok(null);
        im.src = src;
    });
}
export const fotoDe = (src) => fotos.get(src) ?? null;

// La cancha va siempre igual (PF, 20/12/2026: «que pongamos uno genérico para siempre»): sin foto de fondo (el gris
// de siempre) y el marco liso del color del borde de las figuritas. En el video no sale.
function deCancha(r) {
    const borde = coloresJuntos(r, {}).borde;
    return {
        ...r,
        fondo: null,
        fondoAcerto: null,
        bandera: null,
        marco: null,
        encuadre: null,
        tonos: { ...(r.tonos ?? {}), marco: borde },
        carreras: r.carreras.map((cc) => ({ ...cc, fondo: null, fondoAcerto: null, estilo: null }))
    };
}

export async function prepararJuntos(r) {
    await prepararFalta(deCancha(r));
    await Promise.all(r.carreras.flatMap((cc) => [cargar(cc.foto), cargar(cc.foto2)]));
}

// ---------- Medidas (en las de la figurita del video, 1080 × 1920) ----------
export const CARTA = { w: 440, h: 590 }; // la foto adentro de la figurita
const ASPECTO = CARTA.w / CARTA.h;
const ESCUDO = { w: 210, h: 250, dy: -60 }; // el escudo del «?», arriba del medio de las figuritas
const RESULTADO_DY = 190; // la placa del resultado, debajo del escudo
// El video: las figuritas a la altura de la cara del que contesta, más abajo del medio (se acomoda con el encuadre).
export const ANCHO = 1080, ALTO = 1920;
const VIDEO = { cx: ANCHO / 2, cy: 1140, sep: 240, rot: 7, vuelo: 760 };
// La cancha: más grandes y más separadas, en las medidas del tablero (694 × 390).
const ESC_CANCHA = 0.4916;
const CANCHA = { cx: 0, cy: 0, sep: 323, rot: 6, vuelo: 900 };

// ---------- El encuadre de una foto en su figurita ----------
// cuadro: { x, y } el centro (en fracciones de la foto, 0 a 1) y z el acercamiento (1: la foto entera de alto o de
// ancho, lo que entre; hasta 4). Devuelve el pedazo de la foto que va (sx, sy, sw, sh), sin salirse de ella.
export const ZOOM_CARTA = { min: 1, max: 4 };
export function recorteDe(im, cuadro) {
    const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height;
    const z = Math.max(ZOOM_CARTA.min, Math.min(ZOOM_CARTA.max, Number(cuadro?.z) || 1));
    const h0 = Math.min(H, W / ASPECTO);
    const sh = h0 / z, sw = sh * ASPECTO;
    const x = Number.isFinite(cuadro?.x) ? cuadro.x : 0.5, y = Number.isFinite(cuadro?.y) ? cuadro.y : 0.4;
    const sx = Math.max(0, Math.min(W - sw, x * W - sw / 2)), sy = Math.max(0, Math.min(H - sh, y * H - sh / 2));
    return { sx, sy, sw, sh, z, x: (sx + sw / 2) / W, y: (sy + sh / 2) / H };
}
// El cuadro después de correr la foto (dx, dy en fracciones del recorte) o de acercarla (por k), ya dentro de sus
// límites y redondeado.
// El giro (PF, 20/12/2026: «poder rotar a un jugador»): cuadro.r, en grados (−45 a 45); dx, dy van en el sentido de la
// pantalla aunque la foto esté girada. `z` y `r` ponen el tamaño o el giro directo; `dr` lo suma.
export const GIRO_CARTA = 45;
const giroDe = (cuadro) => Math.max(-GIRO_CARTA, Math.min(GIRO_CARTA, Number(cuadro?.r) || 0));
export function cuadroNuevo(im, cuadro, { dx = 0, dy = 0, k = 1, z, r, dr = 0 } = {}) {
    const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height;
    const a = recorteDe(im, cuadro);
    const giro = Math.max(-GIRO_CARTA, Math.min(GIRO_CARTA, (r ?? giroDe(cuadro)) + dr));
    const g = (-giroDe(cuadro) * Math.PI) / 180;
    const ix = dx * Math.cos(g) - dy * Math.sin(g), iy = dx * Math.sin(g) + dy * Math.cos(g);
    const b = recorteDe(im, { x: a.x + (ix * a.sw) / W, y: a.y + (iy * a.sh) / H, z: z ?? a.z * k });
    const r3 = (v) => Math.round(v * 1000) / 1000;
    return { x: r3(b.x), y: r3(b.y), z: r3(b.z), ...(Math.abs(giro) >= 0.05 ? { r: Math.round(giro * 10) / 10 } : {}) };
}
// La foto en un rectángulo (x, y, w, h) con su cuadro: sin giro, el recorte tal cual; con giro, la foto girada alrededor
// del medio del recorte (lo que quede afuera de la foto se ve del color de atrás). Quien llama recorta al rectángulo.
export function dibujarRecorte(c, im, cuadro, x, y, w, h) {
    const k = recorteDe(im, cuadro);
    const giro = giroDe(cuadro);
    if (!giro) return c.drawImage(im, k.sx, k.sy, k.sw, k.sh, x, y, w, h);
    const s = w / k.sw;
    c.save();
    c.translate(x + w / 2, y + h / 2);
    c.rotate((giro * Math.PI) / 180);
    c.drawImage(im, -(k.sx + k.sw / 2) * s, -(k.sy + k.sh / 2) * s, (im.naturalWidth || im.width) * s, (im.naturalHeight || im.height) * s);
    c.restore();
}

// ---------- Los colores ----------
const HEX = /^#[0-9a-f]{6}$/i;
// Los colores del club, sacados del escudo (PF, 20/12/2026: «cuando acertó, si es River, tiene que ser rojo; si es
// Atlético de Madrid, blanco y rojo»): el primero, el tono vivo más presente; el segundo, otro tono vivo bien distinto
// (a 60° o más) o el blanco o el negro, el que más pese de los tres.
const deEscudo = new Map();
export function coloresDeEscudo(im) {
    if (!im) return { uno: null, dos: null };
    if (deEscudo.has(im)) return deEscudo.get(im);
    let uno = null, dos = null;
    try {
        const n = 48;
        const cv = document.createElement('canvas');
        cv.width = cv.height = n;
        const x = cv.getContext('2d', { willReadFrequently: true });
        x.drawImage(im, 0, 0, n, n);
        const d = x.getImageData(0, 0, n, n).data;
        const cajas = Array.from({ length: 24 }, () => ({ peso: 0, r: 0, g: 0, b: 0 }));
        let blanco = 0, negro = 0;
        for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] < 160) continue;
            const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
            const max = Math.max(r, g, b), min = Math.min(r, g, b);
            const l = (max + min) / 2;
            const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1));
            if (l > 0.88) blanco += 0.6;
            else if (l < 0.12) negro += 0.6;
            if (s < 0.3 || l < 0.12 || l > 0.88) continue;
            let h = max === r ? (g - b) / (max - min) : max === g ? 2 + (b - r) / (max - min) : 4 + (r - g) / (max - min);
            h = ((h * 60) + 360) % 360;
            const caja = cajas[Math.floor(h / 15) % 24];
            caja.peso += s;
            caja.r += d[i] * s;
            caja.g += d[i + 1] * s;
            caja.b += d[i + 2] * s;
        }
        const hex = (c) => '#' + [c.r, c.g, c.b].map((v) => Math.round(v / c.peso).toString(16).padStart(2, '0')).join('').toUpperCase();
        const iMejor = cajas.reduce((m, c, i) => (c.peso > cajas[m].peso ? i : m), 0);
        const mejor = cajas[iMejor];
        if (mejor.peso > 12) {
            uno = hex(mejor);
            const lejos = cajas.map((c, i) => [c, i]).filter(([c, i]) => Math.min(Math.abs(i - iMejor), 24 - Math.abs(i - iMejor)) >= 4 && c.peso > 12).sort((a, b) => b[0].peso - a[0].peso)[0]?.[0];
            const otro = [[lejos ? lejos.peso : 0, lejos ? hex(lejos) : null], [blanco, '#FFFFFF'], [negro, '#0B0B0B']].sort((a, b) => b[0] - a[0])[0];
            dos = otro[0] > 6 ? otro[1] : null;
        }
    } catch {
        uno = dos = null; // un escudo de otro origen no se deja leer: quedan los de la edición
    }
    const out = { uno, dos };
    deEscudo.set(im, out);
    return out;
}
export const colorDeEscudo = (im) => coloresDeEscudo(im).uno;
// El color del club de una pareja: el elegido a mano o el del escudo.
export function colorClub(cc) {
    if (HEX.test(cc?.color ?? '')) return cc.color.toUpperCase();
    return colorDeEscudo(P.imagenDe(cc?.esc?.[0]?.src));
}
// El segundo color del club (la letra del ¡ACERTÓ!): el elegido a mano, el segundo del escudo o, si no hay, el que
// se lee sobre el primero.
export function color2Club(cc) {
    if (HEX.test(cc?.color2 ?? '')) return cc.color2.toUpperCase();
    const dos = coloresDeEscudo(P.imagenDe(cc?.esc?.[0]?.src)).dos;
    if (dos) return dos;
    const uno = colorClub(cc);
    return uno ? letraSobre(uno) : null;
}
// Los colores que se eligen en la edición (tonos): el borde de las figuritas antes y con ACERTÓ (si no, el del club),
// el escudo del «?» y su borde, y la placa del ACERTÓ con su letra. La placa del nombre es la de la edición.
export const LUGARES_JUNTOS = [['borde', 'Borde'], ['bordeSi', 'Borde al acertar'], ['incognita', 'Escudo «?»'], ['incognitaBorde', 'Su borde'], ['acerto', '¡ACERTÓ!'], ['acertoLetra', 'Su letra']];
export const CLAVES_JUNTOS = LUGARES_JUNTOS.map(([k]) => k);
export function coloresJuntos(r, cc) {
    const rc = deCarrera(r, cc);
    const t = rc?.tonos ?? {};
    const k = estiloDe(rc);
    const de = (clave, otro) => (HEX.test(t[clave] ?? '') ? t[clave].toUpperCase() : otro);
    const marco = tonosDe(rc).marco;
    const borde = de('borde', HEX.test(marco ?? '') ? marco : k.acento);
    return {
        borde,
        ...(t.alAcertar === 'club'
            // Al acertar, los colores del club de cada pareja (el borde y la placa del ¡ACERTÓ! con el primero, la
            // letra con el segundo); si el escudo no se deja leer, los de la edición.
            ? { bordeSi: colorClub(cc) ?? borde, acerto: colorClub(cc) ?? de('acerto', '#19E065'), acertoLetra: colorClub(cc) ? color2Club(cc) : de('acertoLetra', '#0B0B0B') }
            : { bordeSi: de('bordeSi', colorClub(cc) ?? borde), acerto: de('acerto', '#19E065'), acertoLetra: de('acertoLetra', '#0B0B0B') }),
        incognita: de('incognita', '#0B0B0B'),
        incognitaBorde: de('incognitaBorde', '#FFFFFF'),
        // La placa del nombre: antes de acertar, la de la edición; al acertar (placaSi…), la de la pareja si se eligió
        // (PF, 20/12/2026: «antes tiene que mantener el mismo color; con ACERTÓ, la sombra amarilla y la placa azul»).
        // La letra: la elegida (en la edición, tonos.placaLetra; en la pareja, placaLetra) o la que se lee sola.
        placa: k.placa,
        placaTxt: de('placaLetra', k.placaTxt),
        placaSombra: k.placaSombra,
        placaSi: HEX.test(cc?.placaColor ?? '') ? cc.placaColor.toUpperCase() : k.placa,
        placaSiTxt: HEX.test(cc?.placaLetra ?? '') ? cc.placaLetra.toUpperCase() : HEX.test(cc?.placaColor ?? '') ? letraSobre(cc.placaColor.toUpperCase()) : de('placaLetra', k.placaTxt),
        placaSombraSi: HEX.test(cc?.placaSombra ?? '') ? cc.placaSombra.toUpperCase() : k.placaSombra,
        acento: k.acento
    };
}

// ---------- Ayudas ----------
const cl = (x) => Math.max(0, Math.min(1, x));
const av = (t, a, d) => cl((t - a) / d);
const easeOut = (p) => 1 - Math.pow(1 - p, 3);
const atras = (p) => {
    const s = 1.70158;
    return 1 + (s + 1) * Math.pow(p - 1, 3) + s * Math.pow(p - 1, 2);
};
function mezcla(a, b, k) {
    if (k <= 0) return a;
    if (k >= 1) return b;
    const h = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
    const A = h(a), B = h(b);
    return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`;
}
function texto(c, t, x, y, fuente, color) {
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
// Una placa inclinada con su sombra, centrada en (0, 0); la letra se achica si no entra en `max` de ancho.
function placa(c, t, tam, fondo, letra, sombra, max = Infinity) {
    c.font = `${tam}px Anton, Impact, sans-serif`;
    let w = c.measureText(t).width;
    if (w + 56 > max) {
        tam = Math.max(16, Math.floor((tam * (max - 56)) / w));
        c.font = `${tam}px Anton, Impact, sans-serif`;
        w = c.measureText(t).width;
    }
    const h = tam * 1.5;
    inclinado(c, 10 * (tam / 40), 10 * (tam / 40), w + 56, h, sombra);
    inclinado(c, 0, 0, w + 56, h, fondo);
    texto(c, t, 0, 0, `${tam}px Anton, Impact, sans-serif`, letra);
}
function formaEscudo(c, w, h) {
    c.beginPath();
    c.moveTo(-w / 2, -h / 2);
    c.lineTo(w / 2, -h / 2);
    c.lineTo(w / 2, h * 0.05);
    c.quadraticCurveTo(w / 2, h * 0.35, 0, h / 2);
    c.quadraticCurveTo(-w / 2, h * 0.35, -w / 2, h * 0.05);
    c.closePath();
}

// ---------- Una figurita ----------
// Centrada en (0, 0), ya girada. cara: 'frente' (la foto con su borde y su placa) o 'dorso' (del color del borde).
function figurita(c, t, cc, cual, { cara = 'frente', borde, col, placaP = 1, brillo = -1 }) {
    const { w, h } = CARTA;
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.45)';
    c.shadowBlur = 30;
    c.shadowOffsetY = 12;
    c.beginPath();
    c.roundRect(-w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 34);
    c.fillStyle = '#ffffff';
    c.fill();
    c.restore();
    if (cara === 'dorso') {
        c.beginPath();
        c.roundRect(-w / 2, -h / 2, w, h, 24);
        c.fillStyle = borde;
        c.fill();
        c.save();
        c.globalAlpha *= 0.35;
        texto(c, '?', 0, 0, '300px Anton, Impact, sans-serif', '#ffffff');
        c.restore();
        return;
    }
    c.save();
    c.beginPath();
    c.roundRect(-w / 2, -h / 2, w, h, 24);
    c.clip();
    const im = fotoDe(cual === 2 ? cc.foto2 : cc.foto);
    if (im) {
        if (giroDe(cual === 2 ? cc.cuadro2 : cc.cuadro)) {
            c.fillStyle = '#2b2b2b';
            c.fillRect(-w / 2, -h / 2, w, h);
        }
        dibujarRecorte(c, im, cual === 2 ? cc.cuadro2 : cc.cuadro, -w / 2, -h / 2, w, h);
    } else {
        c.fillStyle = '#2b2b2b';
        c.fillRect(-w / 2, -h / 2, w, h);
        texto(c, 'SIN FOTO', 0, -40, '44px Anton, Impact, sans-serif', 'rgba(255,255,255,0.4)');
    }
    // El brillo que cruza la figurita cuando llega.
    if (brillo > 0 && brillo < 1) {
        const bx = -w + brillo * 2 * w;
        const g = c.createLinearGradient(bx - 80, 0, bx + 80, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.5, 'rgba(255,255,255,0.45)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.fillRect(-w / 2, -h / 2, w, h);
    }
    c.restore();
    c.lineWidth = 14;
    c.strokeStyle = borde;
    c.beginPath();
    c.roundRect(-w / 2 - 7, -h / 2 - 7, w + 14, h + 14, 30);
    c.stroke();
    if (placaP > 0) {
        c.save();
        c.globalAlpha *= cl(placaP * 1.4);
        c.translate(0, h / 2 - 20 + (1 - easeOut(placaP)) * 30);
        placa(c, (cual === 2 ? cc.placa2 : cc.placa) || '', 40, col.placa, col.placaTxt, col.placaSombra, w + 40);
        c.restore();
    }
}

// El escudo: el «?» (con su borde, latiendo) o, del otro lado, el del club con un destello.
function escudoIncognita(c, t, col, late) {
    const { w, h } = ESCUDO;
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.45)';
    c.shadowBlur = 30;
    c.shadowOffsetY = 10;
    formaEscudo(c, w, h);
    c.fillStyle = col.incognita;
    c.fill();
    c.restore();
    formaEscudo(c, w, h);
    c.lineWidth = 12;
    c.strokeStyle = col.incognitaBorde;
    c.stroke();
    c.save();
    c.scale(late, late);
    texto(c, '?', 0, -10, '170px Anton, Impact, sans-serif', col.incognitaBorde);
    c.restore();
}
function escudoClub(c, cc, destello) {
    const im = P.imagenDe(cc.esc?.[0]?.src);
    if (!im) return;
    const w = ESCUDO.w * 1.18, h = ESCUDO.h * 1.18;
    const s = Math.min(w / im.naturalWidth, h / im.naturalHeight);
    c.save();
    c.shadowColor = `rgba(255,255,255,${0.5 + 0.5 * destello})`;
    c.shadowBlur = 40 + 60 * destello;
    c.drawImage(im, (-im.naturalWidth * s) / 2, (-im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s);
    c.restore();
}
// Las muestras de «Los colores» de la edición (PF, 20/12/2026: «nunca me aparece cómo se vería»): cada pieza con las
// mismas funciones del video, centrada en (0, 0) y sin animación. `col`: los colores de coloresJuntos (con placaTxt).
//   'figuritas': dos figuritas, con el borde de cuando entran y el de cuando acierta, con la placa del nombre
//   'placa': la placa del nombre · 'escudo': el escudo del «?» · 'acerto': la placa del ¡ACERTÓ!
export function muestraJuntos(c, cual, col) {
    if (cual === 'figuritas') {
        for (const [x, borde, nombre] of [[-260, col.borde, 'AL ENTRAR'], [260, col.bordeSi, 'AL ACERTAR']]) {
            c.save();
            c.translate(x, 0);
            figurita(c, 0, { placa: nombre }, 1, { borde, col });
            c.restore();
        }
    } else if (cual === 'figurita') figurita(c, 0, { placa: 'AL ENTRAR' }, 1, { borde: col.borde, col });
    else if (cual === 'alAcertar') {
        c.save();
        c.translate(-260, 0);
        c.scale(0.55, 0.55);
        figurita(c, 0, { placa: col.nombre ?? 'AL ACERTAR' }, 1, { borde: col.bordeSi, col: col.placaSi ? conPlaca(col, 1) : col });
        c.restore();
        c.save();
        c.translate(170, 0);
        placa(c, '¡ACERTÓ!', 64, col.acerto, col.acertoLetra, '#0B0B0B');
        c.restore();
    } else if (cual === 'placa') placa(c, 'NOMBRE Y APELLIDO', 40, col.placa, col.placaTxt, col.placaSombra);
    else if (cual === 'escudo') escudoIncognita(c, 0, col, 1);
    else if (cual === 'acerto') placa(c, '¡ACERTÓ!', 64, col.acerto, col.acertoLetra, '#0B0B0B');
}
// Los colores con la placa del nombre de antes (0) o la de al acertar (1), mezcladas en el medio.
function conPlaca(col, k) {
    if (k <= 0 || (col.placaSi === col.placa && col.placaSombraSi === col.placaSombra)) return col;
    return { ...col, placa: mezcla(col.placa, col.placaSi, k), placaTxt: k < 0.5 ? col.placaTxt : col.placaSiTxt, placaSombra: mezcla(col.placaSombra, col.placaSombraSi, k) };
}
// El resultado de la pareja k en el segundo t: la respuesta (si ya está), si acertó y desde cuándo.
const NO_ACERTO = [SELLOS.dicha[0], 56, SELLOS.dicha[1], '#FFFFFF', '#0B0B0B'];
const respuestaDe = (marcas, k, t) => marcas.find((a) => a.k === k && t >= a.momento) ?? null;

// ---------- Una pareja ----------
// L: dónde van (cx, cy, sep, rot, vuelo).
// Más rápido al pasar a la pareja siguiente (PF, 21/12/2026: «con la transición de salida, como que demora mucho»):
// la vuelta de 0,6 a 0,42 s y el escudo nuevo cae a los 0,5 s (antes 0,85), en 0,4 s.
const DURA_VUELTA = 0.42, ENTRE_VUELTAS = 0.08;
// El vaivén (flotar y latir) arranca de a poco, desde quieto, en 0,8 s: si arrancaba de golpe se veía un saltito cuando
// las figuritas ya estaban en el medio (PF, 20/12/2026).
const ARRANCA = 0.8;
const ola = (q) => {
    if (q <= 0) return 0;
    if (q >= ARRANCA) return 1;
    const x = q / ARRANCA;
    return x * x * (3 - 2 * x);
};
function pareja(c, t, r, marcas, i, L) {
    const pasos = pasosDe(r);
    const desde = pasos[i] ?? 0;
    const cc = r.carreras[i];
    const col = coloresJuntos(r, cc);
    const resp = respuestaDe(marcas, i, t);
    const si = resp?.tipo === 'si', ve = seMuestra(resp); // `ve`: el escudo del club aparece (lo sacó, o se lo dijeron)
    const R = resp?.momento ?? Infinity;
    const junta = ve ? easeOut(av(t, R, 0.25)) : 0;
    const tono = si ? av(t, R + 0.05, 0.3) : 0;
    const vuelta = i > 0; // las que siguen a otra, se dan vuelta
    const ant = vuelta ? r.carreras[i - 1] : null;
    const colAnt = ant ? coloresJuntos(r, ant) : null;
    const siAnt = ant ? respuestaDe(marcas, i - 1, t)?.tipo === 'si' : false;
    const veAnt = ant ? seMuestra(respuestaDe(marcas, i - 1, t)) : false;
    const quieto = t - desde - 0.6; // desde cuándo flotan: apenas llegan (o terminan de darse vuelta)

    for (const lado of [-1, 1]) {
        const cual = lado < 0 ? 1 : 2;
        const n = cual - 1;
        let x = L.cx + lado * L.sep, rot = lado * L.rot, escala = 1, ancho = 1;
        let cara = 'frente', quien = cc, borde = mezcla(col.borde, col.bordeSi, tono), placaP, brillo = -1, colDe = conPlaca(col, tono);
        if (!vuelta) {
            const pe = av(t, desde + n * 0.22, 0.55);
            if (pe <= 0) continue;
            const q = atras(pe);
            x += lado * (1 - q) * L.vuelo;
            rot += lado * (1 - q) * 25;
            placaP = av(t, desde + n * 0.22 + 0.45, 0.3);
            brillo = av(t, desde + n * 0.22 + 0.35, 0.5);
        } else {
            const a0 = desde + 0.04 + n * ENTRE_VUELTAS;
            const pf = av(t, a0, DURA_VUELTA);
            placaP = av(t, a0 + DURA_VUELTA, 0.3);
            brillo = av(t, a0 + DURA_VUELTA - 0.05, 0.5);
            if (pf < 1) {
                // Una vuelta entera: la de antes, el dorso y la nueva; se levanta un poco en el medio.
                ancho = Math.abs(Math.cos(2 * Math.PI * pf));
                escala = 1 + 0.07 * Math.sin(Math.PI * pf);
                const juntaAnt = veAnt ? 1 - easeOut(pf * 2) : 0;
                x -= lado * juntaAnt * 26;
                rot *= 1 - juntaAnt * 0.5;
                if (pf < 0.25) {
                    quien = ant;
                    colDe = conPlaca(colAnt, siAnt ? 1 : 0);
                    borde = siAnt ? colAnt.bordeSi : colAnt.borde;
                    placaP = 1;
                } else if (pf < 0.75) {
                    cara = 'dorso';
                    borde = col.borde;
                } else placaP = 0;
            }
        }
        x -= lado * junta * 26;
        rot *= 1 - junta * 0.5;
        const y = L.cy + Math.sin(quieto * 2.2 + (lado > 0 ? 1.2 : 0)) * 4 * ola(quieto);
        c.save();
        c.translate(x, y);
        c.rotate((rot * Math.PI) / 180);
        c.scale(Math.max(0.02, ancho) * escala, escala);
        figurita(c, t, quien, cual, { cara, borde, col: colDe, placaP, brillo });
        c.restore();
    }

    // El escudo de antes se va para arriba achicándose (con su placa del resultado), mientras se dan vuelta.
    if (vuelta) {
        const e = av(t, desde, 0.22);
        if (e < 1) {
            const resAnt = respuestaDe(marcas, i - 1, t);
            c.save();
            c.globalAlpha *= 1 - e;
            c.translate(L.cx, L.cy + ESCUDO.dy - 90 * easeOut(e));
            const s = 1 - 0.5 * easeOut(e);
            c.scale(s, s);
            if (veAnt) escudoClub(c, ant, 0);
            else escudoIncognita(c, t, colAnt, 1);
            if (resAnt) {
                c.translate(0, RESULTADO_DY);
                if (siAnt) placa(c, '¡ACERTÓ!', 64, colAnt.acerto, colAnt.acertoLetra, '#0B0B0B');
                else if (veAnt) placa(c, ...NO_ACERTO);
                else placa(c, 'DEJALO EN LOS COMENTARIOS', 40, '#0B0B0B', '#FFFFFF', colAnt.acento);
            }
            c.restore();
        }
    }
    // El escudo con «?»: baja un poco apareciendo (con un fundido, no de la nada: PF, 20/12/2026), se acomoda con un
    // rebote y flota. Con ACERTÓ deja de flotar de a poco, gira como una moneda y aparece el del club.
    const cae = desde + (vuelta ? 0.5 : 0.75);
    const ps = av(t, cae, vuelta ? 0.4 : 0.55);
    if (ps <= 0) return;
    const qe = t - cae - 0.4;
    const calma = resp ? 1 - av(t, R, 0.2) : 1;
    const flota = Math.sin(qe * 3) * 5 * ola(qe) * calma;
    const sx = L.cx, sy = L.cy + ESCUDO.dy + (1 - atras(ps)) * -140 + flota;
    // Con ACERTÓ, el escudo del club aparece enseguida (PF, 21/12/2026: «cuando él dice United y yo aprieto, ya debería
    // aparecer»): el giro arranca en el toque y dura 0,3 s (antes 0,45 s, desde 0,05 s después), así el escudo está a
    // los 0,15 s, y el brillo se va en 0,6 s.
    const giro = ve ? av(t, R, 0.3) : 0;
    const delOtroLado = giro > 0.5;
    c.save();
    c.translate(sx, sy);
    c.save();
    c.globalAlpha *= cl(ps * 1.8);
    const entra = 0.8 + 0.2 * easeOut(ps);
    c.scale(Math.max(0.02, Math.abs(Math.cos(giro * Math.PI))) * entra, entra);
    if (delOtroLado) escudoClub(c, cc, 1 - av(t, R + 0.15, 0.6));
    else {
        const late = 1 + 0.06 * Math.max(0, Math.sin(qe * 4)) * ola(qe) * (resp ? 1 - av(t, R, 0.2) : 1);
        escudoIncognita(c, t, col, late);
    }
    c.restore();
    // Debajo del escudo, la placa del resultado: ¡ACERTÓ!, NO ACERTÓ (se lo dijeron) o «DEJALO EN LOS COMENTARIOS».
    const pr = resp ? av(t, R + (ve ? 0.2 : 0.1), 0.3) : 0;
    if (pr > 0) {
        c.translate(0, RESULTADO_DY);
        const s = 0.6 + 0.4 * atras(pr);
        c.scale(s, s);
        c.globalAlpha *= cl(pr * 1.5);
        if (si) placa(c, '¡ACERTÓ!', 64, col.acerto, col.acertoLetra, '#0B0B0B');
        else if (ve) placa(c, ...NO_ACERTO);
        else placa(c, 'DEJALO EN LOS COMENTARIOS', 40, '#0B0B0B', '#FFFFFF', col.acento);
    }
    c.restore();
}
const parejaDe = (r, t) => {
    const p = pasosDe(r);
    let i = 0;
    while (i + 1 < p.length && t >= p[i + 1]) i++;
    return i;
};

// ---------- La cancha: el tablero de la edición (fondo y marco) con las figuritas ----------
// Las figuritas se encargan solas del paso de una pareja a la otra (se dan vuelta): el tablero va siempre «en corte».
function tarjeta(c, t, r, k, i, marcas) {
    c.save();
    c.translate(P.TX + P.TW / 2, P.TY + P.TH / 2 + 4);
    c.scale(ESC_CANCHA, ESC_CANCHA);
    pareja(c, t, r, marcas, i, CANCHA);
    c.restore();
    const resp = respuestaDe(marcas, i, t);
    const desde = pasosDe(r)[i] ?? 0;
    if (r.seg && !resp && t >= desde) P.reloj(c, Math.max(0, r.seg - Math.floor(t - desde)), r.seg, k.acento);
}
// En el resultado, cada pareja: el escudo del club si lo sacó o se lo dijeron (si no, «?») y los apellidos.
function minis(c, cc, si, cx, y, mini) {
    const im = P.imagenDe(cc.esc?.[0]?.src);
    if (si && im) {
        const rr = Math.min(mini / im.naturalWidth, mini / im.naturalHeight);
        c.drawImage(im, cx - (im.naturalWidth * rr) / 2, y + 12 + (mini - im.naturalHeight * rr) / 2, im.naturalWidth * rr, im.naturalHeight * rr);
        return;
    }
    c.font = `800 ${mini}px "Plus Jakarta Sans", system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#0b0b0b';
    c.fillText('?', cx, y + 12 + mini / 2 + 1);
}
const apellido = (placa) => String(placa ?? '').trim().split(/\s+/).pop() ?? '';
const JUNTOS = {
    tarjeta,
    final: (c, t, r, k, marcas) => P.finalCon(c, t, r, k, marcas, { minis, texto: (cc) => `${apellido(cc.placa)} Y ${apellido(cc.placa2)}` })
};
export const dibujarJuntosCancha = (c, t, r, marcas = r.aciertos) => dibujarTablero(c, t, { ...deCancha(r), transicion: 'corte' }, marcas, JUNTOS);

// ---------- El video: solo las figuritas, para encima de la grabación ----------
// Tamaño y altura, con los números de «Escala» y «Posición Y» de CapCut en un proyecto 4K (como Grande, Mediano, Chico).
export const ENCUADRE_JUNTOS = { escala: { min: 0.6, max: 1.2 }, posY: { min: -1600, max: 1600 } };
function encuadreDe(r) {
    const k = Math.max(ENCUADRE_JUNTOS.escala.min, Math.min(ENCUADRE_JUNTOS.escala.max, Number(r.escala) || 1));
    const dy = -Math.max(ENCUADRE_JUNTOS.posY.min, Math.min(ENCUADRE_JUNTOS.posY.max, Number(r.posY) || 0)) / 2;
    return { k, ox: (ANCHO / 2) * (1 - k), oy: (ALTO / 2) * (1 - k) + dy };
}
export const VISTA_JUNTOS = { ancho: ANCHO, alto: 1100 };
export const SALIDA_JUNTOS = { ancho: ANCHO * 2, alto: ALTO * 2 };
// La última pareja queda hasta el final del video, que termina apenas después del final de la ronda (PF, 20/12/2026: que
// no desaparezca).
export const SALE_JUNTOS = 0.5;
export function dibujarJuntosVideo(c, t, r, marcas = r.aciertos, { fondo = true, recorte = false } = {}) {
    const S0 = c.canvas.width / ANCHO;
    const vista = c.canvas.height < ALTO * S0 - 1; // la vista previa de Rondas: la parte de las figuritas
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (fondo && !recorte) {
        c.fillStyle = MAGENTA;
        c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    } else c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    const E = encuadreDe(r);
    if (vista) c.translate(0, -Math.round((((VIDEO.cy - 550) * E.k + E.oy) * S0) / 2) * 2);
    c.translate(E.ox * S0, E.oy * S0);
    c.scale(S0 * E.k, S0 * E.k);
    if (r.carreras.length) pareja(c, t, r, marcas, Math.min(parejaDe(r, t), r.carreras.length - 1), VIDEO);
    c.restore();
}
