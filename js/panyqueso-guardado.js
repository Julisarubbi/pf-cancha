// Pan y queso y Mano a mano: los dos formatos de la pantalla, las ediciones guardadas y la papelera.
// Es una parte de js/panyqueso.js, que se partió el 28/12/2026 (PF: «partir las cuatro pantallas grandes que quedaron enteras»). Importa de la base
// (js/panyqueso-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { formacionPorClave, FORMACIONES_PYQ, LUGAR_DT, nombreDelLugar, tiemposDuelos, inicioDuelos, ELIGE_MIN, SIGUE } from './panyqueso-video.js';
import { dibujarIdealCancha, SUPLENTES_MAX, ordenIdeal, ordenDeSiempre, ordenValido, minimoIdeal, alejaIdeal, ALEJA } from './ideal-video.js';
import { BANDERAS } from './banderas.js';
import { ESCUDOS_PF } from './escudos-pf.js';
import { fotosQueEmpiezan, borrarFoto, moverFoto, cambiarFotos } from './rondas.js';
import { registrarEnPapelera, aLaPapelera } from './papelera.js';
import { HEX } from './comun.js';
import { cartelAviso } from './cartel.js';
import { MOTOR_PYQ, M } from './panyqueso-base.js';
import { guardarEdicionesConPasos } from './pasos-edicion.js';

// ---------- Los dos formatos de esta pantalla ----------
// Un formato es un formato: el pan y queso (dos equipos, un duelo por puesto) y el 11 ideal (un equipo, un jugador por
// puesto, con el zoom de js/ideal-video.js) comparten las pantallas, pero cada uno trae su motor: cómo se guarda, cómo
// se juega, cómo se dibuja y cómo quedan los tiempos de sus marcas. M: el de la pantalla que está abierta.
const MOTOR_IDEAL = {
    id: 'ideal',
    titulo: '11 ideal',
    rotulo: '11 IDEAL',
    dos: false,
    // Se puede cambiar en qué orden los nombra y pasar a un jugador a otro puesto (PF, 28/12/2026). En el pan y queso el
    // orden es el de la formación.
    ordena: true,
    bajada: 'El hincha dice su once, puesto por puesto: la cancha arranca entera, la cámara se acerca al arquero cuando vos querés, pasa por cada lugar y el jugador aparece cuando lo nombra. Al final se aleja y queda el once entero. Armás cada edición con el equipo, la formación y los jugadores.',
    dibujar: dibujarIdealCancha
};
export const MOTORES = { panyqueso: MOTOR_PYQ, ideal: MOTOR_IDEAL };

