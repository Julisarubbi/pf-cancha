// «Pan y queso» (PF, 21/12/2026): dos equipos y, puesto por puesto, el hincha elige con cuál de los dos se queda; el
// elegido vuela a su lugar en la cancha y al final queda el once que armó. El dibujo, en js/panyqueso-video.js.
// «11 ideal» (PF, 21/12/2026), en las mismas pantallas con su propio motor: un equipo, y el hincha nombra a uno por
// puesto mientras la cámara pasa de lugar en lugar (js/ideal-video.js). Los dos, con DT si se quiere.
//
// Direcciones (y lo mismo con #/ideal): #/panyqueso (las ediciones) · #/panyqueso/<edición> (los equipos, la formación
// y los duelos, con la vista previa) · #/panyqueso/<edición>/foto/<puesto o dt>/<a|b> (la foto de un jugador: de la
// biblioteca del taller de gráficas o subida) · #/panyqueso/<edición>/jugar (el juego, con el celular acostado) ·
// #/panyqueso/<edición>/video (cargar un video ya grabado: js/cargar-video.js, con el equipo que eligió en cada duelo,
// o LO DIJO en cada puesto).
//
// Se guarda en este celular: las ediciones en localStorage (pfc:panyqueso:ediciones: [{ id, nombre, formacion, pares,
// equipos: [{ nombre, anio, bandera | escudo, color, letra? }], duelos: [{ a: { nombre }, b: { nombre } }], fecha }]; los
// duelos son 11 siempre, uno por puesto en el orden de la formación, y con fútbol 7 se usan los 7 primeros) y la foto
// de cada jugador, ya recortada en su círculo, en el almacén de fotos (panyqueso:<edición>:<puesto>:<a|b>). Con DT:
// conDT y dt: { a, b }, y su foto con el puesto «dt». El 11 ideal, igual en pfc:ideal:ediciones (con titulo, lo que
// dice el cartel, y solo el lado a) y fotos ideal:<edición>:<puesto>:a. Cada hincha queda como ronda (juego 'panyqueso'
// o 'ideal'), con los equipos, los duelos y las fotos de ese momento.

import { PIEZAS, fichasDe, FORMACIONES_PYQ, formacionPorClave, leerFormacion, letraDe, LUGAR_DT, nombreDelLugar, puestoCorto, prepararPanYQueso, dibujarPanYQuesoCancha, tiemposDuelos, inicioDuelos, ELIGE_MIN, SIGUE } from './panyqueso-video.js';
import { dibujarIdealCancha, ordenIdeal, suplentesIdeal, todosIdeal, esperaIdeal, minimoIdeal, alejaIdeal, PRESENTA, PRESENTA_MIN, SUPLENTES_MAX, VA_A_BUSCARLO, ALEJA, ENTRA as ENTRA_IDEAL, ZOOM as ZOOM_IDEAL, MIN as MIN_IDEAL } from './ideal-video.js';
import { BANDERAS } from './banderas.js';
import { ESCUDOS_PF } from './escudos-pf.js';
import { coloresDeEscudo } from './juntos-video.js';
import { jugadoresDelTaller, pintarMiniDelTaller, ajustableDeArchivo, ajustableDelTaller, ajustableDe, circuloAjustado, montarAjuste } from './taller.js';
import { mostrarMarca } from './marca.js';
import { htmlFichas, fichaSonidos, fichaMicrofono, abrirAjusteComun } from './ajustes.js';
import { sonar, deshacerSonido, empezarPista, anotarResultado, pistaActual, archivoDePista, inicioDePista, puedeCompartir, soloEnviar, compartirArchivo, bajarArchivo } from './sonidos.js';
import { soloSiSeMueve } from './pantalla.js';
import { htmlIndicador, conMicrofono, prenderMicrofono, apagarMicrofono, empezarRondaMicrofono, terminarRondaMicrofono, audioEntre, ADELANTO } from './limpio.js';
import { guardarRonda, conEncuadre, comprimirAudio, nombreNuevo, guardarFoto, borrarFoto, moverFoto, fotoComoImagen, fotosQueEmpiezan } from './rondas.js';
import { registrarEnPapelera, aLaPapelera, avisarBorrado, recuperarItem, DIAS_EN_PAPELERA } from './papelera.js';
import { abrirCargarVideo, salirDeCargarVideo } from './cargar-video.js';
import { htmlSinEdiciones } from './sin-ediciones.js';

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

// ---------- Los dos formatos de esta pantalla ----------
// Un formato es un formato: el pan y queso (dos equipos, un duelo por puesto) y el 11 ideal (un equipo, un jugador por
// puesto, con el zoom de js/ideal-video.js) comparten las pantallas, pero cada uno trae su motor: cómo se guarda, cómo
// se juega, cómo se dibuja y cómo quedan los tiempos de sus marcas. M: el de la pantalla que está abierta.
const MOTOR_PYQ = {
    id: 'panyqueso',
    titulo: 'Pan y queso',
    rotulo: 'PAN Y QUESO',
    dos: true,
    bajada: 'Dos equipos y, puesto por puesto, el hincha elige con cuál se queda: el elegido vuela a su lugar en la cancha y al final queda el once que armó. Armás cada edición con los dos equipos, la formación y los jugadores de cada puesto.',
    dibujar: dibujarPanYQuesoCancha
};
const MOTOR_IDEAL = {
    id: 'ideal',
    titulo: '11 ideal',
    rotulo: '11 IDEAL',
    dos: false,
    bajada: 'El hincha dice su once, puesto por puesto: la cancha arranca entera, la cámara se acerca al arquero cuando vos querés, pasa por cada lugar y el jugador aparece cuando lo nombra. Al final se aleja y queda el once entero. Armás cada edición con el equipo, la formación y los jugadores.',
    dibujar: dibujarIdealCancha
};
const MOTORES = { panyqueso: MOTOR_PYQ, ideal: MOTOR_IDEAL };
let M = MOTOR_PYQ;

