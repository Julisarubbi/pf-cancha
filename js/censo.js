// «Censo de hinchas» (PF, 21/12/2026): un video ya editado, con las respuestas de 100 personas una detrás de otra. Acá
// se marca qué equipo nombró cada una y sale la gráfica sin fondo, con los dos contadores (el dibujo y las cuentas, en
// js/censo-video.js). Es un formato solo para la edición: no se juega en la cancha.
//
// Cómo se marca: se carga el video y PF Cancha busca los cortes (js/cortes.js): cada corte, una persona. El video se
// frena al final de cada una hasta que se toca su equipo y sigue solo con la que viene. El voto va cuando la persona lo
// nombra: si se tocó mientras sonaba, en ese momento (menos lo que tarda el dedo); si ya estaba frenado, donde arranca
// la voz en la onda. También se puede marcar de corrido, sin que se frene.
// Teclado: 1 a 9 los equipos (en el orden en que se sumaron) · 0 de ninguno · una letra busca un equipo nuevo · ↑ ↓ la
// persona anterior o la siguiente · ← → un cuadro (con Mayús, 1 s) · Espacio · Enter repite a la persona · + otro en la
// misma toma · ⌫ saca lo marcado · ⌘Z y ⌘⇧Z.
//
// Direcciones: #/censo (los censos) · #/censo/<censo> (los datos y, con el video, la pantalla de marcar).
//
// Se guarda en este celular (pfc:censo:ediciones), con cada marca: [{ id, nombre, meta, porFila, max, equipos: [{ id,
// nombre, src, cruz? }], cortes: [segundos], votos: [{ t, e }] (e: el id del equipo), archivo, dur, fecha }]. El video
// no se guarda: para seguir otro día se vuelve a elegir. Un escudo subido va adentro (WebP de 300 px). Al terminar
// queda como ronda (juego 'censo').

import { prepararCenso, dibujarCensoVideo, votosCenso, ganaCenso, GANA, QUIETO, MIN_ENTRE } from './censo-video.js';
import { buscarCortes } from './cortes.js';
import { ESCUDOS_PF } from './escudos-pf.js';
import { picosV, barrasV, claroV, tc } from './cargar-video.js';
import { guardarRonda, conEncuadre, comprimirAudio, leerAudioDeArchivo } from './rondas.js';
import { botonDeVideo } from './elegir-video.js';
import { registrarEnPapelera, aLaPapelera, avisarBorrado, recuperarItem, DIAS_EN_PAPELERA } from './papelera.js';
import { htmlSinEdiciones } from './sin-ediciones.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const sinTildes = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const icono = (d, n = 20, g = 2.4) => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const flecha = icono('<path d="M19 12H5M11 6l-6 6 6 6"/>');
const seguir = icono('<path d="M9 6l6 6-6 6"/>');
const CRUZ = '<svg class="censo-cruz" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="#fff"/><circle cx="24" cy="24" r="20.5" fill="#E8112D"/><path d="M16 16l16 16M32 16L16 32" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/></svg>';
const COLORES = ['#6CB4EE', '#FFB020', '#19E065', '#FF7B86', '#C79BFF', '#FFD23F', '#4DD9C6', '#FF9BD2', '#B8D65A'];
const colorDe = (i) => COLORES[i % COLORES.length];

const TITULO = 'Censo de hinchas';
const ROTULO = 'CENSO DE HINCHAS';
const BAJADA = '¿De qué equipo sos? Cargás el video con todas las respuestas, PF Cancha cuenta a las personas solo y vos marcás el equipo que nombra cada una. Sale la gráfica con los escudos y sus votos, sin fondo, para ponerla arriba en CapCut.';

