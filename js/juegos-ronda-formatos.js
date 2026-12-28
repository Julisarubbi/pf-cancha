// Lo que Rondas necesita saber de cada juego: ¿Se va o se queda?, los formatos de categorías, el top, la grilla, la escala, la pirámide y Calificá.
// Es una parte de js/juegos-ronda.js, que se partió el 28/12/2026 (PF: «partir las cuatro pantallas grandes que quedaron enteras»). Importa de la base
// (js/juegos-ronda-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { PLANTELES } from './planteles.js';
import { estiloDe } from './estilos.js';
import * as CAL from './calificar-video.js';
import { presentacionSvsq, ESPERA as ESPERA_SVSQ, tiemposSvsq, prepararSvsq, dibujarSvsq, SALIDA_SVSQ, ENCUADRE_SVSQ, eventosSvsq, puedenPasarSvsq, listaPresentacionSvsq, MINIMO as MINIMO_SVSQ } from './svsq-video.js';
import { prepararTop, dibujarTop } from './top-video.js';
import * as GR from './grilla-video.js';
import * as PI from './piramide-video.js';
import * as ES from './escala-video.js';
import { prepararCategorias, dibujarCategorias, eventosCategorias, duracionCategorias, minimoRespuesta, maximoRespuesta, limitesPresentacion, limitesAparece, apareceDe, cuantosPasan, inicioVideo, tiempos, palabrasDe, placaDeRonda, VISTA, SALIDA, WOOSH, ENCUADRE } from './categorias-video.js';
import { decima, mayusculaSola, deCategorias, traeDe, pantalla } from './juegos-ronda-base.js';
import { TERMINA, ultimaDe } from './juegos-ronda-clasicos.js';
import { NOMBRES_JUGADORES } from './juegos-ronda-once.js';

// ---------- ¿Se va o se queda?, los formatos de categorías, el top y Calificá ----------
// ¿Se va o se queda?: cada marca es una elección; en su momento la cara cae en su fila y aparece el que sigue.
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
// «Aparece» (r.desde): cuándo arranca la presentación. Pasan las caras que entren antes de que el primero tenga que
// estar en el centro; si se corre más tarde, pasan menos.
const APARECE_SVSQ = {
    que: 'presentacion',
    campo: 'desde',
    rotulo: 'Arranca',
    nota: 'la presentación',
    tiene: (r, k) => k === 0,
    tiempo: (r) => presentacionSvsq(r).desde,
    limites: (r) => [0, Math.max(0, (r.aciertos[0]?.momento ?? Infinity) - ESPERA_SVSQ - 0.4)],
    elegido: () => true,
    aca: 'Que arranque en el cursor'
};
// «Entra» de cada jugador (menos el primero, que entra con la presentación): cuándo llega al centro. Sin elegir, entra
// cuando la cara anterior vuela a su fila; si se corre más tarde, mientras tanto se ve la tabla entera.
const ENTRA_SVSQ = {
    que: 'aparece',
    rotulo: 'Entra',
    tiene: (r, k) => k > 0,
    tiempo: (r, k) => tiemposSvsq(r)[k]?.entra,
    limites: (r, k) => [tiemposSvsq(r)[k - 1].m + 0.15, Math.max(tiemposSvsq(r)[k - 1].m + 0.15, r.aciertos[k].momento - 0.35)],
    elegido: (r, k) => Number.isFinite(r.aciertos[k]?.aparece),
    solo: () => 'solo, cuando la cara anterior vuela a su fila',
    aca: 'Que entre en el cursor',
    volver: 'Que entre solo'
};
const itemSvsq = (r, id) => {
    const j = r.jugadores.find((x) => x.id === id);
    return { src: id, img: j?.foto || '', nombre: j?.apellido ?? j?.nombre ?? id };
};
// ¿Se va o se queda? no tiene ediciones: trae las fotos, los nombres y los colores del club de los planteles de ahora.
async function aspectoDeSvsq(r) {
    const club = PLANTELES[r.slug];
    if (!club) return null;
    const porId = new Map(club.jugadores.map((j) => [j.id, j]));
    return {
        estilo: estiloDe(r.slug, club),
        jugadores: r.jugadores.map((j) => {
            const n = porId.get(j.id);
            return n ? { ...j, nombre: n.nombre, apellido: n.apellido, foto: n.foto ?? j.foto } : j;
        })
    };
}
export const svsq = {
    titulo: '¿Se va o se queda?',
    frase: (r) => (estiloDe(r.slug)?.corto ? `¿Se va o se queda de ${mayusculaSola(estiloDe(r.slug).corto)}?` : ''), // para los subtítulos del comienzo
    // La vista previa de Rondas es el cuadro solo; el video sale sin fondo, en 1080 × 1920 (transparente o magenta en
    // 4K), con el cuadro en su escala y su altura y las caras entrando desde el borde de la pantalla (PF, 21/12/2026:
    // achicado en CapCut, quedaban cortadas en el borde del cuadro).
    ancho: 1080,
    alto: 875,
    salida: SALIDA_SVSQ,
    magenta: true,
    transparente: { ancho: 1080, alto: 1920 },
    cuadros: true,
    encuadre: ENCUADRE_SVSQ,
    preparar: (r) => prepararSvsq(r),
    dibujar: (c, t, r, marcas = r.aciertos, opciones) => dibujarSvsq(c, t, r, marcas, opciones),
    // Hasta 2,5 segundos después de que aterriza la última cara.
    duracion: (r) => decima(Math.max(r.final ?? 0, ...r.aciertos.map((a) => a.momento), ...tiemposSvsq(r).map((x) => x.aterriza)) + 2.5),
    // El pop en cada elección (cuando se ve) y un woosh por cada cara de la presentación.
    eventos: (r) => [...r.eventos.filter((e) => e.tipo !== 'pop'), ...eventosSvsq(r)].sort((a, b) => a.t - b.t),
    mini: (r, a) => ({ src: r.jugadores.find((x) => x.id === a.id)?.foto }),
    etiqueta: (r, a) => {
        const j = r.jugadores.find((x) => x.id === a.id);
        const queda = a.zona === 'q';
        return { corto: j?.apellido ?? '?', detalle: queda ? 'SE QUEDA' : 'SE VA', color: queda ? '#19e065' : '#ff4757', frase: 'la cara vuela a su fila' };
    },
    resumen: (r) => {
        const q = r.aciertos.filter((a) => a.zona === 'q').length;
        return `${plural(q, 'se queda', 'se quedan')} · ${plural(r.aciertos.length - q, 'se va', 'se van')}`;
    },
    // Cada elección, cuando su jugador ya llegó al centro (al menos MINIMO después de la anterior; la primera, después
    // de la presentación que entre).
    limites: (r, a) => {
        const k = r.aciertos.indexOf(a);
        if (k <= 0) return [Math.max(0.3, tiemposSvsq({ ...r, aciertos: [{ ...a, momento: 0 }] })[0].llega + 0.05), Infinity];
        const antes = tiemposSvsq(r)[k - 1].m;
        return [Math.max(antes + MINIMO_SVSQ, Number.isFinite(a.aparece) ? Math.max(antes + 0.15, a.aparece) + 0.35 : 0), Infinity];
    },
    // El video arranca medio segundo antes de la presentación.
    inicio: (r) => Math.max(0, presentacionSvsq(r).desde - 0.5),
    extras: [APARECE_SVSQ, ENTRA_SVSQ],
    // La presentación, como en los formatos de categorías (1 · Presentación, en Rondas): qué jugadores pasan, en qué
    // orden y cuándo arranca. Sin elegir, pasan los que se eligen después del primero (6 como mucho).
    presentacion: {
        caras: true,
        items: (r) => puedenPasarSvsq(r).map((id) => itemSvsq(r, id)),
        primero: (r) => (r.aciertos[0] ? itemSvsq(r, r.aciertos[0].id) : null),
        lista: (r) => listaPresentacionSvsq(r),
        desde: (r) => presentacionSvsq(r).desde,
        llega: (r) => tiemposSvsq(r)[0]?.llega ?? presentacionSvsq(r).desde,
        limites: (r) => APARECE_SVSQ.limites(r),
        pasan: (r) => [presentacionSvsq(r).n, listaPresentacionSvsq(r).length]
    },
    aspecto: { de: aspectoDeSvsq, datos: true, trae: 'Trae las fotos, los nombres y los colores del club como están ahora en la app. Las marcas no se tocan.' }
};

