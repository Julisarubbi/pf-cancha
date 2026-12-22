// El inicio, por club, como MapaFut: se elige el club y ahí aparecen sus juegos. Abajo, lo que no es de un club
// (Fútbol argentino: Los últimos 7 campeones), los formatos de Punto Fútbol (Grande, Mediano, Chico) y lo de la
// edición (Rondas guardadas y Pistas de efectos).
// Arriba de todo, la puerta de «Editar un video» (#/editar): los formatos, para un video que ya está grabado. Al lado, la
// del taller de gráficas (#/taller, js/taller.js).
// Rutas: #/ (inicio) · #/club/<club> (los juegos de ese club) · #/editar (los formatos, para editar) ·
// #/editar/<formato> (su paso 1, en modo edición). Las de cada juego no cambian: #/svsq/<club>, #/carrera/<club>,
// #/top/<club>.

import { PLANTELES } from './planteles.js';
import { CARRERAS } from './carreras.js';
import { LISTAS } from './listas.js';
import { TRANSFERENCIAS } from './transferencias.js';
import { estiloDe } from './estilos.js';

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const flecha = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const pelicula = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/></svg>';
const grafica = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="10" r="3.2"/><path d="M6.2 18.6c1.3-2.4 3.4-3.6 5.8-3.6s4.5 1.2 5.8 3.6"/></svg>';
const seguir = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

// Los clubes, en este orden, con su escudo y sus colores. Los escudos van en img/inicio/ (300 × 300), aparte de
// img/escudos/, que preparar-imagenes.py limpia según las carreras. El de la Selección es el de la AFA, de escudos-pf/.
export const CLUBES = [
    { slug: 'celeste-y-blanca', nombre: 'Racing', escudo: 'img/inicio/celeste-y-blanca.webp', franjas: ['#5bc0f8', '#ffffff', '#5bc0f8'] },
    { slug: 'azul-y-oro', nombre: 'Boca', escudo: 'img/inicio/azul-y-oro.webp', franjas: ['#003399', '#f5c400', '#003399'] },
    { slug: 'banda-roja', nombre: 'River', escudo: 'img/inicio/banda-roja.webp', franjas: ['#ffffff', '#e1001a', '#ffffff'] },
    { slug: 'el-ciclon', nombre: 'San Lorenzo', escudo: 'img/inicio/el-ciclon.webp', franjas: ['#1f4fc4', '#c4142f'] },
    { slug: 'el-rojo', nombre: 'Independiente', escudo: 'img/inicio/el-rojo.webp', franjas: ['#c8102e'] },
    { slug: 'seleccion', nombre: 'Selección', escudo: 'img/inicio/seleccion.webp', franjas: ['#75aadb', '#ffffff', '#75aadb'] },
    { slug: 'el-canalla', nombre: 'Central', escudo: 'img/inicio/el-canalla.webp', franjas: ['#003d7d', '#ffd100'] },
    // Desde el 20/12/2026, con las transferencias de MapaFut (el Merengue y el Culé).
    { slug: 'el-merengue', nombre: 'Real Madrid', escudo: 'img/inicio/el-merengue.webp', franjas: ['#ffffff', '#febe10', '#ffffff'] },
    { slug: 'el-cule', nombre: 'Barcelona', escudo: 'img/inicio/el-cule.webp', franjas: ['#a50044', '#004d98'] }
];

