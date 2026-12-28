// Pan y queso y Mano a mano: el juego en la cancha (acostado) y cargar un video ya grabado.
// Es una parte de js/panyqueso.js, que se partió el 28/12/2026 (PF: «partir las cuatro pantallas grandes que quedaron enteras»). Importa de la base
// (js/panyqueso-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { prepararPanYQueso, tiemposDuelos, formacionPorClave, LUGAR_DT, puestoCorto, inicioDuelos } from './panyqueso-video.js';
import { todosIdeal, esperaIdeal, VA_A_BUSCARLO, ENTRA as ENTRA_IDEAL, ZOOM as ZOOM_IDEAL, MIN as MIN_IDEAL, ordenIdeal, suplentesIdeal, PRESENTA, PRESENTA_MIN } from './ideal-video.js';
import { mostrarMarca } from './marca.js';
import { empezarPista, sonar, deshacerSonido, compartirArchivo, bajarArchivo, anotarResultado, puedeCompartir, soloEnviar, pistaActual, inicioDePista, archivoDePista } from './sonidos.js';
import { soloSiSeMueve } from './pantalla.js';
import { apagarMicrofono, conMicrofono, prenderMicrofono, empezarRondaMicrofono, htmlIndicador, terminarRondaMicrofono, audioEntre, ADELANTO } from './limpio.js';
import { guardarRonda, conEncuadre, comprimirAudio, nombreNuevo } from './rondas.js';
import { salirDeCargarVideo, abrirCargarVideo } from './cargar-video.js';
import { flecha, iconoVolver, iconoCompartir, iconoOtro, iconoBajar, iconoOnda, iconoFin } from './iconos.js';
import { esc } from './comun.js';
import { guardarFotoYa, ponerGuardarFotoYa, M } from './panyqueso-base.js';
import { fotosDe, rondaDe, conMomentos, finCompleto, lugaresDe, esSuplente, rotuloDe, conDTDe, deJuego, suplentesDe, momentosIdeal } from './panyqueso-guardado.js';

// ---------- El juego (acostado) ----------
let juego = null;
let guardando = 0;
function apagarSiSeFue() {
    if (!juego && !guardando) apagarMicrofono();
}
export function salirDePanYQueso() {
    guardarFotoYa?.();
    ponerGuardarFotoYa(null);
    salirDeCargarVideo();
    if (!juego) return;
    cancelAnimationFrame(juego.cuadro ?? 0);
    removeEventListener('resize', acomodar);
    visualViewport?.removeEventListener('resize', acomodar);
    document.body.style.overflow = '';
    juego = null;
    apagarSiSeFue();
}
// zoom: cuándo se tocó ACERCAR en el 11 ideal (zoomSolo: no se tocó; se acercó con el primer LO DIJO).
const anotacionNueva = () => ({ elegidos: [], fin: 0, ronda: null, zoom: 0, zoomSolo: false });

