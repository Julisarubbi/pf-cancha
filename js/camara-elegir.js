// La pantalla de cortes: elegir el video de la cámara, ubicarlo con el sonido de la ronda, el aviso del celular y los dos videos
// (el de la cámara y el que se ve).
// Es una parte de la pantalla de cortes (js/camara-pantalla.js), que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la
// base (js/camara-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { sincronizar } from './sincronizar.js';
import { ultimaCamara, abrirCamara, sonidoParaSincronizar, recordarCamara, a8000 } from './camara.js';
import * as CO from './camara-cortes.js';
import { cuadrosDe } from './cuadros.js';
import { videoRecordado, abrirRecordado, campoDeVideo, soltarVideo, htmlMarco, recuerdaVideos } from './elegir-video.js';
import * as SU from './subtitulos.js';
import { s, esc, cabeza, elegidor, entre, graficaEn, CLAVE_TABLERO, leerClave, CLAVE_CALIDAD, CLAVE_ARMANDO, soloEsto, partePorDefecto, textoGuardado, repartirFrase, irA, dondeEstaba, EFECTOS, VOLUMEN_MAX, CLAVE_VOLUMEN, CLAVE_COLOR, guardarLuego, SEGURO, deCerca, altoFrase, comoSeVe, pintarColor, pintarPlay, saltar, sonarEfectos, callar, pista, enElGancho, ponerCamaraEn, pantalla, cajaYaArmado, pintarYaArmado } from './camara-base.js';
import { cargarLogo, logoGuardado } from './camara-logo.js';
import { publicarGuardado } from './camara-portada.js';
import { vaciarVideo } from './comun.js';

// ---------- Elegir el video ----------
// El de esta ronda: con el que se marcó o el que ya se cortó.
const suVideo = (r = s.ronda) => r.camara?.archivo || (r.origen === 'video' ? r.archivo : '');
// Si el navegador se acuerda de dónde está y ya deja leerlo (al recargar la página, por ejemplo), se abre solo.
export async function elDeAntes() {
    const yo = s, x = await videoRecordado(suVideo(), s.ronda.camara?.peso);
    yo.recordado = x;
    return x?.abierto ? abrirRecordado(x).catch(() => (yo.recordado = null)) : null;
}
export function pintarElegir(error = '') {
    const r = s.ronda, mismo = suVideo(), x = s.recordado;
    const otro = error || x ? null : ultimaCamara(); // varios hinchas en un mismo video
    const cortes = (r.camara?.tramos ?? []).length > 1, quedan = cortes ? CO.cuantosSalen(r.camara.tramos) : 0;
    const pasos = ['La gráfica se ubica sola con el sonido.', 'Cortás el video y acomodás la cámara.', 'Sale el video terminado, sin pasar por CapCut.'];
    s.app.innerHTML = `<section class="pagina cam-pagina cam-antes">
  ${cabeza()}
  <div class="ev-cuerpo">
    ${htmlMarco('cam-archivo')}
    <div class="ev-lado">
      ${cajaYaArmado()}
      <div class="ev-caja">
        ${mismo ? `<p class="ev-cual">Esta ronda es del video <b>${esc(mismo)}</b></p>` : '<p class="ev-cual">Elegí el video que grabó la cámara en esta ronda.</p>'}
        ${cortes ? `<p class="ronda-nota"><b class="cam-guardados">Tus cortes están guardados</b> (${quedan === 1 ? 'sale 1 pedazo' : `salen ${quedan} pedazos`}): seguís donde estabas.</p>` : ''}
        <p class="ronda-nota rojo" id="ev-error" role="alert">${esc(error)}</p>
        ${x ? `<button class="boton cam-elegir" id="cam-seguir">Seguir con ese video</button>` : ''}
        ${otro ? `<button class="boton cam-elegir" id="cam-mismo">Usar «${esc(otro.name)}»<small>El último que elegiste, si es el mismo</small></button>` : ''}
        ${elegidor(x || otro ? 'Elegir otro video' : 'Elegir el video de la cámara', `boton cam-elegir${x || otro ? ' gris' : ''}`)}
        <p class="ronda-nota">${recuerdaVideos() ? 'PF Cancha no copia el video: se acuerda de dónde está. Mientras no lo muevas ni le cambies el nombre, la próxima vez se abre con un clic.' : 'El video no se guarda en PF Cancha, para no llenar el celular: si volvés otro día, lo elegís de nuevo y la gráfica queda donde la dejaste.'}</p>
      </div>
      <ol class="ev-pasos">${pasos.map((t, i) => `<li><span class="turno">${i + 1}</span>${t}</li>`).join('')}</ol>
    </div>
  </div>
</section>`;
    const usar = (archivo, porque) => (archivo ? elegir(archivo) : (document.getElementById('ev-error').textContent = porque ?? ''));
    campoDeVideo(document.getElementById('cam-archivo'), usar);
    soltarVideo(document.getElementById('ev-marco'), usar);
    if (otro) document.getElementById('cam-mismo').onclick = () => elegir(otro);
    if (x) document.getElementById('cam-seguir').onclick = () => {
        const yo = s;
        abrirRecordado(x).then((archivo) => s === yo && elegir(archivo), (e) => {
            if (s !== yo) return;
            if (!/permiso/.test(e.message)) s.recordado = null;
            pintarElegir(e.message);
        });
    };
    pintarYaArmado();
    pintarVista();
}
// En el marco, la gráfica como queda al final, donde va a ir.
export function pintarVista() {
    const lienzo = document.getElementById('ev-vista');
    if (!lienzo || !s?.preparada) return;
    s.lugar ??= lugarGuardado();
    s.corre ??= 0;
    const w = entre(Math.round(lienzo.clientWidth * (window.devicePixelRatio || 1)), 360, 1080), h = Math.round((w * 16) / 9);
    Object.assign(lienzo, { width: w, height: h });
    graficaEn({})(lienzo.getContext('2d'), Math.max(s.inicio, s.fin - 0.2) + s.corre, w, h);
}

