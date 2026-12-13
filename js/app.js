// PF Cancha: las pantallas y los juegos para grabar en la cancha.
// Direcciones: #/ (juegos)
//   ¿Se va o se queda?: #/svsq (clubes) · #/svsq/<club> (jugadores) · #/svsq/<club>/jugar
//   ¿De quién es esta carrera?: #/carrera (clubes) · #/carrera/<club> (la tanda) · #/carrera/<club>/jugar
//   El top: #/top (clubes) · #/top/<club> (la lista, cuántos y el reloj) · #/top/<club>/<lista>
//   Los últimos 7 campeones: #/campeones · #/campeones/jugar
//   Pistas de efectos: #/efectos
//   Rondas guardadas: #/rondas · #/rondas/<id> (marcar y armar el video limpio)

import { PLANTELES } from './planteles.js';
import { estiloDe } from './estilos.js';
import { carreraClubes, carreraTanda, carreraJugar, salirDeCarrera } from './carrera.js';
import { pantallaEfectos } from './efectos.js';
import { topClubes, topListas, topJugar, topCorregir, topElegir, salirDeTop } from './top.js';
import { campeonesInicio, campeonesJugar, salirDeCampeones } from './campeones.js';
import { pantallaRondas, pantallaRonda, salirDeRonda } from './rondas-pantalla.js';
import { mostrarMarca } from './marca.js';
import { sonar, empezarPista, deshacerSonido, anotarResultado } from './sonidos.js';

const app = document.getElementById('app');
const PUESTOS = [['ARQUERO', 'Arqueros'], ['DEFENSOR', 'Defensores'], ['MEDIOCAMPISTA', 'Medios'], ['DELANTERO', 'Delanteros']];
const NOMBRE_PUESTO = { ARQUERO: 'Arquero', DEFENSOR: 'Defensor', MEDIOCAMPISTA: 'Mediocampista', DELANTERO: 'Delantero' };

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Lo que se recuerda en este celular: qué jugadores elegiste por club. Si el navegador no deja guardar, sigue igual.
function leer(clave, porDefecto) {
    try {
        const v = localStorage.getItem(clave);
        return v ? JSON.parse(v) : porDefecto;
    } catch {
        return porDefecto;
    }
}
function guardar(clave, valor) {
    try {
        localStorage.setItem(clave, JSON.stringify(valor));
    } catch {
        /* sin lugar para guardar: no pasa nada */
    }
}
const claveElegidos = (slug) => `pfc:svsq:${slug}:elegidos`;

// Para que las fotos queden guardadas y anden sin señal.
function precargar(club) {
    for (const j of club.jugadores) {
        const img = new Image();
        img.src = j.foto;
    }
}

const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';

// ---------- Inicio ----------
function inicio() {
    salirDelJuego();
    app.onclick = null;
    app.innerHTML = `
<section class="pagina">
  <div class="arriba"><p class="marca">PF CANCHA</p></div>
  <p class="paso">PUNTO FÚTBOL · EN LA CANCHA</p>
  <h1 class="titulo">¿A qué jugamos?</h1>
  <p class="bajada">Los juegos de MapaFut, listos para grabar con un hincha.</p>
  <div class="juegos">
    <a class="juego-tarjeta" href="#/svsq">
      <h2>¿Se va o se queda?</h2>
      <p>El hincha decide, jugador por jugador, quién sigue y quién se va.</p>
      <div class="etiquetas"><span style="background: var(--queda)">SE QUEDA</span><span style="background: var(--va)">SE VA</span></div>
    </a>
    <a class="juego-tarjeta" href="#/carrera">
      <h2>¿De quién es esta carrera?</h2>
      <p>Los escudos de la carrera de un jugador, en orden. El hincha tiene que adivinar quién es.</p>
      <div class="etiquetas"><span style="background: var(--queda)">ACERTÓ</span><span style="background: var(--va)">NO SUPO</span></div>
    </a>
    <a class="juego-tarjeta" href="#/campeones">
      <h2>Los últimos 7 campeones</h2>
      <p>El hincha nombra a los últimos 7 campeones de Primera. Cada acierto hace aparecer el escudo con el torneo y el año.</p>
      <div class="etiquetas"><span style="background: #75aadb">CON EL CELULAR ACOSTADO</span></div>
    </a>
    <a class="juego-tarjeta" href="#/top">
      <h2>El top</h2>
      <p>El hincha nombra a los que están en la lista, contra reloj: los goleadores, los más ganadores.</p>
      <div class="etiquetas"><span style="background: var(--queda)">5</span><span style="background: var(--queda)">7</span><span style="background: var(--queda)">10</span></div>
    </a>
  </div>
  <a class="enlace-pistas" href="#/rondas"><span><b>Rondas guardadas</b><small>Marcá cada respuesta y armá el video limpio</small></span>${flecha.replace('M19 12H5M11 6l-6 6 6 6', 'M5 12h14M13 6l6 6-6 6')}</a>
  <a class="enlace-pistas" href="#/efectos"><span><b>Pistas de efectos</b><small>Los sonidos de cada hincha, para la edición</small></span>${flecha.replace('M19 12H5M11 6l-6 6 6 6', 'M5 12h14M13 6l6 6-6 6')}</a>
  <p class="nota" id="sin-senal"></p>
</section>`;
    avisarSinSenal();
}

