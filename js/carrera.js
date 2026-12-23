// «¿De quién es esta carrera?»: los escudos de la carrera de un jugador, en orden, y el hincha adivina quién es.
// Se juega con el celular acostado. Lo que se graba es el 16:9 del medio (694 × 390 en un lienzo de 844 × 390);
// los botones van en los costados, fuera de lo que se recorta para el video.
// Al llegar al resultado, la tanda queda guardada en el celular (js/rondas.js) con el audio del micrófono: MARCAR
// lleva a esa ronda, donde se marca cuándo dijo cada respuesta, se le pone la foto a cada jugador y se arma el video
// limpio (js/carrera-video.js). Una foto puesta ahí queda para ese jugador: la próxima vez sale en el juego.

import { PLANTELES } from './planteles.js';
import { CARRERAS } from './carreras.js';
import { estiloDe, marcoDe } from './estilos.js';
import { mostrarMarca } from './marca.js';
import { sonar, empezarPista, deshacerSonido, anotarResultado, pistaActual, archivoDePista, puedeCompartir, soloEnviar, compartirArchivo, bajarArchivo, inicioDePista } from './sonidos.js';
import { htmlIndicador, conMicrofono, prenderMicrofono, apagarMicrofono, empezarRondaMicrofono, terminarRondaMicrofono, audioEntre, ADELANTO } from './limpio.js';
import { guardarRonda, comprimirAudio, nombreNuevo, fotosDe } from './rondas.js';
import { htmlFichas, fichaSonidos, fichaMicrofono, ICONOS, opcion, abrirHoja, abrirAjusteComun } from './ajustes.js';
import { abrirCargarVideo, salirDeCargarVideo } from './cargar-video.js';
import { encajarRotulos } from './pantalla.js';
import { seMuestra, SELLOS, botonesRespuesta } from './respuestas.js';
import { prepararCarrera, dibujarCarrera } from './carrera-video.js';

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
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
const claveTanda = (slug) => `pfc:carrera:${slug}:tanda`;
const CLAVE_RELOJ = 'pfc:carrera:reloj';
const CLAVE_OTRO = 'pfc:carrera:reloj-otro';
const CLAVE_MODO = 'pfc:carrera:reloj-modo';
const OTRO_MIN = 15, OTRO_MAX = 300, OTRO_PASO = 15;

const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const iconoSi = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const iconoNo = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const iconoOjo = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const iconoSigue = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const iconoVolver = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/></svg>';
const iconoOtro = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/></svg>';
const iconoBajar = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>';
const iconoCompartir = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M5 12v7.5h14V12"/></svg>';
const iconoOnda = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2"/></svg>';
const iconoComentario = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 01-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1121 12z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01" stroke-width="3.2"/></svg>';

// Central no está en «¿Se va o se queda?»: su nombre y sus colores vienen con las carreras.
const estiloClub = (slug) => estiloDe(slug, PLANTELES[slug] ?? { nombre: nombreClub(slug), colores: { principal: '#444', secundario: '#fff', letra: '#fff' } });
const nombreClub = (slug) => PLANTELES[slug]?.nombre ?? CARRERAS[slug]?.nombre ?? slug;

function precargar(jugadores) {
    for (const j of jugadores) {
        for (const e of j.esc) new Image().src = e.src;
        if (j.foto) new Image().src = j.foto;
        if (j.negra) new Image().src = j.negra;
    }
}

// ---------- Elegir el club ----------
export function carreraClubes(app) {
    app.onclick = null;
    const tarjetas = Object.entries(CARRERAS).map(([slug, c]) => {
        const franjas = (PLANTELES[slug]?.colores.franjas ?? c.franjas ?? []).map((col) => `<span style="background: ${col}"></span>`).join('');
        return `<a class="club" href="#/carrera/${slug}">
  <span class="franjas">${franjas}</span>
  <strong>${esc(estiloClub(slug).corto)}</strong>
  <small>${c.jugadores.length} carreras</small>
</a>`;
    }).join('');
    app.innerHTML = `
<section class="pagina">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="marca">PF CANCHA</p></div>
  <p class="paso">PASO 1 DE 2</p>
  <h1 class="titulo">Elegí el club</h1>
  <p class="bajada">Salen carreras de jugadores que pasaron por ese club. Las trae MapaFut.</p>
  <div class="clubes">${tarjetas}</div>
</section>`;
}

