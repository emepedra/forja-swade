'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require.resolve('../naval/ficha.js'),'utf8');
const key='swade-forja-v01',cid='a'.repeat(32);
function fixture({room=true,confirm=true,deny=false,remoteId=cid}={}){
 const nodes={},calls=[],questions=[],storage=new Map();
 class Node{
  constructor(id){this.dataset={};this.classList={toggle(){}};this.id=id}
  set id(v){if(v)nodes[v]=this}
  addEventListener(){} append(){} after(){} replaceChildren(){} setAttribute(){} showModal(){}
 }
 for(const id of ['fileActions','tabNavios','personagemWorkspace','name','concept','fichaConta','confirmNewSheet'])new Node(id);
 const S={name:'Exemplo',characterId:cid};
 storage.set(key,JSON.stringify(S));
 const ctx={sheetKey:key,S,addEventListener(){},clearTimeout(){},
  document:{getElementById:id=>nodes[id],createElement:()=>new Node(),body:new Node()},
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
  ForjaAccess:{isAdmin:()=>false},ForjaNavalSync:{},
  ForjaSheet:{
   confirmDelete:async(...args)=>{questions.push(args);return typeof confirm==='function'?confirm(ctx):confirm},
   deleteSheet:async(...args)=>{calls.push(args);if(deny)throw Error('denied')},
   createSync:opts=>({listen(){opts.onState({ready:true,meta:{at:42}})},remote:()=>({characterId:remoteId}),isActive:()=>false,pause(){}})
  }};
 nodes.confirmNewSheet.onclick=()=>{ctx.S={characterId:'b'.repeat(32),name:''};storage.set(key,JSON.stringify(ctx.S))};
 const api=vm.runInNewContext(src+'\nForjaFicha',ctx);
 api.init({ownLinked:()=>false,refresh(){},reset(){}});
 const table={mode:'firebase',uid:'jogador',id:'sala',db:{ref:()=>({on(){}})}};
 if(room)api.attach(table,true);
 return {calls,questions,storage,table,erase:()=>nodes.apagarFicha.onclick(),local:()=>JSON.parse(storage.get(key))};
}
test('Apagar ficha exige confirmação e cancelar preserva as duas cópias',async()=>{
 const x=fixture({confirm:false});await x.erase();
 assert.match(x.questions[0][1],/Exemplo.*conta/);assert.equal(x.calls.length,0);assert.equal(x.local().characterId,cid);
});
test('confirmação apaga a identidade exibida e reinicia a criação',async()=>{
 const x=fixture();await x.erase();
 assert.deepEqual(x.calls,[[x.table,'jogador',cid,42]]);assert.notEqual(x.local().characterId,cid);assert.equal(x.local().name,'');
});
test('ficha local e ficha distinta da conta nunca removem o registro remoto',async()=>{
 for(const opts of [{room:false},{remoteId:'c'.repeat(32)}]){
  const x=fixture(opts);await x.erase();assert.match(x.questions[0][1],/somente deste aparelho/);
  assert.equal(x.calls.length,0);assert.notEqual(x.local().characterId,cid);
 }
});
test('permissão negada ou troca de ficha durante o modal preserva a cópia local',async()=>{
 for(const opts of [{deny:true},{confirm:ctx=>{ctx.S.name='Mudou';return true}}]){
  const x=fixture(opts);await x.erase();assert.equal(x.calls.length,opts.deny?1:0);assert.equal(x.local().characterId,cid);
 }
});
