// Los formatos de categorías (Grande, Mediano, Chico; Leyenda, Ídolo, Crack; la grilla; Más grande o más chico; Mejor o peor; la
// pirámide): las fotos y las gráficas que se suben, su papelera y compartirlas.
// Es una parte de js/categorias.js, que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la base (js/categorias-base.js) y
// de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { ESCUDOS_PF } from './escudos-pf.js';
import { BANDERAS } from './banderas.js';
import { luminancia } from './placas.js';
import { fotosQueEmpiezan, borrarFoto, moverFoto, guardarFoto } from './rondas.js';
import { registrarEnPapelera } from './papelera.js';
import { entregar, nombreDeArchivo, preguntar } from './compartir.js';
import { DE_QUIEN, archivoDeFotos, leerFotos } from './fotos-archivo.js';
import { fotoConNombre } from './foto-nombre.js';
import { guardarNombre, guardarSubida } from './armar-grafica.js';
import { s, fotos, ponerFotos, app, srcDe, lindo, nombreDeGrafica, pantalla } from './categorias-base.js';

// ---------- Las fotos de los jugadores (Leyenda, Ídolo, Crack) ----------
// PF las sube desde acá: sus PNG de Canva, ya recortados en círculo y con el nombre. Quedan en el celular (en «fotos»,
// con clave 'lic:<id>'), achicadas a 1400 de lado como mucho. En la ronda va la imagen misma, así viaja con «Guardar en Archivos».
// La grilla de gráficas (#/grilla, js/grilla-video.js) usa lo mismo, con clave 'grilla:<id>' y dos gráficas por jugador:
// la de antes (`foto`) y la del SÍ (`foto2`, de un archivo con el mismo nombre y «-si» al final).
export const esJugadores = () => s?.tipo === 'jugadores';
export const esGrilla = () => s?.tipo === 'grilla';
// «Más grande o más chico» (#/escala, js/escala-video.js): como Grande, Mediano, Chico (clubes o selecciones), con el
// equipo del hincha (`propio`, que va en el círculo de la barra) y los colores de la barra (`tonos`).
export const esEscala = () => s?.formato === 'escala';
// Su estilo «Mejor o peor» (PF, 16/12/2026: «Independiente 2002, ¿mejor o peor que…?»): en vez de escudos de PF, las
// gráficas de PF (la del círculo y las de los rivales), que se suben como en Leyenda, Ídolo, Crack (clave 'escala:<id>'),
// y los botones MEJOR / IGUAL / PEOR. Los colores de la barra salen de la gráfica del círculo (o a mano).
export const esMejor = () => esEscala() && s?.estilo === 'mejor';
export const PALABRAS_MEJOR = ['MEJOR', 'IGUAL', 'PEOR'];
// «Pirámide» (PF, 16/12/2026: «¿Neymar entra en el top 100, 75, 50…?», js/piramide-video.js) es un formato aparte, con
// su motor (MOTOR_PIRAMIDE) y su dibujo; en el paso 1 comparte lo de subir gráficas con «Mejor o peor» (clave
// 'piramide:<id>'): los escalones se escriben (su nombre es el número), el jugador se elige en «El jugador» y los de
// arriba se suben y se tocan después de los escalones. Botones: SÍ / NO.
export const esPiramide = () => esEscala() && s?.estilo === 'piramide';
// Las palabras de los botones: las del tipo (GRANDE, MEDIANO, CHICO…), en la grilla SÍ / NO o RESPONDIÓ / NO SABE, y en
// «Más grande o más chico», MÁS GRANDE / IGUAL / MÁS CHICO.
export const palabrasJuego = () => (pantalla.M().palabrasDeBotones());
// Lo de «Más grande o más chico» que va en la ronda.
export const propioDe = () => (pantalla.M().propio());
// «Mejor o peor»: los colores de la placa con su nombre, si la lleva (js/grafica-nombre.js).
export const suPlaca = (n) => (pantalla.M().placaDeCadaUna && fotos.get(n)?.placa ? { placa: { ...fotos.get(n).placa } } : {});
// Los colores de la barra: los elegidos a mano; si no, en «Mejor o peor», los de la gráfica del círculo; si no, la placa.
export const tonosAhora = () => s.tonos ?? (pantalla.M().tonosPorDefecto());
// Los dos colores de una gráfica: la barra, del color con más presencia que no sea casi blanco ni gris; el círculo,
// blanco (o negro, si la barra es muy clara).
export function tonosDeImagen(srcImg) {
    return new Promise((ok) => {
        const im = new Image();
        im.onload = () => {
            try {
                const L = 48, c = document.createElement('canvas');
                c.width = c.height = L;
                const x = c.getContext('2d', { willReadFrequently: true });
                x.drawImage(im, 0, 0, L, L);
                const d = x.getImageData(0, 0, L, L).data;
                const cubos = new Map();
                for (let i = 0; i < d.length; i += 4) {
                    if (d[i + 3] < 200) continue;
                    const [r, g, b] = [d[i], d[i + 1], d[i + 2]];
                    const max = Math.max(r, g, b), min = Math.min(r, g, b);
                    if (max > 235 && min > 215) continue; // casi blanco
                    const sat = max ? (max - min) / max : 0;
                    if (sat < 0.3 || max < 40) continue; // gris o casi negro
                    const k = `${r >> 5},${g >> 5},${b >> 5}`;
                    const q = cubos.get(k) ?? { n: 0, r: 0, g: 0, b: 0 };
                    q.n++; q.r += r; q.g += g; q.b += b;
                    cubos.set(k, q);
                }
                const mejor = [...cubos.values()].sort((a, b) => b.n - a.n)[0];
                if (!mejor) return ok(null);
                const hex = (v) => Math.round(v).toString(16).padStart(2, '0');
                const barra = `#${hex(mejor.r / mejor.n)}${hex(mejor.g / mejor.n)}${hex(mejor.b / mejor.n)}`.toUpperCase();
                ok({ barra, circulo: luminancia(barra) > 0.7 ? '#111111' : '#FFFFFF' });
            } catch {
                ok(null);
            }
        };
        im.onerror = () => ok(null);
        im.src = srcImg;
    });
}
export async function calcularTonosAuto() {
    if (!pantalla.M().tonosDeLaGrafica) return;
    const p = propioDe(), aro = fotos.get(s.propio)?.aro?.colores;
    const color = aro?.find((c) => luminancia(c) < 0.8); // armada acá: el color de su aro (en una foto manda el pasto o el cielo)
    if (color) return void (s.tonosAuto = { barra: color, circulo: luminancia(color) > 0.7 ? '#111111' : '#FFFFFF' });
    s.tonosAuto = p?.src ? await tonosDeImagen(p.src) : null;
}
export function propioPorDefecto(carpeta, pais) {
    const lista = ESCUDOS_PF[carpeta] ?? [];
    return lista.find((n) => sinTildes(n) === sinTildes(pais ?? '')) ?? lista[0] ?? '';
}
export const extraEscala = () => (pantalla.M().extraDeLaBarra());
export const prefijo = () => (pantalla.M().prefijoDeFotos());
export async function cargarFotos() {
    ponerFotos(new Map((await fotosQueEmpiezan(prefijo())).map((f) => [f.clave, { foto: f.foto, foto2: f.foto2 ?? '', foto3: f.foto3 ?? '', foto4: f.foto4 ?? '', foto5: f.foto5 ?? '', nombre: f.nombre ?? 'Jugador', sinFoto: f.sinFoto === true, ...(f.placa ? { placa: f.placa } : {}), ...(f.aro ? { aro: f.aro } : {}) }])));
}

