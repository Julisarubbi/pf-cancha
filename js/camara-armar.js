// La pantalla de cortes: el sonido al mirar (los efectos encima del video) y armar el video terminado, o cambiarle solo el sonido.
// Es una parte de la pantalla de cortes (js/camara-pantalla.js), que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la
// base (js/camara-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { cambiarRonda } from './rondas.js';
import { sello, textoFalta } from './rondas-pantalla.js';
import { armarSobreCamara, MOTIVO, cambiarSonido, pesoPorSegundo } from './camara.js';
import { faltanDe } from './rondas-base.js';
import { megas } from './espacio.js';
import * as CO from './camara-cortes.js';
import { muestrasDePista, soloEnviar, bajarArchivo, compartirArchivo } from './sonidos.js';
import * as SU from './subtitulos.js';
import { NOTA_EFECTOS, s, borrarClave, guardarClave, minutos, CLAVE_ARMANDO, graficaEn, losSubs, loQueVa, efectosDelTerminado, sonidoCambio, traerArmado, pantalla, cuadro, cursor, entre, leerClave, CLAVE_RINDE } from './camara-base.js';
import { dibujarLogo } from './camara-logo.js';
import { conDedo, irASolapa } from './camara-elegir.js';
import { recordarFrase } from './camara-subtitulos.js';
import { vaciarVideo } from './comun.js';
import { cartelPregunta } from './cartel.js';
import { cuidarSalida } from './guardia.js';
import { anotarArmado } from './reporte.js';
import { guardarArmado } from './armados.js';
import { huellaEstable, mirarSuelto } from './grafica-quieta.js';
import { comoAvisa, ponerAviso, hayNotificaciones, cambiarNotificacion, avisoAlEmpezar, avisoAlAvanzar, avisoAlTerminar } from './aviso-armado.js';
import { tituloDe } from './juegos-ronda.js';

// ---------- El sonido, al mirar ----------

export const botonEfectos = () => `<button class="ronda-chico cam-solo-efectos" data-cam="solo-efectos">${conDedo() ? 'Enviar' : 'Bajar'} solo los efectos</button><p class="ronda-nota" data-efectos-nota>${NOTA_EFECTOS}</p>`;

