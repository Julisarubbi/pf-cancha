// arma un video de verdad con la camara, en 4K, y saca un cuadro
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';import fs from 'fs';
const B='http://localhost:8791/index.html',b=await chromium.launch(),p=await(await b.newContext({serviceWorkers:'block',viewport:{width:1440,height:760},acceptDownloads:true})).newPage();p.on('pageerror',e=>console.log('ERR',e.stack));
await p.goto(B);await p.evaluate(()=>localStorage.setItem('pfc:velocidad','2'));const u=(c,n)=>encodeURI(`escudos-pf/${c}/${n}.webp`),A='Argentina';
const P=[[[A,'BOCA JUNIORS'],[A,'RIVER']],[[A,'RACING CLUB'],[A,'INDEPENDIENTE']],[['Italia','INTER'],['Italia','MILAN']],[['Uruguay','NACIONAL'],['Uruguay','PEÑAROL']]].map(([a,b],i)=>({id:'p'+i,a:u(...a),b:u(...b)}));
await p.evaluate(async(P)=>{(await import('/js/rondas.js')).guardarRonda({id:'par-1',juego:'parejas',nombre:'Prueba',fecha:Date.now(),nombreEdicion:'E',parejas:P,orden:[2,3,0,1],titulo:'chico',texto:'',entra:0,fin:7,eventos:[],aciertos:[2,3,0,1].map((k,i)=>({k,cat:i%2,momento:3+i,toque:3+i})),video:false},null);},P);
await p.goto(B+'#/rondas/par-1/camara');await p.waitForSelector('#cam-archivo',{state:'attached'});await p.setInputFiles('#cam-archivo','/tmp/vert.mp4');await p.waitForSelector('#cam-pedazo',{state:'attached',timeout:60000});await p.waitForTimeout(1500);
await p.evaluate(()=>{document.getElementById('cam-video').currentTime=9;});await p.waitForTimeout(800);await p.evaluate(()=>document.querySelector('[data-cam="termina"]').click());await p.waitForTimeout(500);
console.log((await p.locator('body').innerText()).match(/.*ARMAR.*/g));const t0=Date.now();await p.locator('button:has-text("ARMAR EL VIDEO")').first().click();
await p.waitForSelector('[data-cam="bajar"]',{timeout:560000});console.log('armado en',(Date.now()-t0)/1000);const [d]=await Promise.all([p.waitForEvent('download',{timeout:30000}),p.locator('[data-cam="bajar"]').first().click()]);await d.saveAs('/tmp/v13/final.mp4');
await b.close();
