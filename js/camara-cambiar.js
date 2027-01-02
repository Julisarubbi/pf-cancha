// La pantalla de cortes: lo que se toca y lo que se cambia (los botones, las barras, el teclado), y deshacer.
// Es una parte de la pantalla de cortes (js/camara-pantalla.js), que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la
// base (js/camara-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { cambiarRonda, dejarPendiente, sinPendiente } from './rondas.js';
import { valorRetoque, ponerRetoque, tituloDe } from './juegos-ronda.js';
import { duracionDeRonda, recordarEncuadre } from './rondas-pantalla.js';
import * as CO from './camara-cortes.js';
import { dondeSeMarco, seguirMarcando } from './cargar-video.js';
import { compartirArchivo, bajarArchivo } from './sonidos.js';
import { s, foto, enElGancho, suLed, irA, guardarLuego, sonarEfectos, callar, entre, guardarClave, pieza, camaraAca, ponerCamara, pintarClaves, textoEscala, anotar, ponerAltura, EFECTOS, CLAVE_VOLUMEN, porciento, pintarSoloSonido, datoSonido, ponerDato, ponerVolumen, CLAVE_COLOR, datoColor, CLAVE_CURSOR, losBloques, CLAVE_TABLERO, losRetoques, cuadro, cualSale, alCuadro, avisito, CLAVE_ATRIBUTOS, leerClave, ponerPieza, clavesEnPista, irAPista, borrarClave, CLAVE_GUIAS, CLAVE_COSTADOS, CLAVE_CALIDAD, CLAVE_ARMANDO, cursor, marcasEnPista, deCerca, reproducir, probarEfecto, soloLosEfectos, PASO, pantalla, traerArmado } from './camara-base.js';
import { marcarBajado } from './armados.js';
import { sumarALaFila, sacarDeLaFila, armarLaFila } from './fila-armados.js';
import { CLAVE_LOGO, borrarLogo, elegirLogo, pintarBloqueLogo, ponerRaya } from './camara-logo.js';
import { abrirPublicar, publicarParaGuardar, textoParaPublicar } from './camara-portada.js';
import { vestirNombres, tocarLed } from './camara-cartel.js';
import { dibujarOnda } from './camara-grafica.js';
import { escribirFrase, ponerTexto, elegirBloque, ponerFrase, irALinea, cortarTexto, tocarTexto } from './camara-subtitulos.js';
import { primera, ubicar, irASolapa } from './camara-elegir.js';
import { ampliar, irAlCorte, masRapido, encuadrar } from './camara-completa.js';

// ---------- Deshacer ----------
// Los retoques del juego (el título de «¿Quién es más grande?»: ver js/juegos-ronda.js), como están en la ronda.
function deshacer() {
    const ahora = foto();
    let f = s.pasos.pop();
    if (f === ahora) f = s.pasos.pop(); // se había agarrado algo sin moverlo
    s.ultimo = null;
    if (!f) return pantalla.pintarCortes();
    s.futuros.push(ahora);
    volverAFoto(f);
}
function rehacer() {
    const f = s.futuros.pop();
    if (!f) return;
    s.pasos.push(foto());
    s.ultimo = null;
    volverAFoto(f);
}
function volverAFoto(f) {
    const { tramos, gancho, corre, como, escala, posY, cuadros, carteles, nombres, lugar, sub, frase, bloque = null, desde, cortos, guardados = [], retoques } = JSON.parse(f);
    Object.assign(s, { tramos, gancho, corre, como, lugar, sub, frase, bloque, desde, cortos, guardados });
    Object.assign(s.ronda, { escala, posY, cuadros, ...retoques, ...(suLed() ? { carteles: carteles ?? [] } : {}) });
    s.fin = duracionDeRonda(s.ronda);
    if (!enElGancho()) irA(s.t); // si ese momento ya no sale, a donde se pegó
    const yo = s;
    if (nombres) vestirNombres(nombres).then((si) => si && s === yo && pantalla.pintarPanel());
    cambio();
}
// Cambió algo de lo que se ve: se guarda y se dibuja.
function cambio() {
    if (!s.estira) s.manijas = null; // se usó una herramienta: el pedazo tocado se suelta
    s.sinDibujar = true;
    callar();
    if (!s.video.paused) sonarEfectos();
    guardarLuego();
    pantalla.pintarPanel();
}

