'use strict';
// Node 24. Produção em JS; DOM, relógio, callbacks RTDB, transporte e respostas FG simulados.
// "Caracterização" documenta uma divergência observada e deve mudar junto com a correção.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {Readable} = require('node:stream');
const A = require('../naval/acao.js');
const R = require('../naval/recursos.js');
const G = require('../naval/mestre-regras.js');
const E = require('../naval/equipamento-acao.js');
const {createBridge} = require('../naval/fg/ponte.cjs');
const script = path => readFileSync(join(__dirname, '..', 'naval', path), 'utf8');
const room = 'a'.repeat(32), base = 'forjaNaval/actions/' + room;
const actor = 'C~ct.1~Azul~pc~friend~1~id-1', enemy = 'C~ct.2~Cinza~npc~foe~0~';
const actions = ['w~id-8~Arco~~2d6','p~id-4~Raio~~1','s~id-9~Teste~unskilled~',
  'a~spirit~spirit~~d6','g~id-8~Arco~~Em uso','e~id-6~Adaga~~Guardada',
  'o~ct.1.hit~Absorver','k~self~Recuperar','h~self~Bene','i~self~Incapacitado',
  'b~spend~Gastar','b~r1234abcd~Repetir','j~s-id-7~Gastar','j~r-id-7~Recuperar',
  't~status~Sua vez~~Coringa','t~pass-4~Encerrar','t~hold-4~Aguardar'];
const rows = actions.map(a => 'A~id-1~'+a).join(',');
const combat = ['R~4',actor,enemy,rows,'D~id-1~ct.2.hit~Arco~ct.2~1'].join(',');
const query = (kind, item, target='-', id='00000001') => ({id,at:100000,kind,item,target});
function panel(raw=combat, post) {
  const ctx = {window:{}, ForjaAcao:A, ForjaFichaFG:require('../personagem/ficha-fg.js'), Date:{now:()=>100000}};
  vm.runInNewContext(script('fg/cena.js'),ctx);
  const api = ctx.window.PonteCena, writes=new Map(), listeners=new Map(), posts=[];
  const links=[{id:'id-1',uid:'u'}], flags={online:true,alive:true};
  function ref(path) {
    return {
      child:k=>ref(path+'/'+k), set:async v=>writes.set(path,structuredClone(v)), remove:async()=>writes.delete(path),
      onDisconnect:()=>({remove:async()=>{},cancel:async()=>{}}),
      on:(name,fn)=>listeners.set(path+name,fn),off:name=>listeners.delete(path+name)
    };
  }
  api.open({db:{ref},room,links:()=>links,players:()=>({u:{},v:{}}),stamp:100000,
    online:()=>flags.online,alive:()=>flags.alive,warn:assert.fail,
    post:post|| (async(path,q)=>posts.push([path,{...q}]))});
  api.show(raw);
  const ask=(q,key='u')=>listeners.get(base+'child_changed')({key,child:k=>({val:()=>k==='ask'?q:null})});
  return {api,flags,links,posts,ask,state:()=>writes.get(base+'/u/state'),scene:()=>writes.get('forjaNaval/rooms/'+room+'/scene')};
}

// Invoca o handler HTTP real diretamente. Não há listen, conexão ou arquivos de configuração.
async function bridge() {
  const {server}=createBridge({hold:0,limit:0});
  server.address=()=>({port:47841});
  const events=[];
  async function call(url,body){
    const fg=url.startsWith('/fg/');
    const req=Readable.from(body?[JSON.stringify(body)]:[]);
    Object.assign(req,{url,method:body?'POST':'GET',headers:fg?{host:'127.0.0.1:47841'}:
      {host:'localhost:47841',origin:'http://localhost:47841','content-type':'application/json'}});
    const res={writeHead(code){this.code=code},write(s){
      const parts=s.match(/^event: (.+)\ndata: (.+)/);
      if(parts)events.push([parts[1],JSON.parse(parts[2])]);
    },end(s){this.body=s}};
    await server.listeners('request')[0](req,res);
    return res;
  }
  const post=async(path,q)=>assert.equal((await call(path,q)).code,200);
  await call('/eventos');
  await post('/vinculos',{links:[{id:'id-1',uid:'u',link:'abcdef01',from:'fg'}]});
  await post('/valores',{players:{},online:true});
  const poll=async(ack='')=>(await call('/fg/sync?f=id-1~0~abcdef01~1~x~~~~'+ack)).body.split('\n').filter(x=>x.startsWith('R~'));
  return {post,poll,call,events};
}

