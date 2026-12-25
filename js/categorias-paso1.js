// Los formatos de categorías: el paso 1 (lo que se ve y lo que se toca al elegir), y de ahí a la cancha.
// Es una parte de js/categorias.js, que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la base (js/categorias-base.js) y
// de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { ESCUDOS_PF } from './escudos-pf.js';
import { paletaDe, htmlTomarColores, prepararTomarColores, elegirColoresDe } from './colores-de.js';
import { paisesConPlaca, placaDe } from './placas.js';
import { guardarFoto, fotosQueEmpiezan, moverFoto } from './rondas.js';
import { campoDeVideo } from './elegir-video.js';
import { aLaPapelera, recuperarItem, avisarBorrado, DIAS_EN_PAPELERA } from './papelera.js';
import { notaEn } from './compartir.js';
import { pantallaCancha } from './categorias-cancha.js';
import * as ES from './escala-video.js';
import * as PI from './piramide-video.js';
import { pintarPlaca } from './grafica-nombre.js';
import { ponerNombres } from './armar-grafica.js';
import { M } from './categorias-motores.js';
import { s, esc, flecha, TIPOS, fotos, app, editar, ponerElegido, armarOtra, leerEncuadre, v, pantalla } from './categorias-base.js';
import { opciones, src, nombreDe, palabrasJuego, tonosAhora, calcularTonosAuto, propioPorDefecto, cargarFotos, compartirFotos, recibirFotos, agregarPorNombre, filtrar, catalogo, claveDeNombre, delCatalogo, completarConCatalogo, palabrasDelTipo, sinTildes, subirFotos, prefijo, tocarCatalogo, itemDe } from './categorias-fotos.js';
import { estiloGrilla, guardar, leerEscala, ESTILOS_GRILLA, leerGrilla } from './categorias-elegido.js';

// ---------- Paso 1: los escudos (o los jugadores) ----------
// Qué se le preguntó, en orden. La presentación no se elige acá: en la cancha nadie la mira; se ajusta después, en la
// pantalla del video o en la de marcar (al principio pasan todos los del juego, salvo el primero, que entra último).
// Grande, Mediano, Chico (clubes o selecciones) y Leyenda, Ídolo, Crack (jugadores) son dos formatos aparte: cada uno
// muestra solo lo suyo.
// El paso 1, en bloques numerados de arriba hacia abajo (PF, 16/12/2026: que no quede desparramado). En los formatos de la
// barra y en la pirámide: 1, la gráfica principal (la del círculo, el jugador o el equipo del hincha), con su propio
// botón para subirla; 2, los colores; 3, los rivales o los escalones. En los demás: 1, lo de los escudos o el video; 2,
// los que le preguntaste.
// Tomar los colores de una bandera (PF, 16/12/2026) o de un club (22/12/2026: «la opción de elegir o bandera o club»):
// arriba de los colores, la imagen elegida, y al lado de cada color, los de esa imagen; tocando un punto de la imagen, ese
// tono va al color marcado (en la pirámide, SÍ, NO o sin contestar; en la barra, barra o círculo) y la marca pasa al
// siguiente. Es el bloque de js/colores-de.js, el mismo de las ediciones.
let pipeta = { ref: null, a: '' };
const lugaresPipeta = () => (M().lugaresDeLaPipeta());
const tonosPipeta = () => (M().tonosDeLaPipeta());
// El bloque y los campos de color. Los ids: cat-pira-si, cat-tono-barra…
function htmlColores(titulo, prefijo, nota) {
    const lugares = lugaresPipeta(), t = tonosPipeta();
    if (!lugares.some(([k]) => k === pipeta.a)) pipeta.a = lugares[0][0];
    const campo = ([k, rotulo]) => `<span class="falta-campo"><label${pipeta.ref && pipeta.a === k ? ' class="apuntado"' : ''}><input type="color" id="${prefijo}${k}" data-lugar="${k}" value="${t[k].toLowerCase()}"> ${rotulo}</label>${pipeta.ref ? `<span class="colores-paleta">${paletaDe(pipeta.ref.colores).map((h) => `<button type="button" class="${h === t[k].toUpperCase() ? 'activo' : ''}" style="background:${h}" data-tomar-color="${k}" data-color="${h}" aria-label="${rotulo}: ${h}"></button>`).join('')}</span>` : ''}</span>`;
    return `<div class="cat-campo cat-titulo cat-tonos${pipeta.ref ? ' con-ref' : ''}"><span>${titulo}</span>${htmlTomarColores(pipeta.ref, { a: lugares.find(([k]) => k === pipeta.a)[1] })}<span class="cat-tonos-fila">${lugares.map(campo).join('')}</span><small class="cat-botones-nota">${nota}</small></div>`;
}
const ponerTonoDe = (k, hex) => {
    s.tonos = { ...tonosPipeta(), [k]: hex };
    repintar();
};
function prepararPipeta() {
    prepararTomarColores(pipeta.ref, (hex) => {
        const lugares = lugaresPipeta().map(([k]) => k), a = pipeta.a;
        pipeta.a = lugares[(lugares.indexOf(a) + 1) % lugares.length];
        ponerTonoDe(a, hex);
    });
}
// Lo que se toca en el bloque; devuelve si era de acá.
function tocarPipeta(e) {
    const d = e.target.closest('[data-tomar-de], [data-tomar-color], [data-sin-tomar]')?.dataset;
    if (!d) return false;
    if (d.tomarDe) {
        const hash = location.hash;
        elegirColoresDe(document.getElementById('app'), { titulo: 'Tomar los colores', que: d.tomarDe, elegir: (ref) => {
            if (location.hash !== hash) return;
            pipeta.ref = ref;
            repintar();
        } });
    } else if (d.tomarColor) {
        pipeta.a = d.tomarColor;
        ponerTonoDe(d.tomarColor, d.color);
    } else {
        pipeta.ref = null;
        repintar();
    }
    return true;
}

