// «Pirámide» («¿Neymar entra en el top 100, 75, 50… de la historia de Brasil?»), dibujada desde una ronda, sobre el
// fondo magenta o sin fondo (ver docs/formatos-magenta.md). La usan la vista previa de la pantalla de marcar, el video
// en 4K y la pantalla del video de la cámara.
//
// Cómo va (lo decidió PF el 16/12/2026, sobre los videos de referencia de PF y de Bolavip):
// - Una pirámide con un escalón por cada número que pregunta, en el orden del audio: abajo el primero (100) y arriba el
//   último (3). Cada escalón con su número.
// - Cada SÍ llena su escalón de verde (de abajo hacia arriba, PF 16/12/2026) y el NO, de rojo. El escalón que se está preguntando
//   (desde APARECE, o desde la respuesta anterior) se ilumina y se apaga, latiendo (ver «se ilumina» más abajo).
// - La gráfica del jugador (`propio`) va al costado izquierdo, pegada a la pirámide, a la altura del último escalón en
//   el que entró: sube con cada SÍ.
// - Si al final nombra a los de arriba (el top 3), sus gráficas aparecen en fila arriba de la punta, a medida que los
//   nombra (con un saltito).
//
// La ronda trae items: [{ id, nombre, src }] en el orden en que se preguntan: los escalones (su nombre es el número:
// «100», «Top 75»…) y, después, los de arriba (cualquier otro nombre). aciertos: [{ i, cat, momento, aparece? }] con
// cat 0 = SÍ, 1 = NO (en los de arriba, la marca es cuándo aparece). propio: { nombre, src }, el jugador.

import { MAGENTA, ANCHO, ALTO, seg, tramo, suave, frena, cargarEscudos, imagen, dibujarSuelto, bordesSuaves } from './motor-magenta.js';
import { HEX } from './comun.js';

export const VISTA = { ancho: ANCHO, alto: 900 };
export const SALIDA = { ancho: ANCHO * 2, alto: ALTO * 2 };
export const palabrasDe = (r) => (r.palabras?.length === 2 ? r.palabras : ['SÍ', 'NO']);
const OSCURO = '#0E1511';
// Los colores (PF los cambia en el paso 1 o en la ronda, en Ajustes): el del SÍ, el del NO y el de los escalones sin
// contestar. Se guardan en r.tonos; lo que falte o no sea un color, el de siempre.
export const TONOS = { si: '#19E065', no: '#FF4757', base: '#0E1511' };
export const tonosDe = (r) => Object.fromEntries(Object.entries(TONOS).map(([k, v]) => [k, HEX.test(r?.tonos?.[k] ?? '') ? r.tonos[k].toUpperCase() : v]));
export const coloresDe = (r) => {
    const t = tonosDe(r);
    return [t.si, t.no];
};
// La letra sobre un color: oscura sobre los claros y blanca sobre los oscuros.
export function letraSobre(hex) {
    const n = parseInt(hex.slice(1), 16), [R, G, B] = [n >> 16, (n >> 8) & 255, n & 255];
    return 0.299 * R + 0.587 * G + 0.114 * B > 150 ? OSCURO : '#FFFFFF';
}
const luminosidad = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
};
// Mezcla dos colores: f = 0, el primero; f = 1, el segundo.
const mezclar = (h1, h2, f) => {
    const a = parseInt(h1.slice(1), 16), b = parseInt(h2.slice(1), 16);
    const m = (s) => Math.round(((a >> s) & 255) * (1 - f) + ((b >> s) & 255) * f);
    return '#' + ((1 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)).toString(16).slice(1);
};
const rgba = (hex, a) => {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};

// Los escalones son los que tienen un número en el nombre («100», «Top 75»); los demás, los de arriba.
export const numeroDe = (it) => {
    const m = /^\s*(?:top\s*)?(\d{1,4})\s*$/i.exec(it?.nombre ?? '');
    return m ? m[1] : null;
};
export const esEscalon = (it) => numeroDe(it) !== null;

