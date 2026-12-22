// Sacar los colores de una bandera o de un escudo (PF, 21/12/2026: «me debería dejar elegir una bandera o un equipo y
// poder inspirarme en esos colores»). Se elige la imagen en una hoja con buscador (las banderas de banderas/ y los
// escudos de escudos-pf/) y se leen sus colores de la imagen: los que ocupan lugar, sin los bordes suavizados. Lo usan
// «Mano a mano» (js/duelos.js) para la flecha y para las placas de los nombres, «Calificá», la pantalla de Rondas y los
// juegos de ediciones (js/falta.js), en la edición y en cada jugador.

import { BANDERAS } from './banderas.js';
import { ESCUDOS_PF } from './escudos-pf.js';
import { abrirHoja, cerrarHoja } from './ajustes.js';

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const sinTildes = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const aHex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
const lejos = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const esGris = (c) => Math.max(...c) - Math.min(...c) < 28;

// Los colores de unos píxeles (RGBA, de lado × lado): [{ color: [r, g, b], parte, x, y }], de más a menos lugar (x, y:
// el centro de lo que ocupa, de 0 a 1). Solo cuentan
// los píxeles parejos con el de al lado y el de abajo: los del borde entre dos colores son una mezcla que no existe.
export function coloresDePixeles(px, lado) {
    const grupos = [];
    let total = 0;
    for (let y = 0; y < lado - 1; y++) for (let x = 0; x < lado - 1; x++) {
        const o = (y * lado + x) * 4;
        if (px[o + 3] < 250) continue;
        const c = [px[o], px[o + 1], px[o + 2]];
        if ([o + 4, o + lado * 4].some((q) => px[q + 3] < 250 || lejos(c, [px[q], px[q + 1], px[q + 2]]) > 24)) continue;
        total++;
        let g = null, cerca = 58;
        for (const q of grupos) {
            const d = lejos(q.medio, c);
            if (d < cerca) [g, cerca] = [q, d];
        }
        if (g) {
            g.n++;
            g.x += x;
            g.y += y;
            for (let k = 0; k < 3; k++) g.medio[k] += (c[k] - g.medio[k]) / g.n;
        } else grupos.push({ n: 1, medio: c, x, y });
    }
    const out = [];
    for (const g of grupos.sort((a, b) => b.n - a.n)) {
        if (g.n < total * 0.025) break;
        const m = Math.min(...g.medio) > 232 ? [255, 255, 255] : Math.max(...g.medio) < 30 ? [11, 11, 11] : g.medio;
        const ya = out.find((x) => lejos(x.color, m) < 58);
        if (ya) ya.parte += g.n / total;
        else out.push({ color: m, parte: g.n / total, x: g.x / g.n / lado, y: g.y / g.n / lado });
    }
    return out.slice(0, 5);
}
const leidos = new Map();
// Los colores de una imagen: primero los que tienen color (de más a menos lugar) y después el blanco, el negro y los
// grises. [{ hex, rgb, parte }]
export function coloresDeImagen(src) {
    if (!leidos.has(src)) leidos.set(src, new Promise((ok) => {
        const im = new Image();
        im.onerror = () => {
            leidos.delete(src);
            ok([]);
        };
        im.onload = () => {
            const N = 200, cv = document.createElement('canvas');
            cv.width = cv.height = N;
            const c = cv.getContext('2d', { willReadFrequently: true });
            c.imageSmoothingQuality = 'high';
            c.drawImage(im, 0, 0, N, N);
            const lista = coloresDePixeles(c.getImageData(0, 0, N, N).data, N);
            const vivos = lista.filter((x) => !esGris(x.color));
            // Dos que ocupan lo mismo (Italia, Francia): primero el que está más a la izquierda o más arriba.
            if (vivos[1] && vivos[0].parte - vivos[1].parte < 0.04 && vivos[1].x + vivos[1].y < vivos[0].x + vivos[0].y) vivos.unshift(...vivos.splice(1, 1));
            ok([...vivos, ...lista.filter((x) => esGris(x.color))].map((x) => ({ hex: aHex(x.color), rgb: x.color, parte: x.parte, x: x.x, y: x.y })));
        };
        im.src = src;
    }));
    return leidos.get(src);
}
// Para tocar: los de la imagen y, si no están, el blanco y el negro.
export const paletaDe = (colores) => [...colores.map((c) => c.hex), ...['#FFFFFF', '#0B0B0B'].filter((h) => !colores.some((c) => c.hex === h))];

