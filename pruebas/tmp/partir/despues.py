# Después de la herramienta: quien elige el motor, con los seis, y las preguntas que ya nadie usa.
P='/home/claude/pf-cancha/js/categorias.js'; p=open(P,encoding='utf-8',newline='').read()
a="const M = () => (esGrilla() ? MOTOR_GRILLA : esPiramide() ? MOTOR_PIRAMIDE : esEscala() ? MOTOR_ESCALA : MOTOR_CATEGORIAS);\n"
assert p.count(a)==1
p=p.replace(a,"const M = () => (esGrilla() ? MOTOR_GRILLA : esPiramide() ? MOTOR_PIRAMIDE : esMejor() ? MOTOR_MEJOR : esEscala() ? MOTOR_ESCALA : esJugadores() ? MOTOR_JUGADORES : MOTOR_CATEGORIAS);\n")
for a in ["const conGraficas = () => esMejor() || esPiramide();\n","const conFotos = () => esJugadores() || esGrilla() || conGraficas();\n"]:
    assert p.count(a)==1; p=p.replace(a,"")
open(P,'w',encoding='utf-8',newline='').write(p)
