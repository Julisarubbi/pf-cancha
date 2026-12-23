// Armar una gráfica de «Mejor o peor» sin salir del juego (PF, 23/12/2026: «gráficas circulares con el nombre debajo… que yo
// las pueda ajustar y agregar desde acá y no necesariamente desde el taller»): la foto (subida o de la biblioteca del taller)
// se acomoda en el círculo, con el aro de los colores del equipo y el nombre abajo, como en el Mano a mano. Se guarda sola.
//
// Direcciones: #/escala/mejor/grafica/<cuál> (y #/editar/escala-mejor/grafica/<cuál>); <cuál>: el id de una que ya está,
// «nueva» (un rival) o «centro» (la del medio, nueva).
//
// Cada una es una foto más del formato (clave `escala:<id>`): `foto` (el círculo con su aro, sin la placa), `nombre`, `placa`
// (los colores del nombre; sin `placa`, va tal cual), `aro` (`aroSolo`: salió del nombre), `placaMano` (los que se eligieron a
// mano), `ajuste` (el encuadre de la foto) y, en `entera:escala:<id>`, la foto como se subió. Un PNG ya hecho (de Canva o del
// taller, con su aro) queda como vino, sin `aro` ni nombre. El nombre se pone y se saca cuando se quiera (PF, 23/12/2026: «que me
// dé la opción de agregarle el nombre como que también le podamos quitar»): acá, en el paso 1 (una o todas) y en la ronda.
// `de`: el club o la bandera de donde se tomaron los colores, si se eligió; si no, el que dice el nombre.

import { guardarFoto, borrarFoto, fotosQueEmpiezan, fotoComoImagen } from './rondas.js';
import { jugadoresDelTaller, pintarMiniDelTaller, ajustableDelTaller, ajustableDeArchivo, ajustableDe, lienzoAjustado, montarAjuste } from './taller.js';
import { DIBUJOS_ARO, EQUIPOS_ARO, FRANJAS_MAX, aroLimpio, dibujoDeColores, franjasDe } from './dibujos-aro.js';
import { placaDeColores, placaDeImagen } from './duelos-video.js';
import { coloresDeImagen, elegirColoresDe, paletaDe, prepararTomarColores } from './colores-de.js';
import { abrirHoja, cerrarHoja } from './ajustes.js';
import { BANDERAS } from './banderas.js';
import { ESCUDOS_PF } from './escudos-pf.js';
import { ARO, pintarCirculo, pintarPlaca } from './grafica-nombre.js';
import { achicarGrafica, sumarAMejor, mejorDelMedio, nombreDeGrafica } from './categorias.js';

const PREFIJO = 'escala:', LADO = 1000;
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const sinTildes = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const claveEntera = (clave) => `entera:${clave}`;
const nuevaClave = () => `${PREFIJO}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// ---------- Los colores ----------
const ARO_DE_ENTRADA = { colores: ['#0B0B0B'], dibujo: 'uno' };
const esBlanco = (hex) => Math.min(...rgb(hex)) > 235;
// Los del nombre. Con el aro de un color, como en la muestra que mandó PF: la placa de ese color, la letra blanca (o negra, si
// no se lee) y el borde blanco. Con más colores, la regla del Mano a mano, con el principal primero (si es blanco, el que sigue).
export function placaDeAro(aro) {
    const c = [...new Set((aro?.colores ?? []).map((x) => x.toUpperCase()))];
    if (c.length > 1 && esBlanco(c[0])) c.push(c.shift());
    const p = placaDeColores(c.map(rgb));
    return p && c.length === 1 && !esBlanco(c[0]) ? { ...p, sombra: '#FFFFFF' } : p;
}
// Los colores que le tocan por el nombre («Racing 2001» → los de Racing): un equipo de los ya armados, un escudo (los
// argentinos primero) o una bandera. Devuelve { aro, todos, de } o null: el aro va de un color, el principal (Boca, azul; River,
// rojo), `todos` es con el dibujo entero de sus colores y `de`, { nombre, src }: su escudo o su bandera.
// El principal de un escudo (`colores`, ver coloresDeImagen) es el que más lugar ocupa, sin contar el blanco; el negro o un gris,
// solo si ocupa el doble que el que sigue (si no, suele ser el contorno).
const esApagado = (hex) => Math.max(...rgb(hex)) - Math.min(...rgb(hex)) < 28;
function principalDe(colores) {
    return colores.filter((c) => !esBlanco(c.hex)).sort((x, y) => y.parte * (esApagado(y.hex) ? 0.5 : 1) - x.parte * (esApagado(x.hex) ? 0.5 : 1))[0]?.hex;
}
const conSuPrincipal = (todos, de, colores = null) => ({ aro: aroLimpio({ colores: [(colores && principalDe(colores)) || (todos.colores.find((c) => !esBlanco(c)) ?? todos.colores[0])], dibujo: 'uno' }), todos, de });
const limpio = (t) => sinTildes(String(t ?? '').replace(/['´`’‘]/g, '')).replace(/\([^)]*\)/g, ' ').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
// El escudo o la bandera de un nombre ya limpio.
function escudoDeNombre(n) {
    const empieza = (x) => limpio(x).startsWith(`${n} `) || (n.startsWith(`${limpio(x)} `) && limpio(x).length > 3);
    const en = (carpeta, como) => (ESCUDOS_PF[carpeta] ?? []).filter(como).map((x) => ({ nombre: x, src: encodeURI(`escudos-pf/${carpeta}/${x}.webp`) }))[0];
    const otras = Object.keys(ESCUDOS_PF).filter((c) => c !== 'Argentina' && c !== 'Selecciones'), igual = (x) => limpio(x) === n;
    const bandera = BANDERAS.find(igual);
    return en('Argentina', igual) ?? en('Argentina', empieza) ?? (bandera && { nombre: bandera, src: encodeURI(`banderas/${bandera}.webp`) })
        ?? otras.map((c) => en(c, igual)).find(Boolean) ?? otras.map((c) => en(c, empieza)).find(Boolean) ?? null;
}
export async function coloresDelNombre(nombre) {
    const n = limpio(nombre);
    if (n.length < 3) return null;
    const armado = EQUIPOS_ARO.find((q) => sinTildes(q.nombre) === n);
    if (armado) return conSuPrincipal(aroLimpio({ cantidad: 9, ...armado }), escudoDeNombre(n === 'central' ? 'rosario central' : n));
    const hallado = escudoDeNombre(n);
    if (!hallado) return null;
    const colores = await coloresDeImagen(hallado.src).catch(() => []);
    const d = colores.length ? dibujoDeColores(colores) : null;
    return d ? conSuPrincipal(aroLimpio(d), hallado, colores) : null;
}

