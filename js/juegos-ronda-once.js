// Lo que Rondas necesita saber de cada juego: Adivina la formación, armar el 11, Pan y queso y el 11 ideal.
// Es una parte de js/juegos-ronda.js, que se partió el 28/12/2026 (PF: «partir las cuatro pantallas grandes que quedaron enteras»). Importa de la base
// (js/juegos-ronda-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { PREVIA as PREVIA_FORMACION, saleBanco, prepararFormacion, dibujarFormacionVideo, VISTA_FORMACION, SALIDA_FORMACION, ENCUADRE_FORMACION, CARTELES } from './formacion-video.js';
import { inicioDuelos, ELIGE_MIN, prepararPanYQueso, dibujarPanYQuesoVideo, VISTA_PANYQUESO, SALIDA_PANYQUESO, ENCUADRE_PANYQUESO, tiemposDuelos, ultimoAterriza, SIGUE } from './panyqueso-video.js';
import * as ARMA from './arma-video.js';
import { presentacionIdeal, PRESENTA_MIN as PRESENTA_MIN_IDEAL, ENTRA as ENTRA_IDEAL, ZOOM as ZOOM_IDEAL, MIN as MIN_IDEAL, tiemposIdeal, todosIdeal, QUEDA as QUEDA_IDEAL, PASA as PASA_IDEAL, alejaIdeal, repasosIdeal, cierraParte, dibujarIdealVideo, VISTA_IDEAL, SALIDA_IDEAL, ENCUADRE_IDEAL, minimoIdeal, eventosPresentacion as eventosPresentacionIdeal, PREVIA as PREVIA_IDEAL, SEGUIDOS as SEGUIDOS_IDEAL, ALEJA as ALEJA_IDEAL } from './ideal-video.js';
import { ultimaDe, TERMINA } from './juegos-ronda-clasicos.js';
import { decima, deFormacion, deOnce } from './juegos-ronda-base.js';

