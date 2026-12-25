// ¿Dónde jugaron juntos?: los dos jugadores de una pareja.
// Es una parte de js/falta.js, que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la base (js/falta-base.js) y de las
// partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { ESCUDOS_PF } from './escudos-pf.js';
import { ZOOM_CARTA, GIRO_CARTA, coloresJuntos, muestraJuntos, coloresDeEscudo, recorteDe, cuadroNuevo, dibujarRecorte } from './juntos-video.js';
import { letraSobre, opacidadDe } from './falta-video.js';
import { esc, HEX, tonosCompletos, destinoPipeta, ponerDestinoPipeta, imagenChica, flecha, M, suyosDe, vistaAcerto, buscador, pegado, htmlResultados, htmlWiki, htmlMoverFoto, controlOpacidad, htmlFondoAcerto, lienzoFondo, dibujarFondoChico, htmlEncuadre } from './falta-base.js';
import { claveFoto, claveFoto2, edicionDe, guardarEdicion, srcDe, ediciones, nombreDe, claveFondo, claveFondoAcerto, claveFondoAcertoJugador, conBanderaSubida, claveFondoJugador } from './falta-ediciones.js';
import { pintarVista, prepararEncuadre } from './falta-vista.js';
import { edicionDeJugador, htmlMarcoColores, prepararColores, dibujarMarcoDeJugador, clubesDe } from './falta-marco.js';