export function jugar(app, ed) {
    const g = { ed, base: { ...rondaDe(ed, new Map()), enVivo: true }, anota: anotacionNueva(), t0: performance.now(), listo: false, efectos: null };
    juego = g;
    if (conMicrofono()) {
        prenderMicrofono();
        empezarRondaMicrofono();
    }
    document.body.style.overflow = 'hidden';
    app.onchange = app.oninput = null;
    app.innerHTML = `
<div class="escena-h formacion-juego pyq-juego">
  <div class="lienzo-h" id="lienzo-h">
    <div class="placa-video" style="background-color:#070a08">
      <canvas class="tablero-vivo" id="tablero-vivo" width="1920" height="1080" aria-label="La cancha"></canvas>
    </div>
    <div class="costado izq" id="izq"></div>
    <div class="costado der formacion-control pyq-control" id="der"></div>
  </div>
  <div class="girar" id="girar">
    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M3 9a9 9 0 004 9M21 15a9 9 0 00-4-9"/></svg>
    <p>Girá el celular</p>
    <small>Este juego se graba con el celular acostado.</small>
    <a href="#/${M.id}/${ed.id}">Volver a la edición</a>
  </div>
</div>`;
    app.onclick = tocar;
    addEventListener('resize', acomodar);
    visualViewport?.addEventListener('resize', acomodar);
    acomodar();
    empezarPista(M.id);
    mostrarMarca();
    pintarCostados();
    // Con las fotos listas arranca la presentación (desde ahí cuentan los tiempos).
    fotosDe(ed.id)
        .catch(() => new Map())
        .then((fotos) => {
            g.base = { ...rondaDe(ed, fotos), enVivo: true };
            return prepararPanYQueso(g.base).catch(() => {});
        })
        .then(() => {
            if (juego !== g) return;
            g.listo = true;
            g.t0 = performance.now();
            pintarCostados();
        });
    const mueve = soloSiSeMueve(8); // la batería: quieto, casi no se dibuja
    const cuadro = () => {
        if (juego !== g) return;
        g.cuadro = requestAnimationFrame(cuadro);
        const lienzo = document.getElementById('tablero-vivo');
        if (!g.listo || !lienzo) return;
        const r = rondaViva(g), t = (performance.now() - g.t0) / 1000;
        if (!mueve(t, r)) return;
        M.dibujar(lienzo.getContext('2d'), t, r, r.aciertos);
    };
    g.cuadro = requestAnimationFrame(cuadro);
}
function acomodar() {
    const lienzo = document.getElementById('lienzo-h');
    const girar = document.getElementById('girar');
    if (!juego || !lienzo) return;
    const W = visualViewport?.width ?? innerWidth;
    const H = visualViewport?.height ?? innerHeight;
    const parado = H > W;
    girar.hidden = !parado;
    lienzo.style.visibility = parado ? 'hidden' : 'visible';
    const s = Math.min(W / 844, H / 390);
    lienzo.style.transform = `translate(${(W - 844 * s) / 2}px, ${(H - 390 * s) / 2}px) scale(${s})`;
}
// La ronda «en vivo»: lo elegido hasta ahora, en segundos desde que arrancó la presentación.
function rondaViva(g) {
    const s = (h) => (h - g.t0) / 1000;
    const base = g.anota.zoom ? { ...g.base, zoom: s(g.anota.zoom) } : g.base;
    // A uno que no se esperaba (un suplente, o el primero sin haber acercado) la cámara lo va a buscar: aparece cuando llega.
    let antes = -Infinity; // en el orden en que se tocaron, aunque a uno la cámara lo haya tenido que ir a buscar
    const marcas = g.anota.elegidos.map((x) => ({ k: x.k, cat: x.cat, momento: (antes = Math.max(antes + 0.001, s(x.hora) + (x.tarde || 0))) }));
    return { ...base, aciertos: conMomentos(base, marcas), fin: g.anota.fin ? s(g.anota.fin) : Infinity };
}
function tocar(e) {
    const g = juego;
    if (!g) return;
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    const fin = Boolean(g.anota.fin);
    const n = g.base.duelos.length;
    if (accion === 'elegir' && !fin && g.listo) {
        const k = g.anota.elegidos.length;
        const cat = Number(e.target.closest('[data-cat]')?.dataset.cat) === 1 ? 1 : 0;
        // Recién cuando el duelo ya está en la pantalla.
        const r = rondaViva(g);
        const d = tiemposDuelos(r, r.aciertos)[k];
        if (!d || (performance.now() - g.t0) / 1000 < d.t) return;
        g.anota.elegidos.push({ k, cat, hora: performance.now() });
        sonar('si');
        if (g.anota.elegidos.length === n) terminar(g, true);
        return pintarCostados();
    }
    // El 11 ideal: ACERCAR, cuando quiere que la cámara deje la cancha entera y vaya al primero.
    if (accion === 'acercar' && !fin && g.listo && !M.dos) {
        if (g.anota.zoom || (performance.now() - g.t0) / 1000 < ENTRA_IDEAL) return;
        g.anota.zoom = performance.now();
        return pintarCostados();
    }
    // El 11 ideal: LO DIJO, el que va, o un suplente, cuando sea; seguidos, si los nombra rápido. Si todavía no se acercó, se
    // acerca ahí.
    if (accion === 'dijo' && !fin && g.listo && !M.dos) {
        const k = Number(e.target.closest('[data-k]')?.dataset.k);
        const dichos = new Set(g.anota.elegidos.map((x) => x.k));
        if (!todosIdeal(g.base).includes(k) || dichos.has(k)) return;
        const hora = performance.now(), ultimo = g.anota.elegidos.at(-1);
        const lejos = !g.anota.zoom, otro = esperaIdeal(g.base, dichos) !== k;
        if ((hora - g.t0) / 1000 < ENTRA_IDEAL || (ultimo && hora - ultimo.hora < 350)) return; // un doble toque sin querer no cuenta
        g.otro = false;
        if (lejos) Object.assign(g.anota, { zoom: hora, zoomSolo: true });
        g.anota.elegidos.push({ k, cat: 0, hora, tarde: lejos ? ZOOM_IDEAL + MIN_IDEAL : !ultimo ? Math.max(otro ? VA_A_BUSCARLO : 0, (g.anota.zoom - hora) / 1000 + ZOOM_IDEAL + MIN_IDEAL) : otro ? VA_A_BUSCARLO : 0 });
        sonar('si');
        if (g.anota.elegidos.length === todosIdeal(g.base).length) terminar(g, true);
        return pintarCostados();
    }
    if (accion === 'a-otro' && !fin && g.listo && !M.dos) {
        g.otro = !g.otro;
        return pintarCostados();
    }
    if (accion === 'volver' && !fin && g.anota.elegidos.length) {
        g.anota.elegidos.pop();
        deshacerSonido();
        return pintarCostados();
    }
    if (accion === 'terminar' && !fin && g.listo) {
        terminar(g, false);
        return pintarCostados();
    }
    if (accion === 'otro' && fin) {
        if (conMicrofono()) {
            prenderMicrofono();
            empezarRondaMicrofono();
        }
        empezarPista(M.id);
        mostrarMarca();
        g.anota = anotacionNueva();
        g.t0 = performance.now();
        g.efectos = null;
        return pintarCostados();
    }
    if (accion === 'bajar' || accion === 'compartir') {
        const archivo = g.efectos?.archivo;
        if (archivo) accion === 'bajar' ? bajarArchivo(archivo) : compartirArchivo(archivo);
    }
}
// Terminó: con todos elegidos, cuando aterriza el último; con TERMINAR, ahí mismo.
function terminar(g, completo) {
    const r = rondaViva(g);
    const ultimo = r.aciertos.at(-1);
    g.anota.fin = completo && ultimo ? g.t0 + finCompleto(r, r.aciertos) * 1000 : performance.now();
    if (M.dos) {
        const [a, b] = [0, 1].map((cat) => g.anota.elegidos.filter((x) => x.cat === cat).length);
        anotarResultado(`${g.base.equipos[0].nombre} ${a} · ${g.base.equipos[1].nombre} ${b}`);
    } else anotarResultado(`Dijo ${g.anota.elegidos.length} de ${todosIdeal(g.base).length}`);
    guardarLaRonda(g);
    prepararPista(g);
}

