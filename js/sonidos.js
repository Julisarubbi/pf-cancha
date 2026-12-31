// Los efectos de sonido de los juegos. Acertó, no supo, otra y pop son los de Punto Fútbol, en sonidos/ (WAV mono,
// sin el silencio del principio); tiempo y tic se hacen con el sintetizador del navegador.
// Pop (cheek-pop.wav) suena al elegir en ¿Se va o se queda?. En sonidos/ también está dinero.wav, que todavía no usa
// ningún juego.
//
// En la cancha no suenan: el iPhone no deja que un sonido quede en la grabación de pantalla sin salir por el
// parlante. Por eso la página anota en qué momento pasó cada cosa y, al final, arma la «pista de efectos»:
// un archivo de audio con los sonidos en su lugar, que en la edición va en una pista aparte, debajo del video.
// La pista arranca con la pantalla marca (blanca, con ▶ EFECTOS), que aparece una décima de segundo al tocar
// «A jugar» u «Otro hincha»: en la edición, el primer cuadro en que se ve es el segundo 0 de la pista.
// Cada pista se guarda sola en el celular mientras se juega: si nadie la bajó en la cancha, está en «Pistas de efectos».
// Si alguien quiere que además suenen en el celular, se prende en la pantalla de la tanda.

import { modoParaSonar } from './limpio.js';

const CLAVE = 'pfc:sonidos';
const CLAVE_PISTAS = 'pfc:efectos:pistas';
export const MAX_PISTAS = 60; // las últimas, una por hincha
const MUESTRAS = 44100; // por segundo: lo que usa CapCut y cualquier editor
const COLA = 1.5; // segundos de silencio después del último sonido
const ARCHIVOS = { si: 'sonidos/correcto.wav', no: 'sonidos/error.wav', otra: 'sonidos/woosh.wav', pop: 'sonidos/cheek-pop.wav', barrida: 'sonidos/barrida.wav' };
let ctx = null;

// ---------- Que suenen también en el celular (de entrada, no) ----------
export function sonidosPrendidos() {
    try {
        return localStorage.getItem(CLAVE) === 'si';
    } catch {
        return false;
    }
}
export function prenderSonidos(si) {
    try {
        localStorage.setItem(CLAVE, si ? 'si' : 'no');
    } catch {
        /* no pasa nada */
    }
}

