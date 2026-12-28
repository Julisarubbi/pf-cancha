// La base de Pan y queso y Mano a mano (js/panyqueso.js): su estado y las piezas chicas que usan todas sus partes.
//
// js/panyqueso.js se partió el 28/12/2026 (PF: «partir las cuatro pantallas grandes que quedaron enteras»; tenía 1220 líneas). Cada parte
// (js/panyqueso-guardado.js, js/panyqueso-edicion.js, js/panyqueso-juego.js) importa de acá y de las partes de más abajo, nunca de una de más arriba: lo que necesita de más arriba lo pide por
// `pantalla`, el registro. Lo que cambia mientras se usa vive acá, cada cosa con su «poner», porque un archivo no puede cambiarle una
// variable a otro.

import { dibujarPanYQuesoCancha } from './panyqueso-video.js';

// Lo que una parte le pide a las de más arriba (a otra parte o a la pantalla). Cada archivo anota acá, al cargarse, las funciones suyas
// que piden los de abajo; se usan recién cuando la pantalla está andando.
export const pantalla = {};

export const MOTOR_PYQ = {
    id: 'panyqueso',
    titulo: 'Pan y queso',
    rotulo: 'PAN Y QUESO',
    dos: true,
    bajada: 'Dos equipos y, puesto por puesto, el hincha elige con cuál se queda: el elegido vuela a su lugar en la cancha y al final queda el once que armó. Armás cada edición con los dos equipos, la formación y los jugadores de cada puesto.',
    dibujar: dibujarPanYQuesoCancha
};
export let M = MOTOR_PYQ;
export const ponerMotor = (x) => (M = x);
export let guardarFotoYa = null; // lo que falta guardar de la foto que se está ajustando (al irse de la pantalla)
export const ponerGuardarFotoYa = (x) => (guardarFotoYa = x);
