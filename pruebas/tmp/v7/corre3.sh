cd /tmp/v5/t; r() { echo "$1: $(PU=8770 timeout 600 node $2 $3 2>&1 | grep -v 'aac @' | tail -1 | cut -c1-260)"; }
r cuadros-ui cuadros-ui.mjs; r primero primero.mjs; r palabras palabras.mjs; r pantalla pantalla.mjs; r encuadre encuadre.mjs
cd /tmp/v1/lote3; export PLAYWRIGHT=/home/claude/.npm-global/lib/node_modules/playwright/index.mjs
echo "formatos: $(PFC_URL=http://localhost:8770/index.html node scripts/probar-formatos.mjs /tmp/vert.mp4 2>&1 | tail -1)"
r todos /tmp/f343/todos.mjs; r nuevas /tmp/f343/nuevas.mjs; r probar /tmp/f343/probar.mjs; r deshacer /tmp/f343/deshacer.mjs; echo CASI
cd /tmp/v5/t; for t in ajustes compu "nuevo compu" "nuevo chica" sub otro otro-cel led puesta nombres zoom mac; do set -- $t; r "$t" $1.mjs $2; done; cd /tmp/v5/t; r version version.mjs; echo "sup: $(node /tmp/f343/sup-pantallas.mjs http://localhost:8770 2>&1 | tail -1 | cut -c1-200)"; echo FIN
