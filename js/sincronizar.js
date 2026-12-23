// Encontrar en qué segundo del video de la cámara cae una ronda, por el sonido (PF, 22/12/2026): lo mismo que hace
// «Sincronizar» en CapCut. La ronda tiene el audio del micrófono del celular; el video, el de la cámara: es el mismo
// momento oído desde dos lugares.
//
//   sincronizar(ronda, camara) → { lugar, seguro }. Las dos son { muestras (Float32Array), frecuencia: 8000 }. `lugar`: en
//   qué segundo de la cámara cae el comienzo del audio de la ronda (puede ser negativo). `seguro`: de 0 a 1.
//
// Va en dos pasos. Primero, a lo grande: cuándo sube la energía en cuatro bandas (los golpes de voz), cien veces por
// segundo, y dónde coinciden mejor los dos (correlación por FFT). Después, con los mejores lugares, se comparan pedazos
// del sonido mismo y se afina al milésimo; gana el lugar en que más pedazos dicen lo mismo.

const F = 8000, SALTO = 80, VENTANA = 256; // 100 cuadros por segundo
const BANDAS = [[200, 500], [500, 1100], [1100, 2100], [2100, 3700]];

// La FFT de siempre, en el lugar (n potencia de 2).
function fft(re, im, inversa = false) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
        let b = n >> 1;
        for (; j & b; b >>= 1) j ^= b;
        j ^= b;
        if (i < j) {
            let t = re[i];
            re[i] = re[j];
            re[j] = t;
            t = im[i];
            im[i] = im[j];
            im[j] = t;
        }
    }
    for (let largo = 2; largo <= n; largo <<= 1) {
        const ang = ((inversa ? 2 : -2) * Math.PI) / largo, mitad = largo >> 1;
        const cos = new Float64Array(mitad), sen = new Float64Array(mitad);
        for (let k = 0; k < mitad; k++) {
            cos[k] = Math.cos(ang * k);
            sen[k] = Math.sin(ang * k);
        }
        for (let i = 0; i < n; i += largo) {
            for (let k = 0; k < mitad; k++) {
                const a = i + k, b = a + mitad;
                const xr = re[b] * cos[k] - im[b] * sen[k], xi = re[b] * sen[k] + im[b] * cos[k];
                re[b] = re[a] - xr;
                im[b] = im[a] - xi;
                re[a] += xr;
                im[a] += xi;
            }
        }
    }
    if (inversa) for (let i = 0; i < n; i++) {
        re[i] /= n;
        im[i] /= n;
    }
}
const potencia = (n) => {
    let p = 1;
    while (p < n) p <<= 1;
    return p;
};
// La correlación de a con b: out[k] = suma de a[i] · b[i + k], para k de -(a.length - 1) a b.length - 1 (corrida: el
// lugar 0 es k = -(a.length - 1)). `blanca`: solo la fase (GCC-PHAT), que marca un pico más fino con ecos y otro micrófono.
function correlacion(a, b, blanca = false) {
    const n = potencia(a.length + b.length);
    const ar = new Float64Array(n), ai = new Float64Array(n), br = new Float64Array(n), bi = new Float64Array(n);
    ar.set(a);
    br.set(b);
    fft(ar, ai);
    fft(br, bi);
    for (let k = 0; k < n; k++) {
        let r = ar[k] * br[k] + ai[k] * bi[k], i = ar[k] * bi[k] - ai[k] * br[k];
        if (blanca) {
            const m = Math.hypot(r, i) ** 0.8 || 1;
            r /= m;
            i /= m;
        }
        ar[k] = r;
        ai[k] = i;
    }
    fft(ar, ai, true);
    const out = new Float32Array(a.length + b.length - 1);
    for (let k = 0; k < out.length; k++) out[k] = ar[(k - (a.length - 1) + n) % n];
    return out;
}

// Cuándo sube la energía de cada banda, cien veces por segundo, emparejado (media 0, desvío 1).
function subidas(x) {
    const n = Math.max(0, Math.floor((x.length - VENTANA) / SALTO) + 1);
    const hann = Float64Array.from({ length: VENTANA }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / VENTANA));
    const lugares = BANDAS.map(([a, b]) => [Math.round((a * VENTANA) / F), Math.round((b * VENTANA) / F)]);
    const E = BANDAS.map(() => new Float32Array(n));
    const re = new Float64Array(VENTANA), im = new Float64Array(VENTANA);
    for (let k = 0; k < n; k++) {
        for (let i = 0; i < VENTANA; i++) {
            re[i] = x[k * SALTO + i] * hann[i];
            im[i] = 0;
        }
        fft(re, im);
        lugares.forEach(([a, b], j) => {
            let s = 0;
            for (let q = a; q < b; q++) s += re[q] * re[q] + im[q] * im[q];
            E[j][k] = Math.log(s + 1e-7);
        });
    }
    return E.map((e) => {
        const d = new Float32Array(n);
        for (let k = 2; k < n; k++) d[k] = Math.max(0, e[k] - e[k - 2]);
        let media = 0, desvio = 0;
        for (const v of d) media += v / (n || 1);
        for (const v of d) desvio += (v - media) ** 2 / (n || 1);
        desvio = Math.sqrt(desvio) || 1;
        for (let k = 0; k < n; k++) d[k] = (d[k] - media) / desvio;
        return d;
    });
}

