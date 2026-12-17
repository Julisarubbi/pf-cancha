// El respaldo (PF, 17/12/2026): todo lo de PF Cancha en un solo archivo .json, para guardarlo en iCloud Drive y
// recuperarlo si se cambia de celular, se borra la app o el navegador vacía lo guardado. Pantalla: #/respaldo.
//
// Adentro va todo lo guardado en localStorage con «pfc:» (ediciones, listas, ajustes, papelera, pistas de efectos) y
// los tres almacenes de la base pf-cancha: rondas, audios (las muestras, en base64) y fotos (como data URL). Recuperar
// reemplaza todo lo de este equipo por lo del respaldo.
//
// Cada 30 días sin respaldo (y si hay algo guardado), el inicio lo recuerda (recordarRespaldo).

import { leerTodo, reemplazarTodo, fotoComoTexto } from './rondas.js';
import { puedeCompartir, bajarArchivo } from './sonidos.js';

export const FORMATO_RESPALDO = 'pf-cancha-respaldo';
const VERSION = 1;
const ULTIMO = 'pfc:respaldo:ultimo'; // cuándo se guardó el último
const DESDE = 'pfc:respaldo:desde'; // desde cuándo se usa la app en este equipo (para el primer recordatorio)
const DIAS_RECORDAR = 30;
const DIA = 86400000;
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const tamano = (bytes) => (bytes < 1048576 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1048576).toFixed(1).replace('.', ',')} MB`);
const enCompu = () => matchMedia('(pointer: fine)').matches;
const leerNumero = (clave) => {
    try {
        return Number(localStorage.getItem(clave)) || 0;
    } catch {
        return 0;
    }
};

// ---------- Bytes ↔ texto ----------
const VISTAS = { Int16Array, Float32Array, Uint8Array };
function aBase64(bytes) {
    let s = '';
    for (let k = 0; k < bytes.length; k += 0x8000) s += String.fromCharCode(...bytes.subarray(k, k + 0x8000));
    return btoa(s);
}
function deBase64(texto) {
    const s = atob(texto);
    const bytes = new Uint8Array(s.length);
    for (let k = 0; k < s.length; k++) bytes[k] = s.charCodeAt(k);
    return bytes;
}
// Un audio: sus muestras (Int16Array) van como { bytes, tipo }.
function audioATexto(a) {
    const sale = {};
    for (const [k, v] of Object.entries(a)) {
        sale[k] = ArrayBuffer.isView(v) && VISTAS[v.constructor.name] ? { bytes: aBase64(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)), tipo: v.constructor.name } : v;
    }
    return sale;
}
function audioDeTexto(a) {
    const sale = {};
    for (const [k, v] of Object.entries(a)) {
        if (v && typeof v === 'object' && typeof v.bytes === 'string' && VISTAS[v.tipo]) {
            const bytes = deBase64(v.bytes);
            const Vista = VISTAS[v.tipo];
            sale[k] = new Vista(bytes.buffer, 0, Math.floor(bytes.length / Vista.BYTES_PER_ELEMENT));
        } else sale[k] = v;
    }
    return sale;
}

// ---------- Armar y leer el respaldo ----------
export async function armarRespaldo() {
    const local = {};
    for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k?.startsWith('pfc:') && k !== ULTIMO && k !== DESDE) local[k] = localStorage.getItem(k);
    }
    const { rondas, audios, fotos } = await leerTodo();
    const fotosTexto = [];
    for (const f of fotos) fotosTexto.push({ ...f, foto: await fotoComoTexto(f.foto) });
    // El archivo se arma de a pedazos (no un solo texto enorme): cada ronda, audio y foto, el suyo.
    const partes = [`{"formato":${JSON.stringify(FORMATO_RESPALDO)},"version":${VERSION},"fecha":${Date.now()},"local":${JSON.stringify(local)}`];
    const lista = (nombre, xs, pasar = (x) => x) => {
        partes.push(`,"${nombre}":[`);
        xs.forEach((x, i) => partes.push((i ? ',' : '') + JSON.stringify(pasar(x))));
        partes.push(']');
    };
    lista('rondas', rondas);
    lista('audios', audios, audioATexto);
    lista('fotos', fotosTexto);
    partes.push('}');
    const dia = new Date().toISOString().slice(0, 10);
    const archivo = new File(partes, `Respaldo PF Cancha ${dia}.json`, { type: 'application/json' });
    return { archivo, cuenta: { rondas: rondas.filter((r) => !r.borrada).length, fotos: fotos.length, claves: Object.keys(local).length } };
}

export async function leerRespaldo(archivo) {
    let datos;
    try {
        datos = JSON.parse(await archivo.text());
    } catch {
        throw new Error('Este archivo no es un respaldo de PF Cancha.');
    }
    if (datos?.formato !== FORMATO_RESPALDO || !datos.local || typeof datos.local !== 'object' || ![datos.rondas, datos.audios, datos.fotos].every(Array.isArray)) {
        throw new Error('Este archivo no es un respaldo de PF Cancha.');
    }
    if (!(datos.version <= VERSION)) throw new Error('Este respaldo es de una versión más nueva de PF Cancha: abrí PF Cancha con señal para que se actualice y probá de nuevo.');
    const local = Object.fromEntries(Object.entries(datos.local).filter(([k, v]) => k.startsWith('pfc:') && typeof v === 'string' && k !== ULTIMO && k !== DESDE));
    return {
        fecha: Number(datos.fecha) || 0,
        local,
        rondas: datos.rondas.filter((r) => r && typeof r.id === 'string'),
        audios: datos.audios.filter((a) => a && typeof a.id === 'string').map(audioDeTexto),
        fotos: datos.fotos.filter((f) => f && typeof f.clave === 'string' && typeof f.foto === 'string' && /^data:image\/[a-z+]+;base64,/.test(f.foto))
    };
}

// Reemplaza todo lo de este equipo por lo del respaldo: primero la base (todo junto: si falla, no se toca nada) y
// después localStorage.
export async function recuperarRespaldo(datos) {
    await reemplazarTodo(datos);
    const sacar = [];
    for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k?.startsWith('pfc:') && k !== ULTIMO && k !== DESDE) sacar.push(k);
    }
    for (const k of sacar) localStorage.removeItem(k);
    for (const [k, v] of Object.entries(datos.local)) localStorage.setItem(k, v);
    localStorage.setItem('pfc:fotos-como-imagen', '1'); // las fotos del respaldo ya entraron como imagen
}

// ---------- El recordatorio ----------
// En el inicio: si hay algo guardado y pasaron 30 días desde el último respaldo (o desde que se usa la app).
export async function recordarRespaldo() {
    try {
        if (!localStorage.getItem(DESDE)) localStorage.setItem(DESDE, String(Date.now()));
    } catch {
        return;
    }
    const desde = leerNumero(ULTIMO) || leerNumero(DESDE);
    if (Date.now() - desde < DIAS_RECORDAR * DIA) return;
    let hayAlgo = false;
    try {
        hayAlgo = JSON.parse(localStorage.getItem('pfc:falta:ediciones') || '[]').length > 0 || (await leerTodo()).rondas.some((r) => !r.borrada);
    } catch {
        return;
    }
    const nota = document.getElementById('recordar-respaldo');
    if (!hayAlgo || !nota) return;
    const dias = Math.floor((Date.now() - desde) / DIA);
    nota.hidden = false;
    nota.innerHTML = `<span><b>${leerNumero(ULTIMO) ? `Hace ${dias} días que no guardás un respaldo` : 'Todavía no guardaste un respaldo'}</b><small>Si se borra la app o cambiás de celular, con el respaldo no perdés nada.</small></span><a class="boton" href="#/respaldo">Guardar</a>`;
}

// ---------- La pantalla ----------
let preparado = null; // el archivo armado, esperando que se toque «Guardar en Archivos» (el iPhone pide un toque)

export async function pantallaRespaldo(app) {
    app.onclick = app.onchange = null;
    preparado = null;
    const ultimo = leerNumero(ULTIMO);
    app.innerHTML = `
<section class="pagina respaldo">
  <div class="arriba"><a class="volver" href="#/">${flecha} Juegos</a><p class="marca">PF CANCHA</p></div>
  <h1 class="titulo">Respaldo</h1>
  <p class="bajada">Todo lo de PF Cancha en un solo archivo: rondas con su audio, ediciones, fotos, listas y ajustes. Guardalo en iCloud Drive: si se borra la app o cambiás de ${enCompu() ? 'equipo' : 'celular'}, lo recuperás con «Recuperar un respaldo».</p>
  <p class="nota respaldo-ultimo">${ultimo ? `Último respaldo: ${esc(new Date(ultimo).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' }))}.` : 'Todavía no guardaste ningún respaldo.'}</p>
  <div class="respaldo-botones">
    <button class="boton" type="button" id="respaldo-guardar">Guardar todo</button>
    <label class="boton gris">Recuperar un respaldo<input id="respaldo-archivo" type="file" accept=".json,application/json" hidden></label>
  </div>
  <p class="ronda-nota respaldo-nota" id="respaldo-nota" role="status" hidden></p>
</section>`;
    const nota = document.getElementById('respaldo-nota');
    const decir = (texto, mal) => {
        nota.hidden = false;
        nota.classList.toggle('rojo', !!mal);
        nota.textContent = texto;
    };
    const boton = document.getElementById('respaldo-guardar');
    const listo = () => {
        localStorage.setItem(ULTIMO, String(Date.now()));
    };
    boton.onclick = async () => {
        if (preparado) return entregar(preparado, decir, listo);
        boton.disabled = true;
        boton.textContent = 'Armando…';
        try {
            const { archivo, cuenta } = await armarRespaldo();
            const resumen = `${cuenta.rondas} ${cuenta.rondas === 1 ? 'ronda' : 'rondas'}, ${cuenta.fotos} ${cuenta.fotos === 1 ? 'foto' : 'fotos'} · ${tamano(archivo.size)}`;
            if (enCompu()) {
                bajarArchivo(archivo);
                listo();
                decir(`Listo: «${archivo.name}» (${resumen}) quedó en Descargas. Guardalo en iCloud Drive o en otro lado seguro.`);
                boton.textContent = 'Guardar todo';
            } else {
                // En el iPhone el menú de compartir se abre solo con un toque: el archivo ya está, falta tocar de nuevo.
                preparado = archivo;
                boton.textContent = 'Guardar en Archivos';
                decir(`El respaldo está listo (${resumen}). Tocá «Guardar en Archivos» y elegí iCloud Drive.`);
            }
        } catch (err) {
            boton.textContent = 'Guardar todo';
            decir(`No se pudo armar el respaldo (${err?.message || err}). Mandale una captura de esto a Claude.`, true);
        }
        boton.disabled = false;
    };
    document.getElementById('respaldo-archivo').onchange = async (e) => {
        const archivo = e.target.files?.[0];
        e.target.value = '';
        if (!archivo) return;
        let datos;
        try {
            datos = await leerRespaldo(archivo);
        } catch (err) {
            return decir(err.message, true);
        }
        const cuando = datos.fecha ? new Date(datos.fecha).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' }) : 'sin fecha';
        const rondas = datos.rondas.filter((r) => !r.borrada).length;
        if (!confirm(`¿Recuperar el respaldo del ${cuando} (${rondas} ${rondas === 1 ? 'ronda' : 'rondas'}, ${datos.fotos.length} ${datos.fotos.length === 1 ? 'foto' : 'fotos'})? Reemplaza TODO lo que hay ahora en este ${enCompu() ? 'equipo' : 'celular'}. Si querés conservar algo de lo de ahora, primero tocá «Guardar todo».`)) return;
        try {
            await recuperarRespaldo(datos);
        } catch (err) {
            return decir(`No se pudo recuperar: ${err?.name === 'QuotaExceededError' ? 'no hay lugar. Liberá espacio y probá de nuevo' : err?.message || err}. Lo que había quedó como estaba.`, true);
        }
        decir('Listo: se recuperó el respaldo. Recargando…');
        setTimeout(() => location.reload(), 900);
    };
}

// En el celular, el menú de compartir (Guardar en Archivos → iCloud Drive); si no se puede, a Descargas.
function entregar(archivo, decir, listo) {
    if (puedeCompartir(archivo)) {
        navigator.share({ files: [archivo] }).then(
            () => {
                listo();
                decir('Listo: respaldo guardado.');
            },
            (e) => {
                if (e?.name === 'AbortError') return;
                bajarArchivo(archivo);
                listo();
                decir(`Listo: «${archivo.name}» quedó en Archivos › Descargas. Pasalo a iCloud Drive.`);
            }
        );
    } else {
        bajarArchivo(archivo);
        listo();
        decir(`Listo: «${archivo.name}» quedó en Archivos › Descargas. Pasalo a iCloud Drive.`);
    }
}
