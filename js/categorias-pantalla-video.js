// Los formatos de categorías: el paso 2, la pantalla del video (el video, su sonido, las dos líneas de tiempo y la gráfica encima).
// Es una parte de js/categorias.js, que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la base (js/categorias-base.js) y
// de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { ponerVelocidad, htmlVelocidad } from './velocidad.js';
import { luminancia } from './placas.js';
import { cuadrosDelArchivo, cuadrosDeRonda } from './cuadros.js';
import { ENCUADRE } from './categorias-video.js';
import { leerAudioDeArchivo } from './rondas.js';
import { ReproductorSonido } from './reproductor-sonido.js';
import * as GR from './grilla-video.js';
import { leerEncuadre, PESADO, pesoTexto, v, ponerVideo, anotar, guardarEncuadre, esc, flecha, iconoPlay, fotos, s, app, tc, tcCorto, iconoPausa, pantalla } from './categorias-base.js';
import { ronda } from './categorias-paso1.js';
import { M, palabraDeMarca } from './categorias-motores.js';
import { palabrasJuego, palabrasDelTipo, subirFotos, src, nombreDe } from './categorias-fotos.js';
import { guardar } from './categorias-elegido.js';

// ---------- Paso 2: el video ----------
async function empezarVideo(archivo) {
    pantalla.salirDeCategorias();
    ponerVideo({ archivo, url: URL.createObjectURL(archivo), marcas: [], aparece: {}, encuadre: leerEncuadre(), desde: null, audio: null, picos: null, leyendo: true, error: '', grafica: true, cuadro: 0, dibujado: '', lineaDibujada: '', ventana: 8, historia: null, paso: 0 });
    anotar(); // el punto de partida para deshacer
    pintarVideo();
    const r = ronda();
    M().preparar(r).then(() => v && (v.dibujado = '')).catch(() => {});
    const yo = v;
    // A cuántos cuadros está grabado: los tiempos de la gráfica se cuentan en esos (js/cuadros.js).
    cuadrosDelArchivo(archivo).then((c) => {
        if (v !== yo || !c) return;
        v.cuadros = c;
        v.dibujado = v.lineaDibujada = '';
        pantalla.pintarMarcas();
    });
    try {
        const audio = await leerAudio(archivo);
        if (v !== yo) return;
        v.audio = audio;
        v.picos = { lejos: picos(audio, 0.02), cerca: picos(audio, 1 / 240) };
        if (v.soloSonido) ponerSonido(); // ya está el sonido: arma su reproductor
    } catch {
        if (v !== yo) return;
        v.error = `No se pudo leer el audio de este archivo${archivo.size > PESADO ? ` (pesa ${pesoTexto(archivo.size)})` : ''}. Probá con una copia más liviana del mismo video (por ejemplo, exportada en 720p) o solo con su audio: se sincroniza igual en CapCut.`;
    }
    v.leyendo = false;
    pintarEstado();
}

// El audio del archivo, en una sola pista y a 24 000 muestras por segundo: el mismo de «Cargar video» (si el navegador
// no lee el archivo entero, lo saca del .mov o del .mp4; ver leerAudioDeArchivo en js/rondas.js).
const leerAudio = (archivo) => leerAudioDeArchivo(archivo);

// ---------- La pantalla del video ----------
// A la izquierda el video con la gráfica encima; a la derecha los tres pasos; abajo, de punta a punta, la línea de
// tiempo como en CapCut: la onda de todo el video (arriba) y la de cerca (abajo), con el cursor en el medio, las marcas
// (cuándo arranca la presentación y cada respuesta) y los cuadros. Las marcas se arrastran; ← y → van de a un cuadro.
export const CUADRO = () => 1 / cuadrosDeRonda(v); // los del video
const VENTANAS = [2, 4, 8, 16, 32, 64];
const AZUL = '#75aadb';
export const colorDe = (k) => (M().colorDeBoton(k));