// ---------- Lo guardado ----------
const HEX = /^#[0-9a-f]{6}$/i;
const PUESTOS = 11;
const PARES = { min: 1, max: 8, normal: 4 };
const claveDe = (m = M) => `pfc:${m.id}:ediciones`;
// La foto de un jugador: k es el lugar en la formación, o 'dt'.
const claveFoto = (ed, k, lado, m = M) => `${m.id}:${ed}:${k}:${lado}`;
const prefijoFotos = (ed, m = M) => `${m.id}:${ed}:`;
// La subida entera, para volver a ajustarla (ver pantallaFoto). Con otro principio, así las pantallas que leen las fotos
// de una edición no la cargan.
const claveEntera = (clave) => `entera:${clave}`;
const nuevoId = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const texto = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const equipoLimpio = (e, color) => ({
    nombre: texto(e?.nombre, 30),
    anio: texto(e?.anio, 12),
    ...(BANDERAS.includes(e?.bandera) ? { bandera: e.bandera } : {}),
    ...(typeof e?.escudo === 'string' && escudoExiste(e.escudo) ? { escudo: e.escudo } : {}),
    color: HEX.test(e?.color ?? '') ? e.color.toUpperCase() : color,
    // La letra de la placa, si PF la eligió (si no, negra o blanca, sola).
    ...(HEX.test(e?.letra ?? '') ? { letra: e.letra.toUpperCase() } : {})
});
function escudoExiste(clave) {
    const [carpeta, ...resto] = clave.split('/');
    return (ESCUDOS_PF[carpeta] ?? []).includes(resto.join('/'));
}
const dueloLimpio = (d) => ({ a: { nombre: texto(d?.a?.nombre, 30) }, b: { nombre: texto(d?.b?.nombre, 30) } });
function edicionLimpia(ed, m = M) {
    if (!ed || typeof ed.id !== 'string') return null;
    const duelos = Array.from({ length: PUESTOS }, (_, k) => dueloLimpio(ed.duelos?.[k]));
    return {
        id: ed.id,
        nombre: texto(ed.nombre, 60) || m.titulo,
        // El DT (PF, 21/12/2026): si va, con su lugar en la cancha y su duelo (o su nombre) al final.
        conDT: ed.conDT === true,
        dt: dueloLimpio(ed.dt),
        // Los suplentes del 11 ideal (PF, 22/12/2026), cada uno con su id: su foto va con ese id.
        suplentes: (Array.isArray(ed.suplentes) ? ed.suplentes : []).filter((x) => typeof x?.id === 'string' && /^sup-[a-z0-9]+$/.test(x.id)).slice(0, SUPLENTES_MAX).map((x) => ({ id: x.id, nombre: texto(x.nombre, 30) })),
        // Lo que dice el cartel del 11 ideal.
        titulo: texto(ed.titulo, 30),
        // Y si arranca con la presentación (PF, 23/12/2026): sí, salvo que se la saque.
        ...(m.dos ? {} : { presenta: ed.presenta !== false }),
        formacion: formacionPorClave(ed.formacion) ? ed.formacion : '4-3-3',
        pares: Math.max(PARES.min, Math.min(PARES.max, Math.round(Number(ed.pares)) || PARES.normal)),
        equipos: [equipoLimpio(ed.equipos?.[0], '#6CB4EE'), equipoLimpio(ed.equipos?.[1], '#E63946')],
        duelos,
        fecha: Number(ed.fecha) || Date.now()
    };
}
function ediciones(m = M) {
    try {
        const v = JSON.parse(localStorage.getItem(claveDe(m)));
        return Array.isArray(v) ? v.map((ed) => edicionLimpia(ed, m)).filter(Boolean) : [];
    } catch {
        return [];
    }
}
function guardarEdiciones(lista, m = M) {
    try {
        localStorage.setItem(claveDe(m), JSON.stringify(lista));
        return true;
    } catch {
        alert('No se pudo guardar: el celular no tiene lugar. Liberá espacio (por ejemplo, borrando rondas que ya tienen video) y probá de nuevo.');
        return false;
    }
}
// La limpieza de una edición de cada juego, para compararla con la de un respaldo (js/sumar-respaldo.js).
export const limpiarDeMotor = (id) => (ed) => edicionLimpia(ed, id === MOTOR_IDEAL.id ? MOTOR_IDEAL : MOTOR_PYQ);
const edicionDe = (id, m = M) => ediciones(m).find((e) => e.id === id) ?? null;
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
const lugaresDe = (ed) => formacionPorClave(ed.formacion).lugares;
// Las formaciones que escribió PF (PF, 22/12/2026): las de sus ediciones, más las que probó desde que abrió la página.
const probadas = new Set();
const propiasDe = () => [...new Set([...[MOTOR_PYQ, MOTOR_IDEAL].flatMap((m) => ediciones(m).map((e) => e.formacion)), ...probadas])].filter((k) => !Object.hasOwn(FORMACIONES_PYQ, k)).sort();
// Los puestos de una edición, en el orden en que se juegan: [{ k, l }] (k: el lugar en la formación, o 'dt'). El pan y
// queso, en el orden de la formación (el arquero primero); el 11 ideal, en el de la cámara (js/ideal-video.js).
function puestosDe(ed) {
    const L = lugaresDe(ed);
    const conDT = ed.conDT ? [{ k: 'dt', l: LUGAR_DT }] : [];
    if (M.dos) return [...L.map((l, k) => ({ k, l })), ...conDT];
    return [...ordenIdeal({ formacion: ed.formacion, conDT: ed.conDT }).map((k) => (k === L.length ? { k: 'dt', l: LUGAR_DT } : { k, l: L[k] })), ...ed.suplentes.map((x) => ({ k: x.id, l: LUGAR_SUPLENTE }))];
}
// Un suplente (k: su id) no es un lugar de la formación: el que nombre el hincha, cuando lo nombre.
const LUGAR_SUPLENTE = { puesto: 'SUP', lado: '' };
const esSuplente = (k) => typeof k === 'string' && k.startsWith('sup-');
const rotuloDe = (ed, k) => (k === 'dt' ? 'DT' : esSuplente(k) ? 'Suplente' : nombreDelLugar(lugaresDe(ed)[k]));
// Lo que tiene cada lugar: { a, b }, con el nombre. El de un suplente es él mismo, así se cambia ahí.
const jugadoresDe = (ed, k) => (k === 'dt' ? ed.dt : esSuplente(k) ? { a: ed.suplentes.find((x) => x.id === k) ?? { nombre: '' }, b: { nombre: '' } } : ed.duelos[k]);
const completo = (ed, k) => Boolean(jugadoresDe(ed, k).a.nombre.trim() && (!M.dos || jugadoresDe(ed, k).b.nombre.trim()));
// El DT (PF, 21/12/2026: «muy probable que en algunas ocasiones no haya entrenador»): si su lugar queda vacío, se juega
// sin DT, aunque esté «Con DT». A medias (en el pan y queso, uno solo de los dos) no se puede jugar.
const dtVacio = (ed) => !ed.dt.a.nombre.trim() && (!M.dos || !ed.dt.b.nombre.trim());
const conDTDe = (ed) => ed.conDT && !dtVacio(ed);
// Los puestos que se juegan (el DT y los suplentes, solo si tienen nombre) y cuántos están listos.
const deJuego = (ed) => puestosDe(ed).filter(({ k }) => (k === 'dt' ? conDTDe(ed) : !esSuplente(k) || jugadoresDe(ed, k).a.nombre.trim()));
const suplentesDe = (ed) => (M.dos ? [] : ed.suplentes.filter((x) => x.nombre.trim()));
function cuenta(ed) {
    const P = deJuego(ed);
    const hechos = P.filter(({ k }) => completo(ed, k)).length;
    return { hechos, total: P.length, listo: hechos === P.length };
}
const listo = (ed) => cuenta(ed).listo;
const nombreEquipo = (e, k) => e.nombre.trim().toUpperCase() || (k ? 'EQUIPO 2' : 'EQUIPO 1');
const equipoDeRonda = (e, k) => ({ nombre: nombreEquipo(e, k), anio: e.anio.trim(), tipo: e.escudo ? 'escudo' : 'bandera', img: imgDe(e), color: e.color, ...(e.letra ? { letra: e.letra } : {}) });
function rondaDe(ed, fotos) {
    const n = lugaresDe(ed).length;
    const lados = M.dos ? ['a', 'b'] : ['a'];
    const duelo = (d, k) => Object.fromEntries(lados.map((lado) => [lado, { nombre: d[lado].nombre.trim().toUpperCase(), foto: fotos.get(claveFoto(ed.id, k, lado)) ?? null }]));
    return {
        juego: M.id,
        edicion: ed.id,
        nombreEdicion: ed.nombre,
        formacion: ed.formacion,
        conDT: conDTDe(ed),
        ...(M.dos ? { presenta: ed.pares - 1 } : { titulo: ed.titulo.trim().toUpperCase() || 'MI 11 IDEAL' }),
        equipos: ed.equipos.slice(0, lados.length).map(equipoDeRonda),
        // Uno por lugar, en el orden de la formación, y el DT al final. En el 11 ideal, después van los suplentes.
        duelos: [...ed.duelos.slice(0, n).map((d, k) => duelo(d, k)), ...(conDTDe(ed) ? [duelo(ed.dt, 'dt')] : []), ...suplentesDe(ed).map((x) => ({ id: x.id, ...duelo({ a: x }, x.id) }))],
        ...(suplentesDe(ed).length ? { suplentes: suplentesDe(ed).length } : {}),
        aciertos: [],
        entra: 0,
        ...(M.dos ? {} : { zoomLibre: true, ...(ed.presenta ? { presenta: 'cancha' } : {}) }), // la cancha queda entera hasta que se marca el zoom (js/ideal-video.js)
        fin: Infinity
    };
}
// Lo que se cambió en la edición después de grabar, para una ronda ya guardada («Traer lo que cambié en la edición», en
// Rondas): los equipos con sus colores y la letra, lo que dice el cartel y, si la formación es la misma, los nombres y
// las fotos de cada lugar. Las marcas y la formación no se tocan. null si la edición ya no está.
export async function aspectoDeOnce(r) {
    const m = r.juego === MOTOR_IDEAL.id ? MOTOR_IDEAL : MOTOR_PYQ;
    const ed = edicionDe(r.edicion, m);
    if (!ed) return null;
    const fotos = new Map((await fotosQueEmpiezan(prefijoFotos(ed.id, m))).map((f) => [f.clave, f.foto]));
    const n = lugaresDe(ed).length;
    const lados = m.dos ? ['a', 'b'] : ['a'];
    return {
        equipos: r.equipos.map((_, k) => equipoDeRonda(ed.equipos[k], k)),
        ...(m.dos ? {} : { titulo: ed.titulo.trim().toUpperCase() || 'MI 11 IDEAL' }),
        ...(ed.formacion === r.formacion ? {
            duelos: r.duelos.map((d, i) => {
                const k = i < n ? i : d.id ?? 'dt'; // un suplente lleva su id
                const ya = jugadoresDe(ed, k);
                return { ...d, ...Object.fromEntries(lados.map((l) => [l, { nombre: ya[l].nombre.trim().toUpperCase() || d[l]?.nombre, foto: fotos.get(claveFoto(ed.id, k, l, m)) ?? d[l]?.foto ?? null }])) };
            })
        } : {})
    };
}
// Las marcas con sus momentos de verdad: cada una, al menos ELIGE_MIN después de que arrancó su duelo (que arranca
// cuando aterriza el elegido del anterior). Así lo que se guarda es lo que se ve.
function conMomentos(r, marcas) {
    if (!M.dos) return momentosIdeal(r, marcas);
    const out = [];
    for (const m of [...marcas].sort((x, y) => x.k - y.k)) {
        const d = tiemposDuelos({ ...r, aciertos: out }, out).find((x, k) => k === out.length);
        const t = d?.t ?? inicioDuelos(r);
        out.push({ ...m, momento: Math.round(Math.max(m.momento, t + ELIGE_MIN) * 1000) / 1000 });
    }
    return out;
}

// Los del 11 ideal: en el orden en que los dijo, cada uno cuando la cámara ya tuvo tiempo de llegar a su lugar.
function momentosIdeal(r, marcas) {
    const out = [];
    for (const m of [...marcas].sort((x, y) => x.momento - y.momento)) out.push({ ...m, momento: Math.round(Math.max(m.momento, minimoIdeal(r, out)) * 1000) / 1000 });
    return out;
}
// Cuándo termina una ronda con todos dichos: el pan y queso, cuando aterriza el último; el 11 ideal, cuando terminó de
// alejarse la cámara.
const finCompleto = (r, aciertos) => (M.dos ? aciertos.at(-1).momento + SIGUE : alejaIdeal({ ...r, aciertos }, aciertos) + ALEJA);

