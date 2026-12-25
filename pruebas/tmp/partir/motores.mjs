// Saca de una pantalla compartida las preguntas «¿es tal formato?» y las pasa al motor de cada formato, sin cambiar lo que hace.
//   node motores.mjs <config.json> --listar            → la lista de lugares, con lo que vale cada uno en cada formato
//   node motores.mjs <config.json> [--mirar]           → escribe el archivo (o dice cómo quedaría)
// Cada lugar es de una de dos clases:
//   «si»: una condición hecha solo de esas preguntas (con !, && y ||) → una marca de sí o no en el motor (M().dosGraficas);
//   «cual»: una elección entre varias cosas según el formato (a ? X : b ? Y : Z) → en cada motor queda lo que le toca (M().titulo()).
// Lo que vale en cada formato lo calcula la herramienta con la tabla de verdad de la configuración; a mano va solo el nombre.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire('/tmp/lint/node_modules/');
const espree = req('espree'), escope = req('eslint-scope'), estraverse = req('estraverse'), vk = req('eslint-visitor-keys');

const [, , rutaConfig, ...banderas] = process.argv;
const C = JSON.parse(readFileSync(rutaConfig, 'utf8')), LISTAR = banderas.includes('--listar'), MIRAR = banderas.includes('--mirar');
const ruta = `${C.raiz}/${C.fuente}`, texto = readFileSync(ruta, 'utf8');
const ast = espree.parse(texto, { ecmaVersion: 'latest', sourceType: 'module', range: true, loc: true });
const man = escope.analyze(ast, { ecmaVersion: 2022, sourceType: 'module', childVisitorKeys: vk.KEYS });
const modulo = man.globalScope.childScopes[0];
const falla = (t) => { console.error('NO SE PUEDE: ' + t); process.exit(1); };
const FORMATOS = Object.keys(C.formatos); // el orden en que se listan
const PREGUNTAS = new Set(Object.keys(C.formatos[FORMATOS[0]]));
const DISPARA = C.llamar; // cómo se pide el motor: «M()»
const padreDe = new Map();
estraverse.traverse(ast, { enter: (n, p) => padreDe.set(n, p), fallback: 'iteration' });
const src = (n) => texto.slice(n.range[0], n.range[1]);

// ---------- qué es una pregunta y qué queda afuera ----------
const esPregunta = (n) => n.type === 'CallExpression' && n.callee.type === 'Identifier' && PREGUNTAS.has(n.callee.name) && n.arguments.length === 0;
const fuera = new Set(C.noTocar ?? []); // nombres de arriba de todo que no se tocan (las preguntas mismas y quien elige el motor)
const deArriba = (n) => { let x = n; while (padreDe.get(x) && padreDe.get(x) !== ast) x = padreDe.get(x); return x; };
const nombresDeArriba = (n) => {
    const d = n.type === 'ExportNamedDeclaration' ? n.declaration : n;
    return d?.type === 'VariableDeclaration' ? d.declarations.map((x) => x.id.name) : d?.id ? [d.id.name] : [];
};
const seToca = (n) => {
    const top = deArriba(n), d = top.type === 'ExportNamedDeclaration' ? top.declaration : top;
    if (d?.type === 'VariableDeclaration') {
        const suyo = d.declarations.find((x) => n.range[0] >= x.range[0] && n.range[1] <= x.range[1]);
        return !fuera.has(suyo?.id.name);
    }
    return !fuera.has(d?.id?.name);
};
// ¿la expresión está hecha solo de preguntas?
const pura = (n) => esPregunta(n) || (n.type === 'UnaryExpression' && n.operator === '!' && pura(n.argument)) || (n.type === 'LogicalExpression' && (n.operator === '&&' || n.operator === '||') && pura(n.left) && pura(n.right));
const tienePregunta = (n) => { let hay = false; estraverse.traverse(n, { enter: (x) => { if (esPregunta(x)) hay = true; }, fallback: 'iteration' }); return hay; };

