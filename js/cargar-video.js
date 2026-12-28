// Cargar un video ya grabado (PF, 18/12/2026: «además de a jugar, cargar video… a medida que voy escuchándolo lo voy
// anotando»; «que se vea como el de Neymar»: la misma estructura que la pantalla del video de la pirámide y los demás,
// js/categorias.js). La pantalla es una sola; cada juego trae su motor (como los formatos de categorías: un formato es
// un formato): qué botones tiene, cómo se llama lo que aparece, cómo se arma su ronda y cómo se dibuja su tablero.
// A la izquierda el video; a la derecha cómo va quedando el tablero y los pasos; abajo, de punta a punta, la línea de
// tiempo como en CapCut: la onda de todo el video (arriba) y la de cerca (abajo), con el cursor en el medio y las
// marcas, que se arrastran. Uno por uno se marca cuándo aparece (APARECE, opcional) y qué contestó (los botones del
// motor). Si no se marca APARECE, sale solo: el primero, 4 s antes de su respuesta; los demás, 1,5 s después de la
// respuesta anterior. Al guardar queda como ronda con el audio del video (tiempos del video, sin reloj) y se abre en
// la pantalla de marcar.
// Teclado: Espacio reproducir o pausar · ← → un cuadro (con Mayús, 1 s) · ↑ ↓ la marca anterior o la siguiente ·
// A aparece · 1, 2… los botones · ⌫ deshacer · ⌘+ ⌘− acercar o alejar · ⌘Z deshacer y ⌘⇧Z rehacer.
//
// El motor: {
//   juego: 'falta',                      el juego de la ronda (y el principio de su id)
//   rotulo: '¿QUÉ EQUIPO FALTA?',        arriba de la pantalla
//   volver: { texto, hash },             adónde vuelve (las marcas quedan guardadas: ver «Lo que queda»)
//   lista: [...],                        uno por uno, en orden (con nombre; cara(j) da su imagen)
//   cara(j),                             la imagen de cada uno («ahora va» y la lista de arranque)
//   caraLista(j),                        otra para la lista de arranque (opcional)
//   queAparece: 'la carrera',            lo que aparece de cada uno (null: sin APARECE; el que sigue sale con la
//                                        respuesta anterior, como en ¿Se va o se queda?)
//   aparece: { boton, marca },           cómo se le dice, si no es «aparece» (en ¿Quién es más grande?, SE ENCIENDE)
//   botones: [{ cat, texto, color, tecla, letra, detalle }],   letra: el color del texto (opcional; de entrada, blanco);
//                                        detalle: un renglón chico abajo (opcional)
//   medio: { texto, tecla, de(cat), boton(cat) }  un botón que le cambia algo a la última marca (el medio punto de
//                                        «Calificá»): de(cat) da su nueva cat (null: a esa no se puede) y boton(cat), cómo
//                                        se ve (opcional).
//   clase                                la clase de la caja de los botones, si van de otra manera (opcional)
//   elegir: { texto(j), detalle(j), color(j) }  en vez de uno por uno en orden: un botón por cada uno, y se toca el que
//                                        nombró el hincha, en cualquier orden y los que sean (Los últimos 7
//                                        campeones, El Top). Las marcas van con el primer botón de `botones`.
//   libre: { html(ctx), tocar(e, ctx), tecla(k, ctx), de(m), sirve(m) }  en vez de los botones, su propio panel, que
//                                        marca lo que quiera, las veces que quiera y en el orden que sea («Arma y
//                                        comprueba»). Cada marca es { momento, d }, con d lo que le dio el panel;
//                                        de(m): { texto, color }; sirve(m): si una guardada todavía va; deAntes(m), si
//                                        antes iba con `botones`: lo que es ahora una marca de aquellas. ctx: { t, marcas,
//                                        marcar(d), sacar(marca), avisar(texto), pintar() }. `lista` es solo la de arranque.
//                                        de(m) recibe también todas las marcas, en orden. `pegada`: lo menos entre dos
//                                        marcas, si no es 0,15 s (en «5, 4, 3, 2, 1» los números se dicen muy seguido)
//   ancha: true                          en la compu, el panel de marcar más ancho que el tablero (los que tienen muchos
//                                        para tocar: la formación), así entra todo sin bajar
//   momentos: [{ id, texto, tecla, linea }]  botones de un solo momento cada uno (cuándo salen los suplentes); la ronda
//                                        los recibe en `momentos`: { id: segundo }. Con `oculto`, sin botón: uno que ya
//                                        no se marca, pero puede haber quedado en lo que se estaba haciendo
//   cartel: { texto: { sale, seVa }, linea: { sale, seVa }, tecla, atajo, que, ...sus cuentas }  algo que se prende y se apaga las
//                                        veces que se quiera (el cartel LED de la formación): un botón que dice lo que
//                                        toca hacer en ese momento del video. En la línea de tiempo, una franja con sus
//                                        dos puntas, que se corren. Las cuentas (tocar, mover, tramos, esta, limpiar,
//                                        fin, color) son las de su motor (CARTELES, en js/formacion-video.js). La
//                                        ronda los recibe en `carteles`: [{ desde, hasta }]
//   textos: { bajada, nota, paso1, teclas, sola(k), marcada(t) },
//   termina: true                        con el botón TERMINÓ (tecla T): cuándo termina la ronda (los que no dijo se
//                                        destapan ahí); si no se marca, 3 s después del último. Lo usan los de `elegir`
//   tablero: { ancho, alto },
//   ronda({ n, pasos, aciertos, final }) la ronda para dibujar (y, cerrada, para guardar)
//   preparar(r), dibujar(c, t, r),       su motor de video
//   guardar(r)                           lo que se suma a la ronda guardada (opcional)
//   presentacion: { pueden: [{ id, nombre, foto }], normal: [ids], entran(r), desde(r), limite(r) }  las duplas de la
//                                        presentación, que se editan acá (opcional). La ronda recibe `presentacion`,
//                                        los ids en orden, de a dos (null: la de siempre)
//   cambiar(k)                           abre la hoja para cambiar al que va ahora (opcional; hoy, «Mano a mano»)
// La ronda guardada lleva `fin`: el que trae la del motor o, si no trae, 4 s después de `final`.
// }