// ---------- Armar la tanda ----------
const nivelAbierto = {};
export function carreraTanda(app, slug) {
    const datos = CARRERAS[slug];
    if (!datos) return (location.hash = '#/carrera');
    const porId = new Map(datos.jugadores.map((j) => [j.id, j]));
    const tanda = leer(claveTanda(slug), []).filter((id) => porId.has(id));
    const reloj = leer(CLAVE_RELOJ, 0);
    const nivel = nivelAbierto[slug] ?? datos.niveles[0]?.id ?? 1;
    const delNivel = datos.jugadores.filter((j) => j.nivel === nivel);
    const info = datos.niveles.find((n) => n.id === nivel);

    const chips = datos.niveles.map((n) => {
        const cuantos = datos.jugadores.filter((j) => j.nivel === n.id && tanda.includes(j.id)).length;
        return `<button class="chip${n.id === nivel ? ' activo' : ''}" data-nivel="${n.id}">${esc(n.titulo)}${cuantos ? ` <span class="cuantos">${cuantos}</span>` : ''}</button>`;
    }).join('');
    const filas = delNivel.map((j) => {
        const t = tanda.indexOf(j.id);
        const clubes = j.clubes > 5 ? `${j.clubes} clubes · se ven los 5 principales` : `${j.clubes} clubes`;
        return `<button class="fila-carrera${t >= 0 ? ' si' : ''}" data-id="${j.id}">
  <span class="turno">${t >= 0 ? t + 1 : '+'}</span>
  <span class="datos"><b>${esc(j.nombre)}</b><small>${clubes}${j.foto ? ' · con foto' : ''}</small></span>
</button>`;
    }).join('');
    // Los ajustes: una ficha por cada uno en la barra; al tocarla se abre su hoja (ver js/ajustes.js).
    const fichas = htmlFichas([
        { clave: 'reloj', rotulo: 'RELOJ', valor: reloj ? `${reloj} segundos` : 'Sin reloj', icono: ICONOS.reloj },
        fichaSonidos(),
        fichaMicrofono()
    ]);

    app.innerHTML = `
<section class="pagina">
  <div class="arriba"><a class="volver" href="#/club/${slug}">${flecha} Volver</a><p class="paso" style="margin:0">${esc(estiloClub(slug).corto)}</p></div>
  <h1 class="titulo" style="margin-top: 14px">Armá la tanda</h1>
  <p class="bajada">Tocá las carreras en el orden en que van a salir. El número es su turno.</p>
  <div class="filtros">${chips}</div>
  <p class="nivel-desc">${esc(info?.desc ?? '')}</p>
  <div class="acciones"><button data-vaciar${tanda.length ? '' : ' disabled'}>Vaciar la tanda</button></div>
  <div class="lista lista-carreras">${filas}</div>
</section>
<div class="barra-abajo"><div class="barra-tanda">
  ${fichas}
  <div class="barra-fila">
    <p class="contador"><b>${tanda.length}</b><br>carreras</p>
    <a class="boton gris${tanda.length ? '' : ' apagado'}" href="#/carrera/${slug}/video">Cargar video</a>
    <a class="boton${tanda.length ? '' : ' apagado'}" href="#/carrera/${slug}/jugar" data-jugar>A jugar</a>
  </div>
</div></div>`;

    app.onclick = (e) => {
        // Al ir a jugar se prende el micrófono (el iPhone solo lo deja desde un toque).
        if (e.target.closest('[data-jugar]')) {
            if (conMicrofono()) prenderMicrofono();
            return;
        }
        const repintar = () => {
            const y = window.scrollY;
            carreraTanda(app, slug);
            window.scrollTo(0, y);
        };
        const ajuste = e.target.closest('[data-ajuste]')?.dataset.ajuste;
        if (ajuste === 'reloj') return abrirReloj(app, repintar);
        if (ajuste) return abrirAjusteComun(app, ajuste, repintar);
        const fila = e.target.closest('[data-id]');
        const chip = e.target.closest('[data-nivel]');
        if (fila) {
            const id = fila.dataset.id;
            const i = tanda.indexOf(id);
            i >= 0 ? tanda.splice(i, 1) : tanda.push(id);
            guardar(claveTanda(slug), tanda);
        } else if (chip) {
            nivelAbierto[slug] = Number(chip.dataset.nivel);
        } else if (e.target.closest('[data-vaciar]')) {
            guardar(claveTanda(slug), []);
        } else {
            return;
        }
        const y = window.scrollY;
        carreraTanda(app, slug);
        window.scrollTo(0, chip ? 0 : y);
    };
    precargar(tanda.map((id) => porId.get(id)));
}

