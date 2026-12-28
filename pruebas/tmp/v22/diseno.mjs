// El diseño parejo (PF, 27/12/2026): las etiquetas se leen (la letra que más se distingue de su fondo, de 11 px o más, en un
// renglón), el título de cada pantalla a la misma altura, y las listas de ediciones vacías muestran cómo queda el juego.
// PU=<puerto del repo> node /tmp/v22/diseno.mjs
import * as playwright from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'; const chromium = playwright[process.env.NAVEGADOR ?? 'chromium']; // NAVEGADOR=webkit: con el motor de Safari (en GitHub)
const B = `http://localhost:${process.env.PU ?? '8791'}/index.html`; let bien = 0, mal = 0; const ok = (q, c, x = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(x)?.slice(0, 600))); };
const b = await chromium.launch();
const SIN_ARRIBA = ['#/rondas', '#/taller', '#/formacion', '#/campeones', '#/cuenta', '#/duelos', '#/parejas', '#/calificar', '#/ideal', '#/panyqueso', '#/censo', '#/versus', '#/efectos', '#/respaldo', '#/papelera', '#/reporte', '#/svsq/celeste-y-blanca', '#/carrera/celeste-y-blanca', '#/transferencias/celeste-y-blanca'];
const CON_ROTULO = ['#/', '#/editar', '#/falta', '#/quien', '#/pase', '#/juntos', '#/categorias/clubes', '#/categorias/jugadores', '#/escala', '#/escala/mejor', '#/piramide', '#/grilla', '#/grilla/pais', '#/grilla/equipo', '#/top/celeste-y-blanca'];
const VACIAS = [['#/calificar', 'calificar'], ['#/cuenta', 'cuenta'], ['#/duelos', 'duelos'], ['#/parejas', 'parejas'], ['#/panyqueso', 'panyqueso'], ['#/ideal', 'ideal'], ['#/censo', 'censo'], ['#/versus', 'versus'], ['#/falta', 'que-equipo-falta'], ['#/quien', 'quien'], ['#/pase', 'pase'], ['#/juntos', 'juntos']];
for (const [w, h, cual] of [[393, 759, 'el celular'], [820, 1180, 'el iPad parado'], [1180, 820, 'el iPad acostado'], [1440, 800, 'la compu']]) {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1300, isMobile: w < 700, serviceWorkers: 'block' })).newPage(), q = (x) => `${cual}: ${x}`;
  p.on('pageerror', (e) => ok(q('error'), false, e.stack)); p.on('console', (m) => m.type() === 'error' && ok(q('consola'), false, m.text()));
  const ir = async (r) => { await p.goto(B + r); await p.waitForTimeout(450); };
  // ----- Las etiquetas -----
  for (const r of ['#/', '#/editar', '#/club/celeste-y-blanca', '#/club/el-merengue']) {
    await ir(r);
    const E = await p.evaluate(() => { const luz = (c) => { const [r, g, b] = c.match(/\d+(\.\d+)?/g).slice(0, 3).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      return [...document.querySelectorAll('.etiquetas > span')].filter((e) => e.offsetParent).map((e) => { const s = getComputedStyle(e), a = luz(s.color), f = luz(s.backgroundColor), r = e.getBoundingClientRect(), tarjeta = getComputedStyle(e.closest('.juego-tarjeta')).backgroundColor; return { t: e.textContent, contraste: +((Math.max(a, f) + 0.05) / (Math.min(a, f) + 0.05)).toFixed(2), letra: parseFloat(s.fontSize), alto: Math.round(r.height), renglon: parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.3, seVe: +((Math.max(f, luz(tarjeta)) + 0.05) / (Math.min(f, luz(tarjeta)) + 0.05)).toFixed(2), borde: s.boxShadow !== 'none' }; }); });
    ok(q(`${r}: hay etiquetas`), E.length >= 2, E.length);
    ok(q(`${r}: la letra de cada etiqueta se distingue de su fondo (4,5 o más)`), E.every((e) => e.contraste >= 4.5), E.filter((e) => e.contraste < 4.5));
    ok(q(`${r}: de 11 px o más`), E.every((e) => e.letra >= 11), E.filter((e) => e.letra < 11));
    ok(q(`${r}: cada una en un renglón`), E.every((e) => e.alto < e.renglon * 1.9 + 8), E.filter((e) => e.alto >= e.renglon * 1.9 + 8));
    ok(q(`${r}: ninguna se pierde contra la tarjeta (o lleva borde)`), E.every((e) => e.seVe >= 1.25 || e.borde), E.filter((e) => e.seVe < 1.25 && !e.borde));
    ok(q(`${r}: nada se sale de ancho`), await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  }
  // ----- El título, a la misma altura -----
  const alturas = async (R) => { const out = {}; for (const r of R) { await ir(r); out[r] = await p.evaluate(() => { const t = document.querySelector('#app h1.titulo'), a = document.querySelector('#app .arriba'); return t && a ? Math.round(t.getBoundingClientRect().top - a.getBoundingClientRect().bottom) : null; }); } return out; };
  if (w < 700) {
    const A = await alturas(SIN_ARRIBA), C = await alturas(CON_ROTULO);
    ok(q('sin rótulo, el título queda a 14 de la fila de arriba en todas'), Object.values(A).every((v) => v === 14), A);
    ok(q('con rótulo, a 41 en todas'), Object.values(C).every((v) => v === 41), C);
  }
  // ----- Las listas vacías -----
  for (const [r, portada] of VACIAS) {
    await ir(r); await p.waitForFunction(() => { const i = document.querySelector('.sin-ediciones img'); return !i || (i.complete && i.naturalWidth > 0); }, null, { timeout: 8000 }).catch(() => {});
    const V = await p.evaluate(() => { const c = document.querySelector('.sin-ediciones'), i = c?.querySelector('img'), r = c?.getBoundingClientRect(); return c ? { src: i.getAttribute('src'), cargo: i.naturalWidth, prop: +(i.getBoundingClientRect().width / i.getBoundingClientRect().height).toFixed(2), texto: c.textContent.replace(/\s+/g, ' ').trim(), entra: r.left >= 0 && r.right <= innerWidth, ancho: Math.round(r.width) } : null; });
    ok(q(`${r}: vacía, muestra cómo queda`), V && V.src === `img/portadas/${portada}.webp` && V.cargo === 720 && Math.abs(V.prop - 2) < 0.05 && /^Así queda en el video\. Todavía no/.test(V.texto) && V.entra && V.ancho <= 522, V);
  }
  // Con una edición hecha, ya no va
  if (w === 393 || w === 1440) for (const [r, boton] of [['#/calificar', '[data-nueva]'], ['#/censo', '[data-nuevo]']]) {
    await ir(r); await p.locator(boton).click(); await p.waitForTimeout(500); await ir(r);
    ok(q(`${r}: con una edición, va la lista y no la muestra`), (await p.locator('.sin-ediciones').count()) === 0 && (await p.locator('.formacion-lista a').count()) === 1);
  }
  await p.close();
}
console.log(`diseno: bien ${bien} · mal ${mal}`); await b.close(); process.exit(mal ? 1 : 0);
