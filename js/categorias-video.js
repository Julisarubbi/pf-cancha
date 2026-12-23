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
    MAGENTA, ANCHO, ALTO, T, seg, PLACA, GRANDE, CX, CY, tramo, suave, frena,
    cargarFuente, cargarEscudos, imagen, filaPos, dibujarPlaca, dibujarEscudo, bordesSuaves, xPresentacion, entraPrimero
} from './motor-magenta.js';
import { ritmoDe, ritmoQueEntra } from './cuadros.js';

const VISTA_Y_AIRE = PLACA.y - 760; // la vista previa muestra la placa y 120 de aire arriba
export const VISTA = { ancho: ANCHO, alto: 1100 };
export const SALIDA = { ancho: ANCHO * 2, alto: ALTO * 2 };

export const placaDeRonda = (r) => ({ ...placaDe(r.pais), ...(r.franjas ? { franjas: r.franjas } : {}) });

// ---------- Tamaño y lugar de la gráfica ----------
// r.escala (1 = 100 %) achica la gráfica desde el centro de la pantalla y r.posY la sube o la baja, con los mismos
// números que «Escala» y «Posición Y» de CapCut en un proyecto 4K (positivo, arriba). Se hace acá y no en CapCut para
// que los escudos sigan entrando y saliendo por el borde de la pantalla (achicada en CapCut, entran cortados).
export const ENCUADRE = { escala: { min: 0.6, max: 1.1 }, posY: { min: -1600, max: 1600 } };
export function encuadreDe(r) {
    const k = Math.max(ENCUADRE.escala.min, Math.min(ENCUADRE.escala.max, Number(r.escala) || 1));
    const dy = -Math.max(ENCUADRE.posY.min, Math.min(ENCUADRE.posY.max, Number(r.posY) || 0)) / 2; // CapCut: 4K y para arriba
    const ox = (ANCHO / 2) * (1 - k), oy = (ALTO / 2) * (1 - k) + dy;
    // Desde dónde entran y hasta dónde salen los escudos grandes, en medidas de la gráfica, para que en la pantalla
    // arranquen y terminen apenas afuera del borde.
    const derecha = (ANCHO + (GRANDE * k) / 2 + 20 - ox) / k, izquierda = (-(GRANDE * k) / 2 - 20 - ox) / k;
    return { k, ox, oy, derecha, izquierda };
}
export const palabrasDe = (r) => r.palabras ?? PALABRAS[r.tipo] ?? PALABRAS.clubes;
// El tamaño de las palabras de la placa: en Leyenda, Ídolo, Crack, más chicas (LEYENDA resaltaba demasiado).
export const TAM_JUGADORES = 0.85;
export const tamPalabras = (r) => (Number.isFinite(r.tamPalabras) ? r.tamPalabras : r.tipo === 'jugadores' ? TAM_JUGADORES : 1);

// ---------- Los tiempos de la ronda (en segundos) ----------
// Cuánto tarda en llegar al centro el primer club con n escudos en la presentación.
const llegaCon = (n) => seg(Math.max(0, entraPrimero(n)) + T.mover);
const CERCA = 0.3; // con el video a 30: lo más cerca de la respuesta que puede llegar el primero antes de que la presentación se apure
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
// Con el video a 30 cuadros (ritmo 2, js/cuadros.js) todo dura el doble, salvo que no entre: `pres` es a qué ritmo va la
// presentación (con el primero, que entra al final) y `ritmos`, cada uno de los que siguen. Los límites de las marcas son siempre
// los de 60: nada se deja de poder marcar.
export function tiempos(r) {
    const n = cuantosPasan(r), ritmo = ritmoDe(r);
    const primero = Math.max(0, entraPrimero(n));
    const llegaPrimero = seg(primero + T.mover);
    const m0 = r.aciertos[0]?.momento ?? (r.desde ?? 0) + llegaPrimero * ritmo + ESPERA;
    let pres = ritmoQueEntra(ritmo, llegaPrimero, r.desde == null ? m0 - ESPERA : m0 - CERCA - r.desde);
    // Si se marcó cuándo aparece el primero (r.primero), la presentación llena ese lugar.
    if (r.desde != null && Number.isFinite(r.primero) && primero) pres = Math.min(pres, ritmoQueEntra(ritmo, seg(primero), r.primero - r.desde));
    const desde = r.desde ?? Math.max(0, m0 - ESPERA - llegaPrimero * pres);
    const entra = [], llega = [], ritmos = [];
    r.items.forEach((_, k) => {
        if (k === 0) {
            ritmos.push(pres);
            entra.push(desde + seg(primero) * pres);
            llega.push(desde + llegaPrimero * pres);
        } else {
            const anterior = r.aciertos[k - 1]?.momento ?? llega[k - 1] + 1, este = r.aciertos[k]?.momento ?? Infinity;
            const elegido = r.aciertos[k]?.aparece ?? r.aparece?.[k]; // r.aparece: los que todavía no tienen respuesta (pantalla del video)
            const solo = ritmoQueEntra(ritmo, seg(T.aFila + T.quieto + T.entraJuego), este - 0.05 - anterior); // la espera y la entrada, juntas
            entra.push(Number.isFinite(elegido) ? Math.max(anterior + seg(T.aFila), elegido) : anterior + seg(T.aFila + T.quieto) * solo);
            ritmos.push(Number.isFinite(elegido) ? ritmoQueEntra(ritmo, seg(T.entraJuego), este - 0.05 - entra[k]) : solo);
            llega.push(entra[k] + seg(T.entraJuego) * ritmos[k]);
        }
    });
    return { desde, n, entra, llega, ritmo, pres, ritmos };
}
const a60 = (r) => (ritmoDe(r) === 1 ? r : { ...r, cuadros: 60 });

