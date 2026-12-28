import { carteles } from '/tmp/cartel.mjs'; // los carteles de PF Cancha: los acepta, como a los del navegador
// «5, 4, 3, 2, 1» en vivo en la cancha: el botón grande dice lo que sigue, NO SUPO, VOLVER, TERMINAR, la ronda guardada y OTRO HINCHA
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const PU=process.env.PU||'8791',B=`http://localhost:${PU}/index.html`;let bien=0,mal=0;const ok=(q,c,d='')=>{c?bien++:(mal++,console.log('  FALLA:',q,typeof d==='string'?d.slice(0,500):JSON.stringify(d)?.slice(0,500)));};
const [,,ancho='844',alto='390']=process.argv,W=+ancho,H=+alto,cel=W<900;
const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required']});const err=[];
const c=await b.newContext({serviceWorkers:'block',viewport:{width:W,height:H},hasTouch:cel,isMobile:cel,permissions:['microphone']});const p=await c.newPage();p.on('pageerror',e=>err.push('PAGE '+e.message));p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&err.push(m.text()));p.on('dialog',d=>d.accept()); await carteles(p);
const w=(ms)=>p.waitForTimeout(ms);await p.goto(B);await w(500);
await p.goto(B+'#/cuenta');await p.click('[data-nueva]');await p.waitForSelector('#cuenta-vista');await w(500);
const id=await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('pfc:cuenta:ediciones'));L[0].consignas=['CINCO JUGADORES DE RIVER','','','',''];localStorage.setItem('pfc:cuenta:ediciones',JSON.stringify(L));return L[0].id;});
await p.reload();await p.waitForSelector('[data-jugar]');await w(500);
ok('la edición tiene «A jugar» y «Cargar video»',await p.locator('[data-jugar]').count()===1&&await p.getByText('Cargar video').count()>=1);
ok('las fichas de sonidos y micrófono',await p.locator('[data-ajuste="sonidos"]').count()===1&&await p.locator('[data-ajuste="mic"]').count()===1);
await p.screenshot({path:`/tmp/v16/s/t3-${ancho}-edicion.png`});
await p.locator('[data-jugar]').scrollIntoViewIfNeeded();await p.click('[data-jugar]');await p.waitForSelector('#tablero-vivo');await p.waitForSelector('[data-accion="va"]:not([disabled])',{timeout:20000});await w(700);
ok('la dirección del juego',await p.evaluate(()=>location.hash)===`#/cuenta/${id}/jugar`);
const va=()=>p.locator('[data-accion="va"]'),texto=async()=>(await va().locator('b').innerText()).replace(/\s+/g,' ').trim(),chico=async()=>(await va().locator('small').innerText()).trim(),tanteo=async()=>(await p.locator('.tanteo').innerText()).trim();
const pix=()=>p.evaluate(()=>{const cv=document.getElementById('tablero-vivo'),d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let s=0,dist=new Set();for(let i=0;i<d.length;i+=4*97){s=(s*31+d[i]+d[i+1]*3+d[i+2]*7)>>>0;dist.add(d[i]>>4<<8|d[i+1]>>4<<4|d[i+2]>>4);}return [s,dist.size];});
// todo entra en la pantalla y nada se pisa
const cajas=async()=>p.evaluate(()=>[...document.querySelectorAll('#der button, #der p, #izq > *')].map(x=>{const r=x.getBoundingClientRect();return {t:x.textContent.trim().slice(0,20),l:r.left,r:r.right,a:r.top,b:r.bottom,w:r.width,h:r.height};}).filter(x=>x.w&&x.h));
const entra=async(q)=>{const L=await cajas();ok(q+': todo adentro de la pantalla',L.every(x=>x.l>=-.5&&x.a>=-.5&&x.r<=W+.5&&x.b<=H+.5),L.filter(x=>!(x.l>=-.5&&x.a>=-.5&&x.r<=W+.5&&x.b<=H+.5)));const D=await p.evaluate(()=>[...document.querySelectorAll('#der button')].map(x=>{const r=x.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom,x.textContent.trim().slice(0,12)];}));let pisa=[];for(let i=0;i<D.length;i++)for(let j=i+1;j<D.length;j++){const A=D[i],Bx=D[j];if(A[0]<Bx[2]-1&&Bx[0]<A[2]-1&&A[1]<Bx[3]-1&&Bx[1]<A[3]-1)pisa.push([A[4],Bx[4]]);}ok(q+': los botones no se pisan',pisa.length===0,pisa);const corta=await p.evaluate(()=>[...document.querySelectorAll('#der .cuenta-ya b')].filter(x=>x.scrollWidth>x.parentElement.clientWidth+1).map(x=>x.textContent));ok(q+': el texto entra en su botón',corta.length===0,corta);};
ok('arranca pidiendo el 5',await texto()==='5'&&/cuando lo dice/.test(await chico()),[await texto(),await chico()]);
ok('en la cuenta no hay NO SUPO ni VOLVER',await p.locator('[data-accion="no"]').isDisabled()&&await p.locator('[data-accion="volver"]').isDisabled());
ok('el tanteo arranca en 0',await tanteo()==='0/15',await tanteo());
const p0=await pix();ok('la pirámide está dibujada',p0[1]>6,p0);await entra('la cuenta');await p.screenshot({path:`/tmp/v16/s/t3-${ancho}-cuenta.png`});
const dice=[];for(let i=0;i<5;i++){await va().click();await w(300);dice.push(await texto());}
ok('5, 4, 3, 2, 1 y después la fila',JSON.stringify(dice)===JSON.stringify(['4','3','2','1','EMPIEZA LA FILA DE 5']),dice);
ok('muestra la consigna de la fila',/CINCO JUGADORES DE RIVER/.test(await chico()),await chico());await entra('empieza la fila');await p.screenshot({path:`/tmp/v16/s/t3-${ancho}-fila.png`});
const p1=await pix();ok('los números quedaron en la pantalla',p1[0]!==p0[0],[p0,p1]);
await va().click();await w(350);ok('después, BIEN con cuál es',await texto()==='BIEN'&&/1\.ª de la fila de 5/.test(await chico()),[await texto(),await chico()]);ok('ya se puede NO SUPO y VOLVER',!(await p.locator('[data-accion="no"]').isDisabled())&&!(await p.locator('[data-accion="volver"]').isDisabled()));await entra('una respuesta');
await w(900);const p2=await pix();ok('se fueron los números y se encendió la fila',p2[0]!==p1[0],[p1,p2]);
await va().click();await w(350);await va().click();await w(350);ok('dos bien',await tanteo()==='2/15'&&/3\.ª de la fila de 5/.test(await chico()),[await tanteo(),await chico()]);
await p.click('[data-accion="no"]');await w(350);ok('no supo: avanza y no suma',await tanteo()==='2/15'&&/4\.ª de la fila de 5/.test(await chico()),[await tanteo(),await chico()]);await p.screenshot({path:`/tmp/v16/s/t3-${ancho}-jugando.png`});
await p.click('[data-accion="volver"]');await w(300);ok('VOLVER saca el no supo',await tanteo()==='2/15'&&/3\.ª de la fila de 5/.test(await chico()),[await tanteo(),await chico()]);
await p.click('[data-accion="volver"]');await w(300);ok('VOLVER saca un bien',await tanteo()==='1/15'&&/2\.ª de la fila de 5/.test(await chico()),[await tanteo(),await chico()]);
// dos toques pegados: cuenta uno solo
await p.evaluate(()=>{const x=document.querySelector('[data-accion="va"]');x.click();document.querySelector('[data-accion="va"]').click();});await w(350);ok('un doble toque cuenta una sola vez',await tanteo()==='2/15',await tanteo());
// el resto: la 3.ª no la supo; las demás filas, con su marca de fila
await p.click('[data-accion="no"]');await w(300);await va().click();await w(300);await va().click();await w(300);
const filas=[];for(const n of [4,3,2,1]){filas.push(await texto());await va().click();await w(300);for(let i=0;i<n;i++){if(n===1)await p.screenshot({path:`/tmp/v16/s/t3-${ancho}-ultima.png`});await va().click();await w(300);}}
ok('cada fila pide su marca',JSON.stringify(filas)===JSON.stringify(['EMPIEZA LA FILA DE 4','EMPIEZA LA FILA DE 3','EMPIEZA LA FILA DE 2','EMPIEZA LA FILA DE 1']),filas);
await p.waitForSelector('[data-accion="otro"]');ok('con las 15, termina solo',await p.locator('[data-accion="va"]').count()===0);ok('dice cuántas supo',/14 DE 15/.test(await p.locator('#der').innerText()),await p.locator('#der').innerText());await entra('el final');
await p.waitForSelector('a.marcar[href^="#/rondas/"]',{timeout:40000});await w(300);await p.screenshot({path:`/tmp/v16/s/t3-${ancho}-final.png`});
const rid=decodeURIComponent((await p.locator('a.marcar').getAttribute('href')).split('/').pop());
const R=await p.evaluate(async(rid)=>{const M=await import('/js/rondas.js');const r=await M.leerRonda(rid),a=await M.leerAudio(rid);return {r,audio:Boolean(a),claves:a?Object.keys(a):[]};},rid);const r=R.r;
ok('la ronda es del juego y de la edición',r?.juego==='cuenta'&&r.edicion===id&&r.video===false,[r?.juego,r?.edicion,r?.video]);
ok('las 15 respuestas, una que no supo',r.aciertos.length===15&&r.aciertos.filter(a=>a.cat===1).length===1&&r.aciertos.find(a=>a.cat===1).k===2,r.aciertos.map(a=>[a.k,a.cat]));
ok('la cuenta, con sus 5 momentos en orden',r.cuenta.length===5&&r.cuenta.every((t,i)=>i===0||t>r.cuenta[i-1])&&r.cuenta[0]>0,r.cuenta);
ok('las respuestas en orden, después de la cuenta',r.aciertos.every((a,i)=>i===0||a.momento>r.aciertos[i-1].momento)&&r.aciertos[0].momento>r.cuenta[4],r.aciertos.map(a=>a.momento));
ok('cada fila se enciende antes de su primera respuesta',[0,5,9,12,14].every(k=>{const a=r.aciertos.find(x=>x.k===k);return Number.isFinite(a.aparece)&&a.aparece<a.momento;}),r.aciertos.filter(a=>[0,5,9,12,14].includes(a.k)).map(a=>[a.k,a.aparece,a.momento]));
ok('termina después de la última',Number.isFinite(r.fin)&&r.fin>r.aciertos[14].momento,r.fin);
ok('la consigna viaja en la ronda',r.consignas?.[0]==='CINCO JUGADORES DE RIVER',r.consignas);
ok('los sonidos, en la pista de efectos',Array.isArray(r.eventos)&&r.eventos.length>=19,r.eventos?.length);
ok('con el audio del micrófono',R.audio,R);
console.log('ronda',rid,'fin',r.fin,'eventos',r.eventos.length,'cuenta',r.cuenta.map(x=>+x.toFixed(2)).join(' '));
// el motor arma los subtítulos y los eventos de esa ronda
const ad=await p.evaluate(async(rid)=>{const M=await import('/js/rondas.js'),J=await import('/js/juegos-ronda.js');const r=await M.leerRonda(rid),j=J.JUEGOS?.cuenta??J.juegoDe?.(r);return {hay:Boolean(j),frases:j?.frases?.(r)??null};},rid);ok('la consigna sale como frase para el subtítulo',ad.frases?.length===1&&ad.frases[0].texto==='CINCO JUGADORES DE RIVER',ad);
// OTRO HINCHA: arranca de cero; con TERMINAR antes, guarda lo que hay
await p.click('[data-accion="otro"]');await w(500);ok('otro hincha: de nuevo el 5 y 0/15',await texto()==='5'&&await tanteo()==='0/15',[await texto(),await tanteo()]);
for(let i=0;i<5;i++){await va().click();await w(250);}await va().click();await w(300);await va().click();await w(300);await p.click('[data-accion="no"]');await w(300);await va().click();await w(400);
await p.click('[data-accion="terminar"]');await p.waitForSelector('[data-accion="otro"]');ok('TERMINAR antes: dice 2 de 15',/2 DE 15/.test(await p.locator('#der').innerText()),await p.locator('#der').innerText());
await p.waitForSelector('a.marcar[href^="#/rondas/"]',{timeout:40000});const rid2=decodeURIComponent((await p.locator('a.marcar').getAttribute('href')).split('/').pop());
const r2=await p.evaluate(async(rid)=>(await import('/js/rondas.js')).leerRonda(rid),rid2);ok('otra ronda, con 3 respuestas',rid2!==rid&&r2.aciertos.length===3&&r2.aciertos[1].cat===1&&Number.isFinite(r2.fin)&&r2.fin<1e6,[rid2,r2.aciertos.length,r2.fin]);
ok('las dos quedaron en Rondas',(await p.evaluate(async()=>(await(await import('/js/rondas.js')).listaDeRondas()).filter(x=>x.juego==='cuenta').length))===2);
// de ahí a Rondas: abre sin errores
await p.click('a.marcar');await w(2500);ok('MARCAR lleva a la ronda',await p.evaluate(()=>location.hash)===`#/rondas/${encodeURIComponent(rid2)}`,await p.evaluate(()=>location.hash));ok('y la pantalla dejó de estar trabada',await p.evaluate(()=>document.body.style.overflow)==='');
await p.screenshot({path:`/tmp/v16/s/t3-${ancho}-rondas.png`});
ok('0 errores en la consola',err.length===0,err);
console.log(`tanda3 ${ancho}x${alto}: bien ${bien} · mal ${mal}`);await b.close();
