// Lo que la pantalla de marcar (js/rondas-pantalla.js) necesita saber de cada juego: cómo se dibuja su tablero,
// cómo se llama cada marca, qué sonidos van en el video y cuánto dura. Las marcas de una ronda están en
// ronda.aciertos: [{ toque, momento, movido, … }], en el orden en que se tocaron en la cancha.
//
// Cada juego: { titulo, ancho, alto, preparar(r), dibujar(c, t, r, marcas), duracion(r), eventos(r),
//   etiqueta(r, a) → { corto, detalle, color, frase }, resumen(r), limites(r, k) → [desde, hasta], fotos?,
//   inicio?(r) (el segundo de la ronda en que arranca el video limpio; si no está, el 0),
//   previa?(r) (cuántos segundos antes de ese inicio ya se dibuja algo, sobre la cámara),
//   salida? ({ ancho, alto } del video con fondo magenta), magenta?, transparente? ({ ancho, alto }: también sale sin
//   fondo, con cada cuadro en PNG; dibujar recibe { fondo: false }),
//   mini?(r, a) → { src, escudo?, contra?, a? } (la carita de la respuesta en Rondas; contra y a: a quién le ganó),
//   opciones?(r, a) → [{ texto, color }] (lo que se puede cambiar de cada respuesta, en a.cat, con 1, 2, 3…; con
//   opcionDe(r, a) → k y ponerOpcion(r, a, k), en otro lado: ver js/respuestas.js),
//   presentacion?: { desde(r), limites(r) → [min, max], pasan(r) → [cuántos, de cuántos] } (dónde arranca la
//   presentación, en r.desde; null = sola),
//   woosh?: { min, max } (cuántos cuadros después de que asoma cada escudo suena el woosh, en r.woosh),
//   aparece?: { tiene(r, k), tiempo(r, k), limites(r, k), elegido(r, k) } (cuándo aparece cada escudo, en a.aparece),
//   entrada?: { titulo, lista: [{ id, texto }], de(r), cambio(id), nota?(r) } (cómo arranca la ronda, si se puede elegir: la
//   presentación del 11 ideal), final?: lo mismo, para el final,
//   quien?(r) → [{ k, texto }] (a quién nombró, si puede ser otro: se elige en la respuesta y, si ese ya estaba en otra, se
//   cambian de lugar),
//   nombres?: { lista(r) → [{ clave, nombre, de }], poner(r, clave, texto) → lo que cambia de la ronda, de?(r, a) → la clave del
//   que nombra esa respuesta } (cómo sale el nombre de cada uno, para corregirlo ya en la ronda),
//   extras?: [{ que, rotulo, tiene, tiempo, limites, elegido, solo, aca, volver, campo }] (las marcas de más de cada
//   respuesta, que se arrastran en la onda: en la grilla, cuándo crece y cuándo vuelve, en a.aparece y a.vuelve; si no
//   está, la de `aparece`. Con `campo`, la marca es de toda la ronda y va en r[campo]: «termina», en r.fin; si ese campo es una lista,
//   con `poner(r, t)`: cada número de «5, 4, 3, 2, 1», en r.cuenta. `corto`: cómo se lee en la onda, si el rótulo es largo),
//   otrosTiempos?: { campos, listas } (los demás momentos de la ronda, sueltos o en listas, para pasarla al tiempo del video cortado),
//   encuadre?: { escala: { min, max }, posY: { min, max } } (tamaño y altura de la gráfica, en r.escala y r.posY),
//   transiciones?: { lista: [{ id, texto }], de(r), cambios(r) } (cómo se pasa de una gráfica a la otra, en
//   r.transicion; cambios: los segundos en que pasa),
//   frase?(r) → lo que se suele decir al comienzo, para ofrecerlo en los subtítulos (js/camara-pantalla.js),
//   equipo?(r) → de qué equipo es la ronda, si no alcanza con r.slug y r.club (equipoDe, abajo: para los hashtags de «Para publicar»),
//   frases?(r) → [{ id, texto, desde, hasta? }] (lo que se dice en otros momentos de la ronda: al cortar el video se ponen solas como
//   subtítulos, cada una en su momento; la consigna de cada fila de «5, 4, 3, 2, 1»),
//   cuadros?: true (sus tiempos se cuentan en cuadros del video, 30 o 60: r.cuadros, js/cuadros.js),
//   Lo que antes estaba escrito con el nombre del juego en la pantalla compartida (hasta el 24/12/2026; PF, 15/12/2026: «un formato
//   es un formato»), ahora lo dice cada juego:
//   fotosHtml?(r, esc) → el HTML de la lista de fotos en Rondas, si el juego arma la suya (los que tienen una por cada uno de la tanda);
//   fotosDeItems?: true (sus fotos van en r.items y no en r.carreras); encuadreComun?: true (comparte el último tamaño y altura usados
//   con los otros formatos de js/categorias.js, en lugar de recordar el suyo);
//   otraGrafica?(cual) → n o null (si cada uno tiene más de una gráfica, cuál es la que se está poniendo: va en src<n> y foto<n>);
//   armaGrafica?(r) (la foto que se sube en Rondas se arma con su aro y su nombre, js/armar-grafica.js);
//   wooshExplica?(r) → cuándo suena el woosh, si no es lo de siempre; wooshOpcion?: { campo, texto } (una casilla más en esa caja);
//   filas?: { de(r) → cuántas filas quedan si se dejan solas } (el campo «Filas» del tamaño y lugar);
//   en cada uno de los extras: tambien? (las otras marcas que se van con esta) y rehace? (cambia qué gráficas hay: se preparan de nuevo),
//   aspecto: { de(r) → lo que cambia (o null si la edición no está), trae, datos? } («Traer lo que cambié en la edición»,
//   para una ronda ya grabada; PF, 22/12/2026: en todos los juegos. Con `datos`, el juego no tiene ediciones y trae lo que
//   cambió en la app). Uno nuevo lo trae también }

