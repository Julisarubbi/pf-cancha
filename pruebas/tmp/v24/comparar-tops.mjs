// Las listas de «El top» que vienen de MapaFut (js/tops-mapafut.js), después de correr scripts/importar-tops.mjs:
// compara las de antes con las de ahora (qué número cambió, quién entra y quién sale, sin contar la fecha de MapaFut) y
// revisa que las de ahora estén bien armadas: los mismos clubes y las mismas listas (con su id, que es lo que guarda cada
// celular), de 5 ítems o más, sin nombres repetidos, de mayor a menor y con los puestos en orden.
//   git show HEAD:js/tops-mapafut.js > /tmp/antes.js && node pruebas/tmp/v24/comparar-tops.mjs /tmp/antes.js "$PWD/js/tops-mapafut.js"
const [A, B] = await Promise.all([import(process.argv[2]), import(process.argv[3])]).then((m) => m.map((x) => x.TOPS_MAPAFUT));
const sinFecha = (f) => f.replace(/ · de MapaFut \([\d/]+\)/, ''); let listas = 0, cambiadas = 0, numeros = 0, nombres = 0, otras = [];
for (const c of new Set([...Object.keys(A), ...Object.keys(B)])) {
  const a = A[c] ?? [], b = B[c] ?? []; if (a.length !== b.length) otras.push(`${c}: ${a.length} → ${b.length} listas`);
  for (const lb of b) { listas++; const la = a.find((x) => x.id === lb.id); if (!la) { otras.push(`${c} · ${lb.titulo}: nueva`); continue; }
    const dif = [];
    for (const k of ['titulo', 'cabecera', 'corta', 'unidad']) if (la[k] !== lb[k]) dif.push(`${k}: «${la[k]}» → «${lb[k]}»`);
    if (sinFecha(la.fechas) !== sinFecha(lb.fechas)) dif.push(`fechas: «${sinFecha(la.fechas)}» → «${sinFecha(lb.fechas)}»`);
    const va = new Map(la.items.map((i) => [i.nombre, i])), vb = new Map(lb.items.map((i) => [i.nombre, i]));
    for (const [n, i] of vb) { const j = va.get(n); if (!j) { dif.push(`entra ${n} (${i.valor}, puesto ${i.puesto})`); nombres++; } else if (j.valor !== i.valor) { dif.push(`${n}: ${j.valor} → ${i.valor}`); numeros++; } else if (j.puesto !== i.puesto) dif.push(`${n}: puesto ${j.puesto} → ${i.puesto}`); else if (j.corto !== i.corto) dif.push(`${n}: «${j.corto}» → «${i.corto}»`); }
    for (const [n, j] of va) if (!vb.has(n)) { dif.push(`sale ${n} (${j.valor})`); nombres++; }
    if (JSON.stringify(la.items.map((i) => i.nombre)) !== JSON.stringify(lb.items.map((i) => i.nombre)) && !dif.length) dif.push('cambia el orden');
    if (dif.length) { cambiadas++; console.log(`${c} · ${lb.titulo}\n    ${dif.join('\n    ')}`); }
  }
}
let bien = 0, mal = 0; const ok = (q, c, x = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(x)?.slice(0, 400))); };
ok('los mismos clubes', JSON.stringify(Object.keys(A)) === JSON.stringify(Object.keys(B)), Object.keys(B));
ok('las mismas listas, con su id', Object.keys(A).every((c) => JSON.stringify(A[c].map((l) => l.id)) === JSON.stringify((B[c] ?? []).map((l) => l.id))));
const todas = Object.entries(B).flatMap(([c, L]) => L.map((l) => [`${c} · ${l.titulo}`, l]));
ok('cada lista, de 5 ítems o más', todas.every(([, l]) => l.items.length >= 5), todas.filter(([, l]) => l.items.length < 5).map(([n]) => n));
ok('sin nombres repetidos', todas.every(([, l]) => new Set(l.items.map((i) => i.nombre)).size === l.items.length), todas.filter(([, l]) => new Set(l.items.map((i) => i.nombre)).size !== l.items.length).map(([n]) => n));
ok('de mayor a menor, con números enteros de 1 o más', todas.every(([, l]) => l.items.every((i, k) => Number.isInteger(i.valor) && i.valor >= 1 && (k === 0 || l.items[k - 1].valor >= i.valor))), todas.filter(([, l]) => !l.items.every((i, k) => Number.isInteger(i.valor) && i.valor >= 1 && (k === 0 || l.items[k - 1].valor >= i.valor))).map(([n]) => n));
const puestosBien = (l) => l.items[0].puesto === 1 && l.items.every((i, k) => k === 0 || (i.puesto >= l.items[k - 1].puesto && (i.puesto !== l.items[k - 1].puesto || i.valor === l.items[k - 1].valor)));
ok('los puestos en orden desde el 1, y con el mismo puesto solo los que tienen el mismo número', todas.every(([, l]) => puestosBien(l)), todas.filter(([, l]) => !puestosBien(l)).map(([n]) => n));
ok('cada ítem con su nombre y su nombre corto', todas.every(([, l]) => l.items.every((i) => i.nombre?.trim() && i.corto?.trim())));
ok('una sola fecha de MapaFut en todas', new Set(todas.map(([, l]) => l.fechas.match(/de MapaFut \(([\d/]+)\)/)?.[1])).size === 1, [...new Set(todas.map(([, l]) => l.fechas.match(/de MapaFut \(([\d/]+)\)/)?.[1]))]);
console.log(`\n${listas} listas · ${cambiadas} con cambios · ${numeros} números distintos · ${nombres} que entran o salen`); if (otras.length) console.log(otras.join('\n'));
console.log(`tops: bien ${bien} · mal ${mal}`);