// ---------- La papelera y compartir las fotos (PF, 17/12/2026) ----------
// Esto es de lo guardado, no de cómo se juega: vale igual para cada formato que sube fotos, cada uno con las suyas
// (su prefijo). Al borrar una, la foto queda en su almacén con la clave 'papelera:…' (nadie la lee) y vuelve a la suya
// al recuperarla; las rondas ya guardadas tienen su propia copia.
registrarEnPapelera('foto', {
    rotulo: (it) => `${it.prefijo === 'lic:' ? 'Foto' : 'Gráfica'} de ${DE_QUIEN[it.prefijo] ?? 'un juego'}`,
    // Si mientras tanto llegó o se subió otro con el mismo nombre, no se recupera: quedarían dos iguales.
    recuperar: async (it) => {
        const guardada = (await fotosQueEmpiezan(it.guardada)).find((f) => f.clave === it.guardada);
        if (!guardada) return 'No se pudo recuperar: ya no está guardada.';
        const nombre = guardada.nombre ?? it.nombre;
        if ((await fotosQueEmpiezan(it.prefijo)).some((f) => sinTildes(f.nombre ?? '') === sinTildes(nombre)))
            return `Ya hay ${it.prefijo === 'lic:' ? 'un jugador' : 'una gráfica'} «${nombre}» en ${DE_QUIEN[it.prefijo] ?? 'ese juego'}. Si querés recuperar este, primero borrá el otro.`;
        return (await moverFoto(it.guardada, it.clave)) ? '' : 'No se pudo recuperar: ya no está guardada.';
    },
    borrar: (it) => Promise.all([borrarFoto(it.guardada), borrarFoto(`entera:${it.clave}`)]) // con la foto entera, si la tenía
});
export const queFotos = () => (pantalla.M().nombreDeLasFotos);
// Todas las de este formato, en un archivo (se arma con lo que ya está cargado: el iPhone solo deja abrir el menú de
// compartir enseguida del toque).
export function compartirFotos(decir) {
    const pre = prefijo();
    const dia = new Date().toISOString().slice(0, 10);
    try {
        const archivo = archivoDeFotos(pre, [...fotos.values()], nombreDeArchivo(`${DE_QUIEN[pre]} ${dia}`, 'Fotos'));
        entregar(archivo, decir, { que: `los ${queFotos()}`, donde: `${DE_QUIEN[pre]} › paso 1 › «Recibir ${queFotos()}»` });
    } catch (err) {
        decir(`No se pudo armar el archivo (${err?.message || err}). Mandale una captura de esto a Claude.`, true);
    }
}
// Los que llegan se suman. Si alguno ya está (el mismo nombre), pregunta una vez para todos: reemplazarlos o dejar los
// que había.
export async function recibirFotos(archivo, decir) {
    let datos;
    try {
        datos = leerFotos(await archivo.text());
    } catch (err) {
        return decir(err?.message || 'No se pudo abrir ese archivo.', true);
    }
    const pre = prefijo();
    if (datos.prefijo !== pre) return decir(`Este archivo es de ${DE_QUIEN[datos.prefijo]}: recibilo desde ahí, en su paso 1.`, true);
    const antes = new Map((await fotosQueEmpiezan(pre)).map((f) => [sinTildes(f.nombre ?? ''), f]));
    const repetidos = [...new Set(datos.fotos.map((f) => sinTildes(f.nombre)).filter((n) => antes.has(n)))];
    let que = 'reemplazar';
    if (repetidos.length) {
        const uno = repetidos.length === 1;
        const nombre = antes.get(repetidos[0]).nombre;
        que = await preguntar(app, uno ? `${nombre} ya está` : `${repetidos.length} ya están`, [
            ['reemplazar', 'Reemplazar', uno ? 'Queda la que llegó: la que tenías se pisa.' : 'Quedan las que llegaron: las que tenías se pisan.'],
            ['dejar', uno ? 'Dejar la mía' : 'Dejar las mías', `Se suman solo ${uno ? 'los demás' : 'los nuevos'}.`],
            ['cancelar', 'Cancelar', 'No se guarda nada.']
        ]);
        if (que === 'cancelar') return decir('No se guardó nada.');
    }
    let nuevos = 0, reemplazados = 0;
    const ahora = Date.now();
    try {
        for (const [k, f] of datos.fotos.entries()) {
            const ya = antes.get(sinTildes(f.nombre));
            if (ya && que === 'dejar') continue;
            const { foto, ...extra } = f;
            const clave = ya?.clave ?? `${pre}${ahora.toString(36)}${k}${Math.random().toString(36).slice(2, 6)}`;
            await guardarFoto(clave, foto, { ...extra, fecha: ya?.fecha ?? ahora + k });
            if (ya) reemplazados++;
            else {
                nuevos++;
                antes.set(sinTildes(f.nombre), { clave, fecha: ahora + k, nombre: f.nombre }); // si vino dos veces, la segunda pisa a la primera
            }
        }
    } catch {
        await cargarFotos();
        pantalla.repintar();
        return decir(`No hay lugar en este ${matchMedia('(pointer: fine)').matches ? 'equipo' : 'celular'} para guardar todo.${nuevos + reemplazados ? ` Quedaron ${nuevos + reemplazados}.` : ''} Liberá espacio y probá de nuevo.`, true);
    }
    await cargarFotos();
    pantalla.repintar();
    const n = nuevos + reemplazados;
    if (!n) return decir('No se guardó nada: ya los tenías a todos.');
    const partes = [[nuevos, 'nuevo', 'nuevos'], [reemplazados, 'reemplazado', 'reemplazados']].filter(([x]) => x).map(([x, uno, varios]) => `${x} ${x === 1 ? uno : varios}`);
    decir(`Listo: ${n === 1 ? 'llegó 1' : `llegaron ${n}`} (${partes.join(', ')}).`);
}
// Cada uno de la ronda. Con fotos lleva su clave (para guardar en el celular la foto que se ponga después, en la
// pantalla de marcar) y si todavía es solo el nombre; en la grilla, también la gráfica del SÍ.
export const itemDe = (n, k) => ({
    id: `e${k}`,
    nombre: nombreDe(n),
    src: src(n),
    ...(pantalla.M().datosDeLaSubida(n)),
    ...(pantalla.M().variasGraficas && fotos.get(n)?.foto2 ? { src2: fotos.get(n).foto2 } : {}),
    ...(pantalla.M().variasGraficas && fotos.get(n)?.foto3 ? { src3: fotos.get(n).foto3 } : {}),
    ...(pantalla.M().variasGraficas && fotos.get(n)?.foto4 ? { src4: fotos.get(n).foto4 } : {}),
    ...(pantalla.M().variasGraficas && fotos.get(n)?.foto5 ? { src5: fotos.get(n).foto5 } : {})
});

