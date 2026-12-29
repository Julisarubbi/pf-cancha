// Deshacer y rehacer, en la ronda y en las ediciones (PF, 29/12/2026: «cuando uno edita, ya sea en la ronda como en la
// edición, debería estar la opción de volver para atrás, de deshacer, y de rehacer… capaz que sin querer muevo cuándo
// aparece un jugador, y para volver tengo que arrastrarlo todo»).
//   1. La ronda: «Deshacer» y «Rehacer» con su nombre a la vista (en el celular antes era un ícono solo, y «Rehacer» no
//      tenía botón), apagados al abrir; un cambio se deshace y se rehace. Dos cambios a la vez a la misma ronda no se pisan.
//   2. Las doce ediciones (¿Qué equipo falta?, ¿Quién es?, la transferencia, ¿Dónde jugaron juntos?, pan y queso, 11 ideal,
//      censo, Versus, Mano a mano, ¿Quién es más grande?, 5, 4, 3, 2, 1 y Calificá): los dos botones arriba a la derecha,
//      apagados al abrir (aunque la pantalla acomode algo sola); cambiar el nombre se deshace y se rehace.
//   3. El 11 ideal, a fondo: lo escrito seguido es un solo paso; dos cambios son dos pasos; después de deshacer, un cambio
//      nuevo borra lo que se podía rehacer; la pantalla queda donde estaba y la barra queda fija al bajar; un cambio desde
//      otra pantalla o una foto nueva hacen empezar de nuevo; con el teclado (Cmd + Z), fuera de un campo; hasta 60 pasos.
//   PU=<puerto> node pasos.mjs
import * as playwright from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'; import { readFileSync } from 'node:fs';
import { carteles } from '/tmp/cartel.mjs';
const B = `http://localhost:${process.env.PU ?? '8791'}/index.html`;
let bien = 0, mal = 0; const ok = (q, c, x = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(x)?.slice(0, 700))); };
const JUEGOS = ['falta', 'quien', 'pase', 'juntos', 'panyqueso', 'ideal', 'censo', 'versus', 'duelos', 'parejas', 'cuenta', 'calificar'];
const RONDA = (() => { const x = JSON.parse(readFileSync('/tmp/f343/ron/ideal-sin-dt.json', 'utf8')); return x.ronda ?? x; })();
const b = await playwright.chromium.launch();
const nueva = async (W, H, dedo) => { const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: W, height: H }, hasTouch: dedo, isMobile: dedo && W < 700 }), p = await ctx.newPage(), err = [];
    p.on('pageerror', (e) => err.push(String(e).slice(0, 200))); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource|Service Worker/.test(m.text()) && err.push('consola: ' + m.text().slice(0, 200)));
    await carteles(p); return { ctx, p, err }; };
const crear = async (p, j) => { await p.goto(B + '#/x'); await p.goto(B + '#/' + j); await p.waitForTimeout(700);
    const nombre = p.locator('#falta-nueva-nombre'), boton = p.locator('[data-nueva], [data-nuevo], #falta-nueva').first();
    if (await nombre.count()) { await nombre.fill('De muestra'); await p.locator('button', { hasText: '+ Crear' }).first().click({ timeout: 3000 }); } else await boton.click({ timeout: 3000 });
    await p.waitForTimeout(1200); };
const botones = (p) => p.evaluate(() => ({ hay: document.querySelectorAll('.pasos-ed').length, atras: !document.querySelector('[data-paso="atras"]')?.disabled, adelante: !document.querySelector('[data-paso="adelante"]')?.disabled }));
const CAMPO = '.pagina input[type="text"], .pagina input:not([type])';

