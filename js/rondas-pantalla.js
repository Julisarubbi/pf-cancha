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

import { recuperarRonda, avisarBorrado } from './papelera.js';
import { leerRonda, leerAudio, audioComoNumeros, cambiarRonda } from './rondas.js';
import { juegoDe, tituloDe, valorRetoque, ponerRetoque } from './juegos-ronda.js';
import { muestrasDeSonido } from './sonidos.js';
import { pantallaRondas } from './rondas-lista.js';
import { m, ponerEstado, flecha, eventosDelVideo, antesDe, olvidarPasos, esc, iconoPlay, dia, hora, reloj, duracionDeRonda, abrirTab, extrasDe, botonLed, pantalla } from './rondas-base.js';
import { guardarMarcas, teclas, manejarCerca, manejarLejos } from './rondas-deshacer.js';
import { parar } from './rondas-escuchar.js';
import { dibujarOndas, dibujarTodo, pintarAciertos, ponerNombre } from './rondas-vista.js';
import { pintarFotos, elegirFoto, pintarEfectos } from './rondas-fotos.js';
import { tocar } from './rondas-tocar.js';
import { pintarPresentacion, ponerCampo } from './rondas-presentacion.js';
import { vestirRonda, moverPresentacion, pintarModo } from './rondas-led.js';
import { pintarSalida } from './rondas-video.js';
import { iconoCuadro } from './iconos.js';

const iconoDeshacer = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4L4 8l4 4"/><path d="M4 8h10a6 6 0 0 1 0 12H8"/></svg>';
const iconoRehacer = iconoDeshacer.replace('<svg ', '<svg style="transform:scaleX(-1)" ');
const iconoInicio = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="5" width="3" height="14" rx="1" fill="currentColor"/><path d="M20 5v14L9 12z" fill="currentColor"/></svg>';

// «Se borró la ronda de Hincha 3 · Deshacer» (o «Se borraron 4 rondas»): las saca de la papelera.
function avisoDeRondas(app, van) {
    const texto = van.length === 1 ? `Se borró la ronda de ${van[0].nombre || 'Hincha'}` : `Se borraron ${van.length} rondas`;
    avisarBorrado(texto, async () => {
        for (const r of van) await recuperarRonda(r.id).catch(() => {});
        if (location.hash === '#/rondas') pantallaRondas(app);
    });
}

// ---------- Marcar una ronda ----------

export function salirDeRonda() {
    if (!m) return;
    parar();
    m.ac?.close?.().catch(() => {});
    removeEventListener('resize', dibujarOndas);
    removeEventListener('keydown', teclas);
    clearTimeout(m.guardarLuego);
    clearTimeout(m.oirLuego);
    if (m.guardarLuego) guardarMarcas();
    ponerEstado(null);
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
    ponerEstado({ id, ronda, crudo, audio, sel: 0, t: 0, modo: null, sigue: 0, rep: null, ac: null, sonidos: {}, armando: false, avance: 0, video: null, efectos: null, error: '' });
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
          <div class="ronda-vuelta"><button class="ronda-chico" id="ronda-deshacer" title="Deshacer el último cambio (Cmd + Z)" disabled>${iconoDeshacer}<span>Deshacer</span></button><button class="ronda-chico" id="ronda-rehacer" title="Rehacer lo que deshiciste (Cmd + Shift + Z)" disabled>${iconoRehacer}<span>Rehacer</span></button></div>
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
        if (e.target.type === 'checkbox' && campo && m) return ponerCampo(campo, e.target.checked ? 1 : 0); // una casilla: prendida o no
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

const conFotos = (r) => {
    const f = juegoDe(r).fotos;
    return !!(typeof f === 'function' ? f(r) : f);
};

// Lo que este archivo exportaba y ahora vive en sus partes: se sigue pidiendo acá.
export { sello, duracionDeRonda, eventosDelVideo, inicioDe, borrarDelTodo, textoFalta, recordarEncuadre } from './rondas-base.js';
export { pantallaRondas } from './rondas-lista.js';
export { escalado, campoNombre, htmlNombres } from './rondas-vista.js';

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./rondas-base.js).
Object.assign(pantalla, { avisoDeRondas, salirDeRonda });
