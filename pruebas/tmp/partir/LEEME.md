# Partir un archivo grande

`partir.mjs` parte un archivo en una base, varias partes y lo que queda (la pantalla), sin cambiar una línea de lo que
hace cada función. Se usó el 25/12/2026 para `js/camara-pantalla.js`, `js/rondas-pantalla.js` y `js/falta.js`.

Hace falta ESLint en `/tmp/lint` (una sola vez): `mkdir -p /tmp/lint && cd /tmp/lint && npm i eslint@9 globals`, y copiar
ahí `eslint.config.mjs` (las reglas `no-undef`, `no-unused-vars`, `no-import-assign` y `no-const-assign`).

1. La configuración (`camara.json`, `rondas.json`, `falta.json` son las que se usaron): el archivo, la base, y las partes
   en orden, de abajo hacia arriba, cada una con los títulos de sus secciones (`// ---------- Título ----------`).
2. `node partir.mjs <configuración> --mirar` dice cómo quedaría, sin escribir nada: las líneas de cada archivo, qué baja a la
   base, qué pasa a tener «poner» y qué se pide por el registro.
3. `node partir.mjs <configuración>` escribe los archivos.
4. `bash revisar.sh "js/<familia>*.js"`: la sintaxis y que no quede ningún nombre sin definir ni import de más.
   `node cruces.mjs js "^<familia>"`: que cada nombre importado esté exportado y que no haya imports en círculo.
   `node alcanza.mjs js/<pantalla>.js "^<familia>"`: que la pantalla cargue todas las partes.
5. Cada archivo nuevo se suma a `BASE` en `scripts/preparar-imagenes.py`, y después van las pruebas de siempre.

Las configuraciones guardadas son para el archivo como estaba antes de partirlo: no se vuelven a correr sobre el que ya
está partido.
