// Las portadas del menú (PF, 21/12/2026: «estando en el menú no se ve bien cuál es cuál» y «hay mucho texto»): una
// miniatura de cada juego, dibujada con el código del mismo juego, así se reconoce por lo que ve el hincha. Las rondas
// de muestra usan las caras de MapaFut (img/<club>/), los escudos de PF (escudos-pf/) y las banderas (banderas/): nada
// bajado de internet. Las gráficas en círculo se arman acá con esas caras y el color del club. Sale
// img/portadas/<portada>.webp, de 720 × 360, que el inicio muestra arriba de cada tarjeta.
//
//   python3 -m http.server 8770   (desde la raíz del repo)
//   node scripts/armar-portadas.mjs [puerto] [--enteros]
//
// Con --enteros guarda además cada cuadro entero en /tmp/portadas-enteros/, para elegir el momento y el recorte.
// Hace falta Playwright con Chromium (PLAYWRIGHT=ruta/a/playwright/index.mjs si no está instalado como «playwright»).

import fs from 'node:fs';
import path from 'node:path';

const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright');
const puerto = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a)) ?? 8770);
const enteros = process.argv.includes('--enteros');
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const salida = path.join(repo, 'img', 'portadas');
fs.mkdirSync(salida, { recursive: true });
if (enteros) fs.mkdirSync('/tmp/portadas-enteros', { recursive: true });

const navegador = await chromium.launch();
const pagina = await (await navegador.newContext({ serviceWorkers: 'block' })).newPage();
const errores = [];
pagina.on('pageerror', (e) => errores.push(String(e)));
const base = `http://localhost:${puerto}/index.html`;
await pagina.goto(`${base}#/nada`);

