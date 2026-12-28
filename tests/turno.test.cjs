const {test}=require('node:test'),a=require('node:assert/strict'),FG=require('./fg-simulado.cjs'),A=require('../naval/acao.js'),{dec}=require('../personagem/ficha-fg.js');
const lua={skip:!FG.available&&'instale fengari'};
const mock=(port=47841)=>{
 const w=FG.world(port,[['id-1','Oficial de Papel',0],['id-2','Guardião Fictício',0]]);
 w.combatant('id-00001','Oficial de Papel',{sheet:'id-1',side:'friend'});w.combatant('id-00002','Guardião',{sheet:'id-2',side:'friend'});
 w.run(`local g1=DB.createNode("sim.turno1"); local g2=DB.createNode("sim.turno2"); DB.setValue(g1,"initiative.value","string","ace"); DB.setValue(g1,"initiative.suit","string","clubs"); DB.setValue(g2,"initiative.value","string","joker");
 CombatManager.getActiveCT=function() return ct["id-1"] end;
 CombatManager2.getGroupFromCombatant=function(n) return n==ct["id-1"] and g1 or g2 end;
 multi=false; chase=false; passed=0; held=0;
 CombatManager2.getGroupCombatantNodes=function(g) if multi then return {ct["id-1"],ct["id-2"]} end return {g==g1 and ct["id-1"] or ct["id-2"]} end;
 CombatManager2.isGroupOnHold=function(g) return DB.getValue(g,"deal",1)==0 end;
 CombatManager2.deliverEndTurnMessage=function(n) passed=passed+1 end;
 CombatManager2.nextActor=function() DB.setValue(ct["id-1"],"active","number",0);DB.setValue(ct["id-2"],"active","number",1); CombatManager.getActiveCT=function() return ct["id-2"] end end;
 CombatManager2.performOnHoldToggle=function(g) held=held+1; DB.setValue(g,"deal","number",0); CombatManager2.nextActor() end;
 QuickChaseManager={isAnyChaseActive=function() return chase end};
 DB.setValue(ct["id-1"],"active","number",1);DB.setValue("combattracker","round","number",3);`);
 return w;
};
const request=(w,op,round=3,sheet='id-1',target='-')=>w.eval(`MesaPirataTurno.perform(DB.findNode("charsheet.${sheet}"),"${target}","${op}-${round}")`);
test('protocolo t só permite passar/aguardar rodada válida, preservando alvos',()=>{const q={id:'1234abcd',kind:'t',target:'-',item:'pass-3'};a.equal(A.valid(q),true);for(const patch of [{target:'x'},{item:'end-3'},{item:'status'},{item:'hold-0'},{item:'hold-1000'}])a.equal(A.valid({...q,...patch}),false)});
test('carta e turno próprios: ações liberadas só ao personagem ativo',lua,()=>{let w=mock();const s=A.read(w.eval('MesaPirataAcao.scene()'),dec);a.equal(s.scene.list[0].turn,true);const list=s.sheets['id-1'].acts.filter(v=>v.kind==='t');a.deepEqual(list.map(v=>v.item),['status','pass-3','hold-3']);a.match(list[0].note,/Ás.*Paus/);a.deepEqual(s.sheets['id-2'].acts.filter(v=>v.kind==='t').map(v=>v.item),['status']);});
test('turno correto avança pelo método nativo e não modifica alvos',lua,()=>{let w=mock();w.run('TargetingManager.notifyAddTarget(ct["id-1"],ct["id-2"])');a.equal(request(w,'pass'),'ok');a.equal(w.eval('passed'),1);a.equal(w.aims('id-1'),'Guardião');a.equal(request(w,'pass'),'turno');a.equal(w.eval('passed'),1)});
test('aguardar uma vez por vez e passa ao próximo sem comando do mestre',lua,()=>{let w=mock();a.equal(request(w,'hold'),'ok');a.equal(w.eval('held'),1);a.equal(request(w,'hold'),'turno');a.equal(w.eval('held'),1)});
test('recusa rodada obsoleta, PJ alheio, grupo compartilhado, chase e alvo alterado',lua,()=>{let w=mock();for(const args of [['pass',2],['pass',3,'id-2'],['pass',3,'id-1','x']])a.notEqual(request(w,...args),'ok');w.run('multi=true');a.equal(request(w,'pass'),'turno');w.run('multi=false;chase=true');a.equal(request(w,'hold'),'turno');a.equal(w.eval('passed+held'),0)});
test('método não suportado não inventa ação ou muda banco',lua,()=>{let w=mock();w.run('CombatManager2.performOnHoldToggle=nil');a.equal(request(w,'hold'),'turno');a.equal(w.eval('held'),0)});

test('pedido HTTP até Lua, fila e retry preservam o turno e executam só uma vez',lua,async t=>{
 const {createBridge}=require('../naval/fg/ponte.cjs'),http=require('node:http'),b=createBridge({hold:15,limit:400});
 await new Promise(r=>b.server.listen(0,'127.0.0.1',r));const port=b.server.address().port;
 t.after(()=>{b.server.close();b.server.closeAllConnections()});
 const post=(path,body)=>new Promise((ok,no)=>{let req=http.request({host:'127.0.0.1',port,path,method:'POST',agent:false,headers:{Host:'localhost:'+port,Origin:'http://localhost:'+port,'Content-Type':'application/json'}},r=>{r.resume();r.on('end',()=>ok(r.statusCode))});req.on('error',no);req.end(JSON.stringify(body))});
 let req;await new Promise(ok=>{req=http.get({host:'127.0.0.1',port,path:'/eventos',agent:false,headers:{Host:'localhost:'+port}},r=>{r.resume();ok()})});t.after(()=>req.destroy());await post('/vinculos',{links:[{id:'id-1',uid:'u1',link:'abcdef12',from:'forja'},{id:'id-2',uid:'u2',link:'abcdef34',from:'forja'}]});await post('/valores',{online:true,players:{}});
 const w=mock(port);w.command('on');for(let i=0;i<4;i++)await w.turn();
 const q={sheet:'id-1',id:'123abdef',target:'-',kind:'t',item:'pass-3'};
 a.equal(await post('/acao',q),200);for(let i=0;i<4;i++)await w.turn();a.equal(w.get('id-1','mesapirata.acao'),'123abdef-ok');a.equal(w.eval('passed'),1);
 a.equal(await post('/acao',q),200);for(let i=0;i<4;i++)await w.turn();a.equal(w.eval('passed'),1);
 a.equal(await post('/acao',{...q,id:'123abdee',target:'x'}),400);
});
