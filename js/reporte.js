// «Reportar un problema» (PF, 24/12/2026: de viaje sin la compu, si algo falla en el iPhone no hay cómo ver qué pasó). La app anota sola
// los errores que tira el navegador, lo que avisa por la consola y las últimas pantallas por las que se pasó; en #/reporte se ve todo
// junto, con la versión y el equipo, y se copia para pegarlo en el chat. No sale del celular: no se manda a ningún lado.
//
// Se guarda en este equipo: pfc:reporte:errores ([{ hora, ruta, texto }], los últimos 20), pfc:reporte:pasos ([{ hora, ruta }], las
// últimas 12 pantallas) y pfc:reporte:armados ([{ hora, texto }], los últimos 12 videos armados: cuánto tardó cada uno y en qué). Este archivo se carga primero (js/app.js), así anota también lo que falle al cargar los demás.

// (Lo que mide el espacio se carga recién al armar el reporte: acá arriba no se trae nada, para escuchar los errores antes que todo.)

import { flecha } from './iconos.js';
import { VERSION } from './version.js';

const ERRORES = 'pfc:reporte:errores', PASOS = 'pfc:reporte:pasos', ARMADOS = 'pfc:reporte:armados', MAX_ERRORES = 20, MAX_PASOS = 12, MAX_ARMADOS = 12, LARGO = 700;
const leer = (clave) => {
    try {
        const v = JSON.parse(localStorage.getItem(clave));
        return Array.isArray(v) ? v : [];
    } catch {
        return [];
    }
};
const escribir = (clave, lista) => {
    try {
        localStorage.setItem(clave, JSON.stringify(lista));
    } catch {
        /* sin lugar: no se anota */
    }
};
const ruta = () => location.hash.replace(/^#\/?/, '') || 'inicio';
// Un error, en pocas líneas: el mensaje y de dónde vino (sin la dirección entera de cada archivo).
function enTexto(x) {
    if (x instanceof Error) {
        const pila = String(x.stack ?? '').split('\n').filter((l) => l.includes('.js')).slice(0, 4).map((l) => l.trim().replace(/https?:\/\/[^/]+\/(?:[^/\s]+\/)*?(js\/)/, '$1')).join(' ← ');
        return `${x.name}: ${x.message}${pila ? ` (${pila})` : ''}`;
    }
    if (typeof x === 'string') return x;
    try {
        return JSON.stringify(x);
    } catch {
        return String(x);
    }
}
let anotando = false, recien = { texto: '', cuando: 0 };
export function anotarError(que, ...partes) {
    if (anotando) return; // anotar no puede armar otra vuelta de errores
    anotando = true;
    try {
        const texto = `${que}: ${partes.map(enTexto).join(' ')}`.slice(0, LARGO);
        // El mismo, muchas veces seguidas (uno en cada cuadro): no se escribe en cada una, que frenaría la app.
        if (texto === recien.texto && Date.now() - recien.cuando < 1500) return void (anotando = false);
        recien = { texto, cuando: Date.now() };
        const lista = leer(ERRORES), ultimo = lista.at(-1);
        // El mismo, seguido (un error en cada cuadro): se cuenta, no se repite.
        if (ultimo?.texto === texto && ultimo.ruta === ruta()) escribir(ERRORES, [...lista.slice(0, -1), { ...ultimo, hora: Date.now(), veces: (ultimo.veces ?? 1) + 1 }]);
        else escribir(ERRORES, [...lista, { hora: Date.now(), ruta: ruta(), texto }].slice(-MAX_ERRORES));
    } catch {
        /* no se pudo anotar */
    }
    anotando = false;
}
// Datos sueltos de esta vez, que no son errores y ayudan a entender (no se guardan: se van al cerrar la app). Por ejemplo,
// cómo estaba el audio la última vez que se tocó Reproducir en «Solo el sonido» (PF, 28/12/2026: «no se escucha el audio»).
const datos = new Map();
export const anotarDato = (que, texto) => void datos.set(que, { hora: Date.now(), texto: String(texto).slice(0, LARGO) });
// Cuánto tardó cada video armado y en qué se fue el tiempo (PF, 31/12/2026: la batería al armar). Como no hay forma de probar
// en su iPhone desde acá, con esto se ve si cada mejora sirvió de verdad. Se guarda, así se puede mirar otro día.
// También los que no terminan (PF mandó un reporte, el 31/12/2026, de un armado cancelado: no había quedado nada anotado). Se
// anota al empezar y se va pisando el mismo renglón: `anotarArmado(texto)` devuelve su marca (la hora), y con esa marca el
// texto nuevo reemplaza al anterior. Si la página se cierra en el medio, queda lo último que se supo.
export function anotarArmado(texto, marca = 0) {
    const lista = leer(ARMADOS), i = marca ? lista.findIndex((x) => x.hora === marca) : -1, hora = i >= 0 ? marca : Date.now();
    if (i >= 0) lista[i] = { hora, texto: String(texto).slice(0, LARGO) };
    else lista.push({ hora, texto: String(texto).slice(0, LARGO) });
    escribir(ARMADOS, lista.slice(-MAX_ARMADOS));
    return hora;
}
const anotarPaso = () => {
    const lista = leer(PASOS);
    if (lista.at(-1)?.ruta === ruta()) return;
    escribir(PASOS, [...lista, { hora: Date.now(), ruta: ruta() }].slice(-MAX_PASOS));
};

addEventListener('error', (e) => {
    // Una imagen o un archivo que no cargó también llega acá, sin error adentro.
    if (e.error || e.message) anotarError('Error', e.error ?? e.message, e.filename ? `(${String(e.filename).split('/').slice(-2).join('/')}:${e.lineno})` : '');
});
addEventListener('unhandledrejection', (e) => anotarError('Error sin atajar', e.reason ?? ''));
addEventListener('hashchange', anotarPaso);
anotarPaso();
// Lo que la app avisa por la consola («No se pudo armar el video…») también sirve para entender qué pasó.
for (const nivel of ['error', 'warn']) {
    const original = console[nivel].bind(console);
    console[nivel] = (...partes) => {
        original(...partes);
        anotarError(nivel === 'error' ? 'Consola' : 'Aviso', ...partes);
    };
}

// ---------- La pantalla ----------
const hora = (ms) => new Date(ms).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
// La versión que está corriendo en este aparato (js/version.js) y, si se puede leer y es otra, la publicada: así se sabe si
// falta actualizar.
async function version() {
    let publicada = '';
    try {
        publicada = (await (await fetch('./sw.js', { cache: 'no-store' })).text()).match(/pfc-\d{14}/)?.[0] ?? '';
    } catch {
        /* sin señal: queda la de este aparato */
    }
    return `${VERSION}${publicada && publicada !== VERSION ? ` · publicada: ${publicada} (a este aparato le falta actualizar)` : ''}`;
}
async function armarReporte() {
    const errores = leer(ERRORES), pasos = leer(PASOS), armados = leer(ARMADOS);
    let espacio = 'no se pudo medir';
    try {
        const { megas, espacioUsado } = await import('./espacio.js'), e = await espacioUsado();
        espacio = `${e.total ? megas(e.total) : '?'} en total · ${e.partes.map((x) => `${x.nombre}: ${megas(x.bytes)}`).join(' · ')}`;
    } catch {
        /* queda sin medir */
    }
    const instalada = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    return [
        'PF CANCHA · REPORTE',
        `Hecho: ${hora(Date.now())}`,
        `Versión: ${await version()}`,
        `Equipo: ${navigator.userAgent}`,
        `Pantalla: ${innerWidth} × ${innerHeight}, ×${devicePixelRatio} · ${instalada ? 'instalada en el inicio' : 'en el navegador'} · ${navigator.onLine ? 'con señal' : 'sin señal'}`,
        `Guardado: ${espacio}`,
        '',
        `ÚLTIMAS PANTALLAS (${pasos.length})`,
        ...pasos.map((p) => `${hora(p.hora)}  ${p.ruta}`),
        '',
        ...(armados.length ? [`ARMADOS DE VIDEO (${armados.length})`, ...armados.map((a) => `${hora(a.hora)}  ${a.texto}`), ''] : []),
        ...(datos.size ? [`DATOS DE ESTA VEZ (${datos.size})`, ...[...datos].map(([que, d]) => `${hora(d.hora)}  ${que}: ${d.texto}`), ''] : []),
        `ERRORES Y AVISOS (${errores.length})`,
        ...(errores.length ? errores.map((e) => `${hora(e.hora)}  [${e.ruta}]${e.veces > 1 ? ` ×${e.veces}` : ''}  ${e.texto}`) : ['Ninguno anotado.'])
    ].join('\n');
}
export async function pantallaReporte(app) {
    app.onchange = app.oninput = null;
    app.innerHTML = `
<section class="pagina reporte">
  <div class="arriba"><a class="volver" href="#/">${flecha} Inicio</a><p class="marca">PF CANCHA</p></div>
  <h1 class="titulo">Reportar un problema</h1>
  <p class="bajada">Si algo falló, acá está lo que la app anotó: la versión, el equipo, las últimas pantallas y los errores. Tocá «Copiar» y pegalo en el chat, contando qué estabas haciendo. No se manda a ningún lado: queda en este equipo.</p>
  <div class="reporte-botones">
    <button class="boton" data-reporte="copiar">Copiar</button>
    ${navigator.share ? '<button class="boton gris" data-reporte="enviar">Enviar</button>' : ''}
  </div>
  <p class="cat-bloque-nota" id="reporte-estado" role="status"></p>
  <textarea class="reporte-texto" id="reporte-texto" readonly rows="16" aria-label="El reporte">Armando el reporte…</textarea>
  <button class="ronda-texto" data-reporte="vaciar">Vaciar la lista de errores</button>
</section>`;
    const campo = document.getElementById('reporte-texto'), decir = (t) => (document.getElementById('reporte-estado').textContent = t);
    const pintar = async () => {
        const texto = await armarReporte();
        if (campo.isConnected) campo.value = texto;
    };
    await pintar();
    app.onclick = async (e) => {
        const que = e.target.closest('[data-reporte]')?.dataset.reporte;
        if (que === 'copiar') {
            try {
                await navigator.clipboard.writeText(campo.value);
                decir('Copiado. Pegalo en el chat.');
            } catch {
                // Sin permiso para copiar: queda elegido, para copiarlo a mano.
                campo.focus();
                campo.select();
                decir('Quedó todo elegido: tocá «Copiar» en el menú del texto.');
            }
        } else if (que === 'enviar') navigator.share({ title: 'PF Cancha · reporte', text: campo.value }).catch(() => {});
        else if (que === 'vaciar') {
            escribir(ERRORES, []);
            decir('Lista vacía.');
            pintar();
        }
    };
}
