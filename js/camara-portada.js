// La pantalla de cortes: «Para publicar», la portada del video y el texto que va con él (PF, 26/12/2026: lo que faltaba entre
// armar el video y subirlo, sin salir de la app).
//   - La portada: el cuadro donde está parado el video, como sale (la cámara con su escala y su color, la gráfica y el logo) y
//     nada más (PF, 26/12/2026: «de portada no le ponemos título, ni nada. Es simplemente un recorte del video»). Se va de un
//     toque al comienzo, a la primera respuesta o a la última, y se afina de a un cuadro. Sale en 1080 × 1920, en JPG, con los
//     subtítulos o sin ellos (PF, 26/12/2026: «que yo elija si quiero que salga con o sin subtítulos»; queda lo último elegido).
//     Con el video ya armado es igual: el cuadro se arma de nuevo con la cámara, en el mismo segundo donde está parado el
//     terminado (así se puede elegir sin subtítulos, y no pasa por la compresión del video). El título es aparte, para el que
//     lo quiera: está plegado y no se pone solo.
//   - El texto: con qué arranca, la pregunta para los comentarios y los hashtags, listo para copiar. La pregunta queda para las
//     próximas rondas de ese juego. Los hashtags van por equipo (PF, 26/12/2026: «siempre son en referencia al equipo, por ejemplo
//     Boca es: #bocajuniors #labombonera #futbolargentino #bocademivida #leandroparedes»): se escriben una vez para cada equipo y
//     quedan para las próximas rondas de ese equipo (`pfc:camara:publicar`). El equipo sale de la ronda (equipoDe) o se elige.
// Lo que se escribe queda en la ronda (`camara.publicar`: { portada: { titulo, tam, y, subs }, texto: { arranca, pregunta,
// equipo, hashtags } }; lo que no se tocó, no está). La guía del recorte del perfil, prendida o no, queda para todas (no sale en la portada).
// Es una parte de la pantalla de cortes (js/camara-pantalla.js). Importa de la base (js/camara-base.js) y de las partes de más
// abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { equipoDe } from './juegos-ronda.js';
import { sello } from './rondas-pantalla.js';
import * as CO from './camara-cortes.js';
import { dibujarCamara } from './camara.js';
import { correctorDeLienzo } from './color-camara.js';
import { bajarArchivo, puedeCompartir, soloEnviar } from './sonidos.js';
import * as SU from './subtitulos.js';
import { s, esc, entre, leerClave, guardarClave, guardarLuego, graficaEn, comoSeVe, enElGancho, losSubs, losBloques, irAPista, cursor, cuadro, pista } from './camara-base.js';
import { dibujarLogo } from './camara-logo.js';

// ---------- Para publicar ----------
export const CLAVE_PUBLICAR = 'pfc:camara:publicar'; // { tam, y, guia, subs, preguntas: { <juego>: texto }, equipos: { <clave>: { nombre, hashtags } }, equipo (el último) }
const W = 1080, H = 1920;
export const TITULO = { tam: { min: 6, max: 30, de: 15 }, y: { min: 0.05, max: 0.95, de: 0.22 } };
const PREGUNTA = '¿Vos qué hubieras dicho? Te leo en los comentarios.';
// Los hashtags de cada equipo. Los de Boca, como los pasó PF; los de un equipo nuevo arrancan con su nombre y se corrigen una vez.
const SIN_ACENTOS = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const claveDeEquipo = (nombre) => SIN_ACENTOS(nombre).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const DE_ENTRADA = { boca: { nombre: 'Boca', hashtags: '#bocajuniors #labombonera #futbolargentino #bocademivida #leandroparedes' } };
const HASHTAG_DE_SIEMPRE = '#futbolargentino';
export const hashtagsDeEntrada = (nombre) => {
    const k = claveDeEquipo(nombre);
    return DE_ENTRADA[k]?.hashtags ?? (k ? `#${k.replace(/ /g, '')} ${HASHTAG_DE_SIEMPRE}` : HASHTAG_DE_SIEMPRE);
};
// El recorte del perfil (Instagram y TikTok muestran el medio de la portada, en 3:4) lo marca la guía, en css/app.css: de los
// 1920 de alto se ven 1440, y quedan afuera 240 arriba y 240 abajo.

