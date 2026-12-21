// Cómo se viste cada club en la cancha: el fondo del cuadro, el aro de la foto y la placa del apellido.
// La clave es la de MapaFut (la dirección del club). Un club que no está acá se arma con sus dos colores.

const bastones = (a, b) => `repeating-linear-gradient(90deg, ${a} 0 30px, ${b} 30px 60px)`;

// El aro de la foto: 9 bastones verticales, el del centro del color `a`.
function aroBastones(a, b) {
    const n = 9;
    const partes = [];
    for (let i = 0; i < n; i++) {
        const color = i % 2 ? b : a;
        partes.push(`${color} ${((i * 100) / n).toFixed(2)}% ${(((i + 1) * 100) / n).toFixed(2)}%`);
    }
    return `linear-gradient(90deg, ${partes.join(', ')})`;
}

const ESTILOS = {
    'celeste-y-blanca': {
        corto: 'RACING', acento: '#5bc0f8', brillo: '#5bc0f840',
        fondo: bastones('#ffffff', '#5bc0f8'),
        aro: aroBastones('#ffffff', '#5bc0f8'), aroInt: '#0a0f0c',
        placa: '#5bc0f8', placaTxt: '#0a0f0c', placaSombra: '#ffffff'
    },
    'azul-y-oro': {
        corto: 'BOCA', acento: '#f5c400', brillo: '#f5c40040',
        fondo: 'linear-gradient(180deg, #003399 0 38%, #f5c400 38% 62%, #003399 62% 100%)',
        aro: 'linear-gradient(180deg, #003399 0 36%, #f5c400 36% 64%, #003399 64% 100%)', aroInt: '#0a0f0c',
        placa: '#f5c400', placaTxt: '#003399', placaSombra: '#003399'
    },
    'banda-roja': {
        corto: 'RIVER', acento: '#ff4057', brillo: '#e1001a40',
        fondo: 'linear-gradient(to bottom right, #ffffff 0 43%, #e1001a 43% 57%, #ffffff 57% 100%)',
        aro: 'linear-gradient(to bottom right, #ffffff 0 38%, #e1001a 38% 62%, #ffffff 62% 100%)', aroInt: '#0a0f0c',
        placa: '#ffffff', placaTxt: '#e1001a', placaSombra: '#e1001a'
    },
    'el-ciclon': {
        corto: 'SAN LORENZO', acento: '#7f9cff', brillo: '#d4002a40',
        fondo: bastones('#1d3a8a', '#d4002a'),
        aro: aroBastones('#1d3a8a', '#d4002a'), aroInt: '#0a0f0c',
        placa: '#1d3a8a', placaTxt: '#ffffff', placaSombra: '#d4002a'
    },
    'el-rojo': {
        corto: 'INDEPENDIENTE', acento: '#ff4d5e', brillo: '#c8102e50',
        fondo: 'linear-gradient(#c8102e, #c8102e)',
        aro: '#c8102e', aroInt: '#ffffff',
        placa: '#c8102e', placaTxt: '#ffffff', placaSombra: '#ffffff'
    },
    'el-canalla': {
        corto: 'CENTRAL', acento: '#ffd100', brillo: '#ffd10040',
        fondo: bastones('#003d7d', '#ffd100'),
        aro: aroBastones('#003d7d', '#ffd100'), aroInt: '#0a0f0c',
        placa: '#ffd100', placaTxt: '#003d7d', placaSombra: '#003d7d'
    },
    // Real Madrid y Barcelona (21/12/2026), para «¿De quién es esta carrera?».
    'el-merengue': {
        corto: 'REAL MADRID', acento: '#febe10', brillo: '#febe1040',
        fondo: 'linear-gradient(180deg, #ffffff 0 44%, #febe10 44% 56%, #ffffff 56% 100%)',
        aro: 'linear-gradient(180deg, #ffffff 0 40%, #febe10 40% 60%, #ffffff 60% 100%)', aroInt: '#00529f',
        placa: '#ffffff', placaTxt: '#00529f', placaSombra: '#febe10'
    },
    'el-cule': {
        corto: 'BARCELONA', acento: '#edbb00', brillo: '#a5004440',
        fondo: bastones('#a50044', '#004d98'),
        aro: aroBastones('#a50044', '#004d98'), aroInt: '#edbb00',
        placa: '#004d98', placaTxt: '#ffffff', placaSombra: '#a50044'
    },
    seleccion: {
        corto: 'SELECCIÓN', acento: '#75aadb', brillo: '#75aadb40',
        fondo: bastones('#75aadb', '#ffffff'),
        aro: aroBastones('#75aadb', '#ffffff'), aroInt: '#0a0f0c',
        placa: '#75aadb', placaTxt: '#0a0f0c', placaSombra: '#ffffff'
    }
};

export function estiloDe(slug, club) {
    if (ESTILOS[slug]) return ESTILOS[slug];
    const a = club.colores.principal;
    const b = club.colores.secundario;
    return {
        corto: club.nombre, acento: club.colores.letra, brillo: `${a}40`,
        fondo: `linear-gradient(${a}, ${a})`,
        aro: a, aroInt: b,
        placa: a, placaTxt: '#ffffff', placaSombra: b
    };
}

// El marco del juego «¿De quién es esta carrera?», con los colores del club en los cuatro lados.
// `tiras`: franjas que van por los costados (arriba y abajo, verticales). `marco`: una sola imagen de fondo
// que se ve en el borde (Boca: azul con la franja dorada; River: blanco con la banda roja en diagonal).
const franjas = (a, b, grados) => `repeating-linear-gradient(${grados}deg, ${a} 0 39px, ${b} 39px 78px)`;
const MARCOS = {
    'celeste-y-blanca': { tiras: true, lado: franjas('#5bc0f8', '#ffffff', 180), borde: franjas('#5bc0f8', '#ffffff', 90), marco: 'none' },
    'azul-y-oro': { tiras: false, marco: 'linear-gradient(180deg, #003399 0 31%, #f5c400 31% 69%, #003399 69% 100%)' },
    'banda-roja': { tiras: false, marco: 'linear-gradient(to bottom right, #ffffff 0 42%, #e1001a 42% 58%, #ffffff 58% 100%)' },
    'el-ciclon': { tiras: true, lado: franjas('#1d3a8a', '#d4002a', 180), borde: franjas('#1d3a8a', '#d4002a', 90), marco: 'none' },
    'el-rojo': { tiras: false, marco: 'linear-gradient(#c8102e, #c8102e)' },
    'el-canalla': { tiras: true, lado: franjas('#003d7d', '#ffd100', 180), borde: franjas('#003d7d', '#ffd100', 90), marco: 'none' },
    'el-merengue': { tiras: false, marco: 'linear-gradient(180deg, #ffffff 0 40%, #febe10 40% 60%, #ffffff 60% 100%)' },
    'el-cule': { tiras: true, lado: franjas('#a50044', '#004d98', 180), borde: franjas('#a50044', '#004d98', 90), marco: 'none' }
};
export function marcoDe(slug, estilo) {
    return MARCOS[slug] ?? { tiras: false, marco: `linear-gradient(${estilo.placa}, ${estilo.placa})` };
}
