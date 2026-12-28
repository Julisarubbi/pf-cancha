// Rondas: deshacer (Cmd + Z).
// Es una parte de la pantalla de Rondas (js/rondas-pantalla.js), que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la
// base (js/rondas-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { cambiarRonda } from './rondas.js';
import { juegoDe } from './juegos-ronda.js';
import { m, antesDe, comoEsta, pintarPasos, anotar, extrasDe, duracionDeRonda, ventanaCerca, sePuedeMover, extrasQueTiene, enLimites, ANTES, pantalla } from './rondas-base.js';
import { pintarFotos, abrirMoverFoto, moverFotoRonda } from './rondas-fotos.js';
import { parar, reproducir, marcarAhora } from './rondas-escuchar.js';
import { dibujarTodo, pintarAciertos, dibujarOndas, refrescarMarcas } from './rondas-vista.js';
import { pintarPresentacion } from './rondas-presentacion.js';
import { pintarSalida } from './rondas-video.js';
import { correrCartel, ponerCarteles, cartelAca, elegirOpcion, ponerMedio } from './rondas-led.js';
import { cartelAviso } from './cartel.js';

// ---------- Deshacer (Cmd + Z) ----------
// Después de cada cambio, anotar() guarda cómo estaba la ronda antes (hasta 60 pasos, mientras está abierta).
// Vuelven las marcas, quién ganó, la presentación, la flecha y los ajustes. No vuelven las fotos cambiadas: al cambiar
// una se empieza de nuevo (olvidarPasos), porque lo de antes apuntaba a la foto vieja.
export async function deshacer(adelante = false) {
    if (!m || m.armando || m.modo === 'marcar') return;
    const yo = m, r = m.ronda;
    const vuelve = (adelante ? m.pasosAdelante : m.pasos).pop();
    if (!vuelve) return;
    parar();
    (adelante ? m.pasos : m.pasosAdelante).push(m.anotado);
    const cual = vuelve.aciertos.findIndex((a, k) => JSON.stringify(a) !== JSON.stringify(m.anotado.aciertos[k]));
    m.anotado = vuelve;
    Object.assign(r, comoEsta(vuelve));
    m.video = null;
    m.efectos = null;
    m.presElegido = null;
    if (cual >= 0) {
        m.sel = cual;
        m.ventana = null;
        m.t = antesDe(cual);
    }
    m.sel = Math.min(m.sel, Math.max(0, r.aciertos.length - 1));
    cambiarRonda(m.id, comoEsta(vuelve)).catch(() => cartelAviso('No se pudo guardar el cambio en este navegador (¿falta lugar?).'));
    await juegoDe(r).preparar(r).catch(() => {});
    if (m !== yo) return;
    pintarAciertos();
    pintarFotos();
    pintarPresentacion();
    pintarSalida();
    pintarPasos();
    dibujarTodo();
}

export function guardarMarcas() {
    anotar();
    m.video = null;
    m.efectos = null;
    pintarSalida();
    // Con las marcas de toda la ronda («termina», en r.fin), si el juego las tiene.
    const campos = Object.fromEntries(extrasDe(juegoDe(m.ronda)).filter((x) => x.campo).map((x) => [x.campo, m.ronda[x.campo]]));
    cambiarRonda(m.id, { aciertos: m.ronda.aciertos, ...campos }).catch(() => {});
}

// La lupa: acerca o aleja la onda de cerca, con `t` quieto en su lugar (el mouse; si no, la marca elegida si está a la
// vista, o el cursor). De 0,8 s de ancho a toda la ronda; el zoom queda para las demás respuestas (m.lupa, en segundos).
export function acercarOnda(veces, t) {
    if (!m?.ronda.aciertos.length) return;
    const [a, b] = ventanaCerca();
    const marca = m.ronda.aciertos[m.sel].momento;
    const c = t ?? (marca >= a && marca <= b ? marca : m.t);
    const ancho = Math.max(0.8, Math.min(duracionDeRonda(m.ronda) + 0.4, (b - a) / veces));
    const lugar = Math.max(0, Math.min(1, (c - a) / (b - a)));
    m.lupa = ancho;
    // Sin salirse de la ronda.
    const desde = Math.max(-0.2, Math.min(duracionDeRonda(m.ronda) + 0.2 - ancho, c - ancho * lugar));
    m.ventana = [desde, desde + ancho];
    dibujarOndas();
}

