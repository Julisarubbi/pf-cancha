# Lo que es solo de la grilla y solo de la pirámide sale de las pantallas compartidas a js/categorias-grilla.js y js/categorias-piramide.js.
import re
R='/home/claude/pf-cancha/js/'
def lee(f): return open(R+f,encoding='utf-8',newline='').read()
def graba(f,t): open(R+f,'w',encoding='utf-8',newline='').write(t)
def uno(t,a):
    assert t.count(a)==1,(t.count(a),a[:90]); return t
def cambia(t,a,b): uno(t,a); return t.replace(a,b)
def saca(t,ini,fin):
    uno(t,ini); i=t.index(ini); j=t.index(fin,i)+len(fin); return t[:i]+t[j:], t[i:j]
def aPantalla(x):
    for a in ['M()','ronda()','pintarMarcas()','ahora()']:
        x=re.sub(r'(?<![\w.])'+re.escape(a),'pantalla.'+a,x)
    return x

m=lee('categorias-marcas.js'); pv=lee('categorias-pantalla-video.js'); p1=lee('categorias-paso1.js'); el=lee('categorias-elegido.js'); fo=lee('categorias-fotos.js'); mo=lee('categorias-motores.js')

# ---- de marcas: las funciones de la pirámide y la de la grilla
m,arriba=saca(m,"// La pirámide: los de arriba, en el orden en que van","async function cambiarArriba(n, archivo) {")
arriba=arriba[:-len("async function cambiarArriba(n, archivo) {")]
m,cambiarArr=saca(m,"\nfunction marcar(cat) {","\nfunction marcar(cat) {")  # ancla
i=m.index("    try {\n        const foto = await achicarFoto(archivo, true);")
j=m.index("\n}\n",i)+3
cuerpoCambiar=m[i:j]; m=m[:i]+m[j:]
m=m.rstrip('\n') if False else m
# quedó el final de la función anterior y una línea en blanco: se pone de nuevo el ancla
assert "\n\n\n" not in cuerpoCambiar
cambiarArr="// Le cambia la gráfica (y el nombre, el del archivo nuevo) a uno de arriba: la marca queda como estaba.\nasync function cambiarArriba(n, archivo) {\n"+cuerpoCambiar
assert arriba.rstrip().endswith("// Le cambia la gráfica (y el nombre, el del archivo nuevo) a uno de arriba: la marca queda como estaba."),arriba[-200:]
arriba=arriba[:arriba.rindex("// Le cambia la gráfica")]
m=m.replace("    pintarMarcas();\n}\n\n\n","    pintarMarcas();\n}\n\n",1) if "    pintarMarcas();\n}\n\n\n" in m else m
# vuelve el ancla de marcar
assert "function marcar(cat)" not in m
k=m.index("    const r = ronda();\n    const k = v.marcas.length;\n    if (k >= r.items.length) return;")
m=m[:k]+"function marcar(cat) {\n"+m[k:]
a="""// SE ACHICA (P), en la pirámide: el jugador grande de la presentación se achica y va a su lugar en este momento (antes
// de la primera respuesta). Tocándolo de nuevo, se corre.
function achicaAhora() {
    if (!M().achica) return;
    const [min, max] = PI.limitesAchica(ronda());
    v.achica = Math.round(Math.max(min, Math.min(max, ahora())) * 60) / 60;
    pintarMarcas();
}

"""
uno(m,a); m=m.replace(a,""); achica=a.replace("    if (!M().achica) return;\n","").rstrip('\n')+"\n"
m,otro=saca(m,"// OTRO JUGADOR (O): el último que contestó nombró a uno más","    pintarMarcas();\n}\n\n")
# pintarMarcas: lo suyo de cada formato
m=cambia(m,"""    pintarArriba();
    const notaAchica = document.getElementById('cat-achica-nota');
    if (notaAchica) notaAchica.textContent = Number.isFinite(v.achica)
        ? `El jugador arranca grande y se achica en ${tcCorto(v.achica)}. Tocalo de nuevo para correrlo; «Deshacer» lo saca.`
        : 'Tocalo cuando dice «top 100»: el jugador arranca grande al lado de la pirámide y ahí se achica a su lugar. Si no lo tocás, arranca chico.';
""","    M().pintarLoSuyo(); // lo que solo tiene su formato (en la pirámide, los de arriba y la nota de SE ACHICA)\n")
m=cambia(m,"""    if (!k && Number.isFinite(v.achica)) {
        delete v.achica;
        return pintarMarcas();
    }
""","    if (M().deshacerPrimero()) return pintarMarcas(); // lo que su formato deshace antes que nada (en la pirámide, SE ACHICA)\n")
m=cambia(m,"    else if (k && Number.isFinite(v.marcas[k - 1].otro)) delete v.marcas[k - 1][[...GR.OTROS].reverse().find((q) => Number.isFinite(v.marcas[k - 1][q]))];\n",
           "    else if (k && M().deshacerEnLaUltima(v.marcas[k - 1])) void 0; // lo de más de la última respuesta (en la grilla, el último jugador que sumó)\n")
