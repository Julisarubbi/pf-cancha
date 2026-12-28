// El 11 ideal: cambiar en qué orden los nombra y pasar a un jugador a otro puesto (PF, 28/12/2026: «quiero poder modificar
// el orden de los jugadores»; las dos cosas).
//   1. El orden, en el motor: sin elegir nada es el de siempre en todas las formaciones; uno elegido vale si nombra cada
//      lugar una vez; el DT sigue al final; uno que no vale (de otra formación) no se usa.
//   2. En la edición, en el celular, el iPad y la compu: «Cambiar el orden», las flechas, lo que queda guardado, «Volver
//      al orden de siempre», y que al cambiar de formación vuelva el de siempre. Una edición sin tocar queda como las de antes.
//   3. «Cambiar de puesto»: el nombre y las dos fotos (la recortada y la entera) pasan al otro lugar; con uno vacío y con
//      un suplente también.
//   4. En la cancha: espera primero al 1 del orden elegido, y la ronda que se guarda lo lleva.
//   5. El pan y queso no lo trae.
//   PU=<puerto> node orden.mjs
import * as playwright from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'; import { readFileSync } from 'node:fs';
import { carteles } from '/tmp/cartel.mjs';
const B = `http://localhost:${process.env.PU ?? '8791'}/index.html`;
let bien = 0, mal = 0; const ok = (q, c, x = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(x)?.slice(0, 700))); };
const CARA = 'data:image/jpeg;base64,' + readFileSync('/tmp/cam/cara.jpg').toString('base64');
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
// Con el micrófono falso de Chromium, como en la cancha.
const b = await playwright.chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
const abrir = async (W, H, dedo) => { const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: W, height: H }, hasTouch: dedo, isMobile: dedo && W < 700, permissions: ['microphone'] }), p = await ctx.newPage(), err = [];
    p.on('pageerror', (e) => err.push(String(e).slice(0, 200))); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource|Service Worker/.test(m.text()) && err.push('consola: ' + m.text().slice(0, 200)));
    await carteles(p); await p.goto(B + '#/ideal'); await p.waitForTimeout(500); return { ctx, p, err }; };
const edicion = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('pfc:ideal:ediciones'))[0]);
const numeros = (p) => p.evaluate(() => [...document.querySelectorAll('.pyq-orden-fila')].map((f) => `${f.querySelector('.pyq-orden-num').textContent}:${f.dataset.filaOrden}`).join(' '));
const rotulos = (p) => p.evaluate(() => [...document.querySelectorAll('.pyq-duelo .pyq-lugar')].map((x) => x.firstChild.textContent.trim()));
const fotosDe = (p, id) => p.evaluate(async (id) => { const R = await import('/js/rondas.js'); return Object.fromEntries((await R.leerTodo()).fotos.filter((f) => f.clave.includes(id)).map((f) => [f.clave.replace(`ideal:${id}:`, ''), f.foto instanceof Blob ? f.foto.size : String(f.foto).length])); }, id);

// ---------- 1. El motor ----------
{ const { ctx, p, err } = await abrir(1240, 800, false);
const m = await p.evaluate(async () => { const I = await import('/js/ideal-video.js'), V = await import('/js/panyqueso-video.js'), sale = {};
    // El de siempre, calculado acá como se calculó siempre: el arquero, cada línea de atrás para adelante y de derecha a izquierda.
    sale.siempre = Object.keys(V.FORMACIONES_PYQ).every((f) => { const L = V.FORMACIONES_PYQ[f].lugares, viejo = L.map((_, i) => i).sort((a, c) => L[a].v - L[c].v || L[c].u - L[a].u);
        return I.ordenIdeal({ formacion: f }).join() === viejo.join() && I.ordenIdeal({ formacion: f, conDT: true }).join() === [...viejo, L.length].join() && I.ordenDeSiempre({ formacion: f }).join() === viejo.join(); });
    const o = [6, 5, 4, 3, 2, 1, 0];
    sale.elegido = I.ordenIdeal({ formacion: '2-3-1', orden: o }).join(); sale.conDT = I.ordenIdeal({ formacion: '2-3-1', orden: o, conDT: true }).join();
    sale.noVale = [[0, 1, 2], [0, 0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 7], 'x', null, [0, 1, 2, 3, 4, 5, 6.5]].map((x) => I.ordenIdeal({ formacion: '2-3-1', orden: x }).join() === I.ordenDeSiempre({ formacion: '2-3-1' }).join());
    // A quién espera la cámara y quiénes son todos, con el orden elegido.
    const r = { formacion: '2-3-1', orden: o, duelos: Array.from({ length: 7 }, () => ({ a: { nombre: 'X' } })) };
    sale.espera = [I.esperaIdeal(r, new Set()), I.esperaIdeal(r, new Set([6])), I.esperaIdeal(r, new Set([6, 5, 4]))].join(); sale.todos = I.todosIdeal(r).join();
    return sale; });
ok('motor: sin elegir nada, el orden de siempre en todas las formaciones (con y sin DT)', m.siempre);
ok('motor: el orden elegido se usa, y el DT sigue al final', m.elegido === '6,5,4,3,2,1,0' && m.conDT === '6,5,4,3,2,1,0,7', m);
ok('motor: un orden que no vale no se usa (6 casos)', m.noVale.every(Boolean), m.noVale);
ok('motor: la cámara espera al que sigue en el orden elegido', m.espera === '6,5,3' && m.todos === '6,5,4,3,2,1,0', m);
ok('motor: 0 errores', err.length === 0, err); await ctx.close(); }

