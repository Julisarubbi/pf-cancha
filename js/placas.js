// Las placas de los formatos de categorías (grande-mediano-chico y parecidos): los colores de cada franja y las palabras.
// Regla (docs/formatos-magenta.md): los colores de la bandera del país; si tiene tres, en orden; si tiene dos,
// alternados. Los países que lo piden tienen su placa a mano (PLACAS_A_MANO). La clave es el nombre de la carpeta de
// escudos-pf (Argentina, Bolivia, México…), y «MLS» usa la bandera de Estados Unidos.

const BANDERAS = {
    Alemania: ['#000000', '#DD0000', '#FFCE00'],
    Argentina: ['#74ACDF', '#FFFFFF', '#74ACDF'],
    Bolivia: ['#DA291C', '#F4E400', '#007A33'],
    Brasil: ['#009C3B', '#FFDF00', '#002776'],
    Chile: ['#0039A6', '#FFFFFF', '#D52B1E'],
    Colombia: ['#FCD116', '#003893', '#CE1126'],
    Ecuador: ['#FFDD00', '#034EA2', '#ED1C24'],
    España: ['#AA151B', '#F1BF00', '#AA151B'],
    Francia: ['#002395', '#FFFFFF', '#ED2939'],
    Holanda: ['#AE1C28', '#FFFFFF', '#21468B'],
    Inglaterra: ['#FFFFFF', '#CE1124', '#FFFFFF'],
    Italia: ['#009246', '#FFFFFF', '#CE2B37'],
    México: ['#006847', '#FFFFFF', '#CE1126'],
    MLS: ['#3C3B6E', '#FFFFFF', '#B22234'],
    Paraguay: ['#D52B1E', '#FFFFFF', '#0038A8'],
    Perú: ['#D91023', '#FFFFFF', '#D91023'],
    Portugal: ['#006600', '#FF0000', '#006600'],
    Uruguay: ['#0038A8', '#FFFFFF', '#0038A8'],
    Venezuela: ['#FFCC00', '#00247D', '#CF142B']
};

