// alcanza.mjs <pantalla.js> <patrón de la familia>: desde la pantalla se cargan todas las partes
import { readFileSync, readdirSync } from 'node:fs';import path from 'node:path';
const [,,pantalla,patron]=process.argv,dir=path.dirname(pantalla),re=new RegExp(patron);
const vistos=new Set();const ver=(f)=>{if(vistos.has(f))return;vistos.add(f);let t;try{t=readFileSync(f,'utf8');}catch{return;}for(const m of t.matchAll(/^(?:import|export)[^'\n]*from '(\.\/[^']+)';/gm))ver(path.join(dir,m[1]));};ver(pantalla);
const partes=readdirSync(dir).filter(f=>re.test(f)).map(f=>path.join(dir,f)),faltan=partes.filter(f=>!vistos.has(f));
console.log(`${path.basename(pantalla)}: carga ${partes.length-faltan.length} de ${partes.length} partes${faltan.length?' · FALTAN '+faltan.map(f=>path.basename(f)).join(', '):''}`);
