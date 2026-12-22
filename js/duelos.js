// «Mano a mano» (PF, 21/12/2026): «el mejor defensor que enfrentaste», por ejemplo. Dos gráficas, una a cada lado; el
// hincha dice cuál es mejor, el otro se va y por la derecha entra el siguiente, hasta que queda uno. El dibujo, en
// js/duelos-video.js. Es un formato aparte, con su motor completo (cómo se guarda, cómo se juega, cómo se dibuja y
// cómo quedan los tiempos de sus marcas), conectado con el taller de gráficas: las gráficas salen de su biblioteca, tal
// cual (la foto con su aro), o se suben (el PNG de Canva o del taller).
//
// Direcciones: #/duelos (las ediciones) · #/duelos/<edición> (los jugadores en orden, la flecha, los nombres y la
// presentación, con la vista previa) · #/duelos/<edición>/taller (sumar varios de la biblioteca del taller) ·
// #/duelos/<edición>/foto/<jugador> (la gráfica de uno) · #/duelos/<edición>/jugar (el juego, con el celular acostado) ·
// #/duelos/<edición>/video (cargar un video ya grabado: js/cargar-video.js).
//
// Se guarda en este celular: las ediciones en localStorage (pfc:duelos:ediciones: [{ id, nombre, jugadores: [{ id,
// nombre, placa? }] en orden, flecha: { colores, dibujo, cantidad, sentido, borde }, placa: { fondo, letra, sombra }, placas: 'propias' | 'iguales', tandas,
// fecha }]) y la gráfica de cada jugador (768 px, con su aro y transparente afuera) en el almacén de fotos, con la clave
// duelos:<edición>:<jugador>. Cada hincha queda como ronda (juego 'duelos'), con los jugadores y sus gráficas de ese
// momento.

import { prepararDuelos, dibujarDuelosCancha, tiemposDuelos, alCentroDuelos, presentacionDuelos, listaPresentacionDuelos, limitesPresentacionDuelos, flecha as dibujarFlecha, flechaDe, flechaDeJugador, placaDeJugador, placaDeColores, FLECHA_NORMAL, PLACA_NORMAL, ENTRA, ELIGE_MIN, CENTRO, MUESTRA } from './duelos-video.js';
import { DIBUJOS_ARO, FRANJAS_MAX, franjasDe, aroLimpio, dibujoDeColores } from './dibujos-aro.js';
import { jugadoresDelTaller, pintarMiniDelTaller, graficaDelTaller, ajustarDesdeJuego, ajustadosDesdeJuego, buscarEnTaller } from './taller.js';
import { elegirColoresDe, paletaDe, coloresDeImagen } from './colores-de.js';
import { mostrarMarca } from './marca.js';
import { htmlFichas, fichaSonidos, fichaMicrofono, abrirAjusteComun, abrirHoja, cerrarHoja } from './ajustes.js';
import { sonar, deshacerSonido, empezarPista, anotarResultado, pistaActual, archivoDePista, inicioDePista, puedeCompartir, soloEnviar, compartirArchivo, bajarArchivo } from './sonidos.js';
import { htmlIndicador, conMicrofono, prenderMicrofono, apagarMicrofono, empezarRondaMicrofono, terminarRondaMicrofono, audioEntre, ADELANTO } from './limpio.js';
import { guardarRonda, comprimirAudio, nombreNuevo, guardarFoto, borrarFoto, moverFoto, fotosQueEmpiezan } from './rondas.js';
import { registrarEnPapelera, aLaPapelera, avisarBorrado, recuperarItem, DIAS_EN_PAPELERA } from './papelera.js';
import { abrirCargarVideo, salirDeCargarVideo } from './cargar-video.js';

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

const TITULO = 'Mano a mano';
const ROTULO = 'MANO A MANO';
const BAJADA = '«El mejor defensor que enfrentaste», por ejemplo: dos gráficas, una a cada lado. El hincha dice cuál es mejor, el otro se va y por la derecha entra el siguiente, hasta que queda uno. Armás cada edición con los jugadores en orden, con sus gráficas del taller.';

// ---------- Lo guardado ----------
const CLAVE = 'pfc:duelos:ediciones';
const HEX = /^#[0-9a-f]{6}$/i;
const TANDAS = { min: 0, max: 8, normal: 2 };
const MAX_JUGADORES = 40;
const NOMBRE_NUEVA = 'El mejor que enfrentaste';
const claveFoto = (ed, j) => `duelos:${ed}:${j}`;
const prefijoFotos = (ed) => `duelos:${ed}:`;
const nuevoId = (letra) => `${letra}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const texto = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const jugadorLimpio = (j) => (j && typeof j.id === 'string' ? { id: j.id.slice(0, 40), nombre: texto(j.nombre, 30), ...(typeof j.taller === 'string' ? { taller: j.taller.slice(0, 40) } : {}), ...(j.placa ? { placa: placaLimpia(j.placa) } : {}), ...(j.flecha ? { flecha: flechaLimpia(j.flecha) } : {}) } : null);
function flechaLimpia(f) {
    const a = aroLimpio({ ...FLECHA_NORMAL, ...(f ?? {}) }) ?? aroLimpio(FLECHA_NORMAL);
    return { colores: a.colores, dibujo: a.dibujo, ...(a.franjas ? { franjas: a.franjas } : {}), cantidad: a.cantidad, sentido: a.sentido, borde: HEX.test(f?.borde ?? '') ? f.borde.toUpperCase() : FLECHA_NORMAL.borde };
}
const placaLimpia = (p) => Object.fromEntries(Object.entries(PLACA_NORMAL).map(([k, v]) => [k, HEX.test(p?.[k] ?? '') ? p[k].toUpperCase() : v]));
function edicionLimpia(ed) {
    if (!ed || typeof ed.id !== 'string') return null;
    const vistos = new Set();
    const jugadores = (Array.isArray(ed.jugadores) ? ed.jugadores : []).map(jugadorLimpio).filter((j) => j && !vistos.has(j.id) && vistos.add(j.id)).slice(0, MAX_JUGADORES);
    const tandas = Math.round(Number(ed.tandas));
    return {
        id: ed.id,
        nombre: texto(ed.nombre, 60) || TITULO,
        jugadores,
        flecha: flechaLimpia(ed.flecha),
        flechas: ed.flechas === 'propias' ? 'propias' : 'iguales', // la misma siempre, o la del que gana cada duelo
        placa: placaLimpia(ed.placa),
        placas: ed.placas === 'iguales' ? 'iguales' : 'propias', // de entrada, cada nombre con los colores de su gráfica
        tandas: Number.isFinite(tandas) ? Math.max(TANDAS.min, Math.min(TANDAS.max, tandas)) : TANDAS.normal,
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
const conNombre = (ed) => ed.jugadores.filter((j) => j.nombre.trim()).length;
const listo = (ed) => ed.jugadores.length >= 2 && conNombre(ed) === ed.jugadores.length;
// Con «Según quién gana», los que en el taller van con la bandera de su país llevan los colores de la bandera entera: en
// el aro no se ve el amarillo de Brasil, por ejemplo. Se leen una vez (prepararFlechas) y quedan en la ronda.
const flechasDePais = new Map();
async function prepararFlechas(edId) {
    let ed = edicionDe(edId);
    if (ed?.flechas !== 'propias') return;
    // De quién es cada una, si no se sabe (las que se sumaron antes): por el nombre.
    const sinDueno = ed.jugadores.filter((j) => !j.taller && j.nombre.trim());
    const hallados = new Map(await Promise.all(sinDueno.map(async (j) => [j.id, await buscarEnTaller(j.nombre, null)])));
    if ([...hallados.values()].some(Boolean)) ed = cambiarEdicion(edId, (x) => x.jugadores.forEach((j) => hallados.get(j.id) && (j.taller = hallados.get(j.id))));
    const mios = new Set(ed.jugadores.map((j) => j.taller));
    for (const { pais } of jugadoresDelTaller().filter((x) => mios.has(x.id) && x.pais && !x.aro)) await leerPais(pais);
}
async function leerPais(pais) {
    if (!flechasDePais.has(pais)) flechasDePais.set(pais, dibujoDeColores(await coloresDeImagen(encodeURI(`banderas/${pais}.webp`))));
    return flechasDePais.get(pais);
}
// ---------- Una ronda ya guardada ----------
// En Rondas, las flechas y lo que se cambió en la edición se le ponen a la ronda sin tocar sus marcas (PF, 22/12/2026:
// «la ronda que tengo guardada, no le puedo cargar ahí las flechas»). Las dos devuelven solo lo que cambia.
// Sus jugadores con la bandera de su país en el taller, para «Según quién gana».
export async function banderasParaRonda(r) {
    const ed = edicionDe(r.edicion);
    const taller = new Map(jugadoresDelTaller().map((x) => [x.id, x]));
    return Promise.all((r.jugadores ?? []).map(async (j) => {
        if (j.bandera) return j;
        const suyo = ed?.jugadores.find((x) => x.id === j.id)?.taller;
        const x = taller.get(suyo) ?? taller.get(await buscarEnTaller(j.nombre, null));
        const bandera = x?.pais && !x.aro ? await leerPais(x.pais) : null;
        return bandera ? { ...j, bandera } : j;
    }));
}
// Lo que se ve de la edición: flechas, nombres con sus colores y gráficas. Los jugadores, por su id: si la edición ya no
// tiene a uno, queda como estaba. null: esa edición ya no está.
export async function aspectoDeEdicion(r) {
    if (!edicionDe(r.edicion)) return null;
    await prepararFlechas(r.edicion);
    const { jugadores, flecha, flechas, placa, placas } = rondaDe(edicionDe(r.edicion), await fotosDe(r.edicion));
    return {
        jugadores: (r.jugadores ?? []).map((j) => {
            const n = jugadores.find((x) => x.id === j.id);
            return n ? { ...n, nombre: n.nombre || j.nombre, foto: n.foto ?? j.foto } : j;
        }),
        flecha, flechas, placa, placas
    };
}
export { pintarMuestraFlecha };
function rondaDe(ed, fotos) {
    const delTaller = ed.flechas === 'propias' ? new Map(jugadoresDelTaller().map((x) => [x.id, x])) : new Map();
    const banderaDe = (j) => {
        const x = delTaller.get(j.taller);
        return x && !x.aro ? flechasDePais.get(x.pais) ?? null : null;
    };
    return {
        juego: 'duelos',
        edicion: ed.id,
        nombreEdicion: ed.nombre,
        jugadores: ed.jugadores.map((j) => ({ id: j.id, nombre: j.nombre.trim().toUpperCase(), foto: fotos.get(claveFoto(ed.id, j.id)) ?? null, ...(j.placa ? { placa: j.placa } : {}), ...(j.flecha ? { flecha: j.flecha } : {}), ...(banderaDe(j) ? { bandera: banderaDe(j) } : {}) })),
        flecha: ed.flecha,
        flechas: ed.flechas,
        placa: ed.placa,
        placas: ed.placas,
        tandas: ed.tandas,
        aciertos: [],
        desde: 0,
        fin: Infinity
    };
}
// Las marcas con sus momentos de verdad: cada una, al menos ELIGE_MIN después de que llegó el de la derecha (que entra
// cuando se va el del duelo anterior). Así lo que se guarda es lo que se ve. Las que faltan marcar (1e9) quedan igual.
function conMomentos(r, marcas) {
    const out = [];
    for (const m of [...marcas].sort((x, y) => x.k - y.k)) {
        if (!(m.momento < 1e8)) {
            out.push(m);
            continue;
        }
        const d = tiemposDuelos({ ...r, aciertos: out }, [...out, { ...m, momento: 1e9 }]).find((x) => x.k === m.k);
        const e = d?.e ?? presentacionDuelos(r).e0;
        out.push({ ...m, momento: Math.round(Math.max(m.momento, e + ENTRA + ELIGE_MIN) * 1000) / 1000 });
    }
    return out;
}
// Cuándo termina una ronda con todos elegidos: cuando el último quedó en el centro.
const finCompleto = (r, aciertos) => alCentroDuelos({ ...r, aciertos }, tiemposDuelos(r, aciertos)) + CENTRO;

// ---------- La papelera ----------
// Al borrar una edición, sus gráficas quedan en el almacén con la clave «papelera:duelos:…» y la edición va en la
// papelera.
registrarEnPapelera('duelos', {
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
    const item = aLaPapelera({ tipo: 'duelos', nombre: ed.nombre, ed });
    guardarEdiciones(ediciones().filter((e) => e.id !== ed.id));
    return item;
}

// Una gráfica subida (el PNG de Canva o del taller): entera, centrada en un cuadrado de `lado`, transparente afuera.
export function graficaDeArchivo(archivo, lado = 768) {
    return new Promise((ok, mal) => {
        const url = URL.createObjectURL(archivo);
        const im = new Image();
        im.onload = () => {
            const w = im.naturalWidth, h = im.naturalHeight;
            const cv = document.createElement('canvas');
            cv.width = cv.height = lado;
            const s = lado / Math.max(w, h);
            const ctx = cv.getContext('2d');
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(im, (lado - w * s) / 2, (lado - h * s) / 2, w * s, h * s);
            URL.revokeObjectURL(url);
            const dato = cv.toDataURL('image/webp', 0.92);
            cv.width = cv.height = 1;
            ok(dato);
        };
        im.onerror = () => {
            URL.revokeObjectURL(url);
            mal(new Error('imagen'));
        };
        im.src = url;
    });
}

// ---------- Las pantallas ----------
export function pantallaDuelos(app, partes) {
    salirDeDuelos();
    const [, id, que, jid] = partes;
    if (!id) return pantallaEdiciones(app);
    const ed = edicionDe(decodeURIComponent(id));
    if (!ed) return (location.hash = '#/duelos');
    if (que === 'jugar') return listo(ed) ? jugar(app, ed) : (location.hash = `#/duelos/${ed.id}`);
    if (que === 'video') return listo(ed) ? cargarVideo(app, ed) : (location.hash = `#/duelos/${ed.id}`);
    if (que === 'taller') return pantallaSumarDelTaller(app, ed);
    const j = ed.jugadores.find((x) => x.id === decodeURIComponent(jid ?? ''));
    if (que === 'foto' && j) return pantallaFoto(app, ed, j);
    return pantallaEdicion(app, ed);
}

