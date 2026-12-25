// conOtroSonido (js/mp4-sonido.js), con archivos de ffmpeg: los cuadros quedan idénticos y el sonido es el nuevo
import { readFileSync, writeFileSync } from 'node:fs';import { execSync } from 'node:child_process';
const { conOtroSonido } = await import(process.argv[2] ?? '/home/claude/pf-cancha/js/mp4-sonido.js');
let bien=0,mal=0;const ok=(q,c,d='')=>{c?bien++:(mal++,console.log('  FALLA:',q,typeof d==='string'?d.slice(0,400):JSON.stringify(d)?.slice(0,400)));};
const D='/tmp/v16/mp4/',F=(n)=>new File([readFileSync(D+n)],n),sh=(c)=>execSync(c,{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
const md5=(n,que)=>sh(`ffmpeg -v error -i ${D}${n} -map 0:${que} -c copy -f md5 -`),errores=(n)=>sh(`ffmpeg -v error -i ${D}${n} -f null - 2>&1 || true`);
const pistas=(n)=>sh(`ffprobe -v error -show_entries stream=codec_type,nb_frames,duration -of csv=p=0 ${D}${n}`).split('\n').sort();
const guardar=async(f,n)=>writeFileSync(D+n,Buffer.from(await f.arrayBuffer()));
// los archivos de prueba: un video con un tono, un sonido solo con otro tono (con la escala de tiempo de mp4-muxer, 1000) y un video mudo
sh(`mkdir -p ${D} && cd ${D} && ffmpeg -v error -y -f lavfi -i testsrc=size=320x568:rate=30 -f lavfi -i sine=frequency=440 -t 4 -c:v libx264 -pix_fmt yuv420p -c:a aac a.mp4 && ffmpeg -v error -y -f lavfi -i sine=frequency=880 -t 4 -c:a aac -movie_timescale 1000 b.mp4 && ffmpeg -v error -y -f lavfi -i testsrc=size=320x568:rate=30 -t 4 -c:v libx264 -pix_fmt yuv420p mudo.mp4`);
const b=new Uint8Array(readFileSync(D+'b.mp4'));
// 1. cambiarle el sonido
await guardar(await conOtroSonido(F('a.mp4'),b,'x.mp4'),'x.mp4');
ok('los cuadros, idénticos',md5('x.mp4','v')===md5('a.mp4','v'),[md5('x.mp4','v'),md5('a.mp4','v')]);
ok('el sonido es el nuevo',md5('x.mp4','a')===md5('b.mp4','a')&&md5('x.mp4','a')!==md5('a.mp4','a'));
ok('se lee sin errores',errores('x.mp4')==='',errores('x.mp4'));
ok('dos pistas, con los mismos cuadros',JSON.stringify(pistas('x.mp4').map(x=>x.split(',')[0]))==='["audio","video"]'&&pistas('x.mp4')[1]===pistas('a.mp4')[1],[pistas('x.mp4'),pistas('a.mp4')]);
// 2. otra vez, sobre el que ya se cambió: no junta nada de más
await guardar(await conOtroSonido(F('x.mp4'),b,'y.mp4'),'y.mp4');
ok('cambiarlo dos veces da el mismo archivo',Buffer.compare(readFileSync(D+'x.mp4'),readFileSync(D+'y.mp4'))===0,[readFileSync(D+'x.mp4').length,readFileSync(D+'y.mp4').length]);
// 3. no queda nada del sonido viejo adentro
const peso=(n)=>readFileSync(D+n).length;
ok('no pesa más que los cuadros y el sonido nuevo',peso('x.mp4')<=peso('mudo.mp4')+peso('b.mp4')+2000,[peso('x.mp4'),peso('mudo.mp4'),peso('b.mp4'),peso('a.mp4')]);
// 4. sin sonido: sale mudo, con los mismos cuadros
await guardar(await conOtroSonido(F('a.mp4'),null,'z.mp4'),'z.mp4');
ok('sin sonido: una sola pista, los mismos cuadros',pistas('z.mp4').length===1&&md5('z.mp4','v')===md5('a.mp4','v')&&errores('z.mp4')==='',pistas('z.mp4'));
// 5. a uno mudo se le pone sonido
await guardar(await conOtroSonido(F('mudo.mp4'),b,'w.mp4'),'w.mp4');
ok('a uno mudo se le suma el sonido',pistas('w.mp4').length===2&&md5('w.mp4','v')===md5('mudo.mp4','v')&&md5('w.mp4','a')===md5('b.mp4','a')&&errores('w.mp4')==='',pistas('w.mp4'));
// 6. los cuadros decodificados, iguales uno por uno
const cuadros=(n)=>sh(`ffmpeg -v error -i ${D}${n} -map 0:v -f framemd5 - | grep -v '^#' | awk -F, '{print $2,$6}' | md5sum`);
ok('cada cuadro, igual y en su momento',cuadros('x.mp4')===cuadros('a.mp4')&&cuadros('w.mp4')===cuadros('mudo.mp4'));
// 7. lo que no es un MP4 común no se toca
let tiro='';try{await conOtroSonido(new File([new Uint8Array(64)],'no.mp4'),b,'n.mp4');}catch(e){tiro=e.message;}ok('un archivo cualquiera: avisa y no devuelve nada',/No se puede cambiar solo el sonido/.test(tiro),tiro);
sh(`ffmpeg -v error -y -i ${D}a.mp4 -c copy -movflags frag_keyframe+empty_moov ${D}frag.mp4`);tiro='';try{await conOtroSonido(F('frag.mp4'),b,'n.mp4');}catch(e){tiro=e.message;}ok('uno en fragmentos: avisa',/No se puede cambiar solo el sonido/.test(tiro),tiro);
tiro='';try{await conOtroSonido(F('a.mp4'),new Uint8Array(readFileSync(D+'a.mp4')),'n.mp4');}catch(e){tiro=e.message;}ok('una «pista de sonido» que trae video: avisa',/No se puede cambiar solo el sonido/.test(tiro),tiro);
console.log(`mp4-sonido: bien ${bien} · mal ${mal}`);
