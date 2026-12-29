'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {createBridge,load}=require('../naval/fg/ponte.cjs');
const ui=require('../naval/fg-movimento-ui.js'),FG=require('./fg-simulado.cjs');
const read=name=>fs.readFileSync(require.resolve('../naval/fg/'+name),'utf8');
test('modos exclusivos, configuração e sala fictícias em memória',t=>{
 t.mock.method(fs,'readFileSync',file=>file==='sala'?'a'.repeat(32):'window.X={"config":{"projectId":"demo"}};');
 a.throws(()=>load([]));a.throws(()=>load(['--campanha','--sala=']));a.throws(()=>load(['--campanha','--sala=sala']));
 const live=load(['--campanha']).setup;
 a.equal(live.mode,'campaign');a.equal('room' in live,false);
 a.equal(load(['--sala=sala']).setup.room,'a'.repeat(32));
});
async function bridge(t,options={}){
 const b=createBridge({...options,hold:5,setup:{mode:'campaign',emulator:true}});
 await new Promise((ok,no)=>b.server.once('error',no).listen(0,'127.0.0.1',ok));
 t.after(()=>{b.server.closeAllConnections();b.server.close()});
 const origin='http://localhost:'+b.server.address().port;
 const get=p=>fetch(origin+p);
 const fg=p=>new Promise((ok,no)=>require('node:http').get(origin.replace('localhost','127.0.0.1')+p,r=>{
  let body='';r.on('data',d=>body+=d);r.on('end',()=>r.statusCode===200?ok(body):no(Error('FG HTTP '+r.statusCode)));
 }).on('error',no));
 let attempt='';
 const post=(p,q,id='',site=origin)=>fetch(origin+p,{method:'POST',headers:{Origin:site,'Content-Type':'application/json','X-MP-Painel':id,'X-MP-Campaign':attempt},body:JSON.stringify(q)});
 a.deepEqual(await get('/presenca').then(r=>r.json()),{fg:false});
 const sid=(await fg('/fg/sync?hello=1')).split('~')[1];
 attempt=(await (await post('/campanha/iniciar',{})).json()).attempt;
 const code=(await fg('/fg/sync?sid='+sid)).split('~')[1];
 const {once}=await (await post('/campanha/confirmar',{code})).json();
 const stream=await get('/eventos?once='+once),reader=stream.body.pipeThrough(new TextDecoderStream()).getReader();
 t.after(()=>reader.cancel().catch(()=>{}));
 let buffer='';
 async function next(){
  for(;;){
   const hit=buffer.match(/event: movimento\ndata: (.*)\n\n/);
   if(hit){buffer=buffer.slice(hit.index+hit[0].length);return JSON.parse(hit[1])}
   const {value,done}=await reader.read();a.ok(!done);buffer+=value;
  }
 }
 return {origin,fg:p=>fg(p+'&sid='+sid),get,post,next};
}
test('mapa só sai com painel ativo e consentimento por mapa, inclusive no envio manual', {timeout:5000},async t=>{
 const {fg,post,next,origin}=await bridge(t);
 await post('/vinculos',{links:[]});await post('/valores',{online:true,players:{}});
 await fg('/fg/sync?f=pj~0~x~1~x~4142');
 const map='image.id-00001.image',other='image.id-00002.image';
 const poll=async(m=map)=>{await fg('/movimento/fg/poll?s=M~'+m+'~600~600~50');return next()};
 const first=await poll();
 a.equal(first.maps[0].mapImageUrl,undefined);
 const path=origin+'/movimento/mapa-imagem?map=';
 const headers={Origin:origin,'X-MP-Painel':first.panelId,'Content-Type':'image/jpeg'};
 const get=(extra={})=>fetch(path+map,{headers:{...headers,...extra}});
 const upload=(body,m=map,extra={})=>fetch(path+m,{method:'POST',headers:{...headers,...extra},body});
 const bytes=Buffer.from('ffd8ff0102','hex');
 a.equal((await get()).status,403);
 a.equal((await upload(bytes,other)).status,404);
 a.equal((await upload(bytes,map,{'X-MP-Painel':'x'})).status,403);
 a.equal((await upload(bytes,map,{Origin:'https://fora.invalid'})).status,403);
 a.equal((await upload('invalido')).status,422);
 a.equal((await upload(Buffer.alloc(700001))).status,413);
 a.equal((await upload(bytes)).status,200);
 a.equal((await next()).maps[0].mapImageUrl,'data:image/jpeg;base64,'+bytes.toString('base64'));
 const response=await get();
 a.deepEqual(Buffer.from(await response.arrayBuffer()),bytes);
 a.equal((await get({'If-None-Match':response.headers.get('etag')})).status,304);
 a.equal((await upload(null,map+'&action=off')).status,200);
 a.equal((await next()).maps[0].mapImageUrl,undefined);
 a.equal((await get()).status,403);
 await upload(bytes);await next();
 a.equal((await poll(other)).maps[0].mapImageUrl,undefined);
 a.equal((await poll()).maps[0].mapImageUrl,undefined);
});
test('painel e FG na mesma porta, movimento único, ACK correlacionado e origem', {timeout:5000},async t=>{
 const {fg,get,post,next}=await bridge(t);
 const presence=()=>get('/presenca').then(r=>r.json());
 a.equal((await get('/fg-movimento-ui.js')).status,200);
 a.equal((await post('/painel-movimento',{})).status,403);
 a.equal((await get('/movimento/status')).status,403);
 await post('/vinculos',{links:[]});await post('/valores',{online:true,players:{}});
 await fg('/fg/sync?f=pj~0~x~1~x~4142');a.deepEqual(await presence(),{fg:true});
 const poll=(ack='',x=225)=>fg('/movimento/fg/poll?s=M~m~600~600~50,C~a~41~1~m~1~'+x+'~225~1,C~b~42~0~m~2~375~225~1&a='+ack);
 await poll();const s=await next(),id=s.panelId;
 const q=ui.request(s,'a','m','b',{x:275,y:225}),send=(key,site)=>post('/painel-movimento',q,key,site);
 a.equal((await send('outra')).status,403);a.equal((await send(id,'https://fora.invalid')).status,403);
 const r=await send(id);a.equal(r.status,202);const cmd=(await r.json()).id;
 a.equal((await send(id)).status,409);
 a.equal(await poll(),'MPM1;move~'+cmd+'~a~m~1~225~225~275~225~b');a.equal((await next()).pending,cmd);
 a.equal(await poll('A~0000000000000000~ok~225~225~275~225~3~2'),'MPM1;');a.equal((await next()).pending,cmd);
 await poll('A~'+cmd+'~ok~225~225~275~225~3~2',275);
 const done=await next();a.equal(done.last.id,cmd);a.match(ui.receipt(done.last),/3 para 2/);
 a.equal((await send(id)).status,400);
 a.equal(ui.request(done,'a','m','b').op,'measure');
 a.throws(()=>ui.request(done,'a','m','oculto'));a.equal(ui.request(done,'b','m','a').op,'measure');a.throws(()=>ui.request(done,'oculto','m','a')); 
 a.throws(()=>ui.request(done,'a','m','b',{x:600,y:0}));
 a.throws(()=>ui.request(done,'a','m','b',{x:NaN,y:0}));
 const place={...done,tokens:[{ct:'c',pc:true,asset:true}]};
 a.equal(ui.request(place,'c','m','',{x:0,y:0}).op,'place');
 const nextMove=ui.request(done,'a','m','b',{x:325,y:225});
 a.equal((await post('/painel-movimento',nextMove,id)).status,202);
 a.equal(await poll('',300),'MPM1;');a.equal((await next()).last.code,'cancelled');
 await post('/valores',{online:false,players:{}});a.equal((await send(id)).status,403);
});
function npcLines(){
 const w={},lines=[],scenes={['c'.repeat(32)]:{name:'Teste',npcs:{}}};
 for(const [i,faction] of ['friend','friend','foe',undefined].entries())
  scenes['c'.repeat(32)].npcs[String(i).repeat(32)]={go:100,name:'Teste '+i,faction,wild:!!(i%2),count:1,skills:'Lutar d8',attrs:{agility:6,smarts:6,spirit:6,strength:6,vigor:6}};
 vm.runInNewContext(read('npcs.js'),{window:w,ForjaMestreRegras:require('../naval/mestre-regras.js'),ForjaFichaFG:require('../personagem/ficha-fg.js')});
 w.PonteNpcs.open({db:{ref:()=>({on:(_,f)=>f({val:()=>scenes})})},online:()=>false,post:async(_,body)=>lines.push(...body.lines)});
 return lines;
}
test('fila de aliados e inimigos, Extra e Wild Card, legado sem facção',()=>{
 const lines=npcLines();a.equal(lines.length,4);
 lines.forEach((l,i)=>{a.equal(l.includes('faction:string:friend'),i<2);a.ok(l.includes('wildcard:number:'+i%2));a.match(l,/d8/)});
});
test('Lua cria quatro NPCs no encontro sem duplicar e confirma todos',{skip:!FG.available&&'fengari ausente'},()=>{
 const w=FG.world(0,[['id-1','Teste',0]]),lines=npcLines(),wire=JSON.stringify('\n'+lines.join('\n'));
 a.equal(w.eval('MesaPirataNpc.receive('+wire+')'),4);
 a.equal(w.eval('MesaPirataNpc.done()'),lines.map(l=>l.split('~')[1]).join(','));
 a.equal(w.eval('MesaPirataNpc.receive('+wire+')'),0);
 for(let i=0;i<4;i++){
  const n='id-0000'+(i+1);
  a.equal(w.eval("DB.getValue('combat.id-00001.actorlist."+n+".faction')"),i<2?'friend':'foe');
  a.equal(w.eval("DB.getValue('npc."+n+".wildcard')"),i%2);
 }
});
