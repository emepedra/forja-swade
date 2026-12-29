'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const G=require('../naval/mestre-regras.js'),R=require('../naval/recursos.js'),F=require('../personagem/ficha-fg.js'),P=require('../naval/provisorios.json'),M=require('../naval/model.js').createModel(require('../naval/catalog.json'));
const {createBridge}=require('../naval/fg/ponte.cjs'),FG=require('./fg-simulado.cjs'),lua={skip:!FG.available&&'instale as dependências (fengari)'};
const card=(wounds=0,play={},maxWounds=3)=>({name:'Ana',wounds,maxWounds,play:{fatigue:0,bennies:3,...play}}),act=(c,what)=>R.apply(c,typeof what==='function'?what(c):what);

test('dano segue a tabela e passar do máximo incapacita',()=>{
 let c=act(card(),G.damage(R,0));a.deepEqual([c.wounds,c.play.shaken],[0,1]);c=act(c,G.damage(R,0));a.equal(c.wounds,1,'já Abalado');
 c=act(c,G.damage(R,2));a.deepEqual([c.wounds,c.play.incapacitated||0],[3,0]);c=act(c,G.damage(R,1));a.deepEqual([c.wounds,c.play.incapacitated],[3,1]);
});
test('descanso tira uma fadiga e devolve Pontos de Poder sem passar do máximo',()=>{
 const mage={max:10,hour:5};a.deepEqual(act(card(1,{fatigue:2,pp:7}),G.rest(R,mage)).play,{fatigue:1,bennies:3,pp:10});a.deepEqual(G.rest(R,mage)(card(0,{pp:12})),{add:{}});a.deepEqual(G.rest(R,null)(card(0,{pp:3})),{add:{}});
});
test('desfazer não apaga o que outra pessoa mudou depois',()=>{
 const before=card(1,{shaken:0}),after=act(before,G.damage(R,1)),undo=G.undo(R,before,after);
 let now=act(after,{add:{wounds:1,bennies:-1}});now=act(now,undo);a.deepEqual([now.wounds,now.play.shaken,now.play.bennies],[2,0,2]);
 a.equal(act(act(after,{set:{shaken:0}}),undo).play.shaken,0);a.equal(G.undo(R,before,before),null);
});
test('estado e penalidade do cartão',()=>{
 a.deepEqual(G.status(R,card()),['ok','Bem']);a.equal(G.status(R,card(2,{shaken:1}))[1],'Abalado');a.equal(G.status(R,card(2,{shaken:1,incapacitated:1}))[1],'Incapacitado');a.equal(G.status(R,card(0,{fatigue:2}))[1],'Exausto');
 a.equal(G.penalty(R,card(4,{fatigue:1,distracted:1,bound:1},5)),6);
});
test('navio usa os provisórios só onde falta resposta',()=>{
 const s=M.initial('nau'),d=G.ship(M,P,{...s,commonCrew:1},{u:{wealth:6}});a.deepEqual([d.cp,d.em,d.base],[3,6,10000]);a.deepEqual(d.guess,{cp:false,base:true,em:true,crew:false});
 a.equal(G.ship(M,P,s,{u:{wealth:6}}).cp,0,'oficiais nao contam na tripulacao');
 const mine=G.ship(M,P,{...s,baseValue:500,emOverride:3,commonCrew:0},{});a.deepEqual([mine.cp,mine.em,mine.base,mine.guess.cp,mine.guess.base,mine.guess.em],[0,3,500,false,false,false]);
 a.equal(G.ship(M,P,{...s,commonCrew:40},{}).cp,6);a.equal(G.ship(M,P,M.initial(),{}),null);a.equal(G.ship(M,P,{...M.initial('brig'),morale:0,commonCrew:12},{}).cp,0);
 for(const [id,n] of Object.entries(P.N4.valor))a.equal(M.shipMap[id].maxCrew,n);
});
const npc={name:'Guarda do cais: "Zé"; ~velho',wild:false,count:6,attrs:{agility:6,smarts:4,spirit:6,strength:8,vigor:8},skills:'lutar d8+1, Fighting d6; Rezar alto d4\nAtirar d6'};
test('perícias do NPC: nome em português, o que falta e as contas',()=>{
 const x=G.skills('Lutar d8+1, percepção, Perceber D6, Conhecimento Geral d4',F.SKILLS);a.deepEqual(x.list.map(s=>[s.name,s.en,s.die,s.mod]),[['Lutar','Fighting',8,1],['Perceber','Notice',6,0],['Conhecimento Geral','Common Knowledge',4,0]]);a.deepEqual(x.bad,['percepção']);
 a.deepEqual(G.stats(npc,F.SKILLS),{parry:6,toughness:6,pace:6});
});

