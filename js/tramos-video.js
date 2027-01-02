// Armar de nuevo solo el tramo que cambió: las cuentas (PF, 31/12/2026: «si después de armar corregís una marca… hoy se arma
// todo otra vez. Se puede guardar el video por tramos y rehacer solo el tramo tocado; el resto queda idéntico porque es el
// mismo archivo»).
//
// El video armado está hecho de tramos: cada uno arranca en un cuadro clave y llega hasta el siguiente (hay uno cada 2
// segundos y en cada corte), y se puede abrir solo, sin los demás. De cada tramo se guarda, junto al video (js/armados.js):
//   { t: el segundo de la cámara de su primer cuadro, n: cuántos cuadros tiene, f: su huella }
// La huella de un tramo sale de la de cada uno de sus cuadros: qué cuadro de la cámara es, cómo va encuadrado y lo que lleva
// dibujado encima (la gráfica, el logo, los subtítulos: la lista de pedidos que anota el espía, js/grafica-quieta.js). No
// depende de en qué momento del video terminado cae: si se saca un pedazo de antes, el tramo sigue siendo el mismo.
//
// Al armar de nuevo, se recorren los cuadros que van a salir. Donde arranca un tramo viejo cuya huella es la misma, ese tramo
// se copia del video anterior tal cual, sin abrir la cámara ni comprimir nada; lo demás se arma como siempre. Lo que no se
// puede asegurar (una huella que no se pudo sacar) se arma de nuevo.
//
// Acá no se toca ningún archivo: son las cuentas. El armado, en js/camara.js.

import { cuentaDeTexto } from './grafica-quieta.js';

// Para las pruebas (y por si hiciera falta): con `false`, siempre se arma todo, como antes.
let prendidos = true;
export const usarTramos = (si) => (prendidos = Boolean(si));
export const hayTramos = () => prendidos;

const micro = (t) => Math.round(t * 1e6);
// La huella de un tramo, de las de sus cuadros (null si alguna no se pudo sacar).
export const huellaDeTramo = (huellas) => (huellas.some((h) => h === null || h === undefined) ? null : cuentaDeTexto(huellas.join('\n')));

// Los tramos de un video recién armado, de lo que se anotó de cada cuadro al comprimirlo.
//   cuadros: Map de (momento en el terminado, en microsegundos) → [t de la cámara, ¿se pidió cuadro clave?, huella]
export function tramosDe(cuadros) {
    const tramos = [];
    for (const [, [t, clave, h]] of [...cuadros.entries()].sort((a, b) => a[0] - b[0])) {
        if (clave || !tramos.length) tramos.push({ t, hs: [] });
        tramos.at(-1).hs.push(h);
    }
    return tramos.map(({ t, hs }) => ({ t: micro(t), n: hs.length, f: huellaDeTramo(hs) }));
}

// El plan para armar de nuevo.
//   partes: [{ desde, hasta }], lo que sale, en orden · tiempos(i): los segundos de la cámara de cada cuadro de la parte i, en
//   orden · huella(t, i, p): la del cuadro p de la parte i (o null) · cps · viejos: los tramos del video anterior, en su orden.
// Devuelve { tramos: [{ i, p (desde qué cuadro de la parte), n, t, f, viejo (cuál del anterior se copia, o -1: se arma),
//   ts: [el momento de cada cuadro en el terminado, en microsegundos] }], copiados, cuadros, cuadrosCopiados }.
// Los momentos y los cuadros clave de lo que se arma salen de la misma cuenta que al armar todo (js/camara.js): cada parte
// arranca con cuadro clave, y después hay uno cada 2 segundos. Un tramo que se arma se corta antes si ahí arranca uno viejo
// que se puede copiar: así, después de un pedazo cambiado, se vuelve a aprovechar lo que sigue.
export function planDeTramos({ partes, tiempos, huella, cps, viejos }) {
    const donde = new Map(); // el segundo de la cámara donde arranca cada tramo viejo → cuáles son
    let muestra = 0;
    const lugares = viejos.map((v) => {
        const desde = muestra;
        muestra += v.n;
        return desde;
    });
    viejos.forEach((v, g) => v.f && donde.set(v.t, [...(donde.get(v.t) ?? []), g]));
    const tramos = [];
    let va = 0, k = 0, ultimo = 0, copiados = 0, cuadros = 0, cuadrosCopiados = 0;
    for (const [i, { desde, hasta }] of partes.entries()) {
        const T = tiempos(i), H = T.map((t, p) => huella(t, i, p));
        // ¿Arranca acá un tramo viejo que se puede copiar? Tiene que entrar entero en esta parte y dar la misma huella.
        const copiable = (p) => (donde.get(micro(T[p])) ?? []).find((g) => p + viejos[g].n <= T.length && huellaDeTramo(H.slice(p, p + viejos[g].n)) === viejos[g].f) ?? -1;
        const momento = (t) => {
            const ts = k ? Math.max(ultimo + 1, micro(va + t - desde)) : 0;
            k++;
            ultimo = ts;
            return ts;
        };
        for (let p = 0; p < T.length;) {
            const g = copiable(p);
            if (g >= 0) {
                const n = viejos[g].n;
                tramos.push({ i, p, n, t: micro(T[p]), f: viejos[g].f, viejo: g, muestra: lugares[g], ts: T.slice(p, p + n).map(momento) });
                copiados++;
                cuadrosCopiados += n;
                cuadros += n;
                p += n;
                continue;
            }
            // Se arma: hasta el próximo cuadro clave (a los 2 segundos), el final de la parte, o donde arranque uno copiable.
            const ts = [momento(T[p])];
            let q = p + 1;
            for (; q < T.length; q++) {
                const sigue = k ? Math.max(ultimo + 1, micro(va + T[q] - desde)) : 0;
                if (sigue - ts[0] >= 2e6 || copiable(q) >= 0) break;
                ts.push(momento(T[q]));
            }
            tramos.push({ i, p, n: q - p, t: micro(T[p]), f: huellaDeTramo(H.slice(p, q)), viejo: -1, muestra: -1, ts });
            cuadros += q - p;
            p = q;
        }
        va += hasta - desde;
    }
    return { tramos, copiados, cuadros, cuadrosCopiados, durar: Math.round(1e6 / cps) };
}
