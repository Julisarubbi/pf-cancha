// Deshacer y rehacer en las ediciones (PF, 29/12/2026: «cuando uno edita, ya sea en la ronda como en la edición, debería
// estar la opción de volver para atrás, de deshacer, y de rehacer»). Vale para todos los juegos con ediciones: ¿Qué equipo
// falta?, ¿Quién es?, Adivinar la transferencia, ¿Dónde jugaron juntos?, el pan y queso, el 11 ideal, el censo, Versus,
// Mano a mano, ¿Quién es más grande?, 5, 4, 3, 2, 1 y Calificá del 1 al 10. (La ronda tiene el suyo: js/rondas-deshacer.js.)
//
// Cómo anda: cada juego guarda sus ediciones con guardarEdicionesConPasos(clave, lista), que antes de guardar se queda
// con cómo estaba la edición que cambia. Solo cuenta lo que se cambia desde la pantalla de la edición (#/<juego>/<id>):
// si la edición cambia desde otra pantalla (jugando, cargando un video, en la foto de un jugador), sus pasos se olvidan,
// para que deshacer no se lleve puesto ese trabajo. Lo que se escribe seguido (un nombre, letra por letra; algo que se
// arrastra) es un solo paso. Lo que la pantalla acomoda sola al abrirse (antes de que se toque nada) no es un paso.
// Hasta 60 pasos por edición, mientras la app está abierta: no se guardan en el celular.
// No vuelven las fotos (están aparte, en la base del celular). Por eso, cuando cambia una foto (se sube, se saca, se pasa
// de lugar), los pasos de la edición abierta se olvidan y se empieza de nuevo, como en la ronda: lo de antes apuntaba a
// las fotos de antes. Lo que la edición guarda junto con ese cambio de foto tampoco es un paso.
//
// Los botones van arriba a la derecha, en la barra de la pantalla, que en la edición queda fija al bajar. En la compu,
// también Cmd + Z y Cmd + Shift + Z (fuera de un campo de texto: ahí el teclado deshace lo escrito, como siempre).

import { cartelAviso } from './cartel.js';

const MAX = 60;
const JUNTO = 900; // milisegundos: dos cambios más cerca que esto son el mismo paso
// Cada juego con ediciones (por su dirección) y de qué tipo son: los cuatro de «falta» las guardan juntas.
const TIPOS = {
    falta: 'falta', quien: 'falta', pase: 'falta', juntos: 'falta', panyqueso: 'panyqueso', ideal: 'ideal', censo: 'censo',
    versus: 'versus', duelos: 'duelos', parejas: 'parejas', cuenta: 'cuenta', calificar: 'calificar'
};
// La clave donde cada juego guarda sus ediciones: la misma de siempre (ver scripts/guardado.json), no una nueva.
const claveDe = (t) => `pfc:${t.tipo}:ediciones`;
const pasos = new Map(); // `${clave}|${id}` → { atras: [texto de la edición], adelante: [...], ultimo: cuándo fue el último cambio }
let aplicando = false;
let conFoto = -Infinity; // cuándo cambió una foto por última vez: lo que se guarda pegado a eso va con la foto
const CON_FOTO = 1500;
let tocaron = false; // ¿se tocó algo desde que se abrió esta pantalla? Lo que se guarda antes lo acomodó la pantalla sola

// La edición que está abierta: solo en su pantalla, #/<juego>/<id>, sin nada más.
function abierta() {
    const p = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    if (p.length !== 2 || !TIPOS[p[0]]) return null;
    try {
        return { clave: claveDe({ tipo: TIPOS[p[0]] }), id: decodeURIComponent(p[1]) };
    } catch {
        return null;
    }
}
const leer = (clave) => {
    try {
        const v = JSON.parse(localStorage.getItem(clave));
        return Array.isArray(v) ? v : [];
    } catch {
        return [];
    }
};

// Guarda la lista de ediciones (si no hay lugar, falla como localStorage.setItem: cada juego avisa a su manera) y anota
// el paso de la que cambió.
export function guardarEdicionesConPasos(clave, lista) {
    const antes = leer(clave);
    localStorage.setItem(clave, JSON.stringify(lista));
    if (aplicando) return;
    const a = abierta(), viejas = new Map(antes.filter((e) => e?.id).map((e) => [e.id, e])), quedan = new Set();
    for (const e of Array.isArray(lista) ? lista : []) {
        if (!e?.id) continue;
        quedan.add(e.id);
        const vieja = viejas.get(e.id);
        if (!vieja) continue; // recién creada: no hay a dónde volver
        const era = JSON.stringify(vieja);
        if (era === JSON.stringify(e)) continue;
        const k = `${clave}|${e.id}`;
        if (!a || a.clave !== clave || a.id !== e.id) {
            pasos.delete(k); // cambió desde otra pantalla: se empieza de nuevo
            continue;
        }
        if (!tocaron) continue; // la pantalla la acomodó sola al abrirse: no es un cambio de PF
        if (performance.now() - conFoto < CON_FOTO) {
            pasos.delete(k); // va con una foto que cambió: no se puede volver
            continue;
        }
        const h = pasos.get(k) ?? { atras: [], adelante: [], ultimo: -Infinity }, ahora = performance.now();
        if (ahora - h.ultimo > JUNTO) h.atras.push(era);
        if (h.atras.length > MAX) h.atras.shift();
        h.adelante = [];
        h.ultimo = ahora;
        pasos.set(k, h);
    }
    for (const id of viejas.keys()) if (!quedan.has(id)) pasos.delete(`${clave}|${id}`); // se borró: vuelve desde la papelera
    pintarBotones();
}

