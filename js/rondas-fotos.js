// Rondas: las caritas de las respuestas, las fotos (en los juegos que las usan) y correr la foto.
// Es una parte de la pantalla de Rondas (js/rondas-pantalla.js), que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la
// base (js/rondas-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { cambiarRonda, guardarFoto, borrarFoto, fotosQueEmpiezan } from './rondas.js';
import { juegoDe } from './juegos-ronda.js';
import { esc, m, olvidarPasos, conEfectosAlEscuchar, iconoParlante, pantalla } from './rondas-base.js';
import { dibujarTodo, pintarAciertos } from './rondas-vista.js';
import { cartelAviso } from './cartel.js';

// ---------- Las caritas de las respuestas ----------
// Cada respuesta con su cara o su escudo (juego.mini), achicados una sola vez a 96 px: en la lista y arriba de la onda.

// ---------- Las fotos (en los juegos que las usan, como la carrera) ----------
// Cada jugador de la tanda, con su foto o sin. La que se pone queda en la ronda y en el celular, para ese jugador:
// la próxima vez sale en el juego.
export function pintarFotos() {
    const caja = document.getElementById('ronda-fotos');
    if (!caja || !m) return;
    const r = m.ronda;
    const f = juegoDe(r).fotos;
    if (!(typeof f === 'function' ? f(r) : f)) {
        caja.innerHTML = '';
        return;
    }
    // Los juegos con una foto por cada uno de la tanda arman su lista (fotosHtml, en js/juegos-ronda.js).
    const propias = juegoDe(r).fotosHtml?.(r, esc);
    if (propias != null) {
        caja.innerHTML = propias;
        return;
    }
    const mover = juegoDe(r).moverFoto;
    caja.innerHTML = `<p class="rotulo" style="margin: 6px 0 2px">Fotos</p>
${r.carreras.map((cc, k) => `<div class="ronda-foto">
  <span class="ronda-foto-cara">${cc.foto ? `<img src="${cc.foto}" alt="">` : '?'}</span>
  <span class="ronda-foto-nombre">${esc(cc.nombre)}</span>
  ${mover && cc.foto ? `<button class="ronda-chico${m.moverK === k ? ' fuerte' : ''}" data-abrir-mover="${k}" aria-pressed="${m.moverK === k}">Mover</button>` : ''}
  <button class="ronda-chico" data-foto="${k}">${cc.foto ? 'Cambiar' : 'Poner foto'}</button>
  ${cc.foto ? `<button class="ronda-texto rojo" data-sacar-foto="${k}">Sacar</button>` : ''}
</div>${mover && cc.foto && m.moverK === k ? `<div class="ronda-mover">${mover.html(k, r)}</div>` : ''}`).join('')}
<p class="ronda-nota">${esc(juegoDe(r).notaFotos ?? 'La foto queda guardada en este celular para ese jugador: la próxima vez ya sale en el juego, negra hasta que el hincha acierta.')}</p>`;
}

// La foto, achicada a 700 px como mucho (PNG si trae transparencia; si no, JPG).
function achicarFoto(archivo) {
    return new Promise((ok, mal) => {
        const url = URL.createObjectURL(archivo);
        const im = new Image();
        im.onload = () => {
            const e = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)); // las de PF vienen en 3375: hasta 1400, lo que pide el 4K
            const c = document.createElement('canvas');
            c.width = Math.round(im.naturalWidth * e);
            c.height = Math.round(im.naturalHeight * e);
            const cc = c.getContext('2d');
            cc.imageSmoothingQuality = 'high';
            cc.drawImage(im, 0, 0, c.width, c.height);
            URL.revokeObjectURL(url);
            const png = /png|webp|gif/i.test(archivo.type);
            ok(c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.9));
        };
        im.onerror = () => {
            URL.revokeObjectURL(url);
            mal(new Error('No se pudo abrir esa imagen.'));
        };
        im.src = url;
    });
}

