// Armar el video de la cámara: que gaste menos y que no se pierda, sin cambiar un solo cuadro (PF, 31/12/2026: «¿hay manera de
// que la exportación se pueda hacer en segundo plano y/o consuma menos batería?»; «bajaríamos la calidad del video final y no es
// la idea»). Con una ronda del 11 ideal armada por «Cargar video» y el video de prueba, en 1080:
//   1. Los cuadros que entran al compresor son los mismos, punto por punto, con la gráfica quieta sin redibujar que
//      dibujándola siempre (la cuenta de cada cuadro, antes de comprimir). Y hay cuadros quietos de verdad.
//   2. Mientras arma: la pantalla oscura tapa todo, con el avance, «Pausar» y «Cancelar». «Pausar» frena (no entra ningún
//      cuadro más y se suelta la pantalla prendida) y «Seguir» retoma; el video sale con los mismos cuadros.
//   3. «Cancelar» pregunta antes; con «Seguir armando» sigue, y con «Cancelar el armado», corta. «Volver» en el navegador
//      también pregunta, y con «Seguir armando» la pantalla queda como estaba, armando.
//   4. Si se corta en el medio (el compresor se cierra, la cámara se cierra, la cámara deja de entregar, la página estuvo
//      congelada), se retoma desde el último grupo entero y el video sale entero, con los mismos cuadros. Con la pestaña
//      atrás pero andando no se retoma nada. Si falla tres veces seguidas sin avanzar, se da por perdido y lo dice.
//   5. Con los relojes frenados a uno por segundo (una pestaña de atrás), el armado tarda casi lo mismo.
//   6. Queda anotado cuánto tardó: en la pantalla («Se armó en…») y en «Reportar un problema».
//   PU=<puerto> node armado.mjs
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
    // (Acá se arma siempre todo, como antes: armar solo lo que cambió lo prueba pruebas/tmp/v34/tramos.mjs.)
    await ctx.addInitScript(() => { if (location.protocol.startsWith('http')) import('/js/tramos-video.js').then((T) => T.usarTramos(false)).catch(() => {}); });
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
const hecho = (p) => p.evaluate(async () => { const B = await import('/js/camara-base.js'), h = B.s.hecho; return h ? { forma: h.forma, texto: h.texto, etapas: h.etapas, grafica: h.grafica, tardo: h.tardo, peso: h.archivo.size } : null; });
const cuadros = (p) => p.evaluate(() => { const m = {}; let repetidosDistintos = 0; for (const [ts, h] of window.__cuadros) { if (ts in m && m[ts] !== h) repetidosDistintos++; m[ts] = h; } return { m, n: window.__cuadros.length, repetidosDistintos }; });
const empezar = async (p) => { await p.evaluate(() => { window.__cuadros = []; window.__mirar = true; }); await p.locator('#cam-arriba-armar').click(); await p.waitForSelector('#cam-oscura', { timeout: 20000 }); };
const terminar = async (p) => { await p.waitForSelector('.cam-listo', { timeout: 600000 }); const h = await hecho(p), c = await cuadros(p); await p.evaluate(() => { window.__mirar = false; }); return { h, c }; };
const deNuevo = async (p) => { await p.locator('[data-cam="cambiar"]').click(); await p.waitForTimeout(700); await p.evaluate(async () => { (await import('/js/camara-base.js')).s.calidad = '1080'; }); };
const mismos = (a, b) => { const ka = Object.keys(a), kb = Object.keys(b); return ka.length === kb.length && ka.every((k) => a[k] === b[k]); };
const avance = (p) => p.evaluate(() => window.__cuadros.length);

