// «Cargar video»: la presentación (cuándo arranca, y sacar o agregar una dupla).
// Es una parte de js/cargar-video.js, que se partió el 28/12/2026 (PF: «partir las cuatro pantallas grandes que quedaron enteras»). Importa de la base
// (js/cargar-video-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { abrirHoja, cerrarHoja } from './ajustes.js';
import { esc } from './comun.js';
import { fv, redondo, avisarV, tc, pantalla } from './cargar-video-base.js';
import { ahoraV, rondaDelVideo, irAV } from './cargar-video-borrador.js';

// ---------- La presentación (PF, 21/12/2026: «marcar cuándo arranca, y sacar o agregar una dupla acá mismo») ----------
// Los ids en orden, de a dos. Los que ya no pueden pasar (por ejemplo, porque ahora están en el primer duelo) se van.
export function duplasV() {
    const P = fv.motor.presentacion;
    const ids = (fv.presentacion ?? P.normal).filter((id, i, a) => P.pueden.some((j) => j.id === id) && a.indexOf(id) === i);
    return Array.from({ length: Math.ceil(ids.length / 2) }, (_, i) => ids.slice(2 * i, 2 * i + 2));
}
const quedanV = () => {
    const estan = new Set(duplasV().flat());
    return fv.motor.presentacion.pueden.filter((j) => !estan.has(j.id));
};
function ponerDuplasV(duplas) {
    fv.presentacion = duplas.flat();
    pantalla.pintarMarcasV();
    pantalla.anotarV();
}
export function arrancaPresentacionV() {
    if (!fv.video || !fv.motor.presentacion) return;
    const t = redondo(ahoraV());
    if (t > fv.motor.presentacion.limite(rondaDelVideo())) return avisarV('La presentación tiene que arrancar antes de la primera respuesta.');
    fv.aparece[0] = t;
    pantalla.pintarMarcasV();
}
function elegirDeDuplaV(i, lado) {
    const P = fv.motor.presentacion;
    const duplas = duplasV();
    const actual = duplas[i]?.[lado];
    const estan = new Set(duplas.flat());
    fv.video?.pause();
    abrirHoja(fv.app, {
        armar: () => ({ titulo: `Dupla ${i + 1}: ¿quién va?`, cuerpo: `<p class="hoja-nota">Los que ya pasan en otra dupla cambian de lugar con este.</p><div class="colores-lista"><div class="colores-grilla">${P.pueden.map((j) => `<button type="button" class="colores-uno fv-uno${j.id === actual ? ' activo' : ''}" data-id="${esc(j.id)}">${j.foto ? `<img src="${j.foto}" alt="">` : ''}<span>${esc(j.nombre)}${estan.has(j.id) && j.id !== actual ? '<small>ya pasa</small>' : ''}</span></button>`).join('')}</div></div>` }),
        tocar: (e) => {
            const id = e.target.closest('[data-id]')?.dataset.id;
            if (!id || !fv) return;
            cerrarHoja();
            if (id === actual) return;
            const nuevas = duplas.map((d) => d.map((x) => (x === id && actual ? actual : x)));
            if (!actual) nuevas.forEach((d, k) => (nuevas[k] = d.filter((x) => x !== id)));
            nuevas[i][lado] = id;
            ponerDuplasV(nuevas.map((d) => d.filter(Boolean)).filter((d) => d.length));
        }
    });
}
export function pintarPresentacionV() {
    const caja = document.getElementById('fv-pres');
    if (!caja || !fv.motor.presentacion) return;
    const P = fv.motor.presentacion;
    const r = rondaDelVideo();
    const duplas = duplasV(), quien = new Map(P.pueden.map((j) => [j.id, j]));
    const marcada = Number.isFinite(fv.aparece[0]);
    const entran = Math.ceil(P.entran(r) / 2);
    const cara = (id, i, lado) => {
        const j = quien.get(id);
        return `<button type="button" class="fv-cara" data-dupla="${i}:${lado}" title="Cambiar">${j?.foto ? `<img src="${j.foto}" alt="">` : '<i>+</i>'}<span>${esc(j?.nombre ?? 'Elegir')}</span></button>`;
    };
    caja.innerHTML = `
<div class="fv-pres-cuando"><span>${duplas.length ? (marcada ? `Arranca en <b>${tc(fv.aparece[0])}</b>` : fv.marcas.length ? `Arranca sola, en <b>${tc(P.desde(r))}</b>` : 'Arranca sola, justo antes de la primera respuesta') : 'Sin presentación: los del primer duelo entran solos'}</span>
  <button type="button" class="ronda-chico" data-pres="aca"${fv.video ? '' : ' disabled'}>${duplas.length ? 'Que arranque acá' : 'Que entren acá'} <kbd>P</kbd></button>${marcada ? '<button type="button" class="ronda-chico" data-pres="sola">Que arranque sola</button>' : ''}${marcada || fv.marcas.length ? '<button type="button" class="ronda-chico" data-pres="ver">Verla</button>' : ''}</div>
${duplas.length ? `<ol class="fv-duplas">${duplas.map((d, i) => `<li${i >= entran ? ' class="afuera"' : ''}><b>${i + 1}</b>${cara(d[0], i, 0)}${cara(d[1], i, 1)}<span class="fv-dupla-botones"><button type="button" class="chip" data-dupla-sube="${i}" aria-label="Que pase antes"${i ? '' : ' disabled'}>↑</button><button type="button" class="chip" data-dupla-saca="${i}" aria-label="Sacar la dupla ${i + 1}">×</button></span></li>`).join('')}</ol>` : ''}
${entran < duplas.length ? `<p class="ronda-nota">Antes de la primera respuesta ${entran ? `entran ${entran} de las ${duplas.length}` : 'no entra ninguna'}: hacé que arranque antes o sacá duplas.</p>` : ''}
<div class="fv-pres-pie"><button type="button" class="ronda-chico" data-pres="mas"${quedanV().length ? '' : ' disabled'}>+ Dupla</button>${duplas.length ? '<button type="button" class="ronda-texto" data-pres="nada">Sin presentación</button>' : ''}</div>`;
}
export function tocarPresentacionV(e) {
    const d = e.target.closest('[data-dupla], [data-dupla-sube], [data-dupla-saca], [data-pres]')?.dataset;
    if (!d) return false;
    const duplas = duplasV();
    if (d.dupla) elegirDeDuplaV(...d.dupla.split(':').map(Number));
    else if (d.duplaSaca) ponerDuplasV(duplas.filter((_, i) => i !== Number(d.duplaSaca)));
    else if (d.duplaSube) {
        const i = Number(d.duplaSube);
        // Una dupla de a uno solo puede ir última: se completa con la que baja.
        [duplas[i - 1], duplas[i]] = [duplas[i], duplas[i - 1]];
        ponerDuplasV(duplas);
    } else if (d.pres === 'mas') {
        const [a, b] = quedanV();
        const ultima = duplas.at(-1);
        if (ultima?.length === 1) ultima.push(a.id);
        else duplas.push([a, b].filter(Boolean).map((j) => j.id));
        ponerDuplasV(duplas);
    } else if (d.pres === 'nada') ponerDuplasV([]);
    else if (d.pres === 'aca') {
        arrancaPresentacionV();
        pantalla.anotarV();
    } else if (d.pres === 'sola') {
        delete fv.aparece[0];
        pantalla.pintarMarcasV();
        pantalla.anotarV();
    } else if (d.pres === 'ver') {
        irAV(fv.motor.presentacion.desde(rondaDelVideo()) - 0.5);
        fv.video?.play().catch(() => {});
    }
    return true;
}
