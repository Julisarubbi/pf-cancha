// El Censo de hinchas: marcar sobre el video, los cambios, guardar y el teclado.
// Es una parte de js/censo.js, que se partió el 28/12/2026 (PF: «partir las cuatro pantallas grandes que quedaron enteras»). Importa de la base
// (js/censo-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { prepararCenso, dibujarCensoVideo, ganaCenso, MIN_ENTRE, GANA, QUIETO } from './censo-video.js';
import { buscarCortes } from './cortes.js';
import { picosV } from './cargar-video.js';
import { leerAudioDeArchivo, guardarRonda, conEncuadre, comprimirAudio } from './rondas.js';
import { nuevoId } from './comun.js';
import { cartelPregunta } from './cartel.js';
import { TITULO, ROTULO, cs, ponerCenso, pintarEstado, pintarOtros, pantalla } from './censo-base.js';
import { edicionDe, guardarEdicion, rondaDe, MARCAR, NINGUNO, milesimas, MAX_EQUIPOS } from './censo-guardado.js';
import { pantallaDatos } from './censo-datos.js';

// ---------- Marcar sobre el video ----------
// La pantalla es la misma para los formatos que cuentan personas sobre un video ya cortado (este y «Versus»,
// js/versus.js); lo propio de cada uno lo dice su motor:
//   { rotulo, prefijo (el id de la ronda), nombre, ninguno (la cruz roja en el 0), busca (sumar otro escribiendo), textos,
//     guardar(ed), rondaDe(ed), preparar(r), dibujar(c, t, r, marcas, opciones), gana(r), volver(app, ed) }
// `ed` trae equipos [{ id, nombre, src }] (los que se votan), cortes, votos, meta, archivo y dur.
const MOTOR_CENSO = {
    rotulo: ROTULO,
    prefijo: 'censo',
    nombre: TITULO,
    ninguno: true,
    busca: true,
    textos: { pregunta: '¿De qué equipo es?', toca: 'Tocá su equipo', cuando: 'Tocá su equipo cuando lo nombre', mal: 'Si quedó mal, tocá el equipo correcto', teclas: '<kbd>1</kbd> a <kbd>9</kbd> los equipos · <kbd>0</kbd> de ninguno · una letra busca otro equipo', marca: 'cuándo nombró a su equipo' },
    guardar: (ed) => guardarEdicion(ed),
    rondaDe,
    preparar: prepararCenso,
    dibujar: dibujarCensoVideo,
    gana: ganaCenso,
    volver: (app, ed) => pantallaDatos(app, edicionDe(ed.id) ?? ed)
};
const DEDO = 0.18; // lo que tarda el dedo desde que se escucha el equipo (segundos de verdad)
export const ANTES_DEL_CORTE = 0.04;
const VENTANAS = [2, 4, 8, 16, 32];
export function salirDeCenso() {
    if (!cs) return;
    cs.cerrado = true;
    cancelAnimationFrame(cs.cuadro);
    clearTimeout(cs.relojAviso);
    removeEventListener('keydown', teclas);
    cs.video?.pause();
    cs.video?.removeAttribute('src');
    URL.revokeObjectURL(cs.url);
    ponerCenso(null);
}
const ajustesMarcar = () => {
    try {
        const v = JSON.parse(localStorage.getItem(MARCAR)) ?? {};
        return { frena: v.frena !== false, velocidad: [0.5, 0.75, 1].includes(v.velocidad) ? v.velocidad : 1 };
    } catch {
        return { frena: true, velocidad: 1 };
    }
};
export function abrirMarcar(app, ed, archivo, motor = MOTOR_CENSO) {
    salirDeCenso();
    const yo = (ponerCenso({ app, ed, motor, archivo, url: URL.createObjectURL(archivo), video: null, audio: null, picos: null, voz: null, buscando: -1, leyendo: true, error: '', aviso: '', ventana: 8, toma: -1, hechas: new Set(), sumar: false, revisa: false, espera: false, historia: [], paso: 0, q: '', tBusca: null, ...ajustesMarcar() }));
    cs.historia = [foto()];
    pantalla.pintarMarcar();
    addEventListener('keydown', teclas);
    leerAudioDeArchivo(archivo).then((audio) => {
        if (cs !== yo) return;
        cs.audio = audio;
        cs.picos = { lejos: picosV(audio, 0.02), cerca: picosV(audio, 1 / 240) };
        cs.voz = picosV(audio, 0.01).valores;
    }).catch(async () => {
        // Sin sonido se puede marcar igual: los cortes salen de la imagen. La ronda se guarda en silencio.
        for (let k = 0; k < 100 && cs === yo && !(cs.video?.duration > 0); k++) await new Promise((ok) => setTimeout(ok, 100));
        if (cs !== yo) return;
        if (!(cs.video?.duration > 0)) {
            cs.error = 'No se pudo abrir este video: probá con una copia exportada desde CapCut en H.264.';
            return;
        }
        cs.audio = { frecuencia: 24000, muestras: new Float32Array(Math.ceil(cs.video.duration * 24000)) };
        cs.picos = { lejos: picosV(cs.audio, 0.02), cerca: picosV(cs.audio, 1 / 240) };
        cs.aviso = 'Este video no tiene sonido, o no se pudo leer. Se puede marcar igual.';
    }).finally(() => {
        if (cs !== yo) return;
        cs.leyendo = false;
        pintarEstado();
        pantalla.pintarPanel();
    });
}
export const ahora = () => cs.video?.currentTime ?? 0;
export const duracion = () => cs.video?.duration || cs.ed.dur || 1;
// Las tomas: de un corte al siguiente (-1, antes del primero).
export const tomaEn = (t) => {
    let k = -1;
    while (k + 1 < cs.ed.cortes.length && cs.ed.cortes[k + 1] <= t + 0.012) k++;
    return k;
};
export const inicioToma = (k) => (k < 0 ? 0 : cs.ed.cortes[k]);
export const finToma = (k) => cs.ed.cortes[k + 1] ?? duracion();
export const votosDe = (k) => {
    const a = k < 0 ? 0 : inicioToma(k) - 0.012, b = finToma(k) - (k + 1 < cs.ed.cortes.length ? 0.012 : -1);
    return cs.ed.votos.filter((v) => v.t >= a && v.t < b);
};
export const equipoDe = (id) => (id === 'ninguno' && cs.motor.ninguno ? NINGUNO : cs.ed.equipos.find((e) => e.id === id));

