// «Con el video de la cámara» (PF, 22/12/2026): la gráfica ya puesta encima de lo que grabó la cámara, para ver cómo
// queda y sacar el video terminado sin pasar por CapCut. Se entra desde la pestaña Video de cada ronda.
//   1. Se elige el video de la cámara. No se guarda: pesa mucho y ya está en Fotos. Se acuerda de dónde va cada cosa.
//   2. Se ubica solo, comparando su sonido con el de la ronda (js/sincronizar.js). Si no puede, o para afinar, a mano.
//   3. Se corta, como en CapCut (PF, 23/12/2026): se divide donde está el cursor y se saca el pedazo que sobra. La gráfica y
//      los efectos siguen al corte, porque van con el segundo de la cámara. Las cuentas, en js/camara-cortes.js.
//      ↑ y ↓ van al corte anterior y al siguiente.
//   4. Se acomodan la gráfica y la cámara (con su escala, en cada pedazo) arrastrándolas, y se eligen los efectos y la calidad.
//      Y, si hacen falta, los subtítulos (js/subtitulos.js), al comienzo o en cualquier parte: la frase se escribe y se reparte sola.
//   5. ARMAR EL VIDEO (js/camara.js): cada cuadro de la cámara con el suyo de la gráfica.
// Lo que se ve es la cámara en un <video> y, arriba, un lienzo con la gráfica: la dibuja el motor de cada formato, el mismo
// que arma el video de siempre.
// Ruta: #/rondas/<id>/camara

import { htmlVelocidad, ponerVelocidad, cambiarVelocidad, velocidad } from './velocidad.js';
import { leerRonda, leerAudio, cambiarRonda, dejarPendiente, sinPendiente, audioComoNumeros, guardarFoto, borrarFoto, fotosQueEmpiezan } from './rondas.js';
import { rondaEnOtroTiempo, juegoDe, tituloDe, camposRetoques, valorRetoque, ponerRetoque } from './juegos-ronda.js';
import { htmlNombres, duracionDeRonda, eventosDelVideo, escalado, inicioDe, sello, textoFalta, recordarEncuadre } from './rondas-pantalla.js';
import { sincronizar } from './sincronizar.js';
import { abrirCamara, armarSobreCamara, cambiarSonido, sonidoParaSincronizar, a8000, pesoPorSegundo, camaraDe, recordarCamara, ultimaCamara, MOTIVO } from './camara.js';
import * as CO from './camara-cortes.js';
import { cuadrosDe, cuadrosDeRonda } from './cuadros.js';
import { campoDeVideo, soltarVideo, htmlMarco, videoRecordado, abrirRecordado, recuerdaVideos, enCompu } from './elegir-video.js';
import { dondeSeMarco, seguirMarcando } from './cargar-video.js';
import { archivoDePista, muestrasDePista, muestrasDeSonido, puedeCompartir, compartirArchivo, bajarArchivo, soloEnviar } from './sonidos.js';
import { modoParaSonar } from './limpio.js';
import { correctorDeColor, COMO_CAPCUT, enMac } from './color-camara.js';
import * as SU from './subtitulos.js';

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const iconoPlay = '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>';
const iconoPausa = '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor"/></svg>';
const iconoCuadro = (d) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
const iconoAmpliar = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
const iconoCerrar = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const iconoSubeBaja = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18M7 8l5-5 5 5M7 16l5 5 5-5"/></svg>';
const iconoSalto = (d) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d < 0 ? 'M5 5v14M20 12H10M14 7.5L9.5 12l4.5 4.5' : 'M19 5v14M4 12h10M10 7.5l4.5 4.5-4.5 4.5'}"/></svg>`;
const trazoChico = (d) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const iconoTijera = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18" stroke-dasharray="3 3.5"/><path d="M8 8l-4 4 4 4M16 8l4 4-4 4"/></svg>';
const iconoLado = (derecha) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${derecha ? '' : ' style="transform:scaleX(-1)"'}><path d="M8 4v16"/><path d="M12 8h8v8h-8z" stroke-dasharray="2.5 3"/></svg>`;
const iconoEmpieza = trazoChico('<path d="M8 5H4.5v14H8"/><path d="M11 8l7.5 4-7.5 4z" fill="currentColor"/>');
const iconoTermina = trazoChico('<path d="M16 5h3.5v14H16"/><path d="M5.5 8.5h7v7h-7z" fill="currentColor"/>');
const iconoTodo = trazoChico('<path d="M3.5 5v14M20.5 5v14M7.5 12h9M10 9l-3 3 3 3M14 9l3 3-3 3"/>');
const iconoSacar = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/></svg>';
const iconoJuntar = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h7M7 8.5l3.5 3.5L7 15.5M21 12h-7M17 8.5L13.5 12l3.5 3.5"/></svg>';
const iconoDeshacer = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4L4 8l4 4"/><path d="M4 8h10a6 6 0 0 1 0 12h-3"/></svg>';
const iconoRehacer = iconoDeshacer.replace('<svg ', '<svg style="transform:scaleX(-1)" ');
const iconoCopiar = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15.5V6.5A2.5 2.5 0 0 1 7.5 4H15.5"/></svg>';
const iconoPegar = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5H6.5A1.5 1.5 0 0 0 5 6.5v12A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-12A1.5 1.5 0 0 0 17.5 5H16"/><rect x="8.5" y="3" width="7" height="4" rx="1.2"/><path d="M12 10.5v6M9.5 14l2.5 2.5 2.5-2.5"/></svg>';
const iconoFlecha = (giro) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="transform:rotate(${giro}deg)"><path d="M4 12h15M13 6l6 6-6 6"/></svg>`;
const iconoCentro = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/></svg>';
const iconoGuias = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17"/></svg>';
const rombo = (lleno) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="${lleno ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9 9-9 9-9-9z"/></svg>`;
const entre = (x, a, b) => Math.max(a, Math.min(b, x));
const minutos = (t) => {
    const d = Math.round(Math.max(0, t) * 10);
    return `${Math.floor(d / 600)}:${String(Math.floor((d % 600) / 10)).padStart(2, '0')},${d % 10}`;
};
const pesoDe = (bytes) => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1).replace('.', ',')} GB` : `${Math.max(1, Math.round(bytes / 1e6))} MB`);
const SEGURO = 0.5; // de 0 a 1, lo parecido que tiene que ser el sonido para darlo por ubicado
const ENTERO_HASTA = 180; // un video más corto que esto sale entero; uno largo, solo la parte de la ronda
const EFECTOS = [['no', 'Sin efectos', 0], ['bajos', 'Más bajos', 0.5], ['si', 'Normales', 1]];
const VOLUMEN_MAX = 2; // el doble de como se grabó
// Los juegos con tablero (falta, carrera, campeones…) no tienen tamaño ni altura propios: van en un cuadro sobre la cámara,
// abajo, para no taparle la cara al hincha. Se acuerda del último lugar que se usó.
const CLAVE_TABLERO = 'pfc:camara:tablero', CLAVE_TEXTO = 'pfc:camara:texto'; // el del texto: { tam, y, frases: { <juego>: [...] } }
const NOMBRES = { abierto: 'Abierto', cerca: 'Cerca' };
const CLAVE_ATRIBUTOS = 'pfc:camara:atributos', CLAVE_GUIAS = 'pfc:camara:guias', CLAVE_RAYA = 'pfc:camara:linea', CLAVE_COSTADOS = 'pfc:camara:costados', CLAVE_LOGO = 'pfc:camara:logo', CLAVE_VOLUMEN = 'pfc:camara:volumen', CLAVE_COLOR = 'pfc:camara:color', CLAVE_CALIDAD = 'pfc:camara:calidad';
// Qué se estaba armando (por si el celular cerró la página en el medio) y dónde quedó el cursor de cada ronda (para volver ahí al recargar).
const CLAVE_ARMANDO = 'pfc:camara:armando', CLAVE_CURSOR = 'pfc:camara:cursor';
const borrarClave = (clave) => {
    try {
        localStorage.removeItem(clave);
    } catch {
        /* no se puede tocar lo guardado: no pasa nada */
    }
};
const leerClave = (clave) => {
    try {
        return JSON.parse(localStorage.getItem(clave) ?? 'null');
    } catch {
        return null;
    }
};
const guardarClave = (clave, v) => {
    try {
        localStorage.setItem(clave, JSON.stringify(v));
    } catch {
        /* sin lugar: vale mientras esté abierta */
    }
};

let s = null;

export function salirDeCamara() {
    if (!s) return;
    recordarCursor();
    if (s.armando) borrarClave(CLAVE_ARMANDO); // se fue a propósito: no es que se cortó
    s.cortado = true; // si estaba armando, se corta
    cancelAnimationFrame(s.vuelta);
    clearTimeout(s.guardarLuego);
    if (s.guardarLuego) guardar();
    callar();
    s.ac?.close?.().catch(() => {});
    for (const v of [s.video, s.otro]) if (v) {
        v.pause();
        v.removeAttribute('src');
        v.load();
    }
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
    Object.assign(s, { logo: '', logoTam: 1, logoAviso: '', raya: leerRaya(), costados: !leerClave(CLAVE_COSTADOS)?.no });
    const lista = juego.preparar(ronda);
    const archivo = camaraDe(id) ?? (await elDeAntes());
    if (s !== yo) return;
    if (archivo) elegir(archivo);
    else pintarElegir();
    leerLogos().catch(() => {});
    await lista;
    if (s !== yo) return;
    s.preparada = true;
    pintarVista();
    dibujar();
    for (const tipo of new Set(eventosDelVideo(ronda).map((e) => e.tipo))) muestrasDeSonido(tipo).then((x) => (yo.sonidos[tipo] = x)).catch(() => {});
}

// «Corregir las marcas»: la pantalla donde se marcó, con el video y las marcas puestas; al volver, los cortes siguen.
// En la pantalla de cortar va todo en un renglón, con ARMAR a la derecha.
const cabeza = (corta = false, marcas = dondeSeMarco(s.id)) => {
    const volver = `<a class="volver" href="#/rondas/${encodeURIComponent(s.id)}">${flecha} La ronda</a>`;
    const titulo = `<div class="cam-cabeza"><h1>Con el video de la cámara</h1><p class="ronda-datos">${esc(s.ronda.nombre || 'Hincha')} · ${esc(tituloDe(s.ronda))}</p>${marcas ? `<a class="ronda-texto cam-marcas" href="${esc(marcas)}" data-marcas>Corregir las marcas</a>` : ''}</div>`;
    return corta ? `<div class="arriba">${volver}${titulo}<span class="cam-arriba-dato" id="cam-arriba-dato"></span><button class="cam-arriba-armar" id="cam-arriba-armar" data-cam="armar">ARMAR<span class="cam-compu">&nbsp;EL VIDEO</span></button></div>` : `<div class="arriba">${volver}<p class="marca">PF CANCHA</p></div>
  ${titulo}`;
};
const elegidor = (texto, clase) => `<label class="${clase}">${texto}<input type="file" id="cam-archivo" accept="video/*" hidden></label>`;

