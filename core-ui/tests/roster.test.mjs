import test from 'node:test';
import assert from 'node:assert/strict';
import {planRoster,provisionRoster} from '../build/roster.js';
const roster={profiles:[{name:'Mestre fictício',role:'master'},{name:'Pessoa A',role:'player'},{name:'Pessoa Á',role:'player'},{name:'Pessoa B',role:'player'}]};
test('lista duplicada de jogadores é recusada segundo a normalização do backend',()=>assert.throws(()=>planRoster(roster,[])));
const clean={profiles:[{name:'Mestre fictício',role:'master'},{name:'Pessoa A',role:'player'},{name:'Pessoa B',role:'player'}]};
test('não cria outro mestre nem duplica perfil já cadastrado',()=>{
 const p=planRoster(clean,[{id:'mestre',role:'master',name:'Mestre'},{id:'u',nome:'pessoa a'}]);assert.deepEqual(p.missing,['Pessoa B']);assert.equal(p.masterLabel,'Mestre fictício');
});
test('provisionamento depende de apply explícito e não usa PIN',async()=>{
 let calls=[];const transport={list:async()=>[{id:'u',nome:'Pessoa A'}],create:async name=>{calls.push(name);return {ok:true}}};
 assert.deepEqual((await provisionRoster(clean,transport)).missing,['Pessoa B']);assert.deepEqual(calls,[]);
 assert.deepEqual((await provisionRoster(clean,transport,{apply:true})).created,['Pessoa B']);assert.deepEqual(calls,['Pessoa B']);
});
