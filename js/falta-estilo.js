// Copiar el estilo de otra edición (PF, 27/12/2026: «un Top nuevo que quede igual que el que ya hice de Boca»): en una
// edición, «Copiar el estilo de otra edición» abre la lista de las otras ediciones de ese juego, cada una con su vista
// chica, y al tocar una trae su marco y sus colores (y, si se quiere, su fondo). No toca el nombre, los jugadores ni sus
// fotos, ni lo que un jugador tiene propio. Se puede deshacer. No guarda nada nuevo: son los mismos datos de la edición.
// Es una parte de los juegos de ediciones (ver «Los cinco archivos grandes, partidos» en README.md): va arriba de
// falta-ediciones.js y abajo de falta-marco.js, que es la que la abre.
import { abrirHoja, cerrarHoja } from './ajustes.js';
import { guardarFoto, borrarFoto, fotosDe } from './rondas.js';
import { avisarBorrado } from './papelera.js';
import { FORMAS_MARCO, FORMAS_VIEJAS, marcoDe, opacidadDe, pintarMarco, pintarFondo } from './falta-video.js';
import { ediciones, edicionDe, guardarEdicion, delJuego, claveFondo, claveBandera, claveFondoAcerto, banderaDe } from './falta-ediciones.js';
import { M, esc, HEX, tonosCompletos, imagenChica } from './falta-base.js';
import { cartelAviso } from './cartel.js';

// ---------- Qué es el estilo de una edición ----------
// El marco y los colores (con la bandera que se subió para el marco), y aparte el fondo (con el de cuando acierta, cuánto
// se aclara y cómo se encuadra). Lo que la edición no tiene escrito, se saca: queda «el de siempre», como en la otra.
const CAMPOS = ['tonos', 'marco', 'alAcertar'];
const CAMPOS_FONDO = ['opacidad', 'aclarar', 'encuadre'];
const copia = (x) => JSON.parse(JSON.stringify(x));
const pasar = (de, a, campos) => {
    for (const k of campos) {
        if (de[k] === undefined || de[k] === null) delete a[k];
        else a[k] = copia(de[k]);
    }
};
// Las otras ediciones de este juego, las de más arriba de la lista primero.
export const otrasEdiciones = (id) => ediciones().filter((e) => delJuego(e) && e.id !== id);
const clavesDe = (id) => [claveBandera(id), claveFondo(id), claveFondoAcerto(id)];

// Pone en la edición `id` el estilo de `otra`. `fotos`: las imágenes de la otra (clave → imagen). `imgs`: las de esta
// pantalla, que quedan al día. Devuelve cómo estaba, para deshacer; si no hay lugar para guardar, deja todo como estaba y avisa.
async function ponerEstilo(id, otra, fotos, imgs, conFondo) {
    const ed = edicionDe(id);
    if (!ed) return null;
    const antes = { campos: Object.fromEntries([...CAMPOS, ...CAMPOS_FONDO].map((k) => [k, ed[k] === undefined ? undefined : copia(ed[k])])), fotos: new Map(clavesDe(id).map((k) => [k, imgs.get(k)])) };
    const traeFondo = conFondo && fotos.has(claveFondo(otra.id));
    const pares = [[claveBandera(id), fotos.get(claveBandera(otra.id))]];
    if (traeFondo) pares.push([claveFondo(id), fotos.get(claveFondo(otra.id))], [claveFondoAcerto(id), fotos.get(claveFondoAcerto(otra.id))]);
    try {
        await ponerFotos(pares, imgs);
        pasar(otra, ed, CAMPOS);
        if (traeFondo) pasar(otra, ed, CAMPOS_FONDO);
        guardarEdicion(ed);
    } catch {
        await volverA(id, antes, imgs).catch(() => {});
        cartelAviso('No se pudo copiar el estilo: no hay lugar. Liberá espacio y probá de nuevo.');
        return null;
    }
    return antes;
}
async function ponerFotos(pares, imgs) {
    for (const [clave, foto] of pares) {
        if (foto) {
            await guardarFoto(clave, foto, { fecha: Date.now() });
            imgs.set(clave, foto);
        } else {
            await borrarFoto(clave);
            imgs.delete(clave);
        }
    }
}
async function volverA(id, antes, imgs) {
    await ponerFotos([...antes.fotos], imgs);
    const ed = edicionDe(id);
    if (!ed) return;
    for (const [k, v] of Object.entries(antes.campos)) {
        if (v === undefined) delete ed[k];
        else ed[k] = v;
    }
    guardarEdicion(ed);
}