// ---------- Cambiar ----------
// En los formatos con encuadre, el tamaño y la altura son los de la ronda (los mismos de Ajustes y del video sin fondo).
export function alCambiar(e) {
    const que = e.target.dataset?.barra, n = Number(e.target.value);
    if (e.target.id === 'cam-frase') return escribirFrase(e.target.value);
    if (!que) return;
    if (que === 'logo') {
        s.logoTam = n / 100;
        guardarClave(CLAVE_LOGO, { id: s.logo, tam: s.logoTam });
        document.getElementById('cam-logo-tam').textContent = `${Math.round(n)} %`;
        s.sinDibujar = true;
        return guardarLuego();
    }
    if (que.startsWith('r:')) {
        const campo = que.slice(2), b = s.juego.retoques.barras(s.ronda).find((x) => x.campo === campo);
        anotar(que);
        ponerRetoque(s.juego, s.ronda, campo, n);
        const dato = document.querySelector(`#cam-retoques [data-dice="${campo}"]`);
        if (dato) dato.textContent = b.dice(valorRetoque(s.ronda, b));
        s.sinDibujar = true;
        return guardarLuego();
    }
    if (que === 'vol-camara' || que === 'vol-efectos') return cambiarVolumen(que.slice(4), n / 100);
    if (que === 'color') return cambiarColor(n);
    if (que === 'sub-tam' || que === 'sub-y') return ponerTexto({ [que.slice(4)]: n });
    anotar(que);
    if (que === 'z') {
        if (pieza().claves) s.video.pause();
        const a = camaraAca(), z = n / 100;
        ponerCamara({ z, x: (a.x * z) / a.z, y: (a.y * z) / a.z });
        pintarClaves();
        dibujarOnda();
        document.getElementById('cam-z').textContent = `${Math.round(n)} %`;
        document.getElementById('cam-nitidez').textContent = textoEscala(z);
        s.sinDibujar = true;
        return guardarLuego();
    }
    if (que === 'alto') return ponerAltura(s.juego.encuadre ? n * 10 : 0.5 - n / 384);
    if (s.juego.encuadre) s.ronda.escala = entre(n / 100, s.juego.encuadre.escala.min, s.juego.encuadre.escala.max);
    else s.lugar.k = n / 100;
    document.getElementById('cam-tam').textContent = `${Math.round(n)} %`;
    s.sinDibujar = true;
    guardarLuego();
}
function cambiarVolumen(cual, v) {
    s.vol[cual] = v;
    const dato = document.getElementById(`cam-vol-${cual}`), barra = document.querySelector(`[data-barra="vol-${cual}"]`);
    if (dato) dato.textContent = porciento(v);
    if (barra && Number(barra.value) !== Math.round(v * 100)) barra.value = Math.round(v * 100);
    ponerDato('efectos', datoSonido(), (d) => EFECTOS.find(([id]) => id === d.efectos)?.[2] === s.vol.efectos);
    if (cual === 'efectos') {
        guardarClave(CLAVE_VOLUMEN, { efectos: v });
        for (const f of s.sonando) f.gain.gain.value = v * f.propio; // lo que ya está sonando
        if (!s.video.paused && !s.sonando.length) sonarEfectos();
    } else ponerVolumen();
    pintarSoloSonido();
    guardarLuego();
}
function cambiarColor(v) {
    s.color = v;
    guardarClave(CLAVE_COLOR, v);
    const dato = document.getElementById('cam-color-dato'), barra = document.querySelector('[data-barra="color"]');
    if (dato) dato.textContent = String(Math.round(v));
    if (barra && Number(barra.value) !== v) barra.value = v;
    ponerDato('color', datoColor(), (d) => Number(d.color) === v);
    s.sinDibujar = true;
    guardarLuego();
}
// Al recargar o cerrar, lo último que se tocó se guarda antes de irse (PF, 24/12/2026: «que no se me borre nada»).
const guardarYa = () => {
    if (!s?.guardarLuego) return;
    clearTimeout(s.guardarLuego);
    guardar(true);
};
export const recordarCursor = () => s?.archivo && s.dura && !s.armando && guardarClave(CLAVE_CURSOR, { id: s.id, peso: s.archivo.size, t: s.t });
addEventListener('pagehide', () => (guardarYa(), recordarCursor()));
document.addEventListener('visibilitychange', () => document.hidden && (guardarYa(), recordarCursor()));
// Los del comienzo van donde siempre, así una ronda de antes se lee igual; los demás, aparte.
function losTextos() {
    const B = losBloques().filter((b) => b.sub), primero = B.find((b) => b.id === null), otros = B.filter((b) => b.id !== null);
    return { ...(primero ? { subtitulos: { ...primero.sub, frase: primero.frase } } : {}), ...(otros.length ? { otrosSubtitulos: otros.map(({ id, frase, sub, cortos }) => ({ ...sub, frase, id, ...(cortos ? { cortos } : {}) })) } : {}) };
}
export function guardar(alIrse = false) {
    s.guardarLuego = null;
    if (!s.archivo || !s.tramos) return;
    const { ronda: r, juego, archivo, corre, tramos, gancho, encuadres, vol, color, lugar } = s, efectos = vol.efectos ? (vol.efectos < 0.75 ? 'bajos' : 'si') : 'no', sale = CO.loQueSale(tramos);
    r.camara = { archivo: archivo.name, peso: archivo.size, corre, desde: sale[0].desde, hasta: sale.at(-1).hasta, tramos, gancho, encuadres, efectos, volumen: { ...vol }, color, logo: s.logo, logoTam: s.logoTam, ...losTextos(), ...(s.frasesPuestas?.length ? { frasesPuestas: s.frasesPuestas } : {}), ...publicarParaGuardar(), ...(lugar ?? {}) };
    const cambios = { camara: r.camara, ...(juego.encuadre ? { escala: r.escala, posY: r.posY } : {}), ...(r.cuadros ? { cuadros: r.cuadros } : {}), ...(juego.carteles && r.carteles ? { carteles: r.carteles } : {}), ...losRetoques(r) };
    if (alIrse) dejarPendiente(s.id, cambios);
    cambiarRonda(s.id, cambios).then(() => alIrse && sinPendiente(), () => {});
    if (juego.encuadre) return recordarEncuadre(r);
    try {
        const todos = JSON.parse(localStorage.getItem(CLAVE_TABLERO) ?? '{}');
        localStorage.setItem(CLAVE_TABLERO, JSON.stringify({ ...todos, [juego.ancho > juego.alto ? 'ancho' : 'cuadrado']: lugar }));
    } catch {
        /* queda en la ronda */
    }
}
function correr(cuanto) {
    anotar('corre');
    s.corre += cuanto;
    s.como = 'mano';
    cambio();
}
function cortar(que) {
    if (enElGancho()) return que === 'sacar' ? sinGancho() : undefined;
    const t = alCuadro(s.t), T = s.tramos, i = cualSale();
    // La división más cercana al cursor, de las que tienen algo de los dos lados.
    const divisiones = T.map((_, k) => k).filter((k) => k && !T[k].fuera && !T[k - 1].fuera).sort((a, b) => Math.abs(T[a].desde - t) - Math.abs(T[b].desde - t));
    const nueva = { dividir: () => CO.dividir(T, t), izquierda: () => CO.borrarLado(T, t, false), derecha: () => CO.borrarLado(T, t, true), sacar: () => CO.sacar(T, i), juntar: () => CO.juntar(T, divisiones[0] ?? 0), empieza: () => CO.empezarEn(T, t), termina: () => CO.terminarEn(T, alCuadro(s.t + cuadro() * 1.01)), entero: () => T.map((x) => ({ ...x, fuera: undefined })) }[que]();
    if (nueva === T || (que === 'entero' && !T.some((x) => x.fuera))) return;
    anotar(`${que}${performance.now()}`);
    s.tramos = CO.enRegla(nueva, s.dura);
    // Lo borrado ya no está en la línea: el cursor queda donde se pegó.
    if (que === 'sacar') irA(T[i].desde + 0.001);
    else if (que !== 'dividir' && que !== 'juntar') irA(s.t);
    cambio();
}
function sinGancho() {
    anotar(`sin-gancho${performance.now()}`);
    s.gancho = null;
    if (s.enGancho) irA(primera0());
    cambio();
}
const primera0 = () => s.tramos.find((x) => !x.fuera).desde + 0.001;
// Copiar y pegar atributos, como en CapCut (⌘⇧C y ⌘⇧V). Lo copiado queda en este equipo: sirve para otro pedazo y para otro video.
function copiarAtributos() {
    guardarClave(CLAVE_ATRIBUTOS, CO.copiarAtributos(pieza()));
    pantalla.pintarCortes();
    avisito('Copiado: escala, posición y fotogramas');
}
function pegarAtributos() {
    const a = leerClave(CLAVE_ATRIBUTOS);
    if (!a) return;
    anotar(`pegar${performance.now()}`);
    ponerPieza(CO.pegarAtributos(pieza(), a));
    cambio();
}
// Los fotogramas clave.
function tocarClave(que) {
    const p = pieza(), t = alCuadro(s.t), i = CO.claveEn(p, t);
    if (que === 'clave-antes' || que === 'clave-sigue') {
        const L = clavesEnPista().filter((k) => k.i === s.cual), k = que === 'clave-antes' ? L.findLast((x) => x.t < t - 0.01) : L.find((x) => x.t > t + 0.01);
        return k && irAPista(k.u);
    }
    s.video.pause();
    anotar(`clave${performance.now()}`);
    if (que === 'sin-claves') ponerPieza({ ...p, ...camaraAca(), claves: undefined });
    else ponerPieza(i < 0 ? CO.ponerClave(CO.conClaves(p) ? p : { ...p, claves: undefined }, t, camaraAca()) : CO.sacarClave(p, i));
    cambio();
}

