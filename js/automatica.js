// La automática del taller de gráficas (PF, 19/12/2026): acomoda sola la foto de un jugador en el círculo, como la «fila
// 1» de las pruebas: la cabeza del mismo tamaño que en las gráficas de Canva de PF y centrada, sin contar el pelo suelto.
// Es la misma regla que se probó en Python con 19 jugadores, hecha acá para que ande en el celular y sin señal.
//
// Usa dos modelos chicos que corren en el navegador con onnxruntime-web (js/vendor/ort/, se guarda con todo lo demás
// para andar sin señal):
//   modelos/yunet.onnx: encuentra la cara (YuNet, de OpenCV, con la entrada de tamaño libre), con los ojos y la boca;
//   modelos/persona.onnx: separa a la persona del fondo (el modelo de selfie de MediaPipe, pasado a ONNX: da lo mismo
//   que el original).
//
// La regla, en la gráfica de 3375: se arma la gráfica a 1125, se mide y se corrige hasta 6 veces, hasta que el tamaño
// quede a menos de 1 % y la posición a menos de 10 px de lo que buscamos (las medianas de las 14 gráficas de PF):
//   tamaño: el promedio (geométrico) de ojos a boca, el alto de la caja de la cara y la raíz del área de la cabeza;
//   altura: el medio entre lo más alto de la cabeza y los ojos;
//   costado: un cuarto del centro de la cara y tres cuartos del centro de la cabeza.
// La cabeza sale de la persona: se le saca el pelo que sobresale (una apertura con un círculo del 25 % del ancho de la
// cara) y se corta en el mentón (ojos + 1,8 veces la distancia de ojos a boca).

const N = 3375;
const C = N / 2;
const R_FOTO = 1567;
const LADO = 1125; // donde se mide, como en las pruebas
const OBJ = { ojosBoca: 529.2701416015625, cajaAlto: 1462.8136596679688, raizArea: 1533.7042489034543, V: 858.7855834960938, H: 1730.7092129533958 };

let motor = null;
export function prepararAutomatica() {
    if (!motor) {
        motor = (async () => {
            const ort = await import('./vendor/ort/ort.wasm.min.mjs');
            ort.env.wasm.numThreads = 1;
            ort.env.wasm.wasmPaths = new URL('./vendor/ort/', import.meta.url).href;
            const opciones = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
            const [cara, persona] = await Promise.all([
                ort.InferenceSession.create(new URL('../modelos/yunet.onnx', import.meta.url).href, opciones),
                ort.InferenceSession.create(new URL('../modelos/persona.onnx', import.meta.url).href, opciones)
            ]);
            return { ort, cara, persona };
        })();
        motor.catch(() => (motor = null));
    }
    return motor;
}

// ---------- Dibujar ----------
function lienzo(w, h) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    return cv;
}
// La foto a escala, para buscar la cara (como cv2.resize a 1125 de lado).
function achicar(img, w, h, lado) {
    const k = lado / Math.max(w, h);
    const cv = lienzo(Math.round(w * k), Math.round(h * k));
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, cv.width, cv.height);
    return { cv, k };
}
// La gráfica de 1125 con la foto puesta con M (de la foto a 1125); afuera de la foto, la foto reflejada (como el
// BORDER_REFLECT de las pruebas).
function armar(img, w, h, M) {
    const cv = lienzo(LADO, LADO);
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    for (const ix of [-1, 0, 1]) {
        for (const iy of [-1, 0, 1]) {
            const sx = ix ? -1 : 1;
            const sy = iy ? -1 : 1;
            const ox = ix === -1 ? 0 : ix === 1 ? 2 * w : 0;
            const oy = iy === -1 ? 0 : iy === 1 ? 2 * h : 0;
            // espejo: x' = sx·x + ox, y' = sy·y + oy, después M
            const a = M[0] * sx;
            const d = M[3] * sy;
            ctx.setTransform(a, 0, 0, d, M[0] * ox + M[4], M[3] * oy + M[5]);
            ctx.drawImage(img, 0, 0, w, h);
        }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return cv;
}

// Afuera del círculo de la foto, blanco: así era la gráfica donde se midió en las pruebas.
function blancoAfuera(cv) {
    const ctx = cv.getContext('2d');
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, LADO, LADO);
    ctx.arc(LADO / 2, LADO / 2, (R_FOTO * LADO) / N, 0, 2 * Math.PI, true);
    ctx.fillStyle = '#fff';
    ctx.fill('evenodd');
    ctx.restore();
}

