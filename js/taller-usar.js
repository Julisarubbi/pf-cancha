// El taller de gráficas: guardar los PNG de una tanda, usar los jugadores en un juego, y compartir y recibir la biblioteca.
// Es una parte de js/taller.js (partido el 25/12/2026). Importa de la base (js/taller-base.js) y de las partes de más abajo; lo que necesita
// de más arriba lo pide por `pantalla`, el registro de la base.

import { BANDERAS } from './banderas.js';
import { fotoComoImagen, fotoComoTexto, guardarFoto } from './rondas.js';
import { notaEn, tamano, entregar, preguntar } from './compartir.js';
import { abrirHoja, cerrarHoja, opcion } from './ajustes.js';
import { recibirDelTaller } from './categorias.js';
import { edicionesDeDuelos, llevarADuelos } from './duelos.js';
import { edicionesDeCalificar, llevarACalificar } from './calificar.js';
import { edicionesDeCuenta, llevarACuenta } from './cuenta.js';
import { puedeCompartir, bajarArchivo } from './sonidos.js';
import { luzLimpia } from './luz.js';
import { aroLimpio } from './dibujos-aro.js';
import { flecha, app, htmlMinis, ponerActual, armados, ponerArmados, esc, FORMATO, VERSION, MAX_RECIBIR, sinTildes, pantalla } from './taller-base.js';
import { armarPNG, nombrePNG, leerJugadores, claveFoto, esMatriz, guardarJugadores, nuevoId, vistas } from './taller-imagenes.js';
import { tandaActual } from './taller-ajustar.js';
import { aroDeTodos } from './taller-editar.js';
import { pantallaBiblioteca } from './taller-biblioteca.js';
import { cartelPregunta } from './cartel.js';

