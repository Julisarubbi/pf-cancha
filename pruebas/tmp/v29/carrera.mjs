// Lo que termina tarde no pinta el paso 1 encima de la pantalla del video (29/12/2026: la revisión de GitHub falló porque,
// en una compu lenta, un nombre terminaba de sumarse con el video ya abierto, y el paso 1 lo tapaba).
// Se arma la carrera a propósito: el nombre se empieza a sumar en el mismo momento en que se elige el video. Tiene que
// quedar la pantalla del video, y el nombre, guardado igual.
//   PU=<puerto> node carrera.mjs   (usa /tmp/vert.mp4, el de pruebas/medios.sh)
import * as playwright from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const B = `http://localhost:${process.env.PU ?? '8791'}/index.html`;
const b = await playwright.chromium.launch();
let bien = 0, mal = 0;
for (const hash of ['#/grilla', '#/categorias/jugadores']) {
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1440, height: 900 } }), p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('ERR', String(e).slice(0, 200)));
  await p.goto(B + hash); await p.waitForSelector('#cat-nombre-texto');
  for (const n of ['Uno Prueba', 'Dos Prueba', 'Tres Prueba']) { await p.fill('#cat-nombre-texto', n); await p.click('#cat-nombre button'); await p.waitForFunction((n) => [...document.querySelectorAll('[data-escudo] small')].some((x) => (x.firstChild?.textContent ?? x.textContent) === n), n); }
  const todos = await p.$$eval('[data-escudo]', (xs) => xs.map((x) => x.dataset.escudo));
  for (const n of todos.slice(0, 3)) if (!await p.$eval(`[data-escudo="${n}"]`, (x) => x.classList.contains('juego'))) await p.click(`[data-escudo="${n}"]`);
  await p.waitForTimeout(800);
  await p.evaluate(async () => { const F = await import('/js/categorias-fotos.js'); document.getElementById('cat-archivo').addEventListener('change', () => { F.agregarPorNombre('Cinco Prueba'); }, { capture: true }); });
  await p.setInputFiles('#cat-archivo', '/tmp/vert.mp4');
  await p.waitForTimeout(4000);
  const v = await p.locator('video').count(), p1 = await p.locator('#cat-archivo').count();
  const guardado = await p.evaluate(async () => { const R = await import('/js/rondas.js'); return (await R.leerTodo()).fotos.filter((f) => f.nombre === 'Cinco Prueba').length; });
  for (const [q, c] of [[`${hash}: queda la pantalla del video`, v === 1], [`${hash}: el paso 1 no se pinta encima`, p1 === 0], [`${hash}: el nombre queda guardado igual`, guardado === 1]]) { if (c) bien++; else { mal++; console.log('MAL', q, v, p1, guardado); } }
  await ctx.close();
}
console.log(`carrera: bien ${bien} · mal ${mal}`);
await b.close();
