// El sonido de «Solo el sonido» en Cargar video (PF, 21/12/2026: «quiero ir un frame para atrás y el audio queda muy
// mal»). En el iPhone, el <audio> no salta con precisión dentro de un AAC (redondea, a veces ni se mueve) y al seguir
// suena entrecortado. Este reproductor usa el audio ya leído para la onda (las mismas muestras que se guardan con la
// ronda) y lo hace sonar con Web Audio: cada salto es exacto, al cuadro, y `oir()` hace sonar un pedacito corto del
// momento, como al arrastrar en CapCut.
//
// Tiene lo que la pantalla le pide a un video: currentTime (leer y poner), duration, paused, readyState, play(), pause(),
// onplay y onpause. El sonido arranca solo desde un toque (play u oir), como pide el iPhone, y suena aunque esté en
// silencio.

import { apurar } from './velocidad.js';
import { modoParaSonar } from './limpio.js';

const PEDACITO = 0.12; // segundos que suena al moverse de a un cuadro
const SUAVE = 0.006; // la subida y la bajada del pedacito, para que no haga «clic»

export class ReproductorSonido {
    constructor({ frecuencia, muestras }) {
        this.frecuencia = frecuencia;
        this.muestras = muestras;
        this.duration = muestras.length / frecuencia;
        this.readyState = 4;
        this.paused = true;
        this.t0 = 0; // en pausa, dónde está; sonando, desde dónde arrancó
        this.inicio = 0; // el reloj del sonido cuando arrancó
        this.ctx = null;
        this.buffer = null;
        this.fuente = null;
        this.pedazo = null;
        this.vel = 1; // a cuánto suena; más rápido, con el sonido ya apurado (sin que se agude)
        this.rapidos = new Map();
        this.onplay = null;
        this.onpause = null;
    }
    contexto() {
        // Que suene aunque el iPhone esté en silencio (PF, 28/12/2026: «no se escucha el audio»): este sonido sale por Web
        // Audio, que con el celular en silencio se calla, y el de un video no. Se pide acá, que siempre viene de un toque
        // (play u oir), como en los efectos y en la pantalla de marcar (ver modoParaSonar, en js/limpio.js).
        modoParaSonar();
        if (!this.ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AC();
            this.buffer = this.ctx.createBuffer(1, this.muestras.length, this.frecuencia);
            if (this.buffer.copyToChannel) this.buffer.copyToChannel(this.muestras, 0);
            else this.buffer.getChannelData(0).set(this.muestras);
        }
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        return this.ctx;
    }
    get currentTime() {
        if (this.paused || !this.ctx) return this.t0;
        return Math.min(this.duration, this.t0 + (this.ctx.currentTime - this.inicio) * this.vel);
    }
    set currentTime(t) {
        const sonaba = !this.paused;
        if (sonaba) this.parar();
        this.t0 = Math.max(0, Math.min(this.duration, Number(t) || 0));
        if (sonaba) this.arrancar();
    }
    get playbackRate() {
        return this.vel;
    }
    set playbackRate(vel) {
        if (vel === this.vel) return;
        const t = this.currentTime, sonaba = !this.paused;
        if (sonaba) this.parar();
        this.vel = vel;
        this.t0 = t;
        if (sonaba) this.arrancar();
    }
    // El sonido a la velocidad de ahora.
    aEsaVelocidad(ctx) {
        if (this.vel === 1) return this.buffer;
        if (!this.rapidos.has(this.vel)) {
            const m = apurar(this.muestras, this.frecuencia, this.vel), b = ctx.createBuffer(1, m.length, this.frecuencia);
            b.getChannelData(0).set(m);
            this.rapidos.clear(); // una sola: en el celular, la memoria
            this.rapidos.set(this.vel, b);
        }
        return this.rapidos.get(this.vel);
    }
    arrancar() {
        const ctx = this.contexto();
        const f = ctx.createBufferSource();
        f.buffer = this.aEsaVelocidad(ctx);
        f.connect(ctx.destination);
        this.inicio = ctx.currentTime;
        f.start(0, Math.min(this.t0, Math.max(0, this.duration - 0.001)) / this.vel);
        f.onended = () => {
            if (this.fuente !== f) return; // la cortó un salto o una pausa
            this.t0 = this.duration;
            this.fuente = null;
            this.paused = true;
            this.onpause?.();
        };
        this.fuente = f;
    }
    parar() {
        const f = this.fuente;
        this.fuente = null;
        if (f) {
            f.onended = null;
            try {
                f.stop();
            } catch {
                /* ya había terminado */
            }
        }
    }
    play() {
        if (!this.paused) return Promise.resolve();
        if (this.t0 >= this.duration - 0.01) this.t0 = 0;
        this.paused = false;
        this.arrancar();
        this.onplay?.();
        return Promise.resolve();
    }
    pause() {
        if (this.paused) return;
        this.t0 = this.currentTime;
        this.parar();
        this.paused = true;
        this.onpause?.();
    }
    // Un pedacito corto desde donde está (en pausa): para escuchar dónde quedó al moverse de a un cuadro.
    oir() {
        if (!this.paused) return;
        const ctx = this.contexto();
        try {
            this.pedazo?.stop();
        } catch {
            /* ya había terminado */
        }
        const f = ctx.createBufferSource();
        const g = ctx.createGain();
        f.buffer = this.buffer;
        f.connect(g).connect(ctx.destination);
        const ya = ctx.currentTime;
        g.gain.setValueAtTime(0, ya);
        g.gain.linearRampToValueAtTime(1, ya + SUAVE);
        g.gain.setValueAtTime(1, ya + PEDACITO - SUAVE);
        g.gain.linearRampToValueAtTime(0, ya + PEDACITO);
        f.start(ya, Math.min(this.t0, Math.max(0, this.duration - PEDACITO)), PEDACITO);
        this.pedazo = f;
    }
    cerrar() {
        this.parar();
        this.ctx?.close?.().catch(() => {});
        this.ctx = null;
    }
}
