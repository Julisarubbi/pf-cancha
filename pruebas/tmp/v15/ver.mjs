import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const [,, ancho='1152', alto='560', paso='todo'] = process.argv;
const b=await chromium.launch(),ctx=await b.newContext({viewport:{width:+ancho,height:+alto},hasTouch:+ancho<600,isMobile:+ancho<600,deviceScaleFactor:+ancho<600?2:1}),p=await ctx.newPage();
const err=[];p.on('pageerror',e=>err.push('PAGE '+e.message));p.on('console',m=>m.type()==='error'&&err.push(m.text()));
const U='http://localhost:8791/index.html';const foto=(n)=>p.screenshot({path:`/tmp/v15/s/${ancho}-${n}.png`});
const toca=async(sel)=>{const l=p.locator(sel).first();await l.scrollIntoViewIfNeeded();await l.click();};
await p.goto(U+'#/cuenta');await p.waitForSelector('[data-nueva]');await foto('0-lista');
await p.click('[data-nueva]');await p.waitForSelector('#cuenta-vista');await p.waitForTimeout(600);await foto('1-edicion');
// la fila de 5: un club
const cv=p.locator('#cuenta-vista');const box=async()=>await cv.boundingBox();
const tocaLugar=async(k)=>{const xy=await p.evaluate(async(k)=>{const M=await import('/js/cuenta-video.js');const [x,y]=M.lugar(k);return [x/1080,(y-M.CENTRO)/1080+.5];},k);const q=await box();await p.mouse.click(q.x+xy[0]*q.width,q.y+xy[1]*q.height);};
await cv.scrollIntoViewIfNeeded();await tocaLugar(2);await p.waitForSelector('.cuenta-hoja');await foto('2-hoja-fila');
await p.click('[data-h="club"]');await p.waitForSelector('#colores-buscar');await p.fill('#colores-buscar','boca');await p.waitForTimeout(300);await foto('3-elegir');
await p.click('#colores-lista [data-ref]');await p.waitForSelector('.cuenta-hoja');await p.waitForTimeout(500);await foto('4-hoja-boca');
await p.click('[data-como="escudo"]');await p.waitForTimeout(400);await foto('5-hoja-escudo');
await p.click('[data-como="dibujo"]');await p.waitForTimeout(500);
await p.click('.cuenta-hoja [data-cerrar]');await p.waitForTimeout(400);
// fila de 4: bandera; fila de 3: color con bastones
await cv.scrollIntoViewIfNeeded();await tocaLugar(6);await p.waitForSelector('.cuenta-hoja');await p.click('[data-h="bandera"]');await p.fill('#colores-buscar','argentina');await p.waitForTimeout(300);await p.click('#colores-lista [data-ref]');await p.waitForSelector('.cuenta-hoja');await p.click('.cuenta-hoja [data-cerrar]');await p.waitForTimeout(300);
await cv.scrollIntoViewIfNeeded();await tocaLugar(10);await p.waitForSelector('.cuenta-hoja');await p.click('[data-h="color"]');await p.waitForTimeout(200);await p.click('[data-dibujo="bastones"]');await p.waitForTimeout(200);
await p.locator('[data-color="0"]').evaluate(e=>{e.value='#c8102e';e.dispatchEvent(new Event('input',{bubbles:true}));});await p.waitForTimeout(300);await foto('6-hoja-bastones');
await p.click('[data-alcance="solo"]');await p.waitForTimeout(200);await p.click('[data-h="color"]');await p.waitForTimeout(300);await foto('7-hoja-solo');
await p.click('.cuenta-hoja [data-cerrar]');await p.waitForTimeout(400);await foto('8-edicion-filas');
// respuestas
await toca('[data-modo="respuestas"]');await p.waitForTimeout(400);await cv.scrollIntoViewIfNeeded();await tocaLugar(0);await p.waitForSelector('#cuenta-nombre');await foto('9-hoja-resp');
await p.setInputFiles('#cuenta-subir','/home/claude/pf-cancha/img/seleccion/emiliano-martinez.webp');await p.waitForFunction(()=>document.querySelector('.cuenta-grafica img'),null,{timeout:60000});await p.fill('#cuenta-nombre','Dibu Martínez');await p.waitForTimeout(300);await foto('10-hoja-resp-foto');
await p.click('.cuenta-hoja [data-cerrar]');await p.waitForTimeout(300);
await cv.scrollIntoViewIfNeeded();await tocaLugar(1);await p.waitForSelector('#cuenta-nombre');await p.click('[data-h="club"]');await p.fill('#colores-buscar','inter');await p.waitForTimeout(300);await p.click('#colores-lista [data-ref]');await p.waitForSelector('.cuenta-grafica img');await p.click('.cuenta-hoja [data-cerrar]');await p.waitForTimeout(300);
await cv.scrollIntoViewIfNeeded();await tocaLugar(5);await p.waitForSelector('#cuenta-nombre');await p.click('[data-h="taller"]');await p.waitForTimeout(300);await foto('11-taller-vacio');
await p.keyboard.press('Escape');await p.waitForTimeout(300);await p.click('.cuenta-hoja [data-cerrar]');await p.waitForTimeout(500);await foto('12-edicion-resp');
await p.evaluate(()=>scrollTo(0,0));await toca('[data-ver]');await p.waitForTimeout(5200);await cv.scrollIntoViewIfNeeded();await foto('13-animacion');
await p.goto(U+'#/cuenta');await p.waitForTimeout(900);await foto('14-lista');
await p.goto(U+'#/');await p.waitForTimeout(600);
console.log('errores:',err.length,err.slice(0,6));await b.close();
