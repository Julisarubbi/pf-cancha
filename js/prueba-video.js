// Prueba de exportación (PF, 17/12/2026): antes de armar el editor de video en PF Cancha, comprobar en el iPad que
// sale perfecto. Lee el video de la cámara tal cual (MOV o MP4, HEVC o H.264) cuadro por cuadro, le pone encima la
// pirámide de prueba y lo vuelve a armar en MP4 de 1080 × 1920 a 60 cuadros, con el audio original sin tocar (se
// copia tal cual, no se vuelve a comprimir). Mide cuánto tarda y cuenta los cuadros, para ver que no se pierda ninguno.
// Página: prueba-video.html (no aparece en el inicio).

import { createFile, DataStream, Endianness } from './vendor/mp4box.js';
import { prepararPiramide, dibujarPiramide } from './piramide-video.js';

const ANCHO = 1080, ALTO = 1920;
const BITRATE = 20_000_000; // como CapCut en «Recomendado» para 1080p a 60
const CODECS = ['avc1.64002a', 'avc1.640028', 'avc1.4d002a']; // H.264 High 4.2 y 4.0, Main 4.2

const $ = (id) => document.getElementById(id);
const anotar = (texto, clase = '') => {
    const p = document.createElement('p');
    p.textContent = texto;
    if (clase) p.className = clase;
    $('registro').append(p);
};
const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));

// ---------- Leer el archivo: las pistas y sus muestras ya comprimidas ----------
async function leer(archivo, alAvanzar) {
    const mp4 = createFile();
    const muestras = new Map();
    let info = null;
    let falla = null;
    mp4.onError = (e) => (falla = new Error(`No se pudo leer el archivo: ${e}`));
    mp4.onReady = (i) => {
        info = i;
        for (const t of [i.videoTracks[0], i.audioTracks[0]].filter(Boolean)) {
            muestras.set(t.id, []);
            mp4.setExtractionOptions(t.id, null, { nbSamples: 1_000_000 });
        }
        mp4.start();
    };
    mp4.onSamples = (id, _u, lista) => muestras.get(id)?.push(...lista);
    const TROZO = 8 * 1024 * 1024;
    for (let pos = 0; pos < archivo.size; pos += TROZO) {
        const buf = await archivo.slice(pos, pos + TROZO).arrayBuffer();
        buf.fileStart = pos;
        mp4.appendBuffer(buf);
        alAvanzar(Math.min(1, (pos + TROZO) / archivo.size));
    }
    mp4.flush();
    if (falla) throw falla;
    if (!info?.videoTracks?.length) throw new Error('El archivo no tiene video.');
    return { mp4, info, muestras };
}

// La descripción del códec (avcC / hvcC) que pide el decodificador, sin los 8 bytes de la cabecera de la caja.
function descripcionVideo(mp4, pista) {
    for (const e of mp4.getTrackById(pista.id).mdia.minf.stbl.stsd.entries) {
        const caja = e.avcC || e.hvcC;
        if (caja) {
            const s = new DataStream(undefined, 0, Endianness.BIG_ENDIAN);
            caja.write(s);
            return new Uint8Array(s.buffer, 8);
        }
    }
    return undefined;
}
// La configuración del AAC (AudioSpecificConfig), adentro de esds: el descriptor con etiqueta 5.
function descripcionAudio(mp4, pista) {
    const buscar = (d) => {
        if (!d) return null;
        if (d.tag === 5 && d.data) return d.data;
        for (const x of d.descs ?? []) {
            const r = buscar(x);
            if (r) return r;
        }
        return null;
    };
    for (const e of mp4.getTrackById(pista.id).mdia.minf.stbl.stsd.entries) {
        // En MP4, esds va directo; en los MOV del iPhone, adentro de la caja «wave».
        const esds = e.esds ?? e.wave?.esds ?? e.wave?.boxes?.find((b) => b.type === 'esds');
        const r = buscar(esds?.esd);
        if (r) return new Uint8Array(r);
    }
    return undefined;
}
// Desde dónde arranca cada pista (la lista de ediciones del MOV): el audio del iPhone empieza 2112 muestras adentro.
function inicioDe(mp4, pista) {
    const e = mp4.getTrackById(pista.id).edts?.elst?.entries?.find((x) => x.media_time >= 0);
    return e ? e.media_time : 0;
}
// El giro del video (el iPhone graba acostado y marca que se vea parado): de la matriz de la pista.
function giroDe(pista) {
    const m = pista.matrix ?? [65536, 0, 0, 0, 65536, 0];
    return Math.round((Math.atan2(m[1], m[0]) * 180) / Math.PI);
}

async function codecDeSalida() {
    for (const codec of CODECS) {
        const config = { codec, width: ANCHO, height: ALTO, bitrate: BITRATE, framerate: 60, avc: { format: 'avc' }, latencyMode: 'quality' };
        try {
            if ((await VideoEncoder.isConfigSupported(config)).supported) return config;
        } catch {
            /* el siguiente */
        }
    }
    return null;
}

