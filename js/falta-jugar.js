// Los juegos de ediciones: el juego en la cancha y el tablero dibujado.
// Es una parte de js/falta.js, que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la base (js/falta-base.js) y de las
// partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { mostrarMarca } from './marca.js';
import { pistaActual, inicioDePista, empezarPista, sonar, deshacerSonido, compartirArchivo, bajarArchivo } from './sonidos.js';
import { apagarMicrofono, conMicrofono, terminarRondaMicrofono, audioEntre, ADELANTO, prenderMicrofono, empezarRondaMicrofono } from './limpio.js';
import { guardarRonda, conEncuadre, comprimirAudio, nombreNuevo } from './rondas.js';
import { salirDeCargarVideo } from './cargar-video.js';
import { opacidadDe, estiloDe } from './falta-video.js';
import { juego, ponerJuego, tonosCompletos, M, leer, CLAVE_RELOJ, moverVivo, esc, flechaCarrera, ponerFondo, pantalla } from './falta-base.js';
import { dejarDeEscuchar, listo, claveFoto, extrasDe, claveFondoJugador, srcDe, edicionDe, claveFondo, banderaDe, claveFondoAcerto, imagenesDe } from './falta-ediciones.js';
import { pintarCostados, pintarRespuesta, pintarReloj, estiloCarrera, pintarFinal } from './falta-vista.js';

// ---------- El juego ----------
let guardando = 0; // tandas que todavía esperan su audio

function apagarSiSeFue() {
    if (!juego && !guardando) apagarMicrofono();
}

export function salirDeFalta() {
    salirDeCargarVideo();
    dejarDeEscuchar();
    if (!juego) return;
    clearInterval(juego.intervalo);
    cancelAnimationFrame(juego.cuadro ?? 0);
    removeEventListener('resize', acomodar);
    visualViewport?.removeEventListener('resize', acomodar);
    document.body.style.overflow = '';
    ponerJuego(null);
    apagarSiSeFue();
}

const anotacionNueva = () => ({ aparecen: [null], resp: [], final: 0, ronda: null });

function guardarLaRonda(g) {
    const a = g.anota;
    if (a.ronda) return;
    const inicio = inicioDePista();
    const seg = (h) => Math.round(h - inicio) / 1000;
    const p = pistaActual();
    const fecha = p?.fecha ?? Date.now();
    const pasos = a.aparecen.map((h) => (h === null ? 0 : seg(h)));
    const final = seg(a.final);
    const aciertos = a.resp.map((x) => {
        const toque = seg(x.hora);
        const minimo = (pasos[x.k] ?? 0) + 0.3;
        const momento = x.tipo === 'tiempo' ? toque : Math.max(minimo, Math.min(toque, toque - ADELANTO));
        return { k: x.k, tipo: x.tipo, toque, momento: Math.round(momento * 1000) / 1000, movido: false };
    });
    const carreras = g.lista.map((j) => ({ id: j.id, nombre: j.nombre, placa: j.placa, esc: j.esc.map((e) => ({ club: e.club, anios: e.anios, src: e.src })), foto: j.foto, falta: j.falta, ...(j.monto !== undefined ? { monto: j.monto, anio: j.anio } : {}), ...(j.nombre2 !== undefined ? { nombre2: j.nombre2, placa2: j.placa2, foto2: j.foto2 ?? null, cuadro: j.cuadro ?? null, cuadro2: j.cuadro2 ?? null, color: j.color ?? null, color2: j.color2 ?? null, placaColor: j.placaColor ?? null, placaSombra: j.placaSombra ?? null, placaLetra: j.placaLetra ?? null } : {}), ...(j.estilo ? { estilo: j.estilo } : {}), ...(j.fondoAcerto ? { fondoAcerto: j.fondoAcerto } : {}), fondo: j.fondo, opacidad: j.opacidad, encuadre: j.encuadre ?? null, mover: j.mover ?? null }));
    const eventos = (p?.eventos ?? []).map((e) => ({ ...e }));
    const esta = { estado: 'guardando' };
    a.ronda = esta;
    guardando += 1;
    const finHora = a.final;
    setTimeout(async () => {
        const audio = conMicrofono() ? audioEntre(inicio - 4000, finHora + 4500) : null;
        if (!juego || juego.anota === a) terminarRondaMicrofono();
        guardando -= 1;
        apagarSiSeFue();
        const ronda = { id: `${g.motor.id}-${fecha}`, juego: g.motor.id, fecha, pista: p?.id ?? null, nombre: await nombreNuevo(fecha), edicion: g.ed.id, nombreEdicion: g.ed.nombre, fondo: g.fondo, ...(g.fondoAcerto ? { fondoAcerto: g.fondoAcerto } : {}), opacidad: g.opacidad, encuadre: g.encuadre ?? null, tonos: tonosCompletos(g.ed), marco: g.ed.marco ?? null, bandera: g.bandera ?? null, seg: g.seg, carreras, pasos, final, fin: final + 4, aciertos, eventos, video: false };
        try {
            await guardarRonda(conEncuadre(ronda), audio ? comprimirAudio({ ...audio, desde: -4 }) : null);
            Object.assign(esta, { estado: 'guardada', id: ronda.id });
        } catch {
            esta.estado = 'no';
        }
        if (juego === g && g.anota === a) pintarCostados();
    }, 4600);
}