test('C01 CT decodifica lado/vez, separa uid de sheet, remove cena após perda do FG e repõe ao voltar',()=>{
  const p=panel();
  assert.deepEqual(p.scene().list[0],{id:'ct.1',name:'Azul',pc:true,side:'aliado',turn:true,uid:'u'});
  assert.equal(p.scene().list[1].side,'inimigo');
  p.flags.alive=false;p.api.refresh();assert.equal(p.scene(),undefined);assert.equal(p.state(),undefined);
  p.flags.alive=true;p.api.refresh();assert.equal(p.scene().round,4);assert.equal(p.state().hits[0].raise,true);
});
test('C02 limites cumulativos descartam a vez, turno e acerto excedentes sem recusar a cena inteira',()=>{
  const p=panel(['R~1200',...Array.from({length:60},(_,i)=>'C~c'+i+'~NPC~npc~foe~0~'),actor,
    ...Array.from({length:150},(_,i)=>'A~id-1~w~w'+i+'~Arco'), 'A~id-1~t~pass-4~Passar',
    ...Array.from({length:21},(_,i)=>'D~id-1~hit.'+i+'~Arco~c1~1')].join(','));
  assert.equal(p.scene().round,999);assert.equal(p.scene().list.length,60);
  assert.equal(p.scene().list.some(x=>x.uid==='u'),false);
  assert.equal(p.state().acts.length,150);assert.equal(p.state().acts.at(-1).item,'w149');
  assert.equal(p.state().hits.length,20);assert.equal(p.state().hits.at(-1).item,'hit.19');
});
for (const row of actions.filter(a=>!a.startsWith('t~status'))) {
  const [kind,item]=row.split('~');
  test('C03–C31 catálogo → painel → ponte envia '+kind+' / '+item+' e ACK simulado chega ao jogador',async()=>{
    const b=await bridge(), p=panel(combat,b.post);
    const q=query(kind,item,['w','p'].includes(kind)?'ct.2':'-');
    await p.ask(q);
    assert.deepEqual(await b.poll(),[['R','id-1',q.id,q.target,kind,item].join('~')]);
    assert.deepEqual(await b.poll(q.id+'-ok'),[]);
    const ack=b.events.find(([type])=>type==='acao');
    assert.ok(ack);p.api.answer(ack[1]);assert.deepEqual(p.state().done,{id:q.id,code:'ok'});
  });
}
test('C04–C06 fora do CT aceita só testes sem alvo e recursos manuais disponíveis',async()=>{
  const p=panel(rows);
  for(const [i,[k,v,t]] of [['s','id-9','x'],['a','spirit','x'],['j','s-id-7'],['b','spend'],['s','id-9','-'],['w','id-8','x'],['p','id-4','x'],['t','hold-4'],['i','self']].entries()){
    await p.ask(query(k,v,t,String(i).padStart(8,'0')));
    if(i>=4)assert.equal(p.state().done.code,'fora');
  }
  assert.deepEqual(p.posts.map(([,q])=>q.kind),['s','a','j','b']);
});
test('C07–C10 rejeita alvo ausente, arma guardada e rodada velha; dano não listado passa para revalidação Lua',async()=>{
  const p=panel();
  for(const [i,[kind,item,target,code]] of [['-','-','ct.3','alvo'],['w','id-6','ct.2','acao'],['t','pass-3','-','acao']].entries()){
    await p.ask(query(kind,item,target,String(i).padStart(8,'0')));
    assert.equal(p.state().done.code,code);
  }
  await p.ask(query('d','ct.2.old','-','00000003'));
  assert.deepEqual(p.posts,[['/acao',{sheet:'id-1',id:'00000003',kind:'d',item:'ct.2.old',target:'-'}]]);
});
test('C08 caracterização do transporte ASCII simulado de receive em Lua: preserva item com sublinhado e sessão opcional',async()=>{
  const b=await bridge();
  await b.post('/acao',{sheet:'id-1',...query('w','arco_longo','ct.2')});
  const [line]=await b.poll();
  assert.equal(line,'R~id-1~00000001~ct.2~w~arco_longo');
  // Tradução restrita das classes Lua de receive, obtidas da própria fonte.
  const pattern=script('fg/extension/scripts/mesa_pirata_ponte.lua').match(/gmatch\("(\\nR~[^"]+)"/)[1];
  const ascii=new RegExp(pattern.replaceAll('%w','a-zA-Z0-9').replaceAll('%x','[a-fA-F0-9]').replaceAll('%a','a-zA-Z').replaceAll('%.','\\.').replaceAll('%-','\\-'));
  assert.deepEqual(ascii.exec('\n'+line).slice(1),['id-1','00000001','ct.2','w','arco_longo','']);
  const sid='a'.repeat(32);
  assert.deepEqual(ascii.exec('\n'+line+'~'+sid).slice(1),['id-1','00000001','ct.2','w','arco_longo',sid]);
});
test('C12–C31 /acao recusa pedidos especiais fora do contrato, id inválido e equipamento com alvo',async()=>{
  const b=await bridge();
  for(const q of [query('t','status'),query('t','hold-0'),query('t','pass-1000'),query('o','a/b'),query('b','r12345'),query('k','other'),query('h','self','x'),query('j','s-'+ 'a'.repeat(63)),query('g','a.b'),query('e','item','ct.2'),query('w','a','-','bad')])
    assert.equal((await b.call('/acao',{sheet:'id-1',...q})).code,400);
  assert.deepEqual(await b.poll(),[]);
});
test('C28 vez do PJ é obrigatória para turno; painel ainda despacha ataque fora da vez',async()=>{
  const p=panel(combat.replace(actor,actor.replace('~1~','~0~')));
  await p.ask(query('t','hold-4'));assert.equal(p.state().done.code,'turno');
  await p.ask(query('w','id-8','ct.2','00000002'));assert.equal(p.posts.length,1);
});
test('C32 pedido tardio ou sem vínculo não chega à ponte; erro do POST registra perdida',async()=>{
  const p=panel(combat,async()=>{throw Error('simulado')});
  await p.ask({...query('a','spirit'),at:79999});assert.equal(p.state().done,undefined);
  await p.ask(query('a','spirit','-','00000002'),'v');assert.equal(p.state().done,undefined);
  await p.ask(query('a','spirit','-','00000003'));assert.deepEqual(p.state().done,{id:'00000003',code:'perdida'});
});
test('C33 caracterização: painel suprime A,A mas volta a encaminhar A após B e aceita ACK antigo',async()=>{
  const p=panel(),a=query('w','id-8'),b=query('p','id-4','-','00000002');
  for(const q of [a,a,b,a])await p.ask(q);
  assert.deepEqual(p.posts.map(([,q])=>q.id),[a.id,b.id,a.id]);
  for(const q of [b,a])p.api.answer({id:'id-1',acao:q.id,code:'ok'});
  assert.equal(p.state().done.id,a.id);
});
test('C34 fila da ficha repete o primeiro 3 vezes, rejeita 7º e avança com perdida sem ACK',async()=>{
  const b=await bridge();
  const send=i=>b.call('/acao',{sheet:'id-1',...query('s','id-9','x',String(i).padStart(8,'0'))});
  for(const i of [1,1,2,3,4,5,6])assert.equal((await send(i)).code,200);
  assert.equal((await send(7)).code,400);
  for(let i=0;i<3;i++)assert.deepEqual(await b.poll(),['R~id-1~00000001~x~s~id-9']);
  assert.deepEqual(await b.poll(),['R~id-1~00000002~x~s~id-9']);
  assert.deepEqual(b.events.filter(([k])=>k==='acao'),[['acao',{id:'id-1',acao:'00000001',code:'perdida'}]]);
});
test('C35 cancela ataque enfileirado quando desvincula antes do poll',async()=>{
  const b=await bridge(),p=panel(combat,b.post);
  await p.ask(query('w','id-8','ct.2'));
  await b.post('/vinculos',{links:[]});
  assert.deepEqual(await b.poll(),[]);
});

