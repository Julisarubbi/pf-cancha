// La base de la pantalla de cortes (js/camara-pantalla.js): su estado y las piezas chicas que usan todas sus partes.
//
// La pantalla se está partiendo de a poco (PF, 24/12/2026: había llegado a 3000 líneas en un solo archivo). Cada parte que sale
// (la primera, js/camara-logo.js) importa de acá y nunca de la pantalla, así no se cruzan: la pantalla importa las partes, y las
// partes, la base.

// El estado de la pantalla abierta (null: no hay ninguna). Lo pone y lo saca la pantalla, con ponerEstado; las partes lo leen y
// le cambian lo de adentro.
export let s = null;
export const ponerEstado = (x) => (s = x);

export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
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
