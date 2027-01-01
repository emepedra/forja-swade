const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const FG=require('./fg-simulado.cjs');
assert.ok(FG.available,'Fengari necessário para esta suíte');
const src=()=>fs.readFileSync(path.join(__dirname,'../naval/fg/extension/scripts/mesa_pirata_navios_core.lua'),'utf8');
function setup(){
 const w=FG.world(0,[['id-00001','A',0],['id-00002','B',0]]);
 w.run('DB.createNode("vehicle.id-00001"); DB.createNode("vehicle.id-00002"); DB.setValue("vehicle.id-00002","name","string","Brig Teste"); DB.createNode("npc.id-00001"); DB.setValue("npc.id-00001","name","string","NPC Teste")');
 w.run('DB.setPublic=function(n,b) n.public=b end; DB.isPublic=function(n) return n.public==true end'); const script=src();w.run(script);
 w.run(`p={role="player",id="charsheet.id-00001"}; q={role="player",id="charsheet.id-00002"}; gm={role="master",id="master"};
 ships={a={recordPath="vehicle.id-00001",roles={helm={kind="player",id=p.id}},npcs={}},
 b={recordPath="vehicle.id-00002",roles={helm={kind="npc",id="npc.id-00001"},spare={}},npcs={["npc.id-00001"]=true}}};
 r=configure(ships,{[p.id]="a",[q.id]="b"}); assert(r.ok,r.code)`);
 return w;
}
test('pedido mantém posto anterior, somente mestre recusa ou autoriza; aprovação libera',()=>{
 const w=setup();w.run(`
 r=apply(p,{kind="requestShip",shipId="b"},0,"req"); assert(r.ok,r.code)
 assert(snapshot().memberships[p.id]=="a");assert(snapshot().ships.a.roles.helm.id==p.id)
 assert(not apply(q,{kind="decideShipRequest",requestId="req",approve=true},1,"bad").ok)
 assert(apply(gm,{kind="decideShipRequest",requestId="req",approve=false},1,"deny").ok)
 assert(snapshot().memberships[p.id]=="a");assert(snapshot().ships.a.roles.helm.id==p.id)
 assert(apply(p,{kind="requestShip",shipId="b"},2,"req2").ok)
 assert(apply(gm,{kind="decideShipRequest",requestId="req2",approve=true},3,"yes").ok)
 assert(snapshot().memberships[p.id]=="b");assert(not snapshot().ships.a.roles.helm.id)
 assert(snapshot().ships.b.roles.helm.kind=="npc")`);
});
test('disputa CAS e substituição de NPC preserva cadastro e FG; idempotência após recarregar',()=>{
 const w=setup();w.run(`
 assert(apply(p,{kind="requestShip",shipId="b"},0,"req").ok)
 assert(apply(gm,{kind="decideShipRequest",requestId="req",approve=true},1,"yes").ok)
 assert(apply(p,{kind="selectRole",shipId="b",roleId="helm"},2,"claim").ok)
 assert(apply(q,{kind="selectRole",shipId="b",roleId="helm"},2,"other").code=="conflict")
 assert(apply(q,{kind="selectRole",shipId="b",roleId="helm"},3,"other").code=="occupied")
 assert(snapshot().ships.b.npcs["npc.id-00001"])
 assert(DB.getValue("npc.id-00001","name","")=="NPC Teste")`);
 w.run(src()); // novo carregamento Lua, a ficha DB permanece
 w.run(`
 assert(snapshot().revision==3 and snapshot().ships.b.roles.helm.id==p.id)
 assert(apply(p,{kind="selectRole",shipId="b",roleId="helm"},2,"claim").replayed)
 assert(apply(q,{kind="selectRole",shipId="b",roleId="spare"},3,"claim").code=="duplicate_id")
 assert(snapshot().revision==3)`);
});
test('host obrigatório; configuração não sobrepõe; navio apagado é recusado sem derrubar os outros',()=>{
 const w=setup();w.run(`
 assert(not configure(ships,{}).ok)
 Session.IsHost=false
 assert(not snapshot());assert(not apply(p,{kind="requestShip",shipId="b"},0,"req").ok)
 Session.IsHost=true;DB.deleteNode(DB.findNode("vehicle.id-00002"))
 assert(not apply(p,{kind="requestShip",shipId="b"},0,"req").ok)
 assert(snapshot() and not snapshot().ships.b and snapshot().ships.a)`);
});
test('não autoriza segunda tomada de posto livre, nem clona estado; nenhuma ação mecânica',()=>{
 const w=setup();w.run(`
 assert(apply(p,{kind="requestShip",shipId="b"},0,"req").ok)
 assert(apply(gm,{kind="decideShipRequest",requestId="req",approve=true},1,"yes").ok)
 assert(apply(p,{kind="selectRole",shipId="b",roleId="spare"},2,"claim").ok)
 assert(apply(q,{kind="selectRole",shipId="b",roleId="spare"},2,"other").code=="conflict")
 assert(apply(q,{kind="selectRole",shipId="b",roleId="spare"},3,"other").code=="occupied")
 assert(not apply(p,{kind="navalAction",shipId="b"},3,"bad").ok)
 local v=snapshot(); v.memberships[p.id]="a"; assert(snapshot().memberships[p.id]=="b")`);
});

