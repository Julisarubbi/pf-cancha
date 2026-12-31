// La pantalla de cortes: el sonido al mirar (los efectos encima del video) y armar el video terminado, o cambiarle solo el sonido.
// Es una parte de la pantalla de cortes (js/camara-pantalla.js), que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la
// base (js/camara-base.js) y de las partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { cambiarRonda } from './rondas.js';
import { sello, textoFalta } from './rondas-pantalla.js';
import { armarSobreCamara, MOTIVO, cambiarSonido } from './camara.js';
import * as CO from './camara-cortes.js';
import { muestrasDePista } from './sonidos.js';
import * as SU from './subtitulos.js';
import { NOTA_EFECTOS, s, borrarClave, guardarClave, minutos, CLAVE_ARMANDO, graficaEn, losSubs, loQueVa, efectosDelTerminado, sonidoCambio, pantalla } from './camara-base.js';
import { dibujarLogo } from './camara-logo.js';
import { conDedo, irASolapa } from './camara-elegir.js';
import { recordarFrase } from './camara-subtitulos.js';
import { vaciarVideo } from './comun.js';
import { cartelPregunta } from './cartel.js';
import { cuidarSalida } from './guardia.js';
import { anotarArmado } from './reporte.js';

// ---------- El sonido, al mirar ----------

export const botonEfectos = () => `<button class="ronda-chico cam-solo-efectos" data-cam="solo-efectos">${conDedo() ? 'Enviar' : 'Bajar'} solo los efectos</button><p class="ronda-nota" data-efectos-nota>${NOTA_EFECTOS}</p>`;