// ---------- Elegir el video ----------
// El de esta ronda: con el que se marcó o el que ya se cortó.
const suVideo = (r = s.ronda) => r.camara?.archivo || (r.origen === 'video' ? r.archivo : '');
// Si el navegador se acuerda de dónde está y ya deja leerlo (al recargar la página, por ejemplo), se abre solo.
async function elDeAntes() {
    const yo = s, x = await videoRecordado(suVideo(), s.ronda.camara?.peso);
    yo.recordado = x;
    return x?.abierto ? abrirRecordado(x).catch(() => (yo.recordado = null)) : null;
}
function pintarElegir(error = '') {
    const r = s.ronda, mismo = suVideo(), x = s.recordado;
    const otro = error || x ? null : ultimaCamara(); // varios hinchas en un mismo video
    const cortes = (r.camara?.tramos ?? []).length > 1, quedan = cortes ? CO.cuantosSalen(r.camara.tramos) : 0;
    const pasos = ['La gráfica se ubica sola con el sonido.', 'Cortás el video y acomodás la cámara.', 'Sale el video terminado, sin pasar por CapCut.'];
    s.app.innerHTML = `<section class="pagina cam-pagina cam-antes">
  ${cabeza()}
  <div class="ev-cuerpo">
    ${htmlMarco('cam-archivo')}
    <div class="ev-lado">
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
    pintarVista();
}
// En el marco, la gráfica como queda al final, donde va a ir.
function pintarVista() {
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

async function elegir(archivo) {
    const yo = s;
    if (s.url) URL.revokeObjectURL(s.url);
    if (s.urlHecho) URL.revokeObjectURL(s.urlHecho);
    recordarCamara(s.id, archivo);
    const antes = s.ronda.camara;
    let sigue = antes && antes.peso === archivo.size;
    Object.assign(s, {
        archivo, url: URL.createObjectURL(archivo), camara: null, dura: 0, error: '', hecho: null, urlHecho: null, armando: false,
        lugar: lugarGuardado(), corre: sigue ? antes.corre : 0, tramos: null, gancho: null, enGancho: false, encuadres: { ...CO.ENCUADRES, ...(antes?.encuadres ?? {}) }, pasos: [], futuros: [], onda: null, ventana: 8, cual: 0, cuadros: null,
        vol: volumenGuardado(antes), color: colorGuardado(antes), como: sigue ? 'guardado' : 'buscando', calidad: null, ...logoGuardado(antes), ...textoGuardado(antes)
    });
    cargarLogo();
    SU.cargarLetra().then(() => s === yo && (s.sinDibujar = true));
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
    pintarPanel();
    try {
        s.camara = await abrirCamara(archivo);
    } catch {
        s.camara = null; // va con el <video>
    }
    if (s !== yo || s.archivo !== archivo) return;
    if (s.camara?.video) s.cuadros = Float64Array.from(s.camara.video.tabla.t).sort();
    // Una ronda de la cancha que nunca se cortó: recién acá se sabe a cuántos cuadros va el video (js/cuadros.js).
    if (s.juego.cuadros && s.camara?.video && !s.ronda.cuadros && s.ronda.origen !== 'video' && !antes) s.ronda.cuadros = cuadrosDe(s.camara.video.cps);
    pintarPanel();
    if (!sigue) return ubicar({ parte: true });
    const sonido = await sonidoParaSincronizar(archivo, s.camara).catch(() => null);
    if (s !== yo || s.archivo !== archivo) return;
    ponerOnda(sonido);
    if (ponerFrasesDelJuego()) pintarPanel();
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
// ¿La cámara grabó en 4K?
const grande = () => Math.min(s.video.videoWidth, s.video.videoHeight) >= 2000;
const cuadro = () => 1 / entre(s.camara?.video?.cps ?? 30, 10, 60);
// La primera respuesta, un segundo antes; en segundos de la cámara.
const primera = () => entre((s.ronda.aciertos[0]?.momento ?? s.inicio) + s.corre - 1, 0, Math.max(0, s.dura - 0.1));

// ---------- La línea de tiempo ----------
// Lo que sale, uno pegado al otro, con el gancho adelante (CO.pistaDe): se arma de nuevo solo si cambió. Los cortes se guardan
// en segundos de la cámara; todo lo que se ve (la línea, el reloj, las flechas) va en segundos del terminado.
function pista() {
    const m = (s.pistaHecha ??= {});
    if (m.tramos !== s.tramos || m.gancho !== s.gancho) Object.assign(m, { tramos: s.tramos, gancho: s.gancho, lista: CO.pistaDe(s.tramos, s.gancho) });
    return m.lista;
}
const enElGancho = () => Boolean(s.enGancho && s.gancho);
const cursor = () => CO.enPista(pista(), s.t, enElGancho());
// El pedazo donde está el cursor (si justo quedó en algo que no sale, el que sigue o, si no hay, el último).
function cualSale(t = s.t) {
    const T = s.tramos, i = CO.cualEs(T, t);
    if (!T[i].fuera) return i;
    const j = T.findIndex((x, k) => k > i && !x.fuera);
    return j < 0 ? T.findLastIndex((x) => !x.fuera) : j;
}
const pieza = () => (enElGancho() ? s.gancho : s.tramos[cualSale()]);
function ponerPieza(p) {
    if (enElGancho()) s.gancho = p;
    else s.tramos = CO.cambiar(s.tramos, cualSale(), p);
}
// Cómo se ve la cámara en este momento, y cambiarlo: si el pedazo tiene fotogramas clave, el cambio va en uno, acá.
const camaraAca = () => CO.encajar(CO.valorEn(pieza(), s.t), s.sobra);
function ponerCamara(v) {
    const e = CO.encajar(v, s.sobra), p = pieza();
    ponerPieza(CO.conClaves(p) ? CO.ponerClave(p, alCuadro(s.t), e) : { ...p, ...e, claves: undefined });
    if (!CO.conClaves(p)) recordarEncuadreDe(e);
    s.sinDibujar = true;
}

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
    // Los que se habían repartido sin el sonido.
    const estaba = s.bloque;
    for (const b of losBloques()) if (b.sub?.sola) elegirBloque(b.id), repartirFrase();
    elegirBloque(estaba);
    dibujarOnda();
}

// ---------- Ubicarla con el sonido ----------
async function ubicar({ parte = false } = {}) {
    const yo = s, archivo = s.archivo;
    if (!s.audio) {
        s.como = 'sin-sonido';
        pintarPanel();
        const sonido = await sonidoParaSincronizar(archivo, s.camara).catch(() => null);
        if (s !== yo || s.archivo !== archivo) return;
        ponerOnda(sonido);
        if (ponerFrasesDelJuego()) pintarPanel();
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
        irASolapa('grafica');
    }
    if (parte) partePorDefecto();
    if (parte && s.frase && (!s.sub || s.sub.sola)) repartirFrase();
    ponerFrasesDelJuego();
    guardarLuego();
    irA(dondeEstaba() ?? primera());
    pintarPanel();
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
const chica = () => matchMedia('(max-width: 959px)').matches;
const conDedo = () => matchMedia('(pointer: coarse)').matches;
const trazo = (d) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const SOLAPAS = [
    ['cortar', 'Cortar', trazo('<circle cx="6" cy="6.5" r="2.8"/><circle cx="6" cy="17.5" r="2.8"/><path d="M8.3 8.3L20 18M8.3 15.7L20 6"/>')],
    ['camara', 'Cámara', trazo('<path d="M4 9V6a2 2 0 0 1 2-2h3M20 9V6a2 2 0 0 0-2-2h-3M4 15v3a2 2 0 0 0 2 2h3M20 15v3a2 2 0 0 1-2 2h-3"/><circle cx="12" cy="12" r="3.2"/>')],
    ['grafica', 'Gráfica', trazo('<path d="M7 5h10l4 14H3z"/><path d="M5.4 11h13.2"/>')],
    ['logo', 'Logo', trazo('<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.500 9.7l5.900-.8z"/>')],
    ['texto', 'Texto', trazo('<path d="M5 7V5h14v2M12 5v14M9 19h6"/>')],
    ['mas', 'Más', trazo('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>')]
];
const mostrar = (id) => !chica() && s.solapa !== id && irASolapa(id);
function irASolapa(id) {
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
    dibujarOnda(); // en «Cámara», en el celular, la línea es más baja
}

// ---------- Los dos videos ----------
// En la compu el video está dos veces: mientras uno suena, el otro espera parado donde sigue después del corte y arranca justo
// ahí. Con uno solo había que ir a buscar ese cuadro y se trababa (PF, 23/12/2026: «me tira un tironcito»). El que se ve es
// siempre s.video (#cam-video). Es solo para mirar: el terminado se arma cuadro por cuadro. En el celular va con uno.
const conDos = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
function atender(v) {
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
function alistarElQueSigue(t) {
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
function pasarAlOtro() {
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
function ponerCamaraEn(v, { z, x, y }) {
    const caja = document.getElementById('cam-caja');
    Object.assign(v.style, { width: `${s.sobra.x * 100}%`, height: `${s.sobra.y * 100}%`, transform: `translate(-50%, -50%) translate(${x * caja.clientWidth}px, ${y * caja.clientHeight}px) scale(${z})` });
}

// ---------- La pantalla ----------
function pintar() {
    s.chica = chica();
    s.solapa = s.solapa && (s.chica || s.solapa !== 'cortar') ? s.solapa : s.chica ? 'cortar' : 'camara';
    s.app.innerHTML = `<section class="pagina cam-pagina" data-solapa="${s.solapa}">
  ${cabeza(true)}
  <div class="cam-cuerpo">
    <div class="cam-izq">
      <div class="cam-fija" id="cam-fija"><div class="cam-caja" id="cam-caja"><video id="cam-video" playsinline webkit-playsinline preload="auto"></video>${conDos() ? '<video id="cam-video-b" class="cam-atras" playsinline webkit-playsinline preload="auto" muted aria-hidden="true"></video>' : ''}<canvas id="cam-color" aria-hidden="true" hidden></canvas><canvas id="cam-logo" aria-hidden="true"></canvas><canvas id="cam-grafica" aria-label="La gráfica y la cámara: arrastralas para acomodarlas"></canvas><div class="cam-guias${leerClave(CLAVE_GUIAS) ? ' puestas' : ''}" id="cam-guias" aria-hidden="true"><i class="t"></i><i class="v"></i><i class="h"></i></div><div class="cam-costados" id="cam-costados" aria-hidden="true"${s.costados ? '' : ' hidden'}><i></i><i></i></div><div class="cam-raya" id="cam-raya" hidden><i title="La línea del logo: arrastrala para arriba o para abajo"></i><span>${iconoSubeBaja}Logo</span><button data-cam="raya-cero" title="Volver abajo del logo" aria-label="Volver la línea abajo del logo" hidden>${iconoDeshacer}</button></div><button class="cam-boton-guias" data-cam="guias" title="Guías: el centro y los tercios (no salen en el video)" aria-label="Guías" aria-pressed="${Boolean(leerClave(CLAVE_GUIAS))}">${iconoGuias}</button>${htmlVelocidad('data-cam="velocidad"', ' cam-celu')}<button class="cam-boton-guias cam-ampliar" data-cam="entera" title="Pantalla completa: cómo va quedando (F)" aria-label="Pantalla completa">${iconoAmpliar}</button></div>
        <div class="cam-entera-mandos" id="cam-entera-mandos"><button data-cam="play" id="cam-entera-play" aria-label="Reproducir o pausar">${iconoPlay}</button><span id="cam-entera-reloj"></span><div class="cam-entera-linea" id="cam-entera-linea"><i></i></div><button data-cam="entera" aria-label="Salir de la pantalla completa" title="Salir (Esc)">${iconoCerrar}</button></div></div>
      <div class="cam-tiempo">
      <div class="cam-linea" id="cam-linea" role="slider" tabindex="0" aria-label="El momento del video" aria-valuemin="0"></div>
      <canvas class="cam-onda" id="cam-onda" aria-label="De cerca: arrastrá para moverte, o arrastrá un corte para correrlo"></canvas>
      <div class="ronda-mandos cam-mandos">
        <div class="cam-hora"><span class="ronda-reloj" id="cam-reloj"></span><button class="ronda-chico cam-compu" data-cam="primera" title="Ir a la primera respuesta">1.ª respuesta</button></div>
        <div class="ronda-play">
          <button class="ronda-redondo" data-cam="corte-antes" title="Ir al corte anterior (↑)" aria-label="Ir al corte anterior">${iconoSalto(-1)}</button>
          <button class="ronda-redondo" data-cuadro="-1" title="Un cuadro para atrás (←)" aria-label="Un cuadro para atrás">${iconoCuadro(-1)}</button>
          <button class="ronda-redondo grande" data-cam="play" id="cam-play" title="Reproducir o pausar (Espacio)" aria-label="Reproducir">${iconoPlay}</button>
          <button class="ronda-redondo" data-cuadro="1" title="Un cuadro para adelante (→)" aria-label="Un cuadro para adelante">${iconoCuadro(1)}</button>
          <button class="ronda-redondo" data-cam="corte-sigue" title="Ir al corte que sigue (↓)" aria-label="Ir al corte siguiente">${iconoSalto(1)}</button>
        </div>
        <div class="cam-lupa">${htmlVelocidad('data-cam="velocidad"', ' cam-compu')}<button class="ronda-redondo" data-cam="deshacer" id="cam-deshacer" title="Deshacer (⌘Z)" aria-label="Deshacer">${iconoDeshacer}</button><button class="ronda-redondo" data-cam="rehacer" id="cam-rehacer" title="Rehacer (⌘⇧Z)" aria-label="Rehacer">${iconoRehacer}</button><button class="ronda-chico cam-compu" data-lupa="2" title="Alejar (−)" aria-label="Alejar">−</button><button class="ronda-chico cam-compu" data-lupa="0.5" title="Acercar (+)" aria-label="Acercar">+</button></div>
      </div>
      <p class="cam-avisito" id="cam-aviso" role="status"></p>
      <div class="cam-cortes" id="cam-cortes"></div>
      </div>
    </div>
    <div class="cam-der" id="cam-panel"></div>
  </div>
  <nav class="cam-solapas" role="tablist" aria-label="Qué estás ajustando">${SOLAPAS.map(([id, texto, dibujo]) => `<button role="tab"${id === 'cortar' ? ' class="cam-celu"' : ''} aria-selected="${s.solapa === id}" data-ir="${id}">${dibujo}<span>${texto}</span></button>`).join('')}</nav>
</section>`;
    const v = (s.video = document.getElementById('cam-video'));
    Object.assign(s, { otro: document.getElementById('cam-video-b'), sigue: null, corrector: null });
    ponerVelocidad(v, s.otro);
    for (const x of [v, s.otro]) if (x) {
        x.src = s.url;
        atender(x);
    }
    ponerVolumen();
    new ResizeObserver(() => {
        if (s) s.sinDibujar = true; // el video se achica o se agranda con lo que haya abajo
    }).observe(document.getElementById('cam-caja'));
    arrastrarEnElVideo(document.getElementById('cam-grafica'));
    manejarRaya(document.querySelector('#cam-raya i'));
    manejarLinea(document.getElementById('cam-linea'));
    manejarOnda(document.getElementById('cam-onda'));
    manejarEntera();
    const panel = document.getElementById('cam-panel');
    panel.addEventListener('input', alCambiar);
    manejarFlechas(panel);
    panel.addEventListener('toggle', (e) => {
        const id = e.target.dataset?.pliega;
        if (id && e.target.isConnected) abiertas[e.target.open ? 'add' : 'delete'](id);
        if (id === 'texto') altoFrase();
    }, true);
    panel.addEventListener('change', (e) => {
        if (e.target.dataset.nombreDe !== undefined) return void ponerNombre(e.target.dataset.nombreDe, e.target.value);
        if (e.target.dataset.num) {
            // Vacío o mal escrito: vuelve el que estaba.
            const k = e.target.dataset.num, n = e.target.value.trim() ? Number(e.target.value) : NaN;
            return void ponerTexto({ [k]: Number.isFinite(n) ? n : s.sub?.[k] });
        }
        if (e.target.dataset.barra === 'vol-efectos') probarEfecto();
        const archivo = e.target.files?.[0];
        if (!archivo) return;
        if (e.target.dataset.sube) subirLogo(archivo, e.target.dataset.sube);
    });
    panel.addEventListener('keydown', (e) => e.key === 'Enter' && e.target.dataset?.num && e.target.blur());
    pintarPanel();
    cancelAnimationFrame(s.vuelta);
    const vuelta = () => {
        if (!s) return;
        s.vuelta = requestAnimationFrame(vuelta);
        const v = s.video, t = v.currentTime;
        if (!v.requestVideoFrameCallback && t !== s.t) {
            s.t = t;
            s.sinDibujar = true;
        }
        if (!v.paused && !v.seeking && s.tramos) {
            alistarElQueSigue(t);
            pasarCorte(t);
        }
        const ahora = `${t} ${s.t} ${s.enGancho}`; // el cuadro que se ve llega un poco después que el reloj
        if (ahora !== s.dibujado) {
            s.dibujado = ahora;
            pintarReloj();
            pintarBotonLed();
            dibujarOnda();
            if (s.tramos) {
                const cual = enElGancho() ? -1 : cualSale();
                if ((s.manijas ?? null) !== null && s.manijas !== cual && (s.centro ?? null) === null && !s.video.seeking) {
                    s.manijas = null; // el cursor se fue a otro pedazo
                    dibujarOnda();
                }
                if (cual !== s.cual) pintarPedazo();
                else if (pieza().claves) pintarClaves();
            }
        }
        if (s.faltaColor && v.readyState >= 2 && !v.seeking) s.sinDibujar = true;
        if (s.sinDibujar && !s.armando) dibujar();
    };
    s.vuelta = requestAnimationFrame(vuelta);
}

const COMO = {
    buscando: () => ['', 'Ubicando la gráfica con el sonido…'],
    solo: () => ['bien', 'Ubicada sola con el sonido.'],
    guardado: () => ['bien', 'Está como la dejaste la última vez.'],
    copia: () => ['bien', 'Es otra copia del mismo video: quedó como la dejaste.'],
    mano: () => ['', 'Ubicada a mano.'],
    mismo: () => ['', 'No se pudo comparar el sonido. Quedó en el segundo en que marcaste cada respuesta: fijate que coincida.'],
    'sin-sonido': () => ['mal', 'Esta ronda no tiene sonido guardado: hay que ubicarla a mano.'],
    'no-encontrado': () => ['mal', 'No encontré el sonido de la ronda en este video. Fijate que sea el video de esta ronda; si es, ubicala a mano.']
};
const boton = (dato, texto, clase = '') => `<button class="ronda-chico ${clase}" ${dato}>${texto}</button>`;
function htmlRetoques() {
    const { retoques: R } = s.juego, r = s.ronda, ya = R.opciones.de(r);
    return `<p class="ronda-rotulo">${esc(R.titulo)}</p>
<div class="cam-chips" role="radiogroup" aria-label="${esc(R.titulo)}">${R.opciones.lista.map(([k, t]) => `<button class="chip${k === ya ? ' activo' : ''}" role="radio" aria-checked="${k === ya}" data-retoque="${k}">${esc(t)}</button>`).join('')}</div>
${R.barras(r).map((b) => `<label class="cam-barra"><span>${b.rotulo} <b data-dice="${b.campo}">${b.dice(valorRetoque(r, b))}</b></span><input type="range" data-barra="r:${b.campo}" min="${b.min}" max="${b.max}" step="${b.paso}" value="${valorRetoque(r, b)}"></label>`).join('')}`;
}
function barra() {
    const { juego, ronda: r } = s;
    if (juego.encuadre) {
        const { escala, posY } = juego.encuadre;
        return { tam: Math.round((Number(r.escala) || juego.encuadre.normal?.escala || 1) * 100), tamMin: escala.min * 100, tamMax: escala.max * 100, alto: Math.round((Number(r.posY) || 0) / 10), altoMin: posY.min / 10, altoMax: posY.max / 10 };
    }
    return { tam: Math.round(s.lugar.k * 100), tamMin: 40, tamMax: 100, alto: Math.round((0.5 - s.lugar.y) * 384), altoMin: -173, altoMax: 173 };
}
// En el celular, lo que se usa menos va cerrado, con lo que tiene puesto a la vista (PF, 23/12/2026: «hay mucho texto y no se
// entiende bien qué es… con flechas desplegables»). Queda como se deja. En la compu cada solapa entra entera: va abierto.
const abiertas = new Set(), EN_SOLAPA = { ubicar: 'grafica', nombres: 'grafica', texto: 'texto' };
const desplegable = (id, titulo, dato, html, abre = false) => {
    const donde = `data-en="${EN_SOLAPA[id] ?? 'mas'}"`;
    if (!html) return `<div class="cam-bloque cam-pliega" ${donde}><p class="cam-solo"><b>${titulo}</b><small>${dato}</small></p></div>`;
    if (!chica()) return `<div class="cam-bloque" ${donde} data-pliega="${id}"><p class="cam-titulo"><span class="ronda-rotulo">${titulo}</span><small class="cam-parte" data-dato>${dato}</small></p><div class="cam-adentro">${html}</div></div>`;
    return `<details class="cam-bloque cam-pliega" ${donde} data-pliega="${id}"${abiertas.has(id) || abre ? ' open' : ''}><summary><b>${titulo}</b><small data-dato>${dato}</small></summary><div class="cam-adentro">${html}</div></details>`;
};
// Arriba: cuánto dura y, en la compu, cuánto se borró.
function pintarDato() {
    const e = document.getElementById('cam-arriba-dato');
    if (!e) return;
    const libre = !s.dura || s.armando || s.hecho || !s.tramos, sacado = libre ? 0 : s.dura - CO.cuantoDura(CO.loQueSale(s.tramos));
    e.innerHTML = libre ? '' : s.como === 'buscando' ? 'Ubicando la gráfica…' : `Dura <b>${minutos(CO.duraPista(pista()))}</b>${sacado > 0.01 ? `<span class="cam-compu"> · borraste ${minutos(sacado)}</span>` : ''}`;
    e.title = sacado > 0.01 ? 'Donde la manija es amarilla hay algo borrado: estirala para recuperarlo' : '';
}
function pintarPanel() {
    const caja = document.getElementById('cam-panel');
    if (!caja || !s) return;
    pintarLinea();
    pintarReloj();
    pintarCortes();
    dibujarOnda();
    document.querySelector('.cam-pagina').classList.toggle('ocupada', Boolean(!s.dura || s.armando || s.hecho));
    document.getElementById('cam-arriba-armar').disabled = !s.dura || s.como === 'buscando';
    pintarDato();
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
${htmlSoloSonido()}
${botonEfectos()}
<button class="ronda-texto" data-cam="cambiar"${s.cambiandoSonido ? ' disabled' : ''}>Cambiar algo y armar de nuevo</button>
${s.hecho.forma === 'directo' ? '<p class="ronda-nota">¿Los colores de la cámara no quedaron como en el original? <button class="ronda-texto cam-en-linea" data-cam="otro-camino">Armalo por el otro camino</button> (tarda más).</p>' : ''}`;
        return;
    }
    const [clase, texto] = COMO[s.como]();
    const b = barra(), conLugar = s.como !== 'buscando', cps = Math.round(1 / cuadro());
    const peso = (pesoPorSegundo(s.camara, s.calidad === '4k', 1 / cuadro()) * CO.cuantoDura(loQueVa())) / 8;
    // Dónde va la gráfica: arriba de todo solo si hay algo para resolver.
    const ubicar = desplegable('ubicar', 'Ubicar la gráfica', `<span class="cam-estado ${clase}" role="status">${texto}</span>`, conLugar ? `<div class="cam-cuatro">${boton('data-corre="-0.5"', '−0,5 s')}${boton('data-corre="-c"', '−1 cuadro')}${boton('data-corre="c"', '+1 cuadro')}${boton('data-corre="0.5"', '+0,5 s')}</div>
    ${s.ronda.aciertos.length ? boton('data-cam="aca"', 'Acá dice la primera respuesta', 'ancho') : boton('data-cam="aca"', 'La gráfica arranca acá', 'ancho')}
    <p class="ronda-nota">Con − aparece antes; con +, después. O poné el video justo cuando dice la primera respuesta y tocá el botón largo.</p>
    ${s.audio && s.como !== 'solo' ? '<button class="ronda-texto" data-cam="ubicar">Ubicarla de nuevo con el sonido</button>' : ''}` : '', clase === 'mal');
    const urge = clase === 'mal' || !conLugar, corrido = corridoLineas();
    caja.innerHTML = `
${s.error ? `<p class="ronda-nota rojo cam-falla">${esc(s.error)}</p>${s.calidad === '4k' && s.error4k ? '<button class="ronda-chico cam-en-1080" data-cam="armar-1080">Armarlo en 1080</button>' : ''}` : ''}
${!s.error && s.seCorto ? `<div class="cam-falla cam-se-corto"><p class="ronda-nota rojo">La última vez, el armado en 4K no llegó a terminar. Suele pasar cuando el celular se queda sin memoria: cerrá las otras apps y probá de nuevo, o armalo en 1080.</p><div class="ronda-botones"><button class="ronda-chico" data-cam="armar-1080">Armarlo en 1080</button><button class="ronda-texto" data-cam="olvidar-corte">Ya está, no avisar más</button></div></div>` : ''}
${urge ? ubicar : ''}
<div class="cam-bloque" id="cam-pedazo" data-en="camara"></div>
<div class="cam-bloque" data-en="grafica">
  <p class="ronda-rotulo">La gráfica</p>
  <label class="cam-barra"><span>Tamaño <b id="cam-tam">${b.tam} %</b></span><input type="range" data-barra="tam" min="${b.tamMin}" max="${b.tamMax}" step="1" value="${b.tam}"></label>
  <label class="cam-barra"><span>Altura</span><input type="range" data-barra="alto" min="${b.altoMin}" max="${b.altoMax}" step="1" value="${b.alto}"></label>
  ${s.juego.cuadros ? `<div class="cam-barra"><span>Tiempos a</span><div class="cam-chips" role="radiogroup" aria-label="Los cuadros en que se cuentan los tiempos de la gráfica" title="Lo que tarda en aparecer cada gráfica, como en CapCut: a 30 cuadros, el doble que a 60. Se pone solo, según el video">${[30, 60].map((n) => `<button class="chip${cuadrosDeRonda(s.ronda) === n ? ' activo' : ''}" role="radio" aria-checked="${cuadrosDeRonda(s.ronda) === n}" data-cps="${n}">${n} cuadros</button>`).join('')}</div></div>${s.camara?.video && cuadrosDe(s.camara.video.cps) !== cuadrosDeRonda(s.ronda) ? `<p class="ronda-nota">Tu video está a ${cuadrosDe(s.camara.video.cps)} cuadros.</p>` : ''}` : ''}
</div>
${s.juego.retoques ? `<div class="cam-bloque" id="cam-retoques" data-en="grafica">${htmlRetoques()}</div>` : ''}
${suLed() ? `<div class="cam-bloque" id="cam-led" data-en="grafica">${htmlLed()}</div>` : ''}
${s.juego.nombres ? desplegable('nombres', 'Los nombres', 'cómo salen', htmlNombres(s.juego, s.ronda)) : ''}
${desplegable('texto', 'Subtítulos', datoTexto(), htmlTexto(), chica())}
<div class="cam-bloque" id="cam-bloque-logo" data-en="logo">${htmlLogo()}</div>
<div id="cam-mas" data-en="camara"></div>
${urge ? '' : ubicar}
${desplegable('efectos', 'El sonido', datoSonido(), `<label class="cam-barra"><span>Video <b id="cam-vol-camara">${porciento(s.vol.camara)}</b></span><input type="range" data-barra="vol-camara" min="0" max="${VOLUMEN_MAX * 100}" step="5" value="${Math.round(s.vol.camara * 100)}"></label>
  <label class="cam-barra"><span>Efectos <b id="cam-vol-efectos">${porciento(s.vol.efectos)}</b></span><input type="range" data-barra="vol-efectos" min="0" max="${VOLUMEN_MAX * 100}" step="5" value="${Math.round(s.vol.efectos * 100)}"></label>
  <div class="cam-chips" role="radiogroup" aria-label="Los efectos de sonido">${EFECTOS.map(([id, x, v]) => `<button class="chip${s.vol.efectos === v ? ' activo' : ''}" role="radio" aria-checked="${s.vol.efectos === v}" data-efectos="${id}">${x}</button>`).join('')}</div>
  ${botonEfectos()}`)}
${desplegable('color', 'Corrección de color', datoColor(), `<label class="cam-barra"><span>Intensidad <b id="cam-color-dato">${Math.round(s.color)}</b></span><input type="range" data-barra="color" min="0" max="100" step="1" value="${Math.round(s.color)}"></label>
  <div class="cam-chips" role="radiogroup" aria-label="Corrección de color">${[[0, 'Sin corrección'], [COMO_CAPCUT, `${COMO_CAPCUT}, como en CapCut`]].map(([v, x]) => `<button class="chip${s.color === v ? ' activo' : ''}" role="radio" aria-checked="${s.color === v}" data-color="${v}">${x}</button>`).join('')}</div>
  <p class="ronda-nota">Solo a la cámara: la gráfica y el logo no cambian.</p>`)}
${desplegable('sale', 'El video que sale', `${s.calidad === '4k' ? '4K' : '1080'} · ${cps} cuadros · ${pesoDe(peso)}`, `<div class="cam-chips" role="radiogroup" aria-label="Calidad">${[['4k', grande() ? '4K, como la cámara' : '4K, la gráfica más nítida'], ['1080', '1080, pesa menos']].map(([id, x]) => `<button class="chip${s.calidad === id ? ' activo' : ''}" role="radio" aria-checked="${s.calidad === id}" data-calidad="${id}">${x}</button>`).join('')}</div>
  <p class="ronda-nota">Sale terminado, para subir: ${s.calidad === '4k' ? '2160 × 3840' : '1080 × 1920'}, a ${cps} cuadros por segundo como la cámara.${s.camara?.video?.hdr ? ' Grabaste en HDR: sale en colores normales, para que se vea igual en todos lados.' : ''}</p>
  ${elegidor('Elegir otro video', 'ronda-texto cam-otro')}`)}
${dondeSeMarco(s.id) ? `<a class="cam-bloque cam-celu cam-a-marcas" data-en="mas" href="${esc(dondeSeMarco(s.id))}" data-marcas>Corregir las marcas</a>` : ''}`;
    campoDeVideo(document.getElementById('cam-archivo'), elegir);
    pintarPedazo();
    pintarBotonLed();
    altoFrase();
    verLinea(corrido);
    verTapa();
}

const porciento = (v) => `${Math.round(v * 100)} %`;
// Con el video ya armado: las dos barras del sonido y «Cambiar solo el sonido» (PF, 24/12/2026). La imagen no se vuelve a armar: tarda
// segundos (js/mp4-sonido.js). El botón se prende cuando una barra quedó distinta de como salió el video (s.hecho.vol).
const sonidoCambio = () => Boolean(s.hecho?.vol) && (Math.abs(s.vol.camara - s.hecho.vol.camara) > 0.001 || Math.abs(s.vol.efectos - s.hecho.vol.efectos) > 0.001);
const notaSoloSonido = () => (s.cambiandoSonido ? 'Cambiando el sonido…' : s.errorSonido ? s.errorSonido : s.hecho?.sonidoCambiado && !sonidoCambio() ? 'Listo: el video ya tiene el sonido nuevo. La imagen es la misma.' : 'Mové una barra y tocá el botón: tarda unos segundos y la imagen queda igual, sin armarla de nuevo.');
function htmlSoloSonido() {
    if (!s.hecho?.vol) return '';
    const no = s.cambiandoSonido ? ' disabled' : '';
    return `<div class="cam-solo-sonido">
<p class="cam-solo-sonido-titulo">El sonido de este video</p>
<label class="cam-barra"><span>Video <b id="cam-vol-camara">${porciento(s.vol.camara)}</b></span><input type="range" data-barra="vol-camara" min="0" max="${VOLUMEN_MAX * 100}" step="5" value="${Math.round(s.vol.camara * 100)}"${no}></label>
<label class="cam-barra"><span>Efectos <b id="cam-vol-efectos">${porciento(s.vol.efectos)}</b></span><input type="range" data-barra="vol-efectos" min="0" max="${VOLUMEN_MAX * 100}" step="5" value="${Math.round(s.vol.efectos * 100)}"${no}></label>
<button class="ronda-chico cam-solo-sonido-boton" data-cam="solo-sonido"${s.cambiandoSonido || !sonidoCambio() ? ' disabled' : ''}>${s.cambiandoSonido ? 'CAMBIANDO…' : 'Cambiar solo el sonido'}</button>
<p class="ronda-nota${s.errorSonido && !s.cambiandoSonido ? ' rojo' : ''}" id="cam-sonido-nota" role="status">${esc(notaSoloSonido())}</p>
</div>`;
}
function pintarSoloSonido() {
    const boton = document.querySelector('[data-cam="solo-sonido"]'), nota = document.getElementById('cam-sonido-nota');
    if (!boton || s.cambiandoSonido) return;
    s.errorSonido = '';
    boton.disabled = !sonidoCambio();
    nota.classList.remove('rojo');
    nota.textContent = notaSoloSonido();
}
const datoSonido = () => `Video ${porciento(s.vol.camara)} · Efectos ${porciento(s.vol.efectos)}`;
const datoColor = () => (s.color ? String(Math.round(s.color)) : 'No');
// Lo que dice un desplegable cerrado, y cuál de sus botones está elegido, mientras se mueve su barra.
function ponerDato(id, texto, elegido) {
    const caja = document.querySelector(`[data-pliega="${id}"]`);
    if (!caja) return;
    caja.querySelector('[data-dato]').textContent = texto;
    for (const b of caja.querySelectorAll('[role="radio"]')) {
        const si = elegido(b.dataset);
        b.classList.toggle('activo', si);
        b.setAttribute('aria-checked', String(si));
    }
}