// ---------- Paso 1: lo que se ve y lo que se toca ----------
function bloquesPaso1({ P, placa, tipos, listo, fino }) {
    const bloques = [];
    const tipo = `<label class="cat-campo"><span>Tipo</span><span class="filtros">${tipos.map(([t, txt]) => `<button class="chip${s.tipo === t ? ' activo' : ''}" data-tipo="${t}">${txt}</button>`).join('')}</span></label>`;
    const carpeta = `<label class="cat-campo"><span>Escudos de</span><select id="cat-carpeta">${Object.keys(ESCUDOS_PF).map((c) => `<option${c === s.carpeta ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label>`;
    const placaCampo = `<label class="cat-campo"><span>Colores de la placa</span><span class="cat-placa-elegir"><select id="cat-pais">${paisesConPlaca().map((p) => `<option${p === s.pais ? ' selected' : ''}>${esc(p)}</option>`).join('')}</select><span class="cat-mini${placa.vertical ? ' parada' : ''}" aria-hidden="true">${(placa.mini ?? placa.franjas).map((f) => `<i style="background:${f}"></i>`).join('')}</span></span></label>`;
    // 1. La gráfica principal.
    if (M().conPropio) {
        const rotulo = M().rotuloDelPropio;
        const nota = M().notaDelPropio;
        const elegir = `<select id="cat-propio" aria-label="${rotulo}">${M().propioEsUnaSubida && !s.propio ? `<option value="" selected>O elegí una de las que subiste</option>` : ''}${opciones().map((n) => `<option value="${esc(n)}"${n === s.propio ? ' selected' : ''}>${esc(nombreDe(n))}</option>`).join('')}</select>`;
        const vista = `<span class="cat-propio-vista${s.propio ? '' : ' vacia'}">${s.propio ? `<img src="${src(s.propio)}" alt="">` : 'PNG'}</span>`;
        bloques.push({
            titulo: rotulo,
            nota,
            html: M().htmlDelPropio(elegir, vista, tipo, carpeta)
        });
    }
    // 2. Los colores, o lo de los escudos y el video.
    const ajustes = [];
    if (M().eligeTipoYCarpeta) ajustes.push(tipo, carpeta);
    if (M().conTituloDelVideo) {
        ajustes.push(`<label class="cat-campo cat-titulo-video"><span>Título del video</span><input id="cat-titulo" type="text" maxlength="80" value="${esc(s.titulo ?? '')}" placeholder="${esc(estiloGrilla().titulo)}" autocomplete="off"></label>`);
        if (s.estilo === 'equipo') ajustes.push(`<label class="cat-campo"><span>Escudos de</span><select id="cat-carpeta-grilla">${Object.keys(ESCUDOS_PF).map((c) => `<option${c === s.carpeta ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label>`);
    }
    if (M().conPlacaDePais) ajustes.push(placaCampo);
    let colores = '';
    if (M().conColoresDeEscalones) {
        colores = htmlColores('Colores de la pirámide', 'cat-pira-', `Los números se ponen oscuros o blancos solos.${s.tonos ? ' <button class="ronda-texto" data-tonos-cero>Volver a los de siempre</button>' : ''}`);
    } else if (M().conColoresDeBarra) {
        colores = htmlColores('Colores de la barra', 'cat-tono-', `Salen de la ${M().deDondeSalenLosTonos}.${s.tonos ? ` <button class="ronda-texto" data-tonos-cero>Volver a los de la ${M().deDondeSalenLosTonosCorto}</button>` : ''}`);
    }
    if (ajustes.length || colores) {
        bloques.push({
            titulo: M().tituloDeAjustes,
            html: `${ajustes.length ? `<div class="cat-opciones">${ajustes.join('')}</div>` : ''}${colores}`
        });
    }
    // 3. Los que le preguntaste, en orden.
    const formato = M().notaDelFormato();
    const orden = M().notaDelOrden();
    const agregar = M().htmlAgregar(P, fino);
    bloques.push({
        titulo: M().tituloDeLaLista,
        nota: `${formato ? `${esc(formato)} ` : ''}${esc(orden)}`,
        html: agregar,
        extra: listo ? '<button class="ronda-texto" data-cero>Empezar de cero</button>' : ''
    });
    return bloques.map((b, k) => `<section class="cat-bloque">
    <div class="cat-bloque-cabeza"><h2><span>${k + 1}</span>${esc(b.titulo)}</h2>${b.extra ?? ''}</div>
    ${b.nota ? `<p class="cat-bloque-nota">${b.nota}</p>` : ''}${b.html}
  </section>`).join('');
}

export function pintarElegir() {
    const nombres = M().losDeLaLista();
    const P = palabrasDelTipo();
    const placa = placaDe(s.pais);
    const palabras = palabrasJuego();
    const fino = matchMedia('(pointer: fine)').matches;
    // En la grilla con catálogo (banderas o escudos): uno por nombre, todos juntos por orden alfabético; los del
    // catálogo que todavía no se tocaron van con su imagen y `data-catalogo`.
    const cat = catalogo();
    const sueltos = cat.length ? nombres.filter((n) => !delCatalogo(fotos.get(n)?.nombre ?? '')) : nombres;
    const lista = cat.length
        ? [...cat.map((c) => ({ c, n: claveDeNombre(c.nombre) })), ...sueltos.map((n) => ({ n }))]
            .sort((a, b) => sinTildes(a.c?.nombre ?? nombreDe(a.n)).localeCompare(sinTildes(b.c?.nombre ?? nombreDe(b.n)), 'es'))
        : nombres.map((n) => ({ n }));
    const tarjetas = lista.map(({ c, n }) => {
        if (c && (!n || fotos.get(n)?.sinFoto)) {
            const k = n ? s.juego.indexOf(n) : -1;
            return `<button class="cat-escudo${k >= 0 ? ' juego' : ''}" data-catalogo="${esc(c.nombre)}">
  <img src="${c.src}" alt="" loading="lazy">${k >= 0 ? `<span class="cat-numero">${k + 1}</span>` : ''}<small>${esc(c.nombre)}${n && fotos.get(n)?.foto2 ? '<br><i>con el jugador</i>' : ''}</small>
</button>`;
        }
        const k = s.juego.indexOf(n);
        const marca = k >= 0 ? `<span class="cat-numero">${k + 1}</span>` : '';
        const quitar = M().htmlQuitar(n);
        const lapiz = M().htmlLapiz(n);
        const sinFoto = M().htmlSinFoto(n);
        return `<button class="cat-escudo${k >= 0 ? ' juego' : ''}" data-escudo="${esc(n)}">
  ${M().htmlFigura(n)}${marca}${lapiz}${quitar}<small>${esc(nombreDe(n))}${sinFoto}</small>
</button>`;
    }).join('');
    const titulo = M().tituloDelFormato(palabras);
    const tipos = TIPOS.filter(([t]) => t !== 'jugadores');
    const listo = s.juego.length > 0;
    app.onclick = tocarElegir;
    app.innerHTML = `
<section class="pagina cat-pagina">
  <div class="arriba"><a class="volver" href="${editar ? '#/editar' : '#/'}">${flecha} ${editar ? 'Editar un video' : 'Juegos'}</a><p class="marca">PF CANCHA</p></div>
  <p class="paso">${editar ? 'EDITAR · ' : ''}${esc(titulo.toUpperCase())} · PASO 1 DE 2</p>
  <h1 class="titulo">¿Qué ${P.varios} le preguntaste?</h1>
  <p class="bajada">Armalo de arriba hacia abajo. ${editar ? 'Después cargás el video y marcás las respuestas mirándolo.' : 'Después, en la cancha o con el video ya grabado.'}</p>
  <div class="cat-cuerpo">
    <div class="cat-lista"><div class="cat-bloques">${bloquesPaso1({ P, placa, tipos, listo, fino })}</div>${lista.length > 12 ? `<label class="cat-buscar"><input id="cat-buscar" type="search" placeholder="Buscar ${P.uno}" value="${esc(s.busca ?? '')}" autocomplete="off" enterkeyhint="search"></label>` : ''}
    <div class="cat-escudos">${tarjetas}</div><p class="cat-nada" hidden>No hay ninguno con ese nombre.</p></div>
    <aside class="cat-orden" aria-label="Los elegidos, en orden">
      ${M().conPropio && s.propio ? `<p class="cat-orden-rotulo">${M().rotuloDelPropioEnElOrden}</p><div class="cat-orden-propio"><img src="${src(s.propio)}" alt=""><b>${esc(M().nombreDelPropio())}</b></div>` : ''}
      <p class="cat-orden-rotulo">En este orden${listo ? ` · ${s.juego.length}` : ''}</p>
      ${listo ? `<ol class="cat-orden-lista">${s.juego.map((n, k) => `<li class="cat-orden-item" draggable="true" data-orden="${k}">
        <span class="cat-orden-num">${k + 1}</span><img src="${src(n)}" alt=""><span class="cat-orden-nombre">${esc(nombreDe(n))}</span>
        <span class="cat-orden-botones"><button data-mover="${k}:-1" aria-label="Subir"${k ? '' : ' disabled'}>↑</button><button data-mover="${k}:1" aria-label="Bajar"${k < s.juego.length - 1 ? '' : ' disabled'}>↓</button><button data-sacar="${k}" aria-label="Sacar">×</button></span>
      </li>`).join('')}</ol><p class="cat-orden-nota">Arrastralos para cambiar el orden.</p>` : `<p class="cat-orden-nota">Tocá ${P.el} que le preguntaste: van apareciendo acá, en orden.</p>`}
    </aside>
  </div>
</section>
<div class="barra-abajo"><div class="barra-tanda">
  <p class="cat-resumen">${listo ? `${M().htmlResumen(P)}. ${editar ? 'Cargá el video para marcar.' : '¿Cómo lo vas a marcar?'}` : `Tocá ${P.el} que le preguntaste.`}</p>
  <div class="barra-fila">
    <button class="boton${fino || editar ? '' : ' gris-claro'}${listo ? '' : ' apagado'}" data-cargar>Cargar video</button>
    ${editar ? '' : `<button class="boton${fino ? ' gris-claro' : ''}${listo ? '' : ' apagado'}" data-cancha>A jugar</button>`}
  </div>
  <input type="file" id="cat-archivo" accept="video/*,audio/*" hidden>
</div></div>`;
    arrastrarOrden();
    pintarFiguras();
    const nombrePropio = document.getElementById('cat-propio-nombre');
    if (nombrePropio) nombrePropio.onchange = () => renombrar(s.propio, nombrePropio.value);
    const conNombre = app.querySelector('[data-con-nombre]');
    if (conNombre) conNombre.onchange = () => ponerNombres([conNombre.dataset.conNombre], conNombre.checked).then(cargarFotos).then(repintar).catch(() => {});
    const carpetaGrilla = document.getElementById('cat-carpeta-grilla');
    if (carpetaGrilla) carpetaGrilla.onchange = (e) => {
        s.carpeta = e.target.value;
        guardar();
        completarConCatalogo().catch(() => {}).then(repintar);
    };
    const carpeta = document.getElementById('cat-carpeta');
    if (carpeta) carpeta.onchange = (e) => {
        s.carpeta = e.target.value;
        s.juego = [];
        s.presentacion = [];
        if (paisesConPlaca().includes(s.carpeta)) s.pais = s.carpeta;
        if (s.carpeta === 'Selecciones') s.tipo = 'selecciones';
        else if (s.tipo === 'selecciones') s.tipo = 'clubes';
        if (s.carpeta === 'MLS') s.pais = 'MLS';
        if (M().conPropio) s.propio = propioPorDefecto(s.carpeta, s.pais);
        guardar();
        pintarElegir();
    };
    const pais = document.getElementById('cat-pais');
    if (pais) pais.onchange = (e) => {
        s.pais = e.target.value;
        guardar();
        pintarElegir();
    };
    const propio = document.getElementById('cat-propio');
    if (propio) propio.onchange = (e) => {
        s.propio = e.target.value;
        s.juego = s.juego.filter((n) => n !== s.propio);
        s.presentacion = s.presentacion.filter((n) => s.juego.indexOf(n) > 0);
        calcularTonosAuto().catch(() => {}).then(repintar);
    };
    for (const campo of document.querySelectorAll('.cat-tonos input[data-lugar]')) campo.addEventListener('click', () => {
        pipeta.a = campo.dataset.lugar;
        for (const l of document.querySelectorAll('.cat-tonos-fila label')) l.classList.toggle('apuntado', !!pipeta.ref && l.contains(campo));
        const cual = document.getElementById('colores-marcado');
        if (cual) cual.textContent = lugaresPipeta().find(([k]) => k === pipeta.a)[1];
    });
    prepararPipeta();
    for (const cual of ['si', 'no', 'base']) {
        const campo = document.getElementById(`cat-pira-${cual}`);
        if (campo) campo.onchange = (e) => {
            s.tonos = { ...PI.tonosDe({ tonos: s.tonos }), [cual]: e.target.value.toUpperCase() };
            repintar();
        };
    }
    for (const cual of ['barra', 'circulo']) {
        const campo = document.getElementById(`cat-tono-${cual}`);
        if (campo) campo.onchange = (e) => {
            const t = ES.tonosDe({ pais: s.pais, tonos: tonosAhora() });
            t[cual] = e.target.value.toUpperCase();
            s.tonos = t;
            repintar();
        };
    }
    const tit = document.getElementById('cat-titulo');
    if (tit) tit.oninput = tit.onchange = (e) => {
        s.titulo = e.target.value.trim();
        guardar();
    };
    const buscar = document.getElementById('cat-buscar');
    if (buscar) {
        buscar.oninput = () => {
            s.busca = buscar.value;
            filtrar();
        };
        filtrar();
    }
    // La gráfica principal (la del círculo o el jugador), con su botón: se sube y queda elegida.
    const subirPropio = document.getElementById('cat-propio-subir');
    if (subirPropio) subirPropio.onchange = async (e) => {
        const archivo = e.target.files?.[0];
        e.target.value = '';
        if (!archivo) return;
        const antes = new Set(fotos.keys());
        await subirFotos([archivo]);
        const nueva = [...fotos.keys()].find((n) => !antes.has(n));
        if (!nueva || !s) return;
        s.propio = nueva;
        s.juego = s.juego.filter((n) => n !== s.propio);
        s.presentacion = s.presentacion.filter((n) => s.juego.indexOf(n) > 0);
        calcularTonosAuto().catch(() => {}).then(repintar);
    };
    const subir = document.getElementById('cat-fotos');
    if (subir) subir.onchange = (e) => {
        const elegidas = [...(e.target.files ?? [])];
        e.target.value = '';
        if (elegidas.length) subirFotos(elegidas);
    };
    const compartir = document.getElementById('cat-compartir-fotos');
    if (compartir) compartir.onclick = () => compartirFotos(notaEn('cat-fotos-nota'));
    const recibir = document.getElementById('cat-recibir-fotos');
    if (recibir) recibir.onchange = async (e) => {
        const archivo = e.target.files?.[0];
        e.target.value = '';
        if (archivo) await recibirFotos(archivo, (texto, mal) => notaEn('cat-fotos-nota')(texto, mal));
    };
    const form = document.getElementById('cat-nombre');
    if (form) form.onsubmit = async (e) => {
        e.preventDefault();
        const campo = document.getElementById('cat-nombre-texto');
        const nombre = campo.value.trim();
        // En la pirámide se pueden escribir varios escalones juntos («100, 75, 50»): se suman en ese orden.
        const nombres = M().nombresEscritos(nombre);
        for (const n of nombres) await agregarPorNombre(n);
    };
    campoDeVideo(document.getElementById('cat-archivo'), (elegido) => {
        if (!s.juego.length) return;
        // Al principio pasan todos los del juego (salvo el primero); en la pantalla del video se sacan los que no.
        s.presentacion = M().sinPresentacion ? [] : M().primeroPasa ? [...s.juego] : s.juego.slice(1);
        guardar();
        pantalla.empezarVideo(elegido);
    });
}

// El orden de los elegidos se cambia en el panel de la derecha (en la compu): arrastrando o con ↑ y ↓.
function moverElegido(de, a) {
    if (a < 0 || a >= s.juego.length || de === a) return;
    const [n] = s.juego.splice(de, 1);
    s.juego.splice(a, 0, n);
    s.presentacion = s.presentacion.filter((x) => s.juego.indexOf(x) > 0);
    repintar();
}
function arrastrarOrden() {
    const lista = app.querySelector('.cat-orden-lista');
    if (!lista) return;
    let de = null;
    lista.ondragstart = (e) => {
        const li = e.target.closest('[data-orden]');
        if (!li) return;
        de = Number(li.dataset.orden);
        li.classList.add('arrastrando');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(de));
    };
    lista.ondragover = (e) => {
        if (de === null) return;
        e.preventDefault();
        const li = e.target.closest('[data-orden]');
        lista.querySelectorAll('.encima').forEach((x) => x !== li && x.classList.remove('encima'));
        li?.classList.add('encima');
    };
    lista.ondragend = () => {
        de = null;
        lista.querySelectorAll('.arrastrando, .encima').forEach((x) => x.classList.remove('arrastrando', 'encima'));
    };
    lista.ondrop = (e) => {
        e.preventDefault();
        const li = e.target.closest('[data-orden]');
        if (de === null || !li) return;
        const a = Number(li.dataset.orden);
        const desde = de;
        de = null;
        moverElegido(desde, a);
    };
}

