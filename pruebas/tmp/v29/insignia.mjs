// La insignia del equipo puede ser una foto cualquiera (PF, 29/12/2026: «estaría bueno que uno pueda poner una foto
// cualquiera. En este caso no va ni una bandera ni un escudo, sino la foto de alguien»). En el 11 ideal y el pan y queso:
//   1. En «El equipo» hay tres opciones: Bandera, Escudo y Foto. Con Foto, un círculo que lleva a «La foto del equipo»:
//      la misma pantalla que la de un jugador (subir o elegir de la biblioteca, y acomodarla), sin nombre ni placa.
//   2. La foto queda con las de la edición (el círculo y la entera), se ve en la vista previa y va en la ronda
//      (equipos[k]: tipo «foto», con la imagen adentro). «Traer lo que cambié» la lleva a una ronda ya guardada.
//   3. Volver a Bandera la saca de la ronda (la foto queda guardada por si se vuelve a Foto). Una edición de antes no cambia.
//   PU=<puerto> node insignia.mjs
import * as playwright from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { carteles } from '/tmp/cartel.mjs';
const B = `http://localhost:${process.env.PU ?? '8791'}/index.html`;
let bien = 0, mal = 0; const ok = (q, c, x = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(x)?.slice(0, 600))); };
const b = await playwright.chromium.launch();
const edicion = (p, juego) => p.evaluate((j) => JSON.parse(localStorage.getItem(`pfc:${j}:ediciones`))[0], juego);
const fotos = (p, id) => p.evaluate(async (id) => { const R = await import('/js/rondas.js'); return (await R.leerTodo()).fotos.map((f) => f.clave).filter((c) => c.includes(id)).sort(); }, id);
// La ronda que sale de la edición, como la arma la app.
const ronda = (p, juego) => p.evaluate(async (j) => { const G = await import('/js/panyqueso-guardado.js'); const ed = G.ediciones()[0]; const r = G.rondaDe(ed, await G.fotosDe(ed.id)); return r.equipos.map((e) => ({ tipo: e.tipo, img: String(e.img).slice(0, 22), largo: String(e.img).length })); }, juego);
for (const [nombre, W, H, dedo] of [['celular', 393, 852, true], ['compu', 1440, 900, false]]) {
    const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: W, height: H }, hasTouch: dedo, isMobile: dedo && W < 700 }), p = await ctx.newPage(), err = [];
    p.on('pageerror', (e) => err.push(String(e).slice(0, 200))); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource|Service Worker/.test(m.text()) && err.push('consola: ' + m.text().slice(0, 200)));
    await carteles(p); await p.goto(B + '#/ideal'); await p.waitForTimeout(400); await p.locator('[data-nueva], [data-nuevo]').first().click(); await p.waitForTimeout(600);
    const e0 = await edicion(p, 'ideal');
    ok(`${nombre}: tres opciones (Bandera, Escudo, Foto), con Bandera de entrada`, await p.evaluate(() => [...document.querySelectorAll('[data-tipo]')].map((c) => `${c.textContent}${c.classList.contains('activo') ? '*' : ''}`).join(' ')) === 'Bandera* Escudo Foto');
    ok(`${nombre}: una edición sin tocar no lleva nada nuevo`, !('foto' in e0.equipos[0]), e0.equipos[0]);
    const vista = () => p.evaluate(() => document.getElementById('pyq-vista').toDataURL().length + ':' + document.getElementById('pyq-vista').toDataURL().slice(-80));
    await p.locator('[data-tipo="0:foto"]').click(); await p.waitForTimeout(400);
    const e1 = await edicion(p, 'ideal');
    ok(`${nombre}: con Foto, queda anotado y aparece su círculo, vacío`, e1.equipos[0].foto === true && !e1.equipos[0].bandera && !e1.equipos[0].escudo && await p.locator('.pyq-insignia-foto a span').count() === 1 && await p.locator('[data-bandera], [data-escudo]').count() === 0, e1.equipos[0]);
    ok(`${nombre}: sin foto todavía, la ronda sale con el círculo de su color (sin imagen)`, JSON.stringify(await ronda(p, 'ideal')) === JSON.stringify([{ tipo: 'foto', img: '', largo: 0 }]), await ronda(p, 'ideal'));
    const antes = await vista();
    await p.locator('.pyq-insignia-foto a').click(); await p.waitForTimeout(600);
    ok(`${nombre}: el círculo lleva a «La foto del equipo», sin el nombre de la placa`, (await p.evaluate(() => location.hash)) === `#/ideal/${e0.id}/foto/equipo0/a` && (await p.locator('h1').textContent()) === 'La foto del equipo' && await p.locator('#pyq-foto-nombre').count() === 0 && await p.locator('#pyq-subir').count() === 1);
    await p.setInputFiles('#pyq-subir', '/tmp/cam/cara.jpg'); await p.waitForFunction(() => !document.querySelector('[data-sacar]')?.hidden, null, { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(600);
    ok(`${nombre}: la foto queda con las de la edición, el círculo y la entera`, JSON.stringify(await fotos(p, e0.id)) === JSON.stringify([`entera:ideal:${e0.id}:equipo0:a`, `ideal:${e0.id}:equipo0:a`]), await fotos(p, e0.id));
    await p.locator('#pyq-foto-listo').click(); await p.waitForTimeout(900);
    ok(`${nombre}: de vuelta en la edición, el círculo muestra la foto`, await p.locator('.pyq-insignia-foto a img').count() === 1 && (await p.evaluate(() => location.hash)) === `#/ideal/${e0.id}`);
    ok(`${nombre}: la vista previa cambió (la foto está en el cartel)`, (await vista()) !== antes);
    const r1 = await ronda(p, 'ideal');
    ok(`${nombre}: la ronda lleva la foto adentro`, r1[0].tipo === 'foto' && r1[0].img.startsWith('data:image/') && r1[0].largo > 2000, r1);
    // «Traer lo que cambié en la edición», para una ronda ya guardada con la insignia de antes.
    const trae = await p.evaluate(async () => { const G = await import('/js/panyqueso-guardado.js'); const ed = G.ediciones()[0]; const r = { ...G.rondaDe(ed, new Map()), id: 'r1', juego: 'ideal', edicion: ed.id }; const a = await G.aspectoDeOnce(r); return { antes: String(r.equipos[0].img).length, tipo: a.equipos[0].tipo, despues: String(a.equipos[0].img).slice(0, 11) }; });
    ok(`${nombre}: «Traer lo que cambié» le lleva la foto a una ronda ya guardada`, trae.antes === 0 && trae.tipo === 'foto' && trae.despues === 'data:image/', trae);
    // Volver a Bandera la saca de la ronda; la foto queda guardada y vuelve con Foto.
    await p.locator('[data-tipo="0:bandera"]').click(); await p.waitForTimeout(300);
    const r2 = await ronda(p, 'ideal');
    ok(`${nombre}: con Bandera, la ronda ya no lleva la foto`, !('foto' in (await edicion(p, 'ideal')).equipos[0]) && r2[0].tipo === 'bandera' && r2[0].largo === 0, r2);
    await p.locator('[data-tipo="0:foto"]').click(); await p.waitForTimeout(400);
    ok(`${nombre}: y al volver a Foto, sigue estando`, await p.locator('.pyq-insignia-foto a img').count() === 1 && (await ronda(p, 'ideal'))[0].largo > 2000);
    // El 11 ideal tiene un solo equipo: la del segundo no existe.
    await p.goto(B + `#/ideal/${e0.id}/foto/equipo1/b`); await p.waitForTimeout(500);
    ok(`${nombre}: en el 11 ideal no hay foto del segundo equipo`, await p.locator('#pyq-subir').count() === 0);
    // El pan y queso: los dos equipos.
    await p.goto(B + '#/panyqueso'); await p.waitForTimeout(400); await p.locator('[data-nueva], [data-nuevo]').first().click(); await p.waitForTimeout(600);
    const q0 = await edicion(p, 'panyqueso');
    ok(`${nombre}: en el pan y queso, los dos equipos tienen Foto`, await p.locator('[data-tipo$=":foto"]').count() === 2);
    await p.locator('[data-tipo="1:foto"]').click(); await p.waitForTimeout(300); await p.locator('.pyq-insignia-foto a').click(); await p.waitForTimeout(600);
    await p.setInputFiles('#pyq-subir', '/tmp/cam/cara.jpg'); await p.waitForFunction(() => !document.querySelector('[data-sacar]')?.hidden, null, { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(600);
    const rq = await ronda(p, 'panyqueso');
    ok(`${nombre}: la del segundo equipo va en su lugar, y el primero sigue con su bandera`, (await p.evaluate(() => location.hash)) === `#/panyqueso/${q0.id}/foto/equipo1/b` && rq[0].tipo === 'bandera' && rq[1].tipo === 'foto' && rq[1].largo > 2000, rq);
    ok(`${nombre}: 0 errores`, err.length === 0, err);
    await ctx.close();
}
console.log(`insignia: bien ${bien} · mal ${mal}`); await b.close();
