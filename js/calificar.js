// «Calificá del 1 al 10» (PF, 22/12/2026): «calificá a los argentinos que pasaron por Nacional», por ejemplo. Los
// jugadores entran de a uno al centro; el hincha dice la nota, aparece en el medio de la gráfica y el jugador se va a su
// lugar de la grilla. Al final quedan todos ordenados. El dibujo y los tiempos, en js/calificar-video.js. Es un formato
// aparte, con su motor completo, conectado con el taller de gráficas: las gráficas salen de su biblioteca, tal cual (la
// foto con su aro), o se suben.
//
// Direcciones: #/calificar (las ediciones) · #/calificar/<edición> (los jugadores en orden, la consigna, los nombres, la
// presentación y el final, con la vista previa) · #/calificar/<edición>/taller (sumar varios de la biblioteca del
// taller) · #/calificar/<edición>/foto/<jugador> (la gráfica de uno) · #/calificar/<edición>/jugar (el juego, con el
// celular acostado) · #/calificar/<edición>/video (cargar un video ya grabado: js/cargar-video.js).
//
// Se guarda en este celular: las ediciones en localStorage (pfc:calificar:ediciones: [{ id, nombre, consigna (un renglón
// por línea), jugadores: [{ id, nombre, taller? }] en orden, placa: { fondo, letra }, pasan (cuántos en la presentación),
// ordenar, filas (0: automático), fecha }]) y la gráfica de cada jugador (768 px, transparente afuera del aro) en el
// almacén de fotos, con la clave calificar:<edición>:<jugador>. Cada hincha queda como ronda (juego 'calificar'), con los
// jugadores y sus gráficas de ese momento.

import { prepararCalificar, dibujarCalificarCancha, tiempos, conMomentos, finCompleto, listaPresentacion, promedioDe, conComa, resumenDeNotas, colorBoton, conMedio, tieneMedio, textoDeNota, valorDe, grillaDe, NOTAS, SIN_NOTA, PLACA_NORMAL, CRUZA } from './calificar-video.js';
import { jugadoresDelTaller, graficaDelTaller, ajustadosDesdeJuego } from './taller.js';
import { pantallasDeGraficas, arrastrarFilas } from './graficas-edicion.js';
import { placaDeColores } from './duelos-video.js';
import { elegirColoresDe, paletaDe } from './colores-de.js';
import { mostrarMarca } from './marca.js';
import { htmlFichas, fichaSonidos, fichaMicrofono, abrirAjusteComun } from './ajustes.js';
import { sonar, deshacerSonido, empezarPista, anotarResultado, pistaActual, archivoDePista, inicioDePista, puedeCompartir, soloEnviar, compartirArchivo, bajarArchivo } from './sonidos.js';
import { soloSiSeMueve } from './pantalla.js';
import { htmlIndicador, conMicrofono, prenderMicrofono, apagarMicrofono, empezarRondaMicrofono, terminarRondaMicrofono, audioEntre, ADELANTO } from './limpio.js';
import { guardarRonda, conEncuadre, comprimirAudio, nombreNuevo, guardarFoto, borrarFoto, moverFoto, fotosQueEmpiezan } from './rondas.js';
import { registrarEnPapelera, aLaPapelera, avisarBorrado, recuperarItem, DIAS_EN_PAPELERA } from './papelera.js';
import { abrirCargarVideo, salirDeCargarVideo } from './cargar-video.js';
import { htmlSinEdiciones } from './sin-ediciones.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const sinTildes = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const icono = (d, n = 20, g = 2.4) => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const flecha = icono('<path d="M19 12H5M11 6l-6 6 6 6"/>');
const seguir = icono('<path d="M9 6l6 6-6 6"/>');
const iconoVolver = icono('<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/>', 22);
const iconoFin = icono('<path d="M5 4v16M5 4h11l-2 4 2 4H5"/>', 24, 2.6);
const iconoOtro = icono('<path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/>', 24, 2.6);
const iconoBajar = icono('<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>', 24, 2.6);
const iconoCompartir = icono('<path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M5 12v7.5h14V12"/>', 24, 2.6);
const iconoOnda = icono('<path d="M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2"/>', 22);
const iconoArriba = icono('<path d="M12 19V5M6 11l6-6 6 6"/>', 18);
const iconoAbajo = icono('<path d="M12 5v14M6 13l6 6 6-6"/>', 18);
const iconoAjustar = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2v14a2 2 0 002 2h14"/><path d="M18 22V8a2 2 0 00-2-2H2"/></svg>';
const iconoSacar = icono('<path d="M6 6l12 12M18 6L6 18"/>', 18);

const TITULO = 'Calificá del 1 al 10';
const ROTULO = 'CALIFICÁ DEL 1 AL 10';
const BAJADA = '«Calificá a los argentinos que pasaron por Nacional», por ejemplo. Los jugadores entran de a uno, el hincha les pone una nota y se van acomodando en la grilla con su número. Al final quedan ordenados, de mayor a menor.';