test('registro privado e falha fechada se o mestre compartilhar accidentalmente a raiz',()=>{
 const w=setup();w.run(`
 assert(DB.findNode("mesapirata_core_naval").public==false)
 DB.setPublic(DB.findNode("mesapirata_core_naval"),true)
 assert(not snapshot())
 assert(not apply(p,{kind="requestShip",shipId="b"},0,"req").ok)`);
});

test('saldo persistido recuperado em outra VM com os registros FG restaurados, sem novo provisionamento',()=>{
 const w=setup();w.run('assert(apply(p,{kind="requestShip",shipId="b"},0,"req").ok)');
 const state=w.eval('DB.getValue(DB.findNode("mesapirata_core_naval"),"state","")');
 const second=FG.world(0,[['id-00001','A',0],['id-00002','B',0]]);
 second.run('DB.createNode("vehicle.id-00001"); DB.createNode("vehicle.id-00002"); DB.setValue("vehicle.id-00002","name","string","Brig Teste"); DB.createNode("npc.id-00001"); DB.createNode("mesapirata_core_naval"); DB.isPublic=function() return false end; DB.setPublic=function() end');
 second.run('DB.setValue(DB.findNode("mesapirata_core_naval"),"state","string",'+JSON.stringify(state)+')');
 second.run(src());
 second.run(`assert(snapshot().revision==1)
 assert(apply({role="master",id="master"},{kind="decideShipRequest",requestId="req",approve=true},1,"yes").ok)
 assert(snapshot().memberships["charsheet.id-00001"]=="b")`);
});
test('falha de escrita antes do commit preserva revisão; perda de resposta depois do commit permite recibo',()=>{
 const w=setup();w.run(`
 local set=DB.setValue;DB.setValue=function() error("falha") end
 assert(not apply(p,{kind="requestShip",shipId="b"},0,"req").ok)
 assert(snapshot().revision==0)
 DB.setValue=function(...) set(...);error("falha simulada") end
 assert(not apply(p,{kind="requestShip",shipId="b"},0,"req").ok)
 DB.setValue=set
 assert(apply(p,{kind="requestShip",shipId="b"},0,"req").replayed)
 assert(snapshot().revision==1)`);
});

