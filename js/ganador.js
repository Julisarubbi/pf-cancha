// Cuándo ya ganó uno (PF, 22/12/2026): cuando al segundo no le alcanza ni con todos los votos que faltan. Si van 75 de
// 100 y es 50 a 24, el segundo llegaría a 49: ya ganó el de 50. Con dos, de 100, es al llegar a 51. La usan el «Censo de
// hinchas» y el «Versus», que ahí pintan su número de amarillo.

// votos: a quién fue cada uno, en orden. meta: cuántos van a ser en total. Devuelve { q, k }: quién ganó y con cuál voto
// (el lugar en la lista), o null si todavía no está definido (o si no hay meta: no se sabe cuántos faltan).
export function cuandoGana(votos, meta) {
    if (!votos.length || !(meta > 0)) return null;
    const total = Math.max(Number(meta), votos.length);
    const n = new Map();
    for (let k = 0; k < votos.length; k++) {
        n.set(votos[k], (n.get(votos[k]) ?? 0) + 1);
        const { q, primero, segundo } = podio(n);
        if (primero > segundo + (total - k - 1)) return { q, k };
    }
    return null;
}
function podio(n) {
    let q = null, primero = 0, segundo = 0;
    for (const [x, v] of n) {
        if (v > primero) [q, segundo, primero] = [x, primero, v];
        else if (v > segundo) segundo = v;
    }
    return { q, primero, segundo };
}
// El que se pinta de amarillo y desde cuándo (t): con el voto que lo define. Si no hay meta, o terminó sin llegar a ella,
// el que quedó primero, `espera` segundos después del último voto. Empatados al final, ninguno. enCurso: todavía se está
// marcando, así que el último no es el último.
export function ganadorDe(marcas, meta, { enCurso = false, espera = 0.6 } = {}) {
    if (!marcas.length) return null;
    const ultimo = marcas.length - 1;
    const g = cuandoGana(marcas.map((a) => a.cat), meta);
    if (g) return { ...g, t: marcas[g.k].momento + (g.k === ultimo && !enCurso ? espera : 0) };
    if (enCurso) return null;
    const n = new Map();
    for (const a of marcas) n.set(a.cat, (n.get(a.cat) ?? 0) + 1);
    const { q, primero, segundo } = podio(n);
    return primero > segundo ? { q, k: ultimo, t: marcas[ultimo].momento + espera } : null;
}