// ---------- La tanda y guardar los PNG ----------
export function pantallaTanda() {
    const tanda = tandaActual();
    if (!tanda.length) return (location.hash = '#/taller');
    const listos = tanda.filter((j) => j.hecha).length;
    if (armados && armados.ids.join() !== tanda.map((j) => j.id).join()) ponerArmados(null);
    app.innerHTML = `
<section class="pagina taller taller-pagina-tanda">
  <div class="arriba"><a class="volver" href="#/taller/ajustar">${flecha} Ajustar</a><p class="marca">PF CANCHA</p></div>
  <h1 class="titulo">La tanda</h1>
  <p class="bajada">${listos} de ${tanda.length} ${tanda.length === 1 ? 'listo' : 'listos'}. Así se ven juntos: tocá uno para volver a ajustarlo.</p>
  <div class="taller-grilla" id="taller-tanda">${htmlMinis(tanda, { hechas: true })}</div>
  <div class="taller-guardar">
  <section class="taller-caja">
    <div class="taller-caja-cabeza"><div><h2>El aro</h2><p>${tanda.some((j) => j.aro) ? `${tanda.filter((j) => j.aro).length} de ${tanda.length} con los colores del equipo` : 'Cada uno con la bandera de su país'}</p></div><button type="button" class="taller-caja-boton" id="taller-aro-todos">Cambiar el de todos</button></div>
  </section>
  <section class="taller-caja">
    <div class="taller-caja-cabeza"><div><h2>Usar en un juego</h2><p>Directo al paso 1, sin guardar ni subir nada</p></div><button type="button" class="taller-caja-boton" id="taller-usar">Elegir el juego</button></div>
  </section>
  <section class="taller-caja">
    <div class="taller-caja-cabeza"><div><h2>Guardar los PNG</h2><p>Fondo transparente y el nombre de cada jugador. En el iPhone, «Guardar en Archivos».</p></div></div>
    <div class="taller-botones taller-lado" role="group" aria-label="Tamaño">
      <button type="button" data-lado="3375" class="${(armados?.lado ?? ladoElegido) === 3375 ? 'activo' : ''}">3375 · como Canva</button>
      <button type="button" data-lado="1200" class="${(armados?.lado ?? ladoElegido) === 1200 ? 'activo' : ''}">1200 · liviana</button>
    </div>
    <button type="button" class="boton taller-guardar-png" id="taller-png">${armados ? `Guardar ${armados.archivos.length === 1 ? 'el PNG' : `los ${armados.archivos.length}`} (${tamano(armados.archivos.reduce((t, f) => t + f.size, 0))})` : `Armar ${tanda.length === 1 ? 'el PNG' : `los ${tanda.length} PNG`}`}</button>
    <p class="nota" id="taller-nota" hidden></p>
  </section>
  <a class="taller-volver" href="#/taller">${flecha} Volver a la biblioteca</a>
  </div>
</section>`;
    pantalla.pintarMinis(document.getElementById('taller-tanda'), tanda);
    const decir = notaEn('taller-nota');
    app.onclick = async (e) => {
        const b = e.target.closest('[data-jugador]');
        if (b) {
            ponerActual(Math.max(0, tanda.findIndex((x) => x.id === b.dataset.jugador)));
            location.hash = '#/taller/ajustar';
            return;
        }
        const lado = e.target.closest('[data-lado]')?.dataset.lado;
        if (lado) {
            ladoElegido = +lado;
            ponerArmados(null);
            return pantallaTanda();
        }
        if (e.target.closest('#taller-usar')) return elegirJuego(tanda, e.target.closest('#taller-usar'), decir);
        if (e.target.closest('#taller-aro-todos')) return aroDeTodos(tanda, () => pantallaTanda());
        const boton = e.target.closest('#taller-png');
        if (!boton || boton.disabled) return;
        if (armados) return guardarArmados(decir);
        boton.disabled = true;
        const archivos = [];
        try {
            for (let i = 0; i < tanda.length; i++) {
                boton.textContent = `Armando ${i + 1} de ${tanda.length}…`;
                const png = await armarPNG(tanda[i], ladoElegido);
                archivos.push(new File([png], nombrePNG(tanda[i].nombre), { type: 'image/png' }));
            }
        } catch (err) {
            boton.disabled = false;
            boton.textContent = 'Armar los PNG';
            return decir(err?.message || 'No se pudieron armar los PNG.', true);
        }
        ponerArmados({ archivos, lado: ladoElegido, ids: tanda.map((j) => j.id) });
        if (!location.hash.startsWith('#/taller/tanda')) return;
        pantallaTanda();
        decir(`Listos. Tocá «Guardar» para ${matchMedia('(pointer: fine)').matches ? 'bajarlos a Descargas' : 'abrir el menú de compartir'}.`);
    };
}
let ladoElegido = 3375;

