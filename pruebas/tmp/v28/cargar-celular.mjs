// Cargar video en el celular: todo lo de marcar, a mano (PF, 28/12/2026: «es poco práctico para ubicar a los jugadores,
// están muy abajo»; «no me daba la opción nunca de ver el video»). Con la pantalla de un iPhone con las barras de Safari
// (393 × 660 a la vista), en el 11 ideal y en el pan y queso:
//   1. El interruptor Video | Solo el sonido: uno elegido, el otro se toca y cambia; se acuerda.
//   2. La línea de tiempo queda fija arriba al bajar, con los cinco botones en un renglón, de 44 o más.
//   3. Lo de marcar va antes que «Así va quedando», y con la línea arriba entran en la pantalla «Ahora va», LO DIJO y
//      todos los de «¿Dijo a otro?» (en el 11 ideal, con 7 jugadores y el DT).
//   4. Nada se sale a lo ancho, las teclas de los atajos no se ven (en el celular no hay teclado), y 0 errores.
// En la compu y el iPad queda como estaba: «Así va quedando» a la izquierda de los pasos.
//   PU=<puerto> node cargar-celular.mjs
import * as playwright from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { carteles } from '/tmp/cartel.mjs';
const B = `http://localhost:${process.env.PU ?? '8791'}/index.html`;
let bien = 0, mal = 0; const ok = (q, c, x = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(x)?.slice(0, 600))); };
const U = ['JOACO LÓPEZ', 'COSCU', 'PIMPEANO', 'LA COBRA', 'MOMO', 'DAVOO XENEIZE', 'COKER'];
const eI = { id: 'e1', nombre: 'De prueba', titulo: '7 ideal', conDT: true, dt: { a: { nombre: 'MARKITO NAVAJA' }, b: { nombre: '' } }, formacion: '2-3-1', equipos: [{ nombre: '', anio: '', color: '#6CB4EE' }, {}], duelos: U.map((n) => ({ a: { nombre: n }, b: { nombre: '' } })) };
const eP = { id: 'e1', nombre: 'De prueba', formacion: '2-3-1', pares: 2, equipos: [{ nombre: 'UNO', anio: '', color: '#6CB4EE' }, { nombre: 'DOS', anio: '', color: '#E63946' }], duelos: U.map((n, i) => ({ a: { nombre: n }, b: { nombre: `RIVAL ${i + 1}` } })) };
const b = await playwright.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const abrir = async (W, H, dedo, juego, solo = true) => { const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: W, height: H }, hasTouch: dedo, isMobile: dedo && W < 700 }), p = await ctx.newPage(), err = [];
    p.on('pageerror', (e) => err.push(String(e).slice(0, 200))); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource|Service Worker/.test(m.text()) && err.push('consola: ' + m.text().slice(0, 200)));
    await carteles(p);
    await ctx.addInitScript(([eI, eP, solo]) => { if (localStorage.getItem('pfc:ideal:ediciones')) return; localStorage.setItem('pfc:ideal:ediciones', JSON.stringify([eI])); localStorage.setItem('pfc:panyqueso:ediciones', JSON.stringify([eP])); localStorage.setItem('pfc:cargar-video:solo-sonido', solo ? '1' : '0'); }, [eI, eP, solo]);
    await p.goto(B + `#/${juego}/e1/video`); await p.waitForSelector('#fv-archivo', { state: 'attached' }); await p.setInputFiles('#fv-archivo', '/tmp/vert.mp4');
    await p.waitForSelector('#fv-play', { timeout: 30000 }); await p.waitForTimeout(2800); return { ctx, p, err }; };
