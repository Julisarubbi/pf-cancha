// La base de la pantalla de Rondas (js/rondas-pantalla.js): su estado y las piezas chicas que usan todas sus partes.
//
// La pantalla se partió el 25/12/2026 (PF: «hacelo el 9 completo»; había llegado a 2700 líneas en un solo archivo). Cada parte
// (js/rondas-*.js) importa de acá y de las partes de más abajo, nunca de la pantalla ni de una parte de más arriba: lo que necesita
// de más arriba lo pide por `pantalla`, el registro. El estado de la ronda abierta es `m` (null: no hay); lo pone la pantalla, con
// ponerEstado, y las partes lo leen y le cambian lo de adentro.

import { borrarRonda, recordarEncuadreDe } from './rondas.js';
import { juegoDe } from './juegos-ronda.js';
import { borrarPista } from './sonidos.js';

// Lo que una parte le pide a las de más arriba (a otra parte o a la pantalla). Cada archivo anota acá, al cargarse, las funciones suyas
// que piden los de abajo; se usan recién cuando la pantalla está andando.
export const pantalla = {};

export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
export const iconoPlay = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>';
export const iconoPausa = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor"/></svg>';
export const iconoBajar = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>';
export const iconoCompartir = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M5 12v7.5h14V12"/></svg>';
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
export const ESTADOS = { 'sin-marcar': 'Sin marcar', marcada: 'Marcada', video: 'Video hecho' };
// Si al escuchar suenan los efectos (el «correcto» y los demás). Se pueden callar para oír bien dónde dice el
// nombre; queda elegido en este celular. En el video y en la pista de efectos van siempre.
export const CLAVE_EFECTOS = 'pfc:rondas:efectos';
export const conEfectosAlEscuchar = () => {
    try {
        return localStorage.getItem(CLAVE_EFECTOS) !== 'no';
    } catch {
        return true;
    }
};
export const iconoParlante = (si) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/>${si ? '<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}</svg>`;
const dos = (x) => String(x).padStart(2, '0');
export const seg = (x) => `${(Math.round(x * 10) / 10).toFixed(1).replace('.', ',')} s`;
export const CELESTE = '#75aadb';
export function dia(fecha) {
    const d = new Date(fecha);
    const hoy = new Date();
    const ayer = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 1);
    if (d.toDateString() === hoy.toDateString()) return 'Hoy';
    if (d.toDateString() === ayer.toDateString()) return 'Ayer';
    return `${DIAS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
}
export const hora = (fecha) => `${dos(new Date(fecha).getHours())}:${dos(new Date(fecha).getMinutes())}`;
export const reloj = (s) => `${Math.floor(s / 60)}:${dos(Math.round(s) % 60)}`;
export function sello(fecha) {
    const d = new Date(fecha);
    return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}-${dos(d.getHours())}${dos(d.getMinutes())}${dos(d.getSeconds())}`;
}
// Hasta dónde va el video y qué sonidos lleva: lo dice cada juego (js/juegos-ronda.js).
export const duracionDeRonda = (r) => juegoDe(r).duracion(r);
export const eventosDelVideo = (r) => juegoDe(r).eventos(r);
export const ANTES = 1.5; // al elegir un acierto, el cursor queda 1,5 s antes de su marca (Espacio escucha cómo llega)
export const CUADRO = 1 / 60;
// El video limpio arranca en `inicio` (en los formatos con fondo magenta, un segundo antes de la presentación).
export const inicioDe = (r) => juegoDe(r).inicio?.(r) ?? 0;
export const largoDelVideo = (r) => Math.round((duracionDeRonda(r) - inicioDe(r)) * 10) / 10;
// Borra una ronda del todo: la ronda, su audio y su pista en «Pistas de efectos». No queda nada de ella en el
// celular (lo que se haya bajado o compartido, en Fotos o Archivos, queda donde se guardó).
export async function borrarDelTodo(r) {
    await borrarRonda(r.id);
    borrarPista({ id: r.pista, fecha: r.fecha });
}
export let m = null;
export const ponerEstado = (x) => (m = x);
// Abre un paso (una pestaña). Queda abierta mientras se está en la ronda.
export function abrirTab(id) {
    if (!m || !document.getElementById(`tab-${id}`)) return;
    m.tab = id;
    for (const b of document.querySelectorAll('.ronda-tab')) {
        const si = b.dataset.tab === id;
        b.classList.toggle('activo', si);
        b.setAttribute('aria-selected', String(si));
    }
    for (const x of document.querySelectorAll('.ronda-panel')) x.hidden = x.id !== `panel-${id}`;
    if (id === 'respuestas') verElegida();
}
// Lo que se lee en cada pestaña: cuántas respuestas, si falta alguna gráfica, cómo va el video.
export function notasDeTabs() {
    if (!m) return;
    const poner = (id, texto, clase = '') => {
        const x = document.getElementById(`tab-nota-${id}`);
        if (!x) return;
        x.textContent = texto;
        x.className = clase;
    };
    const faltan = faltanDe(m.ronda).length;
    poner('respuestas', String(m.ronda.aciertos.length));
    poner('ajustes', faltan ? `falta${faltan === 1 ? '' : 'n'} ${faltan}` : '', 'aviso');
    poner('video', m.armando ? `${Math.round((m.avance ?? 0) * 100)} %` : m.video ? 'listo' : '');
}
const minis = new Map(); // src → la chica (o null mientras se achica)
function achicarMini(src, escudo) {
    minis.set(src, null);
    const img = new Image();
    img.onload = () => {
        const L = 96, c = document.createElement('canvas');
        c.width = c.height = L;
        const e = (escudo ? Math.min : Math.max)(L / img.naturalWidth, L / img.naturalHeight);
        const w = img.naturalWidth * e, h = img.naturalHeight * e;
        c.getContext('2d').drawImage(img, (L - w) / 2, escudo ? (L - h) / 2 : 0, w, h);
        try {
            minis.set(src, c.toDataURL('image/png'));
        } catch {
            minis.set(src, src);
        }
        for (const x of document.querySelectorAll('img[data-mini]')) if (m?.misMinis?.[x.dataset.mini] === src) x.src = minis.get(src);
    };
    img.src = src;
}
export function htmlMini(src, nombre, { escudo = false, clase = '', letra = '' } = {}) {
    if (!src) return `<span class="ronda-mini-cara letra ${clase}">${esc(letra || String(nombre ?? '?').trim().slice(0, 1).toUpperCase())}</span>`;
    if (!minis.has(src)) achicarMini(src, escudo);
    m.misMinis ??= [];
    let n = m.misMinis.indexOf(src);
    if (n < 0) n = m.misMinis.push(src) - 1;
    return `<span class="ronda-mini-cara${escudo ? ' escudo' : ''} ${clase}"><img data-mini="${n}"${minis.get(src) ? ` src="${minis.get(src)}"` : ''} alt=""></span>`;
}
// «45 % · faltan unos 2 minutos», mientras se arma el video.
export function textoFalta(x) {
    const por = `${Math.round((x.avance ?? 0) * 100)} %`;
    if (!x.falta) return `${por} · calculando cuánto falta…`;
    const s = x.falta.segundos;
    const cuanto = s < 20 ? 'faltan unos segundos' : s < 60 ? 'falta menos de un minuto' : s < 90 ? 'falta más o menos un minuto' : `faltan unos ${Math.round(s / 60)} minutos`;
    return `${por} · ${cuanto}`;
}
// Mueve la marca del acierto elegido. Con `oir`, la hace sonar ahí mismo.
// Cada juego dice entre qué momentos puede ir una marca (en la carrera, mientras está su carrera).
export function enLimites(a, t) {
    const [desde, hasta] = juegoDe(m.ronda).limites(m.ronda, a);
    return Math.max(0, desde, Math.min(hasta, Math.round(t * 100) / 100));
}
// Dónde queda el cursor al elegir una respuesta: un poco antes, pero con lo suyo ya en el tablero (si no, se veía el
// duelo o el escudo anterior).
export function antesDe(k) {
    const r = m.ronda, a = r.aciertos[k];
    if (!a) return 0;
    const ex = extrasDe(juegoDe(r)).find((x) => x.que === 'aparece' && x.tiene(r, k));
    const entra = ex ? ex.tiempo(r, k) : NaN;
    const t = a.momento - ANTES;
    return Math.max(0, Number.isFinite(entra) && entra < a.momento ? Math.min(a.momento - 0.1, Math.max(t, entra + 0.7)) : t);
}
const SE_DESHACE = ['aciertos', 'presentacion', 'desde', 'cuadros', 'entra', 'fin', 'jugadores', 'flecha', 'flechas', 'placa', 'placas', 'escala', 'posY', 'woosh', 'filas', 'wooshCrece', 'transicion', 'tonos', 'carteles', 'ordenar', 'promedio', 'repasos', 'consigna', 'cierra', 'banco', 'zoom', 'carreras', 'marco', 'bandera', 'fondo', 'fondoAcerto', 'opacidad', 'encuadre',
    // Lo que se trae de la edición (o de los datos de la app) después de grabar.
    'equipos', 'duelos', 'items', 'titulo', 'partido', 'otros', 'colores', 'escudos', 'club', 'lista', 'estilo', 'estadio', 'pais', 'propio', 'porFila', 'max', 'meta', 'parejas', 'texto', 'tituloK', 'tituloY', 'bolas', 'puestos', 'consignas',
    // «5, 4, 3, 2, 1»: cuándo dice cada número y cuándo se van.
    'cuenta', 'salen'];
