# PF Cancha

Juegos de MapaFut para grabar en la cancha · Punto Fútbol.

Una web aparte de MapaFut: toma los planteles, los colores y las fotos de MapaFut, pero no usa su base de datos,
ni cuentas, ni Netlify. No guarda nada de nadie: lo único que recuerda es, en ese celular, qué jugadores elegiste.

Está publicada con GitHub Pages en `https://julisarubbi.github.io/pf-cancha/`.

## Juegos

- **¿Se va o se queda?** Elegís el club y los jugadores (lo ideal, entre 10 y 15). En la cancha, el hincha dice
  «se queda» o «se va» y vos tocás: el jugador cae en su fila y aparece el siguiente. Lo que se graba es el cuadro
  del medio, de 1080 × 875, centrado en la pantalla. Arriba y abajo quedan los controles, para recortar.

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

## Cómo está armado

- `index.html`, `css/app.css`, `js/app.js`: las pantallas y el juego. Sin nada que compilar.
- `js/estilos.js`: cómo se viste cada club (fondo, aro de la foto, placa del apellido).
- `js/planteles.js` y `img/`: los planteles y las fotos que trae el script. No se editan a mano.
- `sw.js` y `sw-archivos.js`: lo que hace que ande sin señal.
- `fonts/`: Anton y Plus Jakarta Sans, con licencia SIL Open Font License.