// ---------- evaluar con un formato: lo que queda de una expresión ----------
// Devuelve { c: true | false } si ya se sabe, o { t: el texto que queda, n: el pedazo del que salió (para saber si lleva paréntesis) }.
const ATOMOS = new Set(['Identifier', 'Literal', 'TemplateLiteral', 'CallExpression', 'MemberExpression', 'ArrayExpression', 'ObjectExpression', 'ThisExpression', 'NewExpression', 'ChainExpression', 'TaggedTemplateExpression']);
const enParentesis = (r) => (r.c !== undefined ? String(r.c) : r.n && ATOMOS.has(r.n.type) ? r.t : `(${r.t})`);
function queda(n, f) {
    if (esPregunta(n)) return { c: C.formatos[f][n.callee.name] === true };
    if (n.type === 'UnaryExpression' && n.operator === '!') {
        const a = queda(n.argument, f);
        if (a.c !== undefined) return { c: !a.c };
    }
    if (n.type === 'LogicalExpression' && (n.operator === '&&' || n.operator === '||')) {
        const l = queda(n.left, f);
        if (l.c !== undefined) return (n.operator === '&&') === l.c ? queda(n.right, f) : { c: l.c };
    }
    if (n.type === 'ConditionalExpression') {
        const t = queda(n.test, f);
        if (t.c !== undefined) return queda(t.c ? n.consequent : n.alternate, f);
    }
    if (n.type === 'IfStatement') {
        const t = queda(n.test, f);
        if (t.c !== undefined) falla(`un «if» adentro de una elección, en la línea ${n.loc.start.line}`);
    }
    // lo demás: su texto, con lo de adentro ya resuelto
    let t = '', i = n.range[0];
    for (const h of hijosDe(n)) {
        if (!tienePregunta(h)) continue;
        const r = queda(h, f);
        t += texto.slice(i, h.range[0]) + (r.c !== undefined ? String(r.c) : r.n === h ? r.t : enParentesis(r));
        i = h.range[1];
    }
    return { t: t + texto.slice(i, n.range[1]), n };
}
function hijosDe(n) {
    const out = [];
    for (const k of vk.KEYS[n.type] ?? []) {
        const v = n[k];
        if (Array.isArray(v)) out.push(...v.filter(Boolean)); else if (v && typeof v.type === 'string') out.push(v);
    }
    return out.sort((a, b) => a.range[0] - b.range[0]);
}

// Lo que quedó resuelto adentro de un texto con ${…}: un ${'PNG'} o un ${40} se escriben directamente (queda el mismo texto).
function limpiar(t) {
    for (let vuelta = 0; vuelta < 20; vuelta++) {
        let arbol;
        try { arbol = espree.parse(`(${t})`, { ecmaVersion: 'latest', sourceType: 'module', range: true }); } catch { return t; }
        const cambios = [];
        estraverse.traverse(arbol, {
            enter(n) {
                if (n.type !== 'TemplateLiteral' || cambios.length) return;
                n.expressions.forEach((e, i) => {
                    let crudo = null;
                    if (e.type === 'Literal' && (typeof e.value === 'string' || typeof e.value === 'number')) crudo = String(e.value).replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
                    else if (e.type === 'TemplateLiteral' && !e.expressions.length) crudo = e.quasis[0].value.raw;
                    if (crudo !== null) cambios.push({ desde: n.quasis[i].range[1] - 2, hasta: n.quasis[i + 1].range[0] + 1, pone: crudo });
                });
            },
            fallback: 'iteration'
        });
        if (!cambios.length) return t;
        let u = `(${t})`;
        for (const c of cambios.sort((a, b) => b.desde - a.desde)) u = u.slice(0, c.desde) + c.pone + u.slice(c.hasta);
        t = u.slice(1, -1);
    }
    return t;
}

