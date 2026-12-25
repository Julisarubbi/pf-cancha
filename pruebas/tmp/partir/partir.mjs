// Parte un archivo grande en una base, varias partes y lo que queda (la pantalla), sin cambiar una línea de lo que hace cada función.
//   node partir.mjs <config.json> [--mirar]
// La base tiene el estado y las piezas chicas; cada parte importa de la base y de las partes de más abajo (las de antes en la lista);
// lo que una parte necesita de más arriba (otra parte de después, o la pantalla) lo pide por el registro, que llenan los de arriba.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire('/tmp/lint/node_modules/');
const espree = req('espree'), escope = req('eslint-scope'), estraverse = req('estraverse'), vk = req('eslint-visitor-keys');

const [, , rutaConfig, ...banderas] = process.argv;
const C = JSON.parse(readFileSync(rutaConfig, 'utf8')), MIRAR = banderas.includes('--mirar');
const RAIZ = C.raiz, FUENTE = C.fuente, REG = C.registro, FAMILIA = new Set(C.familia ?? []);
const texto = readFileSync(`${RAIZ}/${FUENTE}`, 'utf8');
const opciones = { ecmaVersion: 'latest', sourceType: 'module', range: true, loc: true, comment: true };
const ast = espree.parse(texto, opciones);
const man = escope.analyze(ast, { ecmaVersion: 2022, sourceType: 'module', childVisitorKeys: vk.KEYS });
const modulo = man.globalScope.childScopes[0];
const falla = (t) => { console.error('NO SE PUEDE: ' + t); process.exit(1); };
const relativo = (archivo) => './' + archivo.split('/').pop();

// ---------- las líneas, las secciones y a qué archivo va cada pedazo ----------
const inicioLinea = (p) => texto.lastIndexOf('\n', p - 1) + 1;
const finLinea = (p) => { const i = texto.indexOf('\n', p); return i < 0 ? texto.length : i + 1; };
const cabezas = [...texto.matchAll(/^\/\/ -{4,} (.*?) -{4,}[ \t]*$/gm)].map((m) => ({ titulo: m[1], desde: m.index }));
cabezas.forEach((c, i) => (c.hasta = cabezas[i + 1]?.desde ?? texto.length));
const PARTES = C.partes.map((p, i) => ({ ...p, orden: i + 1 }));          // 1, 2, 3…: de abajo hacia arriba
const PANTALLA = { archivo: FUENTE, orden: PARTES.length + 1, pantalla: true };
const BASE = { archivo: C.base.archivo, orden: 0, base: true };
for (const p of PARTES) for (const t of p.secciones) {
    const justas = cabezas.filter((x) => x.titulo === t), c = justas.length ? justas : cabezas.filter((x) => x.titulo.startsWith(t)); // el título entero o cómo empieza
    if (c.length !== 1) falla(`la sección «${t}» aparece ${c.length} veces`);
    if (c[0].de) falla(`la sección «${t}» está en dos partes`);
    c[0].de = p;
}
const seccionDe = (p) => cabezas.find((c) => p >= c.desde && p < c.hasta) ?? null;

// Cada pedazo de arriba de todo (una función, un const, un import…), con los comentarios pegados arriba y el resto de su línea.
const comentarios = ast.comments;
const esCabeza = (t) => /^\/\/ -{4,} .* -{4,}$/.test(t.trim());
function bloqueDe(n) {
    const suya = inicioLinea(n.range[0]);
    let desde = suya;
    while (desde > 0) { // sube mientras la línea de arriba sea un comentario pegado (sin línea en blanco en el medio)
        const ini = inicioLinea(desde - 1), t = texto.slice(ini, desde - 1).trim();
        if (t === '' || esCabeza(t)) break;
        if (t.startsWith('//')) { desde = ini; continue; }
        const c = t.endsWith('*/') ? comentarios.find((x) => x.type === 'Block' && x.range[1] <= desde && x.range[1] > ini) : null;
        if (!c || texto.slice(inicioLinea(c.range[0]), c.range[0]).trim() !== '') break;
        desde = inicioLinea(c.range[0]);
    }
    // el comentario que sigue al título de una sección es de la sección, no del primer pedazo
    if (desde > 0 && desde < suya && esCabeza(texto.slice(inicioLinea(desde - 1), desde - 1))) desde = suya;
    return [desde, finLinea(n.range[1])];
}
const PEDAZOS = ast.body.map((n) => {
    const [desde, hasta] = bloqueDe(n);
    const sec = seccionDe(n.range[0]);
    return { n, desde, hasta, de: sec?.de ?? PANTALLA, sec, esImport: n.type === 'ImportDeclaration' };
});
for (let i = 1; i < PEDAZOS.length; i++) if (PEDAZOS[i].desde < PEDAZOS[i - 1].hasta) PEDAZOS[i].desde = PEDAZOS[i - 1].hasta;
const pedazoEn = (p) => PEDAZOS.find((x) => p >= x.n.range[0] && p < x.n.range[1]) ?? null;

