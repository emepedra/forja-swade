'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{lua,lauxlib,lualib,to_luastring:s,to_jsstring:j}=require('fengari'),{create,parseSnapshot,parseAck,validate}=require('./ponte-movimento.cjs');
const source=fs.readFileSync(path.join(__dirname,'extension/scripts/mesa_pirata_movimento.lua'),'utf8');
function fg(){
 const L=lauxlib.luaL_newstate();lualib.luaL_openlibs(L);
 const run=code=>{if(lauxlib.luaL_dostring(L,s(code)))throw Error(j(lua.lua_tostring(L,-1)))};
 const get=code=>{run('return '+code);const v=lua.lua_type(L,-1)===lua.LUA_TNUMBER?lua.lua_tonumber(L,-1):j(lauxlib.luaL_tolstring(L,-1));lua.lua_settop(L,0);return v};
 run(`
 Session={IsHost=true};map={path="image.id-1.image"};map2={path="image.id-2.image"};moves=0;adds=0;distCalls=0;local function token(ix,container,x,y)
  local t={x=x,y=y};t.getPosition=function() return t.x,t.y end;t.getContainerNode=function() return container end;t.getId=function() return ix end;
  t.setPosition=function(a,b) moves=moves+1;t.x=a;t.y=b end;t.delete=function() t.deleted=true end;return t;
 end
 pc={path="ct.pc1",name="Personagem de papel",token="demo",pc=true,t=token(1,map,100,100)};
 other={path="ct.ref",name="Alvo ficticio",token="demo2",vis=true,t=token(2,map,300,100)};
 othermap={path="ct.longe",vis=true,t=token(3,map2,50,50)};
 hidden={path="ct.secret",name="Nunca publicar",vis=false,t=token(4,map,20,20)};
 newbie={path="ct.pc2",name="Outro PJ",pc=true,token="demo"};
 DB={getPath=function(n) return n.path end,getValue=function(n,k,d) return n[k] or d end};
 ctrl={getDatabaseNode=function() return map end,getImageSize=function() return 600,500 end,getGridSize=function() return 100 end};
 ImageManager={getActiveImages=function() return {ctrl} end};
 CombatManager={getSortedCombatantList=function() return {pc,other,othermap,hidden,newbie} end,getTokenFromCT=function(n) return n.t end,addTokenFromCT=function(m,n,x,y) adds=adds+1;return token(8,m,x,y) end};
 CombatManager2={isPCCombatant=function(n) return n.pc end,isCombatantVisibleToClient=function(n) return n.vis end};
 TokenManager={linkToken=function(n,t) n.t=t end,updateVisibility=function() end};
 TargetingManager={updateTargetsFromCT=function() end};
 Token={getDistanceBetween=function(a,b) distCalls=distCalls+1;if a.getContainerNode()~=b.getContainerNode() then return nil end;return math.abs(a.x-b.x)/100 end};
 `);
 run(source);return {run,get,snapshot:()=>get('snapshot()'),exec:wire=>get('execute('+JSON.stringify(wire)+')')};
}
const cmd=(id='1234567890abcdef',op='move',ct='ct.pc1',token='1',fromX='100',fromY='100',x='200',y='100',ref='ct.ref',map='image.id-1.image')=>[op,id,ct,map,token,fromX,fromY,x,y,ref].join('~');
test('mapa e dois tokens visíveis; consulta não inclui inimigo oculto',()=>{let w=fg(),s=parseSnapshot(w.snapshot());a.equal(s.maps[0].grid,100);a.ok(s.tokens.some(x=>x.ct==='ct.pc2'&&x.tokenId===null));a.ok(!s.tokens.some(x=>x.ct==='ct.secret'));a.ok(!s.tokens.some(x=>x.ct==='ct.longe'));});
test('Lua chama setPosition e getDistanceBetween nativos; coordenadas antes/depois, não calcula distância',()=>{let w=fg(),r=parseAck(w.exec(cmd()));a.equal(r.code,'ok');a.deepEqual(r.before,{x:100,y:100});a.deepEqual(r.after,{x:200,y:100});a.equal(r.distanceBefore,2);a.equal(r.distanceAfter,1);a.equal(w.get('moves'),1);a.equal(w.get('distCalls'),2);a.deepEqual(parseAck(w.exec(cmd())),r);a.equal(w.get('moves'),1)});
test('recusa stale, outro CT, mapa diferente, bounds, comando arbitrário e referencia oculta',()=>{let w=fg();for(const args of [
 ['a1234567890abcde','move','ct.pc1','1','90'],
 ['b1234567890abcde','move','ct.ref'],['c1234567890abcde','move','ct.pc1','1','100','100','601'],
 ['d1234567890abcde','evil'],['e1234567890abcde','move','ct.pc1','1','100','100','200','100','ct.secret'],
 ['f1234567890abcde','move','ct.pc1','1','100','100','200','100','ct.longe']
 ])a.notEqual(parseAck(w.exec(cmd(...args))).code,'ok');a.equal(w.get('moves'),0)});
test('coloca PJ sem token com caminho nativo e vínculo, não duplica',()=>{let w=fg(),first=cmd('1111111111111111','place','ct.pc2','-','-','-','150','120');a.equal(parseAck(w.exec(first)).code,'ok');a.equal(w.get('adds'),1);a.equal(w.get('newbie.t.getId()'),8);a.equal(parseAck(w.exec(cmd('2222222222222222','place','ct.pc2','-','-','-','160','120'))).code,'exists');a.equal(w.get('adds'),1)});
test('medição avulsa não move; sem token de referência não inventa distância',()=>{let w=fg();a.equal(parseAck(w.exec(cmd('3333333333333333','measure'))).distanceAfter,2);a.equal(w.get('moves'),0);a.equal(parseAck(w.exec(cmd('4444444444444444','move','ct.pc1','1','100','100','200','100','-'))).distanceAfter,null)});
test('bridge localhost: snapshot → pedido → fio único → confirmação Lua, bloqueia navegador',async t=>{
 const w=fg(),b=create({delay:2});await new Promise(r=>b.server.listen(0,'127.0.0.1',r));t.after(()=>{b.server.close();b.server.closeAllConnections()});
 const base='http://127.0.0.1:'+b.server.address().port;
 const poll=async ack=>await (await fetch(base+'/fg/poll?s='+encodeURIComponent(w.snapshot())+'&a='+encodeURIComponent(ack||''))).text();
 const header={'X-MP-POC':'movimento-v1','Content-Type':'application/json'};await poll('');
 const body={op:'move',ct:'ct.pc1',map:'image.id-1.image',tokenId:'1',fromX:100,fromY:100,x:200,y:100,reference:'ct.ref'};
 let r=await fetch(base+'/command',{method:'POST',headers:header,body:JSON.stringify(body)});a.equal(r.status,202);let id=(await r.json()).id;
 let wire=await poll('');a.match(wire,/^MPM1;move~/);let ack=w.exec(wire.slice(5));a.equal(await poll(ack),'MPM1;');a.equal(w.get('moves'),1);
 let status=await (await fetch(base+'/status',{headers:header})).json();a.equal(status.last.id,id);a.equal(status.last.distanceAfter,1);a.equal(status.tokens.find(t=>t.ct==='ct.pc1').x,200);
 a.equal((await fetch(base+'/command',{method:'POST',headers:header,body:JSON.stringify(body)})).status,400);
 a.equal((await fetch(base+'/status',{headers:{...header,Origin:'https://outside.invalid'}})).status,403);
});
