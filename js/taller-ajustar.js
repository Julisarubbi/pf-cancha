// El taller de gráficas: ajustar la foto en el círculo (moverla, el tamaño, la luz y el color, las guías, el teclado).
// Es una parte de js/taller.js (partido el 25/12/2026). Importa de la base (js/taller-base.js) y de las partes de más abajo; lo que necesita
// de más arriba lo pide por `pantalla`, el registro de la base.

import { guardarFoto, fotoComoImagen } from './rondas.js';
import { avisarBorrado, recuperarItem } from './papelera.js';
import { prepararAutomatica, encuadreAutomatico } from './automatica.js';
import { AJUSTES_LUZ, luzLimpia } from './luz.js';
import { pintarDibujoAro } from './dibujos-aro.js';
import { limitar, leerJugadores, armarPNG, leerTanda, guardarJugadores, mul, op, conLimite, corregido, claveFoto, vistas, vistaDe, dibujar, guardarTanda, borrarJugador } from './taller-imagenes.js';
import { ponerActual, ponerPrestada, prestada, sinTildes, cargarImagen, guardarLuego, ponerGuardarLuego, N, C, R_ARO, LADO_VISTA, esc, flecha, achicada, app, htmlMinis, conOtraFoto, fotoParaGuardar, actual, ponerPintarAjustar, ponerArmados, pintarAjustar, pantalla } from './taller-base.js';
import { componer, invertir } from './taller-biblioteca.js';
import { cartelAviso, cartelPregunta } from './cartel.js';

// ---------- Ajustar ----------
let conGuias = true;
let ajusteLuz = 'brillo'; // el que se está moviendo en «Luz y color»
const pilas = new Map(); // lo que se puede deshacer, por jugador
const rehechas = new Map(); // lo que se deshizo y se puede rehacer (⌘⇧Z), por jugador

const firmaDe = (j) => JSON.stringify([j.A, j.luz, j.aro, j.pais, j.w, j.h]);
export function ajustarDesdeJuego({ ids, cual, titulo, volver }) {
    const todos = leerJugadores();
    const van = ids.filter((id) => todos.some((j) => j.id === id));
    ponerPrestada({ ids: van, titulo, volver, firmas: new Map(todos.filter((j) => van.includes(j.id)).map((j) => [j.id, firmaDe({ ...j, A: limitar(j.A, j.w, j.h) })])), otraFoto: new Set() });
    ponerActual(Math.max(0, van.indexOf(cual)));
    location.hash = '#/taller/ajustar';
}
export function ajustadosDesdeJuego() {
    if (!prestada) return [];
    guardarYa();
    const { firmas, otraFoto } = prestada;
    ponerPrestada(null);
    return leerJugadores().filter((j) => firmas.has(j.id) && (otraFoto.has(j.id) || firmas.get(j.id) !== firmaDe({ ...j, A: limitar(j.A, j.w, j.h) }))).map((j) => j.id);
}
// Cuál de la biblioteca es la gráfica de un juego, para las que se sumaron antes de guardar de quién eran: por el
// nombre (SCHIAVI es Flaco Schiavi) y, si no alcanza, por la imagen.
export async function buscarEnTaller(nombre, foto) {
    const todos = leerJugadores();
    const palabras = (t) => sinTildes(t).split(/[^a-z0-9]+/).filter(Boolean);
    const mias = palabras(nombre);
    const porNombre = mias.length ? todos.filter((j) => { const p = palabras(j.nombre); return mias.every((x) => p.includes(x)); }) : [];
    if (porNombre.length === 1) return porNombre[0].id;
    if (!foto) return null;
    const N = 40;
    const leer = async (src) => {
        const cv = document.createElement('canvas');
        cv.width = cv.height = N;
        const c = cv.getContext('2d', { willReadFrequently: true });
        c.imageSmoothingQuality = 'high';
        c.drawImage(await cargarImagen(typeof src === 'string' ? await (await fetch(src)).blob() : src), 0, 0, N, N);
        return c.getImageData(0, 0, N, N).data;
    };
    let mejor = null, menos = 14; // lo que se acepta de diferencia, de 0 a 255
    try {
        const mia = await leer(foto);
        for (const j of porNombre.length ? porNombre : todos) {
            const otra = await armarPNG(j, 160).then(leer).catch(() => null);
            if (!otra) continue;
            let s = 0;
            for (let k = 0; k < mia.length; k++) s += Math.abs(mia[k] - otra[k]);
            if (s / mia.length < menos) [mejor, menos] = [j.id, s / mia.length];
        }
    } catch {
        return null;
    }
    return mejor;
}

