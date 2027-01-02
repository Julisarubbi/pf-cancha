// La revisión de cada subida (PF, 26/12/2026). Mira el repo sin abrir nada: que lo que anda sin señal esté completo y sea de
// esta versión, que no falte ningún archivo que otro pide, y lo que pide CLAUDE.md que se pueda mirar así.
// La corre GitHub en cada subida (.github/workflows/revisar.yml) y se puede correr a mano:   node scripts/revisar.mjs
// No necesita instalar nada. Sale con 1 si algo está mal.
import { readFileSync, existsSync, readdirSync, statSync, writeFileSync, mkdtempSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname, relative, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..'), en = (...p) => join(RAIZ, ...p), leer = (p) => readFileSync(en(p), 'utf8');
const mal = [];
const ok = (que, si, cuales = []) => {
    console.log(`${si ? 'bien' : 'MAL '}  ${que}`);
    if (!si) {
        mal.push(que);
        for (const x of cuales.slice(0, 12)) console.log(`        ${x}`);
        if (cuales.length > 12) console.log(`        … y ${cuales.length - 12} más`);
    }
};
const todos = (carpeta, sirve = () => true) => {
    const out = [];
    const andar = (d) => {
        for (const n of readdirSync(en(d))) {
            if (n.startsWith('.')) continue;
            const p = posix.join(d, n);
            if (statSync(en(p)).isDirectory()) andar(p);
            else if (sirve(p)) out.push(p);
        }
    };
    if (existsSync(en(carpeta))) andar(carpeta);
    return out.sort();
};

// ---------- 1. Lo que anda sin señal: sw-archivos.js y sw.js ----------
const lista = {};
new Function('self', leer('sw-archivos.js'))(lista);
const { VERSION, ARCHIVOS = [], HUELLAS = {} } = lista, archivoDe = (a) => (a === './' ? 'index.html' : a);
ok('sw-archivos.js trae la versión, la lista y las huellas', /^pfc-\d{14}$/.test(VERSION ?? '') && ARCHIVOS.length > 100 && Object.keys(HUELLAS).length >= ARCHIVOS.length, [`versión ${VERSION}, ${ARCHIVOS.length} archivos, ${Object.keys(HUELLAS).length} huellas`]);
ok('js/version.js dice la misma versión (la que sabe la app)', leer('js/version.js').match(/export const VERSION = '(pfc-\d{14})';/)?.[1] === VERSION, [leer('js/version.js').match(/VERSION = \S+/)?.[0] ?? 'sin versión', VERSION]);
ok('sw.js dice la misma versión', leer('sw.js').match(/\/\/ versión: (pfc-\d{14})/)?.[1] === VERSION, [leer('sw.js').match(/\/\/ versión: \S+/)?.[0] ?? 'sin versión', VERSION]);
ok('no hay archivos repetidos en la lista', new Set(ARCHIVOS).size === ARCHIVOS.length, ARCHIVOS.filter((a, i) => ARCHIVOS.indexOf(a) !== i));
const faltan = ARCHIVOS.filter((a) => !existsSync(en(archivoDe(a))));
ok(`están los ${ARCHIVOS.length} archivos que se guardan para andar sin señal`, faltan.length === 0, faltan);
// La huella es de este archivo: si no, no corrió scripts/preparar-imagenes.py después del último cambio, y los celulares
// se quedarían con el archivo viejo (lo que tiene la misma huella no se vuelve a bajar).
const huella = (p) => createHash('md5').update(readFileSync(en(p))).digest('hex').slice(0, 12);
const viejas = Object.keys(HUELLAS).filter((a) => existsSync(en(archivoDe(a))) && huella(archivoDe(a)) !== HUELLAS[a]);
ok('cada huella es la de su archivo (corrió scripts/preparar-imagenes.py)', viejas.length === 0, viejas);
const sinHuella = ARCHIVOS.filter((a) => !HUELLAS[a]);
ok('cada archivo de la lista tiene su huella', sinHuella.length === 0, sinHuella);
const sinArchivo = Object.keys(HUELLAS).filter((a) => !existsSync(en(archivoDe(a))));
ok('ninguna huella es de un archivo que ya no está', sinArchivo.length === 0, sinArchivo);

// ---------- 2. Los .js: se pueden leer, lo que piden está, y están en la lista ----------
const JS = todos('js', (p) => /\.m?js$/.test(p)), propios = JS.filter((p) => !p.startsWith('js/vendor/'));
const tmp = mkdtempSync(join(tmpdir(), 'revisar-')), rotos = [];
for (const p of [...propios, 'sw.js', 'sw-archivos.js', ...todos('scripts', (q) => q.endsWith('.mjs'))]) {
    const copia = join(tmp, 'x.mjs');
    writeFileSync(copia, readFileSync(en(p)));
    try {
        execFileSync(process.execPath, ['--check', copia], { stdio: 'pipe' });
    } catch (e) {
        rotos.push(`${p}: ${String(e.stderr).split('\n').find((l) => /Error/.test(l)) ?? 'no se puede leer'}`);
    }
}
ok(`los ${propios.length} .js propios, sw.js y los scripts se pueden leer (node --check)`, rotos.length === 0, rotos);
// Lo que pide cada uno: import … from './x.js', import('./x.js') y new URL('./x', import.meta.url).
const pedidosDe = (p) => {
    const s = leer(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1'), out = new Set();
    for (const m of s.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])(\.{1,2}\/[^'"]+)\1/g)) out.add(m[2]);
    for (const m of s.matchAll(/new URL\(\s*(['"])(\.{1,2}\/[^'"]+)\1\s*,\s*import\.meta\.url/g)) out.add(m[2]);
    return [...out].map((x) => posix.normalize(posix.join(posix.dirname(p), x)));
};
const noEsta = [], grafo = new Map();
for (const p of propios) {
    grafo.set(p, pedidosDe(p));
    for (const q of grafo.get(p)) if (!existsSync(en(q))) noEsta.push(`${p} pide ${q}`);
}
ok('todo lo que un .js le pide a otro archivo, está', noEsta.length === 0, noEsta);
// Desde js/app.js (lo que carga index.html), todo lo que se llega a pedir tiene que estar guardado para andar sin señal.
const guardados = new Set(ARCHIVOS), alcanza = new Set(), cola = ['js/app.js'];
while (cola.length) {
    const p = cola.pop();
    if (alcanza.has(p)) continue;
    alcanza.add(p);
    for (const q of grafo.get(p) ?? []) if (existsSync(en(q)) && statSync(en(q)).isFile()) cola.push(q);
}
const afuera = [...alcanza].filter((p) => !guardados.has(p)).sort();
ok(`los ${alcanza.size} archivos que la app llega a pedir están en la lista para andar sin señal (BASE, en scripts/preparar-imagenes.py)`, afuera.length === 0, afuera);
const sueltos = propios.filter((p) => !alcanza.has(p)).sort();
ok('no quedó ningún .js que nadie pide', sueltos.length === 0, sueltos);

// ---------- 3. La página ----------
const html = leer('index.html'), enHtml = [...html.matchAll(/(?:href|src)="([^"#:]+)"/g)].map((m) => m[1]);
ok('lo que pide index.html está y se guarda', enHtml.every((p) => existsSync(en(p)) && guardados.has(p)), enHtml.filter((p) => !existsSync(en(p)) || !guardados.has(p)));
let manifiesto = null;
try {
    manifiesto = JSON.parse(leer('manifest.webmanifest'));
} catch {
    /* queda en null */
}
ok('manifest.webmanifest se puede leer, abre sola (standalone) y sus íconos están', manifiesto?.display === 'standalone' && (manifiesto.icons ?? []).length > 0 && manifiesto.icons.every((i) => existsSync(en(i.src))), [JSON.stringify(manifiesto)?.slice(0, 200)]);

// ---------- 4. Lo que pide CLAUDE.md ----------
const TEXTO = /\.(js|mjs|css|html|md|json|py|sh|yml|webmanifest)$/;
const conCR = [...todos('js', (p) => TEXTO.test(p)), ...todos('css', (p) => TEXTO.test(p)), ...todos('scripts', (p) => TEXTO.test(p)), ...todos('pruebas', (p) => TEXTO.test(p)), 'index.html', 'sw.js', 'sw-archivos.js', 'README.md', 'CLAUDE.md', 'manifest.webmanifest'].filter((p) => existsSync(en(p)) && readFileSync(en(p)).includes(13));
ok('todos los finales de línea son LF', conCR.length === 0, conCR);
// Lo guardado en el celular no se renombra: la base y sus tres almacenes.
const rondas = leer('js/rondas.js');
ok('la base sigue siendo «pf-cancha», con sus almacenes rondas, audios y fotos', /['"]pf-cancha['"]/.test(rondas) && ['rondas', 'audios', 'fotos'].every((a) => new RegExp(`['"]${a}['"]`).test(rondas)));
// Sin servidores: la app no le pide nada a otro sitio.
const afueraDeCasa = propios.flatMap((p) => [...leer(p).matchAll(/\b(?:fetch|import)\s*\(\s*(['"`])(https?:\/\/[^'"`]+)\1/g)].map((m) => `${p}: ${m[2]}`));
ok('la app no le pide nada a otro sitio', afueraDeCasa.length === 0, afueraDeCasa);
// Lo repetido, una sola vez (PF, 27/12/2026): lo que está en js/comun.js y js/iconos.js no vuelve a copiarse en otro archivo.
{
    const comunes = new Map();
    for (const m of ['js/comun.js', 'js/iconos.js'])
        for (const l of leer(m).split('\n')) if (/^export const [\w$]+ = .+;$/.test(l)) comunes.set(l.slice(7), m);
    const copias = [];
    for (const f of readdirSync(join(RAIZ, 'js')).filter((n) => n.endsWith('.js') && n !== 'comun.js' && n !== 'iconos.js'))
        for (const l of leer(`js/${f}`).split('\n')) {
            const sola = l.replace(/^export /, '');
            if (comunes.has(sola)) copias.push(`js/${f}: ${sola.slice(0, 40)}… ya está en ${comunes.get(sola)}`);
        }
    ok(`lo que está en js/comun.js y js/iconos.js (${comunes.size} de un renglón) no está copiado en otro archivo`, comunes.size >= 20 && copias.length === 0, copias);
}
// Los colores repetidos tienen nombre (PF, 28/12/2026): en css/app.css, un color escrito a mano no aparece 3 veces o más
// (va una sola vez, en :root, y se usa con var(--nombre)), y ninguno es igual a uno que ya tiene nombre.
{
    const css = leer('css/app.css').replace(/\/\*[\s\S]*?\*\//g, '');
    const largo = (h) => (h.length === 4 ? '#' + [...h.slice(1)].map((c) => c + c).join('') : h).toLowerCase();
    const raiz = css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {')));
    const conNombre = new Map([...raiz.matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{3,6})\s*;/g)].map((m) => [largo(m[2]), m[1]]));
    const veces = new Map();
    for (const m of css.replace(raiz, '').matchAll(/#[0-9a-fA-F]{6}(?![0-9a-fA-F])|#[0-9a-fA-F]{3}(?![0-9a-fA-F])/g)) veces.set(largo(m[0]), (veces.get(largo(m[0])) ?? 0) + 1);
    const repetidos = [...veces].filter(([h, n]) => n >= 3 || conNombre.has(h)).map(([h, n]) => `${h} (${n} veces${conNombre.has(h) ? `: es ${conNombre.get(h)}` : ''})`);
    ok(`en css/app.css, los colores repetidos van con su nombre (${conNombre.size} con nombre)`, conNombre.size >= 20 && repetidos.length === 0, repetidos);
}
// Los carteles son los de PF Cancha (js/cartel.js; PF, 28/12/2026): la app no usa los grises del navegador.
{
    const usan = [];
    for (const f of readdirSync(join(RAIZ, 'js')).filter((n) => n.endsWith('.js')))
        leer(`js/${f}`).split('\n').forEach((l, i) => /(^|[^\w.$])(alert|confirm|prompt)\(/.test(l.replace(/\/\/.*$/, '')) && usan.push(`js/${f}:${i + 1}`));
    ok('la app avisa y pregunta con sus carteles, no con los del navegador (alert, confirm, prompt)', usan.length === 0, usan);
}
// Sin código suelto (PF, 28/12/2026: «sacar el código que quedó sin usar»): nada exportado que no use nadie (ni otro
// archivo de js/, ni las pruebas, ni los scripts) y nada importado que el archivo no use. Lo de adentro de cada función
// (una variable que no se usa) se miró una vez con ESLint (`no-unused-vars`); eso no corre acá, que no instala nada.
{
    const texto = Object.fromEntries(propios.map((p) => [p, leer(p)])), sueltosDeVerdad = [];
    const afuera = [...todos('pruebas', (p) => /\.(mjs|js|sh|py)$/.test(p)), ...todos('scripts', (p) => /\.(mjs|js|py)$/.test(p)), 'index.html'].map(leer).join('\n');
    const palabra = (n) => new RegExp(`(^|[^\\w$])${n.replace(/\$/g, '\\$')}(?![\\w$])`, 'g');
    for (const p of propios) {
        const s = texto[p], exportados = new Set();
        for (const m of s.matchAll(/^export (?:async )?(?:function\*?|class) ([\w$]+)/gm)) exportados.add(m[1]);
        for (const m of s.matchAll(/^export (?:const|let) ([\w$]+)/gm)) exportados.add(m[1]);
        for (const m of s.matchAll(/^export \{([^}]+)\}/gm)) for (const n of m[1].split(',')) exportados.add(n.trim().split(/\s+as\s+/).pop());
        for (const n of exportados) if (n && (s.match(palabra(n)) ?? []).length === 1 && !propios.some((q) => q !== p && palabra(n).test(texto[q])) && !palabra(n).test(afuera)) sueltosDeVerdad.push(`${p}: exporta «${n}» y no lo usa nadie`);
        for (const m of s.matchAll(/^import\s+(?:([\w$]+)\s*,?\s*)?(?:\*\s+as\s+([\w$]+)\s*)?(?:\{([^}]*)\})?\s*from\s/gm)) {
            const nombres = [m[1], m[2], ...(m[3] ?? '').split(',').map((n) => n.trim().split(/\s+as\s+/).pop())].filter(Boolean);
            for (const n of nombres) if ((s.match(palabra(n)) ?? []).length === 1) sueltosDeVerdad.push(`${p}: importa «${n}» y no lo usa`);
        }
    }
    ok(`sin código suelto: nada exportado que no use nadie ni importado que no se use (${propios.length} archivos)`, propios.length >= 150 && sueltosDeVerdad.length === 0, sueltosDeVerdad);
}
// Lo guardado no se pierde y las direcciones no cambian (PF, 28/12/2026: «cuidar las claves de lo guardado»). La lista de lo
// que se guarda en el celular (las claves `pfc:…`, las bases y sus almacenes), de los formatos de archivo y de las direcciones está en
// scripts/guardado.json. Acá se compara con el código (nada de la lista falta, nada nuevo quedó sin anotar) y con la lista
// de la versión publicada (nada de lo publicado desapareció, salvo que esté en «retiradas», con su porqué).
{
    const G = JSON.parse(leer('scripts/guardado.json')), fallas = [];
    const claves = new Set(), bases = {}, formatos = new Set();
    for (const f of propios) {
        const s = leer(f);
        for (const m of s.matchAll(/(['"`])((?:pfc:|pf-cancha:)[^'"`\n]+)\1/g)) claves.add(m[2]);
        // Los archivos que se guardan afuera (una ronda, una edición, el respaldo…) dicen adentro de qué son: ese nombre tampoco cambia.
        for (const m of s.matchAll(/\bFORMATO\w* = '(pf-cancha-[a-z-]+)'/g)) formatos.add(m[1]);
        const consts = Object.fromEntries([...s.matchAll(/\b([A-Z_]+) = '([^']+)'/g)].map((m) => [m[1], m[2]]));
        const valor = (x) => (/^'/.test(x) ? x.slice(1, -1) : consts[x]);
        const base = /indexedDB\.open\(\s*('[^']+'|[A-Z_]+)/.exec(s);
        if (base) bases[valor(base[1])] = [...s.matchAll(/createObjectStore\(\s*('[^']+'|[A-Z_]+)/g)].map((m) => valor(m[1])).sort();
    }
    const app = leer('js/app.js'), ir = app.slice(app.indexOf('function ir() {'), app.indexOf("addEventListener('hashchange', ir)")), rutas = new Set();
    for (const m of ir.matchAll(/partes\[0\] [!=]== '([\w-]+)'/g)) rutas.add(m[1]);
    for (const m of ir.matchAll(/\[((?:'[\w-]+',?\s*)+)\]\.includes\(partes\[0\]\)/g)) for (const n of m[1].matchAll(/'([\w-]+)'/g)) rutas.add(n[1]);
    // Las claves que se arman con el nombre del juego: cada juego de la lista sigue estando donde se arma la clave.
    const armadas = { 'pfc:${m.id}:ediciones': [...propios.filter((p) => /^js\/panyqueso-/.test(p)).flatMap((p) => [...leer(p).matchAll(/^ {4}id: '(\w+)'/gm)].map((m) => m[1]))], 'pfc:${t.tipo}:ediciones': [...(/const EDICIONES = \[([\s\S]*?)\n\]/.exec(leer('js/sumar-respaldo.js'))?.[1] ?? '').matchAll(/^ {4}\{ tipo: '(\w+)'/gm)].map((m) => m[1]) };
    const lista = (que, enCodigo, anotado, comoSeDice) => {
        for (const x of anotado) if (!enCodigo.has(x)) fallas.push(`${que} «${x}» está en scripts/guardado.json y ya no está en el código: ${comoSeDice}`);
        for (const x of enCodigo) if (!anotado.includes(x)) fallas.push(`${que} «${x}» es nueva: se anota en scripts/guardado.json`);
    };
    lista('la clave', claves, G.claves, 'lo guardado con ese nombre dejaría de leerse');
    lista('la dirección', rutas, G.rutas, 'un enlace guardado dejaría de abrir');
    lista('el formato de archivo', formatos, G.formatos, 'los archivos ya guardados (rondas, ediciones, respaldos) dejarían de abrir');
    lista('la base', new Set(Object.keys(bases)), Object.keys(G.bases), 'lo guardado ahí dejaría de leerse');
    for (const [b, almacenes] of Object.entries(G.bases)) lista(`el almacén de ${b}`, new Set(bases[b] ?? []), almacenes, 'lo guardado ahí dejaría de leerse');
    for (const [c, juegos] of Object.entries(G.armadas)) lista(`el juego de ${c}`, new Set(armadas[c] ?? []), juegos, 'sus ediciones guardadas dejarían de leerse');
    // Contra la versión publicada: lo que estaba anotado sigue anotado (o pasó a «retiradas»).
    let publicada = null;
    try {
        publicada = JSON.parse(execFileSync('git', ['show', `${process.env.PUBLICADA ?? 'origin/main'}:scripts/guardado.json`], { cwd: RAIZ, stdio: 'pipe' }).toString());
    } catch {
        /* la versión publicada todavía no la tiene, o acá no hay git: se compara solo con el código */
    }
    if (publicada) {
        const retiradas = new Set((G.retiradas ?? []).map((r) => r.que)), todo = (g) => [...g.claves.map((c) => `clave ${c}`), ...g.rutas.map((r) => `dirección ${r}`), ...(g.formatos ?? []).map((f) => `formato ${f}`), ...Object.entries(g.bases).flatMap(([b, a]) => a.map((x) => `almacén ${b}/${x}`)), ...Object.entries(g.armadas).flatMap(([c, j]) => j.map((x) => `juego ${c} ${x}`))];
        const ahora = new Set(todo(G));
        for (const x of todo(publicada)) if (!ahora.has(x) && !retiradas.has(x)) fallas.push(`«${x}» estaba en la lista publicada y se sacó sin anotarlo en «retiradas»`);
    }
    ok(`lo guardado y las direcciones, como en scripts/guardado.json (${G.claves.length} claves, ${Object.values(G.bases).flat().length} almacenes, ${G.formatos.length} formatos de archivo, ${G.rutas.length} direcciones${publicada ? '; comparado con lo publicado' : ''})`, G.claves.length >= 60 && G.rutas.length >= 30 && fallas.length === 0, fallas);
}
// El instructivo tiene índice (PF, 28/12/2026): cada sección del README.md está en el índice, con su ancla, y ningún
// enlace del índice queda apuntando a algo que ya no está. Lo arma `pruebas/tmp/v27/readme.py`.
{
    const md = leer('README.md'), renglones = md.split('\n');
    const anclas = new Set([...md.matchAll(/<a id="([^"]+)"><\/a>/g)].map((m) => m[1]));
    const desde = renglones.indexOf('## Índice'), hasta = renglones.findIndex((l, i) => i > desde && l.startsWith('<a id="sec-'));
    const indice = desde < 0 || hasta < 0 ? '' : renglones.slice(desde, hasta).join('\n');
    const enIndice = new Map([...indice.matchAll(/\[([^\]]+)\]\(#([^)]+)\)/g)].map((m) => [m[2], m[1]]));
    const secciones = renglones.map((l, i) => ({ l, i })).filter(({ l }) => l.startsWith('## ') && l !== '## Índice');
    const fallas = [];
    for (const { l, i } of secciones) {
        const ancla = /^<a id="(sec-[^"]+)"><\/a>$/.exec(renglones[i - 2] ?? '')?.[1];
        if (!ancla) fallas.push(`«${l.slice(3)}» no tiene su ancla dos renglones antes`);
        else if (enIndice.get(ancla) !== l.slice(3)) fallas.push(`«${l.slice(3)}» no está en el índice con ese nombre`);
    }
    for (const [a, nombre] of enIndice) if (!anclas.has(a)) fallas.push(`el índice nombra «${nombre}» (#${a}) y esa ancla no está`);
    for (const a of anclas) if (!enIndice.has(a)) fallas.push(`el ancla #${a} no está en el índice`);
    // Cada juego (los renglones «- **Nombre**» de «Juegos») y cada tema en negrita de «Cómo está armado» lleva su ancla.
    for (const titulo of ['## Juegos', '## Cómo está armado']) {
        const a = renglones.indexOf(titulo), b = renglones.findIndex((l, i) => i > a && l.startsWith('<a id="sec-'));
        renglones.slice(a, b < 0 ? undefined : b).forEach((l) => /^(- )?\*\*[^*]+\*\*/.test(l) && fallas.push(`«${/\*\*([^*]+)\*\*/.exec(l)[1]}» (${titulo.slice(3)}) no está en el índice: python3 pruebas/tmp/v27/readme.py README.md --escribir`));
    }
    ok(`el README.md tiene su índice al día (${secciones.length} secciones, ${enIndice.size} enlaces)`, secciones.length >= 20 && enIndice.size >= secciones.length && fallas.length === 0, fallas);
}
// Los commits van sin firma de Claude (los de esta subida: del último commit de antes hasta este).
try {
    const DESDE = process.env.DESDE ?? '', rango = /^[0-9a-f]{7,40}$/.test(DESDE) && !/^0+$/.test(DESDE) ? [`${DESDE}..HEAD`] : ['-1'];
    const textos = execFileSync('git', ['log', '--format=%H%n%B', ...rango], { cwd: RAIZ, stdio: 'pipe' }).toString();
    ok('los commits van sin firma de Claude', !/co-authored-by:\s*claude|generated with \[?claude code/i.test(textos));
} catch {
    console.log('  (no se pudieron leer los commits: se saltea)');
}

console.log(mal.length ? `\nRevisión: ${mal.length} cosa${mal.length > 1 ? 's' : ''} mal.` : '\nRevisión: todo bien.');
process.exit(mal.length ? 1 : 0);
