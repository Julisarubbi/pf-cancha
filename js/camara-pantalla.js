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

import { htmlVelocidad, ponerVelocidad } from './velocidad.js';
import { leerRonda, leerAudio, audioComoNumeros } from './rondas.js';
import { juegoDe, valorRetoque } from './juegos-ronda.js';
import { duracionDeRonda, eventosDelVideo, inicioDe, htmlNombres } from './rondas-pantalla.js';
import { camaraDe, pesoPorSegundo } from './camara.js';
import * as CO from './camara-cortes.js';
import { cuadrosDe, cuadrosDeRonda } from './cuadros.js';
import { campoDeVideo } from './elegir-video.js';
import { dondeSeMarco } from './cargar-video.js';
import { muestrasDeSonido, puedeCompartir, soloEnviar } from './sonidos.js';
import { COMO_CAPCUT } from './color-camara.js';
import { alGuardar, s, ponerEstado, borrarClave, CLAVE_ARMANDO, callar, leerClave, flecha, CLAVE_COSTADOS, losBloques, repartirFrase, iconoPlay, iconoCuadro, CLAVE_GUIAS, cabeza, enElGancho, cualSale, pieza, pintarClaves, altoFrase, ponerVolumen, probarEfecto, esc, minutos, pista, EFECTOS, VOLUMEN_MAX, elegidor, grande, cuadro, porciento, datoSonido, datoColor, suLed, loQueVa, sonidoCambio, notaSoloSonido, CLAVE_ATRIBUTOS, camaraAca, pintarFlechas, textoEscala, guardarLuego, ponerCamara, PASO, anotar, pantalla, cajaYaArmado, pintarYaArmado, traerArmado } from './camara-base.js';
import { leerLogos, leerRaya, manejarRaya, subirLogo, htmlLogo } from './camara-logo.js';
import { cerrarPublicar, htmlPublicar } from './camara-portada.js';
import { guardar, recordarCursor, teclas, tocar, alCambiar } from './camara-cambiar.js';
import { alCambiarTamano, dibujar, dibujarOnda, medirVuelta } from './camara-grafica.js';
import { elDeAntes, pintarElegir, pintarVista, elegir, chica, SOLAPAS, conDos, atender, alistarElQueSigue, conDedo } from './camara-elegir.js';
import { elegirBloque, ponerTexto, datoTexto, htmlTexto, corridoLineas, verLinea, verTapa } from './camara-subtitulos.js';
import { pintarBotonLed, ponerNombre, pintarReloj, htmlLed, pintarLinea } from './camara-cartel.js';
import { pasarCorte, manejarEntera, manejarLinea, manejarOnda, arrastrarEnElVideo } from './camara-completa.js';
import { botonEfectos, notaRinde } from './camara-armar.js';
import { enEspera, estaEnFila, laFila } from './fila-armados.js';
import { vaciarVideo } from './comun.js';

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
const pesoDe = (bytes) => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1).replace('.', ',')} GB` : `${Math.max(1, Math.round(bytes / 1e6))} MB`);
const NOMBRES = { abierto: 'Abierto', cerca: 'Cerca' };

alGuardar((alIrse) => guardar(alIrse)); // js/camara-base.js: guardarLuego guarda con esto

export function salirDeCamara() {
    if (!s) return;
    cerrarPublicar();
    recordarCursor();
    if (s.armando) borrarClave(CLAVE_ARMANDO); // se fue a propósito: no es que se cortó
    s.cortado = true; // si estaba armando, se corta
    cancelAnimationFrame(s.vuelta);
    clearTimeout(s.guardarLuego);
    if (s.guardarLuego) guardar();
    callar();
    s.ac?.close?.().catch(() => {});
    for (const v of [s.video, s.otro, document.getElementById('cam-hecho')]) vaciarVideo(v); // (también el del video ya armado)
    for (const u of [s.url, s.urlHecho]) if (u) URL.revokeObjectURL(u);
    removeEventListener('keydown', teclas);
    removeEventListener('resize', alCambiarTamano);
    ponerEstado(null);
}

export async function pantallaCamara(app, id) {
    salirDeCamara();
    app.onclick = null;
    app.innerHTML = '<section class="pagina"><p class="nota">Abriendo la ronda…</p></section>';
    const yo = ponerEstado({ app, id, cortado: false, sonidos: {}, sonando: [], t: 0 });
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
    traerArmado().catch(() => {}); // el video de esta ronda que quedó guardado en el aparato, si hay (js/armados.js)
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

// ---------- La línea de tiempo ----------
// Lo que sale, uno pegado al otro, con el gancho adelante (CO.pistaDe): se arma de nuevo solo si cambió. Los cortes se guardan
// en segundos de la cámara; todo lo que se ve (la línea, el reloj, las flechas) va en segundos del terminado.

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
        medirVuelta(!v.paused && !v.seeking && !s.armando);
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
        // Lo que se ve mientras arma (el avance, «Pausar» y «Cancelar») está en la pantalla oscura: js/camara-armar.js.
        caja.innerHTML = '<button class="boton" disabled>ARMANDO…</button>';
        return;
    }
    if (s.hecho) {
        const a = s.hecho.archivo;
        const bajar = `<button class="limpio-boton" data-cam="bajar">BAJAR EL VIDEO</button>`, enviar = `<button class="limpio-boton" data-cam="enviar">ENVIAR EL VIDEO</button>`;
        caja.innerHTML = `<p class="cam-listo">Listo: ${esc(s.hecho.texto)} · ${pesoDe(a.size)}</p>