// ---------- los nombres de arriba de todo ----------
const declarada = (v) => v.defs[0];
const NOMBRES = new Map(); // nombre → { v, pedazo, clase: 'import' | 'let' | 'fijo', importa? }
for (const v of modulo.variables) {
    const d = declarada(v);
    if (!d) continue;
    const pedazo = pedazoEn(d.name.range[0]);
    if (d.type === 'ImportBinding') {
        const esp = d.node, decl = d.parent;
        NOMBRES.set(v.name, { v, pedazo, clase: 'import', importa: { de: decl.source.value, que: esp.type === 'ImportSpecifier' ? esp.imported.name : esp.type === 'ImportDefaultSpecifier' ? 'default' : '*' } });
    } else {
        const cambia = v.references.some((r) => r.isWrite() && !r.init);
        const esLet = d.type === 'Variable' && d.parent.kind !== 'const';
        NOMBRES.set(v.name, { v, pedazo, clase: esLet && cambia ? 'let' : 'fijo', esLet });
    }
}
const enFuncion = (ref) => { for (let s = ref.from; s && s !== modulo; s = s.upper) if (s.type === 'function') return true; return false; };
// De cada pedazo, qué nombres de arriba de todo usa (y si los usa al cargarse, fuera de una función).
for (const p of PEDAZOS) p.usa = new Map();
for (const [nombre, N] of NOMBRES) for (const r of N.v.references) {
    const p = pedazoEn(r.identifier.range[0]);
    if (!p || (p === N.pedazo && N.clase !== 'import' && r.init)) continue;
    const u = p.usa.get(nombre) ?? { alCargar: false, escribe: false, lee: false, refs: [] };
    u.lee ||= r.isRead();
    u.alCargar ||= !enFuncion(r);
    u.escribe ||= r.isWrite() && !r.init;
    u.refs.push(r);
    p.usa.set(nombre, u);
}
// La base que ya existe: lo que exporta.
const baseVieja = existsSync(`${RAIZ}/${BASE.archivo}`) ? readFileSync(`${RAIZ}/${BASE.archivo}`, 'utf8') : '';
const exportaBase = new Set();
if (baseVieja) for (const n of espree.parse(baseVieja, opciones).body) if (n.type === 'ExportNamedDeclaration' && n.declaration) {
    for (const d of n.declaration.declarations ?? [n.declaration]) exportaBase.add(d.id.name);
}
const deLaBase = (N) => N.clase === 'import' && relativo(BASE.archivo) === N.importa.de;
const deLaFamilia = (N) => N.clase === 'import' && FAMILIA.has(N.importa.de);

// ---------- qué baja a la base ----------
// Un «let» que se usa desde otro archivo baja a la base con su «poner». Un const o una función que se usa desde más abajo baja si
// todo lo que usa ya está en la base o viene de afuera; si no, se pide por el registro.
const modDe = (N) => N.pedazo.de;
const A_BASE = new Set(C.aLaBase ?? []), NO_BASE = new Set(C.noALaBase ?? []);
const LIMITE = { pedazos: C.limite?.pedazos ?? 5, lineas: C.limite?.lineas ?? 40 };
const puedeBajar = (p) => !p.esImport && ['FunctionDeclaration', 'VariableDeclaration', 'ClassDeclaration', 'ExportNamedDeclaration'].includes(p.n.type)
    && [...p.usa.keys()].every((k) => { const N = NOMBRES.get(k); return N.pedazo === p || modDe(N) === BASE || (N.clase === 'import' && !deLaFamilia(N)) || deLaBase(N); });