// ---------- Lo guardado ----------
const CLAVE = 'pfc:calificar:ediciones';
const HEX = /^#[0-9a-f]{6}$/i;
const PASAN = { min: 0, max: 8, normal: 5 };
const MAX_JUGADORES = 30, MAX_RENGLONES = 6;
const NOMBRE_NUEVA = 'Los que pasaron por el club';
const CONSIGNA_NUEVA = 'CALIFICÁ\nDEL 1 AL 10';
const claveFoto = (ed, j) => `calificar:${ed}:${j}`;
const prefijoFotos = (ed) => `calificar:${ed}:`;
const nuevoId = (letra) => `${letra}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const texto = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const jugadorLimpio = (j) => (j && typeof j.id === 'string' ? { id: j.id.slice(0, 40), nombre: texto(j.nombre, 30), ...(typeof j.taller === 'string' ? { taller: j.taller.slice(0, 40) } : {}) } : null);
const placaLimpia = (p) => Object.fromEntries(Object.entries(PLACA_NORMAL).map(([k, v]) => [k, HEX.test(p?.[k] ?? '') ? p[k].toUpperCase() : v]));
export function edicionLimpia(ed) {
    if (!ed || typeof ed.id !== 'string') return null;
    const vistos = new Set();
    const jugadores = (Array.isArray(ed.jugadores) ? ed.jugadores : []).map(jugadorLimpio).filter((j) => j && !vistos.has(j.id) && vistos.add(j.id)).slice(0, MAX_JUGADORES);
    const pasan = Math.round(Number(ed.pasan ?? NaN)), filas = Math.round(Number(ed.filas) || 0);
    return {
        id: ed.id,
        nombre: texto(ed.nombre, 60) || TITULO,
        consigna: typeof ed.consigna === 'string' ? ed.consigna.slice(0, 240) : CONSIGNA_NUEVA,
        jugadores,
        placa: placaLimpia(ed.placa),
        pasan: Number.isFinite(pasan) ? Math.max(PASAN.min, Math.min(PASAN.max, pasan)) : PASAN.normal,
        ordenar: ed.ordenar !== false,
        promedio: ed.promedio === true, // al final, el promedio arriba de la grilla
        filas: Math.max(0, Math.min(6, filas)),
        fecha: Number(ed.fecha) || Date.now()
    };
}
function ediciones() {
    try {
        const v = JSON.parse(localStorage.getItem(CLAVE));
        return Array.isArray(v) ? v.map(edicionLimpia).filter(Boolean) : [];
    } catch {
        return [];
    }
}
function guardarEdiciones(lista) {
    try {
        localStorage.setItem(CLAVE, JSON.stringify(lista));
        return true;
    } catch {
        alert('No se pudo guardar: el celular no tiene lugar. Liberá espacio (por ejemplo, borrando rondas que ya tienen video) y probá de nuevo.');
        return false;
    }
}
const edicionDe = (id) => ediciones().find((e) => e.id === id) ?? null;
function cambiarEdicion(id, cambio) {
    const lista = ediciones();
    const ed = lista.find((e) => e.id === id);
    if (!ed) return null;
    cambio(ed);
    guardarEdiciones(lista.map((e) => (e.id === id ? edicionLimpia(ed) : e)));
    return edicionDe(id);
}
async function fotosDe(id) {
    const lista = await fotosQueEmpiezan(prefijoFotos(id));
    return new Map(lista.map((f) => [f.clave, f.foto]));
}
// Se juega con al menos dos jugadores, todos con nombre.
const listo = (ed) => ed.jugadores.length >= 2 && ed.jugadores.every((j) => j.nombre.trim());
const renglonesDe = (t) => String(t ?? '').split('\n').map((x) => x.trim()).filter(Boolean).slice(0, MAX_RENGLONES);
function rondaDe(ed, fotos) {
    return {
        juego: 'calificar',
        edicion: ed.id,
        nombreEdicion: ed.nombre,
        jugadores: ed.jugadores.map((j) => ({ id: j.id, nombre: j.nombre.trim().toUpperCase(), foto: fotos.get(claveFoto(ed.id, j.id)) ?? null })),
        consigna: renglonesDe(ed.consigna),
        placa: ed.placa,
        pasan: ed.pasan,
        ordenar: ed.ordenar,
        promedio: ed.promedio,
        filas: ed.filas,
        aciertos: [],
        desde: 0,
        fin: Infinity
    };
}
// En Rondas, «Traer lo que cambié en la edición»: lo que se ve (nombres, gráficas, consigna, colores, filas y el final),
// sin tocar las notas ni sus momentos. Los jugadores, por su id. null: esa edición ya no está.
export async function aspectoDeCalificar(r) {
    const ed = edicionDe(r.edicion);
    if (!ed) return null;
    const { jugadores, consigna, placa, ordenar, promedio, filas } = rondaDe(ed, await fotosDe(ed.id));
    return {
        jugadores: (r.jugadores ?? []).map((j) => {
            const n = jugadores.find((x) => x.id === j.id);
            return n ? { ...n, nombre: n.nombre || j.nombre, foto: n.foto ?? j.foto } : j;
        }),
        consigna, placa, ordenar, promedio, filas, tonos: undefined
    };
}

// ---------- La papelera ----------
// Al borrar una edición, sus gráficas quedan en el almacén con la clave «papelera:calificar:…» y la edición va en la
// papelera.
registrarEnPapelera('calificar', {
    rotulo: () => `Edición de ${TITULO}`,
    recuperar: async (it) => {
        const ed = edicionLimpia(it.ed);
        if (!ed) return 'No se pudo recuperar.';
        if (edicionDe(ed.id)) return 'Ya hay una edición con ese nombre.';
        for (const f of await fotosQueEmpiezan(`papelera:${prefijoFotos(ed.id)}`)) await moverFoto(f.clave, f.clave.slice('papelera:'.length));
        return guardarEdiciones([...ediciones(), ed]) ? '' : 'No hay lugar en el celular.';
    },
    borrar: async (it) => {
        for (const f of await fotosQueEmpiezan(`papelera:${prefijoFotos(it.ed?.id ?? '-')}`)) await borrarFoto(f.clave);
    }
});
async function borrarEdicion(ed) {
    for (const f of await fotosQueEmpiezan(prefijoFotos(ed.id))) await moverFoto(f.clave, `papelera:${f.clave}`);
    const item = aLaPapelera({ tipo: 'calificar', nombre: ed.nombre, ed });
    guardarEdiciones(ediciones().filter((e) => e.id !== ed.id));
    return item;
}

// ---------- Las pantallas ----------
const { ajustar, sumar, pantallaSumar, pantallaFoto, cambiarElQueVa } = pantallasDeGraficas({ base: 'calificar', rotulo: ROTULO, maximo: MAX_JUGADORES, edicionDe, cambiarEdicion, claveFoto, fotosDe, nuevoId });
// Desde el taller, «Usar en un juego»: las ediciones que hay, y llevar la tanda a una de ellas (los que no están, sin
// pasarse del máximo) o, sin edición, a una nueva. Devuelve su dirección.
export const edicionesDeCalificar = () => ediciones().sort((a, b) => b.fecha - a.fecha).map((ed) => ({ id: ed.id, nombre: ed.nombre, jugadores: ed.jugadores.length }));
export async function llevarACalificar(edId, jugadores, alAvanzar) {
    let ed = edId ? edicionDe(edId) : null;
    if (!ed) {
        ed = edicionLimpia({ id: nuevoId('c'), nombre: NOMBRE_NUEVA, fecha: Date.now() });
        if (!guardarEdiciones([...ediciones(), ed])) return null;
    }
    const como = (n) => sinTildes(String(n ?? '').slice(0, 30));
    const estan = new Set(ed.jugadores.map((j) => como(j.nombre)));
    await sumar(ed.id, jugadores.filter((j) => !estan.has(como(j.nombre))).slice(0, MAX_JUGADORES - ed.jugadores.length), alAvanzar);
    return `#/calificar/${ed.id}`;
}
export function pantallaCalificar(app, partes) {
    salirDeCalificar();
    const [, id, que, jid] = partes;
    if (!id) return pantallaEdiciones(app);
    const ed = edicionDe(decodeURIComponent(id));
    if (!ed) return (location.hash = '#/calificar');
    if (que === 'jugar') return listo(ed) ? jugar(app, ed) : (location.hash = `#/calificar/${ed.id}`);
    if (que === 'video') return listo(ed) ? cargarVideo(app, ed) : (location.hash = `#/calificar/${ed.id}`);
    if (que === 'taller') return pantallaSumar(app, ed);
    const j = ed.jugadores.find((x) => x.id === decodeURIComponent(jid ?? ''));
    if (que === 'foto' && j) return pantallaFoto(app, ed, j);
    return pantallaEdicion(app, ed);
}

