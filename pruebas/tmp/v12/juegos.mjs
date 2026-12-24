import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';import fs from 'fs';
const B=`http://localhost:${process.env.PU??8791}/index.html`;let bien=0,mal=0;const ok=(q,c,d='')=>{c?bien++:(mal++,console.log('MAL',q,JSON.stringify(d)));};const b=await chromium.launch();
const vistos=new Set();for(const dir of ['/tmp/t8/todas','/tmp/fo/ron2'])for(const f of fs.readdirSync(dir).filter(x=>x.endsWith('.json'))){const R0=JSON.parse(fs.readFileSync(`${dir}/${f}`,'utf8')).ronda;if(!R0||vistos.has(R0.juego))continue;vistos.add(R0.juego);const q=(t)=>`${R0.juego}: ${t}`;
const p=await(await b.newContext({serviceWorkers:'block',viewport:{width:1440,height:760}})).newPage(),w=(n)=>p.waitForTimeout(n);p.on('pageerror',e=>ok(q('error'),false,e.stack.slice(0,400)));
await p.goto(B);await p.evaluate(async(r)=>{await(await import('/js/rondas.js')).guardarRonda(r,null);},{...R0,id:'jg-1',camara:undefined});
await p.goto(B+'#/rondas/jg-1/camara');await w(700);if(!await p.locator('#cam-archivo').count()){console.log(q('sin pantalla de cámara'));await p.context().close();continue;}
await p.setInputFiles('#cam-archivo','/tmp/vert.mp4');await p.waitForSelector('#cam-pedazo',{state:'attached',timeout:60000});await w(1500);
await p.evaluate(()=>document.querySelector('[data-ir="texto"]').click());await w(300);await p.evaluate(()=>{document.getElementById('cam-video').currentTime=8;});await w(700);await p.click('[data-cam="sub-nuevo"]');await p.fill('#cam-frase','I love this club since I was a kid');await w(1200);
const c=await p.evaluate(async()=>(await(await import('/js/rondas.js')).leerRonda('jg-1')).camara);ok(q('subtítulo general'),c?.otrosSubtitulos?.length===1&&Math.abs(c.otrosSubtitulos[0].marcas[0]-8)<.1&&!c.subtitulos,c?.otrosSubtitulos);await p.context().close();}
console.log([...vistos].join(' '));console.log(`bien ${bien} · mal ${mal}`);await b.close();
