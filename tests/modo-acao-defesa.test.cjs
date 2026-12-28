'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict'), FG=require('./fg-simulado.cjs');
const A=require('../naval/acao.js');
const {dec}=require('../personagem/ficha-fg.js');
const lua={skip:!FG.available&&'instale fengari'};
const id='deadbeef';
test('pedidos de defesa: sem alterar alvo, somente self ou caminho de pendência',()=>{
 for(const kind of ['k','h','i']){assert.equal(A.valid({id,target:'-',kind,item:'self'}),true);assert.equal(A.valid({id,target:'x',kind,item:'self'}),false);assert.equal(A.valid({id,target:'-',kind,item:'forged'}),false)}
 assert.equal(A.valid({id,target:'-',kind:'o',item:'ct.own.pendingattacks.id-1'}),true);
 assert.equal(A.valid({id,target:'x',kind:'o',item:'ct.own.pendingattacks.id-1'}),false);
});
function setup(){
 const w=FG.world(0,[['id-1','Ana',0],['id-2','Beto',0]]);
 w.put('id-1','main.bennies',3);w.put('id-2','main.bennies',3);
 w.combatant('id-1','Ana',{sheet:'id-1',side:'friend'});
 w.combatant('id-2','Beto',{sheet:'id-2',side:'friend'});
 w.run(`
 own=DB.findNode('charsheet.id-1');other=DB.findNode('charsheet.id-2');c=CombatManager.getCTFromNode(own);otherCT=CombatManager.getCTFromNode(other)
 defenselog={};pendingResult={}
 CharacterManager.isShaken=function(n) return DB.getValue(n,'shaken',0)==1 end
 CharacterManager.isIncapacitated=function(n) return DB.getValue(n,'inc',0)==1 end
 TraitManager.sShakenRecovery='shaken';TraitManager.sIncapacitation='inc'
 ChallengeManager={getMatchingChallengeByTraitType=function(n,k) return DB.getChild(n,'challenges.'..k) end}
 CombatManager2.applyShakenRecovery=function(n,b) assert(b==true); defenselog[#defenselog+1]='shake:'..DB.getPath(n); DB.setValue(DB.getChild(n,'challenges.shaken'),'process','number',1) end
 CombatManager2.applyIncapacitationRoll=function(n,b) assert(b==true); defenselog[#defenselog+1]='inc:'..DB.getPath(n); DB.setValue(DB.getChild(n,'challenges.inc'),'process','number',1) end
 DamageTypeManager={damageResultFromPendingResult=function(n) return pendingResult[DB.getPath(n)] end}
 BennyManager={consumeBennyToSoak=function(a,b,u) assert(a.recordname==DB.getPath(c)); assert(DB.getPath(b.nodeBenny)=='charsheet.id-1.main.bennies'); defenselog[#defenselog+1]='soak:'..u.sPendingEntryNodeName; DB.setValue(own,'main.bennies','number',DB.getValue(own,'main.bennies',0)-1) end,
 consumeBennyToRecoverShaken=function(a,b) assert(a.recordname==DB.getPath(c)); assert(DB.getPath(b.nodeBenny)=='charsheet.id-1.main.bennies'); defenselog[#defenselog+1]='benny-shake';DB.setValue(own,'main.bennies','number',DB.getValue(own,'main.bennies',0)-1);DB.setValue(c,'shaken','number',0) end}
 DB.setValue(c,'active','number',1); DB.setValue(c,'shaken','number',1); DB.setValue(c,'challenges.shaken.process','number',0)
 ownPending=DB.createChild(DB.createChild(c,'pendingattacks'),'id-own');DB.setValue(ownPending,'damageresult','number',1);pendingResult[DB.getPath(ownPending)]={nActualWounds=2}
 otherPending=DB.createChild(DB.createChild(otherCT,'pendingattacks'),'id-other');DB.setValue(otherPending,'damageresult','number',1);pendingResult[DB.getPath(otherPending)]={nActualWounds=2}
 zeroPending=DB.createChild(DB.createChild(c,'pendingattacks'),'id-zero');DB.setValue(zeroPending,'damageresult','number',1);pendingResult[DB.getPath(zeroPending)]={bUnaffected=true,nActualWounds=0}
 `);
 const ask=(kind,item='self',target='-',actor='own')=>w.eval(`MesaPirataDefesa.perform(${actor},${JSON.stringify(target)},${JSON.stringify(kind)},${JSON.stringify(item)})`);
 const paths={own:w.eval('DB.getPath(ownPending)'),other:w.eval('DB.getPath(otherPending)'),zero:w.eval('DB.getPath(zeroPending)')};
 const acts=()=>A.read(w.eval('MesaPirataAcao.scene()'),dec).sheets['id-1'].acts.filter(a=>['o','k','h','i'].includes(a.kind)).map(a=>a.kind);
 return {w,ask,paths,acts};
}
test('absorção: somente pendência própria, desconto nativo e aguarda resultado; não aplica ferimentos',lua,()=>{
 const {w,ask,paths,acts}=setup();assert.deepEqual(acts(),['k','h','o']);
 assert.equal(ask('o',paths.other),'acao');assert.equal(ask('o',paths.zero),'acao');
 assert.equal(ask('o',paths.own,'x'),'acao');
 assert.equal(ask('o',paths.own),'ok');assert.equal(w.wounds('id-1'),0);assert.equal(w.get('id-1','main.bennies'),2);
 assert.equal(ask('o',paths.own),'acao','nova solicitação antes do resultado não gasta outro bene');
 w.run("DB.setValue(ownPending,'soakcount','number',1);pendingResult[DB.getPath(ownPending)]={nActualWounds=0,bSoaked=true}");
 assert.equal(ask('o',paths.own),'acao','absorvido totalmente');assert.equal(w.get('id-1','main.bennies'),2);
});
test('Abalado: desafio nativo não é duplicado, bene recupera via motor, sem estoque não aparece',lua,()=>{
 const {w,ask,acts}=setup();assert.equal(ask('k'),'ok');assert.equal(ask('k'),'acao');assert.equal(w.get('id-1','main.bennies'),3);
 assert.equal(ask('h'),'ok');assert.equal(ask('h'),'acao');assert.equal(w.get('id-1','main.bennies'),2);
 w.run("DB.setValue(c,'shaken','number',1);DB.setValue(c,'challenges.shaken.process','number',0);DB.setValue(c,'active','number',0)");
 w.put('id-1','main.bennies',0);assert.deepEqual(acts(),[]);assert.equal(ask('h'),'acao');
});
test('Incapacitação: exige desafio atual, impede recuperação Abalado no mesmo estado e não altera dano',lua,()=>{
 const {w,ask,acts}=setup();w.run("DB.setValue(c,'inc','number',1);DB.setValue(c,'challenges.inc.process','number',0)");assert.deepEqual(acts(),['i']);assert.equal(ask('h'),'acao');
 assert.equal(ask('i'),'ok');assert.equal(ask('i'),'acao');assert.equal(w.wounds('id-1'),0);assert.equal(w.get('id-1','main.bennies'),3);
});

test('ACK da extensão: identifica o pedido e repetição não gasta outro bene',lua,()=>{
 const {w,paths}=setup(); const item=JSON.stringify(paths.own);
 w.run(`MesaPirataAcao.run(own,'aabbccdd','-','o',${item})`);
 assert.equal(w.get('id-1','mesapirata.acao'),'aabbccdd-ok');assert.equal(w.get('id-1','main.bennies'),2);
 w.run(`MesaPirataAcao.run(own,'aabbccdd','-','o',${item})`);
 assert.equal(w.get('id-1','main.bennies'),2);
 w.run(`MesaPirataAcao.run(own,'11223344','-','o',${item})`);
 assert.equal(w.get('id-1','mesapirata.acao'),'11223344-acao');assert.equal(w.get('id-1','main.bennies'),2);
});
