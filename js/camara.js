// La gráfica encima del video de la cámara, sin pasar por CapCut (PF, 22/12/2026). Acá está el motor: leer el video que
// grabó la cámara, cuadro por cuadro y con su sonido, y armar el terminado. La pantalla, en js/camara-pantalla.js; el
// sonido que los ubica, en js/sincronizar.js.
//
// El video de la cámara pesa cientos de megas y en el iPhone no entra en la memoria: nunca se lee entero. Se lee el índice
// del .mov o .mp4 (la caja «moov»: dónde está cada cuadro y cuándo va) y después, de a pedazos, lo que hace falta. Los
// cuadros los abre el chip del equipo (WebCodecs: H.264 y HEVC, también el HDR del iPhone) y cada uno va a su segundo
// exacto. Si el equipo no puede con ese video así, se arma pasándolo de a un cuadro en un <video>, que es más lento.
// El terminado se va guardando en pedazos (Blob), tampoco queda entero en la memoria.

import { tipo, cajas, hija, buscarNombre, configAac } from './audio-mp4.js';
import { leerAudioDeArchivo } from './rondas.js';
import { configAAC, mantenerDespierto, conSuRango, conCurvaDeCamara } from './limpio.js';
import { correctorDeLienzo, comoEnLaMac } from './color-camara.js';
import { tramosDe, planDeTramos, hayTramos } from './tramos-video.js';
import { VERSION } from './version.js';

const PEDAZO = 4 << 20;

// ---------- El último video de cada ronda ----------
// Al guardar una ronda marcada en «Cargar video» ya se tiene el archivo: queda a mano (mientras no se recargue la página)
// para ponerle la gráfica encima sin volver a elegirlo.
// `ultimaCamara`: el último, para otra ronda grabada en el mismo video.
const ultimos = new Map();
let ultimo = null;
export function recordarCamara(ronda, archivo) {
    if (!archivo || archivo.type.startsWith('audio/')) return;
    ultimos.set(ronda, archivo);
    ultimo = archivo;
}
export const camaraDe = (ronda) => ultimos.get(ronda) ?? null;
export const ultimaCamara = () => ultimo;

// ---------- El índice ----------
const hex = (n) => n.toString(16).padStart(2, '0').toUpperCase();
function codecHevc(v, ini) {
    const b1 = v.getUint8(ini + 1);
    let compat = v.getUint32(ini + 2), alReves = 0;
    for (let k = 0; k < 32; k++) {
        alReves = ((alReves << 1) | (compat & 1)) >>> 0;
        compat >>>= 1;
    }
    const resto = Array.from({ length: 6 }, (_, k) => v.getUint8(ini + 6 + k));
    while (resto.length && !resto.at(-1)) resto.pop();
    return `hvc1.${['', 'A', 'B', 'C'][b1 >> 6]}${b1 & 31}.${alReves.toString(16)}.${b1 & 32 ? 'H' : 'L'}${v.getUint8(ini + 12)}${resto.map((x) => `.${hex(x)}`).join('')}`;
}
// La configuración para abrir los cuadros de una pista de video, o null si es un formato que no se sabe leer.
function configVideo(v, stsd) {
    const entrada = cajas(v, stsd.ini + 8, stsd.fin)[0];
    if (!entrada) return null;
    const dentro = cajas(v, entrada.ini + 78, entrada.fin);
    const caja = (n) => dentro.find((c) => c.tipo === n);
    const con = (codec, c, hdr) => ({ hdr, srgb: Boolean(colr) && v.getUint16(colr.ini + 6) === 13, config: { codec, description: new Uint8Array(v.buffer.slice(v.byteOffset + c.ini, v.byteOffset + c.fin)) } });
    const avc = caja('avcC'), hevc = caja('hvcC');
    // HDR: la curva de los colores es PQ (16) o HLG (18, la del iPhone).
    const colr = dentro.find((c) => c.tipo === 'colr' && ['nclx', 'nclc'].includes(tipo(v, c.ini)));
    const hdr = Boolean(colr) && [16, 18].includes(v.getUint16(colr.ini + 6));
    if (avc) return con(`avc1.${hex(v.getUint8(avc.ini + 1))}${hex(v.getUint8(avc.ini + 2))}${hex(v.getUint8(avc.ini + 3))}`, avc, hdr);
    if (hevc) return con(codecHevc(v, hevc.ini), hevc, hdr);
    return null;
}
// Dónde está cada muestra de una pista y cuándo va: { n, lugar, largo, dts, t, dura, clave }, en segundos del video.
function tabla(v, trak, escala, escalaPeli) {
    const stbl = hija(v, hija(v, hija(v, trak, 'mdia'), 'minf'), 'stbl');
    const de = (n) => hija(v, stbl, n);
    const stsz = de('stsz'), stsc = de('stsc'), stts = de('stts'), stco = de('stco'), co64 = de('co64'), ctts = de('ctts'), stss = de('stss');
    if (!stsz || !stsc || !stts || !(stco || co64)) return null;
    const fijo = v.getUint32(stsz.ini + 4), n = v.getUint32(stsz.ini + 8);
    if (!n) return null; // en pedazos (moof): no es de una cámara
    const lugar = new Float64Array(n), largo = new Uint32Array(n), dts = new Float64Array(n), t = new Float64Array(n), dura = new Float64Array(n), clave = new Uint8Array(n);
    for (let k = 0; k < n; k++) largo[k] = fijo || v.getUint32(stsz.ini + 12 + 4 * k);
    const bloques = v.getUint32((stco ?? co64).ini + 4);
    const bloque = (k) => (stco ? v.getUint32(stco.ini + 8 + 4 * k) : Number(v.getBigUint64(co64.ini + 8 + 8 * k)));
    const tramos = v.getUint32(stsc.ini + 4);
    for (let q = 0, s = 0; q < tramos; q++) {
        const primero = v.getUint32(stsc.ini + 8 + 12 * q) - 1, por = v.getUint32(stsc.ini + 12 + 12 * q);
        const ultimo = q + 1 < tramos ? v.getUint32(stsc.ini + 8 + 12 * (q + 1)) - 1 : bloques;
        for (let b = primero; b < ultimo; b++) for (let k = 0, pos = bloque(b); k < por && s < n; k++, s++) {
            lugar[s] = pos;
            pos += largo[s];
        }
    }
    for (let q = 0, s = 0, ya = 0; q < v.getUint32(stts.ini + 4); q++) {
        const cuantas = v.getUint32(stts.ini + 8 + 8 * q), delta = v.getUint32(stts.ini + 12 + 8 * q);
        for (let k = 0; k < cuantas && s < n; k++, s++) {
            dts[s] = ya;
            dura[s] = delta / escala;
            ya += delta;
        }
    }
    t.set(dts);
    if (ctts) {
        const v1 = v.getUint8(ctts.ini) === 1;
        for (let q = 0, s = 0; q < v.getUint32(ctts.ini + 4); q++) {
            const cuantas = v.getUint32(ctts.ini + 8 + 8 * q), corre = v1 ? v.getInt32(ctts.ini + 12 + 8 * q) : v.getInt32(ctts.ini + 12 + 8 * q);
            for (let k = 0; k < cuantas && s < n; k++, s++) t[s] += corre;
        }
    }
    if (stss) for (let q = 0; q < v.getUint32(stss.ini + 4); q++) clave[v.getUint32(stss.ini + 8 + 4 * q) - 1] = 1;
    else clave.fill(1);
    // La lista de ediciones: desde qué momento de la pista se ve, y si arranca con un vacío.
    let corre = 0;
    const elst = hija(v, hija(v, trak, 'edts'), 'elst');
    if (elst) {
        const v1 = v.getUint8(elst.ini) === 1;
        for (let k = 0, i = elst.ini + 8; k < v.getUint32(elst.ini + 4); k++, i += v1 ? 20 : 12) {
            const largoTramo = v1 ? Number(v.getBigUint64(i)) : v.getUint32(i), desde = v1 ? Number(v.getBigInt64(i + 8)) : v.getInt32(i + 4);
            if (desde === -1) corre += escalaPeli ? largoTramo / escalaPeli : 0;
            else {
                corre -= desde / escala;
                break;
            }
        }
    }
    for (let k = 0; k < n; k++) {
        dts[k] = dts[k] / escala + corre;
        t[k] = t[k] / escala + corre;
    }
    return { n, lugar, largo, dts, t, dura, clave };
}
// Abre el video: { archivo, video: { config, tabla, giro, cps, bps (cuánto pesa cada segundo, en bits), hdr, srgb } | null, sonido: { cfg, tabla } | null, dura }. null si no es
// un .mov o .mp4 que se pueda leer así (queda el <video>).
export async function abrirCamara(archivo) {
    let pos = 0, v = null;
    while (pos + 8 <= archivo.size) {
        const h = new DataView(await archivo.slice(pos, pos + 16).arrayBuffer());
        let largo = h.getUint32(0);
        if (largo === 1 && h.byteLength >= 16) largo = Number(h.getBigUint64(8));
        else if (largo === 0) largo = archivo.size - pos;
        if (largo < 8 || !/^[\x20-\x7e]{4}$/.test(tipo(h, 4))) return null;
        if (tipo(h, 4) === 'moov') {
            v = new DataView(await archivo.slice(pos, pos + largo).arrayBuffer());
            break;
        }
        pos += largo;
    }
    const moov = v && cajas(v, 0, v.byteLength)[0];
    if (!moov) return null;
    const mvhd = hija(v, moov, 'mvhd');
    const escalaPeli = mvhd ? v.getUint32(mvhd.ini + (v.getUint8(mvhd.ini) === 1 ? 20 : 12)) : 0;
    const sale = { archivo, video: null, sonido: null, dura: 0 };
    for (const trak of cajas(v, moov.ini, moov.fin).filter((c) => c.tipo === 'trak')) {
        const mdia = hija(v, trak, 'mdia'), hdlr = hija(v, mdia, 'hdlr'), mdhd = hija(v, mdia, 'mdhd');
        const clase = hdlr ? tipo(v, hdlr.ini + 8) : '';
        const escala = mdhd ? v.getUint32(mdhd.ini + (v.getUint8(mdhd.ini) === 1 ? 20 : 12)) : 0;
        const stsd = hija(v, hija(v, hija(v, mdia, 'minf'), 'stbl'), 'stsd');
        if (!escala || !stsd) continue;
        if (clase === 'vide' && !sale.video) {
            const como = configVideo(v, stsd), T = como && tabla(v, trak, escala, escalaPeli);
            if (!T) continue;
            const tkhd = hija(v, trak, 'tkhd');
            const mz = tkhd ? tkhd.ini + (v.getUint8(tkhd.ini) === 1 ? 52 : 40) : 0;
            const giro = mz ? (Math.round(Math.atan2(v.getInt32(mz + 4), v.getInt32(mz)) / (Math.PI / 2)) + 4) % 4 : 0;
            const fin = T.t.reduce((a, x, k) => Math.max(a, x + T.dura[k]), 0);
            const segundos = T.dura.reduce((a, x) => a + x, 0) || 1;
            sale.video = { ...como, tabla: T, giro, cps: T.n / segundos, bps: (8 * T.largo.reduce((a, x) => a + x, 0)) / segundos };
            sale.dura = Math.max(sale.dura, fin);
        } else if (clase === 'soun' && !sale.sonido) {
            const entrada = cajas(v, stsd.ini + 8, stsd.fin)[0];
            if (entrada?.tipo !== 'mp4a') continue;
            const esds = buscarNombre(v, entrada.ini + 28, entrada.fin, 'esds'), cfg = esds && configAac(v, esds);
            const T = cfg && tabla(v, trak, escala, escalaPeli);
            if (T) sale.sonido = { cfg, tabla: T };
        }
    }
    return sale.video || sale.sonido ? sale : null;
}

