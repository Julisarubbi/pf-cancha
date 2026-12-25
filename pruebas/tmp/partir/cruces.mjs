// cruces.mjs <carpeta js>: cada nombre que se importa tiene que estar exportado en su archivo; y no puede haber imports en círculo entre los archivos dados
import { readFileSync, readdirSync, existsSync } from 'node:fs';import { createRequire } from 'node:module';import path from 'node:path';
const req=createRequire('/tmp/lint/node_modules/');const espree=req('espree');
const dir=process.argv[2],familia=new RegExp(process.argv[3]??'^$');let mal=0;
const archivos=readdirSync(dir).filter(f=>f.endsWith('.js')).map(f=>path.join(dir,f));
const info=new Map();
for(const f of archivos){let ast;try{ast=espree.parse(readFileSync(f,'utf8'),{ecmaVersion:'latest',sourceType:'module'});}catch(e){console.log('no se pudo leer',f,e.message);mal++;continue;}
  const exp=new Set(),imp=[];let todo=[];
  for(const n of ast.body){
    if(n.type==='ExportNamedDeclaration'){if(n.declaration){for(const d of n.declaration.declarations??[n.declaration]){if(d.id.type==='Identifier')exp.add(d.id.name);else if(d.id.type==='ObjectPattern')d.id.properties.forEach(p=>exp.add(p.value.name));}}for(const s of n.specifiers)exp.add(s.exported.name);if(n.source)imp.push({de:n.source.value,nombres:n.specifiers.map(s=>s.local.name),re:true});}
    else if(n.type==='ExportDefaultDeclaration')exp.add('default');else if(n.type==='ExportAllDeclaration')todo.push(n.source.value);
    else if(n.type==='ImportDeclaration')imp.push({de:n.source.value,nombres:n.specifiers.filter(s=>s.type==='ImportSpecifier').map(s=>s.imported.name).concat(n.specifiers.some(s=>s.type==='ImportDefaultSpecifier')?['default']:[])});}
  info.set(f,{exp,imp,todo});}
for(const [f,{imp}] of info)for(const i of imp){if(!i.de.startsWith('.'))continue;const a=path.join(path.dirname(f),i.de);if(!existsSync(a)){console.log(`${path.basename(f)}: no existe ${i.de}`);mal++;continue;}const d=info.get(a);if(!d)continue;for(const n of i.nombres)if(!d.exp.has(n)&&!d.todo.length){console.log(`${path.basename(f)}: ${i.de} no exporta ${n}`);mal++;}}
// círculos entre los de la familia
const fam=[...info.keys()].filter(f=>familia.test(path.basename(f)));const va=new Map(fam.map(f=>[f,info.get(f).imp.map(i=>path.join(path.dirname(f),i.de)).filter(a=>fam.includes(a))]));
const estado=new Map();const camino=[];function ver(f){if(estado.get(f)===2)return;if(estado.get(f)===1){console.log('círculo:',[...camino.slice(camino.indexOf(f)),f].map(x=>path.basename(x)).join(' → '));mal++;return;}estado.set(f,1);camino.push(f);for(const g of va.get(f)??[])ver(g);camino.pop();estado.set(f,2);}
fam.forEach(ver);console.log(`cruces: ${archivos.length} archivos, ${fam.length} de la familia, ${mal} mal`);
