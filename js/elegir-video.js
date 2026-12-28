import { cartelAviso } from './cartel.js';
// Elegir un video, igual en todas las pantallas (PF, 23/12/2026: «esta parte también hay que mejorarla, en todas las rondas,
// en todos los juegos… nos va a agilizar mucho»): cortar con la gráfica puesta, cargar un video en cada juego, Grande,
// Mediano, Chico, el censo y Versus.
//   · En Chrome en la compu, PF Cancha se acuerda de dónde está cada video (no lo copia): si se recarga la página o se
//     vuelve otro día, sigue con un clic. Va en su propia base (`pf-cancha-videos`), aparte de lo guardado. En el iPhone y
//     en Safari no se puede: se elige de nuevo, como siempre.
//   · En la compu también se puede arrastrar el video hasta la página.
//   · El marco parado (9:16) con la gráfica donde va a quedar, y a su derecha lo que hay que hacer.

const BASE = 'pf-cancha-videos', VIDEOS = 'videos', CUANTOS = 30;
const seAcuerda = () => typeof window.showOpenFilePicker === 'function' && Boolean(window.indexedDB);
export const enCompu = () => matchMedia('(pointer: fine)').matches;
export const recuerdaVideos = seAcuerda;

// ---------- Dónde está cada video ----------
// { clave: '<nombre>|<peso>', nombre, peso, fecha, lugar (FileSystemFileHandle) }
let abierta = null;
function base() {
    abierta ??= new Promise((ok, mal) => {
        const p = indexedDB.open(BASE, 1);
        p.onupgradeneeded = () => p.result.createObjectStore(VIDEOS, { keyPath: 'clave' });
        p.onsuccess = () => ok(p.result);
        p.onerror = () => mal(p.error);
    }).catch((e) => {
        abierta = null;
        throw e;
    });
    return abierta;
}
async function hacer(modo, que) {
    const db = await base();
    return new Promise((ok, mal) => {
        const tx = db.transaction([VIDEOS], modo), pedido = que(tx.objectStore(VIDEOS));
        tx.oncomplete = () => ok(pedido?.result);
        tx.onerror = tx.onabort = () => mal(tx.error);
    });
}
const todos = async () => ((await hacer('readonly', (a) => a.getAll())) ?? []).sort((a, b) => b.fecha - a.fecha);
async function recordar(archivo, lugar) {
    if (!lugar) return;
    try {
        await hacer('readwrite', (a) => a.put({ clave: `${archivo.name}|${archivo.size}`, nombre: archivo.name, peso: archivo.size, fecha: Date.now(), lugar }));
        for (const x of (await todos()).slice(CUANTOS)) await hacer('readwrite', (a) => a.delete(x.clave));
    } catch {
        /* no se pudo: la próxima vez se elige de nuevo */
    }
}
const olvidar = (x) => hacer('readwrite', (a) => a.delete(x.clave)).catch(() => {});

// El video de antes, por su nombre y (si se sabe) su peso: { nombre, abierto } o null. `abierto`: el navegador ya deja
// leerlo sin preguntar.
export async function videoRecordado(nombre, peso) {
    if (!nombre || !seAcuerda()) return null;
    try {
        const x = (await todos()).find((v) => v.nombre === nombre && (!peso || v.peso === peso));
        return x ? { ...x, abierto: (await x.lugar.queryPermission({ mode: 'read' })) === 'granted' } : null;
    } catch {
        return null;
    }
}
// Lo abre donde está. Desde un toque, si hace falta el permiso. Si no, un error con el porqué, para mostrar.
export async function abrirRecordado(x) {
    if (!x.abierto && (await x.lugar.requestPermission({ mode: 'read' })) !== 'granted') throw new Error('Chrome no dio permiso para abrirlo. Probá de nuevo o elegilo a mano.');
    try {
        const archivo = await x.lugar.getFile();
        recordar(archivo, x.lugar);
        return archivo;
    } catch {
        olvidar(x);
        throw new Error(`«${x.nombre}» ya no está donde estaba (se movió, cambió de nombre o el disco no está conectado). Elegilo de nuevo.`);
    }
}

