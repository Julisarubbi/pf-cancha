import { carteles } from '/tmp/cartel.mjs'; // los carteles de PF Cancha: los acepta, como a los del navegador
// «De tu taller» en ¿Dónde jugaron juntos? (la foto entera, para cada uno de los dos) y en los tres de silueta (recortado, o su círculo)
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';import { readFileSync } from 'node:fs';import { execSync } from 'node:child_process';
const PU=process.env.PU||'8791',B=`http://localhost:${PU}/index.html`;let bien=0,mal=0;const ok=(q,c,d='')=>{c?bien++:(mal++,console.log('  FALLA:',q,typeof d==='string'?d.slice(0,400):JSON.stringify(d)?.slice(0,400)));};
const [,,ancho='1152',alto='560']=process.argv,W=+ancho,cel=W<600;
const b=await chromium.launch();const err=[];
const p=await(await b.newContext({serviceWorkers:'block',viewport:{width:W,height:+alto},hasTouch:cel,isMobile:cel})).newPage();p.on('pageerror',e=>err.push('PAGE '+e.message));p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&err.push(m.text()));p.on('dialog',d=>d.accept()); await carteles(p);
const w=(ms)=>p.waitForTimeout(ms);await p.goto(B);await w(500);
const cara=readFileSync('/tmp/f343/cara.jpg').toString('base64');
const J=(id,nombre,pais)=>({id,nombre,pais,w:1600,h:2000,A:[3.134,0,0,3.134,-800,0],A0:[3.134,0,0,3.134,-800,0],fecha:1,auto:true});
const sembrar=(L)=>p.evaluate(async([L,cara])=>{const R=await import('/js/rondas.js');const blob=await(await fetch('data:image/jpeg;base64,'+cara)).blob();for(const j of L)await R.guardarFoto('taller:'+j.id,blob,{fecha:1});localStorage.setItem('pfc:taller:jugadores',JSON.stringify(L));},[L,cara]);
await sembrar([J('ja','Fede Valverde','Uruguay'),J('jb','Luis Suárez','Uruguay'),J('jc','Diego Godín','Uruguay')]);
const fotos=()=>p.evaluate(async()=>(await(await import('/js/rondas.js')).fotosQueEmpiezan('falta:')).map(f=>f.clave).sort());
const eds=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('pfc:falta:ediciones')||'[]'));
await p.goto(B+'#/juntos');await p.waitForSelector('#falta-nueva-nombre');await p.fill('#falta-nueva-nombre','Prueba del taller');await p.press('#falta-nueva-nombre','Enter');await w(700);
await p.getByText('+ Sumar pareja').click();await p.waitForSelector('#falta-j-nombre');await w(400);
const ed=(await eds())[0],jid=decodeURIComponent((await p.evaluate(()=>location.hash)).split('/').pop());
ok('la pareja tiene «De tu taller» para los dos',await p.locator('[data-del-taller="1"]').count()===1&&await p.locator('[data-del-taller="2"]').count()===1);
await p.screenshot({path:`/tmp/v16/s/t2-${ancho}-pareja.png`,fullPage:true});
// los botones entran en la pantalla
const fuera=await p.evaluate(()=>[...document.querySelectorAll('.juntos-foto-botones > *')].filter(x=>{const r=x.getBoundingClientRect();return r.left<0||r.right>innerWidth+.5;}).length);ok('los botones no se salen de la pantalla',fuera===0,fuera);
// 1. el primero, de la biblioteca
await p.click('[data-del-taller="1"]');await p.waitForSelector('[data-taller="ja"]');await w(400);await p.screenshot({path:`/tmp/v16/s/t2-${ancho}-hoja.png`});
ok('están los tres de la biblioteca',await p.locator('.fv-uno').count()===3);
const pintadas=await p.evaluate(()=>[...document.querySelectorAll('.fv-uno canvas')].filter(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=3;i<d.length;i+=4)if(d[i])return true;return false;}).length);ok('cada una con su miniatura',pintadas===3,pintadas);
await p.fill('#falta-taller-buscar','suar');await w(200);ok('busca sin tildes',await p.locator('.fv-uno:visible').count()===1,await p.locator('.fv-uno:visible').count());await p.fill('#falta-taller-buscar','');await w(150);
await p.click('[data-taller="ja"]');await p.waitForFunction((k)=>import('/js/rondas.js').then(R=>R.fotosQueEmpiezan('falta:')).then(L=>L.some(f=>f.clave===k)),`falta:${ed.id}:foto:${jid}`,{timeout:30000});await w(600);
ok('se cierra la hoja',await p.locator('.hoja-fondo').count()===0);
let j=(await eds())[0].jugadores.find(x=>x.id===jid);ok('queda su nombre',j?.nombre==='Fede Valverde',j);
ok('la foto, en la figurita 1',await p.locator('[data-carta="1"]').count()>0,await p.locator('[data-carta]').count());
const tam=await p.evaluate(async(k)=>{const R=await import('/js/rondas.js');const f=(await R.fotosQueEmpiezan('falta:')).find(x=>x.clave===k);const bl=typeof f.foto==='string'?await(await fetch(f.foto)).blob():f.foto;const bm=await createImageBitmap(bl);return [bm.width,bm.height,bl.size,bl.type];},`falta:${ed.id}:foto:${jid}`);ok('la foto entera, en buena calidad',Math.max(tam[0],tam[1])>=1600&&Math.max(tam[0],tam[1])<=1800,tam);console.log('foto',tam);
// 2. el segundo: ya tiene nombre escrito, no se lo pisa
await p.fill('#falta-j-nombre2','El otro');await p.locator('#falta-j-nombre2').blur();await w(300);
await p.click('[data-del-taller="2"]');await p.waitForSelector('[data-taller="jb"]');await w(300);await p.click('[data-taller="jb"]');
await p.waitForFunction((k)=>import('/js/rondas.js').then(R=>R.fotosQueEmpiezan('falta:')).then(L=>L.some(f=>f.clave===k)),`falta:${ed.id}:foto2:${jid}`,{timeout:30000});await w(600);
j=(await eds())[0].jugadores.find(x=>x.id===jid);ok('el nombre escrito no se pisa',j?.nombre2==='El otro'&&j?.nombre==='Fede Valverde',j);
ok('las dos fotos guardadas',JSON.stringify(await fotos())===JSON.stringify([`falta:${ed.id}:foto2:${jid}`,`falta:${ed.id}:foto:${jid}`].sort()),await fotos());
await p.screenshot({path:`/tmp/v16/s/t2-${ancho}-puestas.png`,fullPage:true});
// 3. cambiar la del primero por otra: arranca en el medio
await p.evaluate(([id,jid])=>{const L=JSON.parse(localStorage.getItem('pfc:falta:ediciones'));L[0].jugadores.find(x=>x.id===jid).cuadro={x:.3,y:.4,z:2,g:10};localStorage.setItem('pfc:falta:ediciones',JSON.stringify(L));},[ed.id,jid]);await p.reload();await p.waitForSelector('[data-del-taller="1"]');await w(500);
await p.click('[data-del-taller="1"]');await p.waitForSelector('[data-taller="jc"]');await w(300);await p.click('[data-taller="jc"]');await w(2500);
j=(await eds())[0].jugadores.find(x=>x.id===jid);ok('otra foto: arranca en el medio y el nombre queda',!j?.cuadro&&j?.nombre==='Fede Valverde',j);
// 4. la biblioteca del taller no cambió
ok('el taller sigue igual',await p.evaluate(async()=>JSON.parse(localStorage.getItem('pfc:taller:jugadores')).length===3&&(await(await import('/js/rondas.js')).fotosQueEmpiezan('taller:')).length===3));
// 5. sin biblioteca: lo dice
await p.evaluate(()=>localStorage.removeItem('pfc:taller:jugadores'));await p.click('[data-del-taller="2"]');await w(500);
ok('biblioteca vacía: avisa y lleva al taller',/biblioteca está vacía/.test(await p.locator('.hoja').innerText())&&await p.locator('.hoja a[href="#/taller"]').count()===1,await p.locator('.hoja').innerText());await p.screenshot({path:`/tmp/v16/s/t2-${ancho}-vacia.png`});
await p.click('.hoja [data-cerrar]');await w(300);ok('se cierra',await p.locator('.hoja-fondo').count()===0);
// 6. los tres de silueta (¿Qué equipo falta?, ¿Quién es?, Adivinar la transferencia): también, con el jugador recortado
{execSync('ffmpeg -v error -y -f lavfi -i "color=c=black@0:s=800x1000,format=rgba,drawbox=x=250:y=150:w=300:h=700:color=0x2266CC@1:t=fill:replace=1" -frames:v 1 /tmp/v16/recortado.png');
 const png=readFileSync('/tmp/v16/recortado.png').toString('base64');
 await p.evaluate(async([L,cara,png])=>{const R=await import('/js/rondas.js');const de=async(u)=>(await fetch(u)).blob();await R.guardarFoto('taller:ja',await de('data:image/jpeg;base64,'+cara),{fecha:1});await R.guardarFoto('taller:jp',await de('data:image/png;base64,'+png),{fecha:1});localStorage.setItem('pfc:taller:jugadores',JSON.stringify(L));},[[J('ja','Fede Valverde','Uruguay'),{...J('jp','Recortado Sinfondo','Uruguay'),w:800,h:1000,A:[3.134,0,0,3.134,0,0],A0:[3.134,0,0,3.134,0,0]}],cara,png]);
 const mide=(k)=>p.evaluate(async(k)=>{const R=await import('/js/rondas.js');const f=(await R.fotosQueEmpiezan('falta:')).find(x=>x.clave===k);if(!f)return null;const bl=typeof f.foto==='string'?await(await fetch(f.foto)).blob():f.foto;const bm=await createImageBitmap(bl);const c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;const x=c.getContext('2d');x.drawImage(bm,0,0);const a=(px,py)=>x.getImageData(Math.round(px),Math.round(py),1,1).data[3];return {w:bm.width,h:bm.height,esquina:a(1,1),medio:a(bm.width/2,bm.height/2),arriba:a(bm.width/2,8),lado:a(8,bm.height/2)};},k);
 for(const juego of ['falta','quien','pase']){await p.goto(B+'#/'+juego);await p.waitForSelector('#falta-nueva-nombre');await p.fill('#falta-nueva-nombre','Con taller');await p.press('#falta-nueva-nombre','Enter');await w(700);
  await p.getByText('+ Sumar jugador').click();await p.waitForSelector('#falta-j-nombre');await w(400);const partes=(await p.evaluate(()=>location.hash)).split('/'),edi=decodeURIComponent(partes[2]),jid=decodeURIComponent(partes.pop()),clave=`falta:${edi}:foto:${jid}`;
  ok(juego+': tiene «De tu taller»',await p.locator('[data-del-taller="0"]').count()===1);
  const fuera=await p.evaluate(()=>[...document.querySelectorAll('.falta-foto-fila > *')].filter(x=>{const r=x.getBoundingClientRect();return r.width&&(r.left<0||r.right>innerWidth+.5);}).length);ok(juego+': los botones entran en la pantalla',fuera===0,fuera);
  // uno con el PNG sin fondo: va recortado, pegado a sus bordes
  await p.click('[data-del-taller="0"]');await p.waitForSelector('[data-taller="jp"]');await w(300);ok(juego+': la hoja explica qué va',/PNG sin fondo, va recortada/.test(await p.locator('.hoja').innerText()),await p.locator('.hoja').innerText());if(juego==='quien')await p.screenshot({path:`/tmp/v16/s/t2-${ancho}-silueta-hoja.png`});
  await p.click('[data-taller="jp"]');await p.waitForFunction((k)=>import('/js/rondas.js').then(R=>R.fotosQueEmpiezan('falta:')).then(L=>L.some(f=>f.clave===k)),clave,{timeout:30000});await w(700);
  let m=await mide(clave);ok(juego+': el PNG sin fondo va recortado a sus bordes',m&&m.h===700&&Math.abs(m.w-300)<=8&&m.medio===255,m);
  let e=(await eds()).find(x=>x.id===edi).jugadores.find(x=>x.id===jid);ok(juego+': queda su nombre',e?.nombre==='Recortado Sinfondo',e);
  await p.screenshot({path:`/tmp/v16/s/t2-${ancho}-${juego}-recortado.png`,fullPage:true});
  // uno con fondo: va su gráfica del taller, el círculo, transparente afuera
  await p.evaluate(([edi,jid])=>{const L=JSON.parse(localStorage.getItem('pfc:falta:ediciones'));L.find(x=>x.id===edi).jugadores.find(x=>x.id===jid).mover={x:.2,y:.1,z:1.5};localStorage.setItem('pfc:falta:ediciones',JSON.stringify(L));},[edi,jid]);await p.reload();await p.waitForSelector('[data-del-taller="0"]');await w(500);
  const antes=await p.evaluate(async(k)=>String((await(await import('/js/rondas.js')).fotosQueEmpiezan('falta:')).find(x=>x.clave===k).foto).length,clave);
  await p.click('[data-del-taller="0"]');await p.waitForSelector('[data-taller="ja"]');await w(300);await p.click('[data-taller="ja"]');
  await p.waitForFunction(([k,n])=>import('/js/rondas.js').then(R=>R.fotosQueEmpiezan('falta:')).then(L=>String(L.find(f=>f.clave===k)?.foto).length!==n),[clave,antes],{timeout:40000});await w(900);
  m=await mide(clave);ok(juego+': la foto con fondo va como su círculo del taller',m&&Math.abs(m.w-m.h)<=6&&m.w>=650&&m.w<=700&&m.esquina===0&&m.medio===255&&m.arriba>200&&m.lado>200,m);
  e=(await eds()).find(x=>x.id===edi).jugadores.find(x=>x.id===jid);ok(juego+': arranca en el medio y el nombre que ya tenía queda',!e?.mover&&e?.nombre==='Recortado Sinfondo',e);
  await p.screenshot({path:`/tmp/v16/s/t2-${ancho}-${juego}-circulo.png`,fullPage:true});}
 ok('el taller sigue igual después',await p.evaluate(async()=>JSON.parse(localStorage.getItem('pfc:taller:jugadores')).length===2&&(await(await import('/js/rondas.js')).fotosQueEmpiezan('taller:')).length>=2));}
ok('0 errores en la consola',err.length===0,err);
console.log(`tanda2 ${ancho}x${alto}: bien ${bien} · mal ${mal}`);await b.close();
