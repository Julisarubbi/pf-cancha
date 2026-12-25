// Los formatos de categorías: en la pantalla del video, las marcas y lo que se toca (marcar, deshacer, el teclado, guardar).
// Es una parte de js/categorias.js, que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la base (js/categorias-base.js) y
// de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { cambiarVelocidad } from './velocidad.js';
import { seg, entraPrimero } from './motor-magenta.js';
import { ritmoDe } from './cuadros.js';
import { ESPERA } from './categorias-video.js';
import { guardarFoto, guardarRonda, comprimirAudio } from './rondas.js';
import { recordarCamara } from './camara.js';
import * as GR from './grilla-video.js';
import * as PI from './piramide-video.js';
import { esc, seg1, s, v, tcCorto, anotar, MARGEN, pantalla } from './categorias-base.js';
import { palabrasJuego, src, nombreDe, cargarFotos, achicarFoto } from './categorias-fotos.js';
import { ronda, pintarElegir } from './categorias-paso1.js';
import { palabraDeMarca, M } from './categorias-motores.js';
import { colorDe, pintarPool, ahora, irA, CUADRO, cambiarSoloSonido, acercar, marcasDeLinea, duracion } from './categorias-pantalla-video.js';
import { guardar } from './categorias-elegido.js';

// ---------- Las marcas del video y lo que se toca ----------
function pintarMarcas() {
    if (!v) return;
    const r = ronda();
    const n = r.items.length;
    const k = v.marcas.length;
    const caja0 = document.getElementById('cat-ahora');
    if (caja0) {
        caja0.innerHTML = M().htmlAhoraVa(k, n, r);
    }
    const palabras = palabrasJuego();
    const caja = document.getElementById('cat-marcas');
    if (caja) {
        caja.innerHTML = v.marcas.map((a) => `<button class="ronda-acierto" data-ir="${a.momento}" style="--club:${colorDe(a.cat)}"><b>${esc(r.items[a.i].nombre)}</b><small>${esc(palabraDeMarca(r, a))} · ${tcCorto(a.momento)}</small></button>`).join('');
    }
    const pres = document.getElementById('cat-pres');
    if (pres) {
        const pasan = M().cuantosPasan(r), total = r.presentacion.length;
        const cuantos = total ? (pasan === total ? `pasan los ${total}` : `pasan ${pasan} de los ${total} (los prendidos; tocá uno apagado y pasa también)`) : 'no pasa ninguno';
        const primero = M().comoQuedaElPrimero(r);
        pres.textContent = !total
            ? `Sin presentación: ${M().sinPresentacionEs}. Para ponerla, tocá «Poner la presentación» o sumá alguno de abajo.`
            : !r.aciertos.length
            ? (v.desde == null
                ? `Ahora van solos: van a pasar justo antes de la primera respuesta. Si querés que empiecen en otro momento, llevá el video hasta ahí y tocá «Acá arrancan».`
                : `Empiezan a pasar en ${tcCorto(v.desde)}. Cuántos pasan depende de cuándo conteste el hincha la primera: van los que entren.`)
            : v.desde == null
                ? `Van solos: ${cuantos} y ${primero} ${seg1(ESPERA)} antes de que el hincha conteste.`
                : `Empiezan a pasar en ${tcCorto(v.desde)}: ${cuantos} y ${primero} en ${tcCorto(M().tiempos(r).llega[0])}.`;
    }
    pintarPool();
    // Con la presentación o sin ella: un toque saca a todos o los vuelve a poner.
    const sinPres = document.getElementById('cat-sin-pres');
    if (sinPres) sinPres.textContent = s.presentacion.length ? 'Sin presentación (sacar a todos)' : 'Poner la presentación (todos)';
    const presBotones = document.getElementById('cat-pres-botones');
    if (presBotones) presBotones.hidden = !s.presentacion.length;
    const sola = document.getElementById('cat-sola');
    if (sola) sola.disabled = v.desde == null;
    document.querySelectorAll('.cat-categoria').forEach((b) => (b.disabled = k >= n));
    // Los botones de lo que va ahora, si el formato los cambia (la pirámide: a los de arriba, APARECE ARRIBA).
    const propios = M().botonesAhora?.(r, k);
    document.querySelectorAll('.cat-categoria').forEach((b) => {
        const c = Number(b.dataset.cat);
        b.hidden = !!propios && propios[c] == null;
        b.innerHTML = `<kbd>${c + 1}</kbd>${esc(propios?.[c] ?? palabras[c])}`;
    });
    pintarArriba();
    const notaAchica = document.getElementById('cat-achica-nota');
    if (notaAchica) notaAchica.textContent = Number.isFinite(v.achica)
        ? `El jugador arranca grande y se achica en ${tcCorto(v.achica)}. Tocalo de nuevo para correrlo; «Deshacer» lo saca.`
        : 'Tocalo cuando dice «top 100»: el jugador arranca grande al lado de la pirámide y ahí se achica a su lugar. Si no lo tocás, arranca chico.';
    const ap = document.getElementById('cat-aparece');
    if (ap) ap.disabled = k >= n;
    const g = document.getElementById('cat-guardar');
    if (g) {
        g.disabled = !k || !v.audio;
        g.textContent = k && k < n ? `GUARDAR ${k === 1 ? 'EL PRIMERO' : `LOS ${k}`} Y AJUSTAR` : 'GUARDAR Y AJUSTAR';
    }
    const co = document.getElementById('cat-cortar');
    if (co) co.disabled = !k || !v.audio;
    const gr = document.getElementById('cat-grafica');
    if (gr) gr.textContent = v.grafica ? 'Ocultar gráfica' : 'Ver gráfica';
    const escala = Math.round(v.encuadre.escala * 100), posY = Math.round(v.encuadre.posY);
    const resumen = document.getElementById('cat-encuadre-resumen');
    if (resumen) resumen.textContent = escala === 100 && posY === 0 ? 'como viene' : `escala ${escala} % · posición Y ${posY}`;
    const ce = document.getElementById('cat-escala'), cy = document.getElementById('cat-posy');
    if (ce && document.activeElement !== ce) ce.value = String(escala);
    if (cy && document.activeElement !== cy) cy.value = String(posY);
    v.dibujado = '';
}

