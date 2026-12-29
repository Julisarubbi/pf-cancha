// Pan y queso y Mano a mano: la pantalla de una edición y la foto de un jugador.
// Es una parte de js/panyqueso.js, que se partió el 28/12/2026 (PF: «partir las cuatro pantallas grandes que quedaron enteras»). Importa de la base
// (js/panyqueso-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { FORMACIONES_PYQ, formacionPorClave, leerFormacion, letraDe, prepararPanYQueso, inicioDuelos, ELIGE_MIN, SIGUE, PIEZAS, fichasDe } from './panyqueso-video.js';
import { todosIdeal, alejaIdeal, PRESENTA, SUPLENTES_MAX, ALEJA } from './ideal-video.js';
import { BANDERAS } from './banderas.js';
import { ESCUDOS_PF } from './escudos-pf.js';
import { coloresDeEscudo } from './juntos-video.js';
import { ajustableDelTaller, ajustableDe, circuloAjustado, jugadoresDelTaller, pintarMiniDelTaller, ajustableDeArchivo, montarAjuste } from './taller.js';
import { htmlFichas, fichaSonidos, fichaMicrofono, abrirAjusteComun, abrirOpciones } from './ajustes.js';
import { conMicrofono, prenderMicrofono } from './limpio.js';
import { borrarFoto, fotoComoImagen, fotosQueEmpiezan, guardarFoto } from './rondas.js';
import { avisarBorrado, recuperarItem, DIAS_EN_PAPELERA } from './papelera.js';
import { flecha } from './iconos.js';
import { esc, sinTildes } from './comun.js';
import { cartelPregunta } from './cartel.js';
import { M, ponerGuardarFotoYa, pantalla } from './panyqueso-base.js';
import { PARES, claveFoto, claveEntera, edicionDe, cambiarEdicion, fotosDe, lugaresDe, probadas, propiasDe, puestosDe, esSuplente, rotuloDe, jugadoresDe, cuenta, nombreEquipo, rondaDe, momentosIdeal, borrarEdicion, equipoDeRonda, ordenDe, ordenCambiado, moverEnElOrden, cambiarDePuesto, claveInsignia, esInsignia } from './panyqueso-guardado.js';