let p = null; // la hoja abierta: { fondo, base (el cuadro, sin título), donde (el título), tecla, archivo, n (cuál pedido de cuadro es el último) }

// Lo guardado en la ronda, sano. De una ronda de antes no viene nada: va todo con lo de siempre.
export function publicarGuardado(antes) {
    const g = antes?.publicar, texto = (x) => (typeof x === 'string' ? x : undefined), numero = (x, L) => (Number.isFinite(x) ? entre(x, L.min, L.max) : undefined);
    const po = g?.portada ?? {}, te = g?.texto ?? {};
    return { publicar: { portada: { titulo: texto(po.titulo), tam: numero(po.tam, TITULO.tam), y: numero(po.y, TITULO.y), subs: typeof po.subs === 'boolean' ? po.subs : undefined }, texto: { arranca: texto(te.arranca), pregunta: texto(te.pregunta), equipo: texto(te.equipo), hashtags: texto(te.hashtags) } } };
}
// Lo que va a la ronda: solo lo que se tocó.
export function publicarParaGuardar() {
    const limpio = (o) => Object.fromEntries(Object.entries(o ?? {}).filter(([, v]) => v !== undefined));
    const portada = limpio(s.publicar?.portada), texto = limpio(s.publicar?.texto);
    const hay = Object.keys(portada).length || Object.keys(texto).length;
    return hay ? { publicar: { ...(Object.keys(portada).length ? { portada } : {}), ...(Object.keys(texto).length ? { texto } : {}) } } : {};
}
// La frase con la que arranca el video: la de los subtítulos del comienzo o, si no hay, la que dice el juego.
const comoOracion = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();
export function fraseDelComienzo() {
    const escrita = comoOracion(SU.deCorrido(losBloques().find((b) => b.id === null)?.frase ?? ''));
    return escrita || comoOracion(s.juego.frase?.(s.ronda) ?? '');
}
const recordado = () => leerClave(CLAVE_PUBLICAR) ?? {};
// Lo que vale cada cosa ahora: lo de la ronda, lo de la última vez o lo de siempre.
export function portadaDeAhora() {
    const g = s.publicar?.portada ?? {}, r = recordado();
    const de = (k) => entre(Number.isFinite(g[k]) ? g[k] : Number.isFinite(r[k]) ? r[k] : TITULO[k].de, TITULO[k].min, TITULO[k].max);
    return { titulo: g.titulo ?? '', tam: de('tam'), y: de('y'), guia: r.guia !== false, subs: g.subs ?? r.subs === true };
}
// Los equipos que ya tienen sus hashtags: los de entrada y los que se fueron escribiendo. { <clave>: { nombre, hashtags } }
export const losEquipos = () => ({ ...DE_ENTRADA, ...(recordado().equipos ?? {}) });
export function textoDeAhora() {
    const g = s.publicar?.texto ?? {}, r = recordado();
    // El equipo: el que se eligió en esta ronda, el de la ronda o, si la ronda no es de ninguno, ninguno (los hashtags de siempre).
    const equipo = g.equipo ?? equipoDe(s.ronda), sabido = losEquipos()[claveDeEquipo(equipo)];
    return { arranca: g.arranca ?? (fraseDelComienzo() || s.juego.titulo || ''), pregunta: g.pregunta ?? r.preguntas?.[s.ronda.juego] ?? PREGUNTA, equipo: sabido?.nombre ?? equipo, hashtags: g.hashtags ?? sabido?.hashtags ?? hashtagsDeEntrada(equipo) };
}
export const textoParaPublicar = (t = textoDeAhora()) => [t.arranca, t.pregunta, t.hashtags].map((x) => String(x ?? '').trim()).filter(Boolean).join('\n\n');

