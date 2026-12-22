// Un PNG más chico con los mismos píxeles (PF, 22/12/2026). El navegador guarda los PNG con la compresión más rápida, que
// es la que más ocupa: acá se abre lo comprimido y se vuelve a comprimir mejor (entre 25 y 45 % menos). No se toca la
// imagen: ni se decodifica ni se vuelve a dibujar.
//
// Trabaja en segundo plano (varios a la vez) para no frenar el armado del video: obreros() los prende y da
// { achicar(blob) → Blob, cerrar() }. Si algo falla o este navegador no puede, devuelve el PNG que recibió.

const CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        t[n] = c >>> 0;
    }
    return t;
})();
function crc(...partes) {
    let c = 0xffffffff;
    for (const p of partes) for (let k = 0; k < p.length; k++) c = CRC[(c ^ p[k]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
}
const u32 = (v) => new Uint8Array([v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]);
const IDAT = new Uint8Array([73, 68, 65, 84]);

export async function achicarPng(blob) {
    if (typeof CompressionStream === 'undefined' || typeof DecompressionStream === 'undefined') return blob;
    const b = new Uint8Array(await blob.arrayBuffer());
    const v = new DataView(b.buffer);
    const antes = [b.subarray(0, 8)], datos = [], despues = [];
    for (let i = 8; i < b.length;) {
        const largo = v.getUint32(i), fin = i + 12 + largo;
        if (v.getUint32(i + 4) === 0x49444154) datos.push(b.subarray(i + 8, i + 8 + largo)); // IDAT
        else (datos.length ? despues : antes).push(b.subarray(i, fin));
        i = fin;
    }
    if (!datos.length) return blob;
    const flujo = new Blob(datos).stream().pipeThrough(new DecompressionStream('deflate')).pipeThrough(new CompressionStream('deflate'));
    const z = new Uint8Array(await new Response(flujo).arrayBuffer());
    const chico = new Blob([...antes, u32(z.length), IDAT, z, u32(crc(IDAT, z)), ...despues], { type: 'image/png' });
    return chico.size < blob.size ? chico : blob;
}

export function obreros() {
    const cuantos = Math.max(2, Math.min(6, (navigator.hardwareConcurrency || 4) - 2));
    const pedidos = new Map();
    let turno = 0;
    // Si uno falla, lo que tenía pendiente queda como estaba.
    const soltar = (quien) => pedidos.forEach((p, n) => {
        if (p.quien !== quien) return;
        pedidos.delete(n);
        p.ok(p.blob);
    });
    const lista = [];
    try {
        for (let k = 0; k < cuantos; k++) {
            const o = { w: new Worker(new URL('./png-chico.js', import.meta.url), { type: 'module' }), vivo: true };
            o.w.onmessage = ({ data }) => {
                const p = pedidos.get(data.n);
                pedidos.delete(data.n);
                p?.ok(data.blob ?? p.blob);
            };
            o.w.onerror = () => {
                o.vivo = false;
                soltar(o);
            };
            lista.push(o);
        }
    } catch {
        /* sin segundo plano: salen como los da el navegador */
    }
    return {
        cuantos: lista.length,
        achicar(blob) {
            const vivos = lista.filter((o) => o.vivo);
            if (!vivos.length) return Promise.resolve(blob);
            const n = turno++, quien = vivos[n % vivos.length];
            return new Promise((ok) => {
                pedidos.set(n, { ok, blob, quien });
                quien.w.postMessage({ n, blob });
            });
        },
        cerrar() {
            for (const o of lista) o.w.terminate();
        }
    };
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
    self.onmessage = async ({ data }) => {
        let blob = null;
        try {
            blob = await achicarPng(data.blob);
        } catch {
            /* va el que mandaron */
        }
        self.postMessage({ n: data.n, blob });
    };
}