// ---------- La cara (YuNet) ----------
// Como cv.FaceDetectorYN: la imagen en BGR de 0 a 255, completada hasta múltiplo de 32; de cada paso (8, 16, 32), las
// cajas con puntaje √(cls·obj) ≥ 0,6; sin repetidas (NMS 0,3); la más grande. Devuelve [x, y, w, h, ojoD x, y, ojoI x, y,
// nariz x, y, boca D x, y, boca I x, y] en píxeles de `cv`.
async function buscarCara(m, cv) {
    const W = cv.width;
    const H = cv.height;
    const PW = Math.ceil(W / 32) * 32;
    const PH = Math.ceil(H / 32) * 32;
    const px = cv.getContext('2d').getImageData(0, 0, W, H).data;
    const x = new Float32Array(3 * PH * PW);
    const plano = PH * PW;
    for (let y = 0; y < H; y++) {
        for (let xx = 0; xx < W; xx++) {
            const o = (y * W + xx) * 4;
            const i = y * PW + xx;
            x[i] = px[o + 2];
            x[plano + i] = px[o + 1];
            x[2 * plano + i] = px[o];
        }
    }
    const salida = await m.cara.run({ input: new m.ort.Tensor('float32', x, [1, 3, PH, PW]) });
    const cajas = [];
    for (const st of [8, 16, 32]) {
        const cols = PW / st;
        const filas = PH / st;
        const cls = salida[`cls_${st}`].data;
        const obj = salida[`obj_${st}`].data;
        const bb = salida[`bbox_${st}`].data;
        const kp = salida[`kps_${st}`].data;
        for (let i = 0; i < filas * cols; i++) {
            const sc = Math.sqrt(Math.min(Math.max(cls[i], 0), 1) * Math.min(Math.max(obj[i], 0), 1));
            if (sc < 0.6) continue;
            const r = Math.floor(i / cols);
            const c = i % cols;
            const cx = (c + bb[i * 4]) * st;
            const cy = (r + bb[i * 4 + 1]) * st;
            const w = Math.exp(bb[i * 4 + 2]) * st;
            const h = Math.exp(bb[i * 4 + 3]) * st;
            const caja = [cx - w / 2, cy - h / 2, w, h];
            for (let j = 0; j < 5; j++) caja.push((c + kp[i * 10 + 2 * j]) * st, (r + kp[i * 10 + 2 * j + 1]) * st);
            caja.push(sc);
            cajas.push(caja);
        }
    }
    cajas.sort((a, b) => b[14] - a[14]);
    const quedan = [];
    for (const a of cajas) {
        const choca = quedan.some((b) => {
            const xx = Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]));
            const yy = Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
            return (xx * yy) / (a[2] * a[3] + b[2] * b[3] - xx * yy) > 0.3;
        });
        if (!choca) quedan.push(a);
    }
    if (!quedan.length) return null;
    return quedan.reduce((m2, b) => (b[2] * b[3] > m2[2] * m2[3] ? b : m2)).slice(0, 14);
}

// ---------- La persona ----------
// La probabilidad de persona en 256 × 256, de la gráfica entera (RGB de 0 a 1).
async function buscarPersona(m, cv) {
    const chico = lienzo(256, 256);
    const ctx = chico.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(cv, 0, 0, 256, 256);
    const img = ctx.getImageData(0, 0, 256, 256);
    rellenarAfuera(img.data);
    const px = img.data;
    const x = new Float32Array(3 * 65536);
    for (let i = 0; i < 65536; i++) {
        x[i] = px[i * 4] / 255;
        x[65536 + i] = px[i * 4 + 1] / 255;
        x[131072 + i] = px[i * 4 + 2] / 255;
    }
    const salida = await m.persona.run({ entrada: new m.ort.Tensor('float32', x, [1, 3, 256, 256]) });
    return salida.salida.data;
}

