// Los juegos de ediciones: la lista de ediciones, la papelera, compartir y recibir, y la pantalla de una edición.
// Es una parte de js/falta.js, que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la base (js/falta-base.js) y de las
// partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { fotosQueEmpiezan, borrarFoto, guardarFoto } from './rondas.js';
import { abrirHoja, opcion } from './ajustes.js';
import { archivoDeEdiciones, nombreDeArchivo, leerEdiciones, conOtroId, nombreDeCopia } from './falta-archivo.js';
import { registrarEnPapelera } from './papelera.js';
import { LUGARES_JUNTOS } from './juntos-video.js';
import { tonosDe, marcoDe } from './falta-video.js';
import { esc, flecha, MOTOR_FALTA, M, ponerMotor, notaEn, entregar, CLAVE, pantalla } from './falta-base.js';
import { ediciones, guardarEdicion, nuevoId, MOTORES, delJuego, edicionDe, motorDe, claveFoto, claveFoto2, claveFondoAcertoJugador, claveBanderaJugador, claveFondoJugador } from './falta-ediciones.js';
import { htmlSinEdiciones } from './sin-ediciones.js';
import { guardarEdicionesConPasos } from './pasos-edicion.js';

// ---------- Lista de ediciones ----------
export function faltaEdiciones(app, juego = 'falta') {
    ponerMotor(MOTORES[juego] ?? MOTOR_FALTA);
    app.onclick = null;
    const todas = ediciones().filter(delJuego);
    const tarjetas = todas.map((ed) => {
        const t = tonosDe(ed);
        const n = (ed.jugadores ?? []).length;
        return `<a class="club" href="${M.ruta}/${encodeURIComponent(ed.id)}">
  <span class="franjas"><span style="background:${t.marco}"></span><span style="background:${t.placa}"></span><span style="background:${t.sombra}"></span></span>
  <strong>${esc(ed.nombre || 'Sin nombre')}</strong>
  <small>${n} ${n === 1 ? 'jugador' : 'jugadores'}</small>
</a>`;
    }).join('');
    app.innerHTML = `
<section class="pagina falta-inicio">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="marca">PF CANCHA</p></div>
  <p class="paso">CON EL CELULAR ACOSTADO</p>
  <h1 class="titulo">${esc(M.titulo)}</h1>
  <p class="bajada">${esc(M.bajada)}</p>
  ${todas.length ? `<div class="clubes">${tarjetas}</div>` : htmlSinEdiciones(M.portada, 'Todavía no hay ediciones. Creá la primera acá abajo.')}
  <form class="cat-nombre falta-nueva" id="falta-nueva">
    <input id="falta-nueva-nombre" type="text" placeholder="Nombre de la edición nueva" aria-label="Nombre de la edición nueva" maxlength="40">
    <button class="boton" type="submit">+ Crear</button>
  </form>
  <div class="falta-archivos">
    <label class="boton gris">Recibir edición<input id="falta-recibir" type="file" accept=".json,application/json" hidden></label>
    ${todas.length ? '<button class="boton gris" type="button" id="falta-guardar-todas">Guardar todas</button>' : ''}
  </div>
  <p class="ronda-nota falta-archivo-nota" id="falta-archivo-nota" role="status" hidden></p>
</section>`;
    document.getElementById('falta-nueva').onsubmit = (e) => {
        e.preventDefault();
        const nombre = document.getElementById('falta-nueva-nombre').value.trim();
        if (!nombre) return document.getElementById('falta-nueva-nombre').focus();
        const ed = { id: nuevoId('e'), nombre, tonos: null, jugadores: [], ...(M.id === 'falta' ? {} : { juego: M.id }) };
        guardarEdicion(ed);
        location.hash = `${M.ruta}/${encodeURIComponent(ed.id)}`;
    };
    const decir = notaEn('falta-archivo-nota');
    // Las imágenes de todas se piden ya, así al tocar «Guardar todas» el archivo sale en el momento (el iPhone solo deja
    // abrir el menú de compartir enseguida del toque).
    const imagenesDeTodas = todas.length ? fotosQueEmpiezan('falta:') : null;
    const guardarTodas = document.getElementById('falta-guardar-todas');
    if (guardarTodas) guardarTodas.onclick = async () => {
        try {
            const fotos = await imagenesDeTodas;
            const lista = ediciones().filter(delJuego).map((ed) => ({ ed, imgs: new Map(fotos.filter((f) => f.clave.startsWith(`falta:${ed.id}:`)).map((f) => [f.clave, f.foto])) }));
            const dia = new Date().toISOString().slice(0, 10);
            entregar(archivoDeEdiciones(lista, nombreDeArchivo(`Ediciones ${dia}`)), decir, lista.length);
        } catch (err) {
            decir(`No se pudo armar el archivo (${err?.message || err}). Mandale una captura de esto a Claude.`, true);
        }
    };
    document.getElementById('falta-recibir').onchange = async (e) => {
        const archivo = e.target.files?.[0];
        e.target.value = '';
        if (archivo) await recibir(app, archivo, decir);
    };
}