function pantallaEdiciones(app) {
    const lista = ediciones().sort((a, b) => b.fecha - a.fecha);
    const tarjetas = lista.map((ed) => {
        const n = ed.jugadores.length;
        return `<a class="formacion-club pyq-tarjeta" href="#/duelos/${ed.id}">
  <span class="duelos-tarjeta-flecha"><canvas data-flecha="${esc(ed.id)}" width="96" height="96" aria-hidden="true"></canvas></span>
  <span><b>${esc(ed.nombre)}</b><small>${n ? `${n} ${n === 1 ? 'jugador' : 'jugadores'}` : 'Sin jugadores'}${n >= 2 ? ` · ${n - 1} ${n === 2 ? 'duelo' : 'duelos'}` : ''}</small></span>${seguir}
</a>`;
    }).join('');
    app.innerHTML = `
<section class="pagina formacion-pagina lista-ancha">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="paso" style="margin:0">${ROTULO}</p></div>
  <h1 class="titulo">${TITULO}</h1>
  <p class="bajada">${esc(BAJADA)}</p>
  <div class="formacion-lista">${tarjetas || '<p class="cat-bloque-nota">Todavía no armaste ninguna edición.</p>'}</div>
  <button class="boton pyq-nueva" data-nueva>+ Nueva edición</button>
</section>`;
    for (const cv of app.querySelectorAll('[data-flecha]')) {
        const ed = lista.find((e) => e.id === cv.dataset.flecha);
        if (ed) pintarMuestraFlecha(cv, ed.flecha);
    }
    app.onchange = app.oninput = null;
    app.onclick = (e) => {
        if (!e.target.closest('[data-nueva]')) return;
        const ed = edicionLimpia({ id: nuevoId('d'), nombre: NOMBRE_NUEVA, fecha: Date.now() });
        if (guardarEdiciones([...ediciones(), ed])) location.hash = `#/duelos/${ed.id}`;
    };
}
// La flecha sola, en un lienzo chico (la muestra de la edición y de la lista).
function pintarMuestraFlecha(cv, f) {
    const c = cv.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cv.width, cv.height);
    const s = cv.width / 360;
    c.setTransform(s, 0, 0, s, 0, 0);
    dibujarFlecha(c, flechaDe({ flecha: f }), 'i', 180, 180 * (cv.height / cv.width), { escala: 1 });
}

// Abrir «Ajustar» del taller con la gráfica de un jugador (PF, 21/12/2026): los demás de la edición quedan al lado. Las
// que se sumaron antes de guardar de quién eran se buscan en la biblioteca.
async function ajustarGrafica(edId, jid, decir) {
    decir('Buscando su foto en el taller…');
    const fotos = await fotosDe(edId);
    const esta = new Set(jugadoresDelTaller().map((x) => x.id));
    const hallados = new Map();
    for (const j of edicionDe(edId)?.jugadores ?? []) {
        if (j.taller && esta.has(j.taller)) continue;
        const foto = fotos.get(claveFoto(edId, j.id));
        const id = foto ? await buscarEnTaller(j.nombre, j.id === jid ? foto : null) : null;
        if (id) hallados.set(j.id, id);
    }
    const ed = hallados.size ? cambiarEdicion(edId, (x) => x.jugadores.forEach((j) => hallados.has(j.id) && (j.taller = hallados.get(j.id)))) : edicionDe(edId);
    const cual = ed?.jugadores.find((j) => j.id === jid)?.taller;
    if (!cual || !esta.has(cual)) return decir('Esta gráfica no salió de tu biblioteca del taller (o ya no está ahí), así que no se puede ajustar. Tocá su círculo y elegí otra.', true);
    decir('');
    ajustarDesdeJuego({ ids: [...new Set(ed.jugadores.map((j) => j.taller).filter(Boolean))], cual, titulo: ed.nombre, volver: `#/duelos/${edId}` });
}