// La onda de cerca, como en CapCut: clic o arrastrar mueve el cursor amarillo (lo que se ve y desde donde se escucha),
// sin tocar la marca. Para correr una marca hay que agarrarla (con el mouse encima, se pone la flechita ↔) y arrastrarla;
// al soltar se guarda. La ruedita o el trackpad corren la onda. Con el dedo, un toque mueve el cursor.
export function manejarCerca(c) {
    const tiempo = (clientX) => {
        const caja = c.getBoundingClientRect();
        const [a, b] = ventanaCerca();
        return a + ((clientX - caja.left) / caja.width) * (b - a);
    };
    // Las marcas que se pueden agarrar: la respuesta elegida, si el juego lo usa, cuándo aparece su escudo, y las puntas
    // del cartel LED. La más cerca del mouse; si hay dos juntas, la del nombre que se tocó (`fila`: la altura en que va).
    const marcaEn = ({ clientX, clientY }) => {
        if (!sePuedeMover()) return null;
        const caja = c.getBoundingClientRect();
        const [a, b] = ventanaCerca();
        const enPx = (t) => caja.left + ((t - a) / (b - a)) * caja.width;
        const r = m.ronda;
        const candidatas = [{ que: 'respuesta', t: r.aciertos[m.sel].momento, fila: 'abajo' }];
        for (const x of extrasQueTiene(r, m.sel)) candidatas.push({ que: x.que, t: x.tiempo(r, m.sel), fila: 'arriba' });
        if (juegoDe(r).carteles) (r.carteles ?? []).forEach((x, i) => {
            for (const cual of ['desde', 'hasta']) if (Number.isFinite(x[cual])) candidatas.push({ que: `cartel:${i}:${cual}`, t: x[cual], fila: 'cartel' });
        });
        const y = clientY - caja.top, fila = y < 22 ? 'arriba' : y < 46 ? 'cartel' : y > caja.height - 22 ? 'abajo' : '';
        const cerca = candidatas.map((x) => ({ ...x, d: Math.abs(enPx(x.t) - clientX) })).filter((x) => x.d <= 9);
        const suyas = cerca.filter((x) => x.fila === fila);
        return (suyas.length ? suyas : cerca).reduce((u, x) => (u && u.d < x.d ? u : x), null);
    };
    let arrastre = null; // { que: 'cursor' | 'respuesta' | 'aparece' | 'vuelve' | 'cartel:0:desde', seguia }
    c.onpointerdown = (e) => {
        if (!m || m.armando || m.modo === 'marcar' || e.button > 0) return;
        const mk = e.pointerType === 'touch' ? null : marcaEn(e);
        const seguia = m.modo === 'escuchar' || m.modo === 'previa' ? m.modo : null;
        parar();
        arrastre = { que: mk?.que ?? 'cursor', seguia };
        c.setPointerCapture?.(e.pointerId);
        if (arrastre.que === 'cursor') {
            m.t = Math.max(0, tiempo(e.clientX));
            dibujarTodo();
        }
    };
    c.onpointermove = (e) => {
        if (!m) return;
        if (arrastre) {
            const t = tiempo(e.clientX);
            if (arrastre.que === 'cursor') m.t = Math.max(0, t);
            else if (arrastre.que === 'respuesta') correrA(t);
            else if (arrastre.que.startsWith('cartel:')) correrCartel(arrastre.que, t);
            else correrExtra(arrastre.que, t);
            dibujarTodo();
        } else if (e.pointerType === 'mouse') {
            c.style.cursor = marcaEn(e) ? 'ew-resize' : 'pointer';
            m.encima = tiempo(e.clientX);
            dibujarOndas();
        }
    };
    const soltar = () => {
        if (!arrastre || !m) return;
        const { que, seguia } = arrastre;
        arrastre = null;
        if (que.startsWith('cartel:')) ponerCarteles(m.ronda.carteles);
        else if (que !== 'cursor') guardarMarcas();
        else if (seguia) escuchar(); // si estaba sonando, sigue desde donde se dejó el cursor
    };
    c.onpointerup = soltar;
    c.onpointercancel = soltar;
    c.onpointerleave = () => {
        if (!m || m.encima === undefined) return;
        m.encima = undefined;
        dibujarOndas();
    };
    c.onwheel = (e) => {
        if (!m) return;
        e.preventDefault();
        // Pellizcar en el trackpad (o la ruedita con Cmd): acerca o aleja donde está el mouse.
        if (e.ctrlKey || e.metaKey) return acercarOnda(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.01), tiempo(e.clientX));
        const [a, b] = ventanaCerca();
        const d = ((Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) / c.getBoundingClientRect().width) * (b - a);
        m.ventana = [a + d, b + d];
        dibujarOndas();
    };
}

