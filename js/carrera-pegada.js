// La carrera de un jugador, pegada desde Wikipedia (PF, 19/12/2026): se copia la ficha de la derecha (la parte de los
// clubes) o la tabla de su trayectoria, se pega en el cuadro, y de ahí salen los clubes en orden con sus años y el
// escudo de las carpetas de PF que corresponde a cada uno. Sirve en cualquier idioma de Wikipedia (castellano, inglés,
// portugués, italiano) porque no lee la página: solo el texto pegado.
//
// leerCarrera(texto) → [{ club, desde, hasta, anios, cedido }]: los clubes en orden. Saltea las inferiores, la
//   selección, los equipos que dirigió y los renglones de totales; une las temporadas seguidas en el mismo club y
//   parte al club dueño alrededor de cada préstamo (Real Madrid 2014-2017, Bayern 2017-2019, Real Madrid 2019-2020: js/etapas.js).
// buscarEscudo(club, aprendidos) → { carpeta, nombre, seguro } o null: el escudo de ESCUDOS_PF que mejor le va.
//   «seguro» es false cuando hay otro parecido (que lo mire PF). `aprendidos` son los que PF ya corrigió a mano.
// sinLosPrestamos(filas) → las tildadas; el club dueño, de nuevo entero si el préstamo del medio no va.
// cinco(filas) → los 5 que entran en el tablero, como en las carreras de MapaFut: el primero, el último y los de más
//   años, sin dejar dos veces el mismo club pegado si se puede evitar.

import { ESCUDOS_PF } from './escudos-pf.js';
import { separarPrestamos } from './etapas.js';

const AHORA = new Date().getFullYear();

