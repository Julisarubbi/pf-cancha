// El Censo de hinchas: los datos de un censo, antes de cargar el video.
// Es una parte de js/censo.js, que se partió el 28/12/2026 (PF: «partir las cuatro pantallas grandes que quedaron enteras»). Importa de la base
// (js/censo-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { prepararCenso, dibujarCensoVideo } from './censo-video.js';
import { botonDeVideo } from './elegir-video.js';
import { aLaPapelera, avisarBorrado, recuperarItem, DIAS_EN_PAPELERA } from './papelera.js';
import { flecha } from './iconos.js';
import { esc, nuevoId } from './comun.js';
import { cartelAviso, cartelPregunta } from './cartel.js';
import { CRUZ, TITULO, ROTULO, htmlResultados, pantalla } from './censo-base.js';
import { MAX_EQUIPOS, entero, ediciones, guardarEdiciones, guardarEdicion, rondaDe, ejemploDe, escudoDeArchivo, htmlEscudo, pantallaLista } from './censo-guardado.js';

// ---------- Los datos, antes de cargar el video ----------
export function pantallaDatos(app, ed) {
    let q = '';
    const pintar = () => {
        const n = ed.votos.length;
        app.innerHTML = `
<section class="pagina formacion-pagina pyq-pagina edicion-ancha censo-datos">
  <div class="arriba"><a class="volver" href="#/censo">${flecha} ${TITULO}</a><p class="paso" style="margin:0">${ROTULO}</p></div>
  <div class="duelos-cuerpo equipos-antes">
  <label class="cat-campo pyq-nombre duelos-nom"><span>Nombre del censo</span><input type="text" id="censo-nombre" value="${esc(ed.nombre)}" maxlength="60"></label>
  <div class="cat-bloques duelos-uno">
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>1</span>El video</h2></div>
      <p class="cat-bloque-nota">${n ? `Ya marcaste ${n} ${n === 1 ? 'respuesta' : 'respuestas'}. Volvé a elegir el mismo video${ed.archivo ? ` («${esc(ed.archivo)}»)` : ''} y seguís donde quedaste.` : 'El que exportás de CapCut con todas las respuestas juntas, sin gráficas. PF Cancha lo mira y encuentra a cada persona por los cortes.'}</p>
      <label class="boton">${n ? 'Elegir el video y seguir' : 'Elegir el video'}<input type="file" id="censo-archivo" accept="video/*" hidden></label>
    </section>
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>2</span>Los equipos</h2></div>
      <p class="cat-bloque-nota">Si querés, poné antes los que más van a salir: quedan en las teclas 1 a 9, en este orden. Los demás los sumás mientras marcás, escribiendo su nombre.</p>
      <div class="censo-equipos">${ed.equipos.map((e, i) => `<span class="censo-equipo">${i < 9 ? `<kbd>${i + 1}</kbd>` : ''}${htmlEscudo(e)}<b>${esc(e.nombre)}</b>${i ? `<button type="button" data-antes="${i}" aria-label="${esc(e.nombre)}, más adelante">←</button>` : ''}<button type="button" data-sacar="${i}" aria-label="Sacar ${esc(e.nombre)}">×</button></span>`).join('')}<span class="censo-equipo fijo"><kbd>0</kbd>${CRUZ}<b>De ninguno</b></span></div>
      <input type="search" class="pyq-buscar" id="censo-buscar" placeholder="Sumar un equipo" value="${esc(q)}" autocomplete="off">
      <div class="censo-resultados" id="censo-resultados">${htmlResultados(q)}</div>
    </section>
  </div>
  <div class="duelos-ve">
    <p class="censo-vista-nota" id="censo-vista-nota"></p>
    <canvas class="censo-vista" id="censo-vista" width="1080" height="860" aria-label="Cómo queda la gráfica"></canvas>
  </div>
  <div class="cat-bloques duelos-otros">
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>3</span>La gráfica</h2></div>
      <div class="censo-numeros">
        <label><span>Personas</span><input type="number" inputmode="numeric" id="censo-meta" min="0" max="100000" value="${ed.meta || ''}" placeholder="Sin total"></label>
        <label><span>Escudos por fila</span><select id="censo-fila">${[3, 4, 5, 6].map((x) => `<option${x === ed.porFila ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
        <label><span>Escudos en total</span><input type="number" inputmode="numeric" id="censo-max" min="3" max="24" value="${ed.max}"></label>
      </div>
      <p class="cat-bloque-nota">Con los ${ed.max} lugares llenos, un equipo nuevo reemplaza al último que tenga un solo voto, de derecha a izquierda. Los que tienen dos o más quedan fijos.</p>
    </section>
    <section class="cat-bloque"><button class="ronda-texto" data-borrar>Borrar este censo</button></section>
  </div>
  </div>
</section>`;
        botonDeVideo(document.getElementById('censo-archivo'), n ? ed.archivo : '', (archivo) => pantalla.abrirMarcar(app, ed, archivo));
        pintarVista();
    };
    // Cómo queda la gráfica: con lo que ya se marcó o, si todavía no hay nada, un ejemplo con los equipos elegidos.
    let turno = 0;
    const pintarVista = async () => {
        const yo = ++turno;
        let r = rondaDe(ed);
        const hay = r.aciertos.length > 0;
        if (!hay) r = rondaDe({ ...ed, ...ejemploDe(ed) });
        const nota = document.getElementById('censo-vista-nota');
        if (nota) nota.textContent = hay ? 'Así va quedando, con lo que ya marcaste' : 'Así se va a ver (los votos son de ejemplo)';
        await prepararCenso(r);
        const lienzo = document.getElementById('censo-vista');
        if (yo !== turno || !lienzo) return;
        dibujarCensoVideo(lienzo.getContext('2d'), 1e7, r, r.aciertos, { fondo: false });
    };
    pintar();
    const sumar = (nombre, src) => {
        if (ed.equipos.length < MAX_EQUIPOS && !ed.equipos.some((e) => e.src === src)) ed.equipos.push({ id: nuevoId('e'), nombre, src });
        guardarEdicion(ed);
        q = '';
        pintar();
        document.getElementById('censo-buscar')?.focus();
    };
    app.onclick = async (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        const d = b.dataset;
        if (d.sumar) return sumar(d.nombre, d.sumar);
        if (d.antes) {
            const i = Number(d.antes);
            [ed.equipos[i - 1], ed.equipos[i]] = [ed.equipos[i], ed.equipos[i - 1]];
        } else if (d.sacar) {
            const eq = ed.equipos[Number(d.sacar)];
            const n = ed.votos.filter((v) => v.e === eq.id).length;
            if (n && !(await cartelPregunta(`¿Sacar a ${eq.nombre}? Tiene ${n} ${n === 1 ? 'voto marcado' : 'votos marcados'}: si lo sacás, se ${n === 1 ? 'borra' : 'borran'}.`))) return;
            ed.equipos = ed.equipos.filter((x) => x !== eq);
            ed.votos = ed.votos.filter((v) => v.e !== eq.id);
        } else if (d.borrar !== undefined) {
            if (!(await cartelPregunta(`¿Borrar «${ed.nombre}»? Va a la papelera: lo podés recuperar durante ${DIAS_EN_PAPELERA} días. Las rondas que ya guardaste quedan.`))) return;
            const item = aLaPapelera({ tipo: 'censo', nombre: ed.nombre, ed });
            guardarEdiciones(ediciones().filter((x) => x.id !== ed.id));
            location.hash = '#/censo';
            return avisarBorrado(`Se borró «${ed.nombre}»`, async () => {
                await recuperarItem(item.id);
                if (location.hash === '#/censo') pantallaLista(app);
            });
        } else return;
        guardarEdicion(ed);
        pintar();
    };
    app.oninput = (e) => {
        const t = e.target;
        if (t.id === 'censo-buscar') {
            q = t.value;
            document.getElementById('censo-resultados').innerHTML = htmlResultados(q);
            return;
        }
        if (t.id === 'censo-nombre') ed.nombre = t.value;
        else if (t.id === 'censo-meta') ed.meta = entero(t.value, 0, 100000, 0);
        else if (t.id === 'censo-fila') ed.porFila = entero(t.value, 3, 6, 4);
        else if (t.id === 'censo-max') ed.max = entero(t.value, 3, 24, 12);
        else return;
        guardarEdicion(ed);
        if (t.id !== 'censo-nombre') pintarVista();
    };
    app.onkeydown = (e) => {
        if (e.key !== 'Enter' || e.target.id !== 'censo-buscar') return;
        e.preventDefault();
        app.querySelector('[data-sumar]')?.click();
    };
    app.onchange = async (e) => {
        if (e.target.dataset.subirEscudo !== undefined && e.target.files?.[0]) {
            try {
                sumar(q.trim() || 'Equipo', await escudoDeArchivo(e.target.files[0]));
            } catch {
                cartelAviso('No se pudo usar esa imagen. Probá con otra.');
            }
        }
    };
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./censo-base.js).
Object.assign(pantalla, { pantallaDatos });
