// Los ajustes de antes de jugar (reloj, sonidos, micrófono, cuántos): una ficha chica por ajuste, con su valor; al
// tocarla se abre una hoja desde abajo con las opciones explicadas. Los usan todos los juegos: en la barra de abajo
// (carrera, ¿Se va o se queda?, campeones) o en la página (el top, que no tiene botón de jugar).
//
// La hoja va adentro de #app (no del body), para que gire con el contenido cuando el celular está acostado
// (ver js/pantalla.js). Sus toques no llegan al app.onclick de la pantalla.

import { sonidosPrendidos, prenderSonidos } from './sonidos.js';
import { conMicrofono, elegirMicrofono } from './limpio.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const svg = (d) => `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICONOS = {
    reloj: svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5"/>'),
    sonidos: svg('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9a4 4 0 010 6M18.5 6.5a7.5 7.5 0 010 11"/>'),
    mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/>'),
    cuantos: svg('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>')
};

// El reloj de campeones y del top: una lista fija de tiempos (cada juego tiene la suya), 0 es sin reloj.
export const textoReloj = (t) => (t ? `${t} segundos` : 'Sin reloj');
export const fichaReloj = (seg) => ({ clave: 'reloj', rotulo: 'RELOJ', valor: textoReloj(seg), icono: ICONOS.reloj });

// fichas: [{ clave, rotulo, valor, icono, prendido? }]. `prendido` false pone el valor apagado; true, con un punto verde.
export function htmlFichas(fichas) {
    const botones = fichas.map((f) => `<button class="ajuste" data-ajuste="${f.clave}" aria-label="${esc(f.rotulo)}: ${esc(f.valor)}. Cambiar">
  <span class="ajuste-rotulo">${f.icono ?? ''}${esc(f.rotulo)}</span>
  <b class="${f.prendido === true ? 'prendido' : f.prendido === false ? 'apagado' : ''}">${esc(f.valor)}</b>
</button>`).join('');
    return `<div class="ajustes" style="--n:${fichas.length}">${botones}</div>`;
}

export const fichaSonidos = () => ({ clave: 'sonidos', rotulo: 'SONIDOS', valor: sonidosPrendidos() ? 'Video y celu' : 'Solo video', icono: ICONOS.sonidos });
export const fichaMicrofono = () => ({ clave: 'mic', rotulo: 'MICRÓFONO', valor: conMicrofono() ? 'Prendido' : 'Apagado', prendido: conMicrofono(), icono: ICONOS.mic });

// Una opción de la hoja: `dato` es el atributo que la identifica (por ejemplo `data-mic="si"`).
export const opcion = (dato, texto, detalle, activo) => `<button class="hoja-opcion${activo ? ' activo' : ''}" ${dato} aria-pressed="${activo}">
  <span><b>${esc(texto)}</b>${detalle ? `<small>${esc(detalle)}</small>` : ''}</span>
  <span class="hoja-tilde" aria-hidden="true">${activo ? '✓' : ''}</span>
</button>`;

// ---------- La hoja ----------
let abierta = null;

export function cerrarHoja() {
    if (!abierta) return;
    const { fondo, alCerrar, tecla } = abierta;
    abierta = null;
    removeEventListener('keydown', tecla);
    fondo.remove();
    alCerrar?.();
}

