// «Pan y queso» (PF, 21/12/2026): dos equipos y, puesto por puesto, el hincha elige con cuál de los dos se queda; el
// elegido vuela a su lugar en la cancha y al final queda el once que armó. El dibujo, en js/panyqueso-video.js.
//
// Direcciones: #/panyqueso (las ediciones) · #/panyqueso/<edición> (los equipos, la formación y los duelos, con la
// vista previa) · #/panyqueso/<edición>/foto/<puesto>/<a|b> (la foto de un jugador: de la biblioteca del taller de
// gráficas o subida) · #/panyqueso/<edición>/jugar (el juego, con el celular acostado) · #/panyqueso/<edición>/video
// (cargar un video ya grabado: js/cargar-video.js, con el equipo que eligió en cada duelo).
//
// Se guarda en este celular: las ediciones en localStorage (pfc:panyqueso:ediciones: [{ id, nombre, formacion, pares,
// equipos: [{ nombre, anio, bandera | escudo, color }], duelos: [{ a: { nombre }, b: { nombre } }], fecha }]; los
// duelos son 11 siempre, uno por puesto en el orden de la formación, y con fútbol 7 se usan los 7 primeros) y la foto
// de cada jugador, ya recortada en su círculo, en el almacén de fotos (panyqueso:<edición>:<puesto>:<a|b>). Cada
// hincha queda como ronda (juego 'panyqueso'), con los equipos, los duelos y las fotos de ese momento.

import { FORMACIONES_PYQ, nombreDelLugar, puestoCorto, prepararPanYQueso, dibujarPanYQuesoCancha, tiemposDuelos, inicioDuelos, ELIGE_MIN, SIGUE } from './panyqueso-video.js';
import { BANDERAS } from './banderas.js';
import { ESCUDOS_PF } from './escudos-pf.js';
import { coloresDeEscudo } from './juntos-video.js';
import { jugadoresDelTaller, pintarMiniDelTaller, circuloDelTaller, circuloDeArchivo } from './taller.js';
import { mostrarMarca } from './marca.js';
import { htmlFichas, fichaSonidos, fichaMicrofono, abrirAjusteComun } from './ajustes.js';
import { sonar, deshacerSonido, empezarPista, anotarResultado, pistaActual, archivoDePista, inicioDePista, puedeCompartir, soloEnviar, compartirArchivo, bajarArchivo } from './sonidos.js';
import { htmlIndicador, conMicrofono, prenderMicrofono, apagarMicrofono, empezarRondaMicrofono, terminarRondaMicrofono, audioEntre, ADELANTO } from './limpio.js';
import { guardarRonda, comprimirAudio, nombreNuevo, guardarFoto, borrarFoto, moverFoto, fotosQueEmpiezan } from './rondas.js';
import { registrarEnPapelera, aLaPapelera, avisarBorrado, recuperarItem, DIAS_EN_PAPELERA } from './papelera.js';
import { abrirCargarVideo, salirDeCargarVideo } from './cargar-video.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const sinTildes = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const seguir = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
const iconoVolver = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/></svg>';
const iconoFin = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4v16M5 4h11l-2 4 2 4H5"/></svg>';
const iconoOtro = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/></svg>';
const iconoBajar = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>';
const iconoCompartir = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M5 12v7.5h14V12"/></svg>';
const iconoOnda = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2"/></svg>';

// ---------- Lo guardado ----------
const CLAVE = 'pfc:panyqueso:ediciones';
const HEX = /^#[0-9a-f]{6}$/i;
const PUESTOS = 11;
const PARES = { min: 1, max: 8, normal: 4 };
const claveFoto = (ed, k, lado) => `panyqueso:${ed}:${k}:${lado}`;
const prefijoFotos = (ed) => `panyqueso:${ed}:`;
const nuevoId = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const texto = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const equipoLimpio = (e, color) => ({
    nombre: texto(e?.nombre, 30),
    anio: texto(e?.anio, 12),
    ...(BANDERAS.includes(e?.bandera) ? { bandera: e.bandera } : {}),
    ...(typeof e?.escudo === 'string' && escudoExiste(e.escudo) ? { escudo: e.escudo } : {}),
    color: HEX.test(e?.color ?? '') ? e.color.toUpperCase() : color
});
function escudoExiste(clave) {
    const [carpeta, ...resto] = clave.split('/');
    return (ESCUDOS_PF[carpeta] ?? []).includes(resto.join('/'));
}
function edicionLimpia(ed) {
    if (!ed || typeof ed.id !== 'string') return null;
    const duelos = Array.from({ length: PUESTOS }, (_, k) => ({ a: { nombre: texto(ed.duelos?.[k]?.a?.nombre, 30) }, b: { nombre: texto(ed.duelos?.[k]?.b?.nombre, 30) } }));
    return {
        id: ed.id,
        nombre: texto(ed.nombre, 60) || 'Pan y queso',
        formacion: FORMACIONES_PYQ[ed.formacion] ? ed.formacion : '4-3-3',
        pares: Math.max(PARES.min, Math.min(PARES.max, Math.round(Number(ed.pares)) || PARES.normal)),
        equipos: [equipoLimpio(ed.equipos?.[0], '#6CB4EE'), equipoLimpio(ed.equipos?.[1], '#E63946')],
        duelos,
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
        alert('No se pudo guardar: el celular no tiene lugar. Liberá espacio (por ejemplo, borrando rondas que ya tienen video) y probá de nuevo.');
        return false;
    }
}
const edicionDe = (id) => ediciones().find((e) => e.id === id) ?? null;
function cambiarEdicion(id, cambio) {
    const lista = ediciones();
    const ed = lista.find((e) => e.id === id);
    if (!ed) return null;
    cambio(ed);
    guardarEdiciones(lista.map((e) => (e.id === id ? edicionLimpia(ed) : e)));
    return edicionDe(id);
}
async function fotosDe(id) {
    const lista = await fotosQueEmpiezan(prefijoFotos(id));
    return new Map(lista.map((f) => [f.clave, f.foto]));
}

