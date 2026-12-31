// Lo que se va borrando de a poco (globalAlpha) y además tiene sombra.
//
// En el iPhone, una forma con sombra no se borra de a poco: queda entera hasta que desaparece. En el 11 ideal, cuando la cámara
// dejaba a un jugador, se iban la foto y el nombre y quedaba el disco del color de su equipo (PF, 23/12/2026: «se desaparece la
// foto del jugador y queda la gráfica en celeste… es algo que tenemos que corregir»). Acá están los dos arreglos:
//   enGrupo: algo hecho de varias partes (la ficha: disco, foto, insignia y nombre) se dibuja entero en una hoja aparte y
//     se borra todo junto. Con cada parte por su lado, a mitad de camino se ve el disco a través de la foto.
//   arreglarSombras: en los navegadores de Apple, para todas las formas con sombra de todos los juegos. No cambia nada más.

const hojas = []; // una por nivel: un grupo puede estar adentro de otro
let nivel = 0;
// Dibuja con `dibujar(ctx)` y lo pega con esa transparencia. `caja`: { x0, y0, x1, y1 }, todo lo que ocupa, en las medidas de ahora;
// `aire`, lo que se agrega alrededor, en píxeles (las sombras no se agrandan con la escala).
export function enGrupo(c, alfa, { x0, y0, x1, y1 }, aire, dibujar) {
    if (alfa <= 0) return;
    const m = c.getTransform(), P = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
    const X = P.map((p) => p[0]), Y = P.map((p) => p[1]);
    const a = Math.max(0, Math.floor(Math.min(...X) - aire)), b = Math.max(0, Math.floor(Math.min(...Y) - aire));
    const w = Math.min(c.canvas.width, Math.ceil(Math.max(...X) + aire)) - a, h = Math.min(c.canvas.height, Math.ceil(Math.max(...Y) + aire)) - b;
    if (!(w > 0 && h > 0)) return;
    // Con el espía de js/grafica-quieta.js, que solo anota lo que el motor pide para saber si el cuadro cambió: no hay hoja que
    // pegar; se anota el grupo (dónde, cuánto se ve) y, adentro, lo que lleva.
    if (c.soloAnota) {
        c.anotar('grupo', alfa, a, b, w, h);
        c.save();
        try {
            c.setTransform(m.a, m.b, m.c, m.d, m.e - a, m.f - b);
            dibujar(c);
        } finally {
            c.restore();
            c.anotar('fin del grupo');
        }
        return;
    }
    const x = (hojas[nivel] ??= document.createElement('canvas').getContext('2d')), hoja = x.canvas;
    if (hoja.width < w || hoja.height < h) Object.assign(hoja, { width: Math.max(hoja.width, w), height: Math.max(hoja.height, h) });
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, w, h);
    x.save();
    // Corrida una cantidad entera de píxeles: sale igual que dibujada en su lugar.
    x.setTransform(m.a, m.b, m.c, m.d, m.e - a, m.f - b);
    x.imageSmoothingQuality = c.imageSmoothingQuality;
    nivel++;
    try {
        dibujar(x);
    } finally {
        nivel--;
        x.restore();
    }
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.shadowColor = 'rgba(0,0,0,0)';
    c.shadowBlur = c.shadowOffsetX = c.shadowOffsetY = 0;
    c.globalAlpha *= alfa;
    c.drawImage(hoja, 0, 0, w, h, a, b, w, h);
    c.restore();
}

const transparente = (color) => /^#[0-9a-f]{6}00$/i.test(color) || /,\s*0\)$/.test(color);
const conSombra = (c) => (c.shadowBlur || c.shadowOffsetX || c.shadowOffsetY) && !transparente(c.shadowColor);
// El mismo color con la transparencia adentro, o null si no es un color liso.
function colorCon(color, alfa) {
    if (typeof color !== 'string') return null;
    const h = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color);
    if (h) return `rgba(${h.slice(1).map((x) => parseInt(x, 16)).join(',')},${alfa})`;
    const n = /^rgba?\(([^)]+)\)$/.exec(color)?.[1].split(',').map(Number);
    return n?.length >= 3 && n.every(Number.isFinite) ? `rgba(${n.slice(0, 3).join(',')},${(n[3] ?? 1) * alfa})` : null;
}
// Con el color ya transparente la sombra sale igual de borrada, sin globalAlpha. A una imagen (o un degradé) se la dibuja en
// una hoja aparte, entera, y se pega con la transparencia.
export function arreglarSombras(P = CanvasRenderingContext2D.prototype) {
    const de = { fill: 'fillStyle', fillRect: 'fillStyle', fillText: 'fillStyle', stroke: 'strokeStyle', strokeRect: 'strokeStyle', strokeText: 'strokeStyle' };
    for (const [que, estilo] of Object.entries(de)) {
        const original = P[que];
        P[que] = function (...a) {
            const alfa = this.globalAlpha;
            if (alfa >= 1 || alfa <= 0 || !conSombra(this)) return original.apply(this, a);
            const antes = this[estilo], color = colorCon(antes, alfa);
            if (!color) return original.apply(this, a);
            this.globalAlpha = 1;
            this[estilo] = color;
            original.apply(this, a);
            this[estilo] = antes;
            this.globalAlpha = alfa;
        };
    }
    const imagen = P.drawImage;
    P.drawImage = function (...a) {
        const alfa = this.globalAlpha;
        if (alfa >= 1 || alfa <= 0 || !conSombra(this)) return imagen.apply(this, a);
        const im = a[0], [x, y, w, h] = a.length >= 9 ? a.slice(5) : [a[1], a[2], a[3] ?? im.displayWidth ?? im.naturalWidth ?? im.width, a[4] ?? im.displayHeight ?? im.naturalHeight ?? im.height];
        const sombra = { shadowColor: this.shadowColor, shadowBlur: this.shadowBlur, shadowOffsetX: this.shadowOffsetX, shadowOffsetY: this.shadowOffsetY };
        enGrupo(this, 1, { x0: Math.min(x, x + w), y0: Math.min(y, y + h), x1: Math.max(x, x + w), y1: Math.max(y, y + h) }, sombra.shadowBlur * 2 + Math.abs(sombra.shadowOffsetX) + Math.abs(sombra.shadowOffsetY) + 2, (c) => {
            Object.assign(c, sombra);
            imagen.apply(c, a);
        });
    };
}
// En el iPhone, el iPad y el Mac con Safari (también las apps que lo usan).
if (typeof CanvasRenderingContext2D !== 'undefined' && /^Apple/.test(navigator.vendor)) arreglarSombras();