// Los formatos de categorías (grande-mediano-chico, leyenda-ídolo-crack…): gráfica para poner encima de la cámara,
// con fondo magenta, en 4K (ver docs/formatos-magenta.md). La vista previa muestra solo la parte de la placa.
// En Rondas, la lista de fotos de los juegos que tienen una por cada uno de la tanda (r.items): Leyenda, Ídolo, Crack (la foto de
// cada jugador), «Más grande o más chico» y la pirámide (su gráfica). Cada juego dice lo suyo: `graficas` (se llaman gráficas, no
// fotos), `saltea(it)` (los que no llevan) y `abajo` (lo que va al final de la lista).
function fotosDeItems(r, esc, { graficas = false, saltea = () => false, abajo = '' } = {}) {
    return `<p class="rotulo" style="margin: 6px 0 2px">${graficas ? 'Las gráficas' : 'Fotos de los jugadores'}</p>
${r.estilo === 'mejor' ? `<div class="filtros ronda-nombres"><button class="chip${r.items.some((it) => it.placa) || r.propio?.placa ? ' activo' : ''}" data-nombres-ronda="si">Con el nombre abajo</button><button class="chip${r.items.some((it) => it.placa) || r.propio?.placa ? '' : ' activo'}" data-nombres-ronda="no">Sin nombre</button></div>` : ''}
${r.items.map((it, k) => (saltea(it) ? '' : `<div class="ronda-foto">
  <span class="ronda-foto-cara"><img src="${it.src}" alt=""></span>
  <span class="ronda-foto-nombre">${esc(it.nombre)}${it.sinFoto ? ' · <small>solo el nombre</small>' : ''}</span>
  <button class="ronda-chico${it.sinFoto ? ' fuerte' : ''}" data-foto="${k}">${it.sinFoto ? (graficas ? 'Poner la gráfica' : 'Poner foto') : 'Cambiar'}</button>
</div>`)).join('')}
${abajo}
<p class="ronda-nota">${r.estilo === 'mejor' ? 'Una foto (se arma sola, con su aro) o tu PNG ya hecho. Va en la ronda y queda en este equipo: la próxima vez ya sale con su gráfica.' : graficas ? 'Tu PNG, con el nombre. Va en la ronda y queda en este equipo: la próxima vez ya sale con su gráfica.' : 'Tu PNG en círculo, con el nombre. Va en la ronda y queda en este equipo para ese jugador: la próxima vez ya sale con foto.'}</p>`;
}
export const categorias = {
    titulo: 'Grande, mediano o chico',
    tituloDe: (r) => r.titulo ?? palabrasDe(r).map((p) => p.charAt(0) + p.slice(1).toLowerCase()).join(', '),
    ancho: VISTA.ancho,
    alto: VISTA.alto,
    salida: SALIDA, // el video sale en 4K, con fondo magenta
    magenta: true,
    transparente: { ancho: 1080, alto: 1920 }, // o transparente, al doble de esto (PNG en .mov, para CapCut de la Mac; si el equipo no puede en 4K, en este tamaño)
    preparar: (r) => prepararCategorias(r),
    dibujar: (c, t, r, marcas = r.aciertos, opciones) => dibujarCategorias(c, t, r, marcas, opciones),
    duracion: (r) => duracionCategorias(r),
    eventos: (r) => eventosCategorias(r),
    mini: (r, a) => ({ src: r.items[a.i]?.src, escudo: r.tipo !== 'jugadores' }),
    etiqueta: (r, a) => {
        const it = r.items[a.i] ?? {};
        const placa = placaDeRonda(r);
        const color = (placa.botones ?? placa.franjas)[a.cat] ?? '#888';
        return { corto: it.nombre ?? '?', detalle: palabrasDe(r)[a.cat] ?? '', color: color.toUpperCase() === '#FFFFFF' ? '#BBBBBB' : color, frase: 'el escudo va a su franja' };
    },
    resumen: (r) => palabrasDe(r).map((p, k) => `${r.aciertos.filter((a) => a.cat === k).length} ${p.toLowerCase()}`).join(' · '),
    // Cada respuesta, cuando su escudo ya llegó al centro (depende de la respuesta anterior) y antes de que tenga que
    // llegar el que sigue.
    limites: (r, a) => {
        const k = r.aciertos.indexOf(a);
        return [minimoRespuesta(r, k), maximoRespuesta(r, k)];
    },
    inicio: (r) => inicioVideo(r),
    opciones: (r) => {
        const placa = placaDeRonda(r);
        return palabrasDe(r).map((texto, k) => ({ texto, color: (placa.botones ?? placa.franjas)[k] ?? '#888' }));
    },
    presentacion: { desde: (r) => tiempos(r).desde, llega: (r) => tiempos(r).llega[0] ?? tiempos(r).desde, limites: (r) => limitesPresentacion(r), pasan: (r) => [cuantosPasan(r), r.presentacion?.length ?? 0] },
    cuadros: true,
    woosh: WOOSH,
    encuadre: ENCUADRE,
    fotos: (r) => r.tipo === 'jugadores', // Leyenda, Ídolo, Crack: la foto de cada jugador se pone o se cambia acá
    fotosHtml: (r, esc) => fotosDeItems(r, esc),
    fotosDeItems: true, // las fotos van en r.items, una por cada uno
    encuadreComun: true, // comparte el último tamaño y altura usados con los otros formatos de js/categorias.js
    // Lo que falta antes de armar el video: en Leyenda, Ídolo, Crack, las fotos de los que quedaron solo con el nombre.
    faltan: (r) => (r.tipo === 'jugadores' ? r.items.slice(0, r.aciertos.length + 1).filter((it) => it.sinFoto).map((it) => ({ nombre: it.nombre, que: 'la foto' })) : []),
    aparece: {
        tiene: (r, k) => k > 0,
        tiempo: (r, k) => apareceDe(r, k),
        limites: (r, k) => limitesAparece(r, k),
        elegido: (r, k) => Number.isFinite(r.aciertos[k]?.aparece)
    },
    aspecto: { de: deCategorias, trae: 'Trae las gráficas y los nombres como están ahora y, si en el paso 1 siguen elegidos los mismos, los colores de la placa. Las marcas no se tocan.' }
};