const nombresDe = (p) => [...NOMBRES].filter(([, N]) => N.pedazo === p && N.clase !== 'import').map(([k]) => k);
for (const k of A_BASE) { if (!NOMBRES.has(k)) falla(`no existe ${k}`); NOMBRES.get(k).pedazo.aBase = true; }
for (let cambio = true; cambio;) {
    cambio = false;
    for (const p of PEDAZOS) if (p.aBase && p.de !== BASE) { p.de = BASE; cambio = true; }
    for (const [nombre, N] of NOMBRES) {
        if (N.clase === 'import' || modDe(N) === BASE) continue;
        const desde = PEDAZOS.filter((p) => p.usa.has(nombre) && p.de !== modDe(N));
        if (!desde.length) continue;
        const deAbajo = desde.some((p) => p.de.orden < modDe(N).orden);
        if (N.clase === 'let') { N.pedazo.aBase = true; cambio = true; continue; }
        if (!deAbajo || N.pedazo.aBase) continue;
        // Baja con lo poco de su mismo archivo que necesita (una constante, otra función chica), si todo eso puede vivir en la base.
        const junto = new Set([N.pedazo]);
        let puede = true;
        for (const p of junto) {
            if (p.esImport || !['FunctionDeclaration', 'VariableDeclaration', 'ClassDeclaration', 'ExportNamedDeclaration'].includes(p.n.type) || nombresDe(p).some((k) => NO_BASE.has(k) || NOMBRES.get(k).clase === 'let')) { puede = false; break; }
            for (const k of p.usa.keys()) {
                const O = NOMBRES.get(k);
                if (O.pedazo === p || modDe(O) === BASE || O.pedazo.aBase || deLaBase(O) || (O.clase === 'import' && !deLaFamilia(O))) continue;
                if (O.clase === 'import') { puede = false; break; }
                junto.add(O.pedazo);
            }
            if (!puede || junto.size > LIMITE.pedazos) { puede = false; break; }
        }
        const pesa = [...junto].reduce((n, p) => n + texto.slice(p.desde, p.hasta).split('\n').length - 1, 0);
        if (puede && (junto.size === 1 || pesa <= LIMITE.lineas)) { for (const p of junto) p.aBase = true; cambio = true; }
    }
}
// Todo lo que bajó tiene que poder vivir en la base: usar solo lo de la base y lo que viene de afuera.
for (const p of PEDAZOS) if (p.de === BASE && !puedeBajar(p)) {
    const faltan = [...p.usa.keys()].filter((k) => { const N = NOMBRES.get(k); return !(N.pedazo === p || modDe(N) === BASE || (N.clase === 'import' && !deLaFamilia(N)) || deLaBase(N)); });
    falla(`${nombresDe(p).join(', ')} (línea ${p.n.loc.start.line}) tiene que bajar a la base pero usa ${faltan.join(', ')}, que no está en la base`);
}
// Lo que se pide por el registro: usado desde más abajo y que no pudo bajar.
const PEDIDOS = new Map(); // nombre → el archivo que lo da
for (const [nombre, N] of NOMBRES) {
    if (N.clase === 'import' || modDe(N) === BASE) continue;
    for (const p of PEDAZOS) if (p.usa.has(nombre) && p.de.orden < modDe(N).orden) {
        const u = p.usa.get(nombre);
        if (u.alCargar) falla(`${nombre} (de ${modDe(N).archivo}) se usa al cargar ${p.de.archivo}, en la línea ${p.n.loc.start.line}: tiene que bajar a la base o cambiar el orden de las partes`);
        if (u.escribe) falla(`${nombre} se cambia desde ${p.de.archivo}`);
        PEDIDOS.set(nombre, modDe(N));
    }
}
const todosLosNombres = new Set();
estraverse.traverse(ast, { enter: (n) => { if (n.type === 'Identifier') todosLosNombres.add(n.name); }, fallback: 'iteration' });
if (PEDIDOS.size && todosLosNombres.has(REG) && !NOMBRES.get(REG)) falla(`el nombre del registro (${REG}) ya se usa en el archivo`);
const PONER = new Map(); // el «let» que baja a la base → el nombre de su «poner»
for (const [nombre, N] of NOMBRES) if (N.clase === 'let' && modDe(N) === BASE) {
    const p = C.poner?.[nombre] ?? 'poner' + nombre[0].toUpperCase() + nombre.slice(1);
    if (todosLosNombres.has(p)) falla(`el nombre ${p} ya se usa`);
    PONER.set(nombre, p);
}