// Los juegos de un club, con lo que hace falta para mostrarlos. Un club tiene un juego si hay datos para él.
const JUEGOS = [
    {
        id: 'svsq',
        titulo: '¿Se va o se queda?',
        desc: 'Elegís jugadores del plantel y el hincha decide, uno por uno, quién sigue y quién se va.',
        etiquetas: [['SE QUEDA', 'var(--queda)'], ['SE VA', 'var(--va)']],
        hay: (s) => Boolean(PLANTELES[s]?.jugadores?.length),
        dato: (s) => `${PLANTELES[s].jugadores.length} jugadores`,
        href: (s) => `#/svsq/${s}`
    },
    {
        id: 'carrera',
        titulo: '¿De quién es esta carrera?',
        desc: 'Los escudos de la carrera de un jugador, en orden. El hincha tiene que adivinar quién es.',
        etiquetas: [['ACERTÓ', 'var(--queda)'], ['NO SUPO', 'var(--va)']],
        hay: (s) => Boolean(CARRERAS[s]?.jugadores?.length),
        dato: (s) => `${CARRERAS[s].jugadores.length} carreras`,
        href: (s) => `#/carrera/${s}`
    },
    {
        id: 'transferencias',
        titulo: 'Adivinar la transferencia',
        desc: 'Las ventas y las compras más caras del club: de dónde salió, adónde fue y cuánto se pagó. El hincha dice quién es.',
        etiquetas: [['VENTAS', 'var(--queda)'], ['COMPRAS', 'var(--queda)']],
        hay: (s) => Boolean(TRANSFERENCIAS[s]),
        dato: (s) => `${TRANSFERENCIAS[s].ventas.pases.length + TRANSFERENCIAS[s].compras.pases.length} pases`,
        href: (s) => `#/transferencias/${s}`
    },
    {
        id: 'top',
        titulo: 'El top',
        desc: 'El hincha nombra a los que están en la lista, contra reloj.',
        etiquetas: [['5', 'var(--queda)'], ['7', 'var(--queda)'], ['10', 'var(--queda)']],
        hay: (s) => Boolean(LISTAS[s]?.listas?.length),
        dato: (s) => (LISTAS[s].listas.length === 1 ? LISTAS[s].listas[0].titulo : `${LISTAS[s].listas.length} listas`),
        href: (s) => `#/top/${s}`
    }
];

const juegosDe = (slug) => JUEGOS.filter((j) => j.hay(slug));
const franjasDe = (c) => c.franjas.map((f) => `<span style="background:${f}"></span>`).join('');

// El escudo en su círculo.
const escudo = (c, clase) => `<span class="${clase}"><img src="${c.escudo}" alt=""></span>`;

// En la página del club, cada juego con su portada armada con los datos de ese club (img/portadas/<juego>-<club>.webp).
const tarjetaJuego = (j, slug) => `<a class="juego-tarjeta con-portada" href="${j.href(slug)}">
  ${portada(`${j.id}-${slug}`)}
  <span class="juego-cabeza"><h2>${esc(j.titulo)}</h2><span class="juego-ir">${seguir}</span></span>
  <span class="juego-pie"><span class="etiquetas">${j.etiquetas.map(([t, c]) => `<span style="background:${c}">${esc(t)}</span>`).join('')}</span></span>
</a>`;