// ---------- Cargar un video ya grabado (PF, 18/12/2026: «en todos los formatos agreguemos lo de cargar video») ----------
// La pantalla es la de js/cargar-video.js, la misma que ¿Qué equipo falta?; acá va el motor de la carrera: la tanda, en
// su orden, y por cada una cuándo aparece (APARECE, opcional) y qué contestó el hincha (ACERTÓ, NO SUPO o NO ACERTÓ, si le dicen la respuesta). Sin reloj:
// los tiempos son los del video. Al guardar queda como una ronda de carrera, igual que las que se graban en la cancha.
export async function carreraVideo(app, slug) {
    salirDeCargarVideo();
    const datos = CARRERAS[slug];
    if (!datos) return (location.hash = '#/carrera');
    const porId = new Map(datos.jugadores.map((j) => [j.id, j]));
    const tanda = leer(claveTanda(slug), []).map((id) => porId.get(id)).filter(Boolean);
    if (!tanda.length) return (location.hash = `#/carrera/${slug}`);
    const hash = location.hash;
    // Las fotos que PF puso desde una ronda, guardadas en este celular: si la carrera no trae foto, va esa.
    const fotos = await fotosDe(tanda.map((j) => `${slug}:${j.id}`)).catch(() => new Map());
    if (location.hash !== hash) return;
    const carreras = tanda.map((j) => ({ id: j.id, nombre: j.nombre, placa: j.placa, esc: j.esc.map((e) => ({ club: e.club, anios: e.anios, src: e.src })), foto: j.foto ?? fotos.get(`${slug}:${j.id}`) ?? null }));
    return abrirCargarVideo(app, {
        juego: 'carrera',
        rotulo: '¿DE QUIÉN ES ESTA CARRERA?',
        volver: { texto: estiloClub(slug).corto, hash: `#/carrera/${slug}` },
        lista: carreras,
        cara: (j) => j.foto || '',
        queAparece: 'la carrera',
        botones: botonesRespuesta('NO SUPO'),
        clase: 'fv-tres',
        textos: {
            bajada: 'Para un video que ya grabaste. Lo mirás con el tablero al lado y marcás, carrera por carrera, cuándo aparece y si el hincha acertó, no supo o le dicen la respuesta. Después lo ajustás en Rondas y armás el video.',
            nota: 'Van en el orden de la tanda.',
            paso1: 'Cuando aparece la carrera, tocá APARECE (si querés); cuando el hincha contesta, el botón que va',
            sola: (k) => (k === 0 ? 'La carrera aparece sola, 4 s antes de la respuesta (con APARECE la corrés)' : 'La carrera aparece sola, 1,5 s después de la respuesta anterior (con APARECE la corrés)'),
            marcada: (t) => `La carrera aparece en ${t}`
        },
        tablero: { ancho: 1920, alto: 1080 },
        ronda: ({ n, pasos, aciertos, final }) => ({ slug, seg: 0, estadio: datos.estadio, carreras: carreras.slice(0, n), pasos, final, aciertos }),
        preparar: prepararCarrera,
        dibujar: dibujarCarrera
    });
}