// Lee las muestras de a pedazos grandes: en el archivo, el video y el sonido van intercalados.
function lectorDe(archivo, T) {
    let desde = 0, bytes = null;
    return async (k) => {
        const a = T.lugar[k], b = a + T.largo[k];
        if (!bytes || a < desde || b > desde + bytes.length) {
            desde = a;
            bytes = new Uint8Array(await archivo.slice(a, Math.max(b, a + PEDAZO)).arrayBuffer());
            if (b - a > bytes.length) throw new Error('El video está cortado.');
        }
        return bytes.subarray(a - desde, b - desde);
    };
}

// ---------- El sonido ----------
// El sonido entre dos segundos del video, en `canales` a `frecuencia`: [Float32Array, …]. null si no tiene.
export async function sonidoEntre(camara, desde, hasta, frecuencia, canales = 2) {
    const n = Math.max(1, Math.round((hasta - desde) * frecuencia));
    const out = Array.from({ length: canales }, () => new Float32Array(n));
    const { cfg, tabla: T } = camara.sonido ?? {};
    if (!T) return null;
    const leer = lectorDe(camara.archivo, T);
    let i = 0;
    while (i < T.n && T.t[i] + T.dura[i] <= desde) i++;
    // De a 60 segundos. Cada tramo arranca unos marcos antes: el primero de un AAC cortado sale mal.
    while (i < T.n && T.t[i] < hasta) {
        const antes = Math.max(0, i - 4);
        let fin = i, bytes = 0;
        while (fin < T.n && T.t[fin] < Math.min(hasta, T.t[i] + 60)) fin++;
        for (let k = antes; k < fin; k++) bytes += T.largo[k] + 7;
        const aac = new Uint8Array(bytes);
        for (let k = antes, o = 0; k < fin; k++) {
            const largo = T.largo[k] + 7;
            aac.set([0xff, 0xf1, ((cfg.objeto - 1) << 6) | (cfg.frec << 2) | (cfg.canales >> 2), ((cfg.canales & 3) << 6) | (largo >> 11), (largo >> 3) & 0xff, ((largo & 7) << 5) | 0x1f, 0xfc], o);
            aac.set(await leer(k), o + 7);
            o += largo;
        }
        const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
        const buf = await new OAC(1, 1, frecuencia).decodeAudioData(aac.buffer);
        // Algún navegador se come el arranque del AAC: lo que falta, falta adelante.
        const espera = (T.t[fin - 1] + T.dura[fin - 1] - T.t[antes]) * frecuencia, falta = espera - buf.length;
        const cero = Math.round((T.t[antes] - desde) * frecuencia + (falta > 0 && falta < frecuencia * 0.12 ? falta : 0));
        const util = Math.max(0, Math.round((T.t[i] - desde) * frecuencia));
        for (let c = 0; c < canales; c++) {
            const datos = buf.getChannelData(Math.min(c, buf.numberOfChannels - 1));
            for (let k = Math.max(0, util - cero); k < datos.length && cero + k < n; k++) out[c][cero + k] = datos[k];
        }
        i = fin;
    }
    return out;
}
// El sonido de los pedazos que salen, uno atrás del otro. En cada corte, 6 milésimas para bajar y 6 para subir: sin eso se
// oye un «clic».
async function sonidoDePartes(camara, partes, frecuencia, canales) {
    if (partes.length === 1) return sonidoEntre(camara, partes[0].desde, partes[0].hasta, frecuencia, canales);
    const n = Math.max(1, Math.round(partes.reduce((s, x) => s + x.hasta - x.desde, 0) * frecuencia)), f = Math.round(0.006 * frecuencia);
    const out = Array.from({ length: canales }, () => new Float32Array(n));
    let base = 0;
    for (const [i, { desde, hasta }] of partes.entries()) {
        const x = await sonidoEntre(camara, desde, hasta, frecuencia, canales), lugar = Math.round(base * frecuencia);
        if (!x) return null;
        x.forEach((datos, c) => {
            const m = datos.length;
            for (let k = 0; k < Math.min(f, m); k++) {
                if (i) datos[k] *= k / f;
                if (i + 1 < partes.length) datos[m - 1 - k] *= k / f;
            }
            out[c].set(datos.subarray(0, Math.max(0, n - lugar)), lugar);
        });
        base += hasta - desde;
    }
    return out;
}
// Todo el sonido del video, en 8000 muestras por segundo y un canal, para sincronizar.
export async function sonidoParaSincronizar(archivo, camara) {
    if (camara?.sonido) {
        try {
            // De a 4 minutos: un video de media hora no entra entero.
            const TRAMO = 240, out = new Float32Array(Math.ceil(camara.dura * 8000));
            for (let t = 0; t < camara.dura; t += TRAMO) {
                const [x] = await sonidoEntre(camara, t, Math.min(camara.dura, t + TRAMO), 24000, 1);
                out.set(a8000({ muestras: x, frecuencia: 24000 }).muestras.subarray(0, out.length - t * 8000), t * 8000);
            }
            return { muestras: out, frecuencia: 8000 };
        } catch {
            /* que pruebe el navegador con el archivo entero */
        }
    }
    return a8000(await leerAudioDeArchivo(archivo));
}
// Baja la frecuencia promediando: para comparar sonidos alcanza.
export function a8000({ muestras, frecuencia }) {
    const paso = frecuencia / 8000, n = Math.floor(muestras.length / paso), out = new Float32Array(n);
    for (let k = 0; k < n; k++) {
        const a = Math.floor(k * paso), b = Math.max(a + 1, Math.floor((k + 1) * paso));
        let s = 0;
        for (let i = a; i < b; i++) s += muestras[i];
        out[k] = s / (b - a);
    }
    return { muestras: out, frecuencia: 8000 };
}

