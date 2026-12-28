// Los carteles de PF Cancha, en vez de los grises del navegador (PF, 28/12/2026: «cambiar los avisos del navegador por avisos
// propios»). cartelAviso(texto) muestra un aviso con un botón; cartelPregunta(texto) pregunta y devuelve una promesa con true (el botón
// de la acción) o false (Cancelar, Escape, tocar afuera o irse de la pantalla). La primera oración va de título.
//
// A diferencia de los del navegador, no frenan la página: por eso el que pregunta espera la respuesta con `await` y, hasta que
// llega, el cartel tapa la pantalla y se queda con el teclado (que un Espacio no le llegue al juego de abajo). Va colgado de
// <body>, no de #app, para que no se lo lleve una pantalla que se vuelve a dibujar; con el celular girado (js/pantalla.js) gira
// igual que #app, y en pantalla completa va adentro de lo que está en pantalla completa, que es lo único que se ve.
import { esc } from './comun.js';

let cola = Promise.resolve(); // de a uno: el que sigue espera a que se cierre el anterior

export const cartelAviso = (texto, { boton = 'Entendido' } = {}) => enFila({ texto: String(texto ?? ''), si: boton });
// `obligatorio`: hay que elegir uno de los dos botones (Escape y tocar afuera no hacen nada): para cuando «no» también hace algo.
export const cartelPregunta = (texto, { si, no = 'Cancelar', peligro, obligatorio = false } = {}) => {
    const t = String(texto ?? '');
    return enFila({ texto: t, si: si ?? verboDe(t), no, obligatorio, peligro: peligro ?? /^¿(Borrar|Sacar|Vaciar)/.test(t) });
};

// El botón de la acción dice lo que hace: «¿Borrar la edición…?» → «Borrar». Si la pregunta no empieza con un verbo, «Aceptar».
function verboDe(texto) {
    const v = texto.match(/^¿(\p{Lu}\p{Ll}+?r)(l[oae]s?)?(?=[\s?])/u)?.[1];
    return v ?? 'Aceptar';
}
// La primera oración, de título; lo demás, en párrafos.
function partes(texto) {
    // (lo que va entre «comillas» no corta la oración: el nombre de un archivo trae un punto)
    const m = texto.match(/^(¿(?:«[^»\n]*»|[^?\n«]){1,110}\?|(?:«[^»\n]*»|[^.:!?\n«]){1,110}[.:!?])(?:\s+([\s\S]+))?$/);
    const [titulo, resto] = m ? [m[1], m[2] ?? ''] : ['', texto];
    const sigue = titulo.endsWith(':') ? resto.charAt(0).toUpperCase() + resto.slice(1) : resto; // después de «No se pudo guardar:», con mayúscula
    return { titulo: titulo.replace(/:$/, ''), parrafos: sigue.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean) };
}
function enFila(que) {
    const turno = cola.then(() => mostrar(que));
    cola = turno.catch(() => {});
    return turno;
}
function mostrar({ texto, si, no, peligro, obligatorio }) {
    return new Promise((listo) => {
        const { titulo, parrafos } = partes(texto), antes = document.activeElement, hash = location.hash;
        const fondo = document.createElement('div');
        fondo.className = 'cartel-fondo';
        fondo.innerHTML = `<div class="cartel" role="alertdialog" aria-modal="true" aria-labelledby="cartel-titulo"${parrafos.length && titulo ? ' aria-describedby="cartel-texto"' : ''}>
  ${titulo ? `<p class="cartel-titulo" id="cartel-titulo">${esc(titulo)}</p>` : ''}
  <div class="cartel-texto" id="${titulo ? 'cartel-texto' : 'cartel-titulo'}">${parrafos.map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('')}</div>
  <div class="cartel-botones">
    ${no ? `<button type="button" class="cartel-boton no" data-cartel="no">${esc(no)}</button>` : ''}
    <button type="button" class="cartel-boton si${peligro ? ' peligro' : ''}" data-cartel="si">${esc(si)}</button>
  </div>
</div>`;
        const cerrar = (respuesta) => {
            removeEventListener('keydown', tecla, true);
            removeEventListener('hashchange', seFue);
            fondo.remove();
            if (antes?.isConnected) antes.focus?.({ preventScroll: true });
            listo(respuesta);
        };
        // Lo que se cierra sin elegir: en una pregunta es que no; en un aviso, que ya se leyó.
        const sinElegir = () => !obligatorio && cerrar(!no);
        // Si la pantalla cambia con una pregunta abierta (la flecha de atrás), es que no. Un aviso queda hasta que se lo lee.
        const seFue = () => no && location.hash !== hash && cerrar(false);
        const tecla = (e) => {
            e.stopImmediatePropagation(); // el teclado es del cartel: nada le llega a la pantalla de abajo
            if (e.key === 'Escape') {
                e.preventDefault();
                return sinElegir();
            }
            if (e.key === 'Tab') { // el foco no sale del cartel
                const B = [...fondo.querySelectorAll('button')], i = B.indexOf(document.activeElement);
                e.preventDefault();
                B[(i + (e.shiftKey ? B.length - 1 : 1)) % B.length]?.focus();
            } else if (!['Enter', ' '].includes(e.key) || !fondo.contains(document.activeElement)) e.preventDefault();
        };
        fondo.addEventListener('click', (e) => {
            e.stopPropagation();
            const b = e.target.closest('[data-cartel]');
            if (b) cerrar(b.dataset.cartel === 'si');
            else if (e.target === fondo) sinElegir();
        });
        addEventListener('keydown', tecla, true);
        addEventListener('hashchange', seFue);
        (document.fullscreenElement ?? document.webkitFullscreenElement ?? document.body).append(fondo);
        // El foco, en lo que no rompe nada: en una pregunta que borra, Cancelar; si no, el botón de la acción.
        fondo.querySelector(peligro && no ? '[data-cartel="no"]' : '[data-cartel="si"]').focus({ preventScroll: true });
    });
}
