// La gráfica quieta no se dibuja de nuevo, y el video sale igual (PF, 31/12/2026: que armar gaste menos batería «sin bajar
// la calidad del video final»). js/grafica-quieta.js: si el motor dibujaría lo mismo que ya está en la capa, la capa se
// deja como está.
//   1. Con una ronda de cada juego (las de muestra y las del respaldo de muestra), cuadro por cuadro a 30 por segundo: la
//      capa se compara con otra igual que se dibuja en todos los cuadros, uno atrás del otro, como se hacía antes. Tienen
//      que ser idénticas, punto por punto, en todos los cuadros (con WebKit, que tarda más, en los que la capa se dejó). Y
//      tiene que haber cuadros quietos de verdad (si no, no se probó nada).
//      La capa se deja recién a la tercera: después de dos dibujos seguidos con la misma lista (un motor que dibuja con lo
//      que le dejó puesto el cuadro anterior saca el primer cuadro de un tramo quieto distinto del segundo).
//   2. Lo que el espía no puede asegurar no se da por quieto: un lienzo aparte sin anotar, un trazo aparte, mirar los puntos.
//      Un lienzo anotado como fijo, sí. Una imagen que no cargó no es la misma que cargada.
//   3. Si la ronda cambia (el tamaño, un nombre), la capa se dibuja de nuevo; al ir para atrás en el tiempo, también sale bien.
//   4. Apagada (`usarQuieta(false)`), todo se dibuja siempre.
//   5. (Con Chromium.) Otra capa que arranca de cero cada 60 cuadros (`deCero`), como al armar el video desde el 1/1/2027,
//      da lo mismo, punto por punto, en todos los cuadros de todas las rondas: ningún motor dibuja con lo que dejó el anterior.
//   PU=<puerto> node quieta.mjs [juego]      (MAS=/una.json,/otra.json suma rondas sueltas)
//   NAVEGADOR=webkit: con el motor de Safari, que es donde más se usa (en GitHub). El WebKit de las pruebas abre en privado y
//   no deja guardar en la base del navegador: una ronda que no se puede preparar por eso se saltea y se dice (con Chromium, no).
//   Ese WebKit (el de Linux) no dibuja dos veces exactamente igual: uno o dos puntos del borde de una figura cambian solos de
//   un dibujo al otro. Se vio el 31/12/2026, en el 11 ideal y en Pan y queso: dos capas con la misma historia, dibujando las
//   dos todos los cuadros, salieron distintas en 1 punto (de 518.400). Así que ahí «idéntica» no se puede pedir: se aceptan
//   hasta 16 puntos distintos por cuadro (un error de verdad, algo que quedó donde no iba, son cientos o miles), se dice
//   cuántos hubo, y va a 15 cuadros por segundo para que no tarde el doble. Con Chromium, ninguno: tiene que ser idéntica.
import * as playwright from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs'; import { readFileSync, readdirSync } from 'node:fs';
const B = `http://localhost:${process.env.PU ?? '8791'}/index.html`, solo = process.argv[2];
let bien = 0, mal = 0; const ok = (q, c, x = '') => { c ? bien++ : (mal++, console.log('MAL', q, JSON.stringify(x)?.slice(0, 700))); };
const rondas = [];
for (const carpeta of ['/tmp/t8/todas', '/tmp/f343/ron', '/tmp/fo/ron2']) for (const a of readdirSync(carpeta).filter((x) => x.endsWith('.json')).sort()) { const x = JSON.parse(readFileSync(`${carpeta}/${a}`, 'utf8')); rondas.push({ de: a.replace('.json', ''), r: x.ronda ?? x }); }
// Más rondas sueltas, para probar a mano: MAS=/una.json,/otra.json
for (const a of (process.env.MAS ?? '').split(',').filter(Boolean)) { const x = JSON.parse(readFileSync(a, 'utf8')); rondas.push({ de: a.split('/').pop().replace('.json', ''), r: x.ronda ?? x }); }
const respaldo = JSON.parse(readFileSync(readdirSync('/tmp/v28').filter((x) => /^respaldo-\d{4}-\d{2}-\d{2}\.json$/.test(x)).sort().map((x) => `/tmp/v28/${x}`).at(-1), 'utf8'));
const vistos = new Set(rondas.map((x) => x.r.juego));
for (const r of respaldo.rondas) if (!vistos.has(r.juego)) { vistos.add(r.juego); rondas.push({ de: `respaldo ${r.juego}`, r, fotos: true }); }
const WEBKIT = process.env.NAVEGADOR === 'webkit', b = await playwright[process.env.NAVEGADOR ?? 'chromium'].launch();
const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 800 } }), p = await ctx.newPage(), err = [];
p.on('pageerror', (e) => err.push(String(e).slice(0, 300))); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && err.push('consola: ' + m.text().slice(0, 300)));
await p.goto(B); await p.waitForTimeout(500);
// Las fotos del respaldo, por si alguna ronda las busca en la base del celular.
await p.evaluate(async (fotos) => { const R = await import('/js/rondas.js'); for (const f of fotos) await R.guardarFoto(f.clave, f.foto, f).catch(() => {}); }, respaldo.fotos ?? []);

