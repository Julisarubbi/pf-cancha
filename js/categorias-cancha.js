// Grande, Mediano, Chico en la cancha: mientras la cámara graba, este celular hace de control. Se toca APARECE cuando
// el entrevistador nombra al club (si no, aparece solo) y GRANDE, MEDIANO o CHICO cuando el hincha contesta. El
// micrófono escucha todo, para sincronizar en CapCut. Al terminar, la ronda queda guardada (como las del video, con
// origen 'cancha') y se abre en la pantalla de marcar para ajustar y armar el video.
//
// Los tiempos de la ronda van en segundos desde 6 s antes de arrancar (el micrófono guarda siempre los últimos 8 s):
// así la presentación tiene lugar aunque la primera respuesta llegue enseguida. Cada respuesta va ADELANTO antes de
// su toque (lo que se tarda en tocar después de oír), sin quedar antes de que su escudo llegue al centro.

import { PALABRAS, placaDe } from './placas.js';
import { T, seg, entraPrimero } from './motor-magenta.js';
import { minimoRespuesta } from './categorias-video.js';
import { htmlIndicador, conMicrofono, elegirMicrofono, prenderMicrofono, apagarMicrofono, empezarRondaMicrofono, terminarRondaMicrofono, audioEntre, ADELANTO } from './limpio.js';
import { guardarRonda, comprimirAudio, nombreNuevo } from './rondas.js';

const ANTES = 6000; // ms de audio antes de arrancar
const COLA = 5000; // ms de audio después de terminar (el video sigue 1,8 s después de la última respuesta)
const ESPERA = 5200; // se guarda cuando ya entró la cola; hasta ahí se puede deshacer

const esc = (t) => String(t).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const iconoDeshacer = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/></svg>';
const cuadro = (x) => Math.round(x * 60) / 60;

// Texto negro sobre colores claros (amarillo, blanco), blanco sobre los oscuros.
function textoSobre(color) {
    const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color ?? '');
    if (!m) return '#fff';
    const [r, g, b] = m.slice(1).map((h) => parseInt(h, 16) / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55 ? '#0b0b0b' : '#fff';
}

let c = null; // la pantalla: { app, base, volver, estado, inicio, finHora, toques, ronda, espera }
let guardando = 0; // rondas que todavía esperan su audio

function apagarSiSeFue() {
    if (!c && !guardando) apagarMicrofono();
}

// base: { tipo, pais, lugar, items: [{ id, nombre, src }], presentacion: [src], escala, posY }
// volver(): vuelve a la presentación. Llamarlo desde un toque: prende el micrófono.
export function pantallaCancha(app, base, volver) {
    salirDeCancha();
    if (!conMicrofono()) elegirMicrofono(true); // sin micrófono no se puede sincronizar con la cámara
    prenderMicrofono();
    c = { app, base, volver, estado: 'listo', inicio: 0, finHora: 0, toques: [], ronda: null, espera: 0, bloqueo: null };
    pedirPantallaPrendida();
    app.onclick = tocar;
    pintar();
}

export function salirDeCancha() {
    if (!c) return;
    // Si quedó una ronda esperando su audio, se guarda igual (el temporizador sigue); el micrófono se apaga después.
    soltarPantalla();
    c = null;
    apagarSiSeFue();
}

// Que el celular no se apague mientras se graba (si el navegador lo deja).
async function pedirPantallaPrendida() {
    try {
        const b = await navigator.wakeLock?.request('screen');
        if (c && b) c.bloqueo = b;
        else b?.release?.();
    } catch {
        /* no pasa nada */
    }
}
function soltarPantalla() {
    try {
        c?.bloqueo?.release?.();
    } catch {
        /* no pasa nada */
    }
}

const respuestas = () => c.toques.filter((x) => x.tipo === 'cat');
const vaAhora = () => respuestas().length;

function arrancar() {
    c.estado = 'jugando';
    c.inicio = performance.now();
    c.toques = [];
    prenderMicrofono();
    empezarRondaMicrofono();
}

function terminar() {
    c.estado = 'completo';
    c.finHora = performance.now();
    const foto = { base: c.base, toques: c.toques.map((x) => ({ ...x })), inicio: c.inicio, finHora: c.finHora };
    const esta = { estado: 'esperando' };
    c.ronda = esta;
    guardando += 1;
    c.espera = setTimeout(() => guardarLaRonda(foto, esta), ESPERA);
}

// Deshacer después de terminar: la ronda no se guarda y se sigue jugando.
function seguir() {
    clearTimeout(c.espera);
    guardando -= 1;
    c.ronda = null;
    c.estado = 'jugando';
}

