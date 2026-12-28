// El taller de gráficas: la biblioteca (sus tandas, la lista y subir fotos).
// Es una parte de js/taller.js (partido el 25/12/2026). Importa de la base (js/taller-base.js) y de las partes de más abajo; lo que necesita
// de más arriba lo pide por `pantalla`, el registro de la base.

import { BANDERAS } from './banderas.js';
import { guardarFoto } from './rondas.js';
import { preguntar, notaEn } from './compartir.js';
import { abrirHoja } from './ajustes.js';
import { prepararAutomatica, encuadreAutomatico } from './automatica.js';
import { pintarDibujoAro } from './dibujos-aro.js';
import { leerJugadores, guardarJugadores, guardarTanda, encuadreInicial, limitar, nuevoId, claveFoto, vistas } from './taller-imagenes.js';
import { sinTildes, ORDEN, NOMBRES_TANDAS, esc, app, elegidos, flecha, ponerElegidos, buscar, ponerBuscar, filtroPais, ponerFiltroPais, htmlMinis, ULTIMO_PAIS, ponerPorSubir, porSubir, LADO_VISTA, achicada, fotoParaGuardar, ponerActual, pantalla } from './taller-base.js';
import { cartelAviso } from './cartel.js';

// ---------- Las tandas de la biblioteca ----------
// PF, 21/12/2026: armando una tanda, los jugadores se le mezclaban con el resto (la biblioteca iba por orden
// alfabético). Ahora van por tanda, la última arriba de todo, y adentro en el orden en que se subieron. Cada jugador
// lleva su `grupo` ('g' y la hora en que arrancó); los que no lo tienen lo toman por la hora en que se subieron: lo que
// se sube con menos de dos horas de diferencia es la misma tanda.
const CORTE_TANDA = 2 * 3600 * 1000;
export const horaDe = (j) => Number(j.fecha) || 0;
function conGrupos() {
    const lista = leerJugadores();
    if (lista.every((j) => typeof j.grupo === 'string')) return lista;
    let antes = null;
    const grupos = new Map();
    for (const j of lista.slice().sort((a, b) => horaDe(a) - horaDe(b))) {
        const grupo = typeof j.grupo === 'string' ? j.grupo : antes && horaDe(j) - horaDe(antes) <= CORTE_TANDA ? grupos.get(antes.id) : `g${horaDe(j)}`;
        grupos.set(j.id, grupo);
        antes = j;
    }
    const nueva = lista.map((j) => ({ ...j, grupo: grupos.get(j.id) }));
    guardarJugadores(nueva);
    return nueva;
}
const porNombre = (a, b) => sinTildes(a.nombre).localeCompare(sinTildes(b.nombre));
function gruposDe(lista) {
    const grupos = new Map();
    for (const j of lista) {
        if (!grupos.has(j.grupo)) grupos.set(j.grupo, { id: j.grupo, hora: Number(j.grupo.slice(1)) || 0, jugadores: [] });
        const g = grupos.get(j.grupo);
        g.jugadores.push(j);
        g.hora = Math.max(g.hora, horaDe(j));
    }
    const out = [...grupos.values()].sort((a, b) => b.hora - a.hora);
    for (const g of out) g.jugadores.sort((a, b) => horaDe(a) - horaDe(b));
    return out;
}
function ordenBiblioteca() {
    try {
        return localStorage.getItem(ORDEN) === 'az' ? 'az' : 'tandas';
    } catch {
        return 'tandas';
    }
}
// Los jugadores en el orden en que se ven: así pasan también a «Ajustar» y «Ver juntos».
const enOrden = () => (ordenBiblioteca() === 'az' ? conGrupos().sort(porNombre) : gruposDe(conGrupos()).flatMap((g) => g.jugadores));
function nombresTandas() {
    try {
        const v = JSON.parse(localStorage.getItem(NOMBRES_TANDAS));
        return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    } catch {
        return {};
    }
}
function nombreTanda(g) {
    const puesto = nombresTandas()[g.id];
    if (typeof puesto === 'string' && puesto.trim()) return puesto;
    if (!g.hora) return 'Sin fecha';
    const d = new Date(g.hora), hoy = new Date(), ayer = new Date();
    ayer.setDate(ayer.getDate() - 1);
    const hora = d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
    if (d.toDateString() === hoy.toDateString()) return `Hoy, ${hora}`;
    if (d.toDateString() === ayer.toDateString()) return `Ayer, ${hora}`;
    return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', ...(d.getFullYear() === hoy.getFullYear() ? {} : { year: 'numeric' }) });
}
function nombrarTanda(g) {
    const poner = () => {
        const nombres = nombresTandas();
        const v = document.getElementById('taller-tanda-nombre')?.value.trim().slice(0, 40) ?? '';
        if (v) nombres[g.id] = v;
        else delete nombres[g.id];
        try {
            localStorage.setItem(NOMBRES_TANDAS, JSON.stringify(nombres));
        } catch {
            cartelAviso('No se pudo guardar: el celular no tiene lugar.');
        }
        return 'cerrar';
    };
    abrirHoja(app, {
        armar: () => ({
            titulo: 'El nombre de la tanda',
            cuerpo: `<label class="taller-campo"><span>Nombre (vacío, la fecha)</span><input type="text" id="taller-tanda-nombre" value="${esc(nombresTandas()[g.id] ?? '')}" placeholder="Defensores de Maxi López" maxlength="40" autocomplete="off"></label>
  <button type="button" class="boton hoja-listo" data-guardar>Guardar</button>`
        }),
        tocar: (e) => (e.target.closest('[data-guardar]') ? poner() : undefined),
        alCerrar: pantallaBiblioteca
    });
    setTimeout(() => document.getElementById('taller-tanda-nombre')?.focus(), 50);
}
// Pasar los elegidos a otra tanda, o a una nueva.
async function moverATanda() {
    const lista = conGrupos();
    const grupos = gruposDe(lista);
    const que = await preguntar(app, `Pasar ${elegidos.size === 1 ? 'el elegido' : `los ${elegidos.size} elegidos`} a…`, [
        ['nueva', 'Una tanda nueva', 'Queda arriba de todo.'],
        ...grupos.map((g) => [g.id, nombreTanda(g), `${g.jugadores.length} ${g.jugadores.length === 1 ? 'jugador' : 'jugadores'}`])
    ]);
    if (que === 'cancelar') return;
    const grupo = que === 'nueva' ? `g${Date.now()}` : que;
    guardarJugadores(lista.map((j) => (elegidos.has(j.id) ? { ...j, grupo } : j)));
    pantallaBiblioteca();
}

