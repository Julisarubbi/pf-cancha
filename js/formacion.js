// «Adivina la formación» (PF, 20/12/2026): los once titulares de un partido recordado (las finales del Real Madrid,
// los clásicos de River o de Boca…), en la cancha en perspectiva, como en la tele, con un «?» en cada puesto. El hincha
// los va diciendo; el notero toca a cada uno que dice bien (en la cancha chica de la derecha, con una mano) y aparece
// su nombre. Con TERMINAR aparecen los
// que no dijo, en gris. Las formaciones salen de MapaFut (js/formaciones.js, con scripts/importar-formaciones.mjs) y
// el dibujo, de js/formacion-video.js (la cancha y el video sin fondo, para encima de la grabación).
//
// Direcciones: #/formacion (los clubes) · #/formacion/<club> (sus partidos y sus colores) ·
// #/formacion/<club>/<partido> (la vista previa: mover a cada uno, el nombre corto y la tira) ·
// #/formacion/<club>/<partido>/jugar (el juego, con el celular acostado) · #/formacion/<club>/<partido>/video (cargar un
// video ya grabado: js/cargar-video.js, tocando a cada uno que nombra, en cualquier orden).
//
// Se guarda en este celular: los colores de cada club (pfc:formacion:colores:<club>) y los ajustes de cada partido
// (pfc:formacion:ajustes:<club>:<partido>: { cortos, lugares, tira }). Cada hincha queda como ronda (juego
// 'formacion'), con la formación, los colores y los lugares de ese momento.

import { CLUBES_FORMACION, ESCUDOS_FORMACION, FORMACIONES } from './formaciones.js';
import { prepararFormacion, dibujarFormacionCancha, dibujarFormacionVideo, coloresDeClub, lugaresSolos, lugarDe, escenaDe, aEscena, LUGARES_FORMACION } from './formacion-video.js';
import { mostrarMarca } from './marca.js';
import { htmlFichas, fichaSonidos, fichaMicrofono, abrirAjusteComun } from './ajustes.js';
import { sonar, deshacerSonido, empezarPista, anotarResultado, pistaActual, archivoDePista, inicioDePista, puedeCompartir, soloEnviar, compartirArchivo, bajarArchivo } from './sonidos.js';
import { htmlIndicador, conMicrofono, prenderMicrofono, apagarMicrofono, empezarRondaMicrofono, terminarRondaMicrofono, audioEntre, ADELANTO } from './limpio.js';
import { guardarRonda, comprimirAudio, nombreNuevo } from './rondas.js';
import { abrirCargarVideo, salirDeCargarVideo } from './cargar-video.js';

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
        /* sin lugar: queda hasta salir */
    }
};
const HEX = /^#[0-9a-f]{6}$/i;
const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const seguir = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
const iconoNo = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const iconoVolver = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/></svg>';
const iconoFin = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4v16M5 4h11l-2 4 2 4H5"/></svg>';
const iconoOtro = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/></svg>';
const iconoBajar = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>';
const iconoCompartir = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M5 12v7.5h14V12"/></svg>';
const iconoOnda = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2"/></svg>';
const LINEAS = { ARQ: 'Arquero', DEF: 'Defensa', MED: 'Medio', DEL: 'Delantera' };

// ---------- Los datos de cada club y partido, con lo que se cambió en este celular ----------
const claveColores = (club) => `pfc:formacion:colores:${club}`;
const claveAjustes = (club, id) => `pfc:formacion:ajustes:${club}:${id}`;
const partidoDe = (club, id) => (FORMACIONES[club] ?? []).find((p) => p.id === id) ?? null;
export function coloresDe(club) {
    const propios = leer(claveColores(club), {});
    return { ...coloresDeClub(CLUBES_FORMACION[club]), ...Object.fromEntries(Object.entries(propios ?? {}).filter(([, v]) => HEX.test(v))) };
}
const ajustesDe = (club, id) => {
    const a = leer(claveAjustes(club, id), {});
    return { cortos: a?.cortos ?? {}, lugares: a?.lugares ?? {}, vistos: a?.vistos ?? {}, tira: typeof a?.tira === 'string' ? a.tira : '' };
};
// El partido como va a la ronda y al dibujo: los once con su nombre corto y su lugar en la cancha.
function partidoParaDibujar(club, p) {
    const a = ajustesDe(club, p.id);
    const solos = lugaresSolos(p.titulares);
    return {
        id: p.id,
        titulo: p.titulo,
        torneo: p.torneo,
        tira: a.tira.trim() || p.titulo,
        rival: p.rival,
        local: p.local,
        gl: p.gl,
        gr: p.gr,
        titulares: p.titulares.map(([nombre, ap, l], i) => {
            const lugar = a.lugares[i];
            const ok = lugar && Number.isFinite(lugar.u) && Number.isFinite(lugar.v);
            return { nombre, corto: (a.cortos[i] || ap).trim(), l, u: ok ? lugar.u : solos[i].u, v: ok ? lugar.v : solos[i].v, ...(a.vistos[i] ? { visto: true } : {}) };
        })
    };
}
const rondaDe = (club, p, extra = {}) => ({
    juego: 'formacion',
    club,
    nombreClub: CLUBES_FORMACION[club]?.nombre ?? club,
    partido: partidoParaDibujar(club, p),
    escudos: { club: ESCUDOS_FORMACION[club] ?? null, rival: ESCUDOS_FORMACION[p.rival] ?? null },
    colores: coloresDe(club),
    aciertos: [],
    fin: Infinity,
    carteles: [],
    ...extra
});

