// Los formatos de categorías (grande-mediano-chico, leyenda-ídolo-crack…) dibujados desde una ronda, sobre el fondo
// magenta (ver docs/formatos-magenta.md). Se usa para la vista previa de la pantalla de marcar (1080 de ancho, solo la
// parte de la placa) y para el video en 4K (2160 × 3840).
//
// La ronda trae:
//   tipo ('clubes' | 'selecciones' | 'jugadores'), pais, franjas (los colores de la placa) y palabras (las tres),
//   items: [{ id, nombre, src }] en el orden en que se preguntaron,
//   presentacion: [src] los que pueden pasar antes de arrancar, en orden (el primero del juego entra como uno más y
//   se queda). Pasan los que entren en el tiempo que hay (ver cuantosPasan),
//   desde: segundo en que arranca la presentación (si no está, se calcula),
//   aciertos: [{ i, cat, toque, momento, movido, aparece? }] una por item, en orden: cat 0, 1 o 2; momento = cuando dice
//   la categoría (el escudo va a su franja y suena el pop); aparece = cuándo empieza a entrar ese escudo (desde el
//   segundo; si no está, medio segundo después de la respuesta anterior).

import { PALABRAS, placaDe } from './placas.js';
import {
    MAGENTA, ANCHO, ALTO, T, seg, PLACA, GRANDE, CX, CY, FUERA_D, tramo, suave, frena,
    cargarFuente, cargarEscudos, imagen, filaPos, dibujarPlaca, dibujarEscudo, xPresentacion, entraPrimero
} from './motor-magenta.js';

const VISTA_Y = 760; // la vista previa muestra de acá para abajo (la placa y un poco de aire)
export const VISTA = { ancho: ANCHO, alto: 1100 };
export const SALIDA = { ancho: ANCHO * 2, alto: ALTO * 2 };

export const placaDeRonda = (r) => ({ ...placaDe(r.pais), ...(r.franjas ? { franjas: r.franjas } : {}) });
export const palabrasDe = (r) => r.palabras ?? PALABRAS[r.tipo] ?? PALABRAS.clubes;

// ---------- Los tiempos de la ronda (en segundos) ----------
// Cuánto tarda en llegar al centro el primer club con n escudos en la presentación.
const llegaCon = (n) => seg(Math.max(0, entraPrimero(n)) + T.mover);
export const ESPERA = 1; // el primer club queda en el centro 1 s antes de que el hincha conteste (si hay tiempo)

// Cuántos de los escudos elegidos pasan: los que entren entre que arranca la presentación y que el primer club tiene
// que estar en el centro (1 s antes de la primera respuesta; si no alcanza, apenas antes). Si va sola (sin r.desde),
// pasan todos, salvo que no haya lugar desde el segundo 0.
export function cuantosPasan(r) {
    const total = r.presentacion?.length ?? 0;
    const m0 = r.aciertos[0]?.momento;
    if (m0 === undefined) return total;
    const desde = r.desde ?? 0;
    const entran = (hasta) => {
        let n = total;
        while (n > 0 && desde + llegaCon(n) > hasta) n--;
        return n;
    };
    if (r.desde == null) return entran(m0 - ESPERA) || entran(m0 - 0.05);
    const n = entran(m0 - ESPERA);
    return n > 0 || desde + llegaCon(0) <= m0 - ESPERA ? n : entran(m0 - 0.05);
}
export const presentacionQuePasa = (r) => (r.presentacion ?? []).slice(0, cuantosPasan(r));

// Cuándo arranca la presentación, cuándo entra y cuándo llega al centro cada item.
export function tiempos(r) {
    const n = cuantosPasan(r);
    const primero = Math.max(0, entraPrimero(n));
    const llegaPrimero = seg(primero + T.mover);
    const m0 = r.aciertos[0]?.momento ?? llegaPrimero + ESPERA;
    const desde = r.desde ?? Math.max(0, m0 - ESPERA - llegaPrimero);
    const entra = [], llega = [];
    r.items.forEach((_, k) => {
        if (k === 0) {
            entra.push(desde + seg(primero));
            llega.push(desde + llegaPrimero);
        } else {
            const anterior = r.aciertos[k - 1]?.momento ?? llega[k - 1] + 1;
            const elegido = r.aciertos[k]?.aparece ?? r.aparece?.[k]; // r.aparece: los que todavía no tienen respuesta (pantalla del video)
            entra.push(Number.isFinite(elegido) ? Math.max(anterior + seg(T.aFila), elegido) : anterior + seg(T.aFila + T.quieto));
            llega.push(entra[k] + seg(T.entraJuego));
        }
    });
    return { desde, n, entra, llega };
}

