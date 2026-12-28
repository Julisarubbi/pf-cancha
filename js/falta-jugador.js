// Los juegos de ediciones: la pantalla de un jugador (el nombre, la foto y los equipos).
// Es una parte de js/falta.js, que se partió el 25/12/2026 (PF: «hacelo el 9 completo»). Importa de la base (js/falta-base.js) y de las
// partes de más abajo; lo que necesita de más arriba lo pide por `pantalla`, el registro de la base.

import { leerCarrera, buscarEscudo, cinco, sinLosPrestamos } from './carrera-pegada.js';
import { BANDERAS_H } from './banderas.js';
import { guardarFoto, borrarFoto, fotosQueEmpiezan } from './rondas.js';
import { abrirHoja, cerrarHoja } from './ajustes.js';
import { avisarBorrado } from './papelera.js';
import { marcoDe, cajaDeFoto, moverDentro, conMover, FOTO_TAM } from './falta-video.js';
import { aprendidos, aprender, M, srcCarpeta, abrirPipeta, HEX, tonosCompletos, suyosDe, ponerVistaAcerto, fotoMarcada, ponerFotoMarcada, vistaActual, moverActual, ponerMoverActual, buscador, ponerBuscador, pegado, ponerPegado, htmlResultados, ponerDestinoPipeta, moverOpacidad, guardar, CLAVE_RECIENTES, MAX_RECIENTES, recientes, esc, pantalla } from './falta-base.js';
import { edicionDe, guardarEdicion, nuevoId, nombreDe, claveBandera, claveFoto, claveFoto2, claveFondoAcertoJugador, claveBanderaJugador, claveFondoJugador, claveEscudo, imagenesDe, achicar, escuchar } from './falta-ediciones.js';
import { edicionDeJugador, ponerSuyo, soltarSuyo, tocarColores, cambiarColores, moverColores, marcarLugar, dibujarMarcoDeJugador, clubesDe } from './falta-marco.js';
import { pintarVista, PASO_BOTON } from './falta-vista.js';
import { CAMPOS_PAREJA, CAMPOS_PLACA, pintarMuestraPareja, pintarJugador } from './falta-pareja.js';
import { cartelAviso } from './cartel.js';

// ---------- Un jugador: el nombre, la foto y los equipos ----------

