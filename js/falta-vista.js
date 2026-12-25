// Los juegos de ediciones: la vista previa (el tablero como va a salir en el video) y encuadrar el fondo.
// Es una parte de js/falta.js, que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la base (js/falta-base.js) y de las
// partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { puedeCompartir, soloEnviar, anotarResultado, pistaActual, archivoDePista } from './sonidos.js';
import { htmlIndicador, conMicrofono } from './limpio.js';
import { abrirCargarVideo, salirDeCargarVideo } from './cargar-video.js';
import { encajarRotulos } from './pantalla.js';
import { seMuestra, SELLOS, botonesRespuesta } from './respuestas.js';
import { opacidadDe, marcarFoto, cajaFondo, estiloDe, deCarrera, piezas as PZ } from './falta-video.js';
import { M, tonosCompletos, vistaAcerto, fotoMarcada, ponerVistaActual, ponerFotoMarcada, moverActual, imagenChica, dibujarFondoChico, esc, iconoComentario, juego, moverVivo, ponerFondo, flecha, iconoSi, iconoNo, iconoOjo, iconoSigue, iconoVolver, iconoOtro, iconoBajar, iconoCompartir, iconoOnda, pantalla } from './falta-base.js';
import { claveFondo, banderaDe, claveFoto, claveFondoAcerto, extrasDe, claveFondoJugador, srcDe, edicionDe, imagenesDe } from './falta-ediciones.js';

// ---------- La vista previa (PF, 16/12/2026): el tablero como va a salir en el video, mientras se arma ----------
// «Antes»: con el «?»; «Con ACERTÓ»: con el escudo ya aparecido. Se dibuja con el mismo motor del video
// (js/falta-video.js), con el fondo (el propio del jugador o el de la edición) y los colores de la edición.
let vistaTurno = 0;
function rondaDeVista(ed, j, imgs) {
    return {
        edicion: ed.id,
        fondo: imgs.get(claveFondo(ed.id)) ?? null,
        fondoAcerto: imgs.get(claveFondoAcerto(ed.id)) ?? null,
        opacidad: opacidadDe(ed),
        encuadre: ed.encuadre ?? null,
        tonos: tonosCompletos(ed),
        marco: ed.marco ?? null,
        bandera: banderaDe(ed, imgs),
        seg: 0,
        carreras: [{
            id: j.id,
            nombre: j.nombre,
            placa: (j.nombre?.trim() || 'Nombre y apellido').toUpperCase(),
            esc: (j.esc ?? []).map((e) => ({ club: e.club, anios: e.anios, src: srcDe(e.src, imgs) })),
            foto: imgs.get(claveFoto(ed.id, j.id)) ?? null,
            ...M.datos(j),
            ...(M.extra?.(ed, j, imgs) ?? {}),
            ...(M.tapar ? { falta: Number.isInteger(j.falta) ? j.falta : -1 } : {}),
            ...extrasDe(ed, j, imgs),
            fondo: imgs.get(claveFondoJugador(ed.id, j.id)) ?? null,
            opacidad: opacidadDe(j),
            encuadre: j.encuadre ?? null,
            mover: j.mover ?? null
        }],
        pasos: [0],
        final: 1e9,
        aciertos: vistaAcerto ? [{ k: 0, tipo: 'si', momento: 0 }] : []
    };
}
export async function pintarVista(ed, j, imgs) {
    const lienzo = document.getElementById('falta-vista');
    if (!lienzo || !ed || !j) return;
    const turno = ++vistaTurno;
    const r = rondaDeVista(ed, j, imgs);
    await M.preparar(r).catch(() => {});
    if (turno !== vistaTurno || !lienzo.isConnected) return; // ya hay una más nueva, o se fue de la pantalla
    M.dibujar(lienzo.getContext('2d'), vistaAcerto ? 3 : 2, r);
    ponerVistaActual(r);
    if (fotoMarcada) (M.marcar ?? marcarFoto)(lienzo.getContext('2d'), r.carreras[0]);
}