// ---------- Una edición ----------
// La bandera o el escudo de donde se sacaron los colores: «<edición>:flecha», «<edición>:<jugador>» o «…:iguales» →
// { nombre, src, colores }. Es para seguir probando: los colores elegidos quedan guardados en la edición.
const referencias = new Map();
let vistaEstado = 'duelo'; // la vista previa: 'presentacion', 'duelo' o 'final'
function pantallaEdicion(app, ed0) {
    let fotos = new Map();
    let turno = 0;
    const conMouse = matchMedia('(pointer: fine)').matches; // en la compu, el orden también se cambia arrastrando el número
    let verA = ''; // el jugador del nombre que se está cambiando: la vista previa lo muestra
    // De quién se están eligiendo los colores del nombre. Se pueden marcar varios (PF, 21/12/2026: «que con Shift o con
    // Command pueda seleccionar varios jugadores y ponerles los mismos colores»): placaElegida es el primero.
    let placaElegida = '';
    let marcados = new Set();
    let flechaComun = false; // con «Según quién gana»: se está cambiando la de la presentación, no la de un jugador
    let deAVarios = false; // en el celular, sin teclado: cada toque suma o saca
    // La flecha que se está cambiando: la de todos (o la de la presentación), o la del jugador elegido.
    const esComun = (ed) => ed.flechas !== 'propias' || flechaComun || !ed.jugadores.length;
    const flechaQueVa = (ed) => {
        if (esComun(ed)) return ed.flecha;
        const r = rondaDe(ed, fotos);
        return flechaLimpia(flechaDeJugador(r, r.jugadores.find((j) => j.id === placaElegida)));
    };
    const claveFlecha = (ed) => `${ed.id}:flecha${esComun(ed) ? '' : `:${placaElegida}`}`;
    const pintar = () => {
        const ed = edicionDe(ed0.id);
        if (!ed) return (location.hash = '#/duelos');
        const n = ed.jugadores.length;
        const fila = (j, i) => {
            const foto = fotos.get(claveFoto(ed.id, j.id));
            const rol = i < 2 ? (i ? 'Primer duelo · derecha' : 'Primer duelo · izquierda') : `Entra ${i - 1}.º`;
            return `<div class="duelos-fila" data-fila="${esc(j.id)}">
  <span class="duelos-num" data-agarrar="${i}" draggable="${conMouse}"${conMouse ? ' title="Arrastralo para cambiar el orden"' : ''}>${i + 1}</span>
  <a class="duelos-foto" href="#/duelos/${ed.id}/foto/${encodeURIComponent(j.id)}" aria-label="La gráfica de ${esc(j.nombre || 'este jugador')}">${foto ? `<img src="${foto}" alt="">` : '<span>+ Gráfica</span>'}</a>
  <span class="duelos-datos"><input type="text" data-nombre="${esc(j.id)}" value="${esc(j.nombre)}" placeholder="NOMBRE" maxlength="30" aria-label="Nombre ${i + 1}"><small>${rol}</small></span>
  ${foto ? `<button type="button" class="chip duelos-ajustar duelos-solo-compu" data-ajustar="${esc(j.id)}" title="Ajustar su foto: moverla, agrandarla o cambiarle la luz" aria-label="Ajustar la foto de ${esc(j.nombre || 'este jugador')}">${iconoAjustar}</button>` : ''}
  <span class="duelos-mover"><button class="chip" data-subir="${i}" aria-label="Más arriba"${i ? '' : ' disabled'}>${iconoArriba}</button><button class="chip" data-bajar="${i}" aria-label="Más abajo"${i < n - 1 ? '' : ' disabled'}>${iconoAbajo}</button><button class="chip" data-quitar="${esc(j.id)}" aria-label="Sacar a ${esc(j.nombre || 'este jugador')}">${iconoSacar}</button></span>
</div>`;
        };
        const iguales = ed.placas === 'iguales', segunGana = ed.flechas === 'propias' && ed.jugadores.length > 0;
        const r = rondaDe(ed, fotos);
        if (!ed.jugadores.some((j) => j.id === placaElegida)) placaElegida = ed.jugadores[0]?.id ?? '';
        marcados = new Set([...marcados].filter((id) => ed.jugadores.some((j) => j.id === id)));
        if (!marcados.has(placaElegida)) marcados = new Set([placaElegida]);
        const varios = !iguales && marcados.size > 1;
        const f = flechaQueVa(ed), deUno = segunGana && !flechaComun, variasF = deUno && marcados.size > 1;
        const elegido = ed.jugadores.find((j) => j.id === placaElegida);
        const p = iguales ? ed.placa : placaDeJugador(r, r.jugadores.find((j) => j.id === placaElegida));
        const refF = referencias.get(claveFlecha(ed)), refP = referencias.get(`${ed.id}:${iguales ? 'iguales' : placaElegida}`);
        // De dónde salen los colores, y los de esa imagen para tocar al lado de cada campo.
        const deDonde = (para, ref) => (ref
            ? `<div class="colores-ref"><img src="${esc(ref.src)}" alt=""><span>Colores de <b>${esc(ref.nombre)}</b></span><button type="button" class="chip" data-colores-de="${para}">Cambiar</button><button type="button" class="chip" data-sin-ref="${para}" aria-label="Sacar la referencia">×</button></div>`
            : `<button type="button" class="chip colores-elegir" data-colores-de="${para}">Usar los colores de una bandera o un equipo</button>`);
        const paleta = (ref, campo, valor) => (ref ? `<span class="colores-paleta">${paletaDe(ref.colores).map((h) => `<button type="button" class="${h === valor.toUpperCase() ? 'activo' : ''}" style="background:${h}" data-pintar="${campo}" data-color="${h}" aria-label="${h}"></button>`).join('')}</span>` : '');
        const colores = `${deDonde('placa', refP)}<div class="duelos-placa${refP ? ' con-ref' : ''}">${[['fondo', 'Fondo'], ['letra', 'Letra'], ['sombra', 'Sombra']].map(([k, t]) => `<div class="duelos-campo"><label class="pyq-color"><input type="color" data-placa="${k}" value="${p[k].toLowerCase()}"> ${t}</label>${paleta(refP, `placa-${k}`, p[k])}</div>`).join('')}${!iguales && ed.jugadores.some((j) => marcados.has(j.id) && j.placa) ? `<button type="button" class="chip" data-placa-auto>Volver a los de su gráfica${varios ? ` (los ${marcados.size})` : ''}</button>` : ''}</div>`;
        const muestras = r.jugadores.map((j, i) => {
            const q = placaDeJugador(r, j);
            return `<button type="button" class="duelos-nombre${marcados.has(j.id) ? ' elegido' : ''}${varios && j.id === placaElegida ? ' primero' : ''}" data-placa-de="${esc(j.id)}" aria-pressed="${marcados.has(j.id)}"><span style="background:${q.fondo};color:${q.letra};box-shadow:3px 3px 0 ${q.sombra}">${esc(j.nombre || `JUGADOR ${i + 1}`)}</span></button>`;
        }).join('');
        app.innerHTML = `
<section class="pagina formacion-pagina pyq-pagina duelos-pagina edicion-ancha">
  <div class="arriba"><a class="volver" href="#/duelos">${flecha} ${TITULO}</a><p class="paso" style="margin:0">${ROTULO}</p></div>
  <div class="duelos-cuerpo">
  <label class="cat-campo pyq-nombre duelos-nom"><span>Nombre de la edición</span><input type="text" id="duelos-nombre" value="${esc(ed.nombre)}" maxlength="60"></label>
  <div class="duelos-ve">
  <div class="filtros formacion-vista-modo"><span>Así se ve</span>${[['presentacion', 'Al empezar'], ['duelo', 'Al elegir'], ['final', 'Al terminar']].map(([v, t]) => `<button class="chip${vistaEstado === v ? ' activo' : ''}" data-vista="${v}">${t}</button>`).join('')}</div>
  <canvas class="formacion-vista pyq-vista" id="duelos-vista" width="1920" height="1080" aria-label="Vista previa"></canvas>
  <div class="duelos-ajustar-vista" id="duelos-ajustar-vista"></div>
  <p class="cat-bloque-nota" id="duelos-estado" hidden></p>
  </div>
  <div class="cat-bloques duelos-uno">
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>1</span>Los jugadores</h2></div>
      <p class="cat-bloque-nota">En el orden en que van: los dos primeros son el primer duelo y después entra cada uno por la derecha. Tocá el círculo para elegir su gráfica de la biblioteca del taller (o subirla). El nombre, como querés que se lea en la placa.<span class="duelos-solo-compu"> Para cambiar el orden, agarrá el número y arrastralo.</span></p>
      <div class="duelos-lista">${ed.jugadores.map(fila).join('') || '<p class="cat-bloque-nota">Todavía no hay jugadores.</p>'}</div>
      <div class="duelos-sumar"><a class="boton gris" href="#/duelos/${ed.id}/taller">+ De la biblioteca del taller</a><button class="boton gris" data-sumar${n >= MAX_JUGADORES ? ' disabled' : ''}>+ Uno vacío</button></div>
    </section>
  </div>
  <div class="cat-bloques duelos-otros">
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>2</span>La flecha</h2></div>
      <div class="filtros"><button type="button" class="chip${segunGana ? '' : ' activo'}" data-flechas="iguales">La misma siempre</button><button type="button" class="chip${segunGana ? ' activo' : ''}" data-flechas="propias"${ed.jugadores.length ? '' : ' disabled'}>Según quién gana</button></div>
      <p class="cat-bloque-nota">${segunGana ? `Cada vez que alguien gana, sale su flecha, con los colores del aro de su gráfica. Si querés cambiar una, tocala${conMouse ? ' (Cmd o Shift + clic, para varias)' : ''}.` : 'Sus colores y cómo se pinta adentro, como el aro de una gráfica del taller, y el color del borde.'}</p>
      ${segunGana ? `<div class="duelos-flechas"><button type="button" class="duelos-una-flecha${flechaComun ? ' elegido' : ''}" data-flecha-comun aria-pressed="${flechaComun}"><canvas width="96" height="96" aria-hidden="true"></canvas><span>Presentación</span></button>${r.jugadores.map((j, i) => `<button type="button" class="duelos-una-flecha${deUno && marcados.has(j.id) ? ' elegido' : ''}" data-placa-de="${esc(j.id)}" data-de-flecha aria-pressed="${deUno && marcados.has(j.id)}"><canvas width="96" height="96" aria-hidden="true"></canvas><span>${esc(j.nombre || `JUGADOR ${i + 1}`)}</span></button>`).join('')}</div>
      <div class="duelos-varios">${conMouse || !deUno ? '' : `<button type="button" class="chip${deAVarios ? ' activo' : ''}" data-de-a-varios aria-pressed="${deAVarios}">Elegir varias</button>`}${variasF ? `<button type="button" class="chip" data-igualar-flecha>Poner a los ${marcados.size} la flecha de ${esc(elegido?.nombre || 'el primero')}</button><button type="button" class="chip" data-soltar>Soltar</button>` : ''}${deUno && ed.jugadores.some((j) => marcados.has(j.id) && j.flecha) ? `<button type="button" class="chip" data-flecha-auto>Volver a la de su gráfica${variasF ? ` (los ${marcados.size})` : ''}</button>` : ''}</div>` : ''}
      ${deDonde('flecha', refF)}
      <div class="duelos-flecha${refF ? ' con-ref' : ''}">
        <canvas class="duelos-flecha-muestra" id="duelos-flecha-muestra" width="240" height="240" aria-label="Cómo queda la flecha"></canvas>
        <div class="duelos-flecha-campos">
          ${refF ? f.colores.map((c, i) => `<div class="duelos-campo"><label class="pyq-color"><input type="color" data-flecha-color="${i}" value="${c.toLowerCase()}"> Color ${i + 1}</label>${paleta(refF, `flecha-${i}`, c)}</div>`).join('') + `<div class="duelos-campo"><label class="pyq-color"><input type="color" data-flecha-borde value="${f.borde.toLowerCase()}"> Borde</label>${paleta(refF, 'flecha-borde', f.borde)}</div><div class="taller-aro-colores">${f.colores.length > 1 ? '<button type="button" class="chip" data-flecha-menos>− Color</button>' : ''}${f.colores.length < 3 ? '<button type="button" class="chip" data-flecha-mas>+ Color</button>' : ''}</div>` : `
          <div class="taller-aro-colores"><span class="duelos-etq">Colores</span>${f.colores.map((c, i) => `<input type="color" data-flecha-color="${i}" value="${c.toLowerCase()}" aria-label="Color ${i + 1}">`).join('')}${f.colores.length > 1 ? '<button type="button" class="chip" data-flecha-menos aria-label="Un color menos">−</button>' : ''}${f.colores.length < 3 ? '<button type="button" class="chip" data-flecha-mas>+ Color</button>' : ''}</div>
          <div class="taller-aro-colores"><span class="duelos-etq">Borde</span><input type="color" data-flecha-borde value="${f.borde.toLowerCase()}" aria-label="Color del borde"></div>`}
        </div>
      </div>
      <div class="taller-aro-dibujos" role="radiogroup" aria-label="Cómo se pinta">${DIBUJOS_ARO.map(([k, t]) => `<button type="button" class="chip${f.dibujo === k ? ' activo' : ''}" role="radio" aria-checked="${f.dibujo === k}" data-flecha-dibujo="${k}">${t}</button>`).join('')}</div>
      ${f.dibujo === 'banda' ? `<div class="taller-aro-dibujos" role="radiogroup" aria-label="Hacia dónde va la banda"><button type="button" class="chip${f.sentido !== 'sube' ? ' activo' : ''}" role="radio" aria-checked="${f.sentido !== 'sube'}" data-flecha-sentido="baja">↘ Baja</button><button type="button" class="chip${f.sentido === 'sube' ? ' activo' : ''}" role="radio" aria-checked="${f.sentido === 'sube'}" data-flecha-sentido="sube">↗ Sube</button></div>` : ''}
      ${f.dibujo === 'franjas' ? `<label class="taller-campo taller-aro-cantidad"><span>Franjas: <b>${franjasDe(f)}</b></span><input type="range" min="2" max="${FRANJAS_MAX}" step="1" value="${franjasDe(f)}" data-flecha-franjas></label>` : ''}
      ${['bastones', 'salvavidas'].includes(f.dibujo) ? `<label class="taller-campo taller-aro-cantidad"><span>${f.dibujo === 'bastones' ? 'Bastones' : 'Pedazos de cada color'}: <b>${f.cantidad}</b></span><input type="range" min="4" max="24" step="1" value="${f.cantidad}" data-flecha-cantidad></label>` : ''}
    </section>
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>3</span>Los nombres</h2></div>
      <div class="filtros"><button type="button" class="chip${iguales ? '' : ' activo'}" data-placas="propias">Según cada gráfica</button><button type="button" class="chip${iguales ? ' activo' : ''}" data-placas="iguales">Iguales para todos</button></div>
      <p class="cat-bloque-nota">${iguales ? 'Todos los nombres con estos colores.' : 'Cada nombre toma solo los colores del aro de su gráfica. Si querés cambiar uno, tocalo y elegí sus colores.'}${!iguales && conMouse ? ' Para varios a la vez: Cmd + clic suma de a uno y Shift + clic, un tramo.' : ''}</p>
      ${iguales ? colores : ed.jugadores.length ? `<div class="duelos-nombres">${muestras}</div>${conMouse && !varios ? '' : `<div class="duelos-varios">${conMouse ? '' : `<button type="button" class="chip${deAVarios ? ' activo' : ''}" data-de-a-varios aria-pressed="${deAVarios}">Elegir varios</button>`}${varios ? `<button type="button" class="chip" data-igualar>Poner a los ${marcados.size} los colores de ${esc(elegido?.nombre || 'el primero')}</button><button type="button" class="chip" data-soltar>Soltar</button>` : ''}</div>`}${colores}` : ''}
    </section>
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>4</span>La presentación</h2></div>
      <div class="pyq-pares"><span>Tandas de a dos</span><button class="chip" data-tandas="-1" aria-label="Una menos"${ed.tandas <= TANDAS.min ? ' disabled' : ''}>−</button><b>${ed.tandas}</b><button class="chip" data-tandas="1" aria-label="Una más"${ed.tandas >= TANDAS.max ? ' disabled' : ''}>+</button></div>
      <p class="cat-bloque-nota">${ed.tandas ? `Al empezar pasan de a dos, sin nombres, los ${ed.tandas * 2} que siguen en la lista (del 3 en adelante), con la flecha girando en el medio; al final entran los del primer duelo y se quedan.` : 'Sin presentación: los del primer duelo entran solos.'} En cada ronda, en Rondas, elegís quiénes pasan y en qué orden, sumás o sacás, o la sacás del todo.</p>
    </section>
    <section class="cat-bloque"><button class="ronda-texto" data-borrar>Borrar esta edición</button></section>
  </div>
  </div>
</section>
<div class="barra-abajo"><div class="barra-tanda">
  ${htmlFichas([fichaSonidos(), fichaMicrofono()])}
  <div class="barra-fila">
    <p class="contador"><b>${n}</b><br>${n === 1 ? 'jugador' : 'jugadores'}</p>
    <a class="boton gris${listo(ed) ? '' : ' apagado'}" href="#/duelos/${ed.id}/video">Cargar video</a>
    <a class="boton${listo(ed) ? '' : ' apagado'}" href="#/duelos/${ed.id}/jugar" data-jugar>A jugar</a>
  </div>
</div></div>`;
        pintarFlechas();
        pintarVista();
    };
    // La muestra de la que se está cambiando y, con «Según quién gana», la de cada uno.
    const pintarFlechas = () => {
        const ed = edicionDe(ed0.id), r = rondaDe(ed, fotos);
        pintarMuestraFlecha(document.getElementById('duelos-flecha-muestra'), flechaQueVa(ed));
        for (const b of app.querySelectorAll('.duelos-una-flecha')) pintarMuestraFlecha(b.querySelector('canvas'), b.dataset.placaDe ? flechaDeJugador(r, r.jugadores.find((j) => j.id === b.dataset.placaDe)) : ed.flecha);
    };
    const rondaVista = () => {
        const ed = edicionDe(ed0.id);
        const r = rondaDe(ed, fotos);
        if (r.jugadores.length < 2) r.jugadores = [...r.jugadores, ...[{ id: '_a', nombre: 'JUGADOR 1' }, { id: '_b', nombre: 'JUGADOR 2' }].slice(r.jugadores.length)];
        const P = presentacionDuelos(r);
        if (vistaEstado === 'presentacion') return { r, t: P.tandas.length ? P.desde + 0.45 : P.e0 + ENTRA + 0.2 };
        if (vistaEstado === 'duelo') {
            // El que se está cambiando, si no es de los del primer duelo, aparece a la derecha.
            // Con varios elegidos, el primero que se eligió y el último.
            const v = r.jugadores.findIndex((j) => j.id === verA);
            const primero = marcados.size > 1 && verA && verA !== placaElegida ? r.jugadores.findIndex((j) => j.id === placaElegida) : 0;
            if (v > 1 || primero > 0) r.jugadores = [r.jugadores[primero], r.jugadores[v < 0 ? 1 : v]];
            // Con «Según quién gana», gana el elegido: así se ve su flecha.
            const gana = r.flechas === 'propias' && verA && r.jugadores[1].id === verA ? 1 : 0;
            r.aciertos = conMomentos(r, [{ k: 0, cat: gana, momento: 0 }]);
            return { r, t: r.aciertos[0].momento + 0.25 };
        }
        let t = P.e0 + ENTRA + ELIGE_MIN;
        r.aciertos = conMomentos(r, r.jugadores.slice(1).map((_, k) => {
            const a = { k, cat: k % 2, momento: t };
            t += MUESTRA + 0.2 + ENTRA + ELIGE_MIN + 0.1;
            return a;
        }));
        return { r, t: finCompleto(r, r.aciertos) + 1 };
    };
    const decir = (t, mal = false) => {
        const p = document.getElementById('duelos-estado');
        if (!p) return;
        p.hidden = !t;
        p.textContent = t;
        p.classList.toggle('error', mal);
    };
    const pintarVista = async () => {
        const yo = ++turno;
        const lienzo = document.getElementById('duelos-vista');
        if (!lienzo) return;
        const { r, t } = rondaVista();
        // Debajo, para ajustar las fotos de los dos que se están viendo.
        document.getElementById('duelos-ajustar-vista').innerHTML = vistaEstado === 'duelo' ? r.jugadores.slice(0, 2).filter((j) => j.foto).map((j) => `<button type="button" class="chip" data-ajustar="${esc(j.id)}">Ajustar la foto de ${esc(j.nombre || 'este jugador')}</button>`).join('') : '';
        await prepararDuelos(r);
        if (yo !== turno || !lienzo.isConnected) return;
        dibujarDuelosCancha(lienzo.getContext('2d'), t, r, r.aciertos);
    };
    let luego = 0;
    const vistaLuego = () => {
        clearTimeout(luego);
        luego = setTimeout(pintarVista, 200);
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
            [placaElegida, verA] = [van[0].id, van[0].id];
            marcados = new Set([placaElegida]);
            vistaEstado = 'duelo';
        }
        return fotosDe(ed0.id);
    })().then(async (f) => {
        fotos = f;
        await prepararFlechas(ed0.id).catch(() => {});
        const ed = edicionDe(ed0.id);
        if (ed) await prepararDuelos(rondaDe(ed, f)); // con las gráficas cargadas se leen los colores de cada aro
        if (document.getElementById('duelos-vista')) pintar();
    });
    // Arrastrar una fila desde su número: la raya verde marca dónde queda (antes o después de la que está abajo).
    let agarrada = -1, destino = -1;
    const sinRaya = () => app.querySelectorAll('.duelos-fila.antes, .duelos-fila.despues').forEach((x) => x.classList.remove('antes', 'despues'));
    const soltar = () => {
        agarrada = destino = -1;
        sinRaya();
        app.querySelector('.duelos-fila.agarrada')?.classList.remove('agarrada');
    };
    app.ondragstart = (e) => {
        const n = e.target.closest?.('[data-agarrar]');
        if (!n) return;
        agarrada = Number(n.dataset.agarrar);
        const f = n.closest('.duelos-fila');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', '');
        e.dataTransfer.setDragImage(f, 20, f.offsetHeight / 2);
        requestAnimationFrame(() => f.classList.add('agarrada'));
    };
    app.ondragover = (e) => {
        if (agarrada < 0) return;
        const f = e.target.closest?.('.duelos-fila');
        if (!f && !e.target.closest?.('.duelos-lista')) {
            destino = -1;
            return sinRaya();
        }
        e.preventDefault();
        if (!f) return;
        const c = f.getBoundingClientRect(), despues = e.clientY > c.top + c.height / 2;
        sinRaya();
        f.classList.add(despues ? 'despues' : 'antes');
        destino = Number(f.querySelector('[data-agarrar]').dataset.agarrar) + (despues ? 1 : 0);
    };
    app.ondrop = (e) => {
        if (agarrada < 0) return;
        e.preventDefault();
        const de = agarrada, a = destino;
        soltar();
        if (a < 0 || a === de || a === de + 1) return;
        cambiarEdicion(ed0.id, (ed) => {
            const [j] = ed.jugadores.splice(de, 1);
            ed.jugadores.splice(a > de ? a - 1 : a, 0, j);
        });
        pintar();
    };
    app.ondragend = soltar;
    // La placa que se está eligiendo: la de todos o la de ese jugador, completa con los colores que ya se ven.
    const ponerPlaca = (cambio, cambiarse = false) => {
        const ed0b = edicionDe(ed0.id);
        const r = rondaDe(ed0b, fotos);
        const actual = ed0b.placas === 'iguales' ? ed0b.placa : { ...placaDeJugador(r, r.jugadores.find((j) => j.id === placaElegida)) };
        // Si el color que se tocó ya lo usa otra parte, se cambian entre ellas: el nombre se sigue leyendo.
        if (cambiarse) for (const [k, v] of Object.entries(cambio)) for (const o of ['fondo', 'letra', 'sombra']) if (o !== k && actual[o] === v && (o === 'fondo' || k === 'fondo')) actual[o] = actual[k];
        cambiarEdicion(ed0.id, (ed) => {
            if (ed.placas === 'iguales') return (ed.placa = { ...actual, ...cambio });
            for (const j of ed.jugadores) if (marcados.has(j.id)) j.placa = { ...actual, ...cambio };
        });
        if (ed0b.placas !== 'iguales' && !marcados.has(verA)) verA = placaElegida;
        vistaEstado = 'duelo';
    };
    // Cambia la flecha que va: la de todos, o la de los jugadores elegidos (todas quedan iguales a la del primero).
    const ponerFlecha = (cambio) => {
        const antes = edicionDe(ed0.id);
        if (esComun(antes)) return cambiarEdicion(ed0.id, (ed) => void cambio(ed.flecha));
        const f = structuredClone(flechaQueVa(antes));
        cambio(f);
        if (!marcados.has(verA)) verA = placaElegida;
        vistaEstado = 'duelo';
        return cambiarEdicion(ed0.id, (ed) => ed.jugadores.forEach((j) => marcados.has(j.id) && (j.flecha = structuredClone(f))));
    };
    const cambiarFlecha = (cambio) => {
        ponerFlecha(cambio);
        pintar();
    };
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
            vistaEstado = d.vista;
            verA = '';
            for (const x of document.querySelectorAll('[data-vista]')) x.classList.toggle('activo', x === b);
            return pintarVista();
        }
        if (d.sumar !== undefined) {
            cambiarEdicion(ed0.id, (ed) => ed.jugadores.push({ id: nuevoId('j'), nombre: '' }));
            pintar();
            return app.querySelector('.duelos-fila:last-child input')?.focus();
        }
        if (d.subir !== undefined || d.bajar !== undefined) {
            const i = Number(d.subir ?? d.bajar);
            const a = d.subir !== undefined ? i - 1 : i + 1;
            cambiarEdicion(ed0.id, (ed) => {
                if (a < 0 || a >= ed.jugadores.length) return;
                [ed.jugadores[i], ed.jugadores[a]] = [ed.jugadores[a], ed.jugadores[i]];
            });
            return pintar();
        }
        if (d.quitar) {
            const ed = edicionDe(ed0.id);
            const j = ed.jugadores.find((x) => x.id === d.quitar);
            if (!j) return;
            if (fotos.get(claveFoto(ed.id, j.id)) && !confirm(`¿Sacar a ${j.nombre || 'este jugador'} de la edición? Su gráfica se borra de acá (en el taller queda).`)) return;
            await borrarFoto(claveFoto(ed.id, j.id)).catch(() => {});
            fotos.delete(claveFoto(ed.id, j.id));
            cambiarEdicion(ed0.id, (x) => (x.jugadores = x.jugadores.filter((y) => y.id !== j.id)));
            return pintar();
        }
        if (d.flechaMas !== undefined) return cambiarFlecha((f) => f.colores.push(f.colores.length === 1 ? '#FFFFFF' : '#0B0B0B'));
        if (d.flechaMenos !== undefined) return cambiarFlecha((f) => f.colores.pop());
        if (d.flechaDibujo) return cambiarFlecha((f) => (f.dibujo = d.flechaDibujo));
        if (d.flechaSentido) return cambiarFlecha((f) => (f.sentido = d.flechaSentido));
        if (d.placas) {
            cambiarEdicion(ed0.id, (ed) => (ed.placas = d.placas));
            return pintar();
        }
        if (d.flechas) {
            cambiarEdicion(ed0.id, (ed) => (ed.flechas = d.flechas));
            flechaComun = false;
            verA = d.flechas === 'propias' ? placaElegida : '';
            vistaEstado = 'duelo';
            await prepararFlechas(ed0.id).catch(() => {});
            return pintar();
        }
        if (d.flechaComun !== undefined) {
            flechaComun = true;
            vistaEstado = 'presentacion';
            return pintar();
        }
        if (d.igualarFlecha !== undefined) return cambiarFlecha(() => {});
        if (d.flechaAuto !== undefined) {
            cambiarEdicion(ed0.id, (ed) => ed.jugadores.forEach((j) => marcados.has(j.id) && delete j.flecha));
            return pintar();
        }
        if (d.placaDe) {
            if (d.deFlecha !== undefined && flechaComun) flechaComun = false;
            const orden = edicionDe(ed0.id).jugadores.map((j) => j.id);
            if (e.shiftKey) {
                const [a, z] = [orden.indexOf(placaElegida), orden.indexOf(d.placaDe)].sort((x, y) => x - y);
                marcados = new Set([...(e.metaKey || e.ctrlKey ? marcados : []), ...orden.slice(a, z + 1)]);
            } else if (e.metaKey || e.ctrlKey || deAVarios) {
                if (!marcados.has(d.placaDe)) marcados.add(d.placaDe);
                else if (marcados.size > 1) {
                    marcados.delete(d.placaDe);
                    if (placaElegida === d.placaDe) placaElegida = orden.find((id) => marcados.has(id));
                }
            } else {
                placaElegida = d.placaDe;
                marcados = new Set([placaElegida]);
            }
            verA = marcados.has(d.placaDe) ? d.placaDe : placaElegida;
            vistaEstado = 'duelo';
            return pintar();
        }
        if (d.ajustar) return ajustarGrafica(ed0.id, d.ajustar, decir);
        if (d.igualar !== undefined) {
            ponerPlaca({});
            return pintar();
        }
        if (d.soltar !== undefined || d.deAVarios !== undefined) {
            deAVarios = d.deAVarios !== undefined && !deAVarios;
            marcados = new Set([placaElegida]);
            return pintar();
        }
        const claveRef = (para) => para === 'flecha' ? claveFlecha(edicionDe(ed0.id)) : `${ed0.id}:${edicionDe(ed0.id).placas === 'iguales' ? 'iguales' : placaElegida}`;
        if (d.sinRef) {
            referencias.delete(claveRef(d.sinRef));
            return pintar();
        }
        if (d.coloresDe) {
            const para = d.coloresDe, clave = claveRef(para);
            return elegirColoresDe(app, {
                titulo: para === 'flecha' ? (esComun(edicionDe(ed0.id)) ? 'Los colores de la flecha' : marcados.size > 1 ? `La flecha de los ${marcados.size} elegidos` : `La flecha de ${edicionDe(ed0.id).jugadores.find((j) => j.id === placaElegida)?.nombre || 'este jugador'}`) : edicionDe(ed0.id).placas === 'iguales' ? 'Los colores de los nombres' : marcados.size > 1 ? `Los colores de los ${marcados.size} elegidos` : `Los colores de ${edicionDe(ed0.id).jugadores.find((j) => j.id === placaElegida)?.nombre || 'este nombre'}`,
                elegir: (ref) => {
                    referencias.set(clave, ref);
                    if (para === 'flecha') {
                        const van = dibujoDeColores(ref.colores);
                        ponerFlecha((f) => {
                            f.colores = van.colores;
                            if (van.dibujo === 'uno' || f.dibujo === 'uno') f.dibujo = van.dibujo;
                            delete f.franjas; // de entrada, las de la bandera: Argentina, tres
                            if (van.franjas) f.franjas = van.franjas;
                        });
                    } else ponerPlaca(placaDeColores(ref.colores.map((c) => c.rgb)));
                    pintar();
                }
            });
        }
        if (d.pintar) {
            const [que, cual] = d.pintar.split('-');
            if (que === 'placa') ponerPlaca({ [cual]: d.color }, true);
            else ponerFlecha((f) => (cual === 'borde' ? (f.borde = d.color) : (f.colores[Number(cual)] = d.color)));
            return pintar();
        }
        if (d.placaAuto !== undefined) {
            cambiarEdicion(ed0.id, (ed) => ed.jugadores.forEach((j) => marcados.has(j.id) && delete j.placa));
            return pintar();
        }
        if (d.tandas) {
            cambiarEdicion(ed0.id, (ed) => (ed.tandas = Math.max(TANDAS.min, Math.min(TANDAS.max, ed.tandas + Number(d.tandas)))));
            return pintar();
        }
        if (d.borrar !== undefined) {
            const ed = edicionDe(ed0.id);
            if (!confirm(`¿Borrar la edición «${ed.nombre}»? Va a la papelera con sus gráficas: la podés recuperar durante ${DIAS_EN_PAPELERA} días. Las rondas que ya jugaste quedan.`)) return;
            const item = await borrarEdicion(ed);
            location.hash = '#/duelos';
            avisarBorrado(`Se borró «${ed.nombre}»`, async () => {
                await recuperarItem(item.id);
                if (location.hash === '#/duelos') pantallaEdiciones(app);
            });
        }
    };
    // Los colores se ven mientras se eligen (sin volver a pintar toda la pantalla) y quedan al soltar.
    const muestra = () => {
        pintarFlechas();
        vistaLuego();
    };
    app.oninput = (e) => {
        const t = e.target;
        if (t.id === 'duelos-nombre') cambiarEdicion(ed0.id, (ed) => (ed.nombre = t.value));
        else if (t.dataset.nombre) {
            cambiarEdicion(ed0.id, (ed) => {
                const j = ed.jugadores.find((x) => x.id === t.dataset.nombre);
                if (j) j.nombre = t.value;
            });
            const ed = edicionDe(ed0.id);
            for (const a of app.querySelectorAll('.barra-fila .boton')) a.classList.toggle('apagado', !listo(ed));
        } else if (t.dataset.flechaColor !== undefined) {
            ponerFlecha((f) => (f.colores[Number(t.dataset.flechaColor)] = t.value));
            return muestra();
        } else if (t.dataset.flechaBorde !== undefined) {
            ponerFlecha((f) => (f.borde = t.value));
            return muestra();
        } else if (t.dataset.flechaFranjas !== undefined) {
            const ed = ponerFlecha((f) => (f.franjas = Number(t.value)));
            const b = t.closest('label')?.querySelector('b');
            t.value = franjasDe(flechaQueVa(ed));
            if (b) b.textContent = t.value;
            return muestra();
        } else if (t.dataset.flechaCantidad !== undefined) {
            ponerFlecha((f) => (f.cantidad = Number(t.value)));
            const b = t.closest('label')?.querySelector('b');
            if (b) b.textContent = t.value;
            return muestra();
        } else if (t.dataset.placa) {
            cambiarEdicion(ed0.id, (ed) => {
                if (ed.placas === 'iguales') return (ed.placa[t.dataset.placa] = t.value);
                // A mano: los tres colores que se ven, con el que se cambió.
                const placa = Object.fromEntries([...app.querySelectorAll('[data-placa]')].map((x) => [x.dataset.placa, x.value]));
                for (const j of ed.jugadores) if (marcados.has(j.id)) j.placa = { ...placa };
            });
            for (const muestraNombre of app.querySelectorAll('.duelos-nombre.elegido span')) {
                const de = (k) => app.querySelector(`[data-placa="${k}"]`).value;
                muestraNombre.style.cssText = `background:${de('fondo')};color:${de('letra')};box-shadow:3px 3px 0 ${de('sombra')}`;
            }
        }
        else return;
        vistaLuego();
    };
    // Al soltar un color del nombre o de la flecha de uno, aparece «Volver a los de su gráfica».
    app.onchange = (e) => (e.target.dataset.placa || (!esComun(edicionDe(ed0.id)) && Object.keys(e.target.dataset).some((k) => k.startsWith('flecha')))) && pintar();
}

