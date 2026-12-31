// Lo que Rondas necesita saber de cada juego: Mano a mano, las parejas, «5, 4, 3, 2, 1», Versus y el censo.
// Es una parte de js/juegos-ronda.js, que se partió el 28/12/2026 (PF: «partir las cuatro pantallas grandes que quedaron enteras»). Importa de la base
// (js/juegos-ronda-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import * as PAR from './parejas-video.js';
import * as CU from './cuenta-video.js';
import { prepararVersus, dibujarVersusVideo, votosVersus, entraVersus, hastaEntra, ganaVersus, finVersus, ultimoVoto as ultimoVersus, VISTA_VERSUS, SALIDA_VERSUS, ENCUADRE_VERSUS, MIN_ENTRE as ENTRE_VERSUS } from './versus-video.js';
import { prepararCenso, dibujarCensoVideo, votosCenso, ganaCenso, ultimoVoto, finCenso, VISTA_CENSO, SALIDA_CENSO, ENCUADRE_CENSO, MIN_ENTRE as ENTRE_CENSO } from './censo-video.js';
import { presentacionDuelos, limitesPresentacionDuelos, ENTRA as ENTRA_DUELOS, ELIGE_MIN as ELIGE_MIN_DUELOS, MUESTRA as MUESTRA_DUELOS, tiemposDuelos as tiemposMano, prepararDuelos, dibujarDuelosVideo, flechaDeJugador, VISTA_DUELOS, SALIDA_DUELOS, ENCUADRE_DUELOS, listaPresentacionDuelos, puedenPasarDuelos, eventosDuelos, finDuelos } from './duelos-video.js';
import { decima, traeDe } from './juegos-ronda-base.js';
import { TERMINA } from './juegos-ronda-clasicos.js';
import { NOMBRES_JUGADORES, laBarrida, primeraDe } from './juegos-ronda-once.js';