// ---------- ¿Dónde jugaron juntos?: los dos jugadores de una pareja (PF, 20/12/2026) ----------
// Cada uno con su nombre y su foto (cualquiera, no hace falta PNG), encuadrada en su figurita (PF, 20/12/2026: «más
// movilidad, poder rotar, que el agrande no sea tan fuerte»): se arrastra con un dedo o con el mouse; con dos dedos se
// agranda y se gira; en la compu, la ruedita agranda y con Mayúscula gira. Abajo, el tamaño y el giro en barras, de a
// poco, «Enderezar» y «Como entró». Se guarda en la pareja (cuadro y cuadro2: ver recorteDe y dibujarRecorte en
// js/juntos-video.js).
function htmlPareja(ed, j, imgs) {
    const uno = (n) => {
        const f = imgs.get(n === 1 ? claveFoto(ed.id, j.id) : claveFoto2(ed.id, j.id));
        const sufijo = n === 1 ? '' : '2';
        return `<div class="juntos-jugador">
  <label class="cat-campo"><span>Jugador ${n}</span><input id="falta-j-nombre${sufijo}" type="text" value="${esc((n === 1 ? j.nombre : j.nombre2) ?? '')}" placeholder="${n === 1 ? 'Enzo Fernández' : 'Julián Álvarez'}" maxlength="30"></label>
  <div class="juntos-carta">${f ? `<canvas id="juntos-carta-${n}" width="352" height="472" aria-label="La foto en su figurita: arrastrala para encuadrarla; con dos dedos, agrandala o girala"></canvas>` : '<span class="juntos-sin">Sin foto</span>'}</div>
  ${f ? (() => {
        const q = (n === 1 ? j.cuadro : j.cuadro2) ?? {};
        const z = Math.max(ZOOM_CARTA.min, Math.min(ZOOM_CARTA.max, Number(q.z) || 1)), r = Number(q.r) || 0;
        return `<div class="juntos-ajuste">
    <label class="juntos-barra"><span>Tamaño <b data-valor-tam="${n}">${Math.round(z * 100)} %</b></span><input type="range" data-tam-carta="${n}" min="${ZOOM_CARTA.min}" max="${ZOOM_CARTA.max}" step="0.01" value="${z}"></label>
    <label class="juntos-barra"><span>Giro <b data-valor-giro="${n}">${String(r).replace('.', ',')}°</b></span><input type="range" data-giro-carta="${n}" min="-${GIRO_CARTA}" max="${GIRO_CARTA}" step="0.5" value="${r}"></label>
    <div class="juntos-ajuste-botones"><button class="ronda-texto" data-carta="${n}" data-zoom="derecho">Enderezar</button><button class="ronda-texto" data-carta="${n}" data-zoom="centrar">Como entró</button></div>
  </div>`;
    })() : ''}
  <div class="juntos-foto-botones"><label class="boton falta-subir">${f ? 'Cambiar la foto' : '+ Subir su foto'}<input id="falta-j-foto${sufijo}" type="file" accept="image/*" hidden></label><button type="button" class="boton gris falta-subir" data-del-taller="${n}">De tu taller</button>${f ? `<button class="ronda-texto" data-sacar-foto${sufijo}>Sacar</button>` : ''}</div>
</div>`;
    };
    return `<section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>1</span>Los dos jugadores</h2></div>
      <div class="juntos-jugadores">${uno(1)}${uno(2)}</div>
      <p class="cat-bloque-nota">Cualquier foto (no hace falta PNG); mejor una que no dé pistas, como una con la selección. Arrastrala en su figurita para encuadrar la cara; con dos dedos (o con las barras) la agrandás y la girás.</p>
    </section>`;
}
// Los colores de la pareja (PF, 20/12/2026). Los del club salen solos del escudo y se pueden elegir a mano: van cuando
// acierta, el primero en el borde de las figuritas y en la placa del ¡ACERTÓ!, el segundo en su letra. La placa del
// nombre puede tener los suyos (si no, la de la edición). El escudo va al lado: tocándolo se toma el color, que va al
// campo marcado (así la ventanita del color no lo tapa). Con la muestra arriba.
export const CAMPOS_PAREJA = { 'falta-j-color': 'color', 'falta-j-color2': 'color2', 'falta-j-placa': 'placaColor', 'falta-j-placa-sombra': 'placaSombra', 'falta-j-placa-letra': 'placaLetra' };
export const CAMPOS_PLACA = ['falta-j-placa', 'falta-j-placa-sombra', 'falta-j-placa-letra'];
const placaPropia = (j) => ['placaColor', 'placaSombra', 'placaLetra'].some((k) => HEX.test(j[k] ?? ''));
const htmlColorClub = (ed, j) => {
    const aMano = HEX.test(j.color ?? '') || HEX.test(j.color2 ?? '');
    const t = tonosCompletos(ed);
    const campo = (id, valor, rotulo) => `<label data-destino="${id}"${destinoPipeta === id ? ' class="apuntado"' : ''}><input type="color" id="${id}" value="${esc(valor.toLowerCase())}"> ${rotulo}</label>`;
    return `<div class="juntos-color">
  <canvas id="juntos-color-muestra" class="falta-muestra" width="560" height="180" aria-label="Cómo queda al acertar"></canvas>
  <div class="juntos-color-fila">
    <div class="juntos-pipeta"><canvas id="juntos-escudo-pipeta" width="220" height="220" aria-label="El escudo: tocalo para tomar un color"></canvas><small>Tocá el escudo: el color va al marcado</small></div>
    <div class="juntos-color-campos">
      <span class="falta-grupo-titulo">Del club, al acertar</span>
      <span class="falta-grupo-colores">${campo('falta-j-color', j.color ?? '#808080', 'Borde y ¡ACERTÓ!')}${campo('falta-j-color2', j.color2 ?? '#ffffff', 'Letra del ¡ACERTÓ!')}</span>
      <span class="falta-grupo-titulo">Placa del nombre, al acertar</span>
      <span class="falta-grupo-colores">${campo('falta-j-placa', j.placaColor ?? t.placa, 'Placa')}${campo('falta-j-placa-sombra', j.placaSombra ?? t.sombra, 'Sombra')}${campo('falta-j-placa-letra', j.placaLetra ?? (HEX.test(j.placaColor ?? '') ? letraSobre(j.placaColor.toUpperCase()) : t.placaLetra ?? letraSobre(t.placa)), 'Letra')}</span>
    </div>
  </div>
  <small id="juntos-color-nota">${aMano ? 'Los del club, elegidos a mano.' : 'Los del club salen del escudo.'} ${ed.alAcertar === 'todas' ? 'Esta edición usa los mismos colores al acertar para todas (se cambia en la edición, en «Al acertar»): los del club quedan guardados para cuando vuelvas a «Del club de cada pareja».' : 'Al acertar: el borde de las figuritas y el ¡ACERTÓ! con el primero, la letra del ¡ACERTÓ! con el segundo.'} ${placaPropia(j) ? 'Al acertar, la placa del nombre pasa a sus colores; antes, la de la edición.' : 'La placa del nombre usa la de la edición (antes y al acertar).'}</small>
  <span class="juntos-ajuste-botones">${aMano ? '<button class="ronda-texto" data-color-escudo>Los del club, del escudo</button>' : ''}${placaPropia(j) ? '<button class="ronda-texto" data-placa-edicion>Placa como la edición</button>' : ''}</span>
</div>`;
};
// La muestra de la pareja al acertar, con los colores que están en los dos campos (cambia mientras se eligen).
export function pintarMuestraPareja(ed) {
    const lienzo = document.getElementById('juntos-color-muestra');
    if (!lienzo) return;
    const c = lienzo.getContext('2d');
    const v = (id) => document.getElementById(id)?.value?.toUpperCase();
    const t = tonosCompletos(ed);
    const base = coloresJuntos({ tonos: t, marco: ed.marco }, {});
    const club = ed.alAcertar !== 'todas';
    const placa = v('falta-j-placa') ?? base.placa;
    const col = { ...base, placaSi: placa, placaSiTxt: v('falta-j-placa-letra') ?? letraSobre(placa), placaSombraSi: v('falta-j-placa-sombra') ?? base.placaSombra, nombre: (document.getElementById('falta-j-nombre')?.value.trim() || 'Nombre y apellido').toUpperCase(), bordeSi: club ? v('falta-j-color') : base.bordeSi, acerto: club ? v('falta-j-color') : base.acerto, acertoLetra: club ? v('falta-j-color2') : base.acertoLetra };
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#DCDCDC';
    c.fillRect(0, 0, lienzo.width, lienzo.height);
    c.setTransform(0.5, 0, 0, 0.5, lienzo.width / 2, lienzo.height / 2);
    muestraJuntos(c, 'alAcertar', col);
}
function prepararPareja(ed, j, imgs) {
    // Los colores del escudo, si no se eligieron a mano; después, la muestra.
    const campo = document.getElementById('falta-j-color'), campo2 = document.getElementById('falta-j-color2');
    const e0 = j.esc?.[0];
    document.fonts.load('30px Anton').catch(() => {}).then(() => pintarMuestraPareja(ed));
    if (campo && e0?.src && (!HEX.test(j.color ?? '') || !HEX.test(j.color2 ?? ''))) imagenChica(srcDe(e0.src, imgs)).then((im) => {
        const { uno, dos } = coloresDeEscudo(im);
        if (!campo.isConnected) return;
        if (uno && !HEX.test(j.color ?? '')) campo.value = uno.toLowerCase();
        if (campo2 && !HEX.test(j.color2 ?? '')) campo2.value = (dos ?? letraSobre(campo.value.toUpperCase())).toLowerCase();
        pintarMuestraPareja(ed);
    });
    // El escudo para tomar colores: tocándolo, el color va al campo marcado y se pasa al siguiente.
    const pip = document.getElementById('juntos-escudo-pipeta');
    if (pip && e0?.src) imagenChica(srcDe(e0.src, imgs)).then((im) => {
        if (!im || !pip.isConnected) return;
        const c = pip.getContext('2d', { willReadFrequently: true });
        const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height;
        const k = Math.min((pip.width - 20) / W, (pip.height - 20) / H);
        c.clearRect(0, 0, pip.width, pip.height);
        c.drawImage(im, (pip.width - W * k) / 2, (pip.height - H * k) / 2, W * k, H * k);
        pip.onclick = (ev) => {
            const r = pip.getBoundingClientRect();
            const x = Math.floor(((ev.clientX - r.left) / r.width) * pip.width), y = Math.floor(((ev.clientY - r.top) / r.height) * pip.height);
            let px;
            try {
                px = c.getImageData(x, y, 1, 1).data;
            } catch {
                return; // un escudo de otro origen no se deja leer
            }
            if (px[3] < 200) return; // afuera del escudo
            const hex = `#${[px[0], px[1], px[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
            const campo = document.getElementById(destinoPipeta);
            if (!campo) return;
            const orden = Object.keys(CAMPOS_PAREJA);
            campo.value = hex;
            ponerDestinoPipeta(orden[(orden.indexOf(destinoPipeta) + 1) % orden.length]);
            campo.dispatchEvent(new Event('change', { bubbles: true }));
        };
    });
    for (const n of [1, 2]) {
        const lienzo = document.getElementById(`juntos-carta-${n}`);
        const src = imgs.get(n === 1 ? claveFoto(ed.id, j.id) : claveFoto2(ed.id, j.id));
        if (!lienzo || !src) continue;
        const cual = n === 1 ? 'cuadro' : 'cuadro2';
        imagenChica(src).then((im) => {
            if (!im || !lienzo.isConnected) return;
            let actual = j[cual] ?? null;
            const tam = document.querySelector(`[data-tam-carta="${n}"]`), giro = document.querySelector(`[data-giro-carta="${n}"]`);
            const dibujar = () => {
                const c = lienzo.getContext('2d');
                c.fillStyle = '#2b2b2b';
                c.fillRect(0, 0, lienzo.width, lienzo.height);
                dibujarRecorte(c, im, actual, 0, 0, lienzo.width, lienzo.height);
                // Las barras y sus números siguen a la foto (también al arrastrar o con dos dedos).
                const z = recorteDe(im, actual).z, r = Number(actual?.r) || 0;
                if (tam && document.activeElement !== tam) tam.value = z;
                if (giro && document.activeElement !== giro) giro.value = r;
                const vt = document.querySelector(`[data-valor-tam="${n}"]`), vg = document.querySelector(`[data-valor-giro="${n}"]`);
                if (vt) vt.textContent = `${Math.round(z * 100)} %`;
                if (vg) vg.textContent = `${String(r).replace('.', ',')}°`;
            };
            let reloj = 0;
            const poner = (nuevo) => {
                actual = nuevo;
                dibujar();
                clearTimeout(reloj);
                reloj = setTimeout(() => {
                    const e2 = edicionDe(ed.id);
                    const j2 = e2?.jugadores?.find((x) => x.id === j.id);
                    if (!j2) return;
                    if (actual) j2[cual] = actual;
                    else delete j2[cual];
                    guardarEdicion(e2);
                    pintarVista(e2, j2, imgs);
                }, 150);
            };
            lienzo.cuadro = { mover: (o) => poner(cuadroNuevo(im, actual, o)), centrar: () => poner(null) };
            dibujar();
            // Un dedo corre la foto; dos dedos la agrandan (por la distancia entre ellos) y la giran (por el ángulo).
            const dedos = new Map();
            let antes = null;
            const medida = () => {
                const [a, b] = [...dedos.values()];
                return { d: Math.hypot(b.x - a.x, b.y - a.y), ang: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
            };
            lienzo.onpointerdown = (e) => {
                dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
                try {
                    lienzo.setPointerCapture?.(e.pointerId);
                } catch {
                    /* sin captura: el arrastre sigue igual mientras el dedo esté encima */
                }
                antes = dedos.size === 2 ? medida() : { x: e.clientX, y: e.clientY };
            };
            lienzo.onpointermove = (e) => {
                if (!dedos.has(e.pointerId)) return;
                dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
                const r = lienzo.getBoundingClientRect();
                if (dedos.size === 2) {
                    const m = medida();
                    let dr = m.ang - antes.ang;
                    if (dr > 180) dr -= 360;
                    if (dr < -180) dr += 360;
                    lienzo.cuadro.mover({ k: antes.d ? m.d / antes.d : 1, dr, dx: -(m.x - antes.x) / r.width, dy: -(m.y - antes.y) / r.height });
                    antes = m;
                    return;
                }
                const dx = -(e.clientX - antes.x) / r.width, dy = -(e.clientY - antes.y) / r.height;
                antes = { x: e.clientX, y: e.clientY };
                if (dx || dy) lienzo.cuadro.mover({ dx, dy });
            };
            lienzo.onpointerup = lienzo.onpointercancel = (e) => {
                dedos.delete(e.pointerId);
                const [a] = [...dedos.values()];
                antes = a ? { x: a.x, y: a.y } : null;
            };
            lienzo.onwheel = (e) => {
                e.preventDefault();
                if (e.shiftKey) lienzo.cuadro.mover({ dr: (e.deltaY || e.deltaX) < 0 ? 1 : -1 });
                else lienzo.cuadro.mover({ k: e.deltaY < 0 ? 1.02 : 1 / 1.02 });
            };
        });
    }
}

export function pintarJugador(app, ed, j, imgs, de) {
    if (!ed || !j) return (location.hash = M.ruta);
    const suyos = suyosDe(j), aMano = Array.isArray(j.estilo?.mano);
    const foto = imgs.get(claveFoto(ed.id, j.id));
    const fondoPropio = imgs.get(claveFondoJugador(ed.id, j.id));
    const fondoEdicion = imgs.get(claveFondo(ed.id));
    const otras = ediciones().filter((o) => o.id !== ed.id && (o.tonos || o.marco)); // las que tienen marco o colores propios
    const lleno = j.esc.length >= M.maxEquipos;
    const equipos = j.esc.map((e, k) => {
        const falta = k === j.falta;
        return `<div class="falta-equipo${falta ? ' falta' : ''}">
  <span class="turno">${k + 1}</span>
  <button class="falta-equipo-escudo${e.src ? '' : ' sin'}${buscador.para === k ? ' activo' : ''}" data-cambiar-escudo="${k}" title="${e.src ? 'Cambiar el escudo' : 'Elegir el escudo'}" aria-label="${e.src ? `Cambiar el escudo de ${esc(e.club)}` : `Elegir el escudo de ${esc(e.club)}`}">${e.src ? `<img src="${srcDe(e.src, imgs)}" alt="">` : '<span>?</span>'}</button>
  <b class="falta-club">${esc(e.club)}</b>
  ${M.anios ? `<input class="falta-anios" type="text" data-anios="${k}" value="${esc(e.anios)}" placeholder="Años (2011-2015)" aria-label="Años en ${esc(e.club)}" maxlength="14">` : `<span class="falta-de-a">${M.pareja ? 'Acá jugaron juntos' : k === 0 ? 'De acá salió' : 'Acá fue'}</span>`}
  ${M.tapar ? `<button class="falta-tapar${falta ? ' activo' : ''}" data-falta="${k}" aria-pressed="${falta}" title="${falta ? 'Tocalo de nuevo para destaparlo' : 'Que arranque con «?»'}">${falta ? '? Este se tapa' : 'Tapar este'}</button>` : ''}
  <span class="falta-botones">
    <button data-subir="${k}" aria-label="Antes"${k === 0 ? ' disabled' : ''}>↑</button>
    <button data-bajar="${k}" aria-label="Después"${k === j.esc.length - 1 ? ' disabled' : ''}>↓</button>
    <button data-sacar-equipo="${k}" aria-label="Sacar">×</button>
  </span>
</div>`;
    }).join('');
    const cambiando = buscador.para !== null && j.esc[buscador.para] ? j.esc[buscador.para] : null;
    if (!cambiando) buscador.para = null;
    const sinEscudo = j.esc.filter((e) => !e.src).length;
    const buscadorHtml = buscador.abierto && (!lleno || cambiando) ? `<div class="falta-buscador">
  ${cambiando ? `<div class="falta-buscador-cabeza"><b>El escudo de ${esc(cambiando.wiki || cambiando.club)}</b><button class="ronda-texto" data-cambiar-escudo="${buscador.para}">Cancelar</button></div>` : ''}
  <div class="falta-buscador-fila">
    <select id="falta-carpeta" aria-label="Carpeta de escudos">${Object.keys(ESCUDOS_PF).map((c) => `<option${c === buscador.carpeta ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select>
    <input id="falta-buscar" type="search" placeholder="Buscar en todas las carpetas" value="${esc(buscador.texto)}" aria-label="Buscar un escudo">
    <label class="boton falta-subir">+ Subir PNG<input id="falta-escudo-archivo" type="file" accept="image/png,image/webp,image/*"${cambiando ? '' : ' multiple'} hidden></label>
  </div>
  <div class="falta-resultados" id="falta-resultados">${htmlResultados()}</div>
</div>` : '';
    app.innerHTML = `
<section class="pagina falta-pagina falta-jugador-pagina">
  <div class="arriba"><a class="volver" href="${M.ruta}/${encodeURIComponent(ed.id)}">${flecha} ${esc(ed.nombre)}</a><p class="paso" style="margin:0">${esc(M.pregunta)}</p></div>
  <h1 class="titulo" style="margin-top: 14px">${esc(nombreDe(j) || (M.pareja ? 'Pareja nueva' : 'Jugador nuevo'))}</h1>
  <div class="falta-jugador-cuerpo">
  <aside class="falta-vista-caja">
    <div class="filtros falta-vista-modo"><span>Así va quedando</span><button class="chip${vistaAcerto ? '' : ' activo'}" data-vista="antes">Antes</button><button class="chip${vistaAcerto ? ' activo' : ''}" data-vista="acerto">Con ACERTÓ</button></div>
    <canvas id="falta-vista" width="1920" height="1080" aria-label="Vista previa del tablero"></canvas>
    ${foto && !M.pareja ? htmlMoverFoto('', j.mover?.z ?? 1) : ''}
  </aside>
  <div class="cat-bloques">
    ${M.pareja ? htmlPareja(ed, j, imgs) : `<section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>1</span>Nombre y foto</h2>${foto ? '<button class="ronda-texto" data-sacar-foto>Sacar la foto</button>' : ''}</div>
      <label class="cat-campo cat-titulo"><span>Nombre y apellido</span><input id="falta-j-nombre" type="text" value="${esc(j.nombre)}" placeholder="Julián Álvarez" maxlength="30"></label>
      <div class="falta-foto-fila">
        <span class="falta-foto">${foto ? `<img src="${foto}" alt="">` : ''}</span>
        <label class="boton falta-subir">${foto ? 'Cambiar el PNG' : '+ Subir su PNG'}<input id="falta-j-foto" type="file" accept="image/png,image/webp,image/*" hidden></label>
        <button type="button" class="boton gris falta-subir" data-del-taller="0">De tu taller</button>
      </div>
      <p class="cat-bloque-nota">${M.enLienzo ? 'Un PNG sin fondo: va arriba, como silueta negra hasta que acierta. Sin foto no hay silueta.' : 'Un PNG sin fondo, como en la carrera: va arriba, encima del nombre.'}</p>
    </section>`}
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>2</span>${M.pareja ? 'El club donde jugaron juntos' : M.id === 'pase' ? 'El pase' : 'Su carrera'}</h2></div>
      <p class="cat-bloque-nota">${M.pareja ? 'Elegí su escudo de las carpetas (o subí el PNG); tocándolo, se cambia. Con ACERTÓ, el escudo con «?» gira y aparece este, y los bordes de las figuritas se pintan del color del club.' : M.id === 'pase' ? 'Primero el club de donde salió y después al que fue (con ↑ y ↓ se dan vuelta). Tocando un escudo, se cambia.' : `Los equipos en orden, del primero al último (hasta ${M.maxEquipos}), con sus años.${M.tapar ? ' Tocá «Tapar este» en el que arranca con «?»; tocándolo de nuevo, se destapa.' : ''} Tocando un escudo, se cambia.`}</p>
      <div class="falta-equipos">${equipos}</div>
      ${sinEscudo ? `<p class="falta-sin-escudo-nota">${sinEscudo === 1 ? 'A un equipo le falta el escudo' : `A ${sinEscudo} equipos les falta el escudo`}: tocá el «?» y elegilo de las carpetas o subí su PNG.</p>` : ''}
      <div class="falta-sumar-fila">
        ${lleno ? '' : `<button class="boton falta-sumar" data-abrir-buscador>${buscador.abierto && !cambiando ? 'Cerrar' : M.pareja ? '+ Elegir el club' : '+ Sumar equipo'}</button>`}
        ${M.wiki ? `<button class="boton gris falta-sumar" data-pegar-wiki aria-expanded="${pegado.abierto}">${pegado.abierto ? 'Cerrar Wikipedia' : 'Pegar de Wikipedia'}</button>` : ''}
      </div>
      ${M.wiki && pegado.abierto ? htmlWiki(j) : ''}
      ${buscadorHtml}
      ${M.pareja && j.esc.length ? htmlColorClub(ed, j) : ''}
      ${M.id === 'pase' ? `<div class="falta-pase-datos">
        <label class="cat-campo"><span>Cuánto se pagó</span><input id="falta-j-monto" type="text" value="${esc(j.monto ?? '')}" placeholder="€45.000.000 o LIBRE" maxlength="24"></label>
        <label class="cat-campo"><span>Año (si querés)</span><input id="falta-j-anio" type="text" inputmode="numeric" value="${esc(j.anio ?? '')}" placeholder="2025" maxlength="9"></label>
        <button class="chip" data-libre>LIBRE</button>
      </div>` : ''}
    </section>
    ${M.pareja ? '' : `<section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>3</span>Su fondo</h2>${fondoPropio ? '<button class="ronda-texto" data-sacar-fondo-jugador>Sacar</button>' : ''}</div>
      <div class="falta-fondo-fila">
        ${fondoPropio ? lienzoFondo('jugador') : fondoEdicion ? lienzoFondo('jugador-edicion', ' de-edicion') : '<span class="falta-fondo">Sin fondo</span>'}
        <label class="boton falta-subir">${fondoPropio ? 'Cambiar su fondo' : (M.pareja ? '+ Subir un fondo para ellos' : '+ Subir un fondo para él')}<input id="falta-j-fondo" type="file" accept="image/*" hidden></label>
      </div>
      ${fondoPropio ? htmlEncuadre('jugador') : ''}
      ${fondoPropio ? controlOpacidad('jugador', opacidadDe(j)) : ''}
      ${htmlFondoAcerto(imgs.get(claveFondoAcertoJugador(ed.id, j.id)), 'falta-j-fondo-acerto', 'data-sacar-fondo-acerto-jugador', imgs.has(claveFondoAcerto(ed.id)) ? 'Uno para él, en lugar del de ACERTÓ de la edición (una foto con la camiseta, por ejemplo).' : 'Va en lugar de su fondo cuando acierta (una foto con la camiseta, por ejemplo). Si no subís uno, queda el mismo.')}
      <p class="cat-bloque-nota">${fondoPropio ? 'Tiene su fondo propio: va en lugar del de la edición, aclarado al porcentaje que elijas (100 %, tal cual). Con «Sacar» vuelve al de la edición.' : 'Si no subís uno, va el de la edición. Si subís uno (una foto de él, por ejemplo), va solo en este jugador.'} En 1920 × 1080, como el de la edición.</p>
    </section>
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>4</span>Su marco y colores</h2>${j.estilo ? '<button class="ronda-texto" data-estilo-cero>Volver a los de la edición</button>' : ''}</div>
      <p class="cat-bloque-nota">${!j.estilo ? `Van los de la edición. Tocá cualquiera y cambia solo en ${esc(j.nombre?.trim() || 'este jugador')}: la edición y los demás quedan como están.` : aMano ? `Lo que está con borde verde es solo de ${esc(j.nombre?.trim() || 'este jugador')}. Lo demás sigue a la edición, aunque después la cambies.` : `Son los de «${esc(j.estilo.nombre || 'otra edición')}», copiados solo para ${esc(j.nombre?.trim() || 'este jugador')}. Podés cambiar cualquiera.`}</p>
      ${otras.length || (j.estilo && !aMano) ? `<label class="cat-campo falta-estilo-campo"><span>El marco y los colores</span><select id="falta-j-estilo">
        <option value="">Los de la edición («${esc(ed.nombre)}»)</option>
        ${aMano ? '<option value="mano" selected>Los suyos, elegidos acá</option>' : ''}
        ${otras.map((o) => `<option value="${esc(o.id)}"${!aMano && j.estilo?.desde === o.id ? ' selected' : ''}>Como «${esc(o.nombre)}»</option>`).join('')}
        ${j.estilo && !aMano && !otras.some((o) => o.id === j.estilo.desde) ? `<option value="${esc(j.estilo.desde || 'propio')}" selected>Como «${esc(j.estilo.nombre || 'otra edición')}»</option>` : ''}
      </select></label>` : ''}
      ${htmlMarcoColores(edicionDeJugador(ed, j), { suyos, subida: conBanderaSubida(ed, j, imgs), rapidos: clubesDe(j, imgs) })}
    </section>`}
  </div>
  </div>
  <div class="falta-pie-botones">
    <button class="boton gris" type="button" data-duplicar-jugador>${M.pareja ? 'Duplicar pareja' : 'Duplicar jugador'}</button>
    <a class="boton" href="${M.ruta}/${encodeURIComponent(ed.id)}">Listo</a>
  </div>
</section>`;
    if (M.pareja) prepararPareja(ed, j, imgs);
    else {
        dibujarMarcoDeJugador(ed, j, imgs);
        prepararColores(de);
    }
    if (fondoPropio) prepararEncuadre({
        cual: 'jugador',
        src: fondoPropio,
        opacidad: () => opacidadDe(edicionDe(ed.id)?.jugadores?.find((x) => x.id === j.id)),
        leer: () => edicionDe(ed.id)?.jugadores?.find((x) => x.id === j.id)?.encuadre,
        guardar: (encuadre) => {
            const e2 = edicionDe(ed.id);
            const j2 = e2?.jugadores?.find((x) => x.id === j.id);
            if (!j2) return;
            if (encuadre) j2.encuadre = encuadre;
            else delete j2.encuadre;
            guardarEdicion(e2);
        },
        alCambiar: () => {
            const e2 = edicionDe(ed.id), j2 = e2?.jugadores?.find((x) => x.id === j.id);
            if (!j2) return;
            pintarVista(e2, j2, imgs);
            dibujarMarcoDeJugador(e2, j2, imgs);
        }
    });
    else if (fondoEdicion) dibujarFondoChico(document.getElementById('falta-fondo-vista-jugador-edicion'), fondoEdicion, opacidadDe(ed), ed.encuadre);
}
