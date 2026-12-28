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

// ---------- El sonido, al mirar ----------

export const botonEfectos = () => `<button class="ronda-chico cam-solo-efectos" data-cam="solo-efectos">${conDedo() ? 'Enviar' : 'Bajar'} solo los efectos</button><p class="ronda-nota" data-efectos-nota>${NOTA_EFECTOS}</p>`;

// ---------- Armar ----------
async function armar({ otroCamino = false } = {}) {
    if (s.armando) return;
    const yo = s, { ronda: r, juego } = s;
    if (s.hecho) volverAAjustar();
    s.video.pause();
    Object.assign(s, { armando: true, cancelar: false, avance: 0, falta: null, empezo: performance.now(), error: '', error4k: false, seCorto: false });
    // Si el celular cierra la página en el medio (en el iPhone, cuando el 4K no entra en la memoria), no hay error que atajar: queda
    // anotado que se estaba armando, y al volver a entrar se avisa y se ofrece el 1080.
    guardarClave(CLAVE_ARMANDO, { id: s.id, calidad: s.calidad, hora: Date.now() });
    document.getElementById('cam-caja').classList.add('armando');
    pantalla.pintarPanel();
    try {
        await juego.preparar(r);
        const subs = losSubs();
        if (subs.length) await SU.cargarLetra(), recordarFrase();
        const [ancho, alto] = s.calidad === '4k' ? [2160, 3840] : [1080, 1920];
        const vol = s.vol.efectos;
        const partes = loQueVa(), { tramos, sobra, gancho } = s, { eventos, dura } = efectosDelTerminado(vol);
        const pista = vol && eventos.length ? await muestrasDePista(eventos, dura) : null;
        const grafica = graficaEn({});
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
            alAvanzar: (x) => {
                yo.avance = x;
                const paso = performance.now() - yo.empezo;
                if (x >= 0.05 && paso > 3000 && (!yo.falta || performance.now() - yo.falta.cuando > 1000)) yo.falta = { segundos: (paso * (1 - x)) / x / 1000, cuando: performance.now() };
                const barra = document.getElementById('cam-avance'), texto = document.getElementById('cam-tiempo');
                if (barra) barra.style.width = `${Math.round(x * 100)}%`;
                if (texto) texto.textContent = textoFalta(yo);
            }
        }).finally(() => borrarClave(CLAVE_ARMANDO));
        if (s !== yo) return;
        s.hecho = { ...hecho, texto: `${ancho} × ${alto}, ${minutos(dura)}`, vol: { ...s.vol } };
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