// ---------- La hoja para elegir ----------
const TODOS = [
    ...BANDERAS.map((n) => ({ nombre: n, donde: 'Bandera', src: encodeURI(`banderas/${n}.webp`), clave: sinTildes(n) })),
    ...Object.entries(ESCUDOS_PF).flatMap(([carpeta, nombres]) => nombres.map((n) => ({ nombre: n, donde: carpeta, src: encodeURI(`escudos-pf/${carpeta}/${n}.webp`), clave: sinTildes(n) })))
];
// Los nombres con palabras largas van con la letra más chica; las de 14 letras o más («MÖNCHENGLADBACH»), con un guion si
// no entran, así ninguna queda partida en cualquier lado.
const palabra = (w) => (w.length < 14 ? esc(w) : `${esc(w.slice(0, w.length >> 1))}&shy;${esc(w.slice(w.length >> 1))}`);
const boton = (x) => {
    const palabras = x.nombre.split(/\s+/);
    return `<button type="button" class="colores-uno${palabras.some((w) => w.length > 10) ? ' largo' : ''}" data-ref="${esc(x.src)}" title="${esc(x.nombre)} · ${esc(x.donde)}"><img src="${esc(x.src)}" alt="" loading="lazy"><span>${palabras.map(palabra).join(' ')}</span></button>`;
};
// Qué se muestra (PF, 22/12/2026: «que me dé la opción de elegir o bandera o club»): todo, las banderas o los clubes de
// todas las carpetas (los argentinos primero; las selecciones y el resto del mundo, al final). Al buscar se busca en
// todo, con lo elegido primero: así ninguna búsqueda queda en la nada.
const QUE = [['todo', 'Todo'], ['bandera', 'Banderas'], ['club', 'Clubes']];
const BUSCAR = { todo: 'Buscar un país o un equipo', bandera: 'Buscar un país', club: 'Buscar un equipo' };
const orden = (carpeta) => (carpeta === 'Argentina' ? 0 : carpeta === 'Resto del mundo' ? 2 : carpeta === 'Selecciones' ? 3 : 1);
const CARPETAS = Object.keys(ESCUDOS_PF).sort((a, b) => orden(a) - orden(b) || a.localeCompare(b, 'es'));
const grilla = (lista) => `<div class="colores-grilla">${lista.map(boton).join('')}</div>`;
const de = (donde) => TODOS.filter((x) => x.donde === donde);
function resultados(q, que = 'todo') {
    const k = sinTildes(q);
    if (!k && que === 'bandera') return grilla(de('Bandera'));
    if (!k && que === 'club') return CARPETAS.map((c) => `<h3>${esc(c)}</h3>${grilla(de(c))}`).join('');
    if (!k) return `<h3>Banderas</h3>${grilla(de('Bandera'))}<h3>Equipos argentinos</h3>${grilla(de('Argentina'))}`;
    const esDeLoElegido = (x) => que === 'todo' || (que === 'bandera') === (x.donde === 'Bandera');
    const van = TODOS.filter((x) => x.clave.includes(k)).sort((a, b) => esDeLoElegido(b) - esDeLoElegido(a) || b.clave.startsWith(k) - a.clave.startsWith(k)).slice(0, 48);
    return van.length ? grilla(van) : '<p class="hoja-nota">No hay ninguno con ese nombre.</p>';
}
// elegir({ nombre, src, colores }) con lo que se tocó. `que`: con qué abre («todo», «bandera» o «club»).
export function elegirColoresDe(app, { titulo, elegir, que = 'todo' }) {
    abrirHoja(app, {
        armar: () => ({ titulo, cuerpo: `<div class="filtros colores-que" role="group" aria-label="Qué mostrar">${QUE.map(([k, t]) => `<button type="button" class="chip${que === k ? ' activo' : ''}" data-que="${k}" aria-pressed="${que === k}">${t}</button>`).join('')}</div><input type="search" class="pyq-buscar" id="colores-buscar" placeholder="${BUSCAR[que]}" autocomplete="off"><div class="colores-lista" id="colores-lista">${resultados('', que)}</div>` }),
        tocar: async (e) => {
            const cual = e.target.closest('[data-que]')?.dataset.que;
            if (cual) {
                que = cual;
                for (const b of document.querySelectorAll('.colores-que [data-que]')) {
                    b.classList.toggle('activo', b.dataset.que === que);
                    b.setAttribute('aria-pressed', b.dataset.que === que);
                }
                const buscar = document.getElementById('colores-buscar'), lista = document.getElementById('colores-lista');
                buscar.placeholder = BUSCAR[que];
                lista.innerHTML = resultados(buscar.value, que);
                lista.scrollTop = 0;
                return;
            }
            const src = e.target.closest('[data-ref]')?.dataset.ref;
            const x = src && TODOS.find((y) => y.src === src);
            if (!x) return;
            cerrarHoja();
            const colores = await coloresDeImagen(src);
            if (colores.length) elegir({ nombre: x.nombre, src, colores });
        }
    });
    const campo = document.getElementById('colores-buscar');
    campo.closest('.hoja').classList.add('hoja-colores', 'hoja-de-colores');
    campo.addEventListener('input', (e) => {
        e.stopPropagation();
        document.getElementById('colores-lista').innerHTML = resultados(campo.value, que);
    });
    campo.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && campo.value.trim()) document.querySelector('#colores-lista [data-ref]')?.click();
    });
    if (matchMedia('(pointer: fine)').matches) campo.focus();
}