// ---------- La hoja ----------
const rotuloForma = (ed) => [...FORMAS_MARCO, ...FORMAS_VIEJAS].find(([k]) => k === marcoDe(ed).forma)?.[1] ?? '';
const coloresDe = (ed) => [...new Set(Object.values(tonosCompletos(ed)).filter((v) => HEX.test(v)))].slice(0, 6);
// La vista chica de cada una: su marco con sus colores y, adentro, su fondo aclarado como va en el video.
async function pintarVistas(lista, fotos) {
    for (const ed of lista) {
        const lienzo = document.querySelector(`canvas[data-estilo-vista="${CSS.escape(ed.id)}"]`);
        if (!lienzo) continue;
        const fondo = fotos.get(claveFondo(ed.id)), bandera = marcoDe(ed).forma === 'bandera' ? banderaDe(ed, fotos) : null;
        const [im, b] = await Promise.all([fondo ? imagenChica(fondo) : null, bandera ? imagenChica(bandera) : null]);
        if (!lienzo.isConnected) return;
        const c = lienzo.getContext('2d');
        c.setTransform(lienzo.width / 694, 0, 0, lienzo.height / 390, 0, 0);
        pintarMarco(c, marcoDe(ed), 694, 390, b);
        pintarFondo(c, im, opacidadDe(ed), ed.encuadre);
    }
}
// Redibuja la pantalla con el botón en el mismo lugar: si llega un fondo (o se va), lo de arriba cambia de alto y, sin
// esto, «El marco y los colores» se iba de la vista justo cuando cambia.
function pintarQuieto(de) {
    const alto = () => document.querySelector('[data-copiar-estilo]')?.getBoundingClientRect().top;
    const antes = alto();
    de.pintar();
    const ahora = alto();
    if (antes !== undefined && ahora !== undefined) scrollBy(0, ahora - antes);
}
// `de`: el de la pantalla de la edición (js/falta-marco.js): `imgs`, sus imágenes, y pintar(), que la redibuja.
export async function abrirCopiarEstilo(app, id, de) {
    const lista = otrasEdiciones(id);
    if (!lista.length) return;
    const hash = location.hash;
    const fotos = await fotosDe(lista.flatMap((e) => clavesDe(e.id)));
    if (location.hash !== hash) return; // se fue mientras cargaba
    // El fondo viene tildado si esta edición todavía no tiene uno: así la nueva queda igual a la otra de un toque.
    let conFondo = !de.imgs.has(claveFondo(id));
    const fila = (ed) => {
        const fondo = fotos.has(claveFondo(ed.id));
        const detalle = M.pareja ? '' : `${rotuloForma(ed)} · ${fondo ? 'con fondo' : 'sin fondo'}`;
        return `<button type="button" class="estilo-opcion" data-estilo-de="${esc(ed.id)}">
  ${M.pareja ? '' : `<canvas data-estilo-vista="${esc(ed.id)}" width="208" height="117" aria-hidden="true"></canvas>`}
  <span class="estilo-datos"><b>${esc(ed.nombre)}</b>${detalle ? `<small>${esc(detalle)}</small>` : ''}<span class="estilo-tonos" aria-hidden="true">${coloresDe(ed).map((c) => `<i style="background:${c}"></i>`).join('')}</span></span>
</button>`;
    };
    abrirHoja(app, {
        armar: () => ({
            titulo: 'Copiar el estilo de…',
            cuerpo: `<p class="hoja-nota estilo-nota">Trae ${M.pareja ? 'los colores' : 'el marco y los colores'} de la edición que toques. El nombre, ${M.pareja ? 'las parejas' : 'los jugadores'} y sus fotos no cambian.</p>
${M.pareja ? '' : `<label class="estilo-fondo"><input type="checkbox" id="estilo-con-fondo"${conFondo ? ' checked' : ''}><span><b>Traer también el fondo</b><small>Si esa edición no tiene fondo, queda el de esta.</small></span></label>`}
<div class="estilo-lista">${lista.map(fila).join('')}</div>`
        }),
        tocar: (e) => {
            if (e.target.closest('.estilo-fondo')) {
                conFondo = document.getElementById('estilo-con-fondo')?.checked ?? conFondo;
                return;
            }
            const otra = lista.find((x) => x.id === e.target.closest('[data-estilo-de]')?.dataset.estiloDe);
            if (!otra) return;
            cerrarHoja();
            ponerEstilo(id, otra, fotos, de.imgs, conFondo).then((antes) => {
                if (!antes || location.hash !== hash) return;
                pintarQuieto(de);
                avisarBorrado(`Estilo copiado de «${otra.nombre}»`, async () => {
                    await volverA(id, antes, de.imgs);
                    if (location.hash === hash) pintarQuieto(de);
                });
            });
        }
    });
    document.querySelector('.estilo-lista')?.closest('.hoja')?.classList.add('hoja-estilo');
    pintarVistas(lista, fotos);
}
