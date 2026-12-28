'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {lua,lauxlib,lualib,to_luastring:s,to_jsstring:j}=require('fengari');
const file=path.join(__dirname,'../naval/fg/extension/scripts/mesa_pirata_benes.lua');
function world(){
 const L=lauxlib.luaL_newstate();lualib.luaL_openlibs(L);
 function run(code){if(lauxlib.luaL_dostring(L,s(code)))throw Error(j(lua.lua_tostring(L,-1)));if(lua.lua_gettop(L)===0)return;let v=lua.lua_type(L,-1)===lua.LUA_TNUMBER?lua.lua_tonumber(L,-1):j(lauxlib.luaL_tolstring(L,-1));lua.lua_settop(L,0);return v}
 run(`pc={path='charsheet.id-1',b=2}; other={path='charsheet.id-2',b=2}; trait={path='charsheet.id-1.agility'}; rolls=0; mods=0
 nodes={[pc.path]=pc,[other.path]=other,[trait.path]=trait}
 Session={IsHost=true}
 DB={getPath=function(n) return n.path end, getValue=function(n,p,d) return p=='main.bennies' and n.b or d end,findNode=function(p) return nodes[p] end}
 CharacterManager={getActorShortcut=function(_,n) return {recordname=n.path} end}
 ActorManager={getCreatureNodeName=function(a) return a.recordname end}
 BennyManager={consumeOneBenny=function(a) nodes[a.recordname].b=nodes[a.recordname].b-1 end,consumeBennyToReRoll=function(a) nodes[a.recordname].b=nodes[a.recordname].b-1;return true end}
 ModifierManagerSW={applyTraitModifiers=function() mods=mods+1 end}
 TraitManager={rollTrait=function(a,n,data) rolls=rolls+1;lastData=data;lastNode=n end}
 RollsManager={registerTraitResolutionSubHandler=function(_,fn) hook=fn end,getUserDataTable=function(r) return r.data end}
 data={}; a={recordname=pc.path}`);
 if(fs.existsSync(file))run(fs.readFileSync(file,'utf8'));return run
}
test('spend uses only own native benes, and zero or hostile target is rejected',()=>{
 const r=world();assert.equal(r('return type(benesPerform)'),'function');
 assert.equal(r("return benesPerform(pc,'-','spend','00000001')"),'ok');assert.equal(r('return pc.b'),1);assert.equal(r('return other.b'),2);
 assert.equal(r("return benesPerform(pc,'combattracker.enemy','spend','00000002')"),'alvo');assert.equal(r('return pc.b'),1);
 assert.equal(r("return benesPerform(pc,'-','spend','00000003')"),'ok');assert.equal(r('return pc.b'),0);
 assert.equal(r("return benesPerform(pc,'-','spend','00000004')"),'acao');assert.equal(r('return pc.b'),0);
});
test('simple reroll is gated by native result, ownership, nonce and critical failure',()=>{
 const r=world();r("benesInit();benesPrepare(pc,trait,data,'12345678')");
 assert.equal(r("return benesPerform(pc,'-','r12345678','22345678')"),'acao');
 r("hook({data=data},{bCriticalFailure=false},a,{})");
 assert.equal(r("return benesPerform(other,'-','r12345678','22345678')"),'acao');
 assert.equal(r("return benesPerform(pc,'-','r12345678','22345678')"),'ok');
 assert.equal(r('return pc.b'),1);assert.equal(r('return rolls'),1);assert.equal(r('return mods'),1);assert.equal(r('return tostring(lastData.reroll)'),'true');
 assert.equal(r("return benesPerform(pc,'-','r12345678','22345678')"),'acao');assert.equal(r('return rolls'),1);
 r('hook({data=lastData},{bCriticalFailure=true},a,{})');
 assert.equal(r("return benesPerform(pc,'-','r22345678','32345678')"),'acao');assert.equal(r('return pc.b'),1);
});
test('native resolution of unrelated roll invalidates stale selection; no automatic arbitrary reroll',()=>{
 const r=world();r("benesInit();benesPrepare(pc,trait,data,'12345678');hook({data=data},{bCriticalFailure=false},a,{})");
 r('hook({data={}},{bCriticalFailure=false},a,{})');
 assert.equal(r("return benesPerform(pc,'-','r12345678','22345678')"),'acao');assert.equal(r('return pc.b'),2);
});
test('native failure to consume never triggers roll',()=>{
 const r=world();r("benesInit();benesPrepare(pc,trait,data,'12345678');hook({data=data},{bCriticalFailure=false},a,{});BennyManager.consumeBennyToReRoll=function() return false end");
 assert.equal(r("return benesPerform(pc,'-','r12345678','22345678')"),'acao');assert.equal(r('return rolls'),0);assert.equal(r('return pc.b'),2);
});
test('spending identical request does not debit twice, including if another request advanced',()=>{
 const r=world();
 assert.equal(r("return benesPerform(pc,'-','spend','00000001')"),'ok');assert.equal(r('return pc.b'),1);
 assert.equal(r("return benesPerform(pc,'-','spend','00000001')"),'acao');assert.equal(r('return pc.b'),1);
 r('pc.b=3');assert.equal(r("return benesPerform(pc,'-','spend','00000002')"),'ok');
 assert.equal(r("return benesPerform(pc,'-','spend','00000001')"),'acao');assert.equal(r('return pc.b'),2);
});
test('only advertises reroll after confirmed native result; spending uses no target',()=>{
 const r=world();
 r("benesInit();benesPrepare(pc,trait,data,'12345678'); entries=''; function add(k,i) entries=entries..k..':'..i..';' end; benesActions(pc,add)");
 assert.equal(r('return entries'),'b:spend;');
 r("hook({data=data},{bCriticalFailure=false},a,{});entries='';benesActions(pc,add)");
 assert.equal(r('return entries'),'b:spend;b:r12345678;');
});
test('un-targeted condition is checked again when native callback reports targets',()=>{
 const r=world();
 r("benesInit();benesPrepare(pc,trait,data,'12345678');hook({data=data},{bCriticalFailure=false},a,{other})");
 assert.equal(r("return benesPerform(pc,'-','r12345678','22345678')"),'acao');assert.equal(r('return pc.b'),2);
});
