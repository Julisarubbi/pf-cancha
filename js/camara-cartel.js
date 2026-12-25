// La pantalla de cortes: el cartel LED y los nombres.
// Es una parte de la pantalla de cortes (js/camara-pantalla.js), que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la
// base (js/camara-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { cambiarRonda } from './rondas.js';
import { duracionDeRonda } from './rondas-pantalla.js';
import * as CO from './camara-cortes.js';
import { s, pista, rondaCortada, suLed, pistaLed, comienzo, minutos, ledEnPista, coma, enElGancho, cursor, listaLed, losNombres, anotar, irAPista, entre, pantalla } from './camara-base.js';
import { conDedo, mostrar } from './camara-elegir.js';
import { dibujarOnda, dondeVa, verdeEn, respuestasEnPista } from './camara-grafica.js';

// ---------- El cartel LED ----------
// (PF, 23/12/2026: «que yo desde acá, desde el editor, pueda ajustar también el tema del cartel LED».) En los juegos que lo tienen
// (`carteles`, con las cuentas de su motor). Acá se ve y se toca en el tiempo del terminado: dura lo que dice, con o sin cortes. En
// la ronda queda como siempre, { desde, hasta } en sus segundos, así en Rondas es el mismo.
const DURA_LED = 5; // lo que le pone PF
// Guarda la lista, que viene en el tiempo del terminado. `de`: cómo estaba. El que no cambió de momento conserva el suyo, aunque
// caiga en algo borrado: si después se recupera ese pedazo, sigue en su lugar.
function ponerLed(lista, de = s.ronda.carteles) {
    const C = suLed(), r = s.ronda, { pasar } = rondaCortada(), { aU, desde: u0, D } = pistaLed(), L = pista(), p = comienzo(), z = L.at(-1);
    const enLaRonda = (t) => {
        const u = aU(t);
        return (u < u0 ? p.desde + u - u0 : u > D ? z.hasta + u - D : CO.dePista(L, u).t) - s.corre;
    };
    r.carteles = C.limpiar(lista.map((x) => {
        const desde = (de ?? []).find((o) => Math.abs(pasar(o.desde) - x.desde) < 0.011)?.desde ?? Math.max(0, enLaRonda(x.desde));
        return { ...x, desde, hasta: Number.isFinite(x.hasta) ? desde + x.hasta - x.desde : null };
    }));
    s.fin = duracionDeRonda(r);
    s.sinDibujar = true;
}
export function htmlLed() {
    const L = ledEnPista(), otros = L.some(({ x }) => Math.abs((x.hasta ?? Infinity) - x.desde - DURA_LED) > 0.05), { desde } = pistaLed();
    return `<p class="cam-titulo"><span class="ronda-rotulo">Cartel LED</span><small class="cam-parte">${L.length ? `sale ${L.length} ${L.length === 1 ? 'vez' : 'veces'}` : 'no sale'}</small></p>
  <button class="ronda-chico ronda-led" id="cam-led-aca" data-led="aca"><i></i><span></span> <kbd class="cam-compu">L</kbd></button>
  ${L.length ? `<div class="cam-led-lista">${L.map(({ i, a, x, sigue }) => `<div class="cam-led-uno"><button class="ronda-texto" data-led="ir:${i}" title="Ir a cuando sale">${minutos(Math.max(desde, a))}</button><div><button class="ronda-chico" data-led="menos:${i}" aria-label="Medio segundo menos">−</button><b>${sigue ? 'queda' : `${coma(x.hasta - x.desde)} s`}</b><button class="ronda-chico" data-led="mas:${i}" aria-label="Medio segundo más"${sigue ? ' disabled' : ''}>+</button></div><button class="ronda-texto rojo" data-led="sacar:${i}">Sacar</button></div>`).join('')}</div>
  ${otros ? `<button class="ronda-chico" data-led="todos">${L.length > 1 ? 'Todos' : 'Que dure'} ${L.length > 1 ? 'de ' : ''}${DURA_LED} segundos</button>` : ''}` : ''}
  <p class="ronda-nota">Dura lo que dice acá, aunque cortes. ${L.length ? `En la línea de tiempo es ${conDedo() ? 'la franja lila' : 'el carril lila'}: corré sus puntas, o arrastralo entero.` : `Sale ${DURA_LED} segundos.`}</p>`;
}
// El botón dice lo que va a pasar en el cursor; andando, se mira en cada cuadro.
export function pintarBotonLed() {
    const b = document.getElementById('cam-led-aca');
    if (!b || !s.tramos) return;
    const puesto = !enElGancho() && Boolean(suLed().esta(listaLed(), pistaLed().deU(cursor()))), dice = puesto ? 'Se va el cartel acá' : 'Sale el cartel acá';
    b.disabled = enElGancho();
    if (b.children[1].textContent === dice) return;
    b.children[1].textContent = dice;
    b.classList.toggle('prendido', puesto);
}
// ---------- Los nombres ----------
// Corregir cómo sale uno sin volver a la ronda (juego.nombres; PF, 23/12/2026).
export async function vestirNombres(cuales) {
    const yo = s, r = s.ronda, ahora = losNombres(), todo = {};
    for (const [clave, texto] of Object.entries(cuales ?? {})) if (ahora[clave] !== undefined && ahora[clave] !== texto) {
        const cambios = s.juego.nombres.poner(r, clave, texto);
        Object.assign(r, cambios);
        Object.assign(todo, cambios);
    }
    if (!Object.keys(todo).length) return false;
    s.cortada = {};
    cambiarRonda(s.id, todo).catch(() => {});
    await s.juego.preparar(r).catch(() => {});
    if (s === yo) s.sinDibujar = true;
    return true;
}
export async function ponerNombre(clave, texto) {
    anotar(`nombre${performance.now()}`);
    const yo = s;
    await vestirNombres({ [clave]: texto.replace(/\s+/g, ' ').trim() });
    if (s === yo) pantalla.cambio();
}
export function tocarLed(que, i) {
    if (enElGancho() && que === 'aca') return;
    const C = suLed(), v = listaLed(), k = Number(i), { aU, deU, desde } = pistaLed(), t = deU(cursor());
    if (que === 'ir') return s.video.pause(), irAPista(Math.max(desde, aU(v[k].desde)) + 0.002);
    const dura = (x) => (Number.isFinite(x.hasta) ? x.hasta - x.desde : DURA_LED + 0.5);
    anotar(`led${performance.now()}`);
    ponerLed(que === 'aca' ? (C.esta(v, t) ? C.tocar(v, t) : C.sumar(v, t, DURA_LED))
        : que === 'sacar' ? v.filter((_, j) => j !== k)
        : que === 'todos' ? C.durar(v, () => true, DURA_LED)
        : C.durar(v, (_, j) => j === k, dura(v[k]) + (que === 'mas' ? 0.5 : -0.5)));
    mostrar('grafica');
    pantalla.cambio();
}
export function ledCerca(x, y, enX, dedo, { led: arriba, alto }) {
    if (!suLed() || (dedo && s.solapa !== 'grafica') || y < arriba - (dedo ? 14 : 2) || y > arriba + alto + (dedo ? 14 : 3)) return null;
    const ancho = dedo ? 18 : 7;
    for (const { i, a, b } of ledEnPista()) {
        const q0 = enX(a), q1 = enX(b), borde = Math.min(ancho, (q1 - q0) * 0.3);
        if (x < q0 - ancho / 2 || x > q1 + ancho / 2) continue;
        return { que: 'led', i, cual: x < q0 + borde ? 'desde' : x > q1 - borde ? 'hasta' : 'todo', a, b, lista: listaLed() };
    }
    return null;
}
export function correrLed({ i, cual, a, b, lista, carteles }, dt) {
    const C = suLed(), { deU, desde, D } = pistaLed();
    // Siempre desde como estaba al agarrarlo. Una punta que quedó afuera del video se corre desde el borde.
    s.ronda.carteles = carteles;
    ponerLed(cual === 'todo' ? C.correr(lista, i, dt, [deU(desde), deU(D)]) : C.mover(lista, i, cual, deU(entre((cual === 'desde' ? Math.max(a, desde) : Math.min(b, D)) + dt, desde, D)), deU(D)), carteles);
    dibujarOnda();
}

