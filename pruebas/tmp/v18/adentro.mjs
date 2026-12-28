import { carteles } from '/tmp/cartel.mjs'; // los carteles de PF Cancha: los acepta, como a los del navegador
// adentro.mjs <etiqueta> <ancho> <alto>: entra a cada juego (crea una edición, la abre, va a jugar, a cargar video, a Rondas y al corte) en ese tamaño, con el dedo, y saca una foto de cada pantalla
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const [,,etq,W,H,puerto='8791']=process.argv,B=`http://localhost:${puerto}/index.html`;
const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required']});
const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:+W,height:+H},hasTouch:true,isMobile:true,deviceScaleFactor:1,permissions:['microphone'],userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15'});
const p=await ctx.newPage();const err=[];p.on('pageerror',e=>err.push(String(e).slice(0,160)));p.on('dialog',d=>d.accept()); await carteles(p);const w=(ms)=>p.waitForTimeout(ms);
await p.goto(B);await w(500);
const rondas=readdirSync('/tmp/t8/todas').filter(f=>f.endsWith('.json')).map(f=>{const d=JSON.parse(readFileSync('/tmp/t8/todas/'+f,'utf8'));return d.ronda??d;});
await p.evaluate(async(L)=>{const M=await import('/js/rondas.js');for(const r of L)await M.guardarRonda(r,null);},rondas);
const informe=[];let n=0;
const foto=async(nombre)=>{await w(900);const m=await p.evaluate(()=>{const W=innerWidth,Hh=innerHeight,app=document.getElementById('app');const tapado=(x)=>{for(let q=x.parentElement;q&&q!==document.body;q=q.parentElement){const o=getComputedStyle(q);if(o.overflowX!=='visible'||o.overflowY!=='visible')return true;}return false;};
  const fuera=[...app.querySelectorAll('button,a,input,select,canvas,video,h1,h2,p,img')].filter(x=>{const r=x.getBoundingClientRect();return r.width>0&&r.height>0&&(r.right>W+1||r.left<-1)&&!tapado(x);}).slice(0,3).map(x=>x.tagName+'.'+String(x.className).slice(0,24)+':'+x.textContent.trim().slice(0,14));
  const cortados=[...app.querySelectorAll('button,a.boton,.boton')].filter(x=>x.scrollWidth>x.clientWidth+2&&x.clientWidth>0).slice(0,3).map(x=>x.textContent.trim().slice(0,20));
  const chicos=[...app.querySelectorAll('button,a.boton,select,input[type="range"]')].filter(x=>{const r=x.getBoundingClientRect();return r.width>0&&r.height>0&&(r.height<26||r.width<26)&&r.top<Hh&&r.bottom>0;}).length;
  return {desborda:document.documentElement.scrollWidth-W,giro:document.body.dataset.giro||'',fuera,cortados,chicos};});
  n++;await p.screenshot({path:`/tmp/v18/s/${etq}-${String(n).padStart(2,'0')}.png`});informe.push({n,nombre,...m});
  console.log(String(n).padStart(2),nombre.padEnd(34).slice(0,34),m.giro?'GIRADO':'',m.desborda>1?'DESBORDA '+m.desborda:'',m.fuera.length?'FUERA '+m.fuera.join(' '):'',m.cortados.length?'CORTADO '+m.cortados.join('|'):'',m.chicos?`chicos ${m.chicos}`:'');};
const toca=async(sel)=>{const L=p.locator(sel);if(!(await L.count()))return false;await L.first().evaluate(x=>x.click());await w(700);return true;};
const tocaTexto=async(t)=>{const L=p.getByText(t,{exact:false});if(!(await L.count()))return false;await L.first().evaluate(x=>x.click());await w(700);return true;};
const ir=async(h)=>{await p.goto(B+'#/x');await p.goto(B+h);await w(900);};
// 1. los juegos de ediciones
for(const j of ['falta','quien','pase','juntos']){await ir('#/'+j);await p.fill('#falta-nueva-nombre','Prueba iPad');await p.press('#falta-nueva-nombre','Enter');await w(900);await foto(j+': la edición');
  if(await tocaTexto(j==='juntos'?'+ Sumar pareja':'+ Sumar jugador')){await p.fill('#falta-j-nombre','Lionel Messi').catch(()=>{});const f=p.locator('#falta-j-foto');if(await f.count())await f.setInputFiles('/tmp/v16/recortado.png').catch(()=>{});await w(1500);await foto(j+': un jugador');await p.goBack();await w(700);}
  const h=await p.evaluate(()=>location.hash);if(await toca('a[href$="/jugar"]')||await toca('[data-jugar]')){await foto(j+': jugar');}await ir(h.replace(/\/jugador.*$/,''));if(await toca('a[href$="/video"]')){await foto(j+': cargar video');}}