for (const [donde, W, H, dedo] of [['celular', 393, 760, true], ['compu', 1440, 900, false]]) {
    // ---------- 1. La ronda ----------
    { const { ctx, p, err } = await nueva(W, H, dedo); await p.goto(B); await p.waitForTimeout(300);
    await p.evaluate(async (r) => { const R = await import('/js/rondas.js'); await R.guardarRonda(r, null); }, RONDA);
    await p.goto(B + '#/rondas/' + encodeURIComponent(RONDA.id)); await p.waitForTimeout(2200);
    const est = () => p.evaluate(async (id) => { const R = await import('/js/rondas.js'); const r = (await R.leerTodo()).rondas.find((x) => x.id === id); return { atras: !document.getElementById('ronda-deshacer').disabled, adelante: !document.getElementById('ronda-rehacer').disabled, t: r.aciertos[0].momento }; }, RONDA.id);
    const a0 = await est();
    const vista = await p.evaluate(() => ['ronda-deshacer', 'ronda-rehacer'].map((id) => { const x = document.getElementById(id), s = x.querySelector('span').getBoundingClientRect(), c = x.getBoundingClientRect(); return { texto: x.textContent.trim(), seVe: s.width > 20 && s.height > 8, y: Math.round(c.top), der: Math.round(c.right), alto: Math.round(c.height) }; }));
    ok(`${donde}, la ronda: «Deshacer» y «Rehacer», con su nombre a la vista y en el mismo renglón`, vista[0].texto === 'Deshacer' && vista[1].texto === 'Rehacer' && vista.every((v) => v.seVe && v.der <= W) && vista[0].y === vista[1].y && (!dedo || vista.every((v) => v.alto >= 40)), vista);
    ok(`${donde}, la ronda: al abrir, los dos apagados`, !a0.atras && !a0.adelante, a0);
    await p.locator('button:has-text("Poner acá")').nth(2).click(); await p.waitForTimeout(500);
    const a1 = await est(); ok(`${donde}, la ronda: después de un cambio se puede deshacer`, a1.atras && !a1.adelante && a1.t !== a0.t, a1);
    await p.locator('#ronda-deshacer').click(); await p.waitForTimeout(600);
    const a2 = await est(); ok(`${donde}, la ronda: «Deshacer» lo vuelve, y ahora se puede rehacer`, !a2.atras && a2.adelante && a2.t === a0.t, a2);
    await p.locator('#ronda-rehacer').click(); await p.waitForTimeout(600);
    const a3 = await est(); ok(`${donde}, la ronda: «Rehacer» lo trae de nuevo`, a3.atras && !a3.adelante && a3.t === a1.t, a3);
    // Tres cambios a la vez a la misma ronda: quedan los tres.
    const juntos = await p.evaluate(async (id) => { const R = await import('/js/rondas.js'); await Promise.all([R.cambiarRonda(id, { pruebaA: 1 }), R.cambiarRonda(id, { pruebaB: 2 }), R.cambiarRonda(id, { pruebaC: 3 })]); const r = (await R.leerTodo()).rondas.find((x) => x.id === id); return [r.pruebaA, r.pruebaB, r.pruebaC, r.aciertos.length]; }, RONDA.id);
    ok(`${donde}, la ronda: tres cambios a la vez no se pisan`, JSON.stringify(juntos.slice(0, 3)) === '[1,2,3]' && juntos[3] === RONDA.aciertos.length, juntos);
    ok(`${donde}, la ronda: 0 errores`, err.length === 0, err); await ctx.close(); }

    // ---------- 2. Las doce ediciones ----------
    { const { ctx, p, err } = await nueva(W, H, dedo);
    for (const j of JUEGOS) {
        await crear(p, j);
        const e0 = await botones(p), campo = () => p.locator(CAMPO).first(), antes = await campo().inputValue();
        await campo().fill('Otro nombre'); await campo().blur(); await p.waitForTimeout(1100);
        const e1 = await botones(p);
        await p.locator('[data-paso="atras"]').click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(600);
        const v1 = await campo().inputValue(), e2 = await botones(p);
        await p.locator('[data-paso="adelante"]').click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(600);
        const v2 = await campo().inputValue(), e3 = await botones(p);
        ok(`${donde}, ${j}: los dos botones, apagados al abrir`, e0.hay === 1 && !e0.atras && !e0.adelante, e0);
        ok(`${donde}, ${j}: cambiar el nombre se deshace y se rehace`, e1.atras && !e1.adelante && v1 === antes && !e2.atras && e2.adelante && v2 === 'Otro nombre' && e3.atras && !e3.adelante, { antes, e1, v1, e2, v2, e3 });
        const caja = await p.evaluate(() => { const c = document.querySelector('.pasos-ed').getBoundingClientRect(), a = document.querySelector('.arriba').getBoundingClientRect(); return { der: Math.round(c.right), adentro: c.top >= a.top - 1 && c.bottom <= a.bottom + 1, ancho: document.documentElement.scrollWidth, botones: [...document.querySelectorAll('.pasos-ed button')].map((x) => Math.round(Math.min(x.getBoundingClientRect().width, x.getBoundingClientRect().height))) }; });
        ok(`${donde}, ${j}: van en la barra de arriba, a la derecha, sin ensanchar la página y cómodos para el dedo`, caja.adentro && caja.der <= W && caja.ancho <= W && caja.botones.every((x) => x >= 38), caja);
    }
    // Fuera de la pantalla de una edición no hay botones.
    for (const h of ['#/', '#/ideal', '#/rondas', '#/taller']) { await p.goto(B + h); await p.waitForTimeout(500); ok(`${donde}: en ${h} no hay botones de deshacer de edición`, (await botones(p)).hay === 0); }
    ok(`${donde}, las ediciones: 0 errores`, err.length === 0, err); await ctx.close(); }

    // ---------- 3. El 11 ideal, a fondo ----------
    { const { ctx, p, err } = await nueva(W, H, dedo); await crear(p, 'ideal');
    const id = await p.evaluate(() => JSON.parse(localStorage.getItem('pfc:ideal:ediciones'))[0].id);
    const ed = () => p.evaluate(() => { const e = JSON.parse(localStorage.getItem('pfc:ideal:ediciones'))[0]; return { nombre: e.nombre, titulo: e.titulo, formacion: e.formacion, equipo: e.equipos[0].nombre }; });
    const atras = async () => { await p.locator('[data-paso="atras"]').click(); await p.waitForTimeout(500); }, adelante = async () => { await p.locator('[data-paso="adelante"]').click(); await p.waitForTimeout(500); };
    const e0 = await ed();
    // Lo escrito seguido, letra por letra, es un solo paso.
    await p.locator('#pyq-titulo').click(); await p.keyboard.type('Los mejores', { delay: 60 }); await p.locator('#pyq-titulo').blur(); await p.waitForTimeout(1100);
    const e1 = await ed(); await atras(); const e2 = await ed();
    ok(`${donde}, ideal: lo escrito seguido se deshace de una`, /mejores/i.test(e1.titulo) && e2.titulo === e0.titulo && !(await botones(p)).atras, { e0, e1, e2 });
    await adelante();
    // Dos cambios separados son dos pasos.
    await p.locator('[data-formacion="4-4-2"]').click(); await p.waitForTimeout(1100); await p.locator('[data-formacion="3-5-2"]').click(); await p.waitForTimeout(1100);
    const f0 = (await ed()).formacion; await atras(); const f1 = (await ed()).formacion; await atras(); const f2 = (await ed()).formacion;
    ok(`${donde}, ideal: dos cambios son dos pasos`, f0 === '3-5-2' && f1 === '4-4-2' && f2 === e0.formacion, [f0, f1, f2]);
    ok(`${donde}, ideal: lo que se ve es lo guardado (el chip de la formación)`, await p.evaluate((f) => document.querySelector(`[data-formacion="${f}"]`)?.classList.contains('activo') ?? null, f2) !== false);
    // Después de deshacer, un cambio nuevo borra lo que se podía rehacer.
    ok(`${donde}, ideal: después de deshacer se puede rehacer`, (await botones(p)).adelante);
    await p.locator('[data-formacion="3-4-3"]').click(); await p.waitForTimeout(1100);
    const g = await botones(p); ok(`${donde}, ideal: un cambio nuevo borra lo que se podía rehacer`, g.atras && !g.adelante && (await ed()).formacion === '3-4-3', g);
    // La pantalla queda donde estaba, con la barra fija arriba.
    await p.evaluate(() => window.scrollTo(0, 420)); await p.waitForTimeout(300);
    const y0 = await p.evaluate(() => ({ y: Math.round(scrollY), barra: Math.round(document.querySelector('.arriba').getBoundingClientRect().top), caja: Math.round(document.querySelector('.pasos-ed').getBoundingClientRect().top) }));
    ok(`${donde}, ideal: al bajar, la barra con los botones queda fija arriba`, y0.y > 300 && y0.barra === 0 && y0.caja >= 0 && y0.caja < 20, y0);
    await atras(); await p.waitForTimeout(300);
    const y1 = await p.evaluate(() => Math.round(scrollY)); ok(`${donde}, ideal: al deshacer, la pantalla queda donde estaba`, Math.abs(y1 - y0.y) <= 4 && (await ed()).formacion === e0.formacion, [y0.y, y1]);
    // Un cambio desde otra pantalla (el nombre en la placa, en la pantalla de la foto) hace empezar de nuevo.
    await p.evaluate(() => window.scrollTo(0, 0)); await p.locator('[data-formacion="4-4-2"]').click(); await p.waitForTimeout(1100);
    ok(`${donde}, ideal: hay un paso antes de ir a la foto`, (await botones(p)).atras);
    await p.goto(B + `#/ideal/${id}/foto/0/a`); await p.waitForTimeout(700);
    ok(`${donde}, ideal: en la pantalla de la foto no están los botones`, (await botones(p)).hay === 0);
    await p.locator('#pyq-foto-nombre').fill('ARQUERO'); await p.locator('#pyq-foto-nombre').blur(); await p.waitForTimeout(700);
    await p.locator('#pyq-foto-listo').click(); await p.waitForTimeout(900);
    const h = await botones(p); ok(`${donde}, ideal: lo cambiado en otra pantalla hace empezar de nuevo`, h.hay === 1 && !h.atras && !h.adelante, h);
    // Una foto nueva también: lo de antes apuntaba a las fotos de antes.
    await p.locator('[data-formacion="3-5-2"]').click(); await p.waitForTimeout(1100); ok(`${donde}, ideal: hay un paso antes de la foto`, (await botones(p)).atras);
    await p.evaluate(async (id) => { const R = await import('/js/rondas.js'); await R.guardarFoto(`ideal:${id}:1:a`, 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg=='); }, id); await p.waitForTimeout(300);
    const k = await botones(p); ok(`${donde}, ideal: al cambiar una foto, se empieza de nuevo`, !k.atras && !k.adelante, k);
    // Con el teclado, en la compu: fuera de un campo deshace la edición; adentro de un campo, no la toca.
    if (!dedo) { await p.waitForTimeout(1600); await p.locator('[data-formacion="4-3-3"]').click(); await p.waitForTimeout(1100); const antes = (await ed()).formacion;
        await p.locator('#pyq-titulo').focus(); await p.keyboard.press('Meta+z'); await p.waitForTimeout(400); const enCampo = (await ed()).formacion;
        await p.locator('#pyq-titulo').blur(); await p.locator('h2, .rotulo').first().click({ force: true }).catch(() => {}); await p.keyboard.press('Meta+z'); await p.waitForTimeout(600); const fuera = (await ed()).formacion;
        await p.keyboard.press('Meta+Shift+z'); await p.waitForTimeout(600); const otra = (await ed()).formacion;
        ok(`${donde}, ideal: Cmd + Z deshace fuera de un campo (adentro no) y con Shift rehace`, antes === '4-3-3' && enCampo === '4-3-3' && fuera === '3-5-2' && otra === '4-3-3', [antes, enCampo, fuera, otra]); }
    // Con el aviso de versión nueva en la barra, los botones siguen a la vista y entran (el nombre del juego se esconde).
    const conAviso = await p.evaluate(() => { const a = document.querySelector('.arriba'); a.classList.add('con-version'); a.insertAdjacentHTML('beforeend', '<button class="version-nueva" id="vn"><span>Versión nueva</span><b>Actualizar</b></button>');
        const c = document.querySelector('.pasos-ed').getBoundingClientRect(), v = document.getElementById('vn').getBoundingClientRect(), sale = { caja: c.width > 60 && c.height > 30, der: Math.round(Math.max(c.right, v.right)), ancho: document.documentElement.scrollWidth, aviso: v.width > 60 };
        document.getElementById('vn').remove(); a.classList.remove('con-version'); return sale; });
    ok(`${donde}, ideal: con el aviso de versión nueva, los botones siguen a la vista y todo entra`, conAviso.caja && conAviso.aviso && conAviso.der <= W && conAviso.ancho <= W, conAviso);
    // Hasta 60 pasos: con un reloj de mentira, 70 cambios separados (después de tocar la pantalla: sin tocar nada no hay pasos).
    await p.mouse.click(3, 300);
    const tope = await p.evaluate(async () => { const P = await import('/js/pasos-edicion.js'), real = performance.now.bind(performance); let t = real() + 5000; performance.now = () => t; let veces = 0;
        try { const k = 'pfc:ideal:ediciones'; for (let i = 0; i < 70; i++) { t += 2000; const l = JSON.parse(localStorage.getItem(k)); l[0].nombre = `Paso ${i}`; P.guardarEdicionesConPasos(k, l); }
            while (P.deshacerEdicion() && veces < 100) veces++; } finally { performance.now = real; }
        return { veces, nombre: JSON.parse(localStorage.getItem('pfc:ideal:ediciones'))[0].nombre }; });
    ok(`${donde}, ideal: guarda hasta 60 pasos`, tope.veces === 60 && tope.nombre === 'Paso 9', tope);
    ok(`${donde}, ideal a fondo: 0 errores`, err.length === 0, err); await ctx.close(); }
}
console.log(`pasos: bien ${bien} · mal ${mal}`); await b.close();