import { htmlVelocidad, ponerVelocidad, cambiarVelocidad } from './velocidad.js';
import { leerAudioDeArchivo, guardarRonda, conEncuadre, leerRonda, comprimirAudio, nombreNuevo } from './rondas.js';
import { ReproductorSonido, NO_SONO } from './reproductor-sonido.js';
import { recordarCamara } from './camara.js';
import { campoDeVideo, soltarVideo, htmlMarco, videoRecordado, abrirRecordado } from './elegir-video.js';
import { cuadrosDelArchivo } from './cuadros.js';
import { flecha } from './iconos.js';
import { esc, pesoTexto, vaciarVideo, conColorDeClub } from './comun.js';
import { cartelPregunta } from './cartel.js';
import { fv, botonDe, tcCorto, PESADO_V, pintarEstadoV, AL_FINAL, MARGEN_AUDIO, avisarV, CUADRO_V, enMano, ponerVideo, seguir, ponerSeguir, pantalla } from './cargar-video-base.js';
import { pintarPresentacionV, tocarPresentacionV } from './cargar-video-presentacion.js';
import { pintarLibreV, pintarCartelV, anotarV, marcarV, medioV, elegirV, ctxLibreV, momentoV, cartelV, terminaV, apareceV, deshacerV, saltarV, alternarV, acercarV, teclasVideo } from './cargar-video-marcas.js';
import { borradorDeV, borrarBorradorV, guardadaV, ponerBorradorV, lasMarcas, DE_LA_RONDA, huellaDe, guardarBorradorV, salirDelVideo, tiemposDelVideo, rondaDelVideo, ahoraV, irAV, saltarYaV, seCayoV } from './cargar-video-borrador.js';
import { picosV, manejarLejosV, manejarCercaV, dibujarTodoV } from './cargar-video-linea.js';