// ---------- Lo guardado ----------
const CLAVE = 'pfc:censo:ediciones';
const MARCAR = 'pfc:censo:marcar'; // { frena, velocidad }
const NINGUNO = { id: 'ninguno', nombre: 'De ninguno', src: '', cruz: true };
const MAX_EQUIPOS = 60, MAX_VOTOS = 1000;
const nuevoId = (letra) => `${letra}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const texto = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const entero = (v, min, max, si) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Math.max(min, Math.min(max, Math.round(Number(v)))) : si);
const srcValido = (s) => typeof s === 'string' && ((s.startsWith('escudos-pf/') && !s.includes('..') && s.length < 300) || /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(s));
const milesimas = (t) => Math.round(t * 1000) / 1000;
export function edicionLimpia(ed) {
    if (!ed || typeof ed.id !== 'string') return null;
    const vistos = new Set(['ninguno']);
    const equipos = (Array.isArray(ed.equipos) ? ed.equipos : [])
        .filter((e) => e && typeof e.id === 'string' && !vistos.has(e.id) && vistos.add(e.id))
        .slice(0, MAX_EQUIPOS)
        .map((e) => ({ id: e.id, nombre: texto(e.nombre, 40) || 'Equipo', src: srcValido(e.src) ? e.src : '' }));
    const segundos = (v) => (Array.isArray(v) ? v : []).filter((t) => Number.isFinite(t) && t >= 0).sort((a, b) => a - b);
    return {
        id: ed.id,
        nombre: texto(ed.nombre, 60) || TITULO,
        meta: entero(ed.meta, 0, 100000, 100),
        porFila: entero(ed.porFila, 3, 6, 4),
        max: entero(ed.max, 3, 24, 12),
        equipos,
        cortes: segundos(ed.cortes),
        votos: (Array.isArray(ed.votos) ? ed.votos : []).filter((v) => v && Number.isFinite(v.t) && v.t >= 0 && vistos.has(v.e)).slice(0, MAX_VOTOS).map((v) => ({ t: v.t, e: v.e })).sort((a, b) => a.t - b.t),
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

registrarEnPapelera('censo', {
    rotulo: () => TITULO,
    recuperar: async (it) => {
        const ed = edicionLimpia(it.ed);
        if (!ed) return 'No se pudo recuperar.';
        if (edicionDe(ed.id)) return 'Ya está en tus censos.';
        return guardarEdiciones([...ediciones(), ed]) ? '' : 'No hay lugar en este equipo.';
    },
    borrar: async () => {}
});

// La ronda para dibujar y para guardar: los equipos (con «de ninguno» al final) y cada voto con el suyo.
function rondaDe(ed) {
    const equipos = [...ed.equipos, NINGUNO];
    const cual = new Map(equipos.map((e, i) => [e.id, i]));
    const aciertos = ed.votos.map((v, k) => ({ k, cat: cual.get(v.e), toque: v.t, momento: v.t, movido: false }));
    return { juego: 'censo', edicion: ed.id, nombreEdicion: ed.nombre, equipos, meta: ed.meta, porFila: ed.porFila, max: ed.max, cortes: ed.cortes, aciertos, eventos: [] };
}

// En Rondas, «Traer lo que cambié en la edición»: los nombres y los escudos de cada equipo (por su id: el que ya no está
// queda como estaba), cuántos por fila, cuántos se ven y a cuántas personas se llega. Los votos no se tocan. null: ese
// censo ya no está.
export async function aspectoDeCenso(r) {
    const ed = edicionDe(r.edicion);
    if (!ed) return null;
    const suyo = new Map(ed.equipos.map((e) => [e.id, e]));
    return {
        equipos: (r.equipos ?? []).map((e) => (suyo.has(e.id) ? { ...e, nombre: suyo.get(e.id).nombre, src: suyo.get(e.id).src || e.src } : e)),
        meta: ed.meta, porFila: ed.porFila, max: ed.max
    };
}

// Un censo de mentira para la vista previa: los equipos elegidos (o los cinco grandes) y «de ninguno», de más a menos
// votos, hasta llenar los lugares.
function ejemploDe(ed) {
    const equipos = ed.equipos.length ? ed.equipos : ['RIVER', 'BOCA JUNIORS', 'RACING CLUB', 'INDEPENDIENTE', 'SAN LORENZO'].map((nombre) => ({ id: `ej-${nombre}`, nombre, src: srcDe('Argentina', nombre) }));
    const ids = [...equipos.slice(0, 3), NINGUNO, ...equipos.slice(3)].slice(0, ed.max).map((e) => e.id);
    const votos = ids.flatMap((e, i) => Array.from({ length: Math.max(1, Math.round(14 / (i + 1))) }, () => e)).map((e, k) => ({ t: k + 0.5, e }));
    return { equipos, votos, cortes: votos.map((_, k) => k) };
}

// ---------- Los escudos ----------
const srcDe = (carpeta, nombre) => encodeURI(`escudos-pf/${carpeta}/${nombre}.webp`);
const TODOS = Object.entries(ESCUDOS_PF).flatMap(([carpeta, nombres]) => nombres.map((nombre) => ({ carpeta, nombre, src: srcDe(carpeta, nombre), clave: sinTildes(nombre) })));
// Los que van con lo escrito: primero los que empiezan así, y los argentinos antes.
function buscarEscudos(q, cuantos = 12) {
    const s = sinTildes(q);
    if (!s) return [];
    const puntos = (e) => (e.clave.startsWith(s) ? 0 : e.clave.split(/[\s(.]+/).some((w) => w.startsWith(s)) ? 1 : 2) * 2 + (e.carpeta === 'Argentina' ? 0 : 1);
    return TODOS.filter((e) => e.clave.includes(s) || sinTildes(e.carpeta) === s).sort((a, b) => puntos(a) - puntos(b) || a.clave.localeCompare(b.clave)).slice(0, cuantos);
}
function escudoDeArchivo(archivo, lado = 300) {
    return new Promise((ok, mal) => {
        const url = URL.createObjectURL(archivo);
        const im = new Image();
        im.onload = () => {
            const cv = document.createElement('canvas');
            cv.width = cv.height = lado;
            const s = lado / Math.max(im.naturalWidth, im.naturalHeight);
            const c = cv.getContext('2d');
            c.imageSmoothingQuality = 'high';
            c.drawImage(im, (lado - im.naturalWidth * s) / 2, (lado - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s);
            URL.revokeObjectURL(url);
            ok(cv.toDataURL('image/webp', 0.9));
        };
        im.onerror = () => {
            URL.revokeObjectURL(url);
            mal(new Error('imagen'));
        };
        im.src = url;
    });
}
const htmlEscudo = (e) => (e.cruz ? CRUZ : e.src ? `<img src="${esc(e.src)}" alt="">` : `<i>${esc(e.nombre.slice(0, 1).toUpperCase())}</i>`);
const htmlResultados = (q) => {
    const r = buscarEscudos(q);
    return `${r.map((e, i) => `<button type="button" class="censo-resultado${i ? '' : ' primero'}" data-sumar="${esc(e.src)}" data-nombre="${esc(e.nombre)}"><img src="${esc(e.src)}" alt="" loading="lazy"><span>${esc(e.nombre)}<small>${esc(e.carpeta)}</small></span></button>`).join('')}${q.trim() ? `<label class="censo-resultado censo-subir"><span>${r.length ? '¿No está? ' : 'No está. '}Subir el escudo<small>PNG sin fondo</small></span><input type="file" accept="image/*" data-subir-escudo hidden></label>` : ''}`;
};

// ---------- Los censos ----------
export function pantallaCenso(app, partes) {
    salirDeCenso();
    app.onchange = app.oninput = app.onclick = app.onkeydown = null;
    if (!partes[1]) return pantallaLista(app);
    const ed = edicionDe(decodeURIComponent(partes[1]));
    if (!ed) return (location.hash = '#/censo');
    return pantallaDatos(app, ed);
}
function pantallaLista(app) {
    const lista = ediciones().sort((a, b) => b.fecha - a.fecha);
    app.innerHTML = `