// ---------- los lugares ----------
const LUGARES = [];
const tomados = new Set();
const cubierto = (n) => { for (let x = n; x; x = padreDe.get(x)) if (tomados.has(x)) return true; return false; };
estraverse.traverse(ast, {
    enter(n) {
        if (!esPregunta(n) || cubierto(n) || !seToca(n)) return;
        // sube mientras siga siendo una condición hecha solo de preguntas
        let top = n;
        for (let p = padreDe.get(top); p && pura(p); p = padreDe.get(top)) top = p;
        // ¿es la condición de una elección? Entonces el lugar es la elección entera (y la cadena de elecciones que la contiene).
        let p = padreDe.get(top), clase = 'si';
        if (p?.type === 'ConditionalExpression' && p.test === top && !(C.soloCondicion ?? []).includes(`${p.loc.start.line}:${p.loc.start.column}`)) {
            clase = 'cual';
            top = p;
            for (p = padreDe.get(top); p?.type === 'ConditionalExpression' && p.alternate === top && pura(p.test); p = padreDe.get(top)) top = p;
        }
        // un «no» adelante queda afuera: la marca del motor se dice por la positiva (!M().conPropio)
        while (clase === 'si' && top.type === 'UnaryExpression' && top.operator === '!') top = top.argument;
        tomados.add(top);
        LUGARES.push({ n: top, clase, id: `${top.loc.start.line}:${top.loc.start.column}` });
    },
    fallback: 'iteration'
});
// De cada lugar: lo que vale en cada formato y, si es una elección, de qué cosas de alrededor depende (van como parámetros).
const variableDe = new Map();
for (const sc of man.scopes) for (const r of sc.references) variableDe.set(r.identifier, r);
for (const L of LUGARES) {
    L.vale = Object.fromEntries(FORMATOS.map((f) => [f, queda(L.n, f)]));
    if (L.clase === 'si') {
        if (FORMATOS.some((f) => L.vale[f].c === undefined)) falla(`la condición de la línea ${L.id} no se resuelve`);
        L.firma = FORMATOS.map((f) => (L.vale[f].c ? 'S' : 'n')).join('');
        continue;
    }
    // los nombres de adentro que no son de arriba de todo: van como parámetros, en el orden en que aparecen
    const params = [];
    let raro = '';
    estraverse.traverse(L.n, {
        enter(x) {
            if (x.type === 'AwaitExpression' || x.type === 'YieldExpression') raro = 'tiene «await»';
            if (x.type === 'ThisExpression') raro = 'usa «this»';
            if (x.type !== 'Identifier') return;
            const r = variableDe.get(x);
            if (!r?.resolved) return;
            const v = r.resolved;
            if (v.scope === modulo || v.scope.type === 'global') return;
            // declarada adentro del mismo lugar (el parámetro de una función de adentro): no es de afuera
            if (v.defs.every((d) => d.name.range[0] >= L.n.range[0] && d.name.range[1] <= L.n.range[1])) return;
            if (r.isWrite()) raro = `cambia ${x.name}`;
            if (v.defs.some((d) => d.type !== 'Parameter' && d.name.range[0] > L.n.range[0])) raro = `usa ${x.name}, que se declara después`;
            if (!params.includes(x.name)) params.push(x.name);
        },
        fallback: 'iteration'
    });
    if (raro) falla(`la elección de la línea ${L.id} ${raro}: va a mano`);
    L.params = params;
    L.texto = Object.fromEntries(FORMATOS.map((f) => [f, L.vale[f].c !== undefined ? String(L.vale[f].c) : limpiar(L.vale[f].t)]));
    L.firma = FORMATOS.map((f) => L.texto[f]).join(' ¦ ');
}

if (LISTAR) {
    const corto = (t, n = 110) => (t.replace(/\s+/g, ' ').length > n ? t.replace(/\s+/g, ' ').slice(0, n) + '…' : t.replace(/\s+/g, ' '));
    console.log(`formatos: ${FORMATOS.join(' ')}\n${LUGARES.length} lugares (${LUGARES.filter((l) => l.clase === 'si').length} de sí o no, ${LUGARES.filter((l) => l.clase === 'cual').length} elecciones)\n`);
    for (const L of LUGARES) {
        const nombre = C.nombres?.[L.id] ?? '';
        const linea = texto.split('\n')[L.n.loc.start.line - 1];
        const col = L.n.loc.start.column;
        console.log(`${L.id} [${L.clase}] ${nombre ? '«' + nombre + '»' : '— sin nombre —'}  ${L.clase === 'si' ? L.firma + '  ' + corto(src(L.n), 60) : '(' + L.params.join(', ') + ')'}`);
        console.log(`    … ${corto(linea.slice(Math.max(0, col - 70), col), 70)} ⟦${corto(src(L.n), L.clase === 'si' ? 50 : 30)}⟧ ${corto(linea.slice(col + (L.n.loc.end.line === L.n.loc.start.line ? src(L.n).length : 0)), 60)}`);
        if (L.clase === 'cual') for (const f of FORMATOS) console.log(`      ${f.padEnd(10)} ${corto(L.texto[f], 150)}`);
    }
    process.exit(0);
}