function lugarGuardado() {
    const { juego, ronda: r } = s;
    if (juego.encuadre) return null;
    let ultimo = null;
    try {
        ultimo = JSON.parse(localStorage.getItem(CLAVE_TABLERO) ?? 'null');
    } catch {
        /* el de siempre */
    }
    const propio = r.camara?.k ? r.camara : ultimo?.[juego.ancho > juego.alto ? 'ancho' : 'cuadrado'];
    const k = Number(propio?.k) || Math.min(0.94, (0.4 * 1920 * juego.ancho) / juego.alto / 1080);
    return { k: entre(k, 0.4, 1), y: entre(Number(propio?.y) || 0.69, 0.05, 0.95) };
}

export async function elegir(archivo) {
    const yo = s;
    if (s.video?.src === s.url) vaciarVideo(s.video); // el que estaba, antes de soltar su dirección
    if (s.url) URL.revokeObjectURL(s.url);
    if (s.urlHecho) {
        vaciarVideo(document.getElementById('cam-hecho'));
        URL.revokeObjectURL(s.urlHecho);
    }
    recordarCamara(s.id, archivo);
    const antes = s.ronda.camara;
    let sigue = antes && antes.peso === archivo.size;
    Object.assign(s, {
        archivo, url: URL.createObjectURL(archivo), camara: null, abierta: false, dura: 0, error: '', hecho: null, urlHecho: null, armando: false,
        lugar: lugarGuardado(), corre: sigue ? antes.corre : 0, tramos: null, gancho: null, enGancho: false, encuadres: { ...CO.ENCUADRES, ...(antes?.encuadres ?? {}) }, pasos: [], futuros: [], onda: null, ventana: 8, cual: 0, cuadros: null,
        vol: volumenGuardado(antes), color: colorGuardado(antes), como: sigue ? 'guardado' : 'buscando', calidad: null, ...logoGuardado(antes), ...textoGuardado(antes), ...publicarGuardado(antes)
    });
    cargarLogo();
    SU.cargarLetra().then(() => s === yo && (s.sinDibujar = true));
    pantalla.pintar();
    const v = s.video;
    try {
        await new Promise((ok, mal) => {
            if (v.readyState >= 1) return ok();
            v.addEventListener('loadedmetadata', ok, { once: true });
            v.addEventListener('error', () => mal(new Error('no se abre')), { once: true });
        });
        if (!v.videoWidth || !Number.isFinite(v.duration)) throw new Error('sin imagen');
    } catch {
        if (s === yo && s.archivo === archivo) pintarElegir(`Este navegador no puede mostrar «${archivo.name}». Probá con el video tal como lo grabó la cámara, desde Safari en el iPhone o Chrome en la compu.`);
        return;
    }
    if (s !== yo || s.archivo !== archivo) return;
    s.dura = v.duration;
    s.sobra = CO.sobraDe(s.video.videoWidth, s.video.videoHeight);
    // En 4K aunque la cámara haya grabado en 1080: la gráfica sale en la mayor resolución (PF, 23/12/2026). Si se eligió 1080, queda así.
    s.calidad = leerClave(CLAVE_CALIDAD) === '1080' ? '1080' : '4k';
    // Otra copia del mismo video (más liviana, por WhatsApp, por ejemplo): dura lo mismo, así que los cortes le sirven.
    if (!sigue && antes?.tramos?.length && Math.abs(antes.tramos.at(-1).hasta - s.dura) < 0.12) {
        sigue = true;
        Object.assign(s, { corre: antes.corre, como: 'copia' });
    }
    if (sigue && antes.tramos) s.tramos = CO.enRegla(antes.tramos, s.dura);
    else if (sigue && Number.isFinite(antes.desde)) s.tramos = soloEsto(antes.desde, antes.hasta);
    else partePorDefecto();
    if (sigue && antes.gancho?.hasta <= s.dura + 0.01) s.gancho = antes.gancho;
    if (!sigue) Object.assign(s, { sub: null, guardados: [], frasesPuestas: [] }); // es otro video: la frase del comienzo queda escrita y se reparte de nuevo
    if (!s.sub && s.frase) repartirFrase();
    irA(dondeEstaba() ?? (sigue ? primera() : 0));
    // Si la última vez el armado en 4K no terminó (el celular cerró la página), se avisa: en el celular, en «Más», que es donde se ve.
    const cortado = leerClave(CLAVE_ARMANDO);
    s.seCorto = cortado?.id === s.id && cortado.calidad === '4k';
    if (s.seCorto) irASolapa('mas');
    pantalla.pintarPanel();
    try {
        s.camara = await abrirCamara(archivo);
    } catch {
        s.camara = null; // va con el <video>
    }
    if (s !== yo || s.archivo !== archivo) return;
    s.abierta = true; // ya se sabe cómo se lee la cámara (la fila de armados espera esto: js/fila-armados.js)
    if (s.camara?.video) s.cuadros = Float64Array.from(s.camara.video.tabla.t).sort();
    // Una ronda de la cancha que nunca se cortó: recién acá se sabe a cuántos cuadros va el video (js/cuadros.js).
    if (s.juego.cuadros && s.camara?.video && !s.ronda.cuadros && s.ronda.origen !== 'video' && !antes) s.ronda.cuadros = cuadrosDe(s.camara.video.cps);
    pantalla.pintarPanel();
    if (!sigue) return ubicar({ parte: true });
    const sonido = await sonidoParaSincronizar(archivo, s.camara).catch(() => null);
    if (s !== yo || s.archivo !== archivo) return;
    pantalla.ponerOnda(sonido);
    if (pantalla.ponerFrasesDelJuego()) pantalla.pintarPanel();
}
// El volumen de la cámara y el de los efectos (PF, 23/12/2026: «regular el volumen manualmente»). El de los efectos queda para la
// próxima ronda; el de la cámara no, porque depende de cada grabación. Antes se guardaba solo `efectos` (no, bajos o si).
function volumenGuardado(antes) {
    const v = antes?.volumen, de = (x, si) => (Number.isFinite(x) ? entre(x, 0, VOLUMEN_MAX) : si);
    const efectos = antes ? EFECTOS.find(([id]) => id === antes.efectos)?.[2] ?? 1 : leerClave(CLAVE_VOLUMEN)?.efectos;
    return { camara: de(v?.camara, 1), efectos: de(v?.efectos ?? efectos, 1) };
}
// La corrección de color arranca como se la dejó la última vez; una ronda que ya se cortó sin ella, sin ella.
const colorGuardado = (antes) => entre(Number(antes ? antes.color : leerClave(CLAVE_COLOR)) || 0, 0, 100);
// La primera respuesta, un segundo antes; en segundos de la cámara.
export const primera = () => entre((s.ronda.aciertos[0]?.momento ?? s.inicio) + s.corre - 1, 0, Math.max(0, s.dura - 0.1));