// La insignia de un equipo (la bandera o el escudo) y su ronda.
const imgDe = (e) => (e.escudo ? encodeURI(`escudos-pf/${e.escudo}.webp`) : e.bandera ? encodeURI(`banderas/${e.bandera}.webp`) : '');
const lugaresDe = (ed) => FORMACIONES_PYQ[ed.formacion].lugares;
const listo = (ed) => lugaresDe(ed).every((_, k) => ed.duelos[k].a.nombre.trim() && ed.duelos[k].b.nombre.trim());
const nombreEquipo = (e, k) => e.nombre.trim().toUpperCase() || (k ? 'EQUIPO 2' : 'EQUIPO 1');
function rondaDe(ed, fotos) {
    const n = lugaresDe(ed).length;
    return {
        juego: 'panyqueso',
        edicion: ed.id,
        nombreEdicion: ed.nombre,
        formacion: ed.formacion,
        presenta: ed.pares - 1,
        equipos: ed.equipos.map((e, k) => ({ nombre: nombreEquipo(e, k), anio: e.anio.trim(), tipo: e.escudo ? 'escudo' : 'bandera', img: imgDe(e), color: e.color })),
        duelos: ed.duelos.slice(0, n).map((d, k) => ({
            a: { nombre: d.a.nombre.trim().toUpperCase(), foto: fotos.get(claveFoto(ed.id, k, 'a')) ?? null },
            b: { nombre: d.b.nombre.trim().toUpperCase(), foto: fotos.get(claveFoto(ed.id, k, 'b')) ?? null }
        })),
        aciertos: [],
        entra: 0,
        fin: Infinity
    };
}
// Las marcas con sus momentos de verdad: cada una, al menos ELIGE_MIN después de que arrancó su duelo (que arranca
// cuando aterriza el elegido del anterior). Así lo que se guarda es lo que se ve.
function conMomentos(r, marcas) {
    const out = [];
    for (const m of [...marcas].sort((x, y) => x.k - y.k)) {
        const d = tiemposDuelos({ ...r, aciertos: out }, out).find((x, k) => k === out.length);
        const t = d?.t ?? inicioDuelos(r);
        out.push({ ...m, momento: Math.round(Math.max(m.momento, t + ELIGE_MIN) * 1000) / 1000 });
    }
    return out;
}

// ---------- La papelera ----------
// Al borrar una edición, sus fotos quedan en el almacén con la clave «papelera:panyqueso:…» y la edición va en la papelera.
registrarEnPapelera('panyqueso', {
    rotulo: () => 'Edición de Pan y queso',
    recuperar: async (it) => {
        const ed = edicionLimpia(it.ed);
        if (!ed) return 'No se pudo recuperar.';
        if (edicionDe(ed.id)) return 'Ya hay una edición con ese nombre.';
        for (const f of await fotosQueEmpiezan(`papelera:${prefijoFotos(ed.id)}`)) await moverFoto(f.clave, f.clave.slice('papelera:'.length));
        return guardarEdiciones([...ediciones(), ed]) ? '' : 'No hay lugar en el celular.';
    },
    borrar: async (it) => {
        for (const f of await fotosQueEmpiezan(`papelera:${prefijoFotos(it.ed?.id ?? '-')}`)) await borrarFoto(f.clave);
    }
});
async function borrarEdicion(ed) {
    for (const f of await fotosQueEmpiezan(prefijoFotos(ed.id))) await moverFoto(f.clave, `papelera:${f.clave}`);
    const item = aLaPapelera({ tipo: 'panyqueso', nombre: ed.nombre, ed });
    guardarEdiciones(ediciones().filter((e) => e.id !== ed.id));
    return item;
}

// ---------- Las pantallas ----------
export function pantallaPanYQueso(app, partes) {
    salirDePanYQueso();
    const [, id, que, k, lado] = partes;
    if (!id) return pantallaEdiciones(app);
    const ed = edicionDe(decodeURIComponent(id));
    if (!ed) return (location.hash = '#/panyqueso');
    if (que === 'jugar') return listo(ed) ? jugar(app, ed) : (location.hash = `#/panyqueso/${ed.id}`);
    if (que === 'video') return listo(ed) ? cargarVideo(app, ed) : (location.hash = `#/panyqueso/${ed.id}`);
    if (que === 'foto' && Number(k) >= 0 && Number(k) < lugaresDe(ed).length && (lado === 'a' || lado === 'b')) return pantallaFoto(app, ed, Number(k), lado);
    return pantallaEdicion(app, ed);
}

