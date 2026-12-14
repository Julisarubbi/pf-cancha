// Un jugador sin foto: un círculo con su nombre (600 × 600, PNG transparente), que se trata como una foto más y después
// se cambia por la de verdad. Lo usan Leyenda, Ídolo, Crack (js/categorias.js) y la grilla (js/grilla-video.js: la
// segunda gráfica que todavía no está, en verde).

// Sin la foto, solo el nombre: un círculo oscuro con el nombre en blanco (600 × 600, PNG con fondo transparente), que
// después se cambia por la foto. Hecho como imagen, la gráfica, el video y «Guardar en Archivos» lo tratan como a una foto.
export async function fotoConNombre(nombre, { fondo = '#0b0b0b', borde = '#ffffff' } = {}) {
    try {
        await document.fonts?.load('100px Anton');
    } catch {
        /* sigue con la del sistema */
    }
    const L = 600;
    const c = document.createElement('canvas');
    c.width = c.height = L;
    const x = c.getContext('2d');
    x.fillStyle = borde;
    x.beginPath();
    x.arc(L / 2, L / 2, L / 2 - 6, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = fondo;
    x.beginPath();
    x.arc(L / 2, L / 2, L / 2 - 30, 0, Math.PI * 2);
    x.fill();
    // El nombre en mayúsculas, en una, dos o tres líneas, lo más grande que entre en el círculo.
    const palabras = nombre.toLocaleUpperCase('es').split(/\s+/).filter(Boolean);
    const partir = (n) => {
        if (n <= 1 || palabras.length < 2) return [palabras.join(' ')];
        const lineas = [];
        const por = Math.ceil(palabras.length / n);
        for (let i = 0; i < palabras.length; i += por) lineas.push(palabras.slice(i, i + por).join(' '));
        return lineas;
    };
    let mejor = null;
    for (let n = 1; n <= Math.min(3, palabras.length); n++) {
        const lineas = partir(n);
        let t = 200;
        x.font = `${t}px Anton, Impact, sans-serif`;
        const ancho = Math.max(...lineas.map((l) => x.measureText(l).width));
        t = Math.min(t, (t * 400) / ancho, 380 / (lineas.length * 1.05));
        if (!mejor || t > mejor.t) mejor = { lineas, t };
    }
    x.fillStyle = '#ffffff';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `${mejor.t}px Anton, Impact, sans-serif`;
    const alto = mejor.t * 1.05;
    mejor.lineas.forEach((l, i) => x.fillText(l, L / 2, L / 2 + (i - (mejor.lineas.length - 1) / 2) * alto + mejor.t * 0.04));
    return c.toDataURL('image/png');
}
