// «¿Quién es más grande?» (PF, 24/12/2026): parejas de escudos, todas a la vista, y el hincha dice en cada una cuál es más grande. El
// dibujo y las cuentas, en js/parejas-video.js. Es un formato aparte, con su motor completo.
//
// Direcciones: #/parejas (las ediciones) · #/parejas/<edición> (las parejas en orden y el título, con la vista previa) ·
// #/parejas/<edición>/jugar (el juego, con el celular acostado) · #/parejas/<edición>/video (cargar un video ya grabado:
// js/cargar-video.js).
//
// Se guarda en este celular: las ediciones (pfc:parejas:ediciones: [{ id, nombre, parejas: [{ id, a, b }] como se ven, de arriba a
// abajo, con la imagen de cada uno, orden ('final', 'arriba' o los ids en el orden elegido a mano), titulo, texto, fecha }]) y las parejas que se fueron armando (pfc:parejas:usadas: [[a, b]], la última primero), que se ofrecen
// para sumarlas con un toque (PF: «que vaya tomando a medida que uno va armando»). Cada hincha queda como ronda (juego 'parejas').

import { TEXTO, TITULOS, MAX_PAREJAS, prepararParejas, dibujarParejasCancha, dibujarParejasVideo, VISTA_PAREJAS, conMomentos, finCompleto, PRIMERA, ENTRE, ORDENES, ordenDe, dibujarOrden, marcarPareja, TITULO_A_MANO, tituloEn, parejaEn } from './parejas-video.js';
import { ESCUDOS_PF } from './escudos-pf.js';
import { BANDERAS } from './banderas.js';
import { elegirColoresDe } from './colores-de.js';
import { arrastrarFilas } from './graficas-edicion.js';
import { mostrarMarca } from './marca.js';
import { htmlFichas, fichaSonidos, fichaMicrofono, abrirAjusteComun, abrirHoja } from './ajustes.js';
import { sonar, deshacerSonido, empezarPista, anotarResultado, pistaActual, archivoDePista, inicioDePista, puedeCompartir, soloEnviar, compartirArchivo, bajarArchivo } from './sonidos.js';
import { soloSiSeMueve } from './pantalla.js';
import { htmlIndicador, conMicrofono, prenderMicrofono, apagarMicrofono, empezarRondaMicrofono, terminarRondaMicrofono, audioEntre, ADELANTO } from './limpio.js';
import { guardarRonda, conEncuadre, comprimirAudio, nombreNuevo } from './rondas.js';
import { registrarEnPapelera, aLaPapelera, avisarBorrado, recuperarItem, DIAS_EN_PAPELERA } from './papelera.js';
import { abrirCargarVideo, salirDeCargarVideo } from './cargar-video.js';
import { htmlSinEdiciones } from './sin-ediciones.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const icono = (d, n = 20, g = 2.4) => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const flecha = icono('<path d="M19 12H5M11 6l-6 6 6 6"/>');
const seguir = icono('<path d="M9 6l6 6-6 6"/>');
const iconoVolver = icono('<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/>', 22);
const iconoFin = icono('<path d="M5 4v16M5 4h11l-2 4 2 4H5"/>', 24, 2.6);
const iconoOtro = icono('<path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/>', 24, 2.6);
const iconoBajar = icono('<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>', 24, 2.6);
const iconoCompartir = icono('<path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M5 12v7.5h14V12"/>', 24, 2.6);
const iconoOnda = icono('<path d="M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2"/>', 22);
const iconoSacar = icono('<path d="M6 6l12 12M18 6L6 18"/>', 18);

const TITULO = '¿Quién es más grande?';
const ROTULO = '¿QUIÉN ES MÁS GRANDE?';
const BAJADA = 'Las parejas de escudos están todas a la vista, bien repartidas. El hincha dice en cada una cuál es más grande: el elegido crece y el otro queda en gris.';

// ---------- Los escudos ----------
const srcDe = (carpeta, nombre) => encodeURI(`escudos-pf/${carpeta}/${nombre}.webp`);
const EXISTEN = new Set([...Object.entries(ESCUDOS_PF).flatMap(([c, ns]) => ns.map((n) => srcDe(c, n))), ...BANDERAS.map((n) => encodeURI(`banderas/${n}.webp`))]);
export const nombreDe = (src) => decodeURI(String(src ?? '')).split('/').at(-1).replace(/\.webp$/, '').toLocaleUpperCase('es');
// Los clásicos de siempre (los que nombró PF) y otros más, para sumar con un toque.
const pares = (lista) => lista.map((x) => x.map(([c, n]) => srcDe(c, n))).filter((x) => x.every((s) => EXISTEN.has(s)));
const A = 'Argentina';
const DE_SIEMPRE = pares([
    [[A, 'BOCA JUNIORS'], [A, 'RIVER']], [[A, 'RACING CLUB'], [A, 'INDEPENDIENTE']], [['Italia', 'INTER'], ['Italia', 'MILAN']],
    [['Uruguay', 'NACIONAL'], ['Uruguay', 'PEÑAROL']], [['Chile', 'COLO COLO'], ['Chile', 'Universidad DE CHILE']], [[A, 'NEWELL´S'], [A, 'ROSARIO CENTRAL']]
]);
const OTROS = pares([
    [['España', 'REAL MADRID'], ['España', 'BARCELONA']], [['México', 'CHIVAS'], ['México', 'AMÉRICA']], [['Inglaterra', 'MANCHESTER UNITED'], ['Inglaterra', 'LIVERPOOL']],
    [['Brasil', 'CORINTHIANS'], ['Brasil', 'PALMEIRAS']], [['Colombia', 'Atlético Nacional'], ['Colombia', 'MILLONARIOS']], [['Francia', 'PSG'], ['Francia', 'OLYMPIQUE MARSELLA']],
    [['España', 'SEVILLA'], ['España', 'REAL BETIS']], [[A, 'SAN LORENZO'], [A, 'HURACÁN']], [[A, 'ESTUDIANTES (LP)'], [A, 'GIMNASIA (LP)']], [['Inglaterra', 'MANCHESTER UNITED'], ['Inglaterra', 'MANCHESTER CITY']]
]);

