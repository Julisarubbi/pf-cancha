// Los juegos de ediciones: el marco y los colores, de la edición y de cada jugador.
// Es una parte de js/falta.js, que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la base (js/falta-base.js) y de las
// partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { BANDERAS_H } from './banderas.js';
import { paletaDe, htmlTomarColores, prepararTomarColores, elegirColoresDe, coloresDeImagen } from './colores-de.js';
import { conMicrofono, prenderMicrofono } from './limpio.js';
import { guardarFoto, borrarFoto } from './rondas.js';
import { abrirRelojFijo, abrirAjusteComun, htmlFichas, fichaSonidos, fichaMicrofono, fichaReloj } from './ajustes.js';
import { archivoDeEdiciones, nombreDeArchivo, conOtroId, nombreDeCopia } from './falta-archivo.js';
import { aLaPapelera, recuperarItem, avisarBorrado, DIAS_EN_PAPELERA } from './papelera.js';
import { coloresFlecha, muestraCartel } from './pase-video.js';
import { coloresJuntos, muestraJuntos, coloresDeEscudo } from './juntos-video.js';
import { letraSobre, piezas as PZ, FORMAS_MARCO, FORMAS_VIEJAS, BASTONES_MIN, BASTONES_MAX, FRANJAS_MAX, marcoDe, tonosDe, opacidadDe, pintarMarco, pintarFondo } from './falta-video.js';
import { abrirCopiarEstilo, otrasEdiciones } from './falta-estilo.js';
import { motorDe, achicar, ediciones, edicionDe, guardarEdicion, nuevoId, listo, guardarEscudosSinSenal, claveFondo, claveBandera, banderaDe, claveFoto, claveFoto2, claveFondoAcerto, claveFondoJugador, imagenesDe, escuchar, nombreDe, srcDe, banderaDeJugador } from './falta-ediciones.js';
import { tonosCompletos, suyosDe, GRUPOS_SUYOS, esc, pipeta, HEX, M, referencias, leer, guardar, CLAVE, CLAVE_RELOJ, RELOJES, notaEn, entregar, abrirPipeta, moverOpacidad, flecha, controlOpacidad, imagenChica, htmlFondoAcerto, lienzoFondo, htmlEncuadre, pantalla } from './falta-base.js';
import { cartelAviso, cartelPregunta } from './cartel.js';

// ---------- El marco y los colores de un jugador (PF, 22/12/2026) ----------
// «Si yo quiero hacer cada color personalizado, para cada una de las gráficas, tendría que poder cambiarlo acá»: en el
// jugador están los mismos controles que en la edición (htmlMarcoColores) y lo que se toca queda solo en él. Va por
// grupo (el marco, la placa del nombre y el cartel del monto): al tocar un color, los otros de su grupo quedan como se
// ven; los grupos que no se tocaron siguen a la edición, aunque después cambie. En j.estilo: `mano`, los grupos que son
// suyos, y `tonos` y `marco` completos (así una versión anterior de la app también lo dibuja). Lo copiado entero de otra
// edición (sin `mano`) son los tres.
const grupoDe = (k) => (k.startsWith('marco') ? 'marco' : k.startsWith('flecha') ? 'flecha' : 'placa');
// La edición como se ve en ese jugador. Los colores van todos sueltos, también los que en la edición salen de otro (el
// segundo y el tercero del marco, los de la flecha): así, al cambiar uno, los demás no se mueven.
export function edicionDeJugador(ed, j) {
    if (!j?.estilo) return ed;
    const suyos = suyosDe(j);
    const sueltos = (x) => {
        const t = tonosCompletos(x);
        return { ...t, marco2: t.marco2 ?? t.placa, marco3: t.marco3 ?? t.sombra, ...(motorDe(ed).id === 'pase' ? coloresFlecha({ tonos: t }) : {}) };
    };
    const de = sueltos(ed), su = sueltos({ ...ed, tonos: j.estilo.tonos });
    const tonos = {};
    for (const k of new Set([...Object.keys(de), ...Object.keys(su)])) {
        const v = (suyos.includes(grupoDe(k)) ? su : de)[k];
        if (v !== undefined) tonos[k] = v;
    }
    return { ...ed, tonos, marco: (suyos.includes('marco') ? j.estilo.marco : ed.marco) ?? null };
}
// Cambia colores (`tonos`) o la forma del marco (`marco`) solo en ese jugador.
export function ponerSuyo(ed, j, { tonos = {}, marco = null }) {
    const v = edicionDeJugador(ed, { ...j, estilo: j.estilo ?? { mano: [] } });
    const suyos = new Set([...suyosDe(j), ...Object.keys(tonos).map(grupoDe), ...(marco ? ['marco'] : [])]);
    j.estilo = { tonos: { ...v.tonos, ...tonos }, marco: marco ? { ...v.marco, ...marco } : v.marco, mano: GRUPOS_SUYOS.filter((g) => suyos.has(g)) };
}
// Ese grupo vuelve a ser el de la edición.
export function soltarSuyo(j, grupo) {
    const quedan = suyosDe(j).filter((g) => g !== grupo);
    if (quedan.length) j.estilo = { tonos: j.estilo.tonos ?? null, marco: j.estilo.marco ?? null, mano: quedan };
    else delete j.estilo;
}

