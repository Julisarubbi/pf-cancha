// «Con el video de la cámara» (PF, 22/12/2026): la gráfica ya puesta encima de lo que grabó la cámara, para ver cómo
// queda y sacar el video terminado sin pasar por CapCut. Se entra desde la pestaña Video de cada ronda.
//   1. Se elige el video de la cámara. No se guarda: pesa mucho y ya está en Fotos. Se acuerda de dónde va cada cosa.
//   2. Se ubica solo, comparando su sonido con el de la ronda (js/sincronizar.js). Si no puede, o para afinar, a mano.
//   3. Se corta, como en CapCut (PF, 23/12/2026): se divide donde está el cursor y se saca el pedazo que sobra. La gráfica y
//      los efectos siguen al corte, porque van con el segundo de la cámara. Las cuentas, en js/camara-cortes.js.
//   4. Se acomodan la gráfica y la cámara (con su escala, en cada pedazo) arrastrándolas, y se eligen los efectos y la calidad.
//   5. ARMAR EL VIDEO (js/camara.js): cada cuadro de la cámara con el suyo de la gráfica.
// Lo que se ve es la cámara en un <video> y, arriba, un lienzo con la gráfica: la dibuja el motor de cada formato, el mismo
// que arma el video de siempre.
// Ruta: #/rondas/<id>/camara

import { leerRonda, leerAudio, cambiarRonda, audioComoNumeros } from './rondas.js';
import { juegoDe, tituloDe } from './juegos-ronda.js';
import { duracionDeRonda, eventosDelVideo, escalado, inicioDe, sello, textoFalta, recordarEncuadre } from './rondas-pantalla.js';
import { sincronizar } from './sincronizar.js';
import { abrirCamara, armarSobreCamara, sonidoParaSincronizar, a8000, pesoPorSegundo, camaraDe, recordarCamara, ultimaCamara, MOTIVO } from './camara.js';
import * as CO from './camara-cortes.js';
import { dondeSeMarco, seguirMarcando } from './cargar-video.js';
import { muestrasDePista, muestrasDeSonido, puedeCompartir, compartirArchivo, bajarArchivo, soloEnviar } from './sonidos.js';
import { modoParaSonar } from './limpio.js';

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const iconoPlay = '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>';
const iconoPausa = '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor"/></svg>';
const iconoCuadro = (d) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
const iconoIr = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="5" width="3" height="14" rx="1" fill="currentColor"/><path d="M20 5v14L9 12z" fill="currentColor"/></svg>';
const iconoTijera = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18" stroke-dasharray="3 3.5"/><path d="M8 8l-4 4 4 4M16 8l4 4-4 4"/></svg>';
const iconoLado = (derecha) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${derecha ? '' : ' style="transform:scaleX(-1)"'}><path d="M8 4v16"/><path d="M12 8h8v8h-8z" stroke-dasharray="2.5 3"/></svg>`;
const iconoSacar = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/></svg>';
const iconoPoner = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const iconoJuntar = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h7M7 8.5l3.5 3.5L7 15.5M21 12h-7M17 8.5L13.5 12l3.5 3.5"/></svg>';
const iconoDeshacer = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4L4 8l4 4"/><path d="M4 8h10a6 6 0 0 1 0 12h-3"/></svg>';
const entre = (x, a, b) => Math.max(a, Math.min(b, x));
const minutos = (t) => {
    const d = Math.round(Math.max(0, t) * 10);
    return `${Math.floor(d / 600)}:${String(Math.floor((d % 600) / 10)).padStart(2, '0')},${d % 10}`;
};
const pesoDe = (bytes) => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1).replace('.', ',')} GB` : `${Math.max(1, Math.round(bytes / 1e6))} MB`);
const SEGURO = 0.5; // de 0 a 1, lo parecido que tiene que ser el sonido para darlo por ubicado
const ENTERO_HASTA = 180; // un video más corto que esto sale entero; uno largo, solo la parte de la ronda
const EFECTOS = [['no', 'Sin efectos', 0], ['bajos', 'Más bajos', 0.5], ['si', 'Normales', 1]];
// Los juegos con tablero (falta, carrera, campeones…) no tienen tamaño ni altura propios: van en un cuadro sobre la cámara,
// abajo, para no taparle la cara al hincha. Se acuerda del último lugar que se usó.
const CLAVE_TABLERO = 'pfc:camara:tablero';
const NOMBRES = { abierto: 'Abierto', cerca: 'Cerca' };

let s = null;

export function salirDeCamara() {
    if (!s) return;
    s.cortado = true; // si estaba armando, se corta
    cancelAnimationFrame(s.vuelta);
    clearTimeout(s.guardarLuego);
    if (s.guardarLuego) guardar();
    callar();
    s.ac?.close?.().catch(() => {});
    s.video?.pause();
    s.video?.removeAttribute('src');
    s.video?.load();
    for (const u of [s.url, s.urlHecho]) if (u) URL.revokeObjectURL(u);
    removeEventListener('keydown', teclas);
    removeEventListener('resize', alCambiarTamano);
    s = null;
}

export async function pantallaCamara(app, id) {
    salirDeCamara();
    app.onclick = null;
    app.innerHTML = '<section class="pagina"><p class="nota">Abriendo la ronda…</p></section>';
    const yo = (s = { app, id, cortado: false, sonidos: {}, sonando: [], t: 0 });
    let ronda = null, crudo = null;
    try {
        [ronda, crudo] = await Promise.all([leerRonda(id), leerAudio(id)]);
    } catch {
        /* abajo avisa */
    }
    if (s !== yo) return;
    if (!ronda) {
        app.innerHTML = `<section class="pagina"><div class="arriba"><a class="volver" href="#/rondas">${flecha} Rondas</a></div><p class="nota">No está esa ronda en este celular.</p></section>`;
        return;
    }
    const juego = juegoDe(ronda);
    Object.assign(s, { ronda, juego, audio: audioComoNumeros(crudo), inicio: inicioDe(ronda), fin: duracionDeRonda(ronda) });
    app.onclick = tocar;
    addEventListener('keydown', teclas);
    addEventListener('resize', alCambiarTamano);
    const lista = juego.preparar(ronda);
    const archivo = camaraDe(id);
    if (archivo) elegir(archivo);
    else pintarElegir();
    await lista;
    if (s !== yo) return;
    s.preparada = true;
    dibujar();
    for (const tipo of new Set(eventosDelVideo(ronda).map((e) => e.tipo))) muestrasDeSonido(tipo).then((x) => (yo.sonidos[tipo] = x)).catch(() => {});
}

// «Corregir las marcas»: la pantalla donde se marcó, con el video y las marcas puestas; al volver, los cortes siguen.
const cabeza = (marcas = dondeSeMarco(s.id)) => `<div class="arriba"><a class="volver" href="#/rondas/${encodeURIComponent(s.id)}">${flecha} La ronda</a><p class="marca">PF CANCHA</p></div>
  <div class="cam-cabeza"><h1>Con el video de la cámara</h1><p class="ronda-datos">${esc(s.ronda.nombre || 'Hincha')} · ${esc(tituloDe(s.ronda))}</p>${marcas ? `<a class="ronda-texto cam-marcas" href="${esc(marcas)}" data-marcas>Corregir las marcas</a>` : ''}</div>`;
const elegidor = (texto, clase) => `<label class="${clase}">${texto}<input type="file" id="cam-archivo" accept="video/*" hidden></label>`;

