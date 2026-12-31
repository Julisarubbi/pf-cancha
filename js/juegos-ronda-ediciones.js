// Lo que Rondas necesita saber de cada juego: los juegos de ediciones (¿Qué equipo falta?, ¿Quién es?, la transferencia y ¿Dónde jugaron juntos?).
// Es una parte de js/juegos-ronda.js, que se partió el 28/12/2026 (PF: «partir las cuatro pantallas grandes que quedaron enteras»). Importa de la base
// (js/juegos-ronda-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { prepararFalta, dibujarFalta, moverDentro, marcarFoto, pasosDe, limitesPaso, TIPOS_TRANSICION, transicionDe } from './falta-video.js';
import { cambiaRespuesta, seMuestra, suenaComo } from './respuestas.js';
import { fotoDeJugador, guardarFotoDeJugador, guardarMoverDeJugador, htmlMoverFoto, aspectoDeFalta } from './falta.js';
import { prepararQuien, dibujarQuien } from './quien-video.js';
import { prepararPase, dibujarPase, marcarFotoPase } from './pase-video.js';
import { prepararJuntos, dibujarJuntosVideo, VISTA_JUNTOS, SALIDA_JUNTOS, ENCUADRE_JUNTOS, SALE_JUNTOS } from './juntos-video.js';
import { decima } from './juegos-ronda-base.js';
import { TIPOS, miniDeCarrera, cortoCarrera } from './juegos-ronda-clasicos.js';

// ---------- Los juegos de ediciones ----------
// ¿Qué equipo falta?: se marca como la carrera (cada respuesta entre que aparece su carrera y la siguiente), con su
// propio dibujo (js/falta-video.js). Las fotos se ponen en la edición; si se grabó sin alguna, se pone después en la
// ronda (y queda también en ese jugador de la edición). Sacarla de la ronda no la saca de la edición.
export const falta = {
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
export const quien = {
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
export const pase = {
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
export const juntos = {
    ...falta,
    titulo: '¿Dónde jugaron juntos?',
    tituloDe: (r) => `¿Dónde jugaron juntos?${r.nombreEdicion ? ` · ${r.nombreEdicion}` : ''}`,
    ancho: VISTA_JUNTOS.ancho,
    alto: VISTA_JUNTOS.alto,
    salida: SALIDA_JUNTOS,
    magenta: true,
    transparente: { ancho: 1080, alto: 1920 },
    encuadre: ENCUADRE_JUNTOS,
    quieta: false, // la gráfica quieta (js/grafica-quieta.js) no se usa acá hasta tener una ronda de muestra que la compruebe (pruebas/tmp/v32/quieta.mjs)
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