test('pipeline HTTP pareado e Lua FG: comandos enfileirados só confirmam após ACK, conflito e NPC preservado',async t=>{
 const http=require('node:http'),{createBridge}=require('../naval/fg/ponte.cjs');
 const bridge=createBridge({setup:{mode:'campaign'},enableNavalCore:true,hold:1,limit:10});
 await new Promise(r=>bridge.server.listen(0,'127.0.0.1',r));
 const port=bridge.server.address().port,events=[];
 let stream,buf='',ticket;
 t.after(()=>{stream?.destroy();bridge.server.closeAllConnections();bridge.server.close()});
 const post=async(route,body,auth=ticket)=>fetch('http://localhost:'+port+route,{method:'POST',headers:{Origin:'http://localhost:'+port,'Content-Type':'application/json',...(auth?{'x-mp-campaign':auth}:{})},body:JSON.stringify(body)});
 const w=FG.world(port,[['id-00001','A',0],['id-00002','B',0]]);
 w.run('DB.setPublic=function(n,b) n.public=b end; DB.isPublic=function(n) return n.public==true end; DB.createNode("vehicle.id-00001"); DB.createNode("vehicle.id-00002"); DB.setValue("vehicle.id-00002","name","string","Brig Teste"); DB.createNode("npc.id-00001")');
 w.run('MesaPirataNaviosCore=setmetatable({},{__index=_G}); local _ENV=MesaPirataNaviosCore\n'+src());
 w.run(`assert(MesaPirataNaviosCore.configure({a={recordPath="vehicle.id-00001",roles={helm={kind="player",id="charsheet.id-00001"}},npcs={}},b={recordPath="vehicle.id-00002",roles={helm={kind="npc",id="npc.id-00001"}},npcs={["npc.id-00001"]=true}}},{["charsheet.id-00001"]="a",["charsheet.id-00002"]="b"}).ok)`);
 const pc='a'.repeat(32),qc='b'.repeat(32),linkP='12345678',linkQ='23456789';
 w.text('id-00001','mesapirata.ficha',pc);w.text('id-00002','mesapirata.ficha',qc);
 w.command('on');await w.turn();
 ticket=(await (await post('/campanha/iniciar',{},null)).json()).attempt; assert.ok(ticket);
 await w.turn();const code=w.chat.join(' ').match(/\b\d{8}\b/)[0];
 const once=(await (await post('/campanha/confirmar',{code})).json()).once;assert.ok(once);
 await new Promise(ok=>{stream=http.get({hostname:'localhost',family:4,port,path:'/eventos?once='+once,agent:false},res=>{res.setEncoding('utf8');res.on('data',d=>{buf+=d;for(let i;(i=buf.indexOf('\n\n'))>=0;){const x=buf.slice(0,i);buf=buf.slice(i+2);const m=/event: ([\w-]+)\ndata: (.*)/.exec(x);if(m)events.push([m[1],JSON.parse(m[2])]);}});ok();});});
 assert.equal((await post('/core-map-policy',{room:'a'.repeat(32),blocked:true})).status,200);
 assert.equal((await post('/vinculos',{links:[{id:'id-00001',uid:'p',link:linkP,from:'forja'},{id:'id-00002',uid:'q',link:linkQ,from:'forja'}]})).status,200);
 assert.equal((await post('/valores',{online:true,players:{}})).status,200);
 for(let i=0;i<10;i++)await w.turn();
 const beat=events.filter(e=>e[0]==='vivo').at(-1)[1],sessionId=beat.sessionId;
 assert.ok(events.some(e=>e[0]==='core-navios-status'&&e[1].revision===0));
 const player=(n,kind,revision,other={})=>({id:String(n).padStart(32,'0'),sessionId,revision,kind,shipId:'b',sheet:'id-00001',uid:'p',link:linkP,characterId:pc,...other});
 const request=player(1,'requestShip',0);
 assert.equal((await post('/core-navios',request,'wrong-ticket')).status,403);
 assert.equal((await post('/core-navios',{...request,uid:'q'})).status,400);
 assert.equal((await post('/core-navios',request)).status,200);
 const outcome=id=>events.find(e=>e[0]==='core-navios-result'&&e[1].id===id)?.[1];
 assert.equal(outcome(request.id),undefined);
 for(let i=0;i<8&&!outcome(request.id);i++)await w.turn();
  assert.equal(outcome(request.id).ok,true);assert.equal(outcome(request.id).revision,1);
 const pendingPhoto='7'.padStart(32,'0');assert.equal((await post('/core-navios-read',{id:pendingPhoto,sessionId})).status,200);
 for(let i=0;i<10&&!events.some(e=>e[0]==='core-navios-snapshot'&&e[1].id===pendingPhoto);i++)await w.turn();
 let pending=events.find(e=>e[0]==='core-navios-snapshot'&&e[1].id===pendingPhoto)?.[1];
 assert.equal(pending.requests[0].id,request.id);
 assert.equal(pending.memberships.find(m=>m.id==='charsheet.id-00001').shipId,'a');
 assert.equal(pending.ships.find(s=>s.id==='a').roles[0].occupant.id,'charsheet.id-00001');
 const approve={id:'2'.padStart(32,'0'),sessionId,revision:1,kind:'decideShipRequest',requestId:request.id,approve:true};
 assert.equal((await post('/core-navios',approve)).status,200);
 for(let i=0;i<8&&!outcome(approve.id);i++)await w.turn();
 assert.equal(outcome(approve.id).ok,true);
 const claim=player(3,'selectRole',2,{roleId:'helm'}),rival=player(4,'selectRole',2,{roleId:'helm',sheet:'id-00002',uid:'q',link:linkQ,characterId:qc});
 assert.equal((await post('/core-navios',claim)).status,200);assert.equal((await post('/core-navios',rival)).status,200);
 for(let i=0;i<12&&!outcome(rival.id);i++)await w.turn();
 assert.equal(outcome(claim.id).ok,true);assert.equal(outcome(rival.id).code,'conflict');
 const second={...rival,id:'5'.padStart(32,'0'),revision:3};
 assert.equal((await post('/core-navios',second)).status,200);
 for(let i=0;i<8&&!outcome(second.id);i++)await w.turn();
 assert.equal(outcome(second.id).code,'occupied');
 const priorReceipts=events.filter(e=>e[0]==='core-navios-result'&&e[1].id===claim.id).length;
 assert.equal((await post('/core-navios',claim)).status,200);
 for(let i=0;i<2;i++)await w.turn();
 assert.equal(events.filter(e=>e[0]==='core-navios-result'&&e[1].id===claim.id).length,priorReceipts+1);
 w.run('assert(MesaPirataNaviosCore.snapshot().ships.b.roles.helm.id=="charsheet.id-00001"); assert(MesaPirataNaviosCore.snapshot().ships.b.npcs["npc.id-00001"])');
  assert.ok(events.filter(e=>e[0].startsWith('core-navios')&&e[0]!=='core-navios-snapshot').every(e=>!JSON.stringify(e[1]).includes('npc.id-00001')));
 const rid='6'.padStart(32,'0');
 assert.equal((await post('/core-navios-read',{id:rid,sessionId},'wrong-ticket')).status,403);
 assert.equal((await fetch('http://127.0.0.1:'+port+'/fg/navios-core?sid='+sessionId)).status,403);
 assert.equal((await post('/core-navios-read',{id:rid,sessionId})).status,200);
 for(let i=0;i<12&&!events.some(e=>e[0]==='core-navios-snapshot'&&e[1].id===rid);i++)await w.turn();
 const snap=events.find(e=>e[0]==='core-navios-snapshot'&&e[1].id===rid)?.[1];assert.ok(snap);
 assert.equal(snap.revision,3);
 assert.equal(snap.ships.find(s=>s.id==='b').name,'Brig Teste');
 assert.equal(snap.ships.find(s=>s.id==='b').roles.find(r=>r.id==='helm').occupant.id,'charsheet.id-00001');
 assert.deepEqual(snap.requests,[]);
 assert.ok(!JSON.stringify(snap).includes('receipts')&&!JSON.stringify(snap).includes('npc.id-00001'));
});


