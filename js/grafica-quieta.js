// La gráfica quieta no se dibuja de nuevo (PF, 31/12/2026: que armar el video gaste menos batería, sin tocar la calidad).
//
// La gráfica de cada juego va en una capa aparte (un lienzo transparente) que después se pone encima de la cámara, cuadro
// por cuadro. Antes, esa capa se borraba y se dibujaba entera en cada cuadro, aunque la cancha estuviera quieta varios
// segundos. Ahora, antes de dibujar, se le pregunta al motor qué dibujaría: se lo hace dibujar sobre un «espía», un
// contexto de mentira de 1 × 1 punto que anota cada cosa que el motor le pide (cada medida, cada color, cada texto, cada
// imagen). Si la lista de pedidos es idéntica a la del cuadro que ya está en la capa, la capa se deja como está. Si no,
// se borra y se dibuja como siempre.
//
// Sale el mismo video, píxel por píxel: cuando algo cambia se dibuja igual que antes, y cuando no, se usa el mismo
// dibujo. La capa se deja recién cuando ya se dibujó DOS veces seguidas con la misma lista: el contexto se acuerda de lo
// que le dejó el cuadro anterior (un color, un grosor de línea), y un motor que no pone todo de nuevo podría dibujar el
// primer cuadro de un tramo quieto distinto del segundo. Del segundo en adelante ya no cambia: lo que quedó puesto es lo
// que deja esa misma lista. Así la capa es la misma que si se hubiera dibujado en todos los cuadros.
// Lo que no se puede asegurar no se da por quieto:
//   - Un lienzo aparte del motor (una capa suya) puede haber cambiado por dentro sin que el espía se entere: si el motor
//     dibuja uno, ese cuadro se dibuja siempre. Los que se arman una vez y no cambian más se anotan con `marcarFija`. Los
//     grupos que se borran de a poco (enGrupo, en js/sombras.js) le cuentan al espía lo que llevan adentro.
//   - Lo mismo con un video, un cuadro de video o un trazo armado aparte (Path2D) sin anotar.
//   - Si el motor mira los puntos del lienzo (getImageData) o le escribe puntos sueltos, ese cuadro se dibuja siempre.
//   - Una imagen que todavía no cargó no es la misma que cargada: la lista anota su tamaño.
//   - Cuando termina de cargar una letra, se empieza de nuevo: el mismo texto se ve distinto.
// Lo prueba `pruebas/tmp/v32/quieta.mjs`: con una ronda de cada juego, cuadro por cuadro, la capa que queda es idéntica
// a la dibujada de cero.

// Los lienzos (y trazos) que se arman una vez y no cambian más: se pueden dar por iguales de un cuadro al otro.
const fijas = new WeakSet();
export const marcarFija = (cosa) => {
    if (cosa && typeof cosa === 'object') fijas.add(cosa);
    return cosa;
};

// Para las pruebas (y por si hiciera falta): con `false`, todo se dibuja siempre, como antes.
let prendida = true;
export const usarQuieta = (si) => (prendida = Boolean(si));

// Cada letra que termina de cargar cambia cómo se ve un texto ya pedido.
let epoca = 0;
if (typeof document !== 'undefined') document.fonts?.addEventListener?.('loadingdone', () => epoca++);

// Un número para cada imagen, lienzo fijo o trazo: el mismo objeto, el mismo número.
const numeros = new WeakMap();
let cuantos = 0;
const numeroDe = (o) => {
    let n = numeros.get(o);
    if (!n) numeros.set(o, (n = ++cuantos));
    return n;
};
const es = (v, Clase) => typeof Clase !== 'undefined' && v instanceof Clase;
// Lo que solo pregunta y no cambia nada: no hace falta anotarlo.
const PREGUNTAN = new Set(['measureText', 'getTransform', 'getLineDash', 'getContextAttributes']);
// Lo que mira o escribe puntos sueltos: con el espía (de 1 × 1) no se puede saber qué pasaría.
const PUNTOS = new Set(['getImageData', 'putImageData', 'createImageData', 'isPointInPath', 'isPointInStroke', 'drawFocusIfNeeded']);

