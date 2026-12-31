'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),http=require('node:http');
const {createBridge}=require('../naval/fg/ponte.cjs'),FG=require('./fg-simulado.cjs'),A=require('../naval/acao.js'),{dec}=require('../personagem/ficha-fg.js');
const lua={skip:!FG.available&&'instale as dependências (fengari)'};
async function table(t,opts={}){
 const b=createBridge({hold:30,limit:400,...opts});await new Promise(r=>b.server.listen(0,'127.0.0.1',r));const port=b.server.address().port,m={port,texts:[],answers:[],receipts:[]};
 m.post=(url,body)=>new Promise((ok,no)=>{const r=http.request({host:'127.0.0.1',port,path:url,method:'POST',agent:false,headers:{Host:'localhost:'+port,Origin:'http://localhost:'+port,'Content-Type':'application/json'}},x=>{x.resume();x.on('end',()=>ok(x.statusCode))});r.on('error',no);r.end(JSON.stringify(body))});
 await new Promise(ok=>{m.es=http.get({host:'127.0.0.1',port,path:'/eventos',agent:false,headers:{Host:'localhost:'+port}},r=>{let buf='';r.setEncoding('utf8');r.on('error',()=>{});r.on('data',d=>{buf+=d;let i;while((i=buf.indexOf('\n\n'))>=0){const e=buf.slice(0,i);buf=buf.slice(i+2);if(e.startsWith('event: '))m.onEvent?.(e.split('\n')[0].slice(7),JSON.parse(e.split('data: ')[1]));if(e.startsWith('event: cena'))m.texts.push(JSON.parse(e.split('data: ')[1]).text);if(e.startsWith('event: vivo'))m.sessionId=JSON.parse(e.split('data: ')[1]).sessionId;if(e.startsWith('event: acao')){const receipt=JSON.parse(e.split('data: ')[1]);m.answers.push(receipt.code);m.receipts.push(receipt)}}});ok()})});
 await m.post('/vinculos',{links:[{id:'id-1',uid:'u1',link:'abcdef12',from:'forja'},{id:'id-2',uid:'u2',link:'abcdef34',from:'forja'}]});await m.post('/valores',{online:true,players:{}});m.scene=()=>A.read(m.texts.at(-1),dec);
 t.after(()=>{m.es.destroy();b.server.close();b.server.closeAllConnections()});return m;
}
let n=0;const id=()=>(++n).toString(16).padStart(8,'0');
async function fight(t,opts){
 const m=await table(t,opts),w=FG.world(m.port,[['id-1','Ana',0],['id-2','Beto',0]]);w.weapon('id-1','id-00001','Sabre, "o velho"');w.weapon('id-1','id-00002','Guardada',1);w.die('id-1','skills.id-00001.skill','d8');w.text('id-1','skills.id-00001.name','Fighting');w.die('id-1','agility','d6');if(opts?.unskilled){w.text('id-1','skills.id-00015.name','(Unskilled)');w.die('id-1','skills.id-00015.skill','d4');w.text('id-1','skills.id-00015.bonuslist.id-00001.name','[Untrained]');w.put('id-1','skills.id-00015.bonuslist.id-00001.bonus',-2);}
 w.combatant('id-00001','Ana',{sheet:'id-1',side:'friend'});w.combatant('id-00002','Goblin');w.combatant('id-00003','Kraken secreto',{vis:0});w.combatant('id-00004','Barão Disfarçado',{known:0,nick:'Marujo'});
 w.command('on');m.ask=async(target,kind='-',item='-',sheet='id-1')=>{const q={sheet,id:id(),target,kind,item};a.equal(await m.post('/acao',q),200);return q};m.turns=async k=>{for(let i=0;i<k;i++)await w.turn()};await m.turns(4);return {m,w};
}
test('o site recebe a ordem, sem quem está escondido nem o nome de quem não foi identificado',lua,async t=>{
 const {m,w}=await fight(t),{scene,sheets}=m.scene();
 a.deepEqual(scene.list.map(c=>[c.name,c.side,c.sheet]),[['Ana','aliado','id-1'],['Goblin','inimigo',''],['Marujo','inimigo','']]);a.doesNotMatch(m.texts.join(),/Kraken|Bar=/);
 a.deepEqual(Object.keys(sheets),['id-1']);a.deepEqual(sheets['id-1'].acts.filter(x=>['w','s','a','p'].includes(x.kind)).map(x=>[x.kind,x.name,x.note]),[['w','Sabre, "o velho"',''],['s','Fighting','d8'],['a','agility','d6'],['a','smarts',''],['a','spirit',''],['a','strength',''],['a','vigor','']]);
 a.deepEqual(sheets['id-1'].acts.filter(x=>['e','g'].includes(x.kind)).map(x=>[x.kind,x.name]),[['g','Sabre, "o velho"'],['e','Guardada']]);
 const sent=m.texts.length;await m.turns(3);a.equal(m.texts.length,sent,'sem mudança, nada é enviado de novo');
 w.endFight();await m.turns(10);a.equal(m.scene().scene.list.length,0,'fim do combate');a.ok(m.scene().sheets['id-1'].acts.every(v=>v.kind==='a'||v.kind==='s'));
});
test('alvo do site muda no FG, e o alvo do FG chega ao site',lua,async t=>{
 const {m,w}=await fight(t);await m.ask(w.ctPath('id-00002'));await m.turns(4);a.equal(w.aims('id-1'),'Goblin');a.deepEqual(m.answers,['ok']);a.deepEqual(m.scene().sheets['id-1'].targets,[w.ctPath('id-00002')]);a.equal(w.rolls(),'');
 await m.ask(w.ctPath('id-00004'));await m.turns(2);a.equal(w.aims('id-1'),'Barão Disfarçado','o alvo novo substitui o antigo');await m.ask('x');await m.turns(2);a.equal(w.aims('id-1'),'');
});
test('ataque, perícia e atributo rolam uma vez contra o alvo',lua,async t=>{
 const {m,w}=await fight(t);await m.ask(w.ctPath('id-00002'),'w','id-00001');await m.turns(4);a.equal(w.rolls(),'ataque:id-1.weaponlist.id-00001>Goblin');
 await m.ask('-','s','id-00001');await m.ask('x','a','agility');await m.turns(5);a.equal(w.rolls().split('|').slice(1).join('|'),'teste:id-1.skills.id-00001.skill>Goblin|teste:id-1.agility>');a.deepEqual(m.answers,['ok','ok','ok']);
 a.equal(w.get('id-1','mesapirata.acao').slice(9),'ok');a.equal(w.eval("tostring(ModifierStack.applyTargeting('attackdice'))"),'false','o botão do mestre volta a valer');
});
test('dano usa o ataque que acertou',lua,async t=>{
 const {m,w}=await fight(t);w.hit('id-00002','id-1','id-00001',9);w.hit('id-00004','id-1','id-00001',2);await m.turns(5);const hits=m.scene().sheets['id-1'].hits;a.deepEqual(hits.map(h=>[h.name,h.target,h.raise]),[['Sabre, "o velho"',w.ctPath('id-00002'),true]]);
 await m.ask('-','d',hits[0].item);await m.turns(4);a.equal(w.rolls(),'dano:id-1.weaponlist.id-00001>Goblin');a.equal(m.scene().sheets['id-1'].hits.length,0);
 await m.ask('-','d',hits[0].item);await m.turns(2);a.equal(m.answers.at(-1),'acao');a.equal(w.rolls().split('|').length,1);
});
test('resposta perdida e FG recarregado não rolam de novo',lua,async t=>{
 const {m,w}=await fight(t);const q=await m.ask('-','w','id-00001');await w.turn({drop:true});a.equal(w.rolls(),'');w.retry();await m.turns(3);a.equal(w.rolls().split('|').length,1);a.deepEqual(m.answers,['ok']);
 await m.post('/acao',q);await m.turns(2);a.equal(w.rolls().split('|').length,1,'o mesmo pedido de novo');
});
test('recusa alvo escondido, item inexistente e quem não está no combate',lua,async t=>{
 const {m,w}=await fight(t);await m.ask(w.ctPath('id-00003'),'w','id-00001');await m.turns(2);await m.ask('-','w','id-00099');await m.turns(2);await m.ask('-','a','agility','id-2');await m.turns(2);
 a.deepEqual(m.answers,['alvo','acao','fora']);a.equal(w.rolls(),'');a.equal(w.aims('id-1'),'');
 for(const bad of [{kind:'z',item:'x'},{kind:'w',item:'a~b'},{kind:'w',item:'a\nR'},{kind:'-',item:'-',target:'-'},{kind:'w',item:'i',target:'a b'}])a.equal(await m.post('/acao',{sheet:'id-1',id:id(),target:'-',...bad}),400);
});
test('pedido velho é descartado em vez de rolar atrasado',lua,async t=>{
 const {m,w}=await fight(t,{patience:60});await m.ask('-','w','id-00001');await new Promise(r=>setTimeout(r,90));await m.turns(3);a.equal(w.rolls(),'');a.deepEqual(m.answers,['perdida']);
});
test('erro do ruleset no meio da rolagem não vira rolagem repetida',lua,async t=>{
 const {m,w}=await fight(t);w.run(`boom=DB.getChild('charsheet.id-1','weaponlist.id-00001')`);await m.ask('-','w','id-00001');await a.rejects(m.turns(3),/boom/);w.run('boom=nil');w.retry();await m.turns(3);a.deepEqual(m.answers,['erro']);a.equal(w.rolls(),'');
});