// ---------- Armar ----------
// Mientras arma, la pantalla queda oscura (PF, 31/12/2026: que gaste menos batería): negro, con el avance y dos botones. En los
// iPhone con pantalla OLED, lo negro casi no gasta. Va adentro de la página, así gira con ella y se va cuando se sale.
const tiempoDe = (ms) => {
    const seg = Math.max(1, Math.round(ms / 1000));
    return seg < 60 ? `${seg} s` : `${Math.floor(seg / 60)} min ${String(seg % 60).padStart(2, '0')} s`;
};
function ponerOscura(yo) {
    document.getElementById('cam-oscura')?.remove();
    const o = Object.assign(document.createElement('div'), { id: 'cam-oscura', className: 'cam-oscura' });
    o.innerHTML = `<div class="cam-oscura-caja" role="status">
<p class="cam-oscura-titulo" id="cam-oscura-titulo">Armando el video</p>
<p class="cam-oscura-por" id="cam-por">0 %</p>
<div class="ronda-avance"><i id="cam-avance" style="width:0%"></i></div>
<p class="ronda-tiempo" id="cam-tiempo"></p>
<p class="cam-oscura-nota">${conDedo() ? 'La pantalla queda oscura para gastar menos batería. Si salís de la app, el armado se frena y sigue cuando vuelvas.' : 'Podés usar otras ventanas o minimizar esta: el armado sigue.'}</p>
<div class="cam-oscura-botones"><button class="cam-oscura-boton" data-oscura="pausar">Pausar</button><button class="cam-oscura-boton" data-oscura="cancelar">Cancelar</button></div>
</div>`;
    // Lo de abajo no se entera de lo que se toca acá.
    for (const que of ['pointerdown', 'pointerup', 'touchstart', 'mousedown', 'dblclick']) o.addEventListener(que, (e) => e.stopPropagation());
    o.onclick = async (e) => {
        e.stopPropagation();
        const que = e.target.closest('[data-oscura]')?.dataset.oscura;
        if (que === 'pausar') {
            yo.pausado = !yo.pausado;
            return pintarOscura(yo);
        }
        // Cancelar tira lo armado: se pregunta antes (PF, 31/12/2026: que no se pierda por tocar sin querer). Mientras, sigue armando.
        if (que === 'cancelar' && (await cartelPregunta('¿Cancelar el armado? Se pierde lo que lleva armado: después hay que armarlo de nuevo.', { si: 'Cancelar el armado', no: 'Seguir armando', peligro: true }))) yo.cancelar = true;
    };
    (yo.app?.querySelector('.cam-pagina') ?? document.body).append(o);
    pintarOscura(yo);
}
function pintarOscura(yo) {
    const o = document.getElementById('cam-oscura');
    if (!o) return;
    const [por, cuanto = ''] = textoFalta(yo).split(' · ');
    o.classList.toggle('en-pausa', Boolean(yo.pausado));
    o.querySelector('#cam-oscura-titulo').textContent = yo.pausado ? 'En pausa' : 'Armando el video';
    o.querySelector('#cam-por').textContent = por;
    o.querySelector('#cam-avance').style.width = `${Math.round((yo.avance ?? 0) * 100)}%`;
    o.querySelector('#cam-tiempo').textContent = yo.pausado ? (conDedo() ? 'Podés bloquear el celular o usar otra app. Al volver, tocá «Seguir».' : 'Tocá «Seguir» para continuar.') : cuanto;
    o.querySelector('[data-oscura="pausar"]').textContent = yo.pausado ? 'Seguir' : 'Pausar';
}
// Lo que queda anotado de cada armado, para «Reportar un problema»: cuánto tardó y en qué se fue el tiempo.
function anotarElArmado(r, dura, hecho, cuenta) {
    const e = hecho.etapas ?? {}, seg = (ms) => `${Math.round((ms ?? 0) / 100) / 10} s`, total = (e.total ?? 0) - (e.pausa ?? 0);
    anotarArmado([
        `${r.juego} · ${e.ancho} × ${e.alto} a ${e.cps} · video de ${minutos(dura)} · tardó ${tiempoDe(total)} (${(total / 1000 / Math.max(0.1, dura)).toFixed(2)} veces lo que dura)`,
        `${hecho.forma} · ${e.cuadros ?? '?'} cuadros · gráfica: ${cuenta?.quietos ?? '?'} quietos, ${cuenta?.dibujados ?? '?'} dibujados${cuenta?.dudosos ? `, ${cuenta.dudosos} sin mirar` : ''}`,
        `leer ${seg(e.leer)}, cámara ${seg(e.camara)}, gráfica ${seg(e.grafica)}, cuadro ${seg(e.cuadro)}, espera ${seg(e.espera)}, sonido ${seg(e.sonido)}`,
        `${e.retomadas ? `retomado ${e.retomadas} ${e.retomadas === 1 ? 'vez' : 'veces'} (${(e.motivos ?? []).join('; ')})` : 'sin interrupciones'}${e.pausa ? ` · en pausa ${seg(e.pausa)}` : ''} · ${(hecho.archivo.size / 1e6).toFixed(1)} MB`
    ].join(' · '));
}
async function armar({ otroCamino = false } = {}) {
    if (s.armando) return;
    const yo = s, { ronda: r, juego } = s;
    if (s.hecho) volverAAjustar();
    s.video.pause();
    Object.assign(s, { armando: true, cancelar: false, pausado: false, avance: 0, falta: null, activo: 0, ultimoAvance: performance.now(), empezo: performance.now(), error: '', error4k: false, seCorto: false });
    // Si el celular cierra la página en el medio (en el iPhone, cuando el 4K no entra en la memoria), no hay error que atajar: queda
    // anotado que se estaba armando, y al volver a entrar se avisa y se ofrece el 1080.
    guardarClave(CLAVE_ARMANDO, { id: s.id, calidad: s.calidad, hora: Date.now() });
    document.getElementById('cam-caja').classList.add('armando');
    pantalla.pintarPanel();
    ponerOscura(yo);
    // Irse de la pantalla (o cerrar la pestaña) en pleno armado tira lo hecho: se pregunta antes (js/guardia.js).
    const soltar = cuidarSalida(() => cartelPregunta('¿Salir y cancelar el armado? Se pierde lo que lleva armado: después hay que armarlo de nuevo.', { si: 'Salir', no: 'Seguir armando', peligro: true }));
    const alCerrar = (e) => {
        e.preventDefault();
        e.returnValue = '';
    };
    addEventListener('beforeunload', alCerrar);
    try {
        await juego.preparar(r);
        const subs = losSubs();
        if (subs.length) await SU.cargarLetra(), recordarFrase();
        const [ancho, alto] = s.calidad === '4k' ? [2160, 3840] : [1080, 1920];
        const vol = s.vol.efectos;
        const partes = loQueVa(), { tramos, sobra, gancho } = s, { eventos, dura } = efectosDelTerminado(vol);
        const pista = vol && eventos.length ? await muestrasDePista(eventos, dura) : null;
        const hojas = {}, grafica = graficaEn(hojas);
        const hecho = await armarSobreCamara({
            archivo: s.archivo, camara: s.camara, partes, ancho, alto, otroCamino,
            nombre: `terminado-${r.juego}-${sello(r.fecha)}${s.calidad === '4k' ? '-4k' : ''}`,
            efectos: pista && { ...pista, t: 0 }, volumen: s.vol.camara, sujeta: vol > 1, color: s.color,
            escala: (t, i) => (gancho && !i ? CO.encajar(CO.valorEn(gancho, t), sobra) : CO.escalaEn(tramos, t, sobra)),
            dibujar: (c, t, i) => {
                grafica(c, t, ancho, alto, Boolean(gancho) && !i);
                dibujarLogo(c, ancho, alto);
                if (!(gancho && !i)) for (const sub of subs) SU.dibujarSubtitulo(c, sub, t, ancho, alto);
            },
            cortar: () => yo.cancelar || yo.cortado,
            pausado: () => yo.pausado,
            alAvanzar: (x) => {
                // Cuánto falta, por lo que tardó hasta acá sin contar la pausa ni el rato en que la página estuvo congelada.
                const ahora = performance.now(), paso = ahora - yo.ultimoAvance;
                if (paso < 3000) yo.activo += paso;
                yo.ultimoAvance = ahora;
                yo.avance = x;
                if (x >= 0.05 && yo.activo > 3000 && (!yo.falta || ahora - yo.falta.cuando > 1000)) yo.falta = { segundos: (yo.activo * (1 - x)) / x / 1000, cuando: ahora };
                pintarOscura(yo);
            }
        }).finally(() => borrarClave(CLAVE_ARMANDO));
        anotarElArmado(r, dura, hecho, hojas.capa?.cuenta);
        if (s !== yo) return;
        s.hecho = { ...hecho, texto: `${ancho} × ${alto}, ${minutos(dura)}`, vol: { ...s.vol }, grafica: { ...hojas.capa?.cuenta }, tardo: tiempoDe((hecho.etapas?.total ?? 0) - (hecho.etapas?.pausa ?? 0)) };
        r.video = true;
        cambiarRonda(s.id, { video: true }).catch(() => {});
        // El terminado, para mirarlo ahí mismo.
        s.urlHecho = URL.createObjectURL(hecho.archivo);
        const v = Object.assign(document.createElement('video'), { id: 'cam-hecho', controls: true, playsInline: true, preload: 'auto', src: s.urlHecho });
        document.getElementById('cam-caja').append(v);
    } catch (e) {
        borrarClave(CLAVE_ARMANDO);
        if (s !== yo) return;
        if (e?.codigo !== MOTIVO.CANCELADO) {
            console.warn('No se pudo armar el video con la cámara.', e);
            s.error = e?.codigo === MOTIVO.NO_PUEDE && s.calidad === '4k'
                ? 'Este equipo no pudo armarlo en 4K. Cerrá otras apps y probá de nuevo, o armalo en 1080.'
                : 'No se pudo armar el video. Cerrá otras apps, fijate que haya lugar y probá de nuevo.';
            s.error4k = s.calidad === '4k';
        }
    } finally {
        soltar();
        removeEventListener('beforeunload', alCerrar);
        document.getElementById('cam-oscura')?.remove();
    }
    s.armando = false;
    if (s.error) irASolapa('mas');
    document.getElementById('cam-caja')?.classList.remove('armando');
    s.sinDibujar = true;
    pintarPagina();
}
function pintarPagina() {
    document.querySelector('.cam-pagina')?.classList.toggle('hecho', Boolean(s.hecho));
    pantalla.pintarPanel();
}
// Con el video ya armado, le cambia solo el sonido (el volumen de la cámara y el de los efectos): la imagen queda como está. Lo demás
// no puede haber cambiado: con el video armado, la pantalla no deja tocar nada más.
async function soloElSonido() {
    if (!s.hecho?.vol || s.armando || s.cambiandoSonido || !sonidoCambio()) return;
    const yo = s, antes = s.hecho, r = s.ronda;
    Object.assign(s, { cambiandoSonido: true, errorSonido: '' });
    document.getElementById('cam-hecho')?.pause();
    pantalla.pintarPanel();
    try {
        await s.juego.preparar(r);
        const vol = s.vol.efectos, camara = s.vol.camara, partes = loQueVa(), { eventos, dura } = efectosDelTerminado(vol);
        const pista = vol && eventos.length ? await muestrasDePista(eventos, dura) : null;
        const hecho = await cambiarSonido({
            terminado: antes.archivo, archivo: s.archivo, camara: s.camara, partes, nombre: antes.archivo.name.replace(/\.mp4$/, ''),
            efectos: pista && { ...pista, t: 0 }, volumen: camara, sujeta: vol > 1
        });
        if (s !== yo || s.hecho !== antes) return;
        // Sin compresor de sonido (pasa en algunos navegadores) no hay mezcla nueva: el video queda como estaba, y se dice.
        if (hecho.sinEfectos) throw Object.assign(new Error('sin compresor de sonido'), { sinCompresor: true });
        s.hecho = { ...antes, ...hecho, vol: { camara, efectos: vol }, sonidoCambiado: true };
        const v = document.getElementById('cam-hecho'), t = v?.currentTime ?? 0;
        if (s.urlHecho) URL.revokeObjectURL(s.urlHecho);
        s.urlHecho = URL.createObjectURL(hecho.archivo);
        if (v) {
            v.src = s.urlHecho;
            if (t) v.currentTime = t;
        }
    } catch (e) {
        if (s !== yo) return;
        if (!e?.sinCompresor) console.warn('No se pudo cambiar solo el sonido.', e);
        s.errorSonido = e?.sinCompresor ? 'Este navegador no puede mezclar el sonido: el video quedó como estaba. En el iPhone hace falta el sistema al día.'
            : 'No se pudo cambiar solo el sonido. El video quedó como estaba: para cambiarlo, tocá «Cambiar algo y armar de nuevo».';
    }
    if (s !== yo) return;
    s.cambiandoSonido = false;
    pantalla.pintarPanel();
}
function volverAAjustar() {
    const hecho = document.getElementById('cam-hecho');
    vaciarVideo(hecho);
    hecho?.remove();
    if (s.urlHecho) URL.revokeObjectURL(s.urlHecho);
    Object.assign(s, { hecho: null, urlHecho: null, sinDibujar: true, errorSonido: '' });
    pintarPagina();
}

// Lo que las partes de más abajo le piden a este archivo (ver «pantalla» en ./camara-base.js).
Object.assign(pantalla, { armar, soloElSonido, volverAAjustar });
