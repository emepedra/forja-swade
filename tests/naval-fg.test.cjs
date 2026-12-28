'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {createBridge,readSheets}=require('../naval/fg/ponte.cjs'),FG=require('./fg-simulado.cjs');
const lua={skip:!FG.available&&'instale as dependências (fengari)'};
const LINK='aaaaaaaa';
// Painel e Firebase de mentira: um banco em memoria que aplica as operacoes como transacoes.
async function table(t,players,links,{hold=40}={}){
 const b=createBridge({hold,limit:600});await new Promise(r=>b.server.listen(0,'127.0.0.1',r));const port=b.server.address().port,db=structuredClone(players),ops=[];
 const post=(url,body,headers={})=>new Promise((ok,no)=>{const r=http.request({host:'127.0.0.1',port,path:url,method:'POST',agent:false,headers:{Host:'localhost:'+port,Origin:'http://localhost:'+port,'Content-Type':'application/json',...headers}},x=>{x.resume();x.on('end',()=>ok(x.statusCode))});r.on('error',no);r.end(JSON.stringify(body))});
 const m={b,port,db,ops,post,mode:'ok',push:()=>post('/valores',{online:true,players:db}),link:l=>post('/vinculos',{links:l})};
 m.panel=()=>new Promise(ok=>{m.es=http.get({host:'127.0.0.1',port,path:'/eventos',agent:false,headers:{Host:'localhost:'+port}},r=>{let buf='';r.setEncoding('utf8');r.on('error',()=>{});r.on('data',async d=>{buf+=d;let i;while((i=buf.indexOf('\n\n'))>=0){const e=buf.slice(0,i);buf=buf.slice(i+2);if(!e.startsWith('event: op'))continue;const op=JSON.parse(e.split('data: ')[1]);ops.push(op);
   if(m.mode==='mudo')continue;if(m.mode==='erro'){m.mode='ok';await post('/resultado',{token:op.token,ok:false});continue}
   const p=db[op.uid];p.wounds=Math.max(0,Math.min(p.maxWounds,op.kind==='set'?op.amount:p.wounds+op.amount));await m.push();await post('/resultado',{token:op.token,ok:true,wounds:p.wounds})}});ok()})});
 await m.panel();await m.link(links);await m.push();
 t.after(()=>{m.es.destroy();b.server.close();b.server.closeAllConnections()});return m;
}
const P=(wounds,maxWounds=3)=>({name:'x',wounds,maxWounds});
async function joined(t,fg=0,forja=fg,from='fg',max=3){const m=await table(t,{u1:P(forja,max)},[{id:'id-1',uid:'u1',link:LINK,from}]);const w=FG.world(m.port,[['id-1','Ana',fg]]);w.command('on');await w.turn();await w.turn();await w.turn();return {m,w}}
// O pedido em voo ainda leva o total antigo; a mudança segue no próximo.
const hurt=async(w,n)=>{w.set('id-1',n);await w.turn()};
const same=(m,w,n)=>a.deepEqual([w.wounds('id-1'),m.db.u1.wounds],[n,n]);

