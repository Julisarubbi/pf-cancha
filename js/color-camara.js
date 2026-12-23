// La corrección de color de la cámara (PF, 23/12/2026): la de CapCut, que él pone siempre en 20. Solo a lo que grabó la cámara:
// la gráfica y el logo no cambian.
//
// Es una copia medida: mandó el mismo cuadro sacado de CapCut con la corrección en 20 y sin ella, y se comparó punto por punto.
// Lo que hace es una curva para cada color (nada depende del lugar ni de los otros dos): aclara las luces, oscurece un poco las
// sombras y enfría apenas. CORRIGE es cuánto le suma a cada nivel de SABE; entre uno y otro, una recta (se aparta de CapCut menos
// de un nivel de 255). Con más de 20 se aplica otra vez sobre lo ya corregido, así nunca se pasa de blanco.
export const COMO_CAPCUT = 20;
const SABE = [0, 1, 2, 4, 8, 16, 24, 32, 40, 48, 56, 64, 72, 80, 88, 96, 104, 112, 120, 128, 136, 144, 152, 160, 168, 176, 184, 192, 200, 208, 216, 224, 232, 240, 246, 250, 252, 254, 255];
const CORRIGE = [
    [0, -1, -1.9, -2.3, -2.8, -3.4, -3.8, -3.9, -3.9, -3.7, -3.4, -3, -2.5, -1.9, -1.3, -0.6, 0.2, 1.1, 2, 2.6, 3.3, 3.9, 4.4, 4.8, 5.3, 5.6, 5.8, 6, 6.3, 6.1, 5.6, 4.9, 3.7, 2.2, 0.6, -1.1, -2.2, -3.9, -4.4],
    [0, -1, -1.8, -2.1, -2.5, -3, -3.1, -3.1, -2.9, -2.5, -2.1, -1.6, -1, -0.3, 0.6, 1.5, 2.5, 3.6, 4.6, 5.5, 6.5, 7.3, 7.8, 8.5, 9.2, 9.7, 10.1, 10.6, 10.9, 11, 10.6, 10.1, 9.1, 7.6, 6, 4.1, 2.7, 0.9, 0],
    [0, -0.5, -0.8, -1.3, -2, -2.7, -2.9, -2.9, -2.7, -2.3, -1.8, -1.3, -0.6, 0.2, 1.1, 2, 3.1, 4.2, 5.4, 6.2, 7.3, 8.1, 8.7, 9.5, 10.2, 10.7, 11.2, 11.7, 12.1, 12.2, 11.9, 11.5, 10.6, 9, 7.5, 4.5, 2.5, 0.7, 0]
];
const suma = (canal, v) => {
    let i = 0;
    while (i < SABE.length - 2 && v > SABE[i + 1]) i++;
    const [a, b] = [CORRIGE[canal][i], CORRIGE[canal][i + 1]];
    return a + ((b - a) * (v - SABE[i])) / (SABE[i + 1] - SABE[i]);
};
// La Mac muestra un <video> de cámara más claro que un lienzo con los mismos niveles: lo toma con una curva de 1,961 y el lienzo
// es sRGB (medido en una captura de PF, 23/12/2026: 64 se ve como 74 y 128 como 140). En la vista, la corrección va en un lienzo
// encima del video: sin esto, al prenderla todo se oscurecía de golpe. Es solo para mirar; en el terminado no va.
export const comoEnLaMac = (v) => {
    const l = (v / 255) ** 1.961;
    return 255 * (l <= 0.0031308 ? 12.92 * l : 1.055 * l ** (1 / 2.4) - 0.055);
};
export const enMac = () => /Mac/.test(navigator.platform ?? '') && !(navigator.maxTouchPoints > 1);
// En qué se convierte cada nivel con esa intensidad (0 a 100): 256 colores RGBA. `mac`: como lo muestra la Mac.
export function curvaDeColor(intensidad, mac = false) {
    const out = new Uint8Array(1024);
    for (let v = 0; v < 256; v++) for (let canal = 0; canal < 3; canal++) {
        let x = v;
        for (let falta = Math.max(0, intensidad) / COMO_CAPCUT; falta > 1e-6; falta -= 1) x = Math.max(0, Math.min(255, x + suma(canal, x) * Math.min(1, falta)));
        out[4 * v + canal] = Math.round(mac ? comoEnLaMac(x) : x);
    }
    for (let v = 0; v < 256; v++) out[4 * v + 3] = 255;
    return out;
}