// A la izquierda: volver, cuántos eligió de cada uno y, al final, MARCAR y la pista de efectos. A la derecha, todo lo
// que se toca mientras se juega: el duelo que va, un botón grande por equipo (con el jugador), VOLVER y TERMINAR; al
// final, OTRO HINCHA.
const claro = (h) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55;
};
const letraDeBoton = (e) => e.letra ?? (claro(e.color) ? '#0B0B0B' : '#FFFFFF');
function pintarCostados() {
    const g = juego;
    if (!g) return;
    const fin = Boolean(g.anota.fin);
    const ef = g.efectos;
    const ronda = g.anota.ronda;
    const n = g.base.duelos.length;
    const k = g.anota.elegidos.length;
    const [ea, eb] = g.base.equipos;
    const cuenta = [0, 1].map((cat) => g.anota.elegidos.filter((x) => x.cat === cat).length);
    const tanteo = M.dos ? `<p class="tanteo pyq-tanteo" style="--club:${ea.color}">${cuenta[0]}</p><p class="tanteo pyq-tanteo" style="--club:${eb.color}">${cuenta[1]}</p>` : `<p class="tanteo bien">✓ ${k}</p>`;
    // El lugar del duelo (o del puesto) que va: el de la formación, o el del DT.
    const lugares = formacionPorClave(g.base.formacion).lugares;
    const nF = lugares.length;
    const lugarDe = (i) => (i >= nF ? LUGAR_DT : lugares[i]);
    const marcar = ronda?.estado === 'guardada' ? `<a class="grande marcar" href="#/rondas/${encodeURIComponent(ronda.id)}">${iconoOnda}MARCAR<small>Y VIDEO</small></a>`
        : ronda?.estado === 'guardando' ? `<button class="grande marcar" disabled>${iconoOnda}<small>GUARDANDO</small></button>` : '';
    const izq = fin
        ? marcar + (ef?.archivo
            ? `<p class="club-corto">EFECTOS</p>${soloEnviar(ef.archivo) ? '' : `<button class="grande efectos" data-accion="bajar">${iconoBajar}BAJAR</button>`}${puedeCompartir(ef.archivo) ? `<button class="grande efectos" data-accion="compartir">${iconoCompartir}ENVIAR</button>` : ''}`
            : '<span class="relleno"></span>')
        : '<span class="relleno"></span>';
    const insignia = (e) => (e.img ? `<img src="${e.img}" alt="" class="${e.tipo === 'escudo' ? 'escudo' : ''}">` : '');
    document.getElementById('izq').innerHTML = `
<a class="cuadrado" href="#/${M.id}/${g.ed.id}" aria-label="Volver a la edición">${flecha}</a>
${tanteo}${conMicrofono() ? htmlIndicador() : ''}${izq}`;
    let der;
    if (fin) der = `<p class="formacion-cuenta"><b>${k === n ? 'COMPLETO' : `${k} DE ${n}`}</b></p><span class="relleno"></span><div class="formacion-botones"><button class="grande si" data-accion="otro">${iconoOtro}OTRO HINCHA</button></div>`;
    else if (!M.dos) {
        // El 11 ideal: el que va, con LO DIJO, y aparte cada suplente que falta (los puede decir en cualquier momento).
        const dichos = new Set(g.anota.elegidos.map((x) => x.k));
        const orden = ordenIdeal(g.base), faltan = orden.filter((x) => !dichos.has(x));
        const banco = suplentesIdeal(g.base).filter((x) => !dichos.has(x));
        const i = faltan[0] ?? banco.shift();
        const j = g.base.duelos[i]?.a;
        const cuentaPuesto = faltan.length ? `<b>PUESTO ${orden.length - faltan.length + 1}/${orden.length}</b> <span>${esc(puestoCorto(lugarDe(i)).toUpperCase())}</span>` : '<b>SUPLENTE</b>';
        const suplentes = banco.length ? `<div class="pyq-suplentes">${banco.map((x) => `<button data-accion="dijo" data-k="${x}"${g.listo ? '' : ' disabled'}><small>SUPLENTE</small>${esc(g.base.duelos[x].a.nombre)}</button>`).join('')}</div>` : '';
        // Nombró a otro antes que al que va: se abre la lista y se toca el suyo.
        const otros = faltan.slice(1);
        const abierta = g.otro && otros.length > 0;
        const acercar = g.anota.zoom || abierta ? '' : `<button class="pyq-acercar" data-accion="acercar"${g.listo ? '' : ' disabled'}>ACERCAR<small>cuando quieras el zoom</small></button>`;
        const lista = abierta ? `<div class="pyq-suplentes pyq-lista">${otros.map((x) => `<button data-accion="dijo" data-k="${x}"${g.listo ? '' : ' disabled'}><small>${esc(puestoCorto(lugarDe(x)).toUpperCase())}</small>${esc(g.base.duelos[x].a.nombre)}</button>`).join('')}</div>` : '';
        const aOtro = otros.length ? `<button class="pyq-a-otro" data-accion="a-otro" aria-expanded="${abierta}"${g.listo ? '' : ' disabled'}>${abierta ? 'CERRAR' : 'DIJO A OTRO'}</button>` : '';
        der = abierta ? `<p class="formacion-cuenta"><b>¿A QUIÉN DIJO?</b></p>${lista}${aOtro}` : `<p class="formacion-cuenta">${cuentaPuesto}</p>${acercar}<button class="pyq-elegir pyq-dijo" data-accion="dijo" data-k="${i}" style="--club:${ea.color};--letra:${letraDeBoton(ea)}"${g.listo ? '' : ' disabled'}>${insignia(ea)}<span><b>${esc(j?.nombre ?? '')}</b><small>LO DIJO</small></span></button>${aOtro}${suplentes}<div class="formacion-botones pyq-botones"><button class="grande volver" data-accion="volver"${k ? '' : ' disabled'}>${iconoVolver}VOLVER</button><button class="grande sigue" data-accion="terminar"${g.listo ? '' : ' disabled'}>${iconoFin}TERMINAR</button></div>`;
    } else {
        const lugar = lugarDe(k);
        const boton = (cat) => {
            const e = g.base.equipos[cat];
            const j = g.base.duelos[k][cat ? 'b' : 'a'];
            return `<button class="pyq-elegir" data-accion="elegir" data-cat="${cat}" style="--club:${e.color};--letra:${letraDeBoton(e)}"${g.listo ? '' : ' disabled'}>${insignia(e)}<span><b>${esc(j.nombre)}</b><small>${esc(e.nombre)}${e.anio ? ` ${esc(e.anio)}` : ''}</small></span></button>`;
        };
        der = `<p class="formacion-cuenta"><b>DUELO ${k + 1}/${n}</b> <span>${esc(puestoCorto(lugar).toUpperCase())}</span></p>${boton(0)}${boton(1)}<div class="formacion-botones pyq-botones"><button class="grande volver" data-accion="volver"${k ? '' : ' disabled'}>${iconoVolver}VOLVER</button><button class="grande sigue" data-accion="terminar"${g.listo ? '' : ' disabled'}>${iconoFin}TERMINAR</button></div>`;
    }
    document.getElementById('der').innerHTML = der;
}