// Dónde arranca la voz de la respuesta en una toma: la última vez que el sonido se levanta con fuerza después de un
// silencio (si el que pregunta se escucha antes, no cuenta).
function vozEn(a, b) {
    const v = cs.voz;
    const medio = a + (b - a) * 0.35;
    if (!v) return medio;
    const i0 = Math.max(0, Math.floor((a + 0.03) * 100)), i1 = Math.min(v.length, Math.floor(b * 100));
    let tope = 0;
    for (let i = i0; i < i1; i++) tope = Math.max(tope, v[i]);
    if (tope < 0.04) return medio;
    const golpes = [];
    let callado = 99;
    for (let i = i0; i < i1; i++) {
        if (v[i] > tope * 0.35) {
            if (callado >= 12) golpes.push({ i, alto: 0 });
            golpes.at(-1).alto = Math.max(golpes.at(-1).alto, v[i]);
            callado = 0;
        } else callado++;
    }
    const g = golpes.filter((x) => x.alto > tope * 0.6).at(-1);
    return g ? Math.max(a, g.i / 100) : medio;
}

// ---------- Los cambios ----------
const foto = () => JSON.stringify({ cortes: cs.ed.cortes, votos: cs.ed.votos, ...(cs.motor.busca ? { equipos: cs.ed.equipos } : {}) });
export function cambio() {
    const f = foto();
    if (cs.historia[cs.paso] !== f) {
        cs.historia = [...cs.historia.slice(0, cs.paso + 1), f].slice(-200);
        cs.paso = cs.historia.length - 1;
    }
    cs.motor.guardar(cs.ed);
    pantalla.pintarPanel();
}
export function volverA(paso) {
    if (paso < 0 || paso >= cs.historia.length) return;
    cs.paso = paso;
    Object.assign(cs.ed, JSON.parse(cs.historia[paso]));
    cs.motor.guardar(cs.ed);
    pantalla.pintarPanel();
}
export function avisar(t) {
    cs.aviso = t;
    pintarEstado();
    clearTimeout(cs.relojAviso);
    cs.relojAviso = setTimeout(() => {
        if (!cs) return;
        cs.aviso = '';
        pintarEstado();
    }, 3500);
}
// El equipo `e` en la toma `k`, en el segundo t: si ya había uno de antes, lo cambia; si no (o con «Otro acá»), se suma.
function ponerVoto(e, k, t) {
    const ya = votosDe(k);
    if (ya.length && !cs.sumar && !cs.hechas.has(k)) {
        const v = ya.reduce((m, x) => (Math.abs(x.t - t) < Math.abs(m.t - t) ? x : m));
        v.e = e;
    } else {
        const a = inicioToma(k), b = finToma(k);
        t = Math.max(a, Math.min(b - 0.03, t));
        // Dos votos no pueden caer juntos: el nuevo va después.
        for (const v of cs.ed.votos) if (Math.abs(v.t - t) < MIN_ENTRE) t = v.t + MIN_ENTRE;
        cs.ed.votos.push({ t: milesimas(t), e });
        cs.ed.votos.sort((x, y) => x.t - y.t);
    }
    cs.hechas.add(k);
    cs.sumar = false;
}
// Se tocó un equipo. `cuando`: el momento del toque (con el buscador, cuando se empezó a escribir).
export function votar(e, cuando = null) {
    if (!cs.video || cs.buscando >= 0) return;
    if (!equipoDe(e)) return;
    const c = cuando ?? { t: ahora(), sonando: !cs.video.paused };
    let k = tomaEn(c.t);
    if (c.sonando) {
        const t = c.t - DEDO * cs.velocidad;
        // Tocado apenas empezó la toma, y la anterior quedó sin equipo: era para la anterior.
        if (tomaEn(t) < k && !votosDe(k - 1).length) k -= 1;
        ponerVoto(e, k, Math.max(t, inicioToma(k) + 0.02));
        cambio();
        if (cs.video.paused) cs.video.play().catch(() => {});
        return;
    }
    const quedarse = cs.sumar;
    const ya = votosDe(k);
    ponerVoto(e, k, quedarse && ya.length ? Math.max(ya.at(-1).t + 0.25, c.t) : cs.espera || !cs.voz ? vozEn(inicioToma(k), finToma(k)) : c.t);
    cambio();
    // Frenado al final de la persona: sigue con la que viene.
    if (cs.espera || cuando) irAToma(k + 1);
}
export function irAToma(k, { revisa = false } = {}) {
    if (!cs?.video) return;
    if (k >= cs.ed.cortes.length) {
        if (!votosDe(cs.ed.cortes.length - 1).length) return;
        cs.espera = false;
        return avisar('Es la última persona del video.');
    }
    k = Math.max(cs.ed.cortes.length ? 0 : -1, k);
    cs.espera = false;
    cs.sumar = false;
    cs.hechas.delete(k);
    cs.toma = k;
    cs.revisa = revisa;
    cs.video.currentTime = inicioToma(k) + 0.015;
    cs.video.play().catch(() => {});
    pantalla.pintarPanel();
}
// La próxima persona sin equipo (desde la que se está viendo).
export function irASinMarcar() {
    const n = cs.ed.cortes.length;
    const desde = Math.max(0, tomaEn(ahora()) + 1);
    for (let i = 0; i < n; i++) {
        const k = (desde + i) % n;
        if (!votosDe(k).length) return irAToma(k);
    }
    avisar('Ya están todas marcadas.');
}
export function sacarVoto() {
    const ya = votosDe(tomaEn(ahora()));
    if (!ya.length) return volverA(cs.paso - 1);
    const v = ya.reduce((m, x) => (Math.abs(x.t - ahora()) < Math.abs(m.t - ahora()) ? x : m));
    cs.ed.votos = cs.ed.votos.filter((x) => x !== v);
    cambio();
}
export function ponerCorte() {
    const t = milesimas(ahora());
    const cerca = cs.ed.cortes.find((x) => Math.abs(x - t) < 0.08);
    if (cerca !== undefined) return avisar('Ya hay un corte acá.');
    cs.ed.cortes = [...cs.ed.cortes, t].sort((a, b) => a - b);
    cambio();
}
export function sacarCorte() {
    const k = tomaEn(ahora());
    if (k < 0) return avisar('Antes de esta toma no hay ningún corte.');
    cs.ed.cortes = cs.ed.cortes.filter((_, i) => i !== k);
    cs.toma = tomaEn(ahora());
    cambio();
}
// Los equipos con más votos, a las teclas 1 a 9.
export function ordenarTeclas() {
    const n = new Map();
    for (const v of cs.ed.votos) n.set(v.e, (n.get(v.e) ?? 0) + 1);
    cs.ed.equipos = cs.ed.equipos.map((e, i) => [e, i]).sort((a, b) => (n.get(b[0].id) ?? 0) - (n.get(a[0].id) ?? 0) || a[1] - b[1]).map(([e]) => e);
    cambio();
}
export async function buscarPersonas() {
    const yo = cs;
    if (!cs.video || cs.buscando >= 0) return;
    if (cs.ed.votos.length && !(await cartelPregunta('¿Buscar de nuevo a las personas? Lo que marcaste queda; se rehacen los cortes.'))) return;
    cs.buscando = 0;
    cs.video.playbackRate = 1;
    pantalla.pintarPanel();
    const cortes = await buscarCortes(cs.video, {
        seguir: () => cs === yo,
        alAvanzar: (x) => {
            if (cs !== yo) return;
            const p = Math.round(x * 100);
            if (p === cs.buscando) return;
            cs.buscando = p;
            const b = document.getElementById('censo-avance');
            if (b) b.style.width = `${p}%`;
        }
    });
    if (cs !== yo) return;
    cs.buscando = -1;
    if (!cortes) {
        pantalla.pintarPanel();
        return avisar('No se pudo mirar el video. Tocá «Buscar de nuevo».');
    }
    cs.ed.cortes = cortes;
    cs.ed.archivo = cs.archivo.name;
    cs.ed.dur = cs.video.duration;
    cs.toma = -1;
    cambio();
    if (!cortes.length) avisar('No encontré cortes: marcá a cada persona de corrido, o sumá los cortes a mano.');
}