// ---------- Mano a mano, las parejas, la cuenta, Versus y el censo ----------
// Mano a mano (PF, 21/12/2026): cada marca es un duelo (a.k, en orden) y a quién eligió (a.cat: 0, el de la
// izquierda; 1, el de la derecha; se cambia con 1 y 2). En su momento cae la flecha y el que pierde se va; el que gana
// queda a la izquierda y entra el siguiente. «Aparece» (r.desde): cuándo arranca la presentación (o, sin presentación,
// cuándo entran los dos primeros). «Entra» de cada duelo (menos el primero): cuándo entra el de la derecha. «Termina»
// (r.fin): si quedó un duelo sin elegir, ahí se va el de la derecha. Sale sin fondo, con escala y altura.
const APARECE_DUELOS = {
    que: 'presentacion',
    campo: 'desde',
    rotulo: 'Arranca',
    nota: 'la presentación',
    tiene: (r, k) => k === 0,
    tiempo: (r) => presentacionDuelos(r).desde,
    limites: (r) => limitesPresentacionDuelos(r),
    elegido: () => true,
    aca: 'Que arranque en el cursor'
};
// Lo mínimo entre una marca y la siguiente: la flecha, lo que tarda en entrar el que sigue y que llegue a quedarse.
const ENTRE_DUELOS = MUESTRA_DUELOS + 0.2 + ENTRA_DUELOS + ELIGE_MIN_DUELOS;
const ENTRA_DUELO = {
    que: 'aparece',
    rotulo: 'Entra',
    tiene: (r, k) => k > 0,
    tiempo: (r, k) => tiemposMano(r)[k]?.e,
    limites: (r, k) => {
        const D = tiemposMano(r);
        const min = (D[k - 1]?.m ?? 0) + 0.15;
        return [min, Math.max(min, (r.aciertos[k]?.momento ?? Infinity) - ENTRA_DUELOS - ELIGE_MIN_DUELOS)];
    },
    elegido: (r, k) => Number.isFinite(r.aciertos[k]?.aparece),
    solo: () => 'solo, cuando se va el anterior',
    aca: 'Que entre en el cursor',
    volver: 'Que entre solo'
};
const LADOS_DUELOS = [['IZQUIERDA', '#6CB4EE'], ['DERECHA', '#FFB020']];
// El que eligió en el duelo de la marca a (el de la izquierda de ese momento o el que entró por la derecha).
const elegidoDuelos = (r, a) => {
    const d = tiemposMano(r).find((x) => x.k === a.k);
    return (r.jugadores ?? [])[a.cat === 1 ? a.k + 1 : (d?.izq ?? 0)];
};
const paresDuelos = (r, a) => {
    const d = tiemposMano(r).find((x) => x.k === a.k);
    return [(r.jugadores ?? [])[d?.izq ?? 0], (r.jugadores ?? [])[a.k + 1]];
};
const itemDuelos = (r, id) => {
    const j = (r.jugadores ?? []).find((x) => x.id === id);
    return { src: id, img: j?.foto || '', nombre: j?.nombre ?? id };
};
export const duelos = {
    titulo: 'Mano a mano',
    tituloDe: (r) => `Mano a mano${r.nombreEdicion ? ` · ${r.nombreEdicion}` : ''}`,
    ancho: VISTA_DUELOS.ancho,
    alto: VISTA_DUELOS.alto,
    salida: SALIDA_DUELOS,
    magenta: true,
    transparente: { ancho: 1080, alto: 1920 },
    encuadre: ENCUADRE_DUELOS,
    nombres: NOMBRES_JUGADORES,
    preparar: (r) => prepararDuelos(r),
    dibujar: (c, t, r, marcas = r.aciertos, opciones) => dibujarDuelosVideo(c, t, r, marcas, opciones),
    // Hasta 2,5 s después de que el último quedó en el centro (o de la última marca).
    duracion: (r) => decima(Math.max(finDuelos(r), ...r.aciertos.map((a) => a.momento)) + 2.5),
    // El pop cuando cae la flecha (cuando se ve) y un woosh cada vez que entra alguien.
    eventos: (r) => [...r.eventos.filter((e) => e.tipo !== 'pop'), ...eventosDuelos(r)].sort((a, b) => a.t - b.t),
    // La carita del que ganó, a quién le ganó y, para elegir quién gana, los dos con su nombre.
    mini: (r, a) => {
        const [izq, der] = paresDuelos(r, a);
        const [gana, pierde] = a.cat === 1 ? [der, izq] : [izq, der];
        return { src: gana?.foto, contra: pierde?.foto, a: pierde?.nombre };
    },
    etiqueta: (r, a) => {
        const [lado, color] = LADOS_DUELOS[a.cat === 1 ? 1 : 0];
        return { corto: String(elegidoDuelos(r, a)?.nombre ?? '?').toUpperCase(), detalle: `EL DE LA ${lado}`, color, frase: 'gana el duelo' };
    },
    rotuloOpciones: 'Gana',
    opciones: (r, a) => LADOS_DUELOS.map(([texto, color], k) => ({ texto: a ? String(paresDuelos(r, a)[k]?.nombre ?? texto).toUpperCase() : texto, color })),
    resumen: (r) => {
        const n = Math.max(0, (r.jugadores ?? []).length - 1);
        if (r.aciertos.length < n) return `${r.aciertos.length} de ${n} duelos`;
        const ultimo = r.aciertos.at(-1);
        return ultimo ? `Quedó ${String(elegidoDuelos(r, ultimo)?.nombre ?? '?').toUpperCase()}` : '';
    },
    // Cada una, cuando el de la derecha ya llegó, y sin pisar la siguiente.
    limites: (r, a) => {
        const k = r.aciertos.indexOf(a);
        const d = tiemposMano(r, r.aciertos.slice(0, Math.max(0, k)))[Math.max(0, k)];
        const min = (d?.e ?? 0) + ENTRA_DUELOS + ELIGE_MIN_DUELOS;
        const sigue = r.aciertos[k + 1];
        return [min, sigue ? Math.max(min, sigue.momento - ENTRE_DUELOS) : Infinity];
    },
    // Las flechas, en Rondas: la de cada jugador (id null: la de todos) y cuándo se ve por primera vez.
    flechas: {
        de: (r, id) => flechaDeJugador(id ? r : { flecha: r.flecha }, (r.jugadores ?? []).find((j) => j.id === id)),
        cuando: (r, id) => r.aciertos.find((a) => elegidoDuelos(r, a)?.id === id)?.momento
    },
    // El video arranca medio segundo antes de la presentación.
    inicio: (r) => Math.max(0, presentacionDuelos(r).desde - 0.5),
    extras: [APARECE_DUELOS, ENTRA_DUELO, TERMINA],
    fotos: false,
    // La presentación (1 · Presentación, en Rondas): qué jugadores pasan, de a dos, en qué orden y cuándo arranca. Los
    // dos del primer duelo entran al final y se quedan.
    presentacion: {
        caras: true,
        pares: true, // pasan de a dos: en la fila se ven de a dos
        items: (r) => puedenPasarDuelos(r).map((id) => itemDuelos(r, id)),
        primero: (r) => (r.jugadores ?? []).slice(0, 2).map((j) => itemDuelos(r, j.id)),
        lista: (r) => listaPresentacionDuelos(r),
        desde: (r) => presentacionDuelos(r).desde,
        llega: (r) => presentacionDuelos(r).e0 + ENTRA_DUELOS,
        limites: (r) => limitesPresentacionDuelos(r),
        pasan: (r) => [presentacionDuelos(r).ids.length, listaPresentacionDuelos(r).length],
        explica: {
            sin: 'los dos del primer duelo entran solos, sin que pase nadie antes',
            con: (quedan) => `Pasan de a dos antes de arrancar. Al final quedan ${quedan.map((q) => q.nombre).join(' y ') || 'los del primer duelo'}.`
        }
    },
    aspecto: { de: traeDe(() => import('./duelos.js'), 'aspectoDeEdicion'), trae: 'Trae las flechas, los nombres con sus colores y las fotos como están ahora en la edición. Las marcas no se tocan.' }
};