const cajas = (p) => p.evaluate(() => { const r = (q) => { const e = document.querySelector(q); if (!e) return null; const x = e.getBoundingClientRect(); return { arriba: Math.round(x.top), abajo: Math.round(x.bottom), alto: Math.round(x.height), ancho: Math.round(x.width) }; };
    return { linea: r('.cat-linea'), marcar: r('.fv-s-marcar'), tablero: r('.fv-s-tablero'), guardar: r('.fv-s-guardar'), ahora: r('#fv-ahora'),
        fila: [...document.querySelectorAll('.cat-transporte > [data-saltar], #fv-play')].map((e) => e.getBoundingClientRect()).map((x) => ({ y: Math.round(x.top), alto: Math.round(x.height), ancho: Math.round(x.width) })),
        // Los botones de marcar: en el 11 ideal, LO DIJO y los de «¿Dijo a otro?» (los amarillos de la cámara van después).
        abajoDeMarcar: Math.max(0, ...[...document.querySelectorAll('#fv-libre [data-dijo], .fv-s-marcar .cat-botones:not(.pyq-camaras) .cat-categoria')].map((e) => Math.round(e.getBoundingClientRect().bottom))),
        cuantos: new Set(document.querySelectorAll('#fv-libre [data-dijo], .fv-s-marcar .cat-botones:not(.pyq-camaras) .cat-categoria')).size,
        chicos: [...document.querySelectorAll('.pyq-otros .chip, .fv-modo .chip')].map((e) => e.getBoundingClientRect()).filter((x) => x.height < 40).length,
        ancho: document.documentElement.scrollWidth - innerWidth, alto: innerHeight }; });