// ---------- Sumar varios de la biblioteca del taller ----------
// Suma al final de la edición a esos jugadores del taller ({ id, nombre }), cada uno con su gráfica.
async function sumarDelTaller(edId, jugadores, alAvanzar = () => {}) {
    const nuevos = [];
    for (const [i, j] of jugadores.entries()) {
        alAvanzar(i + 1, jugadores.length);
        const id = nuevoId('j');
        try {
            const foto = await graficaDelTaller(j.id);
            if (foto) await guardarFoto(claveFoto(edId, id), foto, { fecha: Date.now() });
        } catch {
            /* sin gráfica: queda con el nombre, y se le pone después */
        }
        nuevos.push({ id, nombre: String(j.nombre ?? '').toUpperCase(), taller: j.id });
    }
    cambiarEdicion(edId, (x) => x.jugadores.push(...nuevos));
}
// Desde el taller, «Usar en un juego» (PF, 21/12/2026: «no me aparece el Mano a mano»): las ediciones que hay, y llevar
// la tanda a una de ellas (los que no están, sin pasarse del máximo) o, sin edición, a una nueva. Devuelve su dirección.
export const edicionesDeDuelos = () => ediciones().sort((a, b) => b.fecha - a.fecha).map((ed) => ({ id: ed.id, nombre: ed.nombre, jugadores: ed.jugadores.length }));
export async function llevarADuelos(edId, jugadores, alAvanzar) {
    let ed = edId ? edicionDe(edId) : null;
    if (!ed) {
        ed = edicionLimpia({ id: nuevoId('d'), nombre: NOMBRE_NUEVA, fecha: Date.now() });
        if (!guardarEdiciones([...ediciones(), ed])) return null;
    }
    const como = (n) => sinTildes(String(n ?? '').slice(0, 30)).trim();
    const estan = new Set(ed.jugadores.map((j) => como(j.nombre)));
    await sumarDelTaller(ed.id, jugadores.filter((j) => !estan.has(como(j.nombre))).slice(0, MAX_JUGADORES - ed.jugadores.length), alAvanzar);
    return `#/duelos/${ed.id}`;
}
let buscarTaller = '';
function pantallaSumarDelTaller(app, ed) {
    const volver = `#/duelos/${ed.id}`;
    const biblioteca = jugadoresDelTaller().sort((a, b) => sinTildes(a.nombre).localeCompare(sinTildes(b.nombre)));
    const elegidos = [];
    const pasa = (j) => !buscarTaller || sinTildes(j.nombre).includes(sinTildes(buscarTaller));
    const lugar = MAX_JUGADORES - ed.jugadores.length;
    app.innerHTML = `
<section class="pagina formacion-pagina pyq-pagina-foto sumar-ancha">
  <div class="arriba"><a class="volver" href="${volver}">${flecha} ${esc(ed.nombre)}</a><p class="paso" style="margin:0">${ROTULO}</p></div>
  <h1 class="titulo">De la biblioteca del taller</h1>
  <p class="bajada">Tocalos en el orden en que van a entrar: se suman al final de la lista, con su gráfica (la foto con su aro) y su nombre.</p>
  ${biblioteca.length ? `<input type="search" class="pyq-buscar" id="duelos-buscar" placeholder="Buscar un jugador" value="${esc(buscarTaller)}">
  <div class="taller-grilla pyq-grilla">${biblioteca.map((j) => `<button type="button" class="taller-mini" data-taller="${esc(j.id)}"${pasa(j) ? '' : ' hidden'}><canvas aria-hidden="true"></canvas><span>${esc(j.nombre)}</span><b class="duelos-orden" hidden></b></button>`).join('')}</div>`
        : '<p class="cat-bloque-nota">La biblioteca está vacía. Los jugadores que subas al <a href="#/taller">taller de gráficas</a> aparecen acá, con el aro que les hayas puesto.</p>'}
  <p class="cat-bloque-nota" id="duelos-taller-estado"></p>
</section>
<div class="barra-abajo"><div class="barra-tanda"><div class="barra-fila">
  <p class="contador"><b id="duelos-taller-n">0</b><br>elegidos</p>
  <button class="boton apagado" id="duelos-taller-sumar" data-sumar-taller>Sumar a la lista</button>
</div></div></div>`;
    for (const b of app.querySelectorAll('[data-taller]')) pintarMiniDelTaller(b.querySelector('canvas'), b.dataset.taller);
    const decir = (t, mal = false) => {
        const p = document.getElementById('duelos-taller-estado');
        if (p) {
            p.textContent = t;
            p.classList.toggle('error', mal);
        }
    };
    const pintarElegidos = () => {
        for (const b of app.querySelectorAll('[data-taller]')) {
            const i = elegidos.indexOf(b.dataset.taller);
            b.classList.toggle('elegido', i >= 0);
            const o = b.querySelector('.duelos-orden');
            o.hidden = i < 0;
            o.textContent = i >= 0 ? String(ed.jugadores.length + i + 1) : '';
        }
        document.getElementById('duelos-taller-n').textContent = String(elegidos.length);
        document.getElementById('duelos-taller-sumar').classList.toggle('apagado', !elegidos.length);
    };
    let sumando = false;
    app.onclick = async (ev) => {
        const t = ev.target.closest('[data-taller]');
        if (t && !sumando) {
            const i = elegidos.indexOf(t.dataset.taller);
            if (i >= 0) elegidos.splice(i, 1);
            else if (elegidos.length < lugar) elegidos.push(t.dataset.taller);
            else decir(`Entran ${MAX_JUGADORES} como mucho en una edición.`, true);
            return pintarElegidos();
        }
        if (ev.target.closest('[data-sumar-taller]') && elegidos.length && !sumando) {
            sumando = true;
            await sumarDelTaller(ed.id, elegidos.map((id) => biblioteca.find((x) => x.id === id) ?? { id, nombre: '' }), (i, n) => decir(`Preparando las gráficas… ${i} de ${n}`));
            location.hash = volver;
        }
    };
    app.oninput = (ev) => {
        if (ev.target.id !== 'duelos-buscar') return;
        buscarTaller = ev.target.value;
        for (const b of app.querySelectorAll('[data-taller]')) b.hidden = !pasa(biblioteca.find((j) => j.id === b.dataset.taller) ?? { nombre: '' });
    };
    app.onchange = null;
}