const K=c=>c.repeat(32);
async function table(t){
 const b=createBridge({hold:30,limit:400});await new Promise(r=>b.server.listen(0,'127.0.0.1',r));const port=b.server.address().port,m={port,made:[],stuck:[]};
 m.post=(url,body)=>new Promise((ok,no)=>{const r=http.request({host:'127.0.0.1',port,path:url,method:'POST',agent:false,headers:{Host:'localhost:'+port,Origin:'http://localhost:'+port,'Content-Type':'application/json'}},x=>{x.resume();x.on('end',()=>ok(x.statusCode))});r.on('error',no);r.end(JSON.stringify(body))});
 m.panel=async()=>{m.es?.destroy();await new Promise(ok=>{m.es=http.get({host:'127.0.0.1',port,path:'/eventos',agent:false,headers:{Host:'localhost:'+port}},r=>{let buf='';r.setEncoding('utf8');r.on('error',()=>{});r.on('data',d=>{buf+=d;let i;while((i=buf.indexOf('\n\n'))>=0){const e=buf.slice(0,i),v=e.match(/^event: (npc\w*)\ndata: (.*)$/);buf=buf.slice(i+2);if(v)m[v[1]==='npc'?'made':'stuck'].push(JSON.parse(v[2]).id)}});ok()})});await m.post('/vinculos',{links:[]});await m.post('/valores',{online:true,players:{}})};
 await m.panel();t.after(()=>{m.es.destroy();b.server.close();b.server.closeAllConnections()});return m;
}
const line=(id,extra={},scene='Cais; "norte" ~1')=>G.line(id,{...npc,...extra},K('c'),{name:scene},F);
test('NPCs em massa nascem uma vez no FG, com o encontro da cena',lua,async t=>{
 const m=await table(t),w=FG.world(m.port,[['id-1','Ana',0]]);w.command('on');const turns=async n=>{for(let i=0;i<n;i++)await w.turn()};
 const lines=[line(K('a')),line(K('b'),{name:'Capitão',wild:true,count:1,skills:''})];a.equal(await m.post('/npcs',{lines}),200);
 // Resposta perdida e campanha recarregada: a mesma linha volta e nada duplica.
 a.equal(await w.turn(),'mesapirata4;teste'); // negociação sem dados antes do primeiro lote
 a.match(await w.turn({drop:true}),/P~/);w.retry();a.equal(await w.turn(),'mesapirata4;teste');await turns(2);a.deepEqual(m.made.sort(),[K('a'),K('b')]);
 const n=p=>w.eval(`(DB.getValue('npc.id-00001.${p}') or '')`);a.equal(n('name'),npc.name);a.deepEqual([n('parry'),n('toughness'),n('pace'),n('wildcard')],[6,6,6,0]);a.equal(w.eval("DB.getValue('npc.id-00001.vigor')[1]"),'d8');
 a.deepEqual([n('skills.id-00001.name'),n('skills.id-00001.skillmod'),n('skills.id-00003.name')],['Fighting',1,'Rezar alto']);a.equal(w.eval("DB.getValue('npc.id-00002.wildcard')"),1);
 const e=p=>w.eval(`(DB.getValue('combat.id-00001.${p}') or '')`);a.equal(e('name'),'Cais; "norte" ~1');a.deepEqual([e('actorlist.id-00001.count'),e('actorlist.id-00002.count')],[6,1]);a.equal(w.eval("select(2,DB.getValue('combat.id-00001.actorlist.id-00002.link'))"),'npc.id-00002');
 a.equal(e('actorlist.id-00001.faction'),'foe');a.equal(e('actorlist.id-00002.link'),'npc');
 const all=()=>w.tree('npc')+w.tree('combat'),still=all();await m.panel();m.made.length=0;await m.post('/npcs',{lines});await turns(3);a.equal(all(),still,'painel recarregado antes de anotar');a.deepEqual(m.made.sort(),[K('a'),K('b')]);a.equal(w.chat.filter(x=>/NPCs importados/.test(x)).length,1);
 await m.post('/npcs',{lines:[line(K('d'),{count:3})]});await turns(3);a.equal(w.eval("DB.getValue('combat.id-00001.actorlist.id-00003.count')"),3,'a cena continua no mesmo encontro');a.deepEqual(m.stuck,[]);a.equal(w.wounds('id-1'),0);
});
test('registro pela metade é refeito, e extensão antiga gera aviso em vez de repetir sem fim',lua,async t=>{
 const m=await table(t),w=FG.world(m.port,[['id-1','Ana',0]]);w.run(`DB.setValue('npc.id-00001','mesapirata.npc','string','${K('a')}')`);
 w.command('on');await m.post('/npcs',{lines:[line(K('a'))]});for(let i=0;i<3;i++)await w.turn();a.equal((w.tree('npc').match(/"npc"/g)||[]).length,1);a.equal(w.eval("DB.getValue('npc.id-00001.name')"),npc.name);
 const old=await table(t),v=FG.world(old.port,[['id-1','Ana',0]]);v.run('MesaPirataNpc.receive=function() return 0 end');v.command('on');await old.post('/npcs',{lines:[line(K('a'))]});let sent=0;for(let i=0;i<6;i++)sent+=/\nP~/.test(await v.turn());a.equal(sent,3);a.deepEqual(old.stuck,[K('a')]);
});
test('trinta NPCs de uma vez chegam em lotes; a ponte recusa linha estranha',lua,async t=>{
 const m=await table(t),w=FG.world(m.port,[['id-1','Ana',0]]),ids=Array.from({length:30},(_,i)=>i.toString(16).padStart(32,'0'));w.command('on');await m.post('/npcs',{lines:ids.map(id=>line(id))});for(let i=0;i<5;i++)await w.turn();a.equal(new Set(m.made).size,30);a.equal((w.tree('npc').match(/"npc"/g)||[]).length,30);
 for(const bad of ['P~x',line(K('a'))+'\nX~npc/id-00001',line(K('a'))+'~mais',7])a.equal(await m.post('/npcs',{lines:[bad]}),400);
});
test('extensão de NPC só usa ASCII e está registrada',()=>{const d=path.join(__dirname,'../naval/fg/extension/');a.doesNotMatch(fs.readFileSync(d+'scripts/mesa_pirata_npc.lua','utf8'),/[^\x00-\x7F]/);a.match(fs.readFileSync(d+'extension.xml','utf8'),/mesa_pirata_npc\.lua/)});