function guardarLaRonda(g) {
    const a = g.anota;
    if (a.ronda) return;
    const inicio = inicioDePista();
    const seg = (h) => Math.round(h - inicio) / 1000;
    const p = pistaActual();
    const fecha = p?.fecha ?? Date.now();
    const entra = Math.max(0, seg(g.t0));
    const { enVivo, ...deLaRonda } = g.base; // en la ronda guardada ya se sabe cuándo dijo a cada uno
    const base = { ...deLaRonda, entra, ...(a.zoom && !a.zoomSolo ? { zoom: Math.max(deLaRonda.presenta ? entra + PRESENTA : 0, seg(a.zoom)) } : {}) }; // si tocó ACERCAR durante la presentación, se acercó al terminar
    // Cada elección, cuando el hincha lo dijo (el toque, menos lo que tarda el dedo), pero nunca antes de que se vea
    // su duelo.
    const marcas = a.elegidos.map((x) => {
        const toque = seg(x.hora);
        return { k: x.k, cat: x.cat, toque, momento: toque - ADELANTO, movido: false };
    });
    const aciertos = conMomentos(base, marcas);
    const completo = aciertos.length === base.duelos.length;
    const fin = completo ? Math.round(finCompleto(base, aciertos) * 1000) / 1000 : seg(a.fin);
    const eventos = (p?.eventos ?? []).map((e) => ({ ...e }));
    const formato = M.id; // por si en estos segundos se abre el otro formato
    const esta = { estado: 'guardando' };
    a.ronda = esta;
    guardando += 1;
    const finHora = a.fin;
    setTimeout(async () => {
        const audio = conMicrofono() ? audioEntre(inicio - 4000, finHora + 4500) : null;
        if (!juego || juego.anota === a) terminarRondaMicrofono();
        guardando -= 1;
        apagarSiSeFue();
        const ronda = { ...base, id: `${formato}-${fecha}`, fecha, pista: p?.id ?? null, nombre: await nombreNuevo(fecha), aciertos, fin, eventos, video: false };
        try {
            await guardarRonda(conEncuadre(ronda), audio ? comprimirAudio({ ...audio, desde: -4 }) : null);
            Object.assign(esta, { estado: 'guardada', id: ronda.id });
        } catch {
            esta.estado = 'no';
        }
        if (juego === g && g.anota === a) pintarCostados();
    }, Math.max(4600, finHora - performance.now() + 4600));
}
function prepararPista(g) {
    const p = pistaActual();
    if (g.efectos || !p) return;
    g.efectos = { estado: 'armando' };
    archivoDePista(p)
        .catch(() => null)
        .then((archivo) => {
            if (juego !== g || g.efectos?.estado !== 'armando') return;
            g.efectos = archivo ? { estado: 'listo', archivo } : { estado: 'no' };
            pintarCostados();
        });
}

