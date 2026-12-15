// Grande, Mediano, Chico en la cancha: mientras la cámara graba, este celular hace de control. Arriba, grande, el club
// que va; abajo, GRANDE, MEDIANO o CHICO, que se tocan cuando el hincha contesta. Nada más: cuándo aparece cada escudo
// va solo y, si hace falta, se corre después en la pantalla de marcar (en la cancha, el entrevistador ya hace
// bastante). El micrófono escucha todo, para sincronizar en CapCut. Al terminar, la ronda queda guardada (como las del
// video, con origen 'cancha') y se abre en la pantalla de marcar para ajustar y armar el video.
//
// Los tiempos de la ronda van en segundos desde 6 s antes de arrancar (el micrófono guarda siempre los últimos 8 s):
// así la presentación tiene lugar aunque la primera respuesta llegue enseguida. Cada respuesta va ADELANTO antes de
// su toque (lo que se tarda en tocar después de oír), sin quedar antes de que su escudo llegue al centro.

import { PALABRAS, placaDe } from './placas.js';
import { minimoRespuesta } from './categorias-video.js';
import { minimoRespuesta as minimoGrilla } from './grilla-video.js';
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

// Las respuestas, en segundos desde 6 s antes de arrancar. Cada escudo aparece solo (la presentación termina 1 s antes
// de la primera respuesta; los demás entran medio segundo después de la respuesta anterior).
export function armarRonda({ base, toques, inicio }) {
    const t = (hora) => Math.round((hora - inicio + ANTES)) / 1000;
    const cats = toques.filter((x) => x.tipo === 'cat');
    const r = {
        juego: base.juego ?? 'categorias',
        tipo: base.tipo,
        pais: base.pais,
        ...(base.juego === 'grilla' ? { titulo: base.titulo ?? '', botones: base.botones ?? 'sino' } : {}),
        ...(base.extra ?? {}), // lo propio de cada formato (en «Más grande o más chico», el equipo y los colores)
        items: base.juego === 'grilla' ? [...base.items] : base.items.slice(0, cats.length), // la grilla, entera
        presentacion: [...base.presentacion],
        desde: null,
        escala: base.escala,
        posY: base.posY,
        aciertos: []
    };
    cats.forEach((x, k) => {
        const a = { i: k, cat: x.cat, toque: t(x.hora), momento: Math.max(0, t(x.hora) - ADELANTO), movido: false };
        r.aciertos.push(a);
        a.momento = cuadro(Math.max(a.momento, (r.juego === 'grilla' ? minimoGrilla : minimoRespuesta)(r, k)));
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
        id: `${r.juego}-${fecha}`,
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
    if (cat !== undefined) {
        if (c.estado === 'fin' || c.estado === 'completo') return;
        if (c.estado === 'listo') arrancar();
        const k = vaAhora();
        if (k >= n) return;
        c.toques.push({ tipo: 'cat', k, cat: Number(cat), hora: performance.now() });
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
    const placa = base.colores ? { franjas: base.colores } : placaDe(base.pais);
    const palabras = base.palabras ?? PALABRAS[base.tipo] ?? PALABRAS.clubes;
    const color = (j) => (placa.botones ?? placa.franjas)[j] ?? '#888';
    const fin = c.estado === 'fin', completo = c.estado === 'completo';
    const r = c.ronda;
    const cuantos = k === n ? `Los ${n} ubicados` : `${k} de ${n}`;

    // Arriba: el club que va, grande (o cómo quedó la ronda).
    let ahora;
    if (fin) {
        ahora = r?.estado === 'guardada'
            ? `<div class="cancha-texto"><small>GUARDADA</small><b>${cuantos}</b><small>${r.sinAudio ? 'Sin audio del micrófono: va a costar sincronizar.' : 'Con el audio del micrófono, para sincronizar con la cámara.'}</small></div>`
            : '<div class="cancha-texto"><small>NO SE PUDO GUARDAR</small><b>Probá de nuevo</b><small>¿Falta lugar en el celular?</small></div>';
    } else if (completo) {
        ahora = `<div class="cancha-texto"><small>TERMINÓ · GUARDANDO</small><b>${cuantos}</b><small>Unos segundos, para que entre el final del audio. Si tocaste mal, DESHACER.</small></div>`;
    } else {
        const it = base.items[k];
        ahora = `<img src="${it.src}" alt=""><div class="cancha-texto"><small>${k + 1} DE ${n}${c.estado === 'listo' ? ' · TOCÁ ARRANCAR O LA CATEGORÍA' : ''}</small><b>${esc(it.nombre)}</b></div>`;
    }

    // Abajo: las categorías mientras se juega; al final, MARCAR Y VIDEO y OTRO HINCHA en su lugar.
    let medio, abajo;
    if (fin) {
        medio = `<div class="cancha-final">${r?.estado === 'guardada' ? `<a class="cancha-marcar" href="#/rondas/${encodeURIComponent(r.id)}">MARCAR Y VIDEO</a>` : ''}<button class="cancha-principal verde" data-accion="principal">OTRO HINCHA</button></div>`;
        abajo = '';
    } else {
        // En «Más grande o más chico», cada botón dice dónde queda el rival, con su nombre: si el hincha lo dice al revés
        // («Bolivia es más grande que Brasil»), se toca lo que significa («Brasil es más chica que Bolivia»).
        const rival = base.items[Math.min(k, n - 1)]?.nombre ?? '', propio = base.extra?.propio?.nombre ?? '';
        const frase = (j) => (base.juego === 'escala' && rival && propio ? `<small>${esc(j === 1 ? `${rival} es igual a ${propio}` : `${rival} es ${palabras[j].toLowerCase()} que ${propio}`)}</small>` : '');
        medio = `<div class="cancha-cats" style="--n:${palabras.length}">${palabras.map((p, j) => `<button class="cancha-cat" data-cat="${j}" style="--club:${color(j)};color:${textoSobre(color(j))}"${completo ? ' disabled' : ''}>${esc(p)}${frase(j)}</button>`).join('')}</div>`;
        const puedeDeshacer = (c.estado === 'jugando' && c.toques.length) || completo;
        const principal = c.estado === 'jugando' ? ['TERMINAR', 'rojo'] : c.estado === 'listo' ? ['ARRANCAR', 'verde'] : null;
        abajo = `<div class="cancha-abajo">
    <button class="cancha-deshacer" data-accion="deshacer"${puedeDeshacer ? '' : ' disabled'}>${iconoDeshacer}DESHACER</button>
    ${principal ? `<button class="cancha-principal ${principal[1]}" data-accion="principal">${principal[0]}</button>` : ''}
  </div>`;
    }

    c.app.innerHTML = `
<section class="cancha">
  <div class="cancha-arriba">
    <button class="cancha-volver" data-volver aria-label="Volver a la presentación">${flecha}</button>
    <p>${esc(base.juego === 'grilla' ? base.titulo || 'Grilla de gráficas' : base.juego === 'escala' ? 'Más grande o más chico' : palabras.map((p) => p.charAt(0) + p.slice(1).toLowerCase()).join(', '))}<small>EN LA CANCHA${base.juego === 'grilla' ? '' : ` · ${esc(base.lugar)}`}</small></p>
    ${htmlIndicador('en-pie')}
  </div>
  <div class="cancha-ahora${fin || completo ? ' solo-texto' : ''}">${ahora}</div>
  ${medio}
  ${abajo}
</section>`;
}
