import { carteles } from '/tmp/cartel.mjs'; // los carteles de PF Cancha: los acepta, como a los del navegador
// Con el video ya armado, «Cambiar solo el sonido»: la imagen queda idéntica (los mismos bytes) y el sonido es el que saldría armándolo de nuevo
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';import { execSync } from 'node:child_process';import { statSync } from 'node:fs';
const PU=process.env.PU||'8791',B=`http://localhost:${PU}/index.html`;let bien=0,mal=0;const ok=(q,c,d='')=>{c?bien++:(mal++,console.log('  FALLA:',q,typeof d==='string'?d.slice(0,500):JSON.stringify(d)?.slice(0,500)));};
const [,,ancho='1440',alto='760',corto='']=process.argv,W=+ancho,cel=W<600,D=`/tmp/v16/mp4/t4-${ancho}-${process.env.OPUS?'o-':''}`;
const sh=(c)=>execSync(c,{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
const md5=(n,que)=>sh(`ffmpeg -v error -i ${D}${n}.mp4 -map 0:${que} -c copy -f md5 -`),errores=(n)=>sh(`ffmpeg -v error -i ${D}${n}.mp4 -f null - 2>&1 || true`);
const cuadros=(n)=>sh(`ffmpeg -v error -i ${D}${n}.mp4 -map 0:v -f framemd5 - | grep -v '^#' | awk -F, '{print $2,$6}' | md5sum`);
const volumen=(n,filtro='anull')=>Number(sh(`ffmpeg -hide_banner -i ${D}${n}.mp4 -map 0:a -af ${filtro},volumedetect -f null - 2>&1 | grep mean_volume`).match(/mean_volume: (-?[\d.]+|-inf)/)[1].replace('-inf','-200'));
const pistas=(n)=>sh(`ffprobe -v error -show_entries stream=codec_type,width,height,nb_frames -of csv=p=0 ${D}${n}.mp4`).split('\n').sort();
const b=await chromium.launch();const err=[];
const p=await(await b.newContext({serviceWorkers:'block',viewport:{width:W,height:+alto},hasTouch:cel,isMobile:cel,acceptDownloads:true})).newPage();p.on('pageerror',e=>err.push('PAGE '+e.stack));p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&err.push(m.text()));p.on('dialog',d=>d.accept()); await carteles(p);
// Este Chromium no comprime AAC (el de la Mac y el del iPhone, sí): sin eso, el sonido de la cámara va copiado y los efectos no se mezclan.
// Con OPUS=1 la prueba le sirve a la página js/camara.js con el sonido en Opus, que este Chromium sí comprime: todo lo demás es el mismo código.
const OPUS=Boolean(process.env.OPUS);let cambiados=0;
if(OPUS)await p.route('**/js/camara.js',async(ruta)=>{const r=await ruta.fetch();let t=await r.text();const pone=(a,b,n)=>{const k=t.split(a).length-1;if(k!==n)throw new Error(`no encontré ${n} veces: ${a} (${k})`);t=t.split(a).join(b);cambiados+=k;};
pone("codec: 'mp4a.40.2', sampleRate: SONIDO","codec: 'opus', sampleRate: SONIDO",1);pone("{ codec: 'aac', sampleRate: SONIDO, numberOfChannels: conSonido.numberOfChannels }","{ codec: 'opus', sampleRate: SONIDO, numberOfChannels: conSonido.numberOfChannels }",2);pone("muxer.addAudioChunk(c, arreglar(meta))","muxer.addAudioChunk(c, meta)",1);
await ruta.fulfill({response:r,body:t});});
const w=(ms)=>p.waitForTimeout(ms);await p.goto(B);
await p.evaluate(async()=>{localStorage.setItem('pfc:camara:calidad','"1080"');const M=await import('/js/cuenta-video.js');const e=(c,n)=>encodeURI(`escudos-pf/${c}/${n}.webp`);
const F=[{tipo:'imagen',src:'banderas/Argentina.webp',color:'#6CB4EE'},{tipo:'dibujo',aro:{colores:['#003399','#F5C400','#003399'],dibujo:'franjas'},color:'#003399'},{tipo:'dibujo',aro:{colores:['#FFFFFF','#E1001A'],dibujo:'banda',sentido:'sube'},color:'#E1001A'},{tipo:'imagen',src:'banderas/Italia.webp',color:'#0A8F47'},{tipo:'dibujo',aro:{colores:['#E9B62B'],dibujo:'uno'},color:'#D9A21B'}].map(M.bolaLimpia);
const P=[];for(const n of ['BOCA JUNIORS','RIVER','RACING CLUB','INDEPENDIENTE'])P.push({nombre:n,src:e('Argentina',n)});while(P.length<15)P.push({nombre:'SOLO NOMBRE '+P.length});
const m=[2.2,2.9,3.5,4.2,4.9, 6.2,6.9,7.6,8.0, 9.2,9.8,10.4, 11.4,11.9, 12.9],ap={0:1.5,5:5.6,9:8.7,12:11,14:12.4};
await (await import('/js/rondas.js')).guardarRonda({id:'cuenta-1',juego:'cuenta',nombre:'Prueba',fecha:Date.now(),nombreEdicion:'E',origen:'video',bolas:Array.from({length:15},(_,k)=>F[M.filaDe(k)]),puestos:P.map(M.puestoLimpio),cuenta:[.2,.4,.6,.8,1],entra:0,fin:14.2,eventos:[],aciertos:m.map((t,k)=>({k,cat:k===7?1:0,momento:t,toque:t,...(ap[k]?{aparece:ap[k]}:{})})),video:false},null);});
await p.goto(B+'#/rondas/cuenta-1/camara');await p.waitForSelector('#cam-archivo',{state:'attached'});await p.setInputFiles('#cam-archivo','/tmp/vert.mp4');await p.waitForSelector('#cam-pedazo',{state:'attached',timeout:60000});await w(1800);
await p.evaluate(()=>{document.getElementById('cam-video').currentTime=16.6;});await w(800);await p.evaluate(()=>document.querySelector('[data-cam="termina"]').click());await w(500);
const armar=async()=>{const t0=Date.now();if(process.env.DIAG)console.log(await p.evaluate(()=>[...document.querySelectorAll('button')].filter(x=>/armar/i.test(x.textContent)).map(x=>[x.textContent.trim().slice(0,40),x.disabled,x.id])),err);await p.evaluate(()=>document.getElementById('cam-arriba-armar').click());await p.waitForSelector('[data-cam="bajar"], [data-cam="enviar"]',{timeout:580000});return (Date.now()-t0)/1000;};
const bajar=async(n)=>{const [d]=await Promise.all([p.waitForEvent('download',{timeout:30000}),p.evaluate(()=>document.querySelector('[data-cam="bajar"]').click())]);await d.saveAs(`${D}${n}.mp4`);};
const pone=(que,v)=>p.evaluate(([que,v])=>{const x=document.querySelector(`.cam-solo-sonido [data-barra="${que}"]`);x.value=String(v);x.dispatchEvent(new Event('input',{bubbles:true}));x.dispatchEvent(new Event('change',{bubbles:true}));},[que,v]);
const boton=()=>p.locator('[data-cam="solo-sonido"]'),nota=async()=>(await p.locator('#cam-sonido-nota').innerText()).trim();
const cambiar=async()=>{const t0=Date.now();await boton().click();await p.waitForFunction(()=>/Listo: el video ya tiene el sonido nuevo|No se pudo|no puede mezclar/.test(document.getElementById('cam-sonido-nota')?.textContent??''),null,{timeout:120000});return (Date.now()-t0)/1000;};
const guardado=()=>p.evaluate(async()=>(await(await import('/js/rondas.js')).leerRonda('cuenta-1')).camara?.volumen??null);
// 1. armado: están las barras, con lo que tiene el video, y el botón apagado
const tArmar=await armar();await w(600);console.log('armado en',tArmar,'s');await bajar('a');
ok('con el video armado, «El sonido de este video»',await p.locator('.cam-solo-sonido').count()===1&&await boton().isDisabled());
ok('las barras, como salió',await p.locator('.cam-solo-sonido [data-barra="vol-camara"]').inputValue()==='100'&&/100 %/.test(await p.locator('#cam-vol-camara').innerText()));
const efectos0=await p.locator('.cam-solo-sonido [data-barra="vol-efectos"]').inputValue();console.log('efectos al armar',efectos0);
await p.locator('.cam-solo-sonido').scrollIntoViewIfNeeded();await p.screenshot({path:`/tmp/v16/s/t4-${ancho}-armado.png`});
const afuera=await p.evaluate(()=>[...document.querySelectorAll('.cam-solo-sonido, .cam-solo-sonido *')].filter(x=>{const r=x.getBoundingClientRect();return r.width&&(r.left<-.5||r.right>innerWidth+.5);}).length);ok('entra a lo ancho',afuera===0,afuera);
// 2. la cámara en 0: quedan solo los efectos
await pone('vol-camara',0);await w(200);ok('al mover una barra se prende el botón',!(await boton().isDisabled())&&/0 %/.test(await p.locator('#cam-vol-camara').innerText()));
await pone('vol-camara',100);await w(200);ok('y si vuelve a como estaba, se apaga',await boton().isDisabled());await pone('vol-camara',0);await w(200);
const t1=await cambiar();console.log('solo el sonido en',t1,'s');if(OPUS){ok('avisa que quedó',/Listo: el video ya tiene el sonido nuevo/.test(await nota()),await nota());ok('el botón vuelve a apagarse',await boton().isDisabled());}else{ok('sin compresor de sonido: dice que el video quedó como estaba',/no puede mezclar el sonido: el video quedó como estaba/.test(await nota())&&await p.locator('#cam-sonido-nota.rojo').count()===1,await nota());ok('y deja probar de nuevo',!(await boton().isDisabled()));}
ok('tarda segundos, no lo que tarda armar',t1<Math.max(8,tArmar/3),[t1,tArmar]);
const v1=await p.evaluate(()=>{const v=document.getElementById('cam-hecho');return new Promise(ok=>{const listo=()=>ok([Math.round(v.duration*10)/10,v.videoWidth,v.videoHeight,v.error?.message??'']);v.readyState>=1?listo():v.addEventListener('loadedmetadata',listo,{once:true});setTimeout(()=>ok(['no cargó']),8000);});});ok('el video nuevo se ve en la pantalla',v1[0]>16&&v1[0]<17.2&&v1[1]===1080&&v1[2]===1920&&!v1[3],v1);
await bajar('b');await p.screenshot({path:`/tmp/v16/s/t4-${ancho}-cambiado.png`});
ok('la imagen, idéntica byte por byte',md5('b','v')===md5('a','v'),[md5('a','v'),md5('b','v')]);ok('cada cuadro, igual y en su momento',cuadros('a')===cuadros('b'));ok('se lee sin errores',errores('b')==='',errores('b'));
ok('las mismas pistas y los mismos cuadros',JSON.stringify(pistas('a'))===JSON.stringify(pistas('b'))&&pistas('b').length===2,[pistas('a'),pistas('b')]);
const tono=(n)=>volumen(n,'bandpass=f=440:width_type=h:w=40');console.log('volumen a/b',volumen('a'),volumen('b'),'tono a/b',tono('a'),tono('b'));
if(OPUS){ok('el sonido cambió',md5('a','a')!==md5('b','a'));ok('ya no está el sonido de la cámara',tono('b')<tono('a')-25,[tono('a'),tono('b')]);ok('quedaron los efectos',volumen('b')>-70,volumen('b'));ok('no avisa que salió sin efectos',await p.locator('.ronda-nota.rojo').count()===0);}else ok('sin compresor de sonido: el sonido quedó como estaba',md5('a','a')===md5('b','a'));
ok('pesa casi lo mismo',Math.abs(statSync(D+'b.mp4').size-statSync(D+'a.mp4').size)<400000,[statSync(D+'a.mp4').size,statSync(D+'b.mp4').size]);
await w(700);ok('el volumen elegido queda guardado en la ronda',(await guardado())?.camara===0,await guardado());
if(!corto){
// 3. otra vez: la cámara al 150 % y los efectos al doble de bajos. Sale igual que armando todo de nuevo con eso.
await pone('vol-camara',150);await pone('vol-efectos',50);await w(200);await cambiar();await bajar('c');
ok('otra vez: la imagen sigue idéntica',md5('c','v')===md5('a','v')&&errores('c')==='');ok('no junta peso de más',Math.abs(statSync(D+'c.mp4').size-statSync(D+'a.mp4').size)<400000,[statSync(D+'a.mp4').size,statSync(D+'c.mp4').size]);
await p.evaluate(()=>document.querySelector('[data-cam="cambiar"]').click());await w(600);ok('«Cambiar algo y armar de nuevo» vuelve a la edición',await p.locator('[data-cam="bajar"]').count()===0);
await armar();await w(500);await bajar('d');
ok('el sonido es el mismo que armando todo de nuevo',md5('c','a')===md5('d','a'),[md5('c','a'),md5('d','a')]);
ok('el armado nuevo arranca con esas barras',await p.locator('.cam-solo-sonido [data-barra="vol-camara"]').inputValue()==='150'&&await p.locator('.cam-solo-sonido [data-barra="vol-efectos"]').inputValue()==='50'&&await boton().isDisabled());
// 4. sin efectos y la cámara como se grabó: el sonido de la cámara va copiado, igual que armando
await pone('vol-camara',100);await pone('vol-efectos',0);await w(200);await cambiar();ok('la cámara como se grabó y sin efectos: se puede en cualquier navegador',/Listo: el video ya tiene el sonido nuevo/.test(await nota()),await nota());await bajar('e');
ok('sin efectos: la imagen idéntica y sin errores',md5('e','v')===md5('d','v')&&errores('e')==='');if(OPUS)ok('vuelve el sonido de la cámara',tono('e')>tono('b')+25,[tono('e'),tono('b')]);console.log('sonido e',md5('e','a'),pistas('e'));
// 5. todo en 0: sale mudo o en silencio, y se puede volver
await pone('vol-camara',0);await w(200);await cambiar();await bajar('f');ok('todo en 0: sigue siendo un video sano, con la misma imagen',md5('f','v')===md5('d','v')&&errores('f')==='',[pistas('f'),errores('f')]);
await pone('vol-camara',100);await pone('vol-efectos',100);await w(200);await cambiar();await bajar('g');ok('y vuelve el sonido',pistas('g').length===2&&(!OPUS||tono('g')>tono('b')+25)&&md5('g','v')===md5('d','v'),[pistas('g'),tono('g')]);if(OPUS)console.log('pistas f (todo en 0)',pistas('f'),'volumen f',volumen('f'));
}
if(OPUS)ok('la página usó el sonido en Opus',cambiados===4,cambiados);ok('0 errores en la consola',err.length===0,err);
console.log(`tanda4 ${ancho}x${alto}${OPUS?' (sonido en Opus)':''}: bien ${bien} · mal ${mal}`);await b.close();