// ---------- Las formaciones y el 11 ----------
// Adivina la formación (PF, 20/12/2026): cada marca es un jugador que dijo (a.i, el lugar en la formación); en su
// momento su placa gira y aparece el nombre. Al terminar (r.fin, la raya «Termina»), los que no dijo aparecen en gris.
// Sale sin fondo (transparente o magenta en 4K), con escala y altura, y con el cartel LED de MAPAFUT.COM donde se marque
// que sale y que se va (r.carteles: [{ desde, hasta }]; `carteles` son sus cuentas, de js/formacion-video.js).
// «Aparece» (Adivina la formación): cuándo entra la cancha, en r.entra. Se ve y se arrastra con la primera respuesta.
// Los nombres, corregidos en la ronda (PF, 23/12/2026: «me olvidé de acortar el nombre de Roberto Carlos… una vez que ya estoy en
// la ronda no lo puedo cambiar»). Cada juego dice dónde los guarda. Vacío, vuelve al entero (en las formaciones) o queda como está.
const LINEAS_NOMBRE = { ARQ: 'Arquero', DEF: 'Defensor', MED: 'Mediocampista', DEL: 'Delantero', SUP: 'Entró' };
const NOMBRES_FORMACION = {
    lista: (r) => [
        ...(r.partido?.titulares ?? []).map((x, i) => ({ clave: `t${i}`, nombre: x.corto || x.nombre, entero: x.nombre, de: LINEAS_NOMBRE[x.l] ?? '' })),
        ...(r.juego === 'arma' ? r.otros ?? [] : []).map((nombre, i) => ({ clave: `o${i}`, nombre, entero: nombre, de: 'No jugó' }))
    ],
    poner(r, clave, texto) {
        const i = Number(clave.slice(1));
        if (clave[0] === 'o') return texto ? { otros: r.otros.map((x, k) => (k === i ? texto : x)) } : null;
        return { partido: { ...r.partido, titulares: r.partido.titulares.map((x, k) => (k === i ? { ...x, corto: texto || x.nombre } : x)) } };
    },
    de(r, a) {
        if (r.juego !== 'arma') return `t${a.i}`;
        const n = r.partido.titulares.length;
        return a.c || !Number.isFinite(a.cat) ? null : a.cat < n ? `t${a.cat}` : `o${a.cat - n}`;
    }
};
// Los que van en `duelos` (Pan y queso y 11 ideal): el de la izquierda, a; el de la derecha, b.
const nombresDeDuelos = (lados) => ({
    lista: (r) => (r.duelos ?? []).flatMap((d, k) => lados.map((l) => ({ clave: `${l}${k}`, nombre: d[l]?.nombre ?? '', entero: '', de: lados.length > 1 ? r.equipos?.[l === 'b' ? 1 : 0]?.nombre ?? '' : '' }))),
    poner: (r, clave, texto) => (texto ? { duelos: r.duelos.map((d, k) => (k === Number(clave.slice(1)) ? { ...d, [clave[0]]: { ...d[clave[0]], nombre: texto } } : d)) } : null),
    de: (r, a) => `${lados.length > 1 && a.cat ? 'b' : 'a'}${a.k}`
});
export const NOMBRES_JUGADORES = {
    lista: (r) => (r.jugadores ?? []).map((j) => ({ clave: String(j.id), nombre: j.nombre ?? '', entero: '', de: '' })),
    poner: (r, clave, texto) => (texto ? { jugadores: r.jugadores.map((j) => (String(j.id) === clave ? { ...j, nombre: texto } : j)) } : null)
};
export const primeraDe = (r) => r.aciertos.reduce((u, a, k) => (u < 0 || a.momento < r.aciertos[u].momento ? k : u), -1);
const APARECE_CANCHA = {
    que: 'cancha',
    campo: 'entra',
    rotulo: 'Arranca',
    nota: 'la cancha',
    tiene: (r, k) => k === primeraDe(r),
    tiempo: (r) => r.entra ?? 0,
    limites: (r) => [0, Math.max(0, Math.min(...r.aciertos.map((a) => a.momento)) - 0.8)],
    elegido: () => true,
    aca: 'Que arranque en el cursor'
};
// El video arranca con todo puesto. Sobre la cámara, si aparece más adelante, entra en lo de antes (previa); y si le falta menos de
// `yaPuesta` segundos cuando empieza el terminado, está desde el primer cuadro (js/camara-pantalla.js).
const ARRANCA_PUESTA = {
    inicio: (r) => r.entra ?? 0,
    previa: (r) => ((r.entra ?? 0) >= PREVIA_FORMACION ? PREVIA_FORMACION : 0),
    yaPuesta: 1
};
// Lo que suena con el brillo: una barrida suave (PF, 24/12/2026: eligió la B entre cinco, «no debería ser un ruido tan fuerte», y de los
// tres volúmenes, el 1). Con la voz al 100 %, queda unos 13 dB por debajo.
const BARRIDA = 0.323;
export const laBarrida = (r) => ({ tipo: 'barrida', t: r.entra ?? 0, vol: BARRIDA });
// «Suplentes» (r.banco): cuándo sale su franja de abajo de la cancha. Se corre desde la marca del primero que dijo (o la
// última, si no dijo a ninguno). `primero(r)`: el lugar de esa marca; `cuando(r)`: cuándo salen.
const haySuplentes = (r) => (r.partido?.titulares ?? []).some((x) => x.l === 'SUP');
const extraSuplentes = (primero, cuando) => ({
    que: 'banco',
    campo: 'banco',
    rotulo: 'Suplentes',
    nota: 'cuándo salen',
    tiene: (r, k) => haySuplentes(r) && k === (primero(r) >= 0 ? primero(r) : ultimaDe(r)),
    tiempo: (r) => cuando(r),
    limites: (r) => [(r.entra ?? 0) + 0.6, Math.max((r.entra ?? 0) + 0.6, primero(r) >= 0 ? r.aciertos[primero(r)].momento - 0.7 : r.fin)],
    elegido: (r) => Number.isFinite(r.banco),
    solo: (r) => (primero(r) >= 0 ? 'solos, antes del primero' : 'solos, al terminar'),
    aca: 'Que salgan en el cursor',
    volver: 'Que salgan solos'
});
const primeroDelBanco = (r, puesto) => r.aciertos.reduce((u, a, k) => (r.partido?.titulares?.[puesto(a)]?.l === 'SUP' && (u < 0 || a.momento < r.aciertos[u].momento) ? k : u), -1);
export const formacion = {
    titulo: 'Adivina la formación',
    tituloDe: (r) => `Adivina la formación · ${r.nombreClub ?? ''} · ${r.partido?.titulo ?? ''}`,
    ancho: VISTA_FORMACION.ancho,
    alto: VISTA_FORMACION.alto,
    salida: SALIDA_FORMACION,
    magenta: true,
    transparente: { ancho: 1080, alto: 1920 },
    encuadre: ENCUADRE_FORMACION,
    carteles: CARTELES,
    nombres: NOMBRES_FORMACION,
    preparar: (r) => prepararFormacion(r),
    dibujar: (c, t, r, marcas = r.aciertos, opciones) => dibujarFormacionVideo(c, t, r, marcas, opciones),
    // Hasta 2 s después de que aparece el último que no dijo (o de la última marca, o del último cartel).
    duracion: (r) => {
        const faltan = (r.partido?.titulares ?? []).filter((x) => !x.visto).length - r.aciertos.length;
        return decima(Math.max(r.fin + 0.67 + Math.max(0, faltan - 1) * 0.12 + (faltan > 0 && haySuplentes(r) ? Math.max(0, saleBanco(r) + 0.6 - r.fin) : 0) + 2, ...r.aciertos.map((a) => a.momento + 2.5), CARTELES.fin(r)));
    },
    // La barrida del comienzo y, con suplentes, un woosh cuando salen.
    suenan: ['barrida'],
    eventos: (r) => [laBarrida(r), ...r.eventos.filter((e) => e.tipo !== 'si'), ...r.aciertos.map((a) => ({ tipo: 'si', t: a.momento })), ...(Number.isFinite(saleBanco(r)) ? [{ tipo: 'otra', t: saleBanco(r) }] : [])].sort((a, b) => a.t - b.t),
    etiqueta: (r, a) => {
        const t = r.partido?.titulares?.[a.i];
        return { corto: String(t?.corto ?? t?.nombre ?? '?').toUpperCase(), detalle: t?.l === 'SUP' ? 'LO DIJO · ENTRÓ' : 'LO DIJO', color: '#19e065', frase: 'aparece su nombre' };
    },
    resumen: (r) => `${r.aciertos.length} de ${(r.partido?.titulares ?? []).filter((x) => !x.visto).length}`,
    // Cada uno, después de que entró la cancha y antes de que termine.
    limites: (r) => [(r.entra ?? 0) + 0.8, Math.max((r.entra ?? 0) + 0.8, r.fin - 0.05)],
    ...ARRANCA_PUESTA,
    extras: [APARECE_CANCHA, extraSuplentes((r) => primeroDelBanco(r, (a) => a.i), (r) => saleBanco(r)), TERMINA],
    aspecto: { de: deFormacion, trae: 'Trae los nombres, el lugar de cada uno en la cancha, lo que dice la tira y los colores como están ahora en el partido. Las marcas no se tocan.' }
};

