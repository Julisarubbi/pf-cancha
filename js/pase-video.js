// El tablero de «Adivinar la transferencia» (PF, 19/12/2026), dibujado para el video limpio (1920 × 1080) y para la
// cancha. Es un juego de ediciones como «¿Qué equipo falta?» (mismo fondo, marco, colores, transiciones, placa y reloj:
// ver dibujarTablero en js/falta-video.js), con su motor propio: el jugador va como silueta negra con la placa sin el
// nombre («———», como en «Adivinar el jugador por su carrera», js/quien-video.js), y abajo el pase, que es lo que más
// se ve: el escudo del club de donde salió, un cartel con forma de flecha con lo que se pagó («€45.000.000») o «LIBRE»
// adentro, y el escudo del club al que fue; debajo del cartel, el año (si se escribió) en su etiqueta, que sigue en la
// gráfica del ACERTÓ. Con ACERTÓ, la silueta se vuelve la foto y la placa dice el nombre; si no sabe, «DEJALO EN LOS
// COMENTARIOS».
//
// La ronda es la de falta con juego: 'pase'; cada carrera trae esc: [de dónde salió, adónde fue], monto y anio.

import { prepararFalta, dibujarTablero, pasosDe, cajaDeFoto, tonosDe, deCarrera, piezas as P } from './falta-video.js';
import { figuraOculta, placaOculta, selloYReloj } from './quien-video.js';

export const prepararPase = (r) => prepararFalta(r);

// ---------- Medidas (en el tablero de 694 × 390) ----------
// Lo que importa es el pase (PF, 19/12/2026: «la gente se va a basar en los escudos, el monto, el año y la flecha para
// adivinar»): escudos grandes. La foto, casi del tamaño de los otros juegos (PF, 22/12/2026: «nos queda poco espacio
// para la foto del jugador»): era de 144 de alto y pasó a 184; los escudos, de 136 a 130.
const ESCUDO = 130; // el lado de cada escudo
const SEPARA = 205; // del centro del tablero al centro de cada escudo
// La fila del pase, con el mismo aire arriba (hasta la placa del nombre, con su sombra) que abajo (hasta el borde de la
// gráfica): PF, 19/12/2026. La placa (alto 44, sombra 5) termina en TY + 190 − SUBE_PLACA + 22 + 5.
const SUBE_PLACA = 6; // cuánto más arriba va la placa del nombre
const ACHICA = (190 - SUBE_PLACA) / 190; // la foto, para que siga apoyada en la placa
const FIN_PLACA = 190 - SUBE_PLACA + 22 + 5;
const FILA = P.TY + FIN_PLACA + (P.TH - FIN_PLACA - ESCUDO) / 2; // arriba de los escudos
const MEDIO = FILA + ESCUDO / 2; // la altura del medio de los escudos, que es la de la flecha
// Agrandada, la foto crece para abajo (ver cajaFoto en js/falta-video.js): acá se corta en el borde de abajo de la
// placa, así nunca asoma detrás de la flecha y se puede acercar la cara (PF, 22/12/2026).
const PIE_FOTO = P.TY + 190 - SUBE_PLACA + 22;
const CX = P.TX + P.TW / 2;