// Cada portada: [nombre, función que arma { r, t, caja, fondo }]. Se corre en la página.
const listas = await pagina.evaluate(async () => {
    await Promise.all([document.fonts.load('40px Anton'), document.fonts.load('800 20px "Plus Jakarta Sans"')]);
    const { juegoDe } = await import('/js/juegos-ronda.js');
    const { PLANTELES } = await import('/js/planteles.js');
    const cargar = (src) => new Promise((ok) => {
        const im = new Image();
        im.onload = () => ok(im);
        im.onerror = () => ok(null);
        im.src = src;
    });
    const escudo = (carpeta, nombre) => encodeURI(`escudos-pf/${carpeta}/${nombre}.webp`);
    const bandera = (pais) => encodeURI(`banderas/${pais}.webp`);
    // Un jugador de MapaFut, por su apellido como está en MapaFut.
    const jugador = (club, apellido) => {
        const j = PLANTELES[club].jugadores.find((x) => x.apellido === apellido);
        if (!j) throw new Error(`No está ${apellido} en ${club}`);
        return j;
    };
    // Una gráfica como las del taller: la cara en el círculo con un aro de color, sin fondo (600 × 600).
    async function grafica(club, apellido, aro) {
        const im = await cargar(jugador(club, apellido).foto);
        const cv = document.createElement('canvas');
        cv.width = cv.height = 600;
        const c = cv.getContext('2d');
        c.beginPath();
        c.arc(300, 300, 300, 0, Math.PI * 2);
        c.fillStyle = aro;
        c.fill();
        c.save();
        c.beginPath();
        c.arc(300, 300, 279, 0, Math.PI * 2);
        c.clip();
        if (im) c.drawImage(im, 21, 21, 558, 558);
        c.restore();
        return cv.toDataURL('image/png');
    }
    const cara = (club, apellido) => jugador(club, apellido).foto;
    const marcas = (n, desde, paso, extra) => Array.from({ length: n }, (_, k) => ({ toque: desde + k * paso + 0.8, momento: desde + k * paso, movido: false, ...extra(k) }));
    const ronda = (juego, extra) => ({ juego, id: `portada-${juego}`, fecha: 0, nombre: '', pista: null, eventos: [], video: false, aciertos: [], ...extra });
    const RIVER = escudo('Argentina', 'RIVER'), BOCA = escudo('Argentina', 'BOCA JUNIORS'), RACING = escudo('Argentina', 'RACING CLUB');
    const AR = '#75AADB';
    const sel = (a) => grafica('seleccion', a, AR);

    const portadas = {};
    // Los últimos 7 campeones.
    portadas.campeones = async () => {
        const { CAMPEONES } = await import('/js/listas.js');
        const items = CAMPEONES.items.map(({ torneo, anio, club, corto, escudo, color }) => ({ torneo, anio, club, corto, escudo, color }));
        return { r: ronda('campeones', { seg: 0, items, aciertos: marcas(4, 0.8, 0.7, (k) => ({ i: k })), fin: 30 }), t: 4.5 };
    };
    // Grande, Mediano, Chico.
    const clubesAr = ['RIVER', 'BOCA JUNIORS', 'RACING CLUB', 'INDEPENDIENTE', 'SAN LORENZO', 'ESTUDIANTES (LP)'];
    portadas['grande-mediano-chico'] = async () => ({
        r: ronda('categorias', { tipo: 'clubes', pais: 'Argentina', items: clubesAr.map((n, k) => ({ id: `e${k}`, nombre: n, src: escudo('Argentina', n) })), presentacion: [], desde: null, escala: 1, posY: 0, origen: 'cancha', aciertos: marcas(6, 2, 1.5, (k) => ({ i: k, cat: [0, 1, 2, 0, 1, 2][k] })), fin: 12 }),
        t: 11.5
    });
    // Leyenda, Ídolo, Crack.
    const caras6 = ['E. MARTÍNEZ', 'ENZO FERNÁNDEZ', 'MAC ALLISTER', 'ÁLVAREZ', 'DE PAUL', 'LAUTARO MARTÍNEZ'];
    portadas['leyenda-idolo-crack'] = async () => ({
        r: ronda('categorias', { tipo: 'jugadores', pais: '', items: await Promise.all(caras6.map(async (a, k) => ({ id: `e${k}`, nombre: a, src: await sel(a) }))), presentacion: [], desde: null, escala: 1, posY: 0, origen: 'cancha', aciertos: marcas(6, 2, 1.5, (k) => ({ i: k, cat: [0, 1, 2, 1, 2, 0][k] })), fin: 12 }),
        t: 11.5
    });
    // Grilla: ¿te hubiese gustado?
    const river = ['MONTIEL', 'ACUÑA', 'PORTILLO', 'MORENO', 'GALVÁN', 'DRIUSSI', 'BORRÉ', 'L. BELTRÁN', 'COLIDIO'].filter((a) => PLANTELES['banda-roja'].jugadores.some((j) => j.apellido === a));
    portadas.grilla = async () => ({
        r: ronda('grilla', { tipo: 'grilla', pais: '', titulo: '', botones: 'sino', items: await Promise.all(river.slice(0, 6).map(async (a, k) => {
            const src = await grafica('banda-roja', a, '#E1001A');
            return { id: `e${k}`, nombre: a, src, src2: src }; // la del SÍ, la misma gráfica
        })), presentacion: [], desde: null, escala: 1, posY: 0, origen: 'cancha', aciertos: marcas(6, 2, 1.5, (k) => ({ i: k, cat: [0, 1, 0, 0, 1, 0][k] })), fin: 12 }),
        t: 11.5
    });
    // Grilla: el mejor, por país (la bandera; si nombra a uno, su gráfica o su nombre).
    portadas['grilla-pais'] = async () => ({
        r: ronda('grilla', { tipo: 'grilla', pais: '', titulo: '', botones: 'respondio', estilo: 'pais',
            items: [['Argentina', 'Álvarez', await sel('ÁLVAREZ')], ['Brasil', 'Neymar'], ['Uruguay', 'Suárez'], ['Francia', 'Mbappé'], ['España', 'Pedri'], ['Colombia', 'Díaz']].map(([pais, nombre, src2], k) => ({ id: `e${k}`, nombre, src: bandera(pais), ...(src2 ? { src2 } : {}) })),
            presentacion: [], desde: null, escala: 1, posY: 0, origen: 'cancha', aciertos: marcas(6, 2, 1.5, (k) => ({ i: k, cat: [0, 0, 1, 0, 1, 0][k] })), fin: 12 }),
        t: 11.5
    });
    // Grilla: el mejor, por equipo (el escudo; si nombra a uno, su gráfica).
    portadas['grilla-equipo'] = async () => ({
        r: ronda('grilla', { tipo: 'grilla', pais: '', titulo: '', botones: 'respondio', estilo: 'equipo',
            items: [['RIVER', 'banda-roja', 'MONTIEL', '#E1001A'], ['BOCA JUNIORS', 'azul-y-oro', 'PAREDES', '#103F8F'], ['RACING CLUB', 'celeste-y-blanca', 'ZARACHO', '#5BC0F8'], ['INDEPENDIENTE', 'el-rojo', 'REY', '#C8102E'], ['SAN LORENZO', 'el-ciclon', 'CERUTTI', '#1F4FC4'], ['ESTUDIANTES (LP)', null]].map(([n, club, a, col], k) => ({ id: `e${k}`, nombre: a ?? 'NO SABE', src: escudo('Argentina', n), club, a, col })),
            presentacion: [], desde: null, escala: 1, posY: 0, origen: 'cancha', aciertos: marcas(6, 2, 1.5, (k) => ({ i: k, cat: [0, 0, 0, 1, 0, 1][k] })), fin: 12 }),
        t: 11.5,
        antes: async (r) => {
            for (const it of r.items) {
                if (it.club) it.src2 = await grafica(it.club, it.a, it.col);
                delete it.club;
                delete it.a;
                delete it.col;
            }
        }
    });
    // Más grande o más chico.
    portadas['mas-grande-o-mas-chico'] = async () => ({
        r: ronda('escala', { tipo: 'clubes', pais: 'Argentina', propio: { nombre: 'Racing', src: RACING }, items: ['RIVER', 'BOCA JUNIORS', 'INDEPENDIENTE', 'SAN LORENZO', 'HURACÁN', 'VÉLEZ'].map((n, k) => ({ id: `e${k}`, nombre: n, src: escudo('Argentina', n) })), presentacion: [], desde: null, escala: 1, posY: 0, origen: 'cancha', aciertos: marcas(4, 2, 1.5, (k) => ({ i: k, cat: [2, 0, 0, 1][k] })), fin: 12 }),
        t: 7.2
    });
    // Mejor o peor.
    portadas['mejor-o-peor'] = async () => ({
        r: ronda('escala', { tipo: 'clubes', pais: '', propio: { nombre: 'Álvarez', src: await sel('ÁLVAREZ') }, tonos: { barra: '#111111', circulo: '#FFFFFF' }, estilo: 'mejor', items: await Promise.all(['LAUTARO MARTÍNEZ', 'ENZO FERNÁNDEZ', 'MAC ALLISTER', 'DE PAUL', 'E. MARTÍNEZ', 'PAREDES'].map(async (a, k) => ({ id: `e${k}`, nombre: a, src: await sel(a) }))), presentacion: [], desde: null, escala: 1, posY: 0, origen: 'cancha', aciertos: marcas(4, 2, 1.5, (k) => ({ i: k, cat: [0, 2, 0, 1][k] })), fin: 12 }),
        t: 7.2
    });
    // Pirámide: los escalones son los del juego (sin foto); el jugador, una gráfica.
    portadas.piramide = async () => {
        const { fotoConNombre } = await import('/js/foto-nombre.js');
        const items = await Promise.all(['100', '50', '10'].map(async (nombre, k) => ({ id: `e${k}`, nombre, src: await fotoConNombre(nombre), sinFoto: true })));
        return { r: ronda('piramide', { tipo: 'clubes', pais: '', propio: { nombre: 'Álvarez', src: await sel('ÁLVAREZ') }, estilo: 'piramide', items, presentacion: [], desde: null, escala: 1, posY: 0, origen: 'cancha', aciertos: marcas(3, 2, 1.5, (k) => ({ i: k, cat: [0, 0, 1][k] })), fin: 8 }), t: 6.6 };
    };
    // Los de las ediciones: dos carreras de verdad.
    const carreraJulian = { id: 'j1', nombre: 'Julián Álvarez', placa: 'JULIÁN ÁLVAREZ', esc: [{ club: 'River', anios: '2018-22', src: RIVER }, { club: 'Manchester City', anios: '2022-24', src: escudo('Inglaterra', 'MANCHESTER CITY') }, { club: 'Atlético de Madrid', anios: '2024-', src: escudo('España', 'Atlético Madrid') }], foto: cara('seleccion', 'ÁLVAREZ'), falta: 1, fondo: null, opacidad: 20, encuadre: null, mover: null };
    const carreraEnzo = { id: 'j2', nombre: 'Enzo Fernández', placa: 'ENZO FERNÁNDEZ', esc: [{ club: 'River', anios: '2019-22', src: RIVER }, { club: 'Benfica', anios: '2022-23', src: escudo('Portugal', 'BENFICA') }, { club: 'Chelsea', anios: '2023-', src: escudo('Inglaterra', 'CHELSEA') }], foto: cara('seleccion', 'ENZO FERNÁNDEZ'), falta: 1, fondo: null, opacidad: 20, encuadre: null, mover: null };
    const deEdicion = (plantillas, juego, carreras, extra = {}) => {
        const r = structuredClone(plantillas.falta);
        return { ...r, juego, id: `portada-${juego}`, nombreEdicion: '', fondo: null, carreras, ...extra };
    };
    portadas['que-equipo-falta'] = async (P) => ({ r: deEdicion(P, 'falta', [carreraJulian, carreraEnzo]), t: 0.4 });
    portadas.quien = async (P) => ({ r: deEdicion(P, 'quien', [{ ...carreraJulian, falta: undefined }, carreraEnzo]), t: 0.4 });
    portadas.pase = async (P) => ({ r: deEdicion(P, 'pase', [{ ...carreraEnzo, esc: [carreraEnzo.esc[1], carreraEnzo.esc[2]], monto: '€121.000.000', anio: '2022/23' }, { ...carreraJulian, esc: [carreraJulian.esc[1], carreraJulian.esc[2]], monto: '€75.000.000', anio: '2024/25' }]), t: 1.9 });
    portadas.juntos = async (P) => ({
        r: deEdicion(P, 'juntos', [{ id: 'p1', nombre: 'Enzo Fernández', placa: 'ENZO FERNÁNDEZ', nombre2: 'Julián Álvarez', placa2: 'JULIÁN ÁLVAREZ', foto: cara('seleccion', 'ENZO FERNÁNDEZ'), foto2: cara('seleccion', 'ÁLVAREZ'), cuadro: null, cuadro2: null, esc: [{ club: 'River', anios: '', src: RIVER }], color: '#E1001A', color2: '#FFFFFF', falta: 0, fondo: null, opacidad: 20, encuadre: null, mover: null }], { tonos: { alAcertar: 'club' }, escala: 1, posY: 0 }),
        t: 2.2
    });
    // Pan y queso: River contra Boca, en el duelo de los delanteros, con el resto ya puesto.
    portadas.panyqueso = async () => {
        const M = await import('/js/panyqueso-video.js');
        const once = (club) => {
            const l = PLANTELES[club].jugadores;
            const de = (p, n) => l.filter((j) => j.puesto === p).slice(0, n);
            return [...de('ARQUERO', 1), ...de('DEFENSOR', 4), ...de('MEDIOCAMPISTA', 3), ...de('DELANTERO', 3)];
        };
        const R = once('banda-roja'), B = once('azul-y-oro');
        const r = ronda('panyqueso', { formacion: '4-3-3', presenta: 3, entra: 0, equipos: [{ nombre: 'RIVER', anio: '2025', tipo: 'escudo', img: RIVER, color: '#E30613' }, { nombre: 'BOCA', anio: '2025', tipo: 'escudo', img: BOCA, color: '#103F8F' }], duelos: R.map((j, k) => ({ a: { nombre: j.apellido, foto: j.foto }, b: { nombre: B[k].apellido, foto: B[k].foto } })), fin: Infinity });
        let t = M.inicioDuelos(r) + 1;
        r.aciertos = Array.from({ length: 9 }, (_, k) => {
            const a = { k, cat: [0, 1, 0, 0, 1, 1, 0, 1, 0][k], momento: t };
            t += 2;
            return a;
        });
        return { r, t: t + 1.2, cancha: (c, tt) => M.dibujarPanYQuesoCancha(c, tt, r, r.aciertos) };
    };
    // 11 ideal: el once de River, con la cámara en el décimo, que recién apareció (los de atrás, ya dichos).
    portadas.ideal = async () => {
        const I = await import('/js/ideal-video.js');
        const l = PLANTELES['banda-roja'].jugadores;
        const de = (p, n) => l.filter((j) => j.puesto === p).slice(0, n);
        const once = [...de('ARQUERO', 1), ...de('DEFENSOR', 4), ...de('MEDIOCAMPISTA', 3), ...de('DELANTERO', 3)];
        const r = ronda('ideal', { formacion: '4-3-3', titulo: 'MI 11 IDEAL', entra: 0, equipos: [{ nombre: 'RIVER', anio: '', tipo: 'escudo', img: RIVER, color: '#E30613' }], duelos: once.map((j) => ({ a: { nombre: j.apellido, foto: j.foto }, b: { nombre: '', foto: null } })), fin: Infinity });
        const orden = I.ordenIdeal(r);
        let t = I.ENTRA + I.ZOOM + 0.6;
        r.aciertos = orden.slice(0, 10).map((k) => {
            const a = { k, cat: 0, momento: t };
            t += 1.6;
            return a;
        });
        const T = I.tiemposIdeal(r, r.aciertos);
        return { r, t: T.at(-2).m + I.QUEDA, cancha: (c, tt) => I.dibujarIdealCancha(c, tt, r, r.aciertos) };
    };

    // Mano a mano: Di Lollo contra Otamendi, con la flecha recién caída hacia Otamendi.
    portadas.duelos = async () => {
        const M = await import('/js/duelos-video.js');
        const jugadores = [
            { id: 'a', nombre: 'DI LOLLO', foto: await grafica('azul-y-oro', 'DI LOLLO', '#003399') },
            { id: 'b', nombre: 'OTAMENDI', foto: await grafica('banda-roja', 'OTAMENDI', '#E1001A') },
            { id: 'c', nombre: 'DI CESARE', foto: await grafica('celeste-y-blanca', 'DI CESARE', '#5BC0F8') }
        ];
        const r = ronda('duelos', { jugadores, desde: 0, tandas: 0, fin: Infinity, aciertos: [{ k: 0, cat: 1, momento: 1.5 }] });
        return { r, t: 1.5 + M.SELLO + 0.1, cancha: (c, tt) => M.dibujarDuelosCancha(c, tt, r, r.aciertos) };
    };

    // ¿Quién es más grande?: seis clásicos, con los primeros ya elegidos.
    portadas.parejas = async () => {
        const M = await import('/js/parejas-video.js');
        const P = [[['Argentina', 'BOCA JUNIORS'], ['Argentina', 'RIVER']], [['Argentina', 'RACING CLUB'], ['Argentina', 'INDEPENDIENTE']], [['Italia', 'INTER'], ['Italia', 'MILAN']], [['Uruguay', 'NACIONAL'], ['Uruguay', 'PEÑAROL']], [['Chile', 'COLO COLO'], ['Chile', 'Universidad DE CHILE']], [['Argentina', 'NEWELL´S'], ['Argentina', 'ROSARIO CENTRAL']]];
        const r = ronda('parejas', { parejas: P.map(([a, b], k) => ({ id: `p${k}`, a: escudo(...a), b: escudo(...b) })), titulo: 'no', entra: 0, fin: Infinity, aciertos: [0, 1, 1].map((cat, k) => ({ k, cat, momento: 2 + k })) });
        return { r, t: 5.6, cancha: (c, tt) => M.dibujarParejasCancha(c, tt, r, r.aciertos) };
    };

    // 5, 4, 3, 2, 1: la pirámide con las dos filas de abajo completas y la de 3 por la mitad.
    portadas.cuenta = async () => {
        const filas = [
            { tipo: 'imagen', src: bandera('Argentina'), color: AR },
            { tipo: 'dibujo', aro: { colores: ['#003399', '#F5C400', '#003399'], dibujo: 'franjas' }, color: '#003399' },
            { tipo: 'dibujo', aro: { colores: ['#FFFFFF', '#E1001A'], dibujo: 'banda', sentido: 'sube' }, color: '#E1001A' },
            { tipo: 'imagen', src: bandera('Italia'), color: '#0A8F47' },
            { tipo: 'dibujo', aro: { colores: ['#E9B62B'], dibujo: 'uno' }, color: '#D9A21B' }
        ];
        const quienes = [...['E. MARTÍNEZ', 'MOLINA', 'ROMERO', 'LISANDRO MARTÍNEZ', 'MONTIEL'].map((a) => ['seleccion', a, AR]), ...['PAREDES', 'FIGAL', 'MARCHESÍN', 'BATTAGLIA'].map((a) => ['azul-y-oro', a, '#003399']), ...['OTAMENDI', 'ACUÑA'].map((a) => ['banda-roja', a, '#E1001A'])];
        const puestos = await Promise.all(quienes.map(async ([club, a, aro]) => ({ nombre: a, foto: await grafica(club, a, aro) })));
        const aciertos = quienes.map((_, k) => ({ k, cat: 0, momento: 1 + k * 0.8 }));
        return { r: ronda('cuenta', { bolas: Array.from({ length: 15 }, (_, k) => filas[k < 5 ? 0 : k < 9 ? 1 : k < 12 ? 2 : k < 14 ? 3 : 4]), puestos, cuenta: [], entra: 0, fin: Infinity, aciertos }), t: 1 + 10 * 0.8 + 0.5 };
    };

    // Calificá del 1 al 10: la grilla final, ya ordenada de mayor a menor.
    portadas.calificar = async () => {
        const M = await import('/js/calificar-video.js');
        const quienes = [['OTAMENDI', 10], ['MONTIEL', 9], ['DRIUSSI', 8], ['ACUÑA', 7], ['ALMADA', 6], ['BORRÉ', 5], ['M. QUARTA', 3], ['VERA', 2]];
        const jugadores = await Promise.all(quienes.map(async ([nombre], k) => ({ id: `j${k}`, nombre, foto: await grafica('banda-roja', nombre, '#E1001A') })));
        const r = ronda('calificar', { jugadores, desde: 0, pasan: 0, fin: Infinity, aciertos: quienes.map(([, n], k) => ({ k, cat: n - 1, momento: 1 + k * 2 })) });
        r.fin = M.finCompleto(r);
        return { r, t: r.fin + 0.5, cancha: (c, tt) => M.dibujarCalificarCancha(c, tt, r, r.aciertos) };
    };

    // Censo de hinchas: 37 de 100, con seis equipos y la cruz de «de ninguno».
    portadas.censo = async () => {
        const equipos = [['RIVER', RIVER], ['BOCA', BOCA], ['RACING', RACING], ['INDEPENDIENTE', escudo('Argentina', 'INDEPENDIENTE')], ['SAN LORENZO', escudo('Argentina', 'SAN LORENZO')], ['ESTUDIANTES', escudo('Argentina', 'ESTUDIANTES (LP)')]].map(([nombre, src]) => ({ id: nombre, nombre, src }));
        equipos.push({ id: 'ninguno', nombre: 'De ninguno', src: null, cruz: true });
        const votos = [0, 1, 2, 3, 4, 5, 6, 0, 1, 0, 1, 2, 0, 1, 3, 0, 6, 1, 0, 2, 0, 1, 4, 0, 1, 5, 0, 2, 1, 0, 3, 0, 1, 0, 2, 1, 0];
        const aciertos = votos.map((cat, k) => ({ k, cat, momento: k * 0.5 + 0.3 }));
        return { r: ronda('censo', { equipos, meta: 100, porFila: 4, max: 12, cortes: votos.map((_, k) => k * 0.5), fin: 60, aciertos }), t: 18.9 };
    };

    // Versus: 44 a 56, con el de la derecha ya ganador.
    portadas.versus = async () => {
        const jugadores = [
            { id: 'a', nombre: 'DI LOLLO', foto: await grafica('azul-y-oro', 'DI LOLLO', '#6CB4EE') },
            { id: 'b', nombre: 'OTAMENDI', foto: await grafica('banda-roja', 'OTAMENDI', '#E1001A') }
        ];
        const aciertos = Array.from({ length: 100 }, (_, k) => ({ k, cat: k % 25 < 11 ? 0 : 1, momento: 1 + k * 0.1 }));
        return { r: ronda('versus', { jugadores, titulo: '', meta: 100, fin: 60, aciertos }), t: 30 };
    };

    // Las de cada club (la página del club): cada juego con los datos de ese club, como los arma el juego.
    const { CLUBES } = await import('/js/inicio.js');
    const { CARRERAS } = await import('/js/carreras.js');
    const { TRANSFERENCIAS } = await import('/js/transferencias.js');
    const { LISTAS } = await import('/js/listas.js');
    const { estiloDe } = await import('/js/estilos.js');
    for (const { slug } of CLUBES) {
        // ¿Se va o se queda?: seis del plantel, con tres ya elegidos.
        if (PLANTELES[slug]?.jugadores?.length) portadas[`svsq-${slug}`] = async () => {
            const club = PLANTELES[slug];
            const jugadores = club.jugadores.slice(0, 6).map(({ id, nombre, apellido, foto }) => ({ id, nombre, apellido, foto }));
            const aciertos = jugadores.slice(0, 3).map((j, k) => ({ id: j.id, zona: k === 1 ? 'v' : 'q', toque: 1.5 + k * 0.75, momento: 0.7 + k * 0.75, movido: false }));
            return { r: ronda('svsq', { slug, estilo: estiloDe(slug, club), jugadores, aciertos, final: 30, fin: 30 }), t: 3.2 };
        };
        // ¿De quién es esta carrera?: las dos primeras del nivel 1.
        if (CARRERAS[slug]?.jugadores?.length) portadas[`carrera-${slug}`] = async (P) => {
            const datos = CARRERAS[slug];
            const carreras = datos.jugadores.slice(0, 2).map((j) => ({ id: j.id, nombre: j.nombre, placa: j.placa, esc: j.esc.map((e) => ({ club: e.club, anios: e.anios, src: e.src })), foto: null }));
            const { pasos, final, aciertos } = P.falta;
            return { r: ronda('carrera', { slug, seg: 0, estadio: datos.estadio, carreras, pasos, final, fin: final + 4, aciertos: structuredClone(aciertos) }), t: 0.4 };
        };
        // Adivinar la transferencia: la venta más cara, ya acertada.
        if (TRANSFERENCIAS[slug]) portadas[`transferencias-${slug}`] = async (P) => {
            const datos = TRANSFERENCIAS[slug];
            const carreras = datos.ventas.pases.filter((p) => p.otro.src).slice(0, 2).map((p) => ({ id: p.id, nombre: p.jugador, placa: p.jugador.toUpperCase(), esc: [datos.club, p.otro].map((e) => ({ club: e.club, anios: '', src: e.src })), foto: null, falta: null, monto: p.monto, anio: p.anio }));
            return { r: deEdicion(P, 'pase', carreras), t: 1.9 };
        };
        // El top: la primera lista, con dos dichos.
        if (LISTAS[slug]?.listas?.length) portadas[`top-${slug}`] = async () => {
            const g = LISTAS[slug];
            const l = g.listas[0];
            const club = { nombre: g.nombre, corto: g.corto, escudo: g.escudo, colores: { ...g.colores } };
            const lista = { id: l.id, titulo: l.titulo, cabecera: l.cabecera, corta: l.corta, unidad: l.unidad };
            const items = l.items.map(({ nombre, corto, valor }) => ({ nombre, corto, valor }));
            return { r: ronda('top', { slug, club, lista, items, seg: 90, fin: 30, aciertos: [0, 1, 3].map((i, k) => ({ i, toque: 1.5 + k * 0.6, momento: 0.7 + k * 0.6, movido: false })) }), t: 3 };
        };
    }

    window.__portadas = portadas;
    window.__dibujar = async (nombre, plantillas, enteros, caja) => {
        const p = await portadas[nombre](plantillas);
        await p.antes?.(p.r);
        const J = juegoDe(p.r);
        await J.preparar(p.r);
        const cv = document.createElement('canvas');
        let ancho = J.ancho, alto = J.alto;
        if (p.cancha) [ancho, alto] = [1920, 1080];
        cv.width = ancho;
        cv.height = alto;
        const c = cv.getContext('2d');
        c.fillStyle = '#0f2117';
        c.fillRect(0, 0, ancho, alto);
        if (p.cancha) p.cancha(c, p.t);
        else J.dibujar(c, p.t, p.r, p.r.aciertos, { fondo: false });
        const out = { tam: [ancho, alto] };
        if (enteros) out.entero = cv.toDataURL('image/jpeg', 0.85);
        if (caja) {
            const [x, y, w] = caja;
            const o = document.createElement('canvas');
            o.width = 720;
            o.height = 360;
            const oc = o.getContext('2d');
            oc.fillStyle = '#0f2117';
            oc.fillRect(0, 0, 720, 360);
            oc.imageSmoothingQuality = 'high';
            oc.drawImage(cv, x, y, w, w / 2, 0, 0, 720, 360);
            out.portada = o.toDataURL('image/webp', 0.88);
        }
        return out;
    };
    return Object.keys(portadas);
});

