// Corre las pruebas de siempre (pruebas/lista.mjs), acá o en GitHub, y arma todo lo que necesitan: las pruebas en /tmp, los
// videos de prueba, la copia con el cambio y la de la versión de antes, y los servidores. PF, 28/12/2026.
//
//   node pruebas/correr.mjs                 las zonas de lo que cambió contra la versión publicada (origin/main)
//   node pruebas/correr.mjs --todo          todas
//   node pruebas/correr.mjs --zonas cortes,rondas
//   node pruebas/correr.mjs --solo estilo,diseno
//   node pruebas/correr.mjs --tanda inicio  una tanda, como la corre GitHub
//   node pruebas/correr.mjs --que           dice qué correría, y no corre nada
//   node pruebas/correr.mjs --tandas        la lista de tandas, para GitHub
//   …  --antes <commit>   contra qué se compara (por defecto: origin/main; si este commit ya es origin/main, el anterior)
//   …  --estricto         lo que compara con la versión de antes también cuenta como falla (así lo corre GitHub)
//   …  --github           en GitHub: corre también con WebKit lo que lo admite
//
// Prueba el último commit, no lo que esté sin commitear. Termina con «Pruebas: todo bien» o con la lista de las que fallaron
// (y código de salida 1). Lo que compara con la versión de antes («antes» en la lista) se cuenta aparte: tiene que dar
// igual salvo que el cambio sea justamente a eso; entonces se mira qué cambió y se dice.
import { spawn, execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, readFileSync, appendFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PRUEBAS, NUEVA, ANTES, PUERTOS, TODAS_LAS_ZONAS, zonasDe } from './lista.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? null : process.argv[i + 1] ?? ''; };
const hay = (n) => process.argv.includes(`--${n}`);
const git = (...a) => execFileSync('git', ['-C', RAIZ, ...a], { encoding: 'utf8' }).trim();
const GITHUB = hay('github');

// ---------- La lista de tandas, para GitHub ----------
if (hay('tandas')) {
    const tandas = [...new Set(PRUEBAS.map((p) => p.tanda))].map((t) => {
        const P = PRUEBAS.filter((p) => p.tanda === t);
        return { tanda: t, compara: P.every((p) => p.antes), webkit: P.some((p) => p.webkit || /webkit/.test(p.enGithub?.NAVEGADORES ?? '')), minutos: Math.min(55, 12 + P.reduce((s, p) => s + p.minutos * (p.webkit ? 2 : 1), 0)) };
    });
    console.log(JSON.stringify({ include: tandas }));
    process.exit(0);
}

// ---------- Qué se corre ----------
const cabeza = git('rev-parse', 'HEAD');
let antes = arg('antes');
if (!antes) {
    let publicada = '';
    try { publicada = git('rev-parse', 'origin/main'); } catch { /* sin origin/main: el anterior */ }
    antes = publicada && publicada !== cabeza ? git('merge-base', 'HEAD', 'origin/main') : git('rev-parse', 'HEAD~1');
}
antes = git('rev-parse', antes);
const tocados = git('diff', '--name-only', antes, cabeza).split('\n').filter(Boolean);
let elegidas, porque;
if (hay('todo')) [elegidas, porque] = [PRUEBAS, 'todas'];
else if (arg('solo')) { const ids = arg('solo').split(','); [elegidas, porque] = [PRUEBAS.filter((p) => ids.includes(p.id) || ids.includes(p.id.split(' ')[0])), `solo ${ids.join(', ')}`]; }
else if (arg('tanda')) [elegidas, porque] = [PRUEBAS.filter((p) => p.tanda === arg('tanda')), `la tanda ${arg('tanda')}`];
else if (arg('zonas')) { const z = arg('zonas').split(','); [elegidas, porque] = [PRUEBAS.filter((p) => z.includes(p.zona)), `las zonas ${z.join(', ')}`]; }
else {
    const { zonas, sueltas } = zonasDe(tocados);
    elegidas = PRUEBAS.filter((p) => zonas.includes(p.zona) || sueltas.includes(p.id));
    porque = `${tocados.length} archivos tocados → zonas ${zonas.join(', ')}${sueltas.length ? ` y ${sueltas.join(', ')}` : ''}${zonas.length === TODAS_LAS_ZONAS.length ? ' (todas)' : ''}`;
}
// Con WebKit, en GitHub, lo que lo admite: la misma prueba otra vez, con NAVEGADOR=webkit.
if (GITHUB) elegidas = elegidas.flatMap((p) => (p.webkit ? [p, { ...p, id: `${p.id} (WebKit)`, con: { ...p.con, NAVEGADOR: 'webkit' } }] : [p]));
console.log(`Se prueba ${cabeza.slice(0, 7)} contra ${antes.slice(0, 7)}: ${porque}.`);
console.log(`${elegidas.length} pruebas: ${elegidas.map((p) => p.id).join(', ')}.`);
if (git('status', '--porcelain')) console.log('Ojo: hay cambios sin commitear. Se prueba el último commit, no eso.');
if (hay('que') || !elegidas.length) process.exit(0);