// ---------- Armar ----------
// Mientras arma, la pantalla queda oscura (PF, 31/12/2026: que gaste menos batería): negro, con el avance y dos botones. En los
// iPhone con pantalla OLED, lo negro casi no gasta. Va adentro de la página, así gira con ella y se va cuando se sale.
const tiempoDe = (ms) => {
    const seg = Math.max(1, Math.round(ms / 1000));
    return seg < 60 ? `${seg} s` : `${Math.floor(seg / 60)} min ${String(seg % 60).padStart(2, '0')} s`;
};
function ponerOscura(yo) {
    document.getElementById('cam-oscura')?.remove();
    const o = Object.assign(document.createElement('div'), { id: 'cam-oscura', className: 'cam-oscura' });
    o.innerHTML = `<div class="cam-oscura-caja" role="status">
<p class="cam-oscura-titulo" id="cam-oscura-titulo">Armando el video</p>
<p class="cam-oscura-por" id="cam-por">0 %</p>
<div class="ronda-avance"><i id="cam-avance" style="width:0%"></i></div>
<p class="ronda-tiempo" id="cam-tiempo"></p>
<p class="cam-oscura-freno" id="cam-oscura-freno" role="status" hidden>${conDedo() ? 'El celular' : 'La compu'} va más lento que al empezar${conDedo() ? ' (puede estar caliente)' : ''}: sigue armando, pero va a tardar más.</p>
<p class="cam-oscura-nota">${conDedo() ? 'La pantalla queda oscura para gastar menos batería. Si salís de la app, el armado se frena y sigue cuando vuelvas.' : 'Podés usar otras ventanas o minimizar esta: el armado sigue.'}</p>
<div class="cam-oscura-botones"><button class="cam-oscura-boton" data-oscura="pausar">Pausar</button><button class="cam-oscura-boton" data-oscura="cancelar">Cancelar</button></div>
<div class="cam-oscura-avisos"><button class="cam-oscura-texto" data-oscura="sonido"></button>${hayNotificaciones() ? '<button class="cam-oscura-texto" data-oscura="noti"></button>' : ''}<p class="cam-oscura-nota" id="cam-oscura-aviso" role="status"></p></div>
</div>`;
    // Lo de abajo no se entera de lo que se toca acá.
    for (const que of ['pointerdown', 'pointerup', 'touchstart', 'mousedown', 'dblclick']) o.addEventListener(que, (e) => e.stopPropagation());
    o.onclick = async (e) => {
        e.stopPropagation();
        const que = e.target.closest('[data-oscura]')?.dataset.oscura;
        if (que === 'pausar') {
            yo.pausado = !yo.pausado;
            return pintarOscura(yo);
        }
        // El aviso al terminar (js/aviso-armado.js): el sonido, y en la compu la notificación.
        if (que === 'sonido') {
            ponerAviso({ sonido: !comoAvisa().sonido });
            if (comoAvisa().sonido) avisoAlEmpezar(); // recién prendido, desde este toque
            return pintarOscura(yo);
        }
        if (que === 'noti') {
            const porque = await cambiarNotificacion();
            if (o.isConnected) o.querySelector('#cam-oscura-aviso').textContent = porque;
            return pintarOscura(yo);
        }
        // Cancelar tira lo armado: se pregunta antes (PF, 31/12/2026: que no se pierda por tocar sin querer). Mientras, sigue armando.
        if (que !== 'cancelar') return;
        if (yo.enFila) {
            if (!(await cartelPregunta('¿Cancelar la fila? Se pierde lo que lleva armado de este video. Los que ya se armaron quedan guardados, y los que faltan siguen en la fila.', { si: 'Cancelar la fila', no: 'Seguir armando', peligro: true }))) return;
            yo.enFila.cancelar?.();
            yo.cancelar = true;
        } else if (await cartelPregunta('¿Cancelar el armado? Se pierde lo que lleva armado: después hay que armarlo de nuevo.', { si: 'Cancelar el armado', no: 'Seguir armando', peligro: true })) yo.cancelar = true;
    };
    (yo.app?.querySelector('.cam-pagina') ?? document.body).append(o);
    pintarOscura(yo);
}
function pintarOscura(yo) {
    const o = document.getElementById('cam-oscura');
    if (!o) return;
    const [por, cuanto = ''] = textoFalta(yo).split(' · ');
    o.classList.toggle('en-pausa', Boolean(yo.pausado));
    o.querySelector('#cam-oscura-titulo').textContent = yo.pausado ? 'En pausa' : yo.mirando !== null && yo.mirando !== undefined ? 'Mirando qué cambió' : yo.deQue === 'prueba' ? 'Armando la prueba' : `${yo.enFila ? `Armando el video ${yo.enFila.n} de ${yo.enFila.de}` : 'Armando el video'}${yo.soloLoQueCambio ? ': solo lo que cambió' : ''}`;
    o.querySelector('#cam-por').textContent = por;
    o.querySelector('#cam-avance').style.width = `${Math.round((yo.avance ?? 0) * 100)}%`;
    o.querySelector('#cam-tiempo').textContent = yo.pausado ? (conDedo() ? 'Podés bloquear el celular o usar otra app. Al volver, tocá «Seguir».' : 'Tocá «Seguir» para continuar.') : cuanto;
    o.querySelector('[data-oscura="pausar"]').textContent = yo.pausado ? 'Seguir' : 'Pausar';
    o.querySelector('#cam-oscura-freno').hidden = !yo.frenado || Boolean(yo.pausado);
    const aviso = comoAvisa(), noti = o.querySelector('[data-oscura="noti"]');
    o.querySelector('[data-oscura="sonido"]').textContent = `Sonido al terminar: ${aviso.sonido ? 'sí' : 'no'}`;
    if (noti) noti.textContent = `Notificación al terminar: ${aviso.noti ? 'sí' : 'no'}`;
    avisoAlAvanzar(por);
}
// ¿Se frenó el aparato? (PF, 31/12/2026: «cuando el iPhone se calienta, baja la velocidad solo… la app no puede leer la
// temperatura, pero sí notar que va más lento que al empezar y avisarte».) Se mira lo que tarda cada cuadro sin contar la
// gráfica (que depende de cuánto se mueve) ni las pausas: leer la cámara, dibujarla, armar el cuadro y esperar al compresor.
// Una marca cada 60 cuadros; el ritmo del comienzo es el de los cuadros 60 a 240 (el arranque no cuenta), y se compara con el
// de los últimos 180. Si tarda más de una vez y media (y más de 4 ms por cuadro), se avisa en la pantalla oscura mientras dure,
// y queda anotado cuánto llegó a frenarse.
const FRENO = 1.6;
const veces = (x) => x.toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
function mirarRitmo(yo, e) {
    if (!e?.cuadros) return;
    const R = (yo.ritmo ??= { marcas: [], base: 0, peor: 0 }), ms = e.leer + e.camara + e.cuadro + e.espera;
    if (R.marcas.length && e.cuadros - R.marcas.at(-1).n < 60) return;
    R.marcas.push({ n: e.cuadros, ms });
    if (R.marcas.length < 8) return;
    const tramo = (a, b) => (b.ms - a.ms) / Math.max(1, b.n - a.n);
    R.base ||= tramo(R.marcas[1], R.marcas[4]);
    const ahora = tramo(R.marcas.at(-4), R.marcas.at(-1)), veces = R.base > 0 ? ahora / R.base : 0;
    yo.frenado = veces > FRENO && ahora - R.base > 4 ? veces : 0;
    R.peor = Math.max(R.peor, yo.frenado);
}
// Cuando se armó solo lo que cambió (js/tramos-video.js): cuánto del video hubo que armar de nuevo, para «Se armó en…».
function deLoQueCambio(hecho) {
    const p = hecho.parcial, cps = hecho.etapas?.cps || 30;
    if (!p) return '';
    if (!p.cuadros) return ': la imagen no cambió, así que se copió del armado anterior';
    return `: se volvió a armar solo lo que cambió, ${minutos(p.cuadros / cps)} de ${minutos(p.deCuadros / cps)}`;
}
// Lo que queda anotado de cada armado, para «Reportar un problema»: cuánto tardó y en qué se fue el tiempo.
function anotarElArmado(r, dura, hecho, cuenta, rotulo = '', freno = 0, marca = 0, tapada = '') {
    const e = hecho.etapas ?? {}, seg = (ms) => `${Math.round((ms ?? 0) / 100) / 10} s`, total = (e.total ?? 0) - (e.pausa ?? 0);
    anotarArmado([
        `${rotulo}${r.juego} · ${e.ancho} × ${e.alto} a ${e.cps} · video de ${minutos(dura)} · tardó ${tiempoDe(total)} (${(total / 1000 / Math.max(0.1, dura)).toFixed(2)} veces lo que dura)`,
        `${hecho.forma}${hecho.parcial ? ` · solo lo que cambió: ${hecho.parcial.armados} de ${hecho.parcial.de} tramos, ${hecho.parcial.cuadros} de ${hecho.parcial.deCuadros} cuadros (mirar ${seg(e.mirar)})` : e.entero ? ` · entero: ${e.entero}` : ''} · ${e.cuadros ?? '?'} cuadros · gráfica: ${cuenta?.quietos ?? '?'} quietos, ${cuenta?.dibujados ?? '?'} dibujados${cuenta?.dudosos ? `, ${cuenta.dudosos} sin mirar` : ''}`,
        `leer ${seg(e.leer)}, cámara ${seg(e.camara)}, gráfica ${seg(e.grafica)}, cuadro ${seg(e.cuadro)}${e.huella ? ` (huella ${seg(e.huella)})` : ''}, espera ${seg(e.espera)}, sonido ${seg(e.sonido)}`,
        `${e.retomadas ? `retomado ${e.retomadas} ${e.retomadas === 1 ? 'vez' : 'veces'} (${(e.motivos ?? []).join('; ')})` : 'sin interrupciones'}${e.pausa ? ` · en pausa ${seg(e.pausa)}` : ''}${freno ? ` · se frenó: llegó a tardar ${veces(freno)} veces lo del comienzo por cuadro` : ''}${tapada} · ${(hecho.archivo.size / 1e6).toFixed(1)} MB`
    ].join(' · '), marca);
}
// Lo mismo para un armado que no terminó, o que todavía está en marcha (PF, 31/12/2026: de un armado cancelado no quedaba nada
// anotado). Se anota al empezar y se pisa cada 5 segundos, al taparse la página y al final: si la página se cierra en el medio
// (el iPhone, cuando no le alcanza la memoria o la app queda atrás mucho rato), queda lo último que se supo.
//   yo.anotado: la marca del renglón · yo.reloj: cuándo empezó · yo.tapadas: [{ desde, hasta }] cada vez que la página quedó atrás
function tapadaComo(yo) {
    const t = yo.tapadas ?? [];
    if (!t.length) return '';
    const total = t.reduce((a, x) => a + ((x.hasta || Date.now()) - x.desde), 0);
    return ` · la app quedó atrás ${t.length === 1 ? '1 vez' : `${t.length} veces`} (${Math.round(total / 1000)} s${t.at(-1).hasta ? '' : ', y sigue atrás'})`;
}
function anotarComoVa(yo, como) {
    const e = yo.etapas, seg = Math.round((Date.now() - yo.reloj) / 1000), por = Math.floor((yo.avance ?? 0) * 100);
    yo.anotado = anotarArmado([
        `${yo.rotulo}${yo.ronda.juego} · ${yo.tamano}`,
        como ?? `en marcha: iba por el ${por} % a los ${seg} s (si quedó así, la página se cerró antes de terminar)`,
        ...(como ? [`al ${por} %, a los ${seg} s`] : []),
        ...(e?.cuadros ? [`${e.cuadros} cuadros`] : []),
        ...(e?.retomadas ? [`retomado ${e.retomadas} ${e.retomadas === 1 ? 'vez' : 'veces'} (${(e.motivos ?? []).join('; ')})`] : [])
    ].join(' · ') + (yo.pausado ? ' · en pausa' : '') + tapadaComo(yo), yo.anotado);
}
// ---------- La revisión antes de armar ----------
// Lo que obligaría a armar de nuevo, dicho antes de esperar (PF, 31/12/2026: «al tocar ARMAR, la app mira lo típico que obliga a
// repetir… te lo dice antes, no después de esperar»). Devuelve los avisos, uno por renglón; sin avisos, se arma directo.
//   · Lo que le falta a la gráfica (la foto o la gráfica de alguno): lo dice su juego (`faltan`, en js/juegos-ronda.js).
//   · Una respuesta que quedó en un pedazo sacado: la gráfica la muestra justo en el corte (o desde el primer cuadro, o al final).
//   · El sonido: el video no tiene, o su volumen está en 0.
//   · La gráfica que no se pudo ubicar sola con el sonido.
//   · El lugar: una página no puede ver cuánto lugar libre tiene el aparato, solo cuánto le queda de lo que el navegador le
//     deja usar. Si el video no entra ahí, se avisa (PF: «mirar si hay lugar antes de empezar»).
const enLista = (x) => (x.length < 2 ? x.join('') : `${x.slice(0, -1).join(', ')} y ${x.at(-1)}`);
const pesoQueSale = () => (pesoPorSegundo(s.camara, s.calidad === '4k', 1 / cuadro()) * CO.cuantoDura(loQueVa())) / 8;
async function avisosAntesDeArmar() {
    const avisos = [], { ronda: r, tramos, corre = 0 } = s;
    const porQue = new Map();
    for (const f of faltanDe(r)) porQue.set(f.que, [...(porQue.get(f.que) ?? []), f.nombre]);
    for (const [que, nombres] of porQue) avisos.push(nombres.length === 1 ? `A ${nombres[0]} le falta ${que}.` : `Les falta ${que} a ${enLista(nombres.slice(0, 4))}${nombres.length > 4 ? ` y ${nombres.length - 4} más` : ''}.`);
    const quedan = tramos ? CO.loQueSale(tramos) : [];
    if (quedan.length) {
        const afuera = r.aciertos.map((a, i) => ({ n: i + 1, t: a.momento + corre })).filter((x) => Number.isFinite(x.t) && !quedan.some((p) => x.t >= p.desde - 0.02 && x.t <= p.hasta + 0.02));
        const antes = afuera.filter((x) => x.t < quedan[0].desde), despues = afuera.filter((x) => x.t > quedan.at(-1).hasta), medio = afuera.filter((x) => !antes.includes(x) && !despues.includes(x));
        const decir = (v, una, varias) => v.length && avisos.push(v.length === 1 ? `La respuesta ${v[0].n} quedó ${una}` : `Las respuestas ${enLista(v.map((x) => x.n))} quedaron ${varias}`);
        decir(medio, 'en un pedazo que sacaste: en el video aparece justo en el corte.', 'en pedazos que sacaste: en el video aparecen justo en el corte.');
        decir(antes, 'antes de donde empieza el video: va a estar puesta desde el primer cuadro.', 'antes de donde empieza el video: van a estar puestas desde el primer cuadro.');
        decir(despues, 'después de donde termina el video: casi no se va a ver.', 'después de donde termina el video: casi no se van a ver.');
    }
    if (!s.camara?.sonido) avisos.push('Este video no tiene sonido: va a salir sin la voz del hincha.');
    else if (s.vol.camara === 0) avisos.push('El volumen del video está en 0: no se va a escuchar lo que dice el hincha.');
    if (['sin-sonido', 'no-encontrado'].includes(s.como)) avisos.push('La gráfica no se pudo ubicar sola con el sonido: fijate que aparezca justo cuando dice la primera respuesta.');
    try {
        const e = await navigator.storage?.estimate?.(), libre = e?.quota ? e.quota - (e.usage ?? 0) : null, peso = pesoQueSale();
        if (libre !== null && peso * 1.15 > libre) avisos.push(`Queda poco lugar para PF Cancha en ${conDedo() ? 'este celular' : 'esta compu'}: el video pesa unos ${megas(peso)} y quedan ${megas(Math.max(0, libre))}. Puede no guardarse: liberá lugar (por ejemplo, en «Videos armados») o bajalo apenas termine.`);
    } catch {
        /* el navegador no lo dice */
    }
    return avisos;
}
// Pregunta si hay algo para mirar. Con los mismos avisos que ya se aceptaron en esta ronda, no pregunta de nuevo.
async function seguirConAvisos(yo) {
    const avisos = await avisosAntesDeArmar().catch(() => []), firma = avisos.join('|');
    if (s !== yo || !avisos.length || yo.avisosVistos === firma) return s === yo;
    const si = await cartelPregunta(`Antes de armar, mirá esto.\n\n${avisos.map((a) => `• ${a}`).join('\n\n')}`, { si: 'Armar igual', no: 'Revisar' });
    if (si && s === yo) yo.avisosVistos = firma;
    return si && s === yo;
}