// ====================== En la compu ======================
{ const { p, err } = await abrir({ viewport: { width: 1440, height: 900 } });
// ---------- 1. Los mismos cuadros, con la gráfica quieta y sin ella ----------
await p.evaluate(async () => { (await import('/js/grafica-quieta.js')).usarQuieta(false); });
await empezar(p); const A = await terminar(p);
ok('dibujando siempre (como antes): 720 cuadros, ninguno quieto', A.c.n === 720 && Object.keys(A.c.m).length === 720 && A.h.grafica.quietos === 0 && A.h.forma === 'directo', [A.c.n, A.h.grafica, A.h.forma]);
await p.evaluate(async () => { (await import('/js/grafica-quieta.js')).usarQuieta(true); }); await deNuevo(p);
const t0 = Date.now(); await empezar(p);
// ---------- 2. Mientras arma: la pantalla oscura ----------
await p.waitForTimeout(1500);
const oscura = await p.evaluate(() => { const o = document.getElementById('cam-oscura'), r = o.getBoundingClientRect(), tapa = [[10, 10], [innerWidth / 2, innerHeight / 2], [innerWidth - 10, innerHeight - 10], [innerWidth / 2, 20]].every(([x, y]) => o.contains(document.elementFromPoint(x, y)));
    return { tapa, entera: r.left <= 0 && r.top <= 0 && r.right >= innerWidth && r.bottom >= innerHeight, fondo: getComputedStyle(o).backgroundColor, titulo: document.getElementById('cam-oscura-titulo').textContent, por: document.getElementById('cam-por').textContent, botones: [...o.querySelectorAll('[data-oscura]')].map((x) => x.textContent), nota: o.querySelector('.cam-oscura-nota').textContent, panel: document.querySelector('#cam-panel .boton[disabled], .cam-panel .boton[disabled]')?.textContent ?? document.querySelector('button.boton[disabled]')?.textContent }; });
ok('mientras arma, la pantalla oscura tapa todo, en negro', oscura.tapa && oscura.entera && oscura.fondo === 'rgb(0, 0, 0)', oscura);
ok('dice que está armando, cuánto va, y tiene «Pausar» y «Cancelar»', oscura.titulo === 'Armando el video' && /^\d+ %$/.test(oscura.por) && oscura.botones.slice(0, 2).join('|') === 'Pausar|Cancelar', oscura); // (después van los del aviso al terminar: pruebas/tmp/v33/aviso.mjs)
ok('en la compu avisa que se pueden usar otras ventanas', /otras ventanas/.test(oscura.nota), oscura.nota);
const C = await terminar(p), tNormal = Date.now() - t0;
ok('con la gráfica quieta: los 720 cuadros son idénticos, punto por punto', C.c.n === 720 && mismos(A.c.m, C.c.m), [C.c.n, Object.keys(C.c.m).length]);
ok('hubo cuadros quietos de verdad', C.h.grafica.quietos > 250 && C.h.grafica.dudosos === 0 && C.h.grafica.quietos + C.h.grafica.dibujados <= 720, C.h.grafica);
ok('al terminar, la pantalla oscura se va', await p.locator('#cam-oscura').count() === 0);
// ---------- 6. Cuánto tardó ----------
const tardo = await p.evaluate(() => ({ dice: document.querySelector('.cam-tardo')?.textContent ?? '', anotados: JSON.parse(localStorage.getItem('pfc:reporte:armados') ?? '[]') }));
ok('dice cuánto tardó', /^Se armó en \d+ (s|min \d\d s)\.$/.test(tardo.dice), tardo.dice);
ok('queda anotado para el reporte: el juego, el tamaño, cuánto tardó y en qué', tardo.anotados.length === 2 && /^ideal · 1080 × 1920 a 30 · video de 0:24,0 · tardó \d+ s \(\d+\.\d\d veces lo que dura\) · directo · 720 cuadros · gráfica: \d+ quietos, \d+ dibujados · leer .* sin interrupciones · \d+\.\d MB$/.test(tardo.anotados[1].texto), tardo.anotados.map((a) => a.texto));

// ---------- 2 (sigue). Pausar y seguir ----------
await deNuevo(p); await empezar(p); await p.waitForTimeout(1200);
const antesDePausa = await p.evaluate(() => ({ ...window.__prendida }));
await p.locator('[data-oscura="pausar"]').click(); await p.waitForTimeout(700);
const n1 = await avance(p); await p.waitForTimeout(1500); const n2 = await avance(p);
const enPausa = await p.evaluate(() => ({ titulo: document.getElementById('cam-oscura-titulo').textContent, boton: document.querySelector('[data-oscura="pausar"]').textContent, texto: document.getElementById('cam-tiempo').textContent, prendida: { ...window.__prendida } }));
ok('«Pausar» frena: no entra ningún cuadro más', n1 === n2 && n1 > 5 && n1 < 720, [n1, n2]);
ok('en pausa lo dice, y el botón pasa a «Seguir»', enPausa.titulo === 'En pausa' && enPausa.boton === 'Seguir' && /Seguir/.test(enPausa.texto), enPausa);
ok('en pausa se suelta la pantalla prendida', enPausa.prendida.sueltos === antesDePausa.sueltos + 1, [antesDePausa, enPausa.prendida]);
await p.locator('[data-oscura="pausar"]').click(); await p.waitForTimeout(600);
ok('«Seguir» retoma y vuelve a pedir la pantalla prendida', (await avance(p)) > n2 && (await p.evaluate(() => window.__prendida.pedidos)) === enPausa.prendida.pedidos + 1 && (await p.locator('#cam-oscura-titulo').textContent()) === 'Armando el video');
const P = await terminar(p);
ok('con una pausa en el medio: los mismos 720 cuadros, y queda anotada', P.c.n === 720 && mismos(A.c.m, P.c.m) && P.h.etapas.pausa > 1500 && P.h.etapas.retomadas === 0, [P.c.n, P.h.etapas]);

// ---------- 3. Cancelar pregunta ----------
await deNuevo(p); dichos.length = 0; responde = () => false; await empezar(p); await p.waitForTimeout(1000);
await p.locator('[data-oscura="cancelar"]').click(); await p.waitForTimeout(900);
const n3 = await avance(p); await p.waitForTimeout(700);
ok('«Cancelar» pregunta antes', dichos.length === 1 && /^¿Cancelar el armado\? Se pierde lo que lleva armado/.test(dichos[0]), dichos);
ok('con «Seguir armando», sigue', (await avance(p)) > n3 && await p.locator('#cam-oscura').count() === 1);
// «Volver» en el navegador: también pregunta, y con «Seguir armando» la pantalla queda como estaba.
dichos.length = 0; const ruta = await p.evaluate(() => location.hash);
await p.evaluate(() => history.back()); await p.waitForTimeout(1200);
const n4 = await avance(p); await p.waitForTimeout(700);
ok('«volver» en pleno armado pregunta antes de irse', dichos.length === 1 && /^¿Salir y cancelar el armado\?/.test(dichos[0]), dichos);
ok('con «Seguir armando» queda en la misma pantalla, armando', (await p.evaluate(() => location.hash)) === ruta && (await avance(p)) > n4 && await p.locator('#cam-oscura').count() === 1, [await p.evaluate(() => location.hash), ruta]);
const D = await terminar(p);
ok('y el video sale entero, con los mismos cuadros', D.c.n === 720 && mismos(A.c.m, D.c.m), D.c.n);
await deNuevo(p); dichos.length = 0; responde = () => true; await empezar(p); await p.waitForTimeout(1000);
await p.locator('[data-oscura="cancelar"]').click(); await p.waitForFunction(() => !document.getElementById('cam-oscura'), null, { timeout: 20000 });
const cancelado = await p.evaluate(async () => { const B = await import('/js/camara-base.js'); return { armando: B.s.armando, hecho: Boolean(B.s.hecho), error: B.s.error, listo: document.querySelectorAll('.cam-listo').length, boton: !document.getElementById('cam-arriba-armar').disabled }; });
ok('con «Cancelar el armado», corta sin dar error y se puede armar de nuevo', !cancelado.armando && !cancelado.hecho && !cancelado.error && cancelado.listo === 0 && cancelado.boton, cancelado);
// (Desde el 31/12/2026 queda anotado también el que no termina, con cómo terminó: de un armado cancelado en el iPhone de PF no había quedado nada.)
const trasCancelar = await p.evaluate(() => JSON.parse(localStorage.getItem('pfc:reporte:armados')).map((x) => x.texto));
ok('un armado cancelado queda anotado como cancelado, con hasta dónde llegó, y no como armado', trasCancelar.length === 5 && /^ideal · 1080 × 1920 · cancelado con «Cancelar» · al \d+ %, a los \d+ s/.test(trasCancelar.at(-1)) && !/tardó/.test(trasCancelar.at(-1)), trasCancelar.at(-1));

// ---------- 4. Si se corta en el medio, se retoma ----------
const conFalla = async (que, poner, { espera = 720 } = {}) => {
    await p.evaluate(poner); await empezar(p); const R = await terminar(p); await p.evaluate(() => window.__sacar?.());
    ok(`${que}: se retoma y el video sale entero, con los mismos cuadros`, Object.keys(R.c.m).length === espera && mismos(A.c.m, R.c.m) && R.c.repetidosDistintos === 0 && R.h.etapas.retomadas >= 1, [R.c.n, Object.keys(R.c.m).length, R.h.etapas.retomadas, R.h.etapas.motivos]);
    ok(`${que}: se dibujó de nuevo solo un pedacito (menos de 3 segundos por vez)`, R.c.n > 720 && R.c.n <= 720 + 90 * R.h.etapas.retomadas, [R.c.n, R.h.etapas.retomadas]);
    await deNuevo(p); return R;
};
const F1 = await conFalla('el compresor se cierra', () => { const real = VideoEncoder.prototype.encode; let n = 0; VideoEncoder.prototype.encode = function (...a) { if (++n === 200) this.close(); return real.apply(this, a); }; window.__sacar = () => { VideoEncoder.prototype.encode = real; }; });
ok('queda anotado por qué se retomó', F1.h.etapas.motivos.length === 1 && /compresor/i.test(F1.h.etapas.motivos[0]) && /retomado 1 vez/.test(await p.evaluate(() => JSON.parse(localStorage.getItem('pfc:reporte:armados')).at(-1).texto)), F1.h.etapas.motivos);
await conFalla('el compresor falla dos veces', () => { const real = VideoEncoder.prototype.encode; let n = 0; VideoEncoder.prototype.encode = function (...a) { n++; if (n === 150 || n === 500) this.close(); return real.apply(this, a); }; window.__sacar = () => { VideoEncoder.prototype.encode = real; }; });
await conFalla('la cámara se cierra', () => { const real = VideoDecoder.prototype.decode; let n = 0; VideoDecoder.prototype.decode = function (...a) { if (++n === 300) this.close(); return real.apply(this, a); }; window.__sacar = () => { VideoDecoder.prototype.decode = real; }; });
await conFalla('la cámara deja de entregar sin avisar', () => { const real = VideoDecoder.prototype.decode; let n = 0; VideoDecoder.prototype.decode = function (...a) { n++; if (n >= 300 && n < 420) return undefined; return real.apply(this, a); }; window.__sacar = () => { VideoDecoder.prototype.decode = real; }; });
// La página estuvo congelada: tapada un rato sin avanzar nada (acá, en pausa). Al volver, se retoma.
const tapar = (como) => p.evaluate((como) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => como }); document.dispatchEvent(new Event('visibilitychange')); }, como);
await empezar(p); await p.waitForTimeout(2500); await p.locator('[data-oscura="pausar"]').click(); await p.waitForTimeout(600);
await tapar('hidden'); await p.waitForTimeout(1900); await tapar('visible'); await p.locator('[data-oscura="pausar"]').click();
const G = await terminar(p);
ok('la página estuvo congelada: al volver se retoma, y salen los mismos cuadros', Object.keys(G.c.m).length === 720 && mismos(A.c.m, G.c.m) && G.h.etapas.retomadas === 1 && /tapada/.test(G.h.etapas.motivos[0]), [G.c.n, G.h.etapas]);
await deNuevo(p);
// Tapada pero andando (la pestaña atrás, en la compu): no se retoma nada.
await empezar(p); await p.waitForTimeout(1500); await tapar('hidden'); await p.waitForTimeout(2500); const n5 = await avance(p); await tapar('visible');
const H = await terminar(p);
ok('con la pestaña atrás pero andando, sigue armando y no se retoma nada', n5 > 60 && H.c.n === 720 && mismos(A.c.m, H.c.m) && H.h.etapas.retomadas === 0, [n5, H.c.n, H.h.etapas.retomadas]);
await deNuevo(p);
// Si falla siempre, sin avanzar: se da por perdido, como antes, y lo dice.
await p.evaluate(() => { const real = VideoEncoder.prototype.encode; VideoEncoder.prototype.encode = function (...a) { this.close(); return real.apply(this, a); }; window.__sacar = () => { VideoEncoder.prototype.encode = real; }; });
const sinArmar = err.length; await p.locator('#cam-arriba-armar').click(); await p.waitForSelector('.cam-falla', { timeout: 60000 });
const perdido = await p.evaluate(async () => { const B = await import('/js/camara-base.js'); return { error: B.s.error, armando: B.s.armando, oscura: document.querySelectorAll('#cam-oscura').length }; });
ok('si el compresor falla siempre, se da por perdido y lo dice', /^No se pudo armar el video/.test(perdido.error) && !perdido.armando && perdido.oscura === 0, perdido);
await p.evaluate(() => window.__sacar()); err.splice(sinArmar); // el aviso de la consola, que es a propósito

