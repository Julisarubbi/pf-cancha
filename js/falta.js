// «¿Qué equipo falta en la carrera de…?» (PF, 16/12/2026): la carrera de un jugador con sus escudos en orden, y uno
// arranca como «?»; el hincha dice cuál falta. Se juega como «¿De quién es esta carrera?» (el celular acostado, ACERTÓ
// y NO SUPO, el reloj, el micrófono y la ronda para marcar y armar el video), pero con su motor propio: la foto y el
// nombre se ven desde el principio, el escudo que falta aparece solo con ACERTÓ (si no sabe, queda el «?», para los
// comentarios) y todo sale de una edición que arma PF a mano, porque estas carreras no están en MapaFut.
//
// Una edición (por ejemplo, «Colombianos») tiene su fondo (la imagen que PF arma en Canva, en 1920 × 1080), los colores
// del marco y de la placa, y sus jugadores en orden: el nombre, la foto (PNG sin fondo), los equipos con sus años, de
// las carpetas de escudos de PF (escudos-pf/) o subidos aparte, con cuál es el que falta, y si quiere, un fondo propio
// (una foto de él, por ejemplo), que va en lugar del de la edición (PF, 16/12/2026).
//
// Direcciones: #/falta (las ediciones) · #/falta/<edición> (el fondo, los colores y los jugadores) ·
// #/falta/<edición>/jugador/<jugador> (uno, con sus equipos) · #/falta/<edición>/jugar (el juego, acostado).
//
// Se guarda en este celular: las ediciones en localStorage (pfc:falta:ediciones) y las imágenes (el fondo, las fotos y
// los escudos subidos) en el almacén de fotos, con claves que empiezan con «falta:<edición>:».
//
// Para pasarlas a otro equipo o a un amigo (PF, 17/12/2026): «Compartir edición» (en cada una) y «Guardar todas» (en la
// lista) arman un archivo .json con las imágenes adentro; «Recibir edición» lo abre. El archivo, en falta-archivo.js.

import { ESCUDOS_PF } from './escudos-pf.js';
import { BANDERAS, BANDERAS_H } from './banderas.js';
import { mostrarMarca } from './marca.js';
import { sonar, empezarPista, deshacerSonido, anotarResultado, pistaActual, archivoDePista, puedeCompartir, compartirArchivo, bajarArchivo, inicioDePista } from './sonidos.js';
import { htmlIndicador, conMicrofono, prenderMicrofono, apagarMicrofono, empezarRondaMicrofono, terminarRondaMicrofono, audioEntre, ADELANTO } from './limpio.js';
import { guardarRonda, comprimirAudio, nombreNuevo, guardarFoto, borrarFoto, fotosQueEmpiezan, leerAudioDeArchivo } from './rondas.js';
import { htmlFichas, fichaSonidos, fichaMicrofono, fichaReloj, abrirRelojFijo, abrirAjusteComun, abrirHoja, opcion } from './ajustes.js';
import { archivoDeEdiciones, nombreDeArchivo, leerEdiciones, conOtroId, nombreDeCopia } from './falta-archivo.js';
import { registrarEnPapelera, aLaPapelera, recuperarItem, avisarBorrado, DIAS_EN_PAPELERA } from './papelera.js';
import { entregar as entregarArchivo } from './compartir.js';
import { tonosDe, estiloDe, prepararFalta, dibujarFalta, opacidadDe, OPACIDAD_MIN, OPACIDAD_MAX, FORMAS_MARCO, FORMAS_VIEJAS, BASTONES_MIN, BASTONES_MAX, FRANJAS_MAX, marcoDe, pintarMarco, cajaDeFoto, moverDentro, marcarFoto, cajaFondo, pintarFondo, ZOOM_MAX } from './falta-video.js';

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function leer(clave, porDefecto) {
    try {
        const v = localStorage.getItem(clave);
        return v ? JSON.parse(v) : porDefecto;
    } catch {
        return porDefecto;
    }
}
function guardar(clave, valor) {
    try {
        localStorage.setItem(clave, JSON.stringify(valor));
    } catch {
        /* sin lugar para guardar: no pasa nada */
    }
}
const CLAVE = 'pfc:falta:ediciones';
const CLAVE_RELOJ = 'pfc:falta:reloj';
const RELOJES = [0, 15, 30, 45, 60];
const MAX_EQUIPOS = 5; // los que entran en la fila del tablero (como en la carrera)
const CLAVE_RECIENTES = 'pfc:falta:escudos-recientes'; // los últimos escudos de las carpetas que se eligieron
const MAX_RECIENTES = 12;

const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const iconoSi = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const iconoNo = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const iconoSigue = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const iconoVolver = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/></svg>';
const iconoOtro = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/></svg>';
const iconoBajar = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>';
const iconoCompartir = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M5 12v7.5h14V12"/></svg>';
const iconoOnda = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2"/></svg>';
const iconoComentario = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 01-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1121 12z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01" stroke-width="3.2"/></svg>';
const flechaCarrera = '<svg class="flecha-carrera" width="30" height="14" viewBox="0 0 30 14" aria-hidden="true"><path d="M1 7h25M20 1.5L27 7l-7 5.5" fill="none" stroke="#0b0b0b" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// ---------- Las ediciones ----------
const ediciones = () => leer(CLAVE, []).filter((e) => e && typeof e.id === 'string');
const edicionDe = (id) => ediciones().find((e) => e.id === id) ?? null;
function guardarEdicion(ed) {
    const todas = ediciones();
    const i = todas.findIndex((e) => e.id === ed.id);
    i >= 0 ? (todas[i] = ed) : todas.push(ed);
    guardar(CLAVE, todas);
}
const nuevoId = (letra) => letra + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
// Un jugador está listo para jugar si tiene nombre, al menos dos equipos y cuál falta.
const listo = (j) => Boolean(j.nombre?.trim()) && j.esc?.length >= 2 && Number.isInteger(j.falta) && j.falta >= 0 && j.falta < j.esc.length;

// Los escudos de las carpetas que usa una edición se piden al abrirla, así quedan guardados para jugar sin señal en
// la cancha (los guarda sw.js, y pasan de una versión a la siguiente: PF, 17/12/2026).
function guardarEscudosSinSenal(ed) {
    if (!navigator.onLine) return;
    const srcs = new Set((ed.jugadores ?? []).flatMap((j) => (j.esc ?? []).map((e) => e.src)).filter((s) => s?.startsWith('escudos-pf/')));
    for (const s of srcs) fetch(s).catch(() => {});
}

// Las imágenes de una edición: el fondo, las fotos y los escudos subidos (claves «falta:<edición>:…»).
const claveFondo = (ed) => `falta:${ed}:fondo`;
const claveBandera = (ed) => `falta:${ed}:bandera`; // la imagen del marco con forma «Bandera», si se subió una
// La bandera del marco: la del país elegido (ed.marco.pais, de banderas-h/, las horizontales de PF, que andan sin
// señal) o, si no se eligió país, la que se subió.
function banderaDe(ed, imgs) {
    const pais = ed?.marco?.pais;
    if (pais && BANDERAS_H.includes(pais)) return encodeURI(`banderas-h/${pais}.webp`);
    return imgs.get(claveBandera(ed.id)) ?? null;
}
const claveFoto = (ed, j) => `falta:${ed}:foto:${j}`;
const claveFondoJugador = (ed, j) => `falta:${ed}:fondo-jugador:${j}`;
const claveEscudo = (ed, n) => `falta:${ed}:escudo:${n}`;
async function imagenesDe(ed) {
    const lista = await fotosQueEmpiezan(`falta:${ed}:`);
    return new Map(lista.map((f) => [f.clave, f.foto]));
}
// El src de un escudo: los de las carpetas, su archivo; los subidos, «idb:<clave>», que se busca en las imágenes.
const srcDe = (src, imgs) => (src?.startsWith('idb:') ? imgs.get(src.slice(4)) ?? '' : src ?? '');
const srcCarpeta = (carpeta, nombre) => encodeURI(`escudos-pf/${carpeta}/${nombre}.webp`);

// Achica una imagen subida: el fondo hasta 1920 de ancho en JPEG; las fotos y los escudos, sin el aire transparente
// de alrededor y hasta `lado`, en WebP (o PNG si el navegador no hace WebP).
// La foto de un jugador puesta después, en la pantalla de la ronda (PF, 17/12/2026: «muchas veces capaz que grabemos sin
// la foto del jugador y después se la agregamos»): se achica igual que en la edición y queda también en ese jugador de
// la edición (si sigue estando), así la próxima ronda ya sale con ella.
export const fotoDeJugador = (archivo) => achicar(archivo, { lado: 700, recortar: true });
export function guardarMoverDeJugador(edId, jid, mover) {
    const ed = edicionDe(edId);
    const j = ed?.jugadores?.find((x) => x.id === jid);
    if (!j) return false;
    if (mover?.x || mover?.y) j.mover = { x: mover.x, y: mover.y };
    else delete j.mover;
    guardarEdicion(ed);
    return true;
}
export async function guardarFotoDeJugador(edId, jid, foto) {
    if (!edicionDe(edId)?.jugadores?.some((j) => j.id === jid)) return false;
    await guardarFoto(claveFoto(edId, jid), foto, { fecha: Date.now() });
    guardarMoverDeJugador(edId, jid, null); // una foto nueva arranca en el medio
    return true;
}

function achicar(archivo, { lado, recortar = false, jpeg = false }) {
    return new Promise((ok, mal) => {
        const url = URL.createObjectURL(archivo);
        const im = new Image();
        im.onload = () => {
            let [sx, sy, sw, sh] = [0, 0, im.naturalWidth, im.naturalHeight];
            if (recortar) {
                const k = Math.min(1, 400 / Math.max(sw, sh));
                const m = document.createElement('canvas');
                m.width = Math.max(1, Math.round(sw * k));
                m.height = Math.max(1, Math.round(sh * k));
                const mc = m.getContext('2d', { willReadFrequently: true });
                mc.drawImage(im, 0, 0, m.width, m.height);
                const d = mc.getImageData(0, 0, m.width, m.height).data;
                let x0 = m.width, y0 = m.height, x1 = -1, y1 = -1;
                for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) if (d[(y * m.width + x) * 4 + 3] > 12) {
                    if (x < x0) x0 = x;
                    if (x > x1) x1 = x;
                    if (y < y0) y0 = y;
                    if (y > y1) y1 = y;
                }
                if (x1 >= 0) {
                    sx = Math.max(0, Math.floor((x0 - 1) / k));
                    sy = Math.max(0, Math.floor((y0 - 1) / k));
                    sw = Math.min(im.naturalWidth, Math.ceil((x1 + 2) / k)) - sx;
                    sh = Math.min(im.naturalHeight, Math.ceil((y1 + 2) / k)) - sy;
                }
            }
            const e = Math.min(1, jpeg ? lado / sw : lado / Math.max(sw, sh));
            const c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(sw * e));
            c.height = Math.max(1, Math.round(sh * e));
            const cc = c.getContext('2d');
            cc.imageSmoothingQuality = 'high';
            cc.drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height);
            URL.revokeObjectURL(url);
            if (jpeg) return ok(c.toDataURL('image/jpeg', 0.9));
            const webp = c.toDataURL('image/webp', 0.92);
            ok(webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/png'));
        };
        im.onerror = () => {
            URL.revokeObjectURL(url);
            mal(new Error('No se pudo abrir esa imagen.'));
        };
        im.src = url;
    });
}

// Estas pantallas escuchan cambios en #app (onchange, oninput…): al ir a otra pantalla se sacan, para que no
// agarren los campos de otro formato (salirDeFalta, que app.js llama en cada cambio de pantalla).
let escuchando = null;
function escuchar(app) {
    escuchando = app;
}
function dejarDeEscuchar() {
    if (!escuchando) return;
    escuchando.onchange = escuchando.oninput = escuchando.onfocusin = escuchando.onpointerdown = null;
    escuchando = null;
}

