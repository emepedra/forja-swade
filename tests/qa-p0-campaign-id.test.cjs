'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createBridge}=require('../naval/fg/ponte.cjs');
const fs=require('node:fs'),vm=require('node:vm');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
async function fixture(t,mode='campaign',hold=3){
 let time=100000;
 const b=createBridge({setup:{mode},hold,now:()=>time});
 await new Promise((ok,no)=>b.server.once('error',no).listen(0,'127.0.0.1',ok));
 t.after(()=>{b.server.closeAllConnections();b.server.close()});
 const origin='http://localhost:'+b.server.address().port;
 const get=(p,o)=>fetch(origin+p,o);
 const post=(p,data={},ticket)=>get(p,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(ticket?{'X-MP-Campaign':ticket}:{})},body:JSON.stringify(data)});
 const fg=p=>new Promise((ok,no)=>require('node:http').get(origin.replace('localhost','127.0.0.1')+p,r=>{
  let body='';r.on('data',d=>body+=d);r.on('end',()=>ok({status:r.statusCode,body}));
 }).on('error',no));
 return {...b,get,post,fg,advance:n=>time+=n};
}
test('A14 ponte recusa eventos sem confirmação',async t=>{
 const b=await fixture(t),r=await b.get('/eventos');
 await r.body.cancel();assert.equal(r.status,403);
});
test('A14 ponte recusa escrita sem confirmação',async t=>{
 const b=await fixture(t);
 assert.equal((await b.post('/vinculos',{links:[]})).status,403);
 assert.equal(b.state().ready,false);
});
async function panel(bridge){
 const dom={},el=id=>dom[id]??={value:'',replaceChildren(){},append(){}};
 let ready;const initialized=new Promise(ok=>{ready=ok});
 const s={room:'a'.repeat(32),owner:true,streams:0,watch:{},calls:[]};
 const snap=v=>({val:()=>v});
 const auth={currentUser:{uid:'u'},onAuthStateChanged(fn){s.auth=fn;fn(this.currentUser)},signOut(){this.currentUser=null;return s.auth(null)}};
 const stored=new Map();
 const db={ref:path=>({
  set:async value=>stored.set(path,value),
  once:async()=>snap(stored.has(path)?stored.get(path):path.startsWith('forjaNaval/actions/')?null:path.endsWith('ownerReady')?s.owner:path==='.info/connected'?true:s.room),
  on(_,fn,err){s.watch[path]={fn,err};if(path.includes('/access/'))fn(snap({role:'manager'}))},off(){}
 })};
 const unit={open(){},close(){},refresh(){}};
 const ctx={document:{getElementById:el,createElement:()=>({append(){}})},window:{ForjaCoreMapPolicy:require('../naval/fg/map-policy.js'),PonteFichas:unit,PonteNpcs:unit,PonteCena:unit,ForjaFGMovimento:{mount:()=>()=>{}}},
 ForjaNavalSync:{connectAuth:async()=>({db,auth,sdk:{database:{ServerValue:{}}}}),isLinkUser:async u=>!!u},
 ForjaRoomAccess:{createClient:()=>({})},ForjaRecursos:{},localStorage:{getItem:()=>null},
 setInterval:fn=>{s.poll=fn;ready()},clearInterval(){},setTimeout,clearTimeout,
 EventSource:class{constructor(path){
  s.streams++;s.es=this;
  if(!bridge)queueMicrotask(()=>this.onopen?.());
  else bridge.get(path).then(r=>{s.response=r;if(r.ok)this.onopen();else this.onerror()});
 }addEventListener(){}close(){s.closed=true;s.response?.body.cancel()}},
 fetch:async (p,o)=>{s.calls.push(p);
  if(bridge)return o?.method==='POST'?bridge.post(p,JSON.parse(o.body),o.headers['X-MP-Campaign']):bridge.get(p);
  return {ok:true,json:async()=>p==='/setup'?{mode:'campaign'}:p==='/campanha/iniciar'?{attempt:'sim'}:p==='/campanha/confirmar'?{once:'sim'}:{fg:true}}}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../naval/fg/painel.js'),'utf8'),ctx);
 if(bridge)await initialized;else await tick();return {s,el,snap};
}
test('A14 nome livre e senha genérica não abrem eventos',async()=>{
 for(const value of ['Qualquer nome fictício','senha-generica']){
  const {s,el}=await panel(),input=el('nomeCampanhaFG'),go=el('conectarCampanha');
  input.value=value;input.oninput();await go.onclick();assert.equal(s.streams,0);assert.equal(go.disabled,true);
 }
});
async function challenge(b){
 const hello=await b.fg('/fg/sync?hello=1&f=pc~0~x~1~x~4142');
 const sid=hello.body.split('~')[1];assert.ok(/^[a-f0-9]{32}$/.test(sid));
 const {attempt}=await (await b.post('/campanha/iniciar')).json();assert.ok(attempt);
 const poll=()=>b.fg('/fg/sync?sid='+sid);
 const code=(await poll()).body.split('~')[1];assert.ok(/^\d{8}$/.test(code));
 const confirm=value=>b.post('/campanha/confirmar',{code:value},attempt);
 return {sid,attempt,poll,code,confirm};
}
async function paired(b){
 const c=await challenge(b),{once}=await (await c.confirm(c.code)).json();assert.ok(once);
 const path='/eventos?once='+once;
 assert.equal((await b.post('/vinculos',{links:[]},c.attempt)).status,403);
 const events=await b.get(path);assert.equal(events.status,200);
 const post=(p,data)=>b.post(p,data,c.attempt);
 assert.equal((await post('/vinculos',{links:[]})).status,200);
 assert.equal((await post('/valores',{online:true})).status,200);
 return {...c,post,path,events};
}
test('A14 sem host, extensão antiga e legado test',async t=>{
 const b=await fixture(t);
 assert.equal((await b.post('/campanha/iniciar')).status,403);
 assert.equal((await b.fg('/fg/sync?f=p~0~x~1~x~4142')).body,'mesapirata4;fim');
 assert.deepEqual(await (await b.get('/presenca')).json(),{fg:false});
 assert.deepEqual(b.state().sheets,[]);
 const legacy=await fixture(t,'test');
 assert.equal((await legacy.fg('/fg/sync?f=p~0~x~1~x~4142')).body,'mesapirata4;espera');
 assert.equal(legacy.state().sheets[0].name,'AB');
});
test('A14 código malformado, diferente, expirado e de outra sessão são recusados',async t=>{
 const b=await fixture(t);
 for(const bad of ['qualquer',null,12345678,'00000000']){
  const c=await challenge(b);
  assert.equal((await c.confirm(bad)).status,403);
  assert.equal((await c.confirm(c.code)).status,403);
 }
 const c=await challenge(b);
 for(let i=0;i<6;i++){b.advance(10000);await c.poll()}
 assert.equal((await c.confirm(c.code)).status,403);
 const d=await challenge(b);await challenge(b);
 assert.equal((await d.confirm(d.code)).status,403);
 assert.equal((await d.poll()).body,'mesapirata4;fim');
});
test('A14 confirmação única, presença sem identificador, SSE sem segredo e escrita restrita',async t=>{
 const b=await fixture(t),c=await paired(b);
 assert.deepEqual(await (await b.get('/presenca')).json(),{fg:true});
 const {value}=await c.events.body.getReader().read();
 const data=new TextDecoder().decode(value);
 assert.ok(data.includes('event: fg')&&![c.sid,c.code,c.attempt,'AB'].some(x=>data.includes(x)));
 assert.equal((await c.confirm(c.code)).status,403);
 assert.equal((await b.get(c.path)).status,403);
 assert.equal((await b.get('/diagnostico')).status,403);
 for(const path of ['/valores','/vinculos','/ordens','/fichas','/npcs','/acao','/resultado','/painel-movimento'])
  assert.equal((await b.post(path)).status,403);
 assert.equal((await b.fg('/fg/ficha?i=p&h=1&p=1&t=1&d=x')).status,403);
 assert.equal((await b.fg('/movimento/fg/poll')).status,403);
 assert.equal((await c.poll()).body,'mesapirata4;pronto');
});
for(const reason of ['off','troca','heartbeat','painel ausente','reload','logout','offline','SSE']){
 test('A14 limpa filas e recusa geração anterior após '+reason,async t=>{
  const b=await fixture(t),c=await paired(b);
  assert.equal((await c.post('/fichas',{create:['a'.repeat(32)],tags:[]})).status,200);
  if(reason==='off')await b.fg('/fg/off?sid='+c.sid);
  if(reason==='troca')await b.fg('/fg/sync?hello=1');
  if(reason==='heartbeat'){b.advance(10000);await c.post('/campanha/vivo');b.advance(5000)}
  if(reason==='painel ausente'){b.advance(10000);await c.poll();b.advance(5000)}
  if(reason==='reload')await b.get('/');
  if(reason==='logout')await c.post('/campanha/sair');
  if(reason==='offline')await c.post('/valores',{online:false});
  if(reason==='SSE'){
   await c.events.body.cancel();
   for(let i=0;i<50&&b.state().ready;i++)await new Promise(r=>setTimeout(r,5));
  }
  assert.equal((await c.post('/vinculos',{links:[]})).status,403);
  assert.equal(b.state().ready,false);
  const next=await paired(b);
  assert.equal((await c.post('/valores',{online:true})).status,403);
  assert.equal((await c.poll()).body,'mesapirata4;fim');
  assert.equal((await next.poll()).body,'mesapirata4;pronto');
 });
}
for(const reason of ['owner','room','logout','offline','erro SSE','permissão']){
 test('A14 painel abre uma vez e encerra após '+reason,async()=>{
  const {s,el,snap}=await panel(),input=el('nomeCampanhaFG'),go=el('conectarCampanha');
  input.value='12345678';input.oninput();
  await Promise.all([go.onclick(),go.onclick()]);await tick();
  assert.equal(s.streams,1);assert.ok(!s.closed);assert.equal(input.value,'');assert.ok(s.calls.includes('/vinculos'));assert.ok(s.calls.indexOf('/core-map-policy')>=0&&s.calls.indexOf('/core-map-policy')<s.calls.indexOf('/vinculos'));
  if(reason==='owner')s.watch['forjaNaval/ownerReady'].fn(snap(false));
  if(reason==='permissão')s.watch['forjaNaval/ownerReady'].err();
  if(reason==='room')s.watch['forjaNaval/campaignRoom'].fn(snap('b'.repeat(32)));
  if(reason==='offline')s.watch['.info/connected'].fn(snap(false));
  if(reason==='logout')await el('sairPonte').onclick();
  if(reason==='erro SSE')s.es.onerror();
  assert.ok(s.closed);assert.equal(s.calls.filter(p=>p==='/campanha/sair').length,1);
 });
}
test('A14 releitura do proprietário e da sala antes da confirmação',async()=>{
 for(const change of [{owner:false},{room:'b'.repeat(32)}]){
  const {s,el}=await panel(),input=el('nomeCampanhaFG');
  input.value='12345678';input.oninput();Object.assign(s,change);
  await el('conectarCampanha').onclick();assert.equal(s.streams,0);assert.ok(!s.calls.includes('/campanha/confirmar'));
 }
});
test('A14 autorização de abertura expira e uma tentativa antiga não fecha a nova',async t=>{
 const b=await fixture(t),c=await challenge(b);
 const {once}=await (await c.confirm(c.code)).json();
 b.advance(10000);
 assert.equal((await b.get('/eventos?once='+once)).status,403);
 const d=await paired(b);
 assert.equal((await b.post('/campanha/sair',{},c.attempt)).status,403);
 assert.equal((await d.poll()).body,'mesapirata4;pronto');
});
test('A14 poll pendente é interrompido no logout',async t=>{
 const b=await fixture(t,'campaign',5000),c=await paired(b);
 const started=new Promise(ok=>b.server.once('request',()=>ok()));
 const poll=b.fg('/fg/sync?sid='+c.sid+'&f=p~1~12345678~1~x~4142');
 await started;assert.equal(b.state().sheets.length,1);
 await c.post('/campanha/sair');
 assert.equal((await poll).body,'mesapirata4;espera');
 assert.deepEqual(b.state().sheets,[]);
});
test('A14 host Fengari → HTTP → painel JS → sessão → revogação', {timeout:6000},async t=>{
 const b=await fixture(t);
 const w=require('./fg-simulado.cjs').world(b.server.address().port,[['id-1','Sim',0]]);
 w.command('on');await w.turn();
 const {s,el,snap}=await panel(b);
 await w.turn();
 const input=el('nomeCampanhaFG');
 input.value=w.chat.join(' ').match(/\b\d{8}\b/)?.[0];assert.ok(input.value);
 input.oninput();await el('conectarCampanha').onclick();
 for(let i=0;i<100&&!b.state().online;i++)await new Promise(r=>setTimeout(r,5));
 assert.equal(s.response.status,200);assert.ok(b.state().ready&&b.state().online);
 assert.equal(await w.turn(),'mesapirata4;liberado');
 assert.equal(await w.turn(),'mesapirata4;pronto');
 assert.equal(b.state().sheets.length,1);
 s.watch['forjaNaval/ownerReady'].fn(snap(false));
 for(let i=0;i<100&&b.state().ready;i++)await new Promise(r=>setTimeout(r,5));
 assert.equal(b.state().ready,false);assert.deepEqual(b.state().sheets,[]);
 assert.equal(await w.turn(),'mesapirata4;fim');
});
test('A14+C35/B11: troca de sessão bloqueia R/W antigos, inclusive mesma ficha e rebind',async t=>{
 const b=await fixture(t),old=await paired(b),oldLink={id:'p0',uid:'qa-old',link:'abcdef12',from:'forja'},nextLink={...oldLink,uid:'qa-next',link:'abcdef34'};
 const row=(l,ack='')=>l.id+'~1~'+l.link+'~1~1~4142~'+'a'.repeat(32)+'~8~'+ack;
 const sync=(pair,l,ack='')=>b.fg('/fg/sync?sid='+pair.sid+'&f='+encodeURIComponent(row(l,ack)));
 const photo=pair=>b.fg('/fg/ficha?sid='+pair.sid+'&i=p0&h=8&t=1&p=1&d=A');
 const action=(id='feed0001')=>({sheet:'p0',id,kind:'w',target:'-',item:'id-8'});
 const order={id:'p0',hash:'8',lines:['S~name~string~B']};
 assert.equal((await old.post('/vinculos',{links:[oldLink]})).status,200);
 assert.equal((await photo(old)).status,200);
 assert.equal((await old.post('/acao',action())).status,200);
 assert.equal((await old.post('/ordens',order)).status,200);
 const next=await paired(b); // hello invalidates old host and SSE before any queued command was sent.
 assert.equal((await old.post('/acao',action('feed0002'))).status,403);
 assert.equal((await photo(old)).status,403);
 assert.equal((await sync(old,oldLink)).body,'mesapirata4;fim');
 assert.equal((await next.post('/vinculos',{links:[nextLink]})).status,200);
 assert.equal((await next.post('/acao',action())).status,400); // old accepted nonce cannot be replayed
 assert.equal((await next.post('/ordens',order)).status,400); // recapture required
 assert.equal((await next.post('/acao',action('feed0003'))).status,200);
 let result=await sync(next,oldLink,'feed0001-ok');assert.doesNotMatch(result.body,/(?:^|\n)[RW]~p0~/);
 result=await sync(next,nextLink,'feed0001-ok');
 assert.match(result.body,/R~p0~feed0003~/);assert.doesNotMatch(result.body,/R~p0~feed0001|W~p0~/);
 assert.equal((await photo(next)).status,200);assert.equal((await next.post('/ordens',order)).status,200);
 result=await sync(next,nextLink,'feed0003-ok');assert.match(result.body,/W~p0~8/);assert.doesNotMatch(result.body,/R~p0~feed0001/);
});