// ---------- La papelera ----------
// Al borrar una edición, sus fotos quedan en el almacén con la clave «papelera:<formato>:…» y la edición va en la
// papelera. Cada formato con su tipo (panyqueso, ideal), así cada una vuelve a su lista.
const todasLasFotos = async (id, m, antes = '') => [...(await fotosQueEmpiezan(`${antes}${prefijoFotos(id, m)}`)), ...(await fotosQueEmpiezan(`${antes}${claveEntera(prefijoFotos(id, m))}`))];
for (const m of [MOTOR_PYQ, MOTOR_IDEAL]) {
    registrarEnPapelera(m.id, {
        rotulo: () => `Edición de ${m.titulo}`,
        recuperar: async (it) => {
            const ed = edicionLimpia(it.ed, m);
            if (!ed) return 'No se pudo recuperar.';
            if (edicionDe(ed.id, m)) return 'Ya hay una edición con ese nombre.';
            for (const f of await todasLasFotos(ed.id, m, 'papelera:')) await moverFoto(f.clave, f.clave.slice('papelera:'.length));
            return guardarEdiciones([...ediciones(m), ed], m) ? '' : 'No hay lugar en el celular.';
        },
        borrar: async (it) => {
            for (const f of await todasLasFotos(it.ed?.id ?? '-', m, 'papelera:')) await borrarFoto(f.clave);
        }
    });
}
async function borrarEdicion(ed) {
    for (const f of await todasLasFotos(ed.id, M)) await moverFoto(f.clave, `papelera:${f.clave}`);
    const item = aLaPapelera({ tipo: M.id, nombre: ed.nombre, ed });
    guardarEdiciones(ediciones().filter((e) => e.id !== ed.id));
    return item;
}

// ---------- Las pantallas ----------
// #/panyqueso/… y #/ideal/…: la misma pantalla, cada una con su motor.
export function pantallaPanYQueso(app, partes) {
    salirDePanYQueso();
    M = MOTORES[partes[0]] ?? MOTOR_PYQ;
    const [, id, que, k, lado] = partes;
    if (!id) return pantallaEdiciones(app);
    const ed = edicionDe(decodeURIComponent(id));
    if (!ed) return (location.hash = `#/${M.id}`);
    if (que === 'jugar') return listo(ed) ? jugar(app, ed) : (location.hash = `#/${M.id}/${ed.id}`);
    if (que === 'video') return listo(ed) ? cargarVideo(app, ed) : (location.hash = `#/${M.id}/${ed.id}`);
    const puesto = puestosDe(ed).find((x) => String(x.k) === k);
    if (que === 'foto' && puesto && (lado === 'a' || (M.dos && lado === 'b'))) return pantallaFoto(app, ed, puesto.k, lado);
    return pantallaEdicion(app, ed);
}

function pantallaEdiciones(app) {
    const lista = ediciones().sort((a, b) => b.fecha - a.fecha);
    const tarjetas = lista.map((ed) => {
        const { hechos, total } = cuenta(ed);
        const cuales = M.dos ? 'duelos' : 'puestos';
        return `<a class="formacion-club pyq-tarjeta" href="#/${M.id}/${ed.id}">
  <span class="pyq-insignias">${ed.equipos.slice(0, M.dos ? 2 : 1).map((e) => (imgDe(e) ? `<img src="${imgDe(e)}" alt="" class="${e.escudo ? 'escudo' : ''}">` : `<i style="background:${e.color}"></i>`)).join('')}</span>
  <span><b>${esc(ed.nombre)}</b><small>${esc(formacionPorClave(ed.formacion).texto)}${conDTDe(ed) ? ' con DT' : ''} · ${hechos === total ? `${total} ${cuales}` : `${hechos} de ${total} ${cuales} listos`}</small></span>${seguir}
</a>`;
    }).join('');
    app.innerHTML = `
<section class="pagina formacion-pagina lista-ancha">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="paso" style="margin:0">${M.rotulo}</p></div>
  <h1 class="titulo">${esc(M.titulo)}</h1>
  <p class="bajada">${esc(M.bajada)}</p>
  <div class="formacion-lista">${tarjetas || htmlSinEdiciones(M.id)}</div>
  <button class="boton pyq-nueva" data-nueva>+ Nueva edición</button>
</section>`;
    app.onchange = app.oninput = null;
    app.onclick = (e) => {
        if (!e.target.closest('[data-nueva]')) return;
        const ed = edicionLimpia({ id: nuevoId(), nombre: M.titulo, conDT: true, fecha: Date.now() }); // casi siempre hay DT
        if (guardarEdiciones([...ediciones(), ed])) location.hash = `#/${M.id}/${ed.id}`;
    };
}

