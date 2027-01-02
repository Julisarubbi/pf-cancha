// Armar de nuevo solo el tramo que cambió (PF, 31/12/2026 y 1/1/2027: «si después de armar corregís una marca… hoy se arma todo
// otra vez»). js/tramos-video.js, js/camara.js y js/grafica-quieta.js (la huella que vale de una sesión a otra), con una ronda
// del 11 ideal y el video de prueba, en 1080.
//   PU=<puerto> node tramos.mjs
import * as playwright from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'; import { readFileSync } from 'node:fs';
const B = `http://localhost:${process.env.PU ?? '8791'}/index.html`;
let bien = 0, mal = 0; const ok = (q, c, x = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(x)?.slice(0, 700))); };
const U = ['UNO', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE'];
const eI = { id: 'e1', nombre: 'De prueba', titulo: '7 ideal', conDT: false, formacion: '2-3-1', equipos: [{ nombre: 'EQUIPO', anio: '', color: '#6CB4EE' }, {}], duelos: U.map((n) => ({ a: { nombre: n }, b: { nombre: '' } })) };
const CARA = 'data:image/jpeg;base64,' + readFileSync('/tmp/cam/cara.jpg').toString('base64');
const b = await playwright.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const dichos = [];
let responde = () => true; // qué se contesta a cada cartel de la app
const abrir = async (opciones) => {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...opciones }), p = await ctx.newPage(), err = [];
    p.on('pageerror', (e) => err.push(String(e).slice(0, 300))); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && err.push('consola: ' + m.text().slice(0, 300)));
    await p.exposeFunction('__cartelDePrueba', (texto) => { dichos.push(texto); return responde(texto) !== false; });
    await p.addInitScript(() => { new MutationObserver(async () => { const c = document.querySelector('.cartel-fondo:not([data-visto])'); if (!c) return; c.dataset.visto = '1';
        const texto = [c.querySelector('.cartel-titulo')?.textContent ?? '', ...[...c.querySelectorAll('.cartel-texto p')].map((x) => x.textContent)].join(' ').trim();
        const si = await window.__cartelDePrueba(texto); (c.querySelector(si ? '[data-cartel="si"]' : '[data-cartel="no"]') ?? c.querySelector('[data-cartel="si"]')).click(); }).observe(document, { childList: true, subtree: true }); });
    await ctx.addInitScript((a) => { if (!localStorage.getItem('pfc:ideal:ediciones')) { localStorage.setItem('pfc:ideal:ediciones', JSON.stringify([a])); localStorage.setItem('pfc:cargar-video:solo-sonido', '0'); localStorage.setItem('pfc:camara:calidad', JSON.stringify('1080')); } }, eI);
    // La pantalla prendida, de mentira, para contar cuándo se pide y cuándo se suelta. Y la cuenta de cada cuadro que entra al compresor.
    await p.addInitScript(() => {
        window.__prendida = { pedidos: 0, sueltos: 0 };
        Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => { window.__prendida.pedidos++; return { release: async () => { window.__prendida.sueltos++; }, addEventListener() {} }; } } });
        window.__cuadros = []; window.__mirar = false;
        const Real = window.VideoFrame;
        if (Real) window.VideoFrame = new Proxy(Real, { construct(T, a) {
            const [f, o] = a;
            if (window.__mirar && (f instanceof OffscreenCanvas || f instanceof HTMLCanvasElement)) { const u = new Uint32Array(f.getContext('2d').getImageData(0, 0, f.width, f.height).data.buffer); let h = 2166136261; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 16777619); } window.__cuadros.push([o.timestamp, h >>> 0]); }
            return new T(...a); } });
    });
    await p.goto(B + '#/ideal'); await p.waitForTimeout(400);
    await p.evaluate(async (CARA) => { const R = await import('/js/rondas.js'); for (let k = 0; k < 7; k++) await R.guardarFoto(`ideal:e1:${k}:a`, CARA); }, CARA);
    await p.goto(B + '#/ideal/e1/video'); await p.waitForSelector('#fv-archivo', { state: 'attached' }); await p.setInputFiles('#fv-archivo', '/tmp/cam/camara.mov');
    await p.waitForSelector('#fv-play', { timeout: 60000 }); await p.waitForTimeout(3000);
    for (let i = 0; i < 7; i++) { await p.evaluate((t) => { document.getElementById('fv-video').currentTime = t; }, 2 + i * 2.5); await p.waitForTimeout(400); await p.locator('[data-dijo]').first().click().catch(() => {}); await p.waitForTimeout(250); }
    await p.locator('#fv-cortar').click(); await p.waitForFunction(() => /\/camara$/.test(location.hash), null, { timeout: 60000 });
    await p.waitForSelector('#cam-play', { timeout: 60000 }); await p.waitForTimeout(3000);
    await p.evaluate(async () => { (await import('/js/camara-base.js')).s.calidad = '1080'; });
    return { ctx, p, err };
};
const cuadros = (p) => p.evaluate(() => window.__cuadros.map(([ts, h]) => [ts, h]));
const mirar = (p) => p.evaluate(() => { window.__cuadros = []; window.__mirar = true; });
const enPagina = (p, f, a) => p.evaluate(f, a);
const aAjustar = async (p) => { if (await p.locator('[data-cam="cambiar"]').count()) { await p.evaluate(() => document.querySelector('[data-cam="cambiar"]').click()); await p.waitForTimeout(600); } await p.evaluate(async () => { (await import('/js/camara-base.js')).s.calidad = '1080'; }); };
// Arma (con ARMAR, o con lo que haga `tocar`) y devuelve lo que salió: si fue solo lo que cambió, la lista de tramos y la
// cuenta de cada cuadro que entró al compresor.
const armar = async (p, tocar = null) => {
    if (!tocar) await aAjustar(p);
    await p.evaluate(() => { window.__titulos = []; window.__ojo?.disconnect(); window.__ojo = new MutationObserver(() => { const t = document.getElementById('cam-oscura-titulo')?.textContent; if (t && window.__titulos.at(-1) !== t) window.__titulos.push(t); }); window.__ojo.observe(document, { childList: true, subtree: true, characterData: true }); });
    await mirar(p);
    if (tocar) await tocar(); else await p.evaluate(() => document.getElementById('cam-arriba-armar').click());
    await p.waitForFunction(async () => { const s = (await import('/js/camara-base.js')).s; return s.armando; }, null, { timeout: 20000 }).catch(() => {});
    await p.waitForFunction(() => document.querySelector('.cam-listo') && !document.getElementById('cam-oscura'), null, { timeout: 600000 });
    await p.waitForFunction(() => !/Guardándolo/.test(document.getElementById('cam-en-la-app')?.textContent ?? 'Guardándolo'), null, { timeout: 60000 });
    const c = await cuadros(p); await p.evaluate(() => { window.__mirar = false; });
    const h = await p.evaluate(async () => { const s = (await import('/js/camara-base.js')).s, h = s.hecho; return { parcial: h.parcial, forma: h.forma, etapas: h.etapas, tramos: h.tramos ? h.tramos.tramos.map((x) => ({ ...x })) : null, tardo: document.querySelector('.cam-tardo')?.textContent ?? '', peso: h.archivo.size, titulos: window.__titulos, boton: document.querySelectorAll('[data-cam="armar-de-cero"]').length, guardado: s.armado?.tramos ? s.armado.tramos.tramos.length : 0, anotado: JSON.parse(localStorage.getItem('pfc:reporte:armados') ?? '[]').at(-1)?.texto ?? '' }; });
    return { ...h, entraron: c, porTs: new Map(c) };
};
// Los cuadros de un video, abiertos uno por uno: la cuenta de los puntos de cada uno, cuáles son clave, y si suena.
const abrirVideo = (p) => p.evaluate(async () => {
    const s = (await import('/js/camara-base.js')).s, C = await import('/js/camara.js');
    const archivo = s.hecho.archivo, cam = await C.abrirCamara(archivo), T = cam.video.tabla;
    const l = new OffscreenCanvas(270, 480), x = l.getContext('2d', { willReadFrequently: true }), cuentas = [];
    let falla = null;
    const deco = new VideoDecoder({ output: (f) => { x.drawImage(f, 0, 0, 270, 480); const d = new Uint32Array(x.getImageData(0, 0, 270, 480).data.buffer); let a = 0; for (let i = 0; i < d.length; i++) a = (Math.imul(a, 31) + d[i]) >>> 0; cuentas.push([f.timestamp, a]); f.close(); }, error: (e) => (falla = String(e)) });
    deco.configure({ ...cam.video.config, optimizeForLatency: false });
    for (let k = 0; k < T.n; k++) deco.decode(new EncodedVideoChunk({ type: T.clave[k] ? 'key' : 'delta', timestamp: Math.round(T.t[k] * 1e6), data: new Uint8Array(await archivo.slice(T.lugar[k], T.lugar[k] + T.largo[k]).arrayBuffer()) }));
    await deco.flush(); deco.close();
    const v = Object.assign(document.createElement('video'), { muted: true, src: URL.createObjectURL(archivo) }); await new Promise((ok) => { v.onloadedmetadata = ok; v.onerror = ok; });
    let suena = 0; // los bytes del sonido, para saber si cambió
    if (cam.sonido) { const S = cam.sonido.tabla; for (let k = 0; k < S.n; k += 37) { const d = new Uint8Array(await archivo.slice(S.lugar[k], S.lugar[k] + S.largo[k]).arrayBuffer()); for (const b of d) suena = (Math.imul(suena, 31) + b) >>> 0; } }
    return { falla, n: T.n, claves: [...T.clave].reduce((a, c, k) => (c ? [...a, k] : a), []), cuentas: cuentas.sort((a, b) => a[0] - b[0]).map((c) => c[1]), sonido: Boolean(cam.sonido), suena, dura: Math.round(v.duration * 100) / 100, ancho: v.videoWidth, alto: v.videoHeight };
});
const igual = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
// De un armado, de qué cuadro a qué cuadro va cada tramo ([desde, hasta) en cuadros del terminado) y si se armó.
const lugares = (R) => { let va = 0; return R.tramos.map((x) => { const l = { desde: va, hasta: va + x.n, t: x.t, f: x.f }; va += x.n; return l; }); };
const irA = (p, t) => p.evaluate(async (t) => { (await import('/js/camara-base.js')).irA(t); }, t);
const herramienta = async (p, que, t) => { await irA(p, t); await p.waitForTimeout(120); await p.evaluate((que) => document.querySelector(`[data-cam="${que}"]`).click(), que); await p.waitForTimeout(200); };
const partesDe = (p) => p.evaluate(async () => (await import('/js/camara-base.js')).s.tramos.filter((x) => !x.fuera).map((x) => [Math.round(x.desde * 100) / 100, Math.round(x.hasta * 100) / 100]));

