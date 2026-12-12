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
// - Central, más títulos (las dos listas): armadas como si Central saliera campeón del Clausura 2026 (la final es el
//   12/12/2026); el video solo se graba si sale campeón. Cuentan los 14 títulos oficiales que cuenta el club:
//   5 de la era amateur (Copa de Competencia La Nación 1913, Copa Ibarguren 1915, Copa de Honor 1916, Copa de
//   Competencia Jockey Club 1916 y Copa de Competencia 1920) y 9 del profesionalismo (Nacional 1971, 1973 y 1980,
//   Primera 1986/87, Copa Conmebol 1995, Copa Argentina 2018, Copa de la Liga 2023, Liga 2025 y Supercopa
//   Internacional 2026), más el Clausura 2026. No cuentan los torneos rosarinos ni los ascensos (Palma tiene 3, no 4).
//   Un título cuenta si el jugador integró el plantel campeón, como cuentan el club y la prensa (Werner no jugó en
//   la Copa de la Liga 2023 pero es campeón; en la Supercopa cuenta el banco: Komar, Ruben y Ledesma). Con los mismos
//   títulos, desempata quien jugó más partidos oficiales en Central (`partidos`). Fuentes: fichas del blog
//   «Futbolistas de Rosario Central» y de Wikipedia para la era amateur; La Capital para los actuales (Mallo 104
//   y Komar 100 a diciembre de 2025, Campaz 115, Lovera 135, Ibarra 109 en octubre de 2026, Palma 390). Los partidos
//   de 2026 de Sández, Mallo, Komar, Werner, Ruben, Campaz y Ledesma son estimados: los puestos con números cercanos
//   (Sández y Mallo; Ledesma e Ibarra; Rota, Mallo y Komar) pueden cambiar de orden, pero no de lista.
//   La lista de profesionalismo trae a todos los de 3 títulos (Liga 2025, Supercopa y Clausura), para poder elegir
//   a mano entre los empatados en «Elegir jugadores»: de Coronel para abajo, los partidos son aproximados (Di María:
//   83 en Primera a agosto de 2026, según El Gráfico). Alan Rodríguez, Elías Verón y Juan Giménez podrían tener 3
//   y no están: falta confirmar si integraron el plantel de 2025.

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
            },
            {
                id: 'titulos-profesionalismo',
                titulo: 'Más títulos · profesionalismo',
                fechas: 'Con Central campeón del Clausura 2026 · de 1931 a hoy · a igual títulos, más partidos',
                cabecera: 'MÁS TÍTULOS',
                corta: 'PROFESIONALISMO',
                unidad: 'títulos',
                items: [
                    { puesto: 1, nombre: 'Agustín Sández', corto: 'SÁNDEZ', valor: 4, partidos: 125 },
                    { puesto: 2, nombre: 'Facundo Mallo', corto: 'MALLO', valor: 4, partidos: 119 },
                    { puesto: 3, nombre: 'Juan Cruz Komar', corto: 'KOMAR', valor: 4, partidos: 105 },
                    { puesto: 4, nombre: 'Axel Werner', corto: 'WERNER', valor: 4, partidos: 20 },
                    { puesto: 5, nombre: 'Omar Palma', corto: 'PALMA', valor: 3, partidos: 390 },
                    { puesto: 6, nombre: 'Marco Ruben', corto: 'RUBEN', valor: 3, partidos: 290 },
                    { puesto: 7, nombre: 'Jáminton Campaz', corto: 'CAMPAZ', valor: 3, partidos: 145 },
                    { puesto: 8, nombre: 'Maximiliano Lovera', corto: 'LOVERA', valor: 3, partidos: 135 },
                    { puesto: 9, nombre: 'Jeremías Ledesma', corto: 'LEDESMA', valor: 3, partidos: 118 },
                    { puesto: 10, nombre: 'Franco Ibarra', corto: 'IBARRA', valor: 3, partidos: 117 },
                    { puesto: 11, nombre: 'Emanuel Coronel', corto: 'CORONEL', valor: 3, partidos: 106 },
                    { puesto: 12, nombre: 'Ángel Di María', corto: 'DI MARÍA', valor: 3, partidos: 93 },
                    { puesto: 13, nombre: 'Federico Navarro', corto: 'NAVARRO', valor: 3, partidos: 90 },
                    { puesto: 14, nombre: 'Enzo Copetti', corto: 'COPETTI', valor: 3, partidos: 85 },
                    { puesto: 15, nombre: 'Gaspar Duarte', corto: 'DUARTE', valor: 3, partidos: 60 },
                    { puesto: 16, nombre: 'Ignacio Ovando', corto: 'OVANDO', valor: 3, partidos: 55 },
                    { puesto: 17, nombre: 'Giovanni Cantizano', corto: 'CANTIZANO', valor: 3, partidos: 50 },
                    { puesto: 18, nombre: 'Santiago Segovia', corto: 'SEGOVIA', valor: 3, partidos: 35 }
                ]
            },
            {
                id: 'titulos-historia',
                titulo: 'Más títulos · toda la historia',
                fechas: 'Con Central campeón del Clausura 2026 · amateur y profesional · a igual títulos, más partidos',
                cabecera: 'MÁS TÍTULOS',
                corta: 'TODA LA HISTORIA',
                unidad: 'títulos',
                items: [
                    { puesto: 1, nombre: 'Harry Hayes', corto: 'H. HAYES', valor: 5, partidos: 215 },
                    { puesto: 2, nombre: 'Ennis Hayes', corto: 'E. HAYES', valor: 5, partidos: 184 },
                    { puesto: 3, nombre: 'Antonio Blanco', corto: 'A. BLANCO', valor: 5, partidos: 136 },
                    { puesto: 4, nombre: 'Zenón Díaz', corto: 'ZENÓN DÍAZ', valor: 4, partidos: 175 },
                    { puesto: 5, nombre: 'Jacinto Perazzo', corto: 'PERAZZO', valor: 4, partidos: 154 },
                    { puesto: 6, nombre: 'Agustín Sández', corto: 'SÁNDEZ', valor: 4, partidos: 125 },
                    { puesto: 7, nombre: 'Facundo Mallo', corto: 'MALLO', valor: 4, partidos: 119 },
                    { puesto: 8, nombre: 'Ignacio Rota', corto: 'ROTA', valor: 4, partidos: 111 },
                    { puesto: 9, nombre: 'Juan Cruz Komar', corto: 'KOMAR', valor: 4, partidos: 105 },
                    { puesto: 10, nombre: 'Federico Flynn', corto: 'FLYNN', valor: 4, partidos: 42 },
                    { puesto: 11, nombre: 'Axel Werner', corto: 'WERNER', valor: 4, partidos: 20 }
                ]
            }
        ]
    }
};