// ---------- armar ----------
const sinNombre = LUGARES.filter((L) => !C.nombres?.[L.id]);
if (sinNombre.length) falla(`faltan ${sinNombre.length} nombres: ${sinNombre.slice(0, 8).map((l) => l.id).join(', ')}…`);
const GANCHOS = new Map(); // nombre → { clase, firma, params, por formato }
for (const L of LUGARES) {
    const nombre = C.nombres[L.id], ya = GANCHOS.get(nombre);
    if (ya) {
        if (ya.clase !== L.clase || ya.firma !== L.firma || JSON.stringify(ya.params) !== JSON.stringify(L.params)) falla(`«${nombre}» está en dos lugares que no valen lo mismo: ${ya.id} y ${L.id}`);
        continue;
    }
    GANCHOS.set(nombre, { ...L, nombre });
}
const todos = new Set();
estraverse.traverse(ast, { enter: (n) => { if (n.type === 'Identifier') todos.add(n.name); if (n.type === 'Property' && n.key.type === 'Identifier') todos.add('.' + n.key.name); }, fallback: 'iteration' });
// los nombres no pueden pisar lo que ya tienen los motores
const yaEnMotores = new Set(C.yaTienen ?? []);
for (const nombre of GANCHOS.keys()) if (yaEnMotores.has(nombre)) falla(`el motor ya tiene «${nombre}»`);
const literal = (t) => /^(true|false|null|undefined|-?\d+(\.\d+)?|'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")$/.test(t.trim());
for (const G of GANCHOS.values()) if (G.clase === 'cual') G.fijo = !G.params.length && FORMATOS.every((f) => literal(G.texto[f]));
const llamada = (G) => (G.clase === 'si' || G.fijo ? `${DISPARA}.${G.nombre}` : `${DISPARA}.${G.nombre}(${G.params.join(', ')})`);
// el texto nuevo: cada lugar, por su llamada
let nuevo = '', i = 0;
for (const L of [...LUGARES].sort((a, b) => a.n.range[0] - b.n.range[0])) {
    nuevo += texto.slice(i, L.n.range[0]) + llamada(GANCHOS.get(C.nombres[L.id]));
    i = L.n.range[1];
}
nuevo += texto.slice(i);
// lo de cada motor
const sangria = (t) => t.replace(/\n {4}/g, '\n');
const bloques = FORMATOS.map((f) => {
    const lineas = [...GANCHOS.values()].map((G) => {
        const ayuda = f === FORMATOS[0] && C.ayuda?.[G.nombre] ? ` // ${C.ayuda[G.nombre]}` : '';
        if (G.clase === 'si') return `    ${G.nombre}: ${G.vale[f].c},${ayuda}`;
        if (G.fijo) return `    ${G.nombre}: ${G.texto[f].trim()},${ayuda}`;
        return `    ${G.nombre}: (${G.params.join(', ')}) => (${G.texto[f]}),${ayuda}`;
    });
    return `const ${C.motores[f].de} = {\n${lineas.join('\n')}\n};\n`;
}).join('');
const ancla = C.ancla;
if (nuevo.split(ancla).length !== 2) falla('el ancla donde van los motores no aparece una sola vez');
nuevo = nuevo.replace(ancla, `${C.antes ?? ''}${bloques}${C.despues ?? ''}${ancla}`);
void sangria;
const n = (t) => t.split('\n').length - 1;
console.log(`${C.fuente}: ${n(texto)} → ${n(nuevo)} líneas · ${LUGARES.length} lugares → ${GANCHOS.size} cosas en cada motor (${[...GANCHOS.values()].filter((g) => g.clase === 'si').length} de sí o no)`);
if (!MIRAR) writeFileSync(ruta, nuevo);
