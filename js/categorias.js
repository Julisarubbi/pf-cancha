// Grande, Mediano, Chico desde el video de la cámara (en la compu, o en el celular con el video ya grabado), o en la
// cancha, con el celular como control mientras la cámara graba (js/categorias-cancha.js).
// #/categorias, en dos pasos:
//   1. Se elige el tipo (clubes o selecciones), de qué carpeta salen los escudos, la placa (los colores de qué país) y
//      los escudos del juego, en el orden en que se le preguntaron al hincha; después, cuáles de esos pueden pasar en la
//      presentación (los mismos clubes del juego; el primero no, porque entra último y se queda).
//   2. Se carga el video y, mirándolo con la gráfica encima, se toca 1, 2 o 3 cuando el hincha dice la categoría de
//      cada escudo. Al terminar se guarda como ronda (con el audio del video) y se abre en la pantalla de marcar,
//      para ajustar y armar el video limpio en 4K con fondo magenta.
// Lo elegido en el paso 1 queda en el celular (pfc:categorias). El video no se guarda: solo su audio, desde un rato
// antes de la presentación hasta un rato después de la última respuesta.

import { htmlVelocidad, ponerVelocidad, cambiarVelocidad } from './velocidad.js';
import { ESCUDOS_PF } from './escudos-pf.js';
import { BANDERAS } from './banderas.js';
import { elegirColoresDe, paletaDe, htmlTomarColores, prepararTomarColores } from './colores-de.js';
import { PALABRAS, paisesConPlaca, placaDe, luminancia } from './placas.js';
import { T, seg, entraPrimero, RENOMBRADOS } from './motor-magenta.js';
import { ritmoDe, cuadrosDeRonda, cuadrosDelArchivo } from './cuadros.js';
import { dibujarCategorias, prepararCategorias, ENCUADRE, tiempos, minimoRespuesta, maximoRespuesta, limitesPresentacion, cuantosPasan, ESPERA } from './categorias-video.js';
import { guardarRonda, comprimirAudio, guardarFoto, borrarFoto, fotosQueEmpiezan, moverFoto, leerAudioDeArchivo } from './rondas.js';
import { ReproductorSonido } from './reproductor-sonido.js';
import { recordarCamara } from './camara.js';
import { campoDeVideo } from './elegir-video.js';
import { registrarEnPapelera, aLaPapelera, recuperarItem, avisarBorrado, DIAS_EN_PAPELERA } from './papelera.js';
import { entregar, notaEn, nombreDeArchivo, preguntar } from './compartir.js';
import { archivoDeFotos, leerFotos, DE_QUIEN } from './fotos-archivo.js';
import { pantallaCancha, salirDeCancha } from './categorias-cancha.js';
import * as GR from './grilla-video.js';
import * as ES from './escala-video.js';
import * as PI from './piramide-video.js';
import { fotoConNombre } from './foto-nombre.js';
import { pintarPlaca } from './grafica-nombre.js';
import { guardarSubida, guardarNombre, ponerNombres, graficaGuardada } from './armar-grafica.js';

const CLAVE = 'pfc:categorias';
const CLAVE_ENCUADRE = 'pfc:categorias:encuadre'; // tamaño y altura de la gráfica, los últimos que se usaron
function leerEncuadre() {
    try {
        const e = JSON.parse(localStorage.getItem(CLAVE_ENCUADRE) || 'null');
        const k = Number(e?.escala), y = Number(e?.posY);
        return {
            escala: Number.isFinite(k) ? Math.max(ENCUADRE.escala.min, Math.min(ENCUADRE.escala.max, k)) : 1,
            posY: Number.isFinite(y) ? Math.max(ENCUADRE.posY.min, Math.min(ENCUADRE.posY.max, y)) : 0
        };
    } catch {
        return { escala: 1, posY: 0 };
    }
}
function guardarEncuadre(e) {
    try {
        localStorage.setItem(CLAVE_ENCUADRE, JSON.stringify(e));
    } catch {
        /* queda solo mientras se está en la pantalla */
    }
}
const MARGEN = 6; // segundos de audio que se guardan antes de la presentación y después de la última respuesta
const PESADO = 1.5e9; // desde acá, puede que el navegador no llegue a leerle el audio al video

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const iconoPlay = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>';
const iconoPausa = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
const seg1 = (s) => `${(Math.round(s * 10) / 10).toLocaleString('es-AR')} s`;
const pesoTexto = (b) => (b >= 1e9 ? `${(b / 1e9).toLocaleString('es-AR', { maximumFractionDigits: 1 })} GB` : `${Math.round(b / 1e6)} MB`);

// «UNIVERSITARIO DE VINTO» → «Universitario de Vinto»; las siglas de dos letras quedan en mayúscula: «GV San José»,
// «Toronto FC». «La» y «El» van como nombre: «Unión La Calera».
const CHICAS = new Set(['de', 'del', 'y', 'da', 'do', 'das', 'dos']);
const PALABRAS_CORTAS = new Set(['al', 'fe', 'le', 'ñu', 'st', 'la', 'el']); // de dos letras, pero no son siglas
const ESPECIALES = { 'LA GALAXY': 'LA Galaxy' };
export const lindo = (n) => ESPECIALES[n] ?? n.toLocaleLowerCase('es').split(' ').map((w, i) => {
    if (CHICAS.has(w) && i) return w;
    if (w.length <= 2 && !CHICAS.has(w) && !PALABRAS_CORTAS.has(w)) return w.toLocaleUpperCase('es');
    return w.charAt(0).toLocaleUpperCase('es') + w.slice(1);
}).join(' ');
const srcDe = (carpeta, nombre) => encodeURI(`escudos-pf/${carpeta}/${nombre}.webp`);
const TIPOS = [['clubes', 'Clubes'], ['selecciones', 'Selecciones'], ['jugadores', 'Jugadores']];

// ---------- Las fotos de los jugadores (Leyenda, Ídolo, Crack) ----------
// PF las sube desde acá: sus PNG de Canva, ya recortados en círculo y con el nombre. Quedan en el celular (en «fotos»,
// con clave 'lic:<id>'), achicadas a 1400 de lado como mucho. En la ronda va la imagen misma, así viaja con «Guardar en Archivos».
// La grilla de gráficas (#/grilla, js/grilla-video.js) usa lo mismo, con clave 'grilla:<id>' y dos gráficas por jugador:
// la de antes (`foto`) y la del SÍ (`foto2`, de un archivo con el mismo nombre y «-si» al final).
let fotos = new Map(); // clave → { foto, foto2?, foto3?, nombre, sinFoto? } (foto3: en RESPONDIÓ, el segundo que nombró)
const esJugadores = () => s?.tipo === 'jugadores';
const esGrilla = () => s?.tipo === 'grilla';
// «Más grande o más chico» (#/escala, js/escala-video.js): como Grande, Mediano, Chico (clubes o selecciones), con el
// equipo del hincha (`propio`, que va en el círculo de la barra) y los colores de la barra (`tonos`).
const esEscala = () => s?.formato === 'escala';
// Su estilo «Mejor o peor» (PF, 16/12/2026: «Independiente 2002, ¿mejor o peor que…?»): en vez de escudos de PF, las
// gráficas de PF (la del círculo y las de los rivales), que se suben como en Leyenda, Ídolo, Crack (clave 'escala:<id>'),
// y los botones MEJOR / IGUAL / PEOR. Los colores de la barra salen de la gráfica del círculo (o a mano).
const esMejor = () => esEscala() && s?.estilo === 'mejor';
const PALABRAS_MEJOR = ['MEJOR', 'IGUAL', 'PEOR'];
// «Pirámide» (PF, 16/12/2026: «¿Neymar entra en el top 100, 75, 50…?», js/piramide-video.js) es un formato aparte, con
// su motor (MOTOR_PIRAMIDE) y su dibujo; en el paso 1 comparte lo de subir gráficas con «Mejor o peor» (clave
// 'piramide:<id>'): los escalones se escriben (su nombre es el número), el jugador se elige en «El jugador» y los de
// arriba se suben y se tocan después de los escalones. Botones: SÍ / NO.
const esPiramide = () => esEscala() && s?.estilo === 'piramide';
const conGraficas = () => esMejor() || esPiramide();
// Las palabras de los botones: las del tipo (GRANDE, MEDIANO, CHICO…), en la grilla SÍ / NO o RESPONDIÓ / NO SABE, y en
// «Más grande o más chico», MÁS GRANDE / IGUAL / MÁS CHICO.
const palabrasJuego = () => (esGrilla() ? GR.botonesDe({ botones: s.botones }) : esPiramide() ? PI.palabrasDe({}) : esMejor() ? PALABRAS_MEJOR : esEscala() ? ES.palabrasDe({ tipo: s.tipo }) : PALABRAS[s.tipo]);
// Lo de «Más grande o más chico» que va en la ronda.
const propioDe = () => (conGraficas()
    ? (fotos.get(s.propio) ? { nombre: fotos.get(s.propio).nombre, src: fotos.get(s.propio).foto, ...suPlaca(s.propio) } : null)
    : s.propio ? { nombre: lindo(s.propio), src: srcDe(s.carpeta, s.propio) } : null);