const figura = (n) => (fotos.get(n)?.placa ? `<canvas class="cat-figura" data-figura="${esc(n)}" width="240" height="240" role="img" aria-label="${esc(nombreDe(n))}"></canvas>` : `<img src="${src(n)}" alt="" loading="lazy">`);
function pintarFiguras() {
    const L = app.querySelectorAll('[data-figura]');
    if (!L.length) return;
    const letra = document.fonts?.load('60px Anton').catch(() => {});
    for (const cv of L) {
        const f = fotos.get(cv.dataset.figura), im = new Image();
        im.onload = () => Promise.resolve(letra).then(() => {
            if (!cv.isConnected) return;
            const c = cv.getContext('2d'), R = 104;
            c.clearRect(0, 0, 240, 240);
            c.imageSmoothingQuality = 'high';
            c.drawImage(im, 120 - R, 112 - R, 2 * R, 2 * R);
            pintarPlaca(c, 120, 112, R, f.nombre, f.placa, 'barra');
        });
        im.src = f.foto;
    }
}
const losRivales = () => opciones().filter((n) => n !== s.propio);
async function renombrar(clave, nombre) {
    const x = (await fotosQueEmpiezan(clave)).find((f) => f.clave === clave), nuevo = nombre.trim();
    if (!x || !nuevo || nuevo === x.nombre) return;
    const { clave: _c, foto, ...resto } = x;
    await guardarFoto(clave, foto, { ...resto, nombre: nuevo }).catch(() => {});
    await cargarFotos();
    repintar();
}