// ---------- Los clubes ----------
export function pantallaFormacion(app, partes) {
    salirDeFormacion();
    const [, club, id, que] = partes;
    if (!club) return pantallaClubes(app);
    if (!CLUBES_FORMACION[club]) return (location.hash = '#/formacion');
    if (!id) return pantallaClub(app, club);
    const p = partidoDe(club, decodeURIComponent(id));
    if (!p) return (location.hash = `#/formacion/${club}`);
    if (que === 'jugar') return jugar(app, club, p);
    if (que === 'video') return cargarVideo(app, club, p);
    return pantallaPartido(app, club, p);
}

function pantallaClubes(app) {
    app.onclick = null;
    const tarjetas = Object.entries(CLUBES_FORMACION).map(([k, c]) => `<a class="formacion-club" href="#/formacion/${k}">
  <img src="${ESCUDOS_FORMACION[k] ?? ''}" alt="">
  <span><b>${esc(c.nombre)}</b><small>${(FORMACIONES[k] ?? []).length} partidos</small></span>${seguir}
</a>`).join('');
    app.innerHTML = `
<section class="pagina formacion-pagina">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="paso" style="margin:0">ADIVINA LA FORMACIÓN</p></div>
  <h1 class="titulo">Adivina la formación</h1>
  <p class="bajada">Los once de un partido recordado, en la cancha con un «?» en cada puesto. El hincha los va diciendo y tocás el lugar de cada uno que dice bien. Las formaciones son las de MapaFut.</p>
  <div class="formacion-lista">${tarjetas}</div>
</section>`;
}