// ---------- 5. Con los relojes frenados, como en una pestaña de atrás ----------
await p.evaluate(() => { const real = window.setTimeout; window.__reloj = real; window.setTimeout = (f, ms, ...a) => real(f, Math.max(1000, ms ?? 0), ...a); });
const t1 = Date.now(); await empezar(p); const L = await terminar(p), tFrenado = Date.now() - t1;
await p.evaluate(() => { window.setTimeout = window.__reloj; });
ok('con los relojes a uno por segundo, el armado tarda casi lo mismo', tFrenado < tNormal * 2 + 8000 && L.c.n === 720 && mismos(A.c.m, L.c.m), { tNormal, tFrenado, n: L.c.n });
console.log(`  el armado en 1080 tardó ${(tNormal / 1000).toFixed(1)} s; con los relojes frenados, ${(tFrenado / 1000).toFixed(1)} s`);

// ---------- 6 (sigue). En «Reportar un problema» ----------
await p.goto(B + '#/reporte'); await p.waitForTimeout(1500);
await p.waitForFunction(() => /PF CANCHA · REPORTE/.test(document.getElementById('reporte-texto')?.value ?? ''), null, { timeout: 20000 });
const reporte = await p.evaluate(() => document.getElementById('reporte-texto').value);
ok('«Reportar un problema» trae los videos armados, con cuánto tardó cada uno', /ARMADOS DE VIDEO \(\d+\)/.test(reporte) && /ideal · 1080 × 1920 a 30 · video de 0:24,0 · tardó/.test(reporte), reporte.slice(0, 900));
ok('en la compu: 0 errores', err.length === 0, err); }

