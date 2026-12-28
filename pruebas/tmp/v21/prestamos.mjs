// Los préstamos en su lugar (js/etapas.js; PF, 27/12/2026, con la ficha de James): leer, elegir y poner la carrera pegada de Wikipedia
// en «¿Qué equipo falta?», y que en las carreras que ya vienen no haya años encimados.  PU=<puerto del repo> node /tmp/v21/prestamos.mjs
import * as playwright from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'; const chromium = playwright[process.env.NAVEGADOR ?? 'chromium']; // NAVEGADOR=webkit: con el motor de Safari (en GitHub)
const B = `http://localhost:${process.env.PU ?? '8791'}/index.html`; let bien = 0, mal = 0; const ok = (q, c, x = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(x)?.slice(0, 500))); };
const JAMES = 'Trayectoria\nEnvigado F. C. (2006-08)\nC. A. Banfield (2008-10)\nF. C. Porto (2010-13)\nA. S. Monaco (2013-14)\nReal Madrid C. F. (2014-20)\n→ F. C. Bayern Múnich (2017-19)\nEverton F. C. (2020-21)\nAl Rayyan S. C. (2021-22)\nOlympiakos F. C. (2022-23)\nSão Paulo F. C. (2023-24)\nRayo Vallecano (2024-25)\nClub León (2025)\nMinnesota United F. C. (2026)\nAtlético Nacional (2026-act.)';
// Como la pega PF (27/12/2026): solo el club y los años.
const PF = 'A. S. Monaco (2013-14)\nReal Madrid C. F. (2014-20)\nF. C. Bayern Múnich (2017-19)\nEverton F. C. (2020-21)';
const b = await chromium.launch();
{
  const p = await b.newPage(); await p.goto(B);
  const lee = (t) => p.evaluate(async (t) => (await import('/js/carrera-pegada.js')).leerCarrera(t).map((f) => `${f.club} ${f.anios}`).join(' | '), t);
  const caso = async (q, t, espera) => { const x = await lee(t); ok(q, x === espera, x); };
  ok('James, como lo pidió PF', (await lee(JAMES)).includes('Real Madrid C. F. 2014-2017 | F. C. Bayern Múnich 2017-2019 | Real Madrid C. F. 2019-2020 | Everton F. C. 2020-2021'), await lee(JAMES));
  await caso('como la manda PF, sin flecha ni nada', PF, 'A. S. Monaco 2013-2014 | Real Madrid C. F. 2014-2017 | F. C. Bayern Múnich 2017-2019 | Real Madrid C. F. 2019-2020 | Everton F. C. 2020-2021');
  // La flecha, como venga copiada, o sin querer donde no va (PF: «si se me copia la flecha sin querer, ¿qué sucede?»): sale igual.
  const conBayern = (renglon, madrid = 'Real Madrid C. F. (2014-20)') => `A. S. Monaco (2013-14)\n${madrid}\n${renglon}\nEverton F. C. (2020-21)`, IGUAL = 'A. S. Monaco 2013-2014 | Real Madrid C. F. 2014-2017 | F. C. Bayern Múnich 2017-2019 | Real Madrid C. F. 2019-2020 | Everton F. C. 2020-2021';
  for (const [q, t] of [['→ adelante', conBayern('→ F. C. Bayern Múnich (2017-19)')], ['→ pegada al nombre', conBayern('→F. C. Bayern Múnich (2017-19)')], ['«->» escrita', conBayern('-> F. C. Bayern Múnich (2017-19)')], ['➔', conBayern('➔ F. C. Bayern Múnich (2017-19)')], ['➡', conBayern('➡ F. C. Bayern Múnich (2017-19)')], ['• y →', conBayern('• → F. C. Bayern Múnich (2017-19)')], ['la flecha sola en su renglón', conBayern('→\nF. C. Bayern Múnich (2017-19)')], ['la flecha al final', conBayern('F. C. Bayern Múnich (2017-19) →')], ['la flecha en el dueño, sin querer', conBayern('F. C. Bayern Múnich (2017-19)', '→ Real Madrid C. F. (2014-20)')], ['la flecha en los dos', conBayern('→ F. C. Bayern Múnich (2017-19)', '→ Real Madrid C. F. (2014-20)')], ['con la nota de Wikipedia abajo', conBayern('→ F. C. Bayern Múnich (2017-19)') + '\nNota: → indica que estuvo en condición de préstamo.']]) await caso(`con ${q}, igual`, t, IGUAL);
  await caso('una flecha en uno que no es préstamo no cambia nada', 'A. S. Monaco (2013-14)\n→ Real Madrid C. F. (2014-20)\nEverton F. C. (2020-21)', 'A. S. Monaco 2013-2014 | Real Madrid C. F. 2014-2020 | Everton F. C. 2020-2021');
  await caso('en inglés, en tabla', '2014–2020\tReal Madrid\t85\t(28)\n2017–2019\t→ Bayern Munich (loan)\t43\t(14)\n2020–2021\tEverton\t23\t(6)', 'Real Madrid 2014-2017 | Bayern Munich 2017-2019 | Real Madrid 2019-2020 | Everton 2020-2021');
  await caso('prestado apenas llegó: el préstamo va primero', '2009-2011 Genk\n2011-2018 Chelsea\n→ 2011-2014 Atlético de Madrid (cedido)\n2018-2020 Real Madrid', 'Genk 2009-2011 | Atlético de Madrid 2011-2014 | Chelsea 2014-2018 | Real Madrid 2018-2020');
  await caso('dos préstamos seguidos: el dueño no va en el medio', '2010-2016 Alfa\n2012-2013 → Beta (loan)\n2013-2014 → Gama (loan)\n2016-2018 Delta', 'Alfa 2010-2012 | Beta 2012-2013 | Gama 2013-2014 | Alfa 2014-2016 | Delta 2016-2018');
  await caso('dos préstamos con una vuelta en el medio', '2010-2018 Alfa\n2012-2013 → Beta (loan)\n2015-2016 → Beta (loan)', 'Alfa 2010-2012 | Beta 2012-2013 | Alfa 2013-2015 | Beta 2015-2016 | Alfa 2016-2018');
  await caso('del préstamo se fue a otro: no vuelve', '2015-2019 Alfa\n2018-2019 → Beta (loan)\n2019-2021 Gama', 'Alfa 2015-2018 | Beta 2018-2019 | Gama 2019-2021');
  await caso('el préstamo que se compra es uno solo', '2015-2019 Alfa\n2018-2019 → Beta (loan)\n2019-2023 Beta', 'Alfa 2015-2018 | Beta 2018-2023');
  await caso('todo el contrato prestado: no se pierde ningún club', '2018-2019 Alfa\n2018-2019 → Beta (loan)\n2019-2020 Gama', 'Alfa 2018-2019 | Beta 2018-2019 | Gama 2019-2020');
  await caso('sin préstamos, igual que siempre', '2015-2018 Racing Club\n2018-2020 Inter\n2020-2022 Inter\n2022 Roma', 'Racing Club 2015-2018 | Inter 2018-2022 | Roma 2022');
  const E = await p.evaluate(async () => { const { CARRERAS } = await import('/js/carreras.js'), mal = []; let n = 0, muchos = 0; for (const c of Object.values(CARRERAS)) for (const j of c.jugadores) { n++; const R = j.esc.map((e) => { const [a, z] = e.anios.split('-').map(Number); return [a, z || a]; }); if (R.length < 2 || R.length > 5) muchos++; if (R.some((x, i) => R.slice(i + 1).some((y) => y[0] < x[1]))) mal.push(j.nombre); } return { n, mal, muchos }; });
  ok('ninguna carrera de las que ya vienen tiene años encimados, y todas llevan de 2 a 5 escudos', E.n > 400 && !E.mal.length && E.muchos === 0, E); await p.close();
}
for (const [w, h, dedo] of [[393, 759, true], [1180, 820, true], [1440, 800, false]]) {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: dedo, serviceWorkers: 'block' })).newPage(), q = (x) => `${w}: ${x}`; p.on('pageerror', (e) => ok(q('error'), false, e.stack)); p.on('console', (m) => m.type() === 'error' && ok(q('consola'), false, m.text()));
  await p.goto(B + '#/falta'); await p.fill('#falta-nueva-nombre', 'Prueba'); await p.press('#falta-nueva-nombre', 'Enter'); await p.waitForTimeout(700); await p.getByText('+ Sumar jugador').first().click(); await p.waitForTimeout(500);
  const pegar = async (texto = JAMES) => { if (!(await p.locator('#falta-wiki').count())) await p.locator('[data-pegar-wiki]').click(); await p.fill('#falta-wiki', texto); await p.locator('[data-leer-wiki]').click(); await p.waitForSelector('.falta-wiki-fila'); };
  const anios = () => p.evaluate(() => [...document.querySelectorAll('input[data-anios]')].map((x) => x.value).join(' '));
  const tildar = async (si) => { const n = await p.locator('[data-wiki-va]').count(); for (let i = 0; i < n; i++) { const c = p.locator(`[data-wiki-va="${i}"]`); if (await c.isChecked() && !si.includes(i)) await c.click(); } for (const i of si) { const c = p.locator(`[data-wiki-va="${i}"]`); if (!(await c.isChecked())) await c.click(); } };
  await pegar(); const filas = await p.evaluate(() => [...document.querySelectorAll('.falta-wiki-fila')].map((f) => f.querySelector('b').textContent + ' ' + f.querySelector('.falta-anios').value));
  ok(q('en la lista, el Real Madrid dos veces, con el Bayern en el medio'), filas.length === 15 && /2014-2017$/.test(filas[4]) && /BAYERN.*2017-2019$/i.test(filas[5]) && /MADRID.*2019-2020$/i.test(filas[6]), filas);
  ok(q('dice 14 clubes: el Real Madrid cuenta una vez'), /Encontré 14 clubes/.test(await p.locator('.falta-wiki').innerText()));
  await p.locator('.falta-wiki-fila').nth(5).scrollIntoViewIfNeeded(); await p.waitForTimeout(600);
  await p.screenshot({ path: `/tmp/v21/lista-${w}.png` });
  await tildar([3, 4, 5, 6, 7]); await p.locator('[data-poner-wiki]').click(); await p.waitForTimeout(500);
  ok(q('puestos los cinco, con sus años'), (await anios()) === '2013-2014 2014-2017 2017-2019 2019-2020 2020-2021', await anios());
  await p.screenshot({ path: `/tmp/v21/puesta-${w}.png` });
  await pegar(); await tildar([3, 4, 6, 7]); await p.locator('[data-poner-wiki]').click(); await p.waitForTimeout(500);
  ok(q('sin el Bayern, el Real Madrid es uno solo, 2014-2020'), (await anios()) === '2013-2014 2014-2020 2020-2021', await anios());
  await pegar(PF); await p.locator('[data-poner-wiki]').click(); await p.waitForTimeout(500);
  ok(q('como la manda PF: pegar y poner, sin tocar nada más'), (await anios()) === '2013-2014 2014-2017 2017-2019 2019-2020 2020-2021', await anios());
  await p.screenshot({ path: `/tmp/v21/pf-${w}.png` });
  await pegar(PF); await tildar([0, 1, 3, 4]); await p.locator('[data-poner-wiki]').click(); await p.waitForTimeout(500);
  ok(q('como la manda PF, sin el Bayern: el Real Madrid entero'), (await anios()) === '2013-2014 2014-2020 2020-2021', await anios()); await p.close();
}
console.log(`prestamos: bien ${bien} · mal ${mal}`); await b.close(); process.exit(mal ? 1 : 0);
