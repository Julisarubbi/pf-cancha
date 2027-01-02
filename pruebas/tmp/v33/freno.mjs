// Si el aparato se frena mientras arma, lo avisa; y al enviar el video, el texto para publicar queda copiado (PF, 31/12/2026:
// «aviso si el celular se frenó… la app no puede leer la temperatura, pero sí notar que va más lento que al empezar»; «compartir
// directo al terminar, con el texto y los hashtags ya copiados»). js/camara-armar.js, con una ronda del 11 ideal, en 1080.
//   1. Un armado normal: el aviso de que va más lento no aparece nunca, y no queda anotado nada de eso.
//   2. Si a mitad de camino cada cuadro pasa a tardar mucho más (acá, el compresor frenado a propósito), aparece el aviso en la
//      pantalla oscura y queda anotado en «Reportar un problema» cuánto llegó a frenarse.
//   3. En el celular, ENVIAR EL VIDEO copia el texto para publicar en el mismo toque, lo dice, y abre el menú de enviar.
//   PU=<puerto> node freno.mjs
import * as playwright from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'; import { readFileSync } from 'node:fs';
const B = `http://localhost:${process.env.PU ?? '8791'}/index.html`;
let bien = 0, mal = 0; const ok = (q, c, x = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(x)?.slice(0, 700))); };
const U = ['UNO', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE'];
const eI = { id: 'e1', nombre: 'De prueba', titulo: '7 ideal', conDT: false, formacion: '2-3-1', equipos: [{ nombre: 'EQUIPO', anio: '', color: '#6CB4EE' }, {}], duelos: U.map((n) => ({ a: { nombre: n }, b: { nombre: '' } })) };
const CARA = 'data:image/jpeg;base64,' + readFileSync('/tmp/cam/cara.jpg').toString('base64');
const b = await playwright.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const dichos = []; let responde = () => true;
const abrir = async (opciones, permiso = 'default') => {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...opciones }), p = await ctx.newPage(), err = [];
    // (Acá se arma siempre todo, como antes: armar solo lo que cambió lo prueba pruebas/tmp/v34/tramos.mjs.)
    await ctx.addInitScript(() => { if (location.protocol.startsWith('http')) import('/js/tramos-video.js').then((T) => T.usarTramos(false)).catch(() => {}); });
    p.on('pageerror', (e) => err.push(String(e).slice(0, 300))); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && err.push('consola: ' + m.text().slice(0, 300)));
    await p.exposeFunction('__cartelDePrueba', (texto) => { dichos.push(texto); return responde(texto) !== false; });
    await p.addInitScript(() => { new MutationObserver(async () => { const c = document.querySelector('.cartel-fondo:not([data-visto])'); if (!c) return; c.dataset.visto = '1';
        const texto = [c.querySelector('.cartel-titulo')?.textContent ?? '', ...[...c.querySelectorAll('.cartel-texto p')].map((x) => x.textContent)].join(' ').trim();
        const si = await window.__cartelDePrueba(texto); (c.querySelector(si ? '[data-cartel="si"]' : '[data-cartel="no"]') ?? c.querySelector('[data-cartel="si"]')).click(); }).observe(document, { childList: true, subtree: true }); });
    await ctx.addInitScript((a) => { if (!localStorage.getItem('pfc:ideal:ediciones')) { localStorage.setItem('pfc:ideal:ediciones', JSON.stringify([a])); localStorage.setItem('pfc:cargar-video:solo-sonido', '0'); localStorage.setItem('pfc:camara:calidad', JSON.stringify('1080')); } }, eI);
    // Lo que se cuenta: las notas que suenan, las notificaciones que salen y las veces que vibra.
    await p.addInitScript((permiso) => {
        window.__notas = []; window.__notis = []; window.__vibra = []; window.__pedidos = 0;
        const real = OscillatorNode.prototype.start;
        OscillatorNode.prototype.start = function (...a) { window.__notas.push(1); return real.apply(this, a); }; // cada nota que suena
        class Noti { static permission = permiso; static async requestPermission() { window.__pedidos++; Noti.permission = window.__dar ?? 'granted'; return Noti.permission; } constructor(titulo, o) { window.__notis.push({ titulo, cuerpo: o?.body, icono: o?.icon }); } close() {} }
        Object.defineProperty(window, 'Notification', { configurable: true, writable: true, value: Noti });
        navigator.vibrate = (x) => { window.__vibra.push(x); return true; };
    }, permiso);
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
const empezar = async (p) => { await p.evaluate(() => document.getElementById('cam-arriba-armar').click()); await p.waitForSelector('#cam-oscura', { timeout: 20000 }); };
const anotado = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('pfc:reporte:armados') ?? '[]').at(-1)?.texto ?? '');
// Mira el aviso mientras arma: si se vio alguna vez, y qué decía.
const mirarFreno = (p) => p.evaluate(() => { window.__freno = { visto: 0, texto: '' }; const mira = () => { const f = document.getElementById('cam-oscura-freno'); if (f && !f.hidden) { window.__freno.visto++; window.__freno.texto = f.textContent; } }; window.__reloj = setInterval(mira, 100); });
const freno = (p) => p.evaluate(() => { clearInterval(window.__reloj); return window.__freno; });
{
    const { ctx, p, err } = await abrir({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await p.evaluate(() => { window.__enviados = 0; window.__copiado = null; navigator.canShare = () => true; navigator.share = async () => { window.__enviados++; }; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.__copiado = t; } } }); });
    // 1.
    await mirarFreno(p); await empezar(p);
    ok('1. el renglón del aviso está en la pantalla oscura, escondido', (await p.locator('#cam-oscura-freno').count()) === 1 && (await p.locator('#cam-oscura-freno').isHidden()));
    await p.waitForSelector('.cam-listo', { timeout: 600000 });
    const F1 = await freno(p), A1 = await anotado(p);
    ok('1. en un armado normal no aparece nunca', F1.visto === 0, F1);
    ok('1. y no queda anotado que se frenó', A1.length > 0 && !/se frenó/.test(A1), A1);
    // 3. Enviar: el texto para publicar, copiado en el mismo toque.
    const texto = await p.evaluate(async () => (await import('/js/camara-portada.js')).textoParaPublicar());
    await p.locator('[data-cam="enviar"]').tap(); await p.waitForTimeout(500);
    const E = await p.evaluate(() => ({ enviados: window.__enviados, copiado: window.__copiado, nota: document.getElementById('cam-texto-copiado')?.textContent ?? null }));
    ok('3. la ronda de prueba tiene texto para publicar', texto.length > 0, texto);
    ok('3. ENVIAR EL VIDEO abre el menú de enviar y deja copiado el texto para publicar', E.enviados === 1 && E.copiado === texto, E);
    ok('3. y lo dice', /El texto para publicar quedó copiado/.test(E.nota ?? ''), E.nota);
    // 2. Frenado a propósito desde el cuadro 300: cada cuadro tarda 35 ms más en entrar al compresor.
    await p.evaluate(() => document.querySelector('[data-cam="cambiar"]').click()); await p.waitForTimeout(700); await p.evaluate(async () => { (await import('/js/camara-base.js')).s.calidad = '1080'; });
    await p.evaluate(() => { const real = VideoEncoder.prototype.encode; let n = 0; VideoEncoder.prototype.encode = function (...a) { if (++n > 300) { const t0 = performance.now(); while (performance.now() - t0 < 35); } return real.apply(this, a); }; window.__sacar = () => { VideoEncoder.prototype.encode = real; }; });
    await mirarFreno(p); await empezar(p); await p.waitForSelector('.cam-listo', { timeout: 600000 });
    const F2 = await freno(p), A2 = await anotado(p); await p.evaluate(() => window.__sacar());
    ok('2. si el aparato se frena a mitad de camino, aparece el aviso en la pantalla oscura', F2.visto > 3 && /^El celular va más lento que al empezar \(puede estar caliente\): sigue armando, pero va a tardar más\.$/.test(F2.texto), F2);
    ok('2. y queda anotado cuánto llegó a frenarse', /se frenó: llegó a tardar [\d,]+ veces lo del comienzo por cuadro/.test(A2), A2);
    ok('0 errores', err.length === 0, err);
    await ctx.close();
}
console.log(`freno: bien ${bien} · mal ${mal}`); await b.close();