// ---------- 1. Una ronda de cada juego ----------
let quietosEnTotal = 0, probadas = 0, salteadas = 0;
for (const { de, r } of rondas) {
    if (solo && r.juego !== solo) continue;
    const sale = await p.evaluate(async ({ r, todos, cada, tolera, conLimpia }) => {
        const Q = await import('/js/grafica-quieta.js'), J = await import('/js/juegos-ronda.js'), RV = await import('/js/rondas-vista.js'), RB = await import('/js/rondas-base.js');
        const juego = J.juegoDe(r);
        try { await juego.preparar(r); } catch (e) { return { juego: r.juego, noPreparo: String(e?.message ?? e).slice(0, 200) }; }
        await document.fonts.ready;
        const ANCHO = 540, ALTO = 960, dura = Math.min(RB.duracionDeRonda(r), 40), capa = Q.capaQuieta();
        // Las dos maneras en que la pantalla de cortes pide la gráfica (graficaEn, en js/camara-base.js).
        let w, h, pintar, como;
        if (juego.encuadre) { w = ANCHO; h = ALTO; pintar = (t) => (x) => juego.dibujar(x, t, r, r.aciertos, { fondo: false }); como = () => ({}); }
        else { const K = Math.min(0.94, (0.4 * 1920 * juego.ancho) / juego.alto / 1080); w = Math.round(K * ANCHO); const k = w / juego.ancho; h = Math.round(juego.alto * k);
            pintar = (t) => (x) => juego.dibujar(x, t, r, r.aciertos); como = () => ({ antes: (x) => x.setTransform(k, 0, 0, k, 0, 0), vista: (x) => RV.escalado(x, k, juego.ancho, juego.alto) }); }
        // La de siempre: otra capa igual que se dibuja en TODOS los cuadros, uno atrás del otro, sin mirar (`mirar: false`): es
        // lo que hacía la pantalla antes. Tiene que ser un lienzo de la misma clase que la capa: en WebKit, uno pedido con
        // `willReadFrequently` se dibuja por otro camino y sus bordes salen apenas distintos (GitHub, 31/12/2026: daba distinto
        // en todos los juegos, por la prueba y no por la capa).
        const siempre = Q.capaQuieta();
        // Y otra que arranca de cero cada 60 cuadros (`deCero`: el contexto como nuevo y nada guardado), como al armar el
        // video, que dibuja cada tramo de cero (js/camara.js) para poder copiar después los tramos que no cambien
        // (js/tramos-video.js). Tiene que dar lo mismo: ningún motor dibuja con lo que dejó puesto el cuadro anterior.
        const limpia = conLimpia ? Q.capaQuieta() : null;
        const lee = (l) => new Uint32Array(l.getContext('2d').getImageData(0, 0, w, h).data.buffer);
        const punto = (v) => [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24].join(',');
        let cuadros = 0, comparados = 0, distintos = 0, peor = null, vacios = 0, ultimo = 0, conRuido = 0, ruido = 0, sucios = 0, peorLimpia = null;
        for (let k = 0; k / 30 <= dura; k += cada, cuadros++) {
            const t = k / 30, antes = capa.cuenta.quietos, l = capa.con(w, h, pintar(t), como());
            const z0 = siempre.con(w, h, pintar(t), { ...como(), mirar: false });
            if (limpia) {
                if (cuadros % 60 === 0) limpia.deCero();
                const c0 = lee(limpia.con(w, h, pintar(t), como())), z = lee(z0);
                let n = 0;
                for (let i = 0; i < c0.length; i++) if (c0[i] !== z[i]) n++;
                if (n) { sucios++; peorLimpia ??= { t, puntos: n }; }
            }
            const quieto = capa.cuenta.quietos !== antes;
            if (!quieto) ultimo = t;
            if (!quieto && !todos) continue; // se dibujó, como siempre (con Chromium se compara igual)
            const a = lee(l), z = lee(z0); let n = 0, pintados = 0, donde = -1;
            for (let i = 0; i < a.length; i++) { if (a[i] !== z[i]) { n++; if (donde < 0) donde = i; } if (z[i]) pintados++; }
            comparados++;
            if (n > tolera) {
                distintos++;
                // Para entenderlo: dónde, qué había en cada una y cuándo se dibujó la capa.
                peor ??= { t, quieto, puntos: n, x: donde % w, y: Math.floor(donde / w), capa: punto(a[donde]), siempre: punto(z[donde]), dibujadaEn: ultimo };
            } else if (n) { conRuido++; ruido = Math.max(ruido, n); } // (solo con WebKit: lo que el navegador cambia solo)
            if (quieto && !pintados) vacios++;
        }
        return { juego: r.juego, w, h, encuadre: Boolean(juego.encuadre), cuadros, comparados, ...capa.cuenta, distintos, peor, vacios, conRuido, ruido, sucios, peorLimpia };
    }, { r, todos: !WEBKIT, cada: WEBKIT ? 2 : 1, tolera: WEBKIT ? 16 : 0, conLimpia: !WEBKIT });
    if (sale.noPreparo) { console.log(`  ${de.padEnd(24)} ${sale.juego.padEnd(11)} no se pudo preparar: ${sale.noPreparo}`); salteadas++; ok(`${de}: se pudo preparar`, WEBKIT, sale); continue; }
    probadas++; quietosEnTotal += sale.quietos;
    console.log(`  ${de.padEnd(24)} ${sale.juego.padEnd(11)} ${String(sale.cuadros).padStart(5)} cuadros · quietos ${String(sale.quietos).padStart(5)} · dibujados ${String(sale.dibujados).padStart(5)} · sin mirar ${String(sale.dudosos).padStart(5)}${sale.distintos ? ' · DISTINTOS ' + sale.distintos : ''}${sale.conRuido ? ` · ${sale.conRuido} con hasta ${sale.ruido} ${sale.ruido === 1 ? 'punto' : 'puntos'} de diferencia` : ''}`);
    ok(`${de}: la capa es ${WEBKIT ? 'la misma (salvo lo que este WebKit cambia solo)' : 'idéntica, punto por punto,'} a la que se dibuja en todos los cuadros como antes (${sale.comparados} comparados)`, sale.distintos === 0 && sale.comparados >= sale.quietos && (WEBKIT || sale.conRuido === 0), sale);
    if (!WEBKIT) ok(`${de}: arrancando de cero cada 60 cuadros sale lo mismo, punto por punto`, sale.sucios === 0, sale.peorLimpia);
    ok(`${de}: se dibujó o se dejó cada cuadro`, sale.quietos + sale.dibujados === sale.cuadros && sale.dudosos <= sale.dibujados, sale);
}
if (!solo) ok('hay cuadros quietos de verdad en las rondas de muestra', quietosEnTotal > (WEBKIT ? 1000 : 2000) && probadas >= 12, { quietosEnTotal, probadas, salteadas });

