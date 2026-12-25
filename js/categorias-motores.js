// Los formatos de categorías: los motores. Lo que cambia de un formato a otro lo dice su motor, y las pantallas le preguntan a él
// (M(), el del formato abierto; motorDeRonda(r), el de una ronda guardada). Un formato es un formato: uno nuevo trae su motor completo.
// Es una parte de js/categorias.js, que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la base (js/categorias-base.js) y
// de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { ESCUDOS_PF } from './escudos-pf.js';
import { PALABRAS } from './placas.js';
import { T, seg } from './motor-magenta.js';
import { dibujarCategorias, prepararCategorias, tiempos, minimoRespuesta, maximoRespuesta, limitesPresentacion, cuantosPasan } from './categorias-video.js';
import * as GR from './grilla-video.js';
import * as ES from './escala-video.js';
import * as PI from './piramide-video.js';
import { LO_DE_LA_GRILLA } from './categorias-grilla.js';
import { LO_DE_LA_PIRAMIDE } from './categorias-piramide.js';
import { v, s, CLAVE, esc, lindo, srcDe, fotos, tcCorto, sinBlanco, botonesDeLaPlaca, avisoTaller, rutaDeGrafica, armarOtra, LAPIZ, pantalla } from './categorias-base.js';
import { palabrasJuego, propioDe, tonosAhora, opciones, src, sinTildes, suPlaca, queFotos, nombreDe, extraEscala, PALABRAS_MEJOR, mismosDelPaso1, tonosDeImagen, esJugadores, esGrilla, esEscala, esMejor, esPiramide } from './categorias-fotos.js';
import { CLAVE_GRILLA, estiloGrilla, loDeGrilla, CLAVE_ESCALA, loDeEscala, leer, ESTILOS_GRILLA, leerGrilla, leerEscala } from './categorias-elegido.js';

