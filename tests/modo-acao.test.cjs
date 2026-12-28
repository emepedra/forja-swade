'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),http=require('node:http');
const {createBridge}=require('../naval/fg/ponte.cjs'),FG=require('./fg-simulado.cjs'),A=require('../naval/acao.js'),{dec}=require('../personagem/ficha-fg.js');
const lua={skip:!FG.available&&'instale as dependências (fengari)'};
async function table(t,opts={}){
 const b=createBridge({hold:30,limit:400,...opts});await new Promise(r=>b.server.listen(0,'127.0.0.1',r));const port=b.server.address().port,m={port,texts:[],answers:[]};
 m.post=(url,body)=>new Promise((ok,no)=>{const r=http.request({host:'127.0.0.1',port,path:url,method:'POST',agent:false,headers:{Host:'localhost:'+port,Origin:'http://localhost:'+port,'Content-Type':'application/json'}},x=>{x.resume();x.on('end',()=>ok(x.statusCode))});r.on('error',no);r.end(JSON.stringify(body))});
 await new Promise(ok=>{m.es=http.get({host:'127.0.0.1',port,path:'/eventos',agent:false,headers:{Host:'localhost:'+port}},r=>{let buf='';r.setEncoding('utf8');r.on('error',()=>{});r.on('data',d=>{buf+=d;let i;while((i=buf.indexOf('\n\n'))>=0){const e=buf.slice(0,i);buf=buf.slice(i+2);if(e.startsWith('event: cena'))m.texts.push(JSON.parse(e.split('data: ')[1]).text);if(e.startsWith('event: acao'))m.answers.push(JSON.parse(e.split('data: ')[1]).code)}});ok()})});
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