// La pirámide: los de arriba, en el orden en que van (el 1 en la punta, el 2 a la izquierda, el 3 a la derecha), con
// cuándo aparece cada uno y para cambiarle la gráfica o sacarlo (PF, 16/12/2026: «si me equivoqué de gráfica…»).
function pintarArriba() {
    const caja = document.getElementById('cat-arriba');
    if (!caja) return;
    const arriba = s.juego.map((n, j) => ({ n, j })).filter(({ n }) => !PI.esEscalon({ nombre: nombreDe(n) }));
    caja.innerHTML = `${arriba.length
        ? arriba.map(({ n, j }, k) => {
            const a = v.marcas[j];
            return `<div class="cat-arriba-fila">
  <span class="cat-arriba-num">${k + 1}</span><img src="${src(n)}" alt="">
  <span class="cat-arriba-datos"><b title="${esc(nombreDe(n))}">${esc(nombreDe(n))}</b><small>${a ? `aparece en ${tcCorto(a.momento)}` : j === v.marcas.length ? 'va ahora: APARECE ARRIBA (1)' : 'todavía no'}</small></span>
  <span class="cat-arriba-botones"><button class="ronda-chico" data-mover-arriba="${esc(n)}|-1" aria-label="Subir" title="Que vaya antes"${k ? '' : ' disabled'}>↑</button><button class="ronda-chico" data-mover-arriba="${esc(n)}|1" aria-label="Bajar" title="Que vaya después"${k < arriba.length - 1 ? '' : ' disabled'}>↓</button><label class="ronda-chico" title="Cambiarle la gráfica">Cambiar<input type="file" accept="image/*" data-cambiar-arriba="${esc(n)}" hidden></label><button class="ronda-chico" data-sacar-arriba="${esc(n)}" title="Sacarlo">Sacar</button></span>
</div>`;
        }).join('')
        : ''}<p class="ronda-explica">${arriba.length ? 'En el orden en que los nombra: el 1 va en la punta, el 2 a la izquierda y el 3 a la derecha. Con ↑ ↓ cambiás el orden (las marcas quedan donde están).' : 'Si al final nombra a los de arriba (el top 3), sumalos acá, en el orden en que los nombra.'}</p>`;
}
// Cambia de lugar a uno de arriba con el de al lado: las marcas quedan en su momento, cambia quién aparece en cada una.
function moverArriba(n, paso) {
    const j = s.juego.indexOf(n), k = j + paso;
    if (j < 0 || k < 0 || k >= s.juego.length || PI.esEscalon({ nombre: nombreDe(s.juego[k]) })) return;
    [s.juego[j], s.juego[k]] = [s.juego[k], s.juego[j]];
    guardar();
    M().preparar(ronda()).then(() => v && (v.dibujado = '')).catch(() => {});
    pintarMarcas();
}
// Saca a uno de arriba: con su marca, si ya la tenía (las de los que siguen quedan, corridas un lugar).
function sacarArriba(n) {
    const j = s.juego.indexOf(n);
    if (j < 0 || !confirm(`¿Sacar a ${nombreDe(n)} de los de arriba?`)) return;
    if (j < v.marcas.length) {
        v.marcas.splice(j, 1);
        v.marcas.forEach((a, k) => (a.i = k));
    }
    s.juego.splice(j, 1);
    guardar();
    M().preparar(ronda()).then(() => v && (v.dibujado = '')).catch(() => {});
    pintarMarcas();
}
// Le cambia la gráfica (y el nombre, el del archivo nuevo) a uno de arriba: la marca queda como estaba.
async function cambiarArriba(n, archivo) {
    try {
        const foto = await achicarFoto(archivo, true);
        await guardarFoto(n, foto, { nombre: archivo.name.replace(/\.[^.]+$/, '').trim() || nombreDe(n), fecha: Date.now() });
        await cargarFotos();
    } catch {
        alert('No se pudo abrir esa imagen.');
        return;
    }
    M().preparar(ronda()).then(() => v && (v.dibujado = '')).catch(() => {});
    pintarMarcas();
}

