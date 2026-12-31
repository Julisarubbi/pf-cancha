// «Videos armados» (#/armados): los videos terminados que quedaron guardados en este aparato (js/armados.js), para
// bajarlos, enviarlos, mirarlos o borrarlos, y cuánto lugar ocupan (PF, 31/12/2026). Usa las tarjetas de la papelera:
// en la compu y en el iPad acostado van a lo ancho.

import { listaDeArmados, archivoDeArmado, borrarArmados, marcarBajado, limpiarArmados, quedan, cuandoFue, DIAS_BAJADO } from './armados.js';
import { bajarArchivo, compartirArchivo, puedeCompartir, soloEnviar } from './sonidos.js';
import { megas } from './espacio.js';
import { flecha } from './iconos.js';
import { esc } from './comun.js';
import { cartelPregunta, cartelAviso } from './cartel.js';

const DIBUJO = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M10 9.2v5.6l4.8-2.8z"/></svg>';

let urlAbierta = null;
function cerrarVideo() {
    if (urlAbierta) URL.revokeObjectURL(urlAbierta);
    urlAbierta = null;
}
addEventListener('hashchange', () => location.hash !== '#/armados' && cerrarVideo());

export async function pantallaArmados(app) {
    app.onclick = null;
    cerrarVideo();
    await limpiarArmados().catch(() => {});
    const lista = await listaDeArmados();
    // Los archivos, a mano desde antes: en el iPhone, el menú de enviar solo se abre si se llama en el mismo toque.
    const archivos = new Map();
    for (const x of lista) archivos.set(x.id, await archivoDeArmado(x.id));
    if (location.hash !== '#/armados') return;
    const aca = matchMedia('(pointer: fine)').matches ? 'esta compu' : 'este celular';
    const total = lista.reduce((a, x) => a + x.peso, 0), bajados = lista.filter((x) => x.bajado);
    const filas = lista.map((x) => {
        const a = archivos.get(x.id), enviar = `<button class="boton" data-enviar="${esc(x.id)}">Enviar</button>`, bajar = `<button class="boton" data-bajar="${esc(x.id)}">Bajar</button>`;
        return `<div class="papelera-item armado" data-armado="${esc(x.id)}">
  <span class="papelera-vista">${DIBUJO}</span>
  <span class="papelera-datos"><b>${esc(x.hincha || 'Hincha')} · ${esc(x.titulo || 'Ronda')}</b><small>${esc(x.texto || '')}${x.texto ? ' · ' : ''}${megas(x.peso)} · armado ${cuandoFue(x.fecha)}</small><small>${x.bajado ? `Ya lo bajaste: se borra solo en ${quedan(x)} ${quedan(x) === 1 ? 'día' : 'días'}` : 'Sin bajar: queda hasta que lo bajes o lo borres'}</small></span>
  <span class="papelera-botones">${!a ? '' : soloEnviar(a) ? enviar : bajar + (puedeCompartir(a) ? enviar : '')}<button class="ronda-texto" data-ver="${esc(x.id)}">Verlo</button><button class="ronda-texto rojo" data-borrar="${esc(x.id)}">Borrar</button></span>
</div>`;
    }).join('');
    app.innerHTML = `
<section class="pagina papelera armados">
  <div class="arriba"><a class="volver" href="#/rondas">${flecha} Rondas</a><p class="marca">PF CANCHA</p></div>
  <div class="papelera-cabeza"><div><h1 class="titulo">Videos armados</h1>
  <p class="bajada">Cada video que armás queda guardado en ${aca} hasta que lo bajes: si saliste sin bajarlo, no hace falta armarlo de nuevo. Los que ya bajaste se borran solos a los ${DIAS_BAJADO} días.</p></div></div>
  ${lista.length ? `<p class="armados-total">${lista.length === 1 ? 'Hay 1 video, que ocupa' : `Hay ${lista.length} videos, que ocupan`} <b>${megas(total)}</b> en ${aca}.</p>
  <div class="papelera-lista">${filas}</div>
  ${bajados.length ? `<button class="ronda-texto rojo papelera-vaciar" data-vaciar>Borrar ${bajados.length === 1 ? 'el que ya bajé' : `los ${bajados.length} que ya bajé`}</button>` : ''}` : `<p class="papelera-vacia">${DIBUJO}No hay videos armados guardados. Cuando armes uno, queda acá hasta que lo bajes.</p>`}
</section>`;
    const otraVez = () => location.hash === '#/armados' && pantallaArmados(app);
    app.onclick = async (e) => {
        const de = (que) => e.target.closest(`[data-${que}]`)?.dataset[que];
        const enviar = de('enviar'), bajar = de('bajar'), ver = de('ver'), borrar = de('borrar');
        if (enviar && archivos.get(enviar)) {
            if (await compartirArchivo(archivos.get(enviar))) await marcarBajado(enviar), otraVez();
            return;
        }
        if (bajar && archivos.get(bajar)) {
            bajarArchivo(archivos.get(bajar));
            await marcarBajado(bajar);
            return otraVez();
        }
        if (ver) {
            const caja = app.querySelector(`[data-armado="${CSS.escape(ver)}"]`), estaba = caja?.querySelector('video');
            app.querySelectorAll('.armado-video').forEach((v) => v.remove());
            cerrarVideo();
            if (estaba || !caja) return;
            const a = archivos.get(ver);
            if (!a) return cartelAviso('Ese video ya no está guardado.');
            urlAbierta = URL.createObjectURL(a);
            caja.append(Object.assign(document.createElement('video'), { className: 'armado-video', controls: true, playsInline: true, preload: 'metadata', src: urlAbierta }));
            return;
        }
        if (borrar) {
            const x = lista.find((y) => y.id === borrar);
            if (!(await cartelPregunta(x?.bajado ? '¿Borrar este video de acá? Ya lo bajaste.' : '¿Borrar este video? Todavía no lo bajaste: para tenerlo de nuevo hay que armarlo otra vez.', { si: 'Borrar', peligro: true }))) return;
            await borrarArmados([borrar]);
            return otraVez();
        }
        if (e.target.closest('[data-vaciar]')) {
            if (!(await cartelPregunta(bajados.length === 1 ? '¿Borrar de acá el video que ya bajaste?' : `¿Borrar de acá los ${bajados.length} videos que ya bajaste?`, { si: 'Borrar', peligro: true }))) return;
            await borrarArmados(bajados.map((x) => x.id));
            return otraVez();
        }
    };
}
