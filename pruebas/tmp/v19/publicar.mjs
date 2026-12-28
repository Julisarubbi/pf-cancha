// «Para publicar», en la pantalla de cortes: la portada del video y el texto (js/camara-portada.js; PF, 26/12/2026).
// En la compu (1440 y 1152), el celular (393), el iPad acostado (1180) y parado (820). PU=<puerto> node /tmp/v19/publicar.mjs
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'; import { readFileSync, mkdirSync } from 'node:fs';
const src = readFileSync('/tmp/cam/antes.mjs', 'utf8'), N = eval(src.match(/const N = (\[\[.*?\)\]\));/s)[1]), sem = src.match(/await p\.evaluate\((async \(\[N, voz\]\) => \{.*?\}), \[N,/s)[1].replace("location.hash = '#/rondas/ideal-1/camara';", '');
const PU = process.env.PU ?? '8791', B = `http://localhost:${PU}/index.html`; let bien = 0, mal = 0; const ok = (q, c, x = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(x)?.slice(0, 500))); };
mkdirSync('/tmp/v19/s', { recursive: true });
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
// El tamaño de un JPG, de su encabezado.
const medidaJpg = (d) => { for (let i = 2; i < d.length - 9;) { if (d[i] !== 0xff) return null; const m = d[i + 1], n = d.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xc3) return [d.readUInt16BE(i + 7), d.readUInt16BE(i + 5)]; i += 2 + n; } return null; };
for (const [w, h, dedo, armar] of [[1440, 700, 0, 0], [1152, 560, 0, 1], [393, 759, 1, 0], [1180, 820, 1, 0], [820, 1180, 1, 0]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, ...(dedo ? { isMobile: w < 700, hasTouch: true, deviceScaleFactor: 2 } : {}), serviceWorkers: 'block', acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] }), p = await ctx.newPage(), q = (x) => `${w}: ${x}`;
  p.on('pageerror', (e) => ok(q('error'), false, e.stack)); p.on('console', (m) => m.type() === 'error' && ok(q('consola'), false, `${m.text()} · ${String(m.location()?.url ?? '').slice(0, 90)} · en ${p.url().split('#')[1] ?? ''}`));
  const espera = (ms) => p.waitForTimeout(ms), toca = (sel) => (dedo ? p.locator(sel).first().tap() : p.locator(sel).first().click());
  const abrirRonda = async () => { await p.goto(B + '#/rondas/ideal-1/camara'); await p.waitForSelector('#cam-archivo', { state: 'attached' }); await p.setInputFiles('#cam-archivo', '/tmp/cam/demo.mp4'); await p.waitForFunction(() => document.querySelector('.cam-estado')?.classList.contains('bien'), null, { timeout: 60000 }); await espera(700); };
  const leer = () => p.evaluate(async () => { const r = await (await import('/js/rondas.js')).leerRonda('ideal-1'); return { pub: r.camara?.publicar ?? null, tramos: JSON.stringify(r.camara?.tramos ?? null), frase: r.camara?.subtitulos?.frase ?? null }; });
  const clave = () => p.evaluate(() => JSON.parse(localStorage.getItem('pfc:camara:publicar') ?? 'null'));
  const abrir = async () => { if (await p.locator('#cam-arriba-publicar').isVisible()) await toca('#cam-arriba-publicar'); else { if (!(await p.locator('.cam-para-publicar [data-cam="publicar"]').isVisible())) { await toca('[data-ir="mas"]'); await espera(250); } await p.locator('.cam-para-publicar [data-cam="publicar"]').scrollIntoViewIfNeeded(); await toca('.cam-para-publicar [data-cam="publicar"]'); } await p.waitForFunction(() => document.getElementById('pub-lienzo')?.dataset.hecho === '1', null, { timeout: 30000 }); await espera(450); };
  // La portada, achicada a 54 × 96 en grises; y cuánto blanco hay en una franja (el título).
  const chica = () => p.evaluate(() => { const c = Object.assign(document.createElement('canvas'), { width: 54, height: 96 }), x = c.getContext('2d'); x.drawImage(document.getElementById('pub-lienzo'), 0, 0, 54, 96); const d = x.getImageData(0, 0, 54, 96).data, g = []; for (let i = 0; i < d.length; i += 4) g.push((d[i] + d[i + 1] + d[i + 2]) / 3); return g; });
  const blancoEn = (y0, y1) => p.evaluate(([y0, y1]) => { const c = document.getElementById('pub-lienzo'), d = c.getContext('2d').getImageData(0, Math.round(y0 * 1920), 1080, Math.round((y1 - y0) * 1920)).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 250 && d[i + 1] > 250 && d[i + 2] > 250) n++; return n; }, [y0, y1]);
  // Hace algo que pide otro cuadro y espera a que ese cuadro esté dibujado.
  const conCuadro = async (hacer) => { const n = await p.getAttribute('#pub-lienzo', 'data-cuadro'); await hacer(); await p.waitForFunction((n) => document.getElementById('pub-lienzo')?.dataset.cuadro !== n && document.getElementById('pub-lienzo')?.dataset.hecho === '1', n, { timeout: 20000 }); await espera(200); };
  const dif = (a, c) => a.reduce((s, x, i) => s + Math.abs(x - c[i]), 0) / a.length;
  const reloj = () => p.evaluate(() => document.getElementById('cam-reloj')?.textContent ?? ''), donde = () => p.evaluate(async () => (await import('/js/camara-base.js')).s.t);

  await p.goto(B); await p.evaluate(`(${sem})(${JSON.stringify([N, readFileSync('/tmp/cam/demo.s16').toString('base64')])})`); await abrirRonda();
  // ----- Se abre: una ronda de antes, sin nada guardado de esto -----
  ok(q('la ronda no traía nada'), (await leer()).pub === null);
  ok(q('el botón está a la vista'), dedo && w < 960 ? true : await p.locator('#cam-arriba-publicar').isVisible());
  await abrir();
  ok(q('la hoja está'), await p.locator('.pub-hoja').isVisible());
  const M = await p.evaluate(() => { const c = document.getElementById('pub-lienzo'), r = document.getElementById('pub-marco').getBoundingClientRect(), hj = document.querySelector('.pub-hoja').getBoundingClientRect(); return { w: c.width, h: c.height, prop: r.width / r.height, ancho: document.documentElement.scrollWidth <= innerWidth, hoja: [hj.left, hj.right, hj.top, hj.bottom], vw: innerWidth, vh: innerHeight, marco: [r.left, r.right, r.width, r.height], hojaScroll: document.querySelector('.pub-cuerpo').scrollWidth <= document.querySelector('.pub-cuerpo').clientWidth + 1 }; });
  ok(q('la portada es de 1080 × 1920'), M.w === 1080 && M.h === 1920, M);
  ok(q('se ve en 9:16'), Math.abs(M.prop - 9 / 16) < 0.01, M);
  ok(q('nada se sale de ancho'), M.ancho && M.hojaScroll && M.hoja[0] >= 0 && M.hoja[1] <= M.vw + 0.5 && M.marco[0] >= M.hoja[0] && M.marco[1] <= M.hoja[1], M);
  ok(q('la portada tiene un tamaño que se ve'), M.marco[3] >= 180, M);
  const G0 = await chica(), prom = G0.reduce((a, x) => a + x, 0) / G0.length, varia = G0.reduce((a, x) => a + (x - prom) ** 2, 0) / G0.length;
  ok(q('el cuadro no es negro ni liso'), prom > 25 && varia > 200, [prom, varia]);
  ok(q('sin título: la portada es el cuadro solo, y el título está plegado'), (await p.inputValue('#pub-titulo')) === '' && !(await p.locator('#pub-titulo').isVisible()) && (await p.locator('#pub-con-titulo summary').isVisible()), await blancoEn(0.1, 0.34));
  // Es el mismo cuadro que se ve atrás: la cámara, la gráfica y el logo (lo que arma el video), sin nada más
  const mismo = await p.evaluate(async () => { const P = await import('/js/camara-portada.js'); const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1920 }); await P.dibujarCuadro(c.getContext('2d', { alpha: false })); const a = c.getContext('2d').getImageData(0, 0, 1080, 1920).data, d = document.getElementById('pub-lienzo').getContext('2d').getImageData(0, 0, 1080, 1920).data; let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - d[i]) + Math.abs(a[i + 1] - d[i + 1]) + Math.abs(a[i + 2] - d[i + 2]) > 6) n++; return n; });
  ok(q('lo que se ve en la hoja es el cuadro, sin título ni guía dibujados'), mismo === 0, mismo);
  ok(q('la guía del perfil, prendida de entrada'), await p.locator('#pub-guia').isVisible() && (await p.getAttribute('[data-pub="guia"]', 'aria-pressed')) === 'true');
  const guia = await p.evaluate(() => { const r = document.getElementById('pub-marco').getBoundingClientRect(), [a, c] = [...document.querySelectorAll('#pub-guia i')].map((x) => x.getBoundingClientRect()); return [(a.bottom - r.top) / r.height, (c.top - r.top) / r.height]; });
  ok(q('la guía deja el medio en 3:4 (240 de 1920 de cada lado)'), Math.abs(guia[0] - 0.125) < 0.006 && Math.abs(guia[1] - 0.875) < 0.006, guia);
  ok(q('sin subtítulos en el video, no se pregunta por ellos'), (await p.locator('#pub-subs').count()) === 0);
  // ----- Ir de un toque -----
  const Mo = await p.evaluate(async () => (await import('/js/camara-portada.js')).momentos()), cursorDe = () => p.evaluate(async () => (await import('/js/camara-base.js')).cursor());
  ok(q('los tres momentos están, en orden'), Mo.comienzo < Mo.primera && Mo.primera < Mo.ultima && (await p.locator('.pub-ir .chip').count()) === 3, Mo);
  for (const k of ['ultima', 'comienzo', 'primera']) { const antes = await chica(); await p.locator(`[data-pub="ir:${k}"]`).scrollIntoViewIfNeeded(); await conCuadro(() => toca(`[data-pub="ir:${k}"]`)); ok(q(`ir a «${k}» lleva el cursor ahí y cambia el cuadro`), Math.abs((await cursorDe()) - Mo[k]) < 0.04 && dif(antes, await chica()) > 0.05, [await cursorDe(), Mo[k]]); }
  await p.locator('#pub-con-titulo summary').scrollIntoViewIfNeeded(); await toca('#pub-con-titulo summary'); await espera(250);
  ok(q('el título se despliega'), await p.locator('#pub-titulo').isVisible());
  // ----- El título -----
  const antesTitulo = await blancoEn(0.1, 0.34);
  await p.evaluate(() => { const c = document.getElementById('pub-lienzo'); window.__antes = c.getContext('2d').getImageData(0, 0, 1080, 1920).data.slice(); });
  await p.fill('#pub-titulo', '¿Quién es el mejor 9 de la historia de Boca?'); await espera(500);
  const conTitulo = await blancoEn(0.1, 0.34);
  ok(q('el título se dibuja'), conTitulo > antesTitulo + 8000, [antesTitulo, conTitulo]);
  // Lo que cambió al poner el título (la letra, su trazo y su sombra): de qué columna a cuál.
  const lados = await p.evaluate(() => { const c = document.getElementById('pub-lienzo'), d = c.getContext('2d').getImageData(0, 0, 1080, 1920).data, a = window.__antes; let min = 1080, max = 0; for (let y = 0; y < 1920; y++) for (let x = 0; x < 1080; x++) { const i = 4 * (y * 1080 + x); if (Math.abs(d[i] - a[i]) + Math.abs(d[i + 1] - a[i + 1]) + Math.abs(d[i + 2] - a[i + 2]) > 24) { if (x < min) min = x; if (x > max) max = x; } } window.__antes = null; return [min, max]; });
  await p.screenshot({ path: `/tmp/v19/s/p-${w}-titulo.png` });
  await espera(900); let L = await leer();
  ok(q('el título queda en la ronda'), L.pub?.portada?.titulo === '¿Quién es el mejor 9 de la historia de Boca?', L.pub);
  // Tamaño y altura
  await p.locator('[data-pub-barra="tam"]').fill('22'); await espera(300); ok(q('el tamaño se lee'), (await p.textContent('#pub-tam-dato')) === '22');
  const grande = await blancoEn(0.05, 0.5); await p.locator('[data-pub-barra="tam"]').fill('9'); await espera(300); const chico = await blancoEn(0.05, 0.5);
  ok(q('más grande, más letra'), grande > chico * 1.8, [grande, chico]);
  await p.locator('[data-pub-barra="tam"]').fill('15'); await p.locator('[data-pub-barra="y"]').fill('60'); await espera(400);
  ok(q('la altura lo baja'), (await blancoEn(0.5, 0.7)) > 8000 && (await blancoEn(0.1, 0.34)) < antesTitulo + 3000, [await blancoEn(0.5, 0.7), await blancoEn(0.1, 0.34)]);
  // Arrastrarlo en la portada
  await p.locator('#pub-marco').scrollIntoViewIfNeeded(); const r = await p.locator('#pub-marco').boundingBox(), x0 = r.x + r.width / 2, y0 = r.y + r.height * 0.6, dy = -Math.round(r.height * 0.25);
  if (dedo) { const cdp = await ctx.newCDPSession(p), pt = (y) => [{ x: x0, y, id: 1 }]; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(y0) }); for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(y0 + (dy * i) / 6) }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
  else { await p.mouse.move(x0, y0); await p.mouse.down(); for (let i = 1; i <= 6; i++) await p.mouse.move(x0, y0 + (dy * i) / 6); await p.mouse.up(); }
  await espera(900); L = await leer();
  ok(q('arrastrado en la portada, sube'), Math.abs((L.pub?.portada?.y ?? 9) - 0.35) < 0.03, L.pub?.portada);
  ok(q('la barra de altura lo sigue'), Math.abs(Number(await p.inputValue('[data-pub-barra="y"]')) - 35) <= 3);
  ok(q('el tamaño y la altura quedan en la ronda y para la próxima'), L.pub.portada.tam === 15 && (await clave())?.tam === 15 && Math.abs((await clave()).y - L.pub.portada.y) < 0.001, [L.pub, await clave()]);
  // ----- La guía -----
  await toca('[data-pub="guia"]'); await espera(250);
  ok(q('la guía se apaga, y queda así'), !(await p.locator('#pub-guia').isVisible()) && (await clave()).guia === false && (await p.getAttribute('[data-pub="guia"]', 'aria-pressed')) === 'false');
  const sinGuia = await chica(); await toca('[data-pub="guia"]'); await espera(250);
  ok(q('la guía no está dibujada en la portada'), dif(sinGuia, await chica()) === 0 && (await clave()).guia === true);
  // ----- Otro cuadro -----
  const r0 = await reloj(), c0 = await chica(); await conCuadro(() => toca('[data-pub="paso:1"]'));
  const r1 = await reloj(), c1 = await chica(), d1 = await donde();
  ok(q('+1 s mueve el cursor de atrás un segundo'), r0 !== r1, [r0, r1]);
  ok(q('y la portada es otro cuadro'), dif(c0, c1) > 0.05 && (await p.getAttribute('#pub-lienzo', 'data-hecho')) === '1', dif(c0, c1));
  await conCuadro(() => toca('[data-pub="paso:-c"]')); const d2 = await donde(); ok(q('−1 cuadro va un cuadro para atrás (el video es de 30)'), Math.abs(d1 - d2 - 1 / 30) < 0.004, [d1, d2]);
  // ----- Bajarla -----
  ok(q('el botón de bajar, listo'), await p.locator('[data-pub="bajar"]').isEnabled());
  await p.locator('[data-pub="bajar"]').scrollIntoViewIfNeeded(); const [baja] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), toca('[data-pub="bajar"]')]);
  const ruta = `/tmp/v19/s/${w}-${baja.suggestedFilename()}`; await baja.saveAs(ruta); const jpg = readFileSync(ruta);
  ok(q('baja un JPG con nombre de portada'), /^portada-.+\.jpg$/.test(baja.suggestedFilename()) && jpg[0] === 0xff && jpg[1] === 0xd8, baja.suggestedFilename());
  ok(q('de 1080 × 1920'), medidaJpg(jpg)?.join('x') === '1080x1920', medidaJpg(jpg));
  ok(q('pesa lo de una foto'), jpg.length > 60000 && jpg.length < 4e6, jpg.length);
  // ----- El texto -----
  ok(q('el texto arranca con lo de siempre (esta ronda no es de ningún equipo)'), (await p.textContent('#pub-queda')) === '11 ideal\n\n¿Vos qué hubieras dicho? Te leo en los comentarios.\n\n#futbolargentino' && (await p.inputValue('#pub-equipo')) === '', await p.textContent('#pub-queda'));
  // Los hashtags, por equipo (PF, 26/12/2026)
  const BOCA = '#bocajuniors #labombonera #futbolargentino #bocademivida #leandroparedes', chips = () => p.evaluate(() => [...document.querySelectorAll('#pub-equipos .chip')].map((x) => x.textContent + (x.classList.contains('activo') ? '*' : '')).join('|'));
  ok(q('Boca ya viene con los suyos'), (await chips()) === 'Boca', await chips());
  await p.locator('[data-pub-equipo="Boca"]').scrollIntoViewIfNeeded(); await toca('[data-pub-equipo="Boca"]'); await espera(300);
  ok(q('al elegir Boca van los hashtags de Boca'), (await p.inputValue('[data-pub-texto="hashtags"]')) === BOCA && (await p.textContent('#pub-de-quien')) === 'Hashtags de Boca' && (await p.inputValue('#pub-equipo')) === 'Boca' && (await chips()) === 'Boca*' && (await p.textContent('#pub-queda')).endsWith(BOCA), [await p.inputValue('[data-pub-texto="hashtags"]'), await chips()]);
  await p.fill('#pub-equipo', 'River'); await espera(300);
  ok(q('un equipo nuevo arranca con su nombre'), (await p.inputValue('[data-pub-texto="hashtags"]')) === '#river #futbolargentino' && (await p.textContent('#pub-de-quien')) === 'Hashtags de River' && (await chips()) === 'Boca', [await p.inputValue('[data-pub-texto="hashtags"]'), await chips()]);
  await p.fill('[data-pub-texto="hashtags"]', '#riverplate #elmonumental #futbolargentino'); await espera(300);
  ok(q('lo que se le escribe queda para ese equipo, y aparece entre los guardados'), (await chips()) === 'Boca|River*' && (await clave()).equipos?.river?.hashtags === '#riverplate #elmonumental #futbolargentino' && !(await clave()).equipos.boca, [await chips(), await clave()]);
  await toca('[data-pub-equipo="Boca"]'); await espera(300); ok(q('volver a Boca trae los de Boca'), (await p.inputValue('[data-pub-texto="hashtags"]')) === BOCA && (await chips()) === 'Boca*|River');
  await p.fill('[data-pub-texto="hashtags"]', BOCA + ' #xeneize'); await espera(300); await toca('[data-pub-equipo="River"]'); await espera(250); await toca('[data-pub-equipo="Boca"]'); await espera(300);
  ok(q('corregir los de Boca también queda'), (await p.inputValue('[data-pub-texto="hashtags"]')) === BOCA + ' #xeneize' && (await clave()).equipos.boca.nombre === 'Boca');
  await p.fill('#pub-equipo', 'boca '); await espera(250); ok(q('escrito de otra forma es el mismo equipo'), (await p.inputValue('[data-pub-texto="hashtags"]')) === BOCA + ' #xeneize' && (await chips()) === 'Boca*|River');
  await p.fill('#pub-equipo', ''); await espera(250); ok(q('sin equipo, los de siempre'), (await p.inputValue('[data-pub-texto="hashtags"]')) === '#futbolargentino' && (await p.textContent('#pub-de-quien')) === 'Hashtags' && (await chips()) === 'Boca|River');
  const E = await p.evaluate(async () => { const { equipoDe } = await import('/js/juegos-ronda.js'); return [equipoDe({ juego: 'svsq', slug: 'azul-y-oro' }), equipoDe({ juego: 'carrera', slug: 'banda-roja' }), equipoDe({ juego: 'top', slug: 'el-canalla', club: { nombre: 'Rosario Central' } }), equipoDe({ juego: 'top', slug: 'uno-propio', club: { nombre: 'Lanús', colores: { principal: '#7b1c2f', secundario: '#ffffff', letra: '#ffffff' } } }), equipoDe({ juego: 'campeones' }), equipoDe({ juego: 'arma', club: 'realmadrid' }), equipoDe({ juego: 'svsq', slug: 'no-esta' })]; });
  ok(q('el equipo sale de la ronda: de la edición o del club'), E.join('|') === 'Boca|River|Central|Lanús|||', E);
  await p.fill('[data-pub-texto="arranca"]', '¿Cuál es tu 11 ideal de la Selección?'); await p.fill('[data-pub-texto="pregunta"]', '¿A quién sacarías? Te leo abajo.'); await p.fill('#pub-equipo', 'Selección'); await espera(200); await p.fill('[data-pub-texto="hashtags"]', '#PuntoFutbol #Seleccion'); await espera(300);
  const esperado = '¿Cuál es tu 11 ideal de la Selección?\n\n¿A quién sacarías? Te leo abajo.\n\n#PuntoFutbol #Seleccion';
  ok(q('«Así queda» junta las tres partes'), (await p.textContent('#pub-queda')) === esperado, await p.textContent('#pub-queda'));
  await p.locator('[data-pub="copiar"]').scrollIntoViewIfNeeded(); await toca('[data-pub="copiar"]'); await espera(400);
  ok(q('copiar lo deja en el portapapeles'), (await p.evaluate(() => navigator.clipboard.readText())) === esperado);
  ok(q('y avisa'), /Copiado/.test(await p.textContent('#pub-nota-texto')));
  await espera(800); L = await leer(); const K = await clave();
  ok(q('el texto queda en la ronda'), L.pub?.texto?.arranca === '¿Cuál es tu 11 ideal de la Selección?' && L.pub.texto.pregunta === '¿A quién sacarías? Te leo abajo.' && L.pub.texto.hashtags === '#PuntoFutbol #Seleccion' && L.pub.texto.equipo === 'Selección', L.pub);
  ok(q('la pregunta, para este juego; los hashtags, para ese equipo'), K.preguntas?.ideal === '¿A quién sacarías? Te leo abajo.' && K.equipos?.seleccion?.hashtags === '#PuntoFutbol #Seleccion' && K.equipos.seleccion.nombre === 'Selección' && K.hashtags === undefined && Object.keys(K.preguntas).length === 1, K);
  await p.fill('[data-pub-texto="pregunta"]', ''); await espera(250); ok(q('sin pregunta, no deja un renglón vacío'), (await p.textContent('#pub-queda')) === '¿Cuál es tu 11 ideal de la Selección?\n\n#PuntoFutbol #Seleccion'); await p.fill('[data-pub-texto="pregunta"]', '¿A quién sacarías? Te leo abajo.'); await espera(250);
  // ----- Los atajos de atrás no van con la hoja abierta -----
  const tramos0 = (await leer()).tramos; await p.locator('#pub-titulo').scrollIntoViewIfNeeded();
  if (!dedo) { await p.locator('#pub-titulo').click(); await p.keyboard.type(' qw'); await p.keyboard.press('Backspace'); await p.locator('.pub-arriba b').click(); await p.keyboard.press('q'); await p.keyboard.press('Backspace'); await p.keyboard.press(' '); await espera(900);
    ok(q('escribir o apretar teclas no corta ni reproduce el video de atrás'), (await leer()).tramos === tramos0 && await p.evaluate(() => document.getElementById('cam-video').paused), (await leer()).tramos);
    await p.fill('#pub-titulo', '¿Quién es el mejor 9 de la historia de Boca?'); await espera(300); }
  // ----- Se cierra y se vuelve a abrir: queda todo -----
  if (dedo) await toca('[data-pub="cerrar"]'); else await p.keyboard.press('Escape'); await espera(300);
  ok(q('se cierra'), (await p.locator('#cam-publicar').count()) === 0 && await p.locator('#cam-video').isVisible());
  await espera(700); const guardado = await leer();
  ok(q('lo demás de la ronda sigue como estaba'), guardado.tramos === tramos0 && guardado.tramos !== 'null');
  await p.goto(B + '#/rondas'); await espera(400); await abrirRonda(); await abrir();
  ok(q('al volver a entrar, el título, ya desplegado'), (await p.inputValue('#pub-titulo')) === '¿Quién es el mejor 9 de la historia de Boca?' && (await blancoEn(0.2, 0.5)) > 8000 && await p.locator('#pub-titulo').isVisible());
  ok(q('el tamaño y la altura'), (await p.inputValue('[data-pub-barra="tam"]')) === '15' && Math.abs(Number(await p.inputValue('[data-pub-barra="y"]')) - 35) <= 3);
  ok(q('y el texto, con su equipo'), (await p.textContent('#pub-queda')) === esperado && (await p.inputValue('#pub-equipo')) === 'Selección' && (await p.evaluate(() => [...document.querySelectorAll('#pub-equipos .chip')].map((x) => x.textContent + (x.classList.contains('activo') ? '*' : '')).join('|'))) === 'Boca|River|Selección*');
  await p.screenshot({ path: `/tmp/v19/s/p-${w}-vuelta.png` });
  ok(q('el título no pasa los costados de la plantilla (46 y 1034 de 1080)'), lados[0] >= 46 && lados[1] <= 1034 && lados[1] - lados[0] > 500, lados);
  // ----- Con el video ya armado: el cuadro sale del terminado, y es el mismo -----
  if (armar) {
    await p.fill('#pub-titulo', ''); await espera(300); await p.keyboard.press('Escape'); await espera(200);
    await p.evaluate(async () => { const B = await import('/js/camara-base.js'); B.irAPista(1); }); await p.waitForFunction(() => { const v = document.getElementById('cam-video'); return !v.seeking && v.readyState >= 2; }); await espera(500);
    await abrir(); const delCorte = await chica(); await p.keyboard.press('Escape'); await espera(200);
    if (!(await p.locator('[data-calidad="1080"]').isVisible())) { await p.locator('[data-ir="mas"]').click(); await espera(200); } await p.locator('[data-calidad="1080"]').click(); await espera(200);
    await p.locator('#cam-arriba-armar').click(); await p.waitForSelector('#cam-hecho', { timeout: 300000 }); await espera(600);
    ok(q('con el video armado, el botón queda en el panel'), await p.locator('.cam-para-publicar [data-cam="publicar"]').isVisible() && !(await p.locator('#cam-arriba-publicar').isVisible()));
    await p.evaluate(() => new Promise((ok) => { const v = document.getElementById('cam-hecho'); v.addEventListener('seeked', ok, { once: true }); v.currentTime = 1; })); await espera(400);
    // Lo que muestra el terminado en ese segundo, para comparar
    const enElVideo = await p.evaluate(() => { const g0 = Object.assign(document.createElement('canvas'), { width: 1080, height: 1920 }), x0 = g0.getContext('2d'); x0.imageSmoothingQuality = 'high'; x0.drawImage(document.getElementById('cam-hecho'), 0, 0, 1080, 1920); const c = Object.assign(document.createElement('canvas'), { width: 54, height: 96 }), x = c.getContext('2d'); x.drawImage(g0, 0, 0, 54, 96); const d = x.getImageData(0, 0, 54, 96).data, g = []; for (let i = 0; i < d.length; i += 4) g.push((d[i] + d[i + 1] + d[i + 2]) / 3); return g; });
    await toca('.cam-para-publicar [data-cam="publicar"]'); await p.waitForFunction(() => document.getElementById('pub-lienzo')?.dataset.hecho === '1', null, { timeout: 30000 }); await espera(700);
    const delTerminado = await chica();
    ok(q('con el video armado, la portada es el cuadro donde está parado el terminado'), dif(enElVideo, delTerminado) < 6 && dif(delCorte, delTerminado) < 1.5, [dif(enElVideo, delTerminado), dif(delCorte, delTerminado)]);
    ok(q('y lo dice'), /terminado/.test(await p.textContent('#pub-nota-cuadro')));
    const t0 = await p.evaluate(() => document.getElementById('cam-hecho').currentTime); await conCuadro(() => toca('[data-pub="paso:1"]')); await espera(400);
    ok(q('+1 s mueve el terminado, y la portada va con él'), Math.abs((await p.evaluate(() => document.getElementById('cam-hecho').currentTime)) - t0 - 1) < 0.05 && dif(delTerminado, await chica()) > 0.05);
    await p.screenshot({ path: `/tmp/v19/s/p-${w}-hecho.png` });
    await p.keyboard.press('Escape'); await espera(200); ok(q('se cierra y el terminado sigue ahí'), await p.locator('#cam-hecho').isVisible());
  }
  // ----- Con la frase del comienzo escrita: el título y el texto arrancan con ella, y la portada puede llevar los subtítulos -----
  if (w === 1440 || w === 393) {
    if (await p.locator('#cam-publicar').count()) { await toca('[data-pub="cerrar"]'); await espera(300); }
    await p.goto(B + '#/rondas'); await espera(300); await p.evaluate(`(${sem})(${JSON.stringify([N, readFileSync('/tmp/cam/demo.s16').toString('base64')])})`); await abrirRonda();
    ok(q('la ronda, de nuevo sin nada'), (await leer()).pub === null);
    await toca('[data-ir="texto"]'); await espera(300); await p.fill('#cam-frase', '¿Se va o se queda de Boca?'); await espera(900); await toca('[data-sub="1"]'); await espera(900);
    if (w < 960) { await toca('[data-ir="mas"]'); await espera(250); }
    await abrir();
    ok(q('con la frase escrita, la portada sigue sin título'), (await p.inputValue('#pub-titulo')) === '' && !(await p.locator('#pub-titulo').isVisible()));
    ok(q('el texto arranca con la frase del comienzo'), (await p.textContent('#pub-queda')).startsWith('¿Se va o se queda de Boca?\n\n'), await p.textContent('#pub-queda'));
    ok(q('nada de eso se guardó sin tocarlo'), (await leer()).pub === null);
    const elegido = () => p.evaluate(() => [...document.querySelectorAll('#pub-subs .chip')].map((x) => x.textContent + (x.getAttribute('aria-checked') === 'true' ? '*' : '')).join('|'));
    ok(q('con subtítulos en el video, se elige: sin o con (de entrada, sin)'), (await elegido()) === 'Sin subtítulos*|Con subtítulos', await elegido());
    const sinSubs = await blancoEn(0.44, 0.54); await p.locator('[data-pub="subs:si"]').scrollIntoViewIfNeeded(); await conCuadro(() => toca('[data-pub="subs:si"]'));
    const conSubs = await blancoEn(0.44, 0.54);
    ok(q('con subtítulos, sale el de ese momento'), conSubs > sinSubs + 3000 && (await elegido()) === 'Sin subtítulos|Con subtítulos*', [sinSubs, conSubs]);
    await espera(700); ok(q('queda en la ronda y para la próxima'), (await leer()).pub?.portada?.subs === true && (await clave()).subs === true, [(await leer()).pub, await clave()]);
    await conCuadro(() => toca('[data-pub="ir:ultima"]'));
    ok(q('donde no hay ninguno, lo avisa'), /no hay ningún subtítulo/.test(await p.textContent('#pub-nota-subs')), await p.textContent('#pub-nota-subs'));
    await conCuadro(() => toca('[data-pub="subs:no"]')); await espera(800);
    ok(q('sin subtítulos, se sacan'), (await p.textContent('#pub-nota-subs')) === '' && (await leer()).pub.portada.subs === false && (await clave()).subs === false, [(await leer()).pub, await clave()]);
    await p.evaluate(async () => { const B = await import('/js/camara-base.js'); B.irAPista(B.marcasEnPista(B.losSubs()[0])[1] + 0.05); }); await conCuadro(() => toca('[data-pub="paso:c"]'));
    const sin2 = await blancoEn(0.44, 0.54); await conCuadro(() => toca('[data-pub="subs:si"]')); const con2 = await blancoEn(0.44, 0.54); await conCuadro(() => toca('[data-pub="subs:no"]'));
    ok(q('en un mismo cuadro: con, hay letra; sin, no'), con2 > sin2 + 3000 && Math.abs((await blancoEn(0.44, 0.54)) - sin2) < 400, [sin2, con2]);
  }
  await ctx.close();
}
// ----- El celular acostado: la pantalla de cortes se usa parada, así que el contenido va girado, y la hoja con él -----
{
  const ctx = await b.newContext({ viewport: { width: 852, height: 393 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: 'block' }), p = await ctx.newPage(), q = (x) => `852 acostado: ${x}`;
  p.on('pageerror', (e) => ok(q('error'), false, e.stack)); p.on('console', (m) => m.type() === 'error' && ok(q('consola'), false, `${m.text()} · ${String(m.location()?.url ?? '').slice(0, 90)} · en ${p.url().split('#')[1] ?? ''}`));
  await p.goto(B); await p.evaluate(`(${sem})(${JSON.stringify([N, readFileSync('/tmp/cam/demo.s16').toString('base64')])})`); await p.goto(B + '#/rondas/ideal-1/camara'); await p.waitForSelector('#cam-archivo', { state: 'attached' }); await p.setInputFiles('#cam-archivo', '/tmp/cam/demo.mp4'); await p.waitForFunction(() => document.querySelector('.cam-estado')?.classList.contains('bien'), null, { timeout: 60000 }); await p.waitForTimeout(700);
  ok(q('el contenido está girado'), await p.evaluate(() => Boolean(document.body.dataset.giro)));
  await p.locator('[data-ir="mas"]').tap(); await p.waitForTimeout(300); await p.locator('.cam-para-publicar [data-cam="publicar"]').scrollIntoViewIfNeeded(); await p.locator('.cam-para-publicar [data-cam="publicar"]').tap();
  await p.waitForFunction(() => document.getElementById('pub-lienzo')?.dataset.hecho === '1', null, { timeout: 30000 }); await p.waitForTimeout(500);
  const R = await p.evaluate(() => { const de = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }; return { hoja: de(document.querySelector('.pub-hoja')), marco: de(document.getElementById('pub-marco')), vw: innerWidth, vh: innerHeight }; });
  ok(q('la hoja tapa la pantalla, sin salirse'), R.hoja[0] >= 0 && R.hoja[1] >= 0 && R.hoja[2] <= R.vw && R.hoja[3] <= R.vh && R.hoja[2] - R.hoja[0] >= R.vw - 2 && R.hoja[3] - R.hoja[1] >= R.vh - 2, R);
  ok(q('la portada entra y se ve (girada: 16:9 en la pantalla)'), R.marco[0] >= 0 && R.marco[2] <= R.vw && R.marco[1] >= 0 && R.marco[3] <= R.vh && R.marco[2] - R.marco[0] >= 300 && Math.abs((R.marco[2] - R.marco[0]) / (R.marco[3] - R.marco[1]) - 16 / 9) < 0.03, R);
  await p.screenshot({ path: '/tmp/v19/s/p-852-acostado.png' });
  await p.locator('[data-pub="cerrar"]').tap(); await p.waitForTimeout(300); ok(q('se cierra'), (await p.locator('#cam-publicar').count()) === 0);
  await ctx.close();
}
console.log(`publicar: bien ${bien} · mal ${mal}`); await b.close();
