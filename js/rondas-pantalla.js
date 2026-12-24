// «Rondas guardadas»: cada hincha que jugó, guardado en el celular (js/rondas.js). Se abre uno y se marca cuándo dijo
// cada respuesta; después, ARMAR VIDEO saca el video limpio y la pista de efectos, listos para CapCut.
//
// Pantalla de marcar (PF, 22/12/2026), como un editor de video. En compu, en dos columnas:
//   a la izquierda, el tablero tal cual sale en el video, los mandos (reproducir, de a un cuadro, desde el principio),
//   la onda de toda la ronda con la carita de cada respuesta, y la onda de cerca de la elegida;
//   a la derecha, los pasos en pestañas: Presentación · Respuestas (la lista; la elegida se abre con sus momentos y
//   «Poner acá») · Ajustes (fotos, transición, flecha, tamaño…) · Video (ARMAR VIDEO).
// En el celular es lo mismo en una columna, con el tablero siempre a la vista.
// En compu entra entera en la pantalla, y las ondas se manejan con el mouse y el teclado (ver manejarCerca,
// manejarLejos y teclas).
// Rutas: #/rondas · #/rondas/<id> · #/rondas/<id>/camara (la gráfica sobre el video de la cámara, js/camara-pantalla.js)

import { rondaALaPapelera, recuperarRonda, avisarBorrado, DIAS_EN_PAPELERA } from './papelera.js';
import { listaDeRondas, DE_ENTRADA, recordarEncuadreDe, leerRonda, leerAudio, cambiarRonda, borrarRonda, guardarRonda, estadoDe, audioComoNumeros, archivoDeRonda, leerArchivoDeRonda, pesoDeRonda, guardarFoto, borrarFoto, fotosQueEmpiezan } from './rondas.js';
import { juegoDe, tituloDe, conoceJuego, valorRetoque, ponerRetoque } from './juegos-ronda.js';
import { megas, cajaEspacio, pintarEspacio } from './espacio.js';
import { grillaDeRonda, otrosDe, OTROS, SRC_OTROS } from './grilla-video.js';
import { banderasParaRonda, pintarMuestraFlecha } from './duelos.js';
import { elegirColoresDe } from './colores-de.js';
import { dibujoDeColores } from './dibujos-aro.js';
import { esEscalon as esEscalonPiramide } from './piramide-video.js';
const GR = { otrosDe, OTROS, SRC_OTROS };
import { puedeGrabarVideo, grabarVideo, armarTransparente, modoParaSonar, ultimaForma } from './limpio.js';
import { FONDOS, conFondoEnBloques, elegirFondo } from './motor-magenta.js';
import { cuadrosDeRonda } from './cuadros.js';
import { archivoDePista, muestrasDePista, muestrasDeSonido, puedeCompartir, compartirArchivo, bajarArchivo, borrarPista } from './sonidos.js';

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const iconoPlay = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>';
const iconoDeshacer = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4L4 8l4 4"/><path d="M4 8h10a6 6 0 0 1 0 12H8"/></svg>';
const iconoInicio = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="5" width="3" height="14" rx="1" fill="currentColor"/><path d="M20 5v14L9 12z" fill="currentColor"/></svg>';
const iconoCuadro = (d) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
const iconoPausa = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor"/></svg>';
const iconoBajar = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>';
const iconoCompartir = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M5 12v7.5h14V12"/></svg>';
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const ESTADOS = { 'sin-marcar': 'Sin marcar', marcada: 'Marcada', video: 'Video hecho' };
// Si al escuchar suenan los efectos (el «correcto» y los demás). Se pueden callar para oír bien dónde dice el
// nombre; queda elegido en este celular. En el video y en la pista de efectos van siempre.
const CLAVE_EFECTOS = 'pfc:rondas:efectos';
const conEfectosAlEscuchar = () => {
    try {
        return localStorage.getItem(CLAVE_EFECTOS) !== 'no';
    } catch {
        return true;
    }
};
const iconoParlante = (si) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/>${si ? '<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}</svg>`;
const dos = (x) => String(x).padStart(2, '0');
const seg = (x) => `${(Math.round(x * 10) / 10).toFixed(1).replace('.', ',')} s`;
const CELESTE = '#75aadb';

function dia(fecha) {
    const d = new Date(fecha);
    const hoy = new Date();
    const ayer = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 1);
    if (d.toDateString() === hoy.toDateString()) return 'Hoy';
    if (d.toDateString() === ayer.toDateString()) return 'Ayer';
    return `${DIAS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
}
const hora = (fecha) => `${dos(new Date(fecha).getHours())}:${dos(new Date(fecha).getMinutes())}`;
const reloj = (s) => `${Math.floor(s / 60)}:${dos(Math.round(s) % 60)}`;
export function sello(fecha) {
    const d = new Date(fecha);
    return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}-${dos(d.getHours())}${dos(d.getMinutes())}${dos(d.getSeconds())}`;
}

// Hasta dónde va el video y qué sonidos lleva: lo dice cada juego (js/juegos-ronda.js).
export const duracionDeRonda = (r) => juegoDe(r).duracion(r);
export const eventosDelVideo = (r) => juegoDe(r).eventos(r);
const ANTES = 1.5; // al elegir un acierto, el cursor queda 1,5 s antes de su marca (Espacio escucha cómo llega)
const CUADRO = 1 / 60;
// El video limpio arranca en `inicio` (en los formatos con fondo magenta, un segundo antes de la presentación).
export const inicioDe = (r) => juegoDe(r).inicio?.(r) ?? 0;
const largoDelVideo = (r) => Math.round((duracionDeRonda(r) - inicioDe(r)) * 10) / 10;

// Borra una ronda del todo: la ronda, su audio y su pista en «Pistas de efectos». No queda nada de ella en el
// celular (lo que se haya bajado o compartido, en Fotos o Archivos, queda donde se guardó).
export async function borrarDelTodo(r) {
    await borrarRonda(r.id);
    borrarPista({ id: r.pista, fecha: r.fecha });
}

// «Se borró la ronda de Hincha 3 · Deshacer» (o «Se borraron 4 rondas»): las saca de la papelera.
function avisoDeRondas(app, van) {
    const texto = van.length === 1 ? `Se borró la ronda de ${van[0].nombre || 'Hincha'}` : `Se borraron ${van.length} rondas`;
    avisarBorrado(texto, async () => {
        for (const r of van) await recuperarRonda(r.id).catch(() => {});
        if (location.hash === '#/rondas') pantallaRondas(app);
    });
}

// ---------- La lista ----------
// Arriba, cuánto ocupa la app y cuánto las rondas (js/espacio.js). Abajo, borrar de una vez las que
// ya tienen el video hecho, o todas.
export async function pantallaRondas(app) {
    salirDeRonda();
    app.onclick = null;
    app.innerHTML = `
<section class="pagina">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="marca">PF CANCHA</p></div>
  <h1 class="titulo" style="margin-top: 14px">Rondas guardadas</h1>
  <p class="bajada">Cada hincha queda acá, con su audio. Abrilo, marcá cada respuesta y armá el video.</p>
  ${cajaEspacio}
  <div class="lista lista-pistas lista-rondas" id="rondas-lista"><p class="nota">Buscando…</p></div>
  <div class="rondas-pie">
    <label class="boton gris ronda-abrir">Abrir una ronda guardada en Archivos<input type="file" accept=".json,application/json" id="rondas-archivo" hidden></label>
    <div class="ronda-borrar" id="rondas-borrar"></div>
  </div>
  <p class="nota" id="rondas-nota"></p>
</section>`;
    document.getElementById('rondas-archivo').onchange = async (e) => {
        const archivo = e.target.files?.[0];
        if (!archivo) return;
        const nota = document.getElementById('rondas-nota');
        try {
            const { ronda, audio } = await leerArchivoDeRonda(archivo);
            if (!conoceJuego(ronda)) throw new Error('Esta ronda es de un juego que este equipo todavía no tiene: abrí PF Cancha con señal para que se actualice y probá de nuevo.');
            await guardarRonda(ronda, audio);
            location.hash = `#/rondas/${encodeURIComponent(ronda.id)}`;
        } catch (error) {
            if (nota) nota.textContent = error?.message || 'No se pudo abrir ese archivo.';
        }
    };
    const lista = document.getElementById('rondas-lista');
    let rondas = [];
    try {
        rondas = await listaDeRondas();
        for (const r of rondas) await pesoDeRonda(r); // de a una: las de antes leen su audio una sola vez
    } catch {
        lista.innerHTML = '<p class="nota">Este navegador no deja guardar rondas. Probá desde Safari o Chrome, sin modo privado.</p>';
        return;
    }
    if (!document.getElementById('rondas-lista')) return;
    let ultimoDia = '';
    lista.innerHTML = rondas.map((r) => {
        const d = dia(r.fecha);
        const titulo = d !== ultimoDia ? `<div class="dia-cabeza"><h2 class="pista-dia">${d}</h2><button class="dia-borrar" data-borrar="${new Date(r.fecha).toDateString()}">Borrar las de este día</button></div>` : '';
        ultimoDia = d;
        const estado = estadoDe(r);
        const j = juegoDe(r);
        return `${titulo}<a class="fila-pista ronda-fila ronda-tarjeta" href="#/rondas/${encodeURIComponent(r.id)}">
  <span class="ronda-mini"><canvas data-mini="${esc(r.id)}" width="440" height="240"></canvas></span>
  <span class="pista-datos">
    <span class="pista-hora">${hora(r.fecha)}</span>
    <span class="datos"><b>${esc(r.nombre || 'Hincha')}</b><small>${esc(tituloDe(r))} · ${juegoDe(r).resumen(r)} · ${reloj(duracionDeRonda(r))} · ${megas(r.peso)}</small>${(() => {
        const n = faltanDe(r).length;
        return n ? `<span class="ronda-falta">Falta${n === 1 ? '' : 'n'} ${n} ${n === 1 ? 'gráfica' : 'gráficas'}</span>` : '';
    })()}</span>
    <span class="ronda-estado ${estado}">${ESTADOS[estado]}</span>
  </span>
  <button class="ronda-quitar" data-borrar-una="${esc(r.id)}" aria-label="Borrar esta ronda" title="Borrar esta ronda"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg></button>
</a>`;
    }).join('') || '<p class="nota">Todavía no hay rondas. Aparecen solas cuando grabás en la cancha o cargás un video.</p>';

    pintarMinis(rondas);
    const conVideo = rondas.filter((r) => r.video);
    const pesoConVideo = conVideo.reduce((a, r) => a + r.peso, 0);
    pintarEspacio();
    // Una sola: el tachito de cada tarjeta. Las del día: el botón al lado de cada día.
    lista.onclick = async (e) => {
        const una = e.target.closest('[data-borrar-una]');
        if (una) {
            e.preventDefault();
            e.stopPropagation();
            const r = rondas.find((x) => x.id === una.dataset.borrarUna);
            if (!r || !confirm(`¿Borrar la ronda de ${r.nombre || 'Hincha'} (${hora(r.fecha)}, ${tituloDe(r)})? Va a la papelera: la podés recuperar durante ${DIAS_EN_PAPELERA} días.`)) return;
            await rondaALaPapelera(r).catch(() => {});
            avisoDeRondas(app, [r]);
            return pantallaRondas(app);
        }
        const b = e.target.closest('[data-borrar]');
        if (!b) return;
        e.preventDefault();
        const van = rondas.filter((r) => new Date(r.fecha).toDateString() === b.dataset.borrar);
        if (!van.length || !confirm(`¿Borrar las ${van.length} rondas de ${dia(van[0].fecha).toLowerCase()}? Van a la papelera: las podés recuperar durante ${DIAS_EN_PAPELERA} días.`)) return;
        for (const r of van) await rondaALaPapelera(r).catch(() => {});
        avisoDeRondas(app, van);
        pantallaRondas(app);
    };
    const borrar = document.getElementById('rondas-borrar');
    borrar.innerHTML = (conVideo.length ? `<button class="boton gris" data-borrar="video">Borrar las que tienen video · ${conVideo.length} · ${megas(pesoConVideo)}</button>` : '')
        + (rondas.length ? `<button class="ronda-texto rojo" data-borrar="todas">Borrar todas las rondas</button>` : '');
    borrar.onclick = async (e) => {
        const cuales = e.target.closest('[data-borrar]')?.dataset.borrar;
        if (!cuales) return;
        const van = cuales === 'video' ? conVideo : rondas;
        // «Borrar las que tienen video» es para liberar lugar: esas se borran del todo, sin papelera.
        if (cuales === 'video') {
            if (!confirm(`¿Borrar las ${van.length} rondas que ya tienen el video hecho? Se borran del celular con su audio y su pista de efectos, para liberar lugar, y no se pueden recuperar. Los videos que ya bajaste o compartiste quedan en Fotos o Archivos.`)) return;
            for (const r of van) await borrarDelTodo(r).catch(() => {});
            return pantallaRondas(app);
        }
        if (!confirm(`¿Borrar las ${van.length} rondas? Van a la papelera: las podés recuperar durante ${DIAS_EN_PAPELERA} días.`)) return;
        for (const r of van) await rondaALaPapelera(r).catch(() => {});
        avisoDeRondas(app, van);
        pantallaRondas(app);
    };
}