// «Solo el sonido» (PF, 21/12/2026), como en Cargar video: sin la imagen del video (un .mov del iPhone en HDR iba a los
// saltos), suena el audio ya leído para la onda con js/reproductor-sonido.js y la gráfica se ve igual, sobre negro. Cada
// cuadro es exacto y al moverse suena un pedacito. Se recuerda en este celular, junto con el de Cargar video.
const CLAVE_SONIDO = 'pfc:cargar-video:solo-sonido';
const soloSonidoGuardado = () => {
    try {
        return localStorage.getItem(CLAVE_SONIDO) === '1';
    } catch {
        return false;
    }
};
function ponerSonido() {
    if (!v?.soloSonido) return;
    if (!(v.video instanceof ReproductorSonido) || v.video.muestras !== v.audio?.muestras) {
        v.video?.cerrar?.();
        v.video = v.audio ? new ReproductorSonido(v.audio) : null;
        ponerVelocidad(v.video);
    }
    if (v.video) v.video.onplay = v.video.onpause = () => pintarPlay();
    const cartel = document.getElementById('cat-sin-video');
    if (cartel) cartel.innerHTML = v.audio ? '<b>Solo el sonido</b><small>Sin la imagen, va más fluido. Al ir de a un cuadro suena un pedacito.</small>' : '<b>Leyendo el sonido…</b><small>En un momento aparece la onda.</small>';
    v.dibujado = '';
    pintarPlay();
}
export function cambiarSoloSonido() {
    const t = ahora();
    v.video?.pause();
    v.soloSonido = !v.soloSonido;
    try {
        localStorage.setItem(CLAVE_SONIDO, v.soloSonido ? '1' : '0');
    } catch {
        /* sin lugar: vale para esta vez */
    }
    if (!v.soloSonido) v.video?.cerrar?.();
    pintarVideo();
    // Al mismo segundo en que estaba.
    const m = v.video;
    if (!m) return;
    const volver = () => {
        m.currentTime = Math.min(t, Number.isFinite(m.duration) ? m.duration : t);
        v.dibujado = '';
    };
    if (m.readyState >= 1) volver();
    else m.addEventListener('loadedmetadata', volver, { once: true });
}