// ---------- La gráfica de un jugador ----------
function pantallaFoto(app, ed, j) {
    const clave = claveFoto(ed.id, j.id);
    const volver = `#/duelos/${ed.id}`;
    const biblioteca = jugadoresDelTaller().sort((a, b) => sinTildes(a.nombre).localeCompare(sinTildes(b.nombre)));
    const pasa = (x) => !buscarTaller || sinTildes(x.nombre).includes(sinTildes(buscarTaller));
    const i = ed.jugadores.indexOf(ed.jugadores.find((x) => x.id === j.id));
    app.innerHTML = `
<section class="pagina formacion-pagina pyq-pagina-foto sumar-ancha">
  <div class="arriba"><a class="volver" href="${volver}">${flecha} ${esc(ed.nombre)}</a><p class="paso" style="margin:0">${ROTULO}</p></div>
  <h1 class="titulo">${esc(j.nombre || `Jugador ${i + 1}`)}</h1>
  <p class="bajada">El ${i + 1}.º de la lista.</p>
  <div class="pyq-foto-arriba">
    <span class="duelos-foto duelos-foto-grande" id="duelos-foto-actual"><span>Sin gráfica</span></span>
    <div class="pyq-foto-datos">
      <label class="cat-campo"><span>Nombre en la placa</span><input type="text" id="duelos-foto-nombre" value="${esc(j.nombre)}" maxlength="30"></label>
      <div class="pyq-foto-botones"><label class="boton gris pyq-subir">Subir la gráfica<input type="file" accept="image/png,image/webp,image/*" id="duelos-subir" hidden></label><button class="boton gris" data-ajustar hidden>Ajustarla</button><button class="boton gris" data-sacar hidden>Sacarla</button></div>
      <p class="cat-bloque-nota" id="duelos-foto-estado">La gráfica va tal cual: el PNG del taller o de Canva, con su aro y sin fondo. Para una foto común, subila al taller de gráficas, ajustala ahí y elegila de la biblioteca.</p>
    </div>
  </div>
  <h2 class="rotulo">De la biblioteca del taller de gráficas</h2>
  ${biblioteca.length ? `<input type="search" class="pyq-buscar" id="duelos-buscar" placeholder="Buscar un jugador" value="${esc(buscarTaller)}">
  <div class="taller-grilla pyq-grilla">${biblioteca.map((x) => `<button type="button" class="taller-mini" data-taller="${esc(x.id)}"${pasa(x) ? '' : ' hidden'}><canvas aria-hidden="true"></canvas><span>${esc(x.nombre)}</span></button>`).join('')}</div>`
        : '<p class="cat-bloque-nota">La biblioteca está vacía. Los jugadores que subas al <a href="#/taller">taller de gráficas</a> aparecen acá, con el aro que les hayas puesto.</p>'}
</section>`;
    for (const b of app.querySelectorAll('[data-taller]')) pintarMiniDelTaller(b.querySelector('canvas'), b.dataset.taller);
    const decir = (t, mal = false) => {
        const p = document.getElementById('duelos-foto-estado');
        if (p) {
            p.textContent = t;
            p.classList.toggle('error', mal);
        }
    };
    const mostrar = async () => {
        const f = (await fotosDe(ed.id)).get(clave);
        const caja = document.getElementById('duelos-foto-actual');
        if (!caja) return;
        caja.innerHTML = f ? `<img src="${f}" alt="">` : '<span>Sin gráfica</span>';
        app.querySelector('[data-sacar]').hidden = app.querySelector('[data-ajustar]').hidden = !f;
    };
    mostrar();
    const ponerNombre = (nombre) => {
        const campo = document.getElementById('duelos-foto-nombre');
        if (campo && !campo.value.trim() && nombre) {
            campo.value = nombre.toUpperCase();
            cambiarEdicion(ed.id, (x) => (x.jugadores.find((y) => y.id === j.id).nombre = campo.value));
        }
    };
    const usar = async (pedido, nombre, taller = null) => {
        decir('Preparando la gráfica…');
        try {
            const foto = await pedido;
            if (!foto) throw new Error();
            await guardarFoto(clave, foto, { fecha: Date.now() });
            cambiarEdicion(ed.id, (x) => {
                const y = x.jugadores.find((z) => z.id === j.id);
                if (y) y.taller = taller ?? undefined;
            });
            ponerNombre(nombre);
            location.hash = volver;
        } catch {
            decir('No se pudo usar esta imagen. Probá con otra.', true);
        }
    };
    app.onclick = async (ev) => {
        const t = ev.target.closest('[data-taller]');
        if (t) return usar(graficaDelTaller(t.dataset.taller), biblioteca.find((x) => x.id === t.dataset.taller)?.nombre, t.dataset.taller);
        if (ev.target.closest('[data-ajustar]')) return ajustarGrafica(ed.id, j.id, decir);
        if (ev.target.closest('[data-sacar]')) {
            await borrarFoto(clave);
            return mostrar();
        }
    };
    app.oninput = (ev) => {
        if (ev.target.id === 'duelos-foto-nombre') {
            cambiarEdicion(ed.id, (x) => {
                const y = x.jugadores.find((z) => z.id === j.id);
                if (y) y.nombre = ev.target.value;
            });
        }
        if (ev.target.id === 'duelos-buscar') {
            buscarTaller = ev.target.value;
            for (const b of app.querySelectorAll('[data-taller]')) b.hidden = !pasa(biblioteca.find((x) => x.id === b.dataset.taller) ?? { nombre: '' });
        }
    };
    app.onchange = (ev) => {
        const archivo = ev.target.id === 'duelos-subir' ? ev.target.files?.[0] : null;
        if (archivo) usar(graficaDeArchivo(archivo), '');
    };
}

