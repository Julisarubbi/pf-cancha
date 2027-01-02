"""Achica los escudos y los estadios que pidió importar-carreras.mjs, y arma la lista para andar sin señal.

Uso, desde la carpeta pf-cancha, después de los dos importadores:
    python3 scripts/preparar-imagenes.py

- Escudos: 300 x 300, en WebP, en img/escudos/. Los originales no se tocan.
- Estadios: 1280 de ancho, en WebP, en img/estadios/.
- sw-archivos.js: las pantallas, las letras y todas las imágenes de img/, con una versión nueva,
  para que los celulares bajen lo nuevo la próxima vez que abran la página con señal.
Hace falta Pillow (pip install pillow).

Sin scripts/imagenes-pedidas.json (no se sube: lo escribe importar-carreras.mjs en la Mac), las imágenes no se tocan
y solo se arma sw-archivos.js con la versión nueva. Así se puede correr desde una copia del repo en la nube sin que
se borren los escudos.
"""
import hashlib
import json
import os
import re
import time
import unicodedata
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
PEDIDAS = RAIZ / 'scripts' / 'imagenes-pedidas.json'
HECHAS = RAIZ / 'scripts' / 'imagenes-hechas.json'
BASE = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/estilos.js', 'js/planteles.js', 'js/carreras.js', 'js/carrera.js', 'js/sonidos.js', 'js/efectos.js', 'js/espacio.js', 'js/marca.js', 'js/top.js', 'js/listas.js', 'js/campeones.js', 'js/campeones-video.js', 'js/limpio.js', 'js/rondas.js', 'js/rondas-pantalla.js', 'js/inicio.js', 'js/pantalla.js', 'js/juegos-ronda.js', 'js/carrera-video.js', 'js/svsq-video.js', 'js/ajustes.js', 'js/vendor/mp4-muxer.js', 'js/motor-magenta.js', 'js/placas.js', 'js/categorias-video.js', 'js/categorias.js', 'js/escudos-pf.js', 'js/mov-png.js', 'js/png-chico.js', 'js/categorias-cancha.js', 'js/top-video.js', 'js/grilla-video.js', 'js/foto-nombre.js', 'js/escala-video.js', 'js/piramide-video.js', 'js/banderas.js', 'js/falta.js', 'js/cargar-video.js', 'js/elegir-video.js', 'js/falta-video.js', 'js/falta-archivo.js', 'js/papelera.js', 'js/respaldo.js', 'js/instalar.js', 'js/sumar-respaldo.js', 'js/ritmo.js', 'js/cuadros.js', 'js/nitidez.js', 'js/respuestas.js', 'js/sincronizar.js', 'js/camara.js', 'js/camara-pantalla.js', 'js/camara-cortes.js', 'js/compartir.js', 'js/fotos-archivo.js', 'js/taller.js',
        'js/automatica.js', 'js/carrera-pegada.js', 'js/etapas.js', 'js/falta-estilo.js', 'js/sin-ediciones.js', 'js/comun.js', 'js/iconos.js', 'js/cartel.js', 'js/pasos-edicion.js', 'js/grafica-quieta.js', 'js/guardia.js', 'js/armados.js', 'js/armados-pantalla.js', 'js/aviso-armado.js', 'js/fila-armados.js', 'js/tramos-video.js', 'js/version.js', 'js/juegos-ronda-base.js', 'js/juegos-ronda-clasicos.js', 'js/juegos-ronda-ediciones.js', 'js/juegos-ronda-once.js', 'js/juegos-ronda-duelos.js', 'js/juegos-ronda-formatos.js', 'js/panyqueso-base.js', 'js/panyqueso-guardado.js', 'js/panyqueso-edicion.js', 'js/panyqueso-juego.js', 'js/censo-base.js', 'js/censo-guardado.js', 'js/censo-datos.js', 'js/censo-marcar.js', 'js/censo-vista.js', 'js/cargar-video-base.js', 'js/cargar-video-borrador.js', 'js/cargar-video-presentacion.js', 'js/cargar-video-marcas.js', 'js/cargar-video-linea.js', 'js/quien-video.js', 'js/pase-video.js', 'js/juntos-video.js', 'js/formacion.js', 'js/formacion-video.js', 'js/arma.js', 'js/arma-video.js', 'js/formaciones.js', 'js/transferencias.js', 'js/transferencias-club.js', 'js/audio-mp4.js', 'js/reproductor-sonido.js', 'js/velocidad.js', 'js/panyqueso.js', 'js/panyqueso-video.js', 'js/ideal-video.js', 'js/duelos.js', 'js/duelos-video.js', 'js/parejas.js', 'js/parejas-video.js', 'js/cuenta.js', 'js/cuenta-video.js', 'js/reporte.js', 'js/mp4-sonido.js', 'js/camara-base.js', 'js/camara-logo.js', 'js/camara-portada.js', 'js/camara-elegir.js', 'js/camara-grafica.js', 'js/camara-cartel.js', 'js/camara-subtitulos.js', 'js/camara-completa.js', 'js/camara-cambiar.js', 'js/camara-armar.js', 'js/rondas-base.js', 'js/rondas-lista.js', 'js/rondas-vista.js', 'js/rondas-fotos.js', 'js/rondas-escuchar.js', 'js/rondas-presentacion.js', 'js/rondas-led.js', 'js/rondas-video.js', 'js/rondas-deshacer.js', 'js/rondas-tocar.js', 'js/falta-base.js', 'js/falta-ediciones.js', 'js/falta-marco.js', 'js/falta-vista.js', 'js/falta-pareja.js', 'js/falta-jugador.js', 'js/falta-jugar.js', 'js/falta-lista.js', 'js/categorias-base.js', 'js/categorias-fotos.js', 'js/categorias-elegido.js', 'js/taller-base.js', 'js/taller-imagenes.js', 'js/taller-juegos.js', 'js/taller-biblioteca.js', 'js/taller-ajustar.js', 'js/taller-editar.js', 'js/taller-usar.js', 'js/categorias-grilla.js', 'js/categorias-piramide.js', 'js/categorias-motores.js', 'js/categorias-paso1.js', 'js/categorias-pantalla-video.js', 'js/categorias-marcas.js', 'js/graficas-edicion.js', 'js/calificar.js', 'js/calificar-video.js', 'js/dibujos-aro.js', 'js/luz.js', 'js/sombras.js', 'js/color-camara.js', 'js/subtitulos.js', 'js/grafica-nombre.js', 'js/armar-grafica.js', 'js/censo.js', 'js/censo-video.js', 'js/ganador.js', 'js/versus.js', 'js/versus-video.js', 'js/cortes.js', 'js/colores-de.js', 'js/tops-mapafut.js', 'js/vendor/ort/ort.wasm.min.mjs', 'js/vendor/ort/ort-wasm-simd-threaded.mjs', 'js/vendor/ort/ort-wasm-simd-threaded.wasm', 'modelos/yunet.onnx', 'modelos/persona.onnx',
        'fonts/anton.woff2', 'fonts/montserrat-numeros.woff2', 'fonts/montserrat-titulos.woff2', 'fonts/montserrat-subtitulos.woff2', 'fonts/alfa-slab-one.woff2', 'fonts/plus-jakarta-sans-latin.woff2', 'manifest.webmanifest']