// ---------- Un club: sus partidos y sus colores ----------
let vista = 'cancha'; // la vista previa de los colores: 'cancha' o 'video'
// Los colores, por partes (los nombres de LUGARES_FORMACION, más cortos adentro de cada parte).
const GRUPOS = [
    ['La cancha', [['cesped', 'Césped'], ['lineas', 'Líneas'], ['borde', 'Borde']]],
    ['Los jugadores', [['camiseta', 'Camiseta'], ['arquero', 'Arquero'], ['placa', 'Placa'], ['letra', 'Letra'], ['sombra', 'Sombra']]],
    ['Sin decir', [['incognita', 'Placa'], ['incognitaLetra', 'El «?»'], ['noDijo', 'Los que no dijo']]],
    ['El resultado', [['marcador', 'Fondo'], ['marcadorLetra', 'Letra'], ['tira', 'Tira'], ['tiraLetra', 'Letra de la tira']]],
    ['El cartel de MapaFut', [['cartel', 'Fondo'], ['cartelLetra', 'Letra'], ['cartelBrillo', 'Brillo']]]
];
if (GRUPOS.flatMap(([, c]) => c).length !== LUGARES_FORMACION.length) console.warn('Faltan colores en GRUPOS');
function pantallaClub(app, club) {
    const c = CLUBES_FORMACION[club];
    const ps = FORMACIONES[club] ?? [];
    const pintar = () => {
        const k = coloresDe(club);
        const propios = leer(claveColores(club), {});
        const tarjetas = ps.map((p) => {
            const [izq, der] = p.local ? [club, p.rival] : [p.rival, club];
            const [gi, gd] = p.local ? [p.gl, p.gr] : [p.gr, p.gl];
            return `<a class="formacion-partido" href="#/formacion/${club}/${encodeURIComponent(p.id)}">
  <span class="formacion-resultado"><img src="${ESCUDOS_FORMACION[izq] ?? ''}" alt=""><b>${gi} - ${gd}</b><img src="${ESCUDOS_FORMACION[der] ?? ''}" alt=""></span>
  <span class="formacion-datos"><b>${esc(p.titulo)}</b><small>${esc(p.torneo ?? '')}</small></span>${seguir}
</a>`;
        }).join('');
        app.innerHTML = `
<section class="pagina formacion-pagina">
  <div class="arriba"><a class="volver" href="#/formacion">${flecha} Clubes</a><p class="paso" style="margin:0">ADIVINA LA FORMACIÓN</p></div>
  <h1 class="titulo">${esc(c.nombre)}</h1>
  <div class="cat-bloques">
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>1</span>Los partidos</h2></div>
      <p class="cat-bloque-nota">Tocá uno para ver su cancha, mover a los jugadores o achicar un nombre, y para jugarlo.</p>
      <div class="formacion-partidos">${tarjetas}</div>
    </section>
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>2</span>Los colores</h2>${Object.keys(propios ?? {}).length ? '<button class="ronda-texto" data-colores-cero>Volver a los de siempre</button>' : ''}</div>
      <div class="filtros formacion-vista-modo"><button class="chip${vista === 'cancha' ? ' activo' : ''}" data-vista="cancha">En la cancha</button><button class="chip${vista === 'video' ? ' activo' : ''}" data-vista="video">En el video</button><span class="formacion-estilos"><button class="chip" data-estilo="cesped">Césped</button><button class="chip" data-estilo="pizarra">Pizarra</button></span></div>
      <canvas class="formacion-vista${vista === 'video' ? ' parada' : ''}" id="formacion-vista" width="${vista === 'video' ? 1080 : 1920}" height="1080" aria-label="Cómo quedan los colores"></canvas>
      <div class="formacion-grupos">${GRUPOS.map(([titulo, campos]) => `<div class="formacion-grupo"><b>${esc(titulo)}</b><span class="cat-tonos-fila falta-tonos formacion-tonos">${campos.map(([kk, rotulo]) => `<label><input type="color" data-color="${kk}" value="${k[kk].toLowerCase()}"> ${esc(rotulo)}</label>`).join('')}</span></div>`).join('')}</div>
      <p class="cat-bloque-nota">Van en todos los partidos de ${esc(c.nombre)}. Césped y Pizarra cambian la cancha y las líneas de una vez. El cartel es el de MAPAFUT.COM al pie de la cancha (en Rondas elegís cuándo aparece).</p>
    </section>
  </div>
</section>`;
        pintarVistaColores(club, ps[0]);
    };
    pintar();
    app.onclick = (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.vista) {
            vista = b.dataset.vista;
            return pintar();
        }
        if (b.dataset.estilo) {
            const k = coloresDe(club);
            const propios = { ...leer(claveColores(club), {}) };
            if (b.dataset.estilo === 'cesped') Object.assign(propios, { cesped: '#1F6B3A', lineas: '#FFFFFF' });
            else Object.assign(propios, { cesped: '#121C3D', lineas: k.borde });
            guardar(claveColores(club), propios);
            return pintar();
        }
        if (b.dataset.coloresCero !== undefined) {
            guardar(claveColores(club), {});
            return pintar();
        }
    };
    app.oninput = (e) => {
        const kk = e.target.dataset?.color;
        if (!kk) return;
        guardar(claveColores(club), { ...leer(claveColores(club), {}), [kk]: e.target.value.toUpperCase() });
        pintarVistaColores(club, ps[0]);
    };
    app.onchange = (e) => {
        if (e.target.dataset?.color) pintar();
    };
}
let turnoVista = 0;
async function pintarVistaColores(club, p) {
    const lienzo = document.getElementById('formacion-vista');
    if (!lienzo || !p) return;
    const turno = ++turnoVista;
    const t = 9;
    const r = rondaDe(club, p, { aciertos: [0, 1, 4, 5, 9].map((i) => ({ i, momento: 2 })), fin: 6, verCartel: true });
    await prepararFormacion(r);
    if (turno !== turnoVista || !lienzo.isConnected) return;
    const c = lienzo.getContext('2d');
    if (vista === 'video') {
        // El video, sobre un gris oscuro (en el video real va sobre la grabación): la parte de la cancha.
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.fillStyle = '#2a2f2c';
        c.fillRect(0, 0, lienzo.width, lienzo.height);
        const o = document.createElement('canvas');
        o.width = 1080;
        o.height = 1100;
        dibujarFormacionVideo(o.getContext('2d'), t, r, r.aciertos, { fondo: false });
        c.drawImage(o, 0, 0, 1080, 1100, 0, -10, 1080, 1100);
    } else dibujarFormacionCancha(c, t, r, r.aciertos);
}

