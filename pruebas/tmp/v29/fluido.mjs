// La vista previa de los cortes va más fluida mientras suena (PF, 29/12/2026: «¿hay manera de que se vea más fluido?»; en
// su iPhone, con la gráfica del 11 ideal, iba a unos 13 cuadros por segundo). Si la pantalla no llega a pintar a tiempo, la
// gráfica se pinta con menos puntos solo mientras suena; en pausa vuelve entera. El video terminado no cambia (eso lo
// cuidan las pruebas de la exportación).
//   1. La cuenta (medirVuelta), con un reloj de mentira: con vueltas de 16 ms no baja; de 40 ms, un escalón; de 60 ms,
//      dos; nunca sube; una pausa larga no cuenta; al parar se cuenta de nuevo.
//   2. De verdad, con la compu frenada 6 veces: baja de escalón, el lienzo se achica mientras suena y en pausa vuelve al
//      tamaño entero; sin frenar y en pausa, siempre entero.
//   PU=<puerto> node fluido.mjs
import * as playwright from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'; import { readFileSync } from 'node:fs';
import { carteles } from '/tmp/cartel.mjs';
const B = `http://localhost:${process.env.PU ?? '8791'}/index.html`;
let bien = 0, mal = 0; const ok = (q, c, x = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(x)?.slice(0, 600))); };
const U = ['UNO', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE'];
const eI = { id: 'e1', nombre: 'De prueba', titulo: '7 ideal', conDT: false, formacion: '2-3-1', equipos: [{ nombre: 'EQUIPO', anio: '', color: '#6CB4EE' }, {}], duelos: U.map((n) => ({ a: { nombre: n }, b: { nombre: '' } })) };
const CARA = 'data:image/jpeg;base64,' + readFileSync('/tmp/cam/cara.jpg').toString('base64');
const b = await playwright.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 393, height: 760 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }), p = await ctx.newPage(), err = [];
p.on('pageerror', (e) => err.push(String(e).slice(0, 200))); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource|Service Worker/.test(m.text()) && err.push('consola: ' + m.text().slice(0, 200)));
await carteles(p);
await ctx.addInitScript((a) => { if (!localStorage.getItem('pfc:ideal:ediciones')) { localStorage.setItem('pfc:ideal:ediciones', JSON.stringify([a])); localStorage.setItem('pfc:cargar-video:solo-sonido', '0'); } }, eI);
await p.goto(B + '#/ideal'); await p.waitForTimeout(400);
await p.evaluate(async (CARA) => { const R = await import('/js/rondas.js'); for (let k = 0; k < 7; k++) await R.guardarFoto(`ideal:e1:${k}:a`, CARA); }, CARA);
// Una ronda del 11 ideal con su video, por el camino de siempre: Cargar video, siete marcas y «Cortar el video».
await p.goto(B + '#/ideal/e1/video'); await p.waitForSelector('#fv-archivo', { state: 'attached' }); await p.setInputFiles('#fv-archivo', '/tmp/cam/camara.mov');
await p.waitForSelector('#fv-play', { timeout: 60000 }); await p.waitForTimeout(3000);
for (let i = 0; i < 7; i++) { await p.evaluate((t) => { document.getElementById('fv-video').currentTime = t; }, 2 + i * 2.5); await p.waitForTimeout(400); await p.locator('[data-dijo]').first().click().catch(() => {}); await p.waitForTimeout(250); }
await p.locator('#fv-cortar').click(); await p.waitForFunction(() => /\/camara$/.test(location.hash), null, { timeout: 60000 });
await p.waitForSelector('#cam-play', { timeout: 60000 }); await p.waitForTimeout(3500);
const lienzo = () => p.evaluate(async () => { const B = await import('/js/camara-base.js'), g = document.getElementById('cam-grafica'); return { ancho: g.width, entero: Math.min(1080, Math.max(360, Math.round(g.clientWidth * devicePixelRatio))), escalon: B.s.liviana ?? 0, suena: !B.s.video.paused }; });
const l0 = await lienzo();
ok('en pausa, la gráfica se pinta entera', l0.ancho === l0.entero && l0.escalon === 0 && !l0.suena && l0.entero > 500, l0);

