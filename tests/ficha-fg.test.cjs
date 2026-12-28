'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),http=require('node:http');
const F=require('../personagem/ficha-fg.js'),X=require('../naval/sheet.js'),{createBridge}=require('../naval/fg/ponte.cjs'),Sim=require('./fg-simulado.cjs');
const data={catalog:require('../catalogo.json'),races:require('../racas.json'),powers:require('../poderes.json'),gear:require('../equipamentos.json')};
const fg=F.createFG(data),R=require('../personagem/creation-rules.js').createRules(data),lua={skip:!Sim.available&&'instale as dependências (fengari)'};
const CODE='ab'.repeat(16),sword='armas-de-combate-corpo-a-corpo-medievais-adaga-faca';
const flat=(over={})=>{const s=R.initialSheet();for(const [k,v] of Object.entries({name:'Ana Bonny',concept:'Capitã',background:'Filha do mar.',edges:{sorte:'free'},hinds:{fobia:2},inventory:{[sword]:2},...over}))s[k]=v&&typeof v==='object'&&!Array.isArray(v)?{...s[k],...v}:v;return {characterId:CODE,...X.flatten(s)}};
// Lua real, ponte real e a mesma conta do painel, com a ficha da conta em memoria.
async function game(t,start=flat()){
 let closing=false,asyncError=null;const pending=new Set();const b=createBridge({hold:20,limit:300});await new Promise(r=>b.server.listen(0,'127.0.0.1',r));const port=b.server.address().port,m={flat:start,sets:[],written:{},conflicts:0,stuck:0};
 const post=(url,body)=>new Promise((ok,no)=>{const r=http.request({host:'127.0.0.1',port,path:url,method:'POST',agent:false,headers:{Host:'localhost:'+port,Origin:'http://localhost:'+port,'Content-Type':'application/json'}},x=>{x.resume();x.on('end',()=>x.statusCode===200?ok():no(Error(url+' '+x.statusCode)))});r.on('error',no);r.end(JSON.stringify(body))});
 const work=async()=>{const p=m.photo;if(!p)return;let plan=fg.plan(m.flat,p.text,{written:m.written});m.last=plan;
  if(Object.keys(plan.set).length){if(plan.conflict)m.conflicts++;m.sets.push(plan.set);m.flat=X.apply(m.flat,plan.set);Object.assign(m.written,plan.wrote);plan=fg.plan(m.flat,p.text,{written:m.written})}
  await post('/ordens',{id:p.id,hash:p.hash,lines:plan.lines.length||plan.changed?[...plan.lines,'B~'+plan.base]:[]})};
 await new Promise(ok=>{m.es=http.get({host:'127.0.0.1',port,path:'/eventos',agent:false,headers:{Host:'localhost:'+port}},r=>{let buf='';r.setEncoding('utf8');r.on('error',()=>{});r.on('data',async d=>{buf+=d;let i;while((i=buf.indexOf('\n\n'))>=0){const e=buf.slice(0,i);buf=buf.slice(i+2);if(e.startsWith('event: teimosa'))m.stuck++;if(!e.startsWith('event: ficha'))continue;m.photo=JSON.parse(e.split('data: ')[1]);if(closing)continue;const job=work().catch(err=>{if(!closing||!['ECONNRESET','EPIPE'].includes(err.code))asyncError=err});pending.add(job);await job;pending.delete(job)}});ok()})});
 t.after(async()=>{closing=true;m.es.destroy();await Promise.allSettled([...pending]);b.server.close();b.server.closeAllConnections();if(asyncError)throw asyncError});
 await post('/vinculos',{links:[{id:'id-00001',uid:'u1',link:'abcdef12',from:'forja'}]});await post('/valores',{online:true,players:{}});await post('/fichas',{create:[CODE],tags:[]});
 const w=Sim.world(port,[]);w.command('on');m.w=w;m.post=post;m.work=work;
 m.settle=async(n=9)=>{for(let i=0;i<n;i++){await w.turn();await new Promise(r=>setTimeout(r,3))}};
 m.edit=async(k,v)=>{m.flat=X.apply(m.flat,{[k]:v});await work();await m.settle()};
 await m.settle(12);m.id=w.ids()[0];return m;
}
test('texto e ponto de partida voltam iguais',()=>{
 const t='Zé ~,;:!=#"\n«ü»';a.match(F.enc(t),/^[\w.\/=-]+$/);a.equal(F.dec(F.enc(t)),t);a.deepEqual(F.readBase(F.packBase({'skills/Fé':'6',name:t})),{'skills/Fé':'6',name:t});
});
test('mestre importa: a ficha inteira nasce no FG, sem duplicar',lua,async t=>{
 const m=await game(t),{w,id}=m;a.deepEqual(w.ids(),[id]);
 a.equal(w.eval(`DB.getValue('charsheet.${id}','name')`),'Ana Bonny');a.equal(w.die(id,'agility'),'d4');a.equal(w.get(id,'parry'),2);a.equal(w.get(id,'toughness'),4);
 a.ok(w.items(id,'skills')['skills/Perceber']);a.ok(w.items(id,'edges')['edges/sorte']);a.ok(w.items(id,'hindrances')['hinds/fobia']);
 const s=w.items(id,'weaponlist')['inventory/'+sword];a.equal(w.get(id,'weaponlist.'+s+'.count'),2);a.equal(w.eval(`DB.getValue('charsheet.${id}','weaponlist.${s}.damage')`),'Str+d4');
 a.deepEqual(m.sets,[],'nada volta para a Forja');a.deepEqual(m.last.lines,[]);a.equal(m.last.changed,false);a.equal(m.stuck,0);
 const before=w.save();await m.settle();a.equal(w.save(),before,'parado depois de igualar');a.deepEqual(w.ids(),[id]);
});
test('mudança na Forja chega ao FG, com os números calculados',lua,async t=>{
 const m=await game(t),{w,id}=m;await m.edit('attrs/Vigor',8);a.equal(w.die(id,'vigor'),'d8');a.equal(w.get(id,'toughness'),6);
 await m.edit('skills/Lutar',14);const k=w.items(id,'skills')['skills/Lutar'];a.equal(w.die(id,'skills.'+k+'.skill'),'d12');a.equal(w.get(id,'skills.'+k+'.skillmod'),1);
 await m.edit('edges/sorte',null);a.equal(w.items(id,'edges')['edges/sorte'],undefined);await m.edit('edges/ambidestro','free');a.ok(w.items(id,'edges')['edges/ambidestro']);
 await m.edit('background','Outra história, bem mais comprida que a primeira.');a.match(w.eval(`DB.getValue('charsheet.${id}','notes')`),/^Capitã\n\nOutra/);a.deepEqual(m.sets,[]);
});
test('mudança no FG chega à Forja',lua,async t=>{
 const m=await game(t),{w,id}=m;w.die(id,'smarts','d10');await m.settle();a.equal(m.flat['attrs/Astúcia'],10);
 w.die(id,'skills.'+w.items(id,'skills')['skills/Perceber']+'.skill','d8');w.text(id,'name','Ana, a Ruiva');await m.settle();a.equal(m.flat['skills/Perceber'],8);a.equal(m.flat.name,'Ana, a Ruiva');
 w.text(id,'notes','Capitã\n\nPerdeu o navio.');await m.settle();a.deepEqual([m.flat.concept,m.flat.background],['Capitã','Perdeu o navio.']);
 w.drop(id,'edges','Ambidextrous','reference.edges.ambidextrous@SWADE Player Guide');w.drop(id,'skills','Navegar');await m.settle();a.equal(m.flat['edges/ambidestro'],'free');a.ok(w.items(id,'edges')['edges/ambidestro'],'ganha a chave');a.equal(m.flat['skills/Navegar'],4);
 w.remove(id,'edges',w.items(id,'edges')['edges/sorte']);w.remove(id,'skills',w.items(id,'skills')['skills/Furtividade']);await m.settle();a.equal(m.flat['edges/sorte'],undefined);a.equal(m.flat['skills/Furtividade'],0);
 w.put(id,'weaponlist.'+w.items(id,'weaponlist')['inventory/'+sword]+'.count',5);await m.settle();a.equal(m.flat['inventory/'+sword],5);a.equal(m.conflicts,0);
});
test('item que a Forja não conhece vira texto livre e pode ser tirado dos dois lados',lua,async t=>{
 const m=await game(t),{w,id}=m,extras=()=>Object.entries(m.flat).filter(([k])=>k.startsWith('extras/'));
 w.drop(id,'invlist','Mapa do Kraken');w.drop(id,'special','Marca negra');await m.settle();a.deepEqual(extras().map(([,v])=>JSON.parse(v).slice(0,2)).sort(),[['invlist','Mapa do Kraken'],['special','Marca negra']]);
 const [k]=extras().find(([,v])=>v.includes('Kraken'));await m.edit(k,null);a.equal(w.items(id,'invlist')['Mapa do Kraken'],undefined);
 w.remove(id,'special',w.items(id,'special')['Marca negra']);await m.settle();a.equal(extras().length,0);
});
test('os dois lados mudam ao mesmo tempo: partes diferentes valem as duas; na mesma, vale o FG',lua,async t=>{
 const m=await game(t),{w,id}=m;w.die(id,'agility','d6');m.flat=X.apply(m.flat,{'attrs/Força':8});await m.settle();a.deepEqual([m.flat['attrs/Agilidade'],m.flat['attrs/Força'],w.die(id,'strength')],[6,8,'d8']);
 w.die(id,'spirit','d6');m.flat=X.apply(m.flat,{'attrs/Espírito':10});await m.settle();a.equal(m.flat['attrs/Espírito'],6);a.equal(w.die(id,'spirit'),'d6');a.equal(m.conflicts,1);
});
test('bônus que o FG soma à movimentação não é desfeito nem volta para a Forja',lua,async t=>{
 const m=await game(t),{w,id}=m;w.put(id,'bonuslist.pace.id-00009.bonus',-2);w.put(id,'bonuslist.pace.id-00009.enabled',1);await m.edit('edges/ligeiro','free');a.equal(w.get(id,'pace'),6);await m.settle();a.equal(w.get(id,'pace'),6);
});
test('resposta perdida e FG reaberto não repetem nem apagam',lua,async t=>{
 const m=await game(t),{w,id}=m;m.flat=X.apply(m.flat,{'attrs/Vigor':10});await m.work();await w.turn({drop:true});await m.settle();a.equal(w.die(id,'vigor'),'d10');a.equal(w.get(id,'toughness'),7);
 a.equal(w.ids().length,1);a.deepEqual(m.sets,[]);
});
test('número que o FG não aceita não prende a ponte',lua,async t=>{
 const m=await game(t),{w,id}=m;w.run(`local old=DB.setValue; DB.setValue=function(n,p,...) if p~='mesapirata.campos' and p~='parry' then old(n,p,...) end end`);await m.edit('skills/Lutar',8);await m.settle(12);a.equal(m.stuck,1);a.equal(w.get(id,'parry'),2);
});
test('XML sai com ferimentos negativos e o código da ficha',()=>{
 const x=fg.xml(flat({arcane:'Magia',edges:{'antecedente-arcano':'free'},selectedPowers:['raio']}),{wounds:2,fatigue:1,bennies:1});
 a.match(x,/<wounds type="number">-2</);a.match(x,/<fatigue type="number">-1</);a.match(x,/<ficha type="string">(ab){16}</);a.match(x,/<powerpoints type="number">10</);a.match(x,/Arcane Background \(Magic\)/);a.match(x,/arcanebackgrounds\.magic@SWADE Player Guide/);
});
test('abrir a ficha no FG refaz as contas e dá o mesmo número da Forja',lua,async t=>{
 const m=await game(t),{w,id}=m,JACKET='inventory/armaduras-modernas-tecido-couro-casaco-grosso-jaqueta-de-couro-tronco-bracos',SWORD='armas-de-combate-corpo-a-corpo-medievais-espada-curta';
 // O que o ruleset SavageWorlds faz ao abrir a ficha: conta do livro mais as linhas ligadas em "bonuslist".
 w.run(`function abrir() local n=DB.getChild('charsheet.${id}')
  local function sum(k) local t=0; for _,r in pairs(DB.getChildren(n,'bonuslist.'..k)) do if DB.getValue(r,'enabled',0)==1 then t=t+DB.getValue(r,'bonus',0) end end return t end
  local function half(d) return tonumber(d:sub(2))//2 end
  local fight=0; for _,s in pairs(DB.getChildren(n,'skills')) do if DB.getValue(s,'name')=='Fighting' then fight=half(DB.getValue(s,'skill')[1]) end end
  DB.setValue(n,'armor','number',sum('armor')); DB.setValue(n,'pace','number',6+sum('pace')); DB.setValue(n,'size','number',sum('size'))
  DB.setValue(n,'parry','number',2+fight+sum('parry')); DB.setValue(n,'toughness','number',2+half(DB.getValue(n,'vigor')[1])+sum('toughness')) end`);
 const nums=()=>['armor','pace','size','parry','toughness'].map(k=>w.get(id,k)).join();
 for(const [k,v] of [['skills/Lutar',8],['edges/bloquear','paid'],['edges/musculoso','paid'],['edges/ligeiro','paid'],[JACKET,1],[JACKET,null],[JACKET,1]]){await m.edit(k,v);await m.settle();const sent=nums();w.run('abrir()');a.equal(nums(),sent,k)}
 a.equal(nums(),'1,8,1,7,6');
 // Vigor mudado no FG com a ficha aberta: o ruleset ja refez a conta, e a volta da Forja nao soma de novo.
 w.die(id,'vigor','d8');w.run('abrir()');await m.settle();a.equal(m.flat['attrs/Vigor'],8);a.equal(nums(),'1,8,1,7,8');
 // Arma chega em uso, e guardar no FG nao e desfeito quando a quantidade muda na Forja.
 await m.edit('inventory/'+SWORD,1);await m.settle();const sword=w.items(id,'weaponlist')['inventory/'+SWORD],at='weaponlist.'+sword+'.';a.equal(w.get(id,at+'carried'),2);
 w.put(id,at+'carried',1);await m.edit('inventory/'+SWORD,2);await m.settle();a.equal(w.get(id,at+'count'),2);a.equal(w.get(id,at+'carried'),1);
});
test('quem vira mago na mesa ganha origem, perícia que rola os poderes e pontos cheios; gastar não é desfeito',lua,async t=>{
 const m=await game(t),{w,id}=m;m.flat=X.apply(m.flat,{arcane:'Magia','edges/antecedente-arcano':'paid','skills/Conjurar':8,'selectedPowers/raio':1});await m.work();await m.settle();
 const ab='arcanebackgrounds.'+w.items(id,'arcanebackgrounds').arcano,read=k=>w.eval(`DB.getValue('charsheet.${id}','${ab}.${k}')`);
 a.equal(read('name'),'Magic');a.equal(read('arcaneskill'),'Spellcasting');a.equal(w.get(id,ab+'.powerpoints'),10);a.ok(w.items(id,'skills')['skills/Conjurar']);
 a.equal(w.eval(`DB.getValue('charsheet.${id}','powerlist.${w.items(id,'powerlist')['selectedPowers/raio']}.traittype')`),'Magic');
 w.put(id,ab+'.powerpoints',7);await m.edit('edges/pontos-de-poder','paid');a.equal(w.get(id,ab+'.powerpointsmax'),15);a.equal(w.get(id,ab+'.powerpoints'),7);a.deepEqual(m.sets,[]);
 w.remove(id,'powerlist',w.items(id,'powerlist')['selectedPowers/raio']);await m.settle();a.equal(m.flat['selectedPowers/raio'],undefined);
});
