// El video limpio: en vez de grabar la pantalla, la app arma ella misma un video 16:9 del tablero, con cada acierto
// en el momento en que el hincha dijo el nombre (no cuando se tocó, que es casi un segundo después).
//
// Mientras se juega, el celular graba el micrófono, y la ronda queda guardada (js/rondas.js). Después, en «Rondas
// guardadas», se marca cuándo dijo cada respuesta: escuchando o corriendo cada escudo de a 0,1 s. Las marcas arrancan
// un tiempo fijo antes de cada toque. (Buscarlo solo por la voz no anda: el periodista repite el nombre antes del
// toque y no hay forma confiable de saber quién habla.)
//
// El video trae de audio el micrófono del celular, para que CapCut lo sincronice con la cámara (Sincronizar). La
// pista de efectos corregida va aparte, del mismo largo y desde el mismo segundo 0.

import { marcarFija } from './grafica-quieta.js';

// ---------- Ajustes ----------
const CLAVE_MIC = 'pfc:limpio:microfono';

const leer = (clave, def) => {
    try {
        return JSON.parse(localStorage.getItem(clave)) ?? def;
    } catch {
        return def;
    }
};
const guardar = (clave, v) => {
    try {
        localStorage.setItem(clave, JSON.stringify(v));
    } catch {
        /* no pasa nada */
    }
};
export const conMicrofono = () => leer(CLAVE_MIC, true);
export const elegirMicrofono = (si) => guardar(CLAVE_MIC, !!si);
// Las marcas arrancan este tanto antes de cada toque: lo que se tarda en tocar después de oír el nombre (en la cancha
// del 12/12 fue, en promedio, casi 0,9 s).
export const ADELANTO = 0.8;

// ---------- El micrófono ----------
// Anda solo mientras se está en la pantalla del juego: se prende al tocar «A jugar» o ARRANCAR y se apaga al salir
// (apagarMicrofono). Graba siempre los últimos 8 segundos; durante una ronda, todo (hasta 6 minutos). Cada trozo
// sabe en qué momento (de performance.now) empezó, para ubicar los toques sobre el audio.
const PREVIO_MS = 8000;
const MAXIMO_MS = 6 * 60 * 1000;
let mic = null;
let vez = 0; // cambia al apagar: si se apagó mientras se esperaba el permiso, el que llega se suelta
let rondaPedida = false; // se pidió guardar la ronda entera (puede llegar antes que el micrófono)
// Un solo motor de audio para el micrófono mientras se está en un juego (todos los hinchas): el iPhone deja tener
// pocos y, si se crean y se cierran muchos (uno por hincha), el siguiente puede no arrancar sin avisar. Al salir del
// juego se cierra, y al volver a entrar se crea uno nuevo desde el toque: en el iPhone, el motor suspendido y vuelto a
// prender con otra captura quedaba mudo (MIC en rojo al salir de Grande, Mediano, Chico en la cancha y volver).
let motor = null;
const SILENCIO_MS = 2000; // un micrófono de verdad nunca da ceros exactos: tanto rato en cero es que se cortó

// Anda de verdad: el motor corre, la pista del micrófono está viva y en los últimos 2 segundos llegó sonido.
function andaDeVerdad(m = mic) {
    if (!m || m.ac.state !== 'running') return false;
    const pista = m.stream.getAudioTracks()[0];
    if (!pista || pista.readyState !== 'live') return false;
    return performance.now() - m.ultimoSonido < SILENCIO_MS;
}

// Para el indicador del juego: 'anda', 'esperando' (pidiendo permiso o recién prendido), 'no' o 'apagado' (elegido
// «Sin micrófono»).
export function estadoMicrofono() {
    if (!conMicrofono()) return 'apagado';
    if (andaDeVerdad()) return 'anda';
    if ((!mic && pidiendo?.vez === vez) || (mic && performance.now() - mic.desde < SILENCIO_MS)) return 'esperando';
    return 'no';
}

// ---------- El modo del audio en el iPhone ----------
// Para que los efectos y la ronda suenen aunque el celular esté en silencio, sonidos.js y la pantalla de marcar ponen
// el modo «playback» (iOS 17 en adelante). Pero con ese modo el iPhone no deja grabar: el micrófono da silencio sin
// avisar. Pasaba al volver a jugar después de marcar o armar un video. Así que al pedir el micrófono el modo pasa a
// «auto» (el iPhone graba y reproduce), mientras graba nadie lo cambia, y al apagarlo vuelve a «playback» si alguien
// lo había pedido.
let quierenSonar = false;
function ponerModo(tipo) {
    try {
        if (navigator.audioSession && navigator.audioSession.type !== tipo) navigator.audioSession.type = tipo;
    } catch {
        /* no pasa nada */
    }
}
export function modoParaSonar() {
    quierenSonar = true;
    if (!mic && !(pidiendo && pidiendo.vez === vez)) ponerModo('playback');
}

