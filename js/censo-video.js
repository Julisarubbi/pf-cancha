// «Censo de hinchas» (PF, 21/12/2026): le preguntan a 100 personas de qué equipo son. Hay dos contadores, y cada uno
// cambia en su momento (PF: «el que va sobre 100 siempre se actualiza cuando aparece la persona, mientras que el del
// equipo se actualiza cuando la persona nombra ese equipo»):
//   - El de las personas («37/100»): sale solo de los cortes del video (r.cortes). Cada persona es la toma donde alguien
//     nombró un equipo: las tomas sin respuesta (la introducción, un corte de más) no suman. Si dos contestan en la
//     misma toma, la segunda suma cuando nombra a su equipo.
//   - El de los equipos: un escudo aparece la primera vez que lo nombran; desde la segunda lleva «x2», «x3»… Van
//     ordenados por votos, de a r.porFila por fila; en un empate queda adelante el que llegó primero.
//   - Entran r.max escudos. Llenos, uno nuevo reemplaza al último de los que tienen un solo voto; el siguiente, al que
//     está a su izquierda, y así (PF). Los que tienen dos o más quedan fijos. El voto del reemplazado cuenta igual: si lo
//     nombran de nuevo, vuelve con «x2».
//   - Sin saltitos (la tercera maqueta, la aprobada: «quedó más estilo Punto Fútbol»): cambia el número y, si el equipo
//     pasa a otro, se desliza derecho por encima en 0,15 s, siempre del mismo tamaño.
//   - El número del que ya ganó queda amarillo: cuando al segundo no le alcanza ni con todos los que faltan para la meta
//     (js/ganador.js; PF, 22/12/2026). Si se define con el último voto, un momento después. Empatados al final, ninguno.
//
// La ronda trae: equipos [{ id, nombre, src, cruz? }] (cruz: «de ninguno», la cruz roja), aciertos [{ k, cat, momento }]
// en orden (cat: cuál de equipos), cortes [segundos], meta (100), porFila, max y fin (hasta cuándo dura).
// El video sale sin fondo (transparente o magenta en 4K) y arranca en el segundo 0 del que se cargó: puesto arriba en
// CapCut, calza solo.

import { MAGENTA } from './motor-magenta.js';
import { ganadorDe } from './ganador.js';

export const ANCHO = 1080, ALTO = 1920;
const LETRA = '"Montserrat Numeros", Montserrat, "Plus Jakarta Sans", sans-serif';
const MUEVE = 0.15, ENTRA = 0.06, SALE = 0.08;
export const GANA = 0.6, QUIETO = 1.5; // cuánto después del último voto se pinta el ganador y cuánto queda la tabla
export const MIN_ENTRE = 0.05;

// ---------- Las imágenes ----------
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
const lista = (src) => {
    const im = src ? imagenes.get(src) : null;
    return im instanceof Image ? im : null;
};
// Hasta dónde llega el dibujo de un escudo, sin el aire transparente de abajo (de 0 a 1 del alto): así todos apoyan en
// la misma línea que su número.
const pies = new WeakMap();
function pieDe(im) {
    if (pies.has(im)) return pies.get(im);
    let pie = 1;
    try {
        const alto = 300, ancho = Math.max(1, Math.round((im.naturalWidth / im.naturalHeight) * alto));
        const cv = document.createElement('canvas');
        cv.width = ancho;
        cv.height = alto;
        const c = cv.getContext('2d', { willReadFrequently: true });
        c.drawImage(im, 0, 0, ancho, alto);
        const d = c.getImageData(0, 0, ancho, alto).data;
        let k = d.length - 1;
        while (k > 0 && d[k] < 128) k -= 4;
        if (k > 0) pie = (Math.floor(k / 4 / ancho) + 1) / alto;
    } catch {
        /* queda el alto entero */
    }
    pies.set(im, pie);
    return pie;
}
export async function prepararCenso(r) {
    try {
        await document.fonts?.load(`900 58px "Montserrat Numeros"`, '0123456789x/');
    } catch {
        /* sigue con la del sistema */
    }
    await Promise.all((r.equipos ?? []).map((e) => cargar(e.src)));
}