// Deshace el último cambio de la edición abierta (o lo rehace) y vuelve a pintar la pantalla, en el mismo lugar.
export function deshacerEdicion(adelante = false) {
    const a = abierta(), h = a && pasos.get(`${a.clave}|${a.id}`), pila = adelante ? h?.adelante : h?.atras;
    if (!pila?.length) return false;
    const lista = leer(a.clave), k = lista.findIndex((e) => e?.id === a.id);
    if (k < 0) return false;
    const vuelve = pila.pop(), estaba = JSON.stringify(lista[k]);
    lista[k] = JSON.parse(vuelve);
    try {
        localStorage.setItem(a.clave, JSON.stringify(lista));
    } catch {
        pila.push(vuelve);
        cartelAviso('No se pudo guardar el cambio: el celular no tiene lugar.');
        return false;
    }
    (adelante ? h.atras : h.adelante).push(estaba);
    h.ultimo = -Infinity; // lo que se cambie ahora es un paso nuevo
    // La pantalla se pinta de nuevo con lo guardado, como al entrar, y queda donde estaba.
    const y = window.scrollY, volver = () => window.scrollTo(0, y);
    aplicando = true;
    try {
        document.activeElement?.blur?.();
        dispatchEvent(new HashChangeEvent('hashchange'));
    } finally {
        aplicando = false;
    }
    volver();
    requestAnimationFrame(volver);
    setTimeout(volver, 120);
    pintarBotones();
    return true;
}

// ---------- Los botones ----------
const icono = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4L4 8l4 4"/><path d="M4 8h10a6 6 0 0 1 0 12H8"/></svg>';
function pintarBotones() {
    const a = abierta(), arriba = document.querySelector('#app > .pagina > .arriba, #app > section > .arriba');
    let caja = document.querySelector('.pasos-ed');
    if (!a || !arriba) {
        caja?.closest('.arriba')?.classList.remove('con-pasos');
        return caja?.remove();
    }
    if (!caja || !arriba.contains(caja)) {
        caja?.remove();
        caja = document.createElement('div');
        caja.className = 'pasos-ed';
        caja.innerHTML = `<button type="button" data-paso="atras" title="Deshacer el último cambio (Cmd + Z)" aria-label="Deshacer el último cambio">${icono}</button><button type="button" data-paso="adelante" title="Rehacer lo que deshiciste (Cmd + Shift + Z)" aria-label="Rehacer lo que deshiciste">${icono.replace('<svg ', '<svg style="transform:scaleX(-1)" ')}</button>`;
        caja.onclick = (e) => {
            const b = e.target.closest('[data-paso]');
            if (b && !b.disabled) deshacerEdicion(b.dataset.paso === 'adelante');
        };
        arriba.classList.add('con-pasos');
        arriba.append(caja);
    }
    const h = pasos.get(`${a.clave}|${a.id}`);
    caja.querySelector('[data-paso="atras"]').disabled = !h?.atras.length;
    caja.querySelector('[data-paso="adelante"]').disabled = !h?.adelante.length;
}

// Se enchufa una vez, desde js/app.js: los botones aparecen cada vez que se pinta la pantalla de una edición.
export function enchufarPasosDeEdicion(app) {
    new MutationObserver(pintarBotones).observe(app, { childList: true });
    // Se enchufa antes que la app: al cambiar de pantalla, primero se olvida que se tocó, y después la app la pinta.
    addEventListener('hashchange', () => {
        tocaron = false;
        setTimeout(pintarBotones, 0);
    });
    for (const que of ['pointerdown', 'keydown', 'input', 'change']) addEventListener(que, () => (tocaron = true), true);
    // Cambió una foto guardada (js/rondas.js): los pasos de la edición abierta se olvidan.
    addEventListener('pfc-foto-cambiada', () => {
        const a = abierta();
        conFoto = performance.now();
        if (a && pasos.delete(`${a.clave}|${a.id}`)) pintarBotones();
    });
    addEventListener('keydown', (e) => {
        if (!(e.metaKey || e.ctrlKey) || e.altKey || e.key.toLowerCase() !== 'z' || !abierta()) return;
        if (e.target.matches?.('input, textarea, select, [contenteditable]')) return; // en un campo, el teclado deshace lo escrito
        if (document.querySelector('.hoja-fondo, .cartel-fondo')) return; // con algo abierto encima, no
        e.preventDefault();
        deshacerEdicion(e.shiftKey);
    });
    pintarBotones();
}
