const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http');
const {createSite,page,READ}=require('../naval/fg/ensaio.cjs'),html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),room='a'.repeat(32);
test('o ensaio troca a sala da campanha pela de teste e recusa um site que ele não conhece',()=>{
 const out=page(html,room);assert.ok(!out.includes(READ)&&!out.includes('campaignRoom\')')&&out.includes('let room="'+room+'"'));assert.throws(()=>page('nada',room),/Não abra/);
});
test('o ensaio serve a Forja e a configuração só para este PC',async()=>{
 const s=createSite({setup:{config:{projectId:'x'},room},vendor:os.tmpdir()});await new Promise(r=>s.listen(0,'127.0.0.1',r));const port=s.address().port;
 const get=(p,host='localhost:'+port)=>new Promise(r=>http.get({port,host:'127.0.0.1',path:p,headers:{host}},q=>{let d='';q.on('data',c=>d+=c).on('end',()=>r([q.statusCode,d]))}));
 try{assert.match((await get('/'))[1],/FORJA|Forja/);assert.match((await get('/naval/firebase-config.js'))[1],/"projectId":"x"/);assert.equal((await get('/naval/vendor/../../package.json'))[0],404);assert.equal((await get('/','fora.example'))[0],403)}finally{s.close()}
});
test('o painel abre por link, mas outro site não lê nem embute a ponte',async()=>{
 const {server}=require('../naval/fg/ponte.cjs').createBridge();await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;
 const get=(p,h)=>new Promise(r=>http.get({port,host:'127.0.0.1',path:p,headers:{host:'localhost:'+port,...h}},q=>{q.resume();r(q.statusCode)})),nav={'sec-fetch-site':'cross-site','sec-fetch-mode':'navigate','sec-fetch-dest':'document'};
 try{assert.equal(await get('/',nav),200);assert.equal(await get('/',{...nav,'sec-fetch-dest':'iframe'}),403);assert.equal(await get('/setup',nav),403);assert.equal(await get('/',{'sec-fetch-site':'cross-site','sec-fetch-mode':'cors','sec-fetch-dest':'empty'}),403)}finally{server.close()}
});
