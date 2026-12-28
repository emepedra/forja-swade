'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path');
const E=require('../naval/equipamento-acao.js');
const {world}=require('./fg-simulado.cjs');
const file=path.join(__dirname,'../naval/fg/extension/scripts/mesa_pirata_equipamento.lua');
const q={kind:'e',item:'id-00001',target:'-'};
test('request validation: explicit, own item key only and preserve target',()=>{
 assert(E.valid(q));assert(E.valid({...q,kind:'g'}));
 for(const x of [{target:'x'},{kind:'r'},{item:'other.weaponlist.id'},{item:''},{item:'a'.repeat(65)}])assert.equal(E.valid({...q,...x}),false)
});
test('native simulated weapon flags and ammo state; no rolls, no debit',()=>{
 const w=world(1,[['id-01','Lia de teste',0]]);
 w.run('MesaPirataEquipamento=setmetatable({},{__index=_G}); local _ENV=MesaPirataEquipamento;\n'+fs.readFileSync(file,'utf8'));
 w.weapon('id-01','id-00001','Sabre',1);w.weapon('id-01','id-00002','Besta',2);w.weapon('id-01','id-00003','No baú',0);
 w.put('id-01','weaponlist.id-00002.ammo.max',4);w.put('id-01','weaponlist.id-00002.ammo.used',2);
 w.combatant('id-01','Lia',{sheet:'id-01'});w.combatant('id-02','Alvo de teste',{});
 const node='DB.findNode("charsheet.id-01")';
 w.run('TargetingManager.notifyAddTarget(CombatManager.getCTFromNode('+node+'),DB.findNode("'+w.ctPath('id-02')+'"))');
 const action=(kind,id,target='-')=>w.eval('MesaPirataEquipamento.perform('+node+','+JSON.stringify(target)+','+JSON.stringify(kind)+','+JSON.stringify(id)+')');
 assert.equal(action('e','id-00001'),'ok');assert.equal(w.get('id-01','weaponlist.id-00001.carried'),2);
 assert.equal(action('e','id-00001'),'ok');assert.equal(action('g','id-00002'),'ok');assert.equal(w.get('id-01','weaponlist.id-00002.carried'),1);
 assert.equal(w.get('id-01','weaponlist.id-00002.ammo.used'),2);
 assert.equal(action('e','id-00003'),'acao');assert.equal(action('e','id-00004'),'acao');assert.equal(action('g','id-00001','x'),'acao');
 assert.equal(w.aims('id-01'),'Alvo de teste');assert.equal(w.rolls(),'');
 const rows=w.eval('(function() local r={} MesaPirataEquipamento.rows('+node+',"id-01",r);return table.concat(r,",") end)()');
 assert.match(rows,/A~id-01~g~id-00001/);assert.match(rows,/A~id-01~e~id-00002/);assert(!rows.includes('id-00003'));
 w.endFight();assert.equal(action('g','id-00001'),'fora');
});
