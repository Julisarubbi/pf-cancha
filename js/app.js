// PF Cancha: las pantallas y los juegos para grabar en la cancha.
// Direcciones: #/ (los clubes y lo general) · #/club/<club> (los juegos de un club, ver js/inicio.js)
//   ¿Se va o se queda?: #/svsq (clubes) · #/svsq/<club> (jugadores) · #/svsq/<club>/jugar
//   ¿De quién es esta carrera?: #/carrera (clubes) · #/carrera/<club> (la tanda) · #/carrera/<club>/jugar
//   ¿Qué equipo falta?: #/falta (ediciones) · #/falta/<edición> · #/falta/<edición>/jugador/<jugador> · #/falta/<edición>/jugar
//   ¿Quién es? Por su carrera (#/quien) y Adivinar la transferencia (#/pase): las mismas pantallas que falta
//   Adivinar la transferencia desde un club: #/transferencias/<club> (ventas) · #/transferencias/<club>/compras
//   El top: #/top (clubes) · #/top/<club> (la lista, cuántos y el reloj) · #/top/<club>/<lista>
//   Los últimos 7 campeones: #/campeones · #/campeones/jugar
//   Pistas de efectos: #/efectos
//   Rondas guardadas: #/rondas · #/rondas/<id> (marcar y armar el video limpio) · #/rondas/<id>/camara (sobre la cámara)
//   Taller de gráficas: #/taller (la biblioteca) · #/taller/subir · #/taller/ajustar · #/taller/tanda (ver js/taller.js)

import { pantallaReporte } from './reporte.js'; // primero: anota los errores, también los de cargar lo que sigue
import './nitidez.js'; // las imágenes chiquitas, sin serrucho
import './sombras.js'; // antes que nada se dibuje: en el iPhone arregla las sombras a medio borrar
import { PLANTELES } from './planteles.js';
import { estiloDe } from './estilos.js';
import { carreraClubes, carreraTanda, carreraJugar, carreraVideo, salirDeCarrera } from './carrera.js';
import { faltaEdiciones, faltaEdicion, faltaJugador, faltaJugar, faltaVideo, salirDeFalta } from './falta.js';
import { pantallaPapelera, limpiarPapelera } from './papelera.js';
import { pantallaArmados } from './armados-pantalla.js';
import { limpiarArmados } from './armados.js';
import { pantallaRespaldo, recordarRespaldo } from './respaldo.js';
import { avisarInstalar } from './instalar.js';
import { pantallaTaller } from './taller.js';
import { pantallaFormacion, salirDeFormacion } from './formacion.js';
import { pantallaPanYQueso, salirDePanYQueso } from './panyqueso.js';
import { pantallaDuelos, salirDeDuelos } from './duelos.js';
import { pantallaParejas, salirDeParejas } from './parejas.js';
import { pantallaCuenta, salirDeCuenta } from './cuenta.js';
import { pantallaCalificar, salirDeCalificar } from './calificar.js';
import { pantallaCenso, salirDeCenso } from './censo.js';
import { pantallaVersus } from './versus.js';
import { pantallaEfectos } from './efectos.js';
import { topClubes, topListas, topJugar, topCorregir, topElegir, topVideo, salirDeTop } from './top.js';
import { campeonesInicio, campeonesJugar, campeonesVideo, salirDeCampeones } from './campeones.js';
import { pantallaRondas, pantallaRonda, salirDeRonda } from './rondas-pantalla.js';
import { pantallaCamara, salirDeCamara } from './camara-pantalla.js';
import { pantallaCategorias, salirDeCategorias } from './categorias.js';
import { pantallaArmarGrafica, salirDeArmarGrafica } from './armar-grafica.js';
import { htmlInicio, pantallaClub, pantallaEditar, anotarUsado, FORMATOS_EDITAR } from './inicio.js';
import { transferenciasClub } from './transferencias-club.js';
import { acomodarGiro, medidas } from './pantalla.js';
import { mostrarMarca } from './marca.js';
import { sonar, empezarPista, deshacerSonido, anotarResultado, pistaActual, inicioDePista } from './sonidos.js';
import { htmlIndicador, conMicrofono, prenderMicrofono, apagarMicrofono, empezarRondaMicrofono, terminarRondaMicrofono, audioEntre, ADELANTO } from './limpio.js';
import { guardarRonda, comprimirAudio, nombreNuevo, pasarFotosViejas } from './rondas.js';
import { htmlFichas, fichaSonidos, fichaMicrofono, abrirAjusteComun } from './ajustes.js';
import { abrirCargarVideo } from './cargar-video.js';
import { prepararSvsq, dibujarSvsq } from './svsq-video.js';
import { flecha } from './iconos.js';
import { esc } from './comun.js';
import { enchufarPasosDeEdicion } from './pasos-edicion.js';
import { frenaSalida } from './guardia.js';