// ---------- La papelera (js/papelera.js) ----------
// Las imágenes de lo que está en la papelera quedan guardadas hasta que se borra del todo. Al borrar del todo, solo se
// borran si no volvió a aparecer lo mismo (por ejemplo, la edición recibida de nuevo con «Recibir edición»).
registrarEnPapelera('falta-edicion', {
    rotulo: (it) => `Edición de «${motorDe(it.edicion).titulo}» · ${(it.edicion?.jugadores ?? []).length} jugadores`,
    recuperar: (it) => {
        if (edicionDe(it.edicion.id)) return `«${it.nombre}» ya está en tus ediciones.`;
        guardarEdicion(it.edicion);
        return '';
    },
    borrar: (it) => {
        if (edicionDe(it.edicion.id)) return;
        fotosQueEmpiezan(`falta:${it.edicion.id}:`).then((fs) => fs.forEach((f) => borrarFoto(f.clave).catch(() => {})));
    }
});
registrarEnPapelera('falta-jugador', {
    rotulo: (it) => `Jugador de «${it.nombreEdicion}» (${motorDe(edicionDe(it.edicion)).titulo})`,
    recuperar: (it) => {
        const ed = edicionDe(it.edicion);
        if (!ed) return `Primero recuperá la edición «${it.nombreEdicion}».`;
        if ((ed.jugadores ?? []).some((j) => j.id === it.jugador.id)) return `${it.nombre} ya está en «${ed.nombre}».`;
        ed.jugadores = ed.jugadores ?? [];
        ed.jugadores.splice(Math.min(it.pos, ed.jugadores.length), 0, it.jugador);
        guardarEdicion(ed);
        return '';
    },
    borrar: (it) => {
        const ed = edicionDe(it.edicion);
        if (ed?.jugadores?.some((j) => j.id === it.jugador.id)) return;
        for (const f of [claveFoto, claveFoto2, claveFondoJugador, claveFondoAcertoJugador, claveBanderaJugador]) borrarFoto(f(it.edicion, it.jugador.id)).catch(() => {});
    }
});

// ---------- Compartir y recibir ediciones (el archivo, en falta-archivo.js) ----------

// Si ya está (el mismo id: se la pasó uno mismo o se la devolvió un amigo), pregunta. Devuelve 'reemplazar', 'copia' o
// 'cancelar' (también si cierra la hoja sin elegir).
function preguntar(app, nombre, copia, varias) {
    return new Promise((ok) => {
        let que = 'cancelar';
        abrirHoja(app, {
            armar: () => ({
                titulo: `«${nombre}» ya está`,
                cuerpo:
                    opcion('data-que="reemplazar"', 'Reemplazar', 'Queda la que llegó. La que tenías se borra, con sus fotos.', false) +
                    opcion('data-que="copia"', 'Guardar como copia', `Quedan las dos: la que llegó se llama «${copia}».`, false) +
                    opcion('data-que="cancelar"', varias ? 'No guardar esta' : 'Cancelar', varias ? 'Sigue con las demás.' : 'No se guarda nada.', false)
            }),
            tocar: (e) => {
                const b = e.target.closest('[data-que]');
                if (!b) return;
                que = b.dataset.que;
                return 'cerrar';
            },
            alCerrar: () => ok(que)
        });
    });
}

// Guarda una edición que llegó: primero las imágenes y después la edición; si no hay lugar, no queda nada a medias
// (salvo al reemplazar, donde las imágenes que ya se pisaron quedan, y la edición sigue como estaba).
async function guardarRecibida(ed, imagenes, reemplazar) {
    const prefijo = `falta:${ed.id}:`;
    const viejas = reemplazar ? (await fotosQueEmpiezan(prefijo)).map((f) => f.clave) : [];
    const puestas = [];
    try {
        for (const [clave, foto] of Object.entries(imagenes)) {
            await guardarFoto(prefijo + clave, foto, { fecha: Date.now() });
            puestas.push(prefijo + clave);
        }
        const todas = ediciones();
        const i = todas.findIndex((x) => x.id === ed.id);
        i >= 0 ? (todas[i] = ed) : todas.push(ed);
        guardarEdicionesConPasos(CLAVE, todas);
    } catch (err) {
        if (!reemplazar) for (const c of puestas) borrarFoto(c).catch(() => {});
        throw err;
    }
    for (const c of viejas) if (!puestas.includes(c)) borrarFoto(c).catch(() => {});
}

