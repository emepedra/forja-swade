const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');

test('Level Up exige liberação explícita na mesa e distingue queda de conexão de ficha local',()=>{
 const menu={},store={mode:'firebase'},data={unlocks:{arcane:true}};
 let access=true,view=null;
 const context={ForjaAccess:{isAllowed:()=>access},ForjaFicha:{viewing:()=>view},
  S:{phase:'play'},document:{querySelector:()=>null,querySelectorAll:()=>[menu]}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../naval/nivel.js'),'utf8'),context);
 const api=context.ForjaNivel;
 api.update(store,data,true);
 assert.equal(api.allowed(),false);
 assert.equal(menu.hidden,true);
 data.unlocks.levelUp=1;
 api.update(store,data,true);
 assert.equal(api.allowed(),false);
 data.unlocks={levelUp:true};
 api.update(store,data,true);
 assert.equal(api.allowed(),true);
 access=false;
 assert.equal(api.allowed(),false);
 access=true;view='outra';
 assert.equal(api.allowed(),false);
 view=null;
 api.update(store,data,false);
 assert.equal(api.allowed(),false);
 assert.equal(menu.hidden,true);
 api.update(store,{},true);
 assert.equal(api.allowed(),false);
 api.update({mode:'local'},{},true);
 assert.equal(api.allowed(),true);
 assert.equal(menu.hidden,false);
 // Party Level cap: libera apenas enquanto avancos do jogador < partyLevel
 const ctx2={ForjaAccess:{isAllowed:()=>true},ForjaFicha:{viewing:()=>null},
  S:{phase:'play',advanceLog:[{id:'a1'},{id:'a2'}]},document:{querySelector:()=>null,querySelectorAll:()=>[]}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../naval/nivel.js'),'utf8'),ctx2);
 ctx2.ForjaNivel.update({mode:'firebase'},{unlocks:{partyLevel:2}},true);
 assert.equal(ctx2.ForjaNivel.allowed(),false);
 ctx2.ForjaNivel.update({mode:'firebase'},{unlocks:{partyLevel:3}},true);
 assert.equal(ctx2.ForjaNivel.allowed(),true);
 ctx2.ForjaNivel.update({mode:'firebase'},{unlocks:{partyLevel:0}},true);
 assert.equal(ctx2.ForjaNivel.allowed(),false);
});
