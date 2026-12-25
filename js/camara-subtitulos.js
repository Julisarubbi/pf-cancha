// La pantalla de cortes: los subtítulos (los bloques, sus frases, dónde va cada palabra y el panel para escribirlos).
// Es una parte de la pantalla de cortes (js/camara-pantalla.js), que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la
// base (js/camara-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import * as CO from './camara-cortes.js';
import * as SU from './subtitulos.js';
import { s, activo, enElGancho, alCuadro, losBloques, irA, anotar, guardarLuego, pista, repartirFrase, enLineas, deCerca, leerClave, guardarClave, CLAVE_TEXTO, medidasTexto, entre, marcasEnPista, irAPista, enCamara, ondaDesde, reproducir, esc, losSubs, minutos, cuandoVa, altoFrase, pantalla } from './camara-base.js';
import { primera } from './camara-elegir.js';
import { dibujarOnda } from './camara-grafica.js';

// ---------- Los subtítulos ----------
// Al principio eran solo los del comienzo; ahora puede haber más, en cualquier parte del video (PF, 24/12/2026: «la entrevista se hizo en
// inglés… si se explaya mucho, yo podría ponerle el subtítulo»). Cada frase es un bloque { id, frase, sub, desde, cortos } (id null: la del
// comienzo). s.frase, s.sub, s.desde y s.cortos son los del que se está tocando (s.bloque) y s.guardados, los demás: así todo lo de acá
// abajo sirve igual para cualquiera. Los que no son del comienzo comparten el tamaño y la altura, y no se pisan entre ellos.
export function elegirBloque(id) {
    if (id === s.bloque) return;
    const todos = [...s.guardados, activo()].filter((b) => b.id === null || b.sub), nuevo = todos.find((b) => b.id === id) ?? { id: null, frase: '', sub: null };
    s.guardados = todos.filter((b) => b.id !== nuevo.id && (b.id !== null || b.sub || b.frase));
    Object.assign(s, { bloque: nuevo.id, frase: nuevo.frase, sub: nuevo.sub, desde: nuevo.desde, cortos: nuevo.cortos, linea: 0, tijera: false });
}
// Uno nuevo donde está el cursor (si ahí ya hay uno, ese).
function bloqueNuevo() {
    if (enElGancho()) irA(primera());
    s.video.pause();
    const t = alCuadro(s.t), ya = losBloques().find((b) => b.sub && t >= b.sub.marcas[0] - 0.001 && t < b.sub.marcas.at(-1) - 0.001);
    anotar(`nuevo${performance.now()}`);
    if (ya) elegirBloque(ya.id);
    else {
        elegirBloque(null);
        if (s.sub || s.frase) s.guardados = [...s.guardados, activo()];
        Object.assign(s, { bloque: `b${Date.now().toString(36)}`, frase: '', sub: null, desde: t, cortos: undefined, linea: 0, tijera: false });
    }
    pantalla.cambio();
    document.getElementById('cam-frase')?.focus({ preventScroll: true });
}
// Las frases que trae el juego con su momento (`frases`, en js/juegos-ronda.js; PF, 24/12/2026: la consigna de cada fila de «5, 4, 3, 2,
// 1»): se ponen solas como subtítulos generales, cada una donde arranca y repartida con el sonido, y después se corrigen como cualquiera.
// Una sola vez: la que se sacó no vuelve (s.frasesPuestas, que queda en la ronda). Devuelve si puso alguna.
const LEER = 0.4;
function ponerFrasesDelJuego() {
    const lista = s.juego.frases?.(s.ronda) ?? [];
    if (!lista.length || !s.tramos || !s.onda) return false;
    const estaba = s.bloque, sale = CO.loQueSale(s.tramos);
    let puso = false;
    for (const f of lista) {
        const t = alCuadro(f.desde + s.corre), texto = String(f.texto ?? '').trim();
        if (!texto || !Number.isFinite(t) || s.frasesPuestas.includes(f.id) || losBloques().some((b) => b.id === f.id)) continue;
        if (!sale.some((x) => t >= x.desde - 0.001 && t < x.hasta - 0.3)) continue; // quedó afuera de lo que sale: si después entra, se pone
        s.frasesPuestas = [...s.frasesPuestas, f.id];
        if (losBloques().some((b) => b.sub && t >= b.sub.marcas[0] - 0.001 && t < b.sub.marcas.at(-1))) continue; // ahí ya hay un subtítulo
        elegirBloque(null);
        if (s.sub || s.frase) s.guardados = [...s.guardados, activo()];
        Object.assign(s, { bloque: f.id, frase: texto, sub: null, desde: t, cortos: undefined, linea: 0, tijera: false });
        repartirFrase();
        // Si se sabe hasta dónde puede llegar (antes de la primera respuesta) y se pasa, termina ahí. Sin lugar para leerla (menos de
        // `LEER` segundos: la fila no se marcó y arranca pegada a la respuesta) no se pone; queda para cuando lo tenga.
        const tope = Number.isFinite(f.hasta) ? f.hasta + s.corre : Infinity;
        if (s.sub && s.sub.marcas.at(-1) > tope) {
            if (tope - s.sub.marcas[0] >= LEER) repartirFrase(null, CO.enPista(pista(), tope, false));
            else s.sub = null;
        }
        if (s.sub) puso = true;
        else s.frasesPuestas = s.frasesPuestas.filter((x) => x !== f.id);
    }
    if (!puso) return false;
    elegirBloque(estaba);
    s.sinDibujar = true;
    guardarLuego();
    return true;
}
// Mientras se escribe: si quedan las mismas líneas, cambia el texto y no se mueve nada.
export function escribirFrase(texto) {
    anotar('frase');
    s.frase = SU.seguirEscribiendo(s.frase, s.escrito, texto);
    s.escrito = texto;
    s.tijera = false;
    const lineas = enLineas();
    if (s.sub && lineas.length === s.sub.lineas.length) s.sub = { ...s.sub, lineas };
    else {
        repartirFrase();
        deCerca();
    }
    s.sinDibujar = true;
    guardarLuego();
    pintarTexto();
    dibujarOnda();
}
export function ponerFrase(texto) {
    s.tijera = false;
    anotar(`frase${performance.now()}`);
    s.frase = texto;
    repartirFrase();
    deCerca();
    pantalla.cambio();
    irALinea(0);
}
// Las frases que ya se usaron en este juego, para no escribirlas de nuevo.
export function recordarFrase() {
    const g = leerClave(CLAVE_TEXTO) ?? {}, id = s.ronda.juego, una = (losBloques().find((b) => b.id === null)?.frase ?? '').replace(/^\s+|[^\S\n]+$/g, ''); // con cómo se partió a mano
    if (!una) return;
    guardarClave(CLAVE_TEXTO, { ...g, frases: { ...g.frases, [id]: [una, ...(g.frases?.[id] ?? []).filter((x) => x !== una)].slice(0, 4) } });
}
export function ponerTexto(cambios) {
    if (!s.sub) return;
    anotar('texto');
    s.sub = { ...s.sub, ...cambios };
    Object.assign(s.sub, medidasTexto(s.sub));
    const g = leerClave(CLAVE_TEXTO) ?? {}, medidas = { tam: s.sub.tam, y: s.sub.y };
    if (s.bloque) {
        // Todos los que no son del comienzo van iguales.
        s.guardados = s.guardados.map((b) => (b.id && b.sub ? { ...b, sub: { ...b.sub, ...medidas } } : b));
    }
    if (s.bloque || s.juego.textoY) guardarClave(CLAVE_TEXTO, { ...g, otros: { ...g.otros, [s.ronda.juego]: medidas } });
    else guardarClave(CLAVE_TEXTO, { ...g, ...medidas });
    for (const k of Object.keys(cambios)) {
        const barra = document.querySelector(`[data-barra="sub-${k}"]`), numero = document.querySelector(`[data-num="${k}"]`), v = s.sub[k];
        if (barra && Number(barra.value) !== v) barra.value = v;
        if (numero) numero.value = v;
    }
    const igualar = document.getElementById('cam-igualar');
    if (igualar) igualar.hidden = todosIguales();
    s.sinDibujar = true;
    guardarLuego();
}
// Hasta dónde se pueden correr: lo que sale, sin pisar las otras frases.
const puntas = () => {
    const L = CO.loQueSale(s.tramos), yo = s.sub?.marcas[0] ?? s.desde ?? 0, otros = s.guardados.filter((b) => b.sub).map((b) => b.sub.marcas);
    return [Math.max(L[0].desde, ...otros.filter((m) => m[0] < yo).map((m) => m.at(-1))), Math.min(L.at(-1).hasta, ...otros.filter((m) => m[0] > yo).map((m) => m[0]))];
};
function ponerMarcas(marcas) {
    s.sub = { ...s.sub, marcas: marcas.map(alCuadro) };
    delete s.sub.sola;
    delete s.sub.pareja;
    s.sinDibujar = true;
}
export function irALinea(i) {
    if (!s.sub) return;
    s.linea = entre(i, 0, s.sub.lineas.length - 1);
    s.video.pause();
    irAPista(marcasEnPista()[s.linea] + 0.002);
    pintarTexto();
}
// Tocar entre dos palabras: juntar el subtítulo i con el que sigue o separarlo después de n palabras. Los demás no se mueven.
export function cortarTexto(i, n) {
    if (!s.sub?.lineas[i]) return;
    anotar(`corte${performance.now()}`);
    const cuando = (dos, a, b) => {
        const u = CO.enPista(pista(), a, false), v = CO.enPista(pista(), b, false);
        return v - u < 0.02 ? (a + b) / 2 : alCuadro(enCamara(u + SU.repartir(dos, 0, ondaDesde(u, v - u + 0.2), v - u, v - u)[1]));
    };
    Object.assign(s.sub, n ? SU.separar(s.sub, i, n, cuando) : SU.juntar(s.sub, i));
    s.frase = SU.escrita(s.sub.lineas);
    s.tijera = true;
    pantalla.cambio();
    irALinea(i);
}
export function tocarTexto(que) {
    if (que === 'fuera') {
        anotar(`fuera${performance.now()}`);
        Object.assign(s, { sub: null, frase: '', linea: 0 });
        if (s.bloque) elegirBloque(null);
        return pantalla.cambio();
    }
    if (que === 'nuevo') return bloqueNuevo();
    if (!s.sub) return;
    if (que === 'iguales') return igualarTextos();
    if (que === 'oir') {
        irAPista(Math.max(0, marcasEnPista()[0] - 0.3));
        if (s.video.paused) reproducir();
        return;
    }
    anotar(`${que}${performance.now()}`);
    const { marcas, lineas } = s.sub, i = entre(s.linea ?? 0, 0, lineas.length - 1), t = alCuadro(s.t), [a, b] = puntas(), enLaPista = (x) => CO.enPista(pista(), x, false);
    if (que === 'cortos' || que === 'largos') {
        // De a pocas palabras o con más: se parte de nuevo, y dura lo mismo.
        s.cortos = que === 'cortos' || undefined;
        s.frase = SU.deCorrido(s.frase);
        repartirFrase(enLaPista(marcas[0]), enLaPista(marcas.at(-1)));
        s.linea = 0;
    } else if (s.bloque && s.sub.pareja && (que === 'empieza' || que === 'termina')) {
        // Mientras no se corrió ninguna línea a mano, es la frase entera la que arranca o termina ahí.
        const de = que === 'empieza' ? entre(t, a, b) : marcas[0], hasta = que === 'termina' ? entre(t, a, b) : Math.min(b, de + marcas.at(-1) - marcas[0]);
        if (hasta > de + lineas.length * SU.MINIMO) repartirFrase(enLaPista(de), enLaPista(hasta));
    } else if (que === 'partir') {
        s.frase = SU.deCorrido(s.frase);
        repartirFrase();
        s.linea = 0;
    } else if (que === 'capcut') ponerTexto({ ...SU.COMO_CAPCUT_TEXTO });
    else if (que === 'solo') repartirFrase();
    else if (que === 'empieza' && i === 0 && s.sub.pareja) repartirFrase(CO.enPista(pista(), t, false), CO.enPista(pista(), t + marcas.at(-1) - marcas[0], false));
    else if (que === 'termina' && i === lineas.length - 1 && s.sub.pareja && t > marcas[0] + lineas.length * SU.MINIMO) repartirFrase(marcasEnPista()[0], CO.enPista(pista(), t, false));
    else if (que === 'empieza') ponerMarcas(SU.correrMarca(marcas, i, t, a, b));
    else if (que === 'termina') ponerMarcas(i === lineas.length - 1 && t > marcas[i] + SU.MINIMO ? SU.correrMarca(marcas, i + 1, t, a, b) : i === lineas.length - 1 ? SU.terminarEnMarca(marcas, t, b) : SU.correrMarca(marcas, i + 1, t, a, b));
    pantalla.cambio();
}
// En la línea de tiempo: se agarra el borde de una línea o, por el medio, todas juntas. Con el dedo, solo en su solapa.
export function subCerca(x, y, enX, dedo, { subs: arriba, alto }) {
    if ((dedo && s.solapa !== 'texto') || y < arriba - (dedo ? 14 : 2) || y > arriba + alto + (dedo ? 14 : 3)) return null;
    // Primero, la que se está tocando; después, las otras.
    for (const b of [activo(), ...s.guardados]) {
        const hay = b.sub && bordeCerca(b.sub, x, enX, dedo);
        if (hay) return { ...hay, bloque: b.id };
    }
    return null;
}
function bordeCerca(sub, x, enX, dedo) {
    const X = marcasEnPista(sub).map(enX), n = X.length - 1, j = X.map((q, k) => [Math.abs(q - x), k]).sort((p, q) => p[0] - q[0])[0];
    const linea = entre(X.findLastIndex((q) => x >= q), 0, n - 1), adentro = x > X[0] && x < X[n];
    if (j[0] < Math.min(dedo ? 16 : 6, adentro ? (X[linea + 1] - X[linea]) * 0.3 : 99) && (j[1] > 0 || x < X[0] + 3)) return { que: 'sub', j: j[1], linea };
    return adentro ? { que: 'sub', j: -1, linea } : null;
}
export function correrSub({ j, marcas, linea, pareja }, dt) {
    const [a, b] = puntas(), L = pista();
    s.linea = j > 0 && j < marcas.length - 1 ? j : linea;
    // El final de una frase que no es del comienzo: se estira o se achica entera, mientras no se haya corrido una línea a mano.
    if (s.bloque && pareja && (j < 0 || j === 0 || j === marcas.length - 1)) {
        ponerMarcas(j > 0 ? SU.terminarEnMarca(marcas, enCamara(CO.enPista(L, marcas[j], false) + dt), b) : SU.correrTodo(marcas, dt, a, b));
        s.sub.pareja = true;
        return dibujarOnda();
    }
    ponerMarcas(j < 0 ? SU.correrTodo(marcas, dt, a, b) : SU.correrMarca(marcas, j, enCamara(CO.enPista(L, marcas[j], false) + dt), a, b));
    dibujarOnda();
}
// ¿Ese punto del video (de 0 a 1) cae en el subtítulo que se ve?
export function enElTexto(x, y) {
    const b = enElGancho() ? null : [activo(), ...s.guardados].find((q) => q.sub && SU.cualVa(q.sub, s.t) >= 0);
    if (!b) return false;
    if (elTexto(b.sub, x, y)) return elegirBloque(b.id), true;
    return false;
}
function elTexto(sub, x, y) {
    const cy = 0.5 - sub.y / 3840, alto = (sub.tam * 0.0046 * 9) / 16;
    return Math.abs(y - cy) < alto * 0.75 + 0.008 && Math.abs(x - 0.5) < (sub.lineas[SU.cualVa(sub, s.t)].length * sub.tam * 0.0046 * 0.7) / 2 + 0.03;
}
const trazoSub = (d) => `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONO_APARECE = trazoSub('<path d="M5 5v14M10 12h10M16 8l4 4-4 4"/>'), ICONO_SE_VA = trazoSub('<path d="M19 5v14M4 12h10M10 8l4 4-4 4"/>');
const ICONO_OIR = trazoSub('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>'), ICONO_TACHO = trazoSub('<path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7M10.5 11v5M13.5 11v5"/>');
const ICONO_TIJERA = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/></svg>';
export function datoTexto() {
    const n = losSubs().length;
    return n > 1 ? `${n} frases` : n ? esc(losSubs()[0].lineas.join(' ')) : 'No';
}
// Las frases que hay, como solapas: cuándo sale cada una y qué dice.
function htmlBloques() {
    const cuando = (b) => minutos(Math.max(0, CO.enPista(pista(), cuandoVa(b), false))), todos = losBloques(), con = todos.some((b) => b.id === null) ? todos : [{ id: null, frase: '' }, ...todos];
    return con.map((b) => `<button class="cam-tapa${b.id === s.bloque ? ' activo' : ''}" data-bloque="${b.id ?? ''}" aria-pressed="${b.id === s.bloque}"><small>${b.id === null ? 'Al comienzo' : cuando(b)}</small><span>${esc(SU.deCorrido(b.frase ?? '') || (b.id === null ? 'Sin subtítulo' : 'Escribilo'))}</span></button>`).join('');
}
export function htmlTexto() {
    s.escrito = SU.deCorrido(s.frase); // de corrido: cómo está partida se ve y se cambia abajo
    const frases = [...new Set([...(leerClave(CLAVE_TEXTO)?.frases?.[s.ronda.juego] ?? []), s.juego.frase?.(s.ronda)].filter(Boolean))].slice(0, 4);
    const que = s.bloque ? 'Sacar esta frase' : 'Sacar el del comienzo';
    return `${s.tramos ? `<div class="cam-sub-frases"><div class="cam-las-frases" id="cam-las-frases" role="group" aria-label="Las frases">${htmlBloques()}</div><button class="cam-suma" data-cam="sub-nuevo" title="Un subtítulo donde está el cursor, en cualquier parte del video"><b>+</b> Subtítulo<span> general</span></button></div>` : ''}<div class="cam-sub-escribe"><textarea id="cam-frase" class="cam-frase" rows="1" maxlength="${s.bloque ? 400 : 160}" placeholder="${s.bloque ? 'Lo que se lee desde el cursor' : 'Lo que se dice al comienzo'}" aria-label="${s.bloque ? 'Lo que se lee desde acá' : 'La frase del comienzo'}" autocomplete="off" spellcheck="false">${esc(s.escrito)}</textarea><button class="cam-sub-sacar" data-cam="sub-fuera" title="${que}" aria-label="${que}"${s.sub || s.bloque ? '' : ' hidden'}>${ICONO_TACHO}</button></div>
  <div class="cam-adentro" id="cam-texto-abajo">${s.sub ? htmlLineas() : s.bloque ? '<p class="ronda-nota">Sale donde está el cursor y se parte sola. Después llevá el cursor a donde termina de hablar y tocá «Se va acá».</p>' : `${frases.length ? `<div class="cam-chips cam-frases">${frases.map((x) => `<button class="chip" data-frase="${esc(x)}">${esc(x.replace(/\n/g, ' '))}</button>`).join('')}</div>` : ''}<p class="ronda-nota">Escribila una vez: se parte sola y se reparte mientras la dicen.</p>`}</div>`;
}
// El tamaño y la altura, con su número para leerlo o escribirlo (PF, 24/12/2026: «que uno pueda ver cuánta altura tiene cada uno, en números»):
// los mismos números que en CapCut.
const medida = (k, rotulo, paso, v) => `<div class="cam-barra cam-medida"><span>${rotulo} <input type="number" class="ronda-campo" data-num="${k}" min="${SU.LIMITES[k].min}" max="${SU.LIMITES[k].max}" step="${k === 'tam' ? 0.5 : 1}" value="${v}" aria-label="${rotulo}, en número"></span><input type="range" data-barra="sub-${k}" min="${SU.LIMITES[k].min}" max="${SU.LIMITES[k].max}" step="${paso}" value="${v}" aria-label="${rotulo}"></div>`;
const todosIguales = () => losSubs().every((x) => x.tam === s.sub.tam && x.y === s.sub.y);
// Todos los del video, también el del comienzo, con el tamaño y la altura del que se está tocando.
function igualarTextos() {
    const { tam, y } = s.sub;
    anotar(`iguales${performance.now()}`);
    s.guardados = s.guardados.map((b) => (b.sub ? { ...b, sub: { ...b.sub, tam, y } } : b));
    pantalla.cambio();
}
function htmlLineas() {
    const { lineas, marcas, tam, y } = s.sub, entera = s.bloque && s.sub.pareja, i = entre(s.linea ?? 0, 0, lineas.length - 1), dura = (k) => `${(marcas[k + 1] - marcas[k]).toFixed(1).replace('.', ',')} s`;
    // Cada subtítulo, con sus palabras. En el que se tocó, una tijera entre palabra y palabra; entre uno y otro, el + que los junta.
    const una = (x, k) => {
        const P = x.split(' ');
        if (k !== i) return `<button class="chip" role="radio" aria-checked="false" data-sub="${k}">${esc(x)}</button>`;
        return `<span class="chip activo" role="radio" aria-checked="true" tabindex="0" data-sub="${k}">${!s.tijera ? `<b>${esc(x)}</b>` : P.map((p, n) => `${!n ? '' : `<button class="cam-tijera" data-parte="${k},${n}" title="Separar acá" aria-label="Separar «${esc(P[n - 1])}» de «${esc(p)}»">${ICONO_TIJERA}</button>`}<b>${esc(p)}</b>`).join('')}<small>${dura(k)}</small></span>`;
    };
    const mas = (k) => `<button class="cam-junta" data-parte="${k},0" title="Juntar los dos" aria-label="Juntar «${esc(lineas[k])}» con «${esc(lineas[k + 1])}»">+</button>`;
    const cual = entera ? 'Toda la frase' : 'Esta línea', accion = (que, texto, ayuda, clase = '') => `<button class="cam-accion${clase}" data-cam="sub-${que}" title="${ayuda}">${texto}</button>`;
    return `<div class="cam-lineas" role="radiogroup" aria-label="Los subtítulos: cuál se ajusta" title="Tocá uno: la tijera lo separa y el + lo junta con el que sigue">${lineas.map((x, k) => una(x, k) + (k < lineas.length - 1 ? mas(k) : '')).join('')}</div>
  <div class="cam-sub-botones"><button data-cam="sub-empieza" title="${cual} arranca donde está el cursor">${ICONO_APARECE}Aparece acá</button><button data-cam="sub-termina" title="${cual} termina donde está el cursor">${ICONO_SE_VA}Se va acá</button><button data-cam="sub-oir" title="Desde un poco antes">${ICONO_OIR}Escuchar</button></div>
  <div class="cam-sub-como">${medida('tam', 'Tamaño', 0.5, tam)}${medida('y', 'Altura', 5, y)}
  <div class="cam-sub-pie"><span id="cam-igualar"${todosIguales() ? ' hidden' : ''}>${accion('iguales', 'Poner todos así', 'Todos los subtítulos del video, con este tamaño y esta altura', ' resalta')}</span>${s.bloque ? accion(s.cortos ? 'largos' : 'cortos', s.cortos ? 'Más palabras' : 'Menos palabras', 'Cuántas palabras se ven por vez') : ''}${SU.esAMano(s.frase) ? accion('partir', 'Partirla sola', 'Deja de lado lo que juntaste o separaste a mano') : ''}${accion('solo', 'Repartir de nuevo', 'Vuelve a acomodar los tiempos con el sonido')}${accion('capcut', 'Medida normal', `Tamaño ${SU.COMO_CAPCUT_TEXTO.tam} y altura ${SU.COMO_CAPCUT_TEXTO.y}, como en CapCut`)}</div></div>`;
}
// En el celular las líneas van en una fila que se desliza: la elegida, siempre entera a la vista.
export const corridoLineas = () => document.querySelector('.cam-lineas')?.scrollLeft ?? 0;
export function verLinea(corrido) {
    const fila = document.querySelector('.cam-lineas'), una = fila?.querySelector('.activo');
    if (una) fila.scrollLeft = entre(corrido, una.offsetLeft + una.offsetWidth - fila.offsetLeft - fila.clientWidth + 10, Math.max(0, una.offsetLeft - fila.offsetLeft - 10));
}
// La solapa de la frase que se está tocando, siempre a la vista.
export function verTapa() {
    const fila = document.getElementById('cam-las-frases'), una = fila?.querySelector('.activo');
    if (una) fila.scrollLeft = una.offsetLeft - fila.offsetLeft - (fila.clientWidth - una.offsetWidth) / 2;
}
// Sin tocar el campo donde se escribe.
function pintarTexto() {
    altoFrase();
    const caja = document.getElementById('cam-texto-abajo'), frases = document.getElementById('cam-las-frases');
    if (!caja) return;
    if (frases) frases.innerHTML = htmlBloques(), verTapa();
    const sacar = document.querySelector('.cam-sub-sacar');
    if (sacar) sacar.hidden = !s.sub && !s.bloque;
    if (s.sub) {
        const corrido = corridoLineas();
        caja.innerHTML = htmlLineas();
        verLinea(corrido);
    } else if (caja.querySelector('.cam-lineas')) caja.innerHTML = '';
    const dato = document.querySelector('[data-pliega="texto"] [data-dato]');
    if (dato) dato.innerHTML = datoTexto();
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./camara-base.js).
Object.assign(pantalla, { ponerFrasesDelJuego });
