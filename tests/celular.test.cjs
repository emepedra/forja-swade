'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const script=fs.readFileSync(require.resolve('../naval/fg/celular.js'),'utf8');
function setup(t){
 const es=new EventTarget(),refs=new Map(),sent=[];
 let tick,time=10000;
 const ctx={crypto,Date:{now:()=>time},clearInterval(){},setInterval(fn){tick=fn},
  fetch:async(url,init)=>{sent.push({url,init});return {ok:true,json:async()=>({id:'ack'})}}};
 vm.runInNewContext(script,ctx);
 const ref=path=>{
  if(!refs.has(path))refs.set(path,{
   on(_,fn){this.fn=fn},off(){this.fn=null},emit(value){this.fn?.({val:()=>value})},
   async set(value){this.value=value},async update(value){
    if(value['map/mapImageUrl']===null)delete this.value.map.mapImageUrl;
    else Object.assign(this.value,value);
    this.beat=true;
   },
   async remove(){this.value=null},onDisconnect(){return {async remove(){},async cancel(){}}}
  });
  return refs.get(path);
 };
 const actor={turn:true,pc:true,sheet:'sheet',id:'ct',name:'Jogador'};
 const roster=[{uid:'owner',id:'sheet'}],players={owner:{}};
 const state={round:2,list:[actor]},me={map:'map',tokenId:'1',ct:'ct',pc:true,x:5,y:5};
 const frame={panelId:'privado',maps:[{map:'map',width:60,height:30,grid:10,mapImageUrl:'imagem'}],
  tokens:[me,{...me,ct:'other',map:'outra'},{...me,ct:'npc',pc:false,tokenId:'2',x:15,name:'oculto'}]};
 const send=()=>es.dispatchEvent(new MessageEvent('movimento',{data:JSON.stringify(frame)}));
 const stop=ctx.mobileMovement({db:{ref},room:'room',scene:()=>state,es,players:()=>players,links:()=>roster,live:()=>true,warn:assert.fail});
 t.after(stop);
 const out=ref('forjaNaval/actions/room/owner/movement'),ask=ref('forjaNaval/actions/room/owner/moveAsk');
 const enable=on=>ref('forjaNaval/rooms/room/unlocks/movement').emit(on);
 const move=extra=>ask.emit({revision:out.value?.revision,at:time,gx:2,gy:0,...extra});
 return {actor,roster,players,state,frame,send,sent,enable,out,move,me,advance(ms){time+=ms;tick()}};
}
test('Ponte móvel exige liberação, PJ ativo e vínculo único. Limpa estado desatualizado',t=>{
 const {actor,roster,send,enable,out,advance}=setup(t);
 send();assert.ok(!out.value);
 actor.turn=false;enable(true);assert.ok(!out.value);
 actor.turn=true;roster.push({id:'sheet',uid:'else'});send();assert.ok(!out.value);
 roster.pop();send();
 assert.equal(out.value.turn,'2:ct');
 assert.equal(out.value.tokens.length,2);
 assert.equal(out.value.map.mapImageUrl,'imagem');
 assert.doesNotMatch(JSON.stringify(out.value),/privado|oculto|outra/);
 const revision=out.value.revision;
 advance(2000);send();advance(2000);
 assert.ok(out.beat);
 assert.equal(out.value.revision,revision);
 advance(2000);assert.equal(out.value,null);
 send();assert.notEqual(out.value.revision,revision);
 enable(false);assert.equal(out.value,null);
});
test('Ponte móvel recusa origem, inimigo, coordenadas inválidas, pedido antigo e troca de dono',t=>{
 const {enable,send,move,sent,players,out}=setup(t);
 enable(true);send();
 for(const bad of [{gx:0},{gx:1},{gx:2.5},{gx:-1},{gx:6},{gy:3},{revision:'velha'},{at:10}])move(bad);
 delete players.owner;move();
 assert.equal(sent.length,0);
 assert.equal(out.value,null);
});
test('Ponte móvel deduplica, reconstrói o comando e só confirma com ACK e posição reais',async t=>{
 const {enable,send,move,sent,out,frame,me}=setup(t);
 enable(true);send();
 const revision=out.value.revision;
 move({ct:'npc',x:100});move();
 await new Promise(setImmediate);
 assert.equal(sent.length,1);
 assert.equal(sent[0].url,'/painel-movimento');
 assert.equal(sent[0].init.headers['X-MP-Painel'],'privado');
 assert.deepEqual(JSON.parse(sent[0].init.body),{op:'move',ct:'ct',tokenId:'1',map:'map',fromX:5,fromY:5,x:25,y:5});
 delete frame.maps[0].mapImageUrl;send();
 assert.equal(out.value.map.mapImageUrl,undefined);
 frame.last={id:'ack',code:'ok',after:{x:25,y:5}};send();
 assert.equal(out.value.revision,revision);
 me.x=25;send();
 assert.equal(out.value.result.revision,revision);
 assert.equal(out.value.result.ok,true);
 assert.notEqual(out.value.revision,revision);
 move({revision,gx:0});assert.equal(sent.length,1);
});