test('fila local ignora ACK antecipado, nonce falso, sessão trocada e vínculo revogado',()=>{
 const {naviosCore}=require('../naval/fg/navios-core.cjs'),sid='a'.repeat(32),cid='b'.repeat(32);
 let live=true,session=sid,bind={uid:'p',link:'12345678'},out=[];
 const opts={enabled:true,live:()=>live,matches:s=>s===session,binding:()=>bind,sheets:()=>[{id:'id-00001',ficha:cid,link:'12345678'}],emit:(kind,x)=>out.push([kind,x])};
 const q=naviosCore(opts),body={id:'c'.repeat(32),sessionId:sid,revision:0,kind:'requestShip',shipId:'b',sheet:'id-00001',uid:'p',link:'12345678',characterId:cid};
 q.beat(sid,'0');assert.equal(q.submit(body),true);
 assert.equal(q.ack([body.id,'0'.repeat(32),'ok','1','no'].join('~')),false);
 const sent=q.commands()[0].split('~');q.beat(sid,'1');
 assert.equal(q.ack([body.id,'0'.repeat(32),'ok','1','no'].join('~')),false);
 bind={...bind};assert.equal(q.ack([body.id,sent[2],'ok','1','no'].join('~')),false);
 assert.equal(q.commands().length,0);
 assert.equal(out.filter(([k,v])=>k==='core-navios-result'&&v.ok).length,0);
 q.reset();session='d'.repeat(32);q.beat(session,'1');
 assert.equal(q.submit(body),false);
 const disabled=naviosCore({...opts,enabled:false});disabled.beat(session,'1');assert.equal(disabled.submit({...body,sessionId:session}),false);
});

