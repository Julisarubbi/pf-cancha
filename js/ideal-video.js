// «11 ideal» (PF, 21/12/2026): un solo equipo y el hincha va diciendo su once, puesto por puesto. La cámara entra al
// arquero y va pasando de puesto en puesto (el arquero, el lateral derecho, los centrales, el lateral izquierdo, los
// volantes y los delanteros, cada línea de derecha a izquierda, y el DT al final, si va): en cada uno, el lugar
// vacío y, cuando lo dice, aparece el jugador con un salto, su foto y su nombre. Al final la cámara se aleja y queda el
// once entero. El lugar del DT no está desde el comienzo (PF, 22/12/2026: «tiene que ser algo que aparezca después»): sale
// cuando ya están los once y la cámara va para ahí. Sin el cartel del puesto (PF, 21/12/2026: «queda mal»). El zoom va adentro de la forma de la cancha, así
// no tapa al hincha, y el cartel de arriba queda quieto. La cancha, las fichas y el cartel son los del pan y queso
// (js/panyqueso-video.js); lo que cambia la forma de jugar es de acá.
//
// Igual que el pan y queso: en la cancha (dibujarIdealCancha, 1920 × 1080, para jugar acostado y cargar video) y en el
// video sin fondo (dibujarIdealVideo, 1080 × 1920, transparente o con fondo magenta en 4K, con escala y altura).
//
// La ronda trae: formacion, conDT, titulo (lo que dice el cartel: «MI 11 IDEAL»), equipos [{ nombre, anio, tipo, img,
// color, letra? }] (uno), duelos [{ a: { nombre, foto } }] (uno por lugar, en el orden de la formación; después el DT, si va,
// y después los suplentes: `suplentes`, cuántos son), aciertos [{ k, momento, pasa?, repaso? }] (k: el lugar, en el orden en que
// los dijo; pasa: cuándo la cámara lo deja para ir al que sigue; repaso: cuándo se abre para mostrar cómo quedó esa parte; los
// dos, si se marcaron), repasos (false: sin los que salen solos), entra (cuándo aparece la cancha), zoom (cuándo se acerca la cámara al primero, si se marcó), zoomLibre (las rondas
// desde el 23/12/2026: la cancha queda entera hasta el zoom), presenta ('cancha': arranca con la presentación, ver ahí) y fin
// (si terminó antes de decirlos todos).

import { MAGENTA } from './motor-magenta.js';
import { PIEZAS, fichasDe, lugaresDe, formacionDe, letraDe, LUGAR_DT } from './panyqueso-video.js';

const { E, X, quad, texto, inclinado, insignia, ficha, cancha, colorDe, av, eo, eio } = PIEZAS;

// ---------- El orden ----------
// Los lugares en el orden en que se dicen: el arquero, cada línea de atrás para adelante y de derecha a izquierda (el
// lateral derecho primero), y el DT al final. Ese es el de siempre; si en la edición se eligió otro (r.orden; PF,
// 28/12/2026: «quiero poder modificar el orden de los jugadores»), va ese: los mismos lugares, en el orden en que los va a
// nombrar. El DT sigue al final y los suplentes, cuando los nombre. Una ronda de antes no lo trae: sigue con el de siempre.
export function ordenDeSiempre(r) {
    const n = formacionDe(r).lugares.length;
    const L = lugaresDe(r);
    return Array.from({ length: n }, (_, i) => i).sort((a, b) => L[a].v - L[b].v || L[b].u - L[a].u);
}
// Un orden vale si nombra cada lugar de la formación una vez, y ninguno más.
export const ordenValido = (o, n) => Array.isArray(o) && o.length === n && new Set(o).size === n && o.every((k) => Number.isInteger(k) && k >= 0 && k < n);
export function ordenIdeal(r) {
    const n = formacionDe(r).lugares.length;
    const idx = ordenValido(r.orden, n) ? r.orden : ordenDeSiempre(r);
    return r.conDT ? [...idx, n] : idx;
}
// Los suplentes (PF, 22/12/2026: «los podemos poner a la izquierda… cuando se los nombra, ahí sí aparecen»): van en
// `duelos` después de los once y del DT, y `suplentes` dice cuántos son. Se pueden nombrar en cualquier momento: por eso
// no están en ordenIdeal, que es el orden de los que se esperan.
export const SUPLENTES_MAX = 4;
export function suplentesIdeal(r) {
    const desde = lugaresDe(r).length;
    const n = r.suplentes ? Math.max(0, Math.min(SUPLENTES_MAX, (r.duelos ?? []).length - desde)) : 0;
    return Array.from({ length: n }, (_, j) => desde + j);
}
const esperados = (r) => ordenIdeal(r).filter((k) => k < (r.duelos ?? []).length);
export const todosIdeal = (r) => [...esperados(r), ...suplentesIdeal(r)];
// A quién espera la cámara, con estos ya dichos: al que sigue en el orden. Con los once completos y un suplente sin
// nombrar, a nadie (null): puede venir un suplente o el DT, y se queda en el último.
export function esperaIdeal(r, dichos) {
    const sigue = esperados(r).find((k) => !dichos.has(k));
    if (sigue === undefined) return null;
    const esElDT = r.conDT && sigue === lugaresDe(r).length - 1;
    return esElDT && suplentesIdeal(r).some((k) => !dichos.has(k)) ? null : sigue;
}

