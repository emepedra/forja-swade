import test from 'node:test';
import assert from 'node:assert/strict';
import {roleOption,roleCommand,boardingCommand,navalCommand} from '../src/ship/domain.mjs';
const player={role:'player',profileId:'p-a'}, master={role:'master',profileId:'m'};
const sessionId='abcdef0123456789abcdef0123456789';
const ship={id:'s',membershipKnown:true,sessionId,revision:0,capabilities:{requestShip:true,selectRole:true,navalAction:true},roles:[
 {id:'a',name:'Primeira função',occupant:{id:'n',name:'NPC de teste',kind:'npc'}},
 {id:'b',name:'Segunda função',occupant:{id:'p-b',kind:'player'}},
 {id:'c',name:'Terceira função',occupant:{id:'x',kind:'desconhecido'}},
 {id:'d',name:'Última função'}],actions:[{id:'ação-teste',enabled:true}],eligibleShips:[{id:'outro'}],requests:[]};
test('função vaga ou de NPC é oferecida; outro jogador e ocupante desconhecido não',()=>{
 assert.deepEqual(ship.roles.map(r=>roleOption(ship,r,player).enabled),[true,false,false,true]);
 assert.equal(roleOption({...ship,myRoleId:'d'},ship.roles[3],player).enabled,false);
});
test('escolha propõe só ids e revisão, sem alterar/remover NPC ou atribuir vaga localmente',()=>{
 const before=structuredClone(ship);
 assert.deepEqual(roleCommand(ship,'a',player),{kind:'selectRole',payload:{shipId:'s',roleId:'a',sessionId,revision:0}});
 assert.deepEqual(ship,before);assert.throws(()=>roleCommand(ship,'b',player));
 assert.throws(()=>roleCommand({...ship,capabilities:{}},'d',player));
 for(const patch of [{sessionId:undefined},{revision:undefined},{revision:'r1'},{revision:-1},{membershipKnown:false}]){const stale={...ship,...patch}; assert.equal(roleOption(stale,ship.roles[3],player).enabled,false);assert.throws(()=>roleCommand(stale,'d',player));assert.throws(()=>boardingCommand(stale,'outro',player));}
});
test('pedido de troca não embarca, aceita somente destinos elegíveis, sem solicitação pendente',()=>{
 assert.deepEqual(boardingCommand(ship,'outro',player),{kind:'requestShip',payload:{shipId:'outro',sessionId,revision:0}});
 assert.throws(()=>boardingCommand(ship,'s',player));assert.throws(()=>boardingCommand(ship,'outro',master));
 assert.throws(()=>boardingCommand({...ship,requests:[{id:'r',status:'pending',profileId:'p-a'}]},'outro',player));
});
test('ação naval usa o idempotency key e somente opção liberada pela fonte',()=>{
 assert.deepEqual(navalCommand(ship,'ação-teste',{},player,'r1').payload,{shipId:'s',actionId:'ação-teste',params:{},requestId:'r1',sessionId,revision:0});
 assert.throws(()=>navalCommand(ship,'ação-falsa',{},player,'r2'));
});
