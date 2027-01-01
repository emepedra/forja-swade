'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),{Readable}=require('node:stream');
const {createBridge}=require('../naval/fg/ponte.cjs'),R=require('../naval/recursos.js');
const L={id:'pj',uid:'u1',link:'abcdef12',from:'forja'},L2={id:'pj2',uid:'u2',link:'abcdef34',from:'forja'},N={...L,uid:'u3',link:'abcdef56'};
const player={wounds:1,maxWounds:3};
const row=(l=L,ack='',n=1,hash='8')=>`${l.id}~1~${l.link}~${n}~1~41~${'a'.repeat(32)}~${hash}~${ack}`;
const action=(id='00000001',sheet=L.id)=>({sheet,id,kind:'w',target:'-',item:'id-8'});
const order=(id=L.id)=>({id,hash:'8',lines:['S~name~string~B']});
async function setup(opts={}){
 const {server}=createBridge({hold:0,limit:0,...opts});server.address=()=>({port:47841});const events=[],handler=server.listeners('request')[0];
 // Same real HTTP handler harness as Codex CP-01 B11/C35: no listen, FG process, or Firebase.
 async function call(url,data){const fg=url.startsWith('/fg/'),req=Readable.from(data?[Buffer.from(JSON.stringify(data))]:[]);Object.assign(req,{url,method:data?'POST':'GET',headers:{host:(fg?'127.0.0.1':'localhost')+':47841',...(data?{origin:'http://localhost:47841','content-type':'application/json'}:{})}});const res={writeHead(status){this.status=status},write(c){if(c.startsWith('event: '))events.push([c.split('\n')[0].slice(7),JSON.parse(c.split('\n')[1].slice(6))])},end(body){this.body=body}};await handler(req,res);return res}
 const poll=async(...rows)=>(await call('/fg/sync?f='+encodeURIComponent(rows.join(',')))).body;
 const photo=async(id=L.id)=>call('/fg/ficha?i='+id+'&h=8&t=1&p=1&d=A');
 const links=async(...links)=>a.equal((await call('/vinculos',{links})).status,200);
 const connect=async()=>{await call('/eventos');if(opts.coreMode)await call('/core-map-policy',{blocked:true,room:'a'.repeat(32)});await links(L,L2);await call('/valores',{online:true,players:{}})};
 await connect();return {call,poll,photo,links,events,connect};
}
const emitted=(body,kind,id=L.id)=>body.split('\n').some(x=>x.startsWith(kind+'~'+id+'~'));
test('ordens atrasadas da foto anterior não substituem nem cancelam a fila atual',async()=>{
 const m=await setup();
 const send=(hash,lines)=>m.call('/ordens',{id:L.id,hash,lines}).then(r=>r.status);
 const lines=['S~name~string~A'];
 for(const payload of [lines,[]]){
  a.equal(await send('8',payload),400,'sem foto');
  await m.photo('pj3');
  a.equal((await m.call('/ordens',{id:'pj3',hash:'8',lines:payload})).status,400,'sem vínculo');
 }
 await m.call('/fg/ficha?i=pj&h=7&t=1&p=1&d=old');
 for(const hash of ['5','6','10'])await m.call('/fg/ficha?i=pj&h='+hash+'&t=1&p=1&d=next');
 await m.photo();
 a.equal((await m.call('/ordens',order())).status,200);
 for(const payload of [[],lines]){
  a.equal(await send('9',payload),400,'hash desconhecido');
  a.equal(await send('7',payload),200,'foto superada');
  a.match(await m.poll(row()),/W~pj~8\nS~name~string~B/);
 }
 a.equal(await send('8',[]),200);
 a.equal(emitted(await m.poll(row()),'W'),false);
});
const acks=(events,id=L.id)=>events.filter(([k,v])=>k==='acao'&&v.id===id).map(([,v])=>[v.acao,v.code]);
test('C35 RED: unlink before poll cancels R, B11 cancels W and refuses new writes',async()=>{
 const m=await setup();await m.photo();a.equal((await m.call('/ordens',order())).status,200);a.equal((await m.call('/acao',action())).status,200);await m.links(L2);
 const next=await m.poll(row(),row(L2));a.equal(emitted(next,'R'),false);a.equal(emitted(next,'W'),false);a.deepEqual(acks(m.events),[]);a.equal((await m.call('/acao',action('00000002'))).status,400);a.equal((await m.call('/ordens',order())).status,400);
});
test('B11: rebind before poll does not inherit W/R; FG must echo new key, old ACK not forwarded',async()=>{
 const m=await setup();await m.photo();await m.call('/ordens',order());await m.call('/acao',action());await m.links(N,L2);
 let b=await m.poll(row(),row(L2));a.equal(emitted(b,'R'),false);a.equal(emitted(b,'W'),false);a.ok(b.includes('L~pj~'+N.link));
 await m.call('/acao',action('00000002'));b=await m.poll(row(L,'00000001-ok'));a.equal(emitted(b,'R'),false);a.deepEqual(acks(m.events),[]);
 b=await m.poll(row(N,'00000001-ok'));a.equal(emitted(b,'R'),true);a.deepEqual(acks(m.events),[]);await m.poll(row(N,'00000002-ok'));a.deepEqual(acks(m.events),[['00000002','ok']]);
});
test('C35 after delivery: unlink suppresses late ACK; old operation ID cannot be reaccepted for new owner',async()=>{
 const m=await setup();await m.call('/acao',action());a.equal(emitted(await m.poll(row()),'R'),true);await m.links(L2);await m.links(N,L2);
 a.equal((await m.call('/acao',action())).status,400);a.equal((await m.call('/acao',action('00000002'))).status,200);await m.poll(row(N,'00000001-ok'));a.deepEqual(acks(m.events),[]);await m.poll(row(N,'00000002-ok'));a.deepEqual(acks(m.events),[['00000002','ok']]);
});
test('list reorder and removal of unrelated link preserve queued legitimate R/W and FIFO',async()=>{
 const m=await setup();await m.photo();await m.call('/ordens',order());await m.call('/acao',action());await m.call('/acao',action('00000002'));await m.links(L2,L);await m.links(L);
 let b=await m.poll(row());a.equal(emitted(b,'R'),true);a.equal(emitted(b,'W'),true);a.match(b,/R~pj~00000001/);await m.poll(row(L,'00000001-ok'));await m.poll(row(L,'00000002-ok'));a.deepEqual(acks(m.events),[['00000001','ok'],['00000002','ok']]);
});
test('unsent or stale ACK cannot consume head; expiry and retries resolve only the current link',async()=>{
 const m=await setup({patience:35});await m.call('/acao',action());let b=await m.poll(row(L,'00000001-ok'));a.equal(emitted(b,'R'),false);a.deepEqual(acks(m.events),[['00000001','perdida']]);
 await m.call('/acao',action('00000002'));a.equal(emitted(await m.poll(row()),'R'),true);await new Promise(r=>setTimeout(r,55));b=await m.poll(row(L,'00000002-ok'));a.equal(emitted(b,'R'),false);a.deepEqual(acks(m.events),[['00000001','perdida'],['00000002','perdida']]);
 await m.call('/acao',action('00000003'));await m.poll(row());await m.poll(row(L,'00000003-ok'));a.deepEqual(acks(m.events),[['00000001','perdida'],['00000002','perdida'],['00000003','ok']]);
});
test('same hash W cannot leak across rebind; fresh photo and new binding permit a new edit',async()=>{
 const m=await setup();await m.photo();await m.call('/ordens',order());a.equal(emitted(await m.poll(row()),'W'),true);await m.links(N,L2);a.equal(emitted(await m.poll(row(N)),'W'),false);
 await m.photo();a.equal((await m.call('/ordens',order())).status,200);a.equal(emitted(await m.poll(row(N)),'W'),true);
});
test('reusing retired key or sharing a key between UIDs cannot identify new owner',async()=>{
 const m=await setup();await m.links(L2);a.equal((await m.call('/vinculos',{links:[{...L,uid:N.uid},L2]})).status,400);a.equal((await m.call('/vinculos',{links:[L2,{...N,link:L2.link}]})).status,400);
});
test('queued edit expiry triggers fresh snapshot, never old W',async()=>{
 const m=await setup({patience:35});await m.photo();await m.call('/ordens',order());await new Promise(r=>setTimeout(r,55));const b=await m.poll(row());a.equal(emitted(b,'W'),false);a.match(b,/Q~pj/);await m.photo();a.equal((await m.call('/ordens',order())).status,200);a.equal(emitted(await m.poll(row()),'W'),true);
});
test('photo received during unlink cannot authorize an edit immediately after rebinding',async()=>{
 const m=await setup();await m.links(L2);await m.photo();await m.links(N,L2);a.equal((await m.call('/ordens',order())).status,400);a.match(await m.poll(row(N)),/Q~pj/);await m.photo();a.equal((await m.call('/ordens',order())).status,200);a.equal(emitted(await m.poll(row(N)),'W'),true);
});
test('W with three failed deliveries is not rearmed by elapsed time without a change',async()=>{
 const m=await setup({patience:35});await m.photo();await m.call('/ordens',order());for(let i=0;i<3;i++)a.equal(emitted(await m.poll(row()),'W'),true);await new Promise(r=>setTimeout(r,55));const b=await m.poll(row());a.equal(emitted(b,'W'),false);a.doesNotMatch(b,/Q~pj/);a.equal(m.events.filter(([k])=>k==='teimosa').length,1);
});

test('Core rejeita a resposta do vínculo anterior mesmo quando o novo dono tem o mesmo hash',async()=>{
 const m=await setup({coreMode:true});
 const grant=()=>m.events.filter(([type])=>type==='ficha').at(-1)[1].grant;
 await m.photo();const old=grant();
 await m.links(N);await m.photo();
 for(const lines of [[],order().lines]){
  a.equal((await m.call('/ordens',{...order(),grant:old,lines})).status,400);
  a.equal((await m.call('/ordens',{...order(),grant:grant(),lines})).status,200);
 }
});
