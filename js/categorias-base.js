// La base de los formatos de categorías (js/categorias.js): su estado y las piezas chicas que usan todas sus partes.
//
// js/categorias.js se partió el 25/12/2026 (PF: «hacelo el 9 completo»: con los motores completos había llegado a 3000 líneas). Cada
// parte (js/categorias-fotos.js, -elegido, -motores, -paso1, -pantalla-video y -marcas) importa de acá y de las partes de más abajo,
// nunca de una de más arriba: lo que necesita de más arriba lo pide por `pantalla`, el registro. Lo que cambia mientras se usa (lo
// elegido `s`, el video `v`, las fotos…) vive acá, cada cosa con su «poner», porque un archivo no puede cambiarle una variable a otro.

import { placaDe } from './placas.js';
import { cuadrosDeRonda } from './cuadros.js';
import { ENCUADRE } from './categorias-video.js';

// Lo que una parte le pide a las de más arriba (a otra parte o a la pantalla). Cada archivo anota acá, al cargarse, las funciones suyas
// que piden los de abajo; se usan recién cuando la pantalla está andando.
export const pantalla = {};

export const CLAVE = 'pfc:categorias';
const CLAVE_ENCUADRE = 'pfc:categorias:encuadre'; // tamaño y altura de la gráfica, los últimos que se usaron
export function leerEncuadre() {
    try {
        const e = JSON.parse(localStorage.getItem(CLAVE_ENCUADRE) || 'null');
        const k = Number(e?.escala), y = Number(e?.posY);
        return {
            escala: Number.isFinite(k) ? Math.max(ENCUADRE.escala.min, Math.min(ENCUADRE.escala.max, k)) : 1,
            posY: Number.isFinite(y) ? Math.max(ENCUADRE.posY.min, Math.min(ENCUADRE.posY.max, y)) : 0
        };
    } catch {
        return { escala: 1, posY: 0 };
    }
}
export function guardarEncuadre(e) {
    try {
        localStorage.setItem(CLAVE_ENCUADRE, JSON.stringify(e));
    } catch {
        /* queda solo mientras se está en la pantalla */
    }
}
export const MARGEN = 6; // segundos de audio que se guardan antes de la presentación y después de la última respuesta
export const PESADO = 1.5e9; // desde acá, puede que el navegador no llegue a leerle el audio al video
export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
export const iconoPlay = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>';
export const iconoPausa = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
export const seg1 = (s) => `${(Math.round(s * 10) / 10).toLocaleString('es-AR')} s`;
export const pesoTexto = (b) => (b >= 1e9 ? `${(b / 1e9).toLocaleString('es-AR', { maximumFractionDigits: 1 })} GB` : `${Math.round(b / 1e6)} MB`);
// «UNIVERSITARIO DE VINTO» → «Universitario de Vinto»; las siglas de dos letras quedan en mayúscula: «GV San José»,
// «Toronto FC». «La» y «El» van como nombre: «Unión La Calera».
const CHICAS = new Set(['de', 'del', 'y', 'da', 'do', 'das', 'dos']);
const PALABRAS_CORTAS = new Set(['al', 'fe', 'le', 'ñu', 'st', 'la', 'el']); // de dos letras, pero no son siglas
const ESPECIALES = { 'LA GALAXY': 'LA Galaxy' };
export const lindo = (n) => ESPECIALES[n] ?? n.toLocaleLowerCase('es').split(' ').map((w, i) => {
    if (CHICAS.has(w) && i) return w;
    if (w.length <= 2 && !CHICAS.has(w) && !PALABRAS_CORTAS.has(w)) return w.toLocaleUpperCase('es');
    return w.charAt(0).toLocaleUpperCase('es') + w.slice(1);
}).join(' ');
export const srcDe = (carpeta, nombre) => encodeURI(`escudos-pf/${carpeta}/${nombre}.webp`);
export const TIPOS = [['clubes', 'Clubes'], ['selecciones', 'Selecciones'], ['jugadores', 'Jugadores']];
export let fotos = new Map(); // clave → { foto, foto2?, foto3?, nombre, sinFoto? } (foto3: en RESPONDIÓ, el segundo que nombró)
export const ponerFotos = (x) => (fotos = x);
export let s = null; // lo elegido (paso 1)
export const ponerElegido = (x) => (s = x);
export let v = null; // el paso 2: el video, su audio y las marcas
export const ponerVideo = (x) => (v = x);
export let app = null;
export const ponerApp = (x) => (app = x);
export let editar = false; // entrando por «Editar un video» (#/editar/…): sin la cancha, directo al video
export const ponerEditar = (x) => (editar = x);
// El nombre de un archivo, si dice algo («IMG_1234», no).
export const nombreDeGrafica = (archivo) => {
    const base = archivo.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
    return !base || /^(img|image|imagen|photo|foto|dsc|pxl|screenshot|captura|whatsapp|unnamed|descarga)\b/i.test(base) || /^[\d\s]+$/.test(base) ? '' : base.slice(0, 40);
};
// Dónde se arma: la dirección de este paso 1, más la gráfica.
export const rutaDeGrafica = (cual) => `${editar ? '#/editar/escala-mejor' : '#/escala/mejor'}/grafica/${encodeURIComponent(cual)}`;
export const armarOtra = (clave) => rutaDeGrafica(clave.slice('escala:'.length));
export let avisoTaller = ''; // «Llegaron 8 gráficas del taller…», en el paso 1, hasta que se cambia de pantalla
export const ponerAvisoTaller = (x) => (avisoTaller = x);
// «Mejor o peor»: cada gráfica como sale en el video, con su nombre abajo.
export const LAPIZ = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.2-4.8L16.4 4a2.3 2.3 0 0 1 3.3 3.3L8.5 18.7z"/></svg>';
export const tc = (t) => {
    const C = cuadrosDeRonda(v), f = Math.max(0, Math.round(t * C));
    return `${String(Math.floor(f / (60 * C))).padStart(2, '0')}:${String(Math.floor(f / C) % 60).padStart(2, '0')}:${String(f % C).padStart(2, '0')}`;
};
// Sin los minutos mientras no hacen falta: «04:30» es a los 4 segundos y 30 cuadros; al minuto, «01:04:30».
export const tcCorto = (t) => tc(t).replace(/^00:/, '');
// El color de cada botón, para las marcas: el de su formato. Un botón blanco, en gris, que sobre el fondo claro no se vería.
export const sinBlanco = (c) => (c.toUpperCase() === '#FFFFFF' ? '#BBBBBB' : c);
export const botonesDeLaPlaca = () => {
    const p = placaDe(s.pais);
    return p.botones ?? p.franjas;
};
// Deshacer y rehacer (⌘Z y ⌘⇧Z; en Windows, Ctrl): las marcas, las apariciones, el arranque de la presentación y quiénes
// pasan. Cada cambio queda anotado (hasta 200).
const fotoDelVideo = () => JSON.stringify({ marcas: v.marcas, aparece: v.aparece, desde: v.desde, primero: v.primero, presentacion: s.presentacion });
export function anotar() {
    if (!v) return;
    const f = fotoDelVideo();
    if (!v.historia) {
        v.historia = [f];
        v.paso = 0;
        return;
    }
    if (v.historia[v.paso] === f) return;
    v.historia = v.historia.slice(0, v.paso + 1);
    v.historia.push(f);
    if (v.historia.length > 200) v.historia.shift();
    v.paso = v.historia.length - 1;
}
