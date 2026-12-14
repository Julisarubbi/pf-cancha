// Grande, Mediano, Chico desde el video de la cámara (en la compu, o en el celular con el video ya grabado).
// #/categorias, en dos pasos:
//   1. Se elige el tipo (clubes o selecciones), de qué carpeta salen los escudos, la placa (los colores de qué país) y
//      los escudos del juego, en el orden en que se le preguntaron al hincha; después, cuáles de esos pueden pasar en la
//      presentación (los mismos clubes del juego; el primero no, porque entra último y se queda).
//   2. Se carga el video y, mirándolo con la gráfica encima, se toca 1, 2 o 3 cuando el hincha dice la categoría de
//      cada escudo. Al terminar se guarda como ronda (con el audio del video) y se abre en la pantalla de marcar,
//      para ajustar y armar el video limpio en 4K con fondo magenta.
// Lo elegido en el paso 1 queda en el celular (pfc:categorias). El video no se guarda: solo su audio, desde un rato
// antes de la presentación hasta un rato después de la última respuesta.

import { ESCUDOS_PF } from './escudos-pf.js';
import { PALABRAS, paisesConPlaca, placaDe } from './placas.js';
import { T, seg, entraPrimero } from './motor-magenta.js';
import { dibujarCategorias, prepararCategorias, tiempos, minimoRespuesta, limitesPresentacion, cuantosPasan, ESPERA } from './categorias-video.js';
import { guardarRonda, comprimirAudio } from './rondas.js';

const CLAVE = 'pfc:categorias';
const MARGEN = 6; // segundos de audio que se guardan antes de la presentación y después de la última respuesta
const PESADO = 1.5e9; // desde acá, puede que el navegador no llegue a leerle el audio al video

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const iconoPlay = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>';
const iconoPausa = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
const seg1 = (s) => `${(Math.round(s * 10) / 10).toLocaleString('es-AR')} s`;
const reloj = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const pesoTexto = (b) => (b >= 1e9 ? `${(b / 1e9).toLocaleString('es-AR', { maximumFractionDigits: 1 })} GB` : `${Math.round(b / 1e6)} MB`);

// «SAN JOSÉ ORURO» → «San José Oruro».
const CHICAS = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'el']);
export const lindo = (n) => n.toLocaleLowerCase('es').split(' ').map((w, i) => (i && CHICAS.has(w) ? w : w.charAt(0).toLocaleUpperCase('es') + w.slice(1))).join(' ');
const srcDe = (carpeta, nombre) => encodeURI(`escudos-pf/${carpeta}/${nombre}.webp`);
const TIPOS = [['clubes', 'Clubes'], ['selecciones', 'Selecciones']];

function leer() {
    let e = null;
    try {
        e = JSON.parse(localStorage.getItem(CLAVE) || 'null');
    } catch {
        /* queda lo de siempre */
    }
    const carpetas = Object.keys(ESCUDOS_PF);
    const base = { tipo: 'clubes', carpeta: carpetas.includes('Bolivia') ? 'Bolivia' : carpetas[0], pais: 'Bolivia', juego: [], presentacion: [], presElegida: false };
    e = { ...base, ...(e && typeof e === 'object' ? e : {}) };
    if (!ESCUDOS_PF[e.carpeta]) Object.assign(e, { carpeta: base.carpeta, juego: [], presentacion: [], presElegida: false });
    e.presElegida = e.presElegida === true;
    const hay = new Set(ESCUDOS_PF[e.carpeta]);
    e.juego = (Array.isArray(e.juego) ? e.juego : []).filter((n) => hay.has(n));
    e.presentacion = (Array.isArray(e.presentacion) ? e.presentacion : []).filter((n) => e.juego.indexOf(n) > 0);
    if (!paisesConPlaca().includes(e.pais)) e.pais = 'Argentina';
    if (!PALABRAS[e.tipo] || !TIPOS.some(([t]) => t === e.tipo)) e.tipo = 'clubes';
    return e;
}
function guardar() {
    try {
        localStorage.setItem(CLAVE, JSON.stringify({ tipo: s.tipo, carpeta: s.carpeta, pais: s.pais, juego: s.juego, presentacion: s.presentacion, presElegida: s.presElegida }));
    } catch {
        /* sin lugar: se pierde al salir, nada más */
    }
}

// Cuánto dura la presentación con n escudos (hasta que el primero del juego llega al centro).
const largoPresentacion = (n) => seg(Math.max(0, entraPrimero(n)) + T.mover);

