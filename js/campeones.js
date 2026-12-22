// «Los últimos 7 campeones»: el hincha nombra a los últimos 7 campeones de Primera. Los casilleros muestran el torneo
// y el año, con el campeón tapado: cuando acierta, el que maneja el celular toca ese casillero y se destapa el escudo.
// Se juega con el celular acostado: se graba el 16:9 del medio; a los costados van volver, ARRANCAR/TERMINAR y la pista.
// Al terminar, la ronda queda guardada en el celular con el audio del micrófono (js/rondas.js). MARCAR lleva a esa
// ronda en «Rondas guardadas», donde se marca cuándo dijo cada respuesta y se arma el video limpio.
// Rutas: #/campeones (el reloj y la lista) · #/campeones/jugar · #/campeones/video (cargar un video ya grabado)

import { CAMPEONES } from './listas.js';
import { mostrarMarca } from './marca.js';
import { sonar, deshacerSonido, empezarPista, anotarResultado, pistaActual, archivoDePista, inicioDePista, puedeCompartir, soloEnviar, compartirArchivo, bajarArchivo } from './sonidos.js';
import { htmlFichas, fichaReloj, fichaSonidos, fichaMicrofono, abrirRelojFijo, abrirAjusteComun } from './ajustes.js';
import { htmlIndicador, conMicrofono, prenderMicrofono, apagarMicrofono, empezarRondaMicrofono, terminarRondaMicrofono, audioEntre, primerasMarcas } from './limpio.js';
import { guardarRonda, comprimirAudio, nombreNuevo } from './rondas.js';
import { abrirCargarVideo, salirDeCargarVideo } from './cargar-video.js';
import { prepararTablero, dibujarTablero } from './campeones-video.js';

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const leer = (clave, def) => {
    try {
        return JSON.parse(localStorage.getItem(clave)) ?? def;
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
const CLAVE_RELOJ = 'pfc:campeones:reloj';
const RELOJES = [0, 30, 60, 90, 120];
const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const iconoBajar = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>';
const iconoCompartir = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M5 12v7.5h14V12"/></svg>';
const reloj = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;

// Los escudos se cargan y se decodifican apenas se entra al juego, y quedan guardados acá: cuando el hincha acierta,
// el escudo ya está listo en memoria y aparece en el mismo instante en que se toca el casillero.
const precargados = [];
function precargarEscudos() {
    if (precargados.length) return;
    for (const x of CAMPEONES.items) {
        const im = new Image();
        im.src = x.escudo;
        im.decode?.().catch(() => {});
        precargados.push(im);
    }
}

// ---------- Antes de jugar: el reloj y la lista ----------
export function campeonesInicio(app) {
    precargarEscudos();
    const seg = leer(CLAVE_RELOJ, 0);
    const filas = CAMPEONES.items.map((x, i) => `<div class="fila-carrera">
  <span class="turno">${i + 1}</span>
  <span class="datos"><b>${esc(x.club)}</b><small>${esc(x.torneo.charAt(0) + x.torneo.slice(1).toLowerCase()).replace(' liga', ' Liga')} ${x.anio}</small></span>
</div>`).join('');
    app.innerHTML = `
<section class="pagina">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="marca">PF CANCHA</p></div>
  <h1 class="titulo" style="margin-top: 14px">${esc(CAMPEONES.titulo)}</h1>
  <p class="bajada">El hincha nombra a los últimos 7 campeones de Primera. Los casilleros muestran el torneo y el año, con el campeón tapado: cuando acierta, tocás ese casillero y se destapa. Si tocaste mal, tocalo de nuevo. Se juega con el celular acostado.</p>
  <p class="nivel-desc" style="margin-top: 16px">${esc(CAMPEONES.fechas)}</p>
  <div class="lista lista-campeones">${filas}</div>
</section>
<div class="barra-abajo"><div class="barra-tanda">
  ${htmlFichas([fichaReloj(seg), fichaSonidos(), fichaMicrofono()])}
  <div class="barra-fila">
    <p class="contador"><b>${CAMPEONES.items.length}</b><br>campeones</p>
    <a class="boton gris" href="#/campeones/video">Cargar video</a>
    <a class="boton" href="#/campeones/jugar" data-jugar>A jugar</a>
  </div>
</div></div>`;
    app.onclick = (e) => {
        // Al ir a jugar se prende el micrófono (el iPhone solo lo deja desde un toque) y empieza a escuchar.
        if (e.target.closest('[data-jugar]')) {
            if (conMicrofono()) prenderMicrofono();
            return;
        }
        const ajuste = e.target.closest('[data-ajuste]')?.dataset.ajuste;
        if (!ajuste) return;
        const repintar = () => {
            const y = window.scrollY;
            campeonesInicio(app);
            window.scrollTo(0, y);
        };
        if (ajuste === 'reloj') abrirRelojFijo(app, { relojes: RELOJES, actual: () => leer(CLAVE_RELOJ, 0), elegir: (t) => guardar(CLAVE_RELOJ, t), alCerrar: repintar });
        else abrirAjusteComun(app, ajuste, repintar);
    };
}

// ---------- Cargar un video ya grabado (PF, 18/12/2026: «en todos los formatos agreguemos lo de cargar video») ----------
// La pantalla es la de js/cargar-video.js, la misma que ¿Qué equipo falta?; acá va el motor de los campeones: como en
// la cancha, el hincha los nombra en cualquier orden, así que hay un botón por casillero y se toca el que nombró. Sin
// reloj: los tiempos son los del video. El tablero termina con TERMINÓ (tecla T) o, si no se marca, 3 s después del
// último nombrado. Si se pasó uno, se vuelve atrás y se toca: la marca va sola a su lugar.
export function campeonesVideo(app) {
    salirDeCargarVideo();
    precargarEscudos();
    const items = CAMPEONES.items.map(({ torneo, anio, club, corto, escudo, color }) => ({ torneo, anio, club, corto, escudo, color }));
    const torneo = (x) => `${x.torneo.charAt(0)}${x.torneo.slice(1).toLowerCase()}`.replace(' liga', ' Liga');
    return abrirCargarVideo(app, {
        juego: 'campeones',
        rotulo: 'LOS ÚLTIMOS 7 CAMPEONES',
        volver: { texto: 'Campeones', hash: '#/campeones' },
        lista: items.map((x) => ({ ...x, nombre: `${x.club} · ${torneo(x)} ${x.anio}` })),
        cara: (x) => x.escudo,
        queAparece: null,
        botones: [{ cat: 'si', texto: 'NOMBRÓ', color: '#16a34a' }],
        elegir: { texto: (x) => x.corto, detalle: (x) => `${torneo(x)} ${x.anio}`, color: (x) => x.color },
        termina: true,
        textos: {
            bajada: 'Para un video que ya grabaste. Lo mirás con el tablero al lado y, cada vez que el hincha nombra a un campeón, tocás ese casillero (en el orden en que los dice). Después lo ajustás en Rondas y armás el video.',
            nota: 'Son los casilleros del tablero; el hincha los puede decir en cualquier orden.',
            paso1: 'Cuando el hincha nombra a un campeón, tocá ese casillero; cuando termina, TERMINÓ',
            sola: () => 'Los que no diga se destapan con TERMINÓ (si no la marcás, 3 s después del último)',
            tecla: 'el casillero que nombró'
        },
        tablero: { ancho: 1920, alto: 1080 },
        ronda: ({ aciertos, final }) => ({ seg: 0, fin: final, final, items, aciertos: aciertos.map((a) => ({ i: a.k, toque: a.toque, momento: a.momento, movido: false })) }),
        preparar: (r) => prepararTablero(r.items),
        dibujar: (c, t, r) => dibujarTablero(c, t, r)
    });
}

// En Rondas, «Traer lo que cambió»: el club, el escudo y el color de cada título como están ahora (el título que ya no está
// en la lista queda como estaba). Las marcas no se tocan.
export async function aspectoDeCampeones(r) {
    const ahora = new Map(CAMPEONES.items.map((x) => [`${x.torneo} ${x.anio}`, x]));
    return {
        items: r.items.map((x) => {
            const n = ahora.get(`${x.torneo} ${x.anio}`);
            return n ? { torneo: n.torneo, anio: n.anio, club: n.club, corto: n.corto, escudo: n.escudo, color: n.color } : x;
        })
    };
}

// ---------- El juego ----------
let juego = null;
let guardando = 0; // rondas que todavía esperan su audio (se guardan 2,6 s después de terminar)

// Al salir del juego se apaga el micrófono; si una ronda todavía espera su audio, se apaga cuando se guarda.
function apagarSiSeFue() {
    if (!juego && !guardando) apagarMicrofono();
}

export function salirDeCampeones() {
    if (!juego) return; // (al entrar al juego también se pasa por acá: no apaga el que se está prendiendo)
    clearInterval(juego.intervalo);
    removeEventListener('resize', acomodar);
    visualViewport?.removeEventListener('resize', acomodar);
    document.body.style.overflow = '';
    juego = null;
    apagarSiSeFue();
}

export function campeonesJugar(app) {
    precargarEscudos();
    const seg = leer(CLAVE_RELOJ, 0);
    juego = { items: CAMPEONES.items, seg, t: seg, dichos: [], corriendo: false, fin: false, intervalo: 0, efectos: null, toques: [], finHora: 0, ronda: null };
    document.body.style.overflow = 'hidden';
    app.innerHTML = `
<div class="escena-h">
  <div class="lienzo-h" id="lienzo-h"></div>
  <div class="girar" id="girar" hidden>
    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M3 9a9 9 0 004 9M21 15a9 9 0 00-4-9"/></svg>
    <p>Girá el celular</p>
    <small>Este juego se graba con el celular acostado.</small>
    <a href="#/campeones">Volver</a>
  </div>
</div>`;
    app.onclick = tocar;
    addEventListener('resize', acomodar);
    visualViewport?.addEventListener('resize', acomodar);
    juego.intervalo = setInterval(correr, 1000);
    pintar();
    acomodar();
}

// El lienzo de 844 × 390 se escala para ocupar la pantalla acostada, centrado.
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

function correr() {
    const g = juego;
    if (!g || !g.corriendo || g.fin || !g.seg || !document.getElementById('girar')?.hidden) return;
    g.t -= 1;
    if (g.t <= 0) {
        g.t = 0;
        sonar('tiempo');
        terminar();
        return;
    }
    if (g.t <= 5) sonar('tic');
    const el = document.getElementById('campeones-reloj');
    if (el) el.outerHTML = pildora(g);
}

function arrancar() {
    juego.corriendo = true;
    if (conMicrofono()) {
        prenderMicrofono();
        empezarRondaMicrofono();
    }
    empezarPista('campeones');
    mostrarMarca();
    pintarCostados();
}

function terminar() {
    const g = juego;
    g.corriendo = false;
    g.fin = true;
    g.finHora = performance.now();
    anotarResultado(`CAMPEONES · nombró ${g.dichos.length} de ${g.items.length}`);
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
    const items = g.items.map(({ torneo, anio, club, corto, escudo, color }) => ({ torneo, anio, club, corto, escudo, color }));
    const eventos = (p?.eventos ?? []).map((e) => ({ ...e }));
    const esta = { estado: 'guardando' };
    g.ronda = esta;
    guardando += 1;
    setTimeout(async () => {
        const a = conMicrofono() ? audioEntre(inicio - 4000, fin + 2500) : null;
        if (!juego?.corriendo) terminarRondaMicrofono(); // si ya arrancó otro hincha, el micrófono sigue con ese
        guardando -= 1;
        apagarSiSeFue();
        const ronda = { id: `campeones-${fecha}`, juego: 'campeones', fecha, pista: p?.id ?? null, nombre: await nombreNuevo(fecha), seg: g.seg, fin: Math.round(fin - inicio) / 1000, items, aciertos, eventos, video: false };
        try {
            await guardarRonda(ronda, a ? comprimirAudio({ ...a, desde: -4 }) : null);
            Object.assign(esta, { estado: 'guardada', id: ronda.id });
        } catch {
            esta.estado = 'no';
        }
        if (juego === g && g.ronda === esta) pintarCostados();
    }, 2600);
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

// Destapar y tapar tocan solo ese casillero: el escudo ya está dibujado (escondido) desde el principio.
function destapar(i, si) {
    const g = juego;
    const casillero = document.querySelector(`.campeon[data-item="${i}"]`);
    if (!casillero) return;
    document.querySelector('.campeon.nuevo')?.classList.remove('nuevo');
    casillero.classList.toggle('visto', si);
    casillero.classList.toggle('nuevo', si);
    const nombre = casillero.querySelector('.nombre-campeon');
    nombre.textContent = si ? g.items[i].corto : '';
    nombre.style.background = si ? g.items[i].color : '';
}

function tocar(e) {
    const g = juego;
    if (!g) return;
    const boton = e.target.closest('[data-item]');
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    if (boton) {
        if (g.fin) return;
        const i = Number(boton.dataset.item);
        if (g.dichos.includes(i)) {
            // Tocar de nuevo el último que acertó lo tapa (si fue sin querer).
            if (g.dichos[g.dichos.length - 1] !== i) return;
            g.dichos.pop();
            g.toques.pop();
            deshacerSonido();
            destapar(i, false);
            return;
        }
        g.dichos.push(i);
        g.toques.push({ i, hora: performance.now() });
        destapar(i, true);
        if (!g.corriendo) arrancar();
        sonar('si');
        if (g.dichos.length === g.items.length) terminar();
    } else if (accion === 'principal') {
        if (g.fin) {
            Object.assign(g, { t: g.seg, dichos: [], corriendo: false, fin: false, efectos: null, toques: [], finHora: 0, ronda: null });
            pintar();
        } else if (g.corriendo) terminar();
        else arrancar();
    } else if (accion === 'bajar' || accion === 'compartir') {
        const archivo = g.efectos?.archivo;
        if (archivo) accion === 'bajar' ? bajarArchivo(archivo) : compartirArchivo(archivo);
    }
}

function pildora(g) {
    if (g.fin || !g.seg) return '<p class="campeones-pildora" id="campeones-reloj" hidden></p>';
    return `<p class="campeones-pildora" id="campeones-reloj" style="background:${g.t <= 10 ? '#ff4757' : '#0b0b0b'}"><span>${reloj(g.t)}</span></p>`;
}

// Los costados (no se graban): volver y la pista a la izquierda, el botón grande a la derecha.
function pintarCostados() {
    const g = juego;
    const izq = document.getElementById('costado-izq');
    const der = document.getElementById('costado-der');
    if (!g || !izq || !der) return;
    const ef = g.efectos;
    const pista = !g.fin ? ''
        : ef?.archivo
            ? `${soloEnviar(ef.archivo) ? '' : `<button class="costado-grande" data-accion="bajar">${iconoBajar}BAJAR</button>`}${puedeCompartir(ef.archivo) ? `<button class="costado-grande" data-accion="compartir">${iconoCompartir}ENVIAR</button>` : ''}`
            : ef?.estado === 'armando' ? '<button class="costado-grande" disabled>…</button>' : '';
    const r = g.fin ? g.ronda : null;
    const onda = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2"/></svg>';
    const video = r?.estado === 'guardada' ? `<a class="costado-grande video" href="#/rondas/${encodeURIComponent(r.id)}">${onda}MARCAR<small>Y VIDEO</small></a>`
        : r?.estado === 'guardando' ? `<button class="costado-grande video" disabled>${onda}<small>GUARDANDO</small></button>` : '';
    izq.innerHTML = `<a class="costado-volver" href="#/campeones" aria-label="Volver">${flecha}</a>${conMicrofono() ? htmlIndicador() : ''}${video}${pista}`;
    const [texto, color] = g.fin ? ['OTRO<br>HINCHA', '#19e065'] : g.corriendo ? ['TERMI-<br>NAR', '#ff4757'] : ['ARRAN-<br>CAR', '#19e065'];
    der.innerHTML = `<button class="costado-principal" data-accion="principal" style="background:${color}">${texto}</button>`;
}

function pintar() {
    const g = juego;
    const lienzo = document.getElementById('lienzo-h');
    if (!g || !lienzo) return;
    const tarjeta = (x, i) => {
        const dicho = g.dichos.includes(i);
        const visto = dicho || g.fin;
        const clases = ['campeon', visto && 'visto', !dicho && g.fin && 'falto'].filter(Boolean).join(' ');
        return `<button class="${clases}" data-item="${i}"${g.fin ? ' disabled' : ''}>
  <span class="torneo${x.torneo.length > 10 ? ' largo' : ''}">${esc(x.torneo)}</span>
  <span class="anio">${x.anio}</span>
  <span class="escudo-campeon"><img src="${x.escudo}" alt="${esc(x.club)}" decoding="sync"><i>?</i></span>
  <span class="nombre-campeon" style="${visto ? `background:${dicho ? x.color : '#5d6470'}` : ''}">${visto ? esc(x.corto) : ''}</span>
</button>`;
    };
    lienzo.innerHTML = `
<div class="costado-c izq" id="costado-izq"></div>
<div class="video-campeones">
  <div class="campeones-cabeza">
    <p class="campeones-placa"><span>LOS ÚLTIMOS 7 CAMPEONES</span></p>
    ${pildora(g)}
  </div>
  <div class="campeones-fila">${g.items.map(tarjeta).join('')}</div>
</div>
<div class="costado-c der" id="costado-der"></div>`;
    pintarCostados();
}
