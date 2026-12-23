// «Con el video de la cámara» (PF, 22/12/2026): la gráfica ya puesta encima de lo que grabó la cámara, para ver cómo
// queda y sacar el video terminado sin pasar por CapCut. Se entra desde la pestaña Video de cada ronda.
//   1. Se elige el video de la cámara. No se guarda: pesa mucho y ya está en Fotos. Se acuerda de dónde va cada cosa.
//   2. Se ubica solo, comparando su sonido con el de la ronda (js/sincronizar.js). Si no puede, o para afinar, a mano.
//   3. Se acomoda la gráfica arrastrándola, y se elige qué parte sale, los efectos y la calidad.
//   4. ARMAR EL VIDEO (js/camara.js): cada cuadro de la cámara con el suyo de la gráfica.
// Lo que se ve es la cámara en un <video> y, arriba, un lienzo con la gráfica: la dibuja el motor de cada formato, el mismo
// que arma el video de siempre.
// Ruta: #/rondas/<id>/camara

import { leerRonda, leerAudio, cambiarRonda, audioComoNumeros } from './rondas.js';
import { juegoDe, tituloDe } from './juegos-ronda.js';
import { duracionDeRonda, eventosDelVideo, escalado, inicioDe, sello, textoFalta, recordarEncuadre } from './rondas-pantalla.js';
import { sincronizar } from './sincronizar.js';
import { abrirCamara, armarSobreCamara, sonidoParaSincronizar, a8000, camaraDe, recordarCamara, ultimaCamara, MOTIVO } from './camara.js';
import { muestrasDePista, muestrasDeSonido, puedeCompartir, compartirArchivo, bajarArchivo, soloEnviar } from './sonidos.js';
import { modoParaSonar } from './limpio.js';

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const iconoPlay = '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>';
const iconoPausa = '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor"/></svg>';
const iconoCuadro = (d) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
const iconoIr = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="5" width="3" height="14" rx="1" fill="currentColor"/><path d="M20 5v14L9 12z" fill="currentColor"/></svg>';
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

const cabeza = () => `<div class="arriba"><a class="volver" href="#/rondas/${encodeURIComponent(s.id)}">${flecha} La ronda</a><p class="marca">PF CANCHA</p></div>
  <div class="cam-cabeza"><h1>Con el video de la cámara</h1><p class="ronda-datos">${esc(s.ronda.nombre || 'Hincha')} · ${esc(tituloDe(s.ronda))}</p></div>`;
const elegidor = (texto, clase) => `<label class="${clase}">${texto}<input type="file" id="cam-archivo" accept="video/*" hidden></label>`;