// ---------- Tamaño y lugar ----------
export const ENCUADRE = { escala: { min: 0.6, max: 1.1 }, posY: { min: -1600, max: 1600 } };
export function encuadreDe(r) {
    const k = Math.max(ENCUADRE.escala.min, Math.min(ENCUADRE.escala.max, Number(r.escala) || 1));
    const dy = -Math.max(ENCUADRE.posY.min, Math.min(ENCUADRE.posY.max, Number(r.posY) || 0)) / 2;
    return { k, ox: (ANCHO / 2) * (1 - k), oy: (ALTO / 2) * (1 - k) + dy };
}

// ---------- La pirámide ----------
// En medidas de 1080 × 1920: corrida a la derecha, para dejar lugar al jugador a la izquierda.
const CXP = 640; // el centro de la pirámide
const BASE = 720; // el ancho de abajo
const ABAJO = 1740, PUNTA = 1080; // la base y la punta
const HUECO = 7; // entre escalones
// La gráfica del jugador crece a medida que sube (PF, 16/12/2026: «en el top 5 queda muy chiquita»): mide JUGADOR
// abajo de todo y JUGADOR_ARRIBA en el último escalón, en proporción a la altura a la que llegó.
const JUGADOR = 190, JUGADOR_ARRIBA = 300;
const ARRIBA_D = 160; // las de los de arriba
const RIEL = 165; // el riel del jugador, a la izquierda
const DORADO = '#F5C542';
// Dónde va el i-ésimo de arriba (centro): el 1 en la punta, el 2 a la izquierda y el 3 a la derecha, más abajo.
function lugarArriba(i) {
    const alto = PUNTA - ARRIBA_D / 2 - 34;
    if (i === 0) return [CXP, alto];
    if (i === 1) return [CXP - ARRIBA_D * 1.02, alto + 70];
    if (i === 2) return [CXP + ARRIBA_D * 1.02, alto + 70];
    const fila = i - 3; // los que siguen, en fila más arriba
    return [CXP + (fila % 3 - 1) * ARRIBA_D * 1.05, alto - ARRIBA_D * (1 + Math.floor(fila / 3))];
}
const ancho = (y) => (BASE * (y - PUNTA)) / (ABAJO - PUNTA); // el ancho de la pirámide a la altura y
function escalones(n) {
    const h = (ABAJO - PUNTA - HUECO * (n - 1)) / Math.max(1, n);
    return Array.from({ length: n }, (_, k) => {
        const y1 = ABAJO - k * (h + HUECO), y0 = y1 - h;
        return { y0, y1, yc: (y0 + y1) / 2, h };
    });
}
// La forma de un escalón (un trapecio; el de arriba, un triángulo), en píxeles del lienzo.
function trazar(c, S, e, arriba) {
    c.beginPath();
    if (arriba) c.moveTo(CXP * S, PUNTA * S);
    else {
        c.moveTo((CXP - ancho(e.y0) / 2) * S, e.y0 * S);
        c.lineTo((CXP + ancho(e.y0) / 2) * S, e.y0 * S);
    }
    c.lineTo((CXP + ancho(e.y1) / 2) * S, e.y1 * S);
    c.lineTo((CXP - ancho(e.y1) / 2) * S, e.y1 * S);
    c.closePath();
}

// ---------- Preparar ----------
const LETRA_FAMILIA = "Anton, Impact, 'Arial Narrow', sans-serif";
let anton = null;
const cargarAnton = () => (anton ??= document.fonts?.load(`100px ${LETRA_FAMILIA}`).catch(() => {}) ?? Promise.resolve());
export async function prepararPiramide(r) {
    await cargarAnton();
    await cargarEscudos([...r.items.filter((it) => !esEscalon(it)).map((x) => x.src), r.propio?.src].filter(Boolean));
}