// ---------- El ritmo (PF, 22/12/2026) ----------
// El pase se lee como una historia («primero el escudo del Atlético y después el del Mónaco»): el escudo del club de
// donde sale, la flecha que sale disparada con el monto adentro, el escudo adonde llega, que aparece cuando la punta lo
// alcanza, y el año, que cae abajo. De a poco pero encimados, así no se hace largo.
// La velocidad depende del tiempo que haya («va a depender mucho de cuánto tiempo tengamos»): el pase se ve completo
// cuando pasó el 40 % del tiempo hasta la respuesta y a la mitad ya está todo quieto. Con 2 segundos o más, a los 0,8 s
// (más tranquilo no va); con 1, a los 0,4; con medio, a los 0,2. Si todavía no contestó (en la cancha, o en Cargar video
// antes de marcarlo), como si hubiera 1 segundo.
// Con «sale», el tablero nuevo (la silueta y la placa) llega desde la derecha mientras el anterior se va; con «fundido»,
// el anterior se apaga encima; con «corte» y en el primero de todos, el escudo entra enseguida; con «barrido», cada
// pieza entra cuando la franja le pasa por encima.
const CASCADA = { de: 0.05, flecha: 0.13, vuela: 0.2, a: 0.28, anio: 0.36, cae: 0.14, escudo: 0.2 }; // con 1 segundo
const RITMO = { min: 0.3, max: 2 };
const frena = (x) => (x >= 1 ? 1 : x <= 0 ? 0 : 1 - (1 - x) ** 3); // arranca rápido y se acomoda de a poco
const avanza = (t, desde, dura) => (t < desde ? 0 : dura > 0 ? frena((t - desde) / dura) : 1);
// Cuántas veces más lento (o más rápido) que con 1 segundo entra el pase i: son los segundos que hay hasta su respuesta
// (o hasta que aparece el que sigue, si no contestó).
function ritmoDe(r, i) {
    const p = pasosDe(r);
    const hay = (r.aciertos?.find((a) => a.k === i)?.momento ?? p[i + 1]) - p[i];
    return Number.isFinite(hay) ? Math.max(RITMO.min, Math.min(RITMO.max, hay)) : 1;
}
// Los tiempos de cada transición (ver TRANSICIONES en js/falta-video.js). El cambio de tablero no se apura más que con 1
// segundo: ya son 0,12 s.
function ritmo(r, i, tipo) {
    const k = ritmoDe(r, i), q = Math.max(1, k);
    if (tipo === 'sale') return { dura: 0.12 * q, entra: 0.03 * q, llega: 0.27 * q, aclara: 0.12 * q, curva: frena };
    if (tipo === 'barrido') return { dura: Math.max(0.2, Math.min(0.5, 0.32 * k)), entra: 0.1 };
    if (tipo === 'fundido') return { dura: 0.2 * q, entra: 0 };
    return { dura: 0, entra: 0 };
}
const entraDesde = (r, i) => pasosDe(r)[i] + (i > 0 ? ritmo(r, i, P.transicionDe(r)).entra : 0);

// El monto como va escrito: «LIBRE», o el número con sus puntos y el signo que haya puesto PF («€45.000.000»).
export function textoMonto(m) {
    const t = String(m ?? '').trim();
    if (!t) return '';
    if (/^libre$/i.test(t)) return 'LIBRE';
    return t.toUpperCase();
}

