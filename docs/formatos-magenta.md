# Formatos con fondo magenta: la base

Los formatos nuevos de PF Cancha (grande-mediano-chico, leyenda-ídolo-crack, más grande o más chico, pelo para rato…)
arman la gráfica que va **encima de la cámara**: piezas sueltas (escudos, caras, placas) sobre un fondo magenta que
CapCut saca con «Eliminar fondo → Clave cromática». Esto es lo que vale para todos. Lo decidió PF el 13/12/2026 y está
probado en CapCut (pruebas 1 a 5).

## El video

- **4K vertical: 2160 × 3840, a 60 cuadros por segundo exactos.** Se arma cuadro por cuadro (ver `js/limpio.js`).
  En 1080 quedaba un filo violeta en los bordes al sacar el fondo; en 4K, en la prueba 5, bajó de 19.355 a 29 píxeles.
- **El fondo va en bloques de 2 × 2 píxeles** (PF, 17/12/2026: «se ve mucho mejor»). Cada cuadro se dibuja sin fondo
  y con bordes suaves (`{ recorte: true }` en el `dibujar` de cada formato) y `conFondoEnBloques` (`js/motor-magenta.js`)
  deja cada bloque de 2 × 2 del 4K entero gráfica o entero fondo: el MP4 guarda el color de a bloques de 2 × 2, así que
  nunca mezcla la gráfica con el fondo. Simulando la clave sobre la prueba de la pirámide, los píxeles rosados bajaron
  un 79 % en una imagen y un 75 % en el video comprimido. Los bloques de 4 × 4 de más abajo quedan solo para la vista
  previa sobre el magenta.
- **Si el equipo no puede armar en 4K, avisa.** Nunca baja solo a 1080 ni a tiempo real: ofrece armar en 1080 solo si
  se lo pide. Puede convenir liberar espacio o pasar a la compu y armarlo en 4K.
- **Fondo magenta puro, `#FF00FF`.** Medido sobre los 462 escudos: es el color que menos aparece (1 escudo con
  tolerancia ajustada, 12 con tolerancia amplia; el verde, 59, y además borraría el verde de cancha). Pero si la
  gráfica de una ronda tiene más rosa o violeta que verde (una camiseta rosa, un escudo violeta), el video sale con
  fondo **verde, `#00FF00`**, para que la clave no se coma esa parte (`elegirFondo`, PF, 17/12/2026). Mira 16 cuadros
  del video; el archivo termina en `-verde` y la pantalla lo avisa.
- **En CapCut, intensidad 25, sombra 0 y borde difuminado entre 0 y 5** (PF, 17/12/2026). Subirla mucho borra fucsias y
  violetas de algunos escudos (Deportes Concepción, St. Louis City, Salzburgo) y el borde de las líneas blancas finas.
- **Todo se piensa en 1080 × 1920** (las medidas de abajo) y se dibuja al doble.

## La placa (grande-mediano-chico y parecidos)

- Tres franjas de lado a lado de la placa (900 × 750, en x 90, y 880), con los colores de la bandera del país:
  si tiene tres colores, en orden; si tiene dos, alternados (Argentina: celeste, blanco, celeste). Algunos países
  llevan su placa hecha a mano (por ejemplo Japón: todo blanco con el círculo rojo y líneas negras entre franjas).
- **Las banderas que no son de franjas acostadas van como son** (PF, 14/12/2026): Francia, Italia, México, Perú y
  Portugal con sus franjas paradas (Portugal, verde 2/5 y rojo 3/5), Brasil con el rombo amarillo y el círculo azul,
  Inglaterra con la cruz roja. Las tres filas se separan con líneas negras, como Japón. En las de franjas paradas, cada
  pedazo de la palabra va tono sobre tono con la franja que tiene atrás (en negro al 26 % se leía poco, sobre todo en
  el verde y el rojo); en Brasil e Inglaterra, en negro al 26 %. Los colores de la bandera siguen siendo los de los
  botones de cada categoría.
- **No hace falta que sea la bandera tal cual** (PF): se toman en cuenta sus colores, y algunas van de un solo color con
  líneas blancas entre las filas, como las hacía Punto Fútbol: Uruguay toda celeste y «Brasil (amarillo)» toda
  amarilla (Brasil, a secas, es la bandera). Con un solo color, los botones de cada categoría llevan los colores de la
  bandera (`botones`). Las selecciones mezcladas: «Selecciones», verde, amarillo y rojo, como en los videos de
  selecciones.
- **Tipografía: Alfa Slab One** (`fonts/alfa-slab-one.woff2`, licencia OFL en `fonts/OFL-AlfaSlabOne.txt`), centrada a lo alto y a lo ancho en su
  franja (a lo alto, por la altura de las mayúsculas).
