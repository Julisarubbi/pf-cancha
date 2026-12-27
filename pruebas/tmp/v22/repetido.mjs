// Lo que está copiado igual en más de un .js, y qué se puede pasar a un módulo común sin tocar nada: lo que no usa nada de su archivo.
// node repetido.mjs [carpeta js]
import { createRequire } from 'node:module'; const require = createRequire('/tmp/lint/');
const acorn = require('acorn'), escope = require('eslint-scope');
import { readFileSync, readdirSync } from 'node:fs';
const DIR = process.argv[2] ?? '/home/claude/pf-cancha/js', G = new Map();
export const analizar = () => {
  for (const f of readdirSync(DIR).filter((x) => x.endsWith('.js')).sort()) {
    const src = readFileSync(`${DIR}/${f}`, 'utf8'), ast = acorn.parse(src, { ecmaVersion: 2024, sourceType: 'module', ranges: true, locations: true });
    const sm = escope.analyze(ast, { ecmaVersion: 2024, sourceType: 'module' }), mod = sm.globalScope.childScopes[0];
    for (const n of ast.body) {
      const d = n.type === 'ExportNamedDeclaration' && n.declaration ? n.declaration : n;
      let nombre = null;
      if (d.type === 'FunctionDeclaration') nombre = d.id.name;
      else if (d.type === 'VariableDeclaration' && d.kind === 'const' && d.declarations.length === 1 && d.declarations[0].id.type === 'Identifier') nombre = d.declarations[0].id.name;
      if (!nombre) continue;
      const texto = src.slice(d.range[0], d.range[1]);
      // de qué depende, de lo de su archivo (lo demás son cosas del navegador)
      const usa = new Set();
      const mirar = (sc) => { for (const r of sc.references) { if (r.identifier.range[0] < d.range[0] || r.identifier.range[1] > d.range[1]) continue; const v = r.resolved; if (v && v.scope === mod && v.name !== nombre) usa.add(v.name + (v.defs[0]?.type === 'ImportBinding' ? `@${v.defs[0].parent.source.value}` : '')); } sc.childScopes.forEach(mirar); };
      mirar(mod);
      const k = `${nombre}\u0000${texto.replace(/\s+/g, ' ')}`;
      if (!G.has(k)) G.set(k, { nombre, texto, largo: texto.length, donde: [], usa: new Set() });
      const g = G.get(k); g.donde.push({ f, exportado: n !== d, desde: n.range[0], hasta: n.range[1] }); usa.forEach((u) => g.usa.add(u));
    }
  }
  return [...G.values()].filter((g) => g.donde.length > 1).sort((a, b) => b.largo * (b.donde.length - 1) - a.largo * (a.donde.length - 1));
};
if (process.argv[1].endsWith('repetido.mjs')) {
  const R = analizar(); let puro = 0, total = 0;
  for (const g of R) { const sobra = g.largo * (g.donde.length - 1); total += sobra; if (!g.usa.size) puro += sobra; console.log(`${String(sobra).padStart(5)} ${g.nombre.padEnd(20)} ×${g.donde.length} ${g.usa.size ? 'usa: ' + [...g.usa].join(', ').slice(0, 90) : 'SOLO'} · ${g.donde.map((d) => d.f.replace('.js', '')).join(' ').slice(0, 110)}`); }
  console.log(`${R.length} grupos · ${total} caracteres de más · ${puro} en los que no usan nada de su archivo`);
}
