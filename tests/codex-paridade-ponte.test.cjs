'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {Readable} = require('node:stream');
const {createBridge,readSheets} = require('../naval/fg/ponte.cjs');
const R = require('../naval/recursos.js');
const link = {id:'pj',uid:'u',link:'abcdef12',from:'forja'};
const card = {wounds:1,maxWounds:3,play:{shaken:0,fatigue:1}};
const row = (n,cur='1',base='1',ack='') => `pj~${cur}~abcdef12~${n}~${base}~41~~~${ack}`;
const action = n => ({sheet:'pj',id:String(n).padStart(8,'0'),kind:'s',target:'x',item:'luta'});
// Handler HTTP real, streams em memória. Nenhum listen, SDK ou processo FG.
async function setup(){
  const {server,state}=createBridge({hold:0,limit:0});
  server.address=()=>({port:47841});
  const handler=server.listeners('request')[0],events=[];
  async function call(url,data,extra={}){
    const fg=url.startsWith('/fg/');
    const req=Readable.from(data?[Buffer.from(JSON.stringify(data))]:[]);
    Object.assign(req,{url,method:data?'POST':'GET',headers:{
      host:(fg?'127.0.0.1':'localhost')+':47841',
      ...(data?{origin:'http://localhost:47841','content-type':'application/json'}:{}),...extra}});
    const res={writeHead(status){this.status=status},write(chunk){
      if(chunk.startsWith('event: '))events.push([chunk.split('\n')[0].slice(7),JSON.parse(chunk.split('\n')[1].slice(6))]);
    },end(body){this.body=body}};
    await handler(req,res);
    return res;
  }
  const poll=async f=>(await call('/fg/sync?f='+encodeURIComponent(f))).body;
  const connect=async()=>{
    assert.equal((await call('/eventos')).status,200);
    assert.equal((await call('/vinculos',{links:[link]})).status,200);
    assert.equal((await call('/valores',{online:true,players:{u:{total:R.totals(card),max:R.limits(card)}}})).status,200);
  };
  await connect();
  return {call,poll,events,state,connect};
}
test('B01 leitura descarta contador inválido e base inválida, conserva ausente, acento e limite de 60',()=>{
  const data=readSheets([row(0,'100'),row(1,'1','?'),row(2,'-','x').replace('~41~','~c3a9~'),...Array(64).fill(row(3))].join(','));
  assert.equal(data.length,58);
  assert.equal(data[0].name,'é');
  assert.equal(data[0].cur[0],null);
  assert.equal(data[0].base,false);
});
test('B02 painel offline responde espera, sem op nem envio da ação',async()=>{
  const {call,poll,events}=await setup();
  await call('/acao',action(1));
  await call('/valores',{online:false});
  assert.equal(await poll(row(1,'2')),'mesapirata4;espera');
  assert.ok(!events.some(([k])=>k==='op'));
});
test('B03 FG → op → transação concorrente → V, ACK errado ignorado e resposta perdida repetível',async()=>{
  const {call,poll,events}=await setup();
  const f=row(7,'2.1.-.-.1','1.1.-.-.0');
  await poll(f);
  const op=events.find(([k])=>k==='op')[1];
  assert.deepEqual(op.add,{wounds:1});
  assert.deepEqual(op.set,{shaken:1});
  await call('/resultado',{token:'outro',ok:false});
  await poll(f);
  assert.equal(events.filter(([k])=>k==='op').length,1);
  const next=R.apply({...card,wounds:2},op);
  await call('/resultado',{token:op.token,seen:op.mark.seen,total:R.totals(next),ok:true});
  const reply=await poll(f);
  assert.ok(reply.includes('V~pj~7~'+op.mark.seen+'~3.1.-.-.1.'));
  assert.equal(await poll(f),reply);
  assert.equal(R.apply(next,op),next);
});
test('B04 falha de gravação libera reentrega com a mesma marca',async()=>{
  const {call,poll,events}=await setup();
  await poll(row(3,'2'));
  await call('/resultado',{token:'abcdef12-3',ok:false});
  await poll(row(3,'2'));
  assert.deepEqual(events.filter(([k])=>k==='op').map(([,v])=>v.token),['abcdef12-3','abcdef12-3']);
});
test('B05 fila elimina duplicata pendente, ACK avança e três tentativas terminam em perdida',async()=>{
  const {call,poll,events}=await setup();
  for(const i of [1,1,2])assert.equal((await call('/acao',action(i))).status,200);
  assert.match(await poll(row(1)),/R~pj~00000001~x~s~luta/);
  for(let i=0;i<3;i++)assert.match(await poll(row(2,'1','1','00000001-ok')),/R~pj~00000002/);
  assert.doesNotMatch(await poll(row(3)),/R~pj/);
  assert.deepEqual(events.filter(([k])=>k==='acao').map(([,v])=>[v.acao,v.code]),[['00000001','ok'],['00000002','perdida']]);
});
test('B06 fila limita seis e recusa turno sem rodada e vínculo com UID repetido',async()=>{
  const {call,state}=await setup();
  for(let i=1;i<=6;i++)assert.equal((await call('/acao',action(i))).status,200);
  assert.equal((await call('/acao',action(7))).status,400);
  assert.equal((await call('/acao',{...action(8),sheet:'outra',kind:'t',target:'-',item:'pass-0'})).status,400);
  assert.equal((await call('/vinculos',{links:[link,{...link,id:'outra'}]})).status,400);
  assert.deepEqual(state().links,[link]);
});
test('B07 troca de painel limpa ação em trânsito sem fabricar ACK',async()=>{
  const {call,poll,events,connect}=await setup();
  await call('/acao',action(1));
  await connect();
  assert.doesNotMatch(await poll(row(1)),/R~pj/);
  assert.ok(!events.some(([k])=>k==='acao'));
});
test('B08 fragmentos invertidos e repetidos remontam uma ficha e W exige hash correspondente',async()=>{
  const {call,poll,events}=await setup();
  for(const p of [2,2,1])await call('/fg/ficha?i=pj&h=42&t=2&p='+p+'&d='+p);
  assert.deepEqual(events.filter(([k])=>k==='ficha'),[['ficha',{id:'pj',hash:'42',text:'12'}]]);
  await call('/ordens',{id:'pj',hash:'42',lines:['S~name~string~A']});
  const f=h=>row(1).replace('~~~','~'+'a'.repeat(32)+'~'+h+'~');
  assert.match(await poll(f(43)),/Q~pj/);
  for(let i=0;i<3;i++)assert.match(await poll(f(42)),/W~pj~42\nS~name~string~A/);
  assert.doesNotMatch(await poll(f(42)),/W~pj/);
  assert.equal(events.filter(([k])=>k==='teimosa').length,1);
});
test('B09 primeiro vínculo respeita lado escolhido e não inicializa campo ausente no FG',async()=>{
  for(const from of ['forja','fg']){
    const {call,poll,events}=await setup();
    await call('/vinculos',{links:[{...link,from}]});
    const body=await poll(row(1,'3','x'));
    const op=events.find(([k])=>k==='op');
    if(from==='fg')assert.deepEqual(op[1].set,{wounds:3});
    else {
      assert.equal(op,undefined);
      assert.match(body,/V~pj~1~3[.-]+~1[.-]+~/);
    }
  }
});
test('B10 recusa codigo de vinculo repetido em dois PJs',async()=>{
  const {call,state}=await setup();
  const other={...link,id:'pj2',uid:'v'};
  assert.equal((await call('/vinculos',{links:[link,other]})).status,400);
  assert.deepEqual(state().links,[link]);
});
test('B11 ordem W cancelada apos retirar vinculo, mesmo com hash igual',async()=>{
  const {call,poll}=await setup();
  await call('/fg/ficha?i=pj&h=8&t=1&p=1&d=A');
  assert.equal((await call('/ordens',{id:'pj',hash:'8',lines:['S~name~string~B']})).status,200);
  await call('/vinculos',{links:[]});
  const f=row(2).replace('~~~','~'+'a'.repeat(32)+'~8~');
  assert.doesNotMatch(await poll(f),/W~pj~8/);
});
test('B12 após troca de painel a ponte descarta ordens e pede foto nova',async()=>{
  const {call,poll,connect}=await setup();
  await call('/fg/ficha?i=pj&h=8&t=1&p=1&d=A');
  await call('/ordens',{id:'pj',hash:'8',lines:['S~name~string~B']});
  await connect();
  const f=row(2).replace('~~~','~'+'a'.repeat(32)+'~8~');
  assert.match(await poll(f),/Q~pj/);
  await call('/fg/ficha?i=pj&h=8&t=1&p=1&d=A');
  assert.doesNotMatch(await poll(f),/W~pj/);
});
