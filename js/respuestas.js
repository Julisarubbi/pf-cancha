// Cómo termina cada pregunta en los juegos de «si no sabe, dejalo en los comentarios»: ¿Qué equipo falta?, ¿Quién es? Por
// su carrera, Adivinar la transferencia, ¿Dónde jugaron juntos? y ¿De quién es esta carrera? Es el `tipo` de cada respuesta:
// - si: ACERTÓ. La foto y el nombre (o el escudo), con el sello verde.
// - no: NO SABE. No se muestra: «DEJALO EN LOS COMENTARIOS».
// - dicha: NO ACERTÓ (PF, 23/12/2026: «el notero, en vez de decir que lo deje en los comentarios, le dice la respuesta
//   correcta»). No la sacó, pero ya se escuchó: se muestra como con ACERTÓ, con el sello en rojo, y no suma. En
//   la cancha, con MOSTRAR, después de NO SUPO.
// - tiempo: se acabó el reloj. Como «no», con su sello.

// Si se muestra (la foto, el nombre, el escudo). Si acertó, solo tipo === 'si'.
export const seMuestra = (resp) => resp?.tipo === 'si' || resp?.tipo === 'dicha';
// El sello de cada una: [texto, color]; «no» no lleva.
export const SELLOS = { si: ['¡ACERTÓ!', '#19e065'], dicha: ['NO ACERTÓ', '#ff4757'], tiempo: ['¡TIEMPO!', '#ffb020'] };
// El sonido de cada una.
export const suenaComo = (tipo) => (tipo === 'dicha' ? 'no' : tipo);
// Los botones al cargar un video. `noSabe`: cómo se llama el de los comentarios en ese juego.
export const botonesRespuesta = (noSabe = 'NO SABE') => [
    { cat: 'si', texto: 'ACERTÓ', color: '#16a34a', tecla: '1' },
    { cat: 'no', texto: noSabe, detalle: 'a comentarios', color: '#d63447', tecla: '2' },
    { cat: 'dicha', texto: 'NO ACERTÓ', detalle: 'y se la dicen', color: '#2f6fd6', tecla: '3' }
];
// Lo que se puede cambiar de cada una en Rondas, en este orden (1, 2, 3…); la del reloj, solo si jugaron con tiempo.
const CAMBIOS = { si: ['ACERTÓ', '#19e065'], no: ['COMENTARIOS', '#ff4757'], dicha: ['NO ACERTÓ', '#6CB4EE'], tiempo: ['TIEMPO', '#ffb020'] };
const tiposDe = (r, a) => ['si', 'no', 'dicha', ...(r.seg || a?.tipo === 'tiempo' ? ['tiempo'] : [])];
// Las piezas de Rondas para estos juegos (ver js/juegos-ronda.js): se cambia a.tipo, no a.cat.
export const cambiaRespuesta = {
    rotuloOpciones: 'Cómo le fue',
    opciones: (r, a) => tiposDe(r, a).map((x) => ({ texto: CAMBIOS[x][0], color: CAMBIOS[x][1] })),
    opcionDe: (r, a) => tiposDe(r, a).indexOf(a.tipo),
    ponerOpcion: (r, a, k) => {
        a.tipo = tiposDe(r, a)[k];
    },
    suenan: ['si', 'no', 'tiempo']
};