export function tandaActual() {
    const todos = leerJugadores();
    const ids = prestada ? prestada.ids : leerTanda();
    return ids.map((id) => todos.find((j) => j.id === id)).filter(Boolean);
}
let porGuardar = null;
function guardarYa() {
    clearTimeout(guardarLuego);
    const j = porGuardar;
    porGuardar = null;
    if (j) guardarJugadores(leerJugadores().map((x) => (x.id === j.id ? { ...x, A: j.A, luz: j.luz, hecha: j.hecha, nombre: j.nombre, pais: j.pais } : x)));
}
function guardarCambio(j) {
    if (porGuardar && porGuardar.id !== j.id) guardarYa();
    clearTimeout(guardarLuego);
    porGuardar = j;
    ponerGuardarLuego(setTimeout(guardarYa, 250));
}

// Los íconos de los botones del jugador (editar, otra foto, borrar), del mismo trazo que los demás.
const icono = (d) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONO_EDITAR = icono('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>');
const ICONO_FOTO = icono('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/>');
const ICONO_DUPLICAR = icono('<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 00-2-2H5a2 2 0 00-2 2v9a2 2 0 002 2h3"/>');
const ICONO_BORRAR = icono('<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14h10l1-14"/>');
export function pantallaAjustar() {
    const tanda = tandaActual();
    if (!tanda.length) return (location.hash = '#/taller');
    if (actual >= tanda.length) ponerActual(0);
    for (const j of tanda) {
        const antes = j.A.join();
        conLimite(j);
        j.A0 = limitar(j.A0, j.w, j.h);
        if (j.A.join() !== antes) guardarJugadores(leerJugadores().map((x) => (x.id === j.id ? { ...x, A: j.A, A0: j.A0 } : x)));
    }
    const toque = matchMedia('(pointer: coarse)').matches;
    app.innerHTML = `
<section class="pagina taller taller-ajustar">
  <div class="arriba"><a class="volver" href="${prestada ? prestada.volver : '#/taller'}">${flecha} ${prestada ? esc(prestada.titulo) : 'Biblioteca'}</a><p class="marca">PF CANCHA</p></div>
  <h1 class="titulo" id="taller-titulo"></h1>
  <p class="taller-pais"><img class="taller-bandera" id="taller-bandera" alt="" hidden><canvas class="taller-bandera taller-colores" id="taller-colores" width="44" height="44" hidden></canvas><span id="taller-pais"></span></p>
  <div class="taller-acciones" role="group" aria-label="El jugador">
    <button type="button" data-datos title="Nombre, país y aro">${ICONO_EDITAR}Editar</button>
    <label title="Otra foto del mismo jugador, con el mismo ajuste">${ICONO_FOTO}Otra foto<input type="file" id="taller-otra-foto" accept="image/*" hidden></label>
    ${prestada ? '' : `<button type="button" data-duplicar title="Una copia, para hacerla con otro aro">${ICONO_DUPLICAR}Duplicar</button>
    <button type="button" class="peligro" data-borrar-aca>${ICONO_BORRAR}Borrar</button>`}
  </div>
  <p class="taller-ayuda">${toque ? 'Movela con un dedo; con dos, agrandala o girala. También con los botones ↺ ↻ − +.' : 'Arrastrala para moverla; con ↺ ↻ la girás y con − + la agrandás. También pellizcando el trackpad sobre la foto, o con las flechas del teclado.'} La foto no se sale de sus bordes: si se frena, es que llegó al borde de la foto.</p>
  <div class="taller-lienzo" id="taller-lienzo"><canvas id="taller-grande"></canvas></div>
  <p class="taller-estado" id="taller-estado" aria-live="polite"></p>
  <div class="taller-botones">
    <button type="button" id="taller-guias">Sin guías</button>
    <button type="button" id="taller-deshacer" title="⌘Z deshace · ⌘⇧Z rehace">Deshacer</button>
    <button type="button" id="taller-cero">Automática</button>
  </div>
  <div class="taller-botones taller-gestos">
    <button type="button" data-gesto="izq" aria-label="Girar a la izquierda">↺</button>
    <button type="button" data-gesto="der" aria-label="Girar a la derecha">↻</button>
    <button type="button" data-gesto="menos" aria-label="Achicar">−</button>
    <button type="button" data-gesto="mas" aria-label="Agrandar">+</button>
  </div>
  <div class="taller-luz" role="group" aria-label="Luz y color">
    <div class="taller-luz-cuales" role="radiogroup" aria-label="Qué se ajusta">${AJUSTES_LUZ.map(([k, t]) => `<button type="button" class="chip" role="radio" data-luz="${k}">${t}</button>`).join('')}</div>
    <div class="taller-luz-fila"><input type="range" id="taller-luz-valor" min="-100" max="100" step="1" aria-label="Cuánto"><output id="taller-luz-numero" for="taller-luz-valor">0</output></div>
    <div class="taller-luz-pie"><button type="button" class="ronda-texto" data-luz-cero>Volver a la foto original</button>${tanda.length > 1 ? '<button type="button" class="ronda-texto" data-luz-todos>Poner en toda la tanda</button>' : ''}</div>
  </div>
  <button type="button" class="boton taller-listo" id="taller-listo">Listo, el siguiente</button>
  <p class="taller-chica" id="taller-chica" hidden></p>
  <div class="taller-tanda-lado">
    <h2 class="rotulo">${prestada ? `Los de ${esc(prestada.titulo)}` : 'La tanda'}</h2>
    <p class="taller-ayuda">Así se ven juntos. El que estás ajustando cambia acá mientras lo movés. Tocá cualquiera para ajustarlo.</p>
    <div class="taller-grilla taller-grilla-tanda" id="taller-tanda">${htmlMinis(tanda, { actual: tanda[actual].id, hechas: true })}</div>
    ${prestada ? '' : '<button type="button" class="boton gris" data-ir-tanda>Ver la tanda y guardar los PNG</button>'}
  </div>
</section>`;
    const lienzo = document.getElementById('taller-lienzo');
    const grande = document.getElementById('taller-grande');
    const contTanda = document.getElementById('taller-tanda');
    pantalla.pintarMinis(contTanda, tanda);
    const jug = () => tanda[actual];
    // Cambiar la foto y que quede el mismo ajuste (PF, 19/12/2026: la misma foto mejorada con Gemini, más grande): ver
    // conOtraFoto.
    app.onchange = async (e) => {
        if (e.target.id !== 'taller-otra-foto') return;
        const archivo = e.target.files?.[0];
        e.target.value = '';
        if (!archivo) return;
        const j = jug();
        const estado = document.getElementById('taller-estado');
        try {
            const { blob, w, h, img } = await fotoParaGuardar(archivo);
            // Con la misma forma, la cuenta alcanza. Si cambió la forma (la recortaron, o Gemini la devolvió de otra
            // medida), se encima por la cara: la automática en las dos dice cómo se corresponden (si no hay cara, por
            // el centro).
            let paso = null;
            if (Math.abs((j.w / w) / (j.h / h) - 1) >= 0.02) {
                if (estado) estado.textContent = 'Encimando la foto nueva por la cara…';
                const vieja = await fotoComoImagen(claveFoto(j.id)).then((b) => (b ? cargarImagen(b) : null)).catch(() => null);
                await prepararAutomatica().catch(() => {});
                const a1 = vieja ? await encuadreAutomatico(vieja, j.w, j.h).catch(() => null) : null;
                const a2 = a1 ? await encuadreAutomatico(img, w, h).catch(() => null) : null;
                if (a1 && a2) paso = componer(invertir(a1), a2); // de la nueva a la vieja
            }
            const llevar = (A) => (paso ? componer(A, paso) : conOtraFoto(A, j.w, j.h, w, h));
            await guardarFoto(claveFoto(j.id), blob, { nombre: j.nombre, fecha: Date.now() });
            const nuevo = { w, h, luz: null, A: limitar(llevar(j.A), w, h), A0: limitar(llevar(j.A0 ?? j.A), w, h) };
            Object.assign(j, nuevo);
            guardarJugadores(leerJugadores().map((x) => (x.id === j.id ? { ...x, ...nuevo } : x)));
            prestada?.otraFoto.add(j.id);
            pilas.delete(j.id); // lo de antes de deshacer era de la otra foto
            rehechas.delete(j.id);
            const vista = achicada(img, LADO_VISTA);
            vistas.set(j.id, Promise.resolve({ vista: vista.cv, f: vista.f }));
            cargarActual();
        } catch (err) {
            cartelAviso(err?.message || 'No se pudo usar esa imagen.');
        }
    };
    const pilaDe = (j) => (pilas.has(j.id) ? pilas.get(j.id) : pilas.set(j.id, []).get(j.id));
    const rehacerDe = (j) => (rehechas.has(j.id) ? rehechas.get(j.id) : rehechas.set(j.id, []).get(j.id));
    let vistaActual = null;
    const cargarActual = () => {
        const j = jug();
        vistaActual = null;
        vistaDe(j).then((v) => {
            if (jug() !== j) return;
            vistaActual = v;
            pintar();
        });
    };
    let pedido = false;
    function pintar() {
        if (pedido) return;
        pedido = true;
        requestAnimationFrame(() => {
            pedido = false;
            if (!grande.isConnected) return;
            const j = jug();
            document.getElementById('taller-titulo').textContent = `Ajustá a ${j.nombre}`;
            document.getElementById('taller-pais').textContent = j.aro ? j.aro.nombre || 'Colores del equipo' : j.pais || 'Sin bandera';
            const bandera = document.getElementById('taller-bandera');
            const colores = document.getElementById('taller-colores');
            const src = j.pais && !j.aro ? encodeURI(`banderas/${j.pais}.webp`) : '';
            if (bandera.getAttribute('src') !== src) {
                bandera.hidden = !src;
                if (src) bandera.src = src;
                else bandera.removeAttribute('src');
            }
            colores.hidden = !j.aro;
            if (j.aro) {
                const c = colores.getContext('2d');
                c.clearRect(0, 0, 44, 44);
                pintarDibujoAro(c, j.aro, 22, 22, 0, 22);
            }
            dibujar(grande, j, vistaActual, conGuias);
            const mini = contTanda.querySelector(`[data-jugador="${CSS.escape(j.id)}"] canvas`);
            if (mini) dibujar(mini, j, vistaActual, false);
            for (const b of contTanda.querySelectorAll('[data-jugador]')) {
                b.classList.toggle('actual', b.dataset.jugador === j.id);
                b.classList.toggle('hecha', !!tanda.find((x) => x.id === b.dataset.jugador)?.hecha);
            }
            // Lo corregido, en el lugar de dos líneas siempre (PF, 19/12/2026: que la gráfica no salte al cambiar el texto).
            const t = corregido(j);
            const estado = document.getElementById('taller-estado');
            estado.textContent = t ? `Corregida: ${t}` : j.auto ? 'Como la dejó la automática' : 'Como entró';
            estado.classList.toggle('tocada', !!t);
            // Una foto chica, agrandada más de 4 veces, en la gráfica de 3375 se ve borrosa: una línea abajo, sin cartel.
            const k = Math.sqrt(Math.abs(j.A[0] * j.A[3] - j.A[1] * j.A[2]));
            const chica = document.getElementById('taller-chica');
            chica.hidden = k <= 4;
            if (!chica.hidden) chica.textContent = `Foto chica (${j.w} × ${j.h}): en la gráfica grande puede verse borrosa.`;
            const valor = j.luz?.[ajusteLuz] ?? 0;
            const deslizador = document.getElementById('taller-luz-valor');
            if (Number(deslizador.value) !== valor) deslizador.value = valor;
            document.getElementById('taller-luz-numero').textContent = valor > 0 ? `+${valor}` : String(valor);
            for (const x of app.querySelectorAll('[data-luz]')) {
                x.classList.toggle('activo', x.dataset.luz === ajusteLuz);
                x.classList.toggle('tocado', !!j.luz?.[x.dataset.luz]);
                x.setAttribute('aria-checked', String(x.dataset.luz === ajusteLuz));
            }
            app.querySelector('[data-luz-cero]').disabled = !j.luz;
            document.getElementById('taller-deshacer').disabled = !pilaDe(j).length;
            document.getElementById('taller-cero').disabled = (!t && j.auto) || automaticaCorriendo;
            const bGuias = document.getElementById('taller-guias');
            bGuias.textContent = conGuias ? 'Sin guías' : 'Con guías';
            bGuias.classList.toggle('activo', conGuias);
            const quedan = tanda.filter((x) => !x.hecha && x !== j).length;
            document.getElementById('taller-listo').textContent = prestada ? 'Listo, volver al juego' : quedan ? 'Listo, el siguiente' : 'Listo, ver la tanda';
        });
    }
    const cambio = () => {
        conLimite(jug());
        guardarCambio(jug());
        pintar();
    };
    // Lo que se deshace: el encuadre y la luz.
    const estadoDe = (j) => ({ A: j.A.slice(), luz: j.luz ? { ...j.luz } : null });
    const recordar = () => {
        const p = pilaDe(jug());
        p.push(estadoDe(jug()));
        if (p.length > 50) p.shift();
        rehacerDe(jug()).length = 0; // lo que se había deshecho ya no se puede rehacer
    };

    // Gestos: un dedo mueve; dos dedos agrandan y giran. Solo cuenta lo que se hace sobre el círculo (el lienzo está
    // recortado en círculo: afuera, la página se mueve normal).
    const punteros = new Map();
    let previo = null;
    const aGrafica = (e) => {
        const r = lienzo.getBoundingClientRect();
        return [((e.clientX - r.left) / r.width) * N, ((e.clientY - r.top) / r.height) * N];
    };
    const sobreCirculo = (e) => {
        const p = aGrafica(e);
        return Math.hypot(p[0] - C, p[1] - C) <= R_ARO;
    };
    const resumen = () => {
        const ps = [...punteros.values()];
        if (ps.length === 1) return { c: ps[0], d: 1, a: 0, n: 1 };
        const [p, q] = ps;
        return { c: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], d: Math.hypot(q[0] - p[0], q[1] - p[1]), a: Math.atan2(q[1] - p[1], q[0] - p[0]), n: 2 };
    };
    lienzo.addEventListener('pointerdown', (e) => {
        if (punteros.size >= 2 || !sobreCirculo(e)) return;
        lienzo.setPointerCapture(e.pointerId);
        if (!punteros.size) recordar();
        punteros.set(e.pointerId, aGrafica(e));
        previo = resumen();
        lienzo.classList.add('agarrado');
    });
    lienzo.addEventListener('pointermove', (e) => {
        if (!punteros.has(e.pointerId)) return;
        punteros.set(e.pointerId, aGrafica(e));
        const ahora = resumen();
        if (previo && previo.n === ahora.n) {
            const s = ahora.n === 2 && previo.d > 0 ? ahora.d / previo.d : 1;
            const th = ahora.n === 2 ? ahora.a - previo.a : 0;
            jug().A = mul(op(previo.c, s, th, ahora.c[0] - previo.c[0], ahora.c[1] - previo.c[1]), jug().A);
            cambio();
        }
        previo = ahora;
    });
    const soltar = (e) => {
        punteros.delete(e.pointerId);
        previo = punteros.size ? resumen() : null;
        if (!punteros.size) lienzo.classList.remove('agarrado');
    };
    lienzo.addEventListener('pointerup', soltar);
    lienzo.addEventListener('pointercancel', soltar);
    // Pellizcar el trackpad (Chrome y Firefox lo mandan como rueda con Ctrl): agranda. Deslizar con dos dedos mueve la página.
    let ruedaQuieta = 0;
    lienzo.addEventListener(
        'wheel',
        (e) => {
            if (!e.ctrlKey || !sobreCirculo(e)) return;
            e.preventDefault();
            if (Date.now() - ruedaQuieta > 400) recordar();
            ruedaQuieta = Date.now();
            jug().A = mul(op(aGrafica(e), Math.exp(-e.deltaY * 0.01), 0, 0, 0), jug().A);
            cambio();
        },
        { passive: false }
    );
    // Safari en la Mac: pellizcar y girar con dos dedos en el trackpad.
    let gesto = null;
    lienzo.addEventListener('gesturestart', (e) => {
        if (punteros.size || !sobreCirculo(e)) return;
        e.preventDefault();
        recordar();
        gesto = { s: 1, r: 0 };
    });
    lienzo.addEventListener('gesturechange', (e) => {
        if (!gesto || punteros.size) return;
        e.preventDefault();
        jug().A = mul(op(aGrafica(e), e.scale / gesto.s, ((e.rotation - gesto.r) * Math.PI) / 180, 0, 0), jug().A);
        gesto = { s: e.scale, r: e.rotation };
        cambio();
    });
    lienzo.addEventListener('gestureend', () => (gesto = null));

    // Los botones ↺ ↻ − +: de a medio grado y de a 1 %; apretados, siguen solos.
    const CENTRO = [C, 1350];
    const PASO_GIRO = (0.5 * Math.PI) / 180;
    const PASO_TAM = 1.01;
    ajustarConTecla = (s, th, dx = 0, dy = 0) => {
        jug().A = mul(op(CENTRO, s, th, dx, dy), jug().A);
        cambio();
    };
    recordarConTecla = recordar;
    const HACER = { izq: [1, -PASO_GIRO], der: [1, PASO_GIRO], menos: [1 / PASO_TAM, 0], mas: [PASO_TAM, 0] };
    for (const b of app.querySelectorAll('[data-gesto]')) {
        const [s, th] = HACER[b.dataset.gesto];
        let espera = 0;
        let rep = 0;
        const parar = () => {
            clearTimeout(espera);
            clearInterval(rep);
            espera = rep = 0;
        };
        b.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            parar();
            recordar();
            ajustarConTecla(s, th);
            espera = setTimeout(() => (rep = setInterval(() => (b.isConnected ? ajustarConTecla(s, th) : parar()), 50)), 350);
        });
        for (const x of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(x, parar);
        b.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault();
            recordar();
            ajustarConTecla(s, th);
        });
    }

    // «Luz y color»: se elige cuál y se mueve; doble clic en la barra lo deja en 0. Cada movida se puede deshacer.
    const deslizador = document.getElementById('taller-luz-valor');
    let moviendoLuz = false;
    const ponerLuz = (v) => {
        jug().luz = luzLimpia({ ...(jug().luz ?? {}), [ajusteLuz]: v });
        guardarCambio(jug());
        pintar();
    };
    deslizador.oninput = () => {
        if (!moviendoLuz) recordar();
        moviendoLuz = true;
        ponerLuz(Math.abs(Number(deslizador.value)) <= 2 ? 0 : Number(deslizador.value));
    };
    deslizador.onchange = () => (moviendoLuz = false);
    deslizador.ondblclick = () => {
        recordar();
        ponerLuz(0);
    };
    for (const b of app.querySelectorAll('[data-luz]')) b.onclick = () => {
        ajusteLuz = b.dataset.luz;
        pintar();
    };
    app.querySelector('[data-luz-cero]').onclick = () => {
        recordar();
        jug().luz = null;
        guardarCambio(jug());
        pintar();
    };
    const luzTodos = app.querySelector('[data-luz-todos]');
    if (luzTodos) luzTodos.onclick = async () => {
        const luz = jug().luz;
        if (!(await cartelPregunta(luz ? `¿Poner esta luz en los ${tanda.length} de la tanda? Reemplaza la que tenga cada uno.` : `¿Sacarle los ajustes de luz a los ${tanda.length} de la tanda?`))) return;
        const ids = new Set(tanda.map((j) => j.id));
        for (const j of tanda) {
            pilaDe(j).push(estadoDe(j));
            rehacerDe(j).length = 0;
            j.luz = luz ? { ...luz } : null;
        }
        clearTimeout(guardarLuego);
        guardarJugadores(leerJugadores().map((x) => (ids.has(x.id) ? { ...x, A: tanda.find((j) => j.id === x.id).A, luz } : x)));
        ponerArmados(null);
        pantalla.pintarMinis(contTanda, tanda);
        pintar();
    };

    document.getElementById('taller-guias').onclick = () => {
        conGuias = !conGuias;
        pintar();
    };
    const deshacer = () => {
        const p = pilaDe(jug());
        if (!p.length) return;
        rehacerDe(jug()).push(estadoDe(jug()));
        Object.assign(jug(), p.pop());
        cambio();
    };
    const rehacer = () => {
        const r = rehacerDe(jug());
        if (!r.length) return;
        pilaDe(jug()).push(estadoDe(jug()));
        Object.assign(jug(), r.pop());
        cambio();
    };
    document.getElementById('taller-deshacer').onclick = deshacer;
    deshacerConTecla = (atras) => (atras ? deshacer() : rehacer());
    // «Automática»: vuelve a como la dejó la automática; si entró sin ella (de antes, o sin cara), la corre ahora.
    document.getElementById('taller-cero').onclick = async () => {
        const j = jug();
        if (j.auto) {
            recordar();
            j.A = j.A0.slice();
            return cambio();
        }
        const b = document.getElementById('taller-cero');
        automaticaCorriendo = true;
        b.disabled = true;
        b.textContent = 'Acomodando…';
        let A = null;
        try {
            const blob = await fotoComoImagen(claveFoto(j.id));
            if (blob) A = await encuadreAutomatico(await cargarImagen(blob), j.w, j.h);
        } catch {
            A = null;
        }
        automaticaCorriendo = false;
        if (!b.isConnected) return;
        b.textContent = 'Automática';
        if (!A) {
            pintar();
            return cartelAviso('La automática no encontró la cara en esta foto: acomodala a mano.');
        }
        recordar();
        j.A0 = limitar(A, j.w, j.h);
        j.A = j.A0.slice();
        j.auto = true;
        clearTimeout(guardarLuego);
        guardarJugadores(leerJugadores().map((x) => (x.id === j.id ? { ...x, A: j.A, A0: j.A0, auto: true } : x)));
        pintar();
    };
    document.getElementById('taller-listo').onclick = () => {
        jug().hecha = true;
        guardarCambio(jug());
        if (prestada) return (location.hash = prestada.volver);
        const sig = tanda.findIndex((x, i) => i > actual && !x.hecha);
        const otro = tanda.findIndex((x) => !x.hecha);
        if (sig < 0 && otro < 0) {
            clearTimeout(guardarLuego);
            guardarJugadores(leerJugadores().map((x) => (x.id === jug().id ? { ...x, A: jug().A, hecha: true } : x)));
            location.hash = '#/taller/tanda';
            return;
        }
        ponerActual(sig >= 0 ? sig : otro);
        cargarActual();
        pintar();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    app.onclick = async (e) => {
        const b = e.target.closest('[data-jugador]');
        if (b) {
            const i = tanda.findIndex((x) => x.id === b.dataset.jugador);
            if (i >= 0 && i !== actual) {
                ponerActual(i);
                cargarActual();
                pintar();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
            return;
        }
        if (e.target.closest('[data-ir-tanda]')) {
            clearTimeout(guardarLuego);
            guardarJugadores(leerJugadores().map((x) => (x.id === jug().id ? { ...x, A: jug().A, hecha: jug().hecha } : x)));
            location.hash = '#/taller/tanda';
            return;
        }
        if (e.target.closest('[data-datos]')) pantalla.cambiarDatos(jug(), () => pantallaAjustar());
        // Borrar el que está abierto (PF, 19/12/2026: «si quiero borrar una gráfica, ¿cómo hago?»): a la papelera.
        if (e.target.closest('[data-duplicar]')) {
            pantalla.duplicarJugador(jug())
                .then((copia) => {
                    ponerActual(Math.max(0, tandaActual().findIndex((x) => x.id === copia.id)));
                    pantallaAjustar();
                    pantalla.cambiarDatos(tandaActual()[actual], () => pantallaAjustar());
                })
                .catch((err) => cartelAviso(err?.message || 'No se pudo duplicar.'));
            return;
        }
        if (e.target.closest('[data-borrar-aca]') && await cartelPregunta(`¿Borrar «${jug().nombre}» de la biblioteca? Va a la papelera: lo podés recuperar.`)) borrarConAviso(jug());
    };
    ponerPintarAjustar(pintar);
    cargarActual();
    pintar();
}
let automaticaCorriendo = false;
addEventListener('resize', () => pintarAjustar?.());
// Las flechas del teclado mueven, [ y ] giran, + y − agrandan (solo en Ajustar y fuera de los campos de texto).
let ajustarConTecla = null;
let recordarConTecla = null;
let deshacerConTecla = null;
let teclaQuieta = 0;
addEventListener('keydown', (e) => {
    if (!location.hash.startsWith('#/taller/ajustar') || !ajustarConTecla || document.querySelector('.hoja-fondo')) return;
    if (e.target.closest?.('input:not([type="range"]), select, textarea')) return;
    // ⌘Z deshace y ⌘⇧Z rehace (en Windows, Ctrl+Z y Ctrl+Shift+Z o Ctrl+Y).
    const tecla = e.key.toLowerCase();
    if ((e.metaKey || e.ctrlKey) && (tecla === 'z' || (tecla === 'y' && e.ctrlKey))) {
        e.preventDefault();
        return deshacerConTecla?.(tecla === 'z' && !e.shiftKey);
    }
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input')) return; // en la barra de luz, las flechas mueven la barra
    const m = e.shiftKey ? 40 : 8;
    const mover = { ArrowLeft: [-m, 0], ArrowRight: [m, 0], ArrowUp: [0, -m], ArrowDown: [0, m] }[e.key];
    const g = (0.5 * Math.PI) / 180;
    const otra = { '[': [1, -g], ']': [1, g], '-': [1 / 1.01, 0], '+': [1.01, 0], '=': [1.01, 0] }[e.key];
    if (!mover && !otra) return;
    e.preventDefault();
    if (Date.now() - teclaQuieta > 500) recordarConTecla?.();
    teclaQuieta = Date.now();
    if (mover) ajustarConTecla(1, 0, mover[0], mover[1]);
    else ajustarConTecla(otra[0], otra[1]);
});

// Borrar un jugador de la biblioteca (va a la papelera, y el aviso deja deshacerlo).
export function borrarConAviso(j) {
    borrarJugador(j).then((item) => {
        avisarBorrado(`Se borró «${j.nombre}»`, async () => {
            const porque = await recuperarItem(item.id);
            if (!porque) {
                guardarTanda([...leerTanda(), j.id]);
                if (location.hash.startsWith('#/taller')) pantalla.pantallaTaller(app, location.hash.replace(/^#\/?/, '').split('/'));
            }
            return porque;
        });
        ponerActual(0);
        if (tandaActual().length) pantallaAjustar();
        else location.hash = '#/taller';
    });
}