const { ctx, p, err } = await abrir({ viewport: { width: 1280, height: 800 } });
const ETAPA = process.env.ETAPA ?? '';

// ---------- 1. El primero se arma entero, y queda con la lista de sus tramos ----------
const A = await armar(p), vA = await abrirVideo(p);
ok('el primero se arma entero', A.parcial === null && A.entraron.length === 720 && vA.n === 720 && !A.boton && igual(A.titulos, ['Armando el video']), [A.parcial, A.entraron.length, A.titulos]);
ok('queda con la lista de sus tramos: uno por cada cuadro clave, todos con su huella, y guardada con el video', A.tramos?.length === vA.claves.length && A.tramos.every((x) => /^[0-9a-f]{16}$/.test(x.f)) && A.tramos.reduce((a, x) => a + x.n, 0) === 720 && igual(lugares(A).map((l) => l.desde), vA.claves) && A.guardado === A.tramos.length, [A.tramos?.length, vA.claves, A.guardado]);
console.log('  (etapas A)', JSON.stringify(A.etapas));

// ---------- 2. De nuevo, sin cambiar nada: no entra ni un cuadro al compresor ----------
const B_ = await armar(p), vB = await abrirVideo(p);
ok('sin cambiar nada, no entra ni un cuadro al compresor y dice que se copió', B_.parcial?.armados === 0 && B_.parcial.de === A.tramos.length && B_.entraron.length === 0 && /la imagen no cambió, así que se copió del armado anterior/.test(B_.tardo), [B_.parcial, B_.entraron.length, B_.tardo]);
ok('el video es el mismo: cada cuadro, los cuadros clave, el sonido y lo que dura', vB.falla === null && igual(vA.cuentas, vB.cuentas) && igual(vA.claves, vB.claves) && vB.sonido && vB.suena === vA.suena && vB.dura === vA.dura && vB.ancho === 1080 && vB.alto === 1920 && B_.peso === A.peso, [vB.falla, vB.n, vB.dura, vA.dura, A.peso, B_.peso]);
ok('mientras tanto dice qué está haciendo', igual(B_.titulos, ['Armando el video', 'Mirando qué cambió', 'Armando el video: solo lo que cambió']) || igual(B_.titulos, ['Armando el video', 'Armando el video: solo lo que cambió']), B_.titulos);
ok('tarda mucho menos, y queda anotado para el reporte', B_.etapas.total < A.etapas.total / 4 && /solo lo que cambió: 0 de 12 tramos, 0 de 720 cuadros/.test(B_.anotado) && B_.etapas.pegados === 720, [A.etapas.total, B_.etapas.total, B_.anotado.slice(0, 260)]);
ok('la lista de tramos que queda es la misma, y sirve para la próxima', JSON.stringify(B_.tramos) === JSON.stringify(A.tramos) && B_.guardado === 12 && B_.boton === 1, [B_.guardado, B_.boton]);
console.log('  (etapas B)', JSON.stringify(B_.etapas));
if (ETAPA === '2') { console.log(err); await b.close(); process.exit(0); }

