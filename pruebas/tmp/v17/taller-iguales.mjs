import { carteles } from '/tmp/cartel.mjs'; // los carteles de PF Cancha: los acepta, como a los del navegador
// El taller de gráficas se partió en archivos (js/taller-*.js): tiene que andar igual. Recorre la biblioteca, subir, ajustar, editar, la
// tanda y «Usar en un juego» en la versión de antes (puerto ANTES, dos veces: lo que cambia solo de una vez a otra no se compara) y en la
// nueva (PU), en la compu y en el celular, y compara lo que se ve, lo dibujado y lo que queda guardado.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';import { execSync } from 'node:child_process';
execSync('mkdir -p /tmp/v17/fa && cd /tmp/v17/fa && for n in "Lionel Messi" "Angel Di Maria" "Julian Alvarez"; do [ -f "$n.jpg" ] || cp /tmp/f343/cara.jpg "$n.jpg"; done',{shell:'/bin/bash'});
const ANTES=process.env.ANTES||'8765',PU=process.env.PU||'8791';let bien=0,mal=0;const ok=(q,c,d='')=>{c?bien++:(mal++,console.log('  FALLA:',q,typeof d==='string'?d.slice(0,900):JSON.stringify(d)?.slice(0,900)));};
const FOTOS=['Lionel Messi','Angel Di Maria','Julian Alvarez'].map(n=>`/tmp/v17/fa/${n}.jpg`);
const b=await chromium.launch();
async function pasada(puerto,[W,H,cel]){
  const B=`http://localhost:${puerto}/index.html`,sale={},err=[];
  const c=await b.newContext({serviceWorkers:'block',viewport:{width:W,height:H},hasTouch:cel,isMobile:cel});const p=await c.newPage();p.on('pageerror',e=>err.push('PAGE '+e.message));p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&err.push(m.text()));p.on('dialog',d=>d.accept()); await carteles(p);
  const w=(ms)=>p.waitForTimeout(ms);
  const foto=()=>p.evaluate(async()=>{const ids=new Map();const limpio=(t)=>String(t).replace(/blob:[^"')\s]+/g,'blob').replace(/localhost:\d+/g,'localhost').replace(/data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+/g,(x)=>`data(${Math.round(x.length/500)})`).replace(/\bg1[78]\d{11}\b/g,'GRUPO').replace(/\b1[78]\d{11}\b/g,'FECHA');
    const J=JSON.parse(localStorage.getItem('pfc:taller:jugadores')||'[]');J.forEach((j,i)=>ids.set(j.id,'J'+i));const sinIds=(t)=>{let u=limpio(t);for(const [id,n] of ids)u=u.split(id).join(n);return u;};
    const ls={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^pfc:taller/.test(k))ls[k]=sinIds(localStorage.getItem(k));}
    const M=await import('/js/rondas.js');const fotos=(await M.fotosQueEmpiezan('taller')).map(f=>sinIds(f.clave)+'|'+Object.keys(f).sort().join(',')).sort();
    const lienzos=[...document.querySelectorAll('canvas')].slice(0,12).map(cv=>{if(!cv.width)return 0;try{const d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let h=7;for(let i=0;i<d.length;i+=61)h=(h*31+d[i])>>>0;return [cv.width,cv.height,h];}catch{return 'x';}});
    return {dom:sinIds(document.getElementById('app').innerHTML),ls,fotos,lienzos,hash:location.hash};});
  const anota=async(q)=>{await w(700);sale[q]=await foto();};
  const toca=async(sel,n=0)=>{const L=p.locator(sel);if((await L.count())<=n)return false;await L.nth(n).evaluate(x=>x.click());await w(500);return true;};
  await p.goto(B+'#/taller');await w(900);await anota('la biblioteca vacía');
  await p.setInputFiles('#taller-archivos',FOTOS);await p.waitForFunction(()=>location.hash.startsWith('#/taller/subir'),null,{timeout:20000});await w(1500);await anota('subir: las tres elegidas');
  if(await p.locator('[data-pais]').count()){await p.locator('[data-pais]').first().evaluate(x=>{if(x.tagName==='SELECT'){x.selectedIndex=Math.min(3,x.options.length-1);x.dispatchEvent(new Event('change',{bubbles:true}));}else if(x.tagName==='INPUT'){x.value='Argentina';x.dispatchEvent(new Event('input',{bubbles:true}));x.dispatchEvent(new Event('change',{bubbles:true}));}else x.click();});await w(600);await anota('subir: un país');}
  if(await p.locator('[data-nombre]').count()){await p.locator('[data-nombre]').first().evaluate(x=>{x.value='Lio Messi';x.dispatchEvent(new Event('input',{bubbles:true}));x.dispatchEvent(new Event('change',{bubbles:true}));});await w(400);await anota('subir: un nombre cambiado');}
  if(await toca('[data-aro-de]')){await anota('subir: el aro de una');await p.keyboard.press('Escape');await toca('.hoja [data-cerrar]');await w(300);}
  await toca('#taller-guardar')||await toca('[data-guardar]');await p.waitForFunction(()=>location.hash.startsWith('#/taller/ajustar'),null,{timeout:30000}).catch(()=>{});await w(2500);await anota('ajustar: recién guardadas');
  for(const g of ['mas','mas','der','menos','izq'])await toca(`[data-gesto="${g}"]`);await anota('ajustar: con los botones');
  for(const k of ['ArrowRight','ArrowDown','+','-','ArrowLeft'])await p.keyboard.press(k);await w(600);await anota('ajustar: con el teclado');
  {const q=await p.locator('#taller-lienzo').boundingBox();if(q){await p.mouse.move(q.x+q.width/2,q.y+q.height/2);await p.mouse.down();await p.mouse.move(q.x+q.width/2+30,q.y+q.height/2+20,{steps:4});await p.mouse.up();await w(500);await anota('ajustar: arrastrada');}}
  if(await toca('#taller-guias'))await anota('ajustar: sin guías');
  for(let i=0;i<4;i++)if(await toca('[data-luz]',i)){if(await p.locator('#taller-luz-valor').count())await p.locator('#taller-luz-valor').evaluate(x=>{x.value=String(Number(x.max||100)*0.7);x.dispatchEvent(new Event('input',{bubbles:true}));x.dispatchEvent(new Event('change',{bubbles:true}));});await w(500);await anota('ajustar: luz '+i);}
  if(await toca('[data-luz-todos]'))await anota('ajustar: la luz a todos');
  if(await toca('[data-luz-cero]'))await anota('ajustar: la luz en cero');
  if(await toca('#taller-deshacer'))await anota('ajustar: deshacer');
  if(await toca('#taller-cero'))await anota('ajustar: a cero');
  if(await toca('#taller-tanda [data-jugador]',1))await anota('ajustar: el segundo de la tanda');
  if(await toca('[data-datos]')){await w(500);await anota('editar: abierto');
    if(await p.locator('#taller-nombre').count()){await p.fill('#taller-nombre','Fideo Di María');await w(200);}
    if(await toca('[data-modo="colores"]'))await anota('editar: aro de colores');
    for(const sel of ['[data-equipo-aro]','[data-aro-dibujo]','[data-aro-mas]','[data-aro-sentido="baja"]','[data-aro-franjas]'])if(await toca(sel,1)||await toca(sel))await anota('editar: '+sel);
    if(await p.locator('#taller-aro-grueso').count()){await p.locator('#taller-aro-grueso').evaluate(x=>{x.value=String(Number(x.max||10));x.dispatchEvent(new Event('input',{bubbles:true}));x.dispatchEvent(new Event('change',{bubbles:true}));});await w(400);await anota('editar: aro grueso');}
    if(await toca('[data-modo="pais"]'))await anota('editar: aro de país');
    if(await toca('.hoja [data-guardar]')||await toca('[data-guardar]')){await w(1200);await anota('editar: guardado');}else{await p.keyboard.press('Escape');}}
  if(await toca('[data-duplicar]')){await w(1500);await anota('ajustar: duplicado');}
  if(await p.locator('#taller-otra-foto').count()){await p.setInputFiles('#taller-otra-foto',FOTOS[2]).catch(()=>{});await w(2500);await anota('ajustar: otra foto');}
  if(await toca('[data-borrar-aca]')){await w(1200);await anota('ajustar: borrado uno');}
  {await toca('#taller-listo')||await toca('[data-ir-tanda]');await w(1500);if(!(await p.evaluate(()=>location.hash.startsWith('#/taller/tanda')))){await anota('ajustar: al tocar LISTO');await p.goto(B+'#/taller/tanda');}await w(2500);await anota('la tanda');
    if(await toca('[data-lado="1200"]'))await anota('tanda: 1200');
    if(await toca('#taller-aro-todos')){await w(600);await anota('tanda: el aro de todos');await p.keyboard.press('Escape');await toca('.hoja [data-cerrar]');}
    if(await toca('#taller-png')){await w(6000);await anota('tanda: los PNG armados');}
    if(await toca('#taller-usar')){await w(900);await anota('tanda: usar en un juego');if(await toca('[data-juego]')){await w(900);await anota('usar: un juego elegido');if(await toca('[data-edicion=""]')||await toca('[data-edicion]')){await w(2500);await anota('usar: en una edición nueva');}}}}
  await p.goto(B+'#/taller');await w(1500);await anota('la biblioteca con jugadores');
  if(await p.locator('#taller-buscar').count()){await p.fill('#taller-buscar','mar');await w(500);await anota('biblioteca: buscando');await p.fill('#taller-buscar','');await w(300);}
  for(const o of ['az','tandas'])if(await toca(`[data-orden="${o}"]`))await anota('biblioteca: orden '+o);
  if(await toca('#taller-grilla [data-jugador]',0)){await toca('#taller-grilla [data-jugador]',1);await anota('biblioteca: dos elegidos');
    if(await toca('[data-ir="tanda"]')){await w(2500);await anota('biblioteca: a la tanda');await p.goto(B+'#/taller');await w(1200);}}
  if(await toca('[data-todos]'))await anota('biblioteca: todos');
  if(await toca('#taller-ninguno'))await anota('biblioteca: ninguno');
  if(await toca('[data-nombrar]')){await w(500);if(await p.locator('#taller-tanda-nombre').count()){await p.fill('#taller-tanda-nombre','Mi tanda');await p.keyboard.press('Enter');}await w(600);await anota('biblioteca: una tanda con nombre');await p.keyboard.press('Escape');await toca('.hoja [data-cerrar]');}
  if(await toca('#taller-compartir')){await w(2500);await anota('biblioteca: compartir');await p.keyboard.press('Escape');await toca('.hoja [data-cerrar]');}
  // desde otro juego: las gráficas del taller en 5, 4, 3, 2, 1
  const usa=await p.evaluate(async()=>{const T=await import('/js/taller.js');const L=T.jugadoresDelTaller();const g=L.length?await T.graficaDelTaller(L[0].id,300):'';return [L.length,Math.round(String(g).length/500),Object.keys(T).sort().join(',')];});sale['desde otro juego']={dom:'',ls:{},fotos:[],lienzos:usa,hash:''};
  sale.errores=err;await c.close();return sale;
}
for(const tam of [[1440,860,false],[393,759,true]]){
  const uno=await pasada(ANTES,tam),dos=await pasada(ANTES,tam),nuevo=await pasada(PU,tam),q=`${tam[0]}×${tam[1]}`;
  const claves=Object.keys(uno).filter(k=>k!=='errores');let firmes=0;const movidos=[];
  for(const k of claves)for(const campo of ['dom','ls','fotos','lienzos','hash']){const a=JSON.stringify(uno[k][campo]),c=JSON.stringify(dos[k]?.[campo]),n=JSON.stringify(nuevo[k]?.[campo]);
    if(a!==c){movidos.push(`${k} (${campo})`);if(process.env.VER&&movidos.length<4){let i=0;while(i<a.length&&a[i]===c?.[i])i++;console.log('  cambia sola:',k,campo,a.slice(Math.max(0,i-100),i+140),'≠',c?.slice(Math.max(0,i-100),i+140));}continue;}
    firmes++;if(a!==n){let i=0;while(i<a.length&&a[i]===n?.[i])i++;ok(`${q} · ${k}: ${campo}, igual`,false,[a.slice(Math.max(0,i-160),i+200),'≠',n?.slice(Math.max(0,i-160),i+200)]);}else ok(`${q} · ${k}: ${campo}, igual`,true);}
  console.log(`${q}: momentos ${claves.length} · comparaciones firmes ${firmes} · cambian solas (no se comparan) ${movidos.length}${movidos.length?': '+movidos.slice(0,6).join(' | '):''}`);console.log('   ',claves.join(' · ').slice(0,1500));
  ok(q+': los mismos momentos en la nueva',JSON.stringify(Object.keys(nuevo).sort())===JSON.stringify(Object.keys(uno).sort()),[Object.keys(uno).filter(k=>!(k in nuevo)),Object.keys(nuevo).filter(k=>!(k in uno))]);
  ok(q+': pasó por el taller entero',claves.length>=20&&uno['la biblioteca con jugadores'].fotos.length>=2,[claves.length,uno['la biblioteca con jugadores']?.fotos]);
  ok(q+': 0 errores en la consola, antes y ahora',uno.errores.length===0&&nuevo.errores.length===0,[uno.errores.slice(0,3),nuevo.errores.slice(0,3)]);
}
console.log(`taller iguales: bien ${bien} · mal ${mal}`);await b.close();
