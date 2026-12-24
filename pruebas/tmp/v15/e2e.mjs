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
localStorage.setItem('pfc:cuenta:ediciones',JSON.stringify([{id:'ctest',nombre:'Prueba',fecha:Date.now(),jugadores:jug,consignas:['Cinco jugadores de la Selección','','Tres banderas de América','',''],filas:[{tipo:'imagen',src:'banderas/Argentina.webp',color:'#6CB4EE',de:{nombre:'Argentina',src:'banderas/Argentina.webp'}},{tipo:'dibujo',aro:{colores:['#003399','#F5C400','#003399'],dibujo:'franjas'},color:'#003399'},{tipo:'dibujo',aro:{colores:['#FFFFFF','#E1001A'],dibujo:'banda',sentido:'sube'},color:'#E1001A'},{tipo:'imagen',src:'banderas/Italia.webp',color:'#0A8F47'},{tipo:'dibujo',aro:{colores:['#E9B62B'],dibujo:'uno'},color:'#D9A21B'}]}]));});
await p.goto(B+'#/cuenta/ctest');await p.waitForSelector('#cuenta-vista');await w(900);await foto('0-edicion');
ok('cuenta las gráficas',/11/.test(await p.locator('.contador b').innerText()),await p.locator('.contador b').innerText());
// la consigna de una fila: en la compu, en la lista; en el celular, en la hoja de la fila
if(cel){const cv=p.locator('#cuenta-vista');await cv.scrollIntoViewIfNeeded();const q=await cv.boundingBox(),xy=await p.evaluate(async()=>{const M=await import('/js/cuenta-video.js');const [x,y]=M.lugar(6);return [x/1080,(y-M.CENTRO)/1080+.5];});await p.mouse.click(q.x+xy[0]*q.width,q.y+xy[1]*q.height);await p.waitForSelector('#cuenta-consigna');await p.fill('#cuenta-consigna','Cuatro clubes grandes');await w(200);await foto('0b-consigna');await p.click('.cuenta-hoja [data-cerrar]');await w(400);}
else{ok('la lista trae la consigna',await p.locator('[data-consigna="0"]').inputValue()==='Cinco jugadores de la Selección');await p.fill('[data-consigna="1"]','Cuatro clubes grandes');await w(200);await foto('0b-consigna');}
ok('la consigna queda en la edición',(await p.evaluate(()=>JSON.parse(localStorage.getItem('pfc:cuenta:ediciones'))[0].consignas.join('|')))==='Cinco jugadores de la Selección|Cuatro clubes grandes|Tres banderas de América||');
await p.click('a[href$="/video"]');await p.waitForSelector('input[type=file]',{state:'attached'});await w(300);await foto('1-arranque');
await p.locator('input[type=file]').first().setInputFiles('/tmp/vert.mp4');await p.waitForSelector('#fv-libre .cuenta-panel',{timeout:60000});await w(1200);await foto('2-marcar');
const ir=async(t)=>{await p.evaluate(t=>{const v=document.getElementById('fv-video');v.pause();v.currentTime=t;},t);await w(450);};
const grande=()=>p.locator('.cuenta-sigue b').innerText();
ok('arranca pidiendo el 5',await grande()==='5',await grande());
// la cuenta, bien seguida
const N=[.15,.33,.5,.66,.83];for(const [i,t] of N.entries()){await ir(t);ok(`pide el ${5-i}`,await grande()===String(5-i),await grande());if(cel)await p.locator('.cuenta-sigue').tap();else await p.keyboard.press('1');await w(150);}
await ir(.9);ok('después pide la fila de 5',/FILA DE 5/.test(await grande()),await grande());ok('y dice su consigna',/Cinco jugadores de la Selección/.test(await p.locator('.cuenta-sigue small').innerText()),await p.locator('.cuenta-sigue small').innerText());await foto('3-cuenta');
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
// ---------- en Rondas ----------
const lee=(f)=>p.evaluate(async([id,f])=>{const r=await(await import('/js/rondas.js')).leerRonda(id),J=await import('/js/juegos-ronda.js'),j=J.juegoDe(r),CU=await import('/js/cuenta-video.js');return (new Function('r','j','CU','return '+f))(r,j,CU);},[id,f]);
const R=await lee(`{dur:j.duracion(r),ev:j.eventos(r).map(e=>e.tipo).join(''),lim:r.aciertos.map(a=>j.limites(r,a)),m:r.aciertos.map(a=>a.momento),tit:j.tituloDe(r),res:j.resumen(r),T:CU.tiemposCuenta(r),et:j.etiqueta(r,r.aciertos[7]),et0:j.etiqueta(r,r.aciertos[0]),mini:Object.keys(j.mini(r,r.aciertos[5])).join()}`);
ok('dura hasta después del final',R.dur>r.fin+2&&R.dur<r.fin+3,R.dur);ok('suenan los 5 números, 14 respuestas y un no',R.ev.split('pop').length-1===19&&R.ev.split('no').length-1===1,R.ev);ok('dentro de sus límites',R.m.every((t,i)=>t>=R.lim[i][0]-.01&&t<=R.lim[i][1]+.01));
ok('título y resumen',R.tit==='5, 4, 3, 2, 1 · Prueba'&&R.res==='14 de 15',[R.tit,R.res]);ok('etiquetas',R.et.corto==='NO SUPO'&&/FILA DE 4 · 3/.test(R.et.detalle)&&R.et0.corto==='DIBU MARTÍNEZ',JSON.stringify([R.et,R.et0]));
ok('la fila sin marcar se enciende sola',R.T.de[2]>9.6&&R.T.de[2]<11-.05,R.T.de);ok('se van con la primera fila',Math.abs(R.T.salen-1.6)<.05,R.T.salen);
const cats=()=>lee(`r.aciertos.map(a=>a.cat).join('')`);
if(!cel){await p.keyboard.press('2');await w(700);ok('cambia a NO SUPO con 2',(await cats())[0]==='1',await cats());await p.keyboard.press('Meta+z');await w(700);if((await cats())[0]==='1'){await p.keyboard.press('Control+z');await w(700);}ok('se deshace',(await cats())[0]==='0',await cats());}
// las marcas de más de la primera: cada número, cuándo se van, cuándo empieza la fila
const filas=await p.locator('.ronda-momento span:first-child').allInnerTexts();ok('la primera trae la cuenta',['Dice 5','Dice 1','Se van los números','Empieza la fila'].every(x=>filas.includes(x)),filas.join('|'));
for(let i=0;i<14;i++){await p.keyboard.press('Shift+ArrowLeft');await w(40);}await w(300);
await p.locator('[data-extra="dice5:aca"]').click();await w(700);const c0=await lee('r.cuenta');ok('el 5 se corre al cursor',c0[0]<.12&&c0[1]>c0[0],c0);
for(let i=0;i<7;i++){await p.keyboard.press('Shift+ArrowRight');await w(40);}await w(300);
await p.locator('[data-extra="salen:aca"]').click();await w(700);const s1=await lee('r.salen');ok('se van donde está el cursor',s1>.9&&s1<1.6,s1);
await p.locator('[data-extra="salen:solo"]').click();await w(700);ok('y de nuevo con la fila',(await lee('r.salen ?? null'))===null,await lee('r.salen ?? null'));
await p.locator('[data-extra="aparece:aca"]').click();await w(700);const a1=await lee('r.aciertos[0].aparece');ok('la fila empieza en el cursor',Math.abs(a1-s1)<.02,[a1,s1]);
await foto('8-rondas-extras');
// el nombre de una respuesta
const campo=p.locator('.ronda-quien input').first();await campo.fill('EL DIBU');await campo.blur();await w(800);ok('se corrige el nombre',(await lee('r.puestos[0].nombre'))==='EL DIBU',await lee('r.puestos[0].nombre'));
// traer lo que se cambió en la edición
await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('pfc:cuenta:ediciones'));L[0].jugadores.find(j=>j.k===5).nombre='BOQUITA';L[0].filas[4]={tipo:'dibujo',aro:{colores:['#8E24AA'],dibujo:'uno'},color:'#8E24AA'};localStorage.setItem('pfc:cuenta:ediciones',JSON.stringify(L));});
await p.evaluate(()=>[...document.querySelectorAll('button')].find(b=>/Ajustes/.test(b.textContent))?.click());await w(400);await p.evaluate(()=>{for(const d of document.querySelectorAll('details.ronda-caja'))d.open=true;});await w(200);await foto('9-ajustes');
await p.locator('[data-traer-aspecto]').click();await w(1500);const tr=await lee(`[r.puestos[5].nombre,r.bolas[14].aro?.colores?.[0],r.puestos[0].nombre,r.aciertos.length]`);ok('trae lo de la edición sin tocar las marcas',tr[0]==='BOQUITA'&&tr[1]==='#8E24AA'&&tr[3]===15,tr);
// ---------- la pantalla de cortes ----------
await p.goto(B+`#/rondas/${encodeURIComponent(id)}/camara`);await w(900);if(await p.locator('#cam-pedazo').count()===0)await p.setInputFiles('#cam-archivo','/tmp/vert.mp4').catch(()=>{});
await p.waitForSelector('#cam-pedazo',{state:'attached',timeout:60000});await w(1800);
const a=async(t)=>{await p.evaluate(t=>{document.getElementById('cam-video').currentTime=t;},t);await w(650);};
const hay=()=>p.evaluate(()=>{const c=document.getElementById('cam-grafica'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>80)n++;return n/(d.length/4);});
// las consignas, puestas solas como subtítulos
await p.waitForFunction(async(id)=>((await(await import('/js/rondas.js')).leerRonda(id)).camara?.otrosSubtitulos?.length??0)>=2,id,{timeout:60000}).catch(()=>{});
const S=await lee(`{subs:(r.camara?.otrosSubtitulos??[]).map(x=>({id:x.id,de:x.marcas[0],a:x.marcas.at(-1),dice:x.lineas.join(' '),tam:x.tam,y:x.y})),puestas:r.camara?.frasesPuestas,de:CU.tiemposCuenta(r).de,m:r.aciertos.map(a=>a.momento),con:r.consignas}`);
ok('la ronda lleva las consignas',S.con.join('|')==='Cinco jugadores de la Selección|Cuatro clubes grandes|Tres banderas de América||',S.con);
ok('salen como subtítulos las que tienen lugar (la fila sin marcar, pegada a su respuesta, no)',S.subs.map(x=>x.id).join()==='fila0,fila1'&&S.puestas?.join()==='fila0,fila1',S);
ok('cada una donde empieza su fila',S.subs.every((x,i)=>x.de>=S.de[i]-.04&&x.de<S.de[i]+.6),[S.subs.map(x=>x.de),S.de]);ok('y termina antes de la primera respuesta',S.subs.every((x,i)=>x.a<=S.m[[0,5][i]]+.02&&x.a>x.de+.2),[S.subs.map(x=>x.a),S.m]);
ok('dice la consigna',/CINCO JUGADORES/.test(S.subs[0]?.dice??'')&&/CUATRO CLUBES/.test(S.subs[1]?.dice??''),S.subs.map(x=>x.dice));
await p.evaluate(()=>document.querySelector('[data-ir="texto"]')?.click());await w(500);await a(S.subs[0].de+.15);await foto('10b-subtitulo');
ok('aparecen en el panel de subtítulos',await p.locator('[data-bloque="fila1"]').count()===1,await p.locator('.cam-tapa').count());
// se saca una: no vuelve al entrar de nuevo
await p.locator('[data-bloque="fila1"]').click();await w(400);await p.locator('.cam-sub-sacar').click();await w(1200);
ok('se saca',(await lee(`(r.camara?.otrosSubtitulos??[]).map(x=>x.id).join()`))==='fila0',await lee(`(r.camara?.otrosSubtitulos??[]).map(x=>x.id).join()`));
await p.goto(B+'#/rondas');await w(500);await p.goto(B+`#/rondas/${encodeURIComponent(id)}/camara`);await w(900);if(await p.locator('#cam-pedazo').count()===0)await p.setInputFiles('#cam-archivo','/tmp/vert.mp4').catch(()=>{});await p.waitForSelector('#cam-pedazo',{state:'attached',timeout:60000});await w(3500);
ok('la que se sacó no vuelve',(await lee(`(r.camara?.otrosSubtitulos??[]).map(x=>x.id).join()`))==='fila0',await lee(`(r.camara?.otrosSubtitulos??[]).map(x=>x.id).join()`));
await a(.05);const h0=await hay();ok('en el corte, la pirámide está desde el primer cuadro',h0>.03,h0);await a(3.4);await foto('10-cortes');await a(17.6);ok('y sigue al final',await hay()>.03);await foto('11-cortes-final');
fs.writeFileSync(`/tmp/v15/ronda-${ancho}.txt`,id);
console.log(`e2e ${ancho}: ${bien} bien, ${mal} mal · errores:`,err.length,err.slice(0,5));await b.close();
