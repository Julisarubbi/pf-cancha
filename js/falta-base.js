// La base de los juegos de ediciones (js/falta.js): su estado y las piezas chicas que usan todas sus partes.
//
// js/falta.js se partió el 25/12/2026 (PF: «hacelo el 9 completo»; había llegado a 3000 líneas en un solo archivo). Cada parte
// (js/falta-ediciones.js, -marco, -vista, -pareja, -jugador, -jugar y -lista) importa de acá y de las partes de más abajo, nunca de una de
// más arriba: lo que necesita de más arriba lo pide por `pantalla`, el registro. Lo que cambia mientras se usa (el juego abierto `M`, la
// pipeta, el buscador…) vive acá, cada cosa con su «poner», porque un archivo no puede cambiarle una variable a otro.

import { ESCUDOS_PF } from './escudos-pf.js';
import { clave as claveClub } from './carrera-pegada.js';
import { entregar as entregarArchivo } from './compartir.js';
import { CLAVES_JUNTOS } from './juntos-video.js';
import { prepararFalta, dibujarFalta, marcoDe, tonosDe, OPACIDAD_MAX, cajaFondo, OPACIDAD_MIN, pintarFondo } from './falta-video.js';

// Lo que una parte le pide a las de más arriba (a otra parte o a la pantalla). Cada archivo anota acá, al cargarse, las funciones suyas
// que piden los de abajo; se usan recién cuando la pantalla está andando.
export const pantalla = {};

