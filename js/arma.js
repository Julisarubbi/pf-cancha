// «Arma y comprueba» (PF, 22/12/2026): las pantallas. Es el otro modo de los partidos de «Adivina la formación»
// (#/formacion/<club>/<partido>, donde se elige cómo se juega): el hincha pone a cada uno en su puesto, también a los que
// entraron, y al final se comprueba; los que están mal vuelven a «?» y pone a otros. El motor (qué está bien, los tiempos,
// el dibujo y los sonidos), en js/arma-video.js.
//
// Direcciones: #/formacion/<club>/<partido>/armar (el juego, con el celular acostado) ·
// #/formacion/<club>/<partido>/armar-video (cargar un video ya grabado: js/cargar-video.js, con su propio panel).
//
// Cada hincha queda como ronda (juego 'arma'), con la formación, los colores y los que no jugaron de ese momento. Si se
// escribe a uno que no estaba («+ Otro»), queda también en los ajustes del partido, para el próximo.

import { prepararFormacion } from './formacion-video.js';
import { dibujarArmaCancha, historia, plantelDe, cortoDe, puestoTexto } from './arma-video.js';
import { esc, rondaDe, otrosDe, ajustesDe, guardarAjustes, BOTON_SUPLENTES, BOTON_CARTEL } from './formacion.js';
import { abrirHoja, cerrarHoja } from './ajustes.js';
import { mostrarMarca } from './marca.js';
import { sonar, deshacerSonido, empezarPista, anotarResultado, pistaActual, archivoDePista, inicioDePista, puedeCompartir, soloEnviar, compartirArchivo, bajarArchivo } from './sonidos.js';
import { htmlIndicador, conMicrofono, prenderMicrofono, apagarMicrofono, empezarRondaMicrofono, terminarRondaMicrofono, audioEntre, ADELANTO } from './limpio.js';
import { guardarRonda, conEncuadre, comprimirAudio, nombreNuevo } from './rondas.js';
import { abrirCargarVideo } from './cargar-video.js';

const icono = (d, n = 24, g = 2.6) => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const flecha = icono('<path d="M19 12H5M11 6l-6 6 6 6"/>', 20, 2.4);
const iconoVolver = icono('<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/>', 20, 2.4);
const iconoFin = icono('<path d="M5 4v16M5 4h11l-2 4 2 4H5"/>', 20);
const iconoSi = icono('<path d="M4 12.5l5.5 5.5L20 6.5"/>', 22, 3);
const iconoOtro = icono('<path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/>');
const iconoBajar = icono('<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>');
const iconoCompartir = icono('<path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M5 12v7.5h14V12"/>');
const iconoOnda = icono('<path d="M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2"/>', 22, 2.4);
const sinTildes = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const MAX_OTROS = 12;

// ---------- Lo que comparten la cancha y cargar video ----------
export const rondaArma = (club, p) => rondaDe(club, p, { juego: 'arma', otros: otrosDe(club, p) });
// Los puestos en el orden en que se preguntan: el arquero, la defensa de izquierda a derecha, el medio, los de arriba y
// los que entraron.
const enOrden = (ts) => ts.map((_, s) => s).filter((s) => !ts[s].visto).sort((a, b) => ts[a].v - ts[b].v || (ts[a].l === 'SUP' ? a - b : ts[a].u - ts[b].u));
// Los nombres para elegir, en orden alfabético (no se nota quién jugó).
const enAbc = (r) => plantelDe(r).map((x, cat) => ({ cat, corto: String(x.corto).toUpperCase() })).filter((x) => !r.partido.titulares[x.cat]?.visto).sort((a, b) => sinTildes(a.corto).localeCompare(sinTildes(b.corto)));
// «+ Otro»: uno que no estaba en la lista. Queda en la ronda y en los ajustes del partido. Llama a `poner` con su lugar.
function escribirOtro(app, club, p, r, poner) {
    abrirHoja(app, {
        armar: () => ({
            titulo: '¿A quién nombró?',
            cuerpo: `<p class="hoja-nota">Queda en la lista de los que no jugaron este partido.</p>
<input type="text" class="pyq-buscar" id="arma-otro" placeholder="Nombre" maxlength="22" autocomplete="off" autocapitalize="characters">
<button type="button" class="boton hoja-listo" data-otro-listo>Ponerlo</button>`
        }),
        tocar: (e) => e.target.closest('[data-otro-listo]') && listo()
    });
    const campo = document.getElementById('arma-otro');
    const listo = () => {
        const nombre = campo.value.trim();
        if (!nombre) return campo.focus();
        cerrarHoja();
        const ya = plantelDe(r).findIndex((x) => [x.corto, x.nombre].some((n) => sinTildes(n) === sinTildes(nombre)));
        if (ya >= 0) return poner(ya);
        // En los ajustes del partido, si entra (el máximo es 12); en esta ronda, siempre.
        const a = ajustesDe(club, p.id), lista = otrosDe(club, p, a);
        if (lista.length < MAX_OTROS) guardarAjustes(club, p.id, { ...a, otros: [...lista, nombre] });
        r.otros = [...r.otros, nombre];
        poner(plantelDe(r).length - 1);
    };
    campo.onkeydown = (e) => {
        if (e.key === 'Enter') listo();
    };
    campo.focus();
}

