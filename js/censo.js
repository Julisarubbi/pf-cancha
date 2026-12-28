// «Censo de hinchas» (PF, 21/12/2026): un video ya editado, con las respuestas de 100 personas una detrás de otra. Acá
// se marca qué equipo nombró cada una y sale la gráfica sin fondo, con los dos contadores (el dibujo y las cuentas, en
// js/censo-video.js). Es un formato solo para la edición: no se juega en la cancha.
//
// Cómo se marca: se carga el video y PF Cancha busca los cortes (js/cortes.js): cada corte, una persona. El video se
// frena al final de cada una hasta que se toca su equipo y sigue solo con la que viene. El voto va cuando la persona lo
// nombra: si se tocó mientras sonaba, en ese momento (menos lo que tarda el dedo); si ya estaba frenado, donde arranca
// la voz en la onda. También se puede marcar de corrido, sin que se frene.
// Teclado: 1 a 9 los equipos (en el orden en que se sumaron) · 0 de ninguno · una letra busca un equipo nuevo · ↑ ↓ la
// persona anterior o la siguiente · ← → un cuadro (con Mayús, 1 s) · Espacio · Enter repite a la persona · + otro en la
// misma toma · ⌫ saca lo marcado · ⌘Z y ⌘⇧Z.
//
// Direcciones: #/censo (los censos) · #/censo/<censo> (los datos y, con el video, la pantalla de marcar).
//
// Se guarda en este celular (pfc:censo:ediciones), con cada marca: [{ id, nombre, meta, porFila, max, equipos: [{ id,
// nombre, src, cruz? }], cortes: [segundos], votos: [{ t, e }] (e: el id del equipo), archivo, dur, fecha }]. El video
// no se guarda: para seguir otro día se vuelve a elegir. Un escudo subido va adentro (WebP de 300 px). Al terminar
// queda como ronda (juego 'censo').

// Lo que este archivo exportaba y ahora vive en sus partes: se sigue pidiendo acá.
export { edicionLimpia, aspectoDeCenso, pantallaCenso } from './censo-guardado.js';
export { salirDeCenso, abrirMarcar } from './censo-marcar.js';
// La parte de más arriba no exporta nada que se pida desde afuera: se carga igual, para que deje en el registro lo que pinta.
import './censo-vista.js';