export function htmlInicio() {
    const clubes = CLUBES.filter((c) => juegosDe(c.slug).length).map((c) => {
        const n = juegosDe(c.slug).length;
        return `<a class="inicio-club" href="#/club/${c.slug}">
  ${escudo(c, 'inicio-escudo')}
  <span class="inicio-club-datos"><strong>${esc(c.nombre)}</strong><small>${n} ${n === 1 ? 'juego' : 'juegos'}</small></span>
  <span class="inicio-franja">${franjasDe(c)}</span>
</a>`;
    }).join('');
    return `
<section class="pagina inicio">
  <div class="arriba"><p class="marca">PF CANCHA</p></div>
  <p class="paso">PUNTO FÚTBOL · EN LA CANCHA</p>
  <h1 class="titulo">¿A qué jugamos?</h1>
  <p class="bajada">Elegí el club y después el juego. Los juegos de MapaFut, listos para grabar con un hincha.</p>
  <div class="recordar-respaldo" id="recordar-respaldo" hidden></div>
  <div class="inicio-puertas">
  <a class="inicio-editar" href="#/editar"><span class="inicio-editar-icono">${pelicula}</span><span class="inicio-editar-texto"><b>Editar un video</b><small>¿Ya lo grabaste? Elegís el formato, cargás el video y marcás todo mirándolo.</small></span>${seguir}</a>
  <a class="inicio-editar" href="#/taller"><span class="inicio-editar-icono">${grafica}</span><span class="inicio-editar-texto"><b>Taller de gráficas</b><small>Subís la foto del jugador, la acomodás en el círculo con la bandera y sale el PNG como el de Canva.</small></span>${seguir}</a>
  </div>
  <div class="inicio-cuerpo"><div class="inicio-bloque bloque-clubes">
  <h2 class="rotulo">Clubes</h2>
  <div class="inicio-clubes">${clubes}</div>
  </div><div class="inicio-bloque bloque-argentino">
  <h2 class="rotulo">Fútbol argentino</h2>
  <div class="juegos">
    <a class="juego-tarjeta con-portada" href="#/campeones">
      ${portada('campeones')}
      <span class="juego-cabeza"><h2>Los últimos 7 campeones</h2><span class="juego-ir">${seguir}</span></span>
      <span class="juego-pie"><span class="etiquetas"><span style="background:#75aadb">CON EL CELULAR ACOSTADO</span></span></span>
    </a>
  </div>
  </div><div class="inicio-bloque bloque-formatos">
  <h2 class="rotulo">Formatos de Punto Fútbol</h2>
  <div class="juegos juegos-formatos">
    <a class="juego-tarjeta con-portada" href="#/categorias/clubes">
      ${portada('grande-mediano-chico')}
      <span class="juego-cabeza"><h2>Grande, Mediano, Chico</h2><span class="juego-ir">${seguir}</span></span>
      <span class="juego-pie"><span class="etiquetas"><span style="background:#DA291C">GRANDE</span><span style="background:#C9B800">MEDIANO</span><span style="background:#007A33">CHICO</span></span></span>
    </a>
    <a class="juego-tarjeta con-portada" href="#/categorias/jugadores">
      ${portada('leyenda-idolo-crack')}
      <span class="juego-cabeza"><h2>Leyenda, Ídolo, Crack</h2><span class="juego-ir">${seguir}</span></span>
      <span class="juego-pie"><span class="etiquetas"><span style="background:#1C3FAA">LEYENDA</span><span style="background:#5A6B7D">ÍDOLO</span><span style="background:#1C3FAA">CRACK</span></span></span>
    </a>
    ${tarjetaFormato('grilla', '#/grilla', 'grilla')}
    ${tarjetaFormato('grilla-pais', '#/grilla/pais', 'grilla-pais')}
    ${tarjetaFormato('grilla-equipo', '#/grilla/equipo', 'grilla-equipo')}
    <a class="juego-tarjeta con-portada" href="#/escala">
      ${portada('mas-grande-o-mas-chico')}
      <span class="juego-cabeza"><h2>Más grande o más chico</h2><span class="juego-ir">${seguir}</span></span>
      <span class="juego-pie"><span class="etiquetas"><span style="background:#007A33">MÁS CHICO</span><span style="background:#F4E400;color:#0a0f0c">IGUAL</span><span style="background:#007A33">MÁS GRANDE</span></span></span>
    </a>
    ${tarjetaFormato('escala-mejor', '#/escala/mejor', 'mejor-o-peor')}
    <a class="juego-tarjeta con-portada" href="#/falta">
      ${portada('que-equipo-falta')}
      <span class="juego-cabeza"><h2>¿Qué equipo falta?</h2><span class="juego-ir">${seguir}</span></span>
      <span class="juego-pie"><span class="etiquetas"><span style="background:var(--queda)">ACERTÓ</span><span style="background:var(--va)">NO SUPO</span></span></span>
    </a>
    <a class="juego-tarjeta con-portada" href="#/quien">
      ${portada('quien')}
      <span class="juego-cabeza"><h2>¿Quién es? Por su carrera</h2><span class="juego-ir">${seguir}</span></span>
      <span class="juego-pie"><span class="etiquetas"><span style="background:var(--queda)">ACERTÓ</span><span style="background:var(--va)">NO SUPO</span></span></span>
    </a>
    <a class="juego-tarjeta con-portada" href="#/pase">
      ${portada('pase')}
      <span class="juego-cabeza"><h2>Adivinar la transferencia</h2><span class="juego-ir">${seguir}</span></span>
      <span class="juego-pie"><span class="etiquetas"><span style="background:var(--queda)">ACERTÓ</span><span style="background:var(--va)">NO SUPO</span></span></span>
    </a>
    <a class="juego-tarjeta con-portada" href="#/formacion">
      ${portada('formacion')}
      <span class="juego-cabeza"><h2>Adivina la formación</h2><span class="juego-ir">${seguir}</span></span>
      <span class="juego-pie"><span class="etiquetas"><span style="background:var(--queda)">LO DIJO</span><span style="background:#5A6075">NO LO DIJO</span></span></span>
    </a>
    <a class="juego-tarjeta con-portada" href="#/panyqueso">
      ${portada('panyqueso')}
      <span class="juego-cabeza"><h2>Pan y queso</h2><span class="juego-ir">${seguir}</span></span>
      <span class="juego-pie"><span class="etiquetas"><span style="background:#6CB4EE;color:#0a0f0c">EQUIPO 1</span><span style="background:#E63946">EQUIPO 2</span></span></span>
    </a>
    <a class="juego-tarjeta con-portada" href="#/ideal">
      ${portada('ideal')}
      <span class="juego-cabeza"><h2>11 ideal</h2><span class="juego-ir">${seguir}</span></span>
      <span class="juego-pie"><span class="etiquetas"><span style="background:var(--queda)">LO DIJO</span></span></span>
    </a>
    <a class="juego-tarjeta con-portada" href="#/duelos">
      ${portada('duelos')}
      <span class="juego-cabeza"><h2>Mano a mano</h2><span class="juego-ir">${seguir}</span></span>
      <span class="juego-pie"><span class="etiquetas"><span style="background:#6CB4EE;color:#0a0f0c">IZQUIERDA</span><span style="background:#FFB020;color:#0a0f0c">DERECHA</span></span></span>
    </a>
    <a class="juego-tarjeta con-portada" href="#/calificar">
      ${portada('calificar')}
      <span class="juego-cabeza"><h2>Calificá del 1 al 10</h2><span class="juego-ir">${seguir}</span></span>
      <span class="juego-pie"><span class="etiquetas"><span style="background:#FF6B77;color:#0a0f0c">1 A 3</span><span style="background:#FFD23F;color:#0a0f0c">4 A 6</span><span style="background:#19E065;color:#0a0f0c">7 A 10</span></span></span>
    </a>
    <a class="juego-tarjeta con-portada" href="#/censo">
      ${portada('censo')}
      <span class="juego-cabeza"><h2>Censo de hinchas</h2><span class="juego-ir">${seguir}</span></span>
      <span class="juego-pie"><span class="etiquetas"><span style="background:#E8112D;color:#fff">PARA EDITAR</span></span></span>
    </a>
    <a class="juego-tarjeta con-portada" href="#/versus">
      ${portada('versus')}
      <span class="juego-cabeza"><h2>Versus</h2><span class="juego-ir">${seguir}</span></span>
      <span class="juego-pie"><span class="etiquetas"><span style="background:#E8112D;color:#fff">PARA EDITAR</span></span></span>
    </a>
    <a class="juego-tarjeta con-portada" href="#/juntos">
      ${portada('juntos')}
      <span class="juego-cabeza"><h2>¿Dónde jugaron juntos?</h2><span class="juego-ir">${seguir}</span></span>
      <span class="juego-pie"><span class="etiquetas"><span style="background:var(--queda)">ACERTÓ</span><span style="background:var(--va)">NO SUPO</span></span></span>
    </a>
    <a class="juego-tarjeta con-portada" href="#/piramide">
      ${portada('piramide')}
      <span class="juego-cabeza"><h2>Pirámide</h2><span class="juego-ir">${seguir}</span></span>
      <span class="juego-pie"><span class="etiquetas"><span style="background:#19E065;color:#0a0f0c">SÍ</span><span style="background:#FF4757">NO</span></span></span>
    </a>
  </div>
  </div><div class="inicio-bloque bloque-edicion">
  <h2 class="rotulo">Para la edición</h2>
  <a class="enlace-pistas" href="#/rondas"><span><b>Rondas guardadas</b><small>Marcá cada respuesta y armá el video limpio</small></span>${seguir}</a>
  <a class="enlace-pistas" href="#/efectos"><span><b>Pistas de efectos</b><small>Los sonidos de cada hincha, para la edición</small></span>${seguir}</a>
  <a class="enlace-pistas" href="#/respaldo"><span><b>Respaldo</b><small>Todo PF Cancha en un archivo, para iCloud Drive</small></span>${seguir}</a>
  <a class="enlace-pistas" href="#/papelera"><span><b>Papelera</b><small>Lo que borraste, por 30 días: lo podés recuperar</small></span>${seguir}</a>
  </div></div>
  <p class="nota" id="sin-senal"></p>
</section>`;
}