// ¿Quién es más grande? (PF, 24/12/2026): cada marca es una pareja (a.k, en orden) y a cuál eligió (a.cat: 0, el de la izquierda; 1, el de
// la derecha; 2, iguales). El video empieza siempre con todo puesto. «Se enciende»: desde cuándo se
// prende la pareja que se pregunta. «Termina» (r.fin): ahí va la ola de los elegidos. Sale sin fondo, con escala y altura.
const LADOS_PAREJAS = [['IZQUIERDA', '#6CB4EE'], ['DERECHA', '#FFB020'], ['IGUALES', '#C9D2CC']];
const nombreEscudo = (src) => decodeURI(String(src ?? '?')).split('/').at(-1).replace(/\.webp$/, '').toLocaleUpperCase('es');
const ultimaPareja = (r) => Math.max(r.entra ?? 0, ...r.aciertos.map((a) => a.momento));
export const parejas = {
    titulo: '¿Quién es más grande?',
    tituloDe: (r) => `¿Quién es más grande?${r.nombreEdicion ? ` · ${r.nombreEdicion}` : ''}`,
    ancho: PAR.VISTA_PAREJAS.ancho,
    alto: PAR.VISTA_PAREJAS.alto,
    salida: PAR.SALIDA_PAREJAS,
    magenta: true,
    transparente: { ancho: 1080, alto: 1920 },
    encuadre: PAR.ENCUADRE_PAREJAS,
    quieta: false, // la gráfica quieta (js/grafica-quieta.js) no se usa acá hasta tener una ronda de muestra que la compruebe (pruebas/tmp/v32/quieta.mjs)
    textoY: 560, // dónde van los subtítulos de entrada: arriba de los escudos y del título (se mueven a mano)
    preparar: (r) => PAR.prepararParejas(r),
    dibujar: (c, t, r, marcas = r.aciertos, opciones) => PAR.dibujarParejasVideo(c, t, r, marcas, opciones),
    duracion: (r) => decima(Math.max(PAR.finParejas(r), ultimaPareja(r)) + PAR.AL_FINAL),
    // La barrida cuando aparecen y un pop en cada respuesta.
    suenan: ['pop', 'barrida'],
    eventos: (r) => [laBarrida(r), ...r.eventos.filter((e) => e.tipo !== 'pop'), ...PAR.eventosParejas(r)].sort((a, b) => a.t - b.t),
    mini: (r, a) => {
        const p = r.parejas?.[a.k], otro = a.cat === 1 ? p?.a : p?.b;
        return { src: a.cat === 1 ? p?.b : p?.a, contra: otro, a: nombreEscudo(otro), escudo: true };
    },
    etiqueta: (r, a) => {
        const p = r.parejas?.[a.k], [lado, color] = LADOS_PAREJAS[a.cat] ?? LADOS_PAREJAS[0];
        return a.cat === 2
            ? { corto: 'IGUALES', detalle: `${nombreEscudo(p?.a)} · ${nombreEscudo(p?.b)}`, color, frase: 'quedan los dos' }
            : { corto: nombreEscudo(a.cat === 1 ? p?.b : p?.a), detalle: `EL DE LA ${lado}`, color, frase: 'es el más grande' };
    },
    rotuloOpciones: 'Más grande',
    opciones: (r, a) => LADOS_PAREJAS.map(([texto, color], k) => ({ texto: a && k < 2 ? nombreEscudo(r.parejas?.[a.k]?.[k ? 'b' : 'a']) : texto, color })),
    resumen: (r) => `${r.aciertos.length} de ${(r.parejas ?? []).length} parejas`,
    limites: (r, a) => {
        const k = r.aciertos.indexOf(a), antes = r.aciertos[k - 1], sigue = r.aciertos[k + 1];
        const min = antes ? antes.momento + PAR.ENTRE : (r.entra ?? 0) + PAR.PRIMERA;
        return [min, sigue ? Math.max(min, sigue.momento - PAR.ENTRE) : Infinity];
    },
    inicio: (r) => r.entra ?? 0,
    previa: (r) => ((r.entra ?? 0) >= PAR.PREVIA ? PAR.PREVIA : 0),
    yaPuesta: Infinity, // siempre, desde el primer cuadro del terminado
    extras: [
        {
            que: 'aparece',
            rotulo: 'Se enciende',
            tiene: () => true,
            tiempo: (r, k) => PAR.tiemposParejas(r)[k]?.de,
            limites: (r, k) => {
                const min = (r.aciertos[k - 1]?.momento ?? r.entra ?? 0) + 0.05;
                return [min, Math.max(min, (r.aciertos[k]?.momento ?? Infinity) - 0.1)];
            },
            elegido: (r, k) => Number.isFinite(r.aciertos[k]?.aparece),
            solo: (r, k) => (k ? 'sola, después de la anterior' : 'sola, antes de la primera respuesta'),
            aca: 'Que se encienda en el cursor',
            volver: 'Que se encienda sola'
        },
        TERMINA
    ],
    fotos: false,
    retoques: {
        titulo: 'El título',
        opciones: { campo: 'titulo', lista: PAR.TITULOS, de: (r) => r.titulo ?? 'chico' },
        barras: (r) => (r.titulo === 'no' ? [] : [
            { campo: 'tituloK', rotulo: 'Tamaño', ...PAR.TITULO_A_MANO.tituloK, paso: 0.01, normal: 1, dice: (x) => `${Math.round(x * 100)} %` },
            { campo: 'tituloY', rotulo: 'Altura', ...PAR.TITULO_A_MANO.tituloY, paso: 2, normal: 0, dice: () => '' }
        ])
    },
    aspecto: { de: traeDe(() => import('./parejas.js'), 'aspectoDeEdicion'), trae: 'Trae los escudos de cada pareja y el título como están ahora en la edición. Las marcas no se tocan.' }
};