// ---------- Los motores: lo que cambia de un formato a otro ----------
// UN FORMATO ES UN FORMATO. Esta pantalla la comparten Grande, Mediano, Chico (con Leyenda, Ídolo, Crack), la grilla y
// «Más grande o más chico», pero cada uno es distinto: todo lo que cambia la forma de jugar (cómo se dibuja, cómo van
// los tiempos, quién está desde el arranque, quién pasa en la presentación) lo dice su motor, acá abajo, y la pantalla
// solo le pregunta. Un formato nuevo trae su motor con TODO esto completo: nada se hereda en silencio de otro.
// (El 15/12/2026 la pantalla del video le aplicó a la grilla una regla de Grande, Mediano, Chico y no mostraba la
// grilla: PF pidió que no vuelva a pasar.)
// - todos: los elegidos están todos en la gráfica desde el arranque (la grilla) o van entrando de a uno.
// - primeroPasa: el primero también pasa en la presentación (la grilla) o entra último y se queda (los demás).
// - limitesAparece(r, k): entre qué segundos puede aparecer el k, en la pantalla del video.
// - limitesVuelve(r, k): entre qué segundos puede volver a su lugar el k después de la respuesta (la grilla: PF quiere
//   dejar más tiempo la gráfica cuando se quedan hablando del jugador), o null si en ese formato no hay «vuelve».
// - limitesOtro(r, k, j): en la grilla con RESPONDIÓ / NO SABE, entre qué segundos puede aparecer el jugador j de más
//   del mismo país (OTRO JUGADOR: 0 el segundo, 1 el tercero, 2 el cuarto); null en los demás.
const limitesApareceEnOrden = (r, k) => {
    const antes = v.marcas[k - 1];
    const min = antes ? antes.momento + seg(T.aFila) : 0;
    const este = v.marcas[k];
    return [min, este ? este.momento - seg(T.entraJuego) - 0.05 : Infinity];
};
const MOTOR_CATEGORIAS = { todos: false, primeroPasa: false, limitesAparece: limitesApareceEnOrden, limitesVuelve: null, limitesOtro: null, dibujar: dibujarCategorias, preparar: prepararCategorias, tiempos, minimoRespuesta, maximoRespuesta, limitesPresentacion, cuantosPasan };
const MOTOR_GRILLA = { todos: true, primeroPasa: true, limitesAparece: (r, k) => GR.limitesAparece(r, k), limitesVuelve: (r, k) => GR.limitesVuelve(r, k), get limitesOtro() { return s.botones === 'respondio' ? (r, k, j) => GR.limitesOtro(r, k, j) : null; }, dibujar: GR.dibujarGrilla, preparar: GR.prepararGrilla, tiempos: GR.tiempos, minimoRespuesta: GR.minimoRespuesta, maximoRespuesta: GR.maximoRespuesta, limitesPresentacion: GR.limitesPresentacion, cuantosPasan: GR.cuantosPasan };
const MOTOR_ESCALA = { todos: false, primeroPasa: false, limitesAparece: limitesApareceEnOrden, limitesVuelve: null, limitesOtro: null, dibujar: ES.dibujarEscala, preparar: ES.prepararEscala, tiempos: ES.tiempos, minimoRespuesta: ES.minimoRespuesta, maximoRespuesta: ES.maximoRespuesta, limitesPresentacion: ES.limitesPresentacion, cuantosPasan: ES.cuantosPasan };
// Sin presentación (no pasan escudos al principio): APARECE en el primero es cuándo aparece la pirámide.
// Sin APARECE (PF, 16/12/2026): la pirámide está desde el principio y el escalón que va titila solo. Los de arriba se
// marcan con su propio botón, APARECE ARRIBA, y se pueden sumar en la pantalla del video si no se subieron en el paso 1.
const esArribaAhora = (r, k) => k < r.items.length && !PI.esEscalon(r.items[k]);
// Lo que dice cada marca: la palabra de su botón (en la pirámide, a los de arriba, ARRIBA).
export const palabraDeMarca = (r, a) => (M().marcaLosDeArriba && !PI.esEscalon(r.items[a.i]) ? 'ARRIBA' : palabrasJuego()[a.cat]);
const MOTOR_PIRAMIDE = { achica: true, sinAparece: true, sumarArriba: true, botonesAhora: (r, k) => (esArribaAhora(r, k) ? ['APARECE ARRIBA', null] : null), todos: true, primeroPasa: false, sinPresentacion: true, limitesAparece: (r, k) => PI.limitesAparece(r, k), limitesVuelve: null, limitesOtro: null, dibujar: PI.dibujarPiramide, preparar: PI.prepararPiramide, tiempos: PI.tiempos, minimoRespuesta: PI.minimoRespuesta, maximoRespuesta: PI.maximoRespuesta, limitesPresentacion: PI.limitesPresentacion, cuantosPasan: PI.cuantosPasan };
// Lo que cambia de un formato a otro en estas pantallas, formato por formato (PF, 15/12/2026: «un formato es un formato»; 25/12/2026: «hacelo
// el 10 completo»). Hasta hoy la pantalla preguntaba en cada lugar si era la grilla, la pirámide o «Mejor o peor» (85 preguntas); ahora le
// pide al motor del formato abierto lo que necesita (M().tituloDeLaLista(), M().conPropio…) y no nombra a ninguno. Un formato nuevo trae su
// bloque completo. Los seis tienen las mismas cosas, en el mismo orden; las de sí o no dicen lo que el formato tiene o hace.
const EN_CLUBES = {
    palabrasDeBotones: () => (PALABRAS[s.tipo]), // las palabras de los botones
    propio: () => (s.propio ? { nombre: lindo(s.propio), src: srcDe(s.carpeta, s.propio) } : null), // el que va en el medio (el equipo del hincha, la gráfica del medio, el jugador de la pirámide)
    placaDeCadaUna: false, // cada gráfica lleva los colores de su placa
    tonosPorDefecto: () => (null), // los colores de la barra si no se eligieron a mano
    tonosDeLaGrafica: false, // los colores de la barra salen de la gráfica del medio
    extraDeLaBarra: () => ({ propio: propioDe(), ...(tonosAhora() ? { tonos: { ...tonosAhora() } } : {}), ...({}) }), // lo que la ronda lleva de más: el propio, los colores y el estilo
    prefijoDeFotos: () => ('lic:'), // con qué empieza la clave de sus fotos en el celular
    nombreDeLasFotos: 'gráficas', // cómo se les dice a lo que se sube
    datosDeLaSubida: (n) => ({}), // lo que cada uno lleva de su foto subida
    variasGraficas: false, // cada uno puede tener más de una gráfica (la del SÍ y las de los jugadores de más)
    seArman: false, // la gráfica se arma acá, con la foto o con solo el nombre
    conCatalogo: false, // trae banderas y escudos para tocar sin subir nada
    losQueHay: () => (ESCUDOS_PF[s.carpeta] ?? []), // entre cuáles se elige
    imagenDe: (n) => (srcDe(s.carpeta, n)), // la imagen de uno
    nombreDeUno: (n) => (lindo(n)), // el nombre de uno
    comoSeDice: () => (s.tipo === 'selecciones'
      ? { uno: 'selección elegida', varios: 'selecciones', cosas: 'escudos', el: 'la primera selección', elegidos: 'selecciones elegidas' }
      : { uno: 'club', varios: 'clubes', cosas: 'escudos', el: 'el primer club' }), // cómo se nombran sus cosas en los textos
    graficasRecortadas: false, // al subir, se les recortan los márgenes transparentes
    cambiaLaDeAntes: false, // subir una con el nombre de una que ya está le cambia la gráfica
    loQueSeGuardaDeLaBarra: (antes, suyo) => ({ ...antes, estilo: 'escudos', tipo: s.tipo, carpeta: s.carpeta, pais: s.pais, ...suyo }), // lo que guarda de la barra, según su estilo
    escalonesPrimero: false, // los escalones van antes que los de arriba
    dondeYQueSeGuarda: () => ([CLAVE, { tipo: s.tipo, carpeta: s.carpeta, pais: s.pais, juego: s.juego, presentacion: s.presentacion, presElegida: s.presElegida }]), // dónde se guarda lo elegido y qué
    deJugadores: false, // es de jugadores (cambia al entrar desde la tarjeta de clubes o la de jugadores)
    propioEsUnaSubida: false, // el propio es una de las gráficas subidas
    conSubidas: false, // se juega con lo que se sube, no con los escudos de PF
    laQueYaEstaba: (base) => ([...fotos.entries()].find(([, f]) => sinTildes(f.nombre ?? '') === sinTildes(base))), // la que ya estaba con ese nombre
    lugaresDeLaPipeta: () => ([['barra', 'Barra'], ['circulo', 'Círculo']]), // a qué se le puede tomar el color
    tonosDeLaPipeta: () => (ES.tonosDe({ pais: s.pais, tonos: tonosAhora() })), // los colores que hay ahora, para la pipeta
    conPropio: false, // tiene propio
    rotuloDelPropio: 'El equipo del hincha', // el título de su bloque
    notaDelPropio: 'El que va en el círculo de la barra. Los rivales salen de la misma carpeta.', // la explicación de su bloque
    htmlDelPropio: (elegir, vista, tipo, carpeta) => (`<div class="cat-propio-caja con-campos">${vista}<div class="cat-opciones">${tipo}${carpeta}<label class="cat-campo"><span>Equipo del hincha</span>${elegir}</label></div></div>`), // el bloque del propio
    eligeTipoYCarpeta: true, // el tipo y la carpeta se eligen en los ajustes
    conTituloDelVideo: false, // lleva el título del video y elige los botones
    conPlacaDePais: true, // usa la placa de un país
    conColoresDeEscalones: false, // elige los colores de los escalones
    conColoresDeBarra: false, // elige los colores de la barra
    deDondeSalenLosTonos: 'placa', // de dónde salen los colores de la barra
    deDondeSalenLosTonosCorto: 'placa', // lo mismo, en el botón de volver
    tituloDeAjustes: 'Los escudos y la placa', // el título del bloque de ajustes
    notaDelFormato: () => (''), // cómo se juega, en una línea
    notaDelOrden: () => (`Tocalos en el orden en que se los preguntás: el 1 es el primero que aparece. Tocando uno elegido, sale.`), // cómo se eligen y en qué orden
    htmlAgregar: (P, fino) => (''), // lo de subir y escribir nombres
    tituloDeLaLista: 'Los escudos que le preguntaste', // el título de la lista
    losDeLaLista: () => (opciones()), // los que se muestran para elegir
    htmlQuitar: (n) => (''), // la cruz de borrar a uno
    htmlLapiz: (n) => (''), // el lápiz de ajustar a uno
    htmlSinFoto: (n) => (''), // el aviso de que a uno le falta la foto
    htmlFigura: (n) => (`<img src="${src(n)}" alt="" loading="lazy">`), // cómo se ve uno en la lista
    tituloDelFormato: (palabras) => (palabras.map((p) => p.charAt(0) + p.slice(1).toLowerCase()).join(', ')), // el nombre del formato, arriba
    rotuloDelPropioEnElOrden: 'Equipo del hincha', // cómo se le dice al propio en el resumen
    nombreDelPropio: () => (lindo(s.propio)), // el nombre del propio
    htmlResumen: (P) => (`<b>${s.juego.length}</b> ${s.juego.length === 1 ? (P.elegidos ? P.uno : `${P.uno} elegido`) : P.elegidos ?? `${P.varios} elegidos`}`), // cuántos hay elegidos
    nombresEscritos: (nombre) => (nombre ? [nombre] : []), // los nombres que salen de lo que se escribe
    conEstilosDeBarra: false, // tiene los estilos de la barra (escudos, mejor o peor, pirámide)
    nombreDeJuego: 'categorias', // el juego de la ronda que arma
    tituloDeRonda: () => (undefined), // el título que lleva la ronda
    coloresDeRonda: () => (undefined), // los colores que lleva la ronda
    palabrasDeRonda: () => (undefined), // las palabras que lleva la ronda
    botonesDeRonda: () => (undefined), // los botones que lleva la ronda
    extraDeRonda: () => (undefined), // lo de más que lleva la ronda
    lugarDeRonda: () => (s.carpeta === 'Selecciones' ? 'Selecciones' : s.carpeta), // de dónde es la ronda, para su nombre
    tituloYBotonesDeRonda: () => ({}), // lo mismo, para la ronda del video
    extraYPalabrasDeRonda: () => ({}), // lo mismo, para la ronda del video
    marcaLosDeArriba: false, // a los de arriba se los marca con su propio botón
    colorDeBoton: (k) => (sinBlanco(botonesDeLaPlaca()[k] ?? '#888')), // el color de cada botón, para las marcas
    htmlAhoraVa: (k, n, r) => (k < n
            ? `<img src="${r.items[k].src}" alt=""><span><small>${k + 1} DE ${n} · AHORA VA</small><b>${esc(r.items[k].nombre)}</b><small class="cat-cuando">${(k === 0
                ? (v.desde == null ? 'Aparece al final de la presentación (con APARECE la corrés)' : `Aparece al final de la presentación, en ${tcCorto(M().tiempos(r).entra[0])}`)
                : Number.isFinite(v.aparece[k]) ? `Aparece en ${tcCorto(v.aparece[k])}` : 'Aparece solo, medio segundo después de la respuesta anterior')}</small></span>`
            : `<span><small>LISTO</small><b>Los ${n} ubicados</b></span>`), // el cartel de quién va ahora, en el video
    comoQuedaElPrimero: (r) => (`${r.items[0]?.nombre ?? 'el primer club'} queda en el centro`), // qué pasa con el primero al terminar la presentación
    sinPresentacionEs: 'el primero aparece solo, sin que pase nadie antes', // cómo empieza sin presentación
};
const EN_JUGADORES = {
    palabrasDeBotones: () => (PALABRAS[s.tipo]),
    propio: () => (s.propio ? { nombre: lindo(s.propio), src: srcDe(s.carpeta, s.propio) } : null),
    placaDeCadaUna: false,
    tonosPorDefecto: () => (null),
    tonosDeLaGrafica: false,
    extraDeLaBarra: () => ({ propio: propioDe(), ...(tonosAhora() ? { tonos: { ...tonosAhora() } } : {}), ...({}) }),
    prefijoDeFotos: () => ('lic:'),
    nombreDeLasFotos: 'jugadores',
    datosDeLaSubida: (n) => ({ clave: n, ...(fotos.get(n)?.sinFoto ? { sinFoto: true } : {}), ...suPlaca(n) }),
    variasGraficas: false,
    seArman: false,
    conCatalogo: false,
    losQueHay: () => ([...fotos.keys()]),
    imagenDe: (n) => (fotos.get(n)?.foto ?? ''),
    nombreDeUno: (n) => (fotos.get(n)?.nombre ?? 'Jugador'),
    comoSeDice: () => ({ uno: 'jugador', varios: 'jugadores', cosas: 'fotos', el: 'el primer jugador' }),
    graficasRecortadas: false,
    cambiaLaDeAntes: false,
    loQueSeGuardaDeLaBarra: (antes, suyo) => ({ ...antes, estilo: 'escudos', tipo: s.tipo, carpeta: s.carpeta, pais: s.pais, ...suyo }),
    escalonesPrimero: false,
    dondeYQueSeGuarda: () => ([CLAVE, { tipo: s.tipo, carpeta: s.carpeta, pais: s.pais, juego: s.juego, presentacion: s.presentacion, presElegida: s.presElegida }]),
    deJugadores: true,
    propioEsUnaSubida: false,
    conSubidas: true,
    laQueYaEstaba: (base) => ([...fotos.entries()].find(([, f]) => sinTildes(f.nombre ?? '') === sinTildes(base))),
    lugaresDeLaPipeta: () => ([['barra', 'Barra'], ['circulo', 'Círculo']]),
    tonosDeLaPipeta: () => (ES.tonosDe({ pais: s.pais, tonos: tonosAhora() })),
    conPropio: false,
    rotuloDelPropio: 'El equipo del hincha',
    notaDelPropio: 'El que va en el círculo de la barra. Los rivales salen de la misma carpeta.',
    htmlDelPropio: (elegir, vista, tipo, carpeta) => (`<div class="cat-propio-caja con-campos">${vista}<div class="cat-opciones">${tipo}${carpeta}<label class="cat-campo"><span>Equipo del hincha</span>${elegir}</label></div></div>`),
    eligeTipoYCarpeta: false,
    conTituloDelVideo: false,
    conPlacaDePais: true,
    conColoresDeEscalones: false,
    conColoresDeBarra: false,
    deDondeSalenLosTonos: 'placa',
    deDondeSalenLosTonosCorto: 'placa',
    tituloDeAjustes: 'La placa',
    notaDelFormato: () => (''),
    notaDelOrden: () => (`Tocalos en el orden en que se los preguntás: el 1 es el primero que aparece. Tocando uno elegido, sale.`),
    htmlAgregar: (P, fino) => (`<div class="cat-agregar">
    <div class="cat-subir"><label class="boton gris">+ Subir fotos<input type="file" id="cat-fotos" accept="image/*" multiple hidden></label></div>
    <form class="cat-nombre" id="cat-nombre"><input id="cat-nombre-texto" type="text" maxlength="40" placeholder="${`O escribí el nombre del ${P.uno}`}" autocomplete="off" enterkeyhint="done"><button class="boton gris" type="submit">+ Agregar</button></form>
  </div>
  <p class="cat-agregar-nota">${(fotos.size ? `${fotos.size} ${fotos.size === 1 ? P.uno : P.varios} en este ${fino ? 'equipo' : 'celular'}. El nombre sale del nombre del archivo.` : 'Todavía no hay jugadores. Elegí tus PNG (podés subir varios a la vez) o escribí los nombres.')}</p>${s.aviso ? `<p class="ronda-nota rojo">${esc(s.aviso)}</p>` : ''}${avisoTaller ? `<p class="ronda-nota">${esc(avisoTaller)}</p>` : ''}
  <div class="fila-archivos">${fotos.size ? `<button class="boton gris" type="button" id="cat-compartir-fotos">Compartir ${queFotos()}</button>` : ''}<label class="boton gris">Recibir ${queFotos()}<input id="cat-recibir-fotos" type="file" accept=".json,application/json" hidden></label></div>
  <p class="ronda-nota fila-archivos-nota" id="cat-fotos-nota" role="status" hidden></p>`),
    tituloDeLaLista: 'Los jugadores',
    losDeLaLista: () => (opciones()),
    htmlQuitar: (n) => (`<span class="cat-borrar" data-borrar-foto="${esc(n)}" role="button" aria-label="Borrar a ${esc(nombreDe(n))}" title="Borrar">×</span>`),
    htmlLapiz: (n) => (''),
    htmlSinFoto: (n) => (fotos.get(n)?.sinFoto ? '<br><i>sin foto</i>' : ''),
    htmlFigura: (n) => (`<img src="${src(n)}" alt="" loading="lazy">`),
    tituloDelFormato: (palabras) => (palabras.map((p) => p.charAt(0) + p.slice(1).toLowerCase()).join(', ')),
    rotuloDelPropioEnElOrden: 'Equipo del hincha',
    nombreDelPropio: () => (lindo(s.propio)),
    htmlResumen: (P) => (`<b>${s.juego.length}</b> ${s.juego.length === 1 ? (P.elegidos ? P.uno : `${P.uno} elegido`) : P.elegidos ?? `${P.varios} elegidos`}`),
    nombresEscritos: (nombre) => (nombre ? [nombre] : []),
    conEstilosDeBarra: false,
    nombreDeJuego: 'categorias',
    tituloDeRonda: () => (undefined),
    coloresDeRonda: () => (undefined),
    palabrasDeRonda: () => (undefined),
    botonesDeRonda: () => (undefined),
    extraDeRonda: () => (undefined),
    lugarDeRonda: () => (s.pais),
    tituloYBotonesDeRonda: () => ({}),
    extraYPalabrasDeRonda: () => ({}),
    marcaLosDeArriba: false,
    colorDeBoton: (k) => (sinBlanco(botonesDeLaPlaca()[k] ?? '#888')),
    htmlAhoraVa: (k, n, r) => (k < n
            ? `<img src="${r.items[k].src}" alt=""><span><small>${k + 1} DE ${n} · AHORA VA</small><b>${esc(r.items[k].nombre)}</b><small class="cat-cuando">${(k === 0
                ? (v.desde == null ? 'Aparece al final de la presentación (con APARECE la corrés)' : `Aparece al final de la presentación, en ${tcCorto(M().tiempos(r).entra[0])}`)
                : Number.isFinite(v.aparece[k]) ? `Aparece en ${tcCorto(v.aparece[k])}` : 'Aparece solo, medio segundo después de la respuesta anterior')}</small></span>`
            : `<span><small>LISTO</small><b>Los ${n} ubicados</b></span>`),
    comoQuedaElPrimero: (r) => (`${r.items[0]?.nombre ?? 'el primer club'} queda en el centro`),
    sinPresentacionEs: 'el primero aparece solo, sin que pase nadie antes',
};
const EN_GRILLA = {
    palabrasDeBotones: () => (GR.botonesDe({ botones: s.botones })),
    propio: () => (s.propio ? { nombre: lindo(s.propio), src: srcDe(s.carpeta, s.propio) } : null),
    placaDeCadaUna: false,
    tonosPorDefecto: () => (null),
    tonosDeLaGrafica: false,
    extraDeLaBarra: () => ({ propio: propioDe(), ...(tonosAhora() ? { tonos: { ...tonosAhora() } } : {}), ...({}) }),
    prefijoDeFotos: () => (estiloGrilla().prefijo),
    nombreDeLasFotos: 'gráficas',
    datosDeLaSubida: (n) => ({ clave: n, ...(fotos.get(n)?.sinFoto ? { sinFoto: true } : {}), ...suPlaca(n) }),
    variasGraficas: true,
    seArman: false,
    conCatalogo: true,
    losQueHay: () => ([...fotos.keys()]),
    imagenDe: (n) => (fotos.get(n)?.foto ?? ''),
    nombreDeUno: (n) => (fotos.get(n)?.nombre ?? 'Jugador'),
    comoSeDice: () => (estiloGrilla().palabras),
    graficasRecortadas: false,
    cambiaLaDeAntes: true,
    loQueSeGuardaDeLaBarra: (antes, suyo) => ({ ...antes, estilo: 'escudos', tipo: s.tipo, carpeta: s.carpeta, pais: s.pais, ...suyo }),
    escalonesPrimero: false,
    dondeYQueSeGuarda: () => ([CLAVE_GRILLA, loDeGrilla()]),
    deJugadores: false,
    propioEsUnaSubida: false,
    conSubidas: true,
    laQueYaEstaba: (base) => (null),
    lugaresDeLaPipeta: () => ([['barra', 'Barra'], ['circulo', 'Círculo']]),
    tonosDeLaPipeta: () => (ES.tonosDe({ pais: s.pais, tonos: tonosAhora() })),
    conPropio: false,
    rotuloDelPropio: 'El equipo del hincha',
    notaDelPropio: 'El que va en el círculo de la barra. Los rivales salen de la misma carpeta.',
    htmlDelPropio: (elegir, vista, tipo, carpeta) => (`<div class="cat-propio-caja con-campos">${vista}<div class="cat-opciones">${tipo}${carpeta}<label class="cat-campo"><span>Equipo del hincha</span>${elegir}</label></div></div>`),
    eligeTipoYCarpeta: false,
    conTituloDelVideo: true,
    conPlacaDePais: false,
    conColoresDeEscalones: false,
    conColoresDeBarra: false,
    deDondeSalenLosTonos: 'placa',
    deDondeSalenLosTonosCorto: 'placa',
    tituloDeAjustes: 'El video',
    notaDelFormato: () => (estiloGrilla().nota),
    notaDelOrden: () => (`${estiloGrilla().bajada} Tocando uno elegido, sale.`),
    htmlAgregar: (P, fino) => (`<div class="cat-agregar">
    <div class="cat-subir"><label class="boton gris">+ Subir PNG<input type="file" id="cat-fotos" accept="image/*" multiple hidden></label></div>
    <form class="cat-nombre" id="cat-nombre"><input id="cat-nombre-texto" type="text" maxlength="40" placeholder="${`O escribí el nombre del ${P.uno}`}" autocomplete="off" enterkeyhint="done"><button class="boton gris" type="submit">+ Agregar</button></form>
  </div>
  <p class="cat-agregar-nota">${esc(estiloGrilla().subir)}</p>${s.aviso ? `<p class="ronda-nota rojo">${esc(s.aviso)}</p>` : ''}${avisoTaller ? `<p class="ronda-nota">${esc(avisoTaller)}</p>` : ''}
  <div class="fila-archivos">${fotos.size ? `<button class="boton gris" type="button" id="cat-compartir-fotos">Compartir ${queFotos()}</button>` : ''}<label class="boton gris">Recibir ${queFotos()}<input id="cat-recibir-fotos" type="file" accept=".json,application/json" hidden></label></div>
  <p class="ronda-nota fila-archivos-nota" id="cat-fotos-nota" role="status" hidden></p>`),
    tituloDeLaLista: 'Las gráficas',
    losDeLaLista: () => (opciones()),
    htmlQuitar: (n) => (`<span class="cat-borrar" data-borrar-foto="${esc(n)}" role="button" aria-label="Borrar a ${esc(nombreDe(n))}" title="Borrar">×</span>`),
    htmlLapiz: (n) => (''),
    htmlSinFoto: (n) => (`<br><i>${fotos.get(n)?.sinFoto ? 'sin gráfica' : ''}${s.botones === 'respondio' ? `${fotos.get(n)?.foto2 ? `${fotos.get(n)?.sinFoto ? ' · ' : ''}con el jugador${(() => {
                const mas = ['foto3', 'foto4', 'foto5'].filter((q) => fotos.get(n)?.[q]).length;
                return mas ? ` y ${mas} más` : '';
            })()}` : ''}` : `${fotos.get(n)?.sinFoto ? ' · ' : ''}${fotos.get(n)?.foto2 ? 'con la del SÍ' : 'sin la del SÍ'}`}</i>`),
    htmlFigura: (n) => (`<img src="${src(n)}" alt="" loading="lazy">`),
    tituloDelFormato: (palabras) => (`Grilla · ${estiloGrilla().nombre}`),
    rotuloDelPropioEnElOrden: 'Equipo del hincha',
    nombreDelPropio: () => (lindo(s.propio)),
    htmlResumen: (P) => (`<b>${s.juego.length}</b> ${s.juego.length === 1 ? (P.elegidos ? P.uno : `${P.uno} elegido`) : P.elegidos ?? `${P.varios} elegidos`}`),
    nombresEscritos: (nombre) => (nombre ? [nombre] : []),
    conEstilosDeBarra: false,
    nombreDeJuego: 'grilla',
    tituloDeRonda: () => (s.titulo || ''),
    coloresDeRonda: () => (GR.coloresDe({ botones: s.botones })),
    palabrasDeRonda: () => (GR.botonesDe({ botones: s.botones })),
    botonesDeRonda: () => (s.botones),
    extraDeRonda: () => (undefined),
    lugarDeRonda: () => (s.titulo || 'Grilla'),
    tituloYBotonesDeRonda: () => ({ titulo: s.titulo || '', botones: s.botones }),
    extraYPalabrasDeRonda: () => ({}),
    marcaLosDeArriba: false,
    colorDeBoton: (k) => (GR.coloresDe({ botones: s.botones })[k] ?? '#888'),
    htmlAhoraVa: (k, n, r) => (k < n
            ? `<img src="${r.items[k].src}" alt=""><span><small>${k + 1} DE ${n} · AHORA VA</small><b>${esc(r.items[k].nombre)}</b><small class="cat-cuando">${(Number.isFinite(v.aparece[k]) ? `Crece en ${tcCorto(v.aparece[k])}` : k === 0 ? 'Crece solo, 1 s antes de la respuesta (con APARECE lo corrés)' : 'Crece solo, apenas vuelve el anterior (con APARECE lo corrés)')}</small></span>`
            : `<span><small>LISTO</small><b>Los ${n} ubicados</b></span>`),
    comoQuedaElPrimero: (r) => ('después crece el primero'),
    sinPresentacionEs: 'la grilla está desde el principio y el primero crece cuando lo preguntan',
};
const EN_ESCALA = {
    palabrasDeBotones: () => (ES.palabrasDe({ tipo: s.tipo })),
    propio: () => (s.propio ? { nombre: lindo(s.propio), src: srcDe(s.carpeta, s.propio) } : null),
    placaDeCadaUna: false,
    tonosPorDefecto: () => (null),
    tonosDeLaGrafica: false,
    extraDeLaBarra: () => ({ propio: propioDe(), ...(tonosAhora() ? { tonos: { ...tonosAhora() } } : {}), ...({}) }),
    prefijoDeFotos: () => ('lic:'),
    nombreDeLasFotos: 'gráficas',
    datosDeLaSubida: (n) => ({}),
    variasGraficas: false,
    seArman: false,
    conCatalogo: false,
    losQueHay: () => (ESCUDOS_PF[s.carpeta] ?? []),
    imagenDe: (n) => (srcDe(s.carpeta, n)),
    nombreDeUno: (n) => (lindo(n)),
    comoSeDice: () => (s.tipo === 'selecciones'
      ? { uno: 'selección elegida', varios: 'selecciones', cosas: 'escudos', el: 'la primera selección', elegidos: 'selecciones elegidas' }
      : { uno: 'club', varios: 'clubes', cosas: 'escudos', el: 'el primer club' }),
    graficasRecortadas: false,
    cambiaLaDeAntes: false,
    loQueSeGuardaDeLaBarra: (antes, suyo) => ({ ...antes, estilo: 'escudos', tipo: s.tipo, carpeta: s.carpeta, pais: s.pais, ...suyo }),
    escalonesPrimero: false,
    dondeYQueSeGuarda: () => ([CLAVE_ESCALA, loDeEscala()]),
    deJugadores: false,
    propioEsUnaSubida: false,
    conSubidas: false,
    laQueYaEstaba: (base) => ([...fotos.entries()].find(([, f]) => sinTildes(f.nombre ?? '') === sinTildes(base))),
    lugaresDeLaPipeta: () => ([['barra', 'Barra'], ['circulo', 'Círculo']]),
    tonosDeLaPipeta: () => (ES.tonosDe({ pais: s.pais, tonos: tonosAhora() })),
    conPropio: true,
    rotuloDelPropio: 'El equipo del hincha',
    notaDelPropio: 'El que va en el círculo de la barra. Los rivales salen de la misma carpeta.',
    htmlDelPropio: (elegir, vista, tipo, carpeta) => (`<div class="cat-propio-caja con-campos">${vista}<div class="cat-opciones">${tipo}${carpeta}<label class="cat-campo"><span>Equipo del hincha</span>${elegir}</label></div></div>`),
    eligeTipoYCarpeta: false,
    conTituloDelVideo: false,
    conPlacaDePais: true,
    conColoresDeEscalones: false,
    conColoresDeBarra: true,
    deDondeSalenLosTonos: 'placa',
    deDondeSalenLosTonosCorto: 'placa',
    tituloDeAjustes: 'Los colores',
    notaDelFormato: () => ('MÁS GRANDE / IGUAL / MÁS CHICO, con los escudos de PF.'),
    notaDelOrden: () => (`Tocalos en el orden en que se los preguntás: el 1 es el primero que aparece. Tocando uno elegido, sale.`),
    htmlAgregar: (P, fino) => (''),
    tituloDeLaLista: 'Los rivales',
    losDeLaLista: () => (opciones().filter((n) => n !== s.propio)),
    htmlQuitar: (n) => (''),
    htmlLapiz: (n) => (''),
    htmlSinFoto: (n) => (''),
    htmlFigura: (n) => (`<img src="${src(n)}" alt="" loading="lazy">`),
    tituloDelFormato: (palabras) => ('Más grande o más chico'),
    rotuloDelPropioEnElOrden: 'Equipo del hincha',
    nombreDelPropio: () => (lindo(s.propio)),
    htmlResumen: (P) => (`<b>${s.juego.length}</b> ${s.juego.length === 1 ? (P.elegidos ? P.uno : `${P.uno} elegido`) : P.elegidos ?? `${P.varios} elegidos`}`),
    nombresEscritos: (nombre) => (nombre ? [nombre] : []),
    conEstilosDeBarra: true,
    nombreDeJuego: 'escala',
    tituloDeRonda: () => (undefined),
    coloresDeRonda: () => (ES.coloresDe({ pais: s.pais, tonos: tonosAhora() })),
    palabrasDeRonda: () => (palabrasJuego()),
    botonesDeRonda: () => (undefined),
    extraDeRonda: () => (extraEscala()),
    lugarDeRonda: () => (propioDe()?.nombre ?? s.carpeta),
    tituloYBotonesDeRonda: () => ({}),
    extraYPalabrasDeRonda: () => ({ ...extraEscala(), palabras: palabrasJuego() }),
    marcaLosDeArriba: false,
    colorDeBoton: (k) => (sinBlanco(ES.coloresDe({ pais: s.pais, tonos: tonosAhora() })[k] ?? '#888')),
    htmlAhoraVa: (k, n, r) => (k < n
            ? `<img src="${r.items[k].src}" alt=""><span><small>${k + 1} DE ${n} · AHORA VA</small><b>${esc(r.items[k].nombre)}</b><small class="cat-cuando">${(k === 0
                ? (v.desde == null ? 'Aparece al final de la presentación (con APARECE la corrés)' : `Aparece al final de la presentación, en ${tcCorto(M().tiempos(r).entra[0])}`)
                : Number.isFinite(v.aparece[k]) ? `Aparece en ${tcCorto(v.aparece[k])}` : 'Aparece solo, medio segundo después de la respuesta anterior')}</small></span>`
            : `<span><small>LISTO</small><b>Los ${n} ubicados</b></span>`),
    comoQuedaElPrimero: (r) => (`${r.items[0]?.nombre ?? 'el primer club'} queda en el centro`),
    sinPresentacionEs: 'el primero aparece solo, sin que pase nadie antes',
};
const EN_MEJOR = {
    palabrasDeBotones: () => (PALABRAS_MEJOR),
    propio: () => (fotos.get(s.propio) ? { nombre: fotos.get(s.propio).nombre, src: fotos.get(s.propio).foto, ...suPlaca(s.propio) } : null),
    placaDeCadaUna: true,
    tonosPorDefecto: () => (s.tonosAuto ?? { barra: '#111111', circulo: '#FFFFFF' }),
    tonosDeLaGrafica: true,
    extraDeLaBarra: () => ({ propio: propioDe(), ...(tonosAhora() ? { tonos: { ...tonosAhora() } } : {}), ...({ estilo: 'mejor' }) }),
    prefijoDeFotos: () => ('escala:'),
    nombreDeLasFotos: 'gráficas',
    datosDeLaSubida: (n) => ({ clave: n, ...(fotos.get(n)?.sinFoto ? { sinFoto: true } : {}), ...suPlaca(n) }),
    variasGraficas: false,
    seArman: true,
    conCatalogo: false,
    losQueHay: () => ([...fotos.keys()]),
    imagenDe: (n) => (fotos.get(n)?.foto ?? ''),
    nombreDeUno: (n) => (fotos.get(n)?.nombre ?? 'Jugador'),
    comoSeDice: () => ({ uno: 'rival', varios: 'rivales', cosas: 'gráficas', el: 'el primer rival' }),
    graficasRecortadas: true,
    cambiaLaDeAntes: false,
    loQueSeGuardaDeLaBarra: (antes, suyo) => ({ ...antes, estilo: s.estilo, [s.estilo]: { ...suyo, titulo: s.titulo ?? '' } }),
    escalonesPrimero: false,
    dondeYQueSeGuarda: () => ([CLAVE_ESCALA, loDeEscala()]),
    deJugadores: false,
    propioEsUnaSubida: true,
    conSubidas: true,
    laQueYaEstaba: (base) => ([...fotos.entries()].find(([, f]) => sinTildes(f.nombre ?? '') === sinTildes(base))),
    lugaresDeLaPipeta: () => ([['barra', 'Barra'], ['circulo', 'Círculo']]),
    tonosDeLaPipeta: () => (ES.tonosDe({ pais: s.pais, tonos: tonosAhora() })),
    conPropio: true,
    rotuloDelPropio: 'La gráfica del medio',
    notaDelPropio: 'La que va en el medio de la barra: «¿Independiente 2002 es mejor o peor que…?».',
    htmlDelPropio: (elegir, vista, tipo, carpeta) => (`<div class="cat-propio-caja"><span class="cat-propio-vista${s.propio ? '' : ' vacia'}">${s.propio ? pantalla.figura(s.propio) : 'FOTO'}</span><span class="cat-propio-datos">${s.propio ? `<label class="cat-campo"><span>Nombre</span><input id="cat-propio-nombre" type="text" maxlength="30" value="${esc(nombreDe(s.propio))}" autocomplete="off" enterkeyhint="done"></label><label class="ag-tilde"><input type="checkbox" data-con-nombre="${esc(s.propio)}"${fotos.get(s.propio)?.placa ? ' checked' : ''}> Con el nombre abajo</label>` : '<b>Todavía no está</b>'}<span class="cat-propio-botones">${s.propio ? `<a class="boton" href="${armarOtra(s.propio)}">Ajustarla</a><a class="boton gris" href="${rutaDeGrafica('centro')}">Armar otra</a>` : `<a class="boton" href="${rutaDeGrafica('centro')}">Armar la gráfica</a>`}</span></span>${opciones().length > (s.propio ? 1 : 0) ? `<span class="cat-propio-otra">${elegir.replace('una de las que subiste', 'una de las que ya están')}</span>` : ''}</div>`),
    eligeTipoYCarpeta: false,
    conTituloDelVideo: false,
    conPlacaDePais: false,
    conColoresDeEscalones: false,
    conColoresDeBarra: true,
    deDondeSalenLosTonos: 'gráfica del medio',
    deDondeSalenLosTonosCorto: 'gráfica',
    tituloDeAjustes: 'Los colores',
    notaDelFormato: () => ('MEJOR / IGUAL / PEOR.'),
    notaDelOrden: () => (`Tocalos en el orden en que se los preguntás: el 1 es el primero que aparece. Tocando uno elegido, sale.`),
    htmlAgregar: (P, fino) => (`${`<a class="boton cat-armar" href="${rutaDeGrafica('nueva')}">+ Armar una gráfica</a>`}<div class="cat-agregar">
    <div class="cat-subir"><label class="boton gris">+ Subir varias<input type="file" id="cat-fotos" accept="image/*" multiple hidden></label></div>
    <form class="cat-nombre" id="cat-nombre"><input id="cat-nombre-texto" type="text" maxlength="40" placeholder="${`O escribí el nombre del ${P.uno}`}" autocomplete="off" enterkeyhint="done"><button class="boton gris" type="submit">+ Agregar</button></form>
  </div>
  <p class="cat-agregar-nota">También podés subir varias fotos juntas o escribir solo los nombres («Boca 2000»): cada una se arma sola, con los colores del equipo. Con el lápiz las ajustás. Un PNG ya hecho entra como está.</p>${s.aviso ? `<p class="ronda-nota rojo">${esc(s.aviso)}</p>` : ''}${avisoTaller ? `<p class="ronda-nota">${esc(avisoTaller)}</p>` : ''}
  <div class="fila-archivos">${fotos.size ? `<button class="boton gris" type="button" id="cat-compartir-fotos">Compartir ${queFotos()}</button>` : ''}<label class="boton gris">Recibir ${queFotos()}<input id="cat-recibir-fotos" type="file" accept=".json,application/json" hidden></label></div>
  <p class="ronda-nota fila-archivos-nota" id="cat-fotos-nota" role="status" hidden></p>${pantalla.losRivales().length ? `<div class="ag-fila cat-nombres"><span class="ag-de">El nombre abajo de los rivales</span><button type="button" class="chip${pantalla.losRivales().every((n) => fotos.get(n).placa) ? ' activo' : ''}" data-nombres="si">En todos</button><button type="button" class="chip${pantalla.losRivales().some((n) => fotos.get(n).placa) ? '' : ' activo'}" data-nombres="no">En ninguno</button></div>` : ''}`),
    tituloDeLaLista: 'Los rivales',
    losDeLaLista: () => (opciones().filter((n) => n !== s.propio)),
    htmlQuitar: (n) => (`<span class="cat-borrar" data-borrar-foto="${esc(n)}" role="button" aria-label="Borrar a ${esc(nombreDe(n))}" title="Borrar">×</span>`),
    htmlLapiz: (n) => (`<span class="cat-lapiz" data-armar="${esc(n)}" role="button" aria-label="Ajustar ${esc(nombreDe(n))}" title="Ajustar">${LAPIZ}</span>`),
    htmlSinFoto: (n) => (fotos.get(n)?.sinFoto ? '<br><i>sin foto</i>' : ''),
    htmlFigura: (n) => (pantalla.figura(n)),
    tituloDelFormato: (palabras) => ('Mejor o peor'),
    rotuloDelPropioEnElOrden: 'En el medio',
    nombreDelPropio: () => (nombreDe(s.propio)),
    htmlResumen: (P) => (`<b>${s.juego.length}</b> ${s.juego.length === 1 ? (P.elegidos ? P.uno : `${P.uno} elegido`) : P.elegidos ?? `${P.varios} elegidos`}`),
    nombresEscritos: (nombre) => (nombre ? [nombre] : []),
    conEstilosDeBarra: true,
    nombreDeJuego: 'escala',
    tituloDeRonda: () => (undefined),
    coloresDeRonda: () => (ES.coloresDe({ pais: s.pais, tonos: tonosAhora() })),
    palabrasDeRonda: () => (palabrasJuego()),
    botonesDeRonda: () => (undefined),
    extraDeRonda: () => (extraEscala()),
    lugarDeRonda: () => (propioDe()?.nombre ?? s.carpeta),
    tituloYBotonesDeRonda: () => ({}),
    extraYPalabrasDeRonda: () => ({ ...extraEscala(), palabras: palabrasJuego() }),
    marcaLosDeArriba: false,
    colorDeBoton: (k) => (sinBlanco(ES.coloresDe({ pais: s.pais, tonos: tonosAhora() })[k] ?? '#888')),
    htmlAhoraVa: (k, n, r) => (k < n
            ? `<img src="${r.items[k].src}" alt=""><span><small>${k + 1} DE ${n} · AHORA VA</small><b>${esc(r.items[k].nombre)}</b><small class="cat-cuando">${(k === 0
                ? (v.desde == null ? 'Aparece al final de la presentación (con APARECE la corrés)' : `Aparece al final de la presentación, en ${tcCorto(M().tiempos(r).entra[0])}`)
                : Number.isFinite(v.aparece[k]) ? `Aparece en ${tcCorto(v.aparece[k])}` : 'Aparece solo, medio segundo después de la respuesta anterior')}</small></span>`
            : `<span><small>LISTO</small><b>Los ${n} ubicados</b></span>`),
    comoQuedaElPrimero: (r) => (`${r.items[0]?.nombre ?? 'el primer club'} queda en el centro`),
    sinPresentacionEs: 'el primero aparece solo, sin que pase nadie antes',
};
const EN_PIRAMIDE = {
    palabrasDeBotones: () => (PI.palabrasDe({})),
    propio: () => (fotos.get(s.propio) ? { nombre: fotos.get(s.propio).nombre, src: fotos.get(s.propio).foto, ...suPlaca(s.propio) } : null),
    placaDeCadaUna: false,
    tonosPorDefecto: () => (null),
    tonosDeLaGrafica: false,
    extraDeLaBarra: () => ({ propio: propioDe(), estilo: 'piramide', ...(s.tonos ? { tonos: PI.tonosDe({ tonos: s.tonos }) } : {}) }),
    prefijoDeFotos: () => ('piramide:'),
    nombreDeLasFotos: 'gráficas',
    datosDeLaSubida: (n) => ({ clave: n, ...(fotos.get(n)?.sinFoto ? { sinFoto: true } : {}), ...suPlaca(n) }),
    variasGraficas: false,
    seArman: false,
    conCatalogo: false,
    losQueHay: () => ([...fotos.keys()]),
    imagenDe: (n) => (fotos.get(n)?.foto ?? ''),
    nombreDeUno: (n) => (fotos.get(n)?.nombre ?? 'Jugador'),
    comoSeDice: () => ({ uno: 'escalón', varios: 'escalones', cosas: 'gráficas', el: 'el primer escalón' }),
    graficasRecortadas: true,
    cambiaLaDeAntes: false,
    loQueSeGuardaDeLaBarra: (antes, suyo) => ({ ...antes, estilo: s.estilo, [s.estilo]: { ...suyo, titulo: s.titulo ?? '' } }),
    escalonesPrimero: true,
    dondeYQueSeGuarda: () => ([CLAVE_ESCALA, loDeEscala()]),
    deJugadores: false,
    propioEsUnaSubida: true,
    conSubidas: true,
    laQueYaEstaba: (base) => ([...fotos.entries()].find(([, f]) => sinTildes(f.nombre ?? '') === sinTildes(base))),
    lugaresDeLaPipeta: () => ([['si', 'SÍ'], ['no', 'NO'], ['base', 'Sin contestar']]),
    tonosDeLaPipeta: () => (PI.tonosDe({ tonos: s.tonos })),
    conPropio: true,
    rotuloDelPropio: 'El jugador',
    notaDelPropio: 'El que sube por la pirámide: «¿Neymar entra en el top…?». Su PNG sin fondo.',
    htmlDelPropio: (elegir, vista, tipo, carpeta) => (`<div class="cat-propio-caja">${vista}<span class="cat-propio-datos"><b>${s.propio ? esc(nombreDe(s.propio)) : 'Todavía no está'}</b><label class="boton${s.propio ? ' gris' : ''}">${s.propio ? 'Cambiar el PNG' : '+ Subir su PNG'}<input type="file" id="cat-propio-subir" accept="image/*" hidden></label></span>${opciones().length ? `<span class="cat-propio-otra">${elegir}</span>` : ''}</div>`),
    eligeTipoYCarpeta: false,
    conTituloDelVideo: false,
    conPlacaDePais: false,
    conColoresDeEscalones: true,
    conColoresDeBarra: true,
    deDondeSalenLosTonos: 'placa',
    deDondeSalenLosTonosCorto: 'placa',
    tituloDeAjustes: 'Los colores',
    notaDelFormato: () => ('SÍ / NO: cada SÍ llena su escalón y el jugador sube; el NO lo llena de rojo.'),
    notaDelOrden: () => ('Escribí los escalones en el orden en que los pregunta (varios juntos: 100, 75, 50, 25). Si al final nombra a los de arriba (el top 3), subí sus gráficas y tocalas en el orden en que los nombra; si no, nada.'),
    htmlAgregar: (P, fino) => (`<div class="cat-agregar">
    <div class="cat-subir"><label class="boton gris">+ Subir los de arriba<input type="file" id="cat-fotos" accept="image/*" multiple hidden></label></div>
    <form class="cat-nombre" id="cat-nombre"><input id="cat-nombre-texto" type="text" maxlength="80" placeholder="100, 75, 50, 25…" autocomplete="off" enterkeyhint="done"><button class="boton gris" type="submit">+ Agregar</button></form>
  </div>
  <p class="cat-agregar-nota">Los de arriba, en PNG sin fondo (Pelé.png): el nombre sale del nombre del archivo.</p>${s.aviso ? `<p class="ronda-nota rojo">${esc(s.aviso)}</p>` : ''}${avisoTaller ? `<p class="ronda-nota">${esc(avisoTaller)}</p>` : ''}
  <div class="fila-archivos">${fotos.size ? `<button class="boton gris" type="button" id="cat-compartir-fotos">Compartir ${queFotos()}</button>` : ''}<label class="boton gris">Recibir ${queFotos()}<input id="cat-recibir-fotos" type="file" accept=".json,application/json" hidden></label></div>
  <p class="ronda-nota fila-archivos-nota" id="cat-fotos-nota" role="status" hidden></p>`),
    tituloDeLaLista: 'Los escalones y los de arriba',
    losDeLaLista: () => (opciones().filter((n) => n !== s.propio)),
    htmlQuitar: (n) => (`<span class="cat-borrar" data-borrar-foto="${esc(n)}" role="button" aria-label="Borrar a ${esc(nombreDe(n))}" title="Borrar">×</span>`),
    htmlLapiz: (n) => (''),
    htmlSinFoto: (n) => (''),
    htmlFigura: (n) => (`<img src="${src(n)}" alt="" loading="lazy">`),
    tituloDelFormato: (palabras) => ('Pirámide'),
    rotuloDelPropioEnElOrden: 'El jugador',
    nombreDelPropio: () => (nombreDe(s.propio)),
    htmlResumen: (P) => ((() => {
        const n = s.juego.filter((k) => PI.esEscalon({ nombre: nombreDe(k) })).length, arriba = s.juego.length - n;
        return `<b>${n}</b> ${n === 1 ? 'escalón' : 'escalones'}${arriba ? ` y <b>${arriba}</b> arriba` : ''}`;
    })()),
    nombresEscritos: (nombre) => (nombre.split(/[,;]+/).map((x) => x.trim()).filter(Boolean)),
    conEstilosDeBarra: true,
    nombreDeJuego: 'piramide',
    tituloDeRonda: () => (undefined),
    coloresDeRonda: () => (PI.coloresDe({ tonos: s.tonos })),
    palabrasDeRonda: () => (palabrasJuego()),
    botonesDeRonda: () => (undefined),
    extraDeRonda: () => (extraEscala()),
    lugarDeRonda: () => (propioDe()?.nombre ?? s.carpeta),
    tituloYBotonesDeRonda: () => ({}),
    extraYPalabrasDeRonda: () => ({ ...extraEscala(), palabras: palabrasJuego() }),
    marcaLosDeArriba: true,
    colorDeBoton: (k) => (PI.coloresDe({ tonos: s.tonos })[k] ?? '#888'),
    htmlAhoraVa: (k, n, r) => (k < n
                ? `${PI.esEscalon(r.items[k]) ? '' : `<img src="${r.items[k].src}" alt="">`}<span><small>${k + 1} DE ${n} · AHORA VA</small><b>${PI.esEscalon(r.items[k]) ? `Top ${esc(PI.numeroDe(r.items[k]))}` : esc(r.items[k].nombre)}</b><small class="cat-cuando">${PI.esEscalon(r.items[k]) ? 'Su escalón titila solo. Cuando contesta: SÍ (1) o NO (2).' : 'Uno de arriba: cuando lo nombra, APARECE ARRIBA (1).'}</small></span>`
                : `<span><small>LISTO</small><b>Los ${n} ubicados</b><small class="cat-cuando">Si nombra a los de arriba, sumalos con «+ Sumar uno de arriba».</small></span>`),
    comoQuedaElPrimero: (r) => (`${r.items[0]?.nombre ?? 'el primer club'} queda en el centro`),
    sinPresentacionEs: 'el primero aparece solo, sin que pase nadie antes',
};
Object.assign(MOTOR_CATEGORIAS, EN_CLUBES);
const MOTOR_JUGADORES = Object.assign(Object.create(MOTOR_CATEGORIAS), EN_JUGADORES); // Leyenda, Ídolo, Crack: el motor de Grande, Mediano, Chico, con lo suyo
Object.assign(MOTOR_GRILLA, EN_GRILLA);
Object.assign(MOTOR_ESCALA, EN_ESCALA);
const MOTOR_MEJOR = Object.assign(Object.create(MOTOR_ESCALA), EN_MEJOR); // «Mejor o peor»: el motor de «Más grande o más chico», con lo suyo
Object.assign(MOTOR_PIRAMIDE, EN_PIRAMIDE);
// Para una ronda ya guardada (motorDeRonda): las gráficas de más de cada uno y lo que le llega del paso 1 (el título, la placa, los
// colores), si la ronda es de lo mismo que está armado ahí.
Object.assign(MOTOR_CATEGORIAS, {
    masGraficas: () => ({}),
    delPaso1(r, cambios, { porEscudo }) {
        const e = leer(CLAVE);
        if (e.tipo === r.tipo && mismosDelPaso1(r, e, porEscudo(e))) cambios.pais = e.pais;
    }
});
Object.assign(MOTOR_JUGADORES, {
    delPaso1(r, cambios, { porClave }) {
        const e = leer(CLAVE);
        if (e.tipo === r.tipo && mismosDelPaso1(r, e, porClave)) cambios.pais = e.pais;
    }
});
Object.assign(MOTOR_GRILLA, {
    masGraficas: (f) => Object.fromEntries([2, 3, 4, 5].filter((n) => f[`foto${n}`]).map((n) => [`src${n}`, f[`foto${n}`]])),
    delPaso1(r, cambios, { porClave }) {
        const estilo = Object.keys(ESTILOS_GRILLA).find((k) => r.items.some((it) => it.clave?.startsWith(ESTILOS_GRILLA[k].prefijo)));
        const e = estilo ? leerGrilla(estilo) : null;
        if (e && mismosDelPaso1(r, e, porClave)) cambios.titulo = e.titulo;
    }
});
Object.assign(MOTOR_ESCALA, {
    masGraficas: () => ({}),
    delPaso1(r, cambios, { porEscudo }) {
        const e = leerEscala('escudos');
        if (mismosDelPaso1(r, e, porEscudo(e))) Object.assign(cambios, { pais: e.pais, tonos: e.tonos ?? undefined });
    }
});
Object.assign(MOTOR_MEJOR, {
    async delPaso1(r, cambios, { porClave }) {
        const e = leerEscala('mejor');
        const src = (cambios.propio ?? r.propio)?.src;
        if (mismosDelPaso1(r, e, porClave)) cambios.tonos = e.tonos ?? (src ? await tonosDeImagen(src) : null) ?? { barra: '#111111', circulo: '#FFFFFF' };
    }
});
Object.assign(MOTOR_PIRAMIDE, {
    masGraficas: () => ({}),
    delPaso1(r, cambios, { porClave }) {
        const e = leerEscala('piramide');
        if (mismosDelPaso1(r, e, porClave)) cambios.tonos = e.tonos ? PI.tonosDe({ tonos: e.tonos }) : undefined;
    }
});
// En la cancha (js/categorias-cancha.js): lo que la ronda lleva de más, cuáles entran, lo más temprano que puede ir cada respuesta y el
// título de arriba. Lo que un formato no dice es como en Grande, Mediano, Chico (está en la cancha).
MOTOR_GRILLA.enLaCancha = {
    camposDeRonda: (base) => ({ titulo: base.titulo ?? '', botones: base.botones ?? 'sino' }),
    items: (items) => [...items], // la grilla, entera
    minimo: GR.minimoRespuesta,
    titulo: (base) => base.titulo || 'Grilla de gráficas',
    conLugar: false
};
MOTOR_ESCALA.enLaCancha = { titulo: () => 'Más grande o más chico' };
MOTOR_PIRAMIDE.enLaCancha = {
    items: (items, n) => items.filter((it, k) => k < n || PI.esEscalon(it)), // con todos sus escalones (y los de arriba que se tocaron)
    minimo: PI.minimoRespuesta,
    titulo: () => 'Pirámide'
};
// El motor de una ronda ya guardada, por su juego y su estilo.
const motorDeRonda = (r) => (r.juego === 'categorias' ? (r.tipo === 'jugadores' ? MOTOR_JUGADORES : MOTOR_CATEGORIAS)
    : r.juego === 'grilla' ? MOTOR_GRILLA
    : r.juego === 'piramide' ? MOTOR_PIRAMIDE
    : r.estilo === 'mejor' ? MOTOR_MEJOR : MOTOR_ESCALA);