// En la compu, cada ronda es una tarjeta con la gráfica como queda al final (en el celular no se muestran: es una
// lista, y así no dibuja nada de más). De a una, sin trabar la pantalla.
async function pintarMinis(rondas) {
    for (const r of rondas.slice(0, 80)) {
        const cv = document.querySelector(`[data-mini="${CSS.escape(r.id)}"]`);
        if (!cv) return; // se fue de la pantalla
        if (!cv.offsetParent) continue;
        try {
            const j = juegoDe(r);
            await j.preparar(r);
            const grande = document.createElement('canvas');
            grande.width = j.ancho;
            grande.height = j.alto;
            const x = grande.getContext('2d', { willReadFrequently: true });
            j.dibujar(x, Math.max(0, j.duracion(r) - 0.2), r, r.aciertos, { fondo: false });
            // Lo dibujado sin el aire de alrededor (las gráficas sin fondo dejan mucho vacío), entero y centrado.
            let caja = { x: 0, y: 0, w: grande.width, h: grande.height };
            if (j.transparente) {
                const a = x.getImageData(0, 0, grande.width, grande.height).data;
                let x0 = grande.width, y0 = grande.height, x1 = -1, y1 = -1;
                for (let yy = 0; yy < grande.height; yy += 2) {
                    for (let xx = 0; xx < grande.width; xx += 2) {
                        if (a[(yy * grande.width + xx) * 4 + 3] > 20) {
                            if (xx < x0) x0 = xx;
                            if (xx > x1) x1 = xx;
                            if (yy < y0) y0 = yy;
                            if (yy > y1) y1 = yy;
                        }
                    }
                }
                if (x1 >= 0) caja = { x: Math.max(0, x0 - 20), y: Math.max(0, y0 - 20), w: Math.min(grande.width, x1 + 20) - Math.max(0, x0 - 20), h: Math.min(grande.height, y1 + 20) - Math.max(0, y0 - 20) };
            }
            const k = Math.min(cv.width / caja.w, cv.height / caja.h);
            const w = caja.w * k, h = caja.h * k;
            cv.getContext('2d').drawImage(grande, caja.x, caja.y, caja.w, caja.h, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
        } catch {
            /* queda sin miniatura */
        }
        await new Promise((ok) => requestAnimationFrame(ok));
    }
}

// ---------- Marcar una ronda ----------
let m = null;

export function salirDeRonda() {
    if (!m) return;
    parar();
    m.ac?.close?.().catch(() => {});
    removeEventListener('resize', dibujarOndas);
    removeEventListener('keydown', teclas);
    clearTimeout(m.guardarLuego);
    clearTimeout(m.oirLuego);
    if (m.guardarLuego) guardarMarcas();
    m = null;
}

export async function pantallaRonda(app, id) {
    salirDeRonda();
    app.onclick = null;
    app.innerHTML = '<section class="pagina"><p class="nota">Abriendo la ronda…</p></section>';
    let ronda = null;
    let crudo = null;
    try {
        [ronda, crudo] = await Promise.all([leerRonda(id), leerAudio(id)]);
    } catch {
        /* abajo avisa */
    }
    if (!ronda) {
        app.innerHTML = `<section class="pagina"><div class="arriba"><a class="volver" href="#/rondas">${flecha} Rondas</a></div><p class="nota">No está esa ronda en este celular.</p></section>`;
        return;
    }
    const audio = audioComoNumeros(crudo);
    m = { id, ronda, crudo, audio, sel: 0, t: 0, modo: null, sigue: 0, rep: null, ac: null, sonidos: {}, armando: false, avance: 0, video: null, efectos: null, error: '' };
    m.picos = audio ? { lejos: picos(audio, 0.02), cerca: picos(audio, 1 / 480) } : null;
    m.t = antesDe(0);
    olvidarPasos();
    pintar(app);
    await juegoDe(ronda).preparar(ronda);
    dibujarTodo();
    // Los sonidos de la pista, listos para la vista previa.
    for (const tipo of new Set([...eventosDelVideo(ronda).map((e) => e.tipo), ...(juegoDe(ronda).suenan ?? [])])) {
        muestrasDeSonido(tipo).then((s) => m && (m.sonidos[tipo] = s)).catch(() => {});
    }
}

// El volumen más alto de cada tramo de `paso` segundos, de 0 a 1 (con lo más fuerte de la ronda en 1).
function picos(audio, paso) {
    const n = Math.max(1, Math.round(audio.frecuencia * paso));
    const salida = new Float32Array(Math.ceil(audio.muestras.length / n));
    for (let k = 0; k < salida.length; k++) {
        let p = 0;
        for (let i = k * n; i < Math.min(audio.muestras.length, (k + 1) * n); i++) p = Math.max(p, Math.abs(audio.muestras[i]));
        salida[k] = p;
    }
    const orden = Float32Array.from(salida).sort();
    const tope = orden[Math.floor(orden.length * 0.995)] || 1;
    for (let k = 0; k < salida.length; k++) salida[k] = Math.min(1, salida[k] / tope);
    return { paso, valores: salida };
}

function pintar(app) {
    const r = m.ronda;
    const juego = juegoDe(r);
    const conAjustes = !!(juego.encuadre || juego.woosh || juego.transiciones || juego.carteles || juego.tonos || juego.flechas || juego.entrada || juego.final || juego.retoques || juego.aspecto || conFotos(r));
    // Los pasos, en pestañas (PF, 22/12/2026): una cosa a la vez, en vez de una columna larga.
    const pasos = [juego.presentacion && ['presentacion', 'Presentación'], ['respuestas', 'Respuestas'], conAjustes && ['ajustes', 'Ajustes'], ['video', 'Video']].filter(Boolean);
    const mm = juego.ancho / juego.alto;
    app.innerHTML = `
<section class="pagina ronda-pagina">
  <div class="arriba"><a class="volver" href="#/rondas">${flecha} Rondas</a><p class="marca">PF CANCHA</p></div>
  <div class="ronda-cabeza">
    <input class="ronda-nombre" id="ronda-nombre" value="${esc(r.nombre || '')}" maxlength="40" placeholder="Hincha" aria-label="Nombre de la ronda" title="Tocá para cambiarle el nombre">
    <p class="ronda-datos">${esc(tituloDe(r))} · ${juego.resumen(r)} · ${dia(r.fecha)} ${hora(r.fecha)}</p>
  </div>
  <div class="ronda-cuerpo">
    <div class="ronda-izq">
      <canvas class="ronda-tablero" id="ronda-tablero" width="${juego.ancho}" height="${juego.alto}" style="aspect-ratio: ${juego.ancho} / ${juego.alto}; --mm: ${mm.toFixed(3)}"></canvas>
      <div class="ronda-modo" id="ronda-modo"></div>
      <div class="ronda-mandos">
        <span class="ronda-reloj"><b id="ronda-reloj">0:00,0</b> / ${reloj(duracionDeRonda(r))}</span>
        <div class="ronda-play">
          <button class="ronda-redondo" data-accion="previa" title="Ver todo desde el principio" aria-label="Ver todo desde el principio">${iconoInicio}</button>
          <button class="ronda-redondo" data-cursor="-1" title="Un cuadro para atrás (←)" aria-label="Un cuadro para atrás">${iconoCuadro(-1)}</button>
          <button class="ronda-redondo grande" data-accion="escuchar" id="ronda-escuchar" title="Reproducir o pausar (Espacio)">${iconoPlay}</button>
          <button class="ronda-redondo" data-cursor="1" title="Un cuadro para adelante (→)" aria-label="Un cuadro para adelante">${iconoCuadro(1)}</button>
        </div>
        <button class="ronda-chico ronda-sonido" id="ronda-efectos" data-accion="efectos" title="Que suenen o no los efectos mientras escuchás. En el video van siempre."></button>
      </div>
      <div class="ronda-linea">
        <div class="ronda-caras" id="ronda-caras"></div>
        <canvas class="ronda-onda" id="ronda-onda" aria-label="La onda de toda la ronda"></canvas>
      </div>
      <div class="ronda-cerca">
        <div class="ronda-cerca-arriba">
          <p class="ronda-ayuda" id="ronda-ayuda"></p>
          ${juego.carteles ? botonLed : ''}
          <button class="ronda-chico" id="ronda-deshacer" title="Deshacer el último cambio (Cmd + Z)" disabled>${iconoDeshacer}<span>Deshacer</span></button>
          <div class="ronda-lupa"><button class="ronda-chico" data-lupa="0.6" title="Alejar la onda (−)" aria-label="Alejar la onda">−</button><button class="ronda-chico" data-lupa="1.667" title="Acercar la onda (+)" aria-label="Acercar la onda">+</button></div>
        </div>
        <canvas class="ronda-zoom" id="ronda-zoom" aria-label="La onda de cerca: tocá donde dice el nombre"></canvas>
      </div>
      <details class="ronda-atajos"><summary>Atajos del teclado</summary><p><kbd>Espacio</kbd> reproducir o pausar · <kbd>←</kbd> <kbd>→</kbd> un cuadro (con <kbd>Shift</kbd>, 10) · <kbd>↑</kbd> <kbd>↓</kbd> otra respuesta · <kbd>Cmd</kbd> <kbd>Z</kbd> deshacer (con <kbd>Shift</kbd>, rehacer) · <kbd>+</kbd> <kbd>−</kbd> acercar o alejar la onda · <kbd>M</kbd> la respuesta en el cursor${extrasDe(juego).some((x) => x.que === 'aparece') ? ' · <kbd>A</kbd> que aparezca en el cursor' : ''}${juego.opciones ? ' · <kbd>1</kbd> <kbd>2</kbd>… cambiar la respuesta' : ''}${juego.carteles ? ' · <kbd>L</kbd> sale o se va el cartel LED' : ''}</p></details>
    </div>
    <div class="ronda-der">
      <div class="ronda-tabs" role="tablist" aria-label="Los pasos">${pasos.map(([id, texto], k) => `<button class="ronda-tab" role="tab" id="tab-${id}" data-tab="${id}" aria-controls="panel-${id}"><i>${k + 1}</i><span>${texto}</span><small id="tab-nota-${id}"></small></button>`).join('')}</div>
      <div class="ronda-panel" role="tabpanel" id="panel-presentacion" aria-labelledby="tab-presentacion"><div class="ronda-pres" id="ronda-pres"></div></div>
      <div class="ronda-panel" role="tabpanel" id="panel-respuestas" aria-labelledby="tab-respuestas">
        <div class="ronda-lista" id="ronda-aciertos"></div>
        <button class="ronda-texto ronda-remarcar" data-accion="marcar" title="Pasa la ronda y tocás AHORA en cada respuesta">Volver a marcar todas, escuchando</button>
      </div>
      <div class="ronda-panel" role="tabpanel" id="panel-ajustes" aria-labelledby="tab-ajustes">
        <div class="ronda-fotos" id="ronda-fotos"></div>
        <div class="ronda-extra" id="ronda-extra"></div>
        <input type="file" accept="image/*" id="ronda-foto-archivo" hidden>
      </div>
      <div class="ronda-panel" role="tabpanel" id="panel-video" aria-labelledby="tab-video">
        <div id="ronda-salida"></div>
        <div class="ronda-pie">
          <button class="ronda-texto" data-accion="exportar">Guardar una copia en Archivos</button>
          <button class="ronda-texto rojo" data-accion="borrar">Borrar ronda</button>
        </div>
        <p class="ronda-nota" id="ronda-exportado" role="status" hidden></p>
      </div>
    </div>
  </div>
</section>`;
    app.onclick = tocar;
    document.getElementById('ronda-nombre').onchange = (e) => {
        const nombre = e.target.value.trim().slice(0, 40);
        m.ronda.nombre = nombre;
        cambiarRonda(m.id, { nombre }).catch(() => {});
    };
    manejarCerca(document.getElementById('ronda-zoom'));
    manejarLejos(document.getElementById('ronda-onda'));
    addEventListener('resize', dibujarOndas);
    removeEventListener('keydown', teclas);
    addEventListener('keydown', teclas);
    pintarAciertos();
    pintarModo();
    pintarSalida();
    pintarPresentacion();
    abrirTab(m.tab ?? 'respuestas');
    document.getElementById('ronda-pres').addEventListener('change', (e) => {
        const campo = e.target.closest?.('[data-campo]')?.dataset.campo;
        if (!campo || !m) return;
        if (campo === 'sola') return e.target.checked ? moverPresentacion('sola') : ponerCampo('desde', juegoDe(m.ronda).presentacion.desde(m.ronda));
        ponerCampo(campo, e.target.value);
    });
    pintarEfectos();
    pintarFotos();
    document.getElementById('ronda-foto-archivo').onchange = elegirFoto;
    const extra = document.getElementById('ronda-extra');
    // Una barra de los retoques: se ve mientras se mueve y se guarda al soltarla.
    extra.addEventListener('input', (e) => {
        const campo = e.target.dataset?.retoqueBarra;
        if (!campo || !m) return;
        const juego = juegoDe(m.ronda), b = juego.retoques.barras(m.ronda).find((x) => x.campo === campo);
        ponerRetoque(juego, m.ronda, campo, e.target.value);
        extra.querySelector(`[data-dice="${campo}"]`).textContent = b.dice(valorRetoque(m.ronda, b));
        dibujarTodo();
    });
    extra.addEventListener('change', (e) => {
        const barra = e.target.dataset?.retoqueBarra;
        if (barra && m) return void vestirRonda({ [barra]: m.ronda[barra] });
        if (e.target.dataset?.nombreDe !== undefined && m) return ponerNombre(e.target.dataset.nombreDe, e.target.value);
        const campo = e.target.closest?.('[data-campo]')?.dataset.campo;
        if (campo === 'wooshCrece' && m) return ponerCampo(campo, e.target.checked ? 1 : 0);
        if (campo && m) ponerCampo(campo, e.target.value);
    });
    extra.addEventListener('toggle', (e) => {
        const id = e.target.dataset?.caja;
        if (!id || !m) return;
        m.abiertas ??= new Set();
        if (e.target.open) m.abiertas.add(id);
        else m.abiertas.delete(id);
    }, true);
    dibujarTodo();
}

// Abre un paso (una pestaña). Queda abierta mientras se está en la ronda.
function abrirTab(id) {
    if (!m || !document.getElementById(`tab-${id}`)) return;
    m.tab = id;
    for (const b of document.querySelectorAll('.ronda-tab')) {
        const si = b.dataset.tab === id;
        b.classList.toggle('activo', si);
        b.setAttribute('aria-selected', String(si));
    }
    for (const x of document.querySelectorAll('.ronda-panel')) x.hidden = x.id !== `panel-${id}`;
    if (id === 'respuestas') verElegida();
}
const conFotos = (r) => {
    const f = juegoDe(r).fotos;
    return !!(typeof f === 'function' ? f(r) : f);
};
// Lo que se lee en cada pestaña: cuántas respuestas, si falta alguna gráfica, cómo va el video.
function notasDeTabs() {
    if (!m) return;
    const poner = (id, texto, clase = '') => {
        const x = document.getElementById(`tab-nota-${id}`);
        if (!x) return;
        x.textContent = texto;
        x.className = clase;
    };
    const faltan = faltanDe(m.ronda).length;
    poner('respuestas', String(m.ronda.aciertos.length));
    poner('ajustes', faltan ? `falta${faltan === 1 ? '' : 'n'} ${faltan}` : '', 'aviso');
    poner('video', m.armando ? `${Math.round((m.avance ?? 0) * 100)} %` : m.video ? 'listo' : '');
}

// ---------- Las caritas de las respuestas ----------
// Cada respuesta con su cara o su escudo (juego.mini), achicados una sola vez a 96 px: en la lista y arriba de la onda.
const minis = new Map(); // src → la chica (o null mientras se achica)
function achicarMini(src, escudo) {
    minis.set(src, null);
    const img = new Image();
    img.onload = () => {
        const L = 96, c = document.createElement('canvas');
        c.width = c.height = L;
        const e = (escudo ? Math.min : Math.max)(L / img.naturalWidth, L / img.naturalHeight);
        const w = img.naturalWidth * e, h = img.naturalHeight * e;
        c.getContext('2d').drawImage(img, (L - w) / 2, escudo ? (L - h) / 2 : 0, w, h);
        try {
            minis.set(src, c.toDataURL('image/png'));
        } catch {
            minis.set(src, src);
        }
        for (const x of document.querySelectorAll('img[data-mini]')) if (m?.misMinis?.[x.dataset.mini] === src) x.src = minis.get(src);
    };
    img.src = src;
}
function htmlMini(src, nombre, { escudo = false, clase = '', letra = '' } = {}) {
    if (!src) return `<span class="ronda-mini-cara letra ${clase}">${esc(letra || String(nombre ?? '?').trim().slice(0, 1).toUpperCase())}</span>`;
    if (!minis.has(src)) achicarMini(src, escudo);
    m.misMinis ??= [];
    let n = m.misMinis.indexOf(src);
    if (n < 0) n = m.misMinis.push(src) - 1;
    return `<span class="ronda-mini-cara${escudo ? ' escudo' : ''} ${clase}"><img data-mini="${n}"${minis.get(src) ? ` src="${minis.get(src)}"` : ''} alt=""></span>`;
}

// ---------- Las fotos (en los juegos que las usan, como la carrera) ----------
// Cada jugador de la tanda, con su foto o sin. La que se pone queda en la ronda y en el celular, para ese jugador:
// la próxima vez sale en el juego.
function pintarFotos() {
    const caja = document.getElementById('ronda-fotos');
    if (!caja || !m) return;
    const r = m.ronda;
    const f = juegoDe(r).fotos;
    if (!(typeof f === 'function' ? f(r) : f)) {
        caja.innerHTML = '';
        return;
    }
    // La grilla: cada uno con sus dos gráficas, la de antes y la del SÍ (la segunda, si no está, va en verde con el nombre).
    if (r.juego === 'grilla') {
        const segunda = r.botones === 'respondio' ? 'la de la respuesta' : 'la del SÍ';
        caja.innerHTML = `<p class="rotulo" style="margin: 6px 0 2px">Las gráficas</p>
${r.items.map((it, k) => {
            // Si contestó NO (o NO SABE), la segunda gráfica no aparece nunca: no se ofrece (PF, 15/12/2026).
            const a = r.aciertos.find((x) => x.i === k);
            const sinSegunda = a && a.cat !== 0;
            const otros = GR.otrosDe(r, a);
            return `<div class="ronda-foto">
  <span class="ronda-foto-cara"><img src="${it.src}" alt=""></span>
  ${sinSegunda ? '' : `<span class="ronda-foto-cara">${it.src2 ? `<img src="${it.src2}" alt="">` : '+'}</span>`}
  <span class="ronda-foto-nombre">${esc(it.nombre)}${it.sinFoto ? ' · <small>solo el nombre</small>' : ''}${sinSegunda ? ` · <small>${esc(juegoDe(r).opciones?.(r)?.[a.cat]?.texto ?? 'NO')}</small>` : ''}</span>
  <button class="ronda-chico${it.sinFoto ? ' fuerte' : ''}" data-foto="${k}">${it.sinFoto ? 'Poner' : 'Cambiar'}</button>
  ${sinSegunda ? '' : `<button class="ronda-chico${it.src2 ? '' : ' fuerte'}" data-foto="${k}" data-foto-cual="2">${it.src2 ? `Cambiar ${segunda}` : `Poner ${segunda}`}</button>`}
</div>${otros.map((_, j) => {
                const src = it[GR.SRC_OTROS[j]];
                const cual = ['el otro', 'el tercero', 'el cuarto'][j];
                return `<div class="ronda-foto">
  <span class="ronda-foto-cara">${src ? `<img src="${src}" alt="">` : '+'}</span>
  <span class="ronda-foto-nombre">${esc(it.nombre)} · <small>${cual} que nombró</small></span>
  <button class="ronda-chico${src ? '' : ' fuerte'}" data-foto="${k}" data-foto-cual="${j + 3}">${src ? `Cambiar ${cual}` : `Poner ${cual}`}</button>
</div>`;
            }).join('')}`;
        }).join('')}
<p class="ronda-explica">Tus PNG en círculo. La primera es la de antes; ${segunda}, la que aparece cuando ${r.botones === 'respondio' ? 'responde (la de lo que nombró)' : 'contesta que sí'}. Quedan en la ronda y en este equipo, para la próxima.</p>`;
        return;
    }
    // Leyenda, Ídolo, Crack: cada jugador con su foto (o con solo el nombre, si se armó en la cancha sin las fotos). Y
    // «Mejor o peor»: cada rival con su gráfica.
    if (r.juego === 'categorias' || r.juego === 'escala' || r.juego === 'piramide') {
        const graficas = r.juego === 'escala' || r.juego === 'piramide';
        caja.innerHTML = `<p class="rotulo" style="margin: 6px 0 2px">${graficas ? 'Las gráficas' : 'Fotos de los jugadores'}</p>
${r.estilo === 'mejor' ? `<div class="filtros ronda-nombres"><button class="chip${r.items.some((it) => it.placa) || r.propio?.placa ? ' activo' : ''}" data-nombres-ronda="si">Con el nombre abajo</button><button class="chip${r.items.some((it) => it.placa) || r.propio?.placa ? '' : ' activo'}" data-nombres-ronda="no">Sin nombre</button></div>` : ''}
${r.items.map((it, k) => (r.juego === 'piramide' && esEscalonPiramide(it) ? '' : `<div class="ronda-foto">
  <span class="ronda-foto-cara"><img src="${it.src}" alt=""></span>
  <span class="ronda-foto-nombre">${esc(it.nombre)}${it.sinFoto ? ' · <small>solo el nombre</small>' : ''}</span>
  <button class="ronda-chico${it.sinFoto ? ' fuerte' : ''}" data-foto="${k}">${it.sinFoto ? (graficas ? 'Poner la gráfica' : 'Poner foto') : 'Cambiar'}</button>
</div>`)).join('')}
${r.juego === 'piramide' ? `<button class="ronda-chico" data-sumar-arriba>+ Sumar uno de arriba, en el cursor</button>` : ''}
<p class="ronda-nota">${r.estilo === 'mejor' ? 'Una foto (se arma sola, con su aro) o tu PNG ya hecho. Va en la ronda y queda en este equipo: la próxima vez ya sale con su gráfica.' : graficas ? 'Tu PNG, con el nombre. Va en la ronda y queda en este equipo: la próxima vez ya sale con su gráfica.' : 'Tu PNG en círculo, con el nombre. Va en la ronda y queda en este equipo para ese jugador: la próxima vez ya sale con foto.'}</p>`;
        return;
    }
    const mover = juegoDe(r).moverFoto;
    caja.innerHTML = `<p class="rotulo" style="margin: 6px 0 2px">Fotos</p>
${r.carreras.map((cc, k) => `<div class="ronda-foto">
  <span class="ronda-foto-cara">${cc.foto ? `<img src="${cc.foto}" alt="">` : '?'}</span>
  <span class="ronda-foto-nombre">${esc(cc.nombre)}</span>
  ${mover && cc.foto ? `<button class="ronda-chico${m.moverK === k ? ' fuerte' : ''}" data-abrir-mover="${k}" aria-pressed="${m.moverK === k}">Mover</button>` : ''}
  <button class="ronda-chico" data-foto="${k}">${cc.foto ? 'Cambiar' : 'Poner foto'}</button>
  ${cc.foto ? `<button class="ronda-texto rojo" data-sacar-foto="${k}">Sacar</button>` : ''}
</div>${mover && cc.foto && m.moverK === k ? `<div class="ronda-mover">${mover.html(k, r)}</div>` : ''}`).join('')}
<p class="ronda-nota">${esc(juegoDe(r).notaFotos ?? 'La foto queda guardada en este celular para ese jugador: la próxima vez ya sale en el juego, negra hasta que el hincha acierta.')}</p>`;
}

// La foto, achicada a 700 px como mucho (PNG si trae transparencia; si no, JPG).
function achicarFoto(archivo) {
    return new Promise((ok, mal) => {
        const url = URL.createObjectURL(archivo);
        const im = new Image();
        im.onload = () => {
            const e = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)); // las de PF vienen en 3375: hasta 1400, lo que pide el 4K
            const c = document.createElement('canvas');
            c.width = Math.round(im.naturalWidth * e);
            c.height = Math.round(im.naturalHeight * e);
            const cc = c.getContext('2d');
            cc.imageSmoothingQuality = 'high';
            cc.drawImage(im, 0, 0, c.width, c.height);
            URL.revokeObjectURL(url);
            const png = /png|webp|gif/i.test(archivo.type);
            ok(c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.9));
        };
        im.onerror = () => {
            URL.revokeObjectURL(url);
            mal(new Error('No se pudo abrir esa imagen.'));
        };
        im.src = url;
    });
}

