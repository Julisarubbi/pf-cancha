import { carteles } from '/tmp/cartel.mjs'; // los carteles de PF Cancha: los acepta, como a los del navegador
// La detección de 30 o 60 cuadros, los botones, deshacer y lo que queda guardado.
import { readFileSync } from 'node:fs'; import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const U = `http://localhost:${process.env.PU ?? 8791}/index.html`; let bien = 0, mal = 0; const ok = (q, c, d = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(d)?.slice(0, 500))); };
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const nueva = async (vp = { viewport: { width: 1440, height: 760 } }) => { const c = await b.newContext({ serviceWorkers: 'block', ...vp }), p = await c.newPage(); p.on('pageerror', (e) => ok('error de la página', false, e.stack)); p.on('console', (m) => m.type() === 'error' && ok('consola', false, m.text())); p.on('dialog', (d) => d.accept()); await carteles(p); return p; };
const ronda = (p, id) => p.evaluate(async (id) => (await import('/js/rondas.js')).leerRonda(id ?? decodeURIComponent(location.hash.split('/')[2])), id);
const VID = { 30: '/tmp/vert.mp4', 60: '/tmp/v5/vert60.mp4' };
for (const cu of [30, 60]) {
  // 1. Más grande o más chico, marcando sobre el video.
  const p = await nueva(); await p.goto(U + '#/escala'); await p.waitForSelector('[data-escudo]'); const todos = await p.$$eval('[data-escudo]', (xs) => xs.map((x) => x.dataset.escudo)); for (const n of todos.slice(0, 4)) if (!(await p.$eval(`[data-escudo="${n}"]`, (x) => x.classList.contains('juego')))) await p.click(`[data-escudo="${n}"]`);
  await p.setInputFiles('#cat-archivo', VID[cu]); await p.waitForSelector('video'); await p.waitForFunction(() => document.querySelector('video')?.readyState >= 2, null, { timeout: 15000 }); await p.waitForTimeout(1200);
  const ir = async (t) => { await p.evaluate((t) => { document.querySelector('video').currentTime = t; }, t); await p.waitForTimeout(450); }, reloj = (id) => p.locator(id).textContent();
  await ir(1.5); ok(`${cu} reloj`, (await reloj('#cat-reloj')).startsWith(cu === 30 ? '00:01:15' : '00:01:30'), await reloj('#cat-reloj'));
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(350); ok(`${cu} un cuadro`, (await reloj('#cat-reloj')).startsWith(cu === 30 ? '00:01:16' : '00:01:31'), await reloj('#cat-reloj'));
  await p.click('[data-saltar="-c"]'); await p.waitForTimeout(350); ok(`${cu} botón, un cuadro atrás`, (await reloj('#cat-reloj')).startsWith(cu === 30 ? '00:01:15' : '00:01:30'), await reloj('#cat-reloj'));
  await ir(8); await p.keyboard.press('1'); await p.waitForTimeout(200); await ir(12); await p.keyboard.press('2'); await p.waitForTimeout(200);
  await p.screenshot({ path: `/tmp/v5/cu-marcar-${cu}.png` });
  await p.click('#cat-cortar'); await p.waitForFunction(() => /^#\/rondas\/.+\/camara$/.test(location.hash), null, { timeout: 15000 }); await p.waitForSelector('#cam-arriba-armar:not([disabled])', { timeout: 30000 });
  let r = await ronda(p); ok(`${cu} la ronda guarda sus cuadros`, r.cuadros === cu, r.cuadros);
  const activo = () => p.locator('[data-cps].activo').getAttribute('data-cps'); ok(`${cu} al cortar, prendido`, await activo() === String(cu), await activo());
  const otro = cu === 30 ? 60 : 30; await p.evaluate((n) => document.querySelector(`[data-cps="${n}"]`).click(), otro); await p.waitForTimeout(900); r = await ronda(p); for (let i = 0; i < 20 && r.cuadros !== otro; i++) { await p.waitForTimeout(300); r = await ronda(p); } /* se guarda un rato después del toque: en una máquina cargada, 0,9 s no alcanza (pasó en GitHub, 28/12/2026) */ ok(`${cu} al cortar, a mano`, r.cuadros === otro && await activo() === String(otro), [r.cuadros, await activo()]);
  ok(`${cu} avisa a cuánto está el video`, (await p.evaluate(() => document.body.textContent)).includes(`Tu video está a ${cu} cuadros.`));
  await p.screenshot({ path: `/tmp/v5/cu-cortar-${cu}.png` });
  await p.keyboard.press('Meta+z'); await p.waitForTimeout(900); r = await ronda(p); ok(`${cu} al cortar, deshacer`, r.cuadros === cu && await activo() === String(cu), [r.cuadros, await activo()]); ok(`${cu} y deja de avisar`, !(await p.evaluate(() => document.body.textContent)).includes('Tu video está a'));
  // Rondas
  const id = r.id; await p.goto(U + `#/rondas/${id}`); await p.waitForSelector('#ronda-pres [data-pres="c30"]', { state: 'attached' }); await p.waitForTimeout(800); const act = () => p.locator('#ronda-pres [data-pres^="c"].activo').getAttribute('data-pres'); ok(`${cu} en Rondas`, await act() === `c${cu}`, await act());
  const dura = () => p.evaluate(async (id) => { const J = await import('/js/juegos-ronda.js'), r = await (await import('/js/rondas.js')).leerRonda(id), j = J.juegoDe(r); return +(j.presentacion.llega(r) - j.presentacion.desde(r)).toFixed(3); }, id); const d1 = await dura();
  await p.evaluate((n) => document.querySelector(`#ronda-pres [data-pres="c${n}"]`).click(), otro); await p.waitForTimeout(500); r = await ronda(p, id); const d2 = await dura(); ok(`${cu} en Rondas, a mano`, r.cuadros === otro && await act() === `c${otro}` && (cu === 30 ? d1 > d2 : d2 > d1), [r.cuadros, d1, d2]);
  await p.click('#tab-presentacion'); await p.waitForTimeout(400); await p.screenshot({ path: `/tmp/v5/cu-rondas-${cu}.png` });
  await p.evaluate(() => document.getElementById('ronda-deshacer').click()); await p.waitForTimeout(500); r = await ronda(p, id); ok(`${cu} en Rondas, deshacer`, r.cuadros === cu && await act() === `c${cu}`, [r.cuadros, await act()]);
  await p.context().close();
  // 2. ¿Se va o se queda?, en la pantalla compartida.
  const q = await nueva(); await q.goto(U + '#/svsq'); const slug = await q.evaluate(async () => { const m = await import('/js/planteles.js'), P = m.PLANTELES ?? Object.values(m)[0], s = Object.keys(P)[0]; localStorage.setItem(`pfc:svsq:${s}:elegidos`, JSON.stringify(P[s].jugadores.slice(0, 5).map((j) => j.id))); return s; }); await q.goto(U + `#/svsq/${slug}/video`); await q.waitForSelector('#fv-archivo', { state: 'attached' }); await q.setInputFiles('#fv-archivo', VID[cu]); await q.waitForFunction(() => document.getElementById('fv-video')?.readyState >= 2, null, { timeout: 15000 }); await q.waitForTimeout(1200);
  const irq = async (t) => { await q.evaluate((t) => { document.getElementById('fv-video').currentTime = t; }, t); await q.waitForTimeout(450); };
  await irq(1.5); let x = await q.locator('#fv-reloj').textContent(); ok(`${cu} svsq reloj`, x.startsWith(cu === 30 ? '00:01:15' : '00:01:30'), x); await q.keyboard.press('ArrowRight'); await q.waitForTimeout(350); x = await q.locator('#fv-reloj').textContent(); ok(`${cu} svsq un cuadro`, x.startsWith(cu === 30 ? '00:01:16' : '00:01:31'), x);
  for (const [t, k] of [[7, '1'], [10, '2'], [13, '1']]) { await irq(t); await q.keyboard.press(k); await q.waitForTimeout(200); }
  await q.click('#fv-guardar'); await q.waitForURL(/rondas/); await q.waitForTimeout(1200); r = await ronda(q); ok(`${cu} svsq guarda`, r.cuadros === cu && r.aciertos.length === 3, [r.cuadros, r.aciertos.length]); const rid = r.id;
  // Se corrige y sigue igual aunque se haya cambiado a mano.
  await q.evaluate(async ({ id, n }) => (await import('/js/rondas.js')).cambiarRonda(id, { cuadros: n }), { id: rid, n: otro }); await q.goto(U + `#/rondas/${rid}`); await q.waitForTimeout(700); await q.goto(U + `#/svsq/${slug}/video`); await q.waitForTimeout(1500); await q.screenshot({ path: '/tmp/v5/cu-svsq.png' }); await q.getByText('Seguir con esas marcas').click(); await q.waitForSelector('#fv-video', { timeout: 9000 }); await q.waitForTimeout(1500);
  await irq(16); await q.keyboard.press('2'); await q.waitForTimeout(300); const g = q.locator('#fv-guardar'); if (await g.count()) { await g.click(); await q.waitForTimeout(1500); } const rs = await q.evaluate(async () => (await (await import('/js/rondas.js')).listaDeRondas()).map((r) => [r.id, r.cuadros, r.aciertos.length])); ok(`${cu} svsq, corregir no pisa lo puesto a mano`, rs.length === 1 && rs[0][1] === otro && rs[0][2] === 4, rs);
  await q.context().close();
}
// 3. Una ronda de la cancha, con el video cargado al cortar.
const d = JSON.parse(readFileSync('/tmp/t8/todas/escala.json', 'utf8')), r0 = d.ronda ?? d;
for (const cu of [30, 60]) for (const chica of [false, true]) {
  const p = await nueva(chica ? { viewport: { width: 393, height: 759 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : undefined); await p.goto(U + '#/rondas'); await p.waitForTimeout(500); await p.evaluate(async (r) => { delete r.camara; delete r.cuadros; await (await import('/js/rondas.js')).guardarRonda(r, null); }, r0); await p.goto(U + `#/rondas/${r0.id}`); await p.waitForTimeout(800); ok(`cancha ${cu}: sin video, a 60`, await p.locator('#ronda-pres [data-pres="c60"].activo').count() === 1);
  await p.goto(U + `#/rondas/${r0.id}/camara`); await p.waitForSelector('#cam-archivo', { state: 'attached' }); await p.setInputFiles('#cam-archivo', VID[cu]); await p.waitForSelector('[data-cps]', { state: 'attached', timeout: 60000 }); await p.waitForTimeout(1500);
  const a = await p.locator('[data-cps].activo').getAttribute('data-cps'); ok(`cancha ${cu}${chica ? ' celu' : ''}: detectado`, a === String(cu), a); if (chica) { await p.evaluate(() => document.querySelector('[data-ir="grafica"]')?.click()); await p.waitForTimeout(300); await p.screenshot({ path: `/tmp/v5/cu-celu-${cu}.png` }); ok('celu no desborda', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); }
  await p.context().close();
}
// 4. Una de antes, ya cortada: no cambia sola.
{ const p = await nueva(); await p.goto(U + '#/rondas'); await p.waitForTimeout(500); await p.evaluate(async (r) => { delete r.cuadros; r.origen = 'video'; await (await import('/js/rondas.js')).guardarRonda(r, null); }, r0); await p.goto(U + `#/rondas/${r0.id}/camara`); await p.waitForSelector('#cam-archivo', { state: 'attached' }); await p.setInputFiles('#cam-archivo', VID[30]); await p.waitForSelector('[data-cps]', { state: 'attached', timeout: 60000 }); await p.waitForTimeout(1500); ok('de antes, sobre un video: sigue a 60', await p.locator('[data-cps].activo').getAttribute('data-cps') === '60'); await p.context().close(); }
console.log(`bien ${bien} · mal ${mal}`); await b.close();