// ---------- Ubicarla con el sonido ----------
export async function ubicar({ parte = false } = {}) {
    const yo = s, archivo = s.archivo;
    if (!s.audio) {
        s.como = 'sin-sonido';
        pantalla.pintarPanel();
        const sonido = await sonidoParaSincronizar(archivo, s.camara).catch(() => null);
        if (s !== yo || s.archivo !== archivo) return;
        pantalla.ponerOnda(sonido);
        if (pantalla.ponerFrasesDelJuego()) pantalla.pintarPanel();
        return;
    }
    s.como = 'buscando';
    pantalla.pintarPanel();
    let r = null;
    try {
        const camara = await sonidoParaSincronizar(archivo, s.camara);
        if (s !== yo || s.archivo !== archivo) return;
        pantalla.ponerOnda(camara);
        await new Promise((ok) => setTimeout(ok, 30)); // que se vea el aviso
        r = sincronizar(a8000(s.audio), camara);
    } catch {
        r = null; // el video no tiene sonido, o no se pudo leer
    }
    if (s !== yo || s.archivo !== archivo) return;
    if (r && r.seguro >= SEGURO) {
        s.corre = r.lugar - s.audio.desde;
        s.como = 'solo';
    } else {
        s.corre = 0;
        s.como = s.ronda.origen === 'video' && s.ronda.archivo === archivo.name ? 'mismo' : 'no-encontrado';
        irASolapa('grafica');
    }
    if (parte) partePorDefecto();
    if (parte && s.frase && (!s.sub || s.sub.sola)) repartirFrase();
    pantalla.ponerFrasesDelJuego();
    guardarLuego();
    irA(dondeEstaba() ?? primera());
    pantalla.pintarPanel();
}

