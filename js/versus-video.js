// «Versus» (PF, 22/12/2026), para «¿Messi o Cristiano?» a 100 personas: dos círculos fijos, uno a cada lado, con los votos
// de cada uno arriba. Copiado del que PF armaba a mano: las medidas, el título del principio y el amarillo.
//   - Arranca con la pregunta («¿MESSI O RONALDO?») arriba de los círculos; se funde y entran los dos ceros (r.entra).
//   - El número cambia en el momento en que la persona elige, sin animación.
//   - El del que ya ganó queda amarillo: cuando al otro no le alcanza con los que faltan (js/ganador.js; de 100, al
//     llegar a 51).
// La ronda trae: jugadores [{ id, nombre, foto }] (el de la izquierda y el de la derecha), titulo ('' sin título), meta
// (100), aciertos [{ k, cat, momento }] en orden (cat: 0 izquierda, 1 derecha), entra (cuándo van los contadores) y fin.
// El video sale sin fondo (transparente o magenta en 4K) y arranca en el segundo 0 del que se cargó.

import { MAGENTA } from './motor-magenta.js';
import { ganadorDe } from './ganador.js';

export const ANCHO = 1080, ALTO = 1920;
const NUMEROS = '"Montserrat Numeros", Montserrat, "Plus Jakarta Sans", sans-serif';
const TITULOS = '"Montserrat Titulos", Montserrat, "Plus Jakarta Sans", sans-serif';
const CENTROS = [290, 790], Y = 1465, LADO = 480; // los círculos
const Y_NUMERO = 1203, TAM = 125, BORDE = 0.17; // la base de los números, su tamaño y su borde negro
const Y_TITULO = 1191, TAM_TITULO = 49, MAX_TITULO = 940;
const AMARILLO = '#F3C60E';
export const ENTRA = 0.6, FUNDE = 0.2; // cuándo aparecen los contadores, si no se eligió, y lo que tarda el fundido
export const GANA = 0.6, QUIETO = 1.5, MIN_ENTRE = 0.05;

const imagenes = new Map();
function cargar(src) {
    if (!src) return Promise.resolve(null);
    if (imagenes.has(src)) return Promise.resolve(imagenes.get(src));
    const p = new Promise((ok) => {
        const im = new Image();
        im.onload = () => ok(im);
        im.onerror = () => ok(null);
        im.src = src;
    });
    imagenes.set(src, p);
    p.then((im) => (im ? imagenes.set(src, im) : imagenes.delete(src)));
    return p;
}
export async function prepararVersus(r) {
    try {
        await Promise.all([document.fonts?.load('900 58px "Montserrat Numeros"', '0123456789'), document.fonts?.load('900 49px "Montserrat Titulos"', '¿MESSI?')]);
    } catch {
        /* sigue con la del sistema */
    }
    await Promise.all((r.jugadores ?? []).map((j) => cargar(j.foto)));
}

// ---------- Las cuentas ----------
const enOrden = (marcas) => (marcas ?? []).filter((a) => a.momento < 1e8).slice().sort((a, b) => a.momento - b.momento);
export const ultimoVoto = (r) => (r.aciertos ?? []).reduce((x, a) => (a.momento < 1e8 ? Math.max(x, a.momento) : x), 0);
export const finVersus = (r) => Math.max(ultimoVoto(r) + 0.5, Number.isFinite(r.fin) ? r.fin : 0);
export const votosVersus = (r) => [0, 1].map((q) => enOrden(r.aciertos).filter((a) => a.cat === q).length);
// Cuándo entran los contadores: sin elegir, a los 0,6 s; siempre antes del primer voto.
export const hastaEntra = (r) => Math.max(0, (enOrden(r.aciertos)[0]?.momento ?? Infinity) - 0.1);
export const entraVersus = (r) => Math.min(hastaEntra(r), Math.max(0, Number.isFinite(r.entra) ? r.entra : ENTRA));
export const ganaVersus = (r, marcas = r.aciertos) => ganadorDe(enOrden(marcas), r.meta, { enCurso: !!r.enCurso, espera: GANA });

