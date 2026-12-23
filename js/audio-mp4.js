// El audio de un video .mov o .mp4, sacado a mano (PF, 21/12/2026: un .mov del iPhone en HDR, con pistas de datos de
// la cámara, daba «No se pudo leer el audio»). Cuando el navegador no puede leer el archivo entero, se busca la pista
// de sonido AAC adentro del contenedor y se arma con ella un .aac (ADTS), que sí se lee: pesa menos de 1 MB.
//
//   aacDeMp4(datos) → { aac: Uint8Array, recorte, silencio } o null si no hay una pista AAC que se pueda sacar.
//     recorte: los segundos del principio del sonido que el video no muestra (el «priming» del AAC, que en el .mov
//              lo salta la lista de ediciones); silencio: los segundos sin sonido al principio del video, si hay.
//     Con eso, el sonido decodificado queda alineado con el video, igual que leyéndolo entero.

// Las piezas para leer el contenedor las usa también js/camara.js.
export const tipo = (v, i) => String.fromCharCode(v.getUint8(i), v.getUint8(i + 1), v.getUint8(i + 2), v.getUint8(i + 3));

// Las cajas que hay entre [desde, hasta): { tipo, ini (donde empieza lo de adentro), fin }.
export function cajas(v, desde, hasta) {
    const out = [];
    let i = desde;
    while (i + 8 <= hasta) {
        let largo = v.getUint32(i);
        let cab = 8;
        if (largo === 1) {
            largo = Number(v.getBigUint64(i + 8));
            cab = 16;
        } else if (largo === 0) largo = hasta - i;
        if (largo < cab || i + largo > hasta) break;
        out.push({ tipo: tipo(v, i + 4), ini: i + cab, fin: i + largo });
        i += largo;
    }
    return out;
}
export const hija = (v, caja, nombre) => (caja ? cajas(v, caja.ini, caja.fin).find((c) => c.tipo === nombre) : undefined);

// Busca una caja por su nombre en cualquier lugar de los bytes [desde, hasta) (para la «esds», que en los .mov viejos
// va adentro de otra caja «wave»).
export function buscarNombre(v, desde, hasta, nombre) {
    for (let i = desde; i + 8 <= hasta; i++) {
        if (tipo(v, i + 4) === nombre) {
            const largo = v.getUint32(i);
            if (largo >= 8 && i + largo <= hasta) return { ini: i + 8, fin: i + largo };
        }
    }
    return null;
}

// La AudioSpecificConfig de la «esds»: los descriptores 0x03 → 0x04 → 0x05.
export function configAac(v, esds) {
    let i = esds.ini + 4; // versión y flags
    const largoDesc = () => {
        let n = 0;
        for (let k = 0; k < 4; k++) {
            const b = v.getUint8(i++);
            n = (n << 7) | (b & 0x7f);
            if (!(b & 0x80)) break;
        }
        return n;
    };
    if (v.getUint8(i++) !== 0x03) return null;
    largoDesc();
    i += 2; // ES_ID
    const flags = v.getUint8(i++);
    if (flags & 0x80) i += 2;
    if (flags & 0x40) i += 1 + v.getUint8(i);
    if (flags & 0x20) i += 2;
    if (v.getUint8(i++) !== 0x04) return null;
    largoDesc();
    i += 13; // tipo de objeto, tipo de stream, buffer y bitrates
    if (v.getUint8(i++) !== 0x05) return null;
    const n = largoDesc();
    if (n < 2) return null;
    const b0 = v.getUint8(i), b1 = v.getUint8(i + 1);
    let objeto = b0 >> 3;
    let frec = ((b0 & 0x07) << 1) | (b1 >> 7);
    let canales = (b1 >> 3) & 0x0f;
    if (objeto === 31 || frec === 15) return null; // formas raras: que lo intente el navegador
    if (objeto === 5 || objeto === 29) objeto = 2; // HE-AAC: el núcleo es AAC-LC (el decodificador suma el resto)
    if (objeto < 1 || objeto > 4 || canales < 1 || canales > 7) return null;
    return { objeto, frec, canales };
}

