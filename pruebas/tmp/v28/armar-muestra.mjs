// Arma el respaldo de muestra (PF, 28/12/2026: «probar respaldos viejos»). No es una prueba: se corre UNA vez por versión que
// se quiera dejar de muestra, y el archivo que sale se guarda en pruebas/tmp/v28/ para siempre. La prueba que lo abre en
// cada subida es respaldo-viejo.mjs.
//   PU=<puerto de la app> node armar-muestra.mjs <archivo de salida>
// Usa la app de verdad: guarda una ronda de cada juego (las de muestra, inventadas), con sonido de mentira en dos, fotos
// dibujadas, y crea una edición en cada juego con ediciones tocando sus botones. Después pide el respaldo como lo pide el
// botón «Guardar todo» (armarRespaldo). Nada de gente de verdad.
import * as playwright from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'; import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { carteles } from '/tmp/cartel.mjs';
const B = `http://localhost:${process.env.PU ?? '8791'}/index.html`, SALE = process.argv[2];
if (!SALE) { console.log('Falta el archivo de salida.'); process.exit(1); }
const rondas = new Map();
for (const d of ['/tmp/t8/todas', '/tmp/fo/ron2', '/tmp/f343/ron']) for (const f of readdirSync(d).filter((f) => f.endsWith('.json'))) { const x = JSON.parse(readFileSync(`${d}/${f}`, 'utf8')), r = x.ronda ?? x; if (r?.id && !rondas.has(r.id)) rondas.set(r.id, r); }
// Cuatro juegos más (Mano a mano, Calificá, el censo y Versus): sus rondas de muestra están escritas adentro de la prueba «todos».
{
    const fuente = readFileSync('/tmp/f343/todos.mjs', 'utf8'), desde = fuente.indexOf('const casos = {'), casos = new Function('J', 'T', 'PNG', 'M', fuente.slice(desde, fuente.indexOf('\n};', desde) + 3) + '; return casos;')((f) => { const x = JSON.parse(readFileSync(f)); return x.ronda ?? x; }, '/tmp/t8/todas/', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==', (n) => Array.from({ length: n }, (_, k) => ({ k, cat: 0, toque: 4 + k * 2, momento: 3.5 + k * 2, movido: false })));
    for (const q of ['duelos', 'calificar', 'censo', 'versus']) { const r = casos[q].r(); rondas.set(r.id, r); }
}
const CARA = 'data:image/jpeg;base64,' + readFileSync('/tmp/cam/cara.jpg').toString('base64');
const PANTALLAS = ['#/', '#/editar', '#/rondas', '#/taller', '#/club/celeste-y-blanca', '#/falta', '#/quien', '#/pase', '#/juntos', '#/formacion', '#/campeones', '#/cuenta', '#/categorias/clubes', '#/categorias/jugadores', '#/duelos', '#/parejas', '#/calificar', '#/escala', '#/escala/mejor', '#/piramide', '#/grilla', '#/ideal', '#/panyqueso', '#/censo', '#/versus', '#/efectos', '#/svsq/celeste-y-blanca', '#/carrera/celeste-y-blanca', '#/transferencias/celeste-y-blanca', '#/top/celeste-y-blanca'];
const b = await playwright.chromium.launch(), ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1240, height: 800 } }), p = await ctx.newPage(), err = [];
p.on('pageerror', (e) => err.push(String(e).slice(0, 200))); await carteles(p);
await p.goto(B); await p.waitForTimeout(500);
await p.evaluate(async ([L, CARA]) => {
    const R = await import('/js/rondas.js');
    // Sonido de mentira: dos segundos de ruido suave, a 16000 por segundo.
    const ruido = (semilla) => { const m = new Int16Array(32000); let x = semilla; for (let i = 0; i < m.length; i++) { x = (x * 1103515245 + 12345) & 0x7fffffff; m[i] = ((x >> 8) % 4000) - 2000; } return { muestras: m, frecuencia: 16000 }; };
    for (const [i, r] of L.entries()) await R.guardarRonda(r, i < 2 ? ruido(i + 7) : null);
    for (const [i, nombre] of ['Jugador Uno', 'Jugador Dos', 'Jugador Tres'].entries()) await R.guardarFoto(`celeste-y-blanca:muestra-${i + 1}`, CARA, { nombre });
}, [[...rondas.values()], CARA]);
let ediciones = 0, hojas = 0, elegidos = 0, insignias = 0;
const PANTALLAS_2 = [...PANTALLAS];
for (const h of PANTALLAS_2) {
    await p.goto(B + '#/x'); await p.goto(B + h); await p.waitForTimeout(700);
    // Los ajustes de abajo (el reloj, los sonidos, el micrófono…): en cada hoja se elige una opción que no es la de entrada.
    for (let i = 0; i < await p.locator('.ajuste').count() && i < 6; i++) {
        await p.locator('.ajuste').nth(i).click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(250);
        const otra = p.locator('.hoja .hoja-opcion:not(.activo)').first();
        if (await otra.count()) { await otra.click({ timeout: 2000 }).catch(() => {}); hojas++; await p.waitForTimeout(250); }
        if (await p.locator('.hoja').count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); }
    }
    // Lo que se elige tocando: tres jugadores, tres carreras, tres pases, tres escudos.
    for (const que of ['.fila-jugador', '.fila-carrera', '.cat-escudo']) for (let i = 0; i < 3 && i < await p.locator(que).count(); i++) { await p.locator(que).nth(i * 2).click({ timeout: 2000 }).catch(() => {}); elegidos++; await p.waitForTimeout(120); }
    // La grilla: dos jugadores escritos a mano.
    if (await p.locator('#cat-nombre-texto').count()) for (const n of ['Jugador Uno', 'Jugador Dos']) { await p.fill('#cat-nombre-texto', n); await p.locator('button', { hasText: '+ Agregar' }).first().click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(200); }
    // El taller: dos fotos dibujadas.
    if (h === '#/taller') { await p.locator('.taller-subir input[type=file]').setInputFiles([{ name: 'Jugador Uno.jpg', mimeType: 'image/jpeg', buffer: readFileSync('/tmp/cam/cara.jpg') }, { name: 'Jugador Dos.jpg', mimeType: 'image/jpeg', buffer: readFileSync('/tmp/cam/cara.jpg') }]).catch((e) => err.push('taller: ' + String(e).slice(0, 120))); await p.waitForTimeout(2500);
        for (const [i, n] of ['Jugador Uno', 'Jugador Dos'].entries()) await p.locator(`[data-nombre="${i}"]`).fill(n).catch(() => {});
        await p.locator('#taller-guardar').click({ timeout: 3000 }).catch((e) => err.push('taller: ' + String(e).slice(0, 120))); await p.waitForTimeout(2500); }
    // El top: la primera lista del club, con sus ajustes.
    if (h === '#/top/celeste-y-blanca') { const l = await p.evaluate(() => document.querySelector('a[href^="#/top/celeste-y-blanca/"]')?.getAttribute('href')); if (l && !PANTALLAS_2.includes(l)) PANTALLAS_2.push(l); }
    // Una edición nueva en cada juego que las tiene.
    const nombre = p.locator('#falta-nueva-nombre'), nueva = p.locator('[data-nueva], [data-nuevo], #falta-nueva').first();
    if (await nombre.count()) { await nombre.fill('De muestra'); await p.locator('button', { hasText: '+ Crear' }).first().click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(700); if ((await p.evaluate(() => location.hash)) !== h) ediciones++; }
    else if (await nueva.count() && !/\/(editar|rondas)/.test(h)) { await nueva.click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(700); if ((await p.evaluate(() => location.hash)) !== h) ediciones++; }
    // Desde el 29/12/2026: en el 11 ideal y el pan y queso, la insignia del primer equipo es una foto (dibujada).
    if (await p.locator('[data-tipo="0:foto"]').count()) { await p.locator('[data-tipo="0:foto"]').click({ timeout: 2000 }); await p.waitForTimeout(300); await p.locator('.pyq-insignia-foto a').first().click({ timeout: 2000 }); await p.waitForTimeout(600);
        await p.setInputFiles('#pyq-subir', '/tmp/cam/cara.jpg'); await p.waitForFunction(() => !document.querySelector('[data-sacar]')?.hidden, null, { timeout: 15000 }).catch((e) => err.push('insignia: ' + String(e).slice(0, 120))); await p.waitForTimeout(800);
        await p.locator('#pyq-foto-listo').click({ timeout: 2000 }); await p.waitForTimeout(700); insignias++; }
}
await p.goto(B + '#/respaldo'); await p.waitForTimeout(500);
const { texto, cuenta } = await p.evaluate(async () => { const M = await import('/js/respaldo.js'); const { archivo, cuenta } = await M.armarRespaldo(); return { texto: await archivo.text(), cuenta }; });
writeFileSync(SALE, texto);
const d = JSON.parse(texto);
console.log(`Respaldo de muestra: ${(texto.length / 1024).toFixed(0)} KB · ${d.rondas.length} rondas, ${d.audios.length} sonidos, ${d.fotos.length} fotos, ${Object.keys(d.local).length} claves · ${ediciones} ediciones creadas, ${insignias} con la insignia en foto, ${hojas} ajustes cambiados, ${elegidos} cosas elegidas · errores: ${err.length}`, err.slice(0, 3), cuenta);
console.log(Object.keys(d.local).sort().map((k) => `${k} (${d.local[k].length})`).join('\n'));
await b.close();