function pintarVideo() {
    const palabras = palabrasJuego();
    v.soloSonido ??= soloSonidoGuardado();
    app.onclick = pantalla.tocarVideo;
    app.innerHTML = `
<section class="pagina cat-marcar">
  <div class="arriba"><button class="volver" data-volver>${flecha} Escudos</button><p class="paso cat-paso">PASO 2 DE 2 · EL VIDEO · <span>${esc(v.archivo.name)} · ${pesoTexto(v.archivo.size)}</span></p><p class="marca">PF CANCHA</p></div>
  <div class="cat-cuerpo">
    <div class="cat-izq">
      <div class="cat-pantalla" id="cat-pantalla">
        ${v.soloSonido ? '<p class="cat-sin-video" id="cat-sin-video"></p>' : '<video id="cat-video" playsinline preload="auto"></video>'}
        <canvas id="cat-encima" width="540" height="960"></canvas>
      </div>
      <button class="ronda-texto fv-ver" data-accion="ver">${v.soloSonido ? 'Ver el video' : 'Solo el sonido'}</button>
    </div>
    <div class="cat-linea">
      <div class="cat-transporte">
        <button class="ronda-chico" data-saltar="-5" title="5 segundos para atrás">−5 s</button>
        <button class="ronda-chico" data-saltar="-c" title="Un cuadro para atrás (←)">◀ 1 cuadro</button>
        <button class="ronda-chico fuerte" data-accion="play" id="cat-play">${iconoPlay}Reproducir</button>
        ${htmlVelocidad('data-accion="velocidad"')}
        <button class="ronda-chico" data-saltar="c" title="Un cuadro para adelante (→)">1 cuadro ▶</button>
        <button class="ronda-chico" data-saltar="5" title="5 segundos para adelante">+5 s</button>
        <span class="cat-reloj" id="cat-reloj">00:00:00</span>
        ${v.archivo?.type.startsWith('audio/') ? '' : '<button class="ronda-chico cortar-video" data-accion="cortar" id="cat-cortar" title="Guarda las marcas y te lleva a cortar el video, con la gráfica ya puesta"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6.5" r="2.8"/><circle cx="6" cy="17.5" r="2.8"/><path d="M8.3 8.3L20 18M8.3 15.7L20 6"/></svg>CORTAR EL VIDEO</button>'}
        <span class="cat-zoom"><button class="ronda-chico" data-zoom="1" title="Ver más tiempo">−</button><button class="ronda-chico" data-zoom="-1" title="Ver más de cerca">+</button></span>
      </div>
      <canvas class="cat-lejos" id="cat-lejos" aria-label="Todo el video: clic para ir a ese momento"></canvas>
      <canvas class="cat-cerca" id="cat-cerca" aria-label="De cerca: arrastrá para moverte, o arrastrá una marca para correrla"></canvas>
      <p class="ronda-teclas">Arriba, todo el video: clic para ir ahí. Abajo, de cerca: arrastrá para moverte (o con el trackpad), arrastrá una marca para correrla. Teclado: <kbd>←</kbd> <kbd>→</kbd> un cuadro (con <kbd>Mayús</kbd>, 1 s) · <kbd>↑</kbd> <kbd>↓</kbd> la marca anterior o la siguiente · <kbd>⌘+</kbd> <kbd>⌘−</kbd> acercar o alejar · <kbd>Espacio</kbd> reproducir o pausar · <kbd>A</kbd> aparece el escudo · <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> la categoría · <kbd>⌫</kbd> deshacer · <kbd>P</kbd> la presentación arranca acá${M().limitesOtro ? ' · <kbd>O</kbd> otro jugador del mismo país' : ''}${M().limitesVuelve ? ' · <kbd>V</kbd> vuelve a su lugar el último que contestó' : ''} · <kbd>G</kbd> ver u ocultar la gráfica · <kbd>⌘Z</kbd> deshacer y <kbd>⌘⇧Z</kbd> rehacer.</p>
    </div>
    <div class="cat-der">
      <p class="ronda-nota" id="cat-estado"></p>
      <div class="cat-seccion"${M().sinPresentacion ? ' hidden style="display: none"' : ''}>
        <h2><span>1</span>¿Cuándo empiezan a pasar los escudos?</h2>
        <p class="ronda-nota" id="cat-pres"></p>
        <div class="cat-dos" id="cat-pres-botones">
          <button class="ronda-chico" data-accion="presentacion">Acá arrancan <kbd>P</kbd></button>
          <button class="ronda-chico" data-accion="sola" id="cat-sola">Que vayan solos</button>
        </div>
        <button class="ronda-texto" data-accion="sin-pres" id="cat-sin-pres">Sin presentación</button>
        <p class="cat-pool-titulo">Los que pueden pasar (tocá para sumar o sacar):</p>
        <div class="cat-pool" id="cat-pool"></div>
      </div>
${M().achica ? `
      <div class="cat-seccion">
        <h2><span>1</span>Presentación <small class="cat-opcional">opcional</small></h2>
        <p class="ronda-explica" id="cat-achica-nota"></p>
        <button class="ronda-chico cat-aparece" data-accion="achica" id="cat-achica">SE ACHICA <kbd>P</kbd></button>
      </div>
      <div class="cat-seccion">
        <h2><span>2</span>Las respuestas</h2>
        <div class="cat-ahora" id="cat-ahora"></div>
        <div class="cat-botones cat-botones-dos">${palabras.map((p, k) => `<button class="cat-categoria" data-cat="${k}" style="--club:${colorDe(k)}"><kbd>${k + 1}</kbd>${esc(p)}</button>`).join('')}</div>
        <div class="cat-dos">
          <button class="ronda-chico" data-accion="deshacer" title="Deshacer la última marca">Deshacer <kbd>⌫</kbd></button>
          <button class="ronda-chico" data-accion="grafica" id="cat-grafica"></button>
        </div>
        <div class="ronda-aciertos" id="cat-marcas"></div>
      </div>
      <div class="cat-seccion">
        <h2><span>3</span>Los de arriba <small class="cat-opcional">si los nombra</small></h2>
        <div class="cat-arriba" id="cat-arriba"></div>
        <label class="ronda-chico cat-sumar-arriba">+ Sumar uno de arriba<input type="file" id="cat-sumar-arriba" accept="image/*" multiple hidden></label>
      </div>
` : `
      <div class="cat-seccion">
        <h2>${M().sinAparece ? `<span>1</span>Mirá el video: cuando contesta, tocá ${palabrasJuego().join(' (1) o ')} (2). Si al final nombra a los de arriba, tocá APARECE ARRIBA (1) cuando nombra a cada uno` : `<span>2</span>Cuando el entrevistador nombra al ${palabrasDelTipo().uno}, tocá APARECE; cuando el hincha dice la categoría, tocá la categoría`}</h2>
        <div class="cat-ahora" id="cat-ahora"></div>
        ${M().sinAparece ? '' : '<button class="ronda-chico cat-aparece" data-accion="aparece" id="cat-aparece">APARECE <kbd>A</kbd></button>'}
        ${M().limitesOtro ? '<button class="ronda-chico cat-aparece" data-accion="otro" id="cat-otro">OTRO JUGADOR <kbd>O</kbd></button><p class="ronda-explica">Si nombra a otro del mismo país: desde acá aparecen juntos, uno al lado del otro. Cada vez que lo tocás se suma uno más (hasta 4). Sus gráficas son «-si2», «-si3» y «-si4»; si no las subiste, se ponen en Rondas.</p>' : ''}
        ${M().limitesVuelve ? '<button class="ronda-chico cat-aparece" data-accion="vuelve" id="cat-vuelve">VUELVE A SU LUGAR <kbd>V</kbd></button><p class="ronda-explica">El último que contestó vuelve a su lugar recién acá (si no, vuelve solo, 1 s después de la respuesta). Para dejar más tiempo la gráfica cuando se quedan hablando de él.</p>' : ''}
        <div class="cat-botones">${palabras.map((p, k) => `<button class="cat-categoria" data-cat="${k}" style="--club:${colorDe(k)}"><kbd>${k + 1}</kbd>${esc(p)}</button>`).join('')}</div>
        <div class="cat-dos">
          <button class="ronda-chico" data-accion="deshacer" title="Deshacer la última marca">Deshacer <kbd>⌫</kbd></button>
          <button class="ronda-chico" data-accion="grafica" id="cat-grafica"></button>
        </div>
        <div class="ronda-aciertos" id="cat-marcas"></div>
      </div>
`}
      <details class="ronda-caja cat-encuadre-caja">
        <summary><b>Tamaño y lugar de la gráfica</b><small id="cat-encuadre-resumen"></small></summary>
        <p class="ronda-explica">Escribí acá lo que pondrías en CapCut (Escala y Posición Y) y en CapCut dejá la gráfica en 100 % y 0: así los escudos entran desde el borde de la pantalla y no aparecen cortados.</p>
        <div class="ronda-fila"><label class="ronda-etq" for="cat-escala">Escala</label><input class="ronda-campo" id="cat-escala" type="number" step="1" min="${ENCUADRE.escala.min * 100}" max="${ENCUADRE.escala.max * 100}" data-encuadre="escala"><span class="ronda-unidad">%</span></div>
        <div class="ronda-fila"><label class="ronda-etq" for="cat-posy">Posición Y</label><input class="ronda-campo" id="cat-posy" type="number" step="1" min="${ENCUADRE.posY.min}" max="${ENCUADRE.posY.max}" data-encuadre="posY"><span class="ronda-unidad">más es más arriba</span></div>
      </details>
      <div class="cat-seccion">
        <h2><span>${M().achica ? 4 : 3}</span>Guardá y armá el video</h2>
        <button class="boton" data-accion="guardar" id="cat-guardar">GUARDAR Y AJUSTAR</button>
        <p class="ronda-nota">Se abre la ronda: si algo quedó corrido lo corregís ahí, y tocás ARMAR VIDEO.</p>
      </div>
    </div>
  </div>
</section>`;
    const video = document.getElementById('cat-video');
    if (v.soloSonido) ponerSonido();
    else {
        v.video = video;
        ponerVelocidad(video);
        video.src = v.url;
        video.onloadedmetadata = () => {
            v.dibujado = '';
            pintarEstado();
        };
        video.onerror = () => {
            v.errorVideo = true;
            pintarEstado();
        };
        video.onplay = video.onpause = () => pintarPlay();
    }
    // Tamaño y lugar: se escriben los números como en CapCut.
    app.querySelector('.cat-encuadre-caja').addEventListener('change', (e) => {
        const campo = e.target.dataset?.encuadre;
        const n = Number(String(e.target.value).replace(',', '.'));
        if (!campo || !Number.isFinite(n) || !v) return;
        if (campo === 'escala') v.encuadre.escala = Math.max(ENCUADRE.escala.min, Math.min(ENCUADRE.escala.max, Math.round(n) / 100));
        else v.encuadre.posY = Math.max(ENCUADRE.posY.min, Math.min(ENCUADRE.posY.max, Math.round(n)));
        e.target.blur();
        guardarEncuadre(v.encuadre);
        pantalla.pintarMarcas();
    });
    document.getElementById('cat-arriba')?.addEventListener('change', (e) => {
        const n = e.target.dataset?.cambiarArriba;
        const archivo = e.target.files?.[0];
        if (!n || !archivo || !v) return;
        e.target.value = '';
        pantalla.cambiarArriba(n, archivo);
    });
    const sumar = document.getElementById('cat-sumar-arriba');
    if (sumar) sumar.onchange = async (e) => {
        const archivos = [...(e.target.files ?? [])];
        e.target.value = '';
        if (!archivos.length || !v) return;
        const antes = new Set(fotos.keys());
        for (const archivo of archivos) await subirFotos([archivo], { pintar: false }); // de a uno, en el orden en que se eligieron
        const nuevas = [...fotos.keys()].filter((n) => !antes.has(n));
        s.juego.push(...nuevas);
        guardar();
        M().preparar(ronda()).then(() => v && (v.dibujado = '')).catch(() => {});
        pantalla.pintarMarcas();
    };
    manejarLejos(document.getElementById('cat-lejos'));
    manejarCerca(document.getElementById('cat-cerca'));
    addEventListener('keydown', pantalla.teclas);
    addEventListener('resize', acomodarEncima);
    pintarEstado();
    pantalla.pintarMarcas();
    pintarPlay();
    despertar();
    v.cuadro = requestAnimationFrame(vuelta);
}
// El redibujo de la pantalla del video (PF, 18/12/2026: la batería). 60 veces por segundo mientras el video suena, se
// lee su audio o se acaba de tocar algo, igual que antes; en pausa y sin tocar nada, se fija 4 veces por segundo si
// cambió algo. Cualquier toque, tecla, ruedita o cambio del video la despierta al instante.
function vuelta() {
    if (!v) return;
    v.dormido = null;
    dibujarTodo();
    const activo = (v.video && !v.video.paused) || v.leyendo || performance.now() < (v.despierto ?? 0);
    if (activo) v.cuadro = requestAnimationFrame(vuelta);
    else v.dormido = setTimeout(vuelta, 250);
}
function despertar() {
    if (!v) return;
    v.despierto = performance.now() + 1500;
    if (v.dormido) {
        clearTimeout(v.dormido);
        v.dormido = null;
        v.cuadro = requestAnimationFrame(vuelta);
    }
}
// Los eventos del video no suben: se escuchan al bajar (con captura), una sola vez para siempre.
for (const ev of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'play', 'pause', 'seeking', 'seeked', 'loadeddata', 'durationchange']) document.addEventListener(ev, despertar, { capture: true, passive: true });
addEventListener('resize', despertar);

