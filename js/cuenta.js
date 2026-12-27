// «5, 4, 3, 2, 1» (PF, 24/12/2026): la pirámide de 15 círculos, con una consigna por fila. El dibujo y las cuentas, en
// js/cuenta-video.js. Es un formato aparte, con su motor completo. Se marca sobre un video ya grabado o se juega en la cancha.
//
// Direcciones: #/cuenta (las ediciones) · #/cuenta/<edición> (los círculos de cada fila y la gráfica de cada respuesta, con la vista
// previa) · #/cuenta/<edición>/taller (sumar varias gráficas de la biblioteca del taller) · #/cuenta/<edición>/video (cargar el video:
// js/cargar-video.js, con su propio panel) · #/cuenta/<edición>/jugar (el juego, con el celular acostado).
//
// Se guarda en este celular: las ediciones (pfc:cuenta:ediciones: [{ id, nombre, filas: [5, de abajo a arriba: cómo es el círculo de la
// fila], consignas: [5: lo que se dice en cada fila, que sale solo como subtítulo], solos: { <lugar>: el círculo de un lugar que no va como su fila }, jugadores: [{ id, k (el lugar, de 0 a 14, en el orden en que
// se llenan), nombre, taller? (de quién es, en la biblioteca), src? (un escudo o una bandera de la app), aro? (su foto no trae aro: va con
// el de la fila) }], fecha }]) y, en el almacén de fotos, la gráfica de cada respuesta (cuenta:<edición>:<id>) y las imágenes propias de
// los círculos (cuenta:<edición>:fila<f> y cuenta:<edición>:bola<k>). Cada video queda como ronda (juego 'cuenta').

import { FILAS, PUESTOS, filaDe, primeroDe, BOLA_NORMAL, bolaLimpia, puestoLimpio, esDeLaApp, prepararCuenta, dibujarCuentaVideo, dibujarCuentaCancha, VISTA_CUENTA, conMomentos, finCompleto, marcarLugares, dibujarOrden, lugarEn, pintarMuestra } from './cuenta-video.js';
import { elegirColoresDe, coloresDeImagen } from './colores-de.js';
import { DIBUJOS_ARO, EQUIPOS_ARO, aroLimpio, dibujoDeColores } from './dibujos-aro.js';
import { pantallasDeGraficas, graficaDeArchivo } from './graficas-edicion.js';
import { jugadoresDelTaller, pintarMiniDelTaller, graficaDelTaller, circuloDeArchivo, ajustadosDesdeJuego } from './taller.js';
import { guardarFoto, borrarFoto, moverFoto, fotosQueEmpiezan } from './rondas.js';
import { abrirHoja, htmlFichas, fichaSonidos, fichaMicrofono, abrirAjusteComun } from './ajustes.js';
import { mostrarMarca } from './marca.js';
import { sonar, deshacerSonido, empezarPista, anotarResultado, pistaActual, archivoDePista, inicioDePista, puedeCompartir, soloEnviar, compartirArchivo, bajarArchivo } from './sonidos.js';
import { soloSiSeMueve } from './pantalla.js';
import { htmlIndicador, conMicrofono, prenderMicrofono, apagarMicrofono, empezarRondaMicrofono, terminarRondaMicrofono, audioEntre, ADELANTO } from './limpio.js';
import { guardarRonda, conEncuadre, comprimirAudio, nombreNuevo } from './rondas.js';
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
const iconoPlay = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>';

const TITULO = '5, 4, 3, 2, 1';
// Para mostrar cómo se escribe la consigna de cada fila.
const EJEMPLOS = ['Cinco jugadores que…', 'Cuatro estadios donde…', 'Tres que jugaron en…', 'Dos técnicos que…', 'Un jugador que…'];
const ROTULO = '5, 4, 3, 2, 1';
const BAJADA = 'Una pirámide de 15 círculos: 5 abajo y 1 arriba. Cada fila tiene su consigna (cinco jugadores de…, cuatro estadios…) y cada respuesta llena un círculo con su gráfica. Se marca sobre un video ya grabado, o se juega en la cancha.';

