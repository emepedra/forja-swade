import test from 'node:test';
import assert from 'node:assert/strict';
import { mapView, step, marker, permission, samePoint } from '../src/gameplay/map.mjs';
import { createTurnRunner } from '../src/gameplay/turn.mjs';

// Cenário totalmente fictício; o transporte injeta confirmação separada da escrita.
function fixture() {
  return { connected:true, revealed:true, combat:true, blocked:false, myTurn:true,
    sessionId:'sessao-A', turnId:'vez-A', me:{tokenId:'p',x:1,y:1,z:0}, width:5,height:5,
    tokens:[{id:'p',x:1,y:1,z:0,name:'Piloto'},{id:'q',x:2,y:3,name:'Vigia'}],
    movement:{used:1,available:4},capabilities:{height:true,exploration:true,endTurn:true},
    actions:[{id:'observe',name:'Observar'},{id:'wave',name:'Acenar',requiresTarget:true}] };
}
const deferred=()=>{let resolve;const promise=new Promise(r=>{resolve=r});return {resolve,promise}};
const tick=()=>new Promise(r=>setImmediate(r));
const receipt=p=>({ok:true,data:{requestId:p.requestId,sessionId:p.sessionId,...(p.to?{position:p.to}:{})}});
function bench(opts={}) {
  const raw=fixture(), calls=[], events=[], waits=[];
  const api={query:async()=>({ok:true,data:raw}),command:async(k,p)=>{
    calls.push([k,p]);const result= opts.reply ? await opts.reply(k,p) : receipt(p);
    if(result.ok&&!result.pending&&k==='move') raw.me={...raw.me,...p.to};return result;
  }};
  const runner=createTurnRunner({api, getLatest:()=>mapView(raw), event:e=>events.push(e),
    wait:async t=>{waits.push(t);await opts.delay?.()}, id:(()=>{let i=0;return ()=>'id-'+(++i)})()});
  return {raw,calls,events,waits,runner};
}
function path(raw){const m=mapView(raw),a=step(m,m.me,'east'),b=step(m,a.to,'south');return [a,b];}
test('sem projeção autorizada nem conexão não há mapa, mesmo com tokens e URL',()=>{
  for(const field of ['connected','revealed']){const r=fixture();r[field]=false;assert.throws(()=>mapView(r));}
  const r=fixture();r.tokens.push({id:'escondido',name:'SEGREDO',x:0,y:0,hidden:true});
  r.mapImageUrl='https://invalid.test/nunca-carregar.png';
  assert.doesNotMatch(JSON.stringify(mapView(r)),/SEGREDO|invalid.test/);
});
test('D-pad anda uma célula, respeita limites, altura e máscara de revelação',()=>{
  const r=fixture(), m=mapView(r);
  assert.deepEqual(step(m,m.me,'up').to,{x:1,y:1,z:1});
  assert.throws(()=>step(m,{x:0,y:0,z:0},'west'));
  assert.throws(()=>step(m,m.me,'saltar'));r.capabilities.height=false;
  assert.throws(()=>step(mapView(r),m.me,'up'));r.revealedCells=[{x:1,y:1}];
  const restricted=mapView(r);assert.throws(()=>step(restricted,m.me,'east'));
  assert.equal(restricted.tokens.some(t=>t.id==='q'),false);
});
test('ação só usa opção e alvo autorizados; planejamento não envia nada',()=>{
  const {raw,calls}=bench();const m=mapView(raw);path(raw);
  assert.throws(()=>marker(m,'inventada'));assert.throws(()=>marker(m,'wave','oculto'));
  assert.throws(()=>marker(m,'wave'));assert.equal(marker(m,'wave','q').targetId,'q');
  assert.equal(calls.length,0);
});
test('exploração independe de iniciativa, mas exige liberação e suporte ao movimento',()=>{
  const r=fixture();r.myTurn=false;assert.ok(permission(mapView(r),'move'));r.combat=false;
  assert.equal(permission(mapView(r),'move'),'');assert.ok(permission(mapView(r),'endTurn'));
  r.blocked=true;assert.ok(permission(mapView(r),'move'));r.blocked=false;
  r.capabilities.exploration=false;assert.ok(permission(mapView(r),'move'));
});
test('avança somente com ACK da casa anterior e após aguardar 200ms',async()=>{
  const ack=deferred(),delay=deferred();let n=0;
  const b=bench({reply:(k,p)=>++n===1?ack.promise:receipt(p),delay:()=>delay.promise});
  const task=b.runner.run(mapView(b.raw),path(b.raw));await tick();
  assert.equal(b.calls.length,1);assert.deepEqual(b.waits,[]);
  ack.resolve(receipt(b.calls[0][1]));await tick();assert.deepEqual(b.waits,[200]);assert.equal(b.calls.length,1);
  delay.resolve();assert.equal((await task).ok,true);assert.equal(b.calls.length,2);
  assert.deepEqual(b.calls[1][1].from,b.calls[0][1].to);
  assert.notEqual(b.calls[1][1].requestId,b.calls[0][1].requestId);
});
test('pausa na ação até confirmação explícita; não aceita clique duplicado',async()=>{
  const b=bench(),m=mapView(b.raw),[a,b2]=path(b.raw);
  const task=b.runner.run(m,[a,marker(m,'wave','q'),b2]);await tick();
  assert.deepEqual(b.calls.map(x=>x[0]),['move']);assert.equal(b.events.at(-1).state,'confirm');
  assert.equal(b.runner.confirm(),true);assert.equal(b.runner.confirm(),false);
  assert.equal((await task).ok,true);assert.deepEqual(b.calls.map(x=>x[0]),['move','action','move']);
});
test('revogar o turno, trocar campanha, desconectar ou mover durante intervalo interrompe a rota',async()=>{
  for(const change of [r=>r.turnId='outra',r=>r.myTurn=false,r=>r.sessionId='B',r=>r.connected=false,r=>r.me.x=0]){
    const gate=deferred(),b=bench({delay:()=>gate.promise});
    const t=b.runner.run(mapView(b.raw),path(b.raw));await tick();change(b.raw);gate.resolve();
    assert.equal((await t).ok,false);assert.equal(b.calls.length,1);
  }
});
test('cancelar na confirmação não dispara a ação nem o restante',async()=>{
  const b=bench(),m=mapView(b.raw);const t=b.runner.run(m,[marker(m,'observe'),...path(b.raw)]);
  await tick();b.runner.cancel();assert.equal((await t).ok,false);assert.deepEqual(b.calls,[]);
});
test('comando pendente nunca repete automaticamente nem libera reenvio sem reconciliação',async()=>{
  const b=bench({reply:()=>({ok:false,pending:true})});const m=mapView(b.raw);
  assert.equal((await b.runner.run(m,path(b.raw))).ok,false);
  assert.equal((await b.runner.run(m,path(b.raw))).ok,false);assert.equal(b.calls.length,1);
});
test('fim do turno só para turno próprio, uma vez, mesmo com duplo clique',async()=>{
  const gate=deferred(),b=bench({reply:()=>gate.promise}),m=mapView(b.raw);
  const task=b.runner.run(m,[{kind:'endTurn'}]);await tick();
  assert.equal((await b.runner.run(m,[{kind:'endTurn'}])).ok,false);gate.resolve(receipt(b.calls[0][1]));
  assert.equal((await task).ok,true);assert.equal((await b.runner.run(m,[{kind:'endTurn'}])).ok,false);
  assert.equal(b.calls.length,1);assert.equal(b.calls[0][1].turnId,'vez-A');
});
test('não executa plano ancorado em outra posição ou sem identidade da sessão',async()=>{
  const b=bench(),m=mapView(b.raw),steps=path(b.raw);b.raw.me.x=2;
  assert.equal((await b.runner.run(m,steps)).ok,false);assert.equal(b.calls.length,0);
  b.raw.sessionId=null;assert.ok(permission(mapView(b.raw),'move'));
  assert.equal(samePoint({x:1,y:2},{x:1,y:2,z:0}),false);
});

