# PF Cancha: cómo se trabaja en este repo

PF Cancha son los juegos de MapaFut para grabar en la cancha, de Punto Fútbol. Está publicada con GitHub Pages en
`https://julisarubbi.github.io/pf-cancha/`, desde `main`: cada push a `main` sale en vivo a los pocos minutos. Qué
juegos hay y cómo está armado cada archivo está en `README.md`.

Hablá en castellano rioplatense, simple y sin vueltas. PF no programa todos los días: usa GitHub Desktop y la web
de GitHub, no la terminal. Explicá las cosas paso a paso, con los nombres de los botones.

## Quién sube los cambios

**Claude sube directo a `main`, siempre** (PF, 19/12/2026: «para mí siempre subilo vos»), desde una copia del repo en
la nube. No escribe los cambios en la carpeta de la Mac de PF (`/Users/julisar/Documents/GitHub/pf-cancha`): la Mac
se pone al día sola con «Fetch origin» y «Pull origin».

- Antes de subir, fijarse que la Mac esté en el último commit de `main` y que no tenga cambios sin commitear en esos
  archivos (comparar su md5 con el del commit). Si los tiene, frenar y preguntarle a PF.
- **Con la Mac apagada o sin conexión, un cambio que pide PF se sube sin volver a preguntarle**: el pedido ya es el permiso (PF,
  24/12/2026: «por más que no me lleve la computadora, vamos a seguir corrigiendo la web… te voy a dar el permiso para que vos lo
  subas automáticamente al GitHub»; de viaje sin la compu hasta el 20 de enero de 2027). Antes había que preguntarle cada vez, porque algún
  compañero suyo podía subir algo sin querer: de eso cuida el `git fetch` de abajo. Se le pregunta si aparece un commit que no es
  de esta copia, o si lo que se va a subir no lo pidió él.
- Siempre, con la Mac prendida o no, justo antes de subir: `git fetch` y fijarse que nadie más haya subido algo a `main`. Si
  hay un commit que no es de esta copia, frenar y contarle a PF de quién es y qué cambia.
- **Primero a la rama `revision`, después a `main`** (PF, 26/12/2026: la revisión automática). `git push -f origin
  HEAD:refs/heads/revision` no publica nada: GitHub corre la revisión (unos 13 minutos; `gh run list -R Julisarubbi/pf-cancha -b
  revision -L 1`), que desde el 28/12/2026 corre todas las pruebas de siempre, en tandas que van a la vez, y lo que se puede,
  también con WebKit, el motor de Safari. Si da bien, se sube ese mismo commit a `main`. Si da mal, se arregla antes: a `main`
  no va. Las tandas que comparan con la versión publicada (`taller`, `pantallas-…`, `exportacion-…`) quedan marcadas si dan
  distinto, sin hacer fallar la revisión: se mira qué cambió, tiene que ser solo lo que se quiso cambiar, y se le dice a PF. La rama `revision` queda siempre (desde la nube no se puede borrar una rama) y se pisa en
  cada subida: no es para trabajar en ella. PF, en GitHub Desktop, se queda en `main`.
- Después de subir a `main`, mirar las dos corridas de GitHub de ese commit: «pages build and deployment» (la publicación) y
  «Revisar».
- Después de subir, avisarle a PF que en GitHub Desktop haga «Fetch origin» y «Pull origin» antes de tocar nada.

En la Mac de PF nunca se corre git, ni siquiera `git status`: una vez quedó trabado un archivo de bloqueo. Para
saber en qué commit está, se leen los archivos de `.git` con `cat` (`.git/HEAD`, `.git/logs/HEAD`).

Los mensajes de commit van sin firma de Claude: nada de `Co-Authored-By: Claude …` ni `Generated with Claude Code`.

## Lo que no se rompe nunca

- **La dirección y las rutas** (`#/club`, `#/svsq`, `#/carrera`, `#/top`, `#/campeones`, `#/rondas`, `#/efectos`…) no cambian.
- **Lo guardado en el celular no se pierde.** Las claves de localStorage (`pfc:…`) y la base IndexedDB `pf-cancha`
  (almacenes `rondas`, `audios` y `fotos`) no se renombran. Si cambia la forma de algo guardado, lo viejo se sigue leyendo.
  La lista de todo eso está en `scripts/guardado.json` y la cuida `scripts/revisar.mjs`: una clave, un almacén, un formato
  de archivo o una dirección nueva se anota ahí, y nada se saca. Cuando cambia la forma de algo guardado, se deja un
  respaldo de muestra nuevo en `pruebas/tmp/v28/` (`armar-muestra.mjs`), sin borrar los anteriores.
- **Todo queda en el celular.** Sin servidores, sin cuentas, sin base de datos y sin nada que cobre. No se usa la
  base de MapaFut.
