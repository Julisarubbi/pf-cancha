// Rondas: lo que se toca (los botones, el cursor, las marcas).
// Es una parte de la pantalla de Rondas (js/rondas-pantalla.js), que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la
// base (js/rondas-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { rondaALaPapelera, avisarBorrado, DIAS_EN_PAPELERA } from './papelera.js';
import { DE_ENTRADA } from './rondas.js';
import { juegoDe } from './juegos-ronda.js';
import { compartirArchivo, bajarArchivo } from './sonidos.js';
import { CLAVE_EFECTOS, conEfectosAlEscuchar, duracionDeRonda, inicioDe, m, abrirTab, sePuedeMover, extrasDe, enLimites, antesDe, CUADRO, ventanaCerca, pantalla } from './rondas-base.js';
import { pintarFotos, abrirMoverFoto, moverFotoRonda, ponerFoto, nombresAbajo, pintarEfectos } from './rondas-fotos.js';
import { deshacer, guardarMarcas, acercarOnda, correrExtra, escuchar } from './rondas-deshacer.js';
import { reproducir, parar, marcarAhora } from './rondas-escuchar.js';
import { dibujarTodo, pintarAciertos, pintarExtra } from './rondas-vista.js';
import { tocarPresentacion, ponerCampo } from './rondas-presentacion.js';
import { cartelAca, ponerCarteles, vestirRonda, traerAspecto, tocarEntrada, tocarFinal, tocarFlechas, ponerTransicion, ponerTono, elegirOpcion, ponerMedio, sacarMarca, moverPresentacion, CLAVE_FORMATO } from './rondas-led.js';
import { pintarSalida, armarVideo } from './rondas-video.js';
import { exportar } from './rondas-lista.js';
import { cartelAviso, cartelPregunta } from './cartel.js';