function repintar(arriba = false) {
    const y = window.scrollY;
    guardar();
    pintarElegir();
    window.scrollTo(0, arriba ? 0 : y);
}

function tocarElegir(e) {
    if (tocarPipeta(e)) return;
    const armar = e.target.closest('[data-armar]')?.dataset.armar;
    if (armar) return void (location.hash = armarOtra(armar));
    const nombres = e.target.closest('[data-nombres]')?.dataset.nombres;
    if (nombres) return void ponerNombres(losRivales(), nombres === 'si').then(cargarFotos).then(repintar).catch(() => {});
    const borrar = e.target.closest('[data-borrar-foto]')?.dataset.borrarFoto;
    if (borrar) {
        const nombre = nombreDe(borrar);
        if (!confirm(`¿Borrar a ${nombre} de este ${matchMedia('(pointer: fine)').matches ? 'equipo' : 'celular'}? Va a la papelera: lo podés recuperar durante ${DIAS_EN_PAPELERA} días. Las rondas ya guardadas lo conservan.`)) return;
        const pre = prefijo(), hash = location.hash;
        const pos = s.juego.indexOf(borrar), presentacion = [...s.presentacion];
        const guardada = `papelera:${borrar}:${Date.now().toString(36)}`;
        moverFoto(borrar, guardada).catch(() => false).then(async (movida) => {
            let it = null;
            try {
                if (movida) it = aLaPapelera({ tipo: 'foto', nombre, prefijo: pre, clave: borrar, guardada });
            } catch {
                await moverFoto(guardada, borrar).catch(() => {}); // sin lugar para anotarla: queda donde estaba
                return alert('No se pudo borrar: no hay lugar en este navegador.');
            }
            await cargarFotos();
            s.juego = s.juego.filter((n) => n !== borrar);
            s.presentacion = s.presentacion.filter((n) => n !== borrar && s.juego.indexOf(n) > 0);
            repintar();
            if (it) avisarBorrado(`Se borró a ${nombre}`, async () => {
                const porque = await recuperarItem(it.id);
                if (porque || !s || location.hash !== hash || prefijo() !== pre) return porque;
                await cargarFotos();
                if (pos >= 0 && !s.juego.includes(borrar)) {
                    s.juego.splice(Math.min(pos, s.juego.length), 0, borrar);
                    s.presentacion = presentacion.filter((n) => s.juego.indexOf(n) > 0);
                }
                repintar();
                return '';
            });
        });
        return;
    }
    const mover = e.target.closest('[data-mover]')?.dataset.mover;
    const sacar = e.target.closest('[data-sacar]')?.dataset.sacar;
    if (mover !== undefined) {
        const [k, d] = mover.split(':').map(Number);
        return moverElegido(k, k + d);
    }
    if (sacar !== undefined) {
        s.juego.splice(Number(sacar), 1);
        s.presentacion = s.presentacion.filter((n) => s.juego.indexOf(n) > 0);
        return repintar();
    }
    const estiloEscala = e.target.closest('[data-estilo-escala]')?.dataset.estiloEscala;
    if (estiloEscala && M().conEstilosDeBarra) {
        if (estiloEscala === (s.estilo ?? 'escudos')) return;
        guardar();
        ponerElegido({ ...leerEscala(estiloEscala), modo: 'juego' });
        guardar();
        cargarFotos().then(() => {
            if (!s) return;
            if (M().propioEsUnaSubida && !fotos.has(s.propio)) s.propio = '';
            if (M().conSubidas) s.juego = s.juego.filter((n) => fotos.has(n) && n !== s.propio);
            return calcularTonosAuto();
        }).catch(() => {}).then(() => s && repintar());
        return;
    }
    const delCat = e.target.closest('[data-catalogo]')?.dataset.catalogo;
    if (delCat) return tocarCatalogo(delCat);
    const escudo = e.target.closest('[data-escudo]')?.dataset.escudo;
    const tipo = e.target.closest('[data-tipo]')?.dataset.tipo;
    const estilo = e.target.closest('[data-estilo]')?.dataset.estilo;
    if (estilo && ESTILOS_GRILLA[estilo]) {
        // Otro estilo: sus botones, su título, sus elegidos y sus gráficas.
        if (estilo === s.estilo) return;
        guardar();
        ponerElegido({ ...leerGrilla(estilo), modo: 'juego' });
        guardar();
        cargarFotos().then(completarConCatalogo).catch(() => {}).then(() => {
            if (!s) return;
            s.juego = s.juego.filter((n) => fotos.has(n));
            repintar();
        });
        return;
    } else if (escudo) {
        const k = s.juego.indexOf(escudo);
        if (k >= 0) s.juego.splice(k, 1);
        else s.juego.push(escudo);
    } else if (tipo) {
        if (tipo === 'clubes' && s.carpeta === 'Selecciones') s.carpeta = 'Bolivia';
        if (tipo === 'selecciones' && ESCUDOS_PF.Selecciones) s.carpeta = 'Selecciones';
        if (tipo !== s.tipo) s.juego = [];
        s.tipo = tipo;
        if (M().conPropio && !(ESCUDOS_PF[s.carpeta] ?? []).includes(s.propio)) s.propio = propioPorDefecto(s.carpeta, s.pais);
    } else if (e.target.closest('[data-tonos-cero]')) {
        s.tonos = null;
    } else if (e.target.closest('[data-cero]')) {
        s.juego = [];
        s.presentacion = [];
    } else if (e.target.closest('[data-cargar]')) {
        if (!s.juego.length) return;
        document.getElementById('cat-archivo').click();
        return;
    } else if (e.target.closest('[data-cancha]')) {
        if (!s.juego.length) return;
        s.presentacion = M().sinPresentacion ? [] : M().primeroPasa ? [...s.juego] : s.juego.slice(1);
        guardar();
        return irALaCancha();
    } else {
        return;
    }
    repintar();
}

