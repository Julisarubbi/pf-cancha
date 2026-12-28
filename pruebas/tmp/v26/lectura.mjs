// Que todo se lea, en toda la app (PF, 28/12/2026: «revisar que todo se lea bien… que quede corriendo en cada subida»).
// Recorre las pantallas (las de siempre y todas las que se alcanzan desde ellas por un enlace, con una ronda guardada de cada
// juego), abre lo que está plegado y las hojas de abajo, crea una edición en cada juego que las tiene, y en cada una mira dos cosas:
//   1. el contraste de cada texto con su fondo: 4,5 o más (3 el texto grande), que es lo que pide WCAG AA. Lo mide axe-core.
//      No cuenta lo que está apagado a propósito (un botón que todavía no se puede tocar).
//   2. que no haya letra de menos de 11 px, contando lo que se achica la pantalla del juego.
// No mira lo que se dibuja en un lienzo (las gráficas del video): eso lo elige PF en cada edición.
// PU=<puerto> node pruebas/tmp/v26/lectura.mjs      (VER=1: lista cada caso)
import * as playwright from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'; import { readFileSync, readdirSync } from 'node:fs';
const B = `http://localhost:${process.env.PU ?? '8791'}/index.html`, AXE = '/home/claude/.npm-global/lib/node_modules/axe-core/axe.min.js', MAXIMO = 200;
let bien = 0, mal = 0; const ok = (q, c, x = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(x)?.slice(0, 1500))); };
const rondas = readdirSync('/tmp/t8/todas').filter((f) => f.endsWith('.json')).map((f) => { const d = JSON.parse(readFileSync('/tmp/t8/todas/' + f, 'utf8')); return d.ronda ?? d; });
const DE_SIEMPRE = ['#/', '#/editar', '#/rondas', '#/taller', '#/club/celeste-y-blanca', '#/falta', '#/juntos', '#/formacion', '#/campeones', '#/cuenta', '#/categorias/clubes', '#/categorias/jugadores', '#/duelos', '#/parejas', '#/calificar', '#/escala', '#/escala/mejor', '#/piramide', '#/grilla', '#/ideal', '#/panyqueso', '#/censo', '#/versus', '#/efectos', '#/respaldo', '#/papelera', '#/reporte', '#/svsq/celeste-y-blanca', '#/carrera/celeste-y-blanca', '#/transferencias/celeste-y-blanca', '#/top/celeste-y-blanca', ...rondas.map((r) => '#/rondas/' + r.id)];
// Lo que mira en cada pantalla (corre adentro de la página).
const mirar = async () => {
  for (const d of document.querySelectorAll('details:not([open])')) d.open = true;
  await new Promise((s) => setTimeout(s, 150));
  const apagado = (el) => Boolean(el?.closest('.apagado, [disabled], [aria-disabled="true"], .pronto'));
  const clase = (el) => `${el.tagName.toLowerCase()}${[...el.classList].slice(0, 3).map((c) => '.' + c).join('')}`;
  const x = await axe.run(document, { runOnly: { type: 'rule', values: ['color-contrast'] }, resultTypes: ['violations'] });
  const contraste = x.violations.flatMap((v) => v.nodes).map((n) => { const el = document.querySelector(n.target[0]), d = n.any[0]?.data ?? {}; return el && !apagado(el) ? { que: clase(el), texto: el.textContent.trim().slice(0, 30), letra: d.fgColor, fondo: d.bgColor, da: d.contrastRatio, pide: d.expectedContrastRatio } : null; }).filter(Boolean);
  const chica = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { if (!n.nodeValue.trim()) continue; const el = n.parentElement; if (!el || el.closest('script, style, [hidden], .cartel-fondo') || apagado(el)) continue; const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity === 0 || parseFloat(cs.fontSize) === 0) continue;
    let k = 1; for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const t = getComputedStyle(e).transform; if (t && t !== 'none') { const m = new DOMMatrix(t); k *= Math.hypot(m.a, m.b); } }
    const px = parseFloat(cs.fontSize) * k; if (px < 10.95) chica.push({ que: clase(el), px: +px.toFixed(1), texto: n.nodeValue.trim().slice(0, 30) }); }
  return { contraste, chica, enlaces: [...new Set([...document.querySelectorAll('a[href^="#/"]')].map((a) => a.getAttribute('href')))] };
};
const b = await playwright.chromium.launch();
for (const [nombre, W, H, dedo] of [['celular', 393, 852, true], ['iPad parado', 820, 1180, true], ['compu', 1440, 900, false]]) {
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: W, height: H }, hasTouch: dedo, isMobile: dedo && W < 700 }), p = await ctx.newPage(); const err = [];
  p.on('pageerror', (e) => err.push(String(e).slice(0, 200)));
  await p.goto(B); await p.waitForTimeout(400); await p.evaluate(async (L) => { const M = await import('/js/rondas.js'); for (const r of L) await M.guardarRonda(r, null); }, rondas);
  const cola = [...DE_SIEMPRE], vistas = new Set(), contraste = {}, chica = {}, porFamilia = {}; let hojas = 0, ediciones = 0;
  const anotar = (h, r) => { for (const c of r.contraste) (contraste[`${c.que} ${c.letra} sobre ${c.fondo}: ${c.da} (pide ${c.pide})`] ??= []).push(`${h} «${c.texto}»`); for (const c of r.chica) (chica[`${c.que} ${c.px} px`] ??= []).push(`${h} «${c.texto}»`);
    // (no sigue los que arrancan un juego en la cancha ni los de un club que no sea el de muestra: son las mismas pantallas)
    for (const e of r.enlaces) if (!vistas.has(e) && !cola.includes(e) && !/\/(jugar|cancha)\b/.test(e) && !/^#\/(club|svsq|carrera|transferencias|top)\/(?!celeste-y-blanca)/.test(e)) cola.push(e); };
  const ver = async (h) => { await p.addScriptTag({ path: AXE }); anotar(h, await p.evaluate(mirar)); };
  while (cola.length && vistas.size < MAXIMO) { const h = cola.shift(); if (vistas.has(h)) continue;
    // De cada familia de pantallas iguales (las 96 listas del top, las formaciones…) alcanza con unas pocas.
    const familia = h.split('/').slice(0, 2).join('/') + '·' + h.split('/').length; if (!DE_SIEMPRE.includes(h) && (porFamilia[familia] = (porFamilia[familia] ?? 0) + 1) > 4) continue;
    vistas.add(h); await p.goto(B + '#/x'); await p.goto(B + h); await p.waitForTimeout(700); await ver(h);
    // Las hojas de abajo (el reloj, los sonidos, el micrófono…): se abre cada una y se mira con la hoja puesta.
    for (let i = 0; i < await p.locator('.ajuste').count() && i < 4; i++) { await p.locator('.ajuste').nth(i).click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(250); if (await p.locator('.hoja').count()) { hojas++; await ver(`${h} (hoja ${i + 1})`); await p.keyboard.press('Escape'); await p.waitForTimeout(150); } }
    // Una edición nueva en cada juego que las tiene, para ver también la pantalla de la edición.
    const nueva = p.locator('[data-nueva], #falta-nueva').first();
    if (await nueva.count() && !/\/(editar|rondas)/.test(h)) { if (await p.locator('#falta-nueva-nombre').count()) await p.fill('#falta-nueva-nombre', 'De prueba'); await nueva.click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(600); const e = await p.evaluate(() => location.hash);
      if (e !== h && !vistas.has(e)) { vistas.add(e); ediciones++; await ver(e); } } }
  const lista = (o) => Object.entries(o).map(([k, v]) => `${k} — ${v.length} veces, p. ej. ${v[0]}`);
  if (process.env.VER) { const fam = {}; for (const h of vistas) { const k = h.split('/').slice(0, 2).join('/'); fam[k] = (fam[k] ?? 0) + 1; } console.log(`\n== ${nombre}: ${vistas.size} pantallas, quedaron sin ver ${cola.length}`, JSON.stringify(fam)); for (const l of [...lista(contraste), ...lista(chica)]) console.log('  ', l); }
  ok(`${nombre}: recorrió las pantallas (${vistas.size})`, vistas.size >= DE_SIEMPRE.length, vistas.size);
  ok(`${nombre}: todo texto con contraste de 4,5 o más (3 el grande)`, Object.keys(contraste).length === 0, lista(contraste));
  ok(`${nombre}: ninguna letra de menos de 11 px`, Object.keys(chica).length === 0, lista(chica));
  ok(`${nombre}: 0 errores`, err.length === 0, err);
  console.log(`${nombre}: ${vistas.size} pantallas (${ediciones} de ediciones nuevas) y ${hojas} hojas`);
  await ctx.close();
}
console.log(`lectura: bien ${bien} · mal ${mal}`); await b.close();
