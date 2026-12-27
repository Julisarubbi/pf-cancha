// Una lista de ediciones que todavía está vacía muestra cómo queda el juego en el video (PF, 27/12/2026: las pantallas que
// arrancaban con un texto y un botón): la portada del juego, la misma del inicio (img/portadas/), y lo que falta hacer.
// `portada` y `texto` los escribe cada pantalla: no vienen de nada que escriba el usuario.
export const htmlSinEdiciones = (portada, texto = 'Todavía no armaste ninguna edición.') => `<div class="sin-ediciones">
  <img src="img/portadas/${portada}.webp" alt="" width="720" height="360" decoding="async">
  <p><b>Así queda en el video.</b> ${texto}</p>
</div>`;
