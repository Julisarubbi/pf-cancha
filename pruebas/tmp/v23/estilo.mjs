// Copiar el estilo de otra edición (PF, 27/12/2026), en los juegos de ediciones (js/falta-estilo.js): el botón aparece si hay
// otra edición de ese juego, la hoja lista solo las de ese juego con su vista chica, y al tocar una trae el marco y los
// colores (y el fondo, si se pide y la otra lo tiene) sin tocar el nombre, los jugadores, sus fotos ni lo propio de un
// jugador. Se deshace. En el celular, el iPad (parado y acostado) y la compu, con 0 errores.
// PU=<puerto del repo> node pruebas/tmp/v23/estilo.mjs   (FOTOS=<carpeta>: guarda una foto de cada paso)
import * as playwright from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'; const chromium = playwright[process.env.NAVEGADOR ?? 'chromium']; // NAVEGADOR=webkit: con el motor de Safari (en GitHub)
const B = `http://localhost:${process.env.PU ?? '8791'}/index.html`, FOTOS = process.env.FOTOS; let bien = 0, mal = 0;
const ok = (q, c, x = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(x)?.slice(0, 700))); };
const TAM = [['celular', 393, 852, true], ['iPad parado', 820, 1180, true], ['iPad acostado', 1180, 820, true], ['compu', 1440, 900, false]];
const J = (id, nombre, mas = {}) => ({ id, nombre, esc: [{ club: 'Boca', src: 'escudos-pf/Argentina/BOCA JUNIORS.webp' }, { club: 'River', src: 'escudos-pf/Argentina/RIVER.webp' }], falta: 1, ...mas });
const EDICIONES = [
  { id: 'eboca', nombre: 'Boca', tonos: { marco: '#003A70', placa: '#FDB913', sombra: '#000000', marco2: '#FDB913', placaLetra: '#003A70' }, marco: { forma: 'bastones', tres: false, cantidad: 9 }, opacidad: 35, encuadre: { zoom: 1.4, x: 0.1, y: -0.2 }, jugadores: [J('j1', 'Riquelme')] },
  { id: 'eriver', nombre: 'River', tonos: { marco: '#FFFFFF', placa: '#E3051B', sombra: '#111111' }, marco: { forma: 'bandera', tres: false }, jugadores: [J('j1', 'Francescoli')] },
  { id: 'enueva', nombre: 'La nueva', jugadores: [J('j1', 'Palermo'), J('j2', 'Con lo suyo', { estilo: { tonos: { marco: '#00AA55', placa: '#00AA55', sombra: '#FFFFFF' }, marco: { forma: 'liso', tres: false } } })] },
  { id: 'econfondo', nombre: 'Ya con fondo', tonos: { marco: '#7A1FA2', placa: '#7A1FA2', sombra: '#FFFFFF' }, opacidad: 80, jugadores: [J('j1', 'Uno')] },
  { id: 'equien', juego: 'quien', nombre: 'De otro juego', tonos: { marco: '#FF00FF', placa: '#FF00FF', sombra: '#000000' }, jugadores: [] },
  { id: 'ejun1', juego: 'juntos', nombre: 'Juntos uno', alAcertar: 'todas', tonos: { marco: '#75AADB', placa: '#102A43', sombra: '#FFFFFF', borde: '#F0B429', bordeSi: '#27AB83', acerto: '#27AB83', acertoLetra: '#FFFFFF' }, jugadores: [] },
  { id: 'ejun2', juego: 'juntos', nombre: 'Juntos dos', jugadores: [] }
];
const color = (c, w = 320, h = 180) => `(() => { const l = document.createElement('canvas'); l.width = ${w}; l.height = ${h}; const x = l.getContext('2d'); x.fillStyle = '${c}'; x.fillRect(0, 0, ${w}, ${h}); x.fillStyle = '#fff'; x.fillRect(20, 20, 60, 40); return l.toDataURL('image/jpeg', 0.8); })()`;
const b = await chromium.launch();
for (const [nombre, W, H, dedo] of TAM) {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: dedo, isMobile: dedo && W < 700, serviceWorkers: 'block' }), p = await ctx.newPage(); const err = [];
  p.on('console', (m) => m.type() === 'error' && err.push(m.text())); p.on('pageerror', (e) => err.push(String(e)));
  const q = (t) => `${nombre}: ${t}`, foto = async (n) => FOTOS && p.screenshot({ path: `${FOTOS}/${nombre.replace(/ /g, '-')}-${n}.png` });
  await p.goto(B); await p.waitForTimeout(400);
  await p.evaluate(async ([E, fondo, acerto, bandera, cara, morado]) => {
    localStorage.setItem('pfc:falta:ediciones', JSON.stringify(E));
    const R = await import('/js/rondas.js'), f = (k, c) => R.guardarFoto(k, eval(c), { fecha: 1 });
    await f('falta:eboca:fondo', fondo); await f('falta:eboca:fondo-acerto', acerto); await f('falta:eriver:bandera', bandera);
    await f('falta:enueva:foto:j1', cara); await f('falta:econfondo:fondo', morado);
  }, [EDICIONES, color('#1B4F9C'), color('#F2C200'), color('#C8102E', 300, 200), color('#444444', 200, 200), color('#5B2A86')]);
  const leer = (id) => p.evaluate((i) => JSON.parse(localStorage.getItem('pfc:falta:ediciones')).find((e) => e.id === i), id);
  const fotos = (id) => p.evaluate(async (i) => { const R = await import('/js/rondas.js'); const L = await R.fotosQueEmpiezan(`falta:${i}:`); const h = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(t)))].slice(0, 6).map((x) => x.toString(16).padStart(2, '0')).join(''); const o = {}; for (const f of L) o[f.clave.split(':').slice(2).join(':')] = await h(f.foto); return o; }, id);
  const abrir = async (ruta) => { await p.goto(B + '#/x'); await p.goto(B + ruta); await p.waitForSelector('#falta-nombre'); await p.waitForTimeout(300); };
  const hoja = async () => { await p.locator('[data-copiar-estilo]').click(); await p.waitForSelector('.hoja-estilo'); await p.waitForTimeout(500); };
  const deBoca = await leer('eboca'), fotosBoca = await fotos('eboca'), fotosRiver = await fotos('eriver');

  // ----- 1. La edición nueva: el botón, la hoja y lo que lista -----
  await abrir('#/falta/enueva');
  ok(q('el botón está en «El marco y los colores»'), (await p.locator('.cat-bloque:has(#falta-marco-vista) [data-copiar-estilo]').count()) === 1);
  const antes = await leer('enueva'), fotosAntes = await fotos('enueva');
  await foto('1-edicion'); await hoja(); await foto('2-hoja');
  const H1 = await p.evaluate(() => { const h = document.querySelector('.hoja-estilo'), r = h.getBoundingClientRect(), L = [...h.querySelectorAll('[data-estilo-de]')];
    return { ids: L.map((x) => x.dataset.estiloDe), nombres: L.map((x) => x.querySelector('b').textContent), detalles: L.map((x) => x.querySelector('small')?.textContent), tildado: document.getElementById('estilo-con-fondo')?.checked,
      entra: r.left >= 0 && r.right <= innerWidth + 0.5 && r.top >= 0 && r.bottom <= innerHeight + 0.5, ancho: Math.round(r.width), altos: L.map((x) => Math.round(x.getBoundingClientRect().height)), tonos: L.map((x) => x.querySelectorAll('.estilo-tonos i').length),
      pintadas: L.map((x) => { const c = x.querySelector('canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const s = new Set(); for (let i = 0; i < d.length; i += 4 * 97) s.add(`${d[i] >> 4},${d[i + 1] >> 4},${d[i + 2] >> 4}`); return s.size; }),
      desborda: L.some((x) => x.scrollWidth > x.clientWidth + 1), nota: h.querySelector('.estilo-nota').textContent }; });
  ok(q('lista las otras ediciones de este juego, y ninguna de otro'), JSON.stringify(H1.ids) === JSON.stringify(['eboca', 'eriver', 'econfondo']), H1.ids);
  ok(q('cada una con su forma y si tiene fondo'), JSON.stringify(H1.detalles) === JSON.stringify(['Bastones · con fondo', 'Bandera · sin fondo', 'Liso · con fondo']), H1.detalles);
  ok(q('cada una con su vista chica pintada y sus colores'), H1.pintadas.every((n) => n >= 2) && H1.tonos.every((n) => n >= 2), [H1.pintadas, H1.tonos]);
  ok(q('la hoja entra en la pantalla y nada se sale'), H1.entra && !H1.desborda && H1.altos.every((a) => a >= 60), H1);
  ok(q('sin fondo propio, «Traer también el fondo» viene tildado'), H1.tildado === true);
  ok(q('dice qué no cambia'), /El nombre, los jugadores y sus fotos no cambian/.test(H1.nota), H1.nota);

  // ----- 2. Copiar el de Boca, con el fondo -----
  const y0 = await p.evaluate(() => Math.round(document.querySelector('[data-copiar-estilo]').getBoundingClientRect().top));
  await p.locator('[data-estilo-de="eboca"]').click(); await p.waitForSelector('.aviso-borrado'); await p.waitForTimeout(400); await foto('3-copiado');
  const y1 = await p.evaluate(() => Math.round(document.querySelector('[data-copiar-estilo]').getBoundingClientRect().top));
  ok(q('el bloque queda en el mismo lugar de la pantalla, aunque llegue el fondo arriba'), Math.abs(y1 - y0) <= 2, [y0, y1]);
  let ed = await leer('enueva'), fo = await fotos('enueva');
  ok(q('trae el marco y los colores'), JSON.stringify(ed.tonos) === JSON.stringify(deBoca.tonos) && JSON.stringify(ed.marco) === JSON.stringify(deBoca.marco), [ed.tonos, ed.marco]);
  ok(q('trae el fondo, el de cuando acierta, cuánto se aclara y el encuadre'), fo.fondo === fotosBoca.fondo && fo['fondo-acerto'] === fotosBoca['fondo-acerto'] && ed.opacidad === 35 && JSON.stringify(ed.encuadre) === JSON.stringify(deBoca.encuadre), [fo, ed.opacidad, ed.encuadre]);
  ok(q('el nombre, los jugadores, sus fotos y lo propio de un jugador no cambian'), ed.nombre === 'La nueva' && JSON.stringify(ed.jugadores) === JSON.stringify(antes.jugadores) && fo['foto:j1'] === fotosAntes['foto:j1'], ed.jugadores);
  ok(q('la otra edición queda como estaba'), JSON.stringify(await leer('eboca')) === JSON.stringify(deBoca) && JSON.stringify(await fotos('eboca')) === JSON.stringify(fotosBoca));
  const V = await p.evaluate(() => ({ aviso: document.querySelector('.aviso-borrado span')?.textContent, forma: document.querySelector('.falta-formas .chip.activo')?.textContent, marco: document.querySelector('input[data-lugar="marco"]')?.value, hoja: !!document.querySelector('.hoja-fondo'), fondo: !!document.querySelector('[data-sacar-fondo]') }));
  ok(q('la pantalla lo muestra: la forma, el color, el fondo y el aviso'), V.aviso === 'Estilo copiado de «Boca»' && V.forma === 'Bastones' && V.marco === '#003a70' && !V.hoja && V.fondo, V);
  // ----- 3. Deshacer -----
  await p.locator('.aviso-borrado button').click(); await p.waitForTimeout(500);
  ed = await leer('enueva'); fo = await fotos('enueva');
  ok(q('Deshacer la deja como estaba, con sus fotos'), JSON.stringify(ed) === JSON.stringify(antes) && JSON.stringify(fo) === JSON.stringify(fotosAntes), [ed, fo]);
  ok(q('y la pantalla vuelve a los colores de siempre'), (await p.evaluate(() => [document.querySelector('.falta-formas .chip.activo')?.textContent, !!document.querySelector('[data-sacar-fondo]')])).join() === 'Liso,false');

  // ----- 4. Sin el fondo: solo el marco y los colores; y la bandera subida viaja con el marco -----
  await hoja(); await p.locator('.estilo-fondo').click(); ok(q('se destilda'), (await p.locator('#estilo-con-fondo').isChecked()) === false);
  await p.locator('[data-estilo-de="eboca"]').click(); await p.waitForSelector('.aviso-borrado'); await p.waitForTimeout(300);
  ed = await leer('enueva'); fo = await fotos('enueva');
  ok(q('destildado, trae los colores y no el fondo'), JSON.stringify(ed.tonos) === JSON.stringify(deBoca.tonos) && !('fondo' in fo) && ed.opacidad === undefined && ed.encuadre === undefined, [fo, ed.opacidad]);
  await hoja(); await p.locator('[data-estilo-de="eriver"]').click(); await p.waitForFunction(() => document.querySelector('.aviso-borrado span')?.textContent.includes('River')); await p.waitForTimeout(300);
  ed = await leer('enueva'); fo = await fotos('enueva');
  ok(q('de una con bandera subida, trae la bandera'), ed.marco.forma === 'bandera' && fo.bandera === fotosRiver.bandera && ed.tonos.placa === '#E3051B', [ed.marco, fo]);
  await hoja(); await p.locator('[data-estilo-de="eboca"]').click(); await p.waitForFunction(() => document.querySelector('.aviso-borrado span')?.textContent.includes('Boca')); await p.waitForTimeout(300);
  fo = await fotos('enueva'); ok(q('y al copiar otra sin bandera, la bandera subida se va con el marco'), !('bandera' in fo), fo);

  // ----- 5. Una edición que ya tiene fondo: viene destildado; y de una sin fondo, el fondo propio queda -----
  await abrir('#/falta/econfondo'); const fotosCon = await fotos('econfondo'); await hoja();
  ok(q('con fondo propio, «Traer también el fondo» viene destildado'), (await p.locator('#estilo-con-fondo').isChecked()) === false);
  await p.locator('.estilo-fondo').click(); await p.locator('[data-estilo-de="eriver"]').click(); await p.waitForSelector('.aviso-borrado'); await p.waitForTimeout(300);
  ed = await leer('econfondo'); fo = await fotos('econfondo');
  ok(q('tildado y la otra sin fondo: queda el fondo de esta, con su aclarado'), fo.fondo === fotosCon.fondo && ed.opacidad === 80 && ed.marco.forma === 'bandera', [fo, ed.opacidad]);

  // ----- 6. Sin otra edición del juego, no hay botón; en el de parejas, solo los colores -----
  await abrir('#/quien/equien'); ok(q('sin otra edición de ese juego, no hay botón'), (await p.locator('[data-copiar-estilo]').count()) === 0);
  await abrir('#/juntos/ejun2'); await hoja(); await foto('4-parejas');
  const H2 = await p.evaluate(() => ({ ids: [...document.querySelectorAll('[data-estilo-de]')].map((x) => x.dataset.estiloDe), fondo: !!document.querySelector('.estilo-fondo'), vistas: document.querySelectorAll('.hoja-estilo canvas').length, nota: document.querySelector('.estilo-nota').textContent, tonos: document.querySelectorAll('.estilo-tonos i').length }));
  ok(q('parejas: lista las de ese juego, sin fondo ni marco, con sus colores'), JSON.stringify(H2.ids) === JSON.stringify(['ejun1']) && !H2.fondo && H2.vistas === 0 && H2.tonos >= 3 && /Trae los colores.*las parejas/.test(H2.nota), H2);
  await p.locator('[data-estilo-de="ejun1"]').click(); await p.waitForSelector('.aviso-borrado'); await p.waitForTimeout(300);
  ed = await leer('ejun2'); const j1 = await leer('ejun1');
  ok(q('parejas: trae los colores y los de al acertar'), JSON.stringify(ed.tonos) === JSON.stringify(j1.tonos) && ed.alAcertar === 'todas', ed);
  await p.locator('.aviso-borrado button').click(); await p.waitForTimeout(400); ed = await leer('ejun2');
  ok(q('parejas: Deshacer vuelve a los de siempre'), ed.tonos === undefined && ed.alAcertar === 'club', ed);
  ok(q('0 errores'), err.length === 0, err);
  await ctx.close();
}
console.log(`estilo: bien ${bien} · mal ${mal}`); await b.close();