// El top: como los campeones, cada marca es un nombre que dijo; en su momento se destapa su fila.
export const top = {
    titulo: 'El top',
    tituloDe: (r) => `El top · ${r.lista?.titulo ?? ''}`,
    ancho: 1080,
    alto: 1080,
    preparar: (r) => prepararTop(r),
    dibujar: (c, t, r, marcas = r.aciertos) => dibujarTop(c, t, r, marcas),
    // Hasta el final de la ronda o la última marca, más 2 segundos.
    duracion: (r) => decima(Math.max(r.fin, ...r.aciertos.map((a) => a.momento), 0) + 2),
    // Los «correcto» en las marcas; el reloj y lo demás, donde estaban.
    eventos: (r) => [...r.eventos.filter((e) => e.tipo !== 'si'), ...r.aciertos.map((a) => ({ tipo: 'si', t: a.momento }))].sort((a, b) => a.t - b.t),
    etiqueta: (r, a) => {
        const x = r.items[a.i] ?? {};
        return { corto: x.corto ?? '?', detalle: `#${a.i + 1} · ${x.valor ?? ''}`, color: r.club?.colores?.barra ?? '#888', frase: 'su fila se destapa' };
    },
    resumen: (r) => `${r.aciertos.length} de ${r.items.length}`,
    // Antes de que termine (después, ya se ven todos).
    limites: (r) => [0, Math.max(0, r.fin - 0.05)],
    extras: [TERMINA],
    aspecto: { de: traeDe(() => import('./top.js'), 'aspectoDeTop'), datos: true, trae: 'Trae los números (con tus correcciones), los nombres, el título y los colores como están ahora en la lista. Si cambia el orden, la lista se acomoda. Las marcas no se tocan.' }
};

