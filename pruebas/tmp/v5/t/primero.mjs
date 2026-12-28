import { carteles } from '/tmp/cartel.mjs'; // los carteles de PF Cancha: los acepta, como a los del navegador
// «Aparece» en el primero: entra justo en ese momento, a 30 y a 60, también después de cortar.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const U = `http://localhost:${process.env.PU ?? 8791}/index.html`; let bien = 0, mal = 0; const ok = (q, c, d = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(d)?.slice(0, 600))); };
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
for (const [hash, vid, cu] of [['#/escala', '/tmp/vert.mp4', 30], ['#/escala', '/tmp/v5/vert60.mp4', 60], ['#/categorias/bolivia', '/tmp/vert.mp4', 30]]) {
  const p = await (await b.newContext({ serviceWorkers: 'block', viewport: { width: 1440, height: 760 } })).newPage(); p.on('pageerror', (e) => ok('error', false, e.stack)); p.on('console', (m) => m.type() === 'error' && ok('consola', false, m.text())); p.on('dialog', (d) => d.accept()); await carteles(p);
  await p.goto(U + hash); await p.waitForSelector('[data-escudo]'); const todos = await p.$$eval('[data-escudo]', (xs) => xs.map((x) => x.dataset.escudo)); for (const n of todos.slice(0, 5)) if (!(await p.$eval(`[data-escudo="${n}"]`, (x) => x.classList.contains('juego')))) await p.click(`[data-escudo="${n}"]`);
  await p.setInputFiles('#cat-archivo', vid); await p.waitForFunction(() => document.querySelector('video')?.readyState >= 2, null, { timeout: 15000 }); await p.waitForTimeout(1200); const ir = async (t) => { await p.evaluate((t) => { document.querySelector('video').currentTime = t; }, t); await p.waitForTimeout(450); };
  await ir(6); await p.keyboard.press('a'); await p.waitForTimeout(200); await ir(9); await p.keyboard.press('1'); await p.waitForTimeout(200); await ir(12); await p.keyboard.press('2'); await p.waitForTimeout(200); await p.click('#cat-guardar'); await p.waitForURL(/rondas/); await p.waitForTimeout(1200);
  const R = await p.evaluate(async () => { const r = await (await import('/js/rondas.js')).leerRonda(decodeURIComponent(location.hash.split('/')[2])); const E = r.juego === 'escala' ? await import('/js/escala-video.js') : await import('/js/categorias-video.js'); const t = E.tiempos(r); return { desde: r.desde, primero: r.primero, cu: r.cuadros, entra: t.entra[0], pres: t.pres, n: t.n }; });
  ok(`${hash} ${cu}`, Math.abs(R.entra - 6) < 0.03 && R.cu === cu && R.primero === 6 && Math.abs(R.pres - (cu === 30 ? 2 : 1)) < 0.02, R); console.log(JSON.stringify(R)); await p.context().close();
}
console.log(`bien ${bien} · mal ${mal}`); await b.close();