// Las respuestas y cuándo aparece cada escudo, en segundos desde 6 s antes de arrancar.
export function armarRonda({ base, toques, inicio }) {
    const t = (hora) => Math.round((hora - inicio + ANTES)) / 1000;
    const cats = toques.filter((x) => x.tipo === 'cat');
    const r = {
        juego: 'categorias',
        tipo: base.tipo,
        pais: base.pais,
        items: base.items.slice(0, cats.length),
        presentacion: [...base.presentacion],
        desde: null,
        escala: base.escala,
        posY: base.posY,
        aciertos: []
    };
    // APARECE en el primer club: la presentación termina ahí (arranca lo que haga falta antes).
    const ap0 = toques.find((x) => x.tipo === 'aparece' && x.k === 0);
    if (ap0) r.desde = cuadro(Math.max(0, t(ap0.hora) - seg(Math.max(0, entraPrimero(r.presentacion.length)))));
    cats.forEach((x, k) => {
        const a = { i: k, cat: x.cat, toque: t(x.hora), momento: Math.max(0, t(x.hora) - ADELANTO), movido: false };
        const ap = k > 0 ? toques.filter((y) => y.tipo === 'aparece' && y.k === k).pop() : null;
        if (ap) a.aparece = cuadro(Math.max(r.aciertos[k - 1].momento + seg(T.aFila), t(ap.hora)));
        r.aciertos.push(a);
        a.momento = cuadro(Math.max(a.momento, minimoRespuesta(r, k)));
    });
    return r;
}

async function guardarLaRonda(foto, esta) {
    const base0 = foto.inicio - ANTES;
    const a = audioEntre(base0, foto.finHora + COLA);
    if (c?.estado !== 'jugando') terminarRondaMicrofono(); // si ya arrancó otro hincha, el micrófono sigue con ese
    guardando -= 1;
    const fecha = Date.now();
    const r = armarRonda(foto);
    const ronda = {
        ...r,
        id: `categorias-${fecha}`,
        fecha,
        nombre: `${await nombreNuevo(fecha)} · ${foto.base.lugar}`,
        origen: 'cancha',
        pista: null,
        fin: Math.round(foto.finHora - base0) / 1000,
        eventos: [],
        video: false
    };
    try {
        await guardarRonda(ronda, a ? comprimirAudio({ ...a, desde: 0 }) : null);
        Object.assign(esta, { estado: 'guardada', id: ronda.id, sinAudio: !a });
    } catch {
        esta.estado = 'no';
    }
    apagarSiSeFue();
    if (c?.ronda === esta) {
        c.estado = 'fin';
        pintar();
    }
}

function tocar(e) {
    if (!c) return;
    const b = e.target.closest('button, a');
    const accion = b?.dataset.accion;
    const cat = b?.dataset.cat;
    if (b?.dataset.volver !== undefined) {
        if (c.estado === 'jugando' && respuestas().length && !confirm('¿Salir? Se pierde lo marcado de este hincha.')) return;
        const volver = c.volver;
        if (c.estado === 'jugando') terminarRondaMicrofono();
        salirDeCancha();
        return volver();
    }
    if (!accion && cat === undefined) return;
    b.blur();
    const n = c.base.items.length;
    if (cat !== undefined || accion === 'aparece') {
        if (c.estado === 'fin' || c.estado === 'completo') return;
        if (c.estado === 'listo') arrancar();
        const k = vaAhora();
        if (k >= n) return;
        if (cat !== undefined) c.toques.push({ tipo: 'cat', k, cat: Number(cat), hora: performance.now() });
        else c.toques.push({ tipo: 'aparece', k, hora: performance.now() });
        latido(b);
        if (vaAhora() === n) terminar();
    } else if (accion === 'deshacer') {
        if (c.estado === 'completo') seguir();
        if (c.estado !== 'jugando' || !c.toques.length) return;
        c.toques.pop();
    } else if (accion === 'principal') {
        if (c.estado === 'listo') arrancar();
        else if (c.estado === 'jugando') {
            if (respuestas().length) terminar();
            else {
                // Sin ninguna respuesta no hay nada que guardar: vuelve a estar listo.
                terminarRondaMicrofono();
                Object.assign(c, { estado: 'listo', toques: [] });
            }
        } else if (c.estado === 'fin') Object.assign(c, { estado: 'listo', toques: [], ronda: null });
        else return;
    } else return;
    pintar();
}

