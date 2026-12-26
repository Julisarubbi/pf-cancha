// Que PF Cancha abra: cada pantalla, sin errores, y después sin señal (PF, 26/12/2026). Es la segunda parte de la revisión de
// cada subida (.github/workflows/revisar.yml), después de scripts/revisar.mjs. Sirve el repo ella misma, en un puerto libre.
//   node scripts/abre.mjs                         con Chromium
//   NAVEGADORES=chromium,webkit node scripts/abre.mjs     también con WebKit, el motor de Safari (en GitHub)
// Hace falta Playwright (PLAYWRIGHT=ruta/a/playwright/index.mjs si no está instalado como «playwright»). Sale con 1 si algo falla.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.wasm': 'application/wasm', '.onnx': 'application/octet-stream' };
let apagado = false; // sin señal: corta cada pedido sin contestar
const servidor = createServer(async (pedido, respuesta) => {
    if (apagado) return void pedido.socket.destroy();
    const ruta = normalize(decodeURIComponent(new URL(pedido.url, 'http://x').pathname)).replace(/^([/\\]|\.\.)+/, '');
    try {
        const datos = await readFile(join(RAIZ, ruta === '' || ruta.endsWith('/') ? `${ruta}index.html` : ruta));
        respuesta.writeHead(200, { 'Content-Type': TIPOS[extname(ruta || 'index.html').toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': 'max-age=0' });
        respuesta.end(datos);
    } catch {
        respuesta.writeHead(404, { 'Content-Type': 'text/plain' });
        respuesta.end('no está');
    }
});
await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
const B = `http://127.0.0.1:${servidor.address().port}/`;

// Las pantallas que se abren sin tener nada guardado.
const RUTAS = ['#/', '#/editar', '#/rondas', '#/taller', '#/club/celeste-y-blanca', '#/falta', '#/juntos', '#/formacion', '#/campeones', '#/cuenta', '#/categorias/clubes', '#/categorias/jugadores', '#/duelos', '#/parejas', '#/calificar', '#/escala', '#/escala/mejor', '#/piramide', '#/grilla', '#/ideal', '#/panyqueso', '#/censo', '#/versus', '#/efectos', '#/respaldo', '#/papelera', '#/reporte', '#/svsq/celeste-y-blanca', '#/carrera/celeste-y-blanca', '#/transferencias/celeste-y-blanca', '#/top/celeste-y-blanca'];
const playwright = await import(process.env.PLAYWRIGHT ?? 'playwright');
let fallas = 0;
const ok = (que, si, dato = '') => {
    if (!si) {
        fallas++;
        console.log(`MAL   ${que} ${typeof dato === 'string' ? dato : JSON.stringify(dato)}`.slice(0, 600));
    }
    return si;
};
for (const nombre of (process.env.NAVEGADORES ?? 'chromium').split(',').map((x) => x.trim()).filter(Boolean)) {
    const navegador = await playwright[nombre].launch(), antes = fallas;
    for (const [w, h, cual] of [[393, 759, 'el celular'], [1180, 820, 'el iPad acostado'], [1440, 800, 'la compu']]) {
        const ctx = await navegador.newContext({ viewport: { width: w, height: h }, ...(w < 1300 ? { hasTouch: true } : {}) }), p = await ctx.newPage(), errores = [];
        p.on('pageerror', (e) => errores.push(String(e.stack ?? e).slice(0, 300)));
        p.on('console', (m) => m.type() === 'error' && errores.push(m.text().slice(0, 300)));
        await p.goto(B);
        ok(`${nombre}, ${cual}: el inicio se ve`, await p.waitForSelector('.inicio-puertas', { timeout: 30000 }).then(() => true, () => false));
        let vacias = 0;
        for (const ruta of RUTAS) {
            const habia = errores.length;
            await p.goto(B + ruta);
            await p.waitForTimeout(350);
            const hay = await p.evaluate(() => document.getElementById('app').innerText.trim().length);
            if (!ok(`${nombre}, ${cual}: ${ruta} se ve y sin errores`, hay > 15 && errores.length === habia, { letras: hay, errores: errores.slice(habia) })) vacias++;
        }
        // Lo que anda sin señal: se guarda todo y, sin red, abre igual (en una pestaña nueva).
        if (w === 393) {
            const guardo = await p.evaluate(async () => {
                await navigator.serviceWorker.ready;
                for (let i = 0; i < 600 && !navigator.serviceWorker.controller; i++) await new Promise((r) => setTimeout(r, 200));
                const nombres = await caches.keys();
                return { controla: Boolean(navigator.serviceWorker.controller), versiones: nombres.length, archivos: nombres.length ? (await (await caches.open(nombres[0])).keys()).length : 0 };
            }).catch((e) => ({ error: String(e) }));
            ok(`${nombre}: guarda la app para andar sin señal`, guardo.controla && guardo.versiones === 1 && guardo.archivos > 1000, guardo);
            // Sin señal de verdad: el servidor deja de contestar (corta cada pedido), y la app tiene que salir de lo guardado.
            apagado = true;
            const q = await ctx.newPage(), sin = [];
            q.on('pageerror', (e) => sin.push(String(e.stack ?? e).slice(0, 300)));
            const abrio = await q.goto(B).then(() => q.waitForSelector('.inicio-puertas', { timeout: 20000 })).then(() => true, (e) => (sin.push(String(e).slice(0, 300)), false));
            ok(`${nombre}: sin señal, abre`, abrio && sin.length === 0, sin);
            if (abrio) {
                await q.goto(`${B}#/rondas`);
                await q.waitForTimeout(400);
                ok(`${nombre}: sin señal, Rondas guardadas se ve`, (await q.evaluate(() => document.getElementById('app').innerText.trim().length)) > 15 && sin.length === 0, sin);
            }
            apagado = false;
        }
        await ctx.close();
    }
    await navegador.close();
    console.log(`${nombre}: ${fallas === antes ? 'abre todo, con y sin señal' : `${fallas - antes} cosas mal`}`);
}
servidor.close();
console.log(fallas ? `Abre: ${fallas} cosa${fallas > 1 ? 's' : ''} mal.` : 'Abre: todo bien.');
process.exit(fallas ? 1 : 0);
