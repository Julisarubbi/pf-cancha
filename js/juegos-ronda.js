// Lo que la pantalla de marcar (js/rondas-pantalla.js) necesita saber de cada juego: cómo se dibuja su tablero,
// cómo se llama cada marca, qué sonidos van en el video y cuánto dura. Las marcas de una ronda están en
// ronda.aciertos: [{ toque, momento, movido, … }], en el orden en que se tocaron en la cancha.
//
// Cada juego: { titulo, ancho, alto, preparar(r), dibujar(c, t, r, marcas), duracion(r), eventos(r),
//   etiqueta(r, a) → { corto, detalle, color, frase }, resumen(r), limites(r, k) → [desde, hasta], fotos?,
//   inicio?(r) (el segundo de la ronda en que arranca el video limpio; si no está, el 0),
//   previa?(r) (cuántos segundos antes de ese inicio ya se dibuja algo, sobre la cámara),
//   salida? ({ ancho, alto } del video con fondo magenta), magenta?, transparente? ({ ancho, alto }: también sale sin
//   fondo, con cada cuadro en PNG; dibujar recibe { fondo: false }),
//   mini?(r, a) → { src, escudo?, contra?, a? } (la carita de la respuesta en Rondas; contra y a: a quién le ganó),
//   opciones?(r, a) → [{ texto, color }] (lo que se puede cambiar de cada respuesta, en a.cat, con 1, 2, 3…; con
//   opcionDe(r, a) → k y ponerOpcion(r, a, k), en otro lado: ver js/respuestas.js),
//   presentacion?: { desde(r), limites(r) → [min, max], pasan(r) → [cuántos, de cuántos] } (dónde arranca la
//   presentación, en r.desde; null = sola),
//   woosh?: { min, max } (cuántos cuadros después de que asoma cada escudo suena el woosh, en r.woosh),
//   aparece?: { tiene(r, k), tiempo(r, k), limites(r, k), elegido(r, k) } (cuándo aparece cada escudo, en a.aparece),
//   entrada?: { titulo, lista: [{ id, texto }], de(r), cambio(id), nota?(r) } (cómo arranca la ronda, si se puede elegir: la
//   presentación del 11 ideal), final?: lo mismo, para el final,
//   quien?(r) → [{ k, texto }] (a quién nombró, si puede ser otro: se elige en la respuesta y, si ese ya estaba en otra, se
//   cambian de lugar),
//   nombres?: { lista(r) → [{ clave, nombre, de }], poner(r, clave, texto) → lo que cambia de la ronda, de?(r, a) → la clave del
//   que nombra esa respuesta } (cómo sale el nombre de cada uno, para corregirlo ya en la ronda),
//   extras?: [{ que, rotulo, tiene, tiempo, limites, elegido, solo, aca, volver, campo }] (las marcas de más de cada
//   respuesta, que se arrastran en la onda: en la grilla, cuándo crece y cuándo vuelve, en a.aparece y a.vuelve; si no
//   está, la de `aparece`. Con `campo`, la marca es de toda la ronda y va en r[campo]: «termina», en r.fin; si ese campo es una lista,
//   con `poner(r, t)`: cada número de «5, 4, 3, 2, 1», en r.cuenta. `corto`: cómo se lee en la onda, si el rótulo es largo),
//   otrosTiempos?: { campos, listas } (los demás momentos de la ronda, sueltos o en listas, para pasarla al tiempo del video cortado),
//   encuadre?: { escala: { min, max }, posY: { min, max } } (tamaño y altura de la gráfica, en r.escala y r.posY),
//   transiciones?: { lista: [{ id, texto }], de(r), cambios(r) } (cómo se pasa de una gráfica a la otra, en
//   r.transicion; cambios: los segundos en que pasa),
//   frase?(r) → lo que se suele decir al comienzo, para ofrecerlo en los subtítulos (js/camara-pantalla.js),
//   equipo?(r) → de qué equipo es la ronda, si no alcanza con r.slug y r.club (equipoDe, abajo: para los hashtags de «Para publicar»),
//   frases?(r) → [{ id, texto, desde, hasta? }] (lo que se dice en otros momentos de la ronda: al cortar el video se ponen solas como
//   subtítulos, cada una en su momento; la consigna de cada fila de «5, 4, 3, 2, 1»),
//   cuadros?: true (sus tiempos se cuentan en cuadros del video, 30 o 60: r.cuadros, js/cuadros.js),
//   Lo que antes estaba escrito con el nombre del juego en la pantalla compartida (hasta el 24/12/2026; PF, 15/12/2026: «un formato
//   es un formato»), ahora lo dice cada juego:
//   fotosHtml?(r, esc) → el HTML de la lista de fotos en Rondas, si el juego arma la suya (los que tienen una por cada uno de la tanda);
//   fotosDeItems?: true (sus fotos van en r.items y no en r.carreras); encuadreComun?: true (comparte el último tamaño y altura usados
//   con los otros formatos de js/categorias.js, en lugar de recordar el suyo);
//   otraGrafica?(cual) → n o null (si cada uno tiene más de una gráfica, cuál es la que se está poniendo: va en src<n> y foto<n>);
//   armaGrafica?(r) (la foto que se sube en Rondas se arma con su aro y su nombre, js/armar-grafica.js);
//   wooshExplica?(r) → cuándo suena el woosh, si no es lo de siempre; wooshOpcion?: { campo, texto } (una casilla más en esa caja);
//   filas?: { de(r) → cuántas filas quedan si se dejan solas } (el campo «Filas» del tamaño y lugar);
//   en cada uno de los extras: tambien? (las otras marcas que se van con esta) y rehace? (cambia qué gráficas hay: se preparan de nuevo),
//   aspecto: { de(r) → lo que cambia (o null si la edición no está), trae, datos? } («Traer lo que cambié en la edición»,
//   para una ronda ya grabada; PF, 22/12/2026: en todos los juegos. Con `datos`, el juego no tiene ediciones y trae lo que
//   cambió en la app). Uno nuevo lo trae también }