// ---------- Los tiempos ----------
// La cancha queda entera hasta que se marca el acercamiento (r.zoom; PF, 23/12/2026: «tiene que arrancar normal… yo digo
// cuándo»); si no se marcó, la cámara sale sola, a tiempo para llegar AIRE antes de que diga al primero. Las rondas de antes
// (sin zoomLibre) siguen como estaban: ENTRA después de aparecer. Al primero llega en ZOOM. En cada puesto la cámara llega y se queda hasta que el
// hincha lo dice (al menos MIN después de llegar); el jugador aparece y la cámara se queda con él mientras se habla de él (PF,
// 23/12/2026: «habla casi 8 segundos sobre Muslera y ya no está más»): sale para el que sigue justo a tiempo (llega AIRE antes
// de que lo diga) o donde se marcó (a.pasa), nunca antes de QUEDA, y tarda PASA. Después del último (o de TERMINAR) se aleja en
// ALEJA. En la cancha, mientras se juega (r.enVivo), no se sabe cuándo va a decir al que sigue: ahí va enseguida y espera.
export const ENTRA = 0.8, ZOOM = 0.8, MIN = 0.3, QUEDA = 0.45, PASA = 0.6, ALEJA = 1;
const AIRE = 0.5;
// La presentación, entera, y lo menos que puede durar (va más rápido si el primero viene enseguida; ver «La presentación»).
export const PRESENTA = 2.6, PRESENTA_MIN = 1.5;
// Los que nombra seguido. Cada uno tiene su zoom (PF, 23/12/2026: «se le va a hacer el zoom personalizado a cada uno, como
// habíamos dicho en un comienzo»: Godín y Lugano, con 1,4 s en la cámara, quedaban en 1,3 después de los cortes y mostraba la
// línea). Con menos de HOLGADO entre uno y otro, la cámara se apura: se queda menos con el que está, viaja más rápido y llega más
// justa, hasta JUSTO. Recién con menos de RAPIDO (0,72 s) no llega: ahí muestra la línea entera, y cada uno aparece justo cuando lo
// dice («nombra muy rápido a todos… Suárez me termina apareciendo 2 segundos después»). Nunca a dos solos («siento como que
// queda mal»). SEGUIDOS es lo menos que puede haber entre dos.
const HOLGADO = QUEDA + PASA + MIN, JUSTO = { queda: 0.3, pasa: 0.36, min: 0.06 };
const RAPIDO = JUSTO.queda + JUSTO.pasa + JUSTO.min - 0.002;
const apuro = (hay) => {
    const q = Math.max(0, Math.min(1, (hay - RAPIDO) / (HOLGADO - RAPIDO))), de = (a, b) => a + (b - a) * q;
    return { queda: de(JUSTO.queda, QUEDA), pasa: de(JUSTO.pasa, PASA), min: de(JUSTO.min, MIN) };
};
export const SEGUIDOS = 0.1;
const Z = 2.1;
// Lo que hay que esperar en la cancha, desde el toque, para que la cámara vaya hasta uno que no se esperaba.
export const VA_A_BUSCARLO = PASA + MIN;
// Desde cuándo puede salir la cámara para el que sigue, y cuánto tarda en llegar.
const saleDesde = (r, ultimo, primero) => (ultimo === undefined ? { sale: saleElPrimero(r, primero), viaje: ZOOM } : { sale: ultimo + QUEDA, viaje: PASA });
// Cuándo sale la cámara de la cancha entera, si al primero lo dice en `primero` (Infinity: todavía no dijo a nadie). Nunca
// tan tarde que no llegue.
function saleElPrimero(r, primero = Infinity) {
    const piso = quedaEntera(r), justo = primero - MIN - ZOOM;
    if (Number.isFinite(r.zoom)) return Math.max(piso, Math.min(r.zoom, justo));
    if (!r.zoomLibre) return piso;
    // Con presentación, si hay poco tiempo sale un poco más tarde (sin el AIRE): así la presentación entra completa.
    const quiere = justo - AIRE;
    return Math.max(piso, r.presenta ? Math.min(justo, Math.max(quiere, (r.entra ?? 0) + PRESENTA)) : quiere);
}
// Hasta cuándo, al menos, la cancha está entera. Jugando no se sabe cuándo va a nombrar al primero: la presentación va
// completa.
const quedaEntera = (r) => (r.entra ?? 0) + (r.enVivo && r.presenta ? PRESENTA : ENTRA);
// Lo más temprano que puede aparecer el que sigue, con estas marcas ya puestas.
export function minimoIdeal(r, antes) {
    const ultimo = tiemposIdeal(r, antes).filter((x) => Number.isFinite(x.m)).at(-1)?.m;
    if (ultimo === undefined) return quedaEntera(r) + ZOOM + MIN; // el primero: la cámara sale cuando haga falta
    return ultimo + SEGUIDOS;
}
// Por dónde va la cámara: [{ k, sale, viaje, llega, m, ks?, con? }] (ks: si son varios seguidos, todos los que muestra, con la línea entera; con: no
// es una parada aparte, va en la del primero de esos. m = Infinity si todavía no lo dijo; `paso`: esperaba a ese y
// nombró a otro, así que se fue sin que aparezca). Los que siguen no están.
export function tiemposIdeal(r, marcas = r.aciertos) {
    const todos = new Set(todosIdeal(r));
    const dichos = new Set();
    const out = [];
    let ultimo, deja; // cuándo apareció el último, y cuándo se marcó que la cámara lo deja
    const enOrden = [];
    for (const a of [...(marcas ?? [])].filter((x) => todos.has(x.k)).sort((x, y) => x.momento - y.momento)) {
        if (enOrden.some((x) => x.k === a.k)) continue;
        const antes = enOrden.at(-1)?.m;
        enOrden.push({ ...a, m: antes === undefined ? Math.max(a.momento, quedaEntera(r) + ZOOM + MIN) : Math.max(a.momento, antes + SEGUIDOS) });
    }
    const primero = enOrden[0]?.m;
    for (const [i, a] of enOrden.entries()) {
        const m = a.m;
        const junto = !r.enVivo && i > 0 && m - ultimo < RAPIDO; // va con el anterior
        if (junto) {
            const p = out.findLast((x) => !x.con);
            p.ks = [...(p.ks ?? [p.k]), a.k];
            out.push({ k: a.k, sale: p.sale, viaje: p.viaje, llega: p.llega, m, con: true });
            dichos.add(a.k);
            ultimo = m;
            deja = Number.isFinite(a.pasa) ? a.pasa : undefined;
            continue;
        }
        const espera = esperaIdeal(r, dichos);
        const { sale, viaje } = saleDesde(r, ultimo, primero);
        // Justo a tiempo, o cuando se marcó.
        const tarde = m - MIN - PASA;
        if (ultimo !== undefined && !r.enVivo) {
            const { queda, pasa, min } = apuro(m - ultimo), justo = m - min - pasa;
            const s = Math.max(ultimo + queda, Math.min(justo, deja ?? justo - AIRE));
            out.push({ k: a.k, sale: s, viaje: pasa, llega: s + pasa, m });
        } else if (espera === a.k) out.push({ k: a.k, sale, viaje, llega: sale + viaje, m });
        else {
            // Si da para llegar antes al que se esperaba y verlo un momento, pasa por ahí.
            const pasa = espera !== null && tarde >= sale + viaje + 0.3;
            if (pasa) out.push({ k: espera, sale, viaje, llega: sale + viaje, m: Infinity, paso: true });
            const v = pasa || tarde >= sale ? PASA : viaje;
            const s = Math.max(sale, m - MIN - v);
            out.push({ k: a.k, sale: s, viaje: v, llega: s + v, m });
        }
        dichos.add(a.k);
        ultimo = m;
        deja = Number.isFinite(a.pasa) ? a.pasa : undefined;
    }
    for (const x of out) if (x.ks) x.ks = lineasDe(r, x.ks);
    const espera = esperaIdeal(r, dichos);
    if (espera !== null) {
        let { sale, viaje } = saleDesde(r, ultimo);
        // Con el último se queda hasta que diga a otro, si no se marcó que pase.
        if (ultimo !== undefined && !r.enVivo) sale = deja === undefined ? Infinity : Math.max(sale, deja);
        out.push({ k: espera, sale, viaje, llega: sale + viaje, m: Infinity });
    }
    return out;
}
// Cuándo empieza a alejarse la cámara: después del último dicho (o cuando se marcó, en su `pasa`), o en `fin` si terminó antes.
export function alejaIdeal(r, marcas = r.aciertos) {
    const dichos = tiemposIdeal(r, marcas).filter((x) => Number.isFinite(x.m));
    const total = todosIdeal(r).length;
    if (dichos.length === total && total) {
        const { k, m } = dichos.at(-1), pasa = (marcas ?? []).find((a) => a.k === k)?.pasa;
        return Number.isFinite(pasa) ? Math.max(pasa, m + QUEDA) : m + QUEDA + 0.3;
    }
    return Number.isFinite(r.fin) ? Math.max(r.fin, (r.entra ?? 0) + ENTRA) : Infinity;
}

