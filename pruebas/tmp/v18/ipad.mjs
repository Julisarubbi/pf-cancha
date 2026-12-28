// El iPad (PF, 25/12/2026): acostado va el diseño ancho, el de la compu; parado, la columna del celular más ancha. Y nada de eso cambia el
// celular ni la compu: ahí las pantallas tienen que salir idénticas, píxel por píxel, a la versión de antes (puerto ANTES).
// Si el cambio es justamente al diseño, VECES=1: lista las pantallas distintas sin volver a mirar seis veces cada una.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';import { readFileSync, readdirSync } from 'node:fs';import { createHash } from 'node:crypto';
const ANTES=process.env.ANTES||'8765',PU=process.env.PU||'8791';const VECES=+(process.env.VECES||6);const PARTE=process.env.PARTE||''; /* PARTE=1, 2, 3 o 4: solo ese tamaño del celular o la compu; PARTE=ipad: solo el iPad (así GitHub las corre a la vez) */let bien=0,mal=0;const ok=(q,c,d='')=>{c?bien++:(mal++,console.log('  FALLA:',q,typeof d==='string'?d.slice(0,500):JSON.stringify(d)?.slice(0,500)));};
const rondas=readdirSync('/tmp/t8/todas').filter(f=>f.endsWith('.json')).map(f=>{const d=JSON.parse(readFileSync('/tmp/t8/todas/'+f,'utf8'));return d.ronda??d;});
const RUTAS=['#/','#/editar','#/rondas','#/taller','#/club/celeste-y-blanca','#/falta','#/juntos','#/formacion','#/campeones','#/cuenta','#/categorias/clubes','#/categorias/jugadores','#/duelos','#/parejas','#/calificar','#/escala','#/escala/mejor','#/piramide','#/grilla','#/ideal','#/panyqueso','#/censo','#/versus','#/efectos','#/respaldo','#/papelera','#/reporte','#/svsq/celeste-y-blanca','#/carrera/celeste-y-blanca','#/transferencias/celeste-y-blanca','#/top/celeste-y-blanca',...rondas.slice(0,13).map(r=>'#/rondas/'+r.id)];
const b=await chromium.launch();
async function pasada(puerto,{W,H,dedo},cada){const B=`http://localhost:${puerto}/index.html`;const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:W,height:H},hasTouch:dedo,isMobile:dedo,deviceScaleFactor:1});const p=await ctx.newPage();const err=[];p.on('pageerror',e=>err.push(String(e).slice(0,140)));
  await p.addInitScript(()=>{const F=Date;const fijo=new F('2026-12-25T15:00:00Z').getTime();Date.now=()=>fijo;});
  await p.goto(B);await p.waitForTimeout(500);await p.evaluate(async(L)=>{const M=await import('/js/rondas.js');for(const r of L)await M.guardarRonda(r,null);},rondas);
  const sale={};for(const h of RUTAS){await p.goto(B+'#/x');await p.goto(B+h);await p.waitForTimeout(800);sale[h]=await cada(p);}
  sale.errores=err;await ctx.close();return sale;}
// 1. el celular y la compu, idénticos a antes
const foto=async(p)=>{await p.evaluate(()=>document.fonts.ready);const a=await p.screenshot({animations:'disabled',caret:'hide'});return createHash('md5').update(a).digest('hex');};
// La huella de una pantalla ya quieta: con las imágenes cargadas y dos fotos seguidas iguales. Con una espera fija, en una máquina
// cargada (o con el celular acostado, que tarda más en acomodarse) la misma pantalla salía de dos maneras y no se podía comparar:
// el 28/12/2026, 18 de 44 con el celular acostado.
const huella=async(p)=>{await p.waitForFunction(()=>[...document.images].every(i=>i.complete),null,{timeout:8000}).catch(()=>{});let antes='';for(let i=0;i<10;i++){const x=await foto(p);if(x===antes)return x;antes=x;await p.waitForTimeout(300);}return antes;};
async function unaSola(puerto,{W,H,dedo},h){const B=`http://localhost:${puerto}/index.html`;const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:W,height:H},hasTouch:dedo,isMobile:dedo,deviceScaleFactor:1});const p=await ctx.newPage();
  await p.addInitScript(()=>{const fijo=new Date('2026-12-25T15:00:00Z').getTime();Date.now=()=>fijo;});await p.goto(B);await p.waitForTimeout(400);await p.evaluate(async(L)=>{const M=await import('/js/rondas.js');for(const r of L)await M.guardarRonda(r,null);},rondas);
  await p.goto(B+'#/x');await p.goto(B+h);await p.waitForTimeout(1500);const x=await huella(p);await ctx.close();return x;}