// ---------- Normalizar ----------
export const clave = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[´'`’‘]/g, '').replace(/&/g, ' ').replace(/[^a-z0-9ñ]+/g, ' ').replace(/\s+/g, ' ').trim();

// Las palabras que no dicen qué club es (las siglas de la sociedad, los artículos).
const VACIAS = new Set(('fc cf f c c f club clube sc ac afc ssc as ss us cd ca sad s a d u de del la el los las le les do da dos das '
    + 'di y e and the of football futbol fotbal foot ball calcio associazione asociacion associacao sport sporting_ '
    + 'deportivo_ atletico_ cfc acf bc sl cp_ sv_ vfl vfb tsg rc rcd ogc osc ud sd cr ec se sa kv kaa rsc fk nk sk gnk hnk '
    + 'bk if aik pfc cska_ ').split(/\s+/).filter((p) => p && !p.endsWith('_')));
const palabras = (t) => clave(t).split(' ').filter((p) => p && !VACIAS.has(p) && !/^\d+$/.test(p));

// ---------- Leer el texto pegado ----------
const PAISES = new Set(['inglaterra', 'espana', 'italia', 'alemania', 'francia', 'portugal', 'holanda', 'paises bajos', 'argentina',
    'brasil', 'uruguay', 'colombia', 'chile', 'mexico', 'paraguay', 'peru', 'ecuador', 'bolivia', 'venezuela', 'estados unidos',
    'england', 'spain', 'italy', 'germany', 'france', 'netherlands', 'brazil', 'united states', 'usa', 'scotland', 'escocia',
    'turquia', 'turkey', 'grecia', 'greece', 'rusia', 'russia', 'arabia saudita', 'saudi arabia', 'qatar', 'catar', 'china',
    'japon', 'japan', 'belgica', 'belgium', 'suiza', 'switzerland', 'austria', 'ucrania', 'ukraine', 'mls']);
const ANIO = '(1[89]\\d\\d|20\\d\\d)';
const FIN = '(1[89]\\d\\d|20\\d\\d|\\d{2}(?!\\d)|presente|actualidad|actual|act\\.?|hoy|present|current|atual|presente)?';
const RANGO = new RegExp(`${ANIO}\\s*(?:[-–—−/]|\\s(?:a|al|to|ate|até)\\s)\\s*${FIN}`, 'i');
const SUELTO = new RegExp(`(?<![\\d.,])${ANIO}(?![\\d.,])`);
// La flecha del préstamo, como venga copiada: → ➔ ➡ ⇒, o escrita «->».
const FLECHA = /[\u2190-\u21ff\u2794-\u27bf]|[-=]+>/g;
const CEDIDO = /([\u2190-\u21ff\u2794-\u27bf]|[-=]+>|cedido|cesi[oó]n|pr[eé]stamo|\bloan\b|empr[eé]stimo|prestito|\(c\))/i;
const TITULO_FUERA = /\b(selecci[oó]n|international|internacional|national team|nacional\s*$|sele[cç][aã]o|nazionale|juveniles?|youth|inferiores|formativas?|cantera|base|giovanili|entrenador|t[eé]cnico|managerial|manager|teams managed|equipos dirigidos|dirigidos|clubes dirigidos)\b/i;
// Un título de la parte de los clubes: solo palabras como estas («Senior career*», «Trayectoria», «Clubes»).
const DE_TITULO = new Set(('senior career club clubs clubes trayectoria profesional professional equipos equipo carreira carriera '
    + 'squadre deportiva sportiva years team apps gls anos ano anios temporada partidos goles').split(' '));
const esTituloDentro = (linea) => linea.length < 40 && !/\t/.test(linea) && clave(linea).split(' ').every((w) => DE_TITULO.has(w));
const NO_ES_CLUB = /^(a[nñ]os?|years?|temporada|season|club|clubes|equipo|team|equipos|apps|partidos|goles|gls|pj|pts|div\.?|divisi[oó]n|liga|league|pa[ií]s|country|total|totales|total club|carrera|trayectoria|debut|posici[oó]n|position|anos|jogos|gols|presenze|reti|stagione|squadra)$/i;

// Un año de dos cifras se completa con el siglo del primero: «2019-20» → 2019-2020, «1999-00» → 1999-2000.
function hastaDe(desde, fin) {
    if (!fin) return AHORA;
    if (/^\d{4}$/.test(fin)) return Number(fin);
    if (/^\d{2}$/.test(fin)) {
        let h = Math.floor(desde / 100) * 100 + Number(fin);
        if (h < desde) h += 100;
        return h;
    }
    return AHORA; // presente, actualidad…
}
// Los años de un renglón (el primero que aparezca) y el texto sin ellos.
function aniosDe(linea) {
    const r = linea.match(RANGO);
    if (r) {
        const desde = Number(r[1]);
        return { desde, hasta: hastaDe(desde, r[2]), resto: linea.replace(RANGO, ' ') };
    }
    const s = linea.match(SUELTO);
    if (s) return { desde: Number(s[1]), hasta: Number(s[1]), resto: linea.replace(SUELTO, ' ') };
    return null;
}
// El nombre del club en lo que queda del renglón: sin los partidos y goles, las notas [1], las banderas, el «→» del
// préstamo, ni el país (en las tablas viene en otra columna).
function clubDe(resto) {
    const celdas = resto.split(/\t|\s{3,}|\|/).map((c) => c.trim()).filter(Boolean);
    const limpias = celdas.map((c) => c
        .replace(/\[[^\]]*\]/g, ' ')
        .replace(/\((?:[^)]*?(?:cedido|cesi[oó]n|pr[eé]stamo|loan|empr[eé]stimo|prestito)[^)]*?)\)/gi, ' ')
        .replace(/\(\s*\d+\s*\)|\(\s*\)/g, ' ')
        .replace(FLECHA, ' ')
        .replace(/[*†‡§¤#•·▪■◦‣►▶]/g, ' ')
        .replace(/(?:^|\s)[-–—+]?\d+(?:[.,]\d+)?(?=\s|$)/g, ' ')
        .replace(/[\u{1F1E6}-\u{1F1FF}]/gu, ' ')
        .replace(/\s+/g, ' ')
        .replace(/^[\s,;:.–—-]+|[\s,;:–—-]+$/g, '')
        .trim());
    const buenas = limpias.filter((c) => /\p{L}{2}/u.test(c) && !PAISES.has(clave(c)) && !NO_ES_CLUB.test(clave(c)));
    return buenas[0] ?? '';
}
const esSeleccion = (club) => /\b(sub[- ]?\d{2}|u[- ]?\d{2}|under[- ]?\d{2}|selecci[oó]n|national|ol[ií]mpic[ao]|sele[cç][aã]o)\b/i.test(club)
    || (ESCUDOS_PF.Selecciones ?? []).some((n) => clave(n) === clave(club))
    || PAISES.has(clave(club));

