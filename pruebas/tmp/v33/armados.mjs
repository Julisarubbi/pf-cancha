// El video terminado queda guardado en el aparato hasta que se baja (PF, 31/12/2026: «guardar el video terminado adentro de
// la app»: antes, si se salía sin bajarlo, había que armarlo de nuevo). js/armados.js, js/armados-pantalla.js.
//   1. Al terminar de armar, la pantalla dice que quedó guardado, y está: el mismo archivo, byte por byte.
//   2. «BAJAR EL VIDEO» lo deja anotado como bajado.
//   3. Se recarga la página (como cuando el iPhone la cierra): la ronda abre en «elegir el video» y ahí está «Ya armaste este
//      video», con su botón, sin elegir nada. Baja el mismo archivo.
//   4. «Videos armados» (#/armados): la lista, cuánto ocupa, «Verlo» (se puede mirar), «Borrar» (pregunta).
//   5. Armar de nuevo pisa el anterior (queda uno solo, sin bajar). Cambiarle solo el sonido, también.
//   6. Sin lugar en el aparato: no se guarda, se dice en rojo, y el video recién armado se puede bajar igual.
//   7. Se van solos: los bajados hace más de 7 días y los de rondas que ya no están. Los demás quedan.
//   8. «Rondas guardadas» dice cuánto ocupan, con el enlace; el inicio tiene la entrada.
//   9. En el celular (con el dedo): solo ENVIAR, que abre el menú de compartir con el archivo guardado y lo anota.
//   10. La pantalla entra en el celular, la compu y el iPad, sin correrse de costado. 0 errores.
//   PU=<puerto> node armados.mjs
import * as playwright from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'; import { readFileSync } from 'node:fs'; import { createHash } from 'node:crypto';
const B = `http://localhost:${process.env.PU ?? '8791'}/index.html`;
let bien = 0, mal = 0; const ok = (q, c, x = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(x)?.slice(0, 700))); };
const U = ['UNO', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE'];
const eI = { id: 'e1', nombre: 'De prueba', titulo: '7 ideal', conDT: false, formacion: '2-3-1', equipos: [{ nombre: 'EQUIPO', anio: '', color: '#6CB4EE' }, {}], duelos: U.map((n) => ({ a: { nombre: n }, b: { nombre: '' } })) };
const CARA = 'data:image/jpeg;base64,' + readFileSync('/tmp/cam/cara.jpg').toString('base64');
const b = await playwright.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const dichos = []; let responde = () => true;
const md5 = (x) => createHash('sha256').update(x).digest('hex'); // (la huella de un archivo: se calcula en la página, que el archivo pesa)
const abrir = async (opciones) => {
    const ctx = await b.newContext({ serviceWorkers: 'block', acceptDownloads: true, ...opciones }), p = await ctx.newPage(), err = [];
    // (Acá se arma siempre todo, como antes: armar solo lo que cambió lo prueba pruebas/tmp/v34/tramos.mjs.)
    await ctx.addInitScript(() => { if (location.protocol.startsWith('http')) import('/js/tramos-video.js').then((T) => T.usarTramos(false)).catch(() => {}); });
    p.on('pageerror', (e) => err.push(String(e).slice(0, 300))); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && err.push('consola: ' + m.text().slice(0, 300)));
    await p.exposeFunction('__cartelDePrueba', (texto) => { dichos.push(texto); return responde(texto) !== false; });
    await p.addInitScript(() => { new MutationObserver(async () => { const c = document.querySelector('.cartel-fondo:not([data-visto])'); if (!c) return; c.dataset.visto = '1';
        const texto = [c.querySelector('.cartel-titulo')?.textContent ?? '', ...[...c.querySelectorAll('.cartel-texto p')].map((x) => x.textContent)].join(' ').trim();
        const si = await window.__cartelDePrueba(texto); (c.querySelector(si ? '[data-cartel="si"]' : '[data-cartel="no"]') ?? c.querySelector('[data-cartel="si"]')).click(); }).observe(document, { childList: true, subtree: true }); });
    await ctx.addInitScript((a) => { if (!localStorage.getItem('pfc:ideal:ediciones')) { localStorage.setItem('pfc:ideal:ediciones', JSON.stringify([a])); localStorage.setItem('pfc:cargar-video:solo-sonido', '0'); localStorage.setItem('pfc:camara:calidad', JSON.stringify('1080')); } }, eI);
    // En el celular, el menú de compartir, de mentira: anota lo que le mandan.
    if (opciones?.hasTouch) await p.addInitScript(() => { window.__enviados = []; navigator.canShare = () => true; navigator.share = async (d) => { window.__enviados.push({ nombre: d.files[0].name, peso: d.files[0].size }); }; });
    await p.goto(B + '#/ideal'); await p.waitForTimeout(400);
    await p.evaluate(async (CARA) => { const R = await import('/js/rondas.js'); for (let k = 0; k < 7; k++) await R.guardarFoto(`ideal:e1:${k}:a`, CARA); }, CARA);
    await p.goto(B + '#/ideal/e1/video'); await p.waitForSelector('#fv-archivo', { state: 'attached' }); await p.setInputFiles('#fv-archivo', '/tmp/cam/camara.mov');
    await p.waitForSelector('#fv-play', { timeout: 60000 }); await p.waitForTimeout(3000);
    for (let i = 0; i < 7; i++) { await p.evaluate((t) => { document.getElementById('fv-video').currentTime = t; }, 2 + i * 2.5); await p.waitForTimeout(400); await p.locator('[data-dijo]').first().click().catch(() => {}); await p.waitForTimeout(250); }
    await p.locator('#fv-cortar').click(); await p.waitForFunction(() => /\/camara$/.test(location.hash), null, { timeout: 60000 });
    await p.waitForSelector('#cam-play', { timeout: 60000 }); await p.waitForTimeout(3000);
    await p.evaluate(async () => { (await import('/js/camara-base.js')).s.calidad = '1080'; });
    return { ctx, p, err };
};
const armar = async (p) => { await p.evaluate(() => document.getElementById('cam-arriba-armar').click()); await p.waitForSelector('.cam-listo', { timeout: 600000 }); await p.waitForFunction(() => !/Guardándolo/.test(document.getElementById('cam-en-la-app')?.textContent ?? 'Guardándolo'), null, { timeout: 60000 }); };
const deNuevo = async (p) => { await p.locator('[data-cam="cambiar"]').click(); await p.waitForTimeout(700); await p.evaluate(async () => { (await import('/js/camara-base.js')).s.calidad = '1080'; }); };
const lista = (p) => p.evaluate(async () => (await import('/js/armados.js')).listaDeArmados());
const HUELLA = "async (a) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await a.arrayBuffer()))].map((x) => x.toString(16).padStart(2, '0')).join('')";
const delHecho = (p) => p.evaluate(`(async () => { const s = (await import('/js/camara-base.js')).s; return (${HUELLA})(s.hecho.archivo); })()`);
const delGuardado = (p, id) => p.evaluate(`(async () => { const a = await (await import('/js/armados.js')).archivoDeArmado(${JSON.stringify(id)}); return a ? { nombre: a.name, tipo: a.type, bytes: a.size, md5: await (${HUELLA})(a) } : null; })()`);
const bajada = async (p, tocar) => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), tocar()]); return { nombre: d.suggestedFilename(), md5: md5(readFileSync(await d.path())) }; };
// Espera a que algo pase, preguntando de a ratos (p.waitForFunction no espera lo que devuelve una función async: sigue enseguida).
const hasta = async (f, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };
const ancho = (p) => p.evaluate(() => ({ pagina: document.documentElement.scrollWidth, ventana: innerWidth }));