// ---------- Lista de ediciones ----------
export function faltaEdiciones(app) {
    app.onclick = null;
    const todas = ediciones();
    const tarjetas = todas.map((ed) => {
        const t = tonosDe(ed);
        const n = (ed.jugadores ?? []).length;
        return `<a class="club" href="#/falta/${encodeURIComponent(ed.id)}">
  <span class="franjas"><span style="background:${t.marco}"></span><span style="background:${t.placa}"></span><span style="background:${t.sombra}"></span></span>
  <strong>${esc(ed.nombre || 'Sin nombre')}</strong>
  <small>${n} ${n === 1 ? 'jugador' : 'jugadores'}</small>
</a>`;
    }).join('');
    app.innerHTML = `
<section class="pagina falta-inicio">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="marca">PF CANCHA</p></div>
  <p class="paso">CON EL CELULAR ACOSTADO</p>
  <h1 class="titulo">¿Qué equipo falta?</h1>
  <p class="bajada">La carrera de un jugador con un escudo tapado: el hincha dice cuál falta. Cada edición (por ejemplo, «Colombianos») tiene su fondo, sus colores y sus jugadores.</p>
  ${todas.length ? `<div class="clubes">${tarjetas}</div>` : '<p class="nota">Todavía no hay ediciones. Creá la primera acá abajo.</p>'}
  <form class="cat-nombre falta-nueva" id="falta-nueva">
    <input id="falta-nueva-nombre" type="text" placeholder="Nombre de la edición nueva" aria-label="Nombre de la edición nueva" maxlength="40">
    <button class="boton" type="submit">+ Crear</button>
  </form>
  <div class="falta-archivos">
    <label class="boton gris">Recibir edición<input id="falta-recibir" type="file" accept=".json,application/json" hidden></label>
    ${todas.length ? '<button class="boton gris" type="button" id="falta-guardar-todas">Guardar todas</button>' : ''}
  </div>
  <p class="ronda-nota falta-archivo-nota" id="falta-archivo-nota" role="status" hidden></p>
</section>`;
    document.getElementById('falta-nueva').onsubmit = (e) => {
        e.preventDefault();
        const nombre = document.getElementById('falta-nueva-nombre').value.trim();
        if (!nombre) return document.getElementById('falta-nueva-nombre').focus();
        const ed = { id: nuevoId('e'), nombre, tonos: null, jugadores: [] };
        guardarEdicion(ed);
        location.hash = `#/falta/${encodeURIComponent(ed.id)}`;
    };
    const decir = notaEn('falta-archivo-nota');
    // Las imágenes de todas se piden ya, así al tocar «Guardar todas» el archivo sale en el momento (el iPhone solo deja
    // abrir el menú de compartir enseguida del toque).
    const imagenesDeTodas = todas.length ? fotosQueEmpiezan('falta:') : null;
    const guardarTodas = document.getElementById('falta-guardar-todas');
    if (guardarTodas) guardarTodas.onclick = async () => {
        try {
            const fotos = await imagenesDeTodas;
            const lista = ediciones().map((ed) => ({ ed, imgs: new Map(fotos.filter((f) => f.clave.startsWith(`falta:${ed.id}:`)).map((f) => [f.clave, f.foto])) }));
            const dia = new Date().toISOString().slice(0, 10);
            entregar(archivoDeEdiciones(lista, nombreDeArchivo(`Ediciones ${dia}`)), decir, lista.length);
        } catch (err) {
            decir(`No se pudo armar el archivo (${err?.message || err}). Mandale una captura de esto a Claude.`, true);
        }
    };
    document.getElementById('falta-recibir').onchange = async (e) => {
        const archivo = e.target.files?.[0];
        e.target.value = '';
        if (archivo) await recibir(app, archivo, decir);
    };
}

// ---------- La papelera (js/papelera.js) ----------
// Las imágenes de lo que está en la papelera quedan guardadas hasta que se borra del todo. Al borrar del todo, solo se
// borran si no volvió a aparecer lo mismo (por ejemplo, la edición recibida de nuevo con «Recibir edición»).
registrarEnPapelera('falta-edicion', {
    rotulo: (it) => `Edición de «¿Qué equipo falta?» · ${(it.edicion?.jugadores ?? []).length} jugadores`,
    recuperar: (it) => {
        if (edicionDe(it.edicion.id)) return `«${it.nombre}» ya está en tus ediciones.`;
        guardarEdicion(it.edicion);
        return '';
    },
    borrar: (it) => {
        if (edicionDe(it.edicion.id)) return;
        fotosQueEmpiezan(`falta:${it.edicion.id}:`).then((fs) => fs.forEach((f) => borrarFoto(f.clave).catch(() => {})));
    }
});
registrarEnPapelera('falta-jugador', {
    rotulo: (it) => `Jugador de «${it.nombreEdicion}» (¿Qué equipo falta?)`,
    recuperar: (it) => {
        const ed = edicionDe(it.edicion);
        if (!ed) return `Primero recuperá la edición «${it.nombreEdicion}».`;
        if ((ed.jugadores ?? []).some((j) => j.id === it.jugador.id)) return `${it.nombre} ya está en «${ed.nombre}».`;
        ed.jugadores = ed.jugadores ?? [];
        ed.jugadores.splice(Math.min(it.pos, ed.jugadores.length), 0, it.jugador);
        guardarEdicion(ed);
        return '';
    },
    borrar: (it) => {
        const ed = edicionDe(it.edicion);
        if (ed?.jugadores?.some((j) => j.id === it.jugador.id)) return;
        borrarFoto(claveFoto(it.edicion, it.jugador.id)).catch(() => {});
        borrarFoto(claveFondoJugador(it.edicion, it.jugador.id)).catch(() => {});
    }
});

// ---------- Compartir y recibir ediciones (el archivo, en falta-archivo.js) ----------
function notaEn(id) {
    return (texto, mal) => {
        const nota = document.getElementById(id);
        if (!nota) return;
        nota.hidden = false;
        nota.classList.toggle('rojo', !!mal);
        nota.textContent = texto;
    };
}
// Como «Guardar en Archivos» de las rondas: en el celular, el menú de compartir; en la compu, a Descargas (compartir.js).
function entregar(archivo, decir, cuantas) {
    entregarArchivo(archivo, decir, { que: cuantas === 1 ? 'la edición' : 'las ediciones', donde: '¿Qué equipo falta? › «Recibir edición»' });
}

// Si ya está (el mismo id: se la pasó uno mismo o se la devolvió un amigo), pregunta. Devuelve 'reemplazar', 'copia' o
// 'cancelar' (también si cierra la hoja sin elegir).
function preguntar(app, nombre, copia, varias) {
    return new Promise((ok) => {
        let que = 'cancelar';
        abrirHoja(app, {
            armar: () => ({
                titulo: `«${nombre}» ya está`,
                cuerpo:
                    opcion('data-que="reemplazar"', 'Reemplazar', 'Queda la que llegó. La que tenías se borra, con sus fotos.', false) +
                    opcion('data-que="copia"', 'Guardar como copia', `Quedan las dos: la que llegó se llama «${copia}».`, false) +
                    opcion('data-que="cancelar"', varias ? 'No guardar esta' : 'Cancelar', varias ? 'Sigue con las demás.' : 'No se guarda nada.', false)
            }),
            tocar: (e) => {
                const b = e.target.closest('[data-que]');
                if (!b) return;
                que = b.dataset.que;
                return 'cerrar';
            },
            alCerrar: () => ok(que)
        });
    });
}

// Guarda una edición que llegó: primero las imágenes y después la edición; si no hay lugar, no queda nada a medias
// (salvo al reemplazar, donde las imágenes que ya se pisaron quedan, y la edición sigue como estaba).
async function guardarRecibida(ed, imagenes, reemplazar) {
    const prefijo = `falta:${ed.id}:`;
    const viejas = reemplazar ? (await fotosQueEmpiezan(prefijo)).map((f) => f.clave) : [];
    const puestas = [];
    try {
        for (const [clave, foto] of Object.entries(imagenes)) {
            await guardarFoto(prefijo + clave, foto, { fecha: Date.now() });
            puestas.push(prefijo + clave);
        }
        const todas = ediciones();
        const i = todas.findIndex((x) => x.id === ed.id);
        i >= 0 ? (todas[i] = ed) : todas.push(ed);
        localStorage.setItem(CLAVE, JSON.stringify(todas));
    } catch (err) {
        if (!reemplazar) for (const c of puestas) borrarFoto(c).catch(() => {});
        throw err;
    }
    for (const c of viejas) if (!puestas.includes(c)) borrarFoto(c).catch(() => {});
}

async function recibir(app, archivo, decir) {
    let lista;
    try {
        lista = leerEdiciones(await archivo.text());
    } catch (err) {
        return decir(err?.message || 'No se pudo abrir ese archivo.', true);
    }
    const hechas = [];
    for (const { ed, imagenes } of lista) {
        const ya = edicionDe(ed.id);
        let que = 'nueva';
        if (ya) {
            que = await preguntar(app, ya.nombre, nombreDeCopia(ed.nombre, ediciones().map((x) => x.nombre)), lista.length > 1);
            if (que === 'cancelar') continue;
        }
        let final = ed;
        if (que === 'copia') {
            final = conOtroId(ed, nuevoId('e'));
            final.nombre = nombreDeCopia(ed.nombre, ediciones().map((x) => x.nombre));
        }
        try {
            await guardarRecibida(final, imagenes, que === 'reemplazar');
        } catch {
            decir(`No se pudo guardar «${final.nombre}»: no hay lugar en este ${matchMedia('(pointer: fine)').matches ? 'equipo' : 'celular'}. Liberá espacio y probá de nuevo.${hechas.length ? ` Las anteriores sí quedaron.` : ''}`, true);
            if (hechas.length && location.hash === '#/falta') faltaEdiciones(app);
            return;
        }
        hechas.push({ ed: final, que });
    }
    if (!hechas.length) return decir('No se guardó nada.');
    if (lista.length === 1) return (location.hash = `#/falta/${encodeURIComponent(hechas[0].ed.id)}`);
    if (location.hash === '#/falta') faltaEdiciones(app);
    const cuenta = (q) => hechas.filter((h) => h.que === q).length;
    const n = hechas.length;
    const partes = [[cuenta('nueva'), 'nueva', 'nuevas'], [cuenta('reemplazar'), 'reemplazada', 'reemplazadas'], [cuenta('copia'), 'como copia', 'como copia']]
        .filter(([k]) => k)
        .map(([k, uno, varios]) => (n === 1 ? uno : `${k} ${k === 1 ? uno : varios}`));
    notaEn('falta-archivo-nota')(`Listo: ${n === 1 ? 'llegó 1 edición' : `llegaron ${n} ediciones`} (${partes.join(', ')}).`);
}

// ---------- Una edición: el fondo, los colores y los jugadores ----------
let pipeta = { pais: '', a: 'marco' };
const LUGARES = [['marco', 'Marco'], ['placa', 'Placa'], ['sombra', 'Sombra']];
// Los colores de la edición con los del marco (marco2 y marco3), si los tiene: así viajan a la ronda y al video.
const HEX = /^#[0-9A-F]{6}$/i;
function tonosCompletos(ed) {
    const t = { ...tonosDe(ed) };
    for (const k of ['marco2', 'marco3']) if (HEX.test(ed?.tonos?.[k] ?? '')) t[k] = ed.tonos[k].toUpperCase();
    return t;
}
// Los colores que se eligen en «El marco y los colores», según la forma: los del marco que usa, la placa y la sombra.
function lugaresDe(ed) {
    const m = marcoDe(ed);
    const marco = m.colores.length === 1 ? [['marco', 'Marco']] : m.colores.map((_, i) => [i ? `marco${i + 1}` : 'marco', `Marco ${i + 1}`]);
    return [...marco, ['placa', 'Placa'], ['sombra', 'Sombra']];
}

