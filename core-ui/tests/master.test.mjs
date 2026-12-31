import test from 'node:test';
import assert from 'node:assert/strict';
import {decisionCommand,editCommand,releaseCommand,profileCommand,verdict} from '../src/master/domain.mjs';
const master={role:'master',profileId:'m'}, player={role:'player',profileId:'p-a'};
const room={players:[{id:'p-a',profileOperations:[{id:'reset',enabled:true}]}],requests:[{id:'r',status:'pending'}],capabilities:{decideShipRequest:true,masterEdit:true,masterRelease:true,manageProfile:true}};
test('recusar troca mantém o embarque e não aplica nenhuma alteração local',()=>{
 const before=structuredClone(room);
 assert.deepEqual(decisionCommand(room,'r',false,master),{kind:'decideShipRequest',payload:{requestId:'r',approve:false}});
 assert.deepEqual(room,before);assert.throws(()=>decisionCommand(room,'r',true,player));
 assert.throws(()=>decisionCommand({...room,requests:[{id:'r',status:'denied'}]},'r',true,master));
});
test('edição usa apenas campos editáveis, respeita zero e valida limites explícitos',()=>{
 const detail={id:'c',editableFields:[{id:'wounds',label:'Ferimentos',type:'number',min:0,max:3}]};
 assert.deepEqual(editCommand(room,'character',detail,'wounds','0',master).payload,{kind:'character',id:'c',patch:{wounds:0}});
 for(const value of ['','-1','4','nan'])assert.throws(()=>editCommand(room,'character',detail,'wounds',value,master));
 assert.throws(()=>editCommand(room,'character',detail,'uid','outro',master));
});
test('liberações/administração requerem permissão, operações e entidade identificadas',()=>{
 assert.deepEqual(releaseCommand(room,{id:'p-a',releases:[{id:'levelUp',value:false}]},'levelUp',true,master).payload,{characterId:'p-a',feature:'levelUp',value:true});
 assert.throws(()=>releaseCommand(room,{id:'p-a'},'levelUp',true,master));
 assert.equal(profileCommand(room,'p-a','reset',{},master).kind,'manageProfile');
 assert.throws(()=>profileCommand(room,'p-a','delete',{},master));
 assert.throws(()=>profileCommand(room,'p-a','reset',{},player));
});
test('fila, erro ou retorno ausente nunca viram sucesso',()=>{
 assert.equal(verdict({ok:true,pending:true}).state,'pending');assert.equal(verdict(undefined).state,'error');
 assert.equal(verdict({ok:false,error:'Recusado'}).text,'Recusado');assert.equal(verdict({ok:true}).state,'done');
});
