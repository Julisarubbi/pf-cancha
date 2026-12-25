// El taller de gráficas, para los otros juegos: las gráficas de la biblioteca y ajustar una foto ahí mismo (el 11 ideal, el pan y queso…).
// Es una parte de js/taller.js (partido el 25/12/2026). Importa de la base (js/taller-base.js) y de las partes de más abajo; lo que necesita
// de más arriba lo pide por `pantalla`, el registro de la base.

import { fotoComoImagen } from './rondas.js';
import { encuadreAutomatico } from './automatica.js';
import { luzLimpia, fotoConLuz } from './luz.js';
import { leerJugadores, vistaDe, dibujar, mul, encuadreInicial, limitar, claveFoto, esMatriz, op, armarPNG } from './taller-imagenes.js';
import { C, R_FOTO, cargarImagen, fotoParaGuardar, conOtraFoto, LADO_VISTA, achicada } from './taller-base.js';

// ---------- Para otros juegos (el pan y queso, PF, 21/12/2026) ----------
// La biblioteca, la miniatura de uno (como en la biblioteca) y la foto recortada en su círculo, sin el aro: un cuadrado
// de `lado` px con lo que entra en el círculo de la gráfica, en WebP. La de un archivo subido va con la automática
// (si no encuentra la cara, como entra al subirla en el taller).
export const jugadoresDelTaller = () => leerJugadores().map(({ id, nombre, pais, aro }) => ({ id, nombre, pais, aro }));
export function pintarMiniDelTaller(cv, id) {
    const j = leerJugadores().find((x) => x.id === id);
    if (!j) return;
    dibujar(cv, j, null, false);
    vistaDe(j).then((v) => cv.isConnected && dibujar(cv, j, v, false));
}
function lienzoDe(img, A, lado) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = lado;
    const ctx = cv.getContext('2d');
    const u = lado / (2 * R_FOTO);
    const M = mul([u, 0, 0, u, -(C - R_FOTO) * u, -(C - R_FOTO) * u], A);
    ctx.setTransform(M[0], M[1], M[2], M[3], M[4], M[5]);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0);
    return cv;
}
const circuloDe = (img, A, lado) => lienzoDe(img, A, lado).toDataURL('image/webp', 0.9);
export async function circuloDeArchivo(archivo, lado = 768) {
    const img = await cargarImagen(archivo);
    const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    let A = null;
    try {
        A = await encuadreAutomatico(img, w, h);
    } catch {
        /* sin la automática: como entra al subirla */
    }
    return circuloDe(img, limitar(A ?? encuadreInicial(w, h), w, h), lado);
}

// ---------- Ajustar la foto ahí mismo (el 11 ideal y el pan y queso; PF, 22/12/2026) ----------
// «Más útil si ya estando en el 11 ideal pueda modificar la gráfica». Una foto ajustable es { img, w, h, A, A0, luz }: la
// imagen entera, sus medidas, el encuadre (la matriz de siempre), cómo entró y la luz.
//
// Una subida: `blob` es la entera, para guardarla (como en el taller, tal cual), y entra con la automática.
export async function ajustableDeArchivo(archivo) {
    const { blob, w, h, img } = await fotoParaGuardar(archivo);
    const auto = await encuadreAutomatico(img, w, h).catch(() => null); // sin la automática: como entra al subirla
    const A = limitar(auto ?? encuadreInicial(w, h), w, h);
    return { img, blob, w, h, A, A0: A.slice(), luz: null };
}
// Uno de la biblioteca, con el encuadre y la luz que tiene allá, o con los suyos (`ya`) si acá ya se ajustó. Lo que se
// ajuste acá no cambia el del taller. null si ya no está en la biblioteca.
export async function ajustableDelTaller(id, ya = null) {
    const j = leerJugadores().find((x) => x.id === id);
    const blob = j ? await fotoComoImagen(claveFoto(j.id)) : null;
    if (!blob) return null;
    const img = await cargarImagen(blob);
    const suyo = (A, aca) => limitar(aca ? conOtraFoto(aca, ya.w, ya.h, j.w, j.h) : A, j.w, j.h); // si allá le cambiaron la foto, encimada
    return { img, w: j.w, h: j.h, A: suyo(j.A, ya?.A), A0: suyo(j.A, ya?.A0), luz: ya ? luzLimpia(ya.luz) : j.luz ?? null };
}
// Una guardada, con su encuadre (`ya`); sin encuadre, entera adentro del círculo.
export async function ajustableDe(blob, ya = null) {
    const img = await cargarImagen(blob);
    const w = img.naturalWidth, h = img.naturalHeight;
    const k = (2 * R_FOTO) / Math.min(w, h);
    const entera = [k, 0, 0, k, C - (k * w) / 2, C - (k * h) / 2];
    const de = (A) => limitar(esMatriz(A) ? A : entera, w, h);
    return { img, w, h, A: de(ya?.A), A0: de(ya?.A0), luz: luzLimpia(ya?.luz) };
}
const conSuLuz = (f) => (f.luz ? (f.conLuz ??= fotoConLuz(f.img, f.luz)) : f.img);
// El encuadre llevado a una imagen de otra medida (la entera guardada o la vista).
const encuadreEn = (f, im) => mul(f.A, [f.w / (im.naturalWidth || im.width), 0, 0, f.h / (im.naturalHeight || im.height), 0, 0]);
export const lienzoAjustado = (f, lado) => lienzoDe(conSuLuz(f), encuadreEn(f, conSuLuz(f)), lado); // sin comprimir, para seguir armando
export const circuloAjustado = (f, lado = 768) => circuloDe(conSuLuz(f), encuadreEn(f, conSuLuz(f)), lado);