// Arma y comprueba (PF, 22/12/2026): el otro modo de la formación, con su motor (js/arma-video.js). Cada marca es un
// jugador puesto en un puesto ({ s, cat }) o una comprobación ({ c: true }): quién está bien lo sabe la app. Se puede
// correr cada una, sacarla, cambiar a quién puso, desde cuándo se prende el puesto y cuándo vuelven a «?» los que estaban mal.
const controlDe = (r, a) => ARMA.historia(r).controles.find((x) => x.m === a);
const focoDe = (r, a) => ARMA.historia(r).foco.find((f) => f.s === a.s && f.a === a.momento);
export const arma = {
    titulo: 'Arma y comprueba',
    tituloDe: (r) => `Arma y comprueba · ${r.nombreClub ?? ''} · ${r.partido?.titulo ?? ''}`,
    ancho: VISTA_FORMACION.ancho,
    alto: VISTA_FORMACION.alto,
    salida: SALIDA_FORMACION,
    magenta: true,
    transparente: { ancho: 1080, alto: 1920 },
    encuadre: ENCUADRE_FORMACION,
    carteles: CARTELES,
    nombres: NOMBRES_FORMACION,
    preparar: (r) => prepararFormacion(r),
    dibujar: (c, t, r, marcas = r.aciertos, opciones) => ARMA.dibujarArmaVideo(c, t, r, marcas, opciones),
    duracion: (r) => decima(Math.max(ARMA.finArma(r) + 2.5, CARTELES.fin(r))),
    eventos: (r) => [laBarrida(r), ...ARMA.eventosArma(r)].sort((a, b) => a.t - b.t),
    suenan: ['pop', 'no', 'si', 'otra', 'barrida'], // todos los que puede haber: al cambiar una marca aparecen otros
    rotuloMarca: (r, a) => (a.c ? 'Comprueban' : 'Lo pone'),
    etiqueta: (r, a) => {
        if (a.c) {
            const x = controlDe(r, a);
            return { corto: 'COMPRUEBAN', detalle: x ? `${x.bien} bien${x.mal ? ` · ${x.mal} mal` : ''}` : '', color: '#FFD23F', frase: 'giran las placas' };
        }
        return { corto: ARMA.cortoDe(r, a.cat), detalle: `${ARMA.puestoTexto(r, a.s)}${focoDe(r, a) ? '' : ' · ya estaba bien'}`, color: ARMA.estaBien(r, a.s, a.cat) ? '#19e065' : '#ff4757', frase: 'aparece en su puesto' };
    },
    mini: (r, a) => (a.c ? { letra: '✓' } : {}),
    rotuloOpciones: 'Quién',
    opcionesMuchas: true, // son como veinte: de a tres, con la letra más chica
    sacaMarca: (r, a) => (a.c ? 'Sacar esta comprobación' : 'Sacar esta marca'), // una de más: el hincha se arrepintió o se tocó mal
    opciones: (r, a) => (a?.c ? [] : ARMA.plantelDe(r).map((x) => ({ texto: String(x.corto).toUpperCase(), color: '#6CB4EE' }))),
    resumen: (r) => {
        const H = ARMA.historia(r), uno = H.controles[0];
        return `${H.bien} de ${H.n}${uno?.mal ? ` · ${uno.bien} a la primera` : ''}`;
    },
    // Cada una, entre la anterior y la siguiente, después de que entró la cancha y antes de que termine.
    limites: (r, a) => {
        const k = r.aciertos.indexOf(a), min = Math.max((r.entra ?? 0) + 1, (r.aciertos[k - 1]?.momento ?? -1) + 0.15);
        return [min, Math.max(min, Math.min(r.aciertos[k + 1]?.momento - 0.15 || Infinity, (Number.isFinite(r.fin) ? r.fin : Infinity) - 0.05))];
    },
    ...ARRANCA_PUESTA,
    extras: [
        APARECE_CANCHA,
        extraSuplentes((r) => primeroDelBanco(r, (a) => a.s), (r) => ARMA.historia(r).banco),
        {
            que: 'pide',
            rotulo: 'Se prende',
            nota: 'su puesto',
            tiene: (r, k) => !r.aciertos[k]?.c && Boolean(focoDe(r, r.aciertos[k])),
            tiempo: (r, k) => focoDe(r, r.aciertos[k])?.de,
            limites: (r, k) => {
                const min = Math.max((r.entra ?? 0) + 0.9, (r.aciertos[k - 1]?.momento ?? -1) + 0.05);
                return [min, Math.max(min, r.aciertos[k].momento - 0.1)];
            },
            elegido: (r, k) => Number.isFinite(r.aciertos[k]?.pide),
            solo: () => 'solo, después del anterior',
            aca: 'Que se prenda en el cursor',
            volver: 'Que se prenda solo'
        },
        {
            que: 'vuelve',
            rotulo: 'Vuelven',
            nota: 'a «?» los que están mal',
            tiene: (r, k) => Boolean(r.aciertos[k]?.c && controlDe(r, r.aciertos[k])?.mal),
            tiempo: (r, k) => controlDe(r, r.aciertos[k])?.vuelve,
            limites: (r, k) => [(controlDe(r, r.aciertos[k])?.fin ?? 0) + 0.2, Infinity],
            elegido: (r, k) => Number.isFinite(r.aciertos[k]?.vuelve),
            solo: () => 'solos, 1,6 s después',
            aca: 'Que vuelvan en el cursor',
            volver: 'Que vuelvan solos'
        },
        { ...TERMINA, nota: 'los que faltan, en gris' }
    ],
    aspecto: { de: deFormacion, trae: 'Trae los nombres, el lugar de cada uno en la cancha, lo que dice la tira y los colores como están ahora en el partido. Las marcas no se tocan.' }
};