export function acomodarEncima() {
    if (v) v.dibujado = '';
}

export const duracion = () => v?.video?.duration || (v?.audio ? v.audio.muestras.length / v.audio.frecuencia : 0) || 1;
export const ahora = () => v?.video?.currentTime || 0;
export function irA(t) {
    const video = v?.video;
    if (!video) return;
    video.currentTime = Math.max(0, Math.min(duracion(), Math.round(t * 60) / 60));
    v.dibujado = '';
}

// Lo más fuerte de cada tramo de `paso` segundos, de 0 a 1.
function picos(audio, paso) {
    const n = Math.max(1, Math.round(audio.frecuencia * paso));
    const salida = new Float32Array(Math.ceil(audio.muestras.length / n));
    for (let k = 0; k < salida.length; k++) {
        let p = 0;
        const fin = Math.min(audio.muestras.length, (k + 1) * n);
        for (let i = k * n; i < fin; i++) {
            const a = Math.abs(audio.muestras[i]);
            if (a > p) p = a;
        }
        salida[k] = p;
    }
    const orden = Float32Array.from(salida).sort();
    const tope = orden[Math.floor(orden.length * 0.995)] || 1;
    for (let k = 0; k < salida.length; k++) salida[k] = Math.min(1, salida[k] / tope);
    return { paso, valores: salida };
}

