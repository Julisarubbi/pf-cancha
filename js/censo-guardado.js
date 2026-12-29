// El Censo de hinchas: lo guardado, los escudos y la lista de censos.
// Es una parte de js/censo.js, que se partió el 28/12/2026 (PF: «partir las cuatro pantallas grandes que quedaron enteras»). Importa de la base
// (js/censo-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { votosCenso } from './censo-video.js';
import { registrarEnPapelera } from './papelera.js';
import { htmlSinEdiciones } from './sin-ediciones.js';
import { flecha, seguir } from './iconos.js';
import { esc, nuevoId } from './comun.js';
import { cartelAviso } from './cartel.js';
import { TITULO, srcDe, CRUZ, ROTULO, BAJADA, pantalla } from './censo-base.js';
import { guardarEdicionesConPasos } from './pasos-edicion.js';

// ---------- Lo guardado ----------
const CLAVE = 'pfc:censo:ediciones';
export const MARCAR = 'pfc:censo:marcar'; // { frena, velocidad }
export const NINGUNO = { id: 'ninguno', nombre: 'De ninguno', src: '', cruz: true };
export const MAX_EQUIPOS = 60, MAX_VOTOS = 1000;
const texto = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
export const entero = (v, min, max, si) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Math.max(min, Math.min(max, Math.round(Number(v)))) : si);
const srcValido = (s) => typeof s === 'string' && ((s.startsWith('escudos-pf/') && !s.includes('..') && s.length < 300) || /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(s));
export const milesimas = (t) => Math.round(t * 1000) / 1000;
export function edicionLimpia(ed) {
    if (!ed || typeof ed.id !== 'string') return null;
    const vistos = new Set(['ninguno']);
    const equipos = (Array.isArray(ed.equipos) ? ed.equipos : [])
        .filter((e) => e && typeof e.id === 'string' && !vistos.has(e.id) && vistos.add(e.id))
        .slice(0, MAX_EQUIPOS)
        .map((e) => ({ id: e.id, nombre: texto(e.nombre, 40) || 'Equipo', src: srcValido(e.src) ? e.src : '' }));
    const segundos = (v) => (Array.isArray(v) ? v : []).filter((t) => Number.isFinite(t) && t >= 0).sort((a, b) => a - b);
    return {
        id: ed.id,
        nombre: texto(ed.nombre, 60) || TITULO,
        meta: entero(ed.meta, 0, 100000, 100),
        porFila: entero(ed.porFila, 3, 6, 4),
        max: entero(ed.max, 3, 24, 12),
        equipos,
        cortes: segundos(ed.cortes),
        votos: (Array.isArray(ed.votos) ? ed.votos : []).filter((v) => v && Number.isFinite(v.t) && v.t >= 0 && vistos.has(v.e)).slice(0, MAX_VOTOS).map((v) => ({ t: v.t, e: v.e })).sort((a, b) => a.t - b.t),
        archivo: texto(ed.archivo, 200),
        dur: Number(ed.dur) > 0 ? Number(ed.dur) : 0,
        fecha: Number(ed.fecha) || Date.now()
    };
}
export function ediciones() {
    try {
        const v = JSON.parse(localStorage.getItem(CLAVE));
        return Array.isArray(v) ? v.map(edicionLimpia).filter(Boolean) : [];
    } catch {
        return [];
    }
}
export function guardarEdiciones(lista) {
    try {
        guardarEdicionesConPasos(CLAVE, lista); // guarda y anota el paso, para deshacer (js/pasos-edicion.js)
        return true;
    } catch {
        cartelAviso('No se pudo guardar: no queda lugar en este equipo. Liberá espacio (por ejemplo, borrando rondas que ya tienen video) y probá de nuevo.');
        return false;
    }
}
export const edicionDe = (id) => ediciones().find((e) => e.id === id) ?? null;
export const guardarEdicion = (ed) => guardarEdiciones(ediciones().map((e) => (e.id === ed.id ? edicionLimpia(ed) : e)));

registrarEnPapelera('censo', {
    rotulo: () => TITULO,
    recuperar: async (it) => {
        const ed = edicionLimpia(it.ed);
        if (!ed) return 'No se pudo recuperar.';
        if (edicionDe(ed.id)) return 'Ya está en tus censos.';
        return guardarEdiciones([...ediciones(), ed]) ? '' : 'No hay lugar en este equipo.';
    },
    borrar: async () => {}
});

// La ronda para dibujar y para guardar: los equipos (con «de ninguno» al final) y cada voto con el suyo.
export function rondaDe(ed) {
    const equipos = [...ed.equipos, NINGUNO];
    const cual = new Map(equipos.map((e, i) => [e.id, i]));
    const aciertos = ed.votos.map((v, k) => ({ k, cat: cual.get(v.e), toque: v.t, momento: v.t, movido: false }));
    return { juego: 'censo', edicion: ed.id, nombreEdicion: ed.nombre, equipos, meta: ed.meta, porFila: ed.porFila, max: ed.max, cortes: ed.cortes, aciertos, eventos: [] };
}