// ---------- El campo ----------
// Un <input type="file"> de siempre. En Chrome en la compu, en su lugar se abre el selector que deja recordar el video.
const TIPOS = (sonido) => [{ description: sonido ? 'Videos y sonidos' : 'Videos', accept: { 'video/*': ['.mp4', '.mov', '.m4v', '.webm', '.mkv'], ...(sonido ? { 'audio/*': ['.m4a', '.mp3', '.wav', '.aac'] } : {}) } }];
export function campoDeVideo(campo, alElegir) {
    if (!campo) return;
    const sonido = campo.accept.includes('audio');
    let aMano = false;
    campo.addEventListener('change', (e) => {
        e.stopPropagation();
        const archivo = campo.files?.[0];
        if (archivo) alElegir(archivo);
        campo.value = '';
    });
    campo.addEventListener('click', async (e) => {
        if (aMano || !seAcuerda()) return;
        e.preventDefault();
        let lugar;
        try {
            [lugar] = await window.showOpenFilePicker({ id: 'pf-cancha-video', types: TIPOS(sonido) });
        } catch (error) {
            if (error?.name === 'AbortError') return; // lo cerró sin elegir
            aMano = true; // el selector no anda acá: el de siempre
            setTimeout(() => campo.click()); // después de este clic, que todavía no terminó
            return;
        }
        const archivo = await lugar.getFile();
        recordar(archivo, lugar);
        alElegir(archivo);
    });
}

// ---------- Arrastrarlo a la página ----------
// Vale mientras `zona` esté en la pantalla. En toda la página, así no hace falta apuntar.
let suelta = null;
const vigente = () => (suelta?.zona.isConnected ? suelta : (suelta = null));
const traeArchivo = (e) => [...(e.dataTransfer?.types ?? [])].includes('Files');
const esVideo = (a, sonido) => /^video\//.test(a.type) || /\.(mp4|mov|m4v|webm|mkv)$/i.test(a.name) || (sonido && (/^audio\//.test(a.type) || /\.(m4a|mp3|wav|aac)$/i.test(a.name)));
export function soltarVideo(zona, alElegir, { sonido = false } = {}) {
    if (!zona) return;
    if (!soltarVideo.puesto) {
        soltarVideo.puesto = true;
        addEventListener('dragover', (e) => {
            const s = vigente();
            if (!s || !traeArchivo(e)) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            s.zona.classList.add('encima');
        });
        addEventListener('dragleave', (e) => !e.relatedTarget && vigente()?.zona.classList.remove('encima'));
        addEventListener('drop', async (e) => {
            const s = vigente();
            if (!s || !traeArchivo(e)) return;
            e.preventDefault();
            s.zona.classList.remove('encima');
            const archivo = e.dataTransfer.files[0], item = [...e.dataTransfer.items].find((x) => x.kind === 'file');
            const lugar = seAcuerda() ? item?.getAsFileSystemHandle?.() : null; // se pide acá: después del evento ya no está
            if (!archivo) return;
            if (!esVideo(archivo, s.sonido)) return s.alElegir(null, `«${archivo.name}» no es un video.`);
            Promise.resolve(lugar).then((x) => x?.kind === 'file' && recordar(archivo, x)).catch(() => {});
            s.alElegir(archivo);
        });
    }
    suelta = { zona, alElegir, sonido };
}

// Para las pantallas que ya tienen su propio lugar para el video (el censo y Versus): el campo, arrastrarlo y, si el
// navegador se acuerda del de antes, «Seguir con…» arriba del botón de siempre.
export async function botonDeVideo(campo, nombre, alElegir) {
    if (!campo) return;
    const boton = campo.closest('label'), usar = (archivo, porque) => (archivo ? !campo.disabled && alElegir(archivo) : cartelAviso(porque));
    campoDeVideo(campo, alElegir);
    soltarVideo(boton, usar);
    const x = await videoRecordado(nombre);
    if (!x || !boton.isConnected || campo.disabled) return;
    const seguir = Object.assign(document.createElement('button'), { type: 'button', className: 'boton ev-seguir', textContent: 'Seguir con ese video' });
    seguir.onclick = () => abrirRecordado(x).then((archivo) => seguir.isConnected && alElegir(archivo), (e) => {
        cartelAviso(e.message);
        if (!/permiso/.test(e.message)) seguir.remove();
    });
    boton.before(seguir);
    boton.classList.add('gris');
    boton.firstChild.textContent = 'Elegir otro video';
}

// ---------- El marco ----------
const iconoVideo = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>';
// `campo`: el id del <input>. La gráfica se dibuja en el <canvas id="ev-vista">, 1080 × 1920.
export const htmlMarco = (campo, texto = 'Tu video va acá') => `<label class="ev-marco" for="${campo}" id="ev-marco"><canvas id="ev-vista" width="540" height="960" aria-hidden="true"></canvas><span class="ev-llama">${iconoVideo}<b>${texto}</b><small>${enCompu() ? 'Arrastralo o hacé clic' : 'Tocá para elegirlo'}</small></span></label>`;
