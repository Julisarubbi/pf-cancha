// Para las pruebas: contesta los carteles de PF Cancha (js/cartel.js) como se contestaban los del navegador con
// p.on('dialog', (d) => d.accept()). Desde el 28/12/2026 la app pregunta y avisa con sus propios carteles.
//   await carteles(p);                                  los acepta todos
//   const dichos = await carteles(p, (texto) => …);     responde(texto) devuelve false para cancelar; `dichos` va juntando los textos
// Se llama antes de abrir la página (deja un script que corre en cada página que se cargue).
export async function carteles(p, responde = () => true) {
    const dichos = [];
    await p.exposeFunction('__cartelDePrueba', (texto) => { dichos.push(texto); return responde(texto) !== false; });
    await p.addInitScript(() => {
        new MutationObserver(async () => {
            const c = document.querySelector('.cartel-fondo:not([data-visto])');
            if (!c) return;
            c.dataset.visto = '1';
            const texto = [c.querySelector('.cartel-titulo')?.textContent ?? '', ...[...c.querySelectorAll('.cartel-texto p')].map((x) => x.textContent)].join(' ').trim();
            const si = await window.__cartelDePrueba(texto);
            (c.querySelector(si ? '[data-cartel="si"]' : '[data-cartel="no"]') ?? c.querySelector('[data-cartel="si"]')).click();
        }).observe(document, { childList: true, subtree: true });
    });
    return dichos;
}
