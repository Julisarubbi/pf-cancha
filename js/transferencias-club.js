// «Adivinar la transferencia» desde la página de cada club (PF, 20/12/2026: «agregar esas opciones dentro de cada
// club, así queda más prolijo»): las ventas y las compras más caras de MapaFut (js/transferencias.js), por nivel.
// Se tocan los pases en el orden en que van a salir y «Armar la edición» arma una edición del juego de siempre
// (#/pase), con los dos escudos, el monto y el año de cada uno: la foto la pone PF después, en cada jugador.
// Si ya había una edición de esa lista, se le suman los que no tenía.
//
//   #/transferencias/<club>           las ventas
//   #/transferencias/<club>/compras   las compras
//
// Los pases de un club que todavía no tiene escudo de PF se ven, pero no se eligen (PF hace los que faltan).
// Lo elegido queda en este celular: pfc:transferencias:<club>:<ventas|compras> (los ids de MapaFut, en orden).

import { TRANSFERENCIAS } from './transferencias.js';
import { CLUBES } from './inicio.js';
import { edicionDeClub } from './falta.js';

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const flechita = '<svg class="pase-flechita" width="14" height="10" viewBox="0 0 14 10" aria-hidden="true"><path d="M1 5h10M8 1.5L12 5 8 8.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const leer = (clave, def) => {
    try {
        const v = JSON.parse(localStorage.getItem(clave));
        return v ?? def;
    } catch {
        return def;
    }
};
const guardar = (clave, valor) => {
    try {
        localStorage.setItem(clave, JSON.stringify(valor));
    } catch {
        /* sin lugar para guardar: no pasa nada */
    }
};
const claveTanda = (slug, tipo) => `pfc:transferencias:${slug}:${tipo}`;
const nivelAbierto = {}; // por club y lista, mientras la app está abierta
const TIPOS = { ventas: 'Ventas más caras', compras: 'Compras más caras' };

// Los dos escudos del pase, en orden: en las ventas sale del club y va al otro; en las compras, al revés.
const escudosDe = (datos, tipo, p) => (tipo === 'ventas' ? [datos.club, p.otro] : [p.otro, datos.club]);
const sePuede = (p) => Boolean(p.otro.src);

