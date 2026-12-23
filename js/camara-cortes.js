// Los cortes del video de la cámara (PF, 23/12/2026: «sigo sin poder agrandar la escala, cortar, dividir»). Solo las cuentas:
// la pantalla está en js/camara-pantalla.js y el que arma el video, en js/camara.js.
//
// El video se parte en pedazos seguidos, sin huecos: [{ desde, hasta, fuera?, z?, x?, y?, suave? }], en segundos de la cámara.
//   fuera: ese pedazo no sale (no se borra: se puede volver a poner).
//   z: la escala de la cámara (1, entera). x, y: cuánto se corre, en partes del ancho y del alto del cuadro.
//   enc: con qué encuadre se puso ('abierto' o 'cerca'), para mostrarlo.
//   suave: llega a esa escala de a poco, desde la del pedazo anterior; si no, de golpe.
// Ninguna de estas funciones cambia la lista que recibe: devuelven otra (o la misma, si no había nada para hacer).

export const MINIMO = 0.1; // lo más corto que puede ser un pedazo
export const ESCALA = { min: 1, max: 3 };
export const SUAVE = 0.6; // segundos que tarda en llegar, si es de a poco

// Los dos encuadres que se van turnando (PF, 23/12/2026, como los arma en CapCut): el abierto, los dos en cuadro, y cerca del que
// habla. Cada uno arranca con el último que se usó.
export const ENCUADRES = { abierto: { z: 1, x: 0, y: 0 }, cerca: { z: 1.8, x: 0, y: 0 } };
export const turnar = (tramos, encuadres) => {
    let n = 0;
    return tramos.map((x) => (x.fuera ? x : { ...x, ...encuadres[n % 2 ? 'cerca' : 'abierto'], enc: n++ % 2 ? 'cerca' : 'abierto' }));
};

