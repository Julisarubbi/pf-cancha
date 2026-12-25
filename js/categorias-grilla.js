// La grilla de gráficas: lo que solo ella tiene en las pantallas de los formatos de categorías (PF, 25/12/2026: «sacar de la pantalla
// compartida lo que es solo de la grilla y de la pirámide»): OTRO JUGADOR (los jugadores de más de una respuesta) y sus estilos.
// Es una parte de js/categorias.js. Importa de la base (js/categorias-base.js) y de las partes de más abajo; lo que necesita de más arriba
// lo pide por `pantalla`, el registro de la base. Las pantallas no la nombran: llegan acá por el motor (M().pintarLoSuyo(), M().teclaPropia(…)).

import * as GR from './grilla-video.js';
import { s, v, fotos, ponerElegido, pantalla } from './categorias-base.js';
import { cargarFotos, completarConCatalogo } from './categorias-fotos.js';
import { guardar, ESTILOS_GRILLA, leerGrilla } from './categorias-elegido.js';

// OTRO JUGADOR (O): el último que contestó nombró a uno más del mismo país; desde acá aparecen todos juntos. Cada vez
// se suma uno (hasta 4 en total).
function otroAhora() {
    const k = v.marcas.length - 1;
    if (k < 0 || !pantalla.M().limitesOtro || v.marcas[k].cat !== 0) return;
    const j = GR.otrosDe(pantalla.ronda(), v.marcas[k]).length;
    if (j >= GR.OTROS.length) return;
    const [min, max] = pantalla.M().limitesOtro(pantalla.ronda(), k, j);
    v.marcas[k][GR.OTROS[j]] = Math.round(Math.max(min, Math.min(max, pantalla.ahora())) * 60) / 60;
    pantalla.M().preparar(pantalla.ronda()).then(() => v && (v.dibujado = '')).catch(() => {});
    const b = document.getElementById('cat-otro');
    if (b) {
        b.classList.remove('toco');
        void b.offsetWidth;
        b.classList.add('toco');
    }
    pantalla.pintarMarcas();
}

// Lo que el motor de la grilla suma a lo común (js/categorias-motores.js). `this` es el motor: limitesOtro existe solo con RESPONDIÓ / NO SABE.
export const LO_DE_LA_GRILLA = {
    htmlBotonesDeMas() {
        return this.limitesOtro ? '<button class="ronda-chico cat-aparece" data-accion="otro" id="cat-otro">OTRO JUGADOR <kbd>O</kbd></button><p class="ronda-explica">Si nombra a otro del mismo país: desde acá aparecen juntos, uno al lado del otro. Cada vez que lo tocás se suma uno más (hasta 4). Sus gráficas son «-si2», «-si3» y «-si4»; si no las subiste, se ponen en Rondas.</p>' : '';
    },
    // En la línea de tiempo: cuándo aparece cada jugador de más (punteada blanca).
    marcasDeMas(r) {
        return this.limitesOtro ? v.marcas.flatMap((a, k) => GR.otrosDe(r, a).map((t, j) => ({ que: `o${k}.${j}`, t, color: '#FFFFFF', texto: `${['otro', 'tercero', 'cuarto'][j]} de ${r.items[a.i]?.nombre ?? ''}`, sola: true, abajo: true }))) : [];
    },
    moverMarcaDeMas(r, que, t) {
        if (!String(que).startsWith('o')) return false;
        const [k, j] = String(que).slice(1).split('.').map(Number);
        const [min, max] = this.limitesOtro(r, k, j);
        v.marcas[k][GR.OTROS[j]] = Math.round(Math.max(min, Math.min(max, t)) * 60) / 60;
        return true;
    },
    teclaPropia(tecla) {
        if ((tecla !== 'o' && tecla !== 'O') || !this.limitesOtro) return false;
        otroAhora();
        return true;
    },
    accionPropia(accion) {
        if (accion !== 'otro') return false;
        otroAhora();
        return true;
    },
    // Deshacer: el último jugador de más que sumó la última respuesta.
    deshacerEnLaUltima(a) {
        if (!Number.isFinite(a.otro)) return false;
        delete a[[...GR.OTROS].reverse().find((q) => Number.isFinite(a[q]))];
        return true;
    },
    // Con RESPONDIÓ / NO SABE, las gráficas «-si2», «-si3»… son de los jugadores de más.
    conTerceras() {
        return this.variasGraficas && s.botones === 'respondio';
    },
    // Otro estilo: sus botones, su título, sus elegidos y sus gráficas.
    cambiarEstilo(estilo, repintar) {
        if (!ESTILOS_GRILLA[estilo]) return false;
        if (estilo === s.estilo) return true;
        guardar();
        ponerElegido({ ...leerGrilla(estilo), modo: 'juego' });
        guardar();
        cargarFotos().then(completarConCatalogo).catch(() => {}).then(() => {
            if (!s) return;
            s.juego = s.juego.filter((n) => fotos.has(n));
            repintar();
        });
        return true;
    }
};