// ---------- Lo guardado ----------
const PUESTOS = 11;
export const PARES = { min: 1, max: 8, normal: 4 };
const claveDe = (m = M) => `pfc:${m.id}:ediciones`;
// La foto de un jugador: k es el lugar en la formación, o 'dt'.
export const claveFoto = (ed, k, lado, m = M) => `${m.id}:${ed}:${k}:${lado}`;
const prefijoFotos = (ed, m = M) => `${m.id}:${ed}:`;
// La subida entera, para volver a ajustarla (ver pantallaFoto). Con otro principio, así las pantallas que leen las fotos
// de una edición no la cargan.
export const claveEntera = (clave) => `entera:${clave}`;
// La insignia de un equipo, cuando es una foto subida (PF, 29/12/2026: «estaría bueno que uno pueda poner una foto cualquiera…
// en este caso no va ni una bandera ni un escudo, sino la foto de alguien»). Va con las fotos de la edición, como la de un
// jugador: se ajusta en la misma pantalla y viaja con la edición.
export const puestoDeInsignia = (k) => `equipo${k}`;
export const esInsignia = (k) => /^equipo[01]$/.test(String(k));
export const claveInsignia = (ed, k, m = M) => claveFoto(ed, puestoDeInsignia(k), k ? 'b' : 'a', m);
export const nuevoId = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const texto = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const equipoLimpio = (e, color) => ({
    nombre: texto(e?.nombre, 30),
    anio: texto(e?.anio, 12),
    ...(BANDERAS.includes(e?.bandera) ? { bandera: e.bandera } : {}),
    ...(typeof e?.escudo === 'string' && escudoExiste(e.escudo) ? { escudo: e.escudo } : {}),
    // En vez de bandera o escudo, una foto subida (está con las fotos de la edición: ver claveInsignia).
    ...(e?.foto === true ? { foto: true } : {}),
    color: HEX.test(e?.color ?? '') ? e.color.toUpperCase() : color,
    // La letra de la placa, si PF la eligió (si no, negra o blanca, sola).
    ...(HEX.test(e?.letra ?? '') ? { letra: e.letra.toUpperCase() } : {})
});
function escudoExiste(clave) {
    const [carpeta, ...resto] = clave.split('/');
    return (ESCUDOS_PF[carpeta] ?? []).includes(resto.join('/'));
}
const dueloLimpio = (d) => ({ a: { nombre: texto(d?.a?.nombre, 30) }, b: { nombre: texto(d?.b?.nombre, 30) } });
export function edicionLimpia(ed, m = M) {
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
        // El orden en que los nombra, si no es el de siempre (PF, 28/12/2026): los lugares de la formación, uno por uno. Las
        // ediciones de antes no lo traen. Si no vale para esta formación (se cambió de formación), no va.
        ...(m.ordena && ordenValido(ed.orden, (formacionPorClave(ed.formacion) ?? formacionPorClave('4-3-3')).lugares.length) ? { orden: [...ed.orden] } : {}),
        pares: Math.max(PARES.min, Math.min(PARES.max, Math.round(Number(ed.pares)) || PARES.normal)),
        equipos: [equipoLimpio(ed.equipos?.[0], '#6CB4EE'), equipoLimpio(ed.equipos?.[1], '#E63946')],
        duelos,
        fecha: Number(ed.fecha) || Date.now()
    };
}
export function ediciones(m = M) {
    try {
        const v = JSON.parse(localStorage.getItem(claveDe(m)));
        return Array.isArray(v) ? v.map((ed) => edicionLimpia(ed, m)).filter(Boolean) : [];
    } catch {
        return [];
    }
}
export function guardarEdiciones(lista, m = M) {
    try {
        guardarEdicionesConPasos(claveDe(m), lista); // guarda y anota el paso, para deshacer (js/pasos-edicion.js)
        return true;
    } catch {
        cartelAviso('No se pudo guardar: el celular no tiene lugar. Liberá espacio (por ejemplo, borrando rondas que ya tienen video) y probá de nuevo.');
        return false;
    }
}
// La limpieza de una edición de cada juego, para compararla con la de un respaldo (js/sumar-respaldo.js).
export const limpiarDeMotor = (id) => (ed) => edicionLimpia(ed, id === MOTOR_IDEAL.id ? MOTOR_IDEAL : MOTOR_PYQ);
export const edicionDe = (id, m = M) => ediciones(m).find((e) => e.id === id) ?? null;
export function cambiarEdicion(id, cambio) {
    const lista = ediciones();
    const ed = lista.find((e) => e.id === id);
    if (!ed) return null;
    cambio(ed);
    guardarEdiciones(lista.map((e) => (e.id === id ? edicionLimpia(ed) : e)));
    return edicionDe(id);
}
export async function fotosDe(id) {
    const lista = await fotosQueEmpiezan(prefijoFotos(id));
    return new Map(lista.map((f) => [f.clave, f.foto]));
}