// ---------- Lo que se sube ----------
const abrir = (src) => new Promise((ok, mal) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => mal(new Error('No se pudo abrir esa imagen.'));
    im.src = src;
});
// Qué es: una gráfica ya hecha (un círculo sin fondo; `pelada`: sin nada que se salga de él, o sea sin su placa), un recorte
// (sin fondo, pero no es un círculo) o una foto común.
function queEs(im) {
    const N = 200, k = N / Math.max(im.naturalWidth, im.naturalHeight), W = Math.max(1, Math.round(im.naturalWidth * k)), H = Math.max(1, Math.round(im.naturalHeight * k));
    const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = cv.getContext('2d', { willReadFrequently: true });
    c.drawImage(im, 0, 0, W, H);
    const d = c.getImageData(0, 0, W, H).data, si = (x, y) => d[(y * W + x) * 4 + 3] > 100;
    if ([[0, 0], [W - 1, 0], [0, H - 1], [W - 1, H - 1]].filter(([x, y]) => si(x, y)).length > 1) return { que: 'foto' };
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (si(x, y)) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
    }
    if (x1 < 0) throw new Error('Esa imagen está vacía.');
    // El círculo que toca arriba, de su alto (o de su ancho, si la placa baja más que él).
    const w = x1 - x0 + 1, h = y1 - y0 + 1, r = Math.min(w, h) / 2, cx = (x0 + x1 + 1) / 2, cy = y0 + r;
    let adentro = 0, lleno = 0, afuera = 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const q = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (q < r - 1.5) {
            adentro++;
            if (si(x, y)) lleno++;
        } else if (q > r + 1.5 && si(x, y)) afuera++;
    }
    if (lleno / adentro < 0.97) return { que: 'recorte' };
    return { que: 'hecha', pelada: afuera / adentro < 0.004 && w / h > 0.95 && w / h < 1.05 };
}
// Un recorte, con aire alrededor: así entra entero en el círculo (la foto nunca se sale de sus bordes).
async function conAire(im) {
    const lado = Math.round(Math.max(im.naturalWidth, im.naturalHeight) * 1.3), k = Math.min(1, 2400 / lado), N = Math.round(lado * k);
    const cv = Object.assign(document.createElement('canvas'), { width: N, height: N }), c = cv.getContext('2d'), w = im.naturalWidth * k, h = im.naturalHeight * k;
    c.imageSmoothingQuality = 'high';
    c.drawImage(im, (N - w) / 2, (N - h) / 2, w, h);
    return new Promise((ok) => cv.toBlob(ok, 'image/png'));
}
// La foto, puesta en el estado de una gráfica: { f, entera } (ajustable) o { hecha, pelada }.
async function leerSubida(archivo) {
    const url = URL.createObjectURL(archivo);
    try {
        const im = await abrir(url), x = queEs(im);
        if (x.que === 'hecha') return { hecha: await achicarGrafica(archivo, true), pelada: x.pelada };
        if (x.que === 'recorte') {
            const blob = await conAire(im);
            return { f: await ajustableDe(blob), entera: blob };
        }
    } finally {
        URL.revokeObjectURL(url);
    }
    const f = await ajustableDeArchivo(archivo);
    return { f, entera: f.blob };
}

