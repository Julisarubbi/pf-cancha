// Los cortes del video de la cámara (PF, 23/12/2026: «sigo sin poder agrandar la escala, cortar, dividir»). Solo las cuentas:
// la pantalla está en js/camara-pantalla.js y el que arma el video, en js/camara.js.
//
// El video se parte en pedazos seguidos, sin huecos: [{ desde, hasta, fuera?, z?, x?, y?, claves?, suave? }], en segundos de
// la cámara.
//   fuera: ese pedazo no sale. No se borra (se recupera estirando el borde del de al lado, o con «Todo»), pero en la línea de
//     tiempo no está: lo que sigue se pega (ver «La pista»).
//   z: la escala de la cámara (1, entera). x, y: cuánto se corre, en partes del ancho y del alto del cuadro.
//   claves: los fotogramas clave, [{ t, z, x, y }], en segundos de la cámara: entre uno y otro la cámara va sola. Con claves, z,
//     x e y no cuentan. Al dividir quedan todas en las dos partes, así el movimiento no cambia por cortar.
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
    // El que tiene fotogramas clave se queda como está: ya se acomodó a mano.
    return tramos.map((x) => (x.fuera ? x : x.claves ? (n++, x) : { ...x, ...encuadres[n % 2 ? 'cerca' : 'abierto'], enc: n++ % 2 ? 'cerca' : 'abierto' }));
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
        const K = clavesEnRegla(x.claves);
        if (K) p.claves = K;
        return p;
    });
    return out.some((x) => !x.fuera) ? unirSacados(out) : entero(dura);
}
const clavesEnRegla = (lista) => {
    const K = (Array.isArray(lista) ? lista : []).filter((k) => [k?.t, k?.z, k?.x, k?.y].every(Number.isFinite)).map(({ t, z, x, y }) => ({ t, z: Math.max(ESCALA.min, Math.min(ESCALA.max, z)), x, y })).sort((a, b) => a.t - b.t).filter((k, i, L) => !i || k.t - L[i - 1].t > 1e-3);
    return K.length ? K : null;
};
// Dos pedazos sacados seguidos son uno solo.
export function unirSacados(tramos) {
    if (!tramos.some((x, i) => i && x.fuera && tramos[i - 1].fuera)) return tramos;
    const out = [];
    for (const x of tramos) {
        if (x.fuera && out.at(-1)?.fuera) out[out.length - 1] = { ...out.at(-1), hasta: x.hasta };
        else out.push(x);
    }
    return out;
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
    const a = tramos[i - 1], b = tramos[i], junto = { ...a, hasta: b.hasta };
    if (!b.fuera) delete junto.fuera; // si uno de los dos sale, sale todo: no se pierde nada sin querer
    // Con fotogramas clave en alguno, cada parte sigue con los suyos (si no tenía, queda quieta como estaba).
    if (a.claves || b.claves) {
        const quieta = (p, t) => ({ t, z: p.z ?? 1, x: p.x ?? 0, y: p.y ?? 0 });
        junto.claves = clavesEnRegla([...(a.claves?.filter((k) => k.t < b.desde - 1e-3) ?? [quieta(a, a.hasta - 0.02)]), ...(b.claves?.filter((k) => k.t >= b.desde - 1e-3) ?? [quieta(b, b.desde)])]) ?? undefined;
    }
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
// Corre el borde de un pedazo que sale (`lado`: 'desde' o 'hasta'), como en CapCut: para adentro saca, y para afuera
// recupera lo que se había sacado ahí, hasta donde empieza el otro.
export function correrBorde(tramos, i, lado, t) {
    const p = tramos[i], izq = lado === 'desde', k = izq ? i - 1 : i + 1, v = tramos[k];
    if (!p || p.fuera) return tramos;
    const libre = v?.fuera ? (izq ? v.desde : v.hasta) : p[lado]; // hasta dónde se puede recuperar
    const b = izq ? Math.max(libre, Math.min(p.hasta - MINIMO, t)) : Math.min(libre, Math.max(p.desde + MINIMO, t));
    if (Math.abs(b - p[lado]) < 1e-6) return tramos;
    const nuevo = { ...p, [lado]: b }, sacado = izq ? { desde: libre, hasta: b, fuera: true } : { desde: b, hasta: libre, fuera: true };
    const out = tramos.flatMap((x, j) => (j === k && v.fuera ? [] : j !== i ? [x] : sacado.hasta - sacado.desde < 1e-3 ? [nuevo] : izq ? [sacado, nuevo] : [nuevo, sacado]));
    // Si lo recuperó entero, los dos vecinos se tocan justo.
    return out;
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
// Lo sacado entre dos pedazos que salen (no lo de las puntas): [{ desde, dura }]. Y el segundo t de la cámara sin contar lo
// sacado antes: así la gráfica va en el tiempo del terminado, y un corte no le come una transición.
export function huecosDe(tramos) {
    const L = loQueSale(tramos);
    return L.slice(1).map((p, i) => ({ desde: L[i].hasta, dura: p.desde - L[i].hasta })).filter((h) => h.dura > 1e-4);
}
export const sinHuecos = (huecos, t) => huecos.reduce((u, h) => u - Math.max(0, Math.min(h.dura, t - h.desde)), t);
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

// ---------- La pista ----------
// La línea de tiempo: lo que sale, uno pegado al otro (PF, 23/12/2026: «que directamente se corte y se una con lo otro»), con el
// gancho adelante. [{ i, desde, hasta, va }]: cuál es (-1, el gancho), qué parte de la cámara y en qué segundo del terminado
// empieza.
export function pistaDe(tramos, gancho = null) {
    let va = 0;
    const out = [];
    const sumar = (i, { desde, hasta }) => {
        out.push({ i, desde, hasta, va });
        va += hasta - desde;
    };
    if (gancho) sumar(-1, gancho);
    tramos.forEach((x, i) => !x.fuera && sumar(i, x));
    return out;
}
export const duraPista = (pista) => pista.at(-1).va + pista.at(-1).hasta - pista.at(-1).desde;
// El punto de corte más cercano a `u` para un lado (-1 o 1), contando el principio y el final; null si no hay más. `cerca`:
// a esta distancia ya se está en ese punto.
export function corteCerca(pista, u, lado, cerca = 0.01) {
    const puntos = [...pista.map((p) => p.va), duraPista(pista)];
    return (lado < 0 ? puntos.findLast((x) => x < u - cerca) : puntos.find((x) => x > u + cerca)) ?? null;
}
// En qué segundo de la pista está el segundo t de la cámara (en el gancho o en lo demás). Lo sacado cae donde se pegó.
export function enPista(pista, t, gancho = false) {
    const suyos = pista.filter((x) => (x.i < 0) === gancho);
    if (!suyos.length) return 0;
    const p = suyos.findLast((x) => t >= x.desde - 1e-4) ?? suyos[0];
    return p.va + Math.max(0, Math.min(p.hasta - p.desde, t - p.desde));
}
// Y al revés: { t, gancho, k }, con k el lugar en la pista.
export function dePista(pista, u) {
    let k = pista.length - 1;
    while (k > 0 && u < pista[k].va - 1e-4) k--;
    const p = pista[k];
    return { k, gancho: p.i < 0, t: p.desde + Math.max(0, Math.min(p.hasta - p.desde, u - p.va)) };
}

// ---------- Los fotogramas clave ----------
// (PF, 23/12/2026: «si el invitado se llega a mover mucho, es necesario hacer un par de movimientos con la cámara».) La
// cámara pasa por todos sin frenar en cada uno, y arranca y termina de a poco.
export const CERCA_DE_CLAVE = 0.008; // medio cuadro, a 60 por segundo
export const claveEn = (p, t, cerca = CERCA_DE_CLAVE) => (p.claves ?? []).findIndex((k) => Math.abs(k.t - t) < cerca);
export function ponerClave(p, t, { z, x, y }) {
    const i = claveEn(p, t), k = { t: i < 0 ? t : p.claves[i].t, z, x, y };
    return { ...p, claves: [...(p.claves ?? []).filter((_, j) => j !== i), k].sort((a, b) => a.t - b.t) };
}
export function sacarClave(p, i) {
    const claves = p.claves.filter((_, j) => j !== i);
    if (claves.length) return { ...p, claves };
    const { z, x, y } = p.claves[i]; // la última: queda quieta ahí
    return { ...p, claves: undefined, z, x, y };
}
export function moverClave(p, i, t) {
    const L = p.claves, v = Math.max((L[i - 1]?.t ?? -Infinity) + 0.02, Math.min((L[i + 1]?.t ?? Infinity) - 0.02, t));
    return { ...p, claves: L.map((k, j) => (j === i ? { ...k, t: v } : k)) };
}
// ¿Sus fotogramas cuentan en este pedazo? Hay alguno adentro, o quedó en el medio de dos. Los que quedaron todos de un mismo
// lado, afuera, no lo mueven: es como si no estuvieran.
export function conClaves(p) {
    const L = p.claves;
    return Boolean(L?.length) && (L.some((k) => k.t >= p.desde - 1e-3 && k.t < p.hasta) || (L[0].t < p.desde && L.at(-1).t >= p.hasta));
}
// El mismo, sin los fotogramas: quieto, como se ve en el segundo t.
export function quieto(p, t = p.desde) {
    const { z, x, y } = valorEn(p, t);
    return { ...p, claves: undefined, z, x, y };
}
// { z, x, y } del pedazo en el segundo t, sin encajar.
export function valorEn(p, t) {
    const L = p.claves;
    if (!L?.length) return { z: p.z ?? 1, x: p.x ?? 0, y: p.y ?? 0 };
    if (t <= L[0].t) return L[0];
    if (t >= L.at(-1).t) return L.at(-1);
    let i = 0;
    while (t >= L[i + 1].t) i++;
    const h = L[i + 1].t - L[i].t, q = (t - L[i].t) / h, q2 = q * q, q3 = q2 * q;
    // Una curva que pasa por todos los puntos sin pasarse de ninguno (Fritsch y Carlson), quieta en las puntas.
    const eje = (e) => {
        const sube = (j) => (L[j + 1][e] - L[j][e]) / (L[j + 1].t - L[j].t);
        const pendiente = (j) => {
            if (!j || j === L.length - 1) return 0;
            const a = sube(j - 1), b = sube(j);
            if (a * b <= 0) return 0;
            const ha = L[j].t - L[j - 1].t, hb = L[j + 1].t - L[j].t, w1 = 2 * hb + ha, w2 = hb + 2 * ha;
            return (w1 + w2) / (w1 / a + w2 / b);
        };
        return (2 * q3 - 3 * q2 + 1) * L[i][e] + (q3 - 2 * q2 + q) * h * pendiente(i) + (3 * q2 - 2 * q3) * L[i + 1][e] + (q3 - q2) * h * pendiente(i + 1);
    };
    return { z: eje('z'), x: eje('x'), y: eje('y') };
}
// ---------- Copiar y pegar atributos ----------
// Cómo se ve la cámara en un pedazo, para ponérsela a otro (o a otro video): los fotogramas clave van contados desde el
// comienzo del pedazo.
export const copiarAtributos = (q) => {
    const p = q.claves && !conClaves(q) ? quieto(q) : q;
    return { z: p.z ?? 1, x: p.x ?? 0, y: p.y ?? 0, ...(p.enc ? { enc: p.enc } : {}), ...(p.claves ? { claves: p.claves.map((k) => ({ ...k, t: k.t - p.desde })) } : {}) };
};
export function pegarAtributos(p, a) {
    const claves = clavesEnRegla(a?.claves)?.map((k) => ({ ...k, t: k.t + p.desde }));
    const nuevo = { ...p, z: numero(a?.z, 1), x: numero(a?.x, 0), y: numero(a?.y, 0), enc: a?.enc in ENCUADRES ? a.enc : undefined, claves: claves ?? undefined };
    return claves && !conClaves(nuevo) ? quieto(nuevo) : nuevo; // más corto que el copiado: no llega a ninguno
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
    const i = cualEs(tramos, t), p = tramos[i], va = encajar(valorEn(p, t), sobra);
    if (!p.suave) return va;
    let j = i - 1;
    while (j >= 0 && tramos[j].fuera) j--; // el anterior de los que salen
    const q = (t - p.desde) / Math.min(SUAVE, p.hasta - p.desde);
    if (j < 0 || q >= 1) return va;
    const de = encajar(valorEn(tramos[j], tramos[j].hasta), sobra), k = suavizar(Math.max(0, q));
    return encajar({ z: de.z + (va.z - de.z) * k, x: de.x + (va.x - de.x) * k, y: de.y + (va.y - de.y) * k }, sobra);
}
