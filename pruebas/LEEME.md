# Las pruebas de PF Cancha

Son las pruebas que se corren antes de subir cada cambio (ver «Antes de dar algo por terminado», en `CLAUDE.md`). Hasta el
24/12/2026 vivían solo en la máquina de trabajo de Claude, que se borra sola con el tiempo: acá quedan guardadas.

No son parte de la app: no entran en la lista para andar sin señal y nadie las abre desde PF Cancha.

## Cómo están guardadas

Cada prueba es un archivo de Playwright que abre la app en un navegador y comprueba cosas. Tienen escritas las carpetas de
`/tmp` donde se corren, así que acá están con esa misma forma, en `pruebas/tmp/`:

| Carpeta | Qué prueba |
|---|---|
| `tmp/v5/t/` | La pantalla de cortes (el video de la cámara): cortes, zoom, subtítulos, cartel LED, nombres, lo que queda al recargar. |
| `tmp/f343/` | Todos los juegos en Rondas, los juegos nuevos, deshacer, las pantallas de cada tamaño y las fotos del taller. |
| `tmp/v11/` | «¿Quién es más grande?»: el juego entero, cargar video, el respaldo y el video final. |
| `tmp/v12/` | Los subtítulos generales, en todos los juegos. |
| `tmp/v13/` | La velocidad 1,5x y 2x. |
| `tmp/v15/` | «5, 4, 3, 2, 1»: el juego entero, el taller, las medidas y el video final. |
| `tmp/v16/` | «De tu taller» en «¿Dónde jugaron juntos?» (`tanda2.mjs`) y «5, 4, 3, 2, 1» en vivo en la cancha (`tanda3.mjs`, con el micrófono falso). «Cambiar solo el sonido»: `tanda4.mjs` (con `OPUS=1` la mezcla se prueba de verdad: el Chromium de las pruebas no comprime AAC, y la prueba le sirve a la página `js/camara.js` con el sonido en Opus) y `mp4/unidad.mjs` (con Node y ffmpeg, sin navegador). `iguales.mjs`: la pantalla de Rondas tiene que quedar igual después de mudar código de lugar; hace lo mismo en la versión de antes (un servidor con el commit anterior, puerto `ANTES`) y en la nueva (`PU`) y compara lo que se ve y lo que queda guardado. `logo.mjs`: lo mismo para el logo, su línea y los costados de la pantalla de cortes, que pasaron a `js/camara-logo.js`. `formatos-iguales.mjs`: lo mismo para los siete formatos de categorías (el paso 1 con todo lo que se toca, la cancha, la ronda y la pantalla del video); corre dos veces la versión de antes, para no comparar lo que cambia solo de una vez a otra. |
| `tmp/partir/` | Las herramientas que partieron los cuatro archivos grandes y pasaron las preguntas por formato a los motores, con su guía (`tmp/partir/LEEME.md`). |
| `tmp/v17/` | Los pasos con que se sacó de las pantallas lo que es solo de la grilla y de la pirámide (`propio.py`) y se partió el taller, y `sin-imports-de-mas.py`, que saca de un archivo los imports que ya no usa. `taller-iguales.mjs`: el taller entero (la biblioteca, subir, ajustar, editar, la tanda, usar en un juego), la versión de antes contra la nueva, en la compu y en el celular. |
| `tmp/v18/` | El iPad: `ipad.mjs` (el celular y la compu, idénticos a la versión de antes, píxel por píxel; y en el iPad, acostado y parado, cada pantalla con su ancho, sin nada que se salga; si el cambio es justamente al diseño, con `VECES=2` lista las pantallas distintas sin mirar seis veces cada una, que tarda horas), y `barrer.mjs`, `adentro.mjs` y `hojas.py`, que recorren todas las pantallas en un tamaño, les sacan una foto y las juntan en hojas para mirarlas. |
| `tmp/v19/` | El aviso del inicio para agregar PF Cancha a la pantalla de inicio (`instalar.mjs`): va en el iPhone y el iPad desde Safari, y no desde el ícono, en la Mac, en la compu ni en Android. «Para publicar», en la pantalla de cortes (`publicar.mjs`): la portada (el cuadro, ir a un momento, con o sin subtítulos, el recorte del perfil, el título, bajarla) y el texto (los hashtags por equipo, copiar), en la compu, el celular parado y acostado y el iPad; con el video ya armado también. |
| `tmp/v22/diseno.mjs` | El diseño parejo: las etiquetas se leen (contraste de 4,5 o más, 11 px o más, en un renglón), el título a la misma altura en todas las pantallas y las listas de ediciones vacías muestran cómo queda el juego; en el celular, el iPad y la compu. `cambio.mjs` dice qué pantallas cambian entre dos versiones. |
| `tmp/v22/repetido.mjs` y `juntar.mjs` | El código repetido: `repetido.mjs` lista las definiciones que están copiadas en más de un archivo de `js/`, y `juntar.mjs <carpeta js> [--escribir]` pasa a `js/iconos.js` y `js/comun.js` las que son idénticas. Usan `acorn` y `eslint-scope` (en `/tmp/lint`: `npm i acorn eslint-scope eslint`). No son pruebas: `scripts/revisar.mjs` es el que cuida que no se vuelvan a copiar. |
| `tmp/v23/estilo.mjs` | Copiar el estilo de otra edición, en los juegos de ediciones: el botón, la hoja (solo las de ese juego, con su vista chica), lo que trae con y sin el fondo, lo que no toca (el nombre, los jugadores, sus fotos, lo propio de un jugador, la otra edición), Deshacer, y el de parejas. En el celular, el iPad parado y acostado, y la compu. Con `FOTOS=<carpeta>` guarda una foto de cada paso. |
| `tmp/v24/comparar-tops.mjs` | Después de `scripts/importar-tops.mjs`: compara las listas del top que vienen de MapaFut con las de antes (qué número cambió, quién entra, quién sale) y revisa que las nuevas estén bien armadas (los mismos clubes y las mismas listas con su id, 5 ítems o más, sin repetidos, de mayor a menor, los puestos en orden). `git show HEAD:js/tops-mapafut.js > /tmp/antes.js` y `node pruebas/tmp/v24/comparar-tops.mjs /tmp/antes.js "$PWD/js/tops-mapafut.js"`. |
| `tmp/v25/cartel.mjs` y `tmp/cartel.mjs` | Los carteles de PF Cancha (`js/cartel.js`): el aviso y la pregunta, qué devuelve cada forma de cerrarlos, el botón que dice lo que hace, el foco, que el teclado no le llegue a la pantalla de abajo, de a uno, irse de la pantalla, el celular girado, que entren en el celular, el iPad y la compu, y borrar una edición de punta a punta sin que salga un cartel del navegador. `tmp/cartel.mjs` es para las demás pruebas: `await carteles(p)` contesta los carteles (por defecto los acepta) y devuelve la lista de lo que dijeron. |
| `tmp/v26/lectura.mjs` | Que todo se lea: recorre las pantallas (las de siempre, las que se alcanzan por un enlace, una edición nueva de cada juego y las hojas de abajo), en el celular, el iPad y la compu, y en cada una mide el contraste de cada texto (4,5 o más; 3 el grande) y que no haya letra de menos de 11 px. Usa axe-core (`/home/claude/.npm-global/lib/node_modules/axe-core`; se instala con `npm install -g axe-core`, nunca con `npm install` adentro de esa carpeta, que borra Playwright). Con `VER=1` lista cada caso. No mira lo dibujado en un lienzo ni las pantallas en pleno juego. |
| `tmp/v26/colores.py` | La herramienta que les puso nombre a los colores repetidos de `css/app.css` (`python3 colores.py css/app.css [--escribir]`). No es una prueba: `scripts/revisar.mjs` cuida que no vuelvan a repetirse. |
| `tmp/v32/quieta.mjs` | La gráfica quieta no se dibuja de nuevo (`js/grafica-quieta.js`) y sale igual: con una ronda de cada juego (las de muestra y las del respaldo de muestra), cuadro por cuadro a 30 por segundo, la capa es idéntica, punto por punto, a otra igual que se dibuja en todos los cuadros, uno atrás del otro, como se hacía antes; se deja recién después de dos dibujos seguidos iguales (un motor que dibuja con lo que le dejó puesto el cuadro anterior); lo que el espía no puede asegurar (un lienzo aparte sin anotar, un trazo aparte, mirar los puntos, una imagen sin cargar) no se da por quieto; un motor sin comprobar (`quieta: false`) se dibuja siempre; apagada, también. `MAS=/una.json` suma rondas sueltas, a mano. En GitHub corre también con WebKit, el motor de Safari; ese WebKit, el de Linux, no dibuja dos veces exactamente igual (uno o dos puntos del borde de una figura cambian solos: se vio con dos capas de la misma historia), así que ahí se aceptan hasta 16 puntos distintos por cuadro, de 518.400, y se dice cuántos hubo. Con Chromium, ninguno. |
| `tmp/v32/armado.mjs` | Armar el video de la cámara, de punta a punta, en 1080: los cuadros que entran al compresor son idénticos con la gráfica quieta y sin ella; la pantalla oscura, «Pausar» y «Seguir» (suelta y vuelve a pedir la pantalla prendida); «Cancelar» y «volver» preguntan; si se corta en el medio (el compresor se cierra, la cámara se cierra o deja de entregar, la página congelada) se retoma y salen los mismos cuadros; con la pestaña atrás no se retoma nada; si falla siempre, lo dice; con los relojes a uno por segundo tarda casi lo mismo; queda anotado cuánto tardó (en la pantalla y en «Reportar un problema»). En la compu y en el celular. |
| `tmp/v33/armados.mjs` | El video terminado queda guardado en el aparato hasta que se baja (`js/armados.js`): al terminar está, byte por byte; bajarlo o enviarlo lo anota; al recargar, la ronda abre con «Ya armaste este video» y su botón, sin elegir el video de la cámara; «Videos armados» lista, muestra y borra; armar de nuevo o cambiar solo el sonido pisa el anterior; sin lugar, lo dice y no rompe nada; los bajados hace más de 7 días y los de rondas que ya no están se van solos; «Rondas guardadas» dice cuánto ocupan. En la compu, el celular y el iPad. |
| `tmp/v33/aviso.mjs` | El aviso de que el video terminó de armarse (`js/aviso-armado.js`): el sonido (tres notas si salió bien, dos si falló, nada si se canceló), que se apaga desde la pantalla oscura; el título de la pestaña con el avance y, con la pestaña atrás, «Listo»; la notificación en la compu, con su permiso; en el celular, sin notificación y vibra. |
| `tmp/v33/revision.mjs` | La revisión antes de armar: sin nada para mirar, arma directo; con algo, pregunta («Revisar» no arma, «Armar igual» sí, y con los mismos avisos no pregunta de nuevo); cada aviso (una respuesta en un pedazo sacado, antes del comienzo o después del final; sin sonido; la gráfica sin ubicar; lo que le falta a la gráfica; el lugar). En la compu y en el celular. |
| `tmp/v33/prueba.mjs` | «Armar 10 s de prueba» y «¿Cuánto tarda en este celular?»: los cuadros de la prueba son los mismos, punto por punto, que los de ese pedazo en el video entero (también con gancho); no queda como el video de la ronda ni guardada; la medición guarda cuánto tarda en 1080 y en 4K y lo dice para el video abierto. |
| `tmp/v33/fila.mjs` | La fila de armados (`js/fila-armados.js`), con dos rondas: sumar y sacar; «Armar la fila» arma las dos sin preguntar, la pantalla oscura dice cuál va, y los cuadros del primero son los mismos que armándolo a mano; cada uno queda en «Videos armados» y el aviso suena una vez, al final; lo que diría la revisión queda anotado; cancelar; si uno falla, sigue; si uno no se puede guardar, frena ahí con ese video en pantalla. En la compu y en el celular. |
| `tmp/v33/anotado.mjs` | Cada armado queda anotado para «Reportar un problema», también el que no termina: «en marcha» apenas empieza, y al final el renglón de siempre (uno solo), «cancelado con «Cancelar»», «cancelado al salir de la pantalla» o «falló»; cuántas veces y cuánto quedó la app atrás; si la página se cierra en el medio, queda el último «en marcha». |
| `tmp/v33/freno.mjs` | Si el aparato se frena mientras arma, lo avisa en la pantalla oscura y queda anotado (acá, con el compresor frenado a propósito); en un armado normal no aparece. Y «ENVIAR EL VIDEO» deja copiado el texto para publicar. |
| `tmp/v34/tramos.mjs` | Armar de nuevo solo lo que cambió (`js/tramos-video.js`): el primero se arma entero y queda con la lista de sus tramos; sin cambios no entra ni un cuadro al compresor y el video es el mismo, cuadro por cuadro; con una marca corregida o un subtítulo nuevo se arman solo esos tramos; «Armarlo entero de nuevo» arma todo, y lo armado por pedazos es, punto por punto, lo que entra al compresor armando todo (donde la huella dio igual, los cuadros son los mismos; donde dio distinto, cambiaron); dibujar cada tramo de cero no cambia ni un punto (`usarLimpieza`); la huella vale con la página recién abierta; recortar el comienzo o el final, sacar y devolver un pedazo; solo el sonido; el zoom de un pedazo; cancelar en el medio; el compresor que se cierra en el medio; si cambió todo, si el compresor comprime de otra forma o si el video guardado está roto, se arma todo; y lo mismo leyendo la cámara de a un cuadro. El aviso y el botón, en la compu y en el celular. Las demás pruebas que arman videos apagan esto (`usarTramos(false)`, de `js/tramos-video.js`), para armar siempre todo. |
| `tmp/v30/pasos.mjs` | Deshacer y rehacer: en la ronda, los dos botones con su nombre a la vista, apagados al abrir, y un cambio que se deshace y se rehace (y tres cambios a la vez a la misma ronda, que no se pisan); en las doce ediciones, los dos botones en la barra de arriba y el nombre que vuelve y se rehace; y el 11 ideal a fondo (lo escrito seguido es un paso, dos cambios son dos, un cambio nuevo borra lo que se podía rehacer, la pantalla queda donde estaba, otra pantalla o una foto hacen empezar de nuevo, Cmd + Z, 60 pasos). En el celular y la compu. |
| `tmp/v29/carrera.mjs` | Lo que termina tarde no pinta el paso 1 encima de la pantalla del video: se arma la carrera a propósito (un nombre empieza a sumarse justo cuando se elige el video) en la grilla y en Leyenda, Ídolo, Crack; queda el video y el nombre se guarda igual. |
| `tmp/v29/fluido.mjs` | La vista previa de los cortes, más fluida mientras suena: la cuenta (`medirVuelta`) con un reloj de mentira (al día no baja; lenta, un escalón; muy lenta, dos; no vuelve a subir; una pausa larga no cuenta) y de verdad, con la compu frenada 6 veces (baja de escalón, el lienzo se achica mientras suena y en pausa vuelve entero). |
| `tmp/v29/insignia.mjs` | La insignia del equipo puede ser una foto: las tres opciones (Bandera, Escudo, Foto), «La foto del equipo» sin nombre ni placa, la foto guardada con las de la edición, en la vista previa y adentro de la ronda, «Traer lo que cambié», volver a Bandera, y los dos equipos del pan y queso. En el celular y la compu. |
| `tmp/v28/cargar-celular.mjs` | Cargar video en el celular, con la pantalla de un iPhone con las barras de Safari (393 × 660), en el 11 ideal y el pan y queso: el interruptor Video / Solo el sonido; la línea de tiempo fija arriba, con los cinco botones en un renglón de 44 o más; lo de marcar antes que «Así va quedando», y con la línea arriba entran «Ahora va», LO DIJO y los 7 de «¿Dijo a otro?»; se marca sin subir ni bajar; nada se sale a lo ancho. En la compu y el iPad parado, como estaba. |
| `tmp/v28/silencio.mjs` | «Solo el sonido», en Cargar video, suena aunque el iPhone esté en silencio: con un `audioSession` de mentira (acá no hay iPhone), al tocar Reproducir y al ir de a un cuadro el modo queda en `playback`, pedido adentro del mismo toque. Y con un motor de audio que no arranca (como cuando el iPhone lo deja cortado): la pantalla lo dice, queda anotado para «Reportar un problema», el botón no queda como si sonara, y al tocar de nuevo o al volver de otra app arma un motor nuevo y suena. |
| `tmp/v28/orden.mjs` | El 11 ideal: cambiar en qué orden los nombra y pasar a un jugador a otro puesto. El motor (sin elegir nada, el orden de siempre en todas las formaciones; un orden que no vale no se usa; el DT al final), la edición en el celular, el iPad y la compu (las flechas, lo que queda guardado, volver al de siempre, la formación nueva, los botones de 44 o más), «Cambiar de puesto» con las dos fotos, con un lugar vacío y con un suplente, y en la cancha con el micrófono falso (espera al 1 del orden elegido y la ronda lo lleva). El pan y queso no lo trae. |
| `tmp/v28/respaldo-viejo.mjs` | Los respaldos viejos se siguen abriendo. En esa carpeta hay un respaldo de muestra por cada versión que se dejó guardada (`respaldo-AAAA-MM-DD.json`, tal cual lo dio «Guardar todo» ese día, con datos inventados). Con cada uno, en una app vacía: «Reemplazar» trae todo idéntico (lo guardado, las rondas con sus marcas, los sonidos, las fotos); se recorre la app (cada ronda, cada juego con ediciones, el taller, los juegos del club) con 0 errores y sin que nada de lo que trajo se pierda; y «Sumar un respaldo» trae las mismas rondas y ediciones. Una muestra no se borra ni se rehace: se suma otra. |
| `tmp/v28/armar-muestra.mjs` | La herramienta que arma un respaldo de muestra con la app de verdad (`PU=<puerto> node armar-muestra.mjs <salida>`): una ronda de cada juego, sonido de mentira, fotos dibujadas, una edición en cada juego y ajustes cambiados tocando sus botones. No es una prueba: se corre cuando se quiere dejar la muestra de una versión. |
| `tmp/v27/readme.py` | La herramienta que ordenó `README.md` y le armó el índice (`python3 readme.py README.md [--escribir]`). Se corre de nuevo cuando se suma un juego, un tema o una sección: saca el índice y las anclas y los arma otra vez. No es una prueba: `scripts/revisar.mjs` cuida que el índice esté al día. |
| `tmp/v21/prestamos.mjs` | Los préstamos en su lugar (`js/etapas.js`): pegar la carrera de Wikipedia en «¿Qué equipo falta?» y las carreras que ya vienen, sin años encimados. |
| `tmp/v20/` | Cómo abre con mala señal y cómo llega la versión nueva (`red.mjs`, con `serv.py`, un servidor que tarda, falla o pasa a la versión que sigue, y `preparar.sh`, que arma las dos versiones): abre igual de rápido con cualquier señal, no guarda errores, la versión nueva se carga sola en el inicio y avisa en las demás pantallas, si no termina de bajar queda la anterior entera, la misma versión instalada dos veces (le pasa a Safari) no baja nada la segunda, y una instalación a medias sigue desde donde quedó. La corre también GitHub en cada subida, con Chromium y con WebKit. |
| `tmp/v7/corre3.sh` | Cómo se corrían antes del 28/12/2026 las de la pantalla de cortes y Rondas. Ahora las corre `pruebas/correr.mjs`. |
| `tmp/cam/` | La ronda de muestra que siembran las pruebas de la pantalla de cortes (`antes.mjs`, `zoom.mjs`, `abre.mjs`) y dos logos de prueba (`lg/`). |
| `tmp/t8/todas/` y `tmp/fo/ron2/` | Las rondas de muestra, una de cada juego, para `scripts/comparar-exportacion.mjs`. Van sin el audio. |