// ---------- Los repasos (PF, 23/12/2026: «antes de pasar al mediocampo se podría repasar cómo quedó la defensa») ----------
// Cuando nombró al último de una parte, la cámara se abre y la muestra: el arquero con la defensa, el mediocampo (con el
// volante y el enganche) y, con la delantera, la cancha entera. Sale sola antes de pasar al que sigue, si da el tiempo: HABLA
// con el último, REPASA para abrirse y al menos 1 segundo para verla (VISTA, si sobra). O donde se marcó (a.repaso), en
// cualquier jugador. Devuelve [{ k, sale, viaje, ks }]: después de quién, cuándo, cuánto tarda y a quiénes muestra (null: la
// cancha entera).
const HABLA = 1.2, REPASA = 0.7, VISTA = 1.7;
const parteDe = (puesto) => (!puesto || puesto === 'DT' ? null : puesto === 'ARQ' || puesto === 'DEF' ? 0 : puesto === 'DEL' ? 2 : 1);
const deLaParte = (r, parte) => lugaresDe(r).flatMap((l, k) => (parteDe(l.puesto) === parte ? [k] : []));
// Las líneas enteras de estos (el arquero, solo si es uno de ellos).
function lineasDe(r, ks) {
    const L = lugaresDe(r), partes = new Set(ks.map((k) => parteDe(L[k]?.puesto)).filter((x) => x !== null));
    return [...new Set([...ks, ...[...partes].flatMap((x) => deLaParte(r, x)).filter((k) => L[k].puesto !== 'ARQ')])];
}
export const cierraParte = (r, dichos, k) => {
    const parte = parteDe(lugaresDe(r)[k]?.puesto);
    return parte !== null && deLaParte(r, parte).every((x) => x === k || dichos.has(x));
};
export function repasosIdeal(r, marcas = r.aciertos, T = tiemposIdeal(r, marcas)) {
    if (r.enVivo) return [];
    const out = [], dichos = new Set(), aleja = alejaIdeal(r, marcas), total = todosIdeal(r).length;
    T.forEach((x, i) => {
        if (!Number.isFinite(x.m)) return;
        dichos.add(x.k);
        if (T[i + 1]?.con) return; // viene otro pegado: todavía no
        const marcado = (marcas ?? []).find((a) => a.k === x.k)?.repaso, sigue = T[i + 1]?.sale ?? Infinity, hasta = Math.min(sigue, aleja);
        let sale;
        if (Number.isFinite(marcado)) sale = Math.max(x.m + QUEDA, marcado);
        else {
            if (r.repasos === false || dichos.size === total || !Number.isFinite(sigue) || sigue > aleja || !cierraParte(r, dichos, x.k)) return;
            sale = Math.max(x.m + HABLA, sigue - REPASA - VISTA);
            if (sigue - sale < REPASA + 1) return;
            // Si los acaba de mostrar a todos juntos, no hace falta.
            const parte = parteDe(lugaresDe(r)[x.k].puesto), vistos = T.slice(0, i + 1).findLast((y) => !y.con)?.ks ?? [];
            if (parte !== 2 && deLaParte(r, parte).every((k) => vistos.includes(k))) return;
        }
        const viaje = Math.min(REPASA, hasta - sale), parte = parteDe(lugaresDe(r)[x.k]?.puesto);
        if (viaje >= 0.3) out.push({ k: x.k, sale, viaje, ks: parte === 0 || parte === 1 ? deLaParte(r, parte) : null });
    });
    return out;
}

// ---------- Los suplentes, abajo a la izquierda ----------
// A la misma altura que el DT, entre la raya del costado y el arquero. Uno solo va justo enfrente del DT y de su tamaño;
// con más, se reparten el lugar (y si no entran, se achican). Devuelve lo mismo que fichasDe, con `tope`: lo que puede
// medir su nombre sin pisar al de al lado.
export function fichasSuplentes(r) {
    const n = suplentesIdeal(r).length;
    if (!n) return [];
    const dt = fichasDe({ ...r, conDT: true }).at(-1);
    const arq = fichasDe(r)[0];
    const piso = dt.y + dt.r * 0.35; // la línea de donde cuelgan
    const izq = X(-0.97, LUGAR_DT.v);
    let der = arq.x - arq.r * 1.25 - 8;
    // En una formación propia con dos atrás puede quedar un defensor casi a la altura del arquero: van a su izquierda.
    const cerca = fichasDe(r).slice(1).filter((q) => q.x < E.cx && q.py + q.tam * 0.7 + 4 > piso - dt.r * 1.45);
    if (cerca.length) der = Math.min(der, ...cerca.map((q) => q.x - q.r * 1.45 - 8));
    const celda = (der - izq) / n;
    const enfrente = 2 * E.cx - dt.x; // justo enfrente del DT
    const donde = (j) => (n === 1 && enfrente + dt.r * 1.25 < der ? enfrente : izq + celda * (j + 0.5));
    const rr = Math.min(dt.r, (celda - 6) / 2.42);
    return Array.from({ length: n }, (_, j) => {
        const y = piso - rr * 0.35, tam = Math.round(rr * 0.38);
        return { x: donde(j), y, r: rr, tam, py: y + rr * 0.86, tope: Math.min(rr * 2.5, celda - tam - 6) };
    });
}

