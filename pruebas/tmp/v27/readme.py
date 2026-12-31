# Ordena README.md (PF, 28/12/2026: «ordenar el instructivo del repo… con un índice y las secciones agrupadas»): pone un índice
# arriba, agrupa las secciones por para qué sirven y deja un ancla en cada sección, en cada juego y en cada tema de «Cómo está
# armado», para ir de un toque. No cambia ni una palabra del contenido: solo mueve secciones enteras y suma el índice y las anclas.
# Se puede correr de nuevo cuando se suma un juego o una sección: saca el índice y las anclas que había y los arma otra vez
# (una sección nueva se anota antes en GRUPOS; si no, avisa cuál falta). `scripts/revisar.mjs` cuida que el índice esté al día.
#   python3 readme.py README.md [--escribir]
import re, sys, unicodedata, collections
ruta = sys.argv[1]; s = open(ruta, newline='').read()
original = s
if '## Índice' in s:   # ya tiene índice: se lo saca, con sus anclas, y se arma de nuevo
    R = s.split('\n'); a = R.index('## Índice'); b = next(i for i in range(a, len(R)) if R[i].startswith('<a id="sec-'))
    R = R[:a] + R[b:]; sinAnclas = []
    for i, l in enumerate(R):
        if re.fullmatch(r'<a id="sec-[^"]+"></a>', l): continue
        if l == '' and i and re.fullmatch(r'<a id="sec-[^"]+"></a>', R[i - 1]): continue
        sinAnclas.append(re.sub(r'<a id="[^"]+"></a>', '', l))
    s = '\n'.join(sinAnclas)
L = s.split('\n')
cab = [i for i, l in enumerate(L) if l.startswith('## ')]
intro = L[:cab[0]]
sec = collections.OrderedDict()
for k, i in enumerate(cab): sec[L[i][3:]] = L[i:(cab[k + 1] if k + 1 < len(cab) else len(L))]
GRUPOS = [
 ('Para usarla', ['Juegos', 'Pista de efectos', 'Rondas guardadas y video limpio', 'Con el video de la cámara', 'Cargar video en todos los juegos', 'Formatos con fondo magenta o transparentes (Grande, Mediano, Chico)', 'Grilla de gráficas', 'Más grande o más chico', 'Taller de gráficas', 'En la compu']),
 ('Lo que la cuida', ['Batería', 'Sin señal', 'Reportar un problema', 'Papelera', 'Videos armados', 'Deshacer y rehacer', 'Compartir y recibir', 'Respaldo']),
 ('Mantener los datos', ['Actualizar los planteles', 'Actualizar los tops', 'Actualizar las carreras y los escudos']),
 ('Para programar', ['Pruebas', 'Cómo está armado']),
]
orden = [t for _, ts in GRUPOS for t in ts]
assert sorted(orden) == sorted(sec), f'secciones que no están en GRUPOS, o de más: {set(orden) ^ set(sec)}'
def ancla(t):
    t = unicodedata.normalize('NFD', t.lower()); t = ''.join(c for c in t if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')
usadas = set()
def nueva(pref, t):
    a = f'{pref}-{ancla(t)}'[:60].rstrip('-'); assert a not in usadas, a; usadas.add(a); return a
# Las anclas de adentro: cada juego (los renglones «- **Nombre**» de «Juegos») y cada tema en negrita de «Cómo está armado».
adentro = {}
for titulo, pref in (('Juegos', 'juego'), ('Cómo está armado', 'armado')):
    lista = []
    for k, l in enumerate(sec[titulo]):
        m = re.match(r'^(- )?\*\*([^*]+?)\.?\*\*', l)
        if not m: continue
        a = nueva(pref, m.group(2)); lista.append((m.group(2), a))
        sec[titulo][k] = l[:len(m.group(1) or '')] + f'<a id="{a}"></a>' + l[len(m.group(1) or ''):]
    adentro[titulo] = lista
indice = ['## Índice', '']
for g, ts in GRUPOS:
    indice.append(f'**{g}**'); indice.append('')
    for t in ts:
        a = nueva('sec', t); sec[t][0:1] = [f'<a id="{a}"></a>', '', sec[t][0]]
        linea = f'- [{t}](#{a})'
        if t in adentro: linea += ': ' + ' · '.join(f'[{n}](#{x})' for n, x in adentro[t])
        indice.append(linea)
    indice.append('')
while intro and intro[-1] == '': intro.pop()
partes = intro + [''] + indice
for t in orden:
    b = sec[t]
    while b and b[-1] == '': b.pop()
    partes += b + ['']
nuevo = '\n'.join(partes).rstrip('\n') + '\n'
# Comprobación: sacando el índice y las anclas, quedan exactamente los mismos renglones que antes (en otro orden de secciones).
limpio = lambda t: collections.Counter(l for l in re.sub(r'<a id="[^"]+"></a>', '', t).split('\n') if l.strip())
sin_indice = nuevo.replace('\n'.join(indice), '')
dif = (limpio(s) - limpio(sin_indice)), (limpio(sin_indice) - limpio(s))
assert not dif[0] and not dif[1], dif
print(f'{len(L)} renglones → {len(nuevo.split(chr(10)))}; {len(sec)} secciones en {len(GRUPOS)} grupos; anclas: {len(usadas)} ({len(adentro["Juegos"])} juegos, {len(adentro["Cómo está armado"])} temas)')
print('Ya estaba al día.' if nuevo == original else 'Cambia.' if '## Índice' in original else 'Se ordena por primera vez.')
if '--escribir' in sys.argv: open(ruta, 'w', newline='').write(nuevo)
elif nuevo != original: print('\n'.join(indice)[:1800])
