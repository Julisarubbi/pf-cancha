// La pirámide: lo que solo ella tiene en las pantallas de los formatos de categorías (PF, 25/12/2026: «sacar de la pantalla compartida lo
// que es solo de la grilla y de la pirámide»): SE ACHICA, los de arriba (sumarlos, moverlos, cambiarles la gráfica, sacarlos), sus tres
// secciones en la pantalla del video y los colores de los escalones.
// Es una parte de js/categorias.js. Importa de la base (js/categorias-base.js) y de las partes de más abajo; lo que necesita de más arriba
// lo pide por `pantalla`, el registro de la base. Las pantallas no la nombran: llegan acá por el motor (M().pintarLoSuyo(), M().teclaPropia(…)).

import * as PI from './piramide-video.js';
import { guardarFoto } from './rondas.js';
import { s, v, esc, tcCorto, fotos, pantalla } from './categorias-base.js';
import { src, nombreDe, cargarFotos, achicarFoto, subirFotos } from './categorias-fotos.js';
import { guardar } from './categorias-elegido.js';
import { cartelAviso, cartelPregunta } from './cartel.js';
import { conColorDeClub } from './comun.js';

// La pirámide: los de arriba, en el orden en que van (el 1 en la punta, el 2 a la izquierda, el 3 a la derecha), con
// cuándo aparece cada uno y para cambiarle la gráfica o sacarlo (PF, 16/12/2026: «si me equivoqué de gráfica…»).
function pintarArriba() {
    const caja = document.getElementById('cat-arriba');
    if (!caja) return;
    const arriba = s.juego.map((n, j) => ({ n, j })).filter(({ n }) => !PI.esEscalon({ nombre: nombreDe(n) }));
    caja.innerHTML = `${arriba.length
        ? arriba.map(({ n, j }, k) => {
            const a = v.marcas[j];
            return `<div class="cat-arriba-fila">
  <span class="cat-arriba-num">${k + 1}</span><img src="${src(n)}" alt="">
  <span class="cat-arriba-datos"><b title="${esc(nombreDe(n))}">${esc(nombreDe(n))}</b><small>${a ? `aparece en ${tcCorto(a.momento)}` : j === v.marcas.length ? 'va ahora: APARECE ARRIBA (1)' : 'todavía no'}</small></span>
  <span class="cat-arriba-botones"><button class="ronda-chico" data-mover-arriba="${esc(n)}|-1" aria-label="Subir" title="Que vaya antes"${k ? '' : ' disabled'}>↑</button><button class="ronda-chico" data-mover-arriba="${esc(n)}|1" aria-label="Bajar" title="Que vaya después"${k < arriba.length - 1 ? '' : ' disabled'}>↓</button><label class="ronda-chico" title="Cambiarle la gráfica">Cambiar<input type="file" accept="image/*" data-cambiar-arriba="${esc(n)}" hidden></label><button class="ronda-chico" data-sacar-arriba="${esc(n)}" title="Sacarlo">Sacar</button></span>
</div>`;
        }).join('')
        : ''}<p class="ronda-explica">${arriba.length ? 'En el orden en que los nombra: el 1 va en la punta, el 2 a la izquierda y el 3 a la derecha. Con ↑ ↓ cambiás el orden (las marcas quedan donde están).' : 'Si al final nombra a los de arriba (el top 3), sumalos acá, en el orden en que los nombra.'}</p>`;
}
// Cambia de lugar a uno de arriba con el de al lado: las marcas quedan en su momento, cambia quién aparece en cada una.
function moverArriba(n, paso) {
    const j = s.juego.indexOf(n), k = j + paso;
    if (j < 0 || k < 0 || k >= s.juego.length || PI.esEscalon({ nombre: nombreDe(s.juego[k]) })) return;
    [s.juego[j], s.juego[k]] = [s.juego[k], s.juego[j]];
    guardar();
    pantalla.M().preparar(pantalla.ronda()).then(() => v && (v.dibujado = '')).catch(() => {});
    pantalla.pintarMarcas();
}
// Saca a uno de arriba: con su marca, si ya la tenía (las de los que siguen quedan, corridas un lugar).
async function sacarArriba(n) {
    const j = s.juego.indexOf(n);
    if (j < 0 || !(await cartelPregunta(`¿Sacar a ${nombreDe(n)} de los de arriba?`))) return;
    if (j < v.marcas.length) {
        v.marcas.splice(j, 1);
        v.marcas.forEach((a, k) => (a.i = k));
    }
    s.juego.splice(j, 1);
    guardar();
    pantalla.M().preparar(pantalla.ronda()).then(() => v && (v.dibujado = '')).catch(() => {});
    pantalla.pintarMarcas();
}
// Le cambia la gráfica (y el nombre, el del archivo nuevo) a uno de arriba: la marca queda como estaba.
async function cambiarArriba(n, archivo) {
    try {
        const foto = await achicarFoto(archivo, true);
        await guardarFoto(n, foto, { nombre: archivo.name.replace(/\.[^.]+$/, '').trim() || nombreDe(n), fecha: Date.now() });
        await cargarFotos();
    } catch {
        cartelAviso('No se pudo abrir esa imagen.');
        return;
    }
    pantalla.M().preparar(pantalla.ronda()).then(() => v && (v.dibujado = '')).catch(() => {});
    pantalla.pintarMarcas();
}
// SE ACHICA (P), en la pirámide: el jugador grande de la presentación se achica y va a su lugar en este momento (antes
// de la primera respuesta). Tocándolo de nuevo, se corre.
function achicaAhora() {
    const [min, max] = PI.limitesAchica(pantalla.ronda());
    v.achica = Math.round(Math.max(min, Math.min(max, pantalla.ahora())) * 60) / 60;
    pantalla.pintarMarcas();
}

