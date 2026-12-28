// Rondas: dibujar la ronda y la vista previa, al tamaño en que se ve.
// Es una parte de la pantalla de Rondas (js/rondas-pantalla.js), que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la
// base (js/rondas-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { DE_ENTRADA } from './rondas.js';
import { juegoDe, valorRetoque } from './juegos-ronda.js';
import { pintarMuestraFlecha } from './duelos.js';
import { m, seg, CELESTE, duracionDeRonda, ventanaCerca, extrasQueTiene, pintarLed, esc, notasDeTabs, htmlMini, verElegida, extrasDe, elegidaDe, botonLed, pantalla } from './rondas-base.js';
import { conColorDeClub } from './comun.js';

// ---------- Dibujar ----------
export function dibujarTodo() {
    if (!m) return;
    const c = document.getElementById('ronda-tablero');
    if (c && !m.armando) {
        const r = m.ronda;
        const x = contextoDeVista(c, juegoDe(r));
        juegoDe(r).dibujar(x, m.t, r, m.modo === 'marcar' ? r.aciertos.slice(0, m.sigue) : r.aciertos);
        const mover = juegoDe(r).moverFoto;
        if (mover && m.moverK !== undefined && m.moverK !== null && !m.modo) mover.marcar(x, r, m.moverK);
    }
    dibujarOndas();
}

// ---------- La vista previa, al tamaño en que se ve (PF, 18/12/2026: la batería) ----------
// Cada motor dibuja su tablero pensando en su tamaño de video (1920 × 1080 en campeones, carrera, falta…). En la vista
// del iPhone se ve mucho más chico (unos 350 puntos de ancho), así que ahí el lienzo se hace del tamaño en que se ve,
// con la nitidez de la pantalla, y el dibujo se achica entero en la misma proporción. El motor no se entera: `escalado`
// le da un contexto que (1) suma la achicada a cada medida que el motor pone (setTransform, resetTransform) y se la
// saca a la que lee (getTransform), (2) achica las sombras, que van en píxeles y no se achican solas, y (3) le dice que
// el lienzo mide lo de siempre (canvas.width y height), así sus cuentas y sus capas aparte de 1920 × 1080 quedan
// igual. El video armado no pasa por acá: sale entero, como siempre.
const SOMBRAS = new Set(['shadowBlur', 'shadowOffsetX', 'shadowOffsetY']);
export function escalado(x, s, ancho, alto) {
    const lienzo = { width: ancho, height: alto };
    const medida = (a, b, c, d, e, f) => (typeof a === 'object' && a !== null
        ? x.setTransform(a.a * s, a.b * s, a.c * s, a.d * s, a.e * s, a.f * s)
        : x.setTransform(a * s, b * s, c * s, d * s, e * s, f * s));
    const funciones = new Map();
    return new Proxy(x, {
        get(o, k) {
            if (k === 'canvas') return lienzo;
            if (k === 'setTransform') return medida;
            if (k === 'resetTransform') return () => x.setTransform(s, 0, 0, s, 0, 0);
            if (k === 'getTransform') return () => {
                const t = x.getTransform();
                return new DOMMatrix([t.a / s, t.b / s, t.c / s, t.d / s, t.e / s, t.f / s]);
            };
            if (SOMBRAS.has(k)) return o[k] / s;
            const v = o[k];
            if (typeof v !== 'function') return v;
            if (!funciones.has(k)) funciones.set(k, v.bind(o));
            return funciones.get(k);
        },
        set(o, k, v) {
            o[k] = SOMBRAS.has(k) ? v * s : v;
            return true;
        }
    });
}
function contextoDeVista(c, juego) {
    const ancho = juego.ancho, alto = juego.alto;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const visto = Math.round(c.clientWidth * dpr);
    // Más chico solo si se ve mucho más chico (a menos del 60 %: en el iPhone, los tableros de 1920 de ancho; medido,
    // dibujar falta pasa de 19 a 7,8 ms por cuadro). Si se ve apenas más chico (la compu, o los de 1080 de ancho en el
    // iPhone), achicar las imágenes cuesta más de lo que ahorra: entero, como siempre. Sin medida (escondida), entero.
    const w = visto > 0 && visto <= ancho * 0.6 ? visto : ancho;
    const h = Math.round((w * alto) / ancho);
    if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
        m.vista = null;
    }
    if (w === ancho) return c.getContext('2d');
    const x = c.getContext('2d');
    if (!m.vista || m.vista.x !== x || m.vista.w !== w) m.vista = { x, w, ctx: escalado(x, w / ancho, ancho, alto) };
    x.setTransform(w / ancho, 0, 0, w / ancho, 0, 0); // el arranque de cada cuadro, como el lienzo entero sin tocar
    x.shadowBlur = 0;
    x.shadowOffsetX = 0;
    x.shadowOffsetY = 0;
    return m.vista.ctx;
}

function lienzoNitido(c) {
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const w = Math.round(c.clientWidth * dpr);
    const h = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
    }
    const x = c.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { x, w: c.clientWidth, h: c.clientHeight };
}