const app = document.getElementById('app');
const PUESTOS = [['ARQUERO', 'Arqueros'], ['DEFENSOR', 'Defensores'], ['MEDIOCAMPISTA', 'Medios'], ['DELANTERO', 'Delanteros']];
const NOMBRE_PUESTO = { ARQUERO: 'Arquero', DEFENSOR: 'Defensor', MEDIOCAMPISTA: 'Mediocampista', DELANTERO: 'Delantero' };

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

// ---------- Inicio ----------
function inicio() {
    salirDelJuego();
    app.onclick = null;
    app.innerHTML = htmlInicio();
    avisarSinSenal();
    avisarInstalar();
    recordarRespaldo();
    mirarSiHayVersion();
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
  <div class="arriba"><a class="volver" href="#/club/${slug}">${flecha} Volver</a><p class="paso" style="margin:0">PASO 2 DE 2</p></div>
  <h1 class="titulo">¿Quiénes entran?</h1>
  <p class="bajada">${esc(estiloDe(slug, club).corto)} · tocá para sumar o sacar. Lo ideal: entre 10 y 15.</p>
  <div class="filtros">${chips}</div>
  <div class="acciones"><button data-todos>Sumar ${filtro === 'TODOS' ? 'todos' : 'estos'}</button><button data-ninguno>Sacar ${filtro === 'TODOS' ? 'todos' : 'estos'}</button></div>
  <div class="lista lista-svsq">${filas}</div>
</section>
<div class="barra-abajo"><div class="barra-tanda">
  ${htmlFichas([fichaSonidos(), fichaMicrofono()])}
  <div class="barra-fila">
    <p class="contador"><b>${n}</b><br>elegidos</p>
    <a class="boton gris${n ? '' : ' apagado'}" href="#/svsq/${slug}/video">Cargar video</a>
    <a class="boton${n ? '' : ' apagado'}" href="#/svsq/${slug}/jugar" data-jugar>A jugar</a>
  </div>
</div></div>`;

    app.onclick = (e) => {
        // Al ir a jugar se prende el micrófono (el iPhone solo lo deja desde un toque).
        if (e.target.closest('[data-jugar]')) {
            if (conMicrofono()) prenderMicrofono();
            return;
        }
        const ajuste = e.target.closest('[data-ajuste]')?.dataset.ajuste;
        if (ajuste) {
            return abrirAjusteComun(app, ajuste, () => {
                const y = window.scrollY;
                jugadores(slug);
                window.scrollTo(0, y);
            });
        }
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

// ---------- Cargar un video ya grabado (PF, 18/12/2026: «en todos los formatos agreguemos lo de cargar video») ----------
// La pantalla es la de js/cargar-video.js, la misma que ¿Qué equipo falta?; acá va el motor de ¿Se va o se queda?: los
// elegidos, en el orden de la lista, y por cada uno qué dijo el hincha (SE QUEDA o SE VA). Con ENTRA (A), cuándo entra
// cada jugador en el video (a.aparece); sin tocarlo, entra solo cuando la cara anterior va a su fila (el primero, con la
// presentación). Al guardar queda como una ronda de ¿Se va o se queda?, igual que las que se graban en la cancha.
function svsqVideo(slug) {
    const club = PLANTELES[slug];
    if (!club) return (location.hash = '#/svsq');
    const ids = new Set(leer(claveElegidos(slug), []));
    const lista = club.jugadores.filter((j) => ids.has(j.id)).map((j) => ({ id: j.id, nombre: j.nombre, apellido: j.apellido, foto: j.foto }));
    if (!lista.length) return (location.hash = `#/svsq/${slug}`);
    const estilo = estiloDe(slug, club);
    return abrirCargarVideo(app, {
        juego: 'svsq',
        cuadros: true, // sus tiempos, en cuadros del video (js/cuadros.js)
        rotulo: '¿SE VA O SE QUEDA?',
        volver: { texto: estilo.corto, hash: `#/svsq/${slug}` },
        lista,
        cara: (j) => j.foto || '',
        // ENTRA (A): cuándo entra cada jugador en el video, como en los otros juegos (PF, 21/12/2026). Sin tocarlo, entra
        // solo cuando la cara anterior vuela a su fila; el primero entra con la presentación.
        queAparece: 'el jugador',
        botones: [{ cat: 'q', texto: 'SE QUEDA', color: '#16a34a', tecla: '1' }, { cat: 'v', texto: 'SE VA', color: '#d63447', tecla: '2' }],
        textos: {
            bajada: 'Para un video que ya grabaste. Lo mirás con el cuadro al lado y marcás, jugador por jugador, si el hincha dijo que se queda o que se va. Después lo ajustás en Rondas y armás el video.',
            nota: 'Van en el orden de la lista.',
            paso1: 'Cuando el hincha elige, tocá SE QUEDA o SE VA',
            sola: (k) => (k === 0 ? 'Entra con la presentación' : 'Entra solo, cuando la cara anterior va a su fila (A: cuando vos quieras)'),
            marcada: (t) => `Entra en ${t}`
        },
        tablero: { ancho: 1080, alto: 875 },
        // Las elecciones, como las de la cancha. Mientras faltan, el que sigue va al final (sin caer), para que el
        // cuadro lo muestre en el centro.
        ronda: ({ n, aciertos, final, marcados = {} }) => {
            const entra = (k) => (k > 0 && Number.isFinite(marcados[k]) ? { aparece: marcados[k] } : {});
            const elecciones = aciertos.map((a) => ({ id: lista[a.k].id, zona: a.tipo, toque: a.toque, momento: a.momento, movido: false, ...entra(a.k) }));
            if (elecciones.length < n) elecciones.push({ id: lista[elecciones.length].id, zona: 'q', toque: 1e9, momento: 1e9, movido: false, ...entra(elecciones.length) });
            return { slug, estilo, jugadores: lista.slice(0, n), aciertos: elecciones, final };
        },
        preparar: prepararSvsq,
        dibujar: dibujarSvsq
    });
}