// ---------- Las cuentas ----------
const enOrden = (marcas) => (marcas ?? []).filter((a) => a.momento < 1e8).slice().sort((a, b) => a.momento - b.momento);
// Cuándo aparece cada persona: el corte de su toma o, si ya habló otra en esa toma, cuando nombra a su equipo.
export function personasCenso(cortes, votos) {
    const cs = (cortes ?? []).slice().sort((a, b) => a - b);
    let i = -1, usado = -1;
    return votos.map((t) => {
        while (i + 1 < cs.length && cs[i + 1] <= t + 0.02) i++;
        if (i >= 0 && i !== usado) {
            usado = i;
            return Math.min(cs[i], t);
        }
        return t;
    });
}
// La tabla después de cada voto: [{ t, q, lista: [equipos a la vista, en orden], n: { equipo: votos }, sale }], donde
// `sale` es el que dejó su lugar. El primero es la tabla vacía.
export function tablasCenso(marcas, max) {
    const out = [{ t: -Infinity, q: null, lista: [], n: {}, sale: null }];
    let vista = [], n = {}, ultimo = max;
    for (const a of marcas) {
        const q = a.cat;
        n = { ...n, [q]: (n[q] ?? 0) + 1 };
        vista = vista.slice();
        let i = vista.indexOf(q), sale = null;
        if (i < 0) {
            if (vista.length < max) {
                vista.push(q);
                i = vista.length - 1;
            } else {
                // Entre los que tienen un solo voto: el que está a la izquierda del último reemplazado y, si no queda
                // ninguno, otra vez desde la derecha.
                const desde = (x) => {
                    for (let j = x; j >= 0; j--) if (n[vista[j]] === 1) return j;
                    return -1;
                };
                let j = desde(ultimo - 1);
                if (j < 0) j = desde(max - 1);
                // Si todos tienen dos o más, solo entra si ya tiene más votos que el último.
                if (j < 0 && n[vista[max - 1]] < n[q]) j = max - 1;
                if (j >= 0) {
                    sale = vista[j];
                    vista[j] = q;
                    ultimo = j;
                    i = j;
                }
            }
        }
        if (i >= 0) {
            let j = i;
            while (j > 0 && n[vista[j - 1]] < n[q]) j--;
            if (j < i) {
                vista.splice(i, 1);
                vista.splice(j, 0, q);
            }
        }
        out.push({ t: a.momento, q, lista: vista, n, sale });
    }
    return out;
}
export const maxDe = (r) => Math.max(1, Math.round(Number(r.max) || 12));
export const porFilaDe = (r) => Math.max(2, Math.min(6, Math.round(Number(r.porFila) || 4)));
// Las cuentas se guardan mientras las marcas sean las mismas (se piden en cada cuadro, y son 100 votos).
let guardado = { clave: '', dato: null };
function cuentas(r, marcas) {
    const v = enOrden(marcas);
    const clave = `${r.meta}|${!!r.enCurso}|${maxDe(r)}|${v.map((a) => `${a.cat}:${a.momento}`).join()}|${(r.cortes ?? []).join()}`;
    if (guardado.clave !== clave) guardado = { clave, dato: { tablas: tablasCenso(v, maxDe(r)), personas: personasCenso(r.cortes, v.map((a) => a.momento)), gano: ganadorDe(v, r.meta, { enCurso: !!r.enCurso, espera: GANA }) } };
    return guardado.dato;
}
// Quién ya ganó, con cuál voto y desde cuándo se pinta: { q, k, t }, o null.
export const ganaCenso = (r) => cuentas(r, r.aciertos).gano;
export const ultimoVoto = (r) => (r.aciertos ?? []).reduce((x, a) => (a.momento < 1e8 ? Math.max(x, a.momento) : x), 0);
export const finCenso = (r) => Math.max(ultimoVoto(r) + 0.5, Number.isFinite(r.fin) ? r.fin : 0);
// Los votos de cada equipo, de más a menos: [[equipo, votos]…].
export function votosCenso(r) {
    const t = cuentas(r, r.aciertos).tablas.at(-1);
    const orden = [...t.lista, ...Object.keys(t.n).map(Number).filter((q) => !t.lista.includes(q))];
    return orden.map((q) => [q, t.n[q]]).sort((a, b) => b[1] - a[1]);
}

