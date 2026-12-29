// Prueba cada formato de la pantalla compartida (Grande, Mediano, Chico; Leyenda, Ídolo, Crack; la grilla; Más grande o
// más chico; Mejor o peor; la pirámide) por todos lados: el paso 1, la cancha con el micrófono falso, la ronda guardada y la pantalla del video.
// Un formato es un formato: lo que se arregla en uno no puede romper otro. Se corre antes de publicar cualquier cambio
// en js/categorias*.js (las pantallas y los motores), los *-video.js o js/rondas-*.js.
//
//   python3 -m http.server 8765          (en otra terminal, desde la carpeta del repo)
//   node scripts/probar-formatos.mjs [video vertical, para la pantalla del video]
//
// Hace falta Playwright con Chromium (PLAYWRIGHT=ruta/a/playwright/index.mjs si no está instalado como «playwright»).
// Sin video, la pantalla del video no se prueba. Termina con 1 si algo falla.

const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright');
const BASE = process.env.PFC_URL ?? 'http://localhost:8765/index.html';
const video = process.argv[2];

const FORMATOS = [
    { nombre: 'Grande, Mediano, Chico', hash: '#/categorias/clubes', todos: false },
    { nombre: 'Leyenda, Ídolo, Crack', hash: '#/categorias/jugadores', nombres: true, todos: false },
    { nombre: 'Grilla de gráficas', hash: '#/grilla', nombres: true, todos: true },
    { nombre: 'Grilla, RESPONDIÓ / NO SABE', hash: '#/grilla/pais', nombres: true, todos: true, respondio: true },
    { nombre: 'Más grande o más chico', hash: '#/escala', todos: false, estiloEscala: 'escudos' },
    { nombre: 'Mejor o peor', hash: '#/escala/mejor', nombres: true, todos: false, estiloEscala: 'mejor', circulo: 'Cuatro Prueba' },
    { nombre: 'Pirámide', hash: '#/piramide', nombres: true, todos: true, estiloEscala: 'piramide', circulo: 'Cuatro Prueba', escalones: '100, 50, 10' }
];

const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
const filas = [];
let falla = false;
// ¿Hay algo dibujado en el lienzo? (cuántos píxeles no transparentes)
const dibujado = (p, sel) => p.$eval(sel, (c) => {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 16) if (d[i] > 0) n++;
    return n;
});