// DOM lógico mínimo. Sem CSS, navegador ou simulação dos efeitos nativos.
function ui(p, mine=true, raw=combat) {
  const writes=[], subs={},timers=new Set();
  let dlg,tab,id=0;
  function element(tag){
    const el={tag,dataset:{},classList:{toggle(){},add(){}},children:[],get childNodes(){return this.children},attrs:{},
      setAttribute(k,v){this.attrs[k]=v},append(...kids){this.children.push(...kids)},
      replaceChildren(...kids){this.children=kids},addEventListener(){},querySelector(){return null},
      close(){this.open=false},showModal(){this.open=true},after(next){tab=next}};
    if(tag==='dialog')dlg=el;
    return el;
  }
  const document={createElement:element,body:element('body'),getElementById:()=>element('button'),querySelector(){return null}};
  const ctx={ForjaAcao:A,ForjaRecursos:R,ForjaEquipamentoAcao:E,ForjaIniciativa:{render:()=>null,snapshot:()=>null},window:{},document,S:{phase:'play'},
    ForjaNavalSync:{roomId:()=>String(++id).padStart(8,'0')},confirm:()=>true,
    setTimeout(fn){timers.add(fn);return fn},clearTimeout(fn){timers.delete(fn)}};
  const mode=vm.runInNewContext(script('modo-acao.js')+'\nForjaModoAcao',ctx);
  mode.attach({mode:'firebase',subscribe(cb){cb(this.read(),true);return()=>{}},stamp:100000,id:room,read:()=>({players:{u:{name:'Azul',wounds:1,maxWounds:3}}}),
    db:{ref:path=>({on:(_,fn)=>{subs[path]=fn},set:async q=>writes.push([path,{...q}])})}},'u',mine);
  function sync(){
    subs['forjaNaval/rooms/'+room+'/scene']({val:()=>p.scene()||null});
    subs[base+'/u/state']({val:()=>p.state()||null});
  }
  sync();
  const tree=n=>[n,...(n.children||[]).flatMap(tree)],nodes=()=>tree(dlg);
  const byFocus=k=>nodes().find(x=>x.dataset?.foco===k);
  return {writes,sync,timers,mode,tab,dialog:()=>dlg,nodes,byFocus,click(k){
    const b=byFocus(k);assert.ok(b,k);assert.equal(!!b.disabled,false);b.onclick();
  }};
}
test('C03, C07, C11 DOM simulado: marcar e atacar antes do ACK conserva alvo, retorno antigo não encerra envio',async()=>{
  const p=panel(),u=ui(p);
  assert.equal(u.dialog().open,true);
  u.click('alvo:ct.2');u.click('w:id-8');u.click('rolar');
  assert.deepEqual(u.writes,[[base+'/u/ask',query('-','-','ct.2')],[base+'/u/ask',query('w','id-8','ct.2','00000002')]]);
  for(const [,q] of u.writes)await p.ask(q);
  assert.equal(p.posts[1][1].target,'ct.2');
  p.api.answer({id:'id-1',acao:'00000001',code:'ok'});u.sync();
  assert.equal(u.byFocus('rolar').disabled,true);
  p.api.answer({id:'id-1',acao:'00000002',code:'ok'});u.sync();
  assert.equal(u.byFocus('rolar').disabled,false);
  assert.match(u.nodes().find(n=>n.role==='status').textContent,/confirmada pelo Fantasy Grounds/);
  u.click('ficha');assert.equal(u.dialog().open,false);u.tab.onclick();assert.equal(u.dialog().open,true);
  p.api.show(rows);u.sync();assert.equal(u.dialog().open,true);assert.ok(u.nodes().some(n=>n.textContent==='Rolagens'));
});
test('C10 DOM simulado: ampliação e vítima vêm do acerto, dano não aponta para seleção manual',async()=>{
  const p=panel(),u=ui(p);
  u.click('alvo:ct.1');u.click('d:ct.2.hit');
  assert.match(u.byFocus('rolar').textContent,/Cinza/);u.click('rolar');
  assert.deepEqual(u.writes.at(-1)[1],query('d','ct.2.hit','-','00000002'));
  await p.ask(u.writes.at(-1)[1]);assert.equal(p.posts[0][1].kind,'d');
  for(const fn of [...u.timers])fn();
  assert.match(u.nodes().find(n=>n.role==='status').textContent,/Confirmação não recebida/);
  assert.equal(u.byFocus('rolar').disabled,true);
});
test('C05 DOM simulado: sem treino abre manualmente fora do CT e manda skill nativa sem penalidade no payload',()=>{
  const p=panel('A~id-1~s~id-9~Teste~unskilled~'),u=ui(p);
  assert.equal(u.dialog(),undefined);assert.equal(u.mode.canRoll(),true);u.mode.open();
  assert.ok(u.nodes().some(x=>x.textContent==='Teste sem perícia'));
  u.click('s:id-9');u.click('rolar');
  assert.deepEqual(u.writes[0][1],query('s','id-9','x'));
});
test('C28 DOM simulado: mestre pode guardar arma alheia pelo componente; turno alheio fica desabilitado',()=>{
  const p=panel(),u=ui(p,false);
  assert.equal(u.dialog(),undefined);u.tab.onclick();
  assert.equal(u.byFocus('turno:pass-4').disabled,true);
  u.nodes().find(n=>n.attrs?.['aria-label']==='Guardar Arco').onclick();
  assert.deepEqual(u.writes[0][1],query('g','id-8'));
  assert.equal(u.nodes().find(n=>n.attrs?.['aria-label']==='Guardar Arco').disabled,true);
});
const card=()=>({wounds:2,maxWounds:3,play:{shaken:1,pp:8,fatigue:2,bennies:3}});
test('C13 mestre: dano em Abalado, transbordo, cura manual e fim de luta mantêm incapacitação independente',()=>{
  const a=card(),hit=G.damage(R,0),b=R.apply(a,hit(a)),c=R.apply(b,hit(b));
  assert.equal(b.wounds,3);assert.equal(b.play.incapacitated,undefined);
  assert.equal(c.wounds,3);assert.equal(c.play.incapacitated,1);
  const clean=R.apply(R.apply(c,G.calm()),{add:{wounds:-9}});
  assert.equal(clean.wounds,0);assert.equal(clean.play.incapacitated,1);
  for(const id of G.FIGHT)assert.equal(clean.play[id],0);
});
test('C14–C16 descanso limita PP e fadiga, não cura nem cria reserva ausente',()=>{
  const a=card(),rest=G.rest(R,{hour:5,max:10});
  assert.deepEqual(R.apply(a,rest(a)),{...a,play:{...a.play,pp:10,fatigue:1}});
  delete a.play.pp;assert.equal(R.read(R.apply(a,rest(a)),'pp'),null);
});
test('C15–C17 vetor diferencia ausência de zero e rejeita deltas em flags, negativos absolutos e frações',()=>{
  const a=R.apply(card(),{add:{fatigue:2,bennies:99,shaken:-1,pp:0.5},set:{wounds:-5,vulnerable:9,incapacitated:0}});
  assert.deepEqual(R.totals(a),[2,2,20,8,1,null,1,null,null,null,0]);
});
test('C36 transação repetida após concorrência recalcula dano; desfazer remove só o delta realizado',async()=>{
  const first=card(),second={...first,wounds:0,play:{...first.play,shaken:0}};
  const ref={child:()=>({once:async()=>({exists:()=>true})}),transaction:async(fn,_,local)=>{
    assert.equal(local,false);assert.equal(fn(first).play.incapacitated,1);
    const saved=fn(second);return {committed:true,snapshot:{val:()=>saved}};
  }};
  const {before,after}=await R.trade(ref,G.damage(R,2));
  assert.deepEqual(before,second);assert.equal(after.wounds,2);assert.equal(after.play.shaken,1);
  const later=R.apply(after,{add:{wounds:1},set:{shaken:0}});
  assert.deepEqual(R.apply(later,G.undo(R,before,after)(later)),{...second,wounds:1});
});
test('C36 transação ausente ou abortada não produz confirmação local',async()=>{
  const ref={child:()=>({once:async()=>({exists:()=>false})})};
  await assert.rejects(R.trade(ref,{}),/não encontrada/);
  await assert.rejects(R.trade({child:()=>({once:async()=>({exists:()=>true})}),
    transaction:async()=>({committed:false,snapshot:{val:card}})},{}),/não foi gravada/);
});
test('C37 repetição e revisão menor do mesmo vínculo são ignoradas; trocar vínculo reinicia proteção',()=>{
  const op=(n,link='abcdef01')=>({mark:{link,n,seen:'2'},add:{bennies:1}});
  const once=R.apply(card(),op(7));
  assert.equal(R.apply(once,op(7)),once);assert.equal(R.apply(once,op(6)),once);
  assert.equal(R.apply(once,op(1,'abcdef02')).play.bennies,5);
});

