// Preguntar antes de irse de una pantalla que está haciendo algo que no se puede dejar a medias (PF, 31/12/2026: que no se
// pierda el armado del video por tocar «volver» sin querer).
//
// El navegador no deja frenar un «volver»: cuando la app se entera, la dirección ya cambió. Entonces se vuelve a poner la
// dirección de la pantalla cuidada (sin dibujarla de nuevo: sigue ahí, trabajando) y se pregunta. Si la respuesta es que
// sí, se va a donde iba. Lo usa js/app.js al comienzo de cada cambio de pantalla (`frenaSalida`).
//   const soltar = cuidarSalida(preguntar)   preguntar(): una promesa con true (irse) o false (quedarse). soltar() la saca.
let guardia = null, volviendo = false;
export function cuidarSalida(preguntar) {
    const mia = (guardia = { hash: location.hash, preguntar, preguntando: false });
    return () => {
        if (guardia === mia) guardia = null;
    };
}
// true: este cambio de pantalla no se hace (o es la vuelta a la pantalla cuidada, que ya está dibujada).
export function frenaSalida() {
    if (volviendo) {
        volviendo = false;
        return true;
    }
    if (!guardia || location.hash === guardia.hash) return false;
    const mia = guardia, destino = location.hash;
    volviendo = true;
    location.hash = mia.hash;
    if (mia.preguntando) return true; // ya hay una pregunta abierta
    mia.preguntando = true;
    Promise.resolve().then(() => mia.preguntar()).catch(() => false).then((irse) => {
        mia.preguntando = false;
        if (!irse || guardia !== mia) return;
        guardia = null;
        location.hash = destino;
    });
    return true;
}