// En Rondas, «Traer lo que cambié», en los formatos de categorías. Las gráficas y los nombres, por la clave de cada uno (los
// escudos de las carpetas ya son los de ahora). Y lo del paso 1 (la placa, los colores, el título), solo si ahí siguen
// elegidos los mismos (la mitad o más): si no, el paso 1 es de otro video. Las marcas no se tocan.
export function mismosDelPaso1(r, e, cual) {
    const estan = new Set(e.juego);
    return r.items.length > 0 && r.items.filter((it) => estan.has(cual(it))).length * 2 >= r.items.length;
}
async function graficasDeAhora(r) {
    const una = r.items.map((it) => it.clave).find((k) => typeof k === 'string' && k.includes(':'));
    if (!una) return { items: r.items, presentacion: r.presentacion ?? [], porNombre: new Map() };
    const guardadas = await fotosQueEmpiezan(una.slice(0, una.indexOf(':') + 1));
    const suya = new Map(guardadas.map((f) => [f.clave, f]));
    const cambio = new Map(); // la imagen que tenía → la de ahora (la presentación va por la imagen)
    const items = r.items.map((it) => {
        const f = suya.get(it.clave);
        if (!f) return it;
        const { sinFoto, placa: _p, ...resto } = it;
        const quedaLaDeLaRonda = f.sinFoto === true && !sinFoto; // acá ya tenía foto y en el paso 1 está solo el nombre
        const src = quedaLaDeLaRonda ? it.src : f.foto ?? it.src;
        if (src !== it.src) cambio.set(it.src, src);
        const mas = pantalla.motorDeRonda(r).masGraficas(f);
        return { ...resto, nombre: f.nombre ?? it.nombre, src, ...(f.sinFoto === true && !quedaLaDeLaRonda ? { sinFoto: true } : {}), ...(pantalla.motorDeRonda(r).placaDeCadaUna && (quedaLaDeLaRonda ? it.placa : f.placa) ? { placa: quedaLaDeLaRonda ? it.placa : f.placa } : {}), ...mas };
    });
    return { items, presentacion: (r.presentacion ?? []).map((x) => cambio.get(x) ?? x), porNombre: new Map(guardadas.map((f) => [f.nombre, f])) };
}
export async function aspectoDeCategorias(r) {
    const { items, presentacion, porNombre } = await graficasDeAhora(r);
    const cambios = { items, presentacion };
    const porClave = (it) => it.clave;
    const porEscudo = (e) => {
        const nombre = new Map((ESCUDOS_PF[e.carpeta] ?? []).map((n) => [srcDe(e.carpeta, n), n]));
        return (it) => nombre.get(it.src);
    };
    // La gráfica del círculo («Mejor o peor») o la del jugador (la pirámide), por su nombre.
    const suya = r.propio && porNombre.get(r.propio.nombre);
    if (suya?.foto) cambios.propio = { ...r.propio, src: suya.foto, ...(pantalla.motorDeRonda(r).placaDeCadaUna ? { placa: suya.placa } : {}) };
    await pantalla.motorDeRonda(r).delPaso1(r, cambios, { porClave, porEscudo });
    return cambios;
}

