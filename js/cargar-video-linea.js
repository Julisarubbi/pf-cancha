// «Cargar video»: la línea de tiempo.
// Es una parte de js/cargar-video.js, que se partió el 28/12/2026 (PF: «partir las cuatro pantallas grandes que quedaron enteras»). Importa de la base
// (js/cargar-video-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { cuadrosDeRonda } from './cuadros.js';
import { fv, tcCorto, claroV, tc, pantalla } from './cargar-video-base.js';
import { duracionV, irAV, ahoraV, cuadroV, rondaDelVideo } from './cargar-video-borrador.js';
import { marcasDeLineaV, moverMarcaV, anotarV, acercarV, pintarLibreV, pintarCartelV } from './cargar-video-marcas.js';

// ---------- La línea de tiempo (como la de js/categorias.js) ----------
export function picosV(audio, paso) {
    const n = Math.max(1, Math.round(audio.frecuencia * paso));
    const salida = new Float32Array(Math.ceil(audio.muestras.length / n));
    for (let k = 0; k < salida.length; k++) {
        let p = 0;
        const fin = Math.min(audio.muestras.length, (k + 1) * n);
        for (let i = k * n; i < fin; i++) {
            const a = Math.abs(audio.muestras[i]);
            if (a > p) p = a;
        }
        salida[k] = p;
    }
    const orden = Float32Array.from(salida).sort();
    const tope = orden[Math.floor(orden.length * 0.995)] || 1;
    for (let k = 0; k < salida.length; k++) salida[k] = Math.min(1, salida[k] / tope);
    return { paso, valores: salida };
}
function lienzoV(id) {
    const c = document.getElementById(id);
    if (!c) return null;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
    }
    const x = c.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { c, x, w: c.clientWidth, h: c.clientHeight };
}
export function barrasV(x, p, t0, t1, w, h, color) {
    if (!p) return;
    x.fillStyle = color;
    const porPx = (t1 - t0) / w;
    for (let px = 0; px < w; px++) {
        const a = t0 + px * porPx, b = a + porPx;
        if (b < 0) continue;
        let m = 0;
        for (let k = Math.max(0, Math.floor(a / p.paso)); k <= Math.floor(b / p.paso) && k < p.valores.length; k++) m = Math.max(m, p.valores[k]);
        const alto = Math.max(1, m * (h - 6));
        x.fillRect(px, (h - alto) / 2, 1, alto);
    }
}
// Mientras el cartel está puesto: una franja de su color.
function franjasV(x, enX, w, h, raya) {
    const C = fv.motor.cartel;
    for (const tr of (C && fv.carteles?.length ? C.tramos(fv.carteles) : [])) {
        const a = Math.max(0, enX(tr.desde)), b = Math.min(w, enX(Math.min(tr.hasta, duracionV())));
        if (b <= a) continue;
        x.save();
        x.fillStyle = C.color;
        x.globalAlpha = 0.18;
        x.fillRect(a, 0, b - a, h);
        x.globalAlpha = 1;
        x.fillRect(a, h - raya, b - a, raya);
        x.restore();
    }
}
// Lo que se sacó al cortar: oscuro y rayado, para saber qué parte no sale.
function cortesV(x, enX, w, h) {
    for (const { desde, hasta } of fv.cortes ?? []) {
        const a = Math.max(0, enX(desde)), b = Math.min(w, enX(hasta));
        if (b - a < 1) continue;
        x.save();
        x.beginPath();
        x.rect(a, 0, b - a, h);
        x.clip();
        x.fillStyle = 'rgba(6,10,8,0.72)';
        x.fillRect(a, 0, b - a, h);
        x.strokeStyle = 'rgba(255,255,255,0.14)';
        x.lineWidth = 1;
        x.beginPath();
        for (let q = a - h; q < b; q += 8) {
            x.moveTo(q, h);
            x.lineTo(q + h, 0);
        }
        x.stroke();
        x.restore();
    }
}
function dibujarLejosV(t) {
    const l = lienzoV('fv-lejos');
    if (!l) return;
    const { x, w, h } = l;
    const D = duracionV();
    x.clearRect(0, 0, w, h);
    x.fillStyle = '#0d1410';
    x.fillRect(0, 0, w, h);
    barrasV(x, fv.picos?.lejos, 0, D, w, h, '#3d5a48');
    const enX = (s2) => (s2 / D) * w;
    cortesV(x, enX, w, h);
    franjasV(x, enX, w, h, 3);
    x.fillStyle = 'rgba(117,170,219,0.16)';
    x.fillRect(enX(t - fv.ventana / 2), 0, enX(fv.ventana), h);
    for (const mk of marcasDeLineaV()) {
        x.fillStyle = mk.color;
        x.fillRect(Math.round(enX(mk.t)) - 1, 0, 2, h);
    }
    x.fillStyle = '#ffd34d';
    x.fillRect(Math.round(enX(t)) - 1, 0, 2, h);
    if (fv.leyendo) {
        x.fillStyle = 'rgba(255,255,255,0.75)';
        x.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
        x.textBaseline = 'middle';
        x.fillText('Leyendo el audio…', 10, h / 2);
    }
}
function dibujarCercaV(t) {
    const l = lienzoV('fv-cerca');
    if (!l) return;
    const { x, w, h } = l;
    const V = fv.ventana, t0 = t - V / 2, t1 = t + V / 2;
    const enX = (s2) => ((s2 - t0) / V) * w;
    x.clearRect(0, 0, w, h);
    x.fillStyle = '#0d1410';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#060a08';
    if (t0 < 0) x.fillRect(0, 0, enX(0), h);
    if (t1 > duracionV()) x.fillRect(enX(duracionV()), 0, w - enX(duracionV()), h);
    const C = cuadrosDeRonda(fv), pxCuadro = w / (V * C);
    x.font = '600 10px "Plus Jakarta Sans", system-ui, sans-serif';
    x.textBaseline = 'top';
    if (pxCuadro >= 3) {
        x.fillStyle = 'rgba(255,255,255,0.07)';
        for (let f = Math.ceil(Math.max(0, t0) * C); f <= t1 * C; f++) if (f % C) x.fillRect(Math.round(enX(f / C)), h - (f % 10 ? 5 : 10), 1, f % 10 ? 5 : 10);
    }
    const cada = V <= 8 ? 1 : V <= 32 ? 5 : 10;
    for (let s2 = Math.ceil(Math.max(0, t0) / cada) * cada; s2 <= t1; s2 += cada) {
        x.fillStyle = 'rgba(255,255,255,0.12)';
        x.fillRect(Math.round(enX(s2)), 0, 1, h);
        x.fillStyle = 'rgba(255,255,255,0.45)';
        if (s2 < 60 || (w / V) * cada > 52 || s2 % (2 * cada) === 0) x.fillText(tcCorto(s2), Math.round(enX(s2)) + 3, 3); // con los minutos, en el celular no entran todos
    }
    barrasV(x, fv.picos?.cerca, t0, t1, w, h, '#5d8f6e');
    cortesV(x, enX, w, h);
    franjasV(x, enX, w, h, 4);
    x.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
    for (const mk of marcasDeLineaV()) {
        const px = Math.round(enX(mk.t));
        if (px < -200 || px > w + 200) continue;
        x.fillStyle = mk.color;
        if (mk.sola) for (let y = 0; y < h; y += 6) x.fillRect(px - 1, y, 2, 3);
        else x.fillRect(px - 1, 0, 3, h);
        const ancho = x.measureText(mk.texto).width + 10;
        const y = mk.abajo ? h - 22 - 20 * (mk.piso ?? 0) : 16;
        x.fillRect(px, y, ancho, 18);
        x.fillStyle = claroV(mk.color) > 0.5 ? '#0a0f0c' : '#fff';
        x.textBaseline = 'middle';
        x.fillText(mk.texto, px + 5, y + 9);
        x.textBaseline = 'top';
    }
    x.fillStyle = '#ffd34d';
    x.fillRect(Math.round(w / 2) - 1, 0, 2, h);
    x.beginPath();
    x.moveTo(w / 2 - 6, 0);
    x.lineTo(w / 2 + 6, 0);
    x.lineTo(w / 2, 8);
    x.fill();
}
export function manejarLejosV(c) {
    if (!c) return;
    const tiempo = (e) => {
        const caja = c.getBoundingClientRect();
        return Math.max(0, Math.min(1, (e.clientX - caja.left) / caja.width)) * duracionV();
    };
    c.onpointerdown = (e) => {
        c.setPointerCapture(e.pointerId);
        irAV(tiempo(e));
        c.onpointermove = (ev) => irAV(tiempo(ev));
    };
    c.onpointerup = c.onpointercancel = () => (c.onpointermove = null);
}
export function manejarCercaV(c) {
    if (!c) return;
    const enT = (clientX) => {
        const caja = c.getBoundingClientRect();
        return ahoraV() + ((clientX - caja.left) / caja.width - 0.5) * fv.ventana;
    };
    // La que está más cerca del dedo. Si hay dos juntas (el cartel que sale con los suplentes), la del nombre que se tocó.
    const marcaEn = ({ clientX, clientY }) => {
        const caja = c.getBoundingClientRect(), piso = clientY < caja.top + 40 ? -1 : caja.bottom - clientY > 24 ? 1 : 0;
        const cerca = marcasDeLineaV().map((mk) => ({ mk, d: Math.abs(caja.left + ((mk.t - ahoraV()) / fv.ventana + 0.5) * caja.width - clientX) })).filter((x) => x.d <= 8);
        const suyas = cerca.filter(({ mk }) => (mk.abajo ? mk.piso ?? 0 : -1) === piso);
        return (suyas.length ? suyas : cerca).reduce((a, b) => (a && a.d < b.d ? a : b), null)?.mk ?? null;
    };
    c.onpointermove = (e) => {
        if (c.dataset.arrastra) return;
        c.style.cursor = marcaEn(e) ? 'ew-resize' : 'grab';
    };
    c.onpointerdown = (e) => {
        fv.video?.pause();
        c.setPointerCapture(e.pointerId);
        const mk = marcaEn(e);
        const x0 = e.clientX, t0 = ahoraV();
        let movio = false;
        c.dataset.arrastra = '1';
        c.style.cursor = mk ? 'ew-resize' : 'grabbing';
        c.onpointermove = (ev) => {
            if (Math.abs(ev.clientX - x0) > 3) movio = true;
            if (!movio) return;
            if (mk) moverMarcaV(mk.que, enT(ev.clientX));
            else irAV(t0 - ((ev.clientX - x0) / c.getBoundingClientRect().width) * fv.ventana);
        };
        c.onpointerup = c.onpointercancel = (ev) => {
            c.onpointermove = null;
            delete c.dataset.arrastra;
            if (!movio && !mk) irAV(enT(ev.clientX));
            if (mk && movio) {
                pantalla.pintarMarcasV();
                anotarV();
            }
            manejarCercaV(c);
        };
    };
    let pellizco = 0;
    c.onwheel = (e) => {
        e.preventDefault();
        if (e.ctrlKey) {
            pellizco += e.deltaY;
            if (Math.abs(pellizco) < 40) return;
            const paso = pellizco > 0 ? 1 : -1;
            pellizco = 0;
            return acercarV(paso);
        }
        const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        irAV(ahoraV() + (d / c.getBoundingClientRect().width) * fv.ventana);
    };
}
// Cada cuadro: el reloj, la línea y el tablero (solo si algo cambió).
export function dibujarTodoV() {
    if (!fv) return;
    const t = ahoraV();
    const reloj = document.getElementById('fv-reloj');
    const texto = `${tc(t)} / ${tc(duracionV())}`;
    if (reloj && reloj.textContent !== texto) reloj.textContent = texto; // si no cambió, no se toca (no rearma la página)
    const lejos = document.getElementById('fv-lejos');
    const estado = `${JSON.stringify(fv.aparece)}|${fv.marcas.map((m) => `${m.k}:${m.momento}${m.tipo}${m.d ? JSON.stringify(m.d) : ''}`).join(',')}|${fv.termina ?? ''}|${fv.presentacion ?? '-'}|${JSON.stringify(fv.momentos ?? {})}|${JSON.stringify(fv.carteles ?? [])}`;
    const clave = `${t}|${fv.ventana}|${estado}|${lejos?.clientWidth}|${Boolean(fv.picos)}|${fv.video?.duration}|${fv.leyendo}`;
    if (clave !== fv.lineaDibujada) {
        fv.lineaDibujada = clave;
        dibujarLejosV(t);
        dibujarCercaV(t);
    }
    const cuadro = cuadroV();
    // El panel del motor (`libre`) muestra cómo está todo en este momento del video.
    if (fv.motor.libre && fv.marcas.filter((m) => m.momento <= cuadro).length !== fv.libreVa) pintarLibreV();
    if (fv.motor.cartel && Boolean(fv.motor.cartel.esta(fv.carteles, cuadro)) !== fv.cartelVa) pintarCartelV();
    const claveTablero = `${cuadro}|${estado}|${fv.listoTablero}`;
    if (claveTablero !== fv.tableroDibujado && fv.listoTablero) {
        fv.tableroDibujado = claveTablero;
        const c = document.getElementById('fv-tablero');
        if (c) fv.motor.dibujar(c.getContext('2d'), cuadro, rondaDelVideo());
    }
}