// La hoja del reloj: sin reloj, 30 segundos u otro tiempo, de 15 en 15 (de 15 a 300). Con «Otro tiempo», la hoja
// queda abierta con el − y el +, y LISTO.
function abrirReloj(app, alCerrar) {
    abrirHoja(app, {
        armar: () => {
            const reloj = leer(CLAVE_RELOJ, 0);
            const esOtro = leer(CLAVE_MODO, reloj === 0 || reloj === 30 ? '' : 'otro') === 'otro';
            const ajuste = esOtro ? `<div class="reloj-otro">
  <button data-otro="-" aria-label="Menos tiempo"${reloj <= OTRO_MIN ? ' disabled' : ''}>−</button>
  <p><b>${reloj}</b> segundos</p>
  <button data-otro="+" aria-label="Más tiempo"${reloj >= OTRO_MAX ? ' disabled' : ''}>+</button>
</div>
<button class="boton hoja-listo" data-cerrar>Listo</button>` : '';
            return {
                titulo: 'Reloj',
                cuerpo: opcion('data-reloj="0"', 'Sin reloj', 'El hincha piensa lo que necesite.', !esOtro && reloj === 0)
                    + opcion('data-reloj="30"', '30 segundos', 'La cuenta regresiva de siempre.', !esOtro && reloj === 30)
                    + opcion('data-reloj="otro"', 'Otro tiempo', `De ${OTRO_MIN} a ${OTRO_MAX} segundos, de a ${OTRO_PASO}.`, esOtro)
                    + ajuste
            };
        },
        tocar: (e) => {
            const r = e.target.closest('[data-reloj]');
            const mas = e.target.closest('[data-otro]');
            if (r) {
                const elegido = r.dataset.reloj;
                guardar(CLAVE_MODO, elegido === 'otro' ? 'otro' : '');
                guardar(CLAVE_RELOJ, elegido === 'otro' ? leer(CLAVE_OTRO, 60) : Number(elegido));
                return elegido === 'otro' ? 'pintar' : 'cerrar';
            }
            if (mas) {
                const paso = mas.dataset.otro === '+' ? OTRO_PASO : -OTRO_PASO;
                const nuevo = Math.min(OTRO_MAX, Math.max(OTRO_MIN, leer(CLAVE_RELOJ, 0) + paso));
                guardar(CLAVE_OTRO, nuevo);
                guardar(CLAVE_RELOJ, nuevo);
                return 'pintar';
            }
        },
        alCerrar
    });
}

// ---------- El juego ----------
let juego = null;
let guardando = 0; // tandas que todavía esperan su audio

// Al salir del juego se apaga el micrófono; si una tanda todavía espera su audio, cuando se guarda.
function apagarSiSeFue() {
    if (!juego && !guardando) apagarMicrofono();
}

export function salirDeCarrera() {
    if (!juego) return;
    clearInterval(juego.intervalo);
    removeEventListener('resize', acomodar);
    visualViewport?.removeEventListener('resize', acomodar);
    document.body.style.overflow = '';
    juego = null;
    apagarSiSeFue();
}

// Lo que se anota para la ronda: cuándo apareció cada carrera (performance.now; la primera, con la marca) y
// cada respuesta. Al final, guardarLaRonda lo pasa a segundos desde la pantalla marca.
const anotacionNueva = () => ({ aparecen: [null], resp: [], final: 0, ronda: null });