// ---------- Un partido: la vista previa, mover a los jugadores, los nombres cortos y la tira ----------
let estadoVista = 'nombres'; // 'antes' (con los «?»), 'nombres' (todos dichos) o 'final' (algunos sin decir)
function pantallaPartido(app, club, p) {
    const c = CLUBES_FORMACION[club];
    let marcado = null; // el jugador que se está moviendo (en la compu, con las flechas)
    const pintar = () => {
        const a = ajustesDe(club, p.id);
        const dibujo = partidoParaDibujar(club, p);
        const filas = p.titulares.map(([nombre, ap, l], i) => `<div class="formacion-jugador">
  <span class="formacion-linea">${esc(LINEAS[l] ?? l)}</span>
  <span class="formacion-nombre"><b>${esc(nombre)}</b></span>
  <input type="text" data-corto="${i}" value="${esc(a.cortos[i] ?? '')}" placeholder="${esc(ap.toUpperCase())}" maxlength="22" aria-label="Nombre corto de ${esc(nombre)}">
  <button class="chip formacion-visto${a.vistos[i] ? ' activo' : ''}" data-visto="${i}" aria-pressed="${Boolean(a.vistos[i])}" title="${a.vistos[i] ? 'Se ve desde el principio: tocalo para que haya que adivinarlo' : 'Hay que adivinarlo: tocalo para que se vea desde el principio'}">${a.vistos[i] ? '✓ Se ve' : 'Se ve'}</button>
</div>`).join('');
        const movidos = Object.keys(a.lugares).length;
        app.innerHTML = `
<section class="pagina formacion-pagina">
  <div class="arriba"><a class="volver" href="#/formacion/${club}">${flecha} ${esc(c.nombre)}</a><p class="paso" style="margin:0">ADIVINA LA FORMACIÓN</p></div>
  <h1 class="titulo">${esc(p.titulo)}</h1>
  <p class="bajada">${esc(p.torneo ?? '')}</p>
  <div class="filtros formacion-vista-modo"><span>Así se ve</span><button class="chip${estadoVista === 'antes' ? ' activo' : ''}" data-estado="antes">Al empezar</button><button class="chip${estadoVista === 'nombres' ? ' activo' : ''}" data-estado="nombres">Con los nombres</button><button class="chip${estadoVista === 'final' ? ' activo' : ''}" data-estado="final">Al terminar</button></div>
  <canvas class="formacion-vista" id="formacion-vista" width="1920" height="1080" aria-label="La cancha: arrastrá a un jugador para moverlo"></canvas>
  <p class="cat-bloque-nota">Arrastrá a un jugador para moverlo${movidos ? ` (${movidos === 1 ? 'hay 1 movido' : `hay ${movidos} movidos`})` : ''}. En la compu, también: tocalo y movelo con las flechas del teclado.${movidos ? '' : ' Se acomodan solos según la formación.'}</p>
  ${movidos ? '<button class="ronda-texto" data-acomodar>Acomodarlos solos de nuevo</button>' : ''}
  <div class="cat-bloques">
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>1</span>La tira del partido</h2></div>
      <label class="cat-campo formacion-tira"><span>Lo que dice abajo del resultado</span><input id="formacion-tira" type="text" value="${esc(a.tira)}" placeholder="${esc(p.titulo.toUpperCase())}" maxlength="40"></label>
    </section>
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>2</span>Los nombres</h2></div>
      <p class="cat-bloque-nota">Así se leen en la cancha. Si uno es largo, escribí uno más corto (por ejemplo, «R. CARLOS»); si no, va el de MapaFut y se achica solo para entrar. Con «Se ve», ese jugador aparece con su nombre desde el principio y no hay que adivinarlo (para que sea más fácil).</p>
      <div class="formacion-jugadores">${filas}</div>
    </section>
  </div>
</section>
<div class="barra-abajo"><div class="barra-tanda">
  ${htmlFichas([fichaSonidos(), fichaMicrofono()])}
  <div class="barra-fila">
    <p class="contador"><b>${dibujo.titulares.filter((x) => !x.visto).length}</b><br>para adivinar</p>
    <a class="boton gris" href="#/formacion/${club}/${encodeURIComponent(p.id)}/video">Cargar video</a>
    <a class="boton" href="#/formacion/${club}/${encodeURIComponent(p.id)}/jugar" data-jugar>A jugar</a>
  </div>
</div></div>`;
        prepararArrastre();
        pintarVistaPartido();
    };
    const ronda = () => {
        const r = rondaDe(club, p);
        const ts = r.partido.titulares;
        if (estadoVista === 'nombres') {
            r.aciertos = ts.map((_, i) => ({ i, momento: 1.5 })).filter((a) => !ts[a.i].visto);
        } else if (estadoVista === 'final') {
            r.aciertos = ts.map((_, i) => ({ i, momento: 1.5 })).filter((a, i) => i % 3 !== 1 && !ts[a.i].visto);
            r.fin = 2;
        }
        return r;
    };
    let cajas = {};
    const pintarVistaPartido = async () => {
        const lienzo = document.getElementById('formacion-vista');
        if (!lienzo) return;
        const r = ronda();
        await prepararFormacion(r);
        if (!lienzo.isConnected) return;
        const c = lienzo.getContext('2d');
        cajas = {};
        dibujarFormacionCancha(c, 9, r, r.aciertos, cajas);
        if (marcado !== null && cajas[marcado]) {
            const b = cajas[marcado];
            c.save();
            c.strokeStyle = '#19e065';
            c.lineWidth = 5;
            c.setLineDash([14, 9]);
            c.strokeRect(b.x - 8, b.y - 8, b.w + 16, b.h + 16);
            c.restore();
        }
    };
    const moverA = (i, u, v) => {
        const a = ajustesDe(club, p.id);
        a.lugares[i] = { u: Math.round(u * 1000) / 1000, v: Math.round(v * 1000) / 1000 };
        guardar(claveAjustes(club, p.id), a);
    };
    const enLienzo = (lienzo, e) => {
        const b = lienzo.getBoundingClientRect();
        return { x: ((e.clientX - b.left) / b.width) * 1920, y: ((e.clientY - b.top) / b.height) * 1080 };
    };
    const prepararArrastre = () => {
        const lienzo = document.getElementById('formacion-vista');
        let arrastre = null;
        lienzo.onpointerdown = (e) => {
            const q = enLienzo(lienzo, e);
            const i = Object.keys(cajas).find((k) => {
                const b = cajas[k];
                return q.x >= b.x - 10 && q.x <= b.x + b.w + 10 && q.y >= b.y - 10 && q.y <= b.y + b.h + 10;
            });
            marcado = i === undefined ? null : Number(i);
            if (marcado === null) return pintarVistaPartido();
            // Lo que hay entre el dedo y el lugar del jugador, en la escena: se mantiene mientras se arrastra.
            const t = partidoParaDibujar(club, p).titulares[marcado];
            const dedo = aEscena(q.x, q.y), lugar = escenaDe(t.u, t.v);
            arrastre = { dx: dedo.x - lugar.x, dy: dedo.y - lugar.y };
            lienzo.setPointerCapture?.(e.pointerId);
            pintarVistaPartido();
        };
        lienzo.onpointermove = (e) => {
            if (!arrastre || marcado === null) return;
            const q = enLienzo(lienzo, e);
            const dedo = aEscena(q.x, q.y);
            const nuevo = lugarDe(dedo.x - arrastre.dx, dedo.y - arrastre.dy);
            const t = partidoParaDibujar(club, p).titulares[marcado];
            if (Math.abs(nuevo.u - t.u) > 0.002 || Math.abs(nuevo.v - t.v) > 0.002) {
                moverA(marcado, nuevo.u, nuevo.v);
                pintarVistaPartido();
            }
        };
        lienzo.onpointerup = lienzo.onpointercancel = () => {
            if (arrastre) {
                arrastre = null;
                pintar();
            }
        };
    };
    pintar();
    teclas = (e) => {
        if (marcado === null || e.target.closest?.('input, textarea, select')) return;
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
        if (e.key === 'Escape') {
            marcado = null;
            return pintarVistaPartido();
        }
        if (!d) return;
        e.preventDefault();
        const t = partidoParaDibujar(club, p).titulares[marcado];
        const paso = e.shiftKey ? 0.05 : 0.01;
        moverA(marcado, Math.max(-0.95, Math.min(0.95, t.u + d[0] * paso)), Math.max(0.04, Math.min(0.96, t.v + d[1] * paso)));
        pintarVistaPartido();
    };
    addEventListener('keydown', teclas);
    app.onclick = (e) => {
        if (e.target.closest('[data-jugar]')) {
            if (conMicrofono()) prenderMicrofono();
            return;
        }
        const ajuste = e.target.closest('[data-ajuste]')?.dataset.ajuste;
        if (ajuste) return abrirAjusteComun(app, ajuste, pintar);
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.estado) {
            estadoVista = b.dataset.estado;
            for (const x of document.querySelectorAll('[data-estado]')) x.classList.toggle('activo', x === b);
            return pintarVistaPartido();
        }
        if (b.dataset.visto !== undefined) {
            const a = ajustesDe(club, p.id);
            if (a.vistos[b.dataset.visto]) delete a.vistos[b.dataset.visto];
            else a.vistos[b.dataset.visto] = true;
            guardar(claveAjustes(club, p.id), a);
            return pintar();
        }
        if (b.dataset.acomodar !== undefined) {
            const a = ajustesDe(club, p.id);
            a.lugares = {};
            guardar(claveAjustes(club, p.id), a);
            marcado = null;
            return pintar();
        }
    };
    app.oninput = (e) => {
        const t = e.target;
        const a = ajustesDe(club, p.id);
        if (t.dataset?.corto !== undefined) {
            const v = t.value.trim();
            if (v) a.cortos[t.dataset.corto] = v;
            else delete a.cortos[t.dataset.corto];
        } else if (t.id === 'formacion-tira') a.tira = t.value;
        else return;
        guardar(claveAjustes(club, p.id), a);
        pintarVistaPartido();
    };
    app.onchange = null;
}
let teclas = null;