<section class="pagina formacion-pagina lista-ancha">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="paso" style="margin:0">${ROTULO}</p></div>
  <h1 class="titulo">${TITULO}</h1>
  <p class="bajada">${esc(BAJADA)}</p>
  <div class="formacion-lista">${lista.map((ed) => {
      const primeros = votosCenso(rondaDe(ed)).slice(0, 3).map(([q]) => [...ed.equipos, NINGUNO][q]);
      const caras = primeros.length ? primeros : ed.equipos.slice(0, 3);
      return `<a class="formacion-club pyq-tarjeta" href="#/censo/${ed.id}"><span class="censo-caras">${caras.map(htmlEscudo).join('')}</span><span><b>${esc(ed.nombre)}</b><small>${ed.votos.length ? `${ed.votos.length}${ed.meta ? ` de ${ed.meta}` : ''} respuestas` : 'Sin marcar'}</small></span>${seguir}</a>`;
  }).join('') || htmlSinEdiciones('censo', 'Todavía no hiciste ningún censo.')}</div>
  <button class="boton pyq-nueva" data-nuevo>+ Nuevo censo</button>
</section>`;
    app.onclick = (e) => {
        if (!e.target.closest('[data-nuevo]')) return;
        // Los equipos del último censo, sin sus votos: suelen ser los mismos.
        const ed = edicionLimpia({ id: nuevoId('n'), nombre: TITULO, fecha: Date.now(), equipos: lista[0]?.equipos, porFila: lista[0]?.porFila, max: lista[0]?.max });
        if (guardarEdiciones([...ediciones(), ed])) location.hash = `#/censo/${ed.id}`;
    };
}

