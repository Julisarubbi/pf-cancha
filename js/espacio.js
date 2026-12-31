// Cuánto ocupa PF Cancha en el equipo (PF, 23/12/2026: «me gustaba ver cuánto espacio consume la app, y cómo iba
// aumentando»). Va arriba en «Pistas de efectos» y en «Rondas guardadas»: el total, una barra y de qué es cada parte.
//   El total lo dice el navegador (navigator.storage.estimate). Las rondas, las fotos, los videos armados (js/armados.js)
//   y la papelera se suman de lo guardado; lo que queda es la app con sus imágenes, para andar sin señal. Un navegador que no dice el total muestra
//   solo lo guardado. No manda nada a ningún lado.

import { listaDeRondas, rondasEnPapelera, pesoDeRonda, pesoDeFotos } from './rondas.js';
import { listaDeArmados } from './armados.js';

// Para leer: «850 KB», «2,9 MB».
export function megas(bytes) {
    if (bytes < 1e6) return `${Math.max(1, Math.round(bytes / 1e3))} KB`;
    return `${(Math.round(bytes / 1e5) / 10).toLocaleString('es-AR')} MB`;
}

const suma = async (rondas) => {
    let total = 0;
    for (const r of rondas) total += await pesoDeRonda(r); // de a una: las de antes leen su audio una sola vez
    return total;
};

// { total, partes: [{ id, nombre, bytes }] }, sin las partes vacías. `total` es null si el navegador no lo dice.
export async function espacioUsado() {
    const [rondas, borradas, fotos, armados] = await Promise.all([listaDeRondas(), rondasEnPapelera(), pesoDeFotos(), listaDeArmados()]);
    const partes = [
        { id: 'rondas', nombre: rondas.length === 1 ? '1 ronda' : `${rondas.length} rondas`, bytes: await suma(rondas) },
        { id: 'fotos', nombre: 'Fotos', bytes: fotos.enUso },
        // Los videos terminados que quedaron guardados hasta bajarlos (js/armados.js): se ven y se borran en #/armados.
        { id: 'armados', nombre: armados.length === 1 ? '1 video armado' : `${armados.length} videos armados`, bytes: armados.reduce((a, x) => a + x.peso, 0), ir: '#/armados' },
        { id: 'papelera', nombre: 'Papelera', bytes: (await suma(borradas)) + fotos.enPapelera }
    ];
    const guardado = partes.reduce((a, x) => a + x.bytes, 0);
    let total = null;
    try {
        total = (await navigator.storage?.estimate?.())?.usage || null;
    } catch {
        /* el navegador no lo dice */
    }
    if (total && total > guardado) partes.unshift({ id: 'app', nombre: 'La app', bytes: total - guardado });
    return { total: total && Math.max(total, guardado), partes: partes.filter((x) => x.bytes > 0) };
}

export const cajaEspacio = '<div class="espacio" id="espacio" hidden></div>';

// Lo pone en la caja de la pantalla abierta. Si ya se fue a otra, no hace nada.
export async function pintarEspacio() {
    const caja = document.getElementById('espacio');
    if (!caja) return;
    try {
        const { total, partes } = await espacioUsado();
        const todo = total ?? partes.reduce((a, x) => a + x.bytes, 0);
        if (!todo || !caja.isConnected) return;
        const aca = matchMedia('(pointer: fine)').matches ? 'en esta compu' : 'en este celular';
        caja.innerHTML = `<p class="espacio-total">${total ? 'PF Cancha ocupa' : 'Lo guardado ocupa'} <b>${megas(todo)}</b> ${aca}</p>`;
        if (partes.length > 1) caja.innerHTML += `<div class="espacio-barra" aria-hidden="true">${partes.map((x) => `<i class="${x.id}" style="flex-grow:${(x.bytes / todo).toFixed(4)}"></i>`).join('')}</div>
<p class="espacio-partes">${partes.map((x) => (x.ir ? `<a class="${x.id}" href="${x.ir}">${x.nombre} · ${megas(x.bytes)}</a>` : `<span class="${x.id}">${x.nombre} · ${megas(x.bytes)}</span>`)).join('')}</p>`;
        caja.hidden = false;
    } catch {
        /* sin base: no se muestra */
    }
}