// ---------- Correr la foto (PF, 17/12/2026), en los juegos que lo dejan (juegoDe(r).moverFoto) ----------
// «Mover» abre las flechas de esa foto (y otra vez, las cierra): el cursor va a ese jugador y la foto se marca en el
// tablero. Con las flechas abiertas, las del teclado corren la foto (con Shift, de a 10) en vez del cursor.
function abrirMoverFoto(k) {
    const r = m.ronda, mover = juegoDe(r).moverFoto;
    if (!mover) return;
    m.moverK = m.moverK === k ? null : k;
    if (m.moverK !== null) {
        if (m.modo) parar();
        m.t = mover.momento(r, k);
    }
    pintarFotos();
    dibujarTodo();
}
let guardarMoverReloj = 0;
// dz: más grande (1) o más chica (-1), de a 10 %; tam: un tamaño fijo (1, el «100 %»). Centrar deja el tamaño.
function moverFotoRonda(k, dx, dy, { centrar = false, dz = 0, tam = null } = {}) {
    const r = m.ronda, mover = juegoDe(r).moverFoto, cc = r.carreras?.[k];
    if (!mover || !cc?.foto) return;
    const z0 = cc.mover?.z ?? 1;
    const z = tam ?? Math.round((z0 + dz * 0.1) * 100) / 100;
    const nuevo = mover.dentro(cc, centrar ? { x: 0, y: 0, z } : { x: (cc.mover?.x ?? 0) + dx, y: (cc.mover?.y ?? 0) + dy, z });
    cc.mover = nuevo.x || nuevo.y || (nuevo.z && nuevo.z !== 1) ? nuevo : null;
    const cambioTam = (cc.mover?.z ?? 1) !== z0;
    m.video = null;
    m.efectos = null;
    if (m.moverK !== k) {
        m.moverK = k;
        m.t = mover.momento(r, k);
        pintarFotos();
    } else if (cambioTam) pintarFotos(); // el «%» del tamaño
    dibujarTodo();
    // Se guarda un ratito después de la última flecha (así no se escribe en cada toque).
    clearTimeout(guardarMoverReloj);
    const id = m.id;
    guardarMoverReloj = setTimeout(() => {
        cambiarRonda(id, { carreras: r.carreras, peso: undefined }).catch(() => {});
        Promise.resolve(mover.guardar(r, cc)).catch(() => {});
        if (m?.id === id) pintarSalida();
    }, 300);
}

// `deshacer`: vuelve a poner la que se sacó (con «Deshacer»): en los juegos que guardan la foto a su manera
// (juegoDe(r).guardarFoto, como «¿Qué equipo falta?», que la deja en la edición), no se vuelve a guardar.
async function ponerFoto(k, foto, { deshacer = false } = {}) {
    const r = m.ronda;
    if (r.juego === 'categorias' || r.juego === 'grilla' || r.juego === 'escala' || r.juego === 'piramide') return ponerFotoJugador(k, foto);
    const cc = r.carreras[k];
    const J = juegoDe(r);
    cc.foto = foto;
    if (J.moverFoto && foto && !deshacer) cc.mover = null; // una foto nueva arranca en el medio
    if (!foto && m.moverK === k) m.moverK = null;
    m.video = null;
    m.efectos = null;
    await cambiarRonda(m.id, { carreras: r.carreras, peso: undefined }).catch(() => {});
    if (J.guardarFoto) {
        if (foto && !deshacer) await Promise.resolve(J.guardarFoto(r, cc, foto)).catch(() => {});
    } else {
        const clave = `${r.slug}:${cc.id}`;
        await (foto ? guardarFoto(clave, foto) : borrarFoto(clave)).catch(() => {});
    }
    await juegoDe(r).preparar(r);
    pintarFotos();
    pintarSalida();
    dibujarTodo();
}

// Leyenda, Ídolo, Crack: la foto reemplaza a la que había (o al círculo con el nombre) en el juego y en la
// presentación, y queda en el celular para ese jugador (con su nombre y en el mismo lugar de la lista).
async function ponerFotoJugador(k, foto) {
    const r = m.ronda;
    const it = r.items[k];
    if (!it || !foto) return;
    const segunda = r.juego === 'grilla' && m.fotoCual === 2;
    // 3, 4 y 5: el segundo, el tercero y el cuarto jugador que nombró (src3…src5, foto3…foto5).
    const tercera = r.juego === 'grilla' && m.fotoCual >= 3 && m.fotoCual <= 5;
    if (segunda) {
        it.src2 = foto;
    } else if (tercera) {
        it[`src${m.fotoCual}`] = foto;
    } else {
        const viejo = it.src;
        it.src = foto;
        delete it.sinFoto;
        r.presentacion = (r.presentacion ?? []).map((x) => (x === viejo ? foto : x));
    }
    m.video = null;
    m.efectos = null;
    await cambiarRonda(m.id, { items: r.items, presentacion: r.presentacion, peso: undefined }).catch(() => {});
    olvidarPasos();
    if (it.clave) {
        // Lo que había en el celular para ese jugador, con la foto nueva (en la grilla, las dos gráficas).
        const antes = (await fotosQueEmpiezan(it.clave)).find((x) => x.clave === it.clave) ?? {};
        const { clave: _c, foto: f1, ...resto } = antes;
        const nueva = segunda || tercera ? f1 ?? it.src : foto;
        const extra = { ...resto, nombre: it.nombre, fecha: antes.fecha ?? Date.now() };
        if (segunda) extra.foto2 = foto;
        else if (tercera) extra[`foto${m.fotoCual}`] = foto;
        else delete extra.sinFoto;
        await guardarFoto(it.clave, nueva, extra).catch(() => {});
    }
    await juegoDe(r).preparar(r);
    pintarFotos();
    pintarPresentacion();
    pintarSalida();
    dibujarTodo();
}

// «Mejor o peor»: ponerles o sacarles el nombre a todas las gráficas de la ronda.
async function nombresAbajo(si) {
    const r = m.ronda;
    await (await import('./armar-grafica.js')).ponerNombresEnRonda(r, si);
    if (m?.ronda !== r) return;
    m.video = null;
    m.efectos = null;
    await cambiarRonda(m.id, { items: r.items, propio: r.propio, peso: undefined }).catch(() => {});
    olvidarPasos();
    await juegoDe(r).preparar(r);
    pintarFotos();
    pintarSalida();
    dibujarTodo();
}
async function sumarArriba(foto, nombre) {
    const r = m.ronda;
    r.items.push({ id: `arriba-${Date.now().toString(36)}`, nombre, src: foto });
    const antes = r.aciertos[r.aciertos.length - 1]?.momento ?? 0;
    const t = Math.round(Math.max(m.t ?? 0, antes + 0.15) * 60) / 60;
    r.aciertos.push({ i: r.items.length - 1, cat: 0, toque: t, momento: t, movido: true });
    m.sel = r.aciertos.length - 1;
    m.ventana = null;
    m.video = null;
    m.efectos = null;
    await cambiarRonda(m.id, { items: r.items, aciertos: r.aciertos, peso: undefined }).catch(() => {});
    olvidarPasos();
    await juegoDe(r).preparar(r);
    pintarFotos();
    pintarAciertos();
    pintarSalida();
    dibujarTodo();
}

async function elegirFoto(e) {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (!archivo || !m || m.fotoK === undefined) return;
    if (m.fotoK === 'arriba') {
        try {
            await sumarArriba(await achicarFoto(archivo), archivo.name.replace(/\.[^.]+$/, '').trim() || 'Arriba');
        } catch (error) {
            alert(error?.message || 'No se pudo poner esa gráfica.');
        }
        return;
    }
    try {
        const r = m.ronda, k = m.fotoK, it = r.juego === 'escala' && r.estilo === 'mejor' ? r.items[k] : null;
        if (it?.clave) {
            // «Mejor o peor»: la foto se arma como en el paso 1, con su aro y el nombre abajo (js/armar-grafica.js).
            const { guardarSubida } = await import('./armar-grafica.js'), suya = async () => (await fotosQueEmpiezan(it.clave)).find((x) => x.clave === it.clave);
            await guardarSubida(archivo, { nombre: it.nombre, ya: { ...((await suya()) ?? { clave: it.clave }), nombre: it.nombre, placa: it.placa, sinFoto: it.sinFoto } });
            const x = await suya();
            if (m?.ronda !== r) return;
            it.placa = x.placa;
            return await ponerFoto(k, x.foto);
        }
        await ponerFoto(m.fotoK, await (juegoDe(m.ronda).achicarFoto ?? achicarFoto)(archivo));
    } catch (error) {
        m.error = error?.message || 'No se pudo poner esa foto.';
        pintarSalida();
    }
}

function pintarEfectos() {
    const b = document.getElementById('ronda-efectos');
    if (!b) return;
    const si = conEfectosAlEscuchar();
    b.innerHTML = `${iconoParlante(si)}${si ? 'Efectos' : 'Sin efectos'}`;
    b.classList.toggle('apagado', !si);
    b.setAttribute('aria-pressed', String(!si));
}

// ---------- Lo que se toca ----------
function tocar(e) {
    if (!m) return;
    const tab = e.target.closest('[data-tab]')?.dataset.tab;
    if (tab) return abrirTab(tab);
    if (e.target.closest('#ronda-deshacer')) return deshacer();
    const lupa = e.target.closest('[data-lupa]')?.dataset.lupa;
    if (lupa) return acercarOnda(Number(lupa));
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    const cursor = e.target.closest('[data-cursor]')?.dataset.cursor;
    const elegir = e.target.closest('[data-sel]')?.dataset.sel;
    const opcion = e.target.closest('[data-opcion]')?.dataset.opcion;
    const presentacion = e.target.closest('[data-presentacion]')?.dataset.presentacion;
    const extra = e.target.closest('[data-extra]')?.dataset.extra;
    const transicion = e.target.closest('[data-transicion]')?.dataset.transicion;
    const cero = e.target.closest('[data-campo-cero]')?.dataset.campoCero;
    const pres = e.target.closest('[data-pres],[data-pres-quitar],[data-pres-sumar],[data-pres-elegir]');
    if (pres && !m.armando) {
        if (pres.dataset.presQuitar !== undefined) return tocarPresentacion('quitar', Number(pres.dataset.presQuitar));
        if (pres.dataset.presElegir !== undefined) return tocarPresentacion('elegir', Number(pres.dataset.presElegir));
        if (pres.dataset.presSumar !== undefined) return tocarPresentacion('agregar', 0, pres.dataset.presSumar);
        return tocarPresentacion(pres.dataset.pres);
    }
    if (m.armando && accion !== 'ahora') return;
    const formato = e.target.closest('[data-formato]')?.dataset.formato;
    if (formato) {
        try {
            localStorage.setItem(CLAVE_FORMATO, formato);
        } catch {
            /* queda hasta salir */
        }
        m.error = '';
        return pintarSalida();
    }
    if (cero === 'encuadre') {
        ponerCampo('escala', Math.round((juegoDe(m.ronda).encuadre?.normal?.escala ?? DE_ENTRADA[m.ronda.juego] ?? 1) * 100));
        return ponerCampo('posY', 0);
    }
    if (cero === 'tonos') return ponerTono(null);
    const cartel = e.target.closest('[data-cartel-aca],[data-cartel-sacar],[data-cartel-queda]');
    if (cartel && juegoDe(m.ronda).carteles) {
        const lista = (m.ronda.carteles ?? []).map((x) => ({ ...x }));
        const d = cartel.dataset;
        if (d.cartelSacar !== undefined) lista.splice(Number(d.cartelSacar), 1);
        else {
            const [i, cual] = (d.cartelAca ?? `${d.cartelQueda}:hasta`).split(':');
            if (!lista[i]) return;
            lista[i][cual] = d.cartelQueda === undefined ? m.t : null;
        }
        parar();
        return ponerCarteles(lista);
    }
    if (transicion !== undefined) return ponerTransicion(transicion);
    const flechaQue = e.target.closest('[data-flechas-ronda]')?.dataset.flechasRonda;
    if (flechaQue && juegoDe(m.ronda).flechas) return tocarFlechas(flechaQue, e.target.closest('[data-flecha-de]')?.dataset.flechaDe);
    const entrada = e.target.closest('[data-entrada]')?.dataset.entrada;
    if (entrada && juegoDe(m.ronda).entrada) return tocarEntrada(entrada);
    const final = e.target.closest('[data-final]')?.dataset.final;
    if (final && juegoDe(m.ronda).final) return tocarFinal(final);
    if (e.target.closest('[data-final-mas]') && juegoDe(m.ronda).final?.mas) return tocarFinal(null);
    const retoque = e.target.closest('[data-retoque]')?.dataset.retoque;
    if (retoque && juegoDe(m.ronda).retoques) return void vestirRonda({ [juegoDe(m.ronda).retoques.opciones.campo]: retoque });
    if (e.target.closest('[data-traer-aspecto]') && juegoDe(m.ronda).aspecto) return traerAspecto();
    if (extra !== undefined) {
        if (!sePuedeMover()) return;
        parar();
        const [que, como] = extra.split(':');
        if (como === 'solo') {
            const deRonda = extrasDe(juegoDe(m.ronda)).find((x) => x.que === que)?.campo;
            if (deRonda) delete m.ronda[deRonda];
            else delete m.ronda.aciertos[m.sel][que];
            // Sin el segundo jugador no hay tercero (ni cuarto).
            if (GR.OTROS.includes(que)) GR.OTROS.slice(GR.OTROS.indexOf(que)).forEach((q) => delete m.ronda.aciertos[m.sel][q]);
            m.ronda.aciertos[m.sel].movido = true;
            pintarExtra();
        } else {
            correrExtra(que, m.t);
        }
        guardarMarcas();
        m.ventana = null;
        if (GR.OTROS.includes(que)) {
            m.video = null;
            m.efectos = null;
            juegoDe(m.ronda).preparar(m.ronda).then(() => (pintarFotos(), pintarSalida(), dibujarTodo())).catch(() => {});
        }
        return dibujarTodo();
    }
    if (e.target.closest('[data-medio]')) return ponerMedio();
    if (opcion !== undefined || presentacion !== undefined) {
        if (m.modo === 'marcar') return;
        return opcion !== undefined ? elegirOpcion(Number(opcion)) : moverPresentacion(presentacion);
    }
    const nombres = e.target.closest('[data-nombres-ronda]')?.dataset.nombresRonda;
    if (nombres) return void nombresAbajo(nombres === 'si');
    if (e.target.closest('[data-sumar-arriba]')) {
        // La pirámide: uno de arriba que no se subió antes; su marca va donde está el cursor y después se corre.
        if (m.ronda.aciertos.length < m.ronda.items.length) return alert('Primero marcá todos los escalones.');
        m.fotoK = 'arriba';
        document.getElementById('ronda-foto-archivo')?.click();
        return;
    }
    const abrirMover = e.target.closest('[data-abrir-mover]')?.dataset.abrirMover;
    if (abrirMover !== undefined) return abrirMoverFoto(Number(abrirMover));
    const flecha = e.target.closest('[data-mover][data-mover-k]');
    if (flecha) {
        const [dx, dy] = flecha.dataset.mover.split(',').map(Number);
        return moverFotoRonda(Number(flecha.dataset.moverK), dx * 3, dy * 3);
    }
    const centrar = e.target.closest('[data-centrar][data-mover-k]');
    if (centrar) return moverFotoRonda(Number(centrar.dataset.moverK), 0, 0, { centrar: true });
    const tam = e.target.closest('[data-tam][data-mover-k]');
    if (tam) return moverFotoRonda(Number(tam.dataset.moverK), 0, 0, { dz: Number(tam.dataset.tam) });
    const tamOriginal = e.target.closest('[data-tam-original][data-mover-k]');
    if (tamOriginal) return moverFotoRonda(Number(tamOriginal.dataset.moverK), 0, 0, { tam: 1 });
    const foto = e.target.closest('[data-foto]')?.dataset.foto;
    const sacarFoto = e.target.closest('[data-sacar-foto]')?.dataset.sacarFoto;
    if (foto !== undefined) {
        m.fotoK = Number(foto);
        m.fotoCual = Number(e.target.closest('[data-foto]')?.dataset.fotoCual) || 1;
        document.getElementById('ronda-foto-archivo')?.click();
        return;
    }
    if (sacarFoto !== undefined) {
        const k = Number(sacarFoto), id = m.id, vieja = m.ronda.carreras?.[k]?.foto;
        if (!confirm(juegoDe(m.ronda).sacarFoto ?? '¿Sacar esta foto? Se saca de la ronda y del celular.')) return;
        ponerFoto(k, null).then(() => {
            if (vieja) avisarBorrado('Se sacó la foto', async () => {
                if (m?.id !== id) return 'Abrí la ronda de nuevo y volvé a ponerla.';
                await ponerFoto(k, vieja, { deshacer: true });
                return '';
            });
        });
        return;
    }
    if (elegir !== undefined) {
        if (m.modo === 'marcar') return;
        parar();
        elegirAcierto(Number(elegir));
    } else if (cursor) {
        if (m.modo === 'marcar') return;
        moverCursor(Number(cursor));
    } else if (accion === 'aca') {
        if (sePuedeMover()) marcaAca();
    } else if (accion === 'cartel') {
        cartelAca();
    } else if (accion === 'sacar-marca') {
        if (sePuedeMover()) sacarMarca();
    } else if (accion === 'escuchar') {
        if (m.modo === 'escuchar' || m.modo === 'previa') return parar();
        escuchar();
    } else if (accion === 'previa') {
        reproducir(inicioDe(m.ronda), duracionDeRonda(m.ronda), { modo: 'previa', efectos: true });
    } else if (accion === 'marcar') {
        if (m.modo === 'marcar') return parar();
        m.sigue = 0;
        m.sel = 0;
        pintarAciertos();
        reproducir(inicioDe(m.ronda), duracionDeRonda(m.ronda) + 1, { modo: 'marcar', efectos: false });
    } else if (accion === 'ahora') {
        marcarAhora();
    } else if (accion === 'efectos') {
        const si = !conEfectosAlEscuchar();
        try {
            localStorage.setItem(CLAVE_EFECTOS, si ? 'si' : 'no');
        } catch {
            /* queda así hasta salir de la pantalla */
        }
        if (m.rep?.efectos) m.rep.efectos.gain.value = si ? 1 : 0; // si está sonando, se calla o vuelve al toque
        pintarEfectos();
    } else if (accion === 'parar') {
        parar();
    } else if (accion === 'armar') {
        armarVideo();
    } else if (accion === 'de-nuevo') {
        m.video = null;
        m.efectos = null;
        pintarSalida();
    } else if (accion === 'armar-1080') {
        armarVideo({ en1080: true });
    } else if (accion?.startsWith('salida-')) {
        const [, que, como] = accion.split('-');
        const archivo = m[que];
        if (archivo) como === 'bajar' ? bajarArchivo(archivo) : compartirArchivo(archivo);
    } else if (accion === 'exportar') {
        exportar();
    } else if (accion === 'borrar') {
        if (!confirm(`¿Borrar esta ronda? Va a la papelera: la podés recuperar durante ${DIAS_EN_PAPELERA} días.`)) return;
        const r = m.ronda;
        salirDeRonda();
        rondaALaPapelera(r).catch(() => {}).then(() => {
            location.hash = '#/rondas';
            avisoDeRondas(document.getElementById('app'), [r]);
        });
    }
}

// «45 % · faltan unos 2 minutos», mientras se arma el video.
export function textoFalta(x) {
    const por = `${Math.round((x.avance ?? 0) * 100)} %`;
    if (!x.falta) return `${por} · calculando cuánto falta…`;
    const s = x.falta.segundos;
    const cuanto = s < 20 ? 'faltan unos segundos' : s < 60 ? 'falta menos de un minuto' : s < 90 ? 'falta más o menos un minuto' : `faltan unos ${Math.round(s / 60)} minutos`;
    return `${por} · ${cuanto}`;
}