// ---------- El juego (acostado) ----------
let juego = null;
let guardando = 0;
function apagarSiSeFue() {
    if (!juego && !guardando) apagarMicrofono();
}
export function salirDeArma() {
    if (!juego) return;
    cancelAnimationFrame(juego.cuadro ?? 0);
    removeEventListener('resize', acomodar);
    visualViewport?.removeEventListener('resize', acomodar);
    document.body.style.overflow = '';
    juego = null;
    apagarSiSeFue();
}
// marcas: { s, cat, hora, pide? } y { c: true, hora }; elegido: el puesto que espera un nombre; pide: cuándo se lo tocó.
const anotacionNueva = () => ({ marcas: [], elegido: null, pide: 0, banco: 0, fin: 0, ronda: null });

export function jugarArma(app, club, p) {
    const g = { app, club, p, base: rondaArma(club, p), anota: anotacionNueva(), t0: performance.now(), hasta: 3, luz: null, listo: false, efectos: null, cajas: {} };
    juego = g;
    g.anota.elegido = enOrden(g.base.partido.titulares)[0] ?? null;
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
      <canvas class="tablero-vivo" id="tablero-vivo" width="1920" height="1080" aria-label="La cancha: tocá el puesto que estás preguntando"></canvas>
    </div>
    <div class="costado izq" id="izq"></div>
    <div class="costado der formacion-control arma-control" id="der"></div>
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
    empezarPista('arma');
    mostrarMarca();
    pintarCostados();
    prepararFormacion(g.base).catch(() => {}).then(() => {
        if (juego !== g) return;
        g.listo = true;
        g.t0 = performance.now();
        g.hasta = 3;
        pintarCostados();
    });
    const cuadro = () => {
        if (juego !== g) return;
        g.cuadro = requestAnimationFrame(cuadro);
        const lienzo = document.getElementById('tablero-vivo');
        if (!g.listo || !lienzo) return;
        const r = rondaViva(g), t = (performance.now() - g.t0) / 1000;
        // Desde cuándo está elegido ese puesto (se prende de a poco), y el de antes (se apaga).
        const va = g.anota.fin ? null : g.anota.elegido;
        if (!g.luz || g.luz.s !== va) g.luz = { s: va, de: Math.max(t, 1), antes: g.luz?.s ?? null };
        // Batería: quieta no se redibuja y, si solo respira el puesto que se pregunta, alcanza con 30 por segundo.
        if (t > g.hasta && (va === null || (g.par = !g.par))) return;
        g.cajas = {};
        dibujarArmaCancha(lienzo.getContext('2d'), t, r, r.aciertos, g.cajas, g.luz);
    };
    g.cuadro = requestAnimationFrame(cuadro);
}
function acomodar() {
    const lienzo = document.getElementById('lienzo-h');
    const girar = document.getElementById('girar');
    if (!juego || !lienzo) return;
    if (document.activeElement?.id === 'arma-otro') return; // con el teclado abierto («+ Otro») no se achica: al cerrarlo, vuelve
    const W = visualViewport?.width ?? innerWidth;
    const H = visualViewport?.height ?? innerHeight;
    const parado = H > W;
    girar.hidden = !parado;
    lienzo.style.visibility = parado ? 'hidden' : 'visible';
    const s = Math.min(W / 844, H / 390);
    lienzo.style.transform = `translate(${(W - 844 * s) / 2}px, ${(H - 390 * s) / 2}px) scale(${s})`;
}
// Hasta cuándo se mueve algo, desde ahora.
const moverVivo = (g, seg) => (g.hasta = Math.max(g.hasta, (performance.now() - g.t0) / 1000 + seg));
// La ronda «en vivo»: lo marcado hasta ahora, en segundos desde que arrancó.
function rondaViva(g) {
    const s = (h) => (h - g.t0) / 1000, a = g.anota;
    return {
        ...g.base,
        banco: a.banco ? s(a.banco) : 1e9,
        aciertos: a.marcas.map((m) => (m.c ? { c: true, momento: s(m.hora) } : { s: m.s, cat: m.cat, momento: s(m.hora) })),
        fin: a.fin ? s(a.fin) : Infinity
    };
}
const conSuplentes = (g) => g.base.partido.titulares.some((x) => x.l === 'SUP');
// Los que entraron: salen con SUPLENTES, solos cuando los once tienen a alguien, o al comprobar.
function sacarSuplentes(g, hora = performance.now()) {
    if (!g.anota.banco && conSuplentes(g)) g.anota.banco = hora;
}
// El puesto que sigue: el primero sin nadie, después del que se acaba de poner (o desde el principio).
function elegirElQueSigue(g) {
    const a = g.anota, ts = g.base.partido.titulares, H = historia(rondaViva(g));
    const libres = enOrden(ts).filter((s) => !H.fijo[s] && H.quien[s] === null);
    if (libres.length && libres.every((s) => ts[s].l === 'SUP')) sacarSuplentes(g, performance.now() + 400);
    a.elegido = libres.find((s) => ts[s].l !== 'SUP' || a.banco) ?? null;
    a.pide = 0;
}
function tocar(e) {
    const g = juego;
    if (!g) return;
    const a = g.anota, fin = Boolean(a.fin);
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    const cat = e.target.closest('[data-nombre]')?.dataset.nombre;
    const ahora = performance.now();
    if (cat !== undefined && !fin && g.listo) return poner(g, Number(cat));
    if (!accion && e.target.id === 'tablero-vivo' && !fin && g.listo) {
        // El puesto que se tocó: el más cercano que todavía no está bien.
        const b = e.target.getBoundingClientRect();
        const x = ((e.clientX - b.left) / b.width) * 1920, y = ((e.clientY - b.top) / b.height) * 1080;
        const { fijo } = historia(rondaViva(g));
        let mejor = null, dist = 80;
        for (const [s, c] of Object.entries(g.cajas)) {
            if (fijo[s]) continue;
            const d = Math.hypot(Math.max(c.x - x, 0, x - (c.x + c.w)), Math.max(c.y - y, 0, y - (c.y + c.h)));
            if (d < dist) [mejor, dist] = [Number(s), d];
        }
        if (mejor === null) return;
        [a.elegido, a.pide] = [mejor, ahora];
        return pintarCostados();
    }
    if (accion === 'otro-nombre' && !fin) return escribirOtro(g.app, g.club, g.p, g.base, (c) => juego === g && poner(g, c));
    if (accion === 'suplentes' && !fin) {
        sacarSuplentes(g);
        elegirElQueSigue(g);
        return pintarCostados();
    }
    if (accion === 'comprobar' && !fin) {
        const antes = historia(rondaViva(g));
        if (!antes.quien.some((x, s) => x !== null && !antes.fijo[s])) return;
        a.marcas.push({ c: true, hora: ahora });
        const H = historia(rondaViva(g)), control = H.controles.at(-1);
        elegirElQueSigue(g);
        moverVivo(g, control.vuelve - control.t + 1.5);
        setTimeout(() => juego === g && g.anota === a && sonar(control.mal ? 'no' : 'si'), (control.fin - control.t) * 1000);
        if (H.listo) terminar(g, g.t0 + (control.fin + 0.6) * 1000);
        return pintarCostados();
    }
    if (accion === 'volver' && !fin && a.marcas.length) {
        const m = a.marcas.pop();
        if (m.c) elegirElQueSigue(g);
        else {
            deshacerSonido();
            [a.elegido, a.pide] = [m.s, 0];
        }
        return pintarCostados();
    }
    if (accion === 'terminar' && !fin && g.listo) {
        sacarSuplentes(g);
        terminar(g, ahora);
        return pintarCostados();
    }
    if (accion === 'otro' && fin) {
        if (conMicrofono()) {
            prenderMicrofono();
            empezarRondaMicrofono();
        }
        empezarPista('arma');
        mostrarMarca();
        g.anota = anotacionNueva();
        g.anota.elegido = enOrden(g.base.partido.titulares)[0] ?? null;
        g.t0 = performance.now();
        g.hasta = 3;
        g.luz = null;
        g.efectos = null;
        return pintarCostados();
    }
    if (accion === 'bajar' || accion === 'compartir') {
        const archivo = g.efectos?.archivo;
        if (archivo) accion === 'bajar' ? bajarArchivo(archivo) : compartirArchivo(archivo);
    }
}
function poner(g, cat) {
    const a = g.anota;
    if (a.elegido === null || a.fin) return;
    a.marcas.push({ s: a.elegido, cat, hora: performance.now(), ...(a.pide ? { pide: a.pide } : {}) });
    sonar('pop');
    elegirElQueSigue(g);
    pintarCostados();
}
function terminar(g, hora) {
    g.anota.fin = hora;
    const { bien, n } = cuantos(g);
    moverVivo(g, (hora - performance.now()) / 1000 + 2.5 + n * 0.12);
    anotarResultado(`${bien} de ${n}`);
    guardarLaRonda(g);
    prepararPista(g);
}
// Cuántos quedaron bien y cuántos tienen a alguien (los que se ven desde el principio no cuentan).
function cuantos(g) {
    const ts = g.base.partido.titulares, H = historia(rondaViva(g));
    return { bien: H.bien, n: H.n, puestos: ts.filter((x, s) => !x.visto && (H.fijo[s] || H.quien[s] !== null)).length };
}