// Pide el micrófono. Llamarlo desde un toque (el iPhone solo deja arrancar el audio así). Devuelve true si anda.
// Si ya hay un pedido esperando el permiso, devuelve ese: en el iPhone, un segundo getUserMedia corta el micrófono
// del primero (pasaba en la carrera y en ¿Se va o se queda?, que lo piden al tocar «A jugar» y otra vez al entrar).
// Si hay uno prendido pero el iPhone le cortó la captura (la pista terminó o da puro silencio), se pide de nuevo,
// conservando lo grabado.
let pidiendo = null; // { vez, promesa }
export function prenderMicrofono() {
    ponerModo('auto');
    if (mic && !andaDeVerdad() && performance.now() - mic.desde > SILENCIO_MS) {
        const pista = mic.stream.getAudioTracks()[0];
        if (!pista || pista.readyState !== 'live' || mic.ac.state === 'running') soltar(true);
    }
    if (!mic && pidiendo?.vez === vez) return pidiendo.promesa;
    const promesa = pedirMicrofono();
    if (!mic) {
        const este = { vez, promesa };
        pidiendo = este;
        promesa.then(() => {
            if (pidiendo === este) pidiendo = null;
        });
    }
    return promesa;
}

let guardados = null; // lo grabado por un micrófono que se cortó, para el que lo reemplaza

async function pedirMicrofono() {
    try {
        if (mic) {
            if (mic.ac.state !== 'running') await mic.ac.resume();
            return mic.ac.state === 'running';
        }
        if (!navigator.mediaDevices?.getUserMedia) return false;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!motor || motor.state === 'closed') motor = new AC();
        const ac = motor;
        // Dentro del toque, antes de esperar el permiso. Con su catch ya puesto: si se sale del juego mientras tanto, el
        // motor se cierra y esta promesa falla, aunque el permiso no llegue nunca.
        const resumen = ac.resume().catch(() => {});
        const mia = vez;
        const stream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
        });
        await resumen;
        if (ac.state !== 'running') await ac.resume().catch(() => {});
        if (mia !== vez || mic) {
            // Se salió del juego mientras tanto (o ya había otro andando): se suelta.
            for (const pista of stream.getTracks()) pista.stop();
            if (!mic) ac.suspend?.().catch(() => {});
            return andaDeVerdad();
        }
        const fuente = ac.createMediaStreamSource(stream);
        const nodo = ac.createScriptProcessor(4096, 1, 1);
        const mudo = ac.createGain();
        mudo.gain.value = 0;
        fuente.connect(nodo);
        nodo.connect(mudo);
        mudo.connect(ac.destination);
        const ahora0 = performance.now();
        const previos = guardados?.frecuencia === ac.sampleRate ? guardados.trozos : [];
        guardados = null;
        const este = { ac, stream, nodo, fuente, mudo, trozos: previos, frecuencia: ac.sampleRate, muestras: 0, base: null, desfase: Infinity, ronda: rondaPedida, desde: ahora0, ultimoSonido: -Infinity };
        mic = este;
        nodo.onaudioprocess = (e) => {
            if (mic !== este) return;
            const datos = new Float32Array(e.inputBuffer.getChannelData(0));
            const ahora = performance.now();
            // El reloj del audio no salta como el de los avisos: cada trozo se ubica contando muestras desde el primero.
            if (este.base === null) este.base = ac.currentTime - datos.length / este.frecuencia;
            este.desfase = Math.min(este.desfase, ahora - ac.currentTime * 1000);
            const t0 = (este.base + este.muestras / este.frecuencia) * 1000 + este.desfase;
            este.muestras += datos.length;
            este.trozos.push({ t0, datos });
            for (let i = 0; i < datos.length; i += 64) {
                if (datos[i] !== 0) {
                    este.ultimoSonido = ahora;
                    break;
                }
            }
            const limite = este.ronda ? MAXIMO_MS : PREVIO_MS;
            while (este.trozos.length > 1 && ahora - este.trozos[0].t0 > limite) este.trozos.shift();
        };
        return ac.state === 'running';
    } catch {
        return false;
    }
}

// Suelta el micrófono que hay. `conservar`: guarda lo grabado para el que lo reemplace (si se cortó en plena ronda).
function soltar(conservar) {
    const viejo = mic;
    if (!viejo) return;
    mic = null;
    guardados = conservar ? { frecuencia: viejo.frecuencia, trozos: viejo.trozos } : null;
    viejo.nodo.onaudioprocess = null;
    try {
        viejo.fuente.disconnect();
        viejo.nodo.disconnect();
        viejo.mudo.disconnect();
    } catch {
        /* ya estaba desconectado */
    }
    for (const pista of viejo.stream.getTracks()) pista.stop();
}