test('teste sem pericia anuncia e usa o no nativo, sem criar uma pericia nem inventar dados',lua,async t=>{
 const {m,w}=await fight(t,{unskilled:true}),id='id-00015';
 await m.turns(4);
 const a1=m.scene().sheets['id-1'].acts.filter(v=>v.key==='unskilled');
 a.deepEqual(a1.map(v=>[v.kind,v.item]),[['s',id]]);
 const before=w.tree('charsheet.id-1.skills').split('\n').sort();await m.ask(w.ctPath('id-00002'),'s',id);await m.turns(4);
 a.equal(w.rolls(),'teste:id-1.skills.'+id+'.skill>Goblin');a.equal(m.answers.at(-1),'ok');a.deepEqual(w.tree('charsheet.id-1.skills').split('\n').sort(),before);
 // Nunca inventa pericia arcana ou outra entrada para satisfazer pedido arbitrario.
 await m.ask('-','s','spellcasting');await m.turns(3);a.equal(m.answers.at(-1),'acao');a.equal(w.rolls().split('|').length,1);
 w.remove('id-1','skills',id);await m.turns(8);a.equal(A.read(w.eval('MesaPirataAcao.scene()'),dec).sheets['id-1'].acts.filter(v=>v.key==='unskilled').length,0);
 await m.ask('-','s',id);await m.turns(3);a.equal(m.answers.at(-1),'acao');
});
test('sem rastreador, so atributos e pericias reais, sem alvo ou ataques',lua,async t=>{
 const {m,w}=await fight(t,{unskilled:true});w.endFight();await m.turns(10);
 const raw=w.eval('MesaPirataAcao.scene()'),state=A.read(raw,dec);
 a.equal(state.scene.list.length,0);
 const items=state.sheets['id-1'].acts;
 a.ok(items.some(v=>v.item==='agility'&&v.kind==='a'));
 a.ok(items.some(v=>v.item==='id-00001'&&v.kind==='s'));
 a.ok(items.some(v=>v.key==='unskilled'));
 a.ok(items.every(v=>['a','s'].includes(v.kind)));
 const before=w.tree('charsheet.id-1.skills').split('\n').sort();
 await m.ask('x','a','agility');await m.ask('x','s','id-00001');await m.ask('x','s','id-00015');await m.turns(9);
 a.deepEqual(m.answers,['ok','ok','ok']);a.equal(w.rolls(),'teste:id-1.agility>|teste:id-1.skills.id-00001.skill>|teste:id-1.skills.id-00015.skill>');
 a.deepEqual(w.tree('charsheet.id-1.skills').split('\n').sort(),before);
 await m.ask('x','w','id-00001');await m.ask('-','s','id-00001');await m.ask(w.ctPath('id-00002'),'s','id-00001');await m.turns(9);
 a.deepEqual(m.answers.slice(3),['fora','fora','fora']);a.equal(w.rolls().split('|').length,3);
});
test('equipamento pela fila HTTP: guardar impede ataque obsoleto e equipar volta à lista sem rolagem',lua,async t=>{
 const {m,w}=await fight(t);const item='id-00001';w.put('id-1','weaponlist.'+item+'.ammo.max',4);w.put('id-1','weaponlist.'+item+'.ammo.used',2);
 await m.ask(w.ctPath('id-00002'));await m.turns(4);
 await m.ask('-','g',item);await m.turns(4);a.equal(w.get('id-1','weaponlist.'+item+'.carried'),1);a.equal(w.aims('id-1'),'Goblin');
 a.equal(w.get('id-1','weaponlist.'+item+'.ammo.used'),2);a.equal(w.rolls(),'');
 await m.ask('-','w',item);await m.turns(3);a.equal(m.answers.at(-1),'acao');a.equal(w.rolls(),'');
 await m.ask('-','e',item);await m.turns(4);a.equal(w.get('id-1','weaponlist.'+item+'.carried'),2);a.equal(w.rolls(),'');
 await m.ask('-','w',item);await m.turns(4);a.equal(m.answers.at(-1),'ok');a.match(w.rolls(),/Goblin/);
});

