// Cada armado queda anotado para «Reportar un problema», también el que no termina (PF mandó un reporte, el 31/12/2026, de un
// armado que canceló en su iPhone: no había quedado nada, y no se podía saber hasta dónde había llegado). js/camara-armar.js y
// js/reporte.js, con una ronda del 11 ideal, en 1080.
//   1. Apenas empieza queda un renglón «en marcha», que se va pisando; al terminar bien, ese mismo renglón pasa a ser el de
//      siempre (cuánto tardó y en qué): uno solo por armado.
//   2. «Volver» en pleno armado y «Salir»: queda «cancelado al salir de la pantalla», con el porcentaje y los segundos.
//   3. Con «Cancelar»: «cancelado con «Cancelar»».
//   4. Si la app queda atrás en el medio, queda cuántas veces y cuánto; si sigue atrás, lo dice.
//   5. Si la página se cierra en el medio (acá, se recarga), queda el último «en marcha», que avisa que no terminó.
//   6. Si falla, queda «falló» y por qué.
//   7. «Reportar un problema» los muestra, bajo «ARMADOS DE VIDEO».
//   PU=<puerto> node anotado.mjs
import * as playwright from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'; import { readFileSync } from 'node:fs';
const B = `http://localhost:${process.env.PU ?? '8791'}/index.html`;
let bien = 0, mal = 0; const ok = (q, c, x = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(x)?.slice(0, 700))); };
const U = ['UNO', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE'];
const eI = { id: 'e1', nombre: 'De prueba', titulo: '7 ideal', conDT: false, formacion: '2-3-1', equipos: [{ nombre: 'EQUIPO', anio: '', color: '#6CB4EE' }, {}], duelos: U.map((n) => ({ a: { nombre: n }, b: { nombre: '' } })) };
const CARA = 'data:image/jpeg;base64,' + readFileSync('/tmp/cam/cara.jpg').toString('base64');
const b = await playwright.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const dichos = []; let responde = () => true;
const abrir = async (opciones, permiso = 'default') => {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...opciones }), p = await ctx.newPage(), err = [];
    // (Acá se arma siempre todo, como antes: armar solo lo que cambió lo prueba pruebas/tmp/v34/tramos.mjs.)
    await ctx.addInitScript(() => { if (location.protocol.startsWith('http')) import('/js/tramos-video.js').then((T) => T.usarTramos(false)).catch(() => {}); });
    p.on('pageerror', (e) => err.push(String(e).slice(0, 300))); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && err.push('consola: ' + m.text().slice(0, 300)));
    await p.exposeFunction('__cartelDePrueba', (texto) => { dichos.push(texto); return responde(texto) !== false; });
    await p.addInitScript(() => { new MutationObserver(async () => { const c = document.querySelector('.cartel-fondo:not([data-visto])'); if (!c) return; c.dataset.visto = '1';
        const texto = [c.querySelector('.cartel-titulo')?.textContent ?? '', ...[...c.querySelectorAll('.cartel-texto p')].map((x) => x.textContent)].join(' ').trim();
        const si = await window.__cartelDePrueba(texto); (c.querySelector(si ? '[data-cartel="si"]' : '[data-cartel="no"]') ?? c.querySelector('[data-cartel="si"]')).click(); }).observe(document, { childList: true, subtree: true }); });
    await ctx.addInitScript((a) => { if (!localStorage.getItem('pfc:ideal:ediciones')) { localStorage.setItem('pfc:ideal:ediciones', JSON.stringify([a])); localStorage.setItem('pfc:cargar-video:solo-sonido', '0'); localStorage.setItem('pfc:camara:calidad', JSON.stringify('1080')); } }, eI);
    // Lo que se cuenta: las notas que suenan, las notificaciones que salen y las veces que vibra.
    await p.addInitScript((permiso) => {
        window.__notas = []; window.__notis = []; window.__vibra = []; window.__pedidos = 0;
        const real = OscillatorNode.prototype.start;
        OscillatorNode.prototype.start = function (...a) { window.__notas.push(1); return real.apply(this, a); }; // cada nota que suena
        class Noti { static permission = permiso; static async requestPermission() { window.__pedidos++; Noti.permission = window.__dar ?? 'granted'; return Noti.permission; } constructor(titulo, o) { window.__notis.push({ titulo, cuerpo: o?.body, icono: o?.icon }); } close() {} }
        Object.defineProperty(window, 'Notification', { configurable: true, writable: true, value: Noti });
        navigator.vibrate = (x) => { window.__vibra.push(x); return true; };
    }, permiso);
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
const empezar = async (p) => { await p.evaluate(() => document.getElementById('cam-arriba-armar').click()); await p.waitForSelector('#cam-oscura', { timeout: 20000 }); };
const anotados = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('pfc:reporte:armados') ?? '[]').map((x) => x.texto));
const tapar = (p, como) => p.evaluate((como) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => como }); document.dispatchEvent(new Event('visibilitychange')); }, como);
const deNuevo = async (p) => { await p.evaluate(() => document.querySelector('[data-cam="cambiar"]')?.click()); await p.waitForTimeout(700); await p.evaluate(async () => { (await import('/js/camara-base.js')).s.calidad = '1080'; }); };
const MARCHA = /^ideal · 1080 × 1920 · en marcha: iba por el \d+ % a los \d+ s \(si quedó así, la página se cerró antes de terminar\)/;
{
    const { ctx, p, err } = await abrir({ viewport: { width: 402, height: 874 }, hasTouch: true, isMobile: true });
    const cortes = await p.evaluate(() => location.hash);
    // 1.
    await empezar(p); let A = await anotados(p);
    ok('1. apenas empieza queda un renglón «en marcha»', A.length === 1 && MARCHA.test(A[0]), A);
    await p.waitForSelector('.cam-listo', { timeout: 600000 }); A = await anotados(p);
    ok('1. al terminar, ese mismo renglón pasa a ser el de siempre: uno solo, con cuánto tardó y en qué', A.length === 1 && /^ideal · 1080 × 1920 a 30 · video de 0:24,0 · tardó \d+ s/.test(A[0]) && /sin interrupciones/.test(A[0]) && !/quedó atrás/.test(A[0]), A);
    // 2. «Volver» y «Salir».
    await deNuevo(p); await empezar(p); await p.waitForTimeout(1500); responde = () => true;
    await p.evaluate(() => history.back()); await p.waitForFunction(() => !/\/camara$/.test(location.hash), null, { timeout: 15000 }); await p.waitForTimeout(500); A = await anotados(p);
    ok('2. «volver» y «Salir»: queda cancelado al salir de la pantalla, con el porcentaje, los segundos y los cuadros', A.length === 2 && /^ideal · 1080 × 1920 · cancelado al salir de la pantalla · al \d+ %, a los \d+ s · \d+ cuadros/.test(A[1]), A[1]);
    // 3. Con «Cancelar».
    await p.evaluate((h) => { location.hash = h; }, cortes); await p.waitForSelector('#cam-play', { timeout: 60000 }); await p.waitForTimeout(2500); await p.evaluate(async () => { (await import('/js/camara-base.js')).s.calidad = '1080'; });
    await empezar(p); await p.waitForTimeout(1200); await p.locator('#cam-oscura [data-oscura="cancelar"]').tap(); await p.waitForFunction(() => !document.getElementById('cam-oscura'), null, { timeout: 20000 }); await p.waitForTimeout(300); A = await anotados(p);
    ok('3. con «Cancelar»: queda cancelado con «Cancelar»', A.length === 3 && /^ideal · 1080 × 1920 · cancelado con «Cancelar» · al \d+ %, a los \d+ s/.test(A[2]), A[2]);
    // 4. La app queda atrás un rato y vuelve.
    await empezar(p); await p.waitForTimeout(1200); await tapar(p, 'hidden'); await p.waitForTimeout(1200); A = await anotados(p);
    ok('4. con la app atrás, lo dice ahí mismo: «y sigue atrás»', A.length === 4 && MARCHA.test(A[3]) && /la app quedó atrás 1 vez \(\d+ s, y sigue atrás\)/.test(A[3]), A[3]);
    await tapar(p, 'visible'); await p.waitForSelector('.cam-listo', { timeout: 600000 }); A = await anotados(p);
    ok('4. al terminar, queda cuántas veces y cuánto estuvo atrás', A.length === 4 && /tardó/.test(A[3]) && /la app quedó atrás 1 vez \(\d+ s\)/.test(A[3]), A[3]);
    // 6. Si falla.
    await deNuevo(p); const antes = err.length;
    await p.evaluate(() => { const real = VideoEncoder.prototype.encode; VideoEncoder.prototype.encode = function (...a) { this.close(); return real.apply(this, a); }; window.__sacar = () => { VideoEncoder.prototype.encode = real; }; });
    await empezar(p); await p.waitForSelector('.cam-falla', { timeout: 60000 }); await p.waitForTimeout(300); A = await anotados(p); await p.evaluate(() => window.__sacar()); err.splice(antes);
    ok('6. si falla, queda «falló» y por qué', A.length === 5 && /^ideal · 1080 × 1920 · falló: \S/.test(A[4]) && /al \d+ %, a los \d+ s/.test(A[4]), A[4]);
    // 5. La página se cierra en el medio.
    await empezar(p); await p.waitForTimeout(6500); // (pasa por lo menos una nota de «en marcha», a los 5 segundos)
    A = await anotados(p); const iba = Number(/iba por el (\d+) %/.exec(A[5] ?? '')?.[1] ?? -1);
    await p.reload(); await p.waitForSelector('.cam-antes', { timeout: 30000 }); A = await anotados(p);
    ok('5. si la página se cierra en el medio, queda el último «en marcha», con hasta dónde había llegado', A.length === 6 && MARCHA.test(A[5]) && iba > 0, [A[5], iba]);
    // 7.
    await p.goto(B + '#/reporte'); await p.waitForSelector('#reporte-texto', { timeout: 20000 }); await p.waitForFunction(() => /ARMADOS DE VIDEO/.test(document.getElementById('reporte-texto')?.value ?? ''), null, { timeout: 20000 }).catch(() => {});
    const reporte = await p.locator('#reporte-texto').inputValue();
    ok('7. «Reportar un problema» los muestra todos, bajo «ARMADOS DE VIDEO»', /ARMADOS DE VIDEO \(6\)/.test(reporte) && /cancelado al salir de la pantalla/.test(reporte) && /cancelado con «Cancelar»/.test(reporte) && /falló: /.test(reporte) && /en marcha: iba por el/.test(reporte) && (reporte.match(/tardó/g) ?? []).length === 2, reporte.slice(0, 1500));
    ok('0 errores', err.length === 0, err);
    await ctx.close();
}
console.log(`anotado: bien ${bien} · mal ${mal}`); await b.close();