// «5, 4, 3, 2, 1» (PF, 24/12/2026): cada marca es una respuesta (a.k: su lugar en la pirámide, en orden) y si la dijo (a.cat: 0, bien; 1, no
// supo). La pirámide está desde el primer cuadro. En la primera respuesta van, además, cuándo dice cada número (r.cuenta) y cuándo se
// van (r.salen); en la primera de cada fila, cuándo se enciende la fila (a.aparece). «Termina» (r.fin): ahí va la ola. Sale sin fondo.
const CAT_CUENTA = [['BIEN', '#19E065'], ['NO SUPO', '#E5243B']];
const puestoCuenta = (r, a) => r.puestos?.[a.k] ?? null;
const ultimaCuenta = (r) => Math.max(r.entra ?? 0, ...r.aciertos.map((a) => a.momento));
const primeraCuenta = (r) => Math.min(Infinity, ...r.aciertos.map((a) => a.momento));
const DICE_CUENTA = CU.FILAS.map((n, i) => ({
    que: `dice${n}`,
    campo: 'cuenta',
    rotulo: `Dice ${n}`,
    corto: `«${n}»`, // en la onda: los cinco van muy seguidos
    tiene: (r, k) => k === primeraDe(r) && Number.isFinite(r.cuenta?.[i]),
    tiempo: (r) => r.cuenta[i],
    limites: (r) => {
        const min = i ? r.cuenta[i - 1] + 0.06 : r.entra ?? 0;
        return [min, Math.max(min, Math.min(Number.isFinite(r.cuenta[i + 1]) ? r.cuenta[i + 1] : Infinity, primeraCuenta(r)) - 0.06)];
    },
    elegido: () => true,
    poner: (r, t) => (r.cuenta = r.cuenta.map((x, j) => (j === i ? t : x))),
    aca: `Que diga «${n}» en el cursor`
}));
export const cuenta = {
    titulo: '5, 4, 3, 2, 1',
    tituloDe: (r) => `5, 4, 3, 2, 1${r.nombreEdicion ? ` · ${r.nombreEdicion}` : ''}`,
    ancho: CU.VISTA_CUENTA.ancho,
    alto: CU.VISTA_CUENTA.alto,
    salida: CU.SALIDA_CUENTA,
    magenta: true,
    transparente: { ancho: 1080, alto: 1920 },
    encuadre: CU.ENCUADRE_CUENTA,
    quieta: false, // la gráfica quieta (js/grafica-quieta.js) no se usa acá hasta tener una ronda de muestra que la compruebe (pruebas/tmp/v32/quieta.mjs)
    textoY: 600, // dónde van los subtítulos de entrada: arriba de la pirámide (se mueven a mano)
    preparar: (r) => CU.prepararCuenta(r),
    dibujar: (c, t, r, marcas = r.aciertos, opciones) => CU.dibujarCuentaVideo(c, t, r, marcas, opciones),
    duracion: (r) => decima(Math.max(CU.finCuenta(r), ultimaCuenta(r)) + CU.AL_FINAL),
    // Un pop suave con cada número, otro con cada respuesta y el «no» si no supo.
    suenan: ['pop', 'no'],
    eventos: (r) => [...(r.eventos ?? []).filter((e) => e.tipo !== 'pop' && e.tipo !== 'no'), ...CU.eventosCuenta(r)].sort((a, b) => a.t - b.t),
    mini: (r, a) => {
        const p = puestoCuenta(r, a);
        return a.cat === 1 ? {} : { src: p?.foto ?? p?.src, escudo: Boolean(p?.src) };
    },
    etiqueta: (r, a) => {
        const f = CU.filaDe(a.k), [texto, color] = CAT_CUENTA[a.cat === 1 ? 1 : 0], nombre = String(puestoCuenta(r, a)?.nombre ?? '').trim();
        return { corto: a.cat === 1 ? texto : nombre.toLocaleUpperCase('es') || `RESPUESTA ${a.k + 1}`, detalle: `FILA DE ${CU.FILAS[f]} · ${a.k - CU.primeroDe(f) + 1}.ª`, color, frase: a.cat === 1 ? 'sale la cruz' : 'aparece su gráfica' };
    },
    rotuloOpciones: 'Fue',
    opciones: () => CAT_CUENTA.map(([texto, color]) => ({ texto, color })),
    resumen: (r) => `${r.aciertos.filter((a) => a.cat !== 1).length} de ${CU.PUESTOS}`,
    limites: (r, a) => {
        const k = r.aciertos.indexOf(a), antes = r.aciertos[k - 1], sigue = r.aciertos[k + 1];
        const min = antes ? antes.momento + CU.ENTRE : (r.entra ?? 0) + CU.PRIMERA;
        return [min, sigue ? Math.max(min, sigue.momento - CU.ENTRE) : Infinity];
    },
    inicio: (r) => r.entra ?? 0,
    previa: (r) => ((r.entra ?? 0) >= CU.PREVIA ? CU.PREVIA : 0),
    yaPuesta: Infinity, // siempre, desde el primer cuadro del terminado
    // Cómo sale el nombre de cada respuesta, para corregirlo ya en la ronda.
    nombres: {
        lista: (r) => (r.puestos ?? []).flatMap((p, k) => (p ? [{ clave: String(k), nombre: p.nombre ?? '', entero: '', de: `Fila de ${CU.FILAS[CU.filaDe(k)]}` }] : [])),
        poner: (r, clave, texto) => (texto ? { puestos: r.puestos.map((p, k) => (String(k) === clave ? { ...p, nombre: texto } : p)) } : null),
        de: (r, a) => (a.cat !== 1 && puestoCuenta(r, a) ? String(a.k) : null)
    },
    extras: [
        ...DICE_CUENTA,
        {
            que: 'salen',
            campo: 'salen',
            rotulo: 'Se van los números',
            tiene: (r, k) => k === primeraDe(r) && (r.cuenta ?? []).some(Number.isFinite),
            // Sin marcarlo, se van cuando se enciende la primera fila: no es otra marca en la onda.
            tiempo: (r) => (Number.isFinite(r.salen) ? CU.tiemposCuenta(r).salen : undefined),
            limites: (r) => {
                const min = Math.max(r.entra ?? 0, ...(r.cuenta ?? []).filter(Number.isFinite)) + 0.2;
                return [min, Math.max(min, primeraCuenta(r) - 0.1)];
            },
            elegido: (r) => Number.isFinite(r.salen),
            nada: 'cuando empieza la primera fila',
            aca: 'Que se vayan en el cursor',
            volver: 'Que se vayan con la fila'
        },
        {
            que: 'aparece',
            rotulo: 'Empieza la fila',
            primero: 'la marca la primera respuesta de su fila',
            tiene: (r, k) => CU.primeroDe(CU.filaDe(r.aciertos[k]?.k ?? -1)) === r.aciertos[k]?.k,
            tiempo: (r, k) => CU.tiemposCuenta(r).de[CU.filaDe(r.aciertos[k].k)],
            limites: (r, k) => {
                const a = r.aciertos[k], antes = Math.max(r.entra ?? 0, ...(r.cuenta ?? []).filter(Number.isFinite), ...r.aciertos.filter((x) => x.momento < a.momento).map((x) => x.momento)) + 0.1;
                return [antes, Math.max(antes, a.momento - 0.1)];
            },
            elegido: (r, k) => Number.isFinite(r.aciertos[k]?.aparece),
            solo: (r, k) => (r.aciertos[k]?.k ? 'sola, después de completar la fila anterior' : 'sola, antes de la primera respuesta'),
            aca: 'Que empiece en el cursor',
            volver: 'Que empiece sola'
        },
        TERMINA
    ],
    otrosTiempos: { campos: ['salen'], listas: ['cuenta'] },
    // La consigna de cada fila (PF, 24/12/2026): al cortar el video sale sola como subtítulo, desde que se enciende la fila y, como mucho,
    // hasta la primera respuesta.
    frases: (r) => {
        const T = CU.tiemposCuenta(r);
        return CU.FILAS.flatMap((_, f) => {
            const texto = String(r.consignas?.[f] ?? '').trim(), primera = T.A.find((a) => CU.filaDe(a.k) === f)?.momento;
            return texto && Number.isFinite(T.de[f]) ? [{ id: `fila${f}`, texto, desde: T.de[f], ...(Number.isFinite(primera) ? { hasta: primera - 0.05 } : {}) }] : [];
        });
    },
    fotos: false,
    aspecto: { de: traeDe(() => import('./cuenta.js'), 'aspectoDeCuenta'), trae: 'Trae los círculos de cada fila, su consigna y la gráfica y el nombre de cada respuesta como están ahora en la edición. Las marcas no se tocan.' }
};

