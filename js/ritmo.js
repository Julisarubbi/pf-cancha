// El ritmo con que entra lo nuevo (PF, 22/12/2026: «va a depender mucho de cuánto tiempo tengamos»). Nació en «Adivinar
// la transferencia» y PF lo pidió también para «¿Quién es?», «¿Qué equipo falta?» y «¿De quién es esta carrera?». Acá
// están solo las cuentas: cada juego dice en su dibujo qué entra y en qué orden.
//
// La velocidad sale del tiempo que hay hasta la respuesta: `k` son esos segundos, entre 0,3 y 2. Todo se mide con 1
// segundo y se multiplica por k: con 2 o más va tranquilo; con medio, el doble de rápido. Si todavía no contestó (en la
// cancha, o en Cargar video antes de marcarlo), cuenta lo que falta para el que sigue; si no hay, como si fuera 1.

const RITMO = { min: 0.3, max: 2 };
export function ritmoDe(r, i, pasos) {
    const hay = (r.aciertos?.find((a) => a.k === i)?.momento ?? pasos[i + 1]) - pasos[i];
    return Number.isFinite(hay) ? Math.max(RITMO.min, Math.min(RITMO.max, hay)) : 1;
}
export const frena = (x) => (x >= 1 ? 1 : x <= 0 ? 0 : 1 - (1 - x) ** 3); // arranca rápido y se acomoda de a poco
export const avanza = (t, desde, dura) => (t < desde ? 0 : dura > 0 ? frena((t - desde) / dura) : 1);

// Los tiempos del paso de un jugador al otro, en cada transición. El cambio de tablero no se apura más que con 1
// segundo: ya son 0,12 s.
export function cambioA(k, tipo) {
    const q = Math.max(1, k);
    if (tipo === 'sale') return { dura: 0.12 * q, entra: 0.03 * q, llega: 0.27 * q, aclara: 0.12 * q, curva: frena };
    if (tipo === 'barrido') return { dura: Math.max(0.2, Math.min(0.5, 0.32 * k)), entra: 0.1 };
    if (tipo === 'fundido') return { dura: 0.2 * q, entra: 0 };
    return { dura: 0, entra: 0 };
}

// Una fila de escudos, que se lee como una historia: de izquierda a derecha, cada uno con sus años y la flecha al que
// sigue. El último termina de entrar a la mitad del tiempo (con 2 segundos o más, al segundo). `desde`: cuándo cambió el
// tablero; `solo`: sin tablero antes (el primero, o un corte), el primer escudo entra enseguida.
const FILA = { espera: 0.05, entra: 0.17, entre: 0.12, total: 0.5 };
export function filaDeEscudos(k, n, desde, solo) {
    const entre = Math.min(FILA.entre, (FILA.total - FILA.espera - FILA.entra) / Math.max(1, n - 1));
    const primero = desde + (solo ? 0 : FILA.espera * k);
    return { comienzos: Array.from({ length: n }, (_, j) => primero + j * entre * k), dura: FILA.entra * k };
}