// ---------- El juego (acostado) ----------
let juego = null;
let guardando = 0;
function apagarSiSeFue() {
    if (!juego && !guardando) apagarMicrofono();
}
export function salirDeDuelos() {
    salirDeCargarVideo();
    if (!juego) return;
    cancelAnimationFrame(juego.cuadro ?? 0);
    removeEventListener('resize', acomodar);
    visualViewport?.removeEventListener('resize', acomodar);
    document.body.style.overflow = '';
    juego = null;
    apagarSiSeFue();
}
const anotacionNueva = () => ({ elegidos: [], fin: 0, ronda: null });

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
      <canvas class="tablero-vivo" id="tablero-vivo" width="1920" height="1080" aria-label="Los duelos"></canvas>
    </div>
    <div class="costado izq" id="izq"></div>
    <div class="costado der formacion-control pyq-control" id="der"></div>
  </div>
  <div class="girar" id="girar">
    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M3 9a9 9 0 004 9M21 15a9 9 0 00-4-9"/></svg>
    <p>Girá el celular</p>
    <small>Este juego se graba con el celular acostado.</small>
    <a href="#/duelos/${ed.id}">Volver a la edición</a>
  </div>
</div>`;
    app.onclick = tocar;
    addEventListener('resize', acomodar);
    visualViewport?.addEventListener('resize', acomodar);
    acomodar();
    empezarPista('duelos');
    mostrarMarca();
    pintarCostados();
    // Con las gráficas listas arranca la presentación (desde ahí cuentan los tiempos).
    fotosDe(ed.id)
        .catch(() => new Map())
        .then(async (fotos) => {
            await prepararFlechas(ed.id).catch(() => {});
            g.base = rondaDe(edicionDe(ed.id) ?? ed, fotos);
            return prepararDuelos(g.base).catch(() => {});
        })
        .then(() => {
            if (juego !== g) return;
            g.listo = true;
            g.t0 = performance.now();
            pintarCostados();
        });
    const cuadro = () => {
        if (juego !== g) return;
        g.cuadro = requestAnimationFrame(cuadro);
        const lienzo = document.getElementById('tablero-vivo');
        if (!g.listo || !lienzo) return;
        const r = rondaViva(g);
        dibujarDuelosCancha(lienzo.getContext('2d'), (performance.now() - g.t0) / 1000, r, r.aciertos);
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
// La ronda «en vivo»: lo elegido hasta ahora, en segundos desde que arrancó la presentación (con las tandas de la
// edición).
function rondaViva(g) {
    const s = (h) => (h - g.t0) / 1000;
    return { ...g.base, aciertos: conMomentos(g.base, g.anota.elegidos.map((x) => ({ k: x.k, cat: x.cat, momento: s(x.hora) }))), fin: g.anota.fin ? s(g.anota.fin) : Infinity };
}
// Los dos del duelo que va: el de la izquierda (el que viene ganando) y el que entró por la derecha.
function dueloActual(g) {
    const r = rondaViva(g);
    const k = g.anota.elegidos.length;
    const D = tiemposDuelos(r, r.aciertos);
    const d = D[k];
    return d ? { k, d, izq: g.base.jugadores[d.izq], der: g.base.jugadores[d.der] } : null;
}
function tocar(e) {
    const g = juego;
    if (!g) return;
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    const fin = Boolean(g.anota.fin);
    const n = g.base.jugadores.length - 1;
    if (accion === 'elegir' && !fin && g.listo) {
        const actual = dueloActual(g);
        // Recién cuando el de la derecha ya está entrando.
        if (!actual || (performance.now() - g.t0) / 1000 < actual.d.e + ENTRA * 0.6) return;
        const cat = Number(e.target.closest('[data-cat]')?.dataset.cat) === 1 ? 1 : 0;
        g.anota.elegidos.push({ k: actual.k, cat, hora: performance.now() });
        sonar('pop');
        if (g.anota.elegidos.length === n) terminar(g, true);
        return pintarCostados();
    }
    if (accion === 'volver' && !fin && g.anota.elegidos.length) {
        g.anota.elegidos.pop();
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
        empezarPista('duelos');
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
// El que quedó: el de la izquierda del último duelo elegido, o el que entró si ganó él.
function ganadorDe(base, aciertos) {
    const D = tiemposDuelos(base, aciertos);
    const u = D.filter((x) => Number.isFinite(x.m)).at(-1);
    if (!u) return null;
    return base.jugadores[u.cat === 1 ? u.der : u.izq];
}
// Terminó: con todos elegidos, cuando el último quedó en el centro; con TERMINAR, ahí mismo.
function terminar(g, completo) {
    const r = rondaViva(g);
    g.anota.fin = completo && r.aciertos.length ? g.t0 + finCompleto(r, r.aciertos) * 1000 : performance.now();
    const ganador = ganadorDe(g.base, r.aciertos);
    anotarResultado(completo && ganador ? `Quedó ${ganador.nombre}` : `${g.anota.elegidos.length} de ${g.base.jugadores.length - 1} duelos`);
    guardarLaRonda(g);
    prepararPista(g);
}

// A la izquierda: volver y, al final, MARCAR y la pista de efectos. A la derecha, todo lo que se toca mientras se juega:
// el duelo que va, un botón grande por cada uno (con su gráfica), VOLVER y TERMINAR; al final, OTRO HINCHA.
function pintarCostados() {
    const g = juego;
    if (!g) return;
    const fin = Boolean(g.anota.fin);
    const ef = g.efectos;
    const ronda = g.anota.ronda;
    const n = g.base.jugadores.length - 1;
    const k = g.anota.elegidos.length;
    const marcar = ronda?.estado === 'guardada' ? `<a class="grande marcar" href="#/rondas/${encodeURIComponent(ronda.id)}">${iconoOnda}MARCAR<small>Y VIDEO</small></a>`
        : ronda?.estado === 'guardando' ? `<button class="grande marcar" disabled>${iconoOnda}<small>GUARDANDO</small></button>` : '';
    const izq = fin
        ? marcar + (ef?.archivo
            ? `<p class="club-corto">EFECTOS</p>${soloEnviar(ef.archivo) ? '' : `<button class="grande efectos" data-accion="bajar">${iconoBajar}BAJAR</button>`}${puedeCompartir(ef.archivo) ? `<button class="grande efectos" data-accion="compartir">${iconoCompartir}ENVIAR</button>` : ''}`
            : '<span class="relleno"></span>')
        : '<span class="relleno"></span>';
    document.getElementById('izq').innerHTML = `
