// La papelera (PF, 17/12/2026): lo que se borra (una ronda, una edición de «¿Qué equipo falta?» o uno de sus jugadores,
// una pista de efectos, una foto de Leyenda, Ídolo, Crack o una gráfica de los demás que las suben) no se va enseguida: queda 30 días en la papelera (#/papelera), de donde se puede recuperar, y después se borra solo.
// Al borrar aparece «Deshacer» unos segundos.
//
// Las rondas quedan en su almacén con `borrada` (la fecha en que se borraron): la lista de rondas no las muestra. Su
// pista de efectos sale de «Pistas de efectos» y viaja con la ronda (`pistaEnPapelera`), para volver si se recupera.
// Lo de los otros formatos queda en localStorage (pfc:papelera), y cada formato dice cómo se recupera y cómo se borra
// del todo (registrarEnPapelera): así esta pantalla no sabe nada de cómo guarda cada uno. Las fotos no entran en
// localStorage: quedan en su almacén con otra clave (`papelera:…`, ver moverFoto en rondas.js), que nadie más lee.

import { rondasEnPapelera, cambiarRonda, borrarRonda, fotoComoImagen } from './rondas.js';
import { borrarPista, devolverPista, listaDePistas } from './sonidos.js';

export const DIAS_EN_PAPELERA = 30;
const CLAVE = 'pfc:papelera';
const DIA = 86400000;
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';

