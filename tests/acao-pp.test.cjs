'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {lua,lauxlib,lualib,to_luastring:s,to_jsstring:j}=require('fengari');
const file=path.join(__dirname,'../naval/fg/extension/scripts/mesa_pirata_pp.lua');
function world(){
 const L=lauxlib.luaL_newstate();lualib.luaL_openlibs(L);
 function run(code){if(lauxlib.luaL_dostring(L,s(code)))throw Error(j(lua.lua_tostring(L,-1)));if(lua.lua_gettop(L)===0)return;let v=lua.lua_type(L,-1)===lua.LUA_TNUMBER?lua.lua_tonumber(L,-1):j(lauxlib.luaL_tolstring(L,-1));lua.lua_settop(L,0);return v}
 run(`pc={path='charsheet.id-1',b=2,pools={}}; other={path='charsheet.id-2',b=2,pools={}}
 magic={path=pc.path..'.arcanebackgrounds.id-a',powerpoints=5,powerpointsmax=8,name='Magic',pool=true}
 faith={path=pc.path..'.arcanebackgrounds.id-b',powerpoints=0,powerpointsmax=4,name='Faith',pool=true}
 hidden={path=pc.path..'.arcanebackgrounds.id-c',powerpoints=8,powerpointsmax=8,name='No PP',pool=false}
 rival={path=other.path..'.arcanebackgrounds.id-z',powerpoints=8,powerpointsmax=8,name='Other',pool=true}
 pc.pools={['id-a']=magic,['id-b']=faith,['id-c']=hidden};other.pools={['id-z']=rival}
 Session={IsHost=true}; noppoff=true; spent=0; regained=0
 OptionsManager={isOption=function(s,v) return s=='NOPP' and v=='off' and noppoff end}
 DB={getPath=function(n) return n.path end,getValue=function(n,p,d) if p==nil then return n.parent[n.field] end;if p=='main.bennies' then return n.b end;local v=n[p];if v==nil then return d end;return v end,getChildren=function(n,p) return p=='arcanebackgrounds' and n.pools or {} end,getChild=function(n,p) if n[p]~=nil then return {path=n.path..'.'..p,parent=n,field=p} end end}
 ArcaneManager={nodeToEntity=function(n) return {bPowerPoints=n.pool,sName=n.name} end}
 CharacterManager={getActorShortcut=function(_,n) return {node=n} end}
 ActionConsumables={changeAmount=function(n,a,unit) n.parent[n.field]=n.parent[n.field]+a;spent=spent+1 end}
 Interface={getString=function() return 'PP' end}
 BennyManager={consumeBennyToRegainPowerPoints=function(a,src,n) a.node.b=a.node.b-1;n.powerpoints=math.min(n.powerpoints+5,n.powerpointsmax);regained=regained+1 end}
 function add(k,id,name,key,note) out=out..k..':'..id..':'..note..';' end
 out='' `);
 if(fs.existsSync(file))run(fs.readFileSync(file,'utf8'));return run
}
test('manual consumption only debits a native pool belonging to the actor',()=>{
 const r=world();assert.equal(r('return type(ppPerform)'),'function');
 assert.equal(r("return ppPerform(pc,'-','s-id-a','00000001')"),'ok');assert.equal(r('return magic.powerpoints'),4);assert.equal(r('return rival.powerpoints'),8);assert.equal(r('return spent'),1);
 assert.equal(r("return ppPerform(pc,'-','s-id-z','00000002')"),'acao');assert.equal(r('return spent'),1);
 assert.equal(r("return ppPerform(pc,'-','s-id-b','00000002')"),'acao');assert.equal(r('return faith.powerpoints'),0);
 assert.equal(r("return ppPerform(pc,'targets','s-id-a','00000003')"),'alvo');assert.equal(r('return spent'),1);
});
test('disabled, individual or invalid pool is never debited or shown',()=>{
 const r=world();
 assert.equal(r("return ppPerform(pc,'-','s-id-c','00000001')"),'acao');
 r("noppoff=false;ppActions(pc,add)");assert.equal(r('return out'),'');
 assert.equal(r("return ppPerform(pc,'-','s-id-a','00000002')"),'acao');assert.equal(r('return magic.powerpoints'),5);
});
test('recovers via native bene use only when amount can improve',()=>{
 const r=world();
 assert.equal(r("return ppPerform(pc,'-','r-id-a','00000001')"),'ok');assert.equal(r('return pc.b'),1);assert.equal(r('return magic.powerpoints'),8);
 assert.equal(r("return ppPerform(pc,'-','r-id-a','00000002')"),'acao');assert.equal(r('return pc.b'),1);
 assert.equal(r("return ppPerform(pc,'-','r-id-b','00000003')"),'ok');assert.equal(r('return pc.b'),0);assert.equal(r('return faith.powerpoints'),4);
 r('faith.powerpoints=1');assert.equal(r("return ppPerform(pc,'-','r-id-b','00000004')"),'acao');assert.equal(r('return pc.b'),0);assert.equal(r('return regained'),2);
});
test('duplicate stale request is denied, mixed pool operations do not conflict',()=>{
 const r=world();
 assert.equal(r("return ppPerform(pc,'-','s-id-a','00000001')"),'ok');
 assert.equal(r("return ppPerform(pc,'-','s-id-a','00000001')"),'acao');
 assert.equal(r("return ppPerform(pc,'-','r-id-b','00000002')"),'ok');
 assert.equal(r("return ppPerform(pc,'-','s-id-a','00000001')"),'acao');
 assert.equal(r('return magic.powerpoints'),4);assert.equal(r('return spent'),1);
});
test('advertises spend and recover separately based on live pool balance (no magic for no-pool actor)',()=>{
 const r=world();r('ppActions(pc,add)');
 let out=r('return out');assert.match(out,/j:s-id-a:5\/8 PP;/);assert.match(out,/j:r-id-a:5\/8 PP;/);assert.match(out,/j:r-id-b:0\/4 PP;/);assert.doesNotMatch(out,/s-id-b|id-c|id-z/);
 r("blank={path='charsheet.blank',b=2,pools={}};out='';ppActions(blank,add)");assert.equal(r('return out'),'');
});
test('native failure and inconsistent balances do not fabricate a success',()=>{
 const r=world();r('ActionConsumables.changeAmount=function() end');
 assert.equal(r("return ppPerform(pc,'-','s-id-a','00000001')"),'acao');assert.equal(r('return magic.powerpoints'),5);
 r('BennyManager.consumeBennyToRegainPowerPoints=function() end');
 assert.equal(r("return ppPerform(pc,'-','r-id-a','00000002')"),'acao');assert.equal(r('return pc.b'),2);
 r('magic.powerpoints=9');assert.equal(r("return ppPerform(pc,'-','s-id-a','00000003')"),'acao');
});