// ---------- En la compu ----------
{
    const { ctx, p, err } = await abrir({ viewport: { width: 1280, height: 800 } });
    const id = await p.evaluate(async () => (await import('/js/camara-base.js')).s.id);
    ok('antes de armar no hay nada guardado, ni la caja «Ya armaste este video»', (await lista(p)).length === 0 && (await p.locator('#cam-ya-armado').isHidden()));
    await armar(p);
    // 1.
    const nota = await p.locator('#cam-en-la-app').textContent(), L = await lista(p), g = await delGuardado(p, id), h = await delHecho(p);
    ok('1. al terminar dice que quedó guardado, con el enlace a «Videos armados»', /Quedó guardado acá/.test(nota) && (await p.locator('#cam-en-la-app a[href="#/armados"]').count()) === 1, nota);
    ok('1. quedó uno, de esta ronda, sin bajar, con sus datos', L.length === 1 && L[0].id === id && L[0].bajado === 0 && L[0].peso === g.bytes && /1080 × 1920/.test(L[0].texto) && L[0].titulo && /\.mp4$/.test(L[0].nombre), L);
    ok('1. el guardado es el mismo archivo, byte por byte', g.md5 === h && g.tipo === 'video/mp4', { g: g.md5, h });
    ok('1. con el video armado en pantalla, la caja «Ya armaste este video» no se muestra (ya está el terminado)', await p.locator('#cam-ya-armado').isHidden());
    // 2.
    const b1 = await bajada(p, () => p.locator('[data-cam="bajar"]').click());
    await hasta(async () => (await lista(p))[0]?.bajado > 0);
    ok('2. BAJAR EL VIDEO baja ese archivo y lo deja anotado como bajado', b1.md5 === h && (await lista(p))[0].bajado > 0, [b1, await lista(p)]);
    // 5. Cambiarle solo el sonido: el guardado pasa a ser el nuevo. (La cámara como se grabó y sin efectos: se puede en cualquier navegador.)
    await p.evaluate(async () => { const B = await import('/js/camara-base.js'); B.s.vol.efectos = 0; await B.pantalla.soloElSonido(); });
    await p.waitForFunction(() => !/Guardándolo/.test(document.getElementById('cam-en-la-app')?.textContent ?? 'Guardándolo'), null, { timeout: 60000 });
    const h2 = await delHecho(p), g2 = await delGuardado(p, id), L2 = await lista(p);
    ok('5. cambiarle solo el sonido: el guardado es el nuevo, y vuelve a estar sin bajar', h2 !== h && g2.md5 === h2 && L2.length === 1 && L2[0].bajado === 0, { h, h2, g2: g2.md5, L2 });
    // 3. Se recarga la página.
    await p.reload(); await p.waitForSelector('.cam-antes', { timeout: 30000 }); await p.waitForSelector('#cam-ya-armado:not([hidden])', { timeout: 10000 }).catch(() => {});
    const caja = await p.locator('#cam-ya-armado').innerText().catch(() => '');
    ok('3. al recargar, la ronda abre en «elegir el video» con «Ya armaste este video», su peso y cuándo', /Ya armaste este video/.test(caja) && /MB/.test(caja) && /hoy \d/.test(caja) && /no hace falta armarlo de nuevo/.test(caja) && !/salvo que/.test(caja), caja);
    ok('3. en la compu ofrece BAJAR EL VIDEO', (await p.locator('#cam-ya-armado [data-cam="armado-bajar"]').count()) === 1);
    const b2 = await bajada(p, () => p.locator('[data-cam="armado-bajar"]').click());
    await p.waitForFunction(() => /ya lo bajaste/.test(document.getElementById('cam-ya-armado')?.textContent ?? ''), null, { timeout: 10000 }).catch(() => {});
    ok('3. baja el mismo archivo, sin elegir el video de la cámara, y queda «ya lo bajaste»', b2.md5 === h2 && /ya lo bajaste/.test(await p.locator('#cam-ya-armado').innerText()), [b2, h2]);
    await p.screenshot({ path: '/tmp/v33/elegir-compu.png' });
    // 8.
    await p.goto(B + '#/rondas'); await p.waitForSelector('#espacio:not([hidden])', { timeout: 20000 });
    const parte = await p.locator('.espacio-partes a.armados').innerText().catch(() => '');
    ok('8. «Rondas guardadas» dice cuánto ocupan los videos armados, con el enlace', /1 video armado · [\d,]+ MB/.test(parte) && (await p.locator('.espacio-partes a.armados').getAttribute('href')) === '#/armados', parte);
    const partes = await p.evaluate(async () => (await (await import('/js/espacio.js')).espacioUsado()));
    ok('8. lo que ocupa el video no se cuenta como «La app»', partes.partes.find((x) => x.id === 'armados')?.bytes === g2.bytes && (partes.total === null || partes.total >= partes.partes.reduce((a, x) => a + x.bytes, 0) - 1), partes);
    await p.goto(B + '#/'); await p.waitForSelector('.bloque-edicion');
    ok('8. el inicio tiene la entrada «Videos armados»', (await p.locator('.bloque-edicion a[href="#/armados"]').count()) === 1);
    // 4.
    await p.locator('.bloque-edicion a[href="#/armados"]').click(); await p.waitForSelector('.armados .papelera-item');
    const fila = await p.locator('.armados .papelera-item').first().innerText(), total = await p.locator('.armados-total').innerText();
    ok('4. la lista: de quién es, el tamaño, cuándo se armó y que ya se bajó', /1080 × 1920/.test(fila) && /MB/.test(fila) && /armado hoy/.test(fila) && /Ya lo bajaste: se borra solo en 7 días/.test(fila), fila);
    ok('4. dice cuánto ocupa en total', /Hay 1 video, que ocupa [\d,]+ MB en esta compu/.test(total), total);
    await p.locator('[data-ver]').first().click(); await p.waitForSelector('.armado-video');
    await p.waitForFunction(() => document.querySelector('.armado-video')?.readyState >= 1, null, { timeout: 20000 }).catch(() => {});
    const v = await p.evaluate(() => { const x = document.querySelector('.armado-video'); return { dura: x.duration, w: x.videoWidth, h: x.videoHeight }; });
    ok('4. «Verlo» abre el video ahí mismo, y es el armado (1080 × 1920)', v.w === 1080 && v.h === 1920 && v.dura > 5, v);
    ok('4. en la compu no se corre de costado', (await ancho(p)).pagina <= (await ancho(p)).ventana, await ancho(p));
    await p.screenshot({ path: '/tmp/v33/armados-compu.png' });
    await p.locator('[data-ver]').first().click(); await p.waitForTimeout(200);
    ok('4. «Verlo» otra vez lo cierra', (await p.locator('.armado-video').count()) === 0);
    dichos.length = 0; responde = () => false;
    await p.locator('[data-borrar]').first().click(); await p.waitForTimeout(500);
    ok('4. «Borrar» pregunta antes; con que no, queda', dichos.some((x) => /Borrar este video de acá/.test(x)) && (await lista(p)).length === 1, dichos);
    responde = () => true;
    // 7. Se van solos.
    const quedo = await p.evaluate(async (id) => {
        const A = await import('/js/armados.js'), DIA = 86400000, ahora = Date.now(), archivo = new File(['x'.repeat(1000)], 'x.mp4', { type: 'video/mp4' });
        await A.guardarArmado('no-esta', archivo, { titulo: 'Sin ronda' }); // de una ronda que no existe
        const a = await A.limpiarArmados(ahora); // el de la ronda que no está, afuera; el bajado hace un rato, queda
        const uno = (await A.listaDeArmados()).map((x) => x.id);
        const b = await A.limpiarArmados(ahora + 6.9 * DIA), dos = (await A.listaDeArmados()).length; // a los 6,9 días sigue
        const c = await A.limpiarArmados(ahora + 7.1 * DIA), tres = (await A.listaDeArmados()).length; // a los 7,1, se fue
        return { a, uno, b, dos, c, tres, id };
    }, id);
    ok('7. se va el de una ronda que ya no está; el bajado sigue hasta los 7 días y después se va solo', quedo.a === 1 && quedo.uno.length === 1 && quedo.uno[0] === id && quedo.b === 0 && quedo.dos === 1 && quedo.c === 1 && quedo.tres === 0, quedo);
    await p.goto(B + '#/'); await p.goto(B + '#/armados'); await p.waitForSelector('.papelera-vacia');
    ok('4. sin videos, lo dice', /No hay videos armados guardados/.test(await p.locator('.papelera-vacia').innerText()));
    ok('compu: 0 errores', err.length === 0, err);
    await ctx.close();
}