// ---------- Editar un video ----------
// Los formatos, para un video que ya está grabado (cuando no se puede marcar en la cancha: por ejemplo, si no se sabe a
// quién va a nombrar el hincha). Cada uno lleva a su paso 1 en modo edición (#/editar/<formato>): se arma la lista y
// se carga el video, sin la cancha. La grilla va por estilo: «grilla» (¿te hubiese gustado…?), «grilla-pais» y
// «grilla-equipo» (el mejor, por país o por equipo; ESTILOS_GRILLA, en js/categorias.js).
export const FORMATOS_EDITAR = [
    {
        id: 'clubes',
        titulo: 'Grande, Mediano, Chico',
        desc: 'Elegís los escudos en el orden en que los preguntó y marcás con 1, 2 y 3 mirando el video.',
        etiquetas: [['GRANDE', '#DA291C'], ['MEDIANO', '#C9B800'], ['CHICO', '#007A33']],
        dato: 'Clubes y selecciones'
    },
    {
        id: 'jugadores',
        titulo: 'Leyenda, Ídolo, Crack',
        desc: 'Con tus PNG de jugadores (o solo los nombres, y las fotos después): marcás con 1, 2 y 3 mirando el video.',
        etiquetas: [['LEYENDA', '#1C3FAA'], ['ÍDOLO', '#5A6B7D'], ['CRACK', '#1C3FAA']],
        dato: 'Jugadores'
    },
    {
        id: 'grilla',
        titulo: 'Grilla: ¿te hubiese gustado?',
        desc: '«¿Te hubiese gustado que juegue en…?» y parecidos: cada gráfica crece cuando la nombran y cambia con el SÍ o se lleva la X con el NO.',
        etiquetas: [['SÍ', '#19e065', '#0a0f0c'], ['NO', '#ff4757']],
        dato: 'Gráficas en grilla'
    },
    {
        id: 'grilla-pais',
        titulo: 'Grilla: el mejor, por país',
        desc: '«El mejor con el que compartiste cancha, por país», como el de Saviola: banderas en grilla y, cuando nombra al jugador, la bandera pasa a su cara. Si nombra a dos, quedan los dos.',
        etiquetas: [['RESPONDIÓ', '#19e065', '#0a0f0c'], ['NO SABE', '#8a96a0']],
        dato: 'Banderas y jugadores'
    },
    {
        id: 'grilla-equipo',
        titulo: 'Grilla: el mejor, por equipo',
        desc: 'Lo mismo, pero por equipo: escudos en grilla y, cuando nombra al jugador, el escudo pasa a su cara. Si nombra a dos, quedan los dos.',
        etiquetas: [['RESPONDIÓ', '#19e065', '#0a0f0c'], ['NO SABE', '#8a96a0']],
        dato: 'Escudos y jugadores'
    },
    {
        id: 'escala',
        titulo: 'Más grande o más chico',
        desc: 'El escudo del hincha en una barra y cada rival que se mete de un lado o del otro, según lo que dice.',
        etiquetas: [['MÁS CHICO', '#007A33'], ['IGUAL', '#F4E400', '#0a0f0c'], ['MÁS GRANDE', '#007A33']],
        dato: 'Clubes y selecciones'
    },
    {
        id: 'escala-mejor',
        titulo: 'Mejor o peor',
        desc: '«¿Independiente 2002 es mejor o peor que…?»: como Más grande o más chico, con tus gráficas. La del círculo en la barra y cada rival que se mete del lado de MEJOR o de PEOR.',
        etiquetas: [['PEOR', '#C8102E'], ['IGUAL', '#FFFFFF', '#0a0f0c'], ['MEJOR', '#C8102E']],
        dato: 'Tus gráficas'
    },
    {
        id: 'piramide',
        titulo: 'Pirámide',
        desc: '«¿Neymar entra en el top 100, 75, 50… de la historia de Brasil?»: un escalón por número, verde con cada SÍ y rojo con el NO. El jugador sube al costado y, al final, arriba aparecen los de la punta.',
        etiquetas: [['SÍ', '#19E065', '#0a0f0c'], ['NO', '#FF4757']],
        dato: 'Tus gráficas'
    },
    {
        // Este no pasa por el paso 1 compartido: se elige la edición y ahí «Cargar video» (js/falta.js).
        id: 'falta',
        href: '#/falta',
        titulo: '¿Qué equipo falta?',
        desc: 'Elegís la edición y tocás «Cargar video»: mirándolo, marcás cuándo aparece cada carrera y si acertó o no sabe.',
        etiquetas: [['ACERTÓ', '#19e065', '#0a0f0c'], ['NO SABE', '#0b0b0b']],
        dato: 'Tus ediciones'
    },
    {
        // Como falta: se elige la edición y ahí «Cargar video» (js/falta.js, con el motor de «¿Quién es?»).
        id: 'quien',
        href: '#/quien',
        titulo: '¿Quién es? Por su carrera',
        desc: 'Elegís la edición y tocás «Cargar video»: mirándolo, marcás cuándo aparece cada carrera y si acertó o no sabe.',
        etiquetas: [['ACERTÓ', '#19e065', '#0a0f0c'], ['NO SABE', '#0b0b0b']],
        dato: 'Tus ediciones'
    },
    {
        id: 'pase',
        href: '#/pase',
        titulo: 'Adivinar la transferencia',
        desc: 'Elegís la edición y tocás «Cargar video»: mirándolo, marcás cuándo aparece cada pase y si acertó o no sabe.',
        etiquetas: [['ACERTÓ', '#19e065', '#0a0f0c'], ['NO SABE', '#0b0b0b']],
        dato: 'Tus ediciones'
    },
    {
        id: 'juntos',
        href: '#/juntos',
        titulo: '¿Dónde jugaron juntos?',
        desc: 'Elegís la edición y tocás «Cargar video»: mirándolo, marcás cuándo aparece cada pareja y si acertó o no sabe.',
        etiquetas: [['ACERTÓ', '#19e065', '#0a0f0c'], ['NO SABE', '#0b0b0b']],
        dato: 'Tus ediciones'
    },
    {
        // Igual que falta: se elige el club, se arma la tanda y ahí «Cargar video» (js/carrera.js).
        id: 'carrera',
        href: '#/carrera',
        titulo: '¿De quién es esta carrera?',
        desc: 'Elegís el club, armás la tanda y tocás «Cargar video»: mirándolo, marcás cuándo aparece cada carrera y si el hincha acertó o no supo.',
        etiquetas: [['ACERTÓ', '#19e065', '#0a0f0c'], ['NO SUPO', '#0b0b0b']],
        dato: 'Las carreras'
    },
    {
        // Igual: se elige el club y los jugadores, y ahí «Cargar video» (js/app.js).
        id: 'svsq',
        href: '#/svsq',
        titulo: '¿Se va o se queda?',
        desc: 'Elegís el club y los jugadores, y tocás «Cargar video»: mirándolo, marcás si el hincha dijo que cada uno se queda o se va.',
        etiquetas: [['SE QUEDA', '#19e065', '#0a0f0c'], ['SE VA', '#ff4757']],
        dato: 'Los planteles'
    },
    {
        // Igual: desde su pantalla, «Cargar video» (js/campeones.js).
        id: 'campeones',
        href: '#/campeones',
        titulo: 'Los últimos 7 campeones',
        desc: 'Tocás «Cargar video»: mirándolo, cada vez que el hincha nombra a un campeón tocás ese casillero, en el orden en que los dice.',
        etiquetas: [['7 CASILLEROS', '#0b0b0b']],
        dato: 'Los campeones'
    },
    {
        // Igual: se elige el club y, en cada lista, «Cargar video» (js/top.js).
        id: 'top',
        href: '#/top',
        titulo: 'El top',
        desc: 'Elegís el club y, en la lista, tocás «Cargar video»: mirándolo, cada vez que el hincha nombra a uno del top tocás su botón.',
        etiquetas: [['TOP 10', '#0b0b0b']],
        dato: 'Las listas'
    }
];