// El sonido de la cámara tal como está, sin volver a comprimirlo: se copia cuando no van los efectos, o si el equipo no
// sabe comprimir AAC (ahí el video sale sin efectos). null si no es un AAC común.
const FRECUENCIAS = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
function sonidoComoEsta(camara) {
    const { cfg, tabla: T } = camara?.sonido ?? {}, frecuencia = FRECUENCIAS[cfg?.frec];
    if (!T || cfg.objeto !== 2 || !frecuencia || Math.abs(T.dura[0] * frecuencia - 1024) > 1) return null;
    const asc = new Uint8Array([(cfg.objeto << 3) | (cfg.frec >> 1), ((cfg.frec & 1) << 7) | (cfg.canales << 3)]);
    const meta = { decoderConfig: { codec: 'mp4a.40.2', sampleRate: frecuencia, numberOfChannels: cfg.canales, description: asc } };
    return {
        frecuencia, canales: cfg.canales,
        copiar: async (muxer, partes) => {
            const leer = lectorDe(camara.archivo, T);
            let va = 0, base = 0, fin = 0;
            for (const { desde, hasta } of partes) {
                for (let k = 0; k < T.n && T.t[k] + T.dura[k] / 2 < hasta; k++) {
                    if (T.t[k] + T.dura[k] / 2 < desde) continue;
                    const t = Math.max(fin, Math.round((base + T.t[k] - desde) * 1e6));
                    muxer.addAudioChunkRaw((await leer(k)).slice(), 'key', t, Math.round(T.dura[k] * 1e6), va++ ? undefined : meta);
                    fin = t + 1;
                }
                base += hasta - desde;
            }
        }
    };
}

// ---------- Los cuadros ----------
// Pasa los cuadros entre dos segundos, en orden, con `usar(imagen, t)`. La imagen sirve solo adentro de `usar`.
export async function puedeAbrir(camara) {
    try {
        return Boolean(camara?.video) && typeof VideoDecoder !== 'undefined' && (await VideoDecoder.isConfigSupported(camara.video.config)).supported;
    } catch {
        return false;
    }
}
// `revisar()`: se llama en cada espera; si tira, se corta ahí (cancelaron, o hay que retomar). Lo que falla de la cámara (leer el
// archivo, abrir un cuadro, que deje de entregar) sale marcado `deLaCamara`: el armado lo retoma (ver armarSobreCamara).
async function pasarCuadros(camara, desde, hasta, usar, revisar = () => {}) {
    const { tabla: T, config } = camara.video;
    const leer = lectorDe(camara.archivo, T);
    let i = 0;
    for (let k = 0; k < T.n && T.dts[k] <= desde; k++) if (T.clave[k] && T.t[k] <= desde + 1e-4) i = k;
    // Cuántos cuadros tienen que salir: si salen muchos menos, la cámara dejó de entregar sin avisar.
    let esperados = 0, usados = 0;
    for (let k = 0; k < T.n; k++) if (T.t[k] >= desde - 1e-4 && T.t[k] < hasta - 1e-4) esperados++;
    const deCamara = (e) => Object.assign(new Error(`La cámara: ${String(e?.message ?? e)}`), { deLaCamara: true });
    const listos = [];
    let error = null, avisar = null, hecho = false, quieta = 0;
    const despertar = () => avisar?.();
    const deco = new VideoDecoder({
        output: (f) => {
            listos.push(f);
            despertar();
        },
        error: (e) => {
            error = e;
            despertar();
        }
    });
    // Espera a que salga un cuadro (o 40 ms). Si pasan 5 segundos de espera sin que salga ninguno, la cámara no responde.
    const esperar = async () => {
        const vencio = await new Promise((ok) => {
            const reloj = setTimeout(() => {
                avisar = null;
                ok(true);
            }, 40);
            avisar = () => {
                clearTimeout(reloj);
                avisar = null;
                ok(false);
            };
        });
        revisar();
        quieta = vencio ? quieta + 1 : 0;
        if (quieta > 125) throw deCamara('dejó de entregar cuadros');
    };
    // Los cuadros abiertos ocupan lugares contados del chip: se usan y se sueltan enseguida.
    const usarListos = async () => {
        while (listos.length) {
            const f = listos.shift(), t = f.timestamp / 1e6;
            quieta = 0;
            try {
                if (t >= desde - 1e-4 && t < hasta - 1e-4) {
                    usados++;
                    await usar(f, t);
                }
            } finally {
                f.close();
            }
        }
    };
    const conLaCamara = async (hacer) => {
        try {
            return await hacer();
        } catch (e) {
            throw deCamara(e);
        }
    };
    try {
        await conLaCamara(() => deco.configure({ ...config, optimizeForLatency: false }));
        for (; i < T.n && T.dts[i] < hasta && !error; i++) {
            const k = i;
            await conLaCamara(async () => deco.decode(new EncodedVideoChunk({ type: T.clave[k] ? 'key' : 'delta', timestamp: Math.round(T.t[k] * 1e6), duration: Math.round(T.dura[k] * 1e6), data: await leer(k) })));
            await usarListos();
            while (deco.decodeQueueSize > 6 && !error) {
                await esperar();
                await usarListos();
            }
        }
        if (!error) deco.flush().catch((e) => (error ??= e)).finally(() => {
            hecho = true;
            despertar();
        });
        while (!hecho && !error) {
            await esperar();
            await usarListos();
        }
        if (error) throw deCamara(error);
        await usarListos();
        if (usados < esperados - Math.max(3, Math.round(esperados * 0.02))) throw deCamara(`entregó ${usados} cuadros de ${esperados}`);
    } finally {
        for (const f of listos) f.close();
        try {
            deco.close();
        } catch {
            /* ya estaba cerrado */
        }
    }
}
// Lo mismo con un <video>, saltando de a un cuadro: más lento, pero anda con todo lo que el navegador reproduce.
// `primero`: desde qué cuadro de ese pedazo (para retomar un armado desde el medio).
async function pasarConVideo(archivo, desde, hasta, cps, usar, primero = 0) {
    const url = URL.createObjectURL(archivo);
    const v = Object.assign(document.createElement('video'), { src: url, muted: true, playsInline: true, preload: 'auto' });
    v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none';
    document.body.append(v);
    const cuando = (que, ms = 15000) => new Promise((ok, mal) => {
        const reloj = setTimeout(() => mal(new Error('El video no responde.')), ms);
        v.addEventListener(que, () => (clearTimeout(reloj), ok()), { once: true });
        v.addEventListener('error', () => (clearTimeout(reloj), mal(new Error('No se pudo abrir el video.'))), { once: true });
    });
    try {
        if (v.readyState < 2) await cuando('loadeddata');
        for (let k = primero; desde + k / cps < hasta - 1e-4; k++) {
            const t = desde + k / cps, salto = cuando('seeked');
            v.currentTime = Math.min(v.duration - 0.001, t + 0.0005);
            await salto;
            await usar(v, t);
        }
    } finally {
        v.remove();
        v.removeAttribute('src');
        v.load();
        URL.revokeObjectURL(url);
    }
}

// Dibuja un cuadro de la cámara llenando el lienzo (si no es vertical como él, se recorta de los costados), con su escala y
// lo que se corrió ({ z, x, y }: ver js/camara-cortes.js).
export function dibujarCamara(c, imagen, ancho, alto, giro = 0, { z = 1, x = 0, y = 0 } = {}) {
    const w = imagen.displayWidth ?? imagen.videoWidth, h = imagen.displayHeight ?? imagen.videoHeight;
    if (!w || !h) return;
    const [vw, vh] = giro % 2 ? [h, w] : [w, h];
    const k = Math.max(ancho / vw, alto / vh) * z;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.translate(ancho / 2 + x * ancho, alto / 2 + y * alto);
    c.rotate((giro * Math.PI) / 2);
    c.imageSmoothingQuality = 'high';
    c.drawImage(imagen, (-w * k) / 2, (-h * k) / 2, w * k, h * k);
    c.restore();
}