// ---------- La biblioteca ----------
export function pantallaBiblioteca() {
    const todos = conGrupos();
    const porTandas = ordenBiblioteca() === 'tandas';
    const grupos = porTandas ? gruposDe(todos) : [];
    ponerElegidos(new Set([...elegidos].filter((id) => todos.some((j) => j.id === id))));
    const paises = [...new Set(todos.map((j) => j.pais).filter(Boolean))].sort((a, b) => sinTildes(a).localeCompare(sinTildes(b)));
    if (filtroPais && !paises.includes(filtroPais)) ponerFiltroPais('');
    const orden = porTandas ? grupos.flatMap((g) => g.jugadores) : todos.slice().sort(porNombre);
    const pasa = (j) => (!filtroPais || j.pais === filtroPais) && (!buscar || sinTildes(j.nombre).includes(sinTildes(buscar)));
    const visibles = () => orden.filter(pasa);
    const textoTodos = () => {
        const v = visibles();
        return v.length && v.every((j) => elegidos.has(j.id)) ? 'No elegir ninguno' : `Elegir ${v.length === todos.length ? 'todos' : `los ${v.length} que se ven`}`;
    };
    app.innerHTML = `
<section class="pagina taller">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="marca">PF CANCHA</p></div>
  <h1 class="titulo">Taller de gráficas</h1>
  <p class="bajada">${todos.length ? `${todos.length} ${todos.length === 1 ? 'jugador' : 'jugadores'} en la biblioteca. ` : ''}Subís la foto del jugador, la acomodás en el círculo con la bandera y sale el PNG como el de Canva. Tocá los jugadores para elegirlos y ajustarlos o guardarlos.</p>
  <div class="taller-herramientas">
  <label class="boton taller-subir">+ Subir fotos<input id="taller-archivos" type="file" accept="image/*" multiple hidden></label>
  ${todos.length ? `<div class="taller-filtros">
    <input id="taller-buscar" type="search" placeholder="Buscar jugador" aria-label="Buscar jugador" value="${esc(buscar)}" autocomplete="off">
    <select id="taller-filtro" aria-label="Filtrar por país"><option value="">Todos</option>${paises.map((p) => `<option${p === filtroPais ? ' selected' : ''}>${esc(p)}</option>`).join('')}</select>
  </div>
  <div class="taller-elegir"><span class="taller-orden" role="radiogroup" aria-label="Orden"><button type="button" class="chip${porTandas ? ' activo' : ''}" role="radio" aria-checked="${porTandas}" data-orden="tandas">Por tanda</button><button type="button" class="chip${porTandas ? '' : ' activo'}" role="radio" aria-checked="${!porTandas}" data-orden="az">A–Z</button></span><button type="button" class="ronda-texto" data-mover-tanda${porTandas && elegidos.size ? '' : ' hidden'}>Mover a…</button><button type="button" class="ronda-texto" data-todos>${textoTodos()}</button></div>` : ''}
  </div>
  ${todos.length ? `${porTandas ? `<div id="taller-grilla">${grupos.map((g) => `<section class="taller-grupo" data-grupo="${esc(g.id)}">
    <div class="taller-grupo-cabeza"><h2>${esc(nombreTanda(g))}</h2><small>${g.jugadores.length}</small><button type="button" class="ronda-texto" data-nombrar>Nombre</button><button type="button" class="ronda-texto" data-elegir-grupo>Elegir</button></div>
    <div class="taller-grilla">${htmlMinis(g.jugadores, { marcados: elegidos })}</div>
  </section>`).join('')}</div>` : `<div class="taller-grilla" id="taller-grilla">${htmlMinis(orden, { marcados: elegidos })}</div>`}
  <p class="nota" id="taller-ninguno" hidden>No hay jugadores con ese nombre o ese país.</p>` : '<p class="nota">Todavía no hay jugadores. Empezá subiendo las fotos.</p>'}
  <h2 class="rotulo">Pasar la biblioteca</h2>
  <div class="taller-pasar">
    ${todos.length ? '<button type="button" class="boton gris" id="taller-compartir">Compartir biblioteca</button>' : ''}
    <label class="boton gris">Recibir biblioteca<input id="taller-recibir" type="file" accept=".json,application/json" hidden></label>
  </div>
  <p class="nota" id="taller-nota" hidden></p>
  <div class="taller-espacio"></div>
  <div class="barra-abajo" id="taller-barra"${elegidos.size ? '' : ' hidden'}><div>
    <p class="contador"><b>${elegidos.size}</b><br>${elegidos.size === 1 ? 'elegido' : 'elegidos'}</p>
    <button type="button" class="boton gris taller-ver" data-ir="tanda">Ver juntos</button>
    <button type="button" class="boton" data-ir="ajustar">Ajustar</button>
  </div></div>
</section>`;
    const grilla = document.getElementById('taller-grilla');
    const filtrar = () => {
        if (!grilla) return;
        for (const b of grilla.querySelectorAll('[data-jugador]')) b.hidden = !pasa(orden.find((j) => j.id === b.dataset.jugador) ?? {});
        for (const s of grilla.querySelectorAll('[data-grupo]')) s.hidden = !s.querySelector('[data-jugador]:not([hidden])');
        const ninguno = document.getElementById('taller-ninguno');
        if (ninguno) ninguno.hidden = visibles().length > 0;
        const bt = app.querySelector('[data-todos]');
        if (bt) bt.textContent = textoTodos();
    };
    if (grilla) {
        pantalla.pintarMinis(grilla, orden);
        filtrar();
    }
    document.getElementById('taller-archivos').onchange = (e) => elegirFotos([...e.target.files]);
    const campoBuscar = document.getElementById('taller-buscar');
    if (campoBuscar) {
        campoBuscar.oninput = () => {
            ponerBuscar(campoBuscar.value);
            filtrar();
        };
    }
    const filtro = document.getElementById('taller-filtro');
    if (filtro) filtro.onchange = () => {
        ponerFiltroPais(filtro.value);
        filtrar();
    };
    const decir = notaEn('taller-nota');
    document.getElementById('taller-recibir').onchange = (e) => {
        const archivo = e.target.files?.[0];
        e.target.value = '';
        if (archivo) pantalla.recibirBiblioteca(archivo, decir);
    };
    const compartir = document.getElementById('taller-compartir');
    if (compartir) compartir.onclick = () => pantalla.compartirBiblioteca(compartir, decir);
    // Elegir (o soltar, si ya estaban todos) los de una lista: los que se ven o los de una tanda.
    const elegirLista = (v) => {
        const ya = v.length && v.every((j) => elegidos.has(j.id));
        for (const j of v) {
            if (ya) elegidos.delete(j.id);
            else elegidos.add(j.id);
        }
        for (const b of grilla.querySelectorAll('[data-jugador]')) {
            b.classList.toggle('elegido', elegidos.has(b.dataset.jugador));
            b.setAttribute('aria-pressed', String(elegidos.has(b.dataset.jugador)));
        }
        actualizarBarra(textoTodos());
    };
    app.onclick = (e) => {
        const nuevoOrden = e.target.closest('[data-orden]')?.dataset.orden;
        if (nuevoOrden) {
            try {
                localStorage.setItem(ORDEN, nuevoOrden);
            } catch {
                /* sigue con el de antes */
            }
            return pantallaBiblioteca();
        }
        const grupo = grupos.find((g) => g.id === e.target.closest('[data-grupo]')?.dataset.grupo);
        if (grupo && e.target.closest('[data-nombrar]')) return nombrarTanda(grupo);
        if (grupo && e.target.closest('[data-elegir-grupo]')) return elegirLista(grupo.jugadores.filter(pasa));
        if (e.target.closest('[data-mover-tanda]')) return moverATanda();
        const b = e.target.closest('[data-jugador]');
        if (b) {
            const id = b.dataset.jugador;
            if (elegidos.has(id)) elegidos.delete(id);
            else elegidos.add(id);
            b.classList.toggle('elegido', elegidos.has(id));
            b.setAttribute('aria-pressed', String(elegidos.has(id)));
            return actualizarBarra(textoTodos());
        }
        if (e.target.closest('[data-todos]')) return elegirLista(visibles());
        const ir = e.target.closest('[data-ir]')?.dataset.ir;
        if (ir && elegidos.size) {
            guardarTanda(enOrden().filter((j) => elegidos.has(j.id)).map((j) => j.id));
            location.hash = `#/taller/${ir}`;
        }
    };
}
function actualizarBarra(textoTodos) {
    const barra = document.getElementById('taller-barra');
    if (!barra) return;
    barra.hidden = !elegidos.size;
    const c = barra.querySelector('.contador');
    if (c) c.innerHTML = `<b>${elegidos.size}</b><br>${elegidos.size === 1 ? 'elegido' : 'elegidos'}`;
    const mover = app.querySelector('[data-mover-tanda]');
    if (mover) mover.hidden = !elegidos.size || ordenBiblioteca() === 'az';
    const todosB = app.querySelector('[data-todos]');
    if (todosB) todosB.textContent = textoTodos;
}

