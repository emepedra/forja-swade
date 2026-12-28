'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),http=require('node:http'),FG=require('./fg-simulado.cjs'),{createBridge}=require('../naval/fg/ponte.cjs');
const lua={skip:!FG.available&&'instale fengari'};
function setup(port){
 const w=FG.world(port,[['id-1','Pessoa de Papel',0],['id-2','Referência de Papel',0]]);
 w.combatant('id-00001','Pessoa de Papel',{sheet:'id-1',side:'friend'});w.combatant('id-00002','Referência de Papel',{sheet:'id-2',side:'friend'});
 w.run(`
 local map=DB.createNode("image.id-00001.image");local serial=0;moves=0;places=0;distanceCalls=0;local tokens={};
 local function newToken(x,y) serial=serial+1;local t={x=x,y=y,id=serial};t.getPosition=function() return t.x,t.y end;t.getContainerNode=function() return map end;t.getId=function() return t.id end;
 t.setPosition=function(x,y) moves=moves+1;t.x=x;t.y=y end;t.delete=function() t.deleted=true end;return t end
 DB.setValue(ct["id-1"],"token","string","fake-a");DB.setValue(ct["id-2"],"token","string","fake-b");
 ImageManager={getActiveImages=function() return {{getDatabaseNode=function()return map end,getImageSize=function()return 1200,1200 end,getGridSize=function()return 50 end}}end};
 CombatManager.getTokenFromCT=function(n) return tokens[n] end
 CombatManager.addTokenFromCT=function(m,n,x,y) places=places+1;return newToken(x,y)end
 TokenManager={linkToken=function(n,t) tokens[n]=t end,updateVisibility=function()end}
 TargetingManager.updateTargetsFromCT=function() end
 Token={getDistanceBetween=function(a,b)distanceCalls=distanceCalls+1;return math.abs(a.x-b.x)/50 end}
 `);
 return w;
}
async function bridge(t){
 const b=createBridge({hold:10,limit:400});await new Promise(r=>b.server.listen(0,'127.0.0.1',r));t.after(()=>{b.server.close();b.server.closeAllConnections()});let port=b.server.address().port;
 const base='http://127.0.0.1:'+port;
 const request=(route,body,headers={})=>fetch(base+route,{method:body?'POST':'GET',headers:{'X-MP-POC':'movimento-v1','Content-Type':'application/json',...headers},...(body?{body:JSON.stringify(body)}:{})});
 const w=setup(port),turns=async n=>{for(let i=0;i<n;i++)await w.turn()},status=async()=>await (await request('/movimento/status')).json();
 return {b,w,turns,status,request};
}
test('/ponte on ativa os dois domínios na mesma porta e coloca e move PJ com recibo',lua,async t=>{
 const {b,w,turns,status,request}=await bridge(t);w.command('on');await turns(6);
 let s=await status();a.equal(s.capability,'movimento-v1');a.equal(s.online,true);a.equal(s.maps[0].width,1200);a.equal(b.state().sheets.length,2,'transporte da ficha simultâneo');
 const map=s.maps[0].map,A=s.tokens.find(x=>x.name==='Pessoa de Papel').ct,B=s.tokens.find(x=>x.name==='Referência de Papel').ct;
 let r=await request('/movimento/command',{op:'place',ct:A,map,x:225,y:225});a.equal(r.status,202);let id=(await r.json()).id;
 await turns(6);s=await status();a.equal(s.last.id,id);a.equal(s.last.code,'ok');a.equal(w.eval('places'),1);
 r=await request('/movimento/command',{op:'place',ct:B,map,x:375,y:225,reference:A});a.equal(r.status,202);await turns(6);s=await status();a.equal(s.last.distanceAfter,3);
 let first=s.tokens.find(x=>x.ct===A);
 r=await request('/movimento/command',{op:'move',ct:A,map,tokenId:first.tokenId,fromX:first.x,fromY:first.y,x:275,y:225,reference:B});a.equal(r.status,202);await turns(6);s=await status();
 a.equal(s.last.distanceBefore,3);a.equal(s.last.distanceAfter,2);a.equal(w.eval('moves'),1);a.equal(s.tokens.find(x=>x.ct===A).x,275);a.equal(b.state().sheets.length,2);
 a.equal((await request('/movimento/command',{op:'move',ct:A,map,tokenId:first.tokenId,fromX:225,fromY:225,x:300,y:225})).status,400);
 a.equal((await request('/movimento/status',null,{Origin:'https://outside.invalid'})).status,403);
 w.run('MesaPirataPonte.onCommand("ponte","off")');
 // Respostas que chegaram depois do desligamento não reabrem nenhum dos domínios.
 const waiting=w.calls.length;for(let i=0;i<waiting;i++)await w.turn();a.equal(w.calls.length,0);
});
test('ponte antiga, sem capability: movimento para e ficha não é interrompida',lua,async t=>{
 const b=http.createServer((req,res)=>{if(req.url.startsWith('/movimento/')){res.writeHead(404);res.end('indisponível')}else{res.writeHead(200);res.end('mesapirata4;esperando')}});
 await new Promise(r=>b.listen(0,'127.0.0.1',r));t.after(()=>{b.close();b.closeAllConnections()});
 const w=setup(b.address().port);w.command('on');await w.turn();await w.turn();
 a.equal(w.calls.filter(u=>u.includes('/movimento/')).length,0);a.ok(w.calls.some(u=>u.includes('/fg/sync')));
 a.ok(w.chat.some(s=>s.includes('Movimento indisponível')));await w.turn();a.ok(w.calls.some(u=>u.includes('/fg/sync')));
});

test('login Mestre por senha e movimento local coexistem sem partilhar tokens de acesso',async t=>{
 const b=createBridge({hold:5,setup:{emulator:true},profileLogin:async body=>body.senha==='senha-ficticia'?{status:200,data:{token:'aaa.bbb.ccc'}}:{status:401,data:{error:'invalid_credentials'}}});
 await new Promise(r=>b.server.listen(0,'127.0.0.1',r));const port=b.server.address().port;
 t.after(()=>{b.server.closeAllConnections();b.server.close()});
 const poll=await fetch('http://127.0.0.1:'+port+'/movimento/fg/poll?s=');a.equal(await poll.text(),'MPM1;');
 const login=await new Promise((ok,no)=>{const r=http.request({host:'127.0.0.1',port,path:'/api/mesa-pirata/acesso',method:'POST',headers:{Host:'localhost:'+port,Origin:'http://localhost:'+port,'Content-Type':'application/json'}},resp=>{let data='';resp.on('data',v=>data+=v);resp.on('end',()=>ok({status:resp.statusCode,data:JSON.parse(data)}))});r.on('error',no);r.end(JSON.stringify({acao:'login',perfil:'mestre',senha:'senha-ficticia'}))});
 a.equal(login.status,200);a.deepEqual(login.data,{token:'aaa.bbb.ccc'});
 const status=await fetch('http://127.0.0.1:'+port+'/movimento/status',{headers:{'X-MP-POC':'movimento-v1'}});
 a.equal(status.status,200);const value=await status.json();a.equal(value.capability,'movimento-v1');a.equal(value.online,true);a.doesNotMatch(JSON.stringify(value),/aaa\.bbb\.ccc|senha-ficticia/);
});
