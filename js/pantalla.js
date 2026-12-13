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