// ---------- 3. Se corrige una marca: se arma de nuevo solo ese pedazo ----------
// «Corregir las marcas»: se deshace la última (a los 17 s) y se marca a los 18 s.
await aAjustar(p);
await p.evaluate(() => document.querySelector('[data-marcas]').click()); await p.waitForSelector('#fv-play', { timeout: 60000 }); await p.waitForTimeout(1500);
await p.evaluate(() => document.querySelector('[data-accion="deshacer"]').click()); await p.waitForTimeout(300);
await p.evaluate(() => { document.getElementById('fv-video').currentTime = 18; }); await p.waitForTimeout(500); await p.locator('[data-dijo]').first().click(); await p.waitForTimeout(300);
await p.locator('#fv-cortar').click(); await p.waitForFunction(() => /\/camara$/.test(location.hash), null, { timeout: 60000 }); await p.waitForSelector('#cam-play', { timeout: 60000 }); await p.waitForTimeout(2500);
const C = await armar(p), vC = await abrirVideo(p), LC = lugares(C);
const cambiados = LC.map((l, g) => g).filter((g) => C.tramos[g].f !== A.tramos[g].f);
ok('corregida una marca, se arman de nuevo solo los tramos donde cambia la gráfica', C.parcial && cambiados.length >= 1 && cambiados.length <= 6 && cambiados.includes(8) && C.parcial.armados === cambiados.length && C.parcial.de === 12 && cambiados.every((g) => LC[g].t >= 12e6), [C.parcial, cambiados, C.tardo]);
ok('al compresor entran solo los cuadros de esos tramos', C.entraron.length === cambiados.reduce((a, g) => a + C.tramos[g].n, 0) && C.entraron.length === C.parcial.cuadros && C.etapas.pegados === 720 - C.entraron.length, [C.entraron.length, C.parcial, C.etapas.pegados]);
ok('y lo dice: cuánto del video hubo que armar', new RegExp(`se volvió a armar solo lo que cambió, 0:0${cambiados.length * 2},0 de 0:24,0`).test(C.tardo) && C.boton === 1, C.tardo);
ok('lo que no cambió sale igual que antes, cuadro por cuadro; lo que cambió, distinto', vC.falla === null && vC.n === 720 && igual(vC.claves, vA.claves) && LC.every((l, g) => cambiados.includes(g) || igual(vC.cuentas.slice(l.desde, l.hasta), vA.cuentas.slice(l.desde, l.hasta))) && cambiados.some((g) => !igual(vC.cuentas.slice(LC[g].desde, LC[g].hasta), vA.cuentas.slice(LC[g].desde, LC[g].hasta))) && vC.sonido && vC.dura === vA.dura, [vC.falla, vC.n, vC.dura]);
// ---------- 3 (sigue). Un subtítulo nuevo: se arma solo donde se ve ----------
// (Es el primer subtítulo: recién ahora se carga su letra. Eso no tiene que cambiar la huella de lo demás.)
await aAjustar(p);
await p.evaluate(() => document.querySelector('[data-ir="texto"]').click()); await p.waitForTimeout(500);
await irA(p, 5); await p.waitForTimeout(300); await p.evaluate(() => document.querySelector('[data-cam="sub-nuevo"]').click()); await p.waitForTimeout(400);
await p.fill('#cam-frase', 'Messi es el mejor'); await p.waitForTimeout(600);
await irA(p, 7); await p.waitForTimeout(300); await p.evaluate(() => document.querySelector('[data-cam="sub-termina"]').click()); await p.waitForTimeout(900);
const C2 = await armar(p), vC2 = await abrirVideo(p);
const conSub = C2.tramos.map((x, g) => g).filter((g) => C2.tramos[g].f !== C.tramos[g].f);
ok('con un subtítulo nuevo de 5 a 7 s, se arman solo los dos tramos donde se ve', JSON.stringify(conSub) === '[2,3]' && C2.parcial?.armados === 2 && C2.entraron.length === 120 && vC2.n === 720 && vC2.falla === null, [conSub, C2.parcial, C2.entraron.length]);
// «Armarlo entero de nuevo»: todo al compresor. Lo armado por pedazos es lo mismo que sale armando todo.
const D = await armar(p, () => p.evaluate(() => document.querySelector('[data-cam="armar-de-cero"]').click())), vD = await abrirVideo(p);
ok('«armarlo entero de nuevo» arma todo', D.parcial === null && D.entraron.length === 720 && !D.boton && igual(D.titulos, ['Armando el video']) && JSON.stringify(D.tramos) === JSON.stringify(C2.tramos) && vD.n === 720 && vD.falla === null, [D.parcial, D.entraron.length, D.titulos]);
ok('lo que se armó de nuevo (la marca, el subtítulo) es, punto por punto, lo que entra al compresor armando todo', C.entraron.length > 0 && [...C.entraron, ...C2.entraron].every(([ts, h]) => D.porTs.get(ts) === h), [...C.entraron, ...C2.entraron].filter(([ts, h]) => D.porTs.get(ts) !== h).length);
// La huella no miente: donde dio igual que la primera vez, armando todo entran los mismos cuadros; donde dio distinto, no.
const distintos = [...new Set([...cambiados, ...conSub])], trozo = (R, l) => JSON.stringify(R.entraron.slice(l.desde, l.hasta));
ok('donde la huella dio igual, los cuadros son los mismos que la primera vez; donde dio distinto, cambiaron', LC.every((l, g) => distintos.includes(g) || trozo(D, l) === trozo(A, l)) && distintos.every((g) => trozo(D, LC[g]) !== trozo(A, LC[g])), distintos);
// Dibujar cada tramo de cero (el lienzo y la capa, como nuevos en cada cuadro clave) no cambia ni un punto.
await aAjustar(p); await p.evaluate(async () => { (await import('/js/camara.js')).usarLimpieza(false); });
const A0 = await armar(p, () => p.evaluate(async () => { (await import('/js/camara-base.js')).pantalla.armar({ deCero: true }); })), vA0 = await abrirVideo(p);
await p.evaluate(async () => { (await import('/js/camara.js')).usarLimpieza(true); });
ok('dibujar cada tramo de cero no cambia ni un punto (con la gráfica y un subtítulo)', A0.parcial === null && A0.entraron.length === 720 && JSON.stringify(A0.entraron) === JSON.stringify(D.entraron), [A0.entraron.length, A0.entraron.filter(([ts, h]) => D.porTs.get(ts) !== h).length]);
console.log('  (etapas C)', JSON.stringify(C.etapas));
if (ETAPA === '3') { console.log(err); await b.close(); process.exit(0); }