// Con qué persona quedó definido (si fue antes de la última).
const yaGano = (r, g) => (g && g.k < r.aciertos.length - 1 ? ` (ganó en la ${g.k + 1})` : '');

// Versus (PF, 22/12/2026): cada marca es una persona (a.k, en orden) y a quién eligió (a.cat: 0, el de la izquierda; 1, el
// de la derecha). Como el censo, arranca en el segundo 0 del video que se cargó y sale sin fondo. «Números» (r.entra):
// cuándo se va la pregunta y entran los contadores.
const LADOS_VERSUS = ['#6CB4EE', '#FFB020'];
export const versus = {
    titulo: 'Versus',
    tituloDe: (r) => `Versus${r.nombreEdicion ? ` · ${r.nombreEdicion}` : ''}`,
    ancho: VISTA_VERSUS.ancho,
    alto: VISTA_VERSUS.alto,
    salida: SALIDA_VERSUS,
    magenta: true,
    transparente: { ancho: 1080, alto: 1920 },
    encuadre: ENCUADRE_VERSUS,
    preparar: (r) => prepararVersus(r),
    dibujar: (c, t, r, marcas = r.aciertos, opciones) => dibujarVersusVideo(c, t, r, marcas, opciones),
    duracion: (r) => decima(finVersus(r)),
    eventos: (r) => r.eventos ?? [],
    mini: (r, a) => ({ src: r.jugadores?.[a.cat]?.foto }),
    etiqueta: (r, a) => ({ corto: String(r.jugadores?.[a.cat]?.nombre || '?').toUpperCase(), detalle: `PERSONA ${r.aciertos.indexOf(a) + 1}`, color: LADOS_VERSUS[a.cat] ?? '#6CB4EE', frase: 'lo elige' }),
    rotuloOpciones: 'Elige',
    opciones: (r) => (r.jugadores ?? []).map((j, k) => ({ texto: j.nombre || (k ? 'Derecha' : 'Izquierda'), color: LADOS_VERSUS[k] })),
    resumen: (r) => {
        const [a, b] = votosVersus(r), [x, y] = r.jugadores ?? [];
        return `${x?.nombre ?? '?'} ${a} a ${b} ${y?.nombre ?? '?'}${yaGano(r, ganaVersus(r))}`;
    },
    limites: (r, a) => {
        const k = r.aciertos.indexOf(a);
        const antes = r.aciertos[k - 1], sigue = r.aciertos[k + 1];
        return [antes ? antes.momento + ENTRE_VERSUS : 0, sigue ? sigue.momento - ENTRE_VERSUS : Infinity];
    },
    inicio: () => 0,
    extras: [
        { que: 'numeros', campo: 'entra', rotulo: 'Números', nota: 'se va la pregunta', tiene: (r, k) => k === 0, tiempo: (r) => entraVersus(r), limites: (r) => [0, hastaEntra(r)], elegido: () => true, aca: 'Que los números entren en el cursor' },
        { ...TERMINA, tiempo: (r) => finVersus(r), limites: (r) => [ultimoVersus(r) + 0.5, Infinity] }
    ],
    fotos: false,
    aspecto: { de: traeDe(() => import('./versus.js'), 'aspectoDeVersus'), trae: 'Trae el título, los nombres, las gráficas y a cuántas personas se llega, como están ahora en el versus. Los votos no se tocan.' }
};