// La forma de una ronda de las ediciones (los tonos y los tiempos de dos carreras): scripts/portadas/falta.json.
const plantillas = { falta: JSON.parse(fs.readFileSync(path.join(repo, 'scripts', 'portadas', 'falta.json'), 'utf8')) };
// El recorte de cada portada: [x, y, ancho] en el lienzo del juego (el alto es la mitad del ancho).
const CAJAS = JSON.parse(fs.readFileSync(path.join(repo, 'scripts', 'portadas', 'recortes.json'), 'utf8'));
const guardar = (archivo, dataUrl) => fs.writeFileSync(archivo, Buffer.from(dataUrl.split(',')[1], 'base64'));
for (const nombre of listas) {
    // Las de los clubes usan el recorte de su juego (svsq, carrera, transferencias, top).
    const caja = CAJAS[nombre] ?? CAJAS[nombre.split('-')[0]] ?? null;
    const out = await pagina.evaluate(({ nombre, plantillas, enteros, caja }) => window.__dibujar(nombre, plantillas, enteros, caja), { nombre, plantillas, enteros, caja });
    if (out.entero) guardar(`/tmp/portadas-enteros/${nombre}.jpg`, out.entero);
    if (out.portada) guardar(path.join(salida, `${nombre}.webp`), out.portada);
    console.log(`${nombre.padEnd(24)} ${out.tam.join(' × ')}${out.portada ? ' · portada lista' : ' · sin recorte'}`);
}
// Adivina la formación: la vista previa de un partido de MapaFut (el 8-0 a Wilstermann), con los once solos.
await pagina.evaluate(() => localStorage.setItem('pfc:formacion:ajustes:river:ocho-a-cero-2017', JSON.stringify({ suplentes: false })));
await pagina.goto(`${base}#/formacion/river/ocho-a-cero-2017`);
await pagina.waitForTimeout(1500);
const caja = CAJAS.formacion;
const formacion = await pagina.evaluate(({ enteros, caja }) => {
    const cv = document.getElementById('formacion-vista');
    const out = {};
    if (enteros) out.entero = cv.toDataURL('image/jpeg', 0.85);
    if (caja) {
        const o = document.createElement('canvas');
        o.width = 720;
        o.height = 360;
        o.getContext('2d').drawImage(cv, caja[0], caja[1], caja[2], caja[2] / 2, 0, 0, 720, 360);
        out.portada = o.toDataURL('image/webp', 0.88);
    }
    return out;
}, { enteros, caja });
if (formacion.entero) guardar('/tmp/portadas-enteros/formacion.jpg', formacion.entero);
if (formacion.portada) guardar(path.join(salida, 'formacion.webp'), formacion.portada);
console.log(`${'formacion'.padEnd(24)} 1920 × 1080${formacion.portada ? ' · portada lista' : ' · sin recorte'}`);
console.log(errores.length ? `Errores: ${errores.join(' | ')}` : 'Sin errores.');
await navegador.close();