import { prepararTablero, dibujarTablero } from './campeones-video.js';
import { prepararCarrera, dibujarCarrera, pasosDe as pasosCarrera, limitesPaso as limitesCarrera, TIPOS_TRANSICION as TRANSICIONES_CARRERA, transicionDe as transicionCarrera } from './carrera-video.js';
import { prepararFalta, dibujarFalta, moverDentro, marcarFoto, pasosDe, limitesPaso, TIPOS_TRANSICION, transicionDe } from './falta-video.js';
import { PLANTELES } from './planteles.js';
import { estiloDe } from './estilos.js';
import { cambiaRespuesta, seMuestra, suenaComo } from './respuestas.js';
import { fotoDeJugador, guardarFotoDeJugador, guardarMoverDeJugador, htmlMoverFoto, aspectoDeFalta } from './falta.js';
import { prepararQuien, dibujarQuien } from './quien-video.js';
import { prepararPase, dibujarPase, marcarFotoPase } from './pase-video.js';
import { prepararJuntos, dibujarJuntosVideo, VISTA_JUNTOS, SALIDA_JUNTOS, ENCUADRE_JUNTOS, SALE_JUNTOS } from './juntos-video.js';
import { saleBanco, prepararFormacion, dibujarFormacionVideo, VISTA_FORMACION, SALIDA_FORMACION, ENCUADRE_FORMACION, CARTELES, PREVIA as PREVIA_FORMACION } from './formacion-video.js';
import { prepararPanYQueso, dibujarPanYQuesoVideo, VISTA_PANYQUESO, SALIDA_PANYQUESO, ENCUADRE_PANYQUESO, tiemposDuelos, inicioDuelos, ultimoAterriza, ELIGE_MIN, SIGUE } from './panyqueso-video.js';
import * as CAL from './calificar-video.js';
import * as ARMA from './arma-video.js';
import * as PAR from './parejas-video.js';
import * as CU from './cuenta-video.js';
import { prepararVersus, dibujarVersusVideo, votosVersus, entraVersus, hastaEntra, ganaVersus, finVersus, ultimoVoto as ultimoVersus, VISTA_VERSUS, SALIDA_VERSUS, ENCUADRE_VERSUS, MIN_ENTRE as ENTRE_VERSUS } from './versus-video.js';
import { prepararCenso, dibujarCensoVideo, votosCenso, ganaCenso, ultimoVoto, finCenso, VISTA_CENSO, SALIDA_CENSO, ENCUADRE_CENSO, MIN_ENTRE as ENTRE_CENSO } from './censo-video.js';
import { prepararDuelos, dibujarDuelosVideo, flechaDeJugador, VISTA_DUELOS, SALIDA_DUELOS, ENCUADRE_DUELOS, tiemposDuelos as tiemposMano, presentacionDuelos, limitesPresentacionDuelos, listaPresentacionDuelos, puedenPasarDuelos, eventosDuelos, finDuelos, ENTRA as ENTRA_DUELOS, ELIGE_MIN as ELIGE_MIN_DUELOS, MUESTRA as MUESTRA_DUELOS } from './duelos-video.js';
import { dibujarIdealVideo, VISTA_IDEAL, SALIDA_IDEAL, ENCUADRE_IDEAL, minimoIdeal, alejaIdeal, todosIdeal, tiemposIdeal, repasosIdeal, cierraParte, presentacionIdeal, eventosPresentacion as eventosPresentacionIdeal, PRESENTA_MIN as PRESENTA_MIN_IDEAL, PREVIA as PREVIA_IDEAL, SEGUIDOS as SEGUIDOS_IDEAL, ENTRA as ENTRA_IDEAL, ZOOM as ZOOM_IDEAL, MIN as MIN_IDEAL, QUEDA as QUEDA_IDEAL, PASA as PASA_IDEAL, ALEJA as ALEJA_IDEAL } from './ideal-video.js';
import { prepararSvsq, dibujarSvsq, SALIDA_SVSQ, ENCUADRE_SVSQ, tiemposSvsq, presentacionSvsq, eventosSvsq, puedenPasarSvsq, listaPresentacionSvsq, ESPERA as ESPERA_SVSQ, MINIMO as MINIMO_SVSQ } from './svsq-video.js';
import { prepararTop, dibujarTop } from './top-video.js';
import * as GR from './grilla-video.js';
import * as PI from './piramide-video.js';
import * as ES from './escala-video.js';
import { prepararCategorias, dibujarCategorias, eventosCategorias, duracionCategorias, minimoRespuesta, maximoRespuesta, limitesPresentacion, limitesAparece, apareceDe, cuantosPasan, inicioVideo, tiempos, palabrasDe, placaDeRonda, VISTA, SALIDA, WOOSH, ENCUADRE } from './categorias-video.js';

