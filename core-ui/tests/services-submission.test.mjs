import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {receiptMatches,prepare} from '../src/services/submission.js';
import {openDraft,choose} from '../src/character/model.mjs';
import {digest} from '../src/services/projections.js';
const hex=c=>c.repeat(32);
test('cliente puro não diverge da entrada do cliente legado',async()=>{
 const [origin,copy]=await Promise.all(['../../naval/room-access.js','../src/services/access-client.js'].map(p=>readFile(new URL(p,import.meta.url),'utf8')));
 assert.equal(copy.slice(copy.indexOf('function createClient')).trim(),origin.slice(origin.indexOf('function createClient'),origin.indexOf('function mount')).trim());
});
test('recibo só vale pela identidade, sessão, pedido e digest inteiros',async()=>{
 const req={id:hex('1'),sessionId:hex('2'),characterId:hex('3'),digest:await digest({b:2,a:1})},receipt={...req,at:10};
 assert.equal(req.digest,await digest({a:1,b:2}));assert.equal(receiptMatches(req,receipt),true);
 for(const key of ['id','sessionId','characterId','digest'])assert.equal(receiptMatches(req,{...receipt,[key]:'x'}),false);
 assert.equal(receiptMatches({},{}),false);
});
test('submit valida motor, conserva campos de jogo e bloqueia troca de identidade',()=>{
 let s=openDraft({});assert.throws(()=>prepare(null,s,{},hex('a')),/pendências|incompleta/i);
 for(const [name,value] of Object.entries({Agilidade:8,Astúcia:6,Espírito:6,Vigor:6}))s=choose(s,{type:'attribute',name,value}).sheet;
 for(const [name,value] of Object.entries({Lutar:8,Atirar:8,Navegar:8,Furtividade:6,Perceber:6,Persuadir:6}))s=choose(s,{type:'skill',name,value}).sheet;
 s={...choose(s,{type:'edge',id:'ambidestro'}).sheet,name:'Sintética'};const base=prepare(null,s,{},hex('a'));
 assert.equal(base.characterId,hex('a'));assert.equal(base.phase,'play');const next=prepare(base,{...s,name:'Outro',advances:99,wounds:7},{},hex('a'));
 assert.equal(next.advances,base.advances);assert.equal(next.wounds,undefined);
 assert.throws(()=>prepare(base,{...s,characterId:hex('b')},{},hex('a')),/identidade/i);
});
