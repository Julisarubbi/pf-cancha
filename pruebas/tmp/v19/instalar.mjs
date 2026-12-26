// El aviso del inicio para agregar PF Cancha a la pantalla de inicio (js/instalar.js; PF, 26/12/2026): solo en el iPhone y el
// iPad, abierta desde Safari. PU=<puerto> node /tmp/v19/instalar.mjs
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'; import { readFileSync } from 'node:fs';
const src = readFileSync('/tmp/cam/antes.mjs', 'utf8'), N = eval(src.match(/const N = (\[\[.*?\)\]\));/s)[1]), sem = src.match(/await p\.evaluate\((async \(\[N, voz\]\) => \{.*?\}), \[N,/s)[1].replace("location.hash = '#/rondas/ideal-1/camara';", '');
const PU = process.env.PU ?? '8791', B = `http://localhost:${PU}/index.html`; let bien = 0, mal = 0; const ok = (q, c, x = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(x)?.slice(0, 400))); };
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1', MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15', ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36';
const b = await chromium.launch();
// [nombre, ancho, alto, userAgent, lo que dice el navegador de sí mismo, ¿con una ronda?, ¿va el aviso?, qué equipo nombra]
const CASOS = [
  ['el iPhone, en Safari, sin nada guardado', 393, 759, IPHONE, {}, 0, true, 'iPhone'],
  ['el iPhone, en Safari, con una ronda', 393, 759, IPHONE, {}, 1, true, 'iPhone'],
  ['el iPhone, desde el ícono', 393, 759, IPHONE, { standalone: true }, 1, false],
  ['el iPad acostado, en Safari (dice que es una Mac)', 1180, 820, MAC, { platform: 'MacIntel', maxTouchPoints: 5 }, 1, true, 'iPad'],
  ['el iPad parado, en Safari', 820, 1180, MAC, { platform: 'MacIntel', maxTouchPoints: 5 }, 0, true, 'iPad'],
  ['el iPad, desde el ícono', 1180, 820, MAC, { platform: 'MacIntel', maxTouchPoints: 5, standalone: true }, 1, false],
  ['la Mac, en Safari', 1440, 800, MAC, { platform: 'MacIntel', maxTouchPoints: 0 }, 1, false],
  ['la compu, en Chrome', 1440, 800, null, {}, 1, false],
  ['un Android', 393, 759, ANDROID, {}, 1, false],
];
for (const [nombre, w, h, ua, dice, conRonda, va, equipo] of CASOS) {
  const dedo = w < 1300 && ua !== null;
  const ctx = await b.newContext({ viewport: { width: w, height: h }, ...(ua ? { userAgent: ua } : {}), ...(dedo ? { hasTouch: true, isMobile: w < 700, deviceScaleFactor: 2 } : {}), serviceWorkers: 'block' }), p = await ctx.newPage();
  await ctx.addInitScript((dice) => { for (const [k, v] of Object.entries(dice)) Object.defineProperty(Navigator.prototype, k, { get: () => v, configurable: true }); }, dice);
  p.on('pageerror', (e) => ok(`${nombre}: error`, false, e.stack)); p.on('console', (m) => m.type() === 'error' && ok(`${nombre}: consola`, false, m.text()));
  await p.goto(B); await p.waitForSelector('#recordar-instalar', { state: 'attached' });
  if (conRonda) { await p.evaluate(`(${sem})(${JSON.stringify([N, readFileSync('/tmp/cam/demo.s16').toString('base64')])})`); await p.goto(B + '#/respaldo'); await p.goto(B + '#/'); await p.waitForSelector('#recordar-instalar', { state: 'attached' }); }
  await p.waitForTimeout(700);
  const A = await p.evaluate(() => { const e = document.getElementById('recordar-instalar'), r = e.getBoundingClientRect(); return { visible: !e.hidden && r.height > 0, texto: e.textContent, boton: e.querySelector('a.boton')?.getAttribute('href') ?? null, ancho: document.documentElement.scrollWidth <= innerWidth, caja: [Math.round(r.left), Math.round(r.right), Math.round(r.height)], vw: innerWidth, arribaDelRespaldo: e.compareDocumentPosition(document.getElementById('recordar-respaldo')) === Node.DOCUMENT_POSITION_FOLLOWING, apretado: [...e.querySelectorAll('b, small')].some((x) => x.getBoundingClientRect().width < 120) }; });
  if (!va) { ok(`${nombre}: no va el aviso`, !A.visible && A.texto === '', A); await ctx.close(); continue; }
  ok(`${nombre}: va el aviso`, A.visible && /Agregá PF Cancha a la pantalla de inicio/.test(A.texto), A);
  ok(`${nombre}: nombra el equipo y dice cómo`, A.texto.includes(`el ${equipo} puede borrar lo guardado`) && /Compartir, «Agregar a inicio»/.test(A.texto), A.texto);
  ok(`${nombre}: entra en la pantalla, sin apretarse`, A.ancho && A.caja[0] >= 0 && A.caja[1] <= A.vw && !A.apretado && A.caja[2] < 220, A);
  ok(`${nombre}: ${conRonda ? 'avisa que la ronda no pasa sola, con el botón del respaldo' : 'sin rondas, no habla del respaldo'}`, conRonda ? /La ronda que guardaste acá no pasa sola: llevala con un respaldo\./.test(A.texto) && A.boton === '#/respaldo' : !/respaldo/i.test(A.texto) && A.boton === null, A);
  await p.screenshot({ path: `/tmp/v19/s/inst-${w}-${conRonda}.png` });
  if (conRonda) { await (dedo ? p.locator('#recordar-instalar a.boton').tap() : p.locator('#recordar-instalar a.boton').click()); await p.waitForTimeout(500); ok(`${nombre}: el botón lleva al respaldo`, (await p.evaluate(() => location.hash)) === '#/respaldo' && await p.locator('#respaldo-guardar').isVisible()); }
  await ctx.close();
}
console.log(`instalar: bien ${bien} · mal ${mal}`); await b.close();