const decima = (x) => Math.round(x * 10) / 10;
const mayusculaSola = (t) => String(t).toLowerCase().replace(/(^|\s)\p{L}/gu, (x) => x.toUpperCase());
// Lo que se trae de la edición, de la pantalla de cada juego (se carga recién al tocar el botón).
const traeDe = (modulo, funcion) => (r) => modulo().then((x) => x[funcion](r));
const deOnce = traeDe(() => import('./panyqueso.js'), 'aspectoDeOnce');
const deFormacion = traeDe(() => import('./formacion.js'), 'aspectoDeFormacion');
const deCategorias = traeDe(() => import('./categorias.js'), 'aspectoDeCategorias');

// «Termina» (campeones y el top; PF, 18/12/2026): cuándo termina la ronda (los que no dijo se destapan ahí), en r.fin.
// Se ve y se arrastra con la última respuesta, y va después de todas.
const ultimaDe = (r) => r.aciertos.reduce((u, a, k) => (u < 0 || a.momento >= r.aciertos[u].momento ? k : u), -1);
const TERMINA = {
    que: 'termina',
    campo: 'fin',
    rotulo: 'Termina',
    tiene: (r, k) => k === ultimaDe(r),
    tiempo: (r) => r.fin,
    limites: (r) => [Math.max(0, ...r.aciertos.map((a) => a.momento)) + 0.1, Infinity],
    elegido: () => true,
    aca: 'Que termine en el cursor'
};

