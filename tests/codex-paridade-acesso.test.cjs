'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const A = require('../naval/acao.js');
const S = require('../naval/sync.js');
const M = require('../naval/manual-mesa.js');
const rules = require('../naval/database.rules.json').rules.forjaNaval;
const room='a'.repeat(32),uid='mp-link-'+'b'.repeat(32);
function browser(file,context={}){
  const ctx={window:{},URL,TextEncoder,...context};
  vm.runInNewContext(fs.readFileSync(require.resolve('../naval/'+file),'utf8'),ctx);
  return ctx;
}
const client=(fetcher,auth={})=>browser('room-access.js').ForjaRoomAccess.createClient({fetcher,session:{auth}});
const result=data=>({ok:true,json:async()=>data});
test('A01 diretório filtra ID inválido, nome vazio e UID duplicado',async()=>{
  const c=client(async()=>result({perfis:[{id:uid,name:'A'},{id:uid,name:'B'},{id:'mestre',name:' '},{id:'x',name:'C'}]}));
  assert.deepEqual((await c.list()).perfis,[{id:uid,name:'A'}]);
});
test('A02 criação normaliza nome, autentica e não devolve material de sessão',async()=>{
  const sent=[],signed=[];
  const c=client(async(_,opts)=>{sent.push(JSON.parse(opts.body));return result({token:'a.b.c'})},{signInWithCustomToken:async()=>signed.push(true)});
  assert.equal((await c.create('  ')).ok,false);
  assert.deepEqual(Object.keys(await c.create('  Piloto  ')),['ok']);
  assert.deepEqual(sent,[{acao:'criar',nome:'Piloto'}]);
  assert.deepEqual(signed,[true]);
});
test('A03 sem sessão, reset e alteração ficam locais, falha de rede vira try_later',async()=>{
  let calls=0;
  const c=client(async()=>{calls++;throw Error('offline')});
  assert.equal((await c.reset(uid)).error,'request_denied');
  assert.equal((await c.alterMaster('x'.repeat(8),'y'.repeat(8))).error,'request_denied');
  assert.equal((await c.login('inexistente')).error,'invalid_request');
  assert.equal(calls,0);
  assert.equal((await c.login(uid)).error,'try_later');
  assert.equal(calls,1);
});
test('A04 provedor custom e claim booleano são necessários, sessão ilegível fecha acesso',async()=>{
  for(const [signInProvider,mesaPirataLink,expected] of [['custom',true,true],['custom',1,false],['anonymous',true,false]]){
    assert.equal(await S.isLinkUser({getIdTokenResult:async()=>({signInProvider,claims:{mesaPirataLink}})}),expected);
  }
  assert.equal(await S.isLinkUser({}),false);
});
// Subconjunto simulado de DataSnapshot. Só avalia expressões selecionadas,
// sem inferir herança, exclusão, validação de descendentes ou deploy.
function snap(value){
  return {val:()=>value,exists:()=>value!=null,isNumber:()=>typeof value==='number',isString:()=>typeof value==='string',
    child:path=>snap(path.split('/').reduce((v,k)=>v?.[k],value)),hasChildren:keys=>keys.every(k=>value?.[k]!=null)};
}
function rule(expr,{role='player',who=uid,old=null,next={},provider='custom',ship=true}={}){
  const root=snap({forjaNaval:{ownerLinkUid:'owner',access:{[uid]:{role}},rooms:{[room]:{ship:ship?{}:null}}}});
  const ctx={auth:{uid,token:{firebase:{sign_in_provider:provider},mesaPirataLink:true}},root,$uid:who,$room:room,data:snap(old),newData:snap(next),now:100};
  // Somente padrões literais presentes nas regras do projeto.
  if(typeof expr==='boolean')return expr;
  const js=expr.replace(/(\$room|newData(?:\.child\('[a-z]+'\))?\.val\(\))\.matches\((\/[^\n]*?\/)\)/g,'$2.test($1)');
  return vm.runInNewContext(js,ctx);
}
const actions=rules.actions.$room.$uid,shared=rules.rooms.$room;
test('A05 RTDB simulado: jogador pede só por si, manager responde, revogado e anônimo não pedem',()=>{
  const ask=actions.ask['.write'],state=actions.state['.write'];
  assert.equal(rule(ask),true);
  assert.equal(rule(ask,{who:'outro'}),false);
  assert.equal(rule(ask,{role:null}),false);
  assert.equal(rule(ask,{provider:'anonymous'}),false);
  assert.equal(rule(state),false);
  assert.equal(rule(state,{role:'manager',who:'outro'}),true);
});
test('A06 RTDB simulado: manager só altera ficha alheia existente, própria exige navio',()=>{
  for(const expr of [rules.sheets.$room.$uid['.write'],shared.players.$uid['.write']]){
    assert.equal(rule(expr),true);
    assert.equal(rule(expr,{ship:false}),false);
    assert.equal(rule(expr,{role:'manager',who:'outro'}),false);
    assert.equal(rule(expr,{role:'manager',who:'outro',old:{}}),true);
    assert.equal(rule(expr,{who:'outro',old:{}}),false);
  }
});
test('A07 RTDB simulado: jogador escreve navio, mas não cena, liberação ou painel mestre',()=>{
  assert.equal(rule(shared.ship['.write']),true);
  for(const expr of [shared.scene['.write'],shared.unlocks['.write'],rules.master.$room['.write']]){
    assert.equal(rule(expr),false);
    assert.equal(rule(expr,{role:'manager'}),true);
  }
});
test('A08 RTDB simulado: valida alvo especial e hora, aceita item de ataque que A.valid recusa',()=>{
  const r=actions.ask;
  const valid=next=>rule(r['.validate'],{next})&&Object.entries(next).every(([k,v])=>rule((r[k]||r.$other)['.validate'],{next:v}));
  const q={id:'abc12345',at:99,kind:'t',item:'hold-7',target:'-'};
  assert.equal(valid(q),true);
  for(const delta of [{at:101},{target:'x'},{item:'hold-0'},{kind:'z'},{extra:1}])assert.equal(valid({...q,...delta}),false);
  const long={...q,kind:'w',item:'w'.repeat(65)};
  assert.equal(valid(long),true);
  assert.equal(A.valid(long),false);
});
test('A09 manual simulado: concorrente vence upload e remoção condicional preserva versão nova',async()=>{
  let dbValue=null,notify,current;
  const ref={on:(_,cb)=>{notify=()=>cb(snap(dbValue))},off(){},transaction:async fn=>({committed:fn(dbValue)!==undefined})};
  const m=M.open({db:{ref:()=>ref},room,uid,authorized:()=>true,onChange:v=>{current=v}});
  notify();
  dbValue=M.encode({'e:a':'A'},room,uid);
  await assert.rejects(m.upload({'e:b':'B'}),/manual/);
  notify();
  dbValue=M.encode({'e:c':'C'},room,uid);
  await assert.rejects(m.remove(current),/mudou/);
  assert.throws(()=>M.decode(dbValue,'c'.repeat(32)),/outra sala/);
  m.close();
  await assert.rejects(m.upload({'e:b':'B'}),/Aguarde/);
});
test('A10 firebaseStore simulado bloqueia edição offline e após close, refaz leitura antes da transação',async()=>{
  const listeners=new Map(),writes=[];
  const ref=path=>({
    child:key=>ref(path+'/'+key),once:async()=>snap({ship:{name:'Inicial'}}),
    on:(_,cb)=>listeners.set(path,cb),off:()=>listeners.delete(path),
    transaction:async fn=>{writes.push(fn({name:'Atual'}));return {committed:true}}
  });
  const user={uid,getIdTokenResult:async()=>({signInProvider:'custom',claims:{mesaPirataLink:true}})};
  const app={name:'forja-naval',auth:()=>({currentUser:user,setPersistence:async()=>{}}),database:()=>({ref}),storage:()=>({})};
  const firebase={apps:[app],storage:{},auth:{Auth:{Persistence:{LOCAL:1}}},database:{ServerValue:{TIMESTAMP:1}}};
  const sdk=browser('sync.js',{firebase}).ForjaNavalSync;
  const store=await sdk.firebaseStore({initial:()=>({})},{config:{projectId:'demo',databaseURL:'demo'}},room);
  const change=()=>store.change(s=>{s.name+='!'});
  await assert.rejects(change(),/conexão/);
  listeners.get('.info/connected')(snap(true));
  await change();
  listeners.get('.info/connected')(snap(false));
  await assert.rejects(change(),/conexão/);
  store.close();
  await assert.rejects(change(),/conexão/);
  assert.deepEqual(writes.map(x=>x.name),['Atual!']);
  assert.equal(listeners.size,0);
});
test('A11 publicação de perfil limita ferimentos e preserva recursos da mesa, inclusive zero',async()=>{
  const old={wounds:4,play:{bennies:0,shaken:1}};
  const ref={transaction:async fn=>({committed:true,snapshot:snap(fn(old))})};
  const got=await S.publishProfile({serializePlayer:()=>({name:'A',maxWounds:3})},ref,{play:{bennies:3,pp:5}});
  assert.deepEqual(got,{name:'A',maxWounds:3,wounds:3,play:{bennies:0,shaken:1,pp:5}});
});

