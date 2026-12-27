// Cómo abre PF Cancha con mala señal y cómo le llega una versión nueva (sw.js y js/app.js; PF, 26/12/2026).
// Antes: bash /tmp/v20/preparar.sh <repo> y python3 /tmp/v20/serv.py 8799 &      Después: node /tmp/v20/red.mjs
// En GitHub corre también con WebKit, el motor de Safari: NAVEGADOR=webkit PLAYWRIGHT=<ruta a playwright/index.mjs> node red.mjs
import { readFileSync } from 'node:fs';
const NAVEGADOR = process.env.NAVEGADOR ?? 'chromium', navegador = (await import(process.env.PLAYWRIGHT ?? '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'))[NAVEGADOR];
const B = 'http://localhost:8799/'; let bien = 0, mal = 0; const ok = (q, c, x = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(x)?.slice(0, 500))); };
// Sin señal: el servidor corta cada pedido sin contestar (más fiel que el «sin conexión» del navegador de prueba, que en WebKit
// tampoco deja pasar lo que entrega lo guardado).
const modo = (q) => fetch(B + '__modo?' + q), sinRed = (dir) => modo(`dir=${dir}&apagado=1`), cuenta = async () => (await fetch(B + '__cuenta')).json();
const vA = readFileSync('/tmp/v20/A/sw.js', 'utf8').match(/pfc-\d{14}/)[0], vB = readFileSync('/tmp/v20/B/sw.js', 'utf8').match(/pfc-\d{14}/)[0], total = Number(readFileSync('/tmp/v20/A/sw-archivos.js', 'utf8').match(/self\.ARCHIVOS = \[([^\]]*)\]/s)[1].split(',').filter((x) => x.trim()).length);
const b = await navegador.launch();
const nuevo = async () => { const ctx = await b.newContext({ viewport: { width: 393, height: 759 } }); return ctx; };
const titulo = (p) => p.evaluate(() => document.querySelector('.inicio .titulo, h1.titulo')?.textContent ?? null);
const guardadas = (p) => p.evaluate(async () => (await caches.keys()).sort());
// Abre la app en una pestaña nueva y dice cuánto tardó en verse el inicio (o que no se vio).
const abrir = async (ctx, espera = 20000, dir = 'index.html') => { const p = await ctx.newPage(), t = Date.now(); let abre = true; try { await p.goto(B + dir, { waitUntil: 'commit', timeout: espera }); await p.waitForSelector('.inicio-puertas', { timeout: espera }); } catch { abre = false; } return { p, abre, seg: (Date.now() - t) / 1000 }; };
const instalar = async (ctx) => { const p = await ctx.newPage(); await p.goto(B + 'index.html'); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 180000 }); await p.waitForTimeout(800); return p; };