m=cambia(m,"""    else if (accion === 'achica') achicaAhora();
    else if (e.target.closest('[data-sacar-arriba]')) sacarArriba(e.target.closest('[data-sacar-arriba]').dataset.sacarArriba);
""","    else if (M().accionPropia(accion, e)) void 0; // un botón que solo tiene su formato\n")
i=m.index("    else if (e.target.closest('[data-mover-arriba]')) {"); j=m.index("    }\n",i)+6
assert "moverArriba(n, Number(paso));" in m[i:j]; m=m[:i]+m[j:]
m=cambia(m,"    else if (accion === 'otro') otroAhora();\n","")
m=cambia(m,"""    } else if ((e.key === 'p' || e.key === 'P') && M().achica) {
        e.preventDefault();
        achicaAhora();
""","""    } else if (M().teclaPropia(e.key)) { // una tecla que solo tiene su formato (P en la pirámide, O en la grilla)
        e.preventDefault();
""")
m=cambia(m,"""    } else if ((e.key === 'o' || e.key === 'O') && M().limitesOtro) {
        e.preventDefault();
        otroAhora();
""","")
m=cambia(m,"Object.assign(pantalla, { pintarMarcas, cambiarArriba, ","Object.assign(pantalla, { pintarMarcas, ")

# ---- pantalla-video
i=pv.index("${M().achica ? `\n"); j=pv.index("` : `\n",i)
secciones=pv[i+len("${M().achica ? `"):j]
pv=pv[:i]+"${M().htmlSecciones ? M().htmlSecciones(palabras, colorDe) : `\n"+pv[j+len("` : `\n"):]
mm=re.search(r"        \$\{M\(\)\.limitesOtro \? ('<button class=\"ronda-chico cat-aparece\" data-accion=\"otro\".*?') : ''\}\n",pv); assert mm
botonOtro=mm.group(1); pv=pv.replace(mm.group(0),"        ${M().htmlBotonesDeMas()}\n")
pv=cambia(pv,"<h2><span>${M().achica ? 4 : 3}</span>Guardá y armá el video</h2>","<h2><span>${M().pasoDeGuardar}</span>Guardá y armá el video</h2>")
pv=cambia(pv,"    if (M().limitesOtro) v.marcas.forEach((a, k) => GR.otrosDe(r, a).forEach((t, j) => lista.push({ que: `o${k}.${j}`, t, color: '#FFFFFF', texto: `${['otro', 'tercero', 'cuarto'][j]} de ${r.items[a.i]?.nombre ?? ''}`, sola: true, abajo: true })));\n",
              "    lista.push(...M().marcasDeMas(r)); // las que solo tiene su formato (en la grilla, los jugadores de más)\n")
pv=cambia(pv,"""    } else if (String(que).startsWith('o')) {
        const [k, j] = String(que).slice(1).split('.').map(Number);
        const [min, max] = M().limitesOtro(r, k, j);
        v.marcas[k][GR.OTROS[j]] = redondo(Math.max(min, Math.min(max, t)));
    } else if""","""    } else if (M().moverMarcaDeMas(r, que, t)) {
        /* era una de las que solo tiene su formato */
    } else if""")
i=pv.index("    document.getElementById('cat-arriba')?.addEventListener('change', (e) => {"); j=pv.index("    manejarLejos(document.getElementById('cat-lejos'));")
enchufe=pv[i:j]; pv=pv[:i]+"    M().enchufarLoSuyo(); // los controles que solo tiene su formato\n"+pv[j:]
pv=cambia(pv,"Object.assign(pantalla, { empezarVideo });","Object.assign(pantalla, { empezarVideo, ahora });")

