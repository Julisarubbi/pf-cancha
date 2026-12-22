// Lo que comparten las ediciones de jugadores con gráfica («Mano a mano» y «Calificá del 1 al 10»): sumar varios de la
// biblioteca del taller, la pantalla de la gráfica de cada uno (elegirla o subirla), abrirla en «Ajustar» del taller,
// cambiar el orden arrastrando el número y, mientras se marca un video, cambiar al que va. Son solo pantallas de preparar: cómo se juega y se dibuja lo dice cada formato.
//
// pantallasDeGraficas({ base (la dirección: 'duelos'), rotulo, maximo (cuántos entran), edicionDe(id), cambiarEdicion(id,
// cambio), claveFoto(edición, jugador), fotosDe(id) → Map(clave → gráfica), nuevoId(letra) }).

import { jugadoresDelTaller, pintarMiniDelTaller, graficaDelTaller, ajustarDesdeJuego, buscarEnTaller } from './taller.js';
import { guardarFoto, borrarFoto } from './rondas.js';
import { abrirHoja, cerrarHoja } from './ajustes.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const sinTildes = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
let buscarTaller = '';

// Una gráfica subida (el PNG de Canva o del taller): entera, centrada en un cuadrado de `lado`, transparente afuera.
export function graficaDeArchivo(archivo, lado = 768) {
    return new Promise((ok, mal) => {
        const url = URL.createObjectURL(archivo);
        const im = new Image();
        im.onload = () => {
            const w = im.naturalWidth, h = im.naturalHeight;
            const cv = document.createElement('canvas');
            cv.width = cv.height = lado;
            const s = lado / Math.max(w, h);
            const ctx = cv.getContext('2d');
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(im, (lado - w * s) / 2, (lado - h * s) / 2, w * s, h * s);
            URL.revokeObjectURL(url);
            const dato = cv.toDataURL('image/webp', 0.92);
            cv.width = cv.height = 1;
            ok(dato);
        };
        im.onerror = () => {
            URL.revokeObjectURL(url);
            mal(new Error('imagen'));
        };
        im.src = url;
    });
}

// Cambiar el orden arrastrando una fila desde su número, en la compu: la raya verde marca dónde queda (antes o después de
// la que está abajo). `mover(de, a)`: sacar la fila `de` y ponerla en el lugar `a` de la lista que queda.
export function arrastrarFilas(app, mover) {
    let agarrada = -1, destino = -1;
    const sinRaya = () => app.querySelectorAll('.duelos-fila.antes, .duelos-fila.despues').forEach((x) => x.classList.remove('antes', 'despues'));
    const soltar = () => {
        agarrada = destino = -1;
        sinRaya();
        app.querySelector('.duelos-fila.agarrada')?.classList.remove('agarrada');
    };
    app.ondragstart = (e) => {
        const n = e.target.closest?.('[data-agarrar]');
        if (!n) return;
        agarrada = Number(n.dataset.agarrar);
        const f = n.closest('.duelos-fila');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', '');
        e.dataTransfer.setDragImage(f, 20, f.offsetHeight / 2);
        requestAnimationFrame(() => f.classList.add('agarrada'));
    };
    app.ondragover = (e) => {
        if (agarrada < 0) return;
        const f = e.target.closest?.('.duelos-fila');
        if (!f && !e.target.closest?.('.duelos-lista')) {
            destino = -1;
            return sinRaya();
        }
        e.preventDefault();
        if (!f) return;
        const c = f.getBoundingClientRect(), despues = e.clientY > c.top + c.height / 2;
        sinRaya();
        f.classList.add(despues ? 'despues' : 'antes');
        destino = Number(f.querySelector('[data-agarrar]').dataset.agarrar) + (despues ? 1 : 0);
    };
    app.ondrop = (e) => {
        if (agarrada < 0) return;
        e.preventDefault();
        const de = agarrada, a = destino;
        soltar();
        if (a < 0 || a === de || a === de + 1) return;
        mover(de, a > de ? a - 1 : a);
    };
    app.ondragend = soltar;
}

