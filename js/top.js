// «El top»: el hincha nombra a los que están en una lista (los goleadores, los más ganadores…) contra reloj,
// y el notero toca los que acierta. Se graba el cuadro de arriba (1080 × 1080); los botones quedan abajo, afuera.
// Rutas: #/top (clubes) · #/top/<club> (elegir la lista, cuántos y el reloj) · #/top/<club>/<lista> (el juego)
//        · #/top/<club>/<lista>/corregir (sumar o restar a mano, por ejemplo un gol de hoy, sin internet)
//        · #/top/<club>/<lista>/elegir (marcar a mano quiénes van, por ejemplo entre empatados)
// Con el MICRÓFONO prendido, cada hincha queda además como ronda (js/rondas.js), con lo que escuchó el micrófono: al
// terminar, MARCAR lleva a la pantalla de marcar, que arma el video limpio del cuadro (js/top-video.js).

import { LISTAS } from './listas.js';
import { medidas } from './pantalla.js';
import { mostrarMarca } from './marca.js';
import { htmlFichas, fichaReloj, fichaSonidos, fichaMicrofono, ICONOS, abrirOpciones, abrirRelojFijo, abrirAjusteComun } from './ajustes.js';
import { sonar, deshacerSonido, empezarPista, anotarResultado, pistaActual, archivoDePista, inicioDePista, puedeCompartir, soloEnviar, compartirArchivo, bajarArchivo } from './sonidos.js';
import { htmlIndicador, conMicrofono, prenderMicrofono, apagarMicrofono, empezarRondaMicrofono, terminarRondaMicrofono, audioEntre, primerasMarcas } from './limpio.js';
import { guardarRonda, comprimirAudio, nombreNuevo } from './rondas.js';
import { abrirCargarVideo, salirDeCargarVideo } from './cargar-video.js';
import { prepararTop, dibujarTop } from './top-video.js';
import { entregar, notaEn, nombreDeArchivo, preguntar } from './compartir.js';
import { avisarBorrado } from './papelera.js';

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const leer = (clave, def) => {
    try {
        const v = JSON.parse(localStorage.getItem(clave));
        return v ?? def;
    } catch {
        return def;
    }
};
const guardar = (clave, v) => {
    try {
        localStorage.setItem(clave, JSON.stringify(v));
    } catch {
        /* no pasa nada */
    }
};
const CLAVE_CANTIDAD = 'pfc:top:cantidad';
const CLAVE_RELOJ = 'pfc:top:reloj';
const CANTIDADES = [5, 7, 10];
const RELOJES = [0, 60, 90, 120, 180];
const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const iconoBajar = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>';
const iconoCompartir = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M5 12v7.5h14V12"/></svg>';
const iconoDeshacer = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/></svg>';
const iconoOnda = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2"/></svg>';
const reloj = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;

// Las correcciones hechas en el celular: { nombre: cuánto se suma o resta }. Quedan solo en ese celular.
const claveAjustes = (slug, id) => `pfc:top:ajustes:${slug}:${id}`;

// La lista con las correcciones, ordenada de nuevo. Los empatados comparten puesto (1, 2, 3, 3, 5…) para decidir
// quién entra en el top; en pantalla se numeran 1, 2, 3, 4… igual, y el empate se ve en el número de goles.
// Si los ítems traen `partidos`, desempatan: con el mismo número, va primero el que jugó más partidos en el club.
export function itemsDe(lista, ajustes = {}) {
    const pj = (x) => x.partidos ?? 0;
    const items = lista.items.map((x, i) => ({ ...x, valor: x.valor + (ajustes[x.nombre] ?? 0), orden: i }));
    items.sort((a, b) => b.valor - a.valor || pj(b) - pj(a) || a.orden - b.orden);
    const antes = (y, x) => y.valor > x.valor || (y.valor === x.valor && pj(y) > pj(x));
    return items.map(({ orden, ...x }) => ({ ...x, puesto: 1 + items.filter((y) => antes(y, x)).length }));
}

// Quiénes van al top, elegidos a mano en este celular: una lista de nombres, o nada si no se eligió.
const claveElegidos = (slug, id) => `pfc:top:elegidos:${slug}:${id}`;

// Los nombres que se juegan: si se eligieron a mano, los elegidos en el orden de la lista (los primeros `n`);
// si no, el corte automático de `recortar`.
export function enJuego(items, elegidos, n) {
    if (!Array.isArray(elegidos)) return recortar(items, n);
    return items.filter((x) => elegidos.includes(x.nombre)).slice(0, n);
}

// En Rondas, «Traer lo que cambió»: los números (con las correcciones hechas acá), los nombres, el título y los colores del
// club como están ahora. Van los mismos nombres que se jugaron; si con los números nuevos cambia el orden, la lista se
// acomoda y cada marca sigue siendo del mismo. null: esa lista ya no está.
export async function aspectoDeTop(r) {
    const g = LISTAS[r.slug];
    const l = g?.listas.find((x) => x.id === r.lista?.id);
    if (!l) return null;
    const ahora = new Map(itemsDe(l, leer(claveAjustes(r.slug, l.id), {})).map((x, lugar) => [x.nombre, { ...x, lugar }]));
    const suyos = r.items.map((x, antes) => ({ antes, x, n: ahora.get(x.nombre) }));
    if (suyos.every((q) => q.n)) suyos.sort((a, b) => a.n.lugar - b.n.lugar);
    const donde = new Map(suyos.map((q, k) => [q.antes, k]));
    return {
        club: { nombre: g.nombre, corto: g.corto, escudo: g.escudo, colores: { ...g.colores } },
        lista: { id: l.id, titulo: l.titulo, cabecera: l.cabecera, corta: l.corta, unidad: l.unidad },
        items: suyos.map(({ x, n }) => (n ? { nombre: n.nombre, corto: n.corto, valor: n.valor } : x)),
        aciertos: r.aciertos.map((a) => ({ ...a, i: donde.get(a.i) ?? a.i }))
    };
}