// ---------- Elegir el video ----------
function pintarElegir(error = '') {
    const r = s.ronda;
    const otro = error ? null : ultimaCamara(); // varios hinchas en un mismo video
    const mismo = r.camara?.archivo || (r.origen === 'video' ? r.archivo : '');
    const cortes = (r.camara?.tramos ?? []).length > 1, quedan = cortes ? CO.cuantosSalen(r.camara.tramos) : 0;
    s.app.innerHTML = `<section class="pagina">
  ${cabeza()}
  <p class="nota">Elegí el video que grabó la cámara en esta ronda y mirá la gráfica ya puesta encima. Se ubica sola con el sonido, y sale el video terminado, sin pasar por CapCut.</p>
  ${mismo ? `<p class="nota">Es el video <b>${esc(mismo)}</b>.${cortes ? ` <b class="cam-guardados">Tus cortes están guardados</b> (${quedan === 1 ? 'sale 1 pedazo' : `salen ${quedan} pedazos`}): elegí el mismo video y seguís donde estabas.` : ''}</p>` : ''}
  ${error ? `<p class="ronda-nota rojo">${esc(error)}</p>` : ''}
  ${otro ? `<button class="boton cam-elegir" id="cam-mismo">Usar «${esc(otro.name)}»<small>El último que elegiste, si es el mismo</small></button>` : ''}
  ${elegidor(otro ? 'Elegir otro video' : 'Elegir el video de la cámara', `boton cam-elegir${otro ? ' gris' : ''}`)}
  <p class="ronda-nota">El video no se guarda en PF Cancha, para no llenar el celular: si volvés otro día, lo elegís de nuevo y la gráfica queda donde la dejaste.</p>
</section>`;
    document.getElementById('cam-archivo').onchange = (e) => e.target.files[0] && elegir(e.target.files[0]);
    if (otro) document.getElementById('cam-mismo').onclick = () => elegir(otro);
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

async function elegir(archivo) {
    const yo = s;
    if (s.url) URL.revokeObjectURL(s.url);
    if (s.urlHecho) URL.revokeObjectURL(s.urlHecho);
    recordarCamara(s.id, archivo);
    const antes = s.ronda.camara, sigue = antes && antes.peso === archivo.size;
    Object.assign(s, {
        archivo, url: URL.createObjectURL(archivo), camara: null, dura: 0, error: '', hecho: null, urlHecho: null, armando: false,
        lugar: lugarGuardado(), corre: sigue ? antes.corre : 0, tramos: null, gancho: null, enGancho: false, encuadres: { ...CO.ENCUADRES, ...(antes?.encuadres ?? {}) }, pasos: [], onda: null, ventana: 8, cual: 0, cuadros: null,
        efectos: antes?.efectos ?? 'si', como: sigue ? 'guardado' : 'buscando', calidad: null
    });
    pintar();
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
    s.calidad = grande() ? '4k' : '1080';
    if (sigue && antes.tramos) s.tramos = CO.enRegla(antes.tramos, s.dura);
    else if (sigue && Number.isFinite(antes.desde)) s.tramos = soloEsto(antes.desde, antes.hasta);
    else partePorDefecto();
    if (sigue && antes.gancho?.hasta <= s.dura + 0.01) s.gancho = antes.gancho;
    irA(sigue ? primera() : 0);
    pintarPanel();
    try {
        s.camara = await abrirCamara(archivo);
    } catch {
        s.camara = null; // va con el <video>
    }
    if (s !== yo || s.archivo !== archivo) return;
    if (s.camara?.video) s.cuadros = Float64Array.from(s.camara.video.tabla.t).sort();
    pintarPanel();
    if (!sigue) return ubicar({ parte: true });
    const sonido = await sonidoParaSincronizar(archivo, s.camara).catch(() => null);
    if (s === yo && s.archivo === archivo) ponerOnda(sonido);
}
// ¿La cámara grabó en 4K?
const grande = () => Math.min(s.video.videoWidth, s.video.videoHeight) >= 2000;
const cuadro = () => 1 / entre(s.camara?.video?.cps ?? 30, 10, 60);
// La primera respuesta, un segundo antes; en segundos de la cámara.
const primera = () => entre((s.ronda.aciertos[0]?.momento ?? s.inicio) + s.corre - 1, 0, Math.max(0, s.dura - 0.1));

// Un solo pedazo, de `desde` a `hasta`: lo demás queda afuera, a mano para volver a ponerlo.
const soloEsto = (desde, hasta) => {
    let T = CO.entero(s.dura);
    if (hasta < s.dura - CO.MINIMO) T = CO.terminarEn(T, hasta);
    return desde > CO.MINIMO ? CO.empezarEn(T, desde) : T;
};
function partePorDefecto() {
    s.tramos = s.dura <= ENTERO_HASTA ? CO.entero(s.dura) : soloEsto(alCuadro(entre(s.inicio + s.corre - 3, 0, s.dura - 1)), alCuadro(entre(s.fin + s.corre + 1, 1, s.dura)));
}
// El comienzo del cuadro que se ve en el segundo t: los cortes van siempre entre dos cuadros.
function alCuadro(t) {
    const L = s.cuadros;
    if (!L?.length) return Math.max(0, Math.round(t / cuadro()) * cuadro());
    let a = 0, b = L.length - 1;
    while (a < b) {
        const m = (a + b + 1) >> 1;
        if (L[m] <= t + 0.002) a = m;
        else b = m - 1;
    }
    return Math.max(0, L[a]);
}
// La onda del sonido de la cámara: el volumen de cada centésima, de 0 a 1.
function ponerOnda(sonido) {
    if (!sonido?.muestras.length) return;
    const n = Math.round(sonido.frecuencia / 100), out = new Float32Array(Math.ceil(sonido.muestras.length / n));
    for (let k = 0; k < out.length; k++) for (let i = k * n; i < Math.min(sonido.muestras.length, (k + 1) * n); i++) out[k] = Math.max(out[k], Math.abs(sonido.muestras[i]));
    const tope = Float32Array.from(out).sort()[Math.floor(out.length * 0.995)] || 1;
    s.onda = out.map((x) => Math.min(1, x / tope));
    dibujarOnda();
}

// ---------- Ubicarla con el sonido ----------
async function ubicar({ parte = false } = {}) {
    const yo = s, archivo = s.archivo;
    if (!s.audio) {
        s.como = 'sin-sonido';
        pintarPanel();
        const sonido = await sonidoParaSincronizar(archivo, s.camara).catch(() => null);
        if (s === yo && s.archivo === archivo) ponerOnda(sonido);
        return;
    }
    s.como = 'buscando';
    pintarPanel();
    let r = null;
    try {
        const camara = await sonidoParaSincronizar(archivo, s.camara);
        if (s !== yo || s.archivo !== archivo) return;
        ponerOnda(camara);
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
    }
    if (parte) partePorDefecto();
    guardarLuego();
    irA(primera());
    pintarPanel();
}

// ---------- La pantalla ----------
function pintar() {
    s.app.innerHTML = `<section class="pagina cam-pagina">
  ${cabeza()}
  <div class="cam-cuerpo">
    <div class="cam-izq">
      <div class="cam-fija"><div class="cam-caja" id="cam-caja"><video id="cam-video" playsinline webkit-playsinline preload="auto"></video><canvas id="cam-grafica" aria-label="La gráfica y la cámara: arrastralas para acomodarlas"></canvas><p class="cam-aviso">Este pedazo no sale</p></div></div>
      <div class="cam-tiempo">
      <div class="cam-linea" id="cam-linea" role="slider" tabindex="0" aria-label="El momento del video" aria-valuemin="0"></div>
      <canvas class="cam-onda" id="cam-onda" aria-label="De cerca: arrastrá para moverte, o arrastrá un corte para correrlo"></canvas>
      <div class="ronda-mandos cam-mandos">
        <span class="ronda-reloj" id="cam-reloj"></span>
        <div class="ronda-play">
          <button class="ronda-redondo" data-cam="primera" title="Ir a la primera respuesta" aria-label="Ir a la primera respuesta">${iconoIr}</button>
          <button class="ronda-redondo" data-cuadro="-1" title="Un cuadro para atrás (←)" aria-label="Un cuadro para atrás">${iconoCuadro(-1)}</button>
          <button class="ronda-redondo grande" data-cam="play" id="cam-play" title="Reproducir o pausar (Espacio)" aria-label="Reproducir">${iconoPlay}</button>
          <button class="ronda-redondo" data-cuadro="1" title="Un cuadro para adelante (→)" aria-label="Un cuadro para adelante">${iconoCuadro(1)}</button>
        </div>
        <div class="cam-lupa"><button class="ronda-chico" data-lupa="2" title="Alejar (−)" aria-label="Alejar">−</button><button class="ronda-chico" data-lupa="0.5" title="Acercar (+)" aria-label="Acercar">+</button></div>
      </div>
      <div class="cam-cortes" id="cam-cortes"></div>
      </div>
    </div>
    <div class="cam-der" id="cam-panel"></div>
  </div>
</section>`;
    const v = (s.video = document.getElementById('cam-video'));
    v.src = s.url;
    v.addEventListener('play', pintarPlay);
    v.addEventListener('playing', sonarEfectos);
    for (const e of ['pause', 'waiting', 'seeking']) v.addEventListener(e, () => {
        if (!s?.pasando) callar(); // al pasar un corte, lo que ya estaba sonando termina
        pintarPlay();
    });
    v.addEventListener('seeked', () => {
        if (!s) return;
        const va = s.pendiente;
        s.pasando = false;
        s.pendiente = null;
        if (va !== null && va !== undefined) saltar(va);
        else if (!v.paused) sonarEfectos();
    });
    // El cuadro que se está viendo, con su segundo exacto; si el navegador no lo dice, el del reloj.
    if (v.requestVideoFrameCallback) {
        const cada = (_, { mediaTime }) => {
            if (!s || s.video !== v) return;
            s.t = mediaTime;
            s.sinDibujar = true;
            v.requestVideoFrameCallback(cada);
        };
        v.requestVideoFrameCallback(cada);
    }
    arrastrarEnElVideo(document.getElementById('cam-grafica'));
    manejarLinea(document.getElementById('cam-linea'));
    manejarOnda(document.getElementById('cam-onda'));
    const panel = document.getElementById('cam-panel');
    panel.addEventListener('input', alCambiar);
    panel.addEventListener('change', (e) => e.target.id === 'cam-archivo' && e.target.files[0] && elegir(e.target.files[0]));
    pintarPanel();
    cancelAnimationFrame(s.vuelta);
    const vuelta = () => {
        if (!s) return;
        s.vuelta = requestAnimationFrame(vuelta);
        const t = v.currentTime;
        if (!v.requestVideoFrameCallback && t !== s.t) {
            s.t = t;
            s.sinDibujar = true;
        }
        if (!v.paused && !v.seeking && s.tramos) pasarCorte(t);
        const donde = `${t} ${s.t}`; // el cuadro que se ve llega un poco después que el reloj
        if (donde !== s.dibujado) {
            s.dibujado = donde;
            pintarReloj();
            dibujarOnda();
            const cual = CO.cualEs(s.tramos ?? [{}], s.t);
            if (cual !== s.cual) {
                s.cual = cual;
                pintarPedazo();
            }
        }
        if (s.sinDibujar && !s.armando) dibujar();
    };
    s.vuelta = requestAnimationFrame(vuelta);
}

const COMO = {
    buscando: () => ['', 'Ubicando la gráfica con el sonido…'],
    solo: () => ['bien', 'Ubicada sola con el sonido.'],
    guardado: () => ['bien', 'Está como la dejaste la última vez.'],
    mano: () => ['', 'Ubicada a mano.'],
    mismo: () => ['', 'No se pudo comparar el sonido. Quedó en el segundo en que marcaste cada respuesta: fijate que coincida.'],
    'sin-sonido': () => ['mal', 'Esta ronda no tiene sonido guardado: hay que ubicarla a mano.'],
    'no-encontrado': () => ['mal', 'No encontré el sonido de la ronda en este video. Fijate que sea el video de esta ronda; si es, ubicala a mano.']
};
const boton = (dato, texto, clase = '') => `<button class="ronda-chico ${clase}" ${dato}>${texto}</button>`;
function barra() {
    const { juego, ronda: r } = s;
    if (juego.encuadre) {
        const { escala, posY } = juego.encuadre;
        return { tam: Math.round((Number(r.escala) || juego.encuadre.normal?.escala || 1) * 100), tamMin: escala.min * 100, tamMax: escala.max * 100, alto: Math.round((Number(r.posY) || 0) / 10), altoMin: posY.min / 10, altoMax: posY.max / 10 };
    }
    return { tam: Math.round(s.lugar.k * 100), tamMin: 40, tamMax: 100, alto: Math.round((0.5 - s.lugar.y) * 384), altoMin: -173, altoMax: 173 };
}
function pintarPanel() {
    const caja = document.getElementById('cam-panel');
    if (!caja || !s) return;
    pintarLinea();
    pintarReloj();
    pintarCortes();
    dibujarOnda();
    if (!s.dura) {
        caja.innerHTML = '<p class="ronda-nota">Abriendo el video…</p>';
        return;
    }
    if (s.armando) {
        caja.innerHTML = `<button class="boton" disabled>ARMANDO…</button>
<div class="ronda-avance"><i id="cam-avance" style="width:${Math.round((s.avance ?? 0) * 100)}%"></i></div>
<p class="ronda-tiempo" id="cam-tiempo">${textoFalta(s)}</p>
<p class="ronda-nota">${matchMedia('(pointer: fine)').matches ? 'Dejá esta pestaña abierta y a la vista hasta que termine.' : 'No bloquees el celular ni salgas de esta pantalla hasta que termine.'}</p>
<button class="ronda-texto" data-cam="cancelar">Cancelar</button>`;
        return;
    }
    if (s.hecho) {
        const a = s.hecho.archivo;
        const bajar = `<button class="limpio-boton" data-cam="bajar">BAJAR EL VIDEO</button>`, enviar = `<button class="limpio-boton" data-cam="enviar">ENVIAR EL VIDEO</button>`;
        caja.innerHTML = `<p class="cam-listo">Listo: ${esc(s.hecho.texto)} · ${pesoDe(a.size)}</p>
<div class="limpio-botones">${soloEnviar(a) ? enviar : bajar + (puedeCompartir(a) ? enviar : '')}</div>
${soloEnviar(a) ? '<p class="ronda-nota">En el menú que se abre, «Guardar video» lo deja en Fotos.</p>' : ''}
${s.hecho.sinEfectos ? '<p class="ronda-nota rojo">Salió sin los efectos: este navegador no puede mezclar el sonido. En el iPhone hace falta el sistema al día.</p>' : ''}
${s.hecho.mudo ? '<p class="ronda-nota rojo">Salió sin sonido: no se pudo leer el de este video.</p>' : ''}
<button class="ronda-texto" data-cam="cambiar">Cambiar algo y armar de nuevo</button>
${s.hecho.forma === 'directo' ? '<p class="ronda-nota">¿Los colores de la cámara no quedaron como en el original? <button class="ronda-texto cam-en-linea" data-cam="otro-camino">Armalo por el otro camino</button> (tarda más).</p>' : ''}`;
        return;
    }
    const [clase, texto] = COMO[s.como]();
    const b = barra(), conLugar = s.como !== 'buscando';
    const cps = Math.round(1 / cuadro());
    const peso = (pesoPorSegundo(s.camara, s.calidad === '4k', 1 / cuadro()) * CO.cuantoDura(loQueVa())) / 8;
    caja.innerHTML = `
<div class="cam-bloque" id="cam-pedazo"></div>
<div class="cam-bloque">
  <p class="cam-estado ${clase}" role="status">${texto}</p>
  ${conLugar ? `<details class="cam-mano"${clase === 'mal' || s.manoAbierta ? ' open' : ''}><summary>Correrla a mano</summary>
    <div class="cam-cuatro">${boton('data-corre="-0.5"', '−0,5 s')}${boton('data-corre="-c"', '−1 cuadro')}${boton('data-corre="c"', '+1 cuadro')}${boton('data-corre="0.5"', '+0,5 s')}</div>
    ${s.ronda.aciertos.length ? boton('data-cam="aca"', 'Acá dice la primera respuesta', 'ancho') : boton('data-cam="aca"', 'La gráfica arranca acá', 'ancho')}
    <p class="ronda-nota">Con − la gráfica aparece antes; con +, después. O poné el video justo cuando dice la primera respuesta y tocá el botón largo.</p>
    ${s.audio && s.como !== 'solo' ? '<button class="ronda-texto" data-cam="ubicar">Ubicarla de nuevo con el sonido</button>' : ''}
  </details>` : ''}
</div>
<div class="cam-bloque">
  <p class="ronda-rotulo">La gráfica</p>
  <label class="cam-barra"><span>Tamaño <b id="cam-tam">${b.tam} %</b></span><input type="range" data-barra="tam" min="${b.tamMin}" max="${b.tamMax}" step="1" value="${b.tam}"></label>
  <label class="cam-barra"><span>Altura</span><input type="range" data-barra="alto" min="${b.altoMin}" max="${b.altoMax}" step="1" value="${b.alto}"></label>
  <p class="ronda-nota">También la podés arrastrar en el video, para arriba o para abajo.</p>
</div>
<div class="cam-bloque">
  <p class="ronda-rotulo">Los efectos de sonido</p>
  <div class="cam-chips" role="radiogroup" aria-label="Los efectos de sonido">${EFECTOS.map(([id, x]) => `<button class="chip${s.efectos === id ? ' activo' : ''}" role="radio" aria-checked="${s.efectos === id}" data-efectos="${id}">${x}</button>`).join('')}</div>
</div>
${grande() ? `<div class="cam-bloque">
  <p class="ronda-rotulo">Calidad</p>
  <div class="cam-chips" role="radiogroup" aria-label="Calidad">${[['4k', '4K, como la cámara'], ['1080', '1080, pesa menos']].map(([id, x]) => `<button class="chip${s.calidad === id ? ' activo' : ''}" role="radio" aria-checked="${s.calidad === id}" data-calidad="${id}">${x}</button>`).join('')}</div>
</div>` : ''}
<div class="cam-armar"><button class="boton" data-cam="armar"${conLugar ? '' : ' disabled'}>ARMAR EL VIDEO</button></div>
<div class="cam-bloque">
  ${s.error ? `<p class="ronda-nota rojo">${esc(s.error)}</p>` : `<p class="ronda-nota">Sale terminado, para subir: ${s.calidad === '4k' ? '4K (2160 × 3840)' : '1080 × 1920'}, a ${cps} cuadros por segundo como la cámara, unos ${pesoDe(peso)}.${s.camara?.video?.hdr ? ' Grabaste en HDR: sale en colores normales, para que se vea igual en todos lados.' : ''}</p>`}
  ${elegidor('Elegir otro video', 'ronda-texto cam-otro')}
</div>`;
    pintarPedazo();
}

// Los botones de cortar, abajo de la línea de tiempo.
function pintarCortes() {
    const caja = document.getElementById('cam-cortes');
    if (!caja || !s.tramos) return;
    const i = CO.cualEs(s.tramos, s.t), fuera = s.tramos[i].fuera, sale = CO.loQueSale(s.tramos), dura = CO.cuantoDura(loQueVa());
    const b = (dato, icono, texto, tecla, si, titulo) => `<button class="cam-herramienta" data-cam="${dato}" title="${titulo}"${si ? '' : ' disabled'}>${icono}<span>${texto}${tecla ? ` <kbd>${tecla}</kbd>` : ''}</span></button>`;
    // Los atajos son los de CapCut (PF, 23/12/2026): ⌘B, Q y W.
    caja.innerHTML = `<div class="cam-herramientas">${b('dividir', iconoTijera, 'Dividir', '⌘B', true, 'Corta donde está el cursor')}${b('izquierda', iconoLado(false), 'Borrar izq.', 'Q', !fuera, 'Borra a la izquierda: del pedazo donde está el cursor, lo de antes')}${b('derecha', iconoLado(true), 'Borrar der.', 'W', !fuera, 'Borra a la derecha: del pedazo donde está el cursor, lo que sigue')}${fuera ? b('poner', iconoPoner, 'Poner', '⌫', true, 'Este pedazo vuelve a salir') : b('sacar', iconoSacar, 'Sacar', '⌫', CO.cuantosSalen(s.tramos) > 1, 'El pedazo donde está el cursor no sale')}${b('juntar', iconoJuntar, 'Juntar', '', s.tramos.length > 1, 'Saca la división más cercana al cursor')}${b('deshacer', iconoDeshacer, 'Deshacer', '⌘Z', s.pasos.length > 0, 'Deshacer')}</div>
<div class="cam-tres">${boton('data-cam="empieza"', 'Empieza acá')}${boton('data-cam="termina"', 'Termina acá')}${boton('data-cam="entero"', 'Todo')}</div>
<p class="cam-parte">Sale de <b>${minutos(dura)}</b>${sale.length > 1 ? `, en ${sale.length} partes seguidas` : ''} · la cámara dura ${minutos(s.dura)}</p>
${s.gancho ? `<p class="cam-parte cam-gancho"><i></i>Arranca con el gancho: ${minutos(s.gancho.hasta - s.gancho.desde)} <button class="ronda-texto" data-cam="sin-gancho">Sacarlo</button></p>` : ''}`;
}
// El pedazo donde está el cursor: cómo se ve la cámara ahí.
function pintarPedazo() {
    const caja = document.getElementById('cam-pedazo');
    pintarCortes();
    if (!caja || !s?.tramos) return;
    const i = (s.cual = CO.cualEs(s.tramos, s.t)), p = s.tramos[i], n = s.tramos.length;
    const cual = n > 1 ? `Pedazo ${i + 1} de ${n} · ${minutos(p.hasta - p.desde)}` : 'Todo el video';
    if (p.fuera) {
        caja.innerHTML = `<p class="ronda-rotulo">La cámara</p><p class="ronda-nota">${cual}: no sale. Con «Poner» vuelve.</p>`;
        return;
    }
    const z = p.z ?? 1, hayAntes = s.tramos.slice(0, i).some((x) => !x.fuera);
    caja.innerHTML = `<p class="ronda-rotulo">La cámara</p>
  <p class="cam-parte">${cual}</p>
  <div class="cam-chips" role="radiogroup" aria-label="Encuadre">${Object.keys(CO.ENCUADRES).map((id, k) => `<button class="chip${p.enc === id ? ' activo' : ''}" role="radio" aria-checked="${p.enc === id}" data-encuadre="${id}" title="Tecla ${k + 1}">${NOMBRES[id]}</button>`).join('')}</div>
  <label class="cam-barra"><span>Escala <b id="cam-z">${Math.round(z * 100)} %</b></span><input type="range" data-barra="z" min="100" max="${CO.ESCALA.max * 100}" step="1" value="${Math.round(z * 100)}"></label>
  ${hayAntes ? `<div class="cam-chips" role="radiogroup" aria-label="Cómo llega a esa escala">${[['', 'De golpe'], ['1', 'De a poco']].map(([v, x]) => `<button class="chip${Boolean(p.suave) === Boolean(v) ? ' activo' : ''}" role="radio" aria-checked="${Boolean(p.suave) === Boolean(v)}" data-suave="${v}">${x}</button>`).join('')}</div>` : ''}
  ${n > 1 || z !== 1 || p.x || p.y ? `<div class="cam-tres dos">${n > 1 ? boton('data-cam="escala-todos"', 'Igual en todos') : ''}${boton('data-cam="escala-cero"', 'Volver a 100 %', z !== 1 || p.x || p.y ? '' : 'apagado')}</div>` : ''}
  <p class="ronda-nota" id="cam-nitidez">${textoEscala(z)}</p>
  ${n > 1 ? `<div class="cam-tres dos">${boton('data-cam="turnar"', 'Turnar abierto y cerca')}${boton('data-cam="gancho"', 'Usar de gancho')}</div><p class="ronda-nota">El gancho es el pedazo con el que arranca el video: sale al principio y también en su lugar.</p>` : ''}`;
}
// Cuántos puntos de la cámara hay por cada punto del video que sale: con menos de 0,6 se nota.
function textoEscala(z) {
    const v = s.video, [w, h] = s.calidad === '4k' ? [2160, 3840] : [1080, 1920];
    const nitidez = 1 / (Math.max(w / v.videoWidth, h / v.videoHeight) * z);
    if (nitidez < 0.6 && z > 1) return `Con esta escala empieza a perder nitidez, porque la cámara grabó en ${Math.min(v.videoWidth, v.videoHeight) >= 2000 ? '4K' : '1080'}.${grande() ? ' En 1080 se ve más nítida.' : ''}`;
    if (z > 1) return 'Arrastrá la cámara en el video para elegir qué se ve. La gráfica no cambia de tamaño.';
    if (s.sobra.x > 1.02) return 'La cámara grabó acostada: arrastrala en el video para elegir qué parte se ve.';
    return s.tramos.length > 1 ? 'La escala es de este pedazo. La gráfica no cambia de tamaño.' : 'Para acercarla solo en una parte, primero dividí el video.';
}

// ---------- Dibujar ----------
// La gráfica en el segundo t de la cámara, en un lienzo de ancho × alto. La dibuja el motor en una hoja aparte (borra lo
// que hay abajo) y se pega encima.
function graficaEn(hojas) {
    const hoja = (w, h) => {
        if (!hojas.c || hojas.c.width !== w || hojas.c.height !== h) {
            hojas.c = Object.assign(document.createElement('canvas'), { width: w, height: h });
            hojas.x = hojas.c.getContext('2d');
            hojas.vista = null;
        }
        const x = hojas.x;
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.globalAlpha = 1;
        x.globalCompositeOperation = 'source-over';
        x.clearRect(0, 0, w, h);
        return x;
    };
    const { ronda: r, juego, inicio, fin } = s;
    return (c, t, ancho, alto) => {
        const enRonda = t - s.corre;
        if (enRonda < inicio - 1e-4 || enRonda > fin) return;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.imageSmoothingQuality = 'high';
        if (juego.encuadre) {
            juego.dibujar(hoja(ancho, alto), enRonda, r, r.aciertos, { fondo: false });
            c.drawImage(hojas.c, 0, 0);
            return;
        }
        const w = Math.round(s.lugar.k * ancho), k = w / juego.ancho, h = Math.round(juego.alto * k), x = hoja(w, h);
        hojas.vista ??= escalado(x, k, juego.ancho, juego.alto);
        x.setTransform(k, 0, 0, k, 0, 0);
        juego.dibujar(hojas.vista, enRonda, r, r.aciertos);
        c.drawImage(hojas.c, Math.round((ancho - w) / 2), Math.round(entre(s.lugar.y * alto - h / 2, 0, alto - h)));
    };
}
function dibujar() {
    const lienzo = document.getElementById('cam-grafica');
    if (!lienzo || !s?.preparada || !s.dura) return;
    s.sinDibujar = false;
    const w = entre(Math.round(lienzo.clientWidth * (window.devicePixelRatio || 1)), 360, 1080), h = Math.round((w * 16) / 9);
    if (lienzo.width !== w) Object.assign(lienzo, { width: w, height: h });
    const c = lienzo.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, w, h);
    s.vista ??= graficaEn({});
    s.vista(c, s.t, w, h);
    // La cámara, con la escala de este momento.
    const { z, x, y } = s.enGancho && s.gancho ? CO.encajar(s.gancho, s.sobra) : CO.escalaEn(s.tramos, s.t, s.sobra), caja = document.getElementById('cam-caja');
    Object.assign(s.video.style, { width: `${s.sobra.x * 100}%`, height: `${s.sobra.y * 100}%`, transform: `translate(-50%, -50%) translate(${x * caja.clientWidth}px, ${y * caja.clientHeight}px) scale(${z})` });
    caja.classList.toggle('fuera', !s.enGancho && Boolean(s.tramos[CO.cualEs(s.tramos, s.t)].fuera));
}
function alCambiarTamano() {
    if (!s) return;
    s.sinDibujar = true;
    dibujarOnda();
}
// La línea de cerca: el sonido de la cámara alrededor del cursor, que queda en el medio, con los cortes y las respuestas.
function dibujarOnda() {
    const c = document.getElementById('cam-onda');
    if (!c || !s?.tramos || !c.clientWidth) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) Object.assign(c, { width: Math.round(w * dpr), height: Math.round(h * dpr) });
    const x = c.getContext('2d'), medio = s.centro ?? s.t, T = s.ventana, enX = (t) => w / 2 + ((t - medio) / T) * w;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.clearRect(0, 0, w, h);
    const alto = h - 22, cy = 16 + (alto - 8) / 2;
    s.tramos.forEach((p, i) => {
        const a = Math.max(0, enX(p.desde)), b = Math.min(w, enX(p.hasta));
        if (b <= a) return;
        x.fillStyle = p.fuera ? '#0c110e' : i === s.cual && s.tramos.length > 1 ? '#22352a' : '#16211a';
        x.fillRect(a, 14, b - a, h - 14);
        x.fillStyle = p.fuera ? '#33423a' : '#6fa583';
        if (s.onda) for (let q = Math.floor(a); q < b; q++) {
            const k0 = Math.floor((medio + ((q - w / 2) / w) * T) * 100), k1 = Math.max(k0 + 1, Math.floor((medio + ((q + 1 - w / 2) / w) * T) * 100));
            let v = 0;
            for (let k = Math.max(0, k0); k < Math.min(s.onda.length, k1); k++) v = Math.max(v, s.onda[k]);
            const e = Math.max(0.6, (v * (alto - 10)) / 2);
            x.fillRect(q, cy - e, 1, e * 2);
        }
    });
    // Dónde está la gráfica (verde, abajo) y cada respuesta.
    const ga = Math.max(0, enX(s.inicio + s.corre)), gb = Math.min(w, enX(s.fin + s.corre));
    x.fillStyle = '#1a8a48';
    if (gb > ga) x.fillRect(ga, h - 5, gb - ga, 5);
    x.font = "700 10px 'Plus Jakarta Sans', system-ui, sans-serif";
    x.textBaseline = 'middle';
    let libre = -Infinity;
    for (const a of s.ronda.aciertos) {
        const q = enX(a.momento + s.corre);
        if (q < -120 || q > w + 4) continue;
        x.fillStyle = 'rgba(255,255,255,.75)';
        x.fillRect(q - 0.5, 14, 1, h - 14);
        const texto = String(s.juego.etiqueta(s.ronda, a)?.corto ?? '');
        if (q < libre || !texto) continue;
        x.fillText(texto, q + 3, 7);
        libre = q + x.measureText(texto).width + 10;
    }
    // Los cortes, con su manija para correrlos.
    for (const p of s.tramos.slice(1)) {
        const q = enX(p.desde);
        if (q < -8 || q > w + 8) continue;
        x.fillStyle = '#FFFFFF';
        x.fillRect(q - 1, 14, 2, h - 14);
        x.beginPath();
        x.roundRect(q - 5, cy - 11, 10, 22, 4);
        x.fill();
        x.fillStyle = '#16211a';
        x.fillRect(q - 1.5, cy - 5, 1, 10);
        x.fillRect(q + 0.5, cy - 5, 1, 10);
    }
    x.fillStyle = '#ffd34d';
    const cur = enX(s.t);
    x.fillRect(cur - 1, 0, 2, h);
    x.beginPath();
    x.moveTo(cur - 6, 0);
    x.lineTo(cur + 6, 0);
    x.lineTo(cur, 8);
    x.fill();
}

