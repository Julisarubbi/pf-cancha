// La base de la pantalla de cortes (js/camara-pantalla.js): su estado y las piezas chicas que usan todas sus partes.
//
// La pantalla se partió el 25/12/2026 (PF: «hacelo el 9 completo»; había llegado a 3000 líneas en un solo archivo). Cada parte
// (js/camara-logo.js, -portada, -elegir, -grafica, -cartel, -subtitulos, -completa, -cambiar y -armar) importa de acá y de las partes de más abajo,
// nunca de la pantalla ni de una parte de más arriba: lo que necesita de más arriba lo pide por `pantalla`, el registro.

import { velocidad } from './velocidad.js';
import { tituloDe, rondaEnOtroTiempo, camposRetoques } from './juegos-ronda.js';
import { duracionDeRonda, inicioDe, escalado, eventosDelVideo, sello } from './rondas-pantalla.js';
import { capaQuieta, huellaEstable } from './grafica-quieta.js';
import * as CO from './camara-cortes.js';
import { dondeSeMarco } from './cargar-video.js';
import { archivoDePista, bajarArchivo, soloEnviar, puedeCompartir } from './sonidos.js';
import { armadoDe, archivoDeArmado, cuandoFue } from './armados.js';
import { megas } from './espacio.js';
import { modoParaSonar } from './limpio.js';
import { correctorDeColor, enMac } from './color-camara.js';
import * as SU from './subtitulos.js';
import { flecha, iconoCuadro } from './iconos.js';
import { esc } from './comun.js';
export { flecha, iconoCuadro, esc };

// El estado de la pantalla abierta (null: no hay ninguna). Lo pone y lo saca la pantalla, con ponerEstado; las partes lo leen y
// le cambian lo de adentro.
export let s = null;
export const ponerEstado = (x) => (s = x);

export const entre = (x, a, b) => Math.max(a, Math.min(b, x));
export const borrarClave = (clave) => {
    try {
        localStorage.removeItem(clave);
    } catch {
        /* no se puede tocar lo guardado: no pasa nada */
    }
};
export const leerClave = (clave) => {
    try {
        return JSON.parse(localStorage.getItem(clave) ?? 'null');
    } catch {
        return null;
    }
};
export const guardarClave = (clave, v) => {
    try {
        localStorage.setItem(clave, JSON.stringify(v));
    } catch {
        /* sin lugar: vale mientras esté abierta */
    }
};

