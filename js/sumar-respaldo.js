// Sumar un respaldo (PF, 22/12/2026): lo que llega se agrega a lo que ya hay en este equipo, sin borrar nada («siempre
// prioricemos el sumar, más que reemplazar»). Para pasar lo de la compu al celular antes de un viaje y, a la vuelta, lo
// del celular a la compu. La pantalla está en js/respaldo.js.
//
// Qué se hace con cada cosa (una edición con sus fotos, una ronda con su audio, un jugador del taller, una gráfica):
//   - no está: entra;
//   - está igual: no se toca (tampoco si lo que llega es algo que ya se había sumado y acá después se cambió);
//   - está en los dos lados con cambios: quedan las dos. La que llega entra con otro id y «(del respaldo)» en el nombre.
//     En la pantalla se puede elegir quedarse con una sola: la de acá (no entra nada) o la del respaldo (la de acá va a
//     la papelera).
// Lo que es uno solo (los colores de un club, los números corregidos de un Top, la foto de un jugador de MapaFut): si acá
// no hay, entra; si es distinto, queda lo de acá, salvo que se elija lo del respaldo. Las preferencias (el formato del
// video, el reloj, el micrófono…) son de cada equipo y no se suman. La papelera del respaldo, tampoco.
//
// «Igual» se mide con una huella del contenido (sin el id, la fecha ni el «(del respaldo)»), así una copia que vuelve no
// se duplica. El id de la copia sale de su huella: sumar dos veces lo mismo da lo mismo. `pfc:respaldo:sumado` guarda la
// huella con que entró cada cosa: con eso se sabe cuál de las dos versiones salió de la otra.
//
// El archivo puede pesar cientos de megas (el audio de las rondas): no se abre entero, que en el iPhone no entra en la
// memoria. Se recorre de a pedazos para anotar dónde empieza y termina cada cosa, y se lee de a una.

import { clavesDeTodo, leerRonda, leerAudio, leerFotoCruda, ponerEnLaBase, fotoComoTexto } from './rondas.js';
import { FORMATO_RESPALDO, VERSION_RESPALDO, audioDeTexto } from './respaldo.js';
import { DE_QUIEN } from './fotos-archivo.js';
import { tituloDe } from './juegos-ronda.js';
import { edicionLimpia as limpiarCenso } from './censo.js';
import { edicionLimpia as limpiarDuelos } from './duelos.js';
import { edicionLimpia as limpiarParejas } from './parejas.js';
import { edicionLimpia as limpiarCuenta } from './cuenta.js';
import { edicionLimpia as limpiarVersus } from './versus.js';
import { edicionLimpia as limpiarCalificar } from './calificar.js';
import { limpiarDeMotor } from './panyqueso.js';
import { MAX_PISTAS } from './sonidos.js';
import { MAX_BORRADORES } from './cargar-video.js';

export const SUFIJO = ' (del respaldo)';
export const SUMADO = 'pfc:respaldo:sumado'; // { 'tipo|id': huella } de lo que entró de un respaldo
const COPIA = /zz[0-9a-f]{10}/g; // lo que se le agrega al id de una copia
const sinTildes = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
const sinSufijo = (t) => (typeof t === 'string' && t.endsWith(SUFIJO) ? t.slice(0, -SUFIJO.length) : t);
const conSufijo = (t, max) => `${sinSufijo(String(t ?? '')).slice(0, max - SUFIJO.length).trimEnd()}${SUFIJO}`;
const idBase = (id) => id.replace(COPIA, '');
const leer = (texto, def) => {
    try {
        return JSON.parse(texto) ?? def;
    } catch {
        return def;
    }
};
const leerLista = (texto) => {
    const v = leer(texto, []);
    return Array.isArray(v) ? v : [];
};

