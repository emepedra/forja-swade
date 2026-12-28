// Auth custom direto por fixture, Chromium e emuladores locais; UI de perfis testada separadamente.
'use strict';
const a=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const {customToken}=require('./link-auth-fixture.cjs'),M=require('../naval/model.js').createModel(require('../naval/catalog.json')),{createBridge}=require('../naval/fg/ponte.cjs');
const root=path.join(__dirname,'../firebase-public'),NS='demo-forja-naval-default-rtdb',ROOM='d'.repeat(32);
const admin=(p,body)=>fetch('http://127.0.0.1:9000/'+p+'.json?ns='+NS,{method:'PUT',headers:{Authorization:'Bearer owner'},body:JSON.stringify(body)}).then(r=>{a.equal(r.status,200)});
const listen=s=>new Promise(r=>s.listen(0,'127.0.0.1',()=>r(s.address().port)));
const config={apiKey:'demo-key',authDomain:'demo-forja-naval.firebaseapp.com',projectId:'demo-forja-naval',databaseURL:'https://'+NS+'.firebaseio.com',storageBucket:'demo-forja-naval.appspot.com'};
(async()=>{
 const site=http.createServer((q,r)=>{const u=new URL(q.url,'http://x').pathname,f=path.join(root,u==='/'?'index.html':u);if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return r.writeHead(404).end();r.writeHead(200,{'Content-Type':f.endsWith('.js')?'text/javascript':'text/html; charset=utf-8'});fs.createReadStream(f).pipe(r)});
 const port=await listen(site),bridge=createBridge({setup:{config,room:ROOM,emulator:true},vendor:path.join(root,'naval/vendor'),hold:150}),bp=await listen(bridge.server);
 const br=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{}),errors=[];
 try{
 await admin('forjaNaval',{ownerEmail:'old@test.example',ownerLinkUid:'owner-link',ownerReady:true,access:{'master-link':{name:'Mestre',email:'',role:'manager'},'player-link':{name:'Jogador',email:'',role:'player'},'wrong-link':{name:'Sem claim',email:'',role:'player'}},rooms:{[ROOM]:{ship:M.initial('escuna')}},manual:JSON.stringify({'e:sorte':'TESTE FICTICIO'})});
 const base='http://127.0.0.1:'+port+'/?firebaseEmulator=1&navio='+ROOM;
 const launch=async (url,uid,width=390,claim=true)=>{const p=await(await br.newContext({viewport:{width,height:844}})).newPage();p.setDefaultTimeout(12000);p.on('pageerror',e=>{errors.push('pageerror');console.log('Browser error:',e.name,e.message.replace(/[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]+/g,'[redacted]'))});await p.goto(url);const token=customToken(uid,claim);if(url.includes('localhost:'+bp)){await p.waitForFunction(()=>!!PonteFG.session());await p.evaluate(t=>PonteFG.session().auth.signInWithCustomToken(t).then(()=>1),token)}else{await p.waitForFunction(()=>!!ForjaAccess.getSession());await p.evaluate(t=>ForjaAccess.getSession().auth.signInWithCustomToken(t).then(()=>1),token)}return p};
 const own=await launch(base,'owner-link',1440);try{await own.waitForFunction(()=>ForjaAccess.isOwner()&&ForjaAccess.isAllowed()&&MANUAL['e:sorte']==='TESTE FICTICIO')}catch(e){console.log('owner auth state',await own.evaluate(()=>({title:document.querySelector('#pirateLoginTitle')?.textContent,status:document.querySelector('#pirateLoginStatus')?.textContent,owner:ForjaAccess.isOwner(),allowed:ForjaAccess.isAllowed(),signed:!!ForjaAccess.getSession()?.auth.currentUser,manual:!!MANUAL['e:sorte']})));throw e};console.log('owner allowed');
 const player=await launch(base,'player-link');await player.waitForFunction(()=>ForjaAccess.isAllowed()&&!ForjaAccess.isAdmin());
 const outside=await launch(base,'outside-link');await outside.getByText('Perfil sem autorização',{exact:true}).waitFor();a.equal(await outside.evaluate(()=>ForjaAccess.isAllowed()),false);
 const wrong=await launch(base,'wrong-link',390,false);await wrong.getByText('Selecione seu perfil',{exact:true}).waitFor();a.equal(await wrong.evaluate(()=>ForjaAccess.isAllowed()),false);
 // Autenticação do mestre na ponte via fixture (independente da interface de entrada).
 const panel=await launch('http://localhost:'+bp+'/','outside-link');await panel.getByText('Este link não tem autorização de mestre.').waitFor();
 await panel.evaluate(t=>PonteFG.session().auth.signInWithCustomToken(t).then(()=>1),customToken('master-link'));
 await panel.waitForFunction(()=>!document.getElementById('mesa').hidden);a.equal(await panel.locator('#linkPonte').inputValue(),'');
 const denied=await launch('http://localhost:'+bp+'/','player-link');await denied.getByText('Este link não tem autorização de mestre.').waitFor();a.equal(await denied.locator('#mesa').isVisible(),false);
 await admin('forjaNaval/access/player-link',null);await player.getByText('Perfil sem autorização',{exact:true}).waitFor();a.equal(await player.evaluate(()=>ForjaAccess.isAllowed()),false);
 a.deepEqual(errors,[]);console.log('PASS: proprietário, jogador, outsider, claim ausente, mestre via ponte e revogação, mediante fixture custom');
 }finally{await br.close();bridge.server.closeAllConnections();bridge.server.close();site.closeAllConnections();site.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