export const entero = (dura) => [{ desde: 0, hasta: dura }];
const numero = (v, si) => (Number.isFinite(v) ? v : si);
// Una lista guardada (o de otro video), puesta en regla: seguida, de punta a punta y con algo que salga.
export function enRegla(tramos, dura) {
    const lista = (Array.isArray(tramos) ? tramos : []).filter((x) => Number.isFinite(x?.desde) && Number.isFinite(x?.hasta) && x.desde < dura - 0.001).sort((a, b) => a.desde - b.desde);
    if (!lista.length) return entero(dura);
    const out = lista.map((x, i) => {
        const p = { desde: i ? x.desde : 0, hasta: i + 1 < lista.length ? lista[i + 1].desde : dura };
        if (x.fuera) p.fuera = true;
        const z = Math.max(ESCALA.min, Math.min(ESCALA.max, numero(x.z, 1)));
        if (z !== 1) p.z = z;
        if (numero(x.x, 0)) p.x = x.x;
        if (numero(x.y, 0)) p.y = x.y;
        if (x.enc in ENCUADRES) p.enc = x.enc;
        if (x.suave) p.suave = true;
        return p;
    });
    return out.some((x) => !x.fuera) ? out : entero(dura);
}
// El que se ve en el segundo t (en el corte justo, el que empieza ahí).
export function cualEs(tramos, t) {
    let i = tramos.length - 1;
    while (i > 0 && t < tramos[i].desde - 1e-4) i--;
    return i;
}
export function dividir(tramos, t) {
    const i = cualEs(tramos, t), p = tramos[i];
    if (t - p.desde < MINIMO || p.hasta - t < MINIMO) return tramos;
    const { suave, ...igual } = p; // la segunda parte sigue como venía: no vuelve a acercarse
    return [...tramos.slice(0, i), { ...p, hasta: t }, { ...igual, desde: t }, ...tramos.slice(i + 1)];
}
export const cambiar = (tramos, i, cambios) => tramos.map((x, k) => (k === i ? { ...x, ...cambios } : x));
export const cuantosSalen = (tramos) => tramos.filter((x) => !x.fuera).length;
export function sacar(tramos, i) {
    return tramos[i].fuera || cuantosSalen(tramos) < 2 ? tramos : cambiar(tramos, i, { fuera: true });
}
export const volverAPoner = (tramos, i) => cambiar(tramos, i, { fuera: undefined });
// Saca la división de adelante del pedazo i: queda uno solo, como era el anterior.
export function juntar(tramos, i) {
    if (!i || !tramos[i]) return tramos;
    const junto = { ...tramos[i - 1], hasta: tramos[i].hasta };
    if (!tramos[i].fuera) delete junto.fuera; // si uno de los dos sale, sale todo: no se pierde nada sin querer
    return [...tramos.slice(0, i - 1), junto, ...tramos.slice(i + 1)];
}
// «Empieza acá» y «Termina acá»: lo de antes (o lo de después) queda afuera.
export function empezarEn(tramos, t) {
    const T = dividir(tramos, t), i = cualEs(T, t);
    const out = T.map((x, k) => (k < i ? { ...x, fuera: true } : k === i ? { ...x, fuera: undefined } : x));
    return out;
}
export function terminarEn(tramos, t) {
    const T = dividir(tramos, t), i = Math.max(1, cualEs(T, t));
    if (T.length === 1) return T;
    return T.map((x, k) => (k >= i ? { ...x, fuera: true } : k === i - 1 ? { ...x, fuera: undefined } : x));
}
// «Borrar a la izquierda» y «Borrar a la derecha», como en CapCut (Q y W): del pedazo donde está el cursor, lo de un lado.
export function borrarLado(tramos, t, derecha) {
    const T = dividir(tramos, t);
    if (T === tramos) return tramos; // en la punta del pedazo no hay nada para borrar
    const i = cualEs(T, t);
    return T[i].fuera ? tramos : cambiar(T, derecha ? i : i - 1, { fuera: true });
}
// Corre la división que está adelante del pedazo i.
export function moverCorte(tramos, i, t) {
    if (!i || !tramos[i]) return tramos;
    const v = Math.max(tramos[i - 1].desde + MINIMO, Math.min(tramos[i].hasta - MINIMO, t));
    return tramos.map((x, k) => (k === i - 1 ? { ...x, hasta: v } : k === i ? { ...x, desde: v } : x));
}
// Lo que sale, sin contar las divisiones que no cortan nada: [{ desde, hasta }].
export function loQueSale(tramos) {
    const out = [];
    for (const { desde, hasta, fuera } of tramos) {
        if (fuera) continue;
        if (out.length && Math.abs(out.at(-1).hasta - desde) < 1e-6) out.at(-1).hasta = hasta;
        else out.push({ desde, hasta });
    }
    return out;
}
export const cuantoDura = (partes) => partes.reduce((s, x) => s + x.hasta - x.desde, 0);
// En qué segundos del terminado cae el segundo t de la cámara: ninguno si ese pedazo no sale, dos si también es el gancho.
export function enElTerminado(partes, t) {
    let va = 0;
    const out = [];
    for (const { desde, hasta } of partes) {
        if (t >= desde - 1e-6 && t < hasta) out.push(va + Math.max(0, t - desde));
        va += hasta - desde;
    }
    return out;
}

// ---------- La escala ----------
// Lo que se puede correr sin que se vea el borde. `sobra`: cuánto más ancha y más alta que el cuadro es la imagen, con la
// escala en 1 (una cámara acostada sobra mucho a los costados).
export const sobraDe = (vw, vh, ancho = 9, alto = 16) => {
    const k = Math.max(ancho / vw, alto / vh);
    return { x: (vw * k) / ancho, y: (vh * k) / alto };
};
export function encajar({ z = 1, x = 0, y = 0 }, sobra) {
    const e = Math.max(ESCALA.min, Math.min(ESCALA.max, z)), mx = Math.max(0, (sobra.x * e - 1) / 2), my = Math.max(0, (sobra.y * e - 1) / 2);
    return { z: e, x: Math.max(-mx, Math.min(mx, x)), y: Math.max(-my, Math.min(my, y)) };
}
const suavizar = (q) => (q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2);
// Cómo se ve la cámara en el segundo t: { z, x, y }.
export function escalaEn(tramos, t, sobra) {
    const i = cualEs(tramos, t), p = tramos[i], va = encajar(p, sobra);
    if (!p.suave) return va;
    let j = i - 1;
    while (j >= 0 && tramos[j].fuera) j--; // el anterior de los que salen
    const q = (t - p.desde) / Math.min(SUAVE, p.hasta - p.desde);
    if (j < 0 || q >= 1) return va;
    const de = encajar(tramos[j], sobra), k = suavizar(Math.max(0, q));
    return encajar({ z: de.z + (va.z - de.z) * k, x: de.x + (va.x - de.x) * k, y: de.y + (va.y - de.y) * k }, sobra);
}