- **Color de la palabra:** tono sobre tono (el color de la franja con 32 % de blanco). En las franjas claras
  (amarillo, blanco, celeste claro), **negro al 20 %**.
- **Las palabras según el caso:** clubes GRANDE / MEDIANO / CHICO; selecciones GRANDE / MEDIANA / CHICA;
  jugadores LEYENDA / ÍDOLO / CRACK; o las que se escriban.
- **En Leyenda, Ídolo, Crack, las palabras van al 85 %** de la medida de siempre (PF, 14/12/2026: LEYENDA resaltaba
  demasiado; al 75 % ya no se leía bien). `TAM_JUGADORES` en `js/categorias-video.js`; una ronda puede traer otro en `tamPalabras`.

## Los escudos

- **En el centro:** 520 de alto. **En su franja:** hasta el 83 % del alto de la franja, centrados; si llega otro, entra
  a la derecha y se vuelven a centrar; cuantos más hay en la fila, más chicos.
- **El que llega va siempre por encima** de los que ya están.
- **Sombra suave solo sobre la placa** (sobre el magenta sería un halo violeta que CapCut no saca).
- **Afuera de la placa, el borde se acomoda a bloques de 4 × 4 píxeles en el 4K** (2 × 2 en 1080; al exportar CapCut
  en 1080, cada bloque de 4 × 4 queda de 2 × 2, que es como guarda el color el MP4) y se engorda lo que mide un bloque
  con sus propios colores: cada bloque queda todo escudo o todo fondo y no queda filo rosa. Los bordes de la placa
  también caen en bloques enteros. Sobre la placa, el escudo va normal, con bordes suaves. Con bloques de 2 × 2 en el
  4K, en la exportación de CapCut quedaba una raya finita en el borde de arriba de los escudos cuadrados; simulando la
  clave, pasó de 824 a 1 píxel rosa. Se probó además compensar el borde con verde y se descartó (agregaba verde).
- **Transparente**: en la Mac conviene el video sin fondo (PNG en .mov, `js/mov-png.js`), que CapCut de la Mac
  respeta; el magenta queda para el celular. Sin magenta, los escudos van con bordes suaves en todos lados.
- **Tamaño y altura** (`escala`, `posY`): se ajustan en PF Cancha con los números de CapCut, y en CapCut la gráfica va
  en 100 % y 0. Achicada en CapCut, los escudos entran cortados (el borde del video queda adentro de la pantalla).

## Los tiempos (en cuadros del video, 30 o 60 por segundo)

Desde el 23/12/2026 (PF) los cuadros son los del video de la cámara (`js/cuadros.js`): a 60, lo de abajo tal cual; a 30, cada cosa
dura el doble, salvo que no entre antes de la respuesta. Las rondas de antes van a 60.

- **Presentación:** cada escudo entra desde el borde derecho, queda **10 cuadros** quieto en el centro y sale por el
  borde izquierdo; cada movimiento dura **20 cuadros** (curva que arranca suave, acelera y frena). El primero arranca
  quieto en el centro. Uno nuevo cada medio segundo.
- **El último de la presentación es el primero del juego:** entra igual (20 cuadros) y se queda en el centro.
- **Los siguientes del juego entran en 30 cuadros** (medio segundo), con la misma curva, 10 cuadros después de que el
  anterior cayó a su franja.
- **Mientras espera la respuesta:** quieto, siempre del mismo tamaño. Hasta el 14/12/2026 tenía un zoom muy lento
  (de 100 % a 104 %), pero al cortar silencios en CapCut el escudo saltaba de tamaño en cada corte: PF lo sacó.
- **A su franja: 20 cuadros**, arranca rápido y frena; los que ya estaban se corren a la vez.
- La presentación dura lo que tarde el periodista en presentar: arranca en su marca (se ajusta en la onda) y termina
  cuando entra el primero del juego. Los escudos que pasan se eligen.

## Los sonidos

- **Woosh** cada vez que un escudo entra.
- **Pop** cuando el hincha dice la categoría y el escudo va a su franja (la marca de la respuesta).

## La grilla de gráficas (js/grilla-video.js)

- Sin placa: todo va sobre el magenta, así que todo (las gráficas, la X) se dibuja con el borde en bloques de 4 × 4
  (`dibujarSuelto` en `js/motor-magenta.js`). Mientras crece o vuelve, la versión preparada de cada tamaño no se
  guarda (si no, llenaría la memoria).
- Zona de la grilla: 960 × 700, centrada en y 1330. El grande mide de alto lo mismo que la grilla.
- Tiempos: crece en 30 cuadros, vuelve en 27; vuelve 1 s después de la respuesta (menos si el siguiente no llega a
  crecer antes de la suya, nunca menos de 0,25 s); el siguiente crece 0,25 s después de que el anterior llegó a su
  lugar. El primero llega al centro 1 s antes de su respuesta. La presentación termina 0,1 s antes de que crezca el
  primero.