export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export function leer(clave, porDefecto) {
    try {
        const v = localStorage.getItem(clave);
        return v ? JSON.parse(v) : porDefecto;
    } catch {
        return porDefecto;
    }
}
export function guardar(clave, valor) {
    try {
        localStorage.setItem(clave, JSON.stringify(valor));
    } catch {
        /* sin lugar para guardar: no pasa nada */
    }
}
export const CLAVE = 'pfc:falta:ediciones';
export const CLAVE_RELOJ = 'pfc:falta:reloj';
export const RELOJES = [0, 15, 30, 45, 60];
export const CLAVE_RECIENTES = 'pfc:falta:escudos-recientes'; // los últimos escudos de las carpetas que se eligieron
export const MAX_RECIENTES = 12;
// Los escudos que PF eligió a mano para un club pegado de Wikipedia (el nombre de Wikipedia → [carpeta, escudo]): la
// próxima vez que aparezca ese club, sale ese (PF, 19/12/2026).
const CLAVE_APRENDIDOS = 'pfc:escudos:aprendidos';
export const aprendidos = () => leer(CLAVE_APRENDIDOS, {});
export function aprender(club, carpeta, nombre) {
    const k = claveClub(club);
    if (k) guardar(CLAVE_APRENDIDOS, { ...aprendidos(), [k]: [carpeta, nombre] });
}
export const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
export const iconoSi = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
export const iconoNo = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
export const iconoOjo = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
export const iconoSigue = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
export const iconoVolver = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/></svg>';
export const iconoOtro = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/></svg>';
export const iconoBajar = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>';
export const iconoCompartir = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M5 12v7.5h14V12"/></svg>';
export const iconoOnda = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2"/></svg>';
export const iconoComentario = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 01-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1121 12z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01" stroke-width="3.2"/></svg>';
export const flechaCarrera = '<svg class="flecha-carrera" width="30" height="14" viewBox="0 0 30 14" aria-hidden="true"><path d="M1 7h25M20 1.5L27 7l-7 5.5" fill="none" stroke="#0b0b0b" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const MOTOR_FALTA = {
    id: 'falta',
    ruta: '#/falta',
    portada: 'que-equipo-falta', // la de img/portadas/: cómo queda, en la lista de ediciones vacía
    titulo: '¿Qué equipo falta?',
    pregunta: '¿QUÉ EQUIPO FALTA?',
    bajada: 'La carrera de un jugador con un escudo tapado: el hincha dice cuál falta. Cada edición (por ejemplo, «Colombianos») tiene su fondo, sus colores y sus jugadores.',
    notaJugadores: 'Salen en este orden. Tocá uno para cambiar su foto, sus equipos, cuál se tapa o sus colores.',
    maxEquipos: 5,
    tapar: true,
    anios: true,
    wiki: true,
    // Listo para jugar: nombre, al menos dos equipos y cuál falta.
    listo: (j) => Boolean(j.nombre?.trim()) && j.esc?.length >= 2 && Number.isInteger(j.falta) && j.falta >= 0 && j.falta < j.esc.length,
    aviso: (j) => (!j.nombre?.trim() ? 'Falta el nombre' : (j.esc?.length ?? 0) < 2 ? 'Faltan los equipos (al menos 2)' : !MOTOR_FALTA.listo(j) ? 'Falta elegir cuál se tapa' : ''),
    resumen: (j) => (j.esc ?? []).map((e, i) => (i === j.falta ? '?' : e.club)).join(' → '),
    datos: (j) => ({ falta: j.falta }),
    preparar: (r) => prepararFalta(r),
    dibujar: (c, t, r, m) => dibujarFalta(c, t, r, m),
    enLienzo: false, // el juego acostado se arma con el tablero de siempre (pintarCarrera)
    fraseAcierto: 'aparece el escudo que falta',
    queAparece: 'la carrera'
};
export let M = MOTOR_FALTA; // el juego de la pantalla que está abierta
export const ponerMotor = (x) => (M = x);
export const srcCarpeta = (carpeta, nombre) => encodeURI(`escudos-pf/${carpeta}/${nombre}.webp`);
export function notaEn(id) {
    return (texto, mal) => {
        const nota = document.getElementById(id);
        if (!nota) return;
        nota.hidden = false;
        nota.classList.toggle('rojo', !!mal);
        nota.textContent = texto;
    };
}
// Como «Guardar en Archivos» de las rondas: en el celular, el menú de compartir; en la compu, a Descargas (compartir.js).
export function entregar(archivo, decir, cuantas) {
    entregarArchivo(archivo, decir, { que: cuantas === 1 ? 'la edición' : 'las ediciones', donde: `${M.titulo} › «Recibir edición»` });
}
export let pipeta = { ref: null, a: 'marco' };
export const ponerPipeta = (x) => (pipeta = x);
export const referencias = new Map();
export const abrirPipeta = (hash, ed) => (ponerPipeta({ ref: referencias.get(hash) ?? null, a: marcoDe(ed).forma === 'bandera' ? 'placa' : 'marco' }));
// Los colores de la edición con los del marco (marco2 y marco3), si los tiene: así viajan a la ronda y al video.
export const HEX = /^#[0-9A-F]{6}$/i;
export function tonosCompletos(ed) {
    const t = { ...tonosDe(ed) };
    for (const k of ['marco2', 'marco3', 'flecha', 'flechaSombra', 'flechaLetra', 'placaLetra', ...CLAVES_JUNTOS]) if (HEX.test(ed?.tonos?.[k] ?? '')) t[k] = ed.tonos[k].toUpperCase();
    if (['club', 'todas'].includes(ed?.alAcertar)) t.alAcertar = ed.alAcertar; // ¿Dónde jugaron juntos?: los colores al acertar
    return t;
}
export const GRUPOS_SUYOS = ['marco', 'placa', 'flecha'];
export const suyosDe = (j) => (!j?.estilo ? [] : Array.isArray(j.estilo.mano) ? GRUPOS_SUYOS.filter((g) => j.estilo.mano.includes(g)) : GRUPOS_SUYOS);
export let vistaAcerto = false;
export const ponerVistaAcerto = (x) => (vistaAcerto = x);
// ---------- Correr y agrandar la foto (PF, 17/12/2026: «que uno pueda mover esa foto para la derecha, para la
// izquierda, para arriba y para abajo»; 21/12/2026: «que uno también pueda agrandar la imagen») ----------
// Se toca la foto en la vista previa y se mueve con las flechas del teclado (con Shift, de a 10) y se agranda o se
// achica con + y −, o con los botones de abajo (el celular no tiene teclado). Se guarda en el jugador (`mover`, ver
// cajaFoto en falta-video.js), dentro de sus límites. Al cambiar o sacar la foto, vuelve al medio y a su tamaño.
export let fotoMarcada = false;
export const ponerFotoMarcada = (x) => (fotoMarcada = x);
export let vistaActual = null;
export const ponerVistaActual = (x) => (vistaActual = x);
export let moverActual = null; // (dx, dy, dz) → corre (y agranda o achica) la foto del jugador que está abierto
export const ponerMoverActual = (x) => (moverActual = x);
export let buscador = { abierto: false, carpeta: 'Argentina', texto: '', para: null }; // para: el equipo al que se le cambia el escudo
export const ponerBuscador = (x) => (buscador = x);
// La carrera pegada de Wikipedia: el texto y, ya leída, sus clubes con el escudo que les va (js/carrera-pegada.js).
export let pegado = { jid: null, abierto: false, texto: '', filas: null };
export const ponerPegado = (x) => (pegado = x);
// Los escudos para elegir: los de la carpeta, o los de todas las carpetas que tengan lo que se escribió. Sin buscar,
// arriba van los que se eligieron hace poco (PF, 17/12/2026), para no buscarlos cada vez.
const sinTildes = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
export const recientes = () => leer(CLAVE_RECIENTES, []).filter((x) => Array.isArray(x) && ESCUDOS_PF[x[0]]?.includes(x[1]));
// El nombre del equipo en su renglón (hasta dos) y, si va, la carpeta abajo, más chica (PF, 17/12/2026: «que no quede
// tan sobre los bordes»).
const botonEscudo = ([c, n], conCarpeta) => `<button class="falta-escudo-elegir" data-escudo="${esc(JSON.stringify([c, n]))}" title="${esc(n)}${conCarpeta ? ` · ${esc(c)}` : ''}"><img src="${srcCarpeta(c, n)}" alt="" loading="lazy"><small>${esc(n)}</small>${conCarpeta ? `<span class="falta-escudo-carpeta">${esc(c)}</span>` : ''}</button>`;
export function htmlResultados() {
    const q = sinTildes(buscador.texto);
    const lista = q
        ? Object.entries(ESCUDOS_PF).flatMap(([c, ns]) => ns.filter((n) => sinTildes(n).includes(q)).map((n) => [c, n])).slice(0, 60)
        : (ESCUDOS_PF[buscador.carpeta] ?? []).map((n) => [buscador.carpeta, n]);
    if (!lista.length) return '<p class="nota">No hay escudos con ese nombre. Si no lo tenés en las carpetas, subí su PNG.</p>';
    const usados = q ? [] : recientes();
    return (usados.length ? `<p class="falta-resultados-rotulo">Usados hace poco</p>${usados.map((x) => botonEscudo(x, true)).join('')}<p class="falta-resultados-rotulo">${esc(buscador.carpeta)}</p>` : '')
        + lista.map((x) => botonEscudo(x, Boolean(q))).join('');
}
// El cuadro para pegar la carrera de Wikipedia y, ya leída, la lista para elegir los que van (PF, 19/12/2026).
export function htmlWiki(j) {
    if (!pegado.filas) return `<div class="falta-wiki">
  <p class="cat-bloque-nota">En Wikipedia, copiá la parte de los clubes de la ficha de la derecha (o la tabla de su carrera) y pegala acá. Las inferiores y la selección no se cuentan.</p>
  <textarea id="falta-wiki" rows="6" placeholder="2019-2020  Birmingham City\n2020-2023  Borussia Dortmund\n2023-  Real Madrid" aria-label="La carrera, pegada de Wikipedia">${esc(pegado.texto)}</textarea>
  <button class="boton falta-sumar" data-leer-wiki>Leer la carrera</button>
</div>`;
    if (!pegado.filas.length) return `<div class="falta-wiki">
  <p class="falta-sin-escudo-nota">No encontré clubes con años en lo que pegaste. Copiá los renglones de los clubes, con sus años (por ejemplo «2015-2018 Racing Club»).</p>
  <button class="boton gris falta-sumar" data-otra-wiki>Pegar de nuevo</button>
</div>`;
    const van = pegado.filas.filter((f) => f.va).length;
    const cuantos = new Set(pegado.filas.map((f) => f.club)).size; // con un préstamo en el medio, el dueño va dos veces
    const filas = pegado.filas.map((f, i) => `<label class="falta-wiki-fila${f.va ? ' va' : ''}">
  <input type="checkbox" data-wiki-va="${i}"${f.va ? ' checked' : ''}${!f.va && van >= M.maxEquipos ? ' disabled' : ''} aria-label="Que vaya ${esc(f.club)}">
  <span class="falta-wiki-escudo${f.escudo ? '' : ' sin'}">${f.escudo ? `<img src="${srcCarpeta(f.escudo.carpeta, f.escudo.nombre)}" alt="">` : '?'}</span>
  <span class="falta-wiki-nombres"><b>${esc(f.escudo?.nombre ?? f.club)}</b><small>${f.escudo ? `${esc(f.club)}${f.escudo.seguro ? '' : ' · mirá si es este'}` : 'Sin escudo en las carpetas'}${f.cedido ? ' · a préstamo' : ''}</small></span>
  <input class="falta-anios" type="text" data-wiki-anios="${i}" value="${esc(f.anios)}" aria-label="Años en ${esc(f.club)}" maxlength="14">
</label>`).join('');
    return `<div class="falta-wiki">
  <p class="cat-bloque-nota">Encontré ${cuantos === 1 ? '1 club' : `${cuantos} clubes`}. Van los tildados (hasta ${M.maxEquipos}): ${van} de ${M.maxEquipos}. Si un escudo no es el que va, cambialo después tocándolo en la lista.</p>
  <div class="falta-wiki-lista">${filas}</div>
  <div class="falta-sumar-fila">
    <button class="boton falta-sumar" data-poner-wiki${van ? '' : ' disabled'}>${j.esc.length ? `Reemplazar con ${van === 1 ? 'este' : `estos ${van}`}` : `Poner ${van === 1 ? 'este' : `estos ${van}`}`}</button>
    <button class="boton gris falta-sumar" data-otra-wiki>Pegar otra</button>
  </div>
</div>`;
}
// Los botones para correr y agrandar la foto (también en la pantalla de la ronda, js/rondas-pantalla.js). `z`: el tamaño
// que tiene ahora.
export function htmlMoverFoto(k = '', z = 1) {
    const mk = k === '' ? '' : ` data-mover-k="${k}"`;
    const dato = (dx, dy) => `data-mover="${dx},${dy}"${mk}`;
    return `<div class="falta-mover" role="group" aria-label="Mover la foto">
  <span class="falta-mover-rotulo">Mover la foto</span>
  <button class="ronda-chico" ${dato(-1, 0)} aria-label="A la izquierda">◀</button><button class="ronda-chico" ${dato(0, -1)} aria-label="Arriba">▲</button><button class="ronda-chico" ${dato(0, 1)} aria-label="Abajo">▼</button><button class="ronda-chico" ${dato(1, 0)} aria-label="A la derecha">▶</button>
  <button class="ronda-texto" data-centrar${mk}>Centrar</button>
</div>
<div class="falta-mover" role="group" aria-label="El tamaño de la foto">
  <span class="falta-mover-rotulo">Tamaño</span>
  <button class="ronda-chico" data-tam="-1"${mk} aria-label="Más chica">−</button><b class="falta-foto-tam"${k === '' ? ' id="falta-foto-tam"' : ''}>${Math.round(z * 100)} %</b><button class="ronda-chico" data-tam="1"${mk} aria-label="Más grande">+</button>
  <button class="ronda-texto" data-tam-original${mk}>100 %</button>
</div>
<p class="falta-mover-nota">${k === '' ? 'En la compu, también: tocá la foto en el cuadro y movela con las flechas del teclado (con Shift, de a 10); con + y − la agrandás o la achicás.' : 'En la compu, también: con «Mover» abierto, las flechas del teclado corren la foto (con Shift, de a 10) y + y − la agrandan o la achican.'}</p>`;
}
export let destinoPipeta = 'falta-j-color';
export const ponerDestinoPipeta = (x) => (destinoPipeta = x);
export let juego = null;
export const ponerJuego = (x) => (juego = x);
// Que se dibuje los próximos `seg` segundos.
export function moverVivo(g, seg) {
    g.hasta = Math.max(g.hasta, (performance.now() - g.t0) / 1000 + seg);
}
// El fondo del tablero: el propio del jugador o el de la edición; en el resultado, el de la edición (o el del último).
// Aclarado: un blanco al 80 % encima de la foto, que es lo mismo que la foto al 20 % sobre blanco (como en el video).
// Aclarado: un blanco encima de la foto, a 100 − opacidad, que es lo mismo que la foto a esa opacidad sobre blanco.
const cssFondo = (fondo, opacidad) => {
    if (!fondo) return 'none';
    const velo = (1 - opacidad / 100).toFixed(2);
    return `${opacidad < OPACIDAD_MAX ? `linear-gradient(rgba(255,255,255,${velo}), rgba(255,255,255,${velo})), ` : ''}url('${fondo}')`;
};
// En la cancha, el fondo con su encuadre, igual que en el video: el tamaño y la posición en px del tablero (674 × 370).
export function ponerFondo(tablero, fondo, opacidad, encuadre) {
    tablero.style.backgroundImage = cssFondo(fondo, opacidad);
    tablero.style.backgroundSize = '';
    tablero.style.backgroundPosition = 'center'; // sin encuadre, como siempre
    if (!fondo || !encuadre) return;
    imagenChica(fondo).then((im) => {
        if (!im || !tablero.isConnected || !tablero.style.backgroundImage.includes(fondo.slice(0, 40))) return;
        const k = cajaFondo(im.naturalWidth, im.naturalHeight, encuadre);
        const tam = `${k.w.toFixed(1)}px ${k.h.toFixed(1)}px`, pos = `${(k.x - 10).toFixed(1)}px ${(k.y - 10).toFixed(1)}px`;
        const velo = opacidad < OPACIDAD_MAX;
        tablero.style.backgroundSize = velo ? `100% 100%, ${tam}` : tam;
        tablero.style.backgroundPosition = velo ? `0 0, ${pos}` : pos;
    });
}
// El control de la opacidad del fondo, en una línea: «Foto al 20 %» y la barra.
export const controlOpacidad = (cual, valor) => `<label class="falta-opacidad"><span>Foto al <b id="falta-opacidad-${cual}">${valor} %</b></span><input type="range" min="${OPACIDAD_MIN}" max="${OPACIDAD_MAX}" step="5" value="${valor}" data-opacidad="${cual}" aria-label="Opacidad de la foto del fondo"></label>`;
export function moverOpacidad(control, fondo) {
    const v = Number(control.value);
    const rotulo = document.getElementById(`falta-opacidad-${control.dataset.opacidad}`);
    if (rotulo) rotulo.textContent = `${v} %`;
    const mini = control.closest('.cat-bloque')?.querySelector('canvas.falta-fondo');
    if (mini && fondo) dibujarFondoChico(mini, fondo, v, mini.encuadre);
}
const imagenesChicas = new Map();
export function imagenChica(src) {
    if (!imagenesChicas.has(src)) imagenesChicas.set(src, new Promise((ok) => {
        const im = new Image();
        im.onload = () => ok(im);
        im.onerror = () => ok(null);
        im.src = src;
    }));
    return imagenesChicas.get(src);
}
// El fondo del ACERTÓ: una miniatura, subir o cambiar, y sacar.
export const htmlFondoAcerto = (src, idArchivo, sacar, nota) => `<div class="falta-acerto-fila">
  <span class="falta-acerto-mini">${src ? `<img src="${src}" alt="">` : 'Igual'}</span>
  <div class="falta-acerto-textos"><b>Fondo del ACERTÓ</b><small>${esc(nota)}</small></div>
  <span class="falta-acerto-botones"><label class="boton falta-subir">${src ? 'Cambiar' : '+ Subir'}<input id="${idArchivo}" type="file" accept="image/*" hidden></label>${src ? `<button class="ronda-texto" ${sacar}>Sacar</button>` : ''}</span>
</div>`;
export const lienzoFondo = (cual, extra = '') => `<canvas class="falta-fondo falta-fondo-lienzo${extra}" id="falta-fondo-vista-${cual}" width="674" height="370" aria-label="El fondo"></canvas>`;
export function dibujarFondoChico(lienzo, src, opacidad, encuadre, marcado = false) {
    if (!lienzo) return;
    lienzo.encuadre = encuadre ?? null;
    imagenChica(src).then((im) => {
        if (!lienzo.isConnected) return;
        const c = lienzo.getContext('2d');
        c.setTransform(lienzo.width / 674, 0, 0, lienzo.height / 370, -10 * (lienzo.width / 674), -10 * (lienzo.height / 370));
        pintarFondo(c, im, opacidad, lienzo.encuadre);
        if (marcado) {
            c.setTransform(1, 0, 0, 1, 0, 0);
            c.strokeStyle = '#19e065';
            c.lineWidth = 6;
            c.setLineDash([16, 10]);
            c.strokeRect(3, 3, lienzo.width - 6, lienzo.height - 6);
        }
    });
}
export function htmlEncuadre(cual) {
    const b = (que, texto, rotulo) => `<button class="ronda-chico" data-encuadre="${que}" data-encuadre-cual="${cual}" aria-label="${rotulo}">${texto}</button>`;
    return `<div class="falta-mover falta-encuadre" role="group" aria-label="Encuadrar el fondo">
  <span class="falta-mover-rotulo">Encuadrar el fondo</span>
  ${b('-1,0', '◀', 'A la izquierda')}${b('0,-1', '▲', 'Arriba')}${b('0,1', '▼', 'Abajo')}${b('1,0', '▶', 'A la derecha')}${b('menos', '−', 'Más chico')}${b('mas', '+', 'Más grande')}
  <button class="ronda-texto" data-encuadre="centrar" data-encuadre-cual="${cual}">Centrar</button>
</div>
<p class="falta-mover-nota">En la compu, también: tocá el fondo y movelo con las flechas del teclado (con Shift, de a 10) o arrastralo; + y − lo agrandan o lo achican. Siempre cubre todo el cuadro.</p>`;
}
