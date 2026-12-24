// «Reportar un problema», volver al mismo segundo, el aviso del 4K que no terminó y la pantalla prendida.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'; import { readFileSync } from 'node:fs';
const B = `http://localhost:${process.env.PU ?? 8791}/index.html`; let bien = 0, mal = 0; const ok = (q, c, d = '') => { c ? bien++ : (mal++, console.log('  FALLA:', q, typeof d === 'string' ? d.slice(0, 400) : JSON.stringify(d)?.slice(0, 400))); };
const R = JSON.parse(readFileSync('/tmp/fo/ron2/arma-cartel.json', 'utf8')).ronda; Object.assign(R, { id: 'arma-t1', entra: 0.5, fin: 23, eventos: [], camara: undefined, carteles: [] });
const b = await chromium.launch();
for (const [n, vp] of [['compu', { viewport: { width: 1152, height: 560 } }], ['cel', { viewport: { width: 393, height: 759 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]]) {
  const q = (x) => `${n}: ${x}`, ctx = await b.newContext({ serviceWorkers: 'block', ...vp, acceptDownloads: true, permissions: n === 'compu' ? ['clipboard-read', 'clipboard-write'] : [] }), p = await ctx.newPage(), w = (ms) => p.waitForTimeout(ms);
  const errores = []; p.on('pageerror', (e) => errores.push(e.message)); p.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  // ----- el reporte -----
  await p.goto(B + '#/'); await w(600); ok(q('está en el inicio'), await p.locator('a[href="#/reporte"]').count() === 1);
  await p.goto(B + '#/rondas'); await w(300); await p.evaluate(() => { setTimeout(() => { throw new Error('prueba de error'); }, 0); console.warn('No se pudo armar el video con la cámara.', new TypeError('sin memoria')); Promise.reject(new Error('promesa suelta')); for (let i = 0; i < 50; i++) console.warn('uno por cuadro'); }); await w(500);
  await p.goto(B + '#/reporte'); await p.waitForFunction(() => /REPORTE/.test(document.getElementById('reporte-texto')?.value ?? ''), null, { timeout: 20000 }); const t = await p.locator('#reporte-texto').inputValue();
  ok(q('trae la versión y el equipo'), /Versión: pfc-\d{14}/.test(t) && /Equipo: Mozilla/.test(t) && /Pantalla: \d+ × \d+/.test(t), t.slice(0, 300)); ok(q('el error'), /Error: Error: prueba de error/.test(t), t); ok(q('el aviso de la consola, con su error'), /Aviso: No se pudo armar el video con la cámara\. TypeError: sin memoria/.test(t), t); ok(q('la promesa sin atajar'), /Error sin atajar: Error: promesa suelta/.test(t), t);
  ok(q('el repetido, una sola vez'), (t.match(/uno por cuadro/g) ?? []).length === 1, (t.match(/uno por cuadro/g) ?? []).length); ok(q('las pantallas por las que pasó'), /ÚLTIMAS PANTALLAS/.test(t) && /\n.*  rondas\n/.test(t) && /  reporte/.test(t), t);
  await p.screenshot({ path: `/tmp/v15/s/t1-${n}-reporte.png` });
  if (n === 'compu') { await p.click('[data-reporte="copiar"]'); await w(400); ok(q('se copia'), /Copiado/.test(await p.locator('#reporte-estado').innerText()) && (await p.evaluate(() => navigator.clipboard.readText())).includes('PF CANCHA · REPORTE')); }
  await p.click('[data-reporte="vaciar"]'); await w(500); ok(q('se vacía'), /Ninguno anotado/.test(await p.locator('#reporte-texto').inputValue())); ok(q('los errores a propósito, y nada más'), errores.length === 2 && errores.every((x) => /prueba de error|promesa suelta/.test(x)), errores); errores.length = 0;
  // ----- la pantalla prendida -----
  const d = await p.evaluate(async () => { const L = await import('/js/limpio.js'); const x = await L.mantenerDespierto(); const tipo = x === null ? 'null' : typeof x.release; await x?.release(); return tipo; }); ok(q('la pantalla prendida se pide y se suelta'), d === 'function' || d === 'null', d);
  // ----- volver al mismo segundo -----
  const abrir = async () => { await p.goto(B + '#/rondas/arma-t1/camara'); await p.waitForSelector('#cam-archivo', { state: 'attached' }); await p.setInputFiles('#cam-archivo', '/tmp/vert.mp4'); await p.waitForSelector('#cam-pedazo', { state: 'attached', timeout: 60000 }); await w(2500); };
  const ir = (t) => p.evaluate((t) => new Promise((ok) => { const v = document.getElementById('cam-video'), listo = () => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 120))); v.addEventListener('seeked', listo, { once: true }); v.currentTime = t; setTimeout(ok, 4000); }), t);
  const donde = () => p.evaluate(() => document.getElementById('cam-video').currentTime);
  await p.goto(B + '#/nada'); await w(300); await p.evaluate(async (r) => { await (await import('/js/rondas.js')).guardarRonda(r, null); }, R); await abrir(); const primera = await donde(); await ir(13.5); await w(900);
  await p.reload(); await w(600); await abrir(); const vuelve = await donde(); ok(q('al recargar vuelve al mismo segundo'), Math.abs(vuelve - 13.5) < 0.1 && Math.abs(primera - 13.5) > 2, [primera, vuelve]);
  await ir(6); await w(300); await p.goto(B + '#/rondas'); await w(500); await abrir(); ok(q('y al salir y volver a entrar'), Math.abs((await donde()) - 6) < 0.1, await donde());
  // ----- el 4K que no terminó -----
  ok(q('sin aviso si no pasó nada'), await p.locator('.cam-se-corto').count() === 0);
  await p.evaluate(() => localStorage.setItem('pfc:camara:armando', JSON.stringify({ id: 'arma-t1', calidad: '4k', hora: Date.now() }))); await abrir(); ok(q('avisa que no terminó y ofrece 1080'), /no llegó a terminar/.test(await p.locator('.cam-se-corto').innerText().catch(() => '')) && await p.locator('.cam-se-corto [data-cam="armar-1080"]').count() === 1); await p.screenshot({ path: `/tmp/v15/s/t1-${n}-corte.png` });
  await p.locator('[data-cam="olvidar-corte"]').click(); await w(400); ok(q('«no avisar más»'), await p.locator('.cam-se-corto').count() === 0 && (await p.evaluate(() => localStorage.getItem('pfc:camara:armando'))) === null);
  if (n === 'compu') { // armarlo en 1080 desde el aviso, de verdad
    await p.evaluate(() => localStorage.setItem('pfc:camara:armando', JSON.stringify({ id: 'arma-t1', calidad: '4k', hora: Date.now() }))); await abrir(); await ir(6.2); await p.evaluate(() => document.querySelector('[data-cam="termina"]').click()); await w(500);
    await p.locator('.cam-se-corto [data-cam="armar-1080"]').click(); await w(800); const mientras = await p.evaluate(() => JSON.parse(localStorage.getItem('pfc:camara:armando') ?? 'null')); ok(q('mientras arma queda anotado, en 1080'), mientras?.id === 'arma-t1' && mientras.calidad === '1080', mientras);
    await p.waitForSelector('[data-cam="bajar"]', { timeout: 400000 }); const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.locator('[data-cam="bajar"]').first().click()]); await dl.saveAs('/tmp/v15/t1-1080.mp4');
    ok(q('al terminar se borra la anotación'), (await p.evaluate(() => localStorage.getItem('pfc:camara:armando'))) === null); ok(q('lo elegido para las próximas sigue siendo 4K'), (await p.evaluate(() => localStorage.getItem('pfc:camara:calidad'))) !== '"1080"', await p.evaluate(() => localStorage.getItem('pfc:camara:calidad')));
  }
  ok(q('sin errores en la consola'), errores.length === 0, errores); await ctx.close();
}
console.log(`tanda1: ${bien} bien, ${mal} mal`); await b.close();