const MINIMO = 4; // segundos que tienen que coincidir, como mínimo
export function sincronizar(ronda, camara) {
    const a = ronda.muestras, b = camara.muestras;
    if (a.length < F * 2 || b.length < F * 2) return { lugar: 0, seguro: 0 };
    const A = subidas(a), B = subidas(b);
    const na = A[0].length, nb = B[0].length;
    let suma = null;
    A.forEach((x, j) => {
        const c = correlacion(x, B[j]);
        if (!suma) suma = c;
        else for (let k = 0; k < c.length; k++) suma[k] += c[k];
    });
    // Lo que coincide, según cuánto se superponen.
    const minimo = Math.min(MINIMO * 100, na * 0.5, nb * 0.5);
    for (let k = 0; k < suma.length; k++) {
        const corre = k - (na - 1);
        const juntos = Math.min(na, nb - corre) - Math.max(0, -corre);
        suma[k] = juntos < minimo ? -1 : suma[k] / Math.sqrt(juntos);
    }
    // Los mejores lugares, separados entre sí.
    const picos = [];
    const copia = suma.slice();
    for (let q = 0; q < 6; q++) {
        let mejor = 0;
        for (let k = 1; k < copia.length; k++) if (copia[k] > copia[mejor]) mejor = k;
        if (copia[mejor] <= 0) break;
        picos.push({ corre: (mejor - (na - 1)) / 100, puntos: copia[mejor] });
        for (let k = Math.max(0, mejor - 30); k < Math.min(copia.length, mejor + 31); k++) copia[k] = -1;
    }
    if (!picos.length) return { lugar: 0, seguro: 0 };
    // Afinar: pedazos de 1,5 s con sonido, comparados con lo que hay ahí en la cámara, 80 ms para cada lado.
    const LARGO = Math.round(1.5 * F), MARGEN = Math.round(0.08 * F);
    const afinar = (corre) => {
        const desde = Math.round(corre * F), votos = [];
        const ini = Math.max(0, -desde + MARGEN), fin = Math.min(a.length, b.length - desde - MARGEN) - LARGO;
        if (fin <= ini) return null;
        const trozos = [];
        for (let i = ini; i <= fin; i += LARGO) {
            let e = 0;
            for (let k = i; k < i + LARGO; k += 4) e += a[k] * a[k];
            trozos.push({ i, e });
        }
        trozos.sort((x, y) => y.e - x.e);
        for (const { i } of trozos.slice(0, 14)) {
            const c = correlacion(a.subarray(i, i + LARGO), b.subarray(i + desde - MARGEN, i + desde + LARGO + MARGEN), true);
            // En c, el corrimiento 0 de este pedazo es LARGO - 1 + MARGEN.
            let mejor = 0, media = 0;
            const cero = LARGO - 1;
            for (let k = 0; k <= 2 * MARGEN; k++) {
                const v = Math.abs(c[cero + k]);
                media += v / (2 * MARGEN + 1);
                if (v > Math.abs(c[cero + mejor])) mejor = k;
            }
            votos.push({ d: mejor - MARGEN, fuerza: Math.abs(c[cero + mejor]) / (media || 1) });
        }
        // El corrimiento en que más pedazos están de acuerdo (a 3 ms). Un pico en el borde no dice nada: el lugar estaría
        // más allá (pasa con un tono parejo, que coincide en todos lados).
        let gana = null;
        for (const v of votos) {
            if (Math.abs(v.d) > MARGEN - 16) continue;
            const cerca = votos.filter((w) => Math.abs(w.d - v.d) <= F * 0.003);
            const peso = cerca.reduce((s, w) => s + w.fuerza, 0);
            if (!gana || peso > gana.peso) gana = { peso, d: cerca.reduce((s, w) => s + w.d * w.fuerza, 0) / peso, parte: cerca.length / votos.length, firme: cerca.length >= 3 && peso / cerca.length >= (cerca.length >= 5 ? 5.5 : 8) };
        }
        return gana && { corre: corre + gana.d / F, parte: gana.parte, firme: gana.firme };
    };
    let mejor = null;
    for (const p of picos) {
        const x = afinar(p.corre);
        if (x) p.fino = x;
        const puntos = (p.puntos / picos[0].puntos) * (0.35 + (x?.parte ?? 0));
        if (!mejor || puntos > mejor.puntos) mejor = { ...p, puntos };
    }
    const otro = Math.max(0, ...picos.filter((p) => Math.abs(p.corre - mejor.corre) > 0.3).map((p) => p.puntos));
    // Seguro: si los pedazos coinciden, con un pico claro (medido: en el mismo momento coinciden 9 de 10 aun con mucho
    // ruido; en otro video, 2 o 3 de 10 por casualidad). Sin eso, nunca pasa de 0,45: que lo mire una persona.
    const ventaja = Math.max(0, Math.min(1, (mejor.puntos ? picos.find((p) => p.corre === mejor.corre).puntos / (otro || 1e-9) - 1 : 0) / 0.6));
    const parte = mejor.fino?.parte ?? 0;
    const firme = Boolean(mejor.fino?.firme) && parte >= 0.4;
    return { lugar: mejor.fino && parte >= 0.25 ? mejor.fino.corre : mejor.corre, seguro: firme ? 0.5 + parte / 2 : Math.min(0.45, ventaja * 0.35 + parte * 0.3) };
}