// Los colores en grupos (PF, 20/12/2026: «que te aparezcan bien diferenciados y que te muestre cómo quedaría»): el
// marco, la placa del nombre y, en la transferencia, el cartel del monto; la placa y el cartel con su muestra, que se
// redibuja mientras se mueve el color (pintarMuestras). Los inputs son los de siempre (data-lugar). El último dato, el
// grupo de cada jugador (ver GRUPOS_SUYOS).
const GRUPOS_COLORES = [
    ['Marco', (k) => k.startsWith('marco'), null, 'marco'],
    ['Placa del nombre', (k) => k === 'placa' || k === 'sombra' || k === 'placaLetra', 'placa', 'placa'],
    ['Cartel del monto', (k) => k.startsWith('flecha'), 'flecha', 'flecha']
];
// En ¿Dónde jugaron juntos? (sin marco): las figuritas, la placa, el escudo del «?» y el ¡ACERTÓ!, cada uno con su muestra.
// «Al acertar» (PF, 20/12/2026): de entrada, los colores del club de cada pareja (se eligen en cada pareja: salen del
// escudo); o los mismos para todas, elegidos acá.
const GRUPOS_JUNTOS = [
    ['Figuritas al entrar', (k) => k === 'borde', 'figurita'],
    ['Placa del nombre', (k) => k === 'placa' || k === 'sombra' || k === 'placaLetra', 'placa'],
    ['Escudo «?»', (k) => k.startsWith('incognita'), 'escudo'],
    ['Al acertar', (k) => k === 'bordeSi' || k.startsWith('acerto'), 'alAcertar']
];
const ALTO_MUESTRA = { placa: 110, flecha: 170, figurita: 200, escudo: 150, alAcertar: 180 };
const ROTULO_EN_GRUPO = { placa: 'Placa', sombra: 'Sombra', placaLetra: 'Letra', flecha: 'Cartel', flechaSombra: 'Sombra', flechaLetra: 'Letra', borde: 'Borde', bordeSi: 'Borde', incognita: 'Fondo', incognitaBorde: 'Borde y «?»', acerto: '¡ACERTÓ!', acertoLetra: 'Letra' };
// El nombre del color marcado, con su grupo: «Cartel del monto» o «Cartel del monto, letra».
function nombreLugar(ed, a) {
    const grupo = (motorDe(ed).id === 'juntos' ? GRUPOS_JUNTOS : GRUPOS_COLORES).find(([, es]) => es(a))?.[0] ?? '';
    const suyo = grupo === 'Marco' ? pantalla.lugaresDe(ed).find(([k]) => k === a)?.[1] : ROTULO_EN_GRUPO[a];
    return !suyo || suyo === 'Color' || a === 'placa' || a === 'flecha' ? grupo : `${grupo}, ${suyo.toLowerCase()}`;
}
// `suyos`, en un jugador: los grupos que son suyos, con «Como la edición» para que dejen de serlo. `forma`: los controles
// de la forma del marco, que van en su grupo.
function gruposDeColores(ed, t, m, { suyos = null, forma = '' } = {}) {
    const juntos = motorDe(ed).id === 'juntos';
    const valor = (k) => (t[k] ?? (k === 'placaLetra' ? letraSobre(t.placa) : undefined) ?? (juntos ? coloresJuntos({ tonos: t, marco: ed.marco }, {})[k] : undefined) ?? coloresFlecha({ tonos: t })[k] ?? (k === 'marco2' ? m.colores[1] : m.colores[2])).toLowerCase();
    const lugares = pantalla.lugaresDe(ed);
    // Cada color, con los de la bandera o el escudo elegido al lado, para tocar.
    const campo = (k, rotulo) => {
        const v = valor(k);
        const paleta = pipeta.ref ? `<span class="colores-paleta">${paletaDe(pipeta.ref.colores).map((h) => `<button type="button" class="${h === v.toUpperCase() ? 'activo' : ''}" style="background:${h}" data-tomar-color="${k}" data-color="${h}" aria-label="${esc(rotulo)}: ${h}"></button>`).join('')}</span>` : '';
        return `<span class="falta-campo"><label data-label-lugar="${k}"${pipeta.ref && pipeta.a === k ? ' class="apuntado"' : ''}><input type="color" data-lugar="${k}" value="${v}"${k === 'placaLetra' && !t.placaLetra ? ' data-sola' : ''}> ${esc(rotulo)}</label>${paleta}</span>`;
    };
    return `<div class="falta-grupos${pipeta.ref ? ' con-ref' : ''}">${(juntos ? GRUPOS_JUNTOS : GRUPOS_COLORES).map(([titulo, es, muestra, grupo]) => {
        const susLugares = lugares.filter(([k]) => es(k));
        if (muestra === 'alAcertar') {
            const club = t.alAcertar === 'club';
            const modo = `<span class="falta-formas" role="radiogroup" aria-label="Al acertar">${[['club', 'Del club de cada pareja'], ['todas', 'Los mismos para todas']].map(([k, r]) => `<button class="chip${(club ? 'club' : 'todas') === k ? ' activo' : ''}" role="radio" aria-checked="${(club ? 'club' : 'todas') === k}" data-al-acertar="${k}">${r}</button>`).join('')}</span>`;
            const parejas = (ed.jugadores ?? []).filter((j) => j.esc?.length);
            const muestras = club ? (parejas.length ? `<span class="juntos-acertos">${parejas.map((j) => `<span class="juntos-acerto" data-pareja="${esc(j.id)}" style="background:${HEX.test(j.color ?? '') ? j.color : '#2b2b2b'};color:${HEX.test(j.color2 ?? '') ? j.color2 : '#ffffff'}">¡ACERTÓ! <small>${esc(j.esc[0].club)}</small></span>`).join('')}</span>` : '<small class="falta-grupo-nota">Cuando sumes parejas, acá vas a ver el ¡ACERTÓ! de cada una.</small>') : '';
            const etiquetas = club ? '' : susLugares.map(([k, rotulo]) => campo(k, k === 'bordeSi' && !t.bordeSi ? 'Borde (del club)' : ROTULO_EN_GRUPO[k] ?? rotulo)).join('');
            return `<span class="falta-grupo"><b class="falta-grupo-titulo">Al acertar</b>${modo}${club ? `<small class="falta-grupo-nota">Cada pareja usa los colores de su club: el primero en el borde y en el ¡ACERTÓ!, el segundo en la letra. Salen del escudo y se cambian en cada pareja.</small>${muestras}` : `<canvas class="falta-muestra" data-muestra="alAcertar" width="560" height="${ALTO_MUESTRA.alAcertar}" aria-label="Cómo queda al acertar"></canvas><span class="falta-grupo-colores">${etiquetas}</span>`}</span>`;
        }
        if (!susLugares.length) return '';
        const etiquetas = susLugares.map(([k, rotulo]) => campo(k, k === 'bordeSi' && !t.bordeSi ? 'Al acertar (del club)' : ROTULO_EN_GRUPO[k] ?? rotulo)).join('');
        const volver = suyos?.includes(grupo) ? `<button type="button" class="ronda-texto" data-como-edicion="${grupo}">Como la edición</button>` : '';
        const cabeza = `<span class="falta-grupo-cabeza"><b class="falta-grupo-titulo">${titulo}</b>${volver}</span>`;
        if (grupo === 'marco') return `<div class="falta-grupo falta-grupo-marco${volver ? ' suyo' : ''}">${cabeza}<div class="falta-marco-fila"><canvas id="falta-marco-vista" width="384" height="216" aria-label="Cómo queda el marco"></canvas><div class="falta-marco-datos">${forma}<span class="falta-grupo-colores">${etiquetas}</span></div></div></div>`;
        return `<span class="falta-grupo${volver ? ' suyo' : ''}">${cabeza}${muestra ? `<canvas class="falta-muestra" data-muestra="${muestra}" width="560" height="${ALTO_MUESTRA[muestra]}" aria-label="Cómo queda: ${titulo.toLowerCase()}"></canvas>` : ''}<span class="falta-grupo-colores">${etiquetas}</span></span>`;
    }).join('')}</div>`;
}
// Las muestras de la placa y del cartel, con los colores que están puestos en los inputs (así cambian mientras se
// elige), sobre un gris claro como el del tablero sin fondo.
const juntosAbierto = () => M.id === 'juntos';
async function pintarMuestras() {
    const lienzos = [...document.querySelectorAll('canvas[data-muestra]')];
    if (!lienzos.length) return;
    try {
        await document.fonts.load('30px Anton');
    } catch {
        /* sin la letra, con la de reemplazo */
    }
    const color = (k) => document.querySelector(`input[data-lugar="${k}"]`)?.value?.toUpperCase();
    // La letra de la placa que no se eligió es la que se lee sola: cambia con la placa mientras se elige.
    const sola = document.querySelector('input[data-lugar="placaLetra"][data-sola]');
    if (sola) sola.value = letraSobre(color('placa') ?? '#75AADB').toLowerCase();
    for (const lienzo of lienzos) {
        const c = lienzo.getContext('2d');
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.fillStyle = '#DCDCDC';
        c.fillRect(0, 0, lienzo.width, lienzo.height);
        const cual = lienzo.dataset.muestra;
        if (juntosAbierto()) {
            const placa = color('placa') ?? '#75AADB';
            const col = { borde: color('borde'), bordeSi: color('bordeSi') ?? color('borde'), incognita: color('incognita'), incognitaBorde: color('incognitaBorde'), acerto: color('acerto'), acertoLetra: color('acertoLetra'), placa, placaTxt: color('placaLetra') ?? letraSobre(placa), placaSombra: color('sombra') ?? '#FFFFFF' };
            const k = { figurita: 0.3, placa: 1.2, escudo: 0.52, alAcertar: 0.5 }[cual];
            c.setTransform(k, 0, 0, k, lienzo.width / 2, lienzo.height / 2 + (cual === 'figurita' ? -6 : 0));
            muestraJuntos(c, cual, col);
            continue;
        }
        if (cual === 'placa') {
            const bg = color('placa') ?? '#75AADB', sombra = color('sombra') ?? '#FFFFFF';
            c.setTransform(1.35, 0, 0, 1.35, lienzo.width / 2, lienzo.height / 2);
            PZ.inclinado(c, 5, 5, 340, 44, sombra);
            PZ.inclinado(c, 0, 0, 340, 44, bg);
            PZ.textoCentrado(c, 'NOMBRE Y APELLIDO', 0, 0, '28px Anton, Impact, sans-serif', color('placaLetra') ?? letraSobre(bg), 1);
        } else {
            c.setTransform(1.3, 0, 0, 1.3, 0, lienzo.height / 2);
            muestraCartel(c, lienzo.width / 2 / 1.3, 0, { flecha: color('flecha') ?? '#0B0B0B', flechaSombra: color('flechaSombra') ?? '#FFFFFF', flechaLetra: color('flechaLetra') ?? '#FFFFFF' });
        }
    }
}