// ---------- Cargar un video ya grabado ----------
// La pantalla de js/cargar-video.js, con los duelos (o los puestos) en orden. En el pan y queso, en cada duelo se toca
// el equipo del que eligió el hincha; en el 11 ideal, LO DIJO cuando nombra al del puesto que va. Todo aparece un poco
// antes de la primera marca (en Rondas se corre con la raya «Aparece»).
export async function cargarVideo(app, ed) {
    const hash = location.hash;
    const fotos = await fotosDe(ed.id).catch(() => new Map());
    if (location.hash !== hash) return; // se fue mientras cargaban las fotos
    const base = rondaDe(ed, fotos);
    const P = deJuego(ed);
    const nF = lugaresDe(ed).length;
    const lugar = (k) => rotuloDe(ed, k);
    const banco = suplentesDe(ed);
    // El lugar en la ronda: el DT va después de los once y, después, los suplentes.
    const indice = (k) => (k === 'dt' ? nF : esSuplente(k) ? nF + (conDTDe(ed) ? 1 : 0) + banco.findIndex((x) => x.id === k) : k);
    const comun = {
        juego: M.id,
        rotulo: M.rotulo,
        volver: { texto: ed.nombre, hash: `#/${M.id}/${ed.id}` },
        cara: (j) => j.foto ?? '',
        queAparece: null,
        termina: true,
        tablero: { ancho: 1920, alto: 1080 },
        preparar: (r) => prepararPanYQueso(r),
        dibujar: (c, t, r) => M.dibujar(c, t, r, r.aciertos)
    };
    if (!M.dos) {
        const lista = P.map(({ k }) => ({ q: k, nombre: base.duelos[indice(k)].a.nombre, detalle: lugar(k), foto: base.duelos[indice(k)].a.foto }));
        const antes = ENTRA_IDEAL + ZOOM_IDEAL + MIN_IDEAL; // lo mínimo que se ve la cancha antes del primero
        // Cada marca dice a quién nombró: { q: su lugar en la edición (0 a 10, 'dt' o el id del suplente) }.
        const quien = (q) => lista.find((x) => String(x.q) === String(q));
        const falta = (marcas) => lista.filter((x) => !marcas.some((m) => String(m.d.q) === String(x.q)));
        const color = base.equipos[0].color, letra = letraDeBoton(base.equipos[0]);
        const botones = (marcas) => {
            const quedan = falta(marcas), va = quedan.find((x) => !esSuplente(x.q));
            // Los demás de la formación, por si nombra a otro antes que al que va (PF, 23/12/2026: «dice un mediocampista, después el
            // delantero y después el mediocampista»).
            return { va, suplentes: quedan.filter((x) => esSuplente(x.q)), otros: quedan.filter((x) => !esSuplente(x.q) && x !== va) };
        };
        const marcar = (x, ctx) => x && ctx.marcar({ q: x.q });
        // La cámara (PF, 23/12/2026), dos marcas más, que se corren y se deshacen como las otras: { camara: 'sigue' }, va al
        // que sigue (antes del primero, es el zoom), y { camara: 'repaso' }, se abre y muestra cómo quedó esa parte.
        const deCamara = (m) => m?.d?.camara;
        const nombrado = (ctx) => ctx.marcas.filter((m) => !deCamara(m) && m.momento <= ctx.t).at(-1);
        const moverCamara = (que, ctx) => {
            const u = nombrado(ctx);
            if (que === 'repaso' && !u) return ctx.avisar('El repaso va después de que nombra a alguien.');
            // Una de cada una por jugador: si ya estaba, se corre hasta acá.
            const i = ctx.marcas.indexOf(u);
            let j = i + 1;
            while (j < ctx.marcas.length && deCamara(ctx.marcas[j])) j++;
            const ya = ctx.marcas.slice(i + 1, j).find((m) => deCamara(m) === que);
            if (ya) ctx.sacar(ya);
            if (!ctx.marcar({ camara: que }) && ya) ctx.marcas.splice(i + 1, 0, ya), ctx.marcas.sort((x, y) => x.momento - y.momento);
        };
        const aQuien = (ctx) => {
            const sigue = ctx.marcas.find((m) => !deCamara(m) && m.momento > ctx.t);
            return (sigue ? quien(sigue.d.q) : botones(ctx.marcas).va)?.nombre ?? '';
        };
        return abrirCargarVideo(app, {
            ...comun,
            lista,
            botones: [],
            // La cancha está entera desde el principio del video (o desde que se marca) y se acerca donde se marca, con ACERCAR en el panel.
            momentos: [
                { id: 'zoom', oculto: true, texto: 'ACERCAR', linea: 'se acerca' },
                base.presenta
                    ? { id: 'cancha', texto: 'ARRANCA LA PRESENTACIÓN', tecla: 'A', linea: 'presentación', que: 'Si no lo marcás, arranca con el video' }
                    : { id: 'cancha', texto: 'APARECE LA CANCHA', tecla: 'A', linea: 'aparece la cancha', que: 'Si no lo marcás, está desde el principio del video' }
            ],
            // Su propio panel: LO DIJO, para el que va, y un botón por cada suplente, que se pueden decir en cualquier momento.
            libre: {
                html: (ctx) => {
                    const { va, suplentes, otros } = botones(ctx.marcas);
                    const botonCamara = () => {
                        const ya = nombrado(ctx), otro = aQuien(ctx);
                        const [que, detalle] = !ya ? ['ACERCAR', otro ? `a ${otro}` : 'la cámara'] : otro ? ['PASAR', `a ${otro}`] : ['ALEJAR', 'la cancha entera'];
                        return `<div class="cat-botones pyq-camaras"><button type="button" class="cat-categoria pyq-camara" data-camara="sigue"><kbd>Z</kbd>${que}<small>${esc(detalle)}</small></button><button type="button" class="cat-categoria pyq-camara" data-camara="repaso"${ya ? '' : ' disabled'}><kbd>R</kbd>REPASO<small>cómo va quedando</small></button></div>`;
                    };
                    const boton = (x, texto, tecla, estilo) => `<button type="button" class="cat-categoria" data-dijo="${esc(x.q)}" style="${estilo}"><kbd>${tecla}</kbd>${texto}<small>${esc(x.nombre)}</small></button>`;
                    return `<div class="cat-botones pyq-marcar">${va ? boton(va, 'LO DIJO', 1, `--club:${color};color:${letra};text-shadow:none`) : ''}${suplentes.map((x, i) => boton(x, 'SUPLENTE', i + 2, '--club:#1b2a21')).join('')}${va || suplentes.length ? '' : '<p class="cat-bloque-nota">Ya están todos. Tocá «Guardar y ajustar».</p>'}</div>${otros.length ? `<div class="pyq-otros"><span>¿Dijo a otro?</span>${otros.map((x) => `<button type="button" class="chip" data-dijo="${esc(x.q)}" title="${esc(x.detalle)}">${esc(x.nombre)}</button>`).join('')}</div>` : ''}${botonCamara()}`;
                },
                tocar: (e, ctx) => (e.target.closest('[data-camara]') ? moverCamara(e.target.closest('[data-camara]').dataset.camara, ctx) : marcar(quien(e.target.closest('[data-dijo]')?.dataset.dijo), ctx)),
                tecla: (k, ctx) => {
                    const que = { z: 'sigue', r: 'repaso' }[k.toLowerCase()];
                    if (que) return moverCamara(que, ctx), true;
                    const { va, suplentes } = botones(ctx.marcas);
                    const x = k === '1' ? va : suplentes[Number(k) - 2];
                    if (!/^[1-6]$/.test(k) || !x) return false;
                    marcar(x, ctx);
                    return true;
                },
                de: (m) => (deCamara(m) ? { texto: deCamara(m) === 'repaso' ? 'repaso' : 'pasa', detalle: 'la cámara', color: '#ffd34d' } : { texto: quien(m.d.q)?.nombre ?? '?', detalle: quien(m.d.q)?.detalle ?? '', color: esSuplente(m.d.q) ? '#FFFFFF' : color }),
                sirve: (m) => Boolean(deCamara(m)) || Boolean(quien(m.d.q)),
                // Las de antes de los suplentes iban de a una, en el orden de la lista.
                deAntes: (m) => (m.tipo === 'si' && lista[m.k] ? { q: lista[m.k].q } : null)
            },
            textos: {
                bajada: `Para un video que ya grabaste. Lo mirás con la cancha al lado: arranca ${base.presenta ? 'con la presentación, queda entera' : 'entera'} y se acerca donde vos querés. Cada vez que el hincha nombra al del puesto que va, tocás LO DIJO: la cámara se queda con él hasta el que sigue y, al terminar cada parte, repasa cómo quedó. Después lo ajustás en Rondas y armás el video.`,
                nota: 'Son los puestos en el orden de la cámara: el arquero, el lateral derecho, los centrales, el lateral izquierdo, los volantes y los delanteros. Si nombra a otro antes, tocás su nombre y listo.',
                paso1: `Cuando nombra al que va, LO DIJO${banco.length ? '; si es un suplente, el suyo' : ''}. La cámara se queda con él y pasa sola al que sigue; si querés manejarla vos, los amarillos`,
                va: (marcas) => {
                    const { va, suplentes } = botones(marcas);
                    return va ? `Ahora va: ${va.nombre}` : suplentes.length ? 'Falta el suplente' : 'Están todos';
                },
                teclas: `<kbd>Z</kbd> la cámara va al que sigue · <kbd>R</kbd> repaso · <kbd>1</kbd> lo dijo${banco.length ? ' · <kbd>2</kbd> el suplente' : ''}`,
                sola: () => 'Si no la marcás, termina 3 s después del último'
            },
            ronda: ({ aciertos, final, momentos }) => {
                const marcas = [];
                // El zoom de lo que se estaba marcando antes de que fuera una marca más.
                const todas = [...aciertos, ...(Number.isFinite(momentos?.zoom) ? [{ d: { camara: 'sigue' }, momento: momentos.zoom }] : [])].sort((x, y) => x.momento - y.momento);
                let zoom;
                for (const a of todas) {
                    const u = marcas.at(-1);
                    if (deCamara(a) === 'repaso') u && (u.repaso ??= a.momento);
                    else if (deCamara(a)) u ? (u.pasa ??= a.momento) : (zoom ??= a.momento);
                    else if (quien(a.d.q)) marcas.push({ k: indice(quien(a.d.q).q), cat: 0, toque: a.toque, momento: a.momento, movido: false });
                }
                const primera = marcas.length ? Math.min(...marcas.map((x) => x.momento)) : Infinity;
                // Con presentación, tiene que entrar antes de que la cámara se acerque (si hay lugar).
                const conPres = Math.min(primera - ZOOM_IDEAL - MIN_IDEAL, zoom ?? Infinity) - PRESENTA_MIN;
                const r = { ...base, entra: Math.max(0, Math.min(momentos?.cancha ?? 0, base.presenta && conPres >= 0 ? conPres : primera - antes)), ...(Number.isFinite(zoom) ? { zoom } : {}) };
                r.aciertos = momentosIdeal(r, marcas);
                r.fin = r.aciertos.length === lista.length ? Math.max(final < 1e8 ? final : 0, finCompleto(r, r.aciertos)) : final;
                return r;
            }
        });
    }
    const lista = P.map(({ k }) => {
        const d = base.duelos[indice(k)];
        return { nombre: `${d.a.nombre} o ${d.b.nombre}`, detalle: lugar(k), foto: d.a.foto };
    });
    const presentacion = inicioDuelos({ ...base, entra: 0 });
    return abrirCargarVideo(app, {
        ...comun,
        lista,
        botones: base.equipos.map((e, cat) => ({ cat: cat ? 'b' : 'a', texto: e.nombre, color: e.color, tecla: String(cat + 1) })),
        textos: {
            bajada: 'Para un video que ya grabaste. Lo mirás con la cancha al lado y, en cada duelo, cuando el hincha elige, tocás el equipo del que eligió. Después lo ajustás en Rondas y armás el video.',
            nota: 'Son los duelos en orden, del arquero a los delanteros (y el DT al final, si va).',
            paso1: 'Cuando el hincha elige, tocá su equipo; si termina antes, TERMINÓ',
            sola: () => 'Si no la marcás, termina 3 s después del último',
            tecla: 'el equipo que eligió'
        },
        ronda: ({ aciertos, final }) => {
            const marcas = aciertos.map((a) => ({ k: a.k, cat: a.tipo === 'b' ? 1 : 0, toque: a.toque, momento: a.momento, movido: false }));
            const primera = marcas.length ? marcas[0].momento : presentacion + 1.9;
            const r = { ...base, entra: Math.max(0, Math.round((primera - 1.9 - presentacion) * 100) / 100) };
            r.aciertos = conMomentos(r, marcas);
            const todos = r.aciertos.length === r.duelos.length;
            r.fin = todos ? Math.max(final, finCompleto(r, r.aciertos)) : final;
            return r;
        }
    });
}
