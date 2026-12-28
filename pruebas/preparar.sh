#!/usr/bin/env bash
# Deja las pruebas en /tmp, donde esperan estar, con sus carpetas de salida, y arma los videos y sonidos de prueba
# (pruebas/medios.sh, con ffmpeg). Se corre desde cualquier lado; lo llama solo pruebas/correr.mjs.
set -euo pipefail
aca="$(cd "$(dirname "$0")" && pwd)"
cp -R "$aca/tmp/." /tmp/
# Las carpetas donde las pruebas dejan sus fotos y lo que bajan.
mkdir -p /tmp/cam/lg /tmp/v1 /tmp/v4 /tmp/v5 /tmp/v6 /tmp/v7 /tmp/v11 /tmp/v12 /tmp/v13 /tmp/v15/s /tmp/v16/s /tmp/v17/fa /tmp/v19/s /tmp/v21 /tmp/f343/traer
bash "$aca/medios.sh" /tmp
echo "Listo: las pruebas están en /tmp."