// Los jugadores listos de una edición, con sus imágenes, como van al juego y a la ronda.
const listaDeJuego = (ed, imgs) => (ed.jugadores ?? []).filter(listo).map((j) => ({
    id: j.id,
    nombre: j.nombre,
    placa: j.nombre.toUpperCase(),
    esc: j.esc.map((e) => ({ club: e.club, anios: e.anios, src: srcDe(e.src, imgs) })),
    foto: imgs.get(claveFoto(ed.id, j.id)) ?? null,
    ...M.datos(j),
    ...(M.extra?.(ed, j, imgs) ?? {}),
    ...extrasDe(ed, j, imgs),
    fondo: imgs.get(claveFondoJugador(ed.id, j.id)) ?? null,
    opacidad: opacidadDe(j),
    encuadre: j.encuadre ?? null,
    mover: j.mover ?? null
}));

export async function faltaJugar(app, id) {
    const ed = edicionDe(id);
    if (!ed) return (location.hash = M.ruta);
    if (!pantalla.enSuJuego(ed)) return;
    const hash = location.hash;
    const imgs = await imagenesDe(ed.id);
    if (location.hash !== hash) return;
    const lista = (ed.jugadores ?? []).filter(listo).map((j) => ({
        id: j.id,
        nombre: j.nombre,
        placa: j.nombre.toUpperCase(),
        esc: j.esc.map((e) => ({ club: e.club, anios: e.anios, src: srcDe(e.src, imgs) })),
        foto: imgs.get(claveFoto(ed.id, j.id)) ?? null,
        ...M.datos(j),
        ...(M.extra?.(ed, j, imgs) ?? {}),
        ...extrasDe(ed, j, imgs),
        fondo: imgs.get(claveFondoJugador(ed.id, j.id)) ?? null,
        opacidad: opacidadDe(j),
        encuadre: j.encuadre ?? null,
        mover: j.mover ?? null
    }));
    if (!lista.length) return (location.hash = `${M.ruta}/${encodeURIComponent(id)}`);
    for (const j of lista) {
        for (const e of j.esc) new Image().src = e.src;
        if (j.foto) new Image().src = j.foto;
    }
    const estilo = { ...estiloDe(ed), corto: (ed.nombre || '').toUpperCase() };
    const fondo = imgs.get(claveFondo(ed.id)) ?? null;
    ponerJuego({ ed, lista, estilo, fondo, fondoAcerto: imgs.get(claveFondoAcerto(ed.id)) ?? null, bandera: banderaDe(ed, imgs), encuadre: ed.encuadre ?? null, opacidad: opacidadDe(ed), seg: leer(CLAVE_RELOJ, 0), i: 0, res: {}, rev: false, t: 0, intervalo: 0, efectos: null, anota: anotacionNueva(), motor: M, t0: performance.now(), hasta: 0 });
    if (conMicrofono()) {
        prenderMicrofono();
        empezarRondaMicrofono();
    }
    juego.t = juego.seg;
    document.body.style.overflow = 'hidden';
    app.onchange = app.oninput = app.onfocusin = app.onpointerdown = null;
    app.innerHTML = `
<div class="escena-h">
  <div class="lienzo-h" id="lienzo-h">
    <div class="placa-video" style="background-color: ${estilo.marco}">
      ${M.enLienzo ? '<canvas class="tablero-vivo" id="tablero-vivo" width="1920" height="1080" aria-hidden="true"></canvas>' : ''}
      <div class="tablero${M.enLienzo ? ' sobre-vivo' : ''}" id="tablero" style="background-position: center"></div>
    </div>
    <div class="costado izq" id="izq"></div>
    <div class="costado der" id="der"></div>
  </div>
  <div class="girar" id="girar">
    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M3 9a9 9 0 004 9M21 15a9 9 0 00-4-9"/></svg>
    <p>Girá el celular</p>
    <small>Este juego se graba con el celular acostado.</small>
    <a href="${M.ruta}/${encodeURIComponent(id)}">Volver a la edición</a>
  </div>
</div>`;
    app.onclick = tocar;
    addEventListener('resize', acomodar);
    visualViewport?.addEventListener('resize', acomodar);
    acomodar();
    empezarPista(M.id);
    mostrarMarca();
    if (M.enLienzo) empezarVivo(juego);
    pintarCarrera();
    juego.intervalo = setInterval(tic, 1000);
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

function tic() {
    const g = juego;
    if (!g || !g.seg || g.rev || g.i >= g.lista.length || g.t <= 0 || !document.getElementById('girar')?.hidden) return;
    g.t -= 1;
    if (g.t <= 0) {
        g.res[g.lista[g.i].id] = 'tiempo';
        g.rev = true;
        g.anota.resp.push({ k: g.i, tipo: 'tiempo', hora: performance.now() });
        sonar('tiempo');
        pintarRespuesta();
    } else {
        if (g.t <= 5) sonar('tic');
        pintarReloj();
    }
}

function tocar(e) {
    const g = juego;
    if (!g) return;
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    const cur = g.lista[g.i];
    if (accion === 'bajar' || accion === 'compartir') {
        const archivo = g.efectos?.archivo;
        if (archivo) accion === 'bajar' ? bajarArchivo(archivo) : compartirArchivo(archivo);
    } else if ((accion === 'si' || accion === 'no') && cur && !g.rev) {
        g.res[cur.id] = accion;
        g.rev = true;
        g.anota.resp.push({ k: g.i, tipo: accion, hora: performance.now() });
        sonar(accion);
        pintarRespuesta();
    } else if (accion === 'dicha' && cur && g.rev && ['no', 'tiempo'].includes(g.res[cur.id])) {
        // No la sacó y se la dijeron: se muestra desde ahora, en lugar de «dejalo en los comentarios».
        g.res[cur.id] = 'dicha';
        const ultima = g.anota.resp.at(-1);
        if (ultima?.k === g.i) Object.assign(ultima, { tipo: 'dicha', hora: performance.now() });
        pintarRespuesta();
    } else if (accion === 'sigue' && g.rev) {
        if (g.i + 1 < g.lista.length) sonar('otra');
        if (g.i + 1 < g.lista.length) g.anota.aparecen.push(performance.now());
        else g.anota.final = performance.now();
        g.i += 1;
        g.rev = false;
        g.t = g.seg;
        pintarCarrera();
    } else if (accion === 'volver' && g.rev) {
        deshacerSonido();
        if (g.anota.resp.at(-1)?.k === g.i) g.anota.resp.pop();
        delete g.res[cur.id];
        g.rev = false;
        g.t = g.seg;
        pintarRespuesta();
    } else if (accion === 'otro') {
        if (conMicrofono()) {
            prenderMicrofono();
            empezarRondaMicrofono();
        }
        empezarPista(g.motor.id);
        mostrarMarca();
        g.anota = anotacionNueva();
        g.t0 = performance.now();
        g.efectos = null;
        g.i = 0;
        g.res = {};
        g.rev = false;
        g.t = g.seg;
        pintarCarrera();
    }
}

// ---------- El tablero dibujado (los juegos con enLienzo: «¿Quién es?» y «Adivinar la transferencia») ----------
// En la cancha se ve el mismo dibujo que después va al video (su motor, en su *-video.js): una ronda «en vivo» armada
// con lo que se va anotando (cuándo apareció cada jugador y cada respuesta), dibujada en cada cuadro. Se dibuja
// mientras hay algo moviéndose (2 s después de cada toque, y 2,5 s en el resultado), para no gastar batería.
function rondaViva(g) {
    const s = (h) => (h - g.t0) / 1000;
    const a = g.anota;
    return {
        ...g.viva,
        pasos: a.aparecen.map((h) => (h === null ? 0 : s(h))),
        final: a.final ? s(a.final) : 1e9,
        aciertos: a.resp.map((x) => ({ k: x.k, tipo: x.tipo, momento: s(x.hora) }))
    };
}
function empezarVivo(g) {
    g.viva = { edicion: g.ed.id, fondo: g.fondo, fondoAcerto: g.fondoAcerto, opacidad: g.opacidad, encuadre: g.encuadre, tonos: tonosCompletos(g.ed), marco: g.ed.marco ?? null, bandera: g.bandera, seg: 0, carreras: g.lista, pasos: [0], final: 1e9, aciertos: [] };
    g.listo = false;
    g.motor.preparar(g.viva).catch(() => {}).then(() => {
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
        const c = lienzo.getContext('2d');
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, 1920, 1080);
        g.motor.dibujar(c, t, rondaViva(g), rondaViva(g).aciertos);
    };
    g.cuadro = requestAnimationFrame(cuadro);
}

// Una carrera nueva: el tablero entero (los escudos entran de a uno). El que falta, con su «?» encima del escudo
// escondido: con ACERTÓ, el «?» se va y el escudo entra con un rebotito.
function pintarCarrera() {
    const g = juego;
    const tablero = document.getElementById('tablero');
    if (!g || !tablero) return;
    if (g.i >= g.lista.length) return pintarFinal();
    if (g.motor.enLienzo) {
        tablero.innerHTML = '<div id="reloj"></div>';
        return pintarRespuesta();
    }
    const cur = g.lista[g.i];
    ponerFondo(tablero, cur.fondo || g.fondo, cur.fondo ? cur.opacidad : g.opacidad, cur.fondo ? cur.encuadre : g.encuadre);
    tablero.parentElement.style.backgroundColor = estiloCarrera(g, cur).marco; // su marco propio, si tiene
    const escudos = cur.esc.map((e, j) => `
<div class="paso-carrera" style="animation-delay:${(0.1 + j * 0.12).toFixed(2)}s">
  <div class="escudo${j === cur.falta ? ' falta-hueco' : ''}"${j === cur.falta ? ' id="falta-hueco"' : ''}>${j === cur.falta ? '<b class="falta-signo" aria-hidden="true">?</b>' : ''}<img src="${e.src}" alt="${j === cur.falta ? '' : esc(e.club)}"><svg class="anios" width="104" height="22" viewBox="0 0 104 22" role="img" aria-label="${esc(e.anios)}"><text x="52" y="17" text-anchor="middle">${esc(e.anios)}</text></svg></div>
  ${j < cur.esc.length - 1 ? flechaCarrera : ''}
</div>`).join('');
    tablero.innerHTML = `
<div class="figura" id="figura"></div>
<div class="zocalo" id="zocalo"></div>
<div class="fila-escudos">${escudos}</div>
<div id="sello"></div>
<div id="reloj"></div>`;
    pintarRespuesta();
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./falta-base.js).
Object.assign(pantalla, { guardarLaRonda, listaDeJuego });
