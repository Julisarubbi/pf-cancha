// Un pedazo de prueba y cuánto tarda este aparato (PF, 31/12/2026: «armar un pedacito de prueba… en la calidad final, para ver
// cómo queda de verdad antes de armar todo»; «un botón que arma diez segundos y te dice cuánto tardaría un video entero en 1080
// y en 4K en ese celular»). js/camara-armar.js, con una ronda del 11 ideal y el video de prueba.
//   1. «Armar 10 s de prueba, desde acá»: arma los 10 segundos alrededor del cursor y los muestra ahí mismo, con cuánto tardó y
//      cuánto tardaría el video entero. Sus cuadros son los mismos, punto por punto, que los de ese pedazo en el video entero
//      (la cuenta de cada cuadro que entra al compresor). Con gancho, también.
//   2. La prueba no queda como el video de la ronda: ni «Listo», ni guardada en «Videos armados», ni la ronda marcada con video.
//      Queda anotada en «Reportar un problema» como prueba.
//   3. «¿Cuánto tarda en este celular?»: arma 5 segundos en 1080 y en 4K, lo guarda y lo dice para este video. La calidad
//      elegida no cambia.
//   4. Cancelar una prueba: no muestra nada ni guarda nada.
//   5. En el celular, la prueba entra en la pantalla.
//   PU=<puerto> node prueba.mjs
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
const B_ = (p, f, ...a) => p.evaluate(f, ...a);
const cuadros = (p) => p.evaluate(() => window.__cuadros.map(([ts, h]) => h));
const mirar = (p) => p.evaluate(() => { window.__cuadros = []; window.__mirar = true; });
const tocar = (p, que) => p.evaluate((que) => document.querySelector(`[data-cam="${que}"]`).click(), que);
const estado = (p) => p.evaluate(async () => { const s = (await import('/js/camara-base.js')).s, A = await import('/js/armados.js'), R = await import('/js/rondas.js'); return { hecho: Boolean(s.hecho), armando: Boolean(s.armando), calidad: s.calidad, listo: document.querySelectorAll('.cam-listo').length, guardados: (await A.listaDeArmados()).length, conVideo: Boolean((await R.leerRonda(s.id)).video), anotados: JSON.parse(localStorage.getItem('pfc:reporte:armados') ?? '[]').map((x) => x.texto) }; });
const laPrueba = async (p) => { await p.waitForSelector('#cam-prueba', { timeout: 300000 }); await p.waitForFunction(() => document.querySelector('.cam-prueba-video')?.readyState >= 1, null, { timeout: 20000 }).catch(() => {}); return p.evaluate(() => { const v = document.querySelector('.cam-prueba-video'), c = document.querySelector('.cam-prueba-caja').getBoundingClientRect(); return { titulo: document.querySelector('.cam-prueba-titulo').textContent, nota: document.querySelector('#cam-prueba .ronda-nota').textContent, dura: v.duration, w: v.videoWidth, h: v.videoHeight, botones: [...document.querySelectorAll('#cam-prueba [data-prueba]')].map((b) => b.dataset.prueba), caja: [c.left, c.top, c.right, c.bottom], ventana: [innerWidth, innerHeight] }; }); };
const armarEntero = async (p) => { await mirar(p); await p.evaluate(() => document.getElementById('cam-arriba-armar').click()); await p.waitForSelector('.cam-listo', { timeout: 600000 }); const c = await cuadros(p); await p.evaluate(() => { window.__mirar = false; }); await p.evaluate(() => document.querySelector('[data-cam="cambiar"]').click()); await p.waitForTimeout(700); await p.evaluate(async () => { (await import('/js/camara-base.js')).s.calidad = '1080'; }); return c; };
const irA = (p, t) => p.evaluate(async (t) => { (await import('/js/camara-base.js')).irA(t); }, t);
const iguales = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