export const comoEsta = (r) => Object.fromEntries(SE_DESHACE.map((k) => [k, k === 'aciertos' ? r.aciertos.map((a) => ({ ...a })) : Array.isArray(r[k]) ? [...r[k]] : r[k]]));
const mismaLista = (a, b) => a.length === b.length && a.every((x, k) => x === b[k]);
const mismo = (k, a, b) => (k === 'carteles' ? JSON.stringify(a ?? []) === JSON.stringify(b ?? []) : k === 'aciertos' ? a.length === b.length && a.every((x, i) => JSON.stringify(x) === JSON.stringify(b[i])) : Array.isArray(a) && Array.isArray(b) ? mismaLista(a, b) : (a ?? null) === (b ?? null));
export function olvidarPasos() {
    m.pasos = [];
    m.pasosAdelante = [];
    m.anotado = comoEsta(m.ronda);
    pintarPasos();
}
export function anotar() {
    if (!m || m.modo === 'marcar') return; // marcando todas, es un solo paso: se anota al terminar
    const ahora = comoEsta(m.ronda);
    if (SE_DESHACE.every((k) => mismo(k, m.anotado[k], ahora[k]))) return;
    m.pasos.push(m.anotado);
    if (m.pasos.length > 60) m.pasos.shift();
    m.pasosAdelante = [];
    m.anotado = ahora;
    pintarPasos();
}
export function pintarPasos() {
    const b = document.getElementById('ronda-deshacer');
    if (b) b.disabled = !m?.pasos.length;
}
// La onda de cerca va del toque 3 segundos para atrás hasta 0,8 después (más, si la marca quedó afuera).
// La onda de cerca: alrededor de la marca elegida (y de cuándo aparece su escudo, en los juegos que lo usan). Queda
// quieta mientras se trabaja; la ruedita o el cursor la corren.
export function ventanaCerca() {
    if (m.ventana) return m.ventana;
    const a = m.ronda.aciertos[m.sel];
    const marcas = extrasQueTiene(m.ronda, m.sel).map((x) => x.tiempo(m.ronda, m.sel)).filter(Number.isFinite);
    const toque = m.ronda.origen === 'video' ? a.momento : a.toque;
    m.ventana = [Math.max(-0.2, Math.min(toque - 3, a.momento - 2.5, ...marcas.map((t) => t - 0.6))), Math.max(toque + 0.8, a.momento + 1.5, ...marcas.map((t) => t + 0.8))];
    // Con la lupa puesta, el mismo zoom para todas, con la marca adentro.
    if (m.lupa) m.ventana = [a.momento - m.lupa * 0.6, a.momento + m.lupa * 0.4];
    return m.ventana;
}
export const sePuedeMover = () => m && !m.armando && m.modo !== 'marcar' && m.ronda.aciertos.length;
// Las marcas de más de cada respuesta, en los juegos que las usan: cuándo aparece su escudo (Grande, Mediano, Chico) o
// cuándo crece y cuándo vuelve a su lugar (la grilla). Se arrastran en la onda de cerca y se eligen en la caja de la
// respuesta.
export function extrasDe(juego) {
    if (juego.extras) return juego.extras;
    if (!juego.aparece) return [];
    return [{ que: 'aparece', rotulo: 'Aparece', ...juego.aparece, solo: () => 'solo, medio segundo después de la respuesta anterior', aca: 'Que aparezca en el cursor', volver: 'Que aparezca solo' }];
}
export const extrasQueTiene = (r, k) => extrasDe(juegoDe(r)).filter((x) => x.tiene(r, k));
// La elegida, a la vista en su lista (en compu, que se recorre sola; en el celular no se mueve la página).
export function verElegida() {
    const der = document.querySelector('.ronda-der > .ronda-panel:not([hidden])'), x = document.querySelector('.ronda-resp.activo');
    if (!der || !x || !der.contains(x) || getComputedStyle(der).overflowY !== 'auto') return;
    const a = der.getBoundingClientRect(), b = x.getBoundingClientRect();
    if (b.top < a.top) der.scrollTop -= a.top - b.top + 8;
    else if (b.bottom > a.bottom) der.scrollTop += Math.min(b.bottom - a.bottom + 8, b.top - a.top - 8);
}
export const botonLed = '<button class="ronda-chico ronda-led" data-accion="cartel" title="El cartel de MAPAFUT.COM, en el cursor (L)"><i></i><span>Sale el cartel LED acá</span> <kbd>L</kbd></button>';
export function pintarLed() {
    const C = juegoDe(m.ronda).carteles;
    if (!C) return;
    const puesto = Boolean(C.esta(m.ronda.carteles, m.t)), dice = puesto ? 'Se va el cartel LED acá' : 'Sale el cartel LED acá';
    for (const b of document.querySelectorAll('.ronda-led')) {
        const texto = b.querySelector('span');
        if (texto.textContent === dice) continue; // mientras suena, se mira en cada cuadro
        texto.textContent = dice;
        b.classList.toggle('prendido', puesto);
    }
}
export const guardarEncuadreUsado = () => recordarEncuadre(m.ronda);
export function recordarEncuadre(r) {
    if (juegoDe(r).encuadre?.normal) return; // el de ¿Se va o se queda? es suyo: no cambia el de los demás formatos
    if (!juegoDe(r).encuadreComun) return recordarEncuadreDe(r.juego, r); // cada juego, el suyo; los de js/categorias.js comparten el último que se usó
    try {
        localStorage.setItem('pfc:categorias:encuadre', JSON.stringify({ escala: r.escala ?? 1, posY: r.posY ?? 0 }));
    } catch {
        /* queda solo en la ronda */
    }
}
// La opción que tiene puesta una respuesta: su `cat`, o lo que diga el juego (los que cambian otra cosa).
export const elegidaDe = (juego, r, a) => (juego.opcionDe ? juego.opcionDe(r, a) : a.cat);
export const faltanDe = (r) => {
    try {
        return juegoDe(r).faltan?.(r) ?? [];
    } catch {
        return [];
    }
};
