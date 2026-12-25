// Rondas: la presentación (en los formatos de categorías).
// Es una parte de la pantalla de Rondas (js/rondas-pantalla.js), que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la
// base (js/rondas-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { cambiarRonda } from './rondas.js';
import { juegoDe } from './juegos-ronda.js';
import { cuadrosDeRonda } from './cuadros.js';
import { esc, iconoPlay, iconoPausa, seg, m, duracionDeRonda, anotar, guardarEncuadreUsado, pantalla } from './rondas-base.js';
import { reproducir, parar } from './rondas-escuchar.js';
import { dibujarTodo, pintarExtra } from './rondas-vista.js';

// ---------- 1 · La presentación (en los formatos de categorías) ----------
// Los escudos que pasan antes del primer club, en fila y en orden: se sacan con la cruz, se suman de los clubes del
// juego que no están, y se ve cómo queda con «Ver la presentación». Arranca en un segundo del video que se elige (o
// sola: termina 1 s antes de la primera respuesta). Los que no entran en el tiempo se ven apagados.
// Los que pueden pasar ({ src: su clave, img, nombre }) y la lista que pasa: en categorías, los escudos (r.items y
// r.presentacion); un juego puede dar los suyos (juego.presentacion.items y .lista: en ¿Se va o se queda?, los
// jugadores, por su id, y sin lista elegida pasan los que el juego pone solo).
const itemsDePres = (juego, r) => juego.presentacion.items?.(r) ?? (r.items ?? []).map((it) => ({ src: it.src, img: it.src, nombre: it.nombre }));
const listaDePres = (juego, r) => juego.presentacion.lista?.(r) ?? r.presentacion ?? [];
// En qué cuadros se cuentan los tiempos de la gráfica: los del video de la cámara, o a mano (js/cuadros.js).
const htmlCuadros = (juego, r) => (juego.cuadros ? `<div class="ronda-fila pres-cuadros"><span class="ronda-etq">Tiempos a</span>${[[30, 'Como CapCut con un video a 30: cada gráfica de la presentación dura un segundo, si entran todas'], [60, 'Como CapCut con un video a 60: cada gráfica de la presentación dura medio segundo']].map(([n, que]) => `<button class="ronda-chico${cuadrosDeRonda(r) === n ? ' activo' : ''}" data-pres="c${n}" aria-pressed="${cuadrosDeRonda(r) === n}" title="${que}">${n} cuadros</button>`).join('')}</div>` : '');
export function pintarPresentacion() {
    const caja = document.getElementById('ronda-pres');
    if (!caja || !m) return;
    const r = m.ronda;
    const juego = juegoDe(r);
    if (!juego.presentacion) {
        caja.innerHTML = '';
        return;
    }
    const lista = listaDePres(juego, r);
    const items = itemsDePres(juego, r);
    const imgDe = (src) => items.find((it) => it.src === src)?.img ?? src;
    const cara = juego.presentacion.caras ? ' cara' : '';
    const [pasan] = juego.presentacion.pasan(r);
    const desde = juego.presentacion.desde(r);
    const llega = juego.presentacion.llega(r);
    const sola = r.desde == null;
    const nombreDe = (src) => items.find((it) => it.src === src)?.nombre ?? decodeURI(src.split('/').pop().replace(/\.\w+$/, ''));
    const todos = !!juego.presentacion.todos; // en la grilla pueden pasar todos: el primero no entra último
    const primero = todos ? null : juego.presentacion.primero ? juego.presentacion.primero(r) : items[0];
    // Los que entran al final y se quedan: uno, o los dos del primer duelo en «Mano a mano» (primero da una lista).
    const quedan = [].concat(primero ?? []).filter(Boolean);
    const explica = juego.presentacion.explica; // un juego puede contar su presentación a su manera
    const libres = (todos || juego.presentacion.primero ? items : items.slice(1)).filter((it) => !lista.includes(it.src));
    const viendo = m.modo === 'previa' && m.verPres;
    caja.innerHTML = `<section class="ronda-caja">
  ${!lista.length ? `<p class="ronda-explica">Sin presentación: ${explica ? esc(explica.sin) : todos ? 'la grilla está desde el principio y el primero crece cuando lo preguntan' : 'el primero aparece solo, sin que pase nadie antes'}.</p>
  <div class="ronda-botones">
    <button class="ronda-chico fuerte" data-pres="todas">Poner la presentación (todos)</button>
    <button class="ronda-chico" data-pres="sumar"${libres.length ? '' : ' disabled'}>+ Sumar uno</button>
  </div>
  ${m.sumandoPres && libres.length ? `<div class="pres-elegir"><span>Tocá el que querés sumar:</span><div class="pres-fila">${libres.map((it) => `<button class="pres-escudo${cara}" data-pres-sumar="${esc(it.src)}" title="${esc(it.nombre)}"><img src="${esc(it.img)}" alt=""></button>`).join('')}</div></div>` : ''}
  ${htmlCuadros(juego, r)}
</section>` : `<p class="ronda-explica">${explica ? esc(explica.con(quedan)) : todos ? 'Pasan rápido antes de arrancar, con la grilla atrás.' : `Pasan rápido antes de arrancar. Al final queda ${esc(primero?.nombre ?? 'el primero')}.`} Tocá una cara para moverla.</p>
  <div class="pres-fila pres-orden${juego.presentacion.pares ? ' pares' : ''}">${lista.map((src, k) => `<span class="pres-escudo${cara}${k < pasan ? '' : ' fuera'}${m.presElegido === k ? ' elegido' : ''}" data-pres-elegir="${k}" draggable="true" title="${esc(nombreDe(src))}${k < pasan ? '' : ': no entra en el tiempo'} · tocalo para moverlo (o arrastralo)"><img src="${esc(imgDe(src))}" alt=""><button class="pres-quitar" data-pres-quitar="${k}" aria-label="Sacar ${esc(nombreDe(src))}">×</button></span>`).join('')}${quedan.map((q) => `<span class="pres-escudo primero${cara}" title="${esc(q.nombre)}: entra último y se queda"><img src="${esc(q.img ?? q.src)}" alt=""><small>queda</small></span>`).join('')}</div>
  ${m.presElegido != null && lista[m.presElegido] ? `<div class="ronda-botones pres-mover"><span>${esc(nombreDe(lista[m.presElegido]))}:</span><button class="ronda-chico" data-pres="antes"${m.presElegido > 0 ? '' : ' disabled'}>◀ Antes</button><button class="ronda-chico" data-pres="despues"${m.presElegido < lista.length - 1 ? '' : ' disabled'}>Después ▶</button><button class="ronda-chico" data-pres="primero"${m.presElegido > 0 ? '' : ' disabled'}>Primero</button></div>` : ''}
  ${pasan < lista.length ? `<p class="ronda-explica aviso">Pasan ${pasan} de ${lista.length}: los apagados no llegan. Para que pasen todos, hacé que empiece antes.</p>` : ''}
  <div class="ronda-botones">
    <button class="ronda-chico fuerte" data-pres="ver">${viendo ? `${iconoPausa}Parar` : `${iconoPlay}Ver la presentación`}</button>
    <button class="ronda-chico" data-pres="sumar"${libres.length ? '' : ' disabled'}>+ Sumar</button>
    <button class="ronda-chico" data-pres="mezclar"${lista.length > 1 ? '' : ' disabled'}>Mezclar</button>
    <button class="ronda-texto" data-pres="ninguna">Sin presentación</button>
  </div>
  ${m.sumandoPres && libres.length ? `<div class="pres-elegir"><span>Tocá el que querés sumar (va al final):</span><div class="pres-fila">${libres.map((it) => `<button class="pres-escudo${cara}" data-pres-sumar="${esc(it.src)}" title="${esc(it.nombre)}"><img src="${esc(it.img)}" alt=""></button>`).join('')}</div></div>` : ''}
  <div class="ronda-fila pres-empieza"><label class="ronda-etq" for="campo-desde">Empieza</label><input class="ronda-campo" id="campo-desde" type="number" step="0.1" min="0" value="${Math.round(desde * 10) / 10}" data-campo="desde"><span class="ronda-unidad">s · dura ${seg(Math.max(0, llega - desde))}</span><button class="ronda-chico" data-pres="cursor" title="Que empiece donde está el cursor amarillo">Poner acá</button></div>
  ${htmlCuadros(juego, r)}
  <label class="pres-sola"><input type="checkbox" data-campo="sola"${sola ? ' checked' : ''}> Ubicarla sola, justo antes de la primera respuesta</label>
</section>`}`;
    arrastrarPresentacion(caja);
}