import { estiloDe } from './estilos.js';
import { campeones, carrera } from './juegos-ronda-clasicos.js';
import { falta, quien, pase, juntos } from './juegos-ronda-ediciones.js';
import { formacion, arma, panyqueso, ideal } from './juegos-ronda-once.js';
import { duelos, parejas, cuenta, versus, censo } from './juegos-ronda-duelos.js';
import { svsq, categorias, top, grilla, escala, piramide, calificar } from './juegos-ronda-formatos.js';
import { mayusculaSola, pantalla } from './juegos-ronda-base.js';

// ---------- Los retoques y los juegos, por su nombre ----------
// Los retoques de un juego (`retoques`): lo que se cambia a ojo, con barras y opciones, en Ajustes y en la pantalla con el video de la
// cámara (el título de «¿Quién es más grande?»). Los campos que tiene, el valor de una barra y ponerlo, dentro de sus límites.
export const camposRetoques = (juego) => (juego.retoques ? [juego.retoques.opciones.campo, ...juego.retoques.barras({}).map((b) => b.campo)] : []);
export const valorRetoque = (r, b) => (Number.isFinite(r[b.campo]) ? r[b.campo] : b.normal);
export function ponerRetoque(juego, r, campo, valor) {
    const { opciones, barras } = juego.retoques, b = barras({}).find((x) => x.campo === campo);
    if (b) r[campo] = Math.max(b.min, Math.min(b.max, Number(valor) || 0));
    else if (campo === opciones.campo && opciones.lista.some(([k]) => k === valor)) r[campo] = valor;
}
const JUEGOS = { campeones, carrera, falta, quien, pase, juntos, formacion, arma, panyqueso, ideal, duelos, parejas, cuenta, calificar, censo, versus, svsq, categorias, top, grilla, escala, piramide };

export const juegoDe = (r) => JUEGOS[r?.juego] ?? campeones;
// Si este celular conoce el juego de la ronda (una que llega de otro equipo con una versión más nueva, quizás no).
export const conoceJuego = (r) => Object.hasOwn(JUEGOS, r?.juego ?? '') || (r?.juego === undefined && Array.isArray(r?.items));
export const tituloDe = (r) => juegoDe(r).tituloDe?.(r) ?? juegoDe(r).titulo;
// De qué equipo es la ronda, si es de uno: «Boca», «Rosario Central»… o '' (para los hashtags de «Para publicar», que PF pone por
// equipo: js/camara-portada.js). Lo dice el juego (`equipo?(r)`) o, si no, la edición (r.slug) o el club (r.club).
export function equipoDe(r) {
    const dicho = juegoDe(r).equipo?.(r), club = typeof r?.club === 'object' ? r.club : null;
    if (typeof dicho === 'string') return dicho;
    try {
        return r?.slug ? mayusculaSola(estiloDe(r.slug, club)?.corto ?? '') : String(club?.nombre ?? '');
    } catch {
        return String(club?.nombre ?? ''); // una edición que no está en este equipo
    }
}

// ---------- La ronda en otro tiempo ----------
// Al cortar el video de la cámara, la gráfica va en el tiempo del terminado (PF, 23/12/2026: «cuando aparece Tabárez ya aparece
// la gráfica toda armada. ¿Por qué no tiene esa transición?»): la misma ronda, con cada momento pasado por `pasar`. Así cada
// juego arma sus transiciones enteras, como si se hubiera marcado sobre el video ya cortado. Con reloj en la pantalla (`seg`)
// no: contaría de menos; esa va como se jugó (null).
const TIEMPOS_RONDA = ['entra', 'zoom', 'desde', 'primero', 'banco', 'achica', 'cierra', 'final', 'fin'];
const TIEMPOS_MARCA = ['momento', 'toque', 'aparece', 'vuelve', 'pide', 'pasa', 'repaso', 'achica'];
export function rondaEnOtroTiempo(r, pasar) {
    if (r.seg > 0) return null;
    const con = (o, campos) => {
        const n = { ...o };
        for (const k of campos) if (Number.isFinite(n[k])) n[k] = pasar(n[k]);
        return n;
    };
    const n = con(r, TIEMPOS_RONDA);
    n.aciertos = (r.aciertos ?? []).map((a) => con(a, TIEMPOS_MARCA));
    if (Array.isArray(r.pasos)) n.pasos = r.pasos.map((t) => (Number.isFinite(t) ? pasar(t) : t));
    if (Array.isArray(r.eventos)) n.eventos = r.eventos.map((e) => con(e, ['t']));
    // Los demás momentos del juego, sueltos o en listas (`otrosTiempos`): cuándo dice cada número y cuándo se van, en «5, 4, 3, 2, 1».
    const suyos = juegoDe(r).otrosTiempos;
    for (const k of suyos?.campos ?? []) if (Number.isFinite(r[k])) n[k] = pasar(r[k]);
    for (const k of suyos?.listas ?? []) if (Array.isArray(r[k])) n[k] = r[k].map((t) => (Number.isFinite(t) ? pasar(t) : t));
    // El cartel LED no se acorta con los cortes: lo dice su motor.
    if (Array.isArray(r.carteles)) n.carteles = juegoDe(r).carteles?.enOtroTiempo(r.carteles, pasar) ?? r.carteles;
    return n;
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./juegos-ronda-base.js).
Object.assign(pantalla, { juegoDe });