// La grilla de gráficas («¿Te hubiese gustado que juegue en…?» y parecidos): cada respuesta es SÍ (cambia a la
// segunda gráfica) o NO (la X); cada jugador crece desde su lugar, contesta y vuelve (ver js/grilla-video.js).
// En Rondas, «Las gráficas» de la grilla: cada uno con sus dos gráficas, la de antes y la del SÍ (la segunda, si no está, va en verde
// con el nombre), y los jugadores de más que nombró. (Hasta el 24/12/2026 esto estaba escrito en la pantalla compartida.)
function fotosDeGrilla(r, esc) {
    const segunda = r.botones === 'respondio' ? 'la de la respuesta' : 'la del SÍ';
    return `<p class="rotulo" style="margin: 6px 0 2px">Las gráficas</p>
${r.items.map((it, k) => {
        // Si contestó NO (o NO SABE), la segunda gráfica no aparece nunca: no se ofrece (PF, 15/12/2026).
        const a = r.aciertos.find((x) => x.i === k);
        const sinSegunda = a && a.cat !== 0;
        const otros = GR.otrosDe(r, a);
        return `<div class="ronda-foto">
  <span class="ronda-foto-cara"><img src="${it.src}" alt=""></span>
  ${sinSegunda ? '' : `<span class="ronda-foto-cara">${it.src2 ? `<img src="${it.src2}" alt="">` : '+'}</span>`}
  <span class="ronda-foto-nombre">${esc(it.nombre)}${it.sinFoto ? ' · <small>solo el nombre</small>' : ''}${sinSegunda ? ` · <small>${esc(pantalla.juegoDe(r).opciones?.(r)?.[a.cat]?.texto ?? 'NO')}</small>` : ''}</span>
  <button class="ronda-chico${it.sinFoto ? ' fuerte' : ''}" data-foto="${k}">${it.sinFoto ? 'Poner' : 'Cambiar'}</button>
  ${sinSegunda ? '' : `<button class="ronda-chico${it.src2 ? '' : ' fuerte'}" data-foto="${k}" data-foto-cual="2">${it.src2 ? `Cambiar ${segunda}` : `Poner ${segunda}`}</button>`}
</div>${otros.map((_, j) => {
            const src = it[GR.SRC_OTROS[j]];
            const cual = ['el otro', 'el tercero', 'el cuarto'][j];
            return `<div class="ronda-foto">
  <span class="ronda-foto-cara">${src ? `<img src="${src}" alt="">` : '+'}</span>
  <span class="ronda-foto-nombre">${esc(it.nombre)} · <small>${cual} que nombró</small></span>
  <button class="ronda-chico${src ? '' : ' fuerte'}" data-foto="${k}" data-foto-cual="${j + 3}">${src ? `Cambiar ${cual}` : `Poner ${cual}`}</button>
</div>`;
        }).join('')}`;
    }).join('')}
<p class="ronda-explica">Tus PNG en círculo. La primera es la de antes; ${segunda}, la que aparece cuando ${r.botones === 'respondio' ? 'responde (la de lo que nombró)' : 'contesta que sí'}. Quedan en la ronda y en este equipo, para la próxima.</p>`;
}
export const grilla = {
    titulo: 'Grilla de gráficas',
    tituloDe: (r) => r.titulo || 'Grilla de gráficas',
    ancho: GR.VISTA.ancho,
    alto: GR.VISTA.alto,
    salida: GR.SALIDA,
    magenta: true,
    transparente: { ancho: 1080, alto: 1920 },
    preparar: (r) => GR.prepararGrilla(r),
    dibujar: (c, t, r, marcas = r.aciertos, opciones) => GR.dibujarGrilla(c, t, r, marcas, opciones),
    duracion: (r) => GR.duracionGrilla(r),
    eventos: (r) => GR.eventosGrilla(r),
    mini: (r, a) => ({ src: r.items[a.i]?.src }),
    etiqueta: (r, a) => ({ corto: r.items[a.i]?.nombre ?? '?', detalle: GR.botonesDe(r)[a.cat] ?? '', color: GR.coloresDe(r)[a.cat] ?? '#888', frase: a.cat !== 1 ? 'cambia a la segunda gráfica' : GR.esRespondio(r) ? 'queda como estaba' : 'le aparece la X' }),
    resumen: (r) => GR.botonesDe(r).map((b, k) => `${r.aciertos.filter((a) => a.cat === k).length} ${b.toLowerCase()}`).join(' · '),
    limites: (r, a) => {
        const k = r.aciertos.indexOf(a);
        return [GR.minimoRespuesta(r, k), GR.maximoRespuesta(r, k)];
    },
    inicio: (r) => GR.inicioVideo(r),
    opciones: (r) => GR.botonesDe(r).map((texto, k) => ({ texto, color: GR.coloresDe(r)[k] })),
    presentacion: { todos: true, desde: (r) => GR.tiempos(r).desde, llega: (r) => (Number.isFinite(GR.tiempos(r).entra[0]) ? GR.tiempos(r).entra[0] : GR.tiempos(r).desde), limites: (r) => GR.limitesPresentacion(r), pasan: (r) => [GR.cuantosPasan(r), r.presentacion?.length ?? 0] },
    cuadros: true,
    woosh: GR.WOOSH,
    encuadre: GR.ENCUADRE,
    filas: { de: (r) => GR.grillaDeRonda(r).fila }, // cuántas filas quedan si se dejan solas
    fotos: () => true,
    fotosHtml: fotosDeGrilla,
    fotosDeItems: true,
    encuadreComun: true,
    // Las gráficas de más de cada uno: la 2 es la del SÍ; la 3, la 4 y la 5, el segundo, el tercero y el cuarto jugador que nombró
    // (van en src2…src5 y, guardadas en el celular, en foto2…foto5).
    otraGrafica: (cual) => (cual >= 2 && cual <= 5 ? cual : null),
    wooshExplica: (r) => `Normal: en la presentación, cuando asoma cada uno y cuando sale el último${r.wooshCrece === true ? '; en el juego, a mitad de camino de cada uno que crece' : ''}.`,
    wooshOpcion: { campo: 'wooshCrece', texto: 'También cuando crece cada jugador (si no, en el juego suenan solo las respuestas)' },
    // Lo que falta antes de armar el video: la gráfica de antes de los que quedaron solo con el nombre; la del SÍ (o el
    // jugador que nombró, con RESPONDIÓ) de los que contestaron que sí; y los jugadores de más, si se marcó OTRO.
    faltan: (r) => r.items.flatMap((it, k) => {
        const a = r.aciertos.find((x) => x.i === k);
        const respondio = GR.esRespondio(r);
        return [
            ...(it.sinFoto ? [{ nombre: it.nombre, que: 'la gráfica de antes' }] : []),
            ...(a?.cat === 0 && !it.src2 ? [{ nombre: it.nombre, que: respondio ? 'el jugador que nombró' : 'la del SÍ' }] : []),
            ...GR.otrosDe(r, a).flatMap((_, j) => (it[GR.SRC_OTROS[j]] ? [] : [{ nombre: it.nombre, que: `el ${['segundo', 'tercer', 'cuarto'][j]} jugador` }]))
        ];
    }),
    extras: [
        {
            que: 'aparece',
            rotulo: 'Crece',
            tiene: () => true,
            tiempo: (r, k) => GR.tiempos(r).entra[k],
            limites: (r, k) => GR.limitesAparece(r, k),
            elegido: (r, k) => Number.isFinite(r.aciertos[k]?.aparece),
            solo: (r, k) => (k ? 'solo, apenas volvió el anterior' : 'solo, 1 s antes de la respuesta'),
            aca: 'Que crezca en el cursor',
            volver: 'Que crezca solo'
        },
        {
            que: 'vuelve',
            rotulo: 'Vuelve',
            tiene: (r, k) => !!r.aciertos[k],
            tiempo: (r, k) => GR.tiempos(r).vuelve[k],
            limites: (r, k) => GR.limitesVuelve(r, k),
            elegido: (r, k) => Number.isFinite(r.aciertos[k]?.vuelve),
            solo: (r, k) => (GR.otrosDe(r, r.aciertos[k]).length ? 'solo, 1 s después del último jugador' : 'solo, 1 s después de la respuesta'),
            aca: 'Que vuelva en el cursor',
            volver: 'Que vuelva solo'
        },
        // Con RESPONDIÓ: si nombró a más de uno del mismo país, desde cada marca se suma uno (hasta 4 en total). Cada
        // uno se ofrece recién cuando está el anterior.
        ...GR.OTROS.map((que, j) => ({
            que,
            rotulo: ['Otro jugador', 'Tercer jugador', 'Cuarto jugador'][j],
            tiene: (r, k) => GR.esRespondio(r) && r.aciertos[k]?.cat === 0 && (j === 0 || GR.otrosDe(r, r.aciertos[k]).length >= j),
            tiempo: (r, k) => r.aciertos[k]?.[que] ?? NaN,
            limites: (r, k) => GR.limitesOtro(r, k, j),
            elegido: (r, k) => Number.isFinite(r.aciertos[k]?.[que]),
            nada: j ? `no nombró a un ${['', 'tercero', 'cuarto'][j]}` : 'no nombró a otro',
            solo: () => '',
            aca: `Nombró a ${j ? `un ${['', 'tercero', 'cuarto'][j]}` : 'otro'}: aparece en el cursor`,
            volver: j ? `No nombró a un ${['', 'tercero', 'cuarto'][j]}` : 'No nombró a otro',
            tambien: GR.OTROS.slice(j + 1), // sin este no hay los que siguen: se van con él
            rehace: true // cambia qué gráficas hay: se preparan de nuevo
        }))
    ],
    aspecto: { de: deCategorias, trae: 'Trae las gráficas y los nombres como están ahora y, si en el paso 1 siguen elegidos los mismos, el título. Las marcas no se tocan.' }
};