// Lo apaga del todo: suelta el micrófono (se va el aviso naranja del iPhone), olvida lo grabado y cierra el motor.
export function apagarMicrofono() {
    vez += 1;
    guardados = null;
    if (mic) soltar(false);
    if (motor) {
        const viejo = motor;
        motor = null;
        viejo.close?.().catch(() => {});
    }
    if (quierenSonar) ponerModo('playback');
}

// ---------- El indicador del juego ----------
// Un botoncito con el micrófono: verde mientras graba, amarillo mientras espera el permiso, rojo si debería grabar
// y no graba (tocándolo se vuelve a pedir, desde el toque como quiere el iPhone). Con «Sin micrófono» no se ve.
// Se pone con htmlIndicador() en la pantalla del juego; se actualiza solo.
const MIC_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/><path class="tachado" d="M4 4l16 16"/></svg>';
const TEXTOS = {
    anda: 'El micrófono está grabando',
    esperando: 'Prendiendo el micrófono',
    no: 'El micrófono no está grabando: tocá para prenderlo',
    apagado: 'Sin micrófono'
};
export const htmlIndicador = (clase = '') => `<button class="mic-estado ${clase}" data-mic-estado="${estadoMicrofono()}" aria-label="${TEXTOS[estadoMicrofono()]}">${MIC_SVG}<span>MIC</span></button>`;
function actualizarIndicadores() {
    const botones = document.querySelectorAll('.mic-estado');
    if (!botones.length) return;
    const estado = estadoMicrofono();
    for (const b of botones) {
        if (b.dataset.micEstado === estado) continue;
        b.dataset.micEstado = estado;
        b.setAttribute('aria-label', TEXTOS[estado]);
    }
}
setInterval(actualizarIndicadores, 500);
document.addEventListener('click', (e) => {
    const b = e.target.closest?.('.mic-estado');
    if (!b) return;
    if (estadoMicrofono() === 'no') {
        prenderMicrofono();
        actualizarIndicadores();
    }
});

// Durante la ronda se guarda todo, desde los 8 segundos de antes.
export function empezarRondaMicrofono() {
    rondaPedida = true;
    if (mic) mic.ronda = true;
}

// Terminada la ronda (y copiado su audio), vuelve a guardar solo los últimos 8 segundos.
export function terminarRondaMicrofono() {
    rondaPedida = false;
    if (mic) mic.ronda = false;
}

// El audio entre dos momentos (de performance.now). null si no hay micrófono o no cubre ese tramo.
export function audioEntre(desde, hasta) {
    if (!mic) return null;
    const sr = mic.frecuencia;
    const n = Math.max(0, Math.round(((hasta - desde) / 1000) * sr));
    const salida = new Float32Array(n);
    let cubierto = 0;
    for (const { t0, datos } of mic.trozos) {
        const ini = Math.round(((t0 - desde) / 1000) * sr);
        for (let i = 0; i < datos.length; i++) {
            const k = ini + i;
            if (k >= 0 && k < n) {
                salida[k] = datos[i];
                cubierto++;
            }
        }
    }
    return cubierto > n * 0.5 ? { muestras: salida, frecuencia: sr } : null;
}

// ---------- Dónde arrancan las marcas ----------
// toques: momentos de los toques, en segundos de la pista (ordenados). Cada marca va `adelanto` segundos antes de su
// toque, sin pisar la anterior ni quedar antes del 0.
export function primerasMarcas(toques, adelanto = ADELANTO) {
    let anterior = -Infinity;
    return toques.map((toque) => {
        const momento = Math.round(Math.max(toque - adelanto, anterior + 0.15, 0) * 1000) / 1000;
        anterior = momento;
        return momento;
    });
}

// ---------- Grabar el video ----------
// Dibuja `dibujar(ctx, t)` cuadro a cuadro sobre el lienzo (del tamaño de cada juego) durante `duracion` segundos,
// con `audio` ({ muestras, frecuencia }) de sonido, y devuelve el archivo. Se graba en tiempo real: tarda lo que dura.
// A 60 cuadros por segundo, como editan y exportan en Punto Fútbol (cada cuadro se dibuja con cada refresco de la
// pantalla, que es de 60 por segundo).
// `lienzo` es el <canvas> (que conviene que esté en la pantalla: así lo ve quien espera y el iPhone no lo frena).
const CUADROS = 60;
export function puedeGrabarVideo() {
    return (typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream && !!tipoDeVideo())
        || typeof VideoEncoder !== 'undefined';
}

// ---------- Armar el video cuadro por cuadro ----------
// En vez de grabar la animación mientras pasa (como una cámara filmando la tele), se dibuja el cuadro 1, se comprime,
// se dibuja el 2, y así hasta el final; después se juntan en un MP4 con js/vendor/mp4-muxer.js. Salen siempre 60
// cuadros parejos por segundo, aunque el equipo sea lento (solo tarda más). Comprime el mismo chip que la cámara.
// Hace falta que el navegador sepa comprimir H.264 y audio AAC (WebCodecs); si no, devuelve null y se graba en
// tiempo real como antes.
const VIDEOS = ['avc1.64002a', 'avc1.4d002a', 'avc1.42002a']; // H.264 High, Main y Baseline, nivel 4.2 (1080p a 60)
const VIDEOS_4K = ['avc1.640034', 'avc1.4d0034', 'avc1.420034']; // nivel 5.2 (4K a 60)
const AUDIO = { codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 1, bitrate: 128_000 };

