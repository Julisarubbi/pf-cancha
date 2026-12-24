cd /tmp/v5/t; r() { echo "$1: $(PU=8770 timeout 500 node $2 $3 2>&1 | grep -v 'aac @' | tail -1 | cut -c1-200)"; }
r pantalla pantalla.mjs; r sub sub.mjs; r mac mac.mjs; r otro-cel otro-cel.mjs; r cuadros-ui cuadros-ui.mjs; r nuevo nuevo.mjs compu; r nuevo-chica nuevo.mjs chica; r compu compu.mjs; r zoom zoom.mjs
cd /tmp/v1/lote3; echo "formatos: $(PFC_URL=http://localhost:8770/index.html node scripts/probar-formatos.mjs /tmp/vert.mp4 2>&1 | tail -1)"
r nuevas /tmp/f343/nuevas.mjs; node scripts/comparar-exportacion.mjs /tmp/t8/todas 0f65ab3 2>&1 | tail -1; echo FIN