test('vínculo começa pelo lado escolhido',lua,async t=>{
 for(const [from,n] of [['fg',1],['forja',3]]){const {m,w}=await joined(t,1,3,from);same(m,w,n)}
});
test('dano e cura chegam nos dois sentidos, sem eco',lua,async t=>{
 const {m,w}=await joined(t);m.ops.length=0;
 await hurt(w,2);await w.turn();same(m,w,2);
 m.db.u1.wounds=1;await m.push();await w.turn();same(m,w,1);
 await hurt(w,0);await w.turn();same(m,w,0);for(let i=0;i<3;i++)await w.turn();
 a.deepEqual(m.ops.map(o=>o.amount),[2,-1]);
});
test('mestre fere enquanto o jogador cura: os dois valem',lua,async t=>{
 const {m,w}=await joined(t,1);
 await hurt(w,3);m.db.u1.wounds=0;await m.push();await w.turn();await w.turn();same(m,w,2);
});
test('mudança no FG com a resposta a caminho não se perde',lua,async t=>{
 const {m,w}=await joined(t);
 w.set('id-1',1);await w.turn({before:()=>w.set('id-1',2)});a.equal(w.wounds('id-1'),2);await w.turn();same(m,w,2);
});
test('resposta perdida e FG reaberto não somam duas vezes',lua,async t=>{
 const {m,w}=await joined(t);
 await hurt(w,1);await w.turn({drop:true});a.equal(m.db.u1.wounds,1);w.retry();await w.turn();await w.turn();same(m,w,1);
 await hurt(w,2);await w.turn({drop:true});const again=FG.world(m.port,[['id-1','Ana',2]],w.save());again.command('on');await again.turn();await again.turn();same(m,again,2);
});
test('sem painel nada muda; ao voltar, as duas mudanças entram',lua,async t=>{
 const {m,w}=await joined(t,1);m.es.destroy();await new Promise(r=>setTimeout(r,30));
 w.set('id-1',2);a.match(await w.turn(),/espera/);a.equal(w.wounds('id-1'),2);a.equal(m.db.u1.wounds,1);
 m.db.u1.wounds=0;await m.panel();await m.link([{id:'id-1',uid:'u1',link:LINK,from:'fg'}]);await m.push();await w.turn();await w.turn();same(m,w,1);
});
test('gravação recusada é tentada de novo e só conta uma vez',lua,async t=>{
 const {m,w}=await joined(t);m.mode='erro';w.set('id-1',1);await w.turn();await w.turn();same(m,w,1);
});
test('gravação sem resposta não é repetida enquanto o painel está aberto',lua,async t=>{
 const {m,w}=await joined(t);m.ops.length=0;m.mode='mudo';w.set('id-1',1);await w.turn();await w.turn();a.equal(m.ops.length,1);a.equal(w.wounds('id-1'),1);
});
test('incapacitado no FG não é desfeito pelo limite da Forja',lua,async t=>{
 const {m,w}=await joined(t,2);await hurt(w,4);await w.turn();await w.turn();a.deepEqual([w.wounds('id-1'),m.db.u1.wounds],[4,3]);
 await hurt(w,2);await w.turn();same(m,w,2);
});
test('ficha sem vínculo e desvinculada ficam intocadas',lua,async t=>{
 const m=await table(t,{u1:P(0),u2:P(2)},[{id:'id-1',uid:'u1',link:LINK,from:'fg'}]);const w=FG.world(m.port,[['id-1','Ana',1],['id-2','Zé',3]]);w.command('on');for(let i=0;i<3;i++)await w.turn();
 a.deepEqual([w.wounds('id-2'),m.db.u2.wounds,m.db.u1.wounds],[3,2,1]);await m.link([]);await w.turn();w.set('id-1',3);await w.turn();a.equal(m.db.u1.wounds,1);
});
test('a ponte recusa sites, outros endereços e vínculos repetidos',async t=>{
 const m=await table(t,{u1:P(0)},[]),get=(p,headers)=>new Promise(ok=>http.get({host:'127.0.0.1',port:m.port,path:p,agent:false,headers},r=>{r.resume();ok(r.statusCode)}));
 a.equal(await get('/fg/sync?f=',{Origin:'https://exemplo.invalid'}),403);a.equal(await get('/fg/sync?f=',{Host:'exemplo.invalid'}),403);a.equal(await get('/setup',{Host:'127.0.0.1:'+m.port}),403);a.equal(await get('/ponte.cjs',{Host:'localhost:'+m.port}),404);
 a.equal(await m.post('/valores',{},{Origin:'https://exemplo.invalid'}),403);
 const l={id:'id-1',uid:'u1',link:LINK,from:'fg'};a.equal(await m.link([l,{...l,id:'id-2',link:'bbbbbbbb'}]),400,'um jogador, uma ficha');a.equal(await m.link([{...l,from:'x'}]),400);
});
test('lê nomes acentuados e descarta linhas inválidas',()=>{
 a.deepEqual(readSheets('id-1~2~~0~x~'+Buffer.from('Zé').toString('hex')+',id-2~1~~0~x~5ae9,ruim,id-3~-1~~0~x~').map(s=>[s.name,s.cur,s.base]),[['Zé',2,null],['Zé',1,null]]);
});
test('extensão só usa ASCII e só altera ferimentos e o próprio registro',()=>{
 const dir=path.join(__dirname,'../naval/fg/extension'),l=fs.readFileSync(path.join(dir,'scripts/mesa_pirata_ponte.lua'),'utf8');a.doesNotMatch(l+fs.readFileSync(path.join(dir,'extension.xml'),'utf8'),/[^\x00-\x7F]/);
 a.deepEqual([...new Set([...l.matchAll(/DB\.setValue\(node, ([^,]+),/g)].map(m=>m[1]))].sort(),['"mesapirata.base"','"mesapirata.link"','"mesapirata.n"','FIELD']);
});