function pintarReloj() {
    const r = document.getElementById('cam-reloj'), a = document.getElementById('cam-aguja');
    if (!r || !s?.dura) return;
    const t = s.video.currentTime;
    r.innerHTML = `<b>${minutos(t)}</b><small> / ${minutos(s.dura)}</small>`;
    if (a) a.style.left = `${(100 * t) / s.dura}%`;
    const l = document.getElementById('cam-linea');
    l.setAttribute('aria-valuemax', s.dura.toFixed(1));
    l.setAttribute('aria-valuenow', t.toFixed(1));
    l.setAttribute('aria-valuetext', minutos(t));
}
function pintarPlay() {
    const b = document.getElementById('cam-play');
    if (!b || !s) return;
    const anda = !s.video.paused;
    b.innerHTML = anda ? iconoPausa : iconoPlay;
    b.setAttribute('aria-label', anda ? 'Pausa' : 'Reproducir');
}
// La línea: lo que sale (lo demás, apagado), los cortes, dónde está la gráfica (verde) y cada respuesta.
function pintarLinea() {
    const l = document.getElementById('cam-linea');
    if (!l || !s.dura || !s.tramos) return;
    const en = (t) => `${((100 * entre(t, 0, s.dura)) / s.dura).toFixed(3)}%`;
    const a = s.inicio + s.corre, b = s.fin + s.corre;
    l.innerHTML = `${s.tramos.filter((x) => !x.fuera).map((x) => `<i class="cam-sale" style="left:${en(x.desde)};right:calc(100% - ${en(x.hasta)})"></i>`).join('')}<i class="cam-verde" style="left:${en(a)};right:calc(100% - ${en(b)})"></i>${s.ronda.aciertos.map((x) => x.momento + s.corre).filter((t) => t >= 0 && t <= s.dura).map((t) => `<i class="cam-marca" style="left:${en(t)}"></i>`).join('')}${s.tramos.slice(1).map((x) => `<i class="cam-corte" style="left:${en(x.desde)}"></i>`).join('')}${s.gancho ? `<i class="cam-es-gancho" style="left:${en(s.gancho.desde)};right:calc(100% - ${en(s.gancho.hasta)})"></i>` : ''}<i class="cam-aguja" id="cam-aguja"></i>`;
}

