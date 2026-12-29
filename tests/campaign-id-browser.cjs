'use strict';
// Emulators demo only. No production credentials/config or real campaigns are accepted.
const a=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright'),{createBridge}=require('../naval/fg/ponte.cjs'),{customToken}=require('./link-auth-fixture.cjs'),M=require('../naval/model.js').createModel(require('../naval/catalog.json'));
const NS='demo-forja-naval-default-rtdb',ROOM='b'.repeat(32),OTHER='d'.repeat(32),config={apiKey:'demo-key',authDomain:'demo-forja-naval.firebaseapp.com',projectId:'demo-forja-naval',databaseURL:'https://'+NS+'.firebaseio.com',storageBucket:'demo-forja-naval.appspot.com'};
const admin=(p,body)=>fetch('http://127.0.0.1:9000/'+p+'.json?ns='+NS,{method:'PUT',headers:{Authorization:'Bearer owner'},body:JSON.stringify(body)}).then(r=>a.equal(r.status,200));
const seed=()=>admin('forjaNaval',{ownerLinkUid:'bridge-owner',ownerReady:true,campaignRoom:ROOM,rooms:{[ROOM]:{ship:M.initial('escuna')},[OTHER]:{ship:M.initial('escuna')}}});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const b=createBridge({setup:{mode:'campaign',config,emulator:true},vendor:path.resolve(__dirname,'../firebase-public/naval/vendor'),hold:150,profileLogin:async body=>body.senha==='senha-ficticia'?{status:200,data:{token:customToken('bridge-owner')}}:{status:401,data:{error:'invalid_credentials'}}});
 await new Promise(r=>b.server.listen(0,'127.0.0.1',r));const port=b.server.address().port,br=await chromium.launch({headless:true});
 const fg=p=>new Promise((resolve,reject)=>require('node:http').get('http://127.0.0.1:'+port+p,r=>{let text='';r.on('data',c=>text+=c);r.on('end',()=>{a.equal(r.statusCode,200);resolve(text)})}).on('error',reject));
 async function begin(page){
  await page.goto('http://localhost:'+port+'/');const pass=page.getByLabel('Senha do mestre',{exact:true}),login=page.getByRole('button',{name:'Entrar como mestre'});
  await pass.waitFor();await pass.fill('senha-ficticia');await login.click();await page.locator('#confirmarCampanha').waitFor();
  a.equal(await page.locator('#mesa').isVisible(),false);
  const hello=await fg('/fg/sync?hello=1');const sid=hello.split('~')[1];a.match(sid,/^[a-f0-9]{32}$/);
  const input=page.locator('#nomeCampanhaFG'),button=page.locator('#conectarCampanha');
  await input.fill('nome');a.equal(await button.isDisabled(),true);await input.fill('');
  await page.getByText('Digite o código do chat do host em até 60 segundos.').waitFor();
  const code=(await fg('/fg/sync?sid='+sid)).split('~')[1];a.match(code,/^\d{8}$/);
  a.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  a.equal(b.state().ready,false);
  return {sid,input,button,code};
 }
 try{for(const width of [390,1440]){
  await seed();const errors=[];const newPage=async()=>{const p=await br.newPage({viewport:{width,height:844}});p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.name));return p};let page=await newPage();try{
   const f=await begin(page);await f.input.fill(width===390?(f.code==='00000000'?'99999999':'00000000'):f.code);await f.button.click();
   if(width===390){
    await page.getByText(/Sessão encerrada/).waitFor();a.equal(await page.locator('#mesa').isVisible(),false);a.equal(await fg('/fg/sync?sid='+f.sid),'mesapirata4;fim');
    // Repeat with fresh session (never print or retain challenge code).
    await page.close();page=await newPage();
    const g=await begin(page);await g.input.fill(g.code);await g.button.click();await page.locator('#mesa').waitFor();
    await fg('/fg/sync?sid='+g.sid+'&aguarda=1');await fg('/fg/sync?sid='+g.sid);
    a.equal(b.state().ready,true);await admin('forjaNaval/ownerReady',false);
    await page.getByText(/Sessão encerrada/).waitFor();a.equal(await page.locator('#mesa').isVisible(),false);a.equal(await fg('/fg/sync?sid='+g.sid),'mesapirata4;fim');
   }else{
    await page.locator('#mesa').waitFor();await fg('/fg/sync?sid='+f.sid+'&aguarda=1');await fg('/fg/sync?sid='+f.sid);
    a.equal(b.state().ready,true);await admin('forjaNaval/campaignRoom',OTHER);
    await page.getByText(/Sessão encerrada/).waitFor();a.equal(await page.locator('#mesa').isVisible(),false);a.equal(await fg('/fg/sync?sid='+f.sid),'mesapirata4;fim');
   }
   a.deepEqual(errors,[]);console.log('PASS '+width+' px: login demo, nome livre recusado, challenge host e '+(width===390?'código errado + revogação':'troca de sala')+'; nenhum segredo ou produção.');
  }finally{await page.close()}
 }}finally{await br.close();b.server.closeAllConnections();b.server.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
