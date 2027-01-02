// La fila de armados (PF, 31/12/2026: «una fila de armados: elegís varias rondas, lo dejás enchufado y las arma una atrás de la
// otra»). js/fila-armados.js, con dos rondas del 11 ideal y el video de prueba, en 1080.
//   1. «Sumar a la fila de armados», en «El video que sale»: la ronda queda en la fila, con su video; se puede sacar.
//   2. «Armar la fila»: abre cada ronda y la arma, una atrás de la otra, sin preguntar nada; la pantalla oscura dice cuál va.
//      Los cuadros del primero son los mismos, punto por punto, que armándolo a mano. Cada uno queda en «Videos armados», y
//      al final va ahí y dice cómo salió cada uno. El sonido del aviso suena una sola vez, al final.
//   3. Lo que la revisión tendría para decir no frena la fila: queda anotado al lado del video.
//   4. Cancelar: pregunta; no arma más, los que faltan siguen en la fila.
//   5. Si uno falla, sigue con el próximo y lo dice.
//   6. Si uno no se puede guardar (no hay lugar), la fila frena ahí con ese video en pantalla, y el resto sigue esperando.
//   7. En «Videos armados»: la fila arriba, con «Sacar» y «Sacar de la lista los que ya pasaron».
//   8. En el celular.
//   PU=<puerto> node fila.mjs
import * as playwright from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'; import { readFileSync } from 'node:fs';
const B = `http://localhost:${process.env.PU ?? '8791'}/index.html`;
let bien = 0, mal = 0; const ok = (q, c, x = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(x)?.slice(0, 700))); };
const U = ['UNO', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE'];
const eI = { id: 'e1', nombre: 'De prueba', titulo: '7 ideal', conDT: false, formacion: '2-3-1', equipos: [{ nombre: 'EQUIPO', anio: '', color: '#6CB4EE' }, {}], duelos: U.map((n) => ({ a: { nombre: n }, b: { nombre: '' } })) };
const CARA = 'data:image/jpeg;base64,' + readFileSync('/tmp/cam/cara.jpg').toString('base64');
const b = await playwright.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const dichos = [];
let responde = () => true; // qué se contesta a cada cartel de la app
// Una ronda nueva del 11 ideal, armada por «Cargar video», hasta su pantalla de cortes. Devuelve su id.
const nuevaRonda = async (p, edicion = 'e1') => {
    await p.goto(B + `#/ideal/${edicion}/video`); await p.waitForSelector('#fv-archivo', { state: 'attached' }); await p.setInputFiles('#fv-archivo', '/tmp/cam/camara.mov');
    await p.waitForSelector('#fv-play', { timeout: 60000 }); await p.waitForTimeout(3000);
    for (let i = 0; i < 7; i++) { await p.evaluate((t) => { document.getElementById('fv-video').currentTime = t; }, 2 + i * 2.5); await p.waitForTimeout(400); await p.locator('[data-dijo]').first().click().catch(() => {}); await p.waitForTimeout(250); }
    await p.locator('#fv-cortar').click(); await p.waitForFunction(() => /\/camara$/.test(location.hash), null, { timeout: 60000 });
    await p.waitForSelector('#cam-play', { timeout: 60000 }); await p.waitForTimeout(3000);
    await p.evaluate(async () => { (await import('/js/camara-base.js')).s.calidad = '1080'; });
    return p.evaluate(async () => (await import('/js/camara-base.js')).s.id);
};
const abrir = async (opciones) => {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...opciones }), p = await ctx.newPage(), err = [];
    // (Acá se arma siempre todo, como antes: armar solo lo que cambió lo prueba pruebas/tmp/v34/tramos.mjs.)
    await ctx.addInitScript(() => { if (location.protocol.startsWith('http')) import('/js/tramos-video.js').then((T) => T.usarTramos(false)).catch(() => {}); });
    p.on('pageerror', (e) => err.push(String(e).slice(0, 300))); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && err.push('consola: ' + m.text().slice(0, 300)));
    await p.exposeFunction('__cartelDePrueba', (texto) => { dichos.push(texto); return responde(texto) !== false; });
    await p.addInitScript(() => { new MutationObserver(async () => { const c = document.querySelector('.cartel-fondo:not([data-visto])'); if (!c) return; c.dataset.visto = '1';
        const texto = [c.querySelector('.cartel-titulo')?.textContent ?? '', ...[...c.querySelectorAll('.cartel-texto p')].map((x) => x.textContent)].join(' ').trim();
        const si = await window.__cartelDePrueba(texto); (c.querySelector(si ? '[data-cartel="si"]' : '[data-cartel="no"]') ?? c.querySelector('[data-cartel="si"]')).click(); }).observe(document, { childList: true, subtree: true }); });
    await ctx.addInitScript((a) => { if (!localStorage.getItem('pfc:ideal:ediciones')) { localStorage.setItem('pfc:ideal:ediciones', JSON.stringify([a, { ...a, id: 'e2', nombre: 'Otra' }])); /* dos ediciones: una ronda de cada una */ localStorage.setItem('pfc:cargar-video:solo-sonido', '0'); localStorage.setItem('pfc:camara:calidad', JSON.stringify('1080')); } }, eI);
    // La pantalla prendida, de mentira, para contar cuándo se pide y cuándo se suelta. Y la cuenta de cada cuadro que entra al compresor.
    await p.addInitScript(() => {
        window.__prendida = { pedidos: 0, sueltos: 0 };
        Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => { window.__prendida.pedidos++; return { release: async () => { window.__prendida.sueltos++; }, addEventListener() {} }; } } });
        window.__cuadros = []; window.__mirar = false; window.__notas = 0;
        const sonar = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (...a) { window.__notas++; return sonar.apply(this, a); };
        const Real = window.VideoFrame;
        if (Real) window.VideoFrame = new Proxy(Real, { construct(T, a) {
            const [f, o] = a;
            if (window.__mirar && (f instanceof OffscreenCanvas || f instanceof HTMLCanvasElement)) { const u = new Uint32Array(f.getContext('2d').getImageData(0, 0, f.width, f.height).data.buffer); let h = 2166136261; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 16777619); } window.__cuadros.push([o.timestamp, h >>> 0]); }
            return new T(...a); } });
    });
    await p.goto(B + '#/ideal'); await p.waitForTimeout(400);
    await p.evaluate(async (CARA) => { const R = await import('/js/rondas.js'); for (const e of ['e1', 'e2']) for (let k = 0; k < 7; k++) await R.guardarFoto(`ideal:${e}:${k}:a`, CARA); }, CARA);
    await nuevaRonda(p);
    return { ctx, p, err };
};
const tocar = (p, que) => p.evaluate((que) => document.querySelector(`[data-cam="${que}"]`).click(), que);
const fila = (p) => p.evaluate(async () => (await import('/js/fila-armados.js')).laFila().map((x) => ({ id: x.id, titulo: x.titulo, calidad: x.calidad, estado: x.estado, nota: x.nota })));
const guardados = (p) => p.evaluate(async () => (await (await import('/js/armados.js')).listaDeArmados()).map((x) => ({ id: x.id, texto: x.texto, peso: x.peso })));
const borrarGuardados = (p) => p.evaluate(async () => { const A = await import('/js/armados.js'); await A.borrarArmados((await A.listaDeArmados()).map((x) => x.id)); });
const irARonda = async (p, id) => { await p.goto(B + `#/rondas/${id}/camara`); await p.waitForSelector('#cam-play', { timeout: 60000 }); await hasta(() => p.evaluate(async () => { const s = (await import('/js/camara-base.js')).s; return Boolean(s?.abierta && s.preparada); }), 60000); await p.waitForTimeout(500); };
const cuadros = (p) => p.evaluate(() => window.__cuadros.map(([, h]) => h));
const sinFila = (p, ms = 600000) => hasta(() => p.evaluate(async () => !(await import('/js/fila-armados.js')).filaCorriendo()), ms);
const alFinal = (p) => hasta(() => p.evaluate(async () => location.hash === '#/armados' && !(await import('/js/fila-armados.js')).filaCorriendo()), 600000);
// Espera a que algo pase, preguntando de a ratos (p.waitForFunction no espera lo que devuelve una función async: sigue enseguida).
const hasta = async (f, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };
const iguales = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

