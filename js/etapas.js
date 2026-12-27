// Las etapas de una carrera, en el orden en que pasaron (PF, 27/12/2026: James en el Real Madrid «desde el 2014 al 2017, el
// Bayern en 2017 a 2019, después de nuevo en Real Madrid en 2019 y después Everton»). Wikipedia y MapaFut ponen el contrato
// entero del club dueño (Real Madrid 2014-2020) y abajo el préstamo (→ Bayern 2017-2019): los años se enciman y parece que
// jugó en los dos a la vez. Acá el club dueño se parte alrededor de cada préstamo.
//
// separarPrestamos(etapas) → etapas: cada una { club, desde, hasta, cedido?, … }, en el orden en que vienen. Una etapa que
//   empieza antes de que termine la de arriba es un préstamo, diga o no que lo es:
//   - el dueño queda hasta que se fue y, si volvió, otra vez desde que volvió. Volvió si el préstamo terminó en un año anterior
//     al final del contrato; si terminó en el mismo, de ahí se fue a otro club;
//   - si lo prestaron el mismo año en que llegó, el préstamo va primero (Courtois: Atlético de Madrid 2011-2014, Chelsea
//     2014-2018);
//   - entre dos préstamos, el dueño va solo si hay por lo menos un año en el medio;
//   - si después de sacarle los préstamos no le queda nada, el dueño queda como vino: un club no se pierde nunca.
// Después junta las etapas pegadas en el mismo club.

const clave = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9ñ]+/g, ' ').trim();

export function juntarPegadas(etapas) {
    const out = [];
    for (const e of etapas) {
        const u = out[out.length - 1];
        if (u && clave(u.club) === clave(e.club)) {
            u.desde = Math.min(u.desde, e.desde);
            u.hasta = Math.max(u.hasta, e.hasta);
            if ('cedido' in u) u.cedido = Boolean(u.cedido && e.cedido);
        } else out.push({ ...e });
    }
    return out;
}

export function separarPrestamos(etapas) {
    const L = juntarDelMismoTipo(etapas), out = [];
    for (let i = 0; i < L.length; i++) {
        const d = L[i], prestamos = [];
        // Los que vienen abajo y empiezan antes de que termine este. Manda eso, y no la flecha: si se copió sin querer en el
        // dueño, o no se copió en el préstamo, sale igual (PF, 27/12/2026).
        while (L[i + 1] && L[i + 1].desde >= d.desde && L[i + 1].desde < d.hasta) prestamos.push(L[++i]);
        if (!prestamos.length) {
            out.push({ ...d });
            continue;
        }
        const partes = [];
        let va = d.desde, suyas = 0;
        for (const p of prestamos) {
            if (p.desde > va) partes.push({ ...d, desde: va, hasta: p.desde }), suyas++;
            // Si entra entero en el contrato del dueño es un préstamo, aunque no venga la flecha ni lo diga (PF lo pega así).
            partes.push({ ...p, ...('cedido' in p && p.hasta <= d.hasta ? { cedido: true } : {}) });
            va = Math.max(va, p.hasta);
        }
        if (va < d.hasta) partes.push({ ...d, desde: va }), suyas++;
        if (!suyas) partes.unshift({ ...d });
        out.push(...partes);
    }
    return juntarPegadas(out);
}
// Antes de partir se juntan solo los renglones seguidos del mismo club que son lo mismo (dos contratos, o dos préstamos): un
// préstamo y la compra que le sigue se juntan después, para no perder que empezó prestado.
function juntarDelMismoTipo(etapas) {
    const out = [];
    for (const e of etapas) {
        const u = out[out.length - 1];
        if (u && clave(u.club) === clave(e.club) && Boolean(u.cedido) === Boolean(e.cedido) && e.desde <= u.hasta + 1) Object.assign(u, { desde: Math.min(u.desde, e.desde), hasta: Math.max(u.hasta, e.hasta) });
        else out.push({ ...e });
    }
    return out;
}
