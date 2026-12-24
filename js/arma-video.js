// «Arma y comprueba» (PF, 22/12/2026): la formación de un partido, pero el hincha va poniendo a cada jugador en su puesto
// (también a los que entraron) y recién al final se comprueba cuáles están bien; los que no, los cambia y se comprueba de
// nuevo. Es un formato aparte, con su motor completo; de «Adivina la formación» usa las piezas del dibujo (la cancha, el
// marcador, la franja de los suplentes, el cartel LED: js/formacion-video.js). Cómo va (la maqueta que aprobó PF, sin el
// contador de cuántos van bien, que no le gustó):
//   - El puesto que se está preguntando se prende: el borde se dibuja alrededor, del color de su «?», con una luz suave que
//     respira. Al ponerle un jugador, su placa gira y queda oscura, con el nombre en blanco: es lo que cree el hincha, sin
//     decir si está bien. Si lo cambia, gira de nuevo.
//   - Cuando se pregunta por los que entraron, sale su franja de abajo de la cancha, cada uno con su pista.
//   - Al comprobar, las placas giran de a una, del arquero para arriba y los suplentes al final: la que está bien queda
//     con los colores del club y un tilde, y no se toca más; la que está mal, roja, con una cruz, tiembla y vuelve a «?».
//   - Al terminar, los puestos que quedaron sin acertar muestran en gris al que jugó.
// Como en MapaFut, un jugador está bien en cualquier puesto de su línea (los defensores, los del medio, los de arriba); un
// suplente, en el lugar que tiene su pista.
//
// La ronda trae lo de la formación (partido con sus titulares y suplentes, colores, escudos, entra, fin, carteles) y:
// otros [nombres] (los que no jugaron), banco (cuándo sale la franja, si se eligió) y aciertos, en orden:
//   { s, cat, momento, pide? }     en el puesto s (su lugar en titulares) puso a cat (su lugar en plantelDe(r)); pide:
//                                  desde cuándo se prende el puesto, si se eligió
//   { c: true, momento, vuelve? }  comprobar; vuelve: cuándo los que están mal vuelven a «?», si se eligió

import { cl, av, atras, placa, camiseta, marco, tamQueEntra, coloresDe, ordenDe, sitioDe, asoma, brilloEn, brillaCamiseta, brillaPlaca, colorLuz, cancha, marcador, franjaBanco, pistaBanco, cartel, enCancha, enVideo } from './formacion-video.js';

const finito = (x) => Number.isFinite(x) && x < 1e8;
const VERDE = '#12B34B', ROJO = '#E5203A';
export const PASO = 0.1, GIRA = 0.34; // entre una placa y la otra al comprobar, y lo que tarda en girar
const MIRA = 1.6; // cuánto quedan en rojo los que están mal, si no se elige
const PIDE = 0.35; // cuánto después de poner a uno se prende el puesto que sigue
const ENTRA = 1.35; // lo que tarda el brillo del comienzo en recorrer los puestos
const FRANJA = 0.6; // cuánto antes de que se prenda el primer suplente sale la franja

// Los que se pueden poner: los que jugaron y los otros, cada uno con su lugar (cat).
export const plantelDe = (r) => [...(r.partido?.titulares ?? []).map((x) => ({ nombre: x.nombre, corto: x.corto || x.nombre, jugo: true })), ...(r.otros ?? []).map((nombre) => ({ nombre, corto: nombre, jugo: false }))];
export const cortoDe = (r, cat) => String(plantelDe(r)[cat]?.corto ?? '?').toUpperCase();
const pistaDe = (x) => String(x.pista ?? '').trim().toLowerCase();
export function estaBien(r, s, cat) {
    const ts = r.partido?.titulares ?? [], puesto = ts[s], j = ts[cat];
    if (!puesto || !j || puesto.l !== j.l) return false;
    return puesto.l !== 'SUP' || cat === s || pistaDe(puesto) === pistaDe(j);
}
const NOMBRES = { ARQ: 'Arquero', DEF: 'Defensor', MED: 'Mediocampista', DEL: 'Delantero' };
export const puestoTexto = (r, s) => {
    const x = r.partido?.titulares?.[s];
    return !x ? '' : x.l === 'SUP' ? `Entró · ${x.pista || 'suplente'}` : NOMBRES[x.l] ?? x.l;
};