// ---------- Los tiempos ----------
// La pirámide aparece en r.desde (APARECE en el primero, en la pantalla del video), o desde el principio. Las
// respuestas van en orden, con un poquito entre una y otra (pueden ir muy seguidas: «sí… sí… sí»).
const MIN_ENTRE = 0.15;
export function tiempos(r) {
    const desde = Number.isFinite(r.desde) ? r.desde : 0;
    const pregunta = r.items.map((_, k) => {
        const elegido = r.aciertos[k]?.aparece ?? r.aparece?.[k];
        if (Number.isFinite(elegido)) return elegido;
        return k ? (r.aciertos[k - 1]?.momento ?? Infinity) + 0.5 : desde + 0.3;
    });
    return { desde, n: 0, entra: pregunta, llega: pregunta, pregunta };
}
export const cuantosPasan = () => 0;
export const presentacionQuePasa = () => [];
export function minimoRespuesta(r, k) {
    if (!k) return 0;
    const antes = r.aciertos[k - 1]?.momento ?? 0;
    return Math.max(antes + MIN_ENTRE, r.aciertos[k]?.aparece ?? 0);
}
export function maximoRespuesta(r, k) {
    const otra = r.aciertos[k + 1];
    return otra ? otra.momento - MIN_ENTRE : Infinity;
}
// APARECE (el entrevistador pregunta el escalón): después de la respuesta anterior y antes de la suya.
export function limitesAparece(r, k) {
    const antes = r.aciertos[k - 1], este = r.aciertos[k];
    if (!k || !antes || !este) return [0, 0];
    return [antes.momento + 0.05, este.momento - 0.05];
}
export const apareceDe = (r, k) => tiempos(r).pregunta[k];
export function limitesPresentacion(r) {
    const m0 = r.aciertos[0]?.momento;
    return [0, m0 === undefined ? Infinity : Math.max(0, m0 - 0.3)];
}
export const inicioVideo = (r) => Math.max(0, Math.floor((tiempos(r).desde - 1) * 60) / 60);

// ---------- La presentación (SE ACHICA) ----------
// Cuándo se achica el jugador: va en la primera respuesta (`achica`, para correrla en la ronda); en la pantalla del
// video, mientras todavía no hay respuestas, en r.achica. Sin marca, no hay presentación.
const ACHICA = 0.7; // segundos que tarda en achicarse e ir a su lugar
const GRANDE_D = 700; // el jugador grande de la presentación
export function achicaDe(r) {
    const a = r.aciertos?.[0]?.achica;
    if (Number.isFinite(a)) return a;
    return Number.isFinite(r.achica) ? r.achica : null;
}
// Antes de la primera respuesta (que llegue a su lugar antes de que se pinte el 100).
export function limitesAchica(r) {
    const m0 = r.aciertos?.[0]?.momento;
    return [0, Number.isFinite(m0) ? Math.max(0, m0 - ACHICA) : Infinity];
}

// Cuánto se corre todo a la derecha en el momento t para que quede centrado (ver dibujarPiramide). Usa las proporciones
// del PNG del jugador: uno más alto que ancho ocupa menos de costado.
function corrimientoDe(r, t, marcas) {
    const im = r.propio?.src ? imagen(r.propio.src) : null;
    if (!im?.naturalWidth) return 0;
    const asp = im.naturalWidth / Math.max(im.naturalWidth, im.naturalHeight);
    const idx = r.items.map((it, k) => k).filter((k) => esEscalon(r.items[k]));
    if (!idx.length) return 0;
    const E2 = escalones(idx.length);
    let izq;
    const achica = achicaDe(r);
    const p = achica !== null ? suave(tramo(t, achica, achica + ACHICA)) : 1;
    if (p < 1) {
        // En la presentación (y mientras se achica): el jugador grande, al costado.
        const x0 = CXP - 330, d = GRANDE_D + (JUGADOR - GRANDE_D) * p;
        izq = x0 + (RIEL - x0) * p - (d * asp) / 2;
    } else {
        // Jugando: el tamaño que tiene según la altura a la que llegó (igual que al dibujarlo).
        const piso = E2[0].yc, tope = (j) => E2[j].yc + (j === E2.length - 1 ? E2[j].h * 0.18 : 0);
        let y = piso;
        idx.forEach((k, j) => {
            const a = marcas[k];
            if (!a || t < a.momento || a.cat !== 0) return;
            y += (tope(j) - y) * frena(tramo(t, a.momento, a.momento + SUBE));
        });
        const alto = Math.max(0, Math.min(1, (piso - y) / Math.max(1, piso - tope(E2.length - 1))));
        izq = RIEL - ((JUGADOR + (JUGADOR_ARRIBA - JUGADOR) * alto) * asp) / 2;
    }
    return (ANCHO - (CXP + BASE / 2) - izq) / 2;
}