function ponerPortada(cambios, recordar = {}) {
    s.publicar = { ...s.publicar, portada: { ...s.publicar?.portada, ...cambios } };
    if (Object.keys(recordar).length) guardarClave(CLAVE_PUBLICAR, { ...recordado(), ...recordar });
    guardarLuego();
}
function ponerTexto(cambios) {
    s.publicar = { ...s.publicar, texto: { ...s.publicar?.texto, ...cambios } };
    const r = recordado();
    if (cambios.pregunta !== undefined) guardarClave(CLAVE_PUBLICAR, { ...r, preguntas: { ...r.preguntas, [s.ronda.juego]: cambios.pregunta } });
    // Los hashtags que se escriben quedan para ese equipo (sin equipo, para las rondas que no son de ninguno).
    if (cambios.hashtags !== undefined) {
        const nombre = textoDeAhora().equipo;
        guardarClave(CLAVE_PUBLICAR, { ...r, equipos: { ...r.equipos, [claveDeEquipo(nombre)]: { nombre, hashtags: cambios.hashtags } } });
    }
    guardarLuego();
}

// ---------- El cuadro ----------
// El cuadro sale siempre del video de la cámara, con todo puesto encima de nuevo. Con el video ya armado, el cursor de atrás se
// lleva al segundo donde está parado el terminado, y los dos se mueven juntos.
const elTerminado = () => (s.hecho ? document.getElementById('cam-hecho') : null);
const haySubs = () => losSubs().length > 0;
const haySubsAca = () => !enElGancho() && losSubs().some((sub) => SU.cualVa(sub, s.t) >= 0);
// Espera a que el video tenga a la vista el cuadro donde está parado.
function cuadroListo(v) {
    return new Promise((ok) => {
        const hasta = performance.now() + 4000;
        const mirar = () => {
            if (!v || (v.readyState >= 2 && !v.seeking) || performance.now() > hasta) return requestAnimationFrame(() => ok());
            requestAnimationFrame(mirar);
        };
        mirar();
    });
}
// Dibuja en `c` (1080 × 1920) el cuadro de ahora, como sale en el video, sin el título.
export async function dibujarCuadro(c, { subs = false } = {}) {
    const v = s.video;
    await cuadroListo(v);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.fillStyle = '#000';
    c.fillRect(0, 0, W, H);
    if (!v?.videoWidth) return false;
    await s.juego.preparar(s.ronda);
    await SU.cargarLetra();
    dibujarCamara(c, v, W, H, 0, comoSeVe());
    if (s.color) (s.corregirPortada ??= correctorDeLienzo(W, H))(c, s.color);
    (s.graficaPortada ??= graficaEn({}))(c, s.t, W, H, enElGancho());
    dibujarLogo(c, W, H);
    if (subs && !enElGancho()) for (const sub of losSubs()) SU.dibujarSubtitulo(c, sub, s.t, W, H);
    c.setTransform(1, 0, 0, 1, 0, 0);
    return true;
}
async function tomarCuadro() {
    if (!p) return;
    const yo = p, n = ++p.n;
    const hoja = document.createElement('canvas');
    Object.assign(hoja, { width: W, height: H });
    let salio = false;
    try {
        salio = await dibujarCuadro(hoja.getContext('2d', { alpha: false }), { subs: portadaDeAhora().subs });
    } catch (e) {
        console.warn('No se pudo sacar el cuadro para la portada.', e);
    }
    if (p !== yo || n !== p.n) return; // ya se pidió otro
    p.base = salio ? hoja : null;
    pintarPortada();
    pintarMandos();
    const lienzo = document.getElementById('pub-lienzo');
    if (lienzo) lienzo.dataset.cuadro = String(n); // cuál pedido es el que se ve (lo miran las pruebas)
}
// El cuadro con el título encima, en el lienzo que se ve (y que se baja).
function pintarPortada() {
    const lienzo = document.getElementById('pub-lienzo');
    if (!p || !lienzo) return;
    const c = lienzo.getContext('2d', { alpha: false }), a = portadaDeAhora();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#0a0f0c';
    c.fillRect(0, 0, W, H);
    if (p.base) c.drawImage(p.base, 0, 0);
    p.donde = SU.dibujarTitulo(c, a.titulo, a, W, H);
    lienzo.dataset.hecho = p.base ? '1' : '';
    const guia = document.getElementById('pub-guia');
    if (guia) guia.hidden = !a.guia;
    p.version = (p.version ?? 0) + 1; // la portada cambió: el JPG de antes ya no sirve
    alistarArchivo();
}
// El JPG se arma apenas queda quieta la portada: así, al tocar ENVIAR, ya está, y el iPhone abre el menú de compartir en ese
// mismo toque (si se arma en el toque, pide otro).
function alistarArchivo() {
    if (!p) return;
    p.archivo = null;
    clearTimeout(p.tArchivo);
    p.tArchivo = setTimeout(() => void armarArchivo(), 220);
}
// Uno solo por cada versión de la portada: si se toca BAJAR mientras se está armando, se espera ese mismo.
function armarArchivo() {
    const yo = p, lienzo = document.getElementById('pub-lienzo');
    if (!yo || !lienzo || !yo.base) return Promise.resolve(null);
    if (yo.armando?.version === yo.version) return yo.armando.promesa;
    const version = yo.version;
    const promesa = new Promise((ok) => {
        lienzo.toBlob((b) => {
            if (!b || p !== yo || version !== yo.version) return ok(null); // cambió mientras tanto: sirve el que sigue
            yo.archivo = new File([b], `portada-${s.ronda.juego}-${sello(s.ronda.fecha)}.jpg`, { type: 'image/jpeg' });
            pintarMandos();
            ok(yo.archivo);
        }, 'image/jpeg', 0.95);
    });
    yo.armando = { version, promesa };
    return promesa;
}