# ---- paso1
a="""    for (const cual of ['si', 'no', 'base']) {
        const campo = document.getElementById(`cat-pira-${cual}`);
        if (campo) campo.onchange = (e) => {
            s.tonos = { ...PI.tonosDe({ tonos: s.tonos }), [cual]: e.target.value.toUpperCase() };
            repintar();
        };
    }
"""
b="""    for (const cual of ['barra', 'circulo']) {
        const campo = document.getElementById(`cat-tono-${cual}`);
        if (campo) campo.onchange = (e) => {
            const t = ES.tonosDe({ pais: s.pais, tonos: tonosAhora() });
            t[cual] = e.target.value.toUpperCase();
            s.tonos = t;
            repintar();
        };
    }
"""
uno(p1,a+b); p1=p1.replace(a+b,"    M().enchufarColores(repintar); // los colores que elige su formato\n")
i=p1.index("    if (estilo && ESTILOS_GRILLA[estilo]) {\n"); FIN="        return;\n    } else if (escudo) {\n"; j=p1.index(FIN,i)+len(FIN)
estiloG=p1[i:j-len(FIN)]+"        return;\n    }\n"; p1=p1[:i]+"    if (estilo && M().cambiarEstilo(estilo, repintar)) return; // los estilos que tiene su formato\n    if (escudo) {\n"+p1[j:]
p1=cambia(p1,".map((a, k) => (k === 0 && M().achica && Number.isFinite(v?.achica) ? { ...a, achica: v.achica } : a)),",".map((a, k) => (k === 0 ? M().enLaPrimera(a) : a)),")
p1=cambia(p1,"        ...(M().achica && Number.isFinite(v?.achica) ? { achica: v.achica } : {})\n","        ...M().deMasEnRonda() // lo que su formato le suma a la ronda\n")
p1=cambia(p1,"Object.assign(pantalla, { figura, losRivales, repintar });","Object.assign(pantalla, { figura, losRivales, repintar, ronda });")

# ---- elegido y fotos
el=cambia(el,"""    // En la pirámide, los escalones van antes que los de arriba (cada marca es del que le toca, en orden).
    if (pantalla.M().escalonesPrimero) {
        const esc = (k) => PI.esEscalon({ nombre: nombreDe(k) });
        s.juego = [...s.juego.filter(esc), ...s.juego.filter((k) => !esc(k))];
    }
""","    s.juego = pantalla.M().ordenar(s.juego); // el orden que pide su formato\n")
fo=cambia(fo,"const esTercera = (base) => pantalla.M().variasGraficas && s.botones === 'respondio' && TERCERA.test(base);","const esTercera = (base) => pantalla.M().conTerceras() && TERCERA.test(base);")