- **Anda sin señal.** Cada cambio que se publica pasa por `scripts/preparar-imagenes.py` (ver abajo).
- **Fotos de jugadores:** salen de MapaFut o las manda PF. No se bajan de internet.
- **En el iPhone:** los efectos no suenan en la cancha, van a la pista de efectos (ver `README.md`). El audio y el
  micrófono solo arrancan desde un toque. El micrófono anda solo mientras se está en la pantalla del juego.
- **Un formato es un formato.** Grande, Mediano, Chico (con Leyenda, Ídolo, Crack), la grilla y «Más grande o más
  chico» comparten pantallas (`js/categorias.js`, `js/categorias-cancha.js`, `js/rondas-pantalla.js`), pero cada uno
  juega distinto. Lo que cambia la forma de jugar lo dice el motor de cada formato (`MOTOR_…` en `js/categorias-motores.js`,
  su adaptador en `js/juegos-ronda.js` (desde el 28/12/2026, en su parte `js/juegos-ronda-formatos.js`) y su `*-video.js`), nunca una regla escrita para otro formato en la pantalla
  compartida: las pantallas le piden al motor lo que necesitan (`M().tituloDeLaLista()`, `M().conPropio`) y no nombran a ningún
  formato. Un formato nuevo trae su motor completo. (El 15/12/2026 la pantalla del video le aplicó a la grilla una
  regla de Grande, Mediano, Chico y no mostraba la grilla: PF pidió que no vuelva a pasar.)

## Antes de dar algo por terminado

- **Finales de línea:** todos los archivos son LF. Se respeta.
- **Un juego, un tema o una sección nueva en `README.md`:** `python3 pruebas/tmp/v27/readme.py README.md --escribir`, que
  rehace el índice de arriba (una sección nueva se anota antes en `GRUPOS`, en esa herramienta). `scripts/revisar.mjs` falla
  si el índice quedó viejo.
- **Cambios en el lugar:** con un script corto que compruebe que el texto viejo aparece una sola vez. Nunca se
  rearma un archivo a partir de lo que mostró una herramienta, que puede venir cortado.
- `node --check` en cada `.js` que se tocó.
- **Un `.js` nuevo** se suma a `BASE` en `scripts/preparar-imagenes.py`, para que ande sin señal.
- **Las pantallas partidas** (la de cortes, Rondas, los juegos de ediciones, los formatos de categorías, el taller y, desde el
  28/12/2026, «Cargar video», Pan y queso, el censo y lo que Rondas sabe de cada juego, `js/juegos-ronda.js`: ver «Los
  cinco archivos grandes, partidos» en `README.md`): una parte importa de su base y de las partes de más abajo, nunca de la pantalla ni de una parte de más arriba;
  lo que necesita de más arriba lo pide por `pantalla`, el registro de la base. Después de tocarlas, `bash
  pruebas/tmp/partir/revisar.sh` y `node pruebas/tmp/partir/cruces.mjs` (ver `pruebas/tmp/partir/LEEME.md`).
- **Una pantalla nueva que se use con el celular acostado** se suma en `ir()`, en `js/app.js`; si no, en el
  celular acostado se gira y queda como parada. Una pantalla que se acomoda al tamaño de la pantalla usa
  `medidas()`, de `js/pantalla.js`, que con el contenido girado da las medidas de parado.
- **`python3 scripts/preparar-imagenes.py`** (hace falta Pillow) en cada cambio que se publica: le pone una versión
  nueva a `sw.js`, a `sw-archivos.js` y a `js/version.js`; si no, los celulares siguen con la versión vieja. Desde la nube no
  hay `scripts/imagenes-pedidas.json` y el script deja las imágenes como están; revisar con `git diff` que en `sw.js`,
  `sw-archivos.js` y `js/version.js` solo cambie la versión.
- **Probarlo en el navegador**, con un servidor local (`python3 -m http.server`) y Playwright:
  - con el celular parado, 390 × 844, y acostado, 844 × 390, en los juegos que se juegan acostados;
  - en el iPad, con el dedo: acostado, 1180 × 820 (va el diseño ancho, el de la compu), y parado, 820 × 1180 (la columna del
    celular, más ancha). Lo que es del diseño ancho se pide por el ancho (`min-width`), nunca por el mouse (`pointer: fine`): el
    iPad no tiene mouse. `node pruebas/tmp/v18/ipad.mjs` lo revisa, y que el celular y la compu salgan idénticos a antes;
  - lo que usa el micrófono, con el micrófono falso de Chromium;
  - con 0 errores en la consola.
