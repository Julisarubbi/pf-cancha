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

const bastones = (a, b) => `repeating-linear-gradient(90deg, ${a} 0 39px, ${b} 39px 78px)`;

export const LISTAS = {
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