// La tarjeta de un formato (los de «Editar un video»), para el inicio: cada formato tiene la suya.
// La portada de un juego en el menú (PF, 21/12/2026: «estando en el menú no se ve bien cuál es cuál» y «hay mucho
// texto»): una miniatura del juego, de img/portadas/ (las arma scripts/armar-portadas.mjs con el dibujo de cada juego).
const portada = (nombre) => `<img class="juego-portada" src="img/portadas/${nombre}.webp" alt="" width="720" height="360" loading="lazy" decoding="async">`;
// Las tarjetas del menú: la portada, el título y las etiquetas, sin la descripción.
function tarjetaFormato(id, href, nombrePortada) {
    const f = FORMATOS_EDITAR.find((x) => x.id === id);
    return `<a class="juego-tarjeta con-portada" href="${href}">
      ${portada(nombrePortada)}
      <span class="juego-cabeza"><h2>${esc(f.titulo)}</h2><span class="juego-ir">${seguir}</span></span>
      <span class="juego-pie"><span class="etiquetas">${f.etiquetas.map(([t, fondo, letra]) => `<span style="background:${fondo}${letra ? `;color:${letra}` : ''}">${esc(t)}</span>`).join('')}</span></span>
    </a>`;
}

export function pantallaEditar(app) {
    app.onclick = null;
    const tarjetas = FORMATOS_EDITAR.map((f) => `<a class="juego-tarjeta" href="${f.href ?? `#/editar/${f.id}`}">
  <span class="juego-cabeza"><h2>${esc(f.titulo)}</h2><span class="juego-ir">${seguir}</span></span>
  <p>${esc(f.desc)}</p>
  <span class="juego-pie"><span class="etiquetas">${f.etiquetas.map(([t, fondo, letra]) => `<span style="background:${fondo}${letra ? `;color:${letra}` : ''}">${esc(t)}</span>`).join('')}</span><small>${esc(f.dato)}</small></span>
</a>`).join('');
    app.innerHTML = `
<section class="pagina inicio editar">
  <div class="arriba"><a class="volver" href="#/">${flecha} Inicio</a><p class="marca">PF CANCHA</p></div>
  <p class="paso">PUNTO FÚTBOL · EDICIÓN</p>
  <h1 class="titulo">Editar un video</h1>
  <p class="bajada">Para un video que ya grabaste. Elegí el formato, armá la lista en el orden en que pregunta y cargá el video: las respuestas se marcan mirándolo, con el teclado. Las gráficas que todavía no tengas se ponen después, en Rondas.</p>
  <div class="juegos juegos-formatos juegos-editar">${tarjetas}</div>
  <a class="enlace-pistas" href="#/rondas"><span><b>Rondas guardadas</b><small>Las que ya marcaste: ajustá cada respuesta y armá el video limpio</small></span>${seguir}</a>
</section>`;
}

// Los juegos de un club. Si el club no existe, vuelve al inicio.
export function pantallaClub(app, slug) {
    const c = CLUBES.find((x) => x.slug === slug);
    const juegos = c ? juegosDe(slug) : [];
    if (!juegos.length) return (location.hash = '#/');
    const corto = estiloDe(slug, PLANTELES[slug] ?? { nombre: c.nombre.toUpperCase(), colores: { franjas: c.franjas } }).corto ?? c.nombre;
    app.onclick = null;
    app.innerHTML = `
<section class="pagina">
  <div class="arriba"><a class="volver" href="#/">${flecha} Clubes</a><p class="marca">PF CANCHA</p></div>
  <div class="club-cabeza">
    ${escudo(c, 'club-escudo')}
    <div><p class="paso">${juegos.length} ${juegos.length === 1 ? 'JUEGO' : 'JUEGOS'}</p><h1 class="titulo">${esc(c.nombre)}</h1></div>
  </div>
  <span class="club-franja">${franjasDe(c)}</span>
  <p class="bajada">Elegí qué jugar con el hincha de ${esc(corto === 'SELECCIÓN' ? 'la Selección' : c.nombre)}.</p>
  <div class="juegos juegos-club">${juegos.map((j) => tarjetaJuego(j, slug)).join('')}</div>
</section>`;
}
