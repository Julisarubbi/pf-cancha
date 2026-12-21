// Las listas de «El top» que salen de MapaFut (PF, 21/12/2026: «lo de los tops habría que sacarlos de MapaFut… cuando
// se actualicen en MapaFut, habría que actualizar nosotros también»). Lee los rankings de los juegos de lista de
// MapaFut (src/js/data/goles-partidos-clubes.ts: goleadores, más partidos y DT, por época) y escribe
// js/tops-mapafut.js con los de los clubes de PF Cancha. Las listas hechas a mano (en js/listas.js) no se tocan.
//
//   node scripts/importar-tops.mjs [archivo goles-partidos-clubes.ts]
//
// Sin archivo, usa el de la carpeta MapaFut que está al lado de pf-cancha. Después, preparar-imagenes.py.

import fs from 'node:fs';
import path from 'node:path';

const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const origen = process.argv[2] ?? path.join(repo, '..', 'MapaFut', 'src', 'js', 'data', 'goles-partidos-clubes.ts');
if (!fs.existsSync(origen)) {
    console.error(`No encuentro ${origen}.\nUso: node scripts/importar-tops.mjs [archivo goles-partidos-clubes.ts de MapaFut]`);
    process.exit(1);
}
const texto = fs.readFileSync(origen, 'utf8');
const generado = (texto.match(/GENERADO por [^(]*\((\d{4})-(\d{2})-(\d{2})\)/) ?? []).slice(1);
const fechaMapaFut = generado.length ? `${generado[2]}/${generado[1]}/${generado[0]}` : '';

// El archivo es TypeScript: se le sacan los tipos y se lee como JavaScript (solo los datos).
const js = texto
    .replace(/^\s*(export\s+)?interface\s+\w+\s*\{[\s\S]*?\n\}\n/gm, '')
    .replace(/^export type .*$/gm, '')
    .replace(/\nexport function[\s\S]*$/, '\n')
    .replace(/ as Record<string, \w+>/g, '');
const datos = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
const GP = datos.GOLES_PARTIDOS;
if (!GP) throw new Error('No encontré GOLES_PARTIDOS en el archivo de MapaFut.');

// Los clubes de PF Cancha y su clave en MapaFut (la Selección se llama distinto).
const CLUBES = {
    'celeste-y-blanca': 'celeste-y-blanca',
    'azul-y-oro': 'azul-y-oro',
    'banda-roja': 'banda-roja',
    'el-ciclon': 'el-ciclon',
    'el-rojo': 'el-rojo',
    seleccion: 'seleccion-argentina',
    'el-canalla': 'el-canalla',
    'el-merengue': 'el-merengue',
    'el-cule': 'el-cule'
};
// Cada métrica: cómo se llama la lista, qué dice la placa del juego y su unidad.
const METRICAS = [
    { clave: 'goles', niveles: 'niveles', titulo: 'Goleadores', cabecera: 'GOLEADORES', unidad: 'goles' },
    { clave: 'partidos', niveles: 'niveles', titulo: 'Más partidos', cabecera: 'MÁS PARTIDOS', unidad: 'partidos' },
    { clave: 'dts', niveles: 'nivelesDts', titulo: 'DT con más partidos', cabecera: 'DT · PARTIDOS', unidad: 'partidos', quienes: 'DT' },
    { clave: 'titulos-dt', niveles: 'nivelesDts', titulo: 'DT con más títulos', cabecera: 'DT · TÍTULOS', unidad: 'títulos', quienes: 'DT' }
];

// El apellido para la fila: el de los planteles de PF Cancha si está; si no, la última palabra (con «de», «di»,
// «del», «la»… pegados: «Di María»). Si en una lista dos quedan iguales, van con la inicial del nombre.
const { PLANTELES } = await import(path.join(repo, 'js', 'planteles.js'));
const sinTildes = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const SUFIJOS = new Set(['junior', 'jr.', 'jr', 'filho', 'neto', 'sobrinho']);
const PARTICULAS = new Set(['de', 'di', 'da', 'del', 'la', 'las', 'los', 'van', 'von', 'dos', 'das', 'do']);
function apellidoDe(nombre, slug) {
    const j = (PLANTELES[slug]?.jugadores ?? []).find((x) => sinTildes(x.nombre) === sinTildes(nombre));
    if (j?.apellido && !/^\p{L}\. /u.test(j.apellido)) return j.apellido;
    let p = nombre.trim().split(/\s+/);
    if (p.length === 1) return p[0].toUpperCase();
    // «Vinícius Júnior» es VINÍCIUS: Júnior, Filho y Neto no son el apellido.
    if (p.length > 1 && SUFIJOS.has(sinTildes(p.at(-1)))) p = p.slice(0, -1);
    if (p.length === 1) return p[0].toUpperCase();
    let i = p.length - 1;
    while (i > 1 && PARTICULAS.has(sinTildes(p[i - 1]))) i--;
    return p.slice(i).join(' ').toUpperCase();
}
function cortos(items, slug) {
    const c = items.map((x) => apellidoDe(x.nombre, slug));
    return c.map((v, i) => {
        if (c.filter((w) => w === v).length < 2) return v;
        const ini = items[i].nombre.trim().split(/\s+/)[0];
        return items[i].nombre.trim().includes(' ') ? `${ini[0].toUpperCase()}. ${v}` : v;
    });
}

const salida = {};
const resumen = [];
for (const [slug, clave] of Object.entries(CLUBES)) {
    const c = GP[clave];
    if (!c) {
        resumen.push(`${slug}: no está en MapaFut`);
        continue;
    }
    const listas = [];
    for (const m of METRICAS) {
        const porNivel = c[m.clave];
        if (!porNivel) continue;
        for (const n of c[m.niveles] ?? []) {
            const items = (porNivel[n.id] ?? []).filter((x) => x?.nombre && Number.isFinite(x.valor));
            if (items.length < 5) continue; // el top se juega con 5, 7 o 10
            const corto = cortos(items, slug);
            listas.push({
                id: `mapafut-${m.clave}-${n.id}`,
                titulo: `${m.titulo} · ${n.titulo}`,
                fechas: `${n.fechas} · de MapaFut${fechaMapaFut ? ` (${fechaMapaFut})` : ''}`,
                cabecera: m.cabecera,
                corta: n.titulo.toUpperCase(),
                unidad: m.unidad,
                ...(m.quienes ? { unidadJugadores: m.quienes } : {}),
                items: items.map((x, i) => ({ puesto: x.puesto, nombre: x.nombre, corto: corto[i], valor: x.valor }))
            });
        }
    }
    salida[slug] = listas;
    resumen.push(`${slug}: ${listas.length} listas`);
}

const encabezado = `// Las listas de «El top» que salen de MapaFut: GENERADO por scripts/importar-tops.mjs, no se edita a mano.
// Origen: src/js/data/goles-partidos-clubes.ts de MapaFut${fechaMapaFut ? ` (generado allá el ${fechaMapaFut})` : ''}. Para actualizarlas, se vuelve
// a correr el script con el MapaFut al día. Las hechas a mano están en js/listas.js.
`;
const cuerpo = `export const TOPS_MAPAFUT = ${JSON.stringify(salida, null, 4).replace(/"([a-z][\w]*)":/g, '$1:')};\n`;
fs.writeFileSync(path.join(repo, 'js', 'tops-mapafut.js'), encabezado + '\n' + cuerpo);
const total = Object.values(salida).reduce((a, l) => a + l.length, 0);
console.log(resumen.join('\n'));
console.log(`Listo: ${total} listas en js/tops-mapafut.js${fechaMapaFut ? ` (MapaFut del ${fechaMapaFut})` : ''}.`);
