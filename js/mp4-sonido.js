// Cambiarle solo el sonido a un video ya armado (PF, 24/12/2026: «cambiar solo el sonido sin volver a armar el video»). Armar la
// imagen de nuevo tarda minutos; el sonido, segundos. Acá no se toca ni se vuelve a comprimir un solo cuadro: del MP4 terminado se
// llevan los cuadros tal cual están (los mismos bytes) y la descripción de su pista tal cual está, y se le pone al lado la pista de
// sonido nueva. Lo único que cambia de la pista de video es dónde quedó cada pedazo adentro del archivo.
//
//   conOtroSonido(terminado, pista, nombre) → File
//     terminado: el MP4 ya armado (un Blob; no se lee entero a la memoria: los cuadros van por referencia).
//     pista:     un MP4 de solo sonido (Uint8Array), o null para que salga sin sonido.
//
// El archivo sale así: «ftyp», un «mdat» con el sonido primero y después los cuadros, y el «moov» al final. Si el terminado no
// tiene la forma esperada (no es un MP4 común, o es de los que vienen en fragmentos), tira un error y no devuelve nada: quien llama
// arma el video de nuevo.

const nombreDe = (v, i) => String.fromCharCode(v.getUint8(i), v.getUint8(i + 1), v.getUint8(i + 2), v.getUint8(i + 3));
const falla = (texto) => new Error(`No se puede cambiar solo el sonido: ${texto}.`);

// Las cajas que hay en [desde, hasta) de unos bytes: { tipo, desde (donde empieza la caja), ini (lo de adentro), fin }.
function cajasEn(v, desde, hasta) {
    const out = [];
    let i = desde;
    while (i + 8 <= hasta) {
        let largo = v.getUint32(i), cab = 8;
        if (largo === 1) {
            if (i + 16 > hasta) break;
            largo = Number(v.getBigUint64(i + 8));
            cab = 16;
        } else if (largo === 0) largo = hasta - i;
        if (largo < cab || i + largo > hasta) throw falla('una caja del archivo está cortada');
        out.push({ tipo: nombreDe(v, i + 4), desde: i, ini: i + cab, fin: i + largo });
        i += largo;
    }
    return out;
}
const hija = (v, caja, ...camino) => camino.reduce((c, nombre) => c && cajasEn(v, c.ini, c.fin).find((x) => x.tipo === nombre), caja);

// Las cajas de arriba de todo de un archivo grande, leyendo solo el comienzo de cada una.
async function cajasDeArchivo(blob) {
    const out = [];
    let i = 0;
    while (i + 8 <= blob.size) {
        const v = new DataView(await blob.slice(i, Math.min(blob.size, i + 16)).arrayBuffer());
        let largo = v.getUint32(0), cab = 8;
        if (largo === 1) {
            if (v.byteLength < 16) break;
            largo = Number(v.getBigUint64(8));
            cab = 16;
        } else if (largo === 0) largo = blob.size - i;
        if (largo < cab || i + largo > blob.size) throw falla('el archivo está cortado');
        out.push({ tipo: nombreDe(v, 4), desde: i, ini: i + cab, fin: i + largo });
        i += largo;
    }
    return out;
}