export async function faltaEdicion(app, id) {
    let ed = edicionDe(id);
    if (!ed) return (location.hash = '#/falta');
    // Los jugadores que quedaron vacíos (se entró a «Sumar jugador» y no se puso nada) se van.
    const vacios = (ed.jugadores ?? []).filter((j) => !j.nombre?.trim() && !j.esc?.length);
    if (vacios.length) {
        ed.jugadores = ed.jugadores.filter((j) => !vacios.includes(j));
        guardarEdicion(ed);
        for (const j of vacios) {
            borrarFoto(claveFoto(ed.id, j.id)).catch(() => {});
            borrarFoto(claveFondoJugador(ed.id, j.id)).catch(() => {});
        }
    }
    const hash = location.hash;
    const imgs = await imagenesDe(ed.id);
    if (location.hash !== hash) return; // se fue mientras cargaba
    guardarEscudosSinSenal(ed);
    const pintar = () => {
        ed = edicionDe(id);
        if (!ed) return;
        const y = window.scrollY;
        pintarEdicion(app, ed, imgs);
        window.scrollTo(0, y);
    };
    pintarEdicion(app, ed, imgs);
    escuchar(app);

    app.onclick = async (e) => {
        ed = edicionDe(id);
        if (!ed) return;
        if (e.target.closest('[data-jugar]')) {
            if (!(ed.jugadores ?? []).some(listo)) return e.preventDefault();
            if (conMicrofono()) prenderMicrofono();
            return;
        }
        const ajuste = e.target.closest('[data-ajuste]')?.dataset.ajuste;
        if (ajuste === 'reloj') {
            return abrirRelojFijo(app, { relojes: RELOJES, actual: () => leer(CLAVE_RELOJ, 0), elegir: (v) => guardar(CLAVE_RELOJ, v), alCerrar: pintar });
        }
        if (ajuste) return abrirAjusteComun(app, ajuste, pintar);
        const mover = e.target.closest('[data-mover]');
        if (mover) {
            const [k, d] = mover.dataset.mover.split(':').map(Number);
            const js = ed.jugadores;
            if (k + d < 0 || k + d >= js.length) return;
            [js[k], js[k + d]] = [js[k + d], js[k]];
            guardarEdicion(ed);
            return pintar();
        }
        const sacar = e.target.closest('[data-sacar-jugador]');
        if (sacar) {
            const pos = Number(sacar.dataset.sacarJugador);
            const j = ed.jugadores[pos];
            if (!j || !confirm(`¿Sacar a ${j.nombre || 'este jugador'} de la edición? Va a la papelera con su foto, su fondo y sus equipos: lo podés recuperar durante ${DIAS_EN_PAPELERA} días.`)) return;
            ed.jugadores = ed.jugadores.filter((x) => x !== j);
            guardarEdicion(ed);
            const it = aLaPapelera({ tipo: 'falta-jugador', nombre: j.nombre || 'Sin nombre', edicion: ed.id, nombreEdicion: ed.nombre, pos, jugador: j });
            avisarBorrado(`Se sacó a ${j.nombre || 'este jugador'}`, async () => {
                const porque = await recuperarItem(it.id);
                if (!porque && location.hash === hash) pintar();
                return porque;
            });
            return pintar();
        }
        if (e.target.closest('[data-sacar-fondo]')) {
            await borrarFoto(claveFondo(ed.id)).catch(() => {});
            imgs.delete(claveFondo(ed.id));
            delete ed.encuadre;
            guardarEdicion(ed);
            return pintar();
        }
        if (e.target.closest('[data-compartir-edicion]')) {
            const decir = notaEn('falta-compartir-nota');
            try {
                return entregar(archivoDeEdiciones([{ ed, imgs }], nombreDeArchivo(ed.nombre)), decir, 1);
            } catch (err) {
                return decir(`No se pudo armar el archivo (${err?.message || err}). Mandale una captura de esto a Claude.`, true);
            }
        }
        if (e.target.closest('[data-duplicar-edicion]')) {
            const nueva = conOtroId(ed, nuevoId('e'));
            nueva.nombre = nombreDeCopia(ed.nombre, ediciones().map((x) => x.nombre));
            try {
                for (const [clave, foto] of imgs) await guardarFoto(clave.replace(`falta:${ed.id}:`, `falta:${nueva.id}:`), foto, { fecha: Date.now() });
                guardarEdicion(nueva);
            } catch {
                return alert('No se pudo duplicar: no hay lugar. Liberá espacio y probá de nuevo.');
            }
            return (location.hash = `#/falta/${encodeURIComponent(nueva.id)}`);
        }
        const forma = e.target.closest('[data-forma]')?.dataset.forma;
        if (forma) {
            ed.marco = { ...ed.marco, forma };
            guardarEdicion(ed);
            return pintar();
        }
        if (e.target.closest('[data-marco-tres]')) {
            ed.marco = { ...ed.marco, tres: !marcoDe(ed).tres };
            guardarEdicion(ed);
            return pintar();
        }
        if (e.target.closest('[data-tonos-cero]')) {
            ed.tonos = null;
            ed.marco = null;
            guardarEdicion(ed);
            return pintar();
        }
        if (e.target.closest('[data-borrar-edicion]')) {
            if (!confirm(`¿Borrar la edición «${ed.nombre}»? Va a la papelera con su fondo, sus jugadores y sus fotos: la podés recuperar durante ${DIAS_EN_PAPELERA} días. Las rondas que ya jugaste quedan.`)) return;
            guardar(CLAVE, ediciones().filter((x) => x.id !== ed.id));
            const it = aLaPapelera({ tipo: 'falta-edicion', nombre: ed.nombre, edicion: ed });
            location.hash = '#/falta';
            avisarBorrado(`Se borró «${ed.nombre}»`, async () => {
                const porque = await recuperarItem(it.id);
                if (!porque) location.hash = `#/falta/${encodeURIComponent(ed.id)}`;
                return porque;
            });
        }
    };
    app.onchange = async (e) => {
        ed = edicionDe(id);
        if (!ed) return;
        if (e.target.id === 'falta-nombre') {
            ed.nombre = e.target.value.trim() || ed.nombre;
            guardarEdicion(ed);
            return pintar();
        }
        if (e.target.id === 'falta-fondo-archivo') {
            const archivo = e.target.files?.[0];
            e.target.value = '';
            if (!archivo) return;
            try {
                const foto = await achicar(archivo, { lado: 1920, jpeg: true });
                await guardarFoto(claveFondo(ed.id), foto, { fecha: Date.now() });
                imgs.set(claveFondo(ed.id), foto);
                delete ed.encuadre; // un fondo nuevo arranca como entra
                guardarEdicion(ed);
            } catch (err) {
                alert(err.message || 'No se pudo subir esa imagen.');
            }
            return pintar();
        }
        if (e.target.id === 'falta-bandera-archivo') {
            const archivo = e.target.files?.[0];
            e.target.value = '';
            if (!archivo) return;
            try {
                const foto = await achicar(archivo, { lado: 1920, jpeg: true });
                await guardarFoto(claveBandera(ed.id), foto, { fecha: Date.now() });
                imgs.set(claveBandera(ed.id), foto);
                ed.marco = { ...ed.marco, pais: '' }; // la subida le gana al país
                guardarEdicion(ed);
            } catch (err) {
                alert(err.message || 'No se pudo subir esa imagen.');
            }
            return pintar();
        }
        if (e.target.id === 'falta-bandera-pais') {
            ed.marco = { ...ed.marco, pais: e.target.value };
            guardarEdicion(ed);
            return pintar();
        }
        if (e.target.dataset?.opacidad === 'edicion') {
            ed.opacidad = Number(e.target.value);
            delete ed.aclarar;
            guardarEdicion(ed);
            return pintar();
        }
        const lugar = e.target.dataset?.lugar;
        if (lugar && e.target.type === 'color') {
            ed.tonos = { ...tonosCompletos(ed), [lugar]: e.target.value.toUpperCase() };
            guardarEdicion(ed);
            return pintar();
        }
        if (e.target.id === 'falta-pipeta-pais') {
            pipeta.pais = e.target.value;
            return pintar();
        }
        const cuantos = e.target.dataset?.cuantos; // «cantidad» (bastones) o «franjas»
        if (cuantos) {
            ed.marco = { ...ed.marco, [cuantos]: Number(e.target.value) };
            guardarEdicion(ed);
            return pintar();
        }
    };
    // Mientras se mueve la opacidad, la miniatura del fondo cambia en vivo (se guarda al soltar).
    app.oninput = (e) => {
        if (e.target.dataset?.opacidad) moverOpacidad(e.target, imgs.get(claveFondo(id)));
        const cuantos = e.target.dataset?.cuantos;
        if (cuantos) {
            const actual = edicionDe(id);
            const n = Number(e.target.value);
            e.target.previousElementSibling.querySelector('b').textContent = n;
            dibujarMarcoChico({ ...actual, marco: { ...actual.marco, [cuantos]: n } }, imgs.get(claveFondo(id)), banderaDe(actual, imgs));
        }
    };
    app.onfocusin = (e) => {
        const lugar = e.target.dataset?.lugar;
        if (!lugar || !pipeta.pais) return;
        pipeta.a = lugar;
        for (const l of document.querySelectorAll('.falta-tonos label')) l.classList.toggle('apuntado', l.contains(e.target));
    };
    app.onpointerdown = (e) => {
        const lugar = e.target.closest('label[data-label-lugar]')?.dataset.labelLugar;
        if (lugar && pipeta.pais) {
            pipeta.a = lugar;
            for (const l of document.querySelectorAll('.falta-tonos label')) l.classList.toggle('apuntado', l.dataset.labelLugar === lugar);
        }
    };
}