// Se guarda un ratito después del último cambio (así no se escribe en cada toque). Qué se guarda lo dice la pantalla, con alGuardar.
let guardar = () => {};
export const alGuardar = (f) => (guardar = f);
export function guardarLuego() {
    clearTimeout(s.guardarLuego);
    s.guardarLuego = setTimeout(() => guardar(), 400);
}
// Un aviso corto arriba de la línea de tiempo, que se va solo.
export function avisito(texto) {
    const caja = document.getElementById('cam-aviso');
    if (!caja) return;
    caja.textContent = texto;
    caja.classList.add('va');
    clearTimeout(s.tAviso);
    s.tAviso = setTimeout(() => caja.classList.remove('va'), 1600);
}
// Agarrar y arrastrar. Suelta siempre primero, pase lo que pase después, y si el botón ya no está apretado, también (PF,
// 23/12/2026: «paso por encima de la línea y se me mueve»: un clic sin arrastrar daba un error y quedaba agarrada).
// usar(e, empieza) en cada movimiento y alSoltar(e) al final.
export function deslizar(el, usar, alSoltar) {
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

// Lo que una parte le pide a las de más arriba (a otra parte o a la pantalla). Cada archivo anota acá, al cargarse, las funciones suyas
// que piden los de abajo; se usan recién cuando la pantalla está andando.
export const pantalla = {};

export const iconoPlay = '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>';
const iconoPausa = '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor"/></svg>';
const rombo = (lleno) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="${lleno ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9 9-9 9-9-9z"/></svg>`;
export const minutos = (t) => {
    const d = Math.round(Math.max(0, t) * 10);
    return `${Math.floor(d / 600)}:${String(Math.floor((d % 600) / 10)).padStart(2, '0')},${d % 10}`;
};
export const SEGURO = 0.5; // de 0 a 1, lo parecido que tiene que ser el sonido para darlo por ubicado
const ENTERO_HASTA = 180; // un video más corto que esto sale entero; uno largo, solo la parte de la ronda
export const EFECTOS = [['no', 'Sin efectos', 0], ['bajos', 'Más bajos', 0.5], ['si', 'Normales', 1]];
export const VOLUMEN_MAX = 2; // el doble de como se grabó
// Los juegos con tablero (falta, carrera, campeones…) no tienen tamaño ni altura propios: van en un cuadro sobre la cámara,
// abajo, para no taparle la cara al hincha. Se acuerda del último lugar que se usó.
export const CLAVE_TABLERO = 'pfc:camara:tablero', CLAVE_TEXTO = 'pfc:camara:texto'; // el del texto: { tam, y, frases: { <juego>: [...] } }
export const CLAVE_RINDE = 'pfc:camara:rinde'; // cuánto tarda este aparato en armar (js/camara-armar.js)
export const CLAVE_ATRIBUTOS = 'pfc:camara:atributos', CLAVE_GUIAS = 'pfc:camara:guias', CLAVE_COSTADOS = 'pfc:camara:costados', CLAVE_VOLUMEN = 'pfc:camara:volumen', CLAVE_COLOR = 'pfc:camara:color', CLAVE_CALIDAD = 'pfc:camara:calidad';
// Qué se estaba armando (por si el celular cerró la página en el medio) y dónde quedó el cursor de cada ronda (para volver ahí al recargar).
export const CLAVE_ARMANDO = 'pfc:camara:armando', CLAVE_CURSOR = 'pfc:camara:cursor';
// «Corregir las marcas»: la pantalla donde se marcó, con el video y las marcas puestas; al volver, los cortes siguen.
// En la pantalla de cortar va todo en un renglón, con ARMAR a la derecha.
export const cabeza = (corta = false, marcas = dondeSeMarco(s.id)) => {
    const volver = `<a class="volver" href="#/rondas/${encodeURIComponent(s.id)}">${flecha} La ronda</a>`;
    const titulo = `<div class="cam-cabeza"><h1>Con el video de la cámara</h1><p class="ronda-datos">${esc(s.ronda.nombre || 'Hincha')} · ${esc(tituloDe(s.ronda))}</p>${marcas ? `<a class="ronda-texto cam-marcas" href="${esc(marcas)}" data-marcas>Corregir las marcas</a>` : ''}</div>`;
    return corta ? `<div class="arriba">${volver}${titulo}<span class="cam-arriba-dato" id="cam-arriba-dato"></span><button class="cam-arriba-publicar cam-compu" id="cam-arriba-publicar" data-cam="publicar" title="La portada del video y el texto para publicarlo">Portada y texto</button><button class="cam-arriba-armar" id="cam-arriba-armar" data-cam="armar">ARMAR<span class="cam-compu">&nbsp;EL VIDEO</span></button></div>` : `<div class="arriba">${volver}<p class="marca">PF CANCHA</p></div>
  ${titulo}`;
};
export const elegidor = (texto, clase) => `<label class="${clase}">${texto}<input type="file" id="cam-archivo" accept="video/*" hidden></label>`;
// ¿La cámara grabó en 4K?
export const grande = () => Math.min(s.video.videoWidth, s.video.videoHeight) >= 2000;
export const cuadro = () => 1 / entre(s.camara?.video?.cps ?? 30, 10, 60);
export function pista() {
    const m = (s.pistaHecha ??= {});
    if (m.tramos !== s.tramos || m.gancho !== s.gancho) Object.assign(m, { tramos: s.tramos, gancho: s.gancho, lista: CO.pistaDe(s.tramos, s.gancho) });
    return m.lista;
}
export const enElGancho = () => Boolean(s.enGancho && s.gancho);
export const cursor = () => CO.enPista(pista(), s.t, enElGancho());
// El pedazo donde está el cursor (si justo quedó en algo que no sale, el que sigue o, si no hay, el último).
export function cualSale(t = s.t) {
    const T = s.tramos, i = CO.cualEs(T, t);
    if (!T[i].fuera) return i;
    const j = T.findIndex((x, k) => k > i && !x.fuera);
    return j < 0 ? T.findLastIndex((x) => !x.fuera) : j;
}
export const pieza = () => (enElGancho() ? s.gancho : s.tramos[cualSale()]);
export function ponerPieza(p) {
    if (enElGancho()) s.gancho = p;
    else s.tramos = CO.cambiar(s.tramos, cualSale(), p);
}
// Cómo se ve la cámara en este momento, y cambiarlo: si el pedazo tiene fotogramas clave, el cambio va en uno, acá.
export const camaraAca = () => CO.encajar(CO.valorEn(pieza(), s.t), s.sobra);
export function ponerCamara(v) {
    const e = CO.encajar(v, s.sobra), p = pieza();
    ponerPieza(CO.conClaves(p) ? CO.ponerClave(p, alCuadro(s.t), e) : { ...p, ...e, claves: undefined });
    if (!CO.conClaves(p)) recordarEncuadreDe(e);
    s.sinDibujar = true;
}
// Un solo pedazo, de `desde` a `hasta`: lo demás queda afuera, a mano para volver a ponerlo.
export const soloEsto = (desde, hasta) => {
    let T = CO.entero(s.dura);
    if (hasta < s.dura - CO.MINIMO) T = CO.terminarEn(T, hasta);
    return desde > CO.MINIMO ? CO.empezarEn(T, desde) : T;
};
export function partePorDefecto() {
    s.tramos = s.dura <= ENTERO_HASTA ? CO.entero(s.dura) : soloEsto(alCuadro(entre(s.inicio + s.corre - 3, 0, s.dura - 1)), alCuadro(entre(s.fin + s.corre + 1, 1, s.dura)));
}
// El comienzo del cuadro que se ve en el segundo t: los cortes van siempre entre dos cuadros.
export function alCuadro(t) {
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
export function ponerCamaraEn(v, { z, x, y }) {
    const caja = document.getElementById('cam-caja');
    Object.assign(v.style, { width: `${s.sobra.x * 100}%`, height: `${s.sobra.y * 100}%`, transform: `translate(-50%, -50%) translate(${x * caja.clientWidth}px, ${y * caja.clientHeight}px) scale(${z})` });
}
export const porciento = (v) => `${Math.round(v * 100)} %`;
// Con el video ya armado: las dos barras del sonido y «Cambiar solo el sonido» (PF, 24/12/2026). La imagen no se vuelve a armar: tarda
// segundos (js/mp4-sonido.js). El botón se prende cuando una barra quedó distinta de como salió el video (s.hecho.vol).
export const sonidoCambio = () => Boolean(s.hecho?.vol) && (Math.abs(s.vol.camara - s.hecho.vol.camara) > 0.001 || Math.abs(s.vol.efectos - s.hecho.vol.efectos) > 0.001);
export const notaSoloSonido = () => (s.cambiandoSonido ? 'Cambiando el sonido…' : s.errorSonido ? s.errorSonido : s.hecho?.sonidoCambiado && !sonidoCambio() ? 'Listo: el video ya tiene el sonido nuevo. La imagen es la misma.' : 'Mové una barra y tocá el botón: tarda unos segundos y la imagen queda igual, sin armarla de nuevo.');
export function pintarSoloSonido() {
    const boton = document.querySelector('[data-cam="solo-sonido"]'), nota = document.getElementById('cam-sonido-nota');
    if (!boton || s.cambiandoSonido) return;
    s.errorSonido = '';
    boton.disabled = !sonidoCambio();
    nota.classList.remove('rojo');
    nota.textContent = notaSoloSonido();
}
export const datoSonido = () => `Video ${porciento(s.vol.camara)} · Efectos ${porciento(s.vol.efectos)}`;
export const datoColor = () => (s.color ? String(Math.round(s.color)) : 'No');
// Lo que dice un desplegable cerrado, y cuál de sus botones está elegido, mientras se mueve su barra.
export function ponerDato(id, texto, elegido) {
    const caja = document.querySelector(`[data-pliega="${id}"]`);
    if (!caja) return;
    caja.querySelector('[data-dato]').textContent = texto;
    for (const b of caja.querySelectorAll('[role="radio"]')) {
        const si = elegido(b.dataset);
        b.classList.toggle('activo', si);
        b.setAttribute('aria-checked', String(si));
    }
}
// Las flechas de la cámara (PF, 23/12/2026: «que tengamos flechitas para yo poder ajustar la cámara»). Un toque la corre PASO, en
// puntos de un video de 1080 × 1920; apretadas siguen, cada vez más rápido. La del medio la centra.
export const PASO = 4;
export function pintarFlechas() {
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
// Los fotogramas clave del pedazo: ponerlo o sacarlo donde está el cursor, y pasar de uno a otro.
export function pintarClaves() {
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
export function textoEscala(z) {
    const v = s.video, [w, h] = s.calidad === '4k' && grande() ? [2160, 3840] : [1080, 1920];
    const nitidez = 1 / (Math.max(w / v.videoWidth, h / v.videoHeight) * z);
    if (nitidez < 0.6 && z > 1) return `Empieza a perder nitidez: la cámara grabó en ${Math.min(v.videoWidth, v.videoHeight) >= 2000 ? '4K' : '1080'}.${grande() ? ' En 1080 se ve más nítida.' : ''}`;
    if (s.sobra.x > 1.02 && z === 1) return 'La cámara grabó acostada: arrastrala en el video para elegir qué parte se ve.';
    return '';
}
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
export function rondaCortada(gancho = false) {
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
// La gráfica va en una capa aparte, que se pone encima de la cámara. Si de un cuadro al otro el motor dibujaría lo mismo,
// la capa no se dibuja de nuevo (js/grafica-quieta.js): sale el mismo cuadro con menos trabajo. `hojas.capa.cuenta` dice
// cuántos se dibujaron y cuántos quedaron como estaban.
export function graficaEn(hojas) {
    const capa = (hojas.capa ??= capaQuieta());
    const { juego } = s, mirar = juego.quieta !== false; // lo dice el motor: los que no se comprobaron se dibujan siempre
    // Lo que se le pide a la capa en el momento t, y dónde va pegada: null si en ese momento no va la gráfica.
    const pedido = (t, ancho, alto, gancho) => {
        const { r, seg, inicio, previa, fin } = rondaCortada(gancho), enRonda = seg(t);
        if (enRonda < inicio - previa - 1e-4 || enRonda > fin) return null;
        if (juego.encuadre) return { w: ancho, h: alto, x: 0, y: 0, pintar: (x) => juego.dibujar(x, enRonda, r, r.aciertos, { fondo: false }), como: { mirar } };
        const w = Math.round(s.lugar.k * ancho), k = w / juego.ancho, h = Math.round(juego.alto * k);
        return {
            w, h, x: Math.round((ancho - w) / 2), y: Math.round(entre(s.lugar.y * alto - h / 2, 0, alto - h)),
            pintar: (x) => juego.dibujar(x, enRonda, r, r.aciertos), como: { mirar, antes: (x) => x.setTransform(k, 0, 0, k, 0, 0), vista: (x) => escalado(x, k, juego.ancho, juego.alto) }
        };
    };
    const dibujar = (c, t, ancho, alto, gancho = false) => {
        const p = pedido(t, ancho, alto, gancho);
        if (!p) return;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.imageSmoothingQuality = 'high';
        c.drawImage(capa.con(p.w, p.h, p.pintar, p.como), p.x, p.y);
    };
    // La huella de la gráfica en ese momento, que vale de una sesión a otra (para armar de nuevo solo lo que cambió: ver
    // huellaEstable, en js/grafica-quieta.js). `ya`: la capa se acaba de dibujar para ese mismo momento, y su lista ya está;
    // si no, se mira sin dibujar. null si no se puede asegurar.
    dibujar.huella = (t, ancho, alto, gancho = false, ya = false) => {
        const p = pedido(t, ancho, alto, gancho);
        if (!p) return 'sin';
        const h = huellaEstable(ya ? capa.lista : capa.mirarSolo(p.w, p.h, p.pintar, p.como));
        return h && `${p.w},${p.h},${p.x},${p.y}:${h}`;
    };
    return dibujar;
}
// Con cuántos puntos se pinta la vista previa mientras suena: 1 es entera. Baja de escalón si la pantalla no llega a
// tiempo (medirVuelta, en js/camara-grafica.js). En pausa, siempre entera.
export const LIVIANA = [1, 0.75, 0.55, 0.4];
export const livianaAhora = () => (s?.video && !s.video.paused && !s.armando ? LIVIANA[s.liviana ?? 0] : 1);
// { z, x, y } de la cámara en este momento.
export const comoSeVe = () => (enElGancho() ? CO.encajar(CO.valorEn(s.gancho, s.t), s.sobra) : CO.escalaEn(s.tramos, s.t, s.sobra));
// La cámara con su corrección de color: el cuadro que se está viendo, corregido, en un lienzo encima del video. Es la misma cuenta
// que la del terminado.
export function pintarColor(como) {
    const c = document.getElementById('cam-color'), v = s.video;
    if (!c) return;
    if (!s.color) {
        c.hidden = true;
        return;
    }
    s.faltaColor = v.readyState < 2 || v.seeking || !v.videoWidth;
    if (s.faltaColor) return; // está buscando: queda el cuadro de antes, y se dibuja apenas llegue
    // (Mientras suena, con menos puntos si la pantalla no llega a tiempo: ver medirVuelta, en js/camara-grafica.js.)
    const k = Math.min(1, 1080 / Math.min(v.videoWidth, v.videoHeight)) * livianaAhora(), w = Math.round(v.videoWidth * k), h = Math.round(v.videoHeight * k);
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
export const suLed = () => s?.juego?.carteles ?? null;
export const listaLed = () => suLed().limpiar(rondaCortada().r.carteles);
// De los segundos de la ronda cortada a los de la pista, y al revés.
export function pistaLed() {
    const p = comienzo(), cero = p.va - rondaCortada().seg(p.desde), D = CO.duraPista(pista());
    return { aU: (t) => t + cero, deU: (u) => u - cero, desde: p.va, D };
}
// Los que se ven, con sus puntas en la pista: { i, x, a, b, sigue } (sigue: no tiene marcado cuándo se va).
export function ledEnPista() {
    if (!suLed() || !s.ronda.carteles?.length) return [];
    const { aU, desde, D } = pistaLed(), v = listaLed();
    return v.map((x, i) => ({ i, x, a: aU(x.desde), b: Number.isFinite(x.hasta) ? aU(x.hasta) : v[i + 1] ? aU(v[i + 1].desde) : D, sigue: !Number.isFinite(x.hasta) })).filter((q) => q.b > desde && q.a < D);
}
export const coma = (v) => v.toFixed(1).replace('.', ',').replace(/,0$/, '');
export const losNombres = () => s.juego.nombres && Object.fromEntries(s.juego.nombres.lista(s.ronda).map((x) => [x.clave, x.nombre]));
// En la línea: un carril lila con sus puntas (en el celular, en «Gráfica», arriba del sonido; en las otras solapas, una raya abajo).
export function dibujarLed(x, w, h, K, enX) {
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
// Lo que se puede agarrar en la línea: { que: 'corte' | 'desde' | 'hasta', i, u, hay }.
export function bordes() {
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
export const clavesEnPista = () => pista().flatMap((p) => ((p.i < 0 ? s.gancho : s.tramos[p.i]).claves ?? []).flatMap((k, j) => (k.t >= p.desde - 1e-3 && k.t < p.hasta ? [{ i: p.i, j, t: k.t, u: p.va + Math.max(0, k.t - p.desde) }] : [])));
export function pintarPlay() {
    const b = document.getElementById('cam-play');
    if (!b || !s) return;
    const anda = !s.video.paused;
    b.innerHTML = document.getElementById('cam-entera-play').innerHTML = anda ? iconoPausa : iconoPlay;
    b.setAttribute('aria-label', anda ? 'Pausa' : 'Reproducir');
    document.getElementById('cam-fija').classList.toggle('anda', anda);
}
export const activo = () => ({ id: s.bloque, frase: s.frase, sub: s.sub, desde: s.desde, cortos: s.cortos });
export const cuandoVa = (b) => (b.id === null ? -1 : b.sub?.marcas[0] ?? b.desde ?? 0);
export const losBloques = () => [...(s.guardados ?? []), activo()].sort((a, b) => cuandoVa(a) - cuandoVa(b));
export const losSubs = () => losBloques().map((b) => b.sub).filter(Boolean);
// Hasta cuántas letras entran en cada subtítulo: al comienzo, cortitos; una traducción se lee mejor con unas palabras más.
const LARGO = 22;
export const enLineas = () => SU.partir(s.frase, s.bloque && !s.cortos ? LARGO : undefined);
// Los del comienzo:
// (PF, 23/12/2026: «agregarle subtítulos solamente al comienzo… es lo último que me faltaría».) Las cuentas y el dibujo, en
// js/subtitulos.js. Se escribe la frase y se reparte sola desde donde arranca el video (después del gancho), con el sonido.
// Después, cada línea se corre: con «Aparece acá» y «Se va acá», o en la línea de tiempo. s.frase: lo escrito; s.sub: { lineas,
// marcas, tam, y, pareja, sola } (pareja: nadie corrió una línea a mano, así que al decir dónde empieza o termina la frase se
// reparten todas de nuevo; sola: se repartió sin el sonido, y se vuelve a repartir cuando está).
export const SUBS = { arriba: 16, alto: 17 };
export function textoGuardado(antes) {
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
export function medidasTexto(g = medidasDeAntes()) {
    const de = (k) => entre(Number.isFinite(g?.[k]) ? g[k] : SU.COMO_CAPCUT_TEXTO[k], SU.LIMITES[k].min, SU.LIMITES[k].max);
    return { tam: de('tam'), y: de('y') };
}
// La cámara y la pista: los subtítulos van con lo que sale, no con el gancho.
export const comienzo = () => pista().find((p) => p.i >= 0);
export const enCamara = (u) => {
    const x = CO.dePista(pista(), Math.max(comienzo().va, u - 1e-4));
    return x.t + 1e-4;
};
export const marcasEnPista = (sub = s.sub) => sub.marcas.map((t) => CO.enPista(pista(), t, false));
// El sonido desde el segundo `va` de la pista, de a centésimas (null: todavía no está).
export function ondaDesde(va, D) {
    if (!s.onda) return null;
    const onda = new Float32Array(Math.ceil(Math.min(12, D) * 100));
    for (let k = 0; k < onda.length; k++) onda[k] = s.onda[Math.round(CO.dePista(pista(), va + k / 100).t * 100)] ?? 0;
    return onda;
}
// Reparte la frase desde el segundo `u` de la pista (de entrada, donde arranca) y, si se sabe, hasta `fin`.
export function repartirFrase(u = null, fin = null) {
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
export const deCerca = () => (s.ventana = Math.min(s.ventana, s.bloque && s.sub ? Math.max(4, (s.sub.marcas.at(-1) - s.sub.marcas[0]) * 1.6) : 4));
// El campo, del alto de lo que tiene escrito.
export function altoFrase() {
    const f = document.getElementById('cam-frase');
    if (!f?.clientWidth) return;
    f.style.height = 'auto';
    f.style.height = `${f.scrollHeight + 2}px`;
}
export function saltar(t) {
    const v = s.video;
    // La línea y la gráfica van enseguida; el video, de a un salto (el último gana): si no, en el celular la línea iba a los
    // tirones, atrás del dedo.
    s.t = t;
    s.sinDibujar = true;
    if (v.seeking) return void (s.pendiente = t);
    v.currentTime = t;
}
// Al segundo t de la cámara. Si eso no sale, a donde se pegó.
export function irA(t) {
    if (!s?.dura) return;
    s.enGancho = false;
    if (s.tramos) {
        const p = s.tramos[cualSale(t)];
        t = t < p.desde ? p.desde + 0.001 : Math.min(t, p.hasta - 0.004);
    }
    saltar(entre(t, 0, Math.max(0, s.dura - 0.02)));
}
// Al segundo u de la línea de tiempo.
export function irAPista(u) {
    if (!s?.dura || !s.tramos) return;
    const L = pista(), x = CO.dePista(L, entre(u, 0, CO.duraPista(L)));
    s.enGancho = x.gancho;
    saltar(entre(Math.min(x.t + 0.001, L[x.k].hasta - 0.004), 0, Math.max(0, s.dura - 0.02)));
}
export function reproducir() {
    const v = s.video;
    if (!v.paused) return v.pause();
    contexto();
    s.manijas = null;
    if (cursor() >= CO.duraPista(pista()) - 0.05) irAPista(0); // desde el principio (con el gancho, si hay)
    v.play().catch(() => {});
}
// Lo que se acomoda en un pedazo «Cerca» (o «Abierto») es con lo que arranca el próximo: la persona se va moviendo.
function recordarEncuadreDe({ z, x, y }) {
    const { enc } = pieza();
    if (enc) s.encuadres = { ...s.encuadres, [enc]: { z, x, y } };
}
// Lo que sale, en orden: el gancho, si hay, y después lo demás.
export const loQueVa = () => [...(s.gancho ? [{ desde: s.gancho.desde, hasta: s.gancho.hasta }] : []), ...CO.loQueSale(s.tramos)];
export const losRetoques = (r = s.ronda) => Object.fromEntries(camposRetoques(s.juego).filter((k) => r[k] !== undefined).map((k) => [k, r[k]]));
export const foto = () => JSON.stringify({ tramos: s.tramos, gancho: s.gancho, corre: s.corre, como: s.como, escala: s.ronda.escala, posY: s.ronda.posY, cuadros: s.ronda.cuadros, carteles: s.ronda.carteles, nombres: losNombres(), lugar: s.lugar, sub: s.sub, frase: s.frase, bloque: s.bloque, desde: s.desde, cortos: s.cortos, guardados: s.guardados, retoques: losRetoques() });
// Antes de cada cambio. Lo mismo seguido (una barra que se arrastra) cuenta como un solo cambio.
export function anotar(que) {
    const ahora = performance.now();
    if (s.ultimo?.que === que && ahora - s.ultimo.cuando < 900 && que !== 'corte') return void (s.ultimo.cuando = ahora);
    s.ultimo = { que, cuando: ahora };
    const f = foto();
    if (s.pasos.at(-1) !== f) s.pasos.push(f);
    if (s.pasos.length > 80) s.pasos.shift();
    s.futuros = [];
}
export function ponerAltura(x) {
    if (s.juego.encuadre) s.ronda.posY = Math.round(entre(x, s.juego.encuadre.posY.min, s.juego.encuadre.posY.max));
    else s.lugar.y = entre(x, 0.05, 0.95);
    s.sinDibujar = true;
    guardarLuego();
}
// Y dónde quedó el cursor, para volver ahí con el mismo video (PF, 24/12/2026: al recargar, que no arranque de nuevo desde el principio).
export function dondeEstaba() {
    const dejado = leerClave(CLAVE_CURSOR);
    return dejado?.id === s.id && dejado.peso === s.archivo?.size && Number.isFinite(dejado.t) ? entre(dejado.t, 0, Math.max(0, s.dura - 0.05)) : null;
}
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
export function ponerVolumen() {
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
export function probarEfecto() {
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
export function sonarEfectos() {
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
export function callar() {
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
export function efectosDelTerminado(vol) {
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
export async function soloLosEfectos() {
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
export const NOTA_EFECTOS = 'Duran lo mismo que el video: en CapCut, poné los dos arrancando juntos.';

// ---------- El video ya armado, guardado en el aparato ----------
// Cada video que se arma queda en el aparato (js/armados.js) hasta que se baja: si se sale sin bajarlo, al volver a la ronda
// se ofrece ahí mismo, sin armarlo de nuevo (PF, 31/12/2026). Va en el paso de elegir el video (en el iPhone, al volver, se
// cae ahí) y en el panel, entre lo de «Más».
export async function traerArmado() {
    const yo = s, dato = await armadoDe(s.id), archivo = dato && (await archivoDeArmado(s.id));
    if (s !== yo) return;
    s.armado = dato && archivo ? { ...dato, archivo } : null;
    pintarYaArmado();
}
export const cajaYaArmado = (mas = '') => `<div class="cam-ya-armado" id="cam-ya-armado"${mas} hidden></div>`;
export function pintarYaArmado() {
    const caja = document.getElementById('cam-ya-armado'), x = s?.armado;
    if (!caja) return;
    caja.hidden = !x || Boolean(s.hecho || s.armando);
    if (caja.hidden) return void (caja.innerHTML = '');
    const a = x.archivo, enviar = '<button class="limpio-boton" data-cam="armado-enviar">ENVIAR EL VIDEO</button>', bajar = '<button class="limpio-boton" data-cam="armado-bajar">BAJAR EL VIDEO</button>';
    caja.innerHTML = `<p class="cam-ya-titulo">Ya armaste este video</p>
<p class="ronda-nota">${esc(x.texto || '')}${x.texto ? ' · ' : ''}${megas(x.peso)} · ${cuandoFue(x.fecha)}${x.bajado ? ' · ya lo bajaste' : ''}. Quedó guardado acá: no hace falta armarlo de nuevo${s.dura ? ', salvo que hayas cambiado algo' : ''}.</p>
<div class="limpio-botones">${soloEnviar(a) ? enviar : bajar + (puedeCompartir(a) ? enviar : '')}</div>
<a class="ronda-texto" href="#/armados">Todos los videos armados</a>`;
}