// ---------- Lo guardado ----------
const CLAVE = 'pfc:cuenta:ediciones';
const HEX = /^#[0-9a-f]{6}$/i;
const claveFoto = (ed, j) => `cuenta:${ed}:${j}`;
const prefijoFotos = (ed) => `cuenta:${ed}:`;
const nuevoId = (letra) => `${letra}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const texto = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const MAX_CONSIGNA = 90;
// El círculo, como se guarda en la edición: el del motor (bolaLimpia) sin la imagen propia, que va al almacén de fotos, y con `de`: el
// club o la bandera de donde salió, para decirlo y para pasar de sus colores a su escudo.
function fondoLimpio(b) {
    if (b?.tipo === 'foto') return { tipo: 'foto', ...(b.logo ? { logo: true } : {}), color: HEX.test(b.color ?? '') ? b.color.toUpperCase() : '#FFFFFF' };
    const x = bolaLimpia(b);
    if (!x) return null;
    const de = b.de && typeof b.de.nombre === 'string' && esDeLaApp(b.de.src) ? { nombre: b.de.nombre.slice(0, 40), src: b.de.src } : null;
    return de ? { ...x, de } : x;
}
function jugadoresLimpios(lista) {
    const libres = new Set(Array.from({ length: PUESTOS }, (_, k) => k)), ids = new Set(), van = [], sinLugar = [];
    for (const j of Array.isArray(lista) ? lista : []) {
        if (!j || typeof j.id !== 'string' || ids.has(j.id)) continue;
        ids.add(j.id);
        const x = { id: j.id.slice(0, 40), nombre: texto(j.nombre, 30), ...(typeof j.taller === 'string' ? { taller: j.taller.slice(0, 40) } : {}), ...(esDeLaApp(j.src) ? { src: j.src } : j.aro ? { aro: true } : {}) };
        if (Number.isInteger(j.k) && libres.has(j.k)) {
            libres.delete(j.k);
            van.push({ ...x, k: j.k });
        } else sinLugar.push(x);
    }
    // Los que llegan sin lugar (los que se suman de a varios desde el taller) van a los primeros libres, en orden.
    for (const x of sinLugar) {
        const k = Math.min(...libres);
        if (!Number.isFinite(k)) break;
        libres.delete(k);
        van.push({ ...x, k });
    }
    return van.sort((a, b) => a.k - b.k);
}
export function edicionLimpia(ed) {
    if (!ed || typeof ed.id !== 'string') return null;
    return {
        id: ed.id,
        nombre: texto(ed.nombre, 60) || TITULO,
        filas: FILAS.map((_, f) => fondoLimpio(ed.filas?.[f]) ?? { ...BOLA_NORMAL }),
        consignas: FILAS.map((_, f) => texto(ed.consignas?.[f], MAX_CONSIGNA)),
        solos: Object.fromEntries(Object.entries(ed.solos && typeof ed.solos === 'object' ? ed.solos : {}).map(([k, b]) => [Number(k), fondoLimpio(b)]).filter(([k, b]) => Number.isInteger(k) && k >= 0 && k < PUESTOS && b)),
        jugadores: jugadoresLimpios(ed.jugadores),
        fecha: Number(ed.fecha) || Date.now()
    };
}
function ediciones() {
    try {
        const v = JSON.parse(localStorage.getItem(CLAVE));
        return (Array.isArray(v) ? v : []).map(edicionLimpia).filter(Boolean);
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
    const lista = ediciones(), ed = lista.find((e) => e.id === id);
    if (!ed) return null;
    cambio(ed);
    guardarEdiciones(lista.map((e) => (e.id === id ? edicionLimpia(ed) : e)));
    return edicionDe(id);
}
async function fotosDe(id) {
    const lista = await fotosQueEmpiezan(prefijoFotos(id)).catch(() => []);
    return new Map(lista.map((f) => [f.clave, f.foto]));
}
const jugadorEn = (ed, k) => ed.jugadores.find((j) => j.k === k) ?? null;
const graficaDe = (ed, fotos, k) => {
    const j = jugadorEn(ed, k);
    return j ? j.src ?? fotos.get(claveFoto(ed.id, j.id)) ?? null : null;
};
const conGrafica = (ed, fotos) => Array.from({ length: PUESTOS }, (_, k) => graficaDe(ed, fotos, k)).filter(Boolean).length;
// El círculo de un lugar: el suyo, si va distinto, o el de su fila. { b, clave (dónde está su imagen, si es propia) }.
const fondoDe = (ed, k) => (ed.solos[k] ? { b: ed.solos[k], clave: claveFoto(ed.id, `bola${k}`) } : { b: ed.filas[filaDe(k)], clave: claveFoto(ed.id, `fila${filaDe(k)}`) });
function rondaDe(ed, fotos) {
    // Los de una misma fila comparten el círculo: el motor lo arma una sola vez.
    const hechos = new Map();
    const bola = (k) => {
        const { b, clave } = fondoDe(ed, k);
        if (!hechos.has(clave)) hechos.set(clave, bolaLimpia(b.tipo === 'foto' ? { ...b, foto: fotos.get(clave) } : b) ?? BOLA_NORMAL);
        return hechos.get(clave);
    };
    const puesto = (k) => {
        const j = jugadorEn(ed, k);
        return j ? puestoLimpio({ nombre: j.nombre.trim().toLocaleUpperCase('es'), ...(j.src ? { src: j.src } : { foto: fotos.get(claveFoto(ed.id, j.id)), aro: j.aro }) }) : null;
    };
    return { juego: 'cuenta', edicion: ed.id, nombreEdicion: ed.nombre, bolas: Array.from({ length: PUESTOS }, (_, k) => bola(k)), puestos: Array.from({ length: PUESTOS }, (_, k) => puesto(k)), consignas: ed.consignas.map((x) => x.trim()), cuenta: [], aciertos: [], entra: 0, fin: Infinity };
}
// Lo que se cambió en la edición, para una ronda ya guardada: los círculos, las consignas y la gráfica y el nombre de cada respuesta. null: ya no está.
export async function aspectoDeCuenta(r) {
    const ed = edicionDe(r.edicion);
    if (!ed) return null;
    const { bolas, puestos, consignas } = rondaDe(ed, await fotosDe(ed.id));
    return { bolas, puestos, consignas };
}

// ---------- La papelera ----------
registrarEnPapelera('cuenta', {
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
    const item = aLaPapelera({ tipo: 'cuenta', nombre: ed.nombre, ed });
    guardarEdiciones(ediciones().filter((e) => e.id !== ed.id));
    return item;
}

// ---------- Los círculos: de dónde sale cada diseño ----------
const srcEscudo = (carpeta, nombre) => encodeURI(`escudos-pf/${carpeta}/${nombre}.webp`);
// Los equipos que ya tienen su dibujo armado (los del aro del taller): con sus colores de verdad, no los que salen de leer el escudo.
const DE_EQUIPO = new Map([['Argentina', 'BOCA JUNIORS', 'Boca'], ['Argentina', 'RIVER', 'River'], ['Argentina', 'RACING CLUB', 'Racing'], ['Argentina', 'INDEPENDIENTE', 'Independiente'], ['Argentina', 'SAN LORENZO', 'San Lorenzo'], ['Argentina', 'ROSARIO CENTRAL', 'Central'], ['España', 'REAL MADRID', 'Real Madrid'], ['España', 'BARCELONA', 'Barcelona']]
    .map(([c, n, e]) => [srcEscudo(c, n), EQUIPOS_ARO.find((x) => x.nombre === e)]).filter(([, e]) => e));
const claro = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};
// El color del aro de las respuestas: el primero que no sea casi blanco.
const colorDe = (colores) => colores.find((c) => claro(c) < 0.85) ?? colores[0] ?? '#FFFFFF';
const nombreLindo = (n) => String(n ?? '').toLocaleLowerCase('es').replace(/(^|[\s(.-])\p{L}/gu, (x) => x.toLocaleUpperCase('es'));
const conAro = (aro) => ({ tipo: 'dibujo', aro, color: colorDe(aro.colores) });
function fondoDeClub({ nombre, src, colores }) {
    const { nombre: _, ...aro } = aroLimpio(DE_EQUIPO.get(src) ?? dibujoDeColores(colores) ?? BOLA_NORMAL.aro);
    return { ...conAro(aro), de: { nombre: nombreLindo(nombre), src } };
}
const fondoDeBandera = ({ nombre, src, colores }) => ({ tipo: 'imagen', src, color: colorDe(colores.map((c) => c.hex)), de: { nombre, src } });
const esClub = (b) => Boolean(b.de?.src.startsWith('escudos-pf/'));
// Con qué dibujo queda, al cambiarlo a mano: lo que le hace falta a cada uno para que se vea.
function conDibujo(aro, dibujo) {
    const colores = dibujo === 'uno' ? aro.colores.slice(0, 1) : aro.colores.length > 1 ? aro.colores : [aro.colores[0], '#FFFFFF'];
    const { nombre: _, ...limpio } = aroLimpio({ ...aro, colores, dibujo, cantidad: dibujo === 'bastones' ? 9 : 8, ...(dibujo === 'franjas' && colores.length === 2 ? { franjas: 3 } : { franjas: undefined }) });
    return limpio;
}
function loQueEs(b) {
    if (b.tipo === 'foto') return 'Tu imagen';
    if (b.tipo === 'imagen') return `Bandera de ${b.de?.nombre ?? '…'}`;
    if (b.tipo === 'escudo') return `Escudo de ${b.de?.nombre ?? '…'}`;
    const dibujo = DIBUJOS_ARO.find(([k]) => k === b.aro.dibujo)?.[1] ?? '';
    return b.de ? `Colores de ${b.de.nombre}` : b.aro.dibujo === 'uno' ? 'Un color' : dibujo;
}
// Una imagen subida: { entera (tal cual, en un cuadrado), circulo: si ya es un círculo sin fondo (el PNG de Canva o del taller), suelta: si no
// tiene fondo y no es un círculo (un escudo, un logo) }.
async function mirarSubida(archivo) {
    const entera = await graficaDeArchivo(archivo);
    const im = new Image();
    im.src = entera;
    await im.decode();
    const cv = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), c = cv.getContext('2d', { willReadFrequently: true });
    c.drawImage(im, 0, 0, 64, 64);
    const alfa = (x, y) => c.getImageData(x, y, 1, 1).data[3];
    // Una foto común llega opaca a sus bordes; en una gráfica en círculo, las cuatro esquinas del cuadrado son transparentes y el borde
    // del círculo, opaco todo alrededor.
    const borde = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => alfa(Math.round(32 + 27 * Math.cos((i * Math.PI) / 4)), Math.round(32 + 27 * Math.sin((i * Math.PI) / 4)))).filter((a) => a > 200).length;
    const esquinas = [alfa(3, 3), alfa(60, 3), alfa(3, 60), alfa(60, 60)].filter((a) => a > 60).length;
    return { entera, circulo: !esquinas && borde === 8, suelta: esquinas < 2 && borde < 8 };
}
// La gráfica de una respuesta: el círculo tal cual o, de una foto común, recortada en círculo sola (le falta el aro).
async function graficaSubida(archivo) {
    const x = await mirarSubida(archivo);
    return x.circulo ? { foto: x.entera, aro: false } : { foto: await circuloDeArchivo(archivo), aro: true };
}
// La imagen de un círculo: el círculo tal cual; una suelta (un escudo, un logo), entera sobre la bola blanca; una foto común, recortada.
async function fondoSubido(archivo) {
    const x = await mirarSubida(archivo);
    return x.circulo ? { foto: x.entera } : x.suelta ? { foto: x.entera, logo: true } : { foto: await circuloDeArchivo(archivo) };
}

// ---------- Las pantallas ----------
export function pantallaCuenta(app, partes) {
    salirDeCuenta();
    const [, id, que] = partes;
    if (!id) return pantallaEdiciones(app);
    const ed = edicionDe(decodeURIComponent(id));
    if (!ed) return (location.hash = '#/cuenta');
    if (que === 'video') return cargarVideo(app, ed);
    if (que === 'jugar') return jugar(app, ed);
    if (que === 'taller') return pantallaSumarDelTaller(app, ed);
    return pantallaEdicion(app, ed);
}
let soltar = null; // lo que la pantalla deja de hacer al irse
let modo = 'circulos'; // lo que se edita al tocar la vista previa: 'circulos' (el diseño de cada fila) o 'respuestas' (la gráfica de cada una)
export function salirDeCuenta() {
    salirDeCargarVideo();
    soltar?.();
    soltar = null;
    if (!juego) return;
    cancelAnimationFrame(juego.cuadro ?? 0);
    removeEventListener('resize', acomodar);
    visualViewport?.removeEventListener('resize', acomodar);
    document.body.style.overflow = '';
    juego = null;
    apagarSiSeFue();
}
// Las pantallas de js/graficas-edicion.js: sumar varios de la biblioteca del taller y abrir «Ajustar» con la gráfica de uno.
const { ajustar: ajustarGrafica, sumar: sumarDelTaller, pantallaSumar: pantallaSumarDelTaller } = pantallasDeGraficas({ base: 'cuenta', rotulo: ROTULO, maximo: PUESTOS, edicionDe, cambiarEdicion, claveFoto, fotosDe, nuevoId });
// Desde el taller, «Usar en un juego»: las ediciones que hay, y llevar la tanda a una de ellas (a sus círculos libres, en orden) o, sin
// edición, a una nueva. Devuelve su dirección.
export function edicionesDeCuenta() {
    return ediciones().sort((a, b) => b.fecha - a.fecha).map((ed) => ({ id: ed.id, nombre: ed.nombre, jugadores: ed.jugadores.length }));
}
export async function llevarACuenta(edId, jugadores, alAvanzar) {
    let ed = edId ? edicionDe(edId) : null;
    if (!ed) {
        ed = edicionLimpia({ id: nuevoId('c'), nombre: `Edición ${ediciones().length + 1}`, fecha: Date.now() });
        if (!guardarEdiciones([...ediciones(), ed])) return null;
    }
    const como = (n) => sinTildes(String(n ?? '').slice(0, 30));
    const estan = new Set(ed.jugadores.map((j) => como(j.nombre)));
    await sumarDelTaller(ed.id, jugadores.filter((j) => !estan.has(como(j.nombre))).slice(0, PUESTOS - ed.jugadores.length), alAvanzar);
    modo = 'respuestas';
    return `#/cuenta/${ed.id}`;
}