// ---------- Armar el terminado ----------
const SONIDO = 48000;
const CODECS = { chico: ['avc1.64002a', 'avc1.4d002a', 'avc1.42002a'], grande: ['avc1.640034', 'avc1.640033', 'avc1.4d0034'] };
// Cuánto pesa cada segundo del terminado, en bits: nunca menos que lo de siempre para ese tamaño y, si la cámara grabó con más,
// lo de la cámara y un poco más (volver a comprimir a lo justo se nota; y el HEVC del iPhone rinde más que el H.264 en que sale).
export function pesoPorSegundo(camara, grande, cps) {
    const base = (grande ? 45e6 : 16e6) * (cps > 40 ? 1.35 : 1), deCamara = (camara?.video?.bps ?? 0) * (/^hvc1/.test(camara?.video?.config.codec) ? 1.8 : 1.3);
    return Math.round(Math.max(base, Math.min(grande ? 90e6 : 45e6, deCamara)));
}
async function configSalida(camara, ancho, alto, cps) {
    if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null;
    const grande = ancho * alto > 1920 * 1088;
    for (const codec of grande ? CODECS.grande : CODECS.chico) {
        const config = { codec, width: ancho, height: alto, bitrate: pesoPorSegundo(camara, grande, cps), framerate: Math.max(1, Math.round(cps)), avc: { format: 'avc' }, latencyMode: 'quality' };
        try {
            if ((await VideoEncoder.isConfigSupported(config)).supported) return config;
        } catch {
            /* el que sigue */
        }
    }
    return null;
}
async function configDeSonido(canales) {
    for (const c of canales === 2 ? [2, 1] : [1]) {
        const config = { codec: 'mp4a.40.2', sampleRate: SONIDO, numberOfChannels: c, bitrate: c === 2 ? 192_000 : 128_000 };
        try {
            if (typeof AudioEncoder !== 'undefined' && (await AudioEncoder.isConfigSupported(config)).supported) return config;
        } catch {
            /* el que sigue */
        }
    }
    return null;
}
// El MP4 se arma en pedazos: los que ya están pasan a un Blob, que el navegador puede guardar en el disco. Al final se
// corrige el comienzo (dice cuánto pesa), que se deja a mano.
function destinoEnPedazos(StreamTarget) {
    const hechos = [];
    let primero = null, sueltos = [], pesan = 0, largo = 0;
    const juntar = () => {
        if (sueltos.length) hechos.push(new Blob(sueltos));
        sueltos = [];
        pesan = 0;
    };
    const target = new StreamTarget({
        onData: (datos, pos) => {
            if (pos === largo) {
                const copia = datos.slice();
                if (!primero) primero = copia;
                else {
                    sueltos.push(copia);
                    pesan += copia.length;
                    if (pesan > 8 << 20) juntar();
                }
                largo += copia.length;
            } else if (primero && pos + datos.length <= primero.length) primero.set(datos, pos);
            else throw new Error('Un pedazo del video quedó fuera de lugar.');
        }
    });
    return { target, archivo: (nombre) => (juntar(), new File([primero, ...hechos], nombre, { type: 'video/mp4' })) };
}
// Los dos sonidos juntos: el de la cámara y, encima, los efectos (`efectos`: { muestras, frecuencia, t }, en qué segundo del
// terminado arrancan). Se suma en el lugar, sin copiar el de la cámara (unos minutos en estéreo ya son muchos megas). Si la
// suma se pasa, se baja todo un poco: no satura. `volumen` es el de la cámara; si se subió algo a mano, en lugar de bajar todo
// se sujetan solo los picos (si no, subir el volumen no se notaría).
async function mezclar(camara, efectos, dura, volumen = 1, subido = volumen > 1) {
    const n = Math.max(1, Math.round(dura * SONIDO));
    if (!camara && !efectos) return null;
    const sale = camara ?? [new Float32Array(n)];
    if (volumen !== 1) for (const x of sale) for (let k = 0; k < x.length; k++) x[k] *= volumen;
    if (efectos && efectos.t < dura && -efectos.t < efectos.muestras.length / efectos.frecuencia) {
        const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
        const oac = new OAC(1, n, SONIDO), b = oac.createBuffer(1, efectos.muestras.length, efectos.frecuencia), f = oac.createBufferSource();
        b.copyToChannel(efectos.muestras, 0);
        f.buffer = b;
        f.connect(oac.destination);
        f.start(Math.max(0, efectos.t), Math.max(0, -efectos.t));
        const e = (await oac.startRendering()).getChannelData(0);
        for (const x of sale) for (let k = 0; k < x.length; k++) x[k] += e[k];
    }
    if (subido) return sujetar(sale);
    let tope = 0;
    for (const x of sale) for (const v of x) if (Math.abs(v) > tope) tope = Math.abs(v);
    if (tope > 0.98) for (const x of sale) for (let k = 0; k < x.length; k++) x[k] *= 0.98 / tope;
    return sale;
}
// Baja solo los picos que se pasan, de a poco: un instante antes (5 milésimas) y volviendo en un décimo de segundo.
export function sujetar(canales, tope = 0.97) {
    const B = 48, n = canales[0].length, m = Math.ceil(n / B), g = new Float32Array(m + 1).fill(1);
    for (const x of canales) for (let i = 0; i < m; i++) {
        let pico = 0;
        for (let k = i * B; k < Math.min(n, (i + 1) * B); k++) pico = Math.max(pico, Math.abs(x[k]));
        if (pico > tope) g[i] = Math.min(g[i], tope / pico);
    }
    for (let i = m - 1; i >= 0; i--) g[i] = Math.min(g[i], g[i + 1] + 0.2);
    for (let i = 1; i <= m; i++) g[i] = Math.min(g[i], g[i - 1] + 0.01);
    if (g.every((v) => v === 1)) return canales;
    // En el borde entre dos pedazos, el más bajo de los dos: en el medio nunca queda más alto que lo que hace falta.
    const borde = (i) => Math.min(g[i], g[Math.max(0, i - 1)]);
    for (const x of canales) for (let i = 0; i < m; i++) for (let a = borde(i), b = borde(i + 1), k = 0; k < B && i * B + k < n; k++) x[i * B + k] *= a + ((b - a) * k) / B;
    return canales;
}
export const MOTIVO = { NO_PUEDE: 'NO_PUEDE', CANCELADO: 'CANCELADO' };
// Para las pruebas: con `false`, los tramos no se dibujan de cero (como antes del 1/1/2027), para comprobar que sale lo mismo.
let limpiarTramos = true;
export const usarLimpieza = (si) => (limpiarTramos = Boolean(si));
const enBase64 = (bytes) => {
    let texto = '';
    for (const b of bytes) texto += String.fromCharCode(b);
    return btoa(texto);
};
const deBase64 = (texto) => Uint8Array.from(atob(texto), (c) => c.charCodeAt(0));
const falla = (codigo, texto) => Object.assign(new Error(texto), { codigo });
// El sonido del terminado. Sin efectos ni cortes y con su volumen, el de la cámara va copiado (`copia`); si no, se arma (`pcm`) y se
// comprime de nuevo (`conSonido`: cómo). `como`: si salió sin los efectos o mudo.
async function sonidoDelTerminado({ archivo, camara, partes, efectos, volumen, sujeta, dura }) {
    const comprime = await configDeSonido(2);
    const copia = (!efectos && partes.length === 1 && volumen === 1) || !comprime ? sonidoComoEsta(camara) : null;
    let deCamara = null;
    if (!copia) try {
        deCamara = camara?.sonido ? await sonidoDePartes(camara, partes, SONIDO, camara.sonido.cfg.canales >= 2 ? 2 : 1) : null;
        if (!camara?.sonido) {
            const todo = await leerAudioDeArchivo(archivo);
            const f = todo.frecuencia;
            const oac = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, Math.max(1, Math.round(dura * SONIDO)), SONIDO);
            let va = 0;
            for (const { desde, hasta } of partes) {
                const a = Math.round(desde * f), b = oac.createBuffer(1, Math.max(1, Math.round((hasta - desde) * f)), f), s = oac.createBufferSource();
                b.copyToChannel(todo.muestras.subarray(a, a + b.length), 0);
                s.buffer = b;
                s.connect(oac.destination);
                s.start(va);
                va += hasta - desde;
            }
            deCamara = [(await oac.startRendering()).getChannelData(0)];
        }
    } catch {
        deCamara = null; // un video sin sonido: van solo los efectos
    }
    const pcm = copia ? null : await mezclar(deCamara, efectos, dura, volumen, sujeta || volumen > 1);
    const conSonido = pcm && comprime ? await configDeSonido(pcm.length) : null;
    const como = { sinEfectos: Boolean((efectos || volumen !== 1) && !conSonido), mudo: !copia && !conSonido };
    return { copia, pcm, conSonido, como };
}
// Pone ese sonido en el archivo que se está armando. mal(error): si el compresor falla.
async function ponerSonido(muxer, { copia, pcm, conSonido }, partes, mal) {
    await copia?.copiar(muxer, partes);
    if (conSonido) {
        const ch = conSonido.numberOfChannels;
        const arreglar = (meta) => {
            if (!meta?.decoderConfig) return meta;
            const asc = configAAC(meta.decoderConfig.description);
            // Si no se encontró la de adentro, configAAC da la de un canal: con dos, 0x11 0x90.
            return { ...meta, decoderConfig: { ...meta.decoderConfig, description: ch === 2 && asc[0] === 0x11 && asc[1] === 0x88 ? new Uint8Array([0x11, 0x90]) : asc } };
        };
        const enc = new AudioEncoder({ output: (c, meta) => muxer.addAudioChunk(c, arreglar(meta)), error: mal });
        enc.configure(conSonido);
        const TROZO = 4800, n = pcm[0].length;
        for (let i = 0; i < n; i += TROZO) {
            const m = Math.min(TROZO, n - i), datos = new Float32Array(m * ch);
            for (let c = 0; c < ch; c++) datos.set(pcm[Math.min(c, pcm.length - 1)].subarray(i, i + m), c * m);
            const trozo = new AudioData({ format: 'f32-planar', sampleRate: SONIDO, numberOfFrames: m, numberOfChannels: ch, timestamp: Math.round((i / SONIDO) * 1e6), data: datos });
            enc.encode(trozo);
            trozo.close();
            while (enc.encodeQueueSize > 40) await cederTurno();
        }
        await enc.flush();
        enc.close();
    }
}
// Le cambia solo el sonido a un terminado (PF, 24/12/2026): la imagen queda como está, sin volver a comprimir un cuadro (js/mp4-sonido.js),
// y el sonido se arma igual que al armar el video entero. Tarda segundos. Devuelve { archivo, sinEfectos, mudo }.
//   terminado: el MP4 que salió de armarSobreCamara, con los mismos `partes`. Lo demás, como en armarSobreCamara.
export async function cambiarSonido({ terminado, archivo, camara, partes, efectos = null, volumen = 1, sujeta = false, nombre }) {
    const dura = partes.reduce((s, x) => s + x.hasta - x.desde, 0);
    const sonido = await sonidoDelTerminado({ archivo, camara, partes, efectos, volumen, sujeta, dura });
    const { copia, conSonido } = sonido;
    let pista = null; // un MP4 de solo sonido, en la memoria: un minuto pesa alrededor de 1 MB
    if (copia || conSonido) {
        const { Muxer, ArrayBufferTarget } = await import('./vendor/mp4-muxer.js');
        const target = new ArrayBufferTarget();
        const muxer = new Muxer({
            target, fastStart: false, firstTimestampBehavior: 'offset',
            audio: copia ? { codec: 'aac', sampleRate: copia.frecuencia, numberOfChannels: copia.canales } : { codec: 'aac', sampleRate: SONIDO, numberOfChannels: conSonido.numberOfChannels }
        });
        let error = null;
        await ponerSonido(muxer, sonido, partes, (e) => (error ??= e));
        if (error) throw error;
        muxer.finalize();
        pista = new Uint8Array(target.buffer);
    }
    const { conOtroSonido } = await import('./mp4-sonido.js');
    return { ...sonido.como, archivo: await conOtroSonido(terminado, pista, `${nombre}.mp4`) };
}
// Deja pasar un momento sin el freno de los relojes en las pestañas de atrás (ahí setTimeout va a uno por segundo): así, en la
// compu, el armado sigue a su ritmo con la ventana atrás o minimizada.
const cederTurno = () => new Promise((ok) => {
    const canal = new MessageChannel();
    canal.port1.onmessage = () => ok();
    canal.port2.postMessage(0);
});

