// Rondas: el cartel LED.
// Es una parte de la pantalla de Rondas (js/rondas-pantalla.js), que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la
// base (js/rondas-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { cambiarRonda } from './rondas.js';
import { juegoDe } from './juegos-ronda.js';
import { banderasParaRonda } from './duelos.js';
import { elegirColoresDe } from './colores-de.js';
import { dibujoDeColores } from './dibujos-aro.js';
import { m, sePuedeMover, duracionDeRonda, anotar, elegidaDe, antesDe, esc, iconoPlay, iconoPausa, pantalla } from './rondas-base.js';
import { dibujarTodo, pintarExtra, pintarAciertos } from './rondas-vista.js';
import { parar } from './rondas-escuchar.js';
import { pintarFotos } from './rondas-fotos.js';
import { pintarPresentacion } from './rondas-presentacion.js';
import { cartelAviso } from './cartel.js';

// ---------- El cartel LED ----------
// Cuándo sale y cuándo se va (PF, 22/12/2026: «tanto marcar cuándo quiero que aparezca como cuándo quiero que
// desaparezca»), las veces que se quiera. Las cuentas son las del motor (`carteles` del juego). Un solo botón, que dice lo
// que va a pasar en el cursor: está arriba de la onda de cerca y en Ajustes.
// En el cursor. Si estaba sonando, sigue: se puede ir marcando mientras se escucha.
export function cartelAca() {
    if (sePuedeMover() && juegoDe(m.ronda).carteles) ponerCarteles(juegoDe(m.ronda).carteles.tocar(m.ronda.carteles, m.t));
}
// Mientras se arrastra una punta. No pasa del final de la gráfica.
export function correrCartel(que, t) {
    const [, i, cual] = que.split(':'), r = m.ronda;
    r.carteles = juegoDe(r).carteles.mover(r.carteles, Number(i), cual, t, duracionDeRonda({ ...r, carteles: [] }));
}
// Con `ver`, el cursor va un poco antes de ese segundo, para mirarlo con el botón verde.
export function ponerCarteles(lista, ver = null) {
    const r = m.ronda;
    r.carteles = juegoDe(r).carteles.limpiar(lista);
    m.video = null;
    m.efectos = null;
    pantalla.pintarSalida();
    cambiarRonda(m.id, { carteles: r.carteles }).catch(() => {});
    anotar();
    if (ver !== null) m.t = Math.max(0, ver - 0.5);
    pintarExtra();
    dibujarTodo();
}