// Mueve la marca del acierto elegido. Con `oir`, la hace sonar ahí mismo.
// Cada juego dice entre qué momentos puede ir una marca (en la carrera, mientras está su carrera).
function enLimites(a, t) {
    const [desde, hasta] = juegoDe(m.ronda).limites(m.ronda, a);
    return Math.max(0, desde, Math.min(hasta, Math.round(t * 100) / 100));
}

function mover(momento, oir) {
    const a = m.ronda.aciertos[m.sel];
    a.momento = enLimites(a, momento);
    a.movido = true;
    guardarMarcas();
    pintarAciertos();
    dibujarTodo();
    if (oir) escuchar();
}

// Dónde queda el cursor al elegir una respuesta: un poco antes, pero con lo suyo ya en el tablero (si no, se veía el
// duelo o el escudo anterior).
function antesDe(k) {
    const r = m.ronda, a = r.aciertos[k];
    if (!a) return 0;
    const ex = extrasDe(juegoDe(r)).find((x) => x.que === 'aparece' && x.tiene(r, k));
    const entra = ex ? ex.tiempo(r, k) : NaN;
    const t = a.momento - ANTES;
    return Math.max(0, Number.isFinite(entra) && entra < a.momento ? Math.min(a.momento - 0.1, Math.max(t, entra + 0.7)) : t);
}

// Elige otro acierto: la onda de cerca va a su marca y el cursor queda un poco antes.
function elegirAcierto(k) {
    parar();
    m.sel = k;
    m.ventana = null;
    m.t = antesDe(k);
    pintarAciertos();
    dibujarTodo();
}

// El cursor, de a cuadros (si está sonando, se pausa ahí). Si sale de la onda de cerca, la onda lo sigue.
function moverCursor(cuadros) {
    if (m.modo) parar();
    m.t = Math.max(0, Math.min(duracionDeRonda(m.ronda), Math.round((m.t + cuadros * CUADRO) * 60) / 60));
    const [a, b] = ventanaCerca();
    if (m.t < a || m.t > b) {
        const d = m.t < a ? m.t - a - 0.2 : m.t - b + 0.2;
        m.ventana = [a + d, b + d];
    }
    dibujarTodo();
}

// La marca elegida, donde está el cursor.
function marcaAca() {
    parar();
    mover(m.t, false);
}

// A: la marca «aparece» en el cursor, como en las pantallas de cargar video (PF, 18/12/2026). Va a la respuesta a la
// que le toca ese momento (la que tiene el cursor adentro de sus límites: no hace falta elegirla antes) y, si ninguna,
// a la elegida (hasta su límite). Si estaba sonando, sigue sonando: se puede ir marcando mientras se escucha.
function apareceAca() {
    const r = m.ronda;
    const ex = extrasDe(juegoDe(r)).find((x) => x.que === 'aparece');
    if (!ex) return;
    const t = m.t;
    let s = r.aciertos.findIndex((_, k) => {
        if (!ex.tiene(r, k)) return false;
        const [a, b] = ex.limites(r, k);
        return t >= a && t <= b;
    });
    if (s < 0) {
        if (!ex.tiene(r, m.sel)) return;
        s = m.sel;
    }
    if (s !== m.sel) {
        m.sel = s;
        m.ventana = null;
        pintarAciertos();
    }
    correrExtra('aparece', t);
    guardarMarcas();
    dibujarTodo();
}

// ---------- Deshacer (Cmd + Z) ----------
// Después de cada cambio, anotar() guarda cómo estaba la ronda antes (hasta 60 pasos, mientras está abierta).
// Vuelven las marcas, quién ganó, la presentación, la flecha y los ajustes. No vuelven las fotos cambiadas: al cambiar
// una se empieza de nuevo (olvidarPasos), porque lo de antes apuntaba a la foto vieja.
const SE_DESHACE = ['aciertos', 'presentacion', 'desde', 'cuadros', 'entra', 'fin', 'jugadores', 'flecha', 'flechas', 'placa', 'placas', 'escala', 'posY', 'woosh', 'filas', 'wooshCrece', 'transicion', 'tonos', 'carteles', 'ordenar', 'promedio', 'repasos', 'consigna', 'cierra', 'banco', 'zoom', 'carreras', 'marco', 'bandera', 'fondo', 'fondoAcerto', 'opacidad', 'encuadre',
    // Lo que se trae de la edición (o de los datos de la app) después de grabar.
    'equipos', 'duelos', 'items', 'titulo', 'partido', 'otros', 'colores', 'escudos', 'club', 'lista', 'estilo', 'estadio', 'pais', 'propio', 'porFila', 'max', 'meta', 'parejas', 'texto', 'tituloK', 'tituloY', 'bolas', 'puestos', 'consignas',
    // «5, 4, 3, 2, 1»: cuándo dice cada número y cuándo se van.
    'cuenta', 'salen'];
const comoEsta = (r) => Object.fromEntries(SE_DESHACE.map((k) => [k, k === 'aciertos' ? r.aciertos.map((a) => ({ ...a })) : Array.isArray(r[k]) ? [...r[k]] : r[k]]));
const mismaLista = (a, b) => a.length === b.length && a.every((x, k) => x === b[k]);
const mismo = (k, a, b) => (k === 'carteles' ? JSON.stringify(a ?? []) === JSON.stringify(b ?? []) : k === 'aciertos' ? a.length === b.length && a.every((x, i) => JSON.stringify(x) === JSON.stringify(b[i])) : Array.isArray(a) && Array.isArray(b) ? mismaLista(a, b) : (a ?? null) === (b ?? null));
function olvidarPasos() {
    m.pasos = [];
    m.pasosAdelante = [];
    m.anotado = comoEsta(m.ronda);
    pintarPasos();
}
function anotar() {
    if (!m || m.modo === 'marcar') return; // marcando todas, es un solo paso: se anota al terminar
    const ahora = comoEsta(m.ronda);
    if (SE_DESHACE.every((k) => mismo(k, m.anotado[k], ahora[k]))) return;
    m.pasos.push(m.anotado);
    if (m.pasos.length > 60) m.pasos.shift();
    m.pasosAdelante = [];
    m.anotado = ahora;
    pintarPasos();
}
function pintarPasos() {
    const b = document.getElementById('ronda-deshacer');
    if (b) b.disabled = !m?.pasos.length;
}
async function deshacer(adelante = false) {
    if (!m || m.armando || m.modo === 'marcar') return;
    const yo = m, r = m.ronda;
    const vuelve = (adelante ? m.pasosAdelante : m.pasos).pop();
    if (!vuelve) return;
    parar();
    (adelante ? m.pasos : m.pasosAdelante).push(m.anotado);
    const cual = vuelve.aciertos.findIndex((a, k) => JSON.stringify(a) !== JSON.stringify(m.anotado.aciertos[k]));
    m.anotado = vuelve;
    Object.assign(r, comoEsta(vuelve));
    m.video = null;
    m.efectos = null;
    m.presElegido = null;
    if (cual >= 0) {
        m.sel = cual;
        m.ventana = null;
        m.t = antesDe(cual);
    }
    m.sel = Math.min(m.sel, Math.max(0, r.aciertos.length - 1));
    cambiarRonda(m.id, comoEsta(vuelve)).catch(() => alert('No se pudo guardar el cambio en este navegador (¿falta lugar?).'));
    await juegoDe(r).preparar(r).catch(() => {});
    if (m !== yo) return;
    pintarAciertos();
    pintarFotos();
    pintarPresentacion();
    pintarSalida();
    pintarPasos();
    dibujarTodo();
}

function guardarMarcas() {
    anotar();
    m.video = null;
    m.efectos = null;
    pintarSalida();
    // Con las marcas de toda la ronda («termina», en r.fin), si el juego las tiene.
    const campos = Object.fromEntries(extrasDe(juegoDe(m.ronda)).filter((x) => x.campo).map((x) => [x.campo, m.ronda[x.campo]]));
    cambiarRonda(m.id, { aciertos: m.ronda.aciertos, ...campos }).catch(() => {});
}

// La onda de cerca va del toque 3 segundos para atrás hasta 0,8 después (más, si la marca quedó afuera).
// La onda de cerca: alrededor de la marca elegida (y de cuándo aparece su escudo, en los juegos que lo usan). Queda
// quieta mientras se trabaja; la ruedita o el cursor la corren.
function ventanaCerca() {
    if (m.ventana) return m.ventana;
    const a = m.ronda.aciertos[m.sel];
    const marcas = extrasQueTiene(m.ronda, m.sel).map((x) => x.tiempo(m.ronda, m.sel)).filter(Number.isFinite);
    const toque = m.ronda.origen === 'video' ? a.momento : a.toque;
    m.ventana = [Math.max(-0.2, Math.min(toque - 3, a.momento - 2.5, ...marcas.map((t) => t - 0.6))), Math.max(toque + 0.8, a.momento + 1.5, ...marcas.map((t) => t + 0.8))];
    // Con la lupa puesta, el mismo zoom para todas, con la marca adentro.
    if (m.lupa) m.ventana = [a.momento - m.lupa * 0.6, a.momento + m.lupa * 0.4];
    return m.ventana;
}

// La lupa: acerca o aleja la onda de cerca, con `t` quieto en su lugar (el mouse; si no, la marca elegida si está a la
// vista, o el cursor). De 0,8 s de ancho a toda la ronda; el zoom queda para las demás respuestas (m.lupa, en segundos).
function acercarOnda(veces, t) {
    if (!m?.ronda.aciertos.length) return;
    const [a, b] = ventanaCerca();
    const marca = m.ronda.aciertos[m.sel].momento;
    const c = t ?? (marca >= a && marca <= b ? marca : m.t);
    const ancho = Math.max(0.8, Math.min(duracionDeRonda(m.ronda) + 0.4, (b - a) / veces));
    const lugar = Math.max(0, Math.min(1, (c - a) / (b - a)));
    m.lupa = ancho;
    // Sin salirse de la ronda.
    const desde = Math.max(-0.2, Math.min(duracionDeRonda(m.ronda) + 0.2 - ancho, c - ancho * lugar));
    m.ventana = [desde, desde + ancho];
    dibujarOndas();
}

const sePuedeMover = () => m && !m.armando && m.modo !== 'marcar' && m.ronda.aciertos.length;

// Las marcas de más de cada respuesta, en los juegos que las usan: cuándo aparece su escudo (Grande, Mediano, Chico) o
// cuándo crece y cuándo vuelve a su lugar (la grilla). Se arrastran en la onda de cerca y se eligen en la caja de la
// respuesta.
function extrasDe(juego) {
    if (juego.extras) return juego.extras;
    if (!juego.aparece) return [];
    return [{ que: 'aparece', rotulo: 'Aparece', ...juego.aparece, solo: () => 'solo, medio segundo después de la respuesta anterior', aca: 'Que aparezca en el cursor', volver: 'Que aparezca solo' }];
}
const extrasQueTiene = (r, k) => extrasDe(juegoDe(r)).filter((x) => x.tiene(r, k));

// La onda de cerca, como en CapCut: clic o arrastrar mueve el cursor amarillo (lo que se ve y desde donde se escucha),
// sin tocar la marca. Para correr una marca hay que agarrarla (con el mouse encima, se pone la flechita ↔) y arrastrarla;
// al soltar se guarda. La ruedita o el trackpad corren la onda. Con el dedo, un toque mueve el cursor.
function manejarCerca(c) {
    const tiempo = (clientX) => {
        const caja = c.getBoundingClientRect();
        const [a, b] = ventanaCerca();
        return a + ((clientX - caja.left) / caja.width) * (b - a);
    };
    // Las marcas que se pueden agarrar: la respuesta elegida, si el juego lo usa, cuándo aparece su escudo, y las puntas
    // del cartel LED. La más cerca del mouse; si hay dos juntas, la del nombre que se tocó (`fila`: la altura en que va).
    const marcaEn = ({ clientX, clientY }) => {
        if (!sePuedeMover()) return null;
        const caja = c.getBoundingClientRect();
        const [a, b] = ventanaCerca();
        const enPx = (t) => caja.left + ((t - a) / (b - a)) * caja.width;
        const r = m.ronda;
        const candidatas = [{ que: 'respuesta', t: r.aciertos[m.sel].momento, fila: 'abajo' }];
        for (const x of extrasQueTiene(r, m.sel)) candidatas.push({ que: x.que, t: x.tiempo(r, m.sel), fila: 'arriba' });
        if (juegoDe(r).carteles) (r.carteles ?? []).forEach((x, i) => {
            for (const cual of ['desde', 'hasta']) if (Number.isFinite(x[cual])) candidatas.push({ que: `cartel:${i}:${cual}`, t: x[cual], fila: 'cartel' });
        });
        const y = clientY - caja.top, fila = y < 22 ? 'arriba' : y < 46 ? 'cartel' : y > caja.height - 22 ? 'abajo' : '';
        const cerca = candidatas.map((x) => ({ ...x, d: Math.abs(enPx(x.t) - clientX) })).filter((x) => x.d <= 9);
        const suyas = cerca.filter((x) => x.fila === fila);
        return (suyas.length ? suyas : cerca).reduce((u, x) => (u && u.d < x.d ? u : x), null);
    };
    let arrastre = null; // { que: 'cursor' | 'respuesta' | 'aparece' | 'vuelve' | 'cartel:0:desde', seguia }
    c.onpointerdown = (e) => {
        if (!m || m.armando || m.modo === 'marcar' || e.button > 0) return;
        const mk = e.pointerType === 'touch' ? null : marcaEn(e);
        const seguia = m.modo === 'escuchar' || m.modo === 'previa' ? m.modo : null;
        parar();
        arrastre = { que: mk?.que ?? 'cursor', seguia };
        c.setPointerCapture?.(e.pointerId);
        if (arrastre.que === 'cursor') {
            m.t = Math.max(0, tiempo(e.clientX));
            dibujarTodo();
        }
    };
    c.onpointermove = (e) => {
        if (!m) return;
        if (arrastre) {
            const t = tiempo(e.clientX);
            if (arrastre.que === 'cursor') m.t = Math.max(0, t);
            else if (arrastre.que === 'respuesta') correrA(t);
            else if (arrastre.que.startsWith('cartel:')) correrCartel(arrastre.que, t);
            else correrExtra(arrastre.que, t);
            dibujarTodo();
        } else if (e.pointerType === 'mouse') {
            c.style.cursor = marcaEn(e) ? 'ew-resize' : 'pointer';
            m.encima = tiempo(e.clientX);
            dibujarOndas();
        }
    };
    const soltar = () => {
        if (!arrastre || !m) return;
        const { que, seguia } = arrastre;
        arrastre = null;
        if (que.startsWith('cartel:')) ponerCarteles(m.ronda.carteles);
        else if (que !== 'cursor') guardarMarcas();
        else if (seguia) escuchar(); // si estaba sonando, sigue desde donde se dejó el cursor
    };
    c.onpointerup = soltar;
    c.onpointercancel = soltar;
    c.onpointerleave = () => {
        if (!m || m.encima === undefined) return;
        m.encima = undefined;
        dibujarOndas();
    };
    c.onwheel = (e) => {
        if (!m) return;
        e.preventDefault();
        // Pellizcar en el trackpad (o la ruedita con Cmd): acerca o aleja donde está el mouse.
        if (e.ctrlKey || e.metaKey) return acercarOnda(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.01), tiempo(e.clientX));
        const [a, b] = ventanaCerca();
        const d = ((Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) / c.getBoundingClientRect().width) * (b - a);
        m.ventana = [a + d, b + d];
        dibujarOndas();
    };
}

// Corre la marca elegida a `t` sin guardar todavía (mientras se arrastra). El cursor no se mueve.
function correrA(t) {
    const a = m.ronda.aciertos[m.sel];
    a.momento = enLimites(a, t);
    a.movido = true;
    refrescarMarcas();
}

// Corre una marca de más de la respuesta elegida (cuándo aparece su escudo, cuándo vuelve…), en los juegos que la usan.
function correrExtra(que, t) {
    const x = extrasQueTiene(m.ronda, m.sel).find((e) => e.que === que);
    if (!x) return;
    const [min, max] = x.limites(m.ronda, m.sel);
    const a = m.ronda.aciertos[m.sel];
    // Al cuadro más cercano, pero sin salirse de los límites: redondeando, podía quedar un cuadro antes del mínimo
    // (o después del máximo) (18/12/2026).
    let v = Math.round(Math.max(min, Math.min(max, t)) * 60) / 60;
    if (v < min) v = Math.ceil(min * 60) / 60;
    if (v > max) v = Math.floor(max * 60) / 60;
    if (x.poner) x.poner(m.ronda, v); // de toda la ronda, en una lista (cada número de «5, 4, 3, 2, 1», en r.cuenta)
    else if (x.campo) m.ronda[x.campo] = v; // de toda la ronda («termina», en r.fin)
    else {
        a[que] = v;
        a.movido = true;
    }
    refrescarMarcas();
}

// La onda de toda la ronda: clic lleva el tablero a ese momento y elige el acierto más cercano; arrastrando se
// recorre la ronda mirando el tablero; doble clic pasa la ronda desde ahí. Con el dedo, un toque hace lo mismo que
// el clic (sin arrastrar, para no confundirse con bajar la pantalla).
function manejarLejos(c) {
    const tiempo = (e) => {
        const caja = c.getBoundingClientRect();
        return Math.max(0, Math.min(1, (e.clientX - caja.left) / caja.width)) * duracionDeRonda(m.ronda);
    };
    let apretado = false;
    let dedo = false;
    const ir = (t) => {
        m.t = t;
        dibujarTodo();
    };
    const elegir = (e) => {
        if (!m || m.armando || m.modo === 'marcar') return;
        parar();
        const t = tiempo(e);
        let mejor = -1;
        m.ronda.aciertos.forEach((a, k) => {
            if (mejor < 0 || Math.abs(a.momento - t) < Math.abs(m.ronda.aciertos[mejor].momento - t)) mejor = k;
        });
        if (mejor >= 0 && mejor !== m.sel) {
            m.sel = mejor;
            m.ventana = null;
            pintarAciertos();
        }
        ir(t);
    };
    c.onclick = (e) => dedo && elegir(e);
    c.onpointerdown = (e) => {
        dedo = e.pointerType === 'touch';
        if (dedo || !m || m.armando || m.modo === 'marcar' || e.button > 0) return;
        apretado = true;
        c.setPointerCapture?.(e.pointerId);
        elegir(e);
    };
    c.onpointermove = (e) => apretado && m && ir(tiempo(e));
    c.onpointerup = () => (apretado = false);
    c.onpointercancel = () => (apretado = false);
    c.ondblclick = (e) => {
        if (!m || m.armando || m.modo === 'marcar') return;
        reproducir(tiempo(e), duracionDeRonda(m.ronda), { modo: 'previa', efectos: true });
    };
}