// El terminado queda guardado en el aparato hasta que se baja (js/armados.js; PF, 31/12/2026): si se sale sin bajarlo, no hay
// que armarlo de nuevo. Si no entra, se dice. Armar de nuevo (o cambiarle el sonido) pisa el anterior.
// Devuelve cómo quedó: 'si', 'lugar' (no entra) o 'no'.
async function guardarEnLaApp(yo, hecho) {
    const r = yo.ronda, como = await guardarArmado(yo.id, hecho.archivo, { texto: hecho.texto, titulo: tituloDe(r), hincha: r.nombre || '', ...(hecho.tramos ? { tramos: hecho.tramos } : {}) }); // (con sus tramos, para armar de nuevo solo lo que cambie)
    hecho.enLaApp = como || 'si';
    if (s !== yo) return hecho.enLaApp;
    await traerArmado().catch(() => {});
    if (s === yo && s.hecho === hecho) pantalla.pintarEnLaApp();
    return hecho.enLaApp;
}
// Un pedazo del terminado, de `desde` a `hasta` (en segundos del terminado): las partes de la cámara que lo arman, cada una
// con `de`, de cuál de las partes de siempre viene.
function recorte(partes, desde, hasta) {
    const out = [];
    let va = 0;
    partes.forEach((p, de) => {
        const largo = p.hasta - p.desde, a = Math.max(0, desde - va), b = Math.min(largo, hasta - va);
        if (b - a > 0.01) out.push({ desde: p.desde + a, hasta: p.desde + b, de });
        va += largo;
    });
    return out;
}
// Arma el video. Con `prueba` ({ desde, hasta, calidad }, en segundos del terminado) arma solo ese pedazo, para mirarlo o para
// medir cuánto tarda este aparato: no pasa por la revisión, no queda como el video de la ronda ni guardado, y no avisa al
// terminar. Con `fila` ({ n, de, calidad, cancelar }), es uno de la fila de armados (js/fila-armados.js): la revisión no
// pregunta (lo que diría va en `avisos`) y el aviso lo da la fila, al final. Devuelve { segundos (lo que tardó, sin las
// pausas), dura, archivo, ancho, alto, avisos, guardado (una promesa: cómo quedó guardado) }, o null si no se armó.
async function armar({ otroCamino = false, prueba = null, fila = null, deCero = false } = {}) {
    if (s.armando || s.revisando) return null;
    const yo = s, { ronda: r, juego } = s, calidad = prueba?.calidad ?? fila?.calidad ?? s.calidad;
    s.video.pause();
    let avisos = [];
    if (fila) {
        avisos = await avisosAntesDeArmar().catch(() => []);
        if (s !== yo) return null;
        if (s.hecho) volverAAjustar();
    } else if (!prueba) {
        avisoAlEmpezar(); // en este mismo toque: el sonido de que terminó (js/aviso-armado.js)
        // La revisión antes de armar: si hay algo para mirar, pregunta; con «Revisar», no arma.
        s.revisando = true;
        const sigue = await seguirConAvisos(yo);
        yo.revisando = false;
        if (!sigue) return avisoAlTerminar('cancelado'), null;
        if (s.hecho) volverAAjustar();
    }
    let salio = 'mal', medida = null;
    Object.assign(s, { armando: true, deQue: prueba ? 'prueba' : 'video', enFila: fila, ritmo: null, frenado: 0, etapas: null, mirando: null, soloLoQueCambio: null, tapadas: [], anotado: 0, reloj: Date.now(), ultimaNota: Date.now(), rotulo: prueba ? 'prueba · ' : fila ? `fila ${fila.n} de ${fila.de} · ` : '', tamano: calidad === '4k' ? '2160 × 3840' : '1080 × 1920', cancelar: false, pausado: false, avance: 0, falta: null, activo: 0, ultimoAvance: performance.now(), empezo: performance.now(), error: '', error4k: false, seCorto: false });
    // Si el celular cierra la página en el medio (en el iPhone, cuando el 4K no entra en la memoria), no hay error que atajar: queda
    // anotado que se estaba armando, y al volver a entrar se avisa y se ofrece el 1080.
    guardarClave(CLAVE_ARMANDO, { id: s.id, calidad, hora: Date.now() });
    document.getElementById('cam-caja').classList.add('armando');
    pantalla.pintarPanel();
    ponerOscura(yo);
    // Irse de la pantalla (o cerrar la pestaña) en pleno armado tira lo hecho: se pregunta antes (js/guardia.js).
    const soltar = cuidarSalida(() => cartelPregunta(fila ? '¿Salir y cancelar la fila? Se pierde lo que lleva armado de este video; los que ya se armaron quedan guardados.' : '¿Salir y cancelar el armado? Se pierde lo que lleva armado: después hay que armarlo de nuevo.', { si: 'Salir', no: 'Seguir armando', peligro: true }));
    const alCerrar = (e) => {
        e.preventDefault();
        e.returnValue = '';
    };
    addEventListener('beforeunload', alCerrar);
    // Lo que va pasando queda anotado para «Reportar un problema»: también si se cancela, falla o la página se cierra.
    anotarComoVa(yo);
    const alTapar = () => {
        if (document.visibilityState === 'hidden') yo.tapadas.push({ desde: Date.now(), hasta: 0 });
        else if (yo.tapadas.length && !yo.tapadas.at(-1).hasta) yo.tapadas.at(-1).hasta = Date.now();
        anotarComoVa(yo);
    };
    document.addEventListener('visibilitychange', alTapar);
    try {
        await juego.preparar(r);
        const subs = losSubs();
        if (subs.length) await SU.cargarLetra(), recordarFrase();
        const [ancho, alto] = calidad === '4k' ? [2160, 3840] : [1080, 1920];
        const vol = s.vol.efectos;
        const todas = loQueVa(), { tramos, sobra, gancho } = s, entero = efectosDelTerminado(vol);
        // Lo que se arma: todo, o el pedazo de prueba. `de(i)`: de cuál de las partes de siempre viene la parte i (la primera, si hay
        // gancho, es el gancho).
        const partes = prueba ? recorte(todas, prueba.desde, prueba.hasta) : todas, de = (i) => (prueba ? partes[i].de : i);
        const dura = prueba ? CO.cuantoDura(partes) : entero.dura;
        const eventos = prueba ? entero.eventos.filter((e) => e.t >= prueba.desde - 1e-6 && e.t < prueba.hasta).map((e) => ({ ...e, t: e.t - prueba.desde })) : entero.eventos;
        const pista = vol && eventos.length ? await muestrasDePista(eventos, dura) : null;
        const hojas = {}, grafica = graficaEn(hojas);
        // Lo que va encima de la cámara y de la gráfica: el logo y los subtítulos. Es una sola función para dibujarlo y para
        // sacar su huella: lo nuevo que se dibuje acá va adentro, así entra solo en la huella (ver CLAUDE.md).
        const encima = (x, t, enGancho) => {
            dibujarLogo(x, ancho, alto);
            if (!enGancho) for (const sub of subs) SU.dibujarSubtitulo(x, sub, t, ancho, alto);
        };
        // La huella de lo que lleva cada cuadro sobre la cámara (la gráfica y lo de encima), para armar de nuevo solo lo que
        // cambió (js/tramos-video.js). Lo de encima se mira con el espía, sin dibujar nada.
        const firmar = (t, i, ya) => {
            const enGancho = Boolean(gancho) && !de(i), g = grafica.huella(t, ancho, alto, enGancho, ya);
            if (g === null) return null;
            const e = huellaEstable(mirarSuelto(ancho, alto, (x) => encima(x, t, enGancho)));
            return e && `${g}|${e}`;
        };
        // El armado anterior de esta ronda que quedó guardado (js/armados.js): de ahí se copian los tramos que no cambiaron.
        const anterior = !prueba && !deCero && !otroCamino && s.armado?.tramos ? { archivo: s.armado.archivo, tramos: s.armado.tramos } : null;
        const hecho = await armarSobreCamara({
            archivo: s.archivo, camara: s.camara, partes, ancho, alto, otroCamino,
            nombre: `${prueba ? 'prueba' : 'terminado'}-${r.juego}-${sello(r.fecha)}${calidad === '4k' ? '-4k' : ''}`,
            efectos: pista && { ...pista, t: 0 }, volumen: s.vol.camara, sujeta: vol > 1, color: s.color,
            escala: (t, i) => (gancho && !de(i) ? CO.encajar(CO.valorEn(gancho, t), sobra) : CO.escalaEn(tramos, t, sobra)),
            dibujar: (c, t, i) => {
                const enGancho = Boolean(gancho) && !de(i);
                grafica(c, t, ancho, alto, enGancho);
                encima(c, t, enGancho);
            },
            cortar: () => yo.cancelar || yo.cortado,
            pausado: () => yo.pausado,
            firmar: prueba ? null : firmar, anterior,
            alEmpezarTramo: () => hojas.capa?.deCero(),
            alPlanear: (plan) => {
                yo.soloLoQueCambio = plan;
                pintarOscura(yo);
            },
            alAvanzar: (x, etapas, fase) => {
                if (fase === 'mirando') {
                    yo.mirando = x;
                    return pintarOscura(yo);
                }
                yo.mirando = null;
                yo.etapas = etapas;
                if (!yo.soloLoQueCambio) mirarRitmo(yo, etapas); // (armando por pedazos, el ritmo va a los saltos: no dice nada)
                // Cuánto falta, por lo que tardó hasta acá sin contar la pausa ni el rato en que la página estuvo congelada.
                const ahora = performance.now(), paso = ahora - yo.ultimoAvance;
                if (paso < 3000) yo.activo += paso;
                yo.ultimoAvance = ahora;
                yo.avance = x;
                if (Date.now() - yo.ultimaNota > 5000) {
                    yo.ultimaNota = Date.now();
                    anotarComoVa(yo);
                }
                if (x >= 0.05 && yo.activo > 3000 && (!yo.falta || ahora - yo.falta.cuando > 1000)) yo.falta = { segundos: (yo.activo * (1 - x)) / x / 1000, cuando: ahora };
                pintarOscura(yo);
            }
        }).finally(() => borrarClave(CLAVE_ARMANDO));
        anotarElArmado(r, dura, hecho, hojas.capa?.cuenta, yo.rotulo, yo.ritmo?.peor ?? 0, yo.anotado, tapadaComo(yo));
        salio = 'bien';
        const tardo = (hecho.etapas?.total ?? 0) - (hecho.etapas?.pausa ?? 0);
        medida = { segundos: tardo / 1000, dura, archivo: hecho.archivo, ancho, alto, avisos, guardado: null };
        if (s === yo && !prueba) {
            s.hecho = { ...hecho, texto: `${ancho} × ${alto}, ${minutos(dura)}`, vol: { ...s.vol }, grafica: { ...hojas.capa?.cuenta }, tardo: tiempoDe(tardo) + deLoQueCambio(hecho) };
            r.video = true;
            cambiarRonda(s.id, { video: true }).catch(() => {});
            medida.guardado = guardarEnLaApp(yo, s.hecho);
            // El terminado, para mirarlo ahí mismo.
            s.urlHecho = URL.createObjectURL(hecho.archivo);
            const v = Object.assign(document.createElement('video'), { id: 'cam-hecho', controls: true, playsInline: true, preload: 'auto', src: s.urlHecho });
            document.getElementById('cam-caja').append(v);
        }
    } catch (e) {
        borrarClave(CLAVE_ARMANDO);
        if (e?.codigo === MOTIVO.CANCELADO) salio = 'cancelado';
        anotarComoVa(yo, salio === 'cancelado' ? `cancelado ${yo.cortado ? 'al salir de la pantalla' : fila ? 'con «Cancelar la fila»' : 'con «Cancelar»'}` : `falló: ${String(e?.codigo ?? e?.name ?? '')} ${String(e?.message ?? e).slice(0, 160)}`.trim());
        if (s === yo && e?.codigo !== MOTIVO.CANCELADO) {
            console.warn('No se pudo armar el video con la cámara.', e);
            s.error = e?.codigo === MOTIVO.NO_PUEDE && calidad === '4k'
                ? 'Este equipo no pudo armarlo en 4K. Cerrá otras apps y probá de nuevo, o armalo en 1080.'
                : 'No se pudo armar el video. Cerrá otras apps, fijate que haya lugar y probá de nuevo.';
            s.error4k = calidad === '4k';
        }
    } finally {
        soltar();
        document.removeEventListener('visibilitychange', alTapar);
        removeEventListener('beforeunload', alCerrar);
        document.getElementById('cam-oscura')?.remove();
        if (!prueba && !fila) avisoAlTerminar(s === yo ? salio : 'cancelado', `${r.nombre || 'Hincha'} · ${tituloDe(r)}`);
    }
    if (s !== yo) return null;
    s.armando = false;
    if (s.error) irASolapa('mas');
    document.getElementById('cam-caja')?.classList.remove('armando');
    s.sinDibujar = true;
    pintarPagina();
    return medida;
}

