// Trae a PF Cancha las carreras de «¿Quién es?» de MapaFut, para el juego «¿De quién es esta carrera?».
//
// Uso, desde la carpeta pf-cancha:
//   node --experimental-strip-types scripts/importar-carreras.mjs <carpeta de MapaFut> [<carpeta de escudos de PF>]
// Sin la carpeta de escudos de PF, usa escudos-pf/ del repo: los mismos escudos, achicados a 600 × 600 en WebP,
// con las mismas carpetas y los mismos nombres (así se puede correr desde una copia del repo en la nube).
// Después: python3 scripts/preparar-imagenes.py (achica escudos y estadios, y arma la lista para andar sin señal).
//
// Lee de MapaFut las carreras de cada página de club (src/js/data/trayectorias-clubes.ts) y sus escudos.
// Si un club tiene escudo en la carpeta de PF (los de Canva), usa ese; si no, el de MapaFut.
// Escribe js/carreras.js y scripts/imagenes-pedidas.json. No toca nada de MapaFut ni de la carpeta de escudos.

import { existsSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { separarPrestamos } from '../js/etapas.js';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const mapafut = resolve(process.argv[2] ?? join(raiz, '..', 'MapaFut'));
const escudosDelRepo = join(raiz, 'escudos-pf');
const carpetaPF = process.argv[3] ? resolve(process.argv[3]) : existsSync(escudosDelRepo) ? escudosDelRepo : null;
const datos = join(mapafut, 'src', 'js', 'data');
if (!existsSync(join(datos, 'trayectorias-clubes.ts'))) {
    console.error(`No encuentro las carreras en ${datos}.`);
    process.exit(1);
}
const cargar = (archivo) => import(pathToFileURL(join(datos, archivo)).href);
const { trayectoriasDe, nivelesClub, ESCUDOS_EXTRA } = await cargar('trayectorias-clubes.ts');
const { CLUBES } = await cargar('clubes.ts');
const { CLUBES_EXTERIOR } = await cargar('carreras.ts');
const { SVSQ_CLUBES } = await import(pathToFileURL(join(mapafut, 'src', 'data', 'svsq-clubes.ts')).href);

// Los clubes de PF Cancha que tienen carreras en MapaFut, y el nombre del club en esas carreras.
const PAGINAS = {
    'celeste-y-blanca': 'Racing Club',
    'azul-y-oro': 'Boca Juniors',
    'banda-roja': 'River Plate',
    'el-ciclon': 'San Lorenzo',
    'el-rojo': 'Independiente',
    'el-canalla': 'Rosario Central',
    'el-merengue': 'Real Madrid',
    'el-cule': 'Barcelona'
};

// Los clubes que no están en «¿Se va o se queda?»: nombre y colores para la lista de clubes.
const CLUBES_SOLO_CARRERA = {
    'el-canalla': { nombre: 'Rosario Central', franjas: ['#003d7d', '#ffd100'] },
    'el-merengue': { nombre: 'Real Madrid', franjas: ['#ffffff', '#febe10', '#ffffff'] },
    'el-cule': { nombre: 'Barcelona', franjas: ['#a50044', '#004d98'] }
};

const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[´'`’]/g, '').replace(/[^a-z0-9]/g, '');
const slugDe = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---------- Escudos de MapaFut ----------
const alias = {};
const sumar = (nombre, otros, ruta) => {
    const claves = new Set([norm(nombre), ...(otros ?? []).map(norm)]);
    for (const c of claves) if (!alias[c]) alias[c] = { claves, ruta };
};
CLUBES.forEach((c) => sumar(c.nombre, c.alias, c.escudoOriginalUrl));
Object.values(CLUBES_EXTERIOR).forEach((c) => sumar(c.nombre, c.alias, c.escudo));
Object.entries(ESCUDOS_EXTRA).forEach(([n, ruta]) => sumar(n, [], ruta));

// ---------- Escudos de PF (la carpeta de Canva) ----------
// Los que tienen otro nombre en la carpeta. La clave es el nombre del club en las carreras de MapaFut.
const A_MANO = {
    'River Plate': 'Argentina/RIVER.png',
    'Villarreal': 'España/VILLAREAL.png',
    'Olympique de Marsella': 'Francia/OLYMPIQUE MARSELLA.png',
    'Olympique de Lyon': 'Francia/OLYMPIQUE LYON.png',
    'Newcastle United': 'Inglaterra/NEWCASTLE.png',
    'Real Zaragoza': 'España/Zaragoza.png',
    'Gimnasia y Esgrima La Plata': 'Argentina/GIMNASIA (LP).png',
    'Nacional': 'Uruguay/NACIONAL.png',
    'Nacional (Uruguay)': 'Uruguay/NACIONAL.png',
    'Nacional de Montevideo': 'Uruguay/NACIONAL.png',
    'Nacional (Paraguay)': 'Paraguay/NACIONAL (P).png',
    'River Plate de Montevideo': 'Uruguay/RIVER PLATE.png',
    'Arsenal de Sarandí': 'Resto del mundo/ARSENAL (S).png',
    'Deportivo Alavés': 'España/ALAVÉS.png',
    'Club América': 'México/AMÉRICA.png',
    'Estudiantes de Río Cuarto': 'Argentina/ESTUDIANTES (RC).png',
    'Sporting de Lisboa': 'Portugal/SPORTING LISBOA.png',
    'Barcelona SC': 'Ecuador/BARCELONA ECUADOR.png',
    'Kansas City Wizards': 'MLS/KANSAS CITY.png',
    'Estrasburgo': 'Francia/RACING STRASBOURG.png',
    'LDU Quito': 'Ecuador/LIGA DE QUITO.png',
    // Los de las carreras del Real Madrid y del Barcelona (21/12/2026).
    'Pumas UNAM': 'México/PUMAS.png',
    'Como': 'Italia/COMO 1907.png',
    'Marsella': 'Francia/OLYMPIQUE MARSELLA.png',
    'Valladolid': 'España/REAL VALLADOLID.png',
    'Leipzig': 'Alemania/RB LEIPZIG.png',
    'Leeds': 'Inglaterra/LEEDS UNITED.png',
    'Colonia': 'Alemania/COLONIA KOLN.png'
};
const NO_SON_CLUBES = new Set(['Liga Mierdica', 'Selecciones']);
const archivosPF = [];
if (carpetaPF && existsSync(carpetaPF)) {
    const recorrer = (dir) => {
        for (const f of readdirSync(dir).sort()) {
            const ruta = join(dir, f);
            if (statSync(ruta).isDirectory()) {
                if (!NO_SON_CLUBES.has(f)) recorrer(ruta);
            } else if (/\.(png|webp)$/i.test(f)) {
                const tallo = basename(f).replace(/\.(png|webp)$/i, '');
                archivosPF.push({
                    ruta,
                    n: norm(tallo),
                    n2: norm(tallo.replace(/\(.*?\)/g, '').replace(/\b(fc|cf|ac|sc|club|cd|ca|afc|ssc|as|ss|us)\b/gi, ''))
                });
            }
        }
    };
    recorrer(carpetaPF);
}
// Por ruta sin la extensión: A_MANO dice .png, y en escudos-pf/ son .webp.
const sinExtension = (ruta) => ruta.replace(/\.(png|webp)$/i, '').normalize('NFC');
const porNombrePF = new Map(archivosPF.map((a) => [sinExtension(a.ruta), a.ruta]));
function escudoPF(club) {
    if (!archivosPF.length) return null;
    if (A_MANO[club]) return porNombrePF.get(sinExtension(join(carpetaPF, A_MANO[club]))) ?? null;
    const claves = alias[norm(club)]?.claves ?? new Set([norm(club)]);
    const a = archivosPF.find((x) => claves.has(x.n)) ?? archivosPF.find((x) => claves.has(x.n2));
    return a ? a.ruta : null;
}
// Los escudos que PF mandó aparte, en la carpeta escudos/ del repo (nombre: el club en minúsculas y con guiones,
// en PNG): van antes que los de la carpeta de PF y los de MapaFut.
function escudoPropio(club) {
    const ruta = join(raiz, 'escudos', `${slugDe(club)}.png`);
    return existsSync(ruta) ? ruta : null;
}
function escudoMapaFut(club) {
    const ruta = alias[norm(club)]?.ruta;
    const enMapaFut = ruta ? join(mapafut, 'public', ruta) : null;
    if (enMapaFut && existsSync(enMapaFut)) return enMapaFut;
    // Desde una copia en la nube (sin las imágenes de MapaFut): el que ya se trajo antes, si está en el repo.
    const yaEsta = join(raiz, 'img', 'escudos', `${slugDe(club)}.webp`);
    return ruta && existsSync(yaEsta) ? yaEsta : enMapaFut;
}

// ---------- Las carreras ----------
// Una etapa por club seguido (dos contratos seguidos en el mismo club son una sola), sin los que no jugaron en primera.
function etapas(j) {
    const out = [];
    for (const [club, desde, hasta, marca] of j.clubes) {
        if (marca === 'x') continue;
        const ultima = out[out.length - 1];
        if (ultima && ultima.club === club) ultima.hasta = hasta;
        else out.push({ club, desde, hasta });
    }
    // El club dueño, partido alrededor de cada préstamo, en el orden en que pasó (js/etapas.js; PF, 27/12/2026).
    return separarPrestamos(out);
}
// Como en las placas de Canva: 5 escudos como mucho. Quedan el primero, el último, el del club (su etapa más
// larga) y, para completar, donde estuvo más tiempo. Siempre en orden, y sin el mismo escudo dos veces seguidas
// si se puede evitar (al saltear el club del medio, dos etapas en el mismo club quedarían pegadas).
function cinco(lista, clubPagina) {
    if (lista.length <= 5) return lista;
    const dura = (e) => e.hasta - e.desde + 1;
    const elegidos = new Set([0, lista.length - 1]);
    const delClub = lista.map((e, i) => [e, i]).filter(([e]) => e.club === clubPagina).sort((a, b) => dura(b[0]) - dura(a[0]));
    if (delClub.length) elegidos.add(delClub[0][1]);
    const resto = lista.map((e, i) => [e, i]).filter(([, i]) => !elegidos.has(i)).sort((a, b) => dura(b[0]) - dura(a[0]) || a[1] - b[1]);
    const pegados = (set) => {
        const v = [...set].sort((a, b) => a - b);
        return v.filter((x, k) => k && lista[x].club === lista[v[k - 1]].club).length;
    };
    // Primero las que despegan dos iguales, después las que no pegan ninguna, y si falta, cualquiera.
    for (const vale of [(a, d) => d < a, (a, d) => d <= a, () => true]) {
        for (const [, i] of resto) {
            if (elegidos.size >= 5) break;
            if (elegidos.has(i)) continue;
            if (vale(pegados(elegidos), pegados(new Set([...elegidos, i])))) elegidos.add(i);
        }
    }
    return lista.filter((_, i) => elegidos.has(i));
}
// El nombre de la placa: sin el apodo entre comillas. «Adrián «Maravilla» Martínez» → ADRIÁN MARTÍNEZ.
const placaDe = (nombre) => nombre.replace(/«[^»]*»/g, '').replace(/\s+/g, ' ').trim().toUpperCase();

const pedidos = new Map(); // destino → origen
const faltan = new Map(); // club → veces
const usos = new Map();
const deMapaFut = new Map();
const carreras = {};
for (const [slug, clubPagina] of Object.entries(PAGINAS)) {
    const jugadores = [];
    for (const j of trayectoriasDe(slug)) {
        const todas = etapas(j);
        const esc = [];
        for (const e of cinco(todas, clubPagina)) {
            usos.set(e.club, (usos.get(e.club) ?? 0) + 1);
            const pf = escudoPropio(e.club) ?? escudoPF(e.club);
            const origen = pf ?? escudoMapaFut(e.club);
            if (!origen || !existsSync(origen)) {
                faltan.set(e.club, (faltan.get(e.club) ?? 0) + 1);
                continue;
            }
            if (!pf) deMapaFut.set(e.club, (deMapaFut.get(e.club) ?? 0) + 1);
            const destino = `img/escudos/${slugDe(e.club)}.webp`;
            if (origen !== join(raiz, destino)) pedidos.set(destino, origen); // el que ya está en el repo, se deja
            esc.push({ club: e.club, anios: e.desde === e.hasta ? String(e.desde) : `${e.desde}-${e.hasta}`, src: destino });
        }
        if (esc.length < 2) continue;
        jugadores.push({ id: j.id, nombre: j.nombre, placa: placaDe(j.nombre), nivel: j.nivel, clubes: todas.length, esc });
    }
    const ficha = SVSQ_CLUBES[slug];
    const estadio = ficha?.fondo ? join(mapafut, 'public', ficha.fondo) : null;
    if (estadio && existsSync(estadio)) pedidos.set(`img/estadios/${slug}.webp`, estadio);
    carreras[slug] = {
        ...(CLUBES_SOLO_CARRERA[slug] ?? {}),
        niveles: nivelesClub(slug).map((n) => ({ id: n.id, titulo: n.titulo, desc: n.desc })),
        estadio: ficha?.fondo ? `img/estadios/${slug}.webp` : '',
        jugadores
    };
    console.log(`${clubPagina}: ${jugadores.length} carreras`);
}

writeFileSync(join(raiz, 'js', 'carreras.js'),
    '// Lo escribe scripts/importar-carreras.mjs con las carreras de MapaFut. No se edita a mano.\n' +
    `export const CARRERAS = ${JSON.stringify(carreras, null, 1)};\n`);
writeFileSync(join(raiz, 'scripts', 'imagenes-pedidas.json'),
    JSON.stringify([...pedidos].map(([destino, origen]) => ({ destino, origen })), null, 1) + '\n');

const conPF = [...usos.keys()].filter((c) => !deMapaFut.has(c) && !faltan.has(c)).length;
console.log(`Escudos: ${usos.size} clubes, ${conPF} con escudo de PF, ${deMapaFut.size} con el de MapaFut, ${faltan.size} sin escudo.`);
const lista = [...deMapaFut].sort((a, b) => b[1] - a[1]);
writeFileSync(join(raiz, 'scripts', 'escudos-de-mapafut.txt'),
    '# Clubes de las carreras que todavía usan el escudo de MapaFut, de más a menos usado.\n' +
    lista.map(([c, n]) => `${n}\t${c}`).join('\n') + '\n' +
    (faltan.size ? '\n# Sin escudo en ningún lado (no se muestran)\n' + [...faltan].map(([c, n]) => `${n}\t${c}`).join('\n') + '\n' : ''));
console.log(`La lista de los que usan el de MapaFut quedó en ${relative(raiz, join(raiz, 'scripts', 'escudos-de-mapafut.txt'))}.`);