// ---------- 2 y 3. La edición ----------
for (const [nombre, W, H, dedo] of [['celular', 393, 852, true], ['iPad parado', 820, 1180, true], ['compu', 1440, 900, false]]) {
    const { ctx, p, err } = await abrir(W, H, dedo);
    await p.locator('[data-nueva], [data-nuevo]').first().click(); await p.waitForTimeout(600);
    await p.locator('[data-formacion="2-3-1"]').click(); await p.waitForTimeout(300);
    const NOMBRES = ['Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco', '', 'Siete']; // en el orden de siempre; el sexto, vacío
    for (let i = 0; i < 7; i++) await p.locator('.pyq-duelo [data-nombre]').nth(i).fill(NOMBRES[i]);
    const e0 = await edicion(p), siempre = await p.evaluate(async () => (await import('/js/ideal-video.js')).ordenDeSiempre({ formacion: '2-3-1' }));
    ok(`${nombre}: una edición sin tocar el orden queda como las de antes (sin «orden»)`, !('orden' in e0) && e0.formacion === '2-3-1', Object.keys(e0));
    const rot0 = await rotulos(p);
    ok(`${nombre}: la lista arranca en el orden de siempre`, rot0[0] === 'Arquero' && rot0.at(-2) === 'Delantero' && rot0.at(-1) === 'DT', rot0);
    // Abre «Cambiar el orden».
    ok(`${nombre}: está «Cambiar el orden»`, (await p.locator('[data-ordenar]').textContent()) === 'Cambiar el orden');
    await p.locator('[data-ordenar]').click(); await p.waitForTimeout(250);
    ok(`${nombre}: cada jugador con su número, el DT sin número y sin botones`, await numeros(p) === [...siempre.map((k, i) => `${i + 1}:${k}`), 'DT:dt'].join(' ') && await p.locator('[data-fila-orden="dt"] button').count() === 0, await numeros(p));
    ok(`${nombre}: el primero no sube y el último no baja`, await p.locator(`[data-orden="${siempre[0]}|-1"]`).isDisabled() && await p.locator(`[data-orden="${siempre[6]}|1"]`).isDisabled() && await p.locator(`[data-orden="${siempre[0]}|1"]`).isEnabled());
    // Lo que se toca mide lo que pide el dedo (44 o más), y nada se sale de la pantalla.
    const medidas = await p.evaluate(() => ({ chicos: [...document.querySelectorAll('.pyq-orden button, [data-ordenar]')].map((x) => x.getBoundingClientRect()).filter((r) => r.width < 44 || r.height < 44).length, ancho: document.documentElement.scrollWidth - innerWidth }));
    ok(`${nombre}: los botones miden 44 o más y nada se sale a lo ancho`, medidas.chicos === 0 && medidas.ancho <= 0, medidas);
    // El arquero, dos lugares más tarde; el delantero, primero.
    const arq = siempre[0], del = siempre[6];
    await p.locator(`[data-orden="${arq}|1"]`).click(); await p.locator(`[data-orden="${arq}|1"]`).click();
    for (let i = 0; i < 6; i++) await p.locator(`[data-orden="${del}|-1"]`).click();
    const espera = [del, siempre[1], siempre[2], arq, siempre[3], siempre[4], siempre[5]], e1 = await edicion(p);
    ok(`${nombre}: las flechas corren al jugador en el orden y queda guardado`, JSON.stringify(e1.orden) === JSON.stringify(espera) && await numeros(p) === [...espera.map((k, i) => `${i + 1}:${k}`), 'DT:dt'].join(' '), { orden: e1.orden, espera });
    ok(`${nombre}: cada jugador sigue en su puesto (los nombres no se movieron)`, JSON.stringify(e1.duelos.map((d) => d.a.nombre)) === JSON.stringify(e0.duelos.map((d) => d.a.nombre)));
    ok(`${nombre}: aparece «Volver al orden de siempre»`, await p.locator('[data-orden-siempre]').count() === 1);
    await p.locator('[data-ordenar]').click(); await p.waitForTimeout(250);
    const rot1 = await rotulos(p);
    ok(`${nombre}: al salir, la lista queda en el orden elegido (el delantero primero, el arquero cuarto)`, rot1[0] === 'Delantero' && rot1[3] === 'Arquero' && rot1.at(-1) === 'DT' && (await p.locator('.pyq-duelo [data-nombre]').nth(0).inputValue()) === 'Siete', rot1);
    // Volver al de siempre con las flechas deja la edición como una de antes; y con el botón, también.
    await p.locator('[data-ordenar]').click(); await p.waitForTimeout(200);
    for (let i = 0; i < 6; i++) await p.locator(`[data-orden="${del}|1"]`).click();
    await p.locator(`[data-orden="${arq}|-1"]`).click(); await p.locator(`[data-orden="${arq}|-1"]`).click();
    ok(`${nombre}: vuelto a mano al de siempre, no queda nada guardado de más`, !('orden' in await edicion(p)) && await p.locator('[data-orden-siempre]').count() === 0, (await edicion(p)).orden);
    await p.locator(`[data-orden="${arq}|1"]`).click(); await p.locator('[data-orden-siempre]').click(); await p.waitForTimeout(200);
    ok(`${nombre}: «Volver al orden de siempre» lo saca`, !('orden' in await edicion(p)) && await numeros(p) === [...siempre.map((k, i) => `${i + 1}:${k}`), 'DT:dt'].join(' '));

    // ---------- Cambiar de puesto ----------
    // Uno (el arquero) tiene foto recortada y entera; Dos, solo la recortada; el sexto lugar está vacío.
    const id = e0.id, k1 = siempre[0], k2 = siempre[1], vacio = siempre[5];
    await p.evaluate(async ([id, k1, k2, CARA, PNG]) => { const R = await import('/js/rondas.js'); await R.guardarFoto(`ideal:${id}:${k1}:a`, CARA); await R.guardarFoto(`entera:ideal:${id}:${k1}:a`, CARA, { fecha: 5 }); await R.guardarFoto(`ideal:${id}:${k2}:a`, PNG); }, [id, k1, k2, CARA, PNG]);
    const f0 = await fotosDe(p, id);
    await p.locator(`[data-puesto="${k1}"]`).click(); await p.waitForTimeout(300);
    const hoja = await p.evaluate(() => ({ titulo: document.querySelector('.hoja-titulo')?.textContent, opciones: [...document.querySelectorAll('.hoja .hoja-opcion')].map((o) => o.textContent.replace(/\s+/g, ' ').trim()), entra: (() => { const h = document.querySelector('.hoja').getBoundingClientRect(); return h.bottom <= innerHeight + 1 && h.top >= 0; })() }));
    ok(`${nombre}: la hoja pregunta a qué puesto pasa, con quién está en cada uno`, /pasa UNO/.test(hoja.titulo) && hoja.opciones.length === 6 && hoja.opciones.some((o) => /Está DOS: cambian/.test(o)) && hoja.opciones.some((o) => /Está vacío/.test(o)) && !hoja.opciones.some((o) => /^DT/.test(o)) && hoja.entra, hoja);
    await p.locator(`.hoja [data-valor="${k2}"]`).click(); await p.waitForTimeout(700);
    const e2 = await edicion(p), f2 = await fotosDe(p, id);
    ok(`${nombre}: cambian de puesto entre ellos: los nombres`, e2.duelos[k1].a.nombre === 'Dos' && e2.duelos[k2].a.nombre === 'Uno', [e2.duelos[k1].a.nombre, e2.duelos[k2].a.nombre]);
    ok(`${nombre}: y las fotos, la recortada y la entera`, f2[`${k2}:a`] === f0[`${k1}:a`] && f2[`${k1}:a`] === f0[`${k2}:a`] && f2[`entera:ideal:${id}:${k2}:a`] === undefined && Object.keys(f2).length === 3 && (await p.evaluate(async ([id, k1, k2]) => { const R = await import('/js/rondas.js'), t = (await R.leerTodo()).fotos.map((f) => f.clave); return t.includes(`entera:ideal:${id}:${k2}:a`) && !t.includes(`entera:ideal:${id}:${k1}:a`); }, [id, k1, k2])), { f0, f2 });
    ok(`${nombre}: el renglón muestra la foto en su puesto nuevo`, await p.locator(`[data-fila-orden="${k2}"] .pyq-orden-foto img`).count() === 1 && (await p.locator(`[data-fila-orden="${k2}"] .pyq-orden-datos b`).textContent()) === 'UNO');
    ok(`${nombre}: el orden no cambió (es de los puestos)`, !('orden' in e2));
    // A un lugar vacío: pasa solo, y el que deja queda vacío y sin foto.
    await p.locator(`[data-puesto="${k2}"]`).click(); await p.waitForTimeout(300); await p.locator(`.hoja [data-valor="${vacio}"]`).click(); await p.waitForTimeout(700);
    const e3 = await edicion(p), f3 = await fotosDe(p, id);
    ok(`${nombre}: a un puesto vacío pasa solo, con su foto`, e3.duelos[vacio].a.nombre === 'Uno' && e3.duelos[k2].a.nombre === '' && f3[`${vacio}:a`] === f0[`${k1}:a`] && f3[`${k2}:a`] === undefined, { n: [e3.duelos[vacio].a.nombre, e3.duelos[k2].a.nombre], f3 });
    // Con un suplente: sale del once y entra el suplente.
    await p.locator('[data-ordenar]').click(); await p.waitForTimeout(200); await p.locator('[data-mas-suplente]').click(); await p.waitForTimeout(200);
    await p.locator('.pyq-duelo.suplente [data-nombre]').fill('Banco'); await p.locator('[data-ordenar]').click(); await p.waitForTimeout(250);
    const sup = (await edicion(p)).suplentes[0].id;
    ok(`${nombre}: el suplente no tiene flechas, pero sí «Cambiar de puesto»`, await p.locator(`[data-fila-orden="${sup}"] [data-orden]`).count() === 0 && await p.locator(`[data-fila-orden="${sup}"] [data-puesto]`).count() === 1 && /^S:/.test((await numeros(p)).split(' ').at(-1)), await numeros(p));
    await p.locator(`[data-puesto="${vacio}"]`).click(); await p.waitForTimeout(300); await p.locator(`.hoja [data-valor="${sup}"]`).click(); await p.waitForTimeout(700);
    const e4 = await edicion(p), f4 = await fotosDe(p, id);
    ok(`${nombre}: con un suplente cambian entre ellos, con la foto`, e4.duelos[vacio].a.nombre === 'Banco' && e4.suplentes[0].nombre === 'Uno' && f4[`${sup}:a`] === f0[`${k1}:a`] && f4[`${vacio}:a`] === undefined, { n: [e4.duelos[vacio].a.nombre, e4.suplentes[0].nombre], f4 });
    // Al cambiar de formación, vuelve el orden de siempre (aunque la nueva tenga los mismos lugares).
    await p.locator(`[data-orden="${arq}|1"]`).click(); ok(`${nombre}: (hay un orden elegido)`, Array.isArray((await edicion(p)).orden));
    await p.locator('[data-ordenar]').click(); await p.waitForTimeout(200);
    await p.locator('[data-otra]').click(); await p.fill('#pyq-otra-texto', '321'); await p.locator('#pyq-otra-usar').click(); await p.waitForTimeout(300);
    ok(`${nombre}: con otra formación vuelve el orden de siempre`, !('orden' in await edicion(p)) && (await edicion(p)).formacion !== '2-3-1', await edicion(p).then((e) => [e.formacion, e.orden]));
    ok(`${nombre}: 0 errores`, err.length === 0, err);
    await ctx.close();
}