// FORMATO=«nombre» prueba uno solo.
for (const F of FORMATOS.filter((f) => !process.env.FORMATO || f.nombre === process.env.FORMATO)) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await ctx.newPage();
    const errores = [];
    p.on('pageerror', (e) => errores.push(String(e)));
    p.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
    const fila = { formato: F.nombre };
    const paso = async (que, hacer) => {
        try {
            await hacer();
            fila[que] = errores.length ? `FALLA: ${errores[0]}` : 'bien';
        } catch (e) {
            fila[que] = `FALLA: ${String(e.message ?? e).split('\n')[0]}`;
        }
        if (fila[que] !== 'bien') falla = true;
    };
    // `otraVez`: se vuelve al paso 1 con lo elegido ya guardado. No se escribe nada de nuevo (escribir un nombre mientras
    // el anterior se está sumando era una carrera, y en GitHub a veces se perdía): solo se comprueba que sigue elegido.
    const elegir = async (otraVez = false) => {
        await p.goto(BASE + F.hash);
        await p.waitForSelector('.cat-pagina');
        await p.waitForSelector('#cat-archivo', { state: 'attached' }); // el paso 1, ya pintado
        // Cada formato tiene su dirección y no se puede pasar a otro desde el paso 1 (PF, 16/12/2026).
        if (await p.$('[data-estilo], [data-estilo-escala]')) throw new Error('el paso 1 deja pasar a otro formato');
        // La pirámide: los escalones se escriben juntos y quedan elegidos, en orden, antes que los demás.
        if (F.escalones && !otraVez) {
            await p.fill('#cat-nombre-texto', F.escalones);
            await p.click('#cat-nombre button');
            const cuantos = F.escalones.split(',').length;
            await p.waitForFunction((n) => document.querySelectorAll('.cat-orden-item').length >= n, cuantos);
        }
        if (F.nombres && !otraVez) {
            // En la pirámide, solo el jugador (lo escrito se suma elegido, y los escalones ya son los 3).
            for (const n of [...(F.escalones ? [] : ['Uno Prueba', 'Dos Prueba', 'Tres Prueba']), ...(F.circulo ? [F.circulo] : [])]) {
                // Cuántos hay con ese nombre antes: en el segundo y el tercer paso ya están los del primero, y hay que esperar a
                // que se sume uno más (si no, se seguía de largo con el nombre todavía sumándose).
                const cuantos = (n) => [...document.querySelectorAll('[data-escudo] small, #cat-propio option')].filter((x) => (x.firstChild?.textContent ?? x.textContent) === n).length;
                const antes = await p.evaluate(cuantos, n);
                await p.fill('#cat-nombre-texto', n);
                await p.click('#cat-nombre button');
                // Aparece entre las tarjetas (o, si ya es el del círculo de «Mejor o peor», en su lista).
                await p.waitForFunction(([n, antes]) => [...document.querySelectorAll('[data-escudo] small, #cat-propio option')].filter((x) => (x.firstChild?.textContent ?? x.textContent) === n).length > antes, [n, antes]);
            }
        }
        // «Mejor o peor»: el del círculo se elige aparte (y sale de los rivales).
        if (F.circulo && !otraVez) {
            const v = await p.$$eval('#cat-propio option', (xs, n) => xs.find((x) => x.textContent === n)?.value, F.circulo);
            await p.selectOption('#cat-propio', v);
            await p.waitForTimeout(400);
        }
        // Los primeros 3 (sin tocar los que ya están elegidos: tocarlos los saca). En la pirámide, ya están los 3 escalones.
        const todos = await p.$$eval('[data-escudo]', (xs) => xs.map((x) => x.dataset.escudo));
        for (const n of F.escalones ? [] : todos.slice(0, 3)) {
            const ya = await p.$eval(`[data-escudo="${n}"]`, (x) => x.classList.contains('juego'));
            if (!ya) await p.click(`[data-escudo="${n}"]`);
        }
    };
    await paso('paso 1', async () => {
        await elegir();
        const n = await p.$$eval('.cat-orden-item', (xs) => xs.length);
        if (n < 3) throw new Error(`quedaron ${n} elegidos`);
    });
    await paso('cancha y ronda', async () => {
        await p.click('[data-cancha]');
        await p.waitForSelector('[data-cat="0"]');
        await p.click('[data-accion="principal"]');
        for (const c of [0, 1, 0]) {
            await p.waitForTimeout(1500);
            await p.click(`[data-cat="${c}"]`);
        }
        await p.waitForSelector('.cancha-marcar', { timeout: 15000 });
        await p.click('.cancha-marcar');
        await p.waitForFunction(() => location.hash.startsWith('#/rondas/'), null, { timeout: 15000 });
        await p.waitForTimeout(2500);
        const n = await dibujado(p, 'canvas');
        if (!n) throw new Error('la vista de la ronda quedó vacía');
    });
    if (video) {
        await paso('pantalla del video', async () => {
            await elegir(true);
            const quedan = await p.$$eval('.cat-orden-item', (xs) => xs.length);
            if (quedan < 3) throw new Error(`al volver al paso 1 quedaron ${quedan} elegidos`);
            await p.setInputFiles('#cat-archivo', video);
            await p.waitForSelector('video');
            // Que el video esté cargado de verdad (no un tiempo fijo: en una compu cargada no alcanzaba).
            // Si no llega, se dice cómo estaba el video: en GitHub a veces no llega en 90 s, y sin esto no se sabe por qué.
            const comoEsta = () => p.evaluate(() => { const v = document.querySelector('video'); return v ? `listo ${v.readyState}, red ${v.networkState}, error ${v.error?.code ?? 'no'} ${v.error?.message ?? ''}, en ${v.currentTime.toFixed(2)} de ${v.duration}, ${v.seeking ? 'buscando' : 'quieto'}, ${v.paused ? 'en pausa' : 'andando'}, ${String(v.currentSrc).slice(0, 30)}, aviso: ${document.querySelector('#cat-estado, #fv-estado, .ronda-nota.rojo')?.textContent?.slice(0, 120) ?? ''}` : `sin video: ${document.querySelector('#cat-sin-video')?.textContent?.slice(0, 80) ?? ''}`; }).catch((e) => String(e).slice(0, 80));
            const esperar = (que, ...resto) => p.waitForFunction(...resto).catch(async (e) => { throw new Error(`${que}: ${String(e.message).split('\n')[0]} · ${await comoEsta()}`); });
            await esperar('el video no cargó', () => { const v = document.querySelector('video'); return v && v.readyState >= 2 && v.duration > 0; }, null, { timeout: 90000 });
            // Ir a un segundo: espera a que el video llegue y a que la pantalla dibuje dos cuadros con ese momento.
            const ir = async (t) => {
                await p.evaluate((t) => { document.querySelector('video').currentTime = t; }, t);
                await esperar(`el video no llegó al segundo ${t}`, (t) => { const v = document.querySelector('video'); return !v.seeking && v.readyState >= 2 && Math.abs(v.currentTime - t) < 0.05; }, t, { timeout: 90000 });
                await p.evaluate(() => new Promise((listo) => requestAnimationFrame(() => requestAnimationFrame(listo))));
                await p.waitForTimeout(300);
            };
            await ir(1);
            const alArranque = await dibujado(p, '#cat-encima');
            if (F.todos && !alArranque) throw new Error('al arranque no se ve la grilla entera');
            await ir(2);
            await p.keyboard.press('p');
            await ir(4);
            if (!(await dibujado(p, '#cat-encima'))) throw new Error('con la presentación marcada no se ve nada');
            await ir(9);
            await p.keyboard.press('1');
            await ir(9.6);
            if (!(await dibujado(p, '#cat-encima'))) throw new Error('después de la respuesta no se ve nada');
            // Con RESPONDIÓ: OTRO JUGADOR (los dos del mismo país); en los demás, ni el botón.
            if (!!F.respondio !== !!(await p.$('#cat-otro'))) throw new Error(F.respondio ? 'falta OTRO JUGADOR' : 'aparece OTRO JUGADOR');
            if (F.respondio) {
                const foto = () => p.$eval('#cat-encima', (c) => c.toDataURL());
                await ir(9.9);
                const antes = await foto();
                await ir(9.6);
                await p.keyboard.press('o');
                await ir(9.9);
                // La foto del otro jugador se carga aparte: se le da hasta 10 s para aparecer, en vez de mirar una sola vez.
                const cambio = await p.waitForFunction((antes) => document.querySelector('#cat-encima').toDataURL() !== antes, antes, { timeout: 10000, polling: 250 }).then(() => true, () => false);
                if (!cambio) throw new Error('OTRO no cambió la gráfica');
                if (!(await dibujado(p, '#cat-encima'))) throw new Error('con OTRO no se ve nada');
            }
            // CORTAR EL VIDEO: guarda y va directo a cortar, con el video ya elegido y la gráfica puesta.
            // (con hasta 90 s de espera: en GitHub, con las máquinas cargadas, los formatos con fotos tardaron más de 30 s: 28/12/2026)
            await p.click('#cat-cortar');
            await p.waitForFunction(() => /^#\/rondas\/.+\/camara$/.test(location.hash), null, { timeout: 90000 });
            await p.waitForSelector('#cam-arriba-armar:not([disabled])', { timeout: 90000 });
            await p.evaluate(() => { document.getElementById('cam-video').currentTime = 9.6; });
            await p.waitForTimeout(700);
            if (!(await dibujado(p, '#cam-grafica'))) throw new Error('al cortar el video no se ve la gráfica');
        });
    }
    filas.push(fila);
    await ctx.close();
}
await b.close();
console.table(filas);
console.log(falla ? 'ALGO FALLA' : 'Todos los formatos, bien.');
process.exit(falla ? 1 : 0);