export function pintarReloj() {
    const r = document.getElementById('cam-reloj'), a = document.getElementById('cam-aguja');
    if (!r || !s?.dura || !s.tramos) return;
    const u = cursor(), D = CO.duraPista(pista());
    r.innerHTML = `<b>${minutos(u)}</b><small> / ${minutos(D)}</small>`;
    if (a) a.style.left = `${(100 * u) / D}%`;
    if (s.entera) {
        document.getElementById('cam-entera-reloj').textContent = `${minutos(u)} / ${minutos(D)}`;
        document.querySelector('#cam-entera-linea i').style.width = `${(100 * u) / D}%`;
    }
    const l = document.getElementById('cam-linea');
    l.setAttribute('aria-valuemax', D.toFixed(1));
    l.setAttribute('aria-valuenow', u.toFixed(1));
    l.setAttribute('aria-valuetext', minutos(u));
}
// La línea entera: los pedazos pegados, dónde está la gráfica (verde), cada respuesta y el gancho.
export function pintarLinea() {
    const l = document.getElementById('cam-linea');
    if (!l || !s.dura || !s.tramos) return;
    const L = pista(), D = CO.duraPista(L), en = (u) => `${((100 * entre(u, 0, D)) / D).toFixed(3)}%`, va = dondeVa();
    const franja = (clase, u0, u1) => `<i class="${clase}" style="left:${en(u0)};right:calc(100% - ${en(u1)})"></i>`;
    l.innerHTML = `${franja('cam-sale', 0, D)}${L.map((p) => { const [g0, g1] = verdeEn(p, va); return g1 > g0 ? franja('cam-verde', g0, g1) : ''; }).join('')}${ledEnPista().map(({ a, b }) => franja('cam-led-linea', a, b)).join('')}${respuestasEnPista().map((x) => `<i class="cam-marca" style="left:${en(x.u)}"></i>`).join('')}${L.slice(1).map((p) => `<i class="cam-corte" style="left:${en(p.va)}"></i>`).join('')}${L[0].i < 0 ? franja('cam-es-gancho', 0, L[0].hasta - L[0].desde) : ''}<i class="cam-aguja" id="cam-aguja"></i>`;
}