// Los primeros `n` de la lista. Si en el último lugar hay empate, entran todos los empatados.
export function recortar(items, n) {
    const orden = [...items].sort((a, b) => a.puesto - b.puesto);
    if (orden.length <= n) return orden;
    const corte = orden[n - 1].puesto;
    return orden.filter((x) => x.puesto <= corte);
}

// ---------- Compartir y recibir las listas (PF, 17/12/2026) ----------
// Lo que viaja es lo hecho en este celular sobre las listas de un club: las correcciones de números y los elegidos a
// mano (las listas mismas ya están en la app de cualquiera). Un archivo .json, como las ediciones de «¿Qué equipo
// falta?»; del otro lado se abre con «Recibir listas» en las listas de ese club. Cada lista que llega reemplaza lo que
// había en esa lista; las demás no se tocan.
const FORMATO_TOP = 'pf-cancha-top';
const VERSION_TOP = 1;
function cambiosDe(slug, l) {
    const ajustes = leer(claveAjustes(slug, l.id), {});
    const elegidos = leer(claveElegidos(slug, l.id), null);
    const a = Object.fromEntries(Object.entries(ajustes && typeof ajustes === 'object' ? ajustes : {}).filter(([, v]) => v));
    return { id: l.id, ...(Object.keys(a).length ? { ajustes: a } : {}), ...(Array.isArray(elegidos) ? { elegidos } : {}) };
}
const conCambios = (c) => Boolean(c.ajustes || c.elegidos);
// Lo que llega lo pudo armar cualquiera: quedan solo las listas del club, con nombres que están en cada lista.
export function leerListasTop(texto, slug) {
    let datos;
    try {
        datos = JSON.parse(texto);
    } catch {
        throw new Error('Este archivo no es de listas del Top.');
    }
    if (datos?.formato !== FORMATO_TOP || !Array.isArray(datos.listas)) throw new Error('Este archivo no es de listas del Top.');
    if (!(datos.version <= VERSION_TOP)) throw new Error('Este archivo es de una versión más nueva de PF Cancha: abrí PF Cancha con señal para que se actualice y probá de nuevo.');
    const club = LISTAS[datos.club];
    if (!club || !Object.hasOwn(LISTAS, datos.club)) throw new Error('Este archivo es de un club que no está en esta versión de PF Cancha.');
    if (datos.club !== slug) throw new Error(`Este archivo es de las listas de ${club.nombre}: recibilo desde ahí (Top › ${club.nombre}).`);
    const listas = [];
    for (const c of datos.listas) {
        const l = club.listas.find((x) => x.id === c?.id);
        if (!l || listas.some((x) => x.id === l.id)) continue;
        const nombres = new Set(l.items.map((x) => x.nombre));
        const ajustes = Object.fromEntries(Object.entries(c.ajustes && typeof c.ajustes === 'object' ? c.ajustes : {}).filter(([k, v]) => nombres.has(k) && Number.isInteger(v) && v && Math.abs(v) <= 9999));
        const elegidos = Array.isArray(c.elegidos) ? [...new Set(c.elegidos.filter((n) => typeof n === 'string' && nombres.has(n)))] : null;
        listas.push({ lista: l, ajustes, elegidos });
    }
    if (!listas.length) throw new Error('Este archivo no tiene ninguna lista de este club.');
    return listas;
}
async function recibirListas(app, slug, archivo, decir) {
    let listas;
    try {
        listas = leerListasTop(await archivo.text(), slug);
    } catch (err) {
        return decir(err?.message || 'No se pudo abrir ese archivo.', true);
    }
    const choques = listas.filter(({ lista }) => conCambios(cambiosDe(slug, lista)));
    if (choques.length) {
        const uno = choques.length === 1;
        const que = await preguntar(app, uno ? `Ya cambiaste «${choques[0].lista.titulo}»` : `Ya cambiaste ${choques.length} de estas listas`, [
            ['reemplazar', 'Reemplazar', `Queda lo que llegó. Lo que corregiste o elegiste en ${uno ? 'esa lista' : 'esas listas'} se pierde.`],
            ['cancelar', 'Cancelar', 'No se cambia nada.']
        ]);
        if (que !== 'reemplazar') return decir('No se cambió nada.');
    }
    try {
        for (const { lista, ajustes, elegidos } of listas) {
            localStorage.setItem(claveAjustes(slug, lista.id), JSON.stringify(ajustes));
            if (elegidos) localStorage.setItem(claveElegidos(slug, lista.id), JSON.stringify(elegidos));
            else localStorage.removeItem(claveElegidos(slug, lista.id));
        }
    } catch {
        return decir('No hay lugar en este navegador para guardarlas.', true);
    }
    if (location.hash !== `#/top/${slug}`) return;
    topListas(app, slug);
    notaEn('top-archivo-nota')(`Listo: ${listas.length === 1 ? `llegó «${listas[0].lista.titulo}»` : `llegaron ${listas.length} listas`}.`);
}

