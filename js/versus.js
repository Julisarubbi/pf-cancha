// «Versus» (PF, 22/12/2026), para «¿Messi o Cristiano?»: a 100 personas les dan a elegir entre dos. Como el censo, es solo
// para la edición: se carga el video ya cortado con todas las respuestas, se marca a quién eligió cada una y sale la
// gráfica sin fondo (el dibujo y las cuentas, en js/versus-video.js). La pantalla de marcar es la del censo (js/censo.js),
// con el motor de acá: 1, el de la izquierda; 2, el de la derecha.
//
// Direcciones: #/versus (la lista) · #/versus/<versus> (los datos y, con el video, la pantalla de marcar) ·
// #/versus/<versus>/<a|b> (la gráfica de uno: de la biblioteca del taller o subida).
//
// Se guarda en este celular (pfc:versus:ediciones): [{ id, nombre, titulo (null: sale de los nombres; '': sin título),
// meta, jugadores: [{ id: 'a' | 'b', nombre, taller? }], cortes, votos: [{ t, e: 'a' | 'b' }], archivo, dur, fecha }], y las
// gráficas, en la base de fotos: versus:<versus>:<a|b>. El video no se guarda. Al terminar queda como ronda (juego 'versus').

import { prepararVersus, dibujarVersusVideo, ganaVersus, votosVersus } from './versus-video.js';
import { abrirMarcar, salirDeCenso } from './censo.js';
import { graficaDeArchivo } from './graficas-edicion.js';
import { jugadoresDelTaller, pintarMiniDelTaller, graficaDelTaller, circuloDeArchivo, ajustarDesdeJuego, ajustadosDesdeJuego } from './taller.js';
import { guardarFoto, borrarFoto, moverFoto, fotosQueEmpiezan } from './rondas.js';
import { botonDeVideo } from './elegir-video.js';
import { registrarEnPapelera, aLaPapelera, avisarBorrado, recuperarItem, DIAS_EN_PAPELERA } from './papelera.js';
import { htmlSinEdiciones } from './sin-ediciones.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const sinTildes = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const icono = (d, n = 20, g = 2.4) => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const flecha = icono('<path d="M19 12H5M11 6l-6 6 6 6"/>');
const seguir = icono('<path d="M9 6l6 6-6 6"/>');

const TITULO = 'Versus';
const ROTULO = 'VERSUS';
const NUEVO = '¿Messi o Cristiano?';
const BAJADA = '¿Messi o Cristiano? Cargás el video con todas las respuestas, PF Cancha encuentra a las personas solo y vos marcás a quién eligió cada una. Sale la gráfica con los dos y sus votos, sin fondo, para ponerla arriba en CapCut.';
const LADOS = [['a', 'IZQUIERDA', '#6CB4EE'], ['b', 'DERECHA', '#FFB020']];