export function aacDeMp4(datos) {
    const v = new DataView(datos instanceof ArrayBuffer ? datos : datos.buffer, datos.byteOffset ?? 0, datos.byteLength);
    const moov = cajas(v, 0, v.byteLength).find((c) => c.tipo === 'moov');
    if (!moov) return null;
    const mvhd = hija(v, moov, 'mvhd');
    const escalaPeli = mvhd ? v.getUint32(mvhd.ini + (v.getUint8(mvhd.ini) === 1 ? 20 : 12)) : 0;
    for (const trak of cajas(v, moov.ini, moov.fin).filter((c) => c.tipo === 'trak')) {
        const mdia = hija(v, trak, 'mdia');
        const hdlr = hija(v, mdia, 'hdlr');
        if (!hdlr || tipo(v, hdlr.ini + 8) !== 'soun') continue;
        const mdhd = hija(v, mdia, 'mdhd');
        const escala = mdhd ? v.getUint32(mdhd.ini + (v.getUint8(mdhd.ini) === 1 ? 20 : 12)) : 0;
        const stbl = hija(v, hija(v, mdia, 'minf'), 'stbl');
        const stsd = hija(v, stbl, 'stsd');
        if (!stsd || !escala) continue;
        const entrada = cajas(v, stsd.ini + 8, stsd.fin)[0];
        if (!entrada || entrada.tipo !== 'mp4a') continue;
        const esds = buscarNombre(v, entrada.ini + 28, entrada.fin, 'esds');
        const cfg = esds && configAac(v, esds);
        if (!cfg) continue;
        // Las muestras: sus tamaños (stsz), en qué bloque va cada una (stsc) y dónde empieza cada bloque (stco/co64).
        const stsz = hija(v, stbl, 'stsz'), stsc = hija(v, stbl, 'stsc');
        const stco = hija(v, stbl, 'stco') ?? hija(v, stbl, 'co64');
        if (!stsz || !stsc || !stco) continue;
        const fijo = v.getUint32(stsz.ini + 4), cuantas = v.getUint32(stsz.ini + 8);
        const tam = (k) => (fijo || v.getUint32(stsz.ini + 12 + 4 * k));
        const nBloques = v.getUint32(stco.ini + 4);
        const largo64 = hija(v, stbl, 'co64') && !hija(v, stbl, 'stco');
        const bloque = (k) => (largo64 ? Number(v.getBigUint64(stco.ini + 8 + 8 * k)) : v.getUint32(stco.ini + 8 + 4 * k));
        const nTramos = v.getUint32(stsc.ini + 4);
        const tramo = (k) => ({ primero: v.getUint32(stsc.ini + 8 + 12 * k) - 1, porBloque: v.getUint32(stsc.ini + 12 + 12 * k) });
        let total = 0;
        for (let k = 0; k < cuantas; k++) total += tam(k) + 7;
        const aac = new Uint8Array(total);
        const bytes = new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
        let s = 0, o = 0;
        for (let t = 0; t < nTramos && s < cuantas; t++) {
            const { primero, porBloque } = tramo(t);
            const ultimo = t + 1 < nTramos ? tramo(t + 1).primero : nBloques;
            for (let b = primero; b < ultimo && s < cuantas; b++) {
                let pos = bloque(b);
                for (let m = 0; m < porBloque && s < cuantas; m++, s++) {
                    const n = tam(s), largoMarco = n + 7;
                    if (pos + n > v.byteLength) return null;
                    // La cabecera ADTS de 7 bytes, sin CRC.
                    aac[o] = 0xff;
                    aac[o + 1] = 0xf1;
                    aac[o + 2] = ((cfg.objeto - 1) << 6) | (cfg.frec << 2) | (cfg.canales >> 2);
                    aac[o + 3] = ((cfg.canales & 3) << 6) | (largoMarco >> 11);
                    aac[o + 4] = (largoMarco >> 3) & 0xff;
                    aac[o + 5] = ((largoMarco & 7) << 5) | 0x1f;
                    aac[o + 6] = 0xfc;
                    aac.set(bytes.subarray(pos, pos + n), o + 7);
                    o += largoMarco;
                    pos += n;
                }
            }
        }
        if (s < cuantas) return null;
        // La lista de ediciones: un tramo vacío al principio es silencio; el primero con sonido dice desde dónde se oye.
        let recorte = 0, silencio = 0;
        const elst = hija(v, hija(v, trak, 'edts'), 'elst');
        if (elst) {
            const v1 = v.getUint8(elst.ini) === 1;
            const n = v.getUint32(elst.ini + 4);
            for (let k = 0, i = elst.ini + 8; k < n; k++, i += v1 ? 20 : 12) {
                const dura = v1 ? Number(v.getBigUint64(i)) : v.getUint32(i);
                const desde = v1 ? Number(v.getBigInt64(i + 8)) : v.getInt32(i + 4);
                if (desde === -1) silencio += escalaPeli ? dura / escalaPeli : 0;
                else {
                    recorte = desde / escala;
                    break;
                }
            }
        }
        return { aac, recorte, silencio };
    }
    return null;
}