// La pirámide de una edición, quieta: los círculos con los números, o como queda al final.
async function pintarQuieta(lienzo, ed, fotos, final, sigue = () => true) {
    const r = rondaDe(ed, fotos);
    if (final) {
        r.aciertos = r.puestos.flatMap((p, k) => (p ? [{ k, cat: 0, momento: 0.1 }] : []));
        r.fin = 0.5;
    } else r.cuenta = [0, 0, 0, 0, 0];
    await prepararCuenta(r);
    if (!sigue()) return null;
    dibujarCuentaVideo(lienzo.getContext('2d'), 30, r, r.aciertos, { fondo: false });
    return r;
}
function pantallaEdiciones(app) {
    const lista = ediciones().sort((a, b) => b.fecha - a.fecha);
    const tarjetas = lista.map((ed) => `<a class="formacion-club pyq-tarjeta" href="#/cuenta/${ed.id}">
  <span class="duelos-tarjeta-flecha cuenta-tarjeta"><canvas data-mini="${esc(ed.id)}" width="216" height="216" aria-hidden="true"></canvas></span>
  <span><b>${esc(ed.nombre)}</b><small data-cuantas="${esc(ed.id)}">15 círculos</small></span>${seguir}
</a>`).join('');
    app.innerHTML = `
<section class="pagina formacion-pagina lista-ancha">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="paso" style="margin:0">${ROTULO}</p></div>
  <h1 class="titulo">${TITULO}</h1>
  <p class="bajada">${esc(BAJADA)}</p>
  <div class="formacion-lista">${tarjetas || htmlSinEdiciones('cuenta')}</div>
  <button class="boton pyq-nueva" data-nueva>+ Nueva edición</button>
</section>`;
    for (const ed of lista) {
        fotosDe(ed.id).then(async (fotos) => {
            const n = conGrafica(ed, fotos), nota = app.querySelector(`[data-cuantas="${CSS.escape(ed.id)}"]`), mini = app.querySelector(`[data-mini="${CSS.escape(ed.id)}"]`);
            if (nota) nota.textContent = n ? `${n} de ${PUESTOS} gráficas` : 'Sin gráficas todavía';
            if (!mini) return;
            const grande = Object.assign(document.createElement('canvas'), { width: VISTA_CUENTA.ancho / 2, height: VISTA_CUENTA.alto / 2 });
            await pintarQuieta(grande, ed, fotos, n > 0).catch(() => {});
            if (mini.isConnected) mini.getContext('2d').drawImage(grande, 0, 0, mini.width, mini.height);
        });
    }
    app.onchange = app.oninput = null;
    app.onclick = (e) => {
        if (!e.target.closest('[data-nueva]')) return;
        const ed = edicionLimpia({ id: nuevoId('c'), nombre: `Edición ${ediciones().length + 1}`, fecha: Date.now() });
        if (guardarEdiciones([...ediciones(), ed])) location.hash = `#/cuenta/${ed.id}`;
    };
}