let s = null; // lo elegido (paso 1)
let v = null; // el paso 2: el video, su audio y las marcas
let app = null;

export function salirDeCategorias() {
    if (!v) return;
    cancelAnimationFrame(v.cuadro);
    removeEventListener('keydown', teclas);
    removeEventListener('resize', acomodarEncima);
    try {
        v.video?.pause();
    } catch {
        /* ya no está */
    }
    if (v.url) URL.revokeObjectURL(v.url);
    v = null;
}

export function pantallaCategorias(a) {
    salirDeCategorias();
    app = a;
    s = { ...leer(), modo: 'juego' };
    pintarElegir();
}

// ---------- Paso 1 y 2: los escudos ----------
// De a una pregunta: primero qué clubes se le preguntaron (en orden), después cuáles pasan en la presentación.
function pintarElegir() {
    const nombres = ESCUDOS_PF[s.carpeta] ?? [];
    const placa = placaDe(s.pais);
    const palabras = PALABRAS[s.tipo];
    const paso2 = s.modo === 'presentacion';
    // Paso 1: todos los de la carpeta. Paso 2: solo los del juego, en su orden (el primero, apagado: entra último y se queda).
    const tarjetas = (paso2 ? s.juego : nombres).map((n) => {
        const k = s.juego.indexOf(n);
        const p = s.presentacion.indexOf(n);
        const marca = paso2 ? (k > 0 && p >= 0 ? '<span class="cat-numero pres">✓</span>' : '') : k >= 0 ? `<span class="cat-numero">${k + 1}</span>` : '';
        const clase = paso2 ? (k === 0 ? ' apagado' : p >= 0 ? ' pres' : '') : k >= 0 ? ' juego' : '';
        const nota = paso2 && k === 0 ? 'entra último y se queda' : '';
        return `<button class="cat-escudo${clase}" data-escudo="${esc(n)}">
  <img src="${srcDe(s.carpeta, n)}" alt="" loading="lazy">${marca}<small>${paso2 ? `${k + 1}. ` : ''}${esc(lindo(n))}${nota ? `<br><i>${nota}</i>` : ''}</small>
</button>`;
    }).join('');
    const enJuego = s.juego.map((n, k) => `<span>${k + 1}. ${esc(lindo(n))}</span>`).join('');
    const libres = s.juego.slice(1).filter((n) => !s.presentacion.includes(n)).length;
    const titulo = palabras.map((p) => p.charAt(0) + p.slice(1).toLowerCase()).join(', ');
    app.onclick = tocarElegir;
    app.innerHTML = paso2 ? `
<section class="pagina cat-pagina">
  <div class="arriba"><button class="volver" data-paso="juego">${flecha} Los clubes</button><p class="marca">PF CANCHA</p></div>
  <p class="paso">${esc(titulo.toUpperCase())} · PASO 2 DE 3</p>
  <h1 class="titulo">¿Qué escudos pueden pasar en la presentación?</h1>
  <p class="bajada">La presentación es la intro: antes de arrancar, pasan rápido los clubes del juego, de derecha a izquierda, medio segundo cada uno, y después cada uno vuelve a aparecer cuando le toca. El último en entrar es tu primer club (${esc(lindo(s.juego[0] ?? ''))}), que se queda en el centro. No hace falta saber cuánto dura: pasan los que entren en el tiempo que hay, en este orden, y los que sobran no salen. Los marcados con ✓ pueden pasar: tocá los que no quieras.</p>
  <div class="acciones"><button data-todos${libres ? '' : ' disabled'}>Que pasen todos${libres ? ` (+${libres})` : ''}</button><button data-mezclar${s.presentacion.length > 1 ? '' : ' disabled'}>Mezclar el orden</button><button data-ninguno${s.presentacion.length ? '' : ' disabled'}>Que no pase ninguno</button></div>
  <div class="cat-escudos">${tarjetas}</div>
</section>
<div class="barra-abajo"><div class="barra-tanda">
  <p class="cat-resumen">${s.presentacion.length ? `<b>${s.presentacion.length}</b> ${s.presentacion.length === 1 ? 'escudo' : 'escudos'} para la presentación, y ${esc(lindo(s.juego[0] ?? ''))} al final: alcanzan para hasta ${seg1(largoPresentacion(s.presentacion.length))}.` : `Sin presentación: ${esc(lindo(s.juego[0] ?? ''))} entra solo.`}</p>
  <div class="barra-fila">
    <p class="contador"><b>3</b><br>el video</p>
    <button class="boton" data-cargar>Siguiente: cargar el video</button>
  </div>
  <input type="file" id="cat-archivo" accept="video/*,audio/*" hidden>
</div></div>` : `
<section class="pagina cat-pagina">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="marca">PF CANCHA</p></div>
  <p class="paso">${esc(titulo.toUpperCase())} · PASO 1 DE 3</p>
  <h1 class="titulo">¿Qué clubes le preguntaste?</h1>
  <p class="bajada">Tocalos en el orden en que se los preguntaste al hincha: el 1 es el primero que aparece. Tocando uno elegido, sale. Después elegís la presentación y cargás el video de la cámara.</p>
  ${s.juego.length || s.presentacion.length ? '<div class="acciones"><button data-cero>Empezar de cero (sacar todos los elegidos)</button></div>' : ''}
  <div class="cat-opciones">
    <label class="cat-campo"><span>Tipo</span><span class="filtros">${TIPOS.map(([t, txt]) => `<button class="chip${s.tipo === t ? ' activo' : ''}" data-tipo="${t}">${txt}</button>`).join('')}</span></label>
    <label class="cat-campo"><span>Escudos de</span><select id="cat-carpeta">${Object.keys(ESCUDOS_PF).map((c) => `<option${c === s.carpeta ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
    <label class="cat-campo"><span>Colores de la placa</span><span class="cat-placa-elegir"><select id="cat-pais">${paisesConPlaca().map((p) => `<option${p === s.pais ? ' selected' : ''}>${esc(p)}</option>`).join('')}</select><span class="cat-mini" aria-hidden="true">${placa.franjas.map((f) => `<i style="background:${f}"></i>`).join('')}</span></span></label>
  </div>
  <div class="cat-escudos">${tarjetas}</div>
</section>
<div class="barra-abajo"><div class="barra-tanda">
  <p class="cat-resumen">${s.juego.length ? enJuego : 'Tocá el primer club que le preguntaste.'}</p>
  <div class="barra-fila">
    <p class="contador"><b>${s.juego.length}</b><br>${s.juego.length === 1 ? 'club' : 'clubes'}</p>
    <button class="boton${s.juego.length ? '' : ' apagado'}" data-paso="presentacion">Siguiente: la presentación</button>
  </div>
</div></div>`;
    const carpeta = document.getElementById('cat-carpeta');
    if (carpeta) carpeta.onchange = (e) => {
        s.carpeta = e.target.value;
        s.juego = [];
        s.presentacion = [];
        s.presElegida = false;
        if (paisesConPlaca().includes(s.carpeta)) s.pais = s.carpeta;
        if (s.carpeta === 'Selecciones') s.tipo = 'selecciones';
        else if (s.tipo === 'selecciones') s.tipo = 'clubes';
        if (s.carpeta === 'MLS') s.pais = 'MLS';
        guardar();
        pintarElegir();
    };
    const pais = document.getElementById('cat-pais');
    if (pais) pais.onchange = (e) => {
        s.pais = e.target.value;
        guardar();
        pintarElegir();
    };
    const archivo = document.getElementById('cat-archivo');
    if (archivo) archivo.onchange = (e) => {
        const elegido = e.target.files?.[0];
        e.target.value = '';
        if (elegido) empezarVideo(elegido);
    };
}

function repintar(arriba = false) {
    const y = window.scrollY;
    guardar();
    pintarElegir();
    window.scrollTo(0, arriba ? 0 : y);
}

function tocarElegir(e) {
    const escudo = e.target.closest('[data-escudo]')?.dataset.escudo;
    const tipo = e.target.closest('[data-tipo]')?.dataset.tipo;
    const paso = e.target.closest('[data-paso]')?.dataset.paso;
    if (escudo) {
        if (s.modo === 'juego') {
            const k = s.juego.indexOf(escudo);
            if (k >= 0) s.juego.splice(k, 1);
            else s.juego.push(escudo);
            // En la presentación, solo los del juego, y no el primero (que entra último y se queda).
            s.presentacion = s.presentacion.filter((n) => s.juego.indexOf(n) > 0);
        } else {
            if (s.juego.indexOf(escudo) <= 0) return;
            const k = s.presentacion.indexOf(escudo);
            if (k >= 0) s.presentacion.splice(k, 1);
            else s.presentacion.push(escudo);
        }
    } else if (tipo) {
        s.tipo = tipo;
    } else if (paso) {
        if (paso === 'presentacion' && !s.juego.length) return;
        s.modo = paso;
        // La primera vez, pasan todos los demás (se sacan los que no van).
        if (paso === 'presentacion' && !s.presElegida) {
            s.presentacion = s.juego.slice(1);
            s.presElegida = true;
        }
        return repintar(true);
    } else if (e.target.closest('[data-cero]')) {
        s.juego = [];
        s.presentacion = [];
        s.presElegida = false;
    } else if (e.target.closest('[data-todos]')) {
        s.presentacion.push(...s.juego.slice(1).filter((n) => !s.presentacion.includes(n)));
    } else if (e.target.closest('[data-mezclar]')) {
        for (let i = s.presentacion.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [s.presentacion[i], s.presentacion[j]] = [s.presentacion[j], s.presentacion[i]];
        }
    } else if (e.target.closest('[data-ninguno]')) {
        s.presentacion = [];
    } else if (e.target.closest('[data-cargar]')) {
        document.getElementById('cat-archivo').click();
        return;
    } else {
        return;
    }
    repintar();
}

// La ronda tal como va (con las marcas hechas hasta ahora).
function ronda() {
    return {
        juego: 'categorias',
        tipo: s.tipo,
        pais: s.pais,
        items: s.juego.map((n, k) => ({ id: `e${k}`, nombre: lindo(n), src: srcDe(s.carpeta, n) })),
        presentacion: s.presentacion.map((n) => srcDe(s.carpeta, n)),
        desde: v?.desde ?? null,
        aciertos: v?.marcas ?? []
    };
}

// ---------- Paso 2: el video ----------
async function empezarVideo(archivo) {
    salirDeCategorias();
    v = { archivo, url: URL.createObjectURL(archivo), marcas: [], desde: null, audio: null, leyendo: true, error: '', grafica: true, cuadro: 0, dibujado: '' };
    pintarVideo();
    const r = ronda();
    prepararCategorias(r).then(() => v && (v.dibujado = '')).catch(() => {});
    const yo = v;
    try {
        const audio = await leerAudio(archivo);
        if (v !== yo) return;
        v.audio = audio;
    } catch {
        if (v !== yo) return;
        v.error = `No se pudo leer el audio de este archivo${archivo.size > PESADO ? ` (pesa ${pesoTexto(archivo.size)})` : ''}. Probá con una copia más liviana del mismo video (por ejemplo, exportada en 720p) o solo con su audio: se sincroniza igual en CapCut.`;
    }
    v.leyendo = false;
    pintarEstado();
}

// El audio del archivo, en una sola pista y a 24 000 muestras por segundo.
async function leerAudio(archivo) {
    const datos = await archivo.arrayBuffer();
    const ac = new OfflineAudioContext(1, 1, 24000);
    const buf = await ac.decodeAudioData(datos);
    const n = buf.length;
    const muestras = new Float32Array(n);
    for (let c = 0; c < buf.numberOfChannels; c++) {
        const canal = buf.getChannelData(c);
        for (let k = 0; k < n; k++) muestras[k] += canal[k] / buf.numberOfChannels;
    }
    return { frecuencia: buf.sampleRate, muestras };
}

function pintarVideo() {
    const palabras = PALABRAS[s.tipo];
    const placa = placaDe(s.pais);
    app.onclick = tocarVideo;
    app.innerHTML = `
<section class="pagina cat-marcar">
  <div class="arriba"><button class="volver" data-volver>${flecha} Escudos</button><p class="marca">PF CANCHA</p></div>
  <div class="cat-cuerpo">
    <div class="cat-izq">
      <div class="cat-pantalla" id="cat-pantalla">
        <video id="cat-video" playsinline preload="auto"></video>
        <canvas id="cat-encima" width="540" height="960"></canvas>
      </div>
    </div>
    <div class="cat-der">
      <p class="paso">PASO 3 DE 3 · EL VIDEO</p>
      <h1 class="titulo">Marcá mirando el video</h1>
      <p class="cat-archivo-nombre">${esc(v.archivo.name)} · ${pesoTexto(v.archivo.size)}</p>
      <p class="ronda-nota" id="cat-estado"></p>
      <div class="cat-tiempo"><input type="range" id="cat-barra" min="0" max="1" step="0.01" value="0" aria-label="Dónde está el video"><span id="cat-reloj">0:00</span></div>
      <div class="ronda-ajuste">
        <button class="ronda-chico" data-saltar="-5">−5 s</button>
        <button class="ronda-chico fuerte" data-accion="play" id="cat-play">${iconoPlay}Reproducir</button>
        <button class="ronda-chico" data-saltar="5">+5 s</button>
      </div>
      <div class="cat-seccion">
        <h2><span>1</span>¿Cuándo empiezan a pasar los escudos?</h2>
        <p class="ronda-nota" id="cat-pres"></p>
        <div class="cat-dos">
          <button class="ronda-chico" data-accion="presentacion">Acá arrancan <kbd>P</kbd></button>
          <button class="ronda-chico" data-accion="sola" id="cat-sola">Que vayan solos</button>
        </div>
      </div>
      <div class="cat-seccion">
        <h2><span>2</span>Tocá la categoría cada vez que el hincha la dice</h2>
        <div class="cat-ahora" id="cat-ahora"></div>
        <div class="cat-botones">${palabras.map((p, k) => `<button class="cat-categoria" data-cat="${k}" style="--club:${placa.franjas[k].toUpperCase() === '#FFFFFF' ? '#BBBBBB' : placa.franjas[k]}"><kbd>${k + 1}</kbd>${esc(p)}</button>`).join('')}</div>
        <div class="cat-dos">
          <button class="ronda-chico" data-accion="deshacer">Deshacer la última <kbd>⌫</kbd></button>
          <button class="ronda-chico" data-accion="grafica" id="cat-grafica"></button>
        </div>
        <div class="ronda-aciertos" id="cat-marcas"></div>
      </div>
      <div class="cat-seccion">
        <h2><span>3</span>Guardá y armá el video</h2>
        <button class="boton" data-accion="guardar" id="cat-guardar">GUARDAR Y AJUSTAR</button>
        <p class="ronda-nota">Se abre la ronda: si algo quedó corrido lo corregís ahí, y tocás ARMAR VIDEO.</p>
      </div>
      <p class="ronda-teclas">Teclado: <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> cuando dice la categoría · <kbd>⌫</kbd> deshacer · <kbd>Espacio</kbd> reproducir o pausar · <kbd>←</kbd> <kbd>→</kbd> 5 s (con <kbd>Mayús</kbd>, 1 s) · <kbd>P</kbd> la presentación arranca acá · <kbd>G</kbd> ver u ocultar la gráfica.</p>
    </div>
  </div>
</section>`;
    const video = document.getElementById('cat-video');
    v.video = video;
    video.src = v.url;
    video.onloadedmetadata = () => {
        document.getElementById('cat-barra').max = String(video.duration || 1);
        acomodarEncima();
        pintarEstado();
    };
    video.onerror = () => {
        v.errorVideo = true;
        pintarEstado();
    };
    video.onplay = video.onpause = () => pintarPlay();
    document.getElementById('cat-barra').oninput = (e) => {
        video.currentTime = Number(e.target.value);
    };
    addEventListener('keydown', teclas);
    addEventListener('resize', acomodarEncima);
    pintarEstado();
    pintarMarcas();
    pintarPlay();
    const vuelta = () => {
        if (!v) return;
        dibujarEncima();
        v.cuadro = requestAnimationFrame(vuelta);
    };
    v.cuadro = requestAnimationFrame(vuelta);
}

// La gráfica va en un cuadro de 9 × 16 encima del video (el video lo llena, como en CapCut).
function acomodarEncima() {
    if (!v) return;
    v.dibujado = '';
}

function dibujarEncima() {
    const video = v.video;
    const c = document.getElementById('cat-encima');
    if (!video || !c) return;
    const t = video.currentTime || 0;
    const barra = document.getElementById('cat-barra');
    if (barra && document.activeElement !== barra) barra.value = String(t);
    const relojito = document.getElementById('cat-reloj');
    if (relojito) relojito.textContent = `${reloj(t)}${video.duration ? ` / ${reloj(video.duration)}` : ''}`;
    const clave = `${t}|${v.grafica}|${v.marcas.length}|${v.desde}`;
    if (clave === v.dibujado) return;
    v.dibujado = clave;
    const x = c.getContext('2d');
    if (!v.grafica) return x.clearRect(0, 0, c.width, c.height);
    let r = ronda();
    // Solo hasta el escudo que va ahora (los que siguen todavía no entraron). Antes de la primera respuesta, si la
    // presentación va sola, todavía no se sabe dónde va: solo la placa.
    r = { ...r, items: r.items.slice(0, r.aciertos.length + 1) };
    if (r.desde == null && !r.aciertos.length) r = { ...r, items: [], presentacion: [] };
    dibujarCategorias(x, t, r, r.aciertos, { fondo: false });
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
    else caja.textContent = 'Audio leído. Reproducí el video y tocá la categoría cada vez que el hincha la dice.';
    pintarMarcas();
}

function pintarMarcas() {
    if (!v) return;
    const r = ronda();
    const n = r.items.length;
    const k = v.marcas.length;
    const ahora = document.getElementById('cat-ahora');
    if (ahora) {
        ahora.innerHTML = k < n
            ? `<img src="${r.items[k].src}" alt=""><span><small>${k + 1} DE ${n} · AHORA VA</small><b>${esc(r.items[k].nombre)}</b></span>`
            : `<span><small>LISTO</small><b>Los ${n} ubicados</b></span>`;
    }
    const palabras = PALABRAS[s.tipo];
    const placa = placaDe(s.pais);
    const caja = document.getElementById('cat-marcas');
    if (caja) {
        caja.innerHTML = v.marcas.map((a) => {
            const color = placa.franjas[a.cat].toUpperCase() === '#FFFFFF' ? '#BBBBBB' : placa.franjas[a.cat];
            return `<button class="ronda-acierto" data-ir="${a.momento}" style="--club:${color}"><b>${esc(r.items[a.i].nombre)}</b><small>${esc(palabras[a.cat])} · ${seg1(a.momento)}</small></button>`;
        }).join('');
    }
    const pres = document.getElementById('cat-pres');
    if (pres) {
        const pasan = cuantosPasan(r), total = r.presentacion.length;
        const cuantos = total ? (pasan === total ? `pasan los ${total}` : `pasan ${pasan} de los ${total} (los que entran en el tiempo)`) : 'no hay escudos para la presentación';
        const primero = r.items[0]?.nombre ?? 'el primer club';
        pres.textContent = !r.aciertos.length
            ? (v.desde == null
                ? `Ahora van solos: van a pasar justo antes de la primera respuesta y ${primero} va a quedar en el centro ${seg1(ESPERA)} antes de que el hincha conteste. Si querés que empiecen en otro momento, llevá el video hasta ahí y tocá «Acá arrancan».`
                : `Empiezan a pasar a los ${seg1(v.desde)} del video. Cuántos pasan depende de cuándo conteste el hincha la primera: van los que entren.`)
            : v.desde == null
                ? `Van solos: ${cuantos} y ${primero} queda en el centro a los ${seg1(tiempos(r).llega[0])}, ${seg1(ESPERA)} antes de que el hincha conteste. Si querés que empiecen en otro momento, llevá el video hasta ahí y tocá «Acá arrancan».`
                : `Empiezan a pasar a los ${seg1(v.desde)} del video: ${cuantos} y ${primero} queda en el centro a los ${seg1(tiempos(r).llega[0])}.`;
    }
    const sola = document.getElementById('cat-sola');
    if (sola) sola.disabled = v.desde == null;
    document.querySelectorAll('.cat-categoria').forEach((b) => (b.disabled = k >= n));
    const g = document.getElementById('cat-guardar');
    if (g) {
        g.disabled = !k || !v.audio;
        g.textContent = k && k < n ? `GUARDAR ${k === 1 ? 'EL PRIMERO' : `LOS ${k}`} Y AJUSTAR` : 'GUARDAR Y AJUSTAR';
    }
    const gr = document.getElementById('cat-grafica');
    if (gr) gr.textContent = v.grafica ? 'Ocultar gráfica' : 'Ver gráfica';
}

function marcar(cat) {
    const r = ronda();
    const k = v.marcas.length;
    if (k >= r.items.length) return;
    const t = v.video?.currentTime ?? 0;
    const momento = Math.round(Math.max(minimoRespuesta(r, k), t) * 100) / 100;
    v.marcas.push({ i: k, cat, toque: momento, momento, movido: false });
    const b = document.querySelector(`.cat-categoria[data-cat="${cat}"]`);
    if (b) {
        b.classList.remove('toco');
        void b.offsetWidth;
        b.classList.add('toco');
    }
    pintarMarcas();
}

function deshacer() {
    if (!v.marcas.length) return;
    v.marcas.pop();
    pintarMarcas();
}

function presentacionAca() {
    const t = Math.round((v.video?.currentTime ?? 0) * 100) / 100;
    v.desde = t;
    const [min, max] = limitesPresentacion(ronda());
    v.desde = Math.max(min, Math.min(max, t));
    pintarMarcas();
}

function saltar(d) {
    const video = v?.video;
    if (!video || !video.duration) return;
    video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + d));
}

function alternar() {
    const video = v?.video;
    if (!video) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
}

function tocarVideo(e) {
    if (!v) return;
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    const cat = e.target.closest('[data-cat]')?.dataset.cat;
    const salto = e.target.closest('[data-saltar]')?.dataset.saltar;
    const ir = e.target.closest('[data-ir]')?.dataset.ir;
    e.target.closest('button')?.blur(); // que Espacio no vuelva a tocar el último botón
    if (e.target.closest('[data-volver]')) {
        if (v.marcas.length && !confirm('¿Volver a los escudos? Se pierden las marcas de este video.')) return;
        salirDeCategorias();
        return pintarElegir();
    }
    if (cat !== undefined) marcar(Number(cat));
    else if (salto) saltar(Number(salto));
    else if (ir !== undefined && v.video) v.video.currentTime = Math.max(0, Number(ir) - 2);
    else if (accion === 'play') alternar();
    else if (accion === 'deshacer') deshacer();
    else if (accion === 'presentacion') presentacionAca();
    else if (accion === 'sola') {
        v.desde = null;
        pintarMarcas();
    }
    else if (accion === 'grafica') {
        v.grafica = !v.grafica;
        pintarMarcas();
    } else if (accion === 'guardar') guardarYAjustar();
}

function teclas(e) {
    if (!v || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest?.('input:not([type="range"]), textarea, select')) return;
    const n = PALABRAS[s.tipo].length;
    if (/^[1-9]$/.test(e.key) && Number(e.key) <= n) {
        e.preventDefault();
        marcar(Number(e.key) - 1);
    } else if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        deshacer();
    } else if (e.key === ' ') {
        e.preventDefault();
        alternar();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        saltar((e.shiftKey ? 1 : 5) * (e.key === 'ArrowLeft' ? -1 : 1));
    } else if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        presentacionAca();
    } else if (e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        v.grafica = !v.grafica;
        pintarMarcas();
    }
}

// Guarda la ronda con el audio del video (desde un rato antes de la presentación hasta un rato después de la última
// respuesta) y la abre en la pantalla de marcar.
async function guardarYAjustar() {
    if (!v?.audio || !v.marcas.length) return;
    v.video?.pause();
    const completa = ronda();
    const k = v.marcas.length;
    const r = { ...completa, items: completa.items.slice(0, k) };
    const ti = tiempos(r);
    const ultimo = Math.max(...r.aciertos.map((a) => a.momento));
    const { frecuencia, muestras } = v.audio;
    const desde = Math.max(0, Math.floor(Math.min(ti.desde, r.aciertos[0].momento) - MARGEN));
    const hasta = Math.min(muestras.length / frecuencia, ultimo + MARGEN);
    const audio = comprimirAudio({ muestras: muestras.subarray(Math.round(desde * frecuencia), Math.round(hasta * frecuencia)), frecuencia, desde });
    const fecha = Date.now();
    const guardada = {
        ...r,
        id: `categorias-${fecha}`,
        fecha,
        nombre: s.carpeta === 'Selecciones' ? 'Selecciones' : s.carpeta,
        origen: 'video',
        archivo: v.archivo.name,
        pista: null,
        fin: ultimo,
        eventos: [],
        video: false
    };
    const boton = document.getElementById('cat-guardar');
    if (boton) {
        boton.disabled = true;
        boton.textContent = 'GUARDANDO…';
    }
    try {
        await guardarRonda(guardada, audio);
    } catch {
        if (boton) {
            boton.disabled = false;
            boton.textContent = 'GUARDAR Y AJUSTAR';
        }
        const caja = document.getElementById('cat-estado');
        if (caja) caja.innerHTML = '<span class="rojo">No se pudo guardar la ronda en este navegador (¿falta lugar?).</span>';
        return;
    }
    salirDeCategorias();
    location.hash = `#/rondas/${encodeURIComponent(guardada.id)}`;
}