// Corre la marca elegida a `t` sin guardar todavía (mientras se arrastra). El cursor no se mueve.
function correrA(t) {
    const a = m.ronda.aciertos[m.sel];
    a.momento = enLimites(a, t);
    a.movido = true;
    refrescarMarcas();
}

// Corre una marca de más de la respuesta elegida (cuándo aparece su escudo, cuándo vuelve…), en los juegos que la usan.
export function correrExtra(que, t) {
    const x = extrasQueTiene(m.ronda, m.sel).find((e) => e.que === que);
    if (!x) return;
    const [min, max] = x.limites(m.ronda, m.sel);
    const a = m.ronda.aciertos[m.sel];
    // Al cuadro más cercano, pero sin salirse de los límites: redondeando, podía quedar un cuadro antes del mínimo
    // (o después del máximo) (18/12/2026).
    let v = Math.round(Math.max(min, Math.min(max, t)) * 60) / 60;
    if (v < min) v = Math.ceil(min * 60) / 60;
    if (v > max) v = Math.floor(max * 60) / 60;
    if (x.poner) x.poner(m.ronda, v); // de toda la ronda, en una lista (cada número de «5, 4, 3, 2, 1», en r.cuenta)
    else if (x.campo) m.ronda[x.campo] = v; // de toda la ronda («termina», en r.fin)
    else {
        a[que] = v;
        a.movido = true;
    }
    refrescarMarcas();
}

// La onda de toda la ronda: clic lleva el tablero a ese momento y elige el acierto más cercano; arrastrando se
// recorre la ronda mirando el tablero; doble clic pasa la ronda desde ahí. Con el dedo, un toque hace lo mismo que
// el clic (sin arrastrar, para no confundirse con bajar la pantalla).
export function manejarLejos(c) {
    const tiempo = (e) => {
        const caja = c.getBoundingClientRect();
        return Math.max(0, Math.min(1, (e.clientX - caja.left) / caja.width)) * duracionDeRonda(m.ronda);
    };
    let apretado = false;
    let dedo = false;
    const ir = (t) => {
        m.t = t;
        dibujarTodo();
    };
    const elegir = (e) => {
        if (!m || m.armando || m.modo === 'marcar') return;
        parar();
        const t = tiempo(e);
        let mejor = -1;
        m.ronda.aciertos.forEach((a, k) => {
            if (mejor < 0 || Math.abs(a.momento - t) < Math.abs(m.ronda.aciertos[mejor].momento - t)) mejor = k;
        });
        if (mejor >= 0 && mejor !== m.sel) {
            m.sel = mejor;
            m.ventana = null;
            pintarAciertos();
        }
        ir(t);
    };
    c.onclick = (e) => dedo && elegir(e);
    c.onpointerdown = (e) => {
        dedo = e.pointerType === 'touch';
        if (dedo || !m || m.armando || m.modo === 'marcar' || e.button > 0) return;
        apretado = true;
        c.setPointerCapture?.(e.pointerId);
        elegir(e);
    };
    c.onpointermove = (e) => apretado && m && ir(tiempo(e));
    c.onpointerup = () => (apretado = false);
    c.onpointercancel = () => (apretado = false);
    c.ondblclick = (e) => {
        if (!m || m.armando || m.modo === 'marcar') return;
        reproducir(tiempo(e), duracionDeRonda(m.ronda), { modo: 'previa', efectos: true });
    };
}

