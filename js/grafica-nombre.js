// Las gráficas de «Mejor o peor» como las del Mano a mano (PF, 23/12/2026: «necesitaría hacer gráficas similares a esas…
// Independiente 2002, mejor o peor que Racing 2001, Boca 2000… y necesito ponerle abajo el nombre»): el círculo con su aro y,
// abajo, el nombre en su placa. Acá, cómo se dibujan; se arman en js/armar-grafica.js y van al video en js/escala-video.js.
//
// La gráfica se guarda sin la placa (`foto`: el círculo con su aro, transparente afuera) y aparte van `nombre` y `placa`
// ({ fondo, letra, sombra }). Así el nombre se cambia cuando haga falta y, en la barra, donde queda chiquita, la placa va más
// grande en proporción: se lee. Una gráfica sin `placa` (un PNG de Canva, que ya trae su nombre) va tal cual.

import { pintarDibujoAro } from './dibujos-aro.js';
import { quietoAsi } from './nitidez.js';

export const ARO = 0.07; // el grueso del aro, en radios
const FUENTE = "Anton, Impact, 'Arial Narrow', sans-serif";
// En radios del círculo: la letra y lo más ancha que puede ser la placa. `marco`: cuánto más que el círculo mide la imagen,
// para que entre todo. `filo`: en la barra, una línea blanca alrededor: el rojo de River (o el del medio)
// sobre una barra roja se perdía. `baja`: la del medio va adentro de un círculo blanco apenas más grande (EN_EL_MEDIO) y su placa
// termina apenas antes de donde termina ese círculo.
export const EN_EL_MEDIO = 0.89;
const MODOS = {
    grande: { letra: 0.2, ancho: 2.12, marco: 1.14, radio: 460 }, // el rival de turno, como en el Mano a mano
    barra: { letra: 0.4, ancho: 2.4, marco: 1.26, radio: 200, filo: 0.045 }, // ya en la barra
    centro: { letra: 0.36, ancho: 2.5, marco: 1.42, radio: 250, filo: 0.04, baja: 0.03 } // la del medio
};
// La foto adentro de su aro. `foto`: un cuadrado con lo que va en el círculo (null: sin foto).
export function pintarCirculo(c, x, y, R, foto, aro) {
    const r = R * (1 - ARO);
    if (aro) pintarDibujoAro(c, aro, x, y, r - R * 0.004, R);
    c.save();
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = '#FFFFFF'; // atrás de un recorte sin fondo
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.imageSmoothingQuality = 'high';
    if (foto) c.drawImage(foto, x - r, y - r, 2 * r, 2 * r);
    else {
        c.fillStyle = '#C9CFCB';
        c.beginPath();
        c.arc(x, y - r * 0.2, r * 0.32, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.ellipse(x, y + r * 0.72, r * 0.62, r * 0.5, 0, Math.PI, 0);
        c.fill();
    }
    c.restore();
}
// La placa inclinada con el nombre, con su sombra de color. Termina justo donde termina el círculo, abajo (PF, 23/12/2026).
export function pintarPlaca(c, x, y, R, nombre, placa, modo = 'grande') {
    const texto = String(nombre ?? '').trim().toUpperCase(), M = MODOS[modo] ?? modo;
    if (!texto || !placa) return;
    c.save();
    let tam = R * M.letra;
    const poner = () => {
        c.font = `${tam}px ${FUENTE}`;
        if ('letterSpacing' in c) c.letterSpacing = `${tam * 0.05}px`;
        return c.measureText(texto).width;
    };
    // Un nombre largo se achica hasta entrar: así todos los círculos quedan del mismo tamaño.
    const costados = () => tam * 0.8, tope = R * M.ancho - R * 0.04;
    let w = poner();
    while (w + costados() > tope && tam > R * 0.08) {
        tam *= 0.98;
        w = poner();
    }
    w = Math.max(R * 1.15, w + costados());
    const h = tam * 1.3, d = Math.tan(Math.PI / 18) * (h / 2), s = Math.max(R * 0.022, tam * 0.1);
    const filo = R * (M.filo ?? 0);
    c.translate(x, y + R * (1 + (M.baja ?? 0)) + filo - Math.max(s, filo) - h / 2);
    const para = (corre, color, linea = 0) => {
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(-w / 2 + d + corre, -h / 2 + corre);
        c.lineTo(w / 2 + d + corre, -h / 2 + corre);
        c.lineTo(w / 2 - d + corre, h / 2 + corre);
        c.lineTo(-w / 2 - d + corre, h / 2 + corre);
        c.closePath();
        if (linea) {
            c.strokeStyle = '#FFFFFF';
            c.lineWidth = 2 * linea;
            c.lineJoin = 'round';
            c.stroke();
        }
        c.fill();
    };
    para(s, placa.sombra);
    if (filo) para(0, placa.fondo, filo);
    para(0, placa.fondo);
    c.fillStyle = placa.letra;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillText(texto, tam * 0.025, c.measureText('H').actualBoundingBoxAscent / 2);
    c.restore();
}

// Yendo de abajo a la barra: el círculo de radio R con un solo nombre, que crece de a poco hasta el tamaño que tiene allá (`q`, de
// 0 a 1). Con las dos imágenes encimadas el nombre se veía doble (PF, 23/12/2026).
export function pintarVolando(c, im, { nombre, placa }, x, y, R, q) {
    if (!im) return;
    const M = Object.fromEntries(['letra', 'ancho', 'filo'].map((k) => [k, (MODOS.grande[k] ?? 0) + ((MODOS.barra[k] ?? 0) - (MODOS.grande[k] ?? 0)) * q]));
    c.save();
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.arc(x, y, R * (1 + M.filo) - (q ? 0 : 1), 0, Math.PI * 2);
    c.fill();
    const k = (2 * R) / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
    c.imageSmoothingQuality = 'high';
    c.drawImage(im, x - w / 2, y - h / 2, w, h);
    pintarPlaca(c, x, y, R, nombre, placa, M);
    c.restore();
}

// La gráfica con su placa, lista para el video: { im, k } (k: cuánto más que el círculo mide la imagen). `im` null si la foto
// todavía no cargó. Se arma una vez por cada una; el que la dibuja la trata como a cualquier imagen. `justo`: lo que va a medir la
// imagen, en píxeles del video: se arma de ese tamaño, con las letras escritas a esa medida, y no hay que achicarla (PF, 23/12/2026: en
// la barra a los nombres les faltaban pedazos).
const armadas = new Map();
let cuantas = 0;
export function conSuNombre(im, { src, nombre, placa }, modo, justo = 0) {
    if (!im || !placa) return { im, k: 1 };
    const M = MODOS[modo], lado = justo ? 2 * Math.max(4, Math.round((justo * M.marco) / 2)) : Math.round(2 * M.radio * M.marco), radio = justo ? lado / 2 / M.marco : M.radio;
    const clave = `${modo}|${lado}|${nombre}|${placa.fondo}${placa.letra}${placa.sombra}`;
    let suyas = armadas.get(src);
    if (!suyas) {
        armadas.set(src, (suyas = new Map()));
        if (armadas.size > 60) armadas.delete(armadas.keys().next().value);
    }
    let cv = suyas.get(clave);
    if (!cv) {
        cv = quietoAsi(Object.assign(document.createElement('canvas'), { width: lado, height: lado, naturalWidth: lado, naturalHeight: lado, src: `armada-${++cuantas}` }));
        const c = cv.getContext('2d'), k = (2 * radio) / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
        c.imageSmoothingQuality = 'high';
        if (M.filo) {
            c.fillStyle = '#FFFFFF';
            c.beginPath();
            c.arc(lado / 2, lado / 2, radio * (1 + M.filo), 0, Math.PI * 2);
            c.fill();
        }
        c.drawImage(im, (lado - w) / 2, (lado - h) / 2, w, h);
        pintarPlaca(c, lado / 2, lado / 2, radio, nombre, placa, modo);
        if (suyas.size > 24) suyas.clear(); // se está escribiendo el nombre
        suyas.set(clave, cv);
    }
    return { im: cv, k: M.marco };
}
