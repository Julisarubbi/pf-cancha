# PF Cancha

Juegos de MapaFut para grabar en la cancha · Punto Fútbol.

Una web aparte de MapaFut: toma los planteles, los colores y las fotos de MapaFut, pero no usa su base de datos,
ni cuentas, ni Netlify. No guarda nada de nadie: lo único que recuerda es, en ese celular, qué jugadores elegiste
y qué carreras van en la tanda.

Está publicada con GitHub Pages en `https://julisarubbi.github.io/pf-cancha/`.

## Juegos

- **¿Se va o se queda?** Elegís el club y los jugadores (lo ideal, entre 10 y 15). En la cancha, el hincha dice
  «se queda» o «se va» y vos tocás: el jugador cae en su fila y aparece el siguiente. Lo que se graba es el cuadro
  del medio, de 1080 × 875, centrado en la pantalla. Arriba y abajo quedan los controles, para recortar.
- **¿De quién es esta carrera?** Elegís el club y armás la tanda: las carreras, por nivel, en el orden en que van a
  salir, y si va con reloj: 30 segundos u otro tiempo, de 15 a 300. Se juega con el celular acostado: lo que se graba es el 16:9 del medio,
  con la silueta, «¿QUIÉN ES?» y hasta 5 escudos con sus años. NO SUPO va a la izquierda y ACERTÓ a la derecha;
  después de ACERTÓ, en el mismo lugar, aparece OTRA. Si acierta se ve la foto y el nombre en la placa del club;
  si no, «DEJALO EN LOS COMENTARIOS», sin revelar. Al final, cuántas acertó. Clubes: Racing, Boca, River,
  San Lorenzo, Independiente y Central.
- **El top.** Elegís el club, la lista (por ahora, los goleadores de Central desde 2020), cuántos nombres
  (5, 7 o 10; si hay empate en el último lugar entran todos) y el reloj. Con el celular derecho: lo que se graba es
  el cuadro de arriba, de 1080 × 1080, con el escudo, la placa y las filas; abajo, afuera, los nombres para tocar.
  El reloj arranca con el primer nombre o con el botón. Al terminar, los que faltaron aparecen en gris.
  Las listas están en `js/listas.js`, con una nota de cómo se armó cada una. Bajo cada lista, «Corregir números»
  suma o resta a mano (por ejemplo, un gol de hoy): la lista se reordena sola, queda en ese celular y anda sin señal.
- **Los últimos 7 campeones.** El hincha nombra a los últimos 7 campeones de Primera, torneos jugados y sin la
  tabla anual. Se juega con el celular acostado: lo que se graba es el 16:9 del medio, con la copa de fondo y 7
  casilleros con el torneo y el año. Cuando acierta, tocás ese casillero y se destapa el escudo; si tocaste mal,
  tocalo de nuevo. A los costados, afuera: volver, ARRANCAR/TERMINAR/OTRO HINCHA y, al final, la pista de efectos.
  La lista está en `CAMPEONES`, en `js/listas.js`; la foto de fondo, en `img/campeones/fondo.webp`.

## Pista de efectos

En la cancha los efectos no suenan: el iPhone no deja que un sonido quede en la grabación de pantalla sin salir
por el parlante. La página anota cuándo pasó cada cosa, y en la pantalla del resultado, bajo EFECTOS, BAJAR y ENVIAR
dan un archivo de audio, `efectos-<club>-<fecha>-<hora>.wav`, con el sonido de acertó, no supo, tiempo, los últimos
segundos del reloj y el paso a la siguiente, cada uno en su lugar. VOLVER saca de la pista el sonido que deshace.

Cada pista se guarda sola en el celular mientras se juega, aunque se corte la tanda o se cierre la página. Las últimas
60 están en «Pistas de efectos», desde el inicio, con el club y la hora en que arrancó cada una.

En la edición va en una pista aparte, debajo de la grabación de pantalla, que puede llevar el micrófono prendido
con el sonido ambiente. Al tocar «A jugar» u «Otro hincha», la pantalla se pone blanca con ▶ EFECTOS durante una
décima de segundo: el primer cuadro en que aparece, en la grabación de pantalla, es el segundo 0 de la pista. Ahí
va el comienzo del archivo de efectos, y de ahí en adelante cada sonido cae solo en su lugar.

Si alguien quiere que además suenen en el celular, en la tanda está «Video y celu».

## Sin señal

La primera vez que se abre con internet, el celular guarda todo: pantallas, letras y fotos. Después anda sin señal.
En el iPhone conviene agregarla a la pantalla de inicio: en Safari, Compartir → Agregar a inicio.

## Actualizar los planteles

Cuando cambia un club en MapaFut (jugadores nuevos, fotos, uno que se va), desde la carpeta `pf-cancha`, con la
carpeta `MapaFut` al lado y Node 24:

```
node scripts/importar-mapafut.mjs
```

Reescribe `js/planteles.js`, `sw-archivos.js` y las fotos de `img/<club>/`. Después, commit y push con GitHub Desktop.

## Actualizar las carreras y los escudos

Las carreras salen de las páginas de club de MapaFut. Los escudos, de la carpeta de escudos de PF (los de Canva):
si un club no está ahí, va el de MapaFut. Después del script de arriba, desde la carpeta `pf-cancha`:

```
node --experimental-strip-types scripts/importar-carreras.mjs ../MapaFut "/ruta/a/Escudos SOLO LIGAS"
python3 scripts/preparar-imagenes.py
```

El primero escribe `js/carreras.js`; el segundo achica escudos y estadios a `img/escudos/` e `img/estadios/` y
vuelve a armar `sw-archivos.js`. De cada carrera se ven 5 escudos como mucho: el primer club, el último, el del
hincha y donde estuvo más tiempo. `scripts/escudos-de-mapafut.txt` lista los clubes que todavía usan el escudo de
MapaFut, de más a menos usado: son los que conviene sumar a la carpeta de PF. Si un escudo de PF tiene otro nombre
que el club en MapaFut, se empareja a mano en `A_MANO`, en `scripts/importar-carreras.mjs`.

## Cómo está armado

- `index.html`, `css/app.css`, `js/app.js`: las pantallas y ¿Se va o se queda?. Sin nada que compilar.
- `js/carrera.js`: ¿De quién es esta carrera?.
- `js/sonidos.js`: los efectos y la pista de efectos.
- `sonidos/`: los efectos de Punto Fútbol, en WAV mono y sin el silencio del principio: `correcto` para acertó,
  `error` para no supo y `woosh` para pasar a la siguiente. `dinero` y `cheek-pop` quedan para otros juegos.
  Tiempo y tic se hacen con el sintetizador del navegador.
- `js/efectos.js`: la pantalla «Pistas de efectos».
- `escudos/`: escudos que PF mandó aparte, en PNG con el nombre del club (`rosario-central.png`). Van antes que los
  de la carpeta de PF y los de MapaFut.
- `js/top.js` y `js/listas.js`: El top y sus listas. `js/marca.js`: la pantalla marca, que usan los dos juegos.
- `js/estilos.js`: cómo se viste cada club (fondo, aro de la foto, placa del apellido, marco de la carrera).
- `js/planteles.js`, `js/carreras.js` e `img/`: lo que traen los scripts. No se editan a mano.
- `sw.js` y `sw-archivos.js`: lo que hace que ande sin señal.
- `fonts/`: Anton y Plus Jakarta Sans, con licencia SIL Open Font License.
