// «Pistas de efectos»: las pistas de las últimas tandas, guardadas en el celular, por si alguna no se bajó en la cancha.
// Se toca una para armarla y aparecen BAJAR y ENVIAR. Para encontrar la tuya: el club y la hora en que grabaste.
// Se borran de a una (el tachito de cada fila) o todas las de un día (al lado del día): van a la papelera
// (js/papelera.js), con «Deshacer» unos segundos. Las rondas guardadas tienen su propia copia de la pista: borrar acá no
// las toca.

import { PLANTELES } from './planteles.js';
import { estiloDe } from './estilos.js';
import { juegoDe, conoceJuego } from './juegos-ronda.js';
import { listaDePistas, duracionDePista, archivoDePista, puedeCompartir, soloEnviar, compartirArchivo, bajarArchivo, borrarPistas, devolverPista } from './sonidos.js';
import { registrarEnPapelera, aLaPapelera, recuperarItem, avisarBorrado, DIAS_EN_PAPELERA } from './papelera.js';

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
export const tachito = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/></svg>';
const dos = (x) => String(x).padStart(2, '0');

const archivos = new Map(); // id → File, o 'armando' / 'no'

// Central no está en «¿Se va o se queda?»: sus colores salen de estilos.js igual. Las de los formatos llevan el nombre del
// juego.
function clubDe(slug) {
    const juego = { juego: slug };
    return estiloDe(slug, PLANTELES[slug] ?? { nombre: conoceJuego(juego) ? juegoDe(juego).titulo : slug.toUpperCase(), colores: { principal: '#444', secundario: '#fff', letra: '#ffffff' } });
}

function dia(fecha) {
    const d = new Date(fecha);
    const hoy = new Date();
    const ayer = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 1);
    if (d.toDateString() === hoy.toDateString()) return 'Hoy';
    if (d.toDateString() === ayer.toDateString()) return 'Ayer';
    return `${DIAS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
}

function duracion(p) {
    const s = Math.round(duracionDePista(p));
    return `${Math.floor(s / 60)}:${dos(s % 60)}`;
}

// ---------- La papelera ----------
// La pista (o las del día) viaja entera en la papelera; al recuperarla vuelve a su lugar por fecha.
const fechaCorta = (f) => {
    const d = new Date(f);
    return `${d.getDate()}/${d.getMonth() + 1}`;
};
registrarEnPapelera('pistas', {
    rotulo: (it) => ((it.pistas ?? []).length === 1 ? 'Pista de efectos' : `${(it.pistas ?? []).length} pistas de efectos`),
    recuperar: (it) => {
        const ya = new Set(listaDePistas().map((p) => p.id));
        const van = (it.pistas ?? []).filter((p) => p && typeof p.id === 'string' && Array.isArray(p.eventos) && !ya.has(p.id));
        if (!van.length) return 'Ya está en «Pistas de efectos».';
        for (const p of van) devolverPista(p);
        const ahora = new Set(listaDePistas().map((p) => p.id));
        if (van.some((p) => !ahora.has(p.id))) return 'No entraron todas: se guardan las últimas 60 pistas. Borrá alguna más vieja y probá de nuevo.';
        return '';
    },
    borrar: () => {}
});

function fila(p) {
    const club = clubDe(p.slug);
    const d = new Date(p.fecha);
    const estado = archivos.get(p.id);
    const acciones = estado instanceof File
        ? `<div class="pista-acciones">${soloEnviar(estado) ? '' : `<button class="boton" data-bajar="${p.id}">Bajar</button>`}${puedeCompartir(estado) ? `<button class="boton blanco" data-enviar="${p.id}">Enviar</button>` : ''}</div>`
        : estado === 'armando'
            ? '<p class="pista-aviso">Armando…</p>'
            : estado === 'no'
                ? '<p class="pista-aviso">Este navegador no puede armarla. Probá desde Safari o Chrome.</p>'
                : '';
    return `<div class="fila-pista${estado ? ' abierta' : ''}">
  <div class="pista-linea">
    <button class="pista-datos" data-pista="${p.id}">
      <span class="pista-hora">${dos(d.getHours())}:${dos(d.getMinutes())}</span>
      <span class="datos"><b style="color:${club.acento}">${esc(club.corto)}</b><small>${esc(p.resultado || 'Sin terminar')} · ${duracion(p)}</small></span>
      <span class="pista-mas">${estado ? '' : 'Armar'}</span>
    </button>
    <button class="pista-quitar" data-borrar="${p.id}" aria-label="Borrar esta pista">${tachito}</button>
  </div>
  ${acciones}