function marcar(cat) {
    const r = ronda();
    const k = v.marcas.length;
    if (k >= r.items.length) return;
    if (M().botonesAhora?.(r, k) && M().botonesAhora(r, k)[cat] == null) return; // ese botón no va con este
    const momento = Math.round(Math.max(M().minimoRespuesta(r, k), ahora()) * 60) / 60;
    const pasaban = pasanAhora(r);
    v.marcas.push({ i: k, cat, toque: momento, momento, movido: false });
    if (k === 0 && v.desde != null && r.desde != null) hacerLugarEnLaPresentacion(pasaban); // la primera respuesta no saca a nadie de la presentación
    const b = document.querySelector(`.cat-categoria[data-cat="${cat}"]`);
    if (b) {
        b.classList.remove('toco');
        void b.offsetWidth;
        b.classList.add('toco');
    }
    pintarMarcas();
}

// Deshace lo último: si el escudo que va ahora ya tenía marcado cuándo aparece, eso; si no, la última respuesta.
// SE ACHICA (P), en la pirámide: el jugador grande de la presentación se achica y va a su lugar en este momento (antes
// de la primera respuesta). Tocándolo de nuevo, se corre.
function achicaAhora() {
    if (!M().achica) return;
    const [min, max] = PI.limitesAchica(ronda());
    v.achica = Math.round(Math.max(min, Math.min(max, ahora())) * 60) / 60;
    pintarMarcas();
}

function deshacer() {
    const k = v.marcas.length;
    if (!k && Number.isFinite(v.achica)) {
        delete v.achica;
        return pintarMarcas();
    }
    if (k > 0 && Number.isFinite(v.aparece[k])) delete v.aparece[k];
    else if (k && Number.isFinite(v.marcas[k - 1].vuelve)) delete v.marcas[k - 1].vuelve;
    else if (k && Number.isFinite(v.marcas[k - 1].otro)) delete v.marcas[k - 1][[...GR.OTROS].reverse().find((q) => Number.isFinite(v.marcas[k - 1][q]))];
    else if (k) v.marcas.pop();
    else return;
    pintarMarcas();
}

// Entre qué segundos puede aparecer el escudo k: después de que el anterior empezó a ir a su franja y (si ya tiene
// respuesta) a tiempo para llegar al centro antes de ella.
function limitesApareceVideo(r, k) {
    return M().limitesAparece(r, k);
}

