// Trae a PF Cancha las formaciones de «Partidos míticos» y «Formaciones históricas» de MapaFut (PF, 20/12/2026), para
// «Adivina la formación» (js/formacion.js). Arma js/formaciones.js con los once titulares de cada partido (nombre,
// apellido, línea y orden), los suplentes que entraron (con su pista) y los que no jugaron ese partido («trampas»: los
// ofrece «Arma y comprueba»), y los escudos de los clubes y sus rivales, achicados a 300 × 300 en WebP en
// img/formaciones/. El técnico no se trae. Lo que MapaFut no tiene (los suplentes de algunos partidos y las trampas de los
// de 2011 en adelante) se arma acá: ver SUPLENTES_APARTE y trampasDeEpoca.
//
// Uso (en la Mac, con MapaFut al lado de pf-cancha; desde la nube, con una copia de esos archivos):
//   node scripts/importar-formaciones.mjs ../MapaFut
// Necesita python3 con Pillow para los escudos. Después, python3 scripts/preparar-imagenes.py.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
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

// ---------- Los suplentes que MapaFut no tiene ----------
// En «Partidos míticos» MapaFut trae solo a los que entraron y fueron clave: a algunos partidos les faltaban y otros no
// tenían ninguno. Estos salen de las síntesis de los diarios (22/12/2026), con su puesto de pista, y van después de los de
// MapaFut: suplentazo, La Capital de Mar del Plata; 8-0, Diario Jornada y El Sol; Superclásico 2011, Diario de Cuyo y
// Página 12; Liguilla y la banana, Diario UNO; Maracaná, Gazeta Esportiva; silencio atroz, worldfootball y Estadísticas
// CASLA; 4-0, ESPN; 5-4, Diario de Cuyo; 2-2, iProfesional. Quedan sin suplentes «Ataja Enzo» (River no tenía banco) y «El
// clásico del 83» (no se encontró si hubo cambios); los de Boca del 5-0 y de Gimnasia siguen siendo solo los clave.
const SUPLENTES_APARTE = {
    'river:suplentazo-2024': [['Germán Pezzella', 'Pezzella', 'Defensor central'], ['Miguel Borja', 'Borja', 'Delantero'], ['Ignacio Fernández', 'Nacho Fernández', 'Volante'], ['Marcos Acuña', 'Acuña', 'Lateral izquierdo'], ['Franco Mastantuono', 'Mastantuono', 'Volante ofensivo']],
    'river:ocho-a-cero-2017': [['Rafael Santos Borré', 'Borré', 'Delantero'], ['Milton Casco', 'Casco', 'Lateral'], ['Tomás Andrade', 'Andrade', 'Volante ofensivo']],
    'boca:superclasico-2011': [['Lucas Viatri', 'Viatri', 'Delantero'], ['Walter Erviti', 'Erviti', 'Volante'], ['Ricardo Noir', 'Noir', 'Delantero']],
    'racing:liguilla-2015': [['Ricardo Noir', 'Noir', 'Delantero'], ['Germán Voboril', 'Voboril', 'Lateral izquierdo'], ['Washington Camacho', 'Camacho', 'Volante']],
    'racing:banana-2020': [['Javier García', 'García', 'Arquero'], ['Mauricio Martínez', 'Martínez', 'Volante central']],
    'racing:maracana-2020': [['Walter Montoya', 'Montoya', 'Volante'], ['Lucas Orbán', 'Orbán', 'Defensor']],
    'sanlorenzo:cuatro-a-cero-2016': [['Leandro Romagnoli', 'Romagnoli', 'Volante ofensivo']],
    'independiente:bombonera-2022': [['Lucas González', 'González', 'Volante'], ['Alan Soñora', 'Soñora', 'Volante ofensivo']],
    'sanlorenzo:silencio-atroz-2008': [['Gastón Aguirre', 'Aguirre', 'Defensor central'], ['Pablo Alvarado', 'Alvarado', 'Defensor'], ['Santiago Hirsig', 'Hirsig', 'Volante central']],
    'independiente:cinco-a-cuatro-2012': [['Fernando Godoy', 'Godoy', 'Volante central'], ['Facundo Parra', 'Parra', 'Delantero'], ['Leonel Galeano', 'Galeano', 'Defensor central']]
};
const bancoDe = (k, p) => {
    const suyos = (p.banco ?? []).map((t) => [t.nombre, t.ap, t.clave ?? '']);
    return [...suyos, ...(SUPLENTES_APARTE[`${k}:${p.id}`] ?? []).filter(([nombre]) => !suyos.some((x) => x[0] === nombre))];
};