## Cómo se corren

Desde el 28/12/2026 las corre `node pruebas/correr.mjs`, que arma solo todo lo que necesitan: copia las pruebas a `/tmp`
(`pruebas/preparar.sh`), arma los videos y sonidos de prueba (`pruebas/medios.sh`, con ffmpeg), deja la copia con el cambio en
`/tmp/v1/lote3` y la de la versión publicada en `/tmp/v1/antes`, prende los servidores que falten y al terminar los apaga.

| Comando | Qué corre |
|---|---|
| `node pruebas/correr.mjs` | Las zonas de lo que se tocó contra la versión publicada (`origin/main`). Es lo de todos los días. |
| `node pruebas/correr.mjs --que` | Dice qué correría, sin correr nada. |
| `node pruebas/correr.mjs --todo` | Todas (una hora, más o menos). |
| `node pruebas/correr.mjs --zonas cortes,rondas` | Esas zonas. |
| `node pruebas/correr.mjs --solo estilo,led` | Esas pruebas. |
| `node pruebas/correr.mjs --tanda inicio` | Una tanda, como la corre GitHub. |

Prueba **el último commit**, no lo que esté sin commitear. Termina con «Pruebas: todo bien (N pruebas, M min)» o con la lista de
las que fallaron, y deja el detalle en `/tmp/pruebas-resultado.json`. Con `--antes <commit>` se elige contra qué comparar.

