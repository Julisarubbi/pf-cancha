// Compara lo que sale de ARMAR VIDEO entre la versión de ahora (la carpeta del repo) y una anterior (un commit), píxel
// por píxel, en todos los formatos y en cada tamaño de salida: el lienzo entero del juego (campeones, carrera, falta,
// ¿Se va o se queda?, el Top), el magenta en 4K con su fondo y el transparente de los formatos de categorías. En falta
// y en carrera, con las cuatro transiciones. Así se sabe, antes de subir, que un cambio no tocó la calidad de la exportación (o
// exactamente dónde la tocó, si el cambio era a propósito). PF, 18/12/2026.
//
//   node scripts/comparar-exportacion.mjs <carpeta con rondas .json> [commit, por defecto HEAD]
//
// Las rondas son las de «Guardar en Archivos» (una de cada juego que se quiera revisar). El commit anterior se arma en
// una carpeta aparte con `git worktree` (solo en la copia de la nube: en la Mac de PF no se corre git) y se sirve en
// otro puerto, igual que la de ahora; al terminar se borra. Hace falta Playwright con Chromium
// (PLAYWRIGHT=ruta/a/playwright/index.mjs si no está instalado como «playwright»). Termina con 1 si algo difiere.

import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright');
const carpeta = process.argv[2];
const base = process.argv[3] ?? 'HEAD';
if (!carpeta || !fs.existsSync(carpeta)) {
    console.error('Uso: node scripts/comparar-exportacion.mjs <carpeta con rondas .json> [commit]');
    process.exit(2);
}
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CUADROS = Number(process.env.CUADROS ?? 24); // cuadros por ronda y salida, repartidos por todo el video

const rondas = fs.readdirSync(carpeta).filter((f) => f.endsWith('.json')).sort().map((f) => {
    const datos = JSON.parse(fs.readFileSync(path.join(carpeta, f), 'utf8'));
    return [f.replace(/\.json$/, ''), datos.ronda ?? datos];
}).filter(([, r]) => r && typeof r.id === 'string');
if (!rondas.length) {
    console.error(`No hay rondas en ${carpeta}.`);
    process.exit(2);
}

// Las dos versiones, cada una servida en su puerto.
const anterior = fs.mkdtempSync(path.join(os.tmpdir(), 'pfc-anterior-'));
execFileSync('git', ['-C', repo, 'worktree', 'add', '--detach', '-q', anterior, base]);
const servir = (dir, puerto) => spawn('python3', ['-m', 'http.server', String(puerto), '--bind', '127.0.0.1'], { cwd: dir, stdio: 'ignore' });
const PUERTOS = { antes: 8771, ahora: 8772 };
const servidores = [servir(anterior, PUERTOS.antes), servir(repo, PUERTOS.ahora)];
const limpiar = () => {
    for (const s of servidores) s.kill();
    try {
        execFileSync('git', ['-C', repo, 'worktree', 'remove', '--force', anterior]);
    } catch {
        /* ya no está */
    }
};
process.on('exit', limpiar);
await new Promise((ok) => setTimeout(ok, 1200));

// Lo mismo que dibuja armarVideo (js/rondas-pantalla.js) en cada salida. Una huella de todos los píxeles por cuadro.
async function huellas(pagina, r, cuadros) {
    return pagina.evaluate(async ({ r, cuadros }) => {
        const J = await import('/js/juegos-ronda.js');
        const MM = await import('/js/motor-magenta.js');
        const j = J.juegoDe(r);
        await j.preparar(r);
        const inicio = j.inicio?.(r) ?? 0;
        const dur = Math.round((j.duracion(r) - inicio) * 10) / 10;
        const ts = Array.from({ length: cuadros }, (_, k) => (k / Math.max(1, cuadros - 1)) * dur);
        const huella = (c) => {
            const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
            let h1 = 2166136261, h2 = 0;
            for (let i = 0; i < d.length; i++) {
                h1 = Math.imul(h1 ^ d[i], 16777619);
                h2 = (h2 + d[i] * ((i % 251) + 1)) >>> 0;
            }
            return (h1 >>> 0).toString(16) + h2.toString(16);
        };
        const salidas = [];
        if (j.salida) salidas.push(['magenta 4K', j.salida, 'magenta']);
        if (j.transparente) salidas.push(['transparente', j.transparente, 'png']);
        if (!j.salida) salidas.push(['entero', { ancho: j.ancho, alto: j.alto }, 'entero']);
        const out = {};
        for (const [rotulo, tam, como] of salidas) {
            const c = Object.assign(document.createElement('canvas'), { width: tam.ancho, height: tam.alto });
            const recorte = (x, t) => j.dibujar(x, t + inicio, r, r.aciertos, { recorte: true });
            const fondo = como === 'magenta' && j.magenta ? MM.elegirFondo(recorte, dur) : null;
            const hs = [];
            for (const t of ts) {
                const x = c.getContext('2d');
                x.setTransform(1, 0, 0, 1, 0, 0);
                x.clearRect(0, 0, c.width, c.height);
                if (como === 'png') j.dibujar(x, t + inicio, r, r.aciertos, { fondo: false });
                else if (fondo) MM.conFondoEnBloques(x, MM.FONDOS[fondo], (y) => recorte(y, t));
                else j.dibujar(x, t + inicio, r);
                hs.push(huella(c));
            }
            out[`${rotulo} ${tam.ancho}×${tam.alto}${fondo ? ` (fondo ${fondo})` : ''}`] = { hs, ts };
        }
        return out;
    }, { r, cuadros });
}

const casos = [];
for (const [nombre, r] of rondas) {
    if (r.juego === 'falta' || r.juego === 'carrera') for (const tr of ['sale', 'corte', 'barrido', 'fundido']) casos.push([`${nombre} · ${tr}`, { ...r, transicion: tr }]);
    else casos.push([nombre, r]);
}

const navegador = await chromium.launch();
const resultado = {};
const errores = [];
for (const [version, puerto] of Object.entries(PUERTOS)) {
    const pagina = await navegador.newPage();
    pagina.on('pageerror', (e) => errores.push(`${version}: ${e}`));
    await pagina.goto(`http://127.0.0.1:${puerto}/index.html#/`);
    for (const [nombre, r] of casos) {
        try {
            for (const [salida, x] of Object.entries(await huellas(pagina, r, CUADROS))) {
                (resultado[`${nombre} · ${salida}`] ??= {})[version] = x;
            }
        } catch (e) {
            errores.push(`${version} · ${nombre}: ${String(e.message ?? e).split('\n')[0]}`);
        }
    }
    await pagina.close();
}
await navegador.close();

let difiere = errores.length > 0;
for (const [caso, v] of Object.entries(resultado)) {
    if (!v.antes || !v.ahora) {
        difiere = true;
        console.log(`${caso.padEnd(64)} solo en la versión ${v.antes ? 'anterior' : 'de ahora'}`);
        continue;
    }
    const distintos = v.ahora.ts.filter((t, i) => v.antes.hs[i] !== v.ahora.hs[i]);
    if (distintos.length) difiere = true;
    console.log(`${caso.padEnd(64)} ${v.ahora.hs.length - distintos.length} de ${v.ahora.hs.length} cuadros idénticos${distintos.length ? ` · distintos a los ${distintos.map((t) => t.toFixed(1)).join(', ')} s` : ''}`);
}
for (const e of errores) console.log(`ERROR ${e}`);
console.log(difiere ? `La exportación cambió respecto de ${base}.` : `Exportación idéntica a ${base}, píxel por píxel.`);
process.exit(difiere ? 1 : 0);