function latido(b) {
    b.classList.remove('toco');
    void b.offsetWidth;
    b.classList.add('toco');
}

function pintar() {
    if (!c) return;
    const { base } = c;
    const n = base.items.length;
    const k = Math.min(vaAhora(), n);
    const placa = placaDe(base.pais);
    const palabras = PALABRAS[base.tipo] ?? PALABRAS.clubes;
    const color = (j) => placa.franjas[j] ?? '#888';
    const actual = base.items[k];
    const apareceYa = c.toques.some((x) => x.tipo === 'aparece' && x.k === k);
    const fin = c.estado === 'fin', completo = c.estado === 'completo';
    const r = c.ronda;

    const hechos = respuestas().map((x) => {
        const it = base.items[x.k];
        return `<span class="cancha-hecho" style="--club:${color(x.cat)}"><img src="${it.src}" alt=""><b>${esc(palabras[x.cat] ?? '')}</b></span>`;
    }).join('');

    let ahora;
    if (fin) {
        ahora = r?.estado === 'guardada'
            ? `<span><small>GUARDADA</small><b>${k === n ? `Los ${n} ubicados` : `${k} de ${n}`}</b><small>${r.sinAudio ? 'Sin audio del micrófono: va a costar sincronizar.' : 'Con el audio del micrófono, para sincronizar con la cámara.'}</small></span>`
            : '<span><small>NO SE PUDO GUARDAR</small><b>Probá de nuevo</b><small>¿Falta lugar en el celular?</small></span>';
    } else if (completo) {
        ahora = `<span><small>TERMINÓ · GUARDANDO</small><b>${k === n ? `Los ${n} ubicados` : `${k} de ${n}`}</b><small>Unos segundos, para que entre el final del audio. Si tocaste mal, DESHACER.</small></span>`;
    } else {
        const cuando = c.estado === 'listo'
            ? 'Tocá ARRANCAR cuando empiece (o directamente APARECE o la categoría).'
            : apareceYa ? 'Ya aparece. Tocá la categoría cuando conteste.'
                : k === 0 ? 'Aparece al final de la presentación. Con APARECE la corrés.' : 'Aparece solo, medio segundo después de la respuesta anterior.';
        ahora = `<img src="${actual.src}" alt=""><span><small>${k + 1} DE ${n} · AHORA VA</small><b>${esc(actual.nombre)}</b><small>${cuando}</small></span>`;
    }

    const jugable = !fin && !completo;
    const botones = palabras.map((p, j) => `<button class="cancha-cat" data-cat="${j}" style="--club:${color(j)};color:${textoSobre(color(j))}"${jugable ? '' : ' disabled'}>${esc(p)}</button>`).join('');
    const principal = fin ? ['OTRO HINCHA', 'verde'] : c.estado === 'jugando' ? ['TERMINAR', 'rojo'] : c.estado === 'listo' ? ['ARRANCAR', 'verde'] : null;
    const marcar = fin && r?.estado === 'guardada' ? `<a class="cancha-marcar" href="#/rondas/${encodeURIComponent(r.id)}">MARCAR Y VIDEO</a>` : '';
    const puedeDeshacer = (c.estado === 'jugando' && c.toques.length) || completo;

    c.app.innerHTML = `
<section class="cancha">
  <div class="cancha-arriba">
    <button class="cancha-volver" data-volver aria-label="Volver a la presentación">${flecha}</button>
    <p>${esc(palabras.map((p) => p.charAt(0) + p.slice(1).toLowerCase()).join(', '))}<small>EN LA CANCHA · ${esc(base.lugar)}</small></p>
    ${htmlIndicador('en-pie')}
  </div>
  <div class="cancha-ahora">${ahora}</div>
  <div class="cancha-hechos">${hechos}</div>
  <button class="cancha-aparece${apareceYa ? ' hecho' : ''}" data-accion="aparece"${jugable ? '' : ' disabled'}>APARECE<small>cuando lo nombran</small></button>
  <div class="cancha-cats">${botones}</div>
  <div class="cancha-abajo">
    <button class="cancha-deshacer" data-accion="deshacer"${puedeDeshacer ? '' : ' disabled'}>${iconoDeshacer}DESHACER</button>
    ${marcar}
    ${principal ? `<button class="cancha-principal ${principal[1]}" data-accion="principal">${principal[0]}</button>` : ''}
  </div>
  <p class="cancha-nota">La cámara graba aparte. Este celular escucha con el micrófono: en CapCut se sincroniza con la cámara.</p>
</section>`;
}
