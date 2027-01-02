// La lista de las pruebas de siempre: una sola, para correrlas acá (pruebas/correr.mjs) y en GitHub (.github/workflows/revisar.yml).
// PF, 28/12/2026: «pruebas más rápidas… partida por zonas» y «correr todas las pruebas en GitHub».
//
// Cada prueba dice:
//   id      su nombre corto
//   zona    qué parte de la app cuida: acá, antes de subir, se corren las zonas de lo que se tocó (ver ZONAS, abajo)
//   tanda   con cuáles corre junta en GitHub, que las corre todas a la vez, cada tanda en su máquina
//   en      la carpeta desde donde corre («NUEVA» es la copia con el cambio, /tmp/v1/lote3)
//   corre   el comando
//   con     variables de entorno (PU: el puerto de la copia con el cambio; ANTES: el de la versión publicada)
//   minutos lo más que puede tardar
//   bien    cómo se sabe que dio bien: por defecto, su último «bien N · mal 0»
//   antes   true si compara con la versión de antes: tiene que dar igual, salvo que el cambio sea justamente a eso
//   webkit  true si en GitHub corre también con WebKit, el motor de Safari (con NAVEGADOR=webkit)
export const NUEVA = '/tmp/v1/lote3', ANTES = '/tmp/v1/antes';
export const PUERTOS = { repo: 8791, nueva: 8770, antes: 8765, dos: 8793, red: 8799 };
const PW = '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const U = `http://localhost:${PUERTOS.nueva}`;
const cortes = (id, minutos = 6, ...mas) => ({ id, zona: 'cortes', en: '/tmp/v5/t', corre: ['node', `${id.split(' ')[0]}.mjs`, ...mas], minutos });