// ---------- Lo guardado ----------
const CLAVE = 'pfc:versus:ediciones';
const claveFoto = (ed, j) => `versus:${ed}:${j}`;
const prefijoFotos = (ed) => `versus:${ed}:`;
const texto = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const nuevoId = () => `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export function edicionLimpia(ed) {
    if (!ed || typeof ed.id !== 'string') return null;
    const segundos = (v) => (Array.isArray(v) ? v : []).filter((t) => Number.isFinite(t) && t >= 0).sort((a, b) => a - b);
    const meta = Number(ed.meta);
    return {
        id: ed.id,
        nombre: texto(ed.nombre, 60) || TITULO,
        titulo: typeof ed.titulo === 'string' ? ed.titulo.slice(0, 60) : null,
        meta: ed.meta === undefined || ed.meta === null || !Number.isFinite(meta) ? 100 : Math.max(0, Math.min(100000, Math.round(meta))),
        jugadores: LADOS.map(([id], k) => {
            const j = (Array.isArray(ed.jugadores) ? ed.jugadores : [])[k];
            return { id, nombre: texto(j?.nombre, 30), ...(typeof j?.taller === 'string' ? { taller: j.taller } : {}) };
        }),
        cortes: segundos(ed.cortes),
        votos: (Array.isArray(ed.votos) ? ed.votos : []).filter((v) => v && Number.isFinite(v.t) && v.t >= 0 && (v.e === 'a' || v.e === 'b')).slice(0, 1000).map((v) => ({ t: v.t, e: v.e })).sort((a, b) => a.t - b.t),
        archivo: texto(ed.archivo, 200),
        dur: Number(ed.dur) > 0 ? Number(ed.dur) : 0,
        fecha: Number(ed.fecha) || Date.now()
    };
}
function ediciones() {
    try {
        const v = JSON.parse(localStorage.getItem(CLAVE));
        return Array.isArray(v) ? v.map(edicionLimpia).filter(Boolean) : [];
    } catch {
        return [];
    }
}
function guardarEdiciones(lista) {
    try {
        localStorage.setItem(CLAVE, JSON.stringify(lista));
        return true;
    } catch {
        alert('No se pudo guardar: no queda lugar en este equipo. Liberá espacio (por ejemplo, borrando rondas que ya tienen video) y probá de nuevo.');
        return false;
    }
}
const edicionDe = (id) => ediciones().find((e) => e.id === id) ?? null;
const guardarEdicion = (ed) => guardarEdiciones(ediciones().map((e) => (e.id === ed.id ? edicionLimpia(ed) : e)));
async function fotosDe(id) {
    const lista = await fotosQueEmpiezan(prefijoFotos(id)).catch(() => []);
    return Object.fromEntries(lista.map((f) => [f.clave.split(':').pop(), f.foto]));
}
const automatico = (ed) => `¿${ed.jugadores[0].nombre.trim() || '…'} o ${ed.jugadores[1].nombre.trim() || '…'}?`.toUpperCase();
const tituloDe = (ed) => (ed.titulo === null ? automatico(ed) : ed.titulo);

registrarEnPapelera('versus', {
    rotulo: () => TITULO,
    recuperar: async (it) => {
        const ed = edicionLimpia(it.ed);
        if (!ed) return 'No se pudo recuperar.';
        if (edicionDe(ed.id)) return 'Ya está en tus versus.';
        if (!guardarEdiciones([...ediciones(), ed])) return 'No hay lugar en este equipo.';
        for (const [id] of LADOS) await moverFoto(`papelera:${claveFoto(ed.id, id)}`, claveFoto(ed.id, id)).catch(() => {});
        return '';
    },
    borrar: async (it) => {
        for (const [id] of LADOS) await borrarFoto(`papelera:${claveFoto(it.ed?.id, id)}`).catch(() => {});
    }
});

// La ronda, para dibujar y para guardar.
function rondaDe(ed, fotos) {
    return {
        juego: 'versus',
        edicion: ed.id,
        nombreEdicion: ed.nombre,
        titulo: tituloDe(ed),
        meta: ed.meta,
        jugadores: ed.jugadores.map((j) => ({ id: j.id, nombre: j.nombre.trim().toUpperCase(), foto: fotos[j.id] ?? null })),
        aciertos: ed.votos.map((v, k) => ({ k, cat: v.e === 'b' ? 1 : 0, toque: v.t, momento: v.t, movido: false })),
        eventos: []
    };
}
// En Rondas, «Traer lo que cambié en la edición»: el título, los nombres, las gráficas y a cuántas personas se llega. Los
// votos no se tocan. null: ese versus ya no está.
export async function aspectoDeVersus(r) {
    const ed = edicionDe(r.edicion);
    if (!ed) return null;
    const { titulo, meta, jugadores } = rondaDe(ed, await fotosDe(ed.id));
    return { titulo, meta, jugadores: (r.jugadores ?? []).map((j, k) => ({ ...j, nombre: jugadores[k]?.nombre || j.nombre, foto: jugadores[k]?.foto ?? j.foto })) };
}
// El motor de la pantalla de marcar.
const motorDe = (fotos) => ({
    rotulo: ROTULO,
    prefijo: 'versus',
    nombre: TITULO,
    ninguno: false,
    busca: false,
    textos: { pregunta: '¿A quién eligió?', toca: 'Tocá a quién eligió', cuando: 'Tocalo cuando lo dice', mal: 'Si quedó mal, tocá al otro', teclas: '<kbd>1</kbd> el de la izquierda · <kbd>2</kbd> el de la derecha', marca: 'cuándo eligió' },
    guardar: (ed) => guardarEdicion(ed),
    rondaDe: (ed) => rondaDe(ed, fotos),
    preparar: prepararVersus,
    dibujar: dibujarVersusVideo,
    gana: ganaVersus,
    volver: (app, ed) => pantallaDatos(app, edicionDe(ed.id) ?? ed)
});

// ---------- Las pantallas ----------
export function pantallaVersus(app, partes) {
    salirDeCenso();
    app.onchange = app.oninput = app.onclick = app.onkeydown = null;
    if (!partes[1]) return pantallaLista(app);
    const ed = edicionDe(decodeURIComponent(partes[1]));
    if (!ed) return (location.hash = '#/versus');
    const lado = LADOS.findIndex(([id]) => id === partes[2]);
    return lado >= 0 ? pantallaGrafica(app, ed, lado) : pantallaDatos(app, ed);
}
function pantallaLista(app) {
    const lista = ediciones().sort((a, b) => b.fecha - a.fecha);
    app.innerHTML = `