function barras(x, valores, paso, desdeAudio, a, b, w, h, color) {
    x.fillStyle = color;
    const porPx = (b - a) / w;
    for (let px = 0; px < w; px++) {
        const t0 = a + px * porPx;
        const k0 = Math.floor((t0 - desdeAudio) / paso);
        const k1 = Math.max(k0 + 1, Math.floor((t0 + porPx - desdeAudio) / paso));
        let v = 0;
        for (let k = Math.max(0, k0); k < Math.min(valores.length, k1); k++) v = Math.max(v, valores[k]);
        const alto = Math.max(1, v * (h - 6));
        x.fillRect(px, (h - alto) / 2, 1, alto);
    }
}

// Mientras el cartel LED está puesto: una franja de su color.
function franjasDelCartel(x, enX, w, h, raya) {
    const C = juegoDe(m.ronda).carteles;
    for (const tr of (C && m.ronda.carteles?.length ? C.tramos(m.ronda.carteles) : [])) {
        const a = Math.max(0, enX(tr.desde)), b = Math.min(w, enX(tr.hasta));
        if (b <= a) continue;
        x.save();
        x.fillStyle = C.color;
        x.globalAlpha = 0.18;
        x.fillRect(a, 0, b - a, h);
        x.globalAlpha = 1;
        x.fillRect(a, h - raya, b - a, raya);
        x.restore();
    }
}
// El nombre de una marca, en un cartelito pegado a su raya (a la izquierda, si a la derecha no entra).
function etiquetaEnOnda(x, texto, px, y, w, fondo, letra) {
    x.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
    const ancho = x.measureText(texto).width + 12;
    const x0 = px + ancho > w ? px - ancho : px;
    x.fillStyle = fondo;
    x.beginPath();
    x.roundRect(x0, y, ancho, 20, 4);
    x.fill();
    x.fillStyle = letra;
    x.textAlign = 'left';
    x.textBaseline = 'middle';
    x.fillText(texto, x0 + 6, y + 10.5);
}
export function dibujarOndas() {
    if (!m) return;
    const r = m.ronda;
    const lejos = document.getElementById('ronda-onda');
    const cerca = document.getElementById('ronda-zoom');
    if (!lejos || !cerca) return;
    const dur = duracionDeRonda(r);

    pintarLed();
    const rel = document.getElementById('ronda-reloj');
    const dicho = `${Math.floor(m.t / 60)}:${String(Math.floor(m.t % 60)).padStart(2, '0')},${Math.floor((m.t % 1) * 10)}`;
    if (rel && rel.textContent !== dicho) rel.textContent = dicho;

    // Toda la ronda.
    let { x, w, h } = lienzoNitido(lejos);
    x.clearRect(0, 0, w, h);
    if (m.picos) barras(x, m.picos.lejos.valores, m.picos.lejos.paso, m.audio.desde, 0, dur, w, h, '#3d5a48');
    franjasDelCartel(x, (t) => (t / dur) * w, w, h, 3);
    r.aciertos.forEach((a, k) => {
        const px = (a.momento / dur) * w;
        const elegido = k === m.sel;
        x.fillStyle = elegido ? CELESTE : '#7f93a8';
        x.fillRect(px - (elegido ? 1 : 0.5), 0, elegido ? 2 : 1, h);
    });
    // El cursor (lo que muestra el tablero y desde donde se escucha).
    x.fillStyle = '#ffd34d';
    x.fillRect((m.t / dur) * w - 1, 0, 2, h);

    // De cerca, el elegido.
    ({ x, w, h } = lienzoNitido(cerca));
    x.clearRect(0, 0, w, h);
    const a = r.aciertos[m.sel];
    const ayuda = document.getElementById('ronda-ayuda');
    if (!a) {
        if (ayuda && ayuda.textContent !== 'Esta ronda no tiene aciertos.') ayuda.textContent = 'Esta ronda no tiene aciertos.';
        return;
    }
    // Mientras suena, la onda de cerca va con el cursor (marcando no: queda en la que sigue).
    if (m.rep && m.modo !== 'marcar') {
        const [v0, v1] = ventanaCerca();
        if (m.t > v1 || m.t < v0) m.ventana = [m.t - (v1 - v0) * 0.05, m.t + (v1 - v0) * 0.95];
    }
    const [t0, t1] = ventanaCerca();
    const enX = (t) => ((t - t0) / (t1 - t0)) * w;
    x.fillStyle = 'rgba(255,255,255,0.06)';
    for (let s = Math.ceil(t0); s <= t1; s++) x.fillRect(enX(s), 0, 1, h);
    if (m.picos) barras(x, m.picos.cerca.valores, m.picos.cerca.paso, m.audio.desde, t0, t1, w, h, '#5d8f6e');
    franjasDelCartel(x, enX, w, h, 4);
    // El toque: punteado (las rondas marcadas desde un video no tienen toque).
    const conToque = r.origen !== 'video';
    x.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
    x.fillStyle = 'rgba(255,255,255,0.8)';
    if (conToque) {
        x.strokeStyle = 'rgba(255,255,255,0.7)';
        x.setLineDash([4, 4]);
        x.lineWidth = 1;
        x.beginPath();
        x.moveTo(enX(a.toque) + 0.5, 0);
        x.lineTo(enX(a.toque) + 0.5, h);
        x.stroke();
        x.setLineDash([]);
        x.textBaseline = 'top';
        x.textAlign = 'right';
        x.fillText('toque', enX(a.toque) - 4, 4); // arriba; el nombre del club va abajo, así no se pisan
    }
    // Las otras respuestas que se ven, en gris, para no perderse al alejar.
    let hasta = -Infinity;
    r.aciertos.forEach((b, k) => {
        if (k === m.sel || b.momento < t0 || b.momento > t1) return;
        x.fillStyle = '#7f93a8';
        x.fillRect(enX(b.momento) - 0.5, 0, 1, h);
        const texto = juegoDe(r).etiqueta(r, b).corto, px = enX(b.momento);
        if (px < hasta) return;
        etiquetaEnOnda(x, texto, px, h - 20, w, '#33413a', '#dfe7e1');
        hasta = px + x.measureText(texto).width + 16;
    });
    // La marca: donde aparece el escudo.
    const item = juegoDe(r).etiqueta(r, a);
    x.fillStyle = CELESTE;
    x.fillRect(enX(a.momento) - 1, 0, 3, h);
    x.textAlign = 'left';
    x.textBaseline = 'bottom';
    etiquetaEnOnda(x, item.corto, enX(a.momento), h - 20, w, CELESTE, '#07121f');
    // Las marcas de más (cuándo aparece el escudo, cuándo vuelve…): punteadas blancas, se agarran y se arrastran.
    for (const ex of extrasQueTiene(r, m.sel)) {
        const ap = ex.tiempo(r, m.sel);
        if (!Number.isFinite(ap)) continue;
        x.fillStyle = 'rgba(255,255,255,0.85)';
        for (let y = 0; y < h; y += 6) x.fillRect(enX(ap) - 1, y, 2, 3);
        etiquetaEnOnda(x, ex.corto ?? ex.rotulo, enX(ap), 0, w, '#e8efe9', '#0a0f0c');
    }
    // Las puntas del cartel LED: cuándo sale y cuándo se va. También se arrastran.
    const led = juegoDe(r).carteles;
    if (led) (r.carteles ?? []).forEach((tr) => {
        for (const [cual, rotulo] of [['desde', 'Sale el cartel'], ['hasta', 'Se va el cartel']]) {
            if (!Number.isFinite(tr[cual]) || tr[cual] < t0 || tr[cual] > t1) continue;
            x.fillStyle = led.color;
            for (let y = 0; y < h; y += 6) x.fillRect(enX(tr[cual]) - 1, y, 2, 3);
            etiquetaEnOnda(x, rotulo, enX(tr[cual]), 24, w, led.color, '#1a1030');
        }
    });
    // El cursor, siempre a la vista.
    if (m.t >= t0 && m.t <= t1) {
        x.fillStyle = '#ffd34d';
        x.fillRect(enX(m.t) - 1, 0, 2, h);
        x.beginPath();
        x.moveTo(enX(m.t) - 5, 0);
        x.lineTo(enX(m.t) + 5, 0);
        x.lineTo(enX(m.t), 7);
        x.fill();
    }
    // Con el mouse encima: adónde iría el cursor.
    if (m.encima !== undefined && !m.rep) {
        x.fillStyle = 'rgba(122,183,255,0.45)';
        x.fillRect(enX(m.encima), 0, 1, h);
        x.textAlign = 'left';
        x.textBaseline = 'top';
        x.fillStyle = 'rgba(122,183,255,0.9)';
        x.fillText(seg(Math.max(0, m.encima)), enX(m.encima) + 4, 4);
    }
    if (ayuda) {
        const dif = Math.round((a.toque - a.momento) * 10) / 10;
        const cuando = dif > 0 ? `${seg(dif)} antes del toque` : dif < 0 ? `${seg(-dif)} después del toque` : 'justo en el toque';
        const texto = `${item.corto}: ${item.frase} a los ${seg(a.momento)}${conToque ? `, ${cuando}` : ''}. `
            + (m.audio ? '' : 'Sin audio: mové el cursor mirando el tablero y tocá «Poner acá».');
        // Solo si cambió: mientras suena se dibuja 60 veces por segundo y reescribirlo rearmaba la página cada vez.
        if (ayuda.textContent !== texto) ayuda.textContent = texto;
    }
}