// ---------- El juego (acostado) ----------
let juego = null;
let guardando = 0;
function apagarSiSeFue() {
    if (!juego && !guardando) apagarMicrofono();
}
export function salirDeFormacion() {
    salirDeCargarVideo();
    if (teclas) removeEventListener('keydown', teclas);
    teclas = null;
    if (!juego) return;
    cancelAnimationFrame(juego.cuadro ?? 0);
    removeEventListener('resize', acomodar);
    visualViewport?.removeEventListener('resize', acomodar);
    document.body.style.overflow = '';
    juego = null;
    apagarSiSeFue();
}
const anotacionNueva = () => ({ dichos: [], malos: [], fin: 0, ronda: null });

function jugar(app, club, p) {
    const base = rondaDe(club, p);
    juego = { club, p, base, anota: anotacionNueva(), t0: performance.now(), hasta: 0, listo: false, efectos: null, cajas: {} };
    if (conMicrofono()) {
        prenderMicrofono();
        empezarRondaMicrofono();
    }
    document.body.style.overflow = 'hidden';
    app.onchange = app.oninput = null;
    app.innerHTML = `
<div class="escena-h formacion-juego">
  <div class="lienzo-h" id="lienzo-h">
    <div class="placa-video" style="background-color:#070a08">
      <canvas class="tablero-vivo" id="tablero-vivo" width="1920" height="1080" aria-label="La cancha: tocá al jugador que dijo"></canvas>
    </div>
    <div class="costado izq" id="izq"></div>
    <div class="costado der formacion-control" id="der"></div>
  </div>
  <div class="girar" id="girar">
    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M3 9a9 9 0 004 9M21 15a9 9 0 00-4-9"/></svg>
    <p>Girá el celular</p>
    <small>Este juego se graba con el celular acostado.</small>
    <a href="#/formacion/${club}/${encodeURIComponent(p.id)}">Volver al partido</a>
  </div>
</div>`;
    app.onclick = tocar;
    addEventListener('resize', acomodar);
    visualViewport?.addEventListener('resize', acomodar);
    acomodar();
    empezarPista('formacion');
    mostrarMarca();
    empezarVivo();
    pintarCostados();
}
function acomodar() {
    const lienzo = document.getElementById('lienzo-h');
    const girar = document.getElementById('girar');
    if (!juego || !lienzo) return;
    const W = visualViewport?.width ?? innerWidth;
    const H = visualViewport?.height ?? innerHeight;
    const parado = H > W;
    girar.hidden = !parado;
    lienzo.style.visibility = parado ? 'hidden' : 'visible';
    const s = Math.min(W / 844, H / 390);
    lienzo.style.transform = `translate(${(W - 844 * s) / 2}px, ${(H - 390 * s) / 2}px) scale(${s})`;
}
// La ronda «en vivo»: lo anotado hasta ahora, en segundos desde que arrancó.
function rondaViva(g) {
    const s = (h) => (h - g.t0) / 1000;
    return { ...g.base, aciertos: g.anota.dichos.map((x) => ({ i: x.i, momento: s(x.hora) })), fin: g.anota.fin ? s(g.anota.fin) : Infinity };
}
function empezarVivo() {
    const g = juego;
    prepararFormacion(g.base).catch(() => {}).then(() => {
        if (juego !== g) return;
        g.listo = true;
        moverVivo(g, 2);
    });
    const cuadro = () => {
        if (juego !== g) return;
        g.cuadro = requestAnimationFrame(cuadro);
        const lienzo = document.getElementById('tablero-vivo');
        const t = (performance.now() - g.t0) / 1000;
        if (!g.listo || !lienzo || t > g.hasta) return;
        const r = rondaViva(g);
        g.cajas = {};
        dibujarFormacionCancha(lienzo.getContext('2d'), t, r, r.aciertos, g.cajas);
    };
    g.cuadro = requestAnimationFrame(cuadro);
}
function moverVivo(g, seg) {
    g.hasta = Math.max(g.hasta, (performance.now() - g.t0) / 1000 + seg);
}