// Pan y queso (PF, 21/12/2026): cada marca es un duelo (a.k, en orden: el arquero primero) y el equipo del que eligió
// (a.cat: 0, el de la izquierda; 1, el de la derecha; se cambia con 1 y 2). En su momento el otro se va y el elegido
// vuela a su lugar; el duelo siguiente arranca cuando aterriza. «Aparece» (r.entra): cuándo arranca la presentación,
// que ya está puesta en el primer cuadro del video. «Termina» (r.fin): si quedaron duelos sin elegir, ahí se va el que
// estaba. Sale sin fondo (transparente o magenta en 4K), con escala y altura.
const APARECE_PYQ = {
    que: 'presentacion',
    campo: 'entra',
    rotulo: 'Arranca',
    nota: 'la presentación',
    tiene: (r, k) => k === 0,
    tiempo: (r) => r.entra ?? 0,
    // Hasta donde la primera elección todavía queda ELIGE_MIN después de que entran los arqueros.
    limites: (r) => [0, Math.max(0, (r.aciertos[0]?.momento ?? Infinity) - ELIGE_MIN - (inicioDuelos(r) - (r.entra ?? 0)))],
    elegido: () => true,
    aca: 'Que arranque en el cursor'
};
const equipoPyq = (r, cat) => r.equipos?.[cat === 1 ? 1 : 0] ?? { nombre: '?', color: '#888888' };
export const panyqueso = {
    titulo: 'Pan y queso',
    tituloDe: (r) => `Pan y queso${r.nombreEdicion ? ` · ${r.nombreEdicion}` : ''}`,
    ancho: VISTA_PANYQUESO.ancho,
    alto: VISTA_PANYQUESO.alto,
    salida: SALIDA_PANYQUESO,
    magenta: true,
    transparente: { ancho: 1080, alto: 1920 },
    encuadre: ENCUADRE_PANYQUESO,
    nombres: nombresDeDuelos(['a', 'b']),
    preparar: (r) => prepararPanYQueso(r),
    dibujar: (c, t, r, marcas = r.aciertos, opciones) => dibujarPanYQuesoVideo(c, t, r, marcas, opciones),
    // Hasta 2,5 s después de que aterriza el último elegido (o de que terminó).
    duracion: (r) => decima(Math.max(ultimoAterriza(r), Number.isFinite(r.fin) ? r.fin : 0) + 2.5),
    eventos: (r) => [...r.eventos.filter((e) => e.tipo !== 'si'), ...r.aciertos.map((a) => ({ tipo: 'si', t: a.momento }))].sort((a, b) => a.t - b.t),
    mini: (r, a) => {
        const d = r.duelos?.[a.k];
        return a.cat === 1 ? { src: d?.b?.foto, contra: d?.a?.foto, a: d?.a?.nombre } : { src: d?.a?.foto, contra: d?.b?.foto, a: d?.b?.nombre };
    },
    etiqueta: (r, a) => {
        const d = r.duelos?.[a.k];
        const e = equipoPyq(r, a.cat);
        return { corto: String((a.cat === 1 ? d?.b : d?.a)?.nombre ?? '?').toUpperCase(), detalle: String(e.nombre).toUpperCase(), color: e.color, frase: 'vuela a su lugar' };
    },
    opciones: (r) => [0, 1].map((cat) => ({ texto: String(equipoPyq(r, cat).nombre).toUpperCase(), color: equipoPyq(r, cat).color })),
    resumen: (r) => [0, 1].map((cat) => `${String(equipoPyq(r, cat).nombre).toUpperCase()} ${r.aciertos.filter((a) => (a.cat === 1 ? 1 : 0) === cat).length}`).join(' · '),
    // Cada una, después de que arrancó su duelo, y sin pisar el arranque del siguiente.
    limites: (r, a) => {
        const k = r.aciertos.indexOf(a);
        const d = tiemposDuelos(r, r.aciertos.slice(0, Math.max(0, k)))[Math.max(0, k)];
        const sigue = r.aciertos[k + 1];
        return [(d?.t ?? 0) + ELIGE_MIN, sigue ? Math.max((d?.t ?? 0) + ELIGE_MIN, sigue.momento - SIGUE - ELIGE_MIN) : Infinity];
    },
    // El video arranca con todo ya puesto.
    inicio: (r) => r.entra ?? 0,
    extras: [APARECE_PYQ, TERMINA],
    aspecto: { de: deOnce, trae: 'Trae los equipos con sus colores, la letra y, si la formación es la misma, los nombres y las fotos como están ahora en la edición. Las marcas no se tocan.' },
    fotos: false
};