async function codecDeVideo(ancho, alto) {
    if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null;
    const grande = ancho * alto > 1920 * 1088;
    for (const codec of grande ? VIDEOS_4K : VIDEOS) {
        const config = { codec, width: ancho, height: alto, bitrate: grande ? 24_000_000 : 12_000_000, framerate: CUADROS, avc: { format: 'avc' } };
        try {
            if ((await VideoEncoder.isConfigSupported(config)).supported) return config;
        } catch {
            /* probamos el siguiente */
        }
    }
    return null;
}

async function sePuedeAudio() {
    try {
        return typeof AudioEncoder !== 'undefined' && (await AudioEncoder.isConfigSupported(AUDIO)).supported;
    } catch {
        return false;
    }
}

// El audio a 48 000 muestras por segundo, que es lo que aceptan todos los compresores AAC.
async function a48k({ muestras, frecuencia }, duracion) {
    const n = Math.max(1, Math.round(duracion * AUDIO.sampleRate));
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const off = new OAC(1, n, AUDIO.sampleRate);
    const b = off.createBuffer(1, Math.max(1, muestras.length), frecuencia);
    b.copyToChannel(muestras, 0);
    const f = off.createBufferSource();
    f.buffer = b;
    f.connect(off.destination);
    f.start();
    return (await off.startRendering()).getChannelData(0);
}

const respirar = () => new Promise((ok) => setTimeout(ok, 0));

// La configuración del AAC (AudioSpecificConfig, 2 bytes) que va en el MP4. Chrome en la Mac la entrega envuelta en un
// ES_Descriptor entero (el «magic cookie» de la Mac: 03 … 04 … 05 [la config] 06 …); si se copia así, los reproductores
// leen «0 canales» y el video queda mudo (PF, 18/12/2026). Se saca la de adentro (la etiqueta 05); si no se encuentra,
// la de AAC-LC a 48 000 y mono, que es lo que se le pide al compresor.
const ASC_48K_MONO = new Uint8Array([0x11, 0x88]);
export function configAAC(descripcion) {
    const b = descripcion ? new Uint8Array(ArrayBuffer.isView(descripcion) ? descripcion.buffer.slice(descripcion.byteOffset, descripcion.byteOffset + descripcion.byteLength) : descripcion) : null;
    if (!b || b.length < 2) return ASC_48K_MONO;
    if (b[0] !== 0x03) return (b[0] >> 3) === 2 ? b : ASC_48K_MONO; // ya es la config (tipo 2: AAC-LC)
    // Recorre los descriptores: etiqueta, largo (de a 7 bits, con el de arriba prendido si sigue) y contenido.
    const leer = (i, fin) => {
        while (i < fin) {
            const etiqueta = b[i++];
            let largo = 0, n = 0;
            while (i < fin && n < 4) {
                const x = b[i++];
                largo = (largo << 7) | (x & 0x7f);
                n++;
                if (!(x & 0x80)) break;
            }
            const desde = i, hasta = Math.min(fin, i + largo);
            if (etiqueta === 0x05) return b.slice(desde, hasta);
            if (etiqueta === 0x03) {
                const banderas = b[desde + 2] ?? 0;
                let j = desde + 3;
                if (banderas & 0x80) j += 2;
                if (banderas & 0x40) j += 1 + (b[j] ?? 0);
                if (banderas & 0x20) j += 2;
                const r = leer(j, hasta);
                if (r) return r;
            } else if (etiqueta === 0x04) {
                const r = leer(desde + 13, hasta);
                if (r) return r;
            }
            i = hasta;
        }
        return null;
    };
    const asc = leer(0, b.length);
    return asc && asc.length >= 2 && (asc[0] >> 3) === 2 ? asc : ASC_48K_MONO;
}
const metaAAC = (meta) => (meta?.decoderConfig ? { ...meta, decoderConfig: { ...meta.decoderConfig, description: configAAC(meta.decoderConfig.description) } } : meta);