function simulateResolution(w){
 w.run(`
  local trait,damage
  ActorManager.getCreatureNodeName=function(actor) return actor.recordname end
  RollsManager={getUserDataTable=function(roll) return roll.user end,
   registerTraitResolutionSubHandler=function(_,f) trait=f end,
   registerResolutionSubHandler=function(_,f) damage=f end}
  MesaPirataAcao.initResults()
  local function wrap(original,callback)
   return function(actor,item,data)
    original(actor,item,data)
    resolveRoll=function(secret,source,result)
     callback({bSecret=secret,user=data},result,{recordname=source})
    end
    if autoResolve then autoResolve(actor,item,data,callback) end
   end
  end
  TraitManager.rollAttack=wrap(TraitManager.rollAttack,trait)
  TraitManager.rollTrait=wrap(TraitManager.rollTrait,trait)
  TraitManager.rollDamage=wrap(TraitManager.rollDamage,damage)
 `);
}
test('resolução só do pedido público e do próprio ator entra no recibo',lua,async t=>{
 const {m,w}=await fight(t);simulateResolution(w);
 const q={sheet:'id-1',sessionId:m.sessionId,id:id(),kind:'w',item:'id-00001',target:w.ctPath('id-00002')};
 a.equal(await m.post('/acao',q),200);await m.turns(1);
 w.run(`resolveRoll(true,'charsheet.id-1',{nTotal=99,bHit=true})
        resolveRoll(false,'charsheet.id-2',{nTotal=88,bHit=true})`);
 await m.turns(1);a.deepEqual(m.receipts,[]);
 w.run(`resolveRoll(false,'charsheet.id-1',{nTotal=8,bRaise=true,nParry=44,nToughness=55})`);
 await m.turns(3);
 a.deepEqual(m.receipts,[{id:q.sheet,acao:q.id,sessionId:q.sessionId,code:'ok',roll:{total:8,outcome:'raise'}}]);
});