// ---------- Lo que se toca ----------
export async function tocar(e) {
    if (!m) return;
    const tab = e.target.closest('[data-tab]')?.dataset.tab;
    if (tab) return abrirTab(tab);
    if (e.target.closest('#ronda-deshacer')) return deshacer();
    if (e.target.closest('#ronda-rehacer')) return deshacer(true);
    const lupa = e.target.closest('[data-lupa]')?.dataset.lupa;
    if (lupa) return acercarOnda(Number(lupa));
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    const cursor = e.target.closest('[data-cursor]')?.dataset.cursor;
    const elegir = e.target.closest('[data-sel]')?.dataset.sel;
    const opcion = e.target.closest('[data-opcion]')?.dataset.opcion;
    const presentacion = e.target.closest('[data-presentacion]')?.dataset.presentacion;
    const extra = e.target.closest('[data-extra]')?.dataset.extra;
    const transicion = e.target.closest('[data-transicion]')?.dataset.transicion;
    const cero = e.target.closest('[data-campo-cero]')?.dataset.campoCero;
    const pres = e.target.closest('[data-pres],[data-pres-quitar],[data-pres-sumar],[data-pres-elegir]');
    if (pres && !m.armando) {
        if (pres.dataset.presQuitar !== undefined) return tocarPresentacion('quitar', Number(pres.dataset.presQuitar));
        if (pres.dataset.presElegir !== undefined) return tocarPresentacion('elegir', Number(pres.dataset.presElegir));
        if (pres.dataset.presSumar !== undefined) return tocarPresentacion('agregar', 0, pres.dataset.presSumar);
        return tocarPresentacion(pres.dataset.pres);
    }
    if (m.armando && accion !== 'ahora') return;
    const formato = e.target.closest('[data-formato]')?.dataset.formato;
    if (formato) {
        try {
            localStorage.setItem(CLAVE_FORMATO, formato);
        } catch {
            /* queda hasta salir */
        }
        m.error = '';
        return pintarSalida();
    }
    if (cero === 'encuadre') {
        ponerCampo('escala', Math.round((juegoDe(m.ronda).encuadre?.normal?.escala ?? DE_ENTRADA[m.ronda.juego] ?? 1) * 100));
        return ponerCampo('posY', 0);
    }
    if (cero === 'tonos') return ponerTono(null);
    const cartel = e.target.closest('[data-cartel-aca],[data-cartel-sacar],[data-cartel-queda]');
    if (cartel && juegoDe(m.ronda).carteles) {
        const lista = (m.ronda.carteles ?? []).map((x) => ({ ...x }));
        const d = cartel.dataset;
        if (d.cartelSacar !== undefined) lista.splice(Number(d.cartelSacar), 1);
        else {
            const [i, cual] = (d.cartelAca ?? `${d.cartelQueda}:hasta`).split(':');
            if (!lista[i]) return;
            lista[i][cual] = d.cartelQueda === undefined ? m.t : null;
        }
        parar();
        return ponerCarteles(lista);
    }
    if (transicion !== undefined) return ponerTransicion(transicion);
    const flechaQue = e.target.closest('[data-flechas-ronda]')?.dataset.flechasRonda;
    if (flechaQue && juegoDe(m.ronda).flechas) return tocarFlechas(flechaQue, e.target.closest('[data-flecha-de]')?.dataset.flechaDe);
    const entrada = e.target.closest('[data-entrada]')?.dataset.entrada;
    if (entrada && juegoDe(m.ronda).entrada) return tocarEntrada(entrada);
    const final = e.target.closest('[data-final]')?.dataset.final;
    if (final && juegoDe(m.ronda).final) return tocarFinal(final);
    if (e.target.closest('[data-final-mas]') && juegoDe(m.ronda).final?.mas) return tocarFinal(null);
    const retoque = e.target.closest('[data-retoque]')?.dataset.retoque;
    if (retoque && juegoDe(m.ronda).retoques) return void vestirRonda({ [juegoDe(m.ronda).retoques.opciones.campo]: retoque });
    if (e.target.closest('[data-traer-aspecto]') && juegoDe(m.ronda).aspecto) return traerAspecto();
    if (extra !== undefined) {
        if (!sePuedeMover()) return;
        parar();
        const [que, como] = extra.split(':'), esa = extrasDe(juegoDe(m.ronda)).find((x) => x.que === que);
        if (como === 'solo') {
            const deRonda = esa?.campo;
            if (deRonda) delete m.ronda[deRonda];
            else delete m.ronda.aciertos[m.sel][que];
            // Las que no pueden quedar sin esta (en la grilla, sin el segundo jugador no hay tercero ni cuarto).
            for (const q of esa?.tambien ?? []) delete m.ronda.aciertos[m.sel][q];
            m.ronda.aciertos[m.sel].movido = true;
            pintarExtra();
        } else {
            correrExtra(que, m.t);
        }
        guardarMarcas();
        m.ventana = null;
        if (esa?.rehace) {
            m.video = null;
            m.efectos = null;
            juegoDe(m.ronda).preparar(m.ronda).then(() => (pintarFotos(), pintarSalida(), dibujarTodo())).catch(() => {});
        }
        return dibujarTodo();
    }
    if (e.target.closest('[data-medio]')) return ponerMedio();
    if (opcion !== undefined || presentacion !== undefined) {
        if (m.modo === 'marcar') return;
        return opcion !== undefined ? elegirOpcion(Number(opcion)) : moverPresentacion(presentacion);
    }
    const nombres = e.target.closest('[data-nombres-ronda]')?.dataset.nombresRonda;
    if (nombres) return void nombresAbajo(nombres === 'si');
    if (e.target.closest('[data-sumar-arriba]')) {
        // La pirámide: uno de arriba que no se subió antes; su marca va donde está el cursor y después se corre.
        if (m.ronda.aciertos.length < m.ronda.items.length) return cartelAviso('Primero marcá todos los escalones.');
        m.fotoK = 'arriba';
        document.getElementById('ronda-foto-archivo')?.click();
        return;
    }
    const abrirMover = e.target.closest('[data-abrir-mover]')?.dataset.abrirMover;
    if (abrirMover !== undefined) return abrirMoverFoto(Number(abrirMover));
    const flecha = e.target.closest('[data-mover][data-mover-k]');
    if (flecha) {
        const [dx, dy] = flecha.dataset.mover.split(',').map(Number);
        return moverFotoRonda(Number(flecha.dataset.moverK), dx * 3, dy * 3);
    }
    const centrar = e.target.closest('[data-centrar][data-mover-k]');
    if (centrar) return moverFotoRonda(Number(centrar.dataset.moverK), 0, 0, { centrar: true });
    const tam = e.target.closest('[data-tam][data-mover-k]');
    if (tam) return moverFotoRonda(Number(tam.dataset.moverK), 0, 0, { dz: Number(tam.dataset.tam) });
    const tamOriginal = e.target.closest('[data-tam-original][data-mover-k]');
    if (tamOriginal) return moverFotoRonda(Number(tamOriginal.dataset.moverK), 0, 0, { tam: 1 });
    const foto = e.target.closest('[data-foto]')?.dataset.foto;
    const sacarFoto = e.target.closest('[data-sacar-foto]')?.dataset.sacarFoto;
    if (foto !== undefined) {
        m.fotoK = Number(foto);
        m.fotoCual = Number(e.target.closest('[data-foto]')?.dataset.fotoCual) || 1;
        document.getElementById('ronda-foto-archivo')?.click();
        return;
    }
    if (sacarFoto !== undefined) {
        const k = Number(sacarFoto), id = m.id, vieja = m.ronda.carreras?.[k]?.foto;
        if (!(await cartelPregunta(juegoDe(m.ronda).sacarFoto ?? '¿Sacar esta foto? Se saca de la ronda y del celular.'))) return;
        ponerFoto(k, null).then(() => {
            if (vieja) avisarBorrado('Se sacó la foto', async () => {
                if (m?.id !== id) return 'Abrí la ronda de nuevo y volvé a ponerla.';
                await ponerFoto(k, vieja, { deshacer: true });
                return '';
            });
        });
        return;
    }
    if (elegir !== undefined) {
        if (m.modo === 'marcar') return;
        parar();
        elegirAcierto(Number(elegir));
    } else if (cursor) {
        if (m.modo === 'marcar') return;
        moverCursor(Number(cursor));
    } else if (accion === 'aca') {
        if (sePuedeMover()) marcaAca();
    } else if (accion === 'cartel') {
        cartelAca();
    } else if (accion === 'sacar-marca') {
        if (sePuedeMover()) sacarMarca();
    } else if (accion === 'escuchar') {
        if (m.modo === 'escuchar' || m.modo === 'previa') return parar();
        escuchar();
    } else if (accion === 'previa') {
        reproducir(inicioDe(m.ronda), duracionDeRonda(m.ronda), { modo: 'previa', efectos: true });
    } else if (accion === 'marcar') {
        if (m.modo === 'marcar') return parar();
        m.sigue = 0;
        m.sel = 0;
        pintarAciertos();
        reproducir(inicioDe(m.ronda), duracionDeRonda(m.ronda) + 1, { modo: 'marcar', efectos: false });
    } else if (accion === 'ahora') {
        marcarAhora();
    } else if (accion === 'efectos') {
        const si = !conEfectosAlEscuchar();
        try {
            localStorage.setItem(CLAVE_EFECTOS, si ? 'si' : 'no');
        } catch {
            /* queda así hasta salir de la pantalla */
        }
        if (m.rep?.efectos) m.rep.efectos.gain.value = si ? 1 : 0; // si está sonando, se calla o vuelve al toque
        pintarEfectos();
    } else if (accion === 'parar') {
        parar();
    } else if (accion === 'armar') {
        armarVideo();
    } else if (accion === 'de-nuevo') {
        m.video = null;
        m.efectos = null;
        pintarSalida();
    } else if (accion === 'armar-1080') {
        armarVideo({ en1080: true });
    } else if (accion?.startsWith('salida-')) {
        const [, que, como] = accion.split('-');
        const archivo = m[que];
        if (archivo) como === 'bajar' ? bajarArchivo(archivo) : compartirArchivo(archivo);
    } else if (accion === 'exportar') {
        exportar();
    } else if (accion === 'borrar') {
        if (!(await cartelPregunta(`¿Borrar esta ronda? Va a la papelera: la podés recuperar durante ${DIAS_EN_PAPELERA} días.`))) return;
        const r = m.ronda;
        pantalla.salirDeRonda();
        rondaALaPapelera(r).catch(() => {}).then(() => {
            location.hash = '#/rondas';
            pantalla.avisoDeRondas(document.getElementById('app'), [r]);
        });
    }
}