function contexto() {
    if (!ctx) {
        // En el iPhone (iOS 17 en adelante), que suene aunque el celular esté en silencio (si no está grabando el
        // micrófono: ver modoParaSonar en js/limpio.js).
        modoParaSonar();
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return null;
        ctx = new Audio();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
}

// ---------- Cómo es cada sonido (sirve para el parlante y para armar la pista) ----------
function tono(c, t0, { frec, desde = 0, dura = 0.15, tipo = 'triangle', vol = 0.3, hasta = null }) {
    const t = t0 + desde;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = tipo;
    osc.frequency.setValueAtTime(frec, t);
    if (hasta) osc.frequency.exponentialRampToValueAtTime(hasta, t + dura);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    osc.connect(g).connect(c.destination);
    osc.start(t);
    osc.stop(t + dura + 0.02);
}

function soplido(c, t, { dura = 0.28, vol = 0.18 }) {
    const buffer = c.createBuffer(1, Math.floor(c.sampleRate * dura), c.sampleRate);
    const datos = buffer.getChannelData(0);
    for (let i = 0; i < datos.length; i++) datos[i] = Math.random() * 2 - 1;
    const ruido = c.createBufferSource();
    ruido.buffer = buffer;
    const filtro = c.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.Q.value = 1.2;
    filtro.frequency.setValueAtTime(400, t);
    filtro.frequency.exponentialRampToValueAtTime(3200, t + dura);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + dura * 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    ruido.connect(filtro).connect(g).connect(c.destination);
    ruido.start(t);
}

// tipo: 'si' (acertó) · 'no' (no supo) · 'tiempo' (se terminó el reloj) · 'tic' (últimos segundos) · 'otra' (pasa a la siguiente)
//   · 'pop' (eligió en ¿Se va o se queda?) · 'barrida' (el brillo con que arrancan las formaciones)
const TIPOS = ['si', 'no', 'tiempo', 'tic', 'otra', 'pop', 'barrida'];
function dibujar(c, t, tipo) {
    if (tipo === 'si') {
        tono(c, t, { frec: 784, dura: 0.12, vol: 0.28 });
        tono(c, t, { frec: 1047, desde: 0.08, dura: 0.12, vol: 0.28 });
        tono(c, t, { frec: 1568, desde: 0.16, dura: 0.35, vol: 0.3 });
        tono(c, t, { frec: 3136, desde: 0.16, dura: 0.3, vol: 0.06, tipo: 'sine' });
    } else if (tipo === 'no') {
        tono(c, t, { frec: 311, dura: 0.16, tipo: 'square', vol: 0.12 });
        tono(c, t, { frec: 233, desde: 0.17, dura: 0.32, tipo: 'square', vol: 0.12 });
    } else if (tipo === 'tiempo') {
        tono(c, t, { frec: 150, dura: 0.7, tipo: 'sawtooth', vol: 0.18 });
        tono(c, t, { frec: 153, dura: 0.7, tipo: 'sawtooth', vol: 0.12 });
    } else if (tipo === 'tic') {
        tono(c, t, { frec: 1400, dura: 0.05, tipo: 'square', vol: 0.07 });
    } else if (tipo === 'otra') {
        soplido(c, t, {});
    } else if (tipo === 'pop') {
        tono(c, t, { frec: 900, hasta: 260, dura: 0.07, tipo: 'sine', vol: 0.4 });
    } else if (tipo === 'barrida') {
        soplido(c, t, { dura: 1, vol: 0.18 });
    }
}

// ---------- La pista de efectos ----------
// { id, slug, fecha (hora de arranque), eventos: [{ tipo, t }], resultado }, con t en segundos desde el arranque
let pista = null;
let inicio = 0;

// Arranca una pista nueva. El segundo 0 se ajusta con marcarInicio, al dibujarse la pantalla marca.
export function empezarPista(slug) {
    pista = { id: String(Date.now()), slug, fecha: Date.now(), eventos: [], resultado: '' };
    inicio = performance.now();
}

// t: el momento (de performance.now) del cuadro en que aparece la pantalla marca.
export function marcarInicio(t) {
    if (!pista) return;
    for (const e of pista.eventos) e.t = Math.max(0, Math.round((e.t * 1000 + inicio - t)) / 1000);
    inicio = t;
}

export function listaDePistas() {
    try {
        const v = JSON.parse(localStorage.getItem(CLAVE_PISTAS));
        return Array.isArray(v) ? v : [];
    } catch {
        return [];
    }
}

// Se guarda en cada sonido, así no se pierde aunque se cierre la página o se apague el celular.
function guardarPista() {
    if (!pista?.eventos.length) return;
    const todas = [pista, ...listaDePistas().filter((p) => p.id !== pista.id)].slice(0, MAX_PISTAS);
    try {
        localStorage.setItem(CLAVE_PISTAS, JSON.stringify(todas));
    } catch {
        /* sin lugar para guardar: queda la de ahora, en la memoria */
    }
}

export function pistaActual() {
    return pista;
}

// Vuelve una pista a «Pistas de efectos» (al recuperar su ronda de la papelera), en su lugar por fecha.
export function devolverPista(p) {
    if (!p?.id) return;
    const todas = [p, ...listaDePistas().filter((x) => x.id !== p.id)].sort((a, b) => (b.fecha ?? 0) - (a.fecha ?? 0)).slice(0, MAX_PISTAS);
    try {
        localStorage.setItem(CLAVE_PISTAS, JSON.stringify(todas));
    } catch {
        /* sin lugar para guardar */
    }
}

// Saca varias pistas de «Pistas de efectos», por id.
export function borrarPistas(ids) {
    const van = new Set(ids);
    if (pista && van.has(pista.id)) pista = null;
    try {
        localStorage.setItem(CLAVE_PISTAS, JSON.stringify(listaDePistas().filter((p) => !van.has(p.id))));
    } catch {
        /* no pasa nada */
    }
}

// Saca una pista de «Pistas de efectos» (al borrar su ronda, para que no quede nada de ella): la del id, o la que
// arrancó en esa fecha (el id y la fecha se toman por separado y pueden diferir en un milisegundo).
export function borrarPista({ id, fecha }) {
    const es = (p) => (id && p.id === id) || (fecha && p.fecha === fecha);
    if (pista && es(pista)) pista = null;
    try {
        localStorage.setItem(CLAVE_PISTAS, JSON.stringify(listaDePistas().filter((p) => !es(p))));
    } catch {
        /* no pasa nada */
    }
}

// El momento (de performance.now) del segundo 0 de la pista: el cuadro de la pantalla marca.
export function inicioDePista() {
    return inicio;
}

export function anotarResultado(texto) {
    if (!pista) return;
    pista.resultado = texto;
    guardarPista();
}

// Anota el sonido en la pista y, si están prendidos, lo hace sonar en el celular.
export function sonar(tipo) {
    if (!TIPOS.includes(tipo)) return;
    if (pista) {
        pista.eventos.push({ tipo, t: Math.round(performance.now() - inicio) / 1000 });
        guardarPista();
    }
    if (!sonidosPrendidos()) return;
    const c = contexto();
    if (!c) return;
    const datos = enVivo.get(tipo);
    if (datos instanceof AudioBuffer) {
        const fuente = c.createBufferSource();
        fuente.buffer = datos;
        fuente.connect(c.destination);
        fuente.start();
    } else {
        dibujar(c, c.currentTime, tipo);
        if (ARCHIVOS[tipo] && !enVivo.has(tipo)) cargarEnVivo(c);
    }
}

// El aviso de que un video terminó de armarse (js/aviso-armado.js): no va a ninguna pista ni depende de «Video y celu».
// `prepararAviso` se llama en el toque que arranca el armado (en el iPhone, el sonido solo arranca desde un toque).
export function prepararAviso() {
    contexto();
}
export function sonarAviso(bien) {
    const c = contexto();
    if (!c) return;
    const t = c.currentTime + 0.05;
    if (bien) {
        tono(c, t, { frec: 880, dura: 0.14, tipo: 'sine', vol: 0.25 });
        tono(c, t, { frec: 1175, desde: 0.13, dura: 0.14, tipo: 'sine', vol: 0.25 });
        tono(c, t, { frec: 1760, desde: 0.26, dura: 0.45, tipo: 'sine', vol: 0.25 });
    } else {
        tono(c, t, { frec: 330, dura: 0.2, tipo: 'sine', vol: 0.25 });
        tono(c, t, { frec: 220, desde: 0.2, dura: 0.45, tipo: 'sine', vol: 0.25 });
    }
}

// Los archivos, listos para sonar en el celular (solo si se prendió «Video y celu»).
const enVivo = new Map();
function cargarEnVivo(c) {
    for (const tipo of Object.keys(ARCHIVOS)) {
        if (enVivo.has(tipo)) continue;
        enVivo.set(tipo, 'cargando');
        bajarSonido(tipo)
            .then((datos) => c.decodeAudioData(datos))
            .then((buffer) => enVivo.set(tipo, buffer))
            .catch(() => enVivo.delete(tipo));
    }
}

async function bajarSonido(tipo) {
    const r = await fetch(ARCHIVOS[tipo]);
    if (!r.ok) throw new Error(`No está ${ARCHIVOS[tipo]}`);
    return r.arrayBuffer();
}

// «Volver» deshace la respuesta: su sonido sale de la pista.
export function deshacerSonido() {
    const ev = pista?.eventos;
    if (ev?.length && ['si', 'no', 'tiempo', 'pop'].includes(ev[ev.length - 1].tipo)) {
        ev.pop();
        guardarPista();
    }
}

export function duracionDePista(p) {
    return p.eventos.length ? Math.max(...p.eventos.map((e) => e.t)) + COLA : COLA;
}

export function nombreDePista(p) {
    const d = new Date(p.fecha);
    const dos = (x) => String(x).padStart(2, '0');
    return `efectos-${p.slug}-${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}-${dos(d.getHours())}${dos(d.getMinutes())}${dos(d.getSeconds())}.wav`;
}

// Cada sonido se arma una sola vez, aparte, y después se copia en cada momento en que pasó.
// Los de archivo se pasan a 44,1 kHz y a mono; si alguno no carga, va el del sintetizador.
// muestrasDeSonido lo da listo para hacerlo sonar en otra pantalla ({ muestras, frecuencia }).
export async function muestrasDeSonido(tipo) {
    return { muestras: await grabarSonido(tipo), frecuencia: MUESTRAS };
}
async function grabarSonido(tipo) {
    const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (ARCHIVOS[tipo]) {
        try {
            const buffer = await new Offline(1, 1, MUESTRAS).decodeAudioData(await bajarSonido(tipo));
            const mono = new Float32Array(buffer.length);
            for (let k = 0; k < buffer.numberOfChannels; k++) {
                const canal = buffer.getChannelData(k);
                for (let i = 0; i < mono.length; i++) mono[i] += canal[i] / buffer.numberOfChannels;
            }
            return mono;
        } catch {
            /* sigue con el del sintetizador */
        }
    }
    const c = new Offline(1, MUESTRAS, MUESTRAS); // un segundo alcanza para cualquiera
    dibujar(c, 0, tipo);
    const buffer = await c.startRendering();
    return buffer.getChannelData(0);
}

// Mezcla los sonidos en su lugar y devuelve los datos de un WAV (mono, 16 bits, 44,1 kHz).
export function mezclarWav(eventos, sonidos, duracion = null) {
    const n = Math.ceil(Math.max(duracion ?? 0, duracionDePista({ eventos })) * MUESTRAS);
    const mezcla = new Float32Array(n);
    for (const e of eventos) {
        const s = sonidos[e.tipo];
        const desde = Math.round(e.t * MUESTRAS), vol = e.vol ?? 1; // vol: más bajo, si el juego lo pide
        for (let i = 0; i < s.length && desde + i < n; i++) mezcla[desde + i] += s[i] * vol;
    }
    const wav = new DataView(new ArrayBuffer(44 + n * 2));
    const texto = (pos, t) => [...t].forEach((ch, i) => wav.setUint8(pos + i, ch.charCodeAt(0)));
    texto(0, 'RIFF');
    wav.setUint32(4, 36 + n * 2, true);
    texto(8, 'WAVE');
    texto(12, 'fmt ');
    wav.setUint32(16, 16, true);
    wav.setUint16(20, 1, true); // PCM
    wav.setUint16(22, 1, true); // mono
    wav.setUint32(24, MUESTRAS, true);
    wav.setUint32(28, MUESTRAS * 2, true);
    wav.setUint16(32, 2, true);
    wav.setUint16(34, 16, true);
    texto(36, 'data');
    wav.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) {
        const v = Math.max(-1, Math.min(1, mezcla[i]));
        wav.setInt16(44 + i * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true);
    }
    return wav.buffer;
}