function tocar(e) {
    const g = juego;
    if (!g) return;
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    const fin = Boolean(g.anota.fin);
    // El punto del jugador en la cancha chica de la derecha (todo de un lado, para tocar con una mano: PF, 20/12/2026).
    const punto = e.target.closest('[data-jugador]');
    if (punto && !fin) {
        const i = Number(punto.dataset.jugador);
        if (g.anota.dichos.some((d) => d.i === i) || g.base.partido.titulares[i]?.visto) return;
        g.anota.dichos.push({ i, hora: performance.now() });
        sonar('si');
        moverVivo(g, 1.5);
        return pintarCostados();
    }
    if (!accion && e.target.id === 'tablero-vivo' && !fin) {
        // El jugador tocado: si todavía tiene el «?», aparece su nombre.
        const lienzo = e.target;
        const b = lienzo.getBoundingClientRect();
        const x = ((e.clientX - b.left) / b.width) * 1920, y = ((e.clientY - b.top) / b.height) * 1080;
        let mejor = null, dist = Infinity;
        for (const [i, c] of Object.entries(g.cajas)) {
            if (g.anota.dichos.some((d) => d.i === Number(i)) || g.base.partido.titulares[i]?.visto) continue;
            const dx = Math.max(c.x - x, 0, x - (c.x + c.w)), dy = Math.max(c.y - y, 0, y - (c.y + c.h));
            const d = Math.hypot(dx, dy);
            if (d < dist) [mejor, dist] = [Number(i), d];
        }
        if (mejor === null || dist > 70) return;
        g.anota.dichos.push({ i: mejor, hora: performance.now() });
        sonar('si');
        moverVivo(g, 1.5);
        return pintarCostados();
    }
    if (accion === 'no' && !fin) {
        g.anota.malos.push(performance.now());
        sonar('no');
        return pintarCostados();
    }
    if (accion === 'volver' && !fin && g.anota.dichos.length) {
        g.anota.dichos.pop();
        deshacerSonido();
        moverVivo(g, 0.5);
        return pintarCostados();
    }
    if (accion === 'terminar' && !fin) {
        g.anota.fin = performance.now();
        const n = g.base.partido.titulares.filter((x) => !x.visto).length;
        moverVivo(g, 2 + n * 0.12);
        anotarResultado(`Dijo ${g.anota.dichos.length} de ${n}`);
        guardarLaRonda(g);
        prepararPista(g);
        return pintarCostados();
    }
    if (accion === 'otro' && fin) {
        if (conMicrofono()) {
            prenderMicrofono();
            empezarRondaMicrofono();
        }
        empezarPista('formacion');
        mostrarMarca();
        g.anota = anotacionNueva();
        g.t0 = performance.now();
        g.hasta = 0;
        g.efectos = null;
        moverVivo(g, 2);
        return pintarCostados();
    }
    if (accion === 'bajar' || accion === 'compartir') {
        const archivo = g.efectos?.archivo;
        if (archivo) accion === 'bajar' ? bajarArchivo(archivo) : compartirArchivo(archivo);
    }
}

