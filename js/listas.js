// Las listas de «El top», por club. Cada lista: los nombres en orden, con su puesto (los empatados comparten
// puesto) y su número. Se juega con los primeros 5, 7 o 10; si hay empate en el último lugar, entran todos.
//
// Cómo se armó cada lista, para poder revisarla:
// - Central, goleadores desde 2020 (partidos oficiales, hasta la semifinal con Boca del 6/12/2026):
//   la lista «Últimos años» de MapaFut (documento «PAGINA ROSARIO CENTRAL» de PF, de julio de 2019 al 22/11/2026),
//   menos los 3 goles de Lucas Gamba en el segundo semestre de 2019 (Racing, River y Aldosivi: los 3 que hizo en
//   la Superliga 2019-20) y más los goles de los playoffs que vinieron después: Sández y Ávila a Barracas
//   (29/11) y Di María y Pizarro a Boca (6/12). Ruben volvió en enero de 2020 y Vecchio en agosto de 2020:
//   no tienen goles en 2019. Si cambia algo, se corrige acá y se vuelve a correr preparar-imagenes.py.
// - Las demás salen de MapaFut (PF, 21/12/2026): goleadores, más partidos y DT de cada club, por época, en
//   js/tops-mapafut.js, que arma scripts/importar-tops.mjs. Van después de las hechas a mano. Para actualizarlas, se
//   vuelve a correr ese script con el MapaFut al día.

import { TOPS_MAPAFUT } from './tops-mapafut.js';

const bastones = (a, b) => `repeating-linear-gradient(90deg, ${a} 0 39px, ${b} 39px 78px)`;

// Cómo se viste cada club en el top: el fondo del cuadro, la barra de los que dijo, la placa y la tira de la época.
const CLUBES_TOP = {
    'celeste-y-blanca': {
        nombre: 'Racing', corto: 'RACING', escudo: 'img/inicio/celeste-y-blanca.webp', franjas: ['#5bc0f8', '#ffffff', '#5bc0f8'],
        colores: { fondo: bastones('#5bc0f8', '#ffffff'), acento: '#5bc0f8', barra: '#2a86c4', sombra: '#5bc0f8', tira: '#5bc0f8', tiraTxt: '#0b0b0b', sombraTira: '#ffffff' }
    },
    'azul-y-oro': {
        nombre: 'Boca', corto: 'BOCA', escudo: 'img/inicio/azul-y-oro.webp', franjas: ['#003399', '#f5c400', '#003399'],
        colores: { fondo: 'linear-gradient(180deg, #003399 0 38%, #f5c400 38% 62%, #003399 62% 100%)', acento: '#f5c400', barra: '#003399', sombra: '#f5c400', tira: '#f5c400', tiraTxt: '#003399', sombraTira: '#003399' }
    },
    'banda-roja': {
        nombre: 'River', corto: 'RIVER', escudo: 'img/inicio/banda-roja.webp', franjas: ['#ffffff', '#e1001a', '#ffffff'],
        colores: { fondo: 'linear-gradient(to bottom right, #ffffff 0 43%, #e1001a 43% 57%, #ffffff 57% 100%)', acento: '#ff4057', barra: '#e1001a', sombra: '#e1001a', tira: '#e1001a', tiraTxt: '#ffffff', sombraTira: '#0b0b0b' }
    },
    'el-ciclon': {
        nombre: 'San Lorenzo', corto: 'SAN LORENZO', escudo: 'img/inicio/el-ciclon.webp', franjas: ['#1f4fc4', '#c4142f'],
        colores: { fondo: bastones('#1d3a8a', '#d4002a'), acento: '#ff5a6e', barra: '#1d3a8a', sombra: '#d4002a', tira: '#d4002a', tiraTxt: '#ffffff', sombraTira: '#1d3a8a' }
    },
    'el-rojo': {
        nombre: 'Independiente', corto: 'INDEPENDIENTE', escudo: 'img/inicio/el-rojo.webp', franjas: ['#c8102e'],
        colores: { fondo: 'linear-gradient(#c8102e, #c8102e)', acento: '#ff4d5e', barra: '#c8102e', sombra: '#ffffff', tira: '#ffffff', tiraTxt: '#c8102e', sombraTira: '#0b0b0b' }
    },
    seleccion: {
        nombre: 'Selección', corto: 'SELECCIÓN', escudo: 'img/inicio/seleccion.webp', franjas: ['#75aadb', '#ffffff', '#75aadb'],
        colores: { fondo: bastones('#75aadb', '#ffffff'), acento: '#75aadb', barra: '#3f7fbf', sombra: '#75aadb', tira: '#75aadb', tiraTxt: '#0b0b0b', sombraTira: '#ffffff' }
    },
    'el-merengue': {
        nombre: 'Real Madrid', corto: 'REAL MADRID', escudo: 'img/inicio/el-merengue.webp', franjas: ['#ffffff', '#febe10', '#ffffff'],
        colores: { fondo: 'linear-gradient(180deg, #ffffff 0 44%, #febe10 44% 56%, #ffffff 56% 100%)', acento: '#febe10', barra: '#00529f', sombra: '#febe10', tira: '#febe10', tiraTxt: '#0b0b0b', sombraTira: '#00529f' }
    },
    'el-cule': {
        nombre: 'Barcelona', corto: 'BARCELONA', escudo: 'img/inicio/el-cule.webp', franjas: ['#a50044', '#004d98'],
        colores: { fondo: bastones('#a50044', '#004d98'), acento: '#edbb00', barra: '#004d98', sombra: '#a50044', tira: '#edbb00', tiraTxt: '#0b0b0b', sombraTira: '#a50044' }
    }
};