export async function agregarPorNombre(nombre) {
    try {
        if (pantalla.M().seArman) {
            const clave = await guardarNombre(nombre);
            await cargarFotos();
            s.juego.push(clave);
            s.aviso = '';
            pantalla.repintar();
            return document.getElementById('cat-nombre-texto')?.focus();
        }
        const clave = `${prefijo()}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        const antes = await antesDe(nombre); // si hay bandera o escudo con ese nombre, con su imagen
        await guardarFoto(clave, antes.foto, { nombre: delCatalogo(nombre)?.nombre ?? nombre, fecha: Date.now(), ...(antes.sinFoto ? { sinFoto: true } : {}) });
        await cargarFotos();
        s.juego.push(clave); // se suma ya elegido, al final
        s.aviso = '';
    } catch {
        s.aviso = 'No se pudo guardar el nombre en este navegador.';
    }
    pantalla.repintar();
    document.getElementById('cat-nombre-texto')?.focus();
}
// El buscador del paso 1: esconde las tarjetas que no tienen lo escrito en el nombre (sin tildes ni mayúsculas).
export function filtrar() {
    const q = sinTildes(s?.busca ?? '');
    let hay = 0;
    for (const b of document.querySelectorAll('.cat-escudos > button')) {
        const ver = !q || sinTildes(b.querySelector('small')?.firstChild?.textContent ?? '').includes(q);
        b.hidden = !ver;
        if (ver) hay++;
    }
    const nada = document.querySelector('.cat-nada');
    if (nada) nada.hidden = hay > 0;
}
// Lo que trae PF Cancha para tocar sin subir nada, en la grilla: las banderas de banderas/ (por país) y los escudos de
// PF de la carpeta elegida (por equipo). Al tocar uno se guarda como una gráfica más de ese estilo (la de antes), así
// después le llegan las del jugador por el nombre («Brasil-si.png»), igual que si se hubiera subido.
export function catalogo() {
    if (!pantalla.M().conCatalogo) return [];
    if (s.estilo === 'pais') return BANDERAS.map((n) => ({ nombre: n, src: encodeURI(`banderas/${n}.webp`) }));
    if (s.estilo === 'equipo') return (ESCUDOS_PF[s.carpeta] ?? []).map((n) => ({ nombre: lindo(n), src: srcDe(s.carpeta, n) }));
    return [];
}
export const claveDeNombre = (nombre) => [...fotos.entries()].find(([, f]) => sinTildes(f.nombre) === sinTildes(nombre))?.[0];
export const delCatalogo = (nombre) => catalogo().find((c) => sinTildes(c.nombre) === sinTildes(nombre));
function comoDato(url) {
    return fetch(url).then((r) => {
        if (!r.ok) throw new Error('no está');
        return r.blob();
    }).then((b) => new Promise((ok, mal) => {
        const fr = new FileReader();
        fr.onload = () => ok(fr.result);
        fr.onerror = mal;
        fr.readAsDataURL(b);
    }));
}
// La gráfica de antes para un nombre nuevo: la del catálogo, si está; si no, el círculo con el nombre.
async function antesDe(nombre) {
    const c = delCatalogo(nombre);
    if (c) {
        try {
            return { foto: await comoDato(c.src), sinFoto: false };
        } catch {
            /* sin señal y sin guardar: el círculo */
        }
    }
    return { foto: await fotoConNombre(nombre), sinFoto: true };
}
// Los que están solo con el nombre y tienen bandera o escudo en el catálogo pasan a tener su imagen (por ejemplo, un
// país escrito a mano antes de que estuvieran las banderas).
export async function completarConCatalogo() {
    if (!catalogo().length) return;
    let cambio = false;
    for (const [clave, f] of fotos) {
        if (!f.sinFoto || !delCatalogo(f.nombre)) continue;
        const { foto, sinFoto } = await antesDe(f.nombre);
        if (sinFoto) continue;
        const { clave: _c, foto: _f, sinFoto: _s, ...resto } = (await fotosQueEmpiezan(clave)).find((x) => x.clave === clave) ?? {};
        await guardarFoto(clave, foto, { ...resto, nombre: f.nombre });
        cambio = true;
    }
    if (cambio) await cargarFotos();
}
// Tocar uno del catálogo: si no estaba, se suma con su gráfica; si estaba solo con el nombre, se le pone; y queda
// elegido. Si ya estaba elegido, sale (como cualquier otro).
export async function tocarCatalogo(nombre) {
    const ya = claveDeNombre(nombre);
    if (ya && s.juego.includes(ya)) {
        s.juego.splice(s.juego.indexOf(ya), 1);
        s.presentacion = s.presentacion.filter((n) => s.juego.indexOf(n) > 0);
        return pantalla.repintar();
    }
    try {
        let clave = ya;
        if (!ya || fotos.get(ya).sinFoto) {
            const { foto, sinFoto } = await antesDe(nombre);
            if (ya) {
                const { clave: _c, foto: _f, sinFoto: _s, ...resto } = (await fotosQueEmpiezan(ya)).find((x) => x.clave === ya) ?? {};
                await guardarFoto(ya, foto, { ...resto, nombre: fotos.get(ya).nombre, ...(sinFoto ? { sinFoto } : {}) });
            } else {
                clave = `${prefijo()}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
                await guardarFoto(clave, foto, { nombre: delCatalogo(nombre)?.nombre ?? nombre, fecha: Date.now(), ...(sinFoto ? { sinFoto } : {}) });
            }
            await cargarFotos();
        }
        s.juego.push(clave);
        s.aviso = '';
    } catch {
        s.aviso = 'No se pudo guardar en este navegador.';
    }
    pantalla.repintar();
}
// Lo que se elige: en clubes y selecciones, los nombres de los escudos de la carpeta; en jugadores, las claves de las fotos.
export const opciones = () => (pantalla.M().losQueHay());
export const src = (n) => (pantalla.M().imagenDe(n));
export const nombreDe = (n) => (pantalla.M().nombreDeUno(n));
// En la grilla, lo que se pregunta depende del estilo: jugadores, países o equipos.
export const palabrasDelTipo = () => (pantalla.M().comoSeDice());

