# Lo que queda del 10, a mano: las reglas que miraban el juego de una ronda (r.juego), en js/categorias.js y js/categorias-cancha.js.
R='/home/claude/pf-cancha/'
P=R+'js/categorias.js'; p=open(P,encoding='utf-8',newline='').read()
def c(a,b):
    global p
    assert p.count(a)==1,a[:80]; p=p.replace(a,b)
# 1. las gráficas de ahora de una ronda: las de más de cada uno las dice su formato
c("        const mas = r.juego === 'grilla' ? Object.fromEntries([2, 3, 4, 5].filter((n) => f[`foto${n}`]).map((n) => [`src${n}`, f[`foto${n}`]])) : {};\n",
  "        const mas = motorDeRonda(r).masGraficas(f);\n")
# 2. lo del paso 1 que le llega a una ronda guardada: lo dice su formato
i=p.index("    if (r.juego === 'categorias') {\n        const e = leer(CLAVE);")
j=p.index("    }\n",p.index("        if (mismosDelPaso1(r, e, porEscudo(e))) Object.assign(cambios, { pais: e.pais, tonos: e.tonos ?? undefined });"))+len("    }\n")
viejo=p[i:j]
esperado="""    if (r.juego === 'categorias') {
        const e = leer(CLAVE);
        if (e.tipo === r.tipo && mismosDelPaso1(r, e, r.tipo === 'jugadores' ? porClave : porEscudo(e))) cambios.pais = e.pais;
    } else if (r.juego === 'grilla') {
        const estilo = Object.keys(ESTILOS_GRILLA).find((k) => r.items.some((it) => it.clave?.startsWith(ESTILOS_GRILLA[k].prefijo)));
        const e = estilo ? leerGrilla(estilo) : null;
        if (e && mismosDelPaso1(r, e, porClave)) cambios.titulo = e.titulo;
    } else if (r.juego === 'piramide') {
        const e = leerEscala('piramide');
        if (mismosDelPaso1(r, e, porClave)) cambios.tonos = e.tonos ? PI.tonosDe({ tonos: e.tonos }) : undefined;
    } else if (r.estilo === 'mejor') {
        const e = leerEscala('mejor');
        const src = (cambios.propio ?? r.propio)?.src;
        if (mismosDelPaso1(r, e, porClave)) cambios.tonos = e.tonos ?? (src ? await tonosDeImagen(src) : null) ?? { barra: '#111111', circulo: '#FFFFFF' };
    } else {
        const e = leerEscala('escudos');
        if (mismosDelPaso1(r, e, porEscudo(e))) Object.assign(cambios, { pais: e.pais, tonos: e.tonos ?? undefined });
    }
"""
assert viejo==esperado, viejo
p=p[:i]+"    await motorDeRonda(r).delPaso1(r, cambios, { porClave, porEscudo });\n"+p[j:]
# 3. los motores: lo de una ronda guardada y lo de la cancha
c("// El motor del formato que está abierto. Es el único lugar que mira cuál es.\n","""// Para una ronda ya guardada (motorDeRonda): las gráficas de más de cada uno y lo que le llega del paso 1 (el título, la placa, los
// colores), si la ronda es de lo mismo que está armado ahí.
Object.assign(MOTOR_CATEGORIAS, {
    masGraficas: () => ({}),
    delPaso1(r, cambios, { porEscudo }) {
        const e = leer(CLAVE);
        if (e.tipo === r.tipo && mismosDelPaso1(r, e, porEscudo(e))) cambios.pais = e.pais;
    }
});
Object.assign(MOTOR_JUGADORES, {
    delPaso1(r, cambios, { porClave }) {
        const e = leer(CLAVE);
        if (e.tipo === r.tipo && mismosDelPaso1(r, e, porClave)) cambios.pais = e.pais;
    }
});
Object.assign(MOTOR_GRILLA, {
    masGraficas: (f) => Object.fromEntries([2, 3, 4, 5].filter((n) => f[`foto${n}`]).map((n) => [`src${n}`, f[`foto${n}`]])),
    delPaso1(r, cambios, { porClave }) {
        const estilo = Object.keys(ESTILOS_GRILLA).find((k) => r.items.some((it) => it.clave?.startsWith(ESTILOS_GRILLA[k].prefijo)));
        const e = estilo ? leerGrilla(estilo) : null;
        if (e && mismosDelPaso1(r, e, porClave)) cambios.titulo = e.titulo;
    }
});
Object.assign(MOTOR_ESCALA, {
    masGraficas: () => ({}),
    delPaso1(r, cambios, { porEscudo }) {
        const e = leerEscala('escudos');
        if (mismosDelPaso1(r, e, porEscudo(e))) Object.assign(cambios, { pais: e.pais, tonos: e.tonos ?? undefined });
    }
});
Object.assign(MOTOR_MEJOR, {
    async delPaso1(r, cambios, { porClave }) {
        const e = leerEscala('mejor');
        const src = (cambios.propio ?? r.propio)?.src;
        if (mismosDelPaso1(r, e, porClave)) cambios.tonos = e.tonos ?? (src ? await tonosDeImagen(src) : null) ?? { barra: '#111111', circulo: '#FFFFFF' };
    }
});
Object.assign(MOTOR_PIRAMIDE, {
    masGraficas: () => ({}),
    delPaso1(r, cambios, { porClave }) {
        const e = leerEscala('piramide');
        if (mismosDelPaso1(r, e, porClave)) cambios.tonos = e.tonos ? PI.tonosDe({ tonos: e.tonos }) : undefined;
    }
});
// En la cancha (js/categorias-cancha.js): lo que la ronda lleva de más, cuáles entran, lo más temprano que puede ir cada respuesta y el
// título de arriba. Lo que un formato no dice es como en Grande, Mediano, Chico (está en la cancha).
MOTOR_GRILLA.enLaCancha = {
    camposDeRonda: (base) => ({ titulo: base.titulo ?? '', botones: base.botones ?? 'sino' }),
    items: (items) => [...items], // la grilla, entera
    minimo: GR.minimoRespuesta,
    titulo: (base) => base.titulo || 'Grilla de gráficas',
    conLugar: false
};
MOTOR_ESCALA.enLaCancha = { titulo: () => 'Más grande o más chico' };
MOTOR_PIRAMIDE.enLaCancha = {
    items: (items, n) => items.filter((it, k) => k < n || PI.esEscalon(it)), // con todos sus escalones (y los de arriba que se tocaron)
    minimo: PI.minimoRespuesta,
    titulo: () => 'Pirámide'
};
// El motor de una ronda ya guardada, por su juego y su estilo.
const motorDeRonda = (r) => (r.juego === 'categorias' ? (r.tipo === 'jugadores' ? MOTOR_JUGADORES : MOTOR_CATEGORIAS)
    : r.juego === 'grilla' ? MOTOR_GRILLA
    : r.juego === 'piramide' ? MOTOR_PIRAMIDE
    : r.estilo === 'mejor' ? MOTOR_MEJOR : MOTOR_ESCALA);
// El motor del formato que está abierto. Con motorDeRonda, son los dos únicos lugares que miran cuál es.
""")
c("        juego: M().nombreDeJuego,\n        tipo: s.tipo,\n        pais: s.pais,\n        titulo: M().tituloDeRonda(),\n        colores: M().coloresDeRonda(),",
  "        juego: M().nombreDeJuego,\n        enLaCancha: M().enLaCancha, // lo que cambia en la cancha, de su formato\n        tipo: s.tipo,\n        pais: s.pais,\n        titulo: M().tituloDeRonda(),\n        colores: M().coloresDeRonda(),")