export const PASO_BOTON = 3;
function teclasFoto(e) {
    if (!fotoMarcada || !moverActual || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest?.('input, textarea, select')) return;
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (e.key === 'Escape') {
        ponerFotoMarcada(false);
        return moverActual(0, 0);
    }
    const dz = { '+': 1, '=': 1, '-': -1, _: -1 }[e.key];
    if (dz) {
        e.preventDefault();
        return moverActual(0, 0, dz);
    }
    if (!d) return;
    e.preventDefault();
    const paso = e.shiftKey ? 10 : 1;
    moverActual(d[0] * paso, d[1] * paso);
}
addEventListener('keydown', teclasFoto);

// ---------- Encuadrar el fondo (PF, 17/12/2026): moverlo y agrandarlo; ver cajaFondo en falta-video.js ----------
// La vista chica del fondo (el tablero sin el marco) se toca para marcarla; marcada, las flechas del teclado la corren
// (con Shift, de a 10) y + y − la agrandan o la achican; también se arrastra (con el mouse o con el dedo). En el
// celular, los botones ◀ ▲ ▼ ▶ − + y «Centrar». Siempre cubre todo el cuadro.
const PASO_ZOOM = 0.05;
let encuadre = null; // el que está en pantalla: { cual, mover(dx, dy, dzoom), centrar(), marcado }
function teclasEncuadre(e) {
    if (!encuadre?.marcado || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest?.('input, textarea, select')) return;
    if (!document.getElementById(`falta-fondo-vista-${encuadre.cual}`)) return (encuadre = null);
    const paso = e.shiftKey ? 10 : 1;
    const d = { ArrowLeft: [-paso, 0, 0], ArrowRight: [paso, 0, 0], ArrowUp: [0, -paso, 0], ArrowDown: [0, paso, 0], '+': [0, 0, PASO_ZOOM], '=': [0, 0, PASO_ZOOM], '-': [0, 0, -PASO_ZOOM], _: [0, 0, -PASO_ZOOM] }[e.key];
    if (e.key === 'Escape') return encuadre.marcar(false);
    if (!d) return;
    e.preventDefault();
    encuadre.mover(...d);
}
addEventListener('keydown', teclasEncuadre);
// Tocar afuera de la vista y de sus botones la desmarca.
addEventListener('pointerdown', (e) => {
    if (encuadre?.marcado && !e.target.closest?.(`#falta-fondo-vista-${encuadre.cual}, [data-encuadre-cual="${encuadre.cual}"]`)) encuadre.marcar(false);
});
export function prepararEncuadre({ cual, src, opacidad, leer, guardar, alCambiar }) {
    const lienzo = document.getElementById(`falta-fondo-vista-${cual}`);
    if (!lienzo) return;
    const seguia = encuadre?.cual === cual && encuadre.marcado;
    const dibujar = () => dibujarFondoChico(lienzo, src, opacidad(), leer(), encuadre?.marcado);
    let reloj = 0;
    const poner = (nuevo, guardarYa) => {
        const limpio = nuevo.zoom > 1 || nuevo.x || nuevo.y ? nuevo : null;
        lienzo.encuadre = limpio;
        clearTimeout(reloj);
        const hacer = () => {
            guardar(limpio);
            alCambiar();
        };
        if (guardarYa) hacer();
        else reloj = setTimeout(hacer, 250);
        dibujarFondoChico(lienzo, src, opacidad(), limpio, encuadre?.marcado);
    };
    encuadre = {
        cual,
        marcado: seguia,
        marcar(si) {
            this.marcado = si;
            dibujar();
        },
        async mover(dx, dy, dzoom) {
            const im = await imagenChica(src);
            if (!im) return;
            const actual = lienzo.encuadre ?? { zoom: 1, x: 0, y: 0 };
            poner(cajaFondo(im.naturalWidth, im.naturalHeight, { zoom: (actual.zoom ?? 1) + dzoom, x: (actual.x ?? 0) + dx, y: (actual.y ?? 0) + dy }).encuadre);
        },
        centrar() {
            poner({ zoom: 1, x: 0, y: 0 }, true);
        }
    };
    lienzo.encuadre = leer() ?? null;
    dibujar();
    // Arrastrar: con el mouse o con el dedo, la imagen sigue al puntero (en unidades del tablero).
    let arrastre = null;
    lienzo.onpointerdown = (e) => {
        encuadre.marcar(true);
        arrastre = { x: e.clientX, y: e.clientY };
        lienzo.setPointerCapture?.(e.pointerId);
    };
    lienzo.onpointermove = (e) => {
        if (!arrastre) return;
        const k = 674 / lienzo.getBoundingClientRect().width;
        const dx = Math.round((e.clientX - arrastre.x) * k), dy = Math.round((e.clientY - arrastre.y) * k);
        if (!dx && !dy) return;
        arrastre = { x: arrastre.x + dx / k, y: arrastre.y + dy / k };
        encuadre.mover(dx, dy, 0);
    };
    lienzo.onpointerup = lienzo.onpointercancel = () => (arrastre = null);
    for (const b of document.querySelectorAll(`[data-encuadre-cual="${cual}"]`)) {
        b.onclick = (e) => {
            e.stopPropagation();
            const que = b.dataset.encuadre;
            if (que === 'centrar') return encuadre.centrar();
            if (que === 'mas' || que === 'menos') return encuadre.mover(0, 0, que === 'mas' ? PASO_ZOOM * 2 : -PASO_ZOOM * 2);
            const [dx, dy] = que.split(',').map(Number);
            encuadre.mover(dx * 3, dy * 3, 0);
        };
    }
}