// Los botones de cortar, abajo de la línea de tiempo. Los atajos son los de CapCut (PF, 23/12/2026).
function pintarCortes() {
    const caja = document.getElementById('cam-cortes');
    if (!caja || !s.tramos) return;
    document.getElementById('cam-deshacer').disabled = !s.pasos.length;
    document.getElementById('cam-rehacer').disabled = !s.futuros.length;
    pintarDato();
    const T = s.tramos, gancho = enElGancho(), sacado = s.dura - CO.cuantoDura(CO.loQueSale(T));
    const b = (dato, icono, texto, tecla, si, titulo) => `<button class="cam-herramienta" data-cam="${dato}" title="${titulo}"${si ? '' : ' disabled'}><span class="cam-dibujo">${icono}${tecla ? `<kbd>${tecla}</kbd>` : ''}</span><span>${texto}</span></button>`;
    caja.innerHTML = `<div class="cam-herramientas">${b('dividir', iconoTijera, 'Dividir', '⌘B', !gancho, 'Corta donde está el cursor')}${b('izquierda', iconoLado(false), 'Borrar izq.', 'Q', !gancho, 'Borra a la izquierda: del pedazo donde está el cursor, lo de antes')}${b('derecha', iconoLado(true), 'Borrar der.', 'W', !gancho, 'Borra a la derecha: del pedazo donde está el cursor, lo que sigue')}${b('sacar', iconoSacar, 'Borrar', '⌫', gancho || CO.cuantosSalen(T) > 1, 'Borra el pedazo donde está el cursor: lo que sigue se pega')}${b('juntar', iconoJuntar, 'Juntar', '', !gancho && T.some((x, i) => i && !x.fuera && !T[i - 1].fuera), 'Saca la división más cercana al cursor')}${b('copiar', iconoCopiar, 'Copiar', '⌘⇧C', true, 'Copia los atributos del pedazo: la escala, dónde está la cámara y sus fotogramas')}${b('pegar', iconoPegar, 'Pegar', '⌘⇧V', Boolean(leerClave(CLAVE_ATRIBUTOS)), 'Le pone a este pedazo los atributos copiados (también de otro video)')}${b('empieza', iconoEmpieza, 'Empieza acá', '', !gancho, 'El video arranca donde está el cursor: borra todo lo de antes')}${b('termina', iconoTermina, 'Termina acá', '', !gancho, 'El video termina donde está el cursor: borra todo lo que sigue')}${b('entero', iconoTodo, 'Poner todo', '', sacado > 0.01, 'Vuelve todo lo que borraste')}</div>
${s.gancho ? `<p class="cam-parte cam-gancho"><i></i>Arranca con el gancho: ${minutos(s.gancho.hasta - s.gancho.desde)} <button class="ronda-texto" data-cam="sin-gancho">Sacarlo</button></p>` : ''}`;
}
// El pedazo donde está el cursor: cómo se ve la cámara ahí.
function pintarPedazo() {
    const caja = document.getElementById('cam-pedazo');
    if (!s?.tramos) return;
    const gancho = enElGancho(), p = pieza();
    s.cual = gancho ? -1 : cualSale();
    pintarCortes();
    if (!caja) return;
    const salen = s.tramos.map((x, i) => i).filter((i) => !s.tramos[i].fuera), n = salen.length, orden = salen.indexOf(s.cual);
    const cual = gancho ? `El gancho · ${minutos(p.hasta - p.desde)}` : n > 1 ? `Pedazo ${orden + 1} de ${n} · ${minutos(p.hasta - p.desde)}` : 'Todo el video';
    const z = camaraAca().z, con = CO.conClaves(p), quieta = !p.claves && (p.z ?? 1) === 1 && !p.x && !p.y;
    caja.innerHTML = `<p class="cam-titulo"><span class="ronda-rotulo">La cámara</span><small class="cam-parte">${cual}</small></p>
  <div class="cam-chips" role="radiogroup" aria-label="Encuadre">${Object.keys(CO.ENCUADRES).map((id, k) => `<button class="chip${p.enc === id && !con ? ' activo' : ''}" role="radio" aria-checked="${p.enc === id && !con}" data-encuadre="${id}" title="Tecla ${k + 1}">${NOMBRES[id]}</button>`).join('')}</div>
  <label class="cam-barra"><span>Escala <b id="cam-z">${Math.round(z * 100)} %</b></span><input type="range" data-barra="z" min="100" max="${CO.ESCALA.max * 100}" step="1" value="${Math.round(z * 100)}"></label>
  <p class="ronda-nota" id="cam-nitidez">${textoEscala(z)}</p>
  <div class="cam-mover"><span>Mover <b id="cam-xy"></b></span><div>${FLECHAS.map(([dx, dy, texto, giro]) => `<button class="ronda-chico" data-mueve="${dx},${dy}" title="Mueve la cámara ${texto}: dejalo apretado y sigue" aria-label="Mover la cámara ${texto}">${dx || dy ? iconoFlecha(giro) : iconoCentro}</button>`).join('')}</div></div>
  <div id="cam-claves"></div>`;
    const mas = document.getElementById('cam-mas'), opcion = (dato, titulo, que) => `<button class="cam-opcion" data-cam="${dato}" title="${que}"><b>${titulo}</b><small>${que}</small></button>`;
    mas.innerHTML = desplegable('camara', 'Más de la cámara', n > 1 ? `Pedazo ${Math.max(orden, 0) + 1} de ${n}` : 'Volver a 100 %', `${orden > 0 ? `<div class="cam-llega"><span>Pasa a este encuadre</span><div class="cam-chips" role="radiogroup" aria-label="Cómo llega a esa escala">${[['', 'De golpe'], ['1', 'De a poco']].map(([v, x]) => `<button class="chip${Boolean(p.suave) === Boolean(v) ? ' activo' : ''}" role="radio" aria-checked="${Boolean(p.suave) === Boolean(v)}" data-suave="${v}">${x}</button>`).join('')}</div></div>` : ''}
  ${n > 1 && !gancho ? opcion('escala-todos', 'Igual en todos', `Pone esta escala en los ${n} pedazos.`) + opcion('turnar', 'Turnar encuadres', 'Un pedazo abierto, el que sigue cerca, y así.') + opcion('gancho', 'Usar de gancho', 'Este pedazo sale también al principio, antes de todo.') : ''}
  ${opcion('escala-cero', 'Volver a 100 %', quieta ? 'Ya está como se grabó.' : 'Este pedazo, como se grabó.').replace('<button ', quieta ? '<button disabled ' : '<button ')}`);
    pintarClaves();
    pintarFlechas();
}
// Las flechas de la cámara (PF, 23/12/2026: «que tengamos flechitas para yo poder ajustar la cámara»). Un toque la corre PASO, en
// puntos de un video de 1080 × 1920; apretadas siguen, cada vez más rápido. La del medio la centra.
const PASO = 4;
const FLECHAS = [[-1, 0, 'a la izquierda', 180], [1, 0, 'a la derecha', 0], [0, 0, 'al centro', 0], [0, -1, 'para arriba', -90], [0, 1, 'para abajo', 90]];
function pintarFlechas() {
    const dato = document.getElementById('cam-xy');
    if (!dato || !s?.tramos) return;
    const a = camaraAca(), punto = (v) => String(Math.round(v)).replace('-', '−').replace(/^−0$/, '0');
    const puede = (dx, dy) => {
        const b = dx || dy ? CO.encajar({ z: a.z, x: a.x + dx / 1080, y: a.y + dy / 1920 }, s.sobra) : { x: 0, y: 0 };
        return Math.abs(b.x - a.x) > 1e-6 || Math.abs(b.y - a.y) > 1e-6;
    };
    const fija = s.sobra.x * a.z < 1.002 && s.sobra.y * a.z < 1.002;
    dato.textContent = fija ? 'subí la escala' : `${punto(a.x * 1080)} · ${punto(-a.y * 1920)}`;
    for (const b of document.querySelectorAll('[data-mueve]')) b.disabled = !puede(...b.dataset.mueve.split(',').map(Number));
}
function mover(dx, dy, cuanto = PASO) {
    if (pieza().claves) s.video.pause();
    anotar('mover');
    const a = camaraAca();
    ponerCamara(dx || dy ? { z: a.z, x: a.x + (dx * cuanto) / 1080, y: a.y + (dy * cuanto) / 1920 } : { z: a.z, x: 0, y: 0 });
    pintarFlechas();
    if (pieza().claves) {
        pintarClaves();
        dibujarOnda();
    }
    guardarLuego();
}
function manejarFlechas(panel) {
    let reloj = 0;
    const soltar = () => clearTimeout(reloj);
    panel.addEventListener('pointerdown', (e) => {
        const b = e.target.closest('[data-mueve]');
        if (!b || b.disabled || !e.isPrimary || (e.pointerType === 'mouse' && e.button)) return;
        const [dx, dy] = b.dataset.mueve.split(',').map(Number);
        soltar();
        mover(dx, dy);
        if (!dx && !dy) return;
        let n = 0;
        const sigue = () => {
            if (!s?.tramos || !b.isConnected || b.disabled) return;
            mover(dx, dy, Math.min(14, PASO + n++ / 4));
            reloj = setTimeout(sigue, 40);
        };
        reloj = setTimeout(sigue, 380);
    });
    for (const q of ['pointerup', 'pointercancel', 'pointerleave']) panel.addEventListener(q, soltar);
    addEventListener('blur', soltar);
    panel.addEventListener('contextmenu', (e) => e.target.closest('[data-mueve]') && e.preventDefault());
    // Con el teclado (Enter o Espacio en el botón) llega solo el clic.
    panel.addEventListener('click', (e) => {
        const b = e.detail === 0 && e.target.closest('[data-mueve]');
        if (b && !b.disabled) mover(...b.dataset.mueve.split(',').map(Number));
    });
}
// Los fotogramas clave del pedazo: ponerlo o sacarlo donde está el cursor, y pasar de uno a otro.
function pintarClaves() {
    const caja = document.getElementById('cam-claves');
    if (!caja || !s?.tramos) return;
    const p = pieza(), t = alCuadro(s.t), L = (p.claves ?? []).filter((k) => k.t >= p.desde - 1e-3 && k.t < p.hasta), aca = CO.claveEn(p, t) >= 0;
    // La escala que se ve ahora, que con fotogramas va cambiando sola.
    const z = Math.round(camaraAca().z * 100), barra = document.querySelector('[data-barra="z"]');
    if (barra && document.getElementById('cam-z').textContent !== `${z} %`) {
        document.getElementById('cam-z').textContent = `${z} %`;
        if (Math.abs(Number(barra.value) - z) >= 1) barra.value = z;
    }
    pintarFlechas();
    const como = `${L.length}|${aca}|${L.some((k) => k.t < t - 0.01)}|${L.some((k) => k.t > t + 0.01)}|${s.cual}`;
    if (caja.dataset.como === como) return;
    caja.dataset.como = como;
    caja.innerHTML = `<div class="cam-claves"><button class="ronda-chico" data-cam="clave-antes" title="El fotograma anterior" aria-label="El fotograma anterior"${L.some((k) => k.t < t - 0.01) ? '' : ' disabled'}>${iconoCuadro(-1)}</button><button class="ronda-chico cam-clave${aca ? ' puesta' : ''}" data-cam="clave" title="${aca ? 'Saca el fotograma clave de este momento' : 'Pone un fotograma clave: la cámara queda así en este momento'}">${rombo(aca)}<span>${aca ? 'Sacar fotograma' : 'Fotograma clave'}</span> <kbd>K</kbd></button><button class="ronda-chico" data-cam="clave-sigue" title="El fotograma siguiente" aria-label="El fotograma siguiente"${L.some((k) => k.t > t + 0.01) ? '' : ' disabled'}>${iconoCuadro(1)}</button></div>
  ${CO.conClaves(p) && !L.length ? '<p class="ronda-nota">La cámara viene moviéndose. <button class="ronda-texto cam-en-linea" data-cam="sin-claves">Dejarla quieta</button></p>' : L.length ? `<p class="ronda-nota">${L.length === 1 ? '1 fotograma: adelantá el video y volvé a acomodar la cámara.' : `${L.length} fotogramas.`} <button class="ronda-texto cam-en-linea" data-cam="sin-claves">Sacar${L.length === 1 ? 'lo' : ' todos'}</button></p>` : ''}`;
}
// Cuántos puntos de la cámara hay por cada punto del video que sale: con menos de 0,6 se nota.
function textoEscala(z) {
    const v = s.video, [w, h] = s.calidad === '4k' && grande() ? [2160, 3840] : [1080, 1920];
    const nitidez = 1 / (Math.max(w / v.videoWidth, h / v.videoHeight) * z);
    if (nitidez < 0.6 && z > 1) return `Empieza a perder nitidez: la cámara grabó en ${Math.min(v.videoWidth, v.videoHeight) >= 2000 ? '4K' : '1080'}.${grande() ? ' En 1080 se ve más nítida.' : ''}`;
    if (s.sobra.x > 1.02 && z === 1) return 'La cámara grabó acostada: arrastrala en el video para elegir qué parte se ve.';
    return '';
}