export const PRUEBAS = [
    // ----- Lo de siempre: que esté completo y que abra -----
    { id: 'revisar', zona: 'base', tanda: 'base', en: 'NUEVA', corre: ['node', 'scripts/revisar.mjs'], minutos: 3, bien: /Revisión: todo bien/ },
    { id: 'abre', zona: 'base', tanda: 'base', en: 'NUEVA', corre: ['node', 'scripts/abre.mjs'], con: { PLAYWRIGHT: PW }, enGithub: { NAVEGADORES: 'chromium,webkit' }, minutos: 20, bien: /Abre: todo bien/ },
    // ----- Cómo abre con mala señal y cómo llega la versión nueva -----
    { id: 'red', zona: 'red', tanda: 'red', en: '/tmp/v20', corre: ['node', 'red.mjs'], minutos: 20, webkit: true },
    // ----- El inicio y el diseño -----
    { id: 'instalar', zona: 'inicio', tanda: 'inicio', en: '/tmp/v19', corre: ['node', 'instalar.mjs'], minutos: 6 },
    { id: 'diseno', zona: 'inicio', tanda: 'inicio', en: '/tmp/v22', corre: ['node', 'diseno.mjs'], minutos: 12, webkit: true },
    { id: 'cartel', zona: 'inicio', tanda: 'inicio', en: '/tmp/v25', corre: ['node', 'cartel.mjs'], minutos: 10, webkit: true },
    // ----- Los juegos de ediciones -----
    // (estilo no va con WebKit: guarda fotos en la base del navegador, y el WebKit de las pruebas, que abre siempre en privado, no deja)
    { id: 'estilo', zona: 'ediciones', tanda: 'inicio', en: '/tmp/v23', corre: ['node', 'estilo.mjs'], minutos: 12 },
    { id: 'prestamos', zona: 'ediciones', tanda: 'inicio', en: '/tmp/v21', corre: ['node', 'prestamos.mjs'], minutos: 6, webkit: true },
    { id: 'pasos', zona: 'ediciones', tanda: 'inicio', en: '/tmp/v30', corre: ['node', 'pasos.mjs'], minutos: 12 },
    { id: 'insignia', zona: 'ediciones', tanda: 'inicio', en: '/tmp/v29', corre: ['node', 'insignia.mjs'], minutos: 8 },
    { id: 'orden', zona: 'ediciones', tanda: 'inicio', en: '/tmp/v28', corre: ['node', 'orden.mjs'], minutos: 10 },
    { id: 'tanda2', zona: 'ediciones', tanda: 'inicio', en: '/tmp/v16', corre: ['node', 'tanda2.mjs', '393', '759'], minutos: 8 },
    // ----- La pantalla de cortes (el video de la cámara) -----
    ...['cuadros-ui', 'primero', 'palabras', 'pantalla', 'encuadre', 'ajustes', 'compu'].map((id) => ({ ...cortes(id, 10), tanda: 'cortes-1' })),
    { ...cortes('nuevo compu', 10, 'compu'), tanda: 'cortes-1' },
    { ...cortes('nuevo chica', 10, 'chica'), tanda: 'cortes-1' },
    ...['sub', 'otro', 'otro-cel', 'led', 'puesta', 'nombres', 'zoom', 'mac', 'version'].map((id) => ({ ...cortes(id, 10), tanda: 'cortes-2' })),
    { id: 'cargar-celular', zona: 'cortes', tanda: 'cortes-1', en: '/tmp/v28', corre: ['node', 'cargar-celular.mjs'], minutos: 8 },
    { id: 'quieta', zona: 'cortes', tanda: 'cortes-2', en: '/tmp/v32', corre: ['node', 'quieta.mjs'], minutos: 15, webkit: true },
    { id: 'armado', zona: 'cortes', tanda: 'cortes-2', en: '/tmp/v32', corre: ['node', 'armado.mjs'], minutos: 12 },
    { id: 'armados', zona: 'cortes', tanda: 'cortes-3', en: '/tmp/v33', corre: ['node', 'armados.mjs'], minutos: 10 },
    { id: 'aviso', zona: 'cortes', tanda: 'cortes-3', en: '/tmp/v33', corre: ['node', 'aviso.mjs'], minutos: 10 },
    { id: 'revision', zona: 'cortes', tanda: 'cortes-3', en: '/tmp/v33', corre: ['node', 'revision.mjs'], minutos: 8 },
    { id: 'prueba', zona: 'cortes', tanda: 'cortes-3', en: '/tmp/v33', corre: ['node', 'prueba.mjs'], minutos: 10 },
    { id: 'fila', zona: 'cortes', tanda: 'cortes-4', en: '/tmp/v33', corre: ['node', 'fila.mjs'], minutos: 14 },
    { id: 'freno', zona: 'cortes', tanda: 'cortes-4', en: '/tmp/v33', corre: ['node', 'freno.mjs'], minutos: 8 },
    { id: 'anotado', zona: 'cortes', tanda: 'cortes-4', en: '/tmp/v33', corre: ['node', 'anotado.mjs'], minutos: 8 },
    { id: 'tramos', zona: 'cortes', tanda: 'cortes-5', en: '/tmp/v34', corre: ['node', 'tramos.mjs'], minutos: 22 },
    { id: 'fluido', zona: 'cortes', tanda: 'cortes-2', en: '/tmp/v29', corre: ['node', 'fluido.mjs'], minutos: 8 },
    { id: 'silencio', zona: 'cortes', tanda: 'cortes-2', en: '/tmp/v28', corre: ['node', 'silencio.mjs'], minutos: 6 },
    { id: 'publicar', zona: 'cortes', tanda: 'inicio', en: '/tmp/v19', corre: ['node', 'publicar.mjs'], minutos: 25 },
    // ----- Rondas y los juegos -----
    { id: 'todos', zona: 'rondas', tanda: 'rondas-1', en: '/tmp/f343', corre: ['node', 'todos.mjs'], minutos: 10 },
    { id: 'nuevas', zona: 'rondas', tanda: 'rondas-1', en: '/tmp/f343', corre: ['node', 'nuevas.mjs'], minutos: 10 },
    { id: 'probar', zona: 'rondas', tanda: 'rondas-2', en: '/tmp/f343', corre: ['node', 'probar.mjs'], minutos: 10 },
    { id: 'deshacer', zona: 'rondas', tanda: 'rondas-1', en: '/tmp/f343', corre: ['node', 'deshacer.mjs'], minutos: 10 },
    { id: 'sup', zona: 'rondas', tanda: 'rondas-1', en: '/tmp/f343', corre: ['node', 'sup-pantallas.mjs', U], minutos: 10 },
    // ----- Los respaldos viejos: el de muestra de cada versión guardada se sigue abriendo, entero -----
    { id: 'respaldo-viejo', zona: 'rondas', tanda: 'rondas-2', en: '/tmp/v28', corre: ['node', 'respaldo-viejo.mjs'], minutos: 12 },
    // ----- Los formatos de categorías -----
    { id: 'carrera', zona: 'formatos', tanda: 'rondas-2', en: '/tmp/v29', corre: ['node', 'carrera.mjs'], minutos: 4 },
    { id: 'formatos', zona: 'formatos', tanda: 'rondas-2', en: 'NUEVA', corre: ['node', 'scripts/probar-formatos.mjs', '/tmp/vert.mp4'], con: { PLAYWRIGHT: PW, PFC_URL: `${U}/index.html` }, minutos: 20, bien: /Todos los formatos, bien/ },
    // ----- En vivo en la cancha (con el micrófono falso) -----
    { id: 'tanda3 celular', zona: 'vivo', tanda: 'rondas-2', en: '/tmp/v16', corre: ['node', 'tanda3.mjs', '844', '390'], minutos: 8 },
    { id: 'tanda3 compu', zona: 'vivo', tanda: 'rondas-2', en: '/tmp/v16', corre: ['node', 'tanda3.mjs', '1152', '560'], minutos: 8 },
    // ----- Que todo se lea: el contraste y el tamaño de la letra, pantalla por pantalla (con axe-core) -----
    { id: 'lectura', zona: 'pantallas', tanda: 'lectura', en: '/tmp/v26', corre: ['node', 'lectura.mjs'], minutos: 25 },
    // ----- Lo que compara con la versión de antes -----
    { id: 'taller-iguales', zona: 'taller', tanda: 'taller', antes: true, en: '/tmp/v17', corre: ['node', 'taller-iguales.mjs'], minutos: 30 },
    ...[['celular parado', '1'], ['celular acostado', '2'], ['compu 1152', '3'], ['compu 1440', '4']].map(([n, parte]) => ({ id: `pantallas ${n}`, zona: 'pantallas', tanda: `pantallas-${parte}`, antes: true, en: '/tmp/v18', corre: ['node', 'ipad.mjs'], con: { PARTE: parte }, minutos: 25 })),
    { id: 'pantallas iPad', zona: 'pantallas', tanda: 'pantallas-ipad', en: '/tmp/v18', corre: ['node', 'ipad.mjs'], con: { PARTE: 'ipad' }, minutos: 15 },
    { id: 'exportacion 1', zona: 'exportacion', tanda: 'exportacion-1', antes: true, en: 'NUEVA', corre: ['node', 'scripts/comparar-exportacion.mjs', '/tmp/t8/todas', 'ANTES'], con: { PLAYWRIGHT: PW }, minutos: 30, bien: /Exportación idéntica a/ },
    { id: 'exportacion 2', zona: 'exportacion', tanda: 'exportacion-2', antes: true, en: 'NUEVA', corre: ['node', 'scripts/comparar-exportacion.mjs', '/tmp/fo/ron2', 'ANTES'], con: { PLAYWRIGHT: PW }, minutos: 30, bien: /Exportación idéntica a/ }
];