// ---------- «Tomar los colores de…» ----------
// El bloque para los colores que se eligen en grupos (js/falta.js): los botones «Una bandera» y «Un club» (y, si hay,
// `rapidos`: los escudos que ya están a mano, [{ nombre, src }]) y, ya elegida, la imagen para tocar: el color del punto
// va al campo marcado (`a`, su nombre). Los colores de la imagen van al lado de cada campo (paletaDe).
export function htmlTomarColores(ref, { a = '', rapidos = [] } = {}) {
    const botones = `<button type="button" class="chip" data-tomar-de="bandera">Una bandera</button><button type="button" class="chip" data-tomar-de="club">Un club</button>${rapidos.map((x, i) => `<button type="button" class="chip colores-rapido${ref?.src === x.src ? ' activo' : ''}" data-tomar-rapido="${i}"><img src="${esc(x.src)}" alt="">${esc(x.nombre)}</button>`).join('')}`;
    if (!ref) return `<div class="colores-tomar"><span class="colores-tomar-rotulo">Tomar los colores de</span>${botones}</div>`;
    return `<div class="colores-tomar con-ref">
  <canvas id="colores-lienzo" width="240" height="240" aria-label="${esc(ref.nombre)}: tocá un punto para tomar su color"></canvas>
  <div class="colores-tomar-datos">
    <span class="colores-tomar-cabeza"><span class="colores-tomar-rotulo">Colores de <b>${esc(ref.nombre)}</b></span><button type="button" class="ronda-texto" data-sin-tomar>Sacar</button></span>
    <small>Elegí uno al lado de cada color. ¿Otro tono? Tocá ${ref.src.startsWith('banderas/') ? 'la bandera' : 'el escudo'}: va a <b id="colores-marcado">${esc(a)}</b>.</small>
    <span class="colores-tomar-botones">${botones}</span>
  </div>
</div>`;
}
// Dibuja la bandera o el escudo en su lienzo; al tocar un punto, alTocar(hex). Afuera de la imagen, nada.
export function prepararTomarColores(ref, alTocar) {
    const lienzo = document.getElementById('colores-lienzo');
    if (!lienzo || !ref) return;
    const c = lienzo.getContext('2d', { willReadFrequently: true });
    const im = new Image();
    im.onload = () => {
        const N = lienzo.width, k = Math.min(N / im.naturalWidth, N / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
        c.clearRect(0, 0, N, N);
        c.imageSmoothingQuality = 'high';
        c.drawImage(im, (N - w) / 2, (N - h) / 2, w, h);
    };
    im.src = ref.src;
    lienzo.onclick = (e) => {
        const r = lienzo.getBoundingClientRect();
        const x = Math.floor(((e.clientX - r.left) / r.width) * lienzo.width), y = Math.floor(((e.clientY - r.top) / r.height) * lienzo.height);
        const [R, G, B, A] = c.getImageData(x, y, 1, 1).data;
        if (A >= 200) alTocar(aHex([R, G, B]));
    };
}