// ---------- Guardarla ----------
// g: { clave, nombre, fecha, f?, entera?, taller?, hecha?, aro, aroSolo, placaMano, conPlaca }
function hornear(g) {
    const cv = Object.assign(document.createElement('canvas'), { width: LADO, height: LADO }), c = cv.getContext('2d');
    pintarCirculo(c, LADO / 2, LADO / 2, LADO / 2 - 1, g.f ? lienzoAjustado(g.f, Math.round(LADO * (1 - ARO))) : null, g.aro);
    const webp = cv.toDataURL('image/webp', 0.92);
    return webp.startsWith('data:image/webp') ? webp : cv.toDataURL('image/png');
}
// Los de un PNG ya hecho salen de su aro, leído en la imagen; con el borde blanco, como las demás.
const deImagen = async (src) => {
    const p = await placaDeImagen(src).catch(() => null);
    return p && p.sombra === p.letra && !esBlanco(p.fondo) ? { ...p, sombra: '#FFFFFF' } : p;
};
const placaSola = async (g) => (g.hecha ? await deImagen(g.hecha) : placaDeAro(g.aro)) ?? { fondo: '#0B0B0B', letra: '#FFFFFF', sombra: '#FFFFFF' };
const placaQueVa = async (g) => (g.conPlaca ? { ...(await placaSola(g)), ...(g.placaMano ?? {}) } : null);
async function guardarla(g) {
    const placa = await placaQueVa(g), { f } = g;
    const extra = {
        nombre: g.nombre.trim() || 'Sin nombre', fecha: g.fecha, ...(placa ? { placa } : {}), ...(g.placaMano ? { placaMano: g.placaMano } : {}),
        ...(g.de ? { de: g.de } : {}), ...(g.hecha ? {} : { aro: g.aro, aroSolo: g.aroSolo }), ...(g.hecha || f ? {} : { sinFoto: true }),
        ...(f ? { ajuste: { w: f.w, h: f.h, A: f.A, A0: f.A0, luz: f.luz, ...(g.taller ? { taller: g.taller } : {}) } } : {})
    };
    await guardarFoto(g.clave, g.hecha ?? hornear(g), extra);
    if (g.entera) {
        const entera = g.entera;
        g.entera = null;
        await guardarFoto(claveEntera(g.clave), entera, { fecha: g.fecha }).catch(() => {}); // sin lugar: queda el círculo
    } else if (g.taller || g.hecha) await borrarFoto(claveEntera(g.clave)).catch(() => {});
    return extra;
}
// Las que se suben desde el paso 1 o llegan del taller, sin pasar por la pantalla: cada una con sus colores y su nombre
// abajo. `ya`: una que estaba (para cambiarle la foto).
export async function guardarSubida(archivo, { nombre, ya = null, fecha = Date.now() } = {}) {
    const x = await leerSubida(archivo), g = { clave: ya?.clave ?? nuevaClave(), nombre: nombre ?? ya?.nombre ?? '', fecha: ya?.fecha ?? fecha, aro: aroLimpio(ya?.aro), aroSolo: ya?.aroSolo !== false, placaMano: ya?.placaMano ?? null, conPlaca: x.hecha ? Boolean(ya?.placa) && x.pelada : ya ? Boolean(ya.placa) || Boolean(ya.sinFoto) : true, ...x };
    if (!g.hecha && (!g.aro || g.aroSolo)) g.aro = (await coloresDelNombre(g.nombre))?.aro ?? g.aro ?? aroLimpio(ARO_DE_ENTRADA);
    await guardarla(g);
    return g.clave;
}
// Solo el nombre: la silueta con sus colores y su placa. La foto se le pone después.
export async function guardarNombre(nombre, fecha = Date.now()) {
    const g = { clave: nuevaClave(), nombre, fecha, aro: (await coloresDelNombre(nombre))?.aro ?? aroLimpio(ARO_DE_ENTRADA), aroSolo: true, placaMano: null, conPlaca: true };
    await guardarla(g);
    return g.clave;
}
// Ponerle o sacarle el nombre a las que ya están. A un círculo de los de antes, con el nombre escrito adentro, no.
const paraEsta = async ({ foto, aro, placaMano }) => ({ ...(await placaSola(aro ? { aro: aroLimpio(aro) } : { hecha: foto })), ...(placaMano ?? {}) });
export async function ponerNombres(claves, si) {
    const todas = await fotosQueEmpiezan(PREFIJO);
    for (const x of todas) {
        if (!claves.includes(x.clave) || Boolean(x.placa) === si || (x.sinFoto && !(si && x.aro))) continue;
        const { clave, foto, placa: _p, ...resto } = x;
        await guardarFoto(clave, foto, { ...resto, ...(si ? { placa: await paraEsta(x) } : {}) });
    }
}
// Lo mismo en una ronda guardada: la del medio y los rivales.
export async function ponerNombresEnRonda(r, si) {
    for (const x of [r.propio, ...r.items]) {
        if (!x?.src) continue;
        if (x.sinFoto) continue; // una silueta sin su nombre no dice nada
        if (!si) delete x.placa;
        else if (!x.placa) x.placa = await paraEsta({ foto: x.src });
    }
}
async function leerla(clave) {
    const x = (await fotosQueEmpiezan(clave)).find((q) => q.clave === clave);
    if (!x) return null;
    const g = { clave, nombre: x.nombre ?? '', fecha: x.fecha ?? Date.now(), aro: aroLimpio(x.aro), aroSolo: x.aroSolo === true, placaMano: x.placaMano ?? null, conPlaca: Boolean(x.placa), de: x.de?.src ? x.de : null };
    if (!g.aro) return x.sinFoto ? { ...g, aro: aroLimpio(ARO_DE_ENTRADA), aroSolo: true, conPlaca: true } : { ...g, hecha: x.foto }; // un PNG ya hecho, o un nombre de los de antes
    if (x.ajuste?.taller) {
        const f = await ajustableDelTaller(x.ajuste.taller, x.ajuste);
        if (f) return { ...g, f, taller: x.ajuste.taller };
    }
    const entera = x.ajuste ? await fotoComoImagen(claveEntera(clave)) : null;
    if (entera) return { ...g, f: await ajustableDe(entera, x.ajuste) };
    return x.sinFoto ? g : { ...g, hecha: x.foto, recibida: true }; // llegó sin su foto entera: queda como está
}