// ---------- Una edición ----------
// Cada dispositivo, con lo suyo (PF, 24/12/2026: «amoldemos cada uno para su dispositivo»):
//   - En la compu, la vista previa siempre a la vista y, al lado, la lista de las cinco filas y la de las quince respuestas, para escribir
//     los nombres de corrido.
//   - En el celular no van las listas: la vista previa es el editor. Se toca un círculo y se abre lo que se le puede hacer.
function pantallaEdicion(app, ed0) {
    let turno = 0, fotos = new Map(), marcados = [], animacion = 0, fuera = false;
    const conMouse = matchMedia('(pointer: fine)').matches;
    const cambiar = (cambio) => cambiarEdicion(ed0.id, cambio);
    const leerFotos = async () => (fotos = await fotosDe(ed0.id));
    const parar = () => {
        cancelAnimationFrame(animacion);
        animacion = 0;
        document.querySelector('[data-ver]')?.classList.remove('activo');
    };
    soltar = () => {
        fuera = true;
        parar();
        turno += 1;
        app.onpointermove = null;
    };
    const miniatura = (k, ed) => {
        const g = graficaDe(ed, fotos, k);
        return g ? `<img src="${esc(g)}" alt="">` : '<span></span>';
    };
    const pintar = () => {
        if (fuera) return; // una hoja que quedó abierta al irse no vuelve a armar esta pantalla
        const ed = edicionDe(ed0.id);
        if (!ed) return (location.hash = '#/cuenta');
        parar();
        const n = conGrafica(ed, fotos), biblioteca = jugadoresDelTaller().length;
        const fila = (f) => `<div class="duelos-fila cuenta-fila">
  <canvas data-muestra-fila="${f}" width="96" height="96" aria-hidden="true"></canvas>
  <span class="cuenta-fila-dice"><b>Fila de ${FILAS[f]}</b><small>${esc(loQueEs(ed.filas[f]))}${Object.keys(ed.solos).some((k) => filaDe(Number(k)) === f) ? ' · con uno distinto' : ''}</small></span>
  <button type="button" class="chip" data-fila="${f}">Cambiar</button>
  <input type="text" class="cuenta-consigna" data-consigna="${f}" value="${esc(ed.consignas[f])}" maxlength="${MAX_CONSIGNA}" placeholder="${esc(EJEMPLOS[f])}" aria-label="La consigna de la fila de ${FILAS[f]}">
</div>`;
        const respuesta = (k) => {
            const j = jugadorEn(ed, k);
            return `<div class="duelos-fila cuenta-resp" data-resp="${k}">
  <span class="duelos-num">${k + 1}</span>
  <button type="button" class="cuenta-mini" data-respuesta="${k}" title="Elegir su gráfica" aria-label="La gráfica de la respuesta ${k + 1}">${miniatura(k, ed)}</button>
  <input type="text" data-nombre="${k}" value="${esc(j?.nombre ?? '')}" maxlength="30" placeholder="Nombre" aria-label="Nombre de la respuesta ${k + 1}">
  <button type="button" class="chip" data-respuesta="${k}">${graficaDe(ed, fotos, k) ? 'Cambiar' : 'Gráfica'}</button>
</div>`;
        };
        const ayuda = modo === 'circulos'
            ? (conMouse ? 'Hacé clic en un círculo para cambiar el diseño de su fila, o el de ese solo.' : 'Tocá un círculo para cambiar el diseño de su fila, o el de ese solo.')
            : (conMouse ? 'Hacé clic en un círculo para ponerle su gráfica y su nombre. El número es el orden en que se llenan.' : 'Tocá un círculo para ponerle su gráfica y su nombre. El número es el orden en que se llenan.');
        app.innerHTML = `
<section class="pagina formacion-pagina pyq-pagina duelos-pagina edicion-ancha">
  <div class="arriba"><a class="volver" href="#/cuenta">${flecha} Ediciones</a><p class="paso" style="margin:0">${ROTULO}</p></div>
  <div class="duelos-cuerpo parejas-cuerpo cuenta-cuerpo">
  <label class="cat-campo pyq-nombre duelos-nom"><span>Nombre de la edición</span><input type="text" id="cuenta-nombre-edicion" value="${esc(ed.nombre)}" maxlength="60"></label>
  <div class="duelos-ve parejas-ve">
  <canvas class="formacion-vista pyq-vista parada" id="cuenta-vista" width="${VISTA_CUENTA.ancho}" height="${VISTA_CUENTA.alto}" aria-label="Vista previa"></canvas>
  <div class="parejas-control">
  <p class="cat-bloque-nota parejas-ayuda">${ayuda}</p>
  <div class="parejas-grupo"><span>Qué editás</span><div class="filtros">${[['circulos', 'Los círculos'], ['respuestas', 'Las respuestas']].map(([v, t]) => `<button type="button" class="chip${modo === v ? ' activo' : ''}" data-modo="${v}">${t}</button>`).join('')}</div></div>
  <div class="parejas-grupo cuenta-acciones">
    <button type="button" class="chip cuenta-ver" data-ver>${iconoPlay} Ver cómo queda</button>
    ${modo === 'respuestas' ? `<a class="chip" href="#/cuenta/${ed.id}/taller">+ Varias del taller</a>` : '<button type="button" class="chip" data-todas>Todas las filas iguales</button>'}
  </div>
  <p class="cat-bloque-nota cuenta-estado" id="cuenta-estado" role="status"></p>
  </div>
  </div>
  <div class="cat-bloques duelos-uno">
    <section class="cat-bloque parejas-lista">
      <div class="cat-bloque-cabeza"><h2><span>1</span>Los círculos de cada fila</h2></div>
      <p class="cat-bloque-nota">Un club, una bandera, un color o una imagen tuya. Abajo de cada una, su consigna: al cortar el video sale sola como subtítulo, cuando empieza la fila.</p>
      <div class="duelos-lista">${FILAS.map((_, f) => fila(f)).join('')}</div>
    </section>
    <section class="cat-bloque parejas-lista">
      <div class="cat-bloque-cabeza"><h2><span>2</span>Las respuestas</h2></div>
      <p class="cat-bloque-nota">En el orden en que las dice. Las gráficas salen de tu biblioteca del taller${biblioteca ? '' : ' (todavía está vacía)'}, o subís una foto, un escudo o una bandera. Las que queden sin gráfica salen con un tilde.</p>
      ${FILAS.map((m, f) => `<p class="cuenta-rotulo">Fila de ${m}</p><div class="duelos-lista">${Array.from({ length: m }, (_, i) => respuesta(primeroDe(f) + i)).join('')}</div>`).join('')}
      <div class="duelos-sumar"><a class="boton gris" href="#/cuenta/${ed.id}/taller">+ Sumar varias del taller</a></div>
    </section>
  </div>
  <div class="cat-bloques duelos-otros">
    <section class="cat-bloque"><button class="ronda-texto" data-borrar>Borrar esta edición</button></section>
  </div>
  </div>
</section>
<div class="barra-abajo"><div class="barra-tanda">
  ${htmlFichas([fichaSonidos(), fichaMicrofono()])}
  <div class="barra-fila">
    <p class="contador"><b>${n}</b><br>de ${PUESTOS} gráficas</p>
    <a class="boton gris" href="#/cuenta/${ed.id}/video">Cargar video</a>
    <a class="boton" href="#/cuenta/${ed.id}/jugar" data-jugar>A jugar</a>
  </div>
</div></div>`;
        for (const cv of app.querySelectorAll('[data-muestra-fila]')) pintarFondo(cv, ed, primeroDe(Number(cv.dataset.muestraFila)), true);
        pintarVista();
    };
    // La muestra de un círculo (o del de su fila).
    const pintarFondo = (cv, ed, k, deFila = false) => {
        const { b, clave } = deFila ? { b: ed.filas[filaDe(k)], clave: claveFoto(ed.id, `fila${filaDe(k)}`) } : fondoDe(ed, k);
        return pintarMuestra(cv, bolaLimpia(b.tipo === 'foto' ? { ...b, foto: fotos.get(clave) } : b) ?? BOLA_NORMAL).catch(() => {});
    };
    const pintarVista = async () => {
        const yo = ++turno, lienzo = document.getElementById('cuenta-vista'), ed = edicionDe(ed0.id);
        if (!lienzo || !ed) return;
        const r = await pintarQuieta(lienzo, ed, fotos, modo === 'respuestas', () => yo === turno && lienzo.isConnected).catch(() => null);
        if (!r || yo !== turno) return;
        const c = lienzo.getContext('2d');
        if (modo === 'respuestas') dibujarOrden(c, Array.from({ length: PUESTOS }, (_, k) => k));
        if (marcados.length) marcarLugares(c, marcados);
    };
    // «Ver cómo queda»: la animación entera, con tiempos de ejemplo.
    const verAnimacion = async () => {
        if (animacion) return parar(), pintarVista();
        const yo = ++turno, lienzo = document.getElementById('cuenta-vista'), ed = edicionDe(ed0.id);
        if (!lienzo || !ed) return;
        const r = rondaDe(ed, fotos);
        r.cuenta = [0.5, 0.75, 1, 1.25, 1.5];
        let t = 2.6;
        r.aciertos = [];
        for (let k = 0; k < PUESTOS; k++) {
            const primera = primeroDe(filaDe(k)) === k;
            if (primera && k) t += 1.2;
            const empieza = t;
            t += primera ? 1.1 : 0.75;
            r.aciertos.push({ k, cat: 0, momento: t, ...(primera ? { aparece: empieza } : {}) });
        }
        r.fin = finCompleto(r);
        const dura = r.fin + 2;
        await prepararCuenta(r);
        if (yo !== turno || !lienzo.isConnected) return;
        document.querySelector('[data-ver]')?.classList.add('activo');
        const c = lienzo.getContext('2d'), t0 = performance.now();
        const cuadro = () => {
            if (yo !== turno || !lienzo.isConnected) return;
            const ahora = (performance.now() - t0) / 1000;
            dibujarCuentaVideo(c, Math.min(ahora, dura), r, r.aciertos, { fondo: false });
            if (ahora < dura) return void (animacion = requestAnimationFrame(cuadro));
            parar();
            pintarVista();
        };
        animacion = requestAnimationFrame(cuadro);
    };
    const decir = (t, mal = false) => {
        for (const p of document.querySelectorAll('#cuenta-estado, #cuenta-hoja-estado')) {
            p.textContent = t;
            p.classList.toggle('error', mal);
        }
    };

    // ----- El diseño de un círculo o de su fila -----
    const abrirCirculo = (k, alcance = edicionDe(ed0.id)?.solos[k] ? 'solo' : 'fila') => {
        const f = filaDe(k), deLaFila = Array.from({ length: FILAS[f] }, (_, i) => primeroDe(f) + i);
        const actual = (ed) => (alcance === 'solo' ? ed.solos[k] ?? ed.filas[f] : ed.filas[f]);
        const suClave = () => claveFoto(ed0.id, alcance === 'solo' ? `bola${k}` : `fila${f}`);
        // Pone el diseño: a la fila entera (y los que iban distinto vuelven a ir como ella) o a este solo.
        const poner = (b) => cambiar((ed) => {
            if (alcance === 'solo') ed.solos[k] = b;
            else {
                ed.filas[f] = b;
                for (const x of deLaFila) delete ed.solos[x];
            }
        });
        const marcar = () => {
            marcados = alcance === 'solo' ? [k] : deLaFila;
            pintarVista();
        };
        const refrescar = () => {
            const ed = edicionDe(ed0.id), cv = document.getElementById('cuenta-muestra');
            if (cv && ed) pintarFondo(cv, ed, k, alcance === 'fila');
            pintarVista();
        };
        const elegir = (que) => elegirColoresDe(app, {
            titulo: que === 'club' ? 'Un club' : 'Una bandera',
            que,
            elegir: (x) => {
                poner(x.src.startsWith('banderas/') ? fondoDeBandera(x) : fondoDeClub(x));
                abrirCirculo(k, alcance);
            }
        });
        abrirHoja(app, {
            armar: () => {
                const ed = edicionDe(ed0.id), b = actual(ed), aro = b.tipo === 'dibujo' ? b.aro : null;
                return {
                    titulo: alcance === 'solo' ? `Este círculo de la fila de ${FILAS[f]}` : `La fila de ${FILAS[f]}`,
                    cuerpo: `<div class="parejas-hoja cuenta-hoja">
  ${FILAS[f] > 1 ? `<div class="filtros cuenta-alcance" role="group" aria-label="A cuáles">${[['fila', 'Toda la fila'], ['solo', 'Solo este círculo']].map(([v, t]) => `<button type="button" class="chip${alcance === v ? ' activo' : ''}" data-alcance="${v}">${t}</button>`).join('')}</div>` : ''}
  ${alcance === 'fila' ? `<label class="cat-campo cuenta-campo"><span>La consigna: lo que decís en esta fila</span><input type="text" id="cuenta-consigna" value="${esc(ed.consignas[f])}" maxlength="${MAX_CONSIGNA}" placeholder="${esc(EJEMPLOS[f])}"><small>Al cortar el video sale sola como subtítulo, cuando empieza la fila.</small></label>` : ''}
  <div class="cuenta-ahora"><canvas id="cuenta-muestra" width="192" height="192" aria-hidden="true"></canvas><span><b>${esc(loQueEs(b))}</b><small>Elegí de dónde sale:</small></span></div>
  <div class="cuenta-opciones">
    <button type="button" class="boton gris" data-h="club">Un club</button>
    <button type="button" class="boton gris" data-h="bandera">Una bandera</button>
    <button type="button" class="boton gris" data-h="color">Un color</button>
    <label class="boton gris">Una imagen tuya<input type="file" accept="image/*" id="cuenta-subir-fondo" hidden></label>
  </div>
  ${esClub(b) ? `<div class="parejas-grupo"><span>De ${esc(b.de.nombre)}</span><div class="filtros">${[['dibujo', 'Sus colores'], ['escudo', 'Su escudo']].map(([v, t]) => `<button type="button" class="chip${b.tipo === v ? ' activo' : ''}" data-como="${v}">${t}</button>`).join('')}</div></div>` : ''}
  ${aro ? `<div class="parejas-grupo"><span>Cómo se pinta</span><div class="filtros">${DIBUJOS_ARO.map(([v, t]) => `<button type="button" class="chip${aro.dibujo === v ? ' activo' : ''}" data-dibujo="${v}">${t}</button>`).join('')}${aro.dibujo === 'banda' ? '<button type="button" class="chip" data-h="sentido">Al revés</button>' : ''}</div></div>
  <div class="parejas-grupo"><span>${aro.colores.length === 1 ? 'El color' : 'Los colores'}</span><div class="cuenta-colores">${aro.colores.map((c, i) => `<input type="color" class="ronda-color" data-color="${i}" value="${c.toLowerCase()}" aria-label="Color ${i + 1}">`).join('')}${aro.dibujo !== 'uno' && aro.colores.length < 3 ? '<button type="button" class="chip" data-h="mas" aria-label="Sumar un color">+</button>' : ''}${aro.dibujo !== 'uno' && aro.colores.length > 2 ? '<button type="button" class="chip" data-h="menos" aria-label="Sacar un color">−</button>' : ''}</div></div>` : ''}
  <p class="hoja-nota" id="cuenta-hoja-estado" role="status"></p>
  ${alcance === 'solo' && ed.solos[k] ? '<button type="button" class="boton gris" data-h="comofila">Que vuelva a ir como su fila</button>' : ''}
  ${alcance === 'fila' ? '<button type="button" class="boton gris" data-h="todas">Poner este diseño en todas las filas</button>' : ''}
  <button type="button" class="boton" data-cerrar>Listo</button>
</div>`
                };
            },
            tocar: (e) => {
                const d = e.target.closest('button:not([disabled])')?.dataset;
                if (!d) return;
                const ed = edicionDe(ed0.id), b = actual(ed);
                if (d.alcance) return void abrirCirculo(k, d.alcance);
                if (d.h === 'club' || d.h === 'bandera') return void elegir(d.h);
                if (d.h === 'color') poner(conAro({ colores: [b.tipo === 'dibujo' ? b.aro.colores[0] : b.color], dibujo: 'uno' }));
                else if (d.como === 'escudo' && esClub(b)) poner({ tipo: 'escudo', src: b.de.src, color: b.color, de: b.de });
                else if (d.como === 'dibujo' && esClub(b)) {
                    // Sus colores, leídos otra vez de su escudo.
                    return void coloresDeImagen(b.de.src).then((colores) => {
                        poner(fondoDeClub({ nombre: b.de.nombre, src: b.de.src, colores }));
                        abrirCirculo(k, alcance);
                    });
                } else if (d.dibujo && b.tipo === 'dibujo') poner(conAro(conDibujo(b.aro, d.dibujo)));
                else if (d.h === 'sentido' && b.tipo === 'dibujo') poner(conAro({ ...b.aro, sentido: b.aro.sentido === 'sube' ? 'baja' : 'sube' }));
                else if (d.h === 'mas' && b.tipo === 'dibujo') poner(conAro(conDibujo({ ...b.aro, colores: [...b.aro.colores, '#FFFFFF'] }, b.aro.dibujo)));
                else if (d.h === 'menos' && b.tipo === 'dibujo') poner(conAro(conDibujo({ ...b.aro, colores: b.aro.colores.slice(0, -1) }, b.aro.dibujo)));
                else if (d.h === 'comofila') {
                    cambiar((x) => delete x.solos[k]);
                    borrarFoto(claveFoto(ed0.id, `bola${k}`)).catch(() => {});
                    return void abrirCirculo(k, 'fila');
                } else if (d.h === 'todas') {
                    todasComo(f);
                    return 'cerrar';
                } else return;
                requestAnimationFrame(refrescar);
                return 'pintar';
            },
            alCerrar: () => {
                marcados = [];
                pintar();
            }
        });
        const hoja = app.querySelector('.hoja-fondo');
        // Los colores, mientras se mueve el selector: sin volver a armar la hoja, que lo cerraría.
        hoja.addEventListener('input', (e) => {
            if (e.target.id === 'cuenta-consigna') return void cambiar((ed) => (ed.consignas[f] = e.target.value));
            const i = e.target.dataset?.color;
            if (i === undefined || !HEX.test(e.target.value)) return;
            const b = actual(edicionDe(ed0.id));
            if (b.tipo !== 'dibujo') return;
            const colores = b.aro.colores.map((c, n) => (n === Number(i) ? e.target.value.toUpperCase() : c));
            poner(conAro({ ...b.aro, colores }));
            refrescar();
        });
        hoja.addEventListener('change', async (e) => {
            const archivo = e.target.id === 'cuenta-subir-fondo' ? e.target.files?.[0] : null;
            if (!archivo) return;
            decir('Preparando la imagen…');
            try {
                const { foto, logo } = await fondoSubido(archivo);
                await guardarFoto(suClave(), foto, { fecha: Date.now() });
                const colores = await coloresDeImagen(foto).catch(() => []);
                poner({ tipo: 'foto', logo, color: colorDe(colores.map((c) => c.hex)) });
                await leerFotos();
                decir('');
                abrirCirculo(k, alcance);
            } catch {
                decir('No se pudo usar esa imagen. Probá con otra.', true);
            }
        });
        marcar();
        refrescar();
    };
    // El diseño de una fila, en todas (con su imagen, si es propia).
    const todasComo = async (f) => {
        const ed = edicionDe(ed0.id), b = ed.filas[f], foto = b.tipo === 'foto' ? fotos.get(claveFoto(ed.id, `fila${f}`)) : null;
        if (foto) for (let x = 0; x < FILAS.length; x++) if (x !== f) await guardarFoto(claveFoto(ed.id, `fila${x}`), foto, { fecha: Date.now() }).catch(() => {});
        cambiar((x) => {
            x.filas = x.filas.map(() => ({ ...b }));
            x.solos = {};
        });
        await leerFotos();
        pintar();
    };

    // ----- La gráfica de una respuesta -----
    const ponerJugador = (k, cambio) => cambiar((ed) => {
        let j = ed.jugadores.find((x) => x.k === k);
        if (!j) ed.jugadores.push((j = { id: nuevoId('j'), k, nombre: '' }));
        cambio(j);
    });
    const abrirRespuesta = (k) => {
        const f = filaDe(k);
        let ocupado = false;
        // Pone la gráfica: una foto (va al almacén) o un escudo o una bandera de la app.
        const usar = async (armar, nombre) => {
            if (ocupado) return;
            ocupado = true;
            decir('Preparando la gráfica…');
            try {
                const x = await armar();
                if (!x?.foto && !x?.src) throw new Error('sin gráfica');
                const j = ponerJugador(k, () => {}).jugadores.find((y) => y.k === k);
                if (x.foto) await guardarFoto(claveFoto(ed0.id, j.id), x.foto, { fecha: Date.now() });
                else await borrarFoto(claveFoto(ed0.id, j.id)).catch(() => {});
                ponerJugador(k, (y) => {
                    Object.assign(y, { taller: x.taller, src: x.src, aro: x.aro });
                    if (!y.nombre.trim() && nombre) y.nombre = nombre.toLocaleUpperCase('es').slice(0, 30);
                });
                await leerFotos();
            } catch {
                ocupado = false;
                return decir('No se pudo usar esa imagen. Probá con otra.', true);
            }
            decir('');
            abrirRespuesta(k);
        };
        const elegir = (que) => elegirColoresDe(app, { titulo: que === 'club' ? 'Un escudo' : 'Una bandera', que, elegir: (x) => usar(async () => ({ src: x.src }), x.nombre) });
        abrirHoja(app, {
            armar: () => {
                const ed = edicionDe(ed0.id), j = jugadorEn(ed, k), g = graficaDe(ed, fotos, k);
                return {
                    titulo: `Respuesta ${k + 1} · fila de ${FILAS[f]}`,
                    cuerpo: `<div class="parejas-hoja cuenta-hoja">
  <div class="cuenta-ahora"><span class="cuenta-grafica">${g ? `<img src="${esc(g)}" alt="">` : '<small>Sin gráfica</small>'}</span>
    <label class="cat-campo"><span>Nombre, como sale en el video</span><input type="text" id="cuenta-nombre" value="${esc(j?.nombre ?? '')}" maxlength="30" placeholder="Por ejemplo, PALERMO"></label></div>
  <div class="cuenta-opciones">
    <button type="button" class="boton gris" data-h="taller">De tu taller</button>
    <label class="boton gris">Subir una foto<input type="file" accept="image/*" id="cuenta-subir" hidden></label>
    <button type="button" class="boton gris" data-h="club">Un escudo</button>
    <button type="button" class="boton gris" data-h="bandera">Una bandera</button>
  </div>
  <p class="hoja-nota" id="cuenta-hoja-estado" role="status"></p>
  ${j?.taller && g ? '<button type="button" class="boton gris" data-h="ajustar">Ajustarla en el taller</button>' : ''}
  ${j ? '<button type="button" class="boton gris parejas-sacar" data-h="sacar">Dejar este círculo vacío</button>' : ''}
  <button type="button" class="boton" data-cerrar>Listo</button>
</div>`
                };
            },
            tocar: (e) => {
                const d = e.target.closest('button:not([disabled])')?.dataset;
                if (!d?.h) return;
                if (d.h === 'club' || d.h === 'bandera') return void elegir(d.h);
                if (d.h === 'taller') return void abrirTaller(k, usar);
                if (d.h === 'ajustar') {
                    ajustarGrafica(ed0.id, jugadorEn(edicionDe(ed0.id), k).id, decir);
                    return 'cerrar';
                }
                if (d.h === 'sacar') {
                    const j = jugadorEn(edicionDe(ed0.id), k);
                    if (j) borrarFoto(claveFoto(ed0.id, j.id)).catch(() => {});
                    fotos.delete(claveFoto(ed0.id, j?.id));
                    cambiar((x) => (x.jugadores = x.jugadores.filter((y) => y.k !== k)));
                    return 'cerrar';
                }
            },
            alCerrar: () => {
                marcados = [];
                pintar();
            }
        });
        const hoja = app.querySelector('.hoja-fondo');
        hoja.addEventListener('input', (e) => {
            if (e.target.id !== 'cuenta-nombre') return;
            ponerJugador(k, (j) => (j.nombre = e.target.value));
            pintarVista();
        });
        hoja.addEventListener('change', (e) => {
            const archivo = e.target.id === 'cuenta-subir' ? e.target.files?.[0] : null;
            if (archivo) usar(() => graficaSubida(archivo), '');
        });
        marcados = [k];
        pintarVista();
    };
    // La biblioteca del taller, para elegir la de una respuesta.
    const abrirTaller = (k, usar) => {
        const biblioteca = jugadoresDelTaller().sort((a, b) => sinTildes(a.nombre).localeCompare(sinTildes(b.nombre)));
        const estan = new Set(edicionDe(ed0.id).jugadores.map((j) => j.taller).filter(Boolean));
        abrirHoja(app, {
            armar: () => ({
                titulo: `Respuesta ${k + 1}: de tu taller`,
                cuerpo: biblioteca.length
                    ? `<input type="search" class="pyq-buscar" id="cuenta-buscar" placeholder="Buscar un jugador" autocomplete="off">
<div class="colores-lista"><div class="colores-grilla">${biblioteca.map((x) => `<button type="button" class="colores-uno fv-uno${estan.has(x.id) ? ' activo' : ''}" data-taller="${esc(x.id)}" data-clave="${esc(sinTildes(x.nombre))}"><canvas aria-hidden="true"></canvas><span>${esc(x.nombre)}</span>${estan.has(x.id) ? '<small>ya está</small>' : ''}</button>`).join('')}</div></div>`
                    : '<p class="hoja-nota">Tu biblioteca está vacía. Los jugadores que subas al <a href="#/taller">taller de gráficas</a> aparecen acá, con el aro que les hayas puesto.</p><button type="button" class="boton" data-cerrar>Volver</button>'
            }),
            tocar: (e) => {
                const id = e.target.closest('[data-taller]')?.dataset.taller, x = id && biblioteca.find((y) => y.id === id);
                if (x) usar(async () => ({ foto: await graficaDelTaller(x.id), taller: x.id }), x.nombre);
            },
            alCerrar: () => abrirRespuesta(k)
        });
        const hoja = app.querySelector('.hoja-fondo'), campo = document.getElementById('cuenta-buscar');
        hoja.querySelector('.hoja').classList.add('hoja-colores');
        for (const b of hoja.querySelectorAll('[data-taller]')) pintarMiniDelTaller(b.querySelector('canvas'), b.dataset.taller);
        if (!campo) return;
        campo.oninput = () => {
            for (const b of hoja.querySelectorAll('.fv-uno')) b.hidden = !b.dataset.clave.includes(sinTildes(campo.value));
        };
        if (conMouse) campo.focus();
    };

    // Lo que cambió en el taller, si se vuelve de ajustar una gráfica: se arma de nuevo, con su encuadre, su luz y su aro de ahora.
    const ajustados = ajustadosDesdeJuego();
    pintar();
    (async () => {
        for (const j of (edicionDe(ed0.id)?.jugadores ?? []).filter((x) => ajustados.includes(x.taller))) {
            const foto = await graficaDelTaller(j.taller).catch(() => null);
            if (foto) await guardarFoto(claveFoto(ed0.id, j.id), foto, { fecha: Date.now() });
        }
        if (ajustados.length) modo = 'respuestas';
        await leerFotos();
    })().catch(() => {}).then(() => {
        if (fuera) return;
        // Con una hoja abierta no se vuelve a armar la pantalla: se la llevaría puesta.
        if (document.querySelector('.hoja-fondo')) pintarVista();
        else pintar();
    });

    const enVista = (e) => {
        const q = e.target.getBoundingClientRect();
        return lugarEn((e.clientX - q.left) / q.width, (e.clientY - q.top) / q.height);
    };
    app.onpointermove = (e) => {
        if (e.target.id === 'cuenta-vista' && e.pointerType === 'mouse') e.target.style.cursor = !animacion && enVista(e) >= 0 ? 'pointer' : 'default';
    };
    app.onclick = async (e) => {
        // Si se cerró el elegidor de clubes sin elegir, el marco verde no queda puesto.
        if (marcados.length && !document.querySelector('.hoja-fondo')) {
            marcados = [];
            pintarVista();
        }
        if (e.target.id === 'cuenta-vista') {
            if (animacion) return parar(), pintarVista();
            const k = enVista(e);
            if (k < 0) return;
            return modo === 'circulos' ? abrirCirculo(k) : abrirRespuesta(k);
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
        if (d.modo) {
            modo = d.modo;
            return pintar();
        }
        if (d.ver !== undefined) return verAnimacion();
        if (d.fila) return (modo = 'circulos'), abrirCirculo(primeroDe(Number(d.fila)), 'fila');
        if (d.respuesta) return (modo = 'respuestas'), abrirRespuesta(Number(d.respuesta));
        if (d.todas !== undefined) {
            if (confirm('¿Poner en todas las filas el diseño de la fila de 5 (la de abajo)?')) todasComo(0);
            return;
        }
        if (d.borrar !== undefined) {
            const ed = edicionDe(ed0.id);
            if (!confirm(`¿Borrar la edición «${ed.nombre}»? Va a la papelera: la podés recuperar durante ${DIAS_EN_PAPELERA} días. Las rondas que ya guardaste quedan.`)) return;
            const item = await borrarEdicion(ed);
            location.hash = '#/cuenta';
            avisarBorrado(`Se borró «${ed.nombre}»`, async () => {
                await recuperarItem(item.id);
                if (location.hash === '#/cuenta') pantallaEdiciones(app);
            });
        }
    };
    let luego = 0;
    app.oninput = (e) => {
        if (e.target.id === 'cuenta-nombre-edicion') return void cambiar((ed) => (ed.nombre = e.target.value));
        if (e.target.dataset.consigna !== undefined) return void cambiar((ed) => (ed.consignas[Number(e.target.dataset.consigna)] = e.target.value));
        const k = e.target.dataset.nombre;
        if (k === undefined) return;
        ponerJugador(Number(k), (j) => (j.nombre = e.target.value));
        if (modo !== 'respuestas') return;
        clearTimeout(luego);
        luego = setTimeout(pintarVista, 250);
    };
    app.onchange = null;
}

// ---------- Las marcas: lo que comparten «Cargar video» y el juego en la cancha ----------
// Cada marca es { q, momento }: q 'n' (dice un número), 'f' (empieza una fila), 'b' (bien) o 'x' (no supo), en orden.
// Lo que ya pasó hasta un momento: cuántos números, cuántas respuestas y si la fila que sigue ya se marcó.
function hasta(marcas, t = Infinity) {
    let nums = 0, resp = 0, fila = -1;
    for (const m of marcas) {
        if (m.momento > t + 0.001) break;
        if (m.q === 'n') nums += 1;
        else if (m.q === 'f') fila = resp;
        else resp += 1;
    }
    return { nums: Math.min(FILAS.length, nums), resp: Math.min(PUESTOS, resp), marcada: fila === resp };
}
// Lo que sigue: un número de la cuenta ('n'), que empiece la fila ('f') o una respuesta ('b'). null: ya están las 15.
const sigue = (H, sinCuenta = false) => (H.resp >= PUESTOS ? null : !H.resp && !H.marcada && H.nums < FILAS.length && !sinCuenta ? 'n' : primeroDe(filaDe(H.resp)) === H.resp && !H.marcada ? 'f' : 'b');
// La ronda que sale de esas marcas. `final`: cuándo termina (1e9: todavía no).
function rondaDeMarcas(base, lista, final) {
    const cuenta = [], marcas = [], pide = {};
    for (const m of lista) {
        if (m.q === 'n') {
            if (cuenta.length < FILAS.length && !marcas.length) cuenta.push(m.momento);
        } else if (m.q === 'f') {
            if (primeroDe(filaDe(Math.min(marcas.length, PUESTOS - 1))) === marcas.length) pide[marcas.length] = m.momento;
        } else if (marcas.length < PUESTOS) marcas.push({ k: marcas.length, cat: m.q === 'x' ? 1 : 0, toque: m.toque ?? m.momento, momento: m.momento, movido: false });
    }
    for (const a of marcas) if (Number.isFinite(pide[a.k])) a.aparece = Math.min(pide[a.k], a.momento - 0.1);
    const r = { ...base, cuenta }; // está todo desde el primer cuadro
    r.aciertos = conMomentos(r, marcas);
    // Mientras se marca, la fila que ya arrancó y todavía no tiene respuesta queda encendida (1e9: sin marcar).
    const k = marcas.length;
    if (final >= 1e8 && k < PUESTOS && Number.isFinite(pide[k])) r.aciertos.push({ k, cat: 0, toque: 1e9, momento: 1e9, movido: false, aparece: pide[k] });
    // Con las 15, la ola va enseguida, salvo que se haya marcado TERMINÓ en otro momento (sin marcarlo, la pantalla de cargar video pasa
    // el de la última marca más 3 s).
    const ultima = marcas.at(-1)?.momento ?? 0, solo = final - ultima > 2.99 && final - ultima < 3.01;
    r.fin = k === PUESTOS ? (final < 1e8 && !solo ? Math.max(final, ultima + 0.1) : finCompleto(r, r.aciertos)) : final < 1e8 ? Math.max(final, ultima + 0.1) : Infinity;
    return r;
}
const ordinal = (k) => `${k - primeroDe(filaDe(k)) + 1}.ª de la fila de ${FILAS[filaDe(k)]}`;

// ---------- El juego en la cancha (acostado) ----------
// (PF, 24/12/2026.) Como «Cargar video», pero en vivo: a la derecha, un botón grande que dice lo que sigue («5», «4»… «EMPIEZA LA FILA
// DE 5», «BIEN») y NO SUPO; abajo, VOLVER y TERMINAR. Las respuestas son libres, así que mientras se juega cada una sale con la gráfica
// que tenga la edición en ese lugar o, si no tiene, con el tilde: después se cargan en la edición y se traen desde Rondas.
let juego = null;
let guardando = 0;
function apagarSiSeFue() {
    if (!juego && !guardando) apagarMicrofono();
}
const anotacionNueva = () => ({ marcas: [], fin: 0, ronda: null });
async function jugar(app, ed) {
    const fotos = await fotosDe(ed.id);
    if (location.hash !== `#/cuenta/${ed.id}/jugar`) return;
    const g = { ed, base: { ...rondaDe(ed, fotos), entra: 0 }, anota: anotacionNueva(), t0: performance.now(), listo: false, efectos: null };
    juego = g;
    if (conMicrofono()) {
        prenderMicrofono();
        empezarRondaMicrofono();
    }
    document.body.style.overflow = 'hidden';
    app.onchange = app.oninput = app.onpointermove = null;
    app.innerHTML = `
<div class="escena-h formacion-juego pyq-juego">
  <div class="lienzo-h" id="lienzo-h">
    <div class="placa-video" style="background-color:#070a08">
      <canvas class="tablero-vivo" id="tablero-vivo" width="1920" height="1080" aria-label="La pirámide"></canvas>
    </div>
    <div class="costado izq" id="izq"></div>
    <div class="costado der formacion-control pyq-control cuenta-control" id="der"></div>
  </div>
  <div class="girar" id="girar">
    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M2 8a9 9 0 0 1 2-3.5M22 16a9 9 0 0 1-2 3.5"/></svg>
    <p>Girá el celular</p>
    <small>Este juego se graba con el celular acostado.</small>
    <a href="#/cuenta/${ed.id}">Volver a la edición</a>
  </div>
</div>`;
    app.onclick = tocar;
    addEventListener('resize', acomodar);
    visualViewport?.addEventListener('resize', acomodar);
    acomodar();
    empezarPista('cuenta');
    mostrarMarca();
    pintarCostados();
    prepararCuenta(g.base).catch(() => {}).then(() => {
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
        if (mueve(t, r)) dibujarCuentaCancha(lienzo.getContext('2d'), t, r, r.aciertos);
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
// Las marcas hasta ahora, en segundos desde `desde` (en vivo, desde que arrancó; al guardar, desde que arrancó la pista de efectos).
const marcasEn = (g, desde, corre = 0) => g.anota.marcas.map((m) => ({ q: m.q, toque: (m.hora - desde) / 1000, momento: (m.hora - desde) / 1000 - corre }));
function rondaViva(g) {
    return rondaDeMarcas(g.base, marcasEn(g, g.t0), g.anota.fin ? (g.anota.fin - g.t0) / 1000 : 1e9);
}
function tocar(e) {
    const g = juego;
    if (!g) return;
    const accion = e.target.closest('[data-accion]')?.dataset.accion, fin = Boolean(g.anota.fin);
    if ((accion === 'va' || accion === 'no') && !fin && g.listo) {
        const ahora = performance.now(), antes = g.anota.marcas.at(-1)?.hora ?? g.t0, H = hasta(marcasEn(g, g.t0)), va = sigue(H);
        // Ni dos veces por un doble toque (los números sí van seguidos), ni antes de que se vea todo.
        if (!va || ahora - antes < (va === 'n' ? 60 : 250)) return;
        if (accion === 'no' && va === 'n') return;
        const q = accion === 'no' ? 'x' : va;
        g.anota.marcas.push({ q, hora: ahora });
        if (q !== 'f') sonar(q === 'x' ? 'no' : 'pop');
        if (hasta(marcasEn(g, g.t0)).resp === PUESTOS) terminar(g, true);
        return pintarCostados();
    }
    if (accion === 'volver' && !fin && g.anota.marcas.length) {
        if (g.anota.marcas.pop().q !== 'f') deshacerSonido();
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
        empezarPista('cuenta');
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
    g.anota.fin = completo ? g.t0 + finCompleto(rondaViva(g)) * 1000 : performance.now();
    anotarResultado(`${g.anota.marcas.filter((m) => m.q === 'b').length} de ${PUESTOS}`);
    guardarLaRonda(g);
    prepararPista(g);
}
// A la izquierda: volver y, al final, MARCAR y la pista de efectos. A la derecha, el botón grande con lo que sigue, NO SUPO, VOLVER y
// TERMINAR; al final, OTRO HINCHA.
function pintarCostados() {
    const g = juego;
    if (!g) return;
    const fin = Boolean(g.anota.fin), ef = g.efectos, ronda = g.anota.ronda, H = hasta(marcasEn(g, g.t0)), va = sigue(H), k = Math.min(H.resp, PUESTOS - 1), f = filaDe(k);
    const bien = g.anota.marcas.filter((m) => m.q === 'b').length; // el tanteo cuenta las que supo
    const marcar = ronda?.estado === 'guardada' ? `<a class="grande marcar" href="#/rondas/${encodeURIComponent(ronda.id)}">${iconoOnda}MARCAR<small>Y VIDEO</small></a>`
        : ronda?.estado === 'guardando' ? `<button class="grande marcar" disabled>${iconoOnda}<small>GUARDANDO</small></button>` : '';
    const izq = fin
        ? marcar + (ef?.archivo
            ? `<p class="club-corto">EFECTOS</p>${soloEnviar(ef.archivo) ? '' : `<button class="grande efectos" data-accion="bajar">${iconoBajar}BAJAR</button>`}${puedeCompartir(ef.archivo) ? `<button class="grande efectos" data-accion="compartir">${iconoCompartir}ENVIAR</button>` : ''}`
            : '<span class="relleno"></span>')
        : '<span class="relleno"></span>';
    document.getElementById('izq').innerHTML = `
<a class="cuadrado" href="#/cuenta/${g.ed.id}" aria-label="Volver a la edición">${flecha}</a>
<p class="tanteo bien">${bien}/${PUESTOS}</p>${conMicrofono() ? htmlIndicador() : ''}${izq}`;
    const no = g.listo ? '' : ' disabled', consigna = g.base.consignas[f];
    const grande = va === 'n' ? [String(FILAS[H.nums]), 'cuando lo dice'] : va === 'f' ? [`EMPIEZA\nLA FILA DE ${FILAS[f]}`, consigna ? `«${consigna}»` : 'cuando arranca la consigna'] : ['BIEN', ordinal(k)];
    document.getElementById('der').innerHTML = fin
        ? `<p class="formacion-cuenta"><b>${bien} DE ${PUESTOS}</b></p><span class="relleno"></span><div class="formacion-botones"><button class="grande si" data-accion="otro">${iconoOtro}OTRO HINCHA</button></div>`
        : `<p class="formacion-cuenta"><b>${va === 'n' ? 'LA CUENTA' : `FILA DE ${FILAS[f]}`}</b></p>
<button class="cuenta-ya cuenta-va-${va}" data-accion="va"${no}><b>${esc(grande[0]).replace('\n', '<br>')}</b><small>${esc(grande[1])}</small></button>
<button class="cuenta-ya chica cuenta-va-x" data-accion="no"${va === 'n' ? ' disabled' : no}>NO SUPO</button>
<div class="formacion-botones pyq-botones"><button class="grande volver" data-accion="volver"${g.anota.marcas.length ? '' : ' disabled'}>${iconoVolver}VOLVER</button><button class="grande sigue" data-accion="terminar"${no}>${iconoFin}TERMINAR</button></div>`;
}
function guardarLaRonda(g) {
    const a = g.anota;
    if (a.ronda) return;
    const inicio = inicioDePista(), seg = (h) => Math.round(h - inicio) / 1000, p = pistaActual(), fecha = p?.fecha ?? Date.now();
    // Cada marca, cuando se dijo: el toque, menos lo que tarda el dedo.
    const base = { ...g.base, entra: Math.max(0, seg(g.t0)) }, lista = marcasEn(g, inicio, ADELANTO);
    const r = rondaDeMarcas(base, lista, 1e9), completa = r.aciertos.length === PUESTOS;
    const aciertos = r.aciertos.filter((x) => x.momento < 1e8);
    const fin = completa ? finCompleto(base, aciertos) : Math.max(seg(a.fin), (lista.at(-1)?.momento ?? 0) + 0.1);
    const eventos = (p?.eventos ?? []).map((e) => ({ ...e })), esta = { estado: 'guardando' };
    a.ronda = esta;
    guardando += 1;
    const finHora = a.fin;
    setTimeout(async () => {
        const audio = conMicrofono() ? audioEntre(inicio - 4000, finHora + 4500) : null;
        if (!juego || juego.anota === a) terminarRondaMicrofono();
        guardando -= 1;
        apagarSiSeFue();
        const ronda = { ...base, id: `cuenta-${fecha}`, fecha, pista: p?.id ?? null, nombre: await nombreNuevo(fecha), cuenta: r.cuenta, aciertos, fin, eventos, video: false };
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

// ---------- Cargar el video ----------
// La pantalla de js/cargar-video.js, con su propio panel (PF, 24/12/2026: la cuenta a su ritmo y cada fila cuando arranca su consigna). Un
// botón grande dice lo que sigue y se toca en el momento: «5», «4», «3», «2», «1» (cada número, cuando lo dice), «EMPIEZA LA FILA DE 5»
// (cuando arranca la consigna: ahí se van los números y se enciende la fila) y «BIEN» en cada respuesta; aparte, «NO SUPO». Con el
// teclado: 1, lo que sigue; 2, no supo. Cada marca queda en la línea de tiempo y se corre al cuadro. Sin marcar la fila, se enciende sola.
async function cargarVideo(app, ed) {
    const fotos = await fotosDe(ed.id);
    if (location.hash !== `#/cuenta/${ed.id}/video`) return;
    const base = { ...rondaDe(ed, fotos), entra: 0 };
    let sinCuenta = false;
    const tipo = (m) => m.d?.q;
    const lasDe = (marcas) => marcas.map((m) => ({ q: tipo(m), momento: m.momento }));
    const marcar = (q, ctx) => {
        const H = hasta(lasDe(ctx.marcas), ctx.t);
        if (q !== 'n' && q !== 'f' && H.resp >= PUESTOS) return ctx.avisar('Ya están las 15 respuestas.');
        ctx.marcar({ q });
    };
    const nombreDe = (k) => base.puestos[k]?.nombre || `Respuesta ${k + 1}`;
    return abrirCargarVideo(app, {
        juego: 'cuenta',
        rotulo: ROTULO,
        volver: { texto: ed.nombre, hash: `#/cuenta/${ed.id}` },
        lista: FILAS.map((n) => ({ nombre: `Fila de ${n}` })),
        cara: () => '',
        queAparece: null,
        botones: [],
        libre: {
            pegada: 0.06, // los cinco números se dicen muy seguido
            html: (ctx) => {
                const H = hasta(lasDe(ctx.marcas), ctx.t), va = sigue(H, sinCuenta), k = Math.min(H.resp, PUESTOS - 1), f = filaDe(k);
                const grande = va === 'n' ? [String(FILAS[H.nums]), 'Cuando dice el número'] : va === 'f' ? [`EMPIEZA LA FILA DE ${FILAS[f]}`, base.consignas[f] ? `Cuando arranca: «${base.consignas[f]}»` : f || !H.nums ? 'Cuando arranca su consigna: se enciende' : 'Cuando arranca su consigna: se van los números'] : va === 'b' ? ['BIEN', `${nombreDe(k)} · ${ordinal(k)}`] : null;
                return `<div class="cuenta-panel">
  ${grande ? `<button type="button" class="cat-categoria cuenta-sigue cuenta-va-${va}" data-va="${va}"><kbd>1</kbd><b>${esc(grande[0])}</b><small>${esc(grande[1])}</small></button>` : '<p class="arma-va">Ya están las 15 respuestas. Tocá «Guardar y ajustar».</p>'}
  ${va && va !== 'n' ? `<div class="cuenta-otros">${va === 'f' ? '<button type="button" class="cat-categoria cuenta-va-b" data-va="b">BIEN<small>sin marcar la fila</small></button>' : ''}<button type="button" class="cat-categoria cuenta-va-x" data-va="x"><kbd>2</kbd>NO SUPO</button></div>` : ''}
  ${va === 'n' ? '<button type="button" class="ronda-texto" data-sin-cuenta>Este video no tiene la cuenta</button>' : ''}
</div>`;
            },
            tocar: (e, ctx) => {
                if (e.target.closest('[data-sin-cuenta]')) {
                    sinCuenta = true;
                    return ctx.pintar();
                }
                const va = e.target.closest('[data-va]')?.dataset.va;
                if (va) marcar(va, ctx);
            },
            tecla: (k, ctx) => {
                if (k !== '1' && k !== '2') return false;
                const va = sigue(hasta(lasDe(ctx.marcas), ctx.t), sinCuenta);
                if (k === '1' && va) marcar(va, ctx);
                else if (k === '2' && va && va !== 'n') marcar('x', ctx);
                return true;
            },
            de: (m, marcas = []) => {
                const H = hasta(lasDe(marcas), m.momento - 0.002);
                if (tipo(m) === 'n') return { texto: H.nums < FILAS.length && !H.resp ? `Dice «${FILAS[H.nums]}»` : 'Un número de más', detalle: 'La cuenta', color: '#FFE600' };
                if (tipo(m) === 'f') return primeroDe(filaDe(Math.min(H.resp, PUESTOS - 1))) === H.resp && H.resp < PUESTOS ? { texto: `Empieza la fila de ${FILAS[filaDe(H.resp)]}`, detalle: 'Se enciende', color: '#FFFFFF' } : { texto: 'Empieza la fila', detalle: 'No va: está en el medio de una fila', color: '#8a96a0' };
                return H.resp < PUESTOS ? { texto: nombreDe(H.resp), detalle: `${tipo(m) === 'x' ? 'No supo' : 'Bien'} · ${ordinal(H.resp)}`, color: tipo(m) === 'x' ? '#E5243B' : '#19E065' } : { texto: 'Una respuesta de más', detalle: '', color: '#8a96a0' };
            },
            sirve: (m) => ['n', 'f', 'b', 'x'].includes(tipo(m))
        },
        termina: true,
        tablero: { ancho: 1920, alto: 1080 },
        textos: {
            bajada: 'Para un video que ya grabaste. Lo mirás con la pirámide al lado y vas tocando el botón grande, que dice lo que sigue: cada número cuando lo dice, cuándo empieza cada fila y cada respuesta. Después lo ajustás en Rondas y armás el video.',
            nota: 'Las gráficas son las de la edición, en el orden en que las cargaste. Si alguna cambia, la corregís en la edición y la traés desde Rondas.',
            paso1: 'Tocá el botón grande en cada momento',
            teclas: '<kbd>1</kbd> lo que sigue · <kbd>2</kbd> no supo',
            va: (marcas) => {
                const H = hasta(lasDe(marcas));
                return !marcas.length ? 'Ninguna todavía' : H.resp ? `${H.resp} de ${PUESTOS} respuestas` : `La cuenta: ${H.nums} de ${FILAS.length}`;
            },
            sola: () => 'Si no marcás una fila, se enciende sola'
        },
        preparar: (r) => prepararCuenta(r),
        dibujar: (c, t, r) => dibujarCuentaCancha(c, t, r, r.aciertos),
        ronda: ({ aciertos, final }) => rondaDeMarcas(base, aciertos.map((m) => ({ q: m.d.q, momento: m.momento, toque: m.toque })), final)
    });
}