// «Más grande o más chico»: cada rival va a la barra, del lado que dijo el hincha (ver js/escala-video.js). Los tiempos
// son los de Grande, Mediano, Chico.
// «Más grande o más chico», con su estilo «Mejor o peor» (estilo: 'mejor'): las gráficas de PF en vez de los escudos,
// y MEJOR / IGUAL / PEOR (vienen en `palabras`). Con gráficas, se ponen o se cambian en Rondas como las fotos.
export const escala = {
    titulo: 'Más grande o más chico',
    tituloDe: (r) => `${r.estilo === 'mejor' ? 'Mejor o peor' : 'Más grande o más chico'} · ${r.propio?.nombre ?? ''}`,
    fotos: (r) => r.estilo === 'mejor',
    fotosHtml: (r, esc) => fotosDeItems(r, esc, { graficas: true }),
    fotosDeItems: true,
    encuadreComun: true,
    armaGrafica: (r) => r.estilo === 'mejor', // «Mejor o peor»: la foto que se sube se arma con su aro y su nombre (js/armar-grafica.js)
    faltan: (r) => (r.estilo === 'mejor' ? r.items.filter((it) => it.sinFoto).map((it) => ({ nombre: it.nombre, que: 'la gráfica' })) : []),
    frase: (r) => (r.estilo === 'mejor' && r.propio?.nombre ? `${r.propio.nombre}, ¿mejor o peor que…?` : ''), // para los subtítulos del comienzo
    ancho: ES.VISTA.ancho,
    alto: ES.VISTA.alto,
    salida: ES.SALIDA,
    magenta: true,
    transparente: { ancho: 1080, alto: 1920 },
    preparar: (r) => ES.prepararEscala(r),
    dibujar: (c, t, r, marcas = r.aciertos, opciones) => ES.dibujarEscala(c, t, r, marcas, opciones),
    duracion: (r) => ES.duracionEscala(r),
    eventos: (r) => ES.eventosEscala(r),
    mini: (r, a) => ({ src: r.items[a.i]?.src, escudo: r.estilo !== 'mejor' }),
    etiqueta: (r, a) => {
        const color = ES.coloresDe(r)[a.cat] ?? '#888';
        return { corto: r.items[a.i]?.nombre ?? '?', detalle: ES.palabrasDe(r)[a.cat] ?? '', color: color.toUpperCase() === '#FFFFFF' ? '#BBBBBB' : color, frase: r.estilo === 'mejor' ? 'la gráfica va a la barra' : 'el escudo va a la barra' };
    },
    resumen: (r) => ES.palabrasDe(r).map((p, k) => `${r.aciertos.filter((a) => a.cat === k).length} ${p.toLowerCase()}`).join(' · '),
    limites: (r, a) => {
        const k = r.aciertos.indexOf(a);
        return [ES.minimoRespuesta(r, k), ES.maximoRespuesta(r, k)];
    },
    inicio: (r) => ES.inicioVideo(r),
    opciones: (r) => ES.palabrasDe(r).map((texto, k) => ({ texto, color: ES.coloresDe(r)[k] })),
    presentacion: { desde: (r) => ES.tiempos(r).desde, llega: (r) => ES.tiempos(r).llega[0] ?? ES.tiempos(r).desde, limites: (r) => ES.limitesPresentacion(r), pasan: (r) => [ES.cuantosPasan(r), r.presentacion?.length ?? 0] },
    cuadros: true,
    woosh: ES.WOOSH,
    encuadre: ES.ENCUADRE,
    tonos: (r) => ES.tonosDe(r), // los colores de la barra y del círculo, que se cambian en Ajustes
    tonosDePais: (r) => ES.tonosDePais(r.pais),
    aparece: {
        tiene: (r, k) => k > 0,
        tiempo: (r, k) => ES.apareceDe(r, k),
        limites: (r, k) => ES.limitesAparece(r, k),
        elegido: (r, k) => Number.isFinite(r.aciertos[k]?.aparece)
    },
    aspecto: { de: deCategorias, trae: 'Trae las gráficas y los nombres como están ahora y, si en el paso 1 siguen elegidos los mismos, la placa y los colores de la barra. Las marcas no se tocan.' }
};

