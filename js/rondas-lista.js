// Rondas: la lista de rondas guardadas y «Guardar en Archivos».
// Es una parte de la pantalla de Rondas (js/rondas-pantalla.js), que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la
// base (js/rondas-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { rondaALaPapelera, DIAS_EN_PAPELERA } from './papelera.js';
import { listaDeRondas, guardarRonda, estadoDe, leerArchivoDeRonda, pesoDeRonda, archivoDeRonda } from './rondas.js';
import { juegoDe, tituloDe, conoceJuego } from './juegos-ronda.js';
import { megas, cajaEspacio, pintarEspacio } from './espacio.js';
import { puedeCompartir, bajarArchivo } from './sonidos.js';
import { esc, flecha, ESTADOS, dia, hora, reloj, duracionDeRonda, borrarDelTodo, faltanDe, sello, m, pantalla } from './rondas-base.js';
import { cartelPregunta } from './cartel.js';

// ---------- La lista ----------
// Arriba, cuánto ocupa la app y cuánto las rondas (js/espacio.js). Abajo, borrar de una vez las que
// ya tienen el video hecho, o todas.
export async function pantallaRondas(app) {
    pantalla.salirDeRonda();
    app.onclick = null;
    app.innerHTML = `
<section class="pagina">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="marca">PF CANCHA</p></div>
  <h1 class="titulo">Rondas guardadas</h1>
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
            if (!r || !(await cartelPregunta(`¿Borrar la ronda de ${r.nombre || 'Hincha'} (${hora(r.fecha)}, ${tituloDe(r)})? Va a la papelera: la podés recuperar durante ${DIAS_EN_PAPELERA} días.`))) return;
            await rondaALaPapelera(r).catch(() => {});
            pantalla.avisoDeRondas(app, [r]);
            return pantallaRondas(app);
        }
        const b = e.target.closest('[data-borrar]');
        if (!b) return;
        e.preventDefault();
        const van = rondas.filter((r) => new Date(r.fecha).toDateString() === b.dataset.borrar);
        if (!van.length || !(await cartelPregunta(`¿Borrar las ${van.length} rondas de ${dia(van[0].fecha).toLowerCase()}? Van a la papelera: las podés recuperar durante ${DIAS_EN_PAPELERA} días.`))) return;
        for (const r of van) await rondaALaPapelera(r).catch(() => {});
        pantalla.avisoDeRondas(app, van);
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
            if (!(await cartelPregunta(`¿Borrar las ${van.length} rondas que ya tienen el video hecho? Se borran del celular con su audio y su pista de efectos, para liberar lugar, y no se pueden recuperar. Los videos que ya bajaste o compartiste quedan en Fotos o Archivos.`))) return;
            for (const r of van) await borrarDelTodo(r).catch(() => {});
            return pantallaRondas(app);
        }
        if (!(await cartelPregunta(`¿Borrar las ${van.length} rondas? Van a la papelera: las podés recuperar durante ${DIAS_EN_PAPELERA} días.`))) return;
        for (const r of van) await rondaALaPapelera(r).catch(() => {});
        pantalla.avisoDeRondas(app, van);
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

// ---------- Guardar en Archivos ----------
// «Guardar en Archivos»: la ronda entera (con su audio y sus gráficas) en un archivo .json, para abrirla en otro
// equipo o guardarla. En la compu va directo a Descargas (compartir no sirve para guardar en la Mac, y si fallaba no se
// veía nada: PF, 15/12/2026); en el celular, con Compartir → Guardar en Archivos. Siempre dice qué pasó.
export function exportar() {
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
