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
import { anotarError, anotarDato } from './reporte.js';

const PEDACITO = 0.12; // segundos que suena al moverse de a un cuadro
const SUAVE = 0.006; // la subida y la bajada del pedacito, para que no haga «clic»
// Si a este tiempo de tocar Reproducir el motor de audio no arrancó, no está sonando (PF, 28/12/2026: «no se escucha el
// audio», y el iPhone no estaba en silencio): se avisa, se anota para «Reportar un problema» y la próxima vez se arma de nuevo.
const ESPERA = 0.7;
// Lo que dice la pantalla cuando no sonó.
export const NO_SONO = 'El sonido no arrancó. Tocá Reproducir otra vez. Si sigue sin sonar, pasá a ver el video: suena con el sonido del video.';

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
        this.alFallar = null; // la pantalla avisa que no sonó
        this.rearmar = false; // la próxima vez, un motor de audio nuevo
        this.vigia = 0;
        // Al salir de la app o apagar la pantalla, el iPhone corta el audio y a veces al volver deja el motor «andando»
        // pero mudo. Se pone en pausa (así el botón dice la verdad) y, al volver a tocar, se arma un motor nuevo.
        this.alEsconder = () => {
            if (document.visibilityState !== 'hidden') return;
            this.rearmar = Boolean(this.ctx);
            this.pause();
        };
        document.addEventListener('visibilitychange', this.alEsconder);
    }
    contexto() {
        // Que suene aunque el iPhone esté en silencio (PF, 28/12/2026: «no se escucha el audio»): este sonido sale por Web
        // Audio, que con el celular en silencio se calla, y el de un video no. Se pide acá, que siempre viene de un toque
        // (play u oir), como en los efectos y en la pantalla de marcar (ver modoParaSonar, en js/limpio.js).
        modoParaSonar();
        // Un motor nuevo si el iPhone cerró el que había, si la app estuvo escondida desde la última vez o si la vez
        // anterior no llegó a sonar. Acá siempre se llega desde un toque, que es cuando el iPhone deja arrancarlo.
        if (this.ctx && (this.ctx.state === 'closed' || this.rearmar)) this.soltar();
        this.rearmar = false;
        if (!this.ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            const ctx = new AC();
            this.ctx = ctx;
            this.buffer = ctx.createBuffer(1, this.muestras.length, this.frecuencia);
            if (this.buffer.copyToChannel) this.buffer.copyToChannel(this.muestras, 0);
            else this.buffer.getChannelData(0).set(this.muestras);
            // Si el iPhone lo corta mientras suena (una llamada, Siri, otra app), queda en pausa.
            ctx.onstatechange = () => {
                if (this.ctx !== ctx || ctx.state === 'running' || this.paused || ctx.currentTime - this.inicio < ESPERA) return;
                this.rearmar = true;
                this.pause();
            };
        }
        // Que arranque, o que siga: «suspended» es que todavía no arrancó; «interrupted», que el iPhone lo cortó.
        if (this.ctx.state !== 'running') this.ctx.resume().catch((e) => anotarError('Solo el sonido: el audio no pudo seguir', e));
        return this.ctx;
    }
    // Suelta el motor de audio (el iPhone deja tener pocos a la vez).
    soltar() {
        clearTimeout(this.vigia);
        this.parar();
        try {
            this.pedazo?.stop();
        } catch {
            /* ya había terminado */
        }
        this.pedazo = null;
        if (this.ctx) {
            this.ctx.onstatechange = null;
            if (this.ctx.state !== 'closed') this.ctx.close?.().catch(() => {});
        }
        this.ctx = null;
        this.buffer = null;
        this.rapidos.clear();
    }
    // Después de tocar Reproducir: si el reloj del motor no avanzó, no está sonando.
    vigilar() {
        clearTimeout(this.vigia);
        const ctx = this.ctx, antes = ctx.currentTime;
        this.vigia = setTimeout(() => {
            if (this.paused || this.ctx !== ctx) return;
            const anda = ctx.state === 'running' && ctx.currentTime > antes + 0.05;
            // Cómo está el audio, para «Reportar un problema»: si el motor anda y aun así no se escucha, el dato sirve igual.
            const como = `estado ${ctx.state} · reloj ${antes.toFixed(2)} → ${ctx.currentTime.toFixed(2)} · modo ${navigator.audioSession?.type ?? 'no hay'}${navigator.audioSession?.state ? ` (${navigator.audioSession.state})` : ''} · ${ctx.sampleRate} Hz, ${ctx.destination?.maxChannelCount ?? '?'} canales · el sonido: ${Math.round(this.duration)} s a ${this.frecuencia} Hz · velocidad ${this.vel}`;
            anotarDato('Solo el sonido', `${anda ? 'el motor de audio arrancó' : 'el motor de audio NO arrancó'} · ${como}`);
            if (anda) return;
            anotarError('Solo el sonido: no arrancó', como);
            this.rearmar = true;
            this.pause();
            this.alFallar?.();
        }, ESPERA * 1000);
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
        try {
            this.arrancar();
        } catch (e) {
            // El navegador no dejó armar el sonido: se dice, en vez de quedar mudo.
            anotarError('Solo el sonido: no se pudo armar', e);
            this.paused = true;
            this.rearmar = true;
            this.alFallar?.();
            return Promise.resolve();
        }
        this.vigilar();
        this.onplay?.();
        return Promise.resolve();
    }
    pause() {
        if (this.paused) return;
        clearTimeout(this.vigia);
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
        document.removeEventListener('visibilitychange', this.alEsconder);
        this.paused = true;
        this.soltar();
    }
}