export function pintarAciertos() {
    const caja = document.getElementById('ronda-aciertos');
    if (!caja || !m) return;
    const r = m.ronda, juego = juegoDe(r);
    if (!r.aciertos.length) caja.innerHTML = '<p class="ronda-explica">Esta ronda no tiene respuestas marcadas.</p>';
    else caja.innerHTML = r.aciertos.map((a, k) => {
        const x = juego.etiqueta(r, a), mini = juego.mini?.(r, a) ?? {};
        const si = k === m.sel;
        return `<div class="ronda-resp${si ? ' activo' : ''}" style="--club:${x.color}">
<button class="ronda-renglon${si ? ' activo' : ''}${a.movido ? ' movido' : ''}" data-sel="${k}" aria-expanded="${si}">
  <i>${k + 1}</i><span class="ronda-duo">${htmlMini(mini.src, x.corto, mini)}${mini.a ? htmlMini(mini.contra, mini.a, { clase: 'contra' }) : ''}</span>
  <span class="ronda-resp-texto"><b>${esc(x.corto)}</b><small>${mini.a ? `le gana a ${esc(mini.a)}` : esc(x.detalle)}</small></span>
  <span class="ronda-resp-seg" data-seg="${k}">${seg(a.momento)}</span>
</button>${si ? '<div class="ronda-detalle" id="ronda-detalle"></div>' : ''}</div>`;
    }).join('');
    pintarCaras();
    pintarExtra();
    if (m.selVista !== m.sel) verElegida();
    m.selVista = m.sel;
    notasDeTabs();
}
// Arriba de la onda de toda la ronda, la carita de cada respuesta en su momento. Las que no entran (muy pegadas)
// quedan solo con su rayita; la elegida se ve siempre.
function pintarCaras() {
    const caja = document.getElementById('ronda-caras');
    if (!caja || !m) return;
    const r = m.ronda, juego = juegoDe(r), dur = duracionDeRonda(r), ancho = caja.clientWidth || 340;
    const px = r.aciertos.map((a) => (a.momento / dur) * ancho);
    const van = new Set(r.aciertos.length ? [m.sel] : []);
    for (const k of px.map((_, k) => k).sort((a, b) => px[a] - px[b])) if ([...van].every((v) => Math.abs(px[v] - px[k]) >= 27)) van.add(k);
    caja.innerHTML = [...van].map((k) => {
        const a = r.aciertos[k], x = juego.etiqueta(r, a), mini = juego.mini?.(r, a) ?? {};
        return `<button class="ronda-cara${k === m.sel ? ' activo' : ''}" data-sel="${k}" data-cara="${k}" style="left:${(a.momento / dur) * 100}%;--club:${x.color}" title="${esc(x.corto)} · ${seg(a.momento)}" tabindex="-1">${htmlMini(mini.src, x.corto, mini)}</button>`;
    }).join('');
}
// Mientras se arrastra una marca: solo los tiempos y el lugar de la carita (sin rearmar la lista).
export function refrescarMarcas() {
    const dur = duracionDeRonda(m.ronda);
    m.ronda.aciertos.forEach((a, k) => {
        const t = document.querySelector(`[data-seg="${k}"]`);
        if (t) t.textContent = seg(a.momento);
        const c = document.querySelector(`[data-cara="${k}"]`);
        if (c) c.style.left = `${(a.momento / dur) * 100}%`;
    });
    pintarDetalle();
}
// En «Arranca», poner o sacar la presentación del juego (ex.entrada): el mismo botón que en Ajustes.
function suEntrada(ex, r) {
    const x = ex.entrada?.(r);
    return x ? `<button class="${x.id === 'no' ? 'ronda-texto' : 'ronda-chico ronda-mas'}" data-entrada="${x.id}">${esc(x.texto)}</button>` : '';
}
// Lo de la respuesta elegida, abierto debajo de su nombre: qué fue y sus momentos, cada uno con «Poner acá» (en el
// cursor amarillo).
function pintarDetalle() {
    const caja = document.getElementById('ronda-detalle');
    if (!caja || !m) return;
    const r = m.ronda, juego = juegoDe(r), a = r.aciertos[m.sel];
    if (!a) return;
    let html = '';
    const opciones = juego.opciones?.(r, a) ?? [];
    if (opciones.length) {
        html += `<div class="ronda-gana"><span>${esc(juego.rotuloOpciones ?? 'Va en')}</span><div class="ronda-gana-cuales${juego.opcionesCortas ? ' cortas' : ''}${juego.opcionesMuchas ? ' muchas' : ''}">${opciones.map((o, k) => `<button class="ronda-opcion${elegidaDe(juego, r, a) === k || (juego.medio?.tiene(a.cat) && Math.floor(a.cat) === k) ? ' activo' : ''}" data-opcion="${k}" style="${conColorDeClub(o.color.toUpperCase() === '#FFFFFF' ? '#BBBBBB' : o.color)}">${k < 10 ? `<kbd>${(k + 1) % 10}</kbd>` : ''}${esc(o.texto)}</button>`).join('')}${juego.medio?.de(a.cat) !== null && juego.medio ? `<button class="ronda-opcion ronda-medio${juego.medio.tiene(a.cat) ? ' activo' : ''}" data-medio style="${conColorDeClub(opciones[Math.floor(a.cat)].color)}"><kbd>,</kbd>${esc(juego.medio.texto(a.cat))}</button>` : ''}</div></div>`;
    }
    const fila = (rotulo, valor, botones, clase = '') => `<div class="ronda-momento ${clase}"><span>${esc(rotulo)}</span><b>${valor}</b><div>${botones}</div></div>`;
    const filas = [{ t: a.momento, html: fila(juego.rotuloMarca?.(r, a) ?? 'Respuesta', seg(a.momento), '<button class="ronda-chico" data-accion="aca" title="Pone la respuesta donde está el cursor (M)">Poner acá <kbd>M</kbd></button>', 'principal') }];
    for (const ex of extrasDe(juego)) {
        if (ex.tiene(r, m.sel)) {
            const elegido = ex.elegido(r, m.sel), t = ex.tiempo(r, m.sel), sin = !elegido && ex.nada && !(ex.solo && Number.isFinite(t)); // con las dos: `nada`, si todavía no tiene momento
            filas.push({
                t: sin || !Number.isFinite(t) ? Infinity : t,
                html: fila(ex.rotulo, sin ? `<small>${esc(ex.nada)}</small>` : `${seg(t)}${elegido || !ex.solo ? '' : `<small class="abajo">${esc(ex.solo(r, m.sel))}</small>`}${ex.nota ? `<small class="abajo">${esc(typeof ex.nota === 'function' ? ex.nota(r) : ex.nota)}</small>` : ''}`,
                    `${suEntrada(ex, r)}${elegido && ex.volver ? `<button class="ronda-texto" data-extra="${ex.que}:solo">${esc(ex.volver)}</button>` : ''}<button class="ronda-chico" data-extra="${ex.que}:aca" title="${esc(ex.aca)}">${sin ? esc(ex.aca) : 'Poner acá'}${ex.que === 'aparece' ? ' <kbd>A</kbd>' : ''}</button>`)
            });
        } else if (ex.que === 'aparece') {
            filas.push({ t: a.momento - 0.001, html: fila(ex.rotulo, `<small>${esc(ex.primero ?? 'al final de la presentación')}</small>`, '') });
        }
    }
    const suClave = juego.nombres?.de?.(r, a), suyo = suClave && juego.nombres.lista(r).find((x) => x.clave === suClave);
    if (suyo) html += `<label class="ronda-quien"><span>Cómo sale su nombre</span>${campoNombre(suyo)}</label>`;
    if (juego.quien) html += `<label class="ronda-quien"><span>¿A quién nombró?</span><select data-quien>${juego.quien(r).map((x) => { const i = r.aciertos.findIndex((y) => y.k === x.k); return `<option value="${x.k}"${x.k === a.k ? ' selected' : ''}>${esc(x.texto)}${i >= 0 && i !== m.sel ? ` (cambia con el ${i + 1}.º)` : ''}</option>`; }).join('')}</select></label>`;
    html += filas.sort((x, y) => x.t - y.t).map((x) => x.html).join('');
    html += '<p class="ronda-explica">Llevá el <em>cursor amarillo</em> al lugar y tocá «Poner acá», o arrastrá la raya en la onda.</p>';
    if (juego.sacaMarca && r.aciertos.length > 1) html += `<button class="ronda-texto rojo ronda-sacar-marca" data-accion="sacar-marca">${esc(juego.sacaMarca(r, a))}</button>`;
    caja.innerHTML = html;
    caja.onchange = (e) => {
        if (e.target.matches('[data-quien]')) cambiarQuien(Number(e.target.value));
        if (e.target.dataset.nombreDe !== undefined) ponerNombre(e.target.dataset.nombreDe, e.target.value);
    };
}
// Cómo sale el nombre de cada uno, para corregirlo en la ronda (juego.nombres). También en la pantalla de corte.
export const campoNombre = (x) => `<input type="text" data-nombre-de="${esc(x.clave)}" value="${esc(x.nombre)}" placeholder="${esc(x.entero || x.nombre)}" maxlength="26" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done" aria-label="Cómo sale el nombre de ${esc(x.entero || x.nombre)}">`;
export const htmlNombres = (juego, r) => `<div class="ronda-nombres">${juego.nombres.lista(r).map((x) => `<label>${campoNombre(x)}${x.de ? `<small>${esc(x.de)}</small>` : ''}</label>`).join('')}</div>
<p class="ronda-explica">Cambia en esta ronda; en la edición queda como estaba.</p>`;
export async function ponerNombre(clave, texto) {
    const r = m.ronda, N = juegoDe(r).nombres, cambios = m.armando ? null : N.poner(r, clave, texto.replace(/\s+/g, ' ').trim());
    const antes = N.lista(r).find((x) => x.clave === clave)?.nombre;
    if (!cambios || texto.trim() === antes) return pintarExtra();
    await pantalla.vestirRonda(cambios);
    if (m?.ronda === r) pintarAciertos();
}
// A quién nombró en la respuesta elegida (juego.quien). Si ese ya estaba en otra, se cambian de lugar: los momentos quedan donde están.
function cambiarQuien(k) {
    const r = m.ronda, a = r.aciertos[m.sel];
    if (!a || a.k === k || m.armando || !juegoDe(r).quien(r).some((x) => x.k === k)) return pintarDetalle();
    pantalla.parar();
    const otra = r.aciertos.find((x) => x.k === k);
    if (otra) otra.k = a.k;
    a.k = k;
    pantalla.guardarMarcas();
    pintarAciertos();
    dibujarTodo();
}