// 11 ideal (PF, 21/12/2026): cada marca es un puesto que nombró (a.k, el lugar), en el orden de la cámara; en su
// momento aparece el jugador y la cámara pasa al siguiente. «Arranca» (r.entra): cuándo sale la cancha entera, antes
// del zoom al arquero («Se acerca», r.zoom). «Termina» (r.fin): si no los dijo a todos, ahí se aleja la cámara.
const APARECE_IDEAL = {
    que: 'cancha',
    campo: 'entra',
    rotulo: 'Arranca',
    nota: (r) => (presentacionIdeal(r) ? 'la presentación' : r.presenta ? 'la cancha: la presentación no entra' : 'la cancha'),
    // El botón para ponerla o sacarla desde acá (PF, 23/12/2026, que la buscó en Respuestas): lo mismo que en Ajustes.
    entrada: (r) => (r.presenta ? { id: 'no', texto: 'Sin presentación' } : { id: 'cancha', texto: '+ Presentación' }),
    tiene: (r, k) => k === 0,
    tiempo: (r) => r.entra ?? 0,
    // Con presentación, hasta donde todavía entra (si hay lugar).
    limites: (r) => {
        const primero = (r.aciertos[0]?.momento ?? Infinity) - ZOOM_IDEAL - MIN_IDEAL, justo = Math.min(primero, r.zoom ?? Infinity) - PRESENTA_MIN_IDEAL;
        return [0, r.presenta && justo >= 0 ? justo : Math.max(0, primero - ENTRA_IDEAL)];
    },
    elegido: () => true,
    aca: 'Que arranque en el cursor'
};
// «Se acerca» (r.zoom; PF, 23/12/2026): cuándo la cámara deja la cancha entera y va al primero.
const ZOOM_DEL_IDEAL = {
    que: 'zoom',
    campo: 'zoom',
    rotulo: 'Se acerca',
    tiene: (r, k) => k === 0,
    tiempo: (r) => tiemposIdeal(r)[0]?.sale,
    limites: (r) => {
        const min = (r.entra ?? 0) + ENTRA_IDEAL;
        return [min, Math.max(min, (r.aciertos[0]?.momento ?? Infinity) - ZOOM_IDEAL - MIN_IDEAL)];
    },
    elegido: (r) => Number.isFinite(r.zoom),
    solo: (r) => (r.zoomLibre ? 'sola, justo antes del primero' : 'sola, apenas arranca'),
    aca: 'Que se acerque en el cursor',
    volver: 'Que vaya sola'
};
// «Pasa al que sigue» (a.pasa, en cada respuesta; PF, 23/12/2026): cuándo la cámara deja a ese jugador. En la última, con
// todos dichos, es cuándo se aleja.
const estanTodos = (r) => r.aciertos.length >= todosIdeal(r).length;
const ultimaDelIdeal = (r, k) => k === r.aciertos.length - 1;
const PASA_DEL_IDEAL = {
    que: 'pasa',
    rotulo: 'Pasa',
    nota: 'al que sigue',
    // Si el que sigue va pegado (los muestra juntos), no hay adónde pasar.
    tiene: (r, k) => (ultimaDelIdeal(r, k) ? !estanTodos(r) : !tiemposIdeal(r).find((x) => x.k === r.aciertos[k + 1]?.k)?.con),
    // El viaje que sale después de que apareció este.
    tiempo: (r, k) => {
        const T = tiemposIdeal(r), i = T.findIndex((x) => x.k === r.aciertos[k]?.k && Number.isFinite(x.m));
        return T[i + 1]?.sale;
    },
    limites: (r, k) => {
        const min = r.aciertos[k].momento + QUEDA_IDEAL, sigue = r.aciertos[k + 1];
        return [min, Math.max(min, sigue ? sigue.momento - PASA_IDEAL - MIN_IDEAL : Number.isFinite(r.fin) ? r.fin : Infinity)];
    },
    elegido: (r, k) => Number.isFinite(r.aciertos[k]?.pasa),
    nada: 'se queda en él',
    solo: () => 'sola, justo antes de que lo diga',
    aca: 'Que pase en el cursor',
    volver: 'Que pase sola'
};
// «Repaso» (a.repaso; PF, 23/12/2026): la cámara se abre y muestra cómo quedó esa parte. En el último de cada una (la defensa,
// el mediocampo, la delantera), o donde se haya marcado.
const REPASO_DEL_IDEAL = {
    que: 'repaso',
    rotulo: 'Repaso',
    tiene: (r, k) => !(ultimaDelIdeal(r, k) && estanTodos(r)) && !tiemposIdeal(r).find((x) => x.k === r.aciertos[k + 1]?.k)?.con && (Number.isFinite(r.aciertos[k]?.repaso) || cierraParte(r, new Set(r.aciertos.slice(0, k).map((a) => a.k)), r.aciertos[k]?.k)),
    tiempo: (r, k) => repasosIdeal(r).find((x) => x.k === r.aciertos[k]?.k)?.sale ?? r.aciertos[k]?.repaso,
    limites: (r, k) => {
        const T = tiemposIdeal(r), i = T.findIndex((x) => x.k === r.aciertos[k]?.k && Number.isFinite(x.m)), min = r.aciertos[k].momento + QUEDA_IDEAL;
        return [min, Math.max(min, Math.min(T[i + 1]?.sale ?? Infinity, alejaIdeal(r)) - 1)];
    },
    elegido: (r, k) => Number.isFinite(r.aciertos[k]?.repaso),
    nada: 'no va: no hay tiempo o está apagado',
    solo: () => 'solo, antes de pasar al otro',
    aca: 'Que repase en el cursor',
    volver: 'Que salga solo'
};
const SE_ALEJA_DEL_IDEAL = {
    que: 'pasa',
    rotulo: 'Se aleja',
    tiene: (r, k) => ultimaDelIdeal(r, k) && estanTodos(r),
    tiempo: (r) => alejaIdeal(r),
    limites: (r, k) => [r.aciertos[k].momento + QUEDA_IDEAL, Infinity],
    elegido: (r, k) => Number.isFinite(r.aciertos[k]?.pasa),
    solo: () => 'sola, enseguida',
    aca: 'Que se aleje en el cursor',
    volver: 'Que se aleje sola'
};
export const ideal = {
    titulo: '11 ideal',
    tituloDe: (r) => `11 ideal${r.nombreEdicion ? ` · ${r.nombreEdicion}` : ''}`,
    ancho: VISTA_IDEAL.ancho,
    alto: VISTA_IDEAL.alto,
    salida: SALIDA_IDEAL,
    magenta: true,
    transparente: { ancho: 1080, alto: 1920 },
    encuadre: ENCUADRE_IDEAL,
    nombres: nombresDeDuelos(['a']),
    preparar: (r) => prepararPanYQueso(r),
    dibujar: (c, t, r, marcas = r.aciertos, opciones) => dibujarIdealVideo(c, t, r, marcas, opciones),
    // Hasta 2,5 s después de que la cámara terminó de alejarse.
    duracion: (r) => {
        const aleja = alejaIdeal(r);
        return decima(Math.max(Number.isFinite(aleja) ? aleja + ALEJA_IDEAL : 0, Number.isFinite(r.fin) ? r.fin : 0, ...r.aciertos.map((a) => a.momento)) + 2.5);
    },
    suenan: ['si', 'otra', 'pop'], // los de la presentación, que se puede prender acá
    eventos: (r) => [...r.eventos.filter((e) => e.tipo !== 'si'), ...eventosPresentacionIdeal(r), ...r.aciertos.map((a) => ({ tipo: 'si', t: a.momento }))].sort((a, b) => a.t - b.t),
    mini: (r, a) => ({ src: r.duelos?.[a.k]?.a?.foto }),
    etiqueta: (r, a) => {
        const n = (r.duelos ?? []).length - (r.suplentes ?? 0); // los once y el DT; después, los suplentes
        return { corto: String(r.duelos?.[a.k]?.a?.nombre ?? '?').toUpperCase(), detalle: a.k >= n ? 'SUPLENTE' : r.conDT && a.k === n - 1 ? 'DT' : 'LO DIJO', color: r.equipos?.[0]?.color ?? '#19e065', frase: 'aparece en su lugar' };
    },
    quien: (r) => todosIdeal(r).map((k) => ({ k, texto: String(r.duelos?.[k]?.a?.nombre ?? '?').toUpperCase() })),
    resumen: (r) => `${r.aciertos.length} de ${todosIdeal(r).length}`,
    // Cada uno, después de que la cámara llegó a su lugar, y sin pisar el siguiente.
    limites: (r, a) => {
        const k = r.aciertos.indexOf(a);
        const sigue = r.aciertos[k + 1];
        const min = minimoIdeal(r, r.aciertos.slice(0, Math.max(0, k)));
        return [min, sigue ? Math.max(min, sigue.momento - SEGUIDOS_IDEAL) : Infinity];
    },
    inicio: (r) => r.entra ?? 0,
    previa: (r) => (presentacionIdeal(r) && r.entra >= PREVIA_IDEAL ? PREVIA_IDEAL : 0), // el título, entrando (solo sobre la cámara)
    // Las rondas de antes también la pueden tener (y ahí la cancha queda entera hasta el zoom).
    entrada: {
        titulo: 'La presentación',
        lista: [{ id: 'cancha', texto: 'Se arma la cancha' }, { id: 'no', texto: 'Sin presentación' }],
        de: (r) => (r.presenta ? 'cancha' : 'no'),
        cambio: (id) => (id === 'no' ? { presenta: '' } : { presenta: 'cancha', zoomLibre: true }),
        nota: (r) => {
            const p = presentacionIdeal(r);
            if (!r.presenta) return '';
            if (!p) return `No entra: entre que arranca y el primero que nombra tiene que haber al menos ${String(PRESENTA_MIN_IDEAL + ZOOM_IDEAL + MIN_IDEAL).replace('.', ',')} segundos. Por ahora arranca con la cancha.`;
            return `El título en grande sube, se levanta la cancha y aparecen los lugares, antes de que la cámara vaya al primero.${p.ritmo < 0.995 ? ` Va más rápido (${p.dura.toFixed(1).replace('.', ',')} s) porque al primero lo nombra enseguida.` : ''}`;
        }
    },
    final: {
        titulo: 'Los repasos',
        lista: [{ id: 'si', texto: 'Con repasos' }, { id: 'no', texto: 'Solo los que marco' }],
        de: (r) => (r.repasos === false ? 'no' : 'si'),
        cambio: (id) => ({ repasos: id === 'si' })
    },
    extras: [APARECE_IDEAL, ZOOM_DEL_IDEAL, REPASO_DEL_IDEAL, PASA_DEL_IDEAL, SE_ALEJA_DEL_IDEAL, TERMINA],
    aspecto: { de: deOnce, trae: 'Trae el equipo con su color, la letra, lo que dice el cartel y, si la formación es la misma, los nombres y las fotos como están ahora en la edición. Las marcas no se tocan.' },
    fotos: false
};