// ---------- La cámara ----------
// Centrada en el lugar que va, agrandada Z veces (a un suplente, que es más chico, un poco más), y sin salirse de la
// cancha (así la cancha llena siempre su lugar).
const C0 = { x: 540, y: 1100, z: 1 };
const mezclar = (a, b, q) => (q >= 1 ? b : { x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q, z: a.z + (b.z - a.z) * q });
const lim = (v, a, b) => Math.max(a, Math.min(b, v));
const adentro = (cam) => {
    const libre = 520 - 520 / cam.z;
    return { z: cam.z, x: lim(cam.x, 540 - libre, 540 + libre), y: lim(cam.y, E.yt + (C0.y - E.yt) / cam.z, E.yb - (E.yb - C0.y) / cam.z) };
};
// Lo más cerca que se puede estar viendo enteros a todos estos (con sus nombres), adentro del borde. Los que ya nombró (`vecinos`)
// también tienen que entrar enteros, o no verse.
const arribaMedio = E.Wb / (1 + E.d) / 2;
function encuadreDeVarios(ps, vecinos = []) {
    const x0 = Math.min(...ps.map((p) => p.x)), x1 = Math.max(...ps.map((p) => p.x)), y0 = Math.min(...ps.map((p) => p.y - p.r)), y1 = Math.max(...ps.map((p) => p.y + p.r * 1.12));
    for (let z = 1.6; z > 1; z -= 0.02) {
        const cam = adentro({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z });
        if (ps.every((p) => entero(cam, p)) && vecinos.every((p) => noPisa(cam, p))) return cam;
    }
    return C0;
}
// Cuánto se sale del borde una ficha con su nombre, con la cámara ahí: { abajo, costado, arriba } (0 o menos: está adentro, con
// AIRE_BORDE de aire hasta la línea). `p.medio`: la mitad del ancho de su placa; `p.cartel`: hasta dónde llega, a la izquierda,
// el cartelito del DT o del suplente (ver medirNombres).
const AIRE_BORDE = 4;
function seSale(cam, p) {
    const y = (v) => C0.y + (v - cam.y) * cam.z, x = C0.x + (p.x - cam.x) * cam.z, t = (p.tam ?? 0) * cam.z, q = p.r * 1.08 * cam.z, yn = y(p.py);
    const lado = Math.abs(x - E.cx), aire = AIRE_BORDE + BORDE / 2;
    return {
        abajo: yn + t * 0.81 - (E.yb - aire),
        costado: Math.max(lado + q - medioAncho(y(p.y)), lado + (p.medio ?? 0) * cam.z - medioAncho(yn), E.cx - x + (p.cartel ?? 0) * cam.z - medioAncho(y(p.y - p.r * 0.98))),
        arriba: E.yt + aire - (y(p.y) - q),
    };
}
// Entra entero, por esos lados. El arquero y los de arriba ya están pegados a la línea con la cancha entera: con eso alcanza.
const LADOS = ['abajo', 'costado', 'arriba'];
function entero(cam, p, lados = LADOS) {
    const v = seSale(cam, p), lejos = seSale(C0, p);
    return lados.every((x) => v[x] <= Math.max(0, lejos[x]) + 1);
}
// Uno que está al lado del que mira la cámara: o entra entero (su nombre no pisa el borde), o no se ve, o el borde lo tapa de costado.
function noPisa(cam, p) {
    const como = comoQueda(cam, p);
    return como === 'no' || entero(cam, p, como === 'detras' ? ['abajo'] : ['abajo', 'costado']);
}
// La parada en uno solo, acomodada para que los que ya nombró y se ven al lado entren enteros, con su nombre, adentro del borde
// (PF, 23/12/2026: «las gráficas de Bentancur y Valverde sobresalen… el nombre, por abajo»: con el zoom en Forlán, los nombres
// de los volantes pisaban la línea). Si ya entran, no la toca; si no, lo mínimo: se corre apenas o se aleja un poco.
const acomodadas = new Map();
function acomodar(k, K, dichos, base) {
    const clave = `${k}|${base.z}|${[...dichos].sort((a, b) => a - b).join()}|${K.map((p) => [p.x, p.y, p.r, p.medio].map(Math.round).join()).join(';')}`;
    if (acomodadas.has(clave)) return acomodadas.get(clave);
    const antes = seSale(adentro(base), K[k]), vecinos = [...dichos].filter((j) => j !== k);
    const bien = (cam) => {
        const el = seSale(cam, K[k]);
        if (LADOS.some((x) => el[x] > Math.max(0, antes[x]) + 0.01)) return false;
        return vecinos.every((j) => noPisa(cam, K[j]));
    };
    let sale = base, cuesta = Infinity;
    if (!bien(adentro(base))) for (let z = base.z; z >= base.z * 0.78; z -= 0.02) {
        if ((base.z - z) * 100 >= cuesta) break;
        for (let dy = -48; dy <= 48; dy += 4) for (let dx = -48; dx <= 48; dx += 8) {
            const cam = { x: base.x + dx, y: base.y + dy, z };
            let c = (base.z - z) * 100 + Math.hypot(dx, dy) * 0.35;
            if (c >= cuesta || !bien(adentro(cam))) continue;
            c += 12 * vecinos.filter((j) => comoQueda(adentro(cam), K[j]) === 'detras').length; // mejor si no deja a nadie a medias
            if (c < cuesta) [sale, cuesta] = [cam, c];
        }
    }
    if (acomodadas.size > 400) acomodadas.clear();
    acomodadas.set(clave, sale);
    return sale;
}
// La mitad del ancho de la cancha a esa altura, con su aire hasta el borde.
const medioAncho = (y) => arribaMedio + (E.Wb / 2 - arribaMedio) * lim((y - E.yt) / (E.yb - E.yt), 0, 1) - AIRE_BORDE - BORDE / 2;
// Los lugares del once: los de fichasDe y, si una fila no entra a lo ancho (los cinco volantes del 3-5-2 pisaban el borde de los
// costados), se junta lo justo. También en la presentación, que termina con los mismos lugares.
function lugaresDelOnce(r) {
    const once = fichasDe(r);
    return once.map((p) => {
        const fila = once.filter((q) => Math.abs(q.y - p.y) < 2), justo = Math.min(1, ...fila.map((q) => (medioAncho(q.y) - q.r * 1.08) / Math.max(1, Math.abs(q.x - E.cx))));
        return { ...p, x: E.cx + (p.x - E.cx) * justo };
    });
}
// Con la cancha entera, si un nombre largo pisa el borde o el de al lado, se achica hasta que entre. Suma `medio`: la mitad de lo
// que ocupa cada nombre a lo ancho (la placa inclinada con su sombra).
function medirNombres(c, r, once, banco) {
    c.save();
    const conMedio = (p, k, tope = p.tope ?? p.r * 2.5) => {
        c.font = `${p.tam}px Anton`;
        const ancho = c.measureText(String(r.duelos?.[k]?.a?.nombre ?? '').trim().toUpperCase()).width;
        return { ...p, tope, medio: (Math.min(ancho, tope) + p.tam) / 2 + p.tam * 0.22 };
    };
    const juntos = once.map((p, k) => conMedio(p, k));
    const K = juntos.map((p, k) => {
        const alLado = juntos.filter((q) => q !== p && Math.abs(q.y - p.y) < 2 && Math.abs(q.x - p.x) < p.medio + q.medio);
        const libre = Math.min(medioAncho(p.py) - Math.abs(p.x - E.cx), ...alLado.map((q) => Math.abs(q.x - p.x) / 2));
        return p.medio > libre ? conMedio(p, k, Math.max(p.r, (libre - p.tam * 0.22) * 2 - p.tam)) : p;
    });
    c.restore();
    if (r.conDT) K.at(-1).cartel = K.at(-1).r * 1.09;
    return [...K, ...banco.map((p, i) => ({ ...conMedio(p, once.length + i), cartel: p.r * 1.15 }))];
}
// Las paradas de la cámara, en orden: cada jugador y cada repaso.
function camara(t, K, T, repasos, aleja, chico) {
    const antesDe = (m) => T.filter((x) => x.m < m).map((x) => x.k);
    const deUno = (k) => {
        const p = K[k];
        const base = { x: p.x, y: p.y + p.r * 0.25, z: Z * (chico && p.r < chico ? Math.min(1.6, chico / p.r) : 1) };
        return acomodar(k, K, new Set(antesDe(T.find((x) => x.k === k)?.m ?? Infinity)), base);
    };
    const deVarios = (ks, m) => encuadreDeVarios(ks.map((k) => K[k]), antesDe(m).filter((k) => !ks.includes(k)).map((k) => K[k]));
    const unaVez = (f) => {
        let v;
        return () => (v ??= f());
    };
    const paradas = [...T.filter((x) => !x.con).map((x) => ({ ...x, foco: unaVez(() => (x.ks ? deVarios(x.ks, x.m) : deUno(x.k))) })), ...repasos.map((x) => ({ ...x, foco: unaVez(() => (x.ks ? deVarios(x.ks, x.sale) : C0)) }))].sort((a, b) => a.sale - b.sale);
    let i = paradas.length - 1;
    while (i >= 0 && Math.min(t, aleja) < paradas[i].sale) i--;
    // Algo que tiene un valor en cada parada (`en1`; `lejos`, con la cancha entera), en el momento t: pasa de uno a otro con la
    // cámara, desde donde haya quedado, aunque no hubiera llegado.
    const pasando = (en1, lejos, mezcla) => {
        const en = (j, q) => {
            if (j < 0) return lejos;
            const va = eio(av(q, paradas[j].sale, paradas[j].viaje));
            return va >= 1 ? en1(paradas[j]) : mezcla(en(j - 1, paradas[j].sale), en1(paradas[j]), va);
        };
        return t < aleja ? en(i, t) : mezcla(en(i, aleja), lejos, eio(av(t, aleja, ALEJA)));
    };
    const cam = adentro(pasando((x) => x.foco(), C0, mezclar));
    // Cómo se ve cada uno (PF, 23/12/2026: «que estén detrás del borde blanco siempre… cuando ya estén los 11 en cámara se van a
    // ver bien»). Mientras la cámara viaja, el borde blanco lo tapa, como una ventana. Cuando para, entra
    // entero (ver acomodar); si algo llega a tocar la línea, sale por arriba del borde recién al final. Devuelve { adentro, afuera }:
    // cuánto se ve lo que cae en la cancha y lo que se sale.
    const seVe = (k) => {
        const en1 = (x) => {
            const ahi = adentro(x.foco()), como = x.k === k || x.ks?.includes(k) ? 'encima' : comoQueda(ahi, K[k]);
            return { e: como === 'encima' ? 1 : 0, n: como === 'no' ? 1 : 0, m: como === 'encima' ? falta(ahi, K[k]) : 0 };
        };
        const v = pasando(en1, { e: 1, n: 0, m: falta(C0, K[k]) }, (a, b, q) => ({ e: a.e + (b.e - a.e) * q, n: a.n + (b.n - a.n) * q, m: a.m + (b.m - a.m) * q }));
        const ve = suave(Math.min(1, (1 - v.n) * 2));
        return { adentro: ve, afuera: ve * suave(av(v.e, 0.5, 0.4)) * (1 - suave(av(falta(cam, K[k]), v.m + 0.03, 0.09))) };
    };
    return { cam, seVe };
}
const suave = (q) => q * q * (3 - 2 * q);
// Con la cámara ahí, ¿cómo queda este? «encima»: entra entero (o apenas toca el borde, y va por arriba). «detras»: el borde le
// tapa una parte. «no»: se cortaría arriba o abajo (solo la cabeza, o sin su nombre) o por la mitad, y no se lo ve (PF,
// 23/12/2026: «que no aparezca ni siquiera la parte superior» de Muslera, con el zoom en los delanteros).
const MARCO = { x0: 4, x1: 1076 }; // lo que se ve del video, a lo ancho
function cuantoEntra(cam, p) {
    const x = C0.x + (p.x - cam.x) * cam.z, y = C0.y + (p.y - cam.y) * cam.z, q = p.r * cam.z, medio = arribaMedio + (E.Wb / 2 - arribaMedio) * lim((y - E.yt) / (E.yb - E.yt), 0, 1);
    return {
        alto: (Math.min(y + q * 1.12, E.yb) - Math.max(y - q, E.yt)) / (q * 2.12),
        ancho: (Math.min(x + q, E.cx + medio) - Math.max(x - q, E.cx - medio)) / (q * 2),
        arriba: Math.max(0, E.yt - (y - q)) / (q * 2.12),
        enCuadro: x - q * 1.25 >= MARCO.x0 && x + q * 1.25 <= MARCO.x1,
    };
}
// Lo que le falta para entrar entero: 0, está adentro; 1, está todo afuera.
const falta = (cam, p) => {
    const { alto, ancho } = cuantoEntra(cam, p);
    return 1 - Math.max(0, Math.min(alto, ancho));
};
function comoQueda(cam, p) {
    if (cam.z < 1.03) return 'encima';
    const { alto, ancho, arriba, enCuadro } = cuantoEntra(cam, p);
    if (alto < 0.85 || ancho < 0.5) return 'no';
    return ancho >= 0.95 && arriba <= 0.02 && enCuadro ? 'encima' : 'detras';
}

