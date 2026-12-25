// Rondas: escuchar la ronda, con sus efectos.
// Es una parte de la pantalla de Rondas (js/rondas-pantalla.js), que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la
// base (js/rondas-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { modoParaSonar } from './limpio.js';
import { m, conEfectosAlEscuchar, eventosDelVideo, ANTES, anotar, enLimites, pantalla } from './rondas-base.js';
import { dibujarTodo, pintarAciertos } from './rondas-vista.js';

// ---------- Escuchar ----------
function contexto() {
    if (!m.ac) {
        modoParaSonar(); // que suene aunque el celular esté en silencio (ver js/limpio.js)
        const AC = window.AudioContext || window.webkitAudioContext;
        m.ac = AC ? new AC() : null;
    }
    m.ac?.resume?.().catch(() => {});
    return m.ac;
}

function buffer(ac, { muestras, frecuencia }) {
    const b = ac.createBuffer(1, Math.max(1, muestras.length), frecuencia);
    b.copyToChannel(muestras, 0);
    return b;
}

// Pasa la ronda entre `desde` y `hasta` (segundos de la pista), con los efectos en sus marcas si `efectos`.
export function reproducir(desde, hasta, { modo, efectos }) {
    parar();
    const ac = contexto();
    if (!ac) return;
    const t0 = ac.currentTime + 0.08;
    const fuentes = [];
    // Los efectos pasan por su propio volumen, para callarlos en el momento sin cortar lo que se está escuchando.
    const volEfectos = ac.createGain();
    volEfectos.gain.value = conEfectosAlEscuchar() ? 1 : 0;
    volEfectos.connect(ac.destination);
    const sonar = (datos, cuando, offset = 0, dura, salida = ac.destination) => {
        const f = ac.createBufferSource();
        f.buffer = buffer(ac, datos);
        f.connect(salida);
        f.start(cuando, offset, dura);
        fuentes.push(f);
    };
    if (m.audio) {
        const offset = desde - m.audio.desde;
        if (offset < 0) sonar(m.audio, t0 - offset, 0, hasta - desde + offset);
        else sonar(m.audio, t0, offset, hasta - desde);
    }
    if (efectos) {
        for (const e of eventosDelVideo(m.ronda)) {
            if (e.t < desde - 0.01 || e.t >= hasta || !m.sonidos[e.tipo]) continue;
            let salida = volEfectos;
            if (e.vol !== undefined) {
                // Un sonido más bajo que los demás (como en el video: js/sonidos.js).
                salida = ac.createGain();
                salida.gain.value = e.vol;
                salida.connect(volEfectos);
            }
            sonar(m.sonidos[e.tipo], t0 + Math.max(0, e.t - desde), 0, undefined, salida);
        }
    }
    m.modo = modo;
    m.rep = { ac, t0, desde, hasta, fuentes, efectos: volEfectos, cuadro: 0 };
    pantalla.pintarModo();
    const paso = () => {
        if (!m?.rep || m.rep.t0 !== t0) return;
        const t = desde + Math.max(0, ac.currentTime - t0);
        m.t = Math.min(t, hasta);
        dibujarTodo();
        if (t >= hasta) return parar();
        m.rep.cuadro = requestAnimationFrame(paso);
    };
    m.rep.cuadro = requestAnimationFrame(paso);
}

export function parar() {
    if (!m?.rep) return;
    cancelAnimationFrame(m.rep.cuadro);
    for (const f of m.rep.fuentes) {
        try {
            f.stop();
        } catch {
            /* ya había terminado */
        }
    }
    const eraMarcar = m.modo === 'marcar';
    m.rep = null;
    m.modo = null;
    if (eraMarcar) {
        m.t = Math.max(0, (m.ronda.aciertos[m.sel]?.momento ?? 0) - ANTES);
        m.ventana = null;
        anotar();
        pintarAciertos();
    }
    pantalla.pintarModo();
    dibujarTodo();
}

// «Marcar escuchando»: cada AHORA va al siguiente acierto, en el orden en que se tocaron en la cancha.
export function marcarAhora() {
    if (m.modo !== 'marcar' || !m.rep) return;
    const a = m.ronda.aciertos[m.sigue];
    if (!a) return;
    const demora = (m.rep.ac.outputLatency || 0) + (m.rep.ac.baseLatency || 0); // lo que tarda en salir el sonido
    const t = m.rep.desde + (m.rep.ac.currentTime - m.rep.t0) - demora;
    a.momento = enLimites(a, t);
    a.movido = true;
    m.sigue += 1;
    m.sel = Math.min(m.sigue, m.ronda.aciertos.length - 1); // queda resaltado el que sigue
    m.ventana = null;
    pantalla.guardarMarcas();
    pintarAciertos();
    pantalla.pintarModo();
    if (m.sigue >= m.ronda.aciertos.length) setTimeout(() => m?.modo === 'marcar' && parar(), 700);
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./rondas-base.js).
Object.assign(pantalla, { parar });
