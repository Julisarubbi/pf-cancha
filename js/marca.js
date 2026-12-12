// La pantalla marca del arranque de la pista de efectos. La usan todos los juegos que arman pista.

import { marcarInicio } from './sonidos.js';

// ---------- La pantalla marca ----------
// Blanca, con ▶ EFECTOS, una décima de segundo: queda en la grabación de pantalla y en la edición marca dónde
// empieza la pista de efectos. El segundo 0 de la pista es el cuadro en que se dibuja.
const MARCA_MS = 120;
export function mostrarMarca() {
    document.querySelector('.marca-inicio')?.remove();
    const marca = document.createElement('div');
    marca.className = 'marca-inicio';
    marca.setAttribute('aria-hidden', 'true');
    marca.innerHTML = '<span class="marca-circulo"><svg width="64" height="64" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="#fff"/></svg></span><span class="marca-texto">EFECTOS</span>';
    document.body.append(marca);
    requestAnimationFrame((t) => {
        marcarInicio(t);
        setTimeout(() => marca.remove(), MARCA_MS);
    });
}