// El teclado, en compu. No cuando se escribe el nombre.
function teclas(e) {
    if (!m) return;
    if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'z') {
        // Escribiendo en un casillero, el deshacer es el del casillero.
        if (e.target.closest?.('input:not([type="checkbox"]), textarea') || document.querySelector('.hoja-fondo')) return;
        e.preventDefault();
        return deshacer(e.shiftKey);
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest?.('input, textarea, select') || document.querySelector('.hoja-fondo')) return;
    if (m.moverK !== undefined && m.moverK !== null) {
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (e.key === 'Escape') return abrirMoverFoto(m.moverK);
        const dz = { '+': 1, '=': 1, '-': -1, _: -1 }[e.key];
        if (dz) {
            e.preventDefault();
            return moverFotoRonda(m.moverK, 0, 0, { dz });
        }
        if (d) {
            e.preventDefault();
            const paso = e.shiftKey ? 10 : 1;
            return moverFotoRonda(m.moverK, d[0] * paso, d[1] * paso);
        }
    }
    if (e.key === ' ') {
        e.preventDefault();
        if (m.modo === 'marcar') return marcarAhora();
        if (m.armando) return;
        if (m.modo) return parar(); // pausa: el cursor queda donde se frenó
        return escuchar();
    }
    if (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '_') {
        e.preventDefault();
        return acercarOnda(e.key === '-' || e.key === '_' ? 0.6 : 1.667);
    }
    if (!sePuedeMover()) return;
    if (/^[0-9]$/.test(e.key) && juegoDe(m.ronda).opciones) {
        e.preventDefault();
        return elegirOpcion((Number(e.key) || 10) - 1); // el 0, la décima (la nota 10, en «Calificá del 1 al 10»)
    }
    if (e.key === ',' && juegoDe(m.ronda).medio) {
        e.preventDefault();
        return ponerMedio();
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        moverCursor((e.shiftKey ? 10 : 1) * (e.key === 'ArrowLeft' ? -1 : 1));
    } else if (e.key === 'm' || e.key === 'M' || e.key === 'Enter') {
        e.preventDefault();
        marcaAca();
    } else if ((e.key === 'a' || e.key === 'A') && extrasDe(juegoDe(m.ronda)).some((x) => x.que === 'aparece')) {
        e.preventDefault();
        apareceAca();
    } else if ((e.key === 'l' || e.key === 'L') && juegoDe(m.ronda).carteles) {
        e.preventDefault();
        cartelAca();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        const k = Math.max(0, Math.min(m.ronda.aciertos.length - 1, m.sel + (e.key === 'ArrowUp' ? -1 : 1)));
        if (k !== m.sel) elegirAcierto(k);
    }
}

// Escucha desde el cursor hasta el final de la ronda (Espacio o el botón otra vez la pausan donde va).
function escuchar() {
    if (!m.ronda.aciertos[m.sel]) return;
    const fin = duracionDeRonda(m.ronda);
    if (m.t >= fin - 0.05) m.t = Math.max(0, m.ronda.aciertos[m.sel].momento - ANTES);
    reproducir(m.t, fin, { modo: 'escuchar', efectos: true });
}

// ---------- Escuchar ----------
function contexto() {
    if (!m.ac) {
        modoParaSonar(); // que suene aunque el celular esté en silencio (ver js/limpio.js)
        const AC = window.AudioContext || window.webkitAudioContext;
        m.ac = AC ? new AC() : null;
    }
    m.ac?.resume?.().catch(() => {});
    return m.ac;
}

function buffer(ac, { muestras, frecuencia }) {
    const b = ac.createBuffer(1, Math.max(1, muestras.length), frecuencia);
    b.copyToChannel(muestras, 0);
    return b;
}

// Pasa la ronda entre `desde` y `hasta` (segundos de la pista), con los efectos en sus marcas si `efectos`.
function reproducir(desde, hasta, { modo, efectos }) {
    parar();
    const ac = contexto();
    if (!ac) return;
    const t0 = ac.currentTime + 0.08;
    const fuentes = [];
    // Los efectos pasan por su propio volumen, para callarlos en el momento sin cortar lo que se está escuchando.
    const volEfectos = ac.createGain();
    volEfectos.gain.value = conEfectosAlEscuchar() ? 1 : 0;
    volEfectos.connect(ac.destination);
    const sonar = (datos, cuando, offset = 0, dura, salida = ac.destination) => {
        const f = ac.createBufferSource();
        f.buffer = buffer(ac, datos);
        f.connect(salida);
        f.start(cuando, offset, dura);
        fuentes.push(f);
    };
    if (m.audio) {
        const offset = desde - m.audio.desde;
        if (offset < 0) sonar(m.audio, t0 - offset, 0, hasta - desde + offset);
        else sonar(m.audio, t0, offset, hasta - desde);
    }
    if (efectos) {
        for (const e of eventosDelVideo(m.ronda)) {
            if (e.t < desde - 0.01 || e.t >= hasta || !m.sonidos[e.tipo]) continue;
            let salida = volEfectos;
            if (e.vol !== undefined) {
                // Un sonido más bajo que los demás (como en el video: js/sonidos.js).
                salida = ac.createGain();
                salida.gain.value = e.vol;
                salida.connect(volEfectos);
            }
            sonar(m.sonidos[e.tipo], t0 + Math.max(0, e.t - desde), 0, undefined, salida);
        }
    }
    m.modo = modo;
    m.rep = { ac, t0, desde, hasta, fuentes, efectos: volEfectos, cuadro: 0 };
    pintarModo();
    const paso = () => {
        if (!m?.rep || m.rep.t0 !== t0) return;
        const t = desde + Math.max(0, ac.currentTime - t0);
        m.t = Math.min(t, hasta);
        dibujarTodo();
        if (t >= hasta) return parar();
        m.rep.cuadro = requestAnimationFrame(paso);
    };
    m.rep.cuadro = requestAnimationFrame(paso);
}

function parar() {
    if (!m?.rep) return;
    cancelAnimationFrame(m.rep.cuadro);
    for (const f of m.rep.fuentes) {
        try {
            f.stop();
        } catch {
            /* ya había terminado */
        }
    }
    const eraMarcar = m.modo === 'marcar';
    m.rep = null;
    m.modo = null;
    if (eraMarcar) {
        m.t = Math.max(0, (m.ronda.aciertos[m.sel]?.momento ?? 0) - ANTES);
        m.ventana = null;
        anotar();
        pintarAciertos();
    }
    pintarModo();
    dibujarTodo();
}

// «Marcar escuchando»: cada AHORA va al siguiente acierto, en el orden en que se tocaron en la cancha.
function marcarAhora() {
    if (m.modo !== 'marcar' || !m.rep) return;
    const a = m.ronda.aciertos[m.sigue];
    if (!a) return;
    const demora = (m.rep.ac.outputLatency || 0) + (m.rep.ac.baseLatency || 0); // lo que tarda en salir el sonido
    const t = m.rep.desde + (m.rep.ac.currentTime - m.rep.t0) - demora;
    a.momento = enLimites(a, t);
    a.movido = true;
    m.sigue += 1;
    m.sel = Math.min(m.sigue, m.ronda.aciertos.length - 1); // queda resaltado el que sigue
    m.ventana = null;
    guardarMarcas();
    pintarAciertos();
    pintarModo();
    if (m.sigue >= m.ronda.aciertos.length) setTimeout(() => m?.modo === 'marcar' && parar(), 700);
}

// ---------- Dibujar ----------
function dibujarTodo() {
    if (!m) return;
    const c = document.getElementById('ronda-tablero');
    if (c && !m.armando) {
        const r = m.ronda;
        const x = contextoDeVista(c, juegoDe(r));
        juegoDe(r).dibujar(x, m.t, r, m.modo === 'marcar' ? r.aciertos.slice(0, m.sigue) : r.aciertos);
        const mover = juegoDe(r).moverFoto;
        if (mover && m.moverK !== undefined && m.moverK !== null && !m.modo) mover.marcar(x, r, m.moverK);
    }
    dibujarOndas();
}

// ---------- La vista previa, al tamaño en que se ve (PF, 18/12/2026: la batería) ----------
// Cada motor dibuja su tablero pensando en su tamaño de video (1920 × 1080 en campeones, carrera, falta…). En la vista
// del iPhone se ve mucho más chico (unos 350 puntos de ancho), así que ahí el lienzo se hace del tamaño en que se ve,
// con la nitidez de la pantalla, y el dibujo se achica entero en la misma proporción. El motor no se entera: `escalado`
// le da un contexto que (1) suma la achicada a cada medida que el motor pone (setTransform, resetTransform) y se la
// saca a la que lee (getTransform), (2) achica las sombras, que van en píxeles y no se achican solas, y (3) le dice que
// el lienzo mide lo de siempre (canvas.width y height), así sus cuentas y sus capas aparte de 1920 × 1080 quedan
// igual. El video armado no pasa por acá: sale entero, como siempre.
const SOMBRAS = new Set(['shadowBlur', 'shadowOffsetX', 'shadowOffsetY']);
export function escalado(x, s, ancho, alto) {
    const lienzo = { width: ancho, height: alto };
    const medida = (a, b, c, d, e, f) => (typeof a === 'object' && a !== null
        ? x.setTransform(a.a * s, a.b * s, a.c * s, a.d * s, a.e * s, a.f * s)
        : x.setTransform(a * s, b * s, c * s, d * s, e * s, f * s));
    const funciones = new Map();
    return new Proxy(x, {
        get(o, k) {
            if (k === 'canvas') return lienzo;
            if (k === 'setTransform') return medida;
            if (k === 'resetTransform') return () => x.setTransform(s, 0, 0, s, 0, 0);
            if (k === 'getTransform') return () => {
                const t = x.getTransform();
                return new DOMMatrix([t.a / s, t.b / s, t.c / s, t.d / s, t.e / s, t.f / s]);
            };
            if (SOMBRAS.has(k)) return o[k] / s;
            const v = o[k];
            if (typeof v !== 'function') return v;
            if (!funciones.has(k)) funciones.set(k, v.bind(o));
            return funciones.get(k);
        },
        set(o, k, v) {
            o[k] = SOMBRAS.has(k) ? v * s : v;
            return true;
        }
    });
}
function contextoDeVista(c, juego) {
    const ancho = juego.ancho, alto = juego.alto;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const visto = Math.round(c.clientWidth * dpr);
    // Más chico solo si se ve mucho más chico (a menos del 60 %: en el iPhone, los tableros de 1920 de ancho; medido,
    // dibujar falta pasa de 19 a 7,8 ms por cuadro). Si se ve apenas más chico (la compu, o los de 1080 de ancho en el
    // iPhone), achicar las imágenes cuesta más de lo que ahorra: entero, como siempre. Sin medida (escondida), entero.
    const w = visto > 0 && visto <= ancho * 0.6 ? visto : ancho;
    const h = Math.round((w * alto) / ancho);
    if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
        m.vista = null;
    }
    if (w === ancho) return c.getContext('2d');
    const x = c.getContext('2d');
    if (!m.vista || m.vista.x !== x || m.vista.w !== w) m.vista = { x, w, ctx: escalado(x, w / ancho, ancho, alto) };
    x.setTransform(w / ancho, 0, 0, w / ancho, 0, 0); // el arranque de cada cuadro, como el lienzo entero sin tocar
    x.shadowBlur = 0;
    x.shadowOffsetX = 0;
    x.shadowOffsetY = 0;
    return m.vista.ctx;
}

function lienzoNitido(c) {
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const w = Math.round(c.clientWidth * dpr);
    const h = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
    }
    const x = c.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { x, w: c.clientWidth, h: c.clientHeight };
}

function barras(x, valores, paso, desdeAudio, a, b, w, h, color) {
    x.fillStyle = color;
    const porPx = (b - a) / w;
    for (let px = 0; px < w; px++) {
        const t0 = a + px * porPx;
        const k0 = Math.floor((t0 - desdeAudio) / paso);
        const k1 = Math.max(k0 + 1, Math.floor((t0 + porPx - desdeAudio) / paso));
        let v = 0;
        for (let k = Math.max(0, k0); k < Math.min(valores.length, k1); k++) v = Math.max(v, valores[k]);
        const alto = Math.max(1, v * (h - 6));
        x.fillRect(px, (h - alto) / 2, 1, alto);
    }
}

// Mientras el cartel LED está puesto: una franja de su color.
function franjasDelCartel(x, enX, w, h, raya) {
    const C = juegoDe(m.ronda).carteles;
    for (const tr of (C && m.ronda.carteles?.length ? C.tramos(m.ronda.carteles) : [])) {
        const a = Math.max(0, enX(tr.desde)), b = Math.min(w, enX(tr.hasta));
        if (b <= a) continue;
        x.save();
        x.fillStyle = C.color;
        x.globalAlpha = 0.18;
        x.fillRect(a, 0, b - a, h);
        x.globalAlpha = 1;
        x.fillRect(a, h - raya, b - a, raya);
        x.restore();
    }
}
// El nombre de una marca, en un cartelito pegado a su raya (a la izquierda, si a la derecha no entra).
function etiquetaEnOnda(x, texto, px, y, w, fondo, letra) {
    x.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
    const ancho = x.measureText(texto).width + 12;
    const x0 = px + ancho > w ? px - ancho : px;
    x.fillStyle = fondo;
    x.beginPath();
    x.roundRect(x0, y, ancho, 20, 4);
    x.fill();
    x.fillStyle = letra;
    x.textAlign = 'left';
    x.textBaseline = 'middle';
    x.fillText(texto, x0 + 6, y + 10.5);
}
function dibujarOndas() {
    if (!m) return;
    const r = m.ronda;
    const lejos = document.getElementById('ronda-onda');
    const cerca = document.getElementById('ronda-zoom');
    if (!lejos || !cerca) return;
    const dur = duracionDeRonda(r);

    pintarLed();
    const rel = document.getElementById('ronda-reloj');
    const dicho = `${Math.floor(m.t / 60)}:${String(Math.floor(m.t % 60)).padStart(2, '0')},${Math.floor((m.t % 1) * 10)}`;
    if (rel && rel.textContent !== dicho) rel.textContent = dicho;

    // Toda la ronda.
    let { x, w, h } = lienzoNitido(lejos);
    x.clearRect(0, 0, w, h);
    if (m.picos) barras(x, m.picos.lejos.valores, m.picos.lejos.paso, m.audio.desde, 0, dur, w, h, '#3d5a48');
    franjasDelCartel(x, (t) => (t / dur) * w, w, h, 3);
    r.aciertos.forEach((a, k) => {
        const px = (a.momento / dur) * w;
        const elegido = k === m.sel;
        x.fillStyle = elegido ? CELESTE : '#7f93a8';
        x.fillRect(px - (elegido ? 1 : 0.5), 0, elegido ? 2 : 1, h);
    });
    // El cursor (lo que muestra el tablero y desde donde se escucha).
    x.fillStyle = '#ffd34d';
    x.fillRect((m.t / dur) * w - 1, 0, 2, h);

    // De cerca, el elegido.
    ({ x, w, h } = lienzoNitido(cerca));
    x.clearRect(0, 0, w, h);
    const a = r.aciertos[m.sel];
    const ayuda = document.getElementById('ronda-ayuda');
    if (!a) {
        if (ayuda && ayuda.textContent !== 'Esta ronda no tiene aciertos.') ayuda.textContent = 'Esta ronda no tiene aciertos.';
        return;
    }
    // Mientras suena, la onda de cerca va con el cursor (marcando no: queda en la que sigue).
    if (m.rep && m.modo !== 'marcar') {
        const [v0, v1] = ventanaCerca();
        if (m.t > v1 || m.t < v0) m.ventana = [m.t - (v1 - v0) * 0.05, m.t + (v1 - v0) * 0.95];
    }
    const [t0, t1] = ventanaCerca();
    const enX = (t) => ((t - t0) / (t1 - t0)) * w;
    x.fillStyle = 'rgba(255,255,255,0.06)';
    for (let s = Math.ceil(t0); s <= t1; s++) x.fillRect(enX(s), 0, 1, h);
    if (m.picos) barras(x, m.picos.cerca.valores, m.picos.cerca.paso, m.audio.desde, t0, t1, w, h, '#5d8f6e');
    franjasDelCartel(x, enX, w, h, 4);
    // El toque: punteado (las rondas marcadas desde un video no tienen toque).
    const conToque = r.origen !== 'video';
    x.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
    x.fillStyle = 'rgba(255,255,255,0.8)';
    if (conToque) {
        x.strokeStyle = 'rgba(255,255,255,0.7)';
        x.setLineDash([4, 4]);
        x.lineWidth = 1;
        x.beginPath();
        x.moveTo(enX(a.toque) + 0.5, 0);
        x.lineTo(enX(a.toque) + 0.5, h);
        x.stroke();
        x.setLineDash([]);
        x.textBaseline = 'top';
        x.textAlign = 'right';
        x.fillText('toque', enX(a.toque) - 4, 4); // arriba; el nombre del club va abajo, así no se pisan
    }
    // Las otras respuestas que se ven, en gris, para no perderse al alejar.
    let hasta = -Infinity;
    r.aciertos.forEach((b, k) => {
        if (k === m.sel || b.momento < t0 || b.momento > t1) return;
        x.fillStyle = '#7f93a8';
        x.fillRect(enX(b.momento) - 0.5, 0, 1, h);
        const texto = juegoDe(r).etiqueta(r, b).corto, px = enX(b.momento);
        if (px < hasta) return;
        etiquetaEnOnda(x, texto, px, h - 20, w, '#33413a', '#dfe7e1');
        hasta = px + x.measureText(texto).width + 16;
    });
    // La marca: donde aparece el escudo.
    const item = juegoDe(r).etiqueta(r, a);
    x.fillStyle = CELESTE;
    x.fillRect(enX(a.momento) - 1, 0, 3, h);
    x.textAlign = 'left';
    x.textBaseline = 'bottom';
    etiquetaEnOnda(x, item.corto, enX(a.momento), h - 20, w, CELESTE, '#07121f');
    // Las marcas de más (cuándo aparece el escudo, cuándo vuelve…): punteadas blancas, se agarran y se arrastran.
    for (const ex of extrasQueTiene(r, m.sel)) {
        const ap = ex.tiempo(r, m.sel);
        if (!Number.isFinite(ap)) continue;
        x.fillStyle = 'rgba(255,255,255,0.85)';
        for (let y = 0; y < h; y += 6) x.fillRect(enX(ap) - 1, y, 2, 3);
        etiquetaEnOnda(x, ex.corto ?? ex.rotulo, enX(ap), 0, w, '#e8efe9', '#0a0f0c');
    }
    // Las puntas del cartel LED: cuándo sale y cuándo se va. También se arrastran.
    const led = juegoDe(r).carteles;
    if (led) (r.carteles ?? []).forEach((tr) => {
        for (const [cual, rotulo] of [['desde', 'Sale el cartel'], ['hasta', 'Se va el cartel']]) {
            if (!Number.isFinite(tr[cual]) || tr[cual] < t0 || tr[cual] > t1) continue;
            x.fillStyle = led.color;
            for (let y = 0; y < h; y += 6) x.fillRect(enX(tr[cual]) - 1, y, 2, 3);
            etiquetaEnOnda(x, rotulo, enX(tr[cual]), 24, w, led.color, '#1a1030');
        }
    });
    // El cursor, siempre a la vista.
    if (m.t >= t0 && m.t <= t1) {
        x.fillStyle = '#ffd34d';
        x.fillRect(enX(m.t) - 1, 0, 2, h);
        x.beginPath();
        x.moveTo(enX(m.t) - 5, 0);
        x.lineTo(enX(m.t) + 5, 0);
        x.lineTo(enX(m.t), 7);
        x.fill();
    }
    // Con el mouse encima: adónde iría el cursor.
    if (m.encima !== undefined && !m.rep) {
        x.fillStyle = 'rgba(122,183,255,0.45)';
        x.fillRect(enX(m.encima), 0, 1, h);
        x.textAlign = 'left';
        x.textBaseline = 'top';
        x.fillStyle = 'rgba(122,183,255,0.9)';
        x.fillText(seg(Math.max(0, m.encima)), enX(m.encima) + 4, 4);
    }
    if (ayuda) {
        const dif = Math.round((a.toque - a.momento) * 10) / 10;
        const cuando = dif > 0 ? `${seg(dif)} antes del toque` : dif < 0 ? `${seg(-dif)} después del toque` : 'justo en el toque';
        const texto = `${item.corto}: ${item.frase} a los ${seg(a.momento)}${conToque ? `, ${cuando}` : ''}. `
            + (m.audio ? '' : 'Sin audio: mové el cursor mirando el tablero y tocá «Poner acá».');
        // Solo si cambió: mientras suena se dibuja 60 veces por segundo y reescribirlo rearmaba la página cada vez.
        if (ayuda.textContent !== texto) ayuda.textContent = texto;
    }
}

