import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const b=await chromium.launch(),p=await b.newPage();const err=[];p.on('pageerror',e=>err.push(e.message));p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&err.push(m.text()));
let bien=0,mal=0;const ok=(q,c,d='')=>{c?bien++:(mal++,console.log('  FALLA:',q,JSON.stringify(d)?.slice(0,300)));};
await p.goto('http://localhost:8791/index.html');
const o=await p.evaluate(async()=>{const M=await import('/js/cuenta-video.js'),J=await import('/js/juegos-ronda.js');
const F=[{tipo:'imagen',src:'banderas/Argentina.webp',color:'#6CB4EE'},{tipo:'dibujo',aro:{colores:['#003399','#F5C400','#003399'],dibujo:'franjas'}},{tipo:'dibujo',aro:{colores:['#FFFFFF','#E1001A'],dibujo:'banda',sentido:'sube'}},{tipo:'escudo',src:encodeURI('escudos-pf/Italia/INTER.webp')},{tipo:'dibujo',aro:{colores:['#111111'],dibujo:'uno'}}].map(M.bolaLimpia);
const m=[3.3,4.3,5.2,6.4,7.4,10.5,11.5,13,13.7,16.5,17.4,18.2,20.3,20.9,22.75],ap={0:1.6,5:8.65,9:14.85,12:19.2,14:21.6};
const r={juego:'cuenta',bolas:Array.from({length:15},(_,k)=>F[M.filaDe(k)]),puestos:Array.from({length:15},(_,k)=>k%2?{nombre:'ESCUDO',src:encodeURI('escudos-pf/Argentina/RIVER.webp')}:{nombre:'BANDERA',src:'banderas/Brasil.webp'}).map(M.puestoLimpio),cuenta:[.12,.31,.46,.63,.80],salen:1.4,entra:0,fin:24.3,eventos:[],aciertos:m.map((t,k)=>({k,cat:k===7?1:0,momento:t,...(ap[k]?{aparece:ap[k]}:{})}))};
const j=J.juegoDe(r);await j.preparar(r);
const cv=(W,H)=>{const c=Object.assign(document.createElement('canvas'),{width:W,height:H});return [c,c.getContext('2d',{willReadFrequently:true})];};
const px=(x,X,Y)=>[...x.getImageData(X,Y,1,1).data];
const [c4,x4]=cv(2160,3840);j.dibujar(x4,1,r,r.aciertos,{fondo:true});const mag=px(x4,0,0);
const [c1,x1]=cv(1080,1920);j.dibujar(x1,0,r,r.aciertos,{fondo:false});const d0=x1.getImageData(0,0,1080,1920).data;let n0=0;for(let i=3;i<d0.length;i+=4)if(d0[i]>60)n0++;
// los números: cuánto ocupa cada uno, contra su bola (de 166, con el centro en su fila)
const azul=M.bolaLimpia({tipo:'dibujo',aro:{colores:['#2060FF'],dibujo:'uno'}}),r2={...r,bolas:Array.from({length:15},()=>azul)};await j.preparar(r2);
j.dibujar(x1,1.2,r2,r2.aciertos,{fondo:false});const nums=[];
for(let f=0;f<5;f++){const cy=1560-f*171;let a=1e9,b2=-1,l=1e9,rr=-1;const d=x1.getImageData(540-110,cy-85,220,170).data;for(let y=0;y<170;y++)for(let x=0;x<220;x++){const i=(y*220+x)*4;if((d[i]>235&&d[i+1]>200&&d[i+2]<70&&d[i+3]>200)||(d[i]<30&&d[i+1]<30&&d[i+2]<30&&d[i+3]>235)){a=Math.min(a,y);b2=Math.max(b2,y);l=Math.min(l,x);rr=Math.max(rr,x);}}
nums.push({alto:b2-a+1,ancho:rr-l+1,arriba:a-85,abajo:b2-85,izq:l-110,der:rr-110});}
// la cruz: rojo alrededor, blanco en el medio
j.dibujar(x1,13.6,r,r.aciertos,{fondo:false});const [X,Y]=M.lugar(7);const cruz=[px(x1,X,Y),px(x1,X,Y-60)];
// al final: todas con su gráfica; vista previa
const [cvv,xv]=cv(1080,1080);j.dibujar(xv,25,r,r.aciertos,{fondo:false});const [vx,vy]=[M.lugar(0)[0],M.lugar(0)[1]-M.CENTRO+540];const v=px(xv,vx,vy);
const n=J.rondaEnOtroTiempo(r,(t)=>t-1);
return {mag,n0,nums,alto:M.altoNumero(),cruz,v,otro:{cuenta:n.cuenta,salen:n.salen,ap:n.aciertos[5].aparece,m:n.aciertos[0].momento,fin:n.fin},dur:j.duracion(r),lugar:M.lugarEn(vx/1080,vy/1080),fuera:M.lugarEn(.02,.02),limpia:[M.bolaLimpia({tipo:'imagen',src:'http://x/y.webp'}),M.puestoLimpio({nombre:'A',src:'javascript:1'}),M.bolaLimpia({tipo:'foto',foto:'http://x'})]};});
ok('magenta en 4K',o.mag.join()==='255,0,255,255',o.mag);ok('la pirámide está desde el primer cuadro',o.n0>150000,o.n0);
ok('los cinco números miden lo mismo de alto',o.nums.every(x=>Math.abs(x.alto-o.nums[0].alto)<=2),o.nums);ok('ninguno pasa el alto de la bola (166)',o.nums.every(x=>x.arriba>-83&&x.abajo<83),o.nums);ok('ni el ancho',o.nums.every(x=>x.izq>=-83&&x.der<=83),o.nums);ok('y están centrados',o.nums.every(x=>Math.abs(x.arriba+x.abajo)<=3&&Math.abs(x.izq+x.der)<=3),o.nums);
ok('la cruz, blanca sobre rojo',o.cruz[0][0]>240&&o.cruz[0][1]>240&&o.cruz[0][2]>240&&o.cruz[1][0]>180&&o.cruz[1][1]<80,o.cruz);ok('la vista previa, con la pirámide en el medio',o.v[3]>200,o.v);
ok('en otro tiempo corre todo',Math.abs(o.otro.cuenta[0]+.88)<1e-6&&Math.abs(o.otro.salen-.4)<1e-6&&Math.abs(o.otro.ap-7.65)<1e-6&&Math.abs(o.otro.m-2.3)<1e-6&&Math.abs(o.otro.fin-23.3)<1e-6,o.otro);
ok('dura',o.dur===26.7,o.dur);ok('el lugar de un punto',o.lugar===0&&o.fuera===-1,[o.lugar,o.fuera]);ok('no entra nada de afuera',o.limpia.every(x=>x===null||(x.nombre==='A'&&!x.src)),o.limpia);
console.log('medidas:',JSON.stringify({alto:o.alto,numeros:o.nums.map(x=>`${x.ancho}x${x.alto}`)}));
console.log(`unidad: ${bien} bien, ${mal} mal · errores:`,err.length,err.slice(0,3));await b.close();
