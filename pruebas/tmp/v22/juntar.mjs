// Pasa a un módulo común lo que está copiado igual en muchos .js (PF, 27/12/2026): los íconos y las cuentas chicas que no usan nada
// de su archivo. No toca lo que es de un juego (cada formato sigue con su motor entero: CLAUDE.md, «Un formato es un formato»).
//   node juntar.mjs <carpeta js> [--escribir]      sin --escribir, solo cuenta lo que haría
// Una definición se reemplaza solo si es la misma letra por letra que la del módulo común o si, siendo un texto fijo (un ícono), da
// exactamente el mismo texto. Lo demás queda donde está, y lo dice.
import { createRequire } from 'node:module'; const require = createRequire('/tmp/lint/');
const acorn = require('acorn');
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
const DIR = process.argv[2], ESCRIBIR = process.argv.includes('--escribir');
// módulo → [nombre, de qué archivo sale la definición que queda]
const PLAN = {
  'iconos.js': { cabeza: '// Los íconos que usan muchas pantallas (PF, 27/12/2026: estaban copiados en cada archivo). Son textos fijos: un <svg> cada uno.\n// Un ícono que usa una sola pantalla queda en su archivo.\n',
    nombres: [['icono', 'calificar'], ['flecha', 'app'], ['seguir', 'formacion'], ['iconoVolver', 'carrera'], ['iconoCompartir', 'carrera'], ['iconoOtro', 'carrera'], ['iconoBajar', 'carrera'], ['iconoOnda', 'carrera'], ['iconoFin', 'formacion'], ['iconoSi', 'carrera'], ['iconoNo', 'carrera'], ['iconoOjo', 'carrera'], ['iconoSigue', 'carrera'], ['iconoComentario', 'carrera'], ['iconoAjustar', 'calificar'], ['iconoCuadro', 'camara-base'], ['iconoSacar', 'calificar'], ['iconoArriba', 'calificar'], ['iconoAbajo', 'calificar']] },
  'comun.js': { cabeza: '// Lo que usan muchos archivos y no es de ningún juego (PF, 27/12/2026: estaba copiado en cada uno): escribir un texto en el HTML,\n// comparar sin tildes, un id nuevo, pesos, y las cuentas chicas de los dibujos. Nada de acá sabe de un formato.\n',
    nombres: [['esc', 'calificar'], ['sinTildes', 'calificar'], ['nuevoId', 'calificar'], ['HEX', 'calificar'], ['aHex', 'colores-de'], ['aBase64', 'respaldo'], ['deBase64', 'respaldo'], ['tamano', 'respaldo'], ['pesoTexto', 'categorias-base'], ['notaEn', 'compartir'], ['cl', 'censo-video'], ['lerp', 'censo-video'], ['finito', 'arma-video'], ['bezier', 'falta-video']] }
};
// Las que se aceptan aunque no sean letra por letra: `esc` con `String(t)` pasa a `String(t ?? '')` (sin nada, no escribe «undefined»).
const TAMBIEN = { esc: (t) => /^const esc = \(t\) => String\(t\)\.replace\(/.test(t) };
const archivos = readdirSync(DIR).filter((f) => f.endsWith('.js') && !(f in PLAN)).sort();
const leido = new Map(archivos.map((f) => { const src = readFileSync(`${DIR}/${f}`, 'utf8'); return [f, { src, ast: acorn.parse(src, { ecmaVersion: 2024, sourceType: 'module', ranges: true }) }]; }));
const declDe = (f, nombre) => { for (const n of leido.get(f).ast.body) { const d = n.type === 'ExportNamedDeclaration' && n.declaration ? n.declaration : n; const id = d.type === 'FunctionDeclaration' ? d.id.name : d.type === 'VariableDeclaration' && d.declarations.length === 1 && d.declarations[0].id.type === 'Identifier' ? d.declarations[0].id.name : null; if (id === nombre) return { n, d, exportado: n !== d, kind: d.kind ?? 'function', texto: leido.get(f).src.slice(d.range[0], d.range[1]) }; } return null; };
const plano = (t) => t.replace(/\s+/g, ' ');
const HELPER = declDe('calificar.js', 'icono').texto;
const valor = (nombre, texto) => { try { const v = new Function(`${nombre === 'icono' ? '' : HELPER + ';'} ${texto}; return ${nombre};`)(); return typeof v === 'string' ? v : undefined; } catch { return undefined; } };
let sacadas = 0, letras = 0; const cambios = new Map(), quedan = [];
for (const [modulo, { cabeza, nombres }] of Object.entries(PLAN)) {
  let cuerpo = cabeza + '\n';
  for (const [nombre, de] of nombres) {
    const canon = declDe(`${de}.js`, nombre); if (!canon) throw new Error(`${nombre} no está en ${de}.js`);
    const v0 = valor(nombre, canon.texto);
    // en el módulo común, un ícono va escrito entero (sin pasar por `icono`), así se lee solo
    cuerpo += `export ${v0 !== undefined && nombre !== 'icono' ? `const ${nombre} = '${v0.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}';` : canon.texto}\n`;
    for (const f of archivos) {
      const x = declDe(f, nombre); if (!x) continue;
      const igual = plano(x.texto) === plano(canon.texto) || (v0 !== undefined && valor(nombre, x.texto) === v0) || (TAMBIEN[nombre]?.(plano(x.texto)) ?? false);
      if (!igual) { quedan.push(`${nombre} en ${f} es otra cosa: queda`); continue; }
      if (!cambios.has(f)) cambios.set(f, []);
      cambios.get(f).push({ nombre, modulo, ...x }); sacadas++; letras += x.texto.length;
    }
  }
  if (ESCRIBIR) writeFileSync(`${DIR}/${modulo}`, cuerpo);
}
for (const [f, L] of cambios) {
  let { src, ast } = leido.get(f);
  // de atrás para adelante: saca cada definición, con su renglón y, si el comentario de arriba era solo suyo, el comentario
  for (const x of [...L].sort((a, b) => b.n.range[0] - a.n.range[0])) {
    let a = x.n.range[0], z = x.n.range[1];
    while (src[z] === ' ') z++; if (src[z] === '\n') z++;
    const antes = src.slice(0, a).split('\n'); antes.pop(); // los renglones de arriba
    let k = antes.length; while (k > 0 && /^\s*\/\//.test(antes[k - 1])) k--;
    const sigue = src.slice(z).split('\n')[0];
    if (k < antes.length && (sigue.trim() === '' || z >= src.length) && (k === 0 || antes[k - 1].trim() === '')) a = antes.slice(0, k).join('\n').length + (k ? 1 : 0);
    src = src.slice(0, a) + src.slice(z);
  }
  src = src.replace(/\n{3,}/g, '\n\n');
  // lo que ya nadie usa en el archivo (un ícono que solo servía para armar otro) no se importa
  const seUsa = (n) => new RegExp(`(?<![\\w$.])${n.replace(/\$/g, '\\$')}(?![\\w$])`).test(src);
  const porModulo = {}; for (const x of L) if (x.exportado || seUsa(x.nombre)) (porModulo[x.modulo] ??= []).push(x.nombre);
  const lineas = Object.entries(porModulo).map(([m, N]) => `import { ${N.join(', ')} } from './${m}';`);
  const exp = L.filter((x) => x.exportado).map((x) => x.nombre); if (exp.length) lineas.push(`export { ${exp.join(', ')} };`);
  // después del último import (los de arriba de todo); si no hay, después del comentario de cabecera
  const ast2 = acorn.parse(src, { ecmaVersion: 2024, sourceType: 'module', ranges: true }), imps = ast2.body.filter((n) => n.type === 'ImportDeclaration');
  let en;
  if (imps.length) { en = imps[imps.length - 1].range[1]; src = src.slice(0, en) + '\n' + lineas.join('\n') + src.slice(en); }
  else { en = ast2.body[0].range[0]; src = src.slice(0, en) + lineas.join('\n') + '\n\n' + src.slice(en); }
  if (ESCRIBIR) writeFileSync(`${DIR}/${f}`, src);
}
console.log(`${sacadas} definiciones salen de ${cambios.size} archivos (${letras} letras) y quedan una vez, en ${Object.keys(PLAN).join(' y ')}.`);
for (const q of quedan) console.log('  ' + q);