// ---------- Las ediciones de cada juego ----------
// fotos(id): con qué empiezan las claves de sus fotos. limpiar: la misma limpieza que hace el juego al leerla, así dos
// iguales guardadas con versiones distintas de la app no parecen distintas. papelera: cómo la manda a la papelera cada
// juego (`campo`: dónde va la edición; `quietas`: sus fotos no cambian de clave).
const nada = (ed) => ed;
const JUEGO_FALTA = { quien: '¿Quién es? Por su carrera', pase: 'Adivinar la transferencia', juntos: '¿Dónde jugaron juntos?' };
const EDICIONES = [
    { tipo: 'falta', max: 40, titulo: (ed) => JUEGO_FALTA[ed.juego] ?? '¿Qué equipo falta?', fotos: (id) => [`falta:${id}:`], limpiar: nada, papelera: { tipo: 'falta-edicion', campo: 'edicion', quietas: true } },
    { tipo: 'ideal', titulo: () => '11 ideal', fotos: (id) => [`ideal:${id}:`, `entera:ideal:${id}:`], limpiar: limpiarDeMotor('ideal'), papelera: { tipo: 'ideal', campo: 'ed' } },
    { tipo: 'panyqueso', titulo: () => 'Pan y queso', fotos: (id) => [`panyqueso:${id}:`, `entera:panyqueso:${id}:`], limpiar: limpiarDeMotor('panyqueso'), papelera: { tipo: 'panyqueso', campo: 'ed' } },
    { tipo: 'duelos', titulo: () => 'Mano a mano', fotos: (id) => [`duelos:${id}:`], limpiar: limpiarDuelos, papelera: { tipo: 'duelos', campo: 'ed' } },
    { tipo: 'parejas', titulo: () => '¿Quién es más grande?', fotos: () => [], limpiar: limpiarParejas, papelera: { tipo: 'parejas', campo: 'ed' } },
    { tipo: 'cuenta', titulo: () => '5, 4, 3, 2, 1', fotos: (id) => [`cuenta:${id}:`], limpiar: limpiarCuenta, papelera: { tipo: 'cuenta', campo: 'ed' } },
    { tipo: 'calificar', titulo: () => 'Calificá del 1 al 10', fotos: (id) => [`calificar:${id}:`], limpiar: limpiarCalificar, papelera: { tipo: 'calificar', campo: 'ed' } },
    { tipo: 'versus', titulo: () => 'Versus', fotos: (id) => [`versus:${id}:`], limpiar: limpiarVersus, papelera: { tipo: 'versus', campo: 'ed' } },
    { tipo: 'censo', titulo: () => 'Censo de hinchas', fotos: () => [], limpiar: limpiarCenso, papelera: { tipo: 'censo', campo: 'ed' } }
].map((t) => ({ max: 60, ...t, clave: `pfc:${t.tipo}:ediciones` }));
const TALLER = 'pfc:taller:jugadores';
const PREFIJOS = Object.keys(DE_QUIEN); // las gráficas que se suben en cada formato: una por nombre
const RESERVADAS = ['papelera:', 'entera:', 'taller:', ...PREFIJOS, ...EDICIONES.filter((t) => t.tipo !== 'censo').map((t) => `${t.tipo}:`)];

// Lo demás de localStorage. Una clave que no esté en ninguna lista (una nueva) se suma si acá no hay nada.
const PREFERENCIAS = /^pfc:(sonidos|formato-video|rondas:efectos|limpio:microfono|censo:marcar|categorias:encuadre|cargar-video:solo-sonido|camara:(tablero|atributos|guias|linea|logo|volumen|color)|taller:(orden|ultimo-pais|tanda)|top:(reloj|cantidad)|campeones:reloj|falta:reloj|carrera:reloj(-otro|-modo)?|fotos-como-imagen|inicio:usados|papelera|respaldo:.*)$/;
const APARTE = new Set([TALLER, ...EDICIONES.map((t) => t.clave), 'pfc:efectos:pistas', 'pfc:cargar-video:borradores', 'pfc:escudos:aprendidos', 'pfc:taller:nombres-tandas']);
const CORREGIDOS = /^pfc:(top:ajustes|formacion:ajustes|formacion:colores):/; // lo que se corrigió a mano: se avisa si es distinto

// ---------- La huella ----------
// El contenido en un texto que no depende del orden ni de lo vacío. `taller` (de qué jugador de la biblioteca salió) no
// cuenta: en cada equipo puede tener otro id.
function canon(v) {
    if (Array.isArray(v)) return `[${v.map(canon).join(',')}]`;
    if (v && typeof v === 'object') {
        const partes = [];
        for (const k of Object.keys(v).sort()) {
            if (k === 'taller') continue;
            const c = canon(v[k]);
            if (c !== 'null' && c !== '""' && c !== '[]' && c !== '{}') partes.push(`${JSON.stringify(k)}:${c}`);
        }
        return `{${partes.join(',')}}`;
    }
    return JSON.stringify(v ?? null);
}
async function huella(texto) {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto.replace(COPIA, '')));
    return [...new Uint8Array(bytes)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
}
const idCopia = (id, h) => `${idBase(id)}zz${h.slice(0, 10)}`;
const huellaDeFoto = async (f) => huella(canon({ ...f, clave: null, fecha: null, nombre: sinSufijo(f.nombre), foto: await fotoComoTexto(f.foto) }));
const huellaDeRonda = (r) => huella(canon({
    ...r, id: null, peso: null, video: null, borrada: null, pista: null, pistaEnPapelera: null, nombre: sinSufijo(r.nombre),
    fecha: Number(r.fecha) - (r.id !== idBase(r.id) ? 1 : 0) // la copia lleva un milisegundo más (ver copiaDeRonda)
}));