// Las marcas que se ven en la línea: dónde arranca la presentación (azul; punteada si va sola) y cada respuesta.
export function marcasDeLinea() {
    const r = ronda();
    const lista = [];
    if (v.desde != null || r.aciertos.length) lista.push({ que: 'p', t: M().tiempos(r).desde, color: AZUL, texto: v.desde == null ? 'Presentación (sola)' : 'Arranca la presentación', sola: v.desde == null });
    v.marcas.forEach((a, k) => lista.push({ que: k, t: a.momento, color: colorDe(a.cat), texto: `${r.items[a.i]?.nombre ?? ''} · ${palabraDeMarca(r, a)}` }));
    // Cuándo vuelve a su lugar, si se marcó (punteada blanca, como «aparece»).
    if (M().limitesOtro) v.marcas.forEach((a, k) => GR.otrosDe(r, a).forEach((t, j) => lista.push({ que: `o${k}.${j}`, t, color: '#FFFFFF', texto: `${['otro', 'tercero', 'cuarto'][j]} de ${r.items[a.i]?.nombre ?? ''}`, sola: true, abajo: true })));
    if (M().limitesVuelve) v.marcas.forEach((a, k) => Number.isFinite(a.vuelve) && lista.push({ que: `v${k}`, t: a.vuelve, color: '#FFFFFF', texto: `vuelve ${r.items[a.i]?.nombre ?? ''}`, sola: true, abajo: true }));
    // Cuándo aparece cada escudo, si se marcó (punteada blanca).
    Object.entries(v.aparece).forEach(([k, t]) => {
        if ((Number(k) > 0 || M().primeroPasa) && Number(k) <= v.marcas.length && Number.isFinite(t)) lista.push({ que: `a${k}`, t, color: '#FFFFFF', texto: `aparece ${r.items[k]?.nombre ?? ''}`, sola: true, abajo: true });
    });
    return lista;
}

function lienzo(id) {
    const c = document.getElementById(id);
    if (!c) return null;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
    }
    const x = c.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { c, x, w: c.clientWidth, h: c.clientHeight };
}

function barras(x, p, t0, t1, w, h, color) {
    if (!p) return;
    x.fillStyle = color;
    const porPx = (t1 - t0) / w;
    for (let px = 0; px < w; px++) {
        const a = t0 + px * porPx, b = a + porPx;
        if (b < 0) continue;
        let m = 0;
        for (let k = Math.max(0, Math.floor(a / p.paso)); k <= Math.floor(b / p.paso) && k < p.valores.length; k++) m = Math.max(m, p.valores[k]);
        const alto = Math.max(1, m * (h - 6));
        x.fillRect(px, (h - alto) / 2, 1, alto);
    }
}