test('C41 desarmado presente via catálogo nativo, mantendo arma guardada fora e arma equipada (controle)',async()=>{
  // Simulação apenas da seleção de armas de actions, sem executar Lua.
  // Extrai o filtro da fonte e exige revisão se surgir outro emissor de w.
  const lua=script('fg/extension/scripts/mesa_pirata_acao.lua');
  const guard=lua.match(/if DB\.getValue\(x, "carried", (\d+)\) == (\d+) then\s+add\("w", sID,/);
  assert.ok(guard,'revisar filtro de arma e inverter caracterização após integração');
  assert.equal(lua.match(/add\("w",/g)?.length,2);
  assert.ok(lua.includes('mp-unarmed'),'nova via desarmada nativa');
  for(const weapons of [[],[{carried:1}],[{carried:2}]]){
    const equipped=weapons[0]?.carried===2;
    const attacks=weapons.filter(x=>(x.carried??Number(guard[1]))===Number(guard[2]))
      .map(()=>'A~id-1~w~id-8~Arco~~2d6');
    const p=panel([actor,enemy,'A~id-1~s~id-3~Lutar~Fighting~d6','A~id-1~w~mp-unarmed~Ataque desarmado~~Força',...attacks].join(','));
    const u=ui(p);
    assert.ok(u.byFocus('s:id-3'),'Lutar continua disponível como perícia');
    assert.equal(u.nodes().some(n=>n.tag==='h3'&&n.textContent==='Ataques'),true);
    assert.deepEqual(u.nodes().filter(n=>n.dataset?.foco?.startsWith('w:')).map(n=>n.dataset.foco),equipped?['w:mp-unarmed','w:id-8']:['w:mp-unarmed']);
    assert.ok(u.nodes().some(n=>/desarmado/i.test(n.textContent||'')));
    await p.ask(query('w','mp-unarmed','ct.2'));
    assert.equal(p.posts[0][1].item,'mp-unarmed');
    if(equipped){
      u.click('w:id-8');u.click('rolar');
      await p.ask({...u.writes[0][1],id:'00000002'});
      assert.equal(p.posts[1][1].item,'id-8');
    }
  }
});