// Quien la aplica, sobre su propio lienzo: aplicar(imagen, ancho, alto, intensidad) deja ahí la imagen corregida, y false si no
// pudo. Lo hace el chip gráfico (WebGL); si el equipo no deja, la cuenta se hace a mano, más lenta.
export function correctorDeColor(lienzo, mac = false) {
    let gl = null, curva = null, de = -1, u = null;
    const armar = () => {
        gl = lienzo.getContext('webgl', { alpha: false, depth: false, stencil: false, antialias: false, preserveDrawingBuffer: true });
        if (!gl) return;
        const parte = (tipo, texto) => {
            const p = gl.createShader(tipo);
            gl.shaderSource(p, texto);
            gl.compileShader(p);
            return p;
        };
        const programa = gl.createProgram();
        gl.attachShader(programa, parte(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 q;void main(){q=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);}'));
        gl.attachShader(programa, parte(gl.FRAGMENT_SHADER, 'precision highp float;varying vec2 q;uniform sampler2D im,cu;void main(){vec3 c=(texture2D(im,q).rgb*255.+.5)/256.;gl_FragColor=vec4(texture2D(cu,vec2(c.r,.5)).r,texture2D(cu,vec2(c.g,.5)).g,texture2D(cu,vec2(c.b,.5)).b,1.);}'));
        gl.linkProgram(programa);
        if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return void (gl = null);
        gl.useProgram(programa);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
        const p = gl.getAttribLocation(programa, 'p');
        gl.enableVertexAttribArray(p);
        gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
        for (const [k, nombre] of [[0, 'im'], [1, 'cu']]) {
            gl.activeTexture(gl.TEXTURE0 + k);
            gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
            for (const [q, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, q, v);
            gl.uniform1i(gl.getUniformLocation(programa, nombre), k);
        }
        de = -1;
    };
    armar();
    u = gl ? null : lienzo.getContext('2d', { willReadFrequently: true });
    lienzo.addEventListener?.('webglcontextlost', (e) => e.preventDefault());
    lienzo.addEventListener?.('webglcontextrestored', armar);
    return {
        lienzo,
        aplicar(imagen, ancho, alto, intensidad) {
            if (lienzo.width !== ancho || lienzo.height !== alto) Object.assign(lienzo, { width: ancho, height: alto });
            if (de !== intensidad) curva = curvaDeColor(intensidad, mac);
            if (gl) {
                if (gl.isContextLost()) return false;
                if (de !== intensidad) {
                    gl.activeTexture(gl.TEXTURE1);
                    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, curva);
                }
                de = intensidad;
                gl.activeTexture(gl.TEXTURE0);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imagen);
                gl.viewport(0, 0, ancho, alto);
                gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
                return true;
            }
            de = intensidad;
            if (!u) return false;
            u.drawImage(imagen, 0, 0, ancho, alto);
            corregirAMano(u, ancho, alto, curva);
            return true;
        }
    };
}
function corregirAMano(c, ancho, alto, curva) {
    const todo = c.getImageData(0, 0, ancho, alto), d = todo.data;
    for (let i = 0; i < d.length; i += 4) {
        d[i] = curva[4 * d[i]];
        d[i + 1] = curva[4 * d[i + 1] + 1];
        d[i + 2] = curva[4 * d[i + 2] + 2];
    }
    c.putImageData(todo, 0, 0);
}
// ¿El chip hizo la cuenta? Se mira una vez, en chico: que lo corregido sea lo que da la curva (y no un cuadro negro, si el
// equipo se quedó sin lugar).
function salioBien(antes, despues, intensidad) {
    const N = 24, chico = (im) => {
        const x = Object.assign(document.createElement('canvas'), { width: N, height: N }).getContext('2d', { willReadFrequently: true });
        x.drawImage(im, 0, 0, N, N);
        return x.getImageData(0, 0, N, N).data;
    };
    const a = chico(antes), d = chico(despues), curva = curvaDeColor(intensidad);
    let suma = 0;
    for (let i = 0; i < a.length; i += 4) for (let k = 0; k < 3; k++) suma += Math.abs(curva[4 * a[i + k] + k] - d[i + k]);
    return suma / (N * N * 3) < 8;
}
// Para el video que se arma: corrige lo que ya está dibujado en el lienzo de `c`.
export function correctorDeLienzo(ancho, alto) {
    let con = null, mirado = false;
    try {
        con = correctorDeColor(typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(ancho, alto) : Object.assign(document.createElement('canvas'), { width: ancho, height: alto }));
    } catch {
        /* a mano */
    }
    return (c, intensidad) => {
        try {
            if (con?.aplicar(c.canvas, ancho, alto, intensidad)) {
                if (!mirado && !salioBien(c.canvas, con.lienzo, intensidad)) throw new Error('el chip no hizo la cuenta');
                mirado = true;
                c.save();
                c.setTransform(1, 0, 0, 1, 0, 0);
                c.drawImage(con.lienzo, 0, 0);
                c.restore();
                return;
            }
        } catch {
            con = null;
        }
        corregirAMano(c, ancho, alto, curvaDeColor(intensidad));
    };
}