${s.hecho.tardo ? `<p class="ronda-nota cam-tardo">Se armó en ${esc(s.hecho.tardo)}.</p>` : ''}
<p class="ronda-nota${['lugar', 'no'].includes(s.hecho.enLaApp) ? ' rojo' : ''}" id="cam-en-la-app">${notaEnLaApp()}</p>
<div class="limpio-botones">${soloEnviar(a) ? enviar : bajar + (puedeCompartir(a) ? enviar : '')}</div>
${soloEnviar(a) ? '<p class="ronda-nota">En el menú que se abre, «Guardar video» lo deja en Fotos.</p>' : ''}
<p class="ronda-nota" id="cam-texto-copiado" role="status"></p>
${s.hecho.parcial ? '<div class="cam-de-cero"><p class="ronda-nota">Lo que no cambió se copió tal cual del armado anterior: es el mismo video, sin volver a comprimirlo. Si algo no quedó como esperabas, armalo entero.</p><button class="ronda-texto" data-cam="armar-de-cero">Armarlo entero de nuevo</button></div>' : ''}
${s.hecho.sinEfectos ? '<p class="ronda-nota rojo">Salió sin los efectos: este navegador no puede mezclar el sonido. En el iPhone hace falta el sistema al día.</p>' : ''}
${s.hecho.mudo ? '<p class="ronda-nota rojo">Salió sin sonido: no se pudo leer el de este video.</p>' : ''}
${htmlPublicar()}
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
  <div class="cam-pruebas"><button class="ronda-chico" data-cam="probar">Armar 10 s de prueba, desde acá</button><button class="ronda-chico" data-cam="medir">¿Cuánto tarda en ${conDedo() ? 'este celular' : 'esta compu'}?</button></div>
  <p class="ronda-nota" id="cam-rinde">${notaRinde() || 'La prueba es un pedazo tal cual va a salir, para mirarlo antes de armar todo. Lo otro arma 5 segundos en 1080 y en 4K y dice cuánto tardaría el video entero.'}</p>
  ${htmlFila()}
  ${elegidor('Elegir otro video', 'ronda-texto cam-otro')}`)}
${htmlPublicar()}
${cajaYaArmado(' data-en="mas"')}
${dondeSeMarco(s.id) ? `<a class="cam-bloque cam-celu cam-a-marcas" data-en="mas" href="${esc(dondeSeMarco(s.id))}" data-marcas>Corregir las marcas</a>` : ''}`;
    campoDeVideo(document.getElementById('cam-archivo'), elegir);
    pintarYaArmado();
    pintarPedazo();
    pintarBotonLed();
    altoFrase();
    verLinea(corrido);
    verTapa();
}

// La fila de armados (js/fila-armados.js), en «El video que sale»: sumar esta ronda y, si hay alguna, armarlas.
function htmlFila() {
    const n = enEspera(), esta = estaEnFila(s.id);
    return `<div class="cam-pruebas"><button class="ronda-chico" data-cam="${esta ? 'fila-sacar' : 'fila-sumar'}">${esta ? 'Sacar de la fila' : 'Sumar a la fila de armados'}</button>${n ? `<button class="ronda-chico fuerte" data-cam="fila-armar">Armar la fila (${n})</button>` : ''}</div>
  <p class="ronda-nota" id="cam-fila-nota">${n ? `En la fila: ${laFila().filter((x) => x.estado === 'espera').map((x) => esc(x.titulo)).join(', ')}. Abrí otra ronda con su video para sumarla, o armalas ahora. <a href="#/armados">Ver la fila</a>` : 'La fila arma varios videos uno atrás del otro: sumá este, abrí otra ronda con su video y sumala también. Conviene dejarlo enchufado.'}</p>`;
}
// El terminado queda en el aparato hasta que se baja (js/armados.js): acá dice si quedó.
function notaEnLaApp() {
    const como = s.hecho?.enLaApp;
    return como === 'si' ? 'Quedó guardado acá: si salís sin bajarlo, lo encontrás en <a href="#/armados">Videos armados</a>.'
        : como === 'lugar' ? 'No hay lugar para guardarlo acá: bajalo antes de salir, o después hay que armarlo de nuevo.'
            : como === 'no' ? 'No se pudo guardar acá: bajalo antes de salir, o después hay que armarlo de nuevo.' : 'Guardándolo acá…';
}
function pintarEnLaApp() {
    const nota = document.getElementById('cam-en-la-app');
    if (!nota || !s?.hecho) return;
    nota.innerHTML = notaEnLaApp();
    nota.classList.toggle('rojo', ['lugar', 'no'].includes(s.hecho.enLaApp));
}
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
const FLECHAS = [[-1, 0, 'a la izquierda', 180], [1, 0, 'a la derecha', 0], [0, 0, 'al centro', 0], [0, -1, 'para arriba', -90], [0, 1, 'para abajo', 90]];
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

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./camara-base.js).
Object.assign(pantalla, { ponerOnda, pintar, pintarPanel, pintarCortes, pintarPedazo, mover, pintarEnLaApp });