function pantallaEdiciones(app) {
    const lista = ediciones().sort((a, b) => b.fecha - a.fecha);
    const tarjetas = lista.map((ed) => {
        const n = lugaresDe(ed).length;
        const hechos = lugaresDe(ed).filter((_, k) => ed.duelos[k].a.nombre.trim() && ed.duelos[k].b.nombre.trim()).length;
        const [a, b] = ed.equipos;
        return `<a class="formacion-club pyq-tarjeta" href="#/panyqueso/${ed.id}">
  <span class="pyq-insignias">${[a, b].map((e) => (imgDe(e) ? `<img src="${imgDe(e)}" alt="" class="${e.escudo ? 'escudo' : ''}">` : `<i style="background:${e.color}"></i>`)).join('')}</span>
  <span><b>${esc(ed.nombre)}</b><small>${esc(FORMACIONES_PYQ[ed.formacion].texto)} · ${hechos === n ? `${n} duelos` : `${hechos} de ${n} duelos listos`}</small></span>${seguir}
</a>`;
    }).join('');
    app.innerHTML = `
<section class="pagina formacion-pagina">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="paso" style="margin:0">PAN Y QUESO</p></div>
  <h1 class="titulo">Pan y queso</h1>
  <p class="bajada">Dos equipos y, puesto por puesto, el hincha elige con cuál se queda: el elegido vuela a su lugar en la cancha y al final queda el once que armó. Armás cada edición con los dos equipos, la formación y los jugadores de cada puesto.</p>
  <div class="formacion-lista">${tarjetas || '<p class="cat-bloque-nota">Todavía no armaste ninguna edición.</p>'}</div>
  <button class="boton pyq-nueva" data-nueva>+ Nueva edición</button>
</section>`;
    app.onchange = app.oninput = null;
    app.onclick = (e) => {
        if (!e.target.closest('[data-nueva]')) return;
        const ed = edicionLimpia({ id: nuevoId(), nombre: 'Pan y queso', fecha: Date.now() });
        if (guardarEdiciones([...ediciones(), ed])) location.hash = `#/panyqueso/${ed.id}`;
    };
}