// ---------- El juego ----------
// Todo se dibuja en un lienzo de 390 de ancho que se escala al ancho del celular. El cuadro que se graba
// mide 390 × 316 (1080 × 875) y va centrado en lo que se ve de la pantalla.
// Cada elección (se queda o se va) anota un pop en la pista de efectos, que arranca con la pantalla marca al entrar
// y con cada OTRO HINCHA. La pista queda en «Pistas de efectos».
// Con micrófono, cada hincha queda además como ronda (ver guardarSvsq): al final, MARCAR Y VIDEO lleva a la
// pantalla de marcar, que arma el video limpio del cuadro (js/svsq-video.js).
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
let guardandoSvsq = 0; // hinchas que todavía esperan su audio

// Lo que se anota de cada hincha: cada elección (con su momento, de performance.now) y cuándo terminó.
const anotacionSvsq = () => ({ elecciones: [], final: 0, ronda: null, espera: 0, id: null, nombre: null });

// Si se entró a otro juego que usa el micrófono, ese lo maneja.
const enOtroJuego = () => /^#\/(carrera\/[^/]+\/jugar|(falta|quien|pase)\/[^/]+\/jugar|campeones\/jugar)/.test(location.hash);
function apagarSvsqSiSeFue() {
    if (!partida && !guardandoSvsq && !enOtroJuego()) apagarMicrofono();
}

