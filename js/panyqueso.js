// «Pan y queso» (PF, 21/12/2026): dos equipos y, puesto por puesto, el hincha elige con cuál de los dos se queda; el
// elegido vuela a su lugar en la cancha y al final queda el once que armó. El dibujo, en js/panyqueso-video.js.
// «11 ideal» (PF, 21/12/2026), en las mismas pantallas con su propio motor: un equipo, y el hincha nombra a uno por
// puesto mientras la cámara pasa de lugar en lugar (js/ideal-video.js). Los dos, con DT si se quiere.
//
// Direcciones (y lo mismo con #/ideal): #/panyqueso (las ediciones) · #/panyqueso/<edición> (los equipos, la formación
// y los duelos, con la vista previa) · #/panyqueso/<edición>/foto/<puesto o dt>/<a|b> (la foto de un jugador: de la
// biblioteca del taller de gráficas o subida) · #/panyqueso/<edición>/jugar (el juego, con el celular acostado) ·
// #/panyqueso/<edición>/video (cargar un video ya grabado: js/cargar-video.js, con el equipo que eligió en cada duelo,
// o LO DIJO en cada puesto).
//
// Se guarda en este celular: las ediciones en localStorage (pfc:panyqueso:ediciones: [{ id, nombre, formacion, pares,
// equipos: [{ nombre, anio, bandera | escudo, color, letra? }], duelos: [{ a: { nombre }, b: { nombre } }], fecha }]; los
// duelos son 11 siempre, uno por puesto en el orden de la formación, y con fútbol 7 se usan los 7 primeros) y la foto
// de cada jugador, ya recortada en su círculo, en el almacén de fotos (panyqueso:<edición>:<puesto>:<a|b>). Con DT:
// conDT y dt: { a, b }, y su foto con el puesto «dt». El 11 ideal, igual en pfc:ideal:ediciones (con titulo, lo que
// dice el cartel, y solo el lado a) y fotos ideal:<edición>:<puesto>:a. Cada hincha queda como ronda (juego 'panyqueso'
// o 'ideal'), con los equipos, los duelos y las fotos de ese momento.

import { formacionPorClave } from './panyqueso-video.js';
import { htmlSinEdiciones } from './sin-ediciones.js';
import { flecha, seguir } from './iconos.js';
import { esc } from './comun.js';
import { MOTOR_PYQ, M, ponerMotor, pantalla } from './panyqueso-base.js';
import { MOTORES, edicionDe, puestosDe, listo, nuevoId, edicionLimpia, ediciones, guardarEdiciones, imgDe, conDTDe, cuenta, esInsignia } from './panyqueso-guardado.js';
import { pantallaEdicion, pantallaFoto } from './panyqueso-edicion.js';
import { salirDePanYQueso, jugar, cargarVideo } from './panyqueso-juego.js';

// ---------- Las pantallas ----------
// #/panyqueso/… y #/ideal/…: la misma pantalla, cada una con su motor.
export function pantallaPanYQueso(app, partes) {
    salirDePanYQueso();
    ponerMotor(MOTORES[partes[0]] ?? MOTOR_PYQ);
    const [, id, que, k, lado] = partes;
    if (!id) return pantallaEdiciones(app);
    const ed = edicionDe(decodeURIComponent(id));
    if (!ed) return (location.hash = `#/${M.id}`);
    if (que === 'jugar') return listo(ed) ? jugar(app, ed) : (location.hash = `#/${M.id}/${ed.id}`);
    if (que === 'video') return listo(ed) ? cargarVideo(app, ed) : (location.hash = `#/${M.id}/${ed.id}`);
    const puesto = puestosDe(ed).find((x) => String(x.k) === k);
    if (que === 'foto' && puesto && (lado === 'a' || (M.dos && lado === 'b'))) return pantallaFoto(app, ed, puesto.k, lado);
    // La foto de la insignia de un equipo: #/<juego>/<edición>/foto/equipo0/a (y equipo1/b, en el pan y queso).
    if (que === 'foto' && esInsignia(k) && (k === 'equipo0' ? lado === 'a' : M.dos && lado === 'b')) return pantallaFoto(app, ed, k, lado);
    return pantallaEdicion(app, ed);
}

function pantallaEdiciones(app) {
    const lista = ediciones().sort((a, b) => b.fecha - a.fecha);
    const tarjetas = lista.map((ed) => {
        const { hechos, total } = cuenta(ed);
        const cuales = M.dos ? 'duelos' : 'puestos';
        return `<a class="formacion-club pyq-tarjeta" href="#/${M.id}/${ed.id}">
  <span class="pyq-insignias">${ed.equipos.slice(0, M.dos ? 2 : 1).map((e) => (imgDe(e) ? `<img src="${imgDe(e)}" alt="" class="${e.escudo ? 'escudo' : ''}">` : `<i style="background:${e.color}"></i>`)).join('')}</span>
  <span><b>${esc(ed.nombre)}</b><small>${esc(formacionPorClave(ed.formacion).texto)}${conDTDe(ed) ? ' con DT' : ''} · ${hechos === total ? `${total} ${cuales}` : `${hechos} de ${total} ${cuales} listos`}</small></span>${seguir}
</a>`;
    }).join('');
    app.innerHTML = `
<section class="pagina formacion-pagina lista-ancha">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="paso" style="margin:0">${M.rotulo}</p></div>
  <h1 class="titulo">${esc(M.titulo)}</h1>
  <p class="bajada">${esc(M.bajada)}</p>
  <div class="formacion-lista">${tarjetas || htmlSinEdiciones(M.id)}</div>
  <button class="boton pyq-nueva" data-nueva>+ Nueva edición</button>
</section>`;
    app.onchange = app.oninput = null;
    app.onclick = (e) => {
        if (!e.target.closest('[data-nueva]')) return;
        const ed = edicionLimpia({ id: nuevoId(), nombre: M.titulo, conDT: true, fecha: Date.now() }); // casi siempre hay DT
        if (guardarEdiciones([...ediciones(), ed])) location.hash = `#/${M.id}/${ed.id}`;
    };
}

// Lo que este archivo exportaba y ahora vive en sus partes: se sigue pidiendo acá.
export { limpiarDeMotor, aspectoDeOnce } from './panyqueso-guardado.js';
export { salirDePanYQueso } from './panyqueso-juego.js';

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./panyqueso-base.js).
Object.assign(pantalla, { pantallaEdiciones });