// En Rondas, «Traer lo que cambió»: los escudos, los años, los nombres y las fotos de cada carrera como están ahora en la app
// (y la foto que PF puso para ese jugador). Las marcas no se tocan. null: ese club ya no está.
export async function aspectoDeCarrera(r) {
    const datos = CARRERAS[r.slug];
    if (!datos) return null;
    const porId = new Map(datos.jugadores.map((j) => [j.id, j]));
    const propias = await fotosDe(r.carreras.map((cc) => `${r.slug}:${cc.id}`));
    return {
        estadio: datos.estadio,
        carreras: r.carreras.map((cc) => {
            const j = porId.get(cc.id);
            const foto = propias.get(`${r.slug}:${cc.id}`) ?? j?.foto ?? cc.foto;
            return j ? { ...cc, nombre: j.nombre, placa: j.placa, esc: j.esc.map((e) => ({ club: e.club, anios: e.anios, src: e.src })), foto } : cc;
        })
    };
}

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
    const carreras = g.lista.map((j) => ({ id: j.id, nombre: j.nombre, placa: j.placa, esc: j.esc.map((e) => ({ club: e.club, anios: e.anios, src: e.src })), foto: j.foto ?? j.fotoLocal ?? null }));
    const eventos = (p?.eventos ?? []).map((e) => ({ ...e }));
    const esta = { estado: 'guardando' };
    a.ronda = esta;
    guardando += 1;
    const finHora = a.final;
    setTimeout(async () => {
        const audio = conMicrofono() ? audioEntre(inicio - 4000, finHora + 4500) : null;
        if (!juego || juego.anota === a) terminarRondaMicrofono(); // si ya arrancó otra tanda (OTRO HINCHA), sigue con esa
        guardando -= 1;
        apagarSiSeFue();
        const ronda = { id: `carrera-${fecha}`, juego: 'carrera', fecha, pista: p?.id ?? null, nombre: await nombreNuevo(fecha), slug: g.slug, seg: g.seg, estadio: g.datos.estadio, carreras, pasos, final, fin: final + 4, aciertos, eventos, video: false };
        try {
            await guardarRonda(ronda, audio ? comprimirAudio({ ...audio, desde: -4 }) : null);
            Object.assign(esta, { estado: 'guardada', id: ronda.id });
        } catch {
            esta.estado = 'no';
        }
        if (juego === g && g.anota === a) pintarCostados();
    }, 4600);
}

// Las fotos que PF puso desde una ronda, guardadas en este celular: si la carrera no trae foto, va esa.
function traerFotos(g) {
    fotosDe(g.lista.map((j) => `${g.slug}:${j.id}`)).then((fotos) => {
        let alguna = false;
        for (const j of g.lista) {
            const f = fotos.get(`${g.slug}:${j.id}`);
            if (f && !j.foto) {
                j.fotoLocal = f;
                new Image().src = f;
                alguna = true;
            }
        }
        if (alguna && juego === g && g.i < g.lista.length) pintarRespuesta();
    });
}

export function carreraJugar(app, slug) {
    const datos = CARRERAS[slug];
    if (!datos) return (location.hash = '#/carrera');
    const porId = new Map(datos.jugadores.map((j) => [j.id, j]));
    const lista = leer(claveTanda(slug), []).map((id) => porId.get(id)).filter(Boolean);
    if (!lista.length) return (location.hash = `#/carrera/${slug}`);
    precargar(lista);
    const estilo = estiloClub(slug);
    juego = { slug, datos, lista, estilo, marco: marcoDe(slug, estilo), seg: leer(CLAVE_RELOJ, 0), i: 0, res: {}, rev: false, t: 0, intervalo: 0, efectos: null, anota: anotacionNueva() };
    if (conMicrofono()) {
        prenderMicrofono();
        empezarRondaMicrofono();
    }
    traerFotos(juego);
    juego.t = juego.seg;
    document.body.style.overflow = 'hidden';
    const m = juego.marco;
    app.innerHTML = `
<div class="escena-h">
  <div class="lienzo-h" id="lienzo-h">
    <div class="placa-video" style="background-image: ${m.marco}">
      ${m.tiras ? `<i class="tira izq" style="background-image:${m.lado}"></i><i class="tira der" style="background-image:${m.lado}"></i><i class="tira arr" style="background-image:${m.borde}"></i><i class="tira aba" style="background-image:${m.borde}"></i>` : ''}
      <div class="tablero" id="tablero" style="background-image: linear-gradient(rgba(255,255,255,0.64), rgba(255,255,255,0.64)), url('${datos.estadio}')"></div>
    </div>
    <div class="costado izq" id="izq"></div>
    <div class="costado der" id="der"></div>
  </div>
  <div class="girar" id="girar">
    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M3 9a9 9 0 004 9M21 15a9 9 0 00-4-9"/></svg>
    <p>Girá el celular</p>
    <small>Este juego se graba con el celular acostado.</small>
    <a href="#/carrera/${slug}">Volver a la tanda</a>
  </div>
</div>`;
    app.onclick = tocar;
    addEventListener('resize', acomodar);
    visualViewport?.addEventListener('resize', acomodar);
    acomodar();
    empezarPista(slug);
    mostrarMarca();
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
        if (g.i + 1 < g.lista.length) sonar('otra'); // al resultado se pasa sin woosh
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
        empezarPista(g.slug);
        mostrarMarca();
        g.anota = anotacionNueva();
        g.efectos = null;
        g.i = 0;
        g.res = {};
        g.rev = false;
        g.t = g.seg;
        pintarCarrera();
    }
}