// Lo que cambia dentro de una carrera: el escudo que falta, la placa, el sello, el reloj y los botones.
// Los colores de un jugador en la cancha: los propios, si tiene (ver deCarrera en js/falta-video.js), o los de la edición.
export const estiloCarrera = (g, cur) => (cur.estilo ? estiloDe(deCarrera(g.ed, cur)) : g.estilo);
export function pintarRespuesta() {
    const g = juego;
    if (!g || g.i >= g.lista.length) return;
    const cur = g.lista[g.i];
    const k = estiloCarrera(g, cur);
    const r = g.res[cur.id];
    const acerto = g.rev && r === 'si', ve = g.rev && seMuestra({ tipo: r }); // `ve`: se muestra (lo sacó, o se lo dijeron)
    if (g.motor.enLienzo) {
        moverVivo(g, 2);
        pintarReloj();
        return pintarCostados();
    }

    const figura = document.getElementById('figura');
    figura.innerHTML = cur.foto ? `<img src="${cur.foto}" alt="">` : '';
    // Corrida y agrandada como en el video: la misma cuenta (cajaFoto), adentro de su caja.
    const im = figura.querySelector('img');
    const encajar = () => {
        const k = PZ.cajaFoto(im.naturalWidth, im.naturalHeight, cur.mover);
        Object.assign(im.style, { inset: 'auto', left: `${k.x - PZ.TX - figura.offsetLeft}px`, top: `${k.y - PZ.TY}px`, width: `${k.w}px`, height: `${k.h}px` });
    };
    if (im && cur.mover) im.complete && im.naturalWidth ? encajar() : im.addEventListener('load', encajar);
    document.getElementById('falta-hueco')?.classList.toggle('revelado', ve);
    // El fondo del ACERTÓ (el suyo o el de la edición), si hay; con VOLVER, el de antes.
    const fondoAcerto = cur.fondoAcerto || g.fondoAcerto;
    if (fondoAcerto) {
        const tablero = document.getElementById('tablero');
        if (acerto) ponerFondo(tablero, fondoAcerto, cur.fondoAcerto && cur.fondo ? cur.opacidad : g.opacidad, null);
        else ponerFondo(tablero, cur.fondo || g.fondo, cur.fondo ? cur.opacidad : g.opacidad, cur.fondo ? cur.encuadre : g.encuadre);
    }

    const z = g.rev && !ve
        ? { bg: '#0b0b0b', txt: '#ffffff', sombra: k.acento, texto: 'DEJALO EN LOS COMENTARIOS', tam: 24, icono: true, anim: true }
        : { bg: k.placa, txt: k.placaTxt, sombra: k.placaSombra, texto: cur.placa, tam: cur.placa.length > 16 ? 28 : cur.placa.length > 12 ? 31 : 34, icono: false, anim: false };
    document.getElementById('zocalo').innerHTML = `<p class="${z.anim ? 'entra' : ''}" style="background:${z.bg};color:${z.txt};box-shadow:5px 5px 0 ${z.sombra}"><span style="font-size:${z.tam}px">${z.icono ? iconoComentario : ''}${esc(z.texto)}</span></p>`;

    const sello = g.rev ? SELLOS[r] : null;
    document.getElementById('sello').innerHTML = sello ? `<p class="sello" style="background:${sello[1]}">${sello[0]}</p>` : '';
    pintarReloj();
    pintarCostados();
}