// ---------- Lo guardado ----------
const CLAVE = 'pfc:parejas:ediciones', CLAVE_USADAS = 'pfc:parejas:usadas', MAX_USADAS = 60;
const nuevoId = (letra) => `${letra}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const texto = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
export function edicionLimpia(ed) {
    if (!ed || typeof ed.id !== 'string') return null;
    const vistos = new Set();
    return {
        id: ed.id,
        nombre: texto(ed.nombre, 60) || TITULO,
        parejas: (Array.isArray(ed.parejas) ? ed.parejas : [])
            .filter((p) => p && typeof p.id === 'string' && EXISTEN.has(p.a) && EXISTEN.has(p.b) && !vistos.has(p.id) && vistos.add(p.id))
            .map(({ id, a, b }) => ({ id: id.slice(0, 40), a, b })).slice(0, MAX_PAREJAS),
        orden: Array.isArray(ed.orden) ? ed.orden.filter((x, i, a) => vistos.has(x) && a.indexOf(x) === i) : ed.orden === 'arriba' ? 'arriba' : 'final',
        titulo: TITULOS.some(([k]) => k === ed.titulo) ? ed.titulo : 'chico',
        texto: texto(ed.texto, 34),
        ...Object.fromEntries(Object.entries(TITULO_A_MANO).flatMap(([k, L]) => (Number.isFinite(ed[k]) ? [[k, Math.max(L.min, Math.min(L.max, ed[k]))]] : []))),
        fecha: Number(ed.fecha) || Date.now()
    };
}
const leer = (clave) => {
    try {
        const v = JSON.parse(localStorage.getItem(clave));
        return Array.isArray(v) ? v : [];
    } catch {
        return [];
    }
};
const ediciones = () => leer(CLAVE).map(edicionLimpia).filter(Boolean);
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
    const lista = ediciones(), ed = lista.find((e) => e.id === id);
    if (!ed) return null;
    cambio(ed);
    guardarEdiciones(lista.map((e) => (e.id === id ? edicionLimpia(ed) : e)));
    return edicionDe(id);
}
const misma = (x, y) => (x[0] === y[0] && x[1] === y[1]) || (x[0] === y[1] && x[1] === y[0]);
const usadas = () => leer(CLAVE_USADAS).filter((x) => Array.isArray(x) && x.length === 2 && x.every((s) => EXISTEN.has(s)));
function recordarPareja(par) {
    try {
        localStorage.setItem(CLAVE_USADAS, JSON.stringify([par, ...usadas().filter((x) => !misma(x, par))].slice(0, MAX_USADAS)));
    } catch {
        /* sin lugar: no se recuerda */
    }
}
// Las que se ofrecen: primero las que ya se armaron, después los clásicos; sin las que ya están.
function sugeridas(ed) {
    const out = [];
    for (const x of [...usadas(), ...DE_SIEMPRE, ...OTROS]) if (!out.some((y) => misma(x, y)) && !ed.parejas.some((p) => misma(x, [p.a, p.b]))) out.push(x);
    return out;
}
const faltanDeSiempre = (ed) => DE_SIEMPRE.filter((x) => !ed.parejas.some((p) => misma(x, [p.a, p.b])));
const listo = (ed) => ed.parejas.length >= 1;
// El orden, en lugares (las elegidas a mano se guardan por su id: siguen a la pareja si cambia de lugar).
const lugaresDe = (ed) => ordenDe(ed.parejas.length, Array.isArray(ed.orden) ? ed.orden.map((id) => ed.parejas.findIndex((p) => p.id === id)) : ed.orden);
function rondaDe(ed) {
    return { juego: 'parejas', edicion: ed.id, nombreEdicion: ed.nombre, parejas: ed.parejas.map(({ id, a, b }) => ({ id, a, b })), orden: lugaresDe(ed), titulo: ed.titulo, texto: ed.texto, tituloK: ed.tituloK ?? 1, tituloY: ed.tituloY ?? 0, aciertos: [], entra: 0, fin: Infinity };
}
// Lo que se cambió en la edición, para una ronda ya grabada (el orden no: ya se preguntaron): el título y, por su id, los escudos de cada pareja. null: ya no está.
export async function aspectoDeEdicion(r) {
    const ed = edicionDe(r.edicion);
    if (!ed) return null;
    return { titulo: ed.titulo, texto: ed.texto, tituloK: ed.tituloK ?? 1, tituloY: ed.tituloY ?? 0, parejas: r.parejas.map((p) => { const n = ed.parejas.find((x) => x.id === p.id); return n ? { id: n.id, a: n.a, b: n.b } : p; }) };
}

// ---------- La papelera ----------
registrarEnPapelera('parejas', {
    rotulo: () => `Edición de ${TITULO}`,
    recuperar: async (it) => {
        const ed = edicionLimpia(it.ed);
        if (!ed) return 'No se pudo recuperar.';
        if (edicionDe(ed.id)) return 'Ya hay una edición con ese nombre.';
        return guardarEdiciones([...ediciones(), ed]) ? '' : 'No hay lugar en el celular.';
    },
    borrar: async () => {}
});
function borrarEdicion(ed) {
    const item = aLaPapelera({ tipo: 'parejas', nombre: ed.nombre, ed });
    guardarEdiciones(ediciones().filter((e) => e.id !== ed.id));
    return item;
}

// ---------- Las pantallas ----------
export function pantallaParejas(app, partes) {
    salirDeParejas();
    const [, id, que] = partes;
    if (!id) return pantallaEdiciones(app);
    const ed = edicionDe(decodeURIComponent(id));
    if (!ed) return (location.hash = '#/parejas');
    if (que === 'jugar') return listo(ed) ? jugar(app, ed) : (location.hash = `#/parejas/${ed.id}`);
    if (que === 'video') return listo(ed) ? cargarVideo(app, ed) : (location.hash = `#/parejas/${ed.id}`);
    return pantallaEdicion(app, ed);
}
function pantallaEdiciones(app) {
    const lista = ediciones().sort((a, b) => b.fecha - a.fecha);
    const tarjetas = lista.map((ed) => `<a class="formacion-club pyq-tarjeta" href="#/parejas/${ed.id}">
  <span class="censo-caras">${ed.parejas.slice(0, 1).flatMap((p) => [p.a, p.b]).map((s) => `<img src="${esc(s)}" alt="">`).join('')}</span>
  <span><b>${esc(ed.nombre)}</b><small>${ed.parejas.length ? `${ed.parejas.length} ${ed.parejas.length === 1 ? 'pareja' : 'parejas'}` : 'Sin parejas'}</small></span>${seguir}
</a>`).join('');
    app.innerHTML = `
<section class="pagina formacion-pagina lista-ancha">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="paso" style="margin:0">${ROTULO}</p></div>
  <h1 class="titulo">${TITULO}</h1>
  <p class="bajada">${esc(BAJADA)}</p>
  <div class="formacion-lista">${tarjetas || htmlSinEdiciones('parejas')}</div>
  <button class="boton pyq-nueva" data-nueva>+ Nueva edición</button>
</section>`;
    app.onchange = app.oninput = null;
    app.onclick = (e) => {
        if (!e.target.closest('[data-nueva]')) return;
        const ed = edicionLimpia({ id: nuevoId('p'), nombre: `Edición ${ediciones().length + 1}`, fecha: Date.now() });
        if (guardarEdiciones([...ediciones(), ed])) location.hash = `#/parejas/${ed.id}`;
    };
}