// ---------- La pirámide de prueba (los colores de Junior, que es la camiseta del video) ----------
async function rondaDePrueba() {
    const nums = ['100', '75', '50', '25', '20', '15', '10', '7', '5', '3'];
    const r = {
        juego: 'piramide',
        propio: { nombre: 'Junior', src: encodeURI('escudos-pf/Colombia/JUNIOR.webp') },
        items: nums.map((n, k) => ({ id: 'n' + k, nombre: n, src: '' })),
        presentacion: [],
        desde: 1,
        escala: 1,
        posY: 0,
        tonos: { base: '#FFFFFF', si: '#D2232A', no: '#0B0B0B' },
        aciertos: nums.map((_, k) => ({ i: k, cat: k % 4 === 3 ? 1 : 0, toque: 4 + k * 4, momento: 4 + k * 4, movido: false }))
    };
    await prepararPiramide(r);
    return r;
}

// ---------- Armar ----------
async function armar(archivo) {
    $('registro').innerHTML = '';
    $('resultado').hidden = true;
    const inicio = performance.now();
    anotar(`Archivo: ${archivo.name} (${(archivo.size / 1048576).toFixed(1)} MB)`);
    if (typeof VideoDecoder === 'undefined' || typeof VideoEncoder === 'undefined') throw new Error('Este navegador no tiene WebCodecs.');

    const { mp4, info, muestras } = await leer(archivo, (p) => ($('barra').value = p * 0.05));
    const pv = info.videoTracks[0], pa = info.audioTracks[0];
    const giro = giroDe(pv);
    const mv = muestras.get(pv.id), ma = pa ? muestras.get(pa.id) : [];
    anotar(`Video: ${pv.codec}, ${pv.video.width} × ${pv.video.height}, girado ${giro}°, ${mv.length} cuadros, ${(pv.duration / pv.timescale).toFixed(2)} s`);
    if (pa) anotar(`Audio: ${pa.codec}, ${pa.audio.sample_rate} Hz, ${pa.audio.channel_count} canales, ${ma.length} trozos (se copia tal cual)`);

    const configEntrada = { codec: pv.codec, codedWidth: pv.video.width, codedHeight: pv.video.height, description: descripcionVideo(mp4, pv) };
    const puedeLeer = (await VideoDecoder.isConfigSupported(configEntrada)).supported;
    anotar(`¿Safari lee este video cuadro por cuadro? ${puedeLeer ? 'Sí' : 'NO'}`, puedeLeer ? 'bien' : 'mal');
    if (!puedeLeer) throw new Error('Este navegador no puede leer este video cuadro por cuadro.');
    const configSalida = await codecDeSalida();
    anotar(`Salida: ${configSalida ? `${configSalida.codec}, 1080 × 1920, 60 cuadros, ${BITRATE / 1e6} Mbps` : 'NO se puede armar H.264'}`, configSalida ? 'bien' : 'mal');
    if (!configSalida) throw new Error('Este navegador no puede armar H.264.');

    const ronda = await rondaDePrueba();
    const { Muxer, ArrayBufferTarget } = await import('./vendor/mp4-muxer.js');
    const destino = new ArrayBufferTarget();
    const ascAudio = pa ? descripcionAudio(mp4, pa) : null;
    const muxer = new Muxer({
        target: destino,
        fastStart: false,
        firstTimestampBehavior: 'cross-track-offset',
        video: { codec: 'avc', width: ANCHO, height: ALTO, frameRate: 60 },
        ...(pa && ascAudio ? { audio: { codec: 'aac', sampleRate: pa.audio.sample_rate, numberOfChannels: pa.audio.channel_count } } : {})
    });

    // El audio: cada trozo tal cual, con su tiempo corrido por la lista de ediciones (los de antes del 0 se dejan).
    if (pa && ascAudio) {
        const corrimiento = inicioDe(mp4, pa);
        let primero = true;
        let copiados = 0;
        for (const s of ma) {
            const t = ((s.cts - corrimiento) / s.timescale) * 1e6;
            if (t < -2000) continue;
            muxer.addAudioChunkRaw(s.data, 'key', Math.max(0, Math.round(t)), Math.round((s.duration / s.timescale) * 1e6),
                primero ? { decoderConfig: { codec: 'mp4a.40.2', sampleRate: pa.audio.sample_rate, numberOfChannels: pa.audio.channel_count, description: ascAudio } } : undefined);
            primero = false;
            copiados++;
        }
        anotar(`Audio copiado: ${copiados} trozos (se saltearon ${ma.length - copiados} del arranque, que no suenan)`);
    }

    // El video: leer → dibujar (cámara + pirámide) → armar.
    const lienzo = Object.assign(document.createElement('canvas'), { width: ANCHO, height: ALTO });
    const ctx = lienzo.getContext('2d');
    const capa = Object.assign(document.createElement('canvas'), { width: ANCHO, height: ALTO });
    const cctx = capa.getContext('2d');
    const corrimientoV = (inicioDe(mp4, pv) / pv.timescale) * 1e6;
    let error = null;
    let leidos = 0, armados = 0, t0 = null, ultimo = -1, desordenados = 0;
    const enc = new VideoEncoder({ output: (c, meta) => muxer.addVideoChunk(c, meta), error: (e) => (error = e) });
    enc.configure(configSalida);
    const girado = Math.abs(giro) % 180 === 90;
    const dec = new VideoDecoder({
        output: (cuadro) => {
            try {
                const ts = cuadro.timestamp - corrimientoV;
                if (t0 === null) t0 = ts;
                const t = ts - t0;
                if (t <= ultimo) desordenados++;
                ultimo = t;
                // la cámara, girada y ocupando todo el cuadro
                const w = girado ? cuadro.displayHeight : cuadro.displayWidth, h = girado ? cuadro.displayWidth : cuadro.displayHeight;
                const e = Math.max(ANCHO / w, ALTO / h);
                ctx.save();
                ctx.translate(ANCHO / 2, ALTO / 2);
                ctx.rotate((giro * Math.PI) / 180);
                ctx.scale(e, e);
                ctx.drawImage(cuadro, -cuadro.displayWidth / 2, -cuadro.displayHeight / 2);
                ctx.restore();
                // la gráfica de PF Cancha encima
                dibujarPiramide(cctx, t / 1e6, ronda, ronda.aciertos, { fondo: false });
                ctx.drawImage(capa, 0, 0);
                const sale = new VideoFrame(lienzo, { timestamp: Math.round(t), duration: cuadro.duration ?? Math.round(1e6 / 60) });
                enc.encode(sale, { keyFrame: armados % 120 === 0 });
                sale.close();
                armados++;
            } catch (e) {
                error = e;
            } finally {
                cuadro.close();
            }
        },
        error: (e) => (error = e)
    });
    dec.configure(configEntrada);
    for (const s of mv) {
        if (error) throw error;
        dec.decode(new EncodedVideoChunk({ type: s.is_sync ? 'key' : 'delta', timestamp: Math.round((s.cts / s.timescale) * 1e6), duration: Math.round((s.duration / s.timescale) * 1e6), data: s.data }));
        leidos++;
        while (dec.decodeQueueSize > 6 || enc.encodeQueueSize > 6) await esperar(1);
        if (leidos % 20 === 0) {
            $('barra').value = 0.05 + 0.95 * (armados / mv.length);
            $('estado').textContent = `Armando: ${armados} de ${mv.length} cuadros · ${((performance.now() - inicio) / 1000).toFixed(0)} s`;
            await esperar(0);
        }
    }
    await dec.flush();
    await enc.flush();
    if (error) throw error;
    dec.close();
    enc.close();
    muxer.finalize();
    $('barra').value = 1;
    const seg = (performance.now() - inicio) / 1000;
    const salida = new File([destino.buffer], archivo.name.replace(/\.[^.]+$/, '') + '-pfcancha.mp4', { type: 'video/mp4' });
    anotar(`Cuadros: ${mv.length} en el original, ${armados} armados${armados === mv.length ? ' (ninguno perdido)' : ' (¡FALTAN!)'}${desordenados ? `, ${desordenados} fuera de orden` : ''}`, armados === mv.length && !desordenados ? 'bien' : 'mal');
    anotar(`Tardó ${seg.toFixed(1)} s para ${(pv.duration / pv.timescale).toFixed(1)} s de video · ${(salida.size / 1048576).toFixed(1)} MB`, 'bien');
    $('estado').textContent = 'Listo.';
    return salida;
}

// ---------- La pantalla ----------
let salida = null;
$('archivo').onchange = async (e) => {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (!archivo) return;
    $('elegir').hidden = true;
    $('barra').value = 0;
    $('estado').textContent = 'Leyendo el video…';
    const despierto = await navigator.wakeLock?.request('screen').catch(() => null);
    try {
        salida = await armar(archivo);
        $('resultado').hidden = false;
        $('compartir').hidden = !(navigator.canShare?.({ files: [salida] }));
    } catch (err) {
        anotar(`Error: ${err?.message || err}`, 'mal');
        $('estado').textContent = 'No se pudo.';
    } finally {
        despierto?.release?.().catch(() => {});
        $('elegir').hidden = false;
    }
};
$('bajar').onclick = () => {
    if (!salida) return;
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(salida), download: salida.name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
};
$('compartir').onclick = () => salida && navigator.share({ files: [salida] }).catch(() => {});
