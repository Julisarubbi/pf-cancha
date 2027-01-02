# PF Cancha

Juegos de MapaFut para grabar en la cancha · Punto Fútbol.

Una web aparte de MapaFut: toma los planteles, los colores y las fotos de MapaFut, pero no usa su base de datos,
ni cuentas, ni Netlify. No manda nada a ningún lado: lo que recuerda queda en ese celular (qué jugadores elegiste,
qué carreras van en la tanda y las rondas guardadas, con lo que escuchó el micrófono, para armar el video limpio).

Está publicada con GitHub Pages en `https://julisarubbi.github.io/pf-cancha/`.

## Índice

**Para usarla**

- [Juegos](#sec-juegos): [Las portadas del menú](#juego-las-portadas-del-menu) · [Las gráficas, nítidas](#juego-las-graficas-nitidas) · [La barra de Mejor o peor y de Más grande o más chico arranca grande](#juego-la-barra-de-mejor-o-peor-y-de-mas-grande-o-mas-chico-a) · [Más grande o más chico: dos detalles](#juego-mas-grande-o-mas-chico-dos-detalles) · [Mejor o peor](#juego-mejor-o-peor) · [Pirámide](#juego-piramide) · [Editar un video](#juego-editar-un-video) · [¿Se va o se queda?](#juego-se-va-o-se-queda) · [Los ajustes de antes de jugar](#juego-los-ajustes-de-antes-de-jugar) · [¿De quién es esta carrera?](#juego-de-quien-es-esta-carrera) · [¿Qué equipo falta?](#juego-que-equipo-falta) · [¿Quién es? Por su carrera](#juego-quien-es-por-su-carrera) · [Adivina la formación](#juego-adivina-la-formacion) · [Arma y comprueba](#juego-arma-y-comprueba) · [Pan y queso](#juego-pan-y-queso) · [11 ideal](#juego-11-ideal) · [¿Quién es más grande?](#juego-quien-es-mas-grande) · [5, 4, 3, 2, 1](#juego-5-4-3-2-1) · [Mano a mano](#juego-mano-a-mano) · [Calificá del 1 al 10](#juego-califica-del-1-al-10) · [Censo de hinchas](#juego-censo-de-hinchas) · [Versus](#juego-versus) · [¿Dónde jugaron juntos?](#juego-donde-jugaron-juntos) · [Los rótulos de los costados](#juego-los-rotulos-de-los-costados) · [En los tres juegos de ediciones](#juego-en-los-tres-juegos-de-ediciones) · [Traer lo que cambió, en todos los juegos](#juego-traer-lo-que-cambio-en-todos-los-juegos) · [Tomar los colores de una bandera o de un club](#juego-tomar-los-colores-de-una-bandera-o-de-un-club) · [El top](#juego-el-top) · [Los últimos 7 campeones](#juego-los-ultimos-7-campeones)
- [Pista de efectos](#sec-pista-de-efectos)
- [Rondas guardadas y video limpio](#sec-rondas-guardadas-y-video-limpio)
- [Con el video de la cámara](#sec-con-el-video-de-la-camara)
- [Cargar video en todos los juegos](#sec-cargar-video-en-todos-los-juegos)
- [Formatos con fondo magenta o transparentes (Grande, Mediano, Chico)](#sec-formatos-con-fondo-magenta-o-transparentes-grande-median)
- [Grilla de gráficas](#sec-grilla-de-graficas)
- [Más grande o más chico](#sec-mas-grande-o-mas-chico)
- [Taller de gráficas](#sec-taller-de-graficas)
- [En la compu](#sec-en-la-compu)

**Lo que la cuida**

- [Batería](#sec-bateria)
- [Sin señal](#sec-sin-senal)
- [Reportar un problema](#sec-reportar-un-problema)
- [Papelera](#sec-papelera)
- [Videos armados](#sec-videos-armados)
- [Deshacer y rehacer](#sec-deshacer-y-rehacer)
- [Compartir y recibir](#sec-compartir-y-recibir)
- [Respaldo](#sec-respaldo)

**Mantener los datos**

- [Actualizar los planteles](#sec-actualizar-los-planteles)
- [Actualizar los tops](#sec-actualizar-los-tops)
- [Actualizar las carreras y los escudos](#sec-actualizar-las-carreras-y-los-escudos)

**Para programar**

- [Pruebas](#sec-pruebas)
- [Cómo está armado](#sec-como-esta-armado): [Un formato es un formato, completo](#armado-un-formato-es-un-formato-completo) · [Los tamaños de pantalla](#armado-los-tamanos-de-pantalla) · [El diseño, parejo](#armado-el-diseno-parejo) · [Lo repetido, una sola vez](#armado-lo-repetido-una-sola-vez) · [Copiar el estilo de otra edición](#armado-copiar-el-estilo-de-otra-edicion) · [Los carteles son los de PF Cancha](#armado-los-carteles-son-los-de-pf-cancha) · [Que todo se lea](#armado-que-todo-se-lea) · [Los colores repetidos, con nombre](#armado-los-colores-repetidos-con-nombre) · [Lo guardado, cuidado por la revisión](#armado-lo-guardado-cuidado-por-la-revision) · [Los respaldos viejos se siguen abriendo](#armado-los-respaldos-viejos-se-siguen-abriendo) · [Sin código suelto](#armado-sin-codigo-suelto) · [Este instructivo, con índice](#armado-este-instructivo-con-indice) · [Los cinco archivos grandes, partidos](#armado-los-cinco-archivos-grandes-partidos)

<a id="sec-juegos"></a>

## Juegos

El inicio (`js/inicio.js`, ordenado de nuevo el 22/12/2026 a pedido de PF) tiene arriba tres puertas: «Editar un video»,
«Rondas guardadas» y «Taller de gráficas». Después, **Lo último que usaste**: los cuatro juegos que se abrieron por
última vez en ese equipo (`pfc:inicio:usados`, lo anota `anotarUsado`; uno de un club dice de cuál). Los **clubes**, como en
MapaFut, cada uno con su escudo en `img/inicio/` (la Selección, con el de la AFA): al tocar uno aparecen sus juegos
(`#/club/<club>`). Los que no son de un club, agrupados por lo que hace el hincha (`GRUPOS`): **Adivinar**, **Elegir y
comparar**, **Armar el equipo** y **Contar votos**; un juego nuevo se suma en su grupo. Y al final, lo de la edición.

<a id="juego-las-portadas-del-menu"></a>**Las portadas del menú** (PF, 21/12/2026: «estando en el menú no se ve bien cuál es cuál» y «hay mucho texto»): cada
tarjeta de juego lleva arriba una miniatura del juego y abajo solo el título y las etiquetas, sin la descripción; en el
celular van de a dos por fila. Las portadas están en `img/portadas/` (720 × 360, WebP) y las arma
`node scripts/armar-portadas.mjs [puerto] [--enteros]` (con el servidor local andando): para cada juego, una ronda de
muestra con caras de MapaFut (`img/<club>/`), escudos de `escudos-pf/` y banderas, dibujada con el código del mismo
juego; Adivina la formación es la vista previa del 8-0 a Wilstermann. Los recortes de cada una (`[x, y, ancho]` en el
lienzo del juego) están en `scripts/portadas/recortes.json`; con `--enteros` deja los cuadros enteros en
`/tmp/portadas-enteros/`. Un juego nuevo suma su portada ahí y en `js/inicio.js` (`portada('<nombre>')`).
En la página de cada club, cada juego tiene la suya con los datos de ese club (`<juego>-<club>.webp`: «¿Se va o se
queda?» con su plantel, la carrera con su estadio y sus primeras carreras, la transferencia con su venta más cara y el
top con su lista); en el celular van una por fila, con la portada a la izquierda. En la compu, los de «Para la
edición» van uno al lado del otro.

<a id="juego-las-graficas-nitidas"></a>**Las gráficas, nítidas** (PF, 23/12/2026: «que no pierda píxeles, que se lea bien»; `js/nitidez.js`). Achicar mucho una imagen de un solo
golpe saltea puntos: en la barra de Mejor o peor, a los nombres les faltaban pedazos. Ahora se achica de a mitades, en todos los juegos, y
en esa barra cada gráfica se arma a su medida justa, con el nombre escrito a ese tamaño (`conSuNombre`, con `justo`).

<a id="juego-la-barra-de-mejor-o-peor-y-de-mas-grande-o-mas-chico-a"></a>**La barra de Mejor o peor y de Más grande o más chico arranca grande** (PF, 23/12/2026: «al comienzo se ve todo chico cuando podría verse más grande»). Ocupa
siempre todo el ancho y mide de entrada lo que antes medía recién al final (`ALTO_BARRA`, en `js/escala-video.js`); los primeros equipos van
más grandes y pasan a dos filas desde el cuarto. Con muchísimos baja un poco, para que se sigan leyendo.

<a id="juego-mas-grande-o-mas-chico-dos-detalles"></a>**Más grande o más chico: dos detalles** (PF, 16/12/2026). En dos filas, cada escudo tiene su fila fija (por orden
de llegada: 1.º arriba, 2.º abajo…) y el nuevo se pone pegado al círculo en la suya; solo esa fila se corre. El escudo
del círculo se centra por su peso (`corrimientoDe`, como mucho un 6 % de su alto); los rivales, con su cuadrado tal cual.

<a id="juego-mejor-o-peor"></a>**Mejor o peor** (estilo de «Más grande o más chico», `estilo: 'mejor'` en la ronda; PF, 16/12/2026). Con las
gráficas de PF en vez de los escudos: se suben o se escriben como en Leyenda, Ídolo, Crack (clave `escala:<id>`), se
elige cuál va en el círculo («En el círculo») y los rivales se tocan en orden. Los botones son MEJOR / IGUAL / PEOR
(`palabras`): MEJOR a la derecha y PEOR a la izquierda, igual que MÁS GRANDE y MÁS CHICO. Los colores de la barra salen
de la gráfica del círculo (el color con más presencia que no sea blanco ni gris) o se eligen a mano. Guarda lo suyo
aparte, en `mejor` adentro de `pfc:escala`. En la cancha, `#/escala/mejor`; en «Editar un video», `#/editar/escala-mejor`.
Las gráficas se arman ahí mismo (PF, 23/12/2026: «que yo las pueda ajustar y agregar desde acá y no necesariamente desde el
taller»; `js/armar-grafica.js`, `#/escala/mejor/grafica/<cuál>`): la foto en su círculo (subida o de la biblioteca del taller, se
acomoda con lo mismo del 11 ideal), el aro con el color del equipo, que sale solo del nombre («Racing 2001»), y el nombre abajo, en
una placa como la del Mano a mano. El nombre se pone y se saca: en cada una, en todos los rivales o en la ronda (`placa`, sus
colores; sin `placa`, la gráfica va tal cual). Un PNG ya hecho (un círculo sin fondo) entra como está. También se pueden subir
varias juntas o escribir los nombres. En el círculo del medio, la gráfica llena el círculo blanco con un borde parejo y el nombre queda adentro de la barra (PF,
23/12/2026); al viajar a la barra, el nombre es uno solo que va cambiando de tamaño. La placa termina justo donde termina el círculo y, en la barra, va más grande en
proporción y con una línea blanca, para que se lea (`js/grafica-nombre.js`). La foto entera queda en `entera:escala:<id>`. El
escudo de donde salen los colores (el que dice el nombre, o el club o la bandera que se elija: `de`) está a la vista (PF,
23/12/2026: «que me aparezca el escudo del club… si yo puedo tomar los colores de ese escudo»): se toca uno de sus colores, o
cualquier punto del escudo, y va a lo elegido en «Va a» (el aro, o el fondo, la letra o el borde del nombre). El color de
entrada es el que más lugar ocupa en el escudo. La banda va para los dos lados, y las franjas, los bastones y el salvavidas,
con su cantidad, como en el taller. En la compu la gráfica acompaña al bajar; en el celular, una chiquita arriba (`ag-mini`).

<a id="juego-piramide"></a>**Pirámide** (`#/piramide`, `juego: 'piramide'` en la ronda; PF, 16/12/2026, para «¿Neymar entra en el top 100, 75,
50… de la historia de Brasil?»). Es un formato aparte, con su motor (`MOTOR_PIRAMIDE` en `js/categorias-motores.js`, su
adaptador en `js/juegos-ronda.js` y `js/piramide-video.js`); en el paso 1 comparte lo de subir gráficas con «Mejor o
peor» (clave `piramide:<id>`, lo suyo en `piramide` adentro de `pfc:escala`). Los escalones se escriben, varios juntos
si hace falta («100, 75, 50, 25»): su nombre es el número y van en el orden del audio. La gráfica del jugador se sube y
se elige en «El jugador». Si al final nombra a los de arriba (el top 3), se suben sus gráficas y se tocan después de
los escalones (los escalones siempre quedan antes). Botones SÍ / NO. La gráfica: una pirámide con un escalón por
número (abajo el primero); cada SÍ pinta el suyo de verde de abajo hacia arriba y el NO, de rojo; el que se está
preguntando se ilumina y se apaga, latiendo (con luz blanca; sobre escalones blancos, con el color del SÍ). El jugador va pegado a la izquierda, a la altura del último escalón en el que
entró, y sube con cada SÍ. Los de arriba aparecen en fila sobre la punta, con un saltito, cuando se tocan. No tiene
presentación ni APARECE (PF, 16/12/2026): la pirámide está desde el principio y el escalón que va se ilumina solo. Los de
arriba se marcan con su propio botón, APARECE ARRIBA (1); si no se subieron en el paso 1, se suman en la pantalla del
video («+ Sumar uno de arriba») o en la ronda («+ Sumar uno de arriba, en el cursor», con todos los escalones marcados).
La pantalla del video de la pirámide tiene sus propias secciones: 1, Presentación (SE ACHICA, opcional); 2, Las
respuestas (SÍ / NO, y APARECE ARRIBA para los de arriba); 3, Los de arriba: la lista en orden (el 1 en la punta), con
↑ ↓ para cambiar el orden (las marcas quedan en su momento), «Cambiar» la gráfica y «Sacar» (con su marca), y
«+ Sumar uno de arriba». El jugador crece a medida que sube, de 190 abajo de todo a 300 en el último escalón, siempre centrado en el riel (eje
fijo). Arranca con los pies en la base de la pirámide (la línea le sale de abajo) y se va centrando en la línea al
subir. Presentación opcional, SE ACHICA (P) en la pantalla del video: hasta esa marca el jugador está grande al costado
de la pirámide y detrás de ella; ahí se achica a su lugar con un woosh, y aparecen el riel y la línea. Se guarda en la
primera respuesta (`achica`) y en la ronda se corre o se saca («Sin presentación»). Siempre centrado: en cada momento todo el
conjunto se corre para que quede el mismo aire a la izquierda del jugador (según el ancho de su PNG en ese momento) y a
la derecha de la base (`corrimientoDe`); se mueve cuando el jugador se achica y unos 2 px por escalón al subir. Sonidos: SÍ, NO y un pop por cada uno de arriba. En «Editar un video», `#/editar/piramide`.
Los escalones dicen solo el número (PF, 16/12/2026). Los colores del SÍ, del NO y de los escalones sin contestar se
eligen en el paso 1 y en la ronda, en Ajustes («Colores de la pirámide»), y quedan en `tonos` (`si`, `no`, `base`); la
letra se pone oscura o blanca sola. Los de arriba son opcionales: si no se nombran, no se suben ni se tocan. Medidas de
las gráficas (PNG sin fondo, recortadas justas): el jugador entra en un cuadrado de 190 de 1080 y los de arriba, de 160;
en el video en 4K, 380 y 320 (418 y 352 con el tamaño al 110 %).

<a id="juego-editar-un-video"></a>**Editar un video.** Arriba de todo, en el inicio, está la puerta para un video que ya está grabado (PF Cancha deja de
ser solo para la cancha: también es el editor de Punto Fútbol). Lleva a `#/editar`, con los formatos: Grande, Mediano,
Chico; Leyenda, Ídolo, Crack; los tres estilos de la grilla (¿te hubiese gustado…?, el mejor por país, como la de
Saviola, y el mejor por equipo) y Más grande o más chico. Cada uno va a su paso 1 en modo edición
(`#/editar/<formato>`, con `clubes`, `jugadores`, `grilla`, `grilla-pais`, `grilla-equipo` o `escala`): sin el botón «A jugar», con «Cargar video» y
«← Editar un video» para volver. Las rutas de siempre (`#/categorias/…`, `#/grilla`, `#/escala`) quedan igual.
Cada formato es uno aparte, con su tarjeta y su dirección, y desde su paso 1 no se puede pasar a otro (PF, 16/12/2026):
`#/grilla` es ¿te hubiese gustado…?, `#/grilla/pais` y `#/grilla/equipo` los otros dos estilos de la grilla, `#/escala`
Más grande o más chico, `#/escala/mejor` Mejor o peor y `#/piramide` la pirámide.
El paso 1 de cada formato va en bloques numerados, de arriba hacia abajo (`bloquesPaso1` en `js/categorias-paso1.js`). En
Más grande o más chico, Mejor o peor y la pirámide: 1, la gráfica principal (el equipo del hincha, la gráfica del
círculo o el jugador), con su botón «+ Subir su PNG» cuando va con gráficas; 2, los colores; 3, los rivales o los
escalones. En los demás: 1, los escudos y la placa (o el video, en la grilla); 2, los que le preguntaste. Los botones
van siempre en una línea.
Lo que termina tarde (un nombre que se estaba sumando, un color que se estaba calculando) solo vuelve a pintar el paso 1
si el paso 1 es lo que está en pantalla (`repintar`, en `js/categorias-paso1.js`): si ya se abrió el video o la cancha, se
guarda y nada más. El 29/12/2026 la revisión de GitHub falló por eso (en una compu lenta, el paso 1 tapaba la pantalla
del video). Lo prueba `pruebas/tmp/v29/carrera.mjs`.
Arriba de los colores (pirámide y barra) está «Tomar los colores de», «Una bandera» o «Un club» (ver más abajo). En
Mejor o peor y la pirámide, a cada PNG que se sube se le saca el aire transparente de alrededor (`achicarFoto`). Las gráficas se guardan hasta 1400 de lado
(PF las exporta en 3375 × 3375): lo más grande que se dibuja una es la de la grilla agrandada, 700 de 1080, que en el
video en 4K son 1400 px. En el celular, las pantallas que se usan paradas no giran: el iPhone no deja que una página trabe la
rotación, así que si se acuesta el celular la página gira su contenido al revés y queda como parado
(`js/pantalla.js`). Se juegan acostados la carrera y los campeones (`ir()`, en `js/app.js`).

- <a id="juego-se-va-o-se-queda"></a>**¿Se va o se queda?** Elegís el club y los jugadores (lo ideal, entre 10 y 15). En la cancha, el hincha dice
  «se queda» o «se va» y vos tocás: el jugador cae en su fila y aparece el siguiente. Lo que se graba es el cuadro
  del medio, de 1080 × 875, centrado en la pantalla. Arriba y abajo quedan los controles, para recortar.
  Cada elección suma un pop a la pista de efectos, que queda en «Pistas de efectos». Abajo de los jugadores están las
  fichas de SONIDOS y MICRÓFONO; al terminar, MARCAR Y VIDEO (al lado de OTRO HINCHA) lleva a la ronda guardada.
- <a id="juego-los-ajustes-de-antes-de-jugar"></a>**Los ajustes de antes de jugar** van en una fila de fichas, cada una con su valor: en la barra de abajo en la
  carrera (RELOJ, SONIDOS, MICRÓFONO), ¿Se va o se queda? (SONIDOS, MICRÓFONO) y campeones (RELOJ, SONIDOS,
  MICRÓFONO, con A jugar al lado); en El top, arriba de las listas (CUÁNTOS, RELOJ, SONIDOS, MICRÓFONO; en el
  celular, de a dos). Al tocar una se abre una hoja
  desde abajo con las opciones explicadas (`js/ajustes.js`). Con el celular acostado, la hoja gira con la pantalla.
- <a id="juego-de-quien-es-esta-carrera"></a>**¿De quién es esta carrera?** Elegís el club y armás la tanda: las carreras, por nivel, en el orden en que van a
  salir, y si va con reloj: 30 segundos u otro tiempo, de 15 a 300. Se juega con el celular acostado: lo que se graba es el 16:9 del medio,
  con la silueta, «¿QUIÉN ES?» y hasta 5 escudos con sus años. ACERTÓ y NO SUPO van los dos a la derecha, uno arriba
  del otro; después de tocar uno, en su lugar aparecen OTRA y VOLVER. Si acierta se ve la foto y el nombre en la placa del club;
  si no, «DEJALO EN LOS COMENTARIOS», sin revelar. Al final, cuántas acertó. Clubes: Racing, Boca, River,
  San Lorenzo, Independiente y Central.
- <a id="juego-que-equipo-falta"></a>**¿Qué equipo falta?** (`#/falta`, PF 16/12/2026) «¿Qué equipo falta en la carrera de…?»: se juega igual que la
  carrera (acostado, ACERTÓ y NO SUPO, reloj, micrófono, MARCAR y el video), pero las carreras las arma PF a mano,
  porque no están en MapaFut. Cada **edición** (por ejemplo, «Colombianos») tiene su fondo base (la imagen de Canva,
  en 1920 × 1080, para todos sus jugadores; cada jugador puede tener además su fondo propio, que va en lugar del base;
  los dos van aclarados, como en las gráficas de Canva de PF: un blanco atrás, solo adentro del marco, y la foto encima
  al porcentaje que se elige en cada fondo, de 10 a 100, de entrada 20; en 100, tal cual),
  los colores del marco, de la placa, de su sombra y de su letra (que si no se elige se pone oscura o blanca sola) y sus
  jugadores en orden: el nombre, la foto (PNG sin fondo) y hasta 5 equipos con sus años, de las
  carpetas de escudos (o un PNG subido), con cuál se tapa. Mientras se arma un jugador, arriba (en la compu, fija a la
  derecha) está la vista previa del tablero como va a salir en el video, «Antes» y «Con ACERTÓ». En el juego, la foto y el nombre se ven desde el principio y
  el equipo tapado es un «?» negro con borde blanco, en la letra de los años; con ACERTÓ aparece el escudo con un
  rebotito; si no sabe, queda el «?» y la placa dice «DEJALO EN LOS COMENTARIOS». Al final, cuántas acertó, con el
  nombre de todos y el «?» en las que no sacó. Las ediciones quedan en el celular (`pfc:falta:ediciones`) y sus
  imágenes en el almacén de fotos (claves `falta:<edición>:…`). Para pasarlas a otro equipo o a un amigo (PF,
  17/12/2026): «Compartir edición» (en cada una) y «Guardar todas» (en la lista) arman un archivo .json con las imágenes
  propias adentro (en el celular, el menú de compartir; en la compu, a Descargas), y «Recibir edición» lo abre. Si ya
  está (el mismo id), pregunta «Reemplazar» o «Guardar como copia». El archivo y su revisión, en `js/falta-archivo.js`.
  «Duplicar edición» y «Duplicar jugador» hacen una copia con sus imágenes (PF, 17/12/2026), y al buscar escudos de
  las carpetas aparecen arriba los usados hace poco (`pfc:falta:escudos-recientes`, hasta 12).
  «Pegar de Wikipedia» (PF, 19/12/2026; `js/carrera-pegada.js`): se copia de Wikipedia la parte de los clubes (la ficha
  de la derecha o la tabla de su carrera, en cualquier idioma) y salen los clubes en orden, con sus años y el escudo
  de las carpetas que les va. Saltea las inferiores, la selección y lo que dirigió, y junta las temporadas seguidas en
  el mismo club. **Los préstamos van en su lugar** (PF, 27/12/2026; `js/etapas.js`): Wikipedia pone el contrato entero (Real Madrid
  2014-2020) y abajo el préstamo (→ Bayern 2017-2019); acá sale Real Madrid 2014-2017, Bayern 2017-2019, Real Madrid 2019-2020.
  Se reconoce por los años, no por la flecha: sale igual si PF la pega sin flecha, con otra flecha o con la flecha donde no va. Si
  el préstamo no se tilda, el dueño vuelve a ser uno solo, con el contrato entero. Si hay más de 5, quedan tildados el primero, el último y los de más años (como en las carreras de
  MapaFut); se destildan y se tildan a mano. Tocando un escudo de la lista, se cambia (si no hay, queda un «?» para
  elegirlo). Lo que PF elige a mano para un club de Wikipedia se recuerda (`pfc:escudos:aprendidos`).
  El marco puede ser Liso, Franjas (horizontales), Bastones (verticales, con su cantidad), Banda (a 45°, en la esquina
  de arriba a la derecha y en la de abajo a la izquierda) o Bandera, con 2 o 3 colores (PF, 17/12/2026): `ed.marco`
  ({ forma, tres, cantidad, franjas }) y `tonos.marco2` y `tonos.marco3`; lo pinta `pintarMarco` (`js/falta-video.js`)
  y viaja en la ronda para el video. Bandera: se elige el país (`ed.marco.pais`, de `banderas-h/`) o se sube una
  bandera horizontal (clave `falta:<edición>:bandera`; la subida le gana al país), que se estira a todo el marco; en la
  ronda va en `bandera`.
  Si se grabó sin la foto de algún jugador, se pone después en la pantalla de la ronda («Poner foto», PF 17/12/2026):
  va en esa ronda y queda también en el jugador de la edición, así la próxima ya sale con ella (lo dice el adaptador
  de `js/juegos-ronda.js`: `achicarFoto`, `guardarFoto`). «Sacar» la saca solo de la ronda.
  La foto se puede correr (PF, 17/12/2026) y agrandar o achicar (PF, 21/12/2026: «tipo de la escala», de 60 % a
  200 %): en la página del jugador, tocándola en la vista previa y con las flechas del teclado (con Shift, de a 10) y
  + y −, o con los botones ◀ ▲ ▼ ▶, «Centrar» (deja el tamaño), − + y «100 %»; en la ronda, con «Mover» al lado de
  cada foto. Se guarda en el jugador (`mover`: { x, y, z? }, en unidades del tablero de 694 × 390; z, el tamaño) y
  viaja a la ronda, al video, a la pantalla del juego en la cancha y al compartir. Agrandada, la cabeza queda donde
  estaba y crece para abajo, detrás del nombre. Límites (`cajaFoto`, en `js/falta-video.js`): el pie no pasa el borde
  de abajo del recuadro rojo del nombre (más lo que creció), no sale del cuadro por los costados ni pasa su ancho o su
  alto, y arriba quedan al menos 40 a la vista. Una foto nueva arranca en el medio y de su tamaño.
  El fondo (el de la edición y el propio de cada jugador) se puede encuadrar (PF, 17/12/2026): moverlo y agrandarlo
  hasta 3 veces, en su vista chica (se toca y se corre con las flechas, + y −, o se arrastra con el mouse o el dedo;
  en el celular, botones ◀ ▲ ▼ ▶ − + y «Centrar»). Siempre cubre todo el cuadro: no se achica de como entra y se
  corre hasta que un borde suyo llega al del cuadro (`cajaFondo`, en `js/falta-video.js`). Se guarda en `encuadre`
  ({ zoom, x, y }) y viaja a la ronda, al video, a la pantalla de la cancha y al compartir. Un fondo nuevo arranca
  sin encuadre.
  «Cargar video» (PF, 18/12/2026; `#/falta/<edición>/video`, al lado de «A jugar» y desde «Editar un video»): para un
  video ya grabado, sin la cancha. Es la misma estructura que la pantalla del video de los otros formatos
  (`.cat-marcar`): el video, la barra para moverse (de a un cuadro, ±5 s), la onda de todo el video y la de cerca con
  las marcas que se arrastran, y a la derecha el tablero y los pasos (en la compu el tablero queda quieto y bajan solo los pasos). Se marca, jugador por jugador, cuándo aparece su
  carrera (A, opcional) y qué contestó (1 acertó, 2 no sabe; ⌫ deshace, ⌘Z y ⌘⇧Z deshacen y rehacen). Si no se marca
  «Aparece», la carrera sale sola (la primera, 4 s antes de su respuesta; las demás, 1,5 s después de la respuesta
  anterior). Al guardar queda como ronda con el audio del video (`origen: 'video'`, tiempos del video, sin reloj) y se
  abre en la pantalla de marcar. La pantalla es `js/cargar-video.js`, compartida: la usan también carrera, ¿Se va o
  se queda?, los campeones y el top (ver «Cargar video en todos los juegos»). Las marcas
  no se pierden al salir: quedan en `pfc:cargar-video:borradores` (las últimas 12 pantallas, por su dirección) y, si no
  se recargó la página, el mismo video vuelve solo; si se recargó, se elige de nuevo y siguen. Al guardar la
  ronda quedan también, con a qué ronda fueron (`ronda`): «Corregir las marcas», en la pantalla de cortar, vuelve acá con
  todo puesto, y al guardar otra vez se corrige esa misma ronda, con sus cortes, su nombre y su tamaño (lo que se sacó se ve
  rayado en la línea). Si a la ronda se le tocó algo más en Rondas, no se pisa: va a una nueva, con los cortes. Con otro
  video se arranca de cero, y con el mismo pregunta (puede ser otro hincha). Al arrastrar la línea se pide un salto por vez, y si el reproductor del navegador se cae se arma de nuevo en el
  mismo momento (a la tercera seguida, sigue con el sonido). En «Mano a mano», además, se cambia ahí mismo al que va («Cambiar»: uno de los que faltan o uno de la
  biblioteca del taller) y se arma la presentación: cuándo arranca (P), las duplas y quién va en cada una. Las de `banderas-h/` son las banderas rectangulares de PF (las originales, en 6000 × 3375,
  quedan en su Mac), achicadas a 1920 × 1080 en WebP con `python3 scripts/sumar-banderas.py --horizontal <carpeta>`;
  van en lo que se guarda para andar sin señal. «Franja» (un filete del color 2) ya no se
  ofrece, pero las ediciones y rondas que la tienen se siguen dibujando igual.
- <a id="juego-quien-es-por-su-carrera"></a>**¿Quién es? Por su carrera** (`#/quien`) y **Adivinar la transferencia** (`#/pase`) (PF, 19/12/2026): juegos de
  ediciones como «¿Qué equipo falta?», con las mismas pantallas (las ediciones, el fondo, el marco y los colores, cada
  jugador, el juego acostado y «Cargar video», en `js/falta.js`), pero cada uno con su motor (`MOTOR_FALTA`,
  `MOTOR_QUIEN` y `MOTOR_PASE`, en `js/falta-ediciones.js`; sus rondas, en `js/juegos-ronda.js`; su dibujo, en
  `js/quien-video.js` y `js/pase-video.js`, que usan el fondo, el marco, las transiciones, la placa y el reloj de
  `js/falta-video.js` con sus propias piezas: `dibujarTablero`). La edición dice de qué juego es (`ed.juego`: `quien` o
  `pase`; sin juego, falta) y se guarda con las demás en `pfc:falta:ediciones`. En los dos, el jugador va como silueta
  negra (su PNG sin fondo pintado de negro) con la placa sin el nombre («———»); con ACERTÓ, la silueta se vuelve la foto y
  la placa dice el nombre, todo en el mismo cuadro de la respuesta: parado sobre la marca ya se ve (PF, 22/12/2026; la
  placa y el cartel del ACERTÓ se acomodan con un golpecito de 0,25 s); si no sabe, queda la silueta y «DEJALO EN LOS
  COMENTARIOS». La tercera (PF, 23/12/2026: «el notero, en vez de decir que lo deje en los comentarios, le dice la
  respuesta correcta»): no la sacó, pero se la dicen. Se muestra igual, con la foto y el nombre, con el sello rojo «NO
  ACERTÓ» donde va el de ¡ACERTÓ!, y no suma. Es el botón NO ACERTÓ (3) al cargar un video y, en la cancha, MOSTRAR,
  que aparece después de NO SUPO. En Rondas, cada respuesta se cambia entre las tres («Cómo le fue», 1, 2 y 3), también
  en las rondas de antes. Vale para los cinco juegos que mandan a los comentarios: estos dos, «¿Qué equipo falta?», «¿Dónde
  jugaron juntos?» y «¿De quién es esta carrera?» (el `tipo` de cada respuesta, en `js/respuestas.js`). En «¿Quién es?»,
  abajo va la
  carrera entera con sus años (hasta 5 escudos, también pegada de Wikipedia). En la transferencia, el escudo de donde
  salió, un cartel con forma de flecha con el monto adentro (`j.monto`, «€45.000.000» o «LIBRE») y el escudo adonde
  fue. El cartel va siempre a la altura del medio de los escudos, tenga año o no, y abajo, más chico, el año en su
  etiqueta, si se escribió (`j.anio`), que sigue en la gráfica del ACERTÓ (PF, 22/12/2026). La foto va casi del tamaño de
  los otros juegos (184 de alto contra 190) y se corta en el borde de abajo de la placa: agrandándola se acerca la cara,
  sin que asome detrás del cartel. Los colores del cartel (fondo, sombra y letra) se eligen en la edición o en cada
  jugador: `tonos.flecha`, `tonos.flechaSombra` y `tonos.flechaLetra`. El pase entra en cascada: el escudo de
  donde sale, la flecha que sale disparada con el monto adentro, el escudo adonde llega (cuando la punta lo alcanza) y el
  año. La velocidad se acomoda sola al tiempo que haya entre que aparece y la respuesta (PF, 22/12/2026: «va a depender
  mucho de cuánto tiempo tengamos»): se ve completo cuando pasó el 40 % de ese tiempo, o sea a los 0,8 s si hay 2 segundos
  o más, a los 0,4 si hay 1 y a los 0,2 si hay medio; sin respuesta todavía (en la cancha), a los 0,4. Se maneja con la
  raya «aparece»: más atrás, más tranquila. La cascada es suya (`CASCADA`, en `js/pase-video.js`); las cuentas del tiempo
  están en `js/ritmo.js`, y desde el 22/12/2026 (PF) las usan también «¿Quién es?», «¿Qué equipo falta?» y «¿De quién es
  esta carrera?», cada uno con su fila de escudos: entran de izquierda a derecha y el último termina a la mitad del
  tiempo que haya hasta la respuesta (al segundo, si hay 2 o más; antes, siempre 0,9 s). En la cancha se ve el mismo
  dibujo del video, en vivo (`enLienzo`): una ronda armada con lo que se va anotando, dibujada mientras algo se mueve.
  **Desde cada club** (`#/transferencias/<club>` y `…/compras`, PF, 20/12/2026): las ventas y las compras más caras de
  MapaFut, por nivel, en `js/transferencias-club.js`. Se tocan los pases en orden y «Armar la edición» arma una edición
  de la transferencia (`edicionDeClub`, en `js/falta-ediciones.js`) con los dos escudos, el monto y el año: las fotos las pone PF
  después. La edición recuerda de qué club y qué lista es (`ed.origen`, «el-merengue:ventas»); si ya existe, se le suman
  los pases que no tenía (`j.deMapaFut`, el id de MapaFut). Lo elegido queda en `pfc:transferencias:<club>:<lista>`.
  Los datos salen de `transferencias-clubes.ts` de MapaFut con `node --experimental-strip-types
  scripts/importar-transferencias.mjs <carpeta de MapaFut>`, que escribe `js/transferencias.js`. Los escudos son solo
  los de PF (`escudos-pf/`, para que todos tengan el mismo tamaño): un pase cuyo club no tiene escudo de PF se ve con
  «Falta el escudo de …» y no se elige; el script lista los que faltan, y cuando PF los manda, van a `escudos-pf/` y se
  vuelve a correr. Así entraron Real Madrid y Barcelona a los clubes del inicio.
- <a id="juego-adivina-la-formacion"></a>**Adivina la formación** (`#/formacion`, PF, 20/12/2026): los once titulares de un partido recordado, en una cancha
  en perspectiva, como en la tele, con un «?» en cada puesto; el notero toca a cada uno que el hincha dice bien y su
  placa gira con el nombre; con TERMINAR aparecen los que no dijo, en gris. Las formaciones son las de «Partidos
  míticos» y «Formaciones históricas» de MapaFut (14 clubes, 71 partidos), traídas a `js/formaciones.js` con
  `node scripts/importar-formaciones.mjs <carpeta de MapaFut>`, que también achica los escudos a `img/formaciones/`.
  Pantallas en `js/formacion.js`: los clubes, cada club con sus partidos y sus colores (por partes: la cancha, los
  jugadores, sin decir, el resultado y el cartel; con «Césped» y «Pizarra»; en `pfc:formacion:colores:<club>`) y cada
  partido con la vista previa, donde se arrastra a cada jugador, los nombres cortos («R. CARLOS») y la tira (en
  `pfc:formacion:ajustes:<club>:<partido>`). El dibujo, en `js/formacion-video.js`: en la cancha (1920 × 1080) y el
  video sin fondo (transparente o magenta, en 4K, con escala y altura). El resultado y la tira van arriba
  de la cancha y se dibujan antes que los jugadores: nunca tapan una camiseta (PF, 22/12/2026). Si dos placas de al lado se
  tocan, la más larga se achica. La ronda (juego `formacion`) guarda la formación, los colores y los lugares de ese
  momento; cada marca es `{ i }`, el lugar del jugador.
  **Cómo arranca** (PF, 23/12/2026: «evitemos que la pantalla aparezca sin nada… que ya estén los cuadros ahí… que haga un brillo
  sobre el marco»), acá y en «Arma y comprueba»: en `r.entra` está todo puesto, la cancha, el resultado y cada puesto con su
  camiseta y su «?», y un brillo sube del arquero a los delanteros (1,3 segundos; `BRILLO`, en `js/formacion-video.js`), con una
  barrida suave (`laBarrida`, en `js/juegos-ronda.js`; en el video y en los efectos aparte, no en la cancha). Si sobre
  la cámara aparece más adelante, entra toda junta en 0,35 s (`PREVIA`); y si al empezar el video terminado le falta un segundo o
  menos, o ya había aparecido en lo que se cortó, está desde el primer cuadro (`yaPuesta`).
  **Corregir un nombre ya en la ronda** (PF, 23/12/2026: «me olvidé de acortar el nombre de Roberto Carlos»): en Rondas, en cada
  respuesta («Cómo sale su nombre») y en Ajustes («Los nombres», todos), y en la pantalla de corte, en «Gráfica». Cambia en esa
  ronda, no en la edición, y no toca las marcas. Cada juego dice dónde los guarda (`nombres`, en `js/juegos-ronda.js`): las dos
  formaciones, 11 ideal, Pan y queso, Mano a mano y Calificá.
  **El cartel LED** de MAPAFUT.COM, al pie de la cancha, sale de abajo y se vuelve a meter donde se marque, las veces que
  se quiera (PF, 22/12/2026: «tanto marcar cuándo quiero que aparezca como cuándo quiero que desaparezca»). Es un solo
  botón, que dice lo que va a pasar en ese momento: «Sale el cartel LED» o «Se va el cartel LED», con la tecla L, en
  Cargar video y en Rondas (arriba de la onda de cerca y en Ajustes; sonando, no se corta). En la onda se ve una franja
  lila con sus dos puntas, que se arrastran. Queda en `r.carteles`: `[{ desde, hasta }]`, con `hasta` en null si no se
  marcó cuándo se va (queda hasta el que sigue o hasta el final). Las cuentas son del motor, `CARTELES`, en
  `js/formacion-video.js`: las pantallas las usan y no tienen reglas suyas. Con el video de la cámara cortado (PF, 23/12/2026:
  «el cartel como que baja y sube porque me quedó cortado… y acá dura mucho menos»), sale en su momento y dura lo que se le
  puso, aunque se haya borrado algo del medio (`enOtroTiempo`); si dos quedan pegados son uno solo. En la pantalla de corte, en
  «Gráfica» y en un carril lila de la línea de tiempo, se pone en el cursor (5 segundos, o con la tecla L), se corre, se estira
  y se saca, en los segundos del terminado; queda en `r.carteles`, así que en Rondas es el mismo (`ponerLed`, en
  `js/camara-cartel.js`).
  **Los que entraron** (PF, 22/12/2026) vienen con su pista en 69 de los 71 partidos (6 como mucho). Son los de MapaFut y,
  en los partidos argentinos, donde MapaFut trae solo a los que fueron clave, se completaron con las síntesis de los
  diarios (`SUPLENTES_APARTE`, en `scripts/importar-formaciones.mjs`, con la fuente de cada uno). Van
  al final de `partido.titulares`, con la línea `SUP`, en una franja que no está desde el principio: sale de abajo de la
  cancha con el botón SUPLENTES, sola cuando ya dijo a los once, o al terminar, y si el cartel LED está puesto lo empuja
  para abajo. En Rondas se elige cuándo sale (`r.banco`, en la marca del primero que dijo). En cada partido se elige «Con
  suplentes» o «Sin suplentes», y se cambian, se suman o se sacan (`suplentes` y `banco` en sus ajustes).
- <a id="juego-arma-y-comprueba"></a>**Arma y comprueba** (PF, 22/12/2026, por la final de la Champions 2002 con un hincha del Real Madrid): el otro modo de
  esos mismos partidos (se elige en la pantalla de cada uno; `modo` en sus ajustes). El hincha pone a cada jugador en su
  puesto, también a los que entraron, y al final se comprueba: los que están bien quedan con los colores del club y un
  tilde; los que no, en rojo, vuelven a «?» y pone a otros, las veces que haga falta. Es un formato aparte (juego `arma`),
  con su motor completo: `js/arma-video.js` (qué está bien, los tiempos, el dibujo y los sonidos; usa las piezas de la
  cancha de `js/formacion-video.js`) y `js/arma.js` (el juego acostado, `#/formacion/<club>/<partido>/armar`, y cargar
  video, `…/armar-video`). Un jugador está bien en cualquier puesto de su línea, como en MapaFut; un suplente, en el de
  su pista. Se elige entre los que jugaron y los que no (`otros`: las trampas de MapaFut en los partidos de 2010 o antes;
  en los demás, hasta cuatro de esa época que salen de sus carreras, `trampasDeEpoca` en el importador; o los que se
  escriban), y «+ OTRO» suma en el momento a uno que nombró. En el celular entran todos sin bajar en los 71 partidos. El puesto que se pregunta se prende: el
  borde se dibuja alrededor y la placa respira (pasar de golpe a blanco quedaba feo). Cada marca es `{ s, cat, pide? }`
  (en el puesto `s` puso a `cat`) o `{ c: true, vuelve? }` (comprueban). En Rondas se corre cada una, se cambia a quién
  puso, se saca una de más («Sacar esta marca», `sacaMarca` en el adaptador), y se elige cuándo se prende cada puesto,
  cuándo salen los suplentes y cuándo vuelven a «?» los que estaban mal.
- <a id="juego-pan-y-queso"></a>**Pan y queso** (`#/panyqueso`, PF, 21/12/2026): dos equipos (Argentina 2022 contra Francia 2022, por ejemplo) y,
  puesto por puesto, el hincha elige con cuál de los dos se queda; el elegido vuela a su lugar en la cancha en
  perspectiva y al final queda el once que armó. Pantallas en `js/panyqueso.js`: las ediciones, cada edición (los dos
  equipos con su nombre, año, bandera de `banderas/` o escudo de `escudos-pf/` y color; la formación: 4-3-3, 4-4-2,
  3-5-2, 3-4-3, 4-2-3-1 con los volantes adelantados, fútbol 7 2-3-1 o la que PF escriba con «+ Otra»; cuántos pares pasan en la presentación, y un duelo
  por puesto, el arquero primero, con la vista previa), la foto de cada jugador (de la biblioteca del taller de gráficas,
  con su encuadre, o subida, con la automática), que se ajusta en la misma pantalla (ver abajo), el juego
  acostado (a la derecha, un botón grande por equipo con el jugador, VOLVER y TERMINAR) y cargar video. Se guardan en
  `pfc:panyqueso:ediciones` y las fotos, ya recortadas en su círculo (768 px), con las claves
  `panyqueso:<edición>:<puesto>:<a|b>`. **Ajustar la foto ahí mismo** (PF, 22/12/2026, también en el 11 ideal):
  `pantallaFoto` muestra la ficha como sale en el video y la foto se arrastra, se agranda y se gira (`montarAjuste`, en
  `js/taller-juegos.js`, con las cuentas del taller); se guarda sola. Al lado del círculo queda su encuadre
  (`ajuste: { w, h, A, A0, luz, taller?, recortada? }`) y la subida entera, en `entera:<clave>`. La de la biblioteca no se
  copia: `taller` dice de quién es, y lo que se ajusta acá no toca la del taller. Las guardadas antes tienen solo el
  círculo (`recortada`): se ajustan a partir de él. La papelera se lleva las dos. El dibujo, en `js/panyqueso-video.js` (lo aprobado en las maquetas): desde el
  primer cuadro, la cancha, el cartel del partido y el primer par; la presentación pasa de a dos, sin nombres, y
  termina con los arqueros, que son el primer duelo; en cada duelo aparecen los nombres y el VS, el otro se pone gris
  y se va, y el elegido late y vuela a su lugar, donde arranca el duelo siguiente. El lugar del DT aparece
  recién cuando le toca, después de los once (PF, 22/12/2026). En la cancha (1920 × 1080) y el
  video sin fondo (transparente o magenta, en 4K, con escala y altura). La ronda (juego `panyqueso`) lleva
  los equipos, los duelos con sus fotos, `presenta`, `entra` y `fin`; cada marca es `{ k, cat }`: el duelo y el equipo
  que eligió (0, el de la izquierda; 1, el de la derecha; en Rondas se cambia con 1 y 2). Con DT (chip «Con DT» en la
  edición, `conDT` y `dt: { a, b }`, foto con el puesto `dt`): un duelo más al final, y su ficha con «DT» abajo a la
  derecha de la cancha, un poco más chica, con el nombre adentro de la línea (`LUGAR_DT`). Siempre va último. Las
  ediciones nuevas arrancan con DT; si su lugar queda vacío, se juega sin él (`conDTDe`).
  Las formaciones propias (PF, 22/12/2026: 4-1-3-2, por ejemplo): los números de atrás para adelante, sin el arquero, que
  suman 10 (o 6, para fútbol 7), hasta cinco líneas de hasta cinco (`leerFormacion`). `acomodar` busca dónde va cada
  línea y con qué tamaño, para que las fichas sean lo más grandes que se pueda sin que una placa pise a otra ni al DT; la
  clave (`4-1-3-2`) es lo que se guarda en la edición y en la ronda (`formacionPorClave`). Quedan como un botón más
  mientras alguna edición las use. La letra de la placa: negra o blanca, sola, según el color del equipo, o la que se
  elija en «La letra» (`letra` en el equipo, en la edición y en la ronda; `letraDe`).
- <a id="juego-11-ideal"></a>**11 ideal** (`#/ideal`, PF, 21/12/2026): en las mismas pantallas que el pan y queso, con su motor (`MOTOR_IDEAL`, en
  `js/panyqueso.js`): un solo equipo, la formación, lo que dice el cartel (`titulo`, «MI 11 IDEAL» si queda vacío), un
  jugador por puesto y el DT si se quiere. El hincha dice el once de memoria: la cancha arranca entera y se queda así
  hasta que se marca el zoom (PF, 23/12/2026: ACERCAR en la cancha y al cargar un video, «Se acerca» en Rondas; `zoom` en la
  ronda). Si no se marca, se acerca sola justo antes del primero. Al cargar un video, la cancha está desde el principio, o
  desde «APARECE LA CANCHA». Las rondas de antes (sin `zoomLibre`) quedan como estaban. Arranca con **la presentación**, «Se
  arma la cancha» (PF, 23/12/2026, que la eligió entre dos): arranca con el título en grande ya puesto, que sube hasta ser el cartel (si no
  arranca con el video, entra en el tercio de segundo de antes), la cancha se
  levanta desde abajo y aparecen los once lugares (`presentacion`, en `js/ideal-video.js`), con un woosh y un pop bajito por
  lugar. Dura 2,6 segundos; si al primero lo nombra enseguida va más rápido (hasta 1,5), y con menos no entra y arranca con la
  cancha: las respuestas no se corren. Se prende o se apaga en la edición (`presenta`, prendida si no dice nada), y en cada
  ronda en Ajustes, «La presentación», o en Respuestas, al lado de «Arranca» (`presenta: 'cancha'`; las de antes no la tienen y se les puede poner). La cámara va al arquero y, cuando lo dice
  (LO DIJO, a la derecha, con el nombre del que va), aparece su ficha. Si nombra a otro antes (PF, 23/12/2026, con un fútbol 7:
  «dice un mediocampista, después el delantero y después el mediocampista»), en la cancha está DIJO A OTRO, que abre la lista de
  los que faltan; al cargar un video, sus nombres al lado de «¿Dijo a otro?»; y en Rondas, cada respuesta tiene «¿A quién
  nombró?» (`quien`): si ese ya estaba en otra, se cambian de lugar y los momentos no se corren. La cámara va a buscarlo y
  después vuelve al que quedó. La cámara se queda con él mientras se habla de él y
  sale para el siguiente justo antes de que lo nombre, o donde se marque (PF, 23/12/2026: PASAR, tecla Z, al cargar un video;
  «Pasa» en Rondas; `pasa` en cada marca; en la última, «Se aleja»). En la cancha, mientras se juega, pasa enseguida, porque
  no se sabe cuándo va a decir al otro. Al terminar cada parte, un repaso (PF, 23/12/2026: «antes de pasar al mediocampo se
  podría repasar cómo quedó la defensa»): la cámara se abre y muestra al arquero con toda la línea de atrás, después el
  mediocampo y, con la delantera, la cancha entera (`repasosIdeal`). Sale solo si da el tiempo; se marca con REPASO (tecla
  R), se corre en Rondas («Repaso», `repaso` en la marca) y se apagan los que salen solos en Ajustes (`repasos: false`). Cada
  uno tiene su zoom, también cuando los nombra seguido (PF, 23/12/2026: «se le va a hacer el zoom personalizado a cada uno»):
  con menos de 1,35 s entre uno y otro la cámara se apura (`apuro`), y recién con menos de 0,72 s, que no llega, muestra la línea
  entera y cada uno aparece justo cuando lo dice (`ks` en `tiemposIdeal`). Al que quedaría cortado a menos de la mitad
  no se lo ve. Mientras la cámara viaja, todos van por detrás del borde blanco, como por una ventana (PF, 23/12/2026: «que
  estén detrás del borde blanco siempre»; `seVe` en `camara`). Cuando la cámara para, los que ya nombró y se ven al lado entran
  enteros, con su nombre, adentro del borde (PF, 23/12/2026, viendo a Bentancur y Valverde abajo de Forlán: eligió «entero
  adentro» antes que el nombre pisando la línea o cortado): si no entran, se corre apenas o se aleja un poco (`acomodar`). Con
  la cancha entera, una fila que no entra a lo ancho (los cinco del 3-5-2) se junta lo justo (`lugaresDelOnce`) y un nombre largo
  que pisa el borde o el de al lado se achica (`medirNombres`). El orden: el arquero, cada línea de atrás para adelante y de derecha a izquierda (el lateral derecho
  primero) y el DT al final (`ordenIdeal`). El lugar del DT no se ve hasta que ya están todos y la cámara va para ahí
  (PF, 22/12/2026); si se termina sin nombrarlo, se va. Sin el nombre del puesto en el zoom (PF). Al terminar, la cámara se aleja
  y queda el once. El dibujo, en `js/ideal-video.js`, con las piezas de `js/panyqueso-video.js`. Se guarda en
  `pfc:ideal:ediciones` y las fotos en `ideal:<edición>:<puesto>:a`. Los suplentes (PF, 22/12/2026), hasta 4: se suman en
  la edición con «+ Suplente» (`suplentes: [{ id: 'sup-…', nombre }]`, su foto va con ese id) y se pueden nombrar en
  cualquier momento, con su botón, aparte de LO DIJO. No se ven hasta que los nombra: la cámara va y aparecen abajo a la
  izquierda, con «SUP», enfrente del DT (`fichasSuplentes`). En la ronda van en `duelos` después del DT, y `suplentes` dice
  cuántos son; las marcas quedan en el orden en que los dijo, y la cámara lo sigue (`tiemposIdeal`, `esperaIdeal`). Con
  los once completos y un suplente sin nombrar, la cámara espera en el último. La ronda (juego `ideal`) lleva lo mismo que la del
  pan y queso con un equipo, `titulo` y `entra` (cuándo entra la cancha); cada marca es `{ k }`, el lugar.
  **Cambiar el orden y cambiar de puesto** (PF, 28/12/2026: «quiero poder modificar el orden de los jugadores»; las dos
  cosas). En «Los jugadores», el botón «Cambiar el orden» pone a cada jugador en un renglón con su número. Con ↑ y ↓ se
  cambia **en qué orden los nombra**: la cámara los espera así y cada jugador sigue en su puesto; se guarda en la edición
  como `orden` (los lugares de la formación, uno por uno) solo si no es el de siempre, y lo llevan la ronda y el juego
  (`ordenIdeal`, en `js/ideal-video.js`, usa `r.orden` si vale; si no, el de siempre). El DT va siempre al final y a los
  suplentes los nombra cuando quiere. «Volver al orden de siempre» lo saca; al cambiar de formación también vuelve el de
  siempre, porque los lugares son otros. Con «Cambiar de puesto» **el jugador pasa a otro lugar** (o al banco), con su
  nombre y sus fotos (la recortada y la subida entera, que cambian de lugar en una sola operación: `cambiarFotos`, en
  `js/rondas.js`); si ahí había otro, cambian entre ellos. Lo trae el motor (`MOTOR_IDEAL.ordena`): el pan y queso no lo
  tiene. Las ediciones y las rondas de antes no cambian. Lo prueba `pruebas/tmp/v28/orden.mjs`.
  **La insignia del equipo puede ser una foto cualquiera** (PF, 29/12/2026: «en este caso no va ni una bandera ni un escudo,
  sino la foto de alguien»; vale también para los dos equipos del pan y queso). En «El equipo» hay tres opciones: Bandera,
  Escudo y **Foto**. Con Foto aparece un círculo que lleva a «La foto del equipo», la misma pantalla que la foto de un
  jugador (se sube o se elige de la biblioteca del taller, y se acomoda), sin nombre ni placa. En la edición queda
  `foto: true` en el equipo, y la imagen va con las fotos de la edición (`claveInsignia`: `<juego>:<edición>:equipo0:a`, y
  `equipo1:b`), así viaja con ella. A la ronda va adentro, como las de los jugadores (`equipos[k]`: `tipo: 'foto'`, `img`
  con la imagen), y llena el círculo como una bandera. «Traer lo que cambié en la edición» se la lleva a una ronda ya
  guardada. Lo prueba `pruebas/tmp/v29/insignia.mjs`.
- <a id="juego-quien-es-mas-grande"></a>**¿Quién es más grande?** (`#/parejas`, PF, 24/12/2026): parejas de escudos, todas a la vista desde el primer cuadro; en cada
  una el hincha dice cuál es más grande: el elegido crece y pasa adelante, el otro queda en gris («Iguales»: los dos en
  color). Es un formato aparte, con su motor completo. Pantallas en `js/parejas.js`: las ediciones; cada edición (hasta 16
  parejas, libres o de «Los clásicos de siempre»; las que se van armando se recuerdan y se suman con un toque; en qué orden
  se preguntan: las de arriba al final, las de arriba primero o elegido a mano; y el título), el juego acostado y cargar un
  video. La edición es distinta en cada dispositivo: en la compu, la lista y la vista previa lado a lado, y se arrastra; en
  el celular, la vista previa es el editor: se toca una pareja y se abre lo que se le puede hacer. Se guarda en
  `pfc:parejas:ediciones` y `pfc:parejas:usadas`. El dibujo, en `js/parejas-video.js`: cuatro renglones como mucho
  (`renglones`), escudos emparejados por superficie y sin borde agregado, el gris hecho punto por punto (Safari no tiene
  filtros en el lienzo). La ronda (juego `parejas`) lleva `parejas` como se ven, `orden` (los lugares en el orden en que se
  preguntan), `titulo`, `texto`, `tituloK` y `tituloY` (su tamaño y su altura, a mano), `entra` y `fin`; cada marca es
  `{ k, cat, momento, aparece? }`: el lugar de la pareja, a cuál eligió (0, izquierda; 1, derecha; 2, iguales) y cuándo se
  enciende. Está todo puesto desde el primer cuadro, siempre. El título se cambia en la edición, en Ajustes de la ronda y en
  la pantalla con el video de la cámara (`retoques`, en `js/juegos-ronda.js`: barras y opciones que cada juego puede tener).
- <a id="juego-5-4-3-2-1"></a>**5, 4, 3, 2, 1** (`#/cuenta`, PF, 24/12/2026, con un video suyo de ejemplo): una pirámide de 15 círculos, 5 abajo y 1 arriba. El
  que pregunta dice «cinco, cuatro, tres, dos, uno» y cada fila tiene su consigna (cinco jugadores de…, cuatro estadios…): cada
  respuesta llena un círculo con su gráfica. Es un formato aparte, con su motor completo. Se marca sobre un video ya
  grabado, mirándolo, o se juega en la cancha (`#/cuenta/<edición>/jugar`, con el celular acostado, desde el 24/12/2026): a la
  derecha, un botón grande dice lo que sigue («5», «4»… «EMPIEZA LA FILA DE 5», con su consigna, y «BIEN») y NO SUPO; abajo,
  VOLVER y TERMINAR; con las 15, termina solo. El tanteo cuenta las que supo. Las respuestas son libres: mientras se juega, cada
  una sale con la gráfica que tenga la edición en ese lugar o, si no tiene, con el tilde; después se cargan en la edición y se
  traen desde Rondas. Las marcas de las dos formas pasan por las mismas cuentas (`hasta`, `sigue` y `rondaDeMarcas`). Pantallas en `js/cuenta.js`: las ediciones; cada edición, con dos
  cosas para editar sobre la misma vista previa: **los círculos** (el diseño de cada fila: un club, con sus colores o con su
  escudo; una bandera; un color, con los dibujos del aro del taller, `js/dibujos-aro.js`; o una imagen propia; un círculo puede
  ir distinto al resto de su fila, y «Poner este diseño en todas las filas»; y la consigna de la fila, lo que se dice en ella) y
  **las respuestas** (la gráfica y el nombre de
  cada una, en el orden en que se llenan: de la biblioteca del taller, una foto subida, un escudo o una bandera; se suman varias
  del taller de una vez, van a los círculos libres, y se ajustan en el taller sin salir). «Ver cómo queda» pasa la animación
  entera con tiempos de ejemplo. La edición es distinta en cada dispositivo: en la compu, las listas de las filas y de las
  respuestas al lado de la vista previa, y la hoja se abre a la izquierda para ver el cambio; en el celular, la vista previa es
  el editor: se toca un círculo y se abre lo que se le puede hacer. Desde el taller, «Usar en un juego» lleva la tanda a una
  edición. Se guarda en `pfc:cuenta:ediciones` y, en el almacén de fotos, `cuenta:<edición>:<id>` (la gráfica de cada
  respuesta), `cuenta:<edición>:fila<f>` y `cuenta:<edición>:bola<k>` (las imágenes propias de los círculos). El dibujo, en
  `js/cuenta-video.js`: la pirámide entera desde el primer cuadro, apagada; el número de cada fila aparece cuando lo dice y se
  queda (uno solo, en el medio de la fila, en Montserrat derecha y amarillo, los cinco del mismo alto y nunca más grandes que
  la bola: `altoNumero`); se van juntos cuando arranca la primera consigna; cada fila se enciende cuando arranca la suya (el
  círculo que sigue brilla y las de arriba quedan opacas); cada respuesta crece con su nombre y se acomoda; si no supo, el
  círculo rojo con la cruz blanca; sin gráfica, la bola con un tilde. Arriba no va nada: la consigna va en los subtítulos, y
  sale sola: al cortar el video, la de cada fila se pone como subtítulo general donde empieza la fila, repartida con el sonido
  y, como mucho, hasta su primera respuesta (`frases`, en `js/juegos-ronda.js`, y `ponerFrasesDelJuego`, en
  `js/camara-subtitulos.js`: una sola vez; la que se saca no vuelve, `camara.frasesPuestas`; sin lugar para leerla, no se pone).
  Después se corrige como cualquier subtítulo. La
  ronda (juego `cuenta`) lleva `bolas` (15: cómo es el círculo de cada lugar), `puestos` (15: la gráfica y el nombre de cada
  respuesta, o null), `consignas` (5: lo que dice en cada fila), `cuenta` (cuándo dice cada número), `salen` (cuándo se van; sin marcar, con la primera fila), `entra` y
  `fin`; cada marca es `{ k, cat, momento, aparece? }`: el lugar, si la dijo (0) o no supo (1) y, en la primera de cada fila,
  cuándo se enciende la fila. «Cargar video» usa su propio panel (`libre`, en `js/cargar-video.js`): un botón grande dice lo
  que sigue («5», «4»… «EMPIEZA LA FILA DE 5», «BIEN») y se toca en el momento, con la tecla 1; «NO SUPO», con la 2. En
  Rondas, la primera respuesta trae además cada número y cuándo se van, para correrlos (`extras` con `poner`, y
  `otrosTiempos` para pasarlos al tiempo del video cortado, en `js/juegos-ronda.js`).
- <a id="juego-mano-a-mano"></a>**Mano a mano** (`#/duelos`, PF, 21/12/2026), para «el mejor defensor que enfrentaste»: dos gráficas, una a cada
  lado; el hincha dice cuál es mejor, el otro se va y por la derecha entra el siguiente, hasta que queda uno. Es un
  formato aparte, con su motor completo. Pantallas en `js/duelos.js`: las ediciones; cada edición (los jugadores en
  orden, con ↑ ↓ y ×: los dos primeros son el primer duelo; la flecha, con uno a tres colores y un dibujo como el aro de
  una gráfica del taller, y el color del borde; los nombres, cada uno con los colores del aro de su gráfica, que se
  leen de la imagen (`placaDeGrafica`) y se pueden cambiar de a uno, o iguales para todos; y cuántas tandas de a dos pasan en
  la presentación, con la vista previa); sumar varios de la biblioteca del taller de una vez, en el orden en que se
  tocan (o desde el taller, La tanda › «Usar en un juego»: a una edición nueva o a una que ya está); la gráfica de uno (de la biblioteca, `graficaDelTaller` en `js/taller-juegos.js`, tal cual: la foto con su aro, o
  subida: el PNG del taller o de Canva); el juego acostado (a la derecha, un botón por cada uno, con su gráfica, VOLVER
  y TERMINAR) y cargar video (1, el de la izquierda; 2, el de la derecha; A, cuándo entra el de la derecha). Se guardan
  en `pfc:duelos:ediciones` y las gráficas (768 px, transparentes afuera del aro) con las claves
  `duelos:<edición>:<jugador>`. El dibujo, en `js/duelos-video.js` (lo aprobado en las maquetas): las gráficas, tocando
  los márgenes de los costados de la plantilla de portada (46 y 1034 de 1080), con el nombre que termina en la parte de
  abajo del círculo; al elegir cae la flecha como un sello (una V acostada que se abre hacia el elegido, siempre encima
  de las dos); si gana el de la izquierda, el de la derecha sigue de largo y entra el siguiente; si gana el de la
  derecha, los dos se corren juntos a la izquierda; al final el que quedó va al centro. La presentación pasa de a dos,
  sin nombres, con la flecha girando en el medio, y al final entran los del primer duelo. En la cancha (1920 × 1080) y
  el video sin fondo (transparente o magenta, en 4K, con escala y altura). La ronda (juego `duelos`) lleva
  los jugadores con sus gráficas (y `placa`, si se eligió a mano), `flecha`, `placas`, `placa`, `tandas`, `desde` (cuándo arranca la presentación; vacío, sola) y
  `presentacion` (los que pasan, elegidos en Rondas como en «¿Se va o se queda?»); cada marca es `{ k, cat }`: el duelo y
  a quién eligió (0, el de la izquierda; 1, el de la derecha), con `aparece` si se eligió cuándo entra el de la derecha.
  Los dibujos del aro están en `js/dibujos-aro.js`, para la flecha y el taller. La flecha y los nombres pueden tomar los
  colores de una bandera o de un escudo (`js/colores-de.js`, que los lee de la imagen): se aplican solos y quedan al
  lado de cada campo para probar otras combinaciones. En la compu, la edición (y las de Pan y queso, 11 ideal y Censo de
  hinchas: la clase `edicion-ancha`, en `css/app.css`) va en columnas con la vista previa fija
  (tres desde 1500 px de ancho) y el orden también se cambia arrastrando el número de cada jugador.
  La flecha puede ser la misma siempre o, con «Según quién gana» (`flechas: 'propias'`), la del que ganó cada duelo:
  sale de la bandera de su país en el taller o del aro de su gráfica, y se cambia a mano la que se quiera (`flecha`, en el
  jugador); la de la edición queda para la presentación. En una ronda ya guardada se cambia
  en Rondas («La flecha»), donde también se trae lo que cambió en la edición, sin tocar las marcas. Los colores se le pueden poner a varios nombres (o flechas) a la vez (Cmd o Shift + clic; en el celular, «Elegir varios»). La foto
  de cada uno se ajusta sin salir: abre «Ajustar» del taller con los de la edición (`ajustarDesdeJuego`, en
  `js/taller-ajustar.js`; la tanda del taller queda como estaba) y, al volver, se arma de nuevo la gráfica de los que cambiaron.
  Cada jugador guarda en `taller` de quién es su gráfica; si no lo tiene, se busca por el nombre o por la imagen. En
  «Franjas», `franjas` dice cuántas (de 2 a 12, alternando los colores; sin elegir, una por color), acá y en el taller.
- <a id="juego-califica-del-1-al-10"></a>**Calificá del 1 al 10** (`#/calificar`, PF, 22/12/2026), para «calificá a los argentinos que pasaron por Nacional»:
  los jugadores entran de a uno, el hincha dice la nota y se van acomodando en una grilla con su número; al final quedan
  ordenados, de mayor a menor. Es un formato aparte, con su motor completo. Pantallas en `js/calificar.js`: las
  ediciones; cada edición (los jugadores en orden, hasta 30; la consigna, un renglón por línea; cuántos pasan en la
  presentación; la grilla: si se ordena al final y cuántas filas; y los colores de los nombres, también de una bandera o
  un equipo, con la vista previa); el juego acostado (a la derecha, un botón por nota, SIN NOTA, VOLVER y TERMINAR) y
  cargar video (1 a 9, 0 para el 10, O para el 11, S sin nota; A, cuándo entra). Lo de elegir las gráficas (sumar varias
  del taller, la de uno, ajustarla), arrastrar el orden y cambiar al que va mientras se marca un video es lo mismo de
  «Mano a mano», y está una sola vez, en `js/graficas-edicion.js`. Se guardan en `pfc:calificar:ediciones` y las gráficas
  con las claves `calificar:<edición>:<jugador>`. El dibujo y los tiempos, en `js/calificar-video.js` (lo aprobado en la
  maqueta 4): la presentación usa `xPresentacion`, la misma de Grande, Mediano, Chico; cada uno entra por la derecha en
  20 cuadros y se para en el centro, encima de los que ya tienen nota; el número aparece en el medio y queda en el medio
  y grande al achicarse; el nombre se va; el que sigue entra recién cuando el anterior casi llegó a su lugar. La grilla
  va siempre pareja (`filasParejas`: 13 → 4 + 5 + 4; 10 → 5 + 5) y lo más grande que entre. Colores: verde de 7 para
  arriba, amarillo de 4 a 6 y rojo de 1 a 3. La ronda (juego `calificar`) lleva `jugadores` con sus gráficas, `consigna`,
  `placa`, `pasan`, `presentacion`, `ordenar`, `filas`, `desde` y `cierra` (cuándo va a su lugar el último); cada marca es
  `{ k, cat }`: el jugador y la nota (0 a 10 para 1 a 11; 11, sin nota), con `aparece` si se eligió cuándo entra. En
  Rondas, «Ajustes › Al final» cambia si se ordenan y trae lo que se cambió en la edición, sin tocar las notas.
  **Los medios puntos** (PF, 22/12/2026; «siete y medio»): «Y MEDIO» se lo pone a la última nota, y con otro toque se lo
  saca; en la cancha, también después de la última; al cargar un video y en Rondas, con la coma. En la marca es medio más
  (`cat: 6.5` es un 7,5; del 1,5 al 10,5: `conMedio`). **El promedio**: con «Al final, el promedio arriba» (en la edición o
  en Rondas, `r.promedio`; de entrada, no), sale arriba de la grilla cuando ya quedaron ordenados.
- <a id="juego-censo-de-hinchas"></a>**Censo de hinchas** (`#/censo`, PF, 21/12/2026), para «¿de qué equipo sos?» a 100 personas: no se juega en la
  cancha, se arma sobre el video ya cortado con todas las respuestas juntas. Es un formato aparte, con su motor
  completo. Lleva dos contadores: el de las personas («37/100») sube solo cuando aparece cada una, y el de cada equipo,
  cuando lo nombra. A las personas las encuentra `js/cortes.js`: reproduce el video sin sonido, más rápido, y compara
  cada cuadro con el anterior (cada corte es una persona; si la compu saltea cuadros, baja la velocidad sola). Pantallas
  en `js/censo.js`: los censos; cada censo (el video, los equipos de las teclas 1 a 9, cuántas personas, cuántos escudos
  por fila y en total) y la de marcar: el video con la gráfica encima se frena en cada persona y se toca su equipo (1 a 9,
  0 de ninguno, una letra busca otro, + otro en la misma toma, ↑ ↓ para corregir una de atrás). Todo se recalcula desde
  las marcas. Se guardan en `pfc:censo:ediciones` (sin el video: para seguir se vuelve a elegir el mismo) y los ajustes
  de la pantalla en `pfc:censo:marcar`. El dibujo, en `js/censo-video.js` (lo aprobado en la maqueta): los escudos
  ordenados por votos (empatados, primero el que llegó antes); con los lugares llenos, un equipo nuevo reemplaza al
  último que tenga un solo voto, de derecha a izquierda, y el que vuelve entra con lo que ya sumaba; el número
  del que ya ganó queda amarillo desde el voto que lo define: cuando al segundo no le alcanza ni con todos los que faltan
  para la meta (`js/ganador.js`, PF, 22/12/2026; sin meta, al final; empatados, ninguno). El video sale sin fondo (transparente o magenta, en 4K, con escala y altura) y
  arranca en el segundo 0 del video cargado, así calza solo encima. El escudo y su número apoyan en la
  misma línea (el borde negro del número incluido), sin contar el aire transparente del archivo (`pieDe`). La ronda (juego `censo`) lleva `equipos`, `cortes`,
  `meta`, `porFila`, `max` y `fin`; cada marca es `{ k, cat }`: la persona y su equipo. Los números usan
  `fonts/montserrat-numeros.woff2` (Montserrat 900, solo los números; licencia en `fonts/OFL-Montserrat.txt`).
- <a id="juego-versus"></a>**Versus** (`#/versus`, PF, 22/12/2026), para «¿Messi o Cristiano?» a 100 personas: dos círculos fijos con sus votos
  arriba, calcado del que PF armaba a mano. Como el censo, es solo para la edición y sobre el video ya cortado. Arranca
  con la pregunta (`titulo`; sale de los dos nombres si no se cambia, y vacía no va), que se funde con los dos ceros en
  `entra` («Números» en Rondas; 0,6 s si no se elige, siempre antes del primer voto); cada número cambia en el momento
  en que la persona elige, sin animación, y el del que ya ganó queda amarillo (`js/ganador.js`: de 100, al llegar a 51).
  Pantallas en `js/versus.js`: la lista, los datos (los dos, con su gráfica del taller o subida; la pregunta; cuántas
  personas) y la gráfica de uno. La de marcar es la del censo (`abrirMarcar`, en `js/censo.js`) con el motor del versus:
  1 el de la izquierda, 2 el de la derecha. El dibujo, en `js/versus-video.js`. Se guarda en `pfc:versus:ediciones` y las
  gráficas con las claves `versus:<versus>:<a|b>`. La ronda (juego `versus`) lleva `jugadores`, `titulo`, `meta`, `entra`
  y `fin`; cada marca es `{ k, cat }`: la persona y a quién eligió (0 izquierda, 1 derecha). La pregunta usa
  `fonts/montserrat-titulos.woff2` (Montserrat 900, mayúsculas, números y signos).
- <a id="juego-donde-jugaron-juntos"></a>**¿Dónde jugaron juntos?** (`#/juntos`, PF, 20/12/2026): otro juego de ediciones (`MOTOR_JUNTOS`, en `js/falta-ediciones.js`),
  donde cada uno de la lista es una pareja: dos nombres (`j.nombre` y `j.nombre2`), dos fotos comunes (claves
  `falta:<ed>:foto:<j>` y `falta:<ed>:foto2:<j>`, enteras hasta 1800 de lado; se suben o, con «De tu taller», se trae la
  foto original de un jugador de la biblioteca del taller de gráficas, sin el círculo: `elegirDelTaller`; en los otros tres, que
  llevan al jugador recortado, «De tu taller» trae su PNG sin fondo si lo tiene o, si su foto tiene fondo, su gráfica del
  taller en círculo, desde el 25/12/2026) encuadradas en su figurita (`j.cuadro` y
  `j.cuadro2`: `{ x, y, z }`, ver `recorteDe`) y un solo club, el que hay que adivinar, con su color (`j.color`; si no
  se elige, sale del escudo). El dibujo, en `js/juntos-video.js`: dos figuritas inclinadas una hacia la otra y un
  escudo negro con «?»; con ACERTÓ se acercan, el escudo gira como una moneda y aparece el del club, los bordes se
  pintan del color del club y salta «¡ACERTÓ!»; si no sabe, «DEJALO EN LOS COMENTARIOS». De una pareja a la otra, el
  escudo se va para arriba y las figuritas se dan vuelta (se ve el dorso). En la cancha (`dibujarJuntosCancha`) va
  sobre un tablero genérico, siempre igual (el gris de siempre y el marco liso del color del borde: la edición no
  tiene fondo ni marco para elegir); el video (`dibujarJuntosVideo`, ronda `juntos` en
  `js/juegos-ronda.js`) sale sin fondo, transparente o con fondo magenta en 4K, para encima de la grabación, con su
  escala y su altura como Grande, Mediano, Chico. Sus colores, en la edición: `tonos.borde`, `tonos.bordeSi` (si no
  está, el del club), `tonos.incognita`, `tonos.incognitaBorde`, `tonos.acerto` y `tonos.acertoLetra`.
- <a id="juego-los-rotulos-de-los-costados"></a>**Los rótulos de los costados** del juego acostado (el nombre corto de la edición o del club): nunca pasan el ancho de
  su columna (`encajarRotulos`, en `js/pantalla.js`): se achica la letra hasta 7 px y, si no entra, se corta.
- <a id="juego-en-los-tres-juegos-de-ediciones"></a>**En los tres juegos de ediciones** (PF, 19/12/2026): un **fondo del ACERTÓ**, que entra fundiéndose cuando acierta, en
  la edición (clave `falta:<edición>:fondo-acerto`) o propio de un jugador (`…:fondo-acerto-jugador:<jugador>`), al
  mismo porcentaje que el fondo de antes (en la ronda, `r.fondoAcerto` y `cc.fondoAcerto`). Y el **marco y los colores
  propios de un jugador** (`j.estilo`): copiados enteros de otra edición (`{ tonos, marco, desde, nombre }`; si esa edición
  tenía una bandera subida, se copia a `…:bandera-jugador:<jugador>`) o elegidos uno por uno en «Su marco y colores» (PF,
  22/12/2026: «hacer cada color personalizado, para cada una de las gráficas»), con los mismos controles que en la edición
  (`htmlMarcoColores`). Lo que se toca es solo de él, por grupo (el marco, la placa del nombre, el cartel del monto): al
  tocar un color, los otros de ese grupo quedan como se ven, y los grupos que no se tocaron siguen a la edición aunque
  después cambie. En `j.estilo` va `mano`, los grupos que son suyos, y `tonos` y `marco` completos. «Como la edición» suelta
  un grupo y «Volver a los de la edición», todo, con «Deshacer». En la ronda, `cc.estilo` ya resuelto con su bandera, y lo
  dibuja `deCarrera` (`js/falta-video.js`). En la cancha de falta, el marco es el color liso, como siempre.
  En una ronda ya grabada, Rondas › Ajustes › «Cambios de la edición» trae el marco, los colores, los fondos, las fotos y
  los nombres como están ahora en la edición (`aspectoDeFalta`, en `js/falta-ediciones.js`; `aspecto`, en `js/juegos-ronda.js`): las
  marcas y el equipo que se tapó no se tocan, y se puede deshacer.
- <a id="juego-traer-lo-que-cambio-en-todos-los-juegos"></a>**Traer lo que cambió, en todos los juegos** (PF, 22/12/2026: «sumalo a todos los juegos, a todas las ediciones»): en una
  ronda ya grabada, Rondas › Ajustes › «Cambios de la edición» trae lo que se ve (colores, letras, fotos, gráficas,
  nombres, títulos) como está ahora. Las marcas no se tocan, y se puede deshacer (`SE_DESHACE`, en
  `js/rondas-base.js`). Es `aspecto` en `js/juegos-ronda.js`: cada juego trae lo suyo con su función
  (`aspectoDeOnce`, `aspectoDeFormacion`, `aspectoDeCenso`, `aspectoDeVersus`, `aspectoDeCategorias`…), que se carga
  recién al tocar el botón. Los que no tienen ediciones (campeones, carreras, el Top y ¿Se va o se queda?, con `datos`)
  traen lo de la app: «Traer lo que cambió». En el Top, si con los números nuevos cambia el orden, la lista se acomoda y
  cada marca sigue siendo del mismo. En los formatos de categorías, las gráficas y los nombres van por su clave, y lo del
  paso 1 (placa, colores, título) solo si ahí siguen elegidos los mismos (la mitad o más). Un juego nuevo lo trae también.
- <a id="juego-tomar-los-colores-de-una-bandera-o-de-un-club"></a>**Tomar los colores de una bandera o de un club** (`js/colores-de.js`; PF, 22/12/2026: «la opción de elegir o bandera o
  club, porque capaz que yo me quiero inspirar en los colores de un club»): se elige en una hoja con «Todo», «Banderas» y
  «Clubes» (las de `banderas/` y los de `escudos-pf/`, por carpeta) y buscador, y sus colores principales, leídos de la
  imagen, quedan al lado de cada color para tocar. Tocando un punto de la imagen, ese tono va al color marcado (el del anillo
  verde) y la marca pasa al siguiente. En un jugador, sus clubes están a mano. Si la letra iba a quedar del mismo color que
  su fondo, se cambian entre ellos. Está en las ediciones y en cada jugador (`js/falta.js`), en Más grande o más chico, Mejor
  o peor y la pirámide (`js/categorias.js`), en Mano a mano, en Calificá y, para la flecha, en Rondas.
- <a id="juego-el-top"></a>**El top.** Elegís el club, la lista (los goleadores de Central desde 2020, hecha a mano, y las de MapaFut: goleadores,
  más partidos y DT de los 9 clubes, por época; ver «Actualizar los tops»), cuántos nombres
  (5, 7 o 10; si hay empate en el último lugar entran todos) y el reloj. Con el celular derecho: lo que se graba es
  el cuadro de arriba, de 1080 × 1080, con el escudo, la placa y las filas; abajo, afuera, los nombres para tocar.
  El reloj arranca con el primer nombre o con el botón. Al terminar, los que faltaron aparecen en gris.
  Las listas están en `js/listas.js`, con una nota de cómo se armó cada una. Cada lista es una tarjeta: arriba se toca
  para jugar y abajo, apagados y en un renglón, «Cargar video», «Elegir» y «Corregir» (PF, 21/12/2026: sueltos en verde
  resaltaban demasiado); si se eligió o se corrigió a mano, lo dice una etiqueta al lado de las fechas. «Corregir»
  suma o resta a mano (por ejemplo, un gol de hoy): la lista se reordena sola, queda en ese celular y anda sin señal.
  Con el MICRÓFONO prendido (el botoncito MIC queda arriba, al lado de volver), cada hincha queda como ronda guardada:
  al terminar, MARCAR (al lado de BAJAR) lleva a la pantalla de marcar. El reloj baja justo cada segundo desde que
  arranca, para que coincida con el del video limpio.
- <a id="juego-los-ultimos-7-campeones"></a>**Los últimos 7 campeones.** El hincha nombra a los últimos 7 campeones de Primera, torneos jugados y sin la
  tabla anual. Se juega con el celular acostado: lo que se graba es el 16:9 del medio, con la copa de fondo y 7
  casilleros con el torneo y el año. Cuando acierta, tocás ese casillero y se destapa el escudo; si tocaste mal,
  tocalo de nuevo. A los costados, afuera: volver, ARRANCAR/TERMINAR/OTRO HINCHA y, al final, la pista de efectos
  y MARCAR, que lleva a la ronda guardada (ver «Rondas guardadas y video limpio»).
  La lista está en `CAMPEONES`, en `js/listas.js`; la foto de fondo, en `img/campeones/fondo.webp`.

<a id="sec-pista-de-efectos"></a>

## Pista de efectos

En la cancha los efectos no suenan: el iPhone no deja que un sonido quede en la grabación de pantalla sin salir
por el parlante. La página anota cuándo pasó cada cosa, y en la pantalla del resultado, bajo EFECTOS, BAJAR y ENVIAR
dan un archivo de audio, `efectos-<club>-<fecha>-<hora>.wav`, con el sonido de acertó, no supo, tiempo, los últimos
segundos del reloj, el paso a la siguiente y el pop de ¿Se va o se queda?, cada uno en su lugar. VOLVER saca de la
pista el sonido que deshace.

<a id="sec-rondas-guardadas-y-video-limpio"></a>

## Rondas guardadas y video limpio

Se guardan las rondas de «Los últimos 7 campeones», de «El top», de «¿De quién es esta carrera?» y de «¿Se va o se queda?» (en la carrera, al llegar al
resultado, con cuándo apareció cada carrera y cada respuesta; MARCAR aparece en la columna de la izquierda). Lo que
cambia de un juego a otro (cómo se dibuja, qué se marca, qué sonidos van) está en `js/juegos-ronda.js`. En la
carrera, cada respuesta se marca entre que aparece su carrera y que aparece la siguiente, y el video
(`js/carrera-video.js`) copia el tablero del juego con sus animaciones, hasta 4 segundos después del resultado.
Desde el 18/12/2026 tiene lo mismo que falta, en su propio motor: las cuatro transiciones entre jugadores (se elige en
Ajustes; sin elegir, «sale y entra»; «corte» es como era antes, idéntico píxel por píxel), la raya punteada
«aparece» para correr cuándo entra cada carrera (salvo la primera) y la tecla A. La franja del barrido va del color
del club.

**Guardar en Archivos.** Baja la ronda entera (con su audio y sus gráficas) en un `.json`. En la compu va directo a
Descargas y lo dice abajo del botón; en el celular, con Compartir. Se abre en otro equipo con «Abrir una ronda
guardada en Archivos».

**Borrar una sola.** Cada ronda de la lista tiene su tachito (en la compu, arriba a la derecha de la tarjeta, más
fuerte al pasar el mouse; en el celular, a la derecha). Pregunta antes. Abajo, en la compu, una barra: «Abrir una
ronda guardada» a la izquierda y los de borrar a la derecha.

**Lo que falta.** Cada juego dice qué gráficas faltan (`faltan(r)` en `js/juegos-ronda.js`): en la grilla, la de antes
de los que quedaron solo con el nombre, la del SÍ o el jugador que nombró de los que contestaron que sí, y el segundo
jugador si se marcó OTRO; en Leyenda, Ídolo, Crack, las fotos que faltan. En la lista de rondas aparece «Faltan N
gráficas» y, antes de ARMAR VIDEO, cuáles son. Se puede armar igual: van con el círculo del nombre.
Fotos: en una ronda de la carrera, «Poner foto» elige una imagen del celular (se achica a 700 px; mejor un recorte
en PNG con fondo transparente). Va en la ronda y queda guardada en el celular para ese jugador (IndexedDB,
almacén `fotos`): la próxima vez sale en el juego, negra hasta que el hincha acierta.
En «¿Se va o se queda?», la ronda se guarda 4,6 s después de la última elección (si se deshace antes, se espera a
que vuelva a terminar; si se deshace después, se guarda de nuevo encima, con el mismo nombre). Cada marca es una
elección. El video (`js/svsq-video.js`, PF, 21/12/2026) es el cuadro del juego, pensado para la edición: sin los
botones. Sale sin fondo, en 4K (transparente o magenta): el cuadro con la escala y la altura de «Tamaño
y lugar de la gráfica» en Rondas (de entrada, 80 %; se recomienda de 75 a 80 %; en CapCut se deja en 100 % y 0) y las caras entrando y saliendo desde el borde de la
pantalla, así no quedan cortadas en el borde del cuadro. La vista previa de Rondas muestra el cuadro solo. Arranca con la presentación (`r.desde`, «Arranca» en Rondas): las caras, grandes y sin
nombre, pasan de derecha a izquierda como en «Mejor o peor» (pasan las que entren antes de que el primero tenga que
estar en el centro). En Rondas, «1 · Presentación» elige cuáles y en qué orden (`r.presentacion`, los ids), igual que
en los formatos de categorías; sin elegir, pasan los que se eligen después del primero, 6 como mucho. «Entra» de cada
jugador (`a.aparece`) elige cuándo llega al centro: si entra más tarde, mientras tanto se va el velo y se ve la tabla
entera. En la fila, las que ya están se corren y se achican de a poco mientras llega la nueva. En «1 · Presentación»
(también en los formatos de categorías), cada cara o escudo se toca para cambiarlo de lugar (◀ Antes, Después ▶,
Primero) o se arrastra en la compu. Después entra el primero; en cada elección el aro se pinta de
verde o de rojo, salta el sello ✓ / ✗, la cara vuela a su fila (que se prende y le deja lugar) y el color se va
despacio; el que sigue entra desde la derecha. Cada elección va cuando su jugador ya llegó al centro (al menos 0,5 s
después de la anterior: si el hincha contestó más rápido, se corre lo justo). Suena un woosh por cada cara de la
presentación y el pop en cada elección. Dura hasta 2,5 s después de que aterriza la última cara.

En «El top», igual que en los campeones: cada marca es un nombre que dijo, y en su momento su fila se destapa con la
barra del club y da el saltito del juego; la cuenta sube y el reloj baja como en el juego, y al terminar los que
faltaron aparecen en gris. El video (`js/top-video.js`) copia el cuadro de 1080 × 1080, hasta 2 s después del final.

En «Los últimos 7 campeones», cada hincha queda guardado en el celular al terminar: los toques, la pista de efectos
y, si el MICRÓFONO está prendido, lo que escuchó el micrófono desde 4 segundos antes de la pantalla marca. Se abre desde
MARCAR o desde «Rondas guardadas», en el inicio. Ahí se marca cuándo dijo cada respuesta, como en CapCut: se lleva el
cursor amarillo hasta donde dice el nombre y se toca «Poner acá» (M), o se agarra la marca y se arrastra; o con
«Volver a marcar todas, escuchando», que pasa la ronda y se toca AHORA en cada nombre.
«Efectos» calla el «correcto» y los demás al escuchar, para oír bien dónde dice el nombre. En compu, la pantalla de
marcar va en dos columnas (el tablero y la onda a la izquierda, lo demás a la derecha) y entra entera, sin bajar: el
tablero se achica lo que haga falta. En la onda de cerca, clic o arrastrar mueve el cursor (no la marca); la marca se
corre solo agarrándola (con el mouse encima aparece ↔), y al soltar se guarda; la ruedita corre la onda, y − y + (o pellizcar en el trackpad) la
alejan y la acercan, de 0,8 s a toda la ronda. Las otras respuestas que se ven van en gris. En la onda de
arriba, clic lleva el cursor a ese momento (y elige el acierto más cercano), arrastrar recorre la ronda y doble clic la
pasa desde ahí. Debajo del tablero, los mandos: el tiempo, ⏮ (todo desde el principio), un cuadro para atrás o para
adelante y el botón verde (o Espacio), que pasa desde el cursor y pausa ahí mismo. Teclado: ← y → mueven el cursor de a
un cuadro (con Mayús, 10), M pone la respuesta en el cursor, A cuándo aparece, ↑ y ↓ cambian de respuesta (marcando,
Espacio es AHORA). Cmd + Z (o «Deshacer») vuelve atrás hasta 60 cambios, y con Mayús los rehace: marcas, quién ganó,
presentación, flecha y ajustes, mientras la ronda está abierta; «Volver a marcar todas» es un solo paso, y al cambiar
una foto se empieza de nuevo. Los dos botones, «Deshacer» y «Rehacer», van con su nombre arriba de la onda de cerca (PF,
29/12/2026: en el celular «Deshacer» era un ícono solo entre los demás y «Rehacer» no tenía botón, y no los encontraba). Al elegir una respuesta, el cursor queda 1,5 s antes de su marca, o apenas entró lo suyo, para que
en el tablero se vea esa y no la anterior. Con el dedo, un toque mueve el cursor.

Los pasos van en pestañas (PF, 22/12/2026), iguales en todos los juegos; cada uno muestra solo las que usa:
- «Presentación»: los que pasan, en fila (en «Mano a mano», de a dos), con una cruz para sacarlos, «+ Sumar»,
  «Mezclar», «Ver la presentación», cuándo empieza y «Ubicarla sola»; los que no entran en el tiempo se ven apagados.
- «Respuestas»: una por renglón, con su carita o su escudo (`mini` en `js/juegos-ronda.js`; las mismas caritas van arriba
  de la onda). La elegida se abre: qué fue (en «Mano a mano», quién gana) y sus momentos, cada uno con «Poner acá».
- «Ajustes»: las fotos o las gráficas y las cajas que se abren (transición, flecha, tamaño y lugar, woosh, colores).
  Si falta alguna gráfica, lo dice la pestaña.
- «Video»: el formato, ARMAR VIDEO (la pestaña muestra cuánto va) y, ya armado, BAJAR VIDEO, BAJAR EFECTOS y los pasos
  en CapCut; en el celular, solo ENVIAR VIDEO y ENVIAR EFECTOS (BAJAR dejaba una copia en Archivos › Descargas). También
  guardar una copia y borrar la ronda.

Las marcas arrancan 0,8 s antes de cada toque. El micrófono anda solo mientras se está en la pantalla del juego: se
prende al tocar «A jugar» y se apaga al salir, una vez guardada la última ronda. ARMAR VIDEO saca
`limpio-campeones-<fecha>-<hora>.mp4`, el tablero en 4K (3840 × 2160; desde el 23/12/2026, todos los tableros salen al doble) a 60 cuadros por segundo, con cada escudo en su marca y, de audio, el del
micrófono (para Sincronizar con la cámara en CapCut), y `…-efectos.wav`, la pista con cada «correcto» en su marca,
desde el mismo segundo 0. «Guardar en Archivos» saca la ronda entera en un `.json`, que se vuelve a abrir desde
«Rondas guardadas» (por ejemplo, en otro celular). Las rondas van en IndexedDB, no en localStorage, por el audio.
Arriba de la lista dice cuánto ocupa la app entera y de qué es cada parte (la app con sus imágenes, las rondas, las fotos
y la papelera), igual que en «Pistas de efectos» (`js/espacio.js`; PF, 23/12/2026); abajo se pueden borrar de una vez las que ya tienen video, o todas, y al
lado de cada día, las de ese día. Borrar una
ronda se lleva también su audio y su pista de «Pistas de efectos»: no queda nada de ella en el celular (lo que se
bajó o compartió queda en Fotos o Archivos).

Cada pista se guarda sola en el celular mientras se juega, aunque se corte la tanda o se cierre la página. Las últimas
60 están en «Pistas de efectos», desde el inicio, con el club y la hora en que arrancó cada una. Se borran de a una,
con el tachito de cada fila, o todas las de un día, con «Borrar las de este día»; las rondas guardadas tienen su
propia copia y no se tocan.

En la edición va en una pista aparte, debajo de la grabación de pantalla, que puede llevar el micrófono prendido
con el sonido ambiente. Al tocar «A jugar» u «Otro hincha», la pantalla se pone blanca con ▶ EFECTOS durante una
décima de segundo: el primer cuadro en que aparece, en la grabación de pantalla, es el segundo 0 de la pista. Ahí
va el comienzo del archivo de efectos, y de ahí en adelante cada sonido cae solo en su lugar.

Si alguien quiere que además suenen en el celular, en la tanda está «Video y celu».

<a id="sec-con-el-video-de-la-camara"></a>

## Con el video de la cámara

En la pestaña **Video** de cada ronda, además de ARMAR VIDEO, está «Con el video de la cámara» (PF, 22/12/2026): la gráfica
ya puesta encima de lo que grabó la cámara, para ver cómo queda y sacar el video terminado sin pasar por CapCut. Vale para
todos los juegos. Ruta: `#/rondas/<id>/camara`.

**La vista previa, más fluida mientras suena** (PF, 29/12/2026: «¿hay manera de que se vea más fluido?»; en la grabación de
su iPhone, con la gráfica del 11 ideal, la cámara cambiaba unas 17 veces por segundo y la gráfica unas 13). Casi todo el
tiempo se iba en pintar la gráfica con todos sus puntos (en el celular, tres por cada uno que se ve). Ahora la pantalla
mide cada vuelta (`medirVuelta`, en `js/camara-grafica.js`): si mientras suena tarda más de 26 ms de una a la otra, la
gráfica (y la corrección de color, si está) se pinta con menos puntos, por escalones (`LIVIANA`: 1, 0,75, 0,55 y 0,4).
Baja y no vuelve a subir hasta salir de la pantalla, para que no vaya y venga. En pausa se pinta siempre entera, y el
video terminado no cambia: se arma aparte, cuadro por cuadro. Con la compu frenada 4 veces pasó de 15 a 30 vueltas por
segundo. Lo prueba `pruebas/tmp/v29/fluido.mjs`.

**Armar el video: que gaste menos batería y que no se pierda** (PF, 31/12/2026: «¿hay manera de que la exportación se pueda
hacer en segundo plano y/o consuma menos batería?»; y, de entrada, la condición: «bajaríamos la calidad del video final y no
es la idea»). Nada de esto cambia un cuadro del video.

- **La gráfica quieta no se dibuja de nuevo** (`js/grafica-quieta.js`). La gráfica de cada juego va en una capa aparte que se
  pega encima de la cámara. Antes se dibujaba entera en cada cuadro, aunque la cancha estuviera quieta varios segundos.
  Ahora, antes de dibujar, el motor dibuja sobre un «espía» de 1 × 1 punto que anota cada cosa que le piden; si la lista es
  idéntica a la del cuadro que ya está en la capa, y ese cuadro ya se dibujó dos veces seguidas con esa lista, la capa
  queda como está (dos veces, porque el contexto se acuerda de lo que le dejó puesto el cuadro anterior: un motor que no
  pone todo de nuevo podría sacar el primer cuadro de un tramo quieto distinto del segundo; del segundo en adelante ya no
  cambia). Lo que no se puede asegurar no se da por quieto: un lienzo aparte del motor sin anotar (`marcarFija` anota los que se arman una vez y no cambian más), un trazo
  aparte, mirar los puntos, una imagen que todavía no cargó. Los grupos que se borran de a poco (`enGrupo`, en
  `js/sombras.js`) le cuentan al espía lo que llevan adentro. Vale para la vista previa también. En la compu de pruebas, en
  4K, un cuadro quieto pasó de 50 ms a 3 ms de gráfica; cuánto se nota en total depende de cuánto se mueve la gráfica.
  Lo dice el motor: uno que todavía no se comprobó con una ronda de muestra lleva `quieta: false` y se dibuja siempre (hoy,
  ¿Quién es más grande?, 5, 4, 3, 2, 1 y ¿Dónde jugaron juntos?). Lo prueba `pruebas/tmp/v32/quieta.mjs`: con una ronda de
  cada juego, cuadro por cuadro, la capa es idéntica, punto por punto, a otra que se dibuja en todos los cuadros, como antes.
  En GitHub corre también con WebKit, el motor de Safari. Ese WebKit (el de Linux) no dibuja dos veces exactamente igual: uno
  o dos puntos del borde de una figura cambian solos de un dibujo al otro, con la mejora o sin ella (se vio con dos capas de
  la misma historia), así que ahí se aceptan hasta 16 puntos distintos por cuadro, de 518.400. En un iPhone de verdad no se
  pudo medir.
- **La pantalla oscura** (`js/camara-armar.js`): mientras arma, negro puro con el avance, cuánto falta, «Pausar» y
  «Cancelar». En los iPhone con pantalla OLED lo negro casi no gasta.
- **No se pierde lo armado** (`armarSobreCamara`, en `js/camara.js`). Lo comprimido va al archivo de a un grupo entero (de un
  cuadro clave al siguiente: hay uno cada 2 segundos y en cada corte). Si el armado se interrumpe, se tira el grupo que
  estaba a medias, se abre un compresor nuevo y se sigue desde ese cuadro clave. Se retoma cuando: el compresor o la cámara
  fallan o dejan de responder (6 y 5 segundos sin moverse), la cámara entrega muchos menos cuadros de los que tiene, o la
  página estuvo tapada más de 1,5 s sin avanzar nada (el iPhone la congela al salir de la app o bloquear; al volver, los
  cuadros a medio camino no son de fiar). Tres veces seguidas sin avanzar, y se da por perdido, como antes. El tramo
  retomado se comprime de nuevo con el mismo compresor y los mismos cuadros: se ve igual.
- **«Pausar»**: frena en el cuadro siguiente y suelta la pantalla prendida, así se puede bloquear el celular; «Seguir»
  retoma (si en el medio la página estuvo congelada, desde el último grupo entero).
- **En la compu sigue con la ventana atrás**: las esperas del armado ya no usan relojes (`setTimeout`), que en una pestaña de
  atrás van a uno por segundo; lo despiertan el compresor y la cámara, y el turno se cede con `MessageChannel`.
- **Preguntar antes de tirar lo hecho**: «Cancelar» pregunta, y también «volver» en el navegador o cerrar la pestaña
  (`js/guardia.js`: como un «volver» no se puede frenar, se vuelve a poner la dirección de la pantalla, sin dibujarla de
  nuevo, y se pregunta; lo usa `ir()`, en `js/app.js`).
- **Cuánto tardó**: al terminar dice «Se armó en…», y queda anotado para «Reportar un problema» (`pfc:reporte:armados`, los
  últimos 12): el juego, el tamaño, cuánto tardó, en qué se fue el tiempo (leer la cámara, dibujarla, la gráfica, armar el
  cuadro, esperar al compresor), cuántos cuadros quedaron quietos, si se retomó y por qué, y cuánto estuvo en pausa. Lo que
  falta se calcula sin contar la pausa ni el rato congelada.
- **También queda anotado el que no termina** (PF mandó un reporte, el 31/12/2026, de un armado que canceló en su iPhone:
  no había quedado nada, y no se podía saber hasta dónde había llegado). Apenas empieza se anota un renglón «en marcha: iba
  por el N % a los S s», que se pisa cada 5 segundos, al quedar la app atrás y al final (`anotarComoVa`; `anotarArmado`
  devuelve la marca del renglón, y con esa marca el texto nuevo reemplaza al anterior). Termina en el renglón de siempre, o
  en «cancelado con «Cancelar»», «cancelado al salir de la pantalla» o «falló: …», con el porcentaje, los segundos y los
  cuadros. Si la página se cierra en el medio, queda el último «en marcha», que avisa que no terminó. Y cada vez que la app
  quedó atrás: cuántas veces y cuánto. En el reporte van bajo «ARMADOS DE VIDEO». Lo prueba `pruebas/tmp/v33/anotado.mjs`.
- Lo prueba `pruebas/tmp/v32/armado.mjs`: los cuadros que entran al compresor son los mismos, punto por punto, con la
  gráfica quieta y sin ella, con una pausa en el medio y con cada interrupción (el compresor se cierra, la cámara se cierra
  o deja de entregar, la página congelada); la pantalla oscura, las preguntas, los relojes frenados y lo anotado.
- **Sin probar en un iPhone de verdad**: qué hace el iPhone con el compresor al congelar la página no se pudo ver desde acá.
  Lo anotado en el reporte («retomado 1 vez (…)») dice qué pasó en cada armado.

**Antes y después de armar** (PF, 31/12/2026: «avancemos con todas»; las del segundo grupo). Tampoco tocan el video.

- **La revisión antes de armar** (`avisosAntesDeArmar`, en `js/camara-armar.js`): al tocar ARMAR mira lo que obligaría a
  armar de nuevo y, si hay algo, lo pregunta antes («Antes de armar, mirá esto», con «Revisar» y «Armar igual»). Sin nada
  para mirar, arma directo. Con los mismos avisos que ya se aceptaron en esa ronda, no pregunta otra vez. Mira: lo que le
  falta a la gráfica según su juego (`faltan`: la foto o la gráfica de alguno); una respuesta que quedó en un pedazo
  sacado (la gráfica la muestra justo en el corte), antes de donde empieza el video o después de donde termina; el video
  sin sonido o con su volumen en 0; la gráfica que no se pudo ubicar sola con el sonido; y el lugar. Del lugar, una página
  no puede saber cuánto queda libre en el aparato: solo cuánto le queda de lo que el navegador le deja usar, y avisa si el
  video no entra ahí. «Un nombre que no entra» no está: cada motor ya achica los nombres largos. Lo prueba
  `pruebas/tmp/v33/revision.mjs`.
- **El aviso al terminar** (`js/aviso-armado.js`): un sonido corto (tres notas si salió bien, dos graves si falló), que se
  prepara en el toque de ARMAR (en el iPhone el sonido solo arranca desde un toque) y se apaga desde la pantalla oscura
  («Sonido al terminar: sí / no»). Donde se puede, el celular vibra. En la compu, mientras arma, el título de la pestaña
  lleva el avance; si termina con la pestaña atrás queda en «✓ Listo» hasta que se vuelve, y si se pidió («Notificación al
  terminar», que pide el permiso al navegador), sale una notificación. En el iPhone una página no puede mandar
  notificaciones. Lo elegido queda en `pfc:camara:aviso`. Lo prueba `pruebas/tmp/v33/aviso.mjs`.
- **Armar 10 segundos de prueba** («El video que sale»): arma los 10 segundos alrededor del cursor, en la calidad elegida, y
  los muestra ahí mismo, con cuánto tardó y cuánto tardaría el video entero a ese ritmo. Es el mismo armado, con las partes
  recortadas (`armar({ prueba })`): sus cuadros son los mismos, punto por punto, que los de ese pedazo en el video entero.
  No queda como el video de la ronda ni guardado.
- **¿Cuánto tarda en este celular?** (ahí mismo): arma 5 segundos en 1080 y los mismos 5 en 4K, y guarda cuántas veces lo
  que dura el video tarda cada uno (`pfc:camara:rinde`); después lo dice para el video abierto. Es aproximado: depende de
  cuánto se mueve la gráfica en ese pedazo. Las pruebas quedan anotadas en «Reportar un problema» («prueba · …»). Las dos
  cosas las prueba `pruebas/tmp/v33/prueba.mjs`.
- **El video terminado queda guardado** hasta que se baja: ver «Videos armados».
- **Armar de nuevo solo lo que cambió** (`js/tramos-video.js`, `armarSobreCamara` en `js/camara.js`; PF, 31/12/2026: «si
  después de armar corregís una marca… hoy se arma todo otra vez», y el 1/1/2027, «avanzá»). El video armado está hecho de
  tramos: cada uno arranca en un cuadro clave (hay uno cada 2 segundos y en cada corte) y se puede abrir solo. Junto al
  video guardado queda la lista de sus tramos (`tramos`, en `datos` de `pf-cancha-armados`): de cada uno, el segundo de la
  cámara donde arranca, cuántos cuadros tiene y su **huella**, que sale de la de cada cuadro: qué cuadro de la cámara es,
  cómo va encuadrado (zoom y posición) y qué lleva dibujado encima. Lo de encima es la lista de pedidos que anota el espía
  de la gráfica quieta (`js/grafica-quieta.js`) para la gráfica, el logo y los subtítulos; para que valga otro día,
  `huellaEstable` cambia el número de cada imagen por una cuenta de sus puntos y anota qué letras de las que se piden
  faltan cargar. Al tocar ARMAR de nuevo, primero se mira sin dibujar qué huella tendría cada cuadro («Mirando qué
  cambió», un instante) y se arma un plan (`planDeTramos`): donde arranca un tramo viejo con la misma huella, ese tramo
  **se copia del video anterior tal cual, los mismos bytes**, sin abrir la cámara ni comprimir; lo demás se arma como
  siempre, y después de un pedazo cambiado se vuelve a copiar apenas arranca un tramo viejo que sirve. El sonido se pone
  siempre de nuevo. Lo que se copia no pierde nada (no se vuelve a comprimir) y lo que se arma es, punto por punto, lo
  mismo que entra al compresor armando todo.
  - Sirve si se corrige una marca, se agrega o cambia un subtítulo, se cambia el zoom de un pedazo, se recorta el comienzo
    o el final, se saca o se devuelve un pedazo, o se cambia solo el sonido (ahí no entra ni un cuadro). Sacar un pedazo
    corre los demás en el tiempo: igual se copian, porque la huella no depende de en qué momento del video cae el tramo.
  - No se aprovecha nada, y se arma todo como antes, si cambió algo de lo que vale para todo el video: el archivo de la
    cámara, el tamaño (1080 o 4K), el color, cómo se leyó la cámara (directo o de a un cuadro), cómo comprime el aparato, o
    **la versión de la app** (`js/version.js`: con otra versión puede haber cambiado cómo se dibuja la cámara o una letra,
    y eso el espía no lo ve). Tampoco en la prueba de 10 segundos, con «el otro camino», ni en los juegos cuyo motor lleva
    `quieta: false` (no tienen huella). Lo que no se puede asegurar, se arma.
  - Si armar por pedazos falla (el video guardado está roto, el compresor de hoy comprime de otra forma), se arma todo,
    sin decir nada. Si se corta en el medio, se retoma desde el último tramo entero, como siempre. Cancelar deja el video
    guardado como estaba.
  - **Cada tramo se dibuja de cero**: en cada cuadro clave el lienzo y la capa de la gráfica quedan como recién hechos
    (`capa.deCero()`, `alEmpezarTramo`). Así lo que sale en un tramo depende solo de lo que se dibuja en él, y copiarlo es
    lo mismo que armarlo. No cambia ni un punto del video: lo comprueban `quieta.mjs` (cada motor, arrancando de cero cada
    60 cuadros) y `tramos.mjs` (el video entero con y sin eso, `usarLimpieza`).
  - En la pantalla: «Se armó en 9 s: se volvió a armar solo lo que cambió, 0:08,0 de 0:24,0» (o «la imagen no cambió, así
    que se copió del armado anterior») y, abajo de los botones de bajar, **«Armarlo entero de nuevo»**, por si algo no
    quedó como se esperaba. En «Reportar un problema» queda «solo lo que cambió: N de M tramos…».
  - Con los cortes, los tramos se van partiendo (cada copia conserva sus cuadros clave): hay algún cuadro clave de más,
    que no se nota. «Armarlo entero de nuevo» los deja parejos otra vez.
  - Lo prueba `pruebas/tmp/v34/tramos.mjs`: en la ronda de prueba, de 24 s, armar de nuevo sin cambios pasó de 24 s a
    medio segundo, y con una marca corregida, a 9 s.
- **La fila de armados** (`js/fila-armados.js`; PF: «elegís varias rondas, lo dejás enchufado y las arma una atrás de la
  otra»). En «El video que sale», «Sumar a la fila de armados» anota la ronda con su video y su calidad; la fila vive
  mientras la página esté abierta (en el iPhone no hay cómo acordarse de un video: si la página se cierra, la fila se
  pierde; los videos ya armados, no). «Armar la fila» abre cada ronda en su pantalla de cortes, igual que a mano, y la arma:
  sale lo mismo que tocando ARMAR ahí (los cuadros, idénticos). La revisión antes de armar no pregunta (no hay nadie
  mirando): lo que diría queda anotado al lado del video. Cada uno queda en «Videos armados»; al final va ahí, dice cómo
  salió cada uno y el aviso suena una sola vez. Si uno falla, sigue con el próximo. Si uno no se puede guardar (no hay
  lugar), frena ahí con ese video en pantalla, para bajarlo. «Cancelar» pregunta por la fila: lo que falta sigue esperando.
  `fila-armados.js` pide la pantalla de cortes recién al armar (`import()`): lo cargan pantallas livianas. Lo prueba
  `pruebas/tmp/v33/fila.mjs`.
- **Si el aparato se frena** (`mirarRitmo`, en `js/camara-armar.js`; PF: «cuando el iPhone se calienta, baja la velocidad
  solo… la app no puede leer la temperatura, pero sí notar que va más lento que al empezar»): compara lo que tarda cada
  cuadro (sin la gráfica, que depende de cuánto se mueve, ni las pausas) al comienzo y en los últimos 180 cuadros. Si pasa a
  tardar más de una vez y media, lo dice en la pantalla oscura mientras dure, y queda anotado en «Reportar un problema»
  cuánto llegó a frenarse. Hacen falta 480 cuadros para empezar a mirar. En un iPhone caliente de verdad no se pudo probar.
- **Al enviar, el texto queda copiado**: «ENVIAR EL VIDEO» copia en el mismo toque el texto de «Portada y texto» (lo que
  arranca, la pregunta y los hashtags) y lo dice, para pegarlo al subir el video. Estas dos las prueba
  `pruebas/tmp/v33/freno.mjs`.

1. **Se elige el video** (`js/elegir-video.js`, igual en todas las pantallas que piden un video; PF, 23/12/2026: «hay que mejorarla,
   en todas las rondas, en todos los juegos»). En la compu, un marco parado (9:16) con la gráfica donde va a ir, al que se le
   arrastra el video, y a la derecha lo que hay que hacer. El video no se guarda en PF Cancha (pesa mucho y ya está en Fotos).
   En Chrome en la compu se acuerda de dónde está (el `FileSystemFileHandle`, en su propia base, `pf-cancha-videos`, que no va
   en el respaldo): al recargar se abre solo y otro día, con **Seguir con ese video**. En el iPhone y en Safari no se puede:
   se elige de nuevo. Siempre queda todo donde estaba, porque eso sí se guarda, en la ronda (`camara`: `archivo`, `peso`, `corre`, los cortes, `efectos`, y `k`
   e `y` en los tableros). Si la ronda se acaba de marcar en «Cargar video», ya viene elegido (**CORTAR EL VIDEO**,
   al lado de los botones de reproducir, guarda las marcas y entra directo acá); y si hay varios hinchas en el mismo video, en la ronda que sigue se ofrece el último que se eligió.
2. **Se ubica sola** comparando el sonido de la ronda con el de la cámara, como «Sincronizar» de CapCut
   (`js/sincronizar.js`). Si no está segura no inventa: avisa y se ubica a mano, de a un cuadro, de a medio segundo o con
   «Acá dice la primera respuesta».
3. **Se corta** (PF, 23/12/2026: «sigo sin poder agrandar la escala, cortar, dividir»), como en CapCut: **Dividir** donde está
   el cursor (⌘B), **Borrar a la izquierda** (Q) y **a la derecha** (W) en ese pedazo, **Borrar** el pedazo entero (⌫),
   **Juntar** dos, **Empieza acá** y **Termina acá**. Lo borrado desaparece de la línea de tiempo y lo que sigue se pega (PF,
   23/12/2026: «que directamente se corte y se una con lo otro»): la línea, el reloj y las flechas van en segundos del
   terminado, con el gancho adelante (`pistaDe` en `js/camara-cortes.js`). Donde hay algo borrado la manija es amarilla:
   estirándola se recupera, y **Poner todo** trae todo de nuevo. **↑ y ↓** van al corte anterior y al siguiente, y al principio y
   al final (con botones, para el celular). La línea de cerca muestra el sonido de la cámara; los cortes
   se arrastran y van siempre entre dos cuadros. La gráfica y los efectos siguen al corte solos y van en el tiempo del
   terminado (`rondaEnOtroTiempo`, en `js/juegos-ronda.js`; PF, 23/12/2026: «aparece Tabárez y ya aparece la gráfica toda armada,
   ¿por qué no tiene esa transición?»): lo que se borra entre dos pedazos se le saca también a cada marca, y cada juego arma sus
   transiciones enteras, como si se hubiera marcado sobre el video ya cortado. En Rondas no hace falta corregir nada, y la ronda
   no cambia. Con reloj en la pantalla va como se jugó. Un video de más de 3 minutos ya viene
   con solo la parte de la ronda. Todo se puede deshacer.
4. **La escala de la cámara, en cada pedazo**: del 100 al 300 %, corrida para donde se quiera, de golpe o de a poco, sin tocar
   la gráfica. Dos encuadres, **Abierto** y **Cerca** (como los arma PF: 119 y 184 %), cada uno con lo último que se acomodó, y
   «Turnar abierto y cerca», que los alterna en todos los pedazos. Al arrastrar con el mouse, el centro atrae y aparece la línea que lo
   marca; el botón de la grilla, arriba del video, deja a la vista el centro y los tercios (`pfc:camara:guias`). Las guías no
   salen en el video.
   - **Fotogramas clave** (PF, 23/12/2026: «si el invitado se llega a mover mucho…»): se pone uno (K), se adelanta y se
     acomoda la cámara, que suma otro solo. Entre uno y otro va sola, pasando por todos sin frenar en cada uno (`valorEn`). En
     la línea son los rombos: se arrastran. Dividir un pedazo no cambia el movimiento.
   - **Copiar y pegar atributos** (⌘⇧C y ⌘⇧V, como en CapCut): la escala, dónde está la cámara y los fotogramas de un pedazo
     se le ponen a otro. Lo copiado queda (`pfc:camara:atributos`): sirve también en otro video.
5. **El gancho**: un pedazo que sale al principio y también en su lugar.
6. **Se acomoda la gráfica**: se arrastra en el video, o con las barras de tamaño y altura (lo que se arrastra es lo que haya
   abajo del dedo: la gráfica o la cámara). En los formatos con fondo magenta o transparente son la escala y la altura de la
   ronda (las de Ajustes). Los tableros (falta, carrera, campeones, tops…) van en un cuadro, abajo, y se acuerda del último
   lugar (`pfc:camara:tablero`). Los efectos van mezclados con el sonido de la cámara. En «El sonido» (PF, 23/12/2026), una barra
   para el volumen del video y otra para el de los efectos, de 0 a 200 % (`camara.volumen`; el de los efectos queda para la
   próxima ronda en `pfc:camara:volumen`). Si se sube algo, se sujetan solo los picos (`sujetar`, en `js/camara.js`).
   La cámara también se mueve con flechas (de a 4 puntos de 1080 × 1920; apretadas, sigue; la del medio la centra; en la compu,
   Alt y las flechas), y con el dedo el centro ya no la atrae.
7. **El logo** (PF, 23/12/2026: «dejarlo seteado en una posición y no modificarla»): sin logo, el de Punto Fútbol o el de una
   marca. El de PF va como lo pone él en CapCut: el PNG entero, al 30 %, al medio, en Y 1500. El de una marca, en ese mismo
   lugar, sin su margen transparente y con su tamaño (de 50 a 160 %). Un PNG de 9:16 va a pantalla completa, para los legales.
   El de Punto Fútbol viene con la app (`img/logo/punto-futbol.webp`, el PNG de PF sin perder nada): sale en el celular y en
   cualquier equipo, y es el que va la primera vez. «Cambiar el PNG» pone otro en ese equipo. Los de las marcas se eligen una
   sola vez y quedan en el equipo, con las fotos (`logo:pf`, `logo:marca:<fecha>`); cuál va, en la ronda (`camara.logo`,
   `camara.logoTam`), y en la próxima se ofrece el último (`pfc:camara:logo`).
   - **La línea del logo** (PF, 23/12/2026: «una línea horizontal que arranque justamente donde termina el logo, y que me deje a
     mí moverla»): una guía verde, siempre a la vista, para que arriba de ella no vaya nada. No sale en el video. Sola, va
     abajo de lo que se ve del logo elegido; sin logo, abajo del de PF (o donde termina su lugar). Se arrastra en el video y
     queda ahí para todas las rondas (`pfc:camara:linea`); el botón de al lado la vuelve abajo del logo.
   - **Los costados** (PF, 23/12/2026: «que también estén las líneas laterales de la plantilla… así podemos chequear que nada
     sobrepase esos límites»): los márgenes de «Plantilla PORTADA.png», 143 de sus 3375 puntos de cada lado (46 de 1080). Fijas,
     prendidas hasta que se apaguen (`pfc:camara:costados`). Con el video parado, la línea que pasa la gráfica o el texto se
     pone roja (también la del logo), y al soltar la gráfica avisa. No salen en el video.
   - **La velocidad** (PF, 24/12/2026; `js/velocidad.js`): 1x, 1,5x o 2x, con el botón o la tecla V. La misma acá, en «Cargar un
     video» y en la de las categorías; queda guardada (`pfc:velocidad`). La voz no se aguda: el navegador lo hace solo y, en «Solo el
     sonido», `apurar`. Es para mirar: el video armado sale siempre a su velocidad.
8. **Los subtítulos del comienzo** (PF, 23/12/2026: «es lo último que me faltaría como para que quede 100% completo. Así ya no
   tengo que volver a CapCut»; `js/subtitulos.js`): la frase con la que arranca, «¿SE VA O | SE QUEDA | DE BOCA?», y después ninguno. Se
   escribe una vez (o se toca una ya usada en ese juego): se parte sola en líneas cortas (`partir`; un año va siempre con lo que tiene
   antes, «INDEPENDIENTE 2002») y se
   reparte mientras la dicen, desde donde arranca el video, por lo larga que es cada una y el sonido (`repartir`). Es un reparto, no
   un reconocimiento de voz: se ajusta estirando los bordes de la tira roja en la línea de tiempo (por el medio, todas juntas) o
   con **Aparece acá** y **Se va acá** para la línea elegida. Como los de su CapCut, medidos en una grabación suya: Montserrat
   ExtraBold en mayúsculas, tamaño 10, en Y 45, borde negro y sombra; el tamaño y la altura se cambian (la altura, también
   arrastrando el texto en el video) y quedan para la próxima (`pfc:camara:texto`, con las frases por juego). Van arriba de todo,
   no salen en el gancho y siguen a los cortes. En la ronda, `camara.subtitulos`: `lineas`, `marcas` (segundos de la cámara, una
   más que las líneas), `tam`, `y` y `frase`. La letra va en `fonts/montserrat-subtitulos.woff2` (licencia OFL). La frase que
   se ofrece de entrada la dice cada juego (`frase`, en `js/juegos-ronda.js`).
   **Qué palabras van en cada uno** (PF, 23/12/2026: «yo quiero que Independiente 2002 esté todo junto… ajustar puntualmente qué
   entra en cada subtítulo»): el **+** entre dos los junta y, al tocar uno, la **tijera** entre dos palabras lo separa ahí
   (`cortarTexto`; las cuentas, `juntar` y `separar`). Los demás no se mueven. También con Enter al escribir. Corregir el texto no lo
   desarma (`seguirEscribiendo`) y queda para la próxima vez que se use esa frase: partida a mano, `frase` lleva un Enter entre uno y
   otro (o al final, si es uno solo). **Volver a partirla sola** lo deja como al principio.
   **Subtítulo general** (PF, 24/12/2026: «que uno lo ubica donde quiera, con las mismas funciones»): en todos los juegos,
   los que se quieran a lo largo del video. Cada frase es un bloque (`losBloques` en `js/camara-base.js`): la del
   comienzo se guarda en `camara.subtitulos`, como siempre, y las demás en `camara.otrosSubtitulos` ({ id, frase, lineas,
   marcas, tam, y, pareja, cortos }). No se pisan entre ellas y las generales comparten tamaño y altura.
   El tamaño y la altura se leen y se escriben en números (los de CapCut), y «Poner todos así» iguala también el del comienzo.
   **Subtítulos automáticos: se probó y quedó para más adelante** (PF, 26/12/2026: «dejémoslo por ahora»). Seis reconocedores
   de voz libres (con sherpa-onnx, en la máquina de trabajo, 2 núcleos), sobre el sonido de 4 videos suyos de verdad, 214 segundos
   en total, cortados por silencios (Silero VAD). Lo que pesa cada uno y lo que tardó:
   Whisper tiny (103 MB, 25 s), base (160 MB, 49 s) y small (375 MB, 162 s); NeMo FastConformer CTC en-de-es-fr (461 MB sin
   achicar, 7 s), Canary 180m flash (207 MB, 49 s) y Parakeet TDT 0.6b v3 (672 MB, 22 s). Los livianos, que son los que podría
   cargar un iPhone, no sirven con el fútbol hablado rápido y de a dos: confunden casi todos los nombres. El único que se
   entiende de punta a punta es Parakeet v3, que además da el momento de cada palabra; se equivoca en algunos apellidos (se
   podrían corregir con los nombres que ya tiene la ronda). Pesa demasiado para el iPhone y para guardarlo en GitHub (habría
   que bajarlo una vez de otro lado): serviría para editar en la compu. No se comprobó que corra adentro del navegador. Si se
   retoma, se empieza por ahí.
   **Sacar los silencios solo: se probó y no rinde** (26/12/2026). La idea era proponer cortar los ratos sin voz. Con el sonido
   de tres grabaciones de cámara de PF, sin editar (29, 82 y 132 segundos), un detector de voz (Silero VAD) no encontró ningún
   silencio de 0,6 s o más en las dos primeras, y en la tercera, 13, que suman 10,1 s (de 1 s o más, 2, que suman 2,2 s): en
   sus videos se habla casi todo el tiempo, y el rato en que el hincha piensa viene con palabras, no con silencio. Buscándolos
   por el volumen (sin detector de voz, que es lo que podría llevar la app), lo que parece silencio es muchas veces voz baja.
   No se hizo.
9. **Para mirarlo**: **pantalla completa** (el botón de abajo a la derecha del video, o F), como sale, sin guías. En la compu el
   video está dos veces: el segundo espera parado donde sigue después de cada corte, y así no hay tirón al pasarlo.
10. **ARMAR EL VIDEO**: vertical, a los cuadros por segundo de la cámara y en 4K, aunque la cámara haya grabado en 1080: así la gráfica
   sale en la mayor resolución (PF, 23/12/2026: «la gráfica tiene que salir en la mayor resolución posible… en todas las rondas»). En
   Más se puede elegir 1080, que pesa menos, y queda así para la próxima (`pfc:camara:calidad`). Con más peso si la cámara grabó con más.
11. **Para publicar** (PF, 26/12/2026; `js/camara-portada.js`): la portada del video y el texto que va con él, en una hoja que se
   abre con «Portada y texto» (en la compu y en el iPad acostado, arriba, al lado de ARMAR; en el celular, en «Más»; con el video
   ya armado, en el panel).
   - **La portada** es el cuadro del video y nada más (PF: «de portada no le ponemos título, ni nada. Es simplemente un recorte
     del video»): la cámara con su escala y su color, la gráfica y el logo, armados de nuevo en 1080 × 1920 (`dibujarCuadro`, con
     las mismas piezas que el video: `dibujarCamara`, `graficaEn`, `dibujarLogo`), en JPG. Se va de un toque al comienzo, a la
     primera respuesta o a la última (`momentos`) y se afina de a un cuadro o de a un segundo; el cursor de atrás va con ella. **Con o
     sin subtítulos**, a elección (PF: «que yo elija»; queda lo último elegido). «Ver el recorte del perfil» marca lo que se ve en
     la grilla de Instagram y de TikTok (el medio, en 3:4: 240 de los 1920 quedan afuera arriba y abajo); no sale en la portada.
     Con el video ya armado es igual: el cuadro se arma con la cámara, en el segundo donde está parado el terminado. El título es
     aparte, plegado, y no se pone solo: con la letra de los subtítulos (`dibujarTitulo`, en `js/subtitulos.js`), entre los
     costados de la plantilla, con su tamaño y su altura (también arrastrándolo).
   - **El texto**: con qué arranca (la frase del comienzo, si está escrita), la pregunta para los comentarios y los hashtags,
     y «Copiar el texto». La pregunta queda para las próximas rondas de ese juego. **Los hashtags van por equipo** (PF: «siempre
     son en referencia al equipo»): los de Boca vienen como los pasó él; los de cada equipo nuevo se escriben una vez y quedan.
     El equipo sale de la ronda (`equipoDe`, en `js/juegos-ronda.js`: la edición, el club o lo que diga el juego) o se elige.
   - Lo escrito queda en la ronda (`camara.publicar`: `portada` { titulo, tam, y, subs } y `texto` { arranca, pregunta, equipo,
     hashtags }; solo lo que se tocó) y lo que vale para las próximas, en `pfc:camara:publicar` ({ tam, y, guia, subs, preguntas,
     equipos }). La prueba: `pruebas/tmp/v19/publicar.mjs`.

**Cómo está ordenada. En la compu** (PF, 23/12/2026: «más grande la línea de tiempo… darle más espacio a lo que es la edición»,
«está todo medio confuso, muy amontonado»): el video a la izquierda, de arriba a abajo; al lado, en todo el ancho, la línea de
tiempo por carriles, como en CapCut (los segundos, la gráfica con sus respuestas, los subtítulos y el sonido; `carriles`), los
mandos y las herramientas en una sola barra; abajo, lo que se ajusta, por solapas (Cámara, Gráfica, Logo, Texto y Más), cada
una entera, sin bajar, también en una ventana de 1152 × 560. Tocar algo en el video o en la línea abre su solapa. ARMAR EL
VIDEO, arriba a la derecha. **En el celular** (PF, 23/12/2026, editando desde el iPhone: «es muy difícil entender todo… yo muevo un poco y ya se me mueve el
fotograma o la posición de la gráfica… que no esté todo tan abajo»), todo en una pantalla, como en CapCut: el video, la línea y,
abajo, las solapas Cortar, Cámara, Gráfica, Logo, Texto y Más; ARMAR, arriba a la derecha. Nada se mueve sin querer: en el video, un
toque reproduce o pausa, la cámara se arrastra solo en Cámara y la gráfica solo en Gráfica; en la línea el dedo recorre (con
envión, y dos dedos acercan o alejan) y nunca agarra un corte ni un fotograma. Para estirar un pedazo, primero se lo toca y le
aparecen las manijas; tocar un rombo lleva a ese fotograma.

Otra copia del mismo video (más liviana, por WhatsApp) se reconoce por lo que dura, y los cortes quedan.

Los cortes se guardan en la ronda (`camara.tramos`, pedazos seguidos de punta a punta; `fuera`, los que no salen; `z`, `x`, `y`,
la escala; `claves`, los fotogramas; y `camara.gancho`). Las cuentas, sin pantalla, en `js/camara-cortes.js`. Teclado, con los atajos de CapCut que
usa PF: ⌘B (o S) divide, ↑ y ↓ van de corte en corte, Q borra a la izquierda, W a la derecha, ⌫ borra el pedazo, ⌘⇧C y ⌘⇧V copia y pega atributos, ⌘Z deshace y ⌘⇧Z rehace; y K, un fotograma clave, Espacio, ← →, 1 y 2 los encuadres, + y −
la línea.

**Corrección de color** (PF, 23/12/2026; `js/color-camara.js`): la de CapCut en 20, que es como la usa él, copiada de un mismo
cuadro con ella y sin ella (tres curvas, una por color; en ese cuadro se aparta de CapCut 0,3 niveles de 255 en promedio). Va
solo sobre la cámara, no sobre la gráfica ni el logo. Con más de 20 se aplica de nuevo sobre lo corregido. La hace el chip
gráfico (WebGL), y en la vista es la misma cuenta que en el terminado. Queda en la ronda (`camara.color`) y para la próxima
(`pfc:camara:color`). CapCut hace la misma cuenta de día y de noche (comparado con un video de noche, 23/12/2026: la nuestra en 20
se aparta menos de un nivel de la suya), así que no hay que medir cada video.

**Más claro en la Mac.** La Mac muestra un `<video>` de cámara más claro que un lienzo con los mismos niveles (64 se ve como 74):
al prender la corrección, que va en un lienzo, todo se oscurecía de golpe (PF, 23/12/2026: «sentí como que se oscurecía bastante…
no quedaba como el de CapCut»). `comoEnLaMac` le da a esa vista el mismo aclarado; en el terminado no va. Y el terminado lleva la
curva de luz de la cámara (`conCurvaDeCamara`, en `js/limpio.js`): el navegador anotaba «sRGB» y se veía más oscuro que el original,
aunque los niveles eran los mismos. Con un video HDR o de pantalla queda como lo dice el navegador.

El terminado del iPhone llevaba mal una etiqueta: decía que los colores iban de 0 a 255 y van de 16 a 235, y los programas que le
creen mostraban el negro gris. `conSuRango` (en `js/limpio.js`) anota lo que dice el propio video.

El motor (`js/camara.js`) nunca lee el video entero: lee el índice del .mov o .mp4 y, de a pedazos, lo que hace falta. Cada
cuadro lo abre WebCodecs y lleva la gráfica de su segundo exacto. Si el equipo no puede con ese formato así, va de a un cuadro
con un `<video>`, más lento («Armalo por el otro camino», también a mano, por si los colores de un video HDR no quedan como en
el original). Sin efectos ni cortes, el sonido de la cámara se copia sin volver a comprimirlo.

**Recargar no borra nada** (PF, 24/12/2026: «que no se me borre nada de todo lo que ya marqué»). Los cortes, la cámara, los textos y
todo lo demás quedan en la ronda (`r.camara`) medio segundo después de tocarlos; al recargar o cerrar, lo último queda anotado al
instante (`dejarPendiente`, en `js/rondas.js`) y entra a la ronda al volver a abrir. El video se elige de nuevo o se abre con «Seguir
con ese video».

**Solo los efectos** (PF, 23/12/2026: con mucho ruido ambiente separa las voces en CapCut «y se me pierden los efectos»). En «El
sonido» y con el video ya armado, «Bajar solo los efectos» (en el celular, «Enviar») da un WAV que dura lo mismo que el terminado y
arranca con él: en CapCut se ponen los dos en el segundo 0. Lleva los cortes, el principio elegido y el volumen de los efectos; con
«Sin efectos», para que el video salga solo con la voz, van al 100 % (`soloLosEfectos`, en `js/camara-base.js`).

- **Lo que cuida el armado** (PF, 24/12/2026): la pantalla queda prendida mientras arma, y si se sale un momento se vuelve a
  pedir al volver (`mantenerDespierto`, en `js/limpio.js`). Si el celular cierra la página en el medio (en el iPhone, cuando
  el 4K no entra en la memoria) no hay error que atajar: queda anotado en `pfc:camara:armando` y, al volver a entrar, se
  avisa y se ofrece «Armarlo en 1080», que no cambia lo elegido para los próximos. El mismo botón sale si el 4K falla con
  un error. Y el cursor vuelve al segundo donde estaba (`pfc:camara:cursor`) al recargar o al volver a entrar con el mismo video.
- **Cambiar solo el sonido** (PF, 24/12/2026): con el video ya armado, abajo de «BAJAR EL VIDEO» quedan las dos barras del
  sonido (Video y Efectos) y «Cambiar solo el sonido», que se prende cuando una barra quedó distinta de como salió el video.
  Tarda segundos en lugar de minutos, porque la imagen no se vuelve a armar: `js/mp4-sonido.js` (`conOtroSonido`) arma un
  MP4 nuevo con los cuadros del terminado tal cual están, los mismos bytes y la misma descripción de la pista, sin volver a
  comprimir ninguno (van por referencia: no se leen a la memoria), y la pista de sonido nueva al lado; del sonido viejo no
  queda nada adentro del archivo. El sonido se arma igual que al armar el video entero (`sonidoDelTerminado` y `ponerSonido`,
  en `js/camara.js`, que usan los dos caminos; el de solo sonido es `cambiarSonido`). Si el terminado no tiene la forma
  esperada, no se toca: avisa, y queda «Cambiar algo y armar de nuevo». Se puede cambiar las veces que haga falta.

<a id="sec-cargar-video-en-todos-los-juegos"></a>

## Cargar video en todos los juegos

«Solo el sonido» (PF, 21/12/2026), en Cargar video y en la pantalla del video de los formatos de categorías: sin la
imagen del video (un .mov del iPhone en HDR iba a los saltos), suena el audio ya leído para la onda
(`js/reproductor-sonido.js`), cada cuadro es exacto y al moverse suena un pedacito (y suena aunque el iPhone esté en
silencio: PF, 28/12/2026, «no se escucha el audio»; ese sonido sale por Web Audio, que con el celular en silencio se calla,
así que al tocar pide el modo de reproducir, `modoParaSonar`, como los efectos; y como no era eso lo que le pasaba, que el
iPhone no estaba en silencio, además se cuida solo: si a los 0,7 s de tocar Reproducir el motor de audio no avanzó, la
pantalla lo dice, queda anotado para «Reportar un problema» con el estado del audio, y al tocar de nuevo se arma un motor
nuevo; lo mismo al volver de otra app, que es cuando el iPhone lo deja cortado. Y cada vez que se toca Reproducir queda
anotado, para «Reportar un problema», cómo estaba el audio, haya sonado o no: `anotarDato`, en `js/reporte.js`, que no se
guarda); en categorías la gráfica se sigue
viendo, sobre negro. Se recuerda en el celular (`pfc:cargar-video:solo-sonido`), igual para las dos pantallas. En Cargar
video se elige con un interruptor, **Video | Solo el sonido**, con el elegido en verde (PF, 28/12/2026: «no me daba la opción
nunca de ver el video»: era un texto gris que no parecía un botón).

**Cargar video, en el celular** (PF, 28/12/2026: «es poco práctico para ubicar a los jugadores, están muy abajo»). Con el
mismo diseño, cambia el orden (`css/app.css`, hasta 699 px de ancho; el censo, que tiene su pantalla, queda como está): la
línea de tiempo queda **fija arriba** al bajar, con −5 s, un cuadro, Reproducir, un cuadro y +5 s en un solo renglón, las
dos ondas más bajas y, debajo, la velocidad, el reloj, cortar y el zoom; **enseguida va lo de marcar** («Ahora va», los
botones del juego) y después «Así va quedando», la presentación y guardar. El cartel grande de «Solo el sonido» no está
(lo dice el interruptor) y la explicación del paso va en un renglón, que se toca para leerla entera. En el 11 ideal, LO
DIJO va a lo ancho y «¿Dijo a otro?» en botones de a dos: con 7 jugadores y el DT entra todo en la pantalla sin bajar.
En el iPad y la compu queda como estaba. Lo prueba `pruebas/tmp/v28/cargar-celular.mjs`.

**Las teclas de los atajos no se ven en el celular** (PF, 28/12/2026: «en el celular no tenemos la oportunidad de usar
shortcuts»): en toda la app, con la pantalla de un celular (hasta 699 px de ancho, o hasta 599 de alto y con el dedo, si está
acostado) los `<kbd>` no se muestran. El iPad, que puede tener teclado, y la compu los siguen viendo.

PF, 18/12/2026: «en todos los formatos agreguemos lo de cargar video». Para un video ya grabado, sin la cancha: se
mira el video con el tablero al lado, se marca y queda como una ronda del juego (`origen: 'video'`, con el audio del
video, tiempos del video, sin reloj), que se abre en la pantalla de marcar. La pantalla es una sola,
`js/cargar-video.js` (`abrirCargarVideo(app, motor)`), y cada juego trae su motor (como los formatos de categorías:
un formato es un formato): sus botones, cómo se llama lo que aparece, cómo arma su ronda y con qué motor de video se
dibuja el tablero. El tablero muestra siempre el cuadro que dice el reloj (`cuadroV`): parado sobre una marca, ya se ve lo
que esa marca hace (PF, 22/12/2026). Hay dos formas de marcar:

- **Uno por uno, en orden.** ¿Qué equipo falta? (`#/falta/<edición>/video`), ¿De quién es esta carrera?
  (`#/carrera/<club>/video`, la tanda en su orden: 1 acertó, 2 no supo, A aparece la carrera) y ¿Se va o se queda?
  (`#/svsq/<club>/video`, los elegidos en el orden de la lista: 1 se queda, 2 se va; A, cuándo entra cada jugador,
  desde el segundo; sin tocarla, entra solo cuando la cara anterior va a su fila).
- **Elegir.** Los últimos 7 campeones (`#/campeones/video`) y El top (`#/top/<club>/<lista>/video`, los mismos que
  «A jugar»): el hincha los nombra en cualquier orden, así que hay un botón por cada uno (teclas 1 a 9 y 0) y se toca
  el que nombró. Si se pasó uno, se vuelve atrás y se toca: la marca va sola a su lugar en el tiempo (⌫ deshace lo
  último que se tocó). TERMINÓ (tecla T) marca cuándo termina: ahí se ven los que no dijo; si no se marca, 3 s después
  del último nombrado. En Rondas, la raya punteada «termina» (con la última respuesta) se arrastra o se pone en el
  cursor con «Que termine en el cursor»; va en `r.fin`, también en las rondas grabadas en la cancha.
- **Con su propio panel** (`libre` en el motor). Arma y comprueba: se toca el puesto (desde ahí se prende) y el nombre que
  dice, y COMPROBAR (C); si se vuelve atrás en el video, el panel muestra cómo estaba todo en ese momento.

Además, un motor puede traer `momentos`, botones de un solo momento cada uno (SALEN LOS SUPLENTES, S, en los dos modos de
la formación), y `ancha`, para que en la compu el panel de marcar sea más ancho que el tablero.

El botón «Cargar video» está al lado de «A jugar» (en el top, en cada lista, junto a «Elegir» y «Corregir») y los cinco
juegos están también en «Editar un video». En todos los juegos los botones se llaman igual: «Cargar video» (a la
izquierda) y «A jugar» (a la derecha). En carrera, «Vaciar la tanda» pasó arriba de la lista para que la barra
de abajo sea igual en los tres juegos: el contador, «Cargar video» y el botón verde.

<a id="sec-formatos-con-fondo-magenta-o-transparentes-grande-median"></a>

## Formatos con fondo magenta o transparentes (Grande, Mediano, Chico)

En «El video», al final de la ronda, se elige el formato: **Transparente** (para CapCut de la Mac: cada cuadro en PNG
con transparencia, en un .mov en 4K (2160 × 3840; desde el 23/12/2026, y si el equipo no puede, ofrece 1080) a 60 cuadros, con el audio de la cámara en PCM; va arriba de la cámara
sin «Eliminar fondo»; lo arma `js/mov-png.js`, y pesa entre 1 y 8 MB por segundo, según cuánto se
mueve: un cuadro igual al anterior, píxel por píxel, se guarda una sola vez, y los demás los vuelve a comprimir
`js/png-chico.js` en segundo plano, sin tocar la imagen; probado en CapCut de la Mac, PF, 22/12/2026) o **Con fondo magenta** (para
CapCut del celular, que no abre ese .mov; lo de abajo). Queda el último elegido (`pfc:formato-video`); la primera vez,
transparente en la compu y magenta en el celular. Sin magenta, los escudos van con bordes suaves también afuera de la
placa. PF probó en CapCut de la Mac que el PNG en .mov respeta la transparencia; ProRes 4444 y WebM con transparencia
salían con fondo negro, y en CapCut del iPhone ninguno de los tres.

Los formatos de Punto Fútbol de poner escudos o jugadores en categorías salen como una gráfica sobre fondo magenta,
que va arriba de la cámara y en CapCut se saca con Eliminar fondo → Clave cromática (intensidad 25). El fondo va en
bloques de 2 × 2 píxeles y es verde si la gráfica tiene más rosa o violeta que verde (`js/motor-magenta.js`). Todo lo que se
decidió (medidas, colores, tiempos, sonidos) está en `docs/formatos-magenta.md`. El juego es `categorias`
(«Grande, Mediano, Chico»): la placa con los colores de la bandera del país y las palabras (GRANDE/MEDIANO/CHICO para
clubes, GRANDE/MEDIANA/CHICA para selecciones, LEYENDA/ÍDOLO/CRACK para jugadores), la presentación de escudos, y cada
escudo que entra al centro y va a su franja en la marca de la respuesta, con woosh al entrar y pop al ubicarse.

**Leyenda, Ídolo, Crack** (`#/categorias/jugadores`, su propia tarjeta en el inicio) es el mismo juego con jugadores:
en el paso 1, «+ Subir fotos» toma los PNG de PF (el círculo con el nombre, hecho en Canva), los achica a 600 de lado y
los guarda en el celular, en el almacén `fotos` con clave `lic:<id>` (con su nombre, que sale del nombre del archivo);
la × de cada foto la borra. Si no hay tiempo de pasar las fotos (por ejemplo, se arma en la cancha), «Solo el nombre del
jugador» + «Agregar» lo suma con solo el nombre: un círculo negro con borde blanco y el nombre en blanco (600 × 600, PNG
transparente, con `sinFoto: true`), que se trata como una foto más. Después, en la pantalla de marcar, «Fotos de los
jugadores» muestra cada uno con «Poner foto» (o «Cambiar»): la foto reemplaza al círculo en el juego y en la
presentación, y queda en el celular para ese jugador (con su clave, `items[].clave`). En la ronda va la imagen misma,
así viaja con «Guardar en Archivos» y se abre igual en la Mac. La placa es la del país que se elija (Uruguay, por
ejemplo) y las palabras, LEYENDA, ÍDOLO y CRACK. Las banderas que no son de franjas acostadas van como son (Francia,
Italia, México, Perú y Portugal con las franjas paradas, Brasil con el rombo y el círculo, Inglaterra con la cruz),
con líneas negras entre las filas, como Japón; Uruguay y «Brasil (amarillo)», de un solo color con líneas blancas;
«Selecciones», verde, amarillo y rojo (`js/placas.js`, `docs/formatos-magenta.md`). Son dos formatos aparte: Leyenda, Ídolo, Crack no muestra el tipo ni
las carpetas de escudos, y Grande, Mediano, Chico muestra solo Clubes y Selecciones.

En dos pasos (`#/categorias`, o `#/categorias/clubes` desde la tarjeta del inicio): 1, el tipo, de qué carpeta de
`escudos-pf/` salen los escudos, la placa y los clubes del juego, en el orden en que se le preguntaron al hincha
(«Empezar de cero» saca los elegidos; abajo dice solo cuántos van); 2, «Cargar video» o «A jugar». La
presentación no se elige antes (en la cancha nadie la mira): pasan todos los del juego, salvo el primero, que entra
último y se queda, y se sacan o se suman después, en la pantalla del video o en la de marcar. Lo elegido queda en el
celular (`pfc:categorias`). Pasan los escudos que entren en el tiempo: desde que arranca la presentación
hasta 1 s antes de la primera respuesta (si no alcanza, apenas antes). Se marca mirando el video, con la gráfica
encima: A (APARECE) cuando el entrevistador nombra el club, 1, 2 y 3 (o los botones) cuando el hincha dice la
categoría, ⌫ deshace, P marca dónde arranca la presentación (si no, va sola: pasan todos y el primer club llega al
centro 1 s antes de la primera respuesta; APARECE en el primer club corre la presentación para que termine ahí). Si no
se toca APARECE, cada escudo entra medio segundo después de la respuesta anterior. Abajo, de punta a punta, la línea de
tiempo: la onda de todo el video y la de cerca, con el cursor en el medio, los cuadros y las marcas, que se arrastran;
← y → van de a un cuadro. El woosh suena cuando ya se ve un tercio de cada escudo, y en la pantalla de marcar se corre
de a cuadros (`woosh` en la ronda). Cuándo aparece cada escudo queda en su respuesta (`aparece`) y en la pantalla de
marcar se corre arrastrando la raya punteada o con «Que aparezca acá».
**A 30 o a 60 cuadros** (PF, 23/12/2026: «si el video está grabado a 30 FPS, como que tenga una configuración a 30 FPS. Si el video
está grabado a 60 FPS, tenga una configuración a 60 FPS»; `js/cuadros.js`): los tiempos de las gráficas (20 cuadros para moverse y 10
quieta) se cuentan en cuadros del video, como en CapCut. A 60, cada una de la presentación dura medio segundo; a 30, uno entero, y
lo mismo la entrada de cada una y el viaje a su lugar. Se detecta al cargar el video (acá, en «Cargar video» y al cortar), queda en
`cuadros` y se cambia a mano en la ronda («Tiempos a», en Presentación) y al cortar (en Gráfica, que dice a cuánto está el video si es
distinto). Pasan las mismas gráficas que a 60: si a 30 no entran antes de la primera respuesta, se apuran lo justo, y nunca más que
a 60. Una ronda sin `cuadros` (las de antes) va a 60. Lo tienen Grande, Mediano, Chico; Más grande o más chico y Mejor o peor; la
grilla; Calificá; y ¿Se va o se queda? (`cuadros: true` en `js/juegos-ronda.js`). El reloj, las rayitas y las flechas ← → de las dos
pantallas de cargar el video también van en los cuadros del video.
GUARDAR Y AJUSTAR la guarda como ronda, con el audio del video desde 6 s antes de la presentación hasta 6 s después de
la última respuesta (el video no se guarda), y la abre en la pantalla de marcar. Ahí, además, «Va en» cambia la
categoría de la respuesta elegida (también con 1, 2 y 3) y se corre el comienzo de la presentación. Una respuesta no
puede ir antes de que llegue su escudo al centro, ni tan tarde que el que sigue no llegue antes de la suya. El video
limpio arranca 1 s antes de la presentación, con el audio de la cámara desde ese mismo segundo. Si el navegador no
llega a leerle el audio a un video muy pesado, avisa: sirve una copia más liviana del mismo video o solo su audio.
**En la cancha** («A jugar», abajo en el paso 1; `js/categorias-cancha.js`): mientras la cámara graba, el celular hace de
control, simple: arriba, grande, el escudo y el nombre del club que va ahora; abajo, un botón grande por categoría, con
los colores de la placa, y DESHACER y ARRANCAR / TERMINAR. Todo entra en la pantalla y los botones no se mueven. No hay
APARECE ni lista de los que ya pasaron: cada escudo aparece solo y, si hace falta, se corre después en la pantalla de
marcar. Arranca con ARRANCAR o con el primer toque, y termina solo con la última respuesta (o con TERMINAR, con las que
haya). El micrófono se prende al tocar «A jugar» (si estaba apagado en los ajustes, se prende igual: sin él no se
puede sincronizar) y se apaga al salir; la pantalla queda prendida mientras tanto, si el navegador lo deja. Unos 5
segundos después de terminar (hasta ahí, DESHACER sigue andando) la ronda se guarda (`origen: 'cancha'`, nombre
«Hincha N · Bolivia») con el audio del micrófono desde 6 s antes de arrancar hasta 5 s después del final, y en lugar de
las categorías aparecen MARCAR Y VIDEO y OTRO HINCHA. Los tiempos van en segundos desde el comienzo de ese audio. Cada
respuesta va 0,8 s antes de su toque, sin quedar antes de que su escudo llegue al centro. Arriba deja lugar de más: en
el iPhone, el sistema difumina lo que queda cerca de la hora.

Estos videos salen siempre en 4K (2160 × 3840) a 60 cuadros por segundo exactos, armados cuadro por cuadro, para que
la clave cromática deje los bordes limpios (en 1080, CapCut deja bordes rosados al exportar). Si el equipo no puede
armarlo en 4K, no baja solo: avisa y ofrece «Armar en 1080 igual». El tamaño y la altura de la gráfica se ajustan en
PF Cancha (en la pantalla del video y en la de marcar, con los mismos números que Escala y Posición Y de CapCut en un
proyecto 4K; `escala` y `posY` en la ronda, y los últimos usados en `pfc:categorias:encuadre`;
los demás juegos, cada uno el suyo, en `pfc:encuadres`: `conEncuadre`, en `js/rondas.js`. El 11 ideal nuevo arranca al 94 %, para que
la cancha entre justo entre los costados de la plantilla, PF, 23/12/2026; uno de antes, sin `escala`, va al 100 %), porque achicada en
CapCut los escudos entran cortados: acá se achica la placa y los escudos siguen entrando y saliendo por el borde de la
pantalla. En CapCut la gráfica va en 100 % y 0. Los bordes de los escudos y de la placa caen en bloques de 4 × 4
píxeles (ver `docs/formatos-magenta.md`).

<a id="sec-grilla-de-graficas"></a>

## Grilla de gráficas

`#/grilla` (su tarjeta en el inicio, en «Formatos de Punto Fútbol»): «¿Te hubiese gustado que juegue en Bolivia?» y
parecidos («el mejor que enfrentaste, por país»…). Un diseño para muchos formatos: solo cambian las gráficas. Lo decidió
PF el 14/12/2026 sobre el boceto «Grilla de gráficas · boceto».

- **Paso 1** (la misma pantalla que Leyenda, Ídolo, Crack): el título del video, «+ Subir gráficas» con los PNG de PF
  (la de antes de cada jugador y, si está, la del SÍ, con el mismo nombre y «-si» al final: `Moreno.png` y
  `Moreno-si.png`; se emparejan solas, sin importar tildes ni mayúsculas) o «Solo el nombre del jugador» (un círculo
  con el nombre, hasta que esté la gráfica). Se tocan en el orden en que se preguntan: es también su lugar en la
  grilla. Con RESPONDIÓ / NO SABE, «Brasil-si2.png» es el segundo que nombró para ese país (ver OTRO JUGADOR, abajo).
  Quedan en el celular (almacén `fotos`, clave `grilla:<id>`, con `foto`, `foto2` y, si hay, `foto3`); lo elegido, en
  `pfc:grilla`, aparte de Grande, Mediano, Chico.
- **Estilos** (en el paso 1, arriba; `ESTILOS_GRILLA` en `js/categorias-elegido.js`). Cada uno trae sus botones (`botones`
  en la ronda), sus palabras (jugadores, países o equipos), su título de ejemplo y sus gráficas aparte en el celular,
  para que no se mezclen; el título y los elegidos se guardan por estilo (`porEstilo` en `pfc:grilla`):
  - **¿Te hubiese gustado…?** (`grilla:`): SÍ / NO. SÍ cambia a la gráfica del SÍ, NO le pone la X.
  - **El mejor, por país** (`grilla-pais:`) y **El mejor, por equipo** (`grilla-equipo:`): RESPONDIÓ / NO SABE. La
    gráfica de antes es la bandera o el escudo; RESPONDIÓ pasa al jugador que nombró (que se pone después, en Rondas:
    «Poner la de la respuesta») y NO SABE la deja como está, sin X y sin sonido.

  **Banderas y escudos para tocar** (`catalogo()` en `js/categorias-fotos.js`): en «El mejor, por país» están las banderas
  de `banderas/` (37, de las PNG de PF, en `js/banderas.js`); en «El mejor, por equipo», los escudos de PF de la
  carpeta que se elige en «Escudos de». Se tocan como los escudos de Grande, Mediano, Chico: al tocar uno se guarda
  como una gráfica más del estilo (la de antes) y queda elegido. Si ya estaba solo con el nombre, se le pone la
  imagen. Un «Brasil-si.png» que se sube sin haber tocado Brasil se arma con la bandera, no con el círculo del nombre.
  Lo que no está (por ejemplo, Japón) se sube o se escribe como siempre, y aparece en la misma lista, por orden
  alfabético.

  Lo guardado antes de los estilos se sigue leyendo: las gráficas que estaban (todas en `grilla:`) quedan en
  «¿Te hubiese gustado…?», y si lo último tenía RESPONDIÓ, abre en «El mejor, por país».
- **En la cancha**: la misma pantalla de Grande, Mediano, Chico, con dos botones, **SÍ** (verde) y **NO** (rojo), o
  RESPONDIÓ (verde) y NO SABE (gris).
  **Cargar video**: la misma pantalla del video, con A (crece) y 1 / 2 (SÍ / NO).
- **La gráfica** (`js/grilla-video.js`): la grilla está puesta desde el principio, con las filas que dejan los círculos
  más grandes en una zona de 960 × 700 (8 → 4 + 4, 13 → 4 + 5 + 4, 16 → 4 de 4, 21 → 5 + 5 + 6 + 5; las filas con uno más, en el medio).
  Presentación como Grande, Mediano, Chico: encima de la grilla pasan grandes, de derecha a izquierda, los que entren
  en el tiempo. Después, cada uno crece desde su lugar hasta el centro en medio segundo (grande, mide de alto lo mismo
  que la grilla); con el SÍ cambia de golpe, con saltito, a la gráfica del SÍ (si no está, un círculo verde con el
  nombre); con el NO le aparece encima el círculo rojo con la X. 1 s después vuelve a su lugar y recién ahí crece el
  siguiente: nunca se pisan. Woosh al pasar cada uno de la presentación y al salir el último; en el juego suenan solo
  las respuestas, «correcto» en el SÍ y «error» en el NO (en «Woosh», en Ajustes, se puede sumar uno a mitad de camino
  de cada uno que crece, `wooshCrece`, y correrlos a todos de a cuadros).
- **En Rondas**: cada respuesta tiene, además, dos rayas punteadas que se arrastran, «crece» y «vuelve» (o «Que crezca
  en el cursor» / «Que vuelva en el cursor», y «… solo» para volver a lo automático). «Las gráficas» pone o cambia la de
  antes y la del SÍ de cada jugador (y quedan en el celular). En «Tamaño y lugar», además, «Filas» (0 es automático).
  El video sale igual que Grande, Mediano, Chico: transparente o magenta en 4K.

<a id="sec-mas-grande-o-mas-chico"></a>

## Más grande o más chico

`#/escala` (su tarjeta en el inicio, en «Formatos de Punto Fútbol»). La pregunta es siempre sobre el equipo del hincha:
«¿Bolivia es más grande o más chica que Brasil?». Lo decidió PF el 15/12/2026 sobre los bocetos «regla».

- **Paso 1** (el de Grande, Mediano, Chico): el tipo, la carpeta, **el equipo del hincha** (el que va en el círculo de
  la barra; no aparece entre los rivales), la placa y **los colores de la barra**: salen de la placa y se pueden
  cambiar a mano (o «Volver a los de la placa»). Los rivales se tocan en el orden en que se preguntan. Lo elegido
  queda en `pfc:escala`, aparte de Grande, Mediano, Chico.
- **En la cancha**: MÁS GRANDE, IGUAL y MÁS CHICO (en selecciones, MÁS CHICA): lo que dice el hincha de su equipo.
  **Cargar video**: con 1, 2 y 3.
- **La gráfica** (`js/escala-video.js`, medidas en `docs/formatos-magenta.md`): arriba, la barra con el escudo del
  hincha en el círculo, «MÁS CHICO» y «MÁS GRANDE» encima y 2 lugares vacíos de cada lado. Abajo entra grande cada
  rival, de derecha a izquierda y seco; con la respuesta, se achica y se mete en la barra pegado al escudo del hincha,
  debajo de la palabra que dijo (MÁS GRANDE a la derecha, MÁS CHICO a la izquierda). Los iguales, chiquitos adentro del círculo. La barra se estira hacia el lado que se llena y el
  escudo del hincha se corre: dónde queda cuenta cómo le fue. Si no entran a buen tamaño, dos filas. Nada pasa los
  bordes laterales de la plantilla de PF.
- **En Rondas**, como Grande, Mediano, Chico, y en Ajustes, «Colores de la barra». El video sale transparente o
  magenta en 4K.

<a id="sec-taller-de-graficas"></a>

## Taller de gráficas

`#/taller` (PF, 19/12/2026; la tarjeta está arriba en el inicio, al lado de «Editar un video»): en lugar de armar en
Canva la gráfica de cada jugador, se sube la foto normal, se acomoda en el círculo con el aro de la bandera y sale el PNG
de 3375 × 3375 con el fondo transparente, igual a las de Canva. Todo en `js/taller.js`.

- **Biblioteca** (`#/taller`): los jugadores ya hechos, por tanda (PF, 21/12/2026): la última que se subió, arriba de
  todo, y adentro en el orden en que se subieron; lo que se sube con menos de dos horas de diferencia es la misma tanda.
  A cada tanda se le puede poner nombre o elegirla entera, y «Mover a…» pasa a otra tanda los elegidos (o los separa en
  una nueva). También en A–Z, con buscador y filtro por país. El orden que se ve es el que pasa a «Ajustar» y «Ver
  juntos». Cada jugador lleva su `grupo`; los nombres, en `pfc:taller:nombres-tandas`. Se tocan para elegirlos y abajo
  aparecen «Ver juntos» y «Ajustar». «+ Subir fotos» elige una o varias fotos del celular.
- **Subir** (`#/taller/subir`): el nombre (sale del nombre del archivo si no es «IMG_…»; si trae el país, el país va al
  aro) y el país del aro, de las banderas de `banderas/` (o «Sin bandera», aro blanco). Si ya hay uno con el mismo
  nombre, pregunta «Reemplazar» o «Dejar los dos».
- **Ajustar** (`#/taller/ajustar`): un dedo mueve, dos agrandan y giran; en la compu, arrastrar, pellizcar el trackpad
  sobre la foto, ↺ ↻ − + y las flechas del teclado (deslizar con dos dedos mueve la página). Guías de cabeza, ojos y
  mentón (dónde quedan en las 14 gráficas de Canva de PF), «Deshacer», «Desde cero» y la tanda entera abajo. **La foto
  nunca se sale de sus bordes** (PF, 19/12/2026): no deja achicar más de lo que da la foto ni correrla afuera, así
  ninguna gráfica queda con huecos (`limitar`). Si la foto es chica (agrandada más de 4 veces), avisa que puede verse
  borrosa, con una línea debajo de «Listo» (sin cartel). Lo corregido ocupa siempre el lugar de dos líneas, así el
  círculo no salta. «Automática» vuelve a como la dejó la automática (o, si el jugador entró sin ella, la corre ahí).
- **Luz y color** en Ajustar (PF, 21/12/2026): brillo, contraste, luces, sombras y color, de -100 a 100 (`js/luz.js`,
  píxel por píxel: el `filter` del canvas no anda en todos los iPhone). La foto guardada no se toca: el ajuste (`luz`) va
  con el jugador y se aplica al dibujar, así sale igual en la biblioteca, el PNG y los juegos. Se deshace con lo demás,
  «Volver a la foto original» lo saca y «Poner en toda la tanda» lo copia. Con «Otra foto» arranca sin ajustes.
- **⌘Z y ⌘⇧Z** en Ajustar (PF, 19/12/2026): deshacen y rehacen lo que se movió, giró o agrandó (en Windows, Ctrl+Z y
  Ctrl+Shift+Z o Ctrl+Y), por jugador. El botón «Deshacer» hace lo mismo que ⌘Z.
- **Borrar una gráfica** (PF, 19/12/2026): en Ajustar, «Borrar», al lado de «Cambiar nombre o país» (también está
  adentro de esa hoja). Va a la papelera y el aviso de abajo deja deshacerlo.
- **El aro con los colores del equipo** (PF, 19/12/2026): en «Subir fotos» (botón «Colores del equipo» de cada foto,
  con «Poner este aro en todas»; hay equipos ya armados, `EQUIPOS_ARO` en `js/dibujos-aro.js`) y en Ajustar, «Editar» (nombre, país y aro): «Bandera del país»
  o «Colores del equipo», con 1 a 3 colores a mano y cómo se pintan: un color, mitades, franjas, bastones (verticales,
  con su cantidad), banda (↘ baja o ↗ sube; con 3 colores, con bordes) o salvavidas (pedazos alrededor del aro). Es una
  bandera redonda recortada por el aro (`pintarDibujoAro`; `j.aro`, `DIBUJOS_ARO` en `js/taller.js`). El país queda para la ficha y «El mejor, por país».
  «Duplicar» hace una copia con la misma foto y el mismo ajuste («Nombre 2»), para tener las dos versiones. En la tanda,
  «Cambiar el aro de todos» lo pone a toda la tanda de una vez. El aro viaja en «Compartir biblioteca».
- **Cambiar la foto** (PF, 19/12/2026: la misma foto mejorada con Gemini): en Ajustar, «Cambiar la foto» reemplaza la
  foto y deja el mismo ajuste (`conOtraFoto`, en `js/taller-base.js`): si tiene la misma forma, más grande o más chica, queda
  exactamente igual; si cambió la forma, se encima por la cara (la automática en las dos fotos) o, sin cara, por el centro.
- **La automática** (`js/automatica.js`, PF 19/12/2026): al subir, cada foto se acomoda sola («Acomodando 3 de 8…»),
  con la regla de la «fila 1» de las pruebas: la cabeza del tamaño de las 14 gráficas de Canva de PF y centrada, sin
  contar el pelo suelto. Usa dos modelos en el navegador, sin señal, con onnxruntime-web (`js/vendor/ort/`, 11 MB que se
  guardan una vez): `modelos/yunet.onnx` (la cara, YuNet de OpenCV) y `modelos/persona.onnx` (la persona, el modelo de
  selfie de MediaPipe pasado a ONNX); de dónde salen y sus licencias, en los `LEEME.txt`. Arma la gráfica a 1125, mide
  (tamaño: ojos a boca, alto de la caja de la cara y raíz del área de la cabeza; altura: entre lo más alto de la cabeza y
  los ojos; costado: un cuarto la cara y tres cuartos la cabeza) y corrige hasta 6 veces. Tarda de 1 a 4 segundos por
  foto. Si no encuentra la cara, la foto entra llenando el círculo con la parte de arriba arriba (`encuadreInicial`) y
  avisa. El motor y los modelos se sirven de lo guardado (como todo: `sw.js`), así no gastan datos en cada uso.
- **En la compu, todo el ancho:** la biblioteca y la tanda con todas las columnas que entren; en la tanda, el panel de
  guardar a la derecha; en Ajustar, desde 1280 px, la tanda a la izquierda, el círculo grande al medio y los controles a
  la derecha (de 960 a 1279, el círculo a la izquierda y el resto a la derecha).
- **La tanda** (`#/taller/tanda`): los elegidos juntos y «Armar los PNG» (3375, como Canva, o 1200, liviana) y después
  «Guardar»: en el celular, el menú de compartir con todos juntos («Guardar en Archivos»; el iPhone pide un toque, por
  eso primero se arman); en la compu, a Descargas. El nombre del archivo es el del jugador, sin tildes.
- **Usar en un juego** (en la tanda, PF 19/12/2026): manda la tanda al paso 1 de Leyenda, Ídolo, Crack, de la grilla «El
  mejor, por país», de «Mejor o peor» o de la pirámide, sin guardar ni volver a subir nada. Entran por el mismo camino que
  «+ Subir» de ese paso (`recibirDelTaller` en `js/categorias.js`), así cada formato las toma con sus reglas: con el
  nombre del jugador, o en «El mejor, por país» con el del país y «-si» (`Brasil-si`, `Brasil-si2`… hasta 4; los que no
  tienen país no van). Si en ese juego ya hay uno con el mismo nombre, se le cambia la gráfica en vez de sumar otro.

Medidas, las de las gráficas de PF: la foto en un círculo de 1567 de radio y el aro de 1567 a 1600 (entra 2 px debajo de
la foto para que no quede una raya), sacado de cada bandera redonda al 90 % del radio en cada ángulo; afuera,
transparente. Se guarda en el celular: la foto original en el almacén `fotos` con la clave `taller:<id>` (hasta 4000 px
de lado), los datos en `pfc:taller:jugadores` (nombre, país, medidas y el encuadre `A`, como `setTransform`, con `A0` el
de entrada) y la tanda en `pfc:taller:tanda`. Entra solo en el respaldo general. «Compartir biblioteca» y «Recibir
biblioteca» pasan todos los jugadores en un .json (`pf-cancha-taller`): recibir suma y, si llega uno que ya está,
pregunta «Reemplazar» o «Dejar las mías». Borrar un jugador lo manda a la papelera.

<a id="sec-en-la-compu"></a>

## En la compu

Con mouse y pantalla de 1024 de ancho o más (en el celular no cambia nada):

- **El inicio**, a lo ancho: arriba los clubes en una fila; abajo los formatos de Punto Fútbol, cuatro en fila; al
  final, fútbol argentino y la edición, cada uno en su fila (los cuatro de la edición, uno al lado del otro). Las tarjetas se levantan y se marcan en verde al pasar
  el mouse. La página de cada club, con sus juegos en fila.
- **Antes de jugar** (PF, 16/12/2026): elegir el club, los jugadores de «¿Se va o se queda?», la tanda de «¿De quién es
  esta carrera?», las listas del top y los campeones, a lo ancho y no en la columna del celular. Los jugadores y las
  carreras, en tres columnas; los clubes, cuatro en fila; la barra de abajo en una fila: los ajustes a la izquierda y
  el botón de jugar a la derecha.
- **El paso 1 de los formatos**, en dos paneles: a la izquierda los escudos (o los jugadores) para elegir; a la
  derecha, «En este orden», los elegidos en el orden en que se preguntan, que se cambia arrastrándolos o con ↑ y ↓
  (× saca uno). En «Más grande o más chico», arriba del panel, el equipo del hincha.
- **Rondas guardadas**, en tarjetas, cada una con su gráfica como queda al final (solo lo dibujado, sin el aire de
  alrededor).
- **Deslizar con dos dedos** hacia los costados (sobre la línea de tiempo) ya no es «volver a la página anterior» del
  navegador (`overscroll-behavior-x: none`).
- **En la pantalla del video**, en «Los que pueden pasar», los prendidos pasan y los apagados no. Tocando uno apagado,
  pasa también: si no entra en el tiempo, la presentación arranca antes, lo justo (no antes del principio del video).
  Lo mismo en Rondas, con «+ Sumar». Sin límite de cuántos. Y al marcar cuándo aparece (o contesta) el primero, los
  que pasaban siguen pasando: si hace falta, la presentación arranca antes.
- **Sin presentación:** en la pantalla del video, «Sin presentación (sacar a todos)» la saca de un toque (y «Poner la
  presentación» la vuelve a poner); en Rondas, lo mismo con «Sin presentación» y «Poner la presentación (todos)».
  Sin presentación, en la grilla está la grilla desde el principio y el primero crece cuando lo preguntan.
- **En la grilla, la presentación nunca saca a nadie:** con el arranque marcado, pasan todos los elegidos a su ritmo
  de siempre, aunque los últimos sigan pasando mientras crece el primero (la presentación va por encima).
- **OTRO JUGADOR (O)**, en la pantalla del video de la grilla con RESPONDIÓ / NO SABE (el formato de Saviola: «el
  mejor con el que compartiste cancha, por país»): si nombra a un segundo del mismo país, desde ahí aparecen los dos
  juntos, lado a lado y casi del tamaño de uno solo cada uno; al volver a su lugar quedan en un círculo partido al
  medio (el primero a la izquierda, el segundo a la derecha, raya blanca en el medio). El segundo es la gráfica
  «-si2» (`src3` en la ronda; si falta, un círculo verde con «+1», y se pone en Rondas con «Poner el otro»). Queda
  como marca punteada «otro de …» y, en Rondas, como «Otro jugador» (`otro` en el acierto); con él, vuelve solo 1 s
  después del otro. ⌫ lo deshace. **Hasta 4 por país:** cada O suma uno más (`otro2` y `otro3` en el acierto,
  «-si3» y «-si4» como `src4` y `src5`); en el centro van todos lado a lado y en su lugar el círculo se parte en
  tantas franjas como jugadores: armado como las gráficas de PF: la bandera (la de antes) como círculo entero atrás
  y las fotos encima, en un círculo un 2,5 % más chico, así queda el aro fino con los colores de la bandera; cada
  gráfica a tamaño real, sin aro blanco, y rayas blancas finas entre las fotos. En Rondas, «Tercer jugador» y «Cuarto jugador» aparecen cuando está el anterior.
- **VUELVE A SU LUGAR (V)**, en la pantalla del video de la grilla: el último que contestó vuelve a su lugar recién
  ahí (si no, vuelve solo, 1 s después de la respuesta), para dejar más tiempo la gráfica cuando se quedan hablando
  del jugador. Queda como marca punteada «vuelve …», que se arrastra, y pasa a Rondas como la marca «vuelve».
- **Atajos como en CapCut**, en la pantalla del video: ← y → un cuadro (con ⇧, 1 s); ↑ y ↓ la marca anterior o la
  siguiente; Inicio y Fin, al principio o al final; ⌘+ y ⌘− acercan o alejan la línea de tiempo.
- **⌘Z deshace y ⌘⇧Z rehace** en la pantalla del video (en Windows, Ctrl): las marcas, las apariciones, el arranque de
  la presentación y quiénes pasan.
- **Pellizcar en el trackpad** acerca o aleja la línea de tiempo de a un paso, sin saltar de golpe.

<a id="sec-bateria"></a>

## Batería

Quietas, las pantallas no redibujan nada. Las dos que sí tienen un redibujo seguido, la de cargar video
(`vueltaV` en `js/cargar-video.js`) y la compartida de los otros formatos (`vuelta` en `js/categorias-pantalla-video.js`), lo hacen 60
veces por segundo solo mientras el video suena, se lee su audio o se acaba de tocar algo; en pausa y sin tocar nada,
se fijan 4 veces por segundo, y cualquier toque, tecla, ruedita o cambio del video las despierta al instante. El reloj
se reescribe solo cuando cambia. En 5 s en pausa, la de falta pasó de 807 ms de trabajo y 300 rearmados de la página
a 9 ms y ninguno (18/12/2026). El micrófono y el audio se apagan al salir de cada juego (`salirDelJuego`, en `js/app.js`, que
llama al `salirDe…` de cada uno: un juego nuevo se suma ahí. Hasta el 23/12/2026 faltaba Calificá, y al salir quedaban prendidos el
micrófono y el dibujo).

En la cancha, los juegos con lienzo dibujan mientras algo se mueve. Calificá, el Mano a mano, el pan y queso y el 11 ideal
dibujaban sus 1920 × 1080 a 60 por segundo también quietos; desde el 23/12/2026, 5 s después de lo último que se tocó (lo que
más tarda en acomodarse son 3,4) pasan a 2 por segundo, y con cualquier toque vuelven al instante (`soloSiSeMueve`, en
`js/pantalla.js`).

Mientras suena una ronda, la vista previa del tablero se dibuja 60 veces por segundo. En el iPhone, los tableros de
1920 de ancho (campeones, carrera, falta) se ven a unos 350 puntos: si se ve a menos del 60 % del tablero, el lienzo
se hace del tamaño en que se ve (con los píxeles de la pantalla) y el motor dibuja a través de `escalado`
(`js/rondas-pantalla.js`), que le suma la achicada a cada medida que pone, achica las sombras y le dice que el lienzo
mide lo de siempre; los motores no se tocan y el video armado sale entero (para armar, el lienzo vuelve a su tamaño).
Comparado cuadro por cuadro con la vista de antes en los 9 motores, a lo largo de rondas enteras: la diferencia es
solo el borde, más nítido. El texto de ayuda de abajo de la onda se escribe solo si cambió. En el celular, el video,
sus efectos y las pistas de efectos solo tienen ENVIAR (`soloEnviar`, en `js/sonidos.js`): BAJAR dejaba copias en
Archivos › Descargas.

<a id="sec-sin-senal"></a>

## Sin señal

La primera vez que se abre con internet, el celular guarda todo: pantallas, letras y fotos. Después anda sin señal.

**Y con señal floja abre igual de rápido** (PF, 26/12/2026). Antes las pantallas (el HTML, el CSS y los 140 `.js`) se le pedían
primero a internet y recién sin señal salían de lo guardado: con la señal floja de una cancha llena se quedaba esperando a
internet por cada archivo (con cada pedido tardando 1 segundo abría en 26,5 s; con 3, no abría en un minuto), y si el servidor
contestaba un error, ese error se guardaba encima de la pantalla buena y después no abría ni sin señal. Ahora **todo sale de
lo guardado, sin preguntarle a internet** (`responder`, en `sw.js`): lo guardado es de una sola versión, entera; lo que no
estaba guardado se pide y se guarda solo si vino bien (nunca un error); `sw.js` y `sw-archivos.js` no se guardan (son los que
dicen qué versión hay publicada). **La versión nueva** llega por `sw.js`: el navegador lo mira al abrir, y la app al volver a
ella o al inicio (a lo sumo una vez por minuto; `mirarSiHayVersion`, en `js/app.js`); se baja aparte (solo lo que cambió) y
recién completa reemplaza a la anterior: si no termina de bajar, queda la anterior entera. Cuando está lista, en el inicio y sin
nada abierto encima **se carga sola**; en las demás pantallas aparece «Versión nueva · Actualizar». O sea: al abrir se ve
primero la versión guardada, y la nueva unos segundos después. La prueba, `pruebas/tmp/v20/red.mjs`, corre también en GitHub
con WebKit, el motor de Safari.
**Una versión que ya está guardada entera no se baja de nuevo** (27/12/2026). Safari a veces instala dos veces seguidas la
misma versión; la segunda ya no encontraba la versión anterior de donde copiar (la primera la había borrado al activarse) y
bajaba todo otra vez, los 18 MB. Lo mostró la revisión de GitHub con WebKit: «bajó solo lo que cambió» fallaba de a ratos, y
cuando no fallaba bajaba 2 archivos en vez de 1. Ahora `instalar()`, en `sw.js`, mira primero si esta versión ya tiene
guardadas sus huellas (se guardan al final, así que si están, está entera) y no hace nada más. La prueba lo fuerza con un
`sw.js` que trae la misma versión y un renglón más: antes bajaba los 1015 archivos; ahora, 0.
Y archivo por archivo, lo que esta misma versión ya guardó no se baja ni se copia de nuevo: las dos instalaciones de Safari
pueden ir a la par, y una instalación que quedó a medias por la señal sigue desde donde quedó (la prueba le saca 40 archivos a
lo guardado y baja esos 40, no los 1016).
En el iPhone conviene agregarla a la pantalla de inicio: en Safari, Compartir → Agregar a inicio.
Y el inicio lo avisa (PF, 26/12/2026; `js/instalar.js`): en el iPhone y el iPad, abierta desde Safari como una página más, Safari
le borra a un sitio todo lo que guardó (las rondas, las fotos, los ajustes) a los siete días de usarlo sin entrar a ese sitio;
desde el ícono de la pantalla de inicio no pasa. El cartel sale solo ahí (no desde el ícono, ni en la compu, ni en Android), no
se puede cerrar y, si en Safari ya hay rondas, dice que no pasan solas al ícono y lleva al respaldo. La prueba:
`pruebas/tmp/v19/instalar.mjs`.

Desde el 17/12/2026, al actualizar se baja solo lo que cambió: `sw-archivos.js` lleva la huella de cada archivo
(`self.HUELLAS`, la arma `scripts/preparar-imagenes.py`) y `sw.js` copia de la versión anterior lo que tiene la misma
huella. Los escudos de `escudos-pf/` (que se guardan la primera vez que se ven) también pasan de una versión a la
otra, y al abrir una edición de «¿Qué equipo falta?» se piden todos los suyos, así andan sin señal en la cancha. Cuando
llega una versión nueva aparece «Versión nueva · Actualizar» en la fila de arriba de las pantallas que no son de
juego, en el lugar de la marca (así no tapa «← Juegos»), y la app le pide al navegador que no borre lo guardado si se queda sin espacio (`navigator.storage.persist`).

Las imágenes que sube PF (fotos, fondos, escudos subidos, Leyenda, Ídolo, Crack) se guardan como imagen (Blob) en el
almacén `fotos`, y no como texto (data URL), que ocupa un tercio más (PF, 17/12/2026). Afuera de `js/rondas.js` se
siguen guardando y leyendo como data URL; las que estaban como texto se leen igual y se pasan solas a imagen una vez
(`pasarFotosViejas`, marca `pfc:fotos-como-imagen`).

Mientras se arma el video, abajo de la barra dice cuánto va y cuánto falta («45 % · faltan unos 2 minutos»),
calculado por lo que tardó hasta ahora (PF, 17/12/2026).

<a id="sec-reportar-un-problema"></a>

## Reportar un problema

`#/reporte` (`js/reporte.js`; PF, 24/12/2026: de viaje sin la compu, si algo falla en el iPhone no hay cómo ver qué pasó). La
app anota sola los errores del navegador, lo que avisa por la consola y las últimas pantallas por las que se pasó
(`pfc:reporte:errores`, los últimos 20, y `pfc:reporte:pasos`, las últimas 12) y, desde el 31/12/2026, cuánto tardó cada
video armado y en qué (`pfc:reporte:armados`, los últimos 12). La pantalla muestra todo junto, con la
versión (la que está corriendo en ese aparato, `js/version.js`, y la publicada si es otra: así se ve si falta actualizar), el equipo y el espacio usado, y se copia o se envía para pegarlo en el chat. No sale del equipo. Se llega desde el
inicio, en «Para la edición». El archivo se carga primero en `js/app.js`, así anota también lo que falle al cargar los demás.

<a id="sec-papelera"></a>

## Papelera

En la compu va a lo ancho, en tarjetas (PF, 23/12/2026), con la foto de lo que era una foto.

Lo que se borra (una ronda, una pista de efectos, una foto de Leyenda, Ídolo, Crack o una gráfica de la grilla, de
«Mejor o peor» o de la pirámide, una edición de «¿Qué equipo falta?» o uno de sus jugadores, un jugador del taller de gráficas) va a la papelera
(`#/papelera`, `js/papelera.js`, PF 17/12/2026): queda 30 días, se puede recuperar y después se borra solo al abrir la
app. Al borrar aparece «Deshacer» unos segundos. Las rondas quedan en su almacén con `borrada` (la fecha) y su pista de
efectos viaja con ellas (`pistaEnPapelera`); lo demás se anota en `pfc:papelera`, y cada formato dice cómo se recupera
y cómo se borra del todo (`registrarEnPapelera`). Las fotos no entran ahí: quedan en el almacén `fotos` con la clave
`papelera:<clave>:<cuándo>` (`moverFoto`, en `js/rondas.js`), que nadie más lee, y vuelven a su clave al recuperarlas.
«Borrar las que tienen video» es para liberar lugar: esas se borran del todo. Una foto no se recupera si mientras tanto
llegó o se subió otra con el mismo nombre (quedarían dos iguales): primero hay que borrar la otra.

El aviso «Deshacer» (`avisarBorrado`) se va al cambiar de pantalla; lo borrado sigue en la papelera. También aparece,
sin papelera, al sacar la foto de una ronda y al tocar «Volver a los números de la lista» o «Volver a la elección
automática» en el Top.

<a id="sec-videos-armados"></a>

## Videos armados

`#/armados` (`js/armados.js`, `js/armados-pantalla.js`; PF, 31/12/2026: «guardar el video terminado adentro de la app hasta que
lo bajes»: antes, si se salía de la pantalla sin bajarlo, había que armarlo de nuevo).

- Cada video que se arma sobre la cámara queda guardado en el aparato, en su propia base (`pf-cancha-armados`, con los
  almacenes `datos` y `videos`), aparte de lo guardado: pesa mucho y **no va en el respaldo**. Uno por ronda: armar de
  nuevo (o cambiarle solo el sonido) pisa el anterior. Desde el 1/1/2027 lleva también la lista de sus tramos (`tramos`),
  para armar de nuevo solo lo que cambie (ver «Armar de nuevo solo lo que cambió», en la pantalla de cortes); uno guardado
  antes no la tiene, y se arma entero. Al terminar, la pantalla dice si quedó; si no entra en el aparato,
  lo dice en rojo y el video recién armado se puede bajar igual, como siempre.
- Si se sale sin bajarlo (o el iPhone cierra la página), al volver a la ronda está **«Ya armaste este video»**, con su botón
  para enviarlo o bajarlo sin elegir de nuevo el video de la cámara: en el paso de elegir el video y, con el video
  abierto, en el panel (entre lo de «Más»).
- La pantalla «Videos armados» (se entra desde el inicio, en «Para la edición», y desde «Rondas guardadas», en lo que
  ocupa la app) los lista con su peso y cuándo se armaron, para enviarlos, bajarlos, mirarlos o borrarlos, y dice cuánto
  ocupan en total. En la compu y en el iPad acostado van a lo ancho, en tarjetas, como la papelera.
- Se van solos: los que ya se bajaron o enviaron, a los 7 días; y los de una ronda que ya no está. Los demás quedan hasta
  que se borran. `limpiarArmados` corre al abrir la app y al abrir la lista.
- En «cuánto ocupa PF Cancha» (`js/espacio.js`) van aparte, con su enlace: si no, se contaban como «La app».
- Arriba de la lista va **la fila de armados** (`js/fila-armados.js`), cuando tiene algo: las rondas que esperan, con «Sacar» y
  el botón para armarlas, y cómo salió cada una de las que ya pasaron.
- Lo prueba `pruebas/tmp/v33/armados.mjs`.

<a id="sec-deshacer-y-rehacer"></a>

## Deshacer y rehacer

PF, 29/12/2026: «cuando uno edita, ya sea en la ronda como en la edición, debería estar la opción de volver para atrás, de
deshacer, y de rehacer… capaz que sin querer muevo cuándo aparece un jugador, y para volver tengo que arrastrarlo todo».

- **En la ronda** ya estaba (`js/rondas-deshacer.js`, hasta 60 pasos, Cmd + Z): ahora los dos botones están a la vista, con
  su nombre (ver «Rondas guardadas y video limpio»).
- **En la pantalla de cortes**, los dos botones redondos de la barra (`js/camara-cambiar.js`).
- **En las ediciones** (`js/pasos-edicion.js`), en los doce juegos que las tienen: ¿Qué equipo falta?, ¿Quién es?, Adivinar
  la transferencia, ¿Dónde jugaron juntos?, el pan y queso, el 11 ideal, el censo, Versus, Mano a mano, ¿Quién es más
  grande?, 5, 4, 3, 2, 1 y Calificá del 1 al 10. Dos botones arriba a la derecha, en la barra de la pantalla, que en la
  edición queda fija al bajar (así están siempre a mano); en la compu, también Cmd + Z y Cmd + Mayús + Z, fuera de un campo
  de texto. Cómo anda: cada juego guarda sus ediciones con `guardarEdicionesConPasos(clave, lista)`, que antes de guardar
  se queda con cómo estaba la edición que cambia. Al deshacer, vuelve esa edición entera, la pantalla se pinta de nuevo como
  al entrar y queda donde estaba. Las reglas:
  - Cuenta lo que se cambia desde la pantalla de la edición (`#/<juego>/<id>`). Si la edición cambia desde otra pantalla
    (jugando, cargando un video, en la foto de un jugador), sus pasos se olvidan: deshacer no se lleva puesto ese trabajo.
  - Lo que se escribe seguido (un nombre, letra por letra; algo que se arrastra) es un solo paso: dos cambios a menos de
    0,9 s son el mismo.
  - Lo que la pantalla acomoda sola al abrirse, antes de que se toque nada, no es un paso.
  - Las fotos no vuelven (están aparte, en la base del celular). Cuando cambia una foto (js/rondas.js avisa con
    `pfc-foto-cambiada`), los pasos de la edición abierta se olvidan y se empieza de nuevo, como en la ronda.
  - Hasta 60 pasos por edición, mientras la app está abierta: no se guardan en el celular. Una edición borrada vuelve
    desde la papelera, no desde acá.
  Un juego nuevo con ediciones guarda con `guardarEdicionesConPasos` y se anota en `TIPOS`, en ese archivo.
- Lo prueba `pruebas/tmp/v30/pasos.mjs`, en el celular y en la compu.
- De paso: `cambiarRonda` (`js/rondas.js`) lee y guarda en una sola operación. Antes eran dos, y de dos cambios hechos a
  la vez a la misma ronda se podía perder uno.

<a id="sec-compartir-y-recibir"></a>

## Compartir y recibir

Sin servidores: un archivo .json que viaja como cualquier otro (en el celular, el menú de compartir: WhatsApp, AirDrop,
Guardar en Archivos; en la compu, a Descargas). Lo común, en `js/compartir.js`. Lo que llega se revisa campo por campo.

- Las ediciones de «¿Qué equipo falta?» (ver arriba, `js/falta-archivo.js`).
- Las fotos del paso 1 (PF, 17/12/2026): «Compartir jugadores» y «Recibir jugadores» en Leyenda, Ídolo, Crack, y
  «Compartir gráficas» y «Recibir gráficas» en la grilla, «Mejor o peor» y la pirámide. Van todas las de ese formato
  (`pf-cancha-fotos`, `js/fotos-archivo.js`), y solo se reciben en el mismo formato. Si alguna ya está (el mismo
  nombre), pregunta una vez: «Reemplazar» o «Dejar las mías».
- Las listas del Top (PF, 17/12/2026): «Compartir listas» y «Recibir listas» en las listas de cada club
  (`pf-cancha-top`). Viaja lo hecho en el celular: las correcciones de números y los elegidos a mano. Cada lista que
  llega reemplaza lo que había en esa lista (si había algo, pregunta antes).

<a id="sec-respaldo"></a>

## Respaldo

`#/respaldo` (`js/respaldo.js`, PF 17/12/2026): «Guardar todo» arma un archivo .json con todo lo de `localStorage` que
empieza con `pfc:` y los tres almacenes (rondas, audios con sus muestras en base64 y fotos como data URL); en el
celular se guarda con el menú de compartir (iCloud Drive), en la compu va a Descargas. «Reemplazar todo», abajo y aparte,
borra lo de ese equipo y deja lo del archivo (la base, todo junto: si falla, no se toca nada). El inicio
recuerda guardar uno si hay algo guardado y pasaron 30 días (`pfc:respaldo:ultimo`, `pfc:respaldo:desde`).

**«Sumar un respaldo»** (`js/sumar-respaldo.js`, PF 22/12/2026: «siempre prioricemos el sumar, más que reemplazar»): agrega
lo del archivo a lo que ya hay, para pasar lo de la compu al celular y, a la vuelta, lo del celular a la compu. Antes de
sumar muestra qué entra y qué está en los dos lados.

- Una edición (con sus fotos), una ronda (con su audio), un jugador del taller o una gráfica: si no está, entra; si está
  igual, nada; si cambió, **quedan las dos** y la que llega dice «(del respaldo)». Ahí mismo se puede elegir «La de acá» o
  «La del respaldo» (entonces la de acá va a la papelera). «Igual» es por el contenido (`huella`), no por el id.
- Lo que es uno solo (los colores de un club, los números corregidos de un Top, una formación, la foto de un jugador de
  MapaFut): si es distinto queda lo de acá, salvo que se elija lo del respaldo.
- Las preferencias (formato del video, relojes, micrófono…) y la papelera no se suman. Una clave de `localStorage` nueva
  se suma sola si acá no hay nada; si es una preferencia o una lista de ediciones, va en `PREFERENCIAS` o `EDICIONES`.
- La copia lleva el id de la otra más `zz` y diez letras de su huella, así sumar dos veces lo mismo no duplica.
  `pfc:respaldo:sumado` guarda con qué huella entró cada cosa: con eso dice cuál es la más nueva.
- El archivo se lee de a pedazos (uno de 458 MB, con 116 MB de memoria). Si se corta por falta de lugar, lo de acá queda
  como estaba, y sumar de nuevo el mismo archivo sigue con lo que falta.

<a id="sec-actualizar-los-planteles"></a>

## Actualizar los planteles

Cuando cambia un club en MapaFut (jugadores nuevos, fotos, uno que se va), desde la carpeta `pf-cancha`, con la
carpeta `MapaFut` al lado y Node 24:

```
node scripts/importar-mapafut.mjs
```

Reescribe `js/planteles.js`, `sw-archivos.js` y las fotos de `img/<club>/`. Después, commit y push con GitHub Desktop.

<a id="sec-actualizar-los-tops"></a>

## Actualizar los tops

Las listas del top que no son a mano salen de los juegos de lista de MapaFut (goleadores, más partidos y DT de cada
club, por época: `src/js/data/goles-partidos-clubes.ts`). Cuando cambian en MapaFut, con la carpeta `MapaFut` al día al
lado de `pf-cancha`:

```
node scripts/importar-tops.mjs
python3 scripts/preparar-imagenes.py
```

Reescribe `js/tops-mapafut.js` (no se edita a mano); `js/listas.js` las suma después de las hechas a mano, con los
colores de cada club. Cada lista guarda su id (`mapafut-<métrica>-<época>`), así lo corregido o elegido a mano en un
celular sigue valiendo. Desde la nube, se le pide a PF el archivo de MapaFut y se pasa su ruta al script.
Después, `pruebas/tmp/v24/comparar-tops.mjs` dice qué cambió, número por número, y revisa que las listas nuevas estén bien
armadas. **Ojo con lo corregido a mano:** una corrección de «Corregir números» es una suma (+1, −1) que queda en ese celular
y se aplica encima de la lista; si el gol que se había sumado a mano ahora ya viene contado desde MapaFut, queda contado dos
veces hasta tocar «Volver a los números de la lista» (se le avisa a PF en cada actualización). La última: el 28/12/2026, con
el MapaFut del 21/12/2026 (antes, el del 09/12/2026): 34 de las 96 listas con cambios.

<a id="sec-actualizar-las-carreras-y-los-escudos"></a>

## Actualizar las carreras y los escudos

Las carreras salen de las páginas de club de MapaFut. Los escudos, de la carpeta de escudos de PF (los de Canva):
si un club no está ahí, va el de MapaFut. Después del script de arriba, desde la carpeta `pf-cancha`:

```
node --experimental-strip-types scripts/importar-carreras.mjs ../MapaFut "/ruta/a/Escudos SOLO LIGAS"
python3 scripts/preparar-imagenes.py
```

El primero escribe `js/carreras.js`; el segundo achica escudos y estadios a `img/escudos/` e `img/estadios/` y
vuelve a armar `sw-archivos.js`. El club dueño va partido alrededor de cada préstamo (`js/etapas.js`; PF, 27/12/2026). Las que ya
estaban se corrigieron sin volver a importar, con `node scripts/separar-carreras.mjs`. De cada carrera se ven 5 escudos como mucho: el primer club, el último, el del
hincha y donde estuvo más tiempo. `scripts/escudos-de-mapafut.txt` lista los clubes que todavía usan el escudo de
MapaFut, de más a menos usado: son los que conviene sumar a la carpeta de PF. Si un escudo de PF tiene otro nombre
que el club en MapaFut, se empareja a mano en `A_MANO`, en `scripts/importar-carreras.mjs`. Son 8 clubes: los 6 de
siempre y, desde el 21/12/2026, Real Madrid y Barcelona (sin estadio de fondo, como Central; sus colores, en
`js/estilos.js`). La Selección no tiene: en MapaFut las carreras son por club.

Desde la nube (sin la carpeta MapaFut entera): se traen de la Mac los `.ts` que lee el script y los escudos de MapaFut
que falten, a una carpeta con la misma forma (`src/js/data`, `src/data`, `public/assets/escudos`). Los escudos que ya
están en `img/escudos/` se usan tal cual. **Ojo:** `preparar-imagenes.py` borra de `img/escudos/` todo lo que no esté
en `scripts/imagenes-pedidas.json`; si se le deja solo lo nuevo, se restauran los demás con git y se corre de nuevo
sin ese archivo.

**Banderas.** Las banderas en círculo de PF (las exporta de Canva en 3375 × 3375) van en `banderas/`, achicadas a
1000 × 1000 (WebP calidad 92), con el nombre del país: `python3 scripts/sumar-banderas.py "<carpeta con las PNG>"`
(un archivo sin nombre se nombra con `42=Venezuela`) y después `python3 scripts/preparar-imagenes.py`, que arma
`js/banderas.js` y las suma a lo que se guarda para andar sin señal. 1000 y no 600: en el video en 1080p el círculo
grande del centro llega a unos 700 px.

Los escudos de PF también están en el repo, en `escudos-pf/`: los 462 de «Escudos SOLO LIGAS», con las mismas
carpetas y los mismos nombres, achicados de 3375 × 3375 a 600 × 600 en WebP (21 MB en vez de 860 MB; la app los
muestra a 300 × 300 como mucho). Si al importar no se le pasa la carpeta de escudos, el script usa esa. No entran a
lo que el celular guarda para andar sin señal: de ahí solo salen, achicados, los que usa alguna carrera.

<a id="sec-pruebas"></a>

## Pruebas

`scripts/probar-formatos.mjs` recorre Grande, Mediano, Chico; Leyenda, Ídolo, Crack; la grilla y Más grande o más
chico por el paso 1, la cancha (con el micrófono falso), la ronda guardada y la pantalla del video (si se le pasa un
video vertical), y comprueba que no haya errores y que en cada lugar se dibuje lo que tiene que dibujarse (la grilla,
entera desde el arranque). También Mejor o peor y la pirámide. Cómo se corre, en `CLAUDE.md`.

`scripts/comparar-exportacion.mjs` compara lo que sale de ARMAR VIDEO entre la versión de ahora y un commit anterior
(por defecto, el último), píxel por píxel: en cada ronda de una carpeta (las de «Guardar en Archivos»), 24 cuadros
repartidos por todo el video, en cada tamaño de salida (el lienzo entero; en los formatos de categorías, el magenta en
4K con su fondo y el transparente), y en falta con las cuatro transiciones. Dice cuántos cuadros dan idénticos y en qué
segundos difieren. Se corre antes de subir cada cambio, para que la exportación no pierda calidad sin darse cuenta.

Las demás pruebas (cada pantalla y cada juego, de punta a punta, con Playwright) están en `pruebas/`: ver
`pruebas/LEEME.md`. No son parte de la app ni entran en la lista para andar sin señal.

**Cómo se corren** (PF, 28/12/2026: «pruebas más rápidas… por zonas» y «correr todas las pruebas en GitHub»). La lista de las
pruebas de siempre es una sola, `pruebas/lista.mjs`, y las corre `node pruebas/correr.mjs`, que arma solo lo que necesitan
(los videos de prueba, la copia con el cambio, la de la versión publicada y los servidores). Cada prueba tiene su **zona**:
antes de subir se corren las zonas de lo que se tocó (un cambio en los juegos de ediciones no corre las de la pantalla de
cortes), que tarda minutos en vez de la hora de todas juntas.

**La revisión de cada subida** (PF, 26/12/2026) la corre GitHub sola, en cada subida a cualquier rama
(`.github/workflows/revisar.yml`; gratis, el repo es público; no publica ni cambia nada). Desde el 28/12/2026 corre **todas**
las pruebas de siempre, no solo tres, repartidas en 16 tandas, cada una en su máquina y todas a la vez: tarda unos
13 minutos. Lo que se baja para probar (los navegadores y ffmpeg) queda guardado en GitHub de una subida para la otra: una
bajada que se cuelga atrasaba toda la revisión (pasó el 27 y el 28/12/2026). Entre ellas, `node scripts/revisar.mjs`, que mira el repo sin abrir nada (están todos los archivos de la lista
para andar sin señal y cada huella es la de su archivo, o sea que corrió `preparar-imagenes.py`; `sw.js` dice la misma versión;
cada `.js` se puede leer; lo que un `.js` le pide a otro, está; todo lo que la app llega a pedir está en la lista; no quedó
ningún `.js` suelto; LF; la base sigue llamándose igual; la app no le pide nada a otro sitio; los commits van sin firma; lo que
está en `js/comun.js` y `js/iconos.js` no está copiado en otro lado; no hay código suelto; lo guardado y las direcciones son los de `scripts/guardado.json`; el índice
de este instructivo está al día); `node scripts/abre.mjs`, que abre las 31 pantallas que no
necesitan nada guardado, en el celular, el iPad y la compu, sin errores, y después sin señal; y `pruebas/tmp/v20/red.mjs`, la
mala señal y la versión nueva. Esas dos y las del diseño y los préstamos corren con Chromium y con **WebKit, el motor de
Safari**, que en la máquina de trabajo no se puede instalar: es lo más parecido a un iPhone que se puede probar sin uno. Las
tandas que comparan con la versión publicada (el taller, cada pantalla y lo que sale de ARMAR VIDEO, píxel por píxel) quedan
marcadas si dan distinto, sin hacer fallar la revisión: tiene que cambiar solo lo que se quiso cambiar. Para probar un cambio
antes de publicarlo se sube primero a la rama `revision` (ver `CLAUDE.md`). El resultado se ve en la pestaña «Actions» del
repo, o con `gh run list -R Julisarubbi/pf-cancha`.

Los videos y sonidos de las pruebas son de mentira, armados con ffmpeg (`pruebas/medios.sh`): el repo es público y no lleva
nada con gente de verdad.

<a id="sec-como-esta-armado"></a>

## Cómo está armado

- `index.html`, `css/app.css`, `js/app.js`: las pantallas y ¿Se va o se queda?. Sin nada que compilar.
- `js/carrera.js`: ¿De quién es esta carrera?.
- `js/elegir-video.js`: elegir el video, arrastrarlo y acordarse de dónde está, igual en todas las pantallas.
- `js/cargar-video.js`: la pantalla de «Cargar video», compartida por falta, carrera, ¿Se va o se queda?, los
  campeones y el top; cada uno le pasa su motor (ver «Cargar video en todos los juegos»).
- `js/falta.js`: ¿Qué equipo falta? (las ediciones, los jugadores y el juego). `js/falta-video.js`: su tablero para el
  video, con su motor propio (el de la carrera, con el fondo y los colores de la edición y el escudo tapado). Entre un
  jugador y el siguiente (y antes del final), la transición que se elige en la pantalla de Rondas (`r.transicion`;
  sin elegir, «sale y entra»): «sale y entra» (el anterior se va hacia la izquierda apagándose en 0,3 s y el nuevo,
  entero, llega desde la derecha hasta el centro en 0,4 s, cruzándose desde los 0,08 s, así nunca queda el fondo
  solo; sus escudos entran de a uno), «corte», «barrido» (cada escudo de la nueva entra cuando le pasa por encima una
  franja inclinada
  del color del marco) o «fundido». Un motor puede traer sus propios tiempos (`piezas.ritmo`; hoy, falta, ¿Quién es? y la transferencia: `js/ritmo.js`). La
  placa que cambia con la respuesta (el nombre o «DEJALO EN LOS COMENTARIOS») ya está entera en el cuadro de la
  respuesta (PF, 22/12/2026: antes arrancaba transparente cuando la otra ya no estaba, y en ese cuadro no había ninguna;
  igual en `js/carrera-video.js`, con la foto). Cuándo aparece cada jugador (salvo el primero) se corre en Rondas con la raya
  punteada «aparece» de su respuesta (`a.aparece`; si no está, `r.pasos`, como se pasó en la cancha): `pasosDe(r)`
  da los dos juntos y `limitesPaso` no lo deja antes de la respuesta anterior ni después de la suya. La tecla A la
  pone en el cursor (también mientras suena), en el jugador al que le toca ese momento (`apareceAca`, en
  `js/rondas-tocar.js`, igual para todos los formatos que tienen la marca «aparece»). El escudo que
  acierta entra ya con su sombra; el brillo va aparte. Lo de antes se dibuja en una capa aparte que se apaga entera
  (en la Mac, Chrome no apagaba los escudos con sombra).
  La fila de escudos, flechas y años (igual en `js/carrera-video.js`, cada una en su motor) va en `TY + FILA_Y` (233),
  con el mismo aire arriba (hasta la placa con su sombra) que abajo (hasta el borde); cada flecha va en el medio
  exacto entre el final de un año y el comienzo del siguiente, a la altura del centro de los números, y se achica si
  los años son tan largos que no entra con aire.
- `js/sonidos.js`: los efectos y la pista de efectos.
- `sonidos/`: los efectos de Punto Fútbol, en WAV mono y sin el silencio del principio: `correcto` para acertó,
  `error` para no supo, `woosh` para pasar a la siguiente y `cheek-pop` para elegir en ¿Se va o se queda?.
  `barrida` acompaña el brillo con que arrancan las formaciones (la hizo Claude con código; PF la eligió el 24/12/2026).
  `dinero` queda para otros juegos.
  Tiempo y tic se hacen con el sintetizador del navegador. Un efecto puede ir más bajo que los demás (`vol`, en el evento).
- `js/formacion.js`, `js/formacion-video.js` y `js/formaciones.js`: Adivina la formación (las pantallas, el dibujo y los
  partidos). `js/arma.js` y `js/arma-video.js`: Arma y comprueba, el otro modo de esos partidos.
- `js/efectos.js`: la pantalla «Pistas de efectos». `js/espacio.js`: cuánto ocupa la app, ahí y en «Rondas guardadas». El
  total lo dice el navegador; si no lo dice, muestra solo lo guardado. El texto de abajo del título, en esas dos y en la
  papelera, entra en dos líneas en el iPhone.
- `js/compartir.js`: lo común de compartir y recibir archivos. `js/fotos-archivo.js`: el archivo de las fotos del paso 1.
- `js/inicio.js`: el inicio por club y la página de cada club, con qué juegos tiene cada uno.
- `js/campeones.js`: Los últimos 7 campeones. `js/campeones-video.js`: su tablero dibujado para el video limpio.
- `js/limpio.js`: el micrófono, las primeras marcas y la grabación del video. El video se arma cuadro por cuadro
  (WebCodecs: H.264 y audio AAC, 60 cuadros por segundo exactos, juntados en MP4 con `js/vendor/mp4-muxer.js`, MIT);
  si el navegador no lo permite, se graba en tiempo real con MediaRecorder, como antes. La pantalla de marcar dice
  cómo se armó. La config del AAC que va en el MP4 pasa por `configAAC`: Chrome en la Mac la da envuelta en un
  ES_Descriptor entero y, copiada así, el video quedaba mudo (18/12/2026). Si el micrófono ya se pidió y espera
  el permiso, un segundo pedido usa ese: en el iPhone, otro getUserMedia corta el micrófono del primero.
  En el iPhone, el modo de audio «playback» (que hace sonar los efectos con el celular en silencio) no deja grabar:
  al pedir el micrófono pasa a «auto» y vuelve a «playback» al apagarlo (pasaba al volver a jugar después de marcar).
  Usa un solo motor de audio para el micrófono mientras se está en un juego (todos los hinchas), que se cierra al
  salir: al volver a entrar se crea otro desde el toque (en el iPhone, el suspendido y vuelto a prender quedaba mudo). En cada juego, el botoncito MIC dice si
  graba (verde), se está prendiendo (amarillo) o no graba (rojo: tocándolo se pide de nuevo, conservando lo grabado). `js/juegos-ronda.js`: lo de cada juego
  para la pantalla de marcar. `js/carrera-video.js`: el tablero de la carrera para el video. `js/svsq-video.js`: el
  cuadro de ¿Se va o se queda? para el video. `js/motor-magenta.js`: lo común de los formatos con fondo magenta
  (tiempos, placa, escudos con bordes para la clave cromática). `js/placas.js`: los colores de cada país y las
  palabras. `js/categorias-video.js`: Grande, Mediano, Chico. `js/categorias.js`: Grande, Mediano, Chico desde el
  video. `js/categorias-cancha.js`: Grande, Mediano, Chico en la cancha. `js/grilla-video.js`: la grilla de
  gráficas. `js/cuadros.js`: a cuántos cuadros está el video y a qué ritmo va la gráfica. `js/escala-video.js`: Más grande o más chico. `js/piramide-video.js`: la pirámide. `js/foto-nombre.js`: el círculo con el nombre de un jugador sin foto. `js/sombras.js`: lo que se borra de a poco y tiene sombra (en el iPhone, una forma con sombra y `globalAlpha` queda entera: se arregla ahí para todos los juegos; una ficha a medio borrar se dibuja aparte y se borra toda junta, `enGrupo`). `js/color-camara.js`: la corrección de color de la cámara. `js/grafica-nombre.js` y `js/armar-grafica.js`: las gráficas en círculo de Mejor o peor, cómo se dibujan y la pantalla para armarlas. `js/escudos-pf.js`: los escudos de `escudos-pf/` por carpeta (lo arma `preparar-imagenes.py`, no se edita a
  mano). `js/rondas.js`: cómo se guardan las
  rondas. `js/rondas-pantalla.js`: las pantallas «Rondas guardadas» y la de marcar. Desde el 24/12/2026 no tiene ninguna regla
  escrita con el nombre de un juego (tenía 16, de la grilla, la pirámide y Grande, Mediano, Chico): lo que cambia de un juego
  a otro lo dice su adaptador en `js/juegos-ronda.js` (`fotosHtml`, `fotosDeItems`, `encuadreComun`, `otraGrafica`,
  `armaGrafica`, `wooshExplica`, `wooshOpcion`, `filas.de`, y `tambien` y `rehace` en los extras). `js/camara-pantalla.js`, `js/camara.js`,
  `js/camara-cortes.js` y `js/sincronizar.js`: la gráfica sobre el video de la cámara (la pantalla, el motor, los cortes y
  ubicarla con el sonido). `js/mp4-sonido.js`:
  cambiarle solo el sonido a un video ya armado.
- <a id="armado-un-formato-es-un-formato-completo"></a>**Un formato es un formato, completo** (PF, 25/12/2026: «hacelo el 10 completo»). Las pantallas que comparten Grande,
  Mediano, Chico; Leyenda, Ídolo, Crack; la grilla; Más grande o más chico; Mejor o peor y la pirámide preguntaban en 85
  lugares cuál de los formatos era («¿es la grilla?», «¿es la pirámide?»). No queda ninguno: cada lugar le pide al motor
  del formato abierto lo que necesita (`M().tituloDeLaLista()`, `M().htmlAgregar(P, fino)`, `M().conPropio`) y no nombra a
  ningún formato. Los seis motores están en `js/categorias-motores.js`, cada uno con su bloque (`EN_CLUBES`,
  `EN_JUGADORES`, `EN_GRILLA`, `EN_ESCALA`, `EN_MEJOR`, `EN_PIRAMIDE`): los seis tienen las mismas 68 cosas, en el mismo
  orden; las de sí o no dicen lo que el formato tiene o hace. Leyenda, Ídolo, Crack y Mejor o peor pasaron a tener su
  motor (`MOTOR_JUGADORES`, `MOTOR_MEJOR`), hecho sobre el de Grande, Mediano, Chico y el de Más grande o más chico. Los
  dos únicos lugares que miran qué formato es son `M()` (el que está abierto) y `motorDeRonda(r)` (el de una ronda
  guardada). La cancha (`js/categorias-cancha.js`) tampoco nombra juegos: lo que cambia le llega en `base.enLaCancha`, del
  motor. Se pasó con una herramienta (`pruebas/tmp/partir/motores.mjs`) que calcula sola lo que vale cada lugar en cada
  formato, con la tabla de qué es cada uno; a mano fueron solo los nombres. Lo que es de un solo formato también salió de las
  pantallas (25/12/2026): lo de la grilla (OTRO JUGADOR y sus estilos) está en `js/categorias-grilla.js` y lo de la pirámide
  (SE ACHICA, los de arriba, sus secciones del video y los colores de los escalones), en `js/categorias-piramide.js`. Las
  pantallas no los nombran: piden siempre lo propio del formato (`M().pintarLoSuyo()`, `M().teclaPropia(tecla)`,
  `M().accionPropia(accion, e)`, `M().marcasDeMas(r)`, `M().htmlSecciones`…), y el que no tiene nada contesta `NADA_PROPIO`
  (en `js/categorias-motores.js`, con la lista de todo lo que se puede pedir). En las pantallas compartidas no queda ningún
  `GR.`, `PI.` ni `ES.`. Lo que sigue eligiendo por estilo es la lectura de lo guardado (`leerEscala` y `leerGrilla`, en
  `js/categorias-elegido.js`), que tiene que leer lo de todos.
- <a id="armado-los-tamanos-de-pantalla"></a>**Los tamaños de pantalla** (`css/app.css`). Tres diseños, por el ancho: el del **celular** (una columna de 480; hasta 699
  de ancho, y cualquier pantalla de menos de 600 de alto, que es un celular acostado y gira su contenido); el del **iPad
  parado** (de 700 a 1023 de ancho: la misma columna, de 720, con las tarjetas en más columnas; está al final del archivo) y
  el **ancho**, el de la compu y el del iPad acostado (de 1024 para arriba; algunas pantallas ya se abren desde 960). Hasta el
  25/12/2026 el diseño ancho pedía además mouse (`pointer: fine`), y en el iPad acostado quedaba a medias: la columna de 480
  con reglas de pantalla ancha adentro (PF: «que también se adapten al formato del iPad»). Ahora lo que es del diseño se pide
  solo por el ancho; `pointer` queda para lo que de verdad depende del mouse o del dedo (las teclas a la vista, arrastrar,
  compartir o bajar). El iPad grande parado (1024 de ancho) usa el diseño ancho, justo en su ancho mínimo.
- <a id="armado-el-diseno-parejo"></a>**El diseño, parejo** (PF, 27/12/2026). **Las etiquetas** de las tarjetas de juegos (`htmlEtiquetas`, en `js/inicio.js`) llevan la
  letra que más se distingue de su fondo, blanca u oscura (`letraDeEtiqueta`: antes CHICO, LEYENDA y CRACK tenían letra oscura
  sobre verde y azul oscuros), salvo que la etiqueta diga la suya; una casi negra lleva borde; son de 11 px o más y no se parten
  en dos renglones. **El título** de cada pantalla queda a la misma altura debajo de la fila de arriba (`.arriba + .titulo`, en
  `css/app.css`: 14 px; con rótulo arriba, 41): antes lo decía cada pantalla con un estilo escrito a mano, y en unas quedaba
  pegado y en otras no. Un título nuevo no lleva `style`. **Una lista de ediciones vacía** muestra cómo queda el juego en el
  video, con su portada del inicio (`htmlSinEdiciones`, en `js/sin-ediciones.js`; en los juegos de ediciones la portada la dice
  el motor, `M.portada`). Los rótulos chicos de las pantallas de juego (de 8 a 10 px, en botones que están al límite de su
  lugar) quedaron como estaban: agrandarlos pide probarlos en un celular de verdad. La prueba: `pruebas/tmp/v22/diseno.mjs`.
- <a id="armado-lo-repetido-una-sola-vez"></a>**Lo repetido, una sola vez** (PF, 27/12/2026). Los ayudantes que estaban copiados letra por letra en muchos archivos
  quedaron una vez: los íconos en `js/iconos.js` (`icono`, `flecha`, `seguir`, `iconoVolver`…) y los de uso general en
  `js/comun.js` (`esc`, `sinTildes`, `nuevoId`, `aHex`, `aBase64`, `tamano`, `lerp`, `bezier`…). Salieron 196 definiciones
  de 49 archivos. Se movió solo lo que era idéntico (o daba el mismo texto); lo que se llama igual pero hace otra cosa quedó
  donde estaba. **Lo que se repite entre los motores de los formatos (`placa`, `reloj`, `entradaDeFila`… en cada `*-video.js`)
  queda repetido a propósito**: un formato es un formato, y cada motor trae lo suyo completo. Un ayudante nuevo de uso general
  va a `js/comun.js`; un ícono, a `js/iconos.js`. `pruebas/tmp/v22/repetido.mjs` lista lo que está repetido y
  `pruebas/tmp/v22/juntar.mjs` es el que lo movió.
- <a id="armado-copiar-el-estilo-de-otra-edicion"></a>**Copiar el estilo de otra edición** (PF, 27/12/2026: quiere repetir el estilo de otra gráfica del mismo juego y, después,
  usar el mismo en juegos distintos; esta es la primera parte, en los cuatro juegos de ediciones: ¿Qué equipo falta?, ¿Quién
  es?, El pase y ¿Dónde jugaron juntos?). En la edición, en «El marco y los colores», el botón **«Copiar el estilo de otra
  edición»** (aparece si hay otra edición de ese juego) abre la lista de las otras, cada una con su vista chica, su forma y
  sus colores. Al tocar una trae **el marco y los colores** (`tonos`, `marco`, `alAcertar` y la bandera subida para el marco)
  y, con **«Traer también el fondo»** tildado, **el fondo** (con el de cuando acierta, cuánto se aclara y el encuadre). Viene
  tildado si la edición todavía no tiene fondo; si la otra no tiene fondo, queda el de esta. No toca el nombre, los jugadores,
  sus fotos ni lo que un jugador tiene propio. Se deshace desde el aviso («Estilo copiado de «Boca»» · Deshacer). No guarda
  nada nuevo: son los mismos datos de la edición. Está en `js/falta-estilo.js`. La prueba: `pruebas/tmp/v23/estilo.mjs`.
  Falta la segunda parte («Mis estilos», para usar el mismo en juegos distintos) y llevar esta a los demás juegos.
- <a id="armado-los-carteles-son-los-de-pf-cancha"></a>**Los carteles son los de PF Cancha** (PF, 28/12/2026: «cambiar los avisos del navegador por avisos propios»). La app ya no usa
  el cartel gris del navegador (`alert`, `confirm`): avisa con `cartelAviso(texto)` y pregunta con `await cartelPregunta(texto)`,
  de `js/cartel.js`. Eran 78 lugares (40 avisos y 38 preguntas) en 30 archivos. La primera oración va de título y lo demás
  abajo; el botón de la acción dice lo que hace («¿Borrar la edición…?» → **Borrar**, «¿Salir?» → **Salir**; si la pregunta no
  empieza con un verbo, «Aceptar», o el que se le pase en `{ si, no }`); lo que borra va en rojo y arranca con el foco en
  «Cancelar». Se cierra con Escape o tocando afuera (es que no), salvo las dos de «Cargar video» que preguntan si es el mismo
  video (`obligatorio`: ahí «no» también hace algo, empezar de cero). Si la pantalla cambia con una pregunta abierta, es que
  no. Mientras está abierto, el teclado no le llega a la pantalla de abajo. Va colgado de `<body>` (una pantalla que se vuelve
  a dibujar no se lo lleva), gira con el celular acostado igual que `#app`, y en pantalla completa va adentro de lo que está
  en pantalla completa. **A diferencia del cartel del navegador, no frena la página**: el que pregunta espera con `await` (10
  funciones pasaron a ser `async`), y lo que venía después de un aviso sigue de largo (donde había que esperar a que se lo
  lea, en la subida del taller, se espera). `scripts/revisar.mjs` cuida que no vuelva un `alert` ni un `confirm`. En las
  pruebas, `await carteles(p)` (`pruebas/tmp/cartel.mjs`) los acepta como antes `p.on('dialog', …)`.
- <a id="armado-que-todo-se-lea"></a>**Que todo se lea** (PF, 28/12/2026: «revisar que todo se lea bien, en toda la app… que quede corriendo en cada subida»).
  `pruebas/tmp/v26/lectura.mjs` recorre las pantallas (las de siempre, las que se alcanzan desde ellas por un enlace, una
  edición nueva de cada juego y las hojas de abajo: 108 pantallas y 35 hojas, en el celular, el iPad y la compu), abre lo
  plegado, y en cada una mide con axe-core **el contraste** de cada texto con su fondo (4,5 o más; 3 el texto grande: lo que
  pide WCAG AA) y que **no haya letra de menos de 11 px**. Corre en cada subida (tanda `lectura`). Lo que encontró y se
  corrigió: en Rondas, la opción elegida («ACERTÓ») iba con letra blanca sobre el color de la opción, que sobre el verde no se
  leía (contraste 2,5): ahora la letra es la que más se distingue de ese color, blanca u oscura (`conColorDeClub`, en
  `js/comun.js`; lo usan también los botones de categoría al marcar un video); el aviso rojo del micrófono y la «×» de sacar
  de la presentación, con letra oscura; y pasaron a 11 px los rótulos de RELOJ / SONIDOS / MICRÓFONO, las teclas de ayuda, la
  ayuda del top, «MIC» y «+ Foto». **Lo que no mira:** lo que se dibuja en un lienzo (las gráficas del video, que elige PF en
  cada edición) y las pantallas en pleno juego en la cancha: ahí quedan 27 reglas con letra de 8 a 10 px (los rótulos de los
  costados, los torneos de los campeones, los nombres del 11…), que no se tocaron porque el lugar es justo y hay que verlo en
  un celular de verdad. Lo apagado a propósito (un botón que todavía no se puede tocar) no cuenta.
- <a id="armado-los-colores-repetidos-con-nombre"></a>**Los colores repetidos, con nombre** (PF, 28/12/2026: «ponerle nombre a los colores»). En `css/app.css` había 109 colores
  distintos escritos a mano en 374 lugares, y 8 con nombre. Los que se repetían 3 veces o más (y los que eran iguales a uno que ya tenía nombre) ahora
  están una sola vez, en `:root`, y se usan con `var(--nombre)`: 20 nombres nuevos (`--blanco`, `--negro`, `--hundido`,
  `--relieve`, `--queda-fondo`, `--celeste`, `--amarillo`, `--violeta`…), 273 lugares. Cambiar uno de esos colores en toda
  la app es cambiar un renglón. Los 85 que se usan en uno o dos lugares siguen escritos ahí (102 lugares). A la vista queda idéntico, píxel
  por píxel. `scripts/revisar.mjs` cuida que un color no vuelva a repetirse escrito a mano. La herramienta que lo hizo,
  `pruebas/tmp/v26/colores.py`.
- <a id="armado-lo-guardado-cuidado-por-la-revision"></a>**Lo guardado, cuidado por la revisión** (PF, 28/12/2026: «cuidar las claves de lo guardado»). `scripts/guardado.json` es la
  lista de todo lo que tiene nombre y no se puede renombrar: las 67 claves con que se guarda en el celular (`pfc:…`), las dos
  bases con sus 4 almacenes (`pf-cancha`: `rondas`, `audios`, `fotos`; `pf-cancha-videos`: `videos`), los 6 formatos de los
  archivos que se guardan afuera (una ronda, una edición, las fotos, el taller, las listas del top y el respaldo) y las 30
  direcciones (`#/club`, `#/rondas`…). `scripts/revisar.mjs` la compara con el código (si algo de la lista ya no está, o
  aparece algo sin anotar, frena) y con la lista de la versión publicada (nada de lo publicado se saca, salvo que pase a
  «retiradas», con su porqué). Algo nuevo que se guarda se anota ahí, en el mismo commit.
- <a id="armado-los-respaldos-viejos-se-siguen-abriendo"></a>**Los respaldos viejos se siguen abriendo** (PF, 28/12/2026). En `pruebas/tmp/v28/` queda un respaldo de muestra de cada
  versión que se quiera cuidar (el primero, `respaldo-2026-12-28.json`: 22 rondas de 16 juegos, 2 sonidos, 13 fotos y 29
  cosas guardadas, todo inventado y hecho con la app de verdad; el segundo, `respaldo-2026-12-29.json`, con la insignia de
  un equipo en foto en el 11 ideal y en el pan y queso: 17 fotos). `respaldo-viejo.mjs` los abre en cada subida con
  «Reemplazar» y con «Sumar un respaldo», recorre la app y comprueba que entra todo idéntico y que nada se pierde después.
  Cuando cambie la forma de algo guardado, se suma una muestra nueva y la vieja queda: así se prueba que lo viejo se sigue
  leyendo. No cubre todavía todo: de las 67 claves, la muestra tiene 29 (las de las ediciones, el taller, los juegos del club
  y los ajustes más usados).
- <a id="armado-sin-codigo-suelto"></a>**Sin código suelto** (PF, 28/12/2026). Se sacaron 5 funciones que ya nadie llamaba y 6 nombres importados o declarados sin
  uso (encontrados con ESLint, una vez). `scripts/revisar.mjs` cuida que no vuelva a quedar nada exportado que no use nadie ni
  importado que no se use. Los parámetros sin usar de los motores de cada formato quedan a propósito: cada motor trae lo suyo
  completo.
- <a id="armado-este-instructivo-con-indice"></a>**Este instructivo, con índice** (PF, 28/12/2026: «ordenar el instructivo»). Arriba de todo está el índice, con las
  secciones agrupadas por para qué sirven (para usarla, lo que la cuida, mantener los datos, para programar) y un enlace a
  cada sección, a cada juego y a cada tema de esta lista. Al ordenarlo no se cambió ni una palabra: se movieron secciones
  enteras («Cargar video en todos los juegos» quedó al lado de «Con el video de la cámara», y «Pruebas», antes de «Cómo
  está armado») y se sumaron el índice y las anclas. Cuando se suma un juego, un tema o una sección: `python3
  pruebas/tmp/v27/readme.py README.md --escribir`, que rehace el índice (una sección nueva se anota antes en `GRUPOS`, en
  esa herramienta). `scripts/revisar.mjs` cuida que el índice esté al día.
- <a id="armado-los-cinco-archivos-grandes-partidos"></a>**Los cinco archivos grandes, partidos** (PF, 25/12/2026: «hacelo el 9 completo»; cada uno había llegado a casi 3000 líneas y
  ahora ninguno pasa de 700; el quinto, el taller de gráficas, tenía 2165). Los cinco quedaron armados igual:
  - **la base** (`js/camara-base.js`, `js/rondas-base.js`, `js/falta-base.js`, `js/categorias-base.js`,
    `js/taller-base.js`): el estado y las piezas chicas que usan todas
    las partes. Lo que cambia mientras se usa vive acá, cada cosa con su «poner» (`ponerEstado`, `ponerMotor`…), porque un
    archivo no le puede cambiar una variable a otro;
  - **las partes**: de la pantalla de cortes, `js/camara-logo.js`, `-portada`, `-elegir`, `-grafica`, `-cartel`, `-subtitulos`,
    `-completa`, `-cambiar` y `-armar`; de Rondas, `js/rondas-lista.js`, `-vista`, `-fotos`, `-escuchar`, `-presentacion`,
    `-led`, `-video`, `-deshacer` y `-tocar`; de los juegos de ediciones, `js/falta-ediciones.js`, `-estilo`, `-marco`, `-vista`,
    `-pareja`, `-jugador`, `-jugar` y `-lista`; de los formatos de categorías, `js/categorias-fotos.js`, `-elegido`,
    `-grilla`, `-piramide`, `-motores`, `-paso1`, `-pantalla-video` y `-marcas`; del taller, `js/taller-imagenes.js`, `-juegos`,
    `-biblioteca`, `-ajustar`, `-editar` y `-usar`. Cada una dice arriba de todo qué tiene;
  - **la pantalla** (`js/camara-pantalla.js`, `js/rondas-pantalla.js`, `js/falta.js`, `js/categorias.js`, `js/taller.js`): lo que queda, que
    carga las partes.
    Los demás archivos siguen importando de acá, igual que antes: lo que vivía acá y se mudó, se vuelve a exportar.
  La regla, para que no se crucen: una parte importa de la base y de las partes de más abajo, nunca de una de más arriba ni de
  la pantalla. Lo que necesita de más arriba lo pide por `pantalla`, el registro de la base: cada archivo anota ahí, al
  cargarse, las funciones suyas que piden los de abajo (`Object.assign(pantalla, { … })`, al final del archivo).
  Se partieron con una herramienta (`pruebas/tmp/partir/partir.mjs`, con una configuración por archivo), que mueve las
  secciones enteras sin tocar una línea de lo que hace cada función: lo único que cambia son los imports, los `export`, los
  «poner» y los pedidos por el registro. Sirve para partir el próximo que crezca.
  **Y cuatro más, el 28/12/2026** (PF: «partir las cuatro pantallas grandes que quedaron enteras»), con la misma herramienta y
  la misma regla. Ninguno pasa de 570 líneas:
  - `js/juegos-ronda.js` (1676 líneas; lo que Rondas necesita saber de cada juego): la base, `js/juegos-ronda-base.js`, y una
    parte por familia de juegos: `-clasicos` (campeones y la carrera), `-ediciones` (¿Qué equipo falta?, ¿Quién es?, la
    transferencia, ¿Dónde jugaron juntos?), `-once` (las formaciones, armar el 11, Pan y queso, el 11 ideal), `-duelos`
    (Mano a mano, las parejas, «5, 4, 3, 2, 1», Versus, el censo) y `-formatos` (¿Se va o se queda?, los formatos de
    categorías, el top, la grilla, la escala, la pirámide y Calificá). En `js/juegos-ronda.js` quedan los retoques, la lista
    de juegos por su nombre (`juegoDe`) y la ronda en otro tiempo;
  - `js/cargar-video.js` (1406): `js/cargar-video-base.js` y las partes `-borrador` (lo que queda guardado), `-presentacion`,
    `-marcas` y `-linea` (la línea de tiempo); en `js/cargar-video.js` queda lo que se ve;
  - `js/panyqueso.js` (1220): `js/panyqueso-base.js` y las partes `-guardado` (los dos formatos, las ediciones, la
    papelera), `-edicion` (una edición y la foto de un jugador) y `-juego` (el juego acostado y cargar un video);
  - `js/censo.js` (1149): `js/censo-base.js` y las partes `-guardado`, `-datos`, `-marcar` y `-vista` (que nadie importa por
    nombre: `js/censo.js` la carga con `import './censo-vista.js'` para que llene el registro).
  Donde este README dice que algo está «en `js/juegos-ronda.js`» (o en uno de los otros tres), ahora es en ese archivo o en
  una de sus partes. Las configuraciones que se usaron están en `pruebas/tmp/partir/` (`juegos-ronda.json`,
  `cargar-video.json`, `panyqueso.json`, `censo.json`).
- `escudos-pf/`: los escudos de la carpeta de PF, achicados (ver «Actualizar las carreras y los escudos»).
- `escudos/`: escudos que PF mandó aparte, en PNG con el nombre del club (`rosario-central.png`). Van antes que los
  de la carpeta de PF y los de MapaFut.
- `js/top.js` y `js/listas.js`: El top y sus listas. `js/top-video.js`: su cuadro dibujado para el video limpio. `js/marca.js`: la pantalla marca, que usan los dos juegos.
- `js/estilos.js`: cómo se viste cada club (fondo, aro de la foto, placa del apellido, marco de la carrera).
- `js/planteles.js`, `js/carreras.js` e `img/`: lo que traen los scripts. No se editan a mano.
- `sw.js` y `sw-archivos.js`: lo que hace que ande sin señal.
- `js/version.js`: la versión de la app, para la app misma (la escribe `scripts/preparar-imagenes.py`, igual que las otras dos).
- `fonts/`: Anton, Plus Jakarta Sans y Alfa Slab One (la de los formatos con fondo magenta), con licencia SIL Open
  Font License.