test('cliques ao vivo separados também aguardam 200 ms a partir do último ACK',async()=>{
  const gate=deferred(),b=bench({delay:()=>gate.promise});
  const first=path(b.raw)[0];assert.equal((await b.runner.run(mapView(b.raw),[first])).ok,true);
  const m=mapView(b.raw);const second=b.runner.run(m,[step(m,m.me,'south')]);await tick();
  assert.equal(b.calls.length,1);assert.ok(b.waits[0]>0&&b.waits[0]<=200);gate.resolve();
  assert.equal((await second).ok,true);assert.equal(b.calls.length,2);
});
test('origem da autorização viaja no próprio comando até a checagem atômica da ponte',async()=>{
  const b=bench();b.raw.mapId='croqui';const m=mapView(b.raw);
  await b.runner.run(m,[step(m,m.me,'east')]);assert.equal(b.calls[0][1].sessionId,'sessao-A');
  assert.equal(b.calls[0][1].mapId,'croqui');
});
test('cancelar em voo anterior ao ACK não envia outro passo nem repete a ação já entregue',async()=>{
  const ack=deferred(),b=bench({reply:()=>ack.promise}),m=mapView(b.raw);
  const r=b.runner.run(m,path(b.raw));await tick();b.runner.cancel();assert.equal((await r).ok,false);
  assert.equal((await b.runner.run(m,path(b.raw))).ok,false);
  ack.resolve(receipt(b.calls[0][1]));await tick();assert.equal(b.calls.length,1);
});
test('confirmação tardia com ID diferente mantém o comando em aberto',async()=>{
  const b=bench({reply:()=>({ok:true,data:{requestId:'id-de-outro'}})}),m=mapView(b.raw);
  const r=await b.runner.run(m,path(b.raw));assert.equal(r.ok,false);
  assert.equal((await b.runner.run(mapView(b.raw),path(b.raw))).ok,false);assert.equal(b.calls.length,1);
});
test('perda de projeção durante a pausa encerra a execução sem esperar outro clique',async()=>{
  const b=bench(),m=mapView(b.raw);const task=b.runner.run(m,[marker(m,'observe')]);
  await tick();b.runner.observe(null);assert.equal((await task).ok,false);assert.equal(b.runner.confirm(),false);
  assert.equal(b.calls.length,0);
});
test('sucesso sem ID correlacionado bloqueia a rota, mesmo que a projeção mostre o destino',async()=>{
  const b=bench({reply:()=>({ok:true})}),m=mapView(b.raw);
  assert.equal((await b.runner.run(m,path(b.raw))).ok,false);
  assert.equal(b.calls.length,1);assert.equal(b.events.some(e=>e.state==='ack'),false);
  const fresh=mapView(b.raw);
  assert.equal((await b.runner.run(fresh,[step(fresh,fresh.me,'south')])).ok,false);
  assert.equal(b.calls.length,1);
});
test('ACK com ID correto mas prova de sessão divergente não avança',async()=>{
  const b=bench({reply:(k,p)=>({ok:true,data:{requestId:p.requestId,sessionId:'host-diferente'}})}),m=mapView(b.raw);
  assert.equal((await b.runner.run(m,path(b.raw))).ok,false);assert.equal(b.calls.length,1);
});
test('ACK de movimento com ID correto mas posição confirmada divergente exige reconciliação',async()=>{
  const b=bench({reply:(k,p)=>({ok:true,data:{requestId:p.requestId,position:{x:0,y:0,z:0}}})}),m=mapView(b.raw);
  assert.equal((await b.runner.run(m,path(b.raw))).ok,false);assert.equal(b.calls.length,1);
});
test('recusa de outro ID não libera o comando original para novo envio',async()=>{
  const b=bench({reply:()=>({ok:false,data:{requestId:'id-de-outro'}})}),m=mapView(b.raw);
  assert.equal((await b.runner.run(m,path(b.raw))).ok,false);
  assert.equal((await b.runner.run(m,path(b.raw))).ok,false);assert.equal(b.calls.length,1);
});
test('recibo da própria requisição pode conter apenas ID sem inventar metadados de posição',async()=>{
  const b=bench({reply:(k,p)=>({ok:true,data:{requestId:p.requestId}})}),m=mapView(b.raw);
  assert.equal((await b.runner.run(m,path(b.raw))).ok,true);
});