// ---------- Lo de los formatos (localStorage) ----------
// tipo → { rotulo(item), recuperar(item) → '' si salió bien o el porqué si no (o una promesa de eso), borrar(item) }
const TIPOS = {};
export function registrarEnPapelera(tipo, manejo) {
    TIPOS[tipo] = manejo;
}
// Todo lo guardado (`crudos`) y lo de los tipos que se conocen (`items`): al guardar se parte de todo, así nada se
// pierde aunque algún tipo todavía no se haya registrado.
function crudos() {
    try {
        const v = JSON.parse(localStorage.getItem(CLAVE));
        return Array.isArray(v) ? v.filter((x) => x && typeof x.id === 'string') : [];
    } catch {
        return [];
    }
}
const items = () => crudos().filter((x) => TIPOS[x.tipo]);
function guardarItems(lista) {
    localStorage.setItem(CLAVE, JSON.stringify(lista));
}
// Lo manda a la papelera. `item`: { tipo, nombre, …lo que el formato necesite para recuperarlo }.
export function aLaPapelera(item) {
    const nuevo = { ...item, id: `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, fecha: Date.now() };
    guardarItems([nuevo, ...crudos()]);
    return nuevo;
}
function sacarItem(id) {
    guardarItems(crudos().filter((x) => x.id !== id));
}
export async function recuperarItem(id) {
    const it = items().find((x) => x.id === id);
    if (!it) return 'Ya no está en la papelera.';
    let porque;
    try {
        porque = await TIPOS[it.tipo].recuperar(it);
    } catch {
        porque = 'No se pudo recuperar.';
    }
    if (!porque) sacarItem(id);
    return porque;
}
function borrarItem(it) {
    try {
        Promise.resolve(TIPOS[it.tipo].borrar(it)).catch(() => {});
    } catch {
        /* lo que no se pudo borrar queda: no molesta */
    }
    sacarItem(it.id);
}

// ---------- Las rondas ----------
export async function rondaALaPapelera(r) {
    const pista = listaDePistas().find((p) => (r.pista && p.id === r.pista) || p.fecha === r.fecha) ?? null;
    await cambiarRonda(r.id, { borrada: Date.now(), pistaEnPapelera: pista });
    borrarPista({ id: r.pista, fecha: r.fecha });
}
export async function recuperarRonda(id) {
    const r = (await rondasEnPapelera()).find((x) => x.id === id);
    if (!r) return 'Ya no está en la papelera.';
    if (r.pistaEnPapelera) devolverPista(r.pistaEnPapelera);
    await cambiarRonda(id, { borrada: 0, pistaEnPapelera: null });
    return '';
}
async function borrarRondaDelTodo(r) {
    await borrarRonda(r.id);
    borrarPista({ id: r.pista, fecha: r.fecha });
}

// Lo que lleva más de 30 días se borra solo (al abrir la app).
export async function limpiarPapelera() {
    const limite = Date.now() - DIAS_EN_PAPELERA * DIA;
    for (const it of items()) if (it.fecha < limite) borrarItem(it);
    try {
        for (const r of await rondasEnPapelera()) if (r.borrada < limite) await borrarRondaDelTodo(r);
    } catch {
        /* sin base: la próxima vez */
    }
}

// ---------- «Deshacer» ----------
// Un aviso abajo por unos segundos: «Se borró «Colombianos» · Deshacer». `deshacer` recupera y vuelve a pintar (y puede
// devolver el porqué, si no se pudo). Si se cambia de pantalla, el aviso se va (lo borrado sigue en la papelera).
// Lo usan también los que se pueden deshacer sin papelera (sacar una foto de una ronda, volver a los números del Top).
let avisoActual = null;
export function avisarBorrado(texto, deshacer) {
    avisoActual?.remove();
    const donde = location.hash; // si el que borra cambió de pantalla antes de avisar, esta es la de ahora
    const aviso = document.createElement('div');
    aviso.className = 'aviso-borrado';
    aviso.setAttribute('role', 'status');
    aviso.innerHTML = `<span>${esc(texto)}</span><button type="button">Deshacer</button>`;
    const sacar = () => {
        clearTimeout(reloj);
        removeEventListener('hashchange', alCambiar);
        aviso.remove();
        if (avisoActual === aviso) avisoActual = null;
    };
    const alCambiar = () => location.hash !== donde && sacar();
    addEventListener('hashchange', alCambiar);
    aviso.querySelector('button').onclick = async () => {
        sacar();
        const porque = await deshacer();
        if (porque) alert(porque);
    };
    const reloj = setTimeout(sacar, 8000);
    // Arriba de la barra de abajo, si la pantalla tiene una (así no tapa «A jugar»).
    const barra = [...document.querySelectorAll('.barra-abajo')].find((x) => x.offsetHeight);
    if (barra) aviso.style.bottom = `${barra.offsetHeight + 12}px`;
    document.body.append(aviso);
    avisoActual = aviso;
}

// ---------- La pantalla ----------
const quedan = (fecha) => Math.max(1, Math.ceil((fecha + DIAS_EN_PAPELERA * DIA - Date.now()) / DIA));
const cuando = (fecha) => new Date(fecha).toLocaleString('es-AR', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
const trazo = (d) => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const DIBUJOS = {
    ronda: trazo('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M10 9.2v5.6l4.8-2.8z"/>'),
    pistas: trazo('<path d="M4 10v4M8 6.5v11M12 9v6M16 4.5v15M20 10v4"/>'),
    otro: trazo('<path d="M8 6h12M8 12h12M8 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>')
};

export async function pantallaPapelera(app) {
    app.onclick = null;
    let rondas = [];
    try {
        rondas = await rondasEnPapelera();
    } catch {
        /* sin base */
    }
    // Cómo se llama cada juego lo sabe js/juegos-ronda.js (se pide recién acá: importa casi todo).
    const { tituloDe } = rondas.length ? await import('./juegos-ronda.js') : {};
    const juegoDeRonda = (r) => {
        try {
            return tituloDe(r);
        } catch {
            return r.juego;
        }
    };
    if (location.hash !== '#/papelera') return;
    const lista = [
        ...items().map((it) => ({ clave: `i:${it.id}`, fecha: it.fecha, rotulo: TIPOS[it.tipo].rotulo(it), nombre: it.nombre, foto: it.guardada, dibujo: DIBUJOS[it.tipo] ?? DIBUJOS.otro })),
        ...rondas.map((r) => ({ clave: `r:${r.id}`, fecha: r.borrada, rotulo: `Ronda · ${juegoDeRonda(r)} · ${cuando(r.fecha)}`, nombre: r.nombre || 'Hincha', dibujo: DIBUJOS.ronda }))
    ].sort((a, b) => b.fecha - a.fecha);
    const filas = lista.map((x) => `<div class="papelera-item">
  <span class="papelera-vista"${x.foto ? ` data-foto="${esc(x.foto)}"` : ''}>${x.dibujo}</span>
  <span class="papelera-datos"><b>${esc(x.nombre)}</b><small>${esc(x.rotulo)}</small><small>Se borra del todo en ${quedan(x.fecha)} ${quedan(x.fecha) === 1 ? 'día' : 'días'}</small></span>
  <span class="papelera-botones"><button class="boton" data-recuperar="${esc(x.clave)}">Recuperar</button><button class="ronda-texto rojo" data-borrar-ya="${esc(x.clave)}">Borrar ya</button></span>
</div>`).join('');
    app.innerHTML = `
<section class="pagina papelera">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="marca">PF CANCHA</p></div>
  <div class="papelera-cabeza"><div><h1 class="titulo">Papelera</h1>
  <p class="bajada">Lo que borrás queda acá ${DIAS_EN_PAPELERA} días y lo podés recuperar. Después se borra solo.</p></div></div>
  ${lista.length ? `<div class="papelera-lista">${filas}</div><button class="ronda-texto rojo papelera-vaciar" data-vaciar>Vaciar la papelera</button>` : `<p class="papelera-vacia">${trazo('<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/>')}La papelera está vacía.</p>`}
</section>`;
    // La foto de lo que era una foto, chiquita.
    for (const caja of app.querySelectorAll('[data-foto]')) fotoComoImagen(caja.dataset.foto).then((foto) => {
        if (!foto || !caja.isConnected) return;
        const url = URL.createObjectURL(foto), im = new Image();
        im.alt = '';
        im.onload = () => {
            caja.replaceChildren(im);
            URL.revokeObjectURL(url);
        };
        im.onerror = () => URL.revokeObjectURL(url);
        im.src = url;
    }).catch(() => {});
    app.onclick = async (e) => {
        const recuperar = e.target.closest('[data-recuperar]')?.dataset.recuperar;
        const borrarYa = e.target.closest('[data-borrar-ya]')?.dataset.borrarYa;
        const vaciar = e.target.closest('[data-vaciar]');
        if (recuperar) {
            const [t, id] = [recuperar.slice(0, 1), recuperar.slice(2)];
            const porque = t === 'r' ? await recuperarRonda(id) : await recuperarItem(id);
            if (porque) alert(porque);
            return pantallaPapelera(app);
        }
        if (borrarYa) {
            const [t, id] = [borrarYa.slice(0, 1), borrarYa.slice(2)];
            if (!confirm('¿Borrarlo ya? No se puede recuperar.')) return;
            if (t === 'r') {
                const r = rondas.find((x) => x.id === id);
                if (r) await borrarRondaDelTodo(r).catch(() => {});
            } else {
                const it = items().find((x) => x.id === id);
                if (it) borrarItem(it);
            }
            return pantallaPapelera(app);
        }
        if (vaciar) {
            if (!confirm(`¿Vaciar la papelera? Se borra${lista.length === 1 ? '' : 'n'} del todo ${lista.length === 1 ? 'lo que hay' : `las ${lista.length} cosas`} y no se puede${lista.length === 1 ? '' : 'n'} recuperar.`)) return;
            for (const it of items()) borrarItem(it);
            for (const r of rondas) await borrarRondaDelTodo(r).catch(() => {});
            return pantallaPapelera(app);
        }
    };
}