// APARECE (A): el escudo que va ahora empieza a entrar en este momento. El primero entra al final de la presentación,
// así que para él se corre la presentación (arranca lo que haga falta antes, para que pasen todos los elegidos).
function apareceAhora() {
    if (M().sinAparece) return;
    const r = ronda();
    const k = v.marcas.length;
    if (k >= r.items.length) return;
    const t = ahora();
    if (k === 0 && !M().primeroPasa) {
        v.desde = Math.round(Math.max(0, t - seg(Math.max(0, entraPrimero(r.presentacion.length))) * ritmoDe(r)) * 60) / 60;
        v.primero = t;
    } else {
        const [min] = limitesApareceVideo(r, k);
        const pasaban = pasanAhora(r);
        v.aparece[k] = Math.round(Math.max(min, t) * 60) / 60;
        if (k === 0) hacerLugarEnLaPresentacion(pasaban); // los que pasaban, siguen pasando
    }
    const b = document.getElementById('cat-aparece');
    if (b) {
        b.classList.remove('toco');
        void b.offsetWidth;
        b.classList.add('toco');
    }
    pintarMarcas();
}

// VUELVE (V): el último que contestó vuelve a su lugar en este momento (solo en los formatos que lo tienen).
function vuelveAhora() {
    const k = v.marcas.length - 1;
    if (k < 0 || !M().limitesVuelve) return;
    const [min, max] = M().limitesVuelve(ronda(), k);
    v.marcas[k].vuelve = Math.round(Math.max(min, Math.min(max, ahora())) * 60) / 60;
    const b = document.getElementById('cat-vuelve');
    if (b) {
        b.classList.remove('toco');
        void b.offsetWidth;
        b.classList.add('toco');
    }
    pintarMarcas();
}

// OTRO JUGADOR (O): el último que contestó nombró a uno más del mismo país; desde acá aparecen todos juntos. Cada vez
// se suma uno (hasta 4 en total).
function otroAhora() {
    const k = v.marcas.length - 1;
    if (k < 0 || !M().limitesOtro || v.marcas[k].cat !== 0) return;
    const j = GR.otrosDe(ronda(), v.marcas[k]).length;
    if (j >= GR.OTROS.length) return;
    const [min, max] = M().limitesOtro(ronda(), k, j);
    v.marcas[k][GR.OTROS[j]] = Math.round(Math.max(min, Math.min(max, ahora())) * 60) / 60;
    M().preparar(ronda()).then(() => v && (v.dibujado = '')).catch(() => {});
    const b = document.getElementById('cat-otro');
    if (b) {
        b.classList.remove('toco');
        void b.offsetWidth;
        b.classList.add('toco');
    }
    pintarMarcas();
}

function presentacionAca() {
    const [min, max] = M().limitesPresentacion(ronda());
    v.desde = Math.round(Math.max(min, Math.min(max, ahora())) * 60) / 60;
    pintarMarcas();
}

function saltar(d) {
    v.video?.pause();
    irA(ahora() + d);
    v.video?.oir?.(); // en «Solo el sonido», un pedacito del momento al que llegó
}

function alternar() {
    const video = v?.video;
    if (!video) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
}