function pantallaEdiciones(app) {
    const lista = ediciones().sort((a, b) => b.fecha - a.fecha);
    const tarjetas = lista.map((ed) => {
        const n = ed.jugadores.length;
        return `<a class="formacion-club pyq-tarjeta" href="#/calificar/${ed.id}">
  <span class="calificar-muestra" style="background:${ed.placa.fondo};color:${ed.placa.letra}">10</span>
  <span><b>${esc(ed.nombre)}</b><small>${n ? `${n} ${n === 1 ? 'jugador' : 'jugadores'}` : 'Sin jugadores'}</small></span>${seguir}
</a>`;
    }).join('');
    app.innerHTML = `
<section class="pagina formacion-pagina lista-ancha">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="paso" style="margin:0">${ROTULO}</p></div>
  <h1 class="titulo">${TITULO}</h1>
  <p class="bajada">${esc(BAJADA)}</p>
  <div class="formacion-lista">${tarjetas || htmlSinEdiciones('calificar')}</div>
  <button class="boton pyq-nueva" data-nueva>+ Nueva edición</button>
</section>`;
    app.onchange = app.oninput = null;
    app.onclick = (e) => {
        if (!e.target.closest('[data-nueva]')) return;
        const ed = edicionLimpia({ id: nuevoId('c'), nombre: NOMBRE_NUEVA, fecha: Date.now() });
        if (guardarEdiciones([...ediciones(), ed])) location.hash = `#/calificar/${ed.id}`;
    };
}