// ---------- Qué hay en cada puesto, y cuándo ----------
// caras[s]: [{ t, cara, cat }], en orden ('?', 'puesta', 'bien', 'mal', 'no' y 'visto'); foco: cuándo se prende cada uno;
// controles: cada comprobación con sus puestos (orden), cuántos dieron bien y cuándo vuelven los que no; banco: cuándo
// sale la franja; listo: si están todos bien; completo: si todos tienen a alguien puesto; n: cuántos hay que poner, y bien:
// cuántos quedaron bien.
export function historia(r, marcas = r.aciertos) {
    const ts = r.partido?.titulares ?? [], n = ts.length, e0 = r.entra ?? 0;
    const arriba = ordenDe(ts);
    const M = (marcas ?? []).filter((m) => finito(m.momento) && (m.c || ts[m.s])).slice().sort((a, b) => a.momento - b.momento);
    const caras = ts.map((x) => [{ t: -Infinity, cara: x.visto ? 'visto' : '?', cat: null }]);
    const quien = Array(n).fill(null), fijo = ts.map((x) => Boolean(x.visto)), vuelve = Array(n).fill(null);
    const foco = [], controles = [];
    // Los que ya están en su puesto (los que se ven desde el principio y los comprobados): en otro no pueden estar bien.
    const seguros = new Set(ts.map((x, s) => (x.visto ? s : -1)).filter((s) => s >= 0));
    let banco = finito(r.banco) ? r.banco : Infinity, libre = e0 + ENTRA;
    // Nunca antes de la que ya tiene: si le ponen a otro mientras todavía están girando, espera a que se vea la roja.
    const ponerCara = (s, t, cara, cat) => {
        const u = caras[s].at(-1);
        caras[s].push({ t: Math.max(t, u.t + (u.cara === 'mal' ? GIRA : 0)), cara, cat });
    };
    // Si a ese puesto le tocaba volver a «?» antes de t, vuelve.
    const alDia = (s, t) => {
        if (vuelve[s] !== null && vuelve[s] < t) ponerCara(s, vuelve[s], '?', null);
        vuelve[s] = null;
    };
    for (const m of M) {
        const t = m.momento;
        if (m.c) {
            const orden = arriba.filter((s) => !fijo[s] && quien[s] !== null);
            const fin = t + Math.max(0, orden.length - 1) * PASO + GIRA;
            const v = Math.max(fin + 0.2, finito(m.vuelve) ? m.vuelve : fin + MIRA);
            let bien = 0;
            orden.forEach((s, i) => {
                const ok = estaBien(r, s, quien[s]) && !seguros.has(quien[s]);
                if (ok) seguros.add(quien[s]);
                ponerCara(s, t + i * PASO, ok ? 'bien' : 'mal', quien[s]);
                if (ok) [fijo[s], bien] = [true, bien + 1];
                else [quien[s], vuelve[s]] = [null, v];
            });
            controles.push({ m, t, fin, orden, bien, mal: orden.length - bien, vuelve: v });
            libre = orden.length - bien ? v + 0.3 : fin;
            continue;
        }
        if (fijo[m.s]) continue; // ya está bien: no se toca
        // Si ese jugador estaba en otro puesto (sin comprobar), se muda.
        const antes = quien.findIndex((x, s) => x === m.cat && s !== m.s && !fijo[s]);
        if (antes >= 0) {
            quien[antes] = null;
            ponerCara(antes, t, '?', null);
        }
        const pide = Math.max(e0 + 0.9, Math.min(finito(m.pide) ? m.pide : libre, t));
        if (ts[m.s].l === 'SUP' && !finito(banco)) banco = Math.max(e0 + 0.6, Math.min(pide, t - FRANJA));
        foco.push({ s: m.s, de: ts[m.s].l === 'SUP' ? Math.max(pide, banco + FRANJA) : pide, a: t });
        alDia(m.s, t);
        quien[m.s] = m.cat;
        ponerCara(m.s, t, 'puesta', m.cat);
        libre = t + PIDE;
    }
    const completo = ts.every((_, s) => fijo[s] || quien[s] !== null), listo = fijo.every(Boolean);
    const acierta = new Set(); // los puestos que quedaron bien sin comprobar
    // Al terminar: los que quedaron puestos sin comprobar y están bien, bien; en los demás, el que jugó, en gris.
    if (finito(r.fin)) {
        const faltan = arriba.filter((s) => !fijo[s]);
        if (faltan.some((s) => ts[s].l === 'SUP') && !finito(banco)) banco = Math.max(e0 + 0.6, r.fin - 0.4);
        const usados = new Set(seguros);
        faltan.forEach((s) => alDia(s, r.fin));
        for (const s of faltan) {
            if (quien[s] === null || usados.has(quien[s]) || !estaBien(r, s, quien[s])) continue;
            usados.add(quien[s]);
            acierta.add(s);
        }
        faltan.forEach((s, i) => {
            const t = Math.max(r.fin, ts[s].l === 'SUP' ? banco + 0.6 : 0) + 0.25 + i * 0.12;
            if (acierta.has(s)) return ponerCara(s, t, 'bien', quien[s]);
            const jugo = [s, ...ts.keys()].find((x) => !usados.has(x) && estaBien(r, s, x)) ?? s;
            usados.add(jugo);
            ponerCara(s, t, 'no', jugo);
        });
    } else for (let s = 0; s < n; s++) alDia(s, Infinity);
    const van = ts.map((_, s) => s).filter((s) => !ts[s].visto);
    return { caras, foco, controles, banco, quien, fijo, completo, listo, n: van.length, bien: van.filter((s) => fijo[s] || acierta.has(s)).length };
}
// Quién hay en cada puesto en el momento t: { cara, cat }.
export const enCadaPuesto = (r, t, marcas = r.aciertos) => historia(r, marcas).caras.map((h) => h.findLast((x) => t >= x.t));
// Cuándo se deja de mover todo.
export function finArma(r) {
    const H = historia(r);
    const ultimo = Math.max(0, ...H.caras.flat().map((x) => x.t).filter(finito));
    return Math.max(finito(r.fin) ? r.fin : 0, ultimo + GIRA, ...(r.aciertos ?? []).map((a) => a.momento).filter(finito));
}
// Los sonidos: un pop con cada jugador que pone y con cada placa que está bien, el error con cada una que está mal, un
// woosh con la franja de los suplentes, y el de acertó cuando quedan todos bien.
export function eventosArma(r) {
    const H = historia(r), ev = [];
    for (const h of H.caras) for (const x of h) {
        if (!finito(x.t) || x.t < 0) continue;
        if (x.cara === 'puesta') ev.push({ tipo: 'pop', t: x.t });
        if (x.cara === 'bien') ev.push({ tipo: 'pop', t: x.t + GIRA / 2, vol: 0.55 });
        if (x.cara === 'mal') ev.push({ tipo: 'no', t: x.t + GIRA / 2, vol: 0.6 });
    }
    if (finito(H.banco)) ev.push({ tipo: 'otra', t: H.banco });
    const ultimo = H.controles.at(-1);
    if (H.listo && ultimo) ev.push({ tipo: 'si', t: ultimo.fin + 0.1 });
    return ev.sort((a, b) => a.t - b.t);
}