// ---------- Una edición ----------
// Cada dispositivo, con lo suyo (PF, 24/12/2026: «amoldemos cada uno para su dispositivo»):
//   - En la compu, la lista de parejas de un lado y la vista previa siempre a la vista del otro; se acomodan arrastrando, en la lista o en
//     la misma vista previa.
//   - En el celular no va la lista: la vista previa es el editor. Se toca una pareja y se abre lo que se le puede hacer.
let vistaEstado = 'orden'; // la vista previa: 'orden' (con los números), 'comienzo', 'juego' o 'final'
let todasLasSugeridas = false;
let soltarVista = null; // al irse, la vista previa deja de escuchar el mouse
function pantallaEdicion(app, ed0) {
    let turno = 0;
    let eligiendo = false; // «Lo elijo yo»: se están tocando en orden
    let moviendo = null; // la pareja (su id) que se está por cambiar de lugar
    let pintado = null; // lo último que se dibujó en la vista previa, para volver a dibujarlo con un marco
    const conMouse = matchMedia('(pointer: fine)').matches;
    const cambiar = (cambio) => cambiarEdicion(ed0.id, cambio);
    const intercambiar = (i, k) => cambiar((ed) => {
        if (ed.parejas[i] && ed.parejas[k]) [ed.parejas[i], ed.parejas[k]] = [ed.parejas[k], ed.parejas[i]];
    });
    const pintar = () => {
        const ed = edicionDe(ed0.id);
        if (!ed) return (location.hash = '#/parejas');
        const n = ed.parejas.length, lleno = n >= MAX_PAREJAS, faltan = faltanDeSiempre(ed), ofrece = sugeridas(ed), van = todasLasSugeridas ? ofrece : ofrece.slice(0, 9), O = lugaresDe(ed), aMano = Array.isArray(ed.orden);
        if (eligiendo && (!aMano || ed.orden.length >= n)) eligiendo = false;
        if (moviendo && !ed.parejas.some((p) => p.id === moviendo)) moviendo = null;
        const cara = (p, l) => `<button type="button" class="parejas-cara" data-cambia="${esc(p.id)}" data-lado="${l}" title="Cambiar ${esc(nombreDe(p[l]))}"><img src="${esc(p[l])}" alt=""><span>${esc(nombreDe(p[l]))}</span></button>`;
        const fila = (p, i) => `<div class="duelos-fila parejas-fila" data-fila="${esc(p.id)}">
  <span class="duelos-num" data-agarrar="${i}" draggable="${conMouse}"${conMouse ? ' title="Arrastralo para cambiarla de lugar"' : ''}>${O.indexOf(i) + 1}</span>
  ${cara(p, 'a')}<button type="button" class="chip parejas-gira" data-gira="${esc(p.id)}" aria-label="Cambiarlos de lado" title="Cambiarlos de lado">⇄</button>${cara(p, 'b')}
  <button class="chip parejas-gira" data-quitar="${esc(p.id)}" aria-label="Sacar" title="Sacar">${iconoSacar}</button>
</div>`;
        const aviso = moviendo ? `Tocá la pareja con la que la querés cambiar. <button type="button" class="ronda-texto" data-cancelar>Cancelar</button>`
            : eligiendo ? `Tocá las parejas en orden: ahora va la <b>${ed.orden.length + 1}</b>. Las que no toques van después. <button type="button" class="ronda-texto" data-orden-listo>Listo</button>`
            : aMano ? 'Está como la elegiste. <button type="button" class="ronda-texto" data-orden-cero>Elegirlo de nuevo</button>' : '';
        app.innerHTML = `
<section class="pagina formacion-pagina pyq-pagina duelos-pagina edicion-ancha">
  <div class="arriba"><a class="volver" href="#/parejas">${flecha} Ediciones</a><p class="paso" style="margin:0">${ROTULO}</p></div>
  <div class="duelos-cuerpo parejas-cuerpo">
  <label class="cat-campo pyq-nombre duelos-nom"><span>Nombre de la edición</span><input type="text" id="parejas-nombre" value="${esc(ed.nombre)}" maxlength="60"></label>
  <div class="duelos-ve parejas-ve">
  <canvas class="formacion-vista pyq-vista parada" id="parejas-vista" width="${VISTA_PAREJAS.ancho}" height="${VISTA_PAREJAS.alto}" aria-label="Vista previa"></canvas>
  <div class="parejas-control">
  <p class="cat-bloque-nota parejas-ayuda${moviendo || eligiendo ? ' ya' : ''}">${moviendo || eligiendo ? aviso : n ? (conMouse ? 'Arrastrá una pareja para cambiarla de lugar, o hacé clic para editarla. El título también se arrastra.' : 'Tocá una pareja para cambiarla, moverla o sacarla.') : 'Así va a quedar. Sumá la primera acá abajo.'}</p>
  <div class="parejas-grupo"><span>Ver</span><div class="filtros">${[['orden', 'El orden'], ['comienzo', 'Al empezar'], ['juego', 'Al elegir'], ['final', 'Al terminar']].map(([v, t]) => `<button class="chip${vistaEstado === v ? ' activo' : ''}" data-vista="${v}">${t}</button>`).join('')}</div></div>
  ${n > 1 ? `<div class="parejas-grupo"><span>En qué orden las preguntás</span><div class="filtros">${ORDENES.map(([k, t]) => `<button type="button" class="chip${(aMano ? 'mano' : ed.orden) === k ? ' activo' : ''}" data-orden="${k}">${t}</button>`).join('')}</div></div>` : ''}
  ${aviso && !moviendo && !eligiendo ? `<p class="cat-bloque-nota parejas-aviso">${aviso}</p>` : ''}
  </div>
  </div>
  <div class="cat-bloques duelos-uno">
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>1</span>Las parejas</h2></div>
      <div class="parejas-lista"><p class="cat-bloque-nota">Las primeras de la lista son las de arriba; el número es el orden en que las preguntás. Para cambiar un escudo, hacé clic en él.</p>
      <div class="duelos-lista">${ed.parejas.map(fila).join('') || '<p class="cat-bloque-nota">Todavía no hay ninguna.</p>'}</div></div>
      <div class="duelos-sumar"><button class="boton gris" data-sumar${lleno ? ' disabled' : ''}>+ Armar una pareja</button>${faltan.length ? `<button class="boton gris" data-siempre${lleno ? ' disabled' : ''}>+ Los clásicos de siempre</button>` : ''}</div>
      ${lleno ? `<p class="cat-bloque-nota">Entran ${MAX_PAREJAS} como mucho.</p>` : ofrece.length ? `<p class="cat-bloque-nota parejas-rotulo">Para sumar con un ${conMouse ? 'clic' : 'toque'}${usadas().length ? ': las que ya armaste y otros clásicos' : ''}</p>
      <div class="parejas-ofrece">${van.map((x) => `<button type="button" class="parejas-par" data-par="${esc(JSON.stringify(x))}" aria-label="Sumar ${esc(nombreDe(x[0]))} y ${esc(nombreDe(x[1]))}" title="${esc(nombreDe(x[0]))} · ${esc(nombreDe(x[1]))}"><img src="${esc(x[0])}" alt="" loading="lazy"><img src="${esc(x[1])}" alt="" loading="lazy"></button>`).join('')}${ofrece.length > van.length ? '<button type="button" class="chip" data-mas>Ver más</button>' : ''}</div>` : ''}
    </section>
  </div>
  <div class="cat-bloques duelos-otros">
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>2</span>El título</h2></div>
      <div class="filtros">${TITULOS.map(([k, t]) => `<button type="button" class="chip${ed.titulo === k ? ' activo' : ''}" data-titulo="${k}">${t}</button>`).join('')}</div>
      ${ed.titulo === 'no' ? '' : `<label class="cat-campo"><span>Lo que dice</span><input type="text" id="parejas-texto" value="${esc(ed.texto)}" placeholder="${esc(TEXTO)}" maxlength="34"></label>
      <div class="parejas-barras">
        <label class="cam-barra"><span>Tamaño <b id="parejas-titulo-tam">${Math.round((ed.tituloK ?? 1) * 100)} %</b></span><input type="range" data-barra-titulo="tituloK" min="${TITULO_A_MANO.tituloK.min}" max="${TITULO_A_MANO.tituloK.max}" step="0.01" value="${ed.tituloK ?? 1}"></label>
        <label class="cam-barra"><span>Altura</span><input type="range" data-barra-titulo="tituloY" min="${TITULO_A_MANO.tituloY.min}" max="${TITULO_A_MANO.tituloY.max}" step="2" value="${ed.tituloY ?? 0}"></label>
      </div>
      ${(ed.tituloK ?? 1) !== 1 || ed.tituloY ? '<button type="button" class="ronda-texto" data-titulo-cero>Volver a como viene</button>' : ''}`}
    </section>
    <section class="cat-bloque"><button class="ronda-texto" data-borrar>Borrar esta edición</button></section>
  </div>
  </div>
</section>
<div class="barra-abajo"><div class="barra-tanda">
  ${htmlFichas([fichaSonidos(), fichaMicrofono()])}
  <div class="barra-fila">
    <p class="contador"><b>${n}</b><br>${n === 1 ? 'pareja' : 'parejas'}</p>
    <a class="boton gris${listo(ed) ? '' : ' apagado'}" href="#/parejas/${ed.id}/video">Cargar video</a>
    <a class="boton${listo(ed) ? '' : ' apagado'}" href="#/parejas/${ed.id}/jugar" data-jugar>A jugar</a>
  </div>
</div></div>`;
        pintarVista();
    };
    const pintarVista = async () => {
        const yo = ++turno, lienzo = document.getElementById('parejas-vista'), ed = edicionDe(ed0.id);
        if (!lienzo || !ed) return;
        const r = rondaDe(ed.parejas.length ? ed : { ...ed, parejas: DE_SIEMPRE.map(([a, b], i) => ({ id: `m${i}`, a, b })) });
        const n = r.parejas.length, van = vistaEstado === 'final' ? n : vistaEstado === 'juego' ? Math.min(n, Math.max(1, Math.ceil(n / 3))) : 0;
        r.aciertos = conMomentos(r, r.orden.slice(0, van).map((k, i) => ({ k, cat: [0, 1, 1, 0][i % 4], momento: 3 + i })));
        if (van === n) r.fin = finCompleto(r);
        const t = vistaEstado === 'comienzo' ? 1.6 : 3 + n + 4, orden = vistaEstado === 'orden';
        if (orden) r.fin = 0; // ninguna encendida: se ven los números
        await prepararParejas(r);
        if (yo !== turno || !lienzo.isConnected) return;
        // En la vista, los escudos sobre el fondo oscuro de la app.
        pintado = (marcos = [], cambios = null) => {
            Object.assign(r, cambios);
            const c = lienzo.getContext('2d');
            dibujarParejasVideo(c, t, r, r.aciertos, { fondo: false });
            if (orden && ed.parejas.length) dibujarOrden(c, n, r.orden, eligiendo ? ed.orden.length : n);
            for (const [k, punteado] of marcos) marcarPareja(c, n, k, punteado);
        };
        const sale = ed.parejas.findIndex((p) => p.id === moviendo);
        pintado(sale >= 0 ? [[sale]] : []);
        lienzo.style.opacity = ed.parejas.length ? 1 : 0.35;
    };
    pintar();
    arrastrarFilas(app, (de, a) => {
        cambiar((ed) => ed.parejas.splice(a, 0, ...ed.parejas.splice(de, 1)));
        pintar();
    });
    const sumar = (varias) => {
        cambiar((ed) => {
            for (const [a, b] of varias) if (ed.parejas.length < MAX_PAREJAS) ed.parejas.push({ id: nuevoId('q'), a, b });
        });
        pintar();
    };
    const elegirEscudo = (titulo, elegir) => elegirColoresDe(app, { titulo, que: 'club', elegir: (x) => elegir(x.src) });
    const cambiarEscudo = (id, lado) => elegirEscudo('Cambiar el escudo', (src) => {
        const p = cambiar((ed) => ed.parejas.forEach((x) => x.id === id && (x[lado] = src)))?.parejas.find((x) => x.id === id);
        if (p) recordarPareja([p.a, p.b]);
        pintar();
    });
    const girar = (id) => cambiar((ed) => ed.parejas.forEach((x) => x.id === id && ([x.a, x.b] = [x.b, x.a])));
    const sacar = (id) => cambiar((ed) => (ed.parejas = ed.parejas.filter((x) => x.id !== id)));
    // Poner una en otro turno: el orden pasa a ser a mano.
    const alTurno = (id, i) => cambiar((ed) => {
        const ids = lugaresDe(ed).map((k) => ed.parejas[k].id).filter((x) => x !== id);
        ids.splice(Math.max(0, Math.min(ids.length, i)), 0, id);
        ed.orden = ids;
    });
    // Lo que se le puede hacer a una pareja, al tocarla en la vista previa.
    const abrirPareja = (id) => abrirHoja(app, {
        armar: () => {
            const ed = edicionDe(ed0.id), k = ed.parejas.findIndex((p) => p.id === id), p = ed.parejas[k], i = lugaresDe(ed).indexOf(k), n = ed.parejas.length;
            return {
                titulo: 'Esta pareja',
                cuerpo: `<div class="parejas-hoja">
  <div class="parejas-dos"><button type="button" class="parejas-cara" data-h-cambia="a"><img src="${esc(p.a)}" alt=""><span>${esc(nombreDe(p.a))}</span><small>Cambiar</small></button><button type="button" class="chip parejas-gira" data-h="gira" aria-label="Cambiarlos de lado">⇄</button><button type="button" class="parejas-cara" data-h-cambia="b"><img src="${esc(p.b)}" alt=""><span>${esc(nombreDe(p.b))}</span><small>Cambiar</small></button></div>
  ${n > 1 ? `<div class="parejas-turno"><span>Se pregunta</span><button type="button" class="chip" data-h-turno="${i - 1}" aria-label="Antes"${i ? '' : ' disabled'}>−</button><b>${i + 1}<small> de ${n}</small></b><button type="button" class="chip" data-h-turno="${i + 1}" aria-label="Después"${i < n - 1 ? '' : ' disabled'}>+</button></div>
  <div class="parejas-turno dos"><button type="button" class="chip" data-h-turno="0"${i ? '' : ' disabled'}>Que sea la primera</button><button type="button" class="chip" data-h-turno="${n - 1}"${i < n - 1 ? '' : ' disabled'}>Que sea la última</button></div>
  <button type="button" class="boton gris" data-h="mover">Cambiarla de lugar en la pantalla</button>` : ''}
  <button type="button" class="boton gris parejas-sacar" data-h="sacar">Sacar esta pareja</button>
  <button type="button" class="boton" data-cerrar>Listo</button>
</div>`
            };
        },
        tocar: (e) => {
            const d = e.target.closest('button:not([disabled])')?.dataset;
            if (!d) return;
            if (d.hCambia) return void cambiarEscudo(id, d.hCambia);
            if (d.hTurno !== undefined) return alTurno(id, Number(d.hTurno)), (vistaEstado = 'orden'), 'pintar';
            if (d.h === 'gira') return girar(id), 'pintar';
            if (d.h === 'mover') return (moviendo = id), 'cerrar';
            if (d.h === 'sacar') return sacar(id), 'cerrar';
        },
        alCerrar: pintar
    });
    // La vista previa: tocar una pareja o, con el mouse, arrastrarla hasta otra para cambiarlas de lugar.
    const enVista = (e) => {
        const lienzo = document.getElementById('parejas-vista'), n = edicionDe(ed0.id)?.parejas.length;
        if (!lienzo || !n) return -1;
        const q = lienzo.getBoundingClientRect();
        return parejaEn(n, (e.clientX - q.left) / q.width, (e.clientY - q.top) / q.height);
    };
    // Si el mouse está sobre el título, en la vista previa.
    const sobreElTitulo = (e) => {
        const lienzo = document.getElementById('parejas-vista'), ed = edicionDe(ed0.id), T = lienzo && ed?.parejas.length ? tituloEn(rondaDe(ed)) : null;
        if (!T) return false;
        const q = lienzo.getBoundingClientRect(), x = (e.clientX - q.left) / q.width, y = (e.clientY - q.top) / q.height;
        return Math.abs(y - T.y) < T.alto * 0.6 && x > 0.14 && x < 0.86;
    };
    const alturaTitulo = (y) => Math.round(Math.max(TITULO_A_MANO.tituloY.min, Math.min(TITULO_A_MANO.tituloY.max, y)));
    let lleva = null, recienSoltada = false;
    app.onpointerdown = (e) => {
        recienSoltada = false;
        lleva = e.target.id === 'parejas-vista' && e.pointerType === 'mouse' && e.button === 0 && !eligiendo && !moviendo ? { k: enVista(e), x: e.clientX, y: e.clientY, va: false } : null;
        if (lleva && lleva.k < 0 && sobreElTitulo(e)) lleva.titulo = edicionDe(ed0.id).tituloY ?? 0;
        if (lleva?.k >= 0 || lleva?.titulo !== undefined) e.target.setPointerCapture(e.pointerId);
        else lleva = null;
    };
    soltarVista = () => {
        app.onpointerdown = app.onpointermove = app.onpointerup = app.onpointercancel = null;
        soltarVista = null;
    };
    app.onpointermove = (e) => {
        if (e.target.id !== 'parejas-vista') return;
        if (!lleva) return void (e.pointerType === 'mouse' && (e.target.style.cursor = enVista(e) >= 0 ? (eligiendo || moviendo ? 'pointer' : 'grab') : sobreElTitulo(e) ? 'ns-resize' : 'default'));
        if (!lleva.va && Math.hypot(e.clientX - lleva.x, e.clientY - lleva.y) < 6) return;
        lleva.va = true;
        if (lleva.titulo !== undefined) {
            lleva.queda = alturaTitulo(lleva.titulo - ((e.clientY - lleva.y) / e.target.getBoundingClientRect().height) * VISTA_PAREJAS.alto);
            return pintado?.([], { tituloY: lleva.queda });
        }
        e.target.style.cursor = 'grabbing';
        const k = enVista(e);
        pintado?.([[lleva.k, true], ...(k >= 0 && k !== lleva.k ? [[k]] : [])]);
    };
    app.onpointerup = app.onpointercancel = (e) => {
        const L = lleva;
        lleva = null;
        if (!L?.va) return;
        recienSoltada = true;
        if (L.titulo !== undefined) {
            if (e.type === 'pointerup') cambiar((ed) => (ed.tituloY = L.queda));
            return pintar();
        }
        const k = e.type === 'pointerup' ? enVista(e) : -1;
        if (k >= 0 && k !== L.k) intercambiar(L.k, k);
        pintar();
    };
    app.onclick = async (e) => {
        if (e.target.id === 'parejas-vista') {
            if (recienSoltada) return void (recienSoltada = false);
            const ed = edicionDe(ed0.id), k = enVista(e), id = ed?.parejas[k]?.id;
            if (!id) return;
            if (moviendo) {
                intercambiar(ed.parejas.findIndex((p) => p.id === moviendo), k);
                moviendo = null;
                return pintar();
            }
            if (eligiendo) {
                vistaEstado = 'orden';
                cambiar((x) => (x.orden = x.orden.includes(id) ? x.orden.filter((y) => y !== id) : [...x.orden, id]));
                return pintar();
            }
            return abrirPareja(id);
        }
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
            for (const x of document.querySelectorAll('[data-vista]')) x.classList.toggle('activo', x === b);
            return pintarVista();
        }
        if (d.sumar !== undefined) return elegirEscudo('El de la izquierda', (a) => elegirEscudo(`${nombreDe(a)} contra…`, (z) => {
            recordarPareja([a, z]);
            sumar([[a, z]]);
        }));
        if (d.siempre !== undefined) return sumar(faltanDeSiempre(edicionDe(ed0.id)));
        if (d.par) return sumar([JSON.parse(d.par)]);
        if (d.mas !== undefined) {
            todasLasSugeridas = true;
            return pintar();
        }
        if (d.cambia) return cambiarEscudo(d.cambia, d.lado);
        if (d.gira) return girar(d.gira), pintar();
        if (d.quitar) return sacar(d.quitar), pintar();
        if (d.cancelar !== undefined) return (moviendo = null), pintar();
        if (d.ordenListo !== undefined) {
            // Las que no se tocaron quedan después, como se ven.
            eligiendo = false;
            cambiar((ed) => (ed.orden = ed.orden.length ? lugaresDe(ed).map((k) => ed.parejas[k].id) : 'arriba'));
            return pintar();
        }
        if (d.orden || d.ordenCero !== undefined) {
            vistaEstado = 'orden';
            moviendo = null;
            eligiendo = d.ordenCero !== undefined || d.orden === 'mano';
            cambiar((ed) => (ed.orden = eligiendo ? [] : d.orden));
            pintar();
            if (eligiendo && !conMouse) document.getElementById('parejas-vista')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
            return;
        }
        if (d.tituloCero !== undefined) {
            cambiar((ed) => {
                delete ed.tituloK;
                delete ed.tituloY;
            });
            return pintar();
        }
        if (d.titulo) {
            cambiar((ed) => (ed.titulo = d.titulo));
            if (vistaEstado === 'orden') vistaEstado = 'comienzo';
            return pintar();
        }
        if (d.borrar !== undefined) {
            const ed = edicionDe(ed0.id);
            if (!confirm(`¿Borrar la edición «${ed.nombre}»? Va a la papelera: la podés recuperar durante ${DIAS_EN_PAPELERA} días. Las rondas que ya jugaste quedan.`)) return;
            const item = borrarEdicion(ed);
            location.hash = '#/parejas';
            avisarBorrado(`Se borró «${ed.nombre}»`, async () => {
                await recuperarItem(item.id);
                if (location.hash === '#/parejas') pantallaEdiciones(app);
            });
        }
    };
    let luego = 0;
    app.oninput = (e) => {
        if (e.target.id === 'parejas-nombre') cambiar((ed) => (ed.nombre = e.target.value));
        const barra = e.target.dataset.barraTitulo;
        if (barra) {
            const v = Number(e.target.value);
            cambiar((ed) => (ed[barra] = v));
            if (barra === 'tituloK') document.getElementById('parejas-titulo-tam').textContent = `${Math.round(v * 100)} %`;
            return void pintado?.([], { [barra]: v });
        }
        if (e.target.id !== 'parejas-texto') return;
        cambiar((ed) => (ed.texto = e.target.value));
        clearTimeout(luego);
        luego = setTimeout(pintarVista, 200);
    };
    // Al soltar la barra: aparece (o se va) «Volver a como viene».
    app.onchange = (e) => e.target.dataset.barraTitulo && pintar();
}