const LISTAS_A_MANO = {
    'el-canalla': {
        nombre: 'Rosario Central',
        corto: 'CENTRAL',
        escudo: 'img/escudos/rosario-central.webp',
        franjas: ['#003d7d', '#ffd100'],
        colores: {
            fondo: bastones('#003d7d', '#ffd100'),
            acento: '#ffd100',
            barra: '#003d7d',
            sombra: '#ffd100',
            tira: '#ffd100',
            tiraTxt: '#003d7d',
            sombraTira: '#003d7d'
        },
        listas: [
            {
                id: 'goles-desde-2020',
                titulo: 'Goleadores desde 2020',
                fechas: 'enero 2020 – 6 de diciembre de 2026 · partidos oficiales',
                cabecera: 'GOLEADORES',
                corta: 'DESDE 2020',
                unidad: 'goles',
                items: [
                    { puesto: 1, nombre: 'Marco Ruben', corto: 'RUBEN', valor: 32 },
                    { puesto: 2, nombre: 'Alejo Véliz', corto: 'VÉLIZ', valor: 30 },
                    { puesto: 3, nombre: 'Jáminton Campaz', corto: 'CAMPAZ', valor: 24 },
                    { puesto: 4, nombre: 'Ángel Di María', corto: 'DI MARÍA', valor: 23 },
                    { puesto: 5, nombre: 'Ignacio Malcorra', corto: 'MALCORRA', valor: 22 },
                    { puesto: 6, nombre: 'Emiliano Vecchio', corto: 'VECCHIO', valor: 14 },
                    { puesto: 7, nombre: 'Luca Martínez Dupuy', corto: 'MARTÍNEZ DUPUY', valor: 13 },
                    { puesto: 8, nombre: 'Enzo Copetti', corto: 'COPETTI', valor: 12 },
                    { puesto: 9, nombre: 'Lucas Gamba', corto: 'GAMBA', valor: 11 },
                    { puesto: 9, nombre: 'Gastón Ávila', corto: 'ÁVILA', valor: 11 }
                ]
            }
        ]
    }
};

// Todas: las hechas a mano primero y después las de MapaFut, en el orden de los clubes del inicio.
const ORDEN = ['celeste-y-blanca', 'azul-y-oro', 'banda-roja', 'el-ciclon', 'el-rojo', 'seleccion', 'el-canalla', 'el-merengue', 'el-cule'];
export const LISTAS = Object.fromEntries(
    ORDEN.map((slug) => {
        const base = LISTAS_A_MANO[slug] ?? CLUBES_TOP[slug];
        const listas = [...(LISTAS_A_MANO[slug]?.listas ?? []), ...(TOPS_MAPAFUT[slug] ?? [])];
        return [slug, { ...base, listas }];
    }).filter(([, c]) => c && c.listas.length)
);

// «Los últimos 7 campeones»: los campeones de los torneos de Primera que se jugaron (Apertura, Clausura, Liga
// Profesional y Copa de la Liga; no cuenta el campeón por tabla anual), del más nuevo al más viejo. Cada campeón
// nuevo entra primero y sale el último. El 13/12/2026 entró River, campeón del Clausura 2026, y salió River, Liga 2023.
// Las rondas ya guardadas traen su propia lista: no cambian.
export const CAMPEONES = {
    titulo: 'Los últimos 7 campeones',
    fechas: 'De la Copa de la Liga 2023 al Clausura 2026 · torneos jugados, sin la tabla anual',
    items: [
        { torneo: 'CLAUSURA', anio: 2026, club: 'River', corto: 'RIVER', escudo: 'img/escudos/river-plate.webp', color: '#e1001a' },
        { torneo: 'APERTURA', anio: 2026, club: 'Belgrano', corto: 'BELGRANO', escudo: 'img/escudos/belgrano.webp', color: '#3fa9f5' },
        { torneo: 'CLAUSURA', anio: 2025, club: 'Estudiantes', corto: 'ESTUDIANTES', escudo: 'img/escudos/estudiantes-lp.webp', color: '#e1001a' },
        { torneo: 'APERTURA', anio: 2025, club: 'Platense', corto: 'PLATENSE', escudo: 'img/escudos/platense.webp', color: '#5a4630' },
        { torneo: 'LIGA', anio: 2024, club: 'Vélez', corto: 'VÉLEZ', escudo: 'img/escudos/velez-sarsfield.webp', color: '#1d4ea3' },
        { torneo: 'COPA DE LA LIGA', anio: 2024, club: 'Estudiantes', corto: 'ESTUDIANTES', escudo: 'img/escudos/estudiantes-lp.webp', color: '#e1001a' },
        { torneo: 'COPA DE LA LIGA', anio: 2023, club: 'Rosario Central', corto: 'CENTRAL', escudo: 'img/escudos/rosario-central.webp', color: '#003d7d' }
    ]
};