// ---------- los cambios en el texto ----------
const cambios = []; // { desde, hasta, pone }
const padreDe = new Map();
estraverse.traverse(ast, { enter: (n, padre) => padreDe.set(n, padre), fallback: 'iteration' });
for (const [nombre, N] of NOMBRES) {
    if (PEDIDOS.has(nombre)) for (const p of PEDAZOS) if (p.usa.has(nombre) && p.de.orden < modDe(N).orden) for (const r of p.usa.get(nombre).refs) {
        const id = r.identifier, padre = padreDe.get(id);
        if (padre?.type === 'Property' && padre.shorthand) cambios.push({ desde: id.range[0], hasta: id.range[1], pone: `${nombre}: ${REG}.${nombre}` });
        else cambios.push({ desde: id.range[0], hasta: id.range[1], pone: `${REG}.${nombre}` });
    }
    if (PONER.has(nombre)) for (const r of N.v.references) {
        if (!r.isWrite() || r.init) continue;
        const id = r.identifier, padre = padreDe.get(id), pon = PONER.get(nombre);
        if (pedazoEn(id.range[0])?.de === BASE && pedazoEn(id.range[0]) === N.pedazo) continue;
        if (padre.type === 'AssignmentExpression' && padre.left === id) {
            const op = padre.operator.slice(0, -1);
            cambios.push({ desde: padre.range[0], hasta: padre.right.range[0], pone: op ? `${pon}(${nombre} ${op} (` : `${pon}(` });
            cambios.push({ desde: padre.right.range[1], hasta: padre.right.range[1], pone: op ? '))' : ')' });
        } else if (padre.type === 'UpdateExpression' && padreDe.get(padre).type === 'ExpressionStatement') {
            cambios.push({ desde: padre.range[0], hasta: padre.range[1], pone: `${pon}(${nombre} ${padre.operator[0]} 1)` });
        } else falla(`${nombre} se cambia de una forma rara en la línea ${id.loc.start.line}`);
    }
}
// Lo que hay que exportar: lo que se usa desde otro archivo, sin pasar por el registro.
const EXPORTA = new Set();
for (const [nombre, N] of NOMBRES) {
    if (N.clase === 'import') continue;
    if (modDe(N) === BASE || PEDAZOS.some((p) => p.usa.has(nombre) && p.de !== modDe(N) && p.de.orden > modDe(N).orden)) if (PEDAZOS.some((p) => p.usa.has(nombre) && p.de !== modDe(N))) EXPORTA.add(nombre);
}
const yaExporta = (p) => p.n.type === 'ExportNamedDeclaration';
const REEXPORTA = []; // lo que la pantalla exportaba y ahora vive en otro archivo
for (const p of PEDAZOS) {
    if (p.esImport) continue;
    const suyos = nombresDe(p);
    if (yaExporta(p) && p.de !== PANTALLA) REEXPORTA.push({ nombres: suyos, de: p.de });
    if (!yaExporta(p) && suyos.some((k) => EXPORTA.has(k))) cambios.push({ desde: p.n.range[0], hasta: p.n.range[0], pone: 'export ' });
}
function conCambios(desde, hasta) {
    const suyos = cambios.filter((c) => c.desde >= desde && c.desde < hasta && c.hasta <= hasta).sort((a, b) => b.desde - a.desde || b.hasta - a.hasta);
    let t = texto.slice(desde, hasta);
    for (const c of suyos) t = t.slice(0, c.desde - desde) + c.pone + t.slice(c.hasta - desde);
    return t;
}

