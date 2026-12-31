'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const FG=require('./fg-simulado.cjs');assert.ok(FG.available,'Fengari requerido');
const src=()=>fs.readFileSync(path.join(__dirname,'../naval/fg/extension/scripts/mesa_pirata_navios_acoes_core.lua'),'utf8');
function world(){
 const w=FG.world(0,[]);
 w.run(`
 local a=DB.createNode("vehicle.id-00001");DB.setValue(a,"vehicletoughness","string","12 (3)")
 local b=DB.createNode("vehicle.id-00002");DB.setValue(b,"vehicletoughness","string","")
 vct=DB.createNode("combattracker.combatantgroups.id-00001.combatants.id-00001");
 DB.setValue(vct,"link","windowreference","vehicle","vehicle.id-00001");
 DB.setValue(vct,"kind","string","vehicle");DB.setValue(vct,"main.wounds","number",-2)
 DB.setValue(vct,"vehicletoughness","string","13 (4)")
 nodes={vct}; callsNative={}
 CombatManager.getCombatantNodes=function() return nodes end
 CombatManager2={isVehicleCombatant=function(n)return DB.getValue(n,"kind","")=="vehicle" end}
 VehicleManager={getToughness=function(n) callsNative[#callsNative+1]=DB.getPath(n);if n==vct then return 13,4 else return 12,3 end end,
 isVehicle=function(a)return a.recordname==DB.getPath(vct) and a.class=="ct" end}
 CharacterManager={getActorShortcut=function(c,n)return {class=c,recordname=DB.getPath(n)} end}
 DamageTypeManager={getDamageThreshold=function(a,f) assert(a.recordname==DB.getPath(vct) and f=="main.wounds"); return 4 end}
 `);
 w.run(src());return w;
}
test('leitura nativa usa os gerenciadores do FG e distingue ficha, CT e ferimentos; não grava',()=>{
 const w=world();w.run(`
 DB.setValue=function() error("somente leitura") end
 local x=readNativeVehicle("vehicle.id-00001"); assert(x.ok,x.code)
 assert(x.record.toughness==12 and x.record.armor==3)
 assert(x.combat.stats.toughness==13 and x.combat.stats.armor==4)
 assert(x.combat.wounds.signed==-2 and x.combat.wounds.taken==2 and x.combat.wounds.threshold==4)
 assert(#callsNative==2 and not x.hull and not x.maxHull)`);
});
test('sem CT, duplicidade ou tipo errado: não infere ferimentos nem valor de casco',()=>{
 const w=world();w.run(`
 nodes={};local x=readNativeVehicle("vehicle.id-00001");assert(x.ok and not x.combat and x.combatStatus=="not_in_tracker")
 nodes={vct,vct};x=readNativeVehicle("vehicle.id-00001");assert(x.ok and not x.combat and x.combatStatus=="ambiguous_tracker")
 nodes={vct};DB.setValue(vct,"kind","string","pc")
 x=readNativeVehicle("vehicle.id-00001");assert(x.ok and not x.combat)
 x=readNativeVehicle("vehicle.id-00002");assert(x.ok and not x.record)
 assert(not readNativeVehicle("charsheet.id-00001").ok)
 assert(not readNativeVehicle("vehicle.id-99999").ok)
 Session.IsHost=false;assert(not readNativeVehicle("vehicle.id-00001").ok)`);
});
test('API indisponível, valor inválido ou falha de leitura não retorna zeros inventados',()=>{
 const w=world();w.run(`
 DamageTypeManager.getDamageThreshold=function() error("sem contexto") end
 local x=readNativeVehicle("vehicle.id-00001");assert(x.ok and x.combat and not x.combat.wounds and x.combat.woundsStatus=="unavailable")
 DamageTypeManager.getDamageThreshold=function()return 4 end
 DB.setValue(vct,"main.wounds","number",2)
 x=readNativeVehicle("vehicle.id-00001");assert(not x.combat.wounds)
 VehicleManager.getToughness=function()return -1,0 end
 x=readNativeVehicle("vehicle.id-00001");assert(x.ok and not x.record and not x.combat.stats)`);
});
