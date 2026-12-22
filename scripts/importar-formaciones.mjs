// Trae a PF Cancha las formaciones de «Partidos míticos» y «Formaciones históricas» de MapaFut (PF, 20/12/2026), para
// «Adivina la formación» (js/formacion.js). Arma js/formaciones.js con los once titulares de cada partido (nombre,
// apellido, línea y orden), los suplentes que entraron (con su pista) y los que no jugaron ese partido («trampas»: los
// ofrece «Arma y comprueba»), y los escudos de los clubes y sus rivales, achicados a 300 × 300 en WebP en
// img/formaciones/. El técnico no se trae.
//
// Uso (en la Mac, con MapaFut al lado de pf-cancha; desde la nube, con una copia de esos archivos):
//   node scripts/importar-formaciones.mjs ../MapaFut
// Necesita python3 con Pillow para los escudos. Después, python3 scripts/preparar-imagenes.py.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const mapafut = process.argv[2] || join(raiz, '..', 'MapaFut');
const fuente = join(mapafut, 'src/js/data/partidos-miticos.ts');
if (!existsSync(fuente)) {
    console.error(`No encuentro ${fuente}. Pasale la carpeta de MapaFut: node scripts/importar-formaciones.mjs <carpeta>`);
    process.exit(1);
}

// Los tres objetos del archivo de MapaFut, sin los tipos de TypeScript.
const lineas = readFileSync(fuente, 'utf8').split('\n');
const tramo = (desde, hasta) => {
    const i = lineas.findIndex((l) => l.startsWith(desde));
    const j = lineas.findIndex((l, k) => k > i && l.startsWith(hasta));
    if (i < 0 || j < 0) throw new Error(`No encuentro «${desde}» en partidos-miticos.ts`);
    return lineas.slice(i, j + 1).join('\n');
};
const codigo = [
    "const E = 'assets/escudos/';",
    tramo('export const ESCUDOS_MITICOS', '};'),
    lineas.find((l) => l.startsWith('const bastones')).replace('(a: string, b: string)', '(a, b)'),
    tramo('export const CAMISETAS_MITICOS', '};'),
    tramo('export const PARTIDOS_MITICOS', '};')
].join('\n').replaceAll('export const', 'const') + '\nexport { ESCUDOS_MITICOS, CAMISETAS_MITICOS, PARTIDOS_MITICOS };\n';
const temporal = join(tmpdir(), `formaciones-${Date.now()}.mjs`);
writeFileSync(temporal, codigo);
const { ESCUDOS_MITICOS, CAMISETAS_MITICOS, PARTIDOS_MITICOS } = await import(temporal);

// Los clubes, en el orden en que se muestran, con su nombre y sus colores de arranque (cada uno los puede cambiar).
const CLUBES = {
    river: ['River Plate', 'RIVER'],
    boca: ['Boca Juniors', 'BOCA'],
    racing: ['Racing Club', 'RACING'],
    sanlorenzo: ['San Lorenzo', 'SAN LORENZO'],
    independiente: ['Independiente', 'INDEPENDIENTE'],
    realmadrid: ['Real Madrid', 'REAL MADRID'],
    barcelona: ['Barcelona', 'BARCELONA'],
    'mx-america': ['América', 'AMÉRICA'],
    'mx-chivas': ['Chivas', 'CHIVAS'],
    'mx-cruzazul': ['Cruz Azul', 'CRUZ AZUL'],
    'mx-pumas': ['Pumas', 'PUMAS'],
    'mx-tigres': ['Tigres', 'TIGRES'],
    'mx-monterrey': ['Monterrey', 'MONTERREY'],
    'mx-toluca': ['Toluca', 'TOLUCA']
};
const HEX = /#[0-9a-f]{6}/i;
const clubes = {};
for (const [k, [nombre, corto]] of Object.entries(CLUBES)) {
    if (!PARTIDOS_MITICOS[k]) continue;
    const c = CAMISETAS_MITICOS[k] ?? {};
    clubes[k] = { nombre, corto, camiseta: (c.svg?.match(HEX)?.[0] ?? '#FFFFFF').toUpperCase(), acento: (c.club ?? '#19E065').toUpperCase() };
}

// Los escudos: de MapaFut a img/formaciones/<clave>.webp (300 × 300 como mucho, centrados en un cuadrado transparente).
const carpeta = join(raiz, 'img/formaciones');
mkdirSync(carpeta, { recursive: true });
const usados = new Set([...Object.keys(clubes), ...Object.values(PARTIDOS_MITICOS).flat().map((p) => p.rival)]);
const escudos = {};
for (const k of [...usados].sort()) {
    const src = ESCUDOS_MITICOS[k];
    if (!src) {
        console.warn(`Sin escudo en MapaFut: ${k}`);
        continue;
    }
    const nombre = `${k}.webp`;
    execFileSync('python3', ['-c', `
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGBA')
caja = im.getbbox()
if caja: im = im.crop(caja)
im.thumbnail((300, 300), Image.LANCZOS)
lado = max(im.size)
fondo = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
fondo.paste(im, ((lado - im.width) // 2, (lado - im.height) // 2))
fondo.save(sys.argv[2], 'WEBP', quality=92)
`, join(mapafut, 'public', src), join(carpeta, nombre)]);
    escudos[k] = `img/formaciones/${nombre}`;
}

// Los partidos: solo lo que va en la gráfica.
const formaciones = {};
for (const k of Object.keys(clubes)) {
    formaciones[k] = PARTIDOS_MITICOS[k].map((p) => ({
        id: p.id,
        titulo: p.titulo,
        torneo: p.torneo,
        fecha: p.fecha,
        rival: p.rival,
        local: p.local !== false,
        gl: p.gl,
        gr: p.gr,
        ...(p.nota ? { nota: p.nota } : {}),
        titulares: p.titulares.map((t) => [t.nombre, t.ap, t.l, t.o]),
        ...(p.banco?.length ? { banco: p.banco.map((t) => [t.nombre, t.ap, t.clave ?? '']) } : {}),
        ...(p.trampas?.length ? { trampas: p.trampas.map((t) => [t.nombre, t.ap]) } : {})
    }));
}

const texto = `// Las formaciones de «Adivina la formación» (js/formacion.js), traídas de MapaFut con
// scripts/importar-formaciones.mjs (no se edita a mano: se vuelve a correr el script). Cada partido trae sus once
// titulares como [nombre, apellido, línea (ARQ, DEF, MED o DEL), orden en la línea, de derecha a izquierda]; si hay,
// banco: los que entraron, como [nombre, apellido, pista], y trampas: del plantel, que no jugaron, como [nombre, apellido].
// El club es el de los titulares; gl son sus goles y gr los del rival; local dice de qué lado va cada escudo.
// Los ids son los de MapaFut y no se renombran: los ajustes de cada partido se guardan con ellos.

export const CLUBES_FORMACION = ${JSON.stringify(clubes, null, 4)};

export const ESCUDOS_FORMACION = ${JSON.stringify(escudos, null, 4)};

export const FORMACIONES = ${JSON.stringify(formaciones)};
`;
writeFileSync(join(raiz, 'js/formaciones.js'), texto);
const n = Object.values(formaciones).flat().length;
console.log(`Formaciones: ${n} partidos de ${Object.keys(clubes).length} clubes. Escudos: ${Object.keys(escudos).length}.`);
