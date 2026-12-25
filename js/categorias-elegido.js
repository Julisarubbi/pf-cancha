// Los formatos de categorías: lo elegido en el paso 1 (leerlo del celular y guardarlo), de cada formato.
// Es una parte de js/categorias.js, que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la base (js/categorias-base.js) y
// de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { ESCUDOS_PF } from './escudos-pf.js';
import { PALABRAS, paisesConPlaca } from './placas.js';
import { RENOMBRADOS, T, seg, entraPrimero } from './motor-magenta.js';
import * as PI from './piramide-video.js';
import { CLAVE, TIPOS, s, pantalla } from './categorias-base.js';
import { propioPorDefecto, nombreDe } from './categorias-fotos.js';

// ---------- Lo elegido en el paso 1: leerlo y guardarlo ----------
export function leer(clave = CLAVE) {
    let e = null;
    try {
        e = JSON.parse(localStorage.getItem(clave) || 'null');
    } catch {
        /* queda lo de siempre */
    }
    const carpetas = Object.keys(ESCUDOS_PF);
    const base = { tipo: 'clubes', carpeta: carpetas.includes('Bolivia') ? 'Bolivia' : carpetas[0], pais: 'Bolivia', juego: [], presentacion: [], presElegida: false };
    e = { ...base, ...(e && typeof e === 'object' ? e : {}) };
    if (!ESCUDOS_PF[e.carpeta]) Object.assign(e, { carpeta: base.carpeta, juego: [], presentacion: [], presElegida: false });
    e.presElegida = e.presElegida === true;
    if (e.tipo === 'jugadores') {
        e.juego = Array.isArray(e.juego) ? e.juego.filter((n) => typeof n === 'string' && n.startsWith('lic:')) : [];
        e.presentacion = Array.isArray(e.presentacion) ? e.presentacion.filter((n) => e.juego.indexOf(n) > 0) : [];
        if (!paisesConPlaca().includes(e.pais)) e.pais = 'Argentina';
        return e;
    }
    const hay = new Set(ESCUDOS_PF[e.carpeta]);
    // Los que cambiaron de nombre, con el nombre nuevo.
    const nuevo = (n) => RENOMBRADOS[`${e.carpeta}/${n}`] ?? n;
    e.juego = (Array.isArray(e.juego) ? e.juego : []).map(nuevo);
    e.presentacion = (Array.isArray(e.presentacion) ? e.presentacion : []).map(nuevo);
    e.juego = (Array.isArray(e.juego) ? e.juego : []).filter((n) => hay.has(n));
    e.presentacion = (Array.isArray(e.presentacion) ? e.presentacion : []).filter((n) => e.juego.indexOf(n) > 0);
    if (!paisesConPlaca().includes(e.pais)) e.pais = 'Argentina';
    if (!PALABRAS[e.tipo] || !TIPOS.some(([t]) => t === e.tipo)) e.tipo = 'clubes';
    return e;
}
// «Más grande o más chico» guarda lo suyo aparte, como la grilla: el tipo, la carpeta, la placa, los rivales, el equipo
// del hincha y los colores elegidos a mano (si no, los de la placa).
export const CLAVE_ESCALA = 'pfc:escala';
const HEX = /^#[0-9a-f]{6}$/i;
export function leerEscala(pedido) {
    let guardadoTodo = null;
    try {
        guardadoTodo = JSON.parse(localStorage.getItem(CLAVE_ESCALA) || 'null');
    } catch {
        /* de cero */
    }
    const ESTILOS = ['escudos', 'mejor', 'piramide'];
    const estilo = ESTILOS.includes(pedido) ? pedido : ESTILOS.includes(guardadoTodo?.estilo) ? guardadoTodo.estilo : 'escudos';
    if (estilo !== 'escudos') {
        // «Mejor o peor» y «Pirámide» guardan lo suyo aparte (en `mejor` y en `piramide`), lejos de lo de los escudos.
        const g = guardadoTodo?.[estilo] && typeof guardadoTodo[estilo] === 'object' ? guardadoTodo[estilo] : {};
        const pre = estilo === 'piramide' ? 'piramide:' : 'escala:';
        const lista = (x) => (Array.isArray(x) ? x.filter((n) => typeof n === 'string' && n.startsWith(pre)) : []);
        const t = g.tonos;
        const juego = lista(g.juego);
        return {
            tipo: 'clubes', carpeta: '', pais: '', formato: 'escala', estilo, titulo: typeof g.titulo === 'string' ? g.titulo : '',
            propio: typeof g.propio === 'string' && g.propio.startsWith(pre) ? g.propio : '',
            tonos: estilo === 'piramide'
                ? (t && ['si', 'no', 'base'].some((k) => HEX.test(t[k] ?? '')) ? PI.tonosDe({ tonos: t }) : null)
                : t && HEX.test(t.barra ?? '') && HEX.test(t.circulo ?? '') ? { barra: t.barra, circulo: t.circulo } : null,
            juego, presentacion: lista(g.presentacion).filter((n) => juego.indexOf(n) > 0), presElegida: g.presElegida === true
        };
    }
    const e = leer(CLAVE_ESCALA);
    e.estilo = 'escudos';
    if (e.tipo === 'jugadores') Object.assign(e, { tipo: 'clubes', carpeta: 'Bolivia', juego: [], presentacion: [] });
    let guardado = null;
    try {
        guardado = JSON.parse(localStorage.getItem(CLAVE_ESCALA) || 'null');
    } catch {
        /* de cero */
    }
    const lista = ESCUDOS_PF[e.carpeta] ?? [];
    e.propio = typeof guardado?.propio === 'string' && lista.includes(guardado.propio) ? guardado.propio : propioPorDefecto(e.carpeta, e.pais);
    const t = guardado?.tonos;
    e.tonos = t && HEX.test(t.barra ?? '') && HEX.test(t.circulo ?? '') ? { barra: t.barra, circulo: t.circulo } : null;
    e.juego = e.juego.filter((n) => n !== e.propio);
    e.presentacion = e.presentacion.filter((n) => e.juego.indexOf(n) > 0);
    e.formato = 'escala';
    return e;
}
// La grilla guarda lo suyo aparte (así no se pierde lo elegido en Grande, Mediano, Chico al pasar de uno a otro).
export const CLAVE_GRILLA = 'pfc:grilla';
// Los estilos de la grilla. Cada uno con sus botones, sus palabras y sus gráficas aparte en el celular (`prefijo`):
// las banderas no se mezclan con los escudos ni con los jugadores. Las gráficas de antes de los estilos (todas en
// `grilla:`) quedan en «¿Te hubiese gustado…?».
export const ESTILOS_GRILLA = {
    gustado: {
        nombre: '¿Te hubiese gustado…?',
        botones: 'sino',
        prefijo: 'grilla:',
        palabras: { uno: 'jugador', varios: 'jugadores', cosas: 'gráficas', el: 'el primer jugador' },
        titulo: '¿Te hubiese gustado que juegue en Bolivia?',
        bajada: 'Subí las gráficas de los jugadores o escribí sus nombres, y tocalos en el orden en que se los preguntaste.',
        nota: 'SÍ / NO: el SÍ cambia a la gráfica del SÍ y el NO le pone la X.',
        subir: 'Moreno.png es la de antes y Moreno-si.png la del SÍ (podés subir varias juntas). Si todavía no las tenés, escribí el nombre: se ponen después, en la ronda.'
    },
    pais: {
        nombre: 'El mejor, por país',
        botones: 'respondio',
        prefijo: 'grilla-pais:',
        palabras: { uno: 'país', varios: 'países', cosas: 'banderas', el: 'el primer país' },
        titulo: 'El mejor con el que compartiste cancha, por país',
        bajada: 'Tocá las banderas en el orden en que se las preguntaste.',
        nota: 'RESPONDIÓ / NO SABE: la bandera pasa al jugador que nombró. Si nombra a dos, en el video tocás OTRO JUGADOR.',
        subir: 'Los jugadores van con el nombre del país y «-si»: Brasil-si.png (y Brasil-si2.png si nombra a dos). Si falta una bandera, subila (Brasil.png) o escribí el país. Lo que no tengas se pone después, en la ronda.'
    },
    equipo: {
        nombre: 'El mejor, por equipo',
        botones: 'respondio',
        prefijo: 'grilla-equipo:',
        palabras: { uno: 'equipo', varios: 'equipos', cosas: 'escudos', el: 'el primer equipo' },
        titulo: 'El mejor con el que compartiste cancha, por equipo',
        bajada: 'Elegí la carpeta y tocá los escudos en el orden en que se los preguntaste.',
        nota: 'RESPONDIÓ / NO SABE: el escudo pasa al jugador que nombró. Si nombra a dos, en el video tocás OTRO JUGADOR.',
        subir: 'Los jugadores van con el nombre del equipo y «-si»: Boca-si.png (y Boca-si2.png si nombra a dos). Si falta un escudo, subilo (Boca.png) o escribí el equipo. Lo que no tengas se pone después, en la ronda.'
    }
};
export const estiloGrilla = () => ESTILOS_GRILLA[s?.estilo] ?? ESTILOS_GRILLA.gustado;
// Lo guardado: el estilo de la última vez y, por estilo, su título y sus elegidos (`porEstilo`). Lo de antes de los
// estilos (titulo, botones y juego sueltos) se sigue leyendo: es de «¿Te hubiese gustado…?», o del de país si tenía
// RESPONDIÓ.
export function leerGrilla(pedido) {
    let e = null;
    try {
        e = JSON.parse(localStorage.getItem(CLAVE_GRILLA) || 'null');
    } catch {
        /* de cero */
    }
    e = e && typeof e === 'object' ? e : {};
    const ultimo = ESTILOS_GRILLA[e.estilo] ? e.estilo : e.botones === 'respondio' ? 'pais' : 'gustado';
    const estilo = ESTILOS_GRILLA[pedido] ? pedido : ultimo;
    const viejo = e.estilo ? null : { titulo: e.titulo, juego: e.juego };
    const suyo = (e.porEstilo && typeof e.porEstilo === 'object' ? e.porEstilo[estilo] : null) ?? (estilo === ultimo ? viejo ?? e : null) ?? {};
    const { prefijo: pre, botones } = ESTILOS_GRILLA[estilo];
    const juego = Array.isArray(suyo.juego) ? suyo.juego.filter((n) => typeof n === 'string' && n.startsWith(pre)) : [];
    const porEstilo = e.porEstilo && typeof e.porEstilo === 'object' ? e.porEstilo : {};
    const carpeta = estilo === 'equipo' ? (ESCUDOS_PF[suyo.carpeta] ? suyo.carpeta : ESCUDOS_PF.Argentina ? 'Argentina' : Object.keys(ESCUDOS_PF)[0] ?? '') : '';
    return { tipo: 'grilla', carpeta, pais: '', estilo, porEstilo, titulo: typeof suyo.titulo === 'string' ? suyo.titulo : '', botones, juego, presentacion: [], presElegida: false };
}
// Lo que se guarda de «Más grande o más chico», «Mejor o peor» y la pirámide: van juntos, cada estilo con lo suyo.
export function loDeEscala() {
    let antes = null;
    try {
        antes = JSON.parse(localStorage.getItem(CLAVE_ESCALA) || 'null');
    } catch {
        /* de cero */
    }
    antes = antes && typeof antes === 'object' ? antes : {};
    const suyo = { propio: s.propio, tonos: s.tonos, juego: s.juego, presentacion: s.presentacion, presElegida: s.presElegida };
    return pantalla.M().loQueSeGuardaDeLaBarra(antes, suyo);
}
// Lo de la grilla: cada estilo se acuerda de su título y de sus gráficas.
export function loDeGrilla() {
    s.porEstilo = { ...(s.porEstilo ?? {}), [s.estilo]: { titulo: s.titulo, juego: s.juego, ...(s.carpeta ? { carpeta: s.carpeta } : {}) } };
    return { estilo: s.estilo, titulo: s.titulo, botones: s.botones, juego: s.juego, porEstilo: s.porEstilo };
}
export function guardar() {
    // En la pirámide, los escalones van antes que los de arriba (cada marca es del que le toca, en orden).
    if (pantalla.M().escalonesPrimero) {
        const esc = (k) => PI.esEscalon({ nombre: nombreDe(k) });
        s.juego = [...s.juego.filter(esc), ...s.juego.filter((k) => !esc(k))];
    }
    try {
        // Dónde se guarda y qué: lo dice cada formato.
        const [clave, datos] = pantalla.M().dondeYQueSeGuarda();
        localStorage.setItem(clave, JSON.stringify(datos));
    } catch {
        /* sin lugar: se pierde al salir, nada más */
    }
}

// Cuánto dura la presentación con n escudos (hasta que el primero del juego llega al centro).
const largoPresentacion = (n) => seg(Math.max(0, entraPrimero(n)) + T.mover);