// ---------- Moverse ----------
function saltar(t) {
    const v = s.video;
    if (v.seeking) return void (s.pendiente = t); // de a un salto: el último gana
    v.currentTime = t;
    s.t = t;
    s.sinDibujar = true;
}
function irA(t) {
    if (!s?.dura) return;
    s.enGancho = false;
    saltar(entre(t, 0, Math.max(0, s.dura - 0.02)));
}
// Mirando: lo que se sacó, se saltea; al terminar lo último que sale, se para. En la vista el salto puede tardar un
// instante (el navegador busca el cuadro); en el video armado, no.
function pasarCorte(t) {
    if (s.enGancho && s.gancho) {
        if (t < s.gancho.hasta - 0.012 && t >= s.gancho.desde - 0.1) return;
        s.enGancho = false;
        s.pasando = true;
        return saltar(s.tramos.find((x) => !x.fuera).desde + 0.001);
    }
    const T = s.tramos, i = CO.cualEs(T, t + 0.012), sigue = T.slice(i).find((x) => !x.fuera);
    if (T[i].fuera && sigue) {
        s.pasando = true;
        return saltar(sigue.desde + 0.001);
    }
    if (!sigue) s.video.pause();
}
function reproducir() {
    const v = s.video;
    if (!v.paused) return v.pause();
    contexto();
    const T = s.tramos, sale = T.filter((x) => !x.fuera);
    if (v.currentTime >= sale.at(-1).hasta - 0.05) irA(sale[0].desde + 0.001);
    // Desde el principio, primero el gancho.
    if (s.gancho && Math.abs((s.pendiente ?? v.currentTime) - sale[0].desde) < 0.06) {
        saltar(s.gancho.desde + 0.001);
        s.enGancho = true;
    }
    v.play().catch(() => {});
}
function deslizar(el, usar, alSoltar) {
    let abajo = false;
    el.addEventListener('pointerdown', (e) => {
        if (s.armando) return;
        abajo = true;
        el.setPointerCapture?.(e.pointerId);
        usar(e, true);
    });
    el.addEventListener('pointermove', (e) => abajo && usar(e, false));
    for (const x of ['pointerup', 'pointercancel']) el.addEventListener(x, () => {
        if (abajo) alSoltar?.();
        abajo = false;
    });
}
// offsetX y offsetY son del elemento: andan igual con el contenido girado (el celular acostado, js/pantalla.js).
function manejarLinea(l) {
    deslizar(l, (e) => s.dura && irA(((entre(e.offsetX, 0, l.clientWidth)) / l.clientWidth) * s.dura));
}
// De cerca: se arrastra la línea para moverse; si se agarra un corte, se corre el corte (y se ve el cuadro donde queda).
function manejarOnda(c) {
    let x0 = 0, t0 = 0, corte = 0, movio = false;
    const en = (x) => (s.centro ?? s.t) + ((x - c.clientWidth / 2) / c.clientWidth) * s.ventana;
    deslizar(c, (e, primero) => {
        if (!s.tramos || s.hecho) return;
        const x = e.offsetX;
        if (primero) {
            x0 = x;
            t0 = s.t;
            movio = false;
            const cerca = s.tramos.slice(1).map((p, k) => ({ i: k + 1, d: Math.abs(((p.desde - s.t) / s.ventana) * c.clientWidth + c.clientWidth / 2 - x) })).sort((a, b) => a.d - b.d)[0];
            corte = cerca && cerca.d < 16 ? cerca.i : 0;
            if (corte) {
                s.video.pause();
                s.centro = s.t;
                anotar('corte');
            }
            return;
        }
        if (Math.abs(x - x0) > 3) movio = true;
        if (!movio) return;
        if (!corte) return irA(t0 - ((x - x0) / c.clientWidth) * s.ventana);
        s.tramos = CO.moverCorte(s.tramos, corte, alCuadro(entre(en(x), 0, s.dura)));
        irA(s.tramos[corte].desde + 0.001);
        pintarLinea();
        dibujarOnda();
    }, (e) => {
        if (!s.tramos || s.hecho) return;
        const estaba = corte;
        corte = 0;
        if (!movio) irA(estaba ? s.tramos[estaba].desde + 0.001 : en(e.offsetX));
        s.centro = null;
        if (estaba && movio) cambio();
        dibujarOnda();
    });
}
// En el video se arrastra la gráfica (para arriba o para abajo) o la cámara (para donde sea, si tiene lugar): lo que haya
// abajo del dedo. Con dos dedos, o pellizcando en el trackpad, la escala de la cámara.
function arrastrarEnElVideo(c) {
    const dedos = new Map();
    let que = '', x0 = 0, y0 = 0, antes = null, pellizco = 0;
    const lejos = () => {
        const [a, b] = [...dedos.values()];
        return Math.hypot(a.x - b.x, a.y - b.y);
    };
    const enLaGrafica = (e) => {
        const k = c.width / c.clientWidth, r = Math.round(14 * k);
        const d = c.getContext('2d').getImageData(Math.round(e.offsetX * k) - r, Math.round(e.offsetY * k) - r, 2 * r, 2 * r).data;
        for (let i = 3; i < d.length; i += 4) if (d[i] > 40) return true;
        return false;
    };
    const p = () => s.tramos[CO.cualEs(s.tramos, s.t)];
    const poner = (cambios) => {
        const e = CO.encajar({ ...p(), ...cambios }, s.sobra);
        s.tramos = CO.cambiar(s.tramos, CO.cualEs(s.tramos, s.t), e);
        recordarEncuadreDe(e);
        s.sinDibujar = true;
    };
    c.addEventListener('pointerdown', (e) => {
        if (!s.tramos || s.armando || s.hecho || dedos.size > 1) return;
        c.setPointerCapture?.(e.pointerId);
        dedos.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
        const fuera = p().fuera;
        if (dedos.size === 2) {
            pellizco = fuera ? 0 : lejos();
            que = 'pellizco';
            antes = { ...CO.encajar(p(), s.sobra) };
            if (pellizco) anotar('z');
            return;
        }
        x0 = e.offsetX;
        y0 = e.offsetY;
        const aire = !fuera && (s.sobra.x * (p().z ?? 1) > 1.005 || s.sobra.y * (p().z ?? 1) > 1.005);
        que = aire && !enLaGrafica(e) ? 'camara' : 'grafica';
        antes = que === 'camara' ? CO.encajar(p(), s.sobra) : { alto: s.juego.encuadre ? Number(s.ronda.posY) || 0 : s.lugar.y };
    });
    c.addEventListener('pointermove', (e) => {
        if (!dedos.has(e.pointerId)) return;
        dedos.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
        const dx = (e.offsetX - x0) / c.clientWidth, dy = (e.offsetY - y0) / c.clientHeight;
        if (que === 'pellizco') {
            if (dedos.size === 2 && pellizco) {
                const z = entre((antes.z * lejos()) / pellizco, CO.ESCALA.min, CO.ESCALA.max);
                poner({ z, x: (antes.x * z) / antes.z, y: (antes.y * z) / antes.z });
            }
            return;
        }
        if (Math.hypot(e.offsetX - x0, e.offsetY - y0) < 3) return;
        anotar(que);
        if (que === 'camara') poner({ x: antes.x + dx, y: antes.y + dy });
        else ponerAltura(s.juego.encuadre ? antes.alto - dy * 3840 : antes.alto + dy);
    });
    for (const q of ['pointerup', 'pointercancel']) c.addEventListener(q, (e) => {
        if (!dedos.delete(e.pointerId)) return;
        if (que === 'pellizco' && dedos.size) return; // que el dedo que queda no la mueva
        if (!dedos.size) {
            que = '';
            guardarLuego();
            pintarPanel();
        }
    });
    c.addEventListener('wheel', (e) => {
        if (!e.ctrlKey || !s.tramos || s.armando || s.hecho || p().fuera) return;
        e.preventDefault();
        anotar('z');
        const a = CO.encajar(p(), s.sobra), z = entre(a.z * Math.exp(-e.deltaY / 100), CO.ESCALA.min, CO.ESCALA.max);
        poner({ z, x: (a.x * z) / a.z, y: (a.y * z) / a.z });
        guardarLuego();
        pintarPedazo();
    }, { passive: false });
}