// Bajado o enviado: el que quedó guardado en el aparato (js/armados.js) ya se puede ir solo, a los 7 días.
function seBajo(si = true) {
    const yo = s;
    if (si) marcarBajado(yo.id).then(() => s === yo && traerArmado()).catch(() => {});
}
export function tocar(e) {
    if (e.target.closest('[data-marcas]')) return void seguirMarcando(dondeSeMarco(s.id));
    // El video ya armado que quedó guardado (también antes de elegir el video de la cámara).
    const armado = e.target.closest('[data-cam^="armado-"]')?.dataset.cam;
    if (armado) {
        if (!s?.armado) return;
        return armado === 'armado-bajar' ? (bajarArchivo(s.armado.archivo), seBajo()) : void compartirArchivo(s.armado.archivo).then(seBajo);
    }
    const b = e.target.closest('[data-cam], [data-logo], [data-corre], [data-cuadro], [data-efectos], [data-color], [data-calidad], [data-lupa], [data-suave], [data-encuadre], [data-ir], [data-parte], [data-sub], [data-frase], [data-cps], [data-led], [data-retoque], [data-bloque]');
    if (!b || !s?.dura) return;
    const d = b.dataset;
    if (d.cuadro) {
        s.video.pause();
        return irAPista(cursor() + Number(d.cuadro) * cuadro());
    }
    if (d.corre) return correr(d.corre === 'c' ? cuadro() : d.corre === '-c' ? -cuadro() : Number(d.corre));
    if (d.lupa) {
        s.ventana = entre(s.ventana * Number(d.lupa), 1, 64);
        return dibujarOnda();
    }
    if (d.encuadre) return encuadrar(d.encuadre);
    if (d.suave !== undefined) {
        anotar(`suave${performance.now()}`);
        ponerPieza({ ...pieza(), suave: Boolean(d.suave) || undefined });
        return cambio();
    }
    if (d.logo !== undefined) return elegirLogo(d.logo);
    if (d.efectos) {
        cambiarVolumen('efectos', EFECTOS.find(([id]) => id === d.efectos)[2]);
        return probarEfecto();
    }
    if (d.color !== undefined) return cambiarColor(Number(d.color));
    if (d.retoque) {
        anotar(`retoque${performance.now()}`);
        ponerRetoque(s.juego, s.ronda, s.juego.retoques.opciones.campo, d.retoque);
        return cambio();
    }
    if (d.cps) {
        anotar(`cps${performance.now()}`);
        s.ronda.cuadros = Number(d.cps);
        return cambio();
    }
    if (d.calidad) {
        s.calidad = d.calidad;
        guardarClave(CLAVE_CALIDAD, s.calidad);
        return pantalla.pintarPanel();
    }
    if (d.led) return tocarLed(...d.led.split(':'));
    if (d.ir) return irASolapa(d.ir);
    if (d.parte) return cortarTexto(...d.parte.split(',').map(Number));
    if (d.sub !== undefined) {
        s.tijera = true; // recién ahí: si no, al tocar el primero para ir a él, se separaba
        return irALinea(Number(d.sub));
    }
    if (d.frase !== undefined) return ponerFrase(d.frase);
    if (d.bloque !== undefined) {
        elegirBloque(d.bloque || null);
        if (s.sub) {
            s.video.pause();
            irAPista(marcasEnPista()[0] + 0.002);
            deCerca();
        }
        s.sinDibujar = true;
        return pantalla.pintarPanel();
    }
    if (d.cam?.startsWith('sub-')) return tocarTexto(d.cam.slice(4));
    if (d.cam === 'play') return reproducir();
    if (d.cam === 'velocidad') return masRapido();
    if (d.cam === 'entera') return ampliar(!s.entera);
    if (d.cam === 'primera') return irA(primera());
    if (d.cam === 'corte-antes' || d.cam === 'corte-sigue') return irAlCorte(d.cam === 'corte-antes' ? -1 : 1);
    if (d.cam === 'aca') return correr(s.t - (s.ronda.aciertos[0]?.momento ?? s.inicio) - s.corre);
    if (d.cam === 'ubicar') return void ubicar();
    if (['dividir', 'izquierda', 'derecha', 'sacar', 'juntar', 'empieza', 'termina', 'entero'].includes(d.cam)) return s.hecho || s.armando ? undefined : cortar(d.cam);
    if (d.cam === 'deshacer') return deshacer();
    if (d.cam === 'rehacer') return rehacer();
    if (d.cam === 'copiar') return copiarAtributos();
    if (d.cam === 'pegar') return pegarAtributos();
    if (d.cam.includes('clave')) return tocarClave(d.cam);
    if (d.cam === 'raya' || d.cam === 'raya-cero') {
        ponerRaya(d.cam === 'raya' ? { no: !s.raya.no } : { y: null });
        s.sinDibujar = true;
        return pintarBloqueLogo();
    }
    if (d.cam === 'costados') {
        s.costados = !s.costados;
        guardarClave(CLAVE_COSTADOS, { no: !s.costados });
        document.getElementById('cam-costados').hidden = !s.costados;
        s.sinDibujar = true;
        return pintarBloqueLogo();
    }
    if (d.cam === 'guias') {
        const si = document.getElementById('cam-guias').classList.toggle('puestas');
        b.setAttribute('aria-pressed', String(si));
        return guardarClave(CLAVE_GUIAS, si);
    }
    if (d.cam === 'borrar-logo') return borrarLogo();
    if (d.cam === 'escala-todos' || d.cam === 'escala-cero') {
        anotar(`${d.cam}${performance.now()}`);
        if (d.cam === 'escala-cero') ponerPieza({ ...pieza(), z: undefined, x: undefined, y: undefined, enc: undefined, claves: undefined });
        else {
            const a = CO.copiarAtributos(pieza());
            s.tramos = s.tramos.map((p) => (p.fuera ? p : CO.pegarAtributos(p, a)));
        }
        return cambio();
    }
    if (d.cam === 'turnar') {
        anotar(`turnar${performance.now()}`);
        s.tramos = CO.turnar(s.tramos, Object.fromEntries(Object.entries(s.encuadres).map(([id, e]) => [id, CO.encajar(e, s.sobra)])));
        return cambio();
    }
    if (d.cam === 'gancho') {
        anotar(`gancho${performance.now()}`);
        const p = pieza();
        s.gancho = { desde: p.desde, hasta: p.hasta, ...CO.encajar(CO.valorEn(p, p.desde), s.sobra), ...(p.claves ? { claves: p.claves } : {}) };
        return cambio();
    }
    if (d.cam === 'sin-gancho') return sinGancho();
    if (d.cam === 'armar') return void pantalla.armar();
    if (d.cam === 'armar-de-cero') return void pantalla.armar({ deCero: true }); // sin aprovechar el armado anterior (js/tramos-video.js)
    if (d.cam === 'probar') return void pantalla.probar();
    // La fila de armados (js/fila-armados.js): esta ronda, con su video y como está ahora.
    if (d.cam === 'fila-sumar') {
        guardar(); // lo que la fila arma es lo guardado de la ronda
        sumarALaFila({ id: s.id, archivo: s.archivo, calidad: s.calidad, titulo: `${s.ronda.nombre || 'Hincha'} · ${tituloDe(s.ronda)}` });
        return pantalla.pintarPanel();
    }
    if (d.cam === 'fila-sacar') return sacarDeLaFila(s.id), pantalla.pintarPanel();
    if (d.cam === 'fila-armar') return guardar(), void armarLaFila();
    if (d.cam === 'medir') return void pantalla.medir();
    // Sin tocar lo elegido para las próximas: solo este video sale en 1080.
    if (d.cam === 'armar-1080') return (s.calidad = '1080'), void pantalla.armar();
    if (d.cam === 'olvidar-corte') {
        s.seCorto = false;
        borrarClave(CLAVE_ARMANDO);
        return pantalla.pintarPanel();
    }
    if (d.cam === 'otro-camino') return s.cambiandoSonido ? undefined : void pantalla.armar({ otroCamino: true });
    if (d.cam === 'cancelar') return void (s.cancelar = true);
    if (d.cam === 'cambiar') return s.cambiandoSonido ? undefined : pantalla.volverAAjustar();
    if (d.cam === 'solo-efectos') return void soloLosEfectos();
    if (d.cam === 'solo-sonido') return void pantalla.soloElSonido();
    if (d.cam === 'publicar') return abrirPublicar();
    if (d.cam === 'bajar') return bajarArchivo(s.hecho.archivo), seBajo();
    if (d.cam === 'enviar') {
        // El texto para publicar (lo de «Portada y texto») queda copiado en el mismo toque, para pegarlo al subir el video
        // (PF, 31/12/2026: «compartir directo al terminar, con el texto y los hashtags ya copiados»).
        const texto = textoParaPublicar(), nota = document.getElementById('cam-texto-copiado');
        if (texto) navigator.clipboard?.writeText(texto).then(() => nota && (nota.textContent = 'El texto para publicar quedó copiado: pegalo al subir el video.'), () => {});
        return compartirArchivo(s.hecho.archivo).then(seBajo);
    }
}
export function teclas(e) {
    if (!s?.dura || s.armando || s.hecho || e.target.matches?.('input[type="text"], input[type="number"], textarea')) return;
    if (s.entera && !['Escape', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'f', 'F'].includes(e.key)) return; // ahí solo se mira
    const con = e.metaKey || e.ctrlKey, tecla = e.key.toLowerCase(), masOMenos = ['+', '=', '-', '_'].includes(e.key);
    if (con && tecla === 'z') e.shiftKey ? rehacer() : deshacer();
    else if (con && tecla === 'b') cortar('dividir'); // con Mayús, lo mismo: acá se corta todo junto
    else if (con && !e.altKey && tecla === 'c' && !String(getSelection())) copiarAtributos(); // con Mayús o sin: no hay otra cosa para copiar
    else if (con && !e.altKey && tecla === 'v') pegarAtributos();
    else if (e.altKey && !con && e.key.startsWith('Arrow') && !s.entera) pantalla.mover(...{ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], e.shiftKey ? 20 : PASO);
    else if (e.altKey || (con && !masOMenos)) return;
    else if (tecla === 'q' || tecla === 'w') cortar(tecla === 'q' ? 'izquierda' : 'derecha');
    else if (e.code === 'Space') reproducir();
    else if (tecla === 'v') masRapido();
    else if (tecla === 'f') ampliar(!s.entera);
    else if (e.key === 'Escape' && s.entera) ampliar(false);
    else if (tecla === 's') cortar('dividir');
    else if (tecla === 'k') tocarClave('clave');
    else if (tecla === 'l' && suLed()) tocarLed('aca');
    else if (e.key === '1' || e.key === '2') encuadrar(e.key === '1' ? 'abierto' : 'cerca');
    else if (e.key === 'Backspace' || e.key === 'Delete') cortar('sacar');
    else if (masOMenos) {
        s.ventana = entre(s.ventana * (e.key === '-' || e.key === '_' ? 2 : 0.5), 1, 64);
        dibujarOnda();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        irAlCorte(e.key === 'ArrowUp' ? -1 : 1);
    } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.target.type !== 'range') {
        s.video.pause();
        irAPista(cursor() + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 10 : 1) * cuadro());
    } else return;
    e.preventDefault();
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./camara-base.js).
Object.assign(pantalla, { cambio });