// «Los últimos 7 campeones»: los campeones de los torneos de Primera que se jugaron (Apertura, Clausura, Liga
// Profesional y Copa de la Liga; no cuenta el campeón por tabla anual), del más nuevo al más viejo, hasta el
// Apertura 2026. El Clausura 2026 se define el 12/12/2026: cuando haya campeón, entra primero y sale el último.
export const CAMPEONES = {
    titulo: 'Los últimos 7 campeones',
    fechas: 'De la Liga 2023 al Apertura 2026 · torneos jugados, sin la tabla anual',
    items: [
        { torneo: 'APERTURA', anio: 2026, club: 'Belgrano', corto: 'BELGRANO', escudo: 'img/escudos/belgrano.webp', color: '#3fa9f5' },
        { torneo: 'CLAUSURA', anio: 2025, club: 'Estudiantes', corto: 'ESTUDIANTES', escudo: 'img/escudos/estudiantes-lp.webp', color: '#e1001a' },
        { torneo: 'APERTURA', anio: 2025, club: 'Platense', corto: 'PLATENSE', escudo: 'img/escudos/platense.webp', color: '#5a4630' },
        { torneo: 'LIGA', anio: 2024, club: 'Vélez', corto: 'VÉLEZ', escudo: 'img/escudos/velez-sarsfield.webp', color: '#1d4ea3' },
        { torneo: 'COPA DE LA LIGA', anio: 2024, club: 'Estudiantes', corto: 'ESTUDIANTES', escudo: 'img/escudos/estudiantes-lp.webp', color: '#e1001a' },
        { torneo: 'COPA DE LA LIGA', anio: 2023, club: 'Rosario Central', corto: 'CENTRAL', escudo: 'img/escudos/rosario-central.webp', color: '#003d7d' },
        { torneo: 'LIGA', anio: 2023, club: 'River', corto: 'RIVER', escudo: 'img/escudos/river-plate.webp', color: '#e1001a' }
    ]
};

