import test from 'node:test';
import assert from 'node:assert/strict';
import { reduceNavalMembership as reduce, authorizeNavalAction as authorize } from '../src/domain/naval-membership.mjs';

const actor=(profileId,role='player')=>({profileId,role});
const p=actor('p'), q=actor('q'), master=actor('gm','master');
const occupant=(kind,id)=>({kind,id});
function initial() {
  return {revision:0,ships:{
    a:{roles:{helm:{occupant:occupant('player','p')},officer:{}},npcs:{}},
    b:{roles:{helm:{occupant:occupant('npc','n')},officer:{}},npcs:{n:{name:'NPC de teste',specialty:'teste'}}}},
    memberships:{p:'a',q:'b'},requests:{},receipts:{}};
}
const request={kind:'requestShip',shipId:'b'};
const decision=(approve)=>({kind:'decideShipRequest',requestId:'req',approve});
const select=(shipId,roleId)=>({kind:'selectRole',shipId,roleId});
const run=(state,who,cmd,id='c',expectedRevision=state.revision)=>reduce(state,who,cmd,{commandId:id,expectedRevision});
function approved(){const stage=run(initial(),p,request,'req');return run(stage.state,master,decision(true),'dec').state;}

test('pedido não muda navio ou posto; negativa preserva ambos e o histórico',()=>{
  const original=initial(), saved=structuredClone(original);
  const r=run(original,p,request,'req'); assert.equal(r.ok,true);
  assert.deepEqual(original,saved);
  assert.equal(r.state.requests.req.status,'pending'); assert.equal(r.state.memberships.p,'a');
  assert.deepEqual(r.state.ships.a.roles.helm.occupant,occupant('player','p'));
  const d=run(r.state,master,decision(false),'dec');
  assert.equal(d.state.requests.req.status,'denied');
  assert.deepEqual(d.state.ships,saved.ships);assert.deepEqual(d.state.memberships,saved.memberships);
});
test('embarque inicial aguarda mestre; pedido não concede ação ou posto',()=>{
  const s=initial();delete s.memberships.q;
  const r=run(s,q,request,'req');
  assert.equal(r.state.memberships.q,undefined);
  assert.equal(run(r.state,q,select('b','helm')).ok,false);
  assert.equal(run(r.state,master,decision(true),'dec').state.memberships.q,'b');
});
test('não empilha pedidos; só mestre decide e apenas uma vez',()=>{
  const s=run(initial(),p,request,'req').state;
  assert.equal(run(s,p,request,'outro').ok,false);
  assert.equal(run(s,p,{...decision(true),role:'master'}).ok,false);
  assert.equal(run(s,master,decision('false')).ok,false);
  const d=run(s,master,decision(true),'dec');assert.equal(d.ok,true);
  assert.equal(run(d.state,master,decision(false),'decn').ok,false);
});
test('troca aprovada libera o posto anterior, sem tomar posto no destino',()=>{
  const s=approved();assert.equal(s.memberships.p,'b');
  assert.equal(s.ships.a.roles.helm.occupant,undefined);
  assert.equal(s.ships.b.roles.helm.occupant.id,'n');
  assert.equal(s.requests.req.status,'approved');
});
test('troca de posto é indivisível, mantém o NPC e não rouba de outro jogador',()=>{
  const s=approved();const first=run(s,p,select('b','officer'),'one').state;
  const old=structuredClone(first);
  const second=run(first,p,select('b','helm'),'two');assert.equal(second.ok,true);
  assert.deepEqual(first,old);assert.equal(second.state.ships.b.roles.officer.occupant,undefined);
  assert.deepEqual(second.state.ships.b.npcs,s.ships.b.npcs);
  assert.deepEqual(second.state.ships.b.roles.helm.occupant,occupant('player','p'));
  const blocked=run(second.state,q,select('b','helm'),'q1');assert.equal(blocked.ok,false);
  assert.equal(blocked.state,second.state);
});
test('CAS impede dois vencedores, tanto com posto livre quanto com oficial NPC',()=>{
  for(const roleId of ['officer','helm']){
    const s=approved(),cmd=select('b',roleId); let authoritative=s;
    // Ambas as intenções foram preparadas na mesma revisão; cada commit usa o snapshot atual.
    const first=run(authoritative,p,cmd,'P',s.revision);assert.equal(first.ok,true);authoritative=first.state;
    const stale=run(authoritative,q,cmd,'Q',s.revision);assert.equal(stale.code,'conflict');
    assert.equal(run(authoritative,q,cmd,'Q').code,'occupied');assert.equal(stale.state,authoritative);
  }
});
test('reentrega idêntica é idempotente; ID não pode valer para outro ator ou payload',()=>{
  const s=run(initial(),p,request,'req').state;
  const repeat=run(s,p,request,'req',0);assert.equal(repeat.ok,true);assert.equal(repeat.state,s);
  assert.equal(run(s,q,request,'req',0).ok,false);
  assert.equal(run(s,p,{kind:'requestShip',shipId:'a'},'req',0).ok,false);
});
test('sem ator autorizado, revisão, navio ou posto válido falha sem mutar',()=>{
  const s=initial();
  for(const r of [
    run(s,actor('x','admin'),request),run(s,actor(''),request),
    run(s,p,{kind:'requestShip',shipId:'__proto__'}),run(s,p,select('a','constructor')),
    run(s,p,select('b','helm')),run(s,p,{kind:'requestShip',shipId:'a'}),
    reduce(s,p,request,{commandId:'c'}),run(s,p,request,'__proto__')
  ]){assert.equal(r.ok,false);assert.equal(r.state,s);}
});
test('ações exigem navio e posto autorizados; mestre ignora posto mas não inventa ação',()=>{
  const s=initial(),op={shipId:'a',actionId:'act'},catalog=[{id:'act',roleIds:['helm']}];
  assert.equal(authorize(s,p,op,catalog).ok,true);assert.equal(authorize(s,q,op,catalog).ok,false);
  assert.equal(authorize(s,p,op,[{id:'act',roleIds:['officer']}]).ok,false);
  assert.equal(authorize(s,q,{...op,shipId:'b'},catalog).ok,false);
  assert.equal(authorize(s,master,op,catalog).ok,true);
  assert.equal(authorize(s,master,op,[]).ok,false);
  assert.equal(authorize(s,master,{...op,shipId:'missing'},catalog).ok,false);
  assert.equal(authorize(s,actor('x','system'),op,catalog).ok,false);
});