const campeones = {
    titulo: 'Los últimos 7 campeones',
    ancho: 1920,
    alto: 1080,
    preparar: (r) => prepararTablero(r.items),
    dibujar: (c, t, r, marcas = r.aciertos) => dibujarTablero(c, t, { items: r.items, aciertos: marcas, fin: r.fin, seg: r.seg }),
    // Hasta el final de la ronda o la última marca, más 2 segundos.
    duracion: (r) => decima(Math.max(r.fin, ...r.aciertos.map((a) => a.momento), 0) + 2),
    // Los «correcto» en las marcas; el reloj y lo demás, donde estaban.
    eventos: (r) => [...r.eventos.filter((e) => e.tipo !== 'si'), ...r.aciertos.map((a) => ({ tipo: 'si', t: a.momento }))].sort((a, b) => a.t - b.t),
    mini: (r, a) => ({ src: r.items[a.i]?.escudo, escudo: true }),
    etiqueta: (r, a) => {
        const x = r.items[a.i];
        return { corto: x.corto, detalle: String(x.anio), color: x.color, frase: 'el escudo sale' };
    },
    resumen: (r) => `${r.aciertos.length} de ${r.items.length}`,
    limites: () => [0, Infinity],
    extras: [TERMINA],
    aspecto: { de: traeDe(() => import('./campeones.js'), 'aspectoDeCampeones'), datos: true, trae: 'Trae el club, el escudo y el color de cada título como están ahora en la app. Las marcas no se tocan.' }
};

const TIPOS = { si: ['ACERTÓ', '#19e065'], no: ['NO SUPO', '#ff4757'], tiempo: ['TIEMPO', '#ffb020'], dicha: ['NO ACERTÓ', '#6CB4EE'] };
const miniDeCarrera = (r, a) => ({ src: r.carreras[a.k]?.foto });
const cortoCarrera = (placa) => {
    if (placa.length <= 12) return placa;
    const partes = placa.split(' ');
    return partes.length > 1 ? partes[partes.length - 1] : placa;
};

const carrera = {
    ...cambiaRespuesta,
    titulo: '¿De quién es esta carrera?',
    ancho: 1920,
    alto: 1080,
    preparar: (r) => prepararCarrera(r),
    dibujar: (c, t, r, marcas = r.aciertos) => dibujarCarrera(c, t, r, marcas),
    // Hasta 4 segundos después del resultado (lo que tardan en entrar las tarjetas, y un poco más).
    duracion: (r) => decima(Math.max(r.final + 4, ...r.aciertos.map((a) => a.momento + 2))),
    // Cada respuesta suena en su marca. El paso a la siguiente, donde estaba. Los tics del reloj de una carrera,
    // solo hasta su respuesta (el reloj se para cuando contesta).
    eventos: (r) => {
        const P = pasosCarrera(r);
        const deCarrera = (t) => {
            let k = 0;
            while (k + 1 < P.length && t >= P[k + 1]) k++;
            return k;
        };
        const respuesta = new Map(r.aciertos.map((a) => [a.k, a.momento]));
        const quedan = r.eventos.filter((e) => {
            if (['si', 'no', 'tiempo'].includes(e.tipo)) return false;
            if (e.tipo === 'tic') {
                const k = deCarrera(e.t);
                return !respuesta.has(k) || e.t < respuesta.get(k);
            }
            return true;
        });
        return [...quedan, ...r.aciertos.map((a) => ({ tipo: suenaComo(a.tipo), t: a.momento }))].sort((a, b) => a.t - b.t);
    },
    mini: miniDeCarrera,
    etiqueta: (r, a) => {
        const cc = r.carreras[a.k];
        const [detalle, color] = TIPOS[a.tipo] ?? ['', '#888'];
        return { corto: cortoCarrera(cc.placa), detalle, color, frase: seMuestra(a) ? 'la foto y el nombre salen' : 'la respuesta sale' };
    },
    resumen: (r) => `${r.aciertos.filter((a) => a.tipo === 'si').length} de ${r.carreras.length}`,
    // Una respuesta va entre que aparece su carrera y que aparece la siguiente (o el resultado).
    limites: (r, a) => {
        const P = pasosCarrera(r);
        return [(P[a.k] ?? 0) + 0.3, (P[a.k + 1] ?? r.final) - 0.2];
    },
    // Como en falta (PF, 18/12/2026): cuándo aparece cada carrera, con la raya punteada «aparece» de su respuesta (en
    // a.aparece; si no está, cuando se pasó en la cancha; la tecla A la pone en el cursor), y cómo se pasa de una a la
    // otra (en r.transicion; ver carrera-video.js). La primera no se corre: es el arranque.
    extras: [
        {
            que: 'aparece',
            rotulo: 'Aparece',
            tiene: (r, k) => (r.aciertos[k]?.k ?? 0) > 0,
            tiempo: (r, k) => pasosCarrera(r)[r.aciertos[k].k],
            limites: (r, k) => limitesCarrera(r, r.aciertos[k].k),
            elegido: (r, k) => Number.isFinite(r.aciertos[k]?.aparece),
            solo: () => 'como se pasó en la cancha',
            aca: 'Que aparezca en el cursor',
            volver: 'Como en la cancha',
            primero: 'al arrancar'
        }
    ],
    transiciones: { lista: TRANSICIONES_CARRERA, de: (r) => transicionCarrera(r), cambios: (r) => [...pasosCarrera(r).slice(1), r.final] },
    fotos: true,
    aspecto: { de: traeDe(() => import('./carrera.js'), 'aspectoDeCarrera'), datos: true, trae: 'Trae los escudos, los años, los nombres y las fotos de cada carrera como están ahora en la app. Las marcas no se tocan.' }
};

