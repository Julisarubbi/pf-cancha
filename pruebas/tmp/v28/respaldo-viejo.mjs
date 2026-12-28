// Los respaldos viejos se siguen abriendo (PF, 28/12/2026: «probar respaldos viejos»). En esta carpeta hay un respaldo de
// muestra por cada versión que se dejó guardada (respaldo-AAAA-MM-DD.json: el archivo tal cual lo dio «Guardar todo» ese
// día, con datos inventados; lo arma armar-muestra.mjs). Con cada uno, en una app vacía:
//   1. «Reemplazar»: entra todo, idéntico: cada cosa guardada del respaldo, cada ronda, cada sonido y cada foto.
//   2. Se recorre la app (cada ronda, cada juego con ediciones, el taller, los juegos del club…): 0 errores, las ediciones
//      se ven con su nombre, y después del paseo nada de lo que trajo el respaldo se perdió ni quedó vacío.
//   3. «Sumar un respaldo» en una app vacía: entran las mismas rondas y las mismas ediciones.
// Un respaldo de muestra no se borra ni se rehace: es lo que PF puede tener guardado en iCloud de esa época.
//   PU=<puerto> node respaldo-viejo.mjs
import * as playwright from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'; import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
import { carteles } from '/tmp/cartel.mjs';
const ACA = dirname(fileURLToPath(import.meta.url)), B = `http://localhost:${process.env.PU ?? '8791'}/index.html`;
let bien = 0, mal = 0; const ok = (q, c, x = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(x)?.slice(0, 900))); };
const muestras = readdirSync(ACA).filter((f) => /^respaldo-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
ok('hay al menos un respaldo de muestra', muestras.length >= 1, muestras);
// Lo que cambia solo con abrir la app: no se compara.
const CAMBIA_SOLO = /^pfc:(reporte:|inicio:usados$|respaldo:|fotos-como-imagen$)/;
// Lo guardado en la base, resumido para comparar (corre adentro de la página).
const enLaBase = () => import('/js/rondas.js').then(async (R) => { const t = await R.leerTodo(); return {
    rondas: t.rondas.map((r) => ({ id: r.id, juego: r.juego, marcas: (r.aciertos ?? []).length, borrada: Boolean(r.borrada) })).sort((a, b) => a.id.localeCompare(b.id)),
    audios: t.audios.map((a) => ({ id: a.id, frecuencia: a.frecuencia, largo: a.muestras?.length ?? 0, suma: a.muestras ? Array.from(a.muestras.slice(0, 2000)).reduce((s, v) => s + v, 0) : 0 })).sort((a, b) => a.id.localeCompare(b.id)),
    fotos: t.fotos.map((f) => f.clave).sort() }; });
const local = (p) => p.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith('pfc:')).map((k) => [k, localStorage.getItem(k)])));
const b = await playwright.chromium.launch();
const nueva = async () => { const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1240, height: 800 } }), p = await ctx.newPage(), err = [];
    p.on('pageerror', (e) => err.push(String(e).slice(0, 200))); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource|Service Worker/.test(m.text()) && err.push('consola: ' + m.text().slice(0, 200)));
    const dichos = await carteles(p); await p.goto(B + '#/respaldo'); await p.waitForTimeout(500); return { ctx, p, err, dichos }; };