// Lo que se acomoda en un pedazo «Cerca» (o «Abierto») es con lo que arranca el próximo: la persona se va moviendo.
function recordarEncuadreDe({ z, x, y }) {
    const { enc } = s.tramos[CO.cualEs(s.tramos, s.t)];
    if (enc) s.encuadres = { ...s.encuadres, [enc]: { z, x, y } };
}
function encuadrar(enc) {
    const i = CO.cualEs(s.tramos, s.t);
    if (s.tramos[i].fuera) return;
    anotar(`${enc}${performance.now()}`);
    s.tramos = CO.cambiar(s.tramos, i, { ...CO.encajar(s.encuadres[enc], s.sobra), enc });
    cambio();
}
// Lo que sale, en orden: el gancho, si hay, y después lo demás.
const loQueVa = () => [...(s.gancho ? [{ desde: s.gancho.desde, hasta: s.gancho.hasta }] : []), ...CO.loQueSale(s.tramos)];

// ---------- Deshacer ----------
const foto = () => JSON.stringify({ tramos: s.tramos, gancho: s.gancho, corre: s.corre, como: s.como, escala: s.ronda.escala, posY: s.ronda.posY, lugar: s.lugar });
// Antes de cada cambio. Lo mismo seguido (una barra que se arrastra) cuenta como un solo cambio.
function anotar(que) {
    const ahora = performance.now();
    if (s.ultimo?.que === que && ahora - s.ultimo.cuando < 900 && que !== 'corte') return void (s.ultimo.cuando = ahora);
    s.ultimo = { que, cuando: ahora };
    const f = foto();
    if (s.pasos.at(-1) !== f) s.pasos.push(f);
    if (s.pasos.length > 80) s.pasos.shift();
}
function deshacer() {
    let f = s.pasos.pop();
    if (f === foto()) f = s.pasos.pop(); // se había agarrado algo sin moverlo
    s.ultimo = null;
    if (!f) return pintarCortes();
    const { tramos, gancho, corre, como, escala, posY, lugar } = JSON.parse(f);
    Object.assign(s, { tramos, gancho, corre, como, lugar });
    Object.assign(s.ronda, { escala, posY });
    cambio();
}
// Cambió algo de lo que se ve: se guarda y se dibuja.
function cambio() {
    s.sinDibujar = true;
    callar();
    if (!s.video.paused) sonarEfectos();
    guardarLuego();
    pintarPanel();
}