async function recibir(app, archivo, decir) {
    let lista;
    try {
        lista = leerEdiciones(await archivo.text());
    } catch (err) {
        return decir(err?.message || 'No se pudo abrir ese archivo.', true);
    }
    const hechas = [];
    for (const { ed, imagenes } of lista) {
        const ya = edicionDe(ed.id);
        let que = 'nueva';
        if (ya) {
            que = await preguntar(app, ya.nombre, nombreDeCopia(ed.nombre, ediciones().map((x) => x.nombre)), lista.length > 1);
            if (que === 'cancelar') continue;
        }
        let final = ed;
        if (que === 'copia') {
            final = conOtroId(ed, nuevoId('e'));
            final.nombre = nombreDeCopia(ed.nombre, ediciones().map((x) => x.nombre));
        }
        try {
            await guardarRecibida(final, imagenes, que === 'reemplazar');
        } catch {
            decir(`No se pudo guardar «${final.nombre}»: no hay lugar en este ${matchMedia('(pointer: fine)').matches ? 'equipo' : 'celular'}. Liberá espacio y probá de nuevo.${hechas.length ? ` Las anteriores sí quedaron.` : ''}`, true);
            if (hechas.length && location.hash === M.ruta) faltaEdiciones(app, M.id);
            return;
        }
        hechas.push({ ed: final, que });
    }
    if (!hechas.length) return decir('No se guardó nada.');
    if (lista.length === 1) return (location.hash = `${motorDe(hechas[0].ed).ruta}/${encodeURIComponent(hechas[0].ed.id)}`);
    if (location.hash === M.ruta) faltaEdiciones(app, M.id);
    const cuenta = (q) => hechas.filter((h) => h.que === q).length;
    const n = hechas.length;
    const partes = [[cuenta('nueva'), 'nueva', 'nuevas'], [cuenta('reemplazar'), 'reemplazada', 'reemplazadas'], [cuenta('copia'), 'como copia', 'como copia']]
        .filter(([k]) => k)
        .map(([k, uno, varios]) => (n === 1 ? uno : `${k} ${k === 1 ? uno : varios}`));
    notaEn('falta-archivo-nota')(`Listo: ${n === 1 ? 'llegó 1 edición' : `llegaron ${n} ediciones`} (${partes.join(', ')}).`);
}

// Cada edición se abre en la dirección de su juego (una de «¿Quién es?» que llega por #/falta/… pasa a #/quien/…).
function enSuJuego(ed) {
    ponerMotor(motorDe(ed));
    if (location.hash.startsWith(`${M.ruta}/`)) return true;
    location.hash = M.ruta + location.hash.replace(/^#\/[^/]+/, '');
    return false;
}

// ---------- Una edición: el fondo, los colores y los jugadores ----------
// De dónde se toman los colores en la pantalla que está abierta: `ref`, la bandera o el escudo elegido (js/colores-de.js),
// y `a`, el color marcado. Cada edición y cada jugador recuerda el suyo mientras la app está abierta (por su dirección).
// Los colores que se eligen en «El marco y los colores», según la forma: los del marco que usa, la placa y la sombra.
function lugaresDe(ed) {
    const m = marcoDe(ed);
    // Con una bandera, el color solo se ve en la franja del barrido (y en el juego acostado de «¿Qué equipo falta?»).
    const marco = m.colores.length === 1 ? [['marco', m.forma === 'bandera' ? 'Color del barrido' : 'Color']] : m.colores.map((_, i) => [i ? `marco${i + 1}` : 'marco', `Color ${i + 1}`]);
    // En la transferencia, también los colores del cartel con forma de flecha (PF, 19/12/2026).
    const flecha = motorDe(ed).id === 'pase' ? [['flecha', 'Flecha'], ['flechaSombra', 'Su sombra'], ['flechaLetra', 'Su letra']] : [];
    // En ¿Dónde jugaron juntos?, los de las figuritas, el escudo del «?» y la placa del ACERTÓ (PF, 20/12/2026).
    // (Sin marco: en la cancha va uno genérico, del color del borde, y en el video no sale: PF, 20/12/2026.)
    if (motorDe(ed).id === 'juntos') return [['placa', 'Placa'], ['sombra', 'Sombra'], ['placaLetra', 'Letra'], ...LUGARES_JUNTOS.filter(([k]) => ed?.alAcertar !== 'club' || !['bordeSi', 'acerto', 'acertoLetra'].includes(k))];
    return [...marco, ['placa', 'Placa'], ['sombra', 'Sombra'], ['placaLetra', 'Letra'], ...flecha];
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./falta-base.js).
Object.assign(pantalla, { enSuJuego, lugaresDe });
