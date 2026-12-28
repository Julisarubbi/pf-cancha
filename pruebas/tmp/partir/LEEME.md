# Partir un archivo grande

`partir.mjs` parte un archivo en una base, varias partes y lo que queda (la pantalla), sin cambiar una línea de lo que
hace cada función. Se usó el 25/12/2026 para `js/camara-pantalla.js`, `js/rondas-pantalla.js` y `js/falta.js`. Y el 28/12/2026 para
`js/juegos-ronda.js` (antes hubo que ponerle títulos de sección, que no tenía), `js/cargar-video.js`, `js/panyqueso.js` y `js/censo.js`.

Hace falta ESLint en `/tmp/lint` (una sola vez): `mkdir -p /tmp/lint && cd /tmp/lint && npm i eslint@9 globals`, y copiar
ahí `eslint.config.mjs` (las reglas `no-undef`, `no-unused-vars`, `no-import-assign` y `no-const-assign`).

1. La configuración (`camara.json`, `rondas.json`, `falta.json` son las que se usaron): el archivo, la base, y las partes
   en orden, de abajo hacia arriba, cada una con los títulos de sus secciones (`// ---------- Título ----------`).
2. `node partir.mjs <configuración> --mirar` dice cómo quedaría, sin escribir nada: las líneas de cada archivo, qué baja a la
   base, qué pasa a tener «poner» y qué se pide por el registro.
3. `node partir.mjs <configuración>` escribe los archivos.
4. `bash revisar.sh "js/<familia>*.js"`: la sintaxis y que no quede ningún nombre sin definir ni import de más.
   `node cruces.mjs js "^<familia>"`: que cada nombre importado esté exportado y que no haya imports en círculo.
   `node alcanza.mjs js/<pantalla>.js "^<familia>"`: que la pantalla cargue todas las partes. Si una parte de arriba no exporta
   nada que se pida por nombre (le pasó a `js/censo-vista.js`), la pantalla la carga con `import './<parte>.js';`.
5. Cada archivo nuevo se suma a `BASE` en `scripts/preparar-imagenes.py`, y después van las pruebas de siempre.

Las configuraciones guardadas son para el archivo como estaba antes de partirlo: no se vuelven a correr sobre el que ya
está partido.

# Pasar las preguntas «¿es tal formato?» a los motores

`motores.mjs` se usó el 25/12/2026 para `js/categorias.js` (las 85 preguntas de las pantallas de los formatos de categorías).
Busca cada lugar donde la pantalla pregunta qué formato es, calcula lo que vale en cada formato con la tabla de la
configuración (`categorias.json`: qué responde cada pregunta en cada formato) y lo pasa al motor de cada uno. A mano van
solo los nombres (`nombres`, por línea y columna) y su explicación (`ayuda`).

- `node motores.mjs <configuración> --listar`: la lista de lugares, con lo que vale cada uno en cada formato.
- `node motores.mjs <configuración>`: escribe el archivo.

El orden que se siguió con `js/categorias.js`: `a-mano.py` (dos funciones escritas como elecciones), `motores.mjs
categorias.json`, `despues.py` (quién elige el motor), `a-mano-2.py` (lo de las rondas guardadas y la cancha), `a-mano-3.py`
(títulos de sección nuevos) y `partir.mjs categorias-partir.json`. La prueba: `pruebas/tmp/v16/formatos-iguales.mjs`.