// ---------- Una edición ----------
// La bandera o el escudo de donde se sacaron los colores de los nombres, por edición: { nombre, src, colores }. Es para
// seguir probando: los colores elegidos quedan guardados en la edición.
const referencias = new Map();
let vistaEstado = 'nota'; // la vista previa: 'presentacion', 'nota' o 'final'
// Las notas de muestra de la vista previa.
const MUESTRA = [9, 3, 7.5, 10, 8, 5, 6, 11, 4, 2];
function pantallaEdicion(app, ed0) {
    let fotos = new Map();
    let turno = 0;
    const conMouse = matchMedia('(pointer: fine)').matches; // en la compu, el orden también se cambia arrastrando el número
    let verA = ''; // el jugador que se está cambiando: la vista previa lo muestra
    const pintar = () => {
        const ed = edicionDe(ed0.id);
        if (!ed) return (location.hash = '#/calificar');
        const n = ed.jugadores.length, ref = referencias.get(ed.id), p = ed.placa;
        const fila = (j, i) => {
            const foto = fotos.get(claveFoto(ed.id, j.id));
            return `<div class="duelos-fila" data-fila="${esc(j.id)}">
  <span class="duelos-num" data-agarrar="${i}" draggable="${conMouse}"${conMouse ? ' title="Arrastralo para cambiar el orden"' : ''}>${i + 1}</span>
  <a class="duelos-foto" href="#/calificar/${ed.id}/foto/${encodeURIComponent(j.id)}" aria-label="La gráfica de ${esc(j.nombre || 'este jugador')}">${foto ? `<img src="${foto}" alt="">` : '<span>+ Gráfica</span>'}</a>
  <span class="duelos-datos"><input type="text" data-nombre="${esc(j.id)}" value="${esc(j.nombre)}" placeholder="NOMBRE" maxlength="30" aria-label="Nombre ${i + 1}"></span>
  ${foto ? `<button type="button" class="chip duelos-ajustar duelos-solo-compu" data-ajustar="${esc(j.id)}" title="Ajustar su foto: moverla, agrandarla o cambiarle la luz" aria-label="Ajustar la foto de ${esc(j.nombre || 'este jugador')}">${iconoAjustar}</button>` : ''}
  <span class="duelos-mover"><button class="chip" data-subir="${i}" aria-label="Más arriba"${i ? '' : ' disabled'}>${iconoArriba}</button><button class="chip" data-bajar="${i}" aria-label="Más abajo"${i < n - 1 ? '' : ' disabled'}>${iconoAbajo}</button><button class="chip" data-quitar="${esc(j.id)}" aria-label="Sacar a ${esc(j.nombre || 'este jugador')}">${iconoSacar}</button></span>
</div>`;
        };
        const paleta = (k) => (ref ? `<span class="colores-paleta">${paletaDe(ref.colores).map((h) => `<button type="button" class="${h === p[k].toUpperCase() ? 'activo' : ''}" style="background:${h}" data-pintar="${k}" data-color="${h}" aria-label="${h}"></button>`).join('')}</span>` : '');
        const pasan = Math.min(ed.pasan, Math.max(0, n - 1));
        const reparto = grillaDe(Math.max(1, n), ed.filas).fila;
        app.innerHTML = `
<section class="pagina formacion-pagina pyq-pagina duelos-pagina edicion-ancha">
  <div class="arriba"><a class="volver" href="#/calificar">${flecha} ${TITULO}</a><p class="paso" style="margin:0">${ROTULO}</p></div>
  <div class="duelos-cuerpo">
  <label class="cat-campo pyq-nombre duelos-nom"><span>Nombre de la edición</span><input type="text" id="calificar-nombre" value="${esc(ed.nombre)}" maxlength="60"></label>
  <div class="duelos-ve">
  <div class="filtros formacion-vista-modo"><span>Así se ve</span>${[['presentacion', 'Al empezar'], ['nota', 'Al calificar'], ['final', 'Al terminar']].map(([v, t]) => `<button class="chip${vistaEstado === v ? ' activo' : ''}" data-vista="${v}">${t}</button>`).join('')}</div>
  <canvas class="formacion-vista pyq-vista" id="calificar-vista" width="1920" height="1080" aria-label="Vista previa"></canvas>
  <p class="cat-bloque-nota" id="calificar-estado" hidden></p>
  </div>
  <div class="cat-bloques duelos-uno">
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>1</span>Los jugadores</h2></div>
      <p class="cat-bloque-nota">En el orden en que los preguntás. Tocá el círculo para elegir su gráfica de la biblioteca del taller (o subirla). El nombre, como querés que se lea en la placa.<span class="duelos-solo-compu"> Para cambiar el orden, agarrá el número y arrastralo.</span></p>
      <div class="duelos-lista">${ed.jugadores.map(fila).join('') || '<p class="cat-bloque-nota">Todavía no hay jugadores.</p>'}</div>
      <div class="duelos-sumar"><a class="boton gris" href="#/calificar/${ed.id}/taller">+ De la biblioteca del taller</a><button class="boton gris" data-sumar${n >= MAX_JUGADORES ? ' disabled' : ''}>+ Uno vacío</button></div>
    </section>
  </div>
  <div class="cat-bloques duelos-otros">
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>2</span>La consigna</h2></div>
      <p class="cat-bloque-nota">Sale arriba de las caras en la presentación, un renglón después del otro. Vacía, no sale nada.</p>
      <textarea class="calificar-consigna" id="calificar-consigna" rows="4" maxlength="240" placeholder="CALIFICÁ DEL 1 AL 10&#10;A LOS ARGENTINOS&#10;QUE PASARON&#10;POR NACIONAL" aria-label="La consigna, un renglón por línea">${esc(ed.consigna)}</textarea>
    </section>
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>3</span>La presentación</h2></div>
      <div class="pyq-pares"><span>Pasan</span><button class="chip" data-pasan="-1" aria-label="Uno menos"${pasan <= PASAN.min ? ' disabled' : ''}>−</button><b>${pasan}</b><button class="chip" data-pasan="1" aria-label="Uno más"${pasan >= Math.min(PASAN.max, Math.max(0, n - 1)) ? ' disabled' : ''}>+</button></div>
      <p class="cat-bloque-nota">${pasan ? `Al empezar pasan rápido, sin nombre, ${pasan === 1 ? 'el que sigue' : `los ${pasan} que siguen`} en la lista, y al final entra el primero y se queda.` : 'Sin presentación: el primero entra solo.'} En cada ronda, en Rondas, elegís quiénes pasan y en qué orden.</p>
    </section>
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>4</span>La grilla</h2></div>
      <div class="filtros"><button type="button" class="chip${ed.ordenar ? ' activo' : ''}" data-ordenar="1">Al final, de mayor a menor</button><button type="button" class="chip${ed.ordenar ? '' : ' activo'}" data-ordenar="0">Como salieron</button></div>
      <div class="filtros"><button type="button" class="chip${ed.promedio ? ' activo' : ''}" data-promedio aria-pressed="${ed.promedio}">Al final, el promedio arriba</button></div>
      <div class="pyq-pares"><span>Filas</span><button class="chip" data-filas="-1" aria-label="Una menos"${ed.filas ? '' : ' disabled'}>−</button><b class="calificar-filas">${ed.filas || 'Auto'}</b><button class="chip" data-filas="1" aria-label="Una más"${ed.filas >= Math.min(6, Math.max(1, n)) ? ' disabled' : ''}>+</button></div>
      <p class="cat-bloque-nota">${n > 1 ? `Los ${n} van ${reparto.length > 1 ? `en ${reparto.length} filas: ${reparto.join(' + ')}` : 'en una fila'}. ` : ''}En automático se reparten parejo, lo más grande que entren.</p>
    </section>
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>5</span>Los nombres</h2></div>
      ${ref
        ? `<div class="colores-ref"><img src="${esc(ref.src)}" alt=""><span>Colores de <b>${esc(ref.nombre)}</b></span><button type="button" class="chip" data-colores-de>Cambiar</button><button type="button" class="chip" data-sin-ref aria-label="Sacar la referencia">×</button></div>`
        : '<button type="button" class="chip colores-elegir" data-colores-de>Usar los colores de una bandera o un equipo</button>'}
      <div class="duelos-placa${ref ? ' con-ref' : ''}">${[['fondo', 'Fondo'], ['letra', 'Letra']].map(([k, t]) => `<div class="duelos-campo"><label class="pyq-color"><input type="color" data-placa="${k}" value="${p[k].toLowerCase()}"> ${t}</label>${paleta(k)}</div>`).join('')}${p.fondo !== PLACA_NORMAL.fondo || p.letra !== PLACA_NORMAL.letra ? '<button type="button" class="chip" data-placa-normal>Volver al azul</button>' : ''}</div>
    </section>
    <section class="cat-bloque"><button class="ronda-texto" data-borrar>Borrar esta edición</button></section>
  </div>
  </div>
</section>
<div class="barra-abajo"><div class="barra-tanda">
  ${htmlFichas([fichaSonidos(), fichaMicrofono()])}
  <div class="barra-fila">
    <p class="contador"><b>${n}</b><br>${n === 1 ? 'jugador' : 'jugadores'}</p>
    <a class="boton gris${listo(ed) ? '' : ' apagado'}" href="#/calificar/${ed.id}/video">Cargar video</a>
    <a class="boton${listo(ed) ? '' : ' apagado'}" href="#/calificar/${ed.id}/jugar" data-jugar>A jugar</a>
  </div>
</div></div>`;
        pintarVista();
    };
    const rondaVista = () => {
        const r = { ...rondaDe(edicionDe(ed0.id), fotos), vivo: true };
        for (let i = r.jugadores.length; i < 2; i++) r.jugadores.push({ id: `_${i}`, nombre: `JUGADOR ${i + 1}` });
        const n = r.jugadores.length, X0 = tiempos(r);
        if (vistaEstado === 'presentacion') return { r, t: X0.pasan ? X0.desde + 0.02 : X0.J[0].llega + 0.2 };
        // Al calificar: el que se está cambiando (si no, el del medio de la lista), con su nota recién puesta.
        const hasta = vistaEstado === 'final' ? n : Math.max(1, (r.jugadores.findIndex((j) => j.id === verA) + 1) || Math.ceil(n * 0.7));
        r.aciertos = conMomentos(r, r.jugadores.slice(0, hasta).map((_, k) => ({ k, cat: MUESTRA[k % MUESTRA.length] - 1, momento: 0 })), true);
        return { r, t: vistaEstado === 'final' ? finCompleto(r) + 1 : r.aciertos.at(-1).momento + 0.4 };
    };
    const decir = (t, mal = false) => {
        const p = document.getElementById('calificar-estado');
        if (!p) return;
        p.hidden = !t;
        p.textContent = t;
        p.classList.toggle('error', mal);
    };
    const pintarVista = async () => {
        const yo = ++turno;
        const lienzo = document.getElementById('calificar-vista');
        if (!lienzo) return;
        const { r, t } = rondaVista();
        await prepararCalificar(r);
        if (yo !== turno || !lienzo.isConnected) return;
        dibujarCalificarCancha(lienzo.getContext('2d'), t, r, r.aciertos);
    };
    let luego = 0;
    const vistaLuego = () => {
        clearTimeout(luego);
        luego = setTimeout(pintarVista, 200);
    };
    const mostrar = (estado) => {
        vistaEstado = estado;
        for (const x of document.querySelectorAll('[data-vista]')) x.classList.toggle('activo', x.dataset.vista === estado);
    };
    const cambiar = (cambio, estado = null) => {
        cambiarEdicion(ed0.id, cambio);
        if (estado) vistaEstado = estado;
        pintar();
    };
    const ajustados = ajustadosDesdeJuego(); // si se vuelve de ajustar una foto en el taller
    pintar();
    (async () => {
        // Las que cambiaron se arman de nuevo, con su encuadre, su luz y su aro de ahora.
        const van = (edicionDe(ed0.id)?.jugadores ?? []).filter((j) => ajustados.includes(j.taller));
        for (const j of van) {
            const foto = await graficaDelTaller(j.taller).catch(() => null);
            if (foto) await guardarFoto(claveFoto(ed0.id, j.id), foto, { fecha: Date.now() });
        }
        if (van.length) {
            verA = van[0].id;
            vistaEstado = 'nota';
        }
        return fotosDe(ed0.id);
    })().then((f) => {
        fotos = f;
        if (document.getElementById('calificar-vista')) pintar();
    });
    arrastrarFilas(app, (de, a) => cambiar((ed) => ed.jugadores.splice(a, 0, ...ed.jugadores.splice(de, 1))));
    app.onclick = async (e) => {
        if (e.target.closest('[data-jugar]')) {
            if (conMicrofono()) prenderMicrofono();
            return;
        }
        const ajuste = e.target.closest('[data-ajuste]')?.dataset.ajuste;
        if (ajuste) return abrirAjusteComun(app, ajuste, pintar);
        const b = e.target.closest('button');
        if (!b || b.disabled) return;
        const d = b.dataset;
        if (d.vista) {
            verA = '';
            mostrar(d.vista);
            return pintarVista();
        }
        if (d.sumar !== undefined) {
            cambiar((ed) => ed.jugadores.push({ id: nuevoId('j'), nombre: '' }));
            return app.querySelector('.duelos-fila:last-child input')?.focus();
        }
        if (d.subir !== undefined || d.bajar !== undefined) {
            const i = Number(d.subir ?? d.bajar);
            const a = d.subir !== undefined ? i - 1 : i + 1;
            return cambiar((ed) => {
                if (a < 0 || a >= ed.jugadores.length) return;
                [ed.jugadores[i], ed.jugadores[a]] = [ed.jugadores[a], ed.jugadores[i]];
            });
        }
        if (d.quitar) {
            const ed = edicionDe(ed0.id);
            const j = ed.jugadores.find((x) => x.id === d.quitar);
            if (!j) return;
            if (fotos.get(claveFoto(ed.id, j.id)) && !confirm(`¿Sacar a ${j.nombre || 'este jugador'} de la edición? Su gráfica se borra de acá (en el taller queda).`)) return;
            await borrarFoto(claveFoto(ed.id, j.id)).catch(() => {});
            fotos.delete(claveFoto(ed.id, j.id));
            return cambiar((x) => (x.jugadores = x.jugadores.filter((y) => y.id !== j.id)));
        }
        if (d.ajustar) return ajustar(ed0.id, d.ajustar, decir);
        if (d.pasan) return cambiar((ed) => (ed.pasan = Math.max(0, Math.min(PASAN.max, Math.min(ed.pasan, Math.max(0, ed.jugadores.length - 1)) + Number(d.pasan)))), 'presentacion');
        if (d.ordenar) return cambiar((ed) => (ed.ordenar = d.ordenar === '1'), 'final');
        if (d.promedio !== undefined) return cambiar((ed) => (ed.promedio = !ed.promedio), 'final');
        if (d.filas) {
            // De «Auto», más filas arranca en una más que las que van ahora; una menos que 1 vuelve a «Auto».
            return cambiar((ed) => {
                const n = Math.max(1, ed.jugadores.length), hay = ed.filas || grillaDe(n).fila.length;
                ed.filas = !ed.filas ? Math.min(6, n, hay + 1) : Math.max(0, Math.min(6, n, ed.filas + Number(d.filas)));
            }, 'final');
        }
        if (d.placaNormal !== undefined) {
            referencias.delete(ed0.id);
            return cambiar((ed) => (ed.placa = { ...PLACA_NORMAL }), 'nota');
        }
        if (d.sinRef !== undefined) {
            referencias.delete(ed0.id);
            return pintar();
        }
        if (d.coloresDe !== undefined) {
            return elegirColoresDe(app, {
                titulo: 'Los colores de los nombres',
                elegir: (ref) => {
                    referencias.set(ed0.id, ref);
                    const van = placaDeColores(ref.colores.map((c) => c.rgb));
                    cambiar((ed) => van && (ed.placa = { fondo: van.fondo, letra: van.letra }), 'nota');
                }
            });
        }
        if (d.pintar) {
            // Si el color que se tocó ya lo usa la otra parte, se cambian entre ellas: el nombre se sigue leyendo.
            const otra = d.pintar === 'fondo' ? 'letra' : 'fondo';
            return cambiar((ed) => {
                if (ed.placa[otra] === d.color.toUpperCase()) ed.placa[otra] = ed.placa[d.pintar];
                ed.placa[d.pintar] = d.color;
            }, 'nota');
        }
        if (d.borrar !== undefined) {
            const ed = edicionDe(ed0.id);
            if (!confirm(`¿Borrar la edición «${ed.nombre}»? Va a la papelera con sus gráficas: la podés recuperar durante ${DIAS_EN_PAPELERA} días. Las rondas que ya jugaste quedan.`)) return;
            const item = await borrarEdicion(ed);
            location.hash = '#/calificar';
            avisarBorrado(`Se borró «${ed.nombre}»`, async () => {
                await recuperarItem(item.id);
                if (location.hash === '#/calificar') pantallaEdiciones(app);
            });
        }
    };
    app.oninput = (e) => {
        const t = e.target;
        if (t.id === 'calificar-nombre') return void cambiarEdicion(ed0.id, (ed) => (ed.nombre = t.value));
        if (t.id === 'calificar-consigna') {
            cambiarEdicion(ed0.id, (ed) => (ed.consigna = t.value));
            mostrar('presentacion');
        } else if (t.dataset.nombre) {
            const ed = cambiarEdicion(ed0.id, (x) => {
                const j = x.jugadores.find((y) => y.id === t.dataset.nombre);
                if (j) j.nombre = t.value;
            });
            verA = t.dataset.nombre;
            mostrar('nota');
            for (const a of app.querySelectorAll('.barra-fila .boton')) a.classList.toggle('apagado', !listo(ed));
        } else if (t.dataset.placa) {
            cambiarEdicion(ed0.id, (ed) => (ed.placa[t.dataset.placa] = t.value));
            mostrar('nota');
        } else return;
        vistaLuego();
    };
    app.onchange = (e) => e.target.dataset.placa && pintar();
}