// El teclado, en compu. No cuando se escribe el nombre.
export function teclas(e) {
    if (!m) return;
    if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'z') {
        // Escribiendo en un casillero, el deshacer es el del casillero.
        if (e.target.closest?.('input:not([type="checkbox"]), textarea') || document.querySelector('.hoja-fondo')) return;
        e.preventDefault();
        return deshacer(e.shiftKey);
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest?.('input, textarea, select') || document.querySelector('.hoja-fondo')) return;
    if (m.moverK !== undefined && m.moverK !== null) {
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (e.key === 'Escape') return abrirMoverFoto(m.moverK);
        const dz = { '+': 1, '=': 1, '-': -1, _: -1 }[e.key];
        if (dz) {
            e.preventDefault();
            return moverFotoRonda(m.moverK, 0, 0, { dz });
        }
        if (d) {
            e.preventDefault();
            const paso = e.shiftKey ? 10 : 1;
            return moverFotoRonda(m.moverK, d[0] * paso, d[1] * paso);
        }
    }
    if (e.key === ' ') {
        e.preventDefault();
        if (m.modo === 'marcar') return marcarAhora();
        if (m.armando) return;
        if (m.modo) return parar(); // pausa: el cursor queda donde se frenó
        return escuchar();
    }
    if (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '_') {
        e.preventDefault();
        return acercarOnda(e.key === '-' || e.key === '_' ? 0.6 : 1.667);
    }
    if (!sePuedeMover()) return;
    if (/^[0-9]$/.test(e.key) && juegoDe(m.ronda).opciones) {
        e.preventDefault();
        return elegirOpcion((Number(e.key) || 10) - 1); // el 0, la décima (la nota 10, en «Calificá del 1 al 10»)
    }
    if (e.key === ',' && juegoDe(m.ronda).medio) {
        e.preventDefault();
        return ponerMedio();
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        pantalla.moverCursor((e.shiftKey ? 10 : 1) * (e.key === 'ArrowLeft' ? -1 : 1));
    } else if (e.key === 'm' || e.key === 'M' || e.key === 'Enter') {
        e.preventDefault();
        pantalla.marcaAca();
    } else if ((e.key === 'a' || e.key === 'A') && extrasDe(juegoDe(m.ronda)).some((x) => x.que === 'aparece')) {
        e.preventDefault();
        pantalla.apareceAca();
    } else if ((e.key === 'l' || e.key === 'L') && juegoDe(m.ronda).carteles) {
        e.preventDefault();
        cartelAca();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        const k = Math.max(0, Math.min(m.ronda.aciertos.length - 1, m.sel + (e.key === 'ArrowUp' ? -1 : 1)));
        if (k !== m.sel) pantalla.elegirAcierto(k);
    }
}

// Escucha desde el cursor hasta el final de la ronda (Espacio o el botón otra vez la pausan donde va).
export function escuchar() {
    if (!m.ronda.aciertos[m.sel]) return;
    const fin = duracionDeRonda(m.ronda);
    if (m.t >= fin - 0.05) m.t = Math.max(0, m.ronda.aciertos[m.sel].momento - ANTES);
    reproducir(m.t, fin, { modo: 'escuchar', efectos: true });
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./rondas-base.js).
Object.assign(pantalla, { guardarMarcas });