// ---------- 4. Otro día: se cierra la página y se vuelve a abrir ----------
await p.reload(); await p.waitForSelector('#cam-archivo', { state: 'attached', timeout: 30000 }); await p.setInputFiles('#cam-archivo', '/tmp/cam/camara.mov');
await p.waitForSelector('#cam-play', { timeout: 60000 }); await p.waitForTimeout(3000);
const E = await armar(p), vE = await abrirVideo(p);
ok('otro día, con la página recién abierta, sin cambios no entra ni un cuadro: la huella vale de una vez a la otra', E.parcial?.armados === 0 && E.entraron.length === 0 && vE.falla === null && igual(vE.cuentas, vA0.cuentas) && vE.sonido, [E.parcial, E.entraron.length, E.tardo]);

// ---------- 5. Los cortes: lo que sigue igual se aprovecha aunque caiga en otro momento del video ----------
// (Los cuadros de la cámara se nombran por su número: el del segundo 21 es el 630. `deD`: los que entraron armando todo.)
const deD = (desde, hasta) => D.entraron.slice(desde, hasta).map((x) => x[1]), cuentasDe = (R) => R.entraron.map((x) => x[1]);
const nro = (t) => Math.round(t * 30), largo = (P) => P.reduce((a, [d, h]) => a + nro(h) - nro(d), 0);
await aAjustar(p); await herramienta(p, 'termina', 21);
const F1 = await armar(p), vF1 = await abrirVideo(p), P1 = await partesDe(p), N1 = nro(P1[0][1]);
ok('sacando el final (termina a los 21 s), se arma solo el último tramo, que quedó más corto', P1.length === 1 && P1[0][0] === 0 && N1 >= 630 && N1 <= 632 && F1.parcial?.armados === 1 && igual(cuentasDe(F1), deD(600, N1)) && vF1.n === N1 && Math.abs(vF1.dura - N1 / 30) < 0.02 && vF1.falla === null && igual(vF1.cuentas.slice(0, 600), vE.cuentas.slice(0, 600)), [P1, F1.parcial, F1.entraron.length, vF1.n, vF1.dura]);
await aAjustar(p); await herramienta(p, 'empieza', 1);
const F2 = await armar(p), vF2 = await abrirVideo(p), P2 = await partesDe(p);
ok('sacando el comienzo (empieza al segundo 1), se arma solo el primer segundo: lo demás se corre y se copia', P2.length === 1 && P2[0][0] === 1 && F2.parcial?.armados === 1 && igual(cuentasDe(F2), deD(30, 60)) && vF2.n === N1 - 30 && vF2.falla === null && igual(vF2.cuentas.slice(30), vF1.cuentas.slice(60)) && vF2.claves[0] === 0, [P2, F2.parcial, F2.entraron.length, vF2.n, vF2.dura]);
// Sacar un pedazo del medio (de 9 a 11 s, con una marca adentro): cambia la gráfica de un poco antes (desde los 7,6 s la
// cancha ya se prepara para esa marca) y de más adelante, así que acá se compara contra armar todo.
await aAjustar(p); await herramienta(p, 'dividir', 9); await herramienta(p, 'dividir', 11); await herramienta(p, 'sacar', 10);
const F3 = await armar(p), vF3 = await abrirVideo(p), P3 = await partesDe(p);
ok('sacando un pedazo del medio (de 9 a 11 s), lo de antes del corte se copia, cuadro por cuadro', JSON.stringify(P3.map((x) => x[0])) === '[1,11]' && P3[0][1] === 9 && F3.parcial && F3.parcial.armados >= 2 && F3.parcial.armados < F3.parcial.de && vF3.n === largo(P3) && vF3.falla === null && vF3.claves.includes(240) && igual(vF3.cuentas.slice(0, 150), vF2.cuentas.slice(0, 150)) && F3.entraron.every(([ts]) => ts >= 5e6), [P3, F3.parcial, F3.entraron.length, vF3.n, vF3.claves]);
const I3 = await armar(p, () => p.evaluate(() => document.querySelector('[data-cam="armar-de-cero"]').click()));
ok('y lo que se armó es lo que entra al compresor armando todo', I3.parcial === null && I3.entraron.length === largo(P3) && F3.entraron.length > 0 && F3.entraron.every(([ts, h]) => I3.porTs.get(ts) === h), [I3.entraron.length, F3.entraron.filter(([ts, h]) => I3.porTs.get(ts) !== h).length]);
await aAjustar(p); await herramienta(p, 'entero', 5);
const F4 = await armar(p), vF4 = await abrirVideo(p), P4 = await partesDe(p);
ok('con el video entero de nuevo, lo que vuelve se arma y el resto se copia', largo(P4) === 720 && P4[0][0] === 0 && P4.at(-1)[1] === 24 && F4.parcial && F4.parcial.armados >= 3 && F4.parcial.cuadros < 720 && F4.entraron.length === F4.parcial.cuadros && vF4.n === 720 && vF4.dura === 24 && vF4.falla === null && F4.tramos.reduce((a, x) => a + x.n, 0) === 720 && P4.every(([d]) => vF4.claves.includes(nro(d))), [P4, F4.parcial, F4.entraron.length, vF4.n, vF4.dura, vF4.claves]);
ok('y cada cuadro armado es el mismo que entraba armando todo, antes de los cortes', F4.entraron.length > 0 && F4.entraron.every(([ts, h]) => D.porTs.get(ts) === h), F4.entraron.filter(([ts, h]) => D.porTs.get(ts) !== h).length);

