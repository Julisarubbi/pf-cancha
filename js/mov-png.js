// Video transparente para CapCut de la Mac: un .mov (QuickTime) con cada cuadro guardado como PNG con transparencia
// (codec «png », como lo arma ffmpeg) y, si hay, el audio en PCM de 16 bits (para Sincronizar con la cámara).
// CapCut de la Mac respeta la transparencia de este formato (ProRes 4444 y WebM con transparencia salen con fondo negro;
// probado por PF el 14/12/2026). En CapCut del iPhone no se puede abrir: para el celular queda el fondo magenta.
//
// armarMovPng({ cuadros, ancho, alto, fps, audio }) → Blob
//   cuadros: [Blob] un PNG por cuadro, en orden; los repetidos seguidos, el mismo Blob: ocupan una sola vez. audio: { muestras: Int16Array (una pista), frecuencia } o nada.
// El archivo se arma con los Blob de los cuadros tal cual (no se copian a la memoria): solo las cajas del principio y
// del final se escriben acá.

const texto4 = (s) => [...s].map((c) => c.charCodeAt(0));

// Una caja de QuickTime: 4 bytes de tamaño, 4 de tipo y el contenido.
function caja(tipo, ...partes) {
    const cuerpo = partes.flat(Infinity);
    const n = 8 + cuerpo.length;
    return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255, ...texto4(tipo), ...cuerpo];
}
const u8 = (v) => [v & 255];
const u16 = (v) => [(v >>> 8) & 255, v & 255];
const u32 = (v) => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
const u64 = (v) => [...u32(Math.floor(v / 2 ** 32)), ...u32(v >>> 0)];
const fijo16 = (v) => u32(Math.round(v * 65536)); // 16.16
const ceros = (n) => new Array(n).fill(0);
const MATRIZ = [...u32(0x10000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x10000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x40000000)];

function tkhd(id, duracion, ancho, alto, volumen) {
    return caja('tkhd', u8(0), [0, 0, 0x0f], u32(0), u32(0), u32(id), u32(0), u32(duracion), ceros(8), u16(0), u16(0),
        u16(volumen ? 0x100 : 0), u16(0), MATRIZ, fijo16(ancho), fijo16(alto));
}
const mdhd = (escala, duracion) => caja('mdhd', u32(0), u32(0), u32(0), u32(escala), u32(duracion), u16(0), u16(0));
// hdlr al estilo QuickTime: «mhlr» para el medio, «dhlr» para los datos.
const hdlr = (componente, subtipo, nombre) => caja('hdlr', u32(0), texto4(componente), texto4(subtipo), u32(0), u32(0), u32(0), u8(nombre.length), texto4(nombre));
const dinf = () => caja('dinf', caja('dref', u32(0), u32(1), caja('alis', u32(1))));
function tablaOffsets(offsets) {
    const grande = offsets.some((o) => o > 0xffffffff);
    return grande ? caja('co64', u32(0), u32(offsets.length), offsets.map(u64)) : caja('stco', u32(0), u32(offsets.length), offsets.map(u32));
}

function pistaVideo({ id, cuadros, tamanos, offsets, ancho, alto, fps, duracionPelicula }) {
    const nombre = 'PNG';
    const stsd = caja('stsd', u32(0), u32(1), caja('png ',
        ceros(6), u16(1), // reservado, índice de datos
        u16(0), u16(0), texto4('appl'), u32(0), u32(512), // versión, revisión, fabricante, calidad temporal y espacial
        u16(ancho), u16(alto), fijo16(72), fijo16(72), u32(0), u16(1),
        u8(nombre.length), texto4(nombre), ceros(31 - nombre.length), // nombre del compresor (32 bytes)
        u16(32), u16(0xffff))); // 32 bits: con transparencia; sin tabla de colores
    const stbl = caja('stbl', stsd,
        caja('stts', u32(0), u32(1), u32(cuadros), u32(1)),
        caja('stsc', u32(0), u32(1), u32(1), u32(1), u32(1)),
        caja('stsz', u32(0), u32(0), u32(cuadros), tamanos.map(u32)),
        tablaOffsets(offsets));
    const minf = caja('minf', caja('vmhd', u32(1), u16(0x40), u16(0x8000), u16(0x8000), u16(0x8000)), hdlr('dhlr', 'alis', 'Data'), dinf(), stbl);
    return caja('trak', tkhd(id, duracionPelicula, ancho, alto, false),
        caja('mdia', mdhd(fps, cuadros), hdlr('mhlr', 'vide', 'Video'), minf));
}