// ¿Qué equipo falta?: se marca como la carrera (cada respuesta entre que aparece su carrera y la siguiente), con su
// propio dibujo (js/falta-video.js). Las fotos se ponen en la edición; si se grabó sin alguna, se pone después en la
// ronda (y queda también en ese jugador de la edición). Sacarla de la ronda no la saca de la edición.
const falta = {
    ...cambiaRespuesta,
    titulo: '¿Qué equipo falta?',
    tituloDe: (r) => `¿Qué equipo falta?${r.nombreEdicion ? ` · ${r.nombreEdicion}` : ''}`,
    ancho: 1920,
    alto: 1080,
    preparar: (r) => prepararFalta(r),
    dibujar: (c, t, r, marcas = r.aciertos) => dibujarFalta(c, t, r, marcas),
    duracion: (r) => decima(Math.max(r.final + 4, ...r.aciertos.map((a) => a.momento + 2))),
    // Cada respuesta suena en su marca; los tics del reloj de una carrera, solo hasta su respuesta.
    eventos: (r) => {
        const P = pasosDe(r);
        const deCarrera = (t) => {
            let k = 0;
            while (k + 1 < P.length && t >= P[k + 1]) k++;
            return k;
        };
        const respuesta = new Map(r.aciertos.map((a) => [a.k, a.momento]));
        const quedan = r.eventos.filter((e) => {
            if (['si', 'no', 'tiempo'].includes(e.tipo)) return false;
            if (e.tipo === 'tic') {
                const k = deCarrera(e.t);
                return !respuesta.has(k) || e.t < respuesta.get(k);
            }
            return true;
        });
        return [...quedan, ...r.aciertos.map((a) => ({ tipo: suenaComo(a.tipo), t: a.momento }))].sort((a, b) => a.t - b.t);
    },
    mini: miniDeCarrera,
    etiqueta: (r, a) => {
        const cc = r.carreras[a.k];
        const [detalle, color] = TIPOS[a.tipo] ?? ['', '#888'];
        return { corto: cortoCarrera(cc.placa), detalle, color, frase: seMuestra(a) ? 'aparece el escudo que falta' : 'sale «dejalo en los comentarios»' };
    },
    resumen: (r) => `${r.aciertos.filter((a) => a.tipo === 'si').length} de ${r.carreras.length}`,
    limites: (r, a) => {
        const P = pasosDe(r);
        return [(P[a.k] ?? 0) + 0.3, (P[a.k + 1] ?? r.final) - 0.2];
    },
    // Cuándo aparece la gráfica de cada jugador: la raya punteada «aparece» de su respuesta, que se arrastra en la onda
    // (en a.aparece; si no está, cuando se pasó en la cancha). La del primero no se corre: es el arranque (PF, 18/12/2026).
    extras: [
        {
            que: 'aparece',
            rotulo: 'Aparece',
            tiene: (r, k) => (r.aciertos[k]?.k ?? 0) > 0,
            tiempo: (r, k) => pasosDe(r)[r.aciertos[k].k],
            limites: (r, k) => limitesPaso(r, r.aciertos[k].k),
            elegido: (r, k) => Number.isFinite(r.aciertos[k]?.aparece),
            solo: () => 'como se pasó en la cancha',
            aca: 'Que aparezca en el cursor',
            volver: 'Como en la cancha',
            primero: 'al arrancar'
        }
    ],
    // Cómo se pasa de un jugador al otro (en r.transicion; ver falta-video.js).
    transiciones: { lista: TIPOS_TRANSICION, de: (r) => transicionDe(r), cambios: (r) => [...pasosDe(r).slice(1), r.final] },
    aspecto: { de: (r) => aspectoDeFalta(r), trae: 'Trae el marco, los colores (también los de cada jugador), los fondos, las fotos y los nombres como están ahora en la edición. Las marcas no se tocan.' },
    fotos: true,
    achicarFoto: fotoDeJugador,
    guardarFoto: (r, cc, foto) => guardarFotoDeJugador(r.edicion, cc.id, foto),
    notaFotos: 'Un PNG sin fondo, como en la edición: va arriba, encima del nombre. Va en esta ronda y queda también en el jugador de la edición, así la próxima vez ya sale con foto.',
    sacarFoto: '¿Sacar esta foto de esta ronda? En el jugador de la edición queda.',
    // Correr y agrandar la foto (ver cajaFoto en falta-video.js): «Mover» al lado de cada foto abre las flechas y el
    // tamaño, el cursor va a ese jugador y la foto se marca en el tablero. Queda en la ronda y en el jugador de la
    // edición.
    moverFoto: {
        html: (k, r) => htmlMoverFoto(k, r?.carreras?.[k]?.mover?.z ?? 1),
        dentro: (cc, mover) => moverDentro(cc, mover),
        guardar: (r, cc) => guardarMoverDeJugador(r.edicion, cc.id, cc.mover),
        momento: (r, k) => {
            const P = pasosDe(r);
            return Math.min((P[k] ?? 0) + 1, (P[k + 1] ?? r.final) - 0.1);
        },
        marcar: (c, r, k) => marcarFoto(c, r.carreras[k])
    }
};