// Un MP4 dice dos veces cómo están guardados los colores: adentro del video (en su SPS) y en la caja `colr`, que se arma con lo
// que cuenta el navegador. El iPhone cuenta el rango del lienzo (completo) y no el que usó al comprimir (el de siempre, de 16 a
// 235): los programas que le creen a la caja muestran el negro gris y todo lavado (PF, 23/12/2026, el primer terminado del
// iPhone). Se anota lo que dice el video, que es lo que vale.
export function conSuRango(meta) {
    const cfg = meta?.decoderConfig;
    if (!cfg?.colorSpace?.fullRange || !cfg.description) return meta;
    const { primaries, transfer, matrix } = cfg.colorSpace;
    return rangoCompleto(cfg.description) ? meta : { ...meta, decoderConfig: { codec: cfg.codec, codedWidth: cfg.codedWidth, codedHeight: cfg.codedHeight, displayAspectWidth: cfg.displayAspectWidth, displayAspectHeight: cfg.displayAspectHeight, description: cfg.description, colorSpace: { primaries, transfer, matrix, fullRange: false } } };
}
// Con qué curva de luz se muestra. Lo que grabó la cámara dice «bt709» y el navegador, como sale de un lienzo, anota «sRGB»: los
// colores guardados son los mismos, pero en la Mac y en el iPhone el terminado se ve más oscuro que el original (y que el mismo
// video hecho en CapCut; PF, 23/12/2026: «quedaba más oscuro todavía»). Deja anotada la de la cámara, en los dos lugares.
export function conCurvaDeCamara(meta) {
    const cfg = meta?.decoderConfig;
    if (!cfg?.colorSpace || !cfg.description || cfg.colorSpace.transfer === 'bt709') return meta;
    const { primaries, matrix, fullRange } = cfg.colorSpace, caja = new Uint8Array(cfg.description.buffer ?? cfg.description, cfg.description.byteOffset ?? 0, cfg.description.byteLength).slice();
    let sps = null;
    try {
        sps = leerSPS(caja);
    } catch {
        return meta; // no se entiende: queda como lo dijo el navegador
    }
    // El dato son 8 bits y pasa a valer 1. Va entre otros dos que valen 1, así que no arma ninguna de las marcas del H.264.
    if (sps.curva !== null) for (let k = 0; k < 8; k++) {
        const p = sps.curva + k, i = sps.lugar[p >> 3], m = 1 << (7 - (p & 7));
        caja[i] = k === 7 ? caja[i] | m : caja[i] & ~m;
    }
    return { ...meta, decoderConfig: { codec: cfg.codec, codedWidth: cfg.codedWidth, codedHeight: cfg.codedHeight, displayAspectWidth: cfg.displayAspectWidth, displayAspectHeight: cfg.displayAspectHeight, description: caja, colorSpace: { primaries, transfer: 'bt709', matrix, fullRange } } };
}
function rangoCompleto(description) {
    try {
        return leerSPS(new Uint8Array(description.buffer ?? description, description.byteOffset ?? 0, description.byteLength)).completo;
    } catch {
        return true;
    }
}
// Lee el SPS de adentro de la caja avcC (H.264) hasta los colores: { completo (el rango; si no está, es el de siempre), curva (en qué
// bit está la curva de luz, o null), lugar (en qué byte de la caja está cada byte leído) }.
function leerSPS(caja) {
    const largo = (caja[6] << 8) | caja[7], d = [], lugar = [];
    for (let i = 8, ceros = 0; i < 8 + largo; i++) {
        if (ceros >= 2 && caja[i] === 3) ceros = 0; // ese 3 separa, no es un dato
        else {
            d.push(caja[i]);
            lugar.push(i);
            ceros = caja[i] ? 0 : ceros + 1;
        }
    }
    let p = 8;
    const bit = () => (d[p >> 3] >> (7 - (p++ & 7))) & 1, bits = (n) => Array.from({ length: n }, bit).reduce((s, b) => s * 2 + b, 0);
    const ue = () => {
        let k = 0;
        while (!bit()) if (++k > 32) throw new Error('no es un SPS');
        return 2 ** k - 1 + bits(k);
    };
    const perfil = bits(8);
    bits(16);
    ue();
    if ([100, 110, 122, 244, 44].includes(perfil)) {
        if (ue() === 3) bit();
        ue();
        ue();
        bit();
        if (bit()) return { completo: true, curva: null, lugar }; // con matrices propias: ningún equipo las usa; se deja como lo dijo el navegador
    }
    ue();
    const orden = ue();
    if (orden === 0) ue();
    else if (orden === 1) {
        bit();
        ue();
        ue();
        for (let n = ue(); n > 0; n--) ue();
    }
    ue();
    bit();
    ue();
    ue();
    if (!bit()) bit();
    bit();
    if (bit()) for (let k = 0; k < 4; k++) ue();
    if (!bit()) return { completo: false, curva: null, lugar }; // no trae la parte de los colores
    if (bit() && bits(8) === 255) bits(32);
    if (bit()) bit();
    if (!bit()) return { completo: false, curva: null, lugar };
    bits(3);
    const completo = bit() === 1;
    if (!bit()) return { completo, curva: null, lugar };
    bits(8);
    return { completo, curva: p, lugar };
}

