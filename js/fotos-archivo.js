// Compartir y recibir las fotos de los jugadores (PF, 17/12/2026): un archivo .json con todas las de un formato, para
// pasarlas de la compu al celular o mandárselas a un amigo. Es lo que se sube en el paso 1: las fotos de Leyenda, Ídolo,
// Crack y, igual, las gráficas de la grilla, de «Mejor o peor» y de la pirámide. Cada formato tiene las suyas aparte
// (su `prefijo` en el almacén de fotos), y el archivo dice de cuál es: solo se recibe en ese.
//
// Lo que llega lo pudo armar cualquiera: antes de guardarlo se revisa campo por campo y se deja solo lo que tiene la
// forma de una foto (un nombre, imágenes data:image/… y si es solo el nombre).

import { aroLimpio } from './dibujos-aro.js';
import { HEX } from './comun.js';

export const FORMATO_FOTOS = 'pf-cancha-fotos';
const VERSION = 1;
// Los formatos que suben fotos, con su nombre para los avisos.
export const DE_QUIEN = {
    'lic:': 'Leyenda, Ídolo, Crack',
    'grilla:': 'Grilla · ¿Te hubiese gustado…?',
    'grilla-pais:': 'Grilla · El mejor, por país',
    'grilla-equipo:': 'Grilla · El mejor, por equipo',
    'escala:': 'Mejor o peor',
    'piramide:': 'Pirámide'
};
const IMAGEN = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const CAMPOS = ['foto', 'foto2', 'foto3', 'foto4', 'foto5'];
const MAX = 500;
// «Mejor o peor» (js/grafica-nombre.js): los colores de la placa con el nombre y el aro.
const placaBien = (p) => (p && ['fondo', 'letra', 'sombra'].every((k) => HEX.test(p[k] ?? '')) ? { placa: { fondo: p.fondo, letra: p.letra, sombra: p.sombra } } : {});
const aroBien = (a) => (aroLimpio(a) ? { aro: aroLimpio(a) } : {});

// ---------- Armar el archivo ----------
// `lista`: [{ nombre, foto, foto2?, …, sinFoto? }], en el orden en que se subieron.
export function archivoDeFotos(prefijo, lista, nombre) {
    const datos = {
        formato: FORMATO_FOTOS,
        version: VERSION,
        fecha: Date.now(),
        prefijo,
        fotos: lista.map((f) => {
            const una = { nombre: f.nombre };
            for (const c of CAMPOS) if (typeof f[c] === 'string' && f[c]) una[c] = f[c];
            if (f.sinFoto) una.sinFoto = true;
            return Object.assign(una, placaBien(f.placa), aroBien(f.aro));
        })
    };
    return new File([JSON.stringify(datos)], nombre, { type: 'application/json' });
}

// ---------- Leer lo que llegó ----------
// Devuelve { prefijo, fotos: [{ nombre, foto, foto2?, …, sinFoto? }] }, ya revisado. Si no es un archivo de fotos, tira
// un error con el porqué.
export function leerFotos(textoArchivo) {
    let datos;
    try {
        datos = JSON.parse(textoArchivo);
    } catch {
        throw new Error('Este archivo no es de fotos de PF Cancha.');
    }
    if (datos?.formato !== FORMATO_FOTOS || !Array.isArray(datos.fotos) || !DE_QUIEN[datos.prefijo]) throw new Error('Este archivo no es de fotos de PF Cancha.');
    if (!(datos.version <= VERSION)) throw new Error('Este archivo es de una versión más nueva de PF Cancha: abrí PF Cancha con señal para que se actualice y probá de nuevo.');
    const fotos = [];
    for (const f of datos.fotos.slice(0, MAX)) {
        const nombre = typeof f?.nombre === 'string' ? f.nombre.trim().slice(0, 80) : '';
        if (!nombre || typeof f.foto !== 'string' || !IMAGEN.test(f.foto)) continue;
        const una = { nombre };
        for (const c of CAMPOS) if (typeof f[c] === 'string' && IMAGEN.test(f[c])) una[c] = f[c];
        if (f.sinFoto === true) una.sinFoto = true;
        fotos.push(Object.assign(una, placaBien(f.placa), aroBien(f.aro)));
    }
    if (!fotos.length) throw new Error('Este archivo no tiene ninguna foto.');
    return { prefijo: datos.prefijo, fotos };
}