// ---------- Elegir el video ----------
function pintarElegir(error = '') {
    const r = s.ronda;
    const otro = error ? null : ultimaCamara(); // varios hinchas en un mismo video
    const mismo = r.camara?.archivo || (r.origen === 'video' ? r.archivo : '');
    s.app.innerHTML = `<section class="pagina">
  ${cabeza()}
  <p class="nota">Elegí el video que grabó la cámara en esta ronda y mirá la gráfica ya puesta encima. Se ubica sola con el sonido, y sale el video terminado, sin pasar por CapCut.</p>
  ${mismo ? `<p class="nota">Es el video <b>${esc(mismo)}</b>.</p>` : ''}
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
        lugar: lugarGuardado(), corre: sigue ? antes.corre : 0, desde: sigue ? antes.desde : null, hasta: sigue ? antes.hasta : null,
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
    s.calidad = grande() ? '4k' : '1080';
    if (s.desde === null) partePorDefecto();
    irA(sigue ? primera() : 0);
    pintarPanel();
    try {
        s.camara = await abrirCamara(archivo);
    } catch {
        s.camara = null; // va con el <video>
    }
    if (s !== yo || s.archivo !== archivo) return;
    pintarPanel();
    if (!sigue) await ubicar({ parte: true });
}
// ¿La cámara grabó en 4K?
const grande = () => Math.min(s.video.videoWidth, s.video.videoHeight) >= 2000;
const cuadro = () => 1 / entre(s.camara?.video?.cps ?? 30, 10, 60);
// La primera respuesta, un segundo antes; en segundos de la cámara.
const primera = () => entre((s.ronda.aciertos[0]?.momento ?? s.inicio) + s.corre - 1, 0, Math.max(0, s.dura - 0.1));

function partePorDefecto() {
    const entero = s.dura <= ENTERO_HASTA;
    s.desde = entero ? 0 : entre(s.inicio + s.corre - 3, 0, s.dura - 1);
    s.hasta = entero ? s.dura : entre(s.fin + s.corre + 1, s.desde + 1, s.dura);
}

// ---------- Ubicarla con el sonido ----------
async function ubicar({ parte = false } = {}) {
    const yo = s, archivo = s.archivo;
    if (!s.audio) {
        s.como = 'sin-sonido';
        return pintarPanel();
    }
    s.como = 'buscando';
    pintarPanel();
    let r = null;
    try {
        const camara = await sonidoParaSincronizar(archivo, s.camara);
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
      <div class="cam-fija"><div class="cam-caja" id="cam-caja"><video id="cam-video" playsinline webkit-playsinline preload="auto"></video><canvas id="cam-grafica" aria-label="La gráfica: arrastrala para subirla o bajarla"></canvas></div></div>
      <div class="cam-linea" id="cam-linea" role="slider" tabindex="0" aria-label="El momento del video" aria-valuemin="0"></div>
      <div class="ronda-mandos cam-mandos">
        <span class="ronda-reloj" id="cam-reloj"></span>
        <div class="ronda-play">
          <button class="ronda-redondo" data-cam="primera" title="Ir a la primera respuesta" aria-label="Ir a la primera respuesta">${iconoIr}</button>
          <button class="ronda-redondo" data-cuadro="-1" title="Un cuadro para atrás (←)" aria-label="Un cuadro para atrás">${iconoCuadro(-1)}</button>
          <button class="ronda-redondo grande" data-cam="play" id="cam-play" title="Reproducir o pausar (Espacio)" aria-label="Reproducir">${iconoPlay}</button>
          <button class="ronda-redondo" data-cuadro="1" title="Un cuadro para adelante (→)" aria-label="Un cuadro para adelante">${iconoCuadro(1)}</button>
        </div>
        <span></span>
      </div>
    </div>
    <div class="cam-der" id="cam-panel"></div>
  </div>
</section>`;
    const v = (s.video = document.getElementById('cam-video'));
    v.src = s.url;
    v.addEventListener('play', pintarPlay);
    v.addEventListener('playing', sonarEfectos);
    for (const e of ['pause', 'waiting', 'seeking']) v.addEventListener(e, () => (callar(), pintarPlay()));
    v.addEventListener('seeked', () => {
        if (!s) return;
        const va = s.pendiente;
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
    arrastrarGrafica(document.getElementById('cam-grafica'));
    manejarLinea(document.getElementById('cam-linea'));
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
        if (!v.paused && s.hasta && t >= s.hasta - 0.01 && !s.pasado) {
            v.pause(); // la vista termina donde termina el video
            s.pasado = true;
        }
        if (t !== s.dibujado) {
            s.dibujado = t;
            pintarReloj();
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
    const b = barra(), v = s.video, conLugar = s.como !== 'buscando';
    const acostado = v.videoWidth > v.videoHeight;
    const dura = s.hasta - s.desde, cps = Math.round(1 / cuadro());
    const peso = ((s.calidad === '4k' ? 45e6 : 16e6) * (cps > 40 ? 1.35 : 1) * dura) / 8;
    caja.innerHTML = `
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
  <p class="ronda-rotulo">Dónde va</p>
  <label class="cam-barra"><span>Tamaño <b id="cam-tam">${b.tam} %</b></span><input type="range" data-barra="tam" min="${b.tamMin}" max="${b.tamMax}" step="1" value="${b.tam}"></label>
  <label class="cam-barra"><span>Altura</span><input type="range" data-barra="alto" min="${b.altoMin}" max="${b.altoMax}" step="1" value="${b.alto}"></label>
  <p class="ronda-nota">También la podés arrastrar sobre el video, para arriba o para abajo.</p>
</div>
<div class="cam-bloque">
  <p class="ronda-rotulo">Qué parte sale</p>
  <p class="cam-parte">De <b>${minutos(s.desde)}</b> a <b>${minutos(s.hasta)}</b> · ${minutos(dura)} en total</p>
  <div class="cam-tres">${boton('data-cam="empieza"', 'Empieza acá')}${boton('data-cam="termina"', 'Termina acá')}${boton('data-cam="entero"', 'Todo')}</div>
</div>
<div class="cam-bloque">
  <p class="ronda-rotulo">Los efectos de sonido</p>
  <div class="cam-chips" role="radiogroup" aria-label="Los efectos de sonido">${EFECTOS.map(([id, x]) => `<button class="chip${s.efectos === id ? ' activo' : ''}" role="radio" aria-checked="${s.efectos === id}" data-efectos="${id}">${x}</button>`).join('')}</div>
</div>
${grande() ? `<div class="cam-bloque">
  <p class="ronda-rotulo">Calidad</p>
  <div class="cam-chips" role="radiogroup" aria-label="Calidad">${[['4k', '4K, como la cámara'], ['1080', '1080, pesa menos']].map(([id, x]) => `<button class="chip${s.calidad === id ? ' activo' : ''}" role="radio" aria-checked="${s.calidad === id}" data-calidad="${id}">${x}</button>`).join('')}</div>
</div>` : ''}
<div class="cam-bloque">
  <button class="boton" data-cam="armar"${conLugar ? '' : ' disabled'}>ARMAR EL VIDEO</button>
  ${s.error ? `<p class="ronda-nota rojo">${esc(s.error)}</p>` : `<p class="ronda-nota">Sale terminado, para subir: ${s.calidad === '4k' ? '4K (2160 × 3840)' : '1080 × 1920'}, a ${cps} cuadros por segundo como la cámara, unos ${pesoDe(peso)}.${acostado ? ' La cámara grabó acostada: sale el medio de la imagen.' : ''}</p>`}
  ${elegidor('Elegir otro video', 'ronda-texto cam-otro')}
</div>`;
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
}
const alCambiarTamano = () => s && (s.sinDibujar = true);

function pintarReloj() {
    const r = document.getElementById('cam-reloj'), a = document.getElementById('cam-aguja');
    if (!r || !s?.dura) return;
    const t = s.video.currentTime;
    r.innerHTML = `<b>${minutos(t)}</b> / ${minutos(s.dura)}`;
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
// La línea: lo que sale (lo demás, apagado), dónde está la gráfica (verde) y cada respuesta.
function pintarLinea() {
    const l = document.getElementById('cam-linea');
    if (!l || !s.dura) return;
    const en = (t) => `${((100 * entre(t, 0, s.dura)) / s.dura).toFixed(3)}%`;
    const a = s.inicio + s.corre, b = s.fin + s.corre;
    l.innerHTML = `<i class="cam-sale" style="left:${en(s.desde)};right:calc(100% - ${en(s.hasta)})"></i><i class="cam-verde" style="left:${en(a)};right:calc(100% - ${en(b)})"></i>${s.ronda.aciertos.map((x) => x.momento + s.corre).filter((t) => t >= 0 && t <= s.dura).map((t) => `<i class="cam-marca" style="left:${en(t)}"></i>`).join('')}<i class="cam-aguja" id="cam-aguja"></i>`;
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
    s.pasado = false;
    saltar(entre(t, 0, Math.max(0, s.dura - 0.02)));
}
function reproducir() {
    const v = s.video;
    if (!v.paused) return v.pause();
    contexto();
    if (v.currentTime >= (s.hasta ?? s.dura) - 0.05) irA(s.desde ?? 0);
    s.pasado = v.currentTime >= (s.hasta ?? s.dura);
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
function arrastrarGrafica(c) {
    let desde = 0, alto = 0;
    deslizar(c, (e, primero) => {
        if (!s.dura || s.hecho) return;
        const y = e.offsetY / c.clientHeight;
        if (primero) {
            desde = y;
            alto = s.juego.encuadre ? Number(s.ronda.posY) || 0 : s.lugar.y;
            return;
        }
        if (s.juego.encuadre) ponerAltura(alto - (y - desde) * 3840);
        else ponerAltura(alto + (y - desde));
    }, () => pintarPanel());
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
    if (!s.archivo || s.desde === null) return;
    const { ronda: r, juego, archivo, corre, desde, hasta, efectos, lugar } = s;
    r.camara = { archivo: archivo.name, peso: archivo.size, corre, desde, hasta, efectos, ...(lugar ?? {}) };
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
    s.corre += cuanto;
    s.como = 'mano';
    s.manoAbierta = true;
    s.sinDibujar = true;
    callar();
    if (!s.video.paused) sonarEfectos();
    guardarLuego();
    pintarPanel();
}

function tocar(e) {
    const b = e.target.closest('[data-cam], [data-corre], [data-cuadro], [data-efectos], [data-calidad]');
    if (!b || !s?.dura) return;
    const d = b.dataset;
    if (d.cuadro) {
        s.video.pause();
        return irA(s.t + Number(d.cuadro) * cuadro() + 0.001);
    }
    if (d.corre) return correr(d.corre === 'c' ? cuadro() : d.corre === '-c' ? -cuadro() : Number(d.corre));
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
    if (d.cam === 'empieza' || d.cam === 'termina' || d.cam === 'entero') {
        const t = s.video.currentTime;
        if (d.cam === 'entero') [s.desde, s.hasta] = [0, s.dura];
        else if (d.cam === 'empieza') {
            s.desde = entre(t, 0, s.dura - 1);
            if (s.hasta < s.desde + 1) s.hasta = s.dura;
        } else {
            s.hasta = entre(t, 1, s.dura);
            if (s.desde > s.hasta - 1) s.desde = 0;
        }
        guardarLuego();
        return pintarPanel();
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
    if (e.code === 'Space') reproducir();
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.target.type !== 'range') {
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
    callar();
    const vol = EFECTOS.find(([id]) => id === s?.efectos)?.[2];
    if (!s?.ac || s.video.paused || !vol) return;
    const ahora = s.video.currentTime, t0 = s.ac.currentTime;
    for (const e of eventosDelVideo(s.ronda)) {
        const cuando = e.t + s.corre - ahora, x = s.sonidos[e.tipo];
        if (e.t < s.inicio || cuando < -0.02 || !x) continue;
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
        const eventos = eventosDelVideo(r).filter((e) => e.t >= s.inicio && e.t + s.corre < s.hasta).map((e) => ({ ...e, t: e.t - s.inicio, vol: (e.vol ?? 1) * vol }));
        const pista = vol && eventos.length ? await muestrasDePista(eventos, Math.max(s.fin - s.inicio, ...eventos.map((e) => e.t + 2))) : null;
        const grafica = graficaEn({});
        const hecho = await armarSobreCamara({
            archivo: s.archivo, camara: s.camara, desde: s.desde, hasta: s.hasta, ancho, alto, otroCamino,
            nombre: `terminado-${r.juego}-${sello(r.fecha)}${s.calidad === '4k' ? '-4k' : ''}`,
            efectos: pista && { ...pista, t: s.inicio + s.corre },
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
        s.hecho = { ...hecho, texto: `${ancho} × ${alto}, ${minutos(s.hasta - s.desde)}` };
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