def preparar(origen: Path, destino: Path) -> None:
    with Image.open(origen) as im:
        if destino.parts[-2] == 'escudos':
            if max(im.size) > 1200:
                im.draft(None, (600, 600))
                im = im.reduce(max(1, max(im.size) // 600))
            im = im.convert('RGBA')
            lado = max(im.size)
            cuadro = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
            cuadro.paste(im, ((lado - im.width) // 2, (lado - im.height) // 2))
            cuadro.resize((300, 300), Image.LANCZOS).save(destino, 'WEBP', quality=88, method=4)
        else:
            im = im.convert('RGB')
            if im.width > 1280:
                im = im.resize((1280, round(im.height * 1280 / im.width)), Image.LANCZOS)
            im.save(destino, 'WEBP', quality=72, method=4)


def main() -> None:
    if PEDIDAS.exists():
        preparar_imagenes()
    else:
        print('Sin scripts/imagenes-pedidas.json: las imágenes quedan como están.')
    armar_escudos_pf()
    armar_banderas()
    armar_lista()


def orden(nombre: str) -> str:
    sin_tildes = ''.join(c for c in unicodedata.normalize('NFD', nombre) if unicodedata.category(c) != 'Mn')
    return sin_tildes.casefold()


def armar_escudos_pf() -> None:
    """js/escudos-pf.js: los escudos de escudos-pf/, por carpeta, para elegirlos en Grande, Mediano, Chico."""
    carpetas = {}
    for d in sorted((RAIZ / 'escudos-pf').iterdir(), key=lambda p: orden(p.name)):
        if not d.is_dir() or d.name.startswith('.'):
            continue
        nombres = sorted((unicodedata.normalize('NFC', f.stem) for f in d.iterdir()
                          if f.suffix.lower() == '.webp' and not f.name.startswith('.')), key=orden)
        if nombres:
            carpetas[unicodedata.normalize('NFC', d.name)] = nombres
    (RAIZ / 'js' / 'escudos-pf.js').write_text(
        '// Lo escribe scripts/preparar-imagenes.py: los escudos de escudos-pf/, por carpeta. No se edita a mano.\n'
        f'export const ESCUDOS_PF = {json.dumps(carpetas, ensure_ascii=False, indent=1)};\n', encoding='utf-8')
    print(f'Escudos para elegir: {sum(len(v) for v in carpetas.values())} en {len(carpetas)} carpetas.')


def armar_banderas() -> None:
    """js/banderas.js: las banderas de banderas/ (las suma scripts/sumar-banderas.py), para la grilla por país, y las
    horizontales de banderas-h/ (sumar-banderas.py --horizontal), para el marco «Bandera» de «¿Qué equipo falta?»."""
    def de(nombre: str) -> list:
        carpeta = RAIZ / nombre
        return sorted((unicodedata.normalize('NFC', f.stem) for f in carpeta.iterdir()
                       if f.suffix.lower() == '.webp' and not f.name.startswith('.')), key=orden) if carpeta.exists() else []
    nombres, horizontales = de('banderas'), de('banderas-h')
    (RAIZ / 'js' / 'banderas.js').write_text(
        '// Lo escribe scripts/preparar-imagenes.py: las banderas de banderas/ y las horizontales de banderas-h/. No se\n'
        '// edita a mano.\n'
        f'export const BANDERAS = {json.dumps(nombres, ensure_ascii=False, indent=1)};\n'
        f'export const BANDERAS_H = {json.dumps(horizontales, ensure_ascii=False, indent=1)};\n', encoding='utf-8')
    print(f'Banderas para elegir: {len(nombres)}. Horizontales: {len(horizontales)}.')


def preparar_imagenes() -> None:
    pedidas = json.loads(PEDIDAS.read_text(encoding='utf-8'))
    antes = json.loads(HECHAS.read_text(encoding='utf-8')) if HECHAS.exists() else {}
    ahora = {}
    hechas = nuevas = 0
    queridas = set()
    for p in pedidas:
        destino = RAIZ / p['destino']
        origen = Path(p['origen'])
        queridas.add(destino)
        ahora[p['destino']] = p['origen']
        destino.parent.mkdir(parents=True, exist_ok=True)
        if destino.exists() and antes.get(p['destino']) == p['origen'] and destino.stat().st_mtime >= origen.stat().st_mtime:
            hechas += 1
            continue
        preparar(origen, destino)
        nuevas += 1
        HECHAS.write_text(json.dumps({**antes, **ahora}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    # Los escudos que ya no usa ninguna carrera se van.
    sobran = 0
    carpeta = RAIZ / 'img' / 'escudos'
    if carpeta.exists():
        for f in carpeta.iterdir():
            if f.is_file() and f not in queridas:
                f.unlink()
                sobran += 1
    HECHAS.write_text(json.dumps(ahora, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'Imágenes: {nuevas} nuevas, {hechas} ya estaban, {sobran} borradas.')


def armar_lista() -> None:
    imagenes = sorted(str(f.relative_to(RAIZ)).replace(os.sep, '/') for carpeta in ('img', 'sonidos', 'banderas', 'banderas-h')
                      for f in (RAIZ / carpeta).rglob('*') if f.is_file() and not f.name.startswith('.'))
    version = time.strftime('%Y%m%d%H%M%S', time.gmtime())  # en hora universal, igual en la Mac y en la nube
    # La app también sabe qué versión es (js/version.js): antes de sacar las huellas, que este archivo también lleva la suya.
    (RAIZ / 'js' / 'version.js').write_text(
        '// Lo escribe scripts/preparar-imagenes.py. No se edita a mano.\n'
        '// La versión de la app que está corriendo: la misma que dicen sw.js y sw-archivos.js.\n'
        f"export const VERSION = 'pfc-{version}';\n", encoding='utf-8')
    # La huella de cada archivo (los que se guardan de entrada y los escudos de escudos-pf/, que se guardan la primera
    # vez que se ven): al actualizar, el celular baja solo los que cambiaron y conserva los demás (PF, 17/12/2026).
    def huella(f: Path) -> str:
        return hashlib.md5(f.read_bytes()).hexdigest()[:12]
    huellas = {}
    for a in BASE + imagenes:
        f = RAIZ / ('index.html' if a == './' else a)
        if f.is_file():
            huellas[a] = huella(f)
    for f in sorted((RAIZ / 'escudos-pf').rglob('*.webp')):
        if not f.name.startswith('.'):
            huellas[unicodedata.normalize('NFC', str(f.relative_to(RAIZ)).replace(os.sep, '/'))] = huella(f)
    (RAIZ / 'sw-archivos.js').write_text(
        '// Lo escribe scripts/preparar-imagenes.py. No se edita a mano.\n'
        f"self.VERSION = 'pfc-{version}';\n"
        f'self.ARCHIVOS = {json.dumps(BASE + imagenes, ensure_ascii=False, indent=1)};\n'
        f'self.HUELLAS = {json.dumps(huellas, ensure_ascii=False, separators=(",", ":"))};\n', encoding='utf-8')
    # sw.js también cambia en cada versión (una línea con la versión): así el celular la nota seguro.
    sw = (RAIZ / 'sw.js').read_text(encoding='utf-8')
    (RAIZ / 'sw.js').write_text(re.sub(r'// versión: pfc-\S+', f'// versión: pfc-{version}', sw), encoding='utf-8')
    peso = sum((RAIZ / a).stat().st_size for a in imagenes)
    print(f'Para andar sin señal: {len(BASE) + len(imagenes)} archivos, {peso / 1e6:.1f} MB.')


if __name__ == '__main__':
    main()
