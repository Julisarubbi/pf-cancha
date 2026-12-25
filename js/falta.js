// «¿Qué equipo falta en la carrera de…?» (PF, 16/12/2026): la carrera de un jugador con sus escudos en orden, y uno
// arranca como «?»; el hincha dice cuál falta. Se juega como «¿De quién es esta carrera?» (el celular acostado, ACERTÓ
// y NO SUPO, el reloj, el micrófono y la ronda para marcar y armar el video), pero con su motor propio: la foto y el
// nombre se ven desde el principio, el escudo que falta aparece solo con ACERTÓ (si no sabe, queda el «?», para los
// comentarios) y todo sale de una edición que arma PF a mano, porque estas carreras no están en MapaFut.
//
// Una edición (por ejemplo, «Colombianos») tiene su fondo (la imagen que PF arma en Canva, en 1920 × 1080), los colores
// del marco y de la placa, y sus jugadores en orden: el nombre, la foto (PNG sin fondo), los equipos con sus años, de
// las carpetas de escudos de PF (escudos-pf/) o subidos aparte, con cuál es el que falta, y si quiere, un fondo propio
// (una foto de él, por ejemplo), que va en lugar del de la edición (PF, 16/12/2026).
//
// Direcciones: #/falta (las ediciones) · #/falta/<edición> (el fondo, los colores y los jugadores) ·
// #/falta/<edición>/jugador/<jugador> (uno, con sus equipos) · #/falta/<edición>/jugar (el juego, acostado).
//
// Se guarda en este celular: las ediciones en localStorage (pfc:falta:ediciones) y las imágenes (el fondo, las fotos y
// los escudos subidos) en el almacén de fotos, con claves que empiezan con «falta:<edición>:».
//
// Para pasarlas a otro equipo o a un amigo (PF, 17/12/2026): «Compartir edición» (en cada una) y «Guardar todas» (en la
// lista) arman un archivo .json con las imágenes adentro; «Recibir edición» lo abre. El archivo, en falta-archivo.js.

const MAX_EQUIPOS_FALTA = 5; // los que entran en la fila del tablero (como en la carrera)

// Lo que este archivo exportaba y ahora vive en sus partes: se sigue pidiendo acá.
export { htmlMoverFoto, htmlEncuadre } from './falta-base.js';
export { edicionDeClub, motorDe, fotoDeJugador, guardarMoverDeJugador, guardarFotoDeJugador, aspectoDeFalta } from './falta-ediciones.js';
export { faltaEdicion } from './falta-marco.js';
export { faltaVideo } from './falta-vista.js';
export { faltaJugador } from './falta-jugador.js';
export { salirDeFalta, faltaJugar } from './falta-jugar.js';
export { faltaEdiciones } from './falta-lista.js';