// ---------- La hoja ----------
const boton = (dato, texto, titulo) => `<button class="ronda-chico" data-pub="${dato}" title="${titulo}">${texto}</button>`;
function html() {
    const a = portadaDeAhora(), t = textoDeAhora(), hecho = Boolean(s.hecho), M = momentos();
    return `<div class="pub-hoja" role="dialog" aria-modal="true" aria-label="Para publicar">
  <div class="pub-arriba"><button class="volver" data-pub="cerrar">${flechaAtras} Volver</button><b>Para publicar</b></div>
  <div class="pub-cuerpo">
    <section class="pub-portada" aria-label="La portada">
      <div class="pub-vista">
        <div class="pub-marco" id="pub-marco"><canvas id="pub-lienzo" width="${W}" height="${H}" aria-label="La portada"></canvas><div class="pub-guia" id="pub-guia"${a.guia ? '' : ' hidden'}><i></i><i></i></div></div>
      </div>
      <div class="pub-mandos">
        <p class="ronda-rotulo">La portada</p>
        <div class="pub-ir" role="group" aria-label="Ir a un momento del video">${[['comienzo', 'El comienzo'], ['primera', 'La 1.ª respuesta'], ['ultima', 'La última']].filter(([k]) => Number.isFinite(M[k])).map(([k, x]) => `<button class="chip" data-pub="ir:${k}">${x}</button>`).join('')}</div>
        <div class="pub-pasos" role="group" aria-label="Elegir el cuadro">${boton('paso:-1', '−1 s', 'Un segundo antes')}${boton('paso:-c', '−1 cuadro', 'El cuadro anterior')}${boton('paso:c', '+1 cuadro', 'El cuadro que sigue')}${boton('paso:1', '+1 s', 'Un segundo después')}</div>
        <p class="ronda-nota" id="pub-nota-cuadro">${hecho ? 'Es el cuadro donde está parado el video terminado.' : 'Es el cuadro del video, como sale.'}</p>
        ${haySubs() ? `<div class="cam-chips" id="pub-subs" role="radiogroup" aria-label="Los subtítulos en la portada">${[[false, 'Sin subtítulos'], [true, 'Con subtítulos']].map(([v, x]) => `<button class="chip${a.subs === v ? ' activo' : ''}" role="radio" aria-checked="${a.subs === v}" data-pub="subs:${v ? 'si' : 'no'}">${x}</button>`).join('')}</div><p class="ronda-nota" id="pub-nota-subs"></p>` : ''}
        <div class="cam-chips"><button class="chip${a.guia ? ' activo' : ''}" id="pub-ver-guia" data-pub="guia" aria-pressed="${a.guia}" title="En el perfil de Instagram y de TikTok se ve solo el medio de la portada">Ver el recorte del perfil</button></div>
        <div class="limpio-botones" id="pub-botones"></div>
        <p class="ronda-nota" id="pub-nota" role="status"></p>
        <details class="pub-con-titulo" id="pub-con-titulo"${a.titulo.trim() ? ' open' : ''}>
          <summary>Ponerle un título <small>no hace falta</small></summary>
          <div class="pub-adentro">
            <textarea class="cam-frase" id="pub-titulo" rows="2" placeholder="Escribilo acá. Sin nada, la portada va sola" aria-label="Título de la portada" enterkeyhint="done" autocomplete="off">${esc(a.titulo)}</textarea>
            <label class="cam-barra"><span>Tamaño <b id="pub-tam-dato">${Math.round(a.tam)}</b></span><input type="range" data-pub-barra="tam" min="${TITULO.tam.min}" max="${TITULO.tam.max}" step="1" value="${Math.round(a.tam)}"></label>
            <label class="cam-barra"><span>Altura</span><input type="range" data-pub-barra="y" min="${TITULO.y.min * 100}" max="${TITULO.y.max * 100}" step="1" value="${Math.round(a.y * 100)}"></label>
            <p class="ronda-nota">Con la letra de los subtítulos. También se sube y se baja arrastrándolo en la portada.</p>
          </div>
        </details>
      </div>
    </section>
    <section class="pub-texto" aria-label="El texto">
      <p class="ronda-rotulo">El texto</p>
      <label class="pub-campo"><span>Arranca con</span><textarea class="pub-escrito" data-pub-texto="arranca" rows="2" autocomplete="off">${esc(t.arranca)}</textarea></label>
      <label class="pub-campo"><span>Pregunta para los comentarios</span><textarea class="pub-escrito" data-pub-texto="pregunta" rows="2" autocomplete="off">${esc(t.pregunta)}</textarea></label>
      <div class="pub-campo"><label for="pub-equipo">Equipo</label><div class="pub-equipo"><input class="pub-escrito" id="pub-equipo" type="text" value="${esc(t.equipo)}" placeholder="De qué equipo es el video" autocomplete="off" enterkeyhint="done"><div class="cam-chips" id="pub-equipos" role="radiogroup" aria-label="Equipos con sus hashtags guardados">${htmlEquipos(t)}</div></div></div>
      <label class="pub-campo"><span id="pub-de-quien">${t.equipo ? `Hashtags de ${esc(t.equipo)}` : 'Hashtags'}</span><textarea class="pub-escrito" data-pub-texto="hashtags" rows="3" autocomplete="off" autocapitalize="off" spellcheck="false">${esc(t.hashtags)}</textarea></label>
      <p class="ronda-rotulo chico">Así queda</p>
      <p class="pub-queda" id="pub-queda"></p>
      <button class="limpio-boton" data-pub="copiar">COPIAR EL TEXTO</button>
      <p class="ronda-nota" id="pub-nota-texto" role="status">${NOTA_TEXTO}</p>
    </section>
  </div>
</div>`;
}
const flechaAtras = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
const NOTA_TEXTO = 'La pregunta queda para las próximas rondas de este juego, y los hashtags, para las de ese equipo.';