// Afuera del círculo (256 × 256), el color del borde de la foto en esa dirección, suavizado: hace las veces del
// cv2.inpaint de las pruebas, que rellenaba ese blanco antes de buscar a la persona.
function rellenarAfuera(px) {
    const L = 256;
    const c = L / 2;
    const borde = ((R_FOTO - 4) * L) / N;
    const tomar = (fx, fy, k) => {
        const x0 = Math.max(0, Math.min(L - 1, Math.floor(fx)));
        const y0 = Math.max(0, Math.min(L - 1, Math.floor(fy)));
        const x1 = Math.min(L - 1, x0 + 1);
        const y1 = Math.min(L - 1, y0 + 1);
        const tx = fx - x0;
        const ty = fy - y0;
        return (px[(y0 * L + x0) * 4 + k] * (1 - tx) + px[(y0 * L + x1) * 4 + k] * tx) * (1 - ty) + (px[(y1 * L + x0) * 4 + k] * (1 - tx) + px[(y1 * L + x1) * 4 + k] * tx) * ty;
    };
    const afuera = new Uint8Array(L * L);
    const nuevo = new Float32Array(L * L * 3);
    for (let y = 0; y < L; y++) {
        for (let x = 0; x < L; x++) {
            const dx = x + 0.5 - c;
            const dy = y + 0.5 - c;
            const r = Math.hypot(dx, dy);
            if (r <= borde) continue;
            afuera[y * L + x] = 1;
            const fx = c + (dx / r) * (borde - 1) - 0.5;
            const fy = c + (dy / r) * (borde - 1) - 0.5;
            for (let k = 0; k < 3; k++) nuevo[(y * L + x) * 3 + k] = tomar(fx, fy, k);
        }
    }
    // Suavizar solo lo rellenado (un promedio de 9 × 9, dos veces).
    for (let vez = 0; vez < 2; vez++) {
        const copia = nuevo.slice();
        for (let y = 0; y < L; y++) {
            for (let x = 0; x < L; x++) {
                if (!afuera[y * L + x]) continue;
                const s = [0, 0, 0];
                let n = 0;
                for (let yy = Math.max(0, y - 4); yy <= Math.min(L - 1, y + 4); yy++) {
                    for (let xx = Math.max(0, x - 4); xx <= Math.min(L - 1, x + 4); xx++) {
                        if (!afuera[yy * L + xx]) continue;
                        for (let k = 0; k < 3; k++) s[k] += copia[(yy * L + xx) * 3 + k];
                        n++;
                    }
                }
                for (let k = 0; k < 3; k++) nuevo[(y * L + x) * 3 + k] = s[k] / n;
            }
        }
    }
    for (let i = 0; i < L * L; i++) {
        if (!afuera[i]) continue;
        for (let k = 0; k < 3; k++) px[i * 4 + k] = nuevo[i * 3 + k];
    }
}

// ---------- Medir ----------
// La distancia (al cuadrado) de cada punto al punto marcado más cercano (Felzenszwalb y Huttenlocher), en una fila o
// columna; con eso, la distancia en todo el plano.
function distancia1D(f, n, d, v, z) {
    let k = 0;
    v[0] = 0;
    z[0] = -Infinity;
    z[1] = Infinity;
    for (let q = 1; q < n; q++) {
        let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
        while (s <= z[k]) {
            k--;
            s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
        }
        k++;
        v[k] = q;
        z[k] = s;
        z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
        while (z[k + 1] < q) k++;
        d[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
    }
}
// Para cada punto, la distancia al cuadrado al punto más cercano donde `es` vale 1.
function distancias(es, W, H) {
    const INF = 1e20;
    const out = new Float64Array(W * H);
    const n = Math.max(W, H);
    const f = new Float64Array(n);
    const d = new Float64Array(n);
    const v = new Int32Array(n);
    const z = new Float64Array(n + 1);
    for (let x = 0; x < W; x++) {
        for (let y = 0; y < H; y++) f[y] = es[y * W + x] ? 0 : INF;
        distancia1D(f, H, d, v, z);
        for (let y = 0; y < H; y++) out[y * W + x] = d[y];
    }
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) f[x] = out[y * W + x];
        distancia1D(f, W, d, v, z);
        for (let x = 0; x < W; x++) out[y * W + x] = d[x];
    }
    return out;
}
// Lo marcado que está unido (8 vecinos) al punto (sx, sy). Si el punto no está marcado, queda todo como estaba.
function soloLoUnido(m, W, H, sx, sy) {
    if (sx < 0 || sy < 0 || sx >= W || sy >= H || !m[sy * W + sx]) return m;
    const sale = new Uint8Array(W * H);
    const pila = [sy * W + sx];
    sale[sy * W + sx] = 1;
    while (pila.length) {
        const i = pila.pop();
        const x = i % W;
        const y = (i - x) / W;
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                const xx = x + dx;
                const yy = y + dy;
                if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
                const j = yy * W + xx;
                if (m[j] && !sale[j]) {
                    sale[j] = 1;
                    pila.push(j);
                }
            }
        }
    }
    return sale;
}
// Las medidas de la cabeza en la gráfica de 1125, pasadas a la de 3375.
function medidas(cara, prob) {
    const [x, , w, h, oDx, oDy, oIx, oIy, , , bDx, bDy, bIx, bIy] = cara;
    const ojos = [(oDx + oIx) / 2, (oDy + oIy) / 2];
    const boca = [(bDx + bIx) / 2, (bDy + bIy) / 2];
    const em = Math.hypot(boca[0] - ojos[0], boca[1] - ojos[1]);
    const menton = ojos[1] + em * 1.8;
    // La persona en 1125 (subida con interpolación lineal, como cv2.resize), solo adentro del círculo.
    const W = LADO;
    let m = new Uint8Array(W * W);
    const rDisco = (R_FOTO * W) / N;
    const c = W / 2;
    const esc = 256 / W;
    for (let y = 0; y < W; y++) {
        const fy = Math.min(Math.max((y + 0.5) * esc - 0.5, 0), 255);
        const y0 = Math.floor(fy);
        const y1 = Math.min(y0 + 1, 255);
        const ty = fy - y0;
        for (let xx = 0; xx < W; xx++) {
            if (Math.hypot(xx - c + 0.5, y - c + 0.5) >= rDisco) continue;
            const fx = Math.min(Math.max((xx + 0.5) * esc - 0.5, 0), 255);
            const x0 = Math.floor(fx);
            const x1 = Math.min(x0 + 1, 255);
            const tx = fx - x0;
            const p = (prob[y0 * 256 + x0] * (1 - tx) + prob[y0 * 256 + x1] * tx) * (1 - ty) + (prob[y1 * 256 + x0] * (1 - tx) + prob[y1 * 256 + x1] * tx) * ty;
            if (p > 0.5) m[y * W + xx] = 1;
        }
    }
    const sx = Math.floor(ojos[0]);
    const sy = Math.floor((ojos[1] + boca[1]) / 2);
    m = soloLoUnido(m, W, W, sx, sy);
    // Sacar el pelo que sobresale: abrir con un círculo del 25 % del ancho de la cara.
    const r = Math.max(3, Math.floor(w * 0.25));
    const fondo = new Uint8Array(W * W);
    for (let i = 0; i < m.length; i++) fondo[i] = m[i] ? 0 : 1;
    const aFondo = distancias(fondo, W, W);
    const comido = new Uint8Array(W * W);
    for (let i = 0; i < m.length; i++) comido[i] = m[i] && aFondo[i] > r * r ? 1 : 0;
    const aComido = distancias(comido, W, W);
    let mo = new Uint8Array(W * W);
    for (let i = 0; i < m.length; i++) mo[i] = aComido[i] <= r * r ? 1 : 0;
    mo = soloLoUnido(mo, W, W, sx, sy);
    // La cabeza: de lo más alto hasta el mentón.
    const hasta = Math.min(W, Math.floor(menton));
    let arriba = -1;
    let cuenta = 0;
    let sumaX = 0;
    for (let y = 0; y < hasta; y++) {
        for (let xx = 0; xx < W; xx++) {
            if (!mo[y * W + xx]) continue;
            if (arriba < 0) arriba = y;
            cuenta++;
            sumaX += xx;
        }
    }
    if (arriba < 0 || !cuenta) return null;
    const e = N / LADO;
    return {
        ojosBoca: em * e,
        cajaAlto: h * e,
        raizArea: Math.sqrt(cuenta) * e,
        V: ((arriba + ojos[1]) / 2) * e,
        H: (0.25 * (x + w / 2) + 0.75 * (sumaX / cuenta)) * e
    };
}