// armar() devuelve { titulo, cuerpo }. tocar(e) aplica lo que se tocó y devuelve 'cerrar' (cierra y llama a
// alCerrar, que repinta la pantalla), 'pintar' (vuelve a armar la hoja) o nada.
export function abrirHoja(app, { armar, tocar, alCerrar }) {
    if (abierta) {
        abierta.alCerrar = null;
        cerrarHoja();
    }
    const fondo = document.createElement('div');
    fondo.className = 'hoja-fondo';
    const pintar = () => {
        const { titulo, cuerpo } = armar();
        fondo.innerHTML = `<div class="hoja" role="dialog" aria-modal="true" aria-label="${esc(titulo)}">
  <span class="hoja-tira" aria-hidden="true"></span>
  <p class="hoja-titulo">${esc(titulo)}</p>
  ${cuerpo}
</div>`;
    };
    pintar();
    fondo.addEventListener('click', (e) => {
        e.stopPropagation();
        if (e.target === fondo || e.target.closest('[data-cerrar]')) return cerrarHoja();
        const r = tocar(e);
        if (r === 'cerrar') cerrarHoja();
        else if (r === 'pintar') pintar();
    });
    const tecla = (e) => e.key === 'Escape' && cerrarHoja();
    addEventListener('keydown', tecla);
    abierta = { fondo, alCerrar, tecla };
    app.append(fondo);
    fondo.querySelector('.hoja-opcion.activo, .hoja-opcion')?.focus({ preventScroll: true });
}

// Una hoja con una lista de opciones; al tocar una, elegir(valor) (el valor llega como texto) y se cierra.
export function abrirOpciones(app, { titulo, opciones, actual, elegir, nota, alCerrar }) {
    abrirHoja(app, {
        armar: () => ({
            titulo,
            cuerpo: opciones.map((o) => opcion(`data-valor="${esc(o.valor)}"`, o.texto, o.detalle, String(o.valor) === String(actual()))).join('')
                + (nota ? `<p class="hoja-nota">${esc(nota)}</p>` : '')
        }),
        tocar: (e) => {
            const b = e.target.closest('[data-valor]');
            if (!b) return;
            elegir(b.dataset.valor);
            return 'cerrar';
        },
        alCerrar
    });
}

// La hoja del reloj de campeones y del top.
export function abrirRelojFijo(app, { relojes, actual, elegir, alCerrar }) {
    abrirOpciones(app, {
        titulo: 'Reloj',
        opciones: relojes.map((t) => ({ valor: t, texto: textoReloj(t), detalle: t ? '' : 'El hincha piensa lo que necesite.' })),
        actual,
        elegir: (v) => elegir(Number(v)),
        alCerrar
    });
}

// Las hojas de sonidos y micrófono, iguales en todos los juegos. Devuelve false si la clave no es de estas.
export function abrirAjusteComun(app, clave, alCerrar) {
    if (clave === 'sonidos') {
        abrirHoja(app, {
            armar: () => ({
                titulo: 'Sonidos',
                cuerpo: opcion('data-sonidos="no"', 'Solo en el video', 'En el celu no suena nada: los efectos van a la pista y al video limpio. Lo mejor en la cancha.', !sonidosPrendidos())
                    + opcion('data-sonidos="si"', 'En el video y en el celu', 'Además suenan en el celu mientras se juega.', sonidosPrendidos())
            }),
            tocar: (e) => {
                const b = e.target.closest('[data-sonidos]');
                if (!b) return;
                prenderSonidos(b.dataset.sonidos === 'si');
                return 'cerrar';
            },
            alCerrar
        });
        return true;
    }
    if (clave === 'mic') {
        abrirHoja(app, {
            armar: () => ({
                titulo: 'Micrófono',
                cuerpo: opcion('data-mic="si"', 'Con micrófono', 'La ronda guarda lo que se escucha: con eso marcás cuándo respondió y armás el video limpio para Sincronizar en CapCut.', conMicrofono())
                    + opcion('data-mic="no"', 'Sin micrófono', 'La ronda se guarda igual, sin audio.', !conMicrofono())
                    + '<p class="hoja-nota">El micrófono anda solo mientras estás en la pantalla del juego.</p>'
            }),
            tocar: (e) => {
                const b = e.target.closest('[data-mic]');
                if (!b) return;
                elegirMicrofono(b.dataset.mic === 'si');
                return 'cerrar';
            },
            alCerrar
        });
        return true;
    }
    return false;
}
