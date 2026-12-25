// El taller de gráficas: editar el nombre, el país y el aro de un jugador.
// Es una parte de js/taller.js (partido el 25/12/2026). Importa de la base (js/taller-base.js) y de las partes de más abajo; lo que necesita
// de más arriba lo pide por `pantalla`, el registro de la base.

import { BANDERAS } from './banderas.js';
import { guardarFoto, fotoComoImagen } from './rondas.js';
import { abrirHoja, cerrarHoja } from './ajustes.js';
import { aroLimpio, DIBUJOS_ARO, EQUIPOS_ARO, FRANJAS_MAX, franjasDe, pintarDibujoAro } from './dibujos-aro.js';
import { esc, app, LADO_VISTA, cargarImagen, achicada, porSubir, guardarLuego, ponerArmados, sinTildes, pantalla } from './taller-base.js';
import { vistaDe, coloresDe, dibujar, encuadreInicial, vistas, leerJugadores, guardarJugadores, leerTanda, guardarTanda, nuevoId, claveFoto } from './taller-imagenes.js';
import { borrarConAviso } from './taller-ajustar.js';
import { pantallaSubir, horaDe } from './taller-biblioteca.js';

// ---------- Editar: el nombre, el país y el aro ----------
// El borrador de la hoja (se guarda con «Guardar»): `todos` es para «El aro de todos» de la tanda (sin nombre ni país).
const aroDeBorrador = (b) => (b.colores ? aroLimpio(b.aro) : null);
function htmlAro(b, todos) {
    const a = b.aro;
    return `<div class="taller-aro-modo" role="radiogroup" aria-label="El aro">
    <button type="button" class="chip${b.colores ? '' : ' activo'}" role="radio" aria-checked="${!b.colores}" data-modo="pais">${todos ? 'La bandera de cada uno' : 'Bandera del país'}</button>
    <button type="button" class="chip${b.colores ? ' activo' : ''}" role="radio" aria-checked="${b.colores}" data-modo="colores">Colores del equipo</button>
  </div>
  <div class="taller-aro-vista"><span class="taller-aro-muestra"><canvas id="taller-aro-grueso" aria-hidden="true"></canvas><canvas id="taller-aro-muestra" aria-label="Cómo queda"></canvas></span>${b.colores ? `<div class="taller-aro-campos">
    <label class="taller-campo"><span>Equipo (si querés)</span><input type="text" id="taller-aro-nombre" value="${esc(a.nombre)}" placeholder="Racing" maxlength="40" autocomplete="off"></label>
    <div class="taller-aro-colores">${a.colores.map((c, i) => `<input type="color" data-aro-color="${i}" value="${c.toLowerCase()}" aria-label="Color ${i + 1}">`).join('')}${a.colores.length > 1 ? '<button type="button" class="chip" data-aro-menos aria-label="Un color menos">−</button>' : ''}${a.colores.length < 3 ? '<button type="button" class="chip" data-aro-mas>+ Color</button>' : ''}</div>
  </div>` : ''}</div>
  ${b.colores ? `<div class="taller-equipos" role="group" aria-label="Equipos">${EQUIPOS_ARO.map((q, i) => `<button type="button" class="chip${a.nombre === q.nombre ? ' activo' : ''}" data-equipo-aro="${i}"><canvas width="40" height="40" aria-hidden="true"></canvas>${esc(q.nombre)}</button>`).join('')}</div>
  <div class="taller-aro-dibujos" role="radiogroup" aria-label="Cómo se pinta">${DIBUJOS_ARO.map(([k, t]) => `<button type="button" class="chip${a.dibujo === k ? ' activo' : ''}" role="radio" aria-checked="${a.dibujo === k}" data-aro-dibujo="${k}">${t}</button>`).join('')}</div>
  ${a.dibujo === 'banda' ? `<div class="taller-aro-dibujos" role="radiogroup" aria-label="Hacia dónde va la banda"><button type="button" class="chip${a.sentido !== 'sube' ? ' activo' : ''}" role="radio" aria-checked="${a.sentido !== 'sube'}" data-aro-sentido="baja">↘ Baja</button><button type="button" class="chip${a.sentido === 'sube' ? ' activo' : ''}" role="radio" aria-checked="${a.sentido === 'sube'}" data-aro-sentido="sube">↗ Sube</button></div>` : ''}
  ${a.dibujo === 'franjas' ? `<label class="taller-campo taller-aro-cantidad"><span>Franjas: <b>${franjasDe(a)}</b></span><input type="range" min="2" max="${FRANJAS_MAX}" step="1" value="${franjasDe(a)}" data-aro-franjas></label>` : ''}
  ${['bastones', 'salvavidas'].includes(a.dibujo) ? `<label class="taller-campo taller-aro-cantidad"><span>${a.dibujo === 'bastones' ? 'Bastones' : 'Pedazos de cada color'}: <b>${a.cantidad}</b></span><input type="range" min="4" max="24" step="1" value="${a.cantidad}" data-aro-cantidad></label>` : ''}` : ''}`;
}
// `subida`: la foto todavía no está en la biblioteca (pantalla «Subir fotos»): sin «Borrar» y, si hay varias, con
// «Poner en todas» (guardarTodas).
function hojaDatos({ titulo, j, b, todos, subida, guardarTodas, guardar, despues }) {
    // La muestra: la gráfica chica y, alrededor, el aro bien grueso (en la gráfica es finito y no se llegan a ver los
    // colores en chiquito).
    const muestra = () => {
        const cv = document.getElementById('taller-aro-muestra');
        const grueso = document.getElementById('taller-aro-grueso');
        if (!cv || !grueso) return;
        for (const chip of document.querySelectorAll('[data-equipo-aro]')) pintarDibujoAro(chip.querySelector('canvas').getContext('2d'), aroLimpio(EQUIPOS_ARO[+chip.dataset.equipoAro]), 20, 20, 0, 20);
        const x = { ...j, pais: b.pais, aro: aroDeBorrador(b) };
        dibujar(cv, x, null, false);
        vistaDe(j).then((v) => cv.isConnected && dibujar(cv, { ...j, pais: b.pais, aro: aroDeBorrador(b) }, v, false));
        const px = Math.round(grueso.clientWidth * (window.devicePixelRatio || 1));
        if (!px) return;
        grueso.width = grueso.height = px;
        const c = grueso.getContext('2d');
        c.clearRect(0, 0, px, px);
        if (x.aro) pintarDibujoAro(c, x.aro, px / 2, px / 2, px / 2 - px * 0.09, px / 2);
        else coloresDe(x.pais, 360).then((lista) => {
            const ancho = px * 0.09;
            c.lineWidth = ancho;
            lista.forEach((color, i) => {
                c.strokeStyle = color;
                c.beginPath();
                c.arc(px / 2, px / 2, px / 2 - ancho / 2, (i / lista.length) * 2 * Math.PI, ((i + 2) / lista.length) * 2 * Math.PI);
                c.stroke();
            });
        });
    };
    abrirHoja(app, {
        armar: () => ({
            titulo,
            cuerpo: `${todos ? '' : `<label class="taller-campo"><span>Nombre</span><input type="text" id="taller-nombre" value="${esc(b.nombre)}" maxlength="60" autocomplete="off"></label>
  <label class="taller-campo"><span>${b.colores ? 'País (para la ficha y «El mejor, por país»)' : 'País del aro'}</span><select id="taller-pais-elegir"><option value=""${b.pais ? '' : ' selected'}>Sin bandera</option>${BANDERAS.map((p) => `<option${p === b.pais ? ' selected' : ''}>${esc(p)}</option>`).join('')}</select></label>`}
  ${htmlAro(b, todos)}
  <button type="button" class="boton hoja-listo" data-guardar>${todos ? 'Poner en todos' : 'Guardar'}</button>
  ${guardarTodas ? '<button type="button" class="boton gris" data-guardar-todas>Poner este aro en todas</button>' : ''}
  ${todos || subida ? '' : '<button type="button" class="ronda-texto rojo" data-borrar>Borrar de la biblioteca</button>'}`
        }),
        tocar: (e) => {
            const t = e.target;
            const modo = t.closest('[data-modo]')?.dataset.modo;
            if (modo) b.colores = modo === 'colores';
            else if (t.closest('[data-aro-mas]')) b.aro.colores.push(b.aro.colores.length === 1 ? '#FFFFFF' : '#0B0B0B');
            else if (t.closest('[data-aro-menos]')) b.aro.colores.pop();
            else if (t.closest('[data-aro-dibujo]')) b.aro.dibujo = t.closest('[data-aro-dibujo]').dataset.aroDibujo;
            else if (t.closest('[data-aro-sentido]')) b.aro.sentido = t.closest('[data-aro-sentido]').dataset.aroSentido;
            else if (t.closest('[data-equipo-aro]')) {
                const q = EQUIPOS_ARO[+t.closest('[data-equipo-aro]').dataset.equipoAro];
                b.aro = { cantidad: 8, sentido: 'baja', ...q, colores: [...q.colores] };
            } else if (t.closest('[data-guardar-todas]')) return guardarTodas();
            else if (t.closest('[data-guardar]')) return guardar();
            else if (t.closest('[data-borrar]')) {
                cerrarHoja();
                return borrarConAviso(j);
            } else return;
            requestAnimationFrame(muestra);
            return 'pintar';
        },
        alCerrar: despues
    });
    // Lo que se escribe o se elige va al borrador, y la muestra cambia en el momento.
    const fondo = document.querySelector('.hoja-fondo');
    const leer = (e) => {
        const t = e.target;
        if (t.id === 'taller-nombre') b.nombre = t.value;
        else if (t.id === 'taller-pais-elegir') b.pais = t.value;
        else if (t.id === 'taller-aro-nombre') b.aro.nombre = t.value;
        else if (t.dataset.aroColor !== undefined) b.aro.colores[+t.dataset.aroColor] = t.value.toUpperCase();
        else if (t.dataset.aroFranjas !== undefined) {
            b.aro.franjas = +t.value;
            t.value = franjasDe(b.aro);
            const rotulo = t.previousElementSibling?.querySelector('b');
            if (rotulo) rotulo.textContent = t.value;
        } else if (t.dataset.aroCantidad !== undefined) {
            b.aro.cantidad = +t.value;
            const rotulo = t.previousElementSibling?.querySelector('b');
            if (rotulo) rotulo.textContent = t.value;
        } else return;
        muestra();
    };
    fondo?.addEventListener('input', leer);
    fondo?.addEventListener('change', leer);
    requestAnimationFrame(muestra);
}
const borradorDe = (j) => ({ nombre: j.nombre, pais: j.pais, colores: Boolean(j.aro), aro: j.aro ? { ...j.aro, colores: [...j.aro.colores] } : { colores: ['#75AADB', '#FFFFFF'], dibujo: 'mitades', cantidad: 8, sentido: 'baja', nombre: '' } });
// El aro de una foto antes de guardarla, en «Subir fotos» (PF, 21/12/2026: ahí solo se podía elegir el país). La muestra
// usa la foto elegida, llenando el círculo; la automática la acomoda después, al guardar.
async function aroDeSubida(s) {
    const img = await cargarImagen(s.archivo).catch(() => null);
    if (!img || !porSubir.includes(s)) return;
    const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    const { cv, f } = achicada(img, LADO_VISTA);
    const A = encuadreInicial(w, h);
    const j = { id: 'subida', nombre: s.nombre, pais: s.pais, aro: s.aro ?? null, w, h, A, A0: A };
    vistas.set('subida', Promise.resolve({ vista: cv, f }));
    const b = { ...borradorDe(j), colores: true };
    const aplicar = () => {
        s.nombre = b.nombre;
        s.pais = b.pais;
        s.aro = aroDeBorrador(b);
        return 'cerrar';
    };
    hojaDatos({
        titulo: s.nombre.trim() || 'El aro',
        j,
        b,
        subida: true,
        guardar: aplicar,
        guardarTodas: porSubir.length > 1 ? () => {
            aplicar();
            for (const x of porSubir) x.aro = s.aro ? { ...s.aro, colores: [...s.aro.colores] } : null;
            return 'cerrar';
        } : null,
        despues: () => {
            vistas.delete('subida');
            pantallaSubir();
        }
    });
}
// Cambiar el nombre, el país o el aro, o borrarlo de la biblioteca.
function cambiarDatos(j, despues) {
    const b = borradorDe(j);
    hojaDatos({
        titulo: j.nombre,
        j,
        b,
        despues,
        guardar: () => {
            const nombre = b.nombre.trim();
            if (!nombre) return document.getElementById('taller-nombre')?.classList.add('falta');
            j.nombre = nombre;
            j.pais = b.pais;
            j.aro = aroDeBorrador(b);
            clearTimeout(guardarLuego);
            guardarJugadores(leerJugadores().map((x) => (x.id === j.id ? { ...x, nombre: j.nombre, pais: j.pais, aro: j.aro, A: j.A } : x)));
            return 'cerrar';
        }
    });
    setTimeout(() => document.getElementById('taller-nombre')?.focus(), 50);
}
// El aro de toda la tanda de una vez (PF, 19/12/2026: «una tanda de jugadores del mismo club»).
export function aroDeTodos(tanda, despues) {
    const conAro = tanda.find((j) => j.aro);
    const b = borradorDe(conAro ?? tanda[0]);
    hojaDatos({
        titulo: `El aro de ${tanda.length === 1 ? 'la tanda' : `los ${tanda.length}`}`,
        j: tanda[0],
        b,
        todos: true,
        despues,
        guardar: () => {
            const aro = aroDeBorrador(b);
            const ids = new Set(tanda.map((j) => j.id));
            for (const j of tanda) j.aro = aro;
            guardarJugadores(leerJugadores().map((x) => (ids.has(x.id) ? { ...x, aro } : x)));
            ponerArmados(null);
            return 'cerrar';
        }
    });
}
// Duplicar un jugador (PF, 19/12/2026: el mismo con la bandera y con los colores de su club): la misma foto y el mismo
// ajuste, con «2» en el nombre; queda al lado en la tanda y se abre para cambiarle el aro.
async function duplicarJugador(j) {
    const blob = await fotoComoImagen(claveFoto(j.id));
    if (!blob) throw new Error('No está la foto.');
    const lista = leerJugadores();
    const base = j.nombre.replace(/\s+\d+$/, '');
    let n = 2;
    while (lista.some((x) => sinTildes(x.nombre) === sinTildes(`${base} ${n}`))) n++;
    const copia = { ...j, id: nuevoId(), nombre: `${base} ${n}`, A: j.A.slice(), A0: j.A0.slice(), fecha: horaDe(j) + 1 }; // en la misma tanda, al lado del original
    await guardarFoto(claveFoto(copia.id), blob, { nombre: copia.nombre, fecha: Date.now() });
    const pos = lista.findIndex((x) => x.id === j.id);
    lista.splice(pos + 1, 0, copia);
    guardarJugadores(lista);
    const tanda = leerTanda();
    const enTanda = tanda.indexOf(j.id);
    tanda.splice(enTanda < 0 ? tanda.length : enTanda + 1, 0, copia.id);
    guardarTanda(tanda);
    return copia;
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./taller-base.js).
Object.assign(pantalla, { aroDeSubida, cambiarDatos, duplicarJugador });