// En Rondas, «Traer lo que cambié en la edición»: los nombres y los escudos de cada equipo (por su id: el que ya no está
// queda como estaba), cuántos por fila, cuántos se ven y a cuántas personas se llega. Los votos no se tocan. null: ese
// censo ya no está.
export async function aspectoDeCenso(r) {
    const ed = edicionDe(r.edicion);
    if (!ed) return null;
    const suyo = new Map(ed.equipos.map((e) => [e.id, e]));
    return {
        equipos: (r.equipos ?? []).map((e) => (suyo.has(e.id) ? { ...e, nombre: suyo.get(e.id).nombre, src: suyo.get(e.id).src || e.src } : e)),
        meta: ed.meta, porFila: ed.porFila, max: ed.max
    };
}

// Un censo de mentira para la vista previa: los equipos elegidos (o los cinco grandes) y «de ninguno», de más a menos
// votos, hasta llenar los lugares.
export function ejemploDe(ed) {
    const equipos = ed.equipos.length ? ed.equipos : ['RIVER', 'BOCA JUNIORS', 'RACING CLUB', 'INDEPENDIENTE', 'SAN LORENZO'].map((nombre) => ({ id: `ej-${nombre}`, nombre, src: srcDe('Argentina', nombre) }));
    const ids = [...equipos.slice(0, 3), NINGUNO, ...equipos.slice(3)].slice(0, ed.max).map((e) => e.id);
    const votos = ids.flatMap((e, i) => Array.from({ length: Math.max(1, Math.round(14 / (i + 1))) }, () => e)).map((e, k) => ({ t: k + 0.5, e }));
    return { equipos, votos, cortes: votos.map((_, k) => k) };
}

// ---------- Los escudos ----------
export function escudoDeArchivo(archivo, lado = 300) {
    return new Promise((ok, mal) => {
        const url = URL.createObjectURL(archivo);
        const im = new Image();
        im.onload = () => {
            const cv = document.createElement('canvas');
            cv.width = cv.height = lado;
            const s = lado / Math.max(im.naturalWidth, im.naturalHeight);
            const c = cv.getContext('2d');
            c.imageSmoothingQuality = 'high';
            c.drawImage(im, (lado - im.naturalWidth * s) / 2, (lado - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s);
            URL.revokeObjectURL(url);
            ok(cv.toDataURL('image/webp', 0.9));
        };
        im.onerror = () => {
            URL.revokeObjectURL(url);
            mal(new Error('imagen'));
        };
        im.src = url;
    });
}
export const htmlEscudo = (e) => (e.cruz ? CRUZ : e.src ? `<img src="${esc(e.src)}" alt="">` : `<i>${esc(e.nombre.slice(0, 1).toUpperCase())}</i>`);

// ---------- Los censos ----------
export function pantallaCenso(app, partes) {
    pantalla.salirDeCenso();
    app.onchange = app.oninput = app.onclick = app.onkeydown = null;
    if (!partes[1]) return pantallaLista(app);
    const ed = edicionDe(decodeURIComponent(partes[1]));
    if (!ed) return (location.hash = '#/censo');
    return pantalla.pantallaDatos(app, ed);
}
export function pantallaLista(app) {
    const lista = ediciones().sort((a, b) => b.fecha - a.fecha);
    app.innerHTML = `
<section class="pagina formacion-pagina lista-ancha">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="paso" style="margin:0">${ROTULO}</p></div>
  <h1 class="titulo">${TITULO}</h1>
  <p class="bajada">${esc(BAJADA)}</p>
  <div class="formacion-lista">${lista.map((ed) => {
      const primeros = votosCenso(rondaDe(ed)).slice(0, 3).map(([q]) => [...ed.equipos, NINGUNO][q]);
      const caras = primeros.length ? primeros : ed.equipos.slice(0, 3);
      return `<a class="formacion-club pyq-tarjeta" href="#/censo/${ed.id}"><span class="censo-caras">${caras.map(htmlEscudo).join('')}</span><span><b>${esc(ed.nombre)}</b><small>${ed.votos.length ? `${ed.votos.length}${ed.meta ? ` de ${ed.meta}` : ''} respuestas` : 'Sin marcar'}</small></span>${seguir}</a>`;
  }).join('') || htmlSinEdiciones('censo', 'Todavía no hiciste ningún censo.')}</div>
  <button class="boton pyq-nueva" data-nuevo>+ Nuevo censo</button>
</section>`;
    app.onclick = (e) => {
        if (!e.target.closest('[data-nuevo]')) return;
        // Los equipos del último censo, sin sus votos: suelen ser los mismos.
        const ed = edicionLimpia({ id: nuevoId('n'), nombre: TITULO, fecha: Date.now(), equipos: lista[0]?.equipos, porFila: lista[0]?.porFila, max: lista[0]?.max });
        if (guardarEdiciones([...ediciones(), ed])) location.hash = `#/censo/${ed.id}`;
    };
}