// ---------- Lo que necesitan ----------
const sh = (cmd, a, o = {}) => { const r = spawnSync(cmd, a, { encoding: 'utf8', ...o }); if (r.status !== 0) throw new Error(`${cmd} ${a.join(' ')}\n${r.stdout}${r.stderr}`); return r.stdout; };
console.log(sh('bash', [join(RAIZ, 'pruebas/preparar.sh')], { cwd: RAIZ }).trim().split('\n').filter((l) => /^Listo/.test(l)).join(' '));
// La copia con el cambio y la de antes: dos carpetas de trabajo de git, cada una en su commit.
git('worktree', 'prune');
for (const [carpeta, commit] of [[NUEVA, cabeza], [ANTES, antes]]) {
    if (existsSync(join(carpeta, '.git'))) sh('git', ['-C', carpeta, 'checkout', '-q', '--detach', '-f', commit]);
    else { mkdirSync(dirname(carpeta), { recursive: true }); git('worktree', 'add', '-f', '--detach', carpeta, commit); }
    sh('git', ['-C', carpeta, 'clean', '-fdq']);
}
writeFileSync('/tmp/v7/cual', 'nueva\n');
// Los servidores: se prende el que no esté, y al terminar se apagan los que prendió esta corrida.
const prendidos = [];
const responde = async (puerto, ruta = 'sw.js') => { try { const r = await fetch(`http://127.0.0.1:${puerto}/${ruta}`, { signal: AbortSignal.timeout(3000) }); return r.ok ? await r.text() : null; } catch { return null; } };
const prender = async (puerto, cmd, a, cwd) => {
    if ((await responde(puerto)) !== null) return;
    const h = spawn(cmd, a, { cwd, detached: true, stdio: 'ignore' }); h.unref(); prendidos.push(h.pid);
    for (let i = 0; i < 40 && (await responde(puerto)) === null; i++) await new Promise((s) => setTimeout(s, 250));
    if ((await responde(puerto)) === null) throw new Error(`El servidor del puerto ${puerto} no arrancó.`);
};
const apagar = () => { for (const pid of prendidos) try { process.kill(-pid); } catch { /* ya no está */ } };
process.on('exit', apagar); process.on('SIGINT', () => process.exit(130)); process.on('SIGTERM', () => process.exit(143));
await prender(PUERTOS.repo, 'python3', ['-m', 'http.server', String(PUERTOS.repo)], RAIZ);
await prender(PUERTOS.nueva, 'python3', ['-m', 'http.server', String(PUERTOS.nueva)], NUEVA);
await prender(PUERTOS.antes, 'python3', ['-m', 'http.server', String(PUERTOS.antes)], ANTES);
await prender(PUERTOS.dos, 'python3', ['/tmp/v7/dos.py'], '/tmp/v7');
// Que cada puerto sirva lo que tiene que servir (puede haber quedado un servidor viejo de otra carpeta).
for (const [puerto, carpeta] of [[PUERTOS.nueva, NUEVA], [PUERTOS.antes, ANTES], [PUERTOS.dos, NUEVA]])
    if ((await responde(puerto)) !== readFileSync(join(carpeta, 'sw.js'), 'utf8')) throw new Error(`El puerto ${puerto} no está sirviendo ${carpeta}: apagá ese servidor y corré de nuevo.`);
if (elegidas.some((p) => p.zona === 'red')) {
    sh('bash', ['/tmp/v20/preparar.sh', NUEVA]);
    await prender(PUERTOS.red, 'python3', ['/tmp/v20/serv.py', String(PUERTOS.red)], '/tmp/v20');
}