// El archivo de una pista, listo para bajar o compartir. null si el navegador no puede armarlo.
// Con `eventos`, `duracion` y `nombre` se arma otra versión de la misma pista (la del video limpio).
export async function archivoDePista(p, { eventos = p.eventos, duracion = null, nombre = nombreDePista(p) } = {}) {
    if (!(window.OfflineAudioContext || window.webkitOfflineAudioContext)) return null;
    const sonidos = {};
    for (const tipo of new Set(eventos.map((e) => e.tipo))) sonidos[tipo] = await grabarSonido(tipo);
    return new File([mezclarWav(eventos, sonidos, duracion)], nombre, { type: 'audio/wav' });
}

// Los datos crudos de la pista (mono, 44,1 kHz), para meterla de audio en un video si no hay micrófono.
export async function muestrasDePista(eventos, duracion) {
    if (!(window.OfflineAudioContext || window.webkitOfflineAudioContext)) return null;
    const sonidos = {};
    for (const tipo of new Set(eventos.map((e) => e.tipo))) sonidos[tipo] = await grabarSonido(tipo);
    const n = Math.ceil(duracion * MUESTRAS);
    const mezcla = new Float32Array(n);
    for (const e of eventos) {
        const so = sonidos[e.tipo];
        const desde = Math.round(e.t * MUESTRAS);
        const vol = e.vol ?? 1;
        for (let i = 0; i < so.length && desde + i < n; i++) mezcla[desde + i] += so[i] * vol;
    }
    return { muestras: mezcla, frecuencia: MUESTRAS };
}

// Compartir: en el iPhone y en la Mac abre el menú de compartir (AirDrop, Guardar en Archivos, WhatsApp…).
export function puedeCompartir(archivo) {
    try {
        return !!navigator.canShare?.({ files: [archivo] });
    } catch {
        return false;
    }
}
// En el celular, si se puede enviar, no se ofrece BAJAR: dejaba una copia en Archivos › Descargas que ocupaba lugar
// aunque después se guardara en otro lado; ENVIAR abre el menú de compartir, que también tiene «Guardar en Archivos»
// (PF, 18/12/2026). En la compu, los dos.
export const soloEnviar = (archivo) => !matchMedia('(pointer: fine)').matches && puedeCompartir(archivo);
// Devuelve una promesa: true si se envió, false si cerró el menú sin elegir (no pasa nada).
export function compartirArchivo(archivo) {
    return navigator.share({ files: [archivo] }).then(() => true, () => false);
}

// Bajar: en la compu va a Descargas; en el iPhone, a Archivos › Descargas.
export function bajarArchivo(archivo) {
    const url = URL.createObjectURL(archivo);
    const a = document.createElement('a');
    a.href = url;
    a.download = archivo.name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
}
