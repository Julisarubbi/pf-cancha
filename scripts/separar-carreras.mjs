// Parte los préstamos en las carreras que ya están en js/carreras.js (js/etapas.js; PF, 27/12/2026), sin volver a importarlas de
// MapaFut: desde la nube no están las carreras enteras. No saca ningún escudo de los que se ven: si con la vuelta al club dueño
// pasan de 5, de ese club queda su pedazo más largo (el primero, si empatan) y el otro no va. Correrlo dos veces da lo mismo.
//   node scripts/separar-carreras.mjs
import { writeFileSync } from 'node:fs';
import { CARRERAS } from '../js/carreras.js';
import { juntarPegadas, separarPrestamos } from '../js/etapas.js';

const MAX = 5;
let tocadas = 0;
for (const [slug, c] of Object.entries(CARRERAS)) {
    for (const j of c.jugadores) {
        const L = j.esc.map((e) => {
            const [desde, hasta] = String(e.anios).split('-').map(Number);
            return { ...e, desde, hasta: hasta || desde };
        });
        if (L.some((e) => !Number.isFinite(e.desde)) || !L.some((e, i) => L.slice(i + 1).some((x) => x.desde < e.hasta))) continue;
        let R = separarPrestamos(L);
        while (R.length > MAX) {
            // Los pedazos de un club que se partió, del más corto al más largo (y si empatan, primero el de después).
            const estaba = (x) => L.some((e) => e.club === x.club && e.desde === x.desde && e.hasta === x.hasta);
            const pedazos = R.map((x, k) => ({ k, dura: x.hasta - x.desde, sirve: !estaba(x) && R.filter((y) => y.club === x.club && !estaba(y)).length > 1 })).filter((x) => x.sirve).sort((a, b) => a.dura - b.dura || b.k - a.k);
            if (!pedazos.length) break;
            R = juntarPegadas(R.filter((_, k) => k !== pedazos[0].k));
        }
        if (R.length > MAX) throw new Error(`${slug}: ${j.nombre} queda con ${R.length} escudos`);
        const esc = R.map(({ club, desde, hasta, src }) => ({ club, anios: desde === hasta ? String(desde) : `${desde}-${hasta}`, src }));
        const dice = (E) => E.map((e) => `${e.club} ${e.anios}`).join(' · ');
        if (dice(esc) === dice(j.esc)) continue;
        console.log(`${slug} · ${j.nombre}\n   antes: ${dice(j.esc)}\n   ahora: ${dice(esc)}`);
        j.esc = esc;
        tocadas++;
    }
}
writeFileSync(new URL('../js/carreras.js', import.meta.url), '// Lo escribe scripts/importar-carreras.mjs con las carreras de MapaFut. No se edita a mano.\n' + `export const CARRERAS = ${JSON.stringify(CARRERAS, null, 1)};\n`);
console.log(`${tocadas} carreras corregidas.`);
