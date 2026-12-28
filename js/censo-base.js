// La base de el Censo de hinchas (js/censo.js): su estado y las piezas chicas que usan todas sus partes.
//
// js/censo.js se partió el 28/12/2026 (PF: «partir las cuatro pantallas grandes que quedaron enteras»; tenía 1149 líneas). Cada parte
// (js/censo-guardado.js, js/censo-datos.js, js/censo-marcar.js, js/censo-vista.js) importa de acá y de las partes de más abajo, nunca de una de más arriba: lo que necesita de más arriba lo pide por
// `pantalla`, el registro. Lo que cambia mientras se usa vive acá, cada cosa con su «poner», porque un archivo no puede cambiarle una
// variable a otro.

import { ESCUDOS_PF } from './escudos-pf.js';
import { sinTildes, esc } from './comun.js';

// Lo que una parte le pide a las de más arriba (a otra parte o a la pantalla). Cada archivo anota acá, al cargarse, las funciones suyas
// que piden los de abajo; se usan recién cuando la pantalla está andando.
export const pantalla = {};

export const CRUZ = '<svg class="censo-cruz" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="#fff"/><circle cx="24" cy="24" r="20.5" fill="#E8112D"/><path d="M16 16l16 16M32 16L16 32" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/></svg>';
const COLORES = ['#6CB4EE', '#FFB020', '#19E065', '#FF7B86', '#C79BFF', '#FFD23F', '#4DD9C6', '#FF9BD2', '#B8D65A'];
export const colorDe = (i) => COLORES[i % COLORES.length];
export const TITULO = 'Censo de hinchas';
export const ROTULO = 'CENSO DE HINCHAS';
export const BAJADA = '¿De qué equipo sos? Cargás el video con todas las respuestas, PF Cancha cuenta a las personas solo y vos marcás el equipo que nombra cada una. Sale la gráfica con los escudos y sus votos, sin fondo, para ponerla arriba en CapCut.';
export const srcDe = (carpeta, nombre) => encodeURI(`escudos-pf/${carpeta}/${nombre}.webp`);
const TODOS = Object.entries(ESCUDOS_PF).flatMap(([carpeta, nombres]) => nombres.map((nombre) => ({ carpeta, nombre, src: srcDe(carpeta, nombre), clave: sinTildes(nombre) })));
// Los que van con lo escrito: primero los que empiezan así, y los argentinos antes.
function buscarEscudos(q, cuantos = 12) {
    const s = sinTildes(q);
    if (!s) return [];
    const puntos = (e) => (e.clave.startsWith(s) ? 0 : e.clave.split(/[\s(.]+/).some((w) => w.startsWith(s)) ? 1 : 2) * 2 + (e.carpeta === 'Argentina' ? 0 : 1);
    return TODOS.filter((e) => e.clave.includes(s) || sinTildes(e.carpeta) === s).sort((a, b) => puntos(a) - puntos(b) || a.clave.localeCompare(b.clave)).slice(0, cuantos);
}
export const htmlResultados = (q) => {
    const r = buscarEscudos(q);
    return `${r.map((e, i) => `<button type="button" class="censo-resultado${i ? '' : ' primero'}" data-sumar="${esc(e.src)}" data-nombre="${esc(e.nombre)}"><img src="${esc(e.src)}" alt="" loading="lazy"><span>${esc(e.nombre)}<small>${esc(e.carpeta)}</small></span></button>`).join('')}${q.trim() ? `<label class="censo-resultado censo-subir"><span>${r.length ? '¿No está? ' : 'No está. '}Subir el escudo<small>PNG sin fondo</small></span><input type="file" accept="image/*" data-subir-escudo hidden></label>` : ''}`;
};
export let cs = null;
export const ponerCenso = (x) => (cs = x);
export function pintarEstado() {
    const p = document.getElementById('censo-estado');
    if (!p || !cs) return;
    const t = cs.aviso || cs.error ? `<span class="rojo">${esc(cs.aviso || cs.error)}</span>` : cs.leyendo ? 'Leyendo el sonido del video…' : '';
    p.innerHTML = t;
    p.hidden = !t;
}
export function pintarOtros() {
    const o = document.getElementById('censo-otros');
    if (o) o.innerHTML = htmlResultados(cs.q);
    document.getElementById('censo-votar')?.classList.toggle('buscando', !!cs.q.trim());
}
