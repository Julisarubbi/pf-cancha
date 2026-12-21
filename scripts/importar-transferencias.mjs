// Trae a PF Cancha las ventas y las compras más caras de cada club de MapaFut, para «Adivinar la transferencia»
// desde la página de cada club (#/transferencias/<club>).
//
// Uso, desde la carpeta pf-cancha:
//   node --experimental-strip-types scripts/importar-transferencias.mjs <carpeta de MapaFut>
// Después: python3 scripts/preparar-imagenes.py (para que ande sin señal).
//
// Lee src/js/data/transferencias-clubes.ts de MapaFut y escribe js/transferencias.js. No toca nada de MapaFut.
// Los escudos son solo los de PF (escudos-pf/, PF, 20/12/2026: «quiero mantener todos con el mismo tamaño»): un club
// que no tiene el suyo queda sin escudo, el pase se ve pero no se puede elegir, y el script lo dice al final. Cuando PF
// manda el escudo, se suma a escudos-pf/ y se vuelve a correr este script.

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buscarEscudo } from '../js/carrera-pegada.js';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const mapafut = resolve(process.argv[2] ?? join(raiz, '..', 'MapaFut'));
const archivo = join(mapafut, 'src', 'js', 'data', 'transferencias-clubes.ts');
let texto;
try {
    texto = readFileSync(archivo, 'utf8');
} catch {
    console.error(`No encuentro las transferencias en ${archivo}.`);
    process.exit(1);
}
// Sin el import de las trayectorias: solo se usa para el autocompletar de MapaFut, y así alcanza con este archivo.
const viejo = "import { NOMBRES_CLUB, trayectoriasDe } from './trayectorias-clubes.ts';";
if (texto.split(viejo).length !== 2) {
    console.error('Cambió el principio de transferencias-clubes.ts: hay que revisar este script.');
    process.exit(1);
}
const carpeta = mkdtempSync(join(tmpdir(), 'transferencias-'));
const copia = join(carpeta, 'transferencias.ts');
writeFileSync(copia, texto.replace(viejo, 'const NOMBRES_CLUB = {}; const trayectoriasDe = () => [];'));
const { ventasDe, comprasDe, nivelesVentas, nivelesCompras } = await import(pathToFileURL(copia).href);
rmSync(carpeta, { recursive: true, force: true });

// Los clubes de PF Cancha que tienen transferencias en MapaFut.
const CLUBES = ['celeste-y-blanca', 'azul-y-oro', 'banda-roja', 'el-ciclon', 'el-rojo', 'el-canalla', 'el-merengue', 'el-cule'];
// Los que buscarEscudo no da por seguros pero PF tiene (mirados a mano), y los que daría mal: Ferro no es Cerro,
// Rangers no es Angers y Central Córdoba de Rosario no es el de Santiago del Estero.
const A_MANO = {
    'Gimnasia': ['Argentina', 'GIMNASIA (LP)'],
    'Estudiantes LP': ['Argentina', 'ESTUDIANTES (LP)'],
    'Portland': ['MLS', 'PORTLAND TIMBERS'],
    'Libertad': ['Paraguay', 'LIBERTAD'],
    'Betis': ['España', 'REAL BETIS'],
    'Oporto': ['Portugal', 'PORTO'],
    'Leipzig': ['Alemania', 'RB LEIPZIG'],
    'Atlético Nacional': ['Colombia', 'Atlético Nacional'],
    // Los que PF va mandando (PF, 20/12/2026), con el nombre corto que usa MapaFut.
    'Leeds': ['Inglaterra', 'LEEDS UNITED'],
    // Los 40 del 21/12/2026: estos cuatro, a mano (los demás los encuentra solos). Ferro no es Cerro, Rangers no es
    // Angers, Central Córdoba de Rosario no es el de Santiago del Estero y Royal Antwerp es Royal Amberes.
    'Ferro': ['Argentina', 'FERRO'],
    'Rangers': ['Resto del mundo', 'RANGERS'],
    'Central Córdoba (R)': ['Argentina', 'CENTRAL CÓRDOBA (R)'],
    'Royal Antwerp': ['Resto del mundo', 'ROYAL AMBERES']
};
// Los que buscarEscudo daría mal y todavía no tienen escudo de PF (ninguno, por ahora).
const SIN_ESCUDO_PF = new Set([]);
const srcCarpeta = (c, n) => encodeURI(`escudos-pf/${c}/${n}.webp`);
const faltan = new Map(); // club → pases que lo necesitan
function escudo(club) {
    if (A_MANO[club]) return srcCarpeta(...A_MANO[club]);
    const e = SIN_ESCUDO_PF.has(club) ? null : buscarEscudo(club);
    if (e?.seguro) return srcCarpeta(e.carpeta, e.nombre);
    faltan.set(club, (faltan.get(club) ?? 0) + 1);
    return null;
}
// El monto como en «Cuánto se pagó»: «€45.000.000»; los de otra época, con su moneda, tal cual; sin monto, LIBRE.
const monto = (p) => (p.montoTexto ? String(p.montoTexto).toUpperCase() : p.monto ? `€${Number(p.monto).toLocaleString('es-AR')}` : 'LIBRE');
// La temporada de Transfermarkt («25/26») con su siglo: 2025/26. Las de otra época traen el año.
function anio(p) {
    if (p.anio) return String(p.anio);
    const m = /^(\d{2})\/(\d{2})$/.exec(p.temporada ?? '');
    if (!m) return '';
    return `${Number(m[1]) >= 40 ? '19' : '20'}${m[1]}/${m[2]}`;
}

const datos = {};
for (const slug of CLUBES) {
    const lista = (pases, tipo) => pases.map((p) => {
        const otro = tipo === 'ventas' ? p.compra : p.vende;
        return { id: p.id, jugador: p.jugador, nivel: p.nivel, otro: { club: otro.nombre, src: escudo(otro.nombre) }, monto: monto(p), anio: anio(p) };
    });
    const ventas = ventasDe(slug), compras = comprasDe(slug);
    if (!ventas.length && !compras.length) continue;
    const propio = (ventas[0]?.vende ?? compras[0]?.compra).nombre;
    datos[slug] = {
        club: { club: propio, src: escudo(propio) },
        ventas: { niveles: nivelesVentas(slug).map(({ id, titulo, desc }) => ({ id, titulo, desc })), pases: lista(ventas, 'ventas') },
        compras: { niveles: nivelesCompras(slug).map(({ id, titulo, desc }) => ({ id, titulo, desc })), pases: lista(compras, 'compras') }
    };
    const sin = [...datos[slug].ventas.pases, ...datos[slug].compras.pases].filter((p) => !p.otro.src).length;
    console.log(`${propio}: ${ventas.length} ventas, ${compras.length} compras, ${sin} sin escudo`);
}
writeFileSync(join(raiz, 'js', 'transferencias.js'), `// Lo escribe scripts/importar-transferencias.mjs con las ventas y las compras de MapaFut. No se edita a mano.\n// Un club sin escudo de PF va con src null: el pase se ve, pero no se elige hasta que esté su escudo.\nexport const TRANSFERENCIAS = ${JSON.stringify(datos, null, 1)};\n`);
console.log(`Escudos que faltan: ${faltan.size}`);
for (const [club, n] of [...faltan].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) console.log(`  ${club} (${n})`);