# ---- los archivos nuevos
pie="""
// Es una parte de js/categorias.js. Importa de la base (js/categorias-base.js) y de las partes de más abajo; lo que necesita de más arriba
// lo pide por `pantalla`, el registro de la base. Las pantallas no la nombran: llegan acá por el motor (M().pintarLoSuyo(), M().teclaPropia(…))."""
estiloCuerpo=estiloG.split("\n",1)[1]
estiloCuerpo=estiloCuerpo.replace("        if (estilo === s.estilo) return;\n","        if (estilo === s.estilo) return true;\n")
assert estiloCuerpo.endswith("        return;\n    }\n"); estiloCuerpo=estiloCuerpo[:-len("        return;\n    }\n")]+"        return true;\n"
grilla=f"""// La grilla de gráficas: lo que solo ella tiene en las pantallas de los formatos de categorías (PF, 25/12/2026: «sacar de la pantalla
// compartida lo que es solo de la grilla y de la pirámide»): OTRO JUGADOR (los jugadores de más de una respuesta) y sus estilos.{pie}

import * as GR from './grilla-video.js';
import {{ s, v, fotos, ponerElegido, pantalla }} from './categorias-base.js';
import {{ cargarFotos, completarConCatalogo }} from './categorias-fotos.js';
import {{ guardar, ESTILOS_GRILLA, leerGrilla }} from './categorias-elegido.js';

{aPantalla(otro).rstrip()}

// Lo que el motor de la grilla suma a lo común (js/categorias-motores.js). `this` es el motor: limitesOtro existe solo con RESPONDIÓ / NO SABE.
export const LO_DE_LA_GRILLA = {{
    htmlBotonesDeMas() {{
        return this.limitesOtro ? {botonOtro} : '';
    }},
    // En la línea de tiempo: cuándo aparece cada jugador de más (punteada blanca).
    marcasDeMas(r) {{
        return this.limitesOtro ? v.marcas.flatMap((a, k) => GR.otrosDe(r, a).map((t, j) => ({{ que: `o${{k}}.${{j}}`, t, color: '#FFFFFF', texto: `${{['otro', 'tercero', 'cuarto'][j]}} de ${{r.items[a.i]?.nombre ?? ''}}`, sola: true, abajo: true }}))) : [];
    }},
    moverMarcaDeMas(r, que, t) {{
        if (!String(que).startsWith('o')) return false;
        const [k, j] = String(que).slice(1).split('.').map(Number);
        const [min, max] = this.limitesOtro(r, k, j);
        v.marcas[k][GR.OTROS[j]] = Math.round(Math.max(min, Math.min(max, t)) * 60) / 60;
        return true;
    }},
    teclaPropia(tecla) {{
        if ((tecla !== 'o' && tecla !== 'O') || !this.limitesOtro) return false;
        otroAhora();
        return true;
    }},
    accionPropia(accion) {{
        if (accion !== 'otro') return false;
        otroAhora();
        return true;
    }},
    // Deshacer: el último jugador de más que sumó la última respuesta.
    deshacerEnLaUltima(a) {{
        if (!Number.isFinite(a.otro)) return false;
        delete a[[...GR.OTROS].reverse().find((q) => Number.isFinite(a[q]))];
        return true;
    }},
    // Con RESPONDIÓ / NO SABE, las gráficas «-si2», «-si3»… son de los jugadores de más.
    conTerceras() {{
        return this.variasGraficas && s.botones === 'respondio';
    }},
    // Otro estilo: sus botones, su título, sus elegidos y sus gráficas.
    cambiarEstilo(estilo, repintar) {{
        if (!ESTILOS_GRILLA[estilo]) return false;
{estiloCuerpo.replace("        // Otro estilo: sus botones, su título, sus elegidos y sus gráficas.\n","")}    }}
}};
"""
def sangra(x,n=4): return "".join((" "*n+l if l.strip() else l) for l in x.splitlines(True))
enchufe2=aPantalla(enchufe).replace("pantalla.cambiarArriba(n, archivo);","cambiarArriba(n, archivo);")
piramide=f"""// La pirámide: lo que solo ella tiene en las pantallas de los formatos de categorías (PF, 25/12/2026: «sacar de la pantalla compartida lo
// que es solo de la grilla y de la pirámide»): SE ACHICA, los de arriba (sumarlos, moverlos, cambiarles la gráfica, sacarlos), sus tres
// secciones en la pantalla del video y los colores de los escalones.{pie}

import * as PI from './piramide-video.js';
import {{ guardarFoto }} from './rondas.js';
import {{ s, v, esc, tcCorto, fotos, pantalla }} from './categorias-base.js';
import {{ src, nombreDe, cargarFotos, achicarFoto, subirFotos }} from './categorias-fotos.js';
import {{ guardar }} from './categorias-elegido.js';

{aPantalla(arriba).rstrip()}
{aPantalla(cambiarArr).rstrip()}
{aPantalla(achica).rstrip()}

// Lo que el motor de la pirámide suma a lo común (js/categorias-motores.js).
export const LO_DE_LA_PIRAMIDE = {{
    pasoDeGuardar: 4, // tiene una sección más antes de guardar
    // Sus tres secciones en la pantalla del video: la presentación (SE ACHICA), las respuestas y los de arriba.
    htmlSecciones: (palabras, colorDe) => `{secciones}`,
    enchufarLoSuyo() {{
{sangra(enchufe2).rstrip()}
    }},
    enchufarColores(repintar) {{
{sangra(a).rstrip()}
    }},
    pintarLoSuyo() {{
        pintarArriba();
        const notaAchica = document.getElementById('cat-achica-nota');
        if (notaAchica) notaAchica.textContent = Number.isFinite(v.achica)
            ? `El jugador arranca grande y se achica en ${{tcCorto(v.achica)}}. Tocalo de nuevo para correrlo; «Deshacer» lo saca.`
            : 'Tocalo cuando dice «top 100»: el jugador arranca grande al lado de la pirámide y ahí se achica a su lugar. Si no lo tocás, arranca chico.';
    }},
    teclaPropia(tecla) {{
        if (tecla !== 'p' && tecla !== 'P') return false;
        achicaAhora();
        return true;
    }},
    accionPropia(accion, e) {{
        const sacar = e.target.closest('[data-sacar-arriba]'), mover = e.target.closest('[data-mover-arriba]');
        if (accion === 'achica') achicaAhora();
        else if (sacar) sacarArriba(sacar.dataset.sacarArriba);
        else if (mover) {{
            const [n, paso] = mover.dataset.moverArriba.split('|');
            moverArriba(n, Number(paso));
        }} else return false;
        return true;
    }},
    // Deshacer, antes que nada: SE ACHICA, si todavía no hay respuestas.
    deshacerPrimero() {{
        if (v.marcas.length || !Number.isFinite(v.achica)) return false;
        delete v.achica;
        return true;
    }},
    // En la ronda: cuándo se achica, y también en su primera respuesta.
    enLaPrimera: (a) => (Number.isFinite(v?.achica) ? {{ ...a, achica: v.achica }} : a),
    deMasEnRonda: () => (Number.isFinite(v?.achica) ? {{ achica: v.achica }} : {{}}),
    // Los escalones van antes que los de arriba (cada marca es del que le toca, en orden).
    ordenar(juego) {{
        const esc = (k) => PI.esEscalon({{ nombre: nombreDe(k) }});
        return [...juego.filter(esc), ...juego.filter((k) => !esc(k))];
    }}
}};
"""
graba('categorias-grilla.js',grilla); graba('categorias-piramide.js',piramide)

