// La luz y el color de una foto del taller de gráficas (PF, 21/12/2026: «al menos el brillo y el contraste, como en
// Canva»): brillo, contraste, luces, sombras y color, cada uno de -100 a 100. Se hace píxel por píxel, porque el
// `filter` del canvas no anda en todos los iPhone. El blanco sigue blanco y el negro sigue negro (menos al bajar el
// contraste), así un fondo blanco no se ensucia.

export const AJUSTES_LUZ = [['brillo', 'Brillo'], ['contraste', 'Contraste'], ['luces', 'Luces'], ['sombras', 'Sombras'], ['color', 'Color']];

// Solo números enteros de -100 a 100; null si no hay nada para ajustar.
export function luzLimpia(l) {
    const out = {};
    for (const [k] of AJUSTES_LUZ) {
        const v = Math.round(Math.max(-100, Math.min(100, Number(l?.[k]) || 0)));
        if (v) out[k] = v;
    }
    return Object.keys(out).length ? out : null;
}

const sig = (x) => 1 / (1 + Math.exp(-x));
// La curva de tonos: qué queda de cada valor de 0 a 255.
export function curvaDeLuz(l) {
    const b = (l?.brillo ?? 0) / 100, c = (l?.contraste ?? 0) / 100, h = (l?.luces ?? 0) / 100, s = (l?.sombras ?? 0) / 100;
    const t = new Uint8ClampedArray(256);
    for (let i = 0; i < 256; i++) {
        let x = i / 255;
        if (b) x = Math.pow(x, Math.pow(2, -b * 1.1));
        const y = x;
        if (s) x += s * 0.95 * y * (1 - y) ** 3;
        if (h) x += h * 0.95 * (1 - y) * y ** 3;
        if (c > 0) {
            const g = c * 7;
            x = (sig(g * (x - 0.5)) - sig(-g / 2)) / (sig(g / 2) - sig(-g / 2));
        } else if (c < 0) x = 0.5 + (x - 0.5) * (1 + c * 0.6);
        t[i] = Math.round(x * 255);
    }
    return t;
}

// La foto (una imagen o un canvas) con su luz, en un canvas del mismo tamaño. Sin ajustes, la misma foto. De a tiras,
// para no pedirle al celular toda la memoria de una.
export function fotoConLuz(img, luz) {
    const l = luzLimpia(luz);
    if (!l) return img;
    const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const t = curvaDeLuz(l);
    const col = (l.color ?? 0) / 100;
    const k = col > 0 ? 1 + col * 0.9 : 1 + col;
    const TIRA = 256;
    for (let y = 0; y < h; y += TIRA) {
        const parte = ctx.getImageData(0, y, w, Math.min(TIRA, h - y));
        const d = parte.data;
        for (let i = 0; i < d.length; i += 4) {
            const r = t[d[i]], g = t[d[i + 1]], b = t[d[i + 2]];
            if (k === 1) {
                d[i] = r;
                d[i + 1] = g;
                d[i + 2] = b;
            } else {
                const gris = 0.2126 * r + 0.7152 * g + 0.0722 * b;
                d[i] = gris + (r - gris) * k;
                d[i + 1] = gris + (g - gris) * k;
                d[i + 2] = gris + (b - gris) * k;
            }
        }
        ctx.putImageData(parte, 0, y);
    }
    return cv;
}
