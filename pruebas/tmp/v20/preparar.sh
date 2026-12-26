#!/bin/bash
# Arma las dos versiones que sirve serv.py: A, el repo como está; B, la que sigue (otra versión, con el título del inicio cambiado).
# bash preparar.sh <carpeta del repo>
set -e
R=${1:-/home/claude/pf-cancha}
rm -rf /tmp/v20/A /tmp/v20/B && mkdir -p /tmp/v20/A /tmp/v20/B
(cd "$R" && git ls-files -z --cached --others --exclude-standard | grep -zv '^pruebas/' | xargs -0 cp --parents -t /tmp/v20/A 2>/dev/null) || true
cp -r /tmp/v20/A/. /tmp/v20/B/
cd /tmp/v20/B && python3 - <<'P'
p='js/inicio.js'; s=open(p,encoding='utf-8').read(); a='¿A qué jugamos?'; assert s.count(a)==1; open(p,'w',encoding='utf-8').write(s.replace(a,'¿A qué jugamos hoy?'))
P
sleep 1.1; python3 scripts/preparar-imagenes.py >/dev/null
echo "A: $(grep -o 'pfc-[0-9]*' /tmp/v20/A/sw.js) · B: $(grep -o 'pfc-[0-9]*' /tmp/v20/B/sw.js)"
