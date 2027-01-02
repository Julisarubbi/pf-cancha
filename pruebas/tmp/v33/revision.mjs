// La revisión antes de armar (PF, 31/12/2026: «al tocar ARMAR, la app mira lo típico que obliga a repetir… te lo dice antes, no
// después de esperar»; y «mirar si hay lugar antes de empezar»). js/camara-armar.js, con una ronda del 11 ideal, en 1080.
//   1. Sin nada para mirar, ARMAR arma directo, sin preguntar.
//   2. Con algo para mirar (acá, el volumen del video en 0), pregunta antes: «Revisar» no arma nada; «Armar igual» arma, y con
//      los mismos avisos no pregunta de nuevo; si cambia algo, sí.
//   3. Cada aviso: una respuesta en un pedazo sacado, antes del comienzo o después del final; el video sin sonido; la gráfica
//      sin ubicar; lo que le falta a la gráfica según su juego; y el lugar que le queda a PF Cancha.
//   4. El cartel entra en el celular.
//   PU=<puerto> node revision.mjs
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
    await p.exposeFunction('__cartelDePrueba', (texto) => { dichos.push(texto); const r = responde(texto); return r === 'dejar' ? r : r !== false; }); // 'dejar': el cartel queda abierto
    await p.addInitScript(() => { new MutationObserver(async () => { const c = document.querySelector('.cartel-fondo:not([data-visto])'); if (!c) return; c.dataset.visto = '1';
        const texto = [c.querySelector('.cartel-titulo')?.textContent ?? '', ...[...c.querySelectorAll('.cartel-texto p')].map((x) => x.textContent)].join(' ').trim();
        const si = await window.__cartelDePrueba(texto); if (si === 'dejar') return; (c.querySelector(si ? '[data-cartel="si"]' : '[data-cartel="no"]') ?? c.querySelector('[data-cartel="si"]')).click(); }).observe(document, { childList: true, subtree: true }); });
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
const avisos = (p) => p.evaluate(async () => (await import('/js/camara-base.js')).pantalla.avisosAntesDeArmar());
const tocarArmar = (p) => p.evaluate(() => document.getElementById('cam-arriba-armar').click());
const terminar = async (p) => { await p.waitForSelector('.cam-listo', { timeout: 600000 }); await p.waitForTimeout(300); };
const deNuevo = async (p) => { await p.evaluate(() => document.querySelector('[data-cam="cambiar"]').click()); await p.waitForTimeout(700); await p.evaluate(async () => { (await import('/js/camara-base.js')).s.calidad = '1080'; }); };
const estado = (p) => p.evaluate(async () => { const s = (await import('/js/camara-base.js')).s; return { armando: Boolean(s.armando), oscura: Boolean(document.getElementById('cam-oscura')), hecho: Boolean(s.hecho), titulo: document.title }; });

