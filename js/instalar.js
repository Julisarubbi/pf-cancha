// El aviso del inicio para agregar PF Cancha a la pantalla de inicio (PF, 26/12/2026: «dale»).
// En el iPhone y el iPad, abierta en Safari como una página más, Safari le borra a un sitio todo lo que guardó (la base con las
// rondas, las fotos, los ajustes, lo que anda sin señal) a los siete días de usarlo sin entrar a ese sitio. Agregada a la pantalla
// de inicio no es parte de Safari, lleva su propia cuenta de días y no pasa (WebKit: «7-Day Cap on All Script-Writeable Storage»,
// https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/). `navigator.storage.persist()` se pide igual (js/app.js).
// El ícono guarda aparte de Safari: lo que ya hay acá no pasa solo, se lleva con un respaldo.
// Se muestra siempre que haga falta (no se puede cerrar: lo que cuida no se recupera). En la compu y en Android no va.

import { listaDeRondas } from './rondas.js';

export const esDeApple = (n = navigator) => /iPad|iPhone|iPod/.test(n.userAgent) || (n.platform === 'MacIntel' && n.maxTouchPoints > 1); // el iPad dice que es una Mac
export const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

export async function avisarInstalar() {
    const nota = document.getElementById('recordar-instalar');
    if (!nota || !esDeApple() || instalada()) return;
    let rondas = 0;
    try {
        rondas = (await listaDeRondas()).length;
    } catch {
        /* sin la cuenta, va el aviso solo */
    }
    if (!nota.isConnected) return; // se fue del inicio mientras tanto
    const equipo = /iPad/.test(navigator.userAgent) || navigator.platform === 'MacIntel' ? 'iPad' : 'iPhone';
    nota.hidden = false;
    nota.innerHTML = `<span><b>Agregá PF Cancha a la pantalla de inicio</b><small>Desde Safari, el ${equipo} puede borrar lo guardado si pasa una semana sin que entres. Tocá Compartir, «Agregar a inicio», y abrila siempre desde ese ícono.${rondas ? ` ${rondas === 1 ? 'La ronda que guardaste acá no pasa sola: llevala' : `Las ${rondas} rondas que guardaste acá no pasan solas: llevalas`} con un respaldo.` : ''}</small></span>${rondas ? '<a class="boton" href="#/respaldo">Respaldo</a>' : ''}`;
}