// ---------- El cartel: la insignia, «MI 11 IDEAL» y el equipo, con la raya de su color ----------
const CARTEL = { alto: 84, aire: 22 };
// Qué dice y dónde va cada cosa: la insignia, el título (`tp`, su letra) y el equipo.
function delCartel(c, r) {
    const eq = r.equipos?.[0] ?? {};
    const ancho = E.Wb / (1 + E.d) - 10, alto = CARTEL.alto, y = E.yt - CARTEL.aire - alto / 2;
    const titulo = String(r.titulo ?? '').trim().toUpperCase() || 'MI 11 IDEAL';
    const segundo = [String(eq.nombre ?? '').trim().toUpperCase(), String(eq.anio ?? '').trim()].filter(Boolean).join(' ');
    const lado = 22, aire = 14;
    let tp = 40;
    const medir = () => {
        c.font = `${tp}px Anton`;
        const w1 = c.measureText(titulo).width;
        c.font = `${Math.round(tp * 0.7)}px Anton`;
        const w2 = segundo ? c.measureText(segundo).width : 0;
        return { w1, w2, total: lado * 2 + aire + w1 + (segundo ? 14 + w2 : 0) };
    };
    let m = medir();
    while (m.total > ancho - 60 && tp > 18) {
        tp -= 1;
        m = medir();
    }
    return { eq, ancho, alto, y, yc: y - 3.5, titulo, segundo, tp, lado, w1: m.w1, w2: m.w2, xi: E.cx - m.total / 2 + lado, xt: E.cx - m.total / 2 + lado * 2 + aire };
}
function encabezado(c, r) {
    const { eq, ancho, alto, y, yc, titulo, segundo, tp, lado, w1, xi, xt } = delCartel(c, r);
    const col = colorDe(eq), x0 = E.cx - ancho / 2;
    const d = (Math.tan(Math.PI / 18) * alto) / 2;
    c.save();
    c.save();
    c.shadowColor = 'rgba(0,0,0,.5)';
    c.shadowBlur = 24;
    c.shadowOffsetY = 8;
    inclinado(c, E.cx, y, ancho, alto, '#0B0B0B');
    c.restore();
    c.save();
    c.beginPath();
    c.moveTo(x0 + d, y - alto / 2);
    c.lineTo(x0 + ancho + d, y - alto / 2);
    c.lineTo(x0 + ancho - d, y + alto / 2);
    c.lineTo(x0 - d, y + alto / 2);
    c.closePath();
    c.clip();
    c.fillStyle = col;
    c.fillRect(x0 - 20, y + alto / 2 - 7, ancho + 40, 7);
    c.restore();
    insignia(c, eq, xi, yc, lado);
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.font = `${tp}px Anton`;
    const sube = c.measureText('H').actualBoundingBoxAscent / 2;
    c.fillStyle = '#FFFFFF';
    c.fillText(titulo, xt, yc + sube);
    if (segundo) {
        c.font = `${Math.round(tp * 0.7)}px Anton`;
        c.fillStyle = col;
        c.fillText(segundo, xt + w1 + 14, yc + sube);
    }
    c.restore();
}

