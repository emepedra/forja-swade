// Aplicar no checkout de integração do P4 *depois* de reconciliar os donos do build/index.
// Não chama Git, Firebase ou deploy. Sem --apply, NÃO escreve.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),apply=process.argv.includes('--apply');
const edits={
 'naval/build.cjs':[
 ["read('modo-acao.css')","read('modo-acao.css')+'\\n'+read('../personagem/level-up.css')"],
 ["'../personagem/criacao.js'","'../personagem/criacao.js','../personagem/progresso.js','../personagem/level-up.js','../personagem/level-up-host.js'"]
 ],
 'index.html':[
 ['function spend(s=S){let hp=','function spend(s=S){s=window.ForjaLevelUpHost?.budgetSheet(s)??s;let hp='],
 ['function renderContent(){renderSheet();','function renderContent(){renderSheet();window.ForjaLevelUpHost?.render();'],
 ["s[k]=x[k]??base[k];for(let k of ['attrs','skills'])","s[k]=x[k]??base[k];for(const k of ['advances','advanceLog','advanceLogForeign'])if(Object.hasOwn(x,k))s[k]=x[k];for(let k of ['attrs','skills'])"],
 ["if(!edgeMap[id]||!['free','paid'].includes(v))throw Error('Vantagem inválida')","if(!edgeMap[id]||!(['free','paid'].includes(v)||(s.phase==='play'&&v==='advance')))throw Error('Vantagem inválida')"]
 ]};
const writes=[];
for(const [name,pairs] of Object.entries(edits)){const f=path.join(root,name);let s=fs.readFileSync(f,'utf8'),changed=false;for(const [a,b] of pairs){if(s.includes(b))continue;if(s.split(a).length!==2)throw Error('Alvo ausente ou ambíguo em '+name+': '+a);s=s.replace(a,()=>b);changed=true;}if(changed)writes.push([f,s]);}
if(apply){for(const [f,s] of writes)fs.writeFileSync(f,s);}console.log(writes.length?(apply?'Hooks aplicados. Rode node naval/build.cjs.':'Hooks pendentes; use --apply no checkout de integração.'):'Hooks presentes. Confira o build.');