// ---------- Correr la foto (PF, 17/12/2026), en los juegos que lo dejan (juegoDe(r).moverFoto) ----------
// «Mover» abre las flechas de esa foto (y otra vez, las cierra): el cursor va a ese jugador y la foto se marca en el
// tablero. Con las flechas abiertas, las del teclado corren la foto (con Shift, de a 10) en vez del cursor.
export function abrirMoverFoto(k) {
    const r = m.ronda, mover = juegoDe(r).moverFoto;
    if (!mover) return;
    m.moverK = m.moverK === k ? null : k;
    if (m.moverK !== null) {
        if (m.modo) pantalla.parar();
        m.t = mover.momento(r, k);
    }
    pintarFotos();
    dibujarTodo();
}
let guardarMoverReloj = 0;
// dz: más grande (1) o más chica (-1), de a 10 %; tam: un tamaño fijo (1, el «100 %»). Centrar deja el tamaño.
export function moverFotoRonda(k, dx, dy, { centrar = false, dz = 0, tam = null } = {}) {
    const r = m.ronda, mover = juegoDe(r).moverFoto, cc = r.carreras?.[k];
    if (!mover || !cc?.foto) return;
    const z0 = cc.mover?.z ?? 1;
    const z = tam ?? Math.round((z0 + dz * 0.1) * 100) / 100;
    const nuevo = mover.dentro(cc, centrar ? { x: 0, y: 0, z } : { x: (cc.mover?.x ?? 0) + dx, y: (cc.mover?.y ?? 0) + dy, z });
    cc.mover = nuevo.x || nuevo.y || (nuevo.z && nuevo.z !== 1) ? nuevo : null;
    const cambioTam = (cc.mover?.z ?? 1) !== z0;
    m.video = null;
    m.efectos = null;
    if (m.moverK !== k) {
        m.moverK = k;
        m.t = mover.momento(r, k);
        pintarFotos();
    } else if (cambioTam) pintarFotos(); // el «%» del tamaño
    dibujarTodo();
    // Se guarda un ratito después de la última flecha (así no se escribe en cada toque).
    clearTimeout(guardarMoverReloj);
    const id = m.id;
    guardarMoverReloj = setTimeout(() => {
        cambiarRonda(id, { carreras: r.carreras, peso: undefined }).catch(() => {});
        Promise.resolve(mover.guardar(r, cc)).catch(() => {});
        if (m?.id === id) pantalla.pintarSalida();
    }, 300);
}

// `deshacer`: vuelve a poner la que se sacó (con «Deshacer»): en los juegos que guardan la foto a su manera
// (juegoDe(r).guardarFoto, como «¿Qué equipo falta?», que la deja en la edición), no se vuelve a guardar.
export async function ponerFoto(k, foto, { deshacer = false } = {}) {
    const r = m.ronda;
    if (juegoDe(r).fotosDeItems) return ponerFotoJugador(k, foto);
    const cc = r.carreras[k];
    const J = juegoDe(r);
    cc.foto = foto;
    if (J.moverFoto && foto && !deshacer) cc.mover = null; // una foto nueva arranca en el medio
    if (!foto && m.moverK === k) m.moverK = null;
    m.video = null;
    m.efectos = null;
    await cambiarRonda(m.id, { carreras: r.carreras, peso: undefined }).catch(() => {});
    if (J.guardarFoto) {
        if (foto && !deshacer) await Promise.resolve(J.guardarFoto(r, cc, foto)).catch(() => {});
    } else {
        const clave = `${r.slug}:${cc.id}`;
        await (foto ? guardarFoto(clave, foto) : borrarFoto(clave)).catch(() => {});
    }
    await juegoDe(r).preparar(r);
    pintarFotos();
    pantalla.pintarSalida();
    dibujarTodo();
}

// Leyenda, Ídolo, Crack: la foto reemplaza a la que había (o al círculo con el nombre) en el juego y en la
// presentación, y queda en el celular para ese jugador (con su nombre y en el mismo lugar de la lista).
async function ponerFotoJugador(k, foto) {
    const r = m.ronda;
    const it = r.items[k];
    if (!it || !foto) return;
    // Si el juego tiene más de una gráfica por cada uno (la grilla: la del SÍ y los jugadores de más), cuál es esta: va en src<n> y,
    // guardada, en foto<n>. Si no, es la foto de siempre.
    const otra = juegoDe(r).otraGrafica?.(m.fotoCual) ?? null;
    if (otra) {
        it[`src${otra}`] = foto;
    } else {
        const viejo = it.src;
        it.src = foto;
        delete it.sinFoto;
        r.presentacion = (r.presentacion ?? []).map((x) => (x === viejo ? foto : x));
    }
    m.video = null;
    m.efectos = null;
    await cambiarRonda(m.id, { items: r.items, presentacion: r.presentacion, peso: undefined }).catch(() => {});
    olvidarPasos();
    if (it.clave) {
        // Lo que había en el celular para ese jugador, con la foto nueva (en la grilla, las dos gráficas).
        const antes = (await fotosQueEmpiezan(it.clave)).find((x) => x.clave === it.clave) ?? {};
        const { clave: _c, foto: f1, ...resto } = antes;
        const nueva = otra ? f1 ?? it.src : foto;
        const extra = { ...resto, nombre: it.nombre, fecha: antes.fecha ?? Date.now() };
        if (otra) extra[`foto${otra}`] = foto;
        else delete extra.sinFoto;
        await guardarFoto(it.clave, nueva, extra).catch(() => {});
    }
    await juegoDe(r).preparar(r);
    pintarFotos();
    pantalla.pintarPresentacion();
    pantalla.pintarSalida();
    dibujarTodo();
}

