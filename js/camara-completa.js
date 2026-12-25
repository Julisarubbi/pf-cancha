// La pantalla de cortes: la pantalla completa (ver el video entero, mover la gráfica con el dedo) y moverse por el video.
// Es una parte de la pantalla de cortes (js/camara-pantalla.js), que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la
// base (js/camara-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { cambiarVelocidad } from './velocidad.js';
import * as CO from './camara-cortes.js';
import { enCompu } from './elegir-video.js';
import * as SU from './subtitulos.js';
import { s, enElGancho, saltar, irA, pintarPlay, reproducir, entre, deslizar, pista, irAPista, cuadro, sonarEfectos, cursor, alCuadro, bordes, clavesEnPista, anotar, guardarLuego, pieza, camaraAca, ponerCamara, activo, losSubs, ponerAltura, ponerPieza, pantalla } from './camara-base.js';
import { mirarLimites } from './camara-logo.js';
import { pasarAlOtro, mostrar, chica } from './camara-elegir.js';
import { pintarReloj, ledCerca, correrLed, pintarLinea } from './camara-cartel.js';
import { ALTO_CLAVES, carriles, dibujarOnda } from './camara-grafica.js';
import { elegirBloque, irALinea, subCerca, correrSub, ponerTexto, enElTexto } from './camara-subtitulos.js';