// recortar: con gráficas (Mejor o peor, la pirámide), se le saca el aire transparente de alrededor, así todas quedan del
// mismo tamaño aunque el PNG venga con márgenes.
const LADO_MAX = 1400;
export const achicarGrafica = (archivo, recortar) => achicarFoto(archivo, recortar); // para js/armar-grafica.js
export function achicarFoto(archivo, recortar = false) {
    return new Promise((ok, mal) => {
        const url = URL.createObjectURL(archivo);
        const im = new Image();
        im.onload = () => {
            let [sx, sy, sw, sh] = [0, 0, im.naturalWidth, im.naturalHeight];
            if (recortar) {
                const k = Math.min(1, 400 / Math.max(sw, sh)); // se mira en chico
                const m = document.createElement('canvas');
                m.width = Math.max(1, Math.round(sw * k));
                m.height = Math.max(1, Math.round(sh * k));
                const mc = m.getContext('2d', { willReadFrequently: true });
                mc.drawImage(im, 0, 0, m.width, m.height);
                const d = mc.getImageData(0, 0, m.width, m.height).data;
                let x0 = m.width, y0 = m.height, x1 = -1, y1 = -1;
                for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) if (d[(y * m.width + x) * 4 + 3] > 12) {
                    if (x < x0) x0 = x;
                    if (x > x1) x1 = x;
                    if (y < y0) y0 = y;
                    if (y > y1) y1 = y;
                }
                if (x1 >= 0) {
                    sx = Math.max(0, Math.floor((x0 - 1) / k));
                    sy = Math.max(0, Math.floor((y0 - 1) / k));
                    sw = Math.min(im.naturalWidth, Math.ceil((x1 + 2) / k)) - sx;
                    sh = Math.min(im.naturalHeight, Math.ceil((y1 + 2) / k)) - sy;
                }
            }
            // Hasta 1400 de lado (PF diseña en 1080 × 1080 y exporta en 3375 × 3375, 16/12/2026): lo más grande que se
            // dibuja una gráfica es la de la grilla agrandada, hasta 700 de 1080, que en el video en 4K son 1400 px.
            const e = Math.min(1, LADO_MAX / Math.max(sw, sh));
            const c = document.createElement('canvas');
            c.width = Math.round(sw * e);
            c.height = Math.round(sh * e);
            const cc = c.getContext('2d');
            cc.imageSmoothingQuality = 'high'; // de 3375 a 1400, en un paso: que no quede serruchada
            cc.drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height);
            URL.revokeObjectURL(url);
            const webp = c.toDataURL('image/webp', 0.92);
            ok(webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/png'));
        };
        im.onerror = () => {
            URL.revokeObjectURL(url);
            mal(new Error('No se pudo abrir esa imagen.'));
        };
        im.src = url;
    });
}
// En la grilla, un archivo que termina en «-si» (o « si», «_si») es la gráfica del SÍ del jugador del mismo nombre: si
// ya está, se le suma; si no, se crea con el círculo del nombre como gráfica de antes, hasta que llegue la suya.
const SEGUNDA = /[\s_-]+s[ií]$/i;
// Y con RESPONDIÓ / NO SABE, «-si2», «-si3» y «-si4» son el segundo, el tercero y el cuarto que nombró para ese país:
// Brasil.png la bandera, Brasil-si.png el primero que nombró, Brasil-si2.png el segundo… (van en foto3, foto4 y foto5).
const TERCERA = /[\s_-]+s[ií][\s_-]*([2-4])$/i;
const esTercera = (base) => pantalla.M().variasGraficas && s.botones === 'respondio' && TERCERA.test(base);
const campoDe = (base) => `foto${Number(TERCERA.exec(base)[1]) + 1}`;
export const sinTildes = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export async function subirFotos(archivos, { pintar = true } = {}) {
    let fallaron = 0;
    if (pantalla.M().seArman) {
        // Cada una se arma sola: el círculo con los colores de su equipo y el nombre abajo (un PNG ya hecho va como está). Si
        // ya estaba con ese nombre y sin foto, es la suya.
        for (const [k, archivo] of [...archivos].entries()) try {
            const nombre = nombreDeGrafica(archivo.name), ya = [...fotos.entries()].find(([, f]) => f.sinFoto && nombre && sinTildes(f.nombre) === sinTildes(nombre));
            await guardarSubida(archivo, { nombre, ya: ya ? (await fotosQueEmpiezan(ya[0])).find((x) => x.clave === ya[0]) : null, fecha: Date.now() + k });
        } catch {
            fallaron++;
        }
        await cargarFotos();
        s.aviso = fallaron ? `No se pudo${fallaron === 1 ? ' abrir una imagen' : `ieron abrir ${fallaron} imágenes`}.` : '';
        if (pintar) pantalla.repintar();
        return;
    }
    // Primero las de antes, después las del SÍ (así se emparejan aunque vengan mezcladas).
    const lista = [...archivos].map((archivo) => ({ archivo, base: archivo.name.replace(/\.[^.]+$/, '').trim() || 'Jugador' }));
    const orden = (base) => (esTercera(base) ? 2 : pantalla.M().variasGraficas && SEGUNDA.test(base) ? 1 : 0);
    lista.sort((a, b) => orden(a.base) - orden(b.base));
    for (const [k, { archivo, base }] of lista.entries()) {
        try {
            const foto = await achicarFoto(archivo, pantalla.M().graficasRecortadas);
            if (esTercera(base)) {
                const nombre = base.replace(TERCERA, '').trim() || 'Jugador';
                await cargarFotos();
                const ya = [...fotos.entries()].find(([, f]) => sinTildes(f.nombre) === sinTildes(nombre));
                if (ya) {
                    const [clave, f] = ya;
                    const { foto: f1, ...resto } = (await fotosQueEmpiezan(clave)).find((x) => x.clave === clave) ?? {};
                    await guardarFoto(clave, f1 ?? f.foto, { ...resto, nombre: f.nombre, [campoDe(base)]: foto });
                } else {
                    const clave = `${prefijo()}${Date.now().toString(36)}${k}${Math.random().toString(36).slice(2, 6)}`;
                    const antes = await antesDe(nombre);
                    await guardarFoto(clave, antes.foto, { nombre: delCatalogo(nombre)?.nombre ?? nombre, fecha: Date.now() + k, ...(antes.sinFoto ? { sinFoto: true } : {}), [campoDe(base)]: foto });
                }
                continue;
            }
            if (pantalla.M().variasGraficas && SEGUNDA.test(base)) {
                const nombre = base.replace(SEGUNDA, '').trim() || 'Jugador';
                await cargarFotos();
                const ya = [...fotos.entries()].find(([, f]) => sinTildes(f.nombre) === sinTildes(nombre));
                if (ya) {
                    const [clave, f] = ya;
                    const { foto: f1, ...resto } = (await fotosQueEmpiezan(clave)).find((x) => x.clave === clave) ?? {};
                    await guardarFoto(clave, f1 ?? f.foto, { ...resto, nombre: f.nombre, foto2: foto });
                } else {
                    const clave = `${prefijo()}${Date.now().toString(36)}${k}${Math.random().toString(36).slice(2, 6)}`;
                    const antes = await antesDe(nombre);
                    await guardarFoto(clave, antes.foto, { nombre: delCatalogo(nombre)?.nombre ?? nombre, fecha: Date.now() + k, ...(antes.sinFoto ? { sinFoto: true } : {}), foto2: foto });
                }
                continue;
            }
            if (pantalla.M().cambiaLaDeAntes) {
                // Si ya estaba (por ejemplo, con solo el nombre), se le cambia la gráfica de antes.
                await cargarFotos();
                const ya = [...fotos.entries()].find(([, f]) => sinTildes(f.nombre) === sinTildes(base));
                if (ya) {
                    const [clave, f] = ya;
                    const { foto: _vieja, sinFoto: _sin, ...resto } = (await fotosQueEmpiezan(clave)).find((x) => x.clave === clave) ?? {};
                    await guardarFoto(clave, foto, { ...resto, nombre: f.nombre });
                    continue;
                }
            }
            const clave = `${prefijo()}${Date.now().toString(36)}${k}${Math.random().toString(36).slice(2, 6)}`;
            await guardarFoto(clave, foto, { nombre: base, fecha: Date.now() + k });
        } catch {
            fallaron++;
        }
    }
    await cargarFotos();
    s.aviso = fallaron ? `No se pudo${fallaron === 1 ? ' abrir una imagen' : `ieron abrir ${fallaron} imágenes`}.` : '';
    if (pintar) pantalla.repintar(); // desde la pantalla del video, no: se queda ahí
}