// ---------- 6. Si cambia solo el sonido, la imagen se copia entera ----------
// (Acá no hay con qué comprimir el sonido, así que no se puede mirar que suene distinto: se mira la imagen.)
await aAjustar(p); await p.evaluate(async () => { (await import('/js/camara-base.js')).s.vol.camara = 0; });
const G1 = await armar(p), vG1 = await abrirVideo(p);
ok('cambiando solo el sonido no entra ni un cuadro, y la imagen es la misma', G1.parcial?.armados === 0 && G1.entraron.length === 0 && igual(vG1.cuentas, vF4.cuentas) && vG1.falla === null, [G1.parcial, G1.entraron.length, vG1.sonido]);
await aAjustar(p); await p.evaluate(async () => { (await import('/js/camara-base.js')).s.vol.camara = 1; });
const G2 = await armar(p), vG2 = await abrirVideo(p);
ok('y con el sonido como estaba, tampoco; suena igual que la primera vez', G2.parcial?.armados === 0 && G2.entraron.length === 0 && igual(vG2.cuentas, vF4.cuentas) && vG2.sonido && vG2.suena === vA.suena, [G2.parcial, G2.entraron.length, vG2.sonido, vG2.suena, vA.suena]);

// ---------- 7. El zoom de un pedazo; y el compresor se cierra en el medio ----------
// `zoom(desde, z)`: le pone ese zoom a los pedazos que arrancan de ese segundo en adelante.
const zoom = (p, desde, z) => p.evaluate(async ([desde, z]) => { const B = await import('/js/camara-base.js'), s = B.s; s.tramos = s.tramos.map((x) => (x.fuera || x.desde < desde - 0.01 ? x : { ...x, z })); B.guardarLuego(); }, [desde, z]);
await aAjustar(p); await herramienta(p, 'dividir', 12); await zoom(p, 12, 1.3); await p.waitForTimeout(1200);
// Primero, cancelado en el medio: no queda nada a medias, y el video guardado sigue sirviendo.
const guardadoAhora = () => p.evaluate(async () => { const s = (await import('/js/camara-base.js')).s; return s.armado ? { peso: s.armado.archivo.size, tramos: JSON.stringify(s.armado.tramos.tramos), hecho: Boolean(s.hecho), armando: Boolean(s.armando) } : null; });
const antesDeCancelar = await guardadoAhora();
await mirar(p); await p.evaluate(() => document.getElementById('cam-arriba-armar').click());
await p.waitForFunction(() => window.__cuadros.length >= 40, null, { timeout: 60000 });
await p.evaluate(() => document.querySelector('[data-oscura="cancelar"]').click());
await p.waitForFunction(async () => { const s = (await import('/js/camara-base.js')).s; return !s.armando && !document.getElementById('cam-oscura'); }, null, { timeout: 30000, polling: 200 });
await p.waitForTimeout(800);
const cancelado = await guardadoAhora(), entraronAntes = (await cuadros(p)).length; await p.evaluate(() => { window.__mirar = false; });
ok('cancelando en el medio de armar lo que cambió: no queda nada a medias y el video guardado es el de antes', dichos.some((x) => /^¿Cancelar el armado\?/.test(x)) && cancelado && !cancelado.hecho && !cancelado.armando && cancelado.peso === antesDeCancelar.peso && cancelado.tramos === antesDeCancelar.tramos && entraronAntes >= 40 && entraronAntes < 390, [cancelado && { ...cancelado, tramos: undefined }, entraronAntes]);
await p.evaluate(() => { const real = VideoEncoder.prototype.encode; let n = 0; VideoEncoder.prototype.encode = function (...a) { if (++n === 100) this.close(); return real.apply(this, a); }; window.__sacar = () => { VideoEncoder.prototype.encode = real; }; });
const H = await armar(p), vH = await abrirVideo(p); await p.evaluate(() => window.__sacar());
// (El tramo viejo que arrancaba en el segundo 11 pasaba de los 12, donde ahora hay un corte: ese segundo también se arma.)
ok('con más zoom de los 12 s en adelante, se arma esa mitad y la primera se copia', H.parcial && H.parcial.cuadros === 390 && H.porTs.size === 390 && [...H.porTs.keys()].every((ts) => ts >= 11e6) && vH.n === 720 && vH.falla === null && igual(vH.cuentas.slice(0, 330), vF4.cuentas.slice(0, 330)) && !igual(vH.cuentas.slice(360), vF4.cuentas.slice(360)), [await partesDe(p), H.parcial, H.porTs.size, vH.n]);
ok('el compresor se cerró en el medio: se retomó desde el último tramo entero y el video salió completo', H.etapas.retomadas >= 1 && H.entraron.length > 390 && H.entraron.length <= 390 + 90 * H.etapas.retomadas && /retomado 1 vez/.test(H.anotado), [H.etapas.retomadas, H.etapas.motivos, H.entraron.length]);
const I = await armar(p, () => p.evaluate(() => document.querySelector('[data-cam="armar-de-cero"]').click()));
ok('lo armado de nuevo (con el corte en el medio y todo) es lo que entra al compresor armando todo', I.parcial === null && I.entraron.length === 720 && [...H.porTs].every(([ts, h]) => I.porTs.get(ts) === h) && JSON.stringify(I.entraron.slice(0, 360)) === JSON.stringify(D.entraron.slice(0, 360)), [I.entraron.length, [...H.porTs].filter(([ts, h]) => I.porTs.get(ts) !== h).length]);