// Lo más temprano que puede ir cada respuesta: cuando su escudo ya llegó al centro.
export function minimoRespuesta(r, k) {
    const t = tiempos(a60(r));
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
// Con fondo: false, sin el magenta (para verla encima del video de la cámara). Con recorte: true, como sobre el
// magenta pero sin fondo y con bordes suaves: el video le pone el fondo en bloques (conFondoEnBloques, motor-magenta.js).
export function dibujarCategorias(c, t, r, marcas = r.aciertos, { fondo = true, recorte = false } = {}) {
    const S0 = c.canvas.width / ANCHO; // píxeles del lienzo por cada medida de 1080 × 1920
    const vista = c.canvas.height < ALTO * S0 - 1;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (fondo && !recorte) {
        c.fillStyle = MAGENTA;
        c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    } else {
        c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    }
    bordesSuaves(!fondo || recorte);
    const E = encuadreDe(r);
    // La vista previa (de la pantalla de marcar) muestra la parte de la placa, esté donde esté.
    if (vista) c.translate(0, -Math.round(((PLACA.y * E.k + E.oy - VISTA_Y_AIRE) * S0) / 4) * 4);
    // Todo se dibuja en medidas de la gráfica, corrido y achicado; el corrimiento, en bloques enteros (ver bloque()).
    c.translate(Math.round((E.ox * S0) / 4) * 4, Math.round((E.oy * S0) / 4) * 4);
    const S = S0 * E.k;
    const placa = placaDeRonda(r);
    const palabras = palabrasDe(r);
    dibujarPlaca(c, S, placa, palabras, tamPalabras(r));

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
        // En el centro: entra (el primero en 20 cuadros, los demás en 30) y espera quieto, siempre del mismo tamaño
        // (con un zoom, al cortar silencios en CapCut el escudo saltaba de tamaño en cada corte).
        const dura = (k === 0 ? T.mover : T.entraJuego) * ti.ritmos[k];
        const p = tramo(fr(t), fr(ti.entra[k]), fr(ti.entra[k]) + dura);
        const x = E.derecha + (CX - E.derecha) * suave(p);
        encima.push(() => dibujarEscudo(c, S, imagen(it.src), x, CY, GRANDE));
    });
    enFila.forEach((lista, fila) => {
        const n = lista.length;
        if (!n) return;
        const nuevo = lista[n - 1];
        const b = tramo(fr(t), fr(nuevo.a.momento), fr(nuevo.a.momento) + T.aFila * ti.ritmo);
        lista.forEach((e, i) => {
            const p = filaPos(fila, i, n);
            if (e === nuevo && b < 1) {
                // El que llega: del centro (grande) a su lugar, por encima de todos.
                const z0 = GRANDE, q = frena(b);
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
    const f0 = fr(t - ti.desde) / ti.pres;
    presentacionQuePasa(r).forEach((src, k) => {
        const x = xPresentacion(k, f0, E);
        if (x !== null && t >= ti.desde) dibujarEscudo(c, S, imagen(src), x, CY, GRANDE);
    });
    c.restore();
    bordesSuaves(false);
}

// ---------- Sonidos y duración ----------
// Woosh ('otra') cada vez que entra un escudo (de la presentación o del juego), cuando ya se ve un tercio del escudo
// por el borde derecho (al empezar a moverse todavía está afuera de la pantalla), más los cuadros de r.woosh (se ajusta
// en la pantalla de marcar; puede ser negativo). Pop en cada respuesta.
export const WOOSH = { min: -10, max: 20 };
// En qué cuadro, desde que arranca a moverse, ya se ve un tercio del escudo en la pantalla (con la gráfica achicada, el
// escudo es más chico y viene de más afuera).
const cuandoAsoma = (E, dura) => {
    for (let f = 0; f <= dura; f++) {
        const x = E.ox + E.k * (E.derecha + (CX - E.derecha) * suave(tramo(f, 0, dura)));
        if (ANCHO - (x - (GRANDE * E.k) / 2) >= (GRANDE * E.k) / 3) return f;
    }
    return 0;
};
export function eventosCategorias(r) {
    const ti = tiempos(r);
    const E = encuadreDe(r);
    const ASOMA_PRESENTACION = cuandoAsoma(E, T.mover), ASOMA_JUEGO = cuandoAsoma(E, T.entraJuego);
    const ev = [];
    const mas = Math.max(WOOSH.min, Math.min(WOOSH.max, Number(r.woosh) || 0));
    presentacionQuePasa(r).forEach((_, k) => {
        if (k > 0) ev.push({ tipo: 'otra', t: ti.desde + seg(((T.mover + T.quieto) * k - (T.mover + 5) + ASOMA_PRESENTACION) * ti.pres + mas) });
    });
    ti.entra.forEach((t, k) => ev.push({ tipo: 'otra', t: t + seg((k === 0 ? ASOMA_PRESENTACION : ASOMA_JUEGO) * ti.ritmos[k] + mas) }));
    r.aciertos.forEach((a) => ev.push({ tipo: 'pop', t: a.momento }));
    return ev.filter((e) => e.t >= 0).sort((a, b) => a.t - b.t);
}

export function duracionCategorias(r) {
    const ultimo = Math.max(0, ...r.aciertos.map((a) => a.momento));
    return Math.round((ultimo + seg(T.aFila) * ritmoDe(r) + 1.5) * 10) / 10;
}

export { PLACA };