// ---------- 1. La cuenta, con un reloj de mentira ----------
const cuenta = await p.evaluate(async () => { const G = await import('/js/camara-grafica.js'), B = await import('/js/camara-base.js'), s = B.s, real = performance.now.bind(performance); let t = 1000; performance.now = () => t;
    const correr = (paso, veces, suena = true) => { for (let i = 0; i < veces; i++) { t += paso; G.medirVuelta(suena); } return s.liviana ?? 0; };
    const sale = { escalones: B.LIVIANA };
    try { Object.assign(s, { liviana: 0, sonaba: false, vueltaAntes: t }); correr(16, 1); sale.rapida = correr(16, 60);           // 60 por segundo: no baja
        sale.media = correr(40, 13);                                                                                                // 25 por segundo: un escalón
        sale.mediaOtra = correr(40, 12);                                                                                            // sigue lenta: otro
        s.liviana = 0; sale.muyLenta = correr(60, 12);                                                                              // 16 por segundo: dos de una
        sale.noSube = correr(16, 120);                                                                                              // después va rápido: no vuelve a subir
        s.liviana = 0; sale.pausaLarga = correr(500, 30);                                                                           // otra pestaña, un salto: no cuenta
        s.liviana = 3; sale.tope = correr(80, 40);                                                                                  // no pasa del último
        s.liviana = 1; s.sinDibujar = false; correr(16, 1, false); sale.alParar = { pintaDeNuevo: s.sinDibujar === true, contadas: s.vueltasContadas };
        sale.ahoraEnPausa = B.livianaAhora(); correr(16, 1, true); // (el video sigue en pausa: entera)
    } finally { performance.now = real; Object.assign(s, { liviana: 0, sonaba: false, vueltasContadas: 0, vueltasSuma: 0, sinDibujar: true }); }
    return sale; });
ok('hay cuatro escalones, del entero para abajo', JSON.stringify(cuenta.escalones) === '[1,0.75,0.55,0.4]', cuenta.escalones);
ok('con la pantalla al día (60 por segundo) no baja', cuenta.rapida === 0, cuenta);
ok('si va lenta (25 por segundo) baja un escalón, y otro si sigue', cuenta.media === 1 && cuenta.mediaOtra === 2, cuenta);
ok('si va muy lenta (16 por segundo) baja dos de una', cuenta.muyLenta === 2, cuenta);
ok('después no vuelve a subir, aunque vaya rápido', cuenta.noSube === 2, cuenta);
ok('una pausa larga no cuenta como lenta', cuenta.pausaLarga === 0, cuenta);
ok('no pasa del último escalón', cuenta.tope === 3, cuenta);
ok('al parar se pinta de nuevo y se cuenta desde cero; en pausa va entera', cuenta.alParar.pintaDeNuevo && cuenta.alParar.contadas === 0 && cuenta.ahoraEnPausa === 1, cuenta);

// ---------- 2. De verdad, con la compu frenada ----------
const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
await p.evaluate(() => { document.getElementById('cam-video').currentTime = 1; }); await p.waitForTimeout(1200);
await p.locator('#cam-play').click(); await p.waitForTimeout(6000);
const l1 = await lienzo();
ok('frenada, mientras suena baja de escalón y el lienzo se achica', l1.suena && l1.escalon >= 1 && l1.ancho < l1.entero && l1.ancho >= 360, l1);
ok('y el lienzo mide lo de su escalón', Math.abs(l1.ancho - Math.max(360, Math.round(l1.entero * [1, 0.75, 0.55, 0.4][l1.escalon]))) <= 2, l1);
await p.locator('#cam-play').click(); await p.waitForTimeout(1500);
const l2 = await lienzo();
ok('en pausa vuelve entera, con el escalón recordado para la próxima', !l2.suena && l2.ancho === l2.entero && l2.escalon === l1.escalon, l2);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
ok('0 errores', err.length === 0, err);
console.log(`fluido: bien ${bien} · mal ${mal}`); await b.close();
