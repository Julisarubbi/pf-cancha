// Sacar los colores de una bandera o de un escudo (PF, 21/12/2026: «me debería dejar elegir una bandera o un equipo y
// poder inspirarme en esos colores»). Se elige la imagen en una hoja con buscador (las banderas de banderas/ y los
// escudos de escudos-pf/) y se leen sus colores de la imagen: los que ocupan lugar, sin los bordes suavizados. Lo usa
// «Mano a mano» (js/duelos.js) para la flecha y para las placas de los nombres.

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
// Los de la flecha: hasta tres, los que ocupan lugar de verdad (el sol de la bandera argentina queda para tocarlo
// aparte), en el orden en que están en la bandera: de arriba abajo o de izquierda a derecha.
export function coloresParaFlecha(colores) {
    const van = colores.filter((c, i) => !i || c.parte >= 0.12).slice(0, 3);
    const largo = (k) => Math.max(...van.map((c) => c[k])) - Math.min(...van.map((c) => c[k]));
    const eje = largo('y') >= largo('x') ? 'y' : 'x';
    return (largo(eje) > 0.15 ? van.sort((a, b) => a[eje] - b[eje]) : van).map((c) => c.hex);
}
// Dos colores con el mismo centro: uno va en el medio del otro (celeste, blanco y celeste).
export const enElMedio = ([a, b]) => !!b && Math.abs(a.y - b.y) < 0.06 && Math.abs(a.x - b.x) < 0.06;
// Para tocar: los de la imagen y, si no están, el blanco y el negro.
export const paletaDe = (colores) => [...colores.map((c) => c.hex), ...['#FFFFFF', '#0B0B0B'].filter((h) => !colores.some((c) => c.hex === h))];

// ---------- La hoja para elegir ----------
const TODOS = [
    ...BANDERAS.map((n) => ({ nombre: n, donde: 'Bandera', src: encodeURI(`banderas/${n}.webp`), clave: sinTildes(n) })),
    ...Object.entries(ESCUDOS_PF).flatMap(([carpeta, nombres]) => nombres.map((n) => ({ nombre: n, donde: carpeta, src: encodeURI(`escudos-pf/${carpeta}/${n}.webp`), clave: sinTildes(n) })))
];
const boton = (x) => `<button type="button" class="colores-uno" data-ref="${esc(x.src)}" title="${esc(x.nombre)} · ${esc(x.donde)}"><img src="${esc(x.src)}" alt="" loading="lazy"><span>${esc(x.nombre)}</span></button>`;
function resultados(q) {
    const k = sinTildes(q);
    if (!k) return `<h3>Banderas</h3><div class="colores-grilla">${TODOS.filter((x) => x.donde === 'Bandera').map(boton).join('')}</div><h3>Equipos argentinos</h3><div class="colores-grilla">${TODOS.filter((x) => x.donde === 'Argentina').map(boton).join('')}</div>`;
    const van = TODOS.filter((x) => x.clave.includes(k)).sort((a, b) => b.clave.startsWith(k) - a.clave.startsWith(k)).slice(0, 48);
    return van.length ? `<div class="colores-grilla">${van.map(boton).join('')}</div>` : '<p class="hoja-nota">No hay ninguno con ese nombre.</p>';
}
// elegir({ nombre, src, colores }) con lo que se tocó.
export function elegirColoresDe(app, { titulo, elegir }) {
    abrirHoja(app, {
        armar: () => ({ titulo, cuerpo: `<input type="search" class="pyq-buscar" id="colores-buscar" placeholder="Buscar un país o un equipo" autocomplete="off"><div class="colores-lista" id="colores-lista">${resultados('')}</div>` }),
        tocar: async (e) => {
            const src = e.target.closest('[data-ref]')?.dataset.ref;
            const x = src && TODOS.find((y) => y.src === src);
            if (!x) return;
            cerrarHoja();
            const colores = await coloresDeImagen(src);
            if (colores.length) elegir({ nombre: x.nombre, src, colores });
        }
    });
    const campo = document.getElementById('colores-buscar');
    campo.closest('.hoja').classList.add('hoja-colores');
    campo.addEventListener('input', (e) => {
        e.stopPropagation();
        document.getElementById('colores-lista').innerHTML = resultados(campo.value);
    });
    campo.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && campo.value.trim()) document.querySelector('#colores-lista [data-ref]')?.click();
    });
    if (matchMedia('(pointer: fine)').matches) campo.focus();
}
