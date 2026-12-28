import { carteles } from '/tmp/cartel.mjs'; // los carteles de PF Cancha: los acepta, como a los del navegador
// Las reglas de cada juego que estaban en la pantalla de Rondas pasaron a su adaptador (js/juegos-ronda.js): la pantalla tiene que quedar
// igual. Hace lo mismo en la versión de antes (puerto ANTES) y en la nueva (puerto PU) y compara lo que se ve y lo que queda guardado.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';import { readFileSync, readdirSync } from 'node:fs';
const ANTES=process.env.ANTES||'8770',PU=process.env.PU||'8791';let bien=0,mal=0;const ok=(q,c,d='')=>{c?bien++:(mal++,console.log('  FALLA:',q,typeof d==='string'?d.slice(0,700):JSON.stringify(d)?.slice(0,700)));};
const rondas=[...readdirSync('/tmp/t8/todas').map(f=>'/tmp/t8/todas/'+f),...readdirSync('/tmp/fo/ron2').map(f=>'/tmp/fo/ron2/'+f)].filter(f=>f.endsWith('.json')).sort().map(f=>{const d=JSON.parse(readFileSync(f,'utf8'));return [f.split('/').pop().replace('.json',''),d.ronda??d];});
const b=await chromium.launch();
async function pasada(puerto){
  const B=`http://localhost:${puerto}/index.html`,sale={},err=[];
  const c=await b.newContext({serviceWorkers:'block',viewport:{width:1280,height:800}});const p=await c.newPage();p.on('pageerror',e=>err.push('PAGE '+e.message));p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&err.push(m.text()));p.on('dialog',d=>d.accept()); await carteles(p);
  const w=(ms)=>p.waitForTimeout(ms);await p.goto(B);await w(400);
  await p.evaluate(async(L)=>{const M=await import('/js/rondas.js');for(const r of L)await M.guardarRonda(r,null);},rondas.map(x=>x[1]));
  // lo que se ve: la página entera, sin lo que cambia de una vez a la otra
  const dom=()=>p.evaluate(()=>{const limpio=(t)=>t.replace(/blob:[^"')\s]+/g,'blob').replace(/localhost:\d+/g,'localhost').replace(/data:image\/[a-z]+;base64,[A-Za-z0-9+/=]+/g,(x)=>`data(${x.length})`);return limpio(document.getElementById('app').innerHTML);});
  // lo que queda guardado: la ronda, las fotos del celular y el encuadre recordado
  const guardado=(id)=>p.evaluate(async(id)=>{const M=await import('/js/rondas.js');const corto=(v)=>typeof v==='string'&&v.length>200?`texto(${v.length}:${[...v].reduce((h,ch,i)=>i%7?h:(h*31+ch.charCodeAt(0))>>>0,7)})`:v;const pasa=(o,k)=>k==='fecha'?'fecha':Array.isArray(o)?o.map((x)=>pasa(x)):o&&typeof o==='object'?Object.fromEntries(Object.entries(o).sort(([a],[z])=>a<z?-1:1).map(([q,x])=>[q,pasa(x,q)])):corto(o);
    const fotos=(await M.fotosQueEmpiezan('')).map(pasa).sort((a,z)=>a.clave<z.clave?-1:1);return {ronda:pasa(await M.leerRonda(id)),fotos,encuadres:[localStorage.getItem('pfc:categorias:encuadre'),localStorage.getItem('pfc:encuadres')]};},id);
  const abrir=async(id)=>{await p.goto(B+'#/rondas');await w(150);await p.goto(B+'#/rondas/'+encodeURIComponent(id));await p.waitForSelector('#ronda-fotos',{state:'attached',timeout:20000});await w(1200);};
  const foto=async(sel)=>{const [fc]=await Promise.all([p.waitForEvent('filechooser',{timeout:8000}),p.evaluate((sel)=>document.querySelector(sel).click(),sel)]);await fc.setFiles('/tmp/f343/cara.jpg');await w(2500);};
  const toca=async(sel)=>{await p.evaluate((sel)=>document.querySelector(sel).click(),sel);await w(500);};
  const campo=async(c,v)=>{await p.evaluate(([c,v])=>{const x=document.querySelector(`[data-campo="${c}"]`);if(x.type==='checkbox'){x.checked=v;}else x.value=String(v);x.dispatchEvent(new Event('input',{bubbles:true}));x.dispatchEvent(new Event('change',{bubbles:true}));},[c,v]);await w(700);};
  const anota=async(q,id)=>{sale[q]={dom:await dom(),...(id?await guardado(id):{})};};
  // 1. cada ronda, como se abre, y en cada pestaña
  for(const [n,r] of rondas){await abrir(r.id);await anota(n+': al abrir');for(const t of await p.evaluate(()=>[...document.querySelectorAll('[data-tab]')].map(x=>x.dataset.tab))){await toca(`[data-tab="${t}"]`);await anota(`${n}: pestaña ${t}`);}}
  const id=(n)=>rondas.find(x=>x[0]===n)[1].id;
  // 2. la grilla con RESPONDIÓ: los jugadores de más, sus gráficas, el woosh, las filas y el tamaño
  {const g=id('grilla-pais');await abrir(g);const k=rondas.find(x=>x[0]==='grilla-pais')[1].aciertos.findIndex(a=>a.cat===0);sale.cual=k;
   await toca(`[data-sel="${k}"]`);await anota('grilla: elegida la respuesta',g);
   await toca('[data-extra="otro:aca"]');await anota('grilla: nombró a otro',g);
   await toca('[data-extra="otro2:aca"]');await anota('grilla: nombró a un tercero',g);
   const it=await p.evaluate(()=>document.querySelector('[data-foto-cual="3"]')?.dataset.foto??null);sale.item=it;
   await foto(`[data-foto="${it}"][data-foto-cual="3"]`);await anota('grilla: la gráfica del otro',g);
   await foto(`[data-foto="${it}"][data-foto-cual="4"]`);await anota('grilla: la gráfica del tercero',g);
   await foto(`[data-foto="${it}"][data-foto-cual="2"]`);await anota('grilla: la gráfica de la respuesta',g);
   await foto(`[data-foto="${it}"]:not([data-foto-cual])`);await anota('grilla: la gráfica de antes',g);
   await toca(`[data-sel="${k}"]`).catch(()=>{});if(!(await p.locator('[data-extra="otro:solo"]').count()))await toca(`[data-sel="${k}"]`);
   await toca('[data-extra="otro:solo"]');await anota('grilla: no nombró a otro (se van los dos)',g);
   await campo('wooshCrece',true);await anota('grilla: woosh cuando crece',g);await campo('wooshCrece',false);await anota('grilla: woosh sin eso',g);
   await campo('woosh',3);await campo('filas',2);await anota('grilla: 2 filas',g);await campo('escala',90);await campo('posY',40);await anota('grilla: tamaño y altura',g);}
  // 3. la grilla de SÍ o NO: la del SÍ
  {const g=id('grilla');await abrir(g);const sel='[data-foto-cual="2"]';if(await p.locator(sel).count()){const it=await p.evaluate(()=>document.querySelector('[data-foto-cual="2"]').dataset.foto);await foto(`[data-foto="${it}"][data-foto-cual="2"]`);}await anota('grilla sí o no: la del SÍ',g);}
  // 4. Mejor o peor: la foto se arma con su aro; con y sin nombre
  {const g=id('escala-mejor');await abrir(g);await foto('[data-foto="0"]');await anota('mejor o peor: una foto',g);await toca('[data-nombres-ronda="no"]');await w(1500);await anota('mejor o peor: sin nombre',g);await toca('[data-nombres-ronda="si"]');await w(1500);await anota('mejor o peor: con nombre',g);await campo('escala',110);await anota('mejor o peor: tamaño',g);}
  // 5. Más grande o más chico, la pirámide y Leyenda, Ídolo, Crack
  {const g=id('piramide');await abrir(g);sale.piramide=await p.evaluate(()=>[...document.querySelectorAll('#ronda-fotos [data-foto]')].map(x=>x.dataset.foto));if(sale.piramide.length)await foto(`#ronda-fotos [data-foto="${sale.piramide[0]}"]`);await anota('pirámide: una gráfica',g);await campo('escala',95);await anota('pirámide: tamaño',g);}
  {const g=id('categorias-jugadores');await abrir(g);await foto('[data-foto="0"]');await anota('leyenda: una foto',g);await campo('woosh',-2);await anota('leyenda: woosh',g);}
  {const g=id('categorias-clubes');await abrir(g);await campo('escala',85);await anota('grande, mediano, chico: tamaño',g);}
  // 6. los que no son de esos: la foto va a la carrera, y el tamaño, al suyo
  for(const n of ['carrera','falta','campeones','panyqueso']){const g=id(n);await abrir(g);if(await p.locator('[data-foto="0"]').count())await foto('[data-foto="0"]');if(await p.locator('[data-campo="escala"]').count())await campo('escala',88);await anota(n+': foto y tamaño',g);}
  sale.errores=err;await c.close();return sale;
}
const antes=await pasada(ANTES),ahora=await pasada(PU);
const claves=Object.keys(antes).filter(k=>typeof antes[k]==='object'&&antes[k]&&'dom' in antes[k]);
console.log('momentos comparados:',claves.length,'· respuesta',antes.cual,'· item',antes.item,'· pirámide',antes.piramide);
for(const k of claves){const a=antes[k],n=ahora[k];
  if(a.dom!==n?.dom){let i=0;while(i<a.dom.length&&a.dom[i]===n?.dom[i])i++;ok(k+': se ve igual',false,[a.dom.slice(Math.max(0,i-120),i+160),'≠',n?.dom.slice(Math.max(0,i-120),i+160)]);}else ok(k+': se ve igual',true);
  if('ronda' in a){for(const q of ['ronda','fotos','encuadres'])ok(`${k}: ${q}, igual`,JSON.stringify(a[q])===JSON.stringify(n?.[q]),[JSON.stringify(a[q]).slice(0,300),'≠',JSON.stringify(n?.[q]).slice(0,300)]);}}
// que la prueba haya pasado por lo que tiene que pasar
const G=(q)=>ahora[q];
ok('en la grilla se sumaron el otro y el tercero',Number.isFinite(G('grilla: nombró a un tercero').ronda.aciertos[ahora.cual].otro)&&Number.isFinite(G('grilla: nombró a un tercero').ronda.aciertos[ahora.cual].otro2),G('grilla: nombró a un tercero').ronda.aciertos[ahora.cual]);
ok('y sin el otro se va también el tercero',!('otro' in G('grilla: no nombró a otro (se van los dos)').ronda.aciertos[ahora.cual])&&!('otro2' in G('grilla: no nombró a otro (se van los dos)').ronda.aciertos[ahora.cual]),G('grilla: no nombró a otro (se van los dos)').ronda.aciertos[ahora.cual]);
const itG=G('grilla: la gráfica de antes').ronda.items[Number(ahora.item)];ok('las cuatro gráficas de ese quedaron en la ronda',['src','src2','src3','src4'].every(q=>/^texto\(/.test(itG[q]))&&!itG.sinFoto,Object.keys(itG));
ok('woosh cuando crece: se prende y se apaga',G('grilla: woosh cuando crece').ronda.wooshCrece===true&&!G('grilla: woosh sin eso').ronda.wooshCrece,[G('grilla: woosh cuando crece').ronda.wooshCrece,G('grilla: woosh sin eso').ronda.wooshCrece,'wooshCrece' in G('grilla: woosh sin eso').ronda]);
ok('las filas quedan',G('grilla: 2 filas').ronda.filas===2&&G('grilla: 2 filas').ronda.woosh===3);
ok('el tamaño de los cuatro formatos va al encuadre que comparten',/"escala":0.85/.test(G('grande, mediano, chico: tamaño').encuadres[0]??''),G('grande, mediano, chico: tamaño').encuadres);
ok('y el de los otros juegos, al suyo',/panyqueso/.test(G('panyqueso: foto y tamaño').encuadres[1]??''),G('panyqueso: foto y tamaño').encuadres);
ok('mejor o peor: la foto quedó armada',/^texto\(/.test(G('mejor o peor: una foto').ronda.items[0].src)&&!G('mejor o peor: una foto').ronda.items[0].sinFoto);
ok('0 errores en la consola, antes y ahora',antes.errores.length===0&&ahora.errores.length===0,[antes.errores,ahora.errores]);
console.log(`iguales: bien ${bien} · mal ${mal}`);await b.close();