// ---------- La presentación ----------
// «Se arma la cancha» (PF, 23/12/2026, que la eligió entre dos: «la opción B me gustó mucho»). Arranca con el título en
// grande ya puesto, quieto (PF, 23/12/2026: «que arranque con algo ya estático ahí y en base a eso se va desglosando»): así el
// primer cuadro del video ya dice qué es. Después sube y se achica hasta ser el cartel de siempre, la cancha se levanta desde abajo y los once lugares aparecen de a uno, desde el
// arquero. Termina exactamente como está la cancha entera, vacía: de ahí sigue la cámara.
// Es de la ronda (r.presenta) y arranca con ella (r.entra). Dura PRESENTA; si la cámara sale antes para el primero, va más
// rápido, y si no llega ni a PRESENTA_MIN no hay tiempo de verla: arranca con la cancha, como siempre. Las respuestas no se
// corren por la presentación.
// Si no arranca con el video sino más adelante, el título entra en los PREVIA segundos de antes (la bandera dando una vuelta,
// la placa que se abre y la del equipo que baja): al llegar a r.entra ya está entero.
export const PREVIA = 0.35;
const TITULO = { bandera: 0.42, placa: [0.12, 0.3], equipo: [0.34, 0.28], listo: 0.62, sube: 1.05, viaja: 0.5 };
const ARMA = { cancha: 1.13, dura: 0.55, lugar: 1.52, entre: 0.075 };
// Cuánto dura en esta ronda: { dura, ritmo } (ritmo: 1, normal; menos, más rápido), o null si no va.
export function presentacionIdeal(r, marcas = r.aciertos) {
    if (!r.presenta) return null;
    const hay = (tiemposIdeal(r, marcas)[0]?.sale ?? Infinity) - (r.entra ?? 0), dura = Math.min(PRESENTA, hay);
    return dura < PRESENTA_MIN - 0.002 ? null : { dura, ritmo: dura / PRESENTA };
}
// Los sonidos: un woosh cuando sube el título (y otro cuando entra, si no arranca con el video) y un pop bajito con cada lugar.
export function eventosPresentacion(r, marcas = r.aciertos) {
    const p = presentacionIdeal(r, marcas);
    if (!p) return [];
    const n = formacionDe(r).lugares.length, en = (t) => (r.entra ?? 0) + t * p.ritmo;
    return [
        ...((r.entra ?? 0) >= PREVIA ? [{ tipo: 'otra', t: r.entra - PREVIA, vol: 0.7 }] : []),
        { tipo: 'otra', t: en(TITULO.sube), vol: 0.7 },
        ...Array.from({ length: n }, (_, i) => ({ tipo: 'pop', t: en(ARMA.lugar + i * ARMA.entre), vol: 0.45 }))
    ];
}
const entre = (a, b, q) => a + (b - a) * q;
const colorEntre = (a, b, q) => {
    const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = n(a), y = n(b);
    return `rgb(${x.map((v, i) => Math.round(entre(v, y[i], q))).join(',')})`;
};
// El título en grande que, al subir (va: 0 a 1), se convierte en el cartel de arriba: cada cosa va a su lugar.
function tituloGrande(c, r, t, va) {
    const F = delCartel(c, r), { eq, titulo, segundo } = F, col = colorDe(eq);
    let letra = 150;
    c.font = `${letra}px Anton`;
    while (c.measureText(titulo).width > 830) c.font = `${--letra}px Anton`;
    const w0 = Math.max(420, c.measureText(titulo).width + 110), h0 = letra * 1.42, y0 = 1050;
    const arriba = Math.max(h0 / 2 + 78, c.measureText('H').actualBoundingBoxAscent / 2 + 122); // la bandera, montada en la placa sin pisar las letras
    const w = entre(w0, F.ancho, va), h = entre(h0, F.alto, va), y = entre(y0, F.y, va), yc = y - 3.5 * va;
    // La placa, que se abre desde el medio.
    const abre = eo(av(t, ...TITULO.placa));
    c.save();
    c.beginPath();
    c.rect(E.cx - 560 * abre, -900, 1120 * abre, 3400);
    c.clip();
    c.save();
    c.shadowColor = 'rgba(0,0,0,.5)';
    c.shadowBlur = entre(34, 24, va);
    c.shadowOffsetY = entre(12, 8, va);
    inclinado(c, E.cx + entre(14, 0, va), y + entre(16, 0, va), w, h, col);
    c.restore();
    inclinado(c, E.cx, yc, w, h - 7 * va, '#0B0B0B');
    texto(c, titulo, entre(E.cx, F.xt + F.w1 / 2, va), yc, `${entre(letra, F.tp, va)}px Anton`, '#FFFFFF');
    c.restore();
    // El equipo: baja en su placa y, al subir, queda al lado del título, con su color en la letra. Sube último, para no
    // cruzarse con el título.
    const baja = eo(av(t, ...TITULO.equipo)), tarde = va * va;
    if (segundo && baja > 0) {
        c.save();
        c.globalAlpha *= Math.min(1, baja * 1.5);
        let grande = 64;
        c.font = `${grande}px Anton`;
        while (c.measureText(segundo).width > 640) c.font = `${--grande}px Anton`;
        const wp = c.measureText(segundo).width + 70, x = entre(E.cx, F.xt + F.w1 + 14 + F.w2 / 2, va), yy = entre(y + h / 2 + 44 - (1 - baja) * 40, yc, tarde), placa = 1 - av(va, 0.25, 0.45);
        if (placa > 0) {
            c.save();
            c.globalAlpha *= placa;
            inclinado(c, x, yy, entre(wp, F.w2 + 30, va), entre(88, 44, va), col);
            c.restore();
        }
        // En el cartel apoya en el mismo renglón que el título, que es más grande.
        c.font = `${F.tp}px Anton`;
        const renglon = c.measureText('H').actualBoundingBoxAscent / 2;
        c.font = `${entre(grande, Math.round(F.tp * 0.7), va)}px Anton`;
        c.fillStyle = colorEntre(letraDe(eq), col, av(va, 0.25, 0.5));
        c.textAlign = 'center';
        c.textBaseline = 'alphabetic';
        c.fillText(segundo, x, yy + entre(c.measureText('H').actualBoundingBoxAscent / 2, renglon, va));
        c.restore();
    }
    // La bandera (o el escudo) entra girando. Al subir va primero para el costado: así no tapa el título.
    const salta = atras(av(t, 0, TITULO.bandera));
    if (salta > 0) {
        const giro = Math.abs(Math.cos((1 - eo(av(t, 0, TITULO.bandera + 0.18))) * Math.PI * 2));
        c.save();
        c.translate(entre(E.cx, F.xi, eo(va)), entre(y - arriba, yc, tarde));
        c.scale(salta * Math.max(0.04, giro), salta);
        c.shadowColor = `rgba(0,0,0,${0.5 * (1 - va)})`;
        c.shadowBlur = 30;
        c.shadowOffsetY = 10;
        insignia(c, eq, 0, 0, entre(96, F.lado, eo(va)));
        c.restore();
    }
}
// t: los segundos desde r.entra, a ritmo normal; antes de 0, el título entrando.
function presentacion(c, t, r) {
    const once = lugaresDelOnce(r), n = formacionDe(r).lugares.length;
    const sube = av(t, ARMA.cancha, ARMA.dura), va = eio(av(t, TITULO.sube, TITULO.viaja));
    if (sube > 0) {
        c.save();
        c.translate(0, E.yb);
        c.scale(1, Math.max(0.001, atras(sube)));
        c.translate(0, -E.yb);
        c.globalAlpha *= Math.min(1, sube * 4);
        pasto(c);
        c.save();
        quad(c, -1, 0, 1, 1);
        c.clip();
        cancha(c);
        c.restore();
        bordeBlanco(c);
        c.restore();
    }
    ordenIdeal(r).filter((k) => k < n).forEach((k, i) => {
        const llega = ARMA.lugar + i * ARMA.entre, { x, y, r: rr } = once[k];
        const R = rr * 0.8 * atras(av(t, llega - 0.05, 0.35)) * (1 + 0.1 * Math.sin(Math.PI * av(t, llega, 0.25))), luz = 1 - av(t, llega, 0.32);
        if (t < llega - 0.05 || R <= 1) return;
        if (luz > 0 && t >= llega) {
            // Un destello atrás.
            c.save();
            c.shadowColor = `rgba(255,255,255,${0.9 * luz})`;
            c.shadowBlur = 40 * luz;
            c.beginPath();
            c.arc(x, y, R * 1.05, 0, Math.PI * 2);
            c.fillStyle = `rgba(8,12,24,${0.8 * luz})`;
            c.fill();
            c.restore();
        }
        ficha(c, x, y, R, null, null, {});
    });
    if (va < 1) tituloGrande(c, r, t < 0 ? TITULO.listo * (1 + t / PREVIA) : Math.max(t, TITULO.listo), va);
    else encabezado(c, r);
}