export function leerCarrera(texto) {
    const lineas = String(texto ?? '').replace(/\r/g, '').split('\n');
    const items = []; // { anios?, club?, cedido }
    let fuera = false;
    for (const cruda of lineas) {
        const linea = cruda.replace(/\u00a0/g, ' ').trim();
        if (!linea) continue;
        const a = aniosDe(linea);
        const sinAnios = a ? a.resto : linea;
        // Un título (sin años): cambia de parte. Las inferiores, la selección y lo que dirigió se saltean.
        if (!a && TITULO_FUERA.test(linea) && linea.length < 60 && !/\t/.test(linea)) {
            fuera = true;
            continue;
        }
        if (!a && clave(linea) && esTituloDentro(linea)) {
            fuera = false;
            continue;
        }
        if (fuera) continue;
        if (/^total/i.test(linea)) continue;
        const club = clubDe(sinAnios);
        const cedido = CEDIDO.test(linea);
        if (a && club) items.push({ desde: a.desde, hasta: a.hasta, club, cedido });
        else if (a) items.push({ desde: a.desde, hasta: a.hasta, cedido });
        else if (club && !/^\(?\d/.test(linea)) items.push({ club, cedido });
    }
    // Renglones partidos (cada celda en su renglón, como queda al copiar la ficha en el celular): los años y el club
    // que vienen solos se juntan con el de al lado, en el orden en que aparezcan (años y club, o club y años).
    const filas = [];
    const solos = items.filter((x) => !(x.club && x.desde));
    const primeroAnios = solos.length ? Boolean(solos[0].desde) : true;
    for (let i = 0; i < items.length; i++) {
        const x = items[i];
        if (x.club && x.desde) {
            filas.push(x);
            continue;
        }
        const y = items[i + 1];
        if (y && !(y.club && y.desde)) {
            if (primeroAnios && x.desde && y.club && !y.desde) {
                filas.push({ desde: x.desde, hasta: x.hasta, club: y.club, cedido: x.cedido || y.cedido });
                i++;
                continue;
            }
            if (!primeroAnios && x.club && y.desde && !y.club) {
                filas.push({ desde: y.desde, hasta: y.hasta, club: x.club, cedido: x.cedido || y.cedido });
                i++;
                continue;
            }
        }
    }
    // Sin la selección; el club dueño, partido alrededor de cada préstamo, y las temporadas seguidas en el mismo club, juntas.
    const out = separarPrestamos(filas.filter((f) => !esSeleccion(f.club)).map((f) => ({ club: f.club.replace(/\s*\((?:cedido|loan)\)\s*/gi, '').trim(), desde: f.desde, hasta: f.hasta, cedido: Boolean(f.cedido) })));
    return out.map((f) => ({ ...f, anios: textoAnios(f.desde, f.hasta) }));
}
export const textoAnios = (desde, hasta) => (desde === hasta ? String(desde) : `${desde}-${hasta}`);

// ---------- El escudo de cada club ----------
// Las carpetas en el orden en que se prefieren cuando dos escudos se llaman igual (Everton, Liverpool, Nacional…).
const ORDEN = ['España', 'Inglaterra', 'Italia', 'Alemania', 'Francia', 'Portugal', 'Holanda', 'Argentina', 'Brasil', 'Uruguay',
    'Colombia', 'Chile', 'México', 'Paraguay', 'Perú', 'Ecuador', 'Bolivia', 'Venezuela', 'MLS', 'Resto del mundo'];
// Lo que dicen las letras entre paréntesis de algunos escudos (GIMNASIA (LP), ESTUDIANTES (RC)…).
const SIGLAS = { lp: 'la plata', rc: 'rio cuarto', c: 'cordoba', m: 'mendoza', sj: 'san juan', s: 'sarandi', p: 'paraguay' };
// Los países (y algunas ciudades) que, escritos en el nombre, dicen en qué carpeta buscar primero.
const PISTAS = {
    uruguay: 'Uruguay', montevideo: 'Uruguay', paraguay: 'Paraguay', asuncion: 'Paraguay', ecuador: 'Ecuador', guayaquil: 'Ecuador',
    quito: 'Ecuador', chile: 'Chile', colombia: 'Colombia', mexico: 'México', peru: 'Perú', lima: 'Perú', bolivia: 'Bolivia',
    venezuela: 'Venezuela', brasil: 'Brasil', brazil: 'Brasil', argentina: 'Argentina', inglaterra: 'Inglaterra', england: 'Inglaterra',
    espana: 'España', spain: 'España', italia: 'Italia', italy: 'Italia', alemania: 'Alemania', germany: 'Alemania', francia: 'Francia',
    france: 'Francia', portugal: 'Portugal', vina: 'Chile'
};
// Los que se llaman muy distinto en Wikipedia y en las carpetas de PF (castellano, inglés y el idioma del club).
const A_MANO = {
    'Alemania/BAYERN MÜNICH': ['bayern munich', 'bayern munchen', 'bayern de munich', 'fc bayern', 'bayern'],
    'Alemania/FRIBURGO': ['freiburg', 'sc freiburg'],
    'Alemania/EINTRACHT FRANKFURT': ['eintracht francfort', 'francfort', 'frankfurt'],
    'Inglaterra/ARSENAL': ['arsenal', 'arsenal fc', 'arsenal football club'],
    'Alemania/HAMBURGO SV': ['hamburger sv', 'hamburgo', 'hamburg'],
    'Alemania/COLONIA KOLN': ['colonia', 'cologne', 'koln', 'fc koln', '1 fc koln'],
    'Alemania/WOLFSBURGO': ['wolfsburg', 'vfl wolfsburg'],
    'Alemania/KELER HOLSTEIN': ['holstein kiel', 'kiel'],
    'Italia/INTER': ['inter de milan', 'inter milan', 'internazionale', 'fc internazionale', 'fc internazionale milano', 'inter'],
    'Italia/MILAN': ['ac milan', 'milan', 'associazione calcio milan'],
    'Francia/OLYMPIQUE MARSELLA': ['olympique de marsella', 'olympique de marseille', 'marseille', 'marsella', 'om'],
    'Francia/OLYMPIQUE LYON': ['olympique de lyon', 'olympique lyonnais', 'lyon', 'olympique lyon'],
    'Francia/NIZA': ['nice', 'ogc nice', 'niza'],
    'Francia/RACING STRASBOURG': ['strasbourg', 'rc strasbourg', 'racing club de estrasburgo', 'estrasburgo', 'rc strasbourg alsace'],
    'Francia/PSG': ['paris saint germain', 'paris saint germain fc', 'paris sg', 'psg'],
    'Francia/SAINT ÉTIENNE': ['saint etienne', 'as saint etienne'],
    'España/ATHLETIC BILBAO': ['athletic club', 'athletic club de bilbao', 'athletic bilbao', 'athletic'],
    'España/Atlético Madrid': ['atletico de madrid', 'club atletico de madrid', 'atletico madrid'],
    'España/CELTA DE VIGO': ['celta', 'rc celta', 'rc celta de vigo', 'celta vigo'],
    'España/VILLAREAL': ['villarreal', 'villarreal cf', 'villarreal club de futbol'],
    'España/SEVILLA': ['sevilla', 'seville', 'sevilla fc'],
    'España/ESPANYOL': ['espanyol', 'rcd espanyol', 'espanol'],
    'España/MALLORCA': ['rcd mallorca', 'mallorca', 'real mallorca'],
    'Inglaterra/WOLVES': ['wolverhampton', 'wolverhampton wanderers', 'wolves'],
    'Inglaterra/TOTTENHAM': ['tottenham hotspur', 'tottenham', 'spurs'],
    'Inglaterra/BRIGHTON ALBION': ['brighton', 'brighton hove albion', 'brighton and hove albion'],
    'Inglaterra/LIVERPOOL': ['liverpool', 'liverpool fc'],
    'Inglaterra/EVERTON': ['everton', 'everton fc'],
    'Portugal/SPORTING LISBOA': ['sporting cp', 'sporting de lisboa', 'sporting clube de portugal', 'sporting lisbon', 'sporting portugal'],
    'Holanda/PSV': ['psv eindhoven', 'psv'],
    'Resto del mundo/RB SALZBURG': ['red bull salzburg', 'red bull salzburgo', 'fc red bull salzburg', 'salzburgo', 'salzburg'],
    'Resto del mundo/ZENIT': ['zenit san petersburgo', 'zenit saint petersburg', 'zenit'],
    'Resto del mundo/OLIMPO': ['olimpo de bahia blanca', 'olimpo'],
    'Resto del mundo/ARSENAL (S)': ['arsenal de sarandi', 'arsenal futbol club'],
    'Argentina/RIVER': ['river plate', 'club atletico river plate', 'ca river plate', 'river'],
    'Argentina/Argentinos Jrs': ['argentinos juniors', 'asociacion atletica argentinos juniors', 'argentinos'],
    'Argentina/NEWELL´S': ['newells old boys', 'newells', 'club atletico newells old boys'],
    'Argentina/BELGRANO (C)': ['belgrano', 'club atletico belgrano', 'belgrano de cordoba'],
    'Argentina/TALLERES (C)': ['talleres', 'talleres de cordoba', 'club atletico talleres'],
    'Argentina/ESTUDIANTES (LP)': ['estudiantes de la plata', 'estudiantes', 'club estudiantes de la plata'],
    'Argentina/GIMNASIA (LP)': ['gimnasia y esgrima la plata', 'gimnasia y esgrima de la plata', 'gimnasia la plata'],
    'Argentina/GIMNASIA (M)': ['gimnasia y esgrima de mendoza', 'gimnasia de mendoza'],
    'Argentina/SAN MARTÍN (SJ)': ['san martin de san juan'],
    'Argentina/Colón': ['colon', 'colon de santa fe', 'club atletico colon'],
    'Argentina/UNIÓN': ['union de santa fe', 'club atletico union'],
    'Argentina/VÉLEZ': ['velez sarsfield', 'velez sarsfield', 'velez'],
    'Argentina/INDEPENDIENTE': ['independiente', 'club atletico independiente'],
    'Argentina/SAN LORENZO': ['san lorenzo de almagro', 'san lorenzo', 'club atletico san lorenzo de almagro'],
    'Argentina/RACING CLUB': ['racing club', 'racing club de avellaneda', 'racing'],
    'Uruguay/RIVER PLATE': ['river plate uruguay', 'river plate montevideo', 'river plate de montevideo'],
    'Uruguay/NACIONAL': ['club nacional de football', 'nacional montevideo', 'nacional de montevideo', 'nacional uruguay', 'nacional'],
    'Uruguay/LIVERPOOL': ['liverpool montevideo', 'liverpool uruguay', 'liverpool fc montevideo'],
    'Paraguay/NACIONAL (P)': ['nacional paraguay', 'club nacional asuncion', 'nacional asuncion'],
    'Colombia/BUCAMARANGA': ['atletico bucaramanga', 'bucaramanga'],
    'Colombia/JUNIOR': ['junior de barranquilla', 'atletico junior', 'junior'],
    'Colombia/AMÉRICA DE CALI': ['america de cali', 'america cali'],
    'Colombia/INDEPENDIENTE SANTA FE': ['santa fe', 'independiente santa fe'],
    'Colombia/EQUIDAD': ['la equidad', 'equidad'],
    'Chile/EVERTON': ['everton de vina del mar', 'everton vina del mar'],
    'Chile/O´HIGGINS': ['ohiggins', 'o higgins'],
    'Chile/U DE CONCEPCIÓN': ['universidad de concepcion'],
    'Ecuador/BARCELONA ECUADOR': ['barcelona sporting club', 'barcelona de guayaquil', 'barcelona guayaquil'],
    'Ecuador/LIGA DE QUITO': ['liga deportiva universitaria', 'ldu quito', 'liga deportiva universitaria de quito', 'liga de quito'],
    'Ecuador/INDEPENDIENTE DEL VALLE': ['independiente del valle', 'idv'],
    'México/CHIVAS': ['guadalajara', 'club deportivo guadalajara', 'chivas', 'chivas de guadalajara', 'cd guadalajara'],
    'México/AMÉRICA': ['club america', 'america'],
    'México/PUMAS': ['pumas unam', 'pumas', 'universidad nacional', 'club universidad nacional'],
    'México/TIGRES': ['tigres uanl', 'tigres'],
    'México/CLUB LEÓN': ['leon', 'club leon'],
    'México/JUÁREZ': ['fc juarez', 'juarez'],
    'México/ATLÉTICO SAN LUIS': ['atletico de san luis', 'atletico san luis'],
    'México/SANTOS LAGUNA': ['santos laguna'],
    'Brasil/Atlético Mineiro': ['atletico mineiro', 'clube atletico mineiro'],
    'Brasil/ATHLETICO PARANAENSE': ['athletico paranaense', 'atletico paranaense', 'club athletico paranaense'],
    'Brasil/SAO PAULO': ['sao paulo', 'sao paulo fc'],
    'Brasil/GREMIO': ['gremio', 'gremio foot ball porto alegrense'],
    'Brasil/BRAGANTINO': ['red bull bragantino', 'bragantino'],
    'Brasil/BAHÍA': ['bahia', 'esporte clube bahia'],
    'MLS/NEW YORK RED BULL': ['new york red bulls', 'red bulls', 'ny red bulls'],
    'MLS/LA GALAXY': ['los angeles galaxy', 'la galaxy', 'galaxy'],
    'MLS/WHITECAPS': ['vancouver whitecaps', 'vancouver whitecaps fc'],
    'MLS/MONTRÉAL': ['cf montreal', 'montreal impact', 'montreal'],
    'MLS/DALLAS': ['fc dallas', 'dallas'],
    'MLS/NEW YORK CITY': ['new york city fc', 'nycfc'],
    'MLS/CINCINNATI': ['fc cincinnati', 'cincinnati']
};
// Clubes que comparten la ciudad con uno que sí tiene escudo, y no son ese: sin escudo antes que con el equivocado.
const SON_OTROS = ['kuban krasnodar'];
const ESCUDOS = Object.entries(ESCUDOS_PF)
    .filter(([carpeta]) => ORDEN.includes(carpeta))
    .flatMap(([carpeta, nombres]) => nombres.map((nombre) => {
        const sigla = nombre.match(/\(([^)]*)\)/)?.[1]?.toLowerCase();
        return { carpeta, nombre, p: palabras(nombre.replace(/\([^)]*\)/g, ' ')), extra: palabras(SIGLAS[sigla] ?? '') };
    }));