// ---------- La pantalla ----------
let salir = null, ultima = Promise.resolve();
export function salirDeArmarGrafica() {
    if (salir) ultima = Promise.resolve(salir()).catch(() => {});
    salir = null;
}
// Lo último ya está guardado: la pantalla que sigue lo lee cambiado.
export const graficaGuardada = () => ultima;
export async function pantallaArmarGrafica(app, { cual, volver }) {
    const centro = cual === 'centro', nueva = centro || cual === 'nueva' || !cual;
    app.onclick = app.oninput = app.onchange = null;
    app.innerHTML = '<section class="pagina formacion-pagina sumar-ancha"><p class="nota">Abriendo la gráfica…</p></section>';
    const hash = location.hash;
    const leida = nueva ? null : await leerla(`${PREFIJO}${cual}`).catch(() => null);
    if (location.hash !== hash) return;
    if (!nueva && !leida) return (location.hash = volver);
    const g = leida ?? { clave: nuevaClave(), nombre: '', fecha: Date.now(), aro: aroLimpio(ARO_DE_ENTRADA), aroSolo: true, placaMano: null, conPlaca: true };
    const toque = matchMedia('(pointer: coarse)').matches;
    let placa = await placaSola(g), ref = g.de ?? null, todos = null, sumada = !nueva;
    const delMedio = centro || g.clave === mejorDelMedio();
    app.innerHTML = `
<section class="pagina formacion-pagina pyq-pagina-foto sumar-ancha ag-pagina">
  <div class="arriba"><a class="volver" href="${volver}">${flecha} Mejor o peor</a><p class="marca">PF CANCHA</p></div>
  <h1 class="titulo">${delMedio ? 'La gráfica del medio' : 'Un rival'}</h1>
  <p class="bajada">La foto en su círculo, con el aro del equipo. El nombre abajo se lo ponés o se lo sacás.</p>
  <div class="pyq-foto-arriba pyq-ajuste ag-cuerpo">
    <div class="foto-ajuste" id="ag-ajuste"></div>
    <div class="pyq-foto-datos">
      <label class="cat-campo"><span>Nombre</span><input type="text" id="ag-nombre" value="${esc(g.nombre)}" placeholder="${delMedio ? 'Independiente 2002' : 'Racing 2001'}" maxlength="30" autocomplete="off" enterkeyhint="done"></label>
      <div class="pyq-foto-botones"><label class="boton gris pyq-subir"><span id="ag-subir-texto">Subir foto</span><input type="file" accept="image/*" id="ag-subir" hidden></label>${jugadoresDelTaller().length ? '<button class="boton gris" type="button" data-taller-abrir>Del taller</button>' : ''}</div>
      <p class="cat-bloque-nota" id="ag-estado" aria-live="polite"></p>
      <div id="ag-escudo"></div>
      <div id="ag-colores"></div>
      <a class="boton" href="${volver}">Listo</a>
    </div>
  </div>
  <button type="button" class="ag-mini" id="ag-mini" aria-label="Volver a la gráfica"><canvas width="300" height="300"></canvas></button>
</section>`;
    const $ = (id) => document.getElementById(id), viva = () => location.hash === hash && $('ag-ajuste');
    const decir = (t, mal = false) => {
        const p = $('ag-estado');
        if (!p) return;
        p.textContent = t;
        p.classList.toggle('error', mal);
    };
    const comoSeAjusta = () => decir(g.hecha ? (g.recibida ? 'Esta llegó sin la foto original: para moverla, subila de nuevo.' : 'Es una gráfica ya hecha: va como está.') : g.f ? `${toque ? 'Movela con un dedo; con dos, agrandala o girala.' : 'Arrastrala para moverla; con − + cambia el tamaño y con ↺ ↻ la girás.'} Se guarda sola.` : 'Una foto común (se acomoda sola), un recorte sin fondo o tu PNG ya hecho.');

    // Se guarda sola, un rato después de cada cambio y al irse. Una nueva se suma al juego recién cuando tiene algo.
    let espera = 0, guardando = Promise.resolve();
    const guardarYa = () => {
        clearTimeout(espera);
        if (!espera) return guardando;
        espera = 0;
        if (!g.nombre.trim() && !g.f && !g.hecha) return guardando;
        const primera = !sumada;
        sumada = true;
        return (guardando = guardando.then(() => guardarla(g)).then(() => primera && sumarAMejor(g.clave, centro)).catch(() => decir('No se pudo guardar: no hay lugar en este equipo.', true)));
    };
    const guardarLuego = () => {
        clearTimeout(espera);
        espera = setTimeout(guardarYa, 500);
    };
    salir = guardarYa;

    // En el celular los colores quedan más abajo que la gráfica: cuando no se ve, va una chiquita arriba, para ver cómo queda lo que
    // se toca (tocarla sube). En la compu la gráfica acompaña al costado.
    const pintarMini = () => {
        const mini = $('ag-mini'), grande = document.querySelector('#ag-ajuste canvas');
        if (!mini?.classList.contains('va') || !grande?.width) return;
        const cv = mini.firstElementChild, c = cv.getContext('2d');
        c.clearRect(0, 0, cv.width, cv.height);
        c.imageSmoothingQuality = 'high';
        c.drawImage(grande, 0, 0, cv.width, cv.height);
    };
    let imHecha = null;
    const ajuste = montarAjuste($('ag-ajuste'), {
        marco: { ancho: 2.6, alto: 2.6, x: 1.3, y: 1.24 },
        dibujar: (c, x, y, r, foto) => {
            const R = r / (1 - ARO);
            if (g.hecha) {
                if (imHecha) {
                    const k = (2 * R) / Math.max(imHecha.naturalWidth, imHecha.naturalHeight), w = imHecha.naturalWidth * k, h = imHecha.naturalHeight * k;
                    c.imageSmoothingQuality = 'high';
                    c.drawImage(imHecha, x - w / 2, y - h / 2, w, h);
                }
            } else pintarCirculo(c, x, y, R, foto, g.aro);
            if (g.conPlaca) pintarPlaca(c, x, y, R, g.nombre || 'NOMBRE', { ...placa, ...(g.placaMano ?? {}) });
            requestAnimationFrame(pintarMini);
        },
        alCambiar: guardarLuego
    });
    const alDia = async () => {
        placa = await placaSola(g);
        if (g.hecha && imHecha?.src !== g.hecha) imHecha = await abrir(g.hecha).catch(() => null);
        if (!viva()) return;
        ajuste.pintar();
        pintarColores();
    };
    // De dónde salen los colores (PF, 23/12/2026: «si yo pongo un club, que me aparezca el escudo… si yo puedo tomar los colores
    // de ese escudo»): el escudo a la vista, con sus colores para tocar; también se toca cualquier punto del escudo. Van a lo
    // que esté elegido en «Va a»: un color del aro, o el fondo, la letra o el borde del nombre.
    let va = '';
    const destinos = () => [
        ...(g.hecha ? [] : g.aro.colores.map((c, i) => [`aro-${i}`, g.aro.colores.length > 1 ? `Aro ${i + 1}` : 'El aro', c])),
        ...(g.conPlaca ? [['fondo', 'Fondo'], ['letra', 'Letra'], ['sombra', 'Borde']].map(([k, t]) => [k, t, { ...placa, ...(g.placaMano ?? {}) }[k]]) : [])
    ];
    const tomarColor = (hex) => {
        if (va.startsWith('aro-')) {
            const colores = [...g.aro.colores];
            colores[+va.slice(4)] = hex;
            Object.assign(g, { aro: aroLimpio({ ...g.aro, colores }), aroSolo: false });
        } else g.placaMano = { ...(g.placaMano ?? {}), [va]: hex };
        guardarLuego();
        alDia();
    };
    const TOMAR = '<button type="button" class="chip" data-colores="club">Un club</button><button type="button" class="chip" data-colores="bandera">Una bandera</button>';
    const pintarEscudo = async () => {
        const caja = $('ag-escudo'), lista = destinos();
        if (!caja) return;
        if (!lista.length) return (caja.innerHTML = ''), (caja.dataset.src = '');
        if (!lista.some(([k]) => k === va)) va = lista[0][0];
        if (!ref) {
            caja.dataset.src = '';
            caja.innerHTML = `<div class="ag-fila ag-tomar"><span class="ag-de">Tomar los colores de</span>${TOMAR}</div>`;
            return;
        }
        // La tarjeta se arma una vez por escudo; después solo cambia «Va a».
        if (caja.dataset.src !== ref.src) {
            const este = ref, que = ref.src.startsWith('banderas/') ? 'de la bandera' : 'del escudo', colores = await coloresDeImagen(ref.src).catch(() => []);
            if (!viva() || ref !== este || caja.dataset.src === este.src) return;
            caja.dataset.src = este.src;
            caja.innerHTML = `<div class="colores-tomar con-ref ag-tomar">
  <canvas id="colores-lienzo" width="320" height="320" role="img" aria-label="${esc(este.nombre)}: tocá un punto para tomar su color"></canvas>
  <div class="colores-tomar-datos">
    <span class="colores-tomar-rotulo">Colores de <b>${esc(este.nombre)}</b></span>
    <div class="colores-paleta">${paletaDe(colores).map((h) => `<button type="button" data-tomar="${h}" style="background:${h}" aria-label="Color ${h}" title="${h}"></button>`).join('')}</div>
    <small>Tocá uno, o cualquier punto ${que}.</small>
    <div class="ag-va" id="ag-va" role="group" aria-label="A dónde va el color"></div>
    <div class="ag-fila">${TOMAR.replace('Un club', 'Otro club')}</div>
  </div>
</div>`;
            prepararTomarColores(este, tomarColor);
        }
        $('ag-va').innerHTML = `<span class="ag-de">Va a</span>${destinos().map(([k, t, c]) => `<button type="button" class="chip${k === va ? ' activo' : ''}" data-va="${k}" aria-pressed="${k === va}"><i style="background:${c}"></i>${t}</button>`).join('')}`;
    };
    // Lo propio de cada dibujo, como en el taller: hacia dónde va la banda (PF, 23/12/2026: «que yo pueda poner ambas opciones»),
    // cuántas franjas, bastones o pedazos; y dar vuelta los colores.
    const deEste = (a) => {
        const gira = `<button type="button" class="chip" data-aro-gira>⇄ ${a.colores.length > 2 ? 'Girar' : 'Dar vuelta'} los colores</button>`;
        const barra = (texto, n, min, max, dato) => `<label class="ag-cuantos"><span>${texto}: <b>${n}</b></span><input type="range" min="${min}" max="${max}" step="1" value="${n}" ${dato}></label>`;
        const hacia = (k, t) => `<button type="button" class="chip${a.sentido === k ? ' activo' : ''}" role="radio" aria-checked="${a.sentido === k}" data-aro-sentido="${k}">${t}</button>`;
        if (a.dibujo === 'uno') return '';
        return `<div class="ag-fila">${a.dibujo === 'banda' ? `<span class="ag-fila" role="radiogroup" aria-label="Hacia dónde va la banda">${hacia('baja', '↘ Hacia la derecha')}${hacia('sube', '↙ Hacia la izquierda')}</span>` : ''}${a.dibujo === 'franjas' ? barra('Franjas', franjasDe(a), 2, FRANJAS_MAX, 'data-aro-franjas') : ''}${['bastones', 'salvavidas'].includes(a.dibujo) ? barra(a.dibujo === 'bastones' ? 'Bastones' : 'Pedazos', a.cantidad, 4, 24, 'data-aro-cantidad') : ''}${gira}</div>`;
    };
    const pintarColores = () => {
        pintarEscudo();
        const caja = $('ag-colores');
        if (!caja) return;
        const a = g.aro, p = { ...placa, ...(g.placaMano ?? {}) }, campo = (k, texto) => `<label class="falta-campo"><input type="color" data-placa="${k}" value="${p[k].toLowerCase()}"> ${texto}</label>`;
        caja.innerHTML = `${g.hecha ? '' : `<div class="ag-grupo"><p class="ag-rotulo">El aro</p>
        <div class="ag-fila">${a.colores.map((c, i) => `<input type="color" data-aro="${i}" value="${c.toLowerCase()}" aria-label="Color ${i + 1} del aro">`).join('')}${a.colores.length < 3 ? '<button type="button" class="chip" data-aro-mas>+ Color</button>' : ''}${a.colores.length > 1 ? '<button type="button" class="chip" data-aro-menos aria-label="Un color menos">− Color</button>' : ''}${todos?.colores.length > 1 && a.colores.length === 1 ? '<button type="button" class="chip" data-todos>Con todos sus colores</button>' : ''}</div>
        ${a.colores.length > 1 ? `<div class="ag-fila">${DIBUJOS_ARO.map(([k, t]) => `<button type="button" class="chip${a.dibujo === k ? ' activo' : ''}" data-dibujo="${k}">${t}</button>`).join('')}</div>${deEste(a)}` : ''}</div>`}
      <div class="ag-grupo"><label class="ag-rotulo ag-tilde"><input type="checkbox" id="ag-placa"${g.conPlaca ? ' checked' : ''}> El nombre abajo</label>
        ${g.conPlaca ? `<div class="ag-fila">${campo('fondo', 'Fondo')}${campo('letra', 'Letra')}${campo('sombra', 'Borde')}${g.placaMano ? '<button type="button" class="ronda-texto" data-placa-cero>Los del aro</button>' : ''}</div>` : ''}</div>`;
    };
    // El aro, con los colores que dice el nombre (si no se eligieron a mano).
    let pedido = 0;
    const porElNombre = async (soloEscudo = false) => {
        const este = ++pedido;
        if (soloEscudo || g.hecha || !g.aroSolo) {
            // Al abrirla, o si los colores ya se eligieron: solo se muestra el escudo que dice el nombre, para tomar otros.
            const x = g.de ? null : await coloresDelNombre(g.nombre).catch(() => null);
            if (g.de || este !== pedido || !viva() || ref?.src === x?.de?.src) return;
            ref = x?.de ?? null;
            todos = x?.todos ?? null;
            return pintarColores();
        }
        const x = await coloresDelNombre(g.nombre).catch(() => null);
        if (este !== pedido || !viva() || g.hecha || !g.aroSolo) return;
        const aro = x?.aro ?? aroLimpio(ARO_DE_ENTRADA);
        if (!g.de) ref = x?.de ?? null;
        todos = x?.todos ?? null;
        if (JSON.stringify(aro) === JSON.stringify(g.aro)) return pintarColores();
        g.aro = aro;
        guardarLuego();
        alDia();
    };
    const mostrar = () => {
        ajuste.poner(g.hecha ? null : g.f ?? null);
        $('ag-subir-texto').textContent = g.f || g.hecha ? 'Cambiar la foto' : 'Subir foto';
        comoSeAjusta();
        alDia();
    };
    const conFoto = async (x, nombre) => {
        const { f = null, entera = null, taller = null, hecha = null, pelada } = x;
        Object.assign(g, { f, entera, taller, hecha, recibida: false });
        if (hecha) g.conPlaca &&= pelada && !nueva; // un PNG ya hecho entra como está
        else g.aro ??= aroLimpio(ARO_DE_ENTRADA);
        if (!g.nombre.trim() && nombre) $('ag-nombre').value = g.nombre = nombre;
        guardarLuego();
        mostrar();
        await porElNombre();
    };
    app.onclick = (e) => {
        const t = e.target, d = t.closest('[data-aro-mas], [data-aro-menos], [data-aro-gira], [data-aro-sentido], [data-dibujo], [data-colores], [data-todos], [data-placa-cero], [data-taller-abrir], [data-tomar], [data-va]')?.dataset;
        if (t.closest('#ag-mini')) return scrollTo({ top: 0, behavior: 'smooth' });
        if (!d) return;
        if (d.tomar) return tomarColor(d.tomar);
        if (d.va) {
            va = d.va;
            return pintarEscudo();
        }
        const aMano = (aro) => {
            Object.assign(g, { aro: aroLimpio(aro), aroSolo: false });
            guardarLuego();
            alDia();
        };
        if ('tallerAbrir' in d) return elegirDelTaller(app, async (id, nombre) => {
            decir('Preparando la foto…');
            const f = await ajustableDelTaller(id).catch(() => null);
            if (!viva()) return;
            if (f) conFoto({ f, taller: id }, nombre);
            else decir('No se pudo abrir esa foto.', true);
        });
        if (d.colores) return elegirColoresDe(app, { titulo: 'De dónde tomar los colores', que: d.colores, elegir: ({ nombre, src, colores }) => {
            if (!viva()) return;
            ref = g.de = { nombre, src };
            if (g.hecha) return guardarLuego(), pintarColores(); // un PNG ya hecho no tiene aro: solo para el nombre
            const x = conSuPrincipal(aroLimpio(dibujoDeColores(colores)), ref, colores);
            todos = x.todos;
            aMano(x.aro);
        } });
        if ('todos' in d) return aMano(todos);
        if ('placaCero' in d) {
            g.placaMano = null;
            guardarLuego();
            return pintarColores(), ajuste.pintar();
        }
        const colores = [...g.aro.colores];
        if (d.dibujo) return aMano({ ...g.aro, dibujo: d.dibujo, cantidad: 9 });
        if (d.aroSentido) return aMano({ ...g.aro, sentido: d.aroSentido });
        if ('aroGira' in d) return aMano({ ...g.aro, colores: [...colores.slice(1), colores[0]] });
        if ('aroMas' in d) return aMano({ ...g.aro, colores: [...colores, colores.includes('#FFFFFF') ? '#0B0B0B' : '#FFFFFF'], dibujo: g.aro.dibujo === 'uno' ? 'franjas' : g.aro.dibujo });
        aMano({ ...g.aro, colores: colores.slice(0, -1), dibujo: colores.length === 2 ? 'uno' : g.aro.dibujo, franjas: undefined });
    };
    let reloj = 0;
    app.oninput = (e) => {
        const t = e.target;
        if (t.id === 'ag-nombre') {
            g.nombre = t.value;
            clearTimeout(reloj);
            reloj = setTimeout(() => porElNombre(), 350);
        } else if (t.dataset.aro !== undefined) {
            const colores = [...g.aro.colores];
            colores[+t.dataset.aro] = t.value.toUpperCase();
            Object.assign(g, { aro: aroLimpio({ ...g.aro, colores }), aroSolo: false });
            placa = placaDeAro(g.aro);
        } else if (t.dataset.aroFranjas !== undefined || t.dataset.aroCantidad !== undefined) {
            const cual = t.dataset.aroFranjas !== undefined ? 'franjas' : 'cantidad';
            Object.assign(g, { aro: aroLimpio({ ...g.aro, [cual]: Number(t.value) }), aroSolo: false });
            t.closest('label').querySelector('b').textContent = cual === 'franjas' ? franjasDe(g.aro) : g.aro.cantidad;
        } else if (t.dataset.placa) g.placaMano = { ...(g.placaMano ?? {}), [t.dataset.placa]: t.value.toUpperCase() };
        else return;
        ajuste.pintar();
        guardarLuego();
    };
    app.onchange = async (e) => {
        const t = e.target;
        if (t.id === 'ag-placa') {
            g.conPlaca = t.checked;
            guardarLuego();
            return alDia();
        }
        if (t.dataset.aro !== undefined || t.dataset.placa) return pintarColores();
        const archivo = t.id === 'ag-subir' ? t.files?.[0] : null;
        if (!archivo) return;
        t.value = '';
        decir('Preparando la foto…');
        try {
            const x = await leerSubida(archivo);
            if (viva()) await conFoto(x, nombreDeGrafica(archivo.name));
        } catch (error) {
            decir(error?.message || 'No se pudo usar esta foto. Probá con otra.', true);
        }
    };
    document.fonts?.load('60px Anton').catch(() => {}).then(() => viva() && ajuste.pintar());
    new IntersectionObserver(([x]) => {
        $('ag-mini')?.classList.toggle('va', x.intersectionRatio < 0.3 && x.boundingClientRect.top < 0);
        pintarMini();
    }, { threshold: 0.3 }).observe(document.querySelector('#ag-ajuste .foto-ajuste-lienzo'));
    mostrar();
    if (g.nombre && !g.de) porElNombre(true);
    if (!g.nombre && !toque) $('ag-nombre').focus();
}