// ---------- Usar en un juego ----------
// Los juegos que usan este círculo. Las gráficas entran por el «+ Subir» de su paso 1 (recibirDelTaller, en
// js/categorias.js), con el nombre que espera cada uno: el del jugador, o en «El mejor, por país», el país y «-si»
// (Brasil-si.png; si hay dos del mismo país, Brasil-si2.png, hasta 4). Van en 1400, que es lo que guardan.
// «Mano a mano» y «Calificá del 1 al 10» no pasan por ahí: la tanda se suma, en orden, a una edición nueva o a una que ya
// está (js/duelos.js y js/calificar.js).
const JUEGOS = [
    { id: 'duelos', nombre: 'Mano a mano', detalle: 'Los suma en orden a una edición, con su nombre.', ediciones: edicionesDeDuelos, llevar: llevarADuelos },
    { id: 'calificar', nombre: 'Calificá del 1 al 10', detalle: 'Los suma en orden a una edición, con su nombre.', ediciones: edicionesDeCalificar, llevar: llevarACalificar },
    { id: 'cuenta', nombre: '5, 4, 3, 2, 1', detalle: 'Los suma en orden a los círculos libres de una edición, con su nombre.', ediciones: edicionesDeCuenta, llevar: llevarACuenta },
    { id: 'lic', nombre: 'Leyenda, Ídolo, Crack', href: '#/categorias/jugadores', detalle: 'Con el nombre del jugador.' },
    { id: 'pais', nombre: 'Grilla · El mejor, por país', href: '#/grilla/pais', detalle: 'Como el jugador que nombró para su país (Brasil-si).' },
    { id: 'mejor', nombre: 'Mejor o peor', href: '#/escala/mejor', detalle: 'Con el nombre del jugador.' },
    { id: 'piramide', nombre: 'Pirámide', href: '#/piramide', detalle: 'Con el nombre del jugador.' }
];
export function nombresParaJuego(id, tanda) {
    if (id !== 'pais') return { van: tanda.map((j) => ({ j, nombre: j.nombre })), quedan: [] };
    const van = [];
    const quedan = [];
    const cuantos = {};
    for (const j of tanda) {
        if (!j.pais) {
            quedan.push(`${j.nombre} (sin país)`);
            continue;
        }
        const n = (cuantos[j.pais] = (cuantos[j.pais] ?? 0) + 1);
        if (n > 4) quedan.push(`${j.nombre} (ya hay 4 de ${j.pais})`);
        else van.push({ j, nombre: `${j.pais}-si${n > 1 ? n : ''}` });
    }
    return { van, quedan };
}
function elegirJuego(tanda, boton, decir) {
    abrirHoja(app, {
        armar: () => ({ titulo: 'Usar en un juego', cuerpo: JUEGOS.map((x) => opcion(`data-juego="${x.id}"`, x.nombre, x.detalle, false)).join('') }),
        tocar: (e) => {
            const id = e.target.closest('[data-juego]')?.dataset.juego;
            if (!id) return;
            cerrarHoja();
            const juego = JUEGOS.find((x) => x.id === id);
            if (juego.llevar) return elegirEdicionDe(juego, tanda, boton, decir);
            mandarAlJuego(juego, tanda, boton, decir);
        }
    });
}
// Con alguna edición armada, primero se elige a cuál; si no, van derecho a una nueva.
function elegirEdicionDe(juego, tanda, boton, decir) {
    const lista = juego.ediciones();
    if (!lista.length) return mandarAEdicion(juego, null, tanda, boton, decir);
    abrirHoja(app, {
        armar: () => ({ titulo: `¿A qué ${juego.nombre}?`, cuerpo: opcion('data-edicion=""', 'Una edición nueva', `Con ${tanda.length === 1 ? 'este jugador' : `estos ${tanda.length}`}.`, false) + lista.map((ed) => opcion(`data-edicion="${esc(ed.id)}"`, ed.nombre, ed.jugadores ? `Tiene ${ed.jugadores}: se suman al final los que no están.` : 'Todavía sin jugadores.', false)).join('') }),
        tocar: (e) => {
            const b = e.target.closest('[data-edicion]');
            if (!b) return;
            cerrarHoja();
            mandarAEdicion(juego, b.dataset.edicion || null, tanda, boton, decir);
        }
    });
}
async function mandarAEdicion(juego, edId, tanda, boton, decir) {
    boton.disabled = true;
    try {
        const ir = await juego.llevar(edId, tanda, (i, n) => (boton.textContent = `Armando ${i} de ${n}…`));
        if (ir) return (location.hash = ir);
    } catch (err) {
        decir(err?.message || 'No se pudieron armar las gráficas.', true);
    }
    boton.disabled = false;
    boton.textContent = 'Elegir el juego';
}
async function mandarAlJuego(juego, tanda, boton, decir) {
    const { van, quedan } = nombresParaJuego(juego.id, tanda);
    if (!van.length) return decir(`Ninguno tiene país: en «El mejor, por país» van con el nombre del país. Elegilo en Ajustar › «Cambiar nombre o país».`, true);
    if (quedan.length && !(await cartelPregunta(`¿Sigo con los otros ${van.length}? No van: ${quedan.join(', ')}.`, { si: 'Seguir' }))) return;
    boton.disabled = true;
    const archivos = [];
    try {
        for (let i = 0; i < van.length; i++) {
            boton.textContent = `Armando ${i + 1} de ${van.length}…`;
            archivos.push(new File([await armarPNG(van[i].j, 1400)], `${van[i].nombre}.png`, { type: 'image/png' }));
        }
    } catch (err) {
        boton.disabled = false;
        boton.textContent = 'Elegir el juego';
        return decir(err?.message || 'No se pudieron armar las gráficas.', true);
    }
    recibirDelTaller(archivos);
    location.hash = juego.href;
}
// En el celular, el menú de compartir con todos juntos (el iPhone pide que sea enseguida de un toque: por eso primero se
// arman y después se toca «Guardar»); en la compu, a Descargas, uno atrás de otro.
function guardarArmados(decir) {
    const { archivos } = armados;
    const enCompu = matchMedia('(pointer: fine)').matches;
    const peso = tamano(archivos.reduce((t, f) => t + f.size, 0));
    if (!enCompu && puedeCompartirVarios(archivos)) {
        navigator.share({ files: archivos }).then(
            () => decir(`Listo: ${archivos.length === 1 ? 'el PNG' : `los ${archivos.length} PNG`} (${peso}).`),
            (e) => {
                if (e?.name === 'AbortError') return;
                bajarTodos(archivos);
                decir(`Quedaron en Archivos › Descargas (${peso}).`);
            }
        );
        return;
    }
    bajarTodos(archivos);
    decir(`Listo: ${archivos.length === 1 ? 'quedó' : `quedaron los ${archivos.length}`} en Descargas (${peso}).${enCompu && archivos.length > 1 ? ' Si el navegador pregunta si dejás bajar varios archivos, decile que sí.' : ''}`);
}
function puedeCompartirVarios(archivos) {
    try {
        return !!navigator.canShare?.({ files: archivos });
    } catch {
        return archivos.length === 1 && puedeCompartir(archivos[0]);
    }
}
function bajarTodos(archivos) {
    archivos.forEach((f, i) => setTimeout(() => bajarArchivo(f), i * 400));
}

