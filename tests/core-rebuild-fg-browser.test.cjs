'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {createBridge}=require('../naval/fg/ponte.cjs'),FG=require('./fg-simulado.cjs'),{customToken}=require('./link-auth-fixture.cjs');
const project=process.env.MESA_CORE_TEST_PROJECT||'demo-core-proof',dbPort=Number(process.env.MESA_CORE_TEST_DB_PORT)||19400,authPort=Number(process.env.MESA_CORE_TEST_AUTH_PORT)||19499,ns=project+'-default-rtdb',room='1'.repeat(32),characterId='2'.repeat(32),uid='core-p',gm='core-m';
const roomPath='forjaNaval/rooms/'+room,docPath='forjaNaval/sheets/'+room+'/'+uid,receiptPath='forjaNaval/actions/'+room+'/'+uid+'/sheetReceipt';
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function admin(p,body){const r=await fetch('http://127.0.0.1:'+dbPort+'/'+p+'.json?ns='+ns,{method:body===undefined?'GET':'PUT',headers:{Authorization:'Bearer owner'},body:JSON.stringify(body)});a.equal(r.status,200);return r.json()}
async function until(fn,label){for(let i=0;i<120;i++){const x=await fn();if(x)return x;await pause(125)}throw Error('Sem confirmação: '+label)}
test('painel HTTP + navegador + Auth/RTDB + Lua: cria, confirma, edita a mesma ficha; ACK anterior não confirma revisão nova',{skip:process.env.MESA_CORE_PANEL_EMULATOR!=='1'&&'requer emulador demo, Chromium e SDK de teste',timeout:80000},async t=>{
 const {chromium}=require('playwright'),config={apiKey:'demo-key',authDomain:project+'.firebaseapp.com',projectId:project,databaseURL:'https://'+ns+'.firebaseio.com',storageBucket:project+'.appspot.com'};
 const vendor=process.env.MESA_CORE_VENDOR||path.resolve('firebase-public/naval/vendor'),b=createBridge({setup:{config,room,emulator:true,coreMode:true},vendor,hold:90,limit:400});
 await new Promise(r=>b.server.listen(0,'127.0.0.1',r));const port=b.server.address().port;
 const br=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{}),errors=[],logs=[];
 const panel=await br.newPage();let going=true,loop;
 t.after(async()=>{going=false;if(loop)await loop.catch(()=>{});await br.close();b.server.closeAllConnections();b.server.close()});
 panel.on('pageerror',x=>errors.push(x.message));panel.on('console',x=>{if(x.type()==='warning'||x.type()==='error')logs.push(x.text())});
 // Mesma lógica do SDK; só as portas da instância isolada mudam. Nenhum host externo permitido.
 await panel.route('**/*',async route=>{const url=new URL(route.request().url());if(!['localhost','127.0.0.1'].includes(url.hostname))return route.abort();
  if(url.pathname==='/sync.js'){let js=fs.readFileSync(require.resolve('../naval/sync.js'),'utf8').replace('127.0.0.1:9099','127.0.0.1:'+authPort).replace("'127.0.0.1',9000","'127.0.0.1',"+dbPort);return route.fulfill({contentType:'text/javascript',body:js})}
  if(url.pathname==='/celular.js'){const js=fs.readFileSync(require.resolve('../naval/fg/celular.js'),'utf8')+'\nconst realMobileMovement=mobileMovement;mobileMovement=(...args)=>{window.__legacyMovementMounted=true;return realMobileMovement(...args)};';return route.fulfill({contentType:'text/javascript',body:js})}
  return route.continue()});
 const base=require('../naval/model.js').createModel(require('../naval/catalog.json'));
 await admin('forjaNaval/access/'+gm,{role:'manager',name:'M',email:''});await admin('forjaNaval/access/'+uid,{role:'player',name:'P',email:''});await admin(docPath,null);await admin('forjaNaval/actions/'+room+'/'+uid,null);
 await admin(roomPath,{ship:base.initial('escuna'),unlocks:{movement:true},players:{[uid]:base.serializePlayer({name:'P',wealth:6,wounds:2,maxWounds:3,portrait:''})}});
 await admin('forjaNaval/actions/'+room+'/'+uid,{movement:{map:{mapImageUrl:'RAW-OLD-MAP'},tokens:[{x:1,y:2}]},moveAsk:{gx:1,gy:2}});
 const w=FG.world(port,[]);w.command('on');loop=(async()=>{while(going)await w.turn()})().catch(err=>{errors.push(err.message)});
 await panel.goto('http://localhost:'+port+'/');await panel.waitForFunction(()=>!!window.PonteFG?.session());await panel.evaluate(token=>PonteFG.session().auth.signInWithCustomToken(token).then(()=>1),customToken(gm));
 try{
 const beat=await until(()=>admin(roomPath+'/bridge'),'heartbeat do host');
 a.equal(await admin('forjaNaval/coreMapPolicy/'+room),true);a.equal(await panel.evaluate(()=>window.__legacyMovementMounted===true),false);a.equal(await admin('forjaNaval/actions/'+room+'/'+uid+'/movement'),null);a.equal(await admin('forjaNaval/actions/'+room+'/'+uid+'/moveAsk'),null);
 const {digest}=await import('../core-ui/src/services/projections.js');
 const fields={characterId,phase:'play',name:'Guarda Sintética',attrs:{Vigor:6},skills:{Lutar:4},wealthDie:6,race:'humano'};
 const auth=await fetch('http://127.0.0.1:'+authPort+'/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=demo-key',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:customToken(uid),returnSecureToken:true})});const token=(await auth.json()).idToken;a.ok(token);
 const request=async(name,advance=false)=>{const id=crypto.randomBytes(16).toString('hex'),next={...fields,name},q={id,sessionId:beat.sessionId,characterId};
 if(advance)Object.assign(next,{attrs:{Vigor:8},advances:1,progressRevision:id,advanceLog:{1:JSON.stringify({version:1,number:1,changes:[{field:'attrs',key:'Vigor',before:6,after:8}]})}});
 q.digest=await digest(next);
 const u='http://127.0.0.1:'+dbPort+'/'+docPath+'.json?ns='+ns+'&auth='+token,response=await fetch(u,{headers:{'X-Firebase-ETag':'true'}}),old=await response.json(),stamp={'.sv':'timestamp'};
 const written=await fetch(u,{method:'PUT',headers:{'Content-Type':'application/json','if-match':response.headers.get('etag')},body:JSON.stringify({...old,fields:next,meta:{active:true,at:stamp,by:uid},fg:{...old?.fg,asked:stamp,requestedCharacterId:characterId,coreRequest:q}})});a.equal(written.status,200,await written.text());return q};
 const q=await request(fields.name);const one=await until(async()=>{const v=await admin(receiptPath);return v?.id===q.id&&v},'primeiro recibo');a.equal(one.digest,q.digest);
 const [sheet]=w.ids();a.equal(w.ids().length,1);a.equal(w.get(sheet,'name'),fields.name);a.equal(w.wounds(sheet),2);
 const q2=await request('Capitã Sintética');a.notEqual(q2.id,one.id);const two=await until(async()=>{const v=await admin(receiptPath);return v?.id===q2.id&&v},'segundo recibo');a.equal(two.digest,q2.digest);a.equal(two.characterId,characterId);a.deepEqual(w.ids(),[sheet]);a.equal(w.wounds(sheet),2);a.equal(w.get(sheet,'name'),'Capitã Sintética');a.deepEqual(errors,[]);
 await admin(roomPath+'/unlocks',{partyLevel:1});const q3=await request('Capitã Sintética',true);
 const three=await until(async()=>{const v=await admin(receiptPath);return v?.id===q3.id&&v},'recibo do avanço 1');a.equal(three.digest,q3.digest);a.equal(w.get(sheet,'advances'),1);a.equal(w.wounds(sheet),2);a.deepEqual(w.ids(),[sheet]);
 const actionPath='forjaNaval/actions/'+room+'/'+uid,state=await admin(actionPath+'/state'),act=Object.values(state?.acts||{}).find(x=>x.kind==='a');a.ok(act);
 const aq={id:'1234abcd',kind:act.kind,item:act.item,target:'x',sessionId:beat.sessionId,at:{'.sv':'timestamp'}};
 const ask=body=>fetch('http://127.0.0.1:'+dbPort+'/'+actionPath+'/ask.json?ns='+ns+'&auth='+token,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 a.ok([401,403].includes((await ask({...aq,sessionId:'a'.repeat(32)})).status));const sent=await ask(aq);a.equal(sent.status,200,await sent.text());
 const done=await until(async()=>{const v=await admin(actionPath+'/state/done');return v?.id===aq.id&&v},'recibo de ação');a.equal(done.sessionId,aq.sessionId);a.equal(done.code,'ok');
 }catch(e){e.message+='; '+JSON.stringify({errors,logs:logs.slice(-5),aviso:await panel.locator('#aviso').textContent(),estado:await panel.locator('#estado').textContent(),fg:await admin(docPath+'/fg'),bridge:await admin(roomPath+'/bridge'),ids:w.ids()});throw e}
});