// ---------- El bloque del marco y los colores, para la edición y para cada jugador ----------
// De dónde tomar los colores (una bandera o un club) y los colores en grupos: el marco, con su forma y su vista chica, la
// placa del nombre y el cartel del monto. `v`: la edición (en un jugador, edicionDeJugador). `suyos`: en un jugador, los
// grupos que son suyos. `subida`: si hay una bandera subida. `rapidos`: los clubes del jugador, [{ nombre, src }].
export function htmlMarcoColores(v, { suyos = null, subida = false, rapidos = [] } = {}) {
    const t = tonosCompletos(v), m = marcoDe(v);
    const forma = M.pareja ? '' : `<div class="falta-formas" role="radiogroup" aria-label="Forma del marco">${[...FORMAS_VIEJAS.filter(([k]) => k === m.forma), ...FORMAS_MARCO].map(([k, rotulo]) => `<button class="chip${m.forma === k ? ' activo' : ''}" role="radio" aria-checked="${m.forma === k}" data-forma="${k}">${rotulo}</button>`).join('')}</div>
      ${m.forma === 'bandera' ? `<div class="falta-marco-opciones"><select id="falta-bandera-pais" class="falta-bandera-pais" aria-label="La bandera del marco"><option value="">${subida ? 'La que subiste' : 'Elegí el país…'}</option>${BANDERAS_H.map((n) => `<option${n === v.marco?.pais ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select><label class="boton gris falta-subir">${subida ? 'Subir otra' : '+ Subir una'}<input id="falta-bandera-archivo" type="file" accept="image/*" hidden></label></div>` : ''}
      ${['franjas', 'bastones', 'banda'].includes(m.forma) ? `<div class="falta-marco-opciones"><button class="chip${m.tres ? ' activo' : ''}" data-marco-tres aria-pressed="${m.tres}">${m.tres ? '✓ ' : ''}Con un tercer color</button>${m.forma === 'bastones' ? `<label class="falta-opacidad"><span>Bastones: <b>${m.cantidad}</b></span><input id="falta-bastones" data-cuantos="cantidad" type="range" min="${BASTONES_MIN}" max="${BASTONES_MAX}" step="1" value="${m.cantidad}"></label>` : ''}${m.forma === 'franjas' ? `<label class="falta-opacidad"><span>Franjas: <b>${m.franjas}</b></span><input id="falta-franjas" data-cuantos="franjas" type="range" min="2" max="${FRANJAS_MAX}" step="1" value="${m.franjas}"></label>` : ''}</div>` : ''}`;
    const lugares = pantalla.lugaresDe(v).map(([k]) => k);
    if (!lugares.includes(pipeta.a)) pipeta.a = lugares[0];
    return `${htmlTomarColores(pipeta.ref, { a: nombreLugar(v, pipeta.a), rapidos })}
      <div class="cat-tonos-fila falta-tonos">${gruposDeColores(v, t, m, { suyos, forma })}${M.pareja && t.bordeSi ? '<button class="ronda-texto" data-borde-club>Borde al acertar: el del club</button>' : ''}</div>`;
}
// Lo que se toca en ese bloque. `de` dice de quién son los colores: ver() da la edición (en un jugador, con lo suyo
// encima), poner({ tonos, marco }) guarda lo que cambió, vivo({ tonos, marco }) lo muestra sin guardarlo (mientras se
// mueve un color o una barra), `clave` es la de la bandera que se sube, `rapidos` sus clubes y pintar() redibuja la
// pantalla (`hash`, para no tocar otra si se fue).
export function prepararColores(de) {
    pintarMuestras();
    prepararTomarColores(pipeta.ref, (hex) => {
        const lugares = pantalla.lugaresDe(de.ver()).map(([k]) => k), a = pipeta.a;
        pipeta.a = lugares[(lugares.indexOf(a) + 1) % lugares.length]; // la marca pasa al siguiente
        de.poner({ tonos: tonosAlTomar(de.ver(), a, hex) });
        de.pintar();
    });
}
// Lo que cambia al tomar un color de la imagen: el campo y, si la placa, el cartel (o, en ¿Dónde jugaron juntos?, el
// ¡ACERTÓ! o el escudo con «?») iban a quedar con la letra de su mismo color, también el otro: se cambian entre ellos,
// como en «Mano a mano».
const PARES = { flecha: 'flechaLetra', flechaLetra: 'flecha', placa: 'placaLetra', placaLetra: 'placa', acerto: 'acertoLetra', acertoLetra: 'acerto', incognita: 'incognitaBorde', incognitaBorde: 'incognita' };
function tonosAlTomar(v, k, hex) {
    const elegidos = tonosCompletos(v), otro = PARES[k];
    // Con los que no se eligieron, como se ven.
    const t = { ...(motorDe(v).id === 'juntos' ? Object.fromEntries(['acerto', 'acertoLetra', 'incognita', 'incognitaBorde'].map((q) => [q, coloresJuntos({ tonos: elegidos, marco: v.marco }, {})[q]])) : {}), ...elegidos, ...(motorDe(v).id === 'pase' ? coloresFlecha({ tonos: elegidos }) : {}) };
    const sola = letraSobre(t.placa); // la letra de la placa, si no se eligió
    if (!otro || (t[otro] ?? hex) !== hex || (k === 'placa' && !t.placaLetra)) return { [k]: hex };
    const antes = t[k] ?? (k === 'placaLetra' ? sola : null);
    return antes && antes !== hex ? { [k]: hex, [otro]: antes } : { [k]: hex };
}
// Al pasar a franjas, bastones o banda, si el segundo color es el mismo que el primero (de entrada, la placa y el marco son
// del mismo celeste) no se vería ninguna diferencia: arranca con el de la sombra o, si también es igual, blanco o negro.
function segundoColor(v, forma) {
    const [uno, dos] = marcoDe({ ...v, marco: { ...v.marco, forma } }).colores;
    if (!dos || dos !== uno) return {};
    const { sombra } = tonosDe(v);
    return { tonos: { marco2: sombra !== uno ? sombra : letraSobre(uno) === '#FFFFFF' ? '#FFFFFF' : '#0B0B0B' } };
}
function tomarDe(ref, de) {
    if (location.hash !== de.hash || !ref.colores.length) return;
    pipeta.ref = ref;
    referencias.set(de.hash, ref);
    de.pintar();
}
export function tocarColores(app, e, de) {
    const b = e.target.closest('[data-forma], [data-marco-tres], [data-tomar-de], [data-tomar-rapido], [data-tomar-color], [data-sin-tomar]');
    if (!b) return false;
    const d = b.dataset;
    if (d.tomarDe) {
        elegirColoresDe(app, { titulo: 'Tomar los colores', que: d.tomarDe, elegir: (ref) => tomarDe(ref, de) });
        return true;
    }
    if (d.tomarRapido !== undefined) {
        const x = de.rapidos?.()[Number(d.tomarRapido)];
        if (x) coloresDeImagen(x.src).then((colores) => tomarDe({ ...x, colores }, de));
        return true;
    }
    if (d.sinTomar !== undefined) {
        pipeta.ref = null;
        referencias.delete(de.hash);
    } else if (d.forma) de.poner({ marco: { forma: d.forma }, ...segundoColor(de.ver(), d.forma) });
    else if (d.marcoTres !== undefined) de.poner({ marco: { tres: !marcoDe(de.ver()).tres } });
    else {
        pipeta.a = d.tomarColor;
        de.poner({ tonos: tonosAlTomar(de.ver(), d.tomarColor, d.color) });
    }
    de.pintar();
    return true;
}
// Los cambios de los campos: devuelve una promesa si era de este bloque; si no, null.
export function cambiarColores(e, de) {
    const t = e.target, lugar = t.dataset?.lugar, cuantos = t.dataset?.cuantos; // cuantos: «cantidad» (bastones) o «franjas»
    if (t.id === 'falta-bandera-archivo') return (async () => {
        const archivo = t.files?.[0];
        t.value = '';
        if (!archivo) return;
        try {
            const foto = await achicar(archivo, { lado: 1920, jpeg: true });
            await guardarFoto(de.clave, foto, { fecha: Date.now() });
            de.imgs.set(de.clave, foto);
            de.poner({ marco: { pais: '' } }); // la subida le gana al país
        } catch (err) {
            cartelAviso(err.message || 'No se pudo subir esa imagen.');
        }
        de.pintar();
    })();
    if (t.id === 'falta-bandera-pais') de.poner({ marco: { pais: t.value } });
    else if (lugar && t.type === 'color') de.poner({ tonos: { [lugar]: t.value.toUpperCase() } });
    else if (cuantos) de.poner({ marco: { [cuantos]: Number(t.value) } });
    else return null;
    de.pintar();
    return Promise.resolve();
}
// Mientras se elige un color o se mueve la barra de las franjas, las muestras cambian en vivo (se guarda al soltar).
export function moverColores(e, de) {
    const t = e.target, lugar = t.dataset?.lugar, cuantos = t.dataset?.cuantos;
    if (lugar && t.type === 'color') {
        delete t.dataset.sola; // la letra que se está eligiendo ya no es la que se lee sola
        pintarMuestras();
        de.vivo({ tonos: { [lugar]: t.value.toUpperCase() } });
    } else if (cuantos) {
        t.previousElementSibling.querySelector('b').textContent = Number(t.value);
        de.vivo({ marco: { [cuantos]: Number(t.value) } });
    } else return false;
    return true;
}
// Con una bandera o un escudo a la vista, el color que se toca queda marcado: ahí va el que se toma de la imagen.
export function marcarLugar(e, de) {
    const lugar = e.target.dataset?.lugar ?? e.target.closest?.('label[data-label-lugar]')?.dataset.labelLugar;
    if (!lugar || !pipeta.ref) return;
    pipeta.a = lugar;
    for (const l of document.querySelectorAll('.falta-tonos label')) l.classList.toggle('apuntado', l.dataset.labelLugar === lugar);
    const cual = document.getElementById('colores-marcado');
    if (cual) cual.textContent = nombreLugar(de.ver(), lugar);
}

// ¿Dónde jugaron juntos?: una edición que no dice qué colores van al acertar (las de antes) los dice según lo que tiene.
function conAlAcertar(ed) {
    if (motorDe(ed).id !== 'juntos' || ['club', 'todas'].includes(ed.alAcertar)) return;
    ed.alAcertar = ['bordeSi', 'acerto', 'acertoLetra'].some((k) => HEX.test(ed.tonos?.[k] ?? '')) ? 'todas' : 'club';
    guardarEdicion(ed);
}
export async function faltaEdicion(app, id) {
    let ed = edicionDe(id);
    if (!ed) return (location.hash = M.ruta);
    if (!pantalla.enSuJuego(ed)) return;
    conAlAcertar(ed);
    // Los jugadores que quedaron vacíos (se entró a «Sumar jugador» y no se puso nada) se van.
    const vacios = (ed.jugadores ?? []).filter((j) => !j.nombre?.trim() && !j.esc?.length);
    if (vacios.length) {
        ed.jugadores = ed.jugadores.filter((j) => !vacios.includes(j));
        guardarEdicion(ed);
        for (const j of vacios) {
            borrarFoto(claveFoto(ed.id, j.id)).catch(() => {});
            borrarFoto(claveFoto2(ed.id, j.id)).catch(() => {});
            borrarFoto(claveFondoJugador(ed.id, j.id)).catch(() => {});
        }
    }
    const hash = location.hash;
    const imgs = await imagenesDe(ed.id);
    if (location.hash !== hash) return; // se fue mientras cargaba
    guardarEscudosSinSenal(ed);
    const pintar = () => {
        ed = edicionDe(id);
        if (!ed) return;
        conAlAcertar(ed); // (después de copiar el estilo de otra edición que no lo tenía escrito)
        const y = window.scrollY;
        pintarEdicion(app, ed, imgs, de);
        window.scrollTo(0, y);
    };
    abrirPipeta(hash, ed);
    const con = (x, { tonos, marco }) => ({ ...x, ...(tonos ? { tonos: { ...tonosCompletos(x), ...tonos } } : {}), ...(marco ? { marco: { ...x.marco, ...marco } } : {}) });
    const de = {
        hash,
        imgs,
        clave: claveBandera(id),
        ver: () => edicionDe(id),
        poner: (cambio) => {
            const x = edicionDe(id);
            if (x) guardarEdicion(con(x, cambio));
        },
        vivo: (cambio) => {
            const x = edicionDe(id);
            if (x) dibujarMarcoChico(con(x, cambio), imgs.get(claveFondo(id)), banderaDe(x, imgs));
        },
        pintar
    };
    pintarEdicion(app, ed, imgs, de);
    escuchar(app);

    app.onclick = async (e) => {
        ed = edicionDe(id);
        if (!ed) return;
        if (e.target.closest('[data-jugar]')) {
            if (!(ed.jugadores ?? []).some(listo)) return e.preventDefault();
            if (conMicrofono()) prenderMicrofono();
            return;
        }
        const ajuste = e.target.closest('[data-ajuste]')?.dataset.ajuste;
        if (ajuste === 'reloj') {
            return abrirRelojFijo(app, { relojes: RELOJES, actual: () => leer(CLAVE_RELOJ, 0), elegir: (v) => guardar(CLAVE_RELOJ, v), alCerrar: pintar });
        }
        if (ajuste) return abrirAjusteComun(app, ajuste, pintar);
        const mover = e.target.closest('[data-mover]');
        if (mover) {
            const [k, d] = mover.dataset.mover.split(':').map(Number);
            const js = ed.jugadores;
            if (k + d < 0 || k + d >= js.length) return;
            [js[k], js[k + d]] = [js[k + d], js[k]];
            guardarEdicion(ed);
            return pintar();
        }
        const sacar = e.target.closest('[data-sacar-jugador]');
        if (sacar) {
            const pos = Number(sacar.dataset.sacarJugador);
            const j = ed.jugadores[pos];
            if (!j || !(await cartelPregunta(`¿Sacar a ${j.nombre || 'este jugador'} de la edición? Va a la papelera con su foto, su fondo y sus equipos: lo podés recuperar durante ${DIAS_EN_PAPELERA} días.`))) return;
            ed.jugadores = ed.jugadores.filter((x) => x !== j);
            guardarEdicion(ed);
            const it = aLaPapelera({ tipo: 'falta-jugador', nombre: j.nombre || 'Sin nombre', edicion: ed.id, nombreEdicion: ed.nombre, pos, jugador: j });
            avisarBorrado(`Se sacó a ${j.nombre || 'este jugador'}`, async () => {
                const porque = await recuperarItem(it.id);
                if (!porque && location.hash === hash) pintar();
                return porque;
            });
            return pintar();
        }
        if (e.target.closest('[data-sacar-fondo-acerto]')) {
            await borrarFoto(claveFondoAcerto(ed.id)).catch(() => {});
            imgs.delete(claveFondoAcerto(ed.id));
            return pintar();
        }
        if (e.target.closest('[data-sacar-fondo]')) {
            await borrarFoto(claveFondo(ed.id)).catch(() => {});
            imgs.delete(claveFondo(ed.id));
            delete ed.encuadre;
            guardarEdicion(ed);
            return pintar();
        }
        if (e.target.closest('[data-compartir-edicion]')) {
            const decir = notaEn('falta-compartir-nota');
            try {
                return entregar(archivoDeEdiciones([{ ed, imgs }], nombreDeArchivo(ed.nombre)), decir, 1);
            } catch (err) {
                return decir(`No se pudo armar el archivo (${err?.message || err}). Mandale una captura de esto a Claude.`, true);
            }
        }
        if (e.target.closest('[data-duplicar-edicion]')) {
            const nueva = conOtroId(ed, nuevoId('e'));
            nueva.nombre = nombreDeCopia(ed.nombre, ediciones().map((x) => x.nombre));
            try {
                for (const [clave, foto] of imgs) await guardarFoto(clave.replace(`falta:${ed.id}:`, `falta:${nueva.id}:`), foto, { fecha: Date.now() });
                guardarEdicion(nueva);
            } catch {
                return cartelAviso('No se pudo duplicar: no hay lugar. Liberá espacio y probá de nuevo.');
            }
            return (location.hash = `${M.ruta}/${encodeURIComponent(nueva.id)}`);
        }
        if (e.target.closest('[data-copiar-estilo]')) return abrirCopiarEstilo(app, id, de);
        const alAcertar = e.target.closest('[data-al-acertar]')?.dataset.alAcertar;
        if (alAcertar) {
            ed.alAcertar = alAcertar;
            guardarEdicion(ed);
            return pintar();
        }
        if (tocarColores(app, e, de)) return;
        if (e.target.closest('[data-borde-club]')) {
            const t = tonosCompletos(ed);
            delete t.bordeSi;
            ed.tonos = t;
            guardarEdicion(ed);
            return pintar();
        }
        if (e.target.closest('[data-tonos-cero]')) {
            ed.tonos = null;
            ed.marco = null;
            guardarEdicion(ed);
            return pintar();
        }
        if (e.target.closest('[data-borrar-edicion]')) {
            if (!(await cartelPregunta(`¿Borrar la edición «${ed.nombre}»? Va a la papelera con su fondo, sus jugadores y sus fotos: la podés recuperar durante ${DIAS_EN_PAPELERA} días. Las rondas que ya jugaste quedan.`))) return;
            guardar(CLAVE, ediciones().filter((x) => x.id !== ed.id));
            const it = aLaPapelera({ tipo: 'falta-edicion', nombre: ed.nombre, edicion: ed });
            location.hash = M.ruta;
            avisarBorrado(`Se borró «${ed.nombre}»`, async () => {
                const porque = await recuperarItem(it.id);
                if (!porque) location.hash = `${M.ruta}/${encodeURIComponent(ed.id)}`;
                return porque;
            });
        }
    };
    app.onchange = async (e) => {
        ed = edicionDe(id);
        if (!ed) return;
        if (e.target.id === 'falta-nombre') {
            ed.nombre = e.target.value.trim() || ed.nombre;
            guardarEdicion(ed);
            return pintar();
        }
        if (e.target.id === 'falta-fondo-archivo') {
            const archivo = e.target.files?.[0];
            e.target.value = '';
            if (!archivo) return;
            try {
                const foto = await achicar(archivo, { lado: 1920, jpeg: true });
                await guardarFoto(claveFondo(ed.id), foto, { fecha: Date.now() });
                imgs.set(claveFondo(ed.id), foto);
                delete ed.encuadre; // un fondo nuevo arranca como entra
                guardarEdicion(ed);
            } catch (err) {
                cartelAviso(err.message || 'No se pudo subir esa imagen.');
            }
            return pintar();
        }
        if (e.target.id === 'falta-fondo-acerto-archivo') {
            const archivo = e.target.files?.[0];
            e.target.value = '';
            if (!archivo) return;
            try {
                const foto = await achicar(archivo, { lado: 1920, jpeg: true });
                await guardarFoto(claveFondoAcerto(ed.id), foto, { fecha: Date.now() });
                imgs.set(claveFondoAcerto(ed.id), foto);
            } catch (err) {
                cartelAviso(err.message || 'No se pudo subir esa imagen.');
            }
            return pintar();
        }
        if (e.target.dataset?.opacidad === 'edicion') {
            ed.opacidad = Number(e.target.value);
            delete ed.aclarar;
            guardarEdicion(ed);
            return pintar();
        }
        return cambiarColores(e, de) ?? undefined;
    };
    // Mientras se mueve la opacidad, la miniatura del fondo cambia en vivo (se guarda al soltar).
    app.oninput = (e) => {
        if (e.target.dataset?.opacidad) moverOpacidad(e.target, imgs.get(claveFondo(id)));
        else moverColores(e, de);
    };
    app.onfocusin = app.onpointerdown = (e) => marcarLugar(e, de);
}

function pintarEdicion(app, ed, imgs, de) {
    const fondo = imgs.get(claveFondo(ed.id));
    const js = ed.jugadores ?? [];
    const listos = js.filter(listo).length;
    const filas = js.map((j, k) => {
        const foto = imgs.get(claveFoto(ed.id, j.id));
        const falta = j.esc?.[j.falta]?.club;
        const aviso = M.aviso(j);
        const sinFoto = M.pareja ? (!foto || !imgs.has(claveFoto2(ed.id, j.id)) ? ' · falta una foto' : '') : M.enLienzo && !foto ? ' · sin foto' : ''; // sin foto no hay silueta
        return `<div class="falta-jugador${aviso ? ' incompleto' : ''}">
  <span class="turno">${k + 1}</span>
  <span class="falta-cara">${foto ? `<img src="${foto}" alt="">` : ''}</span>
  <a class="datos" href="${M.ruta}/${encodeURIComponent(ed.id)}/jugador/${encodeURIComponent(j.id)}"><b>${esc(nombreDe(j) || 'Sin nombre')}</b><small>${aviso ? `<em>${esc(aviso)}</em>` : `${imgs.has(claveFondoJugador(ed.id, j.id)) ? 'Fondo propio · ' : ''}${j.estilo ? 'Colores propios · ' : ''}${esc(M.resumen(j))}${M.tapar ? ` · falta ${esc(falta)}` : ''}${sinFoto}`}</small></a>
  <span class="falta-botones">
    <button data-mover="${k}:-1" aria-label="Más arriba"${k === 0 ? ' disabled' : ''}>↑</button>
    <button data-mover="${k}:1" aria-label="Más abajo"${k === js.length - 1 ? ' disabled' : ''}>↓</button>
    <button data-sacar-jugador="${k}" aria-label="Sacar">×</button>
  </span>
</div>`;
    }).join('');
    const fichas = htmlFichas([fichaReloj(leer(CLAVE_RELOJ, 0)), fichaSonidos(), fichaMicrofono()]);
    app.innerHTML = `
<section class="pagina falta-pagina">
  <div class="arriba"><a class="volver" href="${M.ruta}">${flecha} Ediciones</a><p class="paso" style="margin:0">${esc(M.pregunta)}</p></div>
  <label class="cat-campo cat-titulo falta-titulo"><span>Nombre de la edición</span><input id="falta-nombre" type="text" value="${esc(ed.nombre)}" maxlength="40"></label>
  <div class="cat-bloques">
    ${M.pareja ? '' : `<section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>1</span>El fondo</h2>${fondo ? '<button class="ronda-texto" data-sacar-fondo>Sacar</button>' : ''}</div>
      <div class="falta-fondo-fila">
        ${fondo ? lienzoFondo('edicion') : '<span class="falta-fondo">Sin fondo</span>'}
        <label class="boton falta-subir">${fondo ? 'Cambiar el fondo' : '+ Subir el fondo'}<input id="falta-fondo-archivo" type="file" accept="image/*" hidden></label>
      </div>
      ${fondo ? htmlEncuadre('edicion') : ''}
      ${fondo ? controlOpacidad('edicion', opacidadDe(ed)) : ''}
      ${htmlFondoAcerto(imgs.get(claveFondoAcerto(ed.id)), 'falta-fondo-acerto-archivo', 'data-sacar-fondo-acerto', 'Va en lugar del fondo cuando acierta (en todos los jugadores que no tengan uno propio), al mismo porcentaje. Si no subís uno, queda el mismo.')}
      <p class="cat-bloque-nota">Lo armás en Canva, en 1920 × 1080 («Presentación 16:9»). Va en todos los jugadores que no tengan un fondo propio (se lo ponés en cada jugador). Va aclarado: un blanco atrás y la foto encima al porcentaje que elijas (20 %, como en tus gráficas de Canva; en 100 %, tal cual, si ya viene aclarado). El marco tapa un borde finito: no pongas nada importante pegado a los bordes.</p>
    </section>`}
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>${M.pareja ? 1 : 2}</span>${M.pareja ? 'Los colores' : 'El marco y los colores'}</h2>${ed.tonos || ed.marco ? '<button class="ronda-texto" data-tonos-cero>Volver a los de siempre</button>' : ''}</div>
      ${otrasEdiciones(ed.id).length ? '<button type="button" class="chip estilo-copiar" data-copiar-estilo>Copiar el estilo de otra edición</button>' : ''}
      ${htmlMarcoColores(ed, { subida: imgs.has(claveBandera(ed.id)) })}
      <p class="cat-bloque-nota">${M.pareja ? 'Cada muestra cambia mientras elegís el color. Figuritas: el borde cuando entran y cuando acierta (si no elegís uno, el del club de cada pareja). En el video van solo las figuritas, el escudo y las placas, sin fondo.' : 'Son para todos los jugadores; si uno va con otros, se cambian en él. Bandera: la del país llena todo el marco; si no está, subís una horizontal (la ideal, 1920 × 1080). La letra de la placa se pone oscura o blanca sola, salvo que la elijas.'}</p>
    </section>
    <section class="cat-bloque">
      <div class="cat-bloque-cabeza"><h2><span>${M.pareja ? 2 : 3}</span>${M.pareja ? 'Las parejas' : 'Los jugadores'}</h2></div>
      <p class="cat-bloque-nota">${esc(M.notaJugadores)}</p>
      <div class="falta-jugadores">${filas}</div>
      <a class="boton falta-sumar" href="${M.ruta}/${encodeURIComponent(ed.id)}/jugador/nuevo">+ Sumar ${M.pareja ? 'pareja' : 'jugador'}</a>
    </section>
  </div>
  <div class="falta-pie-botones">
    <button class="boton gris" type="button" data-compartir-edicion>Compartir edición</button>
    <button class="boton gris" type="button" data-duplicar-edicion>Duplicar edición</button>
  </div>
  <p class="ronda-nota falta-archivo-nota" id="falta-compartir-nota" role="status" hidden></p>
  <button class="ronda-texto falta-borrar" data-borrar-edicion>Borrar la edición</button>
</section>
<div class="barra-abajo"><div class="barra-tanda">
  ${fichas}
  <div class="barra-fila">
    <p class="contador"><b>${listos}</b><br>${M.pareja ? (listos === 1 ? 'pareja' : 'parejas') : listos === 1 ? 'jugador' : 'jugadores'}</p>
    <a class="boton gris${listos ? '' : ' apagado'}" href="${M.ruta}/${encodeURIComponent(ed.id)}/video">Cargar video</a>
    <a class="boton${listos ? '' : ' apagado'}" href="${M.ruta}/${encodeURIComponent(ed.id)}/jugar" data-jugar>A jugar</a>
  </div>
</div></div>`;
    dibujarMarcoChico(ed, fondo, banderaDe(ed, imgs));
    prepararColores(de);
    for (const chip of document.querySelectorAll('.juntos-acerto[data-pareja]')) {
        const j = (ed.jugadores ?? []).find((x) => x.id === chip.dataset.pareja);
        const e0 = j?.esc?.[0];
        if (!e0?.src || (HEX.test(j.color ?? '') && HEX.test(j.color2 ?? ''))) continue;
        imagenChica(srcDe(e0.src, imgs)).then((im) => {
            const { uno, dos } = coloresDeEscudo(im);
            const c1 = HEX.test(j.color ?? '') ? j.color : uno;
            if (!c1 || !chip.isConnected) return;
            chip.style.background = c1;
            chip.style.color = HEX.test(j.color2 ?? '') ? j.color2 : dos ?? letraSobre(c1);
        });
    }
    if (fondo) pantalla.prepararEncuadre({
        cual: 'edicion',
        src: fondo,
        opacidad: () => opacidadDe(edicionDe(ed.id)),
        leer: () => edicionDe(ed.id)?.encuadre,
        guardar: (encuadre) => {
            const e2 = edicionDe(ed.id);
            if (!e2) return;
            if (encuadre) e2.encuadre = encuadre;
            else delete e2.encuadre;
            guardarEdicion(e2);
        },
        alCambiar: () => {
            const e2 = edicionDe(ed.id);
            if (e2) dibujarMarcoChico(e2, fondo, banderaDe(e2, imgs));
        }
    });
}

// La vista chica del marco: la forma con sus colores y, adentro, el fondo de la edición aclarado como va en el video.
function dibujarMarcoChico(ed, fondo, bandera) {
    const lienzo = document.getElementById('falta-marco-vista');
    if (!lienzo) return;
    const c = lienzo.getContext('2d');
    let imBandera = null;
    const pintar = (im) => {
        c.setTransform(lienzo.width / 694, 0, 0, lienzo.height / 390, 0, 0);
        pintarMarco(c, marcoDe(ed), 694, 390, imBandera);
        pintarFondo(c, im, opacidadDe(ed), ed.encuadre);
    };
    const cargar = (src) => (src ? imagenChica(src) : null);
    Promise.all([cargar(fondo), cargar(marcoDe(ed).forma === 'bandera' ? bandera : null)]).then(([im, b]) => {
        imBandera = b;
        pintar(im);
    });
}
// La de un jugador: con su marco y su fondo, si los tiene.
export function dibujarMarcoDeJugador(ed, j, imgs) {
    const v = edicionDeJugador(ed, j), propio = imgs.get(claveFondoJugador(ed.id, j.id));
    dibujarMarcoChico(propio ? { ...v, opacidad: opacidadDe(j), encuadre: j.encuadre } : v, propio ?? imgs.get(claveFondo(ed.id)), banderaDeJugador(ed, j, imgs));
}
// Los clubes de un jugador, para tomarles los colores de una.
export const clubesDe = (j, imgs) => [...new Map((j?.esc ?? []).map((e) => [e.src, { nombre: e.club, src: srcDe(e.src, imgs) }])).values()].filter((x) => x.src);

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./falta-base.js).
Object.assign(pantalla, { edicionDeJugador });