for (const [cual, opciones] of [['compu', { viewport: { width: 1280, height: 800 } }], ['celular', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }]]) {
    const { ctx, p, err } = await abrir(opciones);
    const de0 = await p.title();
    // 1.
    ok(`${cual} 1. la ronda de muestra, tal cual: nada para mirar`, (await avisos(p)).length === 0, await avisos(p));
    if (cual === 'compu') {
        dichos.length = 0; await tocarArmar(p); await terminar(p);
        ok('1. sin nada para mirar, ARMAR arma directo, sin preguntar', dichos.length === 0 && (await estado(p)).hecho, dichos);
        await deNuevo(p);
    }
    // 2. Con el volumen del video en 0.
    await p.evaluate(async () => { (await import('/js/camara-base.js')).s.vol.camara = 0; });
    const A = await avisos(p);
    ok(`${cual} 2. con el volumen del video en 0, lo avisa`, A.length === 1 && /El volumen del video está en 0/.test(A[0]), A);
    dichos.length = 0; responde = () => false; await tocarArmar(p); await p.waitForFunction(() => document.querySelector('.cartel-fondo') || window.__ya, null, { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(600);
    ok(`${cual} 2. al tocar ARMAR pregunta antes, con el aviso en la lista`, dichos.length === 1 && /^Antes de armar, mirá esto\. • El volumen del video está en 0/.test(dichos[0]), dichos);
    let e = await estado(p);
    ok(`${cual} 2. con «Revisar» no arma nada, y el título queda como estaba`, !e.armando && !e.oscura && !e.hecho && e.titulo === de0, e);
    if (cual === 'celular') {
        // 4. El cartel, en el celular: se mira antes de contestar.
        responde = () => 'dejar'; // no contesta: queda abierto
        tocarArmar(p); await p.waitForSelector('.cartel-fondo', { timeout: 5000 });
        const c = await p.evaluate(() => { const x = document.querySelector('.cartel').getBoundingClientRect(); return { izq: x.left, der: x.right, arriba: x.top, abajo: x.bottom, w: innerWidth, h: innerHeight, botones: [...document.querySelectorAll('.cartel-boton')].map((b) => b.textContent) }; });
        ok('4. el cartel entra en el celular, con «Revisar» y «Armar igual»', c.izq >= 0 && c.der <= c.w && c.arriba >= 0 && c.abajo <= c.h && c.botones.join('|') === 'Revisar|Armar igual', c);
        await p.waitForTimeout(500); await p.screenshot({ path: '/tmp/v33/revision-celular.png' });
        await p.locator('.cartel-boton.no').tap(); await p.waitForTimeout(400);
    }
    // 3. Los demás avisos, de a uno (sin armar).
    await p.evaluate(async () => { (await import('/js/camara-base.js')).s.vol.camara = 1; });
    const cortes = await p.evaluate(async () => {
        const B = await import('/js/camara-base.js'), CO = await import('/js/camara-cortes.js'), s = B.s, antes = s.tramos, sale = {};
        const t = (n) => s.ronda.aciertos[n - 1].momento + s.corre;
        const sin = (desde, hasta) => { let x = antes; if (desde > 0.2) x = CO.dividir(x, desde); if (hasta < s.dura - 0.2) x = CO.dividir(x, hasta); return CO.sacar(x, CO.cualEs(x, (desde + hasta) / 2)); };
        s.tramos = sin(t(3) - 0.4, t(3) + 0.4); sale.medio = await B.pantalla.avisosAntesDeArmar();
        s.tramos = sin(0, t(1) + 0.4); sale.antes = await B.pantalla.avisosAntesDeArmar();
        s.tramos = sin(t(6) - 0.4, s.dura); sale.despues = await B.pantalla.avisosAntesDeArmar();
        s.tramos = sin(t(2) - 0.4, t(3) + 0.4); sale.dos = await B.pantalla.avisosAntesDeArmar();
        s.tramos = antes;
        const como = s.como; s.como = 'no-encontrado'; sale.sinUbicar = await B.pantalla.avisosAntesDeArmar(); s.como = 'mismo'; sale.mismo = await B.pantalla.avisosAntesDeArmar(); s.como = como;
        const sonido = s.camara.sonido; s.camara.sonido = null; sale.mudo = await B.pantalla.avisosAntesDeArmar(); s.camara.sonido = sonido;
        const juego = s.juego, faltan = juego.faltan;
        juego.faltan = () => [{ nombre: 'Messi', que: 'la foto' }]; sale.falta1 = await B.pantalla.avisosAntesDeArmar();
        juego.faltan = () => ['Messi', 'Di María', 'Kempes', 'Maradona', 'Batistuta', 'Riquelme'].map((nombre) => ({ nombre, que: 'la foto' })); sale.falta6 = await B.pantalla.avisosAntesDeArmar();
        if (faltan) juego.faltan = faltan; else delete juego.faltan;
        const real = navigator.storage.estimate.bind(navigator.storage);
        navigator.storage.estimate = async () => ({ quota: 50e6, usage: 45e6 }); sale.lugar = await B.pantalla.avisosAntesDeArmar();
        navigator.storage.estimate = async () => { throw new Error('no dice'); }; sale.sinDato = await B.pantalla.avisosAntesDeArmar();
        navigator.storage.estimate = real;
        sale.limpio = await B.pantalla.avisosAntesDeArmar();
        return sale;
    });
    const uno = (v, re) => v.length === 1 && re.test(v[0]);
    ok(`${cual} 3. una respuesta en un pedazo sacado`, uno(cortes.medio, /^La respuesta 3 quedó en un pedazo que sacaste: en el video aparece justo en el corte\.$/), cortes.medio);
    ok(`${cual} 3. una respuesta antes de donde empieza el video`, uno(cortes.antes, /^La respuesta 1 quedó antes de donde empieza el video: va a estar puesta desde el primer cuadro\.$/), cortes.antes);
    ok(`${cual} 3. respuestas después de donde termina el video`, uno(cortes.despues, /^Las respuestas 6 y 7 quedaron después de donde termina el video: casi no se van a ver\.$/), cortes.despues);
    ok(`${cual} 3. dos respuestas en un pedazo sacado`, uno(cortes.dos, /^Las respuestas 2 y 3 quedaron en pedazos que sacaste: en el video aparecen justo en el corte\.$/), cortes.dos);
    ok(`${cual} 3. la gráfica sin ubicar con el sonido, sí; ubicada donde se marcó, no`, uno(cortes.sinUbicar, /^La gráfica no se pudo ubicar sola con el sonido/) && cortes.mismo.length === 0, [cortes.sinUbicar, cortes.mismo]);
    ok(`${cual} 3. el video sin sonido`, uno(cortes.mudo, /^Este video no tiene sonido/), cortes.mudo);
    ok(`${cual} 3. lo que le falta a la gráfica, según su juego: a uno`, uno(cortes.falta1, /^A Messi le falta la foto\.$/), cortes.falta1);
    ok(`${cual} 3. lo que le falta a la gráfica: a varios, sin hacer una lista eterna`, uno(cortes.falta6, /^Les falta la foto a Messi, Di María, Kempes y Maradona y 2 más\.$/), cortes.falta6);
    ok(`${cual} 3. el lugar: si el video no entra en lo que le queda a PF Cancha, lo avisa con los dos números`, uno(cortes.lugar, /^Queda poco lugar para PF Cancha en est[ea] (compu|celular): el video pesa unos [\d,]+ MB y quedan 5 MB\./), cortes.lugar);
    ok(`${cual} 3. si el navegador no dice cuánto lugar hay, no avisa nada (ni falla)`, cortes.sinDato.length === 0 && cortes.limpio.length === 0, [cortes.sinDato, cortes.limpio]);
    if (cual === 'compu') {
        // 2. «Armar igual» arma; con los mismos avisos no pregunta de nuevo; con otros, sí.
        await p.evaluate(async () => { (await import('/js/camara-base.js')).s.vol.camara = 0; });
        dichos.length = 0; responde = () => true; await tocarArmar(p); await terminar(p);
        ok('2. con «Armar igual», arma', dichos.length === 1 && (await estado(p)).hecho, dichos);
        await deNuevo(p); dichos.length = 0; await tocarArmar(p); await terminar(p);
        ok('2. con los mismos avisos que ya se aceptaron, no pregunta de nuevo', dichos.length === 0 && (await estado(p)).hecho, dichos);
        await deNuevo(p); await p.evaluate(async () => { (await import('/js/camara-base.js')).s.como = 'no-encontrado'; });
        dichos.length = 0; responde = () => false; await tocarArmar(p); await p.waitForTimeout(800);
        ok('2. si aparece un aviso nuevo, pregunta otra vez, con los dos', dichos.length === 1 && /volumen del video está en 0/.test(dichos[0]) && /no se pudo ubicar sola/.test(dichos[0]) && !(await estado(p)).armando, dichos);
        responde = () => true;
    }
    ok(`${cual}: 0 errores`, err.length === 0, err);
    await ctx.close();
}
console.log(`revision: bien ${bien} · mal ${mal}`); await b.close();
