'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const wait=()=>new Promise(r=>setImmediate(r));
async function fixture(){
 const c='a'.repeat(32),other='b'.repeat(32),docs={player:{fields:{characterId:c,name:'Teste'},meta:{active:true},fg:{asked:1,requestedCharacterId:c}}},calls=[],writes=[],subs={};let alive=false,sheets=[],links=[];
 const get=path=>{const [, , ,uid,...k]=path.split('/');return k.reduce((v,p)=>v?.[p],docs[uid])};
 function put(path,v){const [,,,uid,...k]=path.split('/');let obj=docs[uid];for(const p of k.slice(0,-1))obj=obj[p]??={};obj[k.at(-1)]=v;writes.push([path,v]);const root='forjaNaval/sheets/test-room/'+uid+'/'+k[0];subs[root]?.({val:()=>get(root)})}
 class Ref{constructor(path){this.path=path}child(p){return new Ref(this.path+'/'+p)}on(e,fn){subs[this.path]=fn;fn({val:()=>get(this.path)})}off(){delete subs[this.path]}set(v){put(this.path,v);return Promise.resolve()}transaction(fn){let v=fn(get(this.path));if(v!==undefined)put(this.path,v);return Promise.resolve({committed:v!==undefined})}}
 const ctx={window:{},ForjaSheet:{},ForjaFichaFG:{createFG:()=>({})},fetch:async()=>({json:async()=>({})}),document:{hidden:false,addEventListener(){},getElementById:()=>null},MessageChannel:class{constructor(){this.port1={};this.port2={postMessage(){}}}},localStorage:{getItem:()=>null,setItem(){}},setTimeout:()=>0,clearTimeout(){}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../naval/fg/fichas.js'),'utf8'),ctx);const api=ctx.window.PonteFichas;
 const opts={db:{ref:p=>new Ref(p)},room:'test-room',players:()=>Object.fromEntries(Object.keys(docs).map(x=>[x,{}])),links:()=>links,sheets:()=>sheets,alive:()=>alive,online:()=>true,stamp:100,post:(p,b)=>{calls.push(JSON.parse(JSON.stringify([p,b])));return Promise.resolve()},link:(id,uid)=>{links.push({id,uid});api.refresh()},unlink:id=>{links=links.filter(l=>l.id!==id);api.refresh()},warn(){}};
 await api.open(opts);return {api,c,other,calls,writes,docs,alive:v=>{alive=v;api.refresh()},appears:()=>{sheets=[{id:'id-1',ficha:c}];api.refresh()},replace:()=>{docs.player.fields.characterId=other;subs['forjaNaval/sheets/test-room/player/fields']({val:()=>docs.player.fields});api.refresh()},duplicate:()=>{docs.other={fields:{characterId:c,name:'Outra'},meta:{active:true},fg:{}};api.refresh()}};
}
test('pedido do jogador espera FG, é promovido UMA vez e ACK só ocorre quando identidade aparece',async()=>{
 const x=await fixture();await wait();a.equal(x.writes.length,0);a.ok(!x.calls.some(([,body])=>body.create.length));
 x.alive(true);await wait();a.equal(x.docs.player.fg.go,1);a.ok(x.calls.some(([,body])=>body.create.includes(x.c)));a.equal(x.docs.player.fg.made,undefined);
 x.api.refresh();await wait();a.equal(x.writes.filter(([k])=>k.endsWith('/go')).length,1);
 x.appears();await wait();a.equal(x.docs.player.fg.made,100);
 x.api.refresh();await wait();a.equal(x.writes.filter(([k])=>k.endsWith('/made')).length,1);
});
test('pedido obsoleto ou código duplicado não cria personagem',async()=>{
 let x=await fixture();x.replace();x.alive(true);await wait();a.ok(!x.calls.some(([,b])=>b.create.length));a.equal(x.docs.player.fg.go,undefined);
 x=await fixture();x.duplicate();x.alive(true);await wait();a.ok(!x.calls.some(([,b])=>b.create.length));a.equal(x.docs.player.fg.error,'identidade');
});