test('Core até o FG simulado: dois jogadores, erro, acerto, dano, bene e passagem de turno',lua,async t=>{
 const {m,w}=await fight(t);
 simulateResolution(w);
 w.combatant('id-00005','Segundo PJ',{sheet:'id-2'});
 w.die('id-2','agility','d6');
 w.put('id-1','main.bennies',2);
 w.ctSet('id-00001','active',1);
 w.run(`
  DB.setValue('combattracker','round','number',3)
  CombatManager.getActiveCT=function() return ct['id-1'] end
  CombatManager2.getGroupFromCombatant=function(n) return n end
  CombatManager2.getGroupCombatantNodes=function(n) return {n} end
  CombatManager2.isGroupOnHold=function() return false end
  QuickChaseManager={isAnyChaseActive=function() return false end}
  CombatManager2.deliverEndTurnMessage=function() end
  CombatManager2.nextActor=function()
   DB.setValue(ct['id-1'],'active','number',0)
   DB.setValue(ct['id-2'],'active','number',1)
   CombatManager.getActiveCT=function() return ct['id-2'] end
  end
  BennyManager={consumeOneBenny=function(actor)
   local n=DB.findNode(actor.recordname)
   DB.setValue(n,'main.bennies','number',DB.getValue(n,'main.bennies')-1)
  end}
  score=2
  function autoResolve(actor,item,data,callback)
   if actor.recordname=='charsheet.id-2' then
    callback({user=data,bSecret=false},{nTotal=11,bRaise=true},actor);return
   end
   local damage=data.sPendingResultNodeName~=nil
   callback({user=data,bSecret=false},damage and {nDamage=10} or {nTotal=score,bHit=score>=5},actor)
   if not damage and score>=5 then
    local target=DB.findNode(data.aTargets[1].recordname)
    local hit=DB.createChild(DB.createChild(target,'pendingattacks'))
    DB.setValue(hit,'attackernodename','string',actor.recordname)
    DB.setValue(hit,'attacknodename','string',DB.getPath(item))
    DB.setValue(hit,'attackresult','number',1)
    DB.setValue(hit,'attackscore','number',score)
    DB.setValue(hit,'defensescore','number',5)
   end
  end`);
 await m.turns(5);
 const [one,two]=await require('./core-combat-sim.cjs').players(m);
 async function drive(p){
  let done=false;p.finally(()=>{done=true});
  for(let i=0;!done&&i<35;i++)await w.turn();
  const result=await p;a.equal(result.ok,true,JSON.stringify(result));return result.data;
 }
 const targetId=w.ctPath('id-00002'),first={id:'w:id-00001',targetId,requestId:'miss'};
 const both=Promise.all([one.command('action',first),two.command('action',{id:'a:agility',requestId:'other'})]);
 await drive(both.then(data=>({ok:true,data})));
 const [miss,other]=await both;
 a.equal(other.ok,true,JSON.stringify(other));a.deepEqual(other.data.roll,{total:11,outcome:'raise'});
 a.deepEqual(miss.data.roll,{total:2,outcome:'failure'});
 a.equal(m.scene().sheets['id-1'].hits.length,0);
 const count=w.rolls();
 a.deepEqual((await one.command('action',first)).data,miss.data);
 a.equal(w.rolls(),count);
 w.run('score=7');
 const hit=await drive(one.command('action',{...first,requestId:'hit'}));
 a.deepEqual(hit.roll,{total:7,outcome:'success'});
 await m.turns(4);
 const [pendingHit]=m.scene().sheets['id-1'].hits;
 const damage=await drive(one.command('action',{id:'d:'+pendingHit.item,requestId:'damage'}));
 a.deepEqual(damage.roll,{total:10,damage:10});
 const spend={id:'b:spend',requestId:'bene'};
 const spending=one.command('action',spend);
 for(let i=0;i<12&&w.get('id-1','main.bennies')===2;i++)await w.turn();
 a.equal(w.get('id-1','main.bennies'),1);
 const previous=m.sessionId;
 w.retry();await m.turns(5);
 a.notEqual(m.sessionId,previous);
 a.equal((await spending).pending,true);
 a.equal((await one.command('action',spend)).pending,true);a.equal(w.get('id-1','main.bennies'),1);
 const turn=(await one.query('combat')).data;
 a.equal(turn.myTurn,true);a.equal((await two.query('combat')).data.myTurn,false);
 await drive(one.command('endTurn',{sessionId:turn.sessionId,turnId:turn.turnId,requestId:'pass'}));
 await m.turns(4);
 a.equal((await two.query('combat')).data.myTurn,true);
 a.equal(w.rolls().split('|').length,4);
});