c("ahora le\n// pide al motor del formato abierto","ahora le\n// pide al motor del formato abierto")
p=p.replace("(88 preguntas)","(85 preguntas)")
open(P,'w',encoding='utf-8',newline='').write(p)

Q=R+'js/categorias-cancha.js'; q=open(Q,encoding='utf-8',newline='').read()
def d(a,b):
    global q
    assert q.count(a)==1,a[:80]; q=q.replace(a,b)
d("import { minimoRespuesta as minimoGrilla } from './grilla-video.js';\nimport * as PI from './piramide-video.js';\n","")
d("        ...(base.juego === 'grilla' ? { titulo: base.titulo ?? '', botones: base.botones ?? 'sino' } : {}),\n","        ...deLaCancha(base).camposDeRonda(base), // lo que la ronda lleva de más, de su formato (en la grilla, el título y los botones)\n")
d("        // La grilla, entera; la pirámide, con todos sus escalones (y los de arriba que se tocaron).\n        items: base.juego === 'grilla' ? [...base.items] : base.juego === 'piramide' ? base.items.filter((it, k) => k < cats.length || PI.esEscalon(it)) : base.items.slice(0, cats.length),\n",
  "        items: deLaCancha(base).items(base.items, cats.length),\n")
d("(r.juego === 'grilla' ? minimoGrilla : r.juego === 'piramide' ? PI.minimoRespuesta : minimoRespuesta)(r, k)","deLaCancha(base).minimo(r, k)")
d("<p>${esc(base.juego === 'grilla' ? base.titulo || 'Grilla de gráficas' : base.juego === 'escala' ? 'Más grande o más chico' : base.juego === 'piramide' ? 'Pirámide' : palabras.map((p) => p.charAt(0) + p.slice(1).toLowerCase()).join(', '))}<small>EN LA CANCHA${base.juego === 'grilla' ? '' : ` · ${esc(base.lugar)}`}</small></p>",
  "<p>${esc(deLaCancha(base).titulo(base, palabras))}<small>EN LA CANCHA${deLaCancha(base).conLugar ? ` · ${esc(base.lugar)}` : ''}</small></p>")
d("""// Las respuestas, en segundos desde 6 s antes de arrancar.""","""// Lo que cambia de un formato a otro en la cancha lo trae `base.enLaCancha`, del motor de su formato (js/categorias.js; hasta el
// 25/12/2026 estaba escrito acá con el nombre de cada juego). Lo que un formato no dice es esto, lo de Grande, Mediano, Chico.
const DE_SIEMPRE = {
    camposDeRonda: () => ({}), // lo que la ronda lleva de más
    items: (items, n) => items.slice(0, n), // los que entran en la ronda: los que se llegaron a contestar
    minimo: minimoRespuesta, // lo más temprano que puede ir cada respuesta
    titulo: (base, palabras) => palabras.map((p) => p.charAt(0) + p.slice(1).toLowerCase()).join(', '), // el de arriba
    conLugar: true // arriba dice de dónde es
};
const deLaCancha = (base) => ({ ...DE_SIEMPRE, ...(base.enLaCancha ?? {}) });

// Las respuestas, en segundos desde 6 s antes de arrancar.""")
open(Q,'w',encoding='utf-8',newline='').write(q)