// La transición entre jugadores (falta). Lleva el tablero un poco antes del próximo cambio, para verla con Escuchar.
// La flecha de «Mano a mano» en una ronda guardada: cambia cómo se ve, nunca las marcas.
export async function vestirRonda(cambios, verA = null) {
    const yo = m, r = m.ronda;
    parar();
    Object.assign(r, cambios);
    anotar();
    m.video = null;
    m.efectos = null;
    pantalla.pintarSalida();
    cambiarRonda(m.id, { ...cambios, peso: undefined }).catch(() => cartelAviso('No se pudo guardar el cambio en este navegador (¿falta lugar?).'));
    await juegoDe(r).preparar(r).catch(() => {});
    if (m !== yo) return;
    const t = verA ? juegoDe(r).flechas.cuando(r, verA) : undefined;
    if (Number.isFinite(t) && t < 1e8) m.t = t + 0.25;
    pintarExtra();
    dibujarTodo();
}
// Lo que se cambió después de grabar (los colores, las fotos, los nombres), en todos los juegos.
export async function traerAspecto() {
    const r = m.ronda, yo = m;
    const cambios = await juegoDe(r).aspecto.de(r).catch(() => null);
    if (m !== yo) return;
    const deLaApp = juegoDe(r).aspecto.datos;
    if (!cambios) return cartelAviso(deLaApp ? 'Lo de esta ronda ya no está en la app: queda como se grabó.' : 'La edición de esta ronda ya no está.');
    await vestirRonda(cambios);
    if (m !== yo) return;
    pintarAciertos();
    pintarFotos();
    const boton = document.querySelector('[data-traer-aspecto]');
    if (boton) boton.textContent = deLaApp ? 'Listo: quedó como está ahora' : 'Listo: quedó como en la edición';
}
// Cómo arranca la ronda (la presentación del 11 ideal): cambia y se va a mirarlo.
export async function tocarEntrada(que) {
    const r = m.ronda, yo = m;
    await vestirRonda(juegoDe(r).entrada.cambio(que));
    if (m !== yo) return;
    m.t = Math.max(0, (juegoDe(r).inicio?.(r) ?? 0) + 0.8);
    dibujarTodo();
}
// «Al final», de «Calificá del 1 al 10»: cambia cómo queda y se va a verlo.
export async function tocarFinal(que) {
    const r = m.ronda, yo = m;
    const F = juegoDe(r).final;
    await vestirRonda(que === null ? F.mas.cambio(!F.mas.de(r)) : F.cambio(que));
    if (m !== yo) return;
    m.t = Math.max(0, duracionDeRonda(r) - 0.6);
    dibujarTodo();
}
export async function tocarFlechas(que, id) {
    const r = m.ronda, yo = m;
    if (que === 'iguales') return vestirRonda({ flechas: 'iguales' });
    if (que === 'propias') {
        const jugadores = await banderasParaRonda(r);
        const primero = r.aciertos.find((a) => a.momento < 1e8);
        const gano = primero && r.jugadores[primero.cat === 1 ? primero.k + 1 : 0]?.id;
        return m === yo ? vestirRonda({ flechas: 'propias', jugadores }, gano) : undefined;
    }
    if (que === 'suyas') return vestirRonda({ jugadores: r.jugadores.map(({ flecha, ...j }) => j) });
    parar();
    elegirColoresDe(document.getElementById('app'), {
        titulo: id ? `La flecha de ${r.jugadores.find((j) => j.id === id)?.nombre ?? ''}` : 'Los colores de la flecha',
        elegir: ({ colores }) => {
            if (m !== yo) return;
            const { colores: suyos, dibujo, franjas, ...resto } = juegoDe(r).flechas.de(r, id || null);
            const flecha = { ...resto, ...dibujoDeColores(colores) };
            if (id) vestirRonda({ jugadores: r.jugadores.map((j) => (j.id === id ? { ...j, flecha } : j)) }, id);
            else vestirRonda({ flecha });
        }
    });
}

export function ponerTransicion(id) {
    const juego = juegoDe(m.ronda);
    if (!juego.transiciones?.lista.some((x) => x.id === id)) return;
    parar();
    const r = m.ronda;
    r.transicion = id;
    m.video = null;
    m.efectos = null;
    pantalla.pintarSalida();
    cambiarRonda(m.id, { transicion: id }).catch(() => {});
    anotar();
    // El cambio más cercano después de la respuesta elegida (o el primero).
    const desde = r.aciertos[m.sel]?.momento ?? 0;
    const cambios = juego.transiciones.cambios(r);
    m.t = Math.max(0, (cambios.find((x) => x > desde) ?? cambios[0] ?? 0) - 0.6);
    pintarExtra();
    dibujarTodo();
}

