// El Censo de hinchas: lo que se ve mientras se marca.
// Es una parte de js/censo.js, que se partió el 28/12/2026 (PF: «partir las cuatro pantallas grandes que quedaron enteras»). Importa de la base
// (js/censo-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { MIN_ENTRE } from './censo-video.js';
import { tc, barrasV, claroV } from './cargar-video.js';
import { flecha } from './iconos.js';
import { esc } from './comun.js';
import { escudoDeArchivo, MARCAR, NINGUNO, htmlEscudo, milesimas } from './censo-guardado.js';
import { cs, pintarEstado, pintarOtros, colorDe, pantalla } from './censo-base.js';
import { inicioToma, votosDe, avisar, abrirBuscador, sumarYVotar, buscarPersonas, salirDeCenso, ahora, tomaEn, volverA, votar, irAToma, irASinMarcar, sacarVoto, ponerCorte, sacarCorte, ordenarTeclas, guardarYAjustar, otroAca, tocar, alternar, acercar, equipoDe, ANTES_DEL_CORTE, finToma, duracion, cambio } from './censo-marcar.js';

// ---------- Lo que se ve ----------
function pintarMarcar() {
    const { app, ed } = cs;
    app.onclick = app.onchange = app.oninput = app.onkeydown = null;
    app.innerHTML = `
<section class="pagina cat-marcar fv-marcar censo-marcar">
  <div class="arriba"><button class="volver" data-volver>${flecha} ${esc(ed.nombre)}</button><p class="paso cat-paso">${cs.motor.rotulo} · <span>${esc(cs.archivo.name)}</span></p><p class="marca">PF CANCHA</p></div>
  <div class="cat-cuerpo">
    <div class="cat-izq"><div class="cat-pantalla"><video id="censo-video" playsinline preload="auto"></video><canvas id="censo-tabla" width="540" height="960" aria-label="Cómo va quedando la gráfica"></canvas></div></div>
    <div class="cat-linea">
      <div class="cat-transporte">
        <button class="ronda-chico" data-accion="anterior" title="La persona anterior (↑)">◀ Persona</button>
        <button class="ronda-chico fuerte" data-accion="play" id="censo-play">Reproducir</button>
        <button class="ronda-chico" data-accion="siguiente" title="La persona siguiente (↓)">Persona ▶</button>
        <span class="censo-velocidad" role="radiogroup" aria-label="Velocidad">${[0.5, 0.75, 1].map((v) => `<button class="ronda-chico" role="radio" data-velocidad="${v}">${String(v).replace('.', ',')}×</button>`).join('')}</span>
        <button class="ronda-chico" data-accion="frena" id="censo-frena"></button>
        <span class="cat-reloj" id="censo-reloj"></span>
        <span class="cat-zoom"><button class="ronda-chico" data-zoom="1" title="Ver más tiempo">−</button><button class="ronda-chico" data-zoom="-1" title="Ver más de cerca">+</button></span>
      </div>
      <canvas class="cat-lejos" id="censo-lejos" aria-label="Todo el video: clic para ir a ese momento"></canvas>
      <canvas class="cat-cerca" id="censo-cerca" aria-label="De cerca: arrastrá para moverte, o arrastrá una marca para correrla"></canvas>
      <p class="ronda-teclas">Las rayas finas son los cortes (cada persona) y las de color, ${cs.motor.textos.marca}: se arrastran. Teclado: ${cs.motor.textos.teclas} · <kbd>↑</kbd> <kbd>↓</kbd> la persona anterior o la siguiente · <kbd>Enter</kbd> repite · <kbd>+</kbd> otro en la misma toma · <kbd>←</kbd> <kbd>→</kbd> un cuadro · <kbd>Espacio</kbd> · <kbd>⌫</kbd> saca lo marcado · <kbd>⌘Z</kbd> <kbd>⌘⇧Z</kbd></p>
    </div>
    <div class="cat-der">
      <p class="ronda-nota" id="censo-estado" hidden></p>
      <div class="cat-seccion" id="censo-personas"></div>
      <div class="cat-seccion" id="censo-votar">
        <div class="cat-ahora" id="censo-ahora"></div>
        <div class="censo-botones" id="censo-botones"></div>
        ${cs.motor.busca ? `<input type="search" class="pyq-buscar" id="censo-otro" placeholder="Otro equipo: escribí su nombre" autocomplete="off">
        <div class="censo-resultados" id="censo-otros"></div>` : ''}
        <div class="censo-acciones" id="censo-acciones"></div>
      </div>
      <div class="cat-seccion" id="censo-lista-caja"></div>
      <div class="cat-seccion">
        <button class="boton" data-accion="guardar" id="censo-guardar">GUARDAR Y ARMAR EL VIDEO</button>
        <p class="ronda-nota">Lo marcado queda guardado solo. Esto lo pasa a Rondas, donde tocás ARMAR VIDEO.</p>
      </div>
    </div>
  </div>
</section>`;
    const video = document.getElementById('censo-video');
    cs.video = video;
    video.src = cs.url;
    video.onplay = video.onpause = pintarPlay;
    video.onloadedmetadata = () => {
        video.playbackRate = cs.velocidad;
        // El mismo video de antes: sigue en la primera persona sin equipo.
        const mismo = ed.cortes.length && Math.abs(ed.dur - video.duration) < 0.5;
        if (!mismo) {
            if (ed.votos.length && ed.dur) avisar('Este video dura distinto que el de antes: revisá que las marcas caigan bien.');
            return buscarPersonasDeEntrada();
        }
        const k = ed.cortes.findIndex((_, i) => !votosDe(i).length);
        video.currentTime = Math.max(0, inicioToma(k < 0 ? 0 : k) + 0.015);
        pintarPanel();
    };
    video.onerror = () => {
        cs.error = 'Este navegador no puede mostrar este video. Probá en Safari, o con una copia en H.264 (exportada desde CapCut).';
        pintarEstado();
    };
    app.onclick = alTocar;
    app.oninput = (e) => {
        if (e.target.id !== 'censo-otro') return;
        if (!cs.tBusca) abrirBuscador();
        cs.q = e.target.value;
        pintarOtros();
    };
    app.onchange = async (e) => {
        const archivo = e.target.dataset.subirEscudo !== undefined ? e.target.files?.[0] : null;
        if (!archivo) return;
        const nombre = cs.q.trim() || 'Equipo';
        try {
            const src = await escudoDeArchivo(archivo);
            if (cs) sumarYVotar(nombre, src);
        } catch {
            avisar('No se pudo usar esa imagen. Probá con otra.');
        }
    };
    manejarLejos(document.getElementById('censo-lejos'));
    manejarCerca(document.getElementById('censo-cerca'));
    cs.motor.preparar(cs.motor.rondaDe(ed)).then(() => cs && (cs.dibujado = ''));
    pintarPanel();
    pintarPlay();
    pintarEstado();
    cs.cuadro = requestAnimationFrame(vuelta);
}
function buscarPersonasDeEntrada() {
    if (cs.ed.cortes.length && cs.ed.votos.length) return pintarPanel();
    buscarPersonas();
}
function alTocar(e) {
    if (!cs) return;
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    b.blur(); // que Espacio no vuelva a tocar el último botón
    const d = b.dataset;
    if (d.volver !== undefined) {
        const { app, ed, motor } = cs;
        salirDeCenso();
        app.onclick = app.oninput = app.onchange = null;
        return motor.volver(app, ed);
    }
    if (cs.buscando >= 0) return;
    if (d.voto) {
        tocar(d.voto);
        return votar(d.voto);
    }
    if (d.sumar) return sumarYVotar(d.nombre, d.sumar);
    if (d.velocidad) {
        cs.velocidad = Number(d.velocidad);
        cs.video.playbackRate = cs.velocidad;
        guardarAjustes();
        return pintarPlay();
    }
    if (d.zoom) return acercar(Number(d.zoom));
    if (d.toma) return irAToma(Number(d.toma), { revisa: true });
    const hacer = {
        play: alternar,
        anterior: () => irAToma(tomaEn(ahora()) - 1, { revisa: true }),
        siguiente: () => irAToma(tomaEn(ahora()) + 1),
        repetir: () => irAToma(tomaEn(ahora()), { revisa: true }),
        frena: () => {
            cs.frena = !cs.frena;
            guardarAjustes();
            pintarPlay();
        },
        otro: otroAca,
        sacar: sacarVoto,
        deshacer: () => volverA(cs.paso - 1),
        corte: ponerCorte,
        'sacar-corte': sacarCorte,
        sin: irASinMarcar,
        teclas: ordenarTeclas,
        buscar: buscarPersonas,
        guardar: guardarYAjustar
    }[d.accion];
    hacer?.();
}
function guardarAjustes() {
    try {
        localStorage.setItem(MARCAR, JSON.stringify({ frena: cs.frena, velocidad: cs.velocidad }));
    } catch {
        /* vale para esta vez */
    }
}
function pintarPlay() {
    if (!cs) return;
    const b = document.getElementById('censo-play');
    if (b) b.textContent = cs.video?.paused ? 'Reproducir' : 'Pausa';
    for (const x of document.querySelectorAll('[data-velocidad]')) {
        x.classList.toggle('activo', Number(x.dataset.velocidad) === cs.velocidad);
        x.setAttribute('aria-checked', String(Number(x.dataset.velocidad) === cs.velocidad));
    }
    const f = document.getElementById('censo-frena');
    if (f) {
        f.textContent = cs.frena ? 'Se frena en cada persona' : 'De corrido';
        f.classList.toggle('activo', cs.frena);
        f.setAttribute('aria-pressed', String(cs.frena));
    }
}
// Si ya está definido, quién ganó y cuánto le sacó al segundo: desde ahí su número va amarillo.
function htmlGano() {
    const r = { ...cs.motor.rondaDe(cs.ed), enCurso: true };
    const g = cs.motor.gana(r);
    if (!g) return '';
    const n = new Map();
    for (const a of r.aciertos.slice(0, g.k + 1)) n.set(a.cat, (n.get(a.cat) ?? 0) + 1);
    const segundo = Math.max(0, ...[...n].filter(([q]) => q !== g.q).map(([, v]) => v));
    return `<p class="censo-gano"><b>Ya ganó ${esc((r.equipos ?? r.jugadores)[g.q]?.nombre ?? '')}</b> en la persona ${g.k + 1}: ${n.get(g.q)} a ${segundo}, y faltaban ${Math.max(0, cs.ed.meta - g.k - 1)}.</p>`;
}
function pintarPanel() {
    if (!cs) return;
    const { ed } = cs;
    const buscando = cs.buscando >= 0;
    const votos = new Map();
    for (const v of ed.votos) votos.set(v.e, (votos.get(v.e) ?? 0) + 1);
    const caja = document.getElementById('censo-personas');
    if (!caja) return;
    const n = ed.votos.length;
    // Tomas sin equipo entre la primera y la última marcada: se le pasó alguna, o es un corte de más.
    const tomas = ed.cortes.map((_, k) => votosDe(k));
    const ultima = tomas.findLastIndex((v) => v.length), primera = tomas.findIndex((v) => v.length);
    const vacias = tomas.filter((v, k) => !v.length && k > primera && k < ultima).length;
    caja.innerHTML = buscando
        ? `<h2>Buscando a las personas…</h2><div class="censo-barra"><i id="censo-avance" style="width:${cs.buscando}%"></i></div><p class="ronda-nota">Miro el video al doble de velocidad para encontrar los cortes. Dejá esta pantalla abierta.</p>`
        : `<h2>${n} ${n === 1 ? 'respuesta' : 'respuestas'}${ed.meta ? ` de ${ed.meta}` : ''}</h2><p class="ronda-nota">${ed.cortes.length ? `Encontré ${ed.cortes.length} ${ed.cortes.length === 1 ? 'toma' : 'tomas'}. Las que queden sin marcar no suman.` : 'Todavía no busqué a las personas.'}${vacias ? ` <b>Te ${vacias === 1 ? 'quedó 1 sin marcar' : `quedaron ${vacias} sin marcar`}.</b>` : ''}</p>${htmlGano()}
<div class="cat-dos"><button class="ronda-chico" data-accion="sin"${ed.cortes.length ? '' : ' disabled'}>Ir a la que falta</button><button class="ronda-chico" data-accion="buscar">Buscar de nuevo</button></div>`;
    document.getElementById('censo-votar').classList.toggle('apagado', buscando);
    document.getElementById('censo-botones').innerHTML = [...ed.equipos.map((e, i) => [e, i < 9 ? String(i + 1) : '']), ...(cs.motor.ninguno ? [[NINGUNO, '0']] : [])]
        .map(([e, tecla]) => `<button class="censo-boton" data-voto="${esc(e.id)}" title="${esc(e.nombre)}">${tecla ? `<kbd>${tecla}</kbd>` : ''}${htmlEscudo(e)}<span>${esc(e.nombre)}</span><b>${votos.get(e.id) ?? 0}</b></button>`).join('');
    document.getElementById('censo-acciones').innerHTML = `
<button class="ronda-chico" data-accion="repetir">Repetir <kbd>Enter</kbd></button>
<button class="ronda-chico${cs.sumar ? ' activo' : ''}" data-accion="otro" aria-pressed="${cs.sumar}">Otro acá <kbd>+</kbd></button>
<button class="ronda-chico" data-accion="sacar">Sacar <kbd>⌫</kbd></button>
<button class="ronda-chico" data-accion="deshacer"${cs.paso ? '' : ' disabled'}>Deshacer</button>
<button class="ronda-chico" data-accion="corte" title="Acá aparece otra persona">+ Corte acá</button>
<button class="ronda-chico" data-accion="sacar-corte" title="Esta toma y la anterior son la misma persona">Sacar el corte</button>
${cs.motor.busca ? `<button class="ronda-chico ancho" data-accion="teclas"${n ? '' : ' disabled'}>Los más votados, a las teclas 1 a 9</button>` : ''}`;
    const lista = [];
    tomas.forEach((v, k) => {
        if (v.length) for (const x of v) lista.push([k, equipoDe(x.e), x.t]);
        else lista.push([k, null, inicioToma(k)]);
    });
    document.getElementById('censo-lista-caja').innerHTML = `<h2>Persona por persona</h2><div class="censo-lista">${lista.map(([k, e, t]) => `<button class="censo-persona${e ? '' : ' vacia'}" data-toma="${k}" title="${e ? esc(e.nombre) : 'Sin marcar'} · ${tc(t).slice(3)}">${e ? htmlEscudo(e) : '?'}</button>`).join('') || '<p class="ronda-nota">Aparecen acá a medida que marcás.</p>'}</div>`;
    const g = document.getElementById('censo-guardar');
    g.disabled = !n || !cs.audio || buscando;
    g.textContent = 'GUARDAR Y ARMAR EL VIDEO';
    cs.dibujado = '';
    pintarAhora();
}
function pintarAhora() {
    const caja = document.getElementById('censo-ahora');
    if (!caja || !cs) return;
    const k = tomaEn(ahora());
    const v = votosDe(k);
    const n = cs.ed.cortes.length;
    caja.classList.toggle('espera', cs.espera);
    caja.innerHTML = `${v.length ? htmlEscudo(equipoDe(v.at(-1).e)) : '<i class="censo-hueco">?</i>'}<span><small>${k < 0 ? 'ANTES DE LA PRIMERA' : `TOMA ${k + 1} DE ${n}`}</small><b>${cs.sumar ? '¿Y el otro?' : v.length ? esc(v.map((x) => equipoDe(x.e).nombre).join(' + ')) : k < 0 ? 'Reproducí' : cs.motor.textos.pregunta}</b><small class="cat-cuando">${cs.espera ? `${cs.motor.textos.toca}. Si no contesta, seguí con ↓` : v.length ? cs.motor.textos.mal : cs.motor.textos.cuando}</small></span>`;
    for (const b of document.querySelectorAll('.censo-persona')) b.classList.toggle('actual', Number(b.dataset.toma) === k);
}
// En cada cuadro: el freno, la gráfica encima del video y la línea de tiempo.
function vuelta() {
    if (!cs) return;
    cs.cuadro = requestAnimationFrame(vuelta);
    const t = ahora();
    if (cs.buscando < 0 && cs.video && !cs.video.paused && !cs.video.seeking) {
        const k = tomaEn(t);
        if (k !== cs.toma) {
            // Entró en otra toma. Con el freno puesto, si se pasó de una sin equipo, vuelve a su final.
            const antes = cs.toma;
            if (antes >= 0 && k === antes + 1 && frenaEn(antes)) return frenar(antes);
            cs.toma = k;
            cs.hechas.delete(k);
            cs.revisa = false;
            pintarAhora();
        } else if (k >= 0 && t >= finToma(k) - ANTES_DEL_CORTE && frenaEn(k)) return frenar(k);
    } else if (cs.buscando < 0 && cs.video?.paused && !cs.espera) {
        const k = tomaEn(t);
        if (k !== cs.toma) {
            cs.toma = k;
            cs.hechas.delete(k);
            pintarAhora();
        }
    }
    dibujarTodo(t);
}
const frenaEn = (k) => cs.revisa || (cs.frena && !votosDe(k).length);
function frenar(k) {
    cs.video.pause();
    cs.video.currentTime = Math.max(inicioToma(k), finToma(k) - ANTES_DEL_CORTE);
    cs.toma = k;
    cs.revisa = false;
    cs.espera = true;
    pintarAhora();
}
function lienzo(id) {
    const c = document.getElementById(id);
    if (!c) return null;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
    }
    const x = c.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { x, w: c.clientWidth, h: c.clientHeight };
}
function dibujarTodo(t) {
    const ancho = document.getElementById('censo-lejos')?.clientWidth;
    const clave = `${t}|${cs.ventana}|${cs.paso}|${cs.historia.length}|${Boolean(cs.picos)}|${ancho}|${cs.buscando}|${cs.arrastre ?? ''}`;
    if (clave === cs.dibujado) return;
    cs.dibujado = clave;
    const reloj = document.getElementById('censo-reloj');
    if (reloj) reloj.textContent = `${tc(t)} / ${tc(duracion())}`;
    const tabla = document.getElementById('censo-tabla');
    if (tabla) {
        const r = { ...cs.motor.rondaDe(cs.ed), enCurso: true };
        if (cs.buscando >= 0) tabla.getContext('2d').clearRect(0, 0, tabla.width, tabla.height);
        else cs.motor.dibujar(tabla.getContext('2d'), t, r, r.aciertos, { fondo: false });
    }
    const D = duracion();
    const color = new Map(cs.ed.equipos.map((e, i) => [e.id, colorDe(i)]));
    const l = lienzo('censo-lejos');
    if (l) {
        const { x, w, h } = l;
        x.fillStyle = '#0d1410';
        x.fillRect(0, 0, w, h);
        barrasV(x, cs.picos?.lejos, 0, D, w, h, '#3d5a48');
        x.fillStyle = 'rgba(117,170,219,0.16)';
        x.fillRect(((t - cs.ventana / 2) / D) * w, 0, (cs.ventana / D) * w, h);
        for (const v of cs.ed.votos) {
            x.fillStyle = color.get(v.e) ?? '#E8112D';
            x.fillRect(Math.round((v.t / D) * w), 0, 2, h);
        }
        x.fillStyle = '#ffd34d';
        x.fillRect(Math.round((t / D) * w) - 1, 0, 2, h);
    }
    const q = lienzo('censo-cerca');
    if (!q) return;
    const { x, w, h } = q;
    const V = cs.ventana, t0 = t - V / 2, t1 = t + V / 2;
    const enX = (s) => ((s - t0) / V) * w;
    x.fillStyle = '#0d1410';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#060a08';
    if (t0 < 0) x.fillRect(0, 0, enX(0), h);
    if (t1 > D) x.fillRect(enX(D), 0, w - enX(D), h);
    // Las tomas sin equipo, apenas marcadas.
    cs.ed.cortes.forEach((c, k) => {
        const b = finToma(k);
        if (b < t0 || c > t1) return;
        if (!votosDe(k).length) {
            x.fillStyle = 'rgba(255,255,255,0.05)';
            x.fillRect(enX(c), 0, enX(b) - enX(c), h);
        }
    });
    barrasV(x, cs.picos?.cerca, t0, t1, w, h, '#5d8f6e');
    x.fillStyle = 'rgba(255,255,255,0.75)';
    for (const c of cs.ed.cortes) if (c >= t0 && c <= t1) x.fillRect(Math.round(enX(c)), 0, 1, h);
    x.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
    x.textBaseline = 'middle';
    for (const v of cs.ed.votos) {
        const px = Math.round(enX(v.t));
        if (px < -160 || px > w + 10) continue;
        const col = color.get(v.e) ?? '#E8112D';
        const nombre = equipoDe(v.e)?.nombre ?? '';
        x.fillStyle = col;
        x.fillRect(px - 1, 0, 3, h);
        x.fillRect(px, h - 22, x.measureText(nombre).width + 10, 18);
        x.fillStyle = claroV(col) > 0.5 ? '#0a0f0c' : '#ffffff';
        x.fillText(nombre, px + 5, h - 13);
    }
    x.fillStyle = '#ffd34d';
    x.fillRect(Math.round(w / 2) - 1, 0, 2, h);
}
function irAlTiempo(t) {
    cs.video.pause();
    cs.espera = false;
    cs.video.currentTime = Math.max(0, Math.min(duracion(), t));
}
function manejarLejos(c) {
    const ir = (e) => {
        if (cs.buscando >= 0) return;
        const caja = c.getBoundingClientRect();
        irAlTiempo(((e.clientX - caja.left) / caja.width) * duracion());
    };
    c.onpointerdown = (e) => {
        c.setPointerCapture(e.pointerId);
        ir(e);
        c.onpointermove = ir;
    };
    c.onpointerup = c.onpointercancel = () => (c.onpointermove = null);
}
// De cerca: se arrastra para moverse; un voto o un corte, para correrlo (sin pasar a sus vecinos).
function manejarCerca(c) {
    const cual = (clientX) => {
        const caja = c.getBoundingClientRect();
        const px = (t) => caja.left + ((t - ahora()) / cs.ventana + 0.5) * caja.width;
        let mejor = null, dist = 8;
        const mirar = (que, i, t, ventaja) => {
            const d = Math.abs(px(t) - clientX) + ventaja;
            if (d <= dist) {
                dist = d;
                mejor = { que, i };
            }
        };
        cs.ed.votos.forEach((v, i) => mirar('voto', i, v.t, 0));
        cs.ed.cortes.forEach((t, i) => mirar('corte', i, t, 2));
        return mejor;
    };
    const mover = (m, t) => {
        t = milesimas(Math.max(0, Math.min(duracion(), t)));
        const L = m.que === 'voto' ? cs.ed.votos.map((v) => v.t) : cs.ed.cortes;
        const min = (L[m.i - 1] ?? -1) + (m.que === 'voto' ? MIN_ENTRE : 0.08), max = (L[m.i + 1] ?? Infinity) - (m.que === 'voto' ? MIN_ENTRE : 0.08);
        t = Math.max(min, Math.min(max, t));
        if (m.que === 'voto') cs.ed.votos[m.i].t = milesimas(t);
        else cs.ed.cortes[m.i] = milesimas(t);
        cs.arrastre = t;
    };
    const libre = (e) => (c.style.cursor = cual(e.clientX) ? 'ew-resize' : 'grab');
    c.onpointermove = libre;
    c.onpointerdown = (e) => {
        if (cs.buscando >= 0) return;
        cs.video.pause();
        c.setPointerCapture(e.pointerId);
        const m = cual(e.clientX), x0 = e.clientX, t0 = ahora();
        let movio = false;
        c.onpointermove = (ev) => {
            if (Math.abs(ev.clientX - x0) > 3) movio = true;
            if (!movio) return;
            const caja = c.getBoundingClientRect();
            if (m) mover(m, t0 + ((ev.clientX - caja.left) / caja.width - 0.5) * cs.ventana);
            else irAlTiempo(t0 - ((ev.clientX - x0) / caja.width) * cs.ventana);
        };
        c.onpointerup = c.onpointercancel = (ev) => {
            c.onpointermove = libre;
            c.onpointerup = c.onpointercancel = null;
            if (!cs) return;
            if (m && movio) {
                cs.arrastre = null;
                cambio();
            } else if (!movio) {
                const caja = c.getBoundingClientRect();
                irAlTiempo(t0 + ((ev.clientX - caja.left) / caja.width - 0.5) * cs.ventana);
            }
        };
    };
    c.onwheel = (e) => {
        e.preventDefault();
        if (cs.buscando >= 0) return;
        if (e.ctrlKey) return acercar(e.deltaY > 0 ? 1 : -1);
        const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        irAlTiempo(ahora() + (d / c.getBoundingClientRect().width) * cs.ventana);
    };
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./censo-base.js).
Object.assign(pantalla, { pintarMarcar, pintarPanel });