// El ajuste, adentro de `caja`: la foto se arrastra (con dos dedos, o pellizcando el trackpad, se agranda y se gira), y
// los botones. Cómo se ve lo dice el juego: `marco` = { ancho, alto, x, y }, en radios del círculo, y
// `dibujar(ctx, x, y, r, foto)` la pinta como sale en el video. `alCambiar()` se llama con cada cambio. Devuelve
// { poner(f), pintar() }: poner cambia la foto (null: sin foto).
export function montarAjuste(caja, { marco, dibujar: dibujarMarco, alCambiar }) {
    const pct = (v) => `${(v * 100).toFixed(3)}%`;
    caja.innerHTML = `<div class="foto-ajuste-lienzo" style="aspect-ratio:${marco.ancho} / ${marco.alto}"><canvas aria-hidden="true"></canvas><div class="foto-ajuste-zona" tabindex="0" role="img" aria-label="La foto: arrastrala para moverla, o con las flechas" style="left:${pct((marco.x - 1) / marco.ancho)};top:${pct((marco.y - 1) / marco.alto)};width:${pct(2 / marco.ancho)};height:${pct(2 / marco.alto)}"></div></div>
<div class="foto-ajuste-controles"><div class="taller-botones taller-gestos"><button type="button" data-paso="menos" aria-label="Achicar" title="Achicar">−</button><button type="button" data-paso="mas" aria-label="Agrandar" title="Agrandar">+</button><button type="button" data-paso="izq" aria-label="Girar a la izquierda" title="Girar a la izquierda">↺</button><button type="button" data-paso="der" aria-label="Girar a la derecha" title="Girar a la derecha">↻</button></div>
<div class="taller-botones"><button type="button" data-ajuste-atras>Deshacer</button><button type="button" data-ajuste-cero>Como entró</button></div></div>`;
    const cv = caja.querySelector('canvas'), zona = caja.querySelector('.foto-ajuste-zona'), controles = caja.querySelector('.foto-ajuste-controles');
    const atras = caja.querySelector('[data-ajuste-atras]'), cero = caja.querySelector('[data-ajuste-cero]');
    const chico = document.createElement('canvas');
    let f = null, vista = null, pila = [], pedido = 0;
    const pintar = () => {
        if (pedido) return;
        pedido = requestAnimationFrame(() => {
            pedido = 0;
            const px = Math.round(cv.clientWidth * (window.devicePixelRatio || 1));
            if (!px) return;
            const alto = Math.round((px * marco.alto) / marco.ancho), r = px / marco.ancho;
            if (cv.width !== px || cv.height !== alto) {
                cv.width = px;
                cv.height = alto;
            }
            if (f) {
                const lado = Math.round(2 * r), u = lado / (2 * R_FOTO);
                if (chico.width !== lado) chico.width = chico.height = lado;
                const c = chico.getContext('2d');
                c.setTransform(1, 0, 0, 1, 0, 0);
                c.clearRect(0, 0, lado, lado);
                c.setTransform(...mul([u, 0, 0, u, -(C - R_FOTO) * u, -(C - R_FOTO) * u], encuadreEn(f, vista)));
                c.imageSmoothingQuality = 'high';
                c.drawImage(vista, 0, 0);
            }
            const ctx = cv.getContext('2d');
            ctx.clearRect(0, 0, px, alto);
            dibujarMarco(ctx, marco.x * r, marco.y * r, r, f ? chico : null);
            zona.hidden = controles.hidden = !f;
            atras.disabled = !pila.length;
            cero.disabled = !f || f.A.every((v, i) => Math.abs(v - f.A0[i]) < 1e-6);
        });
    };
    const recordar = () => {
        pila.push(f.A.slice());
        if (pila.length > 50) pila.shift();
    };
    const poner = (A) => {
        f.A = limitar(A, f.w, f.h);
        pintar();
        alCambiar();
    };
    const mover = (p, s, th, dx, dy) => poner(mul(op(p, s, th, dx, dy), f.A));
    // Dónde está el dedo, en las medidas de la gráfica. Solo cuenta adentro del círculo (la zona está recortada).
    const lugar = (e) => {
        const r = zona.getBoundingClientRect();
        return [C - R_FOTO + ((e.clientX - r.left) / r.width) * 2 * R_FOTO, C - R_FOTO + ((e.clientY - r.top) / r.height) * 2 * R_FOTO];
    };
    const dedos = new Map();
    let previo = null;
    const resumen = () => {
        const [p, q] = [...dedos.values()];
        return q ? { c: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], d: Math.hypot(q[0] - p[0], q[1] - p[1]), a: Math.atan2(q[1] - p[1], q[0] - p[0]), n: 2 } : { c: p, d: 1, a: 0, n: 1 };
    };
    zona.addEventListener('pointerdown', (e) => {
        if (!f || dedos.size >= 2 || e.button > 0) return;
        zona.setPointerCapture(e.pointerId);
        dedos.set(e.pointerId, lugar(e));
        previo = resumen();
        zona.classList.add('agarrado');
    });
    let empezado = false; // lo de antes se guarda recién con el primer movimiento: un toque solo no se «deshace»
    zona.addEventListener('pointermove', (e) => {
        if (!f || !dedos.has(e.pointerId)) return;
        dedos.set(e.pointerId, lugar(e));
        const ya = resumen();
        if (previo?.n === ya.n) {
            if (!empezado) recordar();
            empezado = true;
            mover(previo.c, ya.n === 2 && previo.d > 0 ? ya.d / previo.d : 1, ya.a - previo.a, ya.c[0] - previo.c[0], ya.c[1] - previo.c[1]);
        }
        previo = ya;
    });
    const soltar = (e) => {
        dedos.delete(e.pointerId);
        previo = dedos.size ? resumen() : null;
        if (dedos.size) return;
        empezado = false;
        zona.classList.remove('agarrado');
    };
    zona.addEventListener('pointerup', soltar);
    zona.addEventListener('pointercancel', soltar);
    // Pellizcar el trackpad (llega como rueda con Ctrl); deslizar con dos dedos mueve la página, como siempre.
    let rueda = 0;
    zona.addEventListener('wheel', (e) => {
        if (!f || !e.ctrlKey) return;
        e.preventDefault();
        if (Date.now() - rueda > 400) recordar();
        rueda = Date.now();
        mover(lugar(e), Math.exp(-e.deltaY * 0.01), 0, 0, 0);
    }, { passive: false });
    // Safari en la Mac: pellizcar y girar en el trackpad.
    let gesto = null;
    zona.addEventListener('gesturestart', (e) => {
        if (!f || dedos.size) return;
        e.preventDefault();
        recordar();
        gesto = { s: 1, r: 0 };
    });
    zona.addEventListener('gesturechange', (e) => {
        if (!gesto || dedos.size) return;
        e.preventDefault();
        mover(lugar(e), e.scale / gesto.s, ((e.rotation - gesto.r) * Math.PI) / 180, 0, 0);
        gesto = { s: e.scale, r: e.rotation };
    });
    zona.addEventListener('gestureend', () => (gesto = null));
    zona.addEventListener('keydown', (e) => {
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (!f || !d) return;
        e.preventDefault();
        if (!e.repeat) recordar();
        const paso = e.shiftKey ? 100 : 20;
        mover([C, C], 1, 0, d[0] * paso, d[1] * paso);
    });
    // Un toque, un paso; apretado, sigue solo.
    const GIRO = Math.PI / 180, PASOS = { menos: [1 / 1.03, 0], mas: [1.03, 0], izq: [1, -GIRO], der: [1, GIRO] };
    for (const b of caja.querySelectorAll('[data-paso]')) {
        const paso = () => mover([C, C], ...PASOS[b.dataset.paso], 0, 0);
        let espera = 0, sigue = 0;
        const parar = () => {
            clearTimeout(espera);
            clearInterval(sigue);
        };
        b.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            parar();
            recordar();
            paso();
            espera = setTimeout(() => (sigue = setInterval(() => (b.isConnected && f ? paso() : parar()), 60)), 350);
        });
        for (const x of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(x, parar);
        b.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault();
            recordar();
            paso();
        });
    }
    atras.onclick = () => pila.length && poner(pila.pop());
    cero.onclick = () => {
        recordar();
        poner(f.A0.slice());
    };
    return {
        pintar,
        poner(nueva) {
            f = nueva;
            pila = [];
            vista = f ? achicada(conSuLuz(f), LADO_VISTA).cv : null;
            pintar();
        }
    };
}

// La gráfica entera de uno de la biblioteca (la foto con su aro, transparente afuera), de `lado` × `lado`, en WebP:
// «Mano a mano» (js/duelos.js) y «Calificá del 1 al 10» (js/calificar.js) usan las gráficas tal cual salen del taller.
export async function graficaDelTaller(id, lado = 768) {
    const j = leerJugadores().find((x) => x.id === id);
    if (!j) return null;
    const img = await cargarImagen(await armarPNG(j, lado));
    const cv = document.createElement('canvas');
    cv.width = cv.height = lado;
    cv.getContext('2d').drawImage(img, 0, 0, lado, lado);
    const url = cv.toDataURL('image/webp', 0.92);
    cv.width = cv.height = 1;
    return url;
}
