#!/usr/bin/env bash
# Arma con ffmpeg los videos y sonidos que usan las pruebas (PF, 28/12/2026: que las pruebas corran también en GitHub).
# Son todos de mentira, hechos acá: el repo es público y no lleva nada con gente de verdad. Hasta ese día las pruebas de la
# pantalla de cortes usaban 24 segundos de una grabación real, que estaba solo en la máquina de trabajo de Claude.
#   bash pruebas/medios.sh [carpeta]      (por defecto /tmp, donde las pruebas los esperan; no pisa lo que ya está)
# Lo que arma, y por qué es así:
#   cam/demo.s16      el sonido de una ronda (24 s, 24 kHz, mono): ráfagas de ruido, como alguien hablando, que no se repiten
#   cam/demo.mp4      la grabación de la cámara de esa ronda (1080 × 1920, 30 por segundo, HLG como el iPhone): trae ese mismo
#   cam/dc.mp4        sonido desde el segundo 0, que es con lo que la app la pone en hora; dc.mp4 es la misma, a la mitad
#   cam/demo-chico.mp4  (igual que dc.mp4)        v5/dc709.mp4: la misma, en BT.709 (la de una cámara que no graba en HDR)
#   cam/ronda24k.s16  el sonido de otra ronda (14 s), con más silencio
#   cam/cc.mov, cam/camara.mov   una grabación donde ese sonido arranca a los 3,217 s, tapado por ruido de cancha
#   v5/vert60.mp4     un video vertical a 60 por segundo        vert.mp4: el de siempre, a 30
#   cam/cara.jpg      la foto de los jugadores de la ronda de muestra
set -euo pipefail
D="${1:-/tmp}"; mkdir -p "$D/cam/lg" "$D/v5" "$D/v6"
F="ffmpeg -v error -y"
hace() { [ -f "$1" ] && return 1; return 0; }
# El sonido: ruido rosa que se prende y se apaga a un ritmo que no se repite (tres senos de períodos que no encajan).
voz() { echo "anoisesrc=d=$1:c=pink:r=48000:a=0.9:s=$2,highpass=f=180,lowpass=f=3400,volume='if(gt(sin(2*PI*$3*t)+sin(2*PI*$4*t+1)+sin(2*PI*0.31*t+2),$5),1,0.004)':eval=frame"; }
A="$(voz 24 7 0.7 1.9 -0.9)"; B="$(voz 14 11 0.9 2.3 0.9)"
# La imagen: un degradé de tonos medios (como una cancha con gente: es donde se nota la corrección de color) y, arriba,
# una carta de ajuste con un reloj, para que cada cuadro sea distinto y se pueda saber cuál es.
IMG="gradients=size=1080x1920:rate=30:duration=24:speed=0.01:nb_colors=4:c0=0x5a4636:c1=0xcfb9a2:c2=0x38506e:c3=0x9fb38c:seed=5[g];testsrc2=size=540x304:rate=30:d=24[t];[g][t]overlay=270:120"
# Los colores van dichos tres veces (en el video, en el archivo y en la caja «colr», que es la que lee la app): según la
# versión de ffmpeg, alguna no se escribe sola (pasó en GitHub el 28/12/2026: el video salía sin decir que era HDR).
HLG="-color_primaries bt2020 -color_trc arib-std-b67 -colorspace bt2020nc -color_range tv -movflags +write_colr -x264-params colorprim=bt2020:transfer=arib-std-b67:colormatrix=bt2020nc"
B709="-color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv -movflags +write_colr -x264-params colorprim=bt709:transfer=bt709:colormatrix=bt709"
P_HLG="setparams=color_primaries=bt2020:color_trc=arib-std-b67:colorspace=bt2020nc:range=tv"
P_709="setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv"
# Y por si igual sale otra cosa (ffmpeg 8, el de GitHub, no hacía caso): se escriben a mano en la caja «colr» del archivo
# (primarios, curva, matriz: 9, 18, 9 es el HLG del iPhone; 1, 1, 1 es BT.709), y si la caja no está, se avisa y se corta.
colores() { python3 - "$@" <<'PY'
import sys
f, prim, curva, matriz = sys.argv[1], *map(int, sys.argv[2:5])
d = bytearray(open(f, 'rb').read()); i = d.find(b'colrnclx')
if i < 0: sys.exit(f'{f}: sin la caja colr: la app no va a saber qué colores trae')
for k, v in ((8, prim), (10, curva), (12, matriz)): d[i + k:i + k + 2] = v.to_bytes(2, 'big')
open(f, 'wb').write(d)
PY
}
V="-c:v libx264 -preset veryfast -pix_fmt yuv420p -c:a aac -b:a 128k -ar 48000 -ac 2"
# La foto de los jugadores de la ronda de muestra: la cara dibujada de las pruebas, cuadrada y chica (antes eran fotos de MapaFut).
hace "$D/cam/cara.jpg" && $F -i "$(dirname "$0")/tmp/f343/cara.jpg" -vf "crop=1600:1600:0:0,scale=540:540" -q:v 4 "$D/cam/cara.jpg"
hace "$D/cam/demo.s16" && $F -f lavfi -i "$A" -t 24 -ac 1 -ar 24000 -f s16le "$D/cam/demo.s16"
hace "$D/cam/demo.mp4" && $F -f lavfi -i "$IMG" -f lavfi -i "$A" -t 24 -vf "$P_HLG" $V -crf 30 $HLG "$D/cam/demo.mp4" && colores "$D/cam/demo.mp4" 9 18 9
hace "$D/cam/dc.mp4" && $F -f lavfi -i "$IMG" -f lavfi -i "$A" -t 24 -vf "scale=540:960,$P_HLG" $V -crf 30 $HLG "$D/cam/dc.mp4" && colores "$D/cam/dc.mp4" 9 18 9
hace "$D/cam/demo-chico.mp4" && cp "$D/cam/dc.mp4" "$D/cam/demo-chico.mp4"
hace "$D/v5/dc709.mp4" && $F -f lavfi -i "$IMG" -f lavfi -i "$A" -t 24 -vf "scale=540:960,$P_709" $V -crf 30 $B709 "$D/v5/dc709.mp4" && colores "$D/v5/dc709.mp4" 1 1 1
hace "$D/cam/ronda24k.s16" && $F -f lavfi -i "$B" -t 14 -ac 1 -ar 24000 -f s16le "$D/cam/ronda24k.s16"
CANCHA="[1:a]adelay=3217:all=1,volume=0.8[r];anoisesrc=d=24:c=brown:r=48000:a=0.25:s=3[n];[r][n]amix=inputs=2:duration=longest:normalize=0[a]"
hace "$D/cam/camara.mov" && $F -f lavfi -i "$IMG" -f lavfi -i "$B" -filter_complex "$CANCHA" -map 0:v -map "[a]" -t 24 $V -crf 34 "$D/cam/camara.mov"
hace "$D/cam/cc.mov" && $F -f lavfi -i "$IMG" -f lavfi -i "$B" -filter_complex "$CANCHA;[0:v]scale=540:960[v]" -map "[v]" -map "[a]" -t 24 $V -crf 34 "$D/cam/cc.mov"
hace "$D/v5/vert60.mp4" && $F -f lavfi -i testsrc=size=1080x1920:rate=60 -f lavfi -i sine -t 25 -c:v libx264 -pix_fmt yuv420p -c:a aac "$D/v5/vert60.mp4"
hace "$D/vert.mp4" && $F -f lavfi -i testsrc=size=1080x1920:rate=30 -f lavfi -i sine -t 25 -c:v libx264 -pix_fmt yuv420p -c:a aac "$D/vert.mp4"
echo "Listo: los videos y sonidos de prueba están en $D ($(ffmpeg -version | head -1 | cut -d' ' -f1-3))."