// ---------- En la compu ----------
{
    const { ctx, p, err } = await abrir({ viewport: { width: 1280, height: 800 } });
    const idA = await p.evaluate(async () => (await import('/js/camara-base.js')).s.id);
    // El primero, a mano: sus 720 cuadros.
    await p.evaluate(() => { window.__cuadros = []; window.__mirar = true; document.getElementById('cam-arriba-armar').click(); }); await p.waitForSelector('.cam-listo', { timeout: 600000 });
    const aMano = await cuadros(p); await p.evaluate(() => { window.__mirar = false; }); await p.evaluate(() => document.querySelector('[data-cam="cambiar"]').click()); await p.waitForTimeout(600); await borrarGuardados(p);
    // 1.
    ok('1. «Sumar a la fila de armados» está en «El video que sale», sin «Armar la fila» todavía', (await p.locator('[data-cam="fila-sumar"]').count()) === 1 && (await p.locator('[data-cam="fila-armar"]').count()) === 0 && /uno atrás del otro/.test(await p.locator('#cam-fila-nota').textContent()));
    await tocar(p, 'fila-sumar'); await p.waitForTimeout(300);
    let F = await fila(p);
    ok('1. al sumarla queda en la fila, con su nombre y su calidad, y aparece «Armar la fila (1)»', F.length === 1 && F[0].id === idA && F[0].estado === 'espera' && F[0].calidad === '1080' && /Hincha 1 · 11 ideal/.test(F[0].titulo) && (await p.locator('[data-cam="fila-armar"]').textContent()) === 'Armar la fila (1)' && (await p.locator('[data-cam="fila-sacar"]').count()) === 1, F);
    await tocar(p, 'fila-sacar'); await p.waitForTimeout(200);
    ok('1. «Sacar de la fila» la saca', (await fila(p)).length === 0 && (await p.locator('[data-cam="fila-sumar"]').count()) === 1);
    await tocar(p, 'fila-sumar');
    // La segunda ronda, con el volumen del video en 0 (para la revisión).
    const idB = await nuevaRonda(p, 'e2');
    ok('1. en otra ronda, la fila sigue: dice cuál está y ofrece sumar esta', idB !== idA && /En la fila: Hincha 1 · 11 ideal/.test(await p.locator('#cam-fila-nota').textContent()) && (await p.locator('[data-cam="fila-sumar"]').count()) === 1, await p.locator('#cam-fila-nota').textContent());
    await p.evaluate(async () => { const B = await import('/js/camara-base.js'); B.s.vol.camara = 0; }); await tocar(p, 'fila-sumar'); await p.waitForTimeout(300);
    ok('1. con las dos, «Armar la fila (2)»', (await p.locator('[data-cam="fila-armar"]').textContent()) === 'Armar la fila (2)' && (await fila(p)).length === 2);
    // 2. Se arma la fila.
    dichos.length = 0; const titulos = new Set();
    await p.evaluate(() => { window.__cuadros = []; window.__mirar = true; window.__notas = 0; window.__titulos = []; new MutationObserver(() => { const t = document.getElementById('cam-oscura-titulo')?.textContent; if (t && window.__titulos.at(-1) !== t) window.__titulos.push(t); }).observe(document, { childList: true, subtree: true, characterData: true }); });
    await tocar(p, 'fila-armar'); await alFinal(p); await p.waitForSelector('.armados-fila', { timeout: 10000 });
    const todos = await cuadros(p), vistos = await p.evaluate(() => window.__titulos), notas = await p.evaluate(() => window.__notas); await p.evaluate(() => { window.__mirar = false; });
    F = await fila(p); const G = await guardados(p);
    ok('2. arma las dos, una atrás de la otra, y termina en «Videos armados»', F.length === 2 && F.every((x) => x.estado === 'listo') && G.length === 2 && G.some((x) => x.id === idA) && G.some((x) => x.id === idB) && G.every((x) => /1080 × 1920/.test(x.texto) && x.peso > 1e6), [F, G]);
    ok('2. la pantalla oscura dice cuál va', vistos.includes('Armando el video 1 de 2') && vistos.includes('Armando el video 2 de 2'), vistos);
    ok('2. no pregunta nada en el camino', dichos.length === 0, dichos);
    ok('2. los 720 cuadros del primero son los mismos, punto por punto, que armándolo a mano', aMano.length === 720 && todos.length === 1440 && iguales(todos.slice(0, 720), aMano), [aMano.length, todos.length, todos.findIndex((x, i) => i < 720 && x !== aMano[i])]);
    ok('2. el aviso suena una sola vez, al final (tres notas)', notas === 3, notas);
    // 3.
    const notaB = F.find((x) => x.id === idB).nota, notaA = F.find((x) => x.id === idA).nota;
    ok('3. lo que la revisión tenía para decir queda anotado al lado del video, sin frenar', /El volumen del video está en 0/.test(notaB) && notaA === '', [notaA, notaB]);
    // 7. En «Videos armados».
    const bloque = await p.locator('.armados-fila').innerText();
    ok('7. «Videos armados» muestra la fila arriba, con cómo salió cada uno', /La fila de armados/.test(bloque) && (bloque.match(/armado/g) ?? []).length >= 2 && /volumen del video está en 0/.test(bloque) && (await p.locator('[data-fila-armar]').count()) === 0, bloque);
    await p.screenshot({ path: '/tmp/v33/fila-compu.png' });
    await p.locator('[data-fila-limpiar]').click(); await p.waitForTimeout(400);
    ok('7. «Sacar de la lista los que ya pasaron» la vacía', (await fila(p)).length === 0 && (await p.locator('.armados-fila').count()) === 0);
    // 4. Cancelar.
    await borrarGuardados(p);
    await irARonda(p, idA); await tocar(p, 'fila-sumar'); await irARonda(p, idB); await tocar(p, 'fila-sumar'); await p.waitForTimeout(300);
    dichos.length = 0; responde = () => true; await tocar(p, 'fila-armar'); await p.waitForSelector('#cam-oscura', { timeout: 60000 }); await p.waitForTimeout(1200);
    await p.locator('#cam-oscura [data-oscura="cancelar"]').click();
    await sinFila(p, 60000); await p.waitForTimeout(600);
    F = await fila(p);
    ok('4. cancelar pregunta por la fila, no arma más y los dos siguen esperando', dichos.some((x) => /^¿Cancelar la fila\?/.test(x)) && dichos.some((x) => /La fila se canceló\. No se armó ninguno/.test(x)) && F.length === 2 && F.every((x) => x.estado === 'espera') && (await guardados(p)).length === 0 && (await p.locator('#fila-oscura').count()) === 0, [dichos, F]);
    // 5. Si uno falla, sigue con el próximo.
    await p.evaluate(() => { const real = VideoEncoder.prototype.encode; let fallar = true; window.__noFallarMas = () => { fallar = false; }; VideoEncoder.prototype.encode = function (...a) { if (fallar) this.close(); return real.apply(this, a); }; new MutationObserver(() => { if (document.getElementById('cam-oscura-titulo')?.textContent === 'Armando el video 2 de 2') window.__noFallarMas(); }).observe(document, { childList: true, subtree: true, characterData: true }); });
    const antes = err.length; dichos.length = 0; await p.evaluate(() => { location.hash = '#/armados'; }); await p.waitForSelector('[data-fila-armar]', { timeout: 10000 });
    ok('7. con rondas esperando, «Videos armados» tiene el botón para armarlas', /ARMAR LOS 2 QUE ESPERAN/.test(await p.locator('[data-fila-armar]').textContent()) && (await p.locator('[data-fila-sacar]').count()) === 2);
    await p.locator('[data-fila-armar]').click(); await alFinal(p); await p.waitForTimeout(600);
    F = await fila(p); err.splice(antes); // (el aviso de la consola por el que falló, a propósito)
    ok('5. si uno falla, sigue con el próximo: el primero no se pudo, el segundo quedó armado', F.find((x) => x.id === idA).estado === 'fallo' && F.find((x) => x.id === idB).estado === 'listo' && (await guardados(p)).length === 1 && (await guardados(p))[0].id === idB, F);
    ok('5. al final dice con cuál no se pudo', dichos.some((x) => /^Se armó 1 video de 2\. No se pudo con: Hincha 1 · 11 ideal/.test(x)), dichos);
    await p.evaluate(async () => { (await import('/js/fila-armados.js')).limpiarFila(); });
    // 6. Sin lugar para guardar: frena ahí.
    await borrarGuardados(p);
    await irARonda(p, idA); await tocar(p, 'fila-sumar'); await irARonda(p, idB); await tocar(p, 'fila-sumar'); await p.waitForTimeout(300);
    await p.evaluate(() => { const real = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (v, ...r) { if (this.name === 'videos' && v instanceof Blob) throw new DOMException('sin lugar', 'QuotaExceededError'); return real.call(this, v, ...r); }; });
    dichos.length = 0; await tocar(p, 'fila-armar');
    await sinFila(p); await p.waitForTimeout(600);
    F = await fila(p);
    const enPantalla = await p.evaluate(async () => { const s = (await import('/js/camara-base.js')).s; return { id: s?.id, hecho: Boolean(s?.hecho), listo: document.querySelectorAll('.cam-listo').length, nota: document.getElementById('cam-en-la-app')?.textContent }; });
    ok('6. si no se puede guardar, la fila frena ahí: lo dice, y el otro sigue esperando', dichos.some((x) => /se armó, pero no hay lugar para guardarlo acá/.test(x)) && F.find((x) => x.id === idA).estado === 'listo' && F.find((x) => x.id === idB).estado === 'espera', [dichos, F]);
    ok('6. ese video queda en pantalla, para bajarlo', enPantalla.id === idA && enPantalla.hecho && enPantalla.listo === 1 && /No hay lugar/.test(enPantalla.nota), enPantalla);
    ok('compu: 0 errores', err.length === 0, err);
    await ctx.close();
}
// ---------- En el celular ----------
{
    const { ctx, p, err } = await abrir({ viewport: { width: 393, height: 760 }, hasTouch: true, isMobile: true });
    const id = await p.evaluate(async () => (await import('/js/camara-base.js')).s.id);
    await tocar(p, 'fila-sumar'); await p.waitForTimeout(300);
    await p.evaluate(() => { location.hash = '#/armados'; }); await p.waitForSelector('[data-fila-armar]', { timeout: 10000 });
    const ancho = await p.evaluate(() => ({ pagina: document.documentElement.scrollWidth, ventana: innerWidth }));
    ok('8. en el celular, «Videos armados» con la fila entra sin correrse de costado', ancho.pagina <= ancho.ventana && /ARMAR EL QUE ESPERA/.test(await p.locator('[data-fila-armar]').textContent()), ancho);
    await p.screenshot({ path: '/tmp/v33/fila-celular.png' });
    await p.locator('[data-fila-armar]').tap(); await alFinal(p); await p.waitForTimeout(500);
    const F = await fila(p), G = await guardados(p);
    ok('8. arma el que esperaba y vuelve a «Videos armados», con el video guardado', F.length === 1 && F[0].estado === 'listo' && G.length === 1 && G[0].id === id, [F, G]);
    ok('celular: 0 errores', err.length === 0, err);
    await ctx.close();
}
console.log(`fila: bien ${bien} · mal ${mal}`); await b.close();