test('provisionamento local explícito enumera apenas registros FG e não persiste até confirmação do host',()=>{
 const w=FG.world(0,[['id-00001','A',0]]);
 w.run('DB.setPublic=function(n,b) n.public=b end; DB.isPublic=function(n) return n.public==true end; DB.createNode("vehicle.id-00001"); DB.createNode("npc.id-00001")');
 w.run('MesaPirataNaviosCore=setmetatable({},{__index=_G}); local _ENV=MesaPirataNaviosCore\n'+src());
 w.run(`local m=MesaPirataNaviosCore
 local registered=0;Comm.registerSlashHandler=function(name,cb) assert(name=="navioscore"); registered=registered+1 end
 Session.IsHost=false;m.onInit();assert(registered==0);m.onCommand("navioscore","navio a id-00001")
 Session.IsHost=true;m.onInit();assert(registered==1)
 m.onCommand("navioscore","listar")
 m.onCommand("navioscore","navio fantasma id-99999")
 m.onCommand("navioscore","navio a id-00001")
 m.onCommand("navioscore","pj a id-00001")
 m.onCommand("navioscore","npc a id-00001")
 m.onCommand("navioscore","posto a capitao npc id-00001")
 m.onCommand("navioscore","posto a oficial livre")
 assert(not DB.findNode("mesapirata_core_naval"))
 m.onCommand("navioscore","resumo")
 m.onCommand("navioscore","confirmar")
 local s=m.snapshot();assert(s and s.revision==0 and not s.ships.fantasma)
 assert(s.ships.a.recordPath=="vehicle.id-00001" and s.ships.a.roles.capitao.id=="npc.id-00001")
 assert(s.memberships["charsheet.id-00001"]=="a")
 m.onCommand("navioscore","limpar")
 assert(m.snapshot().ships.a.roles.capitao.kind=="npc")`);
 assert.ok(w.chat.some(x=>x.includes('vehicle')&&x.includes('id-00001')));
});