// A la izquierda: volver, cuántos puso y, al final, MARCAR y la pista de efectos. A la derecha, todo lo que se toca: el
// puesto que se está preguntando, los nombres, y VOLVER, COMPROBAR y TERMINAR; al final, OTRO HINCHA.
function pintarCostados() {
    const g = juego;
    if (!g) return;
    moverVivo(g, 2.5); // se tocó algo
    const a = g.anota, fin = Boolean(a.fin), ef = g.efectos, r = a.ronda;
    const H = historia(rondaViva(g)), { bien, n, puestos } = cuantos(g);
    const marcar = r?.estado === 'guardada' ? `<a class="grande marcar" href="#/rondas/${encodeURIComponent(r.id)}">${iconoOnda}MARCAR<small>Y VIDEO</small></a>`
        : r?.estado === 'guardando' ? `<button class="grande marcar" disabled>${iconoOnda}<small>GUARDANDO</small></button>` : '';
    const izq = fin
        ? marcar + (ef?.archivo
            ? `<p class="club-corto">EFECTOS</p>${soloEnviar(ef.archivo) ? '' : `<button class="grande efectos" data-accion="bajar">${iconoBajar}BAJAR</button>`}${puedeCompartir(ef.archivo) ? `<button class="grande efectos" data-accion="compartir">${iconoCompartir}ENVIAR</button>` : ''}`
            : '<span class="relleno"></span>')
        : '<span class="relleno"></span>';
    document.getElementById('izq').innerHTML = `
<a class="cuadrado" href="#/formacion/${g.club}/${encodeURIComponent(g.p.id)}" aria-label="Volver al partido">${flecha}</a>
<p class="tanteo bien">${fin ? bien : puestos}/${n}</p>${conMicrofono() ? htmlIndicador() : ''}${izq}`;
    const der = document.getElementById('der');
    if (fin) {
        der.innerHTML = `<p class="formacion-cuenta"><b>${bien}/${n}</b> <span>${bien === n ? 'TODOS BIEN' : 'BIEN'}</span></p><span class="relleno"></span><div class="formacion-botones"><button class="grande si" data-accion="otro">${iconoOtro}OTRO HINCHA</button></div>`;
        return;
    }
    // Los nombres que quedan: los que ya puso no están (vuelven si los saca, o si al comprobar estaban mal).
    const puestosYa = new Set(H.quien.filter((x) => x !== null));
    const bienYa = new Set(H.caras.map((h, s) => (H.fijo[s] ? h.at(-1).cat : null)));
    const nombres = enAbc(g.base).filter((x) => !puestosYa.has(x.cat) && !bienYa.has(x.cat));
    const falta = H.quien.some((x, s) => x !== null && !H.fijo[s]);
    der.innerHTML = `<p class="formacion-cuenta arma-puesto"><b>${a.elegido === null ? (falta ? '¿Comprobamos?' : 'Tocá un puesto') : esc(puestoTexto(g.base, a.elegido).toUpperCase())}</b></p>
<div class="arma-nombres${a.elegido === null ? ' espera' : ''}">${nombres.map((x) => `<button data-nombre="${x.cat}"${x.corto.length > 12 ? ' class="largo"' : ''}${g.listo && a.elegido !== null ? '' : ' disabled'}>${esc(x.corto)}</button>`).join('')}<button class="arma-otro" data-accion="otro-nombre"${a.elegido === null ? ' disabled' : ''}>+ OTRO</button></div>
<div class="arma-acciones">${conSuplentes(g) && !a.banco ? '<button class="formacion-banco pedir" data-accion="suplentes">SUPLENTES</button>' : ''}<button class="arma-comprobar" data-accion="comprobar"${falta ? '' : ' disabled'}>${iconoSi}COMPROBAR</button></div>
<div class="formacion-botones arma-botones"><button class="grande volver" data-accion="volver"${a.marcas.length ? '' : ' disabled'}>${iconoVolver}VOLVER</button><button class="grande sigue" data-accion="terminar"${g.listo ? '' : ' disabled'}>${iconoFin}TERMINAR</button></div>`;
}