// ---------- El juego (acostado) ----------
let juego = null;
let guardando = 0;
function apagarSiSeFue() {
    if (!juego && !guardando) apagarMicrofono();
}
export function salirDeCalificar() {
    salirDeCargarVideo();
    if (!juego) return;
    cancelAnimationFrame(juego.cuadro ?? 0);
    removeEventListener('resize', acomodar);
    visualViewport?.removeEventListener('resize', acomodar);
    document.body.style.overflow = '';
    juego = null;
    apagarSiSeFue();
}
const anotacionNueva = () => ({ notas: [], fin: 0, ronda: null });

function jugar(app, ed) {
    const g = { ed, base: rondaDe(ed, new Map()), anota: anotacionNueva(), t0: performance.now(), listo: false, efectos: null };
    juego = g;
    if (conMicrofono()) {
        prenderMicrofono();
        empezarRondaMicrofono();
    }
    document.body.style.overflow = 'hidden';
    app.onchange = app.oninput = null;
    app.innerHTML = `
<div class="escena-h formacion-juego pyq-juego">
  <div class="lienzo-h" id="lienzo-h">
    <div class="placa-video" style="background-color:#070a08">
      <canvas class="tablero-vivo" id="tablero-vivo" width="1920" height="1080" aria-label="Las notas"></canvas>
    </div>
    <div class="costado izq" id="izq"></div>
    <div class="costado der formacion-control pyq-control" id="der"></div>
  </div>
  <div class="girar" id="girar">
    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M3 9a9 9 0 004 9M21 15a9 9 0 00-4-9"/></svg>
    <p>Girá el celular</p>
    <small>Este juego se graba con el celular acostado.</small>
    <a href="#/calificar/${ed.id}">Volver a la edición</a>
  </div>
</div>`;
    app.onclick = tocar;
    addEventListener('resize', acomodar);
    visualViewport?.addEventListener('resize', acomodar);
    acomodar();
    empezarPista('calificar');
    mostrarMarca();
    pintarCostados();
    // Con las gráficas listas arranca la presentación (desde ahí cuentan los tiempos).
    fotosDe(ed.id)
        .catch(() => new Map())
        .then((fotos) => {
            g.base = rondaDe(edicionDe(ed.id) ?? ed, fotos);
            return prepararCalificar(g.base).catch(() => {});
        })
        .then(() => {
            if (juego !== g) return;
            g.listo = true;
            g.t0 = performance.now();
            pintarCostados();
        });
    const mueve = soloSiSeMueve(4 + g.base.jugadores.length / 2); // la batería: quieto, casi no se dibuja
    const cuadro = () => {
        if (juego !== g) return;
        g.cuadro = requestAnimationFrame(cuadro);
        const lienzo = document.getElementById('tablero-vivo');
        if (!g.listo || !lienzo) return;
        const r = rondaViva(g), t = (performance.now() - g.t0) / 1000;
        if (!mueve(t, r)) return;
        dibujarCalificarCancha(lienzo.getContext('2d'), t, r, r.aciertos);
        // Mientras el que sigue no llega, los números se ven apagados.
        document.querySelector('.calificar-notas')?.classList.toggle('espera', !esperaNota(g));
    };
    g.cuadro = requestAnimationFrame(cuadro);
}
function acomodar() {
    const lienzo = document.getElementById('lienzo-h');
    const girar = document.getElementById('girar');
    if (!juego || !lienzo) return;
    const W = visualViewport?.width ?? innerWidth;
    const H = visualViewport?.height ?? innerHeight;
    const parado = H > W;
    girar.hidden = !parado;
    lienzo.style.visibility = parado ? 'hidden' : 'visible';
    const s = Math.min(W / 844, H / 390);
    lienzo.style.transform = `translate(${(W - 844 * s) / 2}px, ${(H - 390 * s) / 2}px) scale(${s})`;
}
// La ronda «en vivo»: las notas hasta ahora, en segundos desde que arrancó la presentación.
function rondaViva(g) {
    const s = (h) => (h - g.t0) / 1000;
    return { ...g.base, vivo: true, aciertos: conMomentos(g.base, g.anota.notas.map((x) => ({ k: x.k, cat: x.cat, momento: s(x.hora) })), true), fin: g.anota.fin ? s(g.anota.fin) : Infinity };
}
// El que está en el centro esperando su nota (desde que ya está llegando), o nada.
function esperaNota(g) {
    const va = g.listo && !g.anota.fin ? tiempos(rondaViva(g)).J.at(-1) : null;
    return va && !Number.isFinite(va.m) && (performance.now() - g.t0) / 1000 >= va.entra + CRUZA * 0.6 ? va : null;
}
function tocar(e) {
    const g = juego;
    if (!g) return;
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    const fin = Boolean(g.anota.fin);
    const n = g.base.jugadores.length;
    if (accion === 'nota' && !fin && g.listo) {
        const va = esperaNota(g);
        if (!va) return;
        g.anota.notas.push({ k: va.k, cat: Number(e.target.closest('[data-cat]').dataset.cat), hora: performance.now() });
        sonar('pop');
        if (g.anota.notas.length === n) terminar(g, true);
        return pintarCostados();
    }
    // «Siete… y medio»: el medio punto va a la última nota, y con otro toque se saca. Al terminar, mientras la ronda no
    // se guardó (el último también puede ser «y medio»).
    const ultima = g.anota.notas.at(-1);
    if (accion === 'medio' && ultima && conMedio(ultima.cat) !== null && !g.anota.ronda?.id) {
        ultima.cat = conMedio(ultima.cat);
        const suya = g.anota.aciertos?.at(-1);
        if (suya) suya.cat = ultima.cat;
        if (fin) anotarResultado(resumenDeNotas(g.anota.notas, n));
        return pintarCostados();
    }
    if (accion === 'volver' && !fin && g.anota.notas.length) {
        g.anota.notas.pop();
        deshacerSonido();
        return pintarCostados();
    }
    if (accion === 'terminar' && !fin && g.listo) {
        terminar(g, false);
        return pintarCostados();
    }
    if (accion === 'otro' && fin) {
        if (conMicrofono()) {
            prenderMicrofono();
            empezarRondaMicrofono();
        }
        empezarPista('calificar');
        mostrarMarca();
        g.anota = anotacionNueva();
        g.t0 = performance.now();
        g.efectos = null;
        return pintarCostados();
    }
    if (accion === 'bajar' || accion === 'compartir') {
        const archivo = g.efectos?.archivo;
        if (archivo) accion === 'bajar' ? bajarArchivo(archivo) : compartirArchivo(archivo);
    }
}
// Terminó: con todos calificados, cuando quedaron ordenados; con TERMINAR, ahí mismo.
function terminar(g, completo) {
    const r = rondaViva(g);
    g.anota.fin = completo ? g.t0 + finCompleto(r) * 1000 : performance.now();
    anotarResultado(resumenDeNotas(g.anota.notas, g.base.jugadores.length));
    guardarLaRonda(g);
    prepararPista(g);
}