// A la izquierda: volver, el tanteo y, al final, MARCAR y la pista de efectos. A la derecha, todo lo que se toca
// mientras se juega: la cancha chica con un punto por jugador (se toca el que dijo) y LE ERRÓ, VOLVER y TERMINAR;
// al final, OTRO HINCHA.
function pintarCostados() {
    const g = juego;
    const n = g.base.partido.titulares.filter((x) => !x.visto).length; // los que se ven desde el principio no cuentan
    const dichos = g.anota.dichos.length;
    const fin = Boolean(g.anota.fin);
    const ef = g.efectos;
    const r = g.anota.ronda;
    const marcar = r?.estado === 'guardada' ? `<a class="grande marcar" href="#/rondas/${encodeURIComponent(r.id)}">${iconoOnda}MARCAR<small>Y VIDEO</small></a>`
        : r?.estado === 'guardando' ? `<button class="grande marcar" disabled>${iconoOnda}<small>GUARDANDO</small></button>` : '';
    const izq = fin
        ? marcar + (ef?.archivo
            ? `<p class="club-corto">EFECTOS</p>${soloEnviar(ef.archivo) ? '' : `<button class="grande efectos" data-accion="bajar">${iconoBajar}BAJAR</button>`}${puedeCompartir(ef.archivo) ? `<button class="grande efectos" data-accion="compartir">${iconoCompartir}ENVIAR</button>` : ''}`
            : '<span class="relleno"></span>')
        : '<span class="relleno"></span>';
    // La cancha chica: un punto por jugador, en su lugar; el que ya dijo, verde con su tilde. Sin nombres: el hincha
    // también ve la pantalla.
    const dicho = new Set(g.anota.dichos.map((d) => d.i));
    const puntos = g.base.partido.titulares.map((x, i) => `<button class="formacion-punto${dicho.has(i) ? ' dicho' : ''}${x.visto ? ' visto' : ''}${x.l === 'ARQ' ? ' arquero' : ''}" data-jugador="${i}" style="left:${(50 + x.u * 41).toFixed(1)}%;top:${(7 + (1 - x.v) * 86).toFixed(1)}%" aria-label="${x.visto ? 'Se ve desde el principio' : dicho.has(i) ? 'Ya lo dijo' : 'Lo dijo'}"${fin || x.visto ? ' disabled' : ''}>${dicho.has(i) ? '✓' : ''}</button>`).join('');
    const botones = fin
        ? `<button class="grande si" data-accion="otro">${iconoOtro}OTRO HINCHA</button>`
        : `<button class="grande no" data-accion="no">${iconoNo}LE ERRÓ</button><button class="grande volver" data-accion="volver"${dichos ? '' : ' disabled'}>${iconoVolver}VOLVER</button><button class="grande sigue" data-accion="terminar">${iconoFin}TERMINAR</button>`;
    const der = `<div class="formacion-mapa"><span class="formacion-area"></span>${puntos}</div><div class="formacion-botones">${botones}</div>`;
    document.getElementById('izq').innerHTML = `
<a class="cuadrado" href="#/formacion/${g.club}/${encodeURIComponent(g.p.id)}" aria-label="Volver al partido">${flecha}</a>
<p class="tanteo bien">✓ ${dichos}</p><p class="tanteo mal">✗ ${g.anota.malos.length}</p>${conMicrofono() ? htmlIndicador() : ''}${izq}`;
    document.getElementById('der').innerHTML = `
<p class="formacion-cuenta"><b>${dichos}/${n}</b> <span style="color:${g.base.colores.borde}">${esc(CLUBES_FORMACION[g.club]?.corto ?? '')}</span></p>${der}`;
}

