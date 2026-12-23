// A cuántos cuadros por segundo está el video de la ronda, y a qué ritmo va entonces la gráfica (PF, 23/12/2026: «si el video está
// grabado a 30 FPS, que tenga una configuración a 30 FPS; si está grabado a 60, a 60… con lo que tiene que ver con las apariciones de
// las gráficas»). Los tiempos de los formatos están pensados en cuadros (20 para moverse, 10 quieto…) y se cuentan como en CapCut, en
// cuadros del video: a 60 cada gráfica de la presentación dura medio segundo y a 30, uno entero.
//
// Lo dice `r.cuadros` (30 o 60). Se pone solo al cargar el video de la cámara y se cambia a mano en la ronda y al cortar. Una ronda
// de antes no lo tiene y va como siempre, a 60. Lo usan los formatos con esos tiempos (`cuadros: true` en js/juegos-ronda.js): Grande,
// Mediano, Chico; Más grande o más chico y Mejor o peor; la grilla; Calificá; y ¿Se va o se queda?
export const cuadrosDe = (cps) => (Number(cps) > 45 ? 60 : 30);
export const cuadrosDeRonda = (r) => (Number(r?.cuadros) === 30 ? 30 : 60);
export const ritmoDe = (r) => 60 / cuadrosDeRonda(r); // 1 o 2: cuánto más larga es cada cosa que a 60

// Algo que a 60 cuadros dura `dura` y tiene `hay` segundos: a su ritmo si entra, y si no, lo justo (nunca más rápido que a 60).
export const ritmoQueEntra = (ritmo, dura, hay) => (ritmo === 1 || !(dura > 0) ? 1 : Math.max(1, Math.min(ritmo, hay / dura)));

// Los cuadros por segundo del archivo, leídos de su índice (js/camara.js), o null si no se puede.
export async function cuadrosDelArchivo(archivo) {
    try {
        const { abrirCamara } = await import('./camara.js');
        const cps = (await abrirCamara(archivo))?.video?.cps;
        return cps > 0 ? cuadrosDe(cps) : null;
    } catch {
        return null;
    }
}
