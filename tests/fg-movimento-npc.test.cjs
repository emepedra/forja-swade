'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),FG=require('./fg-simulado.cjs'),{createBridge}=require('../naval/fg/ponte.cjs'),UI=require('../naval/fg-movimento-ui.js');
const combos=[['id-00002','Aliado Extra','friend',0],['id-00003','Aliado Wild Card','friend',1],['id-00004','Inimigo Extra','foe',0],['id-00005','Inimigo Wild Card','foe',1]];
test('Mestre local pode colocar, mover e medir NPC visível das quatro combinações sem perder limites e autorização',{skip:!FG.available&&'fengari ausente'},async t=>{
 const b=createBridge({hold:10,limit:400});await new Promise(ok=>b.server.listen(0,'127.0.0.1',ok));t.after(()=>{b.server.close();b.server.closeAllConnections()});
 const port=b.server.address().port,base='http://127.0.0.1:'+port,w=FG.world(port,[['id-1','PJ de Papel',0]]);
 w.combatant('id-00001','PJ de Papel',{sheet:'id-1',side:'friend'});
 for(const [id,name,side,wild] of combos){w.combatant(id,name,{side});w.ctSet(id,'wildcard',wild)}
 w.combatant('id-00006','NPC oculto',{side:'foe',vis:0});
 w.run([
 'local map=DB.createNode("image.id-00001.image");local serial=0;moves=0;places=0;distanceCalls=0;local tokens={};',
 'local function newToken(x,y) serial=serial+1;local t={x=x,y=y,id=serial};t.getPosition=function()return t.x,t.y end;t.getContainerNode=function()return map end;t.getId=function()return t.id end;t.setPosition=function(x,y)moves=moves+1;t.x=x;t.y=y end;t.delete=function()t.deleted=true end;return t end',
 'for _,n in ipairs(order)do DB.setValue(n,"token","string","fake-token") end',
 'ImageManager={getActiveImages=function()return {{getDatabaseNode=function()return map end,getImageSize=function()return 1200,1200 end,getGridSize=function()return 50 end}}end}',
 'CombatManager.getTokenFromCT=function(n)return tokens[n]end',
 'CombatManager.addTokenFromCT=function(m,n,x,y)places=places+1;return newToken(x,y)end',
 'TokenManager={linkToken=function(n,t)tokens[n]=t end,updateVisibility=function()end}',
 'TargetingManager.updateTargetsFromCT=function()end',
 'Token={getDistanceBetween=function(a,b)distanceCalls=distanceCalls+1;return math.abs(a.x-b.x)/50 end}'
 ].join('\n'));
 const request=(route,body,headers={})=>fetch(base+route,{method:body?'POST':'GET',headers:{'X-MP-POC':'movimento-v1','Content-Type':'application/json',...headers},...(body?{body:JSON.stringify(body)}:{})});
 const turns=async n=>{for(let i=0;i<n;i++)await w.turn()},status=async()=>await(await request('/movimento/status')).json();
 w.command('on');await turns(6);let s=await status(),map=s.maps[0].map,pj=w.ctPath('id-00001');
 a.equal(s.tokens.length,5,'PJ + quatro NPCs visíveis, nenhum oculto');
 a.ok(s.tokens.every(x=>x.asset));
 const submit=async payload=>{const r=await request('/movimento/command',payload);a.equal(r.status,202);const {id}=await r.json();await turns(6);const next=await status();a.equal(next.last.id,id);a.equal(next.last.code,'ok');return next};
 s=await submit(UI.request(s,pj,map,'',{x:125,y:125}));
 for(const [i,[id,name]] of combos.entries()){
  const actor=w.ctPath(id),x=225+i*100;
  a.equal(s.tokens.find(x=>x.ct===actor).pc,false);
  s=await submit(UI.request(s,actor,map,pj,{x,y:125}));a.equal(s.last.distanceAfter,(x-125)/50);
  s=await submit(UI.request(s,actor,map,pj,{x:x+50,y:125}));a.equal(s.last.distanceAfter,(x+50-125)/50);
  s=await submit(UI.request(s,actor,map,pj,null));a.equal(s.last.distanceBefore,s.last.distanceAfter);
  a.equal(s.tokens.find(x=>x.ct===actor).x,x+50);
 }
 a.equal(w.eval('places'),5);a.equal(w.eval('moves'),4);a.equal(s.tokens.some(t=>t.ct===w.ctPath('id-00006')),false);
 a.equal((await request('/movimento/command',{op:'place',ct:w.ctPath('id-00006'),map,x:10,y:20})).status,400);
 a.equal((await request('/movimento/command',{op:'place',ct:pj,map,x:20,y:20})).status,400);
 a.equal((await request('/movimento/command',{op:'measure',ct:pj,map,reference:w.ctPath('id-00002')},{Origin:'https://outside.invalid'})).status,403);
});