// Lo que solo tiene un formato en las pantallas (un botón, una tecla, una sección, una marca de más): las pantallas lo piden siempre, y
// el que no tiene nada propio contesta esto. Lo de la grilla está en js/categorias-grilla.js y lo de la pirámide, en js/categorias-piramide.js.
const NADA_PROPIO = {
    htmlSecciones: null, // (palabras, colorDe) → sus secciones en la pantalla del video, si no son las de siempre
    htmlBotonesDeMas: () => '', // los botones de más al marcar
    pasoDeGuardar: 3, // el número del paso «Guardá y armá el video»
    marcasDeMas: () => [], // (r) → sus marcas de más en la línea de tiempo
    moverMarcaDeMas: () => false, // (r, que, t) → si movió una de esas
    enchufarLoSuyo: () => {}, // los controles propios de la pantalla del video
    enchufarColores: () => {}, // (repintar) los colores propios del paso 1
    pintarLoSuyo: () => {}, // lo propio, cada vez que se pintan las marcas
    teclaPropia: () => false, // (tecla) → si era suya
    accionPropia: () => false, // (accion, e) → si el toque era de un botón suyo
    deshacerPrimero: () => false, // lo que deshace antes que nada
    deshacerEnLaUltima: () => false, // (a) → si deshizo algo de más de la última respuesta
    enLaPrimera: (a) => a, // lo que le suma a la primera respuesta de la ronda
    deMasEnRonda: () => ({}), // lo que le suma a la ronda
    ordenar: (juego) => juego, // el orden de los elegidos al guardar
    conTerceras: () => false, // si hay gráficas de jugadores de más
    cambiarEstilo: () => false // (estilo, repintar) → si era un estilo suyo y lo cambió
};
Object.assign(MOTOR_CATEGORIAS, NADA_PROPIO);
Object.assign(MOTOR_GRILLA, NADA_PROPIO, LO_DE_LA_GRILLA);
Object.assign(MOTOR_ESCALA, NADA_PROPIO, {
    // Los colores de la barra, a mano.
    enchufarColores(repintar) {
        for (const cual of ['barra', 'circulo']) {
            const campo = document.getElementById(`cat-tono-${cual}`);
            if (campo) campo.onchange = (e) => {
                const t = ES.tonosDe({ pais: s.pais, tonos: tonosAhora() });
                t[cual] = e.target.value.toUpperCase();
                s.tonos = t;
                repintar();
            };
        }
    }
});
Object.assign(MOTOR_PIRAMIDE, NADA_PROPIO, LO_DE_LA_PIRAMIDE);
// El motor del formato que está abierto. Con motorDeRonda, son los dos únicos lugares que miran cuál es.
export const M = () => (esGrilla() ? MOTOR_GRILLA : esPiramide() ? MOTOR_PIRAMIDE : esMejor() ? MOTOR_MEJOR : esEscala() ? MOTOR_ESCALA : esJugadores() ? MOTOR_JUGADORES : MOTOR_CATEGORIAS);

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./categorias-base.js).
Object.assign(pantalla, { motorDeRonda, M });