# ---- los motores: lo común y lo de cada uno
ancla="// El motor del formato que está abierto. Con motorDeRonda, son los dos únicos lugares que miran cuál es.\n"
uno(mo,ancla)
mo=mo.replace(ancla,"""// Lo que solo tiene un formato en las pantallas (un botón, una tecla, una sección, una marca de más): las pantallas lo piden siempre, y
// el que no tiene nada propio contesta esto. Lo de la grilla está en js/categorias-grilla.js y lo de la pirámide, en js/categorias-piramide.js.
const NADA_PROPIO = {
    htmlSecciones: null, // (palabras, colorDe) → sus secciones en la pantalla del video, si no son las de siempre
    htmlBotonesDeMas: () => '', // los botones de más al marcar
    pasoDeGuardar: 3, // el número del paso «Guardá y armá el video»
    marcasDeMas: () => [], // (r) → sus marcas de más en la línea de tiempo
    moverMarcaDeMas: () => false, // (r, que, t) → si movió una de esas
    enchufarLoSuyo: () => {}, // los controles propios de la pantalla del video
    enchufarColores: () => {}, // (repintar) los colores propios del paso 1
    pintarLoSuyo: () => {}, // lo propio, cada vez que se pintan las marcas
    teclaPropia: () => false, // (tecla) → si era suya
    accionPropia: () => false, // (accion, e) → si el toque era de un botón suyo
    deshacerPrimero: () => false, // lo que deshace antes que nada
    deshacerEnLaUltima: () => false, // (a) → si deshizo algo de más de la última respuesta
    enLaPrimera: (a) => a, // lo que le suma a la primera respuesta de la ronda
    deMasEnRonda: () => ({}), // lo que le suma a la ronda
    ordenar: (juego) => juego, // el orden de los elegidos al guardar
    conTerceras: () => false, // si hay gráficas de jugadores de más
    cambiarEstilo: () => false // (estilo, repintar) → si era un estilo suyo y lo cambió
};
Object.assign(MOTOR_CATEGORIAS, NADA_PROPIO);
Object.assign(MOTOR_GRILLA, NADA_PROPIO, LO_DE_LA_GRILLA);
Object.assign(MOTOR_ESCALA, NADA_PROPIO, {
    // Los colores de la barra, a mano.
    enchufarColores(repintar) {
"""+"".join(("    "+l if l.strip() else l) for l in b.splitlines(True))+"""    }
});
Object.assign(MOTOR_PIRAMIDE, NADA_PROPIO, LO_DE_LA_PIRAMIDE);
"""+ancla)
mo=cambia(mo,"import * as PI from './piramide-video.js';\n","import * as PI from './piramide-video.js';\nimport { LO_DE_LA_GRILLA } from './categorias-grilla.js';\nimport { LO_DE_LA_PIRAMIDE } from './categorias-piramide.js';\n")
for f,t in [('categorias-marcas.js',m),('categorias-pantalla-video.js',pv),('categorias-paso1.js',p1),('categorias-elegido.js',el),('categorias-fotos.js',fo),('categorias-motores.js',mo)]: graba(f,t)
print('ok')
