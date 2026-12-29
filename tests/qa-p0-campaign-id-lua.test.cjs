'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const FG=require('./fg-simulado.cjs');
// O mock intercepta openURL. Entregamos respostas diretamente ao callback Lua.
const sid='a'.repeat(32),challenge='01234567';
function reply(w,text){
 const url=new URL(w.calls.shift());
 w.run('table.remove(cbs,1)('+JSON.stringify(text)+')');
 return url;
}
function host(){
 const w=FG.world(0,[['id-1','PJ',0]]);
 w.run('ImageManager={getActiveImages=function() return {} end}; CombatManager.getTokenFromCT=function() end; Token={getDistanceBetween=function() end}');
 w.command('on');
 a.equal(w.calls.length,1);
 const hello=reply(w,'mesapirata4;sessao~'+sid);
 a.equal(hello.searchParams.get('hello'),'1');
 a.deepEqual([...hello.searchParams.keys()],['hello']);
 return w;
}
test('A14 Lua host exibe o desafio uma vez e propaga a sessão em sync, movimento e ficha',()=>{
 const w=host();
 for(let i=0;i<2;i++){
  a.equal(w.calls.length,1);
  const url=reply(w,'mesapirata4;codigo~'+challenge);
  a.equal(url.pathname,'/fg/sync');
  a.equal(url.searchParams.get('sid'),sid);
  a.equal(url.href.includes(challenge),false);
 }
 a.equal(w.chat.filter(line=>line.includes(challenge)).length,1);
 a.ok(!w.chat.some(line=>line.includes(sid)));
 a.ok(!w.save().includes(sid)&&!w.save().includes(challenge));
 const waiting=reply(w,'mesapirata4;liberado');
 a.deepEqual([...waiting.searchParams.keys()],['aguarda','sid']);
 const sync=reply(w,'mesapirata4;pronto\nQ~id-1');
 a.ok(sync.searchParams.has('f'));
 const urls=w.calls.map(s=>new URL(s));
 a.deepEqual(urls.map(u=>u.pathname).sort(),['/fg/ficha','/movimento/fg/poll']);
 a.ok(urls.every(u=>u.searchParams.get('sid')===sid));
 w.command('off');
 w.command('off');
 reply(w,'MPM1;');
 reply(w,'mesapirata4;recebido');
 a.equal(w.calls.length,1);
 const off=new URL(w.calls[0]);
 a.equal(off.pathname,'/fg/off');
 a.equal(off.searchParams.get('sid'),sid);
});
test('A14 Lua reinício, fechamento e fim descartam respostas atrasadas e exigem outra sessão',()=>{
 for(const action of ['on','close','fim']){
  const w=host();
  if(action==='fim')reply(w,'mesapirata4;fim');
  else{
   if(action==='on')w.command('on');
   else w.run('MesaPirataPonte.onClose()');
   reply(w,'mesapirata4;codigo~'+challenge);
  }
  a.ok(!w.chat.some(line=>line.includes(challenge)));
  const off=reply(w,'mesapirata4;fim');
  a.equal(off.pathname,'/fg/off');
  a.equal(off.searchParams.get('sid'),sid);
  if(action!=='on'){a.equal(w.calls.length,0);continue}
  const hello=reply(w,'mesapirata4;sessao~'+'b'.repeat(32));
  a.equal(hello.searchParams.get('hello'),'1');
  a.ok(!hello.searchParams.has('sid'));
  a.equal(new URL(w.calls[0]).searchParams.get('sid'),'b'.repeat(32));
 }
});
test('A14 Lua jogador não registra nem inicia /ponte, host ignora desafio malformado',()=>{
 const player=FG.world(0,[],'Session.IsHost=false');
 a.equal(player.eval('type(slash)'),'nil');
 player.run('MesaPirataPonte.onCommand("ponte","on")');
 a.equal(player.calls.length,0);
 a.equal(player.chat.length,0);
 const w=host();
 reply(w,'mesapirata4;codigo~'+challenge+'x');
 a.ok(!w.chat.some(line=>line.includes(challenge)));
 a.equal(new URL(w.calls[0]).pathname,'/fg/off');
});
test('A14 ponte real em memória → host Fengari → confirmação única pelo código do chat',()=>{
 const {createCampaign}=require('../naval/fg/campanha.cjs');
 const gate=createCampaign(()=>{},()=>1000),w=FG.world(0,[]);
 const poll=()=>reply(w,'mesapirata4;'+gate.sync(new URL(w.calls[0]).searchParams));
 try{
  w.command('on');poll();
  const {attempt}=gate.control('/campanha/iniciar',{});
  poll();
  const code=w.chat.join(' ').match(/\b\d{8}\b/)?.[0];
  a.ok(code&&gate.matches(new URL(w.calls[0]).searchParams.get('sid')));
  const result=gate.control('/campanha/confirmar',{code},attempt);
  a.ok(result&&gate.open(result.once));
  a.equal(gate.control('/campanha/confirmar',{code},attempt),undefined);
  const old=new URL(w.calls[0]).searchParams.get('sid');
  w.command('on');
  reply(w,'mesapirata4;pronto');
  const off=reply(w,'mesapirata4;fim');
  a.ok(gate.matches(off.searchParams.get('sid')));
  gate.clear(true);
  poll();
  a.ok(!gate.matches(old)&&!gate.active());
  a.ok(gate.matches(new URL(w.calls[0]).searchParams.get('sid')));
 }finally{gate.clear(true)}
});