// ---------- Guardar ----------
export async function guardarYAjustar() {
    const { ed, audio, archivo } = cs;
    if (!ed.votos.length || !audio) return;
    cs.video.pause();
    const { motor } = cs;
    const r = motor.rondaDe(ed);
    const fin = milesimas(ed.votos.at(-1).t + GANA + QUIETO);
    const { frecuencia, muestras } = audio;
    const sonido = comprimirAudio({ muestras: muestras.subarray(0, Math.min(muestras.length, Math.round((fin + 1) * frecuencia))), frecuencia, desde: 0 });
    const fecha = Date.now();
    const boton = document.getElementById('censo-guardar');
    boton.disabled = true;
    boton.textContent = 'GUARDANDO…';
    try {
        const ronda = { ...r, id: `${motor.prefijo}-${fecha}`, fecha, pista: null, nombre: ed.nombre || motor.nombre, origen: 'video', archivo: archivo.name, fin, video: false };
        await guardarRonda(conEncuadre(ronda), sonido);
        salirDeCenso();
        location.hash = `#/rondas/${encodeURIComponent(ronda.id)}`;
    } catch {
        if (!cs) return;
        pantalla.pintarPanel();
        avisar('No se pudo guardar la ronda en este navegador (¿falta lugar?).');
    }
}