async function armarCuadroPorCuadro({ lienzo, dibujar, duracion, audio, nombre, alAvanzar }) {
    // H.264 pide medidas pares: si el lienzo tiene una impar (¿Se va o se queda? es de 1080 × 875), se pasa a una
    // copia un píxel más grande (se estira un 0,1 %, no se nota).
    const ancho = lienzo.width + (lienzo.width % 2);
    const alto = lienzo.height + (lienzo.height % 2);
    const config = await codecDeVideo(ancho, alto);
    if (!config) return null;
    if (audio && !(await sePuedeAudio())) return null;
    const { Muxer, ArrayBufferTarget } = await import('./vendor/mp4-muxer.js');
    const destino = new ArrayBufferTarget();
    const muxer = new Muxer({
        target: destino,
        fastStart: false, // el índice al final: no hace falta copiar todo el video otra vez en la memoria
        firstTimestampBehavior: 'offset',
        video: { codec: 'avc', width: ancho, height: alto, frameRate: CUADROS },
        ...(audio ? { audio: { codec: 'aac', sampleRate: AUDIO.sampleRate, numberOfChannels: 1 } } : {})
    });
    let error = null;
    const video = new VideoEncoder({ output: (c, meta) => muxer.addVideoChunk(c, conSuRango(meta)), error: (e) => (error = e) });
    video.configure(config);
    const ctx = lienzo.getContext('2d');
    const copia = ancho === lienzo.width && alto === lienzo.height ? null : Object.assign(document.createElement('canvas'), { width: ancho, height: alto });
    const despierto = await mantenerDespierto();
    try {
        // El audio primero (es rápido).
        if (audio) {
            const pcm = await a48k(audio, duracion);
            const enc = new AudioEncoder({ output: (c, meta) => muxer.addAudioChunk(c, metaAAC(meta)), error: (e) => (error = e) });
            enc.configure(AUDIO);
            const TROZO = 4800; // una décima de segundo
            for (let i = 0; i < pcm.length; i += TROZO) {
                const datos = pcm.slice(i, i + TROZO);
                const trozo = new AudioData({ format: 'f32-planar', sampleRate: AUDIO.sampleRate, numberOfFrames: datos.length, numberOfChannels: 1, timestamp: Math.round((i / AUDIO.sampleRate) * 1e6), data: datos });
                enc.encode(trozo);
                trozo.close();
            }
            await enc.flush();
            enc.close();
        }
        // Los cuadros, uno por uno.
        const total = Math.max(1, Math.round(duracion * CUADROS));
        const dura = 1e6 / CUADROS;
        for (let i = 0; i < total; i++) {
            if (error) throw error;
            dibujar(ctx, i / CUADROS);
            let fuente = lienzo;
            if (copia) {
                copia.getContext('2d').drawImage(lienzo, 0, 0, ancho, alto);
                fuente = copia;
            }
            const cuadro = new VideoFrame(fuente, { timestamp: Math.round(i * dura), duration: Math.round(dura) });
            video.encode(cuadro, { keyFrame: i % (CUADROS * 2) === 0 });
            cuadro.close();
            while (video.encodeQueueSize > 6) await new Promise((ok) => setTimeout(ok, 2));
            if (i % 3 === 0) {
                alAvanzar(i / total);
                await respirar(); // que se vea la barrita y la pantalla no se congele
            }
        }
        await video.flush();
        if (error) throw error;
        muxer.finalize();
        alAvanzar(1);
        return new File([destino.buffer], `${nombre}.mp4`, { type: 'video/mp4' });
    } finally {
        try {
            video.close();
        } catch {
            /* ya estaba cerrado */
        }
        despierto?.release?.().catch(() => {});
    }
}

function tipoDeVideo() {
    const tipos = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/mp4',
        'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    return tipos.find((t) => {
        try {
            return MediaRecorder.isTypeSupported(t);
        } catch {
            return false;
        }
    }) ?? null;
}

// `exigir`: los videos con fondo magenta tienen que salir cuadro por cuadro y del tamaño pedido (4K). Si este equipo no
// puede, no se arma otra cosa por su cuenta: tira un error NO_PUEDE para que la pantalla avise y deje elegir.
export async function grabarVideo({ lienzo, dibujar, duracion, audio, nombre, alAvanzar = () => {}, exigir = false }) {
    let falla = null;
    try {
        const archivo = await armarCuadroPorCuadro({ lienzo, dibujar, duracion, audio, nombre, alAvanzar });
        if (archivo) {
            ultimaForma = 'cuadro por cuadro';
            return archivo;
        }
    } catch (e) {
        falla = e; /* si algo falla a mitad de camino, se graba en tiempo real (salvo que se exija) */
    }
    if (exigir) {
        const error = new Error(falla ? `falló a mitad de camino: ${String(falla.message ?? falla).replace(/\.$/, '')}` : 'este navegador no puede armarlo cuadro por cuadro en ese tamaño');
        error.codigo = 'NO_PUEDE';
        throw error;
    }
    ultimaForma = 'en tiempo real';
    alAvanzar(0);
    return grabarEnTiempoReal({ lienzo, dibujar, duracion, audio, nombre, alAvanzar });
}
// Cómo se armó el último video ('cuadro por cuadro' o 'en tiempo real'), para las pruebas y para mostrarlo.
export let ultimaForma = '';