for (const juego of ['ideal', 'panyqueso']) {
    const { ctx, p, err } = await abrir(393, 660, true, juego);
    // 1. El interruptor.
    const modo = () => p.evaluate(() => ({ chips: [...document.querySelectorAll('.fv-modo .chip')].map((c) => `${c.textContent}${c.classList.contains('activo') ? '*' : ''}${c.dataset.accion ? '>' : ''}`).join(' | '), sonido: Boolean(document.querySelector('.fv-solo-sonido')), video: Boolean(document.getElementById('fv-video')) }));
    const m0 = await modo();
    ok(`${juego}: el interruptor muestra «Solo el sonido» elegido y «Video» para tocar`, m0.chips === 'Video> | Solo el sonido*' && m0.sonido && !m0.video, m0);
    ok(`${juego}: con el sonido leído, no queda el cartel grande`, await p.evaluate(() => { const c = document.querySelector('.fv-solo-sonido'); return c && getComputedStyle(c).display === 'none'; }));
    await p.locator('.fv-modo [data-accion="ver"]').click(); await p.waitForTimeout(900);
    const m1 = await modo();
    ok(`${juego}: al tocar «Video» se ve el video, y se acuerda`, m1.chips === 'Video* | Solo el sonido>' && m1.video && !m1.sonido && await p.evaluate(() => localStorage.getItem('pfc:cargar-video:solo-sonido')) === '0', m1);
    ok(`${juego}: tocar el que ya está elegido no cambia nada`, await p.locator('.fv-modo .chip.activo').click().then(() => p.waitForTimeout(300)).then(modo).then((m) => m.chips === m1.chips));
    await p.locator('.fv-modo [data-accion="ver"]').click(); await p.waitForTimeout(900);
    ok(`${juego}: y vuelve a «Solo el sonido»`, (await modo()).chips === m0.chips);
    // 2 y 3. El orden y la línea fija.
    const c0 = await cajas(p);
    ok(`${juego}: lo de marcar va antes que «Así va quedando», y guardar al final`, c0.marcar.arriba < c0.tablero.arriba && c0.tablero.arriba < c0.guardar.arriba, c0);
    ok(`${juego}: Reproducir y los saltos, en un solo renglón, de 44 o más`, c0.fila.length === 5 && new Set(c0.fila.map((f) => f.y)).size === 1 && c0.fila.every((f) => f.alto >= 44 && f.ancho >= 44), c0.fila);
    ok(`${juego}: los botones de elegir y del interruptor, de 40 o más`, c0.chicos === 0, c0.chicos);
    await p.evaluate(() => scrollTo(0, document.querySelector('.cat-linea').offsetTop)); await p.waitForTimeout(250);
    const c1 = await cajas(p);
    ok(`${juego}: con la línea arriba, entran en la pantalla «Ahora va» y todos los botones de marcar (${c1.cuantos})`, c1.linea.arriba === 0 && c1.ahora.arriba >= c1.linea.abajo - 1 && c1.cuantos >= (juego === 'ideal' ? 8 : 2) && c1.abajoDeMarcar <= c1.alto, { linea: c1.linea, ahora: c1.ahora, abajo: c1.abajoDeMarcar, alto: c1.alto, cuantos: c1.cuantos });
    await p.evaluate(() => scrollBy(0, 420)); await p.waitForTimeout(250);
    const c2 = await cajas(p);
    ok(`${juego}: al bajar, la línea de tiempo sigue arriba, fija`, c2.linea.arriba === 0 && c2.marcar.arriba < 0, c2.linea);
    ok(`${juego}: la línea no pasa de la mitad de la pantalla`, c2.linea.alto <= c2.alto / 2, c2.linea);
    // Desde ahí se puede marcar y reproducir sin subir.
    await p.evaluate(() => scrollTo(0, document.querySelector('.cat-linea').offsetTop)); await p.waitForTimeout(200);
    await p.locator('#fv-play').click(); await p.waitForTimeout(600); await p.locator('#fv-play').click();
    const antes = await p.locator('#fv-marcas button').count();
    await p.locator(juego === 'ideal' ? '[data-dijo]' : '.fv-s-marcar .cat-botones .cat-categoria').first().click(); await p.waitForTimeout(400);
    ok(`${juego}: se marca desde ahí, sin subir ni bajar`, await p.locator('#fv-marcas button').count() === antes + 1, antes);
    // La explicación: en un renglón, y al tocarla se lee entera.
    const h = () => p.evaluate(() => document.querySelector('.fv-s-marcar > h2').getBoundingClientRect().height);
    const corto = await h(); await p.locator('.fv-s-marcar > h2').click(); await p.waitForTimeout(150); const largo = await h();
    ok(`${juego}: la explicación va recortada y al tocarla se lee entera`, corto <= 24 && largo > corto, [corto, largo]);
    ok(`${juego}: nada se sale a lo ancho`, c0.ancho <= 0 && c2.ancho <= 0, [c0.ancho, c2.ancho]);
    // En el celular no hay teclado: las teclas de los atajos no se ven.
    const teclas = await p.evaluate(() => ({ hay: document.querySelectorAll('#app kbd').length, seVen: [...document.querySelectorAll('#app kbd')].filter((k) => k.getBoundingClientRect().width > 0).length }));
    ok(`${juego}: las teclas de los atajos no se ven (${teclas.hay} escondidas)`, teclas.hay > 0 && teclas.seVen === 0, teclas);
    ok(`${juego}: 0 errores`, err.length === 0, err);
    await ctx.close();
}
// En la compu y el iPad parado, como estaba: sin línea fija; en la compu, «Así va quedando» a la izquierda de los pasos.
// (La Mac de PF abre una ventana de 1152 × 560: es baja, pero tiene teclado.)
for (const [nombre, W, H, dedo] of [['compu', 1440, 900, false], ['la Mac, 1152 × 560', 1152, 560, false], ['iPad parado', 820, 1180, true]]) {
    const { ctx, p, err } = await abrir(W, H, dedo, 'ideal', false);
    const d = await p.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(); return { fija: getComputedStyle(document.querySelector('.cat-linea')).position, tablero: Math.round(r('.fv-s-tablero').left), marcar: Math.round(r('.fv-s-marcar').left), tArriba: Math.round(r('.fv-s-tablero').top), mArriba: Math.round(r('.fv-s-marcar').top), largo: getComputedStyle(document.querySelector('.fv-largo')).display, modo: [...document.querySelectorAll('.fv-modo .chip')].map((c) => `${c.textContent}${c.classList.contains('activo') ? '*' : ''}`).join(' | '), ancho: document.documentElement.scrollWidth - innerWidth }; });
    ok(`${nombre}: la línea de tiempo no queda fija y los rótulos van enteros`, d.fija !== 'sticky' && d.largo !== 'none', d);
    ok(`${nombre}: «Así va quedando» sigue ${W >= 960 ? 'a la izquierda de' : 'arriba de'} los pasos`, W >= 960 ? d.tablero < d.marcar : d.tArriba < d.mArriba, d);
    ok(`${nombre}: tiene el interruptor, con «Video» elegido`, d.modo === 'Video* | Solo el sonido' && d.ancho <= 0, d);
    ok(`${nombre}: las teclas de los atajos se siguen viendo`, await p.evaluate(() => [...document.querySelectorAll('.fv-s-marcar kbd')].filter((k) => k.getBoundingClientRect().width > 0).length) > 0);
    ok(`${nombre}: 0 errores`, err.length === 0, err);
    await ctx.close();
}
console.log(`cargar en el celular: bien ${bien} · mal ${mal}`); await b.close();