// Lo más temprano que puede ir cada respuesta: cuando su escudo ya llegó al centro.
export function minimoRespuesta(r, k) {
    const t = tiempos(r);
    return (t.llega[k] ?? 0) + 0.05;
}

// Lo más tarde: que el escudo que sigue (entra medio segundo después y tarda medio segundo) llegue antes de su respuesta.
export const ENTRE = seg(T.aFila + T.quieto + T.entraJuego) + 0.05;
export function maximoRespuesta(r, k) {
    const otra = r.aciertos[k + 1];
    if (!otra) return Infinity;
    // Si el que sigue tiene elegido cuándo aparece, esta respuesta tiene que ir antes (el escudo va a su franja en 20 cuadros).
    return Number.isFinite(otra.aparece) ? otra.aparece - seg(T.aFila) : otra.momento - ENTRE;
}

// Entre qué segundos puede aparecer el escudo k (desde el segundo): después de que el anterior empezó a ir a su franja,
// y a tiempo para llegar al centro antes de su respuesta.
export function limitesAparece(r, k) {
    const antes = r.aciertos[k - 1], este = r.aciertos[k];
    if (!k || !antes || !este) return [0, 0];
    return [antes.momento + seg(T.aFila), este.momento - seg(T.entraJuego) - 0.05];
}
export const apareceDe = (r, k) => tiempos(r).entra[k];

// Entre qué segundos puede arrancar la presentación: que el primer escudo llegue al centro antes de la primera respuesta.
export function limitesPresentacion(r) {
    // Lo más tarde: que aunque no pase ninguno, el primer club llegue antes de la primera respuesta.
    const m0 = r.aciertos[0]?.momento;
    return [0, m0 === undefined ? Infinity : Math.max(0, m0 - 0.05 - llegaCon(0))];
}

// El video limpio arranca un segundo antes de la presentación (no desde el segundo 0 de la grabación), en un cuadro justo.
export const inicioVideo = (r) => Math.max(0, Math.floor((tiempos(r).desde - 1) * 60) / 60);

// ---------- Preparar ----------
export async function prepararCategorias(r) {
    await cargarFuente();
    await cargarEscudos([...(r.presentacion ?? []), ...r.items.map((x) => x.src)]);
}