function tocarVideo(e) {
    tocarVideoAdentro(e);
    anotar();
}
function tocarVideoAdentro(e) {
    if (!v) return;
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    const cat = e.target.closest('[data-cat]')?.dataset.cat;
    const salto = e.target.closest('[data-saltar]')?.dataset.saltar;
    const ir = e.target.closest('[data-ir]')?.dataset.ir;
    const zoom = e.target.closest('[data-zoom]')?.dataset.zoom;
    const pool = e.target.closest('[data-pool]')?.dataset.pool;

    e.target.closest('button')?.blur(); // que Espacio no vuelva a tocar el último botón
    if (e.target.closest('[data-volver]')) {
        if (v.marcas.length && !confirm('¿Volver a los escudos? Se pierden las marcas de este video.')) return;
        pantalla.salirDeCategorias();
        return pintarElegir();
    }
    if (cat !== undefined) marcar(Number(cat));
    else if (salto) saltar(salto.endsWith('c') ? (salto[0] === '-' ? -1 : 1) * CUADRO() : Number(salto));
    else if (zoom) acercar(Number(zoom));
    else if (pool) {
        // Prendido (pasa): se saca. Apagado (no pasa, porque no entra en el tiempo o porque no estaba): pasa, y si no
        // entra, la presentación arranca antes, lo justo.
        const k = s.presentacion.indexOf(pool);
        const pasan = M().cuantosPasan(ronda());
        if (k >= 0 && k < pasan) s.presentacion.splice(k, 1);
        else if (k >= 0 || s.juego.indexOf(pool) > (M().primeroPasa ? -1 : 0)) {
            if (k >= 0) s.presentacion.splice(k, 1);
            s.presentacion.splice(pasan, 0, pool);
            hacerLugarEnLaPresentacion(pasan + 1);
        }
        guardar();
        M().preparar(ronda()).then(() => v && (v.dibujado = '')).catch(() => {});
        pintarMarcas();
    } else if (ir !== undefined && v.video) irA(Number(ir));
    else if (accion === 'play') alternar();
    else if (accion === 'velocidad') cambiarVelocidad(v.video);
    else if (accion === 'ver') cambiarSoloSonido();
    else if (accion === 'deshacer') deshacer();
    else if (accion === 'aparece') apareceAhora();
    else if (accion === 'achica') achicaAhora();
    else if (e.target.closest('[data-sacar-arriba]')) sacarArriba(e.target.closest('[data-sacar-arriba]').dataset.sacarArriba);
    else if (e.target.closest('[data-mover-arriba]')) {
        const [n, paso] = e.target.closest('[data-mover-arriba]').dataset.moverArriba.split('|');
        moverArriba(n, Number(paso));
    }
    else if (accion === 'vuelve') vuelveAhora();
    else if (accion === 'otro') otroAhora();
    else if (accion === 'presentacion') presentacionAca();
    else if (accion === 'sin-pres') {
        if (s.presentacion.length) {
            s.presentacion = [];
            v.desde = null;
        } else {
            s.presentacion = M().sinPresentacion ? [] : M().primeroPasa ? [...s.juego] : s.juego.slice(1);
            hacerLugarEnLaPresentacion(s.presentacion.length);
        }
        guardar();
        M().preparar(ronda()).then(() => v && (v.dibujado = '')).catch(() => {});
        pintarMarcas();
    } else if (accion === 'sola') {
        v.desde = null;
        pintarMarcas();
    } else if (accion === 'grafica') {
        v.grafica = !v.grafica;
        pintarMarcas();
    } else if (accion === 'guardar') guardarYAjustar();
    else if (accion === 'cortar') guardarYAjustar({ cortar: true });
}

function volverA(paso) {
    if (!v?.historia || paso < 0 || paso >= v.historia.length) return;
    v.paso = paso;
    const e = JSON.parse(v.historia[paso]);
    Object.assign(v, { marcas: e.marcas, aparece: e.aparece, desde: e.desde, primero: e.primero });
    s.presentacion = e.presentacion;
    guardar();
    v.dibujado = '';
    pintarMarcas();
}

// ↑ y ↓: a la marca anterior o a la siguiente (como «último» y «siguiente punto de corte» en CapCut).
function aLaMarca(sentido) {
    const t = ahora();
    const ts = [...new Set(marcasDeLinea().map((mk) => Math.round(mk.t * 60) / 60))].sort((a, b) => a - b);
    const destino = sentido < 0 ? ts.filter((x) => x < t - 0.5 / 60).pop() : ts.find((x) => x > t + 0.5 / 60);
    if (destino !== undefined) {
        v.video?.pause();
        irA(destino);
    }
}

export function teclas(e) {
    if (v && (e.metaKey || e.ctrlKey) && !e.altKey && !e.target.closest?.('input, textarea, select')) {
        if (e.key.toLowerCase() === 'z') {
            e.preventDefault();
            anotar();
            return volverA(v.paso + (e.shiftKey ? 1 : -1));
        }
        // ⌘+ y ⌘−: acercar y alejar la línea de tiempo (no la página).
        if (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '_') {
            e.preventDefault();
            return acercar(e.key === '-' || e.key === '_' ? 1 : -1);
        }
    }
    if (!v || e.metaKey || e.ctrlKey || e.altKey) return;
    teclasDelVideo(e);
    anotar();
}
function teclasDelVideo(e) {
    if (e.target.closest?.('input, textarea, select')) return;
    const n = palabrasJuego().length;
    if (/^[1-9]$/.test(e.key) && Number(e.key) <= n) {
        e.preventDefault();
        marcar(Number(e.key) - 1);
    } else if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        deshacer();
    } else if ((e.key === 'v' || e.key === 'V') && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        cambiarVelocidad(v.video);
    } else if (e.key === ' ') {
        e.preventDefault();
        alternar();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        saltar((e.shiftKey ? 1 : CUADRO()) * (e.key === 'ArrowLeft' ? -1 : 1));
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        aLaMarca(e.key === 'ArrowUp' ? -1 : 1);
    } else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        v.video?.pause();
        irA(e.key === 'Home' ? 0 : duracion());
    } else if ((e.key === 'p' || e.key === 'P') && M().achica) {
        e.preventDefault();
        achicaAhora();
    } else if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        presentacionAca();
    } else if (e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        apareceAhora();
    } else if ((e.key === 'o' || e.key === 'O') && M().limitesOtro) {
        e.preventDefault();
        otroAhora();
    } else if ((e.key === 'v' || e.key === 'V') && M().limitesVuelve) {
        e.preventDefault();
        vuelveAhora();
    } else if (e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        v.grafica = !v.grafica;
        pintarMarcas();
    }
}