// ---------- 2, 3 y 4. Lo que no se da por quieto, los cambios y apagada ----------
if (!solo) {
    const casos = await p.evaluate(async () => {
        const Q = await import('/js/grafica-quieta.js');
        // Una imagen de verdad, hecha acá mismo (un PNG rojo de 2 × 2): la arma el navegador, así la abre seguro.
        const foto = await new Promise((si) => { const l = Object.assign(document.createElement('canvas'), { width: 2, height: 2 }), x = l.getContext('2d'); x.fillStyle = '#f00'; x.fillRect(0, 0, 2, 2); const im = new Image(); im.onload = () => si(im); im.src = l.toDataURL('image/png'); });
        const prueba = (pintar, veces = 4) => { const capa = Q.capaQuieta(); for (let i = 0; i < veces; i++) capa.con(64, 64, (x) => pintar(x, i)); return { ...capa.cuenta }; };
        const aparte = Object.assign(document.createElement('canvas'), { width: 8, height: 8 }), fija = Q.marcarFija(Object.assign(document.createElement('canvas'), { width: 8, height: 8 }));
        const trazo = new Path2D('M0 0h8v8z'), trazoFijo = Q.marcarFija(new Path2D('M0 0h8v8z')), sinCargar = new Image();
        const sale = {
            liso: prueba((x) => { x.fillStyle = '#f00'; x.fillRect(2, 2, 20, 20); x.font = '20px sans-serif'; x.fillText('Hola', 4, 40); }),
            cambia: prueba((x, i) => { x.fillStyle = '#f00'; x.fillRect(2 + i, 2, 20, 20); }),
            texto: prueba((x, i) => { x.fillText(i ? 'B' : 'A', 4, 40); }),
            color: prueba((x, i) => { x.fillStyle = i === 0 ? '#00f' : '#f00'; x.fillRect(0, 0, 9, 9); }),
            degrade: prueba((x) => { const g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, '#000'); g.addColorStop(1, '#fff'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }),
            degradeCambia: prueba((x, i) => { const g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, '#000'); g.addColorStop(1, i ? '#fff' : '#eee'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }),
            imagen: prueba((x) => x.drawImage(foto, 0, 0, 30, 30)),
            // La misma imagen, primero sin cargar (no se dibuja nada) y después cargada: no puede quedar la capa vacía.
            imagenSinCargar: await (async () => { const capa = Q.capaQuieta(), pinta = (x) => { if (sinCargar.complete && sinCargar.naturalWidth) x.drawImage(sinCargar, 0, 0, 30, 30); else x.drawImage(sinCargar, 0, 0); }; sinCargar.src = ''; try { capa.con(64, 64, (x) => x.drawImage(sinCargar, 0, 0)); } catch { /* una imagen rota puede fallar al dibujar */ } await new Promise((si) => { sinCargar.onload = si; sinCargar.src = foto.src; }); capa.con(64, 64, pinta); capa.con(64, 64, pinta); const d = capa.con(64, 64, pinta).getContext('2d').getImageData(0, 0, 30, 30).data; let pintada = false; for (let i = 3; i < d.length; i += 4) if (d[i]) pintada = true; return { ...capa.cuenta, pintada }; })(),
            lienzoAparte: prueba((x) => x.drawImage(aparte, 0, 0)),
            lienzoFijo: prueba((x) => x.drawImage(fija, 0, 0)),
            trazo: prueba((x) => x.fill(trazo)),
            trazoFijo: prueba((x) => x.fill(trazoFijo)),
            miraPuntos: prueba((x) => { x.fillRect(0, 0, 4, 4); x.getImageData(0, 0, 1, 1); }),
            falla: (() => { try { return prueba((x) => { x.fillRect(0, 0, 4, 4); throw new Error('a propósito'); }); } catch (e) { return String(e.message); } })(),
            medir: prueba((x) => { x.font = '20px sans-serif'; const m = x.measureText('Hola').width; x.fillRect(0, 0, m, 4); x.save(); x.translate(3, 3); const t = x.getTransform(); x.fillRect(0, 0, t.e, t.f); x.restore(); })
        };
        // El espía mide como el de verdad: lo que se dibuja con esas medidas es lo mismo.
        const capa = Q.capaQuieta(); let ancho = 0;
        capa.con(64, 64, (x) => { x.font = 'bold 22px sans-serif'; ancho = x.measureText('Punto Fútbol').width; x.fillRect(0, 0, 2, 2); });
        const c = document.createElement('canvas').getContext('2d'); c.font = 'bold 22px sans-serif';
        sale.mide = Math.abs(ancho - c.measureText('Punto Fútbol').width) < 1e-6;
        // El tamaño de la capa cambia: se dibuja de nuevo.
        const otra = Q.capaQuieta(), igual = (x) => x.fillRect(1, 1, 5, 5); for (const ancho of [64, 64, 64, 80, 80, 80]) otra.con(ancho, 64, igual);
        sale.tamano = { ...otra.cuenta };
        // Un motor sin comprobar (mirar: false): se dibuja siempre.
        const sinMirar = Q.capaQuieta(); for (let i = 0; i < 3; i++) sinMirar.con(64, 64, (x) => x.fillRect(0, 0, 4, 4), { mirar: false }); sale.sinMirar = { ...sinMirar.cuenta };
        const J = await import('/js/juegos-ronda.js'); sale.sinComprobar = ['parejas', 'cuenta', 'juntos'].map((j) => J.juegoDe({ juego: j }).quieta); sale.comprobados = ['ideal', 'panyqueso', 'top', 'falta'].map((j) => J.juegoDe({ juego: j }).quieta);
        // Apagada, todo se dibuja siempre.
        Q.usarQuieta(false); sale.apagada = prueba((x) => x.fillRect(0, 0, 4, 4)); Q.usarQuieta(true); sale.prendida = prueba((x) => x.fillRect(0, 0, 4, 4));
        // Un motor que dibuja con lo que le dejó puesto el cuadro anterior (acá, el color): el primer cuadro sale negro y del
        // segundo en adelante, rojo. La capa tiene que quedar como la de siempre: roja. (Por eso se deja recién a la tercera.)
        { const capa = Q.capaQuieta(), siempre = Q.capaQuieta(), pinta = (x) => { x.fillRect(0, 0, 10, 10); x.fillStyle = '#f00'; }, color = (l) => [...l.getContext('2d').getImageData(3, 3, 1, 1).data].join(',');
          const colores = []; for (let i = 0; i < 4; i++) colores.push([color(capa.con(64, 64, pinta)), color(siempre.con(64, 64, pinta, { mirar: false }))]);
          sale.loQueQueda = { colores, cuenta: { ...capa.cuenta } }; }
        // El estado que deja un cuadro no se pasa al siguiente en el espía: un motor que deja algo cambiado se mira igual.
        sale.sinCerrar = prueba((x) => { x.save(); x.translate(5, 5); x.globalAlpha = 0.5; x.fillRect(0, 0, 4, 4); });
        return sale;
    });
    const es = (q, c, [dibujados, quietos, dudosos]) => ok(q, c.dibujados === dibujados && c.quietos === quietos && c.dudosos === dudosos, c);
    es('lo mismo cuatro veces: se dibuja dos veces seguidas y recién ahí queda', casos.liso, [2, 2, 0]);
    es('algo que se mueve: se dibuja siempre', casos.cambia, [4, 0, 0]);
    es('otro texto: se dibuja de nuevo (y una vez más, antes de quedar)', casos.texto, [3, 1, 0]);
    es('otro color: se dibuja de nuevo', casos.color, [3, 1, 0]);
    es('un degradé igual: queda', casos.degrade, [2, 2, 0]);
    es('un degradé con otro color: se dibuja de nuevo', casos.degradeCambia, [3, 1, 0]);
    es('una imagen cargada: queda', casos.imagen, [2, 2, 0]);
    ok('una imagen que termina de cargar no se da por la misma: se dibuja de nuevo, ya cargada', casos.imagenSinCargar.dibujados >= 2 && casos.imagenSinCargar.quietos >= 1 && casos.imagenSinCargar.pintada, casos.imagenSinCargar);
    es('un lienzo aparte, sin anotar: no se da por quieto', casos.lienzoAparte, [4, 0, 4]);
    es('un lienzo anotado como fijo: queda', casos.lienzoFijo, [2, 2, 0]);
    es('un trazo aparte, sin anotar: no se da por quieto', casos.trazo, [4, 0, 4]);
    es('un trazo anotado como fijo: queda', casos.trazoFijo, [2, 2, 0]);
    es('si el motor mira los puntos: no se da por quieto', casos.miraPuntos, [4, 0, 4]);
    ok('si el motor falla, falla al dibujar de verdad, como siempre', casos.falla === 'a propósito', casos.falla);
    es('medir un texto o leer la medida no cambia nada', casos.medir, [2, 2, 0]);
    ok('el espía mide los textos como el contexto de verdad', casos.mide);
    es('cambia el tamaño de la capa: se dibuja de nuevo', casos.tamano, [4, 2, 0]);
    es('un motor sin comprobar: se dibuja siempre', casos.sinMirar, [3, 0, 0]);
    ok('los tres juegos sin ronda de muestra (parejas, cuenta, juntos) dicen que no; los comprobados no dicen nada', casos.sinComprobar.every((x) => x === false) && casos.comprobados.every((x) => x === undefined), [casos.sinComprobar, casos.comprobados]);
    es('apagada: todo se dibuja siempre', casos.apagada, [4, 0, 0]);
    es('prendida de nuevo: queda', casos.prendida, [2, 2, 0]);
    es('un motor que deja el contexto cambiado se mira igual', casos.sinCerrar, [2, 2, 0]);
    ok('un motor que dibuja con lo que dejó el cuadro anterior: la capa queda igual que la de siempre en cada cuadro (negro el primero, rojo los demás)', casos.loQueQueda.colores.every(([a, z]) => a === z) && casos.loQueQueda.colores[0][0] === '0,0,0,255' && casos.loQueQueda.colores[3][0] === '255,0,0,255' && casos.loQueQueda.cuenta.dibujados === 2 && casos.loQueQueda.cuenta.quietos === 2, casos.loQueQueda);
}
ok('0 errores', err.length === 0, err);
console.log(`quieta: bien ${bien} · mal ${mal}`); await b.close();