test('retry explícito pelo novo go rearma a mesma chave NPC sem duplicar no FG',lua,async t=>{
 const m=await table(t),w=FG.world(m.port,[['id-1','QA',0]]),id=K('a'),lines=[line(id)];
 w.command('on');w.run('oldReceive=MesaPirataNpc.receive;MesaPirataNpc.receive=function() return 0 end');
 const queue=rev=>m.post('/npcs',{lines,attempts:{[id]:rev}});a.equal(await queue(100),200);
 let sent=0;for(let i=0;i<6;i++)sent+=/\nP~/.test(await w.turn());a.equal(sent,3);
 a.equal(await queue(100),200);a.equal(/\nP~/.test(await w.turn()),false,'eco do mesmo go não rearma');
 a.equal(await queue(101),200);a.equal(/\nP~/.test(await w.turn()),true,'novo go rearma');
 w.run('MesaPirataNpc.receive=oldReceive');for(let i=0;i<5;i++)await w.turn();a.ok(m.made.includes(id));
 const first=w.tree('npc')+w.tree('combat');a.equal(await queue(102),200);for(let i=0;i<4;i++)await w.turn();a.equal(w.tree('npc')+w.tree('combat'),first,'retry mesma chave não duplica registros');
 a.equal(await m.post('/npcs',{lines,attempts:{[id]:-1}}),400,'timestamp inválido não rearma');
});