// «Pirámide» (js/piramide-video.js): un escalón por número, que se pinta de verde con el SÍ y de rojo con el NO; el
// jugador al costado y, al final, los de arriba sobre la punta.
export const piramide = {
    titulo: 'Pirámide',
    tituloDe: (r) => `Pirámide · ${r.propio?.nombre ?? ''}`,
    ancho: PI.VISTA.ancho,
    alto: PI.VISTA.alto,
    salida: PI.SALIDA,
    magenta: true,
    transparente: { ancho: 1080, alto: 1920 },
    preparar: (r) => PI.prepararPiramide(r),
    dibujar: (c, t, r, marcas = r.aciertos, opciones) => PI.dibujarPiramide(c, t, r, marcas, opciones),
    duracion: (r) => PI.duracionPiramide(r),
    eventos: (r) => PI.eventosPiramide(r),
    fotos: () => true,
    fotosHtml: (r, esc) => fotosDeItems(r, esc, { graficas: true, saltea: PI.esEscalon, abajo: '<button class="ronda-chico" data-sumar-arriba>+ Sumar uno de arriba, en el cursor</button>' }),
    fotosDeItems: true,
    encuadreComun: true,
    faltan: (r) => r.items.filter((it) => !PI.esEscalon(it) && it.sinFoto).map((it) => ({ nombre: it.nombre, que: 'la gráfica' })),
    mini: (r, a) => (PI.esEscalon(r.items[a.i]) ? {} : { src: r.items[a.i]?.src }),
    etiqueta: (r, a) => {
        const it = r.items[a.i];
        if (!PI.esEscalon(it)) return { corto: it?.nombre ?? '?', detalle: 'ARRIBA', color: '#BBBBBB', frase: 'aparece arriba de la punta' };
        const color = PI.coloresDe(r)[a.cat] ?? '#888';
        return { corto: `Top ${PI.numeroDe(it)}`, detalle: PI.palabrasDe(r)[a.cat] ?? '', color, frase: 'se pinta el escalón' };
    },
    resumen: (r) => {
        const esc = r.aciertos.filter((a) => PI.esEscalon(r.items[a.i]));
        const ultimo = [...esc].reverse().find((a) => a.cat === 0);
        return `${esc.filter((a) => a.cat === 0).length} sí · ${esc.filter((a) => a.cat === 1).length} no${ultimo ? ` · llega al top ${PI.numeroDe(r.items[ultimo.i])}` : ''}`;
    },
    limites: (r, a) => {
        const k = r.aciertos.indexOf(a);
        return [PI.minimoRespuesta(r, k), PI.maximoRespuesta(r, k)];
    },
    inicio: (r) => PI.inicioVideo(r),
    opciones: (r) => PI.palabrasDe(r).map((texto, k) => ({ texto, color: PI.coloresDe(r)[k] })),
    woosh: PI.WOOSH,
    encuadre: PI.ENCUADRE,
    // SE ACHICA: la presentación con el jugador grande; va en la primera respuesta y se corre como las demás marcas.
    extras: [
        {
            que: 'achica',
            rotulo: 'Se achica',
            tiene: (r, k) => k === 0,
            tiempo: (r) => PI.achicaDe(r) ?? NaN,
            limites: (r) => PI.limitesAchica(r),
            elegido: (r, k) => k === 0 && Number.isFinite(r.aciertos[0]?.achica),
            nada: 'sin presentación: arranca chico',
            solo: () => '',
            aca: 'Que se achique en el cursor',
            volver: 'Sin presentación'
        }
    ],
    // Los colores, en Ajustes: los del SÍ, el NO y los escalones sin contestar.
    tonos: (r) => PI.tonosDe(r),
    tonosCaja: {
        titulo: 'Colores de la pirámide',
        explica: 'El escalón que entra (SÍ), el que no (NO) y los que todavía no se contestaron. Los números se ponen oscuros o blancos solos, según el color.',
        campos: [['si', 'SÍ'], ['no', 'NO'], ['base', 'Sin contestar']],
        cero: 'Volver a los de siempre',
        aMano: 'elegidos a mano',
        solos: 'los de siempre'
    },
    aspecto: { de: deCategorias, trae: 'Trae las gráficas y los nombres como están ahora y, si en el paso 1 siguen elegidos los mismos, los colores de la pirámide. Las marcas no se tocan.' }
};