// ---------- Cambiar ----------
// En los formatos con encuadre, el tamaño y la altura son los de la ronda (los mismos de Ajustes y del video sin fondo).
function ponerAltura(x) {
    if (s.juego.encuadre) s.ronda.posY = Math.round(entre(x, s.juego.encuadre.posY.min, s.juego.encuadre.posY.max));
    else s.lugar.y = entre(x, 0.05, 0.95);
    s.sinDibujar = true;
    guardarLuego();
}
function alCambiar(e) {
    const que = e.target.dataset?.barra, n = Number(e.target.value);
    if (!que) return;
    anotar(que);
    if (que === 'z') {
        const i = CO.cualEs(s.tramos, s.t), a = CO.encajar(s.tramos[i], s.sobra), z = n / 100;
        const e = CO.encajar({ z, x: (a.x * z) / a.z, y: (a.y * z) / a.z }, s.sobra);
        s.tramos = CO.cambiar(s.tramos, i, e);
        recordarEncuadreDe(e);
        document.getElementById('cam-z').textContent = `${Math.round(n)} %`;
        document.getElementById('cam-nitidez').textContent = textoEscala(z);
        s.sinDibujar = true;
        return guardarLuego();
    }
    if (que === 'alto') return ponerAltura(s.juego.encuadre ? n * 10 : 0.5 - n / 384);
    if (s.juego.encuadre) s.ronda.escala = entre(n / 100, s.juego.encuadre.escala.min, s.juego.encuadre.escala.max);
    else s.lugar.k = n / 100;
    document.getElementById('cam-tam').textContent = `${Math.round(n)} %`;
    s.sinDibujar = true;
    guardarLuego();
}
function guardarLuego() {
    clearTimeout(s.guardarLuego);
    s.guardarLuego = setTimeout(guardar, 400);
}
function guardar() {
    s.guardarLuego = null;
    if (!s.archivo || !s.tramos) return;
    const { ronda: r, juego, archivo, corre, tramos, gancho, encuadres, efectos, lugar } = s, sale = CO.loQueSale(tramos);
    r.camara = { archivo: archivo.name, peso: archivo.size, corre, desde: sale[0].desde, hasta: sale.at(-1).hasta, tramos, gancho, encuadres, efectos, ...(lugar ?? {}) };
    cambiarRonda(s.id, { camara: r.camara, ...(juego.encuadre ? { escala: r.escala, posY: r.posY } : {}) }).catch(() => {});
    if (juego.encuadre) return recordarEncuadre(r);
    try {
        const todos = JSON.parse(localStorage.getItem(CLAVE_TABLERO) ?? '{}');
        localStorage.setItem(CLAVE_TABLERO, JSON.stringify({ ...todos, [juego.ancho > juego.alto ? 'ancho' : 'cuadrado']: lugar }));
    } catch {
        /* queda en la ronda */
    }
}
function correr(cuanto) {
    anotar('corre');
    s.corre += cuanto;
    s.como = 'mano';
    s.manoAbierta = true;
    cambio();
}
function cortar(que) {
    const t = alCuadro(s.t), T = s.tramos, i = CO.cualEs(T, t);
    // La división más cercana al cursor.
    const cerca = T.slice(1).reduce((m, p, k) => (Math.abs(p.desde - t) < Math.abs((T[m]?.desde ?? Infinity) - t) ? k + 1 : m), 0);
    const nueva = { dividir: () => CO.dividir(T, t), izquierda: () => CO.borrarLado(T, t, false), derecha: () => CO.borrarLado(T, t, true), sacar: () => CO.sacar(T, i), poner: () => CO.volverAPoner(T, i), juntar: () => CO.juntar(T, cerca), empieza: () => CO.empezarEn(T, t), termina: () => CO.terminarEn(T, alCuadro(s.t + cuadro() * 1.01)), entero: () => T.map((x) => ({ ...x, fuera: undefined })) }[que]();
    if (nueva === T) return;
    anotar(`${que}${performance.now()}`);
    s.tramos = CO.enRegla(nueva, s.dura);
    // Después de sacar un pedazo, el cursor sigue en el que viene (o en el anterior, si era el último).
    if (que === 'sacar') irA((T.slice(i + 1).find((x) => !x.fuera) ?? T.slice(0, i).reverse().find((x) => !x.fuera)).desde + 0.001);
    // Con lo de la derecha borrado, sigue en el próximo que sale (o en el último cuadro de este).
    if (que === 'derecha') irA(s.tramos.find((x) => !x.fuera && x.desde > t - 1e-4)?.desde + 0.001 || t - cuadro() + 0.001);
    cambio();
}