function guardarLaRonda(g) {
    const a = g.anota;
    if (a.ronda) return;
    const inicio = inicioDePista();
    const seg = (h) => Math.round(h - inicio) / 1000;
    const p = pistaActual();
    const fecha = p?.fecha ?? Date.now();
    const entra = Math.max(0, seg(g.t0));
    // Cada jugador, cuando lo dijo (el toque, menos lo que tarda el dedo); comprobar, en el toque. Siempre en orden.
    let ultimo = entra + 1;
    const aciertos = a.marcas.map((m) => {
        const toque = seg(m.hora), momento = Math.round(Math.max(ultimo, m.c ? toque : toque - ADELANTO) * 1000) / 1000;
        ultimo = momento + 0.15;
        return m.c ? { c: true, toque, momento, movido: false } : { s: m.s, cat: m.cat, toque, momento, ...(m.pide && seg(m.pide) < momento - 0.2 ? { pide: seg(m.pide) } : {}), movido: false };
    });
    const { aciertos: _a, fin: _f, ...base } = g.base;
    const fin = Math.max(seg(a.fin), ultimo);
    const primero = aciertos.find((x) => !x.c && base.partido.titulares[x.s]?.l === 'SUP')?.momento ?? Infinity;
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
        const ronda = { ...base, id: `arma-${fecha}`, fecha, pista: p?.id ?? null, nombre: await nombreNuevo(fecha), entra, ...(a.banco ? { banco: Math.max(entra + 0.6, Math.min(seg(a.banco), primero - 0.7)) } : {}), aciertos, fin, eventos, carteles: [], video: false };
        try {
            await guardarRonda(conEncuadre(ronda), audio ? comprimirAudio({ ...audio, desde: -4 }) : null);
            Object.assign(esta, { estado: 'guardada', id: ronda.id });
        } catch {
            esta.estado = 'no';
        }
        if (juego === g && g.anota === a) pintarCostados();
    }, Math.max(4600, finHora - performance.now() + 4600));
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