// ---------- Los datos, antes de cargar el video ----------
function pantallaDatos(app, ed) {
    let q = '';
    const pintar = () => {
        const n = ed.votos.length;
        app.innerHTML = `
<section class="pagina formacion-pagina pyq-pagina edicion-ancha censo-datos">
  <div class="arriba"><a class="volver" href="#/censo">${flecha} ${TITULO}</a><p class="paso" style="margin:0">${ROTULO}</p></div>
  <div class="duelos-cuerpo equipos-antes">
  <label class="cat-campo pyq-nombre duelos-nom"><span>Nombre del censo</span><input type="text" id="censo-nombre" value="${esc(ed.nombre)}" maxlength="60"></label>
  <div class="cat-bloques duelos-uno">
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>1</span>El video</h2></div>
      <p class="cat-bloque-nota">${n ? `Ya marcaste ${n} ${n === 1 ? 'respuesta' : 'respuestas'}. Volvé a elegir el mismo video${ed.archivo ? ` («${esc(ed.archivo)}»)` : ''} y seguís donde quedaste.` : 'El que exportás de CapCut con todas las respuestas juntas, sin gráficas. PF Cancha lo mira y encuentra a cada persona por los cortes.'}</p>
      <label class="boton">${n ? 'Elegir el video y seguir' : 'Elegir el video'}<input type="file" id="censo-archivo" accept="video/*" hidden></label>
    </section>
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>2</span>Los equipos</h2></div>
      <p class="cat-bloque-nota">Si querés, poné antes los que más van a salir: quedan en las teclas 1 a 9, en este orden. Los demás los sumás mientras marcás, escribiendo su nombre.</p>
      <div class="censo-equipos">${ed.equipos.map((e, i) => `<span class="censo-equipo">${i < 9 ? `<kbd>${i + 1}</kbd>` : ''}${htmlEscudo(e)}<b>${esc(e.nombre)}</b>${i ? `<button type="button" data-antes="${i}" aria-label="${esc(e.nombre)}, más adelante">←</button>` : ''}<button type="button" data-sacar="${i}" aria-label="Sacar ${esc(e.nombre)}">×</button></span>`).join('')}<span class="censo-equipo fijo"><kbd>0</kbd>${CRUZ}<b>De ninguno</b></span></div>
      <input type="search" class="pyq-buscar" id="censo-buscar" placeholder="Sumar un equipo" value="${esc(q)}" autocomplete="off">
      <div class="censo-resultados" id="censo-resultados">${htmlResultados(q)}</div>
    </section>
  </div>
  <div class="duelos-ve">
    <p class="censo-vista-nota" id="censo-vista-nota"></p>
    <canvas class="censo-vista" id="censo-vista" width="1080" height="860" aria-label="Cómo queda la gráfica"></canvas>
  </div>
  <div class="cat-bloques duelos-otros">
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>3</span>La gráfica</h2></div>
      <div class="censo-numeros">
        <label><span>Personas</span><input type="number" inputmode="numeric" id="censo-meta" min="0" max="100000" value="${ed.meta || ''}" placeholder="Sin total"></label>
        <label><span>Escudos por fila</span><select id="censo-fila">${[3, 4, 5, 6].map((x) => `<option${x === ed.porFila ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
        <label><span>Escudos en total</span><input type="number" inputmode="numeric" id="censo-max" min="3" max="24" value="${ed.max}"></label>
      </div>
      <p class="cat-bloque-nota">Con los ${ed.max} lugares llenos, un equipo nuevo reemplaza al último que tenga un solo voto, de derecha a izquierda. Los que tienen dos o más quedan fijos.</p>
    </section>
    <section class="cat-bloque"><button class="ronda-texto" data-borrar>Borrar este censo</button></section>
  </div>
  </div>
</section>`;
        botonDeVideo(document.getElementById('censo-archivo'), n ? ed.archivo : '', (archivo) => abrirMarcar(app, ed, archivo));
        pintarVista();
    };
    // Cómo queda la gráfica: con lo que ya se marcó o, si todavía no hay nada, un ejemplo con los equipos elegidos.
    let turno = 0;
    const pintarVista = async () => {
        const yo = ++turno;
        let r = rondaDe(ed);
        const hay = r.aciertos.length > 0;
        if (!hay) r = rondaDe({ ...ed, ...ejemploDe(ed) });
        const nota = document.getElementById('censo-vista-nota');
        if (nota) nota.textContent = hay ? 'Así va quedando, con lo que ya marcaste' : 'Así se va a ver (los votos son de ejemplo)';
        await prepararCenso(r);
        const lienzo = document.getElementById('censo-vista');
        if (yo !== turno || !lienzo) return;
        dibujarCensoVideo(lienzo.getContext('2d'), 1e7, r, r.aciertos, { fondo: false });
    };
    pintar();
    const sumar = (nombre, src) => {
        if (ed.equipos.length < MAX_EQUIPOS && !ed.equipos.some((e) => e.src === src)) ed.equipos.push({ id: nuevoId('e'), nombre, src });
        guardarEdicion(ed);
        q = '';
        pintar();
        document.getElementById('censo-buscar')?.focus();
    };
    app.onclick = async (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        const d = b.dataset;
        if (d.sumar) return sumar(d.nombre, d.sumar);
        if (d.antes) {
            const i = Number(d.antes);
            [ed.equipos[i - 1], ed.equipos[i]] = [ed.equipos[i], ed.equipos[i - 1]];
        } else if (d.sacar) {
            const eq = ed.equipos[Number(d.sacar)];
            const n = ed.votos.filter((v) => v.e === eq.id).length;
            if (n && !confirm(`${eq.nombre} tiene ${n} ${n === 1 ? 'voto marcado' : 'votos marcados'}. Si lo sacás, se borran.`)) return;
            ed.equipos = ed.equipos.filter((x) => x !== eq);
            ed.votos = ed.votos.filter((v) => v.e !== eq.id);
        } else if (d.borrar !== undefined) {
            if (!confirm(`¿Borrar «${ed.nombre}»? Va a la papelera: lo podés recuperar durante ${DIAS_EN_PAPELERA} días. Las rondas que ya guardaste quedan.`)) return;
            const item = aLaPapelera({ tipo: 'censo', nombre: ed.nombre, ed });
            guardarEdiciones(ediciones().filter((x) => x.id !== ed.id));
            location.hash = '#/censo';
            return avisarBorrado(`Se borró «${ed.nombre}»`, async () => {
                await recuperarItem(item.id);
                if (location.hash === '#/censo') pantallaLista(app);
            });
        } else return;
        guardarEdicion(ed);
        pintar();
    };
    app.oninput = (e) => {
        const t = e.target;
        if (t.id === 'censo-buscar') {
            q = t.value;
            document.getElementById('censo-resultados').innerHTML = htmlResultados(q);
            return;
        }
        if (t.id === 'censo-nombre') ed.nombre = t.value;
        else if (t.id === 'censo-meta') ed.meta = entero(t.value, 0, 100000, 0);
        else if (t.id === 'censo-fila') ed.porFila = entero(t.value, 3, 6, 4);
        else if (t.id === 'censo-max') ed.max = entero(t.value, 3, 24, 12);
        else return;
        guardarEdicion(ed);
        if (t.id !== 'censo-nombre') pintarVista();
    };
    app.onkeydown = (e) => {
        if (e.key !== 'Enter' || e.target.id !== 'censo-buscar') return;
        e.preventDefault();
        app.querySelector('[data-sumar]')?.click();
    };
    app.onchange = async (e) => {
        if (e.target.dataset.subirEscudo !== undefined && e.target.files?.[0]) {
            try {
                sumar(q.trim() || 'Equipo', await escudoDeArchivo(e.target.files[0]));
            } catch {
                alert('No se pudo usar esa imagen. Probá con otra.');
            }
        }
    };
}

// ---------- Marcar sobre el video ----------
// La pantalla es la misma para los formatos que cuentan personas sobre un video ya cortado (este y «Versus»,
// js/versus.js); lo propio de cada uno lo dice su motor:
//   { rotulo, prefijo (el id de la ronda), nombre, ninguno (la cruz roja en el 0), busca (sumar otro escribiendo), textos,
//     guardar(ed), rondaDe(ed), preparar(r), dibujar(c, t, r, marcas, opciones), gana(r), volver(app, ed) }
// `ed` trae equipos [{ id, nombre, src }] (los que se votan), cortes, votos, meta, archivo y dur.
const MOTOR_CENSO = {
    rotulo: ROTULO,
    prefijo: 'censo',
    nombre: TITULO,
    ninguno: true,
    busca: true,
    textos: { pregunta: '¿De qué equipo es?', toca: 'Tocá su equipo', cuando: 'Tocá su equipo cuando lo nombre', mal: 'Si quedó mal, tocá el equipo correcto', teclas: '<kbd>1</kbd> a <kbd>9</kbd> los equipos · <kbd>0</kbd> de ninguno · una letra busca otro equipo', marca: 'cuándo nombró a su equipo' },
    guardar: (ed) => guardarEdicion(ed),
    rondaDe,
    preparar: prepararCenso,
    dibujar: dibujarCensoVideo,
    gana: ganaCenso,
    volver: (app, ed) => pantallaDatos(app, edicionDe(ed.id) ?? ed)
};
let cs = null;
const DEDO = 0.18; // lo que tarda el dedo desde que se escucha el equipo (segundos de verdad)
const ANTES_DEL_CORTE = 0.04;
const VENTANAS = [2, 4, 8, 16, 32];
export function salirDeCenso() {
    if (!cs) return;
    cs.cerrado = true;
    cancelAnimationFrame(cs.cuadro);
    clearTimeout(cs.relojAviso);
    removeEventListener('keydown', teclas);
    cs.video?.pause();
    cs.video?.removeAttribute('src');
    URL.revokeObjectURL(cs.url);
    cs = null;
}
const ajustesMarcar = () => {
    try {
        const v = JSON.parse(localStorage.getItem(MARCAR)) ?? {};
        return { frena: v.frena !== false, velocidad: [0.5, 0.75, 1].includes(v.velocidad) ? v.velocidad : 1 };
    } catch {
        return { frena: true, velocidad: 1 };
    }
};
export function abrirMarcar(app, ed, archivo, motor = MOTOR_CENSO) {
    salirDeCenso();
    const yo = (cs = { app, ed, motor, archivo, url: URL.createObjectURL(archivo), video: null, audio: null, picos: null, voz: null, buscando: -1, leyendo: true, error: '', aviso: '', ventana: 8, toma: -1, hechas: new Set(), sumar: false, revisa: false, espera: false, historia: [], paso: 0, q: '', tBusca: null, ...ajustesMarcar() });
    cs.historia = [foto()];
    pintarMarcar();
    addEventListener('keydown', teclas);
    leerAudioDeArchivo(archivo).then((audio) => {
        if (cs !== yo) return;
        cs.audio = audio;
        cs.picos = { lejos: picosV(audio, 0.02), cerca: picosV(audio, 1 / 240) };
        cs.voz = picosV(audio, 0.01).valores;
    }).catch(async () => {
        // Sin sonido se puede marcar igual: los cortes salen de la imagen. La ronda se guarda en silencio.
        for (let k = 0; k < 100 && cs === yo && !(cs.video?.duration > 0); k++) await new Promise((ok) => setTimeout(ok, 100));
        if (cs !== yo) return;
        if (!(cs.video?.duration > 0)) {
            cs.error = 'No se pudo abrir este video: probá con una copia exportada desde CapCut en H.264.';
            return;
        }
        cs.audio = { frecuencia: 24000, muestras: new Float32Array(Math.ceil(cs.video.duration * 24000)) };
        cs.picos = { lejos: picosV(cs.audio, 0.02), cerca: picosV(cs.audio, 1 / 240) };
        cs.aviso = 'Este video no tiene sonido, o no se pudo leer. Se puede marcar igual.';
    }).finally(() => {
        if (cs !== yo) return;
        cs.leyendo = false;
        pintarEstado();
        pintarPanel();
    });
}
const ahora = () => cs.video?.currentTime ?? 0;
const duracion = () => cs.video?.duration || cs.ed.dur || 1;
// Las tomas: de un corte al siguiente (-1, antes del primero).
const tomaEn = (t) => {
    let k = -1;
    while (k + 1 < cs.ed.cortes.length && cs.ed.cortes[k + 1] <= t + 0.012) k++;
    return k;
};
const inicioToma = (k) => (k < 0 ? 0 : cs.ed.cortes[k]);
const finToma = (k) => cs.ed.cortes[k + 1] ?? duracion();
const votosDe = (k) => {
    const a = k < 0 ? 0 : inicioToma(k) - 0.012, b = finToma(k) - (k + 1 < cs.ed.cortes.length ? 0.012 : -1);
    return cs.ed.votos.filter((v) => v.t >= a && v.t < b);
};
const equipoDe = (id) => (id === 'ninguno' && cs.motor.ninguno ? NINGUNO : cs.ed.equipos.find((e) => e.id === id));

// Dónde arranca la voz de la respuesta en una toma: la última vez que el sonido se levanta con fuerza después de un
// silencio (si el que pregunta se escucha antes, no cuenta).
function vozEn(a, b) {
    const v = cs.voz;
    const medio = a + (b - a) * 0.35;
    if (!v) return medio;
    const i0 = Math.max(0, Math.floor((a + 0.03) * 100)), i1 = Math.min(v.length, Math.floor(b * 100));
    let tope = 0;
    for (let i = i0; i < i1; i++) tope = Math.max(tope, v[i]);
    if (tope < 0.04) return medio;
    const golpes = [];
    let callado = 99;
    for (let i = i0; i < i1; i++) {
        if (v[i] > tope * 0.35) {
            if (callado >= 12) golpes.push({ i, alto: 0 });
            golpes.at(-1).alto = Math.max(golpes.at(-1).alto, v[i]);
            callado = 0;
        } else callado++;
    }
    const g = golpes.filter((x) => x.alto > tope * 0.6).at(-1);
    return g ? Math.max(a, g.i / 100) : medio;
}

// ---------- Los cambios ----------
const foto = () => JSON.stringify({ cortes: cs.ed.cortes, votos: cs.ed.votos, ...(cs.motor.busca ? { equipos: cs.ed.equipos } : {}) });
function cambio() {
    const f = foto();
    if (cs.historia[cs.paso] !== f) {
        cs.historia = [...cs.historia.slice(0, cs.paso + 1), f].slice(-200);
        cs.paso = cs.historia.length - 1;
    }
    cs.motor.guardar(cs.ed);
    pintarPanel();
}
function volverA(paso) {
    if (paso < 0 || paso >= cs.historia.length) return;
    cs.paso = paso;
    Object.assign(cs.ed, JSON.parse(cs.historia[paso]));
    cs.motor.guardar(cs.ed);
    pintarPanel();
}
function avisar(t) {
    cs.aviso = t;
    pintarEstado();
    clearTimeout(cs.relojAviso);
    cs.relojAviso = setTimeout(() => {
        if (!cs) return;
        cs.aviso = '';
        pintarEstado();
    }, 3500);
}
// El equipo `e` en la toma `k`, en el segundo t: si ya había uno de antes, lo cambia; si no (o con «Otro acá»), se suma.
function ponerVoto(e, k, t) {
    const ya = votosDe(k);
    if (ya.length && !cs.sumar && !cs.hechas.has(k)) {
        const v = ya.reduce((m, x) => (Math.abs(x.t - t) < Math.abs(m.t - t) ? x : m));
        v.e = e;
    } else {
        const a = inicioToma(k), b = finToma(k);
        t = Math.max(a, Math.min(b - 0.03, t));
        // Dos votos no pueden caer juntos: el nuevo va después.
        for (const v of cs.ed.votos) if (Math.abs(v.t - t) < MIN_ENTRE) t = v.t + MIN_ENTRE;
        cs.ed.votos.push({ t: milesimas(t), e });
        cs.ed.votos.sort((x, y) => x.t - y.t);
    }
    cs.hechas.add(k);
    cs.sumar = false;
}
// Se tocó un equipo. `cuando`: el momento del toque (con el buscador, cuando se empezó a escribir).
function votar(e, cuando = null) {
    if (!cs.video || cs.buscando >= 0) return;
    if (!equipoDe(e)) return;
    const c = cuando ?? { t: ahora(), sonando: !cs.video.paused };
    let k = tomaEn(c.t);
    if (c.sonando) {
        const t = c.t - DEDO * cs.velocidad;
        // Tocado apenas empezó la toma, y la anterior quedó sin equipo: era para la anterior.
        if (tomaEn(t) < k && !votosDe(k - 1).length) k -= 1;
        ponerVoto(e, k, Math.max(t, inicioToma(k) + 0.02));
        cambio();
        if (cs.video.paused) cs.video.play().catch(() => {});
        return;
    }
    const quedarse = cs.sumar;
    const ya = votosDe(k);
    ponerVoto(e, k, quedarse && ya.length ? Math.max(ya.at(-1).t + 0.25, c.t) : cs.espera || !cs.voz ? vozEn(inicioToma(k), finToma(k)) : c.t);
    cambio();
    // Frenado al final de la persona: sigue con la que viene.
    if (cs.espera || cuando) irAToma(k + 1);
}
function irAToma(k, { revisa = false } = {}) {
    if (!cs?.video) return;
    if (k >= cs.ed.cortes.length) {
        if (!votosDe(cs.ed.cortes.length - 1).length) return;
        cs.espera = false;
        return avisar('Es la última persona del video.');
    }
    k = Math.max(cs.ed.cortes.length ? 0 : -1, k);
    cs.espera = false;
    cs.sumar = false;
    cs.hechas.delete(k);
    cs.toma = k;
    cs.revisa = revisa;
    cs.video.currentTime = inicioToma(k) + 0.015;
    cs.video.play().catch(() => {});
    pintarPanel();
}
// La próxima persona sin equipo (desde la que se está viendo).
function irASinMarcar() {
    const n = cs.ed.cortes.length;
    const desde = Math.max(0, tomaEn(ahora()) + 1);
    for (let i = 0; i < n; i++) {
        const k = (desde + i) % n;
        if (!votosDe(k).length) return irAToma(k);
    }
    avisar('Ya están todas marcadas.');
}
function sacarVoto() {
    const ya = votosDe(tomaEn(ahora()));
    if (!ya.length) return volverA(cs.paso - 1);
    const v = ya.reduce((m, x) => (Math.abs(x.t - ahora()) < Math.abs(m.t - ahora()) ? x : m));
    cs.ed.votos = cs.ed.votos.filter((x) => x !== v);
    cambio();
}
function ponerCorte() {
    const t = milesimas(ahora());
    const cerca = cs.ed.cortes.find((x) => Math.abs(x - t) < 0.08);
    if (cerca !== undefined) return avisar('Ya hay un corte acá.');
    cs.ed.cortes = [...cs.ed.cortes, t].sort((a, b) => a - b);
    cambio();
}
function sacarCorte() {
    const k = tomaEn(ahora());
    if (k < 0) return avisar('Antes de esta toma no hay ningún corte.');
    cs.ed.cortes = cs.ed.cortes.filter((_, i) => i !== k);
    cs.toma = tomaEn(ahora());
    cambio();
}
// Los equipos con más votos, a las teclas 1 a 9.
function ordenarTeclas() {
    const n = new Map();
    for (const v of cs.ed.votos) n.set(v.e, (n.get(v.e) ?? 0) + 1);
    cs.ed.equipos = cs.ed.equipos.map((e, i) => [e, i]).sort((a, b) => (n.get(b[0].id) ?? 0) - (n.get(a[0].id) ?? 0) || a[1] - b[1]).map(([e]) => e);
    cambio();
}
async function buscarPersonas() {
    const yo = cs;
    if (!cs.video || cs.buscando >= 0) return;
    if (cs.ed.votos.length && !confirm('¿Buscar de nuevo a las personas? Lo que marcaste queda; se rehacen los cortes.')) return;
    cs.buscando = 0;
    cs.video.playbackRate = 1;
    pintarPanel();
    const cortes = await buscarCortes(cs.video, {
        seguir: () => cs === yo,
        alAvanzar: (x) => {
            if (cs !== yo) return;
            const p = Math.round(x * 100);
            if (p === cs.buscando) return;
            cs.buscando = p;
            const b = document.getElementById('censo-avance');
            if (b) b.style.width = `${p}%`;
        }
    });
    if (cs !== yo) return;
    cs.buscando = -1;
    if (!cortes) {
        pintarPanel();
        return avisar('No se pudo mirar el video. Tocá «Buscar de nuevo».');
    }
    cs.ed.cortes = cortes;
    cs.ed.archivo = cs.archivo.name;
    cs.ed.dur = cs.video.duration;
    cs.toma = -1;
    cambio();
    if (!cortes.length) avisar('No encontré cortes: marcá a cada persona de corrido, o sumá los cortes a mano.');
}

// ---------- Guardar ----------
async function guardarYAjustar() {
    const { ed, audio, archivo } = cs;
    if (!ed.votos.length || !audio) return;
    cs.video.pause();
    const { motor } = cs;
    const r = motor.rondaDe(ed);
    const fin = milesimas(ed.votos.at(-1).t + GANA + QUIETO);
    const { frecuencia, muestras } = audio;
    const sonido = comprimirAudio({ muestras: muestras.subarray(0, Math.min(muestras.length, Math.round((fin + 1) * frecuencia))), frecuencia, desde: 0 });
    const fecha = Date.now();
    const boton = document.getElementById('censo-guardar');
    boton.disabled = true;
    boton.textContent = 'GUARDANDO…';
    try {
        const ronda = { ...r, id: `${motor.prefijo}-${fecha}`, fecha, pista: null, nombre: ed.nombre || motor.nombre, origen: 'video', archivo: archivo.name, fin, video: false };
        await guardarRonda(conEncuadre(ronda), sonido);
        salirDeCenso();
        location.hash = `#/rondas/${encodeURIComponent(ronda.id)}`;
    } catch {
        if (!cs) return;
        pintarPanel();
        avisar('No se pudo guardar la ronda en este navegador (¿falta lugar?).');
    }
}

// ---------- El teclado ----------
function teclas(e) {
    if (!cs || cs.buscando >= 0) return;
    const enCampo = e.target.closest?.('input, select, textarea');
    if (enCampo) {
        if (e.target.id !== 'censo-otro') return;
        if (e.key === 'Escape') {
            e.preventDefault();
            cerrarBuscador();
        } else if (e.key === 'Enter') {
            e.preventDefault();
            document.querySelector('#censo-otros [data-sumar]')?.click();
        }
        return;
    }
    if (e.metaKey || e.ctrlKey) {
        if (e.key.toLowerCase() === 'z') {
            e.preventDefault();
            volverA(cs.paso + (e.shiftKey ? 1 : -1));
        } else if (['+', '=', '-', '_'].includes(e.key)) {
            e.preventDefault();
            acercar(e.key === '-' || e.key === '_' ? 1 : -1);
        }
        return;
    }
    if (e.altKey) return;
    const k = e.key;
    if (k === '0' && cs.motor.ninguno) votar('ninguno');
    else if (/^[1-9]$/.test(k)) {
        const eq = cs.ed.equipos[Number(k) - 1];
        if (eq) {
            tocar(eq.id);
            votar(eq.id);
        }
    } else if (k === ' ') alternar();
    else if (k === 'ArrowUp') irAToma(tomaEn(ahora()) - 1, { revisa: true });
    else if (k === 'ArrowDown') irAToma(tomaEn(ahora()) + 1);
    else if (k === 'Enter') irAToma(tomaEn(ahora()), { revisa: true });
    else if (k === 'ArrowLeft' || k === 'ArrowRight') saltar((e.shiftKey ? 1 : 1 / 60) * (k === 'ArrowLeft' ? -1 : 1));
    else if (k === '+') otroAca();
    else if (k === 'Backspace' || k === 'Delete') sacarVoto();
    else if (cs.motor.busca && /^\p{L}$/u.test(k)) abrirBuscador(k);
    else return;
    e.preventDefault();
}
function otroAca() {
    cs.video.pause();
    cs.sumar = !cs.sumar;
    pintarPanel();
}
function tocar(id) {
    const b = document.querySelector(`[data-voto="${CSS.escape(id)}"]`);
    if (!b) return;
    b.classList.remove('toco');
    void b.offsetWidth;
    b.classList.add('toco');
}
// Escribir una letra (o tocar el campo) busca un equipo que todavía no está. El momento es el de esa primera letra.
function abrirBuscador(letra = '') {
    const campo = document.getElementById('censo-otro');
    if (!campo) return;
    if (!cs.tBusca) cs.tBusca = { t: ahora(), sonando: !cs.video.paused };
    cs.video.pause();
    campo.focus();
    if (letra) {
        campo.value = cs.q = letra;
        pintarOtros();
    }
}
function cerrarBuscador() {
    cs.q = '';
    cs.tBusca = null;
    const campo = document.getElementById('censo-otro');
    if (campo) {
        campo.value = '';
        campo.blur();
    }
    pintarOtros();
}
function sumarYVotar(nombre, src) {
    let eq = cs.ed.equipos.find((e) => e.src === src);
    if (!eq) {
        if (cs.ed.equipos.length >= MAX_EQUIPOS) return avisar(`Entran ${MAX_EQUIPOS} equipos como mucho.`);
        eq = { id: nuevoId('e'), nombre, src };
        cs.ed.equipos.push(eq);
        cs.motor.preparar(cs.motor.rondaDe(cs.ed)).then(() => cs && (cs.dibujado = ''));
    }
    const cuando = cs.tBusca;
    cerrarBuscador();
    votar(eq.id, cuando);
}
function alternar() {
    if (!cs.video.paused) return cs.video.pause();
    if (cs.espera) return irAToma(cs.toma, { revisa: true });
    cs.video.play().catch(() => {});
}
function saltar(d) {
    cs.video.pause();
    cs.espera = false;
    cs.video.currentTime = Math.max(0, Math.min(duracion(), ahora() + d));
}
function acercar(paso) {
    cs.ventana = VENTANAS[Math.max(0, Math.min(VENTANAS.length - 1, VENTANAS.indexOf(cs.ventana) + paso))];
}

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
function pintarEstado() {
    const p = document.getElementById('censo-estado');
    if (!p || !cs) return;
    const t = cs.aviso || cs.error ? `<span class="rojo">${esc(cs.aviso || cs.error)}</span>` : cs.leyendo ? 'Leyendo el sonido del video…' : '';
    p.innerHTML = t;
    p.hidden = !t;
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
function pintarOtros() {
    const o = document.getElementById('censo-otros');
    if (o) o.innerHTML = htmlResultados(cs.q);
    document.getElementById('censo-votar')?.classList.toggle('buscando', !!cs.q.trim());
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
