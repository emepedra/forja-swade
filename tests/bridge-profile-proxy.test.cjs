'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),http=require('node:http'),{createBridge}=require('../naval/fg/ponte.cjs');
test('ponte só encaminha login mestre no localhost, limita corpo e filtra resposta',async t=>{
 const called=[];const b=createBridge({setup:{emulator:true},profileLogin:async body=>{called.push({...body});return body.senha==='1234'?{status:200,data:{token:'aaa.bbb.ccc',extra:'não retornar'}}:{status:401,data:{error:'invalid_credentials',extra:body.senha}}}});
 await new Promise(r=>b.server.listen(0,'127.0.0.1',r));const port=b.server.address().port;
 t.after(()=>{b.server.closeAllConnections();b.server.close()});
 async function post(body,{origin='http://localhost:'+port,path='/api/mesa-pirata/acesso',host='localhost:'+port,method='POST'}={}){return new Promise((ok,no)=>{
  const req=http.request({host:'127.0.0.1',port,path,method,headers:{Host:host,Origin:origin,'Content-Type':'application/json'}},res=>{let x='';res.on('data',c=>x+=c);res.on('end',()=>ok({status:res.statusCode,headers:res.headers,body:JSON.parse(x)}))});req.on('error',no);req.end(JSON.stringify(body));
 })}
 const login={acao:'login',perfil:'mestre',senha:'1234'},ok=await post(login);
 a.equal(ok.status,200);a.deepEqual(ok.body,{token:'aaa.bbb.ccc'});a.equal(ok.headers['cache-control'],'no-store');
 const deny=await post({...login,senha:'8765'});a.equal(deny.status,401);a.deepEqual(deny.body,{error:'invalid_credentials'});a.equal(called.length,2);
 for(const x of [{...login,senha:'123'},{...login,senha:'abc1'},{...login,senha:'12345'},{...login,perfil:'outro'},{...login,acao:'criar'},{...login,extra:1},{...login,senha:'x'.repeat(1025)}]){const r=await post(x);a.ok([400,413].includes(r.status))}
 for(const o of [{origin:'https://example.test'},{host:'evil.test'},{path:'/api/mesa-pirata/acesso?x=1'}])a.equal((await post(login,o)).status,403);
 a.equal(called.length,2);
});
