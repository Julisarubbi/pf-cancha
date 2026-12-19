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