// Otro equipo: van sus hashtags (los escritos a mano para esta ronda eran del de antes).
function ponerEquipo(nombre) {
    s.publicar = { ...s.publicar, texto: { ...s.publicar?.texto, equipo: String(nombre ?? '').replace(/\s+/g, ' ').trim(), hashtags: undefined } };
    guardarLuego();
    const t = textoDeAhora(), campo = p?.fondo.querySelector('[data-pub-texto="hashtags"]');
    if (campo) campo.value = t.hashtags;
    pintarEquipos();
    pintarMandos();
}
const htmlEquipos = (t = textoDeAhora()) => {
    const yo = claveDeEquipo(t.equipo), L = Object.entries(losEquipos()).filter(([k]) => k).sort((a, b) => a[1].nombre.localeCompare(b[1].nombre, 'es'));
    return L.map(([k, e]) => `<button class="chip${k === yo ? ' activo' : ''}" role="radio" aria-checked="${k === yo}" data-pub-equipo="${esc(e.nombre)}">${esc(e.nombre)}</button>`).join('');
};
function pintarEquipos() {
    const caja = p?.fondo.querySelector('#pub-equipos'), campo = p?.fondo.querySelector('#pub-equipo'), t = textoDeAhora();
    if (caja) caja.innerHTML = htmlEquipos(t);
    if (campo && document.activeElement !== campo) campo.value = t.equipo;
    const rotulo = p?.fondo.querySelector('#pub-de-quien');
    if (rotulo) rotulo.textContent = t.equipo ? `Hashtags de ${t.equipo}` : 'Hashtags';
}
function pintarMandos() {
    if (!p) return;
    const cual = (id) => p.fondo.querySelector(id);
    const botones = cual('#pub-botones'), listo = Boolean(p.base), a = p.archivo;
    // Mientras se arma el JPG no se sabe si este equipo lo puede compartir: se decide con uno de prueba, que pesa nada.
    const prueba = a ?? new File([''], 'portada.jpg', { type: 'image/jpeg' });
    const bajar = `<button class="limpio-boton" data-pub="bajar"${listo ? '' : ' disabled'}>BAJAR LA PORTADA</button>`, enviar = `<button class="limpio-boton" data-pub="enviar"${listo ? '' : ' disabled'}>ENVIAR LA PORTADA</button>`;
    const como = soloEnviar(prueba) ? enviar : bajar + (puedeCompartir(prueba) ? enviar : '');
    if (botones && p.botones !== como) botones.innerHTML = p.botones = como;
    const nota = cual('#pub-nota');
    if (nota && !p.aviso) nota.textContent = !listo ? (p.n ? 'No se pudo sacar el cuadro. Cerrá esto, mové el video y probá de nuevo.' : '') : soloEnviar(prueba) ? 'En el menú que se abre, «Guardar imagen» la deja en Fotos. Sale en 1080 × 1920.' : 'Sale en 1080 × 1920, en JPG.';
    const notaSubs = cual('#pub-nota-subs');
    if (notaSubs) notaSubs.textContent = portadaDeAhora().subs && !haySubsAca() ? 'En este cuadro no hay ningún subtítulo: movete a donde haya uno.' : '';
    const queda = cual('#pub-queda');
    if (queda) queda.textContent = textoParaPublicar();
}
function decir(texto, donde = '#pub-nota') {
    const e = p?.fondo.querySelector(donde);
    if (!e) return;
    if (donde === '#pub-nota') p.aviso = Boolean(texto);
    e.textContent = texto;
    if (!texto) pintarMandos();
}