export function pantallasDeGraficas(E) {
    const { edicionDe, cambiarEdicion, claveFoto, fotosDe, nuevoId } = E;
    // Abrir «Ajustar» del taller con la gráfica de un jugador (PF, 21/12/2026): los demás de la edición quedan al lado. Las
    // que se sumaron antes de guardar de quién eran se buscan en la biblioteca.
    async function ajustar(edId, jid, decir) {
        decir('Buscando su foto en el taller…');
        const fotos = await fotosDe(edId);
        const esta = new Set(jugadoresDelTaller().map((x) => x.id));
        const hallados = new Map();
        for (const j of edicionDe(edId)?.jugadores ?? []) {
            if (j.taller && esta.has(j.taller)) continue;
            const foto = fotos.get(claveFoto(edId, j.id));
            const id = foto ? await buscarEnTaller(j.nombre, j.id === jid ? foto : null) : null;
            if (id) hallados.set(j.id, id);
        }
        const ed = hallados.size ? cambiarEdicion(edId, (x) => x.jugadores.forEach((j) => hallados.has(j.id) && (j.taller = hallados.get(j.id)))) : edicionDe(edId);
        const cual = ed?.jugadores.find((j) => j.id === jid)?.taller;
        if (!cual || !esta.has(cual)) return decir('Esta gráfica no salió de tu biblioteca del taller (o ya no está ahí), así que no se puede ajustar. Tocá su círculo y elegí otra.', true);
        decir('');
        ajustarDesdeJuego({ ids: [...new Set(ed.jugadores.map((j) => j.taller).filter(Boolean))], cual, titulo: ed.nombre, volver: `#/${E.base}/${edId}` });
    }
    // ---------- Sumar varios de la biblioteca del taller ----------
    // Suma al final de la edición a esos jugadores del taller ({ id, nombre }), cada uno con su gráfica.
    async function sumar(edId, jugadores, alAvanzar = () => {}) {
        const nuevos = [];
        for (const [i, j] of jugadores.entries()) {
            alAvanzar(i + 1, jugadores.length);
            const id = nuevoId('j');
            try {
                const foto = await graficaDelTaller(j.id);
                if (foto) await guardarFoto(claveFoto(edId, id), foto, { fecha: Date.now() });
            } catch {
                /* sin gráfica: queda con el nombre, y se le pone después */
            }
            nuevos.push({ id, nombre: String(j.nombre ?? '').toUpperCase(), taller: j.id });
        }
        cambiarEdicion(edId, (x) => x.jugadores.push(...nuevos));
    }
    function pantallaSumar(app, ed) {
        const volver = `#/${E.base}/${ed.id}`;
        const biblioteca = jugadoresDelTaller().sort((a, b) => sinTildes(a.nombre).localeCompare(sinTildes(b.nombre)));
        const elegidos = [];
        const pasa = (j) => !buscarTaller || sinTildes(j.nombre).includes(sinTildes(buscarTaller));
        const lugar = E.maximo - ed.jugadores.length;
        app.innerHTML = `
    <section class="pagina formacion-pagina pyq-pagina-foto sumar-ancha">
      <div class="arriba"><a class="volver" href="${volver}">${flecha} ${esc(ed.nombre)}</a><p class="paso" style="margin:0">${E.rotulo}</p></div>
      <h1 class="titulo">De la biblioteca del taller</h1>
      <p class="bajada">Tocalos en el orden en que van a entrar: se suman al final de la lista, con su gráfica (la foto con su aro) y su nombre.</p>
      ${biblioteca.length ? `<input type="search" class="pyq-buscar" id="duelos-buscar" placeholder="Buscar un jugador" value="${esc(buscarTaller)}">
      <div class="taller-grilla pyq-grilla">${biblioteca.map((j) => `<button type="button" class="taller-mini" data-taller="${esc(j.id)}"${pasa(j) ? '' : ' hidden'}><canvas aria-hidden="true"></canvas><span>${esc(j.nombre)}</span><b class="duelos-orden" hidden></b></button>`).join('')}</div>`
            : '<p class="cat-bloque-nota">La biblioteca está vacía. Los jugadores que subas al <a href="#/taller">taller de gráficas</a> aparecen acá, con el aro que les hayas puesto.</p>'}
      <p class="cat-bloque-nota" id="duelos-taller-estado"></p>
    </section>
    <div class="barra-abajo"><div class="barra-tanda"><div class="barra-fila">
      <p class="contador"><b id="duelos-taller-n">0</b><br>elegidos</p>
      <button class="boton apagado" id="duelos-taller-sumar" data-sumar-taller>Sumar a la lista</button>
    </div></div></div>`;
        for (const b of app.querySelectorAll('[data-taller]')) pintarMiniDelTaller(b.querySelector('canvas'), b.dataset.taller);
        const decir = (t, mal = false) => {
            const p = document.getElementById('duelos-taller-estado');
            if (p) {
                p.textContent = t;
                p.classList.toggle('error', mal);
            }
        };
        const pintarElegidos = () => {
            for (const b of app.querySelectorAll('[data-taller]')) {
                const i = elegidos.indexOf(b.dataset.taller);
                b.classList.toggle('elegido', i >= 0);
                const o = b.querySelector('.duelos-orden');
                o.hidden = i < 0;
                o.textContent = i >= 0 ? String(ed.jugadores.length + i + 1) : '';
            }
            document.getElementById('duelos-taller-n').textContent = String(elegidos.length);
            document.getElementById('duelos-taller-sumar').classList.toggle('apagado', !elegidos.length);
        };
        let sumando = false;
        app.onclick = async (ev) => {
            const t = ev.target.closest('[data-taller]');
            if (t && !sumando) {
                const i = elegidos.indexOf(t.dataset.taller);
                if (i >= 0) elegidos.splice(i, 1);
                else if (elegidos.length < lugar) elegidos.push(t.dataset.taller);
                else decir(`Entran ${E.maximo} como mucho en una edición.`, true);
                return pintarElegidos();
            }
            if (ev.target.closest('[data-sumar-taller]') && elegidos.length && !sumando) {
                sumando = true;
                await sumar(ed.id, elegidos.map((id) => biblioteca.find((x) => x.id === id) ?? { id, nombre: '' }), (i, n) => decir(`Preparando las gráficas… ${i} de ${n}`));
                location.hash = volver;
            }
        };
        app.oninput = (ev) => {
            if (ev.target.id !== 'duelos-buscar') return;
            buscarTaller = ev.target.value;
            for (const b of app.querySelectorAll('[data-taller]')) b.hidden = !pasa(biblioteca.find((j) => j.id === b.dataset.taller) ?? { nombre: '' });
        };
        app.onchange = null;
    }

    // ---------- La gráfica de un jugador ----------
    function pantallaFoto(app, ed, j) {
        const clave = claveFoto(ed.id, j.id);
        const volver = `#/${E.base}/${ed.id}`;
        const biblioteca = jugadoresDelTaller().sort((a, b) => sinTildes(a.nombre).localeCompare(sinTildes(b.nombre)));
        const pasa = (x) => !buscarTaller || sinTildes(x.nombre).includes(sinTildes(buscarTaller));
        const i = ed.jugadores.indexOf(ed.jugadores.find((x) => x.id === j.id));
        app.innerHTML = `
    <section class="pagina formacion-pagina pyq-pagina-foto sumar-ancha">
      <div class="arriba"><a class="volver" href="${volver}">${flecha} ${esc(ed.nombre)}</a><p class="paso" style="margin:0">${E.rotulo}</p></div>
      <h1 class="titulo">${esc(j.nombre || `Jugador ${i + 1}`)}</h1>
      <p class="bajada">El ${i + 1}.º de la lista.</p>
      <div class="pyq-foto-arriba">
        <span class="duelos-foto duelos-foto-grande" id="duelos-foto-actual"><span>Sin gráfica</span></span>
        <div class="pyq-foto-datos">
          <label class="cat-campo"><span>Nombre en la placa</span><input type="text" id="duelos-foto-nombre" value="${esc(j.nombre)}" maxlength="30"></label>
          <div class="pyq-foto-botones"><label class="boton gris pyq-subir">Subir la gráfica<input type="file" accept="image/png,image/webp,image/*" id="duelos-subir" hidden></label><button class="boton gris" data-ajustar hidden>Ajustarla</button><button class="boton gris" data-sacar hidden>Sacarla</button></div>
          <p class="cat-bloque-nota" id="duelos-foto-estado">La gráfica va tal cual: el PNG del taller o de Canva, con su aro y sin fondo. Para una foto común, subila al taller de gráficas, ajustala ahí y elegila de la biblioteca.</p>
        </div>
      </div>
      <h2 class="rotulo">De la biblioteca del taller de gráficas</h2>
      ${biblioteca.length ? `<input type="search" class="pyq-buscar" id="duelos-buscar" placeholder="Buscar un jugador" value="${esc(buscarTaller)}">
      <div class="taller-grilla pyq-grilla">${biblioteca.map((x) => `<button type="button" class="taller-mini" data-taller="${esc(x.id)}"${pasa(x) ? '' : ' hidden'}><canvas aria-hidden="true"></canvas><span>${esc(x.nombre)}</span></button>`).join('')}</div>`
            : '<p class="cat-bloque-nota">La biblioteca está vacía. Los jugadores que subas al <a href="#/taller">taller de gráficas</a> aparecen acá, con el aro que les hayas puesto.</p>'}
    </section>`;
        for (const b of app.querySelectorAll('[data-taller]')) pintarMiniDelTaller(b.querySelector('canvas'), b.dataset.taller);
        const decir = (t, mal = false) => {
            const p = document.getElementById('duelos-foto-estado');
            if (p) {
                p.textContent = t;
                p.classList.toggle('error', mal);
            }
        };
        const mostrar = async () => {
            const f = (await fotosDe(ed.id)).get(clave);
            const caja = document.getElementById('duelos-foto-actual');
            if (!caja) return;
            caja.innerHTML = f ? `<img src="${f}" alt="">` : '<span>Sin gráfica</span>';
            app.querySelector('[data-sacar]').hidden = app.querySelector('[data-ajustar]').hidden = !f;
        };
        mostrar();
        const ponerNombre = (nombre) => {
            const campo = document.getElementById('duelos-foto-nombre');
            if (campo && !campo.value.trim() && nombre) {
                campo.value = nombre.toUpperCase();
                cambiarEdicion(ed.id, (x) => (x.jugadores.find((y) => y.id === j.id).nombre = campo.value));
            }
        };
        const usar = async (pedido, nombre, taller = null) => {
            decir('Preparando la gráfica…');
            try {
                const foto = await pedido;
                if (!foto) throw new Error();
                await guardarFoto(clave, foto, { fecha: Date.now() });
                cambiarEdicion(ed.id, (x) => {
                    const y = x.jugadores.find((z) => z.id === j.id);
                    if (y) y.taller = taller ?? undefined;
                });
                ponerNombre(nombre);
                location.hash = volver;
            } catch {
                decir('No se pudo usar esta imagen. Probá con otra.', true);
            }
        };
        app.onclick = async (ev) => {
            const t = ev.target.closest('[data-taller]');
            if (t) return usar(graficaDelTaller(t.dataset.taller), biblioteca.find((x) => x.id === t.dataset.taller)?.nombre, t.dataset.taller);
            if (ev.target.closest('[data-ajustar]')) return ajustar(ed.id, j.id, decir);
            if (ev.target.closest('[data-sacar]')) {
                await borrarFoto(clave);
                return mostrar();
            }
        };
        app.oninput = (ev) => {
            if (ev.target.id === 'duelos-foto-nombre') {
                cambiarEdicion(ed.id, (x) => {
                    const y = x.jugadores.find((z) => z.id === j.id);
                    if (y) y.nombre = ev.target.value;
                });
            }
            if (ev.target.id === 'duelos-buscar') {
                buscarTaller = ev.target.value;
                for (const b of app.querySelectorAll('[data-taller]')) b.hidden = !pasa(biblioteca.find((x) => x.id === b.dataset.taller) ?? { nombre: '' });
            }
        };
        app.onchange = (ev) => {
            const archivo = ev.target.id === 'duelos-subir' ? ev.target.files?.[0] : null;
            if (archivo) usar(graficaDeArchivo(archivo), '');
        };
    }
    // Mientras se marca el video, cambiar al que va (PF, 21/12/2026: «en vez de ir Samuel tendría que ir Rafa Márquez»): uno
    // de los que faltan pasa a ese lugar, o entra uno nuevo de la biblioteca del taller; los demás se corren uno para atrás.
    // Cambia la edición, y la pantalla se vuelve a armar con el mismo video y sus marcas.
    function cambiarElQueVa(app, edId, i, alCambiar) {
        const ed = edicionDe(edId);
        const va = ed?.jugadores[i];
        if (!va) return;
        const siguen = ed.jugadores.slice(i + 1);
        const estan = new Set(ed.jugadores.map((j) => j.taller).filter(Boolean));
        const nombres = new Set(ed.jugadores.map((j) => sinTildes(j.nombre)));
        const otros = ed.jugadores.length < E.maximo ? jugadoresDelTaller().filter((x) => !estan.has(x.id) && !nombres.has(sinTildes(x.nombre))).sort((a, b) => sinTildes(a.nombre).localeCompare(sinTildes(b.nombre))) : [];
        const quien = esc(va.nombre || 'este jugador');
        const uno = (dato, nombre, dibujo) => `<button type="button" class="colores-uno fv-uno" ${dato} data-clave="${esc(sinTildes(nombre))}">${dibujo}<span>${esc(nombre)}</span></button>`;
        const seguir = () => {
            cerrarHoja();
            alCambiar();
        };
        let ocupado = false;
        abrirHoja(app, {
            armar: () => ({
                titulo: `¿Quién va en lugar de ${va.nombre || 'este jugador'}?`,
                cuerpo: `<p class="hoja-nota">${quien} queda para después. Las marcas que ya hiciste no cambian.</p>
    <input type="search" class="pyq-buscar" id="fv-buscar" placeholder="Buscar un jugador" autocomplete="off">
    <div class="colores-lista">${siguen.length ? `<h3>Los que siguen en la edición</h3><div class="colores-grilla">${siguen.map((j) => uno(`data-sube="${esc(j.id)}"`, j.nombre || 'Sin nombre', '<img alt="" hidden>')).join('')}</div>` : ''}${otros.length ? `<h3>Sumar uno de tu biblioteca del taller</h3><div class="colores-grilla">${otros.map((x) => uno(`data-suma="${esc(x.id)}"`, x.nombre, '<canvas aria-hidden="true"></canvas>')).join('')}</div>` : ''}</div>
    ${siguen.length ? `<button type="button" class="ronda-texto" data-saca>Sacar a ${quien} de la edición</button>` : ''}`
            }),
            tocar: async (e) => {
                if (ocupado) return;
                const d = e.target.closest('[data-sube], [data-suma], [data-saca]')?.dataset;
                if (!d) return;
                if (d.saca !== undefined) {
                    if (!confirm(`¿Sacar a ${va.nombre || 'este jugador'} de la edición? En el taller queda.`)) return;
                    ocupado = true;
                    await borrarFoto(claveFoto(edId, va.id)).catch(() => {});
                    cambiarEdicion(edId, (x) => (x.jugadores = x.jugadores.filter((j) => j.id !== va.id)));
                    return seguir();
                }
                ocupado = true;
                if (d.suma) await sumar(edId, otros.filter((x) => x.id === d.suma));
                cambiarEdicion(edId, (x) => {
                    const de = d.suma ? x.jugadores.length - 1 : x.jugadores.findIndex((j) => j.id === d.sube);
                    if (de > i) x.jugadores.splice(i, 0, ...x.jugadores.splice(de, 1));
                });
                seguir();
            }
        });
        const campo = document.getElementById('fv-buscar');
        const hoja = campo.closest('.hoja');
        hoja.classList.add('hoja-colores');
        fotosDe(edId).then((f) => siguen.forEach((j) => {
            const im = hoja.querySelector(`[data-sube="${CSS.escape(j.id)}"] img`), src = f.get(claveFoto(edId, j.id));
            if (im && src) {
                im.src = src;
                im.hidden = false;
            }
        }));
        for (const b of hoja.querySelectorAll('[data-suma]')) pintarMiniDelTaller(b.querySelector('canvas'), b.dataset.suma);
        campo.oninput = () => {
            for (const b of hoja.querySelectorAll('.fv-uno')) b.hidden = !b.dataset.clave.includes(sinTildes(campo.value));
        };
        if (matchMedia('(pointer: fine)').matches) campo.focus();
    }
    return { ajustar, sumar, pantallaSumar, pantallaFoto, cambiarElQueVa };
}