<a class="cuadrado" href="#/duelos/${g.ed.id}" aria-label="Volver a la edición">${flecha}</a>
<p class="tanteo bien">${k}/${n}</p>${conMicrofono() ? htmlIndicador() : ''}${izq}`;
    let der;
    if (fin) {
        const ganador = k === n ? ganadorDe(g.base, rondaViva(g).aciertos) : null;
        der = `<p class="formacion-cuenta"><b>${ganador ? 'QUEDÓ' : `${k} DE ${n}`}</b>${ganador ? ` <span>${esc(ganador.nombre)}</span>` : ''}</p><span class="relleno"></span><div class="formacion-botones"><button class="grande si" data-accion="otro">${iconoOtro}OTRO HINCHA</button></div>`;
    } else {
        const actual = dueloActual(g);
        const boton = (cat, j) => `<button class="pyq-elegir duelos-elegir" data-accion="elegir" data-cat="${cat}"${g.listo ? '' : ' disabled'}>${j?.foto ? `<img src="${j.foto}" alt="">` : ''}<span><b>${esc(j?.nombre ?? '')}</b><small>${cat ? 'EL DE LA DERECHA' : 'EL DE LA IZQUIERDA'}</small></span></button>`;
        der = `<p class="formacion-cuenta"><b>DUELO ${Math.min(k + 1, n)}/${n}</b> <span>¿CUÁL ES MEJOR?</span></p>${boton(0, actual?.izq)}${boton(1, actual?.der)}<div class="formacion-botones pyq-botones"><button class="grande volver" data-accion="volver"${k ? '' : ' disabled'}>${iconoVolver}VOLVER</button><button class="grande sigue" data-accion="terminar"${g.listo ? '' : ' disabled'}>${iconoFin}TERMINAR</button></div>`;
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
    const desde = Math.max(0, seg(g.t0));
    const base = { ...g.base, desde };
    // Cada elección, cuando el hincha lo dijo (el toque, menos lo que tarda el dedo), pero nunca antes de que se vea su
    // duelo.
    const marcas = a.elegidos.map((x) => {
        const toque = seg(x.hora);
        return { k: x.k, cat: x.cat, toque, momento: toque - ADELANTO, movido: false };
    });
    const aciertos = conMomentos(base, marcas);
    const completo = aciertos.length === base.jugadores.length - 1;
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
        const ronda = { ...base, id: `duelos-${fecha}`, fecha, pista: p?.id ?? null, nombre: await nombreNuevo(fecha), aciertos, fin, eventos, video: false };
        try {
            await guardarRonda(ronda, audio ? comprimirAudio({ ...audio, desde: -4 }) : null);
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
// La pantalla de js/cargar-video.js, con los duelos en orden: en cada uno se toca a cuál eligió (1, el de la izquierda;
// 2, el de la derecha). Con A se marca cuándo entra el de la derecha (en el primero, cuándo aparece todo); sin marcarlo,
// entra solo cuando se va el anterior.
// Mientras se marca el video, cambiar al que va (PF, 21/12/2026: «en vez de ir Samuel tendría que ir Rafa Márquez»): uno
// de los que faltan pasa a ese lugar, o entra uno nuevo de la biblioteca del taller; los demás se corren uno para atrás.
// Cambia la edición, y la pantalla se vuelve a armar con el mismo video y sus marcas.
function cambiarElQueVa(app, edId, i) {
    const ed = edicionDe(edId);
    const va = ed?.jugadores[i];
    if (!va) return;
    const siguen = ed.jugadores.slice(i + 1);
    const estan = new Set(ed.jugadores.map((j) => j.taller).filter(Boolean));
    const nombres = new Set(ed.jugadores.map((j) => sinTildes(j.nombre)));
    const otros = ed.jugadores.length < MAX_JUGADORES ? jugadoresDelTaller().filter((x) => !estan.has(x.id) && !nombres.has(sinTildes(x.nombre))).sort((a, b) => sinTildes(a.nombre).localeCompare(sinTildes(b.nombre))) : [];
    const quien = esc(va.nombre || 'este jugador');
    const uno = (dato, nombre, dibujo) => `<button type="button" class="colores-uno fv-uno" ${dato} data-clave="${esc(sinTildes(nombre))}">${dibujo}<span>${esc(nombre)}</span></button>`;
    const seguir = () => {
        cerrarHoja();
        cargarVideo(app, edicionDe(edId));
    };
    let ocupado = false;
    abrirHoja(app, {
        armar: () => ({
            titulo: `¿Quién va en lugar de ${va.nombre || 'este jugador'}?`,
            cuerpo: `<p class="hoja-nota">${quien} queda para después. Las marcas que ya hiciste no cambian.</p>
