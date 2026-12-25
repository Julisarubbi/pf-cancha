// Rondas: lo que falta para armar el video, y el video.
// Es una parte de la pantalla de Rondas (js/rondas-pantalla.js), que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la
// base (js/rondas-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { cambiarRonda } from './rondas.js';
import { juegoDe } from './juegos-ronda.js';
import { megas } from './espacio.js';
import { puedeGrabarVideo, grabarVideo, armarTransparente, ultimaForma } from './limpio.js';
import { FONDOS, conFondoEnBloques, elegirFondo } from './motor-magenta.js';
import { puedeCompartir, archivoDePista, muestrasDePista } from './sonidos.js';
import { esc, faltanDe, iconoBajar, iconoCompartir, seg, largoDelVideo, m, notasDeTabs, textoFalta, sello, eventosDelVideo, inicioDe, pantalla } from './rondas-base.js';
import { formatoDe } from './rondas-led.js';
import { parar } from './rondas-escuchar.js';
import { dibujarTodo, escalado } from './rondas-vista.js';

// ---------- Lo que falta ----------
// Las gráficas que todavía no están (lo dice cada juego, en juegos-ronda.js: `faltan`). En la lista de rondas, cuántas;
// antes de armar el video, cuáles. Se puede armar igual: van con el círculo del nombre.
function avisoFaltan(r) {
    const f = faltanDe(r);
    if (!f.length) return '';
    const MAX = 8;
    return `<div class="ronda-faltan" role="status">
  <b>Falta${f.length === 1 ? '' : 'n'} ${f.length} ${f.length === 1 ? 'gráfica' : 'gráficas'}</b>
  <ul>${f.slice(0, MAX).map((x) => `<li>${esc(x.nombre)}: ${esc(x.que)}</li>`).join('')}${f.length > MAX ? `<li>y ${f.length - MAX} más</li>` : ''}</ul>
  <small>Se ponen en la pestaña «Ajustes». Si armás igual, van con el círculo del nombre.</small>
</div>`;
}

