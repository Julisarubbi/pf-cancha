// Grande, Mediano, Chico desde el video de la cámara (en la compu, o en el celular con el video ya grabado), o en la
// cancha, con el celular como control mientras la cámara graba (js/categorias-cancha.js).
// #/categorias, en dos pasos:
//   1. Se elige el tipo (clubes o selecciones), de qué carpeta salen los escudos, la placa (los colores de qué país) y
//      los escudos del juego, en el orden en que se le preguntaron al hincha; después, cuáles de esos pueden pasar en la
//      presentación (los mismos clubes del juego; el primero no, porque entra último y se queda).
//   2. Se carga el video y, mirándolo con la gráfica encima, se toca 1, 2 o 3 cuando el hincha dice la categoría de
//      cada escudo. Al terminar se guarda como ronda (con el audio del video) y se abre en la pantalla de marcar,
//      para ajustar y armar el video limpio en 4K con fondo magenta.
// Lo elegido en el paso 1 queda en el celular (pfc:categorias). El video no se guarda: solo su audio, desde un rato
// antes de la presentación hasta un rato después de la última respuesta.

import { guardarFoto, fotosQueEmpiezan } from './rondas.js';
import { vaciarVideo } from './comun.js';
import { salirDeCancha } from './categorias-cancha.js';
import { graficaGuardada, guardarSubida } from './armar-grafica.js';
import { v, ponerVideo, fotos, s, ponerElegido, app, ponerApp, ponerEditar, ponerAvisoTaller, pantalla } from './categorias-base.js';
import { acomodarEncima } from './categorias-pantalla-video.js';
import { teclas } from './categorias-marcas.js';
import { calcularTonosAuto, cargarFotos, completarConCatalogo, achicarFoto, subirFotos } from './categorias-fotos.js';
import { leer, leerEscala, leerGrilla, CLAVE_ESCALA } from './categorias-elegido.js';
import { pintarElegir } from './categorias-paso1.js';
import { M } from './categorias-motores.js';

// ---------- La pantalla: lo que está abierto ----------

export function salirDeCategorias() {
    salirDeCancha();
    if (!v) return;
    cancelAnimationFrame(v.cuadro);
    clearTimeout(v.dormido);
    removeEventListener('keydown', teclas);
    removeEventListener('resize', acomodarEncima);
    try {
        v.video?.pause();
        v.video?.cerrar?.(); // el de «Solo el sonido» suelta su motor de audio
    } catch {
        /* ya no está */
    }
    // El video se vacía antes de soltar su dirección: si no, el navegador lo sigue pidiendo y anota que no lo encontró.
    if (v.video instanceof HTMLVideoElement) vaciarVideo(v.video);
    if (v.url) URL.revokeObjectURL(v.url);
    ponerVideo(null);
}

// `tipo`: 'jugadores' (Leyenda, Ídolo, Crack), 'clubes' o 'grilla', según de qué tarjeta del inicio se entró; si no,
// el último.
// `como.editar`: se entró por «Editar un video»; `como.estilo`: en la grilla, cuál (ESTILOS_GRILLA); si no, el último.
export function pantallaCategorias(a, tipo, como = {}) {
    salirDeCategorias();
    ponerApp(a);
    ponerAvisoTaller('');
    ponerEditar(como.editar === true);
    ponerElegido(tipo === 'grilla' ? { ...leerGrilla(como.estilo), modo: 'juego' } : tipo === 'escala' ? { ...leerEscala(como.estilo), modo: 'juego' } : { ...leer(), modo: 'juego' });
    if ((tipo === 'jugadores') !== M().deJugadores && (tipo === 'jugadores' || tipo === 'clubes')) {
        Object.assign(s, { tipo, juego: [], presentacion: [], presElegida: false });
        if (tipo === 'clubes' && s.carpeta === 'Selecciones') s.carpeta = 'Bolivia';
    }
    app.innerHTML = '<section class="pagina cat-pagina"></section>';
    graficaGuardada().then(cargarFotos).then(completarConCatalogo).catch(() => {}).then(entrarDelTaller).then(() => {
        if (!s) return;
        if (M().propioEsUnaSubida && !fotos.has(s.propio)) s.propio = '';
        if (M().conSubidas) {
            s.juego = s.juego.filter((n) => fotos.has(n) && n !== s.propio);
            s.presentacion = s.presentacion.filter((n) => s.juego.indexOf(n) > 0);
        }
        return calcularTonosAuto();
    }).then(() => s && !v && app.querySelector(':scope > .cat-pagina') && pintarElegir()); // si ya se fue a otra pantalla, no se pinta encima
}

// Una gráfica recién armada (js/armar-grafica.js) entra al juego: al medio, o al final de los rivales.
export function sumarAMejor(clave, centro) {
    const e = leerEscala('mejor'), juego = e.juego.filter((n) => n !== clave);
    let todo = null;
    try {
        todo = JSON.parse(localStorage.getItem(CLAVE_ESCALA) || 'null');
    } catch {
        /* de cero */
    }
    const suyo = { propio: centro ? clave : e.propio, tonos: e.tonos, juego: centro ? juego : [...juego, clave], presentacion: e.presentacion, presElegida: e.presElegida, titulo: e.titulo };
    localStorage.setItem(CLAVE_ESCALA, JSON.stringify({ ...(todo && typeof todo === 'object' ? todo : {}), estilo: 'mejor', mejor: suyo }));
}
export const mejorDelMedio = () => leerEscala('mejor').propio;

// Lo que manda el taller de gráficas (js/taller.js, «Usar en un juego», PF 19/12/2026): los PNG, con el nombre que espera
// este formato, entran por el mismo camino que «+ Subir» del paso 1 (subirFotos), así cada formato los toma con sus propias
// reglas. Lo único aparte: en los que no son la grilla, si ya hay uno con ese nombre se le cambia la gráfica, en lugar de
// sumar otro igual (en la grilla, subirFotos ya los empareja por nombre).
let delTaller = null;
export function recibirDelTaller(archivos) {
    delTaller = archivos?.length ? [...archivos] : null;
}
async function entrarDelTaller() {
    if (!s || !delTaller) return;
    const archivos = delTaller;
    delTaller = null;
    const nuevos = [];
    for (const archivo of archivos) {
        const base = archivo.name.replace(/\.[^.]+$/, '').trim();
        const ya = M().laQueYaEstaba(base);
        if (!ya) {
            nuevos.push(archivo);
            continue;
        }
        try {
            const [clave, f] = ya;
            const estaba = (await fotosQueEmpiezan(clave)).find((x) => x.clave === clave) ?? {}, { foto: _vieja, sinFoto: _sin, ...resto } = estaba;
            if (M().seArman) await guardarSubida(archivo, { ya: { ...estaba, clave } });
            else await guardarFoto(clave, await achicarFoto(archivo, M().graficasRecortadas), { ...resto, nombre: f.nombre });
        } catch {
            nuevos.push(archivo);
        }
    }
    if (nuevos.length) await subirFotos(nuevos, { pintar: false });
    else await cargarFotos();
    ponerAvisoTaller(`Llegaron ${archivos.length === 1 ? 'una gráfica' : `${archivos.length} gráficas`} del taller de gráficas.`);
}

// Lo que este archivo exportaba y ahora vive en sus partes: se sigue pidiendo acá.
export { lindo, nombreDeGrafica } from './categorias-base.js';
export { aspectoDeCategorias, achicarGrafica } from './categorias-fotos.js';
export { ESTILOS_GRILLA } from './categorias-elegido.js';

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./categorias-base.js).
Object.assign(pantalla, { salirDeCategorias });
