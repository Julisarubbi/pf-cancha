// La fila de armados (PF, 31/12/2026: «una fila de armados: elegís varias rondas, lo dejás enchufado y las arma una atrás de
// la otra»).
//   · Cada ronda se suma desde su pantalla de cortes, ya con su video elegido y como va a salir. La fila guarda cuál es la
//     ronda y su video (el archivo elegido, sin copiarlo): vive mientras la página esté abierta. Si la página se cierra, la
//     fila se pierde (en el iPhone no hay cómo acordarse de un video); los videos ya armados, no: quedan en «Videos armados».
//   · Al armar, abre cada ronda en su pantalla de cortes, igual que a mano, y arma: sale lo mismo que tocando ARMAR ahí.
//     La revisión antes de armar no pregunta (no hay nadie mirando): lo que tendría para decir queda anotado en el resultado.
//   · Cada video terminado queda guardado en el aparato (js/armados.js). Si uno no se puede guardar (no hay lugar), la fila
//     frena ahí, con ese video en pantalla para bajarlo: seguir sería perderlo.
//   · Si uno falla, sigue con el próximo. Al final va a «Videos armados» y dice cómo salió cada uno.

import { avisoAlEmpezar, avisoAlTerminar } from './aviso-armado.js';
import { cartelAviso } from './cartel.js';

// La pantalla de cortes (su estado y su registro) y dónde se anota el video de cada ronda se piden recién al armar: este
// archivo lo cargan pantallas livianas («Videos armados»), que no tienen por qué traer toda la pantalla de cortes.
let C = null; // { s, pantalla }: js/camara-base.js

// [{ id, archivo, calidad, titulo, estado: 'espera' | 'armando' | 'listo' | 'fallo', nota }]
const fila = [];
let corriendo = null; // { n, de, cancelada } mientras arma
const avisar = () => dispatchEvent(new CustomEvent('pfc-fila'));

export const laFila = () => fila.map((x) => ({ ...x }));
export const enEspera = () => fila.filter((x) => x.estado === 'espera').length;
export const estaEnFila = (id) => fila.some((x) => x.id === id && x.estado === 'espera');
export const filaCorriendo = () => corriendo && { ...corriendo };
export function sumarALaFila({ id, archivo, calidad, titulo }) {
    const i = fila.findIndex((x) => x.id === id), nuevo = { id, archivo, calidad, titulo, estado: 'espera', nota: '' };
    if (i >= 0) fila[i] = nuevo;
    else fila.push(nuevo);
    avisar();
}
export function sacarDeLaFila(id) {
    const i = fila.findIndex((x) => x.id === id && x.estado !== 'armando');
    if (i >= 0) fila.splice(i, 1);
    avisar();
}
// Saca los que ya pasaron (armados o no): quedan los que esperan.
export function limpiarFila() {
    for (let i = fila.length - 1; i >= 0; i--) if (!['espera', 'armando'].includes(fila[i].estado)) fila.splice(i, 1);
    avisar();
}
export const cancelarFila = () => corriendo && (corriendo.cancelada = true);

const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));
// La pantalla de cortes de esa ronda, abierta y lista para armar (el video leído, la gráfica ubicada). false si no llegó.
async function abrir(id) {
    const hash = `#/rondas/${encodeURIComponent(id)}/camara`;
    if (location.hash !== hash) location.hash = hash;
    for (let i = 0; i < 600; i++) { // hasta 2 minutos
        if (corriendo?.cancelada) return false;
        if (location.hash !== hash) return false; // se fue a otro lado
        const s = C.s;
        if (s?.id === id && s.preparada && s.abierta && s.dura > 0 && s.tramos && s.como !== 'buscando' && !s.armando) return true;
        await esperar(200);
    }
    return false;
}
// El cartel negro entre un video y otro (mientras arma cada uno, está la pantalla oscura de la pantalla de cortes, encima).
function ponerCartel() {
    document.getElementById('fila-oscura')?.remove();
    const o = Object.assign(document.createElement('div'), { id: 'fila-oscura', className: 'cam-oscura fila-oscura' });
    o.innerHTML = `<div class="cam-oscura-caja" role="status"><p class="cam-oscura-titulo">Fila de armados</p><p class="cam-oscura-por" id="fila-cual"></p><p class="ronda-tiempo" id="fila-que"></p>
<div class="cam-oscura-botones"><button class="cam-oscura-boton" data-fila="cancelar">Cancelar la fila</button></div></div>`;
    o.onclick = (e) => {
        e.stopPropagation();
        if (e.target.closest('[data-fila="cancelar"]')) cancelarFila();
    };
    document.body.append(o);
}
function decir(que) {
    const cual = document.getElementById('fila-cual'), nota = document.getElementById('fila-que');
    if (cual && corriendo) cual.textContent = `${corriendo.n} de ${corriendo.de}`;
    if (nota) nota.textContent = que;
}