// ---------- La escena ----------
// La forma de la cancha hasta la mitad de adentro del borde blanco: lo que se sale de ahí lo tapa el borde o va por arriba.
const BORDE = 8;
const DENTRO = (() => {
    const b = BORDE / 2, y0 = E.yt + b, y1 = E.yb - b, q = (y) => (y - E.yt) / (E.yb - E.yt), medio = (y) => arribaMedio + (E.Wb / 2 - arribaMedio) * q(y);
    const lado = b * Math.hypot(1, (E.Wb / 2 - arribaMedio) / (E.yb - E.yt)); // el borde está inclinado
    return [[E.cx - medio(y0) + lado, y0], [E.cx + medio(y0) - lado, y0], [E.cx + medio(y1) - lado, y1], [E.cx - medio(y1) + lado, y1]];
})();
function quadDe(c, puntos) {
    puntos.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
}
const atras = (q) => 1 + 2.2 * Math.pow(q - 1, 3) + 1.2 * Math.pow(q - 1, 2);
// El pasto con su sombra, y el borde blanco.
function pasto(c) {
    c.save();
    c.shadowColor = 'rgba(0,0,0,.55)';
    c.shadowBlur = 40;
    c.shadowOffsetY = 18;
    quad(c, -1, 0, 1, 1);
    c.fillStyle = '#1F6B3A';
    c.fill();
    c.restore();
}
function bordeBlanco(c) {
    c.save();
    c.strokeStyle = '#FFFFFF';
    c.lineWidth = BORDE;
    quad(c, -1, 0, 1, 1);
    c.stroke();
    c.restore();
}
function escena(c, t, r, marcas) {
    const entra = r.entra ?? 0, pres = t < entra - PREVIA ? null : presentacionIdeal(r, marcas);
    if (t < entra) return pres && entra >= PREVIA ? presentacion(c, t - entra, r) : undefined;
    if (pres && t < entra + pres.dura) return presentacion(c, (t - entra) / pres.ritmo, r);
    const once = lugaresDelOnce(r);
    const banco = fichasSuplentes(r);
    const K = medirNombres(c, r, once, banco);
    const T = tiemposIdeal(r, marcas);
    const aleja = alejaIdeal(r, marcas);
    const repasos = repasosIdeal(r, marcas, T);
    const { cam, seVe } = camara(t, K, T, repasos, aleja, banco.length ? fichasDe({ ...r, conDT: true }).at(-1).r : 0);
    const eq = r.equipos?.[0] ?? null;
    const esDT = (k) => Boolean(r.conDT) && k === once.length - 1;
    const esSup = (k) => k >= once.length;
    const dicho = new Map(T.filter((x) => Number.isFinite(x.m)).map((x) => [x.k, x.m]));
    // El pasto con su sombra, quieto; adentro de su forma, la cancha con la cámara.
    pasto(c);
    const conCamara = () => {
        c.translate(C0.x, C0.y);
        c.scale(cam.z, cam.z);
        c.translate(-cam.x, -cam.y);
    };
    c.save();
    quad(c, -1, 0, 1, 1);
    c.clip();
    conCamara();
    cancha(c);
    c.restore();
    // El lugar del DT, todavía vacío: aparece cuando la cámara sale para ahí y, si terminó sin nombrarlo, se va.
    const saleDT = (k) => T.find((x) => x.k === k)?.sale ?? Infinity;
    // En un repaso, los de esa parte laten uno atrás del otro y los demás quedan más apagados.
    const rep = repasos.filter((x) => x.ks && t >= x.sale).at(-1);
    const seVa = rep ? Math.min(aleja, ...T.filter((x) => x.sale > rep.sale).map((x) => x.sale)) : 0;
    const deLejos = rep ? av(t, rep.sale, rep.viaje) * (1 - av(t, seVa, 0.4)) : 0;
    const late = (k) => {
        const i = deLejos > 0 ? rep.ks.indexOf(k) : -1;
        return i < 0 ? 0 : Math.sin(Math.PI * av(t, rep.sale + rep.viaje * 0.6 + i * 0.13, 0.5));
    };
    const apaga = (k, cuanto) => (deLejos > 0 && !rep.ks.includes(k) ? 1 - cuanto * deLejos : 1);
    // Cada uno, con lo que se ve de él (ver seVe): lo de adentro de la cancha va abajo del borde blanco y, lo que se sale, por arriba.
    const fichas = [];
    for (let k = 0; k < Math.min(K.length, (r.duelos ?? []).length); k++) {
        const p = K[k];
        const m = dicho.get(k);
        if (m === undefined || t < m) {
            if (esSup(k)) continue; // un suplente no se ve hasta que lo nombra
            const ve = esDT(k) ? av(t, saleDT(k), 0.3) * (1 - av(t, aleja, 0.3)) : apaga(k, 0.65);
            fichas.push({ ...seVe(k), dibujar: (q) => ficha(c, p.x, p.y, p.r * 0.8, null, null, { dt: esDT(k), alfa: ve * q }) });
            continue;
        }
        // Lo dijo: aparece con un salto, brilla y sale su nombre.
        const q0 = av(t, m, 0.45);
        const l = late(k), s = (0.55 + 0.45 * atras(q0)) * (1 + 0.08 * l);
        fichas.push({ ...seVe(k), dibujar: (q) => ficha(c, p.x, p.y, p.r * s, r.duelos[k]?.a, eq, { tam: p.tam, py: p.y + p.r * s * 0.86, brillo: Math.max(1 - av(t, m, 0.9), l * 0.8), alfa: apaga(k, 0.45) * q, nombreAlfa: av(t, m + 0.15, 0.3), dt: esDT(k), sup: esSup(k), tope: p.tope }) });
    }
    const enteras = fichas.filter((x) => x.afuera > 0.001 && x.adentro - x.afuera < 0.001);
    const partidas = fichas.filter((x) => x.adentro - x.afuera >= 0.001);
    if (partidas.length) {
        c.save();
        quad(c, -1, 0, 1, 1);
        c.clip();
        conCamara();
        for (const x of partidas) x.dibujar(x.adentro);
        c.restore();
    }
    bordeBlanco(c);
    const saliendo = partidas.filter((x) => x.afuera > 0.001);
    if (saliendo.length) {
        // Lo que se sale, desde el borde para afuera.
        c.save();
        c.beginPath();
        c.rect(-3000, -3000, 7000, 7000);
        quadDe(c, DENTRO);
        c.clip('evenodd');
        conCamara();
        for (const x of saliendo) x.dibujar(x.afuera);
        c.restore();
    }
    c.save();
    conCamara();
    for (const x of enteras) x.dibujar(x.adentro);
    c.restore();
    encabezado(c, r);
}