// De una pista («trak»): de qué es, su número, cuánto dura y dónde está cada pedazo de sus datos en el archivo.
function leerPista(v, trak) {
    const hdlr = hija(v, trak, 'mdia', 'hdlr'), tkhd = hija(v, trak, 'tkhd'), stbl = hija(v, trak, 'mdia', 'minf', 'stbl');
    if (!hdlr || !tkhd || !stbl) throw falla('a una pista le falta su descripción');
    const larga = v.getUint8(tkhd.ini) === 1; // con fechas y duración de 8 bytes
    const stsz = hija(v, stbl, 'stsz'), stsc = hija(v, stbl, 'stsc'), stco = hija(v, stbl, 'stco'), co64 = hija(v, stbl, 'co64'), donde = stco ?? co64;
    if (!stsz || !stsc || !donde) throw falla('a una pista le faltan sus tablas');
    const fijo = v.getUint32(stsz.ini + 4), muestras = v.getUint32(stsz.ini + 8);
    const peso = (k) => (fijo ? fijo : v.getUint32(stsz.ini + 12 + k * 4));
    const grupos = v.getUint32(stsc.ini + 4), pedazos = v.getUint32(donde.ini + 4);
    const lugar = (k) => (stco ? v.getUint32(donde.ini + 8 + k * 4) : Number(v.getBigUint64(donde.ini + 8 + k * 8)));
    // Cuántas muestras trae cada pedazo: lo dice la tabla «stsc», de a tramos.
    const lista = [];
    let m = 0;
    for (let g = 0; g < grupos; g++) {
        const primero = v.getUint32(stsc.ini + 8 + g * 12) - 1, cuantas = v.getUint32(stsc.ini + 12 + g * 12);
        const ultimo = g + 1 < grupos ? v.getUint32(stsc.ini + 8 + (g + 1) * 12) - 1 : pedazos;
        for (let k = primero; k < ultimo; k++) {
            let largo = 0;
            for (let j = 0; j < cuantas; j++, m++) largo += peso(m);
            lista.push({ desde: lugar(k), largo });
        }
    }
    if (lista.length !== pedazos || m !== muestras) throw falla('las tablas de una pista no cierran');
    return {
        que: nombreDe(v, hdlr.ini + 8), trak, pedazos: lista,
        id: { en: tkhd.ini + (larga ? 20 : 12) },
        dura: { en: tkhd.ini + (larga ? 28 : 20), larga },
        lugares: { en: donde.ini + 8, largos: !stco }
    };
}
const leerNumero = (v, { en, larga }) => (larga ? Number(v.getBigUint64(en)) : v.getUint32(en));
function ponerNumero(v, { en, larga }, n) {
    if (larga) v.setBigUint64(en, BigInt(n));
    else if (n > 0xffffffff) throw falla('el video es demasiado largo');
    else v.setUint32(en, n);
}
// La «mvhd»: la escala de tiempo de la película, cuánto dura y el número de la pista que sigue (lo último de la caja).
function leerPelicula(v, mvhd) {
    const larga = v.getUint8(mvhd.ini) === 1;
    return { escala: v.getUint32(mvhd.ini + (larga ? 20 : 12)), dura: { en: mvhd.ini + (larga ? 24 : 16), larga }, sigue: mvhd.fin - 4 };
}

// Una copia de la pista con sus pedazos en otro lugar: `lugares`, dónde queda cada uno en el archivo nuevo.
function pistaMudada(v, p, lugares) {
    const copia = new Uint8Array(v.buffer.slice(v.byteOffset + p.trak.desde, v.byteOffset + p.trak.fin)), w = new DataView(copia.buffer);
    const en = p.lugares.en - p.trak.desde;
    lugares.forEach((n, k) => {
        if (p.lugares.largos) w.setBigUint64(en + k * 8, BigInt(n));
        else if (n > 0xffffffff) throw falla('el video pesa demasiado');
        else w.setUint32(en + k * 4, n);
    });
    return { copia, w, de: (campo) => ({ ...campo, en: campo.en - p.trak.desde }) };
}