function dibujarTodo() {
    dibujarEncima();
    const video = v.video;
    const t = ahora();
    const relojito = document.getElementById('cat-reloj');
    const texto = `${tc(t)} / ${tc(duracion())}`;
    if (relojito && relojito.textContent !== texto) relojito.textContent = texto; // si no cambió, no se toca
    const lejos = document.getElementById('cat-lejos');
    const clave = `${t}|${v.ventana}|${v.desde}|${JSON.stringify(v.aparece)}|${v.marcas.map((a) => a.momento + ':' + a.cat).join(',')}|${lejos?.clientWidth}|${Boolean(v.picos)}|${v.encima ?? ''}|${video?.duration}|${v.leyendo}`;
    if (clave === v.lineaDibujada) return;
    v.lineaDibujada = clave;
    dibujarLejos(t);
    dibujarCerca(t);
}

function dibujarLejos(t) {
    const l = lienzo('cat-lejos');
    if (!l) return;
    const { x, w, h } = l;
    const D = duracion();
    x.clearRect(0, 0, w, h);
    x.fillStyle = '#0d1410';
    x.fillRect(0, 0, w, h);
    barras(x, v.picos?.lejos, 0, D, w, h, '#3d5a48');
    const enX = (s2) => (s2 / D) * w;
    // La parte que se ve de cerca.
    const a = t - v.ventana / 2;
    x.fillStyle = 'rgba(117,170,219,0.16)';
    x.fillRect(enX(a), 0, enX(v.ventana), h);
    for (const mk of marcasDeLinea()) {
        x.fillStyle = mk.color;
        x.fillRect(Math.round(enX(mk.t)) - 1, 0, 2, h);
    }
    x.fillStyle = '#ffd34d';
    x.fillRect(Math.round(enX(t)) - 1, 0, 2, h);
    if (v.leyendo) {
        x.fillStyle = 'rgba(255,255,255,0.75)';
        x.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
        x.textBaseline = 'middle';
        x.fillText('Leyendo el audio…', 10, h / 2);
    }
}

function dibujarCerca(t) {
    const l = lienzo('cat-cerca');
    if (!l) return;
    const { x, w, h } = l;
    const W = v.ventana, t0 = t - W / 2, t1 = t + W / 2;
    const enX = (s2) => ((s2 - t0) / W) * w;
    x.clearRect(0, 0, w, h);
    x.fillStyle = '#0d1410';
    x.fillRect(0, 0, w, h);
    // Antes del 0 y después del final, más oscuro.
    x.fillStyle = '#060a08';
    if (t0 < 0) x.fillRect(0, 0, enX(0), h);
    if (t1 > duracion()) x.fillRect(enX(duracion()), 0, w - enX(duracion()), h);
    // Cuadros (si se ven separados) y segundos.
    const C = cuadrosDeRonda(v), pxCuadro = w / (W * C);
    x.font = '600 10px "Plus Jakarta Sans", system-ui, sans-serif';
    x.textBaseline = 'top';
    if (pxCuadro >= 3) {
        x.fillStyle = 'rgba(255,255,255,0.07)';
        for (let f = Math.ceil(Math.max(0, t0) * C); f <= t1 * C; f++) if (f % C) x.fillRect(Math.round(enX(f / C)), h - (f % 10 ? 5 : 10), 1, f % 10 ? 5 : 10);
    }
    const cada = W <= 8 ? 1 : W <= 32 ? 5 : 10;
    for (let s2 = Math.ceil(Math.max(0, t0) / cada) * cada; s2 <= t1; s2 += cada) {
        x.fillStyle = 'rgba(255,255,255,0.12)';
        x.fillRect(Math.round(enX(s2)), 0, 1, h);
        x.fillStyle = 'rgba(255,255,255,0.45)';
        if (s2 < 60 || (w / W) * cada > 52 || s2 % (2 * cada) === 0) x.fillText(tcCorto(s2), Math.round(enX(s2)) + 3, 3); // con los minutos, en el celular no entran todos
    }
    barras(x, v.picos?.cerca, t0, t1, w, h, '#5d8f6e');
    // Las marcas, con su cartel.
    x.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
    for (const mk of marcasDeLinea()) {
        const px = Math.round(enX(mk.t));
        if (px < -200 || px > w + 200) continue;
        x.fillStyle = mk.color;
        if (mk.sola) {
            for (let y = 0; y < h; y += 6) x.fillRect(px - 1, y, 2, 3);
        } else {
            x.fillRect(px - 1, 0, 3, h);
        }
        const ancho = x.measureText(mk.texto).width + 10;
        const y = mk.que === 'p' || mk.abajo ? h - 22 : 16;
        x.fillRect(px, y, ancho, 18);
        x.fillStyle = luminancia(mk.color) > 0.5 ? '#0a0f0c' : '#fff'; // el cartel blanco de «aparece», con letras oscuras
        x.textBaseline = 'middle';
        x.fillText(mk.texto, px + 5, y + 9);
        x.textBaseline = 'top';
    }
    // El cursor, en el medio.
    x.fillStyle = '#ffd34d';
    x.fillRect(Math.round(w / 2) - 1, 0, 2, h);
    x.beginPath();
    x.moveTo(w / 2 - 6, 0);
    x.lineTo(w / 2 + 6, 0);
    x.lineTo(w / 2, 8);
    x.fill();
}