// ---------- El dibujo ----------
const cl = (x) => Math.max(0, Math.min(1, x));
function letra(c, s, x, y, tam, fuente, color, borde) {
    c.font = `900 ${tam}px ${fuente}`;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.lineJoin = 'round';
    c.strokeStyle = '#000000';
    c.lineWidth = tam * borde;
    c.strokeText(s, x, y);
    c.fillStyle = color;
    c.fillText(s, x, y);
}
function escena(c, t, r, marcas) {
    const v = enOrden(marcas);
    const n = [0, 0];
    for (const a of v) if (a.momento <= t) n[a.cat === 1 ? 1 : 0]++;
    const gano = ganaVersus(r, marcas);
    const entra = entraVersus(r);
    const titulo = String(r.titulo ?? '').trim().toUpperCase();
    [0, 1].forEach((q) => {
        const j = r.jugadores?.[q], im = j?.foto ? imagenes.get(j.foto) : null;
        if (im instanceof Image) {
            c.imageSmoothingQuality = 'high';
            c.drawImage(im, CENTROS[q] - LADO / 2, Y - LADO / 2, LADO, LADO);
        } else {
            c.fillStyle = '#24352A';
            c.beginPath();
            c.arc(CENTROS[q], Y, LADO / 2, 0, Math.PI * 2);
            c.fill();
            c.fillStyle = '#FFFFFF';
            c.font = '190px Anton, Impact, sans-serif';
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            c.fillText(String(j?.nombre || '?').slice(0, 1).toUpperCase(), CENTROS[q], Y + 8);
        }
    });
    // Se cruzan: la pregunta termina de irse mientras aparecen los ceros.
    const seVa = entra + (entra > 0 ? FUNDE / 2 : 0);
    if (titulo && t < seVa) {
        c.save();
        c.globalAlpha = cl((seVa - t) / FUNDE);
        c.font = `900 ${TAM_TITULO}px ${TITULOS}`;
        const tam = TAM_TITULO * Math.min(1, MAX_TITULO / c.measureText(titulo).width);
        letra(c, titulo, ANCHO / 2, Y_TITULO, tam, TITULOS, '#FFFFFF', 0.15);
        c.restore();
    }
    const alfa = titulo || entra > 0 ? cl((t - entra + 1 / 60) / (FUNDE / 2)) : 1;
    if (alfa > 0) {
        c.save();
        c.globalAlpha = alfa;
        [0, 1].forEach((q) => letra(c, String(n[q]), CENTROS[q], Y_NUMERO, TAM, NUMEROS, gano && gano.q === q && t >= gano.t ? AMARILLO : '#FFFFFF', BORDE));
        c.restore();
    }
}

// ---------- El video ----------
export const VISTA_VERSUS = { ancho: ANCHO, alto: 760 }; // en Rondas, la franja de la gráfica
const VISTA_DESDE = 1020;
export const SALIDA_VERSUS = { ancho: ANCHO * 2, alto: ALTO * 2 };
export const ENCUADRE_VERSUS = { escala: { min: 0.5, max: 1 }, posY: { min: -1600, max: 1600 } };
function encuadreDe(r) {
    const { escala, posY } = ENCUADRE_VERSUS;
    const k = Math.max(escala.min, Math.min(escala.max, Number(r.escala) || 1));
    const dy = -Math.max(posY.min, Math.min(posY.max, Number(r.posY) || 0)) / 2;
    return { k, ox: (ANCHO / 2) * (1 - k), oy: (ALTO / 2) * (1 - k) + dy };
}
export function dibujarVersusVideo(c, t, r, marcas = r.aciertos, { fondo = true, recorte = false } = {}) {
    const S0 = c.canvas.width / ANCHO;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (fondo && !recorte) {
        c.fillStyle = MAGENTA;
        c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    } else c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    if (c.canvas.height < ALTO * S0 - 1) {
        c.scale(S0, S0);
        c.translate(0, -VISTA_DESDE);
    } else {
        const Q = encuadreDe(r);
        c.translate(Q.ox * S0, Q.oy * S0);
        c.scale(S0 * Q.k, S0 * Q.k);
    }
    escena(c, t, r, marcas);
    c.restore();
}
