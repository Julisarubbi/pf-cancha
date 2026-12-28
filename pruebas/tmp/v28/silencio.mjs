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
console.log(`silencio: bien ${bien} · mal ${mal}`); await b.close();