// Calificá del 1 al 10 (PF, 22/12/2026): cada marca es la nota de un jugador (a.k, su lugar en la lista; a.cat, de 0 a 10
// para 1 a 11, y 11 sin nota). Al marcarla aparece el número; el jugador se va a la grilla cuando entra el que sigue.
const itemCalificar = (r, id) => {
    const j = (r.jugadores ?? []).find((x) => x.id === id);
    return { src: id, img: j?.foto || '', nombre: j?.nombre ?? id };
};
export const calificar = {
    titulo: 'Calificá del 1 al 10',
    tituloDe: (r) => `Calificá del 1 al 10${r.nombreEdicion ? ` · ${r.nombreEdicion}` : ''}`,
    ancho: CAL.VISTA_CALIFICAR.ancho,
    alto: CAL.VISTA_CALIFICAR.alto,
    salida: CAL.SALIDA_CALIFICAR,
    magenta: true,
    transparente: { ancho: 1080, alto: 1920 },
    cuadros: true,
    encuadre: CAL.ENCUADRE_CALIFICAR,
    nombres: NOMBRES_JUGADORES,
    preparar: (r) => CAL.prepararCalificar(r),
    dibujar: (c, t, r, marcas = r.aciertos, opciones) => CAL.dibujarCalificarVideo(c, t, r, marcas, opciones),
    duracion: (r) => decima(CAL.finCalificar(r)),
    // El pop cuando aparece la nota y un woosh cada vez que entra alguien (y al ordenarse).
    eventos: (r) => [...(r.eventos ?? []).filter((e) => e.tipo !== 'pop'), ...CAL.eventosCalificar(r)].sort((a, b) => a.t - b.t),
    mini: (r, a) => ({ src: r.jugadores?.[a.k]?.foto }),
    etiqueta: (r, a) => ({ corto: String(r.jugadores?.[a.k]?.nombre || '?').toUpperCase(), detalle: CAL.valorDe(a.cat) === null ? 'SIN NOTA' : `UN ${CAL.textoDeNota(a.cat)}`, color: CAL.colorBoton(a.cat), frase: 'aparece la nota' }),
    rotuloOpciones: 'Nota',
    opcionesCortas: true, // son doce y cortas: de a cuatro, también en el celular
    opciones: () => CAL.NOTAS.map((texto, cat) => ({ texto, color: CAL.colorBoton(cat) })),
    medio: { de: CAL.conMedio, tiene: CAL.tieneMedio, texto: (cat) => `${CAL.textoDeNota(Math.floor(cat))} y medio` },
    resumen: (r) => CAL.resumenDeNotas(r.aciertos, (r.jugadores ?? []).length),
    limites: (r, a) => CAL.limitesNota(r, r.aciertos.indexOf(a)),
    inicio: (r) => Math.max(0, CAL.tiempos(r).desde - 0.5),
    filas: { de: (r) => CAL.grillaDeRonda(r).fila },
    tonos: (r) => CAL.placaDe(r),
    tonosCaja: {
        titulo: 'Colores de los nombres',
        explica: 'La placa con el nombre, mientras el jugador está en el centro.',
        campos: [['fondo', 'Fondo'], ['letra', 'Letra']],
        cero: 'Volver a los de la edición',
        aMano: 'elegidos a mano',
        solos: 'los de la edición'
    },
    final: {
        titulo: 'Al final',
        lista: [{ id: 'orden', texto: 'De mayor a menor' }, { id: 'salida', texto: 'Como salieron' }],
        de: (r) => (r.ordenar === false ? 'salida' : 'orden'),
        cambio: (id) => ({ ordenar: id === 'orden' }),
        mas: { texto: 'El promedio, arriba de la grilla', de: (r) => r.promedio === true, cambio: (si) => ({ promedio: si }) }
    },
    extras: [
        {
            que: 'presentacion',
            campo: 'desde',
            rotulo: 'Arranca',
            nota: 'la presentación',
            tiene: (r, k) => k === 0,
            tiempo: (r) => CAL.tiempos(r).desde,
            limites: (r) => CAL.limitesDesde(r),
            elegido: () => true,
            aca: 'Que arranque en el cursor'
        },
        {
            que: 'aparece',
            rotulo: 'Entra',
            tiene: (r, k) => k > 0,
            tiempo: (r, k) => CAL.tiempos(r).J[k]?.entra,
            limites: (r, k) => CAL.limitesEntra(r, k),
            elegido: (r, k) => Number.isFinite(r.aciertos[k]?.aparece),
            solo: () => 'solo, después del anterior',
            aca: 'Que entre en el cursor',
            volver: 'Que entre solo'
        },
        {
            que: 'cierra',
            campo: 'cierra',
            rotulo: 'Se acomoda',
            nota: 'y se ordenan todos',
            tiene: (r, k) => k === ultimaDe(r),
            tiempo: (r) => CAL.tiempos(r).J.at(-1)?.va,
            limites: (r) => CAL.limitesCierra(r),
            elegido: (r) => Number.isFinite(r.cierra),
            solo: () => 'solo, 1,2 s después de la última nota',
            aca: 'Que se acomode en el cursor',
            volver: 'Que se acomode solo'
        }
    ],
    fotos: false,
    // La presentación (1 · Presentación, en Rondas): qué jugadores pasan, en qué orden y cuándo arranca. El primero entra
    // al final y se queda.
    presentacion: {
        caras: true,
        items: (r) => CAL.puedenPasar(r).map((id) => itemCalificar(r, id)),
        primero: (r) => (r.jugadores?.[0] ? itemCalificar(r, r.jugadores[0].id) : null),
        lista: (r) => CAL.listaPresentacion(r),
        desde: (r) => CAL.tiempos(r).desde,
        llega: (r) => CAL.tiempos(r).J[0]?.llega ?? CAL.tiempos(r).desde,
        limites: (r) => CAL.limitesDesde(r),
        pasan: (r) => [CAL.tiempos(r).pasan, CAL.listaPresentacion(r).length]
    },
    aspecto: { de: traeDe(() => import('./calificar.js'), 'aspectoDeCalificar'), trae: 'Trae los nombres, las fotos, la consigna, los colores y la grilla como están ahora en la edición. Las notas y sus momentos no se tocan.' }
};