// ¿El navegador pasó los niveles de la cámara al lienzo tal cual? Se compara la luz del cuadro con la del lienzo: si alguno los
// convierte a los de la pantalla (quedan más claros, como en `comoEnLaMac`), ya no van con la curva de la cámara.
async function quedaronIguales(imagen) {
    let f = null;
    try {
        f = new VideoFrame(imagen, { timestamp: 0 });
        if (!['NV12', 'I420'].includes(f.format)) return true;
        const { width: w, height: h } = f.visibleRect, datos = new Uint8Array(f.allocationSize()), [{ offset, stride }] = await f.copyTo(datos), completo = f.colorSpace?.fullRange;
        let n = 0, igual = 0, claro = 0, hay = 0;
        for (let y = 4; y < h; y += 9) for (let x = 4; x < w; x += 9, n++) {
            const v = datos[offset + y * stride + x], l = completo ? v : Math.max(0, Math.min(255, ((v - 16) * 255) / 219));
            igual += l;
            claro += comoEnLaMac(l);
        }
        const N = 96, c = Object.assign(document.createElement('canvas'), { width: N, height: N }).getContext('2d', { willReadFrequently: true });
        c.imageSmoothingQuality = 'high';
        c.drawImage(f, 0, 0, N, N);
        const d = c.getImageData(0, 0, N, N).data;
        for (let i = 0; i < d.length; i += 4) hay += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
        hay /= N * N;
        return Math.abs(hay - igual / n) <= Math.abs(hay - claro / n);
    } catch {
        return true;
    } finally {
        f?.close();
    }
}

