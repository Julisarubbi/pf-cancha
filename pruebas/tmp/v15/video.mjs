import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';import fs from 'fs';
const [,, ancho='1152', alto='560'] = process.argv;const W=+ancho,cel=W<600;
const b=await chromium.launch(),ctx=await b.newContext({viewport:{width:W,height:+alto},hasTouch:cel,isMobile:cel,deviceScaleFactor:cel?2:1}),p=await ctx.newPage();
const err=[];p.on('pageerror',e=>err.push('PAGE '+e.message));p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&err.push(m.text()));
const B='http://localhost:8791/index.html';const w=(ms)=>p.waitForTimeout(ms);const foto=(n)=>p.screenshot({path:`/tmp/v15/s/v${ancho}-${n}.png`});
let bien=0,mal=0;const ok=(que,si,dato='')=>{si?bien++:(mal++,console.log('  FALLA:',que,dato));};
await p.goto(B+'#/');await w(400);
// una edición ya armada
await p.evaluate(async()=>{const R=await import('/js/rondas.js');const e=(c,n)=>encodeURI(`escudos-pf/${c}/${n}.webp`);
const cara=async(f)=>{const i=new Image();i.src=`img/seleccion/${f}.webp`;await i.decode();const c=Object.assign(document.createElement('canvas'),{width:400,height:400}),x=c.getContext('2d');x.beginPath();x.arc(200,200,200,0,7);x.clip();x.fillStyle='#dfe9f2';x.fillRect(0,0,400,400);const k=400/Math.min(i.naturalWidth,i.naturalHeight)*1.1;x.drawImage(i,200-i.naturalWidth*k/2,200-i.naturalHeight*k/2+16,i.naturalWidth*k,i.naturalHeight*k);return c.toDataURL('image/webp',.9);};
const J=[['emiliano-martinez','DIBU MARTÍNEZ'],['julian-alvarez','JULIÁN ÁLVAREZ'],['rodrigo-de-paul','DE PAUL'],['enzo-fernandez','ENZO FERNÁNDEZ'],['alexis-mac-allister','MAC ALLISTER']];
const jug=[];for(const [k,[f,n]] of J.entries()){await R.guardarFoto(`cuenta:ctest:j${k}`,await cara(f),{fecha:Date.now()});jug.push({id:`j${k}`,k,nombre:n,aro:true});}
[['Argentina','BOCA JUNIORS'],['Argentina','RIVER'],['Argentina','RACING CLUB'],['Argentina','INDEPENDIENTE']].forEach(([c,n],i)=>jug.push({id:`e${i}`,k:5+i,nombre:n,src:e(c,n)}));
jug.push({id:'b0',k:9,nombre:'ITALIA',src:'banderas/Italia.webp'},{id:'b1',k:10,nombre:'BRASIL',src:'banderas/Brasil.webp'},{id:'n0',k:12,nombre:'SOLO NOMBRE'});
localStorage.setItem('pfc:cuenta:ediciones',JSON.stringify([{id:'ctest',nombre:'Prueba',fecha:Date.now(),jugadores:jug,filas:[{tipo:'imagen',src:'banderas/Argentina.webp',color:'#6CB4EE',de:{nombre:'Argentina',src:'banderas/Argentina.webp'}},{tipo:'dibujo',aro:{colores:['#003399','#F5C400','#003399'],dibujo:'franjas'},color:'#003399'},{tipo:'dibujo',aro:{colores:['#FFFFFF','#E1001A'],dibujo:'banda',sentido:'sube'},color:'#E1001A'},{tipo:'imagen',src:'banderas/Italia.webp',color:'#0A8F47'},{tipo:'dibujo',aro:{colores:['#E9B62B'],dibujo:'uno'},color:'#D9A21B'}]}]));});
await p.goto(B+'#/cuenta/ctest');await p.waitForSelector('#cuenta-vista');await w(900);await foto('0-edicion');
ok('cuenta las gráficas',/11/.test(await p.locator('.contador b').innerText()),await p.locator('.contador b').innerText());
await p.click('a[href$="/video"]');await p.waitForSelector('input[type=file]',{state:'attached'});await w(300);await foto('1-arranque');
await p.locator('input[type=file]').first().setInputFiles('/tmp/vert.mp4');await p.waitForSelector('#fv-libre .cuenta-panel',{timeout:60000});await w(1200);await foto('2-marcar');
const ir=async(t)=>{await p.evaluate(t=>{const v=document.getElementById('fv-video');v.pause();v.currentTime=t;},t);await w(450);};
const grande=()=>p.locator('.cuenta-sigue b').innerText();
ok('arranca pidiendo el 5',await grande()==='5',await grande());
// la cuenta, bien seguida
const N=[.15,.33,.5,.66,.83];for(const [i,t] of N.entries()){await ir(t);ok(`pide el ${5-i}`,await grande()===String(5-i),await grande());if(cel)await p.locator('.cuenta-sigue').tap();else await p.keyboard.press('1');await w(150);}
await ir(.9);ok('después pide la fila de 5',/FILA DE 5/.test(await grande()),await grande());await foto('3-cuenta');
await ir(1.6);await (cel?p.locator('.cuenta-sigue').tap():p.keyboard.press('1'));await w(200);ok('ahora BIEN',await grande()==='BIEN',await grande());
const T=[2.4,3.2,4,4.8,5.6, 7.2,8,8.8,9.6, 11,11.8,12.6, 14,14.8, 16.2],F={5:6.6,9:10.4,12:13.4,14:15.6};
for(const [k,t] of T.entries()){if(F[k]){await ir(F[k]);ok(`pide la fila (${k})`,/EMPIEZA LA FILA/.test(await grande()),await grande());if(k===9){/* sin marcarla: sola */}else{await (cel?p.locator('.cuenta-sigue').tap():p.keyboard.press('1'));await w(150);}}
  await ir(t);if(k===7){await (cel?p.locator('.cuenta-va-x').tap():p.keyboard.press('2'));}else if(k===9){await p.locator('.cuenta-otros .cuenta-va-b').click();}else{await (cel?p.locator('.cuenta-sigue').tap():p.keyboard.press('1'));}await w(150);if(k===2)await foto('4-respuestas');}