// ---------- En el celular ----------
{
    const { ctx, p, err } = await abrir({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const id = await p.evaluate(async () => (await import('/js/camara-base.js')).s.id);
    await armar(p);
    const h = await delHecho(p), L = await lista(p);
    ok('9. en el celular también queda guardado', L.length === 1 && (await delGuardado(p, id)).md5 === h, L);
    ok('9. el terminado ofrece solo ENVIAR EL VIDEO', (await p.locator('[data-cam="enviar"]').count()) === 1 && (await p.locator('[data-cam="bajar"]').count()) === 0);
    // 5. Armar de nuevo pisa el anterior.
    await p.evaluate(() => document.querySelector('[data-cam="enviar"]').click());
    await hasta(async () => (await lista(p))[0]?.bajado > 0);
    ok('9. ENVIAR abre el menú de compartir con el video, y queda anotado como bajado', (await p.evaluate(() => window.__enviados.length)) === 1 && (await lista(p))[0].bajado > 0, await lista(p));
    await p.evaluate(() => document.querySelector('[data-cam="cambiar"]').click()); await p.waitForTimeout(700); await p.evaluate(async () => { (await import('/js/camara-base.js')).s.calidad = '1080'; });
    await p.evaluate(async () => { const B = await import('/js/camara-base.js'); B.pantalla.pintarPanel(); });
    const enPanel = await p.evaluate(() => { const c = document.getElementById('cam-ya-armado'); return { hay: Boolean(c), oculta: c?.hidden, texto: c?.textContent ?? '', en: c?.dataset.en }; });
    ok('5. al volver a ajustar, la caja «Ya armaste este video» está en el panel, entre lo de «Más», y avisa que es salvo que haya cambiado algo', enPanel.hay && !enPanel.oculta && enPanel.en === 'mas' && /salvo que hayas cambiado algo/.test(enPanel.texto), enPanel);
    const antes = (await lista(p))[0].fecha;
    await armar(p);
    const L2 = await lista(p), h2 = await delHecho(p);
    ok('5. armar de nuevo pisa el anterior: queda uno solo, el nuevo, sin bajar', L2.length === 1 && L2[0].fecha > antes && L2[0].bajado === 0 && (await delGuardado(p, id)).md5 === h2, L2);
    // 6. Sin lugar.
    await deNuevo(p);
    await p.evaluate(() => { const real = IDBObjectStore.prototype.put; window.__real = real; IDBObjectStore.prototype.put = function (v, ...r) { if (this.name === 'videos' && v instanceof Blob) throw new DOMException('sin lugar', 'QuotaExceededError'); return real.call(this, v, ...r); }; });
    await armar(p);
    const nota = await p.locator('#cam-en-la-app').innerText(), roja = await p.locator('#cam-en-la-app').evaluate((x) => x.classList.contains('rojo'));
    ok('6. sin lugar: lo dice en rojo, y que hay que bajarlo antes de salir', /No hay lugar para guardarlo acá: bajalo antes de salir/.test(nota) && roja, nota);
    ok('6. sin lugar: el anterior sigue guardado (no se pisa con nada) y el recién armado se puede enviar igual', (await lista(p)).length === 1 && (await delGuardado(p, id)).md5 === h2 && (await p.locator('[data-cam="enviar"]').count()) === 1, await lista(p));
    await p.evaluate(() => { IDBObjectStore.prototype.put = window.__real; });
    // 3 y 9. Se recarga: «Ya armaste este video», con ENVIAR.
    await p.reload(); await p.waitForSelector('.cam-antes', { timeout: 30000 }); await p.waitForSelector('#cam-ya-armado:not([hidden])', { timeout: 10000 }).catch(() => {});
    ok('9. al recargar en el celular: «Ya armaste este video», con ENVIAR EL VIDEO solo', (await p.locator('#cam-ya-armado [data-cam="armado-enviar"]').count()) === 1 && (await p.locator('#cam-ya-armado [data-cam="armado-bajar"]').count()) === 0, await p.locator('#cam-ya-armado').innerText().catch(() => ''));
    const cajaArriba = await p.evaluate(() => { const c = document.getElementById('cam-ya-armado').getBoundingClientRect(), e = document.querySelector('.ev-caja').getBoundingClientRect(); return { c: c.top, e: e.top, ancho: c.width, ventana: innerWidth }; });
    ok('9. va arriba de «Elegir el video», y entra en la pantalla', cajaArriba.c < cajaArriba.e && cajaArriba.ancho <= cajaArriba.ventana, cajaArriba);
    await p.screenshot({ path: '/tmp/v33/elegir-celular.png' });
    await p.evaluate(() => { window.__enviados = []; }); await p.locator('[data-cam="armado-enviar"]').tap();
    await p.waitForFunction(() => /ya lo bajaste/.test(document.getElementById('cam-ya-armado')?.textContent ?? ''), null, { timeout: 10000 }).catch(() => {});
    const enviados = await p.evaluate(() => window.__enviados);
    ok('9. ENVIAR manda el archivo guardado (el mismo peso) y queda «ya lo bajaste»', enviados.length === 1 && enviados[0].peso === L2[0].peso && /ya lo bajaste/.test(await p.locator('#cam-ya-armado').innerText()), enviados);
    await p.goto(B + '#/armados'); await p.waitForSelector('.armados .papelera-item');
    ok('10. «Videos armados» en el celular: entra sin correrse de costado, con Enviar, Verlo y Borrar', (await ancho(p)).pagina <= (await ancho(p)).ventana && (await p.locator('.armado [data-enviar]').count()) === 1 && (await p.locator('.armado [data-bajar]').count()) === 0 && (await p.locator('.armado [data-ver]').count()) === 1 && (await p.locator('.armado [data-borrar]').count()) === 1, await ancho(p));
    ok('10. hay un botón para borrar los que ya se bajaron', /Borrar el que ya bajé/.test(await p.locator('[data-vaciar]').innerText()));
    await p.screenshot({ path: '/tmp/v33/armados-celular.png' });
    await p.locator('[data-ver]').first().tap(); await p.waitForSelector('.armado-video'); await p.waitForTimeout(600);
    ok('10. con el video abierto tampoco se corre de costado', (await ancho(p)).pagina <= (await ancho(p)).ventana, await ancho(p));
    await p.screenshot({ path: '/tmp/v33/armados-celular-video.png' });
    // El iPad, con el dedo: acostado (el diseño ancho) y parado (la columna del celular, más ancha).
    for (const [w, h, cual] of [[1180, 820, 'acostado'], [820, 1180, 'parado']]) {
        await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(500);
        ok(`10. en el iPad ${cual}, con el video abierto, no se corre de costado`, (await ancho(p)).pagina <= (await ancho(p)).ventana && (await p.locator('.armado-video').isVisible()), await ancho(p));
        await p.screenshot({ path: `/tmp/v33/armados-ipad-${cual}.png` });
    }
    await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(300);
    dichos.length = 0; await p.locator('[data-vaciar]').tap(); await p.waitForSelector('.papelera-vacia', { timeout: 10000 }).catch(() => {});
    ok('4. «Borrar el que ya bajé» pregunta y lo borra', dichos.some((x) => /Borrar de acá el video que ya bajaste/.test(x)) && (await lista(p)).length === 0, dichos);
    // Al abrir la lista se limpia sola.
    await p.evaluate(async () => { const A = await import('/js/armados.js'); await A.guardarArmado('no-esta', new File(['x'.repeat(1000)], 'x.mp4', { type: 'video/mp4' }), { titulo: 'Sin ronda' }); });
    await p.goto(B + '#/'); await p.goto(B + '#/armados');
    ok('7. al abrir la lista se limpian los de rondas que ya no están', (await p.waitForSelector('.papelera-vacia', { timeout: 10000 }).then(() => true, () => false)) && (await lista(p)).length === 0);
    ok('celular: 0 errores', err.length === 0, err);
    await ctx.close();
}
console.log(`armados: bien ${bien} · mal ${mal}`); await b.close();