// ---------- El juego (acostado) ----------
let juego = null;
let guardando = 0;
function apagarSiSeFue() {
    if (!juego && !guardando) apagarMicrofono();
}
export function salirDeParejas() {
    salirDeCargarVideo();
    if (soltarVista) soltarVista();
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
    const g = { ed, base: rondaDe(ed), anota: anotacionNueva(), t0: performance.now(), listo: false, efectos: null };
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
      <canvas class="tablero-vivo" id="tablero-vivo" width="1920" height="1080" aria-label="Las parejas"></canvas>
    </div>
    <div class="costado izq" id="izq"></div>
    <div class="costado der formacion-control pyq-control" id="der"></div>
  </div>
  <div class="girar" id="girar">
    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M2 8a9 9 0 0 1 2-3.5M22 16a9 9 0 0 1-2 3.5"/></svg>
    <p>Girá el celular</p>
    <small>Este juego se graba con el celular acostado.</small>
    <a href="#/parejas/${ed.id}">Volver a la edición</a>
  </div>
</div>`;
    app.onclick = tocar;
    addEventListener('resize', acomodar);
    visualViewport?.addEventListener('resize', acomodar);
    acomodar();
    empezarPista('parejas');
    mostrarMarca();
    pintarCostados();
    prepararParejas(g.base).catch(() => {}).then(() => {
        if (juego !== g) return;
        g.listo = true;
        g.t0 = performance.now();
        pintarCostados();
    });
    const mueve = soloSiSeMueve(4); // la batería: quieto, casi no se dibuja
    const cuadro = () => {
        if (juego !== g) return;
        g.cuadro = requestAnimationFrame(cuadro);
        const lienzo = document.getElementById('tablero-vivo');
        if (!g.listo || !lienzo) return;
        const r = rondaViva(g), t = (performance.now() - g.t0) / 1000;
        if (mueve(t, r)) dibujarParejasCancha(lienzo.getContext('2d'), t, r, r.aciertos);
    };
    g.cuadro = requestAnimationFrame(cuadro);
}
function acomodar() {
    const lienzo = document.getElementById('lienzo-h'), girar = document.getElementById('girar');
    if (!juego || !lienzo) return;
    const W = visualViewport?.width ?? innerWidth, H = visualViewport?.height ?? innerHeight, parado = H > W;
    girar.hidden = !parado;
    lienzo.style.visibility = parado ? 'hidden' : 'visible';
    const s = Math.min(W / 844, H / 390);
    lienzo.style.transform = `translate(${(W - 844 * s) / 2}px, ${(H - 390 * s) / 2}px) scale(${s})`;
}
// La ronda «en vivo»: lo elegido hasta ahora, en segundos desde que arrancó.
function rondaViva(g) {
    const s = (h) => (h - g.t0) / 1000;
    return { ...g.base, aciertos: conMomentos(g.base, g.anota.elegidos.map((x) => ({ k: x.k, cat: x.cat, momento: s(x.hora) }))), fin: g.anota.fin ? s(g.anota.fin) : Infinity };
}
function tocar(e) {
    const g = juego;
    if (!g) return;
    const accion = e.target.closest('[data-accion]')?.dataset.accion, fin = Boolean(g.anota.fin), n = g.base.parejas.length;
    if (accion === 'elegir' && !fin && g.listo) {
        // Ni antes de que se vea todo, ni dos veces por un doble toque.
        const ahora = performance.now(), antes = g.anota.elegidos.at(-1)?.hora ?? g.t0;
        if (ahora - antes < (g.anota.elegidos.length ? ENTRE : PRIMERA) * 1000) return;
        g.anota.elegidos.push({ k: g.base.orden[g.anota.elegidos.length], cat: Number(e.target.closest('[data-cat]').dataset.cat), hora: ahora });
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
        empezarPista('parejas');
        mostrarMarca();
        Object.assign(g, { anota: anotacionNueva(), t0: performance.now(), efectos: null });
        return pintarCostados();
    }
    if (accion === 'bajar' || accion === 'compartir') {
        const archivo = g.efectos?.archivo;
        if (archivo) accion === 'bajar' ? bajarArchivo(archivo) : compartirArchivo(archivo);
    }
}
function terminar(g, completo) {
    const r = rondaViva(g);
    g.anota.fin = completo ? g.t0 + finCompleto(r) * 1000 : performance.now();
    anotarResultado(`${g.anota.elegidos.length} de ${g.base.parejas.length} parejas`);
    guardarLaRonda(g);
    prepararPista(g);
}
// A la izquierda: volver y, al final, MARCAR y la pista de efectos. A la derecha, los dos escudos de la pareja que va, IGUALES, VOLVER y
// TERMINAR; al final, OTRO HINCHA.
function pintarCostados() {
    const g = juego;
    if (!g) return;
    const fin = Boolean(g.anota.fin), ef = g.efectos, ronda = g.anota.ronda, n = g.base.parejas.length, k = g.anota.elegidos.length;
    const marcar = ronda?.estado === 'guardada' ? `<a class="grande marcar" href="#/rondas/${encodeURIComponent(ronda.id)}">${iconoOnda}MARCAR<small>Y VIDEO</small></a>`
        : ronda?.estado === 'guardando' ? `<button class="grande marcar" disabled>${iconoOnda}<small>GUARDANDO</small></button>` : '';
    const izq = fin
        ? marcar + (ef?.archivo
            ? `<p class="club-corto">EFECTOS</p>${soloEnviar(ef.archivo) ? '' : `<button class="grande efectos" data-accion="bajar">${iconoBajar}BAJAR</button>`}${puedeCompartir(ef.archivo) ? `<button class="grande efectos" data-accion="compartir">${iconoCompartir}ENVIAR</button>` : ''}`
            : '<span class="relleno"></span>')
        : '<span class="relleno"></span>';
    document.getElementById('izq').innerHTML = `
<a class="cuadrado" href="#/parejas/${g.ed.id}" aria-label="Volver a la edición">${flecha}</a>
<p class="tanteo bien">${k}/${n}</p>${conMicrofono() ? htmlIndicador() : ''}${izq}`;
    const p = g.base.parejas[g.base.orden[k]], no = g.listo ? '' : ' disabled';
    const boton = (cat, src) => `<button class="pyq-elegir duelos-elegir" data-accion="elegir" data-cat="${cat}"${no}><img src="${esc(src)}" alt=""><span><b>${esc(nombreDe(src))}</b></span></button>`;
    document.getElementById('der').innerHTML = fin
        ? `<p class="formacion-cuenta"><b>${k} DE ${n}</b></p><span class="relleno"></span><div class="formacion-botones"><button class="grande si" data-accion="otro">${iconoOtro}OTRO HINCHA</button></div>`
        : `<p class="formacion-cuenta"><b>PAREJA ${Math.min(k + 1, n)}/${n}</b></p>${boton(0, p.a)}${boton(1, p.b)}<button class="pyq-a-otro" data-accion="elegir" data-cat="2"${no}>IGUALES</button><div class="formacion-botones pyq-botones"><button class="grande volver" data-accion="volver"${k ? '' : ' disabled'}>${iconoVolver}VOLVER</button><button class="grande sigue" data-accion="terminar"${no}>${iconoFin}TERMINAR</button></div>`;
}
function guardarLaRonda(g) {
    const a = g.anota;
    if (a.ronda) return;
    const inicio = inicioDePista(), seg = (h) => Math.round(h - inicio) / 1000, p = pistaActual(), fecha = p?.fecha ?? Date.now();
    const base = { ...g.base, entra: Math.max(0, seg(g.t0)) };
    // Cada elección, cuando el hincha lo dijo: el toque, menos lo que tarda el dedo.
    const aciertos = conMomentos(base, a.elegidos.map((x) => ({ k: x.k, cat: x.cat, toque: seg(x.hora), momento: seg(x.hora) - ADELANTO, movido: false })));
    const fin = aciertos.length === base.parejas.length ? finCompleto(base, aciertos) : Math.max(seg(a.fin), (aciertos.at(-1)?.momento ?? 0) + 0.1);
    const eventos = (p?.eventos ?? []).map((e) => ({ ...e })), esta = { estado: 'guardando' };
    a.ronda = esta;
    guardando += 1;
    const finHora = a.fin;
    setTimeout(async () => {
        const audio = conMicrofono() ? audioEntre(inicio - 4000, finHora + 4500) : null;
        if (!juego || juego.anota === a) terminarRondaMicrofono();
        guardando -= 1;
        apagarSiSeFue();
        const ronda = { ...base, id: `parejas-${fecha}`, fecha, pista: p?.id ?? null, nombre: await nombreNuevo(fecha), aciertos, fin, eventos, video: false };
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
// La pantalla de js/cargar-video.js, con las parejas en orden: en cada una se toca el que dijo (1, el de la izquierda; 2, el de la
// derecha; 3, iguales). Con A se marca cuándo se enciende, también la primera: están todas puestas desde el comienzo.
function cargarVideo(app, ed) {
    const base = rondaDe(ed);
    const O = base.orden, lista = O.map((q, k) => ({ q, nombre: `${nombreDe(base.parejas[q].a)} · ${nombreDe(base.parejas[q].b)}`, nombres: [nombreDe(base.parejas[q].a), nombreDe(base.parejas[q].b)], b: base.parejas[q].b, detalle: `Pareja ${k + 1}`, a: base.parejas[q].a }));
    return abrirCargarVideo(app, {
        juego: 'parejas',
        rotulo: ROTULO,
        volver: { texto: ed.nombre, hash: `#/parejas/${ed.id}` },
        lista,
        cara: () => '', // los dos escudos van en los botones
        clase: 'fv-parejas',
        // En los botones, los dos de la pareja que va.
        enBoton: (j, cat) => ({ i: { texto: j.nombres[0], img: j.a }, d: { texto: j.nombres[1], img: j.b } })[cat],
        queAparece: 'la pareja',
        aparece: { boton: 'SE ENCIENDE', marca: 'se enciende' },
        botones: [
            { cat: 'i', texto: 'EL DE LA IZQUIERDA', color: '#6CB4EE', tecla: '1', letra: '#0a0f0c' },
            { cat: 'd', texto: 'EL DE LA DERECHA', color: '#FFB020', tecla: '2', letra: '#0a0f0c' },
            { cat: 'n', texto: 'IGUALES', color: '#C9D2CC', tecla: '3', letra: '#0a0f0c' }
        ],
        termina: true,
        tablero: { ancho: 1920, alto: 1080 },
        textos: {
            bajada: 'Para un video que ya grabaste. Lo mirás con las parejas al lado y, en cada una, cuando el hincha dice cuál es más grande, tocás ese. Después lo ajustás en Rondas y armás el video.',
            nota: 'Son las parejas en el orden que elegiste en la edición. La que va está encendida.',
            paso1: 'Tocá al que dijo, cuando lo dice',
            sola: () => 'Se enciende sola (A: cuando la nombra)',
            marcada: (t) => `Se enciende en ${t}`
        },
        preparar: (r) => prepararParejas(r),
        dibujar: (c, t, r) => dibujarParejasCancha(c, t, r, r.aciertos),
        // Mientras falta alguna, la que sigue queda sin marcar (1e9), así se ve encendida.
        ronda: ({ n, aciertos, final, marcados = {} }) => {
            const pide = (k) => (Number.isFinite(marcados[k]) ? { aparece: marcados[k] } : {});
            const marcas = aciertos.map((a) => ({ k: O[a.k], cat: ['i', 'd', 'n'].indexOf(a.tipo), toque: a.toque, momento: a.momento, movido: false, ...pide(a.k) }));
            if (marcas.length < n) marcas.push({ k: O[marcas.length], cat: 0, toque: 1e9, momento: 1e9, movido: false, espera: !marcas.length, ...pide(marcas.length) });
            const r = { ...base, entra: 0 }; // están todas desde el primer cuadro del video
            r.aciertos = conMomentos(r, marcas);
            const van = r.aciertos.filter((x) => x.momento < 1e8);
            // Con todas contestadas, la ola va enseguida, salvo que se haya marcado TERMINÓ en otro momento (sin marcarlo, la pantalla pasa el
            // de la última más 3 s).
            const ultima = van.at(-1)?.momento ?? 0, solo = final - ultima > 2.99 && final - ultima < 3.01;
            r.fin = van.length === lista.length ? (final < 1e8 && !solo ? Math.max(final, ultima + 0.1) : finCompleto(r, van)) : final < 1e8 ? final : Infinity;
            return r;
        }
    });
}