export function pintarSalida() {
    notasDeTabs();
    const caja = document.getElementById('ronda-salida');
    if (!caja || !m) return;
    const juego = juegoDe(m.ronda);
    const formato = formatoDe(juego);
    // En el celular, solo ENVIAR (el menú de compartir: Guardar video va directo a Fotos): BAJAR dejaba una copia en
    // Archivos › Descargas que ocupaba lugar aunque después se guardara en Fotos (PF, 18/12/2026). En la compu, los dos.
    const enCompu = matchMedia('(pointer: fine)').matches;
    const boton = (accion, texto, icono, archivo) => {
        const enviar = archivo && puedeCompartir(archivo) ? `<button class="limpio-boton" data-accion="${accion.replace('bajar', 'enviar')}">${iconoCompartir}${texto.replace('BAJAR', 'ENVIAR')}</button>` : '';
        if (!enCompu && enviar) return enviar;
        return `<button class="limpio-boton" data-accion="${accion}">${icono}${texto}</button>${enviar}`;
    };
    if (!puedeGrabarVideo()) {
        caja.innerHTML = '<p class="ronda-nota">Este navegador no puede armar videos. Probá desde Safari en el iPhone o desde Chrome.</p>';
        return;
    }
    if (m.armando) {
        caja.innerHTML = `<button class="boton" disabled>ARMANDO…</button>
<div class="ronda-avance"><i id="ronda-avance" style="width:${Math.round(m.avance * 100)}%"></i></div>
<p class="ronda-tiempo" id="ronda-tiempo">${textoFalta(m)}</p>
<p class="ronda-nota">${m.formatoArmando === 'png' ? 'Tarda unos minutos. Dejá esta pestaña abierta y a la vista hasta que termine.' : 'Puede tardar unos minutos. No bloquees el celular ni salgas de esta pantalla.'}</p>`;
        return;
    }
    // Elegir el formato (solo en los juegos que pueden salir transparentes).
    const elegir = juego.transparente && !m.video ? `<div class="ronda-formato" role="radiogroup" aria-label="Formato del video">
  <button class="ronda-forma${formato === 'png' ? ' activo' : ''}" role="radio" aria-checked="${formato === 'png'}" data-formato="png"><b>Transparente</b><small>Para CapCut de la Mac: va arriba de la cámara y listo.</small></button>
  <button class="ronda-forma${formato === 'magenta' ? ' activo' : ''}" role="radio" aria-checked="${formato === 'magenta'}" data-formato="magenta"><b>Con fondo magenta</b><small>Para CapCut del celular: se saca con Eliminar fondo.</small></button>
</div>` : '';
    if (m.video) {
        const png = m.formatoArmado === 'png';
        const capcut = png
            ? ['Poné este video arriba del de la cámara, elegí los dos y tocá «Sincronizar».', 'Silenciá el audio de este video. No hace falta «Eliminar fondo»: ya viene sin fondo.', 'Los efectos van justo donde empieza este video.']
            : juego.magenta
                ? ['Poné este video arriba del de la cámara, elegí los dos y tocá «Sincronizar».', `En este: silenciá su audio y «Eliminar fondo» → «Clave cromática», con el gotero en el ${m.fondoArmado === 'verde' ? 'verde' : 'magenta'} (intensidad 25).`, 'Los efectos van justo donde empieza este video.']
                : ['Elegí este video y el de la cámara y tocá «Sincronizar».', 'Silenciá el audio de este video.', 'Los efectos van justo donde empieza este video.'];
        caja.innerHTML = `<div class="limpio-botones">${boton('salida-video-bajar', 'BAJAR VIDEO', iconoBajar, m.video)}${m.efectos ? boton('salida-efectos-bajar', 'BAJAR EFECTOS', iconoBajar, m.efectos) : ''}</div>
<p class="ronda-rotulo chico">En CapCut</p>
<ol class="ronda-pasos">${capcut.map((x) => `<li>${x}</li>`).join('')}</ol>
${m.fondoArmado === 'verde' ? '<p class="ronda-nota">Salió con fondo verde: la gráfica tiene rosa o violeta, y con magenta la clave cromática se lo comería.</p>' : ''}
${m.forma ? `<p class="ronda-nota">${m.forma === 'transparente' ? `Armado transparente (PNG), en ${m.tamano}: 60 cuadros por segundo exactos · ${megas(m.video.size)}.` : m.forma === 'cuadro por cuadro' ? `Armado cuadro por cuadro${m.tamano ? `, en ${m.tamano}` : ''}: 60 cuadros por segundo exactos.` : 'Armado en tiempo real (este navegador no permite armarlo cuadro por cuadro): 60 cuadros por segundo si el equipo da abasto.'}</p>` : ''}
<button class="ronda-texto" data-accion="de-nuevo">Armar de nuevo o en otro formato</button>${puertaCamara()}`;
        return;
    }
    const largo = largoDelVideo(m.ronda);
    const queSale = juego.transparente && formato === 'png'
        ? `Sale sin fondo, en 4K (2160 × 3840) a 60 cuadros por segundo, de ${seg(largo)}.`
        : juego.magenta
            ? `Sale con fondo magenta (o verde, si la gráfica tiene rosa o violeta), en 4K (2160 × 3840) a 60 cuadros por segundo, de ${seg(largo)}.`
            : `Sale el video del tablero, de ${seg(largo)}.`;
    const conAudio = m.audio ? `Trae el audio ${m.ronda.origen === 'video' ? 'del video de la cámara' : 'del micrófono'} para Sincronizar, y los efectos van en un archivo aparte.` : 'Trae los efectos de audio (no hubo micrófono), y también van en un archivo aparte.';
    caja.innerHTML = `${elegir}${avisoFaltan(m.ronda)}
<button class="boton" data-accion="armar">ARMAR VIDEO</button>
${m.error ? `<p class="ronda-nota rojo">${esc(m.error)}</p>${m.ofrecer1080 ? '<button class="boton gris" data-accion="armar-1080">Armar en 1080 igual</button>' : ''}` : `<p class="ronda-nota">${queSale} ${conAudio}</p>`}${puertaCamara()}`;
}
// La otra salida: la gráfica ya puesta encima de lo que grabó la cámara, sin pasar por CapCut (js/camara-pantalla.js).
const puertaCamara = () => `<a class="ronda-camara" href="#/rondas/${encodeURIComponent(m.id)}/camara"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="13" height="12" rx="2.5"/><path d="M15.5 10.5l6-3.5v10l-6-3.5z"/></svg><span><b>Con el video de la cámara</b><small>La gráfica ya puesta encima: mirá cómo queda y sacá el video terminado, sin CapCut.</small></span></a>`;