// «Mejor o peor»: ponerles o sacarles el nombre a todas las gráficas de la ronda.
export async function nombresAbajo(si) {
    const r = m.ronda;
    await (await import('./armar-grafica.js')).ponerNombresEnRonda(r, si);
    if (m?.ronda !== r) return;
    m.video = null;
    m.efectos = null;
    await cambiarRonda(m.id, { items: r.items, propio: r.propio, peso: undefined }).catch(() => {});
    olvidarPasos();
    await juegoDe(r).preparar(r);
    pintarFotos();
    pantalla.pintarSalida();
    dibujarTodo();
}
async function sumarArriba(foto, nombre) {
    const r = m.ronda;
    r.items.push({ id: `arriba-${Date.now().toString(36)}`, nombre, src: foto });
    const antes = r.aciertos[r.aciertos.length - 1]?.momento ?? 0;
    const t = Math.round(Math.max(m.t ?? 0, antes + 0.15) * 60) / 60;
    r.aciertos.push({ i: r.items.length - 1, cat: 0, toque: t, momento: t, movido: true });
    m.sel = r.aciertos.length - 1;
    m.ventana = null;
    m.video = null;
    m.efectos = null;
    await cambiarRonda(m.id, { items: r.items, aciertos: r.aciertos, peso: undefined }).catch(() => {});
    olvidarPasos();
    await juegoDe(r).preparar(r);
    pintarFotos();
    pintarAciertos();
    pantalla.pintarSalida();
    dibujarTodo();
}

export async function elegirFoto(e) {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (!archivo || !m || m.fotoK === undefined) return;
    if (m.fotoK === 'arriba') {
        try {
            await sumarArriba(await achicarFoto(archivo), archivo.name.replace(/\.[^.]+$/, '').trim() || 'Arriba');
        } catch (error) {
            cartelAviso(error?.message || 'No se pudo poner esa gráfica.');
        }
        return;
    }
    try {
        const r = m.ronda, k = m.fotoK, it = juegoDe(r).armaGrafica?.(r) ? r.items[k] : null;
        if (it?.clave) {
            // «Mejor o peor»: la foto se arma como en el paso 1, con su aro y el nombre abajo (js/armar-grafica.js).
            const { guardarSubida } = await import('./armar-grafica.js'), suya = async () => (await fotosQueEmpiezan(it.clave)).find((x) => x.clave === it.clave);
            await guardarSubida(archivo, { nombre: it.nombre, ya: { ...((await suya()) ?? { clave: it.clave }), nombre: it.nombre, placa: it.placa, sinFoto: it.sinFoto } });
            const x = await suya();
            if (m?.ronda !== r) return;
            it.placa = x.placa;
            return await ponerFoto(k, x.foto);
        }
        await ponerFoto(m.fotoK, await (juegoDe(m.ronda).achicarFoto ?? achicarFoto)(archivo));
    } catch (error) {
        m.error = error?.message || 'No se pudo poner esa foto.';
        pantalla.pintarSalida();
    }
}

export function pintarEfectos() {
    const b = document.getElementById('ronda-efectos');
    if (!b) return;
    const si = conEfectosAlEscuchar();
    b.innerHTML = `${iconoParlante(si)}${si ? 'Efectos' : 'Sin efectos'}`;
    b.classList.toggle('apagado', !si);
    b.setAttribute('aria-pressed', String(!si));
}
