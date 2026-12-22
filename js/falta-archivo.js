// Compartir y recibir ediciones de «¿Qué equipo falta?» (PF, 17/12/2026): un archivo .json con una edición o con todas,
// para pasarla de la compu al celular, mandársela a un amigo por WhatsApp o AirDrop, o guardarla de respaldo en iCloud
// Drive. Sin servidores: el archivo viaja como cualquier otro, y el que lo recibe lo abre con «Recibir edición».
//
// Adentro va la edición tal cual (nombre, colores, transparencia y jugadores con sus equipos) y sus imágenes propias
// (el fondo, la bandera del marco, las fotos, los fondos de cada jugador y los escudos subidos), con la clave sin el «falta:<edición>:» del
// principio, para que al recibirla se guarde con el id que le toque. Los escudos de las carpetas (escudos-pf/) van solo
// por su archivo: ya están en la app de cualquiera.
//
// Lo que llega lo pudo armar cualquiera: antes de guardarlo se revisa campo por campo y se deja solo lo que tiene la
// forma de una edición (textos, números, colores #RRGGBB, imágenes data:image/… y escudos de las carpetas).

export const FORMATO_FALTA = 'pf-cancha-falta';
const VERSION = 1;
const ID = /^[a-z0-9]{1,40}$/i;
const HEX = /^#[0-9A-F]{6}$/i;
const IMAGEN = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const CLAVE_IMAGEN = /^(fondo|bandera|fondo-acerto|foto:[a-z0-9]{1,40}|foto2:[a-z0-9]{1,40}|fondo-jugador:[a-z0-9]{1,40}|fondo-acerto-jugador:[a-z0-9]{1,40}|bandera-jugador:[a-z0-9]{1,40}|escudo:[a-z0-9]{1,40})$/i;
const texto = (x, max) => (typeof x === 'string' ? x.slice(0, max) : '');
const numero = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : undefined);
// El encuadre del fondo (PF, 17/12/2026): tres números chicos; los límites los pone el dibujo (cajaFondo).
const encuadreLimpio = (e) =>
    e && numero(e.zoom) !== undefined && numero(e.x) !== undefined && numero(e.y) !== undefined
        ? { zoom: Math.max(1, Math.min(3, Math.round(e.zoom * 100) / 100)), x: Math.max(-2000, Math.min(2000, Math.round(e.x))), y: Math.max(-2000, Math.min(2000, Math.round(e.y))) }
        : null;

// ---------- Armar el archivo ----------
// `lista`: [{ ed, imgs }], con imgs el Map de las imágenes de esa edición (clave completa → data URL).
export function archivoDeEdiciones(lista, nombre) {
    const datos = {
        formato: FORMATO_FALTA,
        version: VERSION,
        fecha: Date.now(),
        ediciones: lista.map(({ ed, imgs }) => {
            const prefijo = `falta:${ed.id}:`;
            const imagenes = {};
            for (const [clave, foto] of imgs) if (clave.startsWith(prefijo) && typeof foto === 'string') imagenes[clave.slice(prefijo.length)] = foto;
            return { edicion: ed, imagenes };
        })
    };
    return new File([JSON.stringify(datos)], nombre, { type: 'application/json' });
}