// ---------- Moverse ----------
// Mirando: al terminar un pedazo sigue el que viene; al terminar el último, se para. En la vista el salto puede tardar un
// instante (el navegador busca el cuadro); en el video armado, no.
// El otro ya está arrancando: un par de cuadros más y se pasa, sin ir a buscar nada.
const esperarUnPoco = (t, corte) => Boolean(s.sigue?.anda) && t < corte + 0.07;
export function pasarCorte(t) {
    if (enElGancho()) {
        if (t < s.gancho.hasta - 0.012 && t >= s.gancho.desde - 0.1) return;
        if (pasarAlOtro() || esperarUnPoco(t, s.gancho.hasta)) return;
        s.enGancho = false;
        s.pasando = true;
        return saltar(s.tramos.find((x) => !x.fuera).desde + 0.001);
    }
    const T = s.tramos, i = CO.cualEs(T, t + 0.012), sigue = T.slice(i).find((x) => !x.fuera);
    if (T[i].fuera && sigue) {
        if (pasarAlOtro() || esperarUnPoco(t, T[i].desde)) return;
        s.pasando = true;
        return saltar(sigue.desde + 0.001);
    }
    if (!sigue) {
        s.video.pause();
        irA(t);
    }
}
// ---------- La pantalla completa ----------
// (PF, 23/12/2026: «que yo pueda ampliar el video a pantalla completa para ver cómo va quedando».) El video como sale, sin
// guías ni nada para tocar: suena desde el cursor, un toque pausa y la barra de abajo se va sola. En la compu ocupa la
// pantalla de verdad; en el celular, toda la app (el iPhone no deja más).
export function ampliar(si) {
    const f = document.getElementById('cam-fija');
    if (!f || !s.tramos || s.armando || s.hecho || Boolean(s.entera) === si) return;
    s.entera = si;
    f.classList.toggle('entera', si);
    if (si) {
        if (enCompu()) f.requestFullscreen?.().catch(() => {});
        if (s.video.paused) reproducir();
        verMandos();
    } else if (document.fullscreenElement === f) document.exitFullscreen().catch(() => {});
    s.sinDibujar = true;
    pintarReloj();
    pintarPlay();
}
function verMandos() {
    const f = document.getElementById('cam-fija');
    f?.classList.add('mandos');
    clearTimeout(s.tMandos);
    s.tMandos = setTimeout(() => f?.classList.remove('mandos'), 2000);
}
export function manejarEntera() {
    const f = document.getElementById('cam-fija'), l = document.getElementById('cam-entera-linea');
    f.addEventListener('pointermove', () => s?.entera && verMandos());
    f.addEventListener('click', (e) => {
        if (!s?.entera || e.target.closest('.cam-entera-mandos')) return;
        verMandos();
        reproducir();
    });
    f.addEventListener('fullscreenchange', () => s?.entera && !document.fullscreenElement && ampliar(false)); // salió con Esc
    deslizar(l, (e) => s.tramos && irAPista((entre(e.offsetX, 0, l.clientWidth) / l.clientWidth) * CO.duraPista(pista())));
}
// ↑ y ↓, como en CapCut (PF, 23/12/2026): al corte anterior o al siguiente, y también al principio y al final.
export function irAlCorte(lado) {
    const v = s.video, t = s.pendiente ?? (v.seeking ? v.currentTime : s.t); // si todavía está yendo a otro, desde ese
    const L = pista(), aca = CO.enPista(L, t, enElGancho()), u = CO.corteCerca(L, aca, lado, 0.6 * cuadro());
    s.video.pause();
    if (u !== null) irAPista(u);
}
// 1x, 1,5x o 2x, para mirar: los efectos que estén por sonar se vuelven a acomodar.
export function masRapido() {
    cambiarVelocidad(s.video, s.otro);
    if (!s.video.paused) sonarEfectos();
}
// offsetX y offsetY son del elemento: andan igual con el contenido girado (el celular acostado, js/pantalla.js).
export function manejarLinea(l) {
    deslizar(l, (e) => s.tramos && irAPista((entre(e.offsetX, 0, l.clientWidth) / l.clientWidth) * CO.duraPista(pista())));
}
// De cerca: se arrastra la línea para moverse; si se agarra una manija, se corre el corte o se estira el pedazo, y si se agarra
// un fotograma clave, se corre (y se ve el cuadro donde queda). Un clic lleva ahí.
const SU_SOLAPA = { sub: 'texto', clave: 'camara', led: 'grafica' };
export function manejarOnda(c) {
    let x0 = 0, u0 = 0, agarro = null, movio = false;
    const enU = (x) => (s.centro ?? cursor()) + ((x - c.clientWidth / 2) / c.clientWidth) * s.ventana;
    // Con el dedo: recorrer no agarra nada. Las manijas son las del pedazo que se tocó antes (s.manijas), y son grandes.
    const conLasManijas = (x, enX) => bordes().filter((b) => (b.que === 'corte' ? b.i === s.manijas || pista().find((p) => p.i === s.manijas)?.va + (s.tramos[s.manijas].hasta - s.tramos[s.manijas].desde) === b.u : b.i === s.manijas)).map((b) => ({ ...b, d: Math.abs(enX(b.u) - x) })).filter((b) => b.d < 26).sort((a, b) => a.d - b.d)[0] ?? null;
    const cerca = (e) => {
        const enX = (u) => c.clientWidth / 2 + ((u - cursor()) / s.ventana) * c.clientWidth, x = e.offsetX;
        const K = carriles(c.clientHeight), sub = subCerca(x, e.offsetY, enX, e.pointerType !== 'mouse', K) ?? ledCerca(x, e.offsetY, enX, e.pointerType !== 'mouse', K);
        if (sub) return sub;
        if (e.pointerType !== 'mouse') return (s.manijas ?? null) === null || !s.tramos[s.manijas] ? null : conLasManijas(x, enX);
        const clave = e.offsetY > c.clientHeight - ALTO_CLAVES - 4 ? clavesEnPista().map((k) => ({ que: 'clave', ...k, d: Math.abs(enX(k.u) - x) })).sort((a, b) => a.d - b.d)[0] : null;
        if (clave && clave.d < 12) return clave;
        // Solo a la altura de la manija: después de borrar, el cursor queda justo ahí, y arrastrar la línea no tiene que
        // estirar nada sin querer. Donde se pegan dos, a la izquierda está el final de uno y a la derecha el comienzo del otro.
        const dedo = e.pointerType === 'mouse' ? 0 : 5;
        if (Math.abs(e.offsetY - K.cy) > K.manija + 9 + dedo) return null;
        return bordes().map((b) => ({ ...b, d: Math.abs(enX(b.u) - x) + ((b.que === 'hasta' && x > enX(b.u)) || (b.que === 'desde' && x < enX(b.u)) ? 6 : 0) })).filter((b) => b.d < 12 + dedo).sort((a, b) => a.d - b.d)[0] ?? null;
    };
    // Al soltar rápido, sigue solo un rato, como cualquier lista del celular.
    let ultimos = [], envion = 0;
    const soltarConEnvion = () => {
        const [a, b] = [ultimos[0], ultimos.at(-1)];
        let v = a && b.t - a.t > 15 && performance.now() - b.t < 60 ? (b.x - a.x) / (b.t - a.t) : 0, antes = performance.now(), u = cursor();
        if (Math.abs(v) < 0.25) return;
        const paso = (ya) => {
            if (!s?.tramos || !c.isConnected) return;
            const dt = Math.min(40, ya - antes);
            antes = ya;
            u -= ((v * dt) / c.clientWidth) * s.ventana;
            v *= Math.exp(-dt / 320);
            irAPista(u);
            if (Math.abs(v) > 0.03 && u > 0 && u < CO.duraPista(pista())) envion = requestAnimationFrame(paso);
        };
        envion = requestAnimationFrame(paso);
    };
    // Dos dedos: acercar o alejar.
    const dedos = new Map();
    let ancho0 = 0, ventana0 = 0;
    const entreDedos = () => Math.max(20, Math.abs([...dedos.values()][0] - [...dedos.values()][1]));
    c.addEventListener('pointerdown', (e) => {
        cancelAnimationFrame(envion);
        dedos.set(e.pointerId, e.offsetX);
        if (dedos.size === 2 && !agarro) [ancho0, ventana0] = [entreDedos(), s.ventana];
    });
    c.addEventListener('pointermove', (e) => {
        if (!dedos.has(e.pointerId)) return;
        dedos.set(e.pointerId, e.offsetX);
        if (dedos.size !== 2 || !ancho0) return;
        s.ventana = entre((ventana0 * ancho0) / entreDedos(), 1, 64);
        dibujarOnda();
    });
    for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(q, (e) => {
        dedos.delete(e.pointerId);
        if (!dedos.size) setTimeout(() => (ancho0 = 0)); // hasta que se levantan los dos, no recorre
    });
    deslizar(c, (e, primero) => {
        if (!s.tramos || s.hecho || ancho0) return;
        const x = e.offsetX;
        ultimos = primero ? [{ x, t: performance.now() }] : [...ultimos.filter((q) => performance.now() - q.t < 90), { x, t: performance.now() }];
        if (primero) {
            x0 = x;
            u0 = cursor();
            movio = false;
            agarro = cerca(e);
            if (agarro) {
                if (agarro.que in SU_SOLAPA) mostrar(SU_SOLAPA[agarro.que]);
                s.video.pause();
                s.centro = u0;
                if (agarro.que === 'sub' && agarro.bloque !== s.bloque) elegirBloque(agarro.bloque), pantalla.pintarPanel();
                Object.assign(agarro, { tramos: s.tramos, gancho: s.gancho, marcas: s.sub?.marcas, pareja: s.sub?.pareja, carteles: s.ronda.carteles });
                anotar('corte');
            }
            return;
        }
        if (Math.abs(x - x0) > (e.pointerType === 'mouse' ? 3 : 6)) movio = true;
        if (!movio) return;
        if (!agarro && !s.video.paused) s.video.pause();
        const dt = ((x - x0) / c.clientWidth) * s.ventana;
        if (!agarro) return irAPista(u0 - dt);
        // Siempre desde como estaba al agarrarla: así, ir y volver no deja nada corrido.
        const { que, i, j, tramos: T, gancho: G } = agarro;
        if (que === 'sub') return correrSub(agarro, dt);
        if (que === 'led') return correrLed(agarro, dt);
        let u = 0;
        if (que === 'clave') {
            const p = i < 0 ? G : T[i], nuevo = CO.moverClave(p, j, alCuadro(entre(p.claves[j].t + dt, p.desde, p.hasta - cuadro())));
            if (i < 0) s.gancho = nuevo;
            else s.tramos = CO.cambiar(T, i, nuevo);
            const t = nuevo.claves[j].t;
            s.enGancho = i < 0;
            saltar(t + 0.001);
            u = CO.enPista(pista(), t, i < 0);
        } else if (que === 'corte') {
            s.tramos = CO.moverCorte(T, i, alCuadro(entre(T[i].desde + dt, 0, s.dura)));
            irA(s.tramos[i].desde + 0.001);
            u = pista().find((p) => p.i === i).va;
        } else {
            s.tramos = CO.correrBorde(T, i, que, alCuadro(entre(T[i][que] + dt, 0, s.dura)));
            const k = s.tramos.findIndex((p) => !p.fuera && (que === 'desde' ? p.hasta === T[i].hasta : p.desde === T[i].desde)), p = pista().find((q) => q.i === k);
            if (e.pointerType !== 'mouse') s.manijas = k;
            irA(que === 'desde' ? s.tramos[k].desde + 0.001 : s.tramos[k].hasta - cuadro() / 2);
            u = que === 'desde' ? p.va : p.va + p.hasta - p.desde;
        }
        s.centro = u - ((x - c.clientWidth / 2) / c.clientWidth) * s.ventana; // la manija, siempre abajo del dedo
        s.sinDibujar = true;
        pintarLinea();
        dibujarOnda();
    }, (e) => {
        if (!s?.tramos || s.hecho) return;
        const estaba = agarro, ahi = movio ? 0 : enU(e.offsetX), conPellizco = Boolean(ancho0);
        agarro = null;
        s.centro = null;
        if (conPellizco) return dibujarOnda();
        if (e.pointerType !== 'mouse' && !estaba) return movio ? soltarConEnvion() : tocarPedazo(e, ahi);
        if (!movio && estaba?.que === 'sub') irALinea(estaba.linea);
        else if (!movio && estaba?.que === 'led') irAPista(ahi);
        else if (!movio) irAPista(estaba ? estaba.u - (estaba.que === 'hasta' ? cuadro() / 2 : 0) : ahi);
        else if (estaba) {
            s.estira = true; // sigue con sus manijas, para seguir ajustando
            pantalla.cambio();
            s.estira = false;
        }
        dibujarOnda();
    });
    // Un toque: el cursor va ahí y ese pedazo queda con sus manijas; otro toque en el mismo se las saca. En un rombo, al fotograma.
    const tocarPedazo = (e, u) => {
        const enX = (q) => c.clientWidth / 2 + ((q - cursor()) / s.ventana) * c.clientWidth;
        const clave = e.offsetY > c.clientHeight - ALTO_CLAVES - 8 ? clavesEnPista().map((k) => ({ ...k, d: Math.abs(enX(k.u) - e.offsetX) })).sort((a, b) => a.d - b.d)[0] : null;
        if (clave && clave.d < 18) return irAPista(clave.u);
        const p = u >= 0 && u <= CO.duraPista(pista()) ? pista().findLast((q) => u >= q.va) : null, i = p && p.i >= 0 ? p.i : null;
        s.manijas = i === s.manijas ? null : i;
        if (p) irAPista(u);
        dibujarOnda();
    };
    // Con el trackpad: dos dedos para los costados mueven la línea, y pellizcar acerca o aleja (como al marcar).
    c.addEventListener('wheel', (e) => {
        if (!s?.tramos || s.hecho || s.armando || agarro) return;
        if (e.ctrlKey) s.ventana = entre(s.ventana * Math.exp(e.deltaY / 100), 1, 64);
        else if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
            s.video.pause();
            u0 = performance.now() - (s.rueda?.cuando ?? 0) < 250 ? s.rueda.u : cursor();
            const u = entre(u0 + (e.deltaX / c.clientWidth) * s.ventana, 0, CO.duraPista(pista()));
            s.rueda = { u, cuando: performance.now() }; // el video tarda en llegar: se suma desde donde iba
            irAPista(u);
        } else return;
        e.preventDefault();
        dibujarOnda();
    }, { passive: false });
    // El cursor del mouse dice qué se agarra.
    c.addEventListener('pointermove', (e) => {
        if (!s?.tramos || e.buttons || e.pointerType !== 'mouse') return;
        const b = cerca(e);
        c.style.cursor = b ? (b.que === 'clave' ? 'pointer' : (b.que === 'sub' && b.j < 0) || b.cual === 'todo' ? 'grab' : 'ew-resize') : '';
    });
}
// En el video se arrastra la gráfica (para arriba o para abajo) o la cámara (para donde sea, si tiene lugar): lo que haya
// abajo del dedo. Con dos dedos, o pellizcando en el trackpad, la escala de la cámara.
export function arrastrarEnElVideo(c) {
    const dedos = new Map();
    let que = '', x0 = 0, y0 = 0, antes = null, pellizco = 0, movio = false;
    const lejos = () => {
        const [a, b] = [...dedos.values()];
        return Math.hypot(a.x - b.x, a.y - b.y);
    };
    const enLaGrafica = (e) => {
        const k = c.width / c.clientWidth, r = Math.round(14 * k);
        const d = c.getContext('2d').getImageData(Math.round(e.offsetX * k) - r, Math.round(e.offsetY * k) - r, 2 * r, 2 * r).data;
        for (let i = 3; i < d.length; i += 4) if (d[i] > 40) return true;
        return false;
    };
    // Al arrastrar con el mouse, el centro atrae apenas (4 puntos). Con el dedo no: se pegaba sin querer (PF, 23/12/2026: «sin
    // querer se centra automáticamente y no es lo que uno quiere»); para dejarla justo en el medio está el botón. La línea se ve
    // igual cuando está centrada.
    const guias = (v, h) => {
        const g = document.getElementById('cam-guias');
        g?.classList.toggle('en-v', v);
        g?.classList.toggle('en-h', h);
    };
    const alCentro = ({ x, y }, mouse) => {
        const iman = mouse ? 4 : 0.75, v = Math.abs(x) * c.clientWidth < iman, h = Math.abs(y) * c.clientHeight < iman;
        guias(v, h);
        return mouse ? { x: v ? 0 : x, y: h ? 0 : y } : { x, y };
    };
    c.addEventListener('pointerdown', (e) => {
        if (!s.tramos || s.armando || s.hecho || s.entera || dedos.size > 1) return;
        c.setPointerCapture?.(e.pointerId);
        dedos.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
        const una = chica() ? { camara: 'camara', grafica: 'grafica', texto: s.sub || losSubs().length ? 'texto' : 'nada' }[s.solapa] ?? 'nada' : ''; // en el celular, solo lo de la solapa
        if (una && una !== 'camara' && dedos.size === 2) return void (que = 'nada');
        if (pieza().claves && !['nada', 'grafica', 'texto'].includes(una)) s.video.pause(); // el fotograma va en un momento, no en varios
        if (dedos.size === 2) {
            pellizco = lejos();
            que = 'pellizco';
            movio = true;
            antes = camaraAca();
            if (pellizco) anotar('z');
            return;
        }
        x0 = e.offsetX;
        y0 = e.offsetY;
        const a = camaraAca(), aire = s.sobra.x * a.z > 1.005 || s.sobra.y * a.z > 1.005;
        movio = false;
        que = una || (enElTexto(e.offsetX / c.clientWidth, e.offsetY / c.clientHeight) ? 'texto' : aire && !enLaGrafica(e) ? 'camara' : 'grafica');
        if (que === 'texto' && una) enElTexto(0.5, 0.5 - (([activo(), ...s.guardados].find((q) => q.sub && SU.cualVa(q.sub, s.t) >= 0) ?? activo()).sub?.y ?? 0) / 3840); // con el dedo, el que se ve
        if (que === 'texto' && !s.sub) que = 'nada';
        mostrar(que);
        antes = que === 'texto' ? { y: s.sub.y } : que === 'camara' ? a : { alto: s.juego.encuadre ? Number(s.ronda.posY) || 0 : s.lugar.y };
    });
    c.addEventListener('pointermove', (e) => {
        if (!dedos.has(e.pointerId)) return;
        if (e.pointerType === 'mouse' && !e.buttons) return soltar(e);
        dedos.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
        if (que === 'pellizco') {
            if (dedos.size === 2 && pellizco) {
                const z = entre((antes.z * lejos()) / pellizco, CO.ESCALA.min, CO.ESCALA.max);
                ponerCamara({ z, x: (antes.x * z) / antes.z, y: (antes.y * z) / antes.z });
            }
            return;
        }
        const mouse = e.pointerType === 'mouse';
        if (!movio) {
            if (Math.hypot(e.offsetX - x0, e.offsetY - y0) < (mouse ? 3 : 8)) return;
            movio = true;
            if (!mouse) [x0, y0] = [e.offsetX, e.offsetY]; // sin el saltito de esos 8 puntos
        }
        if (que === 'nada') return;
        const dx = (e.offsetX - x0) / c.clientWidth, dy = (e.offsetY - y0) / c.clientHeight;
        if (que === 'texto') return ponerTexto({ y: Math.round(antes.y - dy * 3840) });
        anotar(que);
        if (que === 'camara') ponerCamara({ z: antes.z, ...alCentro(CO.encajar({ z: antes.z, x: antes.x + dx, y: antes.y + dy }, s.sobra), mouse) });
        else ponerAltura(s.juego.encuadre ? antes.alto - dy * 3840 : antes.alto + dy);
    });
    const soltar = (e) => {
        if (!dedos.delete(e.pointerId)) return;
        if (que === 'pellizco' && dedos.size) return; // que el dedo que queda no la mueva
        if (!dedos.size) {
            if (!movio && que !== 'pellizco' && e.type === 'pointerup' && chica()) {
                que = '';
                return reproducir(); // un toque
            }
            if (que === 'nada') return void (que = '');
            if (que === 'grafica') mirarLimites();
            que = '';
            guias(false, false);
            guardarLuego();
            pantalla.pintarPanel();
        }
    };
    for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(q, soltar);
    c.addEventListener('wheel', (e) => {
        if (!e.ctrlKey || !s.tramos || s.armando || s.hecho || s.entera) return;
        e.preventDefault();
        if (pieza().claves) s.video.pause();
        anotar('z');
        const a = camaraAca(), z = entre(a.z * Math.exp(-e.deltaY / 100), CO.ESCALA.min, CO.ESCALA.max);
        ponerCamara({ z, x: (a.x * z) / a.z, y: (a.y * z) / a.z });
        guardarLuego();
        pantalla.pintarPedazo();
    }, { passive: false });
}

export function encuadrar(enc) {
    anotar(`${enc}${performance.now()}`);
    const e = CO.encajar(s.encuadres[enc], s.sobra), p = pieza();
    if (CO.conClaves(p)) ponerCamara(e);
    else ponerPieza({ ...p, ...e, enc, claves: undefined });
    pantalla.cambio();
}