function mover(momento, oir) {
    const a = m.ronda.aciertos[m.sel];
    a.momento = enLimites(a, momento);
    a.movido = true;
    guardarMarcas();
    pintarAciertos();
    dibujarTodo();
    if (oir) escuchar();
}

// Elige otro acierto: la onda de cerca va a su marca y el cursor queda un poco antes.
function elegirAcierto(k) {
    parar();
    m.sel = k;
    m.ventana = null;
    m.t = antesDe(k);
    pintarAciertos();
    dibujarTodo();
}

// El cursor, de a cuadros (si está sonando, se pausa ahí). Si sale de la onda de cerca, la onda lo sigue.
function moverCursor(cuadros) {
    if (m.modo) parar();
    m.t = Math.max(0, Math.min(duracionDeRonda(m.ronda), Math.round((m.t + cuadros * CUADRO) * 60) / 60));
    const [a, b] = ventanaCerca();
    if (m.t < a || m.t > b) {
        const d = m.t < a ? m.t - a - 0.2 : m.t - b + 0.2;
        m.ventana = [a + d, b + d];
    }
    dibujarTodo();
}

// La marca elegida, donde está el cursor.
function marcaAca() {
    parar();
    mover(m.t, false);
}

// A: la marca «aparece» en el cursor, como en las pantallas de cargar video (PF, 18/12/2026). Va a la respuesta a la
// que le toca ese momento (la que tiene el cursor adentro de sus límites: no hace falta elegirla antes) y, si ninguna,
// a la elegida (hasta su límite). Si estaba sonando, sigue sonando: se puede ir marcando mientras se escucha.
function apareceAca() {
    const r = m.ronda;
    const ex = extrasDe(juegoDe(r)).find((x) => x.que === 'aparece');
    if (!ex) return;
    const t = m.t;
    let s = r.aciertos.findIndex((_, k) => {
        if (!ex.tiene(r, k)) return false;
        const [a, b] = ex.limites(r, k);
        return t >= a && t <= b;
    });
    if (s < 0) {
        if (!ex.tiene(r, m.sel)) return;
        s = m.sel;
    }
    if (s !== m.sel) {
        m.sel = s;
        m.ventana = null;
        pintarAciertos();
    }
    correrExtra('aparece', t);
    guardarMarcas();
    dibujarTodo();
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./rondas-base.js).
Object.assign(pantalla, { elegirAcierto, moverCursor, marcaAca, apareceAca });