const iconoPlayV = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>';
const iconoPausaV = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
// ---------- Lo que se ve ----------
function pintarMarcasV() {
    if (!fv) return;
    const n = fv.lista.length, k = fv.marcas.length;
    const caja = document.getElementById('fv-ahora');
    if (caja) {
        const j = fv.lista[k];
        const cara = j ? fv.motor.cara(j) || '' : '';
        const fin = Number.isFinite(fv.termina) ? `Termina en ${tcCorto(fv.termina)} (corré la raya «termina» o deshacela)` : null;
        if (fv.motor.libre) caja.innerHTML = `<span><small>${k === 1 ? '1 MARCA' : `${k} MARCAS`}</small><b>${esc(fv.motor.textos.va?.(fv.marcas, fin) ?? '')}</b><small class="cat-cuando">${fin ?? esc(fv.motor.textos.sola(k))}</small></span>`;
        else if (fv.motor.elegir) caja.innerHTML = `<span><small>${k < n ? 'NOMBRADOS' : 'LISTO'}</small><b>${k} de ${n}</b><small class="cat-cuando">${fin ?? (k < n ? fv.motor.textos.sola(k) : 'Nombró a todos. Tocá «Guardar y ajustar».')}</small></span>`;
        else caja.innerHTML = k < n
            ? `${cara ? `<img src="${cara}" alt="">` : ''}<span><small>${k + 1} DE ${n} · AHORA VA</small><b>${esc(j.nombre)}</b><small class="cat-cuando">${Number.isFinite(fv.aparece[k]) ? fv.motor.textos.marcada(tcCorto(fv.aparece[k])) : fv.motor.textos.sola(k)}</small></span>${fv.motor.cambiar ? '<button type="button" class="ronda-chico fv-cambiar" data-accion="cambiar">Cambiar</button>' : ''}`
            : `<span><small>LISTO</small><b>Los ${n} marcados</b><small class="cat-cuando">Tocá «Guardar y ajustar».</small></span>`;
    }
    const marcas = document.getElementById('fv-marcas');
    if (marcas && fv.motor.libre) marcas.innerHTML = fv.marcas.map((m) => { const x = fv.motor.libre.de(m, fv.marcas); return `<button class="ronda-acierto" data-ir="${m.momento}" style="--club:${x.color}"><b>${esc(x.texto)}</b><small>${esc(x.detalle ?? '')} · ${tcCorto(m.momento)}</small></button>`; }).join('');
    else if (marcas) marcas.innerHTML = fv.marcas.map((m) => `<button class="ronda-acierto" data-ir="${m.momento}" style="--club:${botonDe(m.tipo).color}"><b>${esc(fv.lista[m.k]?.nombre ?? '')}</b><small>${botonDe(m.tipo).texto} · ${tcCorto(m.momento)}</small></button>`).join('');
    for (const b of document.querySelectorAll('[data-cat]')) b.disabled = k >= n || !fv.video;
    // Los botones que cambian con el que va (`enBoton`: su texto y su imagen).
    if (fv.motor.enBoton) for (const b of document.querySelectorAll('.cat-categoria[data-cat]')) {
        const x = k < n ? fv.motor.enBoton(fv.lista[k], b.dataset.cat) : null;
        if (x) b.innerHTML = `<kbd>${botonDe(b.dataset.cat).tecla}</kbd><img src="${esc(x.img)}" alt=""><span>${esc(x.texto)}</span>`;
    }
    for (const b of document.querySelectorAll('[data-elige]')) b.disabled = !fv.video || fv.marcas.some((m) => m.k === Number(b.dataset.elige));
    const ap = document.getElementById('fv-aparece');
    if (ap) ap.disabled = k >= n || !fv.video;
    const te = document.getElementById('fv-termina');
    if (te) te.disabled = !fv.video;
    const me = document.getElementById('fv-medio');
    if (me) {
        const u = fv.marcas.at(-1), a = u ? fv.motor.medio.de(u.tipo) : null;
        me.disabled = !fv.video || a === null;
        me.querySelector('span').textContent = a === null ? fv.motor.medio.texto : `${botonDe(u.tipo).texto} → ${botonDe(a).texto}`;
    }
    for (const b of document.querySelectorAll('[data-momento]')) {
        b.disabled = !fv.video;
        b.classList.toggle('puesto', Number.isFinite(fv.momentos?.[b.dataset.momento]?.t));
    }
    pintarCartelV();
    if (fv.motor.libre) pintarLibreV();
    const g = document.getElementById('fv-guardar');
    if (g) {
        g.disabled = !k || !fv.audio;
        g.textContent = k && k < n && !fv.motor.elegir && !fv.motor.libre ? `GUARDAR ${k === 1 ? 'EL PRIMERO' : `LOS ${k}`} Y AJUSTAR` : 'GUARDAR Y AJUSTAR';
    }
    for (const id of ['fv-cortar', 'fv-guardar-arriba']) {
        const b = document.getElementById(id);
        if (b) b.disabled = !k || !fv.audio;
    }
    pintarPresentacionV();
    fv.tableroDibujado = '';
}
function pintarPlayV() {
    const b = document.getElementById('fv-play');
    if (b && fv?.video) b.innerHTML = fv.video.paused ? `${iconoPlayV}Reproducir` : `${iconoPausaV}Pausa`;
}
// `nuevo`: sin mirar las marcas que habían quedado. `previo`: el que estaba abierto, con su audio ya leído. `sigue`: con las
// marcas que ya se habían guardado.
async function elegirVideo(archivo, { nuevo = false, previo = null, sigue = false } = {}) {
    if (!archivo || !fv) return;
    let queda = nuevo ? null : borradorDeV(fv.clave);
    if (queda && !sigue && guardadaV(queda)) {
        // Ya están en su ronda: otro video es otro hincha. Con el mismo, puede ser cualquiera de las dos cosas.
        const mismo = queda.peso === archivo.size;
        if (!mismo || !(await cartelPregunta(`¿Seguís con las marcas de «${queda.ronda.nombre}»? Con este video ya guardaste esa ronda (${cuantasV(queda)}). Podés seguir con esas marcas y sus cortes, o empezar de cero (por ejemplo, con otro hincha).`, { si: 'Seguir con esas', no: 'Empezar de cero', obligatorio: true }))) queda = null;
    } else if (queda && (queda.archivo !== archivo.name || queda.peso !== archivo.size)) {
        // En el iPhone el mismo video puede llegar con otro nombre.
        if (!(await cartelPregunta(`¿Este es el mismo video? Tenías ${cuantasV(queda)} de «${queda.archivo}». Si es el mismo, seguís con esas marcas; si es otro, empezás de cero.`, { si: 'Es el mismo', no: 'Es otro', obligatorio: true }))) queda = null;
    }
    if (fv.url) {
        // Primero se suelta el video que lo estaba mostrando: si sigue andando mientras se pregunta (el cartel de PF Cancha no
        // frena la página, como hacía el del navegador), le quedaba pidiendo datos a una dirección que ya no existe.
        const viejo = document.getElementById('fv-video');
        if (viejo?.src === fv.url) vaciarVideo(viejo);
        URL.revokeObjectURL(fv.url);
    }
    Object.assign(fv, { archivo, url: URL.createObjectURL(archivo), marcas: [], aparece: {}, termina: null, terminaN: 0, orden: 0, momentos: {}, carteles: [], audio: null, picos: null, error: '', errorVideo: false, aviso: '', leyendo: true, historia: null, paso: 0, volverA: 0, presentacion: null, pendiente: null, anduvo: false, caidas: [], sonaba: false, ronda: null, cortes: [], cuadros: previo?.cuadros ?? null });
    if (queda) ponerBorradorV(queda);
    else borrarBorradorV(fv.clave);
    if (previo?.audio) Object.assign(fv, { audio: previo.audio, picos: previo.picos, leyendo: false });
    anotarV();
    pintarPantallaVideo();
    const yo = fv;
    if (!fv.cuadros) cuadrosDelArchivo(archivo).then((c) => {
        if (fv !== yo || yo.archivo !== archivo || !c) return;
        yo.cuadros = c;
        yo.lineaDibujada = yo.tableroDibujado = '';
        pintarMarcasV();
    });
    if (previo?.audio) return;
    try {
        const audio = await leerAudioDeArchivo(archivo);
        if (fv !== yo) return;
        fv.audio = audio;
        fv.picos = { lejos: picosV(audio, 0.02), cerca: picosV(audio, 1 / 240) };
        if (fv.soloSonido) {
            fv.leyendo = false;
            pintarPantallaVideo(); // ya está el sonido: arma su reproductor
        }
    } catch {
        if (fv !== yo) return;
        fv.error = `No se pudo leer el audio de este archivo${archivo.size > PESADO_V ? ` (pesa ${pesoTexto(archivo.size)})` : ''}. Probá con una copia más liviana del mismo video (por ejemplo, exportada en 720p) o solo con su audio.`;
    }
    fv.leyendo = false;
    pintarEstadoV();
    pintarMarcasV();
}
const cuantasV = (b) => `${b.marcas.length} ${b.marcas.length === 1 ? 'marca' : 'marcas'}`;
// `cortar`: en vez de a la ronda, va directo a cortar el video con la gráfica puesta (js/camara-pantalla.js).
async function guardarVideoYAjustar({ cortar = false } = {}) {
    if (!fv?.audio || !fv.marcas.length) return;
    fv.video?.pause();
    const r = rondaDelVideo({ cerrada: true });
    const { pasos, aciertos } = tiemposDelVideo(); // los de la pantalla: cada motor arma su ronda a su manera
    const { frecuencia, muestras } = fv.audio;
    const desde = Math.max(0, Math.floor(Math.min(pasos[0], aciertos[0].momento, Number.isFinite(r.entra) ? r.entra : Infinity) - MARGEN_AUDIO));
    const final = Number.isFinite(fv.termina) ? fv.termina : aciertos.at(-1).momento + AL_FINAL; // el mismo `final` que le llega al motor
    const hasta = Math.min(muestras.length / frecuencia, Math.max(final, fv.motor.cartel?.fin(r) ?? 0) + 4);
    const audio = comprimirAudio({ muestras: muestras.subarray(Math.round(desde * frecuencia), Math.round(hasta * frecuencia)), frecuencia, desde });
    const fecha = Date.now();
    const ronda = { ...r, id: `${fv.motor.juego}-${fecha}`, juego: fv.motor.juego, fecha, pista: null, nombre: await nombreNuevo(fecha), origen: 'video', archivo: fv.archivo.name, fin: r.fin ?? final + 4, eventos: [], video: false, ...(fv.motor.guardar?.(r) ?? {}) };
    // Si estas marcas ya eran de una ronda, es esa misma, corregida (ver «Lo que queda»).
    const huella = huellaDe(ronda), antes = fv.ronda ? await leerRonda(fv.ronda.id).catch(() => null) : null;
    if (antes) {
        const esLaMisma = !antes.borrada && huellaDe(antes) === fv.ronda.huella;
        for (const k of esLaMisma ? DE_LA_RONDA : ['escala', 'posY']) if (antes[k] !== undefined) ronda[k] = antes[k];
        if (antes.camara?.peso === fv.archivo.size) ronda.camara = antes.camara;
        else delete ronda.camara;
        if (antes.cuadros) ronda.cuadros = antes.cuadros;
        else delete ronda.cuadros; // una de antes sigue a 60
        if (huella !== fv.ronda.huella) ronda.video = false; // cambió algo: el video hay que armarlo de nuevo
    }
    const boton = document.getElementById('fv-guardar');
    if (boton) {
        boton.disabled = true;
        boton.textContent = 'GUARDANDO…';
    }
    try {
        await guardarRonda(antes ? ronda : conEncuadre(ronda), audio);
    } catch {
        if (boton) boton.textContent = 'GUARDAR Y AJUSTAR';
        return avisarV('No se pudo guardar la ronda en este navegador (¿falta lugar?).');
    }
    recordarCamara(ronda.id, fv.archivo); // para ponerle la gráfica encima sin volver a elegirlo
    // Ya es una ronda. Las marcas quedan acá, por si hay que volver a corregirlas.
    fv.ronda = { id: ronda.id, nombre: ronda.nombre, huella, marcas: lasMarcas(fv), ...(ronda.cuadros ? { cuadros: ronda.cuadros } : {}) };
    guardarBorradorV();
    fv.guardada = true;
    salirDelVideo();
    location.hash = `#/rondas/${encodeURIComponent(ronda.id)}${cortar ? '/camara' : ''}`;
}
// «Solo el sonido» (PF, 21/12/2026: un .mov del iPhone en HDR iba a los saltos, unos 14 cuadros por segundo): sin el
// video, suena el audio ya leído para la onda con js/reproductor-sonido.js (el <audio> del iPhone no salta bien de a un
// cuadro), así el celular no decodifica la imagen, cada cuadro es exacto y al moverse suena un pedacito del momento.
// Se recuerda en este celular (pfc:cargar-video:solo-sonido).
const CLAVE_SONIDO = 'pfc:cargar-video:solo-sonido';
const soloSonidoGuardado = () => {
    try {
        return localStorage.getItem(CLAVE_SONIDO) === '1';
    } catch {
        return false;
    }
};
function cambiarSoloSonido() {
    const t = ahoraV();
    fv.pendiente = null;
    fv.caidas = [];
    fv.errorVideo = false;
    fv.video?.pause();
    fv.soloSonido = !fv.soloSonido;
    try {
        localStorage.setItem(CLAVE_SONIDO, fv.soloSonido ? '1' : '0');
    } catch {
        /* sin lugar: vale para esta vez */
    }
    pintarPantallaVideo();
    // Al mismo segundo en que estaba.
    const m = fv.video;
    if (!m) return;
    const volver = () => {
        m.currentTime = Math.min(t, Number.isFinite(m.duration) ? m.duration : t);
        fv.lineaDibujada = '';
    };
    if (m.readyState >= 1) volver();
    else m.addEventListener('loadedmetadata', volver, { once: true });
}
const iconoSonido = '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
function pintarPantallaVideo() {
    const app = fv.app;
    fv.soloSonido ??= soloSonidoGuardado();
    const M = fv.motor;
    cancelAnimationFrame(fv.cuadro);
    clearTimeout(fv.dormido);
    fv.dormido = null;
    if (!fv.url) {
        // Antes de elegir el video: qué va a pasar y el botón (y, si quedaron marcas de antes, cuáles).
        const yo = fv, queda = borradorDeV(fv.clave), hecha = guardadaV(queda), aMano = hecha && enMano?.clave === fv.clave;
        // ¿El navegador se acuerda de dónde está ese video? Se fija una vez y, si está, suma el botón.
        if (queda && fv.recordado === undefined) {
            fv.recordado = null;
            videoRecordado(queda.archivo, queda.peso).then((x) => {
                if (!x || fv !== yo || fv.url) return;
                fv.recordado = x;
                pintarPantallaVideo();
            });
        }
        const x = queda ? fv.recordado : null;
        const elCampo = (id, texto, clase) => `<label class="${clase}">${texto}<input type="file" id="${id}" accept="video/*,audio/*" hidden></label>`;
        app.innerHTML = `
<section class="pagina falta-pagina fv-pagina">
  <div class="arriba"><a class="volver" href="${M.volver.hash}">${flecha} ${esc(M.volver.texto)}</a><p class="paso" style="margin:0">${esc(M.rotulo)} · CARGAR VIDEO</p></div>
  <div class="ev-cuerpo">
  ${htmlMarco('fv-archivo')}
  <div class="ev-lado">
  <h1 class="titulo">Cargá el video</h1>
  <p class="bajada">${esc(M.textos.bajada)}</p>
  <div class="ev-caja">
  ${hecha ? `<p class="ev-cual"><b>Ya guardaste «${esc(queda.ronda.nombre)}»</b> con «${esc(queda.archivo)}» (${cuantasV(queda)}). Si querés corregir algo, seguís donde estabas y los cortes del video no se pierden.</p>${aMano || x
      ? '<button type="button" class="ronda-chico" data-seguir>Seguir con esas marcas</button>'
      : elCampo('fv-sigue', 'Elegir ese video y seguir', 'ronda-chico ev-chico')}` : ''}
  ${queda && !hecha ? `<p class="ev-cual"><b>Quedaron ${cuantasV(queda)}</b> de «${esc(queda.archivo)}». ${x ? 'Seguís donde estabas.' : 'Elegí el mismo video y seguís donde estabas.'}</p>` : ''}
  <p class="ronda-nota rojo" id="ev-error" role="alert">${esc(fv.porque ?? '')}</p>
  ${x && !hecha ? '<button type="button" class="boton fv-elegir" data-seguir>Seguir con ese video</button>' : ''}
  ${elCampo('fv-archivo', hecha ? 'Cargar otro video' : x ? 'Elegir otro video' : queda ? 'Elegir el mismo video' : 'Elegir el video', `boton fv-elegir${x && !hecha ? ' gris' : ''}`)}
  ${queda && !hecha ? '<button type="button" class="ronda-texto" data-de-cero>Borrar esas marcas y empezar de cero</button>' : ''}
  <p class="ronda-nota">Si es muy pesado (por ejemplo, 4K largo), mejor una copia en 720p o solo su audio.</p>
  </div>
  <ol class="fv-orden">${fv.lista.map((j, i) => { const cara = (M.caraLista ?? M.cara)(j); return `<li><span class="turno">${i + 1}</span>${cara ? `<img src="${cara}" alt="">` : '<i></i>'}<b>${esc(j.nombre)}</b></li>`; }).join('')}</ol>
  <p class="nota">${esc(M.textos.nota)}</p>
  </div>
  </div>
</section>`;
        const avisar = (porque) => (document.getElementById('ev-error').textContent = porque ?? '');
        const usar = (archivo, porque) => (archivo ? elegirVideo(archivo) : avisar(porque));
        campoDeVideo(document.getElementById('fv-archivo'), usar);
        campoDeVideo(document.getElementById('fv-sigue'), (archivo) => elegirVideo(archivo, { sigue: true }));
        soltarVideo(document.getElementById('ev-marco'), usar, { sonido: true });
        pintarVistaV();
        app.onclick = async (e) => {
            if (e.target.closest('[data-seguir]')) {
                if (aMano) return elegirVideo(enMano.archivo, { previo: enMano, sigue: true });
                return abrirRecordado(x).then((archivo) => fv === yo && elegirVideo(archivo, { sigue: true }), (error) => {
                    if (fv !== yo) return;
                    if (!/permiso/.test(error.message)) fv.recordado = null;
                    fv.porque = error.message;
                    pintarPantallaVideo();
                });
            }
            if (!e.target.closest('[data-de-cero]') || !(await cartelPregunta('¿Borrar esas marcas?'))) return;
            borrarBorradorV(fv.clave);
            pintarPantallaVideo();
        };
        return;
    }
    app.innerHTML = `
<section class="pagina cat-marcar fv-marcar${M.ancha ? ' fv-ancha' : ''}">
  <div class="arriba"><button class="volver" data-volver>${flecha} ${esc(M.volver.texto)}</button><p class="paso cat-paso">${esc(M.rotulo)} · EL VIDEO · <span>${esc(fv.archivo.name)} · ${pesoTexto(fv.archivo.size)}</span></p><p class="marca">PF CANCHA</p></div>
  <div class="cat-cuerpo">
    <div class="cat-izq">
      ${fv.soloSonido
          ? `<div class="cat-pantalla fv-solo-sonido${fv.audio ? ' listo' : ''}" id="fv-pantalla"><span>${iconoSonido}<b>${fv.audio ? 'Solo el sonido' : 'Leyendo el sonido…'}</b><small>${fv.audio ? 'Sin la imagen, va más fluido. Al ir de a un cuadro suena un pedacito.' : 'En un momento aparece la onda.'}</small></span></div>`
          : '<div class="cat-pantalla" id="fv-pantalla"><video id="fv-video" playsinline preload="auto"></video></div>'}
      ${/* El interruptor (PF, 28/12/2026: «no me daba la opción nunca de ver el video»: era un texto gris que no parecía un botón). El elegido, en verde; el otro es el que se toca. */''}<div class="filtros fv-modo" role="group" aria-label="Con la imagen del video o solo con su sonido">
        <button type="button" class="chip${fv.soloSonido ? '' : ' activo'}" aria-pressed="${!fv.soloSonido}"${fv.soloSonido ? ' data-accion="ver"' : ''}>Video</button>
        <button type="button" class="chip${fv.soloSonido ? ' activo' : ''}" aria-pressed="${fv.soloSonido}"${fv.soloSonido ? '' : ' data-accion="ver"'} title="Sin la imagen, va más fluido. Al ir de a un cuadro suena un pedacito.">Solo el sonido</button>
      </div>
    </div>
    <div class="cat-linea">
      <div class="cat-transporte">
        <button class="ronda-chico" data-saltar="-5" title="5 segundos para atrás">−5 s</button>
        <button class="ronda-chico" data-saltar="-c" title="Un cuadro para atrás (←)" aria-label="Un cuadro para atrás">◀ 1<span class="fv-largo"> cuadro</span></button>
        <button class="ronda-chico fuerte" data-accion="play" id="fv-play">${iconoPlayV}Reproducir</button>
        ${htmlVelocidad('data-accion="velocidad"')}
        <button class="ronda-chico" data-saltar="c" title="Un cuadro para adelante (→)" aria-label="Un cuadro para adelante">1<span class="fv-largo"> cuadro</span> ▶</button>
        <button class="ronda-chico" data-saltar="5" title="5 segundos para adelante">+5 s</button>
        <span class="cat-reloj" id="fv-reloj">00:00:00</span>
        ${fv.archivo?.type.startsWith('audio/') ? '' : '<button class="ronda-chico cortar-video" data-accion="cortar" id="fv-cortar" title="Guarda las marcas y te lleva a cortar el video, con la gráfica ya puesta" aria-label="Cortar el video"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6.5" r="2.8"/><circle cx="6" cy="17.5" r="2.8"/><path d="M8.3 8.3L20 18M8.3 15.7L20 6"/></svg><span>CORTAR<span class="fv-largo"> EL VIDEO</span></span></button>'}
        <button class="ronda-chico guardar-video" data-accion="guardar" id="fv-guardar-arriba" title="Se abre la ronda, para ajustar y armar el video">GUARDAR Y AJUSTAR</button>
        <span class="cat-zoom"><button class="ronda-chico" data-zoom="1" title="Ver más tiempo">−</button><button class="ronda-chico" data-zoom="-1" title="Ver más de cerca">+</button></span>
      </div>
      <canvas class="cat-lejos" id="fv-lejos" aria-label="Todo el video: clic para ir a ese momento"></canvas>
      <canvas class="cat-cerca" id="fv-cerca" aria-label="De cerca: arrastrá para moverte, o arrastrá una marca para correrla"></canvas>
      <p class="ronda-teclas">Arriba, todo el video: clic para ir ahí. Abajo, de cerca: arrastrá para moverte (o con el trackpad), arrastrá una marca para correrla. Teclado: <kbd>←</kbd> <kbd>→</kbd> un cuadro (con <kbd>Mayús</kbd>, 1 s) · <kbd>↑</kbd> <kbd>↓</kbd> la marca anterior o la siguiente · <kbd>⌘+</kbd> <kbd>⌘−</kbd> acercar o alejar · <kbd>Espacio</kbd> reproducir o pausar · <kbd>V</kbd> más rápido · ${M.queAparece ? `<kbd>A</kbd> ${M.aparece?.marca ?? 'aparece'} ${esc(M.queAparece)} · ` : ''}${M.libre ? M.textos.teclas ?? '' : M.elegir ? `<kbd>1</kbd> a <kbd>${Math.min(fv.lista.length, 10) % 10}</kbd> ${esc(M.textos.tecla)}` : M.botones.map((b) => `<kbd>${b.tecla}</kbd> ${esc(b.texto.toLowerCase())}`).join(' · ')}${(M.momentos ?? []).map((x) => ` · <kbd>${x.tecla}</kbd> ${esc(x.linea ?? x.texto.toLowerCase())}`).join('')}${M.cartel ? ` · <kbd>${M.cartel.tecla}</kbd> ${esc(M.cartel.atajo)}` : ''}${M.termina ? ' · <kbd>T</kbd> terminó' : ''}${M.presentacion ? ' · <kbd>P</kbd> arranca la presentación' : ''} · <kbd>⌫</kbd> deshacer · <kbd>⌘Z</kbd> deshacer y <kbd>⌘⇧Z</kbd> rehacer.</p>
    </div>
    <div class="cat-der">
      <p class="ronda-nota" id="fv-estado"></p>
      <div class="cat-seccion fv-s-tablero">
        <h2>Así va quedando</h2>
        <canvas class="fv-tablero" id="fv-tablero" width="${M.tablero.ancho}" height="${M.tablero.alto}" style="aspect-ratio: ${M.tablero.ancho} / ${M.tablero.alto}; --forma: ${M.tablero.ancho / M.tablero.alto}" aria-label="El tablero, como va quedando en este momento del video"></canvas>
      </div>
      <div class="fv-pasos">
      <div class="cat-seccion fv-s-marcar">
        <h2><span>1</span>${esc(M.textos.paso1)}</h2>
        <div class="cat-ahora" id="fv-ahora"></div>
        ${M.queAparece ? `<button class="ronda-chico cat-aparece" data-accion="aparece" id="fv-aparece">${M.aparece?.boton ?? 'APARECE'} <kbd>A</kbd></button>` : ''}
        ${M.libre ? '<div id="fv-libre"></div>' : M.elegir
            ? `<div class="cat-botones cat-botones-dos fv-elige">${fv.lista.map((j, i) => `<button class="cat-categoria" data-elige="${i}" style="${conColorDeClub(M.elegir.color(j))}">${i < 10 ? `<kbd>${(i + 1) % 10}</kbd>` : ''}${esc(M.elegir.texto(j))}${M.elegir.detalle ? `<small>${esc(M.elegir.detalle(j))}</small>` : ''}</button>`).join('')}</div>`
            : `<div class="cat-botones cat-botones-dos${M.clase ? ` ${M.clase}` : ''}">${M.botones.map((b) => `<button class="cat-categoria" data-cat="${b.cat}" style="${conColorDeClub(b.color)}${b.letra ? `;color:${b.letra};text-shadow:none` : ''}"><kbd>${b.tecla}</kbd>${esc(b.texto)}${b.detalle ? `<small>${esc(b.detalle)}</small>` : ''}</button>`).join('')}</div>`}
        ${M.momentos?.length || M.cartel || M.termina || M.medio ? `<div class="fv-momentos">
          ${M.medio ? `<button class="ronda-chico cat-aparece" data-accion="medio" id="fv-medio"><span>${esc(M.medio.texto)}</span> <kbd>${M.medio.tecla}</kbd></button>` : ''}
          ${(M.momentos ?? []).filter((x) => !x.oculto).map((x) => `<button class="ronda-chico cat-aparece" data-momento="${x.id}" title="${esc(x.que ?? '')}">${esc(x.texto)} <kbd>${x.tecla}</kbd></button>`).join('')}
          ${M.cartel ? `<button class="ronda-chico cat-aparece" data-accion="cartel" id="fv-cartel" title="${esc(M.cartel.que ?? '')}"><i></i><span>${esc(M.cartel.texto.sale)}</span> <kbd>${M.cartel.tecla}</kbd></button>` : ''}
          ${M.termina ? '<button class="ronda-chico cat-aparece" data-accion="termina" id="fv-termina">TERMINÓ <kbd>T</kbd></button>' : ''}
        </div>` : ''}
        <div class="cat-dos">
          <button class="ronda-chico" data-accion="deshacer" title="Deshacer la última marca">Deshacer <kbd>⌫</kbd></button>
          <label class="ronda-chico fv-otro">Otro video<input type="file" id="fv-archivo" accept="video/*,audio/*" hidden></label>
        </div>
        <div class="ronda-aciertos" id="fv-marcas"></div>
      </div>
      ${M.presentacion ? '<div class="cat-seccion fv-s-pres"><h2>La presentación</h2><div id="fv-pres"></div></div>' : ''}
      <div class="cat-seccion fv-s-guardar">
        <h2><span>2</span>Guardá y armá el video</h2>
        <button class="boton" data-accion="guardar" id="fv-guardar">GUARDAR Y AJUSTAR</button>
        <p class="ronda-nota">Se abre la ronda: si algo quedó corrido lo corregís ahí, ponés las fotos que falten y tocás ARMAR VIDEO.</p>
      </div>
      </div>
    </div>
  </div>
</section>`;
    if (fv.soloSonido) {
        // El sonido ya leído, con su reproductor (se arma cuando termina de leerse: ver elegirVideo).
        if (!(fv.video instanceof ReproductorSonido) || fv.video.muestras !== fv.audio?.muestras) {
            fv.video?.cerrar?.();
            fv.video = fv.audio ? new ReproductorSonido(fv.audio) : null;
            ponerVelocidad(fv.video);
        }
        if (fv.video) fv.video.onplay = fv.video.onpause = () => pintarPlayV();
        if (fv.video) fv.video.alFallar = () => avisarV(NO_SONO);
        if (fv.video && fv.volverA) {
            irAV(fv.volverA);
            fv.volverA = 0;
        }
    } else {
        fv.video?.cerrar?.();
        const video = document.getElementById('fv-video');
        fv.video = video;
        ponerVelocidad(video);
        video.src = fv.url;
        video.onloadedmetadata = () => {
            fv.lineaDibujada = '';
            fv.errorVideo = false;
            fv.anduvo = true;
            if (fv.volverA) irAV(fv.volverA); // donde estaba
            fv.volverA = 0;
            pintarEstadoV();
        };
        video.onseeked = () => {
            if (fv?.video === video && Number.isFinite(fv.pendiente)) saltarYaV(fv.pendiente);
        };
        video.onerror = () => {
            if (fv?.video !== video) return;
            if (fv.anduvo && (!fv.caidas || fv.caidas.length < 6)) return seCayoV();
            fv.errorVideo = true;
            pintarEstadoV();
        };
        video.onplay = video.onpause = () => {
            if (fv?.video !== video) return;
            if (!video.error) fv.sonaba = !video.paused;
            pintarPlayV();
        };
    }
    campoDeVideo(document.getElementById('fv-archivo'), async (archivo) => {
        if (fv.marcas.length && !(await cartelPregunta('¿Cargar otro video? Se pierden las marcas de este.'))) return;
        elegirVideo(archivo, { nuevo: true });
    });
    app.onclick = (e) => {
        if (!fv) return;
        e.target.closest('button')?.blur(); // que Espacio no vuelva a tocar el último botón
        if (tocarPresentacionV(e)) return;
        // En el celular, la explicación del paso 1 va en un renglón: al tocarla se lee entera.
        const ayuda = e.target.closest('.fv-s-marcar > h2');
        if (ayuda) return void ayuda.classList.toggle('abierta');
        if (M.libre && e.target.closest('#fv-libre')) {
            M.libre.tocar(e, ctxLibreV());
            return anotarV();
        }
        const momento = e.target.closest('[data-momento]')?.dataset.momento;
        if (momento) {
            momentoV(momento);
            return anotarV();
        }
        const accion = e.target.closest('[data-accion]')?.dataset.accion;
        const cat = e.target.closest('[data-cat]')?.dataset.cat;
        const elige = e.target.closest('[data-elige]')?.dataset.elige;
        const salto = e.target.closest('[data-saltar]')?.dataset.saltar;
        const zoom = e.target.closest('[data-zoom]')?.dataset.zoom;
        const ir = e.target.closest('[data-ir]')?.dataset.ir;
        if (e.target.closest('[data-volver]')) {
            salirDelVideo();
            location.hash = M.volver.hash;
            return;
        }
        if (cat) marcarV(cat);
        else if (elige !== undefined) elegirV(Number(elige));
        else if (salto) saltarV(salto.endsWith('c') ? (salto[0] === '-' ? -1 : 1) * CUADRO_V() : Number(salto));
        else if (zoom) acercarV(Number(zoom));
        else if (ir !== undefined) irAV(Number(ir));
        else if (accion === 'play') alternarV();
        else if (accion === 'velocidad') cambiarVelocidad(fv.video);
        else if (accion === 'ver') return cambiarSoloSonido();
        else if (accion === 'aparece') apareceV();
        else if (accion === 'termina') terminaV();
        else if (accion === 'medio') medioV();
        else if (accion === 'cartel') cartelV();
        else if (accion === 'deshacer') deshacerV();
        else if (accion === 'cambiar') {
            fv.video?.pause();
            return M.cambiar(fv.marcas.length);
        } else if (accion === 'guardar') return guardarVideoYAjustar();
        else if (accion === 'cortar') return guardarVideoYAjustar({ cortar: true });
        else return;
        anotarV();
    };
    manejarLejosV(document.getElementById('fv-lejos'));
    manejarCercaV(document.getElementById('fv-cerca'));
    pintarEstadoV();
    pintarMarcasV();
    pintarPlayV();
    despertarV();
    fv.cuadro = requestAnimationFrame(vueltaV);
}
// El redibujo de la pantalla (PF, 18/12/2026: la batería). 60 veces por segundo mientras el video suena, se lee su
// audio o se acaba de tocar algo, igual que antes; en pausa y sin tocar nada, se fija 4 veces por segundo si cambió
// algo (en 5 s quieta gastaba 963 ms de trabajo y rearmaba la página 300 veces). Cualquier toque, tecla, ruedita o
// cambio del video la despierta al instante.
function vueltaV() {
    if (!fv) return;
    fv.dormido = null;
    dibujarTodoV();
    const activo = (fv.video && !fv.video.paused) || fv.leyendo || performance.now() < (fv.despierto ?? 0);
    if (activo) fv.cuadro = requestAnimationFrame(vueltaV);
    else fv.dormido = setTimeout(vueltaV, 250);
}
function despertarV() {
    if (!fv) return;
    fv.despierto = performance.now() + 1500;
    if (fv.dormido) {
        clearTimeout(fv.dormido);
        fv.dormido = null;
        fv.cuadro = requestAnimationFrame(vueltaV);
    }
}
// Los eventos del video no suben: se escuchan al bajar (con captura), una sola vez para siempre.
for (const ev of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'play', 'pause', 'seeking', 'seeked', 'loadeddata', 'durationchange']) document.addEventListener(ev, despertarV, { capture: true, passive: true });
addEventListener('resize', despertarV);
// La abre cada juego con su motor (ver arriba). Devuelve cuando el tablero está listo para dibujar.
export async function abrirCargarVideo(app, motor) {
    salirDelVideo();
    app.onchange = app.oninput = app.onfocusin = app.onpointerdown = null;
    ponerVideo({ app, motor, clave: location.hash, lista: motor.lista, marcas: [], aparece: {}, url: '', video: null, audio: null, picos: null, leyendo: false, error: '', aviso: '', ventana: 8, listoTablero: false, cuadro: 0, lineaDibujada: '', tableroDibujado: '', historia: null, paso: 0 });
    addEventListener('keydown', teclasVideo);
    const vuelve = seguir === fv.clave;
    ponerSeguir(null);
    if (enMano?.clave === fv.clave && (vuelve || !enMano.guardada)) elegirVideo(enMano.archivo, { previo: enMano, sigue: true });
    else pintarPantallaVideo();
    const yo = fv;
    await motor.preparar(rondaDelVideo()).catch(() => {});
    if (fv !== yo) return;
    fv.listoTablero = true;
    pintarVistaV();
}
// Antes de elegir el video: el tablero, en el marco parado, donde va a ir la gráfica.
function pintarVistaV() {
    const lienzo = document.getElementById('ev-vista');
    if (!lienzo || !fv?.listoTablero) return;
    const { ancho, alto } = fv.motor.tablero, c = Object.assign(document.createElement('canvas'), { width: ancho, height: alto });
    try {
        fv.motor.dibujar(c.getContext('2d'), 4, rondaDelVideo());
    } catch {
        return; // este juego no tiene qué mostrar sin marcas
    }
    // Los bordes de arriba y de abajo se funden con el marco: algunos tableros traen su fondo.
    const f = c.getContext('2d'), borde = f.createLinearGradient(0, 0, 0, alto);
    for (const [p, a] of [[0, 0], [0.07, 1], [0.93, 1], [1, 0]]) borde.addColorStop(p, `rgba(0,0,0,${a})`);
    f.setTransform(1, 0, 0, 1, 0, 0);
    f.globalAlpha = 1;
    f.globalCompositeOperation = 'destination-in';
    f.fillStyle = borde;
    f.fillRect(0, 0, ancho, alto);
    const w = 1080, h = Math.round((w * alto) / ancho), x = lienzo.getContext('2d');
    Object.assign(lienzo, { width: w, height: 1920 });
    x.imageSmoothingQuality = 'high';
    x.drawImage(c, 0, Math.min(1920 - h, 1240 - h / 2), w, h);
}
export const salirDeCargarVideo = () => salirDelVideo();

// Lo que este archivo exportaba y ahora vive en sus partes: se sigue pidiendo acá.
export { tc, claroV } from './cargar-video-base.js';
export { MAX_BORRADORES, dondeSeMarco, seguirMarcando } from './cargar-video-borrador.js';
export { picosV, barrasV } from './cargar-video-linea.js';

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./cargar-video-base.js).
Object.assign(pantalla, { pintarMarcasV, pintarPantallaVideo });