// ---------- El video ----------
// Todos salen en 4K (PF, 23/12/2026: «la gráfica tiene que salir en la mayor resolución posible… en todos los juegos»), en un lienzo
// aparte: los de fondo magenta, en juego.salida; los tableros, al doble de su tamaño. Si el equipo
// no puede, avisa y ofrece «Armar en 1080 igual»: nunca baja solo (puede convenir liberar espacio o pasar a la compu).
// Cada cuadro lo dibuja el juego sin fondo ({ recorte: true }) y el fondo va en bloques de 2 × 2, magenta o verde según
// los colores de la gráfica (conFondoEnBloques y elegirFondo, en motor-magenta.js).
export async function armarVideo({ en1080 = false } = {}) {
    if (!m || m.armando || !puedeGrabarVideo()) return;
    parar();
    const r = m.ronda;
    const juego = juegoDe(r);
    const inicio = inicioDe(r);
    const dur = largoDelVideo(r);
    const eventos = eventosDelVideo(r).map((e) => ({ ...e, t: e.t - inicio })).filter((e) => e.t >= 0);
    m.armando = true;
    m.avance = 0;
    m.empezo = performance.now();
    m.falta = null;
    m.error = '';
    m.ofrecer1080 = false;
    const png = formatoDe(juego) === 'png';
    m.formatoArmando = png ? 'png' : 'magenta';
    const tam = png ? (en1080 ? juego.transparente : { ancho: juego.transparente.ancho * 2, alto: juego.transparente.alto * 2 }) : juego.salida ? (en1080 ? { ancho: juego.salida.ancho / 2, alto: juego.salida.alto / 2 } : juego.salida) : en1080 ? null : { ancho: juego.ancho * 2, alto: juego.alto * 2 };
    const tablero4k = !png && !juego.salida && tam; // los tableros (campeones, carrera, falta, el top…): al doble, con todo dibujado a esa medida
    const lienzo = tam ? Object.assign(document.createElement('canvas'), { width: tam.ancho, height: tam.alto }) : document.getElementById('ronda-tablero');
    // El tablero de la vista puede estar achicado (ver contextoDeVista): para armar el video vuelve a su tamaño entero,
    // y queda así mientras se arma (dibujarTodo no lo toca); al terminar, la vista se vuelve a achicar sola.
    if (!tam && (lienzo.width !== juego.ancho || lienzo.height !== juego.alto)) {
        lienzo.width = juego.ancho;
        lienzo.height = juego.alto;
        m.vista = null;
    }
    m.tamano = tam ? (en1080 ? '1080 × 1920' : `4K (${tam.ancho} × ${tam.alto})`) : '';
    pintarSalida();
    const yo = m;
    try {
        await juegoDe(r).preparar(r);
        const recorte = (c, t) => juego.dibujar(c, t + inicio, r, r.aciertos, { recorte: true });
        const fondo = !png && juego.magenta && tam ? elegirFondo(recorte, dur) : null;
        const grande = tablero4k && escalado(lienzo.getContext('2d'), 2, juego.ancho, juego.alto);
        const base = `limpio-${r.juego}-${sello(r.fecha)}${png ? '-transparente' : ''}${tam ? (en1080 ? '-1080' : '-4k') : ''}${fondo === 'verde' ? '-verde' : ''}`;
        // De audio, el del micrófono (o el del video de la cámara) desde donde arranca el video, para Sincronizar en
        // CapCut; si no hubo, los efectos.
        let audio;
        if (m.audio) {
            const sr = m.audio.frecuencia;
            const muestras = new Float32Array(Math.round(dur * sr));
            const desde = Math.round((inicio - m.audio.desde) * sr); // la muestra del audio guardado que va en el segundo 0
            const de = Math.max(0, desde);
            const parte = m.audio.muestras.subarray(de, Math.max(de, desde + muestras.length));
            muestras.set(parte.subarray(0, muestras.length - (de - desde)), de - desde);
            audio = { muestras, frecuencia: sr };
        } else {
            audio = await muestrasDePista(eventos, dur);
        }
        const avanzar = (x) => {
            yo.avance = x;
            const barra = document.getElementById('ronda-avance');
            if (barra) barra.style.width = `${Math.round(x * 100)}%`;
            if (yo === m) notasDeTabs();
            // Cuánto falta, por lo que tardó hasta ahora (PF, 17/12/2026): se calcula desde el 5 % y los 3 primeros
            // segundos, y se actualiza como mucho una vez por segundo, para que no salte.
            const paso = performance.now() - yo.empezo;
            if (x >= 0.05 && paso > 3000 && (!yo.falta || performance.now() - yo.falta.cuando > 1000)) {
                yo.falta = { segundos: (paso * (1 - x)) / x / 1000, cuando: performance.now() };
            }
            const texto = document.getElementById('ronda-tiempo');
            if (texto) texto.textContent = textoFalta(yo);
        };
        const video = png ? await armarTransparente({
            ancho: tam.ancho,
            alto: tam.alto,
            duracion: dur,
            audio,
            nombre: base,
            dibujar: (c, t) => juego.dibujar(c, t + inicio, r, r.aciertos, { fondo: false }),
            alAvanzar: avanzar
        }) : await grabarVideo({
            lienzo,
            exigir: !!tam && !en1080,
            duracion: dur,
            audio,
            nombre: base,
            dibujar: fondo ? (c, t) => conFondoEnBloques(c, FONDOS[fondo], (x) => recorte(x, t)) : (c, t) => juego.dibujar(grande || c, t + inicio, r),
            alAvanzar: avanzar
        });
        const efectos = await archivoDePista({ eventos }, { eventos, duracion: dur, nombre: `${base}-efectos.wav` });
        if (m !== yo) return;
        Object.assign(m, { video, efectos, forma: ultimaForma, formatoArmado: png ? 'png' : 'magenta', fondoArmado: fondo });
        m.ronda.video = true;
        cambiarRonda(m.id, { video: true }).catch(() => {});
    } catch (e) {
        if (m === yo) {
            if (e?.codigo === 'NO_PUEDE' || (png && !en1080)) {
                m.error = `Este equipo no pudo armar el video en 4K (${e?.message ?? 'sin lugar'}). Probá liberar espacio y cerrar otras apps, o armarlo desde la compu con Chrome o Safari. Si igual lo necesitás ahora, podés armarlo en 1080.`;
                m.ofrecer1080 = true;
            } else {
                m.error = 'No se pudo armar el video en este celular.';
            }
        }
    }
    if (m !== yo) return;
    m.armando = false;
    pintarSalida();
    dibujarTodo();
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./rondas-base.js).
Object.assign(pantalla, { pintarSalida });
