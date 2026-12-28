import { carteles } from '/tmp/cartel.mjs'; // los carteles de PF Cancha: los acepta, como a los del navegador
// El logo, su línea y los costados salieron de js/camara-pantalla.js a js/camara-logo.js: tiene que andar igual. Hace lo mismo en la
// versión de antes (puerto ANTES) y en la nueva (PU) y compara lo que se ve, lo que se dibuja y lo que queda guardado.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';import { readFileSync } from 'node:fs';import { execSync } from 'node:child_process';
// los dos PNG de prueba: una marca (600 × 200) y uno del tamaño del video, que va a pantalla completa
execSync('mkdir -p /tmp/v16 && cd /tmp/v16 && ffmpeg -v error -y -f lavfi -i "color=c=red:s=600x200" -frames:v 1 marca.png && ffmpeg -v error -y -f lavfi -i "color=c=blue@0.5:s=1080x1920,format=rgba" -frames:v 1 completo.png');
const ANTES=process.env.ANTES||'8765',PU=process.env.PU||'8791';let bien=0,mal=0;const ok=(q,c,d='')=>{c?bien++:(mal++,console.log('  FALLA:',q,typeof d==='string'?d.slice(0,700):JSON.stringify(d)?.slice(0,700)));};
const ronda=JSON.parse(readFileSync('/tmp/t8/todas/categorias-clubes.json','utf8')).ronda;
const b=await chromium.launch();
async function pasada(puerto,[W,H,cel]){
  const B=`http://localhost:${puerto}/index.html`,sale={},err=[];
  const c=await b.newContext({serviceWorkers:'block',viewport:{width:W,height:H},hasTouch:cel,isMobile:cel});const p=await c.newPage();p.on('pageerror',e=>err.push('PAGE '+e.message));p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&err.push(m.text()));p.on('dialog',d=>d.accept()); await carteles(p);
  const w=(ms)=>p.waitForTimeout(ms);await p.goto(B);await w(300);await p.evaluate(async(r)=>{await(await import('/js/rondas.js')).guardarRonda(r,null);},ronda);
  await p.goto(B+`#/rondas/${ronda.id}/camara`);await p.waitForSelector('#cam-archivo',{state:'attached'});await p.setInputFiles('#cam-archivo','/tmp/vert.mp4');await p.waitForSelector('#cam-pedazo',{state:'attached',timeout:60000});await w(2000);
  const foto=()=>p.evaluate(async(id)=>{const limpio=(t)=>t.replace(/blob:[^"')\s]+/g,'blob').replace(/localhost:\d+/g,'localhost').replace(/logo:marca:[A-Za-z0-9_-]+/g,'logo:marca:X').replace(/data:image\/[a-z]+;base64,[A-Za-z0-9+/=]+/g,(x)=>`data(${x.length})`);
    const lienzo=(c)=>{if(!c||!c.width)return null;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let h=7;for(let i=0;i<d.length;i+=53)h=(h*31+d[i])>>>0;return [c.width,c.height,h];};
    const M=await import('/js/rondas.js'),r=await M.leerRonda(id),cam=r.camara??{};
    return {logo:[...document.querySelectorAll('.cam-logo-lado')].map(x=>limpio(x.outerHTML)),raya:limpio(document.getElementById('cam-raya')?.outerHTML??''),clases:document.querySelector('.cam-pagina').className,
      lienzo:lienzo(document.getElementById('cam-logo')),guardado:limpio(JSON.stringify([cam.logo,cam.logoTam,cam.raya,cam.costados,localStorage.getItem('pfc:camara:logo'),localStorage.getItem('pfc:camara:linea'),localStorage.getItem('pfc:camara:costados')])),
      fotos:(await M.fotosQueEmpiezan('logo:')).map(f=>limpio(f.clave)+'|'+(f.nombre??'')+'|'+String(f.foto).length).sort()};},ronda.id);
  const toca=async(sel)=>{await p.evaluate((sel)=>document.querySelector(sel).click(),sel);await w(700);};
  const anota=async(q)=>{await w(500);sale[q]=await foto();};
  if(cel&&await p.locator('[data-ir="mas"]').count())await toca('[data-ir="mas"]');
  await anota('al abrir');
  await toca('[data-logo=""]');await anota('sin logo');
  await toca('[data-logo="logo:pf"]');await anota('el de Punto Fútbol');
  await p.setInputFiles('input[data-sube="marca"]','/tmp/v16/marca.png');await w(2500);await anota('una marca subida');
  await p.evaluate(()=>{const x=document.querySelector('[data-barra="logo"]');x.value='130';x.dispatchEvent(new Event('input',{bubbles:true}));x.dispatchEvent(new Event('change',{bubbles:true}));});await anota('la marca al 130 %');
  await toca('[data-cam="raya"]');await anota('sin la línea del logo');await toca('[data-cam="raya"]');await anota('con la línea de nuevo');
  await toca('[data-cam="costados"]');await anota('los costados, al revés');await toca('[data-cam="costados"]');await anota('los costados, como estaban');
  // arrastrar la línea del logo
  {const q=await p.locator('#cam-raya').boundingBox();sale.hayRaya=Boolean(q);if(q){await p.mouse.move(q.x+q.width/2,q.y+q.height/2);await p.mouse.down();await p.mouse.move(q.x+q.width/2,q.y+q.height/2+40,{steps:4});await p.mouse.up();}await anota('la línea, arrastrada');
   if(await p.locator('[data-cam="raya-cero"]').count()){await toca('[data-cam="raya-cero"]');await anota('la línea, a su lugar');}}
  await p.setInputFiles('input[data-sube="marca"]','/tmp/v16/completo.png');await w(2500);await anota('un PNG de pantalla completa');
  await toca('[data-cam="borrar-logo"]');await w(800);await anota('borrada esa marca');
  await p.reload();await p.waitForSelector('#cam-archivo',{state:'attached'});await p.setInputFiles('#cam-archivo','/tmp/vert.mp4');await p.waitForSelector('#cam-pedazo',{state:'attached',timeout:60000});await w(2000);if(cel&&await p.locator('[data-ir="mas"]').count())await toca('[data-ir="mas"]');await anota('al volver a entrar');
  sale.errores=err;await c.close();return sale;
}
for(const tam of [[1440,760,false],[393,759,true]]){
  const antes=await pasada(ANTES,tam),ahora=await pasada(PU,tam),q=`${tam[0]}×${tam[1]}`;
  const claves=Object.keys(antes).filter(k=>antes[k]&&typeof antes[k]==='object'&&'logo' in antes[k]);
  for(const k of claves)for(const campo of ['logo','raya','clases','lienzo','guardado','fotos'])ok(`${q} · ${k}: ${campo}, igual`,JSON.stringify(antes[k][campo])===JSON.stringify(ahora[k]?.[campo]),[JSON.stringify(antes[k][campo]).slice(0,300),'≠',JSON.stringify(ahora[k]?.[campo])?.slice(0,300)]);
  const G=(k)=>ahora[k];console.log(q,'momentos:',claves.length,'· lienzo del logo',G('el de Punto Fútbol').lienzo,'· guardado',G('la marca al 130 %').guardado.slice(0,160));
  ok(q+': pasó por todos los momentos',claves.length>=12,claves);
  ok(q+': sin logo no dibuja nada y con logo, sí',JSON.stringify(G('sin logo').lienzo)!==JSON.stringify(G('el de Punto Fútbol').lienzo),[G('sin logo').lienzo,G('el de Punto Fútbol').lienzo]);
  ok(q+': la marca queda guardada en el equipo y se borra',G('una marca subida').fotos.length===G('al abrir').fotos.length+1&&G('borrada esa marca').fotos.length===G('un PNG de pantalla completa').fotos.length-1,[G('al abrir').fotos,G('una marca subida').fotos,G('borrada esa marca').fotos]);
  ok(q+': el tamaño cambia lo que se dibuja y queda guardado',/1\.3/.test(G('la marca al 130 %').guardado)&&JSON.stringify(G('la marca al 130 %').lienzo)!==JSON.stringify(G('una marca subida').lienzo),G('la marca al 130 %').guardado);
  ok(q+': la línea se saca y se pone',G('sin la línea del logo').guardado!==G('con la línea de nuevo').guardado);
  ok(q+': los costados se sacan y se ponen',G('los costados, al revés').guardado!==G('los costados, como estaban').guardado);
  ok(q+': al volver a entrar queda lo último',G('al volver a entrar').guardado===G('borrada esa marca').guardado,[G('al volver a entrar').guardado,G('borrada esa marca').guardado]);
  ok(q+': 0 errores en la consola, antes y ahora',antes.errores.length===0&&ahora.errores.length===0,[antes.errores,ahora.errores]);
}
console.log(`logo: bien ${bien} · mal ${mal}`);await b.close();
