import { carteles } from '/tmp/cartel.mjs'; // los carteles de PF Cancha: los acepta, como a los del navegador
// Las preguntas «¿es tal formato?» de js/categorias.js pasaron al motor de cada formato: las pantallas tienen que quedar iguales.
// Recorre los siete formatos (el paso 1 con todo lo que se toca, la cancha, la ronda y la pantalla del video) en la versión de antes
// (puerto ANTES, dos veces: lo que cambia solo entre una vez y la otra no se compara) y en la nueva (PU), y compara lo que se ve
// y lo que queda guardado en cada momento.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const ANTES=process.env.ANTES||'8765',PU=process.env.PU||'8791',video='/tmp/vert.mp4';let bien=0,mal=0;const ok=(q,c,d='')=>{c?bien++:(mal++,console.log('  FALLA:',q,typeof d==='string'?d.slice(0,900):JSON.stringify(d)?.slice(0,900)));};
const FORMATOS=[
 {nombre:'Grande, Mediano, Chico',hash:'#/categorias/clubes'},
 {nombre:'Leyenda, Ídolo, Crack',hash:'#/categorias/jugadores',nombres:true,sube:true},
 {nombre:'Grilla de gráficas',hash:'#/grilla',nombres:true,sube:true,grilla:true},
 {nombre:'Grilla, RESPONDIÓ / NO SABE',hash:'#/grilla/pais',nombres:true,sube:true,grilla:true,respondio:true},
 {nombre:'Más grande o más chico',hash:'#/escala',escala:true},
 {nombre:'Mejor o peor',hash:'#/escala/mejor',nombres:true,sube:true,circulo:'Cuatro Prueba',escala:true},
 {nombre:'Pirámide',hash:'#/piramide',nombres:true,sube:true,circulo:'Cuatro Prueba',escalones:'100, 50, 10',escala:true}
].filter(f=>!process.env.FORMATO||f.nombre===process.env.FORMATO);
const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required']});
async function pasada(puerto){
  const B=`http://localhost:${puerto}/index.html`,sale={},errores=[];
  for(const F of FORMATOS){
    const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:1440,height:900}});const p=await ctx.newPage();p.on('pageerror',e=>errores.push(F.nombre+': '+String(e)));p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&errores.push(F.nombre+': '+m.text()));p.on('dialog',d=>d.accept()); await carteles(p);
    const w=(ms)=>p.waitForTimeout(ms);
    // lo que se ve y lo que queda guardado, sin lo que cambia de una vez a otra (las claves al azar, las fechas, las direcciones de las imágenes)
    const foto=(conRonda)=>p.evaluate(async(conRonda)=>{const limpio=(t)=>String(t).replace(/blob:[^"')\s]+/g,'blob').replace(/localhost:\d+/g,'localhost').replace(/data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+/g,(x)=>`data(${Math.round(x.length/200)})`).replace(/((?:lic|grilla[a-z-]*|escala|piramide|foto|taller):)[A-Za-z0-9_-]{6,}/g,'$1X').replace(/(papelera:[a-z]+:X):[a-z0-9]+/g,'$1:T').replace(/\b1[78]\d{11}\b/g,'FECHA');
      const ls={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^pfc:(categorias|grilla|escala|piramide)/.test(k))ls[k]=limpio(localStorage.getItem(k));}
      const M=await import('/js/rondas.js');const fotos=(await M.fotosQueEmpiezan('')).map(f=>limpio(f.clave)+'|'+limpio(f.nombre??'')+'|'+Object.keys(f).sort().join(',')).sort();
      let ronda=null;if(conRonda){const id=decodeURIComponent(location.hash.split('/')[2]??'');const r=await M.leerRonda(id);const sinTiempos=(o,k)=>Array.isArray(o)?o.map(x=>sinTiempos(x)):o&&typeof o==='object'?Object.fromEntries(Object.entries(o).sort(([a],[z])=>a<z?-1:1).map(([q,x])=>[q,sinTiempos(x,q)])):typeof o==='number'&&conRonda==='sin tiempos'?'n':typeof o==='string'?limpio(o.length>300?`texto(${Math.round(o.length/200)})`:o):o;ronda=r?sinTiempos({...r,id:'ID',fecha:'F',nombre:'N'}):null;}
      return {dom:conRonda==='sin tiempos'?'':limpio(document.getElementById('app').innerHTML),ls,fotos,ronda};},conRonda??null);
    const anota=async(q,conRonda)=>{await w(350);sale[`${F.nombre} · ${q}`]=await foto(conRonda);};
    const toca=async(sel)=>{if(!(await p.locator(sel).count()))return false;await p.evaluate((sel)=>document.querySelector(sel).click(),sel);await w(450);return true;};
    const elige=async(sel,cual)=>{if(!(await p.locator(sel).count()))return false;const v=await p.$$eval(sel+' option',(xs,cual)=>xs[Math.min(cual,xs.length-1)]?.value,cual);await p.selectOption(sel,v);await w(500);return true;};
    const escribe=async(n)=>{await p.fill('#cat-nombre-texto',n);await p.click('#cat-nombre button');await w(900);};
    const elegir=async(conFotos)=>{
      await p.goto(B+F.hash);await p.waitForSelector('.cat-pagina');await w(900);await anota('al entrar');
      if(F.escalones){await escribe(F.escalones);await anota('los escalones escritos');}
      if(F.nombres){for(const n of [...(F.escalones?[]:['Uno Prueba','Dos Prueba','Tres Prueba']),...(F.circulo?[F.circulo]:[])])await escribe(n);await anota('los nombres escritos');}
      if(F.sube&&conFotos){await p.setInputFiles('#cat-fotos',['/tmp/v16/fa/Alfa Uno.jpg','/tmp/v16/fa/Beta Dos.jpg',...(F.grilla?['/tmp/v16/fa/Alfa Uno-si.jpg']:[])]);await w(F.circulo?7000:3500);await anota('tres fotos subidas');
        if(await toca('[data-borrar-foto]'))await anota('una borrada');}
      if(F.circulo){const v=await p.$$eval('#cat-propio option',(xs,n)=>xs.find(x=>x.textContent===n)?.value,F.circulo);await p.selectOption('#cat-propio',v);await w(600);await anota('el del medio elegido');}
      const todos=await p.$$eval('[data-escudo]',xs=>xs.map(x=>x.dataset.escudo));
      for(const n of F.escalones?[]:todos.slice(0,3)){const ya=await p.$eval(`[data-escudo="${n}"]`,x=>x.classList.contains('juego'));if(!ya)await p.click(`[data-escudo="${n}"]`);}
      await anota('tres elegidos');};
    // 1. el paso 1, con todo lo que se toca
    await elegir(true);
    {const n=await p.$$eval('.cat-orden-item',xs=>xs.length);ok(`${puerto} ${F.nombre}: quedó armado`,n>=2,n);}
    if(await toca('[data-tipo="selecciones"]')){await anota('tipo: selecciones');await toca('[data-tipo="clubes"]');await anota('tipo: clubes de nuevo');}
    if(await elige('#cat-carpeta',2))await anota('otra carpeta');
    if(await elige('#cat-pais',3))await anota('otra placa');
    if(await elige('#cat-carpeta-grilla',1))await anota('grilla: otra carpeta');
    if(await p.locator('#cat-titulo').count()){await p.fill('#cat-titulo','Un título de prueba');await p.locator('#cat-titulo').blur();await w(500);await anota('con título');}
    if(await elige('#cat-propio',1))await anota('otro propio');
    if(await toca('[data-catalogo]'))await anota('uno del catálogo');
    for(const sel of ['#cat-pira-si','#cat-pira-base','#cat-tono-barra','#cat-tono-circulo'])if(await p.locator(sel).count()){await p.evaluate((sel)=>{const x=document.querySelector(sel);x.value='#123456';x.dispatchEvent(new Event('input',{bubbles:true}));x.dispatchEvent(new Event('change',{bubbles:true}));},sel);await w(600);await anota('color a mano en '+sel);}
    if(await toca('[data-nombres="no"]')){await w(2500);await anota('sin nombres');await toca('[data-nombres="si"]');await w(2500);await anota('con nombres');}
    for(const sel of ['[data-tomar-de="bandera"]','[data-tonos-cero]','[data-cero]'])if(await toca(sel)){await w(300);if(await p.locator('.hoja [data-cerrar], .hoja-fondo').count())await p.keyboard.press('Escape');await w(300);await anota('tocado '+sel);}
    // 2. la cancha y la ronda (los tiempos cambian de una vez a otra: de la ronda se compara todo lo demás)
    await elegir(false);
    await p.click('[data-cancha]');await p.waitForSelector('[data-cat="0"]');await anota('la cancha');await p.click('[data-accion="principal"]');
    for(let i=0;i<60&&!(await p.locator('.cancha-marcar').count());i++){await w(1100);const c=[0,1,0][i%3];if(await p.locator(`[data-cat="${c}"]:not([disabled])`).count())await p.click(`[data-cat="${c}"]`).catch(()=>{});}
    await p.waitForSelector('.cancha-marcar',{timeout:15000});await p.click('.cancha-marcar');await p.waitForFunction(()=>location.hash.startsWith('#/rondas/'),null,{timeout:15000});await w(2500);await anota('la ronda de la cancha','sin tiempos');
    // 3. la pantalla del video
    await elegir(false);await p.setInputFiles('#cat-archivo',video);await p.waitForSelector('video');
    await p.waitForFunction(()=>{const v=document.querySelector('video');return v&&v.readyState>=2&&v.duration>0;},null,{timeout:15000});
    const ir=async(t)=>{await p.evaluate((t)=>{document.querySelector('video').currentTime=t;},t);await p.waitForFunction((t)=>{const v=document.querySelector('video');return !v.seeking&&v.readyState>=2&&Math.abs(v.currentTime-t)<0.05;},t,{timeout:15000});await p.evaluate(()=>new Promise(l=>requestAnimationFrame(()=>requestAnimationFrame(l))));await w(300);};
    await ir(1);await anota('video: al arranque');await ir(2);await p.keyboard.press('p');await ir(4);await anota('video: con la presentación');
    if(F.escalones){await toca('[data-accion="deshacer"]');await anota('pirámide: deshecho SE ACHICA');await ir(2.5);await toca('[data-accion="achica"]');await ir(4);await anota('pirámide: SE ACHICA con el botón');}
    await ir(9);await p.keyboard.press('1');await ir(9.6);await anota('video: una respuesta');
    if(F.respondio){await p.keyboard.press('o');await ir(9.9);await w(1500);await anota('video: otro jugador');await ir(10.3);await toca('[data-accion="otro"]');await w(1200);await anota('grilla: un tercero, con el botón');await toca('[data-accion="deshacer"]');await w(800);await anota('grilla: deshecho el tercero');
      // arrastrar la marca del otro jugador en la línea de cerca: prueba en varios lugares hasta agarrarla
      const caja=await p.locator('#cat-cerca').boundingBox();if(caja){for(let x=caja.x+6;x<caja.x+caja.width;x+=7){await p.mouse.move(x,caja.y+caja.height-6);}
        await p.mouse.move(caja.x+caja.width/2+2,caja.y+caja.height-6);await p.mouse.down();await p.mouse.move(caja.x+caja.width/2+40,caja.y+caja.height-6,{steps:5});await p.mouse.up();await w(600);await anota('grilla: arrastre en la línea de cerca');}}
    await ir(12);await p.keyboard.press('2');await ir(12.6);await anota('video: otra respuesta');
    for(const sel of ['[data-accion="aparece"]','[data-accion="vuelve"]','[data-accion="achica"]','[data-accion="sola"]','[data-accion="sin-pres"]','[data-accion="deshacer"]'])if(await p.locator(sel+':not([disabled])').count()){await toca(sel);await anota('video: '+sel);}
    await ir(15);await p.keyboard.press('1');await ir(15.6);await anota('video: la tercera');
    if(F.escalones){await p.setInputFiles('#cat-sumar-arriba',['/tmp/v16/fa/Alfa Uno.jpg','/tmp/v16/fa/Beta Dos.jpg']);await w(6000);await anota('pirámide: dos de arriba sumados');
      if(await p.locator('[data-mover-arriba]:not([disabled])').count()){await toca('[data-mover-arriba]:not([disabled])');await w(800);await anota('pirámide: movido uno de arriba');}
      if(await p.locator('[data-cambiar-arriba]').count()){await p.locator('[data-cambiar-arriba]').first().setInputFiles('/tmp/v16/fa/Alfa Uno-si.jpg');await w(4000);await anota('pirámide: cambiada una gráfica de arriba');}
      await ir(18);await p.keyboard.press('1');await ir(18.6);await anota('pirámide: APARECE ARRIBA');
      if(await toca('[data-sacar-arriba]')){await w(900);await anota('pirámide: sacado uno de arriba');}
      await toca('[data-accion="deshacer"]');await anota('pirámide: deshacer después');}
    if(await p.locator('#cat-cortar:not([disabled])').count()){await p.click('#cat-cortar');await p.waitForFunction(()=>/^#\/rondas\/.+\/camara$/.test(location.hash),null,{timeout:15000});await p.waitForSelector('#cam-arriba-armar:not([disabled])',{timeout:30000});await w(800);await anota('video: la ronda al cortar','con tiempos');}
    await ctx.close();
  }
  sale.errores=errores;return sale;
}
const uno=await pasada(ANTES),dos=await pasada(ANTES),nuevo=await pasada(PU);
const claves=Object.keys(uno).filter(k=>k!=='errores');let firmes=0,movidos=[];
for(const k of claves)for(const campo of ['dom','ls','fotos','ronda']){
  const a=JSON.stringify(uno[k][campo]),c=JSON.stringify(dos[k]?.[campo]),n=JSON.stringify(nuevo[k]?.[campo]);
  if(a!==c){movidos.push(`${k} (${campo})`);if(process.env.VER&&movidos.length<3){let i=0;while(i<a.length&&a[i]===c?.[i])i++;console.log('  cambia sola:',k,campo,a.slice(Math.max(0,i-100),i+140),'≠',c?.slice(Math.max(0,i-100),i+140));}continue;}
  firmes++;
  if(a!==n){let i=0;while(i<a.length&&a[i]===n?.[i])i++;ok(`${k}: ${campo}, igual`,false,[a.slice(Math.max(0,i-160),i+200),'≠',n?.slice(Math.max(0,i-160),i+200)]);}else ok(`${k}: ${campo}, igual`,true);}
console.log(`momentos: ${claves.length} · comparaciones firmes: ${firmes} · que cambian solas entre dos veces de la versión de antes (no se comparan): ${movidos.length}`);if(movidos.length)console.log('  '+movidos.slice(0,12).join(' | '));
ok('los mismos momentos en la nueva',JSON.stringify(Object.keys(nuevo).sort())===JSON.stringify(Object.keys(uno).sort()),[Object.keys(uno).filter(k=>!(k in nuevo)),Object.keys(nuevo).filter(k=>!(k in uno))]);
ok('0 errores en la consola, antes y ahora',uno.errores.length===0&&nuevo.errores.length===0,[uno.errores.slice(0,3),nuevo.errores.slice(0,3)]);
console.log(`formatos iguales: bien ${bien} · mal ${mal}`);await b.close();