function tocar(e) {
    if (e.target.closest('[data-marcas]')) return void seguirMarcando(dondeSeMarco(s.id));
    const b = e.target.closest('[data-cam], [data-corre], [data-cuadro], [data-efectos], [data-calidad], [data-lupa], [data-suave], [data-encuadre]');
    if (!b || !s?.dura) return;
    const d = b.dataset;
    if (d.cuadro) {
        s.video.pause();
        return irA(s.t + Number(d.cuadro) * cuadro() + 0.001);
    }
    if (d.corre) return correr(d.corre === 'c' ? cuadro() : d.corre === '-c' ? -cuadro() : Number(d.corre));
    if (d.lupa) {
        s.ventana = entre(s.ventana * Number(d.lupa), 1, 64);
        return dibujarOnda();
    }
    if (d.encuadre) return encuadrar(d.encuadre);
    if (d.suave !== undefined) {
        anotar(`suave${performance.now()}`);
        s.tramos = CO.cambiar(s.tramos, CO.cualEs(s.tramos, s.t), { suave: Boolean(d.suave) || undefined });
        return cambio();
    }
    if (d.efectos) {
        s.efectos = d.efectos;
        callar();
        if (!s.video.paused) sonarEfectos();
        guardarLuego();
        return pintarPanel();
    }
    if (d.calidad) {
        s.calidad = d.calidad;
        return pintarPanel();
    }
    if (d.cam === 'play') return reproducir();
    if (d.cam === 'primera') return irA(primera());
    if (d.cam === 'aca') return correr(s.t - (s.ronda.aciertos[0]?.momento ?? s.inicio) - s.corre);
    if (d.cam === 'ubicar') return void ubicar();
    if (['dividir', 'izquierda', 'derecha', 'sacar', 'poner', 'juntar', 'empieza', 'termina', 'entero'].includes(d.cam)) return s.hecho || s.armando ? undefined : cortar(d.cam);
    if (d.cam === 'deshacer') return deshacer();
    if (d.cam === 'escala-todos' || d.cam === 'escala-cero') {
        const i = CO.cualEs(s.tramos, s.t), { z, x, y, enc } = s.tramos[i], nada = { z: undefined, x: undefined, y: undefined, enc: undefined };
        anotar(`${d.cam}${performance.now()}`);
        s.tramos = d.cam === 'escala-cero' ? CO.cambiar(s.tramos, i, nada) : s.tramos.map((p) => ({ ...p, z, x, y, enc }));
        return cambio();
    }
    if (d.cam === 'turnar') {
        anotar(`turnar${performance.now()}`);
        s.tramos = CO.turnar(s.tramos, Object.fromEntries(Object.entries(s.encuadres).map(([id, e]) => [id, CO.encajar(e, s.sobra)])));
        return cambio();
    }
    if (d.cam === 'gancho' || d.cam === 'sin-gancho') {
        anotar(`${d.cam}${performance.now()}`);
        const p = s.tramos[CO.cualEs(s.tramos, s.t)];
        s.gancho = d.cam === 'gancho' ? { desde: p.desde, hasta: p.hasta, ...CO.encajar(p, s.sobra) } : null;
        return cambio();
    }
    if (d.cam === 'armar') return void armar();
    if (d.cam === 'otro-camino') return void armar({ otroCamino: true });
    if (d.cam === 'cancelar') return void (s.cancelar = true);
    if (d.cam === 'cambiar') return volverAAjustar();
    if (d.cam === 'bajar') return bajarArchivo(s.hecho.archivo);
    if (d.cam === 'enviar') return compartirArchivo(s.hecho.archivo);
}
function teclas(e) {
    if (!s?.dura || s.armando || s.hecho || e.target.matches?.('input[type="text"], textarea')) return;
    const con = e.metaKey || e.ctrlKey, tecla = e.key.toLowerCase(), masOMenos = ['+', '=', '-', '_'].includes(e.key);
    if (con && tecla === 'z') deshacer();
    else if (con && tecla === 'b') cortar('dividir'); // con Mayús, lo mismo: acá se corta todo junto
    else if (e.altKey || (con && !masOMenos)) return;
    else if (tecla === 'q' || tecla === 'w') cortar(tecla === 'q' ? 'izquierda' : 'derecha');
    else if (e.code === 'Space') reproducir();
    else if (tecla === 's') cortar('dividir');
    else if (e.key === '1' || e.key === '2') encuadrar(e.key === '1' ? 'abierto' : 'cerca');
    else if (e.key === 'Backspace' || e.key === 'Delete') cortar(s.tramos[CO.cualEs(s.tramos, s.t)].fuera ? 'poner' : 'sacar');
    else if (masOMenos) {
        s.ventana = entre(s.ventana * (e.key === '-' || e.key === '_' ? 2 : 0.5), 1, 64);
        dibujarOnda();
    } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.target.type !== 'range') {
        s.video.pause();
        irA(s.t + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 10 : 1) * cuadro() + 0.001);
    } else return;
    e.preventDefault();
}