// ---------- Elegir el club ----------
function clubes() {
    salirDelJuego();
    app.onclick = null;
    const tarjetas = Object.entries(PLANTELES).map(([slug, club]) => {
        const franjas = club.colores.franjas.map((c) => `<span style="background: ${c}"></span>`).join('');
        return `<a class="club" href="#/svsq/${slug}">
  <span class="franjas">${franjas}</span>
  <strong>${esc(estiloDe(slug, club).corto)}</strong>
  <small>${club.jugadores.length} jugadores</small>
</a>`;
    }).join('');
    app.innerHTML = `
<section class="pagina">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="marca">PF CANCHA</p></div>
  <p class="paso">PASO 1 DE 2</p>
  <h1 class="titulo">Elegí el club</h1>
  <p class="bajada">Los planteles salen de MapaFut. Después elegís qué jugadores entran.</p>
  <div class="clubes">${tarjetas}</div>
</section>`;
}

// ---------- Elegir los jugadores ----------
let filtro = 'TODOS';
function jugadores(slug) {
    salirDelJuego();
    const club = PLANTELES[slug];
    if (!club) return (location.hash = '#/svsq');
    precargar(club);
    const elegidos = new Set(leer(claveElegidos(slug), []));
    const visibles = club.jugadores.filter((j) => filtro === 'TODOS' || j.puesto === filtro);
    const chips = [['TODOS', 'Todos'], ...PUESTOS]
        .map(([k, t]) => `<button class="chip${filtro === k ? ' activo' : ''}" data-filtro="${k}">${t}</button>`).join('');
    const filas = visibles.map((j) => `
<button class="fila-jugador${elegidos.has(j.id) ? ' si' : ''}" data-id="${j.id}">
  <img src="${j.foto}" alt="" loading="lazy">
  <span class="datos"><b>${esc(j.nombre)}</b><small>${NOMBRE_PUESTO[j.puesto] ?? ''}</small></span>
  <span class="tilde">${elegidos.has(j.id) ? '✓' : ''}</span>
</button>`).join('');
    const n = club.jugadores.filter((j) => elegidos.has(j.id)).length;
    app.innerHTML = `
<section class="pagina">
  <div class="arriba"><a class="volver" href="#/svsq">${flecha} Clubes</a><p class="paso" style="margin:0">PASO 2 DE 2</p></div>
  <h1 class="titulo" style="margin-top: 14px">¿Quiénes entran?</h1>
  <p class="bajada">${esc(estiloDe(slug, club).corto)} · tocá para sumar o sacar. Lo ideal: entre 10 y 15.</p>
  <div class="filtros">${chips}</div>
  <div class="acciones"><button data-todos>Sumar ${filtro === 'TODOS' ? 'todos' : 'estos'}</button><button data-ninguno>Sacar ${filtro === 'TODOS' ? 'todos' : 'estos'}</button></div>
  <div class="lista">${filas}</div>
</section>
<div class="barra-abajo"><div>
  <p class="contador"><b>${n}</b><br>elegidos</p>
  <a class="boton${n ? '' : ' apagado'}" href="#/svsq/${slug}/jugar">Listo, a jugar</a>
</div></div>`;

    app.onclick = (e) => {
        const fila = e.target.closest('[data-id]');
        const chip = e.target.closest('[data-filtro]');
        if (fila) {
            const id = fila.dataset.id;
            elegidos.has(id) ? elegidos.delete(id) : elegidos.add(id);
        } else if (chip) {
            filtro = chip.dataset.filtro;
        } else if (e.target.closest('[data-todos]')) {
            visibles.forEach((j) => elegidos.add(j.id));
        } else if (e.target.closest('[data-ninguno]')) {
            visibles.forEach((j) => elegidos.delete(j.id));
        } else {
            return;
        }
        guardar(claveElegidos(slug), [...elegidos]);
        const y = window.scrollY;
        jugadores(slug);
        window.scrollTo(0, y);
    };
}

// ---------- El juego ----------
// Todo se dibuja en un lienzo de 390 de ancho que se escala al ancho del celular. El cuadro que se graba
// mide 390 × 316 (1080 × 875) y va centrado en lo que se ve de la pantalla.
// Cada elección (se queda o se va) anota un pop en la pista de efectos, que arranca con la pantalla marca al entrar
// y con cada OTRO HINCHA. La pista queda en «Pistas de efectos».
const ANCHO = 346, ALTO = 108, GAP = 6, TOPE = 104;