// Lo que el motor de la pirámide suma a lo común (js/categorias-motores.js).
export const LO_DE_LA_PIRAMIDE = {
    pasoDeGuardar: 4, // tiene una sección más antes de guardar
    // Sus tres secciones en la pantalla del video: la presentación (SE ACHICA), las respuestas y los de arriba.
    htmlSecciones: (palabras, colorDe) => `
      <div class="cat-seccion">
        <h2><span>1</span>Presentación <small class="cat-opcional">opcional</small></h2>
        <p class="ronda-explica" id="cat-achica-nota"></p>
        <button class="ronda-chico cat-aparece" data-accion="achica" id="cat-achica">SE ACHICA <kbd>P</kbd></button>
      </div>
      <div class="cat-seccion">
        <h2><span>2</span>Las respuestas</h2>
        <div class="cat-ahora" id="cat-ahora"></div>
        <div class="cat-botones cat-botones-dos">${palabras.map((p, k) => `<button class="cat-categoria" data-cat="${k}" style="${conColorDeClub(colorDe(k))}"><kbd>${k + 1}</kbd>${esc(p)}</button>`).join('')}</div>
        <div class="cat-dos">
          <button class="ronda-chico" data-accion="deshacer" title="Deshacer la última marca">Deshacer <kbd>⌫</kbd></button>
          <button class="ronda-chico" data-accion="grafica" id="cat-grafica"></button>
        </div>
        <div class="ronda-aciertos" id="cat-marcas"></div>
      </div>
      <div class="cat-seccion">
        <h2><span>3</span>Los de arriba <small class="cat-opcional">si los nombra</small></h2>
        <div class="cat-arriba" id="cat-arriba"></div>
        <label class="ronda-chico cat-sumar-arriba">+ Sumar uno de arriba<input type="file" id="cat-sumar-arriba" accept="image/*" multiple hidden></label>
      </div>
`,
    enchufarLoSuyo() {
        document.getElementById('cat-arriba')?.addEventListener('change', (e) => {
            const n = e.target.dataset?.cambiarArriba;
            const archivo = e.target.files?.[0];
            if (!n || !archivo || !v) return;
            e.target.value = '';
            cambiarArriba(n, archivo);
        });
        const sumar = document.getElementById('cat-sumar-arriba');
        if (sumar) sumar.onchange = async (e) => {
            const archivos = [...(e.target.files ?? [])];
            e.target.value = '';
            if (!archivos.length || !v) return;
            const antes = new Set(fotos.keys());
            for (const archivo of archivos) await subirFotos([archivo], { pintar: false }); // de a uno, en el orden en que se eligieron
            const nuevas = [...fotos.keys()].filter((n) => !antes.has(n));
            s.juego.push(...nuevas);
            guardar();
            pantalla.M().preparar(pantalla.ronda()).then(() => v && (v.dibujado = '')).catch(() => {});
            pantalla.pintarMarcas();
        };
    },
    enchufarColores(repintar) {
        for (const cual of ['si', 'no', 'base']) {
            const campo = document.getElementById(`cat-pira-${cual}`);
            if (campo) campo.onchange = (e) => {
                s.tonos = { ...PI.tonosDe({ tonos: s.tonos }), [cual]: e.target.value.toUpperCase() };
                repintar();
            };
        }
    },
    pintarLoSuyo() {
        pintarArriba();
        const notaAchica = document.getElementById('cat-achica-nota');
        if (notaAchica) notaAchica.textContent = Number.isFinite(v.achica)
            ? `El jugador arranca grande y se achica en ${tcCorto(v.achica)}. Tocalo de nuevo para correrlo; «Deshacer» lo saca.`
            : 'Tocalo cuando dice «top 100»: el jugador arranca grande al lado de la pirámide y ahí se achica a su lugar. Si no lo tocás, arranca chico.';
    },
    teclaPropia(tecla) {
        if (tecla !== 'p' && tecla !== 'P') return false;
        achicaAhora();
        return true;
    },
    accionPropia(accion, e) {
        const sacar = e.target.closest('[data-sacar-arriba]'), mover = e.target.closest('[data-mover-arriba]');
        if (accion === 'achica') achicaAhora();
        else if (sacar) sacarArriba(sacar.dataset.sacarArriba);
        else if (mover) {
            const [n, paso] = mover.dataset.moverArriba.split('|');
            moverArriba(n, Number(paso));
        } else return false;
        return true;
    },
    // Deshacer, antes que nada: SE ACHICA, si todavía no hay respuestas.
    deshacerPrimero() {
        if (v.marcas.length || !Number.isFinite(v.achica)) return false;
        delete v.achica;
        return true;
    },
    // En la ronda: cuándo se achica, y también en su primera respuesta.
    enLaPrimera: (a) => (Number.isFinite(v?.achica) ? { ...a, achica: v.achica } : a),
    deMasEnRonda: () => (Number.isFinite(v?.achica) ? { achica: v.achica } : {}),
    // Los escalones van antes que los de arriba (cada marca es del que le toca, en orden).
    ordenar(juego) {
        const esc = (k) => PI.esEscalon({ nombre: nombreDe(k) });
        return [...juego.filter(esc), ...juego.filter((k) => !esc(k))];
    }
};
