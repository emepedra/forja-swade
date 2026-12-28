'use strict';
const a=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright'),{createBridge}=require('../naval/fg/ponte.cjs'),{customToken}=require('./link-auth-fixture.cjs'),M=require('../naval/model.js').createModel(require('../naval/catalog.json'));
const NS='demo-forja-naval-default-rtdb',ROOM='b'.repeat(32),config={apiKey:'demo-key',authDomain:'demo-forja-naval.firebaseapp.com',projectId:'demo-forja-naval',databaseURL:'https://'+NS+'.firebaseio.com',storageBucket:'demo-forja-naval.appspot.com'};
const admin=(p,body)=>fetch('http://127.0.0.1:9000/'+p+'.json?ns='+NS,{method:'PUT',headers:{Authorization:'Bearer owner'},body:JSON.stringify(body)}).then(r=>a.equal(r.status,200));
(async()=>{
 await admin('forjaNaval',{ownerLinkUid:'bridge-owner',ownerReady:true,rooms:{[ROOM]:{ship:M.initial('escuna')}}});
 const b=createBridge({setup:{config,room:ROOM,emulator:true},vendor:path.resolve(__dirname,'../firebase-public/naval/vendor'),hold:150,profileLogin:async body=>body.senha==='senha-ficticia'?{status:200,data:{token:customToken('bridge-owner')}}:{status:401,data:{error:'invalid_credentials'}}});
 await new Promise(r=>b.server.listen(0,'127.0.0.1',r));const port=b.server.address().port,br=await chromium.launch({headless:true});try{
 for(const width of [390,1440]){
 const p=await br.newPage({viewport:{width,height:844}});const errors=[];p.on('pageerror',e=>errors.push(e.name));try{
 p.setDefaultTimeout(10000);await p.goto('http://localhost:'+port+'/');const pass=p.getByLabel('Senha do mestre',{exact:true}),go=p.getByRole('button',{name:'Entrar como mestre'});await pass.waitFor();a.equal(await p.locator('#mesa').isVisible(),false);
 await pass.fill('senha-incorreta');await go.click();await p.getByText('Senha do mestre incorreta.').waitFor();a.equal(await pass.inputValue(),'');
 await pass.fill('senha-ficticia');await go.click();await p.locator('#mesa').waitFor();a.equal(await p.evaluate(()=>PonteFG.session().auth.currentUser.uid),'bridge-owner');a.equal(await pass.inputValue(),'');
 a.equal(await p.evaluate(()=>location.hash),'');a.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);a.deepEqual(errors,[]);
 await p.getByRole('button',{name:'Sair'}).click();await pass.waitFor();a.equal(await p.locator('#mesa').isVisible(),false);console.log('PASS '+width+'px Mestre por senha, custom token emulado, erro genérico e saída');
 }finally{await p.close()}}
 }finally{await br.close();b.server.closeAllConnections();b.server.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
