// Trae los planteles y las fotos de MapaFut a PF Cancha.
//
// Uso, desde la carpeta pf-cancha (hace falta Node 24):
//   node scripts/importar-mapafut.mjs
//   node scripts/importar-mapafut.mjs /otra/ruta/a/MapaFut
//
// Lee src/data/svsq-clubes.ts de MapaFut (por defecto, la carpeta MapaFut que está al lado de esta),
// escribe js/planteles.js y copia a img/<club>/ las fotos de los jugadores que siguen en el club.
// No toca nada de MapaFut: solo lee.

import { copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const mapafut = resolve(process.argv[2] ?? join(raiz, '..', 'MapaFut'));
const fichas = join(mapafut, 'src', 'data', 'svsq-clubes.ts');

if (!existsSync(fichas)) {
    console.error(`No encuentro ${fichas}. Pasá la carpeta de MapaFut: node scripts/importar-mapafut.mjs /ruta/a/MapaFut`);
    process.exit(1);
}

let SVSQ_CLUBES;
try {
    ({ SVSQ_CLUBES } = await import(pathToFileURL(fichas).href));
} catch (error) {
    console.error('No pude leer las fichas de MapaFut. ¿Estás con Node 24? (node -v)');
    console.error(error.message);
    process.exit(1);
}

const apellido = (j) => {
    if (j.corto) return j.corto.toUpperCase();
    const partes = j.nombre.trim().split(/\s+/);
    return (partes.length > 1 ? partes.slice(1).join(' ') : partes[0]).toUpperCase();
};

const planteles = {};
let fotos = 0;
for (const [slug, club] of Object.entries(SVSQ_CLUBES)) {
    const destino = join(raiz, 'img', slug);
    rmSync(destino, { recursive: true, force: true });
    mkdirSync(destino, { recursive: true });
    const jugadores = [];
    for (const j of club.jugadores) {
        if (j.retirado) continue;
        const origen = join(mapafut, 'public', club.carpeta, j.foto);
        if (!existsSync(origen)) {
            console.warn(`  Falta la foto de ${j.nombre}: ${origen}`);
            continue;
        }
        copyFileSync(origen, join(destino, j.foto));
        fotos++;
        jugadores.push({ id: j.id, nombre: j.nombre, apellido: apellido(j), puesto: j.puesto, foto: `img/${slug}/${j.foto}` });
    }
    // Dos con el mismo apellido (los Martínez de la Selección): va la inicial del nombre, «L. MARTÍNEZ».
    const veces = {};
    for (const j of jugadores) veces[j.apellido] = (veces[j.apellido] ?? 0) + 1;
    for (const j of jugadores) {
        if (veces[j.apellido] > 1) j.apellido = `${j.nombre.trim()[0].toUpperCase()}. ${j.apellido}`;
    }
    // Si con la inicial siguen iguales (Lisandro y Lautaro Martínez), va el nombre completo.
    const otra = {};
    for (const j of jugadores) otra[j.apellido] = (otra[j.apellido] ?? 0) + 1;
    for (const j of jugadores) {
        if (otra[j.apellido] > 1) j.apellido = j.nombre.trim().toUpperCase();
    }
    planteles[slug] = { nombre: club.nombre, colores: club.colores, jugadores };
    console.log(`${club.nombre}: ${jugadores.length} jugadores`);
}

const texto = '// Lo escribe scripts/importar-mapafut.mjs con los planteles de MapaFut. No se edita a mano.\n' +
    `export const PLANTELES = ${JSON.stringify(planteles, null, 2)};\n`;
writeFileSync(join(raiz, 'js', 'planteles.js'), texto);

// La lista de lo que el celular guarda para andar sin señal: las pantallas, las letras y todas las fotos.
const base = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/estilos.js', 'js/planteles.js',
    'fonts/anton.woff2', 'fonts/plus-jakarta-sans-latin.woff2', 'manifest.webmanifest', 'img/icono-192.png', 'img/icono-512.png'];
const todas = Object.values(planteles).flatMap((c) => c.jugadores.map((j) => j.foto));
const version = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
writeFileSync(join(raiz, 'sw-archivos.js'),
    '// Lo escribe scripts/importar-mapafut.mjs. No se edita a mano.\n' +
    `self.VERSION = 'pfc-${version}';\nself.ARCHIVOS = ${JSON.stringify([...base, ...todas], null, 1)};\n`);
console.log(`Listo: ${Object.keys(planteles).length} clubes y ${fotos} fotos.`);