for(const [nombre,t] of [['el celular parado (393 × 759)',{W:393,H:759,dedo:true}],['el celular acostado (852 × 393)',{W:852,H:393,dedo:true}],['la Mac (1152 × 560)',{W:1152,H:560,dedo:false}],['la Mac (1440 × 760)',{W:1440,H:760,dedo:false}]].filter((_,i)=>!PARTE||PARTE===String(i+1))){
  const a=await pasada(ANTES,t,huella),a2=await pasada(ANTES,t,huella),n=await pasada(PU,t,huella);let firmes=0,distintas=[];
  for(const h of RUTAS){if(h==='#/reporte'||a[h]!==a2[h])continue;firmes++;if(a[h]===n[h])continue; // «Reportar un problema» muestra la versión, que cambia en cada subida
    // puede ser una imagen que tardó en cargar: se mira de nuevo esa pantalla sola, con más tiempo, hasta seis veces
    // o una pantalla que cambia sola de una vez a otra (el sorteo de «¿Se va o se queda?»): alcanza con que una de las de antes sea igual a una de las nuevas
    const viejas=new Set([a[h]]),nuevas=new Set([n[h]]);let igual=false;for(let i=0;i<VECES&&!igual;i++){viejas.add(await unaSola(ANTES,t,h));nuevas.add(await unaSola(PU,t,h));igual=[...nuevas].some(x=>viejas.has(x));}if(!igual)distintas.push(h);}
  ok(`${nombre}: ${firmes} pantallas idénticas a antes, píxel por píxel`,distintas.length===0&&firmes>=30,[firmes,distintas]);ok(`${nombre}: 0 errores`,n.errores.length===0,n.errores);console.log(`${nombre}: ${firmes} de ${RUTAS.length} pantallas comparadas, ${distintas.length} distintas`);}
// 2. el iPad
const medir=(p)=>p.evaluate(()=>{const W=innerWidth,app=document.getElementById('app'),pag=app.querySelector('.pagina, .cancha')??app.firstElementChild,r=pag?.getBoundingClientRect();
  const tapado=(x)=>{for(let q=x.parentElement;q&&q!==document.body;q=q.parentElement){const o=getComputedStyle(q);if(o.overflowX!=='visible')return true;}return false;};
  const fuera=[...app.querySelectorAll('button,a,input,select,canvas,video,h1,h2,p,img')].filter(x=>{const q=x.getBoundingClientRect();return q.width>0&&q.height>0&&(q.right>W+1||q.left<-1)&&!tapado(x);}).length;
  const apretados=[...app.querySelectorAll('h1,h2,h3,p,span')].filter(x=>{if(x.children.length)return false;const t=x.textContent.trim();if(t.length<8)return false;const q=x.getBoundingClientRect();if(!q.width)return false;const lh=parseFloat(getComputedStyle(x).lineHeight)||parseFloat(getComputedStyle(x).fontSize)*1.3;return q.height>lh*4.6&&q.width<100;}).length;
  return {col:r?Math.round(r.width):0,desborda:document.documentElement.scrollWidth-W,fuera,apretados,giro:document.body.dataset.giro||''};});
for(const [nombre,t,anchoInicio,minimo] of [['el iPad acostado (1180 × 820)',{W:1180,H:820,dedo:true},1180,480],['el iPad Pro acostado (1210 × 834)',{W:1210,H:834,dedo:true},1210,480],['el iPad grande acostado (1366 × 1024)',{W:1366,H:1024,dedo:true},1280,480],['el iPad parado (820 × 1180)',{W:820,H:1180,dedo:true},720,720],['el iPad Pro parado (834 × 1210)',{W:834,H:1210,dedo:true},720,720]].filter(()=>!PARTE||PARTE==='ipad')){
  const m=await pasada(PU,t,medir),v=await pasada(ANTES,t,medir);const L=RUTAS.map(h=>[h,m[h]]);
  ok(`${nombre}: el inicio ocupa ${anchoInicio}`,m['#/'].col===anchoInicio,m['#/']);// (el 25/12/2026, contra la versión de antes del arreglo, acá se comprobaba además que el inicio quedaba en 480)
  ok(`${nombre}: ninguna pantalla más angosta que ${minimo}`,L.every(([,x])=>x.col>=minimo),L.filter(([,x])=>x.col<minimo).map(([h,x])=>[h,x.col]));
  ok(`${nombre}: nada se sale de la pantalla`,L.every(([,x])=>x.desborda<=1&&x.fuera===0),L.filter(([,x])=>x.desborda>1||x.fuera).map(([h,x])=>[h,x.desborda,x.fuera]));
  ok(`${nombre}: ningún texto apretado en una columna finita`,L.every(([,x])=>x.apretados===0),L.filter(([,x])=>x.apretados).map(([h,x])=>[h,x.apretados]));
  ok(`${nombre}: nada girado`,L.every(([,x])=>!x.giro));ok(`${nombre}: 0 errores`,m.errores.length===0,m.errores);
  const anchas=L.filter(([,x])=>x.col>=1000).length;console.log(`${nombre}: inicio ${m['#/'].col} (antes ${v['#/'].col}) · ${anchas} de ${L.length} pantallas a lo ancho`);}
console.log(`ipad: bien ${bien} · mal ${mal}`);await b.close();