**La lista es una sola, `pruebas/lista.mjs`**, para acá y para GitHub. Cada prueba dice su **zona** (qué parte de la app
cuida: `base`, `red`, `inicio`, `ediciones`, `cortes`, `rondas`, `formatos`, `vivo`, `taller`, `pantallas`, `exportacion`) y su
**tanda** (con cuáles corre junta en GitHub). Abajo de la lista, `ZONAS` dice qué zonas corre cada archivo que se toca: un
archivo de `js/` que no está en ninguna regla corre todas. Una prueba nueva se guarda en `pruebas/tmp/` y se anota ahí.

**Lo que compara con la versión de antes** (`antes: true`: el taller, cada pantalla y la exportación, píxel por píxel) se
cuenta aparte: tiene que dar igual, salvo que el cambio sea justamente a eso. Si da distinto dice «DISTINTO» y no «MAL»:
se mira qué cambió, tiene que ser solo lo que se quiso cambiar, y se dice cuáles.

**En GitHub** (`.github/workflows/revisar.yml`) corren todas en cada subida, cada tanda en su máquina y todas a la vez, y lo
que lo admite también con WebKit, el motor de Safari (`webkit: true` en la lista: la prueba lee `NAVEGADOR`). Para leer lo
que dijo una tanda: `gh api repos/Julisarubbi/pf-cancha/actions/jobs/<id>/logs` (el id sale de `gh run view <corrida> --json jobs`).