// ---------- El archivo, de a pedazos ----------
const PEDAZO = 4 << 20;
// Recorre el .json y anota dónde está cada cosa de arriba de todo: `campos` (nombre → [desde, hasta]) y `listas`
// (nombre → [[desde, hasta], …], un elemento cada una). Los textos largos (el audio, las fotos) se saltean buscando la
// comilla que los cierra.
async function indexar(archivo, avanzar) {
    const campos = new Map(), listas = new Map();
    let prof = 0, enTexto = false, barras = 0, clave = '', esValor = false, lista = null, desde = -1, inicioTexto = 0, terminado = false;
    const textoDe = async (a, b) => JSON.parse(await archivo.slice(a, b).text());
    for (let base = 0; base < archivo.size; base += PEDAZO) {
        const b = new Uint8Array(await archivo.slice(base, base + PEDAZO).arrayBuffer());
        let i = 0;
        while (i < b.length) {
            if (enTexto) {
                const j = b.indexOf(34, i);
                const fin = j < 0 ? b.length : j;
                let k = fin;
                while (k > i && b[k - 1] === 92) k--;
                const n = fin - k + (k === i ? barras : 0);
                if (j < 0) {
                    barras = n;
                    break;
                }
                barras = 0;
                i = j + 1;
                if (n % 2) continue; // una comilla del texto (\"), no la que lo cierra
                enTexto = false;
                if (prof === 1 && !esValor) clave = await textoDe(inicioTexto, base + i);
                continue;
            }
            const c = b[i], pos = base + i;
            i++;
            if (c === 32 || (c >= 9 && c <= 13)) continue;
            if (terminado) throw new Error('sobra');
            if (prof === 0 && c !== 123) throw new Error('no es un objeto');
            if (prof === 1 && c === 58) {
                esValor = true;
                continue;
            }
            const cierra = c === 125 || c === 93;
            if (desde >= 0 && ((lista && prof === 2) || (!lista && prof === 1)) && (c === 44 || cierra)) {
                lista ? lista.push([desde, pos]) : campos.set(clave, [desde, pos]);
                desde = -1;
            }
            if (c === 44 && prof === 1) esValor = false;
            if (prof === 1 && esValor && !lista && desde < 0 && !cierra && c !== 44) {
                if (c === 91) listas.set(clave, (lista = []));
                else desde = pos;
            } else if (lista && prof === 2 && desde < 0 && !cierra && c !== 44) desde = pos;
            if (c === 34) {
                enTexto = true;
                barras = 0;
                inicioTexto = pos;
            } else if (c === 123 || c === 91) prof++;
            else if (cierra) {
                prof--;
                if (prof === 1) lista = null;
                if (prof === 0) terminado = true;
            }
        }
        avanzar?.(Math.min(1, (base + b.length) / archivo.size));
    }
    if (!terminado) throw new Error('está cortado');
    return { campos, listas };
}
export async function abrirRespaldo(archivo, avanzar) {
    const mal = () => new Error('Este archivo no es un respaldo de PF Cancha.');
    let indice;
    try {
        indice = await indexar(archivo, avanzar);
    } catch (e) {
        throw e?.message === 'está cortado' ? new Error('El archivo está cortado: volvé a pasarlo o a bajarlo de iCloud Drive.') : mal();
    }
    const { campos, listas } = indice;
    const pedazo = async ([a, b]) => JSON.parse(await archivo.slice(a, b).text());
    const campo = async (n) => (campos.has(n) ? pedazo(campos.get(n)) : null);
    if ((await campo('formato')) !== FORMATO_RESPALDO || !['rondas', 'audios', 'fotos'].every((n) => listas.has(n))) throw mal();
    if (!((await campo('version')) <= VERSION_RESPALDO)) throw new Error('Este respaldo es de una versión más nueva de PF Cancha: abrí PF Cancha con señal para que se actualice y probá de nuevo.');
    const crudo = await campo('local');
    if (!crudo || typeof crudo !== 'object') throw mal();
    const local = Object.fromEntries(Object.entries(crudo).filter(([k, v]) => k.startsWith('pfc:') && typeof v === 'string'));
    // De los audios y las fotos se lee solo el principio, donde está de quién son.
    const porClave = async (nombre, campoClave) => {
        const sale = new Map();
        for (const [a, b] of listas.get(nombre)) {
            const punta = await archivo.slice(a, Math.min(b, a + 600)).text();
            const m = new RegExp(`^\\s*\\{\\s*"${campoClave}"\\s*:\\s*("(?:[^"\\\\]|\\\\.)*")`).exec(punta);
            const clave = m ? leer(m[1], null) : (await pedazo([a, b]))?.[campoClave];
            if (typeof clave === 'string') sale.set(clave, [a, b]);
        }
        return sale;
    };
    const fotos = await porClave('fotos', 'clave');
    const audios = await porClave('audios', 'id');
    return {
        fecha: Number(await campo('fecha')) || 0,
        local,
        rondas: listas.get('rondas'),
        leerRonda: pedazo,
        fotos,
        audios,
        // Una foto del respaldo. Solo imágenes de verdad, como al recuperar.
        foto: async (clave) => {
            const f = await pedazo(fotos.get(clave));
            return typeof f?.foto === 'string' && /^data:image\/[a-z+]+;base64,/.test(f.foto) ? f : null;
        },
        audio: async (id) => (audios.has(id) ? audioDeTexto(await pedazo(audios.get(id))) : null)
    };
}