// ---------- El teclado ----------
function teclas(e) {
    if (!cs || cs.buscando >= 0) return;
    const enCampo = e.target.closest?.('input, select, textarea');
    if (enCampo) {
        if (e.target.id !== 'censo-otro') return;
        if (e.key === 'Escape') {
            e.preventDefault();
            cerrarBuscador();
        } else if (e.key === 'Enter') {
            e.preventDefault();
            document.querySelector('#censo-otros [data-sumar]')?.click();
        }
        return;
    }
    if (e.metaKey || e.ctrlKey) {
        if (e.key.toLowerCase() === 'z') {
            e.preventDefault();
            volverA(cs.paso + (e.shiftKey ? 1 : -1));
        } else if (['+', '=', '-', '_'].includes(e.key)) {
            e.preventDefault();
            acercar(e.key === '-' || e.key === '_' ? 1 : -1);
        }
        return;
    }
    if (e.altKey) return;
    const k = e.key;
    if (k === '0' && cs.motor.ninguno) votar('ninguno');
    else if (/^[1-9]$/.test(k)) {
        const eq = cs.ed.equipos[Number(k) - 1];
        if (eq) {
            tocar(eq.id);
            votar(eq.id);
        }
    } else if (k === ' ') alternar();
    else if (k === 'ArrowUp') irAToma(tomaEn(ahora()) - 1, { revisa: true });
    else if (k === 'ArrowDown') irAToma(tomaEn(ahora()) + 1);
    else if (k === 'Enter') irAToma(tomaEn(ahora()), { revisa: true });
    else if (k === 'ArrowLeft' || k === 'ArrowRight') saltar((e.shiftKey ? 1 : 1 / 60) * (k === 'ArrowLeft' ? -1 : 1));
    else if (k === '+') otroAca();
    else if (k === 'Backspace' || k === 'Delete') sacarVoto();
    else if (cs.motor.busca && /^\p{L}$/u.test(k)) abrirBuscador(k);
    else return;
    e.preventDefault();
}
export function otroAca() {
    cs.video.pause();
    cs.sumar = !cs.sumar;
    pantalla.pintarPanel();
}
export function tocar(id) {
    const b = document.querySelector(`[data-voto="${CSS.escape(id)}"]`);
    if (!b) return;
    b.classList.remove('toco');
    void b.offsetWidth;
    b.classList.add('toco');
}
// Escribir una letra (o tocar el campo) busca un equipo que todavía no está. El momento es el de esa primera letra.
export function abrirBuscador(letra = '') {
    const campo = document.getElementById('censo-otro');
    if (!campo) return;
    if (!cs.tBusca) cs.tBusca = { t: ahora(), sonando: !cs.video.paused };
    cs.video.pause();
    campo.focus();
    if (letra) {
        campo.value = cs.q = letra;
        pintarOtros();
    }
}
function cerrarBuscador() {
    cs.q = '';
    cs.tBusca = null;
    const campo = document.getElementById('censo-otro');
    if (campo) {
        campo.value = '';
        campo.blur();
    }
    pintarOtros();
}
export function sumarYVotar(nombre, src) {
    let eq = cs.ed.equipos.find((e) => e.src === src);
    if (!eq) {
        if (cs.ed.equipos.length >= MAX_EQUIPOS) return avisar(`Entran ${MAX_EQUIPOS} equipos como mucho.`);
        eq = { id: nuevoId('e'), nombre, src };
        cs.ed.equipos.push(eq);
        cs.motor.preparar(cs.motor.rondaDe(cs.ed)).then(() => cs && (cs.dibujado = ''));
    }
    const cuando = cs.tBusca;
    cerrarBuscador();
    votar(eq.id, cuando);
}
export function alternar() {
    if (!cs.video.paused) return cs.video.pause();
    if (cs.espera) return irAToma(cs.toma, { revisa: true });
    cs.video.play().catch(() => {});
}
function saltar(d) {
    cs.video.pause();
    cs.espera = false;
    cs.video.currentTime = Math.max(0, Math.min(duracion(), ahora() + d));
}
export function acercar(paso) {
    cs.ventana = VENTANAS[Math.max(0, Math.min(VENTANAS.length - 1, VENTANAS.indexOf(cs.ventana) + paso))];
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./censo-base.js).
Object.assign(pantalla, { salirDeCenso, abrirMarcar });