// Deja pasar un momento (para que la pantalla se actualice) sin el freno de setTimeout en las pestañas de atrás.
const cederTurno = () => new Promise((ok) => {
    const canal = new MessageChannel();
    canal.port1.onmessage = () => ok();
    canal.port2.postMessage(0);
});

// Video transparente (para CapCut de la Mac): cada cuadro como PNG con transparencia, en un .mov (ver mov-png.js), con
// el audio de la cámara en PCM. `dibujar(c, t)` dibuja sin fondo. Se piden varios PNG a la vez (el lienzo se copia al
// pedirlo), así se aprovecha el equipo mientras se dibuja el que sigue.
export async function armarTransparente({ ancho, alto, dibujar, duracion, audio, nombre, alAvanzar = () => {} }) {
    const { armarMovPng } = await import('./mov-png.js');
    const { obreros } = await import('./png-chico.js');
    const lienzo = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(ancho, alto) : Object.assign(document.createElement('canvas'), { width: ancho, height: alto });
    const ctx = lienzo.getContext('2d');
    const png = () => (lienzo.convertToBlob ? lienzo.convertToBlob({ type: 'image/png' }) : new Promise((ok, mal) => lienzo.toBlob((b) => (b ? ok(b) : mal(new Error('sin PNG'))), 'image/png')));
    const total = Math.max(1, Math.round(duracion * CUADROS));
    const cuadros = new Array(total);
    const enCurso = new Set();
    // Mientras la gráfica está quieta, los cuadros salen iguales: se compara cada uno con el anterior y el que es igual,
    // píxel por píxel, no se vuelve a guardar. Primero se miran en chico (si ahí ya cambió algo, son distintos y no hace
    // falta más); si en chico son iguales, se comparan enteros. Se mira en copias, para no cambiar cómo dibuja el lienzo.
    const hoja = (w, h) => {
        const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
        const x = c.getContext('2d', { willReadFrequently: true });
        x.globalCompositeOperation = 'copy';
        x.imageSmoothingEnabled = false;
        const leer = () => new Uint32Array(x.getImageData(0, 0, w, h).data.buffer);
        return { c, x, leer };
    };
    const chica = hoja(Math.ceil(ancho / 6), Math.ceil(alto / 6));
    const enteras = [hoja(ancho, alto), hoja(ancho, alto)];
    const iguales = (a, b) => {
        for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return false;
        return true;
    };
    let chicaAntes = null, enteraAntes = null; // lo leído del cuadro anterior (la entera, solo si hizo falta)
    const repetido = (f) => {
        const esta = enteras[f % 2], otra = enteras[(f + 1) % 2];
        esta.x.drawImage(lienzo, 0, 0);
        chica.x.drawImage(esta.c, 0, 0, chica.c.width, chica.c.height);
        const enChico = chica.leer();
        const puede = chicaAntes && iguales(chicaAntes, enChico);
        chicaAntes = enChico;
        if (!puede) {
            enteraAntes = null;
            return false;
        }
        const antes = enteraAntes ?? otra.leer();
        enteraAntes = esta.leer();
        return iguales(antes, enteraAntes);
    };
    const deQuien = new Array(total); // de qué cuadro es la imagen de cada uno
    const despierto = await mantenerDespierto();
    const chicos = obreros(); // vuelven a comprimir cada PNG en segundo plano: los mismos píxeles, menos peso
    try {
        for (let f = 0; f < total; f++) {
            ctx.clearRect(0, 0, ancho, alto);
            dibujar(ctx, f / CUADROS);
            deQuien[f] = repetido(f) ? deQuien[f - 1] : f;
            if (deQuien[f] === f) {
                const p = png().then((b) => chicos.achicar(b)).then((b) => {
                    cuadros[f] = b;
                    enCurso.delete(p);
                });
                enCurso.add(p);
                if (enCurso.size >= 6 + chicos.cuantos) await Promise.race(enCurso);
            }
            if (f % 15 === 0) {
                alAvanzar(f / total);
                await cederTurno(); // que la pantalla se actualice
            }
        }
        await Promise.all(enCurso);
        for (let f = 0; f < total; f++) cuadros[f] = cuadros[deQuien[f]];
    } finally {
        chicos.cerrar();
        despierto?.release?.().catch(() => {});
    }
    alAvanzar(1);
    let pcm = null;
    if (audio) {
        const m = new Int16Array(Math.round(duracion * audio.frecuencia));
        for (let k = 0; k < m.length && k < audio.muestras.length; k++) m[k] = Math.max(-32768, Math.min(32767, Math.round(audio.muestras[k] * 32767)));
        pcm = { muestras: m, frecuencia: audio.frecuencia };
    }
    ultimaForma = 'transparente';
    const blob = armarMovPng({ cuadros, ancho, alto, fps: CUADROS, audio: pcm });
    return new File([blob], `${nombre}.mov`, { type: 'video/quicktime' });
}