// ---------- Una edición ----------
let vistaEstado = 'duelo'; // la vista previa: 'presentacion', 'duelo' o 'final'
const opcionesEscudos = (ya) => Object.entries(ESCUDOS_PF).map(([carpeta, nombres]) => `<optgroup label="${esc(carpeta)}">${nombres.map((n) => `<option value="${esc(`${carpeta}/${n}`)}"${ya === `${carpeta}/${n}` ? ' selected' : ''}>${esc(n)}</option>`).join('')}</optgroup>`).join('');
function pantallaEdicion(app, ed0) {
    let fotos = new Map();
    let turno = 0;
    const pintar = () => {
        const ed = edicionDe(ed0.id);
        if (!ed) return (location.hash = '#/panyqueso');
        const L = lugaresDe(ed);
        const conEscudo = (e, k) => e.escudo !== undefined || tipoEnEdicion[k] === 'escudo';
        const equipo = (e, k) => `<div class="pyq-equipo" style="--club:${e.color}">
  <label class="cat-campo"><span>Nombre</span><input type="text" data-equipo="${k}" data-campo="nombre" value="${esc(e.nombre)}" placeholder="${k ? 'FRANCIA' : 'ARGENTINA'}" maxlength="30"></label>
  <label class="cat-campo"><span>Año</span><input type="text" data-equipo="${k}" data-campo="anio" value="${esc(e.anio)}" placeholder="2022" maxlength="12" inputmode="text"></label>
  <div class="cat-campo"><span>Bandera o escudo</span>
    <div class="filtros"><button class="chip${conEscudo(e, k) ? '' : ' activo'}" data-tipo="${k}:bandera">Bandera</button><button class="chip${conEscudo(e, k) ? ' activo' : ''}" data-tipo="${k}:escudo">Escudo</button></div>
    ${conEscudo(e, k)
        ? `<select data-escudo="${k}" aria-label="Escudo"><option value="">Elegí el escudo</option>${opcionesEscudos(e.escudo)}</select>`
        : `<select data-bandera="${k}" aria-label="Bandera"><option value="">Elegí la bandera</option>${BANDERAS.map((b) => `<option${e.bandera === b ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`}
  </div>
  <label class="pyq-color"><input type="color" data-color="${k}" value="${e.color.toLowerCase()}"> Su color <small>(el aro y la placa)</small></label>
</div>`;
        const celda = (k, lado) => {
            const j = ed.duelos[k][lado];
            const foto = fotos.get(claveFoto(ed.id, k, lado));
            const e = ed.equipos[lado === 'a' ? 0 : 1];
            return `<div class="pyq-celda" style="--club:${e.color}">
  <a class="pyq-foto" href="#/panyqueso/${ed.id}/foto/${k}/${lado}" aria-label="La foto de ${esc(j.nombre || 'este jugador')}">${foto ? `<img src="${foto}" alt="">` : '<span>+ Foto</span>'}</a>
  <input type="text" data-nombre="${k}:${lado}" value="${esc(j.nombre)}" placeholder="${esc(nombreEquipo(e, lado === 'a' ? 0 : 1))}" maxlength="30" aria-label="Nombre (${esc(nombreDelLugar(L[k]))}, ${esc(nombreEquipo(e, lado === 'a' ? 0 : 1))})">
</div>`;
        };
        const filas = L.map((l, k) => `<div class="pyq-duelo"><span class="pyq-lugar">${esc(nombreDelLugar(l))}</span>${celda(k, 'a')}<b class="pyq-vs">VS</b>${celda(k, 'b')}</div>`).join('');
        const hechos = L.filter((_, k) => ed.duelos[k].a.nombre.trim() && ed.duelos[k].b.nombre.trim()).length;
        app.innerHTML = `
<section class="pagina formacion-pagina pyq-pagina">
  <div class="arriba"><a class="volver" href="#/panyqueso">${flecha} Pan y queso</a><p class="paso" style="margin:0">PAN Y QUESO</p></div>
  <label class="cat-campo pyq-nombre"><span>Nombre de la edición</span><input type="text" id="pyq-nombre" value="${esc(ed.nombre)}" maxlength="60"></label>
  <div class="filtros formacion-vista-modo"><span>Así se ve</span><button class="chip${vistaEstado === 'presentacion' ? ' activo' : ''}" data-vista="presentacion">Al empezar</button><button class="chip${vistaEstado === 'duelo' ? ' activo' : ''}" data-vista="duelo">Un duelo</button><button class="chip${vistaEstado === 'final' ? ' activo' : ''}" data-vista="final">Al terminar</button></div>
  <canvas class="formacion-vista pyq-vista" id="pyq-vista" width="1920" height="1080" aria-label="Vista previa"></canvas>
  <div class="cat-bloques">
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>1</span>Los equipos</h2></div>
      <p class="cat-bloque-nota">El de la izquierda y el de la derecha: van en el cartel de arriba y en el aro de cada jugador. Al elegir la bandera o el escudo, el color sale de ahí (lo podés cambiar).</p>
      <div class="pyq-equipos">${equipo(ed.equipos[0], 0)}${equipo(ed.equipos[1], 1)}</div>
    </section>
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>2</span>La formación</h2></div>
      <div class="filtros">${Object.entries(FORMACIONES_PYQ).map(([k, f]) => `<button class="chip${ed.formacion === k ? ' activo' : ''}" data-formacion="${k}">${esc(f.texto)}</button>`).join('')}</div>
      <div class="pyq-pares"><span>Pares en la presentación</span><button class="chip" data-pares="-1" aria-label="Uno menos"${ed.pares <= PARES.min ? ' disabled' : ''}>−</button><b>${ed.pares}</b><button class="chip" data-pares="1" aria-label="Uno más"${ed.pares >= Math.min(PARES.max, L.length) ? ' disabled' : ''}>+</button></div>
      <p class="cat-bloque-nota">Al empezar pasan de a dos, sin nombres, de los delanteros para atrás; el último par es el de los arqueros, que se queda: es el primer duelo.</p>
    </section>
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>3</span>Los duelos</h2></div>
      <p class="cat-bloque-nota">Uno por puesto, en este orden (el arquero primero). Escribí el nombre como querés que se lea en la placa; tocá el círculo para ponerle la foto (de la biblioteca del taller de gráficas o subida).</p>
      <div class="pyq-duelos">${filas}</div>
    </section>
    <section class="cat-bloque"><button class="ronda-texto" data-borrar>Borrar esta edición</button></section>
  </div>
</section>
<div class="barra-abajo"><div class="barra-tanda">
  ${htmlFichas([fichaSonidos(), fichaMicrofono()])}
  <div class="barra-fila">
    <p class="contador"><b>${hechos}/${L.length}</b><br>duelos listos</p>
    <a class="boton gris${hechos === L.length ? '' : ' apagado'}" href="#/panyqueso/${ed.id}/video">Cargar video</a>
    <a class="boton${hechos === L.length ? '' : ' apagado'}" href="#/panyqueso/${ed.id}/jugar" data-jugar>A jugar</a>
  </div>
</div></div>`;
        pintarVista();
    };
    const tipoEnEdicion = {};
    const rondaVista = () => {
        const ed = edicionDe(ed0.id);
        const r = rondaDe(ed, fotos);
        const n = r.duelos.length;
        const t0 = inicioDuelos(r);
        if (vistaEstado === 'presentacion') return { r, t: 0.2 };
        if (vistaEstado === 'duelo') return { r, t: t0 + 1.2 };
        let t = t0 + 1;
        r.aciertos = Array.from({ length: n }, (_, k) => {
            const a = { k, cat: k % 2, momento: t };
            t += ELIGE_MIN + SIGUE + 0.2;
            return a;
        });
        return { r, t: t + 3 };
    };
    const pintarVista = async () => {
        const yo = ++turno;
        const lienzo = document.getElementById('pyq-vista');
        if (!lienzo) return;
        const { r, t } = rondaVista();
        await prepararPanYQueso(r);
        if (yo !== turno || !lienzo.isConnected) return;
        dibujarPanYQuesoCancha(lienzo.getContext('2d'), t, r, r.aciertos);
    };
    let luego = 0;
    const vistaLuego = () => {
        clearTimeout(luego);
        luego = setTimeout(pintarVista, 200);
    };
    pintar();
    fotosDe(ed0.id).then((f) => {
        fotos = f;
        if (document.getElementById('pyq-vista')) pintar();
    });
    // Al elegir la bandera o el escudo, su color va a «Su color» (el tono vivo que más pesa en la imagen).
    const colorDeImagen = (k, src) => {
        const im = new Image();
        im.onload = () => {
            const { uno } = coloresDeEscudo(im);
            if (!uno) return pintar();
            cambiarEdicion(ed0.id, (ed) => (ed.equipos[k].color = uno));
            pintar();
        };
        im.onerror = () => pintar();
        im.src = src;
    };
    app.onclick = async (e) => {
        if (e.target.closest('[data-jugar]')) {
            if (conMicrofono()) prenderMicrofono();
            return;
        }
        const ajuste = e.target.closest('[data-ajuste]')?.dataset.ajuste;
        if (ajuste) return abrirAjusteComun(app, ajuste, pintar);
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.vista) {
            vistaEstado = b.dataset.vista;
            for (const x of document.querySelectorAll('[data-vista]')) x.classList.toggle('activo', x === b);
            return pintarVista();
        }
        if (b.dataset.tipo) {
            const [k, tipo] = b.dataset.tipo.split(':');
            tipoEnEdicion[k] = tipo;
            cambiarEdicion(ed0.id, (ed) => {
                if (tipo === 'bandera') delete ed.equipos[k].escudo;
                else delete ed.equipos[k].bandera;
            });
            return pintar();
        }
        if (b.dataset.formacion) {
            cambiarEdicion(ed0.id, (ed) => (ed.formacion = b.dataset.formacion));
            cambiarEdicion(ed0.id, (ed) => (ed.pares = Math.min(ed.pares, lugaresDe(ed).length)));
            return pintar();
        }
        if (b.dataset.pares) {
            cambiarEdicion(ed0.id, (ed) => (ed.pares = Math.max(PARES.min, Math.min(PARES.max, lugaresDe(ed).length, ed.pares + Number(b.dataset.pares)))));
            return pintar();
        }
        if (b.dataset.borrar !== undefined) {
            const ed = edicionDe(ed0.id);
            if (!confirm(`¿Borrar la edición «${ed.nombre}»? Va a la papelera con sus fotos: la podés recuperar durante ${DIAS_EN_PAPELERA} días. Las rondas que ya jugaste quedan.`)) return;
            const item = await borrarEdicion(ed);
            location.hash = '#/panyqueso';
            avisarBorrado(`Se borró «${ed.nombre}»`, async () => {
                await recuperarItem(item.id);
                if (location.hash === '#/panyqueso') pantallaEdiciones(app);
            });
        }
    };
    app.oninput = (e) => {
        const t = e.target;
        if (t.id === 'pyq-nombre') cambiarEdicion(ed0.id, (ed) => (ed.nombre = t.value));
        else if (t.dataset.nombre) {
            const [k, lado] = t.dataset.nombre.split(':');
            cambiarEdicion(ed0.id, (ed) => (ed.duelos[k][lado].nombre = t.value));
            const ed = edicionDe(ed0.id);
            const L = lugaresDe(ed);
            const hechos = L.filter((_, i) => ed.duelos[i].a.nombre.trim() && ed.duelos[i].b.nombre.trim()).length;
            const cont = app.querySelector('.barra-fila .contador b');
            if (cont) cont.textContent = `${hechos}/${L.length}`;
            for (const a of app.querySelectorAll('.barra-fila .boton')) a.classList.toggle('apagado', hechos !== L.length);
        } else if (t.dataset.equipo !== undefined) cambiarEdicion(ed0.id, (ed) => (ed.equipos[t.dataset.equipo][t.dataset.campo] = t.value));
        else if (t.dataset.color !== undefined) {
            cambiarEdicion(ed0.id, (ed) => (ed.equipos[t.dataset.color].color = t.value));
            t.closest('.pyq-equipo')?.style.setProperty('--club', t.value);
        } else return;
        vistaLuego();
    };
    app.onchange = (e) => {
        const t = e.target;
        if (t.dataset.bandera !== undefined) {
            const k = t.dataset.bandera;
            cambiarEdicion(ed0.id, (ed) => {
                if (t.value) ed.equipos[k].bandera = t.value;
                else delete ed.equipos[k].bandera;
                if (t.value && !ed.equipos[k].nombre.trim()) ed.equipos[k].nombre = t.value.toUpperCase();
            });
            return t.value ? colorDeImagen(k, encodeURI(`banderas/${t.value}.webp`)) : pintar();
        }
        if (t.dataset.escudo !== undefined) {
            const k = t.dataset.escudo;
            cambiarEdicion(ed0.id, (ed) => {
                if (t.value) ed.equipos[k].escudo = t.value;
                else delete ed.equipos[k].escudo;
                if (t.value && !ed.equipos[k].nombre.trim()) ed.equipos[k].nombre = t.value.split('/').slice(1).join('/');
            });
            return t.value ? colorDeImagen(k, encodeURI(`escudos-pf/${t.value}.webp`)) : pintar();
        }
        if (t.dataset.color !== undefined) pintar();
    };
}

// ---------- La foto de un jugador ----------
let buscarFoto = '';
function pantallaFoto(app, ed, k, lado) {
    const L = lugaresDe(ed);
    const e = ed.equipos[lado === 'a' ? 0 : 1];
    const clave = claveFoto(ed.id, k, lado);
    const volver = `#/panyqueso/${ed.id}`;
    const biblioteca = jugadoresDelTaller().sort((a, b) => sinTildes(a.nombre).localeCompare(sinTildes(b.nombre)));
    const pasa = (j) => !buscarFoto || sinTildes(j.nombre).includes(sinTildes(buscarFoto));
    app.innerHTML = `
<section class="pagina formacion-pagina pyq-pagina-foto">
  <div class="arriba"><a class="volver" href="${volver}">${flecha} ${esc(ed.nombre)}</a><p class="paso" style="margin:0">PAN Y QUESO</p></div>
  <h1 class="titulo">${esc(nombreDelLugar(L[k]))}</h1>
  <p class="bajada">${esc(nombreEquipo(e, lado === 'a' ? 0 : 1))}${e.anio.trim() ? ` ${esc(e.anio.trim())}` : ''}</p>
  <div class="pyq-foto-arriba" style="--club:${e.color}">
    <span class="pyq-foto pyq-foto-grande" id="pyq-foto-actual"><span>Sin foto</span></span>
    <div class="pyq-foto-datos">
      <label class="cat-campo"><span>Nombre en la placa</span><input type="text" id="pyq-foto-nombre" value="${esc(ed.duelos[k][lado].nombre)}" maxlength="30"></label>
      <div class="pyq-foto-botones"><label class="boton gris pyq-subir">Subir foto<input type="file" accept="image/*" id="pyq-subir" hidden></label><button class="boton gris" data-sacar hidden>Sacar la foto</button></div>
      <p class="cat-bloque-nota" id="pyq-foto-estado">La subida se acomoda sola en el círculo, como en el taller. Para ajustarla a mano, subila al taller de gráficas y elegila de la biblioteca.</p>
    </div>
  </div>
  <h2 class="rotulo">De la biblioteca del taller de gráficas</h2>
  ${biblioteca.length ? `<input type="search" class="pyq-buscar" id="pyq-buscar" placeholder="Buscar un jugador" value="${esc(buscarFoto)}">
  <div class="taller-grilla pyq-grilla">${biblioteca.map((j) => `<button type="button" class="taller-mini" data-taller="${esc(j.id)}"${pasa(j) ? '' : ' hidden'}><canvas aria-hidden="true"></canvas><span>${esc(j.nombre)}</span></button>`).join('')}</div>`
        : '<p class="cat-bloque-nota">La biblioteca está vacía. Las fotos que subas al <a href="#/taller">taller de gráficas</a> aparecen acá, con el encuadre que les hayas dado.</p>'}
</section>`;
    for (const b of app.querySelectorAll('[data-taller]')) pintarMiniDelTaller(b.querySelector('canvas'), b.dataset.taller);
    const decir = (t, mal = false) => {
        const p = document.getElementById('pyq-foto-estado');
        if (p) {
            p.textContent = t;
            p.classList.toggle('error', mal);
        }
    };
    const mostrar = async () => {
        const f = (await fotosDe(ed.id)).get(clave);
        const caja = document.getElementById('pyq-foto-actual');
        if (!caja) return;
        caja.innerHTML = f ? `<img src="${f}" alt="">` : '<span>Sin foto</span>';
        app.querySelector('[data-sacar]').hidden = !f;
    };
    mostrar();
    const ponerNombre = (nombre) => {
        const campo = document.getElementById('pyq-foto-nombre');
        if (campo && !campo.value.trim() && nombre) {
            campo.value = nombre.toUpperCase();
            cambiarEdicion(ed.id, (x) => (x.duelos[k][lado].nombre = campo.value));
        }
    };
    const usar = async (pedido, nombre) => {
        decir('Preparando la foto…');
        try {
            const foto = await pedido;
            if (!foto) throw new Error();
            await guardarFoto(clave, foto, { fecha: Date.now() });
            ponerNombre(nombre);
            location.hash = volver;
        } catch {
            decir('No se pudo usar esta foto. Probá con otra.', true);
        }
    };
    app.onclick = async (ev) => {
        const t = ev.target.closest('[data-taller]');
        if (t) {
            const j = biblioteca.find((x) => x.id === t.dataset.taller);
            return usar(circuloDelTaller(t.dataset.taller), j?.nombre);
        }
        if (ev.target.closest('[data-sacar]')) {
            await borrarFoto(clave);
            return mostrar();
        }
    };
    app.oninput = (ev) => {
        if (ev.target.id === 'pyq-foto-nombre') cambiarEdicion(ed.id, (x) => (x.duelos[k][lado].nombre = ev.target.value));
        if (ev.target.id === 'pyq-buscar') {
            buscarFoto = ev.target.value;
            for (const b of app.querySelectorAll('[data-taller]')) b.hidden = !pasa(biblioteca.find((j) => j.id === b.dataset.taller) ?? { nombre: '' });
        }
    };
    app.onchange = (ev) => {
        const archivo = ev.target.id === 'pyq-subir' ? ev.target.files?.[0] : null;
        if (archivo) usar(circuloDeArchivo(archivo), '');
    };
}

// ---------- El juego (acostado) ----------
let juego = null;
let guardando = 0;
function apagarSiSeFue() {
    if (!juego && !guardando) apagarMicrofono();
}
export function salirDePanYQueso() {
    salirDeCargarVideo();
    if (!juego) return;
    cancelAnimationFrame(juego.cuadro ?? 0);
    removeEventListener('resize', acomodar);
    visualViewport?.removeEventListener('resize', acomodar);
    document.body.style.overflow = '';
    juego = null;
    apagarSiSeFue();
}
const anotacionNueva = () => ({ elegidos: [], fin: 0, ronda: null });

function jugar(app, ed) {
    const g = { ed, base: rondaDe(ed, new Map()), anota: anotacionNueva(), t0: performance.now(), listo: false, efectos: null };
    juego = g;
    if (conMicrofono()) {
        prenderMicrofono();
        empezarRondaMicrofono();
    }
    document.body.style.overflow = 'hidden';
    app.onchange = app.oninput = null;
    app.innerHTML = `
<div class="escena-h formacion-juego pyq-juego">
  <div class="lienzo-h" id="lienzo-h">
    <div class="placa-video" style="background-color:#070a08">
      <canvas class="tablero-vivo" id="tablero-vivo" width="1920" height="1080" aria-label="La cancha"></canvas>
    </div>
    <div class="costado izq" id="izq"></div>
    <div class="costado der formacion-control pyq-control" id="der"></div>
  </div>
  <div class="girar" id="girar">
    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M3 9a9 9 0 004 9M21 15a9 9 0 00-4-9"/></svg>
    <p>Girá el celular</p>
    <small>Este juego se graba con el celular acostado.</small>
    <a href="#/panyqueso/${ed.id}">Volver a la edición</a>
  </div>
</div>`;
    app.onclick = tocar;
    addEventListener('resize', acomodar);
    visualViewport?.addEventListener('resize', acomodar);
    acomodar();
    empezarPista('panyqueso');
    mostrarMarca();
    pintarCostados();
    // Con las fotos listas arranca la presentación (desde ahí cuentan los tiempos).
    fotosDe(ed.id)
        .catch(() => new Map())
        .then((fotos) => {
            g.base = rondaDe(ed, fotos);
            return prepararPanYQueso(g.base).catch(() => {});
        })
        .then(() => {
            if (juego !== g) return;
            g.listo = true;
            g.t0 = performance.now();
            pintarCostados();
        });
    const cuadro = () => {
        if (juego !== g) return;
        g.cuadro = requestAnimationFrame(cuadro);
        const lienzo = document.getElementById('tablero-vivo');
        if (!g.listo || !lienzo) return;
        const r = rondaViva(g);
        dibujarPanYQuesoCancha(lienzo.getContext('2d'), (performance.now() - g.t0) / 1000, r, r.aciertos);
    };
    g.cuadro = requestAnimationFrame(cuadro);
}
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
// La ronda «en vivo»: lo elegido hasta ahora, en segundos desde que arrancó la presentación.
function rondaViva(g) {
    const s = (h) => (h - g.t0) / 1000;
    return { ...g.base, aciertos: conMomentos(g.base, g.anota.elegidos.map((x) => ({ k: x.k, cat: x.cat, momento: s(x.hora) }))), fin: g.anota.fin ? s(g.anota.fin) : Infinity };
}
function tocar(e) {
    const g = juego;
    if (!g) return;
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    const fin = Boolean(g.anota.fin);
    const n = g.base.duelos.length;
    if (accion === 'elegir' && !fin && g.listo) {
        const k = g.anota.elegidos.length;
        const cat = Number(e.target.closest('[data-cat]')?.dataset.cat) === 1 ? 1 : 0;
        // Recién cuando el duelo ya está en la pantalla.
        const r = rondaViva(g);
        const d = tiemposDuelos(r, r.aciertos)[k];
        if (!d || (performance.now() - g.t0) / 1000 < d.t) return;
        g.anota.elegidos.push({ k, cat, hora: performance.now() });
        sonar('si');
        if (g.anota.elegidos.length === n) terminar(g, true);
        return pintarCostados();
    }
    if (accion === 'volver' && !fin && g.anota.elegidos.length) {
        g.anota.elegidos.pop();
        deshacerSonido();
        return pintarCostados();
    }
    if (accion === 'terminar' && !fin && g.listo) {
        terminar(g, false);
        return pintarCostados();
    }
    if (accion === 'otro' && fin) {
        if (conMicrofono()) {
            prenderMicrofono();
            empezarRondaMicrofono();
        }
        empezarPista('panyqueso');
        mostrarMarca();
        g.anota = anotacionNueva();
        g.t0 = performance.now();
        g.efectos = null;
        return pintarCostados();
    }
    if (accion === 'bajar' || accion === 'compartir') {
        const archivo = g.efectos?.archivo;
        if (archivo) accion === 'bajar' ? bajarArchivo(archivo) : compartirArchivo(archivo);
    }
}
// Terminó: con todos elegidos, cuando aterriza el último; con TERMINAR, ahí mismo.
function terminar(g, completo) {
    const r = rondaViva(g);
    const ultimo = r.aciertos.at(-1);
    g.anota.fin = completo && ultimo ? g.t0 + (ultimo.momento + SIGUE) * 1000 : performance.now();
    const [a, b] = [0, 1].map((cat) => g.anota.elegidos.filter((x) => x.cat === cat).length);
    anotarResultado(`${g.base.equipos[0].nombre} ${a} · ${g.base.equipos[1].nombre} ${b}`);
    guardarLaRonda(g);
    prepararPista(g);
}

// A la izquierda: volver, cuántos eligió de cada uno y, al final, MARCAR y la pista de efectos. A la derecha, todo lo
// que se toca mientras se juega: el duelo que va, un botón grande por equipo (con el jugador), VOLVER y TERMINAR; al
// final, OTRO HINCHA.
const claro = (h) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55;
};
function pintarCostados() {
    const g = juego;
    if (!g) return;
    const fin = Boolean(g.anota.fin);
    const ef = g.efectos;
    const ronda = g.anota.ronda;
    const n = g.base.duelos.length;
    const k = g.anota.elegidos.length;
    const [ea, eb] = g.base.equipos;
    const cuenta = [0, 1].map((cat) => g.anota.elegidos.filter((x) => x.cat === cat).length);
    const marcar = ronda?.estado === 'guardada' ? `<a class="grande marcar" href="#/rondas/${encodeURIComponent(ronda.id)}">${iconoOnda}MARCAR<small>Y VIDEO</small></a>`
        : ronda?.estado === 'guardando' ? `<button class="grande marcar" disabled>${iconoOnda}<small>GUARDANDO</small></button>` : '';
    const izq = fin
        ? marcar + (ef?.archivo
            ? `<p class="club-corto">EFECTOS</p>${soloEnviar(ef.archivo) ? '' : `<button class="grande efectos" data-accion="bajar">${iconoBajar}BAJAR</button>`}${puedeCompartir(ef.archivo) ? `<button class="grande efectos" data-accion="compartir">${iconoCompartir}ENVIAR</button>` : ''}`
            : '<span class="relleno"></span>')
        : '<span class="relleno"></span>';
    const insignia = (e) => (e.img ? `<img src="${e.img}" alt="" class="${e.tipo === 'escudo' ? 'escudo' : ''}">` : '');
    document.getElementById('izq').innerHTML = `
<a class="cuadrado" href="#/panyqueso/${g.ed.id}" aria-label="Volver a la edición">${flecha}</a>
<p class="tanteo pyq-tanteo" style="--club:${ea.color}">${cuenta[0]}</p><p class="tanteo pyq-tanteo" style="--club:${eb.color}">${cuenta[1]}</p>${conMicrofono() ? htmlIndicador() : ''}${izq}`;
    let der;
    if (fin) der = `<p class="formacion-cuenta"><b>${k === n ? 'COMPLETO' : `${k} DE ${n}`}</b></p><span class="relleno"></span><div class="formacion-botones"><button class="grande si" data-accion="otro">${iconoOtro}OTRO HINCHA</button></div>`;
    else {
        const lugar = FORMACIONES_PYQ[g.base.formacion].lugares[k];
        const boton = (cat) => {
            const e = g.base.equipos[cat];
            const j = g.base.duelos[k][cat ? 'b' : 'a'];
            return `<button class="pyq-elegir" data-accion="elegir" data-cat="${cat}" style="--club:${e.color};--letra:${claro(e.color) ? '#0B0B0B' : '#FFFFFF'}"${g.listo ? '' : ' disabled'}>${insignia(e)}<span><b>${esc(j.nombre)}</b><small>${esc(e.nombre)}${e.anio ? ` ${esc(e.anio)}` : ''}</small></span></button>`;
        };
        der = `<p class="formacion-cuenta"><b>DUELO ${k + 1}/${n}</b> <span>${esc(puestoCorto(lugar).toUpperCase())}</span></p>${boton(0)}${boton(1)}<div class="formacion-botones pyq-botones"><button class="grande volver" data-accion="volver"${k ? '' : ' disabled'}>${iconoVolver}VOLVER</button><button class="grande sigue" data-accion="terminar"${g.listo ? '' : ' disabled'}>${iconoFin}TERMINAR</button></div>`;
    }
    document.getElementById('der').innerHTML = der;
}

function guardarLaRonda(g) {
    const a = g.anota;
    if (a.ronda) return;
    const inicio = inicioDePista();
    const seg = (h) => Math.round(h - inicio) / 1000;
    const p = pistaActual();
    const fecha = p?.fecha ?? Date.now();
    const entra = Math.max(0, seg(g.t0));
    const base = { ...g.base, entra };
    // Cada elección, cuando el hincha lo dijo (el toque, menos lo que tarda el dedo), pero nunca antes de que se vea
    // su duelo.
    const marcas = a.elegidos.map((x) => {
        const toque = seg(x.hora);
        return { k: x.k, cat: x.cat, toque, momento: toque - ADELANTO, movido: false };
    });
    const aciertos = conMomentos(base, marcas);
    const completo = aciertos.length === base.duelos.length;
    const fin = completo ? Math.round((aciertos.at(-1).momento + SIGUE) * 1000) / 1000 : seg(a.fin);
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
        const ronda = { ...base, id: `panyqueso-${fecha}`, fecha, pista: p?.id ?? null, nombre: await nombreNuevo(fecha), aciertos, fin, eventos, video: false };
        try {
            await guardarRonda(ronda, audio ? comprimirAudio({ ...audio, desde: -4 }) : null);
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
// La pantalla de js/cargar-video.js, con los duelos en orden: en cada uno se toca el equipo del que eligió el hincha.
// Todo aparece 1,9 s antes de la primera elección, contando la presentación (en Rondas se corre con la raya «Aparece»).
async function cargarVideo(app, ed) {
    const hash = location.hash;
    const fotos = await fotosDe(ed.id).catch(() => new Map());
    if (location.hash !== hash) return; // se fue mientras cargaban las fotos
    const base = rondaDe(ed, fotos);
    const L = lugaresDe(ed);
    const lista = base.duelos.map((d, k) => ({ nombre: `${d.a.nombre} o ${d.b.nombre}`, detalle: nombreDelLugar(L[k]), foto: d.a.foto }));
    const presentacion = inicioDuelos({ ...base, entra: 0 });
    return abrirCargarVideo(app, {
        juego: 'panyqueso',
        rotulo: 'PAN Y QUESO',
        volver: { texto: ed.nombre, hash: `#/panyqueso/${ed.id}`, confirmar: '¿Volver a la edición? Se pierden las marcas de este video.' },
        lista,
        cara: (j) => j.foto ?? '',
        queAparece: null,
        botones: base.equipos.map((e, cat) => ({ cat: cat ? 'b' : 'a', texto: e.nombre, color: e.color, tecla: String(cat + 1) })),
        termina: true,
        textos: {
            bajada: 'Para un video que ya grabaste. Lo mirás con la cancha al lado y, en cada duelo, cuando el hincha elige, tocás el equipo del que eligió. Después lo ajustás en Rondas y armás el video.',
            nota: 'Son los duelos en orden, del arquero a los delanteros.',
            paso1: 'Cuando el hincha elige, tocá su equipo; si termina antes, TERMINÓ',
            sola: () => 'Si no la marcás, termina 3 s después del último',
            tecla: 'el equipo que eligió'
        },
        tablero: { ancho: 1920, alto: 1080 },
        ronda: ({ aciertos, final }) => {
            const marcas = aciertos.map((a) => ({ k: a.k, cat: a.tipo === 'b' ? 1 : 0, toque: a.toque, momento: a.momento, movido: false }));
            const primera = marcas.length ? marcas[0].momento : presentacion + 1.9;
            const r = { ...base, entra: Math.max(0, Math.round((primera - 1.9 - presentacion) * 100) / 100) };
            r.aciertos = conMomentos(r, marcas);
            const completo = r.aciertos.length === r.duelos.length;
            r.fin = completo ? Math.max(final, r.aciertos.at(-1).momento + SIGUE) : final;
            return r;
        },
        preparar: (r) => prepararPanYQueso(r),
        dibujar: (c, t, r) => dibujarPanYQuesoCancha(c, t, r, r.aciertos)
    });
}