// ---------- Compartir y recibir la biblioteca ----------
// Un archivo .json con todos los jugadores: { formato, version, fecha, jugadores: [{ nombre, pais, w, h, A, A0, hecha, foto }] },
// con la foto original como data:image/…. Recibir suma: no borra ninguno, y si llega uno que ya está (el mismo nombre),
// pregunta una vez «Reemplazar» o «Dejar las mías».
let preparada = null; // el archivo armado, esperando el toque (el iPhone solo deja compartir enseguida de un toque)
async function compartirBiblioteca(boton, decir) {
    if (preparada) {
        const archivo = preparada;
        preparada = null;
        boton.textContent = 'Compartir biblioteca';
        return entregar(archivo, decir, { que: 'la biblioteca', donde: 'Taller de gráficas › «Recibir biblioteca»' });
    }
    const todos = leerJugadores();
    boton.disabled = true;
    try {
        const jugadores = [];
        for (let i = 0; i < todos.length; i++) {
            boton.textContent = `Preparando ${i + 1} de ${todos.length}…`;
            const blob = await fotoComoImagen(claveFoto(todos[i].id));
            if (!blob) continue;
            const { nombre, pais, w, h, A, A0, hecha, auto, aro, luz } = todos[i];
            jugadores.push({ nombre, pais, w, h, A, A0, hecha: !!hecha, auto: !!auto, ...(aro ? { aro } : {}), ...(luz ? { luz } : {}), foto: await fotoComoTexto(blob) });
        }
        const dia = new Date().toISOString().slice(0, 10);
        preparada = new File([JSON.stringify({ formato: FORMATO, version: VERSION, fecha: Date.now(), jugadores })], `Taller de graficas ${dia} - PF Cancha.json`, { type: 'application/json' });
        boton.textContent = `Enviar la biblioteca (${tamano(preparada.size)})`;
        decir(`Lista: ${jugadores.length} ${jugadores.length === 1 ? 'jugador' : 'jugadores'}. Tocá «Enviar la biblioteca».`);
    } catch {
        boton.textContent = 'Compartir biblioteca';
        decir('No se pudo armar el archivo. Probá de nuevo.', true);
    } finally {
        boton.disabled = false;
    }
}
const IMAGEN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
// Lo que llega lo pudo armar cualquiera: se revisa campo por campo y se deja solo lo que tiene la forma de un jugador.
export function leerBiblioteca(texto) {
    let datos;
    try {
        datos = JSON.parse(texto);
    } catch {
        throw new Error('Este archivo no es una biblioteca del taller de gráficas.');
    }
    if (datos?.formato !== FORMATO || !Array.isArray(datos.jugadores)) throw new Error('Este archivo no es una biblioteca del taller de gráficas.');
    if (!(datos.version <= VERSION)) throw new Error('Este archivo es de una versión más nueva de PF Cancha: abrí PF Cancha con señal para que se actualice y probá de nuevo.');
    const jugadores = [];
    for (const j of datos.jugadores.slice(0, MAX_RECIBIR)) {
        const nombre = typeof j?.nombre === 'string' ? j.nombre.trim().slice(0, 60) : '';
        const w = Math.round(Number(j?.w));
        const h = Math.round(Number(j?.h));
        if (!nombre || !(w > 0 && w <= 20000 && h > 0 && h <= 20000) || !esMatriz(j.A) || !esMatriz(j.A0) || typeof j.foto !== 'string' || !IMAGEN.test(j.foto)) continue;
        jugadores.push({ nombre, pais: BANDERAS.includes(j.pais) ? j.pais : '', w, h, A: j.A.map(Number), A0: j.A0.map(Number), hecha: j.hecha === true, auto: j.auto === true, aro: aroLimpio(j.aro), luz: luzLimpia(j.luz), foto: j.foto });
    }
    if (!jugadores.length) throw new Error('Este archivo no tiene ningún jugador.');
    return jugadores;
}
async function recibirBiblioteca(archivo, decir) {
    let llegan;
    try {
        llegan = leerBiblioteca(await archivo.text());
    } catch (err) {
        return decir(err?.message || 'No se pudo leer el archivo.', true);
    }
    let lista = leerJugadores();
    const repetidos = llegan.filter((n) => lista.some((j) => sinTildes(j.nombre) === sinTildes(n.nombre)));
    let reemplazar = false;
    if (repetidos.length) {
        const que = await preguntar(app, repetidos.length === 1 ? `Ya tenés a «${repetidos[0].nombre}»` : `Ya tenés ${repetidos.length} de estos jugadores`, [
            ['reemplazar', 'Reemplazar', 'Quedan los que llegan, en lugar de los tuyos.'],
            ['dejar', 'Dejar las mías', 'Quedan los tuyos; se suman solo los que no tenías.']
        ]);
        if (que === 'cancelar') return;
        reemplazar = que === 'reemplazar';
    }
    let sumados = 0;
    let cambiados = 0;
    const grupo = `g${Date.now()}`; // los que llegan, juntos en una tanda
    for (const n of llegan) {
        const viejo = lista.find((j) => sinTildes(j.nombre) === sinTildes(n.nombre));
        if (viejo && !reemplazar) continue;
        const id = viejo?.id ?? nuevoId();
        try {
            await guardarFoto(claveFoto(id), n.foto, { nombre: n.nombre, fecha: Date.now() });
        } catch {
            decir('No entró todo: el celular no tiene lugar.', true);
            break;
        }
        const j = { id, nombre: n.nombre, pais: n.pais, w: n.w, h: n.h, A: n.A, A0: n.A0, hecha: n.hecha, auto: n.auto, aro: n.aro, luz: n.luz, fecha: Date.now(), grupo: viejo?.grupo ?? grupo };
        lista = viejo ? lista.map((x) => (x.id === id ? j : x)) : [...lista, j];
        vistas.delete(id);
        if (viejo) cambiados++;
        else sumados++;
    }
    guardarJugadores(lista);
    pantallaBiblioteca();
    notaEn('taller-nota')(
        sumados || cambiados
            ? `Listo: ${sumados ? `${sumados} ${sumados === 1 ? 'jugador nuevo' : 'jugadores nuevos'}` : ''}${sumados && cambiados ? ' y ' : ''}${cambiados ? `${cambiados} ${cambiados === 1 ? 'reemplazado' : 'reemplazados'}` : ''}.`
            : 'No había jugadores nuevos: quedaron los tuyos.'
    );
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./taller-base.js).
Object.assign(pantalla, { compartirBiblioteca, recibirBiblioteca });