// ---------- Una edición ----------
let vistaEstado = 'duelo'; // la vista previa: 'presentacion', 'duelo' o 'final'
const opcionesEscudos = (ya) => Object.entries(ESCUDOS_PF).map(([carpeta, nombres]) => `<optgroup label="${esc(carpeta)}">${nombres.map((n) => `<option value="${esc(`${carpeta}/${n}`)}"${ya === `${carpeta}/${n}` ? ' selected' : ''}>${esc(n)}</option>`).join('')}</optgroup>`).join('');
const NOTA_OTRA = 'Los números de atrás para adelante, sin el arquero: tienen que sumar 10 (o 6, para fútbol 7).';
function pantallaEdicion(app, ed0) {
    let escribiendo = false; // «+ Otra» abierto
    let fotos = new Map();
    let turno = 0, mirar = false; // mirar: la presentación, andando
    const pintar = () => {
        const ed = edicionDe(ed0.id);
        if (!ed) return (location.hash = `#/${M.id}`);
        const L = lugaresDe(ed);
        const P = puestosDe(ed);
        const conEscudo = (e, k) => e.escudo !== undefined || tipoEnEdicion[k] === 'escudo';
        const equipo = (e, k) => `<div class="pyq-equipo" style="--club:${e.color}">
  <label class="cat-campo"><span>Nombre</span><input type="text" data-equipo="${k}" data-campo="nombre" value="${esc(e.nombre)}" placeholder="${k ? 'FRANCIA' : M.dos ? 'ARGENTINA' : 'RIVER'}" maxlength="30"></label>
  <label class="cat-campo"><span>Año</span><input type="text" data-equipo="${k}" data-campo="anio" value="${esc(e.anio)}" placeholder="2022" maxlength="12" inputmode="text"></label>
  <div class="cat-campo"><span>Bandera o escudo</span>
    <div class="filtros"><button class="chip${conEscudo(e, k) ? '' : ' activo'}" data-tipo="${k}:bandera">Bandera</button><button class="chip${conEscudo(e, k) ? ' activo' : ''}" data-tipo="${k}:escudo">Escudo</button></div>
    ${conEscudo(e, k)
        ? `<select data-escudo="${k}" aria-label="Escudo"><option value="">Elegí el escudo</option>${opcionesEscudos(e.escudo)}</select>`
        : `<select data-bandera="${k}" aria-label="Bandera"><option value="">Elegí la bandera</option>${BANDERAS.map((b) => `<option${e.bandera === b ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`}
  </div>
  <label class="pyq-color"><input type="color" data-color="${k}" value="${e.color.toLowerCase()}"> Su color <small>(el aro y la placa)</small></label>
  <div class="pyq-letra"><label class="pyq-color"><input type="color" data-letra="${k}" value="${letraDe(e).toLowerCase()}"> La letra <small>(el nombre, en la placa)</small></label>${e.letra ? `<button type="button" class="chip" data-letra-sola="${k}">Que se elija sola</button>` : ''}</div>
</div>`;
        const celda = (k, lado) => {
            const j = jugadoresDe(ed, k)[lado];
            const foto = fotos.get(claveFoto(ed.id, k, lado));
            const e = ed.equipos[lado === 'a' ? 0 : 1];
            const lugar = rotuloDe(ed, k);
            return `<div class="pyq-celda" style="--club:${e.color}">
  <a class="pyq-foto" href="#/${M.id}/${ed.id}/foto/${k}/${lado}" aria-label="La foto de ${esc(j.nombre || 'este jugador')}">${foto ? `<img src="${foto}" alt="">` : '<span>+ Foto</span>'}</a>
  <input type="text" data-nombre="${k}:${lado}" value="${esc(j.nombre)}" placeholder="${esc(k === 'dt' ? 'SIN DT' : M.dos ? nombreEquipo(e, lado === 'a' ? 0 : 1) : 'EL JUGADOR')}" maxlength="30" aria-label="Nombre (${esc(lugar)}${M.dos ? `, ${esc(nombreEquipo(e, lado === 'a' ? 0 : 1))}` : ''})">
</div>`;
        };
        const filas = P.map(({ k }) => `<div class="pyq-duelo${M.dos ? '' : ' uno'}${esSuplente(k) ? ' suplente' : ''}"><span class="pyq-lugar">${esc(rotuloDe(ed, k))}${esSuplente(k) ? `<button type="button" class="pyq-sacar" data-sacar-suplente="${k}" aria-label="Sacar a este suplente" title="Sacar">×</button>` : ''}</span>${celda(k, 'a')}${M.dos ? `<b class="pyq-vs">VS</b>${celda(k, 'b')}` : ''}</div>`).join('');
        const { hechos, total } = cuenta(ed);
        const cuales = M.dos ? 'duelos' : 'puestos';
        const vistas = M.dos ? [['presentacion', 'Al empezar'], ['duelo', 'Un duelo'], ['final', 'Al terminar']] : [['presentacion', 'Al empezar'], ['duelo', 'En un puesto'], ['final', 'Al terminar']];
        app.innerHTML = `
<section class="pagina formacion-pagina pyq-pagina edicion-ancha">
  <div class="arriba"><a class="volver" href="#/${M.id}">${flecha} ${esc(M.titulo)}</a><p class="paso" style="margin:0">${M.rotulo}</p></div>
  <div class="duelos-cuerpo equipos-antes">
  <label class="cat-campo pyq-nombre duelos-nom"><span>Nombre de la edición</span><input type="text" id="pyq-nombre" value="${esc(ed.nombre)}" maxlength="60"></label>
  <div class="duelos-ve">
  <div class="filtros formacion-vista-modo"><span>Así se ve</span>${vistas.map(([v, t]) => `<button class="chip${vistaEstado === v ? ' activo' : ''}" data-vista="${v}">${t}</button>`).join('')}</div>
  <canvas class="formacion-vista pyq-vista" id="pyq-vista" width="1920" height="1080" aria-label="Vista previa"></canvas>
  </div>
  <div class="cat-bloques duelos-uno">
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>1</span>${M.dos ? 'Los equipos' : 'El equipo'}</h2></div>
      <p class="cat-bloque-nota">${M.dos ? 'El de la izquierda y el de la derecha: van en el cartel de arriba y en el aro de cada jugador.' : 'Va en el cartel de arriba y en el aro de cada jugador.'} Al elegir la bandera o el escudo, el color sale de ahí (lo podés cambiar).</p>
      ${M.dos ? '' : `<label class="cat-campo pyq-nombre"><span>Lo que dice el cartel</span><input type="text" id="pyq-titulo" value="${esc(ed.titulo)}" placeholder="MI 11 IDEAL" maxlength="30"></label>`}
      ${M.dos ? '' : `<div class="pyq-presenta"><span>La presentación</span><div class="filtros"><button type="button" class="chip${ed.presenta ? ' activo' : ''}" data-presenta="si" aria-pressed="${ed.presenta}">Se arma la cancha</button><button type="button" class="chip${ed.presenta ? '' : ' activo'}" data-presenta="no" aria-pressed="${!ed.presenta}">Sin presentación</button></div></div>
      <p class="cat-bloque-nota">${ed.presenta ? `Arranca con el título en grande, que sube mientras se levanta la cancha y aparecen los lugares: ${String(PRESENTA).replace('.', ',')} segundos (menos, si al primero lo nombra enseguida). Mirala en «Al empezar».` : 'Arranca directo con la cancha entera.'}</p>`}
      <div class="pyq-equipos${M.dos ? '' : ' uno'}">${equipo(ed.equipos[0], 0)}${M.dos ? equipo(ed.equipos[1], 1) : ''}</div>
    </section>
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>2</span>La formación</h2></div>
      <div class="filtros">${[...Object.keys(FORMACIONES_PYQ), ...propiasDe()].map((k) => `<button class="chip${ed.formacion === k ? ' activo' : ''}" data-formacion="${k}">${esc(formacionPorClave(k).texto)}</button>`).join('')}<button class="chip" data-otra aria-expanded="${escribiendo}">+ Otra</button><button class="chip${ed.conDT ? ' activo' : ''}" data-dt aria-pressed="${ed.conDT}">${ed.conDT ? '✓ Con DT' : 'Con DT'}</button></div>
      ${escribiendo ? `<form class="pyq-otra" id="pyq-otra"><label class="cat-campo"><span>Tu formación</span><input type="text" id="pyq-otra-texto" inputmode="numeric" placeholder="4-1-3-2" maxlength="12" autocomplete="off" enterkeyhint="done"></label><button class="boton apagado" id="pyq-otra-usar">Usarla</button><p class="cat-bloque-nota" id="pyq-otra-nota">${NOTA_OTRA}</p></form>` : ''}
      <p class="cat-bloque-nota">${M.dos ? 'Con DT, el entrenador va abajo a la derecha de la cancha, con su duelo al final' : 'Con DT, el entrenador aparece al final, cuando ya están todos, abajo a la derecha de la cancha'}. Si esta vez no hay DT, dejá su lugar vacío (o sacá «Con DT») y se juega sin él.</p>
      ${M.dos ? `<div class="pyq-pares"><span>Pares en la presentación</span><button class="chip" data-pares="-1" aria-label="Uno menos"${ed.pares <= PARES.min ? ' disabled' : ''}>−</button><b>${ed.pares}</b><button class="chip" data-pares="1" aria-label="Uno más"${ed.pares >= Math.min(PARES.max, L.length) ? ' disabled' : ''}>+</button></div>
      <p class="cat-bloque-nota">Al empezar pasan de a dos, sin nombres, de los delanteros para atrás; el último par es el de los arqueros, que se queda: es el primer duelo.</p>` : ''}
    </section>
  </div>
  <div class="cat-bloques duelos-otros">
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>3</span>${M.dos ? 'Los duelos' : 'Los jugadores'}</h2></div>
      <p class="cat-bloque-nota">${M.dos ? 'Uno por puesto, en este orden (el arquero primero).' : 'En el orden en que los nombra: el arquero, el lateral derecho, los centrales, el lateral izquierdo, los volantes y los delanteros, cada línea de derecha a izquierda.'} Escribí el nombre como querés que se lea en la placa; tocá el círculo para ponerle la foto (de la biblioteca del taller de gráficas o subida).</p>
      <div class="pyq-duelos">${filas}</div>
      ${M.dos ? '' : `${ed.suplentes.length < SUPLENTES_MAX ? '<button type="button" class="chip pyq-mas-suplente" data-mas-suplente>+ Suplente</button>' : ''}
      <p class="cat-bloque-nota">Si nombra a un suplente, sumalo acá (hasta ${SUPLENTES_MAX}). No se ve hasta que lo nombra: ahí la cámara va y aparece abajo a la izquierda. Lo podés marcar en cualquier momento, aunque falten del once.</p>`}
    </section>
    <section class="cat-bloque"><button class="ronda-texto" data-borrar>Borrar esta edición</button></section>
  </div>
  </div>
</section>
<div class="barra-abajo"><div class="barra-tanda">
  ${htmlFichas([fichaSonidos(), fichaMicrofono()])}
  <div class="barra-fila">
    <p class="contador"><b>${hechos}/${total}</b><br>${cuales} listos</p>
    <a class="boton gris${hechos === total ? '' : ' apagado'}" href="#/${M.id}/${ed.id}/video">Cargar video</a>
    <a class="boton${hechos === total ? '' : ' apagado'}" href="#/${M.id}/${ed.id}/jugar" data-jugar>A jugar</a>
  </div>
</div></div>`;
        pintarVista();
    };
    const tipoEnEdicion = {};
    // «+ Otra»: escribir la formación. Los guiones se ponen solos y «Usarla» se prende cuando los números cierran.
    const usarFormacion = (clave) => {
        cambiarEdicion(ed0.id, (ed) => (ed.formacion = clave));
        cambiarEdicion(ed0.id, (ed) => (ed.pares = Math.min(ed.pares, lugaresDe(ed).length)));
        if (!Object.hasOwn(FORMACIONES_PYQ, clave)) probadas.add(clave);
        escribiendo = false;
        pintar();
    };
    app.onsubmit = (e) => {
        if (e.target.id !== 'pyq-otra') return;
        e.preventDefault();
        const { clave } = leerFormacion(document.getElementById('pyq-otra-texto').value);
        if (clave) usarFormacion(clave);
    };
    const rondaVista = () => {
        const ed = edicionDe(ed0.id);
        const r = rondaDe(ed, fotos);
        const n = r.duelos.length;
        if (!M.dos) {
            // El 11 ideal: la cancha vacía; la cámara en el segundo puesto, ya dicho; o todos dichos, ya alejada.
            const orden = todosIdeal(r);
            if (vistaEstado === 'presentacion') return { r, t: r.presenta ? PRESENTA + 0.1 : 0.3, desde: r.presenta ? 0 : null };
            const hasta = vistaEstado === 'duelo' ? 2 : orden.length;
            r.aciertos = momentosIdeal(r, orden.slice(0, hasta).map((k) => ({ k, cat: 0, momento: 0 })));
            if (vistaEstado === 'duelo') return { r, t: r.aciertos[1].momento + 0.4 };
            return { r, t: alejaIdeal(r, r.aciertos) + ALEJA + 1 };
        }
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
        const { r, t, desde = null } = rondaVista();
        await prepararPanYQueso(r);
        if (yo !== turno || !lienzo.isConnected) return;
        const x = lienzo.getContext('2d');
        if (desde === null || !mirar || matchMedia('(prefers-reduced-motion: reduce)').matches) return M.dibujar(x, t, r, r.aciertos);
        // La presentación se ve andando, una vez.
        mirar = false;
        const t0 = performance.now();
        const cuadro = () => {
            if (yo !== turno || !lienzo.isConnected) return;
            const va = Math.min(t, desde + (performance.now() - t0) / 1000);
            M.dibujar(x, va, r, r.aciertos);
            if (va < t) requestAnimationFrame(cuadro);
        };
        cuadro();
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
            mirar = true;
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
        if (b.dataset.formacion) return usarFormacion(b.dataset.formacion);
        if (b.dataset.otra !== undefined) {
            escribiendo = !escribiendo;
            pintar();
            return document.getElementById('pyq-otra-texto')?.focus();
        }
        if (b.dataset.masSuplente !== undefined) {
            const id = `sup-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
            cambiarEdicion(ed0.id, (ed) => ed.suplentes.push({ id, nombre: '' }));
            pintar();
            return document.querySelector(`[data-nombre="${id}:a"]`)?.focus();
        }
        if (b.dataset.sacarSuplente) {
            const id = b.dataset.sacarSuplente;
            cambiarEdicion(ed0.id, (ed) => (ed.suplentes = ed.suplentes.filter((x) => x.id !== id)));
            fotos.delete(claveFoto(ed0.id, id, 'a'));
            pintar();
            const clave = claveFoto(ed0.id, id, 'a');
            return Promise.all([borrarFoto(clave), borrarFoto(claveEntera(clave))]).catch(() => {});
        }
        if (b.dataset.letraSola !== undefined) {
            cambiarEdicion(ed0.id, (ed) => delete ed.equipos[b.dataset.letraSola].letra);
            return pintar();
        }
        if (b.dataset.presenta) {
            cambiarEdicion(ed0.id, (ed) => (ed.presenta = b.dataset.presenta === 'si'));
            vistaEstado = 'presentacion';
            mirar = true;
            return pintar();
        }
        if (b.dataset.dt !== undefined) {
            cambiarEdicion(ed0.id, (ed) => (ed.conDT = !ed.conDT));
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
            const lista = `#/${M.id}`;
            location.hash = lista;
            avisarBorrado(`Se borró «${ed.nombre}»`, async () => {
                await recuperarItem(item.id);
                if (location.hash === lista) pantallaEdiciones(app);
            });
        }
    };
    app.oninput = (e) => {
        const t = e.target;
        if (t.id === 'pyq-otra-texto') {
            const limpio = (t.value.match(/\d/g) ?? []).join('-');
            // Al borrar, se va el guion con su número; si no, queda siempre prolija.
            if (t.value !== limpio) t.value = limpio;
            const { clave, error } = leerFormacion(t.value);
            document.getElementById('pyq-otra-usar').classList.toggle('apagado', !clave);
            document.getElementById('pyq-otra-nota').textContent = clave ? `${formacionPorClave(clave).texto}: ${lugaresDe({ formacion: clave }).length} jugadores, con el arquero.` : error || NOTA_OTRA;
            return;
        }
        if (t.id === 'pyq-nombre') cambiarEdicion(ed0.id, (ed) => (ed.nombre = t.value));
        else if (t.id === 'pyq-titulo') cambiarEdicion(ed0.id, (ed) => (ed.titulo = t.value));
        else if (t.dataset.nombre) {
            const [k, lado] = t.dataset.nombre.split(':');
            cambiarEdicion(ed0.id, (ed) => (jugadoresDe(ed, k)[lado].nombre = t.value));
            const ed = edicionDe(ed0.id);
            const { hechos, total } = cuenta(ed);
            const cont = app.querySelector('.barra-fila .contador b');
            if (cont) cont.textContent = `${hechos}/${total}`;
            for (const a of app.querySelectorAll('.barra-fila .boton')) a.classList.toggle('apagado', hechos !== total);
        } else if (t.dataset.equipo !== undefined) cambiarEdicion(ed0.id, (ed) => (ed.equipos[t.dataset.equipo][t.dataset.campo] = t.value));
        else if (t.dataset.color !== undefined) {
            cambiarEdicion(ed0.id, (ed) => (ed.equipos[t.dataset.color].color = t.value));
            t.closest('.pyq-equipo')?.style.setProperty('--club', t.value);
            const letra = t.closest('.pyq-equipo')?.querySelector('[data-letra]');
            if (letra) letra.value = letraDe(edicionDe(ed0.id).equipos[t.dataset.color]).toLowerCase();
        } else if (t.dataset.letra !== undefined) cambiarEdicion(ed0.id, (ed) => (ed.equipos[t.dataset.letra].letra = t.value));
        else return;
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
        if (t.dataset.color !== undefined || t.dataset.letra !== undefined) pintar();
    };
}