// El tamaño de las caras de una fila: el reparto que las deja más grandes. Si empatan, el más ancho,
// sin dejar a uno solo en la última línea.
function medida(n) {
    if (!n) return { cols: 1, f: 0 };
    let mejor = { cols: 1, f: 0 };
    for (let c = 1; c <= n; c++) {
        const r = Math.ceil(n / c);
        const f = Math.floor(Math.min((ANCHO - (c - 1) * GAP) / c, (ALTO - (r - 1) * GAP) / r, TOPE));
        const resto = n % c;
        if (f > mejor.f || (f === mejor.f && (resto === 0 || resto >= 2))) mejor = { cols: c, f };
    }
    return mejor;
}

let partida = null;

function jugar(slug) {
    const club = PLANTELES[slug];
    if (!club) return (location.hash = '#/svsq');
    const ids = new Set(leer(claveElegidos(slug), []));
    const lista = club.jugadores.filter((j) => ids.has(j.id));
    if (!lista.length) return (location.hash = `#/svsq/${slug}`);
    precargar(club);
    partida = { slug, club, estilo: estiloDe(slug, club), lista, zona: {}, hist: [], cur: lista[0].id };
    document.body.style.overflow = 'hidden';
    app.innerHTML = '<div class="escena"><div class="lienzo" id="lienzo"></div></div>';
    app.onclick = tocarJuego;
    addEventListener('resize', pintarJuego);
    visualViewport?.addEventListener('resize', pintarJuego);
    pintarJuego();
    empezarPista(slug);
    mostrarMarca();
}

function salirDelJuego() {
    salirDeCarrera();
    salirDeTop();
    salirDeCampeones();
    salirDeRonda();
    if (!partida) return;
    partida = null;
    document.body.style.overflow = '';
    removeEventListener('resize', pintarJuego);
    visualViewport?.removeEventListener('resize', pintarJuego);
    app.onclick = null;
}

function tocarJuego(e) {
    const p = partida;
    if (!p) return;
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    if (accion === 'q' || accion === 'v') {
        if (!p.cur) return;
        p.zona[p.cur] = accion;
        p.hist.push(p.cur);
        const i = p.lista.findIndex((j) => j.id === p.cur);
        const resto = p.lista.filter((j) => !p.zona[j.id]);
        const sig = resto.find((j) => p.lista.indexOf(j) > i) || resto[0];
        p.cur = sig ? sig.id : null;
        sonar('pop');
        if (!p.cur) {
            const quedan = p.hist.filter((id) => p.zona[id] === 'q').length;
            const van = p.hist.length - quedan;
            anotarResultado(`${quedan} ${quedan === 1 ? 'se queda' : 'se quedan'} · ${van} ${van === 1 ? 'se va' : 'se van'}`);
        }
    } else if (accion === 'deshacer') {
        const id = p.hist.pop();
        if (!id) return;
        delete p.zona[id];
        p.cur = id;
        deshacerSonido();
    } else if (accion === 'otro') {
        p.zona = {};
        p.hist = [];
        p.cur = p.lista[0].id;
        empezarPista(p.slug);
        mostrarMarca();
    } else {
        return;
    }
    pintarJuego();
}

