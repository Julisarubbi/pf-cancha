// A cuánto se ve el video al marcar y al cortar: 1x, 1,5x o 2x (PF, 24/12/2026: es lo que más tiempo ahorra). La misma en «Cargar un
// video», en la de las categorías y en la del video de la cámara, y queda como se deja. La voz no se aguda (`preservesPitch`; en «Solo el
// sonido», `apurar`). Es solo para mirar: el video armado sale siempre a su velocidad.
const CLAVE = 'pfc:velocidad', VELOCIDADES = [1, 1.5, 2];
let actual = null;
export function velocidad() {
    if (actual === null) {
        actual = 1;
        try {
            const v = Number(localStorage.getItem(CLAVE));
            if (VELOCIDADES.includes(v)) actual = v;
        } catch {
            /* 1x */
        }
    }
    return actual;
}
const texto = () => `${String(velocidad()).replace('.', ',')}x`;
export const htmlVelocidad = (dato, clase = '') => `<button type="button" class="ronda-chico velocidad${velocidad() > 1 ? ' activo' : ''}${clase}" ${dato} data-que-velocidad title="Más rápido: 1x, 1,5x o 2x (V). El video armado sale siempre normal" aria-label="Velocidad: ${texto()}">${texto()}</button>`;
// En cada video de la pantalla; vale también para lo que cargue después.
export function ponerVelocidad(...videos) {
    for (const v of videos) if (v) {
        v.preservesPitch = v.webkitPreservesPitch = true;
        v.defaultPlaybackRate = velocidad();
        v.playbackRate = velocidad();
    }
}
// La que sigue: 1x, 1,5x, 2x y vuelta.
export function cambiarVelocidad(...videos) {
    actual = VELOCIDADES[(VELOCIDADES.indexOf(velocidad()) + 1) % VELOCIDADES.length];
    try {
        localStorage.setItem(CLAVE, String(actual));
    } catch {
        /* vale hasta que se cierre */
    }
    ponerVelocidad(...videos);
    for (const b of document.querySelectorAll('[data-que-velocidad]')) {
        b.textContent = texto();
        b.classList.toggle('activo', actual > 1);
        b.setAttribute('aria-label', `Velocidad: ${texto()}`);
    }
}
// El sonido `k` veces más rápido sin que se agude: pedacitos de 40 ms que se pisan por la mitad, cada uno corrido hasta donde mejor pega
// con el anterior.
export function apurar(muestras, frecuencia, k) {
    const M = Math.round(frecuencia * 0.02), N = 2 * M, busca = Math.round(frecuencia * 0.008), paso = Math.max(1, Math.round(frecuencia / 6000));
    const largo = Math.floor(muestras.length / k), out = new Float32Array(largo + N), va = new Float32Array(M);
    for (let i = 0; i < M; i++) va[i] = 0.5 - 0.5 * Math.cos((Math.PI * (i + 0.5)) / M);
    let antes = -1;
    for (let o = 0; o < largo; o += M) {
        const ideal = Math.round(o * k);
        let p = ideal;
        if (antes >= 0) {
            const sigue = antes + M; // lo que vendría de corrido
            let mejor = -Infinity;
            for (let d = -busca; d <= busca; d += paso) {
                const q = ideal + d;
                if (q < 0) continue;
                let c = 0;
                for (let i = 0; i < M; i += paso) c += (muestras[sigue + i] ?? 0) * (muestras[q + i] ?? 0);
                if (c > mejor) [mejor, p] = [c, q];
            }
        }
        for (let i = 0; i < M; i++) {
            out[o + i] += (muestras[p + i] ?? 0) * (antes < 0 ? 1 : va[i]);
            out[o + M + i] += (muestras[p + M + i] ?? 0) * (1 - va[i]);
        }
        antes = p;
    }
    return out.subarray(0, Math.max(1, largo));
}