- **`node scripts/probar-formatos.mjs <video vertical>`** (con el servidor local) en cada cambio de las pantallas
  compartidas o de un `*-video.js`: recorre los cuatro formatos por el paso 1, la cancha, la ronda y la pantalla del
  video, y tiene que dar «Todos los formatos, bien». Sin video a mano: `ffmpeg -f lavfi -i testsrc=size=1080x1920:rate=30
  -f lavfi -i sine -t 25 -c:v libx264 -pix_fmt yuv420p -c:a aac vert.mp4`.
- **Lo que se dibuja sobre la cámara al armar** (la gráfica, el logo, los subtítulos: `encima`, en `js/camara-armar.js`) es
  lo mismo que se mira para la huella de cada cuadro, con la que se decide qué tramos se copian del armado anterior
  (`js/tramos-video.js`: armar de nuevo solo lo que cambió). Algo nuevo que se dibuje ahí va adentro de `encima`, no
  aparte: si no entra en la huella, se copiarían tramos viejos. Después de tocar eso o `js/camara.js`,
  `pruebas/tmp/v34/tramos.mjs`.
- **`node scripts/comparar-exportacion.mjs <carpeta con rondas .json>`** antes de subir cualquier cambio (PF, 18/12/2026:
  que la exportación no pierda calidad nunca): compara lo que sale de ARMAR VIDEO contra el último commit, píxel por
  píxel, en todos los formatos y tamaños de salida (entero, magenta 4K, transparente; falta con sus cuatro
  transiciones). Tiene que dar «Exportación idéntica a HEAD», salvo que el cambio sea justamente a la gráfica: entonces
  tienen que cambiar solo los formatos y momentos tocados, y se dice cuáles. Las rondas, una de cada juego, guardadas
  con «Guardar en Archivos» (si no hay, se juegan con Playwright y se guardan así). Corre `git worktree`: solo en la nube. Está en la lista de las pruebas de siempre (zona `exportacion`): la corre GitHub en cada subida a `revision`.
- **Las pruebas de siempre** están en `pruebas/` (ver `pruebas/LEEME.md`) y las corre **`node pruebas/correr.mjs`**, que arma
  solo todo lo que necesitan. Sin nada más, corre las zonas de lo que se tocó (minutos); con `--todo`, todas (una hora). Tiene
  que terminar en «Pruebas: todo bien». Antes de subir a `revision` alcanza con las zonas: todas las corre GitHub ahí, antes
  de que el cambio llegue a `main`. Una prueba nueva o corregida se guarda en `pruebas/tmp/` y se anota en `pruebas/lista.mjs`,
  en el mismo commit. Los videos y sonidos de prueba los arma `pruebas/medios.sh`: nada con gente de verdad.
- **`node scripts/revisar.mjs`** (no necesita instalar nada) tiene que dar «Revisión: todo bien», y **`node scripts/abre.mjs`**
  (con Playwright), «Abre: todo bien». GitHub corre esas dos y todas las demás en cada subida.
- **Si se toca `sw.js` o cómo llega la versión nueva (`js/app.js`):** `pruebas/tmp/v20/red.mjs` (ver `pruebas/LEEME.md`).
- **El md5 de cada archivo**, medido después de escribirlo.
- Cada número que se le dice a PF sale de un script, no de memoria.

## Lo que se le pasa a PF en cada cambio

Siempre, también en las correcciones chicas, para que no tenga que buscar nada más arriba en el chat:

1. Un resumen corto de qué cambió.
2. Una tabla con cada archivo, sus líneas antes → después y su md5.
3. El commit que se subió: su código, el título y la descripción. Título corto que dice qué cambia, sin punto final.
   Descripción en viñetas, con los números de las pruebas.
4. Los pasos: «Fetch origin» y «Pull origin» en GitHub Desktop, y abrir PF Cancha en el iPhone con señal, volviendo
   al inicio (o «Actualizar») para que cargue la versión nueva.

## Lo que está solo en la Mac

- `scripts/importar-mapafut.mjs` necesita la carpeta `MapaFut` al lado de `pf-cancha`.
- Los escudos originales de PF («Escudos SOLO LIGAS», 3375 × 3375) están solo en la Mac. En el repo están todos,
  achicados a 600 × 600, en `escudos-pf/`: desde la nube, `importar-carreras.mjs` usa esos. Un escudo nuevo que
  mande PF se achica igual (600 × 600, WebP calidad 92, centrado en un cuadrado transparente) y va a su carpeta.
- Las banderas en círculo de PF van en `banderas/`, en 1000 × 1000 (WebP calidad 92), con
  `scripts/sumar-banderas.py`. Una bandera nueva que mande PF se suma igual.
- `scripts/imagenes-pedidas.json` y `scripts/imagenes-hechas.json` no se suben.

Desde la nube eso no se alcanza: se le pide a PF que mande los archivos por el chat. Una carrera nueva la puede
pasar PF con los clubes y los años (5 escudos como mucho).