// ---------- los imports de cada archivo ----------
function importsDe(M, pedazos) {
    const porFuente = new Map(); // de → { nombres:Set de 'a' o 'a as b', todo, porDefecto }
    const pide = (de, que, como) => {
        const f = porFuente.get(de) ?? { nombres: new Set(), todo: null, porDefecto: null };
        if (que === '*') f.todo = como; else if (que === 'default') f.porDefecto = como; else f.nombres.add(que === como ? que : `${que} as ${como}`);
        porFuente.set(de, f);
    };
    let registro = false;
    for (const p of pedazos) for (const [nombre, u] of p.usa) {
        const N = NOMBRES.get(nombre);
        if (N.clase === 'import') { if (!(M === BASE && deLaBase(N))) pide(N.importa.de, N.importa.que, nombre); continue; }
        const suyo = modDe(N);
        if (suyo === M) continue;
        if (PEDIDOS.has(nombre) && M.orden < suyo.orden) { registro = true; continue; }
        if (u.lee || !PONER.has(nombre)) pide(relativo(suyo.archivo), nombre, nombre);
        if (PONER.has(nombre) && u.escribe) pide(relativo(suyo.archivo), PONER.get(nombre), PONER.get(nombre));
    }
    const da = [...PEDIDOS].filter(([, m]) => m === M).map(([k]) => k);
    if ((registro || da.length) && M !== BASE) pide(relativo(BASE.archivo), REG, REG);
    return { porFuente, da };
}
const lineaImport = (de, f) => {
    const partes = [];
    if (f.porDefecto) partes.push(f.porDefecto);
    if (f.todo) partes.push(`* as ${f.todo}`);
    if (f.nombres.size) partes.push(`{ ${[...f.nombres].join(', ')} }`);
    return `import ${partes.join(', ')} from '${de}';\n`;
};
// Los imports, en el orden en que estaban en el archivo original; los nuevos (la base y las partes), al final.
const ordenOriginal = PEDAZOS.filter((p) => p.esImport).map((p) => p.n.source.value);
function textoImports(porFuente) {
    const fuentes = [...porFuente.keys()].sort((a, b) => (ordenOriginal.indexOf(a) + 1 || 1e6) - (ordenOriginal.indexOf(b) + 1 || 1e6));
    const lineas = [];
    for (const de of fuentes) {
        const f = porFuente.get(de);
        if (f.todo && (f.nombres.size || f.porDefecto)) { lineas.push(lineaImport(de, { ...f, nombres: new Set(), porDefecto: null }), lineaImport(de, { ...f, todo: null })); } else lineas.push(lineaImport(de, f));
    }
    return lineas.join('');
}