// ---------- En el celular ----------
// (PF, 23/12/2026, editando desde el iPhone: «es muy difícil entender todo, no es práctica la movilidad sobre la línea de
// tiempo… yo muevo un poco y ya se me mueve el fotograma o la posición de la gráfica… que no esté todo tan abajo».) Todo entra
// en una pantalla, como en CapCut: el video, la línea y, abajo, las herramientas de la solapa elegida. Y nada se mueve sin
// querer: en el video, la cámara se arrastra solo en «Cámara» y la gráfica solo en «Gráfica» (un toque reproduce o pausa); en
// la línea el dedo solo recorre, y para estirar un pedazo primero se lo toca.
// En la compu (PF, 23/12/2026: «más grande la línea de tiempo… darle más espacio a lo que es la edición») son las mismas, al
// lado de lo que se ajusta: así entra todo sin bajar, y la línea de tiempo ocupa todo el ancho. Cortar no hace falta: esas
// herramientas están siempre. Lo que se toca en el video o en la línea abre su solapa.
export const chica = () => matchMedia('(max-width: 959px)').matches;
export const conDedo = () => matchMedia('(pointer: coarse)').matches;
const trazo = (d) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const SOLAPAS = [
    ['cortar', 'Cortar', trazo('<circle cx="6" cy="6.5" r="2.8"/><circle cx="6" cy="17.5" r="2.8"/><path d="M8.3 8.3L20 18M8.3 15.7L20 6"/>')],
    ['camara', 'Cámara', trazo('<path d="M4 9V6a2 2 0 0 1 2-2h3M20 9V6a2 2 0 0 0-2-2h-3M4 15v3a2 2 0 0 0 2 2h3M20 15v3a2 2 0 0 1-2 2h-3"/><circle cx="12" cy="12" r="3.2"/>')],
    ['grafica', 'Gráfica', trazo('<path d="M7 5h10l4 14H3z"/><path d="M5.4 11h13.2"/>')],
    ['logo', 'Logo', trazo('<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.500 9.7l5.900-.8z"/>')],
    ['texto', 'Texto', trazo('<path d="M5 7V5h14v2M12 5v14M9 19h6"/>')],
    ['mas', 'Más', trazo('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>')]
];
export const mostrar = (id) => !chica() && s.solapa !== id && irASolapa(id);
export function irASolapa(id) {
    Object.assign(s, { solapa: id, manijas: null });
    if (id === 'texto') {
        if (s.sub) deCerca();
        requestAnimationFrame(altoFrase);
    }
    const pagina = document.querySelector('.cam-pagina');
    if (!pagina) return;
    pagina.dataset.solapa = id;
    for (const b of pagina.querySelectorAll('[data-ir]')) b.setAttribute('aria-selected', String(b.dataset.ir === id));
    document.getElementById('cam-panel').scrollTop = 0;
    s.sinDibujar = true;
    pantalla.dibujarOnda(); // en «Cámara», en el celular, la línea es más baja
}

