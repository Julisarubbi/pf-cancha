// «Solo el sonido», en Cargar video, suena aunque el iPhone esté en silencio (PF, 28/12/2026: «no se escucha el audio»).
// Ese sonido sale por Web Audio, que en el iPhone se calla con el celular en silencio (el de un video, no), salvo que la
// página le diga al iPhone que está reproduciendo (navigator.audioSession.type = 'playback'). Acá no hay iPhone: se pone
// un audioSession de mentira y se mira que, al tocar Reproducir y al ir de a un cuadro, quede en 'playback', y que eso
// pase adentro del mismo toque. También que con el micrófono prendido no se toque (ahí manda el micrófono: js/limpio.js).
//   PU=<puerto> node silencio.mjs
import * as playwright from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { carteles } from '/tmp/cartel.mjs';
const B = `http://localhost:${process.env.PU ?? '8791'}/index.html`;
let bien = 0, mal = 0; const ok = (q, c, x = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(x)?.slice(0, 600))); };
const U = ['UNO', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE'];
const eI = { id: 'e1', nombre: 'De prueba', titulo: 'MI 7', formacion: '2-3-1', equipos: [{ nombre: 'EQUIPO', anio: '', color: '#6CB4EE' }, {}], duelos: U.map((n) => ({ a: { nombre: n }, b: { nombre: '' } })) };
const b = await playwright.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true }), p = await ctx.newPage(), err = [];
p.on('pageerror', (e) => err.push(String(e).slice(0, 200))); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource|Service Worker/.test(m.text()) && err.push('consola: ' + m.text().slice(0, 200)));
await carteles(p);
await ctx.addInitScript((a) => {
    if (!localStorage.getItem('pfc:ideal:ediciones')) localStorage.setItem('pfc:ideal:ediciones', JSON.stringify([a]));
    // El audioSession del iPhone, de mentira: anota cada cambio y si fue adentro de un toque.
    const s = { tipo: 'auto', cambios: [] }; window.__sesion = s; let enToque = false;
    for (const ev of ['click', 'pointerdown', 'keydown']) { addEventListener(ev, () => { enToque = true; }, true); addEventListener(ev, () => queueMicrotask(() => setTimeout(() => { enToque = false; }, 0)), false); }
    Object.defineProperty(navigator, 'audioSession', { configurable: true, value: { get type() { return s.tipo; }, set type(v) { s.tipo = v; s.cambios.push({ a: v, enToque }); } } });
}, eI);
await p.goto(B + '#/ideal/e1/video'); await p.waitForSelector('#fv-archivo', { state: 'attached' }); await p.setInputFiles('#fv-archivo', '/tmp/vert.mp4');
await p.waitForSelector('#fv-play', { timeout: 30000 }); await p.waitForTimeout(2500);
const sesion = () => p.evaluate(() => JSON.parse(JSON.stringify(window.__sesion)));
// Con el video a la vista no hace falta: suena por el video.
if (await p.locator('.fv-solo-sonido').count() === 0) await p.locator('[data-accion="ver"]').click();
await p.waitForFunction(() => /Solo el sonido/.test(document.querySelector('.fv-solo-sonido b')?.textContent ?? ''), null, { timeout: 30000 }).catch(() => {});
ok('está en «Solo el sonido», con el sonido leído', /Solo el sonido/.test(await p.locator('.fv-solo-sonido b').textContent().catch(() => '')));
const antes = await sesion();
ok('antes de tocar nada, el modo no se tocó', antes.tipo === 'auto' && antes.cambios.length === 0, antes);
// Reproducir: suena, y el modo queda en «playback», puesto adentro del toque.
await p.locator('#fv-play').click(); await p.waitForTimeout(500);
const s1 = await sesion(), sonando = await p.evaluate(() => /Pausa|Parar|❚/.test(document.getElementById('fv-play').textContent) || document.getElementById('fv-play').textContent.trim() !== 'Reproducir');
ok('al tocar Reproducir, el iPhone queda en modo de reproducir (suena aunque esté en silencio)', s1.tipo === 'playback' && s1.cambios.length >= 1 && s1.cambios[0].a === 'playback', s1);
ok('y lo pide adentro del mismo toque', s1.cambios[0]?.enToque === true, s1);
ok('está sonando', sonando, await p.locator('#fv-play').textContent());
await p.locator('#fv-play').click(); await p.waitForTimeout(200);
// Volver a «auto» por afuera (como hace el micrófono) y ir de a un cuadro: el pedacito también lo pide.
await p.evaluate(() => { window.__sesion.tipo = 'auto'; window.__sesion.cambios.length = 0; });
await p.locator('[data-saltar="c"]').click(); await p.waitForTimeout(300);
const s2 = await sesion();
ok('al ir de a un cuadro (suena un pedacito), también', s2.tipo === 'playback' && s2.cambios[0]?.enToque === true, s2);
ok('0 errores', err.length === 0, err);

