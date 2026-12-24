import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const B='http://localhost:8791/index.html';let bien=0,mal=0;const ok=(q,c,d='')=>{c?bien++:(mal++,console.log('MAL',q,JSON.stringify(d)));};
const b=await chromium.launch();const nueva=async()=>{const p=await(await b.newContext({serviceWorkers:'block',viewport:{width:390,height:844}})).newPage();p.on('pageerror',e=>ok('error',false,e.stack));await p.goto(B);await p.waitForTimeout(600);return p;};
const u=(c,n)=>encodeURI(`escudos-pf/${c}/${n}.webp`);
const E={id:'pzz',nombre:'Clásicos',parejas:[{id:'a',a:u('Argentina','BOCA JUNIORS'),b:u('Argentina','RIVER')},{id:'b',a:u('Italia','INTER'),b:u('Italia','MILAN')},{id:'x',a:'nada',b:'nada'}],orden:['b','a'],titulo:'sale',texto:'¿Cuál?',fecha:1e12};
const p=await nueva();
const r=await p.evaluate(async(E)=>{localStorage['pfc:parejas:ediciones']=JSON.stringify([E]);localStorage['pfc:parejas:usadas']=JSON.stringify([[E.parejas[0].a,E.parejas[0].b]]);const R=await import('/js/respaldo.js');const x=await R.armarRespaldo();const blob=x.blob??x.archivo??x;return {t:await(blob.text?.()??JSON.stringify(blob)),k:Object.keys(x??{})};},E);
ok('está en el respaldo',r.t.includes('pfc:parejas:ediciones'),r.k);
const q=await nueva();
const s=await q.evaluate(async(t)=>{const S=await import('/js/sumar-respaldo.js');const f=new File([t],'r.json',{type:'application/json'});const a=await S.abrirRespaldo(f,()=>{});const plan=await S.planDeSuma(a,()=>{});await S.sumarPlan(plan,()=>{});const uno=localStorage['pfc:parejas:ediciones'],us=localStorage['pfc:parejas:usadas'];const p2=await S.planDeSuma(await S.abrirRespaldo(f,()=>{}),()=>{});await S.sumarPlan(p2,()=>{});return {uno,us,dos:localStorage['pfc:parejas:ediciones']};},r.t);
const L=JSON.parse(s.uno??'[]');ok('se suma',L.length===1&&L[0].parejas.length>=2&&L[0].orden.join()==='b,a'&&L[0].titulo==='sale',L);ok('las usadas también',JSON.parse(s.us??'[]').length===1);ok('dos veces no duplica',JSON.parse(s.dos).length===1);
await q.goto(B+'#/parejas/pzz');await q.waitForTimeout(800);ok('la foto que no existe se saca',await q.locator('.contador b').innerText()==='2');
// Rondas: traer lo de la edición y todos los tamaños de salida
const o=await q.evaluate(async()=>{const J=await import('/js/juegos-ronda.js'),P=await import('/js/parejas-video.js'),ed=JSON.parse(localStorage['pfc:parejas:ediciones'])[0];
const r={juego:'parejas',edicion:'pzz',parejas:ed.parejas.slice(0,2).map(x=>({...x,a:x.b,b:x.a})),orden:[1,0],titulo:'chico',texto:'',entra:1,aciertos:[{k:1,cat:0,momento:4},{k:0,cat:2,momento:6}],fin:7,eventos:[]};const j=J.juegoDe(r);const n=await j.aspecto.de(r);await j.preparar(r);
const m=(t,W,H,fondo)=>{const c=Object.assign(document.createElement('canvas'),{width:W,height:H}),x=c.getContext('2d',{willReadFrequently:true});j.dibujar(x,t,r,r.aciertos,{fondo});const d=x.getImageData(0,0,W,H).data;let v=0,g=0;for(let i=0;i<d.length;i+=4){if(d[i+3]>240)v++;if(d[i+3]>225&&d[i+3]<243&&Math.abs(d[i]-d[i+1])<3&&Math.abs(d[i]-d[i+2])<3&&d[i]>3)g++;}return[v,g,d[0],d[1],d[2],d[3]];};
return{n,antes:m(.5,1080,1920,false),entrando:m(.8,1080,1920,false),puesto:m(1,1080,1920,false),fin:m(9,1080,1920,false),mag:m(1,2160,3840,true),dur:j.duracion(r)};});
ok('trae de la edición',o.n.titulo==='sale'&&/BOCA/.test(o.n.parejas[0].a)&&!('orden' in o.n),o.n);ok('antes no hay nada',o.antes[0]===0);ok('al arrancar, todo',o.puesto[0]>10000);ok('el que pierde, en gris',o.fin[1]>1500,o.fin);ok('magenta',o.mag.slice(2).join()==='255,0,255,255',o.mag);ok('dura',o.dur===9.4,o.dur);
console.log(`bien ${bien} · mal ${mal}`);await b.close();