// «1 gol», «1 partido», «1 título»: la unidad en singular cuando es uno.
const SINGULAR = { goles: 'gol', partidos: 'partido', títulos: 'título' };
const unidadDe = (n, u) => (n === 1 ? SINGULAR[u] ?? u : u);

// ---------- Elegir el club ----------
export function topClubes(app) {
    const tarjetas = Object.entries(LISTAS).map(([slug, c]) => `<a class="club" href="#/top/${slug}">
  <span class="franjas">${c.franjas.map((col) => `<span style="background: ${col}"></span>`).join('')}</span>
  <strong>${esc(c.corto)}</strong>
  <small>${c.listas.length} ${c.listas.length === 1 ? 'lista' : 'listas'}</small>
</a>`).join('');
    app.innerHTML = `
<section class="pagina">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="marca">PF CANCHA</p></div>
  <p class="paso" style="margin-top: 14px">PASO 1 DE 2</p>
  <h1 class="titulo">Elegí el club</h1>
  <p class="bajada">El hincha nombra a los que están en la lista, contra reloj.</p>
  <div class="clubes">${tarjetas}</div>
</section>`;
    app.onclick = null;
}

// ---------- Elegir la lista, cuántos nombres y el reloj ----------
const iconoAccion = (d) => `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONO_VIDEO = iconoAccion('<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.5l5-3v9l-5-3"/>');
const ICONO_ELEGIR = iconoAccion('<path d="M4 7h11M4 12h11M4 17h7"/><path d="M16 16.5l2 2 3.5-4"/>');
const ICONO_CORREGIR = iconoAccion('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>');
export function topListas(app, slug) {
    const club = LISTAS[slug];
    if (!club) return (location.hash = '#/top');
    const cant = leer(CLAVE_CANTIDAD, 10);
    const seg = leer(CLAVE_RELOJ, 90);
    const cambios = club.listas.map((l) => cambiosDe(slug, l)).filter(conCambios);
    const tarjetas = club.listas.map((l) => {
        const ajustes = leer(claveAjustes(slug, l.id), {});
        const elegidos = leer(claveElegidos(slug, l.id), null);
        const n = enJuego(itemsDe(l, ajustes), elegidos, cant).length;
        const cambios = Object.values(ajustes).filter(Boolean).length;
        // Una sola tarjeta (PF, 21/12/2026: los tres enlaces sueltos en verde «resaltan demasiado» y quedaba confuso):
        // arriba la lista, que se toca para jugar; abajo, apagados y de un renglón, cargar video, elegir y corregir. Si
        // se eligió o se corrigió a mano, lo dice una etiqueta chica al lado de las fechas.
        const marcas = [Array.isArray(elegidos) ? `Elegidos a mano · ${elegidos.length}` : '', cambios ? `Corregida · ${cambios}` : ''].filter(Boolean);
        return `<div class="lista-y-corregir">
<a class="tarjeta-lista" href="#/top/${slug}/${l.id}">
  <span class="datos"><b>${esc(l.titulo)}</b><small>${esc(l.fechas)}</small>${marcas.length ? `<span class="lista-marcas">${marcas.map((x) => `<i>${esc(x)}</i>`).join('')}</span>` : ''}</span>
  <span class="cuantos"><b>${n}</b>${esc(l.unidadJugadores ?? 'jugadores')}</span>
</a>
<div class="lista-acciones">
  <a class="lista-accion" href="#/top/${slug}/${l.id}/video">${ICONO_VIDEO}Cargar video</a>
  <a class="lista-accion" href="#/top/${slug}/${l.id}/elegir">${ICONO_ELEGIR}Elegir</a>
  <a class="lista-accion" href="#/top/${slug}/${l.id}/corregir">${ICONO_CORREGIR}Corregir</a>
</div>
</div>`;
    }).join('');
    app.innerHTML = `
<section class="pagina">
  <div class="arriba"><a class="volver" href="#/club/${slug}">${flecha} Volver</a><p class="marca">${esc(club.corto)}</p></div>
  <p class="paso" style="margin-top: 14px">PASO 2 DE 2</p>
  <h1 class="titulo">¿Qué lista jugamos?</h1>
  <p class="bajada">El hincha nombra a los que están en la lista. Vos tocás los que acierta.</p>
  ${htmlFichas([{ clave: 'cuantos', rotulo: 'CUÁNTOS', valor: `Top ${cant}`, icono: ICONOS.cuantos }, fichaReloj(seg), fichaSonidos(), fichaMicrofono()])}
  <div class="listas-top">${tarjetas}</div>
  <p class="nota">Si hay empate en el último lugar, entran todos los empatados.</p>
  <div class="fila-archivos">${cambios.length ? '<button class="boton gris" type="button" id="top-compartir">Compartir listas</button>' : ''}<label class="boton gris">Recibir listas<input id="top-recibir" type="file" accept=".json,application/json" hidden></label></div>
  <p class="nota">${cambios.length ? `Compartir listas pasa a otro celular lo que corregiste y elegiste a mano (${cambios.length === 1 ? '1 lista' : `${cambios.length} listas`}).` : 'Lo que corrijas o elijas a mano se puede pasar a otro celular con «Compartir listas».'}</p>
  <p class="ronda-nota fila-archivos-nota" id="top-archivo-nota" role="status" hidden></p>