function pintarJuego() {
    const p = partida;
    const lienzo = document.getElementById('lienzo');
    if (!p || !lienzo) return;
    const k = p.estilo;

    const anchoPantalla = Math.min(innerWidth, 520);
    const s = anchoPantalla / 390;
    const altoVisible = Math.min(innerHeight, visualViewport?.height ?? innerHeight);
    const H = altoVisible / s;
    const top = Math.max(70, Math.round((H - 316) / 2));
    lienzo.style.transform = `scale(${s})`;
    lienzo.style.left = `${(innerWidth - 390 * s) / 2}px`;
    lienzo.style.height = `${H}px`;

    const termino = p.hist.length === p.lista.length;
    const ultimo = termino ? null : p.hist[p.hist.length - 1];
    const fila = (z) => {
        const js = p.hist.filter((id) => p.zona[id] === z).map((id) => p.lista.find((j) => j.id === id));
        const m = medida(js.length);
        const ancho = m.cols * m.f + (m.cols - 1) * GAP;
        const caras = js.map((j) => `<img class="cara${j.id === ultimo ? ' nueva' : ''}" src="${j.foto}" alt="${esc(j.nombre)}" style="width:${m.f}px;height:${m.f}px${j.id === ultimo ? `;box-shadow:0 0 0 3px ${z === 'q' ? 'var(--queda)' : 'var(--va)'},0 0 16px ${z === 'q' ? 'var(--queda)' : 'var(--va)'}` : ''}">`).join('');
        return { n: js.length, html: `<div style="width:${ancho}px">${caras}</div>` };
    };
    const q = fila('q');
    const v = fila('v');
    const cur = p.lista.find((j) => j.id === p.cur);

    const centro = cur ? `
<div class="centro-jugador">
  <div class="brillo" style="background: radial-gradient(circle, ${k.brillo} 0%, rgba(10,15,12,0) 66%)"></div>
  <div class="aro" style="background: ${k.aro}"><img src="${cur.foto}" alt="${esc(cur.nombre)}" style="border-color: ${k.aroInt}"></div>
  <div class="nombre"><p class="placa" style="background:${k.placa};color:${k.placaTxt};box-shadow:5px 5px 0 ${k.placaSombra}"><span>${esc(cur.apellido)}</span></p></div>
  <button class="elegir queda" data-accion="q"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>SE QUEDA</button>
  <button class="elegir va" data-accion="v"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>SE VA</button>
</div>` : '';

    lienzo.innerHTML = `
<div class="cabeza" style="top:${top - 58}px">
  <a class="icono" href="#/svsq/${p.slug}" aria-label="Volver a los jugadores">${flecha}</a>
  <div class="centro"><p>¿Se va o se queda?</p><small style="color:${k.acento}">${esc(p.club.nombre)}</small></div>
  <p class="cuenta">${p.hist.length}/${p.lista.length}</p>
</div>
<div class="cuadro" style="top:${top}px;background-image:linear-gradient(rgba(10,15,12,0.72),rgba(10,15,12,0.72)),${k.fondo}">
  <div class="borde" style="top:0;background-image:${k.fondo};background-position:0 0"></div>
  <div class="borde" style="bottom:0;background-image:${k.fondo};background-position:0 100%"></div>
  <div class="fila queda"><p class="pestana"><span>SE QUEDA · ${q.n}</span></p><div class="caras">${q.html}</div></div>
  <div class="fila va"><div class="caras">${v.html}</div><p class="pestana"><span>SE VA · ${v.n}</span></p></div>
  ${centro}
</div>
<div class="pie" style="top:${top + 316 + 20}px">
  <button class="icono" data-accion="deshacer" aria-label="Deshacer el último"${p.hist.length ? '' : ' hidden'}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#bacbb8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/></svg></button>
  <p>PUNTO FÚTBOL</p>
  <span style="width:44px"></span>
</div>
${termino ? `<button class="otro" data-accion="otro" style="top:${top + 316 + 76}px">OTRO HINCHA</button>` : ''}`;
}

// ---------- Sin señal ----------
function avisarSinSenal() {
    const nota = document.getElementById('sin-senal');
    if (!nota || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.ready.then(() => {
        nota.textContent = 'Lista para usar sin señal. Abrila una vez con internet antes de ir a la cancha.';
    });
}

// ---------- Direcciones ----------
// Si mientras la app estaba abierta llegó una versión nueva, se recarga al volver al inicio (nunca en medio de un
// juego): así todo lo que se ve, escudos incluidos, sale de la versión nueva.
let versionNueva = false;

function ir() {
    const partes = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    if (versionNueva && !partes.length) return location.reload();
    window.scrollTo(0, 0);
    if (partes[0] === 'campeones') {
        salirDelJuego();
        return partes[1] === 'jugar' ? campeonesJugar(app) : campeonesInicio(app);
    }
    if (partes[0] === 'top') {
        salirDelJuego();
        if (!partes[1]) return topClubes(app);
        if (partes[3] === 'corregir') return topCorregir(app, partes[1], partes[2]);
        if (partes[3] === 'elegir') return topElegir(app, partes[1], partes[2]);
        if (partes[2]) return topJugar(app, partes[1], partes[2]);
        return topListas(app, partes[1]);
    }
    if (partes[0] === 'efectos') {
        salirDelJuego();
        return pantallaEfectos(app);
    }
    if (partes[0] === 'rondas') {
        salirDelJuego();
        return partes[1] ? pantallaRonda(app, decodeURIComponent(partes[1])) : pantallaRondas(app);
    }
    if (partes[0] === 'carrera') {
        salirDelJuego();
        if (!partes[1]) return carreraClubes(app);
        if (partes[2] === 'jugar') return carreraJugar(app, partes[1]);
        return carreraTanda(app, partes[1]);
    }
    if (partes[0] !== 'svsq') return inicio();
    if (!partes[1]) return clubes();
    if (partes[2] === 'jugar') return jugar(partes[1]);
    return jugadores(partes[1]);
}
addEventListener('hashchange', ir);
ir();

if ('serviceWorker' in navigator) {
    const habia = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (habia) versionNueva = true;
    });
    navigator.serviceWorker.register('./sw.js').catch(() => {});
}