// ---------- Dibujar ----------
// La gráfica en el segundo t de la cámara, en un lienzo de ancho × alto. La dibuja el motor en una hoja aparte (borra lo
// que hay abajo) y se pega encima.
// ---------- La gráfica, en el tiempo del terminado ----------
// Lo que se saca entre dos pedazos se le saca también a la ronda (rondaEnOtroTiempo): así un corte no se come una transición
// (PF, 23/12/2026). { r, seg(t): el segundo de esa ronda en el t de la cámara, inicio, previa, fin }. El gancho, y los juegos
// con reloj, van con la ronda como es. Se arma de nuevo solo si cambiaron los cortes o el lugar.
function comoEs() {
    const { ronda: r, juego } = s;
    return { r, pasar: (t) => t, seg: (t) => t - s.corre, inicio: s.inicio, previa: juego.previa?.(r) ?? 0, fin: s.fin };
}
// Los juegos que arrancan con todo puesto (`yaPuesta`): si al empezar el terminado falta un ratito para que aparezca, o ya había
// aparecido en lo que se sacó, arranca en el primer cuadro (PF, 23/12/2026: «evitemos que la pantalla aparezca sin nada»).
function desdeElComienzo(X) {
    const { juego, tramos } = s;
    if (!juego.yaPuesta || !tramos) return X;
    const cero = X.seg(CO.loQueSale(tramos)[0].desde), falta = (X.r.entra ?? 0) - cero, primero = Math.min(...X.r.aciertos.map((a) => a.momento));
    return falta <= juego.yaPuesta && Math.abs(falta) > 1e-6 && (falta > 0 || primero - cero >= 2) ? { ...X, r: { ...X.r, entra: cero }, inicio: cero, previa: 0 } : X;
}
function rondaCortada(gancho = false) {
    const m = (s.cortada ??= {}), { ronda: r, juego, tramos, corre } = s;
    if (gancho || !tramos) return comoEs(); // el gancho, como estaba
    if (m.tramos !== tramos || m.corre !== corre || m.de !== r.aciertos || m.lista !== s.preparada || m.cuadros !== r.cuadros || m.carteles !== r.carteles) {
        const H = CO.huecosDe(tramos), pasar = (t) => CO.sinHuecos(H, t + corre) - corre, otra = H.length ? rondaEnOtroTiempo(r, pasar) : null;
        Object.assign(m, { tramos, corre, de: r.aciertos, lista: s.preparada, cuadros: r.cuadros, carteles: r.carteles, X: otra && desdeElComienzo({ r: otra, pasar, seg: (t) => CO.sinHuecos(H, t) - corre, inicio: inicioDe(otra), previa: juego.previa?.(otra) ?? 0, fin: duracionDeRonda(otra) }) });
    }
    if (!m.X) return desdeElComienzo(comoEs());
    Object.assign(m.X.r, { escala: r.escala, posY: r.posY, ...losRetoques(r) }); // estas se mueven acá
    return m.X;
}
// Desde qué segundo hasta cuál de la pista se ve la gráfica, en lo que no es el gancho.
function dondeVa() {
    const X = rondaCortada(), L = pista(), p = L.find((x) => x.i >= 0), de = (t) => p.va + t - X.seg(p.desde);
    return [de(X.inicio), de(X.fin)];
}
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
    const { juego } = s;
    return (c, t, ancho, alto, gancho = false) => {
        const { r, seg, inicio, previa, fin } = rondaCortada(gancho), enRonda = seg(t);
        if (enRonda < inicio - previa - 1e-4 || enRonda > fin) return;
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
    s.vista(c, s.t, w, h, enElGancho());
    if (!enElGancho()) for (const sub of losSubs()) SU.dibujarSubtitulo(c, sub, s.t, w, h);
    // La cámara, con la escala de este momento.
    const como = comoSeVe();
    ponerCamaraEn(s.video, como);
    pintarColor(como);
    pintarLogo(w, h);
    pintarRaya();
    clearTimeout(s.tLimites);
    if (s.video.paused) s.tLimites = setTimeout(pintarLimites, 90);
}
// { z, x, y } de la cámara en este momento.
const comoSeVe = () => (enElGancho() ? CO.encajar(CO.valorEn(s.gancho, s.t), s.sobra) : CO.escalaEn(s.tramos, s.t, s.sobra));
// La cámara con su corrección de color: el cuadro que se está viendo, corregido, en un lienzo encima del video. Es la misma cuenta
// que la del terminado.
function pintarColor(como) {
    const c = document.getElementById('cam-color'), v = s.video;
    if (!c) return;
    if (!s.color) {
        c.hidden = true;
        return;
    }
    s.faltaColor = v.readyState < 2 || v.seeking || !v.videoWidth;
    if (s.faltaColor) return; // está buscando: queda el cuadro de antes, y se dibuja apenas llegue
    const k = Math.min(1, 1080 / Math.min(v.videoWidth, v.videoHeight)), w = Math.round(v.videoWidth * k), h = Math.round(v.videoHeight * k);
    let salio = false;
    try {
        s.corrector ??= correctorDeColor(c, enMac() && !s.camara?.video?.hdr);
        // Primero a un lienzo común, como al armar: pasado directo al chip, el navegador le cambia los colores al video.
        const hoja = (s.hojaColor ??= document.createElement('canvas').getContext('2d', { alpha: false }));
        if (hoja.canvas.width !== w || hoja.canvas.height !== h) Object.assign(hoja.canvas, { width: w, height: h });
        hoja.drawImage(v, 0, 0, w, h);
        salio = s.corrector.aplicar(hoja.canvas, w, h, s.color);
    } catch {
        /* sin vista previa: el terminado igual sale corregido */
    }
    c.hidden = !salio;
    if (salio) ponerCamaraEn(c, como);
}
function alCambiarTamano() {
    if (!s) return;
    s.sinDibujar = true;
    if (s.video && s.chica !== chica()) {
        s.chica = !s.chica; // la ventana pasó de ancha a angosta, o al revés: el panel es otro
        if (!s.chica && s.solapa === 'cortar') irASolapa('camara');
        pintarPanel();
    }
    dibujarOnda();
}
// La línea de cerca: el sonido de la cámara alrededor del cursor, que queda en el medio, con los pedazos pegados, los cortes,
// las respuestas y los fotogramas clave.
const ALTO_CLAVES = 20; // lo de abajo de la línea, donde se agarran los fotogramas
// Con lugar (en la compu) va por carriles, como en CapCut: los segundos, la gráfica con sus respuestas, los subtítulos y el sonido.
// En el celular, apretado: los nombres arriba y los subtítulos encima del sonido.
function carriles(h) {
    if (h < 116) return { arriba: 14, cy: 16 + (h - 30) / 2, onda: h - 32, subs: SUBS.arriba, led: SUBS.arriba, alto: SUBS.alto, manija: 11 };
    const alto = h < 180 ? 17 : 22, subs = 20 + alto, led = subs + (s?.tramos && losSubs().length ? alto + 2 : 0), arriba = led + (s?.ronda.carteles?.length && suLed() ? alto + 2 : 0);
    return { anchos: true, graf: 18, subs, led, alto, arriba, cy: (arriba + h) / 2, onda: h - arriba - 14, manija: 15 };
}
// Cada cuánto va un segundo en la regla, para que no se pisen.
const PASOS_REGLA = [0.5, 1, 2, 5, 10, 15, 30, 60];
function dibujarRegla(x, w, T, medio, D) {
    const paso = PASOS_REGLA.find((p) => (p / T) * w >= 74) ?? 120, enX = (u) => w / 2 + ((u - medio) / T) * w, chico = paso / 5;
    x.textBaseline = 'middle';
    x.font = "600 10px 'Plus Jakarta Sans', system-ui, sans-serif";
    for (let k = Math.max(0, Math.floor((medio - T / 2) / chico)); k * chico <= Math.min(D, medio + T / 2) + 1e-6; k++) {
        const u = k * chico, q = Math.round(enX(u)), entero = k % 5 === 0;
        x.fillStyle = entero ? '#5d6f64' : '#2c3a32';
        x.fillRect(q, entero ? 2 : 9, 1, entero ? 12 : 5);
        if (!entero) continue;
        const seg = Math.floor(u + 1e-6);
        x.fillStyle = '#93a59a';
        x.fillText(`${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}${u - seg > 0.01 ? `,${Math.round((u - seg) * 10)}` : ''}`, q + 4, 7);
    }
}
function dibujarOnda() {
    const c = document.getElementById('cam-onda');
    if (!c || !s?.tramos || !c.clientWidth) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) Object.assign(c, { width: Math.round(w * dpr), height: Math.round(h * dpr) });
    const x = c.getContext('2d'), L = pista(), medio = s.centro ?? cursor(), T = s.ventana, enX = (u) => w / 2 + ((u - medio) / T) * w;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.clearRect(0, 0, w, h);
    const K = carriles(h), { arriba, cy } = K, cual = enElGancho() ? -1 : cualSale(), va = dondeVa();
    if (K.anchos) dibujarRegla(x, w, T, medio, CO.duraPista(L));
    for (const p of L) {
        const a = Math.max(0, enX(p.va)), b = Math.min(w, enX(p.va + p.hasta - p.desde));
        if (b <= a) continue;
        x.fillStyle = p.i < 0 ? '#3a3212' : p.i === cual && L.length > 1 ? '#22352a' : '#16211a';
        x.fillRect(a, arriba, b - a, h - arriba);
        if (K.anchos) x.fillRect(a, K.graf, b - a, K.alto);
        x.fillStyle = p.i < 0 ? '#d9b64a' : p.i === cual || !K.anchos ? '#6fa583' : '#5b8a6d';
        const enT = (q) => p.desde + medio + ((q - w / 2) / w) * T - p.va;
        if (s.onda) for (let q = Math.floor(a); q < b; q++) {
            const k0 = Math.floor(enT(q) * 100), k1 = Math.max(k0 + 1, Math.floor(enT(q + 1) * 100));
            let v = 0;
            for (let k = Math.max(0, k0); k < Math.min(s.onda.length, k1); k++) v = Math.max(v, s.onda[k]);
            const e = Math.max(0.6, (v * K.onda) / 2);
            x.fillRect(q, cy - e, 1, e * 2);
        }
        // Dónde está la gráfica (verde): en su carril o, apretado, abajo.
        const [ga, gb] = verdeEn(p, va), desde = Math.max(-6, enX(ga)), hasta = Math.min(w + 6, enX(gb));
        x.fillStyle = '#1a8a48';
        if (gb > ga && hasta > desde) {
            if (!K.anchos) x.fillRect(desde, h - 5, hasta - desde, 5);
            else {
                x.beginPath();
                x.roundRect(desde + 0.5, K.graf, Math.max(1, hasta - desde - 1), K.alto, 4);
                x.fill();
            }
        }
        if (p.i < 0) {
            x.fillStyle = '#ffd34d';
            x.fillRect(a, arriba, b - a, 3);
        }
    }
    // Cada respuesta.
    x.font = `700 ${K.alto > 17 ? 12 : K.anchos ? 11 : 10}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    x.textBaseline = 'middle';
    let libre = -Infinity;
    for (const { a, u } of respuestasEnPista()) {
        const q = enX(u);
        if (q < -120 || q > w + 4) continue;
        x.fillStyle = K.anchos ? 'rgba(255,255,255,.28)' : 'rgba(255,255,255,.75)';
        x.fillRect(q - 0.5, arriba, 1, h - arriba);
        x.fillStyle = K.anchos ? '#FFFFFF' : 'rgba(255,255,255,.75)';
        if (K.anchos) x.fillRect(q - 1, K.graf, 2, K.alto);
        const texto = String(s.juego.etiqueta(s.ronda, a)?.corto ?? '');
        if (q < libre || !texto) continue;
        x.fillText(texto, q + (K.anchos ? 6 : 3), K.anchos ? K.graf + K.alto / 2 + 0.5 : 7);
        libre = q + x.measureText(texto).width + 10;
    }
    // Las manijas: en un corte, la entera, que lo corre; donde hay algo borrado (y en las puntas), media de cada lado, que
    // estira o achica ese pedazo. Amarilla si ahí hay algo para recuperar.
    const dedo = conDedo(), suyo = dedo && (s.manijas ?? null) !== null ? L.find((p) => p.i === s.manijas) : null;
    for (const b of bordes()) {
        const q = enX(b.u);
        if (q < -12 || q > w + 12) continue;
        x.fillStyle = b.hay ? '#ffd34d' : '#FFFFFF';
        if (dedo) {
            x.globalAlpha = b.que === 'corte' || b.hay ? 1 : 0.4;
            x.fillRect(q - 1, arriba, 2, h - arriba);
            x.globalAlpha = 1;
            continue;
        }
        if (b.que === 'corte') {
            x.fillRect(q - 1, arriba, 2, h - arriba);
            x.beginPath();
            x.roundRect(q - 5, cy - K.manija, 10, 2 * K.manija, 4);
            x.fill();
            x.fillStyle = '#16211a';
            x.fillRect(q - 1.5, cy - 5, 1, 10);
            x.fillRect(q + 0.5, cy - 5, 1, 10);
            continue;
        }
        const izq = b.que === 'hasta';
        x.globalAlpha = b.hay ? 1 : 0.55;
        x.fillRect(izq ? q - 2 : q + 0.5, arriba, 1.5, h - arriba);
        x.beginPath();
        x.roundRect(izq ? q - 9 : q + 1, cy - K.manija - 1, 8, 2 * K.manija + 2, izq ? [4, 0, 0, 4] : [0, 4, 4, 0]);
        x.fill();
        x.fillStyle = '#16211a';
        x.fillRect(izq ? q - 5.5 : q + 4.5, cy - 5, 1, 10);
        x.globalAlpha = 1;
    }
    if (suyo) {
        // El pedazo que se tocó: su marco y dos manijas grandes, para el dedo.
        const a = enX(suyo.va), b = enX(suyo.va + suyo.hasta - suyo.desde), T = s.tramos, hay = [T[suyo.i - 1]?.fuera, T[suyo.i + 1]?.fuera];
        x.strokeStyle = '#FFFFFF';
        x.lineWidth = 2;
        x.strokeRect(a, arriba + 1, b - a, h - arriba - 2);
        for (const [k, q] of [[0, a], [1, b]]) {
            x.fillStyle = hay[k] ? '#ffd34d' : '#FFFFFF';
            x.beginPath();
            x.roundRect(k ? q - 1 : q - 15, arriba, 16, h - arriba, k ? [0, 7, 7, 0] : [7, 0, 0, 7]);
            x.fill();
            x.fillStyle = '#16211a';
            x.fillRect(k ? q + 5 : q - 9, cy - 9, 2, 18);
        }
    }
    if (suLed()) dibujarLed(x, w, h, K, enX);
    // Los subtítulos.
    if (K.anchos || s.solapa !== 'grafica') for (const { id, sub } of losBloques()) {
        if (!sub) continue;
        const U = marcasEnPista(sub), aca = enElGancho() ? -1 : SU.cualVa(sub, s.t), mio = id === s.bloque;
        x.textBaseline = 'middle';
        sub.lineas.forEach((texto, i) => {
            const a = enX(U[i]), b = enX(U[i + 1]);
            if (b < 0 || a > w || b - a < 0.5) return;
            x.fillStyle = i === aca ? '#d2674a' : mio ? '#a34a35' : '#6b392c'; // los de otra frase, más apagados
            x.beginPath();
            x.roundRect(a + 0.5, K.subs, Math.max(1, b - a - 1), K.alto, 4);
            x.fill();
            if (b - a < 16) return;
            x.save();
            x.clip();
            x.fillStyle = '#FFFFFF';
            x.fillText(texto, Math.max(a, 0) + 5, K.subs + K.alto / 2 + 0.5);
            x.restore();
        });
    }
    // Los fotogramas clave.
    const aca = alCuadro(s.t);
    for (const k of clavesEnPista()) {
        const q = enX(k.u), y = h - 12, si = k.i === cual && Math.abs(k.t - aca) < CO.CERCA_DE_CLAVE;
        if (q < -8 || q > w + 8) continue;
        x.fillStyle = si ? '#ffd34d' : '#FFFFFF';
        x.strokeStyle = '#0a0f0c';
        x.lineWidth = 1.5;
        x.beginPath();
        x.moveTo(q, y - 7);
        x.lineTo(q + 7, y);
        x.lineTo(q, y + 7);
        x.lineTo(q - 7, y);
        x.closePath();
        x.fill();
        x.stroke();
    }
    x.fillStyle = '#ffd34d';
    const cur = enX(cursor());
    x.fillRect(cur - 1, 0, 2, h);
    x.beginPath();
    x.moveTo(cur - 6, 0);
    x.lineTo(cur + 6, 0);
    x.lineTo(cur, 8);
    x.fill();
}
// Las respuestas que salen, con su segundo en la pista: { a, u }.
// Qué parte de ese pedazo lleva la gráfica, en segundos de la pista.
function verdeEn(p, [desde, hasta]) {
    const b = p.va + p.hasta - p.desde;
    if (p.i < 0) return [Math.max(p.va, p.va + s.inicio + s.corre - p.desde), Math.min(b, p.va + s.fin + s.corre - p.desde)];
    return [Math.max(p.va, desde), Math.min(b, hasta)];
}
function respuestasEnPista() {
    const L = pista().filter((p) => p.i >= 0);
    return s.ronda.aciertos.flatMap((a) => {
        const t = a.momento + s.corre, p = L.find((x) => t >= x.desde - 1e-6 && t < x.hasta);
        return p ? [{ a, u: p.va + t - p.desde }] : [];
    });
}
// ---------- El cartel LED ----------
// (PF, 23/12/2026: «que yo desde acá, desde el editor, pueda ajustar también el tema del cartel LED».) En los juegos que lo tienen
// (`carteles`, con las cuentas de su motor). Acá se ve y se toca en el tiempo del terminado: dura lo que dice, con o sin cortes. En
// la ronda queda como siempre, { desde, hasta } en sus segundos, así en Rondas es el mismo.
const DURA_LED = 5; // lo que le pone PF
const suLed = () => s?.juego?.carteles ?? null;
const listaLed = () => suLed().limpiar(rondaCortada().r.carteles);
// De los segundos de la ronda cortada a los de la pista, y al revés.
function pistaLed() {
    const p = comienzo(), cero = p.va - rondaCortada().seg(p.desde), D = CO.duraPista(pista());
    return { aU: (t) => t + cero, deU: (u) => u - cero, desde: p.va, D };
}
// Los que se ven, con sus puntas en la pista: { i, x, a, b, sigue } (sigue: no tiene marcado cuándo se va).
function ledEnPista() {
    if (!suLed() || !s.ronda.carteles?.length) return [];
    const { aU, desde, D } = pistaLed(), v = listaLed();
    return v.map((x, i) => ({ i, x, a: aU(x.desde), b: Number.isFinite(x.hasta) ? aU(x.hasta) : v[i + 1] ? aU(v[i + 1].desde) : D, sigue: !Number.isFinite(x.hasta) })).filter((q) => q.b > desde && q.a < D);
}
// Guarda la lista, que viene en el tiempo del terminado. `de`: cómo estaba. El que no cambió de momento conserva el suyo, aunque
// caiga en algo borrado: si después se recupera ese pedazo, sigue en su lugar.
function ponerLed(lista, de = s.ronda.carteles) {
    const C = suLed(), r = s.ronda, { pasar } = rondaCortada(), { aU, desde: u0, D } = pistaLed(), L = pista(), p = comienzo(), z = L.at(-1);
    const enLaRonda = (t) => {
        const u = aU(t);
        return (u < u0 ? p.desde + u - u0 : u > D ? z.hasta + u - D : CO.dePista(L, u).t) - s.corre;
    };
    r.carteles = C.limpiar(lista.map((x) => {
        const desde = (de ?? []).find((o) => Math.abs(pasar(o.desde) - x.desde) < 0.011)?.desde ?? Math.max(0, enLaRonda(x.desde));
        return { ...x, desde, hasta: Number.isFinite(x.hasta) ? desde + x.hasta - x.desde : null };
    }));
    s.fin = duracionDeRonda(r);
    s.sinDibujar = true;
}
const coma = (v) => v.toFixed(1).replace('.', ',').replace(/,0$/, '');
function htmlLed() {
    const L = ledEnPista(), otros = L.some(({ x }) => Math.abs((x.hasta ?? Infinity) - x.desde - DURA_LED) > 0.05), { desde } = pistaLed();
    return `<p class="cam-titulo"><span class="ronda-rotulo">Cartel LED</span><small class="cam-parte">${L.length ? `sale ${L.length} ${L.length === 1 ? 'vez' : 'veces'}` : 'no sale'}</small></p>
  <button class="ronda-chico ronda-led" id="cam-led-aca" data-led="aca"><i></i><span></span> <kbd class="cam-compu">L</kbd></button>
  ${L.length ? `<div class="cam-led-lista">${L.map(({ i, a, x, sigue }) => `<div class="cam-led-uno"><button class="ronda-texto" data-led="ir:${i}" title="Ir a cuando sale">${minutos(Math.max(desde, a))}</button><div><button class="ronda-chico" data-led="menos:${i}" aria-label="Medio segundo menos">−</button><b>${sigue ? 'queda' : `${coma(x.hasta - x.desde)} s`}</b><button class="ronda-chico" data-led="mas:${i}" aria-label="Medio segundo más"${sigue ? ' disabled' : ''}>+</button></div><button class="ronda-texto rojo" data-led="sacar:${i}">Sacar</button></div>`).join('')}</div>
  ${otros ? `<button class="ronda-chico" data-led="todos">${L.length > 1 ? 'Todos' : 'Que dure'} ${L.length > 1 ? 'de ' : ''}${DURA_LED} segundos</button>` : ''}` : ''}
  <p class="ronda-nota">Dura lo que dice acá, aunque cortes. ${L.length ? `En la línea de tiempo es ${conDedo() ? 'la franja lila' : 'el carril lila'}: corré sus puntas, o arrastralo entero.` : `Sale ${DURA_LED} segundos.`}</p>`;
}
// El botón dice lo que va a pasar en el cursor; andando, se mira en cada cuadro.
function pintarBotonLed() {
    const b = document.getElementById('cam-led-aca');
    if (!b || !s.tramos) return;
    const puesto = !enElGancho() && Boolean(suLed().esta(listaLed(), pistaLed().deU(cursor()))), dice = puesto ? 'Se va el cartel acá' : 'Sale el cartel acá';
    b.disabled = enElGancho();
    if (b.children[1].textContent === dice) return;
    b.children[1].textContent = dice;
    b.classList.toggle('prendido', puesto);
}
// ---------- Los nombres ----------
// Corregir cómo sale uno sin volver a la ronda (juego.nombres; PF, 23/12/2026).
const losNombres = () => s.juego.nombres && Object.fromEntries(s.juego.nombres.lista(s.ronda).map((x) => [x.clave, x.nombre]));
async function vestirNombres(cuales) {
    const yo = s, r = s.ronda, ahora = losNombres(), todo = {};
    for (const [clave, texto] of Object.entries(cuales ?? {})) if (ahora[clave] !== undefined && ahora[clave] !== texto) {
        const cambios = s.juego.nombres.poner(r, clave, texto);
        Object.assign(r, cambios);
        Object.assign(todo, cambios);
    }
    if (!Object.keys(todo).length) return false;
    s.cortada = {};
    cambiarRonda(s.id, todo).catch(() => {});
    await s.juego.preparar(r).catch(() => {});
    if (s === yo) s.sinDibujar = true;
    return true;
}
async function ponerNombre(clave, texto) {
    anotar(`nombre${performance.now()}`);
    const yo = s;
    await vestirNombres({ [clave]: texto.replace(/\s+/g, ' ').trim() });
    if (s === yo) cambio();
}
function tocarLed(que, i) {
    if (enElGancho() && que === 'aca') return;
    const C = suLed(), v = listaLed(), k = Number(i), { aU, deU, desde } = pistaLed(), t = deU(cursor());
    if (que === 'ir') return s.video.pause(), irAPista(Math.max(desde, aU(v[k].desde)) + 0.002);
    const dura = (x) => (Number.isFinite(x.hasta) ? x.hasta - x.desde : DURA_LED + 0.5);
    anotar(`led${performance.now()}`);
    ponerLed(que === 'aca' ? (C.esta(v, t) ? C.tocar(v, t) : C.sumar(v, t, DURA_LED))
        : que === 'sacar' ? v.filter((_, j) => j !== k)
        : que === 'todos' ? C.durar(v, () => true, DURA_LED)
        : C.durar(v, (_, j) => j === k, dura(v[k]) + (que === 'mas' ? 0.5 : -0.5)));
    mostrar('grafica');
    cambio();
}
// En la línea: un carril lila con sus puntas (en el celular, en «Gráfica», arriba del sonido; en las otras solapas, una raya abajo).
function dibujarLed(x, w, h, K, enX) {
    for (const { a, b, x: uno, sigue } of ledEnPista()) {
        const q0 = Math.max(-8, enX(a)), q1 = Math.min(w + 8, enX(b));
        if (q1 <= 0 || q0 >= w) continue;
        x.fillStyle = suLed().color;
        if (!K.anchos && s.solapa !== 'grafica') {
            x.fillRect(q0, h - 9, q1 - q0, 3);
            continue;
        }
        x.beginPath();
        x.roundRect(q0 + 0.5, K.led, Math.max(2, q1 - q0 - 1), K.alto, 4);
        x.fill();
        x.fillStyle = '#2b2044';
        for (const q of [q0 + 4, q1 - 5.5]) if (q1 - q0 > 16) x.fillRect(q, K.led + 4, 1.5, K.alto - 8);
        if (q1 - q0 < 34) continue;
        x.save();
        x.clip();
        x.textBaseline = 'middle';
        x.fillText(sigue ? 'CARTEL' : `CARTEL · ${coma(uno.hasta - uno.desde)} s`, Math.max(q0, 0) + 10, K.led + K.alto / 2 + 0.5);
        x.restore();
    }
}
function ledCerca(x, y, enX, dedo, { led: arriba, alto }) {
    if (!suLed() || (dedo && s.solapa !== 'grafica') || y < arriba - (dedo ? 14 : 2) || y > arriba + alto + (dedo ? 14 : 3)) return null;
    const ancho = dedo ? 18 : 7;
    for (const { i, a, b } of ledEnPista()) {
        const q0 = enX(a), q1 = enX(b), borde = Math.min(ancho, (q1 - q0) * 0.3);
        if (x < q0 - ancho / 2 || x > q1 + ancho / 2) continue;
        return { que: 'led', i, cual: x < q0 + borde ? 'desde' : x > q1 - borde ? 'hasta' : 'todo', a, b, lista: listaLed() };
    }
    return null;
}
function correrLed({ i, cual, a, b, lista, carteles }, dt) {
    const C = suLed(), { deU, desde, D } = pistaLed();
    // Siempre desde como estaba al agarrarlo. Una punta que quedó afuera del video se corre desde el borde.
    s.ronda.carteles = carteles;
    ponerLed(cual === 'todo' ? C.correr(lista, i, dt, [deU(desde), deU(D)]) : C.mover(lista, i, cual, deU(entre((cual === 'desde' ? Math.max(a, desde) : Math.min(b, D)) + dt, desde, D)), deU(D)), carteles);
    dibujarOnda();
}
// Lo que se puede agarrar en la línea: { que: 'corte' | 'desde' | 'hasta', i, u, hay }.
function bordes() {
    const T = s.tramos;
    return pista().filter((p) => p.i >= 0).flatMap((p) => {
        const antes = T[p.i - 1], sigue = T[p.i + 1], out = [];
        if (antes && !antes.fuera) out.push({ que: 'corte', i: p.i, u: p.va });
        else out.push({ que: 'desde', i: p.i, u: p.va, hay: Boolean(antes) });
        if (!sigue || sigue.fuera) out.push({ que: 'hasta', i: p.i, u: p.va + p.hasta - p.desde, hay: Boolean(sigue) });
        return out;
    });
}
// Los fotogramas clave que se ven: { i, j, t, u } (i, el pedazo; j, cuál de los suyos).
const clavesEnPista = () => pista().flatMap((p) => ((p.i < 0 ? s.gancho : s.tramos[p.i]).claves ?? []).flatMap((k, j) => (k.t >= p.desde - 1e-3 && k.t < p.hasta ? [{ i: p.i, j, t: k.t, u: p.va + Math.max(0, k.t - p.desde) }] : [])));

function pintarReloj() {
    const r = document.getElementById('cam-reloj'), a = document.getElementById('cam-aguja');
    if (!r || !s?.dura || !s.tramos) return;
    const u = cursor(), D = CO.duraPista(pista());
    r.innerHTML = `<b>${minutos(u)}</b><small> / ${minutos(D)}</small>`;
    if (a) a.style.left = `${(100 * u) / D}%`;
    if (s.entera) {
        document.getElementById('cam-entera-reloj').textContent = `${minutos(u)} / ${minutos(D)}`;
        document.querySelector('#cam-entera-linea i').style.width = `${(100 * u) / D}%`;
    }
    const l = document.getElementById('cam-linea');
    l.setAttribute('aria-valuemax', D.toFixed(1));
    l.setAttribute('aria-valuenow', u.toFixed(1));
    l.setAttribute('aria-valuetext', minutos(u));
}
function pintarPlay() {
    const b = document.getElementById('cam-play');
    if (!b || !s) return;
    const anda = !s.video.paused;
    b.innerHTML = document.getElementById('cam-entera-play').innerHTML = anda ? iconoPausa : iconoPlay;
    b.setAttribute('aria-label', anda ? 'Pausa' : 'Reproducir');
    document.getElementById('cam-fija').classList.toggle('anda', anda);
}
// La línea entera: los pedazos pegados, dónde está la gráfica (verde), cada respuesta y el gancho.
function pintarLinea() {
    const l = document.getElementById('cam-linea');
    if (!l || !s.dura || !s.tramos) return;
    const L = pista(), D = CO.duraPista(L), en = (u) => `${((100 * entre(u, 0, D)) / D).toFixed(3)}%`, va = dondeVa();
    const franja = (clase, u0, u1) => `<i class="${clase}" style="left:${en(u0)};right:calc(100% - ${en(u1)})"></i>`;
    l.innerHTML = `${franja('cam-sale', 0, D)}${L.map((p) => { const [g0, g1] = verdeEn(p, va); return g1 > g0 ? franja('cam-verde', g0, g1) : ''; }).join('')}${ledEnPista().map(({ a, b }) => franja('cam-led-linea', a, b)).join('')}${respuestasEnPista().map((x) => `<i class="cam-marca" style="left:${en(x.u)}"></i>`).join('')}${L.slice(1).map((p) => `<i class="cam-corte" style="left:${en(p.va)}"></i>`).join('')}${L[0].i < 0 ? franja('cam-es-gancho', 0, L[0].hasta - L[0].desde) : ''}<i class="cam-aguja" id="cam-aguja"></i>`;
}

// ---------- El logo ----------
// El de Punto Fútbol o el de la marca, siempre en el mismo lugar (PF, 23/12/2026: «dejarlo seteado en una posición y no
// modificarla»): como lo pone él en CapCut, el PNG entero al 30 % del ancho, al medio, en Y 1500 (a 210 de los 1920 de alto).
// El de una marca, sin su margen y un poco más ancho, como en sus videos. Un PNG del tamaño del video (9:16) va a pantalla
// completa: sirve para los legales. El de Punto Fútbol
// viene con la app (PF, 23/12/2026: «para que también aparezca en el celular»), entero, sin perder nada; si en este equipo se
// eligió otro PNG, va ese. Los de las marcas quedan en este equipo, con las fotos (`logo:pf`, `logo:marca:…`).
const LOGO_PF = 'img/logo/punto-futbol.webp';
const LOGO = { y: 210 / 1920, pf: 0.3, ancho: 0.44, alto: 0.11 };
const esPF = (id) => id === 'logo:pf';
function logoGuardado(antes) {
    const v = antes ?? leerClave(CLAVE_LOGO);
    const id = String((antes ? antes.logo : v ? v.id : 'logo:pf') ?? ''); // la primera vez, el de Punto Fútbol
    return { logo: id, logoTam: entre(Number(antes ? antes.logoTam : v?.tam) || 1, 0.5, 1.6) };
}
async function leerLogos() {
    const yo = s, lista = await fotosQueEmpiezan('logo:');
    if (s !== yo) return;
    yo.logos = lista.map(({ clave, nombre, foto }) => ({ id: clave, nombre, foto }));
    if (!yo.logos.some((x) => esPF(x.id))) yo.logos.unshift({ id: 'logo:pf', nombre: 'Punto Fútbol', foto: LOGO_PF });
    await imagenDeLogo(yo.logos.find((x) => esPF(x.id))); // la línea va abajo de este también sin logo
    if (s !== yo) return;
    await cargarLogo();
    pintarBloqueLogo();
}
async function imagenDeLogo(uno) {
    if (uno.im) return;
    const im = new Image();
    im.src = uno.foto;
    await im.decode().catch(() => {});
    uno.im = im.naturalWidth ? im : null;
}
// Deja lista la imagen del logo elegido.
async function cargarLogo() {
    const yo = s, uno = s.logos?.find((x) => x.id === s.logo);
    if (!uno) {
        s.logoIm = null;
        s.sinDibujar = true;
        return;
    }
    await imagenDeLogo(uno);
    if (s !== yo || yo.logo !== uno.id) return;
    s.logoIm = uno.im;
    s.sinDibujar = true;
}
function htmlLogo() {
    const marcas = (s.logos ?? []).filter((x) => !esPF(x.id)), una = marcas.find((x) => x.id === s.logo);
    const chip = (id, texto) => `<button class="chip${s.logo === id ? ' activo' : ''}" role="radio" aria-checked="${s.logo === id}" data-logo="${esc(id)}">${esc(texto)}</button>`;
    const linea = (dato, si, texto, titulo) => `<button class="chip${si ? ' activo' : ''}" data-cam="${dato}" aria-pressed="${si}" title="${titulo}">${texto}</button>`;
    return `<div class="cam-logo-lado"><p class="ronda-rotulo">El logo</p>
  <div class="cam-chips" role="radiogroup" aria-label="El logo">${chip('', 'Sin logo')}${chip('logo:pf', 'Punto Fútbol')}${marcas.map((x) => chip(x.id, x.nombre)).join('')}<label class="chip cam-sube" title="Un PNG de 1080 × 1920 va a pantalla completa, para los legales">+ Marca<input type="file" accept="image/*" data-sube="marca" hidden></label></div>
  ${una && !esCompleto(una.im) ? `<label class="cam-barra"><span>Tamaño <b id="cam-logo-tam">${Math.round(s.logoTam * 100)} %</b></span><input type="range" data-barra="logo" min="50" max="160" step="1" value="${Math.round(s.logoTam * 100)}"></label>` : ''}
  ${una ? '<p class="ronda-nota"><button class="ronda-texto cam-en-linea" data-cam="borrar-logo">Borrar esta marca</button></p>' : esPF(s.logo) ? '<p class="ronda-nota"><label class="ronda-texto cam-en-linea">Cambiar el PNG<input type="file" accept="image/*" data-sube="pf" hidden></label></p>' : ''}
  ${s.logoAviso ? `<p class="ronda-nota rojo">${esc(s.logoAviso)}</p>` : ''}</div>