// En la cancha (desde un toque: prende el micrófono). Al volver, a los escudos.
function irALaCancha() {
    const e = leerEncuadre();
    const base = {
        juego: M().nombreDeJuego,
        enLaCancha: M().enLaCancha, // lo que cambia en la cancha, de su formato
        tipo: s.tipo,
        pais: s.pais,
        titulo: M().tituloDeRonda(),
        colores: M().coloresDeRonda(),
        palabras: M().palabrasDeRonda(),
        botones: M().botonesDeRonda(),
        extra: M().extraDeRonda(),
        lugar: M().lugarDeRonda(),
        items: s.juego.map(itemDe),
        presentacion: s.presentacion.map((n) => src(n)),
        escala: e.escala,
        posY: e.posY
    };
    window.scrollTo(0, 0);
    pantallaCancha(app, base, () => pintarElegir());
}

// La ronda tal como va (con las marcas hechas hasta ahora).
export function ronda() {
    return {
        juego: M().nombreDeJuego,
        tipo: s.tipo,
        pais: s.pais,
        ...(M().tituloYBotonesDeRonda()),
        ...(M().extraYPalabrasDeRonda()),
        items: s.juego.map(itemDe),
        presentacion: s.presentacion.map((n) => src(n)),
        desde: v?.desde ?? null,
        ...(M().sinPresentacion ? {} : { ...(v?.cuadros ? { cuadros: v.cuadros } : {}), ...(Number.isFinite(v?.primero) && v.desde != null ? { primero: v.primero } : {}) }), // js/cuadros.js
        escala: v?.encuadre.escala ?? 1,
        posY: v?.encuadre.posY ?? 0,
        aciertos: (v?.marcas ?? []).map((a, k) => ((k > 0 || M().primeroPasa) && Number.isFinite(v.aparece[k]) ? { ...a, aparece: v.aparece[k] } : a)).map((a, k) => (k === 0 && M().achica && Number.isFinite(v?.achica) ? { ...a, achica: v.achica } : a)),
        aparece: v?.aparece ?? {},
        ...(M().achica && Number.isFinite(v?.achica) ? { achica: v.achica } : {})
    };
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./categorias-base.js).
Object.assign(pantalla, { figura, losRivales, repintar });
