// El aviso de que el video terminó de armarse (PF, 31/12/2026: «aviso al terminar: un sonido, y notificación en la Mac»),
// para no tener que mirar la pantalla.
//   · Un sonido corto (dos notas si salió bien, una grave si falló). Se prepara en el toque de ARMAR: en el iPhone el sonido
//     solo arranca desde un toque. Se puede apagar desde la pantalla oscura.
//   · En la compu, mientras arma, el avance va en el título de la pestaña («37 % · Armando el video»); si termina con la
//     pestaña atrás, el título queda en «Listo» hasta que se vuelve. Y, si se pidió, una notificación del navegador.
//   · Donde se puede, el celular vibra.
//   Lo elegido queda en `pfc:camara:aviso` ({ sonido, noti }): el sonido viene prendido; la notificación, apagada.

import { prepararAviso, sonarAviso } from './sonidos.js';

const CLAVE = 'pfc:camara:aviso';
export function comoAvisa() {
    let x = null;
    try {
        x = JSON.parse(localStorage.getItem(CLAVE) ?? 'null');
    } catch {
        /* lo de siempre */
    }
    return { sonido: x?.sonido !== false, noti: x?.noti === true && permiso() === 'granted' };
}
export function ponerAviso(cambios) {
    try {
        localStorage.setItem(CLAVE, JSON.stringify({ ...comoAvisa(), ...cambios }));
    } catch {
        /* no se pudo guardar: vale por esta vez */
    }
}
const permiso = () => (typeof Notification === 'function' ? Notification.permission : 'no hay');
// Las notificaciones del navegador, solo en la compu (en el iPhone, una página no puede).
export const hayNotificaciones = () => typeof Notification === 'function' && matchMedia('(pointer: fine)').matches;
// La prende (pide el permiso, desde un clic) o la apaga. Devuelve '' o el porqué de que no se pueda.
export async function cambiarNotificacion() {
    if (comoAvisa().noti) return ponerAviso({ noti: false }), '';
    let p = permiso();
    if (p === 'default') p = await Notification.requestPermission().catch(() => 'denied');
    if (p !== 'granted') return 'El navegador no deja mostrar notificaciones de esta página: se cambia en los permisos del sitio.';
    return ponerAviso({ noti: true }), '';
}

let titulo = null, alVolver = null;
function tituloDeSiempre() {
    if (alVolver) document.removeEventListener('visibilitychange', alVolver);
    alVolver = null;
    if (titulo !== null) document.title = titulo;
    titulo = null;
}
// En el toque que arranca el armado.
export function avisoAlEmpezar() {
    if (comoAvisa().sonido) prepararAviso();
    tituloDeSiempre();
    titulo = document.title;
}
export function avisoAlAvanzar(por) {
    const nuevo = `${por} · Armando el video`;
    if (titulo !== null && !alVolver && document.title !== nuevo) document.title = nuevo;
}
// Al terminar: como = 'bien', 'mal' o 'cancelado'. `texto`: de qué video se trata («Hincha 3 · 11 ideal»).
export function avisoAlTerminar(como, texto = '') {
    if (como === 'cancelado') return tituloDeSiempre();
    const bien = como === 'bien', { sonido, noti } = comoAvisa();
    if (sonido) sonarAviso(bien);
    try {
        navigator.vibrate?.(bien ? [120, 80, 120] : 400);
    } catch {
        /* no vibra: no pasa nada */
    }
    if (document.visibilityState !== 'hidden') return tituloDeSiempre();
    // Con la pestaña atrás: el título avisa hasta que se vuelve, y la notificación, si se pidió.
    document.title = bien ? '✓ Listo: el video está armado' : '✗ No se pudo armar el video';
    alVolver = () => document.visibilityState !== 'hidden' && tituloDeSiempre();
    document.addEventListener('visibilitychange', alVolver);
    if (!noti) return;
    try {
        const n = new Notification(bien ? 'El video está armado' : 'No se pudo armar el video', { body: texto ? `${texto} · PF Cancha` : 'PF Cancha', icon: 'img/icono-192.png', tag: 'pfc-armado' });
        n.onclick = () => {
            window.focus();
            n.close();
        };
    } catch {
        /* este navegador no deja: queda el título */
    }
}
