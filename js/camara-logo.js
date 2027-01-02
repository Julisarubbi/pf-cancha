// El logo en la pantalla de cortes (js/camara-pantalla.js): el logo en sí, la línea que marca hasta dónde llega y los costados
// (lo que se ve en cada red). Es la primera parte que salió de la pantalla (PF, 24/12/2026: partir los archivos de 3000 líneas, de a
// poco). Importa de la base (js/camara-base.js: el estado `s` y las piezas chicas), nunca de la pantalla.

import { s, esc, entre, leerClave, guardarClave, guardarLuego, avisito, deslizar } from './camara-base.js';
import { guardarFoto, borrarFoto, fotosQueEmpiezan } from './rondas.js';
import { cartelPregunta } from './cartel.js';
import { marcarFija } from './grafica-quieta.js';

export const CLAVE_LOGO = 'pfc:camara:logo';
const CLAVE_RAYA = 'pfc:camara:linea';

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
export function logoGuardado(antes) {
    const v = antes ?? leerClave(CLAVE_LOGO);
    const id = String((antes ? antes.logo : v ? v.id : 'logo:pf') ?? ''); // la primera vez, el de Punto Fútbol
    return { logo: id, logoTam: entre(Number(antes ? antes.logoTam : v?.tam) || 1, 0.5, 1.6) };
}
export async function leerLogos() {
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
export async function cargarLogo() {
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
export function htmlLogo() {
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
export function pintarBloqueLogo() {
    const caja = document.getElementById('cam-bloque-logo');
    if (caja) caja.innerHTML = htmlLogo();
}
const esCompleto = (im) => Boolean(im) && Math.abs(im.naturalWidth / im.naturalHeight - 9 / 16) < 0.006 && im.naturalHeight >= 960;
export async function elegirLogo(id) {
    Object.assign(s, { logo: id, logoAviso: '' });
    guardarClave(CLAVE_LOGO, { id, tam: s.logoTam });
    await cargarLogo();
    guardarLuego();
    pintarBloqueLogo();
}
// Un PNG nuevo: sin el margen transparente (el de una marca), y no más grande de lo que hace falta para 4K.
export async function subirLogo(archivo, que) {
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
export async function borrarLogo() {
    const uno = s.logos.find((x) => x.id === s.logo);
    if (!uno || !(await cartelPregunta(`¿Borrar el logo de «${uno.nombre}» de este equipo? En las rondas que lo usan deja de salir.`))) return;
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
export function dibujarLogo(c, ancho, alto) {
    const im = s?.logoIm;
    if (!im) return;
    const [w, h] = medidaLogo(im, s.logo, s.logoTam, ancho, alto).map((x) => Math.max(1, Math.round(x)));
    if (s.logoHoja?.im !== im || s.logoHoja.w !== w || s.logoHoja.h !== h) s.logoHoja = { im, w, h, c: marcarFija(achicado(im, w, h)) }; // (fija: no cambia más; para la huella del cuadro)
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
export function leerRaya() {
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
export function pintarRaya() {
    const caja = document.getElementById('cam-raya');
    if (!caja) return;
    const top = `${(rayaAca() * 100).toFixed(3)}%`;
    if (caja.style.top !== top) caja.style.top = top;
    caja.hidden = s.raya.no;
    caja.querySelector('button').hidden = s.raya.y === null;
}
export function ponerRaya(cambios) {
    Object.assign(s.raya, cambios);
    guardarClave(CLAVE_RAYA, s.raya);
    pintarRaya();
}
// Se arrastra. Cerca de su lugar, abajo del logo, se pega y vuelve a ir sola.
export function manejarRaya(el) {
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
export function pintarLimites() {
    if (!s?.video || !s.dura) return;
    const p = loQueSePasa(), [izq, der] = document.querySelectorAll('#cam-costados i');
    document.getElementById('cam-raya')?.classList.toggle('pasa', p.raya);
    izq?.classList.toggle('pasa', p.izq);
    der?.classList.toggle('pasa', p.der);
}
// Al soltar la gráfica, además, lo dice.
export function mirarLimites() {
    const p = loQueSePasa(), que = [p.raya && 'la línea del logo', (p.izq || p.der) && 'los costados'].filter(Boolean);
    if (que.length) avisito(`La gráfica pasa ${que.join(' y ')}`);
}
export function pintarLogo(w, h) {
    const c = document.getElementById('cam-logo'), como = `${s.logoIm ? s.logo : ''}|${s.logoTam}|${w}`;
    if (!c || c.dataset.como === como) return;
    c.dataset.como = como;
    Object.assign(c, { width: w, height: h });
    dibujarLogo(c.getContext('2d'), w, h);
}