</div>`;
}

export function pantallaEfectos(app) {
    const pistas = listaDePistas();
    let ultimoDia = '';
    const filas = pistas.map((p) => {
        const d = dia(p.fecha);
        const titulo = d !== ultimoDia ? `<div class="dia-cabeza"><h2 class="pista-dia">${d}</h2><button class="dia-borrar" data-borrar-dia="${new Date(p.fecha).toDateString()}">Borrar las de este día</button></div>` : '';
        ultimoDia = d;
        return titulo + fila(p);
    }).join('');

    app.innerHTML = `
<section class="pagina">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="marca">PF CANCHA</p></div>
  <h1 class="titulo" style="margin-top: 14px">Pistas de efectos</h1>
  <p class="bajada">Cada hincha deja su pista guardada acá, aunque no la hayas bajado en la cancha. Se guardan las últimas 60. Para encontrar la tuya, fijate el club y la hora en que grabaste.</p>
  <div class="lista lista-pistas">${filas || '<p class="nota">Todavía no hay pistas. Aparecen cuando se juega ¿De quién es esta carrera?, ¿Se va o se queda? o Los últimos 7 campeones.</p>'}</div>
</section>`;

    app.onclick = (e) => {
        const una = e.target.closest('[data-borrar]');
        const delDia = e.target.closest('[data-borrar-dia]');
        if (una || delDia) {
            const van = una
                ? pistas.filter((p) => p.id === una.dataset.borrar)
                : pistas.filter((p) => new Date(p.fecha).toDateString() === delDia.dataset.borrarDia);
            if (!van.length) return;
            const que = una ? 'esta pista' : `las ${van.length} pistas de ${dia(van[0].fecha).toLowerCase()}`;
            if (!confirm(`¿Borrar ${que}? ${una ? 'Va' : 'Van'} a la papelera: ${una ? 'la' : 'las'} podés recuperar durante ${DIAS_EN_PAPELERA} días. Las rondas guardadas no se tocan.`)) return;
            let it = null;
            try {
                const p0 = van[0];
                const nombre = una ? `${clubDe(p0.slug).corto} · ${fechaCorta(p0.fecha)} ${dos(new Date(p0.fecha).getHours())}:${dos(new Date(p0.fecha).getMinutes())}` : `${van.length} pistas del ${fechaCorta(p0.fecha)}`;
                it = aLaPapelera({ tipo: 'pistas', nombre, pistas: van });
            } catch {
                if (!confirm('No hay lugar para guardarla en la papelera. ¿Borrarla igual, sin poder recuperarla?')) return;
            }
            borrarPistas(van.map((p) => p.id));
            van.forEach((p) => archivos.delete(p.id));
            pantallaEfectos(app);
            if (it) avisarBorrado(una ? 'Se borró la pista' : `Se borraron ${van.length} pistas`, async () => {
                const porque = await recuperarItem(it.id);
                if (!porque && location.hash === '#/efectos') pantallaEfectos(app);
                return porque;
            });
            return;
        }
        const bajar = e.target.closest('[data-bajar]');
        const enviar = e.target.closest('[data-enviar]');
        const abrir = e.target.closest('[data-pista]');
        if (bajar || enviar) {
            const archivo = archivos.get((bajar || enviar).dataset[bajar ? 'bajar' : 'enviar']);
            if (archivo instanceof File) bajar ? bajarArchivo(archivo) : compartirArchivo(archivo);
            return;
        }
        if (!abrir) return;
        const p = pistas.find((x) => x.id === abrir.dataset.pista);
        if (!p || archivos.has(p.id)) return;
        archivos.set(p.id, 'armando');
        pantallaEfectos(app);
        archivoDePista(p)
            .catch(() => null)
            .then((archivo) => {
                archivos.set(p.id, archivo ?? 'no');
                if (location.hash === '#/efectos') pantallaEfectos(app);
            });
    };
}