// ¿Quién es? Por su carrera y Adivinar la transferencia (PF, 19/12/2026): se marcan y se arman como falta (sus
// ediciones son las mismas pantallas), cada uno con su propio dibujo (js/quien-video.js y js/pase-video.js): la
// pregunta es el jugador, que va como silueta hasta que acierta.
const quien = {
    ...falta,
    titulo: '¿Quién es? Por su carrera',
    tituloDe: (r) => `¿Quién es?${r.nombreEdicion ? ` · ${r.nombreEdicion}` : ''}`,
    preparar: (r) => prepararQuien(r),
    dibujar: (c, t, r, marcas = r.aciertos) => dibujarQuien(c, t, r, marcas),
    etiqueta: (r, a) => {
        const cc = r.carreras[a.k];
        const [detalle, color] = TIPOS[a.tipo] ?? ['', '#888'];
        return { corto: cortoCarrera(cc.placa), detalle, color, frase: seMuestra(a) ? 'aparecen la foto y el nombre' : 'sale «dejalo en los comentarios»' };
    },
    notaFotos: 'Un PNG sin fondo, como en la edición: va arriba, como silueta hasta que acierta. Va en esta ronda y queda también en el jugador de la edición.'
};
const pase = {
    ...quien,
    titulo: 'Adivinar la transferencia',
    tituloDe: (r) => `Adivinar la transferencia${r.nombreEdicion ? ` · ${r.nombreEdicion}` : ''}`,
    preparar: (r) => prepararPase(r),
    dibujar: (c, t, r, marcas = r.aciertos) => dibujarPase(c, t, r, marcas),
    moverFoto: { ...quien.moverFoto, marcar: (c, r, k) => marcarFotoPase(c, r.carreras[k]) } // su foto se corta en la placa
};