// A la izquierda: volver y, al final, MARCAR y la pista de efectos. A la derecha, todo lo que se toca mientras se juega:
// a quién se está calificando, un botón por nota, VOLVER y TERMINAR; al final, OTRO HINCHA.
function pintarCostados() {
    const g = juego;
    if (!g) return;
    const fin = Boolean(g.anota.fin);
    const ef = g.efectos;
    const ronda = g.anota.ronda;
    const n = g.base.jugadores.length;
    const k = g.anota.notas.length;
    const marcar = ronda?.estado === 'guardada' ? `<a class="grande marcar" href="#/rondas/${encodeURIComponent(ronda.id)}">${iconoOnda}MARCAR<small>Y VIDEO</small></a>`
        : ronda?.estado === 'guardando' ? `<button class="grande marcar" disabled>${iconoOnda}<small>GUARDANDO</small></button>` : '';
    const izq = fin
        ? marcar + (ef?.archivo
            ? `<p class="club-corto">EFECTOS</p>${soloEnviar(ef.archivo) ? '' : `<button class="grande efectos" data-accion="bajar">${iconoBajar}BAJAR</button>`}${puedeCompartir(ef.archivo) ? `<button class="grande efectos" data-accion="compartir">${iconoCompartir}ENVIAR</button>` : ''}`
            : '<span class="relleno"></span>')
        : '<span class="relleno"></span>';
    document.getElementById('izq').innerHTML = `
<a class="cuadrado" href="#/calificar/${g.ed.id}" aria-label="Volver a la edición">${flecha}</a>
<p class="tanteo bien">${k}/${n}</p>${conMicrofono() ? htmlIndicador() : ''}${izq}`;
    let der;
    const ultima = g.anota.notas.at(-1), puedeMedio = Boolean(ultima) && conMedio(ultima.cat) !== null;
    const medio = `<button class="calificar-medio${tieneMedio(ultima?.cat) ? ' puesto' : ''}" data-accion="medio"${puedeMedio ? '' : ' disabled'}>${puedeMedio ? `${textoDeNota(Math.floor(ultima.cat))} ` : ''}Y MEDIO</button>`;
    if (fin) {
        const p = promedioDe(g.anota.notas);
        der = `<p class="formacion-cuenta"><b>${p === null ? 'TERMINÓ' : 'PROMEDIO'}</b> <span>${p === null ? '' : conComa(p)}</span></p>${puedeMedio && !ronda?.id ? medio : ''}<span class="relleno"></span><div class="formacion-botones"><button class="grande si" data-accion="otro">${iconoOtro}OTRO HINCHA</button></div>`;
    } else {
        der = `<p class="formacion-cuenta calificar-quien"><b>${esc(g.base.jugadores[k]?.nombre ?? '')}</b> <span>${Math.min(k + 1, n)}/${n}</span></p><div class="calificar-notas espera">${NOTAS.map((t, cat) => `<button data-accion="nota" data-cat="${cat}" style="--club:${colorBoton(cat)}"${g.listo ? '' : ' disabled'}${cat === SIN_NOTA ? ' class="sin"' : ''}>${cat === SIN_NOTA ? 'SIN<br>NOTA' : t}</button>`).join('')}</div>${medio}<div class="formacion-botones pyq-botones"><button class="grande volver" data-accion="volver"${k ? '' : ' disabled'}>${iconoVolver}VOLVER</button><button class="grande sigue" data-accion="terminar"${g.listo ? '' : ' disabled'}>${iconoFin}TERMINAR</button></div>`;
    }
    document.getElementById('der').innerHTML = der;
}