// ---------- El dibujo ----------
const cl = (x) => Math.max(0, Math.min(1, x));
const tramo = (t, a, d) => cl((t - a) / d);
const lerp = (a, b, q) => a + (b - a) * q;
const suave = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const BORDE = 46, ARRIBA = 1235; // el margen de los costados de la plantilla de portada y el centro de la primera fila
const BORDE_LETRA = 0.21; // el borde negro de los números, en partes de su tamaño (la mitad queda por fuera)
function numero(c, s, x, y, tam, color, lado = 'center', linea = 'middle') {
    c.font = `900 ${tam}px ${LETRA}`;
    c.textAlign = lado;
    c.textBaseline = linea;
    c.lineJoin = 'round';
    c.strokeStyle = '#000000';
    c.lineWidth = tam * BORDE_LETRA;
    c.strokeText(s, x, y);
    c.fillStyle = color;
    c.fillText(s, x, y);
}
// El escudo y su número apoyan en la misma línea (PF, 21/12/2026: «tiene que coincidir la base de ambos»).
// Los números, del tamaño de los que PF les ponía a mano en sus censos (21/12/2026: «están algo chicos»).
const BASE = 0.5, NUMERO = 0.47, NUMERO_GENTE = 92;
function escudo(c, e, x, y, T, alfa, votos, color) {
    if (alfa <= 0 || !e) return;
    c.save();
    c.globalAlpha = alfa;
    c.translate(x, y);
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.5)';
    c.shadowBlur = T * 0.09;
    c.shadowOffsetY = T * 0.034;
    if (e.cruz) {
        const R = T * 0.483;
        c.translate(0, T * BASE - R);
        c.fillStyle = '#FFFFFF';
        c.beginPath();
        c.arc(0, 0, R, 0, Math.PI * 2);
        c.fill();
        c.shadowColor = 'transparent';
        c.fillStyle = '#E8112D';
        c.beginPath();
        c.arc(0, 0, R * 0.907, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#FFFFFF';
        c.lineWidth = R * 0.233;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(-R * 0.372, -R * 0.372);
        c.lineTo(R * 0.372, R * 0.372);
        c.moveTo(R * 0.372, -R * 0.372);
        c.lineTo(-R * 0.372, R * 0.372);
        c.stroke();
    } else {
        const im = lista(e.src);
        if (im) {
            const s = (T * 1.04) / Math.max(im.naturalWidth, im.naturalHeight);
            c.imageSmoothingQuality = 'high';
            c.drawImage(im, (-im.naturalWidth * s) / 2, T * BASE - im.naturalHeight * s * pieDe(im), im.naturalWidth * s, im.naturalHeight * s);
        } else {
            // Sin escudo: un círculo con la inicial.
            c.translate(0, T * (BASE - 0.45));
            c.fillStyle = '#24352A';
            c.beginPath();
            c.arc(0, 0, T * 0.45, 0, Math.PI * 2);
            c.fill();
            c.shadowColor = 'transparent';
            c.fillStyle = '#FFFFFF';
            c.font = `${T * 0.5}px Anton, Impact, sans-serif`;
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            c.fillText(String(e.nombre ?? '?').slice(0, 1).toUpperCase(), 0, 0);
        }
    }
    c.restore();
    // El borde negro termina en la base del escudo: no asoma por debajo.
    if (votos > 1) numero(c, `x${votos}`, 0, T * (BASE - (NUMERO * BORDE_LETRA) / 2), T * NUMERO, color, 'center', 'alphabetic');
    c.restore();
}
// La escena entera, en el cuadro de 1080 × 1920.
function escena(c, t, r, marcas) {
    const { tablas, personas, gano } = cuentas(r, marcas);
    const cols = porFilaDe(r);
    const celda = (ANCHO - 2 * BORDE) / cols;
    const T = Math.min(178, celda * 0.78);
    const lugar = (i) => ({ x: BORDE + celda * ((i % cols) + 0.5), y: ARRIBA + Math.floor(i / cols) * T * 1.36 });
    let gente = 0;
    while (gente < personas.length && personas[gente] <= t) gente++;
    if (gente) numero(c, r.meta ? `${gente}/${r.meta}` : String(gente), BORDE + 16, ARRIBA - T / 2 - 72, NUMERO_GENTE, '#FFFFFF', 'left');
    let v = 0;
    while (v + 1 < tablas.length && tablas[v + 1].t <= t) v++;
    if (!v) return;
    const antes = tablas[v - 1], ahora = tablas[v];
    const m = suave(tramo(t, ahora.t, MUEVE));
    const E = r.equipos ?? [];
    if (ahora.sale !== null) {
        const p = lugar(antes.lista.indexOf(ahora.sale));
        escudo(c, E[ahora.sale], p.x, p.y, T, 1 - tramo(t, ahora.t, SALE), 1, '#FFFFFF');
    }
    // El que suma, al final: pasa por encima de los demás.
    const orden = ahora.lista.map((q, i) => [q, i]).sort((a, b) => (a[0] === ahora.q) - (b[0] === ahora.q));
    for (const [q, i] of orden) {
        const p = lugar(i), j = antes.lista.indexOf(q);
        const color = gano && q === gano.q && t >= gano.t ? '#FFD23F' : '#FFFFFF';
        if (j < 0) escudo(c, E[q], p.x, p.y, T, tramo(t, ahora.t, ENTRA), ahora.n[q], color);
        else {
            const o = lugar(j);
            escudo(c, E[q], lerp(o.x, p.x, m), lerp(o.y, p.y, m), T, 1, ahora.n[q], color);
        }
    }
}

// ---------- El video ----------
export const VISTA_CENSO = { ancho: ANCHO, alto: 860 }; // en Rondas, la franja de la gráfica
const VISTA_DESDE = 1010;
export const SALIDA_CENSO = { ancho: ANCHO * 2, alto: ALTO * 2 };
export const ENCUADRE_CENSO = { escala: { min: 0.5, max: 1 }, posY: { min: -1600, max: 1600 } };
function encuadreDe(r) {
    const k = Math.max(ENCUADRE_CENSO.escala.min, Math.min(ENCUADRE_CENSO.escala.max, Number(r.escala) || 1));
    const dy = -Math.max(ENCUADRE_CENSO.posY.min, Math.min(ENCUADRE_CENSO.posY.max, Number(r.posY) || 0)) / 2;
    return { k, ox: (ANCHO / 2) * (1 - k), oy: (ALTO / 2) * (1 - k) + dy };
}
export function dibujarCensoVideo(c, t, r, marcas = r.aciertos, { fondo = true, recorte = false } = {}) {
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