// ---------- Los que no jugaron ----------
// MapaFut trae las trampas de los partidos de 2010 o antes. En los demás salen de sus carreras (las de «¿Quién es?» y las de
// cada club): los que estaban en el plantel ese año y no jugaron ese partido; si no alcanzan, los que se habían ido el
// año anterior o llegaron al siguiente, y los de otro partido del club a menos de un año y medio. Son cuatro como mucho,
// primero los más conocidos y no más de dos por línea.
const CON_TRAMPAS = 4;
const PAGINAS = {
    river: ['banda-roja', 'River Plate'], boca: ['azul-y-oro', 'Boca Juniors'], racing: ['celeste-y-blanca', 'Racing Club'], sanlorenzo: ['el-ciclon', 'San Lorenzo'],
    independiente: ['el-rojo', 'Independiente'], realmadrid: ['el-merengue', 'Real Madrid'], barcelona: ['el-cule', 'Barcelona'], 'mx-america': ['las-aguilas', 'América'],
    'mx-chivas': ['el-rebano-sagrado', 'Guadalajara'], 'mx-cruzazul': ['la-maquina-celeste', 'Cruz Azul'], 'mx-pumas': ['los-universitarios', 'Pumas'],
    'mx-tigres': ['el-auriazul', 'Tigres'], 'mx-monterrey': ['el-albiazul', 'Monterrey'], 'mx-toluca': ['los-diablos-rojos', 'Toluca']
};
// De estos no se sabe si entró alguien más: solo van los que seguro no estaban (ya se habían ido o todavía no habían llegado).
const NO_SE_SABE = new Set(['boca:cinco-a-cero-2015', 'boca:gimnasia-2020', 'independiente:bombonera-2022']);
const datos = (archivo) => import(pathToFileURL(join(mapafut, 'src/js/data', archivo)).href);
const { trayectoriasDe, NOMBRES_CLUB } = await datos('trayectorias-clubes.ts');
const { CARRERAS } = await datos('carreras-jugadores.ts');
const sinTildes = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[«»"]/g, '').trim();
const carreras = new Map(); // todas, una sola vez cada jugador (la más completa)
for (const j of [...Object.values(PAGINAS).flatMap(([pagina]) => trayectoriasDe(pagina) ?? []), ...Object.keys(NOMBRES_CLUB).flatMap((pagina) => trayectoriasDe(pagina) ?? []), ...CARRERAS]) {
    const k = sinTildes(j.nombre);
    if (!carreras.has(k) || carreras.get(k).clubes.length < j.clubes.length) carreras.set(k, j);
}
// Cómo se lo nombra: el apellido (con su «de», «van» o «Mac»), con el apodo si MapaFut lo trae («Pity» Martínez) y con el
// nombre si el apellido es de los que hay muchos.
const COMO_SE_LO_CONOCE = { 'Vinícius Júnior': 'Vinícius', 'Thiago Alcántara': 'Thiago', 'Marc-André ter Stegen': 'Ter Stegen', 'Juan Fernando Quintero': 'Juanfer Quintero', 'Gabriel Milito': 'Gabi Milito', 'Ansu Fati': 'Ansu Fati', 'Xabi Alonso': 'Xabi Alonso', 'Dani Alves': 'Dani Alves', 'Arturo Vidal': 'Arturo Vidal', 'Jonathan dos Santos': 'Jonathan dos Santos' };
const HAY_MUCHOS = /^(alvarez|benitez|blanco|bravo|diaz|dominguez|fernandez|fonseca|garcia|gomez|gonzalez|gutierrez|hernandez|jimenez|juarez|lopez|marquez|martinez|moreno|nunez|perez|ramirez|reyes|rodriguez|rojas|romero|saavedra|sanchez|santos|silva|sosa|torres|vazquez|vidal)$/;
function apodo(nombre) {
    if (COMO_SE_LO_CONOCE[nombre]) return COMO_SE_LO_CONOCE[nombre];
    const mote = nombre.match(/«([^»]*)»/)?.[1];
    const p = nombre.replace(/«[^»]*» ?/g, '').trim().split(' ');
    let i = p.length - 1;
    while (i > 1 && /^(de|del|la|las|los|dos|da|di|do|van|der|den|ter|mac|mc|santa|san)$/i.test(p[i - 1])) i -= 1;
    const apellido = p.slice(i).join(' ');
    return mote ? `${mote} ${apellido}` : p.length > 1 && HAY_MUCHOS.test(sinTildes(apellido)) ? p.join(' ') : apellido;
}
const LINEA = (posicion) => (/arq/i.test(posicion) ? 'ARQ' : /def|lat/i.test(posicion) ? 'DEF' : /del|ext/i.test(posicion) ? 'DEL' : 'MED');
function trampasDeEpoca(k, p) {
    const clave = `${k}:${p.id}`, anio = Number(p.fecha.slice(0, 4)), mes = Number(p.fecha.slice(5, 7));
    const jugaron = [...p.titulares.map((t) => [t.nombre, t.ap]), ...bancoDe(k, p)];
    const esta = (nombre) => jugaron.some(([n, ap]) => sinTildes(n) === sinTildes(nombre) || (sinTildes(n).split(' ').at(-1) === sinTildes(nombre).split(' ').at(-1) && sinTildes(n)[0] === sinTildes(nombre)[0]) || sinTildes(ap) === sinTildes(nombre));
    const candidatos = [];
    for (const j of carreras.values()) {
        if (esta(j.nombre)) continue;
        const etapas = j.clubes.filter(([club, , , f]) => club === PAGINAS[k][1] && f !== 'x');
        const estaba = etapas.some(([, d, h]) => (d < anio || (d === anio && mes >= 10)) && (h > anio || (h === anio && mes <= 5)));
        const cerca = etapas.some(([, d, h]) => h === anio - 1 || d === anio + 1) && !etapas.some(([, d, h]) => d <= anio && h >= anio);
        if ((estaba && !NO_SE_SABE.has(clave)) || cerca) candidatos.push({ nombre: j.nombre, linea: LINEA(j.posicion ?? ''), orden: (estaba ? 0 : 10) + (j.nivel ?? 5) });
    }
    if (!NO_SE_SABE.has(clave)) {
        for (const q of PARTIDOS_MITICOS[k]) {
            const anios = Math.abs(Date.parse(q.fecha) - Date.parse(p.fecha)) / 31557600000;
            if (q.id === p.id || anios > 1.5) continue;
            for (const t of [...q.titulares.map((x) => ({ nombre: x.nombre, ap: x.ap, linea: x.l })), ...bancoDe(k, q).map(([nombre, ap]) => ({ nombre, ap, linea: 'MED' }))]) {
                if (!esta(t.nombre) && !candidatos.some((x) => sinTildes(x.nombre) === sinTildes(t.nombre))) candidatos.push({ nombre: t.nombre, ap: t.ap, linea: t.linea, orden: 8 + anios });
            }
        }
    }
    const van = [];
    for (const x of candidatos.sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre))) {
        if (van.length < CON_TRAMPAS && van.filter((y) => y.linea === x.linea).length < 2) van.push(x);
    }
    // Si su apellido es el de uno que jugó (o el de otra trampa), va con el nombre.
    const apellidos = [...jugaron.map(([, ap]) => ap), ...van.map((x) => x.ap ?? apodo(x.nombre))].map((t) => sinTildes(t).split(' ').at(-1));
    return van.map((x) => {
        const ap = x.ap ?? apodo(x.nombre);
        return [x.nombre, apellidos.filter((y) => y === sinTildes(ap).split(' ').at(-1)).length > 1 && !ap.includes(' ') && x.nombre.includes(' ') ? x.nombre : ap];
    });
}

// Una trampa de MapaFut con el mismo apellido que uno que jugó, con el nombre: en la lista eran dos «LÓPEZ».
function sinRepetir(trampas, k, p) {
    const jugaron = new Set([...p.titulares.map((t) => t.ap), ...bancoDe(k, p).map(([, ap]) => ap)].map(sinTildes));
    return trampas.map(([nombre, ap]) => [nombre, jugaron.has(sinTildes(ap)) ? nombre : ap]);
}

// Los hermanos De la Torre, en Chivas del 87: MapaFut los trae con el nombre entero y las placas se pisaban. Van con el apodo.
const MAS_CORTO = { 'José Manuel de la Torre': 'Chepo de la Torre', 'Eduardo de la Torre': 'Yayo de la Torre' };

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
        titulares: p.titulares.map((t) => [t.nombre, MAS_CORTO[t.nombre] ?? t.ap, t.l, t.o]),
        ...(bancoDe(k, p).length ? { banco: bancoDe(k, p) } : {}),
        trampas: p.trampas?.length ? sinRepetir(p.trampas.map((t) => [t.nombre, t.ap]), k, p) : trampasDeEpoca(k, p)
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