// ¿Dónde jugaron juntos? (PF, 20/12/2026): se marca como falta (cada respuesta entre que aparece su pareja y la
// siguiente), pero el video es otro: solo las figuritas, sin fondo (transparente o con fondo magenta, en 4K), para
// ponerlo encima de la grabación, con su escala y su altura como en Grande, Mediano, Chico (js/juntos-video.js). Las
// figuritas pasan de una pareja a la otra dándose vuelta: no hay transiciones para elegir. Las fotos se ponen y se
// encuadran en la edición.
const apellido = (t) => String(t ?? '').trim().split(/\s+/).pop() ?? '';
const juntos = {
    ...falta,
    titulo: '¿Dónde jugaron juntos?',
    tituloDe: (r) => `¿Dónde jugaron juntos?${r.nombreEdicion ? ` · ${r.nombreEdicion}` : ''}`,
    ancho: VISTA_JUNTOS.ancho,
    alto: VISTA_JUNTOS.alto,
    salida: SALIDA_JUNTOS,
    magenta: true,
    transparente: { ancho: 1080, alto: 1920 },
    encuadre: ENCUADRE_JUNTOS,
    preparar: (r) => prepararJuntos(r),
    dibujar: (c, t, r, marcas = r.aciertos, opciones) => dibujarJuntosVideo(c, t, r, marcas, opciones),
    // Hasta que las figuritas se van (al final), o 2,5 s después de la última respuesta.
    duracion: (r) => decima(Math.max(Number.isFinite(r.final) ? r.final + SALE_JUNTOS + 0.2 : 0, ...r.aciertos.map((a) => a.momento + 2.5))),
    etiqueta: (r, a) => {
        const cc = r.carreras[a.k];
        const [detalle, color] = TIPOS[a.tipo] ?? ['', '#888'];
        return { corto: `${apellido(cc.placa)} y ${apellido(cc.placa2)}`, detalle, color, frase: seMuestra(a) ? 'aparece el escudo del club' : 'sale «dejalo en los comentarios»' };
    },
    transiciones: null,
    aspecto: { ...falta.aspecto, trae: 'Trae los colores, las fotos con su encuadre y los nombres como están ahora en la edición. Las marcas no se tocan.' },
    fotos: false,
    moverFoto: null
};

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
const NOMBRES_JUGADORES = {
    lista: (r) => (r.jugadores ?? []).map((j) => ({ clave: String(j.id), nombre: j.nombre ?? '', entero: '', de: '' })),
    poner: (r, clave, texto) => (texto ? { jugadores: r.jugadores.map((j) => (String(j.id) === clave ? { ...j, nombre: texto } : j)) } : null)
};
const primeraDe = (r) => r.aciertos.reduce((u, a, k) => (u < 0 || a.momento < r.aciertos[u].momento ? k : u), -1);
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
const laBarrida = (r) => ({ tipo: 'barrida', t: r.entra ?? 0, vol: BARRIDA });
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
const formacion = {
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
const arma = {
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
const panyqueso = {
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
const ideal = {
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
const duelos = {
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
const parejas = {
    titulo: '¿Quién es más grande?',
    tituloDe: (r) => `¿Quién es más grande?${r.nombreEdicion ? ` · ${r.nombreEdicion}` : ''}`,
    ancho: PAR.VISTA_PAREJAS.ancho,
    alto: PAR.VISTA_PAREJAS.alto,
    salida: PAR.SALIDA_PAREJAS,
    magenta: true,
    transparente: { ancho: 1080, alto: 1920 },
    encuadre: PAR.ENCUADRE_PAREJAS,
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
const cuenta = {
    titulo: '5, 4, 3, 2, 1',
    tituloDe: (r) => `5, 4, 3, 2, 1${r.nombreEdicion ? ` · ${r.nombreEdicion}` : ''}`,
    ancho: CU.VISTA_CUENTA.ancho,
    alto: CU.VISTA_CUENTA.alto,
    salida: CU.SALIDA_CUENTA,
    magenta: true,
    transparente: { ancho: 1080, alto: 1920 },
    encuadre: CU.ENCUADRE_CUENTA,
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
const versus = {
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
const censo = {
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
const svsq = {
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
const categorias = {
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
const top = {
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
  <span class="ronda-foto-nombre">${esc(it.nombre)}${it.sinFoto ? ' · <small>solo el nombre</small>' : ''}${sinSegunda ? ` · <small>${esc(juegoDe(r).opciones?.(r)?.[a.cat]?.texto ?? 'NO')}</small>` : ''}</span>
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
const grilla = {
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
const escala = {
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
const piramide = {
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
const calificar = {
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

// Los retoques de un juego (`retoques`): lo que se cambia a ojo, con barras y opciones, en Ajustes y en la pantalla con el video de la
// cámara (el título de «¿Quién es más grande?»). Los campos que tiene, el valor de una barra y ponerlo, dentro de sus límites.
export const camposRetoques = (juego) => (juego.retoques ? [juego.retoques.opciones.campo, ...juego.retoques.barras({}).map((b) => b.campo)] : []);
export const valorRetoque = (r, b) => (Number.isFinite(r[b.campo]) ? r[b.campo] : b.normal);
export function ponerRetoque(juego, r, campo, valor) {
    const { opciones, barras } = juego.retoques, b = barras({}).find((x) => x.campo === campo);
    if (b) r[campo] = Math.max(b.min, Math.min(b.max, Number(valor) || 0));
    else if (campo === opciones.campo && opciones.lista.some(([k]) => k === valor)) r[campo] = valor;
}
const JUEGOS = { campeones, carrera, falta, quien, pase, juntos, formacion, arma, panyqueso, ideal, duelos, parejas, cuenta, calificar, censo, versus, svsq, categorias, top, grilla, escala, piramide };

export const juegoDe = (r) => JUEGOS[r?.juego] ?? campeones;
// Si este celular conoce el juego de la ronda (una que llega de otro equipo con una versión más nueva, quizás no).
export const conoceJuego = (r) => Object.hasOwn(JUEGOS, r?.juego ?? '') || (r?.juego === undefined && Array.isArray(r?.items));
export const tituloDe = (r) => juegoDe(r).tituloDe?.(r) ?? juegoDe(r).titulo;
// De qué equipo es la ronda, si es de uno: «Boca», «Rosario Central»… o '' (para los hashtags de «Para publicar», que PF pone por
// equipo: js/camara-portada.js). Lo dice el juego (`equipo?(r)`) o, si no, la edición (r.slug) o el club (r.club).
export function equipoDe(r) {
    const dicho = juegoDe(r).equipo?.(r), club = typeof r?.club === 'object' ? r.club : null;
    if (typeof dicho === 'string') return dicho;
    try {
        return r?.slug ? mayusculaSola(estiloDe(r.slug, club)?.corto ?? '') : String(club?.nombre ?? '');
    } catch {
        return String(club?.nombre ?? ''); // una edición que no está en este equipo
    }
}

// ---------- La ronda en otro tiempo ----------
// Al cortar el video de la cámara, la gráfica va en el tiempo del terminado (PF, 23/12/2026: «cuando aparece Tabárez ya aparece
// la gráfica toda armada. ¿Por qué no tiene esa transición?»): la misma ronda, con cada momento pasado por `pasar`. Así cada
// juego arma sus transiciones enteras, como si se hubiera marcado sobre el video ya cortado. Con reloj en la pantalla (`seg`)
// no: contaría de menos; esa va como se jugó (null).
const TIEMPOS_RONDA = ['entra', 'zoom', 'desde', 'primero', 'banco', 'achica', 'cierra', 'final', 'fin'];
const TIEMPOS_MARCA = ['momento', 'toque', 'aparece', 'vuelve', 'pide', 'pasa', 'repaso', 'achica'];
export function rondaEnOtroTiempo(r, pasar) {
    if (r.seg > 0) return null;
    const con = (o, campos) => {
        const n = { ...o };
        for (const k of campos) if (Number.isFinite(n[k])) n[k] = pasar(n[k]);
        return n;
    };
    const n = con(r, TIEMPOS_RONDA);
    n.aciertos = (r.aciertos ?? []).map((a) => con(a, TIEMPOS_MARCA));
    if (Array.isArray(r.pasos)) n.pasos = r.pasos.map((t) => (Number.isFinite(t) ? pasar(t) : t));
    if (Array.isArray(r.eventos)) n.eventos = r.eventos.map((e) => con(e, ['t']));
    // Los demás momentos del juego, sueltos o en listas (`otrosTiempos`): cuándo dice cada número y cuándo se van, en «5, 4, 3, 2, 1».
    const suyos = juegoDe(r).otrosTiempos;
    for (const k of suyos?.campos ?? []) if (Number.isFinite(r[k])) n[k] = pasar(r[k]);
    for (const k of suyos?.listas ?? []) if (Array.isArray(r[k])) n[k] = r[k].map((t) => (Number.isFinite(t) ? pasar(t) : t));
    // El cartel LED no se acorta con los cortes: lo dice su motor.
    if (Array.isArray(r.carteles)) n.carteles = juegoDe(r).carteles?.enOtroTiempo(r.carteles, pasar) ?? r.carteles;
    return n;
}