<div class="cam-logo-lado"><p class="ronda-rotulo">Las líneas</p>
  <div class="cam-chips cam-raya-fila">${linea('raya', !s.raya.no, 'Línea del logo', 'Marca hasta dónde llega el logo: arriba no va nada. Arrastrala en el video')}${linea('costados', s.costados, 'Costados', 'Los márgenes de la plantilla de las portadas')}${s.raya.no || s.raya.y === null ? '' : '<button class="ronda-texto" data-cam="raya-cero">Volver abajo del logo</button>'}</div>
  <p class="ronda-nota">Si la gráfica se pasa, la línea se pone roja. No salen en el video.</p></div>`;
}
function pintarBloqueLogo() {
    const caja = document.getElementById('cam-bloque-logo');
    if (caja) caja.innerHTML = htmlLogo();
}
const esCompleto = (im) => Boolean(im) && Math.abs(im.naturalWidth / im.naturalHeight - 9 / 16) < 0.006 && im.naturalHeight >= 960;
async function elegirLogo(id) {
    Object.assign(s, { logo: id, logoAviso: '' });
    guardarClave(CLAVE_LOGO, { id, tam: s.logoTam });
    await cargarLogo();
    guardarLuego();
    pintarBloqueLogo();
}
// Un PNG nuevo: sin el margen transparente (el de una marca), y no más grande de lo que hace falta para 4K.
async function subirLogo(archivo, que) {
    const yo = s, url = URL.createObjectURL(archivo), im = new Image();
    im.src = url;
    await im.decode().catch(() => {});
    if (s !== yo) return URL.revokeObjectURL(url);
    if (!im.naturalWidth) {
        URL.revokeObjectURL(url);
        s.logoAviso = 'No se pudo abrir esa imagen. Probá con el logo en PNG.';
        return pintarBloqueLogo();
    }
    const w = im.naturalWidth, h = im.naturalHeight, completo = esCompleto(im), tope = completo ? 3840 : 1800, k = Math.min(1, tope / Math.max(w, h));
    const c = achicado(im, Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))), x = c.getContext('2d', { willReadFrequently: true }), d = x.getImageData(0, 0, c.width, c.height).data;
    URL.revokeObjectURL(url);
    let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1, lleno = 0;
    for (let i = 3, n = 0; i < d.length; i += 4, n++) if (d[i] > 8) {
        const px = n % c.width, py = (n - px) / c.width;
        if (px < x0) x0 = px;
        if (px > x1) x1 = px;
        if (py < y0) y0 = py;
        if (py > y1) y1 = py;
        lleno++;
    }
    if (x1 < 0) {
        s.logoAviso = 'Esa imagen está vacía.';
        return pintarBloqueLogo();
    }
    let sale = c;
    if (que === 'marca' && !completo && (x0 || y0 || x1 < c.width - 1 || y1 < c.height - 1)) {
        sale = Object.assign(document.createElement('canvas'), { width: x1 - x0 + 1, height: y1 - y0 + 1 });
        sale.getContext('2d').drawImage(c, -x0, -y0);
    }
    const id = que === 'pf' ? 'logo:pf' : `logo:marca:${Date.now()}`, foto = sale.toDataURL('image/png'), nombre = que === 'pf' ? 'Punto Fútbol' : archivo.name.replace(/\.[^.]+$/, '').slice(0, 24) || 'Marca';
    try {
        await guardarFoto(id, foto, { nombre, fecha: Date.now() });
    } catch {
        if (s === yo) s.logoAviso = 'No se pudo guardar el logo (¿falta lugar?).';
        return s === yo && pintarBloqueLogo();
    }
    if (s !== yo) return;
    s.logos = [...(s.logos ?? []).filter((x) => x.id !== id), { id, nombre, foto }];
    await elegirLogo(id);
    if (s === yo && lleno === c.width * c.height) {
        s.logoAviso = 'Ese archivo tiene fondo: va a salir con el rectángulo. Usá uno con fondo transparente.';
        pintarBloqueLogo();
    }
}
async function borrarLogo() {
    const uno = s.logos.find((x) => x.id === s.logo);
    if (!uno || !confirm(`¿Borrar el logo de «${uno.nombre}» de este equipo? En las rondas que lo usan deja de salir.`)) return;
    await borrarFoto(uno.id).catch(() => {});
    s.logos = s.logos.filter((x) => x !== uno);
    elegirLogo('');
}
// La imagen en ese tamaño, achicada de a mitades: de una sola vez los bordes quedan serruchados.
function achicado(im, w, h) {
    let de = im, a = im.naturalWidth ?? im.width, b = im.naturalHeight ?? im.height;
    for (;;) {
        const ultimo = a / 2 < w || b / 2 < h, na = ultimo ? w : Math.round(a / 2), nb = ultimo ? h : Math.round(b / 2);
        const c = Object.assign(document.createElement('canvas'), { width: na, height: nb }), x = c.getContext('2d');
        x.imageSmoothingQuality = 'high';
        x.drawImage(de, 0, 0, na, nb);
        if (ultimo) return c;
        [de, a, b] = [c, na, nb];
    }
}
// Cuánto mide ese logo en un video de ese tamaño.
function medidaLogo(im, id, tam, ancho, alto) {
    const iw = im.naturalWidth, ih = im.naturalHeight;
    if (esCompleto(im)) return [ancho, alto];
    if (esPF(id)) return [LOGO.pf * ancho, (LOGO.pf * ancho * ih) / iw];
    const k = Math.min((LOGO.ancho * ancho) / iw, (LOGO.alto * alto) / ih) * tam;
    return [iw * k, ih * k];
}
function dibujarLogo(c, ancho, alto) {
    const im = s?.logoIm;
    if (!im) return;
    const [w, h] = medidaLogo(im, s.logo, s.logoTam, ancho, alto).map((x) => Math.max(1, Math.round(x)));
    if (s.logoHoja?.im !== im || s.logoHoja.w !== w || s.logoHoja.h !== h) s.logoHoja = { im, w, h, c: achicado(im, w, h) };
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(s.logoHoja.c, Math.round((ancho - w) / 2), esCompleto(im) ? 0 : Math.round(LOGO.y * alto - h / 2));
}
// En la vista va en su propio lienzo, abajo del de la gráfica, y se dibuja solo si cambió.
// ---------- La línea del logo ----------
// (PF, 23/12/2026: «una línea horizontal que arranque justamente donde termina el logo, y que me deje a mí moverla. Que
// siempre tenga un botón de reset… si no tengo el logo de Punto Fútbol, que más o menos se respete el formato».) Una guía:
// arriba de ella no va nada, y no sale en el video. Sola, va abajo de lo que se ve del logo elegido; sin logo (o con uno a
// pantalla completa), abajo del de Punto Fútbol. A mano queda
// donde se la deja, en todas las rondas: `pfc:camara:linea` = { y (de 0 a 1, o null si va sola), no (apagada) }.
const RAYA = { aire: 10 / 1920, min: 0.02, max: 0.6 };
function leerRaya() {
    const v = leerClave(CLAVE_RAYA);
    return { y: Number.isFinite(v?.y) ? entre(v.y, RAYA.min, RAYA.max) : null, no: Boolean(v?.no) };
}
// Hasta dónde se ve la imagen, de arriba a abajo (de 0 a 1): un PNG suele traer aire transparente.
function hastaDondeSeVe(uno) {
    if (uno.fondo) return uno.fondo;
    const w = 240, h = Math.max(1, Math.round((w * uno.im.naturalHeight) / uno.im.naturalWidth)), c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(uno.im, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data;
    let i = d.length - 1;
    while (i > 0 && d[i] <= 40) i -= 4;
    return (uno.fondo = i > 0 ? (Math.floor((i - 3) / 4 / w) + 1) / h : 1);
}
function rayaSola() {
    const sirve = (x) => x?.im && !esCompleto(x.im), L = s.logos ?? [];
    const uno = [L.find((x) => x.id === s.logo), L.find((x) => esPF(x.id))].find(sirve);
    if (!uno) return LOGO.y + LOGO.alto / 2 + RAYA.aire;
    const [, h] = medidaLogo(uno.im, uno.id, uno.id === s.logo ? s.logoTam : 1, 1080, 1920);
    return entre(LOGO.y + (h / 1920) * (hastaDondeSeVe(uno) - 0.5) + RAYA.aire, RAYA.min, RAYA.max);
}
const rayaAca = () => s.raya.y ?? rayaSola();
function pintarRaya() {
    const caja = document.getElementById('cam-raya');
    if (!caja) return;
    const top = `${(rayaAca() * 100).toFixed(3)}%`;
    if (caja.style.top !== top) caja.style.top = top;
    caja.hidden = s.raya.no;
    caja.querySelector('button').hidden = s.raya.y === null;
}
function ponerRaya(cambios) {
    Object.assign(s.raya, cambios);
    guardarClave(CLAVE_RAYA, s.raya);
    pintarRaya();
}
// Se arrastra. Cerca de su lugar, abajo del logo, se pega y vuelve a ir sola.
function manejarRaya(el) {
    const caja = el.closest('.cam-raya');
    let agarre = 0;
    deslizar(el, (e, empieza) => {
        if (empieza) agarre = e.offsetY;
        caja.classList.add('mueve');
        const alto = caja.parentElement.clientHeight, y = entre((caja.offsetTop + e.offsetY - agarre) / alto, RAYA.min, RAYA.max);
        s.raya.y = Math.abs(y - rayaSola()) * alto < 5 ? null : y;
        pintarRaya();
    }, () => {
        caja.classList.remove('mueve');
        ponerRaya({});
        pintarBloqueLogo();
    });
}
// ---------- Los costados ----------
// (PF, 23/12/2026: «que también estén las líneas laterales de la plantilla… así podemos chequear que nada sobrepase esos
// límites».) Los de «Plantilla PORTADA.png» (3375 × 6000): la ventana va de 143 a 3232, o sea 46 de los 1080 de cada lado. Fijos,
// prendidos hasta que se apaguen (`pfc:camara:costados` = { no }).
const COSTADO = 143 / 3375;
// Qué línea pasa lo que se está viendo, la gráfica o el texto: { raya, izq, der }. Lo transparente (las sombras) no cuenta.
function loQueSePasa() {
    const c = document.getElementById('cam-grafica'), nada = { raya: false, izq: false, der: false };
    if (!c?.width || (s.raya.no && !s.costados)) return nada;
    // Se mira en una copia: leer seguido el lienzo de la vista lo vuelve lento.
    const w = c.width, h = c.height, x = (s.copia ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true }));
    Object.assign(x.canvas, { width: w, height: h });
    x.drawImage(c, 0, 0);
    const m = Math.max(1, Math.floor(COSTADO * w)), alto = Math.floor(rayaAca() * h);
    const hay = (a, b, an, al, cuantos) => {
        if (al < 1) return false;
        const d = x.getImageData(a, b, an, al).data;
        let n = 0;
        for (let i = 3; i < d.length; i += 4) if (d[i] > 120 && ++n > cuantos) return true;
        return false;
    };
    const lado = (a) => s.costados && hay(a, 0, m, h, h * 0.01);
    return { raya: !s.raya.no && hay(0, 0, w, alto, w), izq: lado(0), der: lado(w - m) };
}
// Con el video parado, la línea que se pasa queda roja.
function pintarLimites() {
    if (!s?.video || !s.dura) return;
    const p = loQueSePasa(), [izq, der] = document.querySelectorAll('#cam-costados i');
    document.getElementById('cam-raya')?.classList.toggle('pasa', p.raya);
    izq?.classList.toggle('pasa', p.izq);
    der?.classList.toggle('pasa', p.der);
}
// Al soltar la gráfica, además, lo dice.
function mirarLimites() {
    const p = loQueSePasa(), que = [p.raya && 'la línea del logo', (p.izq || p.der) && 'los costados'].filter(Boolean);
    if (que.length) avisito(`La gráfica pasa ${que.join(' y ')}`);
}
function pintarLogo(w, h) {
    const c = document.getElementById('cam-logo'), como = `${s.logoIm ? s.logo : ''}|${s.logoTam}|${w}`;
    if (!c || c.dataset.como === como) return;
    c.dataset.como = como;
    Object.assign(c, { width: w, height: h });
    dibujarLogo(c.getContext('2d'), w, h);
}

// ---------- Los subtítulos ----------
// Al principio eran solo los del comienzo; ahora puede haber más, en cualquier parte del video (PF, 24/12/2026: «la entrevista se hizo en
// inglés… si se explaya mucho, yo podría ponerle el subtítulo»). Cada frase es un bloque { id, frase, sub, desde, cortos } (id null: la del
// comienzo). s.frase, s.sub, s.desde y s.cortos son los del que se está tocando (s.bloque) y s.guardados, los demás: así todo lo de acá
// abajo sirve igual para cualquiera. Los que no son del comienzo comparten el tamaño y la altura, y no se pisan entre ellos.
const activo = () => ({ id: s.bloque, frase: s.frase, sub: s.sub, desde: s.desde, cortos: s.cortos });
const cuandoVa = (b) => (b.id === null ? -1 : b.sub?.marcas[0] ?? b.desde ?? 0);
const losBloques = () => [...(s.guardados ?? []), activo()].sort((a, b) => cuandoVa(a) - cuandoVa(b));
const losSubs = () => losBloques().map((b) => b.sub).filter(Boolean);
function elegirBloque(id) {
    if (id === s.bloque) return;
    const todos = [...s.guardados, activo()].filter((b) => b.id === null || b.sub), nuevo = todos.find((b) => b.id === id) ?? { id: null, frase: '', sub: null };
    s.guardados = todos.filter((b) => b.id !== nuevo.id && (b.id !== null || b.sub || b.frase));
    Object.assign(s, { bloque: nuevo.id, frase: nuevo.frase, sub: nuevo.sub, desde: nuevo.desde, cortos: nuevo.cortos, linea: 0, tijera: false });
}
// Uno nuevo donde está el cursor (si ahí ya hay uno, ese).
function bloqueNuevo() {
    if (enElGancho()) irA(primera());
    s.video.pause();
    const t = alCuadro(s.t), ya = losBloques().find((b) => b.sub && t >= b.sub.marcas[0] - 0.001 && t < b.sub.marcas.at(-1) - 0.001);
    anotar(`nuevo${performance.now()}`);
    if (ya) elegirBloque(ya.id);
    else {
        elegirBloque(null);
        if (s.sub || s.frase) s.guardados = [...s.guardados, activo()];
        Object.assign(s, { bloque: `b${Date.now().toString(36)}`, frase: '', sub: null, desde: t, cortos: undefined, linea: 0, tijera: false });
    }
    cambio();
    document.getElementById('cam-frase')?.focus({ preventScroll: true });
}
// Las frases que trae el juego con su momento (`frases`, en js/juegos-ronda.js; PF, 24/12/2026: la consigna de cada fila de «5, 4, 3, 2,
// 1»): se ponen solas como subtítulos generales, cada una donde arranca y repartida con el sonido, y después se corrigen como cualquiera.
// Una sola vez: la que se sacó no vuelve (s.frasesPuestas, que queda en la ronda). Devuelve si puso alguna.
const LEER = 0.4;
function ponerFrasesDelJuego() {
    const lista = s.juego.frases?.(s.ronda) ?? [];
    if (!lista.length || !s.tramos || !s.onda) return false;
    const estaba = s.bloque, sale = CO.loQueSale(s.tramos);
    let puso = false;
    for (const f of lista) {
        const t = alCuadro(f.desde + s.corre), texto = String(f.texto ?? '').trim();
        if (!texto || !Number.isFinite(t) || s.frasesPuestas.includes(f.id) || losBloques().some((b) => b.id === f.id)) continue;
        if (!sale.some((x) => t >= x.desde - 0.001 && t < x.hasta - 0.3)) continue; // quedó afuera de lo que sale: si después entra, se pone
        s.frasesPuestas = [...s.frasesPuestas, f.id];
        if (losBloques().some((b) => b.sub && t >= b.sub.marcas[0] - 0.001 && t < b.sub.marcas.at(-1))) continue; // ahí ya hay un subtítulo
        elegirBloque(null);
        if (s.sub || s.frase) s.guardados = [...s.guardados, activo()];
        Object.assign(s, { bloque: f.id, frase: texto, sub: null, desde: t, cortos: undefined, linea: 0, tijera: false });
        repartirFrase();
        // Si se sabe hasta dónde puede llegar (antes de la primera respuesta) y se pasa, termina ahí. Sin lugar para leerla (menos de
        // `LEER` segundos: la fila no se marcó y arranca pegada a la respuesta) no se pone; queda para cuando lo tenga.
        const tope = Number.isFinite(f.hasta) ? f.hasta + s.corre : Infinity;
        if (s.sub && s.sub.marcas.at(-1) > tope) {
            if (tope - s.sub.marcas[0] >= LEER) repartirFrase(null, CO.enPista(pista(), tope, false));
            else s.sub = null;
        }
        if (s.sub) puso = true;
        else s.frasesPuestas = s.frasesPuestas.filter((x) => x !== f.id);
    }
    if (!puso) return false;
    elegirBloque(estaba);
    s.sinDibujar = true;
    guardarLuego();
    return true;
}
// Hasta cuántas letras entran en cada subtítulo: al comienzo, cortitos; una traducción se lee mejor con unas palabras más.
const LARGO = 22;
const enLineas = () => SU.partir(s.frase, s.bloque && !s.cortos ? LARGO : undefined);
// Los del comienzo:
// (PF, 23/12/2026: «agregarle subtítulos solamente al comienzo… es lo último que me faltaría».) Las cuentas y el dibujo, en
// js/subtitulos.js. Se escribe la frase y se reparte sola desde donde arranca el video (después del gancho), con el sonido.
// Después, cada línea se corre: con «Aparece acá» y «Se va acá», o en la línea de tiempo. s.frase: lo escrito; s.sub: { lineas,
// marcas, tam, y, pareja, sola } (pareja: nadie corrió una línea a mano, así que al decir dónde empieza o termina la frase se
// reparten todas de nuevo; sola: se repartió sin el sonido, y se vuelve a repartir cuando está).
const SUBS = { arriba: 16, alto: 17 };
function textoGuardado(antes) {
    const sano = (g) => g && Array.isArray(g.lineas) && g.lineas.length && g.marcas?.length === g.lineas.length + 1 && g.marcas.every(Number.isFinite);
    const guardados = (Array.isArray(antes?.otrosSubtitulos) ? antes.otrosSubtitulos : []).filter((g) => sano(g) && typeof g.id === 'string')
        .map((g) => ({ id: g.id, frase: String(g.frase ?? g.lineas.join('\n')), cortos: g.cortos || undefined, sub: { lineas: g.lineas, marcas: g.marcas, ...(g.pareja ? { pareja: true } : {}), ...medidasTexto(g) } }));
    const g = antes?.subtitulos, bien = sano(g);
    const frasesPuestas = (Array.isArray(antes?.frasesPuestas) ? antes.frasesPuestas : []).filter((x) => typeof x === 'string');
    return { frase: String(g?.frase ?? g?.lineas?.join('\n') ?? ''), sub: bien ? { lineas: g.lineas, marcas: g.marcas, ...(g.pareja ? { pareja: true } : {}), ...medidasTexto(g) } : null, linea: 0, bloque: null, desde: undefined, cortos: undefined, guardados, frasesPuestas };
}
// El tamaño y la altura: los de la ronda o, si no, los de la última vez. Los que no son del comienzo tienen los suyos en cada juego
// (dependen de dónde está la gráfica): los de otro que ya haya en este video, los de la última vez o los que dice el juego.
function medidasDeAntes() {
    const g = leerClave(CLAVE_TEXTO);
    if (!s || (!s.bloque && !s.juego?.textoY)) return g; // en los que la gráfica va al medio, el del comienzo también tiene su lugar
    return (s.bloque && s.guardados.find((b) => b.id && b.sub)?.sub) || (g?.otros?.[s.ronda.juego] ?? { tam: g?.tam, y: s.juego.textoY ?? g?.y });
}
function medidasTexto(g = medidasDeAntes()) {
    const de = (k) => entre(Number.isFinite(g?.[k]) ? g[k] : SU.COMO_CAPCUT_TEXTO[k], SU.LIMITES[k].min, SU.LIMITES[k].max);
    return { tam: de('tam'), y: de('y') };
}
// La cámara y la pista: los subtítulos van con lo que sale, no con el gancho.
const comienzo = () => pista().find((p) => p.i >= 0);
const enCamara = (u) => {
    const x = CO.dePista(pista(), Math.max(comienzo().va, u - 1e-4));
    return x.t + 1e-4;
};
const marcasEnPista = (sub = s.sub) => sub.marcas.map((t) => CO.enPista(pista(), t, false));
// El sonido desde el segundo `va` de la pista, de a centésimas (null: todavía no está).
function ondaDesde(va, D) {
    if (!s.onda) return null;
    const onda = new Float32Array(Math.ceil(Math.min(12, D) * 100));
    for (let k = 0; k < onda.length; k++) onda[k] = s.onda[Math.round(CO.dePista(pista(), va + k / 100).t * 100)] ?? 0;
    return onda;
}
// Reparte la frase desde el segundo `u` de la pista (de entrada, donde arranca) y, si se sabe, hasta `fin`.
function repartirFrase(u = null, fin = null) {
    const lineas = enLineas(), L = pista(), desde = s.sub?.marcas[0] ?? s.desde;
    if (s.bloque) s.desde = desde;
    if (!lineas.length || !s.tramos) return void (s.sub = null);
    const va = u ?? (s.bloque ? CO.enPista(L, desde, false) : comienzo().va);
    // Hasta donde empieza la frase que sigue.
    const sigue = s.guardados.filter((b) => b.sub).map((b) => CO.enPista(L, b.sub.marcas[0], false)).filter((x) => x > va + 0.05);
    const D = Math.min(CO.duraPista(L), ...sigue) - va;
    const onda = ondaDesde(va, D);
    const marcas = SU.repartir(lineas, 0, onda, D, fin === null ? null : fin - va).map((x) => alCuadro(enCamara(va + Math.min(x, D))));
    s.sub = { lineas, marcas, ...medidasTexto(s.sub ?? undefined), pareja: true, ...(onda ? {} : { sola: true }) };
}
// La línea de tiempo, más de cerca: cada subtítulo dura menos de medio segundo.
const deCerca = () => (s.ventana = Math.min(s.ventana, s.bloque && s.sub ? Math.max(4, (s.sub.marcas.at(-1) - s.sub.marcas[0]) * 1.6) : 4));
// Mientras se escribe: si quedan las mismas líneas, cambia el texto y no se mueve nada.
function escribirFrase(texto) {
    anotar('frase');
    s.frase = SU.seguirEscribiendo(s.frase, s.escrito, texto);
    s.escrito = texto;
    s.tijera = false;
    const lineas = enLineas();
    if (s.sub && lineas.length === s.sub.lineas.length) s.sub = { ...s.sub, lineas };
    else {
        repartirFrase();
        deCerca();
    }
    s.sinDibujar = true;
    guardarLuego();
    pintarTexto();
    dibujarOnda();
}
function ponerFrase(texto) {
    s.tijera = false;
    anotar(`frase${performance.now()}`);
    s.frase = texto;
    repartirFrase();
    deCerca();
    cambio();
    irALinea(0);
}
// Las frases que ya se usaron en este juego, para no escribirlas de nuevo.
function recordarFrase() {
    const g = leerClave(CLAVE_TEXTO) ?? {}, id = s.ronda.juego, una = (losBloques().find((b) => b.id === null)?.frase ?? '').replace(/^\s+|[^\S\n]+$/g, ''); // con cómo se partió a mano
    if (!una) return;
    guardarClave(CLAVE_TEXTO, { ...g, frases: { ...g.frases, [id]: [una, ...(g.frases?.[id] ?? []).filter((x) => x !== una)].slice(0, 4) } });
}
function ponerTexto(cambios) {
    if (!s.sub) return;
    anotar('texto');
    s.sub = { ...s.sub, ...cambios };
    Object.assign(s.sub, medidasTexto(s.sub));
    const g = leerClave(CLAVE_TEXTO) ?? {}, medidas = { tam: s.sub.tam, y: s.sub.y };
    if (s.bloque) {
        // Todos los que no son del comienzo van iguales.
        s.guardados = s.guardados.map((b) => (b.id && b.sub ? { ...b, sub: { ...b.sub, ...medidas } } : b));
    }
    if (s.bloque || s.juego.textoY) guardarClave(CLAVE_TEXTO, { ...g, otros: { ...g.otros, [s.ronda.juego]: medidas } });
    else guardarClave(CLAVE_TEXTO, { ...g, ...medidas });
    for (const k of Object.keys(cambios)) {
        const barra = document.querySelector(`[data-barra="sub-${k}"]`), numero = document.querySelector(`[data-num="${k}"]`), v = s.sub[k];
        if (barra && Number(barra.value) !== v) barra.value = v;
        if (numero) numero.value = v;
    }
    const igualar = document.getElementById('cam-igualar');
    if (igualar) igualar.hidden = todosIguales();
    s.sinDibujar = true;
    guardarLuego();
}
// Hasta dónde se pueden correr: lo que sale, sin pisar las otras frases.
const puntas = () => {
    const L = CO.loQueSale(s.tramos), yo = s.sub?.marcas[0] ?? s.desde ?? 0, otros = s.guardados.filter((b) => b.sub).map((b) => b.sub.marcas);
    return [Math.max(L[0].desde, ...otros.filter((m) => m[0] < yo).map((m) => m.at(-1))), Math.min(L.at(-1).hasta, ...otros.filter((m) => m[0] > yo).map((m) => m[0]))];
};
function ponerMarcas(marcas) {
    s.sub = { ...s.sub, marcas: marcas.map(alCuadro) };
    delete s.sub.sola;
    delete s.sub.pareja;
    s.sinDibujar = true;
}
function irALinea(i) {
    if (!s.sub) return;
    s.linea = entre(i, 0, s.sub.lineas.length - 1);
    s.video.pause();
    irAPista(marcasEnPista()[s.linea] + 0.002);
    pintarTexto();
}
// Tocar entre dos palabras: juntar el subtítulo i con el que sigue o separarlo después de n palabras. Los demás no se mueven.
function cortarTexto(i, n) {
    if (!s.sub?.lineas[i]) return;
    anotar(`corte${performance.now()}`);
    const cuando = (dos, a, b) => {
        const u = CO.enPista(pista(), a, false), v = CO.enPista(pista(), b, false);
        return v - u < 0.02 ? (a + b) / 2 : alCuadro(enCamara(u + SU.repartir(dos, 0, ondaDesde(u, v - u + 0.2), v - u, v - u)[1]));
    };
    Object.assign(s.sub, n ? SU.separar(s.sub, i, n, cuando) : SU.juntar(s.sub, i));
    s.frase = SU.escrita(s.sub.lineas);
    s.tijera = true;
    cambio();
    irALinea(i);
}
function tocarTexto(que) {
    if (que === 'fuera') {
        anotar(`fuera${performance.now()}`);
        Object.assign(s, { sub: null, frase: '', linea: 0 });
        if (s.bloque) elegirBloque(null);
        return cambio();
    }
    if (que === 'nuevo') return bloqueNuevo();
    if (!s.sub) return;
    if (que === 'iguales') return igualarTextos();
    if (que === 'oir') {
        irAPista(Math.max(0, marcasEnPista()[0] - 0.3));
        if (s.video.paused) reproducir();
        return;
    }
    anotar(`${que}${performance.now()}`);
    const { marcas, lineas } = s.sub, i = entre(s.linea ?? 0, 0, lineas.length - 1), t = alCuadro(s.t), [a, b] = puntas(), enLaPista = (x) => CO.enPista(pista(), x, false);
    if (que === 'cortos' || que === 'largos') {
        // De a pocas palabras o con más: se parte de nuevo, y dura lo mismo.
        s.cortos = que === 'cortos' || undefined;
        s.frase = SU.deCorrido(s.frase);
        repartirFrase(enLaPista(marcas[0]), enLaPista(marcas.at(-1)));
        s.linea = 0;
    } else if (s.bloque && s.sub.pareja && (que === 'empieza' || que === 'termina')) {
        // Mientras no se corrió ninguna línea a mano, es la frase entera la que arranca o termina ahí.
        const de = que === 'empieza' ? entre(t, a, b) : marcas[0], hasta = que === 'termina' ? entre(t, a, b) : Math.min(b, de + marcas.at(-1) - marcas[0]);
        if (hasta > de + lineas.length * SU.MINIMO) repartirFrase(enLaPista(de), enLaPista(hasta));
    } else if (que === 'partir') {
        s.frase = SU.deCorrido(s.frase);
        repartirFrase();
        s.linea = 0;
    } else if (que === 'capcut') ponerTexto({ ...SU.COMO_CAPCUT_TEXTO });
    else if (que === 'solo') repartirFrase();
    else if (que === 'empieza' && i === 0 && s.sub.pareja) repartirFrase(CO.enPista(pista(), t, false), CO.enPista(pista(), t + marcas.at(-1) - marcas[0], false));
    else if (que === 'termina' && i === lineas.length - 1 && s.sub.pareja && t > marcas[0] + lineas.length * SU.MINIMO) repartirFrase(marcasEnPista()[0], CO.enPista(pista(), t, false));
    else if (que === 'empieza') ponerMarcas(SU.correrMarca(marcas, i, t, a, b));
    else if (que === 'termina') ponerMarcas(i === lineas.length - 1 && t > marcas[i] + SU.MINIMO ? SU.correrMarca(marcas, i + 1, t, a, b) : i === lineas.length - 1 ? SU.terminarEnMarca(marcas, t, b) : SU.correrMarca(marcas, i + 1, t, a, b));
    cambio();
}
// En la línea de tiempo: se agarra el borde de una línea o, por el medio, todas juntas. Con el dedo, solo en su solapa.
function subCerca(x, y, enX, dedo, { subs: arriba, alto }) {
    if ((dedo && s.solapa !== 'texto') || y < arriba - (dedo ? 14 : 2) || y > arriba + alto + (dedo ? 14 : 3)) return null;
    // Primero, la que se está tocando; después, las otras.
    for (const b of [activo(), ...s.guardados]) {
        const hay = b.sub && bordeCerca(b.sub, x, enX, dedo);
        if (hay) return { ...hay, bloque: b.id };
    }
    return null;
}
function bordeCerca(sub, x, enX, dedo) {
    const X = marcasEnPista(sub).map(enX), n = X.length - 1, j = X.map((q, k) => [Math.abs(q - x), k]).sort((p, q) => p[0] - q[0])[0];
    const linea = entre(X.findLastIndex((q) => x >= q), 0, n - 1), adentro = x > X[0] && x < X[n];
    if (j[0] < Math.min(dedo ? 16 : 6, adentro ? (X[linea + 1] - X[linea]) * 0.3 : 99) && (j[1] > 0 || x < X[0] + 3)) return { que: 'sub', j: j[1], linea };
    return adentro ? { que: 'sub', j: -1, linea } : null;
}
function correrSub({ j, marcas, linea, pareja }, dt) {
    const [a, b] = puntas(), L = pista();
    s.linea = j > 0 && j < marcas.length - 1 ? j : linea;
    // El final de una frase que no es del comienzo: se estira o se achica entera, mientras no se haya corrido una línea a mano.
    if (s.bloque && pareja && (j < 0 || j === 0 || j === marcas.length - 1)) {
        ponerMarcas(j > 0 ? SU.terminarEnMarca(marcas, enCamara(CO.enPista(L, marcas[j], false) + dt), b) : SU.correrTodo(marcas, dt, a, b));
        s.sub.pareja = true;
        return dibujarOnda();
    }
    ponerMarcas(j < 0 ? SU.correrTodo(marcas, dt, a, b) : SU.correrMarca(marcas, j, enCamara(CO.enPista(L, marcas[j], false) + dt), a, b));
    dibujarOnda();
}
// ¿Ese punto del video (de 0 a 1) cae en el subtítulo que se ve?
function enElTexto(x, y) {
    const b = enElGancho() ? null : [activo(), ...s.guardados].find((q) => q.sub && SU.cualVa(q.sub, s.t) >= 0);
    if (!b) return false;
    if (elTexto(b.sub, x, y)) return elegirBloque(b.id), true;
    return false;
}
function elTexto(sub, x, y) {
    const cy = 0.5 - sub.y / 3840, alto = (sub.tam * 0.0046 * 9) / 16;
    return Math.abs(y - cy) < alto * 0.75 + 0.008 && Math.abs(x - 0.5) < (sub.lineas[SU.cualVa(sub, s.t)].length * sub.tam * 0.0046 * 0.7) / 2 + 0.03;
}
const trazoSub = (d) => `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONO_APARECE = trazoSub('<path d="M5 5v14M10 12h10M16 8l4 4-4 4"/>'), ICONO_SE_VA = trazoSub('<path d="M19 5v14M4 12h10M10 8l4 4-4 4"/>');
const ICONO_OIR = trazoSub('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>'), ICONO_TACHO = trazoSub('<path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7M10.5 11v5M13.5 11v5"/>');
const ICONO_TIJERA = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/></svg>';
function datoTexto() {
    const n = losSubs().length;
    return n > 1 ? `${n} frases` : n ? esc(losSubs()[0].lineas.join(' ')) : 'No';
}
// Las frases que hay, como solapas: cuándo sale cada una y qué dice.
function htmlBloques() {
    const cuando = (b) => minutos(Math.max(0, CO.enPista(pista(), cuandoVa(b), false))), todos = losBloques(), con = todos.some((b) => b.id === null) ? todos : [{ id: null, frase: '' }, ...todos];
    return con.map((b) => `<button class="cam-tapa${b.id === s.bloque ? ' activo' : ''}" data-bloque="${b.id ?? ''}" aria-pressed="${b.id === s.bloque}"><small>${b.id === null ? 'Al comienzo' : cuando(b)}</small><span>${esc(SU.deCorrido(b.frase ?? '') || (b.id === null ? 'Sin subtítulo' : 'Escribilo'))}</span></button>`).join('');
}
function htmlTexto() {
    s.escrito = SU.deCorrido(s.frase); // de corrido: cómo está partida se ve y se cambia abajo
    const frases = [...new Set([...(leerClave(CLAVE_TEXTO)?.frases?.[s.ronda.juego] ?? []), s.juego.frase?.(s.ronda)].filter(Boolean))].slice(0, 4);
    const que = s.bloque ? 'Sacar esta frase' : 'Sacar el del comienzo';
    return `${s.tramos ? `<div class="cam-sub-frases"><div class="cam-las-frases" id="cam-las-frases" role="group" aria-label="Las frases">${htmlBloques()}</div><button class="cam-suma" data-cam="sub-nuevo" title="Un subtítulo donde está el cursor, en cualquier parte del video"><b>+</b> Subtítulo<span> general</span></button></div>` : ''}<div class="cam-sub-escribe"><textarea id="cam-frase" class="cam-frase" rows="1" maxlength="${s.bloque ? 400 : 160}" placeholder="${s.bloque ? 'Lo que se lee desde el cursor' : 'Lo que se dice al comienzo'}" aria-label="${s.bloque ? 'Lo que se lee desde acá' : 'La frase del comienzo'}" autocomplete="off" spellcheck="false">${esc(s.escrito)}</textarea><button class="cam-sub-sacar" data-cam="sub-fuera" title="${que}" aria-label="${que}"${s.sub || s.bloque ? '' : ' hidden'}>${ICONO_TACHO}</button></div>
  <div class="cam-adentro" id="cam-texto-abajo">${s.sub ? htmlLineas() : s.bloque ? '<p class="ronda-nota">Sale donde está el cursor y se parte sola. Después llevá el cursor a donde termina de hablar y tocá «Se va acá».</p>' : `${frases.length ? `<div class="cam-chips cam-frases">${frases.map((x) => `<button class="chip" data-frase="${esc(x)}">${esc(x.replace(/\n/g, ' '))}</button>`).join('')}</div>` : ''}<p class="ronda-nota">Escribila una vez: se parte sola y se reparte mientras la dicen.</p>`}</div>`;
}
// El tamaño y la altura, con su número para leerlo o escribirlo (PF, 24/12/2026: «que uno pueda ver cuánta altura tiene cada uno, en números»):
// los mismos números que en CapCut.
const medida = (k, rotulo, paso, v) => `<div class="cam-barra cam-medida"><span>${rotulo} <input type="number" class="ronda-campo" data-num="${k}" min="${SU.LIMITES[k].min}" max="${SU.LIMITES[k].max}" step="${k === 'tam' ? 0.5 : 1}" value="${v}" aria-label="${rotulo}, en número"></span><input type="range" data-barra="sub-${k}" min="${SU.LIMITES[k].min}" max="${SU.LIMITES[k].max}" step="${paso}" value="${v}" aria-label="${rotulo}"></div>`;
const todosIguales = () => losSubs().every((x) => x.tam === s.sub.tam && x.y === s.sub.y);
// Todos los del video, también el del comienzo, con el tamaño y la altura del que se está tocando.
function igualarTextos() {
    const { tam, y } = s.sub;
    anotar(`iguales${performance.now()}`);
    s.guardados = s.guardados.map((b) => (b.sub ? { ...b, sub: { ...b.sub, tam, y } } : b));
    cambio();
}
function htmlLineas() {
    const { lineas, marcas, tam, y } = s.sub, entera = s.bloque && s.sub.pareja, i = entre(s.linea ?? 0, 0, lineas.length - 1), dura = (k) => `${(marcas[k + 1] - marcas[k]).toFixed(1).replace('.', ',')} s`;
    // Cada subtítulo, con sus palabras. En el que se tocó, una tijera entre palabra y palabra; entre uno y otro, el + que los junta.
    const una = (x, k) => {
        const P = x.split(' ');
        if (k !== i) return `<button class="chip" role="radio" aria-checked="false" data-sub="${k}">${esc(x)}</button>`;
        return `<span class="chip activo" role="radio" aria-checked="true" tabindex="0" data-sub="${k}">${!s.tijera ? `<b>${esc(x)}</b>` : P.map((p, n) => `${!n ? '' : `<button class="cam-tijera" data-parte="${k},${n}" title="Separar acá" aria-label="Separar «${esc(P[n - 1])}» de «${esc(p)}»">${ICONO_TIJERA}</button>`}<b>${esc(p)}</b>`).join('')}<small>${dura(k)}</small></span>`;
    };
    const mas = (k) => `<button class="cam-junta" data-parte="${k},0" title="Juntar los dos" aria-label="Juntar «${esc(lineas[k])}» con «${esc(lineas[k + 1])}»">+</button>`;
    const cual = entera ? 'Toda la frase' : 'Esta línea', accion = (que, texto, ayuda, clase = '') => `<button class="cam-accion${clase}" data-cam="sub-${que}" title="${ayuda}">${texto}</button>`;
    return `<div class="cam-lineas" role="radiogroup" aria-label="Los subtítulos: cuál se ajusta" title="Tocá uno: la tijera lo separa y el + lo junta con el que sigue">${lineas.map((x, k) => una(x, k) + (k < lineas.length - 1 ? mas(k) : '')).join('')}</div>
  <div class="cam-sub-botones"><button data-cam="sub-empieza" title="${cual} arranca donde está el cursor">${ICONO_APARECE}Aparece acá</button><button data-cam="sub-termina" title="${cual} termina donde está el cursor">${ICONO_SE_VA}Se va acá</button><button data-cam="sub-oir" title="Desde un poco antes">${ICONO_OIR}Escuchar</button></div>
  <div class="cam-sub-como">${medida('tam', 'Tamaño', 0.5, tam)}${medida('y', 'Altura', 5, y)}
  <div class="cam-sub-pie"><span id="cam-igualar"${todosIguales() ? ' hidden' : ''}>${accion('iguales', 'Poner todos así', 'Todos los subtítulos del video, con este tamaño y esta altura', ' resalta')}</span>${s.bloque ? accion(s.cortos ? 'largos' : 'cortos', s.cortos ? 'Más palabras' : 'Menos palabras', 'Cuántas palabras se ven por vez') : ''}${SU.esAMano(s.frase) ? accion('partir', 'Partirla sola', 'Deja de lado lo que juntaste o separaste a mano') : ''}${accion('solo', 'Repartir de nuevo', 'Vuelve a acomodar los tiempos con el sonido')}${accion('capcut', 'Medida normal', `Tamaño ${SU.COMO_CAPCUT_TEXTO.tam} y altura ${SU.COMO_CAPCUT_TEXTO.y}, como en CapCut`)}</div></div>`;
}
// El campo, del alto de lo que tiene escrito.
function altoFrase() {
    const f = document.getElementById('cam-frase');
    if (!f?.clientWidth) return;
    f.style.height = 'auto';
    f.style.height = `${f.scrollHeight + 2}px`;
}
// En el celular las líneas van en una fila que se desliza: la elegida, siempre entera a la vista.
const corridoLineas = () => document.querySelector('.cam-lineas')?.scrollLeft ?? 0;
function verLinea(corrido) {
    const fila = document.querySelector('.cam-lineas'), una = fila?.querySelector('.activo');
    if (una) fila.scrollLeft = entre(corrido, una.offsetLeft + una.offsetWidth - fila.offsetLeft - fila.clientWidth + 10, Math.max(0, una.offsetLeft - fila.offsetLeft - 10));
}
// La solapa de la frase que se está tocando, siempre a la vista.
function verTapa() {
    const fila = document.getElementById('cam-las-frases'), una = fila?.querySelector('.activo');
    if (una) fila.scrollLeft = una.offsetLeft - fila.offsetLeft - (fila.clientWidth - una.offsetWidth) / 2;
}
// Sin tocar el campo donde se escribe.
function pintarTexto() {
    altoFrase();
    const caja = document.getElementById('cam-texto-abajo'), frases = document.getElementById('cam-las-frases');
    if (!caja) return;
    if (frases) frases.innerHTML = htmlBloques(), verTapa();
    const sacar = document.querySelector('.cam-sub-sacar');
    if (sacar) sacar.hidden = !s.sub && !s.bloque;
    if (s.sub) {
        const corrido = corridoLineas();
        caja.innerHTML = htmlLineas();
        verLinea(corrido);
    } else if (caja.querySelector('.cam-lineas')) caja.innerHTML = '';
    const dato = document.querySelector('[data-pliega="texto"] [data-dato]');
    if (dato) dato.innerHTML = datoTexto();
}