export async function faltaJugador(app, id, jid) {
    const ed = edicionDe(id);
    if (!ed) return (location.hash = M.ruta);
    if (!pantalla.enSuJuego(ed)) return;
    if (jid === 'nuevo') {
        const j = { id: nuevoId('j'), nombre: '', esc: [], falta: null };
        ed.jugadores = [...(ed.jugadores ?? []), j];
        guardarEdicion(ed);
        ponerBuscador({ ...buscador, abierto: false, texto: '', para: null });
        history.replaceState(null, '', `${M.ruta}/${encodeURIComponent(id)}/jugador/${encodeURIComponent(j.id)}`);
        jid = j.id;
    }
    if (!ed.jugadores?.some((j) => j.id === jid)) return (location.hash = `${M.ruta}/${encodeURIComponent(id)}`);
    const hash = location.hash;
    if (pegado.jid !== jid) {
        ponerPegado({ jid, abierto: false, texto: '', filas: null });
        ponerBuscador({ ...buscador, abierto: false, texto: '', para: null });
    }
    const imgs = await imagenesDe(ed.id);
    if (location.hash !== hash) return;
    const jugador = () => edicionDe(id)?.jugadores?.find((j) => j.id === jid);
    const cambiar = (f) => {
        const e2 = edicionDe(id);
        const j = e2?.jugadores?.find((x) => x.id === jid);
        if (!j) return;
        f(j, e2);
        guardarEdicion(e2);
    };
    const vista = () => pintarVista(edicionDe(id), jugador(), imgs);
    // El marco y los colores, solo de él (ver htmlMarcoColores y prepararColores).
    abrirPipeta(hash, edicionDeJugador(ed, jugador()));
    const de = {
        hash,
        imgs,
        clave: claveBanderaJugador(id, jid),
        rapidos: () => clubesDe(jugador(), imgs),
        ver: () => edicionDeJugador(edicionDe(id), jugador()),
        poner: (cambio) => cambiar((j, e2) => ponerSuyo(e2, j, cambio)),
        vivo: (cambio) => {
            const e2 = edicionDe(id), j = e2?.jugadores?.find((x) => x.id === jid);
            if (!j) return;
            ponerSuyo(e2, j, cambio); // en esta copia, sin guardarla
            dibujarMarcoDeJugador(e2, j, imgs);
            pintarVista(e2, j, imgs);
        },
        pintar: () => pintar()
    };
    // Vuelve a los de la edición, entero o un grupo, con «Deshacer» unos segundos.
    const volverAEdicion = (grupo = null, nuevo = null, texto = 'Volvieron los de la edición') => {
        const antes = jugador()?.estilo, foto = imgs.get(de.clave);
        cambiar((j) => {
            if (nuevo) j.estilo = nuevo;
            else if (grupo) soltarSuyo(j, grupo);
            else delete j.estilo;
        });
        const sinBandera = foto && !suyosDe(jugador()).includes('marco');
        if (sinBandera) {
            borrarFoto(de.clave).catch(() => {});
            imgs.delete(de.clave);
        }
        pintar();
        if (!antes) return;
        avisarBorrado(texto, async () => {
            if (imgs.get(de.clave) !== foto) {
                await (foto ? guardarFoto(de.clave, foto, { fecha: Date.now() }) : borrarFoto(de.clave)).catch(() => {});
                foto ? imgs.set(de.clave, foto) : imgs.delete(de.clave);
            }
            cambiar((j) => (j.estilo = antes));
            if (location.hash === hash) pintar();
        });
    };
    ponerFotoMarcada(false);
    ponerMoverActual((dx, dy, dz = 0) => {
        if (location.hash !== hash) return (ponerMoverActual(null));
        if (dx || dy || dz) cambiar((j) => {
            const z = Math.round(((j.mover?.z ?? 1) + dz * FOTO_TAM.paso) * 100) / 100;
            const mover = moverDentro({ foto: imgs.get(claveFoto(id, jid)), mover: j.mover }, { x: (j.mover?.x ?? 0) + dx, y: (j.mover?.y ?? 0) + dy, z });
            if (conMover(mover)) j.mover = mover;
            else delete j.mover;
        });
        vista();
        const tam = document.getElementById('falta-foto-tam');
        if (tam) tam.textContent = `${Math.round((jugador()?.mover?.z ?? 1) * 100)} %`;
    });
    const pintar = (foco) => {
        const y = window.scrollY;
        pintarJugador(app, edicionDe(id), jugador(), imgs, de);
        window.scrollTo(0, y);
        if (foco) document.getElementById(foco)?.focus();
        vista();
    };
    pintar();
    escuchar(app);

    app.onclick = (e) => {
        // Tocar la foto en la vista previa la marca; tocar afuera (salvo los botones de mover), la desmarca.
        if (e.target.id === 'falta-vista') {
            const r = e.target.getBoundingClientRect();
            const k = vistaActual ? (M.caja ?? cajaDeFoto)(vistaActual.carreras[0]) : null;
            const x = ((e.clientX - r.left) / r.width) * 694, y = ((e.clientY - r.top) / r.height) * 390;
            ponerFotoMarcada(Boolean(k) && x >= k.x && x <= k.x + k.w && y >= k.y && y <= k.y + k.h);
            return vista();
        }
        if (fotoMarcada && !e.target.closest('[data-mover], [data-centrar], [data-tam]')) {
            ponerFotoMarcada(false);
            vista();
        }
        if (tocarColores(app, e, de)) return;
        // El campo al que va el color que se toma del escudo: el que se tocó último.
        const destino = e.target.closest('label[data-destino]')?.dataset.destino;
        if (destino) {
            ponerDestinoPipeta(destino);
            for (const l of document.querySelectorAll('label[data-destino]')) l.classList.toggle('apuntado', l.dataset.destino === destino);
        }
        const b = e.target.closest('button, [data-escudo]');
        if (!b) return;
        const d = b.dataset;
        if (d.zoom) {
            const l = document.getElementById(`juntos-carta-${d.carta}`);
            if (d.zoom === 'centrar') l?.cuadro?.centrar();
            else if (d.zoom === 'derecho') l?.cuadro?.mover({ r: 0 });
            return;
        }
        if (d.comoEdicion) return volverAEdicion(d.comoEdicion, null, { marco: 'El marco volvió al de la edición', placa: 'La placa volvió a la de la edición', flecha: 'El cartel volvió al de la edición' }[d.comoEdicion]);
        if (d.estiloCero !== undefined) return volverAEdicion();
        // ¿Dónde jugaron juntos?: la foto de uno de la biblioteca del taller (PF, 24/12/2026: «todos los juegos tienen que tener acceso al
        // taller»). Va su foto original, entera, como una subida: acá se encuadra en la figurita.
        if (d.delTaller && !M.pareja) {
            // Los de silueta (¿Qué equipo falta?, ¿Quién es?, Adivinar la transferencia; PF, 25/12/2026: «hacelo»): acá el jugador va
            // recortado, sin fondo. Si su foto del taller es un PNG sin fondo, va esa; si tiene fondo, quedaría un rectángulo negro de
            // silueta, así que va su gráfica del taller, que es transparente afuera del círculo.
            return elegirDelTaller(app, {
                titulo: 'De tu taller',
                nota: 'Si su foto es un PNG sin fondo, va recortada. Si tiene fondo, va su gráfica del taller, en círculo.'
            }, async (x, original, taller) => {
                const fuente = (await tieneTransparencia(original)) ? original : await (await fetch(await taller.graficaDelTaller(x.id, 1024))).blob();
                const foto = await achicar(fuente, { lado: 700, recortar: true });
                await guardarFoto(claveFoto(id, jid), foto, { fecha: Date.now() });
                imgs.set(claveFoto(id, jid), foto);
                cambiar((j) => {
                    delete j.mover; // una foto nueva arranca en el medio
                    if (!String(j.nombre ?? '').trim()) j.nombre = String(x.nombre ?? '').slice(0, 30);
                });
                pintar();
            });
        }
        if (d.delTaller) {
            const dos = d.delTaller === '2';
            return elegirDelTaller(app, { titulo: `Jugador ${dos ? 2 : 1}: de tu taller`, nota: 'Va su foto entera, sin el círculo: la encuadrás en la figurita.' }, async (x, original) => {
                const foto = await achicar(original, { lado: 1800 });
                const clave = dos ? claveFoto2(id, jid) : claveFoto(id, jid);
                await guardarFoto(clave, foto, { fecha: Date.now() });
                imgs.set(clave, foto);
                cambiar((j) => {
                    delete j[dos ? 'cuadro2' : 'cuadro']; // una foto nueva arranca en el medio
                    if (!String(j[dos ? 'nombre2' : 'nombre'] ?? '').trim()) j[dos ? 'nombre2' : 'nombre'] = String(x.nombre ?? '').slice(0, 30);
                });
                pintar();
            });
        }
        if (d.sacarFoto2 !== undefined) {
            borrarFoto(claveFoto2(id, jid)).catch(() => {});
            imgs.delete(claveFoto2(id, jid));
            cambiar((j) => delete j.cuadro2);
            return pintar();
        }
        if (d.placaEdicion !== undefined) {
            cambiar((j) => {
                delete j.placaColor;
                delete j.placaSombra;
                delete j.placaLetra;
            });
            return pintar();
        }
        if (d.colorEscudo !== undefined) {
            cambiar((j) => {
                delete j.color;
                delete j.color2;
            });
            return pintar();
        }
        if (d.mover) {
            const [dx, dy] = d.mover.split(',').map(Number);
            return moverActual?.(dx * PASO_BOTON, dy * PASO_BOTON);
        }
        if (d.tam) return moverActual?.(0, 0, Number(d.tam));
        if (d.centrar !== undefined) {
            // Vuelve al medio; el tamaño queda (para eso está «100 %»).
            cambiar((j) => {
                if (j.mover?.z && j.mover.z !== 1) j.mover = { x: 0, y: 0, z: j.mover.z };
                else delete j.mover;
            });
            return vista();
        }
        if (d.tamOriginal !== undefined) {
            cambiar((j) => {
                if (j.mover?.x || j.mover?.y) j.mover = { x: j.mover.x, y: j.mover.y };
                else delete j.mover;
            });
            return moverActual?.(0, 0, 0);
        }
        if (d.vista) {
            ponerVistaAcerto(d.vista === 'acerto');
            for (const x of document.querySelectorAll('[data-vista]')) x.classList.toggle('activo', x === b);
            return vista();
        }
        if (d.falta !== undefined) {
            // Tocando el que ya está tapado, se destapa (PF, 16/12/2026: para ver la carrera entera, limpia).
            cambiar((j) => (j.falta = j.falta === Number(d.falta) ? null : Number(d.falta)));
            return pintar();
        }
        if (d.subir !== undefined || d.bajar !== undefined) {
            const k = Number(d.subir ?? d.bajar), dir = d.subir !== undefined ? -1 : 1;
            cambiar((j) => {
                if (k + dir < 0 || k + dir >= j.esc.length) return;
                [j.esc[k], j.esc[k + dir]] = [j.esc[k + dir], j.esc[k]];
                if (j.falta === k) j.falta = k + dir;
                else if (j.falta === k + dir) j.falta = k;
            });
            return pintar();
        }
        if (d.sacarEquipo !== undefined) {
            const k = Number(d.sacarEquipo);
            cambiar((j) => {
                const [fuera] = j.esc.splice(k, 1);
                if (fuera?.src?.startsWith('idb:') && !j.esc.some((x) => x.src === fuera.src)) borrarFoto(fuera.src.slice(4)).catch(() => {});
                if (j.falta === k) j.falta = null;
                else if (Number.isInteger(j.falta) && j.falta > k) j.falta -= 1;
            });
            return pintar();
        }
        if (d.abrirBuscador !== undefined) {
            buscador.abierto = buscador.para !== null ? true : !buscador.abierto;
            buscador.para = null;
            return pintar(buscador.abierto ? 'falta-buscar' : null);
        }
        if (d.escudo !== undefined) {
            const [carpeta, nombre] = JSON.parse(d.escudo);
            anotarReciente(carpeta, nombre);
            if (buscador.para !== null) {
                // Cambiar el escudo de un equipo que ya está (tocando su escudo): queda en su lugar, con sus años.
                const k = buscador.para;
                cambiar((j) => {
                    const x = j.esc[k];
                    if (!x) return;
                    if (x.src?.startsWith('idb:') && !j.esc.some((y, i) => i !== k && y.src === x.src)) borrarFoto(x.src.slice(4)).catch(() => {});
                    if (x.wiki) aprender(x.wiki, carpeta, nombre);
                    x.club = nombre;
                    x.src = srcCarpeta(carpeta, nombre);
                });
                ponerBuscador({ ...buscador, abierto: false, texto: '', para: null });
                return pintar();
            }
            cambiar((j) => {
                if (j.esc.length >= M.maxEquipos) return;
                j.esc.push({ club: nombre, anios: '', src: srcCarpeta(carpeta, nombre) });
                if (j.esc.length >= M.maxEquipos) buscador.abierto = false;
            });
            return pintar();
        }
        if (d.libre !== undefined) {
            cambiar((j) => (j.monto = 'LIBRE'));
            return pintar();
        }
        if (d.cambiarEscudo !== undefined) {
            const k = Number(d.cambiarEscudo);
            ponerBuscador(buscador.para === k ? { ...buscador, abierto: false, para: null } : { ...buscador, abierto: true, texto: '', para: k });
            return pintar(buscador.abierto ? 'falta-buscar' : null);
        }
        if (d.pegarWiki !== undefined) {
            pegado.abierto = !pegado.abierto;
            return pintar(pegado.abierto && !pegado.filas ? 'falta-wiki' : null);
        }
        if (d.leerWiki !== undefined) {
            const texto = document.getElementById('falta-wiki')?.value ?? pegado.texto;
            pegado.texto = texto;
            const filas = leerCarrera(texto);
            const ya = aprendidos();
            const van = new Set(cinco(filas, M.maxEquipos));
            pegado.filas = filas.map((f, i) => ({ ...f, escudo: buscarEscudo(f.club, ya), va: van.has(i) }));
            return pintar();
        }
        if (d.otraWiki !== undefined) {
            pegado.filas = null;
            return pintar('falta-wiki');
        }
        if (d.ponerWiki !== undefined) {
            const elegidas = sinLosPrestamos(pegado.filas ?? []);
            if (!elegidas.length) return;
            cambiar((j) => {
                for (const x of j.esc) if (x.src?.startsWith('idb:')) borrarFoto(x.src.slice(4)).catch(() => {});
                j.esc = elegidas.slice(0, M.maxEquipos).map((f) => ({
                    club: f.escudo?.nombre ?? f.club,
                    anios: f.anios,
                    src: f.escudo ? srcCarpeta(f.escudo.carpeta, f.escudo.nombre) : '',
                    wiki: f.club
                }));
                j.falta = null;
            });
            for (const f of elegidas) if (f.escudo) anotarReciente(f.escudo.carpeta, f.escudo.nombre);
            ponerPegado({ ...pegado, abierto: false, texto: '', filas: null });
            ponerBuscador({ ...buscador, abierto: false, para: null });
            return pintar();
        }
        if (d.duplicarJugador !== undefined) {
            // Una copia justo debajo, con su foto, su fondo y sus equipos (PF, 17/12/2026), y se abre la copia.
            const e2 = edicionDe(id);
            const pos = e2?.jugadores?.findIndex((x) => x.id === jid) ?? -1;
            if (pos < 0) return;
            const copia = { ...JSON.parse(JSON.stringify(e2.jugadores[pos])), id: nuevoId('j') };
            (async () => {
                try {
                    for (const [desde, hasta] of [claveFoto, claveFoto2, claveFondoJugador, claveFondoAcertoJugador, claveBanderaJugador].map((f) => [f(id, jid), f(id, copia.id)])) {
                        if (imgs.has(desde)) await guardarFoto(hasta, imgs.get(desde), { fecha: Date.now() });
                    }
                    const e3 = edicionDe(id);
                    e3.jugadores.splice(Math.min(pos + 1, e3.jugadores.length), 0, copia);
                    guardarEdicion(e3);
                    location.hash = `${M.ruta}/${encodeURIComponent(id)}/jugador/${encodeURIComponent(copia.id)}`;
                } catch {
                    cartelAviso('No se pudo duplicar: no hay lugar. Liberá espacio y probá de nuevo.');
                }
            })();
            return;
        }
        if (d.sacarFoto !== undefined) {
            borrarFoto(claveFoto(id, jid)).catch(() => {});
            imgs.delete(claveFoto(id, jid));
            cambiar((j) => {
                delete j.mover;
                delete j.cuadro;
            });
            return pintar();
        }
        if (d.sacarFondoAcertoJugador !== undefined) {
            borrarFoto(claveFondoAcertoJugador(id, jid)).catch(() => {});
            imgs.delete(claveFondoAcertoJugador(id, jid));
            return pintar();
        }
        if (d.sacarFondoJugador !== undefined) {
            borrarFoto(claveFondoJugador(id, jid)).catch(() => {});
            imgs.delete(claveFondoJugador(id, jid));
            cambiar((j) => delete j.encuadre);
            return pintar();
        }
    };
    app.oninput = (e) => {
        if (/^falta-j-(color2?|placa|placa-sombra|placa-letra)$/.test(e.target.id)) return pintarMuestraPareja(edicionDe(id)); // en vivo; se guarda al soltar
        if (moverColores(e, de)) return;
        // El tamaño y el giro de la foto en su figurita, con las barras (de a poco).
        const tamCarta = e.target.dataset?.tamCarta, giroCarta = e.target.dataset?.giroCarta;
        if (tamCarta) return document.getElementById(`juntos-carta-${tamCarta}`)?.cuadro?.mover({ z: Number(e.target.value) });
        if (giroCarta) return document.getElementById(`juntos-carta-${giroCarta}`)?.cuadro?.mover({ r: Number(e.target.value) });
        if (e.target.dataset?.opacidad === 'jugador') {
            // En vivo: la miniatura y la vista previa (se guarda al soltar).
            moverOpacidad(e.target, imgs.get(claveFondoJugador(id, jid)));
            const j = jugador();
            if (j) pintarVista(edicionDe(id), { ...j, opacidad: Number(e.target.value) }, imgs);
            return;
        }
        if (e.target.id === 'falta-j-nombre' || e.target.id === 'falta-j-nombre2' || e.target.dataset?.anios !== undefined) {
            const t = e.target;
            const j = jugador();
            if (!j) return;
            const copia = { ...j, esc: j.esc.map((x) => ({ ...x })) };
            if (t.id === 'falta-j-nombre') copia.nombre = t.value;
            else if (t.id === 'falta-j-nombre2') copia.nombre2 = t.value;
            else if (copia.esc[Number(t.dataset.anios)]) copia.esc[Number(t.dataset.anios)].anios = t.value;
            return pintarVista(edicionDe(id), copia, imgs);
        }
        if (e.target.id === 'falta-wiki') pegado.texto = e.target.value;
        if (e.target.id === 'falta-buscar') {
            buscador.texto = e.target.value;
            const caja = document.getElementById('falta-resultados');
            if (caja) caja.innerHTML = htmlResultados();
        }
    };
    app.onfocusin = app.onpointerdown = (e) => marcarLugar(e, de);
    app.onchange = async (e) => {
        const t = e.target;
        const deColores = cambiarColores(e, de);
        if (deColores) return deColores;
        if (t.id === 'falta-j-nombre' || t.id === 'falta-j-nombre2') {
            cambiar((j) => (j[t.id === 'falta-j-nombre' ? 'nombre' : 'nombre2'] = t.value.trim()));
            const h1 = document.querySelector('.falta-jugador-pagina .titulo');
            if (h1) h1.textContent = nombreDe(jugador() ?? {}) || (M.pareja ? 'Pareja nueva' : 'Jugador nuevo');
            return vista();
        }
        if (t.id === 'falta-j-monto' || t.id === 'falta-j-anio') {
            const campo = t.id === 'falta-j-monto' ? 'monto' : 'anio';
            cambiar((j) => {
                const v = t.value.trim();
                if (v) j[campo] = v;
                else delete j[campo];
            });
            return vista();
        }
        if (t.dataset?.wikiVa !== undefined) {
            const f = pegado.filas?.[Number(t.dataset.wikiVa)];
            if (!f) return;
            const van = pegado.filas.filter((x) => x.va).length;
            f.va = t.checked && (f.va || van < M.maxEquipos);
            return pintar();
        }
        if (t.dataset?.wikiAnios !== undefined) {
            const f = pegado.filas?.[Number(t.dataset.wikiAnios)];
            if (f) f.anios = t.value.trim();
            return;
        }
        if (t.dataset?.anios !== undefined) {
            cambiar((j) => {
                const x = j.esc[Number(t.dataset.anios)];
                if (x) x.anios = t.value.trim();
            });
            return vista();
        }
        if (t.id === 'falta-carpeta') {
            buscador.carpeta = t.value;
            buscador.texto = '';
            return pintar('falta-buscar');
        }
        if (CAMPOS_PLACA.includes(t.id)) {
            // La placa de la pareja: al elegir uno, los otros quedan como se ven, así no cambian solos.
            const vistos = Object.fromEntries(CAMPOS_PLACA.map((id) => [id, document.getElementById(id)?.value?.toUpperCase()]));
            cambiar((j) => {
                for (const id of CAMPOS_PLACA) if (id === t.id || (!HEX.test(j[CAMPOS_PAREJA[id]] ?? '') && HEX.test(vistos[id] ?? ''))) j[CAMPOS_PAREJA[id]] = id === t.id ? t.value.toUpperCase() : vistos[id];
            });
            return pintar();
        }
        if (t.id === 'falta-j-color' || t.id === 'falta-j-color2') {
            const campo = t.id === 'falta-j-color' ? 'color' : 'color2';
            // Al elegir uno a mano, el otro queda como se ve (el del escudo), así no cambia solo.
            const otro = document.getElementById(t.id === 'falta-j-color' ? 'falta-j-color2' : 'falta-j-color')?.value?.toUpperCase();
            cambiar((j) => {
                j[campo] = t.value.toUpperCase();
                const k = campo === 'color' ? 'color2' : 'color';
                if (!HEX.test(j[k] ?? '') && HEX.test(otro ?? '')) j[k] = otro;
            });
            return pintar();
        }
        if (M.pareja && (t.id === 'falta-j-foto' || t.id === 'falta-j-foto2')) {
            // ¿Dónde jugaron juntos?: una foto común, entera (hasta 1800 de lado), que se encuadra en su figurita.
            const archivo = t.files?.[0];
            t.value = '';
            if (!archivo) return;
            const dos = t.id === 'falta-j-foto2';
            try {
                const foto = await achicar(archivo, { lado: 1800 });
                const clave = dos ? claveFoto2(id, jid) : claveFoto(id, jid);
                await guardarFoto(clave, foto, { fecha: Date.now() });
                imgs.set(clave, foto);
                cambiar((j) => delete j[dos ? 'cuadro2' : 'cuadro']); // una foto nueva arranca en el medio
            } catch (err) {
                cartelAviso(err.message || 'No se pudo subir esa imagen.');
            }
            return pintar();
        }
        if (t.id === 'falta-j-foto') {
            const archivo = t.files?.[0];
            t.value = '';
            if (!archivo) return;
            try {
                const foto = await achicar(archivo, { lado: 700, recortar: true });
                await guardarFoto(claveFoto(id, jid), foto, { fecha: Date.now() });
                imgs.set(claveFoto(id, jid), foto);
                cambiar((j) => delete j.mover); // una foto nueva arranca en el medio
            } catch (err) {
                cartelAviso(err.message || 'No se pudo subir esa imagen.');
            }
            return pintar();
        }
        if (t.dataset?.opacidad === 'jugador') {
            cambiar((j) => {
                j.opacidad = Number(t.value);
                delete j.aclarar;
            });
            return pintar();
        }
        if (t.id === 'falta-j-fondo-acerto') {
            const archivo = t.files?.[0];
            t.value = '';
            if (!archivo) return;
            try {
                const foto = await achicar(archivo, { lado: 1920, jpeg: true });
                await guardarFoto(claveFondoAcertoJugador(id, jid), foto, { fecha: Date.now() });
                imgs.set(claveFondoAcertoJugador(id, jid), foto);
            } catch (err) {
                cartelAviso(err.message || 'No se pudo subir esa imagen.');
            }
            return pintar();
        }
        if (t.id === 'falta-j-estilo') {
            // Se copian el marco y los colores de otra edición (y su bandera subida, si la tiene) solo para él.
            if (!t.value) return volverAEdicion();
            const otra = edicionDe(t.value);
            if (!otra) return pintar();
            const antes = imgs.get(de.clave), pais = otra.marco?.pais;
            let subida = null;
            if (marcoDe(otra).forma === 'bandera' && !(pais && BANDERAS_H.includes(pais))) subida = (await fotosQueEmpiezan(claveBandera(otra.id))).find((f) => f.clave === claveBandera(otra.id))?.foto ?? null;
            volverAEdicion(null, { tonos: tonosCompletos(otra), marco: otra.marco ?? null, desde: otra.id, nombre: otra.nombre }, `Se copiaron los de «${otra.nombre}»`);
            if (subida) {
                await guardarFoto(de.clave, subida, { fecha: Date.now() }).catch(() => {});
                imgs.set(de.clave, subida);
            } else if (antes) {
                await borrarFoto(de.clave).catch(() => {});
                imgs.delete(de.clave);
            }
            return location.hash === hash ? pintar() : undefined;
        }
        if (t.id === 'falta-j-fondo') {
            const archivo = t.files?.[0];
            t.value = '';
            if (!archivo) return;
            try {
                const foto = await achicar(archivo, { lado: 1920, jpeg: true });
                await guardarFoto(claveFondoJugador(id, jid), foto, { fecha: Date.now() });
                imgs.set(claveFondoJugador(id, jid), foto);
                cambiar((j) => delete j.encuadre); // un fondo nuevo arranca como entra
            } catch (err) {
                cartelAviso(err.message || 'No se pudo subir esa imagen.');
            }
            return pintar();
        }
        if (t.id === 'falta-escudo-archivo') {
            const archivos = [...(t.files ?? [])];
            t.value = '';
            if (buscador.para !== null && archivos[0]) {
                const k = buscador.para;
                try {
                    const foto = await achicar(archivos[0], { lado: 600, recortar: true });
                    const clave = claveEscudo(id, nuevoId('s'));
                    await guardarFoto(clave, foto, { fecha: Date.now() });
                    imgs.set(clave, foto);
                    cambiar((j) => {
                        const x = j.esc[k];
                        if (!x) return;
                        if (x.src?.startsWith('idb:') && !j.esc.some((y, i) => i !== k && y.src === x.src)) borrarFoto(x.src.slice(4)).catch(() => {});
                        x.src = `idb:${clave}`;
                        if (!x.wiki) x.club = archivos[0].name.replace(/\.[^.]+$/, '').trim() || x.club;
                    });
                } catch (err) {
                    cartelAviso(err.message || 'No se pudo subir esa imagen.');
                }
                ponerBuscador({ ...buscador, abierto: false, para: null });
                return pintar();
            }
            for (const archivo of archivos) {
                if ((jugador()?.esc.length ?? M.maxEquipos) >= M.maxEquipos) break;
                try {
                    const foto = await achicar(archivo, { lado: 600, recortar: true });
                    const clave = claveEscudo(id, nuevoId('s'));
                    await guardarFoto(clave, foto, { fecha: Date.now() });
                    imgs.set(clave, foto);
                    const club = archivo.name.replace(/\.[^.]+$/, '').trim() || 'Escudo';
                    cambiar((j) => j.esc.push({ club, anios: '', src: `idb:${clave}` }));
                } catch (err) {
                    cartelAviso(err.message || 'No se pudo subir esa imagen.');
                }
            }
            buscador.abierto = false;
            return pintar();
        }
    };
}

