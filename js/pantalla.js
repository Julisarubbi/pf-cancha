// El celular acostado en una pantalla que se usa parada: el iPhone no deja que una página trabe la rotación, así que
// la página gira su contenido al revés y todo queda como con el celular parado (como si no hubiera girado).
// app.js marca en <body> si la pantalla se usa acostada (data-orientacion) y llama a acomodarGiro en cada cambio.
// En css/app.css, body[data-giro] gira #app. Las pantallas que se acomodan al tamaño de la pantalla usan medidas().

const celularAcostado = matchMedia('(orientation: landscape) and (max-height: 500px) and (pointer: coarse)');

export function acomodarGiro() {
    const raiz = document.documentElement;
    raiz.style.setProperty('--ancho-real', `${innerWidth}px`);
    raiz.style.setProperty('--alto-real', `${innerHeight}px`);
    let giro = '';
    if (celularAcostado.matches && document.body.dataset.orientacion === 'parado') {
        // 90: acostado hacia la izquierda (la parte de arriba del celular quedó a la izquierda).
        const angulo = typeof window.orientation === 'number' ? window.orientation : (screen.orientation?.angle ?? 90);
        giro = angulo === 90 ? 'izq' : 'der';
    }
    if (document.body.dataset.giro !== giro) document.body.dataset.giro = giro;
}

// El ancho y el alto que ve la pantalla: con el contenido girado, los de parado.
export function medidas() {
    if (document.body.dataset.giro) return { ancho: innerHeight, alto: innerWidth };
    return { ancho: innerWidth, alto: Math.min(innerHeight, visualViewport?.height ?? innerHeight) };
}

addEventListener('resize', acomodarGiro);
addEventListener('orientationchange', () => setTimeout(acomodarGiro, 50));
celularAcostado.addEventListener?.('change', acomodarGiro);

// Los rótulos de las columnas de los costados del juego acostado (el nombre corto de la edición o del club, «EFECTOS»):
// nunca pasan el ancho de su columna, que se metería en la gráfica (PF, 19/12/2026: «COLOMBIANOS» se salía). Se achica
// la letra hasta 7 px y, si una palabra igual no entra, se corta en dos renglones.
export function encajarRotulos(raiz = document) {
    for (const r of raiz.querySelectorAll('.costado .club-corto')) {
        r.style.fontSize = '';
        r.style.letterSpacing = '';
        r.style.overflowWrap = '';
        let tam = parseFloat(getComputedStyle(r).fontSize) || 10;
        const sePasa = () => r.scrollWidth > r.clientWidth + 0.5; // en px del lienzo, sin la escala de la pantalla
        if (sePasa()) r.style.letterSpacing = '0.3px';
        while (sePasa() && tam > 7) {
            tam -= 0.5;
            r.style.fontSize = `${tam}px`;
        }
        if (sePasa()) r.style.overflowWrap = 'anywhere';
    }
}

// La batería en la cancha (PF, 23/12/2026: «para que ande más fluido, gaste menos batería»): en Calificá, el Mano a mano, el pan y
// queso y el 11 ideal, el lienzo (1920 × 1080) se dibujaba 60 veces por segundo todo el tiempo, también mientras el hincha piensa.
// Devuelve una función que dice si hay que dibujar ahora: siempre mientras algo se mueve (al arrancar, `alArrancar` segundos; después
// de cada cosa que se toca, 5: lo que más tarda en acomodarse son 3,4) y, quieto, 2 veces por segundo, por las dudas.
export function soloSiSeMueve(alArrancar) {
    let va = null, hasta = alArrancar, ultimo = -Infinity;
    return (t, r) => {
        const ahora = JSON.stringify([r.aciertos, r.fin, r.zoom]);
        if (ahora !== va) {
            if (va !== null) hasta = Math.max(hasta, t + 5, ...[...r.aciertos.map((a) => a.momento), r.fin, r.zoom].filter(Number.isFinite).map((m) => m + 5));
            va = ahora;
        }
        if (t > hasta && t - ultimo < 0.5) return false;
        ultimo = t;
        return true;
    };
}