// ---------- Los dos videos ----------
// En la compu el video está dos veces: mientras uno suena, el otro espera parado donde sigue después del corte y arranca justo
// ahí. Con uno solo había que ir a buscar ese cuadro y se trababa (PF, 23/12/2026: «me tira un tironcito»). El que se ve es
// siempre s.video (#cam-video). Es solo para mirar: el terminado se arma cuadro por cuadro. En el celular va con uno.
export const conDos = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
export function atender(v) {
    const si = () => s && s.video === v;
    v.addEventListener('play', () => si() && pintarPlay());
    v.addEventListener('playing', () => si() && sonarEfectos());
    for (const e of ['pause', 'waiting', 'seeking']) v.addEventListener(e, () => {
        if (!si()) return;
        if (e !== 'waiting' && s.sigue?.anda) soltarElQueSigue(); // se frenó o se fue a otro lado
        if (!s.pasando) callar(); // al pasar un corte, lo que ya estaba sonando termina
        pintarPlay();
    });
    v.addEventListener('seeked', () => {
        if (!s) return;
        if (!si()) {
            if (s.otro === v && s.sigue && Math.abs(v.currentTime - s.sigue.desde) < 0.05) s.sigue.listo = true;
            return;
        }
        const va = s.pendiente;
        if (s.color && s.tramos && !s.armando) pintarColor(comoSeVe()); // recorriendo la línea, cada cuadro por el que pasa
        s.pasando = false;
        s.pendiente = null;
        if (va !== null && va !== undefined) saltar(va);
        else if (!v.paused) sonarEfectos();
    });
    // El cuadro que se está viendo, con su segundo exacto; si el navegador no lo dice, el del reloj.
    if (!v.requestVideoFrameCallback) return;
    const cada = (_, { mediaTime }) => {
        if (!s || !v.isConnected) return;
        v.requestVideoFrameCallback(cada);
        if (s.video !== v || (s.pendiente ?? null) !== null || (v.seeking && Math.abs(mediaTime - v.currentTime) > 0.1)) return; // un cuadro de antes del salto
        s.t = mediaTime;
        s.sinDibujar = true;
    };
    v.requestVideoFrameCallback(cada);
}
// El próximo salto: { termina, desde }, en segundos de la cámara. Una división sin nada sacado se pasa de largo.
function proximoSalto(t) {
    const L = pista();
    let k = enElGancho() ? 0 : L.findLastIndex((p) => p.i >= 0 && t >= p.desde - 1e-3);
    while (k >= 0 && L[k + 1]) {
        if (L[k].i < 0 || Math.abs(L[k + 1].desde - L[k].hasta) > 1e-4) return { termina: L[k].hasta, desde: L[k + 1].desde };
        k++;
    }
    return null;
}
export function alistarElQueSigue(t) {
    const o = s.otro, q = o && proximoSalto(t);
    if (!q) return;
    if (s.sigue?.termina !== q.termina || s.sigue.desde !== q.desde) {
        o.pause();
        o.muted = true;
        s.sigue = { ...q, listo: false, anda: 0 };
        o.currentTime = q.desde + 0.001;
        ponerCamaraEn(o, CO.escalaEn(s.tramos, q.desde + 0.001, s.sobra));
        return;
    }
    const n = s.sigue, demora = s.demora ?? 0.08; // cuánto tarda este equipo en arrancar un video parado
    if (n.listo && !n.anda && q.termina - t <= demora * s.video.playbackRate) {
        n.anda = performance.now();
        o.play().catch(() => (s.otro = null)); // no lo deja: como con uno solo
    } else if (n.anda && !n.medido && o.currentTime > n.desde + 0.003) {
        n.medido = true;
        const tardo = (performance.now() - n.anda) / 1000 - (o.currentTime - n.desde);
        s.demora = entre(demora * 0.6 + (tardo + 0.012) * 0.4, 0.02, 0.3);
    }
}
function soltarElQueSigue() {
    s.otro?.pause();
    s.sigue = null;
}
// En el corte: el que esperaba pasa a ser el que se ve. Devuelve false si no llegó a estar listo.
export function pasarAlOtro() {
    const a = s.video, b = s.otro, n = s.sigue;
    if (!b || !n?.anda || b.paused || !(b.currentTime > n.desde + 0.0015)) return false;
    [a.id, b.id] = [b.id, a.id];
    a.classList.add('cam-atras');
    b.classList.remove('cam-atras');
    b.muted = false;
    a.muted = true;
    Object.assign(s, { video: b, otro: a, sigue: null, enGancho: false, t: b.currentTime, pasando: true, sinDibujar: true });
    a.pause();
    sonarEfectos();
    s.pasando = false;
    return true;
}