function pistaAudio({ id, muestras, frecuencia, offset, duracionPelicula }) {
    const stsd = caja('stsd', u32(0), u32(1), caja('sowt',
        ceros(6), u16(1), u16(0), u16(0), u32(0), // versión 0
        u16(1), u16(16), u16(0), u16(0), fijo16(frecuencia))); // una pista, 16 bits
    const stbl = caja('stbl', stsd,
        caja('stts', u32(0), u32(1), u32(muestras), u32(1)),
        caja('stsc', u32(0), u32(1), u32(1), u32(muestras), u32(1)),
        caja('stsz', u32(0), u32(2), u32(muestras)),
        tablaOffsets([offset]));
    const minf = caja('minf', caja('smhd', u32(0), u16(0), u16(0)), hdlr('dhlr', 'alis', 'Data'), dinf(), stbl);
    return caja('trak', tkhd(id, duracionPelicula, 0, 0, true),
        caja('mdia', mdhd(frecuencia, muestras), hdlr('mhlr', 'soun', 'Sound'), minf));
}

export function armarMovPng({ cuadros, ancho, alto, fps = 60, audio = null }) {
    const ftyp = new Uint8Array(caja('ftyp', texto4('qt  '), u32(0x20050300), texto4('qt  ')));
    const tamanos = cuadros.map((b) => b.size);
    // Un cuadro igual al anterior es el mismo Blob: se guarda una sola vez y el índice apunta de nuevo a ese lugar.
    const unicos = cuadros.filter((b, k) => k === 0 || b !== cuadros[k - 1]);
    const pcm = audio ? new Uint8Array(audio.muestras.buffer, audio.muestras.byteOffset, audio.muestras.byteLength) : null;
    const datos = unicos.reduce((a, b) => a + b.size, 0) + (pcm ? pcm.length : 0);
    // mdat con tamaño de 64 bits (puede pasar los 4 GB).
    const cabeza = new Uint8Array([...u32(1), ...texto4('mdat'), ...u64(16 + datos)]);
    const inicio = ftyp.length + cabeza.length;
    const offsets = [];
    let o = inicio;
    cuadros.forEach((b, k) => {
        if (k > 0 && b === cuadros[k - 1]) return offsets.push(offsets[k - 1]);
        offsets.push(o);
        o += b.size;
    });
    const escala = 1000;
    const duracionPelicula = Math.round((cuadros.length / fps) * escala);
    const pistas = [pistaVideo({ id: 1, cuadros: cuadros.length, tamanos, offsets, ancho, alto, fps, duracionPelicula })];
    if (pcm) pistas.push(pistaAudio({ id: 2, muestras: audio.muestras.length, frecuencia: audio.frecuencia, offset: o, duracionPelicula }));
    const mvhd = caja('mvhd', u32(0), u32(0), u32(0), u32(escala), u32(duracionPelicula), fijo16(1), u16(0x100), ceros(10),
        MATRIZ, ceros(24), u32(pistas.length + 1));
    const moov = new Uint8Array(caja('moov', mvhd, ...pistas));
    return new Blob([ftyp, cabeza, ...unicos, ...(pcm ? [pcm] : []), moov], { type: 'video/quicktime' });
}