// ---------- La cancha: 1920 × 1080, para jugar acostado ----------
const CANCHA = { s: 1.28, cx: 960, cy: 540, ex: 540, ey: 1062 };
export function dibujarIdealCancha(c, t, r, marcas = r.aciertos) {
    const S = c.canvas.width / 1920;
    c.save();
    c.setTransform(S, 0, 0, S, 0, 0);
    const g = c.createRadialGradient(960, 600, 100, 960, 540, 1150);
    g.addColorStop(0, '#1c2a22');
    g.addColorStop(1, '#070a08');
    c.fillStyle = g;
    c.fillRect(0, 0, 1920, 1080);
    c.translate(CANCHA.cx, CANCHA.cy);
    c.scale(CANCHA.s, CANCHA.s);
    c.translate(-CANCHA.ex, -CANCHA.ey);
    escena(c, t, r, marcas);
    c.restore();
}

// ---------- El video: sin fondo, para encima de la grabación ----------
export const ANCHO = 1080, ALTO = 1920;
export const VISTA_IDEAL = { ancho: ANCHO, alto: 960 };
export const SALIDA_IDEAL = { ancho: ANCHO * 2, alto: ALTO * 2 };
export const ENCUADRE_IDEAL = { escala: { min: 0.6, max: 1.2 }, posY: { min: -1600, max: 1600 } };
const VIDEO = { s: 1, pie: 1800 };
function encuadreDe(r) {
    const k = Math.max(ENCUADRE_IDEAL.escala.min, Math.min(ENCUADRE_IDEAL.escala.max, Number(r.escala) || 1));
    const dy = -Math.max(ENCUADRE_IDEAL.posY.min, Math.min(ENCUADRE_IDEAL.posY.max, Number(r.posY) || 0)) / 2;
    return { k, ox: (ANCHO / 2) * (1 - k), oy: (ALTO / 2) * (1 - k) + dy };
}
export function dibujarIdealVideo(c, t, r, marcas = r.aciertos, { fondo = true, recorte = false } = {}) {
    const S0 = c.canvas.width / ANCHO;
    const vista = c.canvas.height < ALTO * S0 - 1; // la vista previa de Rondas: la parte de la gráfica
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (fondo && !recorte) {
        c.fillStyle = MAGENTA;
        c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    } else c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    const Q = encuadreDe(r);
    if (vista) c.translate(0, -Math.round((((VIDEO.pie - 840) * Q.k + Q.oy) * S0) / 2) * 2);
    c.translate(Q.ox * S0, Q.oy * S0);
    c.scale(S0 * Q.k, S0 * Q.k);
    c.translate(ANCHO / 2, VIDEO.pie);
    c.scale(VIDEO.s, VIDEO.s);
    c.translate(-E.cx, -E.yb);
    escena(c, t, r, marcas);
    c.restore();
}