// Los colores de la barra en «Más grande o más chico» (cual: 'barra' o 'circulo'; null vuelve a los de la placa).
export function ponerTono(cual, valor) {
    const juego = juegoDe(m.ronda);
    if (!juego.tonos) return;
    const r = m.ronda;
    if (cual === null) delete r.tonos;
    else {
        if (!/^#[0-9a-f]{6}$/i.test(valor ?? '')) return pintarExtra();
        r.tonos = { ...juego.tonos(r), [cual]: valor.toUpperCase() };
    }
    parar();
    m.video = null;
    m.efectos = null;
    pantalla.pintarSalida();
    cambiarRonda(m.id, { tonos: r.tonos ?? null }).catch(() => {});
    anotar();
    pintarExtra();
    dibujarTodo();
}

export function elegirOpcion(k) {
    const a = m.ronda.aciertos[m.sel];
    const opciones = juegoDe(m.ronda).opciones?.(m.ronda, a);
    if (!a || !opciones || k < 0 || k >= opciones.length || elegidaDe(juegoDe(m.ronda), m.ronda, a) === k) return;
    ponerCat(a, k);
}
// El medio punto (los juegos con `medio`: «Calificá del 1 al 10»): se lo pone a la nota elegida, o se lo saca.
export function ponerMedio() {
    const a = m.ronda.aciertos[m.sel], cat = a && m.modo !== 'marcar' ? juegoDe(m.ronda).medio?.de(a.cat) : null;
    if (Number.isFinite(cat)) ponerCat(a, cat);
}
function ponerCat(a, cat) {
    parar();
    const juego = juegoDe(m.ronda);
    if (juego.ponerOpcion) juego.ponerOpcion(m.ronda, a, cat);
    else a.cat = cat;
    a.movido = true;
    pantalla.guardarMarcas();
    pintarAciertos();
    pintarFotos(); // en la grilla, la del SÍ se ofrece o no según la respuesta
    dibujarTodo();
}

// Sacar una marca de más (los juegos con `sacaMarca`: «Arma y comprueba»). Vuelve con Deshacer.
export function sacarMarca() {
    const r = m.ronda;
    if (!juegoDe(r).sacaMarca || r.aciertos.length < 2 || !r.aciertos[m.sel]) return;
    parar();
    r.aciertos.splice(m.sel, 1);
    m.sel = Math.max(0, Math.min(m.sel, r.aciertos.length - 1));
    m.ventana = null;
    m.t = antesDe(m.sel);
    pantalla.guardarMarcas();
    pintarAciertos();
    dibujarTodo();
}

export function moverPresentacion(que) {
    const juego = juegoDe(m.ronda);
    if (!juego.presentacion) return;
    parar();
    if (que === 'sola') {
        m.ronda.desde = null;
    } else {
        const [min, max] = juego.presentacion.limites(m.ronda);
        m.ronda.desde = Math.max(min, Math.min(max, Math.round((juego.presentacion.desde(m.ronda) + Number(que)) * 100) / 100));
    }
    m.video = null;
    m.efectos = null;
    pantalla.pintarSalida();
    cambiarRonda(m.id, { desde: m.ronda.desde }).catch(() => {});
    anotar();
    m.t = juego.presentacion.desde(m.ronda) + 0.4;
    pintarExtra();
    dibujarTodo();
}

// Debajo del tablero: el botón grande de «Marcar escuchando», o Parar mientras suena algo.
export function pintarModo() {
    const caja = document.getElementById('ronda-modo');
    if (!caja || !m) return;
    if (m.modo !== 'previa' && m.verPres) {
        m.verPres = false;
        pintarPresentacion();
    }
    if (m.modo === 'marcar') {
        const a = m.ronda.aciertos[m.sigue];
        const x = a && juegoDe(m.ronda).etiqueta(m.ronda, a);
        caja.innerHTML = `<button class="ronda-ahora" data-accion="ahora"${a ? '' : ' disabled'}>${a ? `AHORA<small>${esc(x.corto)} · ${esc(x.detalle)} · ${m.sigue + 1} de ${m.ronda.aciertos.length}</small>` : 'LISTO'}</button>
<button class="ronda-chico" data-accion="parar">Cortar</button>
<p class="ronda-nota">Tocá AHORA cada vez que el hincha responde, en el orden en que respondió.</p>`;
    } else {
        caja.innerHTML = ''; // al escuchar no aparece nada nuevo: el mismo botón pasa a Pausa (así la pantalla no baila)
    }
    // Un solo botón para pausar: el verde. Suene desde el cursor o desde el principio.
    const oir = document.getElementById('ronda-escuchar');
    if (oir) {
        const suena = m.modo === 'escuchar' || m.modo === 'previa';
        oir.innerHTML = suena ? iconoPausa : iconoPlay;
        oir.setAttribute('aria-label', suena ? 'Pausa' : 'Reproducir');
    }
}

// El formato del video, en los juegos que pueden salir transparentes: «png» (para CapCut de la Mac: sin fondo) o
// «magenta» (para el celular, que no abre el PNG). Queda el último elegido; la primera vez, PNG en la compu.
export const CLAVE_FORMATO = 'pfc:formato-video';
export function formatoDe(juego) {
    if (!juego.transparente) return 'magenta';
    let f = null;
    try {
        f = localStorage.getItem(CLAVE_FORMATO);
    } catch {
        /* sin guardar */
    }
    if (f === 'png' || f === 'magenta') return f;
    return matchMedia('(pointer: fine)').matches ? 'png' : 'magenta';
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./rondas-base.js).
Object.assign(pantalla, { ponerCarteles, vestirRonda, ponerTono, pintarModo });