<section class="pagina formacion-pagina lista-ancha">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="paso" style="margin:0">${ROTULO}</p></div>
  <h1 class="titulo">${TITULO}</h1>
  <p class="bajada">${esc(BAJADA)}</p>
  <div class="formacion-lista">${lista.map((ed) => {
      const [a, b] = votosVersus(rondaDe(ed, {}));
      return `<a class="formacion-club pyq-tarjeta" href="#/versus/${ed.id}"><span class="censo-caras versus-caras" data-caras="${esc(ed.id)}"></span><span><b>${esc(ed.nombre)}</b><small>${ed.votos.length ? `${a} a ${b}${ed.votos.length < ed.meta ? ` · van ${ed.votos.length} de ${ed.meta}` : ''}` : 'Sin marcar'}</small></span>${seguir}</a>`;
  }).join('') || htmlSinEdiciones('versus', 'Todavía no hiciste ninguno.')}</div>
  <button class="boton pyq-nueva" data-nuevo>+ Nuevo versus</button>
</section>`;
    for (const c of app.querySelectorAll('[data-caras]')) {
        fotosDe(c.dataset.caras).then((f) => (c.innerHTML = LADOS.map(([id]) => (f[id] ? `<img src="${esc(f[id])}" alt="">` : '')).join('')));
    }
    app.onclick = (e) => {
        if (!e.target.closest('[data-nuevo]')) return;
        const ed = edicionLimpia({ id: nuevoId(), nombre: lista.length ? TITULO : NUEVO, fecha: Date.now() });
        if (guardarEdiciones([...ediciones(), ed])) location.hash = `#/versus/${ed.id}`;
    };
}

