// La pantalla de cortes: la gráfica del juego, en el tiempo del video terminado (qué se ve en cada momento, con los cortes puestos).
// Es una parte de la pantalla de cortes (js/camara-pantalla.js), que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la
// base (js/camara-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import * as CO from './camara-cortes.js';
import * as SU from './subtitulos.js';
import { LIVIANA, livianaAhora, pista, rondaCortada, s, entre, enElGancho, ponerCamaraEn, graficaEn, comoSeVe, pintarColor, losSubs, suLed, SUBS, cursor, cualSale, alCuadro, dibujarLed, bordes, clavesEnPista, losBloques, marcasEnPista, pantalla } from './camara-base.js';
import { pintarLimites, pintarLogo, pintarRaya } from './camara-logo.js';
import { chica, irASolapa, conDedo } from './camara-elegir.js';

// ---------- Dibujar ----------
// La gráfica en el segundo t de la cámara, en un lienzo de ancho × alto. La dibuja el motor en una hoja aparte (borra lo
// que hay abajo) y se pega encima.
// ---------- La gráfica, en el tiempo del terminado ----------
// Lo que se saca entre dos pedazos se le saca también a la ronda (rondaEnOtroTiempo): así un corte no se come una transición
// (PF, 23/12/2026). { r, seg(t): el segundo de esa ronda en el t de la cámara, inicio, previa, fin }. El gancho, y los juegos
// con reloj, van con la ronda como es. Se arma de nuevo solo si cambiaron los cortes o el lugar.
// Desde qué segundo hasta cuál de la pista se ve la gráfica, en lo que no es el gancho.
export function dondeVa() {
    const X = rondaCortada(), L = pista(), p = L.find((x) => x.i >= 0), de = (t) => p.va + t - X.seg(p.desde);
    return [de(X.inicio), de(X.fin)];
}
// Mientras suena, más liviana si hace falta (PF, 29/12/2026: «¿hay manera de que se vea más fluido?»; en su iPhone la vista
// previa con la gráfica del 11 ideal iba a unos 13 cuadros por segundo). Casi todo el tiempo se va en pintar la gráfica con
// todos sus puntos, y la pantalla del celular tiene tres por cada uno que se ve. Si la pantalla no llega a tiempo (lo mide
// `medirVuelta`), la gráfica se pinta con menos puntos solo mientras suena: se ve un poco menos nítida y mucho más
// fluida. En pausa vuelve entera, y el video terminado no cambia: ese se arma aparte, cuadro por cuadro.
// (Los escalones, LIVIANA, y cuál toca ahora, livianaAhora, están en la base: los usa también la corrección de color.)
const LENTA = 26; // milisegundos entre una vuelta y la otra: más que esto son menos de 38 por segundo, y se nota
const VUELTAS = 12; // cuántas se miran antes de decidir
// Se llama en cada vuelta de la pantalla, con si está sonando. Baja un escalón (o dos, si va muy lenta) y no vuelve a subir
// hasta salir de la pantalla: si subiera, iría y vendría.
export function medirVuelta(suena) {
    const ahora = performance.now(), paso = ahora - (s.vueltaAntes ?? ahora);
    s.vueltaAntes = ahora;
    if (suena !== s.sonaba) {
        // Empezó o paró: se cuenta de nuevo, y se pinta otra vez (entera, si paró).
        Object.assign(s, { sonaba: suena, vueltasContadas: 0, vueltasSuma: 0, sinDibujar: true });
        return;
    }
    if (!suena || paso > 400) return; // una pausa larga (otra pestaña, un salto) no es que vaya lenta
    s.vueltasContadas++;
    s.vueltasSuma += paso;
    if (s.vueltasContadas < VUELTAS) return;
    const media = s.vueltasSuma / s.vueltasContadas, antes = s.liviana ?? 0;
    Object.assign(s, { vueltasContadas: 0, vueltasSuma: 0 });
    if (media > LENTA) s.liviana = Math.min(LIVIANA.length - 1, antes + (media > LENTA * 1.7 ? 2 : 1));
    if (s.liviana !== antes) s.sinDibujar = true;
}
export function dibujar() {
    const lienzo = document.getElementById('cam-grafica');
    if (!lienzo || !s?.preparada || !s.dura) return;
    s.sinDibujar = false;
    const w = entre(Math.round(lienzo.clientWidth * (window.devicePixelRatio || 1) * livianaAhora()), 360, 1080), h = Math.round((w * 16) / 9);
    if (lienzo.width !== w) Object.assign(lienzo, { width: w, height: h });
    const c = lienzo.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, w, h);
    s.vista ??= graficaEn({});
    s.vista(c, s.t, w, h, enElGancho());
    if (!enElGancho()) for (const sub of losSubs()) SU.dibujarSubtitulo(c, sub, s.t, w, h);
    // La cámara, con la escala de este momento.
    const como = comoSeVe();
    ponerCamaraEn(s.video, como);
    pintarColor(como);
    pintarLogo(w, h);
    pintarRaya();
    clearTimeout(s.tLimites);
    if (s.video.paused) s.tLimites = setTimeout(pintarLimites, 90);
}
export function alCambiarTamano() {
    if (!s) return;
    s.sinDibujar = true;
    if (s.video && s.chica !== chica()) {
        s.chica = !s.chica; // la ventana pasó de ancha a angosta, o al revés: el panel es otro
        if (!s.chica && s.solapa === 'cortar') irASolapa('camara');
        pantalla.pintarPanel();
    }
    dibujarOnda();
}
// La línea de cerca: el sonido de la cámara alrededor del cursor, que queda en el medio, con los pedazos pegados, los cortes,
// las respuestas y los fotogramas clave.
export const ALTO_CLAVES = 20; // lo de abajo de la línea, donde se agarran los fotogramas
// Con lugar (en la compu) va por carriles, como en CapCut: los segundos, la gráfica con sus respuestas, los subtítulos y el sonido.
// En el celular, apretado: los nombres arriba y los subtítulos encima del sonido.
export function carriles(h) {
    if (h < 116) return { arriba: 14, cy: 16 + (h - 30) / 2, onda: h - 32, subs: SUBS.arriba, led: SUBS.arriba, alto: SUBS.alto, manija: 11 };
    const alto = h < 180 ? 17 : 22, subs = 20 + alto, led = subs + (s?.tramos && losSubs().length ? alto + 2 : 0), arriba = led + (s?.ronda.carteles?.length && suLed() ? alto + 2 : 0);
    return { anchos: true, graf: 18, subs, led, alto, arriba, cy: (arriba + h) / 2, onda: h - arriba - 14, manija: 15 };
}
// Cada cuánto va un segundo en la regla, para que no se pisen.
const PASOS_REGLA = [0.5, 1, 2, 5, 10, 15, 30, 60];
function dibujarRegla(x, w, T, medio, D) {
    const paso = PASOS_REGLA.find((p) => (p / T) * w >= 74) ?? 120, enX = (u) => w / 2 + ((u - medio) / T) * w, chico = paso / 5;
    x.textBaseline = 'middle';
    x.font = "600 10px 'Plus Jakarta Sans', system-ui, sans-serif";
    for (let k = Math.max(0, Math.floor((medio - T / 2) / chico)); k * chico <= Math.min(D, medio + T / 2) + 1e-6; k++) {
        const u = k * chico, q = Math.round(enX(u)), entero = k % 5 === 0;
        x.fillStyle = entero ? '#5d6f64' : '#2c3a32';
        x.fillRect(q, entero ? 2 : 9, 1, entero ? 12 : 5);
        if (!entero) continue;
        const seg = Math.floor(u + 1e-6);
        x.fillStyle = '#93a59a';
        x.fillText(`${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}${u - seg > 0.01 ? `,${Math.round((u - seg) * 10)}` : ''}`, q + 4, 7);
    }
}
export function dibujarOnda() {
    const c = document.getElementById('cam-onda');
    if (!c || !s?.tramos || !c.clientWidth) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) Object.assign(c, { width: Math.round(w * dpr), height: Math.round(h * dpr) });
    const x = c.getContext('2d'), L = pista(), medio = s.centro ?? cursor(), T = s.ventana, enX = (u) => w / 2 + ((u - medio) / T) * w;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.clearRect(0, 0, w, h);
    const K = carriles(h), { arriba, cy } = K, cual = enElGancho() ? -1 : cualSale(), va = dondeVa();
    if (K.anchos) dibujarRegla(x, w, T, medio, CO.duraPista(L));
    for (const p of L) {
        const a = Math.max(0, enX(p.va)), b = Math.min(w, enX(p.va + p.hasta - p.desde));
        if (b <= a) continue;
        x.fillStyle = p.i < 0 ? '#3a3212' : p.i === cual && L.length > 1 ? '#22352a' : '#16211a';
        x.fillRect(a, arriba, b - a, h - arriba);
        if (K.anchos) x.fillRect(a, K.graf, b - a, K.alto);
        x.fillStyle = p.i < 0 ? '#d9b64a' : p.i === cual || !K.anchos ? '#6fa583' : '#5b8a6d';
        const enT = (q) => p.desde + medio + ((q - w / 2) / w) * T - p.va;
        if (s.onda) for (let q = Math.floor(a); q < b; q++) {
            const k0 = Math.floor(enT(q) * 100), k1 = Math.max(k0 + 1, Math.floor(enT(q + 1) * 100));
            let v = 0;
            for (let k = Math.max(0, k0); k < Math.min(s.onda.length, k1); k++) v = Math.max(v, s.onda[k]);
            const e = Math.max(0.6, (v * K.onda) / 2);
            x.fillRect(q, cy - e, 1, e * 2);
        }
        // Dónde está la gráfica (verde): en su carril o, apretado, abajo.
        const [ga, gb] = verdeEn(p, va), desde = Math.max(-6, enX(ga)), hasta = Math.min(w + 6, enX(gb));
        x.fillStyle = '#1a8a48';
        if (gb > ga && hasta > desde) {
            if (!K.anchos) x.fillRect(desde, h - 5, hasta - desde, 5);
            else {
                x.beginPath();
                x.roundRect(desde + 0.5, K.graf, Math.max(1, hasta - desde - 1), K.alto, 4);
                x.fill();
            }
        }
        if (p.i < 0) {
            x.fillStyle = '#ffd34d';
            x.fillRect(a, arriba, b - a, 3);
        }
    }
    // Cada respuesta.
    x.font = `700 ${K.alto > 17 ? 12 : K.anchos ? 11 : 10}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    x.textBaseline = 'middle';
    let libre = -Infinity;
    for (const { a, u } of respuestasEnPista()) {
        const q = enX(u);
        if (q < -120 || q > w + 4) continue;
        x.fillStyle = K.anchos ? 'rgba(255,255,255,.28)' : 'rgba(255,255,255,.75)';
        x.fillRect(q - 0.5, arriba, 1, h - arriba);
        x.fillStyle = K.anchos ? '#FFFFFF' : 'rgba(255,255,255,.75)';
        if (K.anchos) x.fillRect(q - 1, K.graf, 2, K.alto);
        const texto = String(s.juego.etiqueta(s.ronda, a)?.corto ?? '');
        if (q < libre || !texto) continue;
        x.fillText(texto, q + (K.anchos ? 6 : 3), K.anchos ? K.graf + K.alto / 2 + 0.5 : 7);
        libre = q + x.measureText(texto).width + 10;
    }
    // Las manijas: en un corte, la entera, que lo corre; donde hay algo borrado (y en las puntas), media de cada lado, que
    // estira o achica ese pedazo. Amarilla si ahí hay algo para recuperar.
    const dedo = conDedo(), suyo = dedo && (s.manijas ?? null) !== null ? L.find((p) => p.i === s.manijas) : null;
    for (const b of bordes()) {
        const q = enX(b.u);
        if (q < -12 || q > w + 12) continue;
        x.fillStyle = b.hay ? '#ffd34d' : '#FFFFFF';
        if (dedo) {
            x.globalAlpha = b.que === 'corte' || b.hay ? 1 : 0.4;
            x.fillRect(q - 1, arriba, 2, h - arriba);
            x.globalAlpha = 1;
            continue;
        }
        if (b.que === 'corte') {
            x.fillRect(q - 1, arriba, 2, h - arriba);
            x.beginPath();
            x.roundRect(q - 5, cy - K.manija, 10, 2 * K.manija, 4);
            x.fill();
            x.fillStyle = '#16211a';
            x.fillRect(q - 1.5, cy - 5, 1, 10);
            x.fillRect(q + 0.5, cy - 5, 1, 10);
            continue;
        }
        const izq = b.que === 'hasta';
        x.globalAlpha = b.hay ? 1 : 0.55;
        x.fillRect(izq ? q - 2 : q + 0.5, arriba, 1.5, h - arriba);
        x.beginPath();
        x.roundRect(izq ? q - 9 : q + 1, cy - K.manija - 1, 8, 2 * K.manija + 2, izq ? [4, 0, 0, 4] : [0, 4, 4, 0]);
        x.fill();
        x.fillStyle = '#16211a';
        x.fillRect(izq ? q - 5.5 : q + 4.5, cy - 5, 1, 10);
        x.globalAlpha = 1;
    }
    if (suyo) {
        // El pedazo que se tocó: su marco y dos manijas grandes, para el dedo.
        const a = enX(suyo.va), b = enX(suyo.va + suyo.hasta - suyo.desde), T = s.tramos, hay = [T[suyo.i - 1]?.fuera, T[suyo.i + 1]?.fuera];
        x.strokeStyle = '#FFFFFF';
        x.lineWidth = 2;
        x.strokeRect(a, arriba + 1, b - a, h - arriba - 2);
        for (const [k, q] of [[0, a], [1, b]]) {
            x.fillStyle = hay[k] ? '#ffd34d' : '#FFFFFF';
            x.beginPath();
            x.roundRect(k ? q - 1 : q - 15, arriba, 16, h - arriba, k ? [0, 7, 7, 0] : [7, 0, 0, 7]);
            x.fill();
            x.fillStyle = '#16211a';
            x.fillRect(k ? q + 5 : q - 9, cy - 9, 2, 18);
        }
    }
    if (suLed()) dibujarLed(x, w, h, K, enX);
    // Los subtítulos.
    if (K.anchos || s.solapa !== 'grafica') for (const { id, sub } of losBloques()) {
        if (!sub) continue;
        const U = marcasEnPista(sub), aca = enElGancho() ? -1 : SU.cualVa(sub, s.t), mio = id === s.bloque;
        x.textBaseline = 'middle';
        sub.lineas.forEach((texto, i) => {
            const a = enX(U[i]), b = enX(U[i + 1]);
            if (b < 0 || a > w || b - a < 0.5) return;
            x.fillStyle = i === aca ? '#d2674a' : mio ? '#a34a35' : '#6b392c'; // los de otra frase, más apagados
            x.beginPath();
            x.roundRect(a + 0.5, K.subs, Math.max(1, b - a - 1), K.alto, 4);
            x.fill();
            if (b - a < 16) return;
            x.save();
            x.clip();
            x.fillStyle = '#FFFFFF';
            x.fillText(texto, Math.max(a, 0) + 5, K.subs + K.alto / 2 + 0.5);
            x.restore();
        });
    }
    // Los fotogramas clave.
    const aca = alCuadro(s.t);
    for (const k of clavesEnPista()) {
        const q = enX(k.u), y = h - 12, si = k.i === cual && Math.abs(k.t - aca) < CO.CERCA_DE_CLAVE;
        if (q < -8 || q > w + 8) continue;
        x.fillStyle = si ? '#ffd34d' : '#FFFFFF';
        x.strokeStyle = '#0a0f0c';
        x.lineWidth = 1.5;
        x.beginPath();
        x.moveTo(q, y - 7);
        x.lineTo(q + 7, y);
        x.lineTo(q, y + 7);
        x.lineTo(q - 7, y);
        x.closePath();
        x.fill();
        x.stroke();
    }
    x.fillStyle = '#ffd34d';
    const cur = enX(cursor());
    x.fillRect(cur - 1, 0, 2, h);
    x.beginPath();
    x.moveTo(cur - 6, 0);
    x.lineTo(cur + 6, 0);
    x.lineTo(cur, 8);
    x.fill();
}
// Las respuestas que salen, con su segundo en la pista: { a, u }.
// Qué parte de ese pedazo lleva la gráfica, en segundos de la pista.
export function verdeEn(p, [desde, hasta]) {
    const b = p.va + p.hasta - p.desde;
    if (p.i < 0) return [Math.max(p.va, p.va + s.inicio + s.corre - p.desde), Math.min(b, p.va + s.fin + s.corre - p.desde)];
    return [Math.max(p.va, desde), Math.min(b, hasta)];
}
export function respuestasEnPista() {
    const L = pista().filter((p) => p.i >= 0);
    return s.ronda.aciertos.flatMap((a) => {
        const t = a.momento + s.corre, p = L.find((x) => t >= x.desde - 1e-6 && t < x.hasta);
        return p ? [{ a, u: p.va + t - p.desde }] : [];
    });
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./camara-base.js).
Object.assign(pantalla, { dibujarOnda });