export function transferenciasClub(app, slug, tipo = 'ventas') {
    const datos = TRANSFERENCIAS[slug];
    const club = CLUBES.find((c) => c.slug === slug);
    if (!datos || !club) return (location.hash = '#/');
    if (!TIPOS[tipo]) tipo = 'ventas';
    const lista = datos[tipo];
    const porId = new Map(lista.pases.map((p) => [p.id, p]));
    const tanda = leer(claveTanda(slug, tipo), []).filter((id) => porId.has(id) && sePuede(porId.get(id)));
    const clave = `${slug}:${tipo}`;
    const nivel = lista.niveles.some((n) => n.id === nivelAbierto[clave]) ? nivelAbierto[clave] : lista.niveles[0]?.id ?? 1;
    const delNivel = lista.pases.filter((p) => p.nivel === nivel);
    const info = lista.niveles.find((n) => n.id === nivel);
    const libres = delNivel.filter((p) => sePuede(p) && !tanda.includes(p.id));

    const pestanas = Object.entries(TIPOS).map(([t, titulo]) => `<a class="pase-tipo${t === tipo ? ' activo' : ''}" href="#/transferencias/${slug}${t === 'ventas' ? '' : '/compras'}">${titulo.replace(' más caras', '')}</a>`).join('');
    const chips = lista.niveles.map((n) => {
        const cuantos = lista.pases.filter((p) => p.nivel === n.id && tanda.includes(p.id)).length;
        return `<button class="chip${n.id === nivel ? ' activo' : ''}" data-nivel="${n.id}">${esc(n.titulo)}${cuantos ? ` <span class="cuantos">${cuantos}</span>` : ''}</button>`;
    }).join('');
    const escudo = (e) => (e.src ? `<img src="${e.src}" alt="">` : '<span class="pase-sin" aria-hidden="true">?</span>');
    const filas = delNivel.map((p) => {
        const t = tanda.indexOf(p.id);
        const [a, b] = escudosDe(datos, tipo, p);
        const puede = sePuede(p);
        const pie = puede ? `${esc(a.club)} → ${esc(b.club)} · ${esc(p.monto)}${p.anio ? ` · ${esc(p.anio)}` : ''}` : `Falta el escudo de ${esc(p.otro.club)}`;
        return `<button class="fila-carrera fila-pase${t >= 0 ? ' si' : ''}${puede ? '' : ' sin-escudo'}" data-id="${esc(p.id)}"${puede ? '' : ' disabled'}>
  <span class="turno">${t >= 0 ? t + 1 : puede ? '+' : '–'}</span>
  <span class="pase-escudos">${escudo(a)}${flechita}${escudo(b)}</span>
  <span class="datos"><b>${esc(p.jugador)}</b><small>${pie}</small></span>
</button>`;
    }).join('');

    app.onclick = null;
    app.innerHTML = `
<section class="pagina">
  <div class="arriba"><a class="volver" href="#/club/${slug}">${flecha} ${esc(club.nombre)}</a><p class="marca">PF CANCHA</p></div>
  <h1 class="titulo" style="margin-top: 14px">Adivinar la transferencia</h1>
  <p class="bajada">Tocá los pases en el orden en que van a salir y armá la edición. Los escudos, el monto y el año ya van puestos; las fotos las ponés después, en cada jugador.</p>
  <div class="pase-tipos">${pestanas}</div>
  <div class="filtros">${chips}</div>
  <p class="nivel-desc">${esc(info?.desc ?? '')}</p>
  <div class="acciones"><button data-todos${libres.length ? '' : ' disabled'}>Todo el nivel</button><button data-vaciar${tanda.length ? '' : ' disabled'}>Vaciar</button></div>
  <div class="lista lista-carreras">${filas}</div>
</section>
<div class="barra-abajo"><div class="barra-tanda">
  <div class="barra-fila">
    <p class="contador"><b>${tanda.length}</b><br>${tanda.length === 1 ? 'pase' : 'pases'}</p>
    <button class="boton${tanda.length ? '' : ' apagado'}" data-armar${tanda.length ? '' : ' disabled'}>Armar la edición</button>
  </div>
</div></div>`;

    const repintar = () => {
        const y = window.scrollY;
        transferenciasClub(app, slug, tipo);
        window.scrollTo(0, y);
    };
    app.onclick = (e) => {
        const fila = e.target.closest('[data-id]');
        const chip = e.target.closest('[data-nivel]');
        if (fila && !fila.disabled) {
            const id = fila.dataset.id;
            const i = tanda.indexOf(id);
            i >= 0 ? tanda.splice(i, 1) : tanda.push(id);
            guardar(claveTanda(slug, tipo), tanda);
            return repintar();
        }
        if (chip) {
            nivelAbierto[clave] = Number(chip.dataset.nivel);
            return repintar();
        }
        if (e.target.closest('[data-todos]')) {
            guardar(claveTanda(slug, tipo), [...tanda, ...libres.map((p) => p.id)]);
            return repintar();
        }
        if (e.target.closest('[data-vaciar]')) {
            guardar(claveTanda(slug, tipo), []);
            return repintar();
        }
        if (e.target.closest('[data-armar]') && tanda.length) {
            const pases = tanda.map((id) => porId.get(id)).map((p) => ({ ...p, esc: escudosDe(datos, tipo, p) }));
            const { ed } = edicionDeClub(`${slug}:${tipo}`, `${club.nombre} · ${TIPOS[tipo]}`, pases);
            guardar(claveTanda(slug, tipo), []);
            location.hash = `#/pase/${encodeURIComponent(ed.id)}`;
        }
    };
}