function guardarLaRonda(g) {
    const a = g.anota;
    if (a.ronda) return;
    const inicio = inicioDePista();
    const seg = (h) => Math.round(h - inicio) / 1000;
    const p = pistaActual();
    const fecha = p?.fecha ?? Date.now();
    const base = { ...g.base, desde: Math.max(0, seg(g.t0)) };
    // Cada nota, cuando el hincha la dijo (el toque, menos lo que tarda el dedo), pero nunca antes de que se vea su jugador.
    const aciertos = conMomentos(base, a.notas.map((x) => {
        const toque = seg(x.hora);
        return { k: x.k, cat: x.cat, toque, momento: toque - ADELANTO, movido: false };
    }), true);
    a.aciertos = aciertos;
    const completo = aciertos.length === base.jugadores.length;
    const fin = completo ? Math.round(finCompleto(base, aciertos) * 1000) / 1000 : seg(a.fin);
    const eventos = (p?.eventos ?? []).map((e) => ({ ...e }));
    const esta = { estado: 'guardando' };
    a.ronda = esta;
    guardando += 1;
    const finHora = a.fin;
    setTimeout(async () => {
        const audio = conMicrofono() ? audioEntre(inicio - 4000, finHora + 4500) : null;
        if (!juego || juego.anota === a) terminarRondaMicrofono();
        guardando -= 1;
        apagarSiSeFue();
        const ronda = { ...base, id: `calificar-${fecha}`, fecha, pista: p?.id ?? null, nombre: await nombreNuevo(fecha), aciertos, fin, eventos, video: false };
        try {
            await guardarRonda(conEncuadre(ronda), audio ? comprimirAudio({ ...audio, desde: -4 }) : null);
            Object.assign(esta, { estado: 'guardada', id: ronda.id });
        } catch {
            esta.estado = 'no';
        }
        if (juego === g && g.anota === a) pintarCostados();
    }, Math.max(4600, finHora - performance.now() + 4600));
}
function prepararPista(g) {
    const p = pistaActual();
    if (g.efectos || !p) return;
    g.efectos = { estado: 'armando' };
    archivoDePista(p)
        .catch(() => null)
        .then((archivo) => {
            if (juego !== g || g.efectos?.estado !== 'armando') return;
            g.efectos = archivo ? { estado: 'listo', archivo } : { estado: 'no' };
            pintarCostados();
        });
}

