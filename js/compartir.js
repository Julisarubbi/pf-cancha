// Lo común de compartir y recibir archivos (PF, 17/12/2026): las ediciones de «¿Qué equipo falta?», las fotos de los
// jugadores (Leyenda, Ídolo, Crack y los demás que suben gráficas) y las listas del Top. Sin servidores: el archivo
// viaja como cualquier otro (WhatsApp, AirDrop, iCloud Drive) y del otro lado se abre con «Recibir…».

import { puedeCompartir, bajarArchivo } from './sonidos.js';
import { abrirHoja, opcion } from './ajustes.js';

export const tamano = (bytes) => (bytes < 1048576 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1048576).toFixed(1).replace('.', ',')} MB`);

// El nombre del archivo: solo letras sin tilde, números, espacios y guiones (así no se rompe al guardarlo en ningún
// lado: con tildes, Chrome lo bajaba como «download»).
export function nombreDeArchivo(base, siNoHay = 'Archivo') {
    const limpio = String(base ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 _-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
    return `${limpio || siNoHay} - PF Cancha.json`;
}

// Una nota debajo de los botones (`id`): decir(texto, mal).
export function notaEn(id) {
    return (texto, mal) => {
        const nota = document.getElementById(id);
        if (!nota) return;
        nota.hidden = false;
        nota.classList.toggle('rojo', !!mal);
        nota.textContent = texto;
    };
}

// Como «Guardar en Archivos» de las rondas: en el celular, el menú de compartir (WhatsApp, AirDrop, Guardar en
// Archivos…); en la compu, directo a Descargas (compartir en la Mac no servía para guardar: PF, 15/12/2026).
// `que`: lo que va en el archivo («la edición», «los jugadores»…); `donde`: dónde se abre del otro lado.
export function entregar(archivo, decir, { que, donde }) {
    const enCompu = matchMedia('(pointer: fine)').matches;
    const bajado = () =>
        decir(`Listo: «${archivo.name}» (${tamano(archivo.size)}) quedó en Descargas. ${enCompu ? `Para pasar ${que} al iPhone: en el Finder, clic derecho en el archivo › Compartir › AirDrop.` : 'Para mandarlo: Archivos › Descargas, y compartilo desde ahí.'} Del otro lado: ${donde}.`);
    if (!enCompu && puedeCompartir(archivo)) {
        navigator.share({ files: [archivo] }).then(
            () => decir(`Listo (${tamano(archivo.size)}). Del otro lado: ${donde}.`),
            (e) => {
                if (e?.name === 'AbortError') return; // lo cerró sin elegir
                bajarArchivo(archivo);
                bajado();
            }
        );
    } else {
        bajarArchivo(archivo);
        bajado();
    }
}

// Una pregunta en la hoja de abajo. `opciones`: [[valor, texto, detalle]]. Devuelve el valor elegido, o 'cancelar' si
// la cierra sin elegir.
export function preguntar(app, titulo, opciones) {
    return new Promise((ok) => {
        let que = 'cancelar';
        abrirHoja(app, {
            armar: () => ({ titulo, cuerpo: opciones.map(([valor, texto, detalle]) => opcion(`data-que="${valor}"`, texto, detalle, false)).join('') }),
            tocar: (e) => {
                const b = e.target.closest('[data-que]');
                if (!b) return;
                que = b.dataset.que;
                return 'cerrar';
            },
            alCerrar: () => ok(que)
        });
    });
}