// Placas hechas a mano: además de los colores, algo que se dibuja encima de las franjas (`adorno(c, placa)`) y, si
// hace falta, líneas entre franjas. Japón: todo blanco con el círculo rojo en el centro y líneas negras.
// Las banderas que no son de franjas acostadas van como son (PF, 14/12/2026): las de franjas paradas (Francia,
// Italia, México, Perú, Portugal) con sus franjas paradas, Brasil con el rombo y el círculo, Inglaterra con la cruz.
// Las tres filas se separan con líneas negras, como Japón. En las de franjas paradas, cada pedazo de la palabra va en
// el tono de la franja que tiene atrás (`zonas`), como en las demás placas; en Brasil e Inglaterra, en negro al 26 %.
// Los colores de `franjas` quedan para los botones de cada categoría (en la cancha, en la pantalla de marcar).
const NEGRO_SUAVE = 'rgba(20, 20, 20, 0.26)';
const parada = (colores, partes = colores.map(() => 1), franjas = colores) => {
    // Dónde va cada franja parada, de izquierda a derecha.
    const zonas = (p) => {
        const total = partes.reduce((a, b) => a + b, 0);
        let x = p.x;
        return colores.map((color, i) => {
            const x1 = i === colores.length - 1 ? p.x + p.w : Math.round(x + (p.w * partes[i]) / total);
            const z = { x0: x, x1, color };
            x = x1;
            return z;
        });
    };
    return {
        franjas,
        mini: colores, // la banderita del paso 1
        lineas: '#111111',
        vertical: true,
        zonas,
        adorno: (c, p) => {
            for (const z of zonas(p)) {
                c.fillStyle = z.color;
                c.fillRect(z.x0, p.y, z.x1 - z.x0, p.h);
            }
        }
    };
};
// No hace falta que sea la bandera tal cual (PF): algunas van de un solo color con líneas blancas entre filas, como
// las hacía Punto Fútbol: Uruguay toda celeste, Brasil (amarillo) toda amarilla. Las selecciones mezcladas van verde,
// amarillo y rojo, como en los videos de selecciones. Los botones de cada categoría (en la cancha y en la pantalla de
// marcar) usan `botones` si la placa los trae: con la placa de un solo color, los tres serían iguales.
const unColor = (col, botones) => ({ franjas: [col, col, col], lineas: '#FFFFFF', botones });
const PLACAS_A_MANO = {
    Uruguay: unColor('#5DB3E4', ['#5DB3E4', '#FFFFFF', '#0038A8']),
    'Brasil (amarillo)': unColor('#FFDF00', ['#009C3B', '#FFDF00', '#002776']),
    Selecciones: { franjas: ['#2DB14B', '#F4D21F', '#E1262B'] },
    Francia: parada(['#002395', '#FFFFFF', '#ED2939']),
    Italia: parada(['#009246', '#FFFFFF', '#CE2B37']),
    México: parada(['#006847', '#FFFFFF', '#CE1126']),
    Perú: parada(['#D91023', '#FFFFFF', '#D91023']),
    Portugal: parada(['#006600', '#FF0000'], [2, 3], ['#006600', '#FF0000', '#006600']),
    Brasil: {
        franjas: ['#009C3B', '#FFDF00', '#002776'],
        lineas: '#111111',
        palabra: NEGRO_SUAVE,
        adorno: (c, p) => {
            c.fillStyle = '#009C3B';
            c.fillRect(p.x, p.y, p.w, p.h);
            const mx = p.w * 0.085, my = p.h * 0.1;
            c.fillStyle = '#FFDF00';
            c.beginPath();
            c.moveTo(p.x + p.w / 2, p.y + my);
            c.lineTo(p.x + p.w - mx, p.y + p.h / 2);
            c.lineTo(p.x + p.w / 2, p.y + p.h - my);
            c.lineTo(p.x + mx, p.y + p.h / 2);
            c.closePath();
            c.fill();
            c.fillStyle = '#002776';
            c.beginPath();
            c.arc(p.x + p.w / 2, p.y + p.h / 2, p.h * 0.25, 0, Math.PI * 2);
            c.fill();
        }
    },
    Inglaterra: {
        franjas: ['#FFFFFF', '#CE1124', '#FFFFFF'],
        lineas: '#111111',
        palabra: NEGRO_SUAVE,
        adorno: (c, p) => {
            const g = Math.round(p.h / 5);
            c.fillStyle = '#FFFFFF';
            c.fillRect(p.x, p.y, p.w, p.h);
            c.fillStyle = '#CE1124';
            c.fillRect(p.x, Math.round(p.y + (p.h - g) / 2), p.w, g);
            c.fillRect(Math.round(p.x + (p.w - g) / 2), p.y, g, p.h);
        }
    },
    Japón: {
        franjas: ['#FFFFFF', '#FFFFFF', '#FFFFFF'],
        lineas: '#111111',
        adorno: (c, p) => {
            c.fillStyle = '#BC002D';
            c.beginPath();
            c.arc(p.x + p.w / 2, p.y + p.h / 2, p.h * 0.3, 0, Math.PI * 2);
            c.fill();
        }
    }
};

// Las palabras de cada tipo de juego.
export const PALABRAS = {
    clubes: ['GRANDE', 'MEDIANO', 'CHICO'],
    selecciones: ['GRANDE', 'MEDIANA', 'CHICA'],
    jugadores: ['LEYENDA', 'ÍDOLO', 'CRACK'],
    grilla: ['SÍ', 'NO'] // la grilla de gráficas (js/grilla-video.js): no tiene placa, son los botones
};

export const paisesConPlaca = () => [...new Set([...Object.keys(BANDERAS), ...Object.keys(PLACAS_A_MANO)])].sort((a, b) => a.localeCompare(b, 'es'));

// La placa de un país (o, si no está, una gris para elegir colores a mano).
export function placaDe(pais) {
    if (PLACAS_A_MANO[pais]) return { pais, ...PLACAS_A_MANO[pais] };
    return { pais, franjas: BANDERAS[pais] ?? ['#3A3A3A', '#6A6A6A', '#3A3A3A'] };
}

// ---------- El color de la palabra ----------
const canales = (h) => {
    const n = parseInt(h.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
};
export function luminancia(h) {
    const c = canales(h).map((v) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
// Tono sobre tono (el color con 32 % de blanco); en las franjas claras, negro al 20 %. En las muy oscuras (negro,
// azul marino) el tono sobre tono casi no se ve: se usa blanco al 22 %.
export function colorPalabra(h) {
    const l = luminancia(h);
    if (l > 0.5) return 'rgba(20, 20, 20, 0.2)';
    if (l < 0.02) return 'rgba(255, 255, 255, 0.22)';
    const [r, g, b] = canales(h).map((v) => Math.round(v + (255 - v) * 0.32));
    return `rgb(${r}, ${g}, ${b})`;
}