// Cada escudo aparece subiendo un poco y creciendo, en `dura` segundos.
function escudo(c, t, src, cx, desde, dura) {
    const p = avanza(t, desde, dura);
    const im = P.imagenDe(src);
    if (p <= 0 || !im) return;
    const s = 0.7 + 0.3 * p;
    c.save();
    c.globalAlpha *= Math.min(1, 1.5 * p);
    c.translate(cx, FILA + ESCUDO / 2 + 14 * (1 - p));
    c.scale(s, s);
    const r = Math.min(ESCUDO / im.naturalWidth, ESCUDO / im.naturalHeight);
    const dw = im.naturalWidth * r, dh = im.naturalHeight * r;
    c.shadowColor = 'rgba(0,0,0,0.35)';
    c.shadowOffsetY = 3 * P.EY;
    c.shadowBlur = 4 * P.EY;
    c.drawImage(im, -dw / 2, -dh / 2, dw, dh);
    c.restore();
}
// ---------- El cartel que es la flecha (PF, 19/12/2026: «la etiqueta que es la flecha me pareció extraordinaria») ----------
// Un cartel inclinado como la placa del nombre, con la punta de flecha a la derecha y el monto adentro (Anton), con su
// sombra; abajo, el año en una etiqueta chica con los mismos colores, para que se note sobre cualquier fondo. Los tres
// colores se eligen en la edición (tonos.flecha, tonos.flechaSombra y tonos.flechaLetra); si no, negro, la sombra de
// la placa y blanco.
const HEX = /^#[0-9a-f]{6}$/i;
export function coloresFlecha(r) {
    const t = r?.tonos ?? {};
    return {
        flecha: HEX.test(t.flecha ?? '') ? t.flecha.toUpperCase() : '#0B0B0B',
        flechaSombra: HEX.test(t.flechaSombra ?? '') ? t.flechaSombra.toUpperCase() : tonosDe(r).sombra,
        flechaLetra: HEX.test(t.flechaLetra ?? '') ? t.flechaLetra.toUpperCase() : '#FFFFFF'
    };
}
const ALTO_CARTEL = 50, PUNTA_CARTEL = 26, ENTRE = 10;
const ALTO_ANIO = 29, LETRA_ANIO = 22, AIRE_ANIO = 28; // la etiqueta del año: chica, siempre abajo de la flecha
const ANCHO_MAX = 2 * (SEPARA - ESCUDO / 2) - 24; // entre los dos escudos, con aire
const inclina = (h) => Math.tan((10 * Math.PI) / 180) * (h / 2);
// El monto en partes: el signo de la moneda (€, US$, $…) más chico y el número. «LIBRE», entero.
function partesMonto(texto) {
    const m = texto.match(/^([^\d]*?)\s*(\d[\d.,]*\s*\S*)$/);
    return m && m[1] ? [[m[1], 0.82], [m[2], 1]] : [[texto, 1]];
}
function medirPartes(c, partes, tam) {
    return partes.map(([t, k]) => {
        c.font = `${tam * k}px Anton, Impact, sans-serif`;
        return c.measureText(t).width;
    });
}
function escribirPartes(c, partes, tam, x, cy, color) {
    const anchos = medirPartes(c, partes, tam);
    c.font = `${tam}px Anton, Impact, sans-serif`;
    const y = cy + c.measureText('0').actualBoundingBoxAscent / 2;
    c.fillStyle = color;
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    partes.forEach(([t, k], i) => {
        c.font = `${tam * k}px Anton, Impact, sans-serif`;
        c.fillText(t, x, y);
        x += anchos[i];
    });
}
// La forma del cartel: el lado izquierdo inclinado (como la placa) y la punta a la derecha.
function formaCartel(c, x0, y0, w, h, color) {
    const d = inclina(h);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x0 + d, y0);
    c.lineTo(x0 + w - PUNTA_CARTEL, y0);
    c.lineTo(x0 + w, y0 + h / 2);
    c.lineTo(x0 + w - PUNTA_CARTEL, y0 + h);
    c.lineTo(x0 - d, y0 + h);
    c.closePath();
    c.fill();
}
// cy: el centro del cartel. Sale disparado desde el primer escudo en `desde`, y en `dura` segundos la punta llega al otro
// lado, con el monto que se va destapando adentro.
function cartel(c, t, monto, cy, col, desde, dura) {
    const p = avanza(t, desde, dura);
    if (p <= 0) return;
    // El cartel es siempre el mismo (PF, 19/12/2026: «la flecha no varía»): del tamaño de un signo y 9 cifras
    // («€999.999.999»), con la misma letra; 3 millones, 200 millones o «LIBRE» van centrados adentro.
    const partes = partesMonto(monto);
    const sobra = 26 + 18 + PUNTA_CARTEL; // aire a la izquierda, a la derecha y la punta
    const medir = (ps, tam) => medirPartes(c, ps, tam).reduce((a, b) => a + b, 0);
    const modelo = medir(partesMonto('€999.999.999'), 36);
    const tam = modelo + sobra > ANCHO_MAX ? Math.floor((36 * (ANCHO_MAX - sobra)) / modelo) : 36;
    const w = Math.min(ANCHO_MAX, medir(partesMonto('€999.999.999'), tam) + sobra), h = ALTO_CARTEL;
    // Solo si alguien escribe algo más largo que eso, la letra se achica para entrar.
    const largo = medir(partes, tam);
    const tamTexto = largo > w - sobra ? Math.max(16, Math.floor((tam * (w - sobra)) / largo)) : tam;
    const anchoTexto = medir(partes, tamTexto);
    const x0 = CX - w / 2, y0 = cy - h / 2;
    const corta = PUNTA_CARTEL + 14; // de punta sola, al arrancar
    const va = p < 1 ? corta + (w - corta) * p : w;
    c.save();
    formaCartel(c, x0 + 5, y0 + 5, va, h, col.flechaSombra);
    formaCartel(c, x0, y0, va, h, col.flecha);
    if (p < 1) {
        c.beginPath();
        c.rect(x0 - 10, y0, va - PUNTA_CARTEL + 6, h);
        c.clip();
    }
    escribirPartes(c, partes, tamTexto, x0 + (w - PUNTA_CARTEL - anchoTexto) / 2, cy, col.flechaLetra);
    c.restore();
}
// La muestra del cartel para «El marco y los colores» (PF, 20/12/2026: «que te muestre cómo quedaría la flecha, con su
// sombra y el color de su letra»): el cartel y la etiqueta del año con las mismas piezas que en el video, centrados en
// cx, sin animación. `col`: { flecha, flechaSombra, flechaLetra }.
export function muestraCartel(c, cx, cy, col, monto = '€45.000.000', anio = '2025/26') {
    const sobra = 26 + 18 + PUNTA_CARTEL;
    const partes = partesMonto(monto);
    const w = medirPartes(c, partesMonto('€999.999.999'), 36).reduce((a, b) => a + b, 0) + sobra, h = ALTO_CARTEL;
    const arriba = cy - (ALTO_CARTEL + ENTRE + ALTO_ANIO) / 2;
    const x0 = cx - w / 2, y0 = arriba;
    formaCartel(c, x0 + 5, y0 + 5, w, h, col.flechaSombra);
    formaCartel(c, x0, y0, w, h, col.flecha);
    const anchoTexto = medirPartes(c, partes, 36).reduce((a, b) => a + b, 0);
    escribirPartes(c, partes, 36, x0 + (w - PUNTA_CARTEL - anchoTexto) / 2, y0 + h / 2, col.flechaLetra);
    c.font = `${LETRA_ANIO}px Anton, Impact, sans-serif`;
    const wa = Math.max(c.measureText('0000').width, c.measureText(anio).width) + AIRE_ANIO;
    const ya = arriba + ALTO_CARTEL + ENTRE + ALTO_ANIO / 2;
    P.inclinado(c, cx + 4, ya + 4, wa, ALTO_ANIO, col.flechaSombra);
    P.inclinado(c, cx, ya, wa, ALTO_ANIO, col.flecha);
    P.textoCentrado(c, anio, cx, ya, `${LETRA_ANIO}px Anton, Impact, sans-serif`, col.flechaLetra, 0.5);
}
// El año en su etiqueta (inclinada, con la sombra), centrada en cy.
function etiquetaAnio(c, t, anio, cy, col, desde, dura) {
    const p = avanza(t, desde, dura);
    if (p <= 0 || !anio) return;
    c.font = `${LETRA_ANIO}px Anton, Impact, sans-serif`;
    const w = Math.max(c.measureText('0000').width, c.measureText(anio).width) + AIRE_ANIO; // siempre del ancho de un año
    c.save();
    c.globalAlpha *= p;
    c.translate(CX, cy - 8 * (1 - p));
    P.inclinado(c, 4, 4, w, ALTO_ANIO, col.flechaSombra);
    P.inclinado(c, 0, 0, w, ALTO_ANIO, col.flecha);
    P.textoCentrado(c, anio, 0, 0, `${LETRA_ANIO}px Anton, Impact, sans-serif`, col.flechaLetra, 0.5);
    c.restore();
}
// El pase: los dos escudos, la flecha con el monto y el año. `e`: cuándo entra cada uno y cuánto tarda (ver comienzos).
function fila(c, t, cc, e, col) {
    const [de, a] = cc.esc;
    if (de) escudo(c, t, de.src, CX - SEPARA, e.de, e.escudo);
    if (a) escudo(c, t, a.src, CX + SEPARA, e.a, e.escudo);
    // La flecha, siempre a la altura del medio de los escudos, tenga año o no; el año, abajo (PF, 22/12/2026: «la
    // flecha siempre debe ir centrada con los escudos… el año que vaya abajo»).
    cartel(c, t, textoMonto(cc.monto), MEDIO, col, e.flecha, e.vuela);
    etiquetaAnio(c, t, String(cc.anio ?? '').trim(), MEDIO + ALTO_CARTEL / 2 + ENTRE + ALTO_ANIO / 2, col, e.anio, e.cae);
}
// Cuándo entra cada pieza del pase i (de, flecha, a, anio) y cuánto tarda (escudo, vuela, cae): ver «El ritmo».
function comienzos(r, i) {
    const tipo = i > 0 ? P.transicionDe(r) : 'corte';
    const k = ritmoDe(r, i), C = CASCADA;
    if (tipo === 'barrido') {
        // La flecha la destapa la franja, que la cruza de izquierda a derecha.
        const { dura } = ritmo(r, i, tipo), q = Math.min(1, k);
        const pasa = (x) => pasosDe(r)[i] + P.pasaBarrido(x + 8, MEDIO, dura);
        return { de: pasa(CX - SEPARA - ESCUDO / 2), flecha: pasa(CX - ANCHO_MAX / 2), a: pasa(CX + SEPARA - ESCUDO / 2), anio: pasa(CX - 60), escudo: C.escudo * q, vuela: 0, cae: C.cae * q };
    }
    const p = pasosDe(r)[i] - (tipo === 'corte' ? C.de * k : 0); // sin transición, el primer escudo entra enseguida
    return { de: p + C.de * k, flecha: p + C.flecha * k, a: p + C.a * k, anio: p + C.anio * k, escudo: C.escudo * k, vuela: C.vuela * k, cae: C.cae * k };
}
function tarjeta(c, t, r, k, i, marcas) {
    const cc = r.carreras[i];
    const desde = entraDesde(r, i);
    const resp = marcas.find((a) => a.k === i && t >= a.momento);
    // La placa del nombre, apenas más arriba que en las otras gráficas, y la foto apenas más chica para seguir apoyada
    // en ella.
    c.save();
    c.beginPath();
    c.rect(P.TX, P.TY, P.TW, PIE_FOTO - P.TY);
    c.clip();
    c.translate(CX, P.TY);
    c.scale(ACHICA, ACHICA);
    c.translate(-CX, -P.TY);
    figuraOculta(c, cc, t, resp);
    c.restore();
    c.save();
    c.translate(0, -SUBE_PLACA);
    placaOculta(c, t, cc, k, resp);
    c.restore();
    fila(c, t, cc, comienzos(r, i), coloresFlecha(deCarrera(r, cc)));
    selloYReloj(c, t, r, k, i, resp, desde, pasosDe(r));
}
// En el resultado, cada tarjeta: los dos escudos con una flechita, y el nombre si lo sacó (si no, «?»).
function minis(c, cc, si, cx, y, mini) {
    const ancho = mini * 2 + 22;
    const x0 = cx - ancho / 2;
    cc.esc.slice(0, 2).forEach((e, j) => {
        const im = P.imagenDe(e.src);
        if (!im) return;
        const rr = Math.min(mini / im.naturalWidth, mini / im.naturalHeight);
        const ex = x0 + j * (mini + 22);
        c.drawImage(im, ex + (mini - im.naturalWidth * rr) / 2, y + 12 + (mini - im.naturalHeight * rr) / 2, im.naturalWidth * rr, im.naturalHeight * rr);
    });
    const my = y + 12 + mini / 2;
    c.save();
    c.strokeStyle = '#0b0b0b';
    c.lineWidth = 2.6;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(cx - 6, my);
    c.lineTo(cx + 6, my);
    c.moveTo(cx + 2, my - 4);
    c.lineTo(cx + 6, my);
    c.lineTo(cx + 2, my + 4);
    c.stroke();
    c.restore();
}
const PASE = {
    ritmo,
    tarjeta,
    final: (c, t, r, k, marcas) => P.finalCon(c, t, r, k, marcas, { minis, texto: (cc, si) => (si ? P.corto(cc.placa) : '?') })
};
// La caja de la foto en este tablero (ver ACHICA), solo lo que se ve (hasta la placa), para marcarla y tocarla en las
// vistas previas.
export function cajaDeFotoPase(cc) {
    const k = cajaDeFoto(cc);
    if (!k) return null;
    const y = P.TY + (k.y - P.TY) * ACHICA;
    return { ...k, x: CX + (k.x - CX) * ACHICA, y, w: k.w * ACHICA, h: Math.min(k.h * ACHICA, PIE_FOTO - y) };
}
export function marcarFotoPase(c, cc) {
    const k = cajaDeFotoPase(cc);
    if (!k) return;
    c.save();
    c.setTransform(c.canvas.width / P.W, 0, 0, c.canvas.height / P.H, 0, 0);
    c.strokeStyle = '#19e065';
    c.lineWidth = 2.5;
    c.setLineDash([8, 5]);
    c.strokeRect(k.x - 2, k.y - 2, k.w + 4, k.h + 4);
    c.restore();
}
export const dibujarPase = (c, t, r, marcas = r.aciertos) => dibujarTablero(c, t, r, marcas, PASE);
