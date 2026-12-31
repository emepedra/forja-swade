import test from 'node:test';
import assert from 'node:assert/strict';
import {decisionCommand,editCommand,releaseCommand,profileCommand,verdict,navalProjectionChanged,globalReleaseCommand} from '../src/master/domain.mjs';
const master={role:'master',profileId:'m'}, player={role:'player',profileId:'p-a'};
const sessionId='abcdef0123456789abcdef0123456789';
const room={sessionId,revision:0,players:[{id:'p-a',profileOperations:[{id:'reset',enabled:true}]}],requests:[{id:'r',status:'pending'}],capabilities:{decideShipRequest:true,masterEdit:true,masterRelease:true,manageProfile:true}};
test('recusar troca mantém o embarque e não aplica nenhuma alteração local',()=>{
 const before=structuredClone(room);
 assert.deepEqual(decisionCommand(room,'r',false,master),{kind:'decideShipRequest',payload:{requestId:'r',approve:false,sessionId,revision:0}});
 assert.deepEqual(room,before);for(const patch of [{sessionId:null},{revision:undefined},{revision:-1}])assert.throws(()=>decisionCommand({...room,...patch},'r',true,master));assert.throws(()=>decisionCommand(room,'r',true,player));
 assert.throws(()=>decisionCommand({...room,requests:[{id:'r',status:'denied'}]},'r',true,master));
});
test('edição exige ficha e perfil distintos, revisão confirmada e só campos descritivos',()=>{
 const revision='a'.repeat(64),detail={id:'c',profile:{id:'p-a'},revision,sheet:{concept:'',background:'&'},editableFields:[{id:'name',label:'Nome',type:'text',maxLength:80,value:'Anterior'},{id:'wounds',label:'Ferimentos',type:'number',min:0,max:3},{id:'concept',label:'Conceito',type:'text',maxLength:200,value:''},{id:'background',label:'Histórico',type:'text',maxLength:9800,value:'&'}]};
 assert.deepEqual(editCommand(room,'character',detail,'name','Novo',master).payload,{kind:'character',id:'c',profileId:'p-a',revision,patch:{name:'Novo'}});
 for(const value of ['',' '.repeat(10),'x'.repeat(81),0])assert.throws(()=>editCommand(room,'character',detail,'name',value,master));
 assert.equal(editCommand(room,'character',detail,'background','',master).payload.patch.background,'');
 for(const field of ['wounds','uid','advanceLog'])assert.throws(()=>editCommand(room,'character',detail,field,'outro',master));
 assert.throws(()=>editCommand(room,'ship',detail,'name','Novo',master));
 assert.throws(()=>editCommand(room,'character',{...detail,profile:null},'name','Novo',master));
 assert.throws(()=>editCommand(room,'character',{...detail,revision:undefined},'name','Novo',master));
});
test('liberações/administração requerem permissão, operações e entidade identificadas',()=>{
 assert.deepEqual(releaseCommand(room,{id:'p-a',releases:[{id:'levelUp',value:false}]},'levelUp',true,master).payload,{characterId:'p-a',feature:'levelUp',value:true});
 assert.throws(()=>releaseCommand(room,{id:'p-a'},'levelUp',true,master));
 assert.equal(profileCommand(room,'p-a','reset',{},master).kind,'manageProfile');
 assert.throws(()=>profileCommand(room,'p-a','delete',{},master));
 assert.throws(()=>profileCommand(room,'p-a','reset',{},player));
});
test('uma projeção posterior permite conferir pendência, mas não confirma o pedido',()=>{
 const ask={sessionId,revision:3};assert.equal(navalProjectionChanged(ask,{sessionId,revision:3}),false);assert.equal(navalProjectionChanged(ask,{sessionId,revision:2}),false);assert.equal(navalProjectionChanged(ask,{sessionId,revision:4}),true);assert.equal(navalProjectionChanged(ask,{sessionId:'fedcba9876543210fedcba9876543210',revision:0}),true);assert.equal(navalProjectionChanged(ask,{}),false);
});
test('liberação global exige mestre, capacidade, tipo e valor anterior confirmado',()=>{
 const view={capabilities:{masterGlobalRelease:true},globalReleases:[{id:'arcane',enabled:true,type:'boolean',value:false},{id:'partyLevel',enabled:true,type:'integer',value:null,min:0,max:20}]};
 assert.deepEqual(globalReleaseCommand(view,'arcane',true,false,master),{kind:'masterRelease',payload:{scope:'party',feature:'arcane',value:true,expectedValue:false}});
 assert.throws(()=>globalReleaseCommand(view,'arcane',true,false,player));
 assert.throws(()=>globalReleaseCommand(view,'arcane',true,true,master));
 assert.throws(()=>globalReleaseCommand(view,'arcane',1,false,master));
 assert.throws(()=>globalReleaseCommand({...view,capabilities:{}},'arcane',true,false,master));
 for(const v of [-1,21,1.5,'0',NaN,undefined])assert.throws(()=>globalReleaseCommand(view,'partyLevel',v,null,master));
 assert.equal(globalReleaseCommand(view,'partyLevel',0,null,master).payload.value,0);
 const newer={...view,globalReleases:[{id:'partyLevel',enabled:true,type:'integer',value:20,min:0,max:20}]};assert.equal(globalReleaseCommand(newer,'partyLevel',null,20,master).payload.value,null);
});
test('fila, erro ou retorno ausente nunca viram sucesso',()=>{
 assert.equal(verdict({ok:true,pending:true}).state,'pending');assert.equal(verdict(undefined).state,'error');
 assert.equal(verdict({ok:false,error:'Recusado'}).text,'Recusado');assert.equal(verdict({ok:true}).state,'done');
});