// A dónde se va de un toque, en segundos del video como queda (con los cortes y el gancho): donde arranca, la primera respuesta ya
// puesta y la última (con la gráfica completa). null: en lo que quedó del video no está.
const YA_PUESTA = 0.7, COMPLETA = 1.6; // lo que tarda en terminar de aparecer una respuesta, con aire
export function momentos() {
    const L = pista(), piezas = L.filter((x) => x.i >= 0), tope = Math.max(0, CO.duraPista(L) - 0.1);
    const R = s.ronda.aciertos.flatMap((a) => {
        const t = a.momento + s.corre, x = piezas.find((q) => t >= q.desde - 1e-6 && t < q.hasta);
        return x ? [x.va + t - x.desde] : [];
    }).sort((a, b) => a - b);
    return { comienzo: Math.min((piezas[0]?.va ?? 0) + 0.05, tope), primera: R.length ? Math.min(R[0] + YA_PUESTA, tope) : null, ultima: R.length > 1 ? Math.min(R.at(-1) + COMPLETA, tope) : null };
}
// Otro cuadro: en el video terminado, o en el de la cámara (por la línea de tiempo, con los cortes). `cuanto`: un paso (1, −1, 'c',
// '-c') o, con `a`, el segundo del video al que se va.
async function paso(cuanto, a = null) {
    if (!s.video) return;
    s.video.pause();
    const dt = cuanto === 'c' ? cuadro() : cuanto === '-c' ? -cuadro() : Number(cuanto);
    irAPista(a ?? cursor() + dt);
    const hecho = elTerminado();
    if (hecho) {
        hecho.pause();
        hecho.currentTime = entre(cursor(), 0, Math.max(0, (hecho.duration || 0) - 0.05)); // el terminado, en el mismo segundo
    }
    decir('');
    await new Promise((ok) => requestAnimationFrame(ok)); // que el salto empiece
    await tomarCuadro();
}
async function entregar(como) {
    const yo = p;
    if (!yo?.base) return;
    try {
        clearTimeout(yo.tArchivo);
        const archivo = yo.archivo ?? (await armarArchivo()) ?? (await armarArchivo()); // si cambió justo mientras se armaba, el de ahora
        if (p !== yo || !archivo) return;
        if (como === 'bajar') bajarArchivo(archivo);
        else await navigator.share({ files: [archivo] });
        decir('');
    } catch (e) {
        // En el iPhone, si el JPG no estaba armado todavía, el menú de compartir pide otro toque (ya está: sale al instante).
        if (p === yo && e?.name !== 'AbortError') decir(e?.name === 'NotAllowedError' ? 'Ya está: tocá de nuevo para enviarla.' : 'No se pudo armar la portada. Probá de nuevo.');
    }
}
async function copiar() {
    const texto = textoParaPublicar();
    let salio = false;
    try {
        await navigator.clipboard.writeText(texto);
        salio = true;
    } catch {
        // Sin permiso para el portapapeles: a la antigua, con un campo elegido.
        const campo = Object.assign(document.createElement('textarea'), { value: texto, readOnly: true });
        campo.style.cssText = 'position:fixed;left:0;top:0;opacity:0';
        document.body.append(campo);
        campo.select();
        try {
            salio = document.execCommand('copy');
        } catch {
            salio = false;
        }
        campo.remove();
    }
    decir(salio ? 'Copiado. Pegalo en la descripción del video.' : 'No se pudo copiar: mantené apretado el texto de «Así queda» y elegí Copiar.', '#pub-nota-texto');
    clearTimeout(p?.tCopiado);
    if (p && salio) p.tCopiado = setTimeout(() => decir(NOTA_TEXTO, '#pub-nota-texto'), 4000);
}