// La biblioteca del taller, en una hoja con buscador.
function elegirDelTaller(app, elegir) {
    const L = jugadoresDelTaller().sort((a, b) => sinTildes(a.nombre).localeCompare(sinTildes(b.nombre)));
    abrirHoja(app, {
        armar: () => ({ titulo: 'De la biblioteca del taller', cuerpo: `<input type="search" class="pyq-buscar" id="ag-buscar" placeholder="Buscar" autocomplete="off"><div class="colores-lista"><div class="taller-grilla pyq-grilla">${L.map((j) => `<button type="button" class="taller-mini" data-de-taller="${esc(j.id)}" data-clave="${esc(sinTildes(j.nombre))}"><canvas aria-hidden="true"></canvas><span>${esc(j.nombre)}</span></button>`).join('')}</div></div>` }),
        tocar: (e) => {
            const id = e.target.closest('[data-de-taller]')?.dataset.deTaller;
            if (!id) return;
            cerrarHoja();
            elegir(id, L.find((j) => j.id === id)?.nombre ?? '');
        }
    });
    const campo = document.getElementById('ag-buscar'), hoja = campo.closest('.hoja');
    hoja.classList.add('hoja-colores');
    for (const b of hoja.querySelectorAll('[data-de-taller]')) pintarMiniDelTaller(b.querySelector('canvas'), b.dataset.deTaller);
    campo.addEventListener('input', (e) => {
        e.stopPropagation();
        for (const b of hoja.querySelectorAll('[data-de-taller]')) b.hidden = !b.dataset.clave.includes(sinTildes(campo.value));
    });
}
