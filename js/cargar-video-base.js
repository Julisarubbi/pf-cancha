// La base de «Cargar video» (js/cargar-video.js): su estado y las piezas chicas que usan todas sus partes.
//
// js/cargar-video.js se partió el 28/12/2026 (PF: «partir las cuatro pantallas grandes que quedaron enteras»; tenía 1406 líneas). Cada parte
// (js/cargar-video-borrador.js, js/cargar-video-presentacion.js, js/cargar-video-marcas.js, js/cargar-video-linea.js) importa de acá y de las partes de más abajo, nunca de una de más arriba: lo que necesita de más arriba lo pide por
// `pantalla`, el registro. Lo que cambia mientras se usa vive acá, cada cosa con su «poner», porque un archivo no puede cambiarle una
// variable a otro.

import { cuadrosDeRonda } from './cuadros.js';
import { esc, pesoTexto } from './comun.js';

// Lo que una parte le pide a las de más arriba (a otra parte o a la pantalla). Cada archivo anota acá, al cargarse, las funciones suyas
// que piden los de abajo; se usan recién cuando la pantalla está andando.
export const pantalla = {};

export let fv = null;
export const ponerVideo = (x) => (fv = x);
export const DESPUES_DE_RESPUESTA = 1.5, ANTES_DE_RESPUESTA = 4, AL_FINAL = 3, MARGEN_AUDIO = 2;
export const CUADRO_V = () => 1 / cuadrosDeRonda(fv); // un cuadro del video: 30 o 60 por segundo (js/cuadros.js)
const PEGADA = 0.15; // con `libre`, lo menos entre dos marcas (o lo que diga su `pegada`)
export const pegadaV = () => fv?.motor.libre?.pegada ?? PEGADA;
export const VENTANAS_V = [2, 4, 8, 16, 32, 64];
export const PESADO_V = 1.5e9;
export const botonDe = (cat) => fv?.motor.botones.find((b) => b.cat === cat) ?? fv?.motor.medio?.boton(cat) ?? { color: '#888', texto: '' };
export const tc = (t) => {
    const C = cuadrosDeRonda(fv), f = Math.max(0, Math.round(t * C));
    return `${String(Math.floor(f / (60 * C))).padStart(2, '0')}:${String(Math.floor(f / C) % 60).padStart(2, '0')}:${String(f % C).padStart(2, '0')}`;
};
// Sin los minutos mientras no hacen falta: «04:30» es a los 4 segundos y 30 cuadros; al minuto, «01:04:30».
export const tcCorto = (t) => tc(t).replace(/^00:/, '');
export const claroV = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};
export let enMano = null; // el último video abierto: { clave, archivo, audio, picos, guardada? }
export const ponerEnMano = (x) => (enMano = x);
export let seguir = null; // la pantalla a la que se vuelve desde los cortes, con sus marcas puestas
export const ponerSeguir = (x) => (seguir = x);
export const redondo = (x) => Math.round(x * 60) / 60;
export function avisarV(texto) {
    fv.aviso = texto;
    pintarEstadoV();
    clearTimeout(fv.relojAviso);
    fv.relojAviso = setTimeout(() => {
        if (!fv) return;
        fv.aviso = '';
        pintarEstadoV();
    }, 3500);
}
export function pintarEstadoV() {
    const caja = document.getElementById('fv-estado');
    if (!caja || !fv) return;
    const t = fv.aviso ? `<span class="rojo">${esc(fv.aviso)}</span>`
        : fv.errorVideo ? '<span class="rojo">Este navegador no puede mostrar este video. Probá en Safari, o con una copia en H.264 (por ejemplo, exportada desde CapCut).</span>'
        : fv.error ? `<span class="rojo">${esc(fv.error)}</span>`
        : fv.leyendo ? `Leyendo el audio del video… (${pesoTexto(fv.archivo.size)}${fv.archivo.size > PESADO_V ? '; es pesado, puede tardar o no llegar' : ''}). Mientras, ya podés buscar dónde arranca.`
        : fv.cortes?.length ? 'Tus cortes están guardados: lo rayado en la línea es lo que sacaste, y no sale en el video.'
        : '';
    caja.innerHTML = t;
    caja.hidden = !t;
}