// ---------- Subir fotos ----------
// El nombre que sale del archivo, si tiene uno de verdad (no «IMG_2889» ni «image»): sin la extensión, sin «-si» y con
// espacios en lugar de guiones.
export function nombreDesdeArchivo(nombre) {
    const base = String(nombre ?? '').replace(/\.[^.]+$/, '').replace(/-si\d*$/i, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (!base || /^(img|image|imagen|photo|foto|dsc|pxl|screenshot|captura|whatsapp)\b/i.test(base) || /^[\d\s]+$/.test(base)) return '';
    // Si trae el país («Enzo Fernández Argentina»), el país va al aro y no al nombre.
    const pais = paisDesdeNombre(base);
    const sinPais = pais ? base.split(' ').filter((w) => sinTildes(w) !== sinTildes(pais)).join(' ').trim() : base;
    return (pais && !/\s/.test(pais) ? sinPais : base).slice(0, 60);
}
function paisDesdeNombre(nombre) {
    const s = sinTildes(nombre);
    return BANDERAS.find((p) => s.includes(sinTildes(p))) ?? '';
}
function ultimoPais() {
    try {
        const p = localStorage.getItem(ULTIMO_PAIS);
        return BANDERAS.includes(p) ? p : '';
    } catch {
        return '';
    }
}
function elegirFotos(archivos) {
    const imagenes = archivos.filter((f) => /^image\//.test(f.type) || /\.(jpe?g|png|webp|heic|heif|gif)$/i.test(f.name));
    if (!imagenes.length) return;
    const pais = ultimoPais();
    ponerPorSubir(imagenes.map((archivo) => ({ archivo, nombre: nombreDesdeArchivo(archivo.name), pais: paisDesdeNombre(archivo.name) || pais, url: URL.createObjectURL(archivo) })));
    location.hash = '#/taller/subir';
}
export function pantallaSubir() {
    if (!porSubir.length) return (location.hash = '#/taller');
    const opcionesPais = (actual) => `<option value=""${actual ? '' : ' selected'}>Sin bandera</option>${BANDERAS.map((p) => `<option${p === actual ? ' selected' : ''}>${esc(p)}</option>`).join('')}`;
    app.innerHTML = `
<section class="pagina taller">
  <div class="arriba"><a class="volver" href="#/taller">${flecha} Biblioteca</a><p class="marca">PF CANCHA</p></div>
  <h1 class="titulo">Subir fotos</h1>
  <p class="bajada">${porSubir.length} ${porSubir.length === 1 ? 'foto elegida' : 'fotos elegidas'}. Revisá el nombre y el aro de cada una: va con la bandera del país o con los colores del equipo.</p>
  <div class="taller-subidas">${porSubir
      .map(
          (s, i) => `<div class="taller-subida">
    <img src="${s.url}" alt="">
    <div class="taller-subida-datos">
      <input type="text" data-nombre="${i}" value="${esc(s.nombre)}" placeholder="Nombre del jugador" aria-label="Nombre del jugador" maxlength="60" autocomplete="off">
      <select data-pais="${i}" aria-label="${s.aro ? 'País' : 'País del aro'}">${opcionesPais(s.pais)}</select>
      <button type="button" class="taller-subida-aro${s.aro ? ' activo' : ''}" data-aro-de="${i}">${s.aro ? `<canvas width="44" height="44" aria-hidden="true"></canvas><span>Aro: ${esc(s.aro.nombre || 'colores a mano')}</span><b>Cambiar</b>` : '<span>Colores del equipo</span><b>Elegir</b>'}</button>
    </div>
    <button type="button" class="taller-quitar" data-quitar="${i}" aria-label="Quitar esta foto"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
  </div>`
      )
      .join('')}</div>
  <p class="nota" id="taller-nota" hidden></p>
  <div class="taller-espacio"></div>
  <div class="barra-abajo"><div><button type="button" class="boton" id="taller-guardar">Guardar y ajustar</button></div></div>
</section>`;
    for (const campo of app.querySelectorAll('[data-nombre]')) campo.oninput = () => (porSubir[+campo.dataset.nombre].nombre = campo.value);
    for (const campo of app.querySelectorAll('[data-pais]')) campo.onchange = () => (porSubir[+campo.dataset.pais].pais = campo.value);
    for (const b of app.querySelectorAll('[data-aro-de].activo')) pintarDibujoAro(b.querySelector('canvas').getContext('2d'), porSubir[+b.dataset.aroDe].aro, 22, 22, 0, 22);
    const decir = notaEn('taller-nota');
    app.onclick = (e) => {
        const aroDe = e.target.closest('[data-aro-de]');
        if (aroDe) return pantalla.aroDeSubida(porSubir[+aroDe.dataset.aroDe]);
        const quitar = e.target.closest('[data-quitar]');
        if (quitar) {
            const [s] = porSubir.splice(+quitar.dataset.quitar, 1);
            if (s) URL.revokeObjectURL(s.url);
            return porSubir.length ? pantallaSubir() : (location.hash = '#/taller');
        }
        if (e.target.closest('#taller-guardar')) guardarSubidas(e.target.closest('#taller-guardar'), decir);
    };
}
// Dos ajustes uno después del otro (primero B, después A) y el ajuste al revés.
export function componer(A, B) {
    return [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
}
export function invertir(A) {
    const d = A[0] * A[3] - A[1] * A[2];
    return [A[3] / d, -A[1] / d, -A[2] / d, A[0] / d, (A[2] * A[5] - A[3] * A[4]) / d, (A[1] * A[4] - A[0] * A[5]) / d];
}
async function guardarSubidas(boton, decir) {
    const vacios = porSubir.filter((s) => !s.nombre.trim());
    if (vacios.length) {
        for (const campo of app.querySelectorAll('[data-nombre]')) campo.classList.toggle('falta', !porSubir[+campo.dataset.nombre].nombre.trim());
        return decir(vacios.length === 1 ? 'Falta el nombre de una foto.' : `Faltan los nombres de ${vacios.length} fotos.`, true);
    }
    let lista = leerJugadores();
    const repetidos = porSubir.filter((s) => lista.some((j) => sinTildes(j.nombre) === sinTildes(s.nombre)));
    let reemplazar = false;
    if (repetidos.length) {
        const que = await preguntar(app, repetidos.length === 1 ? `Ya hay un «${repetidos[0].nombre.trim()}»` : `Ya hay ${repetidos.length} de estos jugadores`, [
            ['reemplazar', 'Reemplazar', 'Queda la foto nueva, en lugar de la que estaba.'],
            ['dejar', 'Dejar los dos', 'Queda el que estaba y se suma el nuevo con el mismo nombre.']
        ]);
        if (que === 'cancelar') return;
        reemplazar = que === 'reemplazar';
    }
    boton.disabled = true;
    boton.textContent = 'Preparando la automática…';
    const conAutomatica = await prepararAutomatica().then(() => true, () => false);
    const ids = [];
    let fallaron = 0;
    let sinCara = 0;
    for (let i = 0; i < porSubir.length; i++) {
        const s = porSubir[i];
        boton.textContent = `Acomodando ${i + 1} de ${porSubir.length}…`;
        try {
            const { blob, w, h, img } = await fotoParaGuardar(s.archivo);
            const nombre = s.nombre.trim();
            const viejo = reemplazar ? lista.find((j) => sinTildes(j.nombre) === sinTildes(nombre)) : null;
            const id = viejo?.id ?? nuevoId();
            await guardarFoto(claveFoto(id), blob, { nombre, fecha: Date.now() });
            const auto = conAutomatica ? await encuadreAutomatico(img, w, h).catch(() => null) : null;
            if (conAutomatica && !auto) sinCara++;
            const A0 = limitar(auto ?? encuadreInicial(w, h), w, h);
            const j = { id, nombre, pais: s.pais, ...(s.aro ? { aro: s.aro } : {}), w, h, A: A0.slice(), A0, hecha: false, fecha: Date.now(), auto: !!auto };
            lista = viejo ? lista.map((x) => (x.id === id ? j : x)) : [...lista, j];
            if (!guardarJugadores(lista)) break;
            const vista = achicada(img, LADO_VISTA);
            vistas.set(id, Promise.resolve({ vista: vista.cv, f: vista.f }));
            ids.push(id);
        } catch {
            fallaron++;
        }
    }
    try {
        if (porSubir.at(-1)?.pais !== undefined) localStorage.setItem(ULTIMO_PAIS, porSubir.at(-1).pais);
    } catch {
        /* no pasa nada */
    }
    for (const s of porSubir) URL.revokeObjectURL(s.url);
    ponerPorSubir([]);
    if (!ids.length) {
        boton.disabled = false;
        boton.textContent = 'Guardar y ajustar';
        return decir('No se pudo guardar ninguna foto. Probá con otras (JPEG o PNG).', true);
    }
    if (fallaron) await cartelAviso(`${fallaron === 1 ? 'Una foto no se pudo abrir' : `${fallaron} fotos no se pudieron abrir`}: las demás quedaron guardadas.`);
    else if (sinCara) await cartelAviso(`En ${sinCara === 1 ? 'una foto' : `${sinCara} fotos`} la automática no encontró la cara: ${sinCara === 1 ? 'entró' : 'entraron'} llenando el círculo. Acomodala${sinCara === 1 ? '' : 's'} a mano.`);
    else if (!conAutomatica) await cartelAviso('La automática no pudo arrancar en este navegador: las fotos entraron llenando el círculo.');
    // (el aviso se espera: recién cuando se lo leyó se pasa al ajuste, como cuando el cartel era el del navegador)
    // Los nuevos se suman a los que ya estaban elegidos, al final de la tanda (PF, 20/12/2026: que no haya que volver a
    // elegirlos uno por uno para compararlos), y el ajuste abre en el primero nuevo.
    const antes = enOrden()
        .map((j) => j.id)
        .filter((id) => elegidos.has(id) && !ids.includes(id));
    guardarTanda([...antes, ...ids]);
    ponerElegidos(new Set([...antes, ...ids]));
    ponerActual(antes.length);
    location.hash = '#/taller/ajustar';
}