// ---------- Moverse ----------
function saltar(t) {
    const v = s.video;
    // La línea y la gráfica van enseguida; el video, de a un salto (el último gana): si no, en el celular la línea iba a los
    // tirones, atrás del dedo.
    s.t = t;
    s.sinDibujar = true;
    if (v.seeking) return void (s.pendiente = t);
    v.currentTime = t;
}
// Al segundo t de la cámara. Si eso no sale, a donde se pegó.
function irA(t) {
    if (!s?.dura) return;
    s.enGancho = false;
    if (s.tramos) {
        const p = s.tramos[cualSale(t)];
        t = t < p.desde ? p.desde + 0.001 : Math.min(t, p.hasta - 0.004);
    }
    saltar(entre(t, 0, Math.max(0, s.dura - 0.02)));
}
// Al segundo u de la línea de tiempo.
function irAPista(u) {
    if (!s?.dura || !s.tramos) return;
    const L = pista(), x = CO.dePista(L, entre(u, 0, CO.duraPista(L)));
    s.enGancho = x.gancho;
    saltar(entre(Math.min(x.t + 0.001, L[x.k].hasta - 0.004), 0, Math.max(0, s.dura - 0.02)));
}
// Mirando: al terminar un pedazo sigue el que viene; al terminar el último, se para. En la vista el salto puede tardar un
// instante (el navegador busca el cuadro); en el video armado, no.
// El otro ya está arrancando: un par de cuadros más y se pasa, sin ir a buscar nada.
const esperarUnPoco = (t, corte) => Boolean(s.sigue?.anda) && t < corte + 0.07;
function pasarCorte(t) {
    if (enElGancho()) {
        if (t < s.gancho.hasta - 0.012 && t >= s.gancho.desde - 0.1) return;
        if (pasarAlOtro() || esperarUnPoco(t, s.gancho.hasta)) return;
        s.enGancho = false;
        s.pasando = true;
        return saltar(s.tramos.find((x) => !x.fuera).desde + 0.001);
    }
    const T = s.tramos, i = CO.cualEs(T, t + 0.012), sigue = T.slice(i).find((x) => !x.fuera);
    if (T[i].fuera && sigue) {
        if (pasarAlOtro() || esperarUnPoco(t, T[i].desde)) return;
        s.pasando = true;
        return saltar(sigue.desde + 0.001);
    }
    if (!sigue) {
        s.video.pause();
        irA(t);
    }
}
// ---------- La pantalla completa ----------
// (PF, 23/12/2026: «que yo pueda ampliar el video a pantalla completa para ver cómo va quedando».) El video como sale, sin
// guías ni nada para tocar: suena desde el cursor, un toque pausa y la barra de abajo se va sola. En la compu ocupa la
// pantalla de verdad; en el celular, toda la app (el iPhone no deja más).
function ampliar(si) {
    const f = document.getElementById('cam-fija');
    if (!f || !s.tramos || s.armando || s.hecho || Boolean(s.entera) === si) return;
    s.entera = si;
    f.classList.toggle('entera', si);
    if (si) {
        if (enCompu()) f.requestFullscreen?.().catch(() => {});
        if (s.video.paused) reproducir();
        verMandos();
    } else if (document.fullscreenElement === f) document.exitFullscreen().catch(() => {});
    s.sinDibujar = true;
    pintarReloj();
    pintarPlay();
}
function verMandos() {
    const f = document.getElementById('cam-fija');
    f?.classList.add('mandos');
    clearTimeout(s.tMandos);
    s.tMandos = setTimeout(() => f?.classList.remove('mandos'), 2000);
}
function manejarEntera() {
    const f = document.getElementById('cam-fija'), l = document.getElementById('cam-entera-linea');
    f.addEventListener('pointermove', () => s?.entera && verMandos());
    f.addEventListener('click', (e) => {
        if (!s?.entera || e.target.closest('.cam-entera-mandos')) return;
        verMandos();
        reproducir();
    });
    f.addEventListener('fullscreenchange', () => s?.entera && !document.fullscreenElement && ampliar(false)); // salió con Esc
    deslizar(l, (e) => s.tramos && irAPista((entre(e.offsetX, 0, l.clientWidth) / l.clientWidth) * CO.duraPista(pista())));
}
// ↑ y ↓, como en CapCut (PF, 23/12/2026): al corte anterior o al siguiente, y también al principio y al final.
function irAlCorte(lado) {
    const v = s.video, t = s.pendiente ?? (v.seeking ? v.currentTime : s.t); // si todavía está yendo a otro, desde ese
    const L = pista(), aca = CO.enPista(L, t, enElGancho()), u = CO.corteCerca(L, aca, lado, 0.6 * cuadro());
    s.video.pause();
    if (u !== null) irAPista(u);
}
// 1x, 1,5x o 2x, para mirar: los efectos que estén por sonar se vuelven a acomodar.
function masRapido() {
    cambiarVelocidad(s.video, s.otro);
    if (!s.video.paused) sonarEfectos();
}
function reproducir() {
    const v = s.video;
    if (!v.paused) return v.pause();
    contexto();
    s.manijas = null;
    if (cursor() >= CO.duraPista(pista()) - 0.05) irAPista(0); // desde el principio (con el gancho, si hay)
    v.play().catch(() => {});
}
// Agarrar y arrastrar. Suelta siempre primero, pase lo que pase después, y si el botón ya no está apretado, también (PF,
// 23/12/2026: «paso por encima de la línea y se me mueve»: un clic sin arrastrar daba un error y quedaba agarrada).
function deslizar(el, usar, alSoltar) {
    let abajo = false;
    const soltar = (e) => {
        if (!abajo || !e.isPrimary) return;
        abajo = false;
        alSoltar?.(e);
    };
    el.addEventListener('pointerdown', (e) => {
        if (s.armando || !e.isPrimary || (e.pointerType === 'mouse' && e.button)) return;
        abajo = true;
        el.setPointerCapture?.(e.pointerId);
        usar(e, true);
    });
    el.addEventListener('pointermove', (e) => {
        if (!abajo || !e.isPrimary) return;
        if (e.pointerType === 'mouse' && !e.buttons) return soltar(e);
        usar(e, false);
    });
    for (const x of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(x, soltar);
}
// offsetX y offsetY son del elemento: andan igual con el contenido girado (el celular acostado, js/pantalla.js).
function manejarLinea(l) {
    deslizar(l, (e) => s.tramos && irAPista((entre(e.offsetX, 0, l.clientWidth) / l.clientWidth) * CO.duraPista(pista())));
}
// De cerca: se arrastra la línea para moverse; si se agarra una manija, se corre el corte o se estira el pedazo, y si se agarra
// un fotograma clave, se corre (y se ve el cuadro donde queda). Un clic lleva ahí.
const SU_SOLAPA = { sub: 'texto', clave: 'camara', led: 'grafica' };
function manejarOnda(c) {
    let x0 = 0, u0 = 0, agarro = null, movio = false;
    const enU = (x) => (s.centro ?? cursor()) + ((x - c.clientWidth / 2) / c.clientWidth) * s.ventana;
    // Con el dedo: recorrer no agarra nada. Las manijas son las del pedazo que se tocó antes (s.manijas), y son grandes.
    const conLasManijas = (x, enX) => bordes().filter((b) => (b.que === 'corte' ? b.i === s.manijas || pista().find((p) => p.i === s.manijas)?.va + (s.tramos[s.manijas].hasta - s.tramos[s.manijas].desde) === b.u : b.i === s.manijas)).map((b) => ({ ...b, d: Math.abs(enX(b.u) - x) })).filter((b) => b.d < 26).sort((a, b) => a.d - b.d)[0] ?? null;
    const cerca = (e) => {
        const enX = (u) => c.clientWidth / 2 + ((u - cursor()) / s.ventana) * c.clientWidth, x = e.offsetX;
        const K = carriles(c.clientHeight), sub = subCerca(x, e.offsetY, enX, e.pointerType !== 'mouse', K) ?? ledCerca(x, e.offsetY, enX, e.pointerType !== 'mouse', K);
        if (sub) return sub;
        if (e.pointerType !== 'mouse') return (s.manijas ?? null) === null || !s.tramos[s.manijas] ? null : conLasManijas(x, enX);
        const clave = e.offsetY > c.clientHeight - ALTO_CLAVES - 4 ? clavesEnPista().map((k) => ({ que: 'clave', ...k, d: Math.abs(enX(k.u) - x) })).sort((a, b) => a.d - b.d)[0] : null;
        if (clave && clave.d < 12) return clave;
        // Solo a la altura de la manija: después de borrar, el cursor queda justo ahí, y arrastrar la línea no tiene que
        // estirar nada sin querer. Donde se pegan dos, a la izquierda está el final de uno y a la derecha el comienzo del otro.
        const dedo = e.pointerType === 'mouse' ? 0 : 5;
        if (Math.abs(e.offsetY - K.cy) > K.manija + 9 + dedo) return null;
        return bordes().map((b) => ({ ...b, d: Math.abs(enX(b.u) - x) + ((b.que === 'hasta' && x > enX(b.u)) || (b.que === 'desde' && x < enX(b.u)) ? 6 : 0) })).filter((b) => b.d < 12 + dedo).sort((a, b) => a.d - b.d)[0] ?? null;
    };
    // Al soltar rápido, sigue solo un rato, como cualquier lista del celular.
    let ultimos = [], envion = 0;
    const soltarConEnvion = () => {
        const [a, b] = [ultimos[0], ultimos.at(-1)];
        let v = a && b.t - a.t > 15 && performance.now() - b.t < 60 ? (b.x - a.x) / (b.t - a.t) : 0, antes = performance.now(), u = cursor();
        if (Math.abs(v) < 0.25) return;
        const paso = (ya) => {
            if (!s?.tramos || !c.isConnected) return;
            const dt = Math.min(40, ya - antes);
            antes = ya;
            u -= ((v * dt) / c.clientWidth) * s.ventana;
            v *= Math.exp(-dt / 320);
            irAPista(u);
            if (Math.abs(v) > 0.03 && u > 0 && u < CO.duraPista(pista())) envion = requestAnimationFrame(paso);
        };
        envion = requestAnimationFrame(paso);
    };
    // Dos dedos: acercar o alejar.
    const dedos = new Map();
    let ancho0 = 0, ventana0 = 0;
    const entreDedos = () => Math.max(20, Math.abs([...dedos.values()][0] - [...dedos.values()][1]));
    c.addEventListener('pointerdown', (e) => {
        cancelAnimationFrame(envion);
        dedos.set(e.pointerId, e.offsetX);
        if (dedos.size === 2 && !agarro) [ancho0, ventana0] = [entreDedos(), s.ventana];
    });
    c.addEventListener('pointermove', (e) => {
        if (!dedos.has(e.pointerId)) return;
        dedos.set(e.pointerId, e.offsetX);
        if (dedos.size !== 2 || !ancho0) return;
        s.ventana = entre((ventana0 * ancho0) / entreDedos(), 1, 64);
        dibujarOnda();
    });
    for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(q, (e) => {
        dedos.delete(e.pointerId);
        if (!dedos.size) setTimeout(() => (ancho0 = 0)); // hasta que se levantan los dos, no recorre
    });
    deslizar(c, (e, primero) => {
        if (!s.tramos || s.hecho || ancho0) return;
        const x = e.offsetX;
        ultimos = primero ? [{ x, t: performance.now() }] : [...ultimos.filter((q) => performance.now() - q.t < 90), { x, t: performance.now() }];
        if (primero) {
            x0 = x;
            u0 = cursor();
            movio = false;
            agarro = cerca(e);
            if (agarro) {
                if (agarro.que in SU_SOLAPA) mostrar(SU_SOLAPA[agarro.que]);
                s.video.pause();
                s.centro = u0;
                if (agarro.que === 'sub' && agarro.bloque !== s.bloque) elegirBloque(agarro.bloque), pintarPanel();
                Object.assign(agarro, { tramos: s.tramos, gancho: s.gancho, marcas: s.sub?.marcas, pareja: s.sub?.pareja, carteles: s.ronda.carteles });
                anotar('corte');
            }
            return;
        }
        if (Math.abs(x - x0) > (e.pointerType === 'mouse' ? 3 : 6)) movio = true;
        if (!movio) return;
        if (!agarro && !s.video.paused) s.video.pause();
        const dt = ((x - x0) / c.clientWidth) * s.ventana;
        if (!agarro) return irAPista(u0 - dt);
        // Siempre desde como estaba al agarrarla: así, ir y volver no deja nada corrido.
        const { que, i, j, tramos: T, gancho: G } = agarro;
        if (que === 'sub') return correrSub(agarro, dt);
        if (que === 'led') return correrLed(agarro, dt);
        let u = 0;
        if (que === 'clave') {
            const p = i < 0 ? G : T[i], nuevo = CO.moverClave(p, j, alCuadro(entre(p.claves[j].t + dt, p.desde, p.hasta - cuadro())));
            if (i < 0) s.gancho = nuevo;
            else s.tramos = CO.cambiar(T, i, nuevo);
            const t = nuevo.claves[j].t;
            s.enGancho = i < 0;
            saltar(t + 0.001);
            u = CO.enPista(pista(), t, i < 0);
        } else if (que === 'corte') {
            s.tramos = CO.moverCorte(T, i, alCuadro(entre(T[i].desde + dt, 0, s.dura)));
            irA(s.tramos[i].desde + 0.001);
            u = pista().find((p) => p.i === i).va;
        } else {
            s.tramos = CO.correrBorde(T, i, que, alCuadro(entre(T[i][que] + dt, 0, s.dura)));
            const k = s.tramos.findIndex((p) => !p.fuera && (que === 'desde' ? p.hasta === T[i].hasta : p.desde === T[i].desde)), p = pista().find((q) => q.i === k);
            if (e.pointerType !== 'mouse') s.manijas = k;
            irA(que === 'desde' ? s.tramos[k].desde + 0.001 : s.tramos[k].hasta - cuadro() / 2);
            u = que === 'desde' ? p.va : p.va + p.hasta - p.desde;
        }
        s.centro = u - ((x - c.clientWidth / 2) / c.clientWidth) * s.ventana; // la manija, siempre abajo del dedo
        s.sinDibujar = true;
        pintarLinea();
        dibujarOnda();
    }, (e) => {
        if (!s?.tramos || s.hecho) return;
        const estaba = agarro, ahi = movio ? 0 : enU(e.offsetX), conPellizco = Boolean(ancho0);
        agarro = null;
        s.centro = null;
        if (conPellizco) return dibujarOnda();
        if (e.pointerType !== 'mouse' && !estaba) return movio ? soltarConEnvion() : tocarPedazo(e, ahi);
        if (!movio && estaba?.que === 'sub') irALinea(estaba.linea);
        else if (!movio && estaba?.que === 'led') irAPista(ahi);
        else if (!movio) irAPista(estaba ? estaba.u - (estaba.que === 'hasta' ? cuadro() / 2 : 0) : ahi);
        else if (estaba) {
            s.estira = true; // sigue con sus manijas, para seguir ajustando
            cambio();
            s.estira = false;
        }
        dibujarOnda();
    });
    // Un toque: el cursor va ahí y ese pedazo queda con sus manijas; otro toque en el mismo se las saca. En un rombo, al fotograma.
    const tocarPedazo = (e, u) => {
        const enX = (q) => c.clientWidth / 2 + ((q - cursor()) / s.ventana) * c.clientWidth;
        const clave = e.offsetY > c.clientHeight - ALTO_CLAVES - 8 ? clavesEnPista().map((k) => ({ ...k, d: Math.abs(enX(k.u) - e.offsetX) })).sort((a, b) => a.d - b.d)[0] : null;
        if (clave && clave.d < 18) return irAPista(clave.u);
        const p = u >= 0 && u <= CO.duraPista(pista()) ? pista().findLast((q) => u >= q.va) : null, i = p && p.i >= 0 ? p.i : null;
        s.manijas = i === s.manijas ? null : i;
        if (p) irAPista(u);
        dibujarOnda();
    };
    // Con el trackpad: dos dedos para los costados mueven la línea, y pellizcar acerca o aleja (como al marcar).
    c.addEventListener('wheel', (e) => {
        if (!s?.tramos || s.hecho || s.armando || agarro) return;
        if (e.ctrlKey) s.ventana = entre(s.ventana * Math.exp(e.deltaY / 100), 1, 64);
        else if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
            s.video.pause();
            u0 = performance.now() - (s.rueda?.cuando ?? 0) < 250 ? s.rueda.u : cursor();
            const u = entre(u0 + (e.deltaX / c.clientWidth) * s.ventana, 0, CO.duraPista(pista()));
            s.rueda = { u, cuando: performance.now() }; // el video tarda en llegar: se suma desde donde iba
            irAPista(u);
        } else return;
        e.preventDefault();
        dibujarOnda();
    }, { passive: false });
    // El cursor del mouse dice qué se agarra.
    c.addEventListener('pointermove', (e) => {
        if (!s?.tramos || e.buttons || e.pointerType !== 'mouse') return;
        const b = cerca(e);
        c.style.cursor = b ? (b.que === 'clave' ? 'pointer' : (b.que === 'sub' && b.j < 0) || b.cual === 'todo' ? 'grab' : 'ew-resize') : '';
    });
}
// En el video se arrastra la gráfica (para arriba o para abajo) o la cámara (para donde sea, si tiene lugar): lo que haya
// abajo del dedo. Con dos dedos, o pellizcando en el trackpad, la escala de la cámara.
function arrastrarEnElVideo(c) {
    const dedos = new Map();
    let que = '', x0 = 0, y0 = 0, antes = null, pellizco = 0, movio = false;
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
    // Al arrastrar con el mouse, el centro atrae apenas (4 puntos). Con el dedo no: se pegaba sin querer (PF, 23/12/2026: «sin
    // querer se centra automáticamente y no es lo que uno quiere»); para dejarla justo en el medio está el botón. La línea se ve
    // igual cuando está centrada.
    const guias = (v, h) => {
        const g = document.getElementById('cam-guias');
        g?.classList.toggle('en-v', v);
        g?.classList.toggle('en-h', h);
    };
    const alCentro = ({ x, y }, mouse) => {
        const iman = mouse ? 4 : 0.75, v = Math.abs(x) * c.clientWidth < iman, h = Math.abs(y) * c.clientHeight < iman;
        guias(v, h);
        return mouse ? { x: v ? 0 : x, y: h ? 0 : y } : { x, y };
    };
    c.addEventListener('pointerdown', (e) => {
        if (!s.tramos || s.armando || s.hecho || s.entera || dedos.size > 1) return;
        c.setPointerCapture?.(e.pointerId);
        dedos.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
        const una = chica() ? { camara: 'camara', grafica: 'grafica', texto: s.sub || losSubs().length ? 'texto' : 'nada' }[s.solapa] ?? 'nada' : ''; // en el celular, solo lo de la solapa
        if (una && una !== 'camara' && dedos.size === 2) return void (que = 'nada');
        if (pieza().claves && !['nada', 'grafica', 'texto'].includes(una)) s.video.pause(); // el fotograma va en un momento, no en varios
        if (dedos.size === 2) {
            pellizco = lejos();
            que = 'pellizco';
            movio = true;
            antes = camaraAca();
            if (pellizco) anotar('z');
            return;
        }
        x0 = e.offsetX;
        y0 = e.offsetY;
        const a = camaraAca(), aire = s.sobra.x * a.z > 1.005 || s.sobra.y * a.z > 1.005;
        movio = false;
        que = una || (enElTexto(e.offsetX / c.clientWidth, e.offsetY / c.clientHeight) ? 'texto' : aire && !enLaGrafica(e) ? 'camara' : 'grafica');
        if (que === 'texto' && una) enElTexto(0.5, 0.5 - (([activo(), ...s.guardados].find((q) => q.sub && SU.cualVa(q.sub, s.t) >= 0) ?? activo()).sub?.y ?? 0) / 3840); // con el dedo, el que se ve
        if (que === 'texto' && !s.sub) que = 'nada';
        mostrar(que);
        antes = que === 'texto' ? { y: s.sub.y } : que === 'camara' ? a : { alto: s.juego.encuadre ? Number(s.ronda.posY) || 0 : s.lugar.y };
    });
    c.addEventListener('pointermove', (e) => {
        if (!dedos.has(e.pointerId)) return;
        if (e.pointerType === 'mouse' && !e.buttons) return soltar(e);
        dedos.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
        if (que === 'pellizco') {
            if (dedos.size === 2 && pellizco) {
                const z = entre((antes.z * lejos()) / pellizco, CO.ESCALA.min, CO.ESCALA.max);
                ponerCamara({ z, x: (antes.x * z) / antes.z, y: (antes.y * z) / antes.z });
            }
            return;
        }
        const mouse = e.pointerType === 'mouse';
        if (!movio) {
            if (Math.hypot(e.offsetX - x0, e.offsetY - y0) < (mouse ? 3 : 8)) return;
            movio = true;
            if (!mouse) [x0, y0] = [e.offsetX, e.offsetY]; // sin el saltito de esos 8 puntos
        }
        if (que === 'nada') return;
        const dx = (e.offsetX - x0) / c.clientWidth, dy = (e.offsetY - y0) / c.clientHeight;
        if (que === 'texto') return ponerTexto({ y: Math.round(antes.y - dy * 3840) });
        anotar(que);
        if (que === 'camara') ponerCamara({ z: antes.z, ...alCentro(CO.encajar({ z: antes.z, x: antes.x + dx, y: antes.y + dy }, s.sobra), mouse) });
        else ponerAltura(s.juego.encuadre ? antes.alto - dy * 3840 : antes.alto + dy);
    });
    const soltar = (e) => {
        if (!dedos.delete(e.pointerId)) return;
        if (que === 'pellizco' && dedos.size) return; // que el dedo que queda no la mueva
        if (!dedos.size) {
            if (!movio && que !== 'pellizco' && e.type === 'pointerup' && chica()) {
                que = '';
                return reproducir(); // un toque
            }
            if (que === 'nada') return void (que = '');
            if (que === 'grafica') mirarLimites();
            que = '';
            guias(false, false);
            guardarLuego();
            pintarPanel();
        }
    };
    for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(q, soltar);
    c.addEventListener('wheel', (e) => {
        if (!e.ctrlKey || !s.tramos || s.armando || s.hecho || s.entera) return;
        e.preventDefault();
        if (pieza().claves) s.video.pause();
        anotar('z');
        const a = camaraAca(), z = entre(a.z * Math.exp(-e.deltaY / 100), CO.ESCALA.min, CO.ESCALA.max);
        ponerCamara({ z, x: (a.x * z) / a.z, y: (a.y * z) / a.z });
        guardarLuego();
        pintarPedazo();
    }, { passive: false });
}