- La X: círculo rojo `#e53935` con borde y cruz blancos, del 62 % del círculo, con un saltito al aparecer.

## Más grande o más chico (js/escala-video.js)

Lo decidió PF el 15/12/2026 sobre los bocetos «regla» (en 804 de ancho; acá, todo por 1,343).

- Arriba, la barra (desde y 1115), con el color del equipo, y adentro el escudo del equipo del hincha en un círculo
  del otro color, que mide de alto lo mismo que la barra y toca sus bordes. Encima, en Anton blanco de 38,
  «MÁS CHICO» a la izquierda y «MÁS GRANDE» a la derecha (en selecciones, MÁS CHICA).
- La pregunta es siempre sobre el equipo del hincha («¿Bolivia es más grande o más chica que Brasil?»). Arranca con 2
  lugares vacíos de cada lado. Cada rival se mete pegado al círculo, debajo de la palabra que dijo el hincha: MÁS
  GRANDE a la derecha, MÁS CHICO a la izquierda. Los iguales, chiquitos (60 % del radio) adentro del círculo, alternando
  derecha e izquierda. Cuando un lado pasa de 2, el círculo se corre.
- Desde el 23/12/2026 (PF) la barra mide 240 de alto desde el arranque y ocupa todo el ancho, en Más grande o más chico y en Mejor o
  peor. Los rivales miden lo más que entre (128 los primeros) y pasan a dos filas cuando así quedan igual o más grandes que en una.
  Solo si quedan de menos de 82, la barra baja de alto, hasta 168. El aire entre filas es de 15 como mínimo. En las puntas se deja lo
  que hace falta para que los escudos de las esquinas queden en la parte recta.
- Nada pasa los bordes de la plantilla de PF: 4,24 % del ancho de cada lado (46 de 1080).
- El rival, de 376, a 48 debajo de la barra (si la barra crece, baja con ella). Entra de derecha a izquierda en 13
  cuadros y frena seco; con la respuesta, en 20 cuadros, se achica y va a su lugar. La presentación pasa por ahí
  mismo. Los tiempos y los límites son los de Grande, Mediano, Chico.
- La barra y las palabras tocan el magenta: sus bordes caen en bloques de 4 × 4, como los escudos.
- Los colores salen de la placa (la barra, el más oscuro; el círculo, el más claro; Bolivia y Brasil, verde y
  amarillo; Argentina, celeste y blanco) y se cambian a mano en el paso 1 o en la ronda (`tonos`).

## Cómo se arma

- **En la cancha (hecho, en `js/categorias-cancha.js`):** APARECE y un botón grande por categoría mientras la cámara
  graba, con el micrófono; la ronda guarda cada respuesta y el audio, para sincronizar en CapCut.
- **Desde un video ya grabado (en la compu; hecho, en `#/categorias`):** se eligen los escudos en orden y los de la
  presentación, se carga el video de la cámara y se marca mirándolo, con la gráfica encima (teclas 1, 2 y 3; P marca
  dónde arranca la presentación). Se guarda solo el audio, desde 6 s antes de la presentación hasta 6 s después de la
  última respuesta. Sale con el mismo audio de la cámara: en CapCut se sincroniza perfecto.
- El video limpio arranca 1 s antes de la presentación, no en el segundo 0 de la grabación.
- La presentación usa los mismos clubes del juego (salvo el primero, que entra último y se queda). Pasan los que
  entren en el tiempo, desde que arranca hasta 1 s antes de la primera respuesta.
- El woosh suena cuando ya se ve un tercio del escudo (8 cuadros después de que arranca a moverse en la presentación,
  12 en el juego), y se corre de a cuadros en la pantalla de marcar.
- Cada escudo aparece cuando el entrevistador lo nombra (tecla A en la pantalla del video; `aparece` en la respuesta).
  Si no se marca, medio segundo después de la respuesta anterior.
- En los dos casos, en la pantalla de marcar se ajustan las respuestas y el comienzo de la presentación, y ARMAR VIDEO
  saca el video magenta en 4K y la pista de efectos.

## Dónde está el código

- `js/motor-magenta.js`: lo común (escudos preparados para el magenta, curvas, tiempos, filas, presentación).
- `js/placas.js`: los colores de cada país y las palabras.
- `js/categorias-video.js`: grande-mediano-chico y los formatos de categorías, dibujados desde una ronda.
- `js/escala-video.js`: «Más grande o más chico».
- `js/categorias.js`: la pantalla «desde el video» (`#/categorias`, `#/grilla` y `#/escala`). `js/escudos-pf.js`: la lista de escudos por
  carpeta, que arma `scripts/preparar-imagenes.py`.