export async function conOtroSonido(terminado, pista, nombre) {
    const arriba = await cajasDeArchivo(terminado);
    const ftyp = arriba.find((c) => c.tipo === 'ftyp'), moov = arriba.find((c) => c.tipo === 'moov');
    if (!ftyp || !moov || arriba.some((c) => c.tipo === 'moof')) throw falla('no es un MP4 de los que arma PF Cancha');
    const v = new DataView(await terminado.slice(moov.desde, moov.fin).arrayBuffer());
    const adentro = cajasEn(v, moov.ini - moov.desde, moov.fin - moov.desde);
    const mvhd = adentro.find((c) => c.tipo === 'mvhd');
    if (!mvhd || adentro.some((c) => c.tipo === 'mvex')) throw falla('no es un MP4 de los que arma PF Cancha');
    const peli = leerPelicula(v, mvhd);
    // Quedan todas las pistas menos las de sonido. Cada una, con sus datos por referencia y en el mismo orden.
    const quedan = adentro.filter((c) => c.tipo === 'trak').map((c) => leerPista(v, c)).filter((p) => p.que !== 'soun');
    if (!quedan.some((p) => p.que === 'vide')) throw falla('no tiene pista de video');
    for (const p of quedan) for (const x of p.pedazos) if (x.desde < 0 || x.desde + x.largo > terminado.size) throw falla('un cuadro apunta afuera del archivo');

    // El sonido nuevo: su pista y sus datos, del MP4 de solo sonido.
    let sonido = null;
    if (pista) {
        const s = new DataView(pista.buffer, pista.byteOffset, pista.byteLength), cajas = cajasEn(s, 0, pista.byteLength);
        const smoov = cajas.find((c) => c.tipo === 'moov'), smdat = cajas.filter((c) => c.tipo === 'mdat');
        const smvhd = smoov && hija(s, smoov, 'mvhd'), straks = smoov ? cajasEn(s, smoov.ini, smoov.fin).filter((c) => c.tipo === 'trak') : [];
        if (!smvhd || smdat.length !== 1 || straks.length !== 1) throw falla('la pista de sonido no salió bien');
        const p = leerPista(s, straks[0]);
        if (p.que !== 'soun' || leerPelicula(s, smvhd).escala !== peli.escala) throw falla('la pista de sonido no salió bien');
        for (const x of p.pedazos) if (x.desde < smdat[0].ini || x.desde + x.largo > smdat[0].fin) throw falla('la pista de sonido no salió bien');
        sonido = { s, p, datos: pista.subarray(smdat[0].ini, smdat[0].fin), corre: smdat[0].ini };
    }

    // El archivo nuevo: «ftyp», «mdat» (el sonido y después los cuadros) y «moov».
    const cabeza = ftyp.fin - ftyp.desde + 16; // el «mdat» va con el largo de 8 bytes
    let va = cabeza + (sonido?.datos.length ?? 0);
    const partes = []; // del terminado, lo que va: los pedazos pegados se llevan juntos
    const mudadas = quedan.map((p) => {
        const lugares = p.pedazos.map((x) => {
            const ultima = partes.at(-1);
            if (ultima && ultima.hasta === x.desde) ultima.hasta += x.largo;
            else partes.push({ desde: x.desde, hasta: x.desde + x.largo });
            va += x.largo;
            return va - x.largo;
        });
        return { p, ...pistaMudada(v, p, lugares) };
    });
    let numero = 0, dura = 0;
    for (const m of mudadas) {
        numero = Math.max(numero, m.w.getUint32(m.de(m.p.id).en));
        dura = Math.max(dura, leerNumero(m.w, m.de(m.p.dura)));
    }
    let suPista = null;
    if (sonido) {
        const m = pistaMudada(sonido.s, sonido.p, sonido.p.pedazos.map((x) => x.desde - sonido.corre + cabeza));
        m.w.setUint32(m.de(sonido.p.id).en, numero + 1);
        numero += 1;
        dura = Math.max(dura, leerNumero(m.w, m.de(sonido.p.dura)));
        suPista = m.copia;
    }
    const pelicula = new Uint8Array(v.buffer.slice(v.byteOffset + mvhd.desde, v.byteOffset + mvhd.fin)), wp = new DataView(pelicula.buffer);
    ponerNumero(wp, { ...peli.dura, en: peli.dura.en - mvhd.desde }, dura);
    wp.setUint32(peli.sigue - mvhd.desde, numero + 1);
    // Lo de adentro del «moov», en su orden: la película, cada pista que queda con sus lugares nuevos, lo demás tal cual, y el sonido.
    const piezas = [];
    for (const c of adentro) {
        if (c.tipo === 'mvhd') piezas.push(pelicula);
        else if (c.tipo === 'trak') {
            const m = mudadas.find((x) => x.p.trak === c);
            if (m) piezas.push(m.copia);
        } else piezas.push(new Uint8Array(v.buffer.slice(v.byteOffset + c.desde, v.byteOffset + c.fin)));
    }
    if (suPista) piezas.push(suPista);
    const largoMoov = 8 + piezas.reduce((n, x) => n + x.length, 0);
    if (largoMoov > 0xffffffff) throw falla('el video es demasiado largo');
    const cabMoov = new Uint8Array(8), cabMdat = new Uint8Array(16);
    new DataView(cabMoov.buffer).setUint32(0, largoMoov);
    cabMoov.set([0x6d, 0x6f, 0x6f, 0x76], 4); // «moov»
    const wm = new DataView(cabMdat.buffer);
    wm.setUint32(0, 1);
    cabMdat.set([0x6d, 0x64, 0x61, 0x74], 4); // «mdat»
    wm.setBigUint64(8, BigInt(va - (ftyp.fin - ftyp.desde)));
    return new File([
        terminado.slice(ftyp.desde, ftyp.fin), cabMdat, ...(sonido ? [sonido.datos] : []),
        ...partes.map((x) => terminado.slice(x.desde, x.hasta)), cabMoov, ...piezas
    ], nombre, { type: 'video/mp4' });
}