// 2. los de «+ Nueva edición»
for(const j of ['cuenta','duelos','parejas','calificar','ideal','panyqueso','censo','versus']){await ir('#/'+j);if(await toca('[data-nueva]')||await tocaTexto('+ Nueva edición')||await tocaTexto('Nueva')){await foto(j+': la edición');const h=await p.evaluate(()=>location.hash);
    if(await toca('[data-jugar]')||await toca('a[href$="/jugar"]')){await foto(j+': jugar');await ir(h);}if(await toca('a[href$="/video"]')){await foto(j+': cargar video');}}else await foto(j+': (sin edición)');}
// 3. los de clubes y los sueltos
for(const [j,h] of [['svsq','#/svsq/celeste-y-blanca'],['carrera','#/carrera/celeste-y-blanca'],['transferencias','#/transferencias/celeste-y-blanca'],['top','#/top/celeste-y-blanca'],['campeones','#/campeones'],['formacion','#/formacion']]){await ir(h);
  if(j==='formacion'){await toca('.formacion-lista a');await foto('formacion: un club');await toca('.pagina a[href*="/"]:not(.volver)');await foto('formacion: adentro');continue;}
  if(j==='carrera'||j==='transferencias'){for(let i=0;i<3;i++)await p.locator('.fila, [data-carrera], [data-pase], .lista button').nth(i).evaluate(x=>x.click()).catch(()=>{});await w(500);}
  if(j==='top'){await toca('[data-elegir]')||await tocaTexto('Elegir');await w(600);await foto('top: elegir');}
  if(await toca('[data-jugar]:not([disabled])')||await toca('a[href$="/jugar"]')||await tocaTexto('A jugar')){await foto(j+': jugar');}else await foto(j+': (no entró a jugar)');}
// 4. los formatos de categorías: la cancha y la pantalla del video
for(const h of ['#/categorias/clubes','#/grilla','#/escala']){await ir(h);for(let i=0;i<3;i++)await p.locator('[data-escudo]').nth(i).evaluate(x=>x.click()).catch(()=>{});await w(500);await foto(h+': elegidos');
  if(await toca('[data-cancha]')){await w(800);await foto(h+': la cancha');}await ir(h);if(await p.locator('#cat-archivo').count()){await p.setInputFiles('#cat-archivo','/tmp/vert.mp4');await w(3500);await foto(h+': el video');}}
// 5. Rondas, el corte y el taller
await ir('#/rondas/'+rondas.find(r=>r.juego==='categorias').id+'/camara');if(await p.locator('#cam-archivo').count()){await p.setInputFiles('#cam-archivo','/tmp/vert.mp4');await w(5000);await foto('el corte, con el video');for(const s of await p.$$eval('[data-ir]',xs=>xs.map(x=>x.dataset.ir))){await toca(`[data-ir="${s}"]`);await foto('el corte: '+s);}}
await ir('#/taller');await p.setInputFiles('#taller-archivos',['/tmp/v17/fa/Lionel Messi.jpg','/tmp/v17/fa/Angel Di Maria.jpg']);await w(2500);await foto('taller: subir');await toca('#taller-guardar')||await toca('[data-guardar]');await w(3000);await foto('taller: ajustar');if(await toca('[data-datos]')){await foto('taller: editar');await p.keyboard.press('Escape');await toca('.hoja [data-cerrar]');}await ir('#/taller/tanda');await w(1500);await foto('taller: la tanda');await ir('#/taller');await foto('taller: la biblioteca');
for(const h of ['#/efectos','#/respaldo','#/papelera','#/reporte'])  {await ir(h);await foto(h);}
writeFileSync(`/tmp/v18/${etq}.json`,JSON.stringify({informe,err},null,1));console.log('errores',err.length,err.slice(0,4));await b.close();
