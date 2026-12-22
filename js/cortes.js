// Los cortes de un video ya editado (PF, 21/12/2026, para el censo de hinchas: cada corte es una persona nueva). Se
// reproduce el video sin sonido y al doble de velocidad y, en cada cuadro, se compara una miniatura de la parte de
// arriba (donde está la persona, no las gráficas) con la del cuadro anterior: los colores y las formas. Un corte es un
// salto que se despega de lo que pasa alrededor, así un movimiento de cámara no cuenta. En los tres censos de PF
// encontró 100, 100 y 98 cortes de 100 personas.

const W = 96, H = 60;
const ZONA = [0.17, 0.5]; // de dónde a dónde del alto del video

// Las diferencias entre cuadros seguidos → los segundos de los cortes. `pasos`: [{ t, s }].
export function cortesDe(pasos) {
    const out = [];
    for (let i = 1; i < pasos.length; i++) {
        const s = pasos[i].s;
        if (s < 0.3) continue;
        let esPico = true;
        for (let j = Math.max(1, i - 3); j <= Math.min(pasos.length - 1, i + 3); j++) if (pasos[j].s > s || (pasos[j].s === s && j < i)) esPico = false;
        if (!esPico) continue;
        const cerca = [];
        for (let j = Math.max(1, i - 8); j <= Math.min(pasos.length - 1, i + 8); j++) if (j !== i) cerca.push(pasos[j].s);
        cerca.sort((a, b) => a - b);
        const medio = cerca.length ? cerca[Math.floor(cerca.length / 2)] : 0;
        if (s > 2.2 * medio + 0.08) out.push(Math.round(pasos[i].t * 1000) / 1000);
    }
    return out.filter((t, i) => !i || t - out[i - 1] > 0.12);
}

// Mira el <video> entero. alAvanzar(0 a 1) mientras; seguir() en false lo frena (y devuelve null).
export function buscarCortes(video, { alAvanzar = () => {}, seguir = () => true, velocidad = 2 } = {}) {
    return new Promise((ok) => {
        const cv = document.createElement('canvas');
        cv.width = W;
        cv.height = H;
        const c = cv.getContext('2d', { willReadFrequently: true });
        const pasos = [];
        let gris = null, tonos = null, terminado = false;
        const antes = { t: video.currentTime, muted: video.muted, vel: video.playbackRate };
        const mirar = (t) => {
            if (pasos.length && t <= pasos.at(-1).t) return;
            const vw = video.videoWidth, vh = video.videoHeight;
            if (!vw) return;
            c.imageSmoothingQuality = 'medium';
            c.drawImage(video, 0, vh * ZONA[0], vw, vh * (ZONA[1] - ZONA[0]), 0, 0, W, H);
            const d = c.getImageData(0, 0, W, H).data;
            const g = new Uint8Array(W * H), h = new Float32Array(216);
            for (let i = 0, k = 0; i < d.length; i += 4, k++) {
                g[k] = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
                h[((d[i] * 6) >> 8) * 36 + ((d[i + 1] * 6) >> 8) * 6 + ((d[i + 2] * 6) >> 8)] += 1 / (W * H);
            }
            let s = 0;
            if (gris) {
                let a = 0, b = 0;
                for (let k = 0; k < g.length; k++) a += Math.abs(g[k] - gris[k]);
                for (let k = 0; k < 216; k++) b += Math.abs(h[k] - tonos[k]);
                s = (a / g.length / 255) * 2 + b / 2;
            }
            gris = g;
            tonos = h;
            pasos.push({ t, s });
            alAvanzar(Math.min(1, t / (video.duration || 1)));
        };
        const cerrar = (bien) => {
            if (terminado) return;
            terminado = true;
            video.removeEventListener('ended', alFin);
            video.pause();
            video.muted = antes.muted;
            video.playbackRate = antes.vel;
            video.currentTime = antes.t;
            ok(bien ? cortesDe(pasos) : null);
        };
        const alFin = () => cerrar(true);
        video.addEventListener('ended', alFin);
        const conCuadros = typeof video.requestVideoFrameCallback === 'function';
        // Si la compu no llega a mostrar todos los cuadros, va más despacio: un corte se pierde si se saltean cuadros.
        let mios = 0, desde = 0, cuenta = null;
        const alcanzar = () => {
            const q = video.getVideoPlaybackQuality?.();
            mios++;
            if (!q || performance.now() - desde < 700) return;
            if (cuenta) {
                const pasaron = q.totalVideoFrames - cuenta;
                if (pasaron > 8 && mios < pasaron * 0.93) video.playbackRate = Math.max(0.5, video.playbackRate * 0.75);
            }
            cuenta = q.totalVideoFrames;
            mios = 0;
            desde = performance.now();
        };
        const vuelta = (_, info) => {
            if (terminado) return;
            if (!seguir()) return cerrar(false);
            alcanzar();
            mirar(info?.mediaTime ?? video.currentTime);
            if (video.ended) return cerrar(true);
            pedir();
        };
        const pedir = () => (conCuadros ? video.requestVideoFrameCallback(vuelta) : requestAnimationFrame(vuelta));
        const arrancar = () => {
            video.muted = true;
            video.playbackRate = velocidad;
            pedir();
            video.play().catch(() => cerrar(false));
        };
        if (video.currentTime > 0.01) {
            video.addEventListener('seeked', arrancar, { once: true });
            video.currentTime = 0;
        } else arrancar();
    });
}