// ---------- El encuadre ----------
// Devuelve el encuadre A (de la foto original a la gráfica de 3375, como setTransform) o null si no encuentra la cara.
export async function encuadreAutomatico(img, w, h) {
    const m = await prepararAutomatica();
    const { cv: chica, k: kc } = achicar(img, w, h, LADO);
    const f0 = await buscarCara(m, chica);
    if (!f0) return null;
    const f = f0.map((v) => v / kc);
    const ojos = [(f[4] + f[6]) / 2, (f[5] + f[7]) / 2];
    const boca = [(f[10] + f[12]) / 2, (f[11] + f[13]) / 2];
    let k = OBJ.ojosBoca / Math.hypot(boca[0] - ojos[0], boca[1] - ojos[1]);
    let tx = C - ojos[0] * k;
    let ty = OBJ.V + 150 - ojos[1] * k;
    const q = LADO / N;
    for (let vuelta = 0; vuelta < 6; vuelta++) {
        const out = armar(img, w, h, [k * q, 0, 0, k * q, tx * q, ty * q]);
        blancoAfuera(out);
        const cara = await buscarCara(m, out);
        if (!cara) break;
        const d = medidas(cara, await buscarPersona(m, out));
        out.width = out.height = 1;
        if (!d) break;
        const s = Math.exp((Math.log(OBJ.ojosBoca / d.ojosBoca) + Math.log(OBJ.cajaAlto / d.cajaAlto) + Math.log(OBJ.raizArea / d.raizArea)) / 3);
        const dy = OBJ.V - d.V;
        const dx = OBJ.H - d.H;
        if (Math.abs(s - 1) < 0.01 && Math.abs(dx) < 10 && Math.abs(dy) < 10) break;
        k *= s;
        tx = s * (tx - d.H) + d.H + dx;
        ty = s * (ty - d.V) + d.V + dy;
    }
    return [k, 0, 0, k, tx, ty];
}