// ---------- Cargar un video ya grabado ----------
// La pantalla de js/cargar-video.js, con los jugadores en orden: en cada uno se toca la nota que dijo el hincha (1 a 9, 0
// para el 10, O para el 11 y S sin nota; la coma le pone el medio punto a la última). Con A se marca cuándo entra (en el primero, cuándo arranca la presentación);
// sin marcarlo, entra solo.
const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'O', 'S'];
async function cargarVideo(app, ed) {
    const hash = location.hash;
    const fotos = await fotosDe(ed.id).catch(() => new Map());
    if (location.hash !== hash) return; // se fue mientras cargaban las gráficas
    const base = rondaDe(edicionDe(ed.id) ?? ed, fotos);
    const n = base.jugadores.length;
    const conPresentacion = listaPresentacion(base).length > 0;
    return abrirCargarVideo(app, {
        juego: 'calificar',
        cuadros: true, // sus tiempos, en cuadros del video (js/cuadros.js)
        rotulo: ROTULO,
        volver: { texto: ed.nombre, hash: `#/calificar/${ed.id}` },
        lista: base.jugadores.map((j) => ({ nombre: j.nombre, foto: j.foto })),
        cara: (j) => j.foto ?? '',
        queAparece: 'el jugador',
        botones: NOTAS.map((t, cat) => ({ cat: String(cat), texto: t, color: colorBoton(cat), letra: '#0A0F0C', tecla: TECLAS[cat] })),
        clase: 'fv-notas',
        // «Y medio»: a la última nota que se marcó.
        medio: { texto: 'Y MEDIO', tecla: ',', de: (tipo) => (conMedio(Number(tipo)) === null ? null : String(conMedio(Number(tipo)))), boton: (tipo) => (valorDe(Number(tipo)) === null ? null : { texto: textoDeNota(Number(tipo)), color: colorBoton(Number(tipo)) }) },
        termina: true,
        tablero: { ancho: 1920, alto: 1080 },
        textos: {
            bajada: 'Para un video que ya grabaste. Lo mirás con los jugadores al lado y, cuando el hincha dice la nota, tocás el número. Después lo ajustás en Rondas y armás el video.',
            nota: 'Son los jugadores en orden: cuando le ponés la nota a uno, entra el que sigue.',
            paso1: 'Cuando el hincha dice la nota, tocá el número',
            sola: (k) => (k === 0 ? `${conPresentacion ? 'La presentación arranca' : 'Entra'} sola, justo antes de la primera nota (A: cuando vos quieras)` : 'Entra solo, después del anterior (A: cuando vos quieras)').replace('Entra sola', 'Entra solo'),
            marcada: (t) => `Entra en ${t}`
        },
        cambiar: (k) => cambiarElQueVa(app, ed.id, k, () => cargarVideo(app, edicionDe(ed.id))),
        preparar: (r) => prepararCalificar(r),
        dibujar: (c, t, r) => dibujarCalificarCancha(c, t, r, r.aciertos),
        // Las notas, como las de la cancha. Mientras falta alguna, el que sigue queda en el centro, esperando la suya.
        ronda: ({ aciertos, final, marcados = {} }) => {
            const entra = (k) => (k > 0 && Number.isFinite(marcados[k]) ? { aparece: marcados[k] } : {});
            const marcas = aciertos.map((a) => ({ k: a.k, cat: Number(a.tipo), toque: a.toque, momento: a.momento, movido: false, ...entra(a.k) }));
            const r = { ...base, desde: Number.isFinite(marcados[0]) ? marcados[0] : null };
            r.aciertos = conMomentos(r, marcas);
            r.fin = marcas.length === n ? Math.max(final, finCompleto(r, r.aciertos)) : final < 1e8 ? final : Infinity;
            // El que sigue, si se marcó cuándo entra.
            if (marcas.length < n && r.fin === Infinity) r.aciertos.push({ k: marcas.length, cat: 0, toque: 1e9, momento: 1e9, movido: false, ...entra(marcas.length) });
            return r;
        }
    });
}
