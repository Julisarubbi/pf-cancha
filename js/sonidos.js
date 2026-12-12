// Los efectos de sonido de los juegos, hechos con el sintetizador del navegador (sin archivos).
//
// En la cancha no suenan: el iPhone no deja que un sonido quede en la grabación de pantalla sin salir por el
// parlante. Por eso la página anota en qué momento pasó cada cosa y, al final, arma la «pista de efectos»:
// un archivo de audio con los sonidos en su lugar, que en la edición va en una pista aparte, debajo del video.
// La pista arranca en el momento en que aparece el juego (al tocar «A jugar» o «Otro hincha»).
// Si alguien quiere que además suenen en el celular, se prende en la pantalla de la tanda.

const CLAVE = 'pfc:sonidos';
const MUESTRAS = 44100; // por segundo: lo que usa CapCut y cualquier editor
const COLA = 1.5; // segundos de silencio después del último sonido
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
        // En el iPhone (iOS 17 en adelante), que suene aunque el celular esté en silencio.
        try {
            if (navigator.audioSession) navigator.audioSession.type = 'playback';
        } catch {
            /* no pasa nada */
        }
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
const TIPOS = ['si', 'no', 'tiempo', 'tic', 'otra'];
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
    }
}

// ---------- La pista de efectos ----------
let pista = null; // { inicio, eventos: [{ tipo, t }] }, con t en segundos desde el inicio

// Arranca una pista nueva: va en el mismo momento en que aparece el juego en la pantalla.
export function empezarPista() {
    pista = { inicio: performance.now(), eventos: [] };
}

// Anota el sonido en la pista y, si están prendidos, lo hace sonar en el celular.
export function sonar(tipo) {
    if (!TIPOS.includes(tipo)) return;
    if (pista) pista.eventos.push({ tipo, t: (performance.now() - pista.inicio) / 1000 });
    if (!sonidosPrendidos()) return;
    const c = contexto();
    if (c) dibujar(c, c.currentTime, tipo);
}

// «Volver» deshace la respuesta: su sonido sale de la pista.
export function deshacerSonido() {
    const ev = pista?.eventos;
    if (ev?.length && ['si', 'no', 'tiempo'].includes(ev[ev.length - 1].tipo)) ev.pop();
}

export function eventosDePista() {
    return pista ? pista.eventos.map((e) => ({ ...e })) : [];
}

// Cada sonido se arma una sola vez, aparte, y después se copia en cada momento en que pasó.
async function grabarSonido(tipo) {
    const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const c = new Offline(1, MUESTRAS, MUESTRAS); // un segundo alcanza para cualquiera
    dibujar(c, 0, tipo);
    const buffer = await c.startRendering();
    return buffer.getChannelData(0);
}

// Mezcla los sonidos en su lugar y devuelve los datos de un WAV (mono, 16 bits, 44,1 kHz).
export function mezclarWav(eventos, sonidos) {
    const fin = eventos.length ? Math.max(...eventos.map((e) => e.t)) + COLA : COLA;
    const n = Math.ceil(fin * MUESTRAS);
    const mezcla = new Float32Array(n);
    for (const e of eventos) {
        const s = sonidos[e.tipo];
        const desde = Math.round(e.t * MUESTRAS);
        for (let i = 0; i < s.length && desde + i < n; i++) mezcla[desde + i] += s[i];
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

// El archivo de la pista, listo para compartir o descargar. null si el navegador no puede armarlo.
export async function archivoDePista(nombre) {
    if (!(window.OfflineAudioContext || window.webkitOfflineAudioContext)) return null;
    const eventos = eventosDePista();
    const sonidos = {};
    for (const tipo of new Set(eventos.map((e) => e.tipo))) sonidos[tipo] = await grabarSonido(tipo);
    const datos = mezclarWav(eventos, sonidos);
    return new File([datos], nombre, { type: 'audio/wav' });
}