// Arriba, todo el video: tocar o arrastrar lleva el video a ese momento.
function manejarLejos(c) {
    if (!c) return;
    const tiempo = (e) => {
        const caja = c.getBoundingClientRect();
        return Math.max(0, Math.min(1, (e.clientX - caja.left) / caja.width)) * duracion();
    };
    c.onpointerdown = (e) => {
        c.setPointerCapture(e.pointerId);
        irA(tiempo(e));
        c.onpointermove = (ev) => irA(tiempo(ev));
    };
    c.onpointerup = c.onpointercancel = () => {
        c.onpointermove = null;
    };
}

// Abajo, de cerca: arrastrar mueve la cinta (el cursor queda en el medio); arrastrar una marca la corre; un toque sin
// arrastrar lleva el video ahí. Con el trackpad, de costado se mueve y pellizcando se acerca o aleja.
function manejarCerca(c) {
    if (!c) return;
    const enT = (clientX) => {
        const caja = c.getBoundingClientRect();
        return ahora() + ((clientX - caja.left) / caja.width - 0.5) * v.ventana;
    };
    const marcaEn = (clientX) => {
        const caja = c.getBoundingClientRect();
        let mejor = null, dist = 8;
        for (const mk of marcasDeLinea()) {
            const px = caja.left + ((mk.t - ahora()) / v.ventana + 0.5) * caja.width;
            if (Math.abs(px - clientX) <= dist) {
                dist = Math.abs(px - clientX);
                mejor = mk;
            }
        }
        return mejor;
    };
    c.onpointermove = (e) => {
        if (c.dataset.arrastra) return;
        c.style.cursor = marcaEn(e.clientX) ? 'ew-resize' : 'grab';
    };
    c.onpointerdown = (e) => {
        v.video?.pause();
        c.setPointerCapture(e.pointerId);
        const mk = marcaEn(e.clientX);
        const x0 = e.clientX, t0 = ahora();
        let movio = false;
        c.dataset.arrastra = '1';
        c.style.cursor = mk ? 'ew-resize' : 'grabbing';
        c.onpointermove = (ev) => {
            if (Math.abs(ev.clientX - x0) > 3) movio = true;
            if (!movio) return;
            if (mk) moverMarca(mk.que, enT(ev.clientX));
            else irA(t0 - ((ev.clientX - x0) / c.getBoundingClientRect().width) * v.ventana);
        };
        const soltar = (ev) => {
            c.onpointermove = null;
            delete c.dataset.arrastra;
            if (!movio && !mk) irA(enT(ev.clientX));
            if (mk && movio) pantalla.pintarMarcas();
            if (mk && movio) anotar();
            manejarCerca(c);
        };
        c.onpointerup = c.onpointercancel = soltar;
    };
    let pellizco = 0;
    c.onwheel = (e) => {
        e.preventDefault();
        // Pellizcar en el trackpad manda muchos eventos chiquitos: un paso de zoom cada 40 de recorrido, no uno por
        // evento (si no, salta de golpe de muy lejos a muy cerca).
        if (e.ctrlKey) {
            pellizco += e.deltaY;
            if (Math.abs(pellizco) < 40) return;
            const paso = pellizco > 0 ? 1 : -1;
            pellizco = 0;
            return acercar(paso);
        }
        const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        irA(ahora() + (d / c.getBoundingClientRect().width) * v.ventana);
    };
}

export function acercar(paso) {
    const k = Math.max(0, Math.min(VENTANAS.length - 1, VENTANAS.indexOf(v.ventana) + paso));
    v.ventana = VENTANAS[k];
    v.dibujado = '';
}

