"""Suma banderas a banderas/: cada PNG de la carpeta que se le pasa, achicado a 1000 × 1000 (WebP calidad 92,
centrado en un cuadrado transparente). El nombre sale del archivo, en mayúsculas o no («ESTADOS UNIDOS.png» queda
«Estados Unidos»). Si ya estaba, se reemplaza. Después: python3 scripts/preparar-imagenes.py.

Con --horizontal, las banderas rectangulares de PF (16:9, en la máxima calidad: 6000 × 3375) van a banderas-h/,
achicadas a 1920 × 1080 (WebP calidad 92; si no son 16:9, se recortan al medio): son las del marco «Bandera» de
«¿Qué equipo falta?» (PF, 17/12/2026). Los originales quedan en la Mac de PF.

    python3 scripts/sumar-banderas.py "/ruta/a/BANDERAS CIRCULARES" [--nombre 42=Venezuela ...]
    python3 scripts/sumar-banderas.py --horizontal "/ruta/a/BANDERAS 1920x1080"
"""
import sys
import unicodedata
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
LADO = 1000
MINUSCULAS = {'de', 'del', 'la', 'las', 'los', 'y'}


def lindo(nombre: str) -> str:
    palabras = unicodedata.normalize('NFC', nombre).strip().split()
    return ' '.join(p.lower() if k and p.lower() in MINUSCULAS else p[:1].upper() + p[1:].lower() for k, p in enumerate(palabras))


def achicar(origen: Path, destino: Path) -> None:
    im = Image.open(origen).convert('RGBA')
    k = LADO / max(im.size)
    chica = im.convert('RGBa').resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).convert('RGBA')
    lienzo = Image.new('RGBA', (LADO, LADO), (0, 0, 0, 0))
    lienzo.paste(chica, ((LADO - chica.width) // 2, (LADO - chica.height) // 2))
    lienzo.save(destino, 'WEBP', quality=92, method=6)


def achicar_horizontal(origen: Path, destino: Path) -> None:
    im = Image.open(origen).convert('RGB')
    k = max(ANCHO_H / im.width, ALTO_H / im.height)
    grande = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x, y = (grande.width - ANCHO_H) // 2, (grande.height - ALTO_H) // 2
    grande.crop((x, y, x + ANCHO_H, y + ALTO_H)).save(destino, 'WEBP', quality=92, method=6)


ANCHO_H, ALTO_H = 1920, 1080


def main() -> None:
    horizontal = '--horizontal' in sys.argv
    args = [a for a in sys.argv[1:] if a != '--horizontal']
    if not args:
        sys.exit(__doc__)
    carpeta = Path(args[0])
    cambios = dict(a.split('=', 1) for a in args[1:] if '=' in a)
    destino = RAIZ / ('banderas-h' if horizontal else 'banderas')
    destino.mkdir(exist_ok=True)
    hechas = 0
    for f in sorted(carpeta.iterdir()):
        if f.suffix.lower() not in ('.png', '.webp', '.jpg', '.jpeg') or f.name.startswith('.'):
            continue
        nombre = lindo(cambios.get(unicodedata.normalize('NFC', f.stem), f.stem))
        (achicar_horizontal if horizontal else achicar)(f, destino / f'{nombre}.webp')
        hechas += 1
    if horizontal:
        print(f'Banderas horizontales: {hechas} achicadas a {ANCHO_H} × {ALTO_H} en banderas-h/.')
    else:
        print(f'Banderas: {hechas} achicadas a {LADO} × {LADO} en banderas/.')


if __name__ == '__main__':
    main()
