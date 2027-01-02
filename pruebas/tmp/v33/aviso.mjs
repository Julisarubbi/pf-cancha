// El aviso de que el video terminó de armarse (PF, 31/12/2026: «aviso al terminar: un sonido, y notificación en la Mac»).
// js/aviso-armado.js, con una ronda del 11 ideal y el video de prueba, en 1080.
//   1. Al tocar ARMAR queda listo el sonido (en ese toque). Mientras arma, el título de la pestaña lleva el avance.
//   2. Al terminar bien: suenan las tres notas y el título vuelve a ser el de siempre.
//   3. «Sonido al terminar: sí / no», en la pantalla oscura: se apaga, queda guardado, y al terminar no suena.
//   4. Con la pestaña atrás al terminar: el título queda en «Listo» hasta que se vuelve.
//   5. La notificación (solo en la compu): se pide el permiso desde su botón; con permiso y la pestaña atrás, sale, con de
//      quién es el video. Sin permiso, lo dice. Con la pestaña adelante, no sale.
//   6. Si falla: las dos notas graves; si se cancela: nada.
//   7. En el celular: no hay botón de notificación; vibra.
//   PU=<puerto> node aviso.mjs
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
const empezar = async (p) => { await p.evaluate(() => { window.__notas = []; window.__notis = []; window.__vibra = []; document.getElementById('cam-arriba-armar').click(); }); await p.waitForSelector('#cam-oscura', { timeout: 20000 }); };
const terminar = async (p) => { await p.waitForSelector('.cam-listo', { timeout: 600000 }); await p.waitForTimeout(300); };
const deNuevo = async (p) => { await p.evaluate(() => document.querySelector('[data-cam="cambiar"]').click()); await p.waitForTimeout(700); await p.evaluate(async () => { (await import('/js/camara-base.js')).s.calidad = '1080'; }); };
const cuenta = (p) => p.evaluate(() => ({ notas: window.__notas, notis: window.__notis, vibra: window.__vibra, titulo: document.title, pedidos: window.__pedidos }));
const tapar = (p, como) => p.evaluate((como) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => como }); document.dispatchEvent(new Event('visibilitychange')); }, como);
const guardado = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('pfc:camara:aviso') ?? 'null'));
const BIEN = [1, 1, 1], MAL = [1, 1]; // tres notas si salió bien, dos si falló