test('duas propostas aceitas em leituras paralelas não autorizam sobrescrever o commit vencedor',async()=>{
  const cmd=select('b','helm'),observed=approved();
  const proposals=await Promise.all([p,q].map(async(who)=>run(observed,who,cmd,who.profileId,observed.revision)));
  assert.ok(proposals.every(r=>r.ok));let current=observed;
  const commits=proposals.map(r=>{
    if(current.revision!==observed.revision)return false;
    current=r.state;return true;
  });
  assert.deepEqual(commits,[true,false]);assert.equal(current.ships.b.roles.helm.occupant.id,'p');
  assert.equal(run(current,q,cmd,'q').code,'occupied');assert.deepEqual(current.ships.b.npcs,observed.ships.b.npcs);
});
test('estado legado ambíguo não habilita tomada de posto nem ação; pedido fora de contexto não troca navio',()=>{
  const s=initial();s.ships.a.roles.officer.occupant=occupant('player','p');
  assert.equal(run(s,p,request).code,'invalid_state');
  assert.equal(authorize(s,master,{shipId:'a',actionId:'x'},[{id:'x',roleIds:[]}]).ok,false);
  const pending=run(initial(),p,request,'req').state;delete pending.ships.a.roles.helm.occupant;delete pending.memberships.p;
  assert.equal(run(pending,master,decision(true)).code,'stale_request');
});
test('após aprovação mudam as ações: perde privilégio antigo e só ganha novo com posto',()=>{
  const s=approved(), catalog=[{id:'x',roleIds:['helm']}];
  const allowed=(state,who,shipId)=>authorize(state,who,{shipId,actionId:'x'},catalog).ok;
  assert.equal(allowed(s,p,'a'),false);assert.equal(allowed(s,p,'b'),false);
  const next=run(s,p,select('b','helm')).state;
  assert.equal(allowed(next,p,'a'),false);assert.equal(allowed(next,p,'b'),true);assert.equal(allowed(next,q,'b'),false);
});