// ---------- Los datos, antes de cargar el video ----------
const VISTAS = [['pregunta', 'La pregunta'], ['votos', 'Los votos'], ['gano', 'Ya ganó']];
function pantallaDatos(app, ed) {
    let fotos = {}, vista = 'votos', turno = 0, aviso = '';
    const pintar = () => {
        const n = ed.votos.length;
        const listos = ed.jugadores.every((j) => j.nombre.trim());
        app.innerHTML = `
<section class="pagina formacion-pagina pyq-pagina edicion-ancha censo-datos">
  <div class="arriba"><a class="volver" href="#/versus">${flecha} ${TITULO}</a><p class="paso" style="margin:0">${ROTULO}</p></div>
  <div class="duelos-cuerpo equipos-antes">
  <label class="cat-campo pyq-nombre duelos-nom"><span>Nombre</span><input type="text" id="versus-nombre" value="${esc(ed.nombre)}" maxlength="60"></label>
  <div class="cat-bloques duelos-uno">
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>1</span>Los dos</h2><button type="button" class="chip" data-invertir>Cambiar de lado</button></div>
      <div class="versus-dos">${ed.jugadores.map((j, k) => `<div class="versus-uno"><small style="color:${LADOS[k][2]}">${LADOS[k][1]}</small><a class="duelos-foto duelos-foto-grande" href="#/versus/${ed.id}/${j.id}" aria-label="La gráfica de ${esc(j.nombre || LADOS[k][1].toLowerCase())}">${fotos[j.id] ? `<img src="${esc(fotos[j.id])}" alt="">` : '+ Gráfica'}</a><label class="cat-campo"><input type="text" data-jugador="${k}" value="${esc(j.nombre)}" maxlength="30" placeholder="${k ? 'CRISTIANO' : 'MESSI'}" autocomplete="off" aria-label="Nombre, ${LADOS[k][1].toLowerCase()}"></label><span class="versus-uno-pie">${fotos[j.id] ? `<a class="ronda-texto" href="#/versus/${ed.id}/${j.id}">Cambiar</a>${j.taller ? `<button type="button" class="ronda-texto" data-ajustar="${k}">Ajustar</button>` : ''}` : ''}</span></div>`).join('')}</div>
      ${aviso ? `<p class="cat-bloque-nota error">${esc(aviso)}</p>` : ''}
    </section>
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>2</span>El video</h2></div>
      <p class="cat-bloque-nota">${n ? `Ya marcaste ${n} ${n === 1 ? 'respuesta' : 'respuestas'}. Volvé a elegir el mismo video${ed.archivo ? ` («${esc(ed.archivo)}»)` : ''} y seguís donde quedaste.` : 'El que exportás de CapCut con todas las respuestas juntas, sin gráficas. PF Cancha encuentra a cada persona por los cortes y vos tocás 1 o 2.'}</p>
      <label class="boton${listos ? '' : ' apagado'}" id="versus-elegir">${n ? 'Elegir el video y seguir' : 'Elegir el video'}<input type="file" id="versus-archivo" accept="video/*" hidden${listos ? '' : ' disabled'}></label>
      <p class="cat-bloque-nota" id="versus-falta"${listos ? ' hidden' : ''}>Antes, escribí los dos nombres.</p>
    </section>
  </div>
  <div class="duelos-ve">
    <div class="chips versus-vistas">${VISTAS.map(([id, t]) => `<button type="button" class="chip${id === vista ? ' activo' : ''}" data-vista="${id}" aria-pressed="${id === vista}">${t}</button>`).join('')}</div>
    <canvas class="censo-vista" id="versus-vista" width="1080" height="760" aria-label="Cómo queda la gráfica"></canvas>
  </div>
  <div class="cat-bloques duelos-otros">
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>3</span>La gráfica</h2></div>
      <label class="cat-campo"><span>La pregunta del principio</span><input type="text" id="versus-titulo" value="${esc(tituloDe(ed))}" maxlength="60" placeholder="Sin pregunta" autocomplete="off"></label>
      <p class="cat-bloque-nota">Se ve al arrancar, hasta que entran los números. Si la borrás, los números están desde el principio.</p>
      <div class="censo-numeros versus-meta"><label><span>Personas</span><input type="number" inputmode="numeric" id="versus-meta" min="0" max="100000" value="${ed.meta || ''}" placeholder="Sin total"></label></div>
      <p class="cat-bloque-nota" id="versus-cuenta">${notaMeta()}</p>
    </section>
    <section class="cat-bloque"><button class="ronda-texto" data-borrar>Borrar este versus</button></section>
  </div>
  </div>
</section>`;
        botonDeVideo(document.getElementById('versus-archivo'), n ? ed.archivo : '', (archivo) => alElegir(archivo));
        pintarVista();
    };
    const notaMeta = () => (ed.meta ? `El número se pone amarillo cuando ya ganó: al otro no le alcanza con los que faltan. De ${ed.meta}, al llegar a ${Math.floor(ed.meta / 2) + 1}.` : 'Sin total, el número del ganador se pone amarillo al final.');
    // Cómo queda: la pregunta, los votos y el ganador en amarillo (con números de ejemplo).
    const pintarVista = async () => {
        const yo = ++turno;
        const total = ed.meta || 100, mitad = Math.floor(total / 2) + 1;
        const [a, b] = vista === 'gano' ? [Math.max(0, Math.round(total * 0.43)), mitad] : [Math.round(total * 0.17), Math.round(total * 0.28)];
        const votos = [...Array(a).fill(0), ...Array(b).fill(1)].map((cat, k) => ({ k, cat, momento: 2 + k * 0.01 }));
        const r = { ...rondaDe(ed, fotos), aciertos: votos, meta: total, enCurso: vista !== 'gano' };
        await prepararVersus(r);
        const lienzo = document.getElementById('versus-vista');
        if (yo === turno && lienzo) dibujarVersusVideo(lienzo.getContext('2d'), vista === 'pregunta' ? 0.1 : 1e7, r, r.aciertos, { fondo: false });
    };
    const ajustados = ajustadosDesdeJuego(); // si se vuelve de ajustar una foto en el taller
    pintar();
    (async () => {
        for (const j of ed.jugadores.filter((x) => x.taller && ajustados.includes(x.taller))) {
            const foto = await graficaDelTaller(j.taller).catch(() => null);
            if (foto) await guardarFoto(claveFoto(ed.id, j.id), foto, { fecha: Date.now() });
        }
        fotos = await fotosDe(ed.id);
        if (document.getElementById('versus-vista')) pintar();
    })();
    app.onclick = async (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        const d = b.dataset;
        if (d.vista) {
            vista = d.vista;
            for (const x of app.querySelectorAll('[data-vista]')) {
                x.classList.toggle('activo', x === b);
                x.setAttribute('aria-pressed', String(x === b));
            }
            return pintarVista();
        }
        if (d.ajustar !== undefined) {
            const j = ed.jugadores[Number(d.ajustar)];
            if (!jugadoresDelTaller().some((x) => x.id === j.taller)) {
                aviso = 'Esa gráfica ya no está en tu biblioteca del taller. Tocá «Cambiar» y elegí otra.';
                return pintar();
            }
            return ajustarDesdeJuego({ ids: [...new Set(ed.jugadores.map((x) => x.taller).filter(Boolean))], cual: j.taller, titulo: ed.nombre, volver: `#/versus/${ed.id}` });
        }
        if (d.invertir !== undefined) {
            // Cambian de lado con todo: su gráfica y sus votos.
            const [a, z] = ed.jugadores;
            ed.jugadores = [{ ...z, id: 'a' }, { ...a, id: 'b' }];
            ed.votos = ed.votos.map((v) => ({ ...v, e: v.e === 'a' ? 'b' : 'a' }));
            const antes = fotos;
            fotos = { ...(antes.b ? { a: antes.b } : {}), ...(antes.a ? { b: antes.a } : {}) };
            for (const [id] of LADOS) await (fotos[id] ? guardarFoto(claveFoto(ed.id, id), fotos[id], { fecha: Date.now() }) : borrarFoto(claveFoto(ed.id, id))).catch(() => {});
            guardarEdicion(ed);
            return pintar();
        }
        if (d.borrar !== undefined) {
            if (!confirm(`¿Borrar «${ed.nombre}»? Va a la papelera: lo podés recuperar durante ${DIAS_EN_PAPELERA} días. Las rondas que ya guardaste quedan.`)) return;
            for (const [id] of LADOS) await moverFoto(claveFoto(ed.id, id), `papelera:${claveFoto(ed.id, id)}`).catch(() => {});
            const item = aLaPapelera({ tipo: 'versus', nombre: ed.nombre, ed: edicionDe(ed.id) ?? ed });
            guardarEdiciones(ediciones().filter((x) => x.id !== ed.id));
            location.hash = '#/versus';
            avisarBorrado(`Se borró «${ed.nombre}»`, async () => {
                await recuperarItem(item.id);
                if (location.hash === '#/versus') pantallaLista(app);
            });
        }
    };
    app.oninput = (e) => {
        const t = e.target;
        if (t.id === 'versus-nombre') ed.nombre = t.value;
        else if (t.id === 'versus-titulo') ed.titulo = t.value;
        else if (t.id === 'versus-meta') {
            ed.meta = Math.max(0, Math.min(100000, Math.round(Number(t.value)) || 0));
            document.getElementById('versus-cuenta').textContent = notaMeta();
        } else if (t.dataset.jugador !== undefined) {
            ed.jugadores[Number(t.dataset.jugador)].nombre = t.value;
            if (ed.titulo === null) document.getElementById('versus-titulo').value = tituloDe(ed);
            const listos = ed.jugadores.every((j) => j.nombre.trim());
            document.getElementById('versus-elegir').classList.toggle('apagado', !listos);
            document.getElementById('versus-archivo').disabled = !listos;
            document.getElementById('versus-falta').hidden = listos;
        } else return;
        // El título igual al que sale solo vuelve a ser el automático: si cambia un nombre, lo sigue.
        if (ed.titulo !== null && ed.titulo.trim() && ed.titulo.trim().toUpperCase() === automatico(ed)) ed.titulo = null;
        guardarEdicion(ed);
        if (t.id !== 'versus-nombre') pintarVista();
    };
    const alElegir = (archivo) => {
        // Lo que se vota: los dos, con su gráfica (que no se guarda en la edición).
        ed.equipos = ed.jugadores.map((j) => ({ id: j.id, nombre: j.nombre.trim().toUpperCase(), src: fotos[j.id] ?? '' }));
        abrirMarcar(app, ed, archivo, motorDe(fotos));
    };
}