Hace falta Playwright con Chromium, ffmpeg y, para `lectura`, axe-core. Las pruebas buscan Playwright en
`/home/claude/.npm-global/lib/node_modules/playwright/index.mjs` (en GitHub se instala en esa misma carpeta).

Los puertos, por si hay que correr una a mano (`PU=8770 node /tmp/v5/t/led.mjs`): 8791 el repo, 8770 la copia con el cambio,
8765 la versión publicada, 8793 `python3 /tmp/v7/dos.py` (da la copia con el cambio o, mientras `/tmp/v7/cual` diga «pub», la
publicada: lo usa `version.mjs`) y 8799 `python3 /tmp/v20/serv.py 8799` (después de `bash /tmp/v20/preparar.sh <copia>`).

## Los videos y sonidos de prueba

Son todos de mentira, armados con ffmpeg por `pruebas/medios.sh` (ahí dice qué es cada uno): el repo es público y no lleva nada
con gente de verdad. Hasta el 28/12/2026 las pruebas de la pantalla de cortes usaban 24 segundos de una grabación real de PF
con un hincha, y la ronda de muestra, fotos de jugadores de MapaFut; estaban solo en la máquina de trabajo de Claude, que se
borra sola, y por eso esas pruebas no podían correr en GitHub. Ahora la grabación es un degradé con una carta de ajuste y un
reloj, la voz es ruido que se prende y se apaga sin repetirse (alcanza para poner el video en hora con el sonido de la ronda),
y la foto es la cara dibujada de `tmp/f343/cara.jpg`. Dieron lo mismo las 39 pruebas con unos y con otros.

Las rondas de muestra (`tmp/t8/todas/`, `tmp/fo/ron2/`) van sin el audio: una traía la voz de un hincha, y para comparar la
exportación no hace falta.

## Al tocar un video en una prueba

Mover el video y mirar la pantalla enseguida falla en una máquina lenta: el video todavía no llegó. Se espera a que llegue
(`seeked`) y a que se dibuje, como hace `a()` en `tmp/v5/t/led.mjs` (corregido el 24/12/2026: fallaba dos de cada tres).
