// La base de js/juegos-ronda.js (lo que Rondas necesita saber de cada juego): las piezas chicas que usan todas sus partes.
//
// js/juegos-ronda.js se partió el 28/12/2026 (PF: «partir las cuatro pantallas grandes que quedaron enteras»; tenía 1676 líneas). Cada parte
// (js/juegos-ronda-clasicos.js, js/juegos-ronda-ediciones.js, js/juegos-ronda-once.js, js/juegos-ronda-duelos.js, js/juegos-ronda-formatos.js) trae los juegos de una familia; importa de acá y de las
// partes de más abajo, nunca de una de más arriba: lo que necesita de más arriba lo pide por `pantalla`, el registro.


// Lo que una parte le pide a las de más arriba (a otra parte o a la pantalla). Cada archivo anota acá, al cargarse, las funciones suyas
// que piden los de abajo; se usan recién cuando la pantalla está andando.
export const pantalla = {};

export const decima = (x) => Math.round(x * 10) / 10;
export const mayusculaSola = (t) => String(t).toLowerCase().replace(/(^|\s)\p{L}/gu, (x) => x.toUpperCase());
// Lo que se trae de la edición, de la pantalla de cada juego (se carga recién al tocar el botón).
export const traeDe = (modulo, funcion) => (r) => modulo().then((x) => x[funcion](r));
export const deOnce = traeDe(() => import('./panyqueso.js'), 'aspectoDeOnce');
export const deFormacion = traeDe(() => import('./formacion.js'), 'aspectoDeFormacion');
export const deCategorias = traeDe(() => import('./categorias.js'), 'aspectoDeCategorias');