// ---------- El plan ----------
// Compara el respaldo con lo de este equipo. Devuelve { fecha, cosas, sueltas, iguales, enPapelera } sin tocar nada:
//   cosas: lo que entra o está distinto: { que: 'nueva' | 'distinta', clase, grupo, nombre, opcion, mas? }. `opcion`
//   ('dos', 'aca' o 'respaldo') se cambia desde la pantalla; `mas`: cuál de las dos es la más nueva, si se sabe.
//   sueltas: lo que es uno solo: { nuevas, distintas, opcion ('aca' o 'respaldo') }.
export async function planDeSuma(respaldo, avanzar) {
    const aca = await clavesDeTodo();
    const local = {};
    for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k?.startsWith('pfc:')) local[k] = localStorage.getItem(k);
    }
    const fotosAca = new Set(aca.fotos), rondasAca = new Set(aca.rondas);
    const papelera = leerLista(local['pfc:papelera']);
    const sumadoAca = leer(local[SUMADO], {}), sumadoAlla = leer(respaldo.local[SUMADO], {});
    const cosas = [];
    let iguales = 0, enPapelera = 0;
    const total = respaldo.rondas.length + respaldo.fotos.size + 1;
    let hechas = 0;
    const paso = (n = 1) => avanzar?.(Math.min(1, (hechas += n) / total));

    // Las huellas de las fotos, una sola vez cada una.
    const memo = { aca: new Map(), alla: new Map() };
    const huellaFoto = (donde, clave) => {
        const m = memo[donde];
        if (!m.has(clave)) {
            m.set(clave, (donde === 'aca' ? leerFotoCruda(clave) : respaldo.foto(clave)).then((f) => (f ? huellaDeFoto(f) : '')));
            if (donde === 'alla') paso();
        }
        return m.get(clave);
    };
    const clavesDe = { aca: [...fotosAca], alla: [...respaldo.fotos.keys()] };

    // De dos versiones distintas de lo mismo, se sabe cuál salió de la otra por la huella con que entró en cada equipo:
    //   - lo que llega ya había entrado acá, y acá se siguió cambiando: no hay nada para sumar;
    //   - lo de acá es lo que el otro equipo recibió: el otro lo cambió después (`mas`: 'respaldo');
    //   - el otro lo tiene tal como lo recibió: lo de acá es lo más nuevo (`mas`: 'aca'), y de entrada queda solo lo de acá.
    const vistas = {};
    const anotar = (tipo, item) => {
        const { idAca, id, hAca, h } = item, clave = `${tipo}|${id}`;
        if (!idAca) return cosas.push({ ...item, que: 'nueva', opcion: 'dos' });
        if (hAca === h || sumadoAca[clave] === h) {
            vistas[clave] = h;
            return void iguales++;
        }
        const mas = sumadoAlla[clave] === hAca ? 'respaldo' : sumadoAlla[clave] === h ? 'aca' : '';
        cosas.push({ ...item, que: 'distinta', opcion: mas === 'aca' ? 'aca' : 'dos', mas });
    };

    // La misma con otro id: una copia de una suma de antes, hecha acá o en el otro equipo. Devuelve cuál (o undefined).
    const laMisma = async (idsAca, id, h, huellaAca) => {
        const copia = idCopia(id, h);
        if (idsAca.includes(copia)) return copia;
        for (const x of idsAca) if (x !== id && idBase(x) === idBase(id) && (await huellaAca(x)) === h) return x;
    };

    // La biblioteca del taller: el mismo id o, si no, el mismo nombre.
    const campoJugador = ({ nombre, pais, w, h, A, A0, aro, luz }) => ({ nombre: sinSufijo(nombre), pais, w, h, A, A0, aro, luz });
    const huellaJugador = async (donde, j) => huella(`${canon(campoJugador(j))}|${await huellaFoto(donde, `taller:${j.id}`)}`);
    const jugadoresAca = leerLista(local[TALLER]).filter((j) => typeof j?.id === 'string');
    const mapaTaller = new Map(); // id del respaldo → id acá, si cambia
    for (const j of leerLista(respaldo.local[TALLER])) {
        if (typeof j?.id !== 'string' || !respaldo.fotos.has(`taller:${j.id}`)) continue;
        const h = await huellaJugador('alla', j);
        const suyo = jugadoresAca.find((x) => x.id === j.id) ?? jugadoresAca.find((x) => sinTildes(x.nombre) === sinTildes(j.nombre));
        const ya = await laMisma(jugadoresAca.map((x) => x.id), j.id, h, (id) => huellaJugador('aca', jugadoresAca.find((x) => x.id === id)));
        if (ya) {
            mapaTaller.set(j.id, ya);
            iguales++;
            continue;
        }
        if (suyo && suyo.id !== j.id) mapaTaller.set(j.id, suyo.id);
        anotar('taller', { clase: 'taller', grupo: 'Taller de gráficas', nombre: j.nombre, id: j.id, dato: j, h, idAca: suyo?.id, deAca: suyo, hAca: suyo ? await huellaJugador('aca', suyo) : '' });
    }

    // Las gráficas que se suben en cada formato: la misma clave o, si no, el mismo nombre.
    const mapaGraficas = new Map();
    for (const pre of PREFIJOS) {
        const deAca = [];
        for (const c of clavesDe.aca) if (c.startsWith(pre)) deAca.push({ clave: c, nombre: (await leerFotoCruda(c))?.nombre ?? '' });
        for (const clave of clavesDe.alla) {
            if (!clave.startsWith(pre)) continue;
            const f = await respaldo.foto(clave);
            if (!f) continue;
            const h = await huellaFoto('alla', clave);
            const ya = await laMisma(deAca.map((x) => x.clave), clave, h, (c) => huellaFoto('aca', c));
            if (ya) {
                mapaGraficas.set(clave, ya);
                iguales++;
                continue;
            }
            const suya = (f.nombre && deAca.find((x) => sinTildes(x.nombre) === sinTildes(f.nombre))) || deAca.find((x) => x.clave === clave);
            if (suya && suya.clave !== clave) mapaGraficas.set(clave, suya.clave);
            anotar('foto', { clase: 'grafica', grupo: `Gráficas de ${DE_QUIEN[pre]}`, prefijo: pre, nombre: f.nombre || 'Sin nombre', id: clave, h, idAca: suya?.clave, deAca: suya, hAca: suya ? await huellaFoto('aca', suya.clave) : '' });
        }
    }

    // Las ediciones de cada juego, con sus fotos. En ¿Qué equipo falta?, las de un jugador que está en la papelera siguen
    // en su lugar: esas no cuentan.
    const suelta = (t, ed, cola) => t.tipo === 'falta' && /^(foto2?|fondo-jugador|fondo-acerto-jugador|bandera-jugador):/.test(cola) && !(ed.jugadores ?? []).some((j) => cola.endsWith(`:${j.id}`));
    const fotosDeEdicion = (donde, t, ed, antes = '') => t.fotos(ed.id).flatMap((pre, k) => clavesDe[donde].filter((c) => c.startsWith(antes + pre)).map((c) => ({ clave: c, k, cola: c.slice(antes.length + pre.length) }))).filter((f) => !suelta(t, ed, f.cola));
    const huellaEdicion = async (donde, t, ed, antes) => {
        const fotos = [];
        for (const f of fotosDeEdicion(donde, t, ed, antes)) fotos.push(`${f.k}/${f.cola}=${await huellaFoto(donde, f.clave)}`);
        return huella(`${canon({ ...(t.limpiar(ed) ?? ed), id: null, fecha: null, nombre: sinSufijo(ed.nombre) }).replaceAll(`${t.tipo}:${ed.id}:`, '@:')}|${fotos.sort().join('|')}`);
    };
    const mapaEdicion = new Map();
    for (const t of EDICIONES) {
        const deAca = leerLista(local[t.clave]).filter((e) => typeof e?.id === 'string');
        const tiradas = papelera.filter((x) => x?.tipo === t.papelera.tipo && typeof x[t.papelera.campo]?.id === 'string').map((x) => x[t.papelera.campo]);
        const huellasAca = new Map();
        const huellaAca = async (ed) => huellasAca.get(ed.id) ?? (huellasAca.set(ed.id, await huellaEdicion('aca', t, ed)), huellasAca.get(ed.id));
        for (const ed of leerLista(respaldo.local[t.clave])) {
            if (typeof ed?.id !== 'string') continue;
            const h = await huellaEdicion('alla', t, ed);
            const suya = deAca.find((x) => x.id === ed.id);
            const ya = await laMisma(deAca.map((x) => x.id), ed.id, h, (id) => huellaAca(deAca.find((x) => x.id === id)));
            if (ya) {
                mapaEdicion.set(`${t.tipo}|${ed.id}`, ya); // las rondas nuevas de esa, a esta
                iguales++;
                continue;
            }
            const tirada = suya ? null : tiradas.find((x) => x.id === ed.id);
            if (tirada && (await huellaEdicion('aca', t, tirada, t.papelera.quietas ? '' : 'papelera:')) === h) {
                enPapelera++;
                continue;
            }
            anotar(t.tipo, { clase: 'edicion', t, grupo: t.titulo(ed), nombre: ed.nombre || t.titulo(ed), id: ed.id, dato: ed, h, idAca: suya?.id, deAca: suya, hAca: suya ? await huellaAca(suya) : '', ocupado: !!tirada });
        }
    }

    // Las rondas. Las que están en la papelera del respaldo no se suman.
    const porBase = new Map(); // las de acá, por su id sin lo de la copia
    for (const id of rondasAca) porBase.set(idBase(id), [...(porBase.get(idBase(id)) ?? []), id]);
    for (const lugar of respaldo.rondas) {
        const r = await respaldo.leerRonda(lugar);
        paso();
        if (typeof r?.id !== 'string' || r.borrada) continue;
        const h = await huellaDeRonda(r);
        const ya = await laMisma(porBase.get(idBase(r.id)) ?? [], r.id, h, async (id) => huellaDeRonda(await leerRonda(id)));
        if (ya) {
            iguales++;
            continue;
        }
        let suya = rondasAca.has(r.id) ? await leerRonda(r.id) : null;
        const hAca = suya ? await huellaDeRonda(suya) : '';
        const ocupado = !!suya?.borrada;
        if (ocupado) {
            if (hAca === h) {
                enPapelera++;
                continue;
            }
            suya = null;
        }
        // Lo que se muestra; la ronda entera se vuelve a leer al sumarla.
        anotar('ronda', { clase: 'ronda', grupo: `Rondas de ${tituloDe(r)}`, nombre: r.nombre || 'Hincha', fecha: r.fecha, id: r.id, lugar, h, idAca: suya?.id, hAca, ocupado });
    }

    // Lo que es uno solo. Las fotos sueltas son las que se le pusieron a un jugador de MapaFut («<club>:<jugador>»).
    const sueltas = { nuevas: [], distintas: [], opcion: 'aca' };
    for (const clave of clavesDe.alla) {
        if (RESERVADAS.some((p) => clave.startsWith(p))) continue;
        if (!fotosAca.has(clave)) sueltas.nuevas.push({ foto: clave });
        else if ((await huellaFoto('aca', clave)) === (await huellaFoto('alla', clave))) iguales++;
        else sueltas.distintas.push({ foto: clave });
    }
    for (const [k, v] of Object.entries(respaldo.local)) {
        if (APARTE.has(k) || PREFERENCIAS.test(k)) continue;
        const vacio = (x) => ['null', '""', '[]', '{}'].includes(canon(leer(x, null)));
        if (vacio(v)) continue;
        if (local[k] === undefined || vacio(local[k])) sueltas.nuevas.push({ local: k });
        else if (CORREGIDOS.test(k)) canon(leer(local[k], null)) === canon(leer(v, null)) ? iguales++ : sueltas.distintas.push({ local: k });
    }
    avanzar?.(1);
    return { fecha: respaldo.fecha, cosas, sueltas, iguales, enPapelera, respaldo, local, clavesDe, fotosDeEdicion, mapaTaller, mapaGraficas, mapaEdicion, vistas };
}