const ALIAS = new Map();
for (const [ruta, nombres] of Object.entries(A_MANO)) {
    const [carpeta, nombre] = [ruta.slice(0, ruta.indexOf('/')), ruta.slice(ruta.indexOf('/') + 1)];
    if (!ESCUDOS_PF[carpeta]?.includes(nombre)) continue;
    for (const n of nombres) {
        if (!ALIAS.has(clave(n))) ALIAS.set(clave(n), { carpeta, nombre });
        const p = palabras(n).join(' ');
        if (p && !ALIAS.has(p)) ALIAS.set(p, { carpeta, nombre });
    }
}

// Dos palabras iguales valen 1; con una letra de diferencia (Villarreal y VILLAREAL, Wolfsburg y WOLFSBURGO), 0,8.
function parecido(a, b) {
    if (a === b) return 1;
    if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1) return 0;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    const [x, y] = a.length >= b.length ? [a, b] : [b, a];
    const sinUna = (s, k) => s.slice(0, k) + s.slice(k + 1);
    if (x.length === y.length) return sinUna(x, i) === sinUna(y, i) ? 0.8 : 0;
    return sinUna(x, i) === y ? 0.8 : 0;
}
function puntaje(p, escudo) {
    if (!p.length || !escudo.p.length) return 0;
    const usar = (lista) => lista.reduce((s, w) => s + Math.max(0, ...p.map((q) => parecido(q, w))), 0);
    const delEscudo = usar(escudo.p) / escudo.p.length; // cuánto del nombre del escudo está
    const delClub = Math.min(1, (usar(escudo.p) + usar(escudo.extra)) / p.length); // cuánto del nombre del club cubre
    if (delEscudo < 0.79 && delClub < 0.79) return 0;
    // Todo el escudo está en el nombre (MANCHESTER UNITED en «Manchester United F. C.»), o todo el nombre en el escudo
    // («Celta» en CELTA DE VIGO): gana el que cubre más del otro.
    return 0.6 * delEscudo + 0.4 * delClub;
}