// Sin límite de cuántos pasan (PF, 15/12/2026: «que no me limite cuántos pongo; después veo si queda bien»): al
// prender uno que no entra en el tiempo, la presentación arranca antes, lo justo para que pasen `cuantos` (no antes del
// principio del video). Y lo mismo al marcar cuándo aparece (o contesta) el primero: los que pasaban siguen pasando,
// aunque quede más pegado; nunca se cae uno de la presentación por eso.
// Cuántos pasan ahora, si ya se sabe (si el primero todavía no tiene cuándo crecer o contestar, no hay tope: null).
function pasanAhora(r) {
    return Number.isFinite(M().tiempos(r).entra[0]) ? M().cuantosPasan(r) : null;
}
function hacerLugarEnLaPresentacion(cuantos) {
    if (cuantos == null) return;
    if (v?.desde == null) return; // van solos: ya arrancan lo antes que haga falta
    while (v.desde > 0 && M().cuantosPasan(ronda()) < cuantos) v.desde = Math.max(0, Math.round((v.desde - 1 / 60) * 60) / 60);
    v.dibujado = '';
}

// Guarda la ronda con el audio del video (desde un rato antes de la presentación hasta un rato después de la última
// respuesta) y la abre en la pantalla de marcar.
// `cortar`: en vez de a la ronda, va directo a cortar el video con la gráfica puesta (js/camara-pantalla.js).
async function guardarYAjustar({ cortar = false } = {}) {
    if (!v?.audio || !v.marcas.length) return;
    v.video?.pause();
    const completa = ronda();
    const k = v.marcas.length;
    const r = { ...completa, items: M().todos ? completa.items : completa.items.slice(0, k) }; // la grilla, entera
    const ti = M().tiempos(r);
    const ultimo = Math.max(...r.aciertos.map((a) => a.momento));
    const { frecuencia, muestras } = v.audio;
    const desde = Math.max(0, Math.floor(Math.min(ti.desde, r.aciertos[0].momento) - MARGEN));
    const hasta = Math.min(muestras.length / frecuencia, ultimo + MARGEN);
    const audio = comprimirAudio({ muestras: muestras.subarray(Math.round(desde * frecuencia), Math.round(hasta * frecuencia)), frecuencia, desde });
    const fecha = Date.now();
    delete r.aparece; // lo que quedó marcado va en cada respuesta (a.aparece)
    const guardada = {
        ...r,
        id: `${r.juego}-${fecha}`,
        fecha,
        nombre: M().lugarDeRonda(),
        origen: 'video',
        archivo: v.archivo.name,
        pista: null,
        fin: ultimo,
        eventos: [],
        video: false
    };
    const boton = document.getElementById('cat-guardar');
    if (boton) {
        boton.disabled = true;
        boton.textContent = 'GUARDANDO…';
    }
    try {
        await guardarRonda(guardada, audio);
    } catch {
        if (boton) {
            boton.disabled = false;
            boton.textContent = 'GUARDAR Y AJUSTAR';
        }
        const caja = document.getElementById('cat-estado');
        if (caja) caja.innerHTML = '<span class="rojo">No se pudo guardar la ronda en este navegador (¿falta lugar?).</span>';
        return;
    }
    recordarCamara(guardada.id, v.archivo); // para ponerle la gráfica encima sin volver a elegirlo
    pantalla.salirDeCategorias();
    location.hash = `#/rondas/${encodeURIComponent(guardada.id)}${cortar ? '/camara' : ''}`;
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./categorias-base.js).
Object.assign(pantalla, { pintarMarcas, cambiarArriba, limitesApareceVideo, tocarVideo, teclas, pasanAhora, hacerLugarEnLaPresentacion });