// ---------- La gráfica de uno ----------
let buscar = '';
// Una imagen subida: si ya es una gráfica sin fondo (el PNG de Canva o del taller), va tal cual; si es una foto común, se
// recorta en círculo sola.
async function graficaSubida(archivo) {
    const entera = await graficaDeArchivo(archivo);
    const im = new Image();
    im.src = entera;
    await im.decode();
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const c = cv.getContext('2d', { willReadFrequently: true });
    c.drawImage(im, 0, 0, 64, 64);
    const alfa = (x, y) => c.getImageData(x, y, 1, 1).data[3];
    // Una foto común llega opaca a sus bordes; en una gráfica en círculo, las cuatro esquinas del cuadrado son transparentes.
    const mitades = [alfa(32, 6), alfa(6, 32), alfa(57, 32), alfa(32, 57)].filter((a) => a > 200).length;
    const esquinas = [alfa(3, 3), alfa(60, 3), alfa(3, 60), alfa(60, 60)].filter((a) => a > 60).length;
    return !esquinas && mitades === 4 ? entera : circuloDeArchivo(archivo);
}
function pantallaGrafica(app, ed, k) {
    const j = ed.jugadores[k], volver = `#/versus/${ed.id}`;
    const biblioteca = jugadoresDelTaller().sort((a, b) => sinTildes(a.nombre).localeCompare(sinTildes(b.nombre)));
    const pasa = (x) => !buscar || sinTildes(x.nombre).includes(sinTildes(buscar));
    app.innerHTML = `
<section class="pagina formacion-pagina pyq-pagina-foto sumar-ancha">
  <div class="arriba"><a class="volver" href="${volver}">${flecha} ${esc(ed.nombre)}</a><p class="paso" style="margin:0">${ROTULO}</p></div>
  <h1 class="titulo">${esc(j.nombre || `El de la ${LADOS[k][1].toLowerCase()}`)}</h1>
  <p class="bajada">Tocá su gráfica de la biblioteca del taller, o subí una imagen: si ya es un círculo sin fondo va tal cual, y si es una foto se recorta sola.</p>
  <label class="boton gris">Subir una imagen<input type="file" accept="image/*" id="versus-subir" hidden></label>
  <p class="cat-bloque-nota" id="versus-estado" role="status"></p>
  ${biblioteca.length ? `<input type="search" class="pyq-buscar" id="versus-buscar" placeholder="Buscar un jugador" value="${esc(buscar)}">
  <div class="taller-grilla pyq-grilla">${biblioteca.map((x) => `<button type="button" class="taller-mini${x.id === j.taller ? ' elegido' : ''}" data-taller="${esc(x.id)}"${pasa(x) ? '' : ' hidden'}><canvas aria-hidden="true"></canvas><span>${esc(x.nombre)}</span></button>`).join('')}</div>`
        : '<p class="cat-bloque-nota">La biblioteca está vacía. Los jugadores que subas al <a href="#/taller">taller de gráficas</a> aparecen acá, con su aro.</p>'}
</section>`;
    for (const b of app.querySelectorAll('[data-taller]')) pintarMiniDelTaller(b.querySelector('canvas'), b.dataset.taller);
    const decir = (t, mal = false) => {
        const p = document.getElementById('versus-estado');
        if (p) {
            p.textContent = t;
            p.classList.toggle('error', mal);
        }
    };
    let ocupado = false;
    const poner = async (armar, taller, nombre) => {
        if (ocupado) return;
        ocupado = true;
        decir('Preparando la gráfica…');
        try {
            const foto = await armar();
            if (!foto) throw new Error('sin foto');
            await guardarFoto(claveFoto(ed.id, j.id), foto, { fecha: Date.now() });
        } catch {
            ocupado = false;
            return decir('No se pudo usar esa imagen. Probá con otra.', true);
        }
        if (taller) j.taller = taller;
        else delete j.taller;
        if (!j.nombre.trim() && nombre) j.nombre = nombre;
        guardarEdicion(ed);
        location.hash = volver;
    };
    app.onclick = (e) => {
        const b = e.target.closest('[data-taller]');
        if (!b) return;
        const x = biblioteca.find((y) => y.id === b.dataset.taller);
        // El nombre, si todavía no tiene: el apellido (la última palabra).
        poner(() => graficaDelTaller(x.id), x.id, String(x.nombre ?? '').trim().split(/\s+/).pop().toUpperCase());
    };
    app.oninput = (e) => {
        if (e.target.id !== 'versus-buscar') return;
        buscar = e.target.value;
        for (const b of app.querySelectorAll('[data-taller]')) b.hidden = !pasa(biblioteca.find((x) => x.id === b.dataset.taller) ?? { nombre: '' });
    };
    app.onchange = (e) => {
        const archivo = e.target.id === 'versus-subir' ? e.target.files?.[0] : null;
        if (archivo) poner(() => graficaSubida(archivo), null, '');
    };
}