// Exercita start → autorização → askCampaign → abertura de eventos.
// Interrompe no construtor EventSource, antes de carregar outros serviços.
async function campaign(owner=true){
  const dom={},opened=[],calls=[];
  let authChanged,grant,live=false,connected=true,current=room;
  const get=id=>dom[id]??={};
  const session={
    auth:{currentUser:{uid},onAuthStateChanged:fn=>{authChanged=fn}},
    db:{ref:path=>({
      on:(_,fn)=>{if(path.includes("/access/"))grant=fn},off(){},
      once:async()=>snap(path.endsWith('ownerReady')?owner:path==='.info/connected'?connected:current)
    })}
  };
  browser('fg/painel.js',{
    document:{getElementById:get},setInterval:()=>1,clearInterval(){},
    ForjaNavalSync:{connectAuth:async()=>session,isLinkUser:async()=>true},
    ForjaRecursos:{},ForjaRoomAccess:{createClient:()=>({})},
    fetch:async path=>{
      calls.push(path);
      if(path==='/setup')return result({mode:'campaign'});
      if(path==='/presenca')return result({fg:live});
      if(path==='/campanha/iniciar')return result({attempt:'synthetic-attempt'});
      if(path==='/campanha/confirmar')return result({once:'synthetic-once'});
      if(path==='/campanha/sair')return result({ok:true});
      throw Error('rota inesperada');
    },
    localStorage:{getItem:()=>null},
    EventSource:class {constructor(path){opened.push(path);throw Error('fim do ensaio')}}
  });
  await new Promise(resolve=>setImmediate(resolve));
  await authChanged({uid});
  live=true;
  await grant(snap({role:'manager'}));
  return {dom,opened,calls,disconnect(){live=false;connected=false},switchRoom(){current='f'.repeat(32)}};
}
test('A14 campanha recusa manager sem owner antes de consultar presença',async()=>{
  const {dom,opened,calls}=await campaign(false);
  assert.deepEqual(calls,['/setup']);
  assert.match(dom.estado.textContent,/autorização/);
  assert.deepEqual(opened,[]);
});
for(const outcome of ['disconnect','switchRoom','confirmed']){
  test('A14 campanha simulada, confirmação e releitura — '+outcome,async()=>{
    const f=await campaign();
    const {nomeCampanhaFG:name,conectarCampanha:button}=f.dom;
    assert.equal(button.disabled,true);
    name.value='   ';
    name.oninput();
    assert.equal(button.disabled,true);
    name.value='Qualquer nome fictício';
    name.oninput();
    assert.equal(button.disabled,true);
    name.value='12345678';
    name.oninput();
    assert.equal(button.disabled,false);
    if(outcome!=='confirmed')f[outcome]();
    await button.onclick();
    assert.deepEqual(f.calls.slice(0,3),['/setup','/presenca','/campanha/iniciar']);
    assert.equal(f.calls.includes('/campanha/confirmar'),outcome==='confirmed');
    assert.deepEqual(f.opened,outcome==='confirmed'?['/eventos?once=synthetic-once']:[]);
  });
}