function pintarAciertos() {
    const caja = document.getElementById('ronda-aciertos');
    if (!caja || !m) return;
    const r = m.ronda, juego = juegoDe(r);
    if (!r.aciertos.length) caja.innerHTML = '<p class="ronda-explica">Esta ronda no tiene respuestas marcadas.</p>';
    else caja.innerHTML = r.aciertos.map((a, k) => {
        const x = juego.etiqueta(r, a), mini = juego.mini?.(r, a) ?? {};
        const si = k === m.sel;
        return `<div class="ronda-resp${si ? ' activo' : ''}" style="--club:${x.color}">
<button class="ronda-renglon${si ? ' activo' : ''}${a.movido ? ' movido' : ''}" data-sel="${k}" aria-expanded="${si}">
  <i>${k + 1}</i><span class="ronda-duo">${htmlMini(mini.src, x.corto, mini)}${mini.a ? htmlMini(mini.contra, mini.a, { clase: 'contra' }) : ''}</span>
  <span class="ronda-resp-texto"><b>${esc(x.corto)}</b><small>${mini.a ? `le gana a ${esc(mini.a)}` : esc(x.detalle)}</small></span>
  <span class="ronda-resp-seg" data-seg="${k}">${seg(a.momento)}</span>
</button>${si ? '<div class="ronda-detalle" id="ronda-detalle"></div>' : ''}</div>`;
    }).join('');
    pintarCaras();
    pintarExtra();
    if (m.selVista !== m.sel) verElegida();
    m.selVista = m.sel;
    notasDeTabs();
}
// La elegida, a la vista en su lista (en compu, que se recorre sola; en el celular no se mueve la página).
function verElegida() {
    const der = document.querySelector('.ronda-der > .ronda-panel:not([hidden])'), x = document.querySelector('.ronda-resp.activo');
    if (!der || !x || !der.contains(x) || getComputedStyle(der).overflowY !== 'auto') return;
    const a = der.getBoundingClientRect(), b = x.getBoundingClientRect();
    if (b.top < a.top) der.scrollTop -= a.top - b.top + 8;
    else if (b.bottom > a.bottom) der.scrollTop += Math.min(b.bottom - a.bottom + 8, b.top - a.top - 8);
}
// Arriba de la onda de toda la ronda, la carita de cada respuesta en su momento. Las que no entran (muy pegadas)
// quedan solo con su rayita; la elegida se ve siempre.
function pintarCaras() {
    const caja = document.getElementById('ronda-caras');
    if (!caja || !m) return;
    const r = m.ronda, juego = juegoDe(r), dur = duracionDeRonda(r), ancho = caja.clientWidth || 340;
    const px = r.aciertos.map((a) => (a.momento / dur) * ancho);
    const van = new Set(r.aciertos.length ? [m.sel] : []);
    for (const k of px.map((_, k) => k).sort((a, b) => px[a] - px[b])) if ([...van].every((v) => Math.abs(px[v] - px[k]) >= 27)) van.add(k);
    caja.innerHTML = [...van].map((k) => {
        const a = r.aciertos[k], x = juego.etiqueta(r, a), mini = juego.mini?.(r, a) ?? {};
        return `<button class="ronda-cara${k === m.sel ? ' activo' : ''}" data-sel="${k}" data-cara="${k}" style="left:${(a.momento / dur) * 100}%;--club:${x.color}" title="${esc(x.corto)} · ${seg(a.momento)}" tabindex="-1">${htmlMini(mini.src, x.corto, mini)}</button>`;
    }).join('');
}
// Mientras se arrastra una marca: solo los tiempos y el lugar de la carita (sin rearmar la lista).
function refrescarMarcas() {
    const dur = duracionDeRonda(m.ronda);
    m.ronda.aciertos.forEach((a, k) => {
        const t = document.querySelector(`[data-seg="${k}"]`);
        if (t) t.textContent = seg(a.momento);
        const c = document.querySelector(`[data-cara="${k}"]`);
        if (c) c.style.left = `${(a.momento / dur) * 100}%`;
    });
    pintarDetalle();
}
// En «Arranca», poner o sacar la presentación del juego (ex.entrada): el mismo botón que en Ajustes.
function suEntrada(ex, r) {
    const x = ex.entrada?.(r);
    return x ? `<button class="${x.id === 'no' ? 'ronda-texto' : 'ronda-chico ronda-mas'}" data-entrada="${x.id}">${esc(x.texto)}</button>` : '';
}
// Lo de la respuesta elegida, abierto debajo de su nombre: qué fue y sus momentos, cada uno con «Poner acá» (en el
// cursor amarillo).
function pintarDetalle() {
    const caja = document.getElementById('ronda-detalle');
    if (!caja || !m) return;
    const r = m.ronda, juego = juegoDe(r), a = r.aciertos[m.sel];
    if (!a) return;
    let html = '';
    const opciones = juego.opciones?.(r, a) ?? [];
    if (opciones.length) {
        html += `<div class="ronda-gana"><span>${esc(juego.rotuloOpciones ?? 'Va en')}</span><div class="ronda-gana-cuales${juego.opcionesCortas ? ' cortas' : ''}${juego.opcionesMuchas ? ' muchas' : ''}">${opciones.map((o, k) => `<button class="ronda-opcion${elegidaDe(juego, r, a) === k || (juego.medio?.tiene(a.cat) && Math.floor(a.cat) === k) ? ' activo' : ''}" data-opcion="${k}" style="--club:${o.color.toUpperCase() === '#FFFFFF' ? '#BBBBBB' : o.color}">${k < 10 ? `<kbd>${(k + 1) % 10}</kbd>` : ''}${esc(o.texto)}</button>`).join('')}${juego.medio?.de(a.cat) !== null && juego.medio ? `<button class="ronda-opcion ronda-medio${juego.medio.tiene(a.cat) ? ' activo' : ''}" data-medio style="--club:${opciones[Math.floor(a.cat)].color}"><kbd>,</kbd>${esc(juego.medio.texto(a.cat))}</button>` : ''}</div></div>`;
    }
    const fila = (rotulo, valor, botones, clase = '') => `<div class="ronda-momento ${clase}"><span>${esc(rotulo)}</span><b>${valor}</b><div>${botones}</div></div>`;
    const filas = [{ t: a.momento, html: fila(juego.rotuloMarca?.(r, a) ?? 'Respuesta', seg(a.momento), '<button class="ronda-chico" data-accion="aca" title="Pone la respuesta donde está el cursor (M)">Poner acá <kbd>M</kbd></button>', 'principal') }];
    for (const ex of extrasDe(juego)) {
        if (ex.tiene(r, m.sel)) {
            const elegido = ex.elegido(r, m.sel), t = ex.tiempo(r, m.sel), sin = !elegido && ex.nada && !(ex.solo && Number.isFinite(t)); // con las dos: `nada`, si todavía no tiene momento
            filas.push({
                t: sin || !Number.isFinite(t) ? Infinity : t,
                html: fila(ex.rotulo, sin ? `<small>${esc(ex.nada)}</small>` : `${seg(t)}${elegido || !ex.solo ? '' : `<small class="abajo">${esc(ex.solo(r, m.sel))}</small>`}${ex.nota ? `<small class="abajo">${esc(typeof ex.nota === 'function' ? ex.nota(r) : ex.nota)}</small>` : ''}`,
                    `${suEntrada(ex, r)}${elegido && ex.volver ? `<button class="ronda-texto" data-extra="${ex.que}:solo">${esc(ex.volver)}</button>` : ''}<button class="ronda-chico" data-extra="${ex.que}:aca" title="${esc(ex.aca)}">${sin ? esc(ex.aca) : 'Poner acá'}${ex.que === 'aparece' ? ' <kbd>A</kbd>' : ''}</button>`)
            });
        } else if (ex.que === 'aparece') {
            filas.push({ t: a.momento - 0.001, html: fila(ex.rotulo, `<small>${esc(ex.primero ?? 'al final de la presentación')}</small>`, '') });
        }
    }
    const suClave = juego.nombres?.de?.(r, a), suyo = suClave && juego.nombres.lista(r).find((x) => x.clave === suClave);
    if (suyo) html += `<label class="ronda-quien"><span>Cómo sale su nombre</span>${campoNombre(suyo)}</label>`;
    if (juego.quien) html += `<label class="ronda-quien"><span>¿A quién nombró?</span><select data-quien>${juego.quien(r).map((x) => { const i = r.aciertos.findIndex((y) => y.k === x.k); return `<option value="${x.k}"${x.k === a.k ? ' selected' : ''}>${esc(x.texto)}${i >= 0 && i !== m.sel ? ` (cambia con el ${i + 1}.º)` : ''}</option>`; }).join('')}</select></label>`;
    html += filas.sort((x, y) => x.t - y.t).map((x) => x.html).join('');
    html += '<p class="ronda-explica">Llevá el <em>cursor amarillo</em> al lugar y tocá «Poner acá», o arrastrá la raya en la onda.</p>';
    if (juego.sacaMarca && r.aciertos.length > 1) html += `<button class="ronda-texto rojo ronda-sacar-marca" data-accion="sacar-marca">${esc(juego.sacaMarca(r, a))}</button>`;
    caja.innerHTML = html;
    caja.onchange = (e) => {
        if (e.target.matches('[data-quien]')) cambiarQuien(Number(e.target.value));
        if (e.target.dataset.nombreDe !== undefined) ponerNombre(e.target.dataset.nombreDe, e.target.value);
    };
}
// Cómo sale el nombre de cada uno, para corregirlo en la ronda (juego.nombres). También en la pantalla de corte.
export const campoNombre = (x) => `<input type="text" data-nombre-de="${esc(x.clave)}" value="${esc(x.nombre)}" placeholder="${esc(x.entero || x.nombre)}" maxlength="26" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done" aria-label="Cómo sale el nombre de ${esc(x.entero || x.nombre)}">`;
export const htmlNombres = (juego, r) => `<div class="ronda-nombres">${juego.nombres.lista(r).map((x) => `<label>${campoNombre(x)}${x.de ? `<small>${esc(x.de)}</small>` : ''}</label>`).join('')}</div>
<p class="ronda-explica">Cambia en esta ronda; en la edición queda como estaba.</p>`;
async function ponerNombre(clave, texto) {
    const r = m.ronda, N = juegoDe(r).nombres, cambios = m.armando ? null : N.poner(r, clave, texto.replace(/\s+/g, ' ').trim());
    const antes = N.lista(r).find((x) => x.clave === clave)?.nombre;
    if (!cambios || texto.trim() === antes) return pintarExtra();
    await vestirRonda(cambios);
    if (m?.ronda === r) pintarAciertos();
}
// A quién nombró en la respuesta elegida (juego.quien). Si ese ya estaba en otra, se cambian de lugar: los momentos quedan donde están.
function cambiarQuien(k) {
    const r = m.ronda, a = r.aciertos[m.sel];
    if (!a || a.k === k || m.armando || !juegoDe(r).quien(r).some((x) => x.k === k)) return pintarDetalle();
    parar();
    const otra = r.aciertos.find((x) => x.k === k);
    if (otra) otra.k = a.k;
    a.k = k;
    guardarMarcas();
    pintarAciertos();
    dibujarTodo();
}

