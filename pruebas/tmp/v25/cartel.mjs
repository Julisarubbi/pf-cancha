// Los carteles de PF Cancha (js/cartel.js; PF, 28/12/2026), que reemplazan a los grises del navegador: el aviso y la pregunta,
// qué devuelve cada forma de cerrarlos, el botón que dice lo que hace, el foco, el teclado (que no le llegue a la pantalla de
// abajo), de a uno, irse de la pantalla, el celular girado, y que entren en el celular, el iPad y la compu. Y de punta a
// punta: borrar una edición pregunta con el cartel propio y no con el del navegador.
// PU=<puerto> node pruebas/tmp/v25/cartel.mjs   (FOTOS=<carpeta>: guarda fotos)
import * as playwright from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'; const navegador = playwright[process.env.NAVEGADOR ?? 'chromium'];
const B = `http://localhost:${process.env.PU ?? '8791'}/index.html`, FOTOS = process.env.FOTOS; let bien = 0, mal = 0;
const ok = (q, c, x = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(x)?.slice(0, 700))); };
const TAM = [['celular', 393, 852, true], ['celular acostado', 852, 393, true], ['iPad parado', 820, 1180, true], ['iPad acostado', 1180, 820, true], ['compu', 1440, 900, false]];
const b = await navegador.launch();
for (const [nombre, W, H, dedo] of TAM) {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: dedo, isMobile: dedo && Math.min(W, H) < 700, serviceWorkers: 'block' }), p = await ctx.newPage(); const err = [], nativos = [];
  p.on('console', (m) => m.type() === 'error' && err.push(m.text())); p.on('pageerror', (e) => err.push(String(e))); p.on('dialog', (d) => { nativos.push(d.message()); d.dismiss(); });
  const q = (t) => `${nombre}: ${t}`, foto = async (n) => FOTOS && p.screenshot({ path: `${FOTOS}/${nombre.replace(/ /g, '-')}-${n}.png` });
  await p.goto(B + '#/papelera'); await p.waitForSelector('.titulo'); await p.waitForTimeout(300);
  await p.evaluate(async () => { const C = await import('/js/cartel.js'); window.C = C; window.teclas = 0; addEventListener('keydown', () => window.teclas++); });
  const abre = (que, texto, o) => p.evaluate(([que, texto, o]) => { window.r = 'esperando'; window.C[que](texto, o).then((v) => (window.r = v)); }, [que, texto, o]);
  const ve = () => p.evaluate(() => { const f = document.querySelector('.cartel-fondo'); if (!f) return null; const c = f.querySelector('.cartel'), r = c.getBoundingClientRect(), B = [...c.querySelectorAll('button')];
    return { titulo: c.querySelector('.cartel-titulo')?.textContent ?? '', texto: [...c.querySelectorAll('.cartel-texto p')].map((x) => x.textContent), botones: B.map((x) => x.textContent), clases: B.map((x) => x.className), foco: document.activeElement?.dataset.cartel ?? '',
      entra: r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, caja: [Math.round(r.width), Math.round(r.height)], altos: B.map((x) => Math.round(Math.min(x.getBoundingClientRect().height, x.getBoundingClientRect().width))),
      desborda: c.scrollWidth > c.clientWidth + 1, giro: document.body.dataset.giro ?? '', padre: f.parentElement.tagName, rol: c.getAttribute('role') }; });
  const r = () => p.evaluate(() => window.r), espera = () => p.waitForFunction(() => window.r !== 'esperando', null, { timeout: 4000 }).then(() => r(), () => 'esperando');

  // ----- 1. El aviso -----
  await abre('cartelAviso', 'No se pudo guardar: el celular no tiene lugar. Liberá espacio (por ejemplo, borrando rondas que ya tienen video) y probá de nuevo.'); await p.waitForSelector('.cartel'); await p.waitForTimeout(250); await foto('1-aviso');
  let v = await ve();
  ok(q('el aviso: la primera oración de título, lo demás abajo, con mayúscula'), v.titulo === 'No se pudo guardar' && v.texto.length === 1 && v.texto[0].startsWith('El celular no tiene lugar.'), v);
  ok(q('el aviso: un solo botón, «Entendido», con el foco'), JSON.stringify(v.botones) === '["Entendido"]' && v.foco === 'si', v);
  ok(q('el aviso: entra en la pantalla, nada se sale, botón de 44 o más'), v.entra && !v.desborda && v.altos.every((a) => a >= 44) && v.padre === 'BODY' && v.rol === 'alertdialog', v);
  ok(q('el aviso: con el celular acostado gira con la pantalla'), (W === 852 && dedo) === Boolean(v.giro) && (v.giro ? v.caja[0] < v.caja[1] * 3 : true), [v.giro, v.caja]);
  await p.keyboard.press('KeyA'); await p.keyboard.press('Space');
  ok(q('el teclado no le llega a la pantalla de abajo'), (await p.evaluate(() => window.teclas)) === 0 && (await ve()) === null && (await r()) === true, [await p.evaluate(() => window.teclas), await r()]);
  await abre('cartelAviso', 'Primero marcá todos los escalones.'); await p.waitForSelector('.cartel'); v = await ve();
  ok(q('un aviso de una sola oración'), v.titulo === 'Primero marcá todos los escalones.' && v.texto.length === 0, v);
  await p.keyboard.press('Escape'); ok(q('el aviso se cierra con Escape'), (await espera()) === true && (await ve()) === null);
  await abre('cartelAviso', 'No se pudo abrir esa imagen.'); await p.waitForSelector('.cartel'); await p.mouse.click(3, 3); ok(q('y tocando afuera'), (await espera()) === true && (await ve()) === null);

  // ----- 2. La pregunta -----
  const P = '¿Borrar la edición «Boca vs. River»? Va a la papelera con su fondo, sus jugadores y sus fotos: la podés recuperar durante 30 días. Las rondas que ya jugaste quedan.';
  await abre('cartelPregunta', P); await p.waitForSelector('.cartel'); await p.waitForTimeout(250); await foto('2-pregunta'); v = await ve();
  ok(q('la pregunta: de título, sin cortarse en el punto de un nombre'), v.titulo === '¿Borrar la edición «Boca vs. River»?' && v.texto[0].startsWith('Va a la papelera'), v);
  ok(q('el botón dice lo que hace («Borrar»), en rojo, y el foco va a «Cancelar»'), JSON.stringify(v.botones) === '["Cancelar","Borrar"]' && /peligro/.test(v.clases[1]) && v.foco === 'no', v);
  ok(q('la pregunta: entra, nada se sale, botones de 44 o más'), v.entra && !v.desborda && v.altos.every((a) => a >= 44), v);
  await p.locator('[data-cartel="si"]').click(); ok(q('el botón de la acción devuelve true'), (await espera()) === true);
  for (const [como, hace] of [['«Cancelar»', () => p.locator('[data-cartel="no"]').click()], ['Escape', () => p.keyboard.press('Escape')], ['tocar afuera', () => p.mouse.click(3, 3)], ['Enter (el foco está en «Cancelar»)', () => p.keyboard.press('Enter')]]) {
    await abre('cartelPregunta', P); await p.waitForSelector('.cartel'); await hace(); ok(q(`${como} devuelve false`), (await espera()) === false && (await ve()) === null, await r()); }
  await abre('cartelPregunta', P); await p.waitForSelector('.cartel'); await p.keyboard.press('Tab'); const f1 = (await ve()).foco; await p.keyboard.press('Tab'); const f2 = (await ve()).foco; await p.keyboard.press('Shift+Tab'); const f3 = (await ve()).foco;
  ok(q('Tab va de un botón al otro y no sale del cartel'), f1 === 'si' && f2 === 'no' && f3 === 'si', [f1, f2, f3]); await p.keyboard.press('Enter'); ok(q('y Enter en el de la acción devuelve true'), (await espera()) === true);
  await abre('cartelPregunta', '¿Poner esta luz en los 4 de la tanda? Reemplaza la que tenga cada uno.'); await p.waitForSelector('.cartel'); v = await ve();
  ok(q('una pregunta que no borra: «Poner», en verde, con el foco'), v.botones[1] === 'Poner' && !/peligro/.test(v.clases[1]) && v.foco === 'si', v); await p.keyboard.press('Escape'); await espera();
  for (const [t, boton] of [['¿Borrarlo ya? No se puede recuperar.', 'Borrar'], ['¿Sacarle los ajustes de luz a los 3 de la tanda?', 'Sacar'], ['¿Salir? Se pierde lo marcado de este hincha.', 'Salir'], ['¿Vaciar la papelera? Se borran del todo.', 'Vaciar']]) {
    await abre('cartelPregunta', t); await p.waitForSelector('.cartel'); v = await ve(); ok(q(`«${t.slice(0, 14)}…» → «${boton}»`), v.botones[1] === boton, v.botones); await p.keyboard.press('Escape'); await espera(); }
  // ----- 3. Con sus propios botones, y obligatoria -----
  await abre('cartelPregunta', '¿Este es el mismo video? Tenías 3 marcas de «IMG_0938.MOV». Si es el mismo, seguís con esas marcas; si es otro, empezás de cero.', { si: 'Es el mismo', no: 'Es otro', obligatorio: true }); await p.waitForSelector('.cartel'); await p.waitForTimeout(250); await foto('3-obligatoria'); v = await ve();
  ok(q('con sus botones, y el nombre del archivo no corta el título'), JSON.stringify(v.botones) === '["Es otro","Es el mismo"]' && v.titulo === '¿Este es el mismo video?' && /IMG_0938\.MOV/.test(v.texto[0]) && v.entra && !v.desborda, v);
  await p.keyboard.press('Escape'); await p.mouse.click(3, 3); await p.waitForTimeout(200);
  ok(q('obligatoria: ni Escape ni tocar afuera la cierran'), (await r()) === 'esperando' && (await ve()) !== null); await p.locator('[data-cartel="no"]').click(); ok(q('y «Es otro» devuelve false'), (await espera()) === false);
  // ----- 4. De a uno, e irse de la pantalla -----
  await p.evaluate(() => { window.orden = []; window.C.cartelAviso('Uno.').then(() => window.orden.push(1)); window.C.cartelPregunta('¿Borrar dos?').then((x) => window.orden.push(x)); });
  await p.waitForSelector('.cartel'); const n1 = await p.locator('.cartel-fondo').count(), t1 = (await ve()).titulo; await p.locator('[data-cartel="si"]').click(); await p.waitForFunction(() => document.querySelector('.cartel-titulo')?.textContent === '¿Borrar dos?');
  const n2 = await p.locator('.cartel-fondo').count(); await p.locator('[data-cartel="si"]').click(); await p.waitForFunction(() => window.orden.length === 2);
  ok(q('dos seguidos: de a uno, en orden'), n1 === 1 && n2 === 1 && t1 === 'Uno.' && JSON.stringify(await p.evaluate(() => window.orden)) === '[1,true]', [n1, n2, t1]);
  await abre('cartelPregunta', P); await p.waitForSelector('.cartel'); await p.evaluate(() => { location.hash = '#/respaldo'; }); ok(q('si la pantalla cambia, la pregunta se cierra con que no'), (await espera()) === false && (await ve()) === null);

  // ----- 5. De punta a punta: borrar una edición -----
  await p.evaluate(() => localStorage.setItem('pfc:falta:ediciones', JSON.stringify([{ id: 'eprueba', nombre: 'La de prueba', jugadores: [] }])));
  await p.goto(B + '#/x'); await p.goto(B + '#/falta/eprueba'); await p.waitForSelector('#falta-nombre'); await p.waitForTimeout(300);
  await p.locator('[data-borrar-edicion]').click(); await p.waitForSelector('.cartel'); await p.waitForTimeout(250); await foto('4-borrar-edicion'); v = await ve();
  ok(q('borrar una edición pregunta con el cartel de PF Cancha'), v.titulo === '¿Borrar la edición «La de prueba»?' && v.botones[1] === 'Borrar' && v.entra, v);
  await p.locator('[data-cartel="no"]').click(); await p.waitForTimeout(300);
  ok(q('«Cancelar» no borra nada'), (await p.evaluate(() => JSON.parse(localStorage.getItem('pfc:falta:ediciones')).length)) === 1 && /falta\/eprueba/.test(p.url()));
  await p.locator('[data-borrar-edicion]').click(); await p.waitForSelector('.cartel'); await p.locator('[data-cartel="si"]').click(); await p.waitForFunction(() => !/eprueba/.test(location.hash), null, { timeout: 5000 }).catch(() => {});
  ok(q('«Borrar» la manda a la papelera'), (await p.evaluate(() => JSON.parse(localStorage.getItem('pfc:falta:ediciones')).length)) === 0 && !/eprueba/.test(p.url()), p.url());
  ok(q('nunca salió un cartel del navegador'), nativos.length === 0, nativos); ok(q('0 errores'), err.length === 0, err);
  await ctx.close();
}
console.log(`cartel: bien ${bien} · mal ${mal}`); await b.close();