// Qué zonas corre cada archivo que se tocó. La primera regla que le va es la que vale. «todo»: todas las zonas.
// Es para tener una respuesta rápida acá; antes de publicar, GitHub las corre todas igual.
export const ZONAS = [
    [/^(README\.md|CLAUDE\.md|pruebas\/LEEME\.md|\.github\/|pruebas\/(lista|correr)\.mjs|pruebas\/(preparar|medios)\.sh)/, []],
    [/^(sw\.js|sw-archivos\.js|js\/version\.js)$/, []], // cambian en cada subida, solo la versión: lo cuida «base»
    [/^pruebas\/tmp\//, 'la prueba'], // se corre esa prueba, si es de las de siempre
    [/^js\/(tops-mapafut|carreras|transferencias|planteles|listas|campeones-datos)[\w-]*\.js$/, ['rondas']],
    [/^js\/(instalar|inicio|sin-ediciones)\.js$/, ['inicio', 'pantallas']],
    [/^js\/(falta|juntos|quien|pase|etapas|carrera-pegada)[\w-]*\.js$/, ['ediciones', 'rondas', 'exportacion']],
    [/^js\/(camara|cargar-video|color-camara|subtitulos|cuadros|cortes|reproductor-sonido)[\w-]*\.js$/, ['cortes', 'exportacion']],
    [/^js\/(grafica-quieta|guardia|sombras)\.js$/, ['cortes', 'formatos', 'rondas', 'exportacion']],
    [/^js\/tramos-video\.js$/, ['cortes']], // (las cuentas de armar solo lo que cambió: no es el video de un formato)
    [/^js\/(armados|armados-pantalla|aviso-armado|fila-armados|espacio)\.js$/, ['cortes', 'inicio', 'rondas', 'pantallas']],
    [/^js\/taller[\w-]*\.js$/, ['taller', 'ediciones', 'rondas']],
    [/^js\/(panyqueso|ideal)[\w-]*\.js$/, ['ediciones', 'rondas', 'vivo', 'exportacion', 'pantallas']],
    [/^js\/categorias[\w-]*\.js$/, ['formatos', 'rondas', 'exportacion']],
    [/^js\/[\w-]*-video\.js$/, ['formatos', 'rondas', 'exportacion']],
    [/^js\/(rondas|juegos-ronda)[\w-]*\.js$/, ['rondas', 'vivo', 'cortes']],
    [/^js\/(app|reporte)\.js$/, ['red', 'inicio', 'rondas']],
    [/^js\/(respaldo|sumar-respaldo)\.js$/, ['rondas', 'inicio']],
    [/^js\/pasos-edicion\.js$/, ['ediciones', 'pantallas']],
    [/^css\//, ['inicio', 'ediciones', 'pantallas']],
    [/^scripts\/(preparar-imagenes\.py|revisar\.mjs|abre\.mjs|guardado\.json)$/, ['red']],
    [/^(js\/|index\.html|manifest|scripts\/)/, 'todo'],
    [/./, []] // imágenes, escudos, banderas: lo cuida «base» (que estén en la lista para andar sin señal y que abra)
];
export const TODAS_LAS_ZONAS = [...new Set(PRUEBAS.map((p) => p.zona))];

// Las zonas que hay que correr para una lista de archivos tocados, y las pruebas sueltas que se tocaron.
export function zonasDe(archivos) {
    const zonas = new Set(['base']), sueltas = new Set();
    for (const a of archivos) {
        const regla = ZONAS.find(([r]) => r.test(a))?.[1] ?? [];
        if (regla === 'todo') TODAS_LAS_ZONAS.forEach((z) => zonas.add(z));
        else if (regla === 'la prueba') {
            const carpeta = `/${a.replace(/^pruebas\//, '')}`.replace(/\/[^/]+$/, ''), archivo = a.split('/').pop();
            PRUEBAS.filter((p) => p.en === carpeta && p.corre.includes(archivo)).forEach((p) => sueltas.add(p.id));
        } else regla.forEach((z) => zonas.add(z));
    }
    return { zonas: [...zonas], sueltas: [...sueltas] };
}