// ---------- El sonido, al mirar ----------
function contexto() {
    if (!s.ac) {
        modoParaSonar();
        const AC = window.AudioContext || window.webkitAudioContext;
        s.ac = AC ? new AC() : null;
    }
    s.ac?.resume?.().catch(() => {});
}
function sonarEfectos() {
    if (!s) return;
    if (!s.pasando) callar();
    const vol = EFECTOS.find(([id]) => id === s?.efectos)?.[2];
    if (!s?.ac || s.video.paused || !vol) return;
    // Hasta donde termina lo que se está viendo de corrido: lo que sigue a un corte suena al pasarlo.
    const ahora = s.video.currentTime, t0 = s.ac.currentTime, hasta = s.enGancho && s.gancho ? s.gancho.hasta : CO.loQueSale(s.tramos).find((x) => ahora < x.hasta)?.hasta ?? 0;
    for (const e of eventosDelVideo(s.ronda)) {
        const cuando = e.t + s.corre - ahora, x = s.sonidos[e.tipo];
        if (e.t < s.inicio || cuando < -0.02 || e.t + s.corre >= hasta || !x) continue;
        const b = s.ac.createBuffer(1, x.muestras.length, x.frecuencia), f = s.ac.createBufferSource(), g = s.ac.createGain();
        b.copyToChannel(x.muestras, 0);
        f.buffer = b;
        g.gain.value = vol * (e.vol ?? 1);
        f.connect(g).connect(s.ac.destination);
        f.start(t0 + Math.max(0, cuando));
        s.sonando.push(f);
    }
}
function callar() {
    for (const f of s?.sonando ?? []) {
        try {
            f.stop();
        } catch {
            /* ya había terminado */
        }
    }
    if (s) s.sonando = [];
}

// ---------- Armar ----------
async function armar({ otroCamino = false } = {}) {
    if (s.armando) return;
    const yo = s, { ronda: r, juego } = s;
    if (s.hecho) volverAAjustar();
    s.video.pause();
    Object.assign(s, { armando: true, cancelar: false, avance: 0, falta: null, empezo: performance.now(), error: '' });
    document.getElementById('cam-caja').classList.add('armando');
    pintarPanel();
    try {
        await juego.preparar(r);
        const [ancho, alto] = s.calidad === '4k' ? [2160, 3840] : [1080, 1920];
        const vol = EFECTOS.find(([id]) => id === s.efectos)[2];
        // Cada efecto, en su segundo del terminado; el de un pedazo que no sale, no va.
        const partes = loQueVa(), dura = CO.cuantoDura(partes), { tramos, sobra, gancho } = s;
        const eventos = eventosDelVideo(r).filter((e) => e.t >= s.inicio).flatMap((e) => CO.enElTerminado(partes, e.t + s.corre).map((t) => ({ ...e, t, vol: (e.vol ?? 1) * vol }))).sort((a, b) => a.t - b.t);
        const pista = vol && eventos.length ? await muestrasDePista(eventos, dura) : null;
        const grafica = graficaEn({});
        const hecho = await armarSobreCamara({
            archivo: s.archivo, camara: s.camara, partes, ancho, alto, otroCamino,
            nombre: `terminado-${r.juego}-${sello(r.fecha)}${s.calidad === '4k' ? '-4k' : ''}`,
            efectos: pista && { ...pista, t: 0 },
            escala: (t, i) => (gancho && !i ? CO.encajar(gancho, sobra) : CO.escalaEn(tramos, t, sobra)),
            dibujar: (c, t) => grafica(c, t, ancho, alto),
            cortar: () => yo.cancelar || yo.cortado,
            alAvanzar: (x) => {
                yo.avance = x;
                const paso = performance.now() - yo.empezo;
                if (x >= 0.05 && paso > 3000 && (!yo.falta || performance.now() - yo.falta.cuando > 1000)) yo.falta = { segundos: (paso * (1 - x)) / x / 1000, cuando: performance.now() };
                const barra = document.getElementById('cam-avance'), texto = document.getElementById('cam-tiempo');
                if (barra) barra.style.width = `${Math.round(x * 100)}%`;
                if (texto) texto.textContent = textoFalta(yo);
            }
        });
        if (s !== yo) return;
        s.hecho = { ...hecho, texto: `${ancho} × ${alto}, ${minutos(dura)}` };
        r.video = true;
        cambiarRonda(s.id, { video: true }).catch(() => {});
        // El terminado, para mirarlo ahí mismo.
        s.urlHecho = URL.createObjectURL(hecho.archivo);
        const v = Object.assign(document.createElement('video'), { id: 'cam-hecho', controls: true, playsInline: true, preload: 'auto', src: s.urlHecho });
        document.getElementById('cam-caja').append(v);
    } catch (e) {
        if (s !== yo) return;
        if (e?.codigo !== MOTIVO.CANCELADO) {
            console.warn('No se pudo armar el video con la cámara.', e);
            s.error = e?.codigo === MOTIVO.NO_PUEDE && s.calidad === '4k'
                ? 'Este equipo no pudo armarlo en 4K. Cerrá otras apps y probá de nuevo, o elegí 1080.'
                : 'No se pudo armar el video. Cerrá otras apps, fijate que haya lugar y probá de nuevo.';
        }
    }
    s.armando = false;
    document.getElementById('cam-caja')?.classList.remove('armando');
    s.sinDibujar = true;
    pintarPagina();
}
function pintarPagina() {
    document.querySelector('.cam-pagina')?.classList.toggle('hecho', Boolean(s.hecho));
    pintarPanel();
}
function volverAAjustar() {
    document.getElementById('cam-hecho')?.remove();
    if (s.urlHecho) URL.revokeObjectURL(s.urlHecho);
    Object.assign(s, { hecho: null, urlHecho: null, sinDibujar: true });
    pintarPagina();
}
