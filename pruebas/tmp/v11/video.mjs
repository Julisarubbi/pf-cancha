import { carteles } from '/tmp/cartel.mjs'; // los carteles de PF Cancha: los acepta, como a los del navegador
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const B=`http://localhost:${process.env.PU??8791}/index.html`;let bien=0,mal=0;const ok=(q,c,d='')=>{c?bien++:(mal++,console.log('MAL',q,JSON.stringify(d)));};
const b=await chromium.launch();
for(const [W,H] of [[1152,560],[393,759]]){
const p=await(await b.newContext({serviceWorkers:'block',viewport:{width:W,height:H}})).newPage();const w=(n)=>p.waitForTimeout(n);
p.on('pageerror',e=>ok('error',false,e.stack));p.on('console',m=>m.type()==='error'&&ok('consola',false,m.text()));p.on('dialog',d=>d.accept()); await carteles(p);
const barra=(sel,v)=>p.evaluate(([sel,v])=>{const e=document.querySelector(sel);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));},[sel,v]);
await p.goto(B+'#/parejas');await p.click('[data-nueva]');await p.click('[data-siempre]');for(let i=0;i<7;i++){await p.locator('[data-par]').first().click();await w(120);}
await w(800);await p.screenshot({path:`/tmp/v11/ed13-${W}.png`});
ok('no se desborda',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
ok('13',(await p.$$('.parejas-fila')).length===13);
ok('la de arriba es la 13',await p.locator('.parejas-fila .duelos-num').first().textContent()==='13');
if(W>1000){const ids=()=>p.evaluate(()=>JSON.parse(localStorage['pfc:parejas:ediciones'])[0].parejas.map(x=>x.id)),I=await ids();
const en=(k)=>p.evaluate(async(k)=>{const M=await import('/js/parejas-video.js'),q=document.getElementById('parejas-vista').getBoundingClientRect(),[x,y]=M.reparto(13).lugares[k];return [q.left+x/1080*q.width,q.top+((y-M.CENTRO+75)/1080+.5)*q.height];},k);
await p.evaluate(()=>scrollTo(0,0));await w(300);await p.mouse.move(...await en(2));await p.mouse.down();await p.mouse.move(...await en(6),{steps:6});await p.screenshot({path:'/tmp/v11/arrastra.png'});await p.mouse.up();await w(300);let J=await ids();ok('arrastrar cambia',J[2]===I[6]&&J[6]===I[2]);ok('no abre la hoja',await p.locator('.hoja').count()===0);
await p.mouse.move(...await en(2));await p.mouse.down();await p.mouse.move(...await en(6),{steps:6});await p.mouse.up();await w(300);ok('y vuelve',(await ids()).join()===I.join());
await p.mouse.click(...await en(3));await w(300);ok('clic abre la hoja',await p.locator('.parejas-hoja').count()===1);await p.keyboard.press('Escape');await w(200);
const ti=await p.evaluate(async()=>{const M=await import('/js/parejas-video.js'),q=document.getElementById('parejas-vista').getBoundingClientRect(),ed=JSON.parse(localStorage['pfc:parejas:ediciones'])[0],T=M.tituloEn({...ed});return [q.left+q.width/2,q.top+T.y*q.height,q.height];});
await p.mouse.move(ti[0],ti[1]);await w(100);ok('cursor del titulo',await p.evaluate(()=>document.getElementById('parejas-vista').style.cursor)==='ns-resize');await p.mouse.down();await p.mouse.move(ti[0],ti[1]-20,{steps:5});await p.mouse.up();await w(400);const eT=()=>p.evaluate(()=>JSON.parse(localStorage['pfc:parejas:ediciones'])[0].tituloY);ok('arrastrar el titulo',Math.abs(await eT()-20/ti[2]*1080)<4,await eT());await p.click('[data-titulo-cero]');await w(200);ok('como viene',await eT()===undefined);
await barra('[data-barra-titulo="tituloK"]',1.3);await w(200);ok('barra de tamaño',await p.evaluate(()=>JSON.parse(localStorage['pfc:parejas:ediciones'])[0].tituloK)===1.3);await p.screenshot({path:'/tmp/v12/ed-compu.png'});await p.click('[data-titulo-cero]');await w(200);await p.evaluate(()=>scrollTo(0,0));await w(200);
const f=p.locator('.parejas-fila .duelos-num');await f.nth(1).dragTo(p.locator('.parejas-fila').nth(3),{targetPosition:{x:100,y:40}});await w(300);J=await ids();ok('arrastrar en la lista',J.indexOf(I[1])===3,J.indexOf(I[1]));await f.nth(3).dragTo(p.locator('.parejas-fila').nth(1),{targetPosition:{x:100,y:4}});await w(300);ok('lista: vuelve',(await ids()).join()===I.join());}

await p.click('a[href$="/video"]');await p.waitForSelector('#fv-archivo',{state:'attached'}).catch(()=>{});await p.locator('input[type=file]').first().setInputFiles('/tmp/vert.mp4');await p.waitForSelector('#fv-marcas',{state:'attached',timeout:60000});await w(2500);
const ir=async(t)=>{await p.evaluate(t=>{const v=document.getElementById('fv-video');v.pause();v.currentTime=t;},t);await w(700);};
// como en su video: arranca a los 2,4; nombra la primera a los 2,5 y contesta a los 3,4
const negro=()=>p.evaluate(()=>{const c=document.getElementById('fv-tablero'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;const y0=c.height*.3|0;for(let i=y0*c.width*4;i<d.length;i+=4)if(d[i]>45&&Math.abs(d[i]-d[i+1])<30&&d[i+2]<d[i]*.6)n++;return n;});
await ir(.1);ok('todo puesto en el primer cuadro',await negro()>1500,await negro());await ir(2);const sin=await negro();await p.keyboard.press('a');await ir(2.05);const casi=await negro();await ir(2.6);const ya=await negro();ok('se enciende de a poco, desde donde toca A',ya>sin+3000&&casi<ya&&casi>=sin,[sin,casi,ya]);await p.screenshot({path:`/tmp/v12/enciende-${W}.png`});
for(let i=0;i<13;i++){await ir(3+i*1.5);if(i===2){await p.keyboard.press('a');await ir(3+i*1.5+.8);}await p.keyboard.press(['1','2','3'][i%3]);await w(120);if(i===4)ok('los botones dicen los clubes',/REAL MADRID/.test(await p.locator('[data-cat="i"]').innerText()),await p.locator('[data-cat="i"]').innerText());if(i===4)await p.screenshot({path:`/tmp/v11/carga-${W}.png`});}
await w(500);await p.click('#fv-guardar');await p.waitForURL(/rondas\//,{timeout:30000});await w(1500);
const id=decodeURIComponent(p.url().split('/').pop());
const R=await p.evaluate(async(id)=>{const r=await(await import('/js/rondas.js')).leerRonda(id),J=await import('/js/juegos-ronda.js'),j=J.juegoDe(r);return{k:r.aciertos.map(a=>a.k).join(),c:r.aciertos.map(a=>a.cat).join(),m:r.aciertos.map(a=>a.momento),ap:r.aciertos[2].aparece,a0:r.aciertos[0].aparece,entra:r.entra,fin:r.fin,dur:j.duracion(r),ev:j.eventos(r).map(e=>e.tipo+e.t).join(' '),lim:r.aciertos.map(a=>j.limites(r,a))};},id);
ok('orden',R.k==='1,2,3,4,5,6,7,8,9,10,11,12,0',R.k);ok('quien',R.c==='0,1,2,0,1,2,0,1,2,0,1,2,0',R.c);ok('la primera se enciende donde la marcó',Math.abs(R.a0-2)<.05,R.a0);ok('se enciende a mano',Math.abs(R.ap-6)<.1,R.ap);ok('la ola, enseguida',R.fin===22,R.fin);ok('entra 0',R.entra===0);ok('eventos',R.ev.split(' ').length===14&&R.ev.startsWith('barrida0'),R.ev);ok('dentro de sus limites',R.m.every((t,i)=>t>=R.lim[i][0]-.01&&t<=R.lim[i][1]+.01));console.log(JSON.stringify(R).slice(0,400));
await p.screenshot({path:`/tmp/v11/ronda-${W}.png`});
// cambiar una respuesta en Rondas y deshacer
const cat=()=>p.evaluate(async(id)=>(await(await import('/js/rondas.js')).leerRonda(id)).aciertos.map(a=>a.cat).join(),id);
if(W>1000){await p.keyboard.press('2');await w(700);ok('cambia con 2',(await cat())!==R.c,await cat());await p.keyboard.press('Meta+z');await w(700);const d=await cat();if(d!==R.c){await p.keyboard.press('Control+z');await w(700);}ok('deshace',await cat()===R.c,await cat());}
// el titulo en Rondas
const leeT=()=>p.evaluate(async(id)=>{const r=await(await import('/js/rondas.js')).leerRonda(id);return [r.titulo,r.tituloK,r.tituloY];},id);
await p.evaluate(()=>[...document.querySelectorAll('button')].find(b=>/Ajustes/.test(b.textContent))?.click());await w(300);
await barra('[data-retoque-barra="tituloY"]',60);await w(500);await barra('[data-retoque-barra="tituloK"]',1.2);await w(500);ok('titulo en Rondas',JSON.stringify(await leeT())==='["chico",1.2,60]',await leeT());await p.screenshot({path:`/tmp/v12/rondas-${W}.png`});
// la pantalla de cortes
await p.goto(B+`#/rondas/${encodeURIComponent(id)}/camara`);await w(800);if(await p.locator('#cam-pedazo').count()===0){await p.setInputFiles('#cam-archivo','/tmp/vert.mp4').catch(()=>{});}
await p.waitForSelector('#cam-pedazo',{state:'attached',timeout:60000});await w(1500);
const a=async(t)=>{await p.evaluate(t=>{document.getElementById('cam-video').currentTime=t;},t);await w(600);};
const hay=()=>p.evaluate(()=>{const c=document.getElementById('cam-grafica'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>240)n++;return n/(d.length/4);});
await a(2);await p.evaluate(()=>document.querySelector('[data-cam="empieza"]').click());await w(400);await a(2.02);const u=await hay();ok('cortado: puesto en el primer cuadro',u>.05,u);await p.screenshot({path:`/tmp/v11/corte-${W}.png`});
const mide=()=>p.evaluate(()=>{const c=document.getElementById('cam-grafica'),d=c.getContext('2d').getImageData(0,(c.height*.3)|0,c.width,(c.height*.2)|0).data;for(let i=0,y=0;i<d.length;i+=4){if(d[i+3]>200&&d[i]>230&&d[i+1]>200&&d[i+2]<60){y=((i/4)/c.width)|0;return y/c.height;}}return null;});
await p.evaluate(()=>document.querySelector('[data-ir="grafica"]')?.click());await w(300);const y1=await mide();await barra('[data-barra="r:tituloY"]',0);await w(400);const y2=await mide();ok('la altura se ve en el video',y2>y1+.01,[y1,y2]);await barra('[data-barra="r:tituloK"]',.8);await w(300);await p.locator('[data-retoque="grande"]').click();await w(1200);ok('se guarda en cortes',JSON.stringify(await leeT())==='["grande",0.8,0]',await leeT());await p.screenshot({path:`/tmp/v12/cortes-${W}.png`});
await p.evaluate(()=>document.activeElement?.blur());await p.keyboard.press('Meta+z');await w(900);if((await leeT())[0]==='grande'){await p.keyboard.press('Control+z');await w(900);}ok('se deshace',(await leeT())[0]==='chico',await leeT());
await p.context().close();}
// la exportacion sin camara, del motor: el primer cuadro completo, transparente y magenta
console.log(`bien ${bien} · mal ${mal}`);await b.close();