// Guarda al hincha como ronda 4,6 segundos después de la última elección (para que el audio tenga la cola). Si se
// deshace antes, se cancela; si se deshace y se vuelve a terminar, se guarda de nuevo encima, con el mismo nombre.
// Las marcas arrancan ADELANTO antes de cada toque, y cada una al menos 0,3 s después de la anterior (para que
// se vea al jugador antes de que caiga su cara).
function guardarSvsq(p) {
    const a = p.anota;
    if (a.espera) {
        clearTimeout(a.espera);
        guardandoSvsq -= 1;
    }
    const inicio = inicioDePista();
    const pista = pistaActual();
    const fecha = pista?.fecha ?? Date.now();
    const seg = (h) => Math.round(h - inicio) / 1000;
    let anterior = 0;
    const aciertos = a.elecciones.map((x) => {
        const toque = seg(x.hora);
        const momento = Math.round(Math.max(toque - ADELANTO, anterior + 0.3, 0.3) * 1000) / 1000;
        anterior = momento;
        return { id: x.id, zona: x.zona, toque, momento, movido: false };
    });
    const final = seg(a.final);
    const eventos = (pista?.eventos ?? []).map((e) => ({ ...e }));
    const jugadores = p.lista.map((j) => ({ id: j.id, nombre: j.nombre, apellido: j.apellido, foto: j.foto }));
    const esta = { estado: 'guardando' };
    a.ronda = esta;
    guardandoSvsq += 1;
    const finHora = a.final;
    a.espera = setTimeout(async () => {
        a.espera = 0;
        const audio = conMicrofono() ? audioEntre(inicio - 4000, finHora + 4500) : null;
        guardandoSvsq -= 1;
        if (partida ? partida.anota === a : !enOtroJuego()) terminarRondaMicrofono(); // con OTRO HINCHA sigue con ese
        apagarSvsqSiSeFue();
        a.id ??= `svsq-${fecha}`;
        a.nombre ??= await nombreNuevo(fecha);
        const ronda = { id: a.id, juego: 'svsq', fecha, pista: pista?.id ?? null, nombre: a.nombre, slug: p.slug, estilo: p.estilo, jugadores, aciertos, final, fin: final, eventos, video: false };
        try {
            await guardarRonda(ronda, audio ? comprimirAudio({ ...audio, desde: -4 }) : null);
            Object.assign(esta, { estado: 'guardada', id: ronda.id });
        } catch {
            esta.estado = 'no';
        }
        if (partida === p && p.anota === a) pintarJuego();
    }, 4600);
}

