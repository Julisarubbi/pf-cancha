#!/usr/bin/env bash
# Deja las pruebas en /tmp, donde esperan estar, y arma el video de prueba. Se corre desde la raíz del repo.
set -euo pipefail
aca="$(cd "$(dirname "$0")" && pwd)"
cp -R "$aca/tmp/." /tmp/
if [ ! -f /tmp/vert.mp4 ]; then
    ffmpeg -v error -f lavfi -i testsrc=size=1080x1920:rate=30 -f lavfi -i sine -t 25 -c:v libx264 -pix_fmt yuv420p -c:a aac /tmp/vert.mp4
fi
for f in /tmp/cam/dc.mp4 /tmp/cam/demo.s16 /tmp/cam/camara.mov /tmp/v5/dc709.mp4 /tmp/v5/vert60.mp4 /tmp/v6/ef4.wav; do
    [ -f "$f" ] || echo "Falta $f (ver pruebas/LEEME.md, «Lo que no está acá»)."
done
echo "Listo: las pruebas están en /tmp."