<input type="search" class="pyq-buscar" id="fv-buscar" placeholder="Buscar un jugador" autocomplete="off">
<div class="colores-lista">${siguen.length ? `<h3>Los que siguen en la edición</h3><div class="colores-grilla">${siguen.map((j) => uno(`data-sube="${esc(j.id)}"`, j.nombre || 'Sin nombre', '<img alt="" hidden>')).join('')}</div>` : ''}${otros.length ? `<h3>Sumar uno de tu biblioteca del taller</h3><div class="colores-grilla">${otros.map((x) => uno(`data-suma="${esc(x.id)}"`, x.nombre, '<canvas aria-hidden="true"></canvas>')).join('')}</div>` : ''}</div>
${siguen.length ? `<button type="button" class="ronda-texto" data-saca>Sacar a ${quien} de la edición</button>` : ''}`
        }),
        tocar: async (e) => {
            if (ocupado) return;
            const d = e.target.closest('[data-sube], [data-suma], [data-saca]')?.dataset;
            if (!d) return;
            if (d.saca !== undefined) {
                if (!confirm(`¿Sacar a ${va.nombre || 'este jugador'} de la edición? En el taller queda.`)) return;
                ocupado = true;
                await borrarFoto(claveFoto(edId, va.id)).catch(() => {});
                cambiarEdicion(edId, (x) => (x.jugadores = x.jugadores.filter((j) => j.id !== va.id)));
                return seguir();
            }
            ocupado = true;
            if (d.suma) await sumarDelTaller(edId, otros.filter((x) => x.id === d.suma));
            cambiarEdicion(edId, (x) => {
                const de = d.suma ? x.jugadores.length - 1 : x.jugadores.findIndex((j) => j.id === d.sube);
                if (de > i) x.jugadores.splice(i, 0, ...x.jugadores.splice(de, 1));
            });
            seguir();
        }
    });
    const campo = document.getElementById('fv-buscar');
    const hoja = campo.closest('.hoja');
    hoja.classList.add('hoja-colores');
    fotosDe(edId).then((f) => siguen.forEach((j) => {
        const im = hoja.querySelector(`[data-sube="${CSS.escape(j.id)}"] img`), src = f.get(claveFoto(edId, j.id));
        if (im && src) {
            im.src = src;
            im.hidden = false;
        }
    }));
    for (const b of hoja.querySelectorAll('[data-suma]')) pintarMiniDelTaller(b.querySelector('canvas'), b.dataset.suma);
    campo.oninput = () => {
        for (const b of hoja.querySelectorAll('.fv-uno')) b.hidden = !b.dataset.clave.includes(sinTildes(campo.value));
    };
    if (matchMedia('(pointer: fine)').matches) campo.focus();
}
async function cargarVideo(app, ed) {
    const hash = location.hash;
    const fotos = await fotosDe(ed.id).catch(() => new Map());
    await prepararFlechas(ed.id).catch(() => {});
    if (location.hash !== hash) return; // se fue mientras cargaban las gráficas
    const base = rondaDe(edicionDe(ed.id) ?? ed, fotos);
    const lista = base.jugadores.slice(1).map((j, k) => ({ nombre: j.nombre, detalle: `Duelo ${k + 1}`, foto: j.foto }));
    return abrirCargarVideo(app, {
        juego: 'duelos',
        rotulo: ROTULO,
        volver: { texto: ed.nombre, hash: `#/duelos/${ed.id}` },
        lista,
        cara: (j) => j.foto ?? '',
        queAparece: 'el de la derecha',
        botones: [{ cat: 'i', texto: 'EL DE LA IZQUIERDA', color: '#6CB4EE', tecla: '1' }, { cat: 'd', texto: 'EL DE LA DERECHA', color: '#FFB020', tecla: '2' }],
        termina: true,
        tablero: { ancho: 1920, alto: 1080 },
        textos: {
            bajada: 'Para un video que ya grabaste. Lo mirás con los duelos al lado y, en cada uno, cuando el hincha elige, tocás a cuál eligió: el de la izquierda o el de la derecha. Después lo ajustás en Rondas y armás el video.',
            nota: 'Son los duelos en orden: en cada uno entra por la derecha el que sigue en la lista.',
            paso1: 'Cuando el hincha elige, tocá a cuál eligió; si termina antes, TERMINÓ',
            sola: (k) => (k === 0 ? 'Aparece solo, antes de la primera respuesta (A: cuando vos quieras)' : 'Entra solo, cuando se va el anterior (A: cuando vos quieras)'),
            marcada: (t) => `Entra en ${t}`
        },
        presentacion: {
            pueden: base.jugadores.slice(2).map(({ id, nombre, foto }) => ({ id, nombre, foto })),
            normal: listaPresentacionDuelos(base),
            entran: (r) => presentacionDuelos(r).ids.length,
            desde: (r) => presentacionDuelos(r).desde,
            limite: (r) => limitesPresentacionDuelos(r)[1]
        },
        cambiar: (k) => cambiarElQueVa(app, ed.id, k + 1),
        preparar: (r) => prepararDuelos(r),
        dibujar: (c, t, r) => dibujarDuelosCancha(c, t, r, r.aciertos),
        // Las elecciones, como las de la cancha. Mientras falta alguna, la que sigue queda sin marcar (1e9), así se ve el
        // duelo que va. El A del primero es cuándo aparece todo (la presentación, si hay).
        ronda: ({ n, aciertos, final, marcados = {}, presentacion = null }) => {
            const entra = (k) => (k > 0 && Number.isFinite(marcados[k]) ? { aparece: marcados[k] } : {});
            const marcas = aciertos.map((a) => ({ k: a.k, cat: a.tipo === 'd' ? 1 : 0, toque: a.toque, momento: a.momento, movido: false, ...entra(a.k) }));
            if (marcas.length < n) marcas.push({ k: marcas.length, cat: 0, toque: 1e9, momento: 1e9, movido: false, ...entra(marcas.length) });
            const r = { ...base, desde: Number.isFinite(marcados[0]) ? marcados[0] : null, ...(presentacion ? { presentacion } : {}) };
            r.aciertos = conMomentos(r, marcas);
            const marcadas = r.aciertos.filter((x) => x.momento < 1e8);
            const todos = marcadas.length === lista.length;
            r.fin = todos ? Math.max(final, finCompleto(r, marcadas)) : final < 1e8 ? final : Infinity;
            return r;
        }
    });
}

