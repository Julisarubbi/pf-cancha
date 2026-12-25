// El taller de gráficas (PF, 19/12/2026): en lugar de armar en Canva la gráfica de cada jugador, se sube la foto normal,
// se acomoda en el círculo con el aro de la bandera y sale el PNG de 3375 × 3375 con el fondo transparente, igual a las
// de Canva. El plan, con las pantallas y lo decidido: el documento «Taller de gráficas en PF Cancha: el plan».
//
// Direcciones: #/taller (la biblioteca) · #/taller/subir (nombre y país de las fotos elegidas) · #/taller/ajustar (el
// círculo para mover, agrandar y girar, con la tanda abajo) · #/taller/tanda (la tanda junta y guardar los PNG).
//
// Lo guardado, todo en el celular:
//   la foto original de cada jugador, en el almacén `fotos` con la clave 'taller:<id>' (como imagen, sin achicar salvo
//   que pase de 4000 px de lado);
//   los datos, en localStorage 'pfc:taller:jugadores': [{ id, nombre, pais, w, h, A, A0, hecha, fecha, auto }], donde A
//   es el encuadre (cómo va la foto original en la gráfica de 3375: [a, b, c, d, e, f], como setTransform del canvas), A0
//   el de entrada, al que vuelve «Automática», y auto si A0 es el de la automática (js/automatica.js) o, si no encontró
//   la cara, el de llenar el círculo;
//   la tanda que se está ajustando (los ids), en 'pfc:taller:tanda'.
// El respaldo general ya lleva todo esto (el almacén de fotos entero y todo lo de localStorage que empieza con «pfc:»).
//
// Las medidas son las de las gráficas de PF: la foto en un círculo de 1567 de radio, el aro de la bandera de 1567 a 1600
// (sacado de cada bandera redonda de banderas/, al 90 % del radio en cada ángulo) y afuera, transparente.
// Las guías (cabeza, ojos, mentón) son dónde quedan en sus 14 gráficas de Canva (la mediana), medidas el 19/12/2026.

import { app, ponerApp, ponerPrestada, ponerPintarAjustar, pantalla } from './taller-base.js';
import { pantallaBiblioteca, pantallaSubir } from './taller-biblioteca.js';
import { pantallaAjustar } from './taller-ajustar.js';
import { pantallaTanda } from './taller-usar.js';
import { vistaDe, dibujar } from './taller-imagenes.js';

// ---------- Las pantallas ----------

export function pantallaTaller(raiz, partes) {
    ponerApp(raiz);
    app.onclick = null;
    ponerPintarAjustar(null);
    if (partes[1] !== 'ajustar') ponerPrestada(null);
    if (partes[1] === 'subir') return pantallaSubir();
    if (partes[1] === 'ajustar') return pantallaAjustar();
    if (partes[1] === 'tanda') return pantallaTanda();
    return pantallaBiblioteca();
}

function pintarMinis(contenedor, lista) {
    for (const b of contenedor.querySelectorAll('[data-jugador]')) {
        const j = lista.find((x) => x.id === b.dataset.jugador);
        const cv = b.querySelector('canvas');
        if (!j || !cv) continue;
        dibujar(cv, j, null, false);
        vistaDe(j).then((v) => b.isConnected && dibujar(cv, j, v, false));
    }
}

// Lo que este archivo exportaba y ahora vive en sus partes: se sigue pidiendo acá.
export { conOtraFoto } from './taller-base.js';
export { encuadreInicial, limitar, DIBUJOS_ARO } from './taller-imagenes.js';
export { jugadoresDelTaller, pintarMiniDelTaller, circuloDeArchivo, ajustableDeArchivo, ajustableDelTaller, ajustableDe, lienzoAjustado, circuloAjustado, montarAjuste, graficaDelTaller } from './taller-juegos.js';
export { nombreDesdeArchivo } from './taller-biblioteca.js';
export { ajustarDesdeJuego, ajustadosDesdeJuego, buscarEnTaller } from './taller-ajustar.js';
export { nombresParaJuego, leerBiblioteca } from './taller-usar.js';

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./taller-base.js).
Object.assign(pantalla, { pantallaTaller, pintarMinis });