// Lo que se acomoda en un pedazo «Cerca» (o «Abierto») es con lo que arranca el próximo: la persona se va moviendo.
function recordarEncuadreDe({ z, x, y }) {
    const { enc } = pieza();
    if (enc) s.encuadres = { ...s.encuadres, [enc]: { z, x, y } };
}
function encuadrar(enc) {
    anotar(`${enc}${performance.now()}`);
    const e = CO.encajar(s.encuadres[enc], s.sobra), p = pieza();
    if (CO.conClaves(p)) ponerCamara(e);
    else ponerPieza({ ...p, ...e, enc, claves: undefined });
    cambio();
}
// Lo que sale, en orden: el gancho, si hay, y después lo demás.
const loQueVa = () => [...(s.gancho ? [{ desde: s.gancho.desde, hasta: s.gancho.hasta }] : []), ...CO.loQueSale(s.tramos)];

// ---------- Deshacer ----------
// Los retoques del juego (el título de «¿Quién es más grande?»: ver js/juegos-ronda.js), como están en la ronda.
const losRetoques = (r = s.ronda) => Object.fromEntries(camposRetoques(s.juego).filter((k) => r[k] !== undefined).map((k) => [k, r[k]]));
const foto = () => JSON.stringify({ tramos: s.tramos, gancho: s.gancho, corre: s.corre, como: s.como, escala: s.ronda.escala, posY: s.ronda.posY, cuadros: s.ronda.cuadros, carteles: s.ronda.carteles, nombres: losNombres(), lugar: s.lugar, sub: s.sub, frase: s.frase, bloque: s.bloque, desde: s.desde, cortos: s.cortos, guardados: s.guardados, retoques: losRetoques() });
// Antes de cada cambio. Lo mismo seguido (una barra que se arrastra) cuenta como un solo cambio.
function anotar(que) {
    const ahora = performance.now();
    if (s.ultimo?.que === que && ahora - s.ultimo.cuando < 900 && que !== 'corte') return void (s.ultimo.cuando = ahora);
    s.ultimo = { que, cuando: ahora };
    const f = foto();
    if (s.pasos.at(-1) !== f) s.pasos.push(f);
    if (s.pasos.length > 80) s.pasos.shift();
    s.futuros = [];
}
function deshacer() {
    const ahora = foto();
    let f = s.pasos.pop();
    if (f === ahora) f = s.pasos.pop(); // se había agarrado algo sin moverlo
    s.ultimo = null;
    if (!f) return pintarCortes();
    s.futuros.push(ahora);
    volverAFoto(f);
}
function rehacer() {
    const f = s.futuros.pop();
    if (!f) return;
    s.pasos.push(foto());
    s.ultimo = null;
    volverAFoto(f);
}
function volverAFoto(f) {
    const { tramos, gancho, corre, como, escala, posY, cuadros, carteles, nombres, lugar, sub, frase, bloque = null, desde, cortos, guardados = [], retoques } = JSON.parse(f);
    Object.assign(s, { tramos, gancho, corre, como, lugar, sub, frase, bloque, desde, cortos, guardados });
    Object.assign(s.ronda, { escala, posY, cuadros, ...retoques, ...(suLed() ? { carteles: carteles ?? [] } : {}) });
    s.fin = duracionDeRonda(s.ronda);
    if (!enElGancho()) irA(s.t); // si ese momento ya no sale, a donde se pegó
    const yo = s;
    if (nombres) vestirNombres(nombres).then((si) => si && s === yo && pintarPanel());
    cambio();
}
// Cambió algo de lo que se ve: se guarda y se dibuja.
function cambio() {
    if (!s.estira) s.manijas = null; // se usó una herramienta: el pedazo tocado se suelta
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
    if (e.target.id === 'cam-frase') return escribirFrase(e.target.value);
    if (!que) return;
    if (que === 'logo') {
        s.logoTam = n / 100;
        guardarClave(CLAVE_LOGO, { id: s.logo, tam: s.logoTam });
        document.getElementById('cam-logo-tam').textContent = `${Math.round(n)} %`;
        s.sinDibujar = true;
        return guardarLuego();
    }
    if (que.startsWith('r:')) {
        const campo = que.slice(2), b = s.juego.retoques.barras(s.ronda).find((x) => x.campo === campo);
        anotar(que);
        ponerRetoque(s.juego, s.ronda, campo, n);
        const dato = document.querySelector(`#cam-retoques [data-dice="${campo}"]`);
        if (dato) dato.textContent = b.dice(valorRetoque(s.ronda, b));
        s.sinDibujar = true;
        return guardarLuego();
    }
    if (que === 'vol-camara' || que === 'vol-efectos') return cambiarVolumen(que.slice(4), n / 100);
    if (que === 'color') return cambiarColor(n);
    if (que === 'sub-tam' || que === 'sub-y') return ponerTexto({ [que.slice(4)]: n });
    anotar(que);
    if (que === 'z') {
        if (pieza().claves) s.video.pause();
        const a = camaraAca(), z = n / 100;
        ponerCamara({ z, x: (a.x * z) / a.z, y: (a.y * z) / a.z });
        pintarClaves();
        dibujarOnda();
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
function cambiarVolumen(cual, v) {
    s.vol[cual] = v;
    const dato = document.getElementById(`cam-vol-${cual}`), barra = document.querySelector(`[data-barra="vol-${cual}"]`);
    if (dato) dato.textContent = porciento(v);
    if (barra && Number(barra.value) !== Math.round(v * 100)) barra.value = Math.round(v * 100);
    ponerDato('efectos', datoSonido(), (d) => EFECTOS.find(([id]) => id === d.efectos)?.[2] === s.vol.efectos);
    if (cual === 'efectos') {
        guardarClave(CLAVE_VOLUMEN, { efectos: v });
        for (const f of s.sonando) f.gain.gain.value = v * f.propio; // lo que ya está sonando
        if (!s.video.paused && !s.sonando.length) sonarEfectos();
    } else ponerVolumen();
    pintarSoloSonido();
    guardarLuego();
}
function cambiarColor(v) {
    s.color = v;
    guardarClave(CLAVE_COLOR, v);
    const dato = document.getElementById('cam-color-dato'), barra = document.querySelector('[data-barra="color"]');
    if (dato) dato.textContent = String(Math.round(v));
    if (barra && Number(barra.value) !== v) barra.value = v;
    ponerDato('color', datoColor(), (d) => Number(d.color) === v);
    s.sinDibujar = true;
    guardarLuego();
}
function guardarLuego() {
    clearTimeout(s.guardarLuego);
    s.guardarLuego = setTimeout(() => guardar(), 400);
}
// Al recargar o cerrar, lo último que se tocó se guarda antes de irse (PF, 24/12/2026: «que no se me borre nada»).
const guardarYa = () => {
    if (!s?.guardarLuego) return;
    clearTimeout(s.guardarLuego);
    guardar(true);
};
// Y dónde quedó el cursor, para volver ahí con el mismo video (PF, 24/12/2026: al recargar, que no arranque de nuevo desde el principio).
function dondeEstaba() {
    const dejado = leerClave(CLAVE_CURSOR);
    return dejado?.id === s.id && dejado.peso === s.archivo?.size && Number.isFinite(dejado.t) ? entre(dejado.t, 0, Math.max(0, s.dura - 0.05)) : null;
}
const recordarCursor = () => s?.archivo && s.dura && !s.armando && guardarClave(CLAVE_CURSOR, { id: s.id, peso: s.archivo.size, t: s.t });
addEventListener('pagehide', () => (guardarYa(), recordarCursor()));
document.addEventListener('visibilitychange', () => document.hidden && (guardarYa(), recordarCursor()));
// Los del comienzo van donde siempre, así una ronda de antes se lee igual; los demás, aparte.
function losTextos() {
    const B = losBloques().filter((b) => b.sub), primero = B.find((b) => b.id === null), otros = B.filter((b) => b.id !== null);
    return { ...(primero ? { subtitulos: { ...primero.sub, frase: primero.frase } } : {}), ...(otros.length ? { otrosSubtitulos: otros.map(({ id, frase, sub, cortos }) => ({ ...sub, frase, id, ...(cortos ? { cortos } : {}) })) } : {}) };
}
function guardar(alIrse = false) {
    s.guardarLuego = null;
    if (!s.archivo || !s.tramos) return;
    const { ronda: r, juego, archivo, corre, tramos, gancho, encuadres, vol, color, lugar } = s, efectos = vol.efectos ? (vol.efectos < 0.75 ? 'bajos' : 'si') : 'no', sale = CO.loQueSale(tramos);
    r.camara = { archivo: archivo.name, peso: archivo.size, corre, desde: sale[0].desde, hasta: sale.at(-1).hasta, tramos, gancho, encuadres, efectos, volumen: { ...vol }, color, logo: s.logo, logoTam: s.logoTam, ...losTextos(), ...(s.frasesPuestas?.length ? { frasesPuestas: s.frasesPuestas } : {}), ...(lugar ?? {}) };
    const cambios = { camara: r.camara, ...(juego.encuadre ? { escala: r.escala, posY: r.posY } : {}), ...(r.cuadros ? { cuadros: r.cuadros } : {}), ...(juego.carteles && r.carteles ? { carteles: r.carteles } : {}), ...losRetoques(r) };
    if (alIrse) dejarPendiente(s.id, cambios);
    cambiarRonda(s.id, cambios).then(() => alIrse && sinPendiente(), () => {});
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
    cambio();
}
function cortar(que) {
    if (enElGancho()) return que === 'sacar' ? sinGancho() : undefined;
    const t = alCuadro(s.t), T = s.tramos, i = cualSale();
    // La división más cercana al cursor, de las que tienen algo de los dos lados.
    const divisiones = T.map((_, k) => k).filter((k) => k && !T[k].fuera && !T[k - 1].fuera).sort((a, b) => Math.abs(T[a].desde - t) - Math.abs(T[b].desde - t));
    const nueva = { dividir: () => CO.dividir(T, t), izquierda: () => CO.borrarLado(T, t, false), derecha: () => CO.borrarLado(T, t, true), sacar: () => CO.sacar(T, i), juntar: () => CO.juntar(T, divisiones[0] ?? 0), empieza: () => CO.empezarEn(T, t), termina: () => CO.terminarEn(T, alCuadro(s.t + cuadro() * 1.01)), entero: () => T.map((x) => ({ ...x, fuera: undefined })) }[que]();
    if (nueva === T || (que === 'entero' && !T.some((x) => x.fuera))) return;
    anotar(`${que}${performance.now()}`);
    s.tramos = CO.enRegla(nueva, s.dura);
    // Lo borrado ya no está en la línea: el cursor queda donde se pegó.
    if (que === 'sacar') irA(T[i].desde + 0.001);
    else if (que !== 'dividir' && que !== 'juntar') irA(s.t);
    cambio();
}
function sinGancho() {
    anotar(`sin-gancho${performance.now()}`);
    s.gancho = null;
    if (s.enGancho) irA(primera0());
    cambio();
}
const primera0 = () => s.tramos.find((x) => !x.fuera).desde + 0.001;
// Copiar y pegar atributos, como en CapCut (⌘⇧C y ⌘⇧V). Lo copiado queda en este equipo: sirve para otro pedazo y para otro video.
function copiarAtributos() {
    guardarClave(CLAVE_ATRIBUTOS, CO.copiarAtributos(pieza()));
    pintarCortes();
    avisito('Copiado: escala, posición y fotogramas');
}
function pegarAtributos() {
    const a = leerClave(CLAVE_ATRIBUTOS);
    if (!a) return;
    anotar(`pegar${performance.now()}`);
    ponerPieza(CO.pegarAtributos(pieza(), a));
    cambio();
}
// Un aviso corto arriba de la línea de tiempo, que se va solo.
function avisito(texto) {
    const caja = document.getElementById('cam-aviso');
    if (!caja) return;
    caja.textContent = texto;
    caja.classList.add('va');
    clearTimeout(s.tAviso);
    s.tAviso = setTimeout(() => caja.classList.remove('va'), 1600);
}
// Los fotogramas clave.
function tocarClave(que) {
    const p = pieza(), t = alCuadro(s.t), i = CO.claveEn(p, t);
    if (que === 'clave-antes' || que === 'clave-sigue') {
        const L = clavesEnPista().filter((k) => k.i === s.cual), k = que === 'clave-antes' ? L.findLast((x) => x.t < t - 0.01) : L.find((x) => x.t > t + 0.01);
        return k && irAPista(k.u);
    }
    s.video.pause();
    anotar(`clave${performance.now()}`);
    if (que === 'sin-claves') ponerPieza({ ...p, ...camaraAca(), claves: undefined });
    else ponerPieza(i < 0 ? CO.ponerClave(CO.conClaves(p) ? p : { ...p, claves: undefined }, t, camaraAca()) : CO.sacarClave(p, i));
    cambio();
}

function tocar(e) {
    if (e.target.closest('[data-marcas]')) return void seguirMarcando(dondeSeMarco(s.id));
    const b = e.target.closest('[data-cam], [data-logo], [data-corre], [data-cuadro], [data-efectos], [data-color], [data-calidad], [data-lupa], [data-suave], [data-encuadre], [data-ir], [data-parte], [data-sub], [data-frase], [data-cps], [data-led], [data-retoque], [data-bloque]');
    if (!b || !s?.dura) return;
    const d = b.dataset;
    if (d.cuadro) {
        s.video.pause();
        return irAPista(cursor() + Number(d.cuadro) * cuadro());
    }
    if (d.corre) return correr(d.corre === 'c' ? cuadro() : d.corre === '-c' ? -cuadro() : Number(d.corre));
    if (d.lupa) {
        s.ventana = entre(s.ventana * Number(d.lupa), 1, 64);
        return dibujarOnda();
    }
    if (d.encuadre) return encuadrar(d.encuadre);
    if (d.suave !== undefined) {
        anotar(`suave${performance.now()}`);
        ponerPieza({ ...pieza(), suave: Boolean(d.suave) || undefined });
        return cambio();
    }
    if (d.logo !== undefined) return elegirLogo(d.logo);
    if (d.efectos) {
        cambiarVolumen('efectos', EFECTOS.find(([id]) => id === d.efectos)[2]);
        return probarEfecto();
    }
    if (d.color !== undefined) return cambiarColor(Number(d.color));
    if (d.retoque) {
        anotar(`retoque${performance.now()}`);
        ponerRetoque(s.juego, s.ronda, s.juego.retoques.opciones.campo, d.retoque);
        return cambio();
    }
    if (d.cps) {
        anotar(`cps${performance.now()}`);
        s.ronda.cuadros = Number(d.cps);
        return cambio();
    }
    if (d.calidad) {
        s.calidad = d.calidad;
        guardarClave(CLAVE_CALIDAD, s.calidad);
        return pintarPanel();
    }
    if (d.led) return tocarLed(...d.led.split(':'));
    if (d.ir) return irASolapa(d.ir);
    if (d.parte) return cortarTexto(...d.parte.split(',').map(Number));
    if (d.sub !== undefined) {
        s.tijera = true; // recién ahí: si no, al tocar el primero para ir a él, se separaba
        return irALinea(Number(d.sub));
    }
    if (d.frase !== undefined) return ponerFrase(d.frase);
    if (d.bloque !== undefined) {
        elegirBloque(d.bloque || null);
        if (s.sub) {
            s.video.pause();
            irAPista(marcasEnPista()[0] + 0.002);
            deCerca();
        }
        s.sinDibujar = true;
        return pintarPanel();
    }
    if (d.cam?.startsWith('sub-')) return tocarTexto(d.cam.slice(4));
    if (d.cam === 'play') return reproducir();
    if (d.cam === 'velocidad') return masRapido();
    if (d.cam === 'entera') return ampliar(!s.entera);
    if (d.cam === 'primera') return irA(primera());
    if (d.cam === 'corte-antes' || d.cam === 'corte-sigue') return irAlCorte(d.cam === 'corte-antes' ? -1 : 1);
    if (d.cam === 'aca') return correr(s.t - (s.ronda.aciertos[0]?.momento ?? s.inicio) - s.corre);
    if (d.cam === 'ubicar') return void ubicar();
    if (['dividir', 'izquierda', 'derecha', 'sacar', 'juntar', 'empieza', 'termina', 'entero'].includes(d.cam)) return s.hecho || s.armando ? undefined : cortar(d.cam);
    if (d.cam === 'deshacer') return deshacer();
    if (d.cam === 'rehacer') return rehacer();
    if (d.cam === 'copiar') return copiarAtributos();
    if (d.cam === 'pegar') return pegarAtributos();
    if (d.cam.includes('clave')) return tocarClave(d.cam);
    if (d.cam === 'raya' || d.cam === 'raya-cero') {
        ponerRaya(d.cam === 'raya' ? { no: !s.raya.no } : { y: null });
        s.sinDibujar = true;
        return pintarBloqueLogo();
    }
    if (d.cam === 'costados') {
        s.costados = !s.costados;
        guardarClave(CLAVE_COSTADOS, { no: !s.costados });
        document.getElementById('cam-costados').hidden = !s.costados;
        s.sinDibujar = true;
        return pintarBloqueLogo();
    }
    if (d.cam === 'guias') {
        const si = document.getElementById('cam-guias').classList.toggle('puestas');
        b.setAttribute('aria-pressed', String(si));
        return guardarClave(CLAVE_GUIAS, si);
    }
    if (d.cam === 'borrar-logo') return borrarLogo();
    if (d.cam === 'escala-todos' || d.cam === 'escala-cero') {
        anotar(`${d.cam}${performance.now()}`);
        if (d.cam === 'escala-cero') ponerPieza({ ...pieza(), z: undefined, x: undefined, y: undefined, enc: undefined, claves: undefined });
        else {
            const a = CO.copiarAtributos(pieza());
            s.tramos = s.tramos.map((p) => (p.fuera ? p : CO.pegarAtributos(p, a)));
        }
        return cambio();
    }
    if (d.cam === 'turnar') {
        anotar(`turnar${performance.now()}`);
        s.tramos = CO.turnar(s.tramos, Object.fromEntries(Object.entries(s.encuadres).map(([id, e]) => [id, CO.encajar(e, s.sobra)])));
        return cambio();
    }
    if (d.cam === 'gancho') {
        anotar(`gancho${performance.now()}`);
        const p = pieza();
        s.gancho = { desde: p.desde, hasta: p.hasta, ...CO.encajar(CO.valorEn(p, p.desde), s.sobra), ...(p.claves ? { claves: p.claves } : {}) };
        return cambio();
    }
    if (d.cam === 'sin-gancho') return sinGancho();
    if (d.cam === 'armar') return void armar();
    // Sin tocar lo elegido para las próximas: solo este video sale en 1080.
    if (d.cam === 'armar-1080') return (s.calidad = '1080'), void armar();
    if (d.cam === 'olvidar-corte') {
        s.seCorto = false;
        borrarClave(CLAVE_ARMANDO);
        return pintarPanel();
    }
    if (d.cam === 'otro-camino') return s.cambiandoSonido ? undefined : void armar({ otroCamino: true });
    if (d.cam === 'cancelar') return void (s.cancelar = true);
    if (d.cam === 'cambiar') return s.cambiandoSonido ? undefined : volverAAjustar();
    if (d.cam === 'solo-efectos') return void soloLosEfectos();
    if (d.cam === 'solo-sonido') return void soloElSonido();
    if (d.cam === 'bajar') return bajarArchivo(s.hecho.archivo);
    if (d.cam === 'enviar') return compartirArchivo(s.hecho.archivo);
}
function teclas(e) {
    if (!s?.dura || s.armando || s.hecho || e.target.matches?.('input[type="text"], input[type="number"], textarea')) return;
    if (s.entera && !['Escape', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'f', 'F'].includes(e.key)) return; // ahí solo se mira
    const con = e.metaKey || e.ctrlKey, tecla = e.key.toLowerCase(), masOMenos = ['+', '=', '-', '_'].includes(e.key);
    if (con && tecla === 'z') e.shiftKey ? rehacer() : deshacer();
    else if (con && tecla === 'b') cortar('dividir'); // con Mayús, lo mismo: acá se corta todo junto
    else if (con && !e.altKey && tecla === 'c' && !String(getSelection())) copiarAtributos(); // con Mayús o sin: no hay otra cosa para copiar
    else if (con && !e.altKey && tecla === 'v') pegarAtributos();
    else if (e.altKey && !con && e.key.startsWith('Arrow') && !s.entera) mover(...{ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], e.shiftKey ? 20 : PASO);
    else if (e.altKey || (con && !masOMenos)) return;
    else if (tecla === 'q' || tecla === 'w') cortar(tecla === 'q' ? 'izquierda' : 'derecha');
    else if (e.code === 'Space') reproducir();
    else if (tecla === 'v') masRapido();
    else if (tecla === 'f') ampliar(!s.entera);
    else if (e.key === 'Escape' && s.entera) ampliar(false);
    else if (tecla === 's') cortar('dividir');
    else if (tecla === 'k') tocarClave('clave');
    else if (tecla === 'l' && suLed()) tocarLed('aca');
    else if (e.key === '1' || e.key === '2') encuadrar(e.key === '1' ? 'abierto' : 'cerca');
    else if (e.key === 'Backspace' || e.key === 'Delete') cortar('sacar');
    else if (masOMenos) {
        s.ventana = entre(s.ventana * (e.key === '-' || e.key === '_' ? 2 : 0.5), 1, 64);
        dibujarOnda();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        irAlCorte(e.key === 'ArrowUp' ? -1 : 1);
    } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.target.type !== 'range') {
        s.video.pause();
        irAPista(cursor() + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 10 : 1) * cuadro());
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
// El volumen de la cámara al mirar. Hasta 100 alcanza con el del video; para subirlo más (o en el iPhone, que no deja tocarlo)
// pasa por el contexto de sonido. Ya no se puede volver atrás: por eso, recién cuando hace falta.
function ponerVolumen() {
    const v = s.vol.camara;
    for (const x of [s.video, s.otro]) if (x) {
        const nodo = s.nodos?.get(x);
        if (nodo) {
            nodo.gain.value = v;
            continue;
        }
        x.volume = Math.min(1, v);
        if (Math.abs(x.volume - v) < 0.001) continue;
        contexto();
        if (!s.ac) continue;
        try {
            const g = s.ac.createGain();
            s.ac.createMediaElementSource(x).connect(g).connect(s.ac.destination);
            x.volume = 1;
            g.gain.value = v;
            (s.nodos ??= new Map()).set(x, g);
        } catch {
            /* queda como estaba: el terminado sale con el volumen elegido */
        }
    }
}
// Al soltar la barra con el video parado, un efecto solo, para saber cómo suena.
function probarEfecto() {
    if (!s.video.paused || !s.vol.efectos) return;
    contexto();
    const x = s.sonidos.pop ?? Object.values(s.sonidos)[0];
    if (!s.ac || !x) return;
    callar();
    sonarUno(x, 1, s.ac.currentTime + 0.02);
}
function sonarUno(x, propio, cuando) {
    const b = s.ac.createBuffer(1, x.muestras.length, x.frecuencia), f = s.ac.createBufferSource(), g = s.ac.createGain();
    b.copyToChannel(x.muestras, 0);
    f.buffer = b;
    g.gain.value = s.vol.efectos * propio;
    f.connect(g).connect(s.ac.destination);
    f.start(cuando);
    s.sonando.push(Object.assign(f, { gain: g, propio }));
}
function sonarEfectos() {
    if (!s) return;
    if (!s.pasando) callar();
    const vol = s.vol?.efectos;
    if (!s?.ac || s.video.paused || !vol) return;
    // Hasta donde termina lo que se está viendo de corrido: lo que sigue a un corte suena al pasarlo.
    const t = s.video.currentTime, t0 = s.ac.currentTime, termina = enElGancho() ? s.gancho.hasta : CO.loQueSale(s.tramos).find((x) => t < x.hasta)?.hasta ?? 0;
    const X = rondaCortada(enElGancho()), ahora = X.seg(t), hasta = X.seg(termina);
    for (const e of eventosDelVideo(X.r)) {
        const cuando = e.t - ahora, x = s.sonidos[e.tipo];
        if (e.t < X.inicio - X.previa || cuando < -0.02 || e.t >= hasta - 1e-6 || !x) continue;
        sonarUno(x, e.vol ?? 1, t0 + Math.max(0, cuando) / velocidad());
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

// Los efectos del terminado, cada uno en su segundo; el de un pedazo que no sale, no va.
function efectosDelTerminado(vol) {
    const partes = loQueVa(), dura = CO.cuantoDura(partes), { tramos, gancho } = s;
    const X = rondaCortada(), G = comoEs(), g = gancho ? gancho.hasta - gancho.desde : 0, x0 = X.seg(CO.loQueSale(tramos)[0].desde);
    const van = (Y) => eventosDelVideo(Y.r).filter((e) => e.t >= Y.inicio - Y.previa);
    const eventos = [
        ...(gancho ? van(G).map((e) => ({ ...e, t: e.t - G.seg(gancho.desde) })).filter((e) => e.t >= -1e-6 && e.t < g) : []),
        ...van(X).map((e) => ({ ...e, t: g + e.t - x0 })).filter((e) => e.t >= g - 1e-6 && e.t < dura)
    ].map((e) => ({ ...e, t: Math.max(0, e.t), vol: (e.vol ?? 1) * vol })).sort((a, b) => a.t - b.t);
    return { eventos, dura };
}
// Solo los efectos, en un WAV que dura lo mismo que el terminado y arranca con él (PF, 23/12/2026: con mucho ruido ambiente, separa las
// voces en CapCut «y se me pierden los efectos»). Sin armar el video, o con él ya armado. Con «Sin efectos» elegido, van al 100 %.
async function soloLosEfectos() {
    const yo = s, clave = JSON.stringify([s.tramos, s.gancho, s.corre, s.vol.efectos, s.ronda.cuadros]);
    const decir = (texto) => document.querySelectorAll('[data-efectos-nota]').forEach((x) => (x.textContent = texto));
    try {
        if (s.wav?.clave !== clave) {
            await s.juego.preparar(s.ronda);
            const { eventos, dura } = efectosDelTerminado(s.vol.efectos || 1);
            if (!eventos.length) return decir('En lo que quedó del video no suena ningún efecto.');
            const archivo = await archivoDePista({ eventos }, { eventos, duracion: dura, nombre: `efectos-${s.ronda.juego}-${sello(s.ronda.fecha)}.wav` });
            if (s !== yo) return;
            if (!archivo) return decir('Este navegador no puede armar los efectos.');
            s.wav = { clave, archivo };
        }
        if (!soloEnviar(s.wav.archivo)) bajarArchivo(s.wav.archivo);
        else await navigator.share({ files: [s.wav.archivo] });
        decir(NOTA_EFECTOS);
    } catch (e) {
        // En el iPhone, si tardó en armarse, el menú de compartir pide otro toque (ya está hecho: sale al instante).
        if (s === yo) decir(e?.name === 'NotAllowedError' ? 'Ya están: tocá de nuevo para enviarlos.' : e?.name === 'AbortError' ? NOTA_EFECTOS : 'No se pudieron armar los efectos. Probá de nuevo.');
    }
}
const NOTA_EFECTOS = 'Duran lo mismo que el video: en CapCut, poné los dos arrancando juntos.';
const botonEfectos = () => `<button class="ronda-chico cam-solo-efectos" data-cam="solo-efectos">${conDedo() ? 'Enviar' : 'Bajar'} solo los efectos</button><p class="ronda-nota" data-efectos-nota>${NOTA_EFECTOS}</p>`;

// ---------- Armar ----------
async function armar({ otroCamino = false } = {}) {
    if (s.armando) return;
    const yo = s, { ronda: r, juego } = s;
    if (s.hecho) volverAAjustar();
    s.video.pause();
    Object.assign(s, { armando: true, cancelar: false, avance: 0, falta: null, empezo: performance.now(), error: '', error4k: false, seCorto: false });
    // Si el celular cierra la página en el medio (en el iPhone, cuando el 4K no entra en la memoria), no hay error que atajar: queda
    // anotado que se estaba armando, y al volver a entrar se avisa y se ofrece el 1080.
    guardarClave(CLAVE_ARMANDO, { id: s.id, calidad: s.calidad, hora: Date.now() });
    document.getElementById('cam-caja').classList.add('armando');
    pintarPanel();
    try {
        await juego.preparar(r);
        const subs = losSubs();
        if (subs.length) await SU.cargarLetra(), recordarFrase();
        const [ancho, alto] = s.calidad === '4k' ? [2160, 3840] : [1080, 1920];
        const vol = s.vol.efectos;
        const partes = loQueVa(), { tramos, sobra, gancho } = s, { eventos, dura } = efectosDelTerminado(vol);
        const pista = vol && eventos.length ? await muestrasDePista(eventos, dura) : null;
        const grafica = graficaEn({});
        const hecho = await armarSobreCamara({
            archivo: s.archivo, camara: s.camara, partes, ancho, alto, otroCamino,
            nombre: `terminado-${r.juego}-${sello(r.fecha)}${s.calidad === '4k' ? '-4k' : ''}`,
            efectos: pista && { ...pista, t: 0 }, volumen: s.vol.camara, sujeta: vol > 1, color: s.color,
            escala: (t, i) => (gancho && !i ? CO.encajar(CO.valorEn(gancho, t), sobra) : CO.escalaEn(tramos, t, sobra)),
            dibujar: (c, t, i) => {
                grafica(c, t, ancho, alto, Boolean(gancho) && !i);
                dibujarLogo(c, ancho, alto);
                if (!(gancho && !i)) for (const sub of subs) SU.dibujarSubtitulo(c, sub, t, ancho, alto);
            },
            cortar: () => yo.cancelar || yo.cortado,
            alAvanzar: (x) => {
                yo.avance = x;
                const paso = performance.now() - yo.empezo;
                if (x >= 0.05 && paso > 3000 && (!yo.falta || performance.now() - yo.falta.cuando > 1000)) yo.falta = { segundos: (paso * (1 - x)) / x / 1000, cuando: performance.now() };
                const barra = document.getElementById('cam-avance'), texto = document.getElementById('cam-tiempo');
                if (barra) barra.style.width = `${Math.round(x * 100)}%`;
                if (texto) texto.textContent = textoFalta(yo);
            }
        }).finally(() => borrarClave(CLAVE_ARMANDO));
        if (s !== yo) return;
        s.hecho = { ...hecho, texto: `${ancho} × ${alto}, ${minutos(dura)}`, vol: { ...s.vol } };
        r.video = true;
        cambiarRonda(s.id, { video: true }).catch(() => {});
        // El terminado, para mirarlo ahí mismo.
        s.urlHecho = URL.createObjectURL(hecho.archivo);
        const v = Object.assign(document.createElement('video'), { id: 'cam-hecho', controls: true, playsInline: true, preload: 'auto', src: s.urlHecho });
        document.getElementById('cam-caja').append(v);
    } catch (e) {
        borrarClave(CLAVE_ARMANDO);
        if (s !== yo) return;
        if (e?.codigo !== MOTIVO.CANCELADO) {
            console.warn('No se pudo armar el video con la cámara.', e);
            s.error = e?.codigo === MOTIVO.NO_PUEDE && s.calidad === '4k'
                ? 'Este equipo no pudo armarlo en 4K. Cerrá otras apps y probá de nuevo, o armalo en 1080.'
                : 'No se pudo armar el video. Cerrá otras apps, fijate que haya lugar y probá de nuevo.';
            s.error4k = s.calidad === '4k';
        }
    }
    s.armando = false;
    if (s.error) irASolapa('mas');
    document.getElementById('cam-caja')?.classList.remove('armando');
    s.sinDibujar = true;
    pintarPagina();
}
function pintarPagina() {
    document.querySelector('.cam-pagina')?.classList.toggle('hecho', Boolean(s.hecho));
    pintarPanel();
}
// Con el video ya armado, le cambia solo el sonido (el volumen de la cámara y el de los efectos): la imagen queda como está. Lo demás
// no puede haber cambiado: con el video armado, la pantalla no deja tocar nada más.
async function soloElSonido() {
    if (!s.hecho?.vol || s.armando || s.cambiandoSonido || !sonidoCambio()) return;
    const yo = s, antes = s.hecho, r = s.ronda;
    Object.assign(s, { cambiandoSonido: true, errorSonido: '' });
    document.getElementById('cam-hecho')?.pause();
    pintarPanel();
    try {
        await s.juego.preparar(r);
        const vol = s.vol.efectos, camara = s.vol.camara, partes = loQueVa(), { eventos, dura } = efectosDelTerminado(vol);
        const pista = vol && eventos.length ? await muestrasDePista(eventos, dura) : null;
        const hecho = await cambiarSonido({
            terminado: antes.archivo, archivo: s.archivo, camara: s.camara, partes, nombre: antes.archivo.name.replace(/\.mp4$/, ''),
            efectos: pista && { ...pista, t: 0 }, volumen: camara, sujeta: vol > 1
        });
        if (s !== yo || s.hecho !== antes) return;
        // Sin compresor de sonido (pasa en algunos navegadores) no hay mezcla nueva: el video queda como estaba, y se dice.
        if (hecho.sinEfectos) throw Object.assign(new Error('sin compresor de sonido'), { sinCompresor: true });
        s.hecho = { ...antes, ...hecho, vol: { camara, efectos: vol }, sonidoCambiado: true };
        const v = document.getElementById('cam-hecho'), t = v?.currentTime ?? 0;
        if (s.urlHecho) URL.revokeObjectURL(s.urlHecho);
        s.urlHecho = URL.createObjectURL(hecho.archivo);
        if (v) {
            v.src = s.urlHecho;
            if (t) v.currentTime = t;
        }
    } catch (e) {
        if (s !== yo) return;
        if (!e?.sinCompresor) console.warn('No se pudo cambiar solo el sonido.', e);
        s.errorSonido = e?.sinCompresor ? 'Este navegador no puede mezclar el sonido: el video quedó como estaba. En el iPhone hace falta el sistema al día.'
            : 'No se pudo cambiar solo el sonido. El video quedó como estaba: para cambiarlo, tocá «Cambiar algo y armar de nuevo».';
    }
    if (s !== yo) return;
    s.cambiandoSonido = false;
    pintarPanel();
}
function volverAAjustar() {
    document.getElementById('cam-hecho')?.remove();
    if (s.urlHecho) URL.revokeObjectURL(s.urlHecho);
    Object.assign(s, { hecho: null, urlHecho: null, sinDibujar: true, errorSonido: '' });
    pintarPagina();
}