// ---------- El dibujo ----------
function sello(c, x, y, R, si) {
    c.save();
    c.beginPath();
    c.arc(x, y, R, 0, Math.PI * 2);
    c.fillStyle = '#FFFFFF';
    c.fill();
    c.beginPath();
    c.arc(x, y, R * 0.84, 0, Math.PI * 2);
    c.fillStyle = si ? VERDE : ROJO;
    c.fill();
    c.strokeStyle = '#FFFFFF';
    c.lineWidth = R * 0.27;
    c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    if (si) {
        c.moveTo(x - R * 0.4, y + R * 0.02);
        c.lineTo(x - R * 0.1, y + R * 0.32);
        c.lineTo(x + R * 0.42, y - R * 0.3);
    } else {
        c.moveTo(x - R * 0.3, y - R * 0.3);
        c.lineTo(x + R * 0.3, y + R * 0.3);
        c.moveTo(x + R * 0.3, y - R * 0.3);
        c.lineTo(x - R * 0.3, y + R * 0.3);
    }
    c.stroke();
    c.restore();
}
// El puesto que se está preguntando (PF, 22/12/2026: antes la placa pasaba de golpe a blanco y titilaba, «de la nada se
// pone blanco, no tiene nada»). Ahora el borde se dibuja alrededor, del color de su «?», la placa crece un poco y queda
// respirando: se aclara y se oscurece despacio (en la pirámide, el borde solo casi no se notaba), con un eco del borde
// que se abre y se va.
const LUZ = { entra: 0.45, sale: 0.25, respira: 1.7 };
const suave = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
// Cuánto está prendido el puesto s (q, de 0 a 1) y hace cuánto. En el video, desde que se lo pregunta hasta que gira la placa; en
// la cancha, el que está elegido ({ s, de, antes }).
function preguntan(H, s, t, elegido) {
    if (elegido === undefined) {
        const f = H.foco.find((x) => x.s === s && t >= x.de && t < x.a + GIRA / 2);
        return f ? { q: av(t, f.de, LUZ.entra), hace: t - f.de } : null;
    }
    if (!elegido) return null;
    const de = Math.max(elegido.de, H.caras[s].findLast((x) => t >= x.t)?.t ?? 0);
    if (elegido.s === s) return t >= de ? { q: av(t, de, LUZ.entra), hace: t - de } : null;
    return elegido.antes === s && t < elegido.de + LUZ.sale ? { q: 1 - av(t, elegido.de, LUZ.sale), hace: 0 } : null;
}
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const respiro = ({ q, hace }) => q * (0.5 - 0.5 * Math.cos((Math.PI * 2 * Math.max(0, hace - LUZ.entra)) / LUZ.respira));
// El color de la placa que se pregunta y el de su «?»: los suyos, aclarados (hasta `cuanto`) cuando respira.
const aclarado = (color, luz, cuanto) => (luz ? `rgb(${rgb(color).map((x) => Math.round(x + (255 - x) * cuanto * respiro(luz))).join(',')})` : color);
function prender(c, w, tam, color, luz) {
    const { q, hace } = luz;
    const h = tam * 1.45, d = Math.tan((10 * Math.PI) / 180) * (h / 2), escala = Math.abs(c.getTransform().a);
    const borde = (mas) => {
        c.beginPath();
        c.moveTo(-(w + mas) / 2 - d, (h + mas) / 2);
        c.lineTo(-(w + mas) / 2 + d, -(h + mas) / 2);
        c.lineTo((w + mas) / 2 + d, -(h + mas) / 2);
        c.lineTo((w + mas) / 2 - d, (h + mas) / 2);
        c.closePath();
    };
    const alfa = (a) => `rgba(${rgb(color).join(',')},${a})`;
    const va = Math.max(0, hace - LUZ.entra) / LUZ.respira, respira = respiro(luz);
    c.save();
    c.lineJoin = 'round';
    c.strokeStyle = color;
    // El eco: el borde se abre y se apaga.
    if (va > 0) {
        const e = va % 1;
        c.save();
        c.shadowColor = 'transparent';
        c.globalAlpha *= 0.6 * (1 - e) * (1 - e) * q;
        c.lineWidth = 3;
        borde(42 * (1 - Math.pow(1 - e, 2)));
        c.stroke();
        c.restore();
    }
    // El borde, que se dibuja desde dos puntas a la vez hasta cerrarse.
    const medio = w + Math.hypot(h, 2 * d);
    c.shadowColor = alfa((0.55 + 0.45 * respira) * q);
    c.shadowBlur = (14 + 18 * respira) * escala;
    c.lineWidth = 5;
    c.lineCap = 'round';
    if (q < 1) c.setLineDash([medio * suave(q), medio * (1 - suave(q))]);
    borde(0);
    c.stroke();
    c.restore();
}
// Lo más ancha que puede ser la placa de un puesto sin tocar la de al lado (acá, en cualquier puesto va cualquier nombre).
export function anchoDe(r, s, S = sitioDe(r, s)) {
    if (S.sup) return S.max;
    let max = S.max;
    r.partido.titulares.forEach((x, i) => {
        if (i === s || x.l === 'SUP') return;
        const o = sitioDe(r, i);
        if (Math.abs(o.y - S.y) < S.tam0 * 1.5) max = Math.min(max, Math.abs(o.x - S.x) - 12);
    });
    return Math.max(90, max);
}
// `elegido`: en la cancha, el puesto que se está preguntando (aunque ya tenga a alguien).
function escena(c, t, r, marcas, cajas, elegido) {
    const k = coloresDe(r), ts = r.partido.titulares, e0 = r.entra ?? 0;
    c.save();
    if (!asoma(c, t, e0)) return c.restore();
    const H = historia(r, marcas);
    const baja = franjaBanco(c, t, r, k, H.banco);
    cancha(c, t, k, e0);
    marcador(c, r, k);
    let jSup = 0;
    for (const s of ordenDe(ts)) {
        const x = ts[s], S = sitioDe(r, s);
        const aparece = S.sup ? av(t, H.banco + 0.3 + jSup++ * 0.08, 0.3) : 1;
        if (aparece <= 0) continue;
        const h = H.caras[s], i = h.findLastIndex((y) => t >= y.t), ahora = h[i];
        const q = i ? av(t, ahora.t, GIRA) : 1, ver = q < 0.5 ? h[i - 1] : ahora;
        const desde = t - ahora.t, golpe = i && q >= 0.5 ? Math.max(0, 1 - desde / 0.7) : 0;
        const luz = ['?', 'puesta'].includes(ver.cara) ? preguntan(H, s, t, elegido) : null, pasa = S.sup || i ? null : brilloEn(t, e0, x.u, x.v), max = anchoDe(r, s, S);
        c.save();
        c.translate(S.x, S.y);
        const pop = 0.6 + 0.4 * atras(aparece);
        c.scale(pop, pop);
        c.globalAlpha *= cl(aparece * 1.6);
        if (S.sup) pistaBanco(c, x.pista, S.max, k);
        else {
            const cs = 30 * (0.8 + 0.2 * S.s) * (1 + 0.22 * (pasa?.q ?? 0));
            camiseta(c, 0, -S.tam0 * 1.55, cs, x.l === 'ARQ' ? k.arquero : k.camiseta);
            if (pasa) brillaCamiseta(c, 0, -S.tam0 * 1.55, cs, pasa);
        }
        // La que está mal, tiembla.
        if (ver.cara === 'mal' && ahora.cara === 'mal') c.translate(Math.sin(desde * 48) * 9 * Math.max(0, 1 - desde / 0.55), 0);
        if (ahora.cara === 'bien' && golpe) c.scale(1 + 0.16 * golpe * golpe, 1 + 0.16 * golpe * golpe);
        if (luz) c.scale(1 + 0.1 * atras(luz.q), 1 + 0.1 * atras(luz.q));
        if (pasa) c.scale(1 + 0.07 * pasa.q, 1 + 0.07 * pasa.q);
        c.scale(1, i ? Math.max(0.03, Math.abs(Math.cos(Math.PI * q))) : 1);
        if (golpe) {
            c.shadowColor = ahora.cara === 'bien' ? `rgba(60,255,130,${golpe})` : ahora.cara === 'mal' ? `rgba(255,40,70,${golpe})` : ahora.cara === 'puesta' ? `rgba(255,255,255,${0.8 * golpe})` : 'transparent';
            c.shadowBlur = 36 * golpe * Math.abs(c.getTransform().a);
        }
        const nombre = ver.cat === null ? String(x.corto || x.nombre || '').toUpperCase() : cortoDe(r, ver.cat);
        const tam = ver.cara === '?' ? S.tam0 : tamQueEntra(c, nombre, S.tam0, max, 14), minimo = S.minimo * 0.8;
        const claro = `rgba(255,255,255,${S.sup ? 0.35 : 0})`;
        if (ver.cara === '?') {
            const w = placa(c, '?', S.tam0, aclarado(k.incognita, luz, 0.2), aclarado(k.incognitaLetra, luz, 0.7), null, S.minimo);
            if (S.sup) marco(c, w, S.tam0, claro, 2);
            if (pasa) brillaPlaca(c, w, S.tam0, colorLuz(k.incognitaLetra), pasa);
            if (luz) prender(c, w, S.tam0, colorLuz(k.incognitaLetra), luz);
        } else if (ver.cara === 'puesta') {
            const w = placa(c, nombre, tam, aclarado(k.incognita, luz, 0.2), '#FFFFFF', null, minimo);
            marco(c, w, tam, 'rgba(255,255,255,.75)', 3);
            if (luz) prender(c, w, tam, colorLuz(k.incognitaLetra), luz);
        } else if (ver.cara === 'mal') {
            const w = placa(c, nombre, tam, ROJO, '#FFFFFF', 'rgba(0,0,0,.45)', minimo);
            c.shadowColor = 'transparent';
            sello(c, w / 2 + 2, -tam * 0.725 + 1, 15 * (0.8 + 0.2 * S.s), false);
        } else if (ver.cara === 'no') placa(c, nombre, tam, k.noDijo, '#FFFFFF', 'rgba(0,0,0,.45)', minimo);
        else {
            const w = placa(c, nombre, tam, k.placa, k.letra, ver.cara === 'bien' ? VERDE : k.sombra, minimo);
            c.shadowColor = 'transparent';
            if (pasa) brillaPlaca(c, w, tam, '#FFFFFF', pasa);
            if (ver.cara === 'bien') sello(c, w / 2 + 2, -tam * 0.725 + 1, 15 * (0.8 + 0.2 * S.s), true);
        }
        c.restore();
        if (cajas) {
            const w = Math.min(S.max, Math.max(S.minimo, 190));
            cajas[s] = { x: S.x - w / 2, y: S.y - S.tam0 * 2.2, w, h: S.tam0 * 3 };
        }
    }
    cartel(c, t, r, k, baja);
    c.restore();
}
export const dibujarArmaCancha = (c, t, r, marcas = r.aciertos, cajas = null, elegido) => enCancha(c, r, cajas, (cj) => escena(c, t, r, marcas, cj, elegido));
export const dibujarArmaVideo = (c, t, r, marcas = r.aciertos, opciones = {}) => enVideo(c, r, opciones, () => escena(c, t, r, marcas, null));