// ---------- 1. Con la app ya guardada: abre igual con cualquier señal ----------
{
  await modo('dir=A'); const ctx = await nuevo(), p0 = await instalar(ctx);
  ok('se instala y guarda una sola versión, la A', JSON.stringify(await guardadas(p0)) === JSON.stringify([vA]), await guardadas(p0));
  const enCache = await p0.evaluate(async (v) => (await (await caches.open(v)).keys()).length, vA);
  ok(`guarda todos los archivos de la lista (${total}) y sus huellas`, enCache >= total + 1, [enCache, total]);
  await p0.close();
  await modo('dir=A'); let r = await abrir(ctx); const pedidosBuena = (await cuenta()).filter((x) => !/sw(-archivos)?\.js$/.test(x));
  ok('con buena señal abre', r.abre && r.seg < 5, r.seg); console.log(`  buena señal: ${r.seg.toFixed(1)} s`);
  ok('y no le pide a internet nada de lo guardado (solo mira si hay versión nueva)', pedidosBuena.length === 0, pedidosBuena.slice(0, 8)); await r.p.close();
  for (const d of [1, 3, 8]) { await modo(`dir=A&d=${d}`); r = await abrir(ctx); ok(`si cada pedido tarda ${d} s, abre igual de rápido`, r.abre && r.seg < 5, r.seg); console.log(`  cada pedido tarda ${d} s: ${r.seg.toFixed(1)} s`); await r.p.close(); }
  await sinRed('A'); r = await abrir(ctx); ok('sin señal abre', r.abre && r.seg < 5, r.seg); console.log(`  sin señal: ${r.seg.toFixed(1)} s`);
  // sin señal, una pantalla de adentro y un juego
  await r.p.goto(B + 'index.html#/rondas'); await r.p.waitForTimeout(700); ok('sin señal, Rondas guardadas se ve', await r.p.locator('.pagina').count() === 1 && (await r.p.evaluate(() => document.body.innerText.length)) > 40);
  await r.p.close(); r = await abrir(ctx, 20000, '?desde=un-enlace'); ok('sin señal, abre también desde una dirección con algo agregado', r.abre, r.seg); await r.p.close(); r = await abrir(ctx, 20000, ''); ok('y desde la carpeta, sin index.html', r.abre, r.seg); await r.p.close();
  await modo('dir=A');
  // ----- El servidor contesta con un error -----
  await modo('dir=A&e=1'); r = await abrir(ctx); ok('si el servidor contesta un error, abre igual', r.abre && r.seg < 5, r.seg);
  const mal404 = await r.p.evaluate(async () => { const x = await fetch('no-existe-' + Date.now() + '.js'); return [x.status, await caches.match(x.url) ? 'guardado' : 'no']; });
  ok('un archivo que vino con error se entrega como vino y no se guarda', mal404[0] === 503 && mal404[1] === 'no', mal404);
  const nav = await r.p.evaluate(async () => { const x = await fetch('otra-pagina.html', { mode: 'same-origin' }); return x.status; });
  ok('(un pedido común de una página que no está da el error, no la app)', nav === 503, nav); await r.p.close();
  await sinRed('A'); r = await abrir(ctx); ok('y después, sin señal, sigue abriendo (el error no quedó guardado)', r.abre && r.seg < 5, r.seg);
  ok('con la pantalla de siempre', (await titulo(r.p)) === '¿A qué jugamos?', await titulo(r.p)); await r.p.close(); await modo('dir=A');
  // ----- La versión publicada se lee de internet, no de lo guardado -----
  await modo('dir=B'); r = await abrir(ctx); // (acá empieza a llegar la B: ver abajo)
  await ctx.close();
}
// ---------- 2. Llega una versión nueva ----------
{
  await modo('dir=A'); const ctx = await nuevo(); await (await instalar(ctx)).close();
  await modo('dir=B'); const t0 = Date.now(), r = await abrir(ctx);
  ok('con una versión nueva publicada, abre enseguida con la guardada', r.abre && r.seg < 5, r.seg);
  // en el inicio, sin nada abierto, se carga sola cuando termina de guardarse
  await r.p.waitForFunction(() => document.querySelector('.inicio .titulo, h1.titulo')?.textContent === '¿A qué jugamos hoy?', null, { timeout: 120000 }).catch(() => {});
  ok('y unos segundos después, en el inicio, pasa sola a la nueva', (await titulo(r.p)) === '¿A qué jugamos hoy?', await titulo(r.p)); console.log(`  la versión nueva, a la vista en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  ok('queda guardada solo la nueva', JSON.stringify(await guardadas(r.p)) === JSON.stringify([vB]), await guardadas(r.p));
  const pedidos = (await cuenta()).filter((x) => !/sw(-archivos)?\.js$/.test(x));
  ok('bajó solo lo que cambió (un archivo), no todo de nuevo', pedidos.length >= 1 && pedidos.length <= 3 && pedidos.some((x) => x.endsWith('js/inicio.js')), pedidos.slice(0, 10)); console.log(`  archivos bajados para la versión nueva: ${pedidos.length} de ${total}`);
  const dice = await r.p.evaluate(async () => (await (await fetch('./sw.js', { cache: 'no-store' })).text()).match(/pfc-\d{14}/)[0]); ok('la versión que se lee es la publicada', dice === vB, [dice, vB]);
  await r.p.close(); await sinRed('B'); const s = await abrir(ctx); ok('sin señal, abre la nueva', s.abre && (await titulo(s.p)) === '¿A qué jugamos hoy?', await titulo(s.p)); await s.p.close(); await ctx.close();
}
// ---------- 2b. La misma versión, instalada dos veces: la segunda no baja nada ----------
// (Safari lo hace a veces solo; acá se lo fuerza con un sw.js que trae la misma versión y un renglón más)
{
  await modo('dir=B'); const ctx = await nuevo(), p = await instalar(ctx);
  await p.goto(B + 'index.html#/rondas'); await p.waitForTimeout(500);
  const antes = await p.evaluate(async (v) => (await (await caches.open(v)).keys()).length, vB);
  await modo('dir=B&otra=1');
  const cambio = await p.evaluate(async () => { const reg = await navigator.serviceWorker.getRegistration(); const listo = new Promise((s) => navigator.serviceWorker.addEventListener('controllerchange', () => s(true), { once: true })); await reg.update(); return Promise.race([listo, new Promise((s) => setTimeout(() => s(false), 90000))]); });
  ok('la misma versión se instaló otra vez', cambio === true);
  const pedidos = (await cuenta()).filter((x) => !/sw(-archivos)?\.js$/.test(x));
  ok('y no bajó nada: ya estaba guardada entera', pedidos.length === 0, [pedidos.length, pedidos.slice(0, 6)]); console.log(`  archivos bajados al instalar otra vez la misma versión: ${pedidos.length} de ${total}`);
  ok('sigue guardada sola y entera', JSON.stringify(await guardadas(p)) === JSON.stringify([vB]) && (await p.evaluate(async (v) => (await (await caches.open(v)).keys()).length, vB)) === antes, [await guardadas(p), antes]);
  await p.close(); await sinRed('B'); const s = await abrir(ctx); ok('y sin señal abre', s.abre && (await titulo(s.p)) === '¿A qué jugamos hoy?', await titulo(s.p)); await ctx.close();
}
// ---------- 2c. Una instalación de la misma versión que quedó a medias (o que va a la par): sigue desde donde quedó ----------
// (se le sacan las huellas y 40 archivos a lo guardado, como si no hubiera terminado, y se instala de nuevo la misma versión)
{
  await modo('dir=B'); const ctx = await nuevo(), p = await instalar(ctx);
  await p.goto(B + 'index.html#/rondas'); await p.waitForTimeout(500);
  const [antes, sacados] = await p.evaluate(async (v) => { const c = await caches.open(v), K = await c.keys(); const fuera = K.filter((q) => /\/img\/portadas\//.test(q.url)).slice(0, 40); for (const q of fuera) await c.delete(q); await c.delete('huellas.json'); return [K.length, fuera.length]; }, vB);
  await modo('dir=B&otra=1');
  const cambio = await p.evaluate(async () => { const reg = await navigator.serviceWorker.getRegistration(); const listo = new Promise((s) => navigator.serviceWorker.addEventListener('controllerchange', () => s(true), { once: true })); await reg.update(); return Promise.race([listo, new Promise((s) => setTimeout(() => s(false), 90000))]); });
  const pedidos = (await cuenta()).filter((x) => !/sw(-archivos)?\.js$/.test(x));
  ok('una instalación a medias sigue desde donde quedó: baja solo lo que faltaba', cambio === true && sacados === 40 && pedidos.length === 40 && pedidos.every((x) => x.includes('/img/portadas/')), [cambio, sacados, pedidos.length, pedidos.slice(0, 4)]); console.log(`  archivos bajados para terminar una instalación a medias (faltaban ${sacados}): ${pedidos.length} de ${total}`);
  ok('y queda entera', (await p.evaluate(async (v) => (await (await caches.open(v)).keys()).length, vB)) === antes, antes);
  await ctx.close();
}
// ---------- 3. La versión nueva llega estando en otra pantalla: avisa, no recarga sola ----------
{
  await modo('dir=A'); const ctx = await nuevo(), p = await instalar(ctx);
  await p.goto(B + 'index.html#/rondas'); await p.waitForTimeout(500); await p.evaluate(() => (window.__sigo = true));
  await modo('dir=B'); await p.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
  await p.waitForSelector('#version-nueva', { timeout: 120000 }).catch(() => {});
  ok('en otra pantalla aparece «Versión nueva · Actualizar»', (await p.locator('#version-nueva').count()) === 1 && /Actualizar/.test(await p.locator('#version-nueva').innerText().catch(() => '')));
  ok('y no se recargó sola', await p.evaluate(() => window.__sigo === true));
  await p.locator('#version-nueva').click(); await p.waitForFunction(() => !window.__sigo, null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(500);
  ok('al tocarlo, carga la nueva y se queda en esa pantalla', (await p.evaluate(() => !window.__sigo && location.hash)) === '#/rondas');
  await p.goto(B + 'index.html#/'); await p.waitForSelector('.inicio-puertas'); ok('y el inicio es el nuevo', (await titulo(p)) === '¿A qué jugamos hoy?', await titulo(p)); await ctx.close();
}
// ---------- 4. Con una hoja abierta en el inicio, tampoco recarga sola ----------
{
  await modo('dir=A'); const ctx = await nuevo(), p = await instalar(ctx);
  await p.evaluate(() => { const h = Object.assign(document.createElement('div'), { className: 'hoja-fondo' }); document.getElementById('app').append(h); window.__sigo = true; });
  await modo('dir=B'); await p.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
  await p.waitForSelector('#version-nueva', { timeout: 120000 }).catch(() => {});
  ok('con algo abierto encima del inicio, avisa y no recarga', (await p.locator('#version-nueva').count()) === 1 && await p.evaluate(() => window.__sigo === true)); await ctx.close();
}
// ---------- 5. Si la versión nueva no termina de bajar, queda la anterior entera; cuando puede, pasa ----------
{
  await modo('dir=A'); const ctx = await nuevo(), p = await instalar(ctx);
  await modo('dir=B&falla=js/inicio.js'); await p.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update().catch(() => {})); await p.waitForTimeout(6000);
  const r = await abrir(ctx); ok('si un archivo de la nueva no baja, sigue la anterior, entera', r.abre && (await titulo(r.p)) === '¿A qué jugamos?', await titulo(r.p));
  ok('y lo guardado sigue siendo la anterior, sin mezclar', (await guardadas(r.p)).includes(vA) && (await r.p.evaluate(async (v) => { const c = await caches.open(v), x = await c.match('js/inicio.js'); return x ? (await x.text()).includes('¿A qué jugamos?') : null; }, vA)) === true, await guardadas(r.p));
  await modo('dir=B'); await r.p.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update().catch(() => {}));
  await r.p.waitForFunction(() => document.querySelector('.inicio .titulo, h1.titulo')?.textContent === '¿A qué jugamos hoy?', null, { timeout: 120000 }).catch(() => {});
  ok('cuando el servidor anda, pasa a la nueva', (await titulo(r.p)) === '¿A qué jugamos hoy?' && JSON.stringify(await guardadas(r.p)) === JSON.stringify([vB]), [await titulo(r.p), await guardadas(r.p)]); await ctx.close();
}
// ---------- 6. Al volver al inicio, la app mira si hay versión nueva (a lo sumo una vez por minuto) ----------
{
  await modo('dir=A'); const ctx = await nuevo(), p = await instalar(ctx);
  await modo('dir=B'); await p.goto(B + 'index.html#/rondas'); await p.waitForTimeout(400); await p.goto(B + 'index.html#/'); await p.waitForTimeout(2500);
  ok('recién abierta, volver al inicio no vuelve a preguntar (ya miró el navegador)', (await cuenta()).filter((x) => /sw\.js$/.test(x)).length === 0, await cuenta());
  await p.evaluate(() => { const real = Date.now; Date.now = () => real() + 61000; }); await p.goto(B + 'index.html#/rondas'); await p.waitForTimeout(300); await p.goto(B + 'index.html#/');
  await p.waitForFunction(() => document.querySelector('.inicio .titulo, h1.titulo')?.textContent === '¿A qué jugamos hoy?', null, { timeout: 120000 }).catch(() => {});
  ok('pasado un minuto, al volver al inicio la encuentra y la carga', (await titulo(p)) === '¿A qué jugamos hoy?', await titulo(p)); await ctx.close();
}
console.log(`red (${NAVEGADOR}): bien ${bien} · mal ${mal}`); await b.close(); process.exit(mal ? 1 : 0);
