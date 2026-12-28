import { carteles } from '/tmp/cartel.mjs'; // los carteles de PF Cancha: los acepta, como a los del navegador
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const B=`http://localhost:${process.env.PU??8791}/index.html`;let bien=0,mal=0;const ok=(q,c,d='')=>{c?bien++:(mal++,console.log('MAL',q,JSON.stringify(d)));};
const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required']});
const x=await b.newContext({serviceWorkers:'block',viewport:{width:390,height:844},hasTouch:true,isMobile:true,permissions:['microphone']}),p=await x.newPage();
p.on('pageerror',e=>ok('error',false,e.stack));p.on('console',m=>m.type()==='error'&&ok('consola',false,m.text()));p.on('dialog',d=>d.accept()); await carteles(p);
const w=(n)=>p.waitForTimeout(n),ed=()=>p.evaluate(()=>JSON.parse(localStorage['pfc:parejas:ediciones']));
await p.goto(B);await w(800);ok('tarjeta en el inicio',await p.locator('a[href="#/parejas"]').count()>0);
await p.goto(B+'#/parejas');await p.click('[data-nueva]');await p.waitForSelector('#parejas-vista');await w(500);
ok('sin parejas no se juega',await p.locator('[data-jugar].apagado').count()===1);await p.screenshot({path:'/tmp/v11/vacia.png',fullPage:true});
await p.click('[data-siempre]');await w(300);let E=(await ed())[0];ok('6 clasicos',E.parejas.length===6,E.parejas);

const elegir=async(q,src)=>{await p.fill('#colores-buscar',q);await w(200);await p.click(`#colores-lista [data-ref*="${src}"]`);await w(500);};
await p.click('[data-sumar]');await w(300);await elegir('real madrid','REAL%20MADRID');await elegir('barcelona','BARCELONA');
E=(await ed())[0];ok('7 con la nueva',E.parejas.length===7&&/REAL%20MADRID/.test(E.parejas[6].a)&&/BARCELONA/.test(E.parejas[6].b),E.parejas[6]);
ok('la recuerda',await p.evaluate(()=>JSON.parse(localStorage['pfc:parejas:usadas']).length===1));
for(let i=0;i<3;i++){await p.locator('[data-par]').first().click();await w(200);}
E=(await ed())[0];ok('10 parejas',E.parejas.length===10);
const nums=()=>p.$$eval('.parejas-fila .duelos-num',x=>x.map(y=>+y.textContent).join());
ok('final: numeros',await nums()==='9,10,1,2,3,4,5,6,7,8',await nums());await w(700);await p.screenshot({path:'/tmp/v11/ed-final.png',fullPage:true});
await p.click('[data-orden="arriba"]');await w(200);ok('arriba',await nums()==='1,2,3,4,5,6,7,8,9,10',await nums());
await p.click('[data-orden="mano"]');await w(300);
const toca=async(k)=>{const q=await p.evaluate(async(k)=>{const M=await import('/js/parejas-video.js'),c=document.getElementById('parejas-vista');c.scrollIntoView({block:'center'});const q=c.getBoundingClientRect(),[x,y]=M.reparto(10).lugares[k];return [q.left+x/1080*q.width,q.top+((y-M.CENTRO+75)/1080+.5)*q.height];},k);await p.touchscreen.tap(...q);await w(300);};

await toca(0);await toca(4);await toca(9);ok('a mano',await nums()==='1,4,5,6,2,7,8,9,10,3',await nums());await w(500);await p.screenshot({path:'/tmp/v11/ed-mano.png'});
await toca(4);ok('sacar uno',(await nums()).startsWith('1,3'),await nums());await toca(4);await p.click('[data-orden-listo]');await w(200);ok('listo',(await nums()).split(',')[4]==='3',await nums());
// la hoja de una pareja
await toca(5);ok('hoja',await p.locator('.parejas-hoja').count()===1);await p.click('[data-h-turno="0"]');await w(200);ok('dice 1',/^1 de/.test(await p.locator('.parejas-turno b').innerText()));await p.click('[data-h="gira"]');await p.click('[data-cerrar]');await w(300);
ok('primera',(await nums()).split(',')[5]==='1',await nums());E=(await ed())[0];ok('gira',/ROSARIO/.test(E.parejas[5].a),E.parejas[5]);
await toca(5);await p.click('[data-h-cambia="b"]');await w(300);await elegir('talleres','TALLERES');E=(await ed())[0];ok('cambia el escudo',/TALLERES/.test(E.parejas[5].b),E.parejas[5]);ok('y la recuerda',await p.evaluate(()=>/TALLERES/.test(JSON.parse(localStorage['pfc:parejas:usadas'])[0].join())));
await toca(0);await p.click('[data-h="mover"]');await w(300);await p.screenshot({path:'/tmp/v11/ed-mover.png'});await toca(9);E=(await ed())[0];ok('cambia de lugar',/BOCA/.test(E.parejas[9].a));await toca(9);await p.click('[data-h="mover"]');await toca(0);E=(await ed())[0];ok('y vuelve',/BOCA/.test(E.parejas[0].a));
await p.click('[data-orden="final"]');await w(200);
const id=E.id;
// la cancha
await p.goto(B+`#/parejas/${id}/jugar`);await p.setViewportSize({width:844,height:390});await w(1500);await p.screenshot({path:'/tmp/v11/cancha0.png'});
await w(1200);const cats=[0,1,2,1,0,1,0,1,1,0];
await p.click('[data-cat="0"]');await p.click('[data-accion="volver"]');await w(300);
for(let i=0;i<10;i++){await w(700);const n=await p.locator('.formacion-cuenta').textContent();ok('va '+(i+1),n.includes(`${i+1}/10`),n);await p.click(`[data-accion="elegir"][data-cat="${cats[i]}"]`);if(i===3){await w(600);await p.screenshot({path:'/tmp/v11/cancha1.png'});}}
await w(1500);await p.screenshot({path:'/tmp/v11/cancha2.png'});await p.waitForSelector('a.marcar',{timeout:15000});
const href=await p.getAttribute('a.marcar','href');
const R=await p.evaluate(async(h)=>{const r=await(await import('/js/rondas.js')).leerRonda(decodeURIComponent(h.split('/').pop()));const J=await import('/js/juegos-ronda.js');return {k:r.aciertos.map(a=>a.k).join(),cat:r.aciertos.map(a=>a.cat).join(),fin:r.fin,entra:r.entra,m:r.aciertos.map(a=>a.momento),ev:J.eventosDelVideo?.(r)?.map(e=>e.tipo).join()};},href);
ok('orden grabado',R.k==='2,3,4,5,6,7,8,9,0,1'&&R.cat===cats.join(),R);console.log(JSON.stringify(R));
await p.setViewportSize({width:390,height:844});await p.goto(B+href);await w(2500);await p.screenshot({path:'/tmp/v11/ronda.png'});
const txt=await p.locator('body').innerText();ok('ronda con nombres',/INTER/.test(txt)&&/IGUALES/.test(txt));
// papelera
await p.goto(B+`#/parejas/${id}`);await w(500);await p.click('[data-borrar]');await w(500);ok('borrada',(await ed()).length===0);
await p.locator('button:has-text("Deshacer")').first().click().catch(()=>ok('deshacer',false));await w(500);ok('vuelve',(await ed()).length===1&&(await ed())[0].parejas.length===10);
console.log(`bien ${bien} · mal ${mal}`);await b.close();
