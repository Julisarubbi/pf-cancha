import { carteles } from '/tmp/cartel.mjs'; // los carteles de PF Cancha: los acepta, como a los del navegador
// el taller, las imágenes propias, la papelera y el respaldo
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';import { readFileSync } from 'node:fs';
const B='http://localhost:8791/index.html';let bien=0,mal=0;const ok=(q,c,d='')=>{c?bien++:(mal++,console.log('  FALLA:',q,typeof d==='string'?d.slice(0,400):JSON.stringify(d)?.slice(0,400)));};
const [,,ancho='1152',alto='560']=process.argv,W=+ancho,cel=W<600;
const b=await chromium.launch();const err=[];
const nueva=async()=>{const p=await(await b.newContext({serviceWorkers:'block',viewport:{width:W,height:+alto},hasTouch:cel,isMobile:cel})).newPage();p.on('pageerror',e=>err.push('PAGE '+e.message));p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&err.push(m.text()));p.on('dialog',d=>d.accept()); await carteles(p);await p.goto(B);await p.waitForTimeout(500);return p;};
const p=await nueva(),w=(ms)=>p.waitForTimeout(ms);
const cara=readFileSync('/tmp/f343/cara.jpg').toString('base64');
const J=(id,nombre,pais)=>({id,nombre,pais,w:1600,h:2000,A:[3.134,0,0,3.134,-800,0],A0:[3.134,0,0,3.134,-800,0],fecha:1,auto:true});
await p.evaluate(async([L,cara])=>{const R=await import('/js/rondas.js');const blob=await(await fetch('data:image/jpeg;base64,'+cara)).blob();for(const j of L)await R.guardarFoto('taller:'+j.id,blob,{fecha:1});localStorage.setItem('pfc:taller:jugadores',JSON.stringify(L));},[[J('ja','Fede Valverde','Uruguay'),J('jb','Luis Suárez','Uruguay'),J('jc','Diego Godín','Uruguay')],cara]);
const ed=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('pfc:cuenta:ediciones'))[0]);
let suya='cuenta:';const fotos=()=>p.evaluate(async(pre)=>(await(await import('/js/rondas.js')).fotosQueEmpiezan(pre)).map(f=>f.clave).sort(),suya);
const lugarDe=(k)=>p.evaluate(async(k)=>{const M=await import('/js/cuenta-video.js');const [x,y]=M.lugar(k);return [x/1080,(y-M.CENTRO)/1080+.5];},k);
const tocaLugar=async(k)=>{const cv=p.locator('#cuenta-vista');await cv.scrollIntoViewIfNeeded();const q=await cv.boundingBox(),xy=await lugarDe(k);await p.mouse.click(q.x+xy[0]*q.width,q.y+xy[1]*q.height);};
await p.goto(B+'#/cuenta');await p.click('[data-nueva]');await p.waitForSelector('#cuenta-vista');await w(500);const id=(await ed()).id;suya=`cuenta:${id}:`;
// 1. una del taller, desde el círculo
await p.locator('[data-modo="respuestas"]').click();await w(300);await tocaLugar(0);await p.waitForSelector('#cuenta-nombre');await p.click('[data-h="taller"]');await p.waitForSelector('[data-taller="ja"]');await w(300);await p.screenshot({path:`/tmp/v15/s/t${ancho}-taller.png`});
await p.fill('#cuenta-buscar','suar');await w(200);ok('busca en la biblioteca',await p.locator('.fv-uno:visible').count()===1,await p.locator('.fv-uno:visible').count());await p.fill('#cuenta-buscar','');await w(150);
await p.click('[data-taller="ja"]');await p.waitForSelector('.cuenta-grafica img',{timeout:30000});await w(300);let e=await ed();ok('queda la del taller, con su nombre',e.jugadores[0]?.taller==='ja'&&e.jugadores[0].nombre==='FEDE VALVERDE'&&e.jugadores[0].k===0&&!e.jugadores[0].aro,e.jugadores);ok('y su gráfica guardada',(await fotos()).includes(`cuenta:${id}:${e.jugadores[0].id}`),await fotos());
ok('ofrece ajustarla',await p.locator('[data-h="ajustar"]').count()===1);await p.click('.cuenta-hoja [data-cerrar]');await w(400);
// 2. varias de una vez: van a los libres, en orden
await tocaLugar(2);await p.waitForSelector('#cuenta-nombre');await p.click('[data-h="bandera"]');await p.fill('#colores-buscar','uruguay');await w(250);await p.click('#colores-lista [data-ref]');await p.waitForSelector('.cuenta-grafica img');await p.click('.cuenta-hoja [data-cerrar]');await w(300);
await p.goto(B+`#/cuenta/${id}/taller`);await p.waitForSelector('[data-taller="jb"]');await p.click('[data-taller="jc"]');await p.click('[data-taller="jb"]');await w(200);await p.click('[data-sumar-taller]');await p.waitForURL(new RegExp(`cuenta/${id}$`),{timeout:30000});await w(900);e=await ed();
ok('las varias van a los círculos libres',e.jugadores.map(j=>`${j.k}:${j.taller??j.src?.split('/')[0]}`).join()==='0:ja,1:jc,2:banderas,3:jb',e.jugadores.map(j=>`${j.k}:${j.taller??j.src}`));ok('cuenta 4 gráficas',/4/.test(await p.locator('.contador b').innerText()));
// 3. ajustarla en el taller y volver
await p.locator('[data-modo="respuestas"]').click().catch(()=>{});await w(300);await tocaLugar(0);await p.waitForSelector('[data-h="ajustar"]');await p.click('[data-h="ajustar"]');await p.waitForURL(/taller\/ajustar/,{timeout:30000});await w(900);ok('abre Ajustar del taller',/taller\/ajustar/.test(p.url()));
await p.goBack();await p.waitForSelector('#cuenta-vista',{timeout:30000});await w(900);ok('vuelve a la edición',new RegExp(`cuenta/${id}$`).test(p.url()),p.url());
// 4. desde el taller, «Usar en un juego»
const h=await p.evaluate(async(id)=>{const C=await import('/js/cuenta.js');const L=C.edicionesDeCuenta();const u=await C.llevarACuenta(id,[{id:'jb',nombre:'Luis Suárez'},{id:'jc',nombre:'Diego Godín'}],()=>{});const n=await C.llevarACuenta(null,[{id:'ja',nombre:'Fede Valverde'}],()=>{});return {L,u,n,total:C.edicionesDeCuenta().length};},id);
ok('llevar a una edición no repite',h.L.length===1&&h.u===`#/cuenta/${id}`&&(await ed()).jugadores.length===4,h);ok('o arma una nueva',h.total===2&&/^#\/cuenta\/c/.test(h.n),h);
await p.evaluate((id)=>localStorage.setItem('pfc:cuenta:ediciones',JSON.stringify(JSON.parse(localStorage.getItem('pfc:cuenta:ediciones')).filter(x=>x.id===id))),id);
// 5. una imagen propia en una fila, y en todas
await p.goto(B+`#/cuenta/${id}`);await p.waitForSelector('#cuenta-vista');await w(700);await p.locator('[data-modo="circulos"]').click();await w(300);await tocaLugar(6);await p.waitForSelector('#cuenta-subir-fondo',{state:'attached'});
await p.setInputFiles('#cuenta-subir-fondo','/home/claude/pf-cancha/escudos-pf/Argentina/BOCA JUNIORS.webp');await p.waitForFunction(()=>/Tu imagen/.test(document.querySelector('.cuenta-ahora b')?.textContent??''),null,{timeout:60000});await w(400);
e=await ed();ok('la fila queda con la imagen',e.filas[1].tipo==='foto'&&(await fotos()).includes(`cuenta:${id}:fila1`),[e.filas[1],await fotos()]);await p.screenshot({path:`/tmp/v15/s/t${ancho}-imagen.png`});
await p.click('[data-h="todas"]');await w(1200);e=await ed();const F=await fotos();ok('y en todas',e.filas.every(f=>f.tipo==='foto')&&[0,1,2,3,4].every(f=>F.includes(`cuenta:${id}:fila${f}`)),[e.filas.map(f=>f.tipo),F]);
// un círculo solo, distinto
await tocaLugar(9);await p.waitForSelector('.cuenta-hoja');await p.click('[data-alcance="solo"]');await w(200);await p.click('[data-h="color"]');await w(300);e=await ed();ok('uno solo, distinto',e.solos['9']?.tipo==='dibujo'&&e.filas[2].tipo==='foto',e.solos);
await p.click('[data-h="comofila"]');await w(400);e=await ed();ok('y vuelve a ir como su fila',!e.solos['9'],e.solos);await p.click('.cuenta-hoja [data-cerrar]');await w(300);
// la ronda lleva todo adentro
const r=await p.evaluate(async(id)=>{const J=await import('/js/juegos-ronda.js');const j=J.juegoDe({juego:'cuenta'});const x=await j.aspecto.de({juego:'cuenta',edicion:id});return {bolas:x.bolas.map(b=>b.tipo+(b.foto?.slice(0,10)??'')),puestos:x.puestos.map(p=>p?(p.foto?'foto':p.src?'src':'nombre'):null)};},id);
ok('la ronda trae las imágenes adentro',r.bolas.every(x=>x==='fotodata:image')&&r.puestos.slice(0,4).join()==='foto,foto,src,foto',r);
// 6. borrar y recuperar: las fotos van y vuelven
const antes=await fotos();await p.evaluate(()=>scrollTo(0,document.body.scrollHeight));await p.locator('[data-borrar]').click();await p.waitForURL(/#\/cuenta$/);await w(800);ok('borrada',(await p.evaluate(()=>JSON.parse(localStorage.getItem('pfc:cuenta:ediciones')).length))===0&&(await fotos()).length===0,await fotos());
const pap=await p.evaluate(async(pre)=>(await(await import('/js/rondas.js')).fotosQueEmpiezan('papelera:'+pre)).length,suya);ok('sus fotos, en la papelera',pap===antes.length,[pap,antes.length]);
await p.locator('.aviso-borrado button, [data-deshacer], .toast button').first().click().catch(()=>{});await w(1500);
if((await p.evaluate(()=>JSON.parse(localStorage.getItem('pfc:cuenta:ediciones')).length))===0){const x=await p.evaluate(async()=>{const P=await import('/js/papelera.js');const L=(P.itemsDePapelera?.()??P.enPapelera?.()??[]);return {k:Object.keys(P),n:L.length};});console.log('  (sin botón de deshacer a mano)',JSON.stringify(x));}
ok('recuperada con sus fotos',(await p.evaluate(()=>JSON.parse(localStorage.getItem('pfc:cuenta:ediciones')).length))===1&&(await fotos()).join()===antes.join(),await fotos());
// 7. el respaldo: sale y se suma en otro equipo
const t=await p.evaluate(async()=>{const R=await import('/js/respaldo.js');const x=await R.armarRespaldo();const blob=x.blob??x.archivo??x;return await blob.text();});ok('está en el respaldo',t.includes('pfc:cuenta:ediciones')&&t.includes(`cuenta:${id}:fila0`));
const q=await nueva();const s=await q.evaluate(async([t,pre])=>{const S=await import('/js/sumar-respaldo.js');const f=new File([t],'r.json',{type:'application/json'});const plan=await S.planDeSuma(await S.abrirRespaldo(f,()=>{}),()=>{});await S.sumarPlan(plan,()=>{});const uno=localStorage['pfc:cuenta:ediciones'];await S.sumarPlan(await S.planDeSuma(await S.abrirRespaldo(f,()=>{}),()=>{}),()=>{});return {uno,dos:localStorage['pfc:cuenta:ediciones'],f:(await(await import('/js/rondas.js')).fotosQueEmpiezan(pre)).length};},[t,suya]);
const L=JSON.parse(s.uno??'[]');ok('se suma en otro equipo, con sus fotos',L.length===1&&L[0].jugadores.length===4&&s.f===antes.length,[L.length,s.f,antes.length]);ok('dos veces no duplica',JSON.parse(s.dos).length===1);
console.log(`taller ${ancho}: ${bien} bien, ${mal} mal · errores:`,err.length,err.slice(0,5));await b.close();