// Corre una marca, sin pasarse de lo que se puede (una respuesta, cuando su escudo ya llegó al centro y antes de que
// tenga que llegar el que sigue; la presentación, antes de que no llegue el primer club).
function moverMarca(que, t) {
    const r = ronda();
    const redondo = (x) => Math.round(x * 60) / 60;
    if (que === 'p') {
        const [min, max] = M().limitesPresentacion(r);
        v.desde = redondo(Math.max(min, Math.min(max, t)));
    } else if (String(que).startsWith('a')) {
        const k = Number(String(que).slice(1));
        const [min, max] = pantalla.limitesApareceVideo(r, k);
        const pasaban = pantalla.pasanAhora(r);
        v.aparece[k] = redondo(Math.max(min, Math.min(max, t)));
        if (k === 0) pantalla.hacerLugarEnLaPresentacion(pasaban);
    } else if (String(que).startsWith('o')) {
        const [k, j] = String(que).slice(1).split('.').map(Number);
        const [min, max] = M().limitesOtro(r, k, j);
        v.marcas[k][GR.OTROS[j]] = redondo(Math.max(min, Math.min(max, t)));
    } else if (String(que).startsWith('v')) {
        const k = Number(String(que).slice(1));
        const [min, max] = M().limitesVuelve(r, k);
        v.marcas[k].vuelve = redondo(Math.max(min, Math.min(max, t)));
    } else {
        const a = v.marcas[que];
        a.momento = redondo(Math.max(M().minimoRespuesta(r, que), Math.min(M().maximoRespuesta(r, que), t)));
        a.toque = a.momento;
    }
    v.dibujado = '';
}

function dibujarEncima() {
    const c = document.getElementById('cat-encima');
    if (!v.video || !c) return;
    const t = ahora();
    const clave = `${t}|${v.grafica}|${v.marcas.map((a) => a.momento + ':' + a.cat).join(',')}|${v.desde}|${s.presentacion.join(',')}|${JSON.stringify(v.aparece)}|${v.encuadre.escala}|${v.encuadre.posY}`;
    if (clave === v.dibujado) return;
    v.dibujado = clave;
    v.lineaDibujada = '';
    const x = c.getContext('2d');
    if (!v.grafica) return x.clearRect(0, 0, c.width, c.height);
    let r = ronda();
    // Solo hasta el escudo que va ahora (los que siguen todavía no entraron). Antes de la primera respuesta, si la
    // presentación va sola, todavía no se sabe dónde va: solo la placa. En la grilla, en cambio, están todos desde el
    // arranque, cada uno en su lugar (así se diseñó): no se corta ninguno.
    if (!M().todos) r = { ...r, items: r.items.slice(0, r.aciertos.length + 1) };
    if (r.desde == null && !r.aciertos.length) r = { ...r, ...(M().todos ? {} : { items: [] }), presentacion: [] };
    M().dibujar(x, t, r, r.aciertos, { fondo: false });
}

function pintarPlay() {
    const b = document.getElementById('cat-play');
    if (!b || !v?.video) return;
    b.innerHTML = v.video.paused ? `${iconoPlay}Reproducir` : `${iconoPausa}Pausa`;
}

function pintarEstado() {
    const caja = document.getElementById('cat-estado');
    if (!caja || !v) return;
    if (v.errorVideo) caja.innerHTML = '<span class="rojo">Este navegador no puede mostrar este video. Probá en Safari, o con una copia en H.264 (por ejemplo, exportada desde CapCut).</span>';
    else if (v.error) caja.innerHTML = `<span class="rojo">${esc(v.error)}</span>`;
    else if (v.leyendo) caja.textContent = `Leyendo el audio del video… (${pesoTexto(v.archivo.size)}${v.archivo.size > PESADO ? '; es pesado, puede tardar o no llegar' : ''}). Mientras, ya podés buscar dónde arranca.`;
    else caja.textContent = '';
    caja.hidden = !caja.textContent;
    pantalla.pintarMarcas();
}

// Los escudos que pueden pasar en la presentación: los del juego, salvo el primero. Se suman o sacan sin perder las marcas.
export function pintarPool() {
    const caja = document.getElementById('cat-pool');
    if (!caja) return;
    const r = ronda();
    const pasan = new Set(r.presentacion.slice(0, M().cuantosPasan(r)));
    caja.innerHTML = s.juego.map((n, k) => {
        const imagen = src(n);
        if (k === 0 && !M().primeroPasa) return `<span class="cat-pool-escudo primero" title="${esc(nombreDe(n))}: entra último y se queda"><img src="${imagen}" alt=""><small>al final</small></span>`;
        const esta = s.presentacion.includes(n);
        return `<button class="cat-pool-escudo${esta ? ' si' : ''}${esta && !pasan.has(imagen) ? ' sobra' : ''}" data-pool="${esc(n)}" title="${esc(nombreDe(n))}${esta && !pasan.has(imagen) ? ': no entra en el tiempo' : ''}"><img src="${imagen}" alt=""></button>`;
    }).join('');
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./categorias-base.js).
Object.assign(pantalla, { empezarVideo });