function tocar(e) {
    e.stopPropagation();
    if (e.target === p?.fondo) return cerrarPublicar();
    const equipo = e.target.closest('[data-pub-equipo]');
    if (equipo) return ponerEquipo(equipo.dataset.pubEquipo);
    const b = e.target.closest('[data-pub]');
    if (!b || b.disabled) return;
    const [que, cuanto] = b.dataset.pub.split(':');
    if (que === 'cerrar') return cerrarPublicar();
    if (que === 'paso') return void paso(cuanto);
    if (que === 'ir') return Number.isFinite(momentos()[cuanto]) ? void paso(0, momentos()[cuanto]) : undefined;
    if (que === 'guia') {
        const guia = !portadaDeAhora().guia;
        guardarClave(CLAVE_PUBLICAR, { ...recordado(), guia });
        b.classList.toggle('activo', guia);
        b.setAttribute('aria-pressed', String(guia));
        return pintarPortada();
    }
    if (que === 'subs') {
        const subs = cuanto === 'si';
        ponerPortada({ subs }, { subs });
        for (const x of p.fondo.querySelectorAll('#pub-subs .chip')) {
            const si = x.dataset.pub === `subs:${subs ? 'si' : 'no'}`;
            x.classList.toggle('activo', si);
            x.setAttribute('aria-checked', String(si));
        }
        return void tomarCuadro();
    }
    if (que === 'bajar' || que === 'enviar') return void entregar(que);
    if (que === 'copiar') return void copiar();
}
function escribir(e) {
    e.stopPropagation();
    const t = e.target;
    if (t.id === 'pub-titulo') {
        ponerPortada({ titulo: t.value });
        decir('');
        return pintarPortada();
    }
    if (t.dataset.pubBarra) {
        const k = t.dataset.pubBarra, v = k === 'y' ? Number(t.value) / 100 : Number(t.value);
        ponerPortada({ [k]: v }, { [k]: v });
        if (k === 'tam') p.fondo.querySelector('#pub-tam-dato').textContent = String(Math.round(v));
        return pintarPortada();
    }
    if (t.id === 'pub-equipo') return ponerEquipo(t.value);
    if (t.dataset.pubTexto) {
        ponerTexto({ [t.dataset.pubTexto]: t.value });
        if (t.dataset.pubTexto === 'hashtags') pintarEquipos(); // un equipo nuevo ya tiene los suyos: aparece entre los guardados
        pintarMandos();
    }
}
// El título se arrastra en la portada, para arriba y para abajo. Lo demás de la portada no se agarra: deja pasar el dedo, para bajar.
function arrastrar(marco) {
    const enTitulo = (y) => {
        const r = marco.getBoundingClientRect(), d = p?.donde;
        if (!d || !r.height) return false;
        const aire = 26 * (H / r.height), en = ((y - r.top) / r.height) * H; // 26 puntos de pantalla de aire, para el dedo
        return en >= d.arriba - aire && en <= d.abajo + aire;
    };
    marco.addEventListener('touchstart', (e) => enTitulo(e.touches[0].clientY) && e.preventDefault(), { passive: false });
    marco.addEventListener('pointerdown', (e) => {
        if (!enTitulo(e.clientY)) return;
        const r = marco.getBoundingClientRect(), y0 = portadaDeAhora().y, desde = e.clientY, barra = p.fondo.querySelector('[data-pub-barra="y"]');
        marco.setPointerCapture?.(e.pointerId);
        marco.classList.add('agarrado');
        const mover = (ev) => {
            const y = entre(y0 + (ev.clientY - desde) / r.height, TITULO.y.min, TITULO.y.max);
            ponerPortada({ y }, { y });
            if (barra) barra.value = String(Math.round(y * 100));
            pintarPortada();
        };
        const soltar = () => {
            marco.classList.remove('agarrado');
            marco.removeEventListener('pointermove', mover);
            marco.removeEventListener('pointerup', soltar);
            marco.removeEventListener('pointercancel', soltar);
        };
        marco.addEventListener('pointermove', mover);
        marco.addEventListener('pointerup', soltar);
        marco.addEventListener('pointercancel', soltar);
    });
}