function guardarLaRonda(g) {
    const a = g.anota;
    if (a.ronda) return;
    const inicio = inicioDePista();
    const seg = (h) => Math.round(h - inicio) / 1000;
    const p = pistaActual();
    const fecha = p?.fecha ?? Date.now();
    const fin = seg(a.fin);
    const aciertos = a.dichos.map((x) => {
        const toque = seg(x.hora);
        const momento = Math.max(0.8, Math.min(toque, toque - ADELANTO));
        return { i: x.i, toque, momento: Math.round(momento * 1000) / 1000, movido: false };
    });
    const eventos = (p?.eventos ?? []).map((e) => ({ ...e }));
    const esta = { estado: 'guardando' };
    a.ronda = esta;
    guardando += 1;
    const finHora = a.fin;
    setTimeout(async () => {
        const audio = conMicrofono() ? audioEntre(inicio - 4000, finHora + 4500) : null;
        if (!juego || juego.anota === a) terminarRondaMicrofono();
        guardando -= 1;
        apagarSiSeFue();
        const { aciertos: _a, fin: _f, ...base } = g.base;
        const ronda = { ...base, id: `formacion-${fecha}`, fecha, pista: p?.id ?? null, nombre: await nombreNuevo(fecha), aciertos, fin, eventos, carteles: [], video: false };
        try {
            await guardarRonda(ronda, audio ? comprimirAudio({ ...audio, desde: -4 }) : null);
            Object.assign(esta, { estado: 'guardada', id: ronda.id });
        } catch {
            esta.estado = 'no';
        }
        if (juego === g && g.anota === a) pintarCostados();
    }, 4600);
}
function prepararPista(g) {
    const p = pistaActual();
    if (g.efectos || !p) return;
    g.efectos = { estado: 'armando' };
    archivoDePista(p)
        .catch(() => null)
        .then((archivo) => {
            if (juego !== g || g.efectos?.estado !== 'armando') return;
            g.efectos = archivo ? { estado: 'listo', archivo } : { estado: 'no' };
            pintarCostados();
        });
}

// ---------- Cargar un video ya grabado (PF, 20/12/2026: los del hincha del Real Madrid) ----------
// La pantalla de js/cargar-video.js, con un botón por jugador (se toca el que nombra, en cualquier orden) y TERMINÓ.
// La cancha aparece 4 s antes de la primera respuesta (en Rondas se corre con la raya «Aparece»).
function cargarVideo(app, club, p) {
    const base = rondaDe(club, p);
    const ts = base.partido.titulares;
    const orden = ts.map((x, i) => i).filter((i) => !ts[i].visto).sort((a, b) => ts[a].v - ts[b].v || ts[b].u - ts[a].u);
    const lista = orden.map((i) => ({ ...ts[i], i, nombre: ts[i].nombre }));
    const deVuelta = (k) => lista[k].i; // el botón k es el jugador i de la formación
    return abrirCargarVideo(app, {
        juego: 'formacion',
        rotulo: 'ADIVINA LA FORMACIÓN',
        volver: { texto: p.titulo, hash: `#/formacion/${club}/${encodeURIComponent(p.id)}`, confirmar: '¿Volver al partido? Se pierden las marcas de este video.' },
        lista,
        cara: () => base.escudos.club ?? '',
        queAparece: null,
        botones: [{ cat: 'si', texto: 'LO DIJO', color: '#16a34a' }],
        elegir: { texto: (x) => String(x.corto || x.nombre).toUpperCase(), detalle: (x) => LINEAS[x.l] ?? x.l, color: (x) => (x.l === 'ARQ' ? base.colores.arquero : base.colores.borde) },
        termina: true,
        textos: {
            bajada: 'Para un video que ya grabaste. Lo mirás con la cancha al lado y, cada vez que el hincha nombra a uno de la formación, tocás su botón (en el orden en que los dice). Después lo ajustás en Rondas y armás el video.',
            nota: 'Son los once titulares, del arquero a los delanteros; el hincha los puede decir en cualquier orden.',
            paso1: 'Cuando el hincha nombra a uno, tocá su botón; cuando termina, TERMINÓ',
            sola: () => 'Los que no diga aparecen en gris con TERMINÓ (si no la marcás, 3 s después del último)',
            tecla: 'el jugador que nombró'
        },
        tablero: { ancho: 1920, alto: 1080 },
        ronda: ({ aciertos, final }) => {
            const marcas = aciertos.map((a) => ({ i: deVuelta(a.k), toque: a.toque, momento: a.momento, movido: false }));
            const primera = marcas.length ? Math.min(...marcas.map((a) => a.momento)) : 4;
            return { ...base, entra: Math.max(0, Math.round((primera - 4) * 100) / 100), fin: final, aciertos: marcas };
        },
        preparar: (r) => prepararFormacion(r),
        dibujar: (c, t, r) => dibujarFormacionCancha(c, t, r, r.aciertos)
    });
}