// Arrastrar una cara (o un escudo) a otro lugar de la fila, en la compu.
function arrastrarPresentacion(caja) {
    let desde = null;
    for (const el of caja.querySelectorAll('[data-pres-elegir]')) {
        el.addEventListener('dragstart', (e) => {
            desde = Number(el.dataset.presElegir);
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', String(desde));
        });
        el.addEventListener('dragover', (e) => {
            if (desde === null) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
        });
        el.addEventListener('drop', (e) => {
            e.preventDefault();
            const hasta = Number(el.dataset.presElegir);
            if (desde !== null && hasta !== desde) tocarPresentacion('mover', desde, null, hasta);
            desde = null;
        });
        el.addEventListener('dragend', () => (desde = null));
    }
}

export function tocarPresentacion(que, k, src, hasta) {
    const r = m.ronda;
    const juego = juegoDe(r);
    if (que === 'ver') {
        if (m.modo === 'previa' && m.verPres) return parar();
        const desde = juego.presentacion.desde(r);
        const hasta = Math.min(duracionDeRonda(r), juego.presentacion.llega(r) + 0.8);
        reproducir(Math.max(0, desde - 0.4), hasta, { modo: 'previa', efectos: true });
        m.verPres = true;
        return pintarPresentacion();
    }
    if (que === 'sumar') {
        m.sumandoPres = !m.sumandoPres;
        return pintarPresentacion();
    }
    if (que === 'elegir') {
        m.presElegido = m.presElegido === k ? null : k;
        return pintarPresentacion();
    }
    if (que === 'cursor') return ponerCampo('desde', m.t);
    parar();
    if (que === 'c30' || que === 'c60') {
        r.cuadros = Number(que.slice(1));
        m.video = null;
        m.efectos = null;
        pantalla.pintarSalida();
        cambiarRonda(m.id, { cuadros: r.cuadros }).catch(() => {});
        anotar();
        pintarExtra();
        return dibujarTodo();
    }
    const lista = [...listaDePres(juego, r)];
    const items = itemsDePres(juego, r);
    const puedenPasar = juego.presentacion.todos || juego.presentacion.primero ? items : items.slice(1);
    const pasanAntes = juego.presentacion.pasan(r)[0];
    const pasar = (de, a) => {
        if (de < 0 || de >= lista.length || a < 0 || a >= lista.length || de === a) return false;
        lista.splice(a, 0, ...lista.splice(de, 1));
        return true;
    };
    if (que === 'quitar') {
        lista.splice(k, 1);
        m.presElegido = null;
    } else if (que === 'antes' || que === 'despues' || que === 'primero') {
        const de = m.presElegido;
        const a = que === 'primero' ? 0 : de + (que === 'antes' ? -1 : 1);
        if (de == null || !pasar(de, a)) return;
        m.presElegido = a;
    } else if (que === 'mover') {
        if (!pasar(k, hasta)) return;
        m.presElegido = hasta;
    } else if (que === 'ninguna') {
        lista.splice(0);
        r.desde = null;
        m.presElegido = null;
    } else if (que === 'todas') lista.splice(0, lista.length, ...puedenPasar.map((it) => it.src));
    else if (que === 'agregar' && src && !lista.includes(src)) lista.splice(pasanAntes, 0, src); // a la fila de los que pasan
    else if (que === 'mezclar') {
        for (let i = lista.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [lista[i], lista[j]] = [lista[j], lista[i]];
        }
    } else return;
    r.presentacion = lista;
    if (que === 'agregar' && !puedenPasar.some((it) => !lista.includes(it.src))) m.sumandoPres = false;
    // Si el que se sumó no entra en el tiempo, la presentación arranca antes, lo justo (no antes del principio): así
    // siempre se puede probar cómo queda con uno más, y si no gusta, se saca (PF, 15/12/2026).
    const cambios = { presentacion: lista, ...(que === 'ninguna' ? { desde: null } : {}) };
    if (que === 'agregar' && r.desde != null) {
        const [min] = juego.presentacion.limites(r);
        while (r.desde > min && juego.presentacion.pasan(r)[0] < pasanAntes + 1) r.desde = Math.max(min, Math.round((r.desde - 1 / 60) * 60) / 60);
        cambios.desde = r.desde;
    }
    m.video = null;
    m.efectos = null;
    pantalla.pintarSalida();
    cambiarRonda(m.id, cambios).catch(() => {});
    anotar();
    pintarExtra();
    dibujarTodo();
}