// Una carrera nueva: se arma el tablero entero (los escudos entran de a uno).
function pintarCarrera() {
    const g = juego;
    const tablero = document.getElementById('tablero');
    if (!g || !tablero) return;
    if (g.i >= g.lista.length) return pintarFinal();
    const cur = g.lista[g.i];
    const escudos = cur.esc.map((e, j) => `
<div class="paso-carrera" style="animation-delay:${(0.1 + j * 0.12).toFixed(2)}s">
  <div class="escudo"><img src="${e.src}" alt="${esc(e.club)}"><svg class="anios" width="104" height="22" viewBox="0 0 104 22" role="img" aria-label="${esc(e.anios)}"><text x="52" y="17" text-anchor="middle">${esc(e.anios)}</text></svg></div>
  ${j < cur.esc.length - 1 ? '<svg class="flecha-carrera" width="30" height="14" viewBox="0 0 30 14" aria-hidden="true"><path d="M1 7h25M20 1.5L27 7l-7 5.5" fill="none" stroke="#0b0b0b" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}
</div>`).join('');
    tablero.innerHTML = `
<div class="figura" id="figura"></div>
<div class="zocalo" id="zocalo"></div>
<div class="fila-escudos">${escudos}</div>
<div id="sello"></div>
<div id="reloj"></div>`;
    pintarRespuesta();
}

// Lo que cambia dentro de una carrera: la foto, la placa, el sello, el reloj y los botones.
function pintarRespuesta() {
    const g = juego;
    if (!g || g.i >= g.lista.length) return;
    const k = g.estilo;
    const cur = g.lista[g.i];
    const r = g.res[cur.id];
    const acerto = g.rev && seMuestra({ tipo: r }); // lo sacó, o se lo dijeron: se muestra igual

    const figura = document.getElementById('figura');
    const foto = cur.foto ?? cur.fotoLocal;
    if (foto) {
        const src = !acerto && cur.negra ? cur.negra : foto;
        const negro = !acerto && !cur.negra;
        figura.innerHTML = `<img src="${src}" alt="" class="${acerto ? 'aparece' : ''}" style="filter:${negro ? 'brightness(0)' : 'none'}">`;
    } else {
        figura.innerHTML = '';
    }

    const z = acerto
        ? { bg: k.placa, txt: k.placaTxt, sombra: k.placaSombra, texto: cur.placa, tam: cur.placa.length > 16 ? 28 : cur.placa.length > 12 ? 31 : 34, icono: false, anim: true }
        : g.rev
            ? { bg: '#0b0b0b', txt: '#ffffff', sombra: k.acento, texto: 'DEJALO EN LOS COMENTARIOS', tam: 24, icono: true, anim: true }
            : { bg: '#0b0b0b', txt: '#ffffff', sombra: k.acento, texto: '¿QUIÉN ES?', tam: 30, icono: false, anim: false };
    document.getElementById('zocalo').innerHTML = `<p class="${z.anim ? 'entra' : ''}" style="background:${z.bg};color:${z.txt};box-shadow:5px 5px 0 ${z.sombra}"><span style="font-size:${z.tam}px">${z.icono ? iconoComentario : ''}${esc(z.texto)}</span></p>`;

    const sello = g.rev ? SELLOS[r] : null;
    document.getElementById('sello').innerHTML = sello ? `<p class="sello" style="background:${sello[1]}">${sello[0]}</p>` : '';
    pintarReloj();
    pintarCostados();
}