async function grabarEnTiempoReal({ lienzo, dibujar, duracion, audio, nombre, alAvanzar }) {
    const tipo = tipoDeVideo();
    const ctx = lienzo.getContext('2d');
    const AC = window.AudioContext || window.webkitAudioContext;
    const ac = new AC();
    await ac.resume().catch(() => {});
    const destino = ac.createMediaStreamDestination();
    const fuente = ac.createBufferSource();
    if (audio) {
        const buffer = ac.createBuffer(1, Math.max(1, audio.muestras.length), audio.frecuencia);
        buffer.copyToChannel(audio.muestras, 0);
        fuente.buffer = buffer;
    }
    fuente.connect(destino);
    const stream = lienzo.captureStream(CUADROS);
    for (const pista of destino.stream.getAudioTracks()) stream.addTrack(pista);
    const grabador = new MediaRecorder(stream, { mimeType: tipo, videoBitsPerSecond: 12_000_000, audioBitsPerSecond: 128_000 });
    const partes = [];
    grabador.ondataavailable = (e) => e.data.size && partes.push(e.data);
    const listo = new Promise((ok) => (grabador.onstop = ok));
    const despierto = await mantenerDespierto();

    dibujar(ctx, 0);
    grabador.start(1000);
    const t0 = ac.currentTime + 0.05;
    fuente.start(t0);
    await new Promise((ok) => {
        const cuadro = () => {
            const t = Math.max(0, ac.currentTime - t0);
            dibujar(ctx, Math.min(t, duracion));
            alAvanzar(Math.min(1, t / duracion));
            if (t >= duracion) return ok();
            requestAnimationFrame(cuadro);
        };
        requestAnimationFrame(cuadro);
    });
    grabador.stop();
    await listo;
    for (const p of stream.getTracks()) p.stop();
    ac.close().catch(() => {});
    despierto?.release?.().catch(() => {});
    const mp4 = (grabador.mimeType || tipo).includes('mp4');
    return new File(partes, `${nombre}.${mp4 ? 'mp4' : 'webm'}`, { type: mp4 ? 'video/mp4' : 'video/webm' });
}

// Que la pantalla no se apague mientras se arma el video (si el celular lo permite). El celular suelta el permiso solo cuando se sale de
// la pantalla un momento (llega un aviso, se mira otra app): al volver se pide de nuevo, hasta que se termina (`release`).
export async function mantenerDespierto() {
    if (!navigator.wakeLock) return null;
    let traba = null, hace = true;
    const pedir = async () => {
        try {
            traba = await navigator.wakeLock.request('screen');
        } catch {
            traba = null;
        }
    };
    const alVolver = () => hace && document.visibilityState === 'visible' && pedir();
    document.addEventListener('visibilitychange', alVolver);
    await pedir();
    return {
        release: async () => {
            hace = false;
            document.removeEventListener('visibilitychange', alVolver);
            await traba?.release?.().catch(() => {});
        }
    };
}

// ---------- Para dibujar ----------
// Una imagen ya cargada (para dibujarla en el lienzo sin esperar).
export function cargarImagen(src) {
    return new Promise((ok) => {
        const im = new Image();
        im.onload = () => ok(im);
        im.onerror = () => ok(null);
        im.src = src;
    });
}

// La misma imagen en blanco y negro (para los que faltaron), ya armada para no calcularla en cada cuadro.
export function enGris(im, lado = 240) {
    if (!im) return null;
    const c = document.createElement('canvas');
    c.width = c.height = lado;
    const x = c.getContext('2d');
    const k = Math.min(lado / im.naturalWidth, lado / im.naturalHeight);
    const w = im.naturalWidth * k;
    const h = im.naturalHeight * k;
    x.drawImage(im, (lado - w) / 2, (lado - h) / 2, w, h);
    const d = x.getImageData(0, 0, lado, lado);
    for (let i = 0; i < d.data.length; i += 4) {
        const g = 0.3 * d.data[i] + 0.59 * d.data[i + 1] + 0.11 * d.data[i + 2];
        d.data[i] = d.data[i + 1] = d.data[i + 2] = g;
    }
    x.putImageData(d, 0, 0);
    return marcarFija(c); // no cambia más: la gráfica quieta la puede dar por igual (js/grafica-quieta.js)
}

// La entrada con rebote del escudo (de 0,75 a 1 en 0,22 s, pasándose un poco).
export function rebote(p) {
    if (p >= 1) return 1;
    const c1 = 1.70158;
    const q = p - 1;
    return 0.75 + 0.25 * (1 + (c1 + 1) * q * q * q + c1 * q * q);
}