// Un número escrito en una de las cajas (presentación, tamaño, woosh).
export function ponerCampo(campo, texto) {
    if (campo?.startsWith('cartel:')) {
        const [, i, cual] = campo.split(':');
        const vacio = !String(texto).trim() && cual === 'hasta'; // sin cuándo se va: queda puesto
        const n = Number(String(texto).replace(',', '.'));
        const lista = (m.ronda.carteles ?? []).map((x) => ({ ...x }));
        if ((!vacio && (!String(texto).trim() || !Number.isFinite(n))) || !lista[i]) return pintarExtra();
        lista[i][cual] = vacio ? null : n;
        parar();
        return pantalla.ponerCarteles(lista, vacio ? null : n);
    }
    if (campo === 'tonoBarra' || campo === 'tonoCirculo') return pantalla.ponerTono(campo === 'tonoBarra' ? 'barra' : 'circulo', texto);
    if (campo?.startsWith('tono:')) return pantalla.ponerTono(campo.slice(5), texto);
    const juego = juegoDe(m.ronda);
    const n = Number(String(texto).replace(',', '.'));
    if (!Number.isFinite(n)) return pintarExtra();
    parar();
    const r = m.ronda;
    const entre = (x, min, max) => Math.max(min, Math.min(max, x));
    if (campo === 'desde' && juego.presentacion) {
        const [min, max] = juego.presentacion.limites(r);
        r.desde = Math.round(entre(n, min, max) * 100) / 100;
    } else if (campo === 'escala' && juego.encuadre) {
        r.escala = entre(Math.round(n) / 100, juego.encuadre.escala.min, juego.encuadre.escala.max);
    } else if (campo === 'posY' && juego.encuadre) {
        r.posY = entre(Math.round(n), juego.encuadre.posY.min, juego.encuadre.posY.max);
    } else if (campo === 'woosh' && juego.woosh) {
        r.woosh = entre(Math.round(n), juego.woosh.min, juego.woosh.max);
    } else if (campo === juego.wooshOpcion?.campo) {
        if (n) r[campo] = true;
        else delete r[campo];
    } else if (campo === 'filas' && juego.filas) {
        const f = entre(Math.round(n), 0, 6);
        if (f) r.filas = f;
        else delete r.filas;
    } else {
        return;
    }
    if (campo === 'escala' || campo === 'posY') guardarEncuadreUsado();
    m.video = null;
    m.efectos = null;
    pantalla.pintarSalida();
    cambiarRonda(m.id, { desde: r.desde ?? null, escala: r.escala, posY: r.posY, woosh: r.woosh, filas: r.filas, wooshCrece: r.wooshCrece }).catch(() => {});
    anotar();
    if (campo === 'desde') m.t = juego.presentacion.desde(r) + 0.4;
    pintarExtra();
    dibujarTodo();
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./rondas-base.js).
Object.assign(pantalla, { pintarPresentacion });