// ---------- Dibujar ----------
// t: segundo del video. marcas: las respuestas que cuentan (en «Marcar escuchando», solo las ya marcadas).
// Con fondo: false, sin el magenta (para verla encima del video de la cámara).
export function dibujarCategorias(c, t, r, marcas = r.aciertos, { fondo = true } = {}) {
    const S = c.canvas.width / ANCHO;
    const vista = c.canvas.height < ALTO * S - 1;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (fondo) {
        c.fillStyle = MAGENTA;
        c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    } else {
        c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    }
    if (vista) c.translate(0, -VISTA_Y * S);
    const placa = placaDeRonda(r);
    const palabras = palabrasDe(r);
    dibujarPlaca(c, S, placa, palabras);

    const ti = tiempos(r);
    const fr = (seg2) => seg2 * 60; // segundos → cuadros
    // Las respuestas que ya pasaron, por franja (en orden de llegada).
    const enFila = [[], [], []];
    const encima = [];
    r.items.forEach((it, k) => {
        const a = marcas[k];
        if (a && t >= a.momento) {
            enFila[a.cat]?.push({ it, k, a });
            return;
        }
        if (t < ti.entra[k]) return;
        // En el centro: entra (el primero en 20 cuadros, los demás en 30) y espera con un zoom muy lento.
        const dura = k === 0 ? T.mover : T.entraJuego;
        const p = tramo(fr(t), fr(ti.entra[k]), fr(ti.entra[k]) + dura);
        const x = FUERA_D + (CX - FUERA_D) * suave(p);
        const z = 1 + T.zoom * tramo(t, ti.llega[k], a ? a.momento : ti.llega[k] + 4);
        encima.push(() => dibujarEscudo(c, S, imagen(it.src), x, CY, GRANDE * z));
    });
    enFila.forEach((lista, fila) => {
        const n = lista.length;
        if (!n) return;
        const nuevo = lista[n - 1];
        const b = tramo(fr(t), fr(nuevo.a.momento), fr(nuevo.a.momento) + T.aFila);
        lista.forEach((e, i) => {
            const p = filaPos(fila, i, n);
            if (e === nuevo && b < 1) {
                // El que llega: del centro (grande) a su lugar, por encima de todos.
                const z0 = GRANDE * (1 + T.zoom), q = frena(b);
                encima.unshift(() => dibujarEscudo(c, S, imagen(e.it.src), CX + (p.x - CX) * q, CY + (p.y - CY) * q, z0 + (p.f - z0) * q));
                return;
            }
            // Los que ya estaban se corren para centrarse con el que llega.
            if (b < 1 && n > 1) {
                const antes = filaPos(fila, i, n - 1), q = frena(b);
                dibujarEscudo(c, S, imagen(e.it.src), antes.x + (p.x - antes.x) * q, p.y, antes.f + (p.f - antes.f) * q);
            } else {
                dibujarEscudo(c, S, imagen(e.it.src), p.x, p.y, p.f);
            }
        });
    });
    encima.forEach((d) => d());
    // La presentación, encima de todo.
    const f0 = fr(t - ti.desde);
    presentacionQuePasa(r).forEach((src, k) => {
        const x = xPresentacion(k, f0);
        if (x !== null && t >= ti.desde) dibujarEscudo(c, S, imagen(src), x, CY, GRANDE);
    });
    c.restore();
}

// ---------- Sonidos y duración ----------
// Woosh ('otra') cada vez que entra un escudo (de la presentación o del juego), cuando ya se ve un tercio del escudo
// por el borde derecho (al empezar a moverse todavía está afuera de la pantalla), más los cuadros de r.woosh (se ajusta
// en la pantalla de marcar; puede ser negativo). Pop en cada respuesta.
export const WOOSH = { min: -10, max: 20 };
const cuandoAsoma = (xDe, desde, dura) => {
    for (let f = desde; f <= desde + dura; f++) if (ANCHO - (xDe(f) - GRANDE / 2) >= GRANDE / 3) return f;
    return desde;
};
const ASOMA_PRESENTACION = cuandoAsoma((f) => FUERA_D + (CX - FUERA_D) * suave(tramo(f, 0, T.mover)), 0, T.mover);
const ASOMA_JUEGO = cuandoAsoma((f) => FUERA_D + (CX - FUERA_D) * suave(tramo(f, 0, T.entraJuego)), 0, T.entraJuego);
export function eventosCategorias(r) {
    const ti = tiempos(r);
    const ev = [];
    const mas = Math.max(WOOSH.min, Math.min(WOOSH.max, Number(r.woosh) || 0));
    presentacionQuePasa(r).forEach((_, k) => {
        if (k > 0) ev.push({ tipo: 'otra', t: ti.desde + seg((T.mover + T.quieto) * k - (T.mover + 5) + ASOMA_PRESENTACION + mas) });
    });
    ti.entra.forEach((t, k) => ev.push({ tipo: 'otra', t: t + seg((k === 0 ? ASOMA_PRESENTACION : ASOMA_JUEGO) + mas) }));
    r.aciertos.forEach((a) => ev.push({ tipo: 'pop', t: a.momento }));
    return ev.filter((e) => e.t >= 0).sort((a, b) => a.t - b.t);
}

export function duracionCategorias(r) {
    const ultimo = Math.max(0, ...r.aciertos.map((a) => a.momento));
    return Math.round((ultimo + seg(T.aFila) + 1.5) * 10) / 10;
}

export { PLACA };