// Lo de toda la ronda (la pestaña «Ajustes»), en cajas que se abren.
export function pintarExtra() {
    pintarDetalle();
    const caja = document.getElementById('ronda-extra');
    if (!caja || !m) return;
    const juego = juegoDe(m.ronda);
    const r = m.ronda;
    m.abiertas ??= new Set([juego.flechas ? 'flechas' : juego.entrada ? 'entrada' : juego.final ? 'final' : juego.retoques ? 'retoques' : juego.transiciones ? 'transicion' : juego.encuadre ? 'encuadre' : 'aspecto']);
    const abierta = (id) => (m.abiertas.has(id) ? ' open' : '');
    let html = '';
    if (juego.transiciones) {
        // Cómo se pasa de una gráfica a la otra (falta): se elige y se ve en el tablero, en el próximo cambio.
        const ya = juego.transiciones.de(r), T = juego.transiciones.lista;
        html += `<details class="ronda-caja" data-caja="transicion"${abierta('transicion')}><summary><b>Transición entre jugadores</b><small>${esc(T.find((x) => x.id === ya)?.texto ?? '')}</small></summary>
<p class="ronda-explica">Cómo se pasa de un jugador al siguiente (y al final). Al elegir una, el tablero va al próximo cambio: tocá el botón verde para verla.</p>
<div class="ronda-opciones">${T.map((x) => `<button class="ronda-opcion${x.id === ya ? ' activo' : ''}" data-transicion="${x.id}">${esc(x.texto)}</button>`).join('')}</div>
</details>`;
    }
    if (juego.aspecto) {
        // Lo que se cambió después de grabar, para esta ronda (PF, 22/12/2026: «sumalo a todos los juegos»): lo de la edición
        // o, en los que no tienen (con `datos`), lo de la app.
        const deLaApp = juego.aspecto.datos;
        html += `<details class="ronda-caja" data-caja="aspecto"${abierta('aspecto')}><summary><b>${deLaApp ? 'Traer lo que cambió' : 'Cambios de la edición'}</b><small>${deLaApp ? 'después de grabar' : 'después de grabar esta ronda'}</small></summary>
<p class="ronda-explica">${esc(juego.aspecto.trae)}</p>
<div class="ronda-botones"><button class="ronda-chico" data-traer-aspecto>${deLaApp ? 'Traer lo que cambió' : 'Traer lo que cambié en la edición'}</button></div>
</details>`;
    }
    if (juego.nombres) html += `<details class="ronda-caja" data-caja="nombres"${abierta('nombres')}><summary><b>Los nombres</b><small>cómo salen</small></summary>${htmlNombres(juego, r)}</details>`;
    if (juego.flechas) {
        // La flecha de «Mano a mano»: la misma siempre o la del que gana.
        const segun = r.flechas === 'propias';
        const una = (id, nombre) => `<button type="button" class="duelos-una-flecha" data-flechas-ronda="una" data-flecha-de="${esc(id)}" title="Cambiar sus colores"><canvas width="96" height="96" aria-hidden="true"></canvas><span>${esc(nombre)}</span></button>`;
        html += `<details class="ronda-caja" data-caja="flechas"${abierta('flechas')}><summary><b>La flecha</b><small>${segun ? 'según quién gana' : 'la misma siempre'}</small></summary>
<div class="ronda-opciones ronda-flechas-modo"><button class="ronda-opcion${segun ? '' : ' activo'}" data-flechas-ronda="iguales">La misma siempre</button><button class="ronda-opcion${segun ? ' activo' : ''}" data-flechas-ronda="propias">Según quién gana</button></div>
<p class="ronda-explica">${segun ? 'Cada vez que alguien gana sale su flecha, con los colores de su país o de su gráfica.' : 'Sale siempre la misma.'} Tocá una para ponerle los colores de una bandera o un equipo. Las marcas no se tocan.</p>
<div class="duelos-flechas">${una('', segun ? 'Presentación' : 'La flecha')}${segun ? r.jugadores.map((j) => una(j.id, j.nombre)).join('') : ''}</div>
${segun && r.jugadores.some((j) => j.flecha) ? '<button class="ronda-texto" data-flechas-ronda="suyas">Volver todas a las de su país o su gráfica</button>' : ''}
</details>`;
    }
    if (juego.entrada) {
        const F = juego.entrada, ya = F.de(r), nota = F.nota?.(r);
        html += `<details class="ronda-caja" data-caja="entrada"${abierta('entrada')}><summary><b>${esc(F.titulo)}</b><small>${esc(F.lista.find((x) => x.id === ya)?.texto.toLowerCase() ?? '')}</small></summary>
<div class="ronda-opciones ronda-entrada">${F.lista.map((x) => `<button class="ronda-opcion${x.id === ya ? ' activo' : ''}" data-entrada="${x.id}">${esc(x.texto)}</button>`).join('')}</div>${nota ? `
<p class="ronda-explica">${esc(nota)}</p>` : ''}
</details>`;
    }
    if (juego.final) {
        // Cómo queda al final («Calificá del 1 al 10»: ordenados o como salieron).
        const F = juego.final, ya = F.de(r);
        html += `<details class="ronda-caja" data-caja="final"${abierta('final')}><summary><b>${esc(F.titulo)}</b><small>${esc(F.lista.find((x) => x.id === ya)?.texto.toLowerCase() ?? '')}</small></summary>
<div class="ronda-opciones${F.lista.length === 2 ? ' ronda-entrada' : ''}">${F.lista.map((x) => `<button class="ronda-opcion${x.id === ya ? ' activo' : ''}" data-final="${x.id}">${esc(x.texto)}</button>`).join('')}</div>${F.mas ? `
<div class="ronda-opciones ronda-final-mas"><button class="ronda-opcion${F.mas.de(r) ? ' activo' : ''}" data-final-mas aria-pressed="${F.mas.de(r)}">${esc(F.mas.texto)}</button></div>` : ''}
</details>`;
    }
    if (juego.retoques) {
        // Lo que se cambia a ojo (el título de «¿Quién es más grande?»).
        const R = juego.retoques, ya = R.opciones.de(r), T = R.opciones.lista.find(([k]) => k === ya)?.[1] ?? '';
        html += `<details class="ronda-caja" data-caja="retoques"${abierta('retoques')}><summary><b>${esc(R.titulo)}</b><small>${esc(T.toLowerCase())}</small></summary>
<div class="ronda-opciones">${R.opciones.lista.map(([k, t]) => `<button class="ronda-opcion${k === ya ? ' activo' : ''}" data-retoque="${k}">${esc(t)}</button>`).join('')}</div>
${R.barras(r).map((b) => `<label class="cam-barra"><span>${b.rotulo} <b data-dice="${b.campo}">${b.dice(valorRetoque(r, b))}</b></span><input type="range" data-retoque-barra="${b.campo}" min="${b.min}" max="${b.max}" step="${b.paso}" value="${valorRetoque(r, b)}"></label>`).join('')}
</details>`;
    }
    if (juego.encuadre) {
        // Un juego puede traer su escala de entrada (en ¿Se va o se queda?, 80 %) y una recomendación.
        const normal = Math.round((juego.encuadre.normal?.escala ?? DE_ENTRADA[r.juego] ?? 1) * 100);
        const k = Math.round((Number(r.escala) || (juego.encuadre.normal?.escala ?? 1)) * 100), y = Math.round(Number(r.posY) || 0);
        html += `<details class="ronda-caja" data-caja="encuadre"${abierta('encuadre')}><summary><b>Tamaño y lugar de la gráfica</b><small>${k === normal && y === 0 ? `como viene${normal !== 100 ? ` (${normal} %)` : ''}` : `escala ${k} % · posición Y ${y}`}</small></summary>
<p class="ronda-explica">Escribí acá lo que pondrías en CapCut (Escala y Posición Y) y en CapCut dejá la gráfica en 100 % y 0: así ${juego.encuadre.normal || juego.presentacion?.caras ? 'las caras entran desde el borde de la pantalla y no aparecen cortadas' : 'los escudos entran desde el borde de la pantalla y no aparecen cortados'}.${juego.encuadre.recomendado ? ` <b>${esc(juego.encuadre.recomendado)}</b>` : ''}</p>
<div class="ronda-fila"><label class="ronda-etq" for="campo-escala">Escala</label><input class="ronda-campo" id="campo-escala" type="number" step="1" min="${juego.encuadre.escala.min * 100}" max="${juego.encuadre.escala.max * 100}" value="${k}" data-campo="escala"><span class="ronda-unidad">%</span></div>
<div class="ronda-fila"><label class="ronda-etq" for="campo-posy">Posición Y</label><input class="ronda-campo" id="campo-posy" type="number" step="1" min="${juego.encuadre.posY.min}" max="${juego.encuadre.posY.max}" value="${y}" data-campo="posY"><span class="ronda-unidad">más es más arriba</span></div>
${juego.filas ? (() => {
    const G = { fila: juego.filas.de(r) };
    return `<div class="ronda-fila"><label class="ronda-etq" for="campo-filas">Filas</label><input class="ronda-campo" id="campo-filas" type="number" step="1" min="0" max="6" value="${Number.isInteger(r.filas) ? r.filas : 0}" data-campo="filas"><span class="ronda-unidad">0 es automático · hoy: ${G.fila.join(' + ')}</span></div>`;
})() : ''}
${k !== normal || y !== 0 ? `<button class="ronda-texto" data-campo-cero="encuadre">Volver a como viene (${normal} % y 0)</button>` : ''}
</details>`;
    }
    if (juego.carteles) {
        // El cartel LED de MAPAFUT.COM (Adivina la formación, PF, 20/12/2026): cada vez que sale y cuándo se va.
        const veces = r.carteles ?? [];
        const seg = (x) => (Number.isFinite(x) ? (Math.round(x * 10) / 10).toFixed(1) : '');
        const punta = (i, cual, rotulo, valor, mas = '') => `<div class="ronda-momento"><span>${rotulo}</span><b><input class="ronda-campo" type="number" step="0.1" min="0" value="${seg(valor)}" placeholder="${veces[i + 1] ? 'sigue' : 'al final'}" data-campo="cartel:${i}:${cual}" aria-label="${rotulo} (segundos)"> ${Number.isFinite(valor) ? 's' : ''}</b><div>${mas}<button class="ronda-chico" data-cartel-aca="${i}:${cual}">Poner acá</button></div></div>`;
        html += `<details class="ronda-caja" data-caja="carteles"${abierta('carteles')}><summary><b>Cartel LED de MapaFut</b><small>${veces.length ? `sale ${veces.length} ${veces.length === 1 ? 'vez' : 'veces'}` : 'no sale'}</small></summary>
<p class="ronda-explica">El de MAPAFUT.COM, al pie de la cancha. Llevá el <em>cursor amarillo</em> adonde querés que salga y tocá el botón; después, adonde querés que se vaya, y lo tocás de nuevo. Puede salir las veces que quieras; si no marcás cuándo se va, queda hasta el final. En la compu, también se corre arrastrando las puntas en la onda.</p>
${botonLed}
${veces.map((x, i) => `<div class="cartel-vez"><p><b>${veces.length > 1 ? `${i + 1}.ª vez` : 'Una vez'}</b><button class="ronda-texto rojo" data-cartel-sacar="${i}">Sacar</button></p>
${punta(i, 'desde', 'Sale', x.desde)}${punta(i, 'hasta', 'Se va', x.hasta, Number.isFinite(x.hasta) && !veces[i + 1] ? `<button class="ronda-texto" data-cartel-queda="${i}">Hasta el final</button>` : '')}</div>`).join('')}
</details>`;
    }
    if (juego.woosh) {
        const n = Number(r.woosh) || 0;
        html += `<details class="ronda-caja" data-caja="woosh"${abierta('woosh')}><summary><b>Woosh</b><small>${n === 0 ? 'normal' : `${Math.abs(n)} ${Math.abs(n) === 1 ? 'cuadro' : 'cuadros'} ${n > 0 ? 'después' : 'antes'}`}</small></summary>
<p class="ronda-explica">${juego.wooshExplica?.(r) ?? 'Normal: suena cuando ya se ve un tercio del escudo que entra.'} Si lo sentís temprano, sumale cuadros; si lo sentís tarde, restale.</p>
${juego.wooshOpcion ? `<label class="pres-sola"><input type="checkbox" data-campo="${juego.wooshOpcion.campo}"${r[juego.wooshOpcion.campo] === true ? ' checked' : ''}> ${juego.wooshOpcion.texto}</label>` : ''}
<div class="ronda-fila"><label class="ronda-etq" for="campo-woosh">Correrlo</label><input class="ronda-campo" id="campo-woosh" type="number" step="1" min="${juego.woosh.min}" max="${juego.woosh.max}" value="${n}" data-campo="woosh"><span class="ronda-unidad">cuadros (más es más tarde)</span></div>
</details>`;
    }
    if (juego.tonos && juego.tonosCaja) {
        // Los colores de un formato que dice cuáles tiene (la pirámide).
        const t = juego.tonos(r), C = juego.tonosCaja;
        const aMano = C.campos.some(([k]) => r.tonos?.[k]);
        html += `<details class="ronda-caja" data-caja="tonos"${abierta('tonos')}><summary><b>${esc(C.titulo)}</b><small>${aMano ? C.aMano : C.solos}</small></summary>
<p class="ronda-explica">${esc(C.explica)}</p>
${C.campos.map(([k, rotulo]) => `<div class="ronda-fila"><label class="ronda-etq" for="campo-tono-${k}">${esc(rotulo)}</label><input class="ronda-color" id="campo-tono-${k}" type="color" value="${t[k].toLowerCase()}" data-campo="tono:${k}"></div>`).join('')}
${aMano ? `<button class="ronda-texto" data-campo-cero="tonos">${esc(C.cero)}</button>` : ''}
</details>`;
    } else if (juego.tonos) {
        const t = juego.tonos(r);
        const aMano = !!(r.tonos?.barra || r.tonos?.circulo);
        html += `<details class="ronda-caja" data-caja="tonos"${abierta('tonos')}><summary><b>Colores de la barra</b><small>${aMano ? 'elegidos a mano' : 'los de la placa'}</small></summary>
<p class="ronda-explica">La barra y el círculo con el escudo del equipo. Salen de la placa; si querés otros, elegilos acá.</p>
<div class="ronda-fila"><label class="ronda-etq" for="campo-tono-barra">Barra</label><input class="ronda-color" id="campo-tono-barra" type="color" value="${t.barra.toLowerCase()}" data-campo="tonoBarra"></div>
<div class="ronda-fila"><label class="ronda-etq" for="campo-tono-circulo">Círculo</label><input class="ronda-color" id="campo-tono-circulo" type="color" value="${t.circulo.toLowerCase()}" data-campo="tonoCirculo"></div>
${aMano ? '<button class="ronda-texto" data-campo-cero="tonos">Volver a los de la placa</button>' : ''}
</details>`;
    }
    caja.innerHTML = html;
    if (juego.flechas) for (const b of caja.querySelectorAll('[data-flecha-de]')) pintarMuestraFlecha(b.querySelector('canvas'), juego.flechas.de(r, b.dataset.flechaDe || null));
    pantalla.pintarPresentacion();
}