// ---------- Correrlas ----------
const corre = (p) => new Promise((listo) => {
    const en = p.en === 'NUEVA' ? NUEVA : p.en, cmd = p.corre.map((x) => (x === 'ANTES' ? antes : x));
    const env = { ...process.env, PU: String(PUERTOS.nueva), ANTES: String(PUERTOS.antes), ...p.con, ...(GITHUB ? p.enGithub : {}) };
    const h = spawn(cmd[0], cmd.slice(1), { cwd: en, env, detached: true });
    let salida = '', vencio = false;
    h.stdout.on('data', (d) => (salida += d)); h.stderr.on('data', (d) => (salida += d));
    const reloj = setTimeout(() => { vencio = true; try { process.kill(-h.pid, 'SIGKILL'); } catch { /* ya terminó */ } }, p.minutos * 60000);
    h.on('close', (codigo) => { clearTimeout(reloj); listo({ salida, codigo, vencio }); });
});
const CUENTA = [/bien\s+(\d+)\s*·\s*mal\s+(\d+)/g, /(\d+) bien, (\d+) mal/g];
function mirar(p, { salida, codigo, vencio }) {
    const limpia = salida.split('\n').filter((l) => !/aac @|^\s*$/.test(l));
    if (vencio) return { bien: false, dice: `no terminó en ${p.minutos} minutos` };
    if (p.bien) { const l = limpia.filter((x) => p.bien.test(x)).pop(); return { bien: !!l && codigo === 0, dice: l ?? limpia.slice(-1)[0] ?? `salió con ${codigo}` }; }
    const cuentas = CUENTA.flatMap((r) => [...salida.matchAll(r)].map((m) => ({ donde: m.index, b: +m[1], m: +m[2] }))).sort((a, b) => a.donde - b.donde);
    const u = cuentas.pop();
    if (!u) return { bien: false, dice: limpia.slice(-1)[0]?.slice(0, 200) ?? `salió con ${codigo}, sin decir nada` };
    return { bien: u.m === 0 && u.b > 0, dice: `bien ${u.b} · mal ${u.m}` };
}
const resultados = [], inicio = Date.now();
for (const p of elegidas) {
    const t = Date.now(), r = await corre(p), v = mirar(p, r), seg = Math.round((Date.now() - t) / 1000);
    resultados.push({ id: p.id, zona: p.zona, antes: !!p.antes, bien: v.bien, dice: v.dice, segundos: seg });
    console.log(`${v.bien ? '  bien' : p.antes ? ' DISTINTO' : '  MAL '}  ${p.id}: ${v.dice}  [${seg} s]`);
    if (!v.bien) {
        const detalle = r.salida.split('\n').filter((l) => /MAL|FALLA|Error|distint|difier/i.test(l) && !/aac @/.test(l)).slice(0, 25).map((l) => `        ${l.slice(0, 600)}`).join('\n');
        if (detalle) console.log(detalle);
        if (!detalle || !/bien \d+/.test(v.dice)) console.log(r.salida.split('\n').filter((l) => l.trim() && !/aac @/.test(l)).slice(-14).map((l) => `        | ${l.slice(0, 600)}`).join('\n'));
    }
}

// ---------- El resumen ----------
const malas = resultados.filter((r) => !r.bien && !r.antes), distintas = resultados.filter((r) => !r.bien && r.antes);
const minutos = Math.round((Date.now() - inicio) / 6000) / 10;
const resumen = !malas.length && !distintas.length ? `Pruebas: todo bien (${resultados.length} pruebas, ${minutos} min).`
    : `Pruebas: ${malas.length ? `${malas.length} mal (${malas.map((r) => r.id).join(', ')})` : 'las demás, bien'}${distintas.length ? `; ${distintas.length} distintas de la versión de antes (${distintas.map((r) => r.id).join(', ')})` : ''}. ${resultados.length} pruebas, ${minutos} min.`;
console.log(resumen);
writeFileSync('/tmp/pruebas-resultado.json', JSON.stringify({ commit: cabeza, antes, minutos, resultados }, null, 1));
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${resumen}\n\n| | Prueba | Resultado | Segundos |\n|---|---|---|---|\n${resultados.map((r) => `| ${r.bien ? '✅' : r.antes ? '🟡' : '❌'} | ${r.id} | ${r.dice.replace(/\|/g, '/').slice(0, 160)} | ${r.segundos} |`).join('\n')}\n`);
apagar();
process.exit(malas.length || (hay('estricto') && distintas.length) ? 1 : 0);
