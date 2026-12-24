// El motor nuevo, con los mismos tiempos de la muestra: fotos en /tmp/v15/q
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';import fs from 'fs';
const b=await chromium.launch(),p=await b.newPage();const err=[];p.on('pageerror',e=>err.push(e.message));p.on('console',m=>m.type()==='error'&&err.push(m.text()));
await p.goto('http://localhost:8791/index.html');
const fotos=await p.evaluate(async(ts)=>{const M=await import('/js/cuenta-video.js');
const im=(s)=>new Promise((o,n)=>{const i=new Image();i.onload=()=>o(i);i.onerror=()=>n(new Error(s));i.src=s;});
const cara=async(d,f)=>{const i=await im(`/img/${d}/${f}.webp`),c=Object.assign(document.createElement('canvas'),{width:400,height:400}),x=c.getContext('2d');x.beginPath();x.arc(200,200,200,0,7);x.clip();x.fillStyle='#e8eef3';x.fillRect(0,0,400,400);const k=400/Math.min(i.naturalWidth,i.naturalHeight)*1.12;x.drawImage(i,200-i.naturalWidth*k/2,200-i.naturalHeight*k/2+18,i.naturalWidth*k,i.naturalHeight*k);return c.toDataURL('image/webp',.9);};
const F=[{tipo:'imagen',src:'banderas/Argentina.webp',color:'#6CB4EE'},{tipo:'dibujo',aro:{colores:['#003399','#F5C400','#003399'],dibujo:'franjas'},color:'#003399'},{tipo:'dibujo',aro:{colores:['#FFFFFF','#E1001A'],dibujo:'banda',sentido:'sube'},color:'#E1001A'},{tipo:'imagen',src:'banderas/Italia.webp',color:'#0A8F47'},{tipo:'dibujo',aro:{colores:['#E9B62B'],dibujo:'uno'},color:'#D9A21B'}].map(M.bolaLimpia);
const bolas=Array.from({length:15},(_,k)=>F[M.filaDe(k)]);
const P=[['seleccion','emiliano-martinez','DIBU MARTÍNEZ'],['seleccion','julian-alvarez','JULIÁN ÁLVAREZ'],['seleccion','rodrigo-de-paul','DE PAUL'],['seleccion','enzo-fernandez','ENZO FERNÁNDEZ'],['seleccion','alexis-mac-allister','MAC ALLISTER'],['azul-y-oro','merentiel','MERENTIEL'],['azul-y-oro','figal','FIGAL'],null,['azul-y-oro','velasco','VELASCO'],['banda-roja','marcosacuna','ACUÑA'],['banda-roja','sebastiandriussi','DRIUSSI'],['banda-roja','nicolasotamendi','OTAMENDI']];
const puestos=[];for(const x of P)puestos.push(x?{nombre:x[2],foto:await cara(x[0],x[1]),aro:true}:null);
puestos.push({nombre:'INTER',src:encodeURI('escudos-pf/Italia/INTER.webp')},{nombre:'MILAN',src:encodeURI('escudos-pf/Italia/MILAN.webp')},null);
const m=[3.3,4.3,5.2,6.4,7.4,10.5,11.5,13,13.7,16.5,17.4,18.2,20.3,20.9,22.75],ap={0:1.6,5:8.65,9:14.85,12:19.2,14:21.6};
const r={juego:'cuenta',bolas,puestos:puestos.map(M.puestoLimpio),cuenta:[.12,.31,.46,.63,.80],entra:0,fin:24.3,aciertos:m.map((t,k)=>({k,cat:k===7?1:0,momento:t,...(ap[k]?{aparece:ap[k]}:{})}))};
await M.prepararCuenta(r);
const c=Object.assign(document.createElement('canvas'),{width:1080,height:1920}),x=c.getContext('2d');const out=[];
for(const t of ts){M.dibujarCuentaVideo(x,t,r,r.aciertos,{fondo:false});const o=Object.assign(document.createElement('canvas'),{width:1080,height:1920}),y=o.getContext('2d');y.fillStyle='#4f7a52';y.fillRect(0,0,1080,1920);y.drawImage(c,0,0);out.push(o.toDataURL('image/jpeg',.9).split(',')[1]);}
const v=Object.assign(document.createElement('canvas'),{width:1920,height:1080});M.dibujarCuentaCancha(v.getContext('2d'),18.4,r);out.push(v.toDataURL('image/jpeg',.9).split(',')[1]);
return {out,alto:M.altoNumero(),T:JSON.stringify(M.tiemposCuenta(r),(k,v)=>k==='A'?undefined:v)};},process.argv[2].split(',').map(Number));
fs.mkdirSync('/tmp/v15/q',{recursive:true});fotos.out.forEach((f,i)=>fs.writeFileSync(`/tmp/v15/q/${i}.jpg`,Buffer.from(f,'base64')));console.log(fotos.alto,fotos.T,'errores:',err);await b.close();