function anotarReciente(carpeta, nombre) {
    guardar(CLAVE_RECIENTES, [[carpeta, nombre], ...recientes().filter(([c, n]) => c !== carpeta || n !== nombre)].slice(0, MAX_RECIENTES));
}

// Si una imagen tiene partes transparentes (un PNG recortado, sin fondo): más del 3 % de lo que mide.
async function tieneTransparencia(blob) {
    const im = await createImageBitmap(blob), k = Math.min(1, 200 / Math.max(im.width, im.height));
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(im.width * k));
    cv.height = Math.max(1, Math.round(im.height * k));
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(im, 0, 0, cv.width, cv.height);
    im.close?.();
    const d = ctx.getImageData(0, 0, cv.width, cv.height).data;
    let vacios = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 16) vacios++;
    return vacios > (d.length / 4) * 0.03;
}

// La biblioteca del taller de gráficas, para elegir la foto de un jugador. El taller se carga recién acá.
// usar(jugador, su foto original, el taller): el taller, por si hace falta su gráfica (graficaDelTaller).
async function elegirDelTaller(app, { titulo, nota }, usar) {
    const [taller, { fotoComoImagen }] = await Promise.all([import('./taller.js'), import('./rondas.js')]);
    const { jugadoresDelTaller, pintarMiniDelTaller } = taller;
    const sinTildes = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const biblioteca = jugadoresDelTaller().sort((a, b) => sinTildes(a.nombre).localeCompare(sinTildes(b.nombre)));
    let ocupado = false;
    abrirHoja(app, {
        armar: () => ({
            titulo,
            cuerpo: biblioteca.length
                ? `<input type="search" class="pyq-buscar" id="falta-taller-buscar" placeholder="Buscar un jugador" autocomplete="off">
<div class="colores-lista"><div class="colores-grilla">${biblioteca.map((x) => `<button type="button" class="colores-uno fv-uno" data-taller="${esc(x.id)}" data-clave="${esc(sinTildes(x.nombre))}"><canvas aria-hidden="true"></canvas><span>${esc(x.nombre)}</span></button>`).join('')}</div></div>
<p class="hoja-nota" id="falta-taller-estado" role="status">${esc(nota)}</p>`
                : '<p class="hoja-nota">Tu biblioteca está vacía. Los jugadores que subas al <a href="#/taller">taller de gráficas</a> aparecen acá.</p><button type="button" class="boton" data-cerrar>Volver</button>'
        }),
        tocar: (e) => {
            const x = biblioteca.find((y) => y.id === e.target.closest('[data-taller]')?.dataset.taller), estado = document.getElementById('falta-taller-estado');
            if (!x || ocupado) return;
            ocupado = true;
            estado.textContent = 'Preparando la foto…';
            fotoComoImagen(`taller:${x.id}`).then((original) => {
                if (!original) throw new Error('sin foto');
                cerrarHoja();
                return usar(x, original, taller).catch((err) => cartelAviso(err?.message || 'No se pudo usar esa foto.'));
            }).catch(() => {
                ocupado = false;
                estado.textContent = 'No se pudo usar esa foto. Probá con otra.';
            });
        }
    });
    const hoja = app.querySelector('.hoja-fondo'), campo = document.getElementById('falta-taller-buscar');
    hoja.querySelector('.hoja').classList.add('hoja-colores');
    for (const b of hoja.querySelectorAll('[data-taller]')) pintarMiniDelTaller(b.querySelector('canvas'), b.dataset.taller);
    if (!campo) return;
    campo.oninput = () => {
        for (const b of hoja.querySelectorAll('.fv-uno')) b.hidden = !b.dataset.clave.includes(sinTildes(campo.value));
    };
    if (matchMedia('(pointer: fine)').matches) campo.focus();
}