// ---------- armar los archivos ----------
const SALE = new Map();
const pedazosDe = (M) => PEDAZOS.filter((p) => p.de === M && !p.esImport);
const registrar = (da) => (da.length ? `\n// Lo que las partes de más abajo le piden a este archivo (ver «${REG}» en ${relativo(BASE.archivo)}).\nObject.assign(${REG}, { ${da.join(', ')} });\n` : '');
// las partes: sus secciones enteras, menos lo que bajó a la base
for (const M of PARTES) {
    const { porFuente, da } = importsDe(M, pedazosDe(M));
    let cuerpo = '';
    for (const c of cabezas.filter((x) => x.de === M)) {
        let t = '', i = c.desde;
        for (const p of PEDAZOS.filter((x) => x.desde >= c.desde && x.hasta <= c.hasta)) { t += conCambios(i, p.desde); i = p.hasta; if (p.de === M) t += conCambios(p.desde, p.hasta); }
        cuerpo += t + conCambios(i, c.hasta);
    }
    SALE.set(M.archivo, `${M.cabecera.trimEnd()}\n\n${textoImports(porFuente)}\n${cuerpo.replace(/\n{3,}/g, '\n\n').trimEnd()}\n${registrar(da)}`);
}
// la base
{
    const suyos = pedazosDe(BASE);
    const { porFuente } = importsDe(BASE, suyos);
    let nuevo = '';
    for (const p of suyos) {
        nuevo += conCambios(p.desde, p.hasta);
        for (const k of nombresDe(p)) if (PONER.has(k)) nuevo += `export const ${PONER.get(k)} = (x) => (${k} = x);\n`;
    }
    const registro = PEDIDOS.size && !exportaBase.has(REG) ? `\n// Lo que una parte le pide a las de más arriba (a otra parte o a la pantalla). Cada archivo anota acá, al cargarse, las funciones suyas\n// que piden los de abajo; se usan recién cuando la pantalla está andando.\nexport const ${REG} = {};\n` : '';
    if (baseVieja) {
        // los imports que le falten a la base que ya existe
        const tiene = new Set([...baseVieja.matchAll(/^import .* from '(.*)';$/gm)].map((m) => m[1]));
        const faltan = new Map([...porFuente].filter(([de]) => !tiene.has(de)));
        const repetidos = [...porFuente].filter(([de]) => tiene.has(de));
        if (repetidos.length) falla(`la base ya importa de ${repetidos.map((x) => x[0]).join(', ')}: juntar a mano`);
        const imports = textoImports(faltan);
        const corte = baseVieja.search(/^(export |let |const |function )/m);
        SALE.set(BASE.archivo, (imports ? baseVieja.slice(0, corte) + imports + '\n' + baseVieja.slice(corte) : baseVieja).trimEnd() + '\n' + registro + (nuevo ? '\n' + nuevo.replace(/\n{3,}/g, '\n\n').trimEnd() + '\n' : ''));
    } else SALE.set(BASE.archivo, `${C.base.cabecera.trimEnd()}\n\n${textoImports(porFuente)}${registro}\n${nuevo.replace(/\n{3,}/g, '\n\n').trimEnd()}\n`);
}
// la pantalla: el original, sin lo que se fue, con sus imports al día
{
    const { porFuente, da } = importsDe(PANTALLA, pedazosDe(PANTALLA));
    const imports = PEDAZOS.filter((p) => p.esImport);
    let t = '', i = 0, puestos = false;
    const fuera = [...cabezas.filter((c) => c.de).map((c) => [c.desde, c.hasta]), ...PEDAZOS.filter((p) => !p.esImport && p.de !== PANTALLA && !p.sec?.de).map((p) => [p.desde, p.hasta]), ...imports.map((p) => [p.desde, p.hasta])].sort((a, b) => a[0] - b[0]);
    for (const [a, b] of fuera) {
        if (a < i) continue;
        t += conCambios(i, a);
        if (!puestos && imports.length && a === imports[0].desde) { t += textoImports(porFuente); puestos = true; }
        i = b;
    }
    t += conCambios(i, texto.length);
    const porArchivo = new Map();
    for (const x of REEXPORTA) porArchivo.set(x.de, [...(porArchivo.get(x.de) ?? []), ...x.nombres]);
    const re = porArchivo.size ? '// Lo que este archivo exportaba y ahora vive en sus partes: se sigue pidiendo acá.\n' + [...porArchivo].sort((a, b) => a[0].orden - b[0].orden).map(([de, nombres]) => `export { ${nombres.join(', ')} } from '${relativo(de.archivo)}';\n`).join('') : '';
    SALE.set(FUENTE, t.replace(/\n{3,}/g, '\n\n').trimEnd() + '\n' + (re ? '\n' + re : '') + registrar(da));
}

// ---------- el informe ----------
const lineas = (t) => t.split('\n').length - 1;
console.log(`${FUENTE}: ${lineas(texto)} líneas →`);
for (const [a, t] of SALE) console.log(`  ${a}: ${lineas(t)}`);
console.log('bajan a la base:', pedazosDe(BASE).flatMap(nombresDe).join(', ') || '(nada)');
console.log('con «poner»:', [...PONER].map(([k, p]) => `${k} → ${p}`).join(', ') || '(ninguno)');
console.log(`por el registro (${PEDIDOS.size}):`, [...PEDIDOS].map(([k, m]) => `${k}@${m.archivo.split('/').pop().replace('.js', '')}`).join(', ') || '(nada)');
if (!MIRAR) for (const [a, t] of SALE) writeFileSync(`${RAIZ}/${a}`, t);