// Lo de toda la ronda (la pestaña «Ajustes»), en cajas que se abren.
function pintarExtra() {
    pintarDetalle();
    const caja = document.getElementById('ronda-extra');
    if (!caja || !m) return;
    const juego = juegoDe(m.ronda);
    const r = m.ronda;
    m.abiertas ??= new Set([juego.flechas ? 'flechas' : juego.entrada ? 'entrada' : juego.final ? 'final' : juego.retoques ? 'retoques' : juego.transiciones ? 'transicion' : juego.encuadre ? 'encuadre' : 'aspecto']);
    const abierta = (id) => (m.abiertas.has(id) ? ' open' : '');
    let html = '';
    if (juego.transiciones) {
        // Cómo se pasa de una gráfica a la otra (falta): se elige y se ve en el tablero, en el próximo cambio.
        const ya = juego.transiciones.de(r), T = juego.transiciones.lista;
        html += `<details class="ronda-caja" data-caja="transicion"${abierta('transicion')}><summary><b>Transición entre jugadores</b><small>${esc(T.find((x) => x.id === ya)?.texto ?? '')}</small></summary>
<p class="ronda-explica">Cómo se pasa de un jugador al siguiente (y al final). Al elegir una, el tablero va al próximo cambio: tocá el botón verde para verla.</p>
<div class="ronda-opciones">${T.map((x) => `<button class="ronda-opcion${x.id === ya ? ' activo' : ''}" data-transicion="${x.id}">${esc(x.texto)}</button>`).join('')}</div>
</details>`;
    }
    if (juego.aspecto) {
        // Lo que se cambió después de grabar, para esta ronda (PF, 22/12/2026: «sumalo a todos los juegos»): lo de la edición
        // o, en los que no tienen (con `datos`), lo de la app.
        const deLaApp = juego.aspecto.datos;
        html += `<details class="ronda-caja" data-caja="aspecto"${abierta('aspecto')}><summary><b>${deLaApp ? 'Traer lo que cambió' : 'Cambios de la edición'}</b><small>${deLaApp ? 'después de grabar' : 'después de grabar esta ronda'}</small></summary>
<p class="ronda-explica">${esc(juego.aspecto.trae)}</p>
<div class="ronda-botones"><button class="ronda-chico" data-traer-aspecto>${deLaApp ? 'Traer lo que cambió' : 'Traer lo que cambié en la edición'}</button></div>
</details>`;
    }
    if (juego.nombres) html += `<details class="ronda-caja" data-caja="nombres"${abierta('nombres')}><summary><b>Los nombres</b><small>cómo salen</small></summary>${htmlNombres(juego, r)}</details>`;
    if (juego.flechas) {
        // La flecha de «Mano a mano»: la misma siempre o la del que gana.
        const segun = r.flechas === 'propias';
        const una = (id, nombre) => `<button type="button" class="duelos-una-flecha" data-flechas-ronda="una" data-flecha-de="${esc(id)}" title="Cambiar sus colores"><canvas width="96" height="96" aria-hidden="true"></canvas><span>${esc(nombre)}</span></button>`;
        html += `<details class="ronda-caja" data-caja="flechas"${abierta('flechas')}><summary><b>La flecha</b><small>${segun ? 'según quién gana' : 'la misma siempre'}</small></summary>
<div class="ronda-opciones ronda-flechas-modo"><button class="ronda-opcion${segun ? '' : ' activo'}" data-flechas-ronda="iguales">La misma siempre</button><button class="ronda-opcion${segun ? ' activo' : ''}" data-flechas-ronda="propias">Según quién gana</button></div>
<p class="ronda-explica">${segun ? 'Cada vez que alguien gana sale su flecha, con los colores de su país o de su gráfica.' : 'Sale siempre la misma.'} Tocá una para ponerle los colores de una bandera o un equipo. Las marcas no se tocan.</p>
<div class="duelos-flechas">${una('', segun ? 'Presentación' : 'La flecha')}${segun ? r.jugadores.map((j) => una(j.id, j.nombre)).join('') : ''}</div>
${segun && r.jugadores.some((j) => j.flecha) ? '<button class="ronda-texto" data-flechas-ronda="suyas">Volver todas a las de su país o su gráfica</button>' : ''}
</details>`;
    }
    if (juego.entrada) {
        const F = juego.entrada, ya = F.de(r), nota = F.nota?.(r);
        html += `<details class="ronda-caja" data-caja="entrada"${abierta('entrada')}><summary><b>${esc(F.titulo)}</b><small>${esc(F.lista.find((x) => x.id === ya)?.texto.toLowerCase() ?? '')}</small></summary>
<div class="ronda-opciones ronda-entrada">${F.lista.map((x) => `<button class="ronda-opcion${x.id === ya ? ' activo' : ''}" data-entrada="${x.id}">${esc(x.texto)}</button>`).join('')}</div>${nota ? `
<p class="ronda-explica">${esc(nota)}</p>` : ''}
</details>`;
    }
    if (juego.final) {
        // Cómo queda al final («Calificá del 1 al 10»: ordenados o como salieron).
        const F = juego.final, ya = F.de(r);
        html += `<details class="ronda-caja" data-caja="final"${abierta('final')}><summary><b>${esc(F.titulo)}</b><small>${esc(F.lista.find((x) => x.id === ya)?.texto.toLowerCase() ?? '')}</small></summary>
<div class="ronda-opciones${F.lista.length === 2 ? ' ronda-entrada' : ''}">${F.lista.map((x) => `<button class="ronda-opcion${x.id === ya ? ' activo' : ''}" data-final="${x.id}">${esc(x.texto)}</button>`).join('')}</div>${F.mas ? `
<div class="ronda-opciones ronda-final-mas"><button class="ronda-opcion${F.mas.de(r) ? ' activo' : ''}" data-final-mas aria-pressed="${F.mas.de(r)}">${esc(F.mas.texto)}</button></div>` : ''}
</details>`;
    }
    if (juego.retoques) {
        // Lo que se cambia a ojo (el título de «¿Quién es más grande?»).
        const R = juego.retoques, ya = R.opciones.de(r), T = R.opciones.lista.find(([k]) => k === ya)?.[1] ?? '';
        html += `<details class="ronda-caja" data-caja="retoques"${abierta('retoques')}><summary><b>${esc(R.titulo)}</b><small>${esc(T.toLowerCase())}</small></summary>
<div class="ronda-opciones">${R.opciones.lista.map(([k, t]) => `<button class="ronda-opcion${k === ya ? ' activo' : ''}" data-retoque="${k}">${esc(t)}</button>`).join('')}</div>
${R.barras(r).map((b) => `<label class="cam-barra"><span>${b.rotulo} <b data-dice="${b.campo}">${b.dice(valorRetoque(r, b))}</b></span><input type="range" data-retoque-barra="${b.campo}" min="${b.min}" max="${b.max}" step="${b.paso}" value="${valorRetoque(r, b)}"></label>`).join('')}
</details>`;
    }
    if (juego.encuadre) {
        // Un juego puede traer su escala de entrada (en ¿Se va o se queda?, 80 %) y una recomendación.
        const normal = Math.round((juego.encuadre.normal?.escala ?? DE_ENTRADA[r.juego] ?? 1) * 100);
        const k = Math.round((Number(r.escala) || (juego.encuadre.normal?.escala ?? 1)) * 100), y = Math.round(Number(r.posY) || 0);
        html += `<details class="ronda-caja" data-caja="encuadre"${abierta('encuadre')}><summary><b>Tamaño y lugar de la gráfica</b><small>${k === normal && y === 0 ? `como viene${normal !== 100 ? ` (${normal} %)` : ''}` : `escala ${k} % · posición Y ${y}`}</small></summary>
<p class="ronda-explica">Escribí acá lo que pondrías en CapCut (Escala y Posición Y) y en CapCut dejá la gráfica en 100 % y 0: así ${juego.encuadre.normal || juego.presentacion?.caras ? 'las caras entran desde el borde de la pantalla y no aparecen cortadas' : 'los escudos entran desde el borde de la pantalla y no aparecen cortados'}.${juego.encuadre.recomendado ? ` <b>${esc(juego.encuadre.recomendado)}</b>` : ''}</p>
<div class="ronda-fila"><label class="ronda-etq" for="campo-escala">Escala</label><input class="ronda-campo" id="campo-escala" type="number" step="1" min="${juego.encuadre.escala.min * 100}" max="${juego.encuadre.escala.max * 100}" value="${k}" data-campo="escala"><span class="ronda-unidad">%</span></div>
<div class="ronda-fila"><label class="ronda-etq" for="campo-posy">Posición Y</label><input class="ronda-campo" id="campo-posy" type="number" step="1" min="${juego.encuadre.posY.min}" max="${juego.encuadre.posY.max}" value="${y}" data-campo="posY"><span class="ronda-unidad">más es más arriba</span></div>
${juego.filas ? (() => {
    const G = juego.filas.de ? { fila: juego.filas.de(r) } : grillaDeRonda(r);
    return `<div class="ronda-fila"><label class="ronda-etq" for="campo-filas">Filas</label><input class="ronda-campo" id="campo-filas" type="number" step="1" min="0" max="6" value="${Number.isInteger(r.filas) ? r.filas : 0}" data-campo="filas"><span class="ronda-unidad">0 es automático · hoy: ${G.fila.join(' + ')}</span></div>`;
})() : ''}
${k !== normal || y !== 0 ? `<button class="ronda-texto" data-campo-cero="encuadre">Volver a como viene (${normal} % y 0)</button>` : ''}
</details>`;
    }
    if (juego.carteles) {
        // El cartel LED de MAPAFUT.COM (Adivina la formación, PF, 20/12/2026): cada vez que sale y cuándo se va.
        const veces = r.carteles ?? [];
        const seg = (x) => (Number.isFinite(x) ? (Math.round(x * 10) / 10).toFixed(1) : '');
        const punta = (i, cual, rotulo, valor, mas = '') => `<div class="ronda-momento"><span>${rotulo}</span><b><input class="ronda-campo" type="number" step="0.1" min="0" value="${seg(valor)}" placeholder="${veces[i + 1] ? 'sigue' : 'al final'}" data-campo="cartel:${i}:${cual}" aria-label="${rotulo} (segundos)"> ${Number.isFinite(valor) ? 's' : ''}</b><div>${mas}<button class="ronda-chico" data-cartel-aca="${i}:${cual}">Poner acá</button></div></div>`;
        html += `<details class="ronda-caja" data-caja="carteles"${abierta('carteles')}><summary><b>Cartel LED de MapaFut</b><small>${veces.length ? `sale ${veces.length} ${veces.length === 1 ? 'vez' : 'veces'}` : 'no sale'}</small></summary>
<p class="ronda-explica">El de MAPAFUT.COM, al pie de la cancha. Llevá el <em>cursor amarillo</em> adonde querés que salga y tocá el botón; después, adonde querés que se vaya, y lo tocás de nuevo. Puede salir las veces que quieras; si no marcás cuándo se va, queda hasta el final. En la compu, también se corre arrastrando las puntas en la onda.</p>
${botonLed}
${veces.map((x, i) => `<div class="cartel-vez"><p><b>${veces.length > 1 ? `${i + 1}.ª vez` : 'Una vez'}</b><button class="ronda-texto rojo" data-cartel-sacar="${i}">Sacar</button></p>
${punta(i, 'desde', 'Sale', x.desde)}${punta(i, 'hasta', 'Se va', x.hasta, Number.isFinite(x.hasta) && !veces[i + 1] ? `<button class="ronda-texto" data-cartel-queda="${i}">Hasta el final</button>` : '')}</div>`).join('')}
</details>`;
    }
    if (juego.woosh) {
        const n = Number(r.woosh) || 0;
        html += `<details class="ronda-caja" data-caja="woosh"${abierta('woosh')}><summary><b>Woosh</b><small>${n === 0 ? 'normal' : `${Math.abs(n)} ${Math.abs(n) === 1 ? 'cuadro' : 'cuadros'} ${n > 0 ? 'después' : 'antes'}`}</small></summary>
<p class="ronda-explica">${r.juego === 'grilla' ? `Normal: en la presentación, cuando asoma cada uno y cuando sale el último${r.wooshCrece === true ? '; en el juego, a mitad de camino de cada uno que crece' : ''}.` : 'Normal: suena cuando ya se ve un tercio del escudo que entra.'} Si lo sentís temprano, sumale cuadros; si lo sentís tarde, restale.</p>
${r.juego === 'grilla' ? `<label class="pres-sola"><input type="checkbox" data-campo="wooshCrece"${r.wooshCrece === true ? ' checked' : ''}> También cuando crece cada jugador (si no, en el juego suenan solo las respuestas)</label>` : ''}
<div class="ronda-fila"><label class="ronda-etq" for="campo-woosh">Correrlo</label><input class="ronda-campo" id="campo-woosh" type="number" step="1" min="${juego.woosh.min}" max="${juego.woosh.max}" value="${n}" data-campo="woosh"><span class="ronda-unidad">cuadros (más es más tarde)</span></div>
</details>`;
    }
    if (juego.tonos && juego.tonosCaja) {
        // Los colores de un formato que dice cuáles tiene (la pirámide).
        const t = juego.tonos(r), C = juego.tonosCaja;
        const aMano = C.campos.some(([k]) => r.tonos?.[k]);
        html += `<details class="ronda-caja" data-caja="tonos"${abierta('tonos')}><summary><b>${esc(C.titulo)}</b><small>${aMano ? C.aMano : C.solos}</small></summary>
<p class="ronda-explica">${esc(C.explica)}</p>
${C.campos.map(([k, rotulo]) => `<div class="ronda-fila"><label class="ronda-etq" for="campo-tono-${k}">${esc(rotulo)}</label><input class="ronda-color" id="campo-tono-${k}" type="color" value="${t[k].toLowerCase()}" data-campo="tono:${k}"></div>`).join('')}
${aMano ? `<button class="ronda-texto" data-campo-cero="tonos">${esc(C.cero)}</button>` : ''}
</details>`;
    } else if (juego.tonos) {
        const t = juego.tonos(r);
        const aMano = !!(r.tonos?.barra || r.tonos?.circulo);
        html += `<details class="ronda-caja" data-caja="tonos"${abierta('tonos')}><summary><b>Colores de la barra</b><small>${aMano ? 'elegidos a mano' : 'los de la placa'}</small></summary>
<p class="ronda-explica">La barra y el círculo con el escudo del equipo. Salen de la placa; si querés otros, elegilos acá.</p>
<div class="ronda-fila"><label class="ronda-etq" for="campo-tono-barra">Barra</label><input class="ronda-color" id="campo-tono-barra" type="color" value="${t.barra.toLowerCase()}" data-campo="tonoBarra"></div>
<div class="ronda-fila"><label class="ronda-etq" for="campo-tono-circulo">Círculo</label><input class="ronda-color" id="campo-tono-circulo" type="color" value="${t.circulo.toLowerCase()}" data-campo="tonoCirculo"></div>
${aMano ? '<button class="ronda-texto" data-campo-cero="tonos">Volver a los de la placa</button>' : ''}
</details>`;
    }
    caja.innerHTML = html;
    if (juego.flechas) for (const b of caja.querySelectorAll('[data-flecha-de]')) pintarMuestraFlecha(b.querySelector('canvas'), juego.flechas.de(r, b.dataset.flechaDe || null));
    pintarPresentacion();
}

// ---------- 1 · La presentación (en los formatos de categorías) ----------
// Los escudos que pasan antes del primer club, en fila y en orden: se sacan con la cruz, se suman de los clubes del
// juego que no están, y se ve cómo queda con «Ver la presentación». Arranca en un segundo del video que se elige (o
// sola: termina 1 s antes de la primera respuesta). Los que no entran en el tiempo se ven apagados.
// Los que pueden pasar ({ src: su clave, img, nombre }) y la lista que pasa: en categorías, los escudos (r.items y
// r.presentacion); un juego puede dar los suyos (juego.presentacion.items y .lista: en ¿Se va o se queda?, los
// jugadores, por su id, y sin lista elegida pasan los que el juego pone solo).
const itemsDePres = (juego, r) => juego.presentacion.items?.(r) ?? (r.items ?? []).map((it) => ({ src: it.src, img: it.src, nombre: it.nombre }));
const listaDePres = (juego, r) => juego.presentacion.lista?.(r) ?? r.presentacion ?? [];
// En qué cuadros se cuentan los tiempos de la gráfica: los del video de la cámara, o a mano (js/cuadros.js).
const htmlCuadros = (juego, r) => (juego.cuadros ? `<div class="ronda-fila pres-cuadros"><span class="ronda-etq">Tiempos a</span>${[[30, 'Como CapCut con un video a 30: cada gráfica de la presentación dura un segundo, si entran todas'], [60, 'Como CapCut con un video a 60: cada gráfica de la presentación dura medio segundo']].map(([n, que]) => `<button class="ronda-chico${cuadrosDeRonda(r) === n ? ' activo' : ''}" data-pres="c${n}" aria-pressed="${cuadrosDeRonda(r) === n}" title="${que}">${n} cuadros</button>`).join('')}</div>` : '');
function pintarPresentacion() {
    const caja = document.getElementById('ronda-pres');
    if (!caja || !m) return;
    const r = m.ronda;
    const juego = juegoDe(r);
    if (!juego.presentacion) {
        caja.innerHTML = '';
        return;
    }
    const lista = listaDePres(juego, r);
    const items = itemsDePres(juego, r);
    const imgDe = (src) => items.find((it) => it.src === src)?.img ?? src;
    const cara = juego.presentacion.caras ? ' cara' : '';
    const [pasan] = juego.presentacion.pasan(r);
    const desde = juego.presentacion.desde(r);
    const llega = juego.presentacion.llega(r);
    const sola = r.desde == null;
    const nombreDe = (src) => items.find((it) => it.src === src)?.nombre ?? decodeURI(src.split('/').pop().replace(/\.\w+$/, ''));
    const todos = !!juego.presentacion.todos; // en la grilla pueden pasar todos: el primero no entra último
    const primero = todos ? null : juego.presentacion.primero ? juego.presentacion.primero(r) : items[0];
    // Los que entran al final y se quedan: uno, o los dos del primer duelo en «Mano a mano» (primero da una lista).
    const quedan = [].concat(primero ?? []).filter(Boolean);
    const explica = juego.presentacion.explica; // un juego puede contar su presentación a su manera
    const libres = (todos || juego.presentacion.primero ? items : items.slice(1)).filter((it) => !lista.includes(it.src));
    const viendo = m.modo === 'previa' && m.verPres;
    caja.innerHTML = `<section class="ronda-caja">
  ${!lista.length ? `<p class="ronda-explica">Sin presentación: ${explica ? esc(explica.sin) : todos ? 'la grilla está desde el principio y el primero crece cuando lo preguntan' : 'el primero aparece solo, sin que pase nadie antes'}.</p>
  <div class="ronda-botones">
    <button class="ronda-chico fuerte" data-pres="todas">Poner la presentación (todos)</button>
    <button class="ronda-chico" data-pres="sumar"${libres.length ? '' : ' disabled'}>+ Sumar uno</button>
  </div>
  ${m.sumandoPres && libres.length ? `<div class="pres-elegir"><span>Tocá el que querés sumar:</span><div class="pres-fila">${libres.map((it) => `<button class="pres-escudo${cara}" data-pres-sumar="${esc(it.src)}" title="${esc(it.nombre)}"><img src="${esc(it.img)}" alt=""></button>`).join('')}</div></div>` : ''}
  ${htmlCuadros(juego, r)}
</section>` : `<p class="ronda-explica">${explica ? esc(explica.con(quedan)) : todos ? 'Pasan rápido antes de arrancar, con la grilla atrás.' : `Pasan rápido antes de arrancar. Al final queda ${esc(primero?.nombre ?? 'el primero')}.`} Tocá una cara para moverla.</p>
  <div class="pres-fila pres-orden${juego.presentacion.pares ? ' pares' : ''}">${lista.map((src, k) => `<span class="pres-escudo${cara}${k < pasan ? '' : ' fuera'}${m.presElegido === k ? ' elegido' : ''}" data-pres-elegir="${k}" draggable="true" title="${esc(nombreDe(src))}${k < pasan ? '' : ': no entra en el tiempo'} · tocalo para moverlo (o arrastralo)"><img src="${esc(imgDe(src))}" alt=""><button class="pres-quitar" data-pres-quitar="${k}" aria-label="Sacar ${esc(nombreDe(src))}">×</button></span>`).join('')}${quedan.map((q) => `<span class="pres-escudo primero${cara}" title="${esc(q.nombre)}: entra último y se queda"><img src="${esc(q.img ?? q.src)}" alt=""><small>queda</small></span>`).join('')}</div>
  ${m.presElegido != null && lista[m.presElegido] ? `<div class="ronda-botones pres-mover"><span>${esc(nombreDe(lista[m.presElegido]))}:</span><button class="ronda-chico" data-pres="antes"${m.presElegido > 0 ? '' : ' disabled'}>◀ Antes</button><button class="ronda-chico" data-pres="despues"${m.presElegido < lista.length - 1 ? '' : ' disabled'}>Después ▶</button><button class="ronda-chico" data-pres="primero"${m.presElegido > 0 ? '' : ' disabled'}>Primero</button></div>` : ''}
  ${pasan < lista.length ? `<p class="ronda-explica aviso">Pasan ${pasan} de ${lista.length}: los apagados no llegan. Para que pasen todos, hacé que empiece antes.</p>` : ''}
  <div class="ronda-botones">
    <button class="ronda-chico fuerte" data-pres="ver">${viendo ? `${iconoPausa}Parar` : `${iconoPlay}Ver la presentación`}</button>
    <button class="ronda-chico" data-pres="sumar"${libres.length ? '' : ' disabled'}>+ Sumar</button>
    <button class="ronda-chico" data-pres="mezclar"${lista.length > 1 ? '' : ' disabled'}>Mezclar</button>
    <button class="ronda-texto" data-pres="ninguna">Sin presentación</button>
  </div>
  ${m.sumandoPres && libres.length ? `<div class="pres-elegir"><span>Tocá el que querés sumar (va al final):</span><div class="pres-fila">${libres.map((it) => `<button class="pres-escudo${cara}" data-pres-sumar="${esc(it.src)}" title="${esc(it.nombre)}"><img src="${esc(it.img)}" alt=""></button>`).join('')}</div></div>` : ''}
  <div class="ronda-fila pres-empieza"><label class="ronda-etq" for="campo-desde">Empieza</label><input class="ronda-campo" id="campo-desde" type="number" step="0.1" min="0" value="${Math.round(desde * 10) / 10}" data-campo="desde"><span class="ronda-unidad">s · dura ${seg(Math.max(0, llega - desde))}</span><button class="ronda-chico" data-pres="cursor" title="Que empiece donde está el cursor amarillo">Poner acá</button></div>
  ${htmlCuadros(juego, r)}
  <label class="pres-sola"><input type="checkbox" data-campo="sola"${sola ? ' checked' : ''}> Ubicarla sola, justo antes de la primera respuesta</label>
</section>`}`;
    arrastrarPresentacion(caja);
}

// Arrastrar una cara (o un escudo) a otro lugar de la fila, en la compu.
function arrastrarPresentacion(caja) {
    let desde = null;
    for (const el of caja.querySelectorAll('[data-pres-elegir]')) {
        el.addEventListener('dragstart', (e) => {
            desde = Number(el.dataset.presElegir);
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', String(desde));
        });
        el.addEventListener('dragover', (e) => {
            if (desde === null) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
        });
        el.addEventListener('drop', (e) => {
            e.preventDefault();
            const hasta = Number(el.dataset.presElegir);
            if (desde !== null && hasta !== desde) tocarPresentacion('mover', desde, null, hasta);
            desde = null;
        });
        el.addEventListener('dragend', () => (desde = null));
    }
}

function tocarPresentacion(que, k, src, hasta) {
    const r = m.ronda;
    const juego = juegoDe(r);
    if (que === 'ver') {
        if (m.modo === 'previa' && m.verPres) return parar();
        const desde = juego.presentacion.desde(r);
        const hasta = Math.min(duracionDeRonda(r), juego.presentacion.llega(r) + 0.8);
        reproducir(Math.max(0, desde - 0.4), hasta, { modo: 'previa', efectos: true });
        m.verPres = true;
        return pintarPresentacion();
    }
    if (que === 'sumar') {
        m.sumandoPres = !m.sumandoPres;
        return pintarPresentacion();
    }
    if (que === 'elegir') {
        m.presElegido = m.presElegido === k ? null : k;
        return pintarPresentacion();
    }
    if (que === 'cursor') return ponerCampo('desde', m.t);
    parar();
    if (que === 'c30' || que === 'c60') {
        r.cuadros = Number(que.slice(1));
        m.video = null;
        m.efectos = null;
        pintarSalida();
        cambiarRonda(m.id, { cuadros: r.cuadros }).catch(() => {});
        anotar();
        pintarExtra();
        return dibujarTodo();
    }
    const lista = [...listaDePres(juego, r)];
    const items = itemsDePres(juego, r);
    const puedenPasar = juego.presentacion.todos || juego.presentacion.primero ? items : items.slice(1);
    const pasanAntes = juego.presentacion.pasan(r)[0];
    const pasar = (de, a) => {
        if (de < 0 || de >= lista.length || a < 0 || a >= lista.length || de === a) return false;
        lista.splice(a, 0, ...lista.splice(de, 1));
        return true;
    };
    if (que === 'quitar') {
        lista.splice(k, 1);
        m.presElegido = null;
    } else if (que === 'antes' || que === 'despues' || que === 'primero') {
        const de = m.presElegido;
        const a = que === 'primero' ? 0 : de + (que === 'antes' ? -1 : 1);
        if (de == null || !pasar(de, a)) return;
        m.presElegido = a;
    } else if (que === 'mover') {
        if (!pasar(k, hasta)) return;
        m.presElegido = hasta;
    } else if (que === 'ninguna') {
        lista.splice(0);
        r.desde = null;
        m.presElegido = null;
    } else if (que === 'todas') lista.splice(0, lista.length, ...puedenPasar.map((it) => it.src));
    else if (que === 'agregar' && src && !lista.includes(src)) lista.splice(pasanAntes, 0, src); // a la fila de los que pasan
    else if (que === 'mezclar') {
        for (let i = lista.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [lista[i], lista[j]] = [lista[j], lista[i]];
        }
    } else return;
    r.presentacion = lista;
    if (que === 'agregar' && !puedenPasar.some((it) => !lista.includes(it.src))) m.sumandoPres = false;
    // Si el que se sumó no entra en el tiempo, la presentación arranca antes, lo justo (no antes del principio): así
    // siempre se puede probar cómo queda con uno más, y si no gusta, se saca (PF, 15/12/2026).
    const cambios = { presentacion: lista, ...(que === 'ninguna' ? { desde: null } : {}) };
    if (que === 'agregar' && r.desde != null) {
        const [min] = juego.presentacion.limites(r);
        while (r.desde > min && juego.presentacion.pasan(r)[0] < pasanAntes + 1) r.desde = Math.max(min, Math.round((r.desde - 1 / 60) * 60) / 60);
        cambios.desde = r.desde;
    }
    m.video = null;
    m.efectos = null;
    pintarSalida();
    cambiarRonda(m.id, cambios).catch(() => {});
    anotar();
    pintarExtra();
    dibujarTodo();
}