// ---------- Un pedazo de prueba, y cuánto tarda este aparato ----------
// «Armar 10 segundos de prueba» (PF, 31/12/2026: «armar un pedacito de prueba… en la calidad final, para ver cómo queda de
// verdad antes de armar todo»): los 10 segundos alrededor de donde está el cursor, tal cual van a salir. Se mira ahí mismo, y
// dice cuánto tardaría el video entero a ese ritmo.
async function probar() {
    if (s.armando || s.revisando || !s.dura) return;
    const yo = s, total = CO.cuantoDura(loQueVa()), largo = Math.min(10, total), desde = entre(cursor() - largo / 2, 0, total - largo);
    const m = await armar({ prueba: { desde, hasta: desde + largo } });
    if (s !== yo || !m) return;
    cerrarPrueba();
    const url = URL.createObjectURL(m.archivo), a = m.archivo, entero = (m.segundos / m.dura) * total;
    const enviar = '<button class="limpio-boton" data-prueba="enviar">ENVIAR</button>', bajar = '<button class="limpio-boton" data-prueba="bajar">BAJAR</button>';
    const caja = Object.assign(document.createElement('div'), { id: 'cam-prueba', className: 'cam-prueba' });
    caja.innerHTML = `<div class="cam-prueba-caja" role="dialog" aria-label="La prueba">
<p class="cam-prueba-titulo">Prueba de ${Math.round(m.dura)} segundos · ${m.ancho} × ${m.alto}</p>
<video class="cam-prueba-video" controls playsinline autoplay src="${url}"></video>
<p class="ronda-nota">Es un pedazo del video tal cual va a salir. Se armó en ${tiempoDe(m.segundos * 1000)}: a ese ritmo, el video entero (${minutos(total)}) tarda unos ${tiempoDe(entero * 1000)}.</p>
<div class="limpio-botones"><button class="limpio-boton" data-prueba="cerrar">CERRAR</button>${soloEnviar(a) ? enviar : bajar}</div>
</div>`;
    for (const que of ['pointerdown', 'pointerup', 'touchstart', 'mousedown', 'dblclick', 'keydown']) caja.addEventListener(que, (e) => e.stopPropagation());
    caja.onclick = (e) => {
        e.stopPropagation();
        const que = e.target.closest('[data-prueba]')?.dataset.prueba;
        if (que === 'bajar') return bajarArchivo(a);
        if (que === 'enviar') return void compartirArchivo(a);
        if (que === 'cerrar' || e.target === caja) cerrarPrueba();
    };
    caja.dataset.url = url;
    (s.app?.querySelector('.cam-pagina') ?? document.body).append(caja);
}
function cerrarPrueba() {
    const caja = document.getElementById('cam-prueba');
    if (!caja) return;
    vaciarVideo(caja.querySelector('video'));
    URL.revokeObjectURL(caja.dataset.url);
    caja.remove();
}
// «¿Cuánto tarda en este celular?» (PF, 31/12/2026: «un botón que arma diez segundos y te dice cuánto tardaría un video entero
// en 1080 y en 4K en ese celular»): arma 5 segundos en 1080 y los mismos 5 en 4K, desde donde está el cursor, y guarda cuántas
// veces lo que dura el video tarda cada uno (`pfc:camara:rinde`). Esos pedazos no quedan en ningún lado. Es un cálculo
// aproximado: depende de cuánto se mueve la gráfica en ese pedazo.
async function medir() {
    if (s.armando || s.revisando || !s.dura) return;
    const yo = s, total = CO.cuantoDura(loQueVa()), largo = Math.min(5, total), desde = entre(cursor(), 0, total - largo), rinde = {};
    for (const calidad of ['1080', '4k']) {
        const m = await armar({ prueba: { desde, hasta: desde + largo, calidad } });
        if (s !== yo) return;
        if (!m) break;
        rinde[calidad] = Math.round((m.segundos / m.dura) * 100) / 100;
    }
    if (rinde['1080']) guardarClave(CLAVE_RINDE, { ...rinde, fecha: Date.now(), cps: Math.round(1 / cuadro()) });
    pantalla.pintarPanel();
}
// Lo que se midió, dicho para este video: va en «El video que sale».
export function notaRinde() {
    const x = leerClave(CLAVE_RINDE), total = s.dura && s.tramos ? CO.cuantoDura(loQueVa()) : 0;
    if (!x?.['1080']) return '';
    const cada = (v) => `${veces(v)} ${v === 1 ? 'vez' : 'veces'} lo que dura el video`;
    return `En ${conDedo() ? 'este celular' : 'esta compu'}, más o menos: en 1080 tarda ${cada(x['1080'])}${x['4k'] ? ` y en 4K, ${cada(x['4k'])}` : '; en 4K no se pudo medir'}.${total ? ` Este video (${minutos(total)}): unos ${tiempoDe(x['1080'] * total * 1000)} en 1080${x['4k'] ? ` y ${tiempoDe(x['4k'] * total * 1000)} en 4K` : ''}.` : ''}`;
}
function pintarPagina() {
    document.querySelector('.cam-pagina')?.classList.toggle('hecho', Boolean(s.hecho));
    pantalla.pintarPanel();
}
// Con el video ya armado, le cambia solo el sonido (el volumen de la cámara y el de los efectos): la imagen queda como está. Lo demás
// no puede haber cambiado: con el video armado, la pantalla no deja tocar nada más.
async function soloElSonido() {
    if (!s.hecho?.vol || s.armando || s.cambiandoSonido || !sonidoCambio()) return;
    const yo = s, antes = s.hecho, r = s.ronda;
    Object.assign(s, { cambiandoSonido: true, errorSonido: '' });
    document.getElementById('cam-hecho')?.pause();
    pantalla.pintarPanel();
    try {
        await s.juego.preparar(r);
        const vol = s.vol.efectos, camara = s.vol.camara, partes = loQueVa(), { eventos, dura } = efectosDelTerminado(vol);
        const pista = vol && eventos.length ? await muestrasDePista(eventos, dura) : null;
        const hecho = await cambiarSonido({
            terminado: antes.archivo, archivo: s.archivo, camara: s.camara, partes, nombre: antes.archivo.name.replace(/\.mp4$/, ''),
            efectos: pista && { ...pista, t: 0 }, volumen: camara, sujeta: vol > 1
        });
        if (s !== yo || s.hecho !== antes) return;
        // Sin compresor de sonido (pasa en algunos navegadores) no hay mezcla nueva: el video queda como estaba, y se dice.
        if (hecho.sinEfectos) throw Object.assign(new Error('sin compresor de sonido'), { sinCompresor: true });
        s.hecho = { ...antes, ...hecho, vol: { camara, efectos: vol }, sonidoCambiado: true, enLaApp: undefined };
        guardarEnLaApp(yo, s.hecho);
        const v = document.getElementById('cam-hecho'), t = v?.currentTime ?? 0;
        if (s.urlHecho) URL.revokeObjectURL(s.urlHecho);
        s.urlHecho = URL.createObjectURL(hecho.archivo);
        if (v) {
            v.src = s.urlHecho;
            if (t) v.currentTime = t;
        }
    } catch (e) {
        if (s !== yo) return;
        if (!e?.sinCompresor) console.warn('No se pudo cambiar solo el sonido.', e);
        s.errorSonido = e?.sinCompresor ? 'Este navegador no puede mezclar el sonido: el video quedó como estaba. En el iPhone hace falta el sistema al día.'
            : 'No se pudo cambiar solo el sonido. El video quedó como estaba: para cambiarlo, tocá «Cambiar algo y armar de nuevo».';
    }
    if (s !== yo) return;
    s.cambiandoSonido = false;
    pantalla.pintarPanel();
}
function volverAAjustar() {
    const hecho = document.getElementById('cam-hecho');
    vaciarVideo(hecho);
    hecho?.remove();
    if (s.urlHecho) URL.revokeObjectURL(s.urlHecho);
    Object.assign(s, { hecho: null, urlHecho: null, sinDibujar: true, errorSonido: '' });
    pintarPagina();
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./camara-base.js).
Object.assign(pantalla, { armar, soloElSonido, volverAAjustar, avisosAntesDeArmar, probar, medir });