// ---------- Cargar un video ya grabado ----------
// La pantalla de js/cargar-video.js, con su propio panel: la cancha con los puestos, los nombres y COMPROBAR. Cuando se
// pregunta por un puesto, se lo toca (desde ahí se prende); cuando el hincha dice quién, se toca el nombre. Si no se toca el
// puesto, va al primero que está libre y se prende desde que puso al anterior.
export function cargarVideoArma(app, club, p) {
    const base = rondaArma(club, p), ts = base.partido.titulares;
    let elegido = null, pide = null; // el puesto que se tocó, y en qué segundo del video
    const armar = (marcas) => ({ ...base, aciertos: marcas.map((m) => ({ ...m.d, momento: m.momento })) });
    // Cómo está todo en este momento del video: lo que ya pasó.
    const ahora = (ctx) => historia(armar(ctx.marcas.filter((m) => m.momento <= ctx.t + 0.001)));
    const elQueVa = (H) => (elegido !== null && !H.fijo[elegido] ? elegido : enOrden(ts).find((s) => !H.fijo[s] && H.quien[s] === null) ?? null);
    const ponerNombre = (cat, ctx) => {
        const s = elQueVa(ahora(ctx));
        if (s === null) return ctx.avisar('Tocá primero el puesto.');
        const d = { s, cat, nombre: cortoDe(base, cat), ...(pide !== null && elegido === s && ctx.t - pide > 0.3 ? { pide } : {}) };
        const antes = elegido;
        [elegido, pide] = [null, null];
        if (!ctx.marcar(d)) elegido = antes;
    };
    const comprobar = (ctx) => {
        const H = ahora(ctx);
        if (!H.quien.some((x, s) => x !== null && !H.fijo[s])) return ctx.avisar('Todavía no hay a quién comprobar.');
        [elegido, pide] = [null, null];
        ctx.marcar({ c: true });
    };
    // Los puestos, como en la cancha: arriba los delanteros y abajo el arquero; aparte, los que entraron.
    const filas = [['DEL'], ['MED'], ['DEF'], ['ARQ'], ['SUP']].map(([l]) => ts.map((_, s) => s).filter((s) => ts[s].l === l).sort((a, b) => (l === 'SUP' ? a - b : ts[a].u - ts[b].u))).filter((f) => f.length);
    return abrirCargarVideo(app, {
        juego: 'arma',
        ancha: true,
        rotulo: 'ARMA Y COMPRUEBA',
        volver: { texto: p.titulo, hash: `#/formacion/${club}/${encodeURIComponent(p.id)}` },
        lista: enOrden(ts).map((s) => ({ nombre: ts[s].corto })),
        cara: () => base.escudos.club ?? '',
        queAparece: null,
        botones: [],
        libre: {
            html: (ctx) => {
                const H = ahora(ctx), va = elQueVa(H);
                const puesto = (s) => {
                    const cara = H.caras[s].at(-1), hay = H.fijo[s] || H.quien[s] !== null;
                    const mal = !hay && H.caras[s].some((x) => x.cara === 'mal');
                    return `<button type="button" class="arma-lugar${H.fijo[s] ? ' bien' : hay ? ' puesto' : mal ? ' mal' : ''}${s === va ? ' va' : ''}" data-puesto="${s}"${H.fijo[s] ? ' disabled' : ''}>${ts[s].l === 'SUP' ? `<small>${esc(ts[s].pista || 'Suplente')}</small>` : ''}<b>${ts[s].visto ? esc(ts[s].corto) : hay ? esc(cortoDe(base, cara.cat)) : '?'}</b></button>`;
                };
                const quienes = new Set(H.quien.filter((x) => x !== null)), bien = new Set(H.caras.map((h, s) => (H.fijo[s] ? h.at(-1).cat : null)));
                return `<div class="arma-panel"><div class="arma-cancha">${filas.map((f) => `<div class="arma-fila${ts[f[0]].l === 'SUP' ? ' suplentes' : ''}">${f.map(puesto).join('')}</div>`).join('')}</div>
<div class="arma-quien"><p class="arma-va">${va === null ? 'Están todos puestos: tocá COMPROBAR, o un puesto para cambiarlo.' : `Ahora va: <b>${esc(puestoTexto(base, va))}</b>`}</p>
<div class="arma-lista">${enAbc(base).filter((x) => !bien.has(x.cat)).map((x) => `<button type="button" class="chip${quienes.has(x.cat) ? ' ya' : ''}" data-poner="${x.cat}">${esc(x.corto)}</button>`).join('')}<button type="button" class="chip arma-otro" data-otro>+ Otro</button></div>
<button type="button" class="ronda-chico cat-aparece arma-comprueba" data-comprobar>COMPROBAR <kbd>C</kbd></button></div></div>`;
            },
            tocar: (e, ctx) => {
                const s = e.target.closest('[data-puesto]')?.dataset.puesto, cat = e.target.closest('[data-poner]')?.dataset.poner;
                if (s !== undefined) {
                    [elegido, pide] = [Number(s), ctx.t];
                    return ctx.pintar();
                }
                if (cat !== undefined) return ponerNombre(Number(cat), ctx);
                if (e.target.closest('[data-comprobar]')) return comprobar(ctx);
                if (e.target.closest('[data-otro]')) {
                    document.querySelector('#fv-video')?.pause();
                    escribirOtro(app, club, p, base, (c) => ponerNombre(c, ctx));
                }
            },
            tecla: (k, ctx) => {
                if (k !== 'c' && k !== 'C') return false;
                comprobar(ctx);
                return true;
            },
            de: (m) => (m.d.c ? { texto: 'COMPRUEBAN', detalle: '', color: '#FFD23F' } : { texto: cortoDe(base, m.d.cat), detalle: puestoTexto(base, m.d.s), color: '#6CB4EE' }),
            // Una marca de antes: el jugador se busca por su nombre, por si cambió la lista del partido.
            sirve: (m) => {
                if (m.d.c) return true;
                m.d.cat = plantelDe(base).findIndex((_, cat) => cortoDe(base, cat) === m.d.nombre);
                return Boolean(ts[m.d.s]) && m.d.cat >= 0;
            }
        },
        momentos: ts.some((x) => x.l === 'SUP') ? [BOTON_SUPLENTES] : [],
        cartel: BOTON_CARTEL,
        termina: true,
        textos: {
            bajada: 'Para un video que ya grabaste. Lo mirás con la cancha al lado: cuando preguntás por un puesto lo tocás, y cuando el hincha dice quién, tocás el nombre. Cuando comprueban, COMPROBAR: la app sabe quién está bien. Después lo ajustás en Rondas y armás el video.',
            nota: 'Son los que jugaron; en la pantalla que sigue aparecen mezclados con los que no.',
            paso1: 'Tocá el puesto y después el nombre que dice',
            teclas: '<kbd>C</kbd> comprobar',
            va: (marcas) => {
                const u = marcas.at(-1);
                return !u ? 'Ninguna todavía' : u.d.c ? 'Comprobaron' : `${cortoDe(base, u.d.cat)}, ${puestoTexto(base, u.d.s).toLowerCase()}`;
            },
            sola: () => 'Con TERMINÓ, los que faltan aparecen en gris'
        },
        tablero: { ancho: 1920, alto: 1080 },
        ronda: ({ aciertos, final, momentos, carteles }) => {
            const marcas = aciertos.map(({ d: { nombre, ...d }, toque, momento }) => ({ ...d, toque, momento, movido: false }));
            const primera = marcas.length ? marcas[0].pide ?? marcas[0].momento : 4;
            const r = { ...base, entra: Math.max(0, Math.round((primera - (marcas[0]?.pide ? 1.6 : 4)) * 100) / 100), fin: final < 1e8 ? final : Infinity, aciertos: marcas, carteles: carteles ?? [], ...(Number.isFinite(momentos?.banco) ? { banco: momentos.banco } : {}) };
            // Si quedaron todos bien, no hace falta esperar: termina cuando giró la última.
            const H = historia({ ...r, fin: Infinity }), u = H.controles.at(-1);
            if (H.listo && u && r.fin < Infinity) r.fin = Math.max(r.fin, u.fin + 0.1);
            return r;
        },
        preparar: (r) => prepararFormacion(r),
        dibujar: (c, t, r) => dibujarArmaCancha(c, t, { ...r, lugarCartel: true }, r.aciertos)
    });
}