// Un número escrito en una de las cajas (presentación, tamaño, woosh).
function ponerCampo(campo, texto) {
    if (campo?.startsWith('cartel:')) {
        const [, i, cual] = campo.split(':');
        const vacio = !String(texto).trim() && cual === 'hasta'; // sin cuándo se va: queda puesto
        const n = Number(String(texto).replace(',', '.'));
        const lista = (m.ronda.carteles ?? []).map((x) => ({ ...x }));
        if ((!vacio && (!String(texto).trim() || !Number.isFinite(n))) || !lista[i]) return pintarExtra();
        lista[i][cual] = vacio ? null : n;
        parar();
        return ponerCarteles(lista, vacio ? null : n);
    }
    if (campo === 'tonoBarra' || campo === 'tonoCirculo') return ponerTono(campo === 'tonoBarra' ? 'barra' : 'circulo', texto);
    if (campo?.startsWith('tono:')) return ponerTono(campo.slice(5), texto);
    const juego = juegoDe(m.ronda);
    const n = Number(String(texto).replace(',', '.'));
    if (!Number.isFinite(n)) return pintarExtra();
    parar();
    const r = m.ronda;
    const entre = (x, min, max) => Math.max(min, Math.min(max, x));
    if (campo === 'desde' && juego.presentacion) {
        const [min, max] = juego.presentacion.limites(r);
        r.desde = Math.round(entre(n, min, max) * 100) / 100;
    } else if (campo === 'escala' && juego.encuadre) {
        r.escala = entre(Math.round(n) / 100, juego.encuadre.escala.min, juego.encuadre.escala.max);
    } else if (campo === 'posY' && juego.encuadre) {
        r.posY = entre(Math.round(n), juego.encuadre.posY.min, juego.encuadre.posY.max);
    } else if (campo === 'woosh' && juego.woosh) {
        r.woosh = entre(Math.round(n), juego.woosh.min, juego.woosh.max);
    } else if (campo === 'wooshCrece' && juego.filas) {
        if (n) r.wooshCrece = true;
        else delete r.wooshCrece;
    } else if (campo === 'filas' && juego.filas) {
        const f = entre(Math.round(n), 0, 6);
        if (f) r.filas = f;
        else delete r.filas;
    } else {
        return;
    }
    if (campo === 'escala' || campo === 'posY') guardarEncuadreUsado();
    m.video = null;
    m.efectos = null;
    pintarSalida();
    cambiarRonda(m.id, { desde: r.desde ?? null, escala: r.escala, posY: r.posY, woosh: r.woosh, filas: r.filas, wooshCrece: r.wooshCrece }).catch(() => {});
    anotar();
    if (campo === 'desde') m.t = juego.presentacion.desde(r) + 0.4;
    pintarExtra();
    dibujarTodo();
}

// ---------- El cartel LED ----------
// Cuándo sale y cuándo se va (PF, 22/12/2026: «tanto marcar cuándo quiero que aparezca como cuándo quiero que
// desaparezca»), las veces que se quiera. Las cuentas son las del motor (`carteles` del juego). Un solo botón, que dice lo
// que va a pasar en el cursor: está arriba de la onda de cerca y en Ajustes.
const botonLed = '<button class="ronda-chico ronda-led" data-accion="cartel" title="El cartel de MAPAFUT.COM, en el cursor (L)"><i></i><span>Sale el cartel LED acá</span> <kbd>L</kbd></button>';
function pintarLed() {
    const C = juegoDe(m.ronda).carteles;
    if (!C) return;
    const puesto = Boolean(C.esta(m.ronda.carteles, m.t)), dice = puesto ? 'Se va el cartel LED acá' : 'Sale el cartel LED acá';
    for (const b of document.querySelectorAll('.ronda-led')) {
        const texto = b.querySelector('span');
        if (texto.textContent === dice) continue; // mientras suena, se mira en cada cuadro
        texto.textContent = dice;
        b.classList.toggle('prendido', puesto);
    }
}
// En el cursor. Si estaba sonando, sigue: se puede ir marcando mientras se escucha.
function cartelAca() {
    if (sePuedeMover() && juegoDe(m.ronda).carteles) ponerCarteles(juegoDe(m.ronda).carteles.tocar(m.ronda.carteles, m.t));
}
// Mientras se arrastra una punta. No pasa del final de la gráfica.
function correrCartel(que, t) {
    const [, i, cual] = que.split(':'), r = m.ronda;
    r.carteles = juegoDe(r).carteles.mover(r.carteles, Number(i), cual, t, duracionDeRonda({ ...r, carteles: [] }));
}
// Con `ver`, el cursor va un poco antes de ese segundo, para mirarlo con el botón verde.
function ponerCarteles(lista, ver = null) {
    const r = m.ronda;
    r.carteles = juegoDe(r).carteles.limpiar(lista);
    m.video = null;
    m.efectos = null;
    pintarSalida();
    cambiarRonda(m.id, { carteles: r.carteles }).catch(() => {});
    anotar();
    if (ver !== null) m.t = Math.max(0, ver - 0.5);
    pintarExtra();
    dibujarTodo();
}

// La transición entre jugadores (falta). Lleva el tablero un poco antes del próximo cambio, para verla con Escuchar.
// La flecha de «Mano a mano» en una ronda guardada: cambia cómo se ve, nunca las marcas.
async function vestirRonda(cambios, verA = null) {
    const yo = m, r = m.ronda;
    parar();
    Object.assign(r, cambios);
    anotar();
    m.video = null;
    m.efectos = null;
    pintarSalida();
    cambiarRonda(m.id, { ...cambios, peso: undefined }).catch(() => alert('No se pudo guardar el cambio en este navegador (¿falta lugar?).'));
    await juegoDe(r).preparar(r).catch(() => {});
    if (m !== yo) return;
    const t = verA ? juegoDe(r).flechas.cuando(r, verA) : undefined;
    if (Number.isFinite(t) && t < 1e8) m.t = t + 0.25;
    pintarExtra();
    dibujarTodo();
}
// Lo que se cambió después de grabar (los colores, las fotos, los nombres), en todos los juegos.
async function traerAspecto() {
    const r = m.ronda, yo = m;
    const cambios = await juegoDe(r).aspecto.de(r).catch(() => null);
    if (m !== yo) return;
    const deLaApp = juegoDe(r).aspecto.datos;
    if (!cambios) return alert(deLaApp ? 'Lo de esta ronda ya no está en la app: queda como se grabó.' : 'La edición de esta ronda ya no está.');
    await vestirRonda(cambios);
    if (m !== yo) return;
    pintarAciertos();
    pintarFotos();
    const boton = document.querySelector('[data-traer-aspecto]');
    if (boton) boton.textContent = deLaApp ? 'Listo: quedó como está ahora' : 'Listo: quedó como en la edición';
}
// Cómo arranca la ronda (la presentación del 11 ideal): cambia y se va a mirarlo.
async function tocarEntrada(que) {
    const r = m.ronda, yo = m;
    await vestirRonda(juegoDe(r).entrada.cambio(que));
    if (m !== yo) return;
    m.t = Math.max(0, (juegoDe(r).inicio?.(r) ?? 0) + 0.8);
    dibujarTodo();
}
// «Al final», de «Calificá del 1 al 10»: cambia cómo queda y se va a verlo.
async function tocarFinal(que) {
    const r = m.ronda, yo = m;
    const F = juegoDe(r).final;
    await vestirRonda(que === null ? F.mas.cambio(!F.mas.de(r)) : F.cambio(que));
    if (m !== yo) return;
    m.t = Math.max(0, duracionDeRonda(r) - 0.6);
    dibujarTodo();
}
async function tocarFlechas(que, id) {
    const r = m.ronda, yo = m;
    if (que === 'iguales') return vestirRonda({ flechas: 'iguales' });
    if (que === 'propias') {
        const jugadores = await banderasParaRonda(r);
        const primero = r.aciertos.find((a) => a.momento < 1e8);
        const gano = primero && r.jugadores[primero.cat === 1 ? primero.k + 1 : 0]?.id;
        return m === yo ? vestirRonda({ flechas: 'propias', jugadores }, gano) : undefined;
    }
    if (que === 'suyas') return vestirRonda({ jugadores: r.jugadores.map(({ flecha, ...j }) => j) });
    parar();
    elegirColoresDe(document.getElementById('app'), {
        titulo: id ? `La flecha de ${r.jugadores.find((j) => j.id === id)?.nombre ?? ''}` : 'Los colores de la flecha',
        elegir: ({ colores }) => {
            if (m !== yo) return;
            const { colores: suyos, dibujo, franjas, ...resto } = juegoDe(r).flechas.de(r, id || null);
            const flecha = { ...resto, ...dibujoDeColores(colores) };
            if (id) vestirRonda({ jugadores: r.jugadores.map((j) => (j.id === id ? { ...j, flecha } : j)) }, id);
            else vestirRonda({ flecha });
        }
    });
}

function ponerTransicion(id) {
    const juego = juegoDe(m.ronda);
    if (!juego.transiciones?.lista.some((x) => x.id === id)) return;
    parar();
    const r = m.ronda;
    r.transicion = id;
    m.video = null;
    m.efectos = null;
    pintarSalida();
    cambiarRonda(m.id, { transicion: id }).catch(() => {});
    anotar();
    // El cambio más cercano después de la respuesta elegida (o el primero).
    const desde = r.aciertos[m.sel]?.momento ?? 0;
    const cambios = juego.transiciones.cambios(r);
    m.t = Math.max(0, (cambios.find((x) => x > desde) ?? cambios[0] ?? 0) - 0.6);
    pintarExtra();
    dibujarTodo();
}

// Los colores de la barra en «Más grande o más chico» (cual: 'barra' o 'circulo'; null vuelve a los de la placa).
function ponerTono(cual, valor) {
    const juego = juegoDe(m.ronda);
    if (!juego.tonos) return;
    const r = m.ronda;
    if (cual === null) delete r.tonos;
    else {
        if (!/^#[0-9a-f]{6}$/i.test(valor ?? '')) return pintarExtra();
        r.tonos = { ...juego.tonos(r), [cual]: valor.toUpperCase() };
    }
    parar();
    m.video = null;
    m.efectos = null;
    pintarSalida();
    cambiarRonda(m.id, { tonos: r.tonos ?? null }).catch(() => {});
    anotar();
    pintarExtra();
    dibujarTodo();
}

const DE_CATEGORIAS = new Set(['categorias', 'grilla', 'escala', 'piramide']); // comparten el último que se usó (js/categorias.js)
const guardarEncuadreUsado = () => recordarEncuadre(m.ronda);
export function recordarEncuadre(r) {
    if (juegoDe(r).encuadre?.normal) return; // el de ¿Se va o se queda? es suyo: no cambia el de los demás formatos
    if (!DE_CATEGORIAS.has(r.juego)) return recordarEncuadreDe(r.juego, r); // cada juego, el suyo
    try {
        localStorage.setItem('pfc:categorias:encuadre', JSON.stringify({ escala: r.escala ?? 1, posY: r.posY ?? 0 }));
    } catch {
        /* queda solo en la ronda */
    }
}

// La opción que tiene puesta una respuesta: su `cat`, o lo que diga el juego (los que cambian otra cosa).
const elegidaDe = (juego, r, a) => (juego.opcionDe ? juego.opcionDe(r, a) : a.cat);
function elegirOpcion(k) {
    const a = m.ronda.aciertos[m.sel];
    const opciones = juegoDe(m.ronda).opciones?.(m.ronda, a);
    if (!a || !opciones || k < 0 || k >= opciones.length || elegidaDe(juegoDe(m.ronda), m.ronda, a) === k) return;
    ponerCat(a, k);
}
// El medio punto (los juegos con `medio`: «Calificá del 1 al 10»): se lo pone a la nota elegida, o se lo saca.
function ponerMedio() {
    const a = m.ronda.aciertos[m.sel], cat = a && m.modo !== 'marcar' ? juegoDe(m.ronda).medio?.de(a.cat) : null;
    if (Number.isFinite(cat)) ponerCat(a, cat);
}
function ponerCat(a, cat) {
    parar();
    const juego = juegoDe(m.ronda);
    if (juego.ponerOpcion) juego.ponerOpcion(m.ronda, a, cat);
    else a.cat = cat;
    a.movido = true;
    guardarMarcas();
    pintarAciertos();
    pintarFotos(); // en la grilla, la del SÍ se ofrece o no según la respuesta
    dibujarTodo();
}

// Sacar una marca de más (los juegos con `sacaMarca`: «Arma y comprueba»). Vuelve con Deshacer.
function sacarMarca() {
    const r = m.ronda;
    if (!juegoDe(r).sacaMarca || r.aciertos.length < 2 || !r.aciertos[m.sel]) return;
    parar();
    r.aciertos.splice(m.sel, 1);
    m.sel = Math.max(0, Math.min(m.sel, r.aciertos.length - 1));
    m.ventana = null;
    m.t = antesDe(m.sel);
    guardarMarcas();
    pintarAciertos();
    dibujarTodo();
}

function moverPresentacion(que) {
    const juego = juegoDe(m.ronda);
    if (!juego.presentacion) return;
    parar();
    if (que === 'sola') {
        m.ronda.desde = null;
    } else {
        const [min, max] = juego.presentacion.limites(m.ronda);
        m.ronda.desde = Math.max(min, Math.min(max, Math.round((juego.presentacion.desde(m.ronda) + Number(que)) * 100) / 100));
    }
    m.video = null;
    m.efectos = null;
    pintarSalida();
    cambiarRonda(m.id, { desde: m.ronda.desde }).catch(() => {});
    anotar();
    m.t = juego.presentacion.desde(m.ronda) + 0.4;
    pintarExtra();
    dibujarTodo();
}

// Debajo del tablero: el botón grande de «Marcar escuchando», o Parar mientras suena algo.
function pintarModo() {
    const caja = document.getElementById('ronda-modo');
    if (!caja || !m) return;
    if (m.modo !== 'previa' && m.verPres) {
        m.verPres = false;
        pintarPresentacion();
    }
    if (m.modo === 'marcar') {
        const a = m.ronda.aciertos[m.sigue];
        const x = a && juegoDe(m.ronda).etiqueta(m.ronda, a);
        caja.innerHTML = `<button class="ronda-ahora" data-accion="ahora"${a ? '' : ' disabled'}>${a ? `AHORA<small>${esc(x.corto)} · ${esc(x.detalle)} · ${m.sigue + 1} de ${m.ronda.aciertos.length}</small>` : 'LISTO'}</button>
<button class="ronda-chico" data-accion="parar">Cortar</button>
<p class="ronda-nota">Tocá AHORA cada vez que el hincha responde, en el orden en que respondió.</p>`;
    } else {
        caja.innerHTML = ''; // al escuchar no aparece nada nuevo: el mismo botón pasa a Pausa (así la pantalla no baila)
    }
    // Un solo botón para pausar: el verde. Suene desde el cursor o desde el principio.
    const oir = document.getElementById('ronda-escuchar');
    if (oir) {
        const suena = m.modo === 'escuchar' || m.modo === 'previa';
        oir.innerHTML = suena ? iconoPausa : iconoPlay;
        oir.setAttribute('aria-label', suena ? 'Pausa' : 'Reproducir');
    }
}

// El formato del video, en los juegos que pueden salir transparentes: «png» (para CapCut de la Mac: sin fondo) o
// «magenta» (para el celular, que no abre el PNG). Queda el último elegido; la primera vez, PNG en la compu.
const CLAVE_FORMATO = 'pfc:formato-video';
function formatoDe(juego) {
    if (!juego.transparente) return 'magenta';
    let f = null;
    try {
        f = localStorage.getItem(CLAVE_FORMATO);
    } catch {
        /* sin guardar */
    }
    if (f === 'png' || f === 'magenta') return f;
    return matchMedia('(pointer: fine)').matches ? 'png' : 'magenta';
}

// ---------- Lo que falta ----------
// Las gráficas que todavía no están (lo dice cada juego, en juegos-ronda.js: `faltan`). En la lista de rondas, cuántas;
// antes de armar el video, cuáles. Se puede armar igual: van con el círculo del nombre.
const faltanDe = (r) => {
    try {
        return juegoDe(r).faltan?.(r) ?? [];
    } catch {
        return [];
    }
};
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

function pintarSalida() {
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
async function armarVideo({ en1080 = false } = {}) {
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

// ---------- Guardar en Archivos ----------
// «Guardar en Archivos»: la ronda entera (con su audio y sus gráficas) en un archivo .json, para abrirla en otro
// equipo o guardarla. En la compu va directo a Descargas (compartir no sirve para guardar en la Mac, y si fallaba no se
// veía nada: PF, 15/12/2026); en el celular, con Compartir → Guardar en Archivos. Siempre dice qué pasó.
function exportar() {
    const nota = document.getElementById('ronda-exportado');
    const decir = (texto, mal) => {
        if (!nota) return;
        nota.hidden = false;
        nota.classList.toggle('rojo', !!mal);
        nota.textContent = texto;
    };
    let archivo;
    try {
        const r = m.ronda;
        archivo = archivoDeRonda(r, m.crudo, `ronda-${r.juego}-${sello(r.fecha)}.json`);
    } catch (e) {
        return decir(`No se pudo armar el archivo (${e?.message || e}). Mandale una captura de esto a Claude.`, true);
    }
    const bajado = () => decir(`Listo: «${archivo.name}» (${megas(archivo.size)}) quedó en Descargas. Para abrirla en otro equipo: Rondas › «Abrir una ronda guardada».`);
    const enCompu = matchMedia('(pointer: fine)').matches;
    if (!enCompu && puedeCompartir(archivo)) {
        navigator.share({ files: [archivo] }).then(
            () => decir('Listo: guardada.'),
            (e) => {
                if (e?.name === 'AbortError') return; // lo cerró sin elegir
                bajarArchivo(archivo);
                bajado();
            }
        );
    } else {
        bajarArchivo(archivo);
        bajado();
    }
}
