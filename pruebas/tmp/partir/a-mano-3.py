# Títulos de sección nuevos en js/categorias.js, para partirlo por ahí (son comentarios: no cambian nada).
P='/home/claude/pf-cancha/js/categorias.js'; p=open(P,encoding='utf-8',newline='').read()
def antes(a,titulo):
    global p
    assert p.count(a)==1,a[:70]; p=p.replace(a,f"// ---------- {titulo} ----------\n"+a)
antes("function leer(clave = CLAVE) {\n","Lo elegido en el paso 1: leerlo y guardarlo")
antes("let s = null; // lo elegido (paso 1)\n","La pantalla: lo que está abierto")
antes("function bloquesPaso1({ P, placa, tipos, listo, fino }) {\n","Paso 1: lo que se ve y lo que se toca")
antes("// UN FORMATO ES UN FORMATO. Esta pantalla la comparten","Los motores: lo que cambia de un formato a otro")
antes("function pintarMarcas() {\n","Las marcas del video y lo que se toca")
open(P,'w',encoding='utf-8',newline='').write(p)