function pintarReloj() {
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

// ACERTÓ y NO SUPO van los dos a la derecha, uno arriba del otro, donde cae el pulgar. Al tocar uno, en su lugar
// aparece OTRA (arriba) y VOLVER (abajo); con NO SUPO, en el medio, MOSTRAR, por si le dicen la respuesta (PF, 23/12/2026). A la izquierda quedan volver a la tanda, el tanteo y, al final, la pista.
function pintarCostados() {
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
<a class="cuadrado" href="#/carrera/${g.slug}" aria-label="Volver a la tanda">${flecha}</a>
<p class="tanteo bien">✓ ${bien}</p><p class="tanteo mal">✗ ${mal}</p>${conMicrofono() ? htmlIndicador() : ''}${izq}`;
    document.getElementById('der').innerHTML = `
<p class="cuadrado">${Math.min(g.i + 1, g.lista.length)}/${g.lista.length}</p>
<p class="club-corto" style="color:${g.estilo.acento}">${esc(g.estilo.corto)}</p>${der}`;
    encajarRotulos(document.getElementById('lienzo-h') ?? document);
}

// El resultado: «ACERTÓ 2 DE 3» en la placa negra y una tarjeta por carrera, con sus escudos y el nombre
// (en la placa del club si lo adivinó; en la negra, si se lo dijeron; si no, «¿ ? ?», para no arruinar la pregunta de los comentarios).
const corto = (placa) => {
    if (placa.length <= 14) return placa;
    const partes = placa.split(' ');
    return partes.length > 1 ? `${partes[0][0]}. ${partes[partes.length - 1]}` : placa;
};
function pintarFinal() {
    const g = juego;
    const k = g.estilo;
    const bien = Object.values(g.res).filter((v) => v === 'si').length;
    const n = g.lista.length;
    const cols = n <= 4 ? n : n <= 8 ? 4 : 5;
    const ancho = Math.floor((640 - (cols - 1) * 12) / cols);
    const mini = ancho >= 140 ? 26 : 22;
    const tarjetas = g.lista.map((j, i) => {
        const si = g.res[j.id] === 'si', ve = seMuestra({ tipo: g.res[j.id] });
        const escudos = j.esc.map((e) => `<img src="${e.src}" alt="">`).join('');
        const placa = si
            ? `<p class="mini-placa" style="background:${k.placa};color:${k.placaTxt};box-shadow:3px 3px 0 ${k.placaSombra}"><span>${esc(corto(j.placa))}</span></p>`
            : `<p class="mini-placa" style="background:#0b0b0b;color:#fff;box-shadow:3px 3px 0 #0b0b0b55"><span>${ve ? esc(corto(j.placa)) : '¿ ? ?'}</span></p>`;
        return `<div class="tarjeta-final" style="width:${ancho}px;animation-delay:${(0.25 + i * 0.08).toFixed(2)}s">
  <span class="tilde-final" style="background:${si ? '#19e065' : '#ff4757'}">${si ? '✓' : '✗'}</span>
  <div class="mini-escudos" style="--mini:${mini}px">${escudos}</div>
  ${placa}
</div>`;
    }).join('');
    document.getElementById('tablero').innerHTML = `
<div class="final-carrera">
  <p class="final-placa" style="box-shadow:6px 6px 0 ${k.acento}"><span>ACERTÓ <b style="color:${k.acento}">${bien} DE ${n}</b></span></p>
  <div class="final-tarjetas" style="max-width:${cols * ancho + (cols - 1) * 12}px">${tarjetas}</div>
</div>`;
    anotarResultado(`Acertó ${bien} de ${n}`);
    if (g.anota.final) guardarLaRonda(g);
    prepararPista(g);
    pintarCostados();
}

// ---------- La pista de efectos ----------
// Se arma apenas aparece el resultado, para que al tocar BAJAR o ENVIAR el archivo ya esté listo
// (el iPhone solo deja compartir si se hace en el mismo toque). Igual queda guardada en «Pistas de efectos».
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
