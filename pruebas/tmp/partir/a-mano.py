# Los dos arreglos a mano de js/categorias.js antes de pasar las preguntas a los motores: colorDe y guardar, escritos como elecciones.
P='/home/claude/pf-cancha/js/categorias.js'; p=open(P,encoding='utf-8',newline='').read()
def c(a,b):
    global p
    assert p.count(a)==1,a[:70]; p=p.replace(a,b)
c("""const colorDe = (k) => {
    if (esGrilla()) return GR.coloresDe({ botones: s.botones })[k] ?? '#888';
    if (esPiramide()) return PI.coloresDe({ tonos: s.tonos })[k] ?? '#888';
    if (esEscala()) {
        const c = ES.coloresDe({ pais: s.pais, tonos: tonosAhora() })[k] ?? '#888';
        return c.toUpperCase() === '#FFFFFF' ? '#BBBBBB' : c;
    }
    const p = placaDe(s.pais);
    const c = (p.botones ?? p.franjas)[k] ?? '#888';
    return c.toUpperCase() === '#FFFFFF' ? '#BBBBBB' : c;
};
""","""// El color de cada botón, para las marcas: el de su formato. Un botón blanco, en gris, que sobre el fondo claro no se vería.
const sinBlanco = (c) => (c.toUpperCase() === '#FFFFFF' ? '#BBBBBB' : c);
const botonesDeLaPlaca = () => {
    const p = placaDe(s.pais);
    return p.botones ?? p.franjas;
};
const colorDe = (k) => (esGrilla() ? GR.coloresDe({ botones: s.botones })[k] ?? '#888'
    : esPiramide() ? PI.coloresDe({ tonos: s.tonos })[k] ?? '#888'
    : esEscala() ? sinBlanco(ES.coloresDe({ pais: s.pais, tonos: tonosAhora() })[k] ?? '#888')
    : sinBlanco(botonesDeLaPlaca()[k] ?? '#888'));
""")
i=p.index("function guardar() {\n    // En la pirámide, los escalones van antes"); j=p.index("// Cuánto dura la presentación con n escudos")
nuevo="""// Lo que se guarda de «Más grande o más chico», «Mejor o peor» y la pirámide: van juntos, cada estilo con lo suyo.
function loDeEscala() {
    let antes = null;
    try {
        antes = JSON.parse(localStorage.getItem(CLAVE_ESCALA) || 'null');
    } catch {
        /* de cero */
    }
    antes = antes && typeof antes === 'object' ? antes : {};
    const suyo = { propio: s.propio, tonos: s.tonos, juego: s.juego, presentacion: s.presentacion, presElegida: s.presElegida };
    return conGraficas()
        ? { ...antes, estilo: s.estilo, [s.estilo]: { ...suyo, titulo: s.titulo ?? '' } }
        : { ...antes, estilo: 'escudos', tipo: s.tipo, carpeta: s.carpeta, pais: s.pais, ...suyo };
}
// Lo de la grilla: cada estilo se acuerda de su título y de sus gráficas.
function loDeGrilla() {
    s.porEstilo = { ...(s.porEstilo ?? {}), [s.estilo]: { titulo: s.titulo, juego: s.juego, ...(s.carpeta ? { carpeta: s.carpeta } : {}) } };
    return { estilo: s.estilo, titulo: s.titulo, botones: s.botones, juego: s.juego, porEstilo: s.porEstilo };
}
function guardar() {
    // En la pirámide, los escalones van antes que los de arriba (cada marca es del que le toca, en orden).
    if (esPiramide()) {
        const esc = (k) => PI.esEscalon({ nombre: nombreDe(k) });
        s.juego = [...s.juego.filter(esc), ...s.juego.filter((k) => !esc(k))];
    }
    try {
        // Dónde se guarda y qué: lo dice cada formato.
        const [clave, datos] = esEscala() ? [CLAVE_ESCALA, loDeEscala()]
            : esGrilla() ? [CLAVE_GRILLA, loDeGrilla()]
            : [CLAVE, { tipo: s.tipo, carpeta: s.carpeta, pais: s.pais, juego: s.juego, presentacion: s.presentacion, presElegida: s.presElegida }];
        localStorage.setItem(clave, JSON.stringify(datos));
    } catch {
        /* sin lugar: se pierde al salir, nada más */
    }
}

"""
p=p[:i]+nuevo+p[j:]
open(P,'w',encoding='utf-8',newline='').write(p)
