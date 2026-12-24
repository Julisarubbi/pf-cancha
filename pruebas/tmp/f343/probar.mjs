import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { writeFileSync } from 'node:fs';
const B = 'http://localhost:8770/index.html', out = '/tmp/f343'; const errores = []; let bien = 0, mal = 0;
const ok = (q, c, d = '') => { c ? bien++ : (mal++, console.log('MAL:', q, d)); };
const U = ['ROCHET', 'NÁNDEZ', 'GIMÉNEZ', 'OLIVERA', 'VALVERDE', 'UGARTE', 'BENTANCUR', 'DE LA CRUZ', 'PELLISTRI', 'NÚÑEZ', 'SUÁREZ'];
const eI = { id: 'e1', nombre: 'Uruguay', titulo: '11 IDEAL DE EMI', conDT: true, dt: { a: { nombre: 'BIELSA' }, b: { nombre: '' } }, formacion: '3-5-2', equipos: [{ nombre: 'URUGUAY', anio: '', bandera: 'Uruguay', color: '#9FB0DC' }, {}], duelos: U.map((n) => ({ a: { nombre: n }, b: { nombre: '' } })) };
const eP = { id: 'p1', nombre: 'Uruguay vs Argentina', conDT: true, dt: { a: { nombre: 'BIELSA' }, b: { nombre: 'SCALONI' } }, formacion: '4-3-3', pares: 3, equipos: [{ nombre: 'Uruguay', bandera: 'Uruguay', color: '#9FB0DC' }, { nombre: 'Argentina', bandera: 'Argentina', color: '#6CB4EE' }], duelos: U.map((n, k) => ({ a: { nombre: n }, b: { nombre: 'ARG ' + (k + 1) } })) };
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1240, height: 560 }, serviceWorkers: 'block' });
await ctx.addInitScript(([a, c]) => { for (const [k, v] of [['pfc:ideal:ediciones', a], ['pfc:panyqueso:ediciones', c]]) if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify([v])); }, [eI, eP]);
const p = await ctx.newPage(); p.on('console', (m) => m.type() === 'error' && errores.push(m.text())); p.on('pageerror', (e) => errores.push('PAGEERROR ' + e.message));
// 1. La edición, en todos los tamaños: el botón está, se toca, se guarda, y nada se sale de la pantalla.
for (const [juego, id, clave] of [['ideal', 'e1', 'pfc:ideal:ediciones'], ['panyqueso', 'p1', 'pfc:panyqueso:ediciones']]) {
  for (const [w, h] of [[390, 844], [844, 390], [1240, 560], [1280, 720], [1920, 850]]) {
    await p.setViewportSize({ width: w, height: h }); await p.goto(B + `#/${juego}/${id}`); await p.reload(); await p.waitForTimeout(900);
    await p.click('[data-formacion="3-5-2"]'); await p.waitForTimeout(350);
    const antes = await p.evaluate(() => document.querySelector('#pyq-vista').toDataURL());
    const chips = await p.locator('[data-formacion]').evaluateAll((l) => l.map((x) => x.textContent));
    ok(`${juego} ${w}: orden de los botones`, chips.join('|') === '4-3-3|4-4-2|3-5-2|3-4-3|4-2-3-1|Fútbol 7 · 2-3-1', chips.join('|'));
    await p.click('[data-formacion="3-4-3"]'); await p.waitForTimeout(700);
    ok(`${juego} ${w}: prendido`, await p.locator('[data-formacion="3-4-3"].activo').count() === 1);
    ok(`${juego} ${w}: guardado`, await p.evaluate(([c, i]) => JSON.parse(localStorage.getItem(c)).find((e) => e.id === i).formacion, [clave, id]) === '3-4-3');
    const nombres = await p.evaluate(([c, i]) => JSON.parse(localStorage.getItem(c)).find((e) => e.id === i).duelos.map((d) => d.a.nombre).join(), [clave, id]);
    ok(`${juego} ${w}: los jugadores siguen`, nombres === U.join(), nombres);
    ok(`${juego} ${w}: sin desborde`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const dentro = await p.locator('[data-formacion],[data-dt]').evaluateAll((l) => l.every((x) => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.height > 20; }));
    ok(`${juego} ${w}: botones adentro`, dentro);
    await p.click('[data-vista="final"]').catch(() => {}); await p.waitForTimeout(500);
    if (w === 1240 || w === 390) { await p.locator('[data-formacion="3-4-3"]').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${out}/ed-${juego}-${w}.png` }); }
    ok(`${juego} ${w}: la vista cambia`, antes !== await p.evaluate(() => document.querySelector('#pyq-vista').toDataURL()));
    ok(`${juego} ${w}: 12 filas`, await p.locator('.pyq-duelo').count() === 12);
  }
}
await p.setViewportSize({ width: 390, height: 844 }); await p.goto(B + '#/ideal'); await p.waitForTimeout(500);
ok('la lista dice 3-4-3', (await p.locator('.pyq-tarjeta small').first().textContent()).startsWith('3-4-3 con DT'), await p.locator('.pyq-tarjeta small').first().textContent());
// 2. Jugar el 11 ideal acostado: el orden de la cámara.
const orden = await p.evaluate(async () => { const I = await import('/js/ideal-video.js'), M = await import('/js/panyqueso-video.js'); const r = { formacion: '3-4-3', conDT: true }; return I.ordenIdeal(r).map((k) => M.nombreDelLugar(M.lugaresDe(r)[k])); });
console.log('orden:', orden.join(' > '));
await p.setViewportSize({ width: 844, height: 390 }); await p.goto(B + '#/ideal/e1/jugar'); await p.waitForTimeout(1500);
const puestos = []; const jug = [];
for (let i = 0; i < 40 && puestos.length < 12; i++) {
  const t = await p.locator('#der .formacion-cuenta').textContent().catch(() => ''); const m = t.match(/PUESTO (\d+)\/12\s*(.*)/);
  if (m && Number(m[1]) === puestos.length + 1 && await p.locator('[data-accion="dijo"]:not([disabled])').count()) { const n = await p.locator('[data-accion="dijo"]').textContent(); await p.click('[data-accion="dijo"]'); await p.waitForTimeout(80); const d = await p.locator('#der .formacion-cuenta').textContent(); if (d !== t) { puestos.push(m[2]); jug.push(n.replace(/LO DIJO/, '').trim()); if (puestos.length === 9) { await p.waitForTimeout(1200); await p.screenshot({ path: `${out}/juego-9.png` }); } } }
  await p.waitForTimeout(500);
}
ok('los 12 puestos, en orden', puestos.join() === ['ARQUERO', ...Array(3).fill('DEFENSOR'), ...Array(4).fill('MEDIOCAMPISTA'), ...Array(3).fill('DELANTERO'), 'DT'].join(), puestos.join());
console.log('dichos:', jug.join(' · ')); await p.waitForTimeout(3000); await p.screenshot({ path: `${out}/juego-fin.png` }); await p.waitForTimeout(5000);
const guardadas = () => p.evaluate(() => new Promise((ok) => { const q = indexedDB.open('pf-cancha'); q.onsuccess = () => { const t = q.result.transaction('rondas').objectStore('rondas').getAll(); t.onsuccess = () => ok(t.result.map((r) => ({ id: r.id, juego: r.juego, n: r.aciertos.length, formacion: r.formacion }))); }; }));
let R = await guardadas(); const ri = R.find((r) => r.juego === 'ideal'); ok('ronda del 11 ideal', ri?.n === 12 && ri?.formacion === '3-4-3', JSON.stringify(R));
// 3. Pan y queso acostado.
await p.goto(B + '#/panyqueso/p1/jugar'); await p.waitForTimeout(1500); let el = 0;
for (let i = 0; i < 80 && el < 12; i++) { await p.waitForTimeout(450); const a = await p.locator('#der .formacion-cuenta b').textContent().catch(() => 'FIN'); await p.locator('[data-accion="elegir"]').nth(i % 2).click({ timeout: 800 }).catch(() => {}); await p.waitForTimeout(50); if (a !== await p.locator('#der .formacion-cuenta b').textContent().catch(() => 'FIN')) el++; }
await p.waitForTimeout(2500); await p.screenshot({ path: `${out}/pyq-fin.png` }); await p.waitForTimeout(5500);
R = await guardadas(); const rp = R.find((r) => r.juego === 'panyqueso'); ok('ronda del pan y queso', rp?.n === 12 && rp?.formacion === '3-4-3', JSON.stringify(R));
// 4. Las dos en Rondas y cargar video.
for (const [w, h] of [[390, 844], [1240, 560]]) { await p.setViewportSize({ width: w, height: h });
  for (const r of [ri, rp].filter(Boolean)) { await p.goto(B + '#/rondas/' + encodeURIComponent(r.id)); await p.waitForTimeout(2200); ok(`ronda ${r.juego} ${w} abre`, await p.locator('canvas').count() > 0); await p.screenshot({ path: `${out}/ronda-${r.juego}-${w}.png` }); }
  for (const u of ['ideal/e1/video', 'panyqueso/p1/video']) { await p.goto(B + '#/' + u); await p.waitForTimeout(1200); ok(`${u} ${w} abre`, (await p.locator('#app').textContent()).length > 100); } }
// 5. El video vertical: una placa no pisa a otra con nombres largos, y todas entran en la cancha.
const v = await p.evaluate(async () => {
  const I = await import('/js/ideal-video.js'), M = await import('/js/panyqueso-video.js'); await document.fonts.load('40px Anton');
  const c0 = document.createElement('canvas').getContext('2d'); const L = ['MARTÍNEZ QUARTA', 'MAC ALLISTER', 'E. FERNÁNDEZ', 'BARRIENTOS', 'DE ARRASCAETA', 'BENTANCUR', 'DE LA CRUZ', 'PELLISTRI', 'ETCHEVERRY', 'STUANI', 'GRIEZMANN'];
  const n = ['ROCHET', 'NÁNDEZ', 'GIMÉNEZ', 'OLIVERA', 'VALVERDE', 'UGARTE', 'BENTANCUR', 'DE LA CRUZ', 'PELLISTRI', 'NÚÑEZ', 'SUÁREZ', 'BIELSA'];
  const r = { juego: 'ideal', formacion: '3-4-3', conDT: true, titulo: '11 IDEAL DE EMI', equipos: [{ nombre: 'URUGUAY', anio: '', tipo: 'bandera', img: 'banderas/Uruguay.webp', color: '#9FB0DC' }], duelos: n.map((x) => ({ a: { nombre: x, foto: null } })), entra: 0.3, fin: Infinity, eventos: [] };
  await M.prepararPanYQueso(r); let t = 2.6; r.aciertos = I.ordenIdeal(r).map((k) => ({ k, momento: (t += 1.6) }));
  const T = I.tiemposIdeal(r); const ms = [1.2, T[4].llega + 0.1, T[8].m + 0.4, I.alejaIdeal(r) + 1.5]; const o = document.createElement('canvas'); o.width = 2160; o.height = 960; const g = o.getContext('2d'); g.fillStyle = '#333'; g.fillRect(0, 0, 2160, 960);
  ms.forEach((m, i) => { const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; I.dibujarIdealVideo(c.getContext('2d'), m, r, r.aciertos); g.drawImage(c, i * 540, 0, 540, 960); });
  const K = M.fichasDe(r); return { url: o.toDataURL('image/jpeg', 0.9), toca: [false, true].map((d) => M.seTocan(c0, '3-4-3', d ? [...L.slice(0, 11), 'M. BIELSA'] : L, 0.86, d)), k: K.map((q) => [Math.round(q.x), Math.round(q.y), Math.round(q.r)]) };
});
writeFileSync(`${out}/video.jpg`, Buffer.from(v.url.split(',')[1], 'base64')); console.log('nombres largos se tocan:', v.toca, JSON.stringify(v.k));
ok('fichas adentro', v.k.every(([x, y, r]) => x - r > 0 && x + r < 1080 && y - r > 700 && y + r < 1480));
ok('consola', errores.length === 0, errores.slice(0, 3).join(' | ')); console.log(`bien ${bien} · mal ${mal} · errores ${errores.length}`); await b.close();
