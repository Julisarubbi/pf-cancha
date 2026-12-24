// Las imágenes chiquitas, nítidas (PF, 23/12/2026: «se ve como todo muy pixeleado… la gráfica tiene que salir en la mayor resolución
// posible, no solamente en este formato, sino en todos los juegos»). Al achicar mucho una imagen de un solo golpe (una gráfica de 500
// puntos a los 110 que mide en la barra), el navegador mira unos pocos puntos y saltea el resto: a las letras les faltaban pedazos y los
// bordes quedaban serruchados. Acá se guarda cada imagen también a la mitad, a la cuarta parte… (cada una, el promedio exacto de la
// anterior) y se dibuja desde la más chica que alcance: entran todos los puntos y, encima, es más liviano que achicar la grande.
//
// Vale para todos los juegos, en la cancha, en las vistas y en los videos: se cambia `drawImage` una vez, como en js/sombras.js (que va
// después de este). Solo para imágenes ya cargadas y para los lienzos que se avisan con `quietoAsi` (los que no cambian más); si no hace
// falta achicar a menos de la mitad, no hace nada.
const P = CanvasRenderingContext2D.prototype, original = P.drawImage;
const niveles = new WeakMap(), quietos = new WeakSet();
export const quietoAsi = (lienzo) => (lienzo instanceof HTMLCanvasElement && quietos.add(lienzo), lienzo); // (o null: todavía no está)

function mitades(im, w, h) {
    let L = niveles.get(im);
    if (!L || L.w !== w || L.h !== h || L.src !== im.currentSrc) niveles.set(im, (L = { w, h, src: im.currentSrc, hechas: [] }));
    return L.hechas;
}
// La versión para dibujarla `k` veces más chica (k < 0,5): la última mitad que todavía es más grande que lo que se pide.
function version(im, w, h, k) {
    const hechas = mitades(im, w, h);
    let cual = null, cw = w, ch = h;
    for (let n = 0; n < 7 && k < 0.5 && Math.min(cw, ch) >= 8; n++, k *= 2) {
        const mw = Math.ceil(cw / 2), mh = Math.ceil(ch / 2);
        if (!hechas[n]) {
            const cv = Object.assign(document.createElement('canvas'), { width: mw, height: mh }), c = cv.getContext('2d');
            c.imageSmoothingQuality = 'low'; // justo a la mitad, es el promedio de cada 2 × 2
            original.call(c, cual ?? im, 0, 0, cw, ch, 0, 0, mw, mh);
            hechas[n] = cv;
        }
        cual = hechas[n];
        cw = mw;
        ch = mh;
    }
    return cual;
}

P.drawImage = function (im, ...a) {
    const foto = im instanceof HTMLImageElement;
    if (a.length < 4 || !(foto ? im.complete : quietos.has(im)) || !this.imageSmoothingEnabled) return original.call(this, im, ...a);
    const w = foto ? im.naturalWidth : im.width, h = foto ? im.naturalHeight : im.height;
    const [sx, sy, sw, sh, dx, dy, dw, dh] = a.length >= 8 ? a : [0, 0, w, h, ...a];
    if (!(w > 0 && h > 0 && sw > 0 && sh > 0)) return original.call(this, im, ...a);
    const m = this.getTransform(), k = Math.max((Math.abs(dw) * Math.hypot(m.a, m.b)) / sw, (Math.abs(dh) * Math.hypot(m.c, m.d)) / sh);
    if (!(k > 0 && k < 0.5)) return original.call(this, im, ...a);
    const v = version(im, w, h, k);
    if (!v) return original.call(this, im, ...a);
    const qx = v.width / w, qy = v.height / h;
    return original.call(this, v, sx * qx, sy * qy, sw * qx, sh * qy, dx, dy, dw, dh);
};