// ---------- En la compu ----------
{
    const { ctx, p, err } = await abrir({ viewport: { width: 1280, height: 800 } });
    ok('los botones están en «El video que sale»', (await p.locator('[data-cam="probar"]').count()) === 1 && (await p.locator('[data-cam="medir"]').count()) === 1 && /pedazo tal cual va a salir/.test(await p.locator('#cam-rinde').textContent()));
    const entero = await armarEntero(p); // los 720 cuadros del video entero
    // 1. La prueba, con el cursor en el segundo 12: de 7 a 17.
    await irA(p, 12); await mirar(p); let viendo = null;
    await tocar(p, 'probar'); await p.waitForSelector('#cam-oscura', { timeout: 20000 }); viendo = await p.locator('#cam-oscura-titulo').textContent();
    const P1 = await laPrueba(p), c1 = await cuadros(p); await p.evaluate(() => { window.__mirar = false; });
    ok('1. mientras arma dice «Armando la prueba»', viendo === 'Armando la prueba', viendo);
    ok('1. la prueba: 10 segundos, 1080 × 1920, para mirarla ahí mismo', P1.titulo === 'Prueba de 10 segundos · 1080 × 1920' && Math.abs(P1.dura - 10) < 0.15 && P1.w === 1080 && P1.h === 1920, P1);
    ok('1. dice cuánto tardó y cuánto tardaría el video entero', /^Es un pedazo del video tal cual va a salir\. Se armó en \d+ s: a ese ritmo, el video entero \(0:24,0\) tarda unos (\d+ s|\d+ min \d+ s)\.$/.test(P1.nota), P1.nota);
    ok('1. sus 300 cuadros son los mismos, punto por punto, que los del segundo 7 al 17 del video entero', entero.length === 720 && c1.length === 300 && iguales(c1, entero.slice(210, 510)), [entero.length, c1.length, c1.findIndex((x, i) => x !== entero[210 + i])]);
    ok('1. en la compu: CERRAR y BAJAR', P1.botones.join('|') === 'cerrar|bajar', P1.botones);
    await p.screenshot({ path: '/tmp/v33/prueba-compu.png' });
    // 2.
    let e = await estado(p);
    ok('2. la prueba no queda como el video de la ronda: ni «Listo» ni guardada', !e.hecho && e.listo === 0 && e.guardados === 1 && !e.armando, e); // (guardado hay uno: el entero de recién)
    ok('2. queda anotada como prueba en «Reportar un problema»', /^prueba · ideal · 1080 × 1920/.test(e.anotados.at(-1)) && /video de 0:10/.test(e.anotados.at(-1)), e.anotados.at(-1));
    await p.locator('[data-prueba="cerrar"]').click(); await p.waitForTimeout(200);
    ok('1. CERRAR la saca', (await p.locator('#cam-prueba').count()) === 0);
    // 1. Cerca del final: los últimos 10 segundos.
    await irA(p, 23); await mirar(p); await tocar(p, 'probar'); const P2 = await laPrueba(p), c2 = await cuadros(p); await p.evaluate(() => { window.__mirar = false; });
    ok('1. con el cursor cerca del final: los últimos 10 segundos, con los mismos cuadros', Math.abs(P2.dura - 10) < 0.15 && c2.length === 300 && iguales(c2, entero.slice(420, 720)), [P2.dura, c2.length, c2.findIndex((x, i) => x !== entero[420 + i])]);
    await p.locator('[data-prueba="cerrar"]').click();
    // 1. Con gancho: los 2 segundos del 16 al 18 van adelante.
    await p.evaluate(async () => { const B = await import('/js/camara-base.js'), CO = await import('/js/camara-cortes.js'), s = B.s, t = s.tramos[0]; s.gancho = { desde: 16, hasta: 18, ...CO.encajar(CO.valorEn(t, 16), s.sobra) }; B.pantalla.pintar?.(); });
    const conGancho = await armarEntero(p);
    await p.evaluate(async () => { const B = await import('/js/camara-base.js'); B.irAPista(3); }); await mirar(p); await tocar(p, 'probar'); const P3 = await laPrueba(p), c3 = await cuadros(p); await p.evaluate(() => { window.__mirar = false; });
    ok('1. con gancho: el video entero tiene sus 60 cuadros adelante', conGancho.length === 780, conGancho.length);
    ok('1. con gancho: la prueba del principio (el gancho y lo que sigue) tiene los mismos cuadros que el video entero', c3.length === 300 && iguales(c3, conGancho.slice(0, 300)), [c3.length, c3.findIndex((x, i) => x !== conGancho[i]), P3.dura]);
    await p.locator('[data-prueba="cerrar"]').click();
    await p.evaluate(async () => { const B = await import('/js/camara-base.js'); B.s.gancho = null; });
    // 4. Cancelar una prueba.
    const antes = (await estado(p)).anotados.length; dichos.length = 0; responde = () => true;
    await tocar(p, 'probar'); await p.waitForSelector('#cam-oscura', { timeout: 20000 }); await p.waitForTimeout(700); await p.locator('[data-oscura="cancelar"]').click();
    await p.waitForFunction(() => !document.getElementById('cam-oscura'), null, { timeout: 20000 }); await p.waitForTimeout(300); e = await estado(p);
    ok('4. cancelar una prueba: pregunta, no muestra nada, y queda anotada como cancelada', dichos.some((x) => /Cancelar el armado/.test(x)) && (await p.locator('#cam-prueba').count()) === 0 && e.anotados.length === antes + 1 && /^prueba · ideal · 1080 × 1920 · cancelado con «Cancelar»/.test(e.anotados.at(-1)) && !e.armando, [dichos, e.anotados.length, antes]);
    // 3. Cuánto tarda.
    await irA(p, 5); await tocar(p, 'medir');
    await p.waitForFunction(() => /más o menos/.test(document.getElementById('cam-rinde')?.textContent ?? ''), null, { timeout: 300000 });
    const rinde = await p.evaluate(() => ({ guardado: JSON.parse(localStorage.getItem('pfc:camara:rinde')), nota: document.getElementById('cam-rinde').textContent, prueba: document.querySelectorAll('#cam-prueba').length }));
    e = await estado(p);
    ok('3. guarda cuántas veces lo que dura el video tarda en 1080 y en 4K', rinde.guardado?.['1080'] > 0 && rinde.guardado?.['4k'] > 0 && rinde.guardado.fecha > 0 && rinde.guardado.cps === 30, rinde.guardado);
    ok('3. y lo dice para este video', /^En esta compu, más o menos: en 1080 tarda [\d,]+ veces? lo que dura el video y en 4K, [\d,]+ veces? lo que dura el video\. Este video \(0:24,0\): unos .+ en 1080 y .+ en 4K\.$/.test(rinde.nota), rinde.nota);
    ok('3. no muestra ninguna prueba, no cambia la calidad elegida ni deja un video armado', rinde.prueba === 0 && e.calidad === '1080' && !e.hecho && e.listo === 0, e);
    ok('3. quedan anotadas las dos, la de 1080 y la de 4K', /^prueba · ideal · 1080 × 1920/.test(e.anotados.at(-2)) && /^prueba · ideal · 2160 × 3840/.test(e.anotados.at(-1)), e.anotados.slice(-2));
    await p.reload(); await p.waitForSelector('.cam-antes', { timeout: 30000 });
    ok('3. lo medido queda guardado para la próxima', (await p.evaluate(() => JSON.parse(localStorage.getItem('pfc:camara:rinde'))?.['4k'])) > 0);
    ok('compu: 0 errores', err.length === 0, err);
    await ctx.close();
}
// ---------- En el celular ----------
{
    const { ctx, p, err } = await abrir({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await p.addInitScript(() => {}); await p.evaluate(() => { navigator.canShare = () => true; navigator.share = async () => {}; });
    await irA(p, 12); await tocar(p, 'probar'); const P = await laPrueba(p);
    ok('5. en el celular la prueba entra en la pantalla, con CERRAR y ENVIAR', P.caja[0] >= 0 && P.caja[2] <= P.ventana[0] && P.caja[1] >= 0 && P.caja[3] <= P.ventana[1] && P.botones.join('|') === 'cerrar|enviar', P);
    await p.waitForTimeout(500); await p.screenshot({ path: '/tmp/v33/prueba-celular.png' });
    await p.locator('[data-prueba="cerrar"]').tap(); await p.waitForTimeout(200);
    ok('5. se cierra', (await p.locator('#cam-prueba').count()) === 0);
    ok('celular: 0 errores', err.length === 0, err);
    await ctx.close();
}
console.log(`prueba: bien ${bien} · mal ${mal}`); await b.close();
