import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const b=await chromium.launch(),p=await(await b.newContext({viewport:{width:1152,height:560}})).newPage();const err=[];p.on('pageerror',e=>err.push('PAGE '+e.message));p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&err.push(m.text()));
const B='http://localhost:8791/index.html',w=(ms)=>p.waitForTimeout(ms);await p.goto(B);await w(300);
await p.evaluate(()=>localStorage.setItem('pfc:cuenta:ediciones',JSON.stringify([{id:'c0',nombre:'Vacía',fecha:1,jugadores:[]}])));
await p.goto(B+'#/cuenta/c0/video');await p.waitForSelector('input[type=file]',{state:'attached'});await p.locator('input[type=file]').first().setInputFiles('/tmp/vert.mp4');await p.waitForSelector('#fv-libre .cuenta-panel',{timeout:60000});await w(1000);
const ir=async(t)=>{await p.evaluate(t=>{const v=document.getElementById('fv-video');v.pause();v.currentTime=t;},t);await w(400);};
for(const t of [.2,.4,.6]){await ir(t);await p.keyboard.press('1');await w(150);}
console.log('guardar deshabilitado:',await p.locator('#fv-guardar').isDisabled());
await p.click('#fv-guardar').catch(()=>{});await w(2500);console.log('url:',p.url().split('#')[1],'· aviso:',(await p.locator('.fv-aviso, #fv-estado').first().innerText().catch(()=>'')).slice(0,120));
await p.screenshot({path:'/tmp/v15/s/cero.png'});console.log('errores:',err.length,err.slice(0,4));await b.close();