function pintarEdicion(app, ed, imgs) {
    const t = tonosCompletos(ed);
    const m = marcoDe(ed);
    const fondo = imgs.get(claveFondo(ed.id));
    const js = ed.jugadores ?? [];
    const listos = js.filter(listo).length;
    const filas = js.map((j, k) => {
        const foto = imgs.get(claveFoto(ed.id, j.id));
        const carrera = (j.esc ?? []).map((e, i) => (i === j.falta ? '?' : e.club)).join(' → ');
        const falta = j.esc?.[j.falta]?.club;
        const aviso = !j.nombre?.trim() ? 'Falta el nombre' : (j.esc?.length ?? 0) < 2 ? 'Faltan los equipos (al menos 2)' : !listo(j) ? 'Falta elegir cuál se tapa' : '';
        return `<div class="falta-jugador${aviso ? ' incompleto' : ''}">
  <span class="turno">${k + 1}</span>
  <span class="falta-cara">${foto ? `<img src="${foto}" alt="">` : ''}</span>
  <a class="datos" href="#/falta/${encodeURIComponent(ed.id)}/jugador/${encodeURIComponent(j.id)}"><b>${esc(j.nombre || 'Sin nombre')}</b><small>${aviso ? `<em>${esc(aviso)}</em>` : `${imgs.has(claveFondoJugador(ed.id, j.id)) ? 'Fondo propio · ' : ''}${esc(carrera)} · falta ${esc(falta)}`}</small></a>
  <span class="falta-botones">
    <button data-mover="${k}:-1" aria-label="Más arriba"${k === 0 ? ' disabled' : ''}>↑</button>
    <button data-mover="${k}:1" aria-label="Más abajo"${k === js.length - 1 ? ' disabled' : ''}>↓</button>
    <button data-sacar-jugador="${k}" aria-label="Sacar">×</button>
  </span>
</div>`;
    }).join('');
    const quien = lugaresDe(ed).find(([k]) => k === pipeta.a)?.[1] ?? '';
    const fichas = htmlFichas([fichaReloj(leer(CLAVE_RELOJ, 0)), fichaSonidos(), fichaMicrofono()]);
    app.innerHTML = `
<section class="pagina falta-pagina">
  <div class="arriba"><a class="volver" href="#/falta">${flecha} Ediciones</a><p class="paso" style="margin:0">¿QUÉ EQUIPO FALTA?</p></div>
  <label class="cat-campo cat-titulo falta-titulo"><span>Nombre de la edición</span><input id="falta-nombre" type="text" value="${esc(ed.nombre)}" maxlength="40"></label>
  <div class="cat-bloques">
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>1</span>El fondo</h2>${fondo ? '<button class="ronda-texto" data-sacar-fondo>Sacar</button>' : ''}</div>
      <div class="falta-fondo-fila">
        ${fondo ? lienzoFondo('edicion') : '<span class="falta-fondo">Sin fondo</span>'}
        <label class="boton falta-subir">${fondo ? 'Cambiar el fondo' : '+ Subir el fondo'}<input id="falta-fondo-archivo" type="file" accept="image/*" hidden></label>
      </div>
      ${fondo ? htmlEncuadre('edicion') : ''}
      ${fondo ? controlOpacidad('edicion', opacidadDe(ed)) : ''}
      <p class="cat-bloque-nota">Lo armás en Canva, en 1920 × 1080 («Presentación 16:9»). Va en todos los jugadores que no tengan un fondo propio (se lo ponés en cada jugador). Va aclarado: un blanco atrás y la foto encima al porcentaje que elijas (20 %, como en tus gráficas de Canva; en 100 %, tal cual, si ya viene aclarado). El marco tapa un borde finito: no pongas nada importante pegado a los bordes.</p>
    </section>
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>2</span>El marco y los colores</h2>${ed.tonos || ed.marco ? '<button class="ronda-texto" data-tonos-cero>Volver a los de siempre</button>' : ''}</div>
      <div class="falta-marco-fila">
        <canvas id="falta-marco-vista" width="384" height="216" aria-label="Cómo queda el marco"></canvas>
        <div class="falta-formas" role="radiogroup" aria-label="Forma del marco">${[...FORMAS_VIEJAS.filter(([k]) => k === m.forma), ...FORMAS_MARCO].map(([k, rotulo]) => `<button class="chip${m.forma === k ? ' activo' : ''}" role="radio" aria-checked="${m.forma === k}" data-forma="${k}">${rotulo}</button>`).join('')}</div>
      </div>
      ${m.forma === 'bandera' ? `<div class="falta-marco-opciones"><select id="falta-bandera-pais" class="falta-bandera-pais" aria-label="La bandera del marco"><option value="">${imgs.has(claveBandera(ed.id)) ? 'La que subiste' : 'Elegí el país…'}</option>${BANDERAS_H.map((n) => `<option${n === ed.marco?.pais ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select><label class="boton gris falta-subir">${imgs.has(claveBandera(ed.id)) ? 'Subir otra' : '+ Subir una'}<input id="falta-bandera-archivo" type="file" accept="image/*" hidden></label></div>` : ''}
      ${['franjas', 'bastones', 'banda'].includes(m.forma) ? `<div class="falta-marco-opciones"><button class="chip${m.tres ? ' activo' : ''}" data-marco-tres aria-pressed="${m.tres}">${m.tres ? '✓ ' : ''}Con un tercer color</button>${m.forma === 'bastones' ? `<label class="falta-opacidad"><span>Bastones: <b>${m.cantidad}</b></span><input id="falta-bastones" data-cuantos="cantidad" type="range" min="${BASTONES_MIN}" max="${BASTONES_MAX}" step="1" value="${m.cantidad}"></label>` : ''}${m.forma === 'franjas' ? `<label class="falta-opacidad"><span>Franjas: <b>${m.franjas}</b></span><input id="falta-franjas" data-cuantos="franjas" type="range" min="2" max="${FRANJAS_MAX}" step="1" value="${m.franjas}"></label>` : ''}</div>` : ''}
      <span class="cat-tonos-fila falta-tonos">${lugaresDe(ed).map(([k, rotulo]) => `<label data-label-lugar="${k}"${pipeta.pais && pipeta.a === k ? ' class="apuntado"' : ''}><input type="color" data-lugar="${k}" value="${(t[k] ?? (k === 'marco2' ? m.colores[1] : m.colores[2])).toLowerCase()}"> ${rotulo}</label>`).join('')}<span class="cat-pipeta">${pipeta.pais ? `<canvas id="falta-pipeta-lienzo" width="200" height="200" title="Tocá la bandera: el color va a ${esc(quien)}" aria-label="Bandera: tocala para tomar un color"></canvas>` : ''}<select id="falta-pipeta-pais" aria-label="Colores de una bandera"><option value="">Colores de una bandera…</option>${BANDERAS.map((n) => `<option${n === pipeta.pais ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></span></span>
      <p class="cat-bloque-nota">${pipeta.pais ? 'Tocá la bandera y el color va al marcado. ' : ''}La forma y los colores del marco, la placa del nombre y su sombra. Franjas: horizontales. Bastones: verticales. Banda: en diagonal, en dos esquinas. Bandera: elegís el país y su bandera llena todo el marco; si no está, subís una horizontal (la ideal, 1920 × 1080). La letra de la placa se pone oscura o blanca sola.</p>
    </section>
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>3</span>Los jugadores</h2></div>
      <p class="cat-bloque-nota">Salen en este orden. Tocá uno para cambiar su foto, sus equipos o cuál se tapa.</p>
      <div class="falta-jugadores">${filas}</div>
      <a class="boton falta-sumar" href="#/falta/${encodeURIComponent(ed.id)}/jugador/nuevo">+ Sumar jugador</a>
    </section>
  </div>
  <div class="falta-pie-botones">
    <button class="boton gris" type="button" data-compartir-edicion>Compartir edición</button>
    <button class="boton gris" type="button" data-duplicar-edicion>Duplicar edición</button>
  </div>
  <p class="ronda-nota falta-archivo-nota" id="falta-compartir-nota" role="status" hidden></p>
  <button class="ronda-texto falta-borrar" data-borrar-edicion>Borrar la edición</button>
</section>
<div class="barra-abajo"><div class="barra-tanda">
  ${fichas}
  <div class="barra-fila">
    <p class="contador"><b>${listos}</b><br>${listos === 1 ? 'jugador' : 'jugadores'}</p>
    <a class="boton gris${listos ? '' : ' apagado'}" href="#/falta/${encodeURIComponent(ed.id)}/video">Cargar video</a>
    <a class="boton${listos ? '' : ' apagado'}" href="#/falta/${encodeURIComponent(ed.id)}/jugar" data-jugar>A jugar</a>
  </div>
</div></div>`;
    dibujarPipeta(ed, () => {
        const y = window.scrollY;
        pintarEdicion(app, edicionDe(ed.id), imgs);
        window.scrollTo(0, y);
    });
    dibujarMarcoChico(ed, fondo, banderaDe(ed, imgs));
    if (fondo) prepararEncuadre({
        cual: 'edicion',
        src: fondo,
        opacidad: () => opacidadDe(edicionDe(ed.id)),
        leer: () => edicionDe(ed.id)?.encuadre,
        guardar: (encuadre) => {
            const e2 = edicionDe(ed.id);
            if (!e2) return;
            if (encuadre) e2.encuadre = encuadre;
            else delete e2.encuadre;
            guardarEdicion(e2);
        },
        alCambiar: () => {
            const e2 = edicionDe(ed.id);
            if (e2) dibujarMarcoChico(e2, fondo, banderaDe(e2, imgs));
        }
    });
}

// La vista chica del marco: la forma con sus colores y, adentro, el fondo de la edición aclarado como va en el video.
function dibujarMarcoChico(ed, fondo, bandera) {
    const lienzo = document.getElementById('falta-marco-vista');
    if (!lienzo) return;
    const c = lienzo.getContext('2d');
    let imBandera = null;
    const pintar = (im) => {
        c.setTransform(lienzo.width / 694, 0, 0, lienzo.height / 390, 0, 0);
        pintarMarco(c, marcoDe(ed), 694, 390, imBandera);
        pintarFondo(c, im, opacidadDe(ed), ed.encuadre);
    };
    const cargar = (src) => new Promise((ok) => {
        if (!src) return ok(null);
        const im = new Image();
        im.onload = () => ok(im);
        im.onerror = () => ok(null);
        im.src = src;
    });
    Promise.all([cargar(fondo), cargar(marcoDe(ed).forma === 'bandera' ? bandera : null)]).then(([im, b]) => {
        imBandera = b;
        pintar(im);
    });
}

// La pipeta de la bandera (como en la pirámide): tocando la bandera, el color de ese punto va al color marcado y la
// marca pasa al siguiente.
function dibujarPipeta(ed, repintar) {
    const lienzo = document.getElementById('falta-pipeta-lienzo');
    if (!lienzo || !pipeta.pais) return;
    const im = new Image();
    im.onload = () => {
        const c = lienzo.getContext('2d', { willReadFrequently: true });
        c.clearRect(0, 0, lienzo.width, lienzo.height);
        c.drawImage(im, 0, 0, lienzo.width, lienzo.height);
    };
    im.src = encodeURI(`banderas/${pipeta.pais}.webp`);
    lienzo.onclick = (e) => {
        const r = lienzo.getBoundingClientRect();
        const x = Math.floor(((e.clientX - r.left) / r.width) * lienzo.width), y = Math.floor(((e.clientY - r.top) / r.height) * lienzo.height);
        const [R, G, B, A] = lienzo.getContext('2d', { willReadFrequently: true }).getImageData(x, y, 1, 1).data;
        if (A < 200) return; // afuera del círculo de la bandera
        const hex = `#${[R, G, B].map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
        const actual = edicionDe(ed.id);
        actual.tonos = { ...tonosCompletos(actual), [pipeta.a]: hex };
        guardarEdicion(actual);
        const lugares = lugaresDe(actual).map(([k]) => k);
        pipeta.a = lugares[(lugares.indexOf(pipeta.a) + 1) % lugares.length];
        repintar();
    };
}

// ---------- La vista previa (PF, 16/12/2026): el tablero como va a salir en el video, mientras se arma ----------
// «Antes»: con el «?»; «Con ACERTÓ»: con el escudo ya aparecido. Se dibuja con el mismo motor del video
// (js/falta-video.js), con el fondo (el propio del jugador o el de la edición) y los colores de la edición.
let vistaAcerto = false;
let vistaTurno = 0;
function rondaDeVista(ed, j, imgs) {
    return {
        edicion: ed.id,
        fondo: imgs.get(claveFondo(ed.id)) ?? null,
        opacidad: opacidadDe(ed),
        encuadre: ed.encuadre ?? null,
        tonos: tonosCompletos(ed),
        marco: ed.marco ?? null,
        bandera: banderaDe(ed, imgs),
        seg: 0,
        carreras: [{
            id: j.id,
            nombre: j.nombre,
            placa: (j.nombre?.trim() || 'Nombre y apellido').toUpperCase(),
            esc: (j.esc ?? []).map((e) => ({ club: e.club, anios: e.anios, src: srcDe(e.src, imgs) })),
            foto: imgs.get(claveFoto(ed.id, j.id)) ?? null,
            falta: Number.isInteger(j.falta) ? j.falta : -1,
            fondo: imgs.get(claveFondoJugador(ed.id, j.id)) ?? null,
            opacidad: opacidadDe(j),
            encuadre: j.encuadre ?? null,
            mover: j.mover ?? null
        }],
        pasos: [0],
        final: 1e9,
        aciertos: vistaAcerto ? [{ k: 0, tipo: 'si', momento: 0 }] : []
    };
}
async function pintarVista(ed, j, imgs) {
    const lienzo = document.getElementById('falta-vista');
    if (!lienzo || !ed || !j) return;
    const turno = ++vistaTurno;
    const r = rondaDeVista(ed, j, imgs);
    await prepararFalta(r).catch(() => {});
    if (turno !== vistaTurno || !lienzo.isConnected) return; // ya hay una más nueva, o se fue de la pantalla
    dibujarFalta(lienzo.getContext('2d'), vistaAcerto ? 3 : 2, r);
    vistaActual = r;
    if (fotoMarcada) marcarFoto(lienzo.getContext('2d'), r.carreras[0]);
}

// ---------- Correr la foto (PF, 17/12/2026: «que uno pueda mover esa foto para la derecha, para la izquierda, para
// arriba y para abajo») ----------
// Se toca la foto en la vista previa y se mueve con las flechas del teclado (con Shift, de a 10), o con los botones
// de abajo (el celular no tiene teclado). Se guarda en el jugador (`mover`, ver cajaFoto en falta-video.js), dentro de
// sus límites. Al cambiar o sacar la foto, vuelve al medio.
let fotoMarcada = false;
let vistaActual = null;
let moverActual = null; // (dx, dy) → corre la foto del jugador que está abierto
const PASO_BOTON = 3;
function teclasFoto(e) {
    if (!fotoMarcada || !moverActual || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest?.('input, textarea, select')) return;
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (e.key === 'Escape') {
        fotoMarcada = false;
        return moverActual(0, 0);
    }
    if (!d) return;
    e.preventDefault();
    const paso = e.shiftKey ? 10 : 1;
    moverActual(d[0] * paso, d[1] * paso);
}
addEventListener('keydown', teclasFoto);

// ---------- Un jugador: el nombre, la foto y los equipos ----------
let buscador = { abierto: false, carpeta: 'Argentina', texto: '' };

export async function faltaJugador(app, id, jid) {
    const ed = edicionDe(id);
    if (!ed) return (location.hash = '#/falta');
    if (jid === 'nuevo') {
        const j = { id: nuevoId('j'), nombre: '', esc: [], falta: null };
        ed.jugadores = [...(ed.jugadores ?? []), j];
        guardarEdicion(ed);
        buscador = { ...buscador, abierto: false, texto: '' };
        history.replaceState(null, '', `#/falta/${encodeURIComponent(id)}/jugador/${encodeURIComponent(j.id)}`);
        jid = j.id;
    }
    if (!ed.jugadores?.some((j) => j.id === jid)) return (location.hash = `#/falta/${encodeURIComponent(id)}`);
    const hash = location.hash;
    const imgs = await imagenesDe(ed.id);
    if (location.hash !== hash) return;
    const jugador = () => edicionDe(id)?.jugadores?.find((j) => j.id === jid);
    const cambiar = (f) => {
        const e2 = edicionDe(id);
        const j = e2?.jugadores?.find((x) => x.id === jid);
        if (!j) return;
        f(j);
        guardarEdicion(e2);
    };
    const vista = () => pintarVista(edicionDe(id), jugador(), imgs);
    fotoMarcada = false;
    moverActual = (dx, dy) => {
        if (location.hash !== hash) return (moverActual = null);
        if (dx || dy) cambiar((j) => {
            const mover = moverDentro({ foto: imgs.get(claveFoto(id, jid)), mover: j.mover }, { x: (j.mover?.x ?? 0) + dx, y: (j.mover?.y ?? 0) + dy });
            if (mover.x || mover.y) j.mover = mover;
            else delete j.mover;
        });
        vista();
    };
    const pintar = (foco) => {
        const y = window.scrollY;
        pintarJugador(app, edicionDe(id), jugador(), imgs);
        window.scrollTo(0, y);
        if (foco) document.getElementById(foco)?.focus();
        vista();
    };
    pintar();
    escuchar(app);

    app.onclick = (e) => {
        // Tocar la foto en la vista previa la marca; tocar afuera (salvo los botones de mover), la desmarca.
        if (e.target.id === 'falta-vista') {
            const r = e.target.getBoundingClientRect();
            const k = vistaActual ? cajaDeFoto(vistaActual.carreras[0]) : null;
            const x = ((e.clientX - r.left) / r.width) * 694, y = ((e.clientY - r.top) / r.height) * 390;
            fotoMarcada = Boolean(k) && x >= k.x && x <= k.x + k.w && y >= k.y && y <= k.y + k.h;
            return vista();
        }
        if (fotoMarcada && !e.target.closest('[data-mover], [data-centrar]')) {
            fotoMarcada = false;
            vista();
        }
        const b = e.target.closest('button, [data-escudo]');
        if (!b) return;
        const d = b.dataset;
        if (d.mover) {
            const [dx, dy] = d.mover.split(',').map(Number);
            return moverActual?.(dx * PASO_BOTON, dy * PASO_BOTON);
        }
        if (d.centrar !== undefined) {
            cambiar((j) => delete j.mover);
            return vista();
        }
        if (d.vista) {
            vistaAcerto = d.vista === 'acerto';
            for (const x of document.querySelectorAll('[data-vista]')) x.classList.toggle('activo', x === b);
            return vista();
        }
        if (d.falta !== undefined) {
            // Tocando el que ya está tapado, se destapa (PF, 16/12/2026: para ver la carrera entera, limpia).
            cambiar((j) => (j.falta = j.falta === Number(d.falta) ? null : Number(d.falta)));
            return pintar();
        }
        if (d.subir !== undefined || d.bajar !== undefined) {
            const k = Number(d.subir ?? d.bajar), dir = d.subir !== undefined ? -1 : 1;
            cambiar((j) => {
                if (k + dir < 0 || k + dir >= j.esc.length) return;
                [j.esc[k], j.esc[k + dir]] = [j.esc[k + dir], j.esc[k]];
                if (j.falta === k) j.falta = k + dir;
                else if (j.falta === k + dir) j.falta = k;
            });
            return pintar();
        }
        if (d.sacarEquipo !== undefined) {
            const k = Number(d.sacarEquipo);
            cambiar((j) => {
                const [fuera] = j.esc.splice(k, 1);
                if (fuera?.src?.startsWith('idb:') && !j.esc.some((x) => x.src === fuera.src)) borrarFoto(fuera.src.slice(4)).catch(() => {});
                if (j.falta === k) j.falta = null;
                else if (Number.isInteger(j.falta) && j.falta > k) j.falta -= 1;
            });
            return pintar();
        }
        if (d.abrirBuscador !== undefined) {
            buscador.abierto = !buscador.abierto;
            return pintar(buscador.abierto ? 'falta-buscar' : null);
        }
        if (d.escudo !== undefined) {
            const [carpeta, nombre] = JSON.parse(d.escudo);
            anotarReciente(carpeta, nombre);
            cambiar((j) => {
                if (j.esc.length >= MAX_EQUIPOS) return;
                j.esc.push({ club: nombre, anios: '', src: srcCarpeta(carpeta, nombre) });
                if (j.esc.length >= MAX_EQUIPOS) buscador.abierto = false;
            });
            return pintar();
        }
        if (d.duplicarJugador !== undefined) {
            // Una copia justo debajo, con su foto, su fondo y sus equipos (PF, 17/12/2026), y se abre la copia.
            const e2 = edicionDe(id);
            const pos = e2?.jugadores?.findIndex((x) => x.id === jid) ?? -1;
            if (pos < 0) return;
            const copia = { ...JSON.parse(JSON.stringify(e2.jugadores[pos])), id: nuevoId('j') };
            (async () => {
                try {
                    for (const [desde, hasta] of [[claveFoto(id, jid), claveFoto(id, copia.id)], [claveFondoJugador(id, jid), claveFondoJugador(id, copia.id)]]) {
                        if (imgs.has(desde)) await guardarFoto(hasta, imgs.get(desde), { fecha: Date.now() });
                    }
                    const e3 = edicionDe(id);
                    e3.jugadores.splice(Math.min(pos + 1, e3.jugadores.length), 0, copia);
                    guardarEdicion(e3);
                    location.hash = `#/falta/${encodeURIComponent(id)}/jugador/${encodeURIComponent(copia.id)}`;
                } catch {
                    alert('No se pudo duplicar: no hay lugar. Liberá espacio y probá de nuevo.');
                }
            })();
            return;
        }
        if (d.sacarFoto !== undefined) {
            borrarFoto(claveFoto(id, jid)).catch(() => {});
            imgs.delete(claveFoto(id, jid));
            cambiar((j) => delete j.mover);
            return pintar();
        }
        if (d.sacarFondoJugador !== undefined) {
            borrarFoto(claveFondoJugador(id, jid)).catch(() => {});
            imgs.delete(claveFondoJugador(id, jid));
            cambiar((j) => delete j.encuadre);
            return pintar();
        }
    };
    app.oninput = (e) => {
        if (e.target.dataset?.opacidad === 'jugador') {
            // En vivo: la miniatura y la vista previa (se guarda al soltar).
            moverOpacidad(e.target, imgs.get(claveFondoJugador(id, jid)));
            const j = jugador();
            if (j) pintarVista(edicionDe(id), { ...j, opacidad: Number(e.target.value) }, imgs);
            return;
        }
        if (e.target.id === 'falta-j-nombre' || e.target.dataset?.anios !== undefined) {
            const t = e.target;
            const j = jugador();
            if (!j) return;
            const copia = { ...j, esc: j.esc.map((x) => ({ ...x })) };
            if (t.id === 'falta-j-nombre') copia.nombre = t.value;
            else if (copia.esc[Number(t.dataset.anios)]) copia.esc[Number(t.dataset.anios)].anios = t.value;
            return pintarVista(edicionDe(id), copia, imgs);
        }
        if (e.target.id === 'falta-buscar') {
            buscador.texto = e.target.value;
            const caja = document.getElementById('falta-resultados');
            if (caja) caja.innerHTML = htmlResultados();
        }
    };
    app.onchange = async (e) => {
        const t = e.target;
        if (t.id === 'falta-j-nombre') {
            cambiar((j) => (j.nombre = t.value.trim()));
            const h1 = document.querySelector('.falta-jugador-pagina .titulo');
            if (h1) h1.textContent = t.value.trim() || 'Jugador nuevo';
            return vista();
        }
        if (t.dataset?.anios !== undefined) {
            cambiar((j) => {
                const x = j.esc[Number(t.dataset.anios)];
                if (x) x.anios = t.value.trim();
            });
            return vista();
        }
        if (t.id === 'falta-carpeta') {
            buscador.carpeta = t.value;
            buscador.texto = '';
            return pintar('falta-buscar');
        }
        if (t.id === 'falta-j-foto') {
            const archivo = t.files?.[0];
            t.value = '';
            if (!archivo) return;
            try {
                const foto = await achicar(archivo, { lado: 700, recortar: true });
                await guardarFoto(claveFoto(id, jid), foto, { fecha: Date.now() });
                imgs.set(claveFoto(id, jid), foto);
                cambiar((j) => delete j.mover); // una foto nueva arranca en el medio
            } catch (err) {
                alert(err.message || 'No se pudo subir esa imagen.');
            }
            return pintar();
        }
        if (t.dataset?.opacidad === 'jugador') {
            cambiar((j) => {
                j.opacidad = Number(t.value);
                delete j.aclarar;
            });
            return pintar();
        }
        if (t.id === 'falta-j-fondo') {
            const archivo = t.files?.[0];
            t.value = '';
            if (!archivo) return;
            try {
                const foto = await achicar(archivo, { lado: 1920, jpeg: true });
                await guardarFoto(claveFondoJugador(id, jid), foto, { fecha: Date.now() });
                imgs.set(claveFondoJugador(id, jid), foto);
                cambiar((j) => delete j.encuadre); // un fondo nuevo arranca como entra
            } catch (err) {
                alert(err.message || 'No se pudo subir esa imagen.');
            }
            return pintar();
        }
        if (t.id === 'falta-escudo-archivo') {
            const archivos = [...(t.files ?? [])];
            t.value = '';
            for (const archivo of archivos) {
                if ((jugador()?.esc.length ?? MAX_EQUIPOS) >= MAX_EQUIPOS) break;
                try {
                    const foto = await achicar(archivo, { lado: 600, recortar: true });
                    const clave = claveEscudo(id, nuevoId('s'));
                    await guardarFoto(clave, foto, { fecha: Date.now() });
                    imgs.set(clave, foto);
                    const club = archivo.name.replace(/\.[^.]+$/, '').trim() || 'Escudo';
                    cambiar((j) => j.esc.push({ club, anios: '', src: `idb:${clave}` }));
                } catch (err) {
                    alert(err.message || 'No se pudo subir esa imagen.');
                }
            }
            buscador.abierto = false;
            return pintar();
        }
    };
}

// Los escudos para elegir: los de la carpeta, o los de todas las carpetas que tengan lo que se escribió. Sin buscar,
// arriba van los que se eligieron hace poco (PF, 17/12/2026), para no buscarlos cada vez.
const sinTildes = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const recientes = () => leer(CLAVE_RECIENTES, []).filter((x) => Array.isArray(x) && ESCUDOS_PF[x[0]]?.includes(x[1]));
function anotarReciente(carpeta, nombre) {
    guardar(CLAVE_RECIENTES, [[carpeta, nombre], ...recientes().filter(([c, n]) => c !== carpeta || n !== nombre)].slice(0, MAX_RECIENTES));
}
// El nombre del equipo en su renglón (hasta dos) y, si va, la carpeta abajo, más chica (PF, 17/12/2026: «que no quede
// tan sobre los bordes»).
const botonEscudo = ([c, n], conCarpeta) => `<button class="falta-escudo-elegir" data-escudo="${esc(JSON.stringify([c, n]))}" title="${esc(n)}${conCarpeta ? ` · ${esc(c)}` : ''}"><img src="${srcCarpeta(c, n)}" alt="" loading="lazy"><small>${esc(n)}</small>${conCarpeta ? `<span class="falta-escudo-carpeta">${esc(c)}</span>` : ''}</button>`;
function htmlResultados() {
    const q = sinTildes(buscador.texto);
    const lista = q
        ? Object.entries(ESCUDOS_PF).flatMap(([c, ns]) => ns.filter((n) => sinTildes(n).includes(q)).map((n) => [c, n])).slice(0, 60)
        : (ESCUDOS_PF[buscador.carpeta] ?? []).map((n) => [buscador.carpeta, n]);
    if (!lista.length) return '<p class="nota">No hay escudos con ese nombre. Si no lo tenés en las carpetas, subí su PNG.</p>';
    const usados = q ? [] : recientes();
    return (usados.length ? `<p class="falta-resultados-rotulo">Usados hace poco</p>${usados.map((x) => botonEscudo(x, true)).join('')}<p class="falta-resultados-rotulo">${esc(buscador.carpeta)}</p>` : '')
        + lista.map((x) => botonEscudo(x, Boolean(q))).join('');
}

// Los botones para correr la foto (también en la pantalla de la ronda, js/rondas-pantalla.js).
export function htmlMoverFoto(k = '') {
    const dato = (dx, dy) => `data-mover="${dx},${dy}"${k === '' ? '' : ` data-mover-k="${k}"`}`;
    return `<div class="falta-mover" role="group" aria-label="Mover la foto">
  <span class="falta-mover-rotulo">Mover la foto</span>
  <button class="ronda-chico" ${dato(-1, 0)} aria-label="A la izquierda">◀</button><button class="ronda-chico" ${dato(0, -1)} aria-label="Arriba">▲</button><button class="ronda-chico" ${dato(0, 1)} aria-label="Abajo">▼</button><button class="ronda-chico" ${dato(1, 0)} aria-label="A la derecha">▶</button>
  <button class="ronda-texto" data-centrar${k === '' ? '' : ` data-mover-k="${k}"`}>Centrar</button>
</div>
<p class="falta-mover-nota">${k === '' ? 'En la compu, también: tocá la foto en el cuadro y movela con las flechas del teclado (con Shift, de a 10).' : 'En la compu, también: con «Mover» abierto, las flechas del teclado corren la foto (con Shift, de a 10).'}</p>`;
}

function pintarJugador(app, ed, j, imgs) {
    if (!ed || !j) return (location.hash = '#/falta');
    const foto = imgs.get(claveFoto(ed.id, j.id));
    const fondoPropio = imgs.get(claveFondoJugador(ed.id, j.id));
    const fondoEdicion = imgs.get(claveFondo(ed.id));
    const lleno = j.esc.length >= MAX_EQUIPOS;
    const equipos = j.esc.map((e, k) => {
        const falta = k === j.falta;
        return `<div class="falta-equipo${falta ? ' falta' : ''}">
  <span class="turno">${k + 1}</span>
  <img src="${srcDe(e.src, imgs)}" alt="">
  <b class="falta-club">${esc(e.club)}</b>
  <input class="falta-anios" type="text" data-anios="${k}" value="${esc(e.anios)}" placeholder="Años (2011-2015)" aria-label="Años en ${esc(e.club)}" maxlength="14">
  <button class="falta-tapar${falta ? ' activo' : ''}" data-falta="${k}" aria-pressed="${falta}" title="${falta ? 'Tocalo de nuevo para destaparlo' : 'Que arranque con «?»'}">${falta ? '? Este se tapa' : 'Tapar este'}</button>
  <span class="falta-botones">
    <button data-subir="${k}" aria-label="Antes"${k === 0 ? ' disabled' : ''}>↑</button>
    <button data-bajar="${k}" aria-label="Después"${k === j.esc.length - 1 ? ' disabled' : ''}>↓</button>
    <button data-sacar-equipo="${k}" aria-label="Sacar">×</button>
  </span>
</div>`;
    }).join('');
    const buscadorHtml = buscador.abierto && !lleno ? `<div class="falta-buscador">
  <div class="falta-buscador-fila">
    <select id="falta-carpeta" aria-label="Carpeta de escudos">${Object.keys(ESCUDOS_PF).map((c) => `<option${c === buscador.carpeta ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select>
    <input id="falta-buscar" type="search" placeholder="Buscar en todas las carpetas" value="${esc(buscador.texto)}" aria-label="Buscar un escudo">
    <label class="boton falta-subir">+ Subir PNG<input id="falta-escudo-archivo" type="file" accept="image/png,image/webp,image/*" multiple hidden></label>
  </div>
  <div class="falta-resultados" id="falta-resultados">${htmlResultados()}</div>
</div>` : '';
    app.innerHTML = `
<section class="pagina falta-pagina falta-jugador-pagina">
  <div class="arriba"><a class="volver" href="#/falta/${encodeURIComponent(ed.id)}">${flecha} ${esc(ed.nombre)}</a><p class="paso" style="margin:0">¿QUÉ EQUIPO FALTA?</p></div>
  <h1 class="titulo" style="margin-top: 14px">${esc(j.nombre || 'Jugador nuevo')}</h1>
  <div class="falta-jugador-cuerpo">
  <aside class="falta-vista-caja">
    <div class="filtros falta-vista-modo"><span>Así va quedando</span><button class="chip${vistaAcerto ? '' : ' activo'}" data-vista="antes">Antes</button><button class="chip${vistaAcerto ? ' activo' : ''}" data-vista="acerto">Con ACERTÓ</button></div>
    <canvas id="falta-vista" width="1920" height="1080" aria-label="Vista previa del tablero"></canvas>
    ${foto ? htmlMoverFoto() : ''}
  </aside>
  <div class="cat-bloques">
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>1</span>Nombre y foto</h2>${foto ? '<button class="ronda-texto" data-sacar-foto>Sacar la foto</button>' : ''}</div>
      <label class="cat-campo cat-titulo"><span>Nombre y apellido</span><input id="falta-j-nombre" type="text" value="${esc(j.nombre)}" placeholder="Julián Álvarez" maxlength="30"></label>
      <div class="falta-foto-fila">
        <span class="falta-foto">${foto ? `<img src="${foto}" alt="">` : ''}</span>
        <label class="boton falta-subir">${foto ? 'Cambiar el PNG' : '+ Subir su PNG'}<input id="falta-j-foto" type="file" accept="image/png,image/webp,image/*" hidden></label>
      </div>
      <p class="cat-bloque-nota">Un PNG sin fondo, como en la carrera: va arriba, encima del nombre.</p>
    </section>
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>2</span>Su carrera</h2></div>
      <p class="cat-bloque-nota">Los equipos en orden, del primero al último (hasta ${MAX_EQUIPOS}), con sus años. Tocá «Tapar este» en el que arranca con «?»; tocándolo de nuevo, se destapa.</p>
      <div class="falta-equipos">${equipos}</div>
      ${lleno ? '' : `<button class="boton falta-sumar" data-abrir-buscador>${buscador.abierto ? 'Cerrar' : '+ Sumar equipo'}</button>`}
      ${buscadorHtml}
    </section>
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>3</span>Su fondo</h2>${fondoPropio ? '<button class="ronda-texto" data-sacar-fondo-jugador>Sacar</button>' : ''}</div>
      <div class="falta-fondo-fila">
        ${fondoPropio ? lienzoFondo('jugador') : fondoEdicion ? lienzoFondo('jugador-edicion', ' de-edicion') : '<span class="falta-fondo">Sin fondo</span>'}
        <label class="boton falta-subir">${fondoPropio ? 'Cambiar su fondo' : '+ Subir un fondo para él'}<input id="falta-j-fondo" type="file" accept="image/*" hidden></label>
      </div>
      ${fondoPropio ? htmlEncuadre('jugador') : ''}
      ${fondoPropio ? controlOpacidad('jugador', opacidadDe(j)) : ''}
      <p class="cat-bloque-nota">${fondoPropio ? 'Tiene su fondo propio: va en lugar del de la edición, aclarado al porcentaje que elijas (100 %, tal cual). Con «Sacar» vuelve al de la edición.' : 'Si no subís uno, va el de la edición. Si subís uno (una foto de él, por ejemplo), va solo en este jugador.'} En 1920 × 1080, como el de la edición.</p>
    </section>
  </div>
  </div>
  <div class="falta-pie-botones">
    <button class="boton gris" type="button" data-duplicar-jugador>Duplicar jugador</button>
    <a class="boton" href="#/falta/${encodeURIComponent(ed.id)}">Listo</a>
  </div>
</section>`;
    if (fondoPropio) prepararEncuadre({
        cual: 'jugador',
        src: fondoPropio,
        opacidad: () => opacidadDe(edicionDe(ed.id)?.jugadores?.find((x) => x.id === j.id)),
        leer: () => edicionDe(ed.id)?.jugadores?.find((x) => x.id === j.id)?.encuadre,
        guardar: (encuadre) => {
            const e2 = edicionDe(ed.id);
            const j2 = e2?.jugadores?.find((x) => x.id === j.id);
            if (!j2) return;
            if (encuadre) j2.encuadre = encuadre;
            else delete j2.encuadre;
            guardarEdicion(e2);
        },
        alCambiar: () => {
            const e2 = edicionDe(ed.id);
            pintarVista(e2, e2?.jugadores?.find((x) => x.id === j.id), imgs);
        }
    });
    else if (fondoEdicion) dibujarFondoChico(document.getElementById('falta-fondo-vista-jugador-edicion'), fondoEdicion, opacidadDe(ed), ed.encuadre);
}

// ---------- El juego ----------
let juego = null;
let guardando = 0; // tandas que todavía esperan su audio

function apagarSiSeFue() {
    if (!juego && !guardando) apagarMicrofono();
}

export function salirDeFalta() {
    salirDelVideo();
    dejarDeEscuchar();
    if (!juego) return;
    clearInterval(juego.intervalo);
    removeEventListener('resize', acomodar);
    visualViewport?.removeEventListener('resize', acomodar);
    document.body.style.overflow = '';
    juego = null;
    apagarSiSeFue();
}

const anotacionNueva = () => ({ aparecen: [null], resp: [], final: 0, ronda: null });

function guardarLaRonda(g) {
    const a = g.anota;
    if (a.ronda) return;
    const inicio = inicioDePista();
    const seg = (h) => Math.round(h - inicio) / 1000;
    const p = pistaActual();
    const fecha = p?.fecha ?? Date.now();
    const pasos = a.aparecen.map((h) => (h === null ? 0 : seg(h)));
    const final = seg(a.final);
    const aciertos = a.resp.map((x) => {
        const toque = seg(x.hora);
        const minimo = (pasos[x.k] ?? 0) + 0.3;
        const momento = x.tipo === 'tiempo' ? toque : Math.max(minimo, Math.min(toque, toque - ADELANTO));
        return { k: x.k, tipo: x.tipo, toque, momento: Math.round(momento * 1000) / 1000, movido: false };
    });
    const carreras = g.lista.map((j) => ({ id: j.id, nombre: j.nombre, placa: j.placa, esc: j.esc.map((e) => ({ club: e.club, anios: e.anios, src: e.src })), foto: j.foto, falta: j.falta, fondo: j.fondo, opacidad: j.opacidad, encuadre: j.encuadre ?? null, mover: j.mover ?? null }));
    const eventos = (p?.eventos ?? []).map((e) => ({ ...e }));
    const esta = { estado: 'guardando' };
    a.ronda = esta;
    guardando += 1;
    const finHora = a.final;
    setTimeout(async () => {
        const audio = conMicrofono() ? audioEntre(inicio - 4000, finHora + 4500) : null;
        if (!juego || juego.anota === a) terminarRondaMicrofono();
        guardando -= 1;
        apagarSiSeFue();
        const ronda = { id: `falta-${fecha}`, juego: 'falta', fecha, pista: p?.id ?? null, nombre: await nombreNuevo(fecha), edicion: g.ed.id, nombreEdicion: g.ed.nombre, fondo: g.fondo, opacidad: g.opacidad, encuadre: g.encuadre ?? null, tonos: tonosCompletos(g.ed), marco: g.ed.marco ?? null, bandera: g.bandera ?? null, seg: g.seg, carreras, pasos, final, fin: final + 4, aciertos, eventos, video: false };
        try {
            await guardarRonda(ronda, audio ? comprimirAudio({ ...audio, desde: -4 }) : null);
            Object.assign(esta, { estado: 'guardada', id: ronda.id });
        } catch {
            esta.estado = 'no';
        }
        if (juego === g && g.anota === a) pintarCostados();
    }, 4600);
}

// Los jugadores listos de una edición, con sus imágenes, como van al juego y a la ronda.
const listaDeJuego = (ed, imgs) => (ed.jugadores ?? []).filter(listo).map((j) => ({
    id: j.id,
    nombre: j.nombre,
    placa: j.nombre.toUpperCase(),
    esc: j.esc.map((e) => ({ club: e.club, anios: e.anios, src: srcDe(e.src, imgs) })),
    foto: imgs.get(claveFoto(ed.id, j.id)) ?? null,
    falta: j.falta,
    fondo: imgs.get(claveFondoJugador(ed.id, j.id)) ?? null,
    opacidad: opacidadDe(j),
    encuadre: j.encuadre ?? null,
    mover: j.mover ?? null
}));

export async function faltaJugar(app, id) {
    const ed = edicionDe(id);
    if (!ed) return (location.hash = '#/falta');
    const hash = location.hash;
    const imgs = await imagenesDe(ed.id);
    if (location.hash !== hash) return;
    const lista = (ed.jugadores ?? []).filter(listo).map((j) => ({
        id: j.id,
        nombre: j.nombre,
        placa: j.nombre.toUpperCase(),
        esc: j.esc.map((e) => ({ club: e.club, anios: e.anios, src: srcDe(e.src, imgs) })),
        foto: imgs.get(claveFoto(ed.id, j.id)) ?? null,
        falta: j.falta,
        fondo: imgs.get(claveFondoJugador(ed.id, j.id)) ?? null,
        opacidad: opacidadDe(j),
        encuadre: j.encuadre ?? null,
        mover: j.mover ?? null
    }));
    if (!lista.length) return (location.hash = `#/falta/${encodeURIComponent(id)}`);
    for (const j of lista) {
        for (const e of j.esc) new Image().src = e.src;
        if (j.foto) new Image().src = j.foto;
    }
    const estilo = { ...estiloDe(ed), corto: (ed.nombre || '').toUpperCase() };
    const fondo = imgs.get(claveFondo(ed.id)) ?? null;
    juego = { ed, lista, estilo, fondo, bandera: banderaDe(ed, imgs), encuadre: ed.encuadre ?? null, opacidad: opacidadDe(ed), seg: leer(CLAVE_RELOJ, 0), i: 0, res: {}, rev: false, t: 0, intervalo: 0, efectos: null, anota: anotacionNueva() };
    if (conMicrofono()) {
        prenderMicrofono();
        empezarRondaMicrofono();
    }
    juego.t = juego.seg;
    document.body.style.overflow = 'hidden';
    app.onchange = app.oninput = app.onfocusin = app.onpointerdown = null;
    app.innerHTML = `
<div class="escena-h">
  <div class="lienzo-h" id="lienzo-h">
    <div class="placa-video" style="background-color: ${estilo.marco}">
      <div class="tablero" id="tablero" style="background-position: center"></div>
    </div>
    <div class="costado izq" id="izq"></div>
    <div class="costado der" id="der"></div>
  </div>
  <div class="girar" id="girar">
    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M3 9a9 9 0 004 9M21 15a9 9 0 00-4-9"/></svg>
    <p>Girá el celular</p>
    <small>Este juego se graba con el celular acostado.</small>
    <a href="#/falta/${encodeURIComponent(id)}">Volver a la edición</a>
  </div>
</div>`;
    app.onclick = tocar;
    addEventListener('resize', acomodar);
    visualViewport?.addEventListener('resize', acomodar);
    acomodar();
    empezarPista('falta');
    mostrarMarca();
    pintarCarrera();
    juego.intervalo = setInterval(tic, 1000);
}

// El lienzo de 844 × 390 se escala para ocupar la pantalla acostada, centrado.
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

function tic() {
    const g = juego;
    if (!g || !g.seg || g.rev || g.i >= g.lista.length || g.t <= 0 || !document.getElementById('girar')?.hidden) return;
    g.t -= 1;
    if (g.t <= 0) {
        g.res[g.lista[g.i].id] = 'tiempo';
        g.rev = true;
        g.anota.resp.push({ k: g.i, tipo: 'tiempo', hora: performance.now() });
        sonar('tiempo');
        pintarRespuesta();
    } else {
        if (g.t <= 5) sonar('tic');
        pintarReloj();
    }
}

function tocar(e) {
    const g = juego;
    if (!g) return;
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    const cur = g.lista[g.i];
    if (accion === 'bajar' || accion === 'compartir') {
        const archivo = g.efectos?.archivo;
        if (archivo) accion === 'bajar' ? bajarArchivo(archivo) : compartirArchivo(archivo);
    } else if ((accion === 'si' || accion === 'no') && cur && !g.rev) {
        g.res[cur.id] = accion;
        g.rev = true;
        g.anota.resp.push({ k: g.i, tipo: accion, hora: performance.now() });
        sonar(accion);
        pintarRespuesta();
    } else if (accion === 'sigue' && g.rev) {
        if (g.i + 1 < g.lista.length) sonar('otra');
        if (g.i + 1 < g.lista.length) g.anota.aparecen.push(performance.now());
        else g.anota.final = performance.now();
        g.i += 1;
        g.rev = false;
        g.t = g.seg;
        pintarCarrera();
    } else if (accion === 'volver' && g.rev) {
        deshacerSonido();
        if (g.anota.resp.at(-1)?.k === g.i) g.anota.resp.pop();
        delete g.res[cur.id];
        g.rev = false;
        g.t = g.seg;
        pintarRespuesta();
    } else if (accion === 'otro') {
        if (conMicrofono()) {
            prenderMicrofono();
            empezarRondaMicrofono();
        }
        empezarPista('falta');
        mostrarMarca();
        g.anota = anotacionNueva();
        g.efectos = null;
        g.i = 0;
        g.res = {};
        g.rev = false;
        g.t = g.seg;
        pintarCarrera();
    }
}

// Una carrera nueva: el tablero entero (los escudos entran de a uno). El que falta, con su «?» encima del escudo
// escondido: con ACERTÓ, el «?» se va y el escudo entra con un rebotito.
function pintarCarrera() {
    const g = juego;
    const tablero = document.getElementById('tablero');
    if (!g || !tablero) return;
    if (g.i >= g.lista.length) return pintarFinal();
    const cur = g.lista[g.i];
    ponerFondo(tablero, cur.fondo || g.fondo, cur.fondo ? cur.opacidad : g.opacidad, cur.fondo ? cur.encuadre : g.encuadre);
    const escudos = cur.esc.map((e, j) => `
<div class="paso-carrera" style="animation-delay:${(0.1 + j * 0.12).toFixed(2)}s">
  <div class="escudo${j === cur.falta ? ' falta-hueco' : ''}"${j === cur.falta ? ' id="falta-hueco"' : ''}>${j === cur.falta ? '<b class="falta-signo" aria-hidden="true">?</b>' : ''}<img src="${e.src}" alt="${j === cur.falta ? '' : esc(e.club)}"><svg class="anios" width="104" height="22" viewBox="0 0 104 22" role="img" aria-label="${esc(e.anios)}"><text x="52" y="17" text-anchor="middle">${esc(e.anios)}</text></svg></div>
  ${j < cur.esc.length - 1 ? flechaCarrera : ''}
</div>`).join('');
    tablero.innerHTML = `
<div class="figura" id="figura"></div>
<div class="zocalo" id="zocalo"></div>
<div class="fila-escudos">${escudos}</div>
<div id="sello"></div>
<div id="reloj"></div>`;
    pintarRespuesta();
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
function ponerFondo(tablero, fondo, opacidad, encuadre) {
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
const controlOpacidad = (cual, valor) => `<label class="falta-opacidad"><span>Foto al <b id="falta-opacidad-${cual}">${valor} %</b></span><input type="range" min="${OPACIDAD_MIN}" max="${OPACIDAD_MAX}" step="5" value="${valor}" data-opacidad="${cual}" aria-label="Opacidad de la foto del fondo"></label>`;
function moverOpacidad(control, fondo) {
    const v = Number(control.value);
    const rotulo = document.getElementById(`falta-opacidad-${control.dataset.opacidad}`);
    if (rotulo) rotulo.textContent = `${v} %`;
    const mini = control.closest('.cat-bloque')?.querySelector('canvas.falta-fondo');
    if (mini && fondo) dibujarFondoChico(mini, fondo, v, mini.encuadre);
}

// ---------- Encuadrar el fondo (PF, 17/12/2026): moverlo y agrandarlo; ver cajaFondo en falta-video.js ----------
// La vista chica del fondo (el tablero sin el marco) se toca para marcarla; marcada, las flechas del teclado la corren
// (con Shift, de a 10) y + y − la agrandan o la achican; también se arrastra (con el mouse o con el dedo). En el
// celular, los botones ◀ ▲ ▼ ▶ − + y «Centrar». Siempre cubre todo el cuadro.
const PASO_ZOOM = 0.05;
const imagenesChicas = new Map();
function imagenChica(src) {
    if (!imagenesChicas.has(src)) imagenesChicas.set(src, new Promise((ok) => {
        const im = new Image();
        im.onload = () => ok(im);
        im.onerror = () => ok(null);
        im.src = src;
    }));
    return imagenesChicas.get(src);
}
const lienzoFondo = (cual, extra = '') => `<canvas class="falta-fondo falta-fondo-lienzo${extra}" id="falta-fondo-vista-${cual}" width="674" height="370" aria-label="El fondo"></canvas>`;
function dibujarFondoChico(lienzo, src, opacidad, encuadre, marcado = false) {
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
let encuadre = null; // el que está en pantalla: { cual, mover(dx, dy, dzoom), centrar(), marcado }
function teclasEncuadre(e) {
    if (!encuadre?.marcado || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest?.('input, textarea, select')) return;
    if (!document.getElementById(`falta-fondo-vista-${encuadre.cual}`)) return (encuadre = null);
    const paso = e.shiftKey ? 10 : 1;
    const d = { ArrowLeft: [-paso, 0, 0], ArrowRight: [paso, 0, 0], ArrowUp: [0, -paso, 0], ArrowDown: [0, paso, 0], '+': [0, 0, PASO_ZOOM], '=': [0, 0, PASO_ZOOM], '-': [0, 0, -PASO_ZOOM], _: [0, 0, -PASO_ZOOM] }[e.key];
    if (e.key === 'Escape') return encuadre.marcar(false);
    if (!d) return;
    e.preventDefault();
    encuadre.mover(...d);
}
addEventListener('keydown', teclasEncuadre);
// Tocar afuera de la vista y de sus botones la desmarca.
addEventListener('pointerdown', (e) => {
    if (encuadre?.marcado && !e.target.closest?.(`#falta-fondo-vista-${encuadre.cual}, [data-encuadre-cual="${encuadre.cual}"]`)) encuadre.marcar(false);
});
function prepararEncuadre({ cual, src, opacidad, leer, guardar, alCambiar }) {
    const lienzo = document.getElementById(`falta-fondo-vista-${cual}`);
    if (!lienzo) return;
    const seguia = encuadre?.cual === cual && encuadre.marcado;
    const dibujar = () => dibujarFondoChico(lienzo, src, opacidad(), leer(), encuadre?.marcado);
    let reloj = 0;
    const poner = (nuevo, guardarYa) => {
        const limpio = nuevo.zoom > 1 || nuevo.x || nuevo.y ? nuevo : null;
        lienzo.encuadre = limpio;
        clearTimeout(reloj);
        const hacer = () => {
            guardar(limpio);
            alCambiar();
        };
        if (guardarYa) hacer();
        else reloj = setTimeout(hacer, 250);
        dibujarFondoChico(lienzo, src, opacidad(), limpio, encuadre?.marcado);
    };
    encuadre = {
        cual,
        marcado: seguia,
        marcar(si) {
            this.marcado = si;
            dibujar();
        },
        async mover(dx, dy, dzoom) {
            const im = await imagenChica(src);
            if (!im) return;
            const actual = lienzo.encuadre ?? { zoom: 1, x: 0, y: 0 };
            poner(cajaFondo(im.naturalWidth, im.naturalHeight, { zoom: (actual.zoom ?? 1) + dzoom, x: (actual.x ?? 0) + dx, y: (actual.y ?? 0) + dy }).encuadre);
        },
        centrar() {
            poner({ zoom: 1, x: 0, y: 0 }, true);
        }
    };
    lienzo.encuadre = leer() ?? null;
    dibujar();
    // Arrastrar: con el mouse o con el dedo, la imagen sigue al puntero (en unidades del tablero).
    let arrastre = null;
    lienzo.onpointerdown = (e) => {
        encuadre.marcar(true);
        arrastre = { x: e.clientX, y: e.clientY };
        lienzo.setPointerCapture?.(e.pointerId);
    };
    lienzo.onpointermove = (e) => {
        if (!arrastre) return;
        const k = 674 / lienzo.getBoundingClientRect().width;
        const dx = Math.round((e.clientX - arrastre.x) * k), dy = Math.round((e.clientY - arrastre.y) * k);
        if (!dx && !dy) return;
        arrastre = { x: arrastre.x + dx / k, y: arrastre.y + dy / k };
        encuadre.mover(dx, dy, 0);
    };
    lienzo.onpointerup = lienzo.onpointercancel = () => (arrastre = null);
    for (const b of document.querySelectorAll(`[data-encuadre-cual="${cual}"]`)) {
        b.onclick = (e) => {
            e.stopPropagation();
            const que = b.dataset.encuadre;
            if (que === 'centrar') return encuadre.centrar();
            if (que === 'mas' || que === 'menos') return encuadre.mover(0, 0, que === 'mas' ? PASO_ZOOM * 2 : -PASO_ZOOM * 2);
            const [dx, dy] = que.split(',').map(Number);
            encuadre.mover(dx * 3, dy * 3, 0);
        };
    }
}

// Lo que cambia dentro de una carrera: el escudo que falta, la placa, el sello, el reloj y los botones.
function pintarRespuesta() {
    const g = juego;
    if (!g || g.i >= g.lista.length) return;
    const k = g.estilo;
    const cur = g.lista[g.i];
    const r = g.res[cur.id];
    const acerto = g.rev && r === 'si';

    const figura = document.getElementById('figura');
    figura.innerHTML = cur.foto ? `<img src="${cur.foto}" alt="">` : '';
    figura.style.transform = cur.mover ? `translate(${Number(cur.mover.x) || 0}px, ${Number(cur.mover.y) || 0}px)` : ''; // como en el video
    document.getElementById('falta-hueco')?.classList.toggle('revelado', acerto);

    const z = g.rev && !acerto
        ? { bg: '#0b0b0b', txt: '#ffffff', sombra: k.acento, texto: 'DEJALO EN LOS COMENTARIOS', tam: 24, icono: true, anim: true }
        : { bg: k.placa, txt: k.placaTxt, sombra: k.placaSombra, texto: cur.placa, tam: cur.placa.length > 16 ? 28 : cur.placa.length > 12 ? 31 : 34, icono: false, anim: false };
    document.getElementById('zocalo').innerHTML = `<p class="${z.anim ? 'entra' : ''}" style="background:${z.bg};color:${z.txt};box-shadow:5px 5px 0 ${z.sombra}"><span style="font-size:${z.tam}px">${z.icono ? iconoComentario : ''}${esc(z.texto)}</span></p>`;

    const sello = acerto ? ['¡ACERTÓ!', '#19e065'] : g.rev && r === 'tiempo' ? ['¡TIEMPO!', '#ffb020'] : null;
    document.getElementById('sello').innerHTML = sello ? `<p class="sello" style="background:${sello[1]}">${sello[0]}</p>` : '';
    pintarReloj();
    pintarCostados();
}

function pintarReloj() {
    const g = juego;
    const caja = document.getElementById('reloj');
    if (!g || !caja) return;
    if (!g.seg || g.rev) {
        caja.innerHTML = '';
        return;
    }
    const urgente = g.t <= 5;
    const color = urgente ? '#ff4757' : g.estilo.acento;
    caja.innerHTML = `<div class="reloj" style="background: conic-gradient(${color} ${Math.round((g.t / g.seg) * 360)}deg, #3a3a3a 0)"><span style="color:${urgente ? '#ff8a94' : '#fff'}">${g.t}</span></div>`;
}

// ACERTÓ y NO SUPO a la derecha, uno arriba del otro; al tocar uno, OTRA y VOLVER. A la izquierda, volver a la
// edición, el tanteo y, al final, MARCAR y la pista de efectos (como en la carrera).
function pintarCostados() {
    const g = juego;
    const valores = Object.values(g.res);
    const bien = valores.filter((v) => v === 'si').length;
    const mal = valores.length - bien;
    const fin = g.i >= g.lista.length;
    const ef = g.efectos;
    const r = fin ? g.anota.ronda : null;
    const marcar = r?.estado === 'guardada' ? `<a class="grande marcar" href="#/rondas/${encodeURIComponent(r.id)}">${iconoOnda}MARCAR<small>Y VIDEO</small></a>`
        : r?.estado === 'guardando' ? `<button class="grande marcar" disabled>${iconoOnda}<small>GUARDANDO</small></button>` : '';
    const izq = fin
        ? marcar + (ef?.archivo
            ? `<p class="club-corto">EFECTOS</p><button class="grande efectos" data-accion="bajar">${iconoBajar}BAJAR</button>${puedeCompartir(ef.archivo) ? `<button class="grande efectos" data-accion="compartir">${iconoCompartir}ENVIAR</button>` : ''}`
            : ef?.estado === 'armando'
                ? `<p class="club-corto">EFECTOS</p><button class="grande efectos" disabled>${iconoBajar}…</button>`
                : '<span class="relleno"></span>')
        : '<span class="relleno"></span>';
    const der = fin
        ? `<button class="grande si" data-accion="otro">${iconoOtro}OTRO<br>HINCHA</button>`
        : g.rev
            ? `<button class="grande sigue" data-accion="sigue">${iconoSigue}${g.i === g.lista.length - 1 ? 'FINAL' : 'OTRA'}</button><button class="grande volver" data-accion="volver">${iconoVolver}VOLVER</button>`
            : `<button class="grande si" data-accion="si">${iconoSi}ACERTÓ</button><button class="grande no" data-accion="no">${iconoNo}NO SUPO</button>`;
    document.getElementById('izq').innerHTML = `
<a class="cuadrado" href="#/falta/${encodeURIComponent(g.ed.id)}" aria-label="Volver a la edición">${flecha}</a>
<p class="tanteo bien">✓ ${bien}</p><p class="tanteo mal">✗ ${mal}</p>${conMicrofono() ? htmlIndicador() : ''}${izq}`;
    document.getElementById('der').innerHTML = `
<p class="cuadrado">${Math.min(g.i + 1, g.lista.length)}/${g.lista.length}</p>
<p class="club-corto" style="color:${g.estilo.acento}">${esc(g.estilo.corto)}</p>${der}`;
}

// El resultado: «ACERTÓ 2 DE 3» y una tarjeta por carrera, con sus escudos y el nombre (acá el nombre va siempre:
// la pregunta es el escudo). El que faltaba, si no lo sacó, queda como «?» (para los comentarios).
const corto = (placa) => {
    if (placa.length <= 14) return placa;
    const partes = placa.split(' ');
    return partes.length > 1 ? `${partes[0][0]}. ${partes[partes.length - 1]}` : placa;
};
function pintarFinal() {
    const g = juego;
    const k = g.estilo;
    const bien = Object.values(g.res).filter((v) => v === 'si').length;
    const n = g.lista.length;
    const cols = n <= 4 ? n : n <= 8 ? 4 : 5;
    const ancho = Math.floor((640 - (cols - 1) * 12) / cols);
    const mini = ancho >= 140 ? 26 : 22;
    const tarjetas = g.lista.map((j, i) => {
        const si = g.res[j.id] === 'si';
        const escudos = j.esc.map((e, x) => (x === j.falta && !si ? '<b class="mini-signo">?</b>' : `<img src="${e.src}" alt="">`)).join('');
        const placa = si
            ? `<p class="mini-placa" style="background:${k.placa};color:${k.placaTxt};box-shadow:3px 3px 0 ${k.placaSombra}"><span>${esc(corto(j.placa))}</span></p>`
            : `<p class="mini-placa" style="background:#0b0b0b;color:#fff;box-shadow:3px 3px 0 #0b0b0b55"><span>${esc(corto(j.placa))}</span></p>`;
        return `<div class="tarjeta-final" style="width:${ancho}px;animation-delay:${(0.25 + i * 0.08).toFixed(2)}s">
  <span class="tilde-final" style="background:${si ? '#19e065' : '#ff4757'}">${si ? '✓' : '✗'}</span>
  <div class="mini-escudos" style="--mini:${mini}px">${escudos}</div>
  ${placa}
</div>`;
    }).join('');
    ponerFondo(document.getElementById('tablero'), g.fondo || g.lista.at(-1)?.fondo, g.fondo ? g.opacidad : g.lista.at(-1)?.opacidad, g.fondo ? g.encuadre : g.lista.at(-1)?.encuadre);
    document.getElementById('tablero').innerHTML = `
<div class="final-carrera">
  <p class="final-placa" style="box-shadow:6px 6px 0 ${k.acento}"><span>ACERTÓ <b style="color:${k.acento}">${bien} DE ${n}</b></span></p>
  <div class="final-tarjetas" style="max-width:${cols * ancho + (cols - 1) * 12}px">${tarjetas}</div>
</div>`;
    anotarResultado(`Acertó ${bien} de ${n}`);
    if (g.anota.final) guardarLaRonda(g);
    prepararPista(g);
    pintarCostados();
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

// ---------- Cargar el video (PF, 18/12/2026: «además de a jugar, cargar video… a medida que voy escuchándolo lo voy
// anotando») ----------
// Para un video ya grabado, sin la cancha: se elige el video, se mira con el tablero al lado y se marca, para cada
// jugador en orden, cuándo aparece su carrera (APARECE, si se quiere) y qué contestó (ACERTÓ o NO SABE). Si no se marca
// APARECE, la carrera aparece sola: la primera, 4 s antes de su respuesta; las demás, 1,5 s después de la respuesta de
// la anterior. Al terminar se guarda como ronda (con el audio del video, sin reloj) y se abre en la pantalla de marcar,
// donde se ajusta todo con la onda. Los tiempos son los del video (el audio guardado dice desde cuándo arranca).
// Teclas: A aparece · 1 o S acertó · 2 o N no sabe · Retroceso deshacer · Espacio play o pausa · ← → 2 s (Shift, 10).
let fv = null;
const DESPUES_DE_RESPUESTA = 1.5, ANTES_DE_RESPUESTA = 4, AL_FINAL = 3, MARGEN_AUDIO = 2;
const reloj2 = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function salirDelVideo() {
    if (!fv) return;
    cancelAnimationFrame(fv.cuadro);
    fv.video?.pause();
    if (fv.url) URL.revokeObjectURL(fv.url);
    removeEventListener('keydown', teclasVideo);
    fv = null;
}
// Cuándo aparece cada carrera (lo marcado, o lo que sale solo) y las respuestas, como en una ronda.
function tiemposDelVideo() {
    const pasos = [];
    for (let i = 0; i < fv.lista.length; i++) {
        const m = fv.marcas[i] ?? {};
        let p;
        if (Number.isFinite(m.aparece)) p = m.aparece;
        else if (i === 0) p = Number.isFinite(m.resp?.t) ? Math.max(0, m.resp.t - ANTES_DE_RESPUESTA) : 0;
        else {
            const antes = fv.marcas[i - 1]?.resp?.t;
            p = Number.isFinite(antes) ? antes + DESPUES_DE_RESPUESTA : Infinity;
            if (Number.isFinite(m.resp?.t)) p = Math.min(p, m.resp.t - 0.5);
        }
        pasos.push(Math.max(i ? pasos[i - 1] + 0.1 : 0, p));
    }
    const aciertos = fv.marcas.flatMap((m, k) => (m?.resp ? [{ k, tipo: m.resp.tipo, toque: m.resp.t, momento: m.resp.t, movido: false }] : []));
    return { pasos, aciertos };
}
function rondaDelVideo({ cerrada = false } = {}) {
    const { pasos, aciertos } = tiemposDelVideo();
    const hechos = aciertos.length;
    const n = cerrada ? hechos : fv.lista.length;
    const ultimo = aciertos.at(-1)?.momento;
    return {
        edicion: fv.ed.id,
        nombreEdicion: fv.ed.nombre,
        fondo: fv.fondo,
        opacidad: opacidadDe(fv.ed),
        encuadre: fv.ed.encuadre ?? null,
        tonos: tonosCompletos(fv.ed),
        marco: fv.ed.marco ?? null,
        bandera: fv.bandera,
        seg: 0,
        carreras: fv.lista.slice(0, n),
        pasos: pasos.slice(0, n),
        final: cerrada || hechos === fv.lista.length ? (ultimo ?? 0) + AL_FINAL : 1e9,
        aciertos
    };
}
function marcarVideo(que) {
    if (!fv?.video) return;
    const t = Math.round(fv.video.currentTime * 1000) / 1000;
    const i = fv.marcas.findIndex((m) => !m?.resp);
    if (i < 0) return;
    const m = (fv.marcas[i] = fv.marcas[i] ?? {});
    if (que === 'aparece') m.aparece = t;
    else {
        if (Number.isFinite(m.aparece) && t < m.aparece + 0.3) return pintarEstadoVideo('La respuesta tiene que ir después de que aparece la carrera.');
        const antes = fv.marcas[i - 1]?.resp?.t;
        if (Number.isFinite(antes) && t <= antes) return pintarEstadoVideo('La respuesta tiene que ir después de la del jugador anterior.');
        m.resp = { tipo: que, t };
        fv.hechas.push(i);
    }
    if (que === 'aparece') fv.hechas.push(i);
    pintarMarcasVideo();
    dibujarTableroVideo();
}
function deshacerVideo() {
    const i = fv?.hechas.pop();
    if (i === undefined) return;
    const m = fv.marcas[i];
    if (m?.resp) delete m.resp;
    else if (m) delete m.aparece;
    pintarMarcasVideo();
    dibujarTableroVideo();
}
function teclasVideo(e) {
    if (!fv?.video || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest?.('input, textarea, select')) return;
    const k = e.key.toLowerCase();
    const v = fv.video;
    if (k === ' ') {
        e.preventDefault();
        return v.paused ? v.play().catch(() => {}) : v.pause();
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 10 : 2)));
        return;
    }
    const que = { a: 'aparece', 1: 'si', s: 'si', 2: 'no', n: 'no' }[k];
    if (que) {
        e.preventDefault();
        return marcarVideo(que);
    }
    if (e.key === 'Backspace' || k === 'z') {
        e.preventDefault();
        deshacerVideo();
    }
}
function pintarEstadoVideo(aviso = '') {
    const caja = document.getElementById('fv-estado');
    if (!caja || !fv) return;
    const hechos = fv.marcas.filter((m) => m?.resp).length;
    caja.classList.toggle('rojo', Boolean(aviso || fv.error));
    caja.textContent = aviso || fv.error || (fv.leyendo ? 'Leyendo el audio del video…' : hechos ? `${hechos} de ${fv.lista.length} marcados.` : 'Dale play y marcá mientras lo mirás.');
    const guardar = document.getElementById('fv-guardar');
    if (guardar) guardar.disabled = !hechos || fv.leyendo || !fv.audio;
}
function pintarMarcasVideo() {
    const lista = document.getElementById('fv-lista');
    if (!lista || !fv) return;
    const actual = fv.marcas.findIndex((m) => !m?.resp);
    lista.innerHTML = fv.lista.map((j, i) => {
        const m = fv.marcas[i] ?? {};
        const partes = [Number.isFinite(m.aparece) ? `aparece ${reloj2(m.aparece)}` : '', m.resp ? `${m.resp.tipo === 'si' ? 'ACERTÓ' : 'NO SABE'} ${reloj2(m.resp.t)}` : ''].filter(Boolean);
        return `<li class="${i === actual ? 'actual' : m.resp ? (m.resp.tipo === 'si' ? 'si' : 'no') : ''}"><span class="turno">${i + 1}</span><span class="fv-nombre">${esc(j.nombre)}</span><small>${esc(partes.join(' · ') || (i === actual ? 'ahora' : ''))}</small></li>`;
    }).join('');
    const ahora = document.getElementById('fv-ahora');
    if (ahora) ahora.innerHTML = actual < 0 ? '<b>Listo: marcaste a todos.</b> Tocá «Guardar y ajustar».' : `Ahora: <b>${actual + 1} · ${esc(fv.lista[actual].nombre)}</b>`;
    for (const b of document.querySelectorAll('[data-marca]')) b.disabled = actual < 0 || !fv.video;
    const deshacer = document.querySelector('[data-deshacer-video]');
    if (deshacer) deshacer.disabled = !fv.hechas.length;
    pintarEstadoVideo();
}
function dibujarTableroVideo() {
    const lienzo = document.getElementById('fv-tablero');
    if (!lienzo || !fv?.listoTablero) return;
    dibujarFalta(lienzo.getContext('2d'), fv.video ? fv.video.currentTime : 0, rondaDelVideo());
}
function seguirTablero() {
    if (!fv) return;
    dibujarTableroVideo();
    if (fv.video && !fv.video.paused) fv.cuadro = requestAnimationFrame(seguirTablero);
}
async function elegirVideo(archivo) {
    if (!archivo || !fv) return;
    if (fv.url) URL.revokeObjectURL(fv.url);
    fv.archivo = archivo;
    fv.url = URL.createObjectURL(archivo);
    fv.marcas = fv.lista.map(() => ({}));
    fv.hechas = [];
    fv.audio = null;
    fv.error = '';
    fv.leyendo = true;
    pintarPantallaVideo();
    const yo = fv;
    try {
        const audio = await leerAudioDeArchivo(archivo);
        if (fv !== yo) return;
        fv.audio = audio;
    } catch {
        if (fv !== yo) return;
        fv.error = `No se pudo leer el audio de este archivo${archivo.size > 400 * 1048576 ? ` (pesa ${Math.round(archivo.size / 1048576)} MB)` : ''}. Probá con una copia más liviana del mismo video (por ejemplo, en 720p) o solo con su audio.`;
    }
    fv.leyendo = false;
    pintarEstadoVideo();
}
async function guardarVideoYAjustar() {
    if (!fv?.audio) return;
    fv.video?.pause();
    const r = rondaDelVideo({ cerrada: true });
    if (!r.aciertos.length) return;
    const { frecuencia, muestras } = fv.audio;
    const desde = Math.max(0, Math.floor(Math.min(r.pasos[0], r.aciertos[0].momento) - MARGEN_AUDIO));
    const hasta = Math.min(muestras.length / frecuencia, r.final + 4);
    const audio = comprimirAudio({ muestras: muestras.subarray(Math.round(desde * frecuencia), Math.round(hasta * frecuencia)), frecuencia, desde });
    const fecha = Date.now();
    const ronda = { ...r, id: `falta-${fecha}`, juego: 'falta', fecha, pista: null, nombre: await nombreNuevo(fecha), origen: 'video', archivo: fv.archivo.name, fin: r.final + 4, eventos: [], video: false };
    const boton = document.getElementById('fv-guardar');
    if (boton) {
        boton.disabled = true;
        boton.textContent = 'Guardando…';
    }
    try {
        await guardarRonda(ronda, audio);
    } catch {
        if (boton) boton.textContent = 'Guardar y ajustar';
        return pintarEstadoVideo('No se pudo guardar la ronda en este navegador (¿falta lugar?).');
    }
    salirDelVideo();
    location.hash = `#/rondas/${encodeURIComponent(ronda.id)}`;
}
function pintarPantallaVideo() {
    const app = fv.app;
    const id = encodeURIComponent(fv.ed.id);
    app.innerHTML = `
<section class="pagina falta-pagina fv-pagina">
  <div class="arriba"><a class="volver" href="#/falta/${id}">${flecha} ${esc(fv.ed.nombre)}</a><p class="paso" style="margin:0">CARGAR EL VIDEO</p></div>
  <h1 class="titulo" style="margin-top: 14px">Marcá mirando el video</h1>
  <p class="bajada">Para un video que ya grabaste. Mientras lo mirás, marcá cuándo aparece la carrera de cada jugador (si querés) y qué contestó. Después, en la pantalla de marcar, ajustás todo con la onda del audio y armás el video.</p>
  ${fv.url ? `<div class="fv-cuerpo">
    <div class="fv-izq">
      <video id="fv-video" src="${fv.url}" controls playsinline preload="auto"></video>
    </div>
    <div class="fv-der">
      <canvas id="fv-tablero" width="1920" height="1080" aria-label="El tablero, como va quedando"></canvas>
      <p class="fv-ahora" id="fv-ahora"></p>
      <div class="fv-botones">
        <button class="boton gris" data-marca="aparece">Aparece <kbd>A</kbd></button>
        <button class="boton fv-si" data-marca="si">Acertó <kbd>1</kbd></button>
        <button class="boton fv-no" data-marca="no">No sabe <kbd>2</kbd></button>
      </div>
      <button class="ronda-texto" data-deshacer-video>Deshacer la última <kbd>⌫</kbd></button>
      <ol class="fv-lista" id="fv-lista"></ol>
      <p class="fv-teclas">Espacio: play o pausa · ← →: 2 s (con Shift, 10) · Si no marcás «Aparece», la carrera sale sola antes de la respuesta.</p>
      <label class="ronda-texto fv-otro">Elegir otro video<input type="file" id="fv-archivo" accept="video/*,audio/*" hidden></label>
    </div>
  </div>` : `<label class="boton fv-elegir">Elegir el video<input type="file" id="fv-archivo" accept="video/*,audio/*" hidden></label>
  <p class="nota">Van ${fv.lista.length} ${fv.lista.length === 1 ? 'jugador' : 'jugadores'}, en el orden de la edición: ${esc(fv.lista.map((j) => j.nombre).join(', '))}.</p>`}
</section>
<div class="barra-abajo"><div class="barra-tanda"><div class="barra-fila">
  <p class="contador" id="fv-estado"></p>
  <button class="boton" id="fv-guardar" disabled>Guardar y ajustar</button>
</div></div></div>`;
    document.getElementById('fv-archivo').onchange = (e) => {
        const archivo = e.target.files?.[0];
        e.target.value = '';
        if (archivo) elegirVideo(archivo);
    };
    document.getElementById('fv-guardar').onclick = guardarVideoYAjustar;
    fv.video = document.getElementById('fv-video');
    if (fv.video) {
        fv.video.onplay = () => {
            cancelAnimationFrame(fv.cuadro);
            seguirTablero();
        };
        fv.video.onseeked = fv.video.onpause = fv.video.onloadeddata = () => dibujarTableroVideo();
    }
    app.onclick = (e) => {
        const b = e.target.closest('[data-marca]');
        if (b) return marcarVideo(b.dataset.marca);
        if (e.target.closest('[data-deshacer-video]')) return deshacerVideo();
    };
    pintarMarcasVideo();
    dibujarTableroVideo();
}
export async function faltaVideo(app, id) {
    salirDelVideo();
    const ed = edicionDe(id);
    if (!ed) return (location.hash = '#/falta');
    const hash = location.hash;
    const imgs = await imagenesDe(ed.id);
    if (location.hash !== hash) return;
    const lista = listaDeJuego(ed, imgs);
    if (!lista.length) return (location.hash = `#/falta/${encodeURIComponent(id)}`);
    app.onchange = app.oninput = app.onfocusin = app.onpointerdown = null;
    fv = { app, ed, lista, fondo: imgs.get(claveFondo(ed.id)) ?? null, bandera: banderaDe(ed, imgs), marcas: lista.map(() => ({})), hechas: [], url: '', video: null, audio: null, leyendo: false, error: '', listoTablero: false, cuadro: 0 };
    addEventListener('keydown', teclasVideo);
    pintarPantallaVideo();
    const yo = fv;
    await prepararFalta(rondaDelVideo()).catch(() => {});
    if (fv !== yo) return;
    fv.listoTablero = true;
    dibujarTableroVideo();
}