// ---------- Una edición ----------
let vistaEstado = 'duelo'; // la vista previa: 'presentacion', 'duelo' o 'final'
const opcionesEscudos = (ya) => Object.entries(ESCUDOS_PF).map(([carpeta, nombres]) => `<optgroup label="${esc(carpeta)}">${nombres.map((n) => `<option value="${esc(`${carpeta}/${n}`)}"${ya === `${carpeta}/${n}` ? ' selected' : ''}>${esc(n)}</option>`).join('')}</optgroup>`).join('');
const NOTA_OTRA = 'Los números de atrás para adelante, sin el arquero: tienen que sumar 10 (o 6, para fútbol 7).';
export function pantallaEdicion(app, ed0) {
    let escribiendo = false; // «+ Otra» abierto
    let fotos = new Map();
    let turno = 0, mirar = false; // mirar: la presentación, andando
    let ordenando = false; // «Cambiar el orden» abierto (los formatos que lo traen: M.ordena)
    const pintar = () => {
        const ed = edicionDe(ed0.id);
        if (!ed) return (location.hash = `#/${M.id}`);
        const L = lugaresDe(ed);
        const P = puestosDe(ed);
        // Qué lleva de insignia: una bandera, un escudo de la lista o una foto subida (PF, 29/12/2026).
        const tipoDe = (e, k) => tipoEnEdicion[k] ?? (e.foto ? 'foto' : e.escudo !== undefined ? 'escudo' : 'bandera');
        const chipTipo = (e, k, tipo, texto) => `<button class="chip${tipoDe(e, k) === tipo ? ' activo' : ''}" data-tipo="${k}:${tipo}" aria-pressed="${tipoDe(e, k) === tipo}">${texto}</button>`;
        const fotoInsignia = (k) => fotos.get(claveInsignia(ed.id, k));
        const equipo = (e, k) => `<div class="pyq-equipo" style="--club:${e.color}">
  <label class="cat-campo"><span>Nombre</span><input type="text" data-equipo="${k}" data-campo="nombre" value="${esc(e.nombre)}" placeholder="${k ? 'FRANCIA' : M.dos ? 'ARGENTINA' : 'RIVER'}" maxlength="30"></label>
  <label class="cat-campo"><span>Año</span><input type="text" data-equipo="${k}" data-campo="anio" value="${esc(e.anio)}" placeholder="2022" maxlength="12" inputmode="text"></label>
  <div class="cat-campo"><span>Bandera, escudo o foto</span>
    <div class="filtros">${chipTipo(e, k, 'bandera', 'Bandera')}${chipTipo(e, k, 'escudo', 'Escudo')}${chipTipo(e, k, 'foto', 'Foto')}</div>
    ${tipoDe(e, k) === 'foto'
        ? `<div class="pyq-insignia-foto"><a class="pyq-foto" href="#/${M.id}/${ed.id}/foto/equipo${k}/${k ? 'b' : 'a'}" aria-label="La foto del equipo">${fotoInsignia(k) ? `<img src="${fotoInsignia(k)}" alt="">` : '<span>+ Foto</span>'}</a><small>${fotoInsignia(k) ? 'Tocá el círculo para cambiarla o acomodarla.' : 'Tocá el círculo para subir la foto que quieras, o elegirla de la biblioteca del taller.'}</small></div>`
        : tipoDe(e, k) === 'escudo'
        ? `<select data-escudo="${k}" aria-label="Escudo"><option value="">Elegí el escudo</option>${opcionesEscudos(e.escudo)}</select>`
        : `<select data-bandera="${k}" aria-label="Bandera"><option value="">Elegí la bandera</option>${BANDERAS.map((b) => `<option${e.bandera === b ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`}
  </div>
  <label class="pyq-color"><input type="color" data-color="${k}" value="${e.color.toLowerCase()}"> Su color <small>(el aro y la placa)</small></label>
  <div class="pyq-letra"><label class="pyq-color"><input type="color" data-letra="${k}" value="${letraDe(e).toLowerCase()}"> La letra <small>(el nombre, en la placa)</small></label>${e.letra ? `<button type="button" class="chip" data-letra-sola="${k}">Que se elija sola</button>` : ''}</div>
</div>`;
        const celda = (k, lado) => {
            const j = jugadoresDe(ed, k)[lado];
            const foto = fotos.get(claveFoto(ed.id, k, lado));
            const e = ed.equipos[lado === 'a' ? 0 : 1];
            const lugar = rotuloDe(ed, k);
            return `<div class="pyq-celda" style="--club:${e.color}">
  <a class="pyq-foto" href="#/${M.id}/${ed.id}/foto/${k}/${lado}" aria-label="La foto de ${esc(j.nombre || 'este jugador')}">${foto ? `<img src="${foto}" alt="">` : '<span>+ Foto</span>'}</a>
  <input type="text" data-nombre="${k}:${lado}" value="${esc(j.nombre)}" placeholder="${esc(k === 'dt' ? 'SIN DT' : M.dos ? nombreEquipo(e, lado === 'a' ? 0 : 1) : 'EL JUGADOR')}" maxlength="30" aria-label="Nombre (${esc(lugar)}${M.dos ? `, ${esc(nombreEquipo(e, lado === 'a' ? 0 : 1))}` : ''})">
</div>`;
        };
        const filas = P.map(({ k }) => `<div class="pyq-duelo${M.dos ? '' : ' uno'}${esSuplente(k) ? ' suplente' : ''}"><span class="pyq-lugar">${esc(rotuloDe(ed, k))}${esSuplente(k) ? `<button type="button" class="pyq-sacar" data-sacar-suplente="${k}" aria-label="Sacar a este suplente" title="Sacar">×</button>` : ''}</span>${celda(k, 'a')}${M.dos ? `<b class="pyq-vs">VS</b>${celda(k, 'b')}` : ''}</div>`).join('');
        // «Cambiar el orden» (PF, 28/12/2026): cada jugador en un renglón, con su número en el orden en que los nombra. Las
        // flechas lo corren en ese orden (el jugador sigue en su puesto); «Cambiar de puesto» lo pasa a otro lugar de la cancha. El DT va
        // siempre al final y a los suplentes los nombra cuando quiere: esos no tienen flechas.
        const enOrden = ordenando ? ordenDe(ed) : [];
        const filasOrden = () => P.map(({ k }) => {
            const j = jugadoresDe(ed, k).a, foto = fotos.get(claveFoto(ed.id, k, 'a')), i = enOrden.indexOf(k), suplente = esSuplente(k), dt = k === 'dt';
            const quien = j.nombre.trim() ? esc(j.nombre.trim().toUpperCase()) : '<i>Sin nombre</i>';
            return `<div class="pyq-orden-fila${suplente ? ' suplente' : ''}" style="--club:${ed.equipos[0].color}" data-fila-orden="${k}">
  <b class="pyq-orden-num${i < 0 ? ' sin' : ''}">${i < 0 ? (dt ? 'DT' : 'S') : i + 1}</b>
  <span class="pyq-foto pyq-orden-foto">${foto ? `<img src="${foto}" alt="">` : ''}</span>
  <span class="pyq-orden-datos"><b>${quien}</b><small>${esc(rotuloDe(ed, k))}${dt ? ' · va al final' : suplente ? ' · cuando lo nombre' : ''}</small></span>
  ${dt ? '' : `<span class="pyq-orden-botones">${i < 0 ? '' : `<button type="button" class="ronda-chico" data-orden="${k}|-1" aria-label="Que lo nombre antes" title="Que lo nombre antes"${i ? '' : ' disabled'}>↑</button><button type="button" class="ronda-chico" data-orden="${k}|1" aria-label="Que lo nombre después" title="Que lo nombre después"${i < enOrden.length - 1 ? '' : ' disabled'}>↓</button>`}<button type="button" class="ronda-chico pyq-orden-puesto" data-puesto="${k}">Cambiar de puesto</button></span>`}
</div>`;
        }).join('');
        const { hechos, total } = cuenta(ed);
        const cuales = M.dos ? 'duelos' : 'puestos';
        const vistas = M.dos ? [['presentacion', 'Al empezar'], ['duelo', 'Un duelo'], ['final', 'Al terminar']] : [['presentacion', 'Al empezar'], ['duelo', 'En un puesto'], ['final', 'Al terminar']];
        app.innerHTML = `
<section class="pagina formacion-pagina pyq-pagina edicion-ancha">
  <div class="arriba"><a class="volver" href="#/${M.id}">${flecha} ${esc(M.titulo)}</a><p class="paso" style="margin:0">${M.rotulo}</p></div>
  <div class="duelos-cuerpo equipos-antes">
  <label class="cat-campo pyq-nombre duelos-nom"><span>Nombre de la edición</span><input type="text" id="pyq-nombre" value="${esc(ed.nombre)}" maxlength="60"></label>
  <div class="duelos-ve">
  <div class="filtros formacion-vista-modo"><span>Así se ve</span>${vistas.map(([v, t]) => `<button class="chip${vistaEstado === v ? ' activo' : ''}" data-vista="${v}">${t}</button>`).join('')}</div>
  <canvas class="formacion-vista pyq-vista" id="pyq-vista" width="1920" height="1080" aria-label="Vista previa"></canvas>
  </div>
  <div class="cat-bloques duelos-uno">
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>1</span>${M.dos ? 'Los equipos' : 'El equipo'}</h2></div>
      <p class="cat-bloque-nota">${M.dos ? 'El de la izquierda y el de la derecha: van en el cartel de arriba y en el aro de cada jugador.' : 'Va en el cartel de arriba y en el aro de cada jugador.'} Al elegir la bandera o el escudo, el color sale de ahí (lo podés cambiar).</p>
      ${M.dos ? '' : `<label class="cat-campo pyq-nombre"><span>Lo que dice el cartel</span><input type="text" id="pyq-titulo" value="${esc(ed.titulo)}" placeholder="MI 11 IDEAL" maxlength="30"></label>`}
      ${M.dos ? '' : `<div class="pyq-presenta"><span>La presentación</span><div class="filtros"><button type="button" class="chip${ed.presenta ? ' activo' : ''}" data-presenta="si" aria-pressed="${ed.presenta}">Se arma la cancha</button><button type="button" class="chip${ed.presenta ? '' : ' activo'}" data-presenta="no" aria-pressed="${!ed.presenta}">Sin presentación</button></div></div>
      <p class="cat-bloque-nota">${ed.presenta ? `Arranca con el título en grande, que sube mientras se levanta la cancha y aparecen los lugares: ${String(PRESENTA).replace('.', ',')} segundos (menos, si al primero lo nombra enseguida). Mirala en «Al empezar».` : 'Arranca directo con la cancha entera.'}</p>`}
      <div class="pyq-equipos${M.dos ? '' : ' uno'}">${equipo(ed.equipos[0], 0)}${M.dos ? equipo(ed.equipos[1], 1) : ''}</div>
    </section>
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>2</span>La formación</h2></div>
      <div class="filtros">${[...Object.keys(FORMACIONES_PYQ), ...propiasDe()].map((k) => `<button class="chip${ed.formacion === k ? ' activo' : ''}" data-formacion="${k}">${esc(formacionPorClave(k).texto)}</button>`).join('')}<button class="chip" data-otra aria-expanded="${escribiendo}">+ Otra</button><button class="chip${ed.conDT ? ' activo' : ''}" data-dt aria-pressed="${ed.conDT}">${ed.conDT ? '✓ Con DT' : 'Con DT'}</button></div>
      ${escribiendo ? `<form class="pyq-otra" id="pyq-otra"><label class="cat-campo"><span>Tu formación</span><input type="text" id="pyq-otra-texto" inputmode="numeric" placeholder="4-1-3-2" maxlength="12" autocomplete="off" enterkeyhint="done"></label><button class="boton apagado" id="pyq-otra-usar">Usarla</button><p class="cat-bloque-nota" id="pyq-otra-nota">${NOTA_OTRA}</p></form>` : ''}
      <p class="cat-bloque-nota">${M.dos ? 'Con DT, el entrenador va abajo a la derecha de la cancha, con su duelo al final' : 'Con DT, el entrenador aparece al final, cuando ya están todos, abajo a la derecha de la cancha'}. Si esta vez no hay DT, dejá su lugar vacío (o sacá «Con DT») y se juega sin él.</p>
      ${M.dos ? `<div class="pyq-pares"><span>Pares en la presentación</span><button class="chip" data-pares="-1" aria-label="Uno menos"${ed.pares <= PARES.min ? ' disabled' : ''}>−</button><b>${ed.pares}</b><button class="chip" data-pares="1" aria-label="Uno más"${ed.pares >= Math.min(PARES.max, L.length) ? ' disabled' : ''}>+</button></div>
      <p class="cat-bloque-nota">Al empezar pasan de a dos, sin nombres, de los delanteros para atrás; el último par es el de los arqueros, que se queda: es el primer duelo.</p>` : ''}
    </section>
  </div>
  <div class="cat-bloques duelos-otros">
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>3</span>${M.dos ? 'Los duelos' : 'Los jugadores'}</h2>${M.ordena ? `<button type="button" class="chip pyq-ordenar${ordenando ? ' activo' : ''}" data-ordenar aria-pressed="${ordenando}">${ordenando ? 'Listo' : 'Cambiar el orden'}</button>` : ''}</div>
      ${ordenando ? `<p class="cat-bloque-nota">Con <b>↑</b> y <b>↓</b> cambiás en qué orden los nombra: la cámara los espera así, del 1 en adelante, y cada uno sigue en su puesto. Con <b>Cambiar de puesto</b> pasás al jugador a otro lugar de la cancha, con su foto. Si cambiás la formación, vuelve el orden de siempre.</p>
      <div class="pyq-duelos pyq-orden">${filasOrden()}</div>
      ${ordenCambiado(ed) ? '<button type="button" class="ronda-texto pyq-orden-siempre" data-orden-siempre>Volver al orden de siempre</button>' : ''}` : `<p class="cat-bloque-nota">${M.dos ? 'Uno por puesto, en este orden (el arquero primero).' : ordenCambiado(ed) ? 'En el orden en que los nombra, que es el que armaste vos (con «Cambiar el orden» lo cambiás o volvés al de siempre).' : 'En el orden en que los nombra: el arquero, el lateral derecho, los centrales, el lateral izquierdo, los volantes y los delanteros, cada línea de derecha a izquierda. Con «Cambiar el orden» lo armás como quieras.'} Escribí el nombre como querés que se lea en la placa; tocá el círculo para ponerle la foto (de la biblioteca del taller de gráficas o subida).</p>
      <div class="pyq-duelos">${filas}</div>
      ${M.dos ? '' : `${ed.suplentes.length < SUPLENTES_MAX ? '<button type="button" class="chip pyq-mas-suplente" data-mas-suplente>+ Suplente</button>' : ''}
      <p class="cat-bloque-nota">Si nombra a un suplente, sumalo acá (hasta ${SUPLENTES_MAX}). No se ve hasta que lo nombra: ahí la cámara va y aparece abajo a la izquierda. Lo podés marcar en cualquier momento, aunque falten del once.</p>`}`}
    </section>
    <section class="cat-bloque"><button class="ronda-texto" data-borrar>Borrar esta edición</button></section>
  </div>
  </div>
</section>
<div class="barra-abajo"><div class="barra-tanda">
  ${htmlFichas([fichaSonidos(), fichaMicrofono()])}
  <div class="barra-fila">
    <p class="contador"><b>${hechos}/${total}</b><br>${cuales} listos</p>
    <a class="boton gris${hechos === total ? '' : ' apagado'}" href="#/${M.id}/${ed.id}/video">Cargar video</a>
    <a class="boton${hechos === total ? '' : ' apagado'}" href="#/${M.id}/${ed.id}/jugar" data-jugar>A jugar</a>
  </div>
</div></div>`;
        pintarVista();
    };
    const tipoEnEdicion = {};
    // «+ Otra»: escribir la formación. Los guiones se ponen solos y «Usarla» se prende cuando los números cierran.
    const usarFormacion = (clave) => {
        // Con otra formación los lugares son otros: vuelve el orden de siempre.
        cambiarEdicion(ed0.id, (ed) => {
            if (ed.formacion !== clave) delete ed.orden;
            ed.formacion = clave;
        });
        cambiarEdicion(ed0.id, (ed) => (ed.pares = Math.min(ed.pares, lugaresDe(ed).length)));
        if (!Object.hasOwn(FORMACIONES_PYQ, clave)) probadas.add(clave);
        escribiendo = false;
        pintar();
    };
    app.onsubmit = (e) => {
        if (e.target.id !== 'pyq-otra') return;
        e.preventDefault();
        const { clave } = leerFormacion(document.getElementById('pyq-otra-texto').value);
        if (clave) usarFormacion(clave);
    };
    const rondaVista = () => {
        const ed = edicionDe(ed0.id);
        const r = rondaDe(ed, fotos);
        const n = r.duelos.length;
        if (!M.dos) {
            // El 11 ideal: la cancha vacía; la cámara en el segundo puesto, ya dicho; o todos dichos, ya alejada.
            const orden = todosIdeal(r);
            if (vistaEstado === 'presentacion') return { r, t: r.presenta ? PRESENTA + 0.1 : 0.3, desde: r.presenta ? 0 : null };
            const hasta = vistaEstado === 'duelo' ? 2 : orden.length;
            r.aciertos = momentosIdeal(r, orden.slice(0, hasta).map((k) => ({ k, cat: 0, momento: 0 })));
            if (vistaEstado === 'duelo') return { r, t: r.aciertos[1].momento + 0.4 };
            return { r, t: alejaIdeal(r, r.aciertos) + ALEJA + 1 };
        }
        const t0 = inicioDuelos(r);
        if (vistaEstado === 'presentacion') return { r, t: 0.2 };
        if (vistaEstado === 'duelo') return { r, t: t0 + 1.2 };
        let t = t0 + 1;
        r.aciertos = Array.from({ length: n }, (_, k) => {
            const a = { k, cat: k % 2, momento: t };
            t += ELIGE_MIN + SIGUE + 0.2;
            return a;
        });
        return { r, t: t + 3 };
    };
    const pintarVista = async () => {
        const yo = ++turno;
        const lienzo = document.getElementById('pyq-vista');
        if (!lienzo) return;
        const { r, t, desde = null } = rondaVista();
        await prepararPanYQueso(r);
        if (yo !== turno || !lienzo.isConnected) return;
        const x = lienzo.getContext('2d');
        if (desde === null || !mirar || matchMedia('(prefers-reduced-motion: reduce)').matches) return M.dibujar(x, t, r, r.aciertos);
        // La presentación se ve andando, una vez.
        mirar = false;
        const t0 = performance.now();
        const cuadro = () => {
            if (yo !== turno || !lienzo.isConnected) return;
            const va = Math.min(t, desde + (performance.now() - t0) / 1000);
            M.dibujar(x, va, r, r.aciertos);
            if (va < t) requestAnimationFrame(cuadro);
        };
        cuadro();
    };
    let luego = 0;
    const vistaLuego = () => {
        clearTimeout(luego);
        luego = setTimeout(pintarVista, 200);
    };
    pintar();
    fotosDe(ed0.id).then((f) => {
        fotos = f;
        if (document.getElementById('pyq-vista')) pintar();
    });
    // Al elegir la bandera o el escudo, su color va a «Su color» (el tono vivo que más pesa en la imagen).
    const colorDeImagen = (k, src) => {
        const im = new Image();
        im.onload = () => {
            const { uno } = coloresDeEscudo(im);
            if (!uno) return pintar();
            cambiarEdicion(ed0.id, (ed) => (ed.equipos[k].color = uno));
            pintar();
        };
        im.onerror = () => pintar();
        im.src = src;
    };
    app.onclick = async (e) => {
        if (e.target.closest('[data-jugar]')) {
            if (conMicrofono()) prenderMicrofono();
            return;
        }
        const ajuste = e.target.closest('[data-ajuste]')?.dataset.ajuste;
        if (ajuste) return abrirAjusteComun(app, ajuste, pintar);
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.vista) {
            vistaEstado = b.dataset.vista;
            mirar = true;
            for (const x of document.querySelectorAll('[data-vista]')) x.classList.toggle('activo', x === b);
            return pintarVista();
        }
        if (b.dataset.tipo) {
            const [k, tipo] = b.dataset.tipo.split(':');
            tipoEnEdicion[k] = tipo;
            cambiarEdicion(ed0.id, (ed) => {
                const e = ed.equipos[k];
                if (tipo !== 'escudo') delete e.escudo;
                if (tipo !== 'bandera') delete e.bandera;
                if (tipo === 'foto') e.foto = true; // la foto está con las de la edición; hasta que se sube, queda el círculo de su color
                else delete e.foto;
            });
            return pintar();
        }
        if (b.dataset.formacion) return usarFormacion(b.dataset.formacion);
        if (b.dataset.otra !== undefined) {
            escribiendo = !escribiendo;
            pintar();
            return document.getElementById('pyq-otra-texto')?.focus();
        }
        if (b.dataset.ordenar !== undefined) {
            ordenando = !ordenando;
            pintar();
            return document.querySelector('[data-ordenar]')?.focus({ preventScroll: true });
        }
        if (b.dataset.orden) {
            // Lo nombra antes o después: el renglón se corre un lugar y el foco lo sigue, para tocar la flecha varias veces.
            const [k, paso] = b.dataset.orden.split('|');
            cambiarEdicion(ed0.id, (ed) => moverEnElOrden(ed, Number(k), Number(paso)));
            pintar();
            const mismo = document.querySelector(`[data-orden="${k}|${paso}"]`);
            (mismo && !mismo.disabled ? mismo : document.querySelector(`[data-orden="${k}|${-Number(paso)}"]`))?.focus({ preventScroll: true });
            return;
        }
        if (b.dataset.ordenSiempre !== undefined) {
            cambiarEdicion(ed0.id, (ed) => delete ed.orden);
            return pintar();
        }
        if (b.dataset.puesto) {
            // A qué lugar pasa: los demás lugares y los suplentes, cada uno con quién está ahora. Si hay alguien, cambian.
            const ed = edicionDe(ed0.id), k = /^\d+$/.test(b.dataset.puesto) ? Number(b.dataset.puesto) : b.dataset.puesto;
            const nombre = (x) => jugadoresDe(ed, x).a.nombre.trim().toUpperCase();
            const otros = puestosDe(ed).map((x) => x.k).filter((x) => x !== k && x !== 'dt');
            return abrirOpciones(app, {
                titulo: nombre(k) ? `¿A qué puesto pasa ${nombre(k)}?` : '¿A qué puesto pasa?',
                opciones: otros.map((x) => ({ valor: String(x), texto: rotuloDe(ed, x), detalle: nombre(x) ? `Está ${nombre(x)}: cambian de puesto entre ellos.` : 'Está vacío.' })),
                actual: () => '',
                nota: 'Pasa con su nombre y su foto. El orden en que los nombra no cambia: es de los puestos.',
                elegir: async (valor) => {
                    await cambiarDePuesto(ed0.id, k, /^\d+$/.test(valor) ? Number(valor) : valor).catch(() => {});
                    fotos = await fotosDe(ed0.id);
                    if (document.getElementById('pyq-vista')) pintar();
                }
            });
        }
        if (b.dataset.masSuplente !== undefined) {
            const id = `sup-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
            cambiarEdicion(ed0.id, (ed) => ed.suplentes.push({ id, nombre: '' }));
            pintar();
            return document.querySelector(`[data-nombre="${id}:a"]`)?.focus();
        }
        if (b.dataset.sacarSuplente) {
            const id = b.dataset.sacarSuplente;
            cambiarEdicion(ed0.id, (ed) => (ed.suplentes = ed.suplentes.filter((x) => x.id !== id)));
            fotos.delete(claveFoto(ed0.id, id, 'a'));
            pintar();
            const clave = claveFoto(ed0.id, id, 'a');
            return Promise.all([borrarFoto(clave), borrarFoto(claveEntera(clave))]).catch(() => {});
        }
        if (b.dataset.letraSola !== undefined) {
            cambiarEdicion(ed0.id, (ed) => delete ed.equipos[b.dataset.letraSola].letra);
            return pintar();
        }
        if (b.dataset.presenta) {
            cambiarEdicion(ed0.id, (ed) => (ed.presenta = b.dataset.presenta === 'si'));
            vistaEstado = 'presentacion';
            mirar = true;
            return pintar();
        }
        if (b.dataset.dt !== undefined) {
            cambiarEdicion(ed0.id, (ed) => (ed.conDT = !ed.conDT));
            return pintar();
        }
        if (b.dataset.pares) {
            cambiarEdicion(ed0.id, (ed) => (ed.pares = Math.max(PARES.min, Math.min(PARES.max, lugaresDe(ed).length, ed.pares + Number(b.dataset.pares)))));
            return pintar();
        }
        if (b.dataset.borrar !== undefined) {
            const ed = edicionDe(ed0.id);
            if (!(await cartelPregunta(`¿Borrar la edición «${ed.nombre}»? Va a la papelera con sus fotos: la podés recuperar durante ${DIAS_EN_PAPELERA} días. Las rondas que ya jugaste quedan.`))) return;
            const item = await borrarEdicion(ed);
            const lista = `#/${M.id}`;
            location.hash = lista;
            avisarBorrado(`Se borró «${ed.nombre}»`, async () => {
                await recuperarItem(item.id);
                if (location.hash === lista) pantalla.pantallaEdiciones(app);
            });
        }
    };
    app.oninput = (e) => {
        const t = e.target;
        if (t.id === 'pyq-otra-texto') {
            const limpio = (t.value.match(/\d/g) ?? []).join('-');
            // Al borrar, se va el guion con su número; si no, queda siempre prolija.
            if (t.value !== limpio) t.value = limpio;
            const { clave, error } = leerFormacion(t.value);
            document.getElementById('pyq-otra-usar').classList.toggle('apagado', !clave);
            document.getElementById('pyq-otra-nota').textContent = clave ? `${formacionPorClave(clave).texto}: ${lugaresDe({ formacion: clave }).length} jugadores, con el arquero.` : error || NOTA_OTRA;
            return;
        }
        if (t.id === 'pyq-nombre') cambiarEdicion(ed0.id, (ed) => (ed.nombre = t.value));
        else if (t.id === 'pyq-titulo') cambiarEdicion(ed0.id, (ed) => (ed.titulo = t.value));
        else if (t.dataset.nombre) {
            const [k, lado] = t.dataset.nombre.split(':');
            cambiarEdicion(ed0.id, (ed) => (jugadoresDe(ed, k)[lado].nombre = t.value));
            const ed = edicionDe(ed0.id);
            const { hechos, total } = cuenta(ed);
            const cont = app.querySelector('.barra-fila .contador b');
            if (cont) cont.textContent = `${hechos}/${total}`;
            for (const a of app.querySelectorAll('.barra-fila .boton')) a.classList.toggle('apagado', hechos !== total);
        } else if (t.dataset.equipo !== undefined) cambiarEdicion(ed0.id, (ed) => (ed.equipos[t.dataset.equipo][t.dataset.campo] = t.value));
        else if (t.dataset.color !== undefined) {
            cambiarEdicion(ed0.id, (ed) => (ed.equipos[t.dataset.color].color = t.value));
            t.closest('.pyq-equipo')?.style.setProperty('--club', t.value);
            const letra = t.closest('.pyq-equipo')?.querySelector('[data-letra]');
            if (letra) letra.value = letraDe(edicionDe(ed0.id).equipos[t.dataset.color]).toLowerCase();
        } else if (t.dataset.letra !== undefined) cambiarEdicion(ed0.id, (ed) => (ed.equipos[t.dataset.letra].letra = t.value));
        else return;
        vistaLuego();
    };
    app.onchange = (e) => {
        const t = e.target;
        if (t.dataset.bandera !== undefined) {
            const k = t.dataset.bandera;
            cambiarEdicion(ed0.id, (ed) => {
                if (t.value) ed.equipos[k].bandera = t.value;
                else delete ed.equipos[k].bandera;
                if (t.value && !ed.equipos[k].nombre.trim()) ed.equipos[k].nombre = t.value.toUpperCase();
            });
            return t.value ? colorDeImagen(k, encodeURI(`banderas/${t.value}.webp`)) : pintar();
        }
        if (t.dataset.escudo !== undefined) {
            const k = t.dataset.escudo;
            cambiarEdicion(ed0.id, (ed) => {
                if (t.value) ed.equipos[k].escudo = t.value;
                else delete ed.equipos[k].escudo;
                if (t.value && !ed.equipos[k].nombre.trim()) ed.equipos[k].nombre = t.value.split('/').slice(1).join('/');
            });
            return t.value ? colorDeImagen(k, encodeURI(`escudos-pf/${t.value}.webp`)) : pintar();
        }
        if (t.dataset.color !== undefined || t.dataset.letra !== undefined) pintar();
    };
}