function jugar(slug) {
    const club = PLANTELES[slug];
    if (!club) return (location.hash = '#/svsq');
    const ids = new Set(leer(claveElegidos(slug), []));
    const lista = club.jugadores.filter((j) => ids.has(j.id));
    if (!lista.length) return (location.hash = `#/svsq/${slug}`);
    precargar(club);
    partida = { slug, club, estilo: estiloDe(slug, club), lista, zona: {}, hist: [], cur: lista[0].id, anota: anotacionSvsq() };
    if (conMicrofono()) {
        prenderMicrofono();
        empezarRondaMicrofono();
    }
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
    salirDeFalta();
    salirDeFormacion();
    salirDePanYQueso();
    salirDeDuelos();
    salirDeParejas();
    salirDeCuenta();
    salirDeCalificar();
    salirDeCenso();
    salirDeTop();
    salirDeCampeones();
    salirDeRonda();
    salirDeCamara();
    salirDeCategorias();
    salirDeArmarGrafica();
    if (!partida) return;
    partida = null;
    apagarSvsqSiSeFue();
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
        p.anota.elecciones.push({ id: p.cur, zona: accion, hora: performance.now() });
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
            p.anota.final = performance.now();
            guardarSvsq(p);
        }
    } else if (accion === 'deshacer') {
        const id = p.hist.pop();
        if (!id) return;
        delete p.zona[id];
        p.cur = id;
        deshacerSonido();
        const a = p.anota;
        a.elecciones.pop();
        if (a.espera) {
            // Todavía no se había guardado: se cancela (se guarda cuando vuelva a terminar).
            clearTimeout(a.espera);
            a.espera = 0;
            guardandoSvsq -= 1;
        }
        a.ronda = null;
    } else if (accion === 'otro') {
        p.zona = {};
        p.hist = [];
        p.cur = p.lista[0].id;
        p.anota = anotacionSvsq();
        if (conMicrofono()) {
            prenderMicrofono();
            empezarRondaMicrofono();
        }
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

    const vista = medidas(); // con el celular acostado y el contenido girado, los de parado
    const anchoPantalla = Math.min(vista.ancho, 520);
    const s = anchoPantalla / 390;
    const H = vista.alto / s;
    const top = Math.max(70, Math.round((H - 316) / 2));
    lienzo.style.transform = `scale(${s})`;
    lienzo.style.left = `${(vista.ancho - 390 * s) / 2}px`;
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
    const r = termino ? p.anota.ronda : null;
    const marcar = r?.estado === 'guardada' ? `<a class="marcar-svsq" href="#/rondas/${encodeURIComponent(r.id)}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2"/></svg><span>MARCAR<small>Y VIDEO</small></span></a>`
        : r?.estado === 'guardando' ? `<button class="marcar-svsq" disabled><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2"/></svg><span>GUARDANDO</span></button>` : '';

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
  ${conMicrofono() ? htmlIndicador('en-pie') : '<span style="width:44px"></span>'}
</div>
${termino ? `<div class="fin-svsq" style="top:${top + 316 + 76}px">${marcar}<button class="otro" data-accion="otro">OTRO HINCHA</button></div>` : ''}`;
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
// juego): así todo lo que se ve, escudos incluidos, sale de la versión nueva. Y en las demás pantallas que no son de
// juego aparece «Versión nueva · Actualizar» arriba, para cargarla con un toque (PF, 17/12/2026). Va en la fila de
// arriba de la pantalla, en el lugar de la marca, así no tapa nada; se vuelve a poner cada vez que la pantalla se pinta.
// En las de juego no, porque se ven en el video.
let versionNueva = false;
let mirarSiHayVersion = () => {}, ultimaMirada = Date.now(); // al abrir ya miró el navegador
const partesDe = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
const enJuego = (p) =>
    (['carrera', 'falta', 'quien', 'pase', 'juntos', 'svsq'].includes(p[0]) && p[2] === 'jugar') || (p[0] === 'formacion' && ['jugar', 'armar'].includes(p[3])) || (['panyqueso', 'ideal', 'duelos', 'parejas', 'cuenta', 'calificar'].includes(p[0]) && p[2] === 'jugar') || (p[0] === 'campeones' && p[1] === 'jugar') || (p[0] === 'top' && Boolean(p[2])) ||
    ['categorias', 'grilla', 'escala', 'piramide'].includes(p[0]) || (p[0] === 'editar' && Boolean(p[1]));
function avisarVersionNueva() {
    const ya = document.getElementById('version-nueva');
    const arriba = app.querySelector('.arriba');
    if (!versionNueva || enJuego(partesDe()) || !arriba) {
        ya?.closest('.arriba')?.classList.remove('con-version');
        return ya?.remove();
    }
    if (ya && arriba.contains(ya)) return;
    ya?.remove();
    const aviso = document.createElement('button');
    aviso.id = 'version-nueva';
    aviso.className = 'version-nueva';
    aviso.type = 'button';
    aviso.setAttribute('aria-label', 'Hay una versión nueva: actualizar');
    aviso.innerHTML = '<span>Versión nueva</span><b>Actualizar</b>';
    aviso.onclick = () => location.reload();
    arriba.classList.add('con-version');
    arriba.append(aviso);
}
new MutationObserver(() => versionNueva && avisarVersionNueva()).observe(app, { childList: true });

function ir() {
    if (frenaSalida()) return; // una pantalla que no se puede dejar a medias (armando un video): se queda y pregunta (js/guardia.js)
    const partes = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    // Qué pantallas se usan con el celular acostado; en las demás, si se acuesta el celular, el contenido se gira
    // y queda como parado (ver js/pantalla.js).
    const acostado = (partes[0] === 'carrera' && partes[2] === 'jugar') || (['falta', 'quien', 'pase', 'juntos'].includes(partes[0]) && partes[2] === 'jugar') || (partes[0] === 'formacion' && ['jugar', 'armar'].includes(partes[3])) || (['panyqueso', 'ideal', 'duelos', 'parejas', 'cuenta', 'calificar'].includes(partes[0]) && partes[2] === 'jugar') || (partes[0] === 'campeones' && partes[1] === 'jugar');
    document.body.dataset.orientacion = acostado ? 'acostado' : 'parado';
    acomodarGiro();
    if (versionNueva && !partes.length) return location.reload();
    avisarVersionNueva();
    anotarUsado(partes);
    window.scrollTo(0, 0);
    if (partes[0] === 'campeones') {
        salirDelJuego();
        if (partes[1] === 'video') return campeonesVideo(app); // cargar un video ya grabado
        return partes[1] === 'jugar' ? campeonesJugar(app) : campeonesInicio(app);
    }
    if (partes[0] === 'top') {
        salirDelJuego();
        if (!partes[1]) return topClubes(app);
        if (partes[3] === 'corregir') return topCorregir(app, partes[1], partes[2]);
        if (partes[3] === 'elegir') return topElegir(app, partes[1], partes[2]);
        if (partes[3] === 'video') return topVideo(app, partes[1], partes[2]); // cargar un video ya grabado
        if (partes[2]) return topJugar(app, partes[1], partes[2]);
        return topListas(app, partes[1]);
    }
    if (partes[0] === 'efectos') {
        salirDelJuego();
        return pantallaEfectos(app);
    }
    if (partes[0] === 'club') {
        salirDelJuego();
        return pantallaClub(app, partes[1]);
    }
    if (partes[0] === 'rondas') {
        salirDelJuego();
        if (partes[2] === 'camara') return pantallaCamara(app, decodeURIComponent(partes[1])); // la gráfica sobre la cámara
        return partes[1] ? pantallaRonda(app, decodeURIComponent(partes[1])) : pantallaRondas(app);
    }
    if (partes[0] === 'editar') {
        salirDelJuego();
        // #/editar: los formatos; #/editar/<formato>: su paso 1, para un video ya grabado (sin la cancha).
        const formato = FORMATOS_EDITAR.find((f) => f.id === partes[1]);
        if (!formato) return pantallaEditar(app);
        if (formato.href) return (location.hash = formato.href); // falta y carrera tienen su propia pantalla
        if (partes[1] === 'escala-mejor' && partes[2] === 'grafica') return pantallaArmarGrafica(app, { cual: decodeURIComponent(partes[3] ?? 'nueva'), volver: '#/editar/escala-mejor' });
        const tipo = partes[1].startsWith('grilla') ? 'grilla' : partes[1].startsWith('escala') || partes[1] === 'piramide' ? 'escala' : partes[1];
        const estilo = { grilla: 'gustado', 'grilla-pais': 'pais', 'grilla-equipo': 'equipo', escala: 'escudos', 'escala-mejor': 'mejor', piramide: 'piramide' }[partes[1]];
        return pantallaCategorias(app, tipo, { editar: true, ...(estilo ? { estilo } : {}) });
    }
    if (partes[0] === 'categorias') {
        salirDelJuego();
        return pantallaCategorias(app, partes[1]); // #/categorias/jugadores: Leyenda, Ídolo, Crack
    }
    if (partes[0] === 'grilla') {
        salirDelJuego();
        // Cada estilo de la grilla es un formato aparte, con su dirección (PF, 16/12/2026: sin pasar de uno a otro).
        const estilo = { pais: 'pais', equipo: 'equipo' }[partes[1]] ?? 'gustado';
        return pantallaCategorias(app, 'grilla', { estilo }); // la grilla de gráficas (js/grilla-video.js)
    }
    if (partes[0] === 'escala') {
        salirDelJuego();
        // #/escala/mejor/grafica/<cuál>: armar o ajustar una gráfica de Mejor o peor (js/armar-grafica.js).
        if (partes[1] === 'mejor' && partes[2] === 'grafica') return pantallaArmarGrafica(app, { cual: decodeURIComponent(partes[3] ?? 'nueva'), volver: '#/escala/mejor' });
        // #/escala: Más grande o más chico; #/escala/mejor: Mejor o peor (cada uno, un formato aparte).
        return pantallaCategorias(app, 'escala', { estilo: partes[1] === 'mejor' ? 'mejor' : 'escudos' }); // js/escala-video.js
    }
    if (partes[0] === 'piramide') {
        salirDelJuego();
        return pantallaCategorias(app, 'escala', { estilo: 'piramide' }); // «Pirámide» (js/piramide-video.js)
    }
    // Los tres juegos de ediciones comparten pantallas, cada uno con su motor (js/falta.js): ¿Qué equipo falta?,
    // ¿Quién es? Por su carrera (#/quien), Adivinar la transferencia (#/pase) y ¿Dónde jugaron juntos? (#/juntos).
    if (['falta', 'quien', 'pase', 'juntos'].includes(partes[0])) {
        salirDelJuego();
        const ed = partes[1] ? decodeURIComponent(partes[1]) : '';
        if (!ed) return faltaEdiciones(app, partes[0]);
        if (partes[2] === 'jugar') return faltaJugar(app, ed);
        if (partes[2] === 'video') return faltaVideo(app, ed); // cargar un video ya grabado
        if (partes[2] === 'jugador' && partes[3]) return faltaJugador(app, ed, decodeURIComponent(partes[3]));
        return faltaEdicion(app, ed);
    }
    // Adivinar la transferencia desde cada club (js/transferencias-club.js): arma una edición de #/pase.
    if (partes[0] === 'transferencias') {
        salirDelJuego();
        return transferenciasClub(app, partes[1], partes[2] === 'compras' ? 'compras' : 'ventas');
    }
    if (partes[0] === 'carrera') {
        salirDelJuego();
        if (!partes[1]) return carreraClubes(app);
        if (partes[2] === 'jugar') return carreraJugar(app, partes[1]);
        if (partes[2] === 'video') return carreraVideo(app, partes[1]); // cargar un video ya grabado
        return carreraTanda(app, partes[1]);
    }
    // Adivina la formación (js/formacion.js): los clubes, sus partidos, cada partido y el juego.
    if (partes[0] === 'formacion') {
        salirDelJuego();
        return pantallaFormacion(app, partes);
    }
    // Pan y queso y 11 ideal (js/panyqueso.js): las ediciones, cada edición, la foto de un jugador y el juego.
    if (partes[0] === 'panyqueso' || partes[0] === 'ideal') {
        salirDelJuego();
        return pantallaPanYQueso(app, partes);
    }
    // Censo de hinchas (js/censo.js): los censos y, con el video, la pantalla de marcar.
    if (partes[0] === 'censo') {
        salirDelJuego();
        return pantallaCenso(app, partes);
    }
    // Versus (js/versus.js): la lista, los datos de cada uno, sus dos gráficas y, con el video, la pantalla de marcar.
    if (partes[0] === 'versus') {
        salirDelJuego();
        return pantallaVersus(app, partes);
    }
    // Mano a mano (js/duelos.js): las ediciones, cada edición, las gráficas y el juego.
    if (partes[0] === 'duelos') {
        salirDelJuego();
        return pantallaDuelos(app, partes);
    }
    // ¿Quién es más grande? (js/parejas.js): las ediciones, cada edición, el juego y cargar un video.
    if (partes[0] === 'parejas') {
        salirDelJuego();
        return pantallaParejas(app, partes);
    }
    // 5, 4, 3, 2, 1 (js/cuenta.js): las ediciones, cada edición, sumar gráficas del taller, el juego y cargar el video.
    if (partes[0] === 'cuenta') {
        salirDelJuego();
        return pantallaCuenta(app, partes);
    }
    // Calificá del 1 al 10 (js/calificar.js): las ediciones, cada edición, las gráficas y el juego.
    if (partes[0] === 'calificar') {
        salirDelJuego();
        return pantallaCalificar(app, partes);
    }
    if (partes[0] === 'taller') {
        salirDelJuego();
        return pantallaTaller(app, partes);
    }
    if (partes[0] === 'respaldo') {
        salirDelJuego();
        return pantallaRespaldo(app);
    }
    if (partes[0] === 'papelera') {
        salirDelJuego();
        return pantallaPapelera(app);
    }
    // Los videos armados que quedaron guardados en el aparato (js/armados.js).
    if (partes[0] === 'armados') {
        salirDelJuego();
        return pantallaArmados(app);
    }
    // Reportar un problema (js/reporte.js): lo que la app anotó, para copiarlo.
    if (partes[0] === 'reporte') {
        salirDelJuego();
        return pantallaReporte(app);
    }
    if (partes[0] !== 'svsq') return inicio();
    if (!partes[1]) return clubes();
    if (partes[2] === 'jugar') return jugar(partes[1]);
    if (partes[2] === 'video') {
        salirDelJuego();
        return svsqVideo(partes[1]); // cargar un video ya grabado
    }
    return jugadores(partes[1]);
}
enchufarPasosDeEdicion(app); // deshacer y rehacer en las ediciones (js/pasos-edicion.js); antes que `ir`, a propósito
addEventListener('hashchange', ir);
ir();

if ('serviceWorker' in navigator) {
    // La primera vez que se abre, la versión se instala y toma la página: eso no es una versión nueva.
    let habia = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!habia) return (habia = true);
        versionNueva = true;
        // En el inicio y sin nada abierto encima, se carga sola: ahí no hay nada a medio hacer (PF, 26/12/2026: ahora la app
        // abre siempre con lo guardado, y la versión nueva llega unos segundos después).
        if (!partesDe().length && !document.querySelector('.hoja-fondo')) return location.reload();
        avisarVersionNueva();
    });
    // Al volver a la app (estaba en segundo plano) y al volver al inicio, se fija si hay una versión nueva.
    // updateViaCache 'none': sw-archivos.js (la lista y las huellas de la versión) también se pide de nuevo, sin lo que el
    // navegador tuviera guardado de hace unos minutos.
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
        if (!reg) return; // un navegador que no deja registrarlo (los de las pruebas, con el service worker bloqueado)
        mirarSiHayVersion = () => {
            if (Date.now() - ultimaMirada < 60000) return; // a lo sumo, una vez por minuto
            ultimaMirada = Date.now();
            reg.update().catch(() => {});
        };
        addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') mirarSiHayVersion();
        });
    }, () => {});
}
// Que el navegador no borre lo guardado (rondas, ediciones, fotos) si el equipo se queda sin espacio (PF, 17/12/2026).
navigator.storage?.persist?.().catch(() => {});
// Las fotos guardadas como texto pasan a imagen (ocupan menos), una sola vez y unos segundos después de abrir.
setTimeout(() => pasarFotosViejas(), 4000);
// Lo que lleva más de 30 días en la papelera se borra del todo.
setTimeout(() => limpiarPapelera(), 6000);
// Los videos armados que ya se bajaron hace más de 7 días, o cuya ronda ya no está, se van.
setTimeout(() => limpiarArmados().catch(() => {}), 8000);
