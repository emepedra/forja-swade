'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),FG=require('./fg-simulado.cjs'),A=require('../naval/acao.js'),{dec}=require('../personagem/ficha-fg.js');
const lua={skip:!FG.available&&'fengari ausente'};
function setup({trained=false,combat=true}={}){
 const w=FG.world(47841,[['id-1','PJ Papel',0]]);
 w.die('id-1','strength','d6');
 if(trained){w.die('id-1','skills.id-00001.skill','d8');w.text('id-1','skills.id-00001.name','Fighting')}
 else{w.die('id-1','skills.id-00015.skill','d4');w.text('id-1','skills.id-00015.name','(Unskilled)');w.put('id-1','skills.id-00015.bonuslist.id-00001.bonus',-2)}
 if(combat)w.combatant('id-00001','PJ Papel',{sheet:'id-1',side:'friend'});
 w.combatant('id-00002','Alvo de Papel');
 w.combatant('id-00003','Alvo oculto',{vis:0});
 // Native method names and return type, not a reimplementation of SWADE math.
 w.run('AttackManager.MELEE="Melee"; WeaponManager={getWeaponTypeByTitle=function(n)if n=="Melee" then return {sName="Melee",sSkill="Fighting",bRanged=false} end end}');
 w.run('local f=TraitManager.rollAttack;TraitManager.rollAttack=function(a,n,u) capturedType=DB.getValue(n,"traittype");capturedDamage=DB.getValue(n,"damage");capturedKeyword=DB.getValue(n,"keywords");f(a,n,u) end');
 const scene=()=>A.read(w.eval('MesaPirataAcao.scene()'),dec).sheets['id-1'],call=(id,target,kind,item)=>w.run('MesaPirataAcao.run(DB.findNode("charsheet.id-1"),"'+id+'","'+target+'","'+kind+'","'+item+'")');
 return {w,scene,call};
}
test('combate sem arma lista ataque desarmado nativo, sem criar inventário em observação',lua,()=>{
 const {w,scene}=setup({trained:true});
 const acts=scene().acts.filter(x=>x.kind==='w');a.equal(acts.length,1);a.equal(acts[0].item,'mp-unarmed');a.match(acts[0].name,/desarmado/i);
 a.equal(w.get('id-1','mesapirata.unarmedattack.managed'),0);
 a.equal(Object.keys(w.items('id-1','weaponlist')).length,0);
 a.equal(A.valid({id:'00000001',target:w.ctPath('id-00002'),kind:'w',item:'mp-unarmed'}),true);
});
test('Lutar treinado ou sem treino delega ataque e dano Força ao FG, ACK e não inventa perícia',lua,()=>{
 for(const trained of [true,false]){
  const {w,scene,call}=setup({trained});const before=w.tree('charsheet.id-1.skills'),target=w.ctPath('id-00002');
  call('00000001',target,'w','mp-unarmed');a.equal(w.eval('capturedType'),'Melee');a.equal(w.eval('capturedDamage'),'Str');a.equal(w.eval('capturedKeyword'),'unarmed');
  a.match(w.rolls(),/^ataque:id-1\.mesapirata\.unarmedattack>Alvo de Papel$/);
  a.equal(w.tree('charsheet.id-1.skills'),before);
  a.equal(Object.keys(w.items('id-1','weaponlist')).length,0);a.equal(w.get('id-1','mesapirata.unarmedattack.managed'),1);
  call('00000001',target,'w','mp-unarmed');a.equal(w.rolls().split('|').length,1);
  w.run([
   'local hit=DB.createChild(DB.createChild(DB.findNode("'+target+'"),"pendingattacks"));',
   'DB.setValue(hit,"attackernodename","string","charsheet.id-1");DB.setValue(hit,"attacknodename","string","charsheet.id-1.mesapirata.unarmedattack");',
   'DB.setValue(hit,"attackscore","number",9);DB.setValue(hit,"defensescore","number",5);DB.setValue(hit,"attackresult","number",1);'
  ].join('\n'));
  const hits=scene().hits;a.equal(hits.length,1);a.equal(hits[0].raise,true);a.match(hits[0].name,/desarmado/i);
  call('00000002',target,'d',hits[0].item);a.match(w.rolls(),/dano:id-1\.mesapirata\.unarmedattack>Alvo de Papel$/);a.equal(scene().hits.length,0);
 }
});
test('mantém arma manual, bloqueia stale, oculto, fora de combate e colisão com nó reservado',lua,()=>{
 const {w,scene,call}=setup();const target=w.ctPath('id-00002');
 w.weapon('id-1','id-00001','Arma de Papel',2);
 a.equal(scene().acts.filter(x=>x.kind==='w'&&x.item==='mp-unarmed').length,0);
 call('00000001',target,'w','mp-unarmed');a.equal(w.rolls(),'');
 w.put('id-1','weaponlist.id-00001.carried',1);
 a.equal(scene().acts.filter(x=>x.kind==='w'&&x.item==='mp-unarmed').length,1);
 call('00000002',w.ctPath('id-00003'),'w','mp-unarmed');a.equal(w.rolls(),'');
 w.text('id-1','mesapirata.unarmedattack.name','Registro anterior');
 call('00000003',target,'w','mp-unarmed');a.equal(w.rolls(),'');a.equal(w.eval('DB.getValue("charsheet.id-1","mesapirata.unarmedattack.name")'),'Registro anterior');
 const other=setup({combat:false});a.equal(other.scene().acts.some(x=>x.kind==='w'),false);other.call('00000001','x','w','mp-unarmed');a.equal(other.w.rolls(),'');
});