export function pintarReloj() {
    const g = juego;
    const caja = document.getElementById('reloj');
    if (!g || !caja) return;
    if (!g.seg || g.rev) {
        caja.innerHTML = '';
        return;
    }
    const urgente = g.t <= 5;
    const color = urgente ? '#ff4757' : g.estilo.acento;
    caja.innerHTML = `<div class="reloj" style="background: conic-gradient(${color} ${Math.round((g.t / g.seg) * 360)}deg, #3a3a3a 0)"><span style="color:${urgente ? '#ff8a94' : '#fff'}">${g.t}</span></div>`;
}

// ACERTÓ y NO SUPO a la derecha, uno arriba del otro; al tocar uno, OTRA y VOLVER (y con NO SUPO, MOSTRAR, por si le dicen
// la respuesta: PF, 23/12/2026). A la izquierda, volver a la
// edición, el tanteo y, al final, MARCAR y la pista de efectos (como en la carrera).
export function pintarCostados() {
    const g = juego;
    const valores = Object.values(g.res);
    const bien = valores.filter((v) => v === 'si').length;
    const mal = valores.length - bien;
    const fin = g.i >= g.lista.length;
    const sinSaber = !fin && ['no', 'tiempo'].includes(g.res[g.lista[g.i].id]); // todavía se le puede decir
    const ef = g.efectos;
    const r = fin ? g.anota.ronda : null;
    const marcar = r?.estado === 'guardada' ? `<a class="grande marcar" href="#/rondas/${encodeURIComponent(r.id)}">${iconoOnda}MARCAR<small>Y VIDEO</small></a>`
        : r?.estado === 'guardando' ? `<button class="grande marcar" disabled>${iconoOnda}<small>GUARDANDO</small></button>` : '';
    const izq = fin
        ? marcar + (ef?.archivo
            ? `<p class="club-corto">EFECTOS</p>${soloEnviar(ef.archivo) ? '' : `<button class="grande efectos" data-accion="bajar">${iconoBajar}BAJAR</button>`}${puedeCompartir(ef.archivo) ? `<button class="grande efectos" data-accion="compartir">${iconoCompartir}ENVIAR</button>` : ''}`
            : ef?.estado === 'armando'
                ? `<p class="club-corto">EFECTOS</p><button class="grande efectos" disabled>${iconoBajar}…</button>`
                : '<span class="relleno"></span>')
        : '<span class="relleno"></span>';
    const der = fin
        ? `<button class="grande si" data-accion="otro">${iconoOtro}OTRO<br>HINCHA</button>`
        : g.rev
            ? `<button class="grande sigue" data-accion="sigue">${iconoSigue}${g.i === g.lista.length - 1 ? 'FINAL' : 'OTRA'}</button>${sinSaber ? `<button class="grande dicha" data-accion="dicha">${iconoOjo}MOSTRAR</button>` : ''}<button class="grande volver" data-accion="volver">${iconoVolver}VOLVER</button>`
            : `<button class="grande si" data-accion="si">${iconoSi}ACERTÓ</button><button class="grande no" data-accion="no">${iconoNo}NO SUPO</button>`;
    document.getElementById('izq').innerHTML = `
<a class="cuadrado" href="${M.ruta}/${encodeURIComponent(g.ed.id)}" aria-label="Volver a la edición">${flecha}</a>
<p class="tanteo bien">✓ ${bien}</p><p class="tanteo mal">✗ ${mal}</p>${conMicrofono() ? htmlIndicador() : ''}${izq}`;
    document.getElementById('der').innerHTML = `
<p class="cuadrado">${Math.min(g.i + 1, g.lista.length)}/${g.lista.length}</p>
<p class="club-corto" style="color:${g.estilo.acento}">${esc(g.estilo.corto)}</p>${der}`;
    encajarRotulos(document.getElementById('lienzo-h') ?? document);
}