// ---------- La foto de un jugador ----------
// Se guarda como siempre, en su círculo (`clave`), y al lado con qué encuadre salió (`ajuste`: { w, h, A, A0, luz } y,
// si es de la biblioteca, `taller`: de quién). La subida queda además entera, en `entera:<clave>`, para poder ajustarla
// otra vez. Las de antes del 22/12/2026 solo tienen el círculo: se ajustan a partir de él (`recortada`).
let buscarFoto = '';
async function fotoParaAjustar(clave) {
    const g = (await fotosQueEmpiezan(clave)).find((f) => f.clave === clave);
    if (!g) return null;
    const ya = g.ajuste ?? null;
    const deTaller = ya?.taller ? await ajustableDelTaller(ya.taller, ya) : null;
    if (deTaller) return { f: deTaller, taller: ya.taller };
    const entera = ya && !ya.taller ? await fotoComoImagen(claveEntera(clave)) : null;
    if (entera) return { f: await ajustableDe(entera, ya), recortada: ya.recortada };
    const circulo = await fotoComoImagen(clave);
    return { f: await ajustableDe(circulo), entera: circulo, recortada: true }; // al ajustarla se guarda como entera
}
// Va primero el círculo: la pantalla que sigue ya lo lee cambiado.
function guardarAjustada(clave, { f, taller, entera, recortada }) {
    const ajuste = { w: f.w, h: f.h, A: f.A, A0: f.A0, luz: f.luz, ...(taller ? { taller } : {}), ...(recortada ? { recortada } : {}) };
    const circulo = guardarFoto(clave, circuloAjustado(f), { fecha: Date.now(), ajuste });
    const otra = entera ? guardarFoto(claveEntera(clave), entera, { fecha: Date.now() }) : taller ? borrarFoto(claveEntera(clave)) : null;
    return Promise.all([circulo, otra?.catch(() => {})]); // sin lugar para la entera, queda el círculo
}
export function pantallaFoto(app, ed, k, lado) {
    const deEquipo = esInsignia(k); // la foto de la insignia del equipo: sin nombre ni placa, sola en su círculo
    const cual = lado === 'a' ? 0 : 1;
    const e = ed.equipos[cual];
    const clave = claveFoto(ed.id, k, lado);
    const volver = `#/${M.id}/${ed.id}`;
    const toque = matchMedia('(pointer: coarse)').matches;
    const biblioteca = jugadoresDelTaller().sort((a, b) => sinTildes(a.nombre).localeCompare(sinTildes(b.nombre)));
    const pasa = (j) => !buscarFoto || sinTildes(j.nombre).includes(sinTildes(buscarFoto));
    app.innerHTML = `
<section class="pagina formacion-pagina pyq-pagina-foto sumar-ancha">
  <div class="arriba"><a class="volver" href="${volver}">${flecha} ${esc(ed.nombre)}</a><p class="paso" style="margin:0">${M.rotulo}</p></div>
  <h1 class="titulo">${deEquipo ? 'La foto del equipo' : esc(rotuloDe(ed, k))}</h1>
  <p class="bajada">${esc(nombreEquipo(e, cual))}${e.anio.trim() ? ` ${esc(e.anio.trim())}` : ''}</p>
  <div class="pyq-foto-arriba pyq-ajuste">
    <div class="foto-ajuste" id="pyq-ajuste"></div>
    <div class="pyq-foto-datos">
      ${deEquipo ? '<p class="cat-bloque-nota">Va en el cartel de arriba y en el círculo chico de cada jugador, donde iría la bandera o el escudo.</p>' : `<label class="cat-campo"><span>Nombre en la placa</span><input type="text" id="pyq-foto-nombre" value="${esc(jugadoresDe(ed, k)[lado].nombre)}" maxlength="30"></label>`}
      <div class="pyq-foto-botones"><label class="boton gris pyq-subir"><span id="pyq-subir-texto">Subir foto</span><input type="file" accept="image/*" id="pyq-subir" hidden></label><button class="boton gris" data-sacar hidden>Sacar la foto</button></div>
      <p class="cat-bloque-nota" id="pyq-foto-estado" aria-live="polite"></p>
      <a class="boton" href="${volver}" id="pyq-foto-listo">Listo</a>
    </div>
  </div>
  <h2 class="rotulo">De la biblioteca del taller de gráficas</h2>
  ${biblioteca.length ? `<input type="search" class="pyq-buscar" id="pyq-buscar" placeholder="Buscar un jugador" value="${esc(buscarFoto)}">
  <div class="taller-grilla pyq-grilla">${biblioteca.map((j) => `<button type="button" class="taller-mini" data-taller="${esc(j.id)}"${pasa(j) ? '' : ' hidden'}><canvas aria-hidden="true"></canvas><span>${esc(j.nombre)}</span></button>`).join('')}</div>`
        : '<p class="cat-bloque-nota">La biblioteca está vacía. Las fotos que subas al <a href="#/taller">taller de gráficas</a> aparecen acá, con el encuadre que les hayas dado.</p>'}
</section>`;
    for (const b of app.querySelectorAll('[data-taller]')) pintarMiniDelTaller(b.querySelector('canvas'), b.dataset.taller);
    const decir = (t, mal = false) => {
        const p = document.getElementById('pyq-foto-estado');
        if (p) {
            p.textContent = t;
            p.classList.toggle('error', mal);
        }
    };
    // El ajuste, sobre la ficha tal como sale en el video: con su aro, su insignia y la placa, que tapa la parte de abajo.
    const eq = equipoDeRonda(e, cual);
    const p = deEquipo || esSuplente(k) ? null : fichasDe({ formacion: ed.formacion, conDT: true }).at(k === 'dt' ? -1 : k);
    const letra = p ? p.tam / p.r : 0.38;
    const nombre = () => document.getElementById('pyq-foto-nombre')?.value ?? '';
    let actual = null; // { f, taller?, entera?, recortada? }
    let espera = 0;
    const guardarYa = () => {
        clearTimeout(espera);
        if (!espera || !actual) return null;
        espera = 0;
        const x = actual;
        const pedido = guardarAjustada(clave, x).catch(() => decir('No se pudo guardar el cambio: el celular no tiene lugar.', true));
        actual = { ...x, entera: null };
        return pedido;
    };
    ponerGuardarFotoYa(guardarYa);
    const ajuste = montarAjuste(document.getElementById('pyq-ajuste'), {
        marco: deEquipo ? { ancho: 2.5, alto: 2.5, x: 1.25, y: 1.25 } : { ancho: 3.1, alto: 2.5, x: 1.55, y: 1.2 },
        // La del equipo, como sale en el cartel: en su círculo, con el borde blanco.
        dibujar: deEquipo ? (c, x, y, r, foto) => {
            c.save();
            c.beginPath();
            c.arc(x, y, r * 1.06, 0, Math.PI * 2);
            c.fillStyle = '#FFFFFF';
            c.fill();
            c.beginPath();
            c.arc(x, y, r, 0, Math.PI * 2);
            c.clip();
            if (foto) c.drawImage(foto, x - r, y - r, 2 * r, 2 * r);
            else {
                c.fillStyle = e.color;
                c.fillRect(x - r, y - r, 2 * r, 2 * r);
            }
            c.restore();
        } : (c, x, y, r, foto) => PIEZAS.ficha(c, x, y, r, { nombre: nombre() }, eq, { tam: letra * r, py: y + r * 0.86, foto, dt: k === 'dt', sup: esSuplente(k), tope: r * 2.5 }),
        alCambiar: () => {
            clearTimeout(espera);
            espera = setTimeout(guardarYa, 400);
        }
    });
    prepararPanYQueso({ equipos: [eq] }).then(ajuste.pintar);
    // Si la insignia del equipo es una foto, el círculo chico de la ficha la muestra también acá.
    if (e.foto && !deEquipo) fotosQueEmpiezan(claveInsignia(ed.id, cual)).then(([f]) => {
        if (!f?.foto || !document.getElementById('pyq-ajuste')) return;
        eq.img = f.foto;
        return prepararPanYQueso({ equipos: [eq] }).then(ajuste.pintar);
    }).catch(() => {});
    const mostrar = (x) => {
        if (!document.getElementById('pyq-ajuste')) return;
        actual = x;
        ajuste.poner(x?.f ?? null);
        app.querySelector('[data-sacar]').hidden = !x;
        document.getElementById('pyq-subir-texto').textContent = x ? 'Subir otra' : 'Subir foto';
        decir(!x ? 'Subí una foto o elegila de la biblioteca. La subida se acomoda sola y después la ajustás acá.'
            : `${toque ? 'Movela con un dedo; con dos, agrandala o girala.' : 'Arrastrala para moverla; con − + cambia el tamaño y con ↺ ↻ la girás.'} Se guarda sola.${x.recortada ? ' Esta quedó recortada de antes: primero agrandala y después movela. Para verla entera, subila de nuevo.' : ''}${x.taller ? ' La del taller no cambia.' : ''}`);
    };
    mostrar(null);
    fotoParaAjustar(clave).then((x) => x && !actual && mostrar(x)).catch(() => decir('No se pudo abrir la foto. Subila de nuevo.', true));
    const ponerNombre = (n) => {
        const campo = document.getElementById('pyq-foto-nombre');
        if (campo && !campo.value.trim() && n) {
            campo.value = n.toUpperCase();
            cambiarEdicion(ed.id, (x) => (jugadoresDe(x, k)[lado].nombre = campo.value));
        }
    };
    // Una nueva: la guarda y devuelve lo que se muestra, o null si no se pudo.
    const usar = async (pedido) => {
        decir('Preparando la foto…');
        clearTimeout(espera);
        espera = 0;
        try {
            const x = await pedido;
            if (!x?.f) throw new Error();
            await guardarAjustada(clave, x);
            return { ...x, entera: null };
        } catch {
            decir('No se pudo usar esta foto. Probá con otra.', true);
            return null;
        }
    };
    app.onclick = async (ev) => {
        const t = ev.target.closest('[data-taller]');
        if (t) {
            // De la biblioteca ya viene ajustada: vuelve a la edición. Para tocarla, se entra otra vez a su foto.
            const id = t.dataset.taller;
            if (!(await usar(ajustableDelTaller(id).then((f) => ({ f, taller: id }))))) return;
            ponerNombre(biblioteca.find((x) => x.id === id)?.nombre);
            location.hash = volver;
            return;
        }
        if (ev.target.closest('[data-sacar]')) {
            clearTimeout(espera);
            espera = 0;
            await Promise.all([borrarFoto(clave), borrarFoto(claveEntera(clave))]);
            return mostrar(null);
        }
    };
    app.oninput = (ev) => {
        if (ev.target.id === 'pyq-foto-nombre') {
            cambiarEdicion(ed.id, (x) => (jugadoresDe(x, k)[lado].nombre = ev.target.value));
            ajuste.pintar();
        }
        if (ev.target.id === 'pyq-buscar') {
            buscarFoto = ev.target.value;
            for (const b of app.querySelectorAll('[data-taller]')) b.hidden = !pasa(biblioteca.find((j) => j.id === b.dataset.taller) ?? { nombre: '' });
        }
    };
    app.onchange = async (ev) => {
        const archivo = ev.target.id === 'pyq-subir' ? ev.target.files?.[0] : null;
        if (!archivo) return;
        ev.target.value = '';
        const x = await usar(ajustableDeArchivo(archivo).then((f) => ({ f, entera: f.blob })));
        if (x) mostrar(x);
    };
}