// «Mejor o peor»: los colores de la placa con su nombre, si la lleva (js/grafica-nombre.js).
const suPlaca = (n) => (esMejor() && fotos.get(n)?.placa ? { placa: { ...fotos.get(n).placa } } : {});
// Los colores de la barra: los elegidos a mano; si no, en «Mejor o peor», los de la gráfica del círculo; si no, la placa.
const tonosAhora = () => s.tonos ?? (esMejor() ? s.tonosAuto ?? { barra: '#111111', circulo: '#FFFFFF' } : null);
// Los dos colores de una gráfica: la barra, del color con más presencia que no sea casi blanco ni gris; el círculo,
// blanco (o negro, si la barra es muy clara).
function tonosDeImagen(srcImg) {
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
async function calcularTonosAuto() {
    if (!esMejor()) return;
    const p = propioDe(), aro = fotos.get(s.propio)?.aro?.colores;
    const color = aro?.find((c) => luminancia(c) < 0.8); // armada acá: el color de su aro (en una foto manda el pasto o el cielo)
    if (color) return void (s.tonosAuto = { barra: color, circulo: luminancia(color) > 0.7 ? '#111111' : '#FFFFFF' });
    s.tonosAuto = p?.src ? await tonosDeImagen(p.src) : null;
}
function propioPorDefecto(carpeta, pais) {
    const lista = ESCUDOS_PF[carpeta] ?? [];
    return lista.find((n) => sinTildes(n) === sinTildes(pais ?? '')) ?? lista[0] ?? '';
}
const extraEscala = () => (esPiramide()
    ? { propio: propioDe(), estilo: 'piramide', ...(s.tonos ? { tonos: PI.tonosDe({ tonos: s.tonos }) } : {}) }
    : { propio: propioDe(), ...(tonosAhora() ? { tonos: { ...tonosAhora() } } : {}), ...(esMejor() ? { estilo: 'mejor' } : {}) });
const conFotos = () => esJugadores() || esGrilla() || conGraficas();
const prefijo = () => (esGrilla() ? estiloGrilla().prefijo : esPiramide() ? 'piramide:' : esMejor() ? 'escala:' : 'lic:');
async function cargarFotos() {
    fotos = new Map((await fotosQueEmpiezan(prefijo())).map((f) => [f.clave, { foto: f.foto, foto2: f.foto2 ?? '', foto3: f.foto3 ?? '', foto4: f.foto4 ?? '', foto5: f.foto5 ?? '', nombre: f.nombre ?? 'Jugador', sinFoto: f.sinFoto === true, ...(f.placa ? { placa: f.placa } : {}), ...(f.aro ? { aro: f.aro } : {}) }]));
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
const queFotos = () => (esJugadores() ? 'jugadores' : 'gráficas');
// Todas las de este formato, en un archivo (se arma con lo que ya está cargado: el iPhone solo deja abrir el menú de
// compartir enseguida del toque).
function compartirFotos(decir) {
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
async function recibirFotos(archivo, decir) {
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
        repintar();
        return decir(`No hay lugar en este ${matchMedia('(pointer: fine)').matches ? 'equipo' : 'celular'} para guardar todo.${nuevos + reemplazados ? ` Quedaron ${nuevos + reemplazados}.` : ''} Liberá espacio y probá de nuevo.`, true);
    }
    await cargarFotos();
    repintar();
    const n = nuevos + reemplazados;
    if (!n) return decir('No se guardó nada: ya los tenías a todos.');
    const partes = [[nuevos, 'nuevo', 'nuevos'], [reemplazados, 'reemplazado', 'reemplazados']].filter(([x]) => x).map(([x, uno, varios]) => `${x} ${x === 1 ? uno : varios}`);
    decir(`Listo: ${n === 1 ? 'llegó 1' : `llegaron ${n}`} (${partes.join(', ')}).`);
}
// Cada uno de la ronda. Con fotos lleva su clave (para guardar en el celular la foto que se ponga después, en la
// pantalla de marcar) y si todavía es solo el nombre; en la grilla, también la gráfica del SÍ.
const itemDe = (n, k) => ({
    id: `e${k}`,
    nombre: nombreDe(n),
    src: src(n),
    ...(conFotos() ? { clave: n, ...(fotos.get(n)?.sinFoto ? { sinFoto: true } : {}), ...suPlaca(n) } : {}),
    ...(esGrilla() && fotos.get(n)?.foto2 ? { src2: fotos.get(n).foto2 } : {}),
    ...(esGrilla() && fotos.get(n)?.foto3 ? { src3: fotos.get(n).foto3 } : {}),
    ...(esGrilla() && fotos.get(n)?.foto4 ? { src4: fotos.get(n).foto4 } : {}),
    ...(esGrilla() && fotos.get(n)?.foto5 ? { src5: fotos.get(n).foto5 } : {})
});

// En Rondas, «Traer lo que cambié», en los formatos de categorías. Las gráficas y los nombres, por la clave de cada uno (los
// escudos de las carpetas ya son los de ahora). Y lo del paso 1 (la placa, los colores, el título), solo si ahí siguen
// elegidos los mismos (la mitad o más): si no, el paso 1 es de otro video. Las marcas no se tocan.
function mismosDelPaso1(r, e, cual) {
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
        const mas = r.juego === 'grilla' ? Object.fromEntries([2, 3, 4, 5].filter((n) => f[`foto${n}`]).map((n) => [`src${n}`, f[`foto${n}`]])) : {};
        return { ...resto, nombre: f.nombre ?? it.nombre, src, ...(f.sinFoto === true && !quedaLaDeLaRonda ? { sinFoto: true } : {}), ...(r.estilo === 'mejor' && (quedaLaDeLaRonda ? it.placa : f.placa) ? { placa: quedaLaDeLaRonda ? it.placa : f.placa } : {}), ...mas };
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
    if (suya?.foto) cambios.propio = { ...r.propio, src: suya.foto, ...(r.estilo === 'mejor' ? { placa: suya.placa } : {}) };
    if (r.juego === 'categorias') {
        const e = leer(CLAVE);
        if (e.tipo === r.tipo && mismosDelPaso1(r, e, r.tipo === 'jugadores' ? porClave : porEscudo(e))) cambios.pais = e.pais;
    } else if (r.juego === 'grilla') {
        const estilo = Object.keys(ESTILOS_GRILLA).find((k) => r.items.some((it) => it.clave?.startsWith(ESTILOS_GRILLA[k].prefijo)));
        const e = estilo ? leerGrilla(estilo) : null;
        if (e && mismosDelPaso1(r, e, porClave)) cambios.titulo = e.titulo;
    } else if (r.juego === 'piramide') {
        const e = leerEscala('piramide');
        if (mismosDelPaso1(r, e, porClave)) cambios.tonos = e.tonos ? PI.tonosDe({ tonos: e.tonos }) : undefined;
    } else if (r.estilo === 'mejor') {
        const e = leerEscala('mejor');
        const src = (cambios.propio ?? r.propio)?.src;
        if (mismosDelPaso1(r, e, porClave)) cambios.tonos = e.tonos ?? (src ? await tonosDeImagen(src) : null) ?? { barra: '#111111', circulo: '#FFFFFF' };
    } else {
        const e = leerEscala('escudos');
        if (mismosDelPaso1(r, e, porEscudo(e))) Object.assign(cambios, { pais: e.pais, tonos: e.tonos ?? undefined });
    }
    return cambios;
}

async function agregarPorNombre(nombre) {
    try {
        if (esMejor()) {
            const clave = await guardarNombre(nombre);
            await cargarFotos();
            s.juego.push(clave);
            s.aviso = '';
            repintar();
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
    repintar();
    document.getElementById('cat-nombre-texto')?.focus();
}
// El buscador del paso 1: esconde las tarjetas que no tienen lo escrito en el nombre (sin tildes ni mayúsculas).
function filtrar() {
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
function catalogo() {
    if (!esGrilla()) return [];
    if (s.estilo === 'pais') return BANDERAS.map((n) => ({ nombre: n, src: encodeURI(`banderas/${n}.webp`) }));
    if (s.estilo === 'equipo') return (ESCUDOS_PF[s.carpeta] ?? []).map((n) => ({ nombre: lindo(n), src: srcDe(s.carpeta, n) }));
    return [];
}
const claveDeNombre = (nombre) => [...fotos.entries()].find(([, f]) => sinTildes(f.nombre) === sinTildes(nombre))?.[0];
const delCatalogo = (nombre) => catalogo().find((c) => sinTildes(c.nombre) === sinTildes(nombre));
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
async function completarConCatalogo() {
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
async function tocarCatalogo(nombre) {
    const ya = claveDeNombre(nombre);
    if (ya && s.juego.includes(ya)) {
        s.juego.splice(s.juego.indexOf(ya), 1);
        s.presentacion = s.presentacion.filter((n) => s.juego.indexOf(n) > 0);
        return repintar();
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
    repintar();
}
// Lo que se elige: en clubes y selecciones, los nombres de los escudos de la carpeta; en jugadores, las claves de las fotos.
const opciones = () => (conFotos() ? [...fotos.keys()] : ESCUDOS_PF[s.carpeta] ?? []);
const src = (n) => (conFotos() ? fotos.get(n)?.foto ?? '' : srcDe(s.carpeta, n));
const nombreDe = (n) => (conFotos() ? fotos.get(n)?.nombre ?? 'Jugador' : lindo(n));
// En la grilla, lo que se pregunta depende del estilo: jugadores, países o equipos.
const palabrasDelTipo = () => (esGrilla()
    ? estiloGrilla().palabras
    : esPiramide()
    ? { uno: 'escalón', varios: 'escalones', cosas: 'gráficas', el: 'el primer escalón' }
    : esMejor()
    ? { uno: 'rival', varios: 'rivales', cosas: 'gráficas', el: 'el primer rival' }
    : conFotos()
    ? { uno: 'jugador', varios: 'jugadores', cosas: 'fotos', el: 'el primer jugador' }
    : s.tipo === 'selecciones'
      ? { uno: 'selección elegida', varios: 'selecciones', cosas: 'escudos', el: 'la primera selección', elegidos: 'selecciones elegidas' }
      : { uno: 'club', varios: 'clubes', cosas: 'escudos', el: 'el primer club' });

// recortar: con gráficas (Mejor o peor, la pirámide), se le saca el aire transparente de alrededor, así todas quedan del
// mismo tamaño aunque el PNG venga con márgenes.
const LADO_MAX = 1400;
export const achicarGrafica = (archivo, recortar) => achicarFoto(archivo, recortar); // para js/armar-grafica.js
function achicarFoto(archivo, recortar = false) {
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
const esTercera = (base) => esGrilla() && s.botones === 'respondio' && TERCERA.test(base);
const campoDe = (base) => `foto${Number(TERCERA.exec(base)[1]) + 1}`;
const sinTildes = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
async function subirFotos(archivos, { pintar = true } = {}) {
    let fallaron = 0;
    if (esMejor()) {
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
        if (pintar) repintar();
        return;
    }
    // Primero las de antes, después las del SÍ (así se emparejan aunque vengan mezcladas).
    const lista = [...archivos].map((archivo) => ({ archivo, base: archivo.name.replace(/\.[^.]+$/, '').trim() || 'Jugador' }));
    const orden = (base) => (esTercera(base) ? 2 : esGrilla() && SEGUNDA.test(base) ? 1 : 0);
    lista.sort((a, b) => orden(a.base) - orden(b.base));
    for (const [k, { archivo, base }] of lista.entries()) {
        try {
            const foto = await achicarFoto(archivo, conGraficas());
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
            if (esGrilla() && SEGUNDA.test(base)) {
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
            if (esGrilla()) {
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
    if (pintar) repintar(); // desde la pantalla del video, no: se queda ahí
}

function leer(clave = CLAVE) {
    let e = null;
    try {
        e = JSON.parse(localStorage.getItem(clave) || 'null');
    } catch {
        /* queda lo de siempre */
    }
    const carpetas = Object.keys(ESCUDOS_PF);
    const base = { tipo: 'clubes', carpeta: carpetas.includes('Bolivia') ? 'Bolivia' : carpetas[0], pais: 'Bolivia', juego: [], presentacion: [], presElegida: false };
    e = { ...base, ...(e && typeof e === 'object' ? e : {}) };
    if (!ESCUDOS_PF[e.carpeta]) Object.assign(e, { carpeta: base.carpeta, juego: [], presentacion: [], presElegida: false });
    e.presElegida = e.presElegida === true;
    if (e.tipo === 'jugadores') {
        e.juego = Array.isArray(e.juego) ? e.juego.filter((n) => typeof n === 'string' && n.startsWith('lic:')) : [];
        e.presentacion = Array.isArray(e.presentacion) ? e.presentacion.filter((n) => e.juego.indexOf(n) > 0) : [];
        if (!paisesConPlaca().includes(e.pais)) e.pais = 'Argentina';
        return e;
    }
    const hay = new Set(ESCUDOS_PF[e.carpeta]);
    // Los que cambiaron de nombre, con el nombre nuevo.
    const nuevo = (n) => RENOMBRADOS[`${e.carpeta}/${n}`] ?? n;
    e.juego = (Array.isArray(e.juego) ? e.juego : []).map(nuevo);
    e.presentacion = (Array.isArray(e.presentacion) ? e.presentacion : []).map(nuevo);
    e.juego = (Array.isArray(e.juego) ? e.juego : []).filter((n) => hay.has(n));
    e.presentacion = (Array.isArray(e.presentacion) ? e.presentacion : []).filter((n) => e.juego.indexOf(n) > 0);
    if (!paisesConPlaca().includes(e.pais)) e.pais = 'Argentina';
    if (!PALABRAS[e.tipo] || !TIPOS.some(([t]) => t === e.tipo)) e.tipo = 'clubes';
    return e;
}
// «Más grande o más chico» guarda lo suyo aparte, como la grilla: el tipo, la carpeta, la placa, los rivales, el equipo
// del hincha y los colores elegidos a mano (si no, los de la placa).
const CLAVE_ESCALA = 'pfc:escala';
const HEX = /^#[0-9a-f]{6}$/i;
function leerEscala(pedido) {
    let guardadoTodo = null;
    try {
        guardadoTodo = JSON.parse(localStorage.getItem(CLAVE_ESCALA) || 'null');
    } catch {
        /* de cero */
    }
    const ESTILOS = ['escudos', 'mejor', 'piramide'];
    const estilo = ESTILOS.includes(pedido) ? pedido : ESTILOS.includes(guardadoTodo?.estilo) ? guardadoTodo.estilo : 'escudos';
    if (estilo !== 'escudos') {
        // «Mejor o peor» y «Pirámide» guardan lo suyo aparte (en `mejor` y en `piramide`), lejos de lo de los escudos.
        const g = guardadoTodo?.[estilo] && typeof guardadoTodo[estilo] === 'object' ? guardadoTodo[estilo] : {};
        const pre = estilo === 'piramide' ? 'piramide:' : 'escala:';
        const lista = (x) => (Array.isArray(x) ? x.filter((n) => typeof n === 'string' && n.startsWith(pre)) : []);
        const t = g.tonos;
        const juego = lista(g.juego);
        return {
            tipo: 'clubes', carpeta: '', pais: '', formato: 'escala', estilo, titulo: typeof g.titulo === 'string' ? g.titulo : '',
            propio: typeof g.propio === 'string' && g.propio.startsWith(pre) ? g.propio : '',
            tonos: estilo === 'piramide'
                ? (t && ['si', 'no', 'base'].some((k) => HEX.test(t[k] ?? '')) ? PI.tonosDe({ tonos: t }) : null)
                : t && HEX.test(t.barra ?? '') && HEX.test(t.circulo ?? '') ? { barra: t.barra, circulo: t.circulo } : null,
            juego, presentacion: lista(g.presentacion).filter((n) => juego.indexOf(n) > 0), presElegida: g.presElegida === true
        };
    }
    const e = leer(CLAVE_ESCALA);
    e.estilo = 'escudos';
    if (e.tipo === 'jugadores') Object.assign(e, { tipo: 'clubes', carpeta: 'Bolivia', juego: [], presentacion: [] });
    let guardado = null;
    try {
        guardado = JSON.parse(localStorage.getItem(CLAVE_ESCALA) || 'null');
    } catch {
        /* de cero */
    }
    const lista = ESCUDOS_PF[e.carpeta] ?? [];
    e.propio = typeof guardado?.propio === 'string' && lista.includes(guardado.propio) ? guardado.propio : propioPorDefecto(e.carpeta, e.pais);
    const t = guardado?.tonos;
    e.tonos = t && HEX.test(t.barra ?? '') && HEX.test(t.circulo ?? '') ? { barra: t.barra, circulo: t.circulo } : null;
    e.juego = e.juego.filter((n) => n !== e.propio);
    e.presentacion = e.presentacion.filter((n) => e.juego.indexOf(n) > 0);
    e.formato = 'escala';
    return e;
}
// La grilla guarda lo suyo aparte (así no se pierde lo elegido en Grande, Mediano, Chico al pasar de uno a otro).
const CLAVE_GRILLA = 'pfc:grilla';
// Los estilos de la grilla. Cada uno con sus botones, sus palabras y sus gráficas aparte en el celular (`prefijo`):
// las banderas no se mezclan con los escudos ni con los jugadores. Las gráficas de antes de los estilos (todas en
// `grilla:`) quedan en «¿Te hubiese gustado…?».
export const ESTILOS_GRILLA = {
    gustado: {
        nombre: '¿Te hubiese gustado…?',
        botones: 'sino',
        prefijo: 'grilla:',
        palabras: { uno: 'jugador', varios: 'jugadores', cosas: 'gráficas', el: 'el primer jugador' },
        titulo: '¿Te hubiese gustado que juegue en Bolivia?',
        bajada: 'Subí las gráficas de los jugadores o escribí sus nombres, y tocalos en el orden en que se los preguntaste.',
        nota: 'SÍ / NO: el SÍ cambia a la gráfica del SÍ y el NO le pone la X.',
        subir: 'Moreno.png es la de antes y Moreno-si.png la del SÍ (podés subir varias juntas). Si todavía no las tenés, escribí el nombre: se ponen después, en la ronda.'
    },
    pais: {
        nombre: 'El mejor, por país',
        botones: 'respondio',
        prefijo: 'grilla-pais:',
        palabras: { uno: 'país', varios: 'países', cosas: 'banderas', el: 'el primer país' },
        titulo: 'El mejor con el que compartiste cancha, por país',
        bajada: 'Tocá las banderas en el orden en que se las preguntaste.',
        nota: 'RESPONDIÓ / NO SABE: la bandera pasa al jugador que nombró. Si nombra a dos, en el video tocás OTRO JUGADOR.',
        subir: 'Los jugadores van con el nombre del país y «-si»: Brasil-si.png (y Brasil-si2.png si nombra a dos). Si falta una bandera, subila (Brasil.png) o escribí el país. Lo que no tengas se pone después, en la ronda.'
    },
    equipo: {
        nombre: 'El mejor, por equipo',
        botones: 'respondio',
        prefijo: 'grilla-equipo:',
        palabras: { uno: 'equipo', varios: 'equipos', cosas: 'escudos', el: 'el primer equipo' },
        titulo: 'El mejor con el que compartiste cancha, por equipo',
        bajada: 'Elegí la carpeta y tocá los escudos en el orden en que se los preguntaste.',
        nota: 'RESPONDIÓ / NO SABE: el escudo pasa al jugador que nombró. Si nombra a dos, en el video tocás OTRO JUGADOR.',
        subir: 'Los jugadores van con el nombre del equipo y «-si»: Boca-si.png (y Boca-si2.png si nombra a dos). Si falta un escudo, subilo (Boca.png) o escribí el equipo. Lo que no tengas se pone después, en la ronda.'
    }
};
const estiloGrilla = () => ESTILOS_GRILLA[s?.estilo] ?? ESTILOS_GRILLA.gustado;
// Lo guardado: el estilo de la última vez y, por estilo, su título y sus elegidos (`porEstilo`). Lo de antes de los
// estilos (titulo, botones y juego sueltos) se sigue leyendo: es de «¿Te hubiese gustado…?», o del de país si tenía
// RESPONDIÓ.
function leerGrilla(pedido) {
    let e = null;
    try {
        e = JSON.parse(localStorage.getItem(CLAVE_GRILLA) || 'null');
    } catch {
        /* de cero */
    }
    e = e && typeof e === 'object' ? e : {};
    const ultimo = ESTILOS_GRILLA[e.estilo] ? e.estilo : e.botones === 'respondio' ? 'pais' : 'gustado';
    const estilo = ESTILOS_GRILLA[pedido] ? pedido : ultimo;
    const viejo = e.estilo ? null : { titulo: e.titulo, juego: e.juego };
    const suyo = (e.porEstilo && typeof e.porEstilo === 'object' ? e.porEstilo[estilo] : null) ?? (estilo === ultimo ? viejo ?? e : null) ?? {};
    const { prefijo: pre, botones } = ESTILOS_GRILLA[estilo];
    const juego = Array.isArray(suyo.juego) ? suyo.juego.filter((n) => typeof n === 'string' && n.startsWith(pre)) : [];
    const porEstilo = e.porEstilo && typeof e.porEstilo === 'object' ? e.porEstilo : {};
    const carpeta = estilo === 'equipo' ? (ESCUDOS_PF[suyo.carpeta] ? suyo.carpeta : ESCUDOS_PF.Argentina ? 'Argentina' : Object.keys(ESCUDOS_PF)[0] ?? '') : '';
    return { tipo: 'grilla', carpeta, pais: '', estilo, porEstilo, titulo: typeof suyo.titulo === 'string' ? suyo.titulo : '', botones, juego, presentacion: [], presElegida: false };
}
function guardar() {
    // En la pirámide, los escalones van antes que los de arriba (cada marca es del que le toca, en orden).
    if (esPiramide()) {
        const esc = (k) => PI.esEscalon({ nombre: nombreDe(k) });
        s.juego = [...s.juego.filter(esc), ...s.juego.filter((k) => !esc(k))];
    }
    if (esEscala()) {
        try {
            let antes = null;
            try {
                antes = JSON.parse(localStorage.getItem(CLAVE_ESCALA) || 'null');
            } catch {
                /* de cero */
            }
            antes = antes && typeof antes === 'object' ? antes : {};
            const suyo = { propio: s.propio, tonos: s.tonos, juego: s.juego, presentacion: s.presentacion, presElegida: s.presElegida };
            localStorage.setItem(CLAVE_ESCALA, JSON.stringify(conGraficas()
                ? { ...antes, estilo: s.estilo, [s.estilo]: { ...suyo, titulo: s.titulo ?? '' } }
                : { ...antes, estilo: 'escudos', tipo: s.tipo, carpeta: s.carpeta, pais: s.pais, ...suyo }));
        } catch {
            /* sin lugar: se pierde al salir */
        }
        return;
    }
    if (esGrilla()) {
        try {
            s.porEstilo = { ...(s.porEstilo ?? {}), [s.estilo]: { titulo: s.titulo, juego: s.juego, ...(s.carpeta ? { carpeta: s.carpeta } : {}) } };
            localStorage.setItem(CLAVE_GRILLA, JSON.stringify({ estilo: s.estilo, titulo: s.titulo, botones: s.botones, juego: s.juego, porEstilo: s.porEstilo }));
        } catch {
            /* sin lugar: se pierde al salir */
        }
        return;
    }
    try {
        localStorage.setItem(CLAVE, JSON.stringify({ tipo: s.tipo, carpeta: s.carpeta, pais: s.pais, juego: s.juego, presentacion: s.presentacion, presElegida: s.presElegida }));
    } catch {
        /* sin lugar: se pierde al salir, nada más */
    }
}

// Cuánto dura la presentación con n escudos (hasta que el primero del juego llega al centro).
const largoPresentacion = (n) => seg(Math.max(0, entraPrimero(n)) + T.mover);

let s = null; // lo elegido (paso 1)
let v = null; // el paso 2: el video, su audio y las marcas
let app = null;
let editar = false; // entrando por «Editar un video» (#/editar/…): sin la cancha, directo al video

export function salirDeCategorias() {
    salirDeCancha();
    if (!v) return;
    cancelAnimationFrame(v.cuadro);
    clearTimeout(v.dormido);
    removeEventListener('keydown', teclas);
    removeEventListener('resize', acomodarEncima);
    try {
        v.video?.pause();
        v.video?.cerrar?.(); // el de «Solo el sonido» suelta su motor de audio
    } catch {
        /* ya no está */
    }
    if (v.url) URL.revokeObjectURL(v.url);
    v = null;
}

// `tipo`: 'jugadores' (Leyenda, Ídolo, Crack), 'clubes' o 'grilla', según de qué tarjeta del inicio se entró; si no,
// el último.
// `como.editar`: se entró por «Editar un video»; `como.estilo`: en la grilla, cuál (ESTILOS_GRILLA); si no, el último.
export function pantallaCategorias(a, tipo, como = {}) {
    salirDeCategorias();
    app = a;
    avisoTaller = '';
    editar = como.editar === true;
    s = tipo === 'grilla' ? { ...leerGrilla(como.estilo), modo: 'juego' } : tipo === 'escala' ? { ...leerEscala(como.estilo), modo: 'juego' } : { ...leer(), modo: 'juego' };
    if ((tipo === 'jugadores') !== esJugadores() && (tipo === 'jugadores' || tipo === 'clubes')) {
        Object.assign(s, { tipo, juego: [], presentacion: [], presElegida: false });
        if (tipo === 'clubes' && s.carpeta === 'Selecciones') s.carpeta = 'Bolivia';
    }
    app.innerHTML = '<section class="pagina cat-pagina"></section>';
    graficaGuardada().then(cargarFotos).then(completarConCatalogo).catch(() => {}).then(entrarDelTaller).then(() => {
        if (!s) return;
        if (conGraficas() && !fotos.has(s.propio)) s.propio = '';
        if (conFotos()) {
            s.juego = s.juego.filter((n) => fotos.has(n) && n !== s.propio);
            s.presentacion = s.presentacion.filter((n) => s.juego.indexOf(n) > 0);
        }
        return calcularTonosAuto();
    }).then(() => s && pintarElegir());
}

// Una gráfica recién armada (js/armar-grafica.js) entra al juego: al medio, o al final de los rivales.
export function sumarAMejor(clave, centro) {
    const e = leerEscala('mejor'), juego = e.juego.filter((n) => n !== clave);
    let todo = null;
    try {
        todo = JSON.parse(localStorage.getItem(CLAVE_ESCALA) || 'null');
    } catch {
        /* de cero */
    }
    const suyo = { propio: centro ? clave : e.propio, tonos: e.tonos, juego: centro ? juego : [...juego, clave], presentacion: e.presentacion, presElegida: e.presElegida, titulo: e.titulo };
    localStorage.setItem(CLAVE_ESCALA, JSON.stringify({ ...(todo && typeof todo === 'object' ? todo : {}), estilo: 'mejor', mejor: suyo }));
}
export const mejorDelMedio = () => leerEscala('mejor').propio;
// El nombre de un archivo, si dice algo («IMG_1234», no).
export const nombreDeGrafica = (archivo) => {
    const base = archivo.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
    return !base || /^(img|image|imagen|photo|foto|dsc|pxl|screenshot|captura|whatsapp|unnamed|descarga)\b/i.test(base) || /^[\d\s]+$/.test(base) ? '' : base.slice(0, 40);
};
// Dónde se arma: la dirección de este paso 1, más la gráfica.
const rutaDeGrafica = (cual) => `${editar ? '#/editar/escala-mejor' : '#/escala/mejor'}/grafica/${encodeURIComponent(cual)}`;
const armarOtra = (clave) => rutaDeGrafica(clave.slice('escala:'.length));

// Lo que manda el taller de gráficas (js/taller.js, «Usar en un juego», PF 19/12/2026): los PNG, con el nombre que espera
// este formato, entran por el mismo camino que «+ Subir» del paso 1 (subirFotos), así cada formato los toma con sus propias
// reglas. Lo único aparte: en los que no son la grilla, si ya hay uno con ese nombre se le cambia la gráfica, en lugar de
// sumar otro igual (en la grilla, subirFotos ya los empareja por nombre).
let delTaller = null;
let avisoTaller = ''; // «Llegaron 8 gráficas del taller…», en el paso 1, hasta que se cambia de pantalla
export function recibirDelTaller(archivos) {
    delTaller = archivos?.length ? [...archivos] : null;
}
async function entrarDelTaller() {
    if (!s || !delTaller) return;
    const archivos = delTaller;
    delTaller = null;
    const nuevos = [];
    for (const archivo of archivos) {
        const base = archivo.name.replace(/\.[^.]+$/, '').trim();
        const ya = esGrilla() ? null : [...fotos.entries()].find(([, f]) => sinTildes(f.nombre ?? '') === sinTildes(base));
        if (!ya) {
            nuevos.push(archivo);
            continue;
        }
        try {
            const [clave, f] = ya;
            const estaba = (await fotosQueEmpiezan(clave)).find((x) => x.clave === clave) ?? {}, { foto: _vieja, sinFoto: _sin, ...resto } = estaba;
            if (esMejor()) await guardarSubida(archivo, { ya: { ...estaba, clave } });
            else await guardarFoto(clave, await achicarFoto(archivo, conGraficas()), { ...resto, nombre: f.nombre });
        } catch {
            nuevos.push(archivo);
        }
    }
    if (nuevos.length) await subirFotos(nuevos, { pintar: false });
    else await cargarFotos();
    avisoTaller = `Llegaron ${archivos.length === 1 ? 'una gráfica' : `${archivos.length} gráficas`} del taller de gráficas.`;
}

// ---------- Paso 1: los escudos (o los jugadores) ----------
// Qué se le preguntó, en orden. La presentación no se elige acá: en la cancha nadie la mira; se ajusta después, en la
// pantalla del video o en la de marcar (al principio pasan todos los del juego, salvo el primero, que entra último).
// Grande, Mediano, Chico (clubes o selecciones) y Leyenda, Ídolo, Crack (jugadores) son dos formatos aparte: cada uno
// muestra solo lo suyo.
// El paso 1, en bloques numerados de arriba hacia abajo (PF, 16/12/2026: que no quede desparramado). En los formatos de la
// barra y en la pirámide: 1, la gráfica principal (la del círculo, el jugador o el equipo del hincha), con su propio
// botón para subirla; 2, los colores; 3, los rivales o los escalones. En los demás: 1, lo de los escudos o el video; 2,
// los que le preguntaste.
// Tomar los colores de una bandera (PF, 16/12/2026) o de un club (22/12/2026: «la opción de elegir o bandera o club»):
// arriba de los colores, la imagen elegida, y al lado de cada color, los de esa imagen; tocando un punto de la imagen, ese
// tono va al color marcado (en la pirámide, SÍ, NO o sin contestar; en la barra, barra o círculo) y la marca pasa al
// siguiente. Es el bloque de js/colores-de.js, el mismo de las ediciones.
let pipeta = { ref: null, a: '' };
const lugaresPipeta = () => (esPiramide() ? [['si', 'SÍ'], ['no', 'NO'], ['base', 'Sin contestar']] : [['barra', 'Barra'], ['circulo', 'Círculo']]);
const tonosPipeta = () => (esPiramide() ? PI.tonosDe({ tonos: s.tonos }) : ES.tonosDe({ pais: s.pais, tonos: tonosAhora() }));
// El bloque y los campos de color. Los ids: cat-pira-si, cat-tono-barra…
function htmlColores(titulo, prefijo, nota) {
    const lugares = lugaresPipeta(), t = tonosPipeta();
    if (!lugares.some(([k]) => k === pipeta.a)) pipeta.a = lugares[0][0];
    const campo = ([k, rotulo]) => `<span class="falta-campo"><label${pipeta.ref && pipeta.a === k ? ' class="apuntado"' : ''}><input type="color" id="${prefijo}${k}" data-lugar="${k}" value="${t[k].toLowerCase()}"> ${rotulo}</label>${pipeta.ref ? `<span class="colores-paleta">${paletaDe(pipeta.ref.colores).map((h) => `<button type="button" class="${h === t[k].toUpperCase() ? 'activo' : ''}" style="background:${h}" data-tomar-color="${k}" data-color="${h}" aria-label="${rotulo}: ${h}"></button>`).join('')}</span>` : ''}</span>`;
    return `<div class="cat-campo cat-titulo cat-tonos${pipeta.ref ? ' con-ref' : ''}"><span>${titulo}</span>${htmlTomarColores(pipeta.ref, { a: lugares.find(([k]) => k === pipeta.a)[1] })}<span class="cat-tonos-fila">${lugares.map(campo).join('')}</span><small class="cat-botones-nota">${nota}</small></div>`;
}
const ponerTonoDe = (k, hex) => {
    s.tonos = { ...tonosPipeta(), [k]: hex };
    repintar();
};
function prepararPipeta() {
    prepararTomarColores(pipeta.ref, (hex) => {
        const lugares = lugaresPipeta().map(([k]) => k), a = pipeta.a;
        pipeta.a = lugares[(lugares.indexOf(a) + 1) % lugares.length];
        ponerTonoDe(a, hex);
    });
}
// Lo que se toca en el bloque; devuelve si era de acá.
function tocarPipeta(e) {
    const d = e.target.closest('[data-tomar-de], [data-tomar-color], [data-sin-tomar]')?.dataset;
    if (!d) return false;
    if (d.tomarDe) {
        const hash = location.hash;
        elegirColoresDe(document.getElementById('app'), { titulo: 'Tomar los colores', que: d.tomarDe, elegir: (ref) => {
            if (location.hash !== hash) return;
            pipeta.ref = ref;
            repintar();
        } });
    } else if (d.tomarColor) {
        pipeta.a = d.tomarColor;
        ponerTonoDe(d.tomarColor, d.color);
    } else {
        pipeta.ref = null;
        repintar();
    }
    return true;
}

function bloquesPaso1({ P, placa, tipos, listo, fino }) {
    const bloques = [];
    const tipo = `<label class="cat-campo"><span>Tipo</span><span class="filtros">${tipos.map(([t, txt]) => `<button class="chip${s.tipo === t ? ' activo' : ''}" data-tipo="${t}">${txt}</button>`).join('')}</span></label>`;
    const carpeta = `<label class="cat-campo"><span>Escudos de</span><select id="cat-carpeta">${Object.keys(ESCUDOS_PF).map((c) => `<option${c === s.carpeta ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label>`;
    const placaCampo = `<label class="cat-campo"><span>Colores de la placa</span><span class="cat-placa-elegir"><select id="cat-pais">${paisesConPlaca().map((p) => `<option${p === s.pais ? ' selected' : ''}>${esc(p)}</option>`).join('')}</select><span class="cat-mini${placa.vertical ? ' parada' : ''}" aria-hidden="true">${(placa.mini ?? placa.franjas).map((f) => `<i style="background:${f}"></i>`).join('')}</span></span></label>`;
    // 1. La gráfica principal.
    if (esEscala()) {
        const rotulo = esPiramide() ? 'El jugador' : esMejor() ? 'La gráfica del medio' : 'El equipo del hincha';
        const nota = esPiramide()
            ? 'El que sube por la pirámide: «¿Neymar entra en el top…?». Su PNG sin fondo.'
            : esMejor()
            ? 'La que va en el medio de la barra: «¿Independiente 2002 es mejor o peor que…?».'
            : 'El que va en el círculo de la barra. Los rivales salen de la misma carpeta.';
        const elegir = `<select id="cat-propio" aria-label="${rotulo}">${conGraficas() && !s.propio ? `<option value="" selected>O elegí una de las que subiste</option>` : ''}${opciones().map((n) => `<option value="${esc(n)}"${n === s.propio ? ' selected' : ''}>${esc(nombreDe(n))}</option>`).join('')}</select>`;
        const vista = `<span class="cat-propio-vista${s.propio ? '' : ' vacia'}">${s.propio ? `<img src="${src(s.propio)}" alt="">` : 'PNG'}</span>`;
        bloques.push({
            titulo: rotulo,
            nota,
            html: esMejor()
                ? `<div class="cat-propio-caja"><span class="cat-propio-vista${s.propio ? '' : ' vacia'}">${s.propio ? figura(s.propio) : 'FOTO'}</span><span class="cat-propio-datos">${s.propio ? `<label class="cat-campo"><span>Nombre</span><input id="cat-propio-nombre" type="text" maxlength="30" value="${esc(nombreDe(s.propio))}" autocomplete="off" enterkeyhint="done"></label><label class="ag-tilde"><input type="checkbox" data-con-nombre="${esc(s.propio)}"${fotos.get(s.propio)?.placa ? ' checked' : ''}> Con el nombre abajo</label>` : '<b>Todavía no está</b>'}<span class="cat-propio-botones">${s.propio ? `<a class="boton" href="${armarOtra(s.propio)}">Ajustarla</a><a class="boton gris" href="${rutaDeGrafica('centro')}">Armar otra</a>` : `<a class="boton" href="${rutaDeGrafica('centro')}">Armar la gráfica</a>`}</span></span>${opciones().length > (s.propio ? 1 : 0) ? `<span class="cat-propio-otra">${elegir.replace('una de las que subiste', 'una de las que ya están')}</span>` : ''}</div>`
                : conGraficas()
                ? `<div class="cat-propio-caja">${vista}<span class="cat-propio-datos"><b>${s.propio ? esc(nombreDe(s.propio)) : 'Todavía no está'}</b><label class="boton${s.propio ? ' gris' : ''}">${s.propio ? 'Cambiar el PNG' : '+ Subir su PNG'}<input type="file" id="cat-propio-subir" accept="image/*" hidden></label></span>${opciones().length ? `<span class="cat-propio-otra">${elegir}</span>` : ''}</div>`
                : `<div class="cat-propio-caja con-campos">${vista}<div class="cat-opciones">${tipo}${carpeta}<label class="cat-campo"><span>Equipo del hincha</span>${elegir}</label></div></div>`
        });
    }
    // 2. Los colores, o lo de los escudos y el video.
    const ajustes = [];
    if (!esEscala() && !conFotos()) ajustes.push(tipo, carpeta);
    if (esGrilla()) {
        ajustes.push(`<label class="cat-campo cat-titulo-video"><span>Título del video</span><input id="cat-titulo" type="text" maxlength="80" value="${esc(s.titulo ?? '')}" placeholder="${esc(estiloGrilla().titulo)}" autocomplete="off"></label>`);
        if (s.estilo === 'equipo') ajustes.push(`<label class="cat-campo"><span>Escudos de</span><select id="cat-carpeta-grilla">${Object.keys(ESCUDOS_PF).map((c) => `<option${c === s.carpeta ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label>`);
    }
    if (!esGrilla() && !conGraficas()) ajustes.push(placaCampo);
    let colores = '';
    if (esPiramide()) {
        colores = htmlColores('Colores de la pirámide', 'cat-pira-', `Los números se ponen oscuros o blancos solos.${s.tonos ? ' <button class="ronda-texto" data-tonos-cero>Volver a los de siempre</button>' : ''}`);
    } else if (esEscala()) {
        colores = htmlColores('Colores de la barra', 'cat-tono-', `Salen de la ${esMejor() ? 'gráfica del medio' : 'placa'}.${s.tonos ? ` <button class="ronda-texto" data-tonos-cero>Volver a los de la ${esMejor() ? 'gráfica' : 'placa'}</button>` : ''}`);
    }
    if (ajustes.length || colores) {
        bloques.push({
            titulo: esEscala() ? 'Los colores' : esGrilla() ? 'El video' : esJugadores() ? 'La placa' : 'Los escudos y la placa',
            html: `${ajustes.length ? `<div class="cat-opciones">${ajustes.join('')}</div>` : ''}${colores}`
        });
    }
    // 3. Los que le preguntaste, en orden.
    const formato = esPiramide()
        ? 'SÍ / NO: cada SÍ llena su escalón y el jugador sube; el NO lo llena de rojo.'
        : esMejor()
        ? 'MEJOR / IGUAL / PEOR.'
        : esEscala()
        ? 'MÁS GRANDE / IGUAL / MÁS CHICO, con los escudos de PF.'
        : esGrilla()
        ? estiloGrilla().nota
        : '';
    const orden = esPiramide()
        ? 'Escribí los escalones en el orden en que los pregunta (varios juntos: 100, 75, 50, 25). Si al final nombra a los de arriba (el top 3), subí sus gráficas y tocalas en el orden en que los nombra; si no, nada.'
        : esGrilla()
        ? `${estiloGrilla().bajada} Tocando uno elegido, sale.`
        : `Tocalos en el orden en que se los preguntás: el 1 es el primero que aparece. Tocando uno elegido, sale.`;
    const agregar = conFotos()
        ? `${esMejor() ? `<a class="boton cat-armar" href="${rutaDeGrafica('nueva')}">+ Armar una gráfica</a>` : ''}<div class="cat-agregar">
    <div class="cat-subir"><label class="boton gris">+ Subir ${esPiramide() ? 'los de arriba' : esMejor() ? 'varias' : esGrilla() || conGraficas() ? 'PNG' : 'fotos'}<input type="file" id="cat-fotos" accept="image/*" multiple hidden></label></div>
    <form class="cat-nombre" id="cat-nombre"><input id="cat-nombre-texto" type="text" maxlength="${esPiramide() ? 80 : 40}" placeholder="${esPiramide() ? '100, 75, 50, 25…' : `O escribí el nombre del ${P.uno}`}" autocomplete="off" enterkeyhint="done"><button class="boton gris" type="submit">+ Agregar</button></form>
  </div>
  <p class="cat-agregar-nota">${esGrilla() ? esc(estiloGrilla().subir) : esPiramide() ? 'Los de arriba, en PNG sin fondo (Pelé.png): el nombre sale del nombre del archivo.' : esMejor() ? 'También podés subir varias fotos juntas o escribir solo los nombres («Boca 2000»): cada una se arma sola, con los colores del equipo. Con el lápiz las ajustás. Un PNG ya hecho entra como está.' : fotos.size ? `${fotos.size} ${fotos.size === 1 ? P.uno : P.varios} en este ${fino ? 'equipo' : 'celular'}. El nombre sale del nombre del archivo.` : 'Todavía no hay jugadores. Elegí tus PNG (podés subir varios a la vez) o escribí los nombres.'}</p>${s.aviso ? `<p class="ronda-nota rojo">${esc(s.aviso)}</p>` : ''}${avisoTaller ? `<p class="ronda-nota">${esc(avisoTaller)}</p>` : ''}
  <div class="fila-archivos">${fotos.size ? `<button class="boton gris" type="button" id="cat-compartir-fotos">Compartir ${queFotos()}</button>` : ''}<label class="boton gris">Recibir ${queFotos()}<input id="cat-recibir-fotos" type="file" accept=".json,application/json" hidden></label></div>
  <p class="ronda-nota fila-archivos-nota" id="cat-fotos-nota" role="status" hidden></p>${esMejor() && losRivales().length ? `<div class="ag-fila cat-nombres"><span class="ag-de">El nombre abajo de los rivales</span><button type="button" class="chip${losRivales().every((n) => fotos.get(n).placa) ? ' activo' : ''}" data-nombres="si">En todos</button><button type="button" class="chip${losRivales().some((n) => fotos.get(n).placa) ? '' : ' activo'}" data-nombres="no">En ninguno</button></div>` : ''}`
        : '';
    bloques.push({
        titulo: esPiramide() ? 'Los escalones y los de arriba' : esGrilla() ? 'Las gráficas' : esJugadores() ? 'Los jugadores' : esEscala() ? 'Los rivales' : 'Los escudos que le preguntaste',
        nota: `${formato ? `${esc(formato)} ` : ''}${esc(orden)}`,
        html: agregar,
        extra: listo ? '<button class="ronda-texto" data-cero>Empezar de cero</button>' : ''
    });
    return bloques.map((b, k) => `<section class="cat-bloque">
    <div class="cat-bloque-cabeza"><h2><span>${k + 1}</span>${esc(b.titulo)}</h2>${b.extra ?? ''}</div>
    ${b.nota ? `<p class="cat-bloque-nota">${b.nota}</p>` : ''}${b.html}
  </section>`).join('');
}

function pintarElegir() {
    const nombres = esEscala() ? opciones().filter((n) => n !== s.propio) : opciones();
    const P = palabrasDelTipo();
    const placa = placaDe(s.pais);
    const palabras = palabrasJuego();
    const fino = matchMedia('(pointer: fine)').matches;
    // En la grilla con catálogo (banderas o escudos): uno por nombre, todos juntos por orden alfabético; los del
    // catálogo que todavía no se tocaron van con su imagen y `data-catalogo`.
    const cat = catalogo();
    const sueltos = cat.length ? nombres.filter((n) => !delCatalogo(fotos.get(n)?.nombre ?? '')) : nombres;
    const lista = cat.length
        ? [...cat.map((c) => ({ c, n: claveDeNombre(c.nombre) })), ...sueltos.map((n) => ({ n }))]
            .sort((a, b) => sinTildes(a.c?.nombre ?? nombreDe(a.n)).localeCompare(sinTildes(b.c?.nombre ?? nombreDe(b.n)), 'es'))
        : nombres.map((n) => ({ n }));
    const tarjetas = lista.map(({ c, n }) => {
        if (c && (!n || fotos.get(n)?.sinFoto)) {
            const k = n ? s.juego.indexOf(n) : -1;
            return `<button class="cat-escudo${k >= 0 ? ' juego' : ''}" data-catalogo="${esc(c.nombre)}">
  <img src="${c.src}" alt="" loading="lazy">${k >= 0 ? `<span class="cat-numero">${k + 1}</span>` : ''}<small>${esc(c.nombre)}${n && fotos.get(n)?.foto2 ? '<br><i>con el jugador</i>' : ''}</small>
</button>`;
        }
        const k = s.juego.indexOf(n);
        const marca = k >= 0 ? `<span class="cat-numero">${k + 1}</span>` : '';
        const quitar = conFotos() ? `<span class="cat-borrar" data-borrar-foto="${esc(n)}" role="button" aria-label="Borrar a ${esc(nombreDe(n))}" title="Borrar">×</span>` : '';
        const lapiz = esMejor() ? `<span class="cat-lapiz" data-armar="${esc(n)}" role="button" aria-label="Ajustar ${esc(nombreDe(n))}" title="Ajustar">${LAPIZ}</span>` : '';
        const sinFoto = esGrilla()
            ? `<br><i>${fotos.get(n)?.sinFoto ? 'sin gráfica' : ''}${s.botones === 'respondio' ? `${fotos.get(n)?.foto2 ? `${fotos.get(n)?.sinFoto ? ' · ' : ''}con el jugador${(() => {
                const mas = ['foto3', 'foto4', 'foto5'].filter((q) => fotos.get(n)?.[q]).length;
                return mas ? ` y ${mas} más` : '';
            })()}` : ''}` : `${fotos.get(n)?.sinFoto ? ' · ' : ''}${fotos.get(n)?.foto2 ? 'con la del SÍ' : 'sin la del SÍ'}`}</i>`
            : (esJugadores() || esMejor()) && fotos.get(n)?.sinFoto ? '<br><i>sin foto</i>' : '';
        return `<button class="cat-escudo${k >= 0 ? ' juego' : ''}" data-escudo="${esc(n)}">
  ${esMejor() ? figura(n) : `<img src="${src(n)}" alt="" loading="lazy">`}${marca}${lapiz}${quitar}<small>${esc(nombreDe(n))}${sinFoto}</small>
</button>`;
    }).join('');
    const titulo = esGrilla() ? `Grilla · ${estiloGrilla().nombre}` : esPiramide() ? 'Pirámide' : esMejor() ? 'Mejor o peor' : esEscala() ? 'Más grande o más chico' : palabras.map((p) => p.charAt(0) + p.slice(1).toLowerCase()).join(', ');
    const tipos = TIPOS.filter(([t]) => t !== 'jugadores');
    const listo = s.juego.length > 0;
    app.onclick = tocarElegir;
    app.innerHTML = `
<section class="pagina cat-pagina">
  <div class="arriba"><a class="volver" href="${editar ? '#/editar' : '#/'}">${flecha} ${editar ? 'Editar un video' : 'Juegos'}</a><p class="marca">PF CANCHA</p></div>
  <p class="paso">${editar ? 'EDITAR · ' : ''}${esc(titulo.toUpperCase())} · PASO 1 DE 2</p>
  <h1 class="titulo">¿Qué ${P.varios} le preguntaste?</h1>
  <p class="bajada">Armalo de arriba hacia abajo. ${editar ? 'Después cargás el video y marcás las respuestas mirándolo.' : 'Después, en la cancha o con el video ya grabado.'}</p>
  <div class="cat-cuerpo">
    <div class="cat-lista"><div class="cat-bloques">${bloquesPaso1({ P, placa, tipos, listo, fino })}</div>${lista.length > 12 ? `<label class="cat-buscar"><input id="cat-buscar" type="search" placeholder="Buscar ${P.uno}" value="${esc(s.busca ?? '')}" autocomplete="off" enterkeyhint="search"></label>` : ''}
    <div class="cat-escudos">${tarjetas}</div><p class="cat-nada" hidden>No hay ninguno con ese nombre.</p></div>
    <aside class="cat-orden" aria-label="Los elegidos, en orden">
      ${esEscala() && s.propio ? `<p class="cat-orden-rotulo">${esPiramide() ? 'El jugador' : esMejor() ? 'En el medio' : 'Equipo del hincha'}</p><div class="cat-orden-propio"><img src="${src(s.propio)}" alt=""><b>${esc(conGraficas() ? nombreDe(s.propio) : lindo(s.propio))}</b></div>` : ''}
      <p class="cat-orden-rotulo">En este orden${listo ? ` · ${s.juego.length}` : ''}</p>
      ${listo ? `<ol class="cat-orden-lista">${s.juego.map((n, k) => `<li class="cat-orden-item" draggable="true" data-orden="${k}">
        <span class="cat-orden-num">${k + 1}</span><img src="${src(n)}" alt=""><span class="cat-orden-nombre">${esc(nombreDe(n))}</span>
        <span class="cat-orden-botones"><button data-mover="${k}:-1" aria-label="Subir"${k ? '' : ' disabled'}>↑</button><button data-mover="${k}:1" aria-label="Bajar"${k < s.juego.length - 1 ? '' : ' disabled'}>↓</button><button data-sacar="${k}" aria-label="Sacar">×</button></span>
      </li>`).join('')}</ol><p class="cat-orden-nota">Arrastralos para cambiar el orden.</p>` : `<p class="cat-orden-nota">Tocá ${P.el} que le preguntaste: van apareciendo acá, en orden.</p>`}
    </aside>
  </div>
</section>
<div class="barra-abajo"><div class="barra-tanda">
  <p class="cat-resumen">${listo ? `${esPiramide() ? (() => {
        const n = s.juego.filter((k) => PI.esEscalon({ nombre: nombreDe(k) })).length, arriba = s.juego.length - n;
        return `<b>${n}</b> ${n === 1 ? 'escalón' : 'escalones'}${arriba ? ` y <b>${arriba}</b> arriba` : ''}`;
    })() : `<b>${s.juego.length}</b> ${s.juego.length === 1 ? (P.elegidos ? P.uno : `${P.uno} elegido`) : P.elegidos ?? `${P.varios} elegidos`}`}. ${editar ? 'Cargá el video para marcar.' : '¿Cómo lo vas a marcar?'}` : `Tocá ${P.el} que le preguntaste.`}</p>
  <div class="barra-fila">
    <button class="boton${fino || editar ? '' : ' gris-claro'}${listo ? '' : ' apagado'}" data-cargar>Cargar video</button>
    ${editar ? '' : `<button class="boton${fino ? ' gris-claro' : ''}${listo ? '' : ' apagado'}" data-cancha>A jugar</button>`}
  </div>
  <input type="file" id="cat-archivo" accept="video/*,audio/*" hidden>
</div></div>`;
    arrastrarOrden();
    pintarFiguras();
    const nombrePropio = document.getElementById('cat-propio-nombre');
    if (nombrePropio) nombrePropio.onchange = () => renombrar(s.propio, nombrePropio.value);
    const conNombre = app.querySelector('[data-con-nombre]');
    if (conNombre) conNombre.onchange = () => ponerNombres([conNombre.dataset.conNombre], conNombre.checked).then(cargarFotos).then(repintar).catch(() => {});
    const carpetaGrilla = document.getElementById('cat-carpeta-grilla');
    if (carpetaGrilla) carpetaGrilla.onchange = (e) => {
        s.carpeta = e.target.value;
        guardar();
        completarConCatalogo().catch(() => {}).then(repintar);
    };
    const carpeta = document.getElementById('cat-carpeta');
    if (carpeta) carpeta.onchange = (e) => {
        s.carpeta = e.target.value;
        s.juego = [];
        s.presentacion = [];
        if (paisesConPlaca().includes(s.carpeta)) s.pais = s.carpeta;
        if (s.carpeta === 'Selecciones') s.tipo = 'selecciones';
        else if (s.tipo === 'selecciones') s.tipo = 'clubes';
        if (s.carpeta === 'MLS') s.pais = 'MLS';
        if (esEscala()) s.propio = propioPorDefecto(s.carpeta, s.pais);
        guardar();
        pintarElegir();
    };
    const pais = document.getElementById('cat-pais');
    if (pais) pais.onchange = (e) => {
        s.pais = e.target.value;
        guardar();
        pintarElegir();
    };
    const propio = document.getElementById('cat-propio');
    if (propio) propio.onchange = (e) => {
        s.propio = e.target.value;
        s.juego = s.juego.filter((n) => n !== s.propio);
        s.presentacion = s.presentacion.filter((n) => s.juego.indexOf(n) > 0);
        calcularTonosAuto().catch(() => {}).then(repintar);
    };
    for (const campo of document.querySelectorAll('.cat-tonos input[data-lugar]')) campo.addEventListener('click', () => {
        pipeta.a = campo.dataset.lugar;
        for (const l of document.querySelectorAll('.cat-tonos-fila label')) l.classList.toggle('apuntado', !!pipeta.ref && l.contains(campo));
        const cual = document.getElementById('colores-marcado');
        if (cual) cual.textContent = lugaresPipeta().find(([k]) => k === pipeta.a)[1];
    });
    prepararPipeta();
    for (const cual of ['si', 'no', 'base']) {
        const campo = document.getElementById(`cat-pira-${cual}`);
        if (campo) campo.onchange = (e) => {
            s.tonos = { ...PI.tonosDe({ tonos: s.tonos }), [cual]: e.target.value.toUpperCase() };
            repintar();
        };
    }
    for (const cual of ['barra', 'circulo']) {
        const campo = document.getElementById(`cat-tono-${cual}`);
        if (campo) campo.onchange = (e) => {
            const t = ES.tonosDe({ pais: s.pais, tonos: tonosAhora() });
            t[cual] = e.target.value.toUpperCase();
            s.tonos = t;
            repintar();
        };
    }
    const tit = document.getElementById('cat-titulo');
    if (tit) tit.oninput = tit.onchange = (e) => {
        s.titulo = e.target.value.trim();
        guardar();
    };
    const buscar = document.getElementById('cat-buscar');
    if (buscar) {
        buscar.oninput = () => {
            s.busca = buscar.value;
            filtrar();
        };
        filtrar();
    }
    // La gráfica principal (la del círculo o el jugador), con su botón: se sube y queda elegida.
    const subirPropio = document.getElementById('cat-propio-subir');
    if (subirPropio) subirPropio.onchange = async (e) => {
        const archivo = e.target.files?.[0];
        e.target.value = '';
        if (!archivo) return;
        const antes = new Set(fotos.keys());
        await subirFotos([archivo]);
        const nueva = [...fotos.keys()].find((n) => !antes.has(n));
        if (!nueva || !s) return;
        s.propio = nueva;
        s.juego = s.juego.filter((n) => n !== s.propio);
        s.presentacion = s.presentacion.filter((n) => s.juego.indexOf(n) > 0);
        calcularTonosAuto().catch(() => {}).then(repintar);
    };
    const subir = document.getElementById('cat-fotos');
    if (subir) subir.onchange = (e) => {
        const elegidas = [...(e.target.files ?? [])];
        e.target.value = '';
        if (elegidas.length) subirFotos(elegidas);
    };
    const compartir = document.getElementById('cat-compartir-fotos');
    if (compartir) compartir.onclick = () => compartirFotos(notaEn('cat-fotos-nota'));
    const recibir = document.getElementById('cat-recibir-fotos');
    if (recibir) recibir.onchange = async (e) => {
        const archivo = e.target.files?.[0];
        e.target.value = '';
        if (archivo) await recibirFotos(archivo, (texto, mal) => notaEn('cat-fotos-nota')(texto, mal));
    };
    const form = document.getElementById('cat-nombre');
    if (form) form.onsubmit = async (e) => {
        e.preventDefault();
        const campo = document.getElementById('cat-nombre-texto');
        const nombre = campo.value.trim();
        // En la pirámide se pueden escribir varios escalones juntos («100, 75, 50»): se suman en ese orden.
        const nombres = esPiramide() ? nombre.split(/[,;]+/).map((x) => x.trim()).filter(Boolean) : nombre ? [nombre] : [];
        for (const n of nombres) await agregarPorNombre(n);
    };
    campoDeVideo(document.getElementById('cat-archivo'), (elegido) => {
        if (!s.juego.length) return;
        // Al principio pasan todos los del juego (salvo el primero); en la pantalla del video se sacan los que no.
        s.presentacion = M().sinPresentacion ? [] : M().primeroPasa ? [...s.juego] : s.juego.slice(1);
        guardar();
        empezarVideo(elegido);
    });
}

// El orden de los elegidos se cambia en el panel de la derecha (en la compu): arrastrando o con ↑ y ↓.
function moverElegido(de, a) {
    if (a < 0 || a >= s.juego.length || de === a) return;
    const [n] = s.juego.splice(de, 1);
    s.juego.splice(a, 0, n);
    s.presentacion = s.presentacion.filter((x) => s.juego.indexOf(x) > 0);
    repintar();
}
function arrastrarOrden() {
    const lista = app.querySelector('.cat-orden-lista');
    if (!lista) return;
    let de = null;
    lista.ondragstart = (e) => {
        const li = e.target.closest('[data-orden]');
        if (!li) return;
        de = Number(li.dataset.orden);
        li.classList.add('arrastrando');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(de));
    };
    lista.ondragover = (e) => {
        if (de === null) return;
        e.preventDefault();
        const li = e.target.closest('[data-orden]');
        lista.querySelectorAll('.encima').forEach((x) => x !== li && x.classList.remove('encima'));
        li?.classList.add('encima');
    };
    lista.ondragend = () => {
        de = null;
        lista.querySelectorAll('.arrastrando, .encima').forEach((x) => x.classList.remove('arrastrando', 'encima'));
    };
    lista.ondrop = (e) => {
        e.preventDefault();
        const li = e.target.closest('[data-orden]');
        if (de === null || !li) return;
        const a = Number(li.dataset.orden);
        const desde = de;
        de = null;
        moverElegido(desde, a);
    };
}

// «Mejor o peor»: cada gráfica como sale en el video, con su nombre abajo.
const LAPIZ = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.2-4.8L16.4 4a2.3 2.3 0 0 1 3.3 3.3L8.5 18.7z"/></svg>';
const figura = (n) => (fotos.get(n)?.placa ? `<canvas class="cat-figura" data-figura="${esc(n)}" width="240" height="240" role="img" aria-label="${esc(nombreDe(n))}"></canvas>` : `<img src="${src(n)}" alt="" loading="lazy">`);
function pintarFiguras() {
    const L = app.querySelectorAll('[data-figura]');
    if (!L.length) return;
    const letra = document.fonts?.load('60px Anton').catch(() => {});
    for (const cv of L) {
        const f = fotos.get(cv.dataset.figura), im = new Image();
        im.onload = () => Promise.resolve(letra).then(() => {
            if (!cv.isConnected) return;
            const c = cv.getContext('2d'), R = 104;
            c.clearRect(0, 0, 240, 240);
            c.imageSmoothingQuality = 'high';
            c.drawImage(im, 120 - R, 112 - R, 2 * R, 2 * R);
            pintarPlaca(c, 120, 112, R, f.nombre, f.placa, 'barra');
        });
        im.src = f.foto;
    }
}
const losRivales = () => opciones().filter((n) => n !== s.propio);
async function renombrar(clave, nombre) {
    const x = (await fotosQueEmpiezan(clave)).find((f) => f.clave === clave), nuevo = nombre.trim();
    if (!x || !nuevo || nuevo === x.nombre) return;
    const { clave: _c, foto, ...resto } = x;
    await guardarFoto(clave, foto, { ...resto, nombre: nuevo }).catch(() => {});
    await cargarFotos();
    repintar();
}

function repintar(arriba = false) {
    const y = window.scrollY;
    guardar();
    pintarElegir();
    window.scrollTo(0, arriba ? 0 : y);
}

function tocarElegir(e) {
    if (tocarPipeta(e)) return;
    const armar = e.target.closest('[data-armar]')?.dataset.armar;
    if (armar) return void (location.hash = armarOtra(armar));
    const nombres = e.target.closest('[data-nombres]')?.dataset.nombres;
    if (nombres) return void ponerNombres(losRivales(), nombres === 'si').then(cargarFotos).then(repintar).catch(() => {});
    const borrar = e.target.closest('[data-borrar-foto]')?.dataset.borrarFoto;
    if (borrar) {
        const nombre = nombreDe(borrar);
        if (!confirm(`¿Borrar a ${nombre} de este ${matchMedia('(pointer: fine)').matches ? 'equipo' : 'celular'}? Va a la papelera: lo podés recuperar durante ${DIAS_EN_PAPELERA} días. Las rondas ya guardadas lo conservan.`)) return;
        const pre = prefijo(), hash = location.hash;
        const pos = s.juego.indexOf(borrar), presentacion = [...s.presentacion];
        const guardada = `papelera:${borrar}:${Date.now().toString(36)}`;
        moverFoto(borrar, guardada).catch(() => false).then(async (movida) => {
            let it = null;
            try {
                if (movida) it = aLaPapelera({ tipo: 'foto', nombre, prefijo: pre, clave: borrar, guardada });
            } catch {
                await moverFoto(guardada, borrar).catch(() => {}); // sin lugar para anotarla: queda donde estaba
                return alert('No se pudo borrar: no hay lugar en este navegador.');
            }
            await cargarFotos();
            s.juego = s.juego.filter((n) => n !== borrar);
            s.presentacion = s.presentacion.filter((n) => n !== borrar && s.juego.indexOf(n) > 0);
            repintar();
            if (it) avisarBorrado(`Se borró a ${nombre}`, async () => {
                const porque = await recuperarItem(it.id);
                if (porque || !s || location.hash !== hash || prefijo() !== pre) return porque;
                await cargarFotos();
                if (pos >= 0 && !s.juego.includes(borrar)) {
                    s.juego.splice(Math.min(pos, s.juego.length), 0, borrar);
                    s.presentacion = presentacion.filter((n) => s.juego.indexOf(n) > 0);
                }
                repintar();
                return '';
            });
        });
        return;
    }
    const mover = e.target.closest('[data-mover]')?.dataset.mover;
    const sacar = e.target.closest('[data-sacar]')?.dataset.sacar;
    if (mover !== undefined) {
        const [k, d] = mover.split(':').map(Number);
        return moverElegido(k, k + d);
    }
    if (sacar !== undefined) {
        s.juego.splice(Number(sacar), 1);
        s.presentacion = s.presentacion.filter((n) => s.juego.indexOf(n) > 0);
        return repintar();
    }
    const estiloEscala = e.target.closest('[data-estilo-escala]')?.dataset.estiloEscala;
    if (estiloEscala && esEscala()) {
        if (estiloEscala === (s.estilo ?? 'escudos')) return;
        guardar();
        s = { ...leerEscala(estiloEscala), modo: 'juego' };
        guardar();
        cargarFotos().then(() => {
            if (!s) return;
            if (conGraficas() && !fotos.has(s.propio)) s.propio = '';
            if (conFotos()) s.juego = s.juego.filter((n) => fotos.has(n) && n !== s.propio);
            return calcularTonosAuto();
        }).catch(() => {}).then(() => s && repintar());
        return;
    }
    const delCat = e.target.closest('[data-catalogo]')?.dataset.catalogo;
    if (delCat) return tocarCatalogo(delCat);
    const escudo = e.target.closest('[data-escudo]')?.dataset.escudo;
    const tipo = e.target.closest('[data-tipo]')?.dataset.tipo;
    const estilo = e.target.closest('[data-estilo]')?.dataset.estilo;
    if (estilo && ESTILOS_GRILLA[estilo]) {
        // Otro estilo: sus botones, su título, sus elegidos y sus gráficas.
        if (estilo === s.estilo) return;
        guardar();
        s = { ...leerGrilla(estilo), modo: 'juego' };
        guardar();
        cargarFotos().then(completarConCatalogo).catch(() => {}).then(() => {
            if (!s) return;
            s.juego = s.juego.filter((n) => fotos.has(n));
            repintar();
        });
        return;
    } else if (escudo) {
        const k = s.juego.indexOf(escudo);
        if (k >= 0) s.juego.splice(k, 1);
        else s.juego.push(escudo);
    } else if (tipo) {
        if (tipo === 'clubes' && s.carpeta === 'Selecciones') s.carpeta = 'Bolivia';
        if (tipo === 'selecciones' && ESCUDOS_PF.Selecciones) s.carpeta = 'Selecciones';
        if (tipo !== s.tipo) s.juego = [];
        s.tipo = tipo;
        if (esEscala() && !(ESCUDOS_PF[s.carpeta] ?? []).includes(s.propio)) s.propio = propioPorDefecto(s.carpeta, s.pais);
    } else if (e.target.closest('[data-tonos-cero]')) {
        s.tonos = null;
    } else if (e.target.closest('[data-cero]')) {
        s.juego = [];
        s.presentacion = [];
    } else if (e.target.closest('[data-cargar]')) {
        if (!s.juego.length) return;
        document.getElementById('cat-archivo').click();
        return;
    } else if (e.target.closest('[data-cancha]')) {
        if (!s.juego.length) return;
        s.presentacion = M().sinPresentacion ? [] : M().primeroPasa ? [...s.juego] : s.juego.slice(1);
        guardar();
        return irALaCancha();
    } else {
        return;
    }
    repintar();
}

// En la cancha (desde un toque: prende el micrófono). Al volver, a los escudos.
function irALaCancha() {
    const e = leerEncuadre();
    const base = {
        juego: esGrilla() ? 'grilla' : esPiramide() ? 'piramide' : esEscala() ? 'escala' : 'categorias',
        tipo: s.tipo,
        pais: s.pais,
        titulo: esGrilla() ? s.titulo || '' : undefined,
        colores: esGrilla() ? GR.coloresDe({ botones: s.botones }) : esPiramide() ? PI.coloresDe({ tonos: s.tonos }) : esEscala() ? ES.coloresDe({ pais: s.pais, tonos: tonosAhora() }) : undefined,
        palabras: esGrilla() ? GR.botonesDe({ botones: s.botones }) : esEscala() ? palabrasJuego() : undefined,
        botones: esGrilla() ? s.botones : undefined,
        extra: esEscala() ? extraEscala() : undefined,
        lugar: esGrilla() ? s.titulo || 'Grilla' : esEscala() ? propioDe()?.nombre ?? s.carpeta : esJugadores() ? s.pais : s.carpeta === 'Selecciones' ? 'Selecciones' : s.carpeta,
        items: s.juego.map(itemDe),
        presentacion: s.presentacion.map((n) => src(n)),
        escala: e.escala,
        posY: e.posY
    };
    window.scrollTo(0, 0);
    pantallaCancha(app, base, () => pintarElegir());
}

// La ronda tal como va (con las marcas hechas hasta ahora).
function ronda() {
    return {
        juego: esGrilla() ? 'grilla' : esPiramide() ? 'piramide' : esEscala() ? 'escala' : 'categorias',
        tipo: s.tipo,
        pais: s.pais,
        ...(esGrilla() ? { titulo: s.titulo || '', botones: s.botones } : {}),
        ...(esEscala() ? { ...extraEscala(), palabras: palabrasJuego() } : {}),
        items: s.juego.map(itemDe),
        presentacion: s.presentacion.map((n) => src(n)),
        desde: v?.desde ?? null,
        ...(M().sinPresentacion ? {} : { ...(v?.cuadros ? { cuadros: v.cuadros } : {}), ...(Number.isFinite(v?.primero) && v.desde != null ? { primero: v.primero } : {}) }), // js/cuadros.js
        escala: v?.encuadre.escala ?? 1,
        posY: v?.encuadre.posY ?? 0,
        aciertos: (v?.marcas ?? []).map((a, k) => ((k > 0 || M().primeroPasa) && Number.isFinite(v.aparece[k]) ? { ...a, aparece: v.aparece[k] } : a)).map((a, k) => (k === 0 && M().achica && Number.isFinite(v?.achica) ? { ...a, achica: v.achica } : a)),
        aparece: v?.aparece ?? {},
        ...(M().achica && Number.isFinite(v?.achica) ? { achica: v.achica } : {})
    };
}

// UN FORMATO ES UN FORMATO. Esta pantalla la comparten Grande, Mediano, Chico (con Leyenda, Ídolo, Crack), la grilla y
// «Más grande o más chico», pero cada uno es distinto: todo lo que cambia la forma de jugar (cómo se dibuja, cómo van
// los tiempos, quién está desde el arranque, quién pasa en la presentación) lo dice su motor, acá abajo, y la pantalla
// solo le pregunta. Un formato nuevo trae su motor con TODO esto completo: nada se hereda en silencio de otro.
// (El 15/12/2026 la pantalla del video le aplicó a la grilla una regla de Grande, Mediano, Chico y no mostraba la
// grilla: PF pidió que no vuelva a pasar.)
// - todos: los elegidos están todos en la gráfica desde el arranque (la grilla) o van entrando de a uno.
// - primeroPasa: el primero también pasa en la presentación (la grilla) o entra último y se queda (los demás).
// - limitesAparece(r, k): entre qué segundos puede aparecer el k, en la pantalla del video.
// - limitesVuelve(r, k): entre qué segundos puede volver a su lugar el k después de la respuesta (la grilla: PF quiere
//   dejar más tiempo la gráfica cuando se quedan hablando del jugador), o null si en ese formato no hay «vuelve».
// - limitesOtro(r, k, j): en la grilla con RESPONDIÓ / NO SABE, entre qué segundos puede aparecer el jugador j de más
//   del mismo país (OTRO JUGADOR: 0 el segundo, 1 el tercero, 2 el cuarto); null en los demás.
const limitesApareceEnOrden = (r, k) => {
    const antes = v.marcas[k - 1];
    const min = antes ? antes.momento + seg(T.aFila) : 0;
    const este = v.marcas[k];
    return [min, este ? este.momento - seg(T.entraJuego) - 0.05 : Infinity];
};
const MOTOR_CATEGORIAS = { todos: false, primeroPasa: false, limitesAparece: limitesApareceEnOrden, limitesVuelve: null, limitesOtro: null, dibujar: dibujarCategorias, preparar: prepararCategorias, tiempos, minimoRespuesta, maximoRespuesta, limitesPresentacion, cuantosPasan };
const MOTOR_GRILLA = { todos: true, primeroPasa: true, limitesAparece: (r, k) => GR.limitesAparece(r, k), limitesVuelve: (r, k) => GR.limitesVuelve(r, k), get limitesOtro() { return s.botones === 'respondio' ? (r, k, j) => GR.limitesOtro(r, k, j) : null; }, dibujar: GR.dibujarGrilla, preparar: GR.prepararGrilla, tiempos: GR.tiempos, minimoRespuesta: GR.minimoRespuesta, maximoRespuesta: GR.maximoRespuesta, limitesPresentacion: GR.limitesPresentacion, cuantosPasan: GR.cuantosPasan };
const MOTOR_ESCALA = { todos: false, primeroPasa: false, limitesAparece: limitesApareceEnOrden, limitesVuelve: null, limitesOtro: null, dibujar: ES.dibujarEscala, preparar: ES.prepararEscala, tiempos: ES.tiempos, minimoRespuesta: ES.minimoRespuesta, maximoRespuesta: ES.maximoRespuesta, limitesPresentacion: ES.limitesPresentacion, cuantosPasan: ES.cuantosPasan };
// Sin presentación (no pasan escudos al principio): APARECE en el primero es cuándo aparece la pirámide.
// Sin APARECE (PF, 16/12/2026): la pirámide está desde el principio y el escalón que va titila solo. Los de arriba se
// marcan con su propio botón, APARECE ARRIBA, y se pueden sumar en la pantalla del video si no se subieron en el paso 1.
const esArribaAhora = (r, k) => k < r.items.length && !PI.esEscalon(r.items[k]);
// Lo que dice cada marca: la palabra de su botón (en la pirámide, a los de arriba, ARRIBA).
const palabraDeMarca = (r, a) => (esPiramide() && !PI.esEscalon(r.items[a.i]) ? 'ARRIBA' : palabrasJuego()[a.cat]);
const MOTOR_PIRAMIDE = { achica: true, sinAparece: true, sumarArriba: true, botonesAhora: (r, k) => (esArribaAhora(r, k) ? ['APARECE ARRIBA', null] : null), todos: true, primeroPasa: false, sinPresentacion: true, limitesAparece: (r, k) => PI.limitesAparece(r, k), limitesVuelve: null, limitesOtro: null, dibujar: PI.dibujarPiramide, preparar: PI.prepararPiramide, tiempos: PI.tiempos, minimoRespuesta: PI.minimoRespuesta, maximoRespuesta: PI.maximoRespuesta, limitesPresentacion: PI.limitesPresentacion, cuantosPasan: PI.cuantosPasan };
const M = () => (esGrilla() ? MOTOR_GRILLA : esPiramide() ? MOTOR_PIRAMIDE : esEscala() ? MOTOR_ESCALA : MOTOR_CATEGORIAS);

// ---------- Paso 2: el video ----------
async function empezarVideo(archivo) {
    salirDeCategorias();
    v = { archivo, url: URL.createObjectURL(archivo), marcas: [], aparece: {}, encuadre: leerEncuadre(), desde: null, audio: null, picos: null, leyendo: true, error: '', grafica: true, cuadro: 0, dibujado: '', lineaDibujada: '', ventana: 8, historia: null, paso: 0 };
    anotar(); // el punto de partida para deshacer
    pintarVideo();
    const r = ronda();
    M().preparar(r).then(() => v && (v.dibujado = '')).catch(() => {});
    const yo = v;
    // A cuántos cuadros está grabado: los tiempos de la gráfica se cuentan en esos (js/cuadros.js).
    cuadrosDelArchivo(archivo).then((c) => {
        if (v !== yo || !c) return;
        v.cuadros = c;
        v.dibujado = v.lineaDibujada = '';
        pintarMarcas();
    });
    try {
        const audio = await leerAudio(archivo);
        if (v !== yo) return;
        v.audio = audio;
        v.picos = { lejos: picos(audio, 0.02), cerca: picos(audio, 1 / 240) };
        if (v.soloSonido) ponerSonido(); // ya está el sonido: arma su reproductor
    } catch {
        if (v !== yo) return;
        v.error = `No se pudo leer el audio de este archivo${archivo.size > PESADO ? ` (pesa ${pesoTexto(archivo.size)})` : ''}. Probá con una copia más liviana del mismo video (por ejemplo, exportada en 720p) o solo con su audio: se sincroniza igual en CapCut.`;
    }
    v.leyendo = false;
    pintarEstado();
}

// El audio del archivo, en una sola pista y a 24 000 muestras por segundo: el mismo de «Cargar video» (si el navegador
// no lee el archivo entero, lo saca del .mov o del .mp4; ver leerAudioDeArchivo en js/rondas.js).
const leerAudio = (archivo) => leerAudioDeArchivo(archivo);

// ---------- La pantalla del video ----------
// A la izquierda el video con la gráfica encima; a la derecha los tres pasos; abajo, de punta a punta, la línea de
// tiempo como en CapCut: la onda de todo el video (arriba) y la de cerca (abajo), con el cursor en el medio, las marcas
// (cuándo arranca la presentación y cada respuesta) y los cuadros. Las marcas se arrastran; ← y → van de a un cuadro.
const CUADRO = () => 1 / cuadrosDeRonda(v); // los del video
const VENTANAS = [2, 4, 8, 16, 32, 64];
const AZUL = '#75aadb';
const tc = (t) => {
    const C = cuadrosDeRonda(v), f = Math.max(0, Math.round(t * C));
    return `${String(Math.floor(f / (60 * C))).padStart(2, '0')}:${String(Math.floor(f / C) % 60).padStart(2, '0')}:${String(f % C).padStart(2, '0')}`;
};
// Sin los minutos mientras no hacen falta: «04:30» es a los 4 segundos y 30 cuadros; al minuto, «01:04:30».
const tcCorto = (t) => tc(t).replace(/^00:/, '');
const colorDe = (k) => {
    if (esGrilla()) return GR.coloresDe({ botones: s.botones })[k] ?? '#888';
    if (esPiramide()) return PI.coloresDe({ tonos: s.tonos })[k] ?? '#888';
    if (esEscala()) {
        const c = ES.coloresDe({ pais: s.pais, tonos: tonosAhora() })[k] ?? '#888';
        return c.toUpperCase() === '#FFFFFF' ? '#BBBBBB' : c;
    }
    const p = placaDe(s.pais);
    const c = (p.botones ?? p.franjas)[k] ?? '#888';
    return c.toUpperCase() === '#FFFFFF' ? '#BBBBBB' : c;
};

// «Solo el sonido» (PF, 21/12/2026), como en Cargar video: sin la imagen del video (un .mov del iPhone en HDR iba a los
// saltos), suena el audio ya leído para la onda con js/reproductor-sonido.js y la gráfica se ve igual, sobre negro. Cada
// cuadro es exacto y al moverse suena un pedacito. Se recuerda en este celular, junto con el de Cargar video.
const CLAVE_SONIDO = 'pfc:cargar-video:solo-sonido';
const soloSonidoGuardado = () => {
    try {
        return localStorage.getItem(CLAVE_SONIDO) === '1';
    } catch {
        return false;
    }
};
function ponerSonido() {
    if (!v?.soloSonido) return;
    if (!(v.video instanceof ReproductorSonido) || v.video.muestras !== v.audio?.muestras) {
        v.video?.cerrar?.();
        v.video = v.audio ? new ReproductorSonido(v.audio) : null;
        ponerVelocidad(v.video);
    }
    if (v.video) v.video.onplay = v.video.onpause = () => pintarPlay();
    const cartel = document.getElementById('cat-sin-video');
    if (cartel) cartel.innerHTML = v.audio ? '<b>Solo el sonido</b><small>Sin la imagen, va más fluido. Al ir de a un cuadro suena un pedacito.</small>' : '<b>Leyendo el sonido…</b><small>En un momento aparece la onda.</small>';
    v.dibujado = '';
    pintarPlay();
}
function cambiarSoloSonido() {
    const t = ahora();
    v.video?.pause();
    v.soloSonido = !v.soloSonido;
    try {
        localStorage.setItem(CLAVE_SONIDO, v.soloSonido ? '1' : '0');
    } catch {
        /* sin lugar: vale para esta vez */
    }
    if (!v.soloSonido) v.video?.cerrar?.();
    pintarVideo();
    // Al mismo segundo en que estaba.
    const m = v.video;
    if (!m) return;
    const volver = () => {
        m.currentTime = Math.min(t, Number.isFinite(m.duration) ? m.duration : t);
        v.dibujado = '';
    };
    if (m.readyState >= 1) volver();
    else m.addEventListener('loadedmetadata', volver, { once: true });
}

function pintarVideo() {
    const palabras = palabrasJuego();
    v.soloSonido ??= soloSonidoGuardado();
    app.onclick = tocarVideo;
    app.innerHTML = `
<section class="pagina cat-marcar">
  <div class="arriba"><button class="volver" data-volver>${flecha} Escudos</button><p class="paso cat-paso">PASO 2 DE 2 · EL VIDEO · <span>${esc(v.archivo.name)} · ${pesoTexto(v.archivo.size)}</span></p><p class="marca">PF CANCHA</p></div>
  <div class="cat-cuerpo">
    <div class="cat-izq">
      <div class="cat-pantalla" id="cat-pantalla">
        ${v.soloSonido ? '<p class="cat-sin-video" id="cat-sin-video"></p>' : '<video id="cat-video" playsinline preload="auto"></video>'}
        <canvas id="cat-encima" width="540" height="960"></canvas>
      </div>
      <button class="ronda-texto fv-ver" data-accion="ver">${v.soloSonido ? 'Ver el video' : 'Solo el sonido'}</button>
    </div>
    <div class="cat-linea">
      <div class="cat-transporte">
        <button class="ronda-chico" data-saltar="-5" title="5 segundos para atrás">−5 s</button>
        <button class="ronda-chico" data-saltar="-c" title="Un cuadro para atrás (←)">◀ 1 cuadro</button>
        <button class="ronda-chico fuerte" data-accion="play" id="cat-play">${iconoPlay}Reproducir</button>
        ${htmlVelocidad('data-accion="velocidad"')}
        <button class="ronda-chico" data-saltar="c" title="Un cuadro para adelante (→)">1 cuadro ▶</button>
        <button class="ronda-chico" data-saltar="5" title="5 segundos para adelante">+5 s</button>
        <span class="cat-reloj" id="cat-reloj">00:00:00</span>
        ${v.archivo?.type.startsWith('audio/') ? '' : '<button class="ronda-chico cortar-video" data-accion="cortar" id="cat-cortar" title="Guarda las marcas y te lleva a cortar el video, con la gráfica ya puesta"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6.5" r="2.8"/><circle cx="6" cy="17.5" r="2.8"/><path d="M8.3 8.3L20 18M8.3 15.7L20 6"/></svg>CORTAR EL VIDEO</button>'}
        <span class="cat-zoom"><button class="ronda-chico" data-zoom="1" title="Ver más tiempo">−</button><button class="ronda-chico" data-zoom="-1" title="Ver más de cerca">+</button></span>
      </div>
      <canvas class="cat-lejos" id="cat-lejos" aria-label="Todo el video: clic para ir a ese momento"></canvas>
      <canvas class="cat-cerca" id="cat-cerca" aria-label="De cerca: arrastrá para moverte, o arrastrá una marca para correrla"></canvas>
      <p class="ronda-teclas">Arriba, todo el video: clic para ir ahí. Abajo, de cerca: arrastrá para moverte (o con el trackpad), arrastrá una marca para correrla. Teclado: <kbd>←</kbd> <kbd>→</kbd> un cuadro (con <kbd>Mayús</kbd>, 1 s) · <kbd>↑</kbd> <kbd>↓</kbd> la marca anterior o la siguiente · <kbd>⌘+</kbd> <kbd>⌘−</kbd> acercar o alejar · <kbd>Espacio</kbd> reproducir o pausar · <kbd>A</kbd> aparece el escudo · <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> la categoría · <kbd>⌫</kbd> deshacer · <kbd>P</kbd> la presentación arranca acá${M().limitesOtro ? ' · <kbd>O</kbd> otro jugador del mismo país' : ''}${M().limitesVuelve ? ' · <kbd>V</kbd> vuelve a su lugar el último que contestó' : ''} · <kbd>G</kbd> ver u ocultar la gráfica · <kbd>⌘Z</kbd> deshacer y <kbd>⌘⇧Z</kbd> rehacer.</p>
    </div>
    <div class="cat-der">
      <p class="ronda-nota" id="cat-estado"></p>
      <div class="cat-seccion"${M().sinPresentacion ? ' hidden style="display: none"' : ''}>
        <h2><span>1</span>¿Cuándo empiezan a pasar los escudos?</h2>
        <p class="ronda-nota" id="cat-pres"></p>
        <div class="cat-dos" id="cat-pres-botones">
          <button class="ronda-chico" data-accion="presentacion">Acá arrancan <kbd>P</kbd></button>
          <button class="ronda-chico" data-accion="sola" id="cat-sola">Que vayan solos</button>
        </div>
        <button class="ronda-texto" data-accion="sin-pres" id="cat-sin-pres">Sin presentación</button>
        <p class="cat-pool-titulo">Los que pueden pasar (tocá para sumar o sacar):</p>
        <div class="cat-pool" id="cat-pool"></div>
      </div>
${M().achica ? `
      <div class="cat-seccion">
        <h2><span>1</span>Presentación <small class="cat-opcional">opcional</small></h2>
        <p class="ronda-explica" id="cat-achica-nota"></p>
        <button class="ronda-chico cat-aparece" data-accion="achica" id="cat-achica">SE ACHICA <kbd>P</kbd></button>
      </div>
      <div class="cat-seccion">
        <h2><span>2</span>Las respuestas</h2>
        <div class="cat-ahora" id="cat-ahora"></div>
        <div class="cat-botones cat-botones-dos">${palabras.map((p, k) => `<button class="cat-categoria" data-cat="${k}" style="--club:${colorDe(k)}"><kbd>${k + 1}</kbd>${esc(p)}</button>`).join('')}</div>
        <div class="cat-dos">
          <button class="ronda-chico" data-accion="deshacer" title="Deshacer la última marca">Deshacer <kbd>⌫</kbd></button>
          <button class="ronda-chico" data-accion="grafica" id="cat-grafica"></button>
        </div>
        <div class="ronda-aciertos" id="cat-marcas"></div>
      </div>
      <div class="cat-seccion">
        <h2><span>3</span>Los de arriba <small class="cat-opcional">si los nombra</small></h2>
        <div class="cat-arriba" id="cat-arriba"></div>
        <label class="ronda-chico cat-sumar-arriba">+ Sumar uno de arriba<input type="file" id="cat-sumar-arriba" accept="image/*" multiple hidden></label>
      </div>
` : `
      <div class="cat-seccion">
        <h2>${M().sinAparece ? `<span>1</span>Mirá el video: cuando contesta, tocá ${palabrasJuego().join(' (1) o ')} (2). Si al final nombra a los de arriba, tocá APARECE ARRIBA (1) cuando nombra a cada uno` : `<span>2</span>Cuando el entrevistador nombra al ${palabrasDelTipo().uno}, tocá APARECE; cuando el hincha dice la categoría, tocá la categoría`}</h2>
        <div class="cat-ahora" id="cat-ahora"></div>
        ${M().sinAparece ? '' : '<button class="ronda-chico cat-aparece" data-accion="aparece" id="cat-aparece">APARECE <kbd>A</kbd></button>'}
        ${M().limitesOtro ? '<button class="ronda-chico cat-aparece" data-accion="otro" id="cat-otro">OTRO JUGADOR <kbd>O</kbd></button><p class="ronda-explica">Si nombra a otro del mismo país: desde acá aparecen juntos, uno al lado del otro. Cada vez que lo tocás se suma uno más (hasta 4). Sus gráficas son «-si2», «-si3» y «-si4»; si no las subiste, se ponen en Rondas.</p>' : ''}
        ${M().limitesVuelve ? '<button class="ronda-chico cat-aparece" data-accion="vuelve" id="cat-vuelve">VUELVE A SU LUGAR <kbd>V</kbd></button><p class="ronda-explica">El último que contestó vuelve a su lugar recién acá (si no, vuelve solo, 1 s después de la respuesta). Para dejar más tiempo la gráfica cuando se quedan hablando de él.</p>' : ''}
        <div class="cat-botones">${palabras.map((p, k) => `<button class="cat-categoria" data-cat="${k}" style="--club:${colorDe(k)}"><kbd>${k + 1}</kbd>${esc(p)}</button>`).join('')}</div>
        <div class="cat-dos">
          <button class="ronda-chico" data-accion="deshacer" title="Deshacer la última marca">Deshacer <kbd>⌫</kbd></button>
          <button class="ronda-chico" data-accion="grafica" id="cat-grafica"></button>
        </div>
        <div class="ronda-aciertos" id="cat-marcas"></div>
      </div>
`}
      <details class="ronda-caja cat-encuadre-caja">
        <summary><b>Tamaño y lugar de la gráfica</b><small id="cat-encuadre-resumen"></small></summary>
        <p class="ronda-explica">Escribí acá lo que pondrías en CapCut (Escala y Posición Y) y en CapCut dejá la gráfica en 100 % y 0: así los escudos entran desde el borde de la pantalla y no aparecen cortados.</p>
        <div class="ronda-fila"><label class="ronda-etq" for="cat-escala">Escala</label><input class="ronda-campo" id="cat-escala" type="number" step="1" min="${ENCUADRE.escala.min * 100}" max="${ENCUADRE.escala.max * 100}" data-encuadre="escala"><span class="ronda-unidad">%</span></div>
        <div class="ronda-fila"><label class="ronda-etq" for="cat-posy">Posición Y</label><input class="ronda-campo" id="cat-posy" type="number" step="1" min="${ENCUADRE.posY.min}" max="${ENCUADRE.posY.max}" data-encuadre="posY"><span class="ronda-unidad">más es más arriba</span></div>
      </details>
      <div class="cat-seccion">
        <h2><span>${M().achica ? 4 : 3}</span>Guardá y armá el video</h2>
        <button class="boton" data-accion="guardar" id="cat-guardar">GUARDAR Y AJUSTAR</button>
        <p class="ronda-nota">Se abre la ronda: si algo quedó corrido lo corregís ahí, y tocás ARMAR VIDEO.</p>
      </div>
    </div>
  </div>
</section>`;
    const video = document.getElementById('cat-video');
    if (v.soloSonido) ponerSonido();
    else {
        v.video = video;
        ponerVelocidad(video);
        video.src = v.url;
        video.onloadedmetadata = () => {
            v.dibujado = '';
            pintarEstado();
        };
        video.onerror = () => {
            v.errorVideo = true;
            pintarEstado();
        };
        video.onplay = video.onpause = () => pintarPlay();
    }
    // Tamaño y lugar: se escriben los números como en CapCut.
    app.querySelector('.cat-encuadre-caja').addEventListener('change', (e) => {
        const campo = e.target.dataset?.encuadre;
        const n = Number(String(e.target.value).replace(',', '.'));
        if (!campo || !Number.isFinite(n) || !v) return;
        if (campo === 'escala') v.encuadre.escala = Math.max(ENCUADRE.escala.min, Math.min(ENCUADRE.escala.max, Math.round(n) / 100));
        else v.encuadre.posY = Math.max(ENCUADRE.posY.min, Math.min(ENCUADRE.posY.max, Math.round(n)));
        e.target.blur();
        guardarEncuadre(v.encuadre);
        pintarMarcas();
    });
    document.getElementById('cat-arriba')?.addEventListener('change', (e) => {
        const n = e.target.dataset?.cambiarArriba;
        const archivo = e.target.files?.[0];
        if (!n || !archivo || !v) return;
        e.target.value = '';
        cambiarArriba(n, archivo);
    });
    const sumar = document.getElementById('cat-sumar-arriba');
    if (sumar) sumar.onchange = async (e) => {
        const archivos = [...(e.target.files ?? [])];
        e.target.value = '';
        if (!archivos.length || !v) return;
        const antes = new Set(fotos.keys());
        for (const archivo of archivos) await subirFotos([archivo], { pintar: false }); // de a uno, en el orden en que se eligieron
        const nuevas = [...fotos.keys()].filter((n) => !antes.has(n));
        s.juego.push(...nuevas);
        guardar();
        M().preparar(ronda()).then(() => v && (v.dibujado = '')).catch(() => {});
        pintarMarcas();
    };
    manejarLejos(document.getElementById('cat-lejos'));
    manejarCerca(document.getElementById('cat-cerca'));
    addEventListener('keydown', teclas);
    addEventListener('resize', acomodarEncima);
    pintarEstado();
    pintarMarcas();
    pintarPlay();
    despertar();
    v.cuadro = requestAnimationFrame(vuelta);
}
// El redibujo de la pantalla del video (PF, 18/12/2026: la batería). 60 veces por segundo mientras el video suena, se
// lee su audio o se acaba de tocar algo, igual que antes; en pausa y sin tocar nada, se fija 4 veces por segundo si
// cambió algo. Cualquier toque, tecla, ruedita o cambio del video la despierta al instante.
function vuelta() {
    if (!v) return;
    v.dormido = null;
    dibujarTodo();
    const activo = (v.video && !v.video.paused) || v.leyendo || performance.now() < (v.despierto ?? 0);
    if (activo) v.cuadro = requestAnimationFrame(vuelta);
    else v.dormido = setTimeout(vuelta, 250);
}
function despertar() {
    if (!v) return;
    v.despierto = performance.now() + 1500;
    if (v.dormido) {
        clearTimeout(v.dormido);
        v.dormido = null;
        v.cuadro = requestAnimationFrame(vuelta);
    }
}
// Los eventos del video no suben: se escuchan al bajar (con captura), una sola vez para siempre.
for (const ev of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'play', 'pause', 'seeking', 'seeked', 'loadeddata', 'durationchange']) document.addEventListener(ev, despertar, { capture: true, passive: true });
addEventListener('resize', despertar);

function acomodarEncima() {
    if (v) v.dibujado = '';
}

const duracion = () => v?.video?.duration || (v?.audio ? v.audio.muestras.length / v.audio.frecuencia : 0) || 1;
const ahora = () => v?.video?.currentTime || 0;
function irA(t) {
    const video = v?.video;
    if (!video) return;
    video.currentTime = Math.max(0, Math.min(duracion(), Math.round(t * 60) / 60));
    v.dibujado = '';
}

// Lo más fuerte de cada tramo de `paso` segundos, de 0 a 1.
function picos(audio, paso) {
    const n = Math.max(1, Math.round(audio.frecuencia * paso));
    const salida = new Float32Array(Math.ceil(audio.muestras.length / n));
    for (let k = 0; k < salida.length; k++) {
        let p = 0;
        const fin = Math.min(audio.muestras.length, (k + 1) * n);
        for (let i = k * n; i < fin; i++) {
            const a = Math.abs(audio.muestras[i]);
            if (a > p) p = a;
        }
        salida[k] = p;
    }
    const orden = Float32Array.from(salida).sort();
    const tope = orden[Math.floor(orden.length * 0.995)] || 1;
    for (let k = 0; k < salida.length; k++) salida[k] = Math.min(1, salida[k] / tope);
    return { paso, valores: salida };
}

// Las marcas que se ven en la línea: dónde arranca la presentación (azul; punteada si va sola) y cada respuesta.
function marcasDeLinea() {
    const r = ronda();
    const lista = [];
    if (v.desde != null || r.aciertos.length) lista.push({ que: 'p', t: M().tiempos(r).desde, color: AZUL, texto: v.desde == null ? 'Presentación (sola)' : 'Arranca la presentación', sola: v.desde == null });
    v.marcas.forEach((a, k) => lista.push({ que: k, t: a.momento, color: colorDe(a.cat), texto: `${r.items[a.i]?.nombre ?? ''} · ${palabraDeMarca(r, a)}` }));
    // Cuándo vuelve a su lugar, si se marcó (punteada blanca, como «aparece»).
    if (M().limitesOtro) v.marcas.forEach((a, k) => GR.otrosDe(r, a).forEach((t, j) => lista.push({ que: `o${k}.${j}`, t, color: '#FFFFFF', texto: `${['otro', 'tercero', 'cuarto'][j]} de ${r.items[a.i]?.nombre ?? ''}`, sola: true, abajo: true })));
    if (M().limitesVuelve) v.marcas.forEach((a, k) => Number.isFinite(a.vuelve) && lista.push({ que: `v${k}`, t: a.vuelve, color: '#FFFFFF', texto: `vuelve ${r.items[a.i]?.nombre ?? ''}`, sola: true, abajo: true }));
    // Cuándo aparece cada escudo, si se marcó (punteada blanca).
    Object.entries(v.aparece).forEach(([k, t]) => {
        if ((Number(k) > 0 || M().primeroPasa) && Number(k) <= v.marcas.length && Number.isFinite(t)) lista.push({ que: `a${k}`, t, color: '#FFFFFF', texto: `aparece ${r.items[k]?.nombre ?? ''}`, sola: true, abajo: true });
    });
    return lista;
}

function lienzo(id) {
    const c = document.getElementById(id);
    if (!c) return null;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
    }
    const x = c.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { c, x, w: c.clientWidth, h: c.clientHeight };
}

function barras(x, p, t0, t1, w, h, color) {
    if (!p) return;
    x.fillStyle = color;
    const porPx = (t1 - t0) / w;
    for (let px = 0; px < w; px++) {
        const a = t0 + px * porPx, b = a + porPx;
        if (b < 0) continue;
        let m = 0;
        for (let k = Math.max(0, Math.floor(a / p.paso)); k <= Math.floor(b / p.paso) && k < p.valores.length; k++) m = Math.max(m, p.valores[k]);
        const alto = Math.max(1, m * (h - 6));
        x.fillRect(px, (h - alto) / 2, 1, alto);
    }
}

function dibujarTodo() {
    dibujarEncima();
    const video = v.video;
    const t = ahora();
    const relojito = document.getElementById('cat-reloj');
    const texto = `${tc(t)} / ${tc(duracion())}`;
    if (relojito && relojito.textContent !== texto) relojito.textContent = texto; // si no cambió, no se toca
    const lejos = document.getElementById('cat-lejos');
    const clave = `${t}|${v.ventana}|${v.desde}|${JSON.stringify(v.aparece)}|${v.marcas.map((a) => a.momento + ':' + a.cat).join(',')}|${lejos?.clientWidth}|${Boolean(v.picos)}|${v.encima ?? ''}|${video?.duration}|${v.leyendo}`;
    if (clave === v.lineaDibujada) return;
    v.lineaDibujada = clave;
    dibujarLejos(t);
    dibujarCerca(t);
}

function dibujarLejos(t) {
    const l = lienzo('cat-lejos');
    if (!l) return;
    const { x, w, h } = l;
    const D = duracion();
    x.clearRect(0, 0, w, h);
    x.fillStyle = '#0d1410';
    x.fillRect(0, 0, w, h);
    barras(x, v.picos?.lejos, 0, D, w, h, '#3d5a48');
    const enX = (s2) => (s2 / D) * w;
    // La parte que se ve de cerca.
    const a = t - v.ventana / 2;
    x.fillStyle = 'rgba(117,170,219,0.16)';
    x.fillRect(enX(a), 0, enX(v.ventana), h);
    for (const mk of marcasDeLinea()) {
        x.fillStyle = mk.color;
        x.fillRect(Math.round(enX(mk.t)) - 1, 0, 2, h);
    }
    x.fillStyle = '#ffd34d';
    x.fillRect(Math.round(enX(t)) - 1, 0, 2, h);
    if (v.leyendo) {
        x.fillStyle = 'rgba(255,255,255,0.75)';
        x.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
        x.textBaseline = 'middle';
        x.fillText('Leyendo el audio…', 10, h / 2);
    }
}

function dibujarCerca(t) {
    const l = lienzo('cat-cerca');
    if (!l) return;
    const { x, w, h } = l;
    const W = v.ventana, t0 = t - W / 2, t1 = t + W / 2;
    const enX = (s2) => ((s2 - t0) / W) * w;
    x.clearRect(0, 0, w, h);
    x.fillStyle = '#0d1410';
    x.fillRect(0, 0, w, h);
    // Antes del 0 y después del final, más oscuro.
    x.fillStyle = '#060a08';
    if (t0 < 0) x.fillRect(0, 0, enX(0), h);
    if (t1 > duracion()) x.fillRect(enX(duracion()), 0, w - enX(duracion()), h);
    // Cuadros (si se ven separados) y segundos.
    const C = cuadrosDeRonda(v), pxCuadro = w / (W * C);
    x.font = '600 10px "Plus Jakarta Sans", system-ui, sans-serif';
    x.textBaseline = 'top';
    if (pxCuadro >= 3) {
        x.fillStyle = 'rgba(255,255,255,0.07)';
        for (let f = Math.ceil(Math.max(0, t0) * C); f <= t1 * C; f++) if (f % C) x.fillRect(Math.round(enX(f / C)), h - (f % 10 ? 5 : 10), 1, f % 10 ? 5 : 10);
    }
    const cada = W <= 8 ? 1 : W <= 32 ? 5 : 10;
    for (let s2 = Math.ceil(Math.max(0, t0) / cada) * cada; s2 <= t1; s2 += cada) {
        x.fillStyle = 'rgba(255,255,255,0.12)';
        x.fillRect(Math.round(enX(s2)), 0, 1, h);
        x.fillStyle = 'rgba(255,255,255,0.45)';
        if (s2 < 60 || (w / W) * cada > 52 || s2 % (2 * cada) === 0) x.fillText(tcCorto(s2), Math.round(enX(s2)) + 3, 3); // con los minutos, en el celular no entran todos
    }
    barras(x, v.picos?.cerca, t0, t1, w, h, '#5d8f6e');
    // Las marcas, con su cartel.
    x.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
    for (const mk of marcasDeLinea()) {
        const px = Math.round(enX(mk.t));
        if (px < -200 || px > w + 200) continue;
        x.fillStyle = mk.color;
        if (mk.sola) {
            for (let y = 0; y < h; y += 6) x.fillRect(px - 1, y, 2, 3);
        } else {
            x.fillRect(px - 1, 0, 3, h);
        }
        const ancho = x.measureText(mk.texto).width + 10;
        const y = mk.que === 'p' || mk.abajo ? h - 22 : 16;
        x.fillRect(px, y, ancho, 18);
        x.fillStyle = luminancia(mk.color) > 0.5 ? '#0a0f0c' : '#fff'; // el cartel blanco de «aparece», con letras oscuras
        x.textBaseline = 'middle';
        x.fillText(mk.texto, px + 5, y + 9);
        x.textBaseline = 'top';
    }
    // El cursor, en el medio.
    x.fillStyle = '#ffd34d';
    x.fillRect(Math.round(w / 2) - 1, 0, 2, h);
    x.beginPath();
    x.moveTo(w / 2 - 6, 0);
    x.lineTo(w / 2 + 6, 0);
    x.lineTo(w / 2, 8);
    x.fill();
}

// Arriba, todo el video: tocar o arrastrar lleva el video a ese momento.
function manejarLejos(c) {
    if (!c) return;
    const tiempo = (e) => {
        const caja = c.getBoundingClientRect();
        return Math.max(0, Math.min(1, (e.clientX - caja.left) / caja.width)) * duracion();
    };
    c.onpointerdown = (e) => {
        c.setPointerCapture(e.pointerId);
        irA(tiempo(e));
        c.onpointermove = (ev) => irA(tiempo(ev));
    };
    c.onpointerup = c.onpointercancel = () => {
        c.onpointermove = null;
    };
}

// Abajo, de cerca: arrastrar mueve la cinta (el cursor queda en el medio); arrastrar una marca la corre; un toque sin
// arrastrar lleva el video ahí. Con el trackpad, de costado se mueve y pellizcando se acerca o aleja.
function manejarCerca(c) {
    if (!c) return;
    const enT = (clientX) => {
        const caja = c.getBoundingClientRect();
        return ahora() + ((clientX - caja.left) / caja.width - 0.5) * v.ventana;
    };
    const marcaEn = (clientX) => {
        const caja = c.getBoundingClientRect();
        let mejor = null, dist = 8;
        for (const mk of marcasDeLinea()) {
            const px = caja.left + ((mk.t - ahora()) / v.ventana + 0.5) * caja.width;
            if (Math.abs(px - clientX) <= dist) {
                dist = Math.abs(px - clientX);
                mejor = mk;
            }
        }
        return mejor;
    };
    c.onpointermove = (e) => {
        if (c.dataset.arrastra) return;
        c.style.cursor = marcaEn(e.clientX) ? 'ew-resize' : 'grab';
    };
    c.onpointerdown = (e) => {
        v.video?.pause();
        c.setPointerCapture(e.pointerId);
        const mk = marcaEn(e.clientX);
        const x0 = e.clientX, t0 = ahora();
        let movio = false;
        c.dataset.arrastra = '1';
        c.style.cursor = mk ? 'ew-resize' : 'grabbing';
        c.onpointermove = (ev) => {
            if (Math.abs(ev.clientX - x0) > 3) movio = true;
            if (!movio) return;
            if (mk) moverMarca(mk.que, enT(ev.clientX));
            else irA(t0 - ((ev.clientX - x0) / c.getBoundingClientRect().width) * v.ventana);
        };
        const soltar = (ev) => {
            c.onpointermove = null;
            delete c.dataset.arrastra;
            if (!movio && !mk) irA(enT(ev.clientX));
            if (mk && movio) pintarMarcas();
            if (mk && movio) anotar();
            manejarCerca(c);
        };
        c.onpointerup = c.onpointercancel = soltar;
    };
    let pellizco = 0;
    c.onwheel = (e) => {
        e.preventDefault();
        // Pellizcar en el trackpad manda muchos eventos chiquitos: un paso de zoom cada 40 de recorrido, no uno por
        // evento (si no, salta de golpe de muy lejos a muy cerca).
        if (e.ctrlKey) {
            pellizco += e.deltaY;
            if (Math.abs(pellizco) < 40) return;
            const paso = pellizco > 0 ? 1 : -1;
            pellizco = 0;
            return acercar(paso);
        }
        const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        irA(ahora() + (d / c.getBoundingClientRect().width) * v.ventana);
    };
}

function acercar(paso) {
    const k = Math.max(0, Math.min(VENTANAS.length - 1, VENTANAS.indexOf(v.ventana) + paso));
    v.ventana = VENTANAS[k];
    v.dibujado = '';
}

// Corre una marca, sin pasarse de lo que se puede (una respuesta, cuando su escudo ya llegó al centro y antes de que
// tenga que llegar el que sigue; la presentación, antes de que no llegue el primer club).
function moverMarca(que, t) {
    const r = ronda();
    const redondo = (x) => Math.round(x * 60) / 60;
    if (que === 'p') {
        const [min, max] = M().limitesPresentacion(r);
        v.desde = redondo(Math.max(min, Math.min(max, t)));
    } else if (String(que).startsWith('a')) {
        const k = Number(String(que).slice(1));
        const [min, max] = limitesApareceVideo(r, k);
        const pasaban = pasanAhora(r);
        v.aparece[k] = redondo(Math.max(min, Math.min(max, t)));
        if (k === 0) hacerLugarEnLaPresentacion(pasaban);
    } else if (String(que).startsWith('o')) {
        const [k, j] = String(que).slice(1).split('.').map(Number);
        const [min, max] = M().limitesOtro(r, k, j);
        v.marcas[k][GR.OTROS[j]] = redondo(Math.max(min, Math.min(max, t)));
    } else if (String(que).startsWith('v')) {
        const k = Number(String(que).slice(1));
        const [min, max] = M().limitesVuelve(r, k);
        v.marcas[k].vuelve = redondo(Math.max(min, Math.min(max, t)));
    } else {
        const a = v.marcas[que];
        a.momento = redondo(Math.max(M().minimoRespuesta(r, que), Math.min(M().maximoRespuesta(r, que), t)));
        a.toque = a.momento;
    }
    v.dibujado = '';
}

function dibujarEncima() {
    const c = document.getElementById('cat-encima');
    if (!v.video || !c) return;
    const t = ahora();
    const clave = `${t}|${v.grafica}|${v.marcas.map((a) => a.momento + ':' + a.cat).join(',')}|${v.desde}|${s.presentacion.join(',')}|${JSON.stringify(v.aparece)}|${v.encuadre.escala}|${v.encuadre.posY}`;
    if (clave === v.dibujado) return;
    v.dibujado = clave;
    v.lineaDibujada = '';
    const x = c.getContext('2d');
    if (!v.grafica) return x.clearRect(0, 0, c.width, c.height);
    let r = ronda();
    // Solo hasta el escudo que va ahora (los que siguen todavía no entraron). Antes de la primera respuesta, si la
    // presentación va sola, todavía no se sabe dónde va: solo la placa. En la grilla, en cambio, están todos desde el
    // arranque, cada uno en su lugar (así se diseñó): no se corta ninguno.
    if (!M().todos) r = { ...r, items: r.items.slice(0, r.aciertos.length + 1) };
    if (r.desde == null && !r.aciertos.length) r = { ...r, ...(M().todos ? {} : { items: [] }), presentacion: [] };
    M().dibujar(x, t, r, r.aciertos, { fondo: false });
}

function pintarPlay() {
    const b = document.getElementById('cat-play');
    if (!b || !v?.video) return;
    b.innerHTML = v.video.paused ? `${iconoPlay}Reproducir` : `${iconoPausa}Pausa`;
}

function pintarEstado() {
    const caja = document.getElementById('cat-estado');
    if (!caja || !v) return;
    if (v.errorVideo) caja.innerHTML = '<span class="rojo">Este navegador no puede mostrar este video. Probá en Safari, o con una copia en H.264 (por ejemplo, exportada desde CapCut).</span>';
    else if (v.error) caja.innerHTML = `<span class="rojo">${esc(v.error)}</span>`;
    else if (v.leyendo) caja.textContent = `Leyendo el audio del video… (${pesoTexto(v.archivo.size)}${v.archivo.size > PESADO ? '; es pesado, puede tardar o no llegar' : ''}). Mientras, ya podés buscar dónde arranca.`;
    else caja.textContent = '';
    caja.hidden = !caja.textContent;
    pintarMarcas();
}

// Los escudos que pueden pasar en la presentación: los del juego, salvo el primero. Se suman o sacan sin perder las marcas.
function pintarPool() {
    const caja = document.getElementById('cat-pool');
    if (!caja) return;
    const r = ronda();
    const pasan = new Set(r.presentacion.slice(0, M().cuantosPasan(r)));
    caja.innerHTML = s.juego.map((n, k) => {
        const imagen = src(n);
        if (k === 0 && !M().primeroPasa) return `<span class="cat-pool-escudo primero" title="${esc(nombreDe(n))}: entra último y se queda"><img src="${imagen}" alt=""><small>al final</small></span>`;
        const esta = s.presentacion.includes(n);
        return `<button class="cat-pool-escudo${esta ? ' si' : ''}${esta && !pasan.has(imagen) ? ' sobra' : ''}" data-pool="${esc(n)}" title="${esc(nombreDe(n))}${esta && !pasan.has(imagen) ? ': no entra en el tiempo' : ''}"><img src="${imagen}" alt=""></button>`;
    }).join('');
}

function pintarMarcas() {
    if (!v) return;
    const r = ronda();
    const n = r.items.length;
    const k = v.marcas.length;
    const caja0 = document.getElementById('cat-ahora');
    if (caja0) {
        caja0.innerHTML = esPiramide()
            ? (k < n
                ? `${PI.esEscalon(r.items[k]) ? '' : `<img src="${r.items[k].src}" alt="">`}<span><small>${k + 1} DE ${n} · AHORA VA</small><b>${PI.esEscalon(r.items[k]) ? `Top ${esc(PI.numeroDe(r.items[k]))}` : esc(r.items[k].nombre)}</b><small class="cat-cuando">${PI.esEscalon(r.items[k]) ? 'Su escalón titila solo. Cuando contesta: SÍ (1) o NO (2).' : 'Uno de arriba: cuando lo nombra, APARECE ARRIBA (1).'}</small></span>`
                : `<span><small>LISTO</small><b>Los ${n} ubicados</b><small class="cat-cuando">Si nombra a los de arriba, sumalos con «+ Sumar uno de arriba».</small></span>`)
            : k < n
            ? `<img src="${r.items[k].src}" alt=""><span><small>${k + 1} DE ${n} · AHORA VA</small><b>${esc(r.items[k].nombre)}</b><small class="cat-cuando">${esGrilla()
                ? (Number.isFinite(v.aparece[k]) ? `Crece en ${tcCorto(v.aparece[k])}` : k === 0 ? 'Crece solo, 1 s antes de la respuesta (con APARECE lo corrés)' : 'Crece solo, apenas vuelve el anterior (con APARECE lo corrés)')
                : k === 0
                ? (v.desde == null ? 'Aparece al final de la presentación (con APARECE la corrés)' : `Aparece al final de la presentación, en ${tcCorto(M().tiempos(r).entra[0])}`)
                : Number.isFinite(v.aparece[k]) ? `Aparece en ${tcCorto(v.aparece[k])}` : 'Aparece solo, medio segundo después de la respuesta anterior'}</small></span>`
            : `<span><small>LISTO</small><b>Los ${n} ubicados</b></span>`;
    }
    const palabras = palabrasJuego();
    const caja = document.getElementById('cat-marcas');
    if (caja) {
        caja.innerHTML = v.marcas.map((a) => `<button class="ronda-acierto" data-ir="${a.momento}" style="--club:${colorDe(a.cat)}"><b>${esc(r.items[a.i].nombre)}</b><small>${esc(palabraDeMarca(r, a))} · ${tcCorto(a.momento)}</small></button>`).join('');
    }
    const pres = document.getElementById('cat-pres');
    if (pres) {
        const pasan = M().cuantosPasan(r), total = r.presentacion.length;
        const cuantos = total ? (pasan === total ? `pasan los ${total}` : `pasan ${pasan} de los ${total} (los prendidos; tocá uno apagado y pasa también)`) : 'no pasa ninguno';
        const primero = esGrilla() ? 'después crece el primero' : `${r.items[0]?.nombre ?? 'el primer club'} queda en el centro`;
        pres.textContent = !total
            ? `Sin presentación: ${esGrilla() ? 'la grilla está desde el principio y el primero crece cuando lo preguntan' : 'el primero aparece solo, sin que pase nadie antes'}. Para ponerla, tocá «Poner la presentación» o sumá alguno de abajo.`
            : !r.aciertos.length
            ? (v.desde == null
                ? `Ahora van solos: van a pasar justo antes de la primera respuesta. Si querés que empiecen en otro momento, llevá el video hasta ahí y tocá «Acá arrancan».`
                : `Empiezan a pasar en ${tcCorto(v.desde)}. Cuántos pasan depende de cuándo conteste el hincha la primera: van los que entren.`)
            : v.desde == null
                ? `Van solos: ${cuantos} y ${primero} ${seg1(ESPERA)} antes de que el hincha conteste.`
                : `Empiezan a pasar en ${tcCorto(v.desde)}: ${cuantos} y ${primero} en ${tcCorto(M().tiempos(r).llega[0])}.`;
    }
    pintarPool();
    // Con la presentación o sin ella: un toque saca a todos o los vuelve a poner.
    const sinPres = document.getElementById('cat-sin-pres');
    if (sinPres) sinPres.textContent = s.presentacion.length ? 'Sin presentación (sacar a todos)' : 'Poner la presentación (todos)';
    const presBotones = document.getElementById('cat-pres-botones');
    if (presBotones) presBotones.hidden = !s.presentacion.length;
    const sola = document.getElementById('cat-sola');
    if (sola) sola.disabled = v.desde == null;
    document.querySelectorAll('.cat-categoria').forEach((b) => (b.disabled = k >= n));
    // Los botones de lo que va ahora, si el formato los cambia (la pirámide: a los de arriba, APARECE ARRIBA).
    const propios = M().botonesAhora?.(r, k);
    document.querySelectorAll('.cat-categoria').forEach((b) => {
        const c = Number(b.dataset.cat);
        b.hidden = !!propios && propios[c] == null;
        b.innerHTML = `<kbd>${c + 1}</kbd>${esc(propios?.[c] ?? palabras[c])}`;
    });
    pintarArriba();
    const notaAchica = document.getElementById('cat-achica-nota');
    if (notaAchica) notaAchica.textContent = Number.isFinite(v.achica)
        ? `El jugador arranca grande y se achica en ${tcCorto(v.achica)}. Tocalo de nuevo para correrlo; «Deshacer» lo saca.`
        : 'Tocalo cuando dice «top 100»: el jugador arranca grande al lado de la pirámide y ahí se achica a su lugar. Si no lo tocás, arranca chico.';
    const ap = document.getElementById('cat-aparece');
    if (ap) ap.disabled = k >= n;
    const g = document.getElementById('cat-guardar');
    if (g) {
        g.disabled = !k || !v.audio;
        g.textContent = k && k < n ? `GUARDAR ${k === 1 ? 'EL PRIMERO' : `LOS ${k}`} Y AJUSTAR` : 'GUARDAR Y AJUSTAR';
    }
    const co = document.getElementById('cat-cortar');
    if (co) co.disabled = !k || !v.audio;
    const gr = document.getElementById('cat-grafica');
    if (gr) gr.textContent = v.grafica ? 'Ocultar gráfica' : 'Ver gráfica';
    const escala = Math.round(v.encuadre.escala * 100), posY = Math.round(v.encuadre.posY);
    const resumen = document.getElementById('cat-encuadre-resumen');
    if (resumen) resumen.textContent = escala === 100 && posY === 0 ? 'como viene' : `escala ${escala} % · posición Y ${posY}`;
    const ce = document.getElementById('cat-escala'), cy = document.getElementById('cat-posy');
    if (ce && document.activeElement !== ce) ce.value = String(escala);
    if (cy && document.activeElement !== cy) cy.value = String(posY);
    v.dibujado = '';
}

// La pirámide: los de arriba, en el orden en que van (el 1 en la punta, el 2 a la izquierda, el 3 a la derecha), con
// cuándo aparece cada uno y para cambiarle la gráfica o sacarlo (PF, 16/12/2026: «si me equivoqué de gráfica…»).
function pintarArriba() {
    const caja = document.getElementById('cat-arriba');
    if (!caja) return;
    const arriba = s.juego.map((n, j) => ({ n, j })).filter(({ n }) => !PI.esEscalon({ nombre: nombreDe(n) }));
    caja.innerHTML = `${arriba.length
        ? arriba.map(({ n, j }, k) => {
            const a = v.marcas[j];
            return `<div class="cat-arriba-fila">
  <span class="cat-arriba-num">${k + 1}</span><img src="${src(n)}" alt="">
  <span class="cat-arriba-datos"><b title="${esc(nombreDe(n))}">${esc(nombreDe(n))}</b><small>${a ? `aparece en ${tcCorto(a.momento)}` : j === v.marcas.length ? 'va ahora: APARECE ARRIBA (1)' : 'todavía no'}</small></span>
  <span class="cat-arriba-botones"><button class="ronda-chico" data-mover-arriba="${esc(n)}|-1" aria-label="Subir" title="Que vaya antes"${k ? '' : ' disabled'}>↑</button><button class="ronda-chico" data-mover-arriba="${esc(n)}|1" aria-label="Bajar" title="Que vaya después"${k < arriba.length - 1 ? '' : ' disabled'}>↓</button><label class="ronda-chico" title="Cambiarle la gráfica">Cambiar<input type="file" accept="image/*" data-cambiar-arriba="${esc(n)}" hidden></label><button class="ronda-chico" data-sacar-arriba="${esc(n)}" title="Sacarlo">Sacar</button></span>
</div>`;
        }).join('')
        : ''}<p class="ronda-explica">${arriba.length ? 'En el orden en que los nombra: el 1 va en la punta, el 2 a la izquierda y el 3 a la derecha. Con ↑ ↓ cambiás el orden (las marcas quedan donde están).' : 'Si al final nombra a los de arriba (el top 3), sumalos acá, en el orden en que los nombra.'}</p>`;
}
// Cambia de lugar a uno de arriba con el de al lado: las marcas quedan en su momento, cambia quién aparece en cada una.
function moverArriba(n, paso) {
    const j = s.juego.indexOf(n), k = j + paso;
    if (j < 0 || k < 0 || k >= s.juego.length || PI.esEscalon({ nombre: nombreDe(s.juego[k]) })) return;
    [s.juego[j], s.juego[k]] = [s.juego[k], s.juego[j]];
    guardar();
    M().preparar(ronda()).then(() => v && (v.dibujado = '')).catch(() => {});
    pintarMarcas();
}
// Saca a uno de arriba: con su marca, si ya la tenía (las de los que siguen quedan, corridas un lugar).
function sacarArriba(n) {
    const j = s.juego.indexOf(n);
    if (j < 0 || !confirm(`¿Sacar a ${nombreDe(n)} de los de arriba?`)) return;
    if (j < v.marcas.length) {
        v.marcas.splice(j, 1);
        v.marcas.forEach((a, k) => (a.i = k));
    }
    s.juego.splice(j, 1);
    guardar();
    M().preparar(ronda()).then(() => v && (v.dibujado = '')).catch(() => {});
    pintarMarcas();
}
// Le cambia la gráfica (y el nombre, el del archivo nuevo) a uno de arriba: la marca queda como estaba.
async function cambiarArriba(n, archivo) {
    try {
        const foto = await achicarFoto(archivo, true);
        await guardarFoto(n, foto, { nombre: archivo.name.replace(/\.[^.]+$/, '').trim() || nombreDe(n), fecha: Date.now() });
        await cargarFotos();
    } catch {
        alert('No se pudo abrir esa imagen.');
        return;
    }
    M().preparar(ronda()).then(() => v && (v.dibujado = '')).catch(() => {});
    pintarMarcas();
}

function marcar(cat) {
    const r = ronda();
    const k = v.marcas.length;
    if (k >= r.items.length) return;
    if (M().botonesAhora?.(r, k) && M().botonesAhora(r, k)[cat] == null) return; // ese botón no va con este
    const momento = Math.round(Math.max(M().minimoRespuesta(r, k), ahora()) * 60) / 60;
    const pasaban = pasanAhora(r);
    v.marcas.push({ i: k, cat, toque: momento, momento, movido: false });
    if (k === 0 && v.desde != null && r.desde != null) hacerLugarEnLaPresentacion(pasaban); // la primera respuesta no saca a nadie de la presentación
    const b = document.querySelector(`.cat-categoria[data-cat="${cat}"]`);
    if (b) {
        b.classList.remove('toco');
        void b.offsetWidth;
        b.classList.add('toco');
    }
    pintarMarcas();
}

// Deshace lo último: si el escudo que va ahora ya tenía marcado cuándo aparece, eso; si no, la última respuesta.
// SE ACHICA (P), en la pirámide: el jugador grande de la presentación se achica y va a su lugar en este momento (antes
// de la primera respuesta). Tocándolo de nuevo, se corre.
function achicaAhora() {
    if (!M().achica) return;
    const [min, max] = PI.limitesAchica(ronda());
    v.achica = Math.round(Math.max(min, Math.min(max, ahora())) * 60) / 60;
    pintarMarcas();
}

function deshacer() {
    const k = v.marcas.length;
    if (!k && Number.isFinite(v.achica)) {
        delete v.achica;
        return pintarMarcas();
    }
    if (k > 0 && Number.isFinite(v.aparece[k])) delete v.aparece[k];
    else if (k && Number.isFinite(v.marcas[k - 1].vuelve)) delete v.marcas[k - 1].vuelve;
    else if (k && Number.isFinite(v.marcas[k - 1].otro)) delete v.marcas[k - 1][[...GR.OTROS].reverse().find((q) => Number.isFinite(v.marcas[k - 1][q]))];
    else if (k) v.marcas.pop();
    else return;
    pintarMarcas();
}

// Entre qué segundos puede aparecer el escudo k: después de que el anterior empezó a ir a su franja y (si ya tiene
// respuesta) a tiempo para llegar al centro antes de ella.
function limitesApareceVideo(r, k) {
    return M().limitesAparece(r, k);
}

// APARECE (A): el escudo que va ahora empieza a entrar en este momento. El primero entra al final de la presentación,
// así que para él se corre la presentación (arranca lo que haga falta antes, para que pasen todos los elegidos).
function apareceAhora() {
    if (M().sinAparece) return;
    const r = ronda();
    const k = v.marcas.length;
    if (k >= r.items.length) return;
    const t = ahora();
    if (k === 0 && !M().primeroPasa) {
        v.desde = Math.round(Math.max(0, t - seg(Math.max(0, entraPrimero(r.presentacion.length))) * ritmoDe(r)) * 60) / 60;
        v.primero = t;
    } else {
        const [min] = limitesApareceVideo(r, k);
        const pasaban = pasanAhora(r);
        v.aparece[k] = Math.round(Math.max(min, t) * 60) / 60;
        if (k === 0) hacerLugarEnLaPresentacion(pasaban); // los que pasaban, siguen pasando
    }
    const b = document.getElementById('cat-aparece');
    if (b) {
        b.classList.remove('toco');
        void b.offsetWidth;
        b.classList.add('toco');
    }
    pintarMarcas();
}

// VUELVE (V): el último que contestó vuelve a su lugar en este momento (solo en los formatos que lo tienen).
function vuelveAhora() {
    const k = v.marcas.length - 1;
    if (k < 0 || !M().limitesVuelve) return;
    const [min, max] = M().limitesVuelve(ronda(), k);
    v.marcas[k].vuelve = Math.round(Math.max(min, Math.min(max, ahora())) * 60) / 60;
    const b = document.getElementById('cat-vuelve');
    if (b) {
        b.classList.remove('toco');
        void b.offsetWidth;
        b.classList.add('toco');
    }
    pintarMarcas();
}

// OTRO JUGADOR (O): el último que contestó nombró a uno más del mismo país; desde acá aparecen todos juntos. Cada vez
// se suma uno (hasta 4 en total).
function otroAhora() {
    const k = v.marcas.length - 1;
    if (k < 0 || !M().limitesOtro || v.marcas[k].cat !== 0) return;
    const j = GR.otrosDe(ronda(), v.marcas[k]).length;
    if (j >= GR.OTROS.length) return;
    const [min, max] = M().limitesOtro(ronda(), k, j);
    v.marcas[k][GR.OTROS[j]] = Math.round(Math.max(min, Math.min(max, ahora())) * 60) / 60;
    M().preparar(ronda()).then(() => v && (v.dibujado = '')).catch(() => {});
    const b = document.getElementById('cat-otro');
    if (b) {
        b.classList.remove('toco');
        void b.offsetWidth;
        b.classList.add('toco');
    }
    pintarMarcas();
}

function presentacionAca() {
    const [min, max] = M().limitesPresentacion(ronda());
    v.desde = Math.round(Math.max(min, Math.min(max, ahora())) * 60) / 60;
    pintarMarcas();
}

function saltar(d) {
    v.video?.pause();
    irA(ahora() + d);
    v.video?.oir?.(); // en «Solo el sonido», un pedacito del momento al que llegó
}

function alternar() {
    const video = v?.video;
    if (!video) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
}

function tocarVideo(e) {
    tocarVideoAdentro(e);
    anotar();
}
function tocarVideoAdentro(e) {
    if (!v) return;
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    const cat = e.target.closest('[data-cat]')?.dataset.cat;
    const salto = e.target.closest('[data-saltar]')?.dataset.saltar;
    const ir = e.target.closest('[data-ir]')?.dataset.ir;
    const zoom = e.target.closest('[data-zoom]')?.dataset.zoom;
    const pool = e.target.closest('[data-pool]')?.dataset.pool;

    e.target.closest('button')?.blur(); // que Espacio no vuelva a tocar el último botón
    if (e.target.closest('[data-volver]')) {
        if (v.marcas.length && !confirm('¿Volver a los escudos? Se pierden las marcas de este video.')) return;
        salirDeCategorias();
        return pintarElegir();
    }
    if (cat !== undefined) marcar(Number(cat));
    else if (salto) saltar(salto.endsWith('c') ? (salto[0] === '-' ? -1 : 1) * CUADRO() : Number(salto));
    else if (zoom) acercar(Number(zoom));
    else if (pool) {
        // Prendido (pasa): se saca. Apagado (no pasa, porque no entra en el tiempo o porque no estaba): pasa, y si no
        // entra, la presentación arranca antes, lo justo.
        const k = s.presentacion.indexOf(pool);
        const pasan = M().cuantosPasan(ronda());
        if (k >= 0 && k < pasan) s.presentacion.splice(k, 1);
        else if (k >= 0 || s.juego.indexOf(pool) > (M().primeroPasa ? -1 : 0)) {
            if (k >= 0) s.presentacion.splice(k, 1);
            s.presentacion.splice(pasan, 0, pool);
            hacerLugarEnLaPresentacion(pasan + 1);
        }
        guardar();
        M().preparar(ronda()).then(() => v && (v.dibujado = '')).catch(() => {});
        pintarMarcas();
    } else if (ir !== undefined && v.video) irA(Number(ir));
    else if (accion === 'play') alternar();
    else if (accion === 'velocidad') cambiarVelocidad(v.video);
    else if (accion === 'ver') cambiarSoloSonido();
    else if (accion === 'deshacer') deshacer();
    else if (accion === 'aparece') apareceAhora();
    else if (accion === 'achica') achicaAhora();
    else if (e.target.closest('[data-sacar-arriba]')) sacarArriba(e.target.closest('[data-sacar-arriba]').dataset.sacarArriba);
    else if (e.target.closest('[data-mover-arriba]')) {
        const [n, paso] = e.target.closest('[data-mover-arriba]').dataset.moverArriba.split('|');
        moverArriba(n, Number(paso));
    }
    else if (accion === 'vuelve') vuelveAhora();
    else if (accion === 'otro') otroAhora();
    else if (accion === 'presentacion') presentacionAca();
    else if (accion === 'sin-pres') {
        if (s.presentacion.length) {
            s.presentacion = [];
            v.desde = null;
        } else {
            s.presentacion = M().sinPresentacion ? [] : M().primeroPasa ? [...s.juego] : s.juego.slice(1);
            hacerLugarEnLaPresentacion(s.presentacion.length);
        }
        guardar();
        M().preparar(ronda()).then(() => v && (v.dibujado = '')).catch(() => {});
        pintarMarcas();
    } else if (accion === 'sola') {
        v.desde = null;
        pintarMarcas();
    } else if (accion === 'grafica') {
        v.grafica = !v.grafica;
        pintarMarcas();
    } else if (accion === 'guardar') guardarYAjustar();
    else if (accion === 'cortar') guardarYAjustar({ cortar: true });
}

// Deshacer y rehacer (⌘Z y ⌘⇧Z; en Windows, Ctrl): las marcas, las apariciones, el arranque de la presentación y quiénes
// pasan. Cada cambio queda anotado (hasta 200).
const fotoDelVideo = () => JSON.stringify({ marcas: v.marcas, aparece: v.aparece, desde: v.desde, primero: v.primero, presentacion: s.presentacion });
function anotar() {
    if (!v) return;
    const f = fotoDelVideo();
    if (!v.historia) {
        v.historia = [f];
        v.paso = 0;
        return;
    }
    if (v.historia[v.paso] === f) return;
    v.historia = v.historia.slice(0, v.paso + 1);
    v.historia.push(f);
    if (v.historia.length > 200) v.historia.shift();
    v.paso = v.historia.length - 1;
}
function volverA(paso) {
    if (!v?.historia || paso < 0 || paso >= v.historia.length) return;
    v.paso = paso;
    const e = JSON.parse(v.historia[paso]);
    Object.assign(v, { marcas: e.marcas, aparece: e.aparece, desde: e.desde, primero: e.primero });
    s.presentacion = e.presentacion;
    guardar();
    v.dibujado = '';
    pintarMarcas();
}

// ↑ y ↓: a la marca anterior o a la siguiente (como «último» y «siguiente punto de corte» en CapCut).
function aLaMarca(sentido) {
    const t = ahora();
    const ts = [...new Set(marcasDeLinea().map((mk) => Math.round(mk.t * 60) / 60))].sort((a, b) => a - b);
    const destino = sentido < 0 ? ts.filter((x) => x < t - 0.5 / 60).pop() : ts.find((x) => x > t + 0.5 / 60);
    if (destino !== undefined) {
        v.video?.pause();
        irA(destino);
    }
}

function teclas(e) {
    if (v && (e.metaKey || e.ctrlKey) && !e.altKey && !e.target.closest?.('input, textarea, select')) {
        if (e.key.toLowerCase() === 'z') {
            e.preventDefault();
            anotar();
            return volverA(v.paso + (e.shiftKey ? 1 : -1));
        }
        // ⌘+ y ⌘−: acercar y alejar la línea de tiempo (no la página).
        if (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '_') {
            e.preventDefault();
            return acercar(e.key === '-' || e.key === '_' ? 1 : -1);
        }
    }
    if (!v || e.metaKey || e.ctrlKey || e.altKey) return;
    teclasDelVideo(e);
    anotar();
}
function teclasDelVideo(e) {
    if (e.target.closest?.('input, textarea, select')) return;
    const n = palabrasJuego().length;
    if (/^[1-9]$/.test(e.key) && Number(e.key) <= n) {
        e.preventDefault();
        marcar(Number(e.key) - 1);
    } else if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        deshacer();
    } else if ((e.key === 'v' || e.key === 'V') && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        cambiarVelocidad(v.video);
    } else if (e.key === ' ') {
        e.preventDefault();
        alternar();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        saltar((e.shiftKey ? 1 : CUADRO()) * (e.key === 'ArrowLeft' ? -1 : 1));
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        aLaMarca(e.key === 'ArrowUp' ? -1 : 1);
    } else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        v.video?.pause();
        irA(e.key === 'Home' ? 0 : duracion());
    } else if ((e.key === 'p' || e.key === 'P') && M().achica) {
        e.preventDefault();
        achicaAhora();
    } else if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        presentacionAca();
    } else if (e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        apareceAhora();
    } else if ((e.key === 'o' || e.key === 'O') && M().limitesOtro) {
        e.preventDefault();
        otroAhora();
    } else if ((e.key === 'v' || e.key === 'V') && M().limitesVuelve) {
        e.preventDefault();
        vuelveAhora();
    } else if (e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        v.grafica = !v.grafica;
        pintarMarcas();
    }
}

// Sin límite de cuántos pasan (PF, 15/12/2026: «que no me limite cuántos pongo; después veo si queda bien»): al
// prender uno que no entra en el tiempo, la presentación arranca antes, lo justo para que pasen `cuantos` (no antes del
// principio del video). Y lo mismo al marcar cuándo aparece (o contesta) el primero: los que pasaban siguen pasando,
// aunque quede más pegado; nunca se cae uno de la presentación por eso.
// Cuántos pasan ahora, si ya se sabe (si el primero todavía no tiene cuándo crecer o contestar, no hay tope: null).
function pasanAhora(r) {
    return Number.isFinite(M().tiempos(r).entra[0]) ? M().cuantosPasan(r) : null;
}
function hacerLugarEnLaPresentacion(cuantos) {
    if (cuantos == null) return;
    if (v?.desde == null) return; // van solos: ya arrancan lo antes que haga falta
    while (v.desde > 0 && M().cuantosPasan(ronda()) < cuantos) v.desde = Math.max(0, Math.round((v.desde - 1 / 60) * 60) / 60);
    v.dibujado = '';
}

// Guarda la ronda con el audio del video (desde un rato antes de la presentación hasta un rato después de la última
// respuesta) y la abre en la pantalla de marcar.
// `cortar`: en vez de a la ronda, va directo a cortar el video con la gráfica puesta (js/camara-pantalla.js).
async function guardarYAjustar({ cortar = false } = {}) {
    if (!v?.audio || !v.marcas.length) return;
    v.video?.pause();
    const completa = ronda();
    const k = v.marcas.length;
    const r = { ...completa, items: M().todos ? completa.items : completa.items.slice(0, k) }; // la grilla, entera
    const ti = M().tiempos(r);
    const ultimo = Math.max(...r.aciertos.map((a) => a.momento));
    const { frecuencia, muestras } = v.audio;
    const desde = Math.max(0, Math.floor(Math.min(ti.desde, r.aciertos[0].momento) - MARGEN));
    const hasta = Math.min(muestras.length / frecuencia, ultimo + MARGEN);
    const audio = comprimirAudio({ muestras: muestras.subarray(Math.round(desde * frecuencia), Math.round(hasta * frecuencia)), frecuencia, desde });
    const fecha = Date.now();
    delete r.aparece; // lo que quedó marcado va en cada respuesta (a.aparece)
    const guardada = {
        ...r,
        id: `${r.juego}-${fecha}`,
        fecha,
        nombre: esGrilla() ? s.titulo || 'Grilla' : esEscala() ? propioDe()?.nombre ?? s.carpeta : esJugadores() ? s.pais : s.carpeta === 'Selecciones' ? 'Selecciones' : s.carpeta,
        origen: 'video',
        archivo: v.archivo.name,
        pista: null,
        fin: ultimo,
        eventos: [],
        video: false
    };
    const boton = document.getElementById('cat-guardar');
    if (boton) {
        boton.disabled = true;
        boton.textContent = 'GUARDANDO…';
    }
    try {
        await guardarRonda(guardada, audio);
    } catch {
        if (boton) {
            boton.disabled = false;
            boton.textContent = 'GUARDAR Y AJUSTAR';
        }
        const caja = document.getElementById('cat-estado');
        if (caja) caja.innerHTML = '<span class="rojo">No se pudo guardar la ronda en este navegador (¿falta lugar?).</span>';
        return;
    }
    recordarCamara(guardada.id, v.archivo); // para ponerle la gráfica encima sin volver a elegirlo
    salirDeCategorias();
    location.hash = `#/rondas/${encodeURIComponent(guardada.id)}${cortar ? '/camara' : ''}`;
}