// El resultado: «ACERTÓ 2 DE 3» y una tarjeta por carrera, con sus escudos y el nombre (acá el nombre va siempre:
// la pregunta es el escudo). El que faltaba, si no lo sacó, queda como «?» (para los comentarios).
const corto = (placa) => {
    if (placa.length <= 14) return placa;
    const partes = placa.split(' ');
    return partes.length > 1 ? `${partes[0][0]}. ${partes[partes.length - 1]}` : placa;
};
export function pintarFinal() {
    const g = juego;
    const k = g.estilo;
    const bien = Object.values(g.res).filter((v) => v === 'si').length;
    const n = g.lista.length;
    if (g.motor.enLienzo) {
        document.getElementById('tablero').innerHTML = '';
        moverVivo(g, 2.5 + n * 0.08);
        anotarResultado(`Acertó ${bien} de ${n}`);
        if (g.anota.final) pantalla.guardarLaRonda(g);
        prepararPista(g);
        return pintarCostados();
    }
    const cols = n <= 4 ? n : n <= 8 ? 4 : 5;
    const ancho = Math.floor((640 - (cols - 1) * 12) / cols);
    const mini = ancho >= 140 ? 26 : 22;
    const tarjetas = g.lista.map((j, i) => {
        const si = g.res[j.id] === 'si', ve = seMuestra({ tipo: g.res[j.id] });
        const escudos = j.esc.map((e, x) => (x === j.falta && !ve ? '<b class="mini-signo">?</b>' : `<img src="${e.src}" alt="">`)).join('');
        const placa = si
            ? `<p class="mini-placa" style="background:${k.placa};color:${k.placaTxt};box-shadow:3px 3px 0 ${k.placaSombra}"><span>${esc(corto(j.placa))}</span></p>`
            : `<p class="mini-placa" style="background:#0b0b0b;color:#fff;box-shadow:3px 3px 0 #0b0b0b55"><span>${esc(corto(j.placa))}</span></p>`;
        return `<div class="tarjeta-final" style="width:${ancho}px;animation-delay:${(0.25 + i * 0.08).toFixed(2)}s">
  <span class="tilde-final" style="background:${si ? '#19e065' : '#ff4757'}">${si ? '✓' : '✗'}</span>
  <div class="mini-escudos" style="--mini:${mini}px">${escudos}</div>
  ${placa}
</div>`;
    }).join('');
    ponerFondo(document.getElementById('tablero'), g.fondo || g.lista.at(-1)?.fondo, g.fondo ? g.opacidad : g.lista.at(-1)?.opacidad, g.fondo ? g.encuadre : g.lista.at(-1)?.encuadre);
    document.getElementById('tablero').innerHTML = `
<div class="final-carrera">
  <p class="final-placa" style="box-shadow:6px 6px 0 ${k.acento}"><span>ACERTÓ <b style="color:${k.acento}">${bien} DE ${n}</b></span></p>
  <div class="final-tarjetas" style="max-width:${cols * ancho + (cols - 1) * 12}px">${tarjetas}</div>
</div>`;
    anotarResultado(`Acertó ${bien} de ${n}`);
    if (g.anota.final) pantalla.guardarLaRonda(g);
    prepararPista(g);
    pintarCostados();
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

// ---------- Cargar video (PF, 18/12/2026: «además de a jugar, cargar video… a medida que voy escuchándolo lo voy
// anotando») ----------
// La pantalla es la de js/cargar-video.js, compartida con los demás juegos; acá va el motor de ¿Qué equipo falta?:
// jugador por jugador, cuándo aparece su carrera (APARECE, opcional) y qué contestó (ACERTÓ, NO SABE o NO ACERTÓ, si le dicen la respuesta).
export async function faltaVideo(app, id) {
    salirDeCargarVideo();
    const ed = edicionDe(id);
    if (!ed) return (location.hash = M.ruta);
    if (!pantalla.enSuJuego(ed)) return;
    const hash = location.hash;
    const imgs = await imagenesDe(ed.id);
    if (location.hash !== hash) return;
    const lista = pantalla.listaDeJuego(ed, imgs);
    if (!lista.length) return (location.hash = `${M.ruta}/${encodeURIComponent(id)}`);
    const fondo = imgs.get(claveFondo(ed.id)) ?? null;
    const bandera = banderaDe(ed, imgs);
    const su = M.pareja ? 'La pareja' : M.id === 'pase' ? 'Su pase' : 'Su carrera';
    return abrirCargarVideo(app, {
        juego: M.id,
        rotulo: M.pregunta,
        volver: { texto: ed.nombre, hash: `${M.ruta}/${encodeURIComponent(ed.id)}` },
        lista,
        cara: (j) => j.foto || j.esc.find((e, i) => i !== j.falta)?.src || '',
        caraLista: (j) => j.foto || '',
        queAparece: M.queAparece,
        botones: botonesRespuesta('NO SABE'),
        clase: 'fv-tres',
        textos: {
            bajada: 'Para un video que ya grabaste. Lo mirás con el tablero al lado y marcás, jugador por jugador, cuándo aparece su carrera y si acertó, no sabe o le dicen la respuesta. Después lo ajustás en Rondas y armás el video.',
            nota: 'Van en el orden de la edición.',
            paso1: `Cuando aparece ${M.queAparece}, tocá APARECE (si querés); cuando el hincha contesta, el botón que va`,
            sola: (k) => `${su} aparece sol${M.id === 'pase' ? 'o' : 'a'}, ${k === 0 ? '4 s antes de la respuesta' : '1,5 s después de la respuesta anterior'} (con APARECE ${M.id === 'pase' ? 'lo' : 'la'} corrés)`,
            marcada: (t) => `${su} aparece en ${t}`
        },
        tablero: { ancho: 1920, alto: 1080 },
        ronda: ({ n, pasos, aciertos, final }) => ({
            edicion: ed.id,
            nombreEdicion: ed.nombre,
            fondo,
            fondoAcerto: imgs.get(claveFondoAcerto(ed.id)) ?? null,
            opacidad: opacidadDe(ed),
            encuadre: ed.encuadre ?? null,
            tonos: tonosCompletos(ed),
            marco: ed.marco ?? null,
            bandera,
            seg: 0,
            carreras: lista.slice(0, n),
            pasos,
            final,
            aciertos
        }),
        preparar: M.preparar,
        dibujar: M.dibujar
    });
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./falta-base.js).
Object.assign(pantalla, { prepararEncuadre });