export function abrirPublicar() {
    if (p && !p.fondo.isConnected) cerrarPublicar(); // la pantalla se pintó de nuevo y se la llevó
    if (p || !s?.dura || s.armando) return;
    s.video?.pause();
    const hecho = elTerminado();
    if (hecho) {
        hecho.pause();
        irAPista(hecho.currentTime); // el cursor de atrás, a donde está parado el terminado
    }
    const fondo = Object.assign(document.createElement('div'), { className: 'pub-fondo', id: 'cam-publicar' });
    fondo.innerHTML = html();
    fondo.addEventListener('click', tocar);
    fondo.addEventListener('input', escribir);
    fondo.addEventListener('change', (e) => e.stopPropagation());
    // Lo que se aprieta acá no le llega a la pantalla de cortes (sus atajos: Espacio, las flechas, ⌫…).
    fondo.addEventListener('keydown', (e) => e.stopPropagation());
    const tecla = (e) => {
        if (e.key === 'Escape') return cerrarPublicar();
        if (!e.target.closest?.('#cam-publicar')) e.stopImmediatePropagation(); // con la hoja abierta, los atajos de atrás no van
    };
    addEventListener('keydown', tecla, true);
    p = { fondo, base: null, tecla, n: 0 };
    s.app.append(fondo);
    arrastrar(fondo.querySelector('#pub-marco'));
    pintarPortada();
    pintarMandos();
    SU.cargarLetra().then(() => p?.fondo === fondo && pintarPortada());
    void tomarCuadro();
    fondo.querySelector('[data-pub="cerrar"]').focus({ preventScroll: true });
}
export function cerrarPublicar() {
    if (!p) return;
    clearTimeout(p.tArchivo);
    clearTimeout(p.tCopiado);
    removeEventListener('keydown', p.tecla, true);
    p.fondo.remove();
    p = null;
}
export const publicarAbierto = () => Boolean(p);
// El renglón de la pantalla de cortes desde donde se abre.
export const htmlPublicar = () => `<div class="cam-bloque cam-para-publicar" data-en="mas"><p class="ronda-rotulo">Para publicar</p><button class="ronda-chico ancho" data-cam="publicar">La portada y el texto</button></div>`;
