import { carteles } from '/tmp/cartel.mjs'; // los carteles de PF Cancha: los acepta, como a los del navegador
// barrer.mjs <etiqueta> <ancho> <alto> [puerto]: recorre las pantallas en ese tamaño, con el dedo (como un iPad), saca una foto de cada una y avisa lo que se sale o se pisa
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const [,,etq,W,H,puerto='8791']=process.argv,B=`http://localhost:${puerto}/index.html`;
const b=await chromium.launch();const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:+W,height:+H},hasTouch:true,isMobile:true,deviceScaleFactor:1,userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15'});
const p=await ctx.newPage();const err=[];p.on('pageerror',e=>err.push(String(e)));p.on('dialog',d=>d.accept()); await carteles(p);const w=(ms)=>p.waitForTimeout(ms);
await p.goto(B);await w(600);
// las rondas de muestra, para ver Rondas
const rondas=readdirSync('/tmp/t8/todas').filter(f=>f.endsWith('.json')).map(f=>{const d=JSON.parse(readFileSync('/tmp/t8/todas/'+f,'utf8'));return d.ronda??d;});
await p.evaluate(async(L)=>{const M=await import('/js/rondas.js');for(const r of L)await M.guardarRonda(r,null);},rondas);
const rutas=new Set(['#/']);await p.goto(B+'#/');await w(700);
for(const h of await p.$$eval('a[href^="#/"]',xs=>xs.map(x=>x.getAttribute('href'))))rutas.add(h);
const clubes=[...rutas].filter(h=>h.startsWith('#/club/')).slice(0,1);for(const c of clubes){await p.goto(B+c);await w(600);for(const h of await p.$$eval('a[href^="#/"]',xs=>xs.map(x=>x.getAttribute('href'))))rutas.add(h);}
for(const h of [...rutas].filter(h=>h.startsWith('#/club/')).slice(1))rutas.delete(h);
for(const r of rondas.slice(0,20))rutas.add('#/rondas/'+r.id);
for(const h of (process.env.MAS??'').split(',').filter(Boolean))rutas.add(h);
const informe=[];let n=0;
const mirar=async(h,nombre)=>{const m=await p.evaluate(()=>{const W=innerWidth,app=document.getElementById('app');const fuera=[...app.querySelectorAll('*')].filter(x=>{const r=x.getBoundingClientRect();return r.width>0&&r.height>0&&(r.right>W+1||r.left<-1)&&getComputedStyle(x).position!=='fixed'&&!x.closest('[style*="overflow"]')&&!(()=>{for(let q=x.parentElement;q&&q!==app;q=q.parentElement){const o=getComputedStyle(q).overflowX;if(o==='auto'||o==='scroll'||o==='hidden')return true;}return false;})();}).slice(0,3).map(x=>x.tagName+'.'+String(x.className).slice(0,30));
  const apretados=[...app.querySelectorAll('h1,h2,h3,p,button,a,span,label')].filter(x=>{if(!x.childNodes.length||[...x.children].length)return false;const t=x.textContent.trim();if(t.length<6)return false;const r=x.getBoundingClientRect();if(!r.width||!r.height)return false;const lh=parseFloat(getComputedStyle(x).lineHeight)||parseFloat(getComputedStyle(x).fontSize)*1.3;return r.height>lh*3.6&&r.width<110;}).slice(0,4).map(x=>x.textContent.trim().slice(0,24));
  const cortados=[...app.querySelectorAll('button,a.boton,.boton')].filter(x=>x.scrollWidth>x.clientWidth+2&&x.clientWidth>0).slice(0,3).map(x=>x.textContent.trim().slice(0,24));
  const pag=app.querySelector('.pagina, .cancha, main')??app.firstElementChild;const r=pag?.getBoundingClientRect();
  return {ancho:r?Math.round(r.width):0,desborda:document.documentElement.scrollWidth-W,fuera,apretados,cortados,alto:document.documentElement.scrollHeight};});
  n++;const arch=`/tmp/v18/s/${etq}-${String(n).padStart(2,'0')}.png`;await p.screenshot({path:arch});informe.push({n,h:nombre??h,...m});};
for(const h of rutas){await p.goto(B+'#/x');await p.goto(B+h);await w(900);await mirar(h);}
writeFileSync(`/tmp/v18/${etq}.json`,JSON.stringify({informe,err},null,1));
for(const x of informe)console.log(String(x.n).padStart(2),x.h.padEnd(26).slice(0,26),'col',String(x.ancho).padStart(4),x.desborda>1?'DESBORDA '+x.desborda:'',x.fuera.length?'FUERA '+x.fuera.join(' '):'',x.apretados.length?'APRETADO '+x.apretados.join(' | '):'',x.cortados.length?'CORTADO '+x.cortados.join(' | '):'');
console.log('errores',err.length,err.slice(0,3));await b.close();