// ---------- Dibujar ----------
// El escalón se llena de abajo hacia arriba y el jugador sube a la par, a la altura del borde del llenado (PF,
// 16/12/2026: que la parte izquierda acompañe la subida y no salte al otro escalón).
const PINTA = 0.5; // segundos que tarda en llenarse un escalón
const SUBE = PINTA; // y el jugador, en subir con él
const APARECE = 0.35; // el saltito de los de arriba
// t: segundo del video. marcas: las respuestas que cuentan. Con fondo: false, sin el magenta. Con recorte: true, como
// sobre el magenta (escalones sin transparencia) pero sin fondo y con bordes suaves: el video le pone el fondo en
// bloques (motor-magenta.js).
export function dibujarPiramide(c, t, r, marcas = r.aciertos, { fondo = true, recorte = false } = {}) {
    const S0 = c.canvas.width / ANCHO;
    const vista = c.canvas.height < ALTO * S0 - 1;
    const liso = !fondo || vista;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (fondo && !recorte) {
        c.fillStyle = MAGENTA;
        c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    } else {
        c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    }
    bordesSuaves(liso || recorte);
    const E = encuadreDe(r);
    if (vista) c.translate(0, -Math.round((((PUNTA - 260) * E.k + E.oy) * S0) / 4) * 4);
    c.translate(Math.round((E.ox * S0) / 4) * 4, Math.round((E.oy * S0) / 4) * 4);
    const S = S0 * E.k;
    const ti = tiempos(r);
    const T = tonosDe(r);
    // Siempre centrado (PF, 16/12/2026): en cada momento, el conjunto (del borde izquierdo del jugador, como esté en ese
    // momento, al borde derecho de la base) queda con el mismo aire de cada lado. Como el jugador cambia de a poco, el
    // conjunto se corre de a poco, a la par: cuando se achica (le hace lugar) y unos 2 px por escalón mientras sube.
    c.translate(corrimientoDe(r, t, marcas) * S, 0);
    // Entra con un saltito en r.desde.
    const entrada = suave(tramo(t, ti.desde, ti.desde + 0.35));
    if (t < ti.desde) {
        c.restore();
        bordesSuaves(false);
        return;
    }
    if (entrada < 1) {
        const k = 0.85 + 0.15 * entrada;
        c.globalAlpha = entrada;
        c.translate(CXP * S * (1 - k), ((PUNTA + ABAJO) / 2) * S * (1 - k));
        c.scale(k, k);
    }
    const idx = r.items.map((it, k) => k).filter((k) => esEscalon(r.items[k]));
    const E2 = escalones(idx.length);
    // La presentación (PF, 16/12/2026): si hay marca de SE ACHICA, hasta ahí el jugador está grande al costado de la
    // pirámide, detrás de ella y con los pies en la base; en la marca se achica y va a su lugar en el riel, y el riel y
    // la línea aparecen recién cuando llega. Sin la marca, arranca chico, en su lugar.
    const intro = { listo: true, riel: 1 };
    const achica = achicaDe(r);
    if (r.propio?.src && achica !== null) {
        const p = suave(tramo(t, achica, achica + ACHICA));
        intro.listo = p >= 1;
        intro.riel = tramo(t, achica + ACHICA * 0.6, achica + ACHICA + 0.25);
        // Se dibuja después del riel (más abajo): el jugador va siempre adelante del riel (PF, 16/12/2026).
        if (!intro.listo) intro.dibujar = () => {
            const y1 = ABAJO - JUGADOR / 2, x0 = CXP - 330, y0 = ABAJO - GRANDE_D / 2;
            const d = GRANDE_D + (JUGADOR - GRANDE_D) * p;
            // Detrás de la pirámide: no se dibuja donde está ella, aunque sus escalones sean transparentes.
            c.save();
            c.beginPath();
            c.rect(-ANCHO * S, -ALTO * S, ANCHO * 3 * S, ALTO * 3 * S);
            c.moveTo(CXP * S, (PUNTA - 4) * S);
            c.lineTo((CXP + BASE / 2 + 6) * S, (ABAJO + 4) * S);
            c.lineTo((CXP - BASE / 2 - 6) * S, (ABAJO + 4) * S);
            c.closePath();
            c.clip('evenodd');
            dibujarSuelto(c, S, imagen(r.propio.src), x0 + (RIEL - x0) * p, y0 + (y1 - y0) * p, d, false);
            c.restore();
        };
    }
    // El que se está preguntando: el primer escalón sin respuesta, desde que se pregunta.
    const siguiente = idx.find((k) => !(marcas[k] && t >= marcas[k].momento));
    idx.forEach((k, j) => {
        const e = E2[j], it = r.items[k], a = marcas[k];
        const arriba = j === idx.length - 1;
        const contesto = a && t >= a.momento;
        // El NO sacude su escalón un instante.
        const sacude = contesto && a.cat === 1 ? Math.sin(tramo(t, a.momento, a.momento + 0.45) * Math.PI * 6) * 9 * (1 - tramo(t, a.momento, a.momento + 0.45)) : 0;
        c.save();
        c.translate(sacude * S, 0);
        // Fondo oscuro (sobre el magenta, sin transparencia).
        // El que se está preguntando se ilumina y se apaga, latiendo (PF, 16/12/2026: el borde que titilaba casi no se
        // notaba). La luz es blanca; sobre escalones casi blancos, donde aclarar no se ve, es el color del SÍ. Al
        // iluminarse también se vuelve menos transparente.
        const actual = k === siguiente && t >= ti.pregunta[k];
        const brillo = actual ? 0.5 - 0.5 * Math.cos((t - ti.pregunta[k]) * Math.PI * 2.4) : 0;
        const luz = luminosidad(T.base) > 225 ? T.si : '#FFFFFF';
        const opaco = liso ? 0.62 : 1;
        trazar(c, S, e, arriba);
        c.fillStyle = rgba(mezclar(T.base, luz, 0.65 * brillo), opaco + (1 - opaco) * 0.6 * brillo);
        c.fill();
        // El color de la respuesta, de abajo hacia arriba (como un vaso que se llena).
        let p = 0;
        if (contesto) {
            p = frena(tramo(t, a.momento, a.momento + PINTA));
            c.save();
            trazar(c, S, e, arriba);
            c.clip();
            const x0 = (CXP - ancho(e.y1) / 2) * S - 2, w = ancho(e.y1) * S + 4;
            const lleno = (e.h + 4) * p; // desde 2 abajo del escalón hasta 2 arriba
            c.fillStyle = a.cat === 0 ? T.si : T.no;
            c.fillRect(x0, (e.y1 + 2 - lleno) * S, w, lleno * S);
            c.restore();
        }
        // El borde: blanco; el del que se está preguntando, un poco más grueso.
        const grueso = actual ? 4 : 3;
        trazar(c, S, e, arriba);
        c.lineJoin = 'round';
        c.lineWidth = grueso * S;
        c.strokeStyle = '#FFFFFF';
        c.stroke();
        // El número (PF, 16/12/2026: solo el número, sin «TOP»). En la punta (un triángulo), más chico.
        const tam = arriba ? Math.min(e.h * 0.5, 42) : Math.min(e.h * 0.72, 58);
        c.textBaseline = 'alphabetic';
        c.textAlign = 'center';
        c.fillStyle = contesto && p > 0.5 ? letraSobre(a.cat === 0 ? T.si : T.no) : letraSobre(T.base);
        // Centrado por el dibujo de los números (no por la caja de la letra, que con Anton lo deja alto), así el número
        // queda en el medio del escalón, a la altura de la línea del jugador.
        const yCentro = arriba ? e.y1 - tam * 0.62 : e.yc;
        c.font = `${tam * S}px ${LETRA_FAMILIA}`;
        const m = c.measureText(numeroDe(it));
        const alto = m.actualBoundingBoxAscent - m.actualBoundingBoxDescent;
        c.fillText(numeroDe(it), CXP * S, yCentro * S + alto / 2);
        c.restore();
    });
    // El jugador, en un riel a la izquierda: sube con cada SÍ hasta la altura del escalón al que llegó, y una línea lo une
    // a ese escalón. El riel marca cada escalón (en verde, los que ya pasó).
    if (r.propio?.src && intro.riel > 0) {
        c.save();
        c.globalAlpha *= intro.riel; // con presentación, el riel y la línea aparecen cuando el jugador llega a su lugar
        // Descansa a la altura del centro del último escalón lleno (su línea va al medio del escalón, PF 16/12/2026);
        // mientras se llena el siguiente, sube hasta el centro de ese, con la misma curva y el mismo tiempo que el
        // llenado: arrancan y terminan juntos.
        // Arranca a la altura del primer escalón (nunca por debajo de la pirámide): con su SÍ no se mueve, le sale la línea.
        const piso = E2[0].yc;
        const tope = (j) => E2[j].yc + (j === E2.length - 1 ? E2[j].h * 0.18 : 0); // en la punta, un poco más abajo (es un triángulo)
        let y = piso, llego = -1, q = 1;
        idx.forEach((k, j) => {
            const a = marcas[k];
            if (!a || t < a.momento || a.cat !== 0) return;
            q = frena(tramo(t, a.momento, a.momento + SUBE));
            y += (tope(j) - y) * q;
            llego = j;
        });
        const alto = Math.max(0, Math.min(1, (piso - y) / Math.max(1, piso - tope(E2.length - 1))));
        const dJ = JUGADOR + (JUGADOR_ARRIBA - JUGADOR) * alto;
        const xJ = RIEL; // eje fijo: crece parejo para los dos lados, sin correrse (PF, 16/12/2026)
        c.save();
        c.lineCap = 'round';
        c.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        c.lineWidth = 4 * S;
        c.beginPath();
        c.moveTo(RIEL * S, piso * S);
        c.lineTo(RIEL * S, tope(E2.length - 1) * S);
        c.stroke();
        // El riel, verde hasta donde llegó (sube con él); una marca a la altura de cada escalón.
        if (y < piso) {
            c.strokeStyle = T.si;
            c.lineWidth = 6 * S;
            c.beginPath();
            c.moveTo(RIEL * S, piso * S);
            c.lineTo(RIEL * S, y * S);
            c.stroke();
        }
        E2.forEach((e, j) => {
            const paso = j <= llego && y <= tope(j) + 0.5;
            c.strokeStyle = paso ? T.si : '#FFFFFF';
            c.lineWidth = (paso ? 6 : 4) * S;
            c.beginPath();
            c.moveTo((RIEL - 13) * S, tope(j) * S);
            c.lineTo((RIEL + 13) * S, tope(j) * S);
            c.stroke();
        });
        // La línea hasta el escalón (cuando ya llegó a uno).
        if (llego >= 0) {
            const xIni = xJ + dJ * 0.42;
            const borde = CXP - ancho(y) / 2 - 10;
            const xFin = llego === 0 ? xIni + (borde - xIni) * q : borde; // la primera vez, la línea sale de él hacia la pirámide
            if (xFin > xIni) {
                c.strokeStyle = T.si;
                c.lineWidth = 5 * S;
                c.setLineDash([12 * S, 10 * S]);
                c.beginPath();
                c.moveTo(xIni * S, y * S);
                c.lineTo(xFin * S, y * S);
                c.stroke();
                c.setLineDash([]);
                c.fillStyle = T.si;
                c.beginPath();
                c.arc(xFin * S, y * S, 8 * S, 0, Math.PI * 2);
                c.fill();
            }
        }
        c.restore();
        c.restore();
        // Abajo de todo, con los pies en la base de la pirámide (la línea le sale de abajo); a medida que sube se va
        // centrando en la línea, y en el último escalón la línea le sale del medio (PF, 16/12/2026).
        const yJ = y - (dJ / 2 - (ABAJO - piso)) * (1 - alto);
        if (intro.listo) dibujarSuelto(c, S, imagen(r.propio.src), xJ, yJ, dJ, q >= 1);
    }
    intro.dibujar?.(); // el jugador de la presentación, adelante del riel
    // Los de arriba: coronan la pirámide. El primero que nombra, en la punta y más alto; el segundo a la izquierda y el
    // tercero a la derecha, un poco más abajo, siguiendo la forma de la pirámide. Cada uno cae en su lugar con su número
    // (el 1, dorado). Si nombra más de 3, los demás siguen en fila arriba.
    const corona = r.items.map((it, k) => k).filter((k) => !esEscalon(r.items[k]) && marcas[k] && t >= marcas[k].momento);
    corona.forEach((k, i) => {
        const a = marcas[k];
        const q = tramo(t, a.momento, a.momento + APARECE);
        const [x, yc] = lugarArriba(i);
        const cae = (1 - frena(Math.min(1, q * 1.4))) * 90; // cae desde arriba
        const salto = q < 1 ? 1 + 0.1 * Math.sin(q * Math.PI) : 1;
        const d = ARRIBA_D * salto;
        c.save();
        c.globalAlpha *= Math.min(1, q * 3);
        dibujarSuelto(c, S, imagen(r.items[k].src), x, yc - cae, d, q >= 1);
        // Su número, abajo a la derecha.
        const rB = 24, bx = x + ARRIBA_D * 0.36, by = yc - cae + ARRIBA_D * 0.38;
        c.fillStyle = i === 0 ? DORADO : '#FFFFFF';
        c.strokeStyle = OSCURO;
        c.lineWidth = 3 * S;
        c.beginPath();
        c.arc(bx * S, by * S, rB * S, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = OSCURO;
        c.font = `${rB * 1.25 * S}px ${LETRA_FAMILIA}`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(String(i + 1), bx * S, (by + 1.5) * S);
        c.restore();
    });
    c.restore();
    bordesSuaves(false);
}

// ---------- Sonidos y duración ----------
// SÍ suena a correcto, NO a error, y cada uno de los de arriba, un pop.
export const WOOSH = { min: 0, max: 0 };
// Y cuando se achica el jugador, un woosh.
export function eventosPiramide(r) {
    const achica = achicaDe(r);
    return [...r.aciertos.map((a) => ({ tipo: !esEscalon(r.items[a.i]) ? 'pop' : a.cat === 0 ? 'si' : 'no', t: a.momento })), ...(achica !== null ? [{ tipo: 'otra', t: achica }] : [])]
        .filter((e) => e.t >= 0)
        .sort((a, b) => a.t - b.t);
}
export function duracionPiramide(r) {
    const ultimo = Math.max(0, ...r.aciertos.map((a) => a.momento));
    return Math.round((ultimo + SUBE + 2.5) * 10) / 10;
}
