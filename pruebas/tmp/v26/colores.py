# Les pone nombre a los colores repetidos de css/app.css (PF, 28/12/2026: «ponerle nombre a los colores»).
# Cada color escrito a mano que se usa 3 veces o más (o que es igual a uno que ya tenía nombre) pasa a ser var(--nombre),
# definido una sola vez en :root. A la vista queda idéntico: el valor es el mismo.   python3 colores.py <css> [--escribir]
import re, sys, collections
ruta = sys.argv[1]; s = open(ruta, newline='').read()
YA = {'#0a0f0c': '--fondo', '#111a14': '--panel', '#2a3d30': '--borde', '#ffffff': '--blanco', '#bacbb8': '--suave', '#8fa596': '--apagado', '#19e065': '--queda', '#ff4757': '--va'}
NUEVOS = [  # (color, nombre, para qué)
    ('#ffffff', '--blanco', 'blanco puro (lo que no es el texto de siempre)'),
    ('#000000', '--negro-puro', 'negro puro: el fondo de un video'),
    ('#0b0b0b', '--negro', 'el casi negro de las placas y las gráficas'),
    ('#0d1410', '--hundido', 'el fondo de un campo o una caja, más oscuro que el panel'),
    ('#17231b', '--relieve', 'el fondo de un chip o de algo apoyado sobre el panel'),
    ('#18261d', '--relieve-2', 'eso mismo, con el mouse arriba'),
    ('#1b2a21', '--relieve-3', 'un botón gris sobre el fondo'),
    ('#13241a', '--queda-fondo', 'el fondo de lo elegido o lo que está bien'),
    ('#14301f', '--queda-fondo-2', 'eso mismo, más marcado (una solapa elegida)'),
    ('#5cf09a', '--queda-claro', 'verde claro, para letra sobre fondo oscuro'),
    ('#415f4b', '--borde-claro', 'un borde que se tiene que notar más (una tilde, un turno)'),
    ('#ff7b86', '--va-claro', 'rojo claro, para letra sobre fondo oscuro'),
    ('#75aadb', '--celeste', 'el celeste de lo que está en foco o elegido con el mouse'),
    ('#b9d6f2', '--celeste-claro', 'celeste claro, para letra'),
    ('#ffd34d', '--amarillo', 'el amarillo de los avisos y de lo que espera'),
    ('#ffd23f', '--amarillo-va', 'el amarillo de «va» en el 11 y de comprobar'),
    ('#ffc46b', '--naranja', 'naranja claro: falta algo'),
    ('#b794f6', '--violeta', 'el violeta del cartel LED'),
    ('#f4f7f5', '--casi-blanco', 'un blanco apenas verdoso: lo marcado, una pestaña elegida'),
    ('#d9d9d9', '--gris-claro', 'el gris claro del fondo de una gráfica sin imagen'),
]
nombre = {**YA, **{c: n for c, n, _ in NUEVOS}}
largo = lambda h: '#' + ''.join(c * 2 for c in h[1:]) if len(h) == 4 else h
# Las reglas, sin tocar los comentarios, la definición de las variables ni nada adentro de url(…).
def cambiar_declaracion(d):
    if 'url(' in d: return d, 0
    prop = d.split(':', 1)[0].strip()
    if prop in YA.values() or prop == '--texto': return d, 0   # las que ya tenían nombre se quedan con su valor escrito (--texto: #ffffff)
    n = 0
    def r(m):
        nonlocal n
        h = largo(m.group(0).lower())
        if h not in nombre or prop == nombre[h]: return m.group(0)   # (--fondo: #0a0f0c se queda como está)
        n += 1; return f'var({nombre[h]})'
    return re.sub(r'#[0-9a-fA-F]{6}(?![0-9a-fA-F])|#[0-9a-fA-F]{3}(?![0-9a-fA-F])', r, d), n
partes = re.split(r'(/\*.*?\*/)', s, flags=re.S); total = 0; por = collections.Counter()
for i in range(0, len(partes), 2):
    def bloque(m):
        global total
        ds = m.group(2).split(';'); out = []
        for d in ds:
            antes = d; d2, n = cambiar_declaracion(d); total += n
            if n:
                for h in re.findall(r'var\((--[a-z0-9-]+)\)', d2): pass
            out.append(d2)
        return m.group(1) + '{' + ';'.join(out) + '}'
    partes[i] = re.sub(r'([^{}]*)\{([^{}]*)\}', bloque, partes[i])
s2 = ''.join(partes)
# Las variables nuevas, en :root, después de las que ya estaban.
a = "    --va: #ff4757;\n}"
assert s2.count(a) == 1
usados = [x for x in NUEVOS if f'var({x[1]})' in s2]
s2 = s2.replace(a, "    --va: #ff4757;\n    /* Los colores que se repiten (28/12/2026): cada uno, una sola vez. Los que se usan en un solo lugar siguen escritos ahí. */\n" + ''.join(f"    {n}: {c}; /* {q} */\n" for c, n, q in usados) + "}")
print('reemplazos', total, '· variables nuevas', len(usados))
quedan = collections.Counter(largo(h.lower()) for h in re.findall(r'#[0-9a-fA-F]{6}(?![0-9a-fA-F])|#[0-9a-fA-F]{3}(?![0-9a-fA-F])', re.sub(r'/\*.*?\*/', '', s2, flags=re.S)))
print('colores escritos a mano que quedan:', len(quedan), '· con 3 usos o más:', [(k, v) for k, v in quedan.items() if v >= 3])
if '--escribir' in sys.argv: open(ruta, 'w', newline='').write(s2)