await ir(16.4);ok('avisa que están las 15',/15 respuestas/.test(await p.locator('#fv-libre').innerText()),await p.locator('#fv-libre').innerText());
const marcas=await p.locator('#fv-marcas .ronda-acierto').allInnerTexts();ok('24 marcas',marcas.length===24,marcas.length);ok('la primera dice 5',/Dice «5»/.test(marcas[0]),marcas[0]);ok('el no supo',marcas.some(x=>/No supo/.test(x)));ok('con sus nombres',marcas.some(x=>/DIBU/.test(x))&&marcas.some(x=>/BOCA JUNIORS/.test(x)));
await ir(12.9);await foto('5-casi');await ir(17.6);await foto('6-final');
await p.click('#fv-guardar');await p.waitForURL(/rondas\//,{timeout:30000});await w(1800);await foto('7-rondas');
const id=decodeURIComponent(p.url().split('rondas/')[1].split('/')[0]);
const r=await p.evaluate(async(id)=>{const R=await import('/js/rondas.js');const x=await R.leerRonda(id);return {juego:x.juego,cuenta:x.cuenta,n:x.aciertos.length,cats:x.aciertos.map(a=>a.cat).join(''),ap:x.aciertos.map(a=>a.aparece??null),fin:x.fin,bolas:x.bolas.length,puestos:x.puestos.filter(Boolean).length,m:x.aciertos.map(a=>a.momento)};},id);
ok('ronda de cuenta',r.juego==='cuenta'&&r.n===15&&r.bolas===15&&r.puestos===12,JSON.stringify(r).slice(0,200));ok('la cuenta',r.cuenta.length===5&&Math.abs(r.cuenta[0]-.15)<.04&&Math.abs(r.cuenta[4]-.83)<.04,r.cuenta);ok('el no supo en su lugar',r.cats==='000000010000000',r.cats);
ok('las filas marcadas',Math.abs(r.ap[0]-1.6)<.05&&Math.abs(r.ap[5]-6.6)<.05&&r.ap[9]===null&&Math.abs(r.ap[12]-13.4)<.05&&Math.abs(r.ap[14]-15.6)<.05,r.ap);ok('termina después de la última',r.fin>16.2&&r.fin<18,r.fin);
fs.writeFileSync(`/tmp/v15/ronda-${ancho}.txt`,id);
console.log(`video ${ancho}: ${bien} bien, ${mal} mal · errores:`,err.length,err.slice(0,5));await b.close();