// Censo de hinchas (PF, 21/12/2026): cada marca es una persona (a.k, en orden) y el equipo que nombró (a.cat, cuál de
// r.equipos). Las personas se cuentan solas, por los cortes del video (r.cortes). Arranca en el segundo 0 del video que
// se cargó, así puesta encima calza sola. Sale sin fondo, con escala y altura. Sin sonidos: el video ya tiene las voces.
export const censo = {
    titulo: 'Censo de hinchas',
    ancho: VISTA_CENSO.ancho,
    alto: VISTA_CENSO.alto,
    salida: SALIDA_CENSO,
    magenta: true,
    transparente: { ancho: 1080, alto: 1920 },
    encuadre: ENCUADRE_CENSO,
    preparar: (r) => prepararCenso(r),
    dibujar: (c, t, r, marcas = r.aciertos, opciones) => dibujarCensoVideo(c, t, r, marcas, opciones),
    duracion: (r) => decima(finCenso(r)),
    eventos: (r) => r.eventos ?? [],
    mini: (r, a) => ({ src: r.equipos?.[a.cat]?.src, escudo: true }),
    etiqueta: (r, a) => ({ corto: String(r.equipos?.[a.cat]?.nombre ?? '?').toUpperCase(), detalle: `PERSONA ${r.aciertos.indexOf(a) + 1}`, color: r.equipos?.[a.cat]?.cruz ? '#E8112D' : '#6CB4EE', frase: 'lo nombra' }),
    opciones: (r) => (r.equipos ?? []).map((e) => ({ texto: e.nombre, color: e.cruz ? '#E8112D' : '#6CB4EE' })),
    resumen: (r) => {
        const [primero] = votosCenso(r);
        return `${r.aciertos.length}${r.meta ? ` de ${r.meta}` : ''} personas${primero ? ` · primero, ${r.equipos[primero[0]]?.nombre ?? '?'} con ${primero[1]}` : ''}${yaGano(r, ganaCenso(r))}`;
    },
    limites: (r, a) => {
        const k = r.aciertos.indexOf(a);
        const antes = r.aciertos[k - 1], sigue = r.aciertos[k + 1];
        return [antes ? antes.momento + ENTRE_CENSO : 0, sigue ? sigue.momento - ENTRE_CENSO : Infinity];
    },
    inicio: () => 0,
    extras: [{ ...TERMINA, tiempo: (r) => finCenso(r), limites: (r) => [ultimoVoto(r) + 0.5, Infinity] }],
    fotos: false,
    aspecto: { de: traeDe(() => import('./censo.js'), 'aspectoDeCenso'), trae: 'Trae los nombres y los escudos de los equipos, cuántos van por fila, cuántos se ven y a cuántas personas se llega, como están ahora en el censo. Los votos no se tocan.' }
};
