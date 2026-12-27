// Qué pantallas cambian entre dos versiones (ANTES y PU), en un tamaño: las saca a /tmp/v22/c/ y dice cuáles difieren.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'; import { createHash } from 'node:crypto'; import { mkdirSync, writeFileSync } from 'node:fs';
const R = ['#/', '#/editar', '#/rondas', '#/taller', '#/club/celeste-y-blanca', '#/falta', '#/quien', '#/pase', '#/juntos', '#/formacion', '#/campeones', '#/cuenta', '#/categorias/clubes', '#/categorias/jugadores', '#/duelos', '#/parejas', '#/calificar', '#/escala', '#/escala/mejor', '#/piramide', '#/grilla', '#/grilla/pais', '#/grilla/equipo', '#/ideal', '#/panyqueso', '#/censo', '#/versus', '#/efectos', '#/respaldo', '#/papelera', '#/reporte', '#/svsq/celeste-y-blanca', '#/carrera/celeste-y-blanca', '#/transferencias/celeste-y-blanca', '#/top/celeste-y-blanca', '#/arma/celeste-y-blanca', '#/elegir/celeste-y-blanca', '#/editar/clubes', '#/editar/jugadores', '#/editar/grilla', '#/taller/subir', '#/formacion/celeste-y-blanca'];
const [w, h] = process.argv.slice(2, 4).map(Number), A = process.env.ANTES ?? '8770', N = process.env.PU ?? '8791'; mkdirSync('/tmp/v22/c', { recursive: true });
const b = await chromium.launch(), ctx = () => b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', hasTouch: w < 1300, isMobile: w < 700 });
const pa = await (await ctx()).newPage(), pn = await (await ctx()).newPage(); const E = []; pn.on('pageerror', (e) => E.push(e.message));
const dif = [], mal = [];
for (const [i, r] of R.entries()) { const S = [];
  for (const [p, pu] of [[pa, A], [pn, N]]) { await p.goto(`http://localhost:${pu}/index.html${r}`); await p.waitForTimeout(650); await p.evaluate(() => document.fonts.ready); S.push(await p.screenshot({ fullPage: true })); }
  const x = await pn.evaluate(() => ({ ancho: document.documentElement.scrollWidth > innerWidth + 1, apretado: [...document.querySelectorAll('#app p, #app h1, #app h2, #app b, #app small, #app span, #app button, #app a')].filter((e) => e.offsetParent && e.textContent.trim().length > 12 && e.getBoundingClientRect().width < 40 && !e.children.length).length }));
  if (x.ancho || x.apretado) mal.push(`${r} ${JSON.stringify(x)}`);
  if (createHash('md5').update(S[0]).digest('hex') !== createHash('md5').update(S[1]).digest('hex')) { dif.push(r); writeFileSync(`/tmp/v22/c/${w}-${i}-a.png`, S[0]); writeFileSync(`/tmp/v22/c/${w}-${i}-n.png`, S[1]); } }
console.log(`${w}×${h}: cambian ${dif.length} de ${R.length}: ${dif.join(' ')}\n  iguales: ${R.filter((r) => !dif.includes(r)).join(' ')}\n  se sale o apretado: ${mal.join(' | ') || 'nada'} · errores: ${E.length}`);
await b.close();