// ====================== En el celular ======================
{ const { p, err } = await abrir({ viewport: { width: 393, height: 760 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
await empezar(p); await p.waitForTimeout(1200);
const o = await p.evaluate(() => { const x = document.getElementById('cam-oscura'), r = x.getBoundingClientRect(); return { entera: r.left <= 0 && r.top <= 0 && r.right >= innerWidth && r.bottom >= innerHeight, tapa: [[10, 10], [innerWidth / 2, innerHeight / 2], [innerWidth - 10, innerHeight - 10]].every(([a, b]) => x.contains(document.elementFromPoint(a, b))), nota: x.querySelector('.cam-oscura-nota').textContent, botones: [...x.querySelectorAll('[data-oscura]')].map((q) => { const c = q.getBoundingClientRect(); return [Math.round(c.width), Math.round(c.height), c.right <= innerWidth]; }), ancho: document.documentElement.scrollWidth }; });
ok('en el celular, la pantalla oscura tapa todo y no ensancha la página', o.entera && o.tapa && o.ancho <= 393, o);
ok('en el celular dice lo de la batería y que al salir se frena y sigue', /batería/.test(o.nota) && /se frena y sigue cuando vuelvas/.test(o.nota), o.nota);
ok('los botones son cómodos para el dedo', o.botones.length === 3 && o.botones.every(([w, h, entra]) => w >= 100 && h >= 44 && entra), o.botones); // Pausar, Cancelar y «Sonido al terminar»
await p.locator('[data-oscura="pausar"]').tap(); await p.waitForTimeout(500);
ok('en pausa, en el celular, dice que se puede bloquear', /bloquear el celular/.test(await p.locator('#cam-tiempo').textContent()));
await p.locator('[data-oscura="pausar"]').tap();
const M = await terminar(p);
ok('en el celular sale el video entero', M.c.n === 720 && M.h.texto.startsWith('1080 × 1920'), [M.c.n, M.h.texto]);
ok('en el celular: 0 errores', err.length === 0, err); }
console.log(`armado: bien ${bien} · mal ${mal}`); await b.close();
