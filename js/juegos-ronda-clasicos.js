// Lo que Rondas necesita saber de cada juego: campeones y la carrera.
// Es una parte de js/juegos-ronda.js, que se partió el 28/12/2026 (PF: «partir las cuatro pantallas grandes que quedaron enteras»). Importa de la base
// (js/juegos-ronda-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { prepararTablero, dibujarTablero } from './campeones-video.js';
import { prepararCarrera, dibujarCarrera, pasosDe as pasosCarrera, limitesPaso as limitesCarrera, TIPOS_TRANSICION as TRANSICIONES_CARRERA, transicionDe as transicionCarrera } from './carrera-video.js';
import { cambiaRespuesta, seMuestra, suenaComo } from './respuestas.js';
import { decima, traeDe } from './juegos-ronda-base.js';

// ---------- Campeones y la carrera ----------
// «Termina» (campeones y el top; PF, 18/12/2026): cuándo termina la ronda (los que no dijo se destapan ahí), en r.fin.
// Se ve y se arrastra con la última respuesta, y va después de todas.
export const ultimaDe = (r) => r.aciertos.reduce((u, a, k) => (u < 0 || a.momento >= r.aciertos[u].momento ? k : u), -1);
export const TERMINA = {
    que: 'termina',
    campo: 'fin',
    rotulo: 'Termina',
    tiene: (r, k) => k === ultimaDe(r),
    tiempo: (r) => r.fin,
    limites: (r) => [Math.max(0, ...r.aciertos.map((a) => a.momento)) + 0.1, Infinity],
    elegido: () => true,
    aca: 'Que termine en el cursor'
};

export const campeones = {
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

export const TIPOS = { si: ['ACERTÓ', '#19e065'], no: ['NO SUPO', '#ff4757'], tiempo: ['TIEMPO', '#ffb020'], dicha: ['NO ACERTÓ', '#6CB4EE'] };
export const miniDeCarrera = (r, a) => ({ src: r.carreras[a.k]?.foto });
export const cortoCarrera = (placa) => {
    if (placa.length <= 12) return placa;
    const partes = placa.split(' ');
    return partes.length > 1 ? partes[partes.length - 1] : placa;
};

export const carrera = {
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