// Arma todos los que esperan, uno atrás del otro. Desde un toque (por el sonido del aviso al terminar).
export async function armarLaFila() {
    if (corriendo) return;
    const van = fila.filter((x) => x.estado === 'espera');
    if (!van.length) return;
    corriendo = { n: 0, de: van.length, cancelada: false };
    avisoAlEmpezar();
    C ??= await import('./camara-base.js');
    const { recordarCamara } = await import('./camara.js');
    if (C.s?.armando) { // ya hay un armado en marcha: la fila no arranca
        corriendo = null;
        return avisoAlTerminar('cancelado');
    }
    ponerCartel();
    let freno = '';
    try {
        for (const item of van) {
            if (corriendo.cancelada) break;
            corriendo.n++;
            item.estado = 'armando';
            avisar();
            decir(`Abriendo ${item.titulo}…`);
            recordarCamara(item.id, item.archivo); // la pantalla de cortes lo abre sola
            if (!(await abrir(item.id))) {
                Object.assign(item, corriendo.cancelada ? { estado: 'espera' } : { estado: 'fallo', nota: 'No se pudo abrir la ronda con su video.' });
                if (!corriendo.cancelada && !/\/camara$/.test(location.hash)) corriendo.cancelada = true; // se fue a otra pantalla: la fila frena
                continue;
            }
            decir(item.titulo);
            // Mientras arma, se ve la pantalla oscura de la pantalla de cortes: este cartel se corre.
            const cartel = document.getElementById('fila-oscura');
            if (cartel) cartel.style.display = 'none';
            const m = await C.pantalla.armar({ fila: { n: corriendo.n, de: corriendo.de, calidad: item.calidad, cancelar: cancelarFila } });
            if (cartel) cartel.style.display = '';
            if (!m) {
                Object.assign(item, corriendo.cancelada ? { estado: 'espera' } : { estado: 'fallo', nota: C.s?.id === item.id && C.s.error ? C.s.error : 'No se pudo armar.' });
                if (C.s?.id !== item.id) corriendo.cancelada = true; // salió de la pantalla en pleno armado
                continue;
            }
            decir(`Guardando ${item.titulo}…`);
            const quedo = await m.guardado;
            Object.assign(item, { estado: 'listo', nota: [quedo === 'si' ? '' : 'No se pudo guardar en el aparato.', ...(m.avisos ?? [])].filter(Boolean).join(' ') });
            if (quedo !== 'si') {
                freno = `«${item.titulo}» se armó, pero no hay lugar para guardarlo acá. Quedó en pantalla: bajalo ahora y después seguí con la fila.`;
                break;
            }
        }
    } finally {
        document.getElementById('fila-oscura')?.remove();
        for (const x of fila) if (x.estado === 'armando') x.estado = 'espera';
        const cancelada = corriendo.cancelada, listos = van.filter((x) => x.estado === 'listo').length, fallaron = van.filter((x) => x.estado === 'fallo');
        corriendo = null;
        avisar();
        avisoAlTerminar(cancelada && !listos ? 'cancelado' : fallaron.length || freno ? 'mal' : 'bien', `La fila: ${listos} de ${van.length}`);
        if (freno) cartelAviso(freno);
        else {
            if (!cancelada || listos) location.hash = '#/armados';
            const armados = listos === 1 ? 'Se armó 1 video' : `Se armaron ${listos} videos`;
            if (fallaron.length) cartelAviso(`${armados} de ${van.length}. No se pudo con: ${fallaron.map((x) => `${x.titulo} (${x.nota})`).join('; ')}`);
            else if (cancelada) cartelAviso(listos ? `La fila se canceló. ${armados}: ${listos === 1 ? 'quedó guardado' : 'quedaron guardados'}.` : 'La fila se canceló. No se armó ninguno.');
        }
    }
}