export function buscarEscudo(club, aprendidos = {}) {
    const k = clave(club);
    if (!k) return null;
    const existe = (x) => x && ESCUDOS_PF[x.carpeta]?.includes(x.nombre);
    const ya = aprendidos[k];
    if (Array.isArray(ya) && existe({ carpeta: ya[0], nombre: ya[1] })) return { carpeta: ya[0], nombre: ya[1], seguro: true };
    const p = palabras(club);
    if (SON_OTROS.some((x) => x.split(' ').every((w) => p.includes(w)))) return null;
    const pista = k.split(' ').map((w) => PISTAS[w]).find(Boolean);
    const porPista = (lista) => (pista ? [...lista].sort((a, b) => (b.carpeta === pista) - (a.carpeta === pista)) : lista);
    // Si el nombre dice un país (River Plate (Uruguay)), primero lo que haya en esa carpeta.
    const sinPista = clave(club.replace(/\([^)]*\)/g, ' '));
    const deMano = ALIAS.get(k) ?? ALIAS.get(p.join(' ')) ?? ALIAS.get(p.filter((w) => w !== 'atletico').join(' ')) ?? (pista ? null : ALIAS.get(sinPista) ?? ALIAS.get(palabras(sinPista).join(' ')));
    const candidatos = porPista(ESCUDOS.map((e) => ({ e, s: puntaje(p, e) })).filter((x) => x.s > 0)
        .sort((a, b) => b.s - a.s || b.e.p.length - a.e.p.length || ORDEN.indexOf(a.e.carpeta) - ORDEN.indexOf(b.e.carpeta)));
    if (pista) {
        const enPista = candidatos.find((x) => x.e.carpeta === pista && x.s >= 0.8);
        if (enPista) return { carpeta: enPista.e.carpeta, nombre: enPista.e.nombre, seguro: true };
    }
    if (deMano) return { ...deMano, seguro: true };
    if (!candidatos.length) return null;
    const [mejor, otro] = candidatos;
    // Con una letra de diferencia (Rangers y ANGERS) puede ser otro club: que lo mire PF.
    const exacto = mejor.e.p.every((w) => p.includes(w)) || p.every((w) => mejor.e.p.includes(w));
    const seguro = exacto && mejor.s >= 0.8 && !(otro && otro.s >= mejor.s - 0.05 && clave(otro.e.nombre) !== clave(mejor.e.nombre));
    return { carpeta: mejor.e.carpeta, nombre: mejor.e.nombre, seguro };
}