</section>`;
    const decir = notaEn('top-archivo-nota');
    const compartir = document.getElementById('top-compartir');
    if (compartir) compartir.onclick = () => {
        const datos = { formato: FORMATO_TOP, version: VERSION_TOP, fecha: Date.now(), club: slug, listas: cambios };
        const archivo = new File([JSON.stringify(datos)], nombreDeArchivo(`Top ${club.nombre} ${new Date().toISOString().slice(0, 10)}`, 'Top'), { type: 'application/json' });
        entregar(archivo, decir, { que: 'las listas', donde: `Top › ${club.nombre} › «Recibir listas»` });
    };
    document.getElementById('top-recibir').onchange = async (e) => {
        const archivo = e.target.files?.[0];
        e.target.value = '';
        if (archivo) await recibirListas(app, slug, archivo, decir);
    };
    app.onclick = (e) => {
        // Al ir a jugar se prende el micrófono (el iPhone solo lo deja desde un toque) y empieza a escuchar.
        if (e.target.closest('.tarjeta-lista')) {
            if (conMicrofono()) prenderMicrofono();
            return;
        }
        const ajuste = e.target.closest('[data-ajuste]')?.dataset.ajuste;
        if (!ajuste) return;
        const repintar = () => {
            const y = window.scrollY;
            topListas(app, slug);
            window.scrollTo(0, y);
        };
        if (ajuste === 'cuantos') {
            abrirOpciones(app, {
                titulo: 'Cuántos',
                opciones: CANTIDADES.map((n) => ({ valor: n, texto: `Top ${n}`, detalle: `Los ${n} primeros de la lista.` })),
                actual: () => leer(CLAVE_CANTIDAD, 10),
                elegir: (v) => guardar(CLAVE_CANTIDAD, Number(v)),
                nota: 'Si hay empate en el último lugar, entran todos los empatados.',
                alCerrar: repintar
            });
        } else if (ajuste === 'reloj') {
            abrirRelojFijo(app, { relojes: RELOJES, actual: () => leer(CLAVE_RELOJ, 90), elegir: (t) => guardar(CLAVE_RELOJ, t), alCerrar: repintar });
        } else {
            abrirAjusteComun(app, ajuste, repintar);
        }
    };
}

// ---------- Elegir jugadores (por ejemplo, entre empatados) ----------
// Están todos los de la lista, agrupados por número. Se marca quién va; se juegan en el orden de la lista.
export function topElegir(app, slug, id) {
    const club = LISTAS[slug];
    const lista = club?.listas.find((l) => l.id === id);
    if (!lista) return (location.hash = club ? `#/top/${slug}` : '#/top');
    const clave = claveElegidos(slug, id);
    const cant = leer(CLAVE_CANTIDAD, 10);
    const items = itemsDe(lista, leer(claveAjustes(slug, id), {}));
    const guardados = leer(clave, null);
    const elegidos = Array.isArray(guardados) ? guardados : recortar(items, cant).map((x) => x.nombre);
    const enTop = enJuego(items, elegidos, cant).map((x) => x.nombre);
    let grupo = null;
    const filas = items.map((x, i) => {
        const titulo = x.valor !== grupo ? `<p class="grupo-elegir">${x.valor} ${esc(unidadDe(x.valor, lista.unidad)).toUpperCase()}</p>` : '';
        grupo = x.valor;
        const si = elegidos.includes(x.nombre);
        const juega = enTop.includes(x.nombre);
        return `${titulo}<button class="fila-corregir fila-elegir${si ? ' si' : ''}" data-elegir="${esc(x.nombre)}">
  <span class="puesto">${i + 1}</span>
  <span class="datos"><b>${esc(x.nombre)}</b><small>${si ? (juega ? `Va · #${enTop.indexOf(x.nombre) + 1} en el top de ${cant}` : `Elegido, pero queda afuera del top de ${cant}`) : 'Afuera'}</small></span>
  <i>${si ? '✓' : ''}</i>
</button>`;
    }).join('');
    app.innerHTML = `
<section class="pagina">
  <div class="arriba"><a class="volver" href="#/top/${slug}">${flecha} Listas</a><p class="marca">${esc(club.corto)}</p></div>
  <h1 class="titulo" style="margin-top: 14px">Elegir jugadores</h1>
  <p class="bajada">${esc(lista.titulo)}. Marcá quiénes van. Se juegan en este orden: con ${cant} se toman los primeros ${cant} marcados. Queda guardado en este celular.</p>
  <p class="nota" style="margin-top: 10px">Van ${enTop.length} de ${cant}${elegidos.length > cant ? ` · hay ${elegidos.length} marcados: sacá ${elegidos.length - cant} para que entren todos` : ''}</p>
  <div class="lista-corregir">${filas}</div>
  ${Array.isArray(guardados) ? '<button class="boton gris" data-automatico style="flex: none; margin-top: 18px">Volver a la elección automática</button>' : ''}
</section>`;
    app.onclick = (e) => {
        const fila = e.target.closest('[data-elegir]');
        if (fila) {
            const nombre = fila.dataset.elegir;
            guardar(clave, elegidos.includes(nombre) ? elegidos.filter((n) => n !== nombre) : [...elegidos, nombre]);
        } else if (e.target.closest('[data-automatico]')) {
            const antes = localStorage.getItem(clave);
            try {
                localStorage.removeItem(clave);
            } catch {
                /* no pasa nada */
            }
            const hash = location.hash;
            avisarBorrado('Volvió la elección automática', () => {
                if (antes !== null) localStorage.setItem(clave, antes);
                if (location.hash === hash) topElegir(app, slug, id);
                return '';
            });
        } else {
            return;
        }
        const y = window.scrollY;
        topElegir(app, slug, id);
        window.scrollTo(0, y);
    };
}

// ---------- Cargar un video ya grabado (PF, 18/12/2026: «en todos los formatos agreguemos lo de cargar video») ----------
// La pantalla es la de js/cargar-video.js, la misma que ¿Qué equipo falta?; acá va el motor del top: los que se juegan
// (los mismos que A jugar: el top elegido, con los elegidos a mano), y como en la cancha el hincha los nombra en
// cualquier orden, así que hay un botón por cada uno y se toca el que nombró. Sin reloj: los tiempos son los del video,
// y el top termina con TERMINÓ (tecla T) o, si no se marca, 3 s después del último nombrado. Si se pasó uno, se
// vuelve atrás y se toca: la marca va sola a su lugar.
export function topVideo(app, slug, id) {
    salirDeCargarVideo();
    const g = LISTAS[slug];
    const l = g?.listas.find((x) => x.id === id);
    if (!l) return (location.hash = g ? `#/top/${slug}` : '#/top');
    const enTop = enJuego(itemsDe(l, leer(claveAjustes(slug, id), {})), leer(claveElegidos(slug, id), null), leer(CLAVE_CANTIDAD, 10));
    const items = enTop.map(({ nombre, corto, valor }) => ({ nombre, corto, valor }));
    const club = { nombre: g.nombre, corto: g.corto, escudo: g.escudo, colores: { ...g.colores } };
    const lista = { id: l.id, titulo: l.titulo, cabecera: l.cabecera, corta: l.corta, unidad: l.unidad };
    return abrirCargarVideo(app, {
        juego: 'top',
        rotulo: `EL TOP · ${l.titulo.toUpperCase()}`,
        volver: { texto: 'Listas', hash: `#/top/${slug}` },
        lista: items,
        cara: () => '',
        queAparece: null,
        botones: [{ cat: 'si', texto: 'NOMBRÓ', color: '#16a34a' }],
        elegir: { texto: (x) => x.corto || x.nombre, detalle: (x) => `${x.valor} ${unidadDe(x.valor, l.unidad)}`, color: () => '#16a34a' },
        termina: true,
        textos: {
            bajada: 'Para un video que ya grabaste. Lo mirás con el top al lado y, cada vez que el hincha nombra a uno, tocás su botón (en el orden en que los dice). Después lo ajustás en Rondas y armás el video.',
            nota: 'Son los del top, en el orden de la lista; el hincha los puede decir en cualquier orden.',
            paso1: 'Cuando el hincha nombra a uno del top, tocá su botón; cuando termina, TERMINÓ',
            sola: () => 'Los que no diga se ven con TERMINÓ (si no la marcás, 3 s después del último)',
            tecla: 'el que nombró'
        },
        tablero: { ancho: 1080, alto: 1080 },
        ronda: ({ aciertos, final }) => ({ slug, club, lista, items, seg: 0, fin: final, final, aciertos: aciertos.map((a) => ({ i: a.k, toque: a.toque, momento: a.momento, movido: false })) }),
        preparar: prepararTop,
        dibujar: (c, t, r) => dibujarTop(c, t, r)
    });
}

// ---------- Corregir números (por ejemplo, un gol de hoy) ----------
export function topCorregir(app, slug, id) {
    const club = LISTAS[slug];
    const lista = club?.listas.find((l) => l.id === id);
    if (!lista) return (location.hash = club ? `#/top/${slug}` : '#/top');
    const clave = claveAjustes(slug, id);
    const ajustes = leer(clave, {});
    const filas = itemsDe(lista, ajustes).map((x, i) => {
        const d = ajustes[x.nombre] ?? 0;
        return `<div class="fila-corregir">
  <span class="puesto">${i + 1}</span>
  <span class="datos"><b>${esc(x.nombre)}</b>${d ? `<small class="${d > 0 ? 'mas' : 'menos'}">${d > 0 ? '+' : ''}${d} en este celular</small>` : ''}</span>
  <button data-menos="${esc(x.nombre)}" aria-label="Restar uno a ${esc(x.nombre)}">−</button>
  <span class="valor">${x.valor}</span>
  <button data-mas="${esc(x.nombre)}" aria-label="Sumar uno a ${esc(x.nombre)}">+</button>
</div>`;
    }).join('');
    const hay = Object.values(ajustes).some(Boolean);
    app.innerHTML = `
<section class="pagina">
  <div class="arriba"><a class="volver" href="#/top/${slug}">${flecha} Listas</a><p class="marca">${esc(club.corto)}</p></div>
  <h1 class="titulo" style="margin-top: 14px">Corregir números</h1>
  <p class="bajada">${esc(lista.titulo)}. Si hoy hizo un gol, tocá + y la lista se ordena sola. Queda guardado en este celular y anda sin señal.</p>
  <div class="lista-corregir">${filas}</div>
  ${hay ? '<button class="boton gris" data-limpiar>Volver a los números de la lista</button>' : ''}
  <p class="nota">Solo están los de la lista. Si alguien de afuera entra al top, avisá para sumarlo.</p>
</section>`;
    app.onclick = (e) => {
        const mas = e.target.closest('[data-mas]');
        const menos = e.target.closest('[data-menos]');
        if (mas || menos) {
            const nombre = (mas || menos).dataset[mas ? 'mas' : 'menos'];
            const actual = leer(clave, {});
            const d = (actual[nombre] ?? 0) + (mas ? 1 : -1);
            if (d) actual[nombre] = d;
            else delete actual[nombre];
            guardar(clave, actual);
        } else if (e.target.closest('[data-limpiar]')) {
            const antes = leer(clave, {});
            guardar(clave, {});
            const hash = location.hash;
            avisarBorrado('Volvieron los números de la lista', () => {
                guardar(clave, antes);
                if (location.hash === hash) topCorregir(app, slug, id);
                return '';
            });
        } else {
            return;
        }
        const y = window.scrollY;
        topCorregir(app, slug, id);
        window.scrollTo(0, y);
    };
}

// ---------- El juego ----------
let juego = null;
let guardando = 0; // rondas que todavía esperan su audio (se guardan 2,6 s después de terminar)

// Al salir del juego se apaga el micrófono; si una ronda todavía espera su audio, se apaga cuando se guarda.
function apagarSiSeFue() {
    if (!juego && !guardando) apagarMicrofono();
}

export function salirDeTop() {
    if (!juego) return;
    clearInterval(juego.intervalo);
    removeEventListener('resize', pintar);
    visualViewport?.removeEventListener('resize', pintar);
    document.body.style.overflow = '';
    juego = null;
    apagarSiSeFue();
}

export function topJugar(app, slug, id) {
    const club = LISTAS[slug];
    const lista = club?.listas.find((l) => l.id === id);
    if (!lista) return (location.hash = club ? `#/top/${slug}` : '#/top');
    const items = enJuego(itemsDe(lista, leer(claveAjustes(slug, id), {})), leer(claveElegidos(slug, id), null), leer(CLAVE_CANTIDAD, 10));
    const seg = leer(CLAVE_RELOJ, 90);
    juego = { slug, club, lista, items, seg, t: seg, dichos: [], corriendo: false, fin: false, intervalo: 0, efectos: null, toques: [], finHora: 0, ronda: null };
    document.body.style.overflow = 'hidden';
    app.innerHTML = '<div class="escena"><div class="lienzo" id="lienzo"></div></div>';
    app.onclick = tocar;
    addEventListener('resize', pintar);
    visualViewport?.addEventListener('resize', pintar);
    juego.intervalo = setInterval(correr, 1000);
    pintar();
}

function correr() {
    const g = juego;
    if (!g || !g.corriendo || g.fin || !g.seg) return;
    g.t -= 1;
    if (g.t <= 0) {
        g.t = 0;
        sonar('tiempo');
        terminar();
        return;
    }
    if (g.t <= 5) sonar('tic');
    pintarCabeza();
}

function arrancar() {
    const g = juego;
    g.corriendo = true;
    if (conMicrofono()) {
        prenderMicrofono();
        empezarRondaMicrofono();
    }
    empezarPista(g.slug);
    // El reloj baja justo cada segundo desde que arranca (así coincide con el video limpio).
    clearInterval(g.intervalo);
    g.intervalo = setInterval(correr, 1000);
    mostrarMarca();
}

function terminar() {
    const g = juego;
    g.corriendo = false;
    g.fin = true;
    g.finHora = performance.now();
    anotarResultado(`${g.lista.cabecera} · nombró ${g.dichos.length} de ${g.items.length}`);
    prepararPista(g);
    guardarLaRonda(g);
    pintar();
}

// La ronda se guarda un rato después de terminar, para que entre la cola del audio (desde 4 segundos antes de la
// marca hasta 2,5 después del final). Se guarda aunque ya se haya tocado OTRO HINCHA.
function guardarLaRonda(g) {
    if (!g.toques.length) return;
    const inicio = inicioDePista();
    const fin = g.finHora;
    const p = pistaActual();
    const fecha = p?.fecha ?? Date.now();
    const toques = g.toques.map((x) => Math.round(x.hora - inicio) / 1000);
    const marcas = primerasMarcas(toques);
    const aciertos = g.toques.map((x, k) => ({ i: x.i, toque: toques[k], momento: marcas[k], movido: false }));
    const items = g.items.map(({ nombre, corto, valor }) => ({ nombre, corto, valor }));
    const club = { nombre: g.club.nombre, corto: g.club.corto, escudo: g.club.escudo, colores: { ...g.club.colores } };
    const lista = { id: g.lista.id, titulo: g.lista.titulo, cabecera: g.lista.cabecera, corta: g.lista.corta, unidad: g.lista.unidad };
    const eventos = (p?.eventos ?? []).map((e) => ({ ...e }));
    const esta = { estado: 'guardando' };
    g.ronda = esta;
    guardando += 1;
    setTimeout(async () => {
        const a = conMicrofono() ? audioEntre(inicio - 4000, fin + 2500) : null;
        if (!juego?.corriendo) terminarRondaMicrofono(); // si ya arrancó otro hincha, el micrófono sigue con ese
        guardando -= 1;
        apagarSiSeFue();
        const ronda = { id: `top-${fecha}`, juego: 'top', fecha, pista: p?.id ?? null, nombre: await nombreNuevo(fecha), slug: g.slug, club, lista, items, seg: g.seg, fin: Math.round(fin - inicio) / 1000, aciertos, eventos, video: false };
        try {
            await guardarRonda(ronda, a ? comprimirAudio({ ...a, desde: -4 }) : null);
            Object.assign(esta, { estado: 'guardada', id: ronda.id });
        } catch {
            esta.estado = 'no';
        }
        if (juego === g && g.ronda === esta) pintar();
    }, 2600);
}

function tocar(e) {
    const g = juego;
    if (!g) return;
    const boton = e.target.closest('[data-item]');
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    if (boton) {
        const i = Number(boton.dataset.item);
        if (g.fin || g.dichos.includes(i)) return;
        if (!g.corriendo) arrancar();
        g.dichos.push(i);
        g.toques.push({ i, hora: performance.now() });
        sonar('si');
        if (g.dichos.length === g.items.length) return terminar();
    } else if (accion === 'deshacer') {
        if (g.fin || !g.dichos.length) return;
        g.dichos.pop();
        g.toques.pop();
        deshacerSonido();
    } else if (accion === 'principal') {
        if (g.fin) {
            Object.assign(g, { t: g.seg, dichos: [], corriendo: false, fin: false, efectos: null, toques: [], finHora: 0, ronda: null });
        } else if (g.corriendo) {
            return terminar();
        } else {
            arrancar();
        }
    } else if (accion === 'bajar' || accion === 'compartir') {
        const archivo = g.efectos?.archivo;
        if (archivo) accion === 'bajar' ? bajarArchivo(archivo) : compartirArchivo(archivo);
        return;
    } else {
        return;
    }
    pintar();
}

// La pista se arma apenas termina, para que BAJAR y ENVIAR la tengan lista en el mismo toque.
function prepararPista(g) {
    const p = pistaActual();
    if (g.efectos || !p) return;
    g.efectos = { estado: 'armando' };
    archivoDePista(p)
        .catch(() => null)
        .then((archivo) => {
            if (juego !== g || g.efectos?.estado !== 'armando') return;
            g.efectos = archivo ? { estado: 'listo', archivo } : { estado: 'no' };
            pintar();
        });
}

// Lo que tapan la hora y la batería arriba, y la barra de inicio abajo, en píxeles de la pantalla.
function medirSeguro() {
    const p = document.createElement('div');
    p.style.cssText = 'position:fixed;left:0;top:0;width:1px;visibility:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
    document.body.append(p);
    const cs = getComputedStyle(p);
    const r = { arriba: parseFloat(cs.paddingTop) || 0, abajo: parseFloat(cs.paddingBottom) || 0 };
    p.remove();
    return r;
}

function pintarCabeza() {
    const el = document.getElementById('top-reloj');
    if (el && juego) el.outerHTML = pildora(juego);
}

function pildora(g) {
    if (g.fin) return '<p class="top-pildora" id="top-reloj" style="background:#19e065;color:#0b0b0b"><span>TERMINÓ</span></p>';
    if (!g.seg) return '<p class="top-pildora" id="top-reloj" hidden></p>';
    const urgente = g.t <= 15;
    return `<p class="top-pildora" id="top-reloj" style="background:${urgente ? '#ff4757' : '#0b0b0b'}"><span>${reloj(g.t)}</span></p>`;
}

function pintar() {
    const g = juego;
    const lienzo = document.getElementById('lienzo');
    if (!g || !lienzo) return;
    const c = g.club.colores;

    // Los mismos límites que ¿Se va o se queda?, que andan bien en el iPhone: el alto que se ve es el menor entre
    // innerHeight y visualViewport, sin sumar ni restar franjas (con el celular acostado y girado, los de parado).
    const vista = medidas();
    const s = Math.min(vista.ancho, 520) / 390;
    const H = vista.alto / s;
    lienzo.style.transform = `scale(${s})`;
    lienzo.style.left = `${(vista.ancho - 390 * s) / 2}px`;
    lienzo.style.height = `${H}px`;

    const n = g.items.length;
    const max = Math.max(...g.items.map((x) => x.valor));
    // Con menos nombres, filas más altas y letra más grande.
    const alto = Math.min(n <= 5 ? 52 : n <= 7 ? 46 : 40, Math.floor((390 - 92 - 12 - (n - 1) * 4) / n));
    const letra = n <= 5 ? 24 : n <= 8 ? 20 : 15;
    const filas = g.items.map((x, i) => {
        const dicho = g.dichos.includes(i);
        const visto = dicho || g.fin;
        const nuevo = dicho && i === g.dichos[g.dichos.length - 1] && !g.fin;
        return `<div class="top-fila${nuevo ? ' nuevo' : ''}" style="height:${alto}px">
  <span class="top-num" style="width:${alto}px;font-size:${letra}px">${i + 1}</span>
  <div class="top-pista" style="background:${c.pista ?? '#f3f3f3'}">
    <div class="top-barra" style="width:${visto ? Math.max(38, Math.round((x.valor / max) * 100)) : 0}%;background:${dicho ? c.barra : '#9a9a9a'}"></div>
    <p class="top-nombre" style="font-size:${letra}px;color:${visto ? '#ffffff' : c.pregunta ?? 'rgba(11,11,11,0.35)'}">${visto ? esc(x.corto) : '?'}</p>
    ${visto ? `<p class="top-valor" style="font-size:${letra}px">${x.valor}</p>` : ''}
  </div>
</div>`;
    }).join('');

    // Abajo, lo que no se graba: los nombres para tocar, en dos columnas. ARRANCAR / TERMINAR / OTRO HINCHA va arriba
    // a la derecha, y deshacer y la pista de efectos, a la derecha de la frase de ayuda: así abajo hay lugar para todos.
    // En el iPhone la página va por debajo de la hora y la batería, y ahí el sistema pone un difuminado:
    // todo baja lo que mide esa franja, más un margen, para que el cuadro que se graba quede limpio.
    // Todo va pegado abajo (los nombres terminan 12 antes del final de lo que se ve) y lo que sobra queda arriba,
    // como en ¿Se va o se queda?, donde el cuadro queda lejos de la hora. Arriba, nunca menos de 64 (la franja de
    // la hora mide unos 59 en el iPhone con isla), ni menos de lo que el celular dice que tapa.
    const filasBotones = Math.ceil(n / 2);
    // TERMINAR va arriba a la derecha mientras se juega. ARRANCAR y OTRO HINCHA van en el centro, encima de los
    // nombres (que quedan atrás, apagados): así los nombres tienen siempre todo el lugar de abajo.
    const enElCentro = !g.corriendo;
    const necesita = 56 + 390 + 40 + filasBotones * 44 + (filasBotones - 1) * 6 + 12;
    const franja = medirSeguro().arriba;
    const tope = Math.max(franja ? Math.round(franja / s) + 6 : 64, Math.round(H - necesita));
    const cuadro = tope + 56;
    const arriba = cuadro + 430;
    const fondo = H - 12;
    const altoBoton = Math.max(28, Math.min(52, Math.floor((fondo - arriba - (filasBotones - 1) * 6) / filasBotones)));
    const botones = g.items.map((x, i) => {
        const dicho = g.dichos.includes(i);
        return `<button class="top-boton${dicho ? ' dicho' : ''}${g.fin && !dicho ? ' apagado' : ''}" data-item="${i}" style="height:${altoBoton}px">
  <span><b>${esc(x.nombre)}</b><small>#${i + 1} · ${x.valor} ${esc(unidadDe(x.valor, g.lista.unidad))}</small></span><i>${dicho ? '✓' : ''}</i>
</button>`;
    }).join('');
    const ef = g.efectos;
    const r = g.fin ? g.ronda : null;
    const marcar = r?.estado === 'guardada' ? `<a class="top-accion marcar" href="#/rondas/${encodeURIComponent(r.id)}">${iconoOnda}MARCAR</a>`
        : r?.estado === 'guardando' ? `<button class="top-accion marcar" disabled>${iconoOnda}…</button>` : '';
    const acciones = g.fin
        ? marcar + (ef?.archivo
            ? `${soloEnviar(ef.archivo) ? '' : `<button class="top-accion" data-accion="bajar">${iconoBajar}BAJAR</button>`}${puedeCompartir(ef.archivo) ? `<button class="top-accion" data-accion="compartir">${iconoCompartir}ENVIAR</button>` : ''}`
            : ef?.estado === 'armando' ? '<button class="top-accion" disabled>…</button>' : '')
        : g.dichos.length ? `<button class="top-accion" data-accion="deshacer">${iconoDeshacer}DESHACER</button>` : '';
    const principal = g.fin ? ['OTRO HINCHA', '#19e065'] : g.corriendo ? ['TERMINAR', '#ff4757'] : [g.seg ? 'ARRANCAR EL RELOJ' : 'ARRANCAR', '#19e065'];
    const ayuda = g.fin ? 'TERMINÓ · EN GRIS, LOS QUE FALTARON' : g.corriendo || !g.seg ? 'TOCÁ EL NOMBRE QUE DIJO' : 'ARRANCA CON EL PRIMER NOMBRE';

    lienzo.innerHTML = `
<div class="top-arriba" style="top:${tope}px">
  <a class="top-volver" href="#/top/${g.slug}" aria-label="Volver a las listas">${flecha}</a>
  ${conMicrofono() ? htmlIndicador('en-pie top-mic') : ''}
  <div><p>${esc(g.lista.titulo)}</p><small style="color:${c.acento}">${esc(g.club.nombre.toUpperCase())}</small></div>
  ${enElCentro ? '<span class="top-hueco"></span>' : `<button class="top-principal" data-accion="principal" style="background:${principal[1]}">${principal[0]}</button>`}
</div>
<div class="top-cuadro" style="top:${cuadro}px;background:${c.fondo}">
  <div class="top-sombra"></div>
  <img class="top-escudo" src="${g.club.escudo}" alt="${esc(g.club.nombre)}">
  <div class="top-placa" style="box-shadow:5px 5px 0 ${c.sombra}">
    <span class="titulo">${esc(g.lista.cabecera)}</span>
    <span class="cuenta">${g.dichos.length}<span style="color:${c.acento}">/${n}</span></span>
  </div>
  <div class="top-tiras">
    <p class="top-epoca" style="background:${c.tira};color:${c.tiraTxt};box-shadow:3px 3px 0 ${c.sombraTira}"><span>${esc(g.lista.corta)}</span></p>
    ${pildora(g)}
  </div>
  <div class="top-filas">${filas}</div>
</div>
<div class="top-ayuda" style="top:${cuadro + 396}px"><p>${ayuda}</p><div>${acciones}</div></div>
<div class="top-botones${altoBoton < 36 ? ' compactos' : ''}${enElCentro ? ' detras' : ''}" style="top:${arriba}px;grid-template-rows:repeat(${filasBotones}, ${altoBoton}px)">${botones}</div>
${enElCentro ? `<button class="top-principal centro" data-accion="principal" style="top:${Math.round((arriba + fondo) / 2 - 30)}px;background:${principal[1]}">${principal[0]}</button>` : ''}`;
}