// Arma el video terminado con los pedazos `partes` ([{ desde, hasta }], en segundos de la cámara), uno atrás del otro, en
// ancho × alto.
//   escala(t, i): cómo se ve la cámara en el segundo t del pedazo i ({ z, x, y }).
//   dibujar(ctx, t, i): pone la gráfica encima, en el segundo t de la cámara del pedazo i (la cámara ya está dibujada).
//   efectos: { muestras, frecuencia, t } (t, en qué segundo del terminado arrancan) o null.
//   volumen: el del sonido de la cámara (1, como se grabó). sujeta: los efectos se subieron, y se sujetan los picos.
//   color: la corrección de color de la cámara, de 0 a 100 (js/color-camara.js).
//   cortar(): true para cancelarlo. otroCamino: ir de a un cuadro con el <video>, aunque se pueda directo.
//   firmar(t, i, ya): la huella de lo que se le dibuja encima a ese cuadro, que vale de una sesión a otra (o null). Con ella,
//     el video sale con la lista de sus tramos (`tramos`), para armar de nuevo solo lo que cambió (js/tramos-video.js).
//   anterior: { archivo, tramos } del armado anterior de esta ronda: los tramos que no cambiaron se copian de ahí.
//   alPlanear({ armados, de }): avisa que va a armar solo lo que cambió (o null, si al final arma todo).
//   alEmpezarTramo(): justo antes de dibujar cada cuadro clave; ahí, quien dibuja deja lo suyo de cero (la capa de la gráfica).
//   alAvanzar(x, etapas, fase): con fase 'mirando', x es cuánto lleva de mirar qué cambió.
// Devuelve { archivo, forma ('directo' o 'de a un cuadro'), sinEfectos, mudo, etapas, tramos, parcial }.
//   parcial: null si se armó todo; si no, { armados, de (tramos), cuadros, deCuadros }.
export async function armarSobreCamara({ archivo, camara, partes, ancho, alto, dibujar, escala = () => undefined, efectos = null, volumen = 1, sujeta = false, color = 0, nombre, otroCamino = false, pausado = () => false, alAvanzar = () => {}, cortar = () => false, firmar = null, anterior = null, alPlanear = () => {}, alEmpezarTramo = () => {} }) {
    const dura = partes.reduce((s, x) => s + x.hasta - x.desde, 0);
    const cps = Math.max(10, Math.min(60, camara?.video?.cps ?? 30));
    const config = await configSalida(camara, ancho, alto, cps);
    if (!config) throw falla(MOTIVO.NO_PUEDE, 'no puede comprimir un video de ese tamaño');
    let despierto = await mantenerDespierto();
    // En qué se fue el tiempo, en milisegundos (para «Cuánto tardó»): leer la cámara, dibujarla, la gráfica, armar el cuadro y
    // dárselo al compresor, y esperar al compresor. Con el lienzo en el chip, el dibujo se termina de hacer al armar el cuadro.
    const etapas = {}, empezo = performance.now();
    const medido = () => ({ ...Object.fromEntries(Object.entries(etapas).filter(([q]) => q !== 'reloj').map(([q, v]) => [q, typeof v === 'number' ? Math.round(v) : v])), total: Math.round(performance.now() - empezo), cps: Math.round(cps * 100) / 100, ancho, alto });
    try {
        // El sonido, primero.
        const sonido = await sonidoDelTerminado({ archivo, camara, partes, efectos, volumen, sujeta, dura });
        etapas.sonido = performance.now() - empezo;
        const { copia, conSonido, como } = sonido;
        const corregir = color > 0 ? correctorDeLienzo(ancho, alto) : null;
        const { Muxer, StreamTarget } = await import('./vendor/mp4-muxer.js');

        // ---------- Armar de nuevo solo lo que cambió (js/tramos-video.js) ----------
        // La huella de un cuadro: cuál de la cámara es, cómo va encuadrado y lo que lleva encima. `ya`: se acaba de dibujar.
        const huellaDe = (t, i, ya) => {
            const encima = firmar?.(t, i, ya);
            if (encima === null || encima === undefined) return null;
            const e = escala(t, i);
            return `${Math.round(t * 1e6)}|${e ? `${e.z},${e.x},${e.y}` : ''}|${encima}`;
        };
        // Con qué se armó: si algo de esto es distinto, del armado anterior no se aprovecha nada. (`app`: la versión de la app.
        // Con otra versión puede haber cambiado cómo se dibuja la cámara, la corrección de color o una letra, y eso el espía
        // de la gráfica no lo ve: lo armado con otra versión se arma de nuevo entero, una vez.)
        const baseDe = (directo) => ({ v: 1, app: VERSION, camara: `${archivo.name}|${archivo.size}|${archivo.lastModified}`, ancho, alto, cps, color, como: directo ? 'directo' : 'de a un cuadro', giro: directo ? camara.video.giro : 0, config: JSON.stringify(config) });
        const CLAVES_BASE = ['v', 'app', 'camara', 'ancho', 'alto', 'cps', 'color', 'como', 'giro', 'config'];
        let mirando = 0; // lo que tardó en mirar qué cambió
        // Los segundos de la cámara de cada cuadro de una parte, como los va a entregar.
        const tiemposDe = (directo, { desde, hasta }) => {
            const ts = [];
            if (directo) {
                const { tabla: Tc } = camara.video;
                for (let q = 0; q < Tc.n; q++) {
                    const t = Math.round(Tc.t[q] * 1e6) / 1e6;
                    if (t >= desde - 1e-4 && t < hasta - 1e-4) ts.push(t);
                }
                ts.sort((a, b) => a - b);
            } else for (let q = 0; desde + q / cps < hasta - 1e-4; q++) ts.push(desde + q / cps);
            return ts;
        };
        // El plan: qué tramos del armado anterior se copian y cuáles se arman. null si no hay nada para aprovechar.
        const planear = async (directo) => {
            const viejo = anterior?.tramos;
            if (!hayTramos() || !firmar || !anterior?.archivo || viejo?.v !== 1 || !viejo.descripcion || !viejo.meta?.descripcion || !Array.isArray(viejo.tramos)) return null;
            // (Por qué no se pudo armar solo lo que cambió queda anotado, para «Reportar un problema»: `etapas.entero`.)
            const no = (porque) => {
                etapas.entero = porque;
                return null;
            };
            const base = baseDe(directo), otras = CLAVES_BASE.filter((q) => base[q] !== viejo[q]);
            if (otras.length) return no(`cambió ${otras.join(', ')}`);
            const empieza = performance.now();
            // El video anterior, por dentro: dónde está cada cuadro comprimido. Tienen que estar todos y en orden.
            const V = (await abrirCamara(anterior.archivo))?.video?.tabla;
            if (!V || V.n !== viejo.tramos.reduce((a, x) => a + x.n, 0)) return no('el video guardado no se pudo leer');
            for (let m = 0; m < V.n; m++) if (Math.abs(V.t[m] - V.dts[m]) > 1e-6) return no('el video guardado tiene los cuadros en otro orden');
            // La huella de cada cuadro que va a salir, mirando sin dibujar.
            const tiempos = partes.map((x) => tiemposDe(directo, x)), total = tiempos.reduce((a, x) => a + x.length, 0), H = [];
            let van = 0;
            for (const [i, ts] of tiempos.entries()) {
                H.push([]);
                for (const t of ts) {
                    H[i].push(huellaDe(t, i, false));
                    if (++van % 40 === 0) {
                        if (cortar()) throw falla(MOTIVO.CANCELADO, 'cancelado');
                        alAvanzar(van / total, null, 'mirando');
                        await cederTurno();
                    }
                }
            }
            const plan = planDeTramos({ partes, tiempos: (i) => tiempos[i], huella: (t, i, p) => H[i][p], cps, viejos: viejo.tramos });
            mirando = performance.now() - empieza;
            if (!plan.copiados) return no('cambió todo');
            if (plan.tramos.some((x) => x.viejo >= 0 && !V.clave[x.muestra])) return no('el video guardado no arranca donde dice su lista');
            const meta = { codec: viejo.meta.codec, codedWidth: viejo.meta.codedWidth, codedHeight: viejo.meta.codedHeight, description: deBase64(viejo.meta.descripcion), ...(viejo.meta.colorSpace ? { colorSpace: viejo.meta.colorSpace } : {}) };
            return { ...plan, viejo, V, leer: lectorDe(anterior.archivo, V), tiempos, meta, porTs: new Map(plan.tramos.map((x, g) => [x.ts[0], g])) };
        };

        const pasada = async (directo, plan = null) => {
            const destino = destinoEnPedazos(StreamTarget);
            const muxer = new Muxer({
                target: destino.target, fastStart: false, firstTimestampBehavior: 'offset',
                video: { codec: 'avc', width: ancho, height: alto },
                ...(copia ? { audio: { codec: 'aac', sampleRate: copia.frecuencia, numberOfChannels: copia.canales } }
                    : conSonido ? { audio: { codec: 'aac', sampleRate: SONIDO, numberOfChannels: conSonido.numberOfChannels } } : {})
            });
            let error = null;
            const mal = (e) => (error ??= e);
            await ponerSonido(muxer, sonido, partes, mal);
            let suCurva = plan ? Boolean(plan.viejo.curva) : false; // el terminado se muestra con la curva de luz de la cámara
            const anotados = new Map(); // de cada cuadro comprimido: [t de la cámara, ¿clave?, huella] (para la lista de tramos)
            let metaDelArchivo = null, hechos = 0, escritos = 0; // hechos: cuántos tramos del plan ya están en el archivo
            const lienzo = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(ancho, alto) : Object.assign(document.createElement('canvas'), { width: ancho, height: alto });
            const c = lienzo.getContext('2d', { alpha: false });
            let k = 0, ultimaClave = -Infinity, ultimo = 0, corte = false;
            Object.assign(etapas, { leer: 0, camara: 0, grafica: 0, cuadro: 0, huella: 0, espera: 0, pausa: 0, cuadros: 0, pegados: 0, mirar: mirando, retomadas: 0, motivos: [], reloj: performance.now() });

            // ---------- Para que no se pierda lo armado (PF, 31/12/2026) ----------
            // Lo comprimido va al archivo de a un grupo entero: desde un cuadro clave hasta el siguiente (hay uno cada 2 segundos y
            // en cada corte). Si el armado se interrumpe (el iPhone congela la página al salir de la app y al volver el compresor ya
            // no responde; el compresor o la cámara fallan; se quedan sin responder), se tira el grupo que estaba a medias, se abre
            // un compresor nuevo y se sigue desde ese cuadro clave: lo que ya estaba en el archivo, queda.
            let enc = null, grupo = [], firme = null, retomar = '', oculto = null, primera = plan ? deBase64(plan.viejo.descripcion) : null;
            const cuadros = new Map(); // cada cuadro que entró al compresor, por su tiempo: dónde retomar si abre un grupo
            const alArchivo = () => {
                for (const [trozo, meta] of grupo) {
                    // (Al copiar tramos, el archivo lleva la forma del anterior: la misma, la de su primer cuadro.)
                    muxer.addVideoChunk(trozo, plan && !escritos ? { ...meta, decoderConfig: plan.meta } : meta);
                    escritos++;
                }
                grupo = [];
            };
            const bytesDe = (d) => (d ? new Uint8Array(d.buffer ?? d, d.byteOffset ?? 0, d.byteLength).slice() : null);
            const nuevoCompresor = () => {
                const este = new VideoEncoder({
                    output: (trozo, meta) => {
                        if (este !== enc || error) return; // de un compresor que ya se dejó
                        // Un compresor nuevo tiene que comprimir de la misma forma que el primero: el archivo lleva una sola.
                        const forma = bytesDe(meta?.decoderConfig?.description);
                        if (forma && !primera) primera = forma;
                        else if (forma && (forma.length !== primera.length || forma.some((x, j) => x !== primera[j]))) return mal(Object.assign(new Error('El compresor nuevo comprime de otra forma.'), { deNuevo: true }));
                        const lugar = trozo.type === 'key' ? cuadros.get(trozo.timestamp) : null;
                        if (lugar) {
                            alArchivo(); // el grupo anterior quedó entero
                            firme = lugar;
                            if (plan) hechos = plan.porTs.get(trozo.timestamp) ?? hechos; // los tramos de antes de este ya están
                            for (const ts of cuadros.keys()) {
                                if (ts >= trozo.timestamp) break;
                                cuadros.delete(ts);
                            }
                        }
                        const ajustada = suCurva ? conCurvaDeCamara(conSuRango(meta)) : conSuRango(meta);
                        if (!metaDelArchivo && ajustada?.decoderConfig?.description) metaDelArchivo = ajustada.decoderConfig;
                        grupo.push([trozo, ajustada]);
                    },
                    error: (e) => este === enc && mal(e)
                });
                este.configure(config);
                return este;
            };
            const cerrar = () => {
                try {
                    enc?.close();
                } catch {
                    /* ya estaba cerrado */
                }
            };
            // Si la página estuvo tapada un rato y en ese rato no avanzó nada, estuvo congelada (el iPhone): al volver, los
            // cuadros que quedaron a medio camino no son de fiar, y se retoma desde el último grupo entero. En la compu, con la
            // pestaña atrás, el armado sigue andando y no se retoma nada.
            const alVer = () => {
                if (document.visibilityState === 'hidden') oculto = { cuando: Date.now(), k };
                else if (oculto) {
                    if (Date.now() - oculto.cuando > 1500 && k - oculto.k < 3) retomar ||= 'volvió de estar tapada';
                    oculto = null;
                }
            };
            const revisar = () => {
                if (cortar()) throw falla(MOTIVO.CANCELADO, 'cancelado');
                if (retomar) throw Object.assign(new Error(retomar), { seRetoma: true });
            };
            // Espera a que el compresor tenga lugar. Lo despierta el compresor mismo (así no depende de los relojes, que en una
            // pestaña de atrás van a uno por segundo); si en 6 segundos no se movió, no responde.
            const lugarEnElCompresor = async () => {
                let largo = enc.encodeQueueSize, desde = performance.now();
                while (enc.encodeQueueSize > 4 && !error) {
                    await new Promise((ok) => {
                        const fin = () => {
                            clearTimeout(reloj);
                            este.removeEventListener?.('dequeue', fin);
                            ok();
                        };
                        const este = enc, reloj = setTimeout(fin, 12);
                        este.addEventListener?.('dequeue', fin);
                    });
                    revisar();
                    if (enc.encodeQueueSize < largo) desde = performance.now();
                    largo = enc.encodeQueueSize;
                    if (performance.now() - desde > 6000) throw Object.assign(new Error('El compresor dejó de responder.'), { seRetoma: true });
                }
            };
            // `fijo` ({ ts, clave }): al armar solo lo que cambió, el momento y si es cuadro clave los dice el plan.
            const usar = async (imagen, t, desde, va, i, n, fijo = null) => {
                if (error) throw error;
                revisar();
                if (pausado()) {
                    // En pausa no se pide que la pantalla quede prendida: se puede bloquear el celular.
                    const t0 = performance.now();
                    await despierto?.release?.().catch(() => {});
                    while (pausado() && !cortar()) await new Promise((ok) => setTimeout(ok, 150));
                    despierto = await mantenerDespierto();
                    etapas.pausa += performance.now() - t0;
                    etapas.reloj = performance.now();
                    revisar();
                }
                if (!k && !plan) suCurva = !camara?.video?.hdr && !camara?.video?.srgb && (await quedaronIguales(imagen));
                const t0 = performance.now();
                etapas.leer += t0 - etapas.reloj; // desde que se entregó el cuadro anterior: leer el archivo y abrir el cuadro
                const ts = fijo ? fijo.ts : k ? Math.max(ultimo + 1, Math.round((va + t - desde) * 1e6)) : 0;
                const clave = fijo ? fijo.clave : corte || ts - ultimaClave >= 2e6; // en cada corte cambia toda la imagen
                corte = false;
                if (clave) {
                    ultimaClave = ts;
                    // Cada tramo se dibuja de cero: el lienzo y la capa de la gráfica, como recién hechos. Así lo que sale en un
                    // tramo depende solo de lo que se dibuja en él, y uno que no cambió se puede copiar del armado anterior.
                    if (limpiarTramos) {
                        lienzo.width = ancho;
                        alEmpezarTramo();
                    }
                }
                dibujarCamara(c, imagen, ancho, alto, directo ? camara.video.giro : 0, escala(t, i));
                corregir?.(c, color);
                const t1 = performance.now();
                dibujar(c, t, i);
                const t2 = performance.now();
                const cuadro = new VideoFrame(lienzo, { timestamp: ts, duration: Math.round(1e6 / cps) });
                if (firmar && !plan) {
                    const h0 = performance.now();
                    anotados.set(ts, [t, clave, huellaDe(t, i, true)]); // (para la lista de tramos: lo que tarda va contado en «cuadro»)
                    etapas.huella += performance.now() - h0;
                }
                cuadros.set(ts, { i, t, n, k, ultimo }); // cómo estaba todo justo antes de este cuadro
                try {
                    enc.encode(cuadro, { keyFrame: clave });
                } catch (e) {
                    throw Object.assign(new Error(`El compresor: ${String(e?.message ?? e)}`), { seRetoma: true, delCompresor: true }); // ya estaba cerrado
                } finally {
                    cuadro.close();
                }
                ultimo = ts;
                const t3 = performance.now();
                await lugarEnElCompresor();
                etapas.reloj = performance.now();
                etapas.camara += t1 - t0;
                etapas.grafica += t2 - t1;
                etapas.cuadro += t3 - t2;
                etapas.espera += etapas.reloj - t3;
                etapas.cuadros++;
                if (k++ % 4 === 0) {
                    alAvanzar(Math.min(1, fijo ? ts / 1e6 / dura : (va + t - desde) / dura), etapas); // (y en qué se va el tiempo, para notar si el aparato se frenó)
                    await cederTurno();
                }
            };
            // ---------- Con el plan: se copian los tramos que no cambiaron y se arman los demás ----------
            // Va de a un tramo, en orden. Los que se copian salen del video anterior tal cual (los mismos bytes), con su momento
            // nuevo. Los que se arman van de a corridas (seguidos y de la misma parte): se abre la cámara una vez, con cuadro
            // clave donde dice el plan, y al final el compresor termina lo suyo antes de seguir copiando. Si se interrumpe, se
            // retoma desde el primer tramo que todavía no está en el archivo (`hechos`).
            const esperarAlCompresor = async () => {
                let reloj = 0;
                try {
                    await Promise.race([enc.flush(), new Promise((_, no) => (reloj = setTimeout(() => no(Object.assign(new Error('El compresor no terminó.'), { seRetoma: true, delCompresor: true })), 20000)))]);
                } finally {
                    clearTimeout(reloj);
                }
                if (error) throw error;
                alArchivo();
            };
            const recorrerPlan = async () => {
                error = null;
                grupo = [];
                cuadros.clear();
                for (let g = hechos; g < plan.tramos.length;) {
                    const tr = plan.tramos[g];
                    if (tr.viejo >= 0) {
                        for (let q = 0; q < tr.n; q++) {
                            const m = tr.muestra + q, datos = (await plan.leer(m)).slice();
                            muxer.addVideoChunkRaw(datos, plan.V.clave[m] ? 'key' : 'delta', tr.ts[q], plan.durar, escritos ? undefined : { decoderConfig: plan.meta });
                            escritos++;
                        }
                        etapas.pegados += tr.n;
                        etapas.reloj = performance.now(); // (copiar no es «leer la cámara»: no se le cuenta al cuadro que sigue)
                        k += tr.n;
                        hechos = ++g;
                        revisar();
                        alAvanzar(Math.min(1, tr.ts.at(-1) / 1e6 / dura), etapas);
                        await cederTurno();
                        continue;
                    }
                    let fin = g;
                    while (fin + 1 < plan.tramos.length && plan.tramos[fin + 1].viejo < 0 && plan.tramos[fin + 1].i === tr.i) fin++;
                    const lista = [];
                    for (let x = g; x <= fin; x++) plan.tramos[x].ts.forEach((ts, q) => lista.push({ ts, clave: q === 0, t: plan.tiempos[tr.i][plan.tramos[x].p + q] }));
                    enc = nuevoCompresor();
                    let q = 0;
                    const este = (imagen, t) => {
                        const f = lista[q++];
                        if (!f || Math.abs(f.t - t) > 2e-5) throw Object.assign(new Error('La cámara entregó otro cuadro que el esperado.'), { deLaCamara: true });
                        return usar(imagen, t, 0, 0, tr.i, 0, f);
                    };
                    const hastaAca = lista.at(-1).t + 2e-4;
                    await (directo ? pasarCuadros(camara, lista[0].t, hastaAca, este, revisar) : pasarConVideo(archivo, partes[tr.i].desde, hastaAca, cps, este, tr.p));
                    if (q < lista.length) throw Object.assign(new Error(`La cámara entregó ${q} cuadros de ${lista.length}.`), { deLaCamara: true });
                    await esperarAlCompresor();
                    cerrar();
                    enc = null;
                    hechos = g = fin + 1;
                }
                if (!k) throw new Error('No salió ningún cuadro.');
            };
            // Una vuelta: desde el comienzo o desde el último grupo entero (`firme`), hasta el final.
            const recorrer = async () => {
                const p = firme;
                error = null;
                grupo = [];
                cuadros.clear();
                ({ k, ultimo } = p ?? { k: 0, ultimo: 0 });
                ultimaClave = -Infinity;
                enc = nuevoCompresor();
                let va = 0;
                for (const [i, { desde, hasta }] of partes.entries()) {
                    if (!p || i >= p.i) {
                        const sigue = p && i === p.i ? p : null;
                        let n = sigue ? sigue.n : 0;
                        const este = (imagen, t) => usar(imagen, t, desde, va, i, n++);
                        corte = true;
                        await (directo ? pasarCuadros(camara, sigue ? sigue.t : desde, hasta, este, revisar) : pasarConVideo(archivo, desde, hasta, cps, este, sigue ? sigue.n : 0));
                    }
                    va += hasta - desde;
                }
                if (!k) throw new Error('No salió ningún cuadro.');
                // El compresor termina lo que le queda. Si no responde, también se retoma.
                let reloj = 0;
                try {
                    await Promise.race([enc.flush(), new Promise((_, no) => (reloj = setTimeout(() => no(Object.assign(new Error('El compresor no terminó.'), { seRetoma: true, delCompresor: true })), 20000)))]);
                } finally {
                    clearTimeout(reloj);
                }
                if (error) throw error;
                alArchivo();
            };
            document.addEventListener('visibilitychange', alVer);
            try {
                for (let sinAvanzar = 0; ;) {
                    const antes = plan ? hechos : firme;
                    try {
                        await (plan ? recorrerPlan() : recorrer());
                        break;
                    } catch (e) {
                        const delCompresor = Boolean(error) || Boolean(e?.delCompresor);
                        cerrar();
                        // Se retoma lo que se puede retomar: falló el compresor o la cámara, alguno dejó de responder, o la página
                        // volvió de estar congelada. Tres veces seguidas sin avanzar nada, y se da por perdido, como antes.
                        sinAvanzar = (plan ? hechos : firme) !== antes ? 0 : sinAvanzar + 1;
                        if (e?.codigo === MOTIVO.CANCELADO || (error ?? e)?.deNuevo || !(delCompresor || e?.seRetoma || e?.deLaCamara) || sinAvanzar >= 3) {
                            e.comprimiendo = delCompresor; // falló al comprimir, no al abrir la cámara
                            if ((error ?? e)?.deNuevo) e.deNuevo = true;
                            throw e;
                        }
                        etapas.retomadas++;
                        if (etapas.motivos.length < 6) etapas.motivos.push(String((error ?? e)?.message ?? error ?? e).slice(0, 80));
                        retomar = '';
                        oculto = null;
                        await cederTurno();
                    }
                }
                muxer.finalize();
                alAvanzar(1);
                // La lista de tramos del video que salió, para la próxima vez.
                const forma = metaDelArchivo ?? plan?.meta ?? null;
                const lista = plan ? plan.tramos.map(({ t, n, f }) => ({ t, n, f })) : firmar ? tramosDe(anotados) : null;
                const tramos = lista && primera && forma?.description ? {
                    ...baseDe(directo), curva: suCurva, descripcion: enBase64(primera),
                    meta: plan ? plan.viejo.meta : { codec: forma.codec, codedWidth: forma.codedWidth, codedHeight: forma.codedHeight, descripcion: enBase64(new Uint8Array(forma.description.buffer ?? forma.description, forma.description.byteOffset ?? 0, forma.description.byteLength)), ...(forma.colorSpace ? { colorSpace: { primaries: forma.colorSpace.primaries, transfer: forma.colorSpace.transfer, matrix: forma.colorSpace.matrix, fullRange: forma.colorSpace.fullRange } } : {}) },
                    tramos: lista
                } : null;
                return { archivo: destino.archivo(`${nombre}.mp4`), tramos };
            } finally {
                document.removeEventListener('visibilitychange', alVer);
                cerrar();
            }
        };
        // Si un compresor nuevo comprime de otra forma que el primero (no debería), lo armado hasta ahí no sirve: de nuevo, una vez.
        const dosVeces = async (directo) => {
            try {
                return await pasada(directo);
            } catch (e) {
                if (!e?.deNuevo) throw e;
                console.warn('El armado empieza de nuevo: el compresor cambió su forma de comprimir.');
                return pasada(directo);
            }
        };
        // Primero, solo lo que cambió, si hay un armado anterior que sirva. Si eso no sale (y no es que lo cancelaron), se arma
        // todo, como siempre.
        const armar = async (directo) => {
            let plan = null;
            try {
                plan = await planear(directo);
            } catch (e) {
                if (e?.codigo === MOTIVO.CANCELADO) throw e;
                console.warn('No se pudo mirar qué cambió: se arma todo.', e);
                etapas.entero = `no se pudo mirar qué cambió (${String(e?.message ?? e).slice(0, 80)})`;
            }
            if (plan) {
                try {
                    alPlanear({ armados: plan.tramos.length - plan.copiados, de: plan.tramos.length });
                    return { ...(await pasada(directo, plan)), parcial: { armados: plan.tramos.length - plan.copiados, de: plan.tramos.length, cuadros: plan.cuadros - plan.cuadrosCopiados, deCuadros: plan.cuadros } };
                } catch (e) {
                    if (e?.codigo === MOTIVO.CANCELADO) throw e;
                    console.warn('No se pudo armar solo lo que cambió: se arma todo.', e);
                    etapas.entero = `por pedazos no salió (${String(e?.message ?? e).slice(0, 80)})`;
                    alPlanear(null);
                }
            }
            return { ...(await dosVeces(directo)), parcial: null };
        };
        if (!otroCamino && (await puedeAbrir(camara))) {
            try {
                return { ...como, ...(await armar(true)), forma: 'directo', etapas: medido() };
            } catch (e) {
                if (e.codigo === MOTIVO.CANCELADO) throw e;
                if (e.comprimiendo) throw falla(MOTIVO.NO_PUEDE, e.message);
                console.warn('La cámara no se pudo abrir directo; va de a un cuadro.', e);
            }
        }
        return { ...como, ...(await armar(false)), forma: 'de a un cuadro', etapas: medido() };
    } finally {
        despierto?.release?.().catch(() => {});
    }
}
