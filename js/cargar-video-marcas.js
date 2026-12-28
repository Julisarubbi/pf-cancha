// «Cargar video»: las marcas.
// Es una parte de js/cargar-video.js, que se partió el 28/12/2026 (PF: «partir las cuatro pantallas grandes que quedaron enteras»). Importa de la base
// (js/cargar-video-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { cambiarVelocidad } from './velocidad.js';
import { fv, redondo, avisarV, pegadaV, botonDe, CUADRO_V, VENTANAS_V, pantalla } from './cargar-video-base.js';
import { ahoraV, cuadroV, duracionV, guardarBorradorV, irAV, saltarYaV } from './cargar-video-borrador.js';
import { duplasV, arrancaPresentacionV } from './cargar-video-presentacion.js';

// ---------- Las marcas ----------
const mayuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export function marcarV(tipo) {
    const k = fv.marcas.length;
    if (!fv.video || k >= fv.lista.length) return;
    const t = redondo(ahoraV());
    const antes = fv.marcas[k - 1]?.momento ?? -Infinity;
    const minimo = Math.max(antes + 0.3, Number.isFinite(fv.aparece[k]) ? fv.aparece[k] + 0.3 : -Infinity);
    if (t < minimo) return avisarV(`La respuesta tiene que ir después de que ${fv.motor.aparece?.marca ?? 'aparece'} ${fv.motor.queAparece} y de la respuesta anterior.`);
    fv.marcas.push({ k, tipo, momento: t });
    tocoV(`[data-cat="${tipo}"]`);
    pantalla.pintarMarcasV();
}
// Con `medio`: se lo pone a la última marca, o se lo saca.
export function medioV() {
    const ultima = fv.marcas.at(-1), nueva = ultima ? fv.motor.medio?.de(ultima.tipo) : null;
    if (nueva === null || nueva === undefined) return;
    ultima.tipo = nueva;
    tocoV('#fv-medio');
    pantalla.pintarMarcasV();
}
// Con `elegir`: el hincha nombró al k (en cualquier orden). Va después de la marca anterior, como las demás.
export function elegirV(k) {
    if (!fv.video || !fv.lista[k]) return;
    if (fv.marcas.some((m) => m.k === k)) return avisarV(`${fv.lista[k].nombre} ya está marcado: si quedó mal, deshacé o corré su marca.`);
    const t = redondo(ahoraV());
    // Va a su lugar en el tiempo, aunque se marque después de otra más adelante (PF, 18/12/2026: «si se te pasa uno»).
    const i = fv.marcas.findIndex((m) => m.momento > t);
    const antes = fv.marcas[(i < 0 ? fv.marcas.length : i) - 1]?.momento ?? -Infinity;
    const despues = i < 0 ? Infinity : fv.marcas[i].momento;
    if (t < antes + 0.3 || t > despues - 0.3) return avisarV('Está pegada a otra marca: corré el video un poco.');
    if (Number.isFinite(fv.termina) && t > fv.termina - 0.1) return avisarV('Va antes de TERMINÓ: corré o deshacé TERMINÓ.');
    fv.orden = (fv.orden ?? 0) + 1;
    fv.marcas.splice(i < 0 ? fv.marcas.length : i, 0, { k, tipo: fv.motor.botones[0].cat, momento: t, n: fv.orden });
    tocoV(`[data-elige="${k}"]`);
    pantalla.pintarMarcasV();
}
// Con `libre`: una marca del panel del motor, en el cursor. Va a su lugar en el tiempo, como las de `elegir`.
function marcarLibreV(d) {
    if (!fv.video) return false;
    const t = redondo(ahoraV());
    const i = fv.marcas.findIndex((m) => m.momento > t);
    const antes = fv.marcas[(i < 0 ? fv.marcas.length : i) - 1]?.momento ?? -Infinity, despues = i < 0 ? Infinity : fv.marcas[i].momento;
    if (t < antes + pegadaV() || t > despues - pegadaV()) return avisarV('Está pegada a otra marca: corré el video un poco.'), false;
    if (Number.isFinite(fv.termina) && t > fv.termina - 0.1) return avisarV('Va antes de TERMINÓ: corré o deshacé TERMINÓ.'), false;
    fv.orden = (fv.orden ?? 0) + 1;
    fv.marcas.splice(i < 0 ? fv.marcas.length : i, 0, { k: 0, tipo: 'libre', d, momento: t, n: fv.orden });
    pantalla.pintarMarcasV();
    return true;
}
export const ctxLibreV = () => ({ t: cuadroV(), marcas: fv.marcas, marcar: marcarLibreV, sacar: (m) => (fv.marcas = fv.marcas.filter((x) => x !== m)), avisar: avisarV, pintar: () => pintarLibreV() });
export function pintarLibreV() {
    const caja = document.getElementById('fv-libre');
    if (!caja || !fv) return;
    fv.libreVa = fv.marcas.filter((m) => m.momento <= cuadroV()).length;
    caja.innerHTML = fv.motor.libre.html(ctxLibreV());
}
// Con `momentos`: ese momento, en el cursor (si ya estaba, se corre ahí).
export function momentoV(id) {
    if (!fv.video || !fv.motor.momentos?.some((x) => x.id === id)) return;
    fv.orden = (fv.orden ?? 0) + 1;
    fv.momentos = { ...(fv.momentos ?? {}), [id]: { t: redondo(ahoraV()), n: fv.orden } };
    tocoV(`[data-momento="${id}"]`);
    pantalla.pintarMarcasV();
}
// Con `cartel`: sale o se va en el cursor, según cómo esté en ese momento.
export function cartelV() {
    const C = fv.motor.cartel;
    if (!fv.video || !C) return;
    fv.orden = (fv.orden ?? 0) + 1;
    fv.carteles = C.tocar(fv.carteles, redondo(ahoraV()), fv.orden);
    tocoV('#fv-cartel');
    pantalla.pintarMarcasV();
}
// El botón dice lo que va a pasar si se lo toca en este momento del video.
export function pintarCartelV() {
    const C = fv.motor.cartel, b = document.getElementById('fv-cartel');
    if (!C || !b) return;
    const puesto = Boolean(C.esta(fv.carteles, cuadroV()));
    fv.cartelVa = puesto;
    b.disabled = !fv.video;
    b.classList.toggle('prendido', puesto);
    b.querySelector('span').textContent = puesto ? C.texto.seVa : C.texto.sale;
}
// TERMINÓ (con `termina`): cuándo termina la ronda. Después de la última marca.
export function terminaV() {
    if (!fv.video || !fv.motor.termina) return;
    const t = redondo(ahoraV());
    const ultimo = fv.marcas.reduce((x, m) => Math.max(x, m.momento), -Infinity);
    if (t < ultimo + 0.1) return avisarV('TERMINÓ va después de la última marca.');
    fv.orden = (fv.orden ?? 0) + 1;
    fv.termina = t;
    fv.terminaN = fv.orden;
    tocoV('#fv-termina');
    pantalla.pintarMarcasV();
}
export function apareceV() {
    const k = fv.marcas.length;
    if (!fv.video || k >= fv.lista.length || !fv.motor.queAparece) return;
    const t = redondo(ahoraV());
    const antes = fv.marcas[k - 1]?.momento ?? -Infinity;
    if (t < antes + 0.1) return avisarV(`${mayuscula(fv.motor.queAparece)} tiene que ${fv.motor.aparece ? 'encenderse' : 'aparecer'} después de la respuesta anterior.`);
    fv.aparece[k] = t;
    tocoV('#fv-aparece');
    pantalla.pintarMarcasV();
}
export function deshacerV() {
    const k = fv.marcas.length;
    if (fv.motor.elegir || fv.motor.libre) {
        // Lo último que se tocó (las marcas van ordenadas por tiempo, no por cuándo se tocaron): cada cosa, con su turno y
        // cómo se saca.
        const cosas = fv.marcas.map((m, i) => ({ n: m.n ?? 0, sacar: () => fv.marcas.splice(i, 1) }));
        for (const [id, x] of Object.entries(fv.momentos ?? {})) cosas.push({ n: x.n ?? 0, sacar: () => (fv.momentos = Object.fromEntries(Object.entries(fv.momentos).filter(([otro]) => otro !== id))) });
        // El cartel: primero se va lo de cuándo se va (queda puesto) y después, el cartel.
        (fv.carteles ?? []).forEach((x, i) => {
            const cierra = Number.isFinite(x.hasta);
            cosas.push({ n: (cierra ? x.m : x.n) ?? 0, sacar: () => (fv.carteles = fv.carteles.flatMap((y, j) => (j !== i ? [y] : cierra ? [{ desde: y.desde, hasta: null, n: y.n }] : []))) });
        });
        if (Number.isFinite(fv.termina)) cosas.push({ n: fv.terminaN ?? 0, sacar: () => (fv.termina = null) });
        if (!cosas.length) return;
        cosas.reduce((a, b) => (b.n >= a.n ? b : a)).sacar();
        return pantalla.pintarMarcasV();
    }
    if (Number.isFinite(fv.aparece[k])) delete fv.aparece[k];
    else if (k) fv.marcas.pop();
    else return;
    pantalla.pintarMarcasV();
}
function tocoV(sel) {
    const b = document.querySelector(sel);
    if (!b) return;
    b.classList.remove('toco');
    void b.offsetWidth;
    b.classList.add('toco');
}
// Las marcas que se ven en la línea: cada respuesta (con su color) y, si se marcó, cuándo aparece cada carrera.
export function marcasDeLineaV() {
    const lista = fv.marcas.map((m, i) => (fv.motor.libre ? { que: i, t: m.momento, ...fv.motor.libre.de(m, fv.marcas) } : { que: i, t: m.momento, color: botonDe(m.tipo).color, texto: `${fv.lista[m.k]?.nombre ?? ''} · ${botonDe(m.tipo).texto}` }));
    for (const x of fv.motor.momentos ?? []) if (Number.isFinite(fv.momentos?.[x.id]?.t)) lista.push({ que: `m${x.id}`, t: fv.momentos[x.id].t, color: '#FFFFFF', texto: x.linea ?? x.texto.toLowerCase(), sola: true, abajo: true });
    for (const [k, t] of Object.entries(fv.aparece)) if (Number.isFinite(t)) lista.push({ que: `a${k}`, t, color: '#FFFFFF', texto: k === '0' && fv.motor.presentacion && duplasV().length ? 'arranca la presentación' : `${fv.motor.aparece?.marca ?? 'aparece'} ${fv.lista[k]?.nombre ?? ''}`, sola: true, abajo: true });
    if (Number.isFinite(fv.termina)) lista.push({ que: 'fin', t: fv.termina, color: '#FFFFFF', texto: 'termina', sola: true, abajo: true });
    // Las dos puntas de cada cartel, con sus nombres un renglón más arriba: así no tapan a los otros.
    (fv.carteles ?? []).forEach((x, i) => {
        const C = fv.motor.cartel;
        lista.push({ que: `c${i}:desde`, t: x.desde, color: C.color, texto: C.linea.sale, sola: true, abajo: true, piso: 1 });
        if (Number.isFinite(x.hasta)) lista.push({ que: `c${i}:hasta`, t: x.hasta, color: C.color, texto: C.linea.seVa, sola: true, abajo: true, piso: 1 });
    });
    return lista;
}
// Corre una marca sin pasarse: una respuesta, después de que aparece su carrera y de la anterior, y antes de la
// siguiente; cuándo aparece, después de la respuesta anterior y antes de la suya.
export function moverMarcaV(que, t) {
    if (que === 'fin') {
        const ultimo = fv.marcas.reduce((x, m) => Math.max(x, m.momento), 0);
        fv.termina = redondo(Math.max(ultimo + 0.1, Math.min(duracionV(), t)));
    } else if (String(que).startsWith('m')) {
        const id = String(que).slice(1);
        fv.momentos = { ...fv.momentos, [id]: { ...fv.momentos[id], t: redondo(Math.max(0, Math.min(duracionV(), t))) } };
    } else if (String(que).startsWith('c')) {
        const [i, cual] = String(que).slice(1).split(':');
        fv.carteles = fv.motor.cartel.mover(fv.carteles, Number(i), cual, t, duracionV());
    } else if (String(que).startsWith('a')) {
        const k = Number(String(que).slice(1));
        const min = (fv.marcas[k - 1]?.momento ?? -Infinity) + 0.1;
        const max = (fv.marcas[k]?.momento ?? Infinity) - 0.3;
        fv.aparece[k] = redondo(Math.max(0, min, Math.min(max, duracionV(), t)));
    } else {
        const i = Number(que), m = fv.marcas[i];
        const libre = fv.motor.libre ? pegadaV() : 0.3;
        const min = Math.max((fv.marcas[i - 1]?.momento ?? -Infinity) + libre, Number.isFinite(fv.aparece[m.k]) ? fv.aparece[m.k] + 0.3 : -Infinity, 0);
        const sig = fv.marcas[i + 1];
        const max = Math.min(sig ? sig.momento - libre : Infinity, Number.isFinite(fv.aparece[m.k + 1]) ? fv.aparece[m.k + 1] - 0.1 : Infinity, Number.isFinite(fv.termina) ? fv.termina - 0.1 : Infinity, duracionV());
        m.momento = redondo(Math.max(min, Math.min(max, t)));
    }
}
// ⌘Z y ⌘⇧Z: cada cambio queda anotado (hasta 200).
const fotoV = () => JSON.stringify({ marcas: fv.marcas, aparece: fv.aparece, termina: fv.termina ?? null, terminaN: fv.terminaN ?? 0, momentos: fv.momentos ?? {}, carteles: fv.carteles ?? [], presentacion: fv.presentacion ?? null });
export function anotarV() {
    if (!fv) return;
    const f = fotoV();
    if (!fv.historia) {
        fv.historia = [f];
        fv.paso = 0;
        return;
    }
    if (fv.historia[fv.paso] === f) return;
    fv.historia = fv.historia.slice(0, fv.paso + 1);
    fv.historia.push(f);
    if (fv.historia.length > 200) fv.historia.shift();
    fv.paso = fv.historia.length - 1;
    guardarBorradorV();
}
function volverAV(paso) {
    if (!fv?.historia || paso < 0 || paso >= fv.historia.length) return;
    fv.paso = paso;
    const e = JSON.parse(fv.historia[paso]);
    fv.marcas = e.marcas;
    fv.aparece = e.aparece;
    fv.termina = e.termina;
    fv.terminaN = e.terminaN;
    fv.momentos = e.momentos ?? {};
    fv.carteles = e.carteles ?? [];
    fv.presentacion = e.presentacion ?? null;
    guardarBorradorV();
    pantalla.pintarMarcasV();
}
function aLaMarcaV(sentido) {
    const t = ahoraV();
    const ts = [...new Set(marcasDeLineaV().map((mk) => redondo(mk.t)))].sort((a, b) => a - b);
    const destino = sentido < 0 ? ts.filter((x) => x < t - 0.5 / 60).pop() : ts.find((x) => x > t + 0.5 / 60);
    if (destino !== undefined) {
        fv.video?.pause();
        irAV(destino);
    }
}
export function teclasVideo(e) {
    if (!fv?.video || e.target.closest?.('input, textarea, select') || document.querySelector('.hoja-fondo')) return;
    if ((e.metaKey || e.ctrlKey) && !e.altKey) {
        if (e.key.toLowerCase() === 'z') {
            e.preventDefault();
            anotarV();
            return volverAV(fv.paso + (e.shiftKey ? 1 : -1));
        }
        if (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '_') {
            e.preventDefault();
            return acercarV(e.key === '-' || e.key === '_' ? 1 : -1);
        }
        return;
    }
    if (e.altKey) return;
    const k = e.key;
    const boton = fv.motor.botones.find((b) => b.tecla?.toLowerCase() === k.toLowerCase());
    const momento = fv.motor.momentos?.find((x) => x.tecla?.toLowerCase() === k.toLowerCase());
    if (momento) {
        e.preventDefault();
        momentoV(momento.id);
    } else if (fv.motor.libre?.tecla?.(k, ctxLibreV())) {
        e.preventDefault();
    } else if (boton && !fv.motor.elegir && !fv.motor.libre) {
        e.preventDefault();
        marcarV(boton.cat);
    } else if (fv.motor.elegir && /^[0-9]$/.test(k) && (k === '0' ? 9 : Number(k) - 1) < fv.lista.length) {
        e.preventDefault();
        elegirV(k === '0' ? 9 : Number(k) - 1);
    } else if ((k === 'p' || k === 'P') && fv.motor.presentacion) {
        e.preventDefault();
        arrancaPresentacionV();
    } else if (k === fv.motor.medio?.tecla) {
        e.preventDefault();
        medioV();
    } else if ((k === 't' || k === 'T') && fv.motor.termina) {
        e.preventDefault();
        terminaV();
    } else if (k.toLowerCase() === fv.motor.cartel?.tecla.toLowerCase()) {
        e.preventDefault();
        cartelV();
    } else if ((k === 'a' || k === 'A') && fv.motor.queAparece) {
        e.preventDefault();
        apareceV();
    } else if (k === 'Backspace' || k === 'Delete') {
        e.preventDefault();
        deshacerV();
    } else if (k === 'v' || k === 'V') {
        e.preventDefault();
        cambiarVelocidad(fv.video);
    } else if (k === ' ') {
        e.preventDefault();
        alternarV();
    } else if (k === 'ArrowLeft' || k === 'ArrowRight') {
        e.preventDefault();
        saltarV((e.shiftKey ? 1 : CUADRO_V()) * (k === 'ArrowLeft' ? -1 : 1));
    } else if (k === 'ArrowUp' || k === 'ArrowDown') {
        e.preventDefault();
        aLaMarcaV(k === 'ArrowUp' ? -1 : 1);
    } else if (k === 'Home' || k === 'End') {
        e.preventDefault();
        fv.video.pause();
        irAV(k === 'Home' ? 0 : duracionV());
    } else return;
    anotarV();
}
export function saltarV(d) {
    fv.video?.pause();
    irAV(ahoraV() + d);
    fv.video?.oir?.(); // en «Solo el sonido», un pedacito del momento al que llegó
}
export function alternarV() {
    const video = fv?.video;
    if (!video) return;
    if (video.paused) {
        if (Number.isFinite(fv.pendiente)) saltarYaV(fv.pendiente);
        video.play().catch(() => {});
    } else video.pause();
}
export function acercarV(paso) {
    const k = Math.max(0, Math.min(VENTANAS_V.length - 1, VENTANAS_V.indexOf(fv.ventana) + paso));
    fv.ventana = VENTANAS_V[k];
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./cargar-video-base.js).
Object.assign(pantalla, { anotarV, teclasVideo });