// ---------- Sumar ----------
// Con el plan (y lo que se eligió). Lo que ya había no se toca hasta el final: primero entran las fotos y las rondas
// nuevas, de a una; después, todo junto, las listas; y recién entonces se pisa lo que se pidió reemplazar, que ya está en
// la papelera. Si se corta por falta de lugar, volver a sumar el mismo archivo sigue con lo que falta.
export async function sumarPlan(plan, avanzar) {
    const { respaldo, local, sueltas } = plan;
    const ahora = Date.now();
    const van = plan.cosas.filter((c) => c.que === 'nueva' || c.opcion !== 'aca');
    const total = van.length + sueltas.nuevas.length + 1;
    let hechas = 0;
    const paso = () => avanzar?.(Math.min(1, ++hechas / total));
    const mapaTaller = new Map(plan.mapaTaller), mapaGraficas = new Map(plan.mapaGraficas), mapaEdicion = new Map(plan.mapaEdicion);
    const alFinal = []; // las fotos que pisan a las de acá: { fotos, sacar }
    const nuevoLocal = {};
    const tirar = []; // lo reemplazado, a la papelera
    const sumado = { ...leer(local[SUMADO], {}), ...plan.vistas };
    const idTirada = (x) => idCopia(x.idAca, x.hAca);
    // Con qué id entra: el suyo si está libre o si reemplaza a la de acá; si no, el de la copia.
    const esCopia = (c) => c.que === 'distinta' && c.opcion === 'dos';
    const idFinal = (c) => (esCopia(c) || c.ocupado ? idCopia(c.id, c.h) : c.que === 'distinta' ? c.idAca : c.id);
    const fotoPara = async (clave, nueva, extra = {}) => {
        const f = await respaldo.foto(clave);
        if (!f) return null;
        const ajuste = f.ajuste?.taller && mapaTaller.has(f.ajuste.taller) ? { ajuste: { ...f.ajuste, taller: mapaTaller.get(f.ajuste.taller) } } : {};
        return { ...f, ...ajuste, ...extra, clave: nueva };
    };
    const poner = async (fotos) => {
        const bien = fotos.filter(Boolean);
        if (bien.length) await ponerEnLaBase({ fotos: bien });
    };
    const apartar = async (desde, hasta) => {
        const f = await leerFotoCruda(desde);
        if (f) await ponerEnLaBase({ fotos: [{ ...f, clave: hasta }] });
    };

    // El taller.
    const jugadores = leerLista(local[TALLER]);
    for (const c of van.filter((x) => x.clase === 'taller')) {
        const id = idFinal(c);
        if (id !== c.id) mapaTaller.set(c.id, id);
        else mapaTaller.delete(c.id);
        const nombre = esCopia(c) ? conSufijo(c.nombre, 60) : c.nombre;
        const j = { ...c.dato, id, nombre };
        if (c.que === 'distinta' && c.opcion === 'respaldo') {
            const guardada = `papelera:taller:${idTirada(c)}:${ahora}`;
            await apartar(`taller:${c.idAca}`, guardada);
            tirar.push({ tipo: 'taller', nombre: c.deAca.nombre, jugador: { ...c.deAca, id: idTirada(c) }, guardada });
            jugadores[jugadores.findIndex((x) => x?.id === c.idAca)] = j;
            alFinal.push({ fotos: [[`taller:${c.id}`, `taller:${id}`, { nombre }]] });
        } else {
            jugadores.push(j);
            await poner([await fotoPara(`taller:${c.id}`, `taller:${id}`, { nombre })]);
        }
        sumado[`taller|${id}`] = c.h;
        paso();
    }
    nuevoLocal[TALLER] = JSON.stringify(jugadores);

    // Las gráficas de cada formato.
    for (const c of van.filter((x) => x.clase === 'grafica')) {
        const clave = idFinal(c);
        if (clave !== c.id) mapaGraficas.set(c.id, clave);
        else mapaGraficas.delete(c.id);
        if (c.que === 'distinta' && c.opcion === 'respaldo') {
            const suya = idTirada(c), guardada = `papelera:${suya}:${ahora.toString(36)}`;
            await apartar(c.idAca, guardada);
            tirar.push({ tipo: 'foto', nombre: c.deAca.nombre || c.nombre, prefijo: c.prefijo, clave: suya, guardada });
            alFinal.push({ fotos: [[c.id, clave, {}]] });
        } else await poner([await fotoPara(c.id, clave, esCopia(c) ? { nombre: conSufijo(c.nombre, 60) } : {})]);
        sumado[`foto|${clave}`] = c.h;
        paso();
    }

    // Las ediciones.
    const conOtroId = (t, ed, id) => (id === ed.id ? ed : { ...leer(JSON.stringify(ed).replaceAll(`${t.tipo}:${ed.id}:`, `${t.tipo}:${id}:`), ed), id });
    const conTaller = (ed) => (Array.isArray(ed.jugadores) && mapaTaller.size ? { ...ed, jugadores: ed.jugadores.map((j) => (mapaTaller.has(j?.taller) ? { ...j, taller: mapaTaller.get(j.taller) } : j)) } : ed);
    for (const t of EDICIONES) {
        const suyas = van.filter((x) => x.clase === 'edicion' && x.t === t);
        if (!suyas.length) continue;
        const lista = leerLista(local[t.clave]);
        for (const c of suyas) {
            const id = idFinal(c);
            if (id !== c.id) mapaEdicion.set(`${t.tipo}|${c.id}`, id);
            const ed = conTaller(conOtroId(t, c.dato, id));
            if (esCopia(c)) ed.nombre = conSufijo(c.nombre, t.max);
            const llegan = plan.fotosDeEdicion('alla', t, c.dato).map((f) => [f.clave, `${t.fotos(id)[f.k]}${f.cola}`, {}]);
            if (c.que === 'distinta' && c.opcion === 'respaldo') {
                const otro = idTirada(c), antes = t.papelera.quietas ? '' : 'papelera:';
                const suyasFotos = plan.fotosDeEdicion('aca', t, c.deAca);
                for (const f of suyasFotos) await apartar(f.clave, `${antes}${t.fotos(otro)[f.k]}${f.cola}`);
                tirar.push({ tipo: t.papelera.tipo, nombre: c.deAca.nombre, [t.papelera.campo]: conOtroId(t, c.deAca, otro) });
                lista[lista.findIndex((x) => x?.id === c.idAca)] = ed;
                const quedan = new Set(llegan.map((f) => f[1]));
                alFinal.push({ fotos: llegan, sacar: suyasFotos.map((f) => f.clave).filter((k) => !quedan.has(k)) });
            } else {
                for (const [de, a] of llegan) await poner([await fotoPara(de, a)]);
                lista.push(ed);
            }
            sumado[`${t.tipo}|${id}`] = c.h;
            paso();
        }
        nuevoLocal[t.clave] = JSON.stringify(lista);
    }

    // Las rondas, cada una con su audio. Una copia no comparte la pista de efectos con la otra: al borrar una, se iría la
    // de las dos (se busca por el id o por la fecha, por eso el milisegundo de más).
    const TIPO_DE_EDICION = { quien: 'falta', pase: 'falta', juntos: 'falta' };
    for (const c of van.filter((x) => x.clase === 'ronda')) {
        const r = await respaldo.leerRonda(c.lugar);
        const audio = await respaldo.audio(r.id);
        const id = idFinal(c);
        const otra = mapaEdicion.get(`${TIPO_DE_EDICION[r.juego] ?? r.juego}|${r.edicion}`);
        const nueva = { ...r, id, ...(otra ? { edicion: otra } : {}), ...(id !== c.id ? { pista: null, fecha: Number(r.fecha) + 1 } : {}), ...(esCopia(c) ? { nombre: conSufijo(c.nombre, 40) } : {}) };
        const rondas = [nueva], audios = audio ? [{ ...audio, id }] : [];
        if (c.que === 'distinta' && c.opcion === 'respaldo') {
            const vieja = await leerRonda(c.idAca), suAudio = await leerAudio(c.idAca), otro = idTirada(c);
            if (vieja) rondas.push({ ...vieja, id: otro, fecha: Number(vieja.fecha) + 1, pista: null, borrada: ahora });
            if (suAudio) audios.push({ ...suAudio, id: otro });
        }
        await ponerEnLaBase({ rondas, audios });
        sumado[`ronda|${id}`] = c.h;
        paso();
    }

    // Lo que es uno solo.
    const elegidas = [...sueltas.nuevas, ...(sueltas.opcion === 'respaldo' ? sueltas.distintas : [])];
    const conGraficas = (texto) => [...mapaGraficas].reduce((s, [de, a]) => s.replaceAll(JSON.stringify(de), JSON.stringify(a)), texto);
    for (const x of elegidas) {
        if (x.foto) sueltas.nuevas.includes(x) ? await poner([await fotoPara(x.foto, x.foto)]) : alFinal.push({ fotos: [[x.foto, x.foto, {}]] });
        else nuevoLocal[x.local] = conGraficas(respaldo.local[x.local]);
        paso();
    }

    // Las listas que se juntan: lo de acá primero.
    for (const k of ['pfc:escudos:aprendidos', 'pfc:taller:nombres-tandas']) {
        const suyo = leer(respaldo.local[k], {});
        if (Object.keys(suyo).length) nuevoLocal[k] = JSON.stringify({ ...suyo, ...leer(local[k], {}) });
    }
    const juntar = (k, campo, max) => {
        const deAca = leerLista(local[k]), hay = new Set(deAca.map((x) => x?.[campo]));
        const porFecha = (a, b) => (b.fecha ?? 0) - (a.fecha ?? 0);
        const llegan = leerLista(respaldo.local[k]).filter((x) => typeof x?.[campo] === 'string' && !hay.has(x[campo])).sort(porFecha).slice(0, Math.max(0, max - deAca.length));
        if (llegan.length) nuevoLocal[k] = JSON.stringify([...deAca, ...llegan].sort(porFecha));
    };
    juntar('pfc:efectos:pistas', 'id', MAX_PISTAS);
    juntar('pfc:cargar-video:borradores', 'clave', MAX_BORRADORES);
    if (tirar.length) nuevoLocal['pfc:papelera'] = JSON.stringify([...tirar.map((x, i) => ({ ...x, id: `p${ahora.toString(36)}s${i}`, fecha: ahora })), ...leerLista(local['pfc:papelera'])]);
    nuevoLocal[SUMADO] = JSON.stringify(sumado);

    // Todo junto: si alguna no entra, quedan las de antes.
    const antes = Object.fromEntries(Object.keys(nuevoLocal).map((k) => [k, localStorage.getItem(k)]));
    try {
        for (const [k, v] of Object.entries(nuevoLocal)) if (v !== antes[k]) localStorage.setItem(k, v);
    } catch (e) {
        for (const [k, v] of Object.entries(antes)) {
            try {
                v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
            } catch {
                /* era lo que ya entraba */
            }
        }
        throw e;
    }
    for (const x of alFinal) {
        const fotos = [];
        for (const [de, a, extra] of x.fotos) fotos.push(await fotoPara(de, a, extra));
        await ponerEnLaBase({ fotos: fotos.filter(Boolean), sacarFotos: x.sacar ?? [] });
    }
    avanzar?.(1);
    return { cuantas: van.length + elegidas.length };
}