// ---------- 8. Si cambió todo, se arma todo ----------
await aAjustar(p); await zoom(p, 0, 1.5); await p.waitForTimeout(1200);
const J = await armar(p);
ok('con otro zoom en todo el video no hay nada para copiar: se arma todo, sin decir otra cosa', J.parcial === null && J.entraron.length === 720 && !J.boton && !J.titulos.some((t) => /solo lo que cambió/.test(t)) && !/solo lo que cambió/.test(J.anotado) && / · entero: cambió todo · /.test(J.anotado) && J.guardado === J.tramos.length, [J.parcial, J.entraron.length, J.titulos]);

// ---------- 9. Si armar por pedazos no sale, se arma todo ----------
// (El compresor de hoy comprime de otra forma que el del video guardado: acá, de mentira, cambiándole un byte a lo anotado.)
await aAjustar(p); await zoom(p, 12, 1.6); await p.waitForTimeout(1200);
await p.evaluate(async () => { const s = (await import('/js/camara-base.js')).s, d = atob(s.armado.tramos.descripcion), otra = d.slice(0, -1) + String.fromCharCode(d.charCodeAt(d.length - 1) ^ 1); s.armado = { ...s.armado, tramos: { ...s.armado.tramos, descripcion: btoa(otra) } }; });
const K = await armar(p), vK = await abrirVideo(p);
ok('si el compresor no comprime como el del video guardado, lo deja y arma todo: el video sale entero y bien', K.parcial === null && K.porTs.size === 720 && K.entraron.length >= 720 && K.titulos.some((t) => /solo lo que cambió/.test(t)) && K.titulos.at(-1) === 'Armando el video' && !K.boton && vK.n === 720 && vK.falla === null && vK.dura === 24 && / · entero: por pedazos no salió \(El compresor nuevo comprime de otra forma/.test(K.anotado), [K.parcial, K.porTs.size, K.entraron.length, K.titulos, vK.n]);

// ---------- 10. Si el video guardado está roto, se arma todo ----------
await aAjustar(p);
await p.evaluate(async () => { const s = (await import('/js/camara-base.js')).s; s.armado = { ...s.armado, archivo: new File([s.armado.archivo.slice(0, Math.round(s.armado.archivo.size / 2))], s.armado.archivo.name, { type: 'video/mp4' }) }; });
const L = await armar(p), vL = await abrirVideo(p);
ok('con el video guardado cortado por la mitad, se arma todo como siempre, y queda anotado por qué', /entero: (el video guardado no se pudo leer|no se pudo mirar qué cambió)/.test(L.anotado) && L.parcial === null && L.entraron.length === 720 && L.entraron.every(([ts, h]) => K.porTs.get(ts) === h) && vL.n === 720 && vL.falla === null, [L.parcial, L.entraron.length, vL.n]);

// ---------- 11. Con el otro camino para leer la cámara (de a un cuadro, como cuando no se puede abrir directo) ----------
// Lo armado por un camino no se mezcla con lo armado por el otro; y por este camino también se arma solo lo que cambió.
await aAjustar(p); await herramienta(p, 'termina', 8); await p.waitForTimeout(300);
await p.evaluate(() => { const real = VideoDecoder.isConfigSupported; VideoDecoder.isConfigSupported = async () => ({ supported: false }); window.__sacar = () => { VideoDecoder.isConfigSupported = real; }; });
const O1 = await armar(p), P5 = await partesDe(p), N5 = largo(P5);
ok('con el otro camino, lo armado directo no se aprovecha: se arma todo', / · entero: cambió como · /.test(O1.anotado) && O1.parcial === null && O1.forma === 'de a un cuadro' && O1.entraron.length === N5 && N5 >= 240 && N5 <= 242, [O1.parcial, O1.forma, O1.entraron.length, P5]);
const O2 = await armar(p);
ok('de nuevo sin cambios, por el otro camino: no entra ni un cuadro', O2.parcial?.armados === 0 && O2.forma === 'de a un cuadro' && O2.entraron.length === 0, [O2.parcial, O2.forma, O2.entraron.length]);
await aAjustar(p); await herramienta(p, 'dividir', 4); await zoom(p, 4, 1.8); await p.waitForTimeout(1200);
const O3 = await armar(p), vO3 = await abrirVideo(p);
ok('con otro zoom de los 4 s en adelante, por el otro camino: se arma esa parte y el resto se copia', O3.parcial && O3.forma === 'de a un cuadro' && O3.entraron.length === N5 - 120 && O3.entraron.every(([ts]) => ts >= 4e6) && vO3.n === N5 && vO3.falla === null, [O3.parcial, O3.forma, O3.entraron.length, vO3.n]);
const O4 = await armar(p, () => p.evaluate(() => document.querySelector('[data-cam="armar-de-cero"]').click()));
ok('y es lo mismo que entra al compresor armando todo por ese camino', O4.parcial === null && O4.forma === 'de a un cuadro' && O4.entraron.length === N5 && O3.entraron.every(([ts, h]) => O4.porTs.get(ts) === h) && JSON.stringify(O4.entraron.slice(0, 120)) === JSON.stringify(O1.entraron.slice(0, 120)), [O4.entraron.length, O3.entraron.filter(([ts, h]) => O4.porTs.get(ts) !== h).length]);
await p.evaluate(() => window.__sacar());

// ---------- 12. Después de todo eso, sin cambios, de nuevo nada. Y el aviso, a la vista ----------
const M = await armar(p);
ok('de vuelta por el camino de siempre, lo armado por el otro no se aprovecha; y después, sin cambios, no entra ni un cuadro', M.parcial === null && M.forma === 'directo' && M.entraron.length === N5, [M.parcial, M.forma, M.entraron.length]);
const M2 = await armar(p);
ok('sin cambios no entra ni un cuadro, y queda el botón para armarlo entero', M2.parcial?.armados === 0 && M2.entraron.length === 0 && M2.boton === 1, [M2.parcial, M2.entraron.length]);
const cabe = () => p.evaluate(() => { const c = document.querySelector('.cam-de-cero'), b = c?.querySelector('button')?.getBoundingClientRect(), n = c?.querySelector('p'); return b ? { alto: Math.round(b.height), izq: b.left, der: b.right, ancho: innerWidth, texto: n.textContent, sobra: n.scrollWidth - n.clientWidth, despues: Boolean(document.querySelector('.limpio-botones').compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING) } : null; });
const enCompu = await cabe();
ok('en la compu: el aviso y «Armarlo entero de nuevo», abajo de los botones de bajar', enCompu && enCompu.despues && enCompu.izq >= 0 && enCompu.der <= enCompu.ancho && enCompu.sobra <= 0 && /se copió tal cual del armado anterior/.test(enCompu.texto), enCompu);
await p.screenshot({ path: '/tmp/v34/de-cero-compu.png' }).catch(() => {});
await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(600);
const enCelu = await cabe();
ok('en el celular: entra en el ancho y el botón tiene lugar para el dedo', enCelu && enCelu.alto >= 44 && enCelu.izq >= 0 && enCelu.der <= 390 && enCelu.sobra <= 0, enCelu);
await p.screenshot({ path: '/tmp/v34/de-cero-celular.png', fullPage: true }).catch(() => {});
ok('0 errores', err.length === 0, err);
console.log(`tramos: bien ${bien} · mal ${mal}`); await b.close();