// ---------- La foto de un jugador ----------
// Se guarda como siempre, en su círculo (`clave`), y al lado con qué encuadre salió (`ajuste`: { w, h, A, A0, luz } y,
// si es de la biblioteca, `taller`: de quién). La subida queda además entera, en `entera:<clave>`, para poder ajustarla
// otra vez. Las de antes del 22/12/2026 solo tienen el círculo: se ajustan a partir de él (`recortada`).
let buscarFoto = '';
let guardarFotoYa = null; // lo que falta guardar de la foto que se está ajustando (al irse de la pantalla)
async function fotoParaAjustar(clave) {
    const g = (await fotosQueEmpiezan(clave)).find((f) => f.clave === clave);
    if (!g) return null;
    const ya = g.ajuste ?? null;
    const deTaller = ya?.taller ? await ajustableDelTaller(ya.taller, ya) : null;
    if (deTaller) return { f: deTaller, taller: ya.taller };
    const entera = ya && !ya.taller ? await fotoComoImagen(claveEntera(clave)) : null;
    if (entera) return { f: await ajustableDe(entera, ya), recortada: ya.recortada };
    const circulo = await fotoComoImagen(clave);
    return { f: await ajustableDe(circulo), entera: circulo, recortada: true }; // al ajustarla se guarda como entera
}
// Va primero el círculo: la pantalla que sigue ya lo lee cambiado.
function guardarAjustada(clave, { f, taller, entera, recortada }) {
    const ajuste = { w: f.w, h: f.h, A: f.A, A0: f.A0, luz: f.luz, ...(taller ? { taller } : {}), ...(recortada ? { recortada } : {}) };
    const circulo = guardarFoto(clave, circuloAjustado(f), { fecha: Date.now(), ajuste });
    const otra = entera ? guardarFoto(claveEntera(clave), entera, { fecha: Date.now() }) : taller ? borrarFoto(claveEntera(clave)) : null;
    return Promise.all([circulo, otra?.catch(() => {})]); // sin lugar para la entera, queda el círculo
}
function pantallaFoto(app, ed, k, lado) {
    const cual = lado === 'a' ? 0 : 1;
    const e = ed.equipos[cual];
    const clave = claveFoto(ed.id, k, lado);
    const volver = `#/${M.id}/${ed.id}`;
    const toque = matchMedia('(pointer: coarse)').matches;
    const biblioteca = jugadoresDelTaller().sort((a, b) => sinTildes(a.nombre).localeCompare(sinTildes(b.nombre)));
    const pasa = (j) => !buscarFoto || sinTildes(j.nombre).includes(sinTildes(buscarFoto));
    app.innerHTML = `
<section class="pagina formacion-pagina pyq-pagina-foto sumar-ancha">
  <div class="arriba"><a class="volver" href="${volver}">${flecha} ${esc(ed.nombre)}</a><p class="paso" style="margin:0">${M.rotulo}</p></div>
  <h1 class="titulo">${esc(rotuloDe(ed, k))}</h1>
  <p class="bajada">${esc(nombreEquipo(e, cual))}${e.anio.trim() ? ` ${esc(e.anio.trim())}` : ''}</p>
  <div class="pyq-foto-arriba pyq-ajuste">
    <div class="foto-ajuste" id="pyq-ajuste"></div>
    <div class="pyq-foto-datos">
      <label class="cat-campo"><span>Nombre en la placa</span><input type="text" id="pyq-foto-nombre" value="${esc(jugadoresDe(ed, k)[lado].nombre)}" maxlength="30"></label>
      <div class="pyq-foto-botones"><label class="boton gris pyq-subir"><span id="pyq-subir-texto">Subir foto</span><input type="file" accept="image/*" id="pyq-subir" hidden></label><button class="boton gris" data-sacar hidden>Sacar la foto</button></div>
      <p class="cat-bloque-nota" id="pyq-foto-estado" aria-live="polite"></p>
      <a class="boton" href="${volver}" id="pyq-foto-listo">Listo</a>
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
    // El ajuste, sobre la ficha tal como sale en el video: con su aro, su insignia y la placa, que tapa la parte de abajo.
    const eq = equipoDeRonda(e, cual);
    const p = esSuplente(k) ? null : fichasDe({ formacion: ed.formacion, conDT: true }).at(k === 'dt' ? -1 : k);
    const letra = p ? p.tam / p.r : 0.38;
    const nombre = () => document.getElementById('pyq-foto-nombre')?.value ?? '';
    let actual = null; // { f, taller?, entera?, recortada? }
    let espera = 0;
    const guardarYa = () => {
        clearTimeout(espera);
        if (!espera || !actual) return null;
        espera = 0;
        const x = actual;
        const pedido = guardarAjustada(clave, x).catch(() => decir('No se pudo guardar el cambio: el celular no tiene lugar.', true));
        actual = { ...x, entera: null };
        return pedido;
    };
    guardarFotoYa = guardarYa;
    const ajuste = montarAjuste(document.getElementById('pyq-ajuste'), {
        marco: { ancho: 3.1, alto: 2.5, x: 1.55, y: 1.2 },
        dibujar: (c, x, y, r, foto) => PIEZAS.ficha(c, x, y, r, { nombre: nombre() }, eq, { tam: letra * r, py: y + r * 0.86, foto, dt: k === 'dt', sup: esSuplente(k), tope: r * 2.5 }),
        alCambiar: () => {
            clearTimeout(espera);
            espera = setTimeout(guardarYa, 400);
        }
    });
    prepararPanYQueso({ equipos: [eq] }).then(ajuste.pintar);
    const mostrar = (x) => {
        if (!document.getElementById('pyq-ajuste')) return;
        actual = x;
        ajuste.poner(x?.f ?? null);
        app.querySelector('[data-sacar]').hidden = !x;
        document.getElementById('pyq-subir-texto').textContent = x ? 'Subir otra' : 'Subir foto';
        decir(!x ? 'Subí una foto o elegila de la biblioteca. La subida se acomoda sola y después la ajustás acá.'
            : `${toque ? 'Movela con un dedo; con dos, agrandala o girala.' : 'Arrastrala para moverla; con − + cambia el tamaño y con ↺ ↻ la girás.'} Se guarda sola.${x.recortada ? ' Esta quedó recortada de antes: primero agrandala y después movela. Para verla entera, subila de nuevo.' : ''}${x.taller ? ' La del taller no cambia.' : ''}`);
    };
    mostrar(null);
    fotoParaAjustar(clave).then((x) => x && !actual && mostrar(x)).catch(() => decir('No se pudo abrir la foto. Subila de nuevo.', true));
    const ponerNombre = (n) => {
        const campo = document.getElementById('pyq-foto-nombre');
        if (campo && !campo.value.trim() && n) {
            campo.value = n.toUpperCase();
            cambiarEdicion(ed.id, (x) => (jugadoresDe(x, k)[lado].nombre = campo.value));
        }
    };
    // Una nueva: la guarda y devuelve lo que se muestra, o null si no se pudo.
    const usar = async (pedido) => {
        decir('Preparando la foto…');
        clearTimeout(espera);
        espera = 0;
        try {
            const x = await pedido;
            if (!x?.f) throw new Error();
            await guardarAjustada(clave, x);
            return { ...x, entera: null };
        } catch {
            decir('No se pudo usar esta foto. Probá con otra.', true);
            return null;
        }
    };
    app.onclick = async (ev) => {
        const t = ev.target.closest('[data-taller]');
        if (t) {
            // De la biblioteca ya viene ajustada: vuelve a la edición. Para tocarla, se entra otra vez a su foto.
            const id = t.dataset.taller;
            if (!(await usar(ajustableDelTaller(id).then((f) => ({ f, taller: id }))))) return;
            ponerNombre(biblioteca.find((x) => x.id === id)?.nombre);
            location.hash = volver;
            return;
        }
        if (ev.target.closest('[data-sacar]')) {
            clearTimeout(espera);
            espera = 0;
            await Promise.all([borrarFoto(clave), borrarFoto(claveEntera(clave))]);
            return mostrar(null);
        }
    };
    app.oninput = (ev) => {
        if (ev.target.id === 'pyq-foto-nombre') {
            cambiarEdicion(ed.id, (x) => (jugadoresDe(x, k)[lado].nombre = ev.target.value));
            ajuste.pintar();
        }
        if (ev.target.id === 'pyq-buscar') {
            buscarFoto = ev.target.value;
            for (const b of app.querySelectorAll('[data-taller]')) b.hidden = !pasa(biblioteca.find((j) => j.id === b.dataset.taller) ?? { nombre: '' });
        }
    };
    app.onchange = async (ev) => {
        const archivo = ev.target.id === 'pyq-subir' ? ev.target.files?.[0] : null;
        if (!archivo) return;
        ev.target.value = '';
        const x = await usar(ajustableDeArchivo(archivo).then((f) => ({ f, entera: f.blob })));
        if (x) mostrar(x);
    };
}

// ---------- El juego (acostado) ----------
let juego = null;
let guardando = 0;
function apagarSiSeFue() {
    if (!juego && !guardando) apagarMicrofono();
}
export function salirDePanYQueso() {
    guardarFotoYa?.();
    guardarFotoYa = null;
    salirDeCargarVideo();
    if (!juego) return;
    cancelAnimationFrame(juego.cuadro ?? 0);
    removeEventListener('resize', acomodar);
    visualViewport?.removeEventListener('resize', acomodar);
    document.body.style.overflow = '';
    juego = null;
    apagarSiSeFue();
}
// zoom: cuándo se tocó ACERCAR en el 11 ideal (zoomSolo: no se tocó; se acercó con el primer LO DIJO).
const anotacionNueva = () => ({ elegidos: [], fin: 0, ronda: null, zoom: 0, zoomSolo: false });

function jugar(app, ed) {
    const g = { ed, base: { ...rondaDe(ed, new Map()), enVivo: true }, anota: anotacionNueva(), t0: performance.now(), listo: false, efectos: null };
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
    <a href="#/${M.id}/${ed.id}">Volver a la edición</a>
  </div>
</div>`;
    app.onclick = tocar;
    addEventListener('resize', acomodar);
    visualViewport?.addEventListener('resize', acomodar);
    acomodar();
    empezarPista(M.id);
    mostrarMarca();
    pintarCostados();
    // Con las fotos listas arranca la presentación (desde ahí cuentan los tiempos).
    fotosDe(ed.id)
        .catch(() => new Map())
        .then((fotos) => {
            g.base = { ...rondaDe(ed, fotos), enVivo: true };
            return prepararPanYQueso(g.base).catch(() => {});
        })
        .then(() => {
            if (juego !== g) return;
            g.listo = true;
            g.t0 = performance.now();
            pintarCostados();
        });
    const mueve = soloSiSeMueve(8); // la batería: quieto, casi no se dibuja
    const cuadro = () => {
        if (juego !== g) return;
        g.cuadro = requestAnimationFrame(cuadro);
        const lienzo = document.getElementById('tablero-vivo');
        if (!g.listo || !lienzo) return;
        const r = rondaViva(g), t = (performance.now() - g.t0) / 1000;
        if (!mueve(t, r)) return;
        M.dibujar(lienzo.getContext('2d'), t, r, r.aciertos);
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
    const base = g.anota.zoom ? { ...g.base, zoom: s(g.anota.zoom) } : g.base;
    // A uno que no se esperaba (un suplente, o el primero sin haber acercado) la cámara lo va a buscar: aparece cuando llega.
    let antes = -Infinity; // en el orden en que se tocaron, aunque a uno la cámara lo haya tenido que ir a buscar
    const marcas = g.anota.elegidos.map((x) => ({ k: x.k, cat: x.cat, momento: (antes = Math.max(antes + 0.001, s(x.hora) + (x.tarde || 0))) }));
    return { ...base, aciertos: conMomentos(base, marcas), fin: g.anota.fin ? s(g.anota.fin) : Infinity };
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
    // El 11 ideal: ACERCAR, cuando quiere que la cámara deje la cancha entera y vaya al primero.
    if (accion === 'acercar' && !fin && g.listo && !M.dos) {
        if (g.anota.zoom || (performance.now() - g.t0) / 1000 < ENTRA_IDEAL) return;
        g.anota.zoom = performance.now();
        return pintarCostados();
    }
    // El 11 ideal: LO DIJO, el que va, o un suplente, cuando sea; seguidos, si los nombra rápido. Si todavía no se acercó, se
    // acerca ahí.
    if (accion === 'dijo' && !fin && g.listo && !M.dos) {
        const k = Number(e.target.closest('[data-k]')?.dataset.k);
        const dichos = new Set(g.anota.elegidos.map((x) => x.k));
        if (!todosIdeal(g.base).includes(k) || dichos.has(k)) return;
        const hora = performance.now(), ultimo = g.anota.elegidos.at(-1);
        const lejos = !g.anota.zoom, otro = esperaIdeal(g.base, dichos) !== k;
        if ((hora - g.t0) / 1000 < ENTRA_IDEAL || (ultimo && hora - ultimo.hora < 350)) return; // un doble toque sin querer no cuenta
        g.otro = false;
        if (lejos) Object.assign(g.anota, { zoom: hora, zoomSolo: true });
        g.anota.elegidos.push({ k, cat: 0, hora, tarde: lejos ? ZOOM_IDEAL + MIN_IDEAL : !ultimo ? Math.max(otro ? VA_A_BUSCARLO : 0, (g.anota.zoom - hora) / 1000 + ZOOM_IDEAL + MIN_IDEAL) : otro ? VA_A_BUSCARLO : 0 });
        sonar('si');
        if (g.anota.elegidos.length === todosIdeal(g.base).length) terminar(g, true);
        return pintarCostados();
    }
    if (accion === 'a-otro' && !fin && g.listo && !M.dos) {
        g.otro = !g.otro;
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
        empezarPista(M.id);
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
    g.anota.fin = completo && ultimo ? g.t0 + finCompleto(r, r.aciertos) * 1000 : performance.now();
    if (M.dos) {
        const [a, b] = [0, 1].map((cat) => g.anota.elegidos.filter((x) => x.cat === cat).length);
        anotarResultado(`${g.base.equipos[0].nombre} ${a} · ${g.base.equipos[1].nombre} ${b}`);
    } else anotarResultado(`Dijo ${g.anota.elegidos.length} de ${todosIdeal(g.base).length}`);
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
const letraDeBoton = (e) => e.letra ?? (claro(e.color) ? '#0B0B0B' : '#FFFFFF');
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
    const tanteo = M.dos ? `<p class="tanteo pyq-tanteo" style="--club:${ea.color}">${cuenta[0]}</p><p class="tanteo pyq-tanteo" style="--club:${eb.color}">${cuenta[1]}</p>` : `<p class="tanteo bien">✓ ${k}</p>`;
    // El lugar del duelo (o del puesto) que va: el de la formación, o el del DT.
    const lugares = formacionPorClave(g.base.formacion).lugares;
    const nF = lugares.length;
    const lugarDe = (i) => (i >= nF ? LUGAR_DT : lugares[i]);
    const marcar = ronda?.estado === 'guardada' ? `<a class="grande marcar" href="#/rondas/${encodeURIComponent(ronda.id)}">${iconoOnda}MARCAR<small>Y VIDEO</small></a>`
        : ronda?.estado === 'guardando' ? `<button class="grande marcar" disabled>${iconoOnda}<small>GUARDANDO</small></button>` : '';
    const izq = fin
        ? marcar + (ef?.archivo
            ? `<p class="club-corto">EFECTOS</p>${soloEnviar(ef.archivo) ? '' : `<button class="grande efectos" data-accion="bajar">${iconoBajar}BAJAR</button>`}${puedeCompartir(ef.archivo) ? `<button class="grande efectos" data-accion="compartir">${iconoCompartir}ENVIAR</button>` : ''}`
            : '<span class="relleno"></span>')
        : '<span class="relleno"></span>';
    const insignia = (e) => (e.img ? `<img src="${e.img}" alt="" class="${e.tipo === 'escudo' ? 'escudo' : ''}">` : '');
    document.getElementById('izq').innerHTML = `
<a class="cuadrado" href="#/${M.id}/${g.ed.id}" aria-label="Volver a la edición">${flecha}</a>
${tanteo}${conMicrofono() ? htmlIndicador() : ''}${izq}`;
    let der;
    if (fin) der = `<p class="formacion-cuenta"><b>${k === n ? 'COMPLETO' : `${k} DE ${n}`}</b></p><span class="relleno"></span><div class="formacion-botones"><button class="grande si" data-accion="otro">${iconoOtro}OTRO HINCHA</button></div>`;
    else if (!M.dos) {
        // El 11 ideal: el que va, con LO DIJO, y aparte cada suplente que falta (los puede decir en cualquier momento).
        const dichos = new Set(g.anota.elegidos.map((x) => x.k));
        const orden = ordenIdeal(g.base), faltan = orden.filter((x) => !dichos.has(x));
        const banco = suplentesIdeal(g.base).filter((x) => !dichos.has(x));
        const i = faltan[0] ?? banco.shift();
        const j = g.base.duelos[i]?.a;
        const cuentaPuesto = faltan.length ? `<b>PUESTO ${orden.length - faltan.length + 1}/${orden.length}</b> <span>${esc(puestoCorto(lugarDe(i)).toUpperCase())}</span>` : '<b>SUPLENTE</b>';
        const suplentes = banco.length ? `<div class="pyq-suplentes">${banco.map((x) => `<button data-accion="dijo" data-k="${x}"${g.listo ? '' : ' disabled'}><small>SUPLENTE</small>${esc(g.base.duelos[x].a.nombre)}</button>`).join('')}</div>` : '';
        // Nombró a otro antes que al que va: se abre la lista y se toca el suyo.
        const otros = faltan.slice(1);
        const abierta = g.otro && otros.length > 0;
        const acercar = g.anota.zoom || abierta ? '' : `<button class="pyq-acercar" data-accion="acercar"${g.listo ? '' : ' disabled'}>ACERCAR<small>cuando quieras el zoom</small></button>`;
        const lista = abierta ? `<div class="pyq-suplentes pyq-lista">${otros.map((x) => `<button data-accion="dijo" data-k="${x}"${g.listo ? '' : ' disabled'}><small>${esc(puestoCorto(lugarDe(x)).toUpperCase())}</small>${esc(g.base.duelos[x].a.nombre)}</button>`).join('')}</div>` : '';
        const aOtro = otros.length ? `<button class="pyq-a-otro" data-accion="a-otro" aria-expanded="${abierta}"${g.listo ? '' : ' disabled'}>${abierta ? 'CERRAR' : 'DIJO A OTRO'}</button>` : '';
        der = abierta ? `<p class="formacion-cuenta"><b>¿A QUIÉN DIJO?</b></p>${lista}${aOtro}` : `<p class="formacion-cuenta">${cuentaPuesto}</p>${acercar}<button class="pyq-elegir pyq-dijo" data-accion="dijo" data-k="${i}" style="--club:${ea.color};--letra:${letraDeBoton(ea)}"${g.listo ? '' : ' disabled'}>${insignia(ea)}<span><b>${esc(j?.nombre ?? '')}</b><small>LO DIJO</small></span></button>${aOtro}${suplentes}<div class="formacion-botones pyq-botones"><button class="grande volver" data-accion="volver"${k ? '' : ' disabled'}>${iconoVolver}VOLVER</button><button class="grande sigue" data-accion="terminar"${g.listo ? '' : ' disabled'}>${iconoFin}TERMINAR</button></div>`;
    } else {
        const lugar = lugarDe(k);
        const boton = (cat) => {
            const e = g.base.equipos[cat];
            const j = g.base.duelos[k][cat ? 'b' : 'a'];
            return `<button class="pyq-elegir" data-accion="elegir" data-cat="${cat}" style="--club:${e.color};--letra:${letraDeBoton(e)}"${g.listo ? '' : ' disabled'}>${insignia(e)}<span><b>${esc(j.nombre)}</b><small>${esc(e.nombre)}${e.anio ? ` ${esc(e.anio)}` : ''}</small></span></button>`;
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
    const { enVivo, ...deLaRonda } = g.base; // en la ronda guardada ya se sabe cuándo dijo a cada uno
    const base = { ...deLaRonda, entra, ...(a.zoom && !a.zoomSolo ? { zoom: Math.max(deLaRonda.presenta ? entra + PRESENTA : 0, seg(a.zoom)) } : {}) }; // si tocó ACERCAR durante la presentación, se acercó al terminar
    // Cada elección, cuando el hincha lo dijo (el toque, menos lo que tarda el dedo), pero nunca antes de que se vea
    // su duelo.
    const marcas = a.elegidos.map((x) => {
        const toque = seg(x.hora);
        return { k: x.k, cat: x.cat, toque, momento: toque - ADELANTO, movido: false };
    });
    const aciertos = conMomentos(base, marcas);
    const completo = aciertos.length === base.duelos.length;
    const fin = completo ? Math.round(finCompleto(base, aciertos) * 1000) / 1000 : seg(a.fin);
    const eventos = (p?.eventos ?? []).map((e) => ({ ...e }));
    const formato = M.id; // por si en estos segundos se abre el otro formato
    const esta = { estado: 'guardando' };
    a.ronda = esta;
    guardando += 1;
    const finHora = a.fin;
    setTimeout(async () => {
        const audio = conMicrofono() ? audioEntre(inicio - 4000, finHora + 4500) : null;
        if (!juego || juego.anota === a) terminarRondaMicrofono();
        guardando -= 1;
        apagarSiSeFue();
        const ronda = { ...base, id: `${formato}-${fecha}`, fecha, pista: p?.id ?? null, nombre: await nombreNuevo(fecha), aciertos, fin, eventos, video: false };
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
// La pantalla de js/cargar-video.js, con los duelos (o los puestos) en orden. En el pan y queso, en cada duelo se toca
// el equipo del que eligió el hincha; en el 11 ideal, LO DIJO cuando nombra al del puesto que va. Todo aparece un poco
// antes de la primera marca (en Rondas se corre con la raya «Aparece»).
async function cargarVideo(app, ed) {
    const hash = location.hash;
    const fotos = await fotosDe(ed.id).catch(() => new Map());
    if (location.hash !== hash) return; // se fue mientras cargaban las fotos
    const base = rondaDe(ed, fotos);
    const P = deJuego(ed);
    const nF = lugaresDe(ed).length;
    const lugar = (k) => rotuloDe(ed, k);
    const banco = suplentesDe(ed);
    // El lugar en la ronda: el DT va después de los once y, después, los suplentes.
    const indice = (k) => (k === 'dt' ? nF : esSuplente(k) ? nF + (conDTDe(ed) ? 1 : 0) + banco.findIndex((x) => x.id === k) : k);
    const comun = {
        juego: M.id,
        rotulo: M.rotulo,
        volver: { texto: ed.nombre, hash: `#/${M.id}/${ed.id}` },
        cara: (j) => j.foto ?? '',
        queAparece: null,
        termina: true,
        tablero: { ancho: 1920, alto: 1080 },
        preparar: (r) => prepararPanYQueso(r),
        dibujar: (c, t, r) => M.dibujar(c, t, r, r.aciertos)
    };
    if (!M.dos) {
        const lista = P.map(({ k }) => ({ q: k, nombre: base.duelos[indice(k)].a.nombre, detalle: lugar(k), foto: base.duelos[indice(k)].a.foto }));
        const antes = ENTRA_IDEAL + ZOOM_IDEAL + MIN_IDEAL; // lo mínimo que se ve la cancha antes del primero
        // Cada marca dice a quién nombró: { q: su lugar en la edición (0 a 10, 'dt' o el id del suplente) }.
        const quien = (q) => lista.find((x) => String(x.q) === String(q));
        const falta = (marcas) => lista.filter((x) => !marcas.some((m) => String(m.d.q) === String(x.q)));
        const color = base.equipos[0].color, letra = letraDeBoton(base.equipos[0]);
        const botones = (marcas) => {
            const quedan = falta(marcas), va = quedan.find((x) => !esSuplente(x.q));
            // Los demás de la formación, por si nombra a otro antes que al que va (PF, 23/12/2026: «dice un mediocampista, después el
            // delantero y después el mediocampista»).
            return { va, suplentes: quedan.filter((x) => esSuplente(x.q)), otros: quedan.filter((x) => !esSuplente(x.q) && x !== va) };
        };
        const marcar = (x, ctx) => x && ctx.marcar({ q: x.q });
        // La cámara (PF, 23/12/2026), dos marcas más, que se corren y se deshacen como las otras: { camara: 'sigue' }, va al
        // que sigue (antes del primero, es el zoom), y { camara: 'repaso' }, se abre y muestra cómo quedó esa parte.
        const deCamara = (m) => m?.d?.camara;
        const nombrado = (ctx) => ctx.marcas.filter((m) => !deCamara(m) && m.momento <= ctx.t).at(-1);
        const moverCamara = (que, ctx) => {
            const u = nombrado(ctx);
            if (que === 'repaso' && !u) return ctx.avisar('El repaso va después de que nombra a alguien.');
            // Una de cada una por jugador: si ya estaba, se corre hasta acá.
            const i = ctx.marcas.indexOf(u);
            let j = i + 1;
            while (j < ctx.marcas.length && deCamara(ctx.marcas[j])) j++;
            const ya = ctx.marcas.slice(i + 1, j).find((m) => deCamara(m) === que);
            if (ya) ctx.sacar(ya);
            if (!ctx.marcar({ camara: que }) && ya) ctx.marcas.splice(i + 1, 0, ya), ctx.marcas.sort((x, y) => x.momento - y.momento);
        };
        const aQuien = (ctx) => {
            const sigue = ctx.marcas.find((m) => !deCamara(m) && m.momento > ctx.t);
            return (sigue ? quien(sigue.d.q) : botones(ctx.marcas).va)?.nombre ?? '';
        };
        return abrirCargarVideo(app, {
            ...comun,
            lista,
            botones: [],
            // La cancha está entera desde el principio del video (o desde que se marca) y se acerca donde se marca, con ACERCAR en el panel.
            momentos: [
                { id: 'zoom', oculto: true, texto: 'ACERCAR', linea: 'se acerca' },
                base.presenta
                    ? { id: 'cancha', texto: 'ARRANCA LA PRESENTACIÓN', tecla: 'A', linea: 'presentación', que: 'Si no lo marcás, arranca con el video' }
                    : { id: 'cancha', texto: 'APARECE LA CANCHA', tecla: 'A', linea: 'aparece la cancha', que: 'Si no lo marcás, está desde el principio del video' }
            ],
            // Su propio panel: LO DIJO, para el que va, y un botón por cada suplente, que se pueden decir en cualquier momento.
            libre: {
                html: (ctx) => {
                    const { va, suplentes, otros } = botones(ctx.marcas);
                    const botonCamara = () => {
                        const ya = nombrado(ctx), otro = aQuien(ctx);
                        const [que, detalle] = !ya ? ['ACERCAR', otro ? `a ${otro}` : 'la cámara'] : otro ? ['PASAR', `a ${otro}`] : ['ALEJAR', 'la cancha entera'];
                        return `<div class="cat-botones pyq-camaras"><button type="button" class="cat-categoria pyq-camara" data-camara="sigue"><kbd>Z</kbd>${que}<small>${esc(detalle)}</small></button><button type="button" class="cat-categoria pyq-camara" data-camara="repaso"${ya ? '' : ' disabled'}><kbd>R</kbd>REPASO<small>cómo va quedando</small></button></div>`;
                    };
                    const boton = (x, texto, tecla, estilo) => `<button type="button" class="cat-categoria" data-dijo="${esc(x.q)}" style="${estilo}"><kbd>${tecla}</kbd>${texto}<small>${esc(x.nombre)}</small></button>`;
                    return `<div class="cat-botones pyq-marcar">${va ? boton(va, 'LO DIJO', 1, `--club:${color};color:${letra};text-shadow:none`) : ''}${suplentes.map((x, i) => boton(x, 'SUPLENTE', i + 2, '--club:#1b2a21')).join('')}${va || suplentes.length ? '' : '<p class="cat-bloque-nota">Ya están todos. Tocá «Guardar y ajustar».</p>'}</div>${otros.length ? `<div class="pyq-otros"><span>¿Dijo a otro?</span>${otros.map((x) => `<button type="button" class="chip" data-dijo="${esc(x.q)}" title="${esc(x.detalle)}">${esc(x.nombre)}</button>`).join('')}</div>` : ''}${botonCamara()}`;
                },
                tocar: (e, ctx) => (e.target.closest('[data-camara]') ? moverCamara(e.target.closest('[data-camara]').dataset.camara, ctx) : marcar(quien(e.target.closest('[data-dijo]')?.dataset.dijo), ctx)),
                tecla: (k, ctx) => {
                    const que = { z: 'sigue', r: 'repaso' }[k.toLowerCase()];
                    if (que) return moverCamara(que, ctx), true;
                    const { va, suplentes } = botones(ctx.marcas);
                    const x = k === '1' ? va : suplentes[Number(k) - 2];
                    if (!/^[1-6]$/.test(k) || !x) return false;
                    marcar(x, ctx);
                    return true;
                },
                de: (m) => (deCamara(m) ? { texto: deCamara(m) === 'repaso' ? 'repaso' : 'pasa', detalle: 'la cámara', color: '#ffd34d' } : { texto: quien(m.d.q)?.nombre ?? '?', detalle: quien(m.d.q)?.detalle ?? '', color: esSuplente(m.d.q) ? '#FFFFFF' : color }),
                sirve: (m) => Boolean(deCamara(m)) || Boolean(quien(m.d.q)),
                // Las de antes de los suplentes iban de a una, en el orden de la lista.
                deAntes: (m) => (m.tipo === 'si' && lista[m.k] ? { q: lista[m.k].q } : null)
            },
            textos: {
                bajada: `Para un video que ya grabaste. Lo mirás con la cancha al lado: arranca ${base.presenta ? 'con la presentación, queda entera' : 'entera'} y se acerca donde vos querés. Cada vez que el hincha nombra al del puesto que va, tocás LO DIJO: la cámara se queda con él hasta el que sigue y, al terminar cada parte, repasa cómo quedó. Después lo ajustás en Rondas y armás el video.`,
                nota: 'Son los puestos en el orden de la cámara: el arquero, el lateral derecho, los centrales, el lateral izquierdo, los volantes y los delanteros. Si nombra a otro antes, tocás su nombre y listo.',
                paso1: `Cuando nombra al que va, LO DIJO${banco.length ? '; si es un suplente, el suyo' : ''}. La cámara se queda con él y pasa sola al que sigue; si querés manejarla vos, los amarillos`,
                va: (marcas) => {
                    const { va, suplentes } = botones(marcas);
                    return va ? `Ahora va: ${va.nombre}` : suplentes.length ? 'Falta el suplente' : 'Están todos';
                },
                teclas: `<kbd>Z</kbd> la cámara va al que sigue · <kbd>R</kbd> repaso · <kbd>1</kbd> lo dijo${banco.length ? ' · <kbd>2</kbd> el suplente' : ''}`,
                sola: () => 'Si no la marcás, termina 3 s después del último'
            },
            ronda: ({ aciertos, final, momentos }) => {
                const marcas = [];
                // El zoom de lo que se estaba marcando antes de que fuera una marca más.
                const todas = [...aciertos, ...(Number.isFinite(momentos?.zoom) ? [{ d: { camara: 'sigue' }, momento: momentos.zoom }] : [])].sort((x, y) => x.momento - y.momento);
                let zoom;
                for (const a of todas) {
                    const u = marcas.at(-1);
                    if (deCamara(a) === 'repaso') u && (u.repaso ??= a.momento);
                    else if (deCamara(a)) u ? (u.pasa ??= a.momento) : (zoom ??= a.momento);
                    else if (quien(a.d.q)) marcas.push({ k: indice(quien(a.d.q).q), cat: 0, toque: a.toque, momento: a.momento, movido: false });
                }
                const primera = marcas.length ? Math.min(...marcas.map((x) => x.momento)) : Infinity;
                // Con presentación, tiene que entrar antes de que la cámara se acerque (si hay lugar).
                const conPres = Math.min(primera - ZOOM_IDEAL - MIN_IDEAL, zoom ?? Infinity) - PRESENTA_MIN;
                const r = { ...base, entra: Math.max(0, Math.min(momentos?.cancha ?? 0, base.presenta && conPres >= 0 ? conPres : primera - antes)), ...(Number.isFinite(zoom) ? { zoom } : {}) };
                r.aciertos = momentosIdeal(r, marcas);
                r.fin = r.aciertos.length === lista.length ? Math.max(final < 1e8 ? final : 0, finCompleto(r, r.aciertos)) : final;
                return r;
            }
        });
    }
    const lista = P.map(({ k }) => {
        const d = base.duelos[indice(k)];
        return { nombre: `${d.a.nombre} o ${d.b.nombre}`, detalle: lugar(k), foto: d.a.foto };
    });
    const presentacion = inicioDuelos({ ...base, entra: 0 });
    return abrirCargarVideo(app, {
        ...comun,
        lista,
        botones: base.equipos.map((e, cat) => ({ cat: cat ? 'b' : 'a', texto: e.nombre, color: e.color, tecla: String(cat + 1) })),
        textos: {
            bajada: 'Para un video que ya grabaste. Lo mirás con la cancha al lado y, en cada duelo, cuando el hincha elige, tocás el equipo del que eligió. Después lo ajustás en Rondas y armás el video.',
            nota: 'Son los duelos en orden, del arquero a los delanteros (y el DT al final, si va).',
            paso1: 'Cuando el hincha elige, tocá su equipo; si termina antes, TERMINÓ',
            sola: () => 'Si no la marcás, termina 3 s después del último',
            tecla: 'el equipo que eligió'
        },
        ronda: ({ aciertos, final }) => {
            const marcas = aciertos.map((a) => ({ k: a.k, cat: a.tipo === 'b' ? 1 : 0, toque: a.toque, momento: a.momento, movido: false }));
            const primera = marcas.length ? marcas[0].momento : presentacion + 1.9;
            const r = { ...base, entra: Math.max(0, Math.round((primera - 1.9 - presentacion) * 100) / 100) };
            r.aciertos = conMomentos(r, marcas);
            const todos = r.aciertos.length === r.duelos.length;
            r.fin = todos ? Math.max(final, finCompleto(r, r.aciertos)) : final;
            return r;
        }
    });
}