// Las filas tildadas (`va`). Si el préstamo del medio quedó sin tildar, las dos etapas en el club dueño vuelven a ser una, con el
// contrato entero (Real Madrid 2014-2020 y no Real Madrid dos veces seguidas), salvo que se le hayan escrito otros años a mano.
export function sinLosPrestamos(filas) {
    const out = [];
    let antes = -1; // la última tildada
    filas.forEach((f, i) => {
        if (!f.va) return;
        const u = out[out.length - 1], comoVino = (x) => x.anios === textoAnios(x.desde, x.hasta);
        if (u && i > antes + 1 && clave(u.club) === clave(f.club) && filas.slice(antes + 1, i).every((x) => x.cedido) && comoVino(u) && comoVino(f)) {
            u.hasta = f.hasta;
            u.anios = textoAnios(u.desde, u.hasta);
        } else out.push({ ...f });
        antes = i;
    });
    return out;
}

// ---------- Los 5 del tablero ----------
export function cinco(lista, max = 5) {
    if (lista.length <= max) return lista.map((_, i) => i);
    const dura = (e) => e.hasta - e.desde + 1;
    const elegidos = new Set([0, lista.length - 1]);
    const resto = lista.map((e, i) => [e, i]).filter(([, i]) => !elegidos.has(i)).sort((a, b) => (b[0].cedido ? 0 : 1) - (a[0].cedido ? 0 : 1) || dura(b[0]) - dura(a[0]) || a[1] - b[1]);
    const pegados = (set) => {
        const v = [...set].sort((a, b) => a - b);
        return v.filter((x, k) => k && clave(lista[x].club) === clave(lista[v[k - 1]].club)).length;
    };
    for (const vale of [(a, d) => d < a, (a, d) => d <= a, () => true]) {
        for (const [, i] of resto) {
            if (elegidos.size >= max) break;
            if (elegidos.has(i)) continue;
            if (vale(pegados(elegidos), pegados(new Set([...elegidos, i])))) elegidos.add(i);
        }
    }
    return [...elegidos].sort((a, b) => a - b);
}