// El espía: un contexto de verdad, de 1 × 1, que recibe todo (así las medidas de los textos, los degradés y el estado son
// los de verdad) y, de paso, anota la lista de pedidos.
function espia() {
    const lienzo = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(1, 1) : Object.assign(document.createElement('canvas'), { width: 1, height: 1 });
    const real = lienzo.getContext('2d');
    const medidas = { width: 1, height: 1 };
    const funciones = new Map();
    let lista = [], dudoso = false, hondo = 0, propios = new Map();
    const valor = (v) => {
        if (v === null || v === undefined) return v;
        const t = typeof v;
        if (t === 'number' || t === 'string' || t === 'boolean') return v;
        if (t !== 'object') return void (dudoso = true);
        if (propios.has(v)) return propios.get(v); // un degradé o una trama pedidos en este cuadro
        if (es(v, HTMLImageElement)) return `im${numeroDe(v)}:${v.complete ? v.naturalWidth : 0}`;
        if (es(v, ImageBitmap)) return `mapa${numeroDe(v)}:${v.width}`;
        if (fijas.has(v)) return `fija${numeroDe(v)}`;
        if (es(v, DOMMatrixReadOnly)) return `m${v.a},${v.b},${v.c},${v.d},${v.e},${v.f}`;
        if (Array.isArray(v)) return `[${v.map(valor).join(',')}]`;
        if (Object.getPrototypeOf(v) === Object.prototype) return `{${Object.keys(v).sort().map((k) => `${k}:${valor(v[k])}`).join(',')}}`;
        return void (dudoso = true); // un lienzo o un video que pueden haber cambiado, un trazo sin anotar, otra cosa
    };
    // Para lo que el motor dibuja en una hoja suya y después pega (enGrupo, en js/sombras.js): en vez de pegar una hoja que
    // el espía no puede mirar, anota acá mismo qué va adentro del grupo, dónde y con cuánta transparencia.
    const anotar = (...valores) => {
        for (const v of valores) lista.push(valor(v));
    };
    const ctx = new Proxy(real, {
        get(_, k) {
            if (k === 'canvas') return medidas;
            if (k === 'soloAnota') return true;
            if (k === 'anotar') return anotar;
            const v = real[k];
            if (typeof v !== 'function') return v;
            let f = funciones.get(k);
            if (!f) funciones.set(k, (f = (...a) => {
                if (PREGUNTAN.has(k)) return v.apply(real, a);
                if (PUNTOS.has(k)) dudoso = true;
                lista.push(k, a.length);
                for (const x of a) lista.push(valor(x));
                if (k === 'save') hondo++;
                else if (k === 'restore' && hondo > 0) hondo--;
                const sale = v.apply(real, a);
                if (es(sale, CanvasGradient) || es(sale, CanvasPattern)) {
                    const nombre = `tinta${lista.length}`;
                    propios.set(sale, nombre);
                    if (sale.addColorStop) sale.addColorStop = (donde, color) => {
                        lista.push('parada', nombre, donde, color);
                        CanvasGradient.prototype.addColorStop.call(sale, donde, color);
                    };
                }
                return sale;
            }));
            return f;
        },
        set(_, k, v) {
            lista.push('=', k, valor(v));
            real[k] = v;
            return true;
        }
    });
    return {
        ctx,
        // Hace dibujar al motor sobre el espía y devuelve la lista de pedidos, o null si no se puede dar por segura.
        mirar(w, h, antes, pintar) {
            lista = [w, h, epoca];
            dudoso = false;
            hondo = 0;
            propios = new Map();
            medidas.width = w;
            medidas.height = h;
            real.save();
            try {
                real.setTransform(1, 0, 0, 1, 0, 0);
                real.beginPath();
                antes?.(ctx);
                pintar(ctx);
            } catch {
                dudoso = true; // lo que falle, que falle al dibujar de verdad, como siempre
            } finally {
                while (hondo-- > 0) real.restore();
                real.restore();
            }
            return dudoso ? null : lista;
        }
    };
}
const iguales = (a, b) => {
    if (!a || !b || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
};

// Una capa: el lienzo transparente donde va la gráfica.
//   con(w, h, pintar, { antes, vista }): deja en la capa, de w × h, lo que dibuja `pintar(ctx)` y devuelve el lienzo.
//     antes(ctx): lo que se le pone al contexto antes de dibujar (la medida). vista(ctx): el contexto que recibe el motor
//     (el mismo, o uno que lo envuelve). Los dos se usan igual con el espía y con el de verdad. mirar: false, para un
//     motor que todavía no se comprobó con una ronda de muestra: se dibuja siempre, como antes.
//   cuenta: cuántos cuadros se dibujaron, cuántos quedaron como estaban y cuántos no se pudieron mirar.
export function capaQuieta() {
    let lienzo = null, x = null, lista = null, veces = 0, miron = null; // veces: cuántas seguidas se dibujó con esa lista
    const vistas = new WeakMap(), cuenta = { dibujados: 0, quietos: 0, dudosos: 0 };
    const vistaDe = (ctx, vista) => {
        if (!vista) return ctx;
        if (!vistas.has(ctx)) vistas.set(ctx, vista(ctx));
        return vistas.get(ctx);
    };
    return {
        cuenta,
        con(w, h, pintar, { antes = null, vista = null, mirar = true } = {}) {
            if (!lienzo || lienzo.width !== w || lienzo.height !== h) {
                lienzo = Object.assign(document.createElement('canvas'), { width: w, height: h });
                x = lienzo.getContext('2d');
                lista = null;
            }
            let nueva = null, misma = false;
            if (prendida && mirar) {
                miron ??= espia();
                nueva = miron.mirar(w, h, antes, (ctx) => pintar(vistaDe(ctx, vista)));
                misma = Boolean(nueva) && iguales(nueva, lista);
                if (misma && veces >= 2) {
                    cuenta.quietos++;
                    return lienzo;
                }
                if (!nueva) cuenta.dudosos++;
            }
            // Como siempre: la capa limpia, y el motor dibuja.
            lista = null; // si el dibujo falla a mitad de camino, la capa no vale
            x.setTransform(1, 0, 0, 1, 0, 0);
            x.globalAlpha = 1;
            x.globalCompositeOperation = 'source-over';
            x.clearRect(0, 0, w, h);
            antes?.(x);
            pintar(vistaDe(x, vista));
            lista = nueva;
            veces = misma ? veces + 1 : 1;
            cuenta.dibujados++;
            return lienzo;
        }
    };
}