// El nombre del archivo: solo letras sin tilde, números, espacios y guiones (así no se rompe al guardarlo en ningún
// lado: con tildes, Chrome lo bajaba como «download»).
export function nombreDeArchivo(base) {
    const limpio = String(base ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 _-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
    return `${limpio || 'Edición'} - PF Cancha.json`;
}

// ---------- Leer lo que llegó ----------
// Devuelve [{ ed, imagenes }] (imagenes: { claveRelativa: dataURL }), ya revisado, con el id original de cada edición
// (el que decide si «ya la tenés»). Si el archivo no es de ediciones, tira un error con el porqué.
export function leerEdiciones(textoArchivo) {
    let datos;
    try {
        datos = JSON.parse(textoArchivo);
    } catch {
        throw new Error('Este archivo no es una edición de PF Cancha.');
    }
    if (datos?.formato !== FORMATO_FALTA || !Array.isArray(datos.ediciones)) throw new Error('Este archivo no es una edición de PF Cancha.');
    if (!(datos.version <= VERSION)) throw new Error('Esta edición es de una versión más nueva de PF Cancha: abrí PF Cancha con señal para que se actualice y probá de nuevo.');
    const lista = datos.ediciones.map(limpiarEdicion).filter(Boolean);
    if (!lista.length) throw new Error('Este archivo no tiene ninguna edición.');
    return lista;
}

function limpiarEdicion(x) {
    const e = x?.edicion;
    if (!e || typeof e !== 'object' || !ID.test(e.id ?? '')) return null;
    const ed = { id: e.id, nombre: texto(e.nombre, 40).trim() || 'Sin nombre', tonos: null, jugadores: [] };
    if (['club', 'todas'].includes(e.alAcertar)) ed.alAcertar = e.alAcertar; // ¿Dónde jugaron juntos?: los colores al acertar
    if (['quien', 'pase', 'juntos'].includes(e.juego)) ed.juego = e.juego; // el juego de la edición (sin juego, falta: PF, 19/12/2026)
    if (e.tonos && typeof e.tonos === 'object' && ['marco', 'placa', 'sombra'].every((k) => HEX.test(e.tonos[k] ?? ''))) {
        ed.tonos = { marco: e.tonos.marco.toUpperCase(), placa: e.tonos.placa.toUpperCase(), sombra: e.tonos.sombra.toUpperCase() };
        for (const k of ['marco2', 'marco3', 'flecha', 'flechaSombra', 'flechaLetra', 'placaLetra', 'borde', 'bordeSi', 'incognita', 'incognitaBorde', 'acerto', 'acertoLetra']) if (HEX.test(e.tonos[k] ?? '')) ed.tonos[k] = e.tonos[k].toUpperCase();
    }
    // La forma del marco (PF, 17/12/2026): solo las que existen, y la cantidad de bastones, un número.
    if (e.marco && typeof e.marco === 'object' && ['liso', 'franja', 'franjas', 'bastones', 'banda', 'bandera'].includes(e.marco.forma)) {
        ed.marco = { forma: e.marco.forma, tres: e.marco.tres === true };
        if (numero(e.marco.cantidad) !== undefined) ed.marco.cantidad = Math.round(e.marco.cantidad);
        if (numero(e.marco.franjas) !== undefined) ed.marco.franjas = Math.round(e.marco.franjas);
        if (typeof e.marco.pais === 'string' && /^[\p{L} ]{1,40}$/u.test(e.marco.pais)) ed.marco.pais = e.marco.pais; // el país de la bandera
    }
    if (numero(e.opacidad) !== undefined) ed.opacidad = e.opacidad;
    else if (e.aclarar === false) ed.aclarar = false;
    const enc = encuadreLimpio(e.encuadre);
    if (enc) ed.encuadre = enc;
    const ids = new Set();
    for (const j of Array.isArray(e.jugadores) ? e.jugadores : []) {
        if (!j || typeof j !== 'object' || !ID.test(j.id ?? '') || ids.has(j.id)) continue;
        ids.add(j.id);
        const jug = {
            id: j.id,
            nombre: texto(j.nombre, 60),
            esc: (Array.isArray(j.esc) ? j.esc : []).slice(0, 12).map((s) => ({ club: texto(s?.club, 80), anios: texto(s?.anios, 40), src: srcLimpio(s?.src, e.id) }))
        };
        if (Number.isInteger(j.falta) && j.falta >= 0 && j.falta < jug.esc.length) jug.falta = j.falta;
        const est = j.estilo && typeof j.estilo === 'object' ? limpiarEdicion({ edicion: { id: 'x', nombre: 'x', tonos: j.estilo.tonos, marco: j.estilo.marco } })?.ed : null;
        // Su marco y sus colores: copiados de otra edición o elegidos a mano (`mano`: los grupos que son suyos).
        const mano = Array.isArray(j.estilo?.mano) ? ['marco', 'placa', 'flecha'].filter((g) => j.estilo.mano.includes(g)) : null;
        if (est && (est.tonos || est.marco) && (!mano || mano.length)) jug.estilo = { tonos: est.tonos, marco: est.marco ?? null, ...(mano ? { mano } : { desde: texto(j.estilo.desde, 40), nombre: texto(j.estilo.nombre, 40) }) };
        if (texto(j.monto, 24).trim()) jug.monto = texto(j.monto, 24).trim(); // el pase: lo que se pagó y el año
        if (texto(j.anio, 9).trim()) jug.anio = texto(j.anio, 9).trim();
        // ¿Dónde jugaron juntos? (PF, 20/12/2026): el segundo nombre, el encuadre de cada foto y el color del club.
        if (texto(j.nombre2, 60).trim()) jug.nombre2 = texto(j.nombre2, 60);
        for (const k of ['cuadro', 'cuadro2']) {
            const q = j[k];
            if (q && [q.x, q.y, q.z].every((v) => numero(v) !== undefined)) jug[k] = { x: Math.max(0, Math.min(1, q.x)), y: Math.max(0, Math.min(1, q.y)), z: Math.max(1, Math.min(4, q.z)), ...(numero(q.r) ? { r: Math.max(-45, Math.min(45, q.r)) } : {}) }; // r: el giro, en grados
        }
        if (HEX.test(j.color ?? '')) jug.color = j.color.toUpperCase();
        if (HEX.test(j.color2 ?? '')) jug.color2 = j.color2.toUpperCase(); // el segundo color del club (la letra del ¡ACERTÓ!)
        for (const k of ['placaColor', 'placaSombra', 'placaLetra']) if (HEX.test(j[k] ?? '')) jug[k] = j[k].toUpperCase(); // la placa del nombre de la pareja
        if (numero(j.opacidad) !== undefined) jug.opacidad = j.opacidad;
        else if (j.aclarar === false) jug.aclarar = false;
        const enc = encuadreLimpio(j.encuadre);
        if (enc) jug.encuadre = enc;
        // Cuánto se corrió la foto (PF, 17/12/2026) y su tamaño (z, PF, 21/12/2026): números chicos; los límites los
        // pone el dibujo.
        if (j.mover && numero(j.mover.x) !== undefined && numero(j.mover.y) !== undefined) jug.mover = { x: Math.max(-700, Math.min(700, Math.round(j.mover.x))), y: Math.max(-400, Math.min(400, Math.round(j.mover.y))), ...(numero(j.mover.z) !== undefined && j.mover.z !== 1 ? { z: Math.max(0.6, Math.min(2, j.mover.z)) } : {}) };
        ed.jugadores.push(jug);
    }
    const imagenes = {};
    if (x.imagenes && typeof x.imagenes === 'object') {
        for (const [clave, foto] of Object.entries(x.imagenes)) if (CLAVE_IMAGEN.test(clave) && typeof foto === 'string' && IMAGEN.test(foto)) imagenes[clave] = foto;
    }
    return { ed, imagenes };
}

// Un escudo: de las carpetas (escudos-pf/…, sin salirse de ahí) o subido («idb:falta:<edición>:escudo:<n>»).
function srcLimpio(src, edId) {
    if (typeof src !== 'string') return '';
    if (src.startsWith(`idb:falta:${edId}:escudo:`) && CLAVE_IMAGEN.test(src.slice(`idb:falta:${edId}:`.length))) return src;
    if (src.startsWith('escudos-pf/') && !src.includes('..') && !/[<>"'\\]/.test(src) && src.length < 300) return src;
    return '';
}

// La edición con otro id: cambia el «idb:falta:<viejo>:» de los escudos subidos por el del id nuevo.
export function conOtroId(ed, id) {
    const viejo = `idb:falta:${ed.id}:`;
    const nuevo = `idb:falta:${id}:`;
    return {
        ...ed,
        id,
        jugadores: ed.jugadores.map((j) => ({ ...j, esc: j.esc.map((s) => (s.src.startsWith(viejo) ? { ...s, src: nuevo + s.src.slice(viejo.length) } : s)) }))
    };
}

// «Colombianos (2)», «Colombianos (3)»…: el primero que no esté entre `nombres`.
export function nombreDeCopia(nombre, nombres) {
    const base = nombre.replace(/ \(\d+\)$/, '');
    for (let n = 2; ; n++) {
        const probar = `${base} (${n})`.slice(0, 40);
        if (!nombres.includes(probar)) return probar;
    }
}