for (const archivo of muestras) {
    const q = archivo.replace('.json', ''), texto = readFileSync(join(ACA, archivo), 'utf8'), R = JSON.parse(texto), subir = { name: archivo, mimeType: 'application/json', buffer: Buffer.from(texto) };
    const espera = { rondas: R.rondas.map((r) => r.id).sort(), audios: R.audios.map((a) => a.id).sort(), fotos: R.fotos.map((f) => f.clave).sort() };
    ok(`${q}: la muestra trae rondas, sonidos, fotos y cosas guardadas`, R.rondas.length >= 10 && R.audios.length >= 1 && R.fotos.length >= 3 && Object.keys(R.local).length >= 20, [R.rondas.length, R.audios.length, R.fotos.length, Object.keys(R.local).length]);

    // ---------- 1. Reemplazar ----------
    { const { ctx, p, err, dichos } = await nueva();
    await p.setInputFiles('#respaldo-archivo', subir);
    // Al terminar dice «Listo: se recuperó el respaldo» y recarga la página.
    const listo = await p.waitForFunction(() => /se recuperó el respaldo/.test(document.getElementById('respaldo-nota')?.textContent ?? ''), null, { timeout: 30000 }).then(() => true, () => false);
    await p.waitForLoadState('load').catch(() => {}); await p.waitForTimeout(1800);
    ok(`${q}: «Reemplazar» pregunta antes y termina`, dichos.some((d) => /Recuperar el respaldo/.test(d)) && listo, dichos);
    const L = await local(p), distintas = Object.keys(R.local).filter((k) => !CAMBIA_SOLO.test(k) && L[k] !== R.local[k]);
    ok(`${q}: cada cosa guardada entra idéntica (${Object.keys(R.local).length})`, distintas.length === 0, distintas);
    const base = await p.evaluate(enLaBase);
    ok(`${q}: entran todas las rondas (${espera.rondas.length})`, JSON.stringify(base.rondas.map((r) => r.id)) === JSON.stringify(espera.rondas), base.rondas.length);
    ok(`${q}: cada ronda, con sus marcas`, R.rondas.every((r) => base.rondas.find((x) => x.id === r.id)?.marcas === (r.aciertos ?? []).length));
    ok(`${q}: entran los sonidos, enteros (${espera.audios.length})`, JSON.stringify(base.audios.map((a) => a.id)) === JSON.stringify(espera.audios) && base.audios.every((a) => a.largo >= 16000 && a.frecuencia > 0 && a.suma !== 0), base.audios);
    ok(`${q}: entran todas las fotos (${espera.fotos.length})`, JSON.stringify(base.fotos) === JSON.stringify(espera.fotos), base.fotos.length);

    // ---------- 2. El paseo ----------
    // Cada ronda abre en Rondas, con su tablero dibujado.
    let abren = 0; const noAbren = [];
    for (const r of R.rondas) { await p.goto(B + '#/x'); await p.goto(B + '#/rondas/' + encodeURIComponent(r.id)); await p.waitForTimeout(900);
        const hay = await p.evaluate(() => { const c = document.getElementById('ronda-tablero'); return Boolean(c && c.width > 0 && c.height > 0 && document.querySelector('button')); });
        hay ? abren++ : noAbren.push(`${r.juego} ${r.id}`); }
    ok(`${q}: cada ronda abre en Rondas (${abren} de ${R.rondas.length})`, noAbren.length === 0, noAbren);
    await p.goto(B + '#/x'); await p.goto(B + '#/rondas'); await p.waitForTimeout(900);
    ok(`${q}: la lista de Rondas las muestra todas`, await p.locator('.ronda-tarjeta').count() === R.rondas.filter((r) => !r.borrada).length, await p.locator('.ronda-tarjeta').count());
    // Cada juego con ediciones muestra las suyas, con su nombre, y la primera abre.
    const RUTA = { falta: (e) => e.juego ?? 'falta' };
    for (const [clave, valor] of Object.entries(R.local).filter(([k]) => /^pfc:[a-z]+:ediciones$/.test(k))) { const tipo = clave.split(':')[1], eds = JSON.parse(valor);
        for (const ruta of [...new Set(eds.map((e) => (RUTA[tipo] ? RUTA[tipo](e) : tipo)))]) { const deEsta = eds.filter((e) => (RUTA[tipo] ? RUTA[tipo](e) : tipo) === ruta);
            await p.goto(B + '#/x'); await p.goto(B + '#/' + ruta); await p.waitForTimeout(700);
            const enlaces = await p.evaluate((ruta) => [...document.querySelectorAll(`a[href^="#/${ruta}/"]`)].map((a) => a.getAttribute('href')), ruta);
            ok(`${q}: #/${ruta} muestra sus ediciones (${deEsta.length})`, deEsta.every((e) => enlaces.some((h) => h.includes(encodeURIComponent(e.id)) || h.includes(e.id))), { enlaces, ids: deEsta.map((e) => e.id) });
            const primera = enlaces.find((h) => deEsta.some((e) => h.includes(e.id)));
            if (primera) { await p.goto(B + primera); await p.waitForTimeout(700); ok(`${q}: la edición de #/${ruta} abre`, (await p.evaluate(() => location.hash)).startsWith(primera) && await p.locator('#app').evaluate((a) => a.textContent.trim().length > 20), await p.evaluate(() => location.hash)); } } }
    // Lo demás: el inicio, el taller, los juegos del club, los formatos, la papelera, los efectos.
    for (const h of ['#/', '#/editar', '#/taller', '#/svsq/celeste-y-blanca', '#/carrera/celeste-y-blanca', '#/transferencias/celeste-y-blanca', '#/top/celeste-y-blanca', '#/campeones', '#/formacion', '#/categorias/clubes', '#/categorias/jugadores', '#/grilla', '#/escala', '#/escala/mejor', '#/piramide', '#/efectos', '#/papelera', '#/respaldo']) { await p.goto(B + '#/x'); await p.goto(B + h); await p.waitForTimeout(600); }
    if (R.local['pfc:taller:jugadores']) { await p.goto(B + '#/taller'); await p.waitForTimeout(700); const nombres = JSON.parse(R.local['pfc:taller:jugadores']).map((j) => j.nombre).filter(Boolean), texto = await p.locator('#app').evaluate((a) => a.textContent);
        ok(`${q}: el taller muestra sus jugadores (${nombres.length})`, nombres.length > 0 && nombres.every((n) => texto.includes(n)), nombres); }
    if (R.local['pfc:svsq:celeste-y-blanca:elegidos']) { await p.goto(B + '#/svsq/celeste-y-blanca'); await p.waitForTimeout(700); const ids = JSON.parse(R.local['pfc:svsq:celeste-y-blanca:elegidos']);
        ok(`${q}: «¿Se va o se queda?» recuerda los elegidos (${ids.length})`, ids.length > 0 && await p.evaluate((ids) => ids.every((id) => document.querySelector(`.fila-jugador[data-id="${id}"]`)?.classList.contains('si')), ids), ids); }
    // Después del paseo: nada de lo que trajo el respaldo se perdió ni quedó vacío.
    const L2 = await local(p), perdidas = [];
    for (const [k, v] of Object.entries(R.local)) { if (CAMBIA_SOLO.test(k)) continue; const w = L2[k];
        if (w === undefined) { perdidas.push(`${k}: ya no está`); continue; } if (w === v) continue;
        let a, c; try { a = JSON.parse(v); c = JSON.parse(w); } catch { perdidas.push(`${k}: cambió a algo que no se lee`); continue; }
        if (Array.isArray(a)) { if (!Array.isArray(c) || c.length < a.length) perdidas.push(`${k}: tenía ${a.length} y quedó con ${c?.length}`); }
        else if (a && typeof a === 'object') { const faltan = Object.keys(a).filter((x) => !(c && x in c)); if (faltan.length) perdidas.push(`${k}: perdió ${faltan.join(', ')}`); }
        else perdidas.push(`${k}: era ${v} y quedó ${w}`); }
    ok(`${q}: después de recorrer la app, lo guardado sigue estando`, perdidas.length === 0, perdidas);
    const base2 = await p.evaluate(enLaBase);
    ok(`${q}: y en la base también (rondas con sus marcas, sonidos, fotos)`, JSON.stringify(base2.rondas) === JSON.stringify(base.rondas) && JSON.stringify(base2.audios) === JSON.stringify(base.audios) && base.fotos.every((f) => base2.fotos.includes(f)), { rondas: base2.rondas.length, fotos: base2.fotos.length });
    ok(`${q}: 0 errores en todo el paseo`, err.length === 0, err);
    await ctx.close(); }

    // ---------- 3. Sumar un respaldo, en una app vacía ----------
    { const { ctx, p, err } = await nueva();
    await p.setInputFiles('#respaldo-sumar', subir); await p.waitForSelector('#respaldo-plan [data-sumar]', { timeout: 30000 }).catch(() => {});
    ok(`${q}: «Sumar un respaldo» arma su plan`, await p.locator('#respaldo-plan [data-sumar]').count() === 1, await p.locator('#respaldo-nota').textContent().catch(() => ''));
    await p.locator('#respaldo-plan [data-sumar]').click().catch(() => {}); await p.waitForFunction(() => !document.querySelector('#respaldo-plan [data-sumar]'), null, { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(800);
    const base = await p.evaluate(enLaBase), L = await local(p);
    ok(`${q}: sumado, están todas las rondas (${espera.rondas.length}) y los sonidos`, JSON.stringify(base.rondas.map((r) => r.id)) === JSON.stringify(espera.rondas) && JSON.stringify(base.audios.map((a) => a.id)) === JSON.stringify(espera.audios), { rondas: base.rondas.length, audios: base.audios.length });
    const cuantas = (o, k) => { try { return JSON.parse(o[k] ?? '[]').length; } catch { return -1; } }, eds = Object.keys(R.local).filter((k) => /^pfc:[a-z]+:ediciones$/.test(k)), distintas = eds.filter((k) => cuantas(L, k) !== cuantas(R.local, k));
    ok(`${q}: sumado, cada juego tiene sus ediciones (${eds.length} juegos)`, eds.length >= 5 && distintas.length === 0, distintas.map((k) => `${k}: ${cuantas(L, k)} de ${cuantas(R.local, k)}`));
    ok(`${q}: sumar, con 0 errores`, err.length === 0, err);
    await ctx.close(); }
}
console.log(`respaldo viejo: bien ${bien} · mal ${mal}`); await b.close();
