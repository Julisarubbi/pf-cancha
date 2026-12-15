"""Suma banderas a banderas/: cada PNG de la carpeta que se le pasa, achicado a 1000 × 1000 (WebP calidad 92,
centrado en un cuadrado transparente). El nombre sale del archivo, en mayúsculas o no («ESTADOS UNIDOS.png» queda
«Estados Unidos»). Si ya estaba, se reemplaza. Después: python3 scripts/preparar-imagenes.py.

    python3 scripts/sumar-banderas.py "/ruta/a/BANDERAS CIRCULARES" [--nombre 42=Venezuela ...]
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


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    carpeta = Path(sys.argv[1])
    cambios = dict(a.split('=', 1) for a in sys.argv[2:] if '=' in a)
    destino = RAIZ / 'banderas'
    destino.mkdir(exist_ok=True)
    hechas = 0
    for f in sorted(carpeta.iterdir()):
        if f.suffix.lower() not in ('.png', '.webp', '.jpg', '.jpeg') or f.name.startswith('.'):
            continue
        nombre = lindo(cambios.get(unicodedata.normalize('NFC', f.stem), f.stem))
        achicar(f, destino / f'{nombre}.webp')
        hechas += 1
    print(f'Banderas: {hechas} achicadas a {LADO} × {LADO} en banderas/.')


if __name__ == '__main__':
    main()