// ---------- 4. En la cancha ----------
{ const { ctx, p, err } = await abrir(844, 390, true);
await p.locator('[data-nueva], [data-nuevo]').first().click(); await p.waitForTimeout(600); await p.locator('[data-formacion="2-3-1"]').click(); await p.waitForTimeout(300);
const hayDT = await p.locator('[data-dt]').getAttribute('class'); if (/activo/.test(hayDT ?? '')) { await p.locator('[data-dt]').click(); await p.waitForTimeout(200); }
for (let i = 0; i < 7; i++) await p.locator('.pyq-duelo [data-nombre]').nth(i).fill(`Jugador ${i + 1}`);
const siempre = await p.evaluate(async () => (await import('/js/ideal-video.js')).ordenDeSiempre({ formacion: '2-3-1' })), del = siempre[6];
await p.locator('[data-ordenar]').click(); await p.waitForTimeout(200); for (let i = 0; i < 6; i++) await p.locator(`[data-orden="${del}|-1"]`).click();
const e = await edicion(p), orden = e.orden;
ok('cancha: (el delantero quedó primero)', orden?.[0] === del, orden);
await p.goto(B + `#/ideal/${e.id}/jugar`); await p.waitForFunction(() => document.querySelector('.pyq-dijo') && !document.querySelector('.pyq-dijo').disabled, null, { timeout: 15000 }).catch(() => {});
await p.waitForTimeout(1200);
const primero = await p.evaluate(() => ({ k: document.querySelector('.pyq-dijo')?.dataset.k, cuenta: document.querySelector('.formacion-cuenta')?.textContent }));
ok('cancha: espera primero al 1 del orden elegido (el delantero)', Number(primero.k) === del && /PUESTO 1\/7\s*DELANTERO/.test(primero.cuenta), primero);
const dichos = [];
for (let i = 0; i < 7; i++) { await p.waitForTimeout(700); const k = await p.evaluate(() => document.querySelector('.pyq-dijo')?.dataset.k); dichos.push(Number(k)); await p.locator('.pyq-dijo').click().catch(() => {}); }
ok('cancha: LO DIJO va por el orden elegido, del 1 al 7', JSON.stringify(dichos) === JSON.stringify(orden), { dichos, orden });
const leer = () => p.evaluate(async () => { const R = await import('/js/rondas.js'); return (await R.leerTodo()).rondas.find((r) => r.juego === 'ideal') ?? null; });
let ronda = null; for (let i = 0; i < 20 && !ronda; i++) { await p.waitForTimeout(500); ronda = await leer(); }
ok('cancha: la ronda guardada lleva el orden y sus siete marcas, en ese orden', JSON.stringify(ronda?.orden) === JSON.stringify(orden) && JSON.stringify((ronda?.aciertos ?? []).map((a) => a.k)) === JSON.stringify(orden), { orden: ronda?.orden, marcas: ronda?.aciertos?.map((a) => a.k) });
// Y en Rondas abre, con la lista de a quién falta en ese orden.
if (ronda) { await p.setViewportSize({ width: 1240, height: 800 }); await p.goto(B + '#/rondas/' + encodeURIComponent(ronda.id)); await p.waitForTimeout(1500);
    ok('cancha: la ronda abre en Rondas', await p.evaluate(() => Boolean(document.getElementById('ronda-tablero')?.width)), ''); }
ok('cancha: 0 errores', err.length === 0, err); await ctx.close(); }

// ---------- 5. El pan y queso no lo trae ----------
{ const { ctx, p, err } = await abrir(393, 852, true);
await p.goto(B + '#/panyqueso'); await p.waitForTimeout(500); await p.locator('[data-nueva], [data-nuevo]').first().click(); await p.waitForTimeout(600);
ok('pan y queso: no tiene «Cambiar el orden» y su lista sigue igual', await p.locator('[data-ordenar]').count() === 0 && await p.locator('.pyq-duelo').count() >= 11 && (await rotulos(p))[0] === 'Arquero');
ok('pan y queso: 0 errores', err.length === 0, err); await ctx.close(); }
console.log(`orden: bien ${bien} · mal ${mal}`); await b.close();