// ---------- En la compu ----------
{
    const { ctx, p, err } = await abrir({ viewport: { width: 1280, height: 800 } });
    const de0 = await p.title();
    // 1 y 2.
    await empezar(p);
    const botones = await p.evaluate(() => [...document.querySelectorAll('#cam-oscura [data-oscura]')].map((x) => `${x.dataset.oscura}: ${x.textContent}`));
    ok('1. la pantalla oscura tiene «Sonido al terminar: sí» y, en la compu, «Notificación al terminar: no»', botones.includes('sonido: Sonido al terminar: sí') && botones.includes('noti: Notificación al terminar: no'), botones);
    await p.waitForFunction(() => /^\d+ % · Armando el video$/.test(document.title), null, { timeout: 30000 }).catch(() => {});
    ok('1. mientras arma, el título de la pestaña lleva el avance', /^\d+ % · Armando el video$/.test(await p.title()), await p.title());
    ok('1. en el toque de ARMAR queda listo el sonido (el contexto, andando), sin sonar nada todavía', (await p.evaluate(() => window.__notas.length)) === 0);
    await terminar(p);
    let c = await cuenta(p);
    ok('2. al terminar suenan las tres notas', JSON.stringify(c.notas) === JSON.stringify(BIEN), c.notas);
    ok('2. el título vuelve a ser el de siempre, y con la pestaña adelante no hay notificación', c.titulo === de0 && c.notis.length === 0, c);
    // 3.
    await deNuevo(p); await empezar(p);
    await p.locator('[data-oscura="sonido"]').click();
    ok('3. «Sonido al terminar» se apaga y queda guardado', (await p.locator('[data-oscura="sonido"]').textContent()) === 'Sonido al terminar: no' && (await guardado(p)).sonido === false, await guardado(p));
    await terminar(p); c = await cuenta(p);
    ok('3. apagado, al terminar no suena', c.notas.length === 0, c.notas);
    // Se prende de nuevo desde la pantalla oscura, y suena.
    await deNuevo(p); await empezar(p);
    ok('3. queda apagado para el armado siguiente', (await p.locator('[data-oscura="sonido"]').textContent()) === 'Sonido al terminar: no');
    await p.locator('[data-oscura="sonido"]').click();
    // 5. La notificación: se pide el permiso desde el botón.
    await p.locator('[data-oscura="noti"]').click(); await p.waitForFunction(() => /sí$/.test(document.querySelector('[data-oscura="noti"]')?.textContent ?? ''), null, { timeout: 5000 }).catch(() => {});
    ok('5. «Notificación al terminar»: pide el permiso al navegador y queda en sí', (await p.locator('[data-oscura="noti"]').textContent()) === 'Notificación al terminar: sí' && (await cuenta(p)).pedidos === 1 && (await guardado(p)).noti === true, [await guardado(p), await cuenta(p)]);
    // 4. Termina con la pestaña atrás.
    await p.waitForTimeout(1500); await tapar(p, 'hidden');
    await terminar(p); c = await cuenta(p);
    ok('3. prendido de nuevo, suena', JSON.stringify(c.notas) === JSON.stringify(BIEN), c.notas);
    ok('4. con la pestaña atrás, el título queda en «Listo»', c.titulo === '✓ Listo: el video está armado', c.titulo);
    ok('5. con permiso y la pestaña atrás, sale la notificación, con de quién es el video', c.notis.length === 1 && c.notis[0].titulo === 'El video está armado' && /Hincha 1 · 11 ideal.* · PF Cancha/.test(c.notis[0].cuerpo) && c.notis[0].icono === 'img/icono-192.png', c.notis);
    await tapar(p, 'visible'); await p.waitForTimeout(200);
    ok('4. al volver a la pestaña, el título es el de siempre', (await p.title()) === de0, await p.title());
    // 6. Cancelado: nada.
    await deNuevo(p); await empezar(p); await p.waitForTimeout(1500); responde = () => true;
    await p.locator('[data-oscura="cancelar"]').click(); await p.waitForFunction(() => !document.getElementById('cam-oscura'), null, { timeout: 20000 });
    await p.waitForTimeout(300); c = await cuenta(p);
    ok('6. si se cancela: ni sonido ni notificación, y el título de siempre', c.notas.length === 0 && c.notis.length === 0 && c.titulo === de0, c);
    // 6. Si falla: las dos notas graves, y con la pestaña atrás, el título y la notificación lo dicen.
    await p.evaluate(() => { const real = VideoEncoder.prototype.encode; VideoEncoder.prototype.encode = function (...a) { this.close(); return real.apply(this, a); }; window.__sacar = () => { VideoEncoder.prototype.encode = real; }; });
    const antes = err.length; await empezar(p); await tapar(p, 'hidden'); await p.waitForSelector('.cam-falla', { timeout: 60000 }); await p.waitForTimeout(300); c = await cuenta(p);
    ok('6. si falla: las dos notas graves', JSON.stringify(c.notas) === JSON.stringify(MAL), c.notas);
    ok('6. si falla con la pestaña atrás: el título y la notificación dicen que no se pudo', c.titulo === '✗ No se pudo armar el video' && c.notis.length === 1 && c.notis[0].titulo === 'No se pudo armar el video', c);
    await tapar(p, 'visible'); await p.evaluate(() => window.__sacar()); err.splice(antes); // el aviso de la consola, que es a propósito
    ok('6. al volver, el título de siempre', (await p.title()) === de0);
    // 5. Se apaga la notificación.
    await empezar(p); await p.locator('[data-oscura="noti"]').click(); await p.waitForTimeout(200);
    ok('5. la notificación se apaga desde el mismo botón', (await p.locator('[data-oscura="noti"]').textContent()) === 'Notificación al terminar: no' && (await guardado(p)).noti === false);
    await tapar(p, 'hidden'); await terminar(p); c = await cuenta(p); await tapar(p, 'visible');
    ok('5. apagada, con la pestaña atrás no sale', c.notis.length === 0 && JSON.stringify(c.notas) === JSON.stringify(BIEN), c);
    ok('compu: 0 errores', err.length === 0, err);
    await ctx.close();
}
// Sin permiso del navegador: lo dice y queda en no.
{
    const { ctx, p, err } = await abrir({ viewport: { width: 1280, height: 800 } }, 'denied');
    await empezar(p); await p.locator('[data-oscura="noti"]').click(); await p.waitForTimeout(300);
    const dice = await p.locator('#cam-oscura-aviso').textContent();
    ok('5. sin permiso del navegador: lo dice y queda en no', /no deja mostrar notificaciones/.test(dice) && (await p.locator('[data-oscura="noti"]').textContent()) === 'Notificación al terminar: no', dice);
    await p.screenshot({ path: '/tmp/v33/oscura-compu.png' });
    await terminar(p);
    ok('sin permiso: 0 errores', err.length === 0, err);
    await ctx.close();
}
// ---------- En el celular ----------
{
    const { ctx, p, err } = await abrir({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await empezar(p);
    const botones = await p.evaluate(() => [...document.querySelectorAll('#cam-oscura [data-oscura]')].map((x) => x.dataset.oscura));
    ok('7. en el celular: «Sonido al terminar», sin botón de notificación', botones.includes('sonido') && !botones.includes('noti'), botones);
    const entra = await p.evaluate(() => { const c = document.querySelector('.cam-oscura-caja').getBoundingClientRect(); return { arriba: c.top, abajo: c.bottom, alto: innerHeight, ancho: document.documentElement.scrollWidth, ventana: innerWidth }; });
    ok('7. la pantalla oscura entra entera en el celular', entra.arriba >= 0 && entra.abajo <= entra.alto && entra.ancho <= entra.ventana, entra);
    await p.screenshot({ path: '/tmp/v33/oscura-celular.png' });
    await terminar(p); const c = await cuenta(p);
    ok('7. al terminar suena y vibra', JSON.stringify(c.notas) === JSON.stringify(BIEN) && c.vibra.length === 1, c);
    ok('celular: 0 errores', err.length === 0, err);
    await ctx.close();
}
console.log(`aviso: bien ${bien} · mal ${mal}`); await b.close();