// ---------- Si el sonido no arranca, se dice, se anota y al tocar de nuevo se arma otro motor ----------
// (PF, 28/12/2026: no se escuchaba y el iPhone no estaba en silencio.) El iPhone a veces deja el motor de audio cortado:
// acá se lo imita con uno que no avanza la primera vez.
{ const p2 = await ctx.newPage(), err2 = []; p2.on('pageerror', (e) => err2.push(String(e).slice(0, 200)));
await carteles(p2);
await p2.addInitScript(() => {
    const Real = window.AudioContext; let armados = 0; window.__motores = () => armados;
    window.AudioContext = class extends Real {
        constructor(...a) { super(...a); this.__n = ++armados; }
        // El primero queda cortado: dice «interrupted», no avanza y no deja seguir.
        get state() { return this.__n === 1 ? 'interrupted' : super.state; }
        get currentTime() { return this.__n === 1 ? 0 : super.currentTime; }
        resume() { return this.__n === 1 ? Promise.reject(new Error('cortado')) : super.resume(); }
    };
});
await p2.goto(B + '#/ideal/e1/video'); await p2.waitForSelector('#fv-archivo', { state: 'attached' }); await p2.setInputFiles('#fv-archivo', '/tmp/vert.mp4');
await p2.waitForSelector('#fv-play', { timeout: 30000 }); await p2.waitForTimeout(2500);
if (await p2.locator('.fv-solo-sonido').count() === 0) await p2.locator('[data-accion="ver"]').click();
await p2.waitForFunction(() => /Solo el sonido/.test(document.querySelector('.fv-solo-sonido b')?.textContent ?? ''), null, { timeout: 30000 }).catch(() => {});
await p2.locator('#fv-play').click(); await p2.waitForTimeout(1200);
const tras = await p2.evaluate(() => ({ boton: document.getElementById('fv-play').textContent.trim(), aviso: document.getElementById('fv-estado')?.textContent ?? '', errores: localStorage.getItem('pfc:reporte:errores') ?? '', motores: window.__motores() }));
ok('si el sonido no arranca, la pantalla lo dice', /El sonido no arrancó/.test(tras.aviso), tras.aviso);
ok('el botón vuelve a «Reproducir» (no queda como si sonara)', tras.boton === 'Reproducir', tras.boton);
ok('queda anotado para «Reportar un problema», con el estado del audio', /Solo el sonido: no arrancó/.test(tras.errores) && /estado interrupted/.test(tras.errores), tras.errores.slice(-300));
await p2.locator('#fv-play').click(); await p2.waitForTimeout(1200);
const luego = await p2.evaluate(() => ({ boton: document.getElementById('fv-play').textContent.trim(), motores: window.__motores(), aviso: document.getElementById('fv-estado')?.textContent ?? '' }));
ok('al tocar de nuevo arma un motor de audio nuevo y suena', luego.motores === 2 && luego.boton === 'Pausa', luego);
// Al esconder la app, queda en pausa, y al volver y tocar, otro motor nuevo.
await p2.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
await p2.waitForTimeout(200);
ok('al salir de la app queda en pausa', (await p2.locator('#fv-play').textContent()).trim() === 'Reproducir');
await p2.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); });
await p2.locator('#fv-play').click(); await p2.waitForTimeout(1200);
const vuelta = await p2.evaluate(() => ({ boton: document.getElementById('fv-play').textContent.trim(), motores: window.__motores() }));
ok('al volver y tocar, un motor nuevo y suena', vuelta.motores === 3 && vuelta.boton === 'Pausa', vuelta);
// El reloj avanza: está sonando de verdad.
const t1 = await p2.locator('#fv-reloj').textContent(); await p2.waitForTimeout(700); const t2 = await p2.locator('#fv-reloj').textContent();
ok('y el reloj avanza', t1 !== t2, [t1, t2]);
// «Reportar un problema» dice cómo estaba el audio la última vez, aunque haya arrancado.
await p2.locator('#fv-play').click(); await p2.goto(B + '#/reporte'); await p2.waitForTimeout(1200);
const reporte = await p2.locator('#app').evaluate((a) => a.innerText + [...a.querySelectorAll('textarea, pre')].map((x) => x.value ?? x.textContent).join('\n'));
ok('el reporte dice cómo estaba el audio la última vez que sonó', /DATOS DE ESTA VEZ/.test(reporte) && /Solo el sonido: el motor de audio arrancó · estado running/.test(reporte), reporte.slice(0, 500));
ok('0 errores (segunda parte)', err2.length === 0, err2); }
console.log(`silencio: bien ${bien} · mal ${mal}`); await b.close();