// La insignia de un equipo (la bandera o el escudo) y su ronda.
export const imgDe = (e) => (e.escudo ? encodeURI(`escudos-pf/${e.escudo}.webp`) : e.bandera ? encodeURI(`banderas/${e.bandera}.webp`) : '');
export const lugaresDe = (ed) => formacionPorClave(ed.formacion).lugares;
// Las formaciones que escribió PF (PF, 22/12/2026): las de sus ediciones, más las que probó desde que abrió la página.
export const probadas = new Set();
export const propiasDe = () => [...new Set([...[MOTOR_PYQ, MOTOR_IDEAL].flatMap((m) => ediciones(m).map((e) => e.formacion)), ...probadas])].filter((k) => !Object.hasOwn(FORMACIONES_PYQ, k)).sort();
// Los puestos de una edición, en el orden en que se juegan: [{ k, l }] (k: el lugar en la formación, o 'dt'). El pan y
// queso, en el orden de la formación (el arquero primero); el 11 ideal, en el de la cámara (js/ideal-video.js).
export function puestosDe(ed) {
    const L = lugaresDe(ed);
    const conDT = ed.conDT ? [{ k: 'dt', l: LUGAR_DT }] : [];
    if (M.dos) return [...L.map((l, k) => ({ k, l })), ...conDT];
    return [...ordenIdeal({ formacion: ed.formacion, conDT: ed.conDT, orden: ed.orden }).map((k) => (k === L.length ? { k: 'dt', l: LUGAR_DT } : { k, l: L[k] })), ...ed.suplentes.map((x) => ({ k: x.id, l: LUGAR_SUPLENTE }))];
}
// ---------- El orden y los puestos (PF, 28/12/2026: «quiero poder modificar el orden de los jugadores») ----------
// Dos cosas distintas. El orden: en cuál lugar va primero, segundo… (a quién espera la cámara); cada jugador sigue en su
// puesto. Y el puesto: un jugador pasa a otro lugar de la cancha, con su nombre y su foto; si ahí había otro, cambian.
// El orden de ahora, sin el DT (que va siempre al final): los lugares de la formación.
export const ordenDe = (ed) => ordenIdeal({ formacion: ed.formacion, conDT: false, orden: ed.orden });
export const ordenCambiado = (ed) => Boolean(ed.orden);
// Corre un lugar en el orden: paso -1, lo nombra antes; 1, después. Va adentro de cambiarEdicion. Si queda como el de
// siempre, no se guarda nada (así la edición queda igual que una de antes).
export function moverEnElOrden(ed, k, paso) {
    const o = [...ordenDe(ed)], i = o.indexOf(k), j = i + paso;
    if (i < 0 || j < 0 || j >= o.length) return;
    [o[i], o[j]] = [o[j], o[i]];
    if (o.join() === ordenDeSiempre({ formacion: ed.formacion }).join()) delete ed.orden;
    else ed.orden = o;
}
// Pasa al jugador del lugar `uno` al lugar `otro` (un lugar de la formación o un suplente): cambian entre ellos el nombre
// y la foto (la recortada y la subida entera). Primero las fotos, en la base; después los nombres.
export async function cambiarDePuesto(id, uno, otro) {
    if (uno === otro || uno === 'dt' || otro === 'dt') return edicionDe(id);
    const claves = [uno, otro].map((k) => claveFoto(id, k, 'a'));
    await cambiarFotos(claves[0], claves[1]);
    await cambiarFotos(claveEntera(claves[0]), claveEntera(claves[1]));
    return cambiarEdicion(id, (ed) => {
        const a = jugadoresDe(ed, uno).a, b = jugadoresDe(ed, otro).a;
        [a.nombre, b.nombre] = [b.nombre, a.nombre];
    });
}
// Un suplente (k: su id) no es un lugar de la formación: el que nombre el hincha, cuando lo nombre.
const LUGAR_SUPLENTE = { puesto: 'SUP', lado: '' };
export const esSuplente = (k) => typeof k === 'string' && k.startsWith('sup-');
export const rotuloDe = (ed, k) => (k === 'dt' ? 'DT' : esSuplente(k) ? 'Suplente' : nombreDelLugar(lugaresDe(ed)[k]));
// Lo que tiene cada lugar: { a, b }, con el nombre. El de un suplente es él mismo, así se cambia ahí.
export const jugadoresDe = (ed, k) => (k === 'dt' ? ed.dt : esSuplente(k) ? { a: ed.suplentes.find((x) => x.id === k) ?? { nombre: '' }, b: { nombre: '' } } : ed.duelos[k]);
const completo = (ed, k) => Boolean(jugadoresDe(ed, k).a.nombre.trim() && (!M.dos || jugadoresDe(ed, k).b.nombre.trim()));
// El DT (PF, 21/12/2026: «muy probable que en algunas ocasiones no haya entrenador»): si su lugar queda vacío, se juega
// sin DT, aunque esté «Con DT». A medias (en el pan y queso, uno solo de los dos) no se puede jugar.
const dtVacio = (ed) => !ed.dt.a.nombre.trim() && (!M.dos || !ed.dt.b.nombre.trim());
export const conDTDe = (ed) => ed.conDT && !dtVacio(ed);
// Los puestos que se juegan (el DT y los suplentes, solo si tienen nombre) y cuántos están listos.
export const deJuego = (ed) => puestosDe(ed).filter(({ k }) => (k === 'dt' ? conDTDe(ed) : !esSuplente(k) || jugadoresDe(ed, k).a.nombre.trim()));
export const suplentesDe = (ed) => (M.dos ? [] : ed.suplentes.filter((x) => x.nombre.trim()));
export function cuenta(ed) {
    const P = deJuego(ed);
    const hechos = P.filter(({ k }) => completo(ed, k)).length;
    return { hechos, total: P.length, listo: hechos === P.length };
}
export const listo = (ed) => cuenta(ed).listo;
export const nombreEquipo = (e, k) => e.nombre.trim().toUpperCase() || (k ? 'EQUIPO 2' : 'EQUIPO 1');
// `foto`: la foto subida para la insignia, si el equipo la usa (si no llegó, queda sin insignia: el círculo de su color).
export const equipoDeRonda = (e, k, foto) => ({ nombre: nombreEquipo(e, k), anio: e.anio.trim(), tipo: e.foto ? 'foto' : e.escudo ? 'escudo' : 'bandera', img: e.foto ? foto ?? '' : imgDe(e), color: e.color, ...(e.letra ? { letra: e.letra } : {}) });
export function rondaDe(ed, fotos) {
    const n = lugaresDe(ed).length;
    const lados = M.dos ? ['a', 'b'] : ['a'];
    const duelo = (d, k) => Object.fromEntries(lados.map((lado) => [lado, { nombre: d[lado].nombre.trim().toUpperCase(), foto: fotos.get(claveFoto(ed.id, k, lado)) ?? null }]));
    return {
        juego: M.id,
        edicion: ed.id,
        nombreEdicion: ed.nombre,
        formacion: ed.formacion,
        conDT: conDTDe(ed),
        ...(ed.orden ? { orden: ed.orden } : {}), // el orden en que los nombra, si no es el de siempre
        ...(M.dos ? { presenta: ed.pares - 1 } : { titulo: ed.titulo.trim().toUpperCase() || 'MI 11 IDEAL' }),
        equipos: ed.equipos.slice(0, lados.length).map((e, k) => equipoDeRonda(e, k, fotos.get(claveInsignia(ed.id, k)))),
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
        equipos: r.equipos.map((_, k) => equipoDeRonda(ed.equipos[k], k, fotos.get(claveInsignia(ed.id, k, m)))),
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
export function conMomentos(r, marcas) {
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
export function momentosIdeal(r, marcas) {
    const out = [];
    for (const m of [...marcas].sort((x, y) => x.momento - y.momento)) out.push({ ...m, momento: Math.round(Math.max(m.momento, minimoIdeal(r, out)) * 1000) / 1000 });
    return out;
}
// Cuándo termina una ronda con todos dichos: el pan y queso, cuando aterriza el último; el 11 ideal, cuando terminó de
// alejarse la cámara.
export const finCompleto = (r, aciertos) => (M.dos ? aciertos.at(-1).momento + SIGUE : alejaIdeal({ ...r, aciertos }, aciertos) + ALEJA);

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
export async function borrarEdicion(ed) {
    for (const f of await todasLasFotos(ed.id, M)) await moverFoto(f.clave, `papelera:${f.clave}`);
    const item = aLaPapelera({ tipo: M.id, nombre: ed.nombre, ed });
    guardarEdiciones(ediciones().filter((e) => e.id !== ed.id));
    return item;
}
