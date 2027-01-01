'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {project,packageAsk}=require('../naval/fg/navios-sync-core.js');
const sid='1'.repeat(32),uid='mp-link-'+'a'.repeat(32),other='mp-link-'+'b'.repeat(32),unknown='mp-link-'+'c'.repeat(32);
const binding={uid,sheet:'id-001',link:'ab12cd34',characterId:'2'.repeat(32),name:'Teste'};
const bind2={uid:other,sheet:'id-002',link:'ab12cd35',characterId:'3'.repeat(32),name:'Outra'};
const snap={sessionId:sid,revision:2,ships:[{id:'one',name:'Navio Um',roles:[{id:'captain',occupant:{kind:'npc',id:'npc.id-654'}}]},{id:'two',name:'Navio Dois',roles:[{id:'chief',occupant:{kind:'player',id:'charsheet.id-002'}}]}],memberships:[{id:'charsheet.id-001',shipId:'one'},{id:'charsheet.id-002',shipId:'two'}],requests:[{id:'6'.repeat(32),member:'charsheet.id-001',shipId:'two',fromShipId:'one',status:'pending'},{id:'7'.repeat(32),member:'charsheet.id-002',shipId:'one',fromShipId:'two',status:'pending'}]};
test('projeção privada: só próprio navio com postos, sem nomes de outros navios, nenhum caminho FG ou pedido de outro PJ',()=>{
 const out=project(snap,[binding,bind2],123);a.equal(out.players[uid].shipId,'one');a.equal(out.players[uid].ships[0].roles[0].occupant.kind,'npc');a.equal(out.players[uid].ships.length,1);a.doesNotMatch(JSON.stringify(out.players[uid]),/Navio Dois|"two"/);a.equal(out.players[uid].requests.length,0);a.equal(out.master.requests.length,2);a.equal(out.master.requests[0].profileId,uid);a.equal(out.players[uid].sessionId,sid);a.equal(out.players[unknown],undefined);a.doesNotMatch(JSON.stringify(out),/charsheet\.|npc\.id-/);
});
test('intenção só pacote exato da própria ficha; mestre só decide, sessão/revisão antigas recusadas',()=>{
 const q={id:'5'.repeat(32),sessionId:sid,kind:'selectRole',shipId:'one',roleId:'captain',revision:2,at:100};
 const p=packageAsk(q,uid,{sessionId:sid,revision:2,now:100,bindings:[binding,bind2]});a.equal(p.uid,uid);a.equal(p.sheet,binding.sheet);a.equal(p.link,binding.link);a.equal(p.characterId,binding.characterId);
 for(const bad of [{...q,uid:other},{...q,sessionId:'f'.repeat(32)},{...q,revision:1},{...q,at:-50000}])a.equal(packageAsk(bad,uid,{sessionId:sid,revision:2,now:100,bindings:[binding,bind2]}),null);
 a.equal(packageAsk(q,unknown,{sessionId:sid,revision:2,now:100,bindings:[binding]}),null);
 const master={id:q.id,sessionId:sid,kind:'decideShipRequest',requestId:'6'.repeat(32),approve:true,revision:2,at:100};a.equal(packageAsk(master,uid,{sessionId:sid,revision:2,now:100,bindings:[binding]}),null);a.equal(packageAsk(master,null,{sessionId:sid,revision:2,now:100,bindings:[binding]}).approve,true);
});
const enabled=process.env.MESA_CORE_DRAFT_EMULATOR==='1';
test('Auth/RTDB naval: somente projeção mestre, pedido de PJ próprio/campanha/revisão e ACK compatível',{skip:!enabled},async()=>{
 const projectId='demo-core-draft',ns=projectId+'-default-rtdb',room='9'.repeat(32),m='naval-master',reqId='a'.repeat(32),stamp={'.sv':'timestamp'};
 const tok=async uid=>{const n=Math.floor(Date.now()/1000),b=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
 const t=b({alg:'none',typ:'JWT'})+'.'+b({iss:'demo@'+projectId+'.iam.gserviceaccount.com',sub:'demo@'+projectId+'.iam.gserviceaccount.com',aud:'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',uid,claims:{mesaPirataLink:true},iat:n,exp:n+3600})+'.fixture';const r=await fetch('http://127.0.0.1:19599/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=demo-key',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:t,returnSecureToken:true})});return(await r.json()).idToken};
 const db=(path,{auth,body,method='GET',admin=false}={})=>fetch('http://127.0.0.1:19500/forjaNaval/'+path+'.json?ns='+ns+(auth?'&auth='+auth:''),{method,headers:{'Content-Type':'application/json',...(admin?{Authorization:'Bearer owner'}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const [pt,qt,mt]=await Promise.all([tok(uid),tok(other),tok(m)]),seed=(p,body)=>db(p,{method:'PUT',body,admin:true}),put=(p,body,auth)=>db(p,{method:'PUT',body,auth}),deny=async res=>{const r=await res;a.ok([401,403].includes(r.status),'Esperava negar: '+r.status+' '+await r.text())};
 await seed('ownerLinkUid',m);await seed('campaignRoom',room);await seed('access/'+uid,{role:'player'});await seed('access/'+other,{role:'player'});
 await seed('rooms/'+room,{ship:{name:'Teste'},bridge:{sessionId:sid,at:Date.now()}});
 const path='coreNaval/'+room+'/',projected=project(snap,[binding,bind2],stamp);await deny(put(path+'master',projected.master,pt));
 const ok=await db(path.slice(0,-1),{method:'PATCH',body:projected,auth:mt});a.equal(ok.status,200,await ok.text());
 await deny(db(path+'master',{auth:pt}));await deny(db(path+'players/'+other,{auth:pt}));await deny(db(path+'players',{auth:pt}));a.equal((await db(path+'players/'+uid,{auth:pt})).status,200);
 await deny(put(path+'players/'+uid,projected.players[uid],pt));
 const ask={id:reqId,kind:'requestShip',shipId:'two',sessionId:sid,revision:2,at:stamp};
 await deny(put(path+'asks/'+uid,ask,qt));await deny(put(path+'asks/'+uid,ask,mt));await deny(put(path+'asks/'+uid,{...ask,revision:1},pt));await deny(put(path+'asks/'+uid,{...ask,sessionId:'f'.repeat(32)},pt));await deny(put(path+'asks/'+uid,{...ask,sheet:'id-001'},pt));a.equal((await put(path+'asks/'+uid,ask,pt)).status,200);
 const receipt={id:reqId,sessionId:sid,revision:3,ok:true,code:'ok',at:stamp};
 await deny(put(path+'receipts/'+uid,receipt,pt));await deny(put(path+'receipts/'+uid,receipt,mt)); // false success before a projection
 await seed('rooms/'+room+'/bridge/at',Date.now());const next=project({...snap,revision:3},[binding,bind2],stamp);a.equal((await db(path.slice(0,-1),{method:'PATCH',body:next,auth:mt})).status,200);
 a.equal((await put(path+'receipts/'+uid,receipt,mt)).status,200);await deny(db(path+'receipts/'+uid,{auth:qt}));a.equal((await db(path+'receipts/'+uid,{auth:pt})).status,200);
 const ma={id:'b'.repeat(32),kind:'decideShipRequest',requestId:reqId,approve:true,sessionId:sid,revision:3,at:stamp};await deny(put(path+'masterAsk',ma,pt));a.equal((await put(path+'masterAsk',ma,mt)).status,200);
 await seed('access/'+uid,null);await deny(db(path+'players/'+uid,{auth:pt}));await deny(put(path+'asks/'+uid,{...ask,revision:3},pt));
 await seed('campaignRoom','e'.repeat(32));await deny(db(path+'master',{auth:mt}));
});
test('fluxo real Firebase + sync painel + HTTP pareado + Lua: pedido, aprovação, posto NPC e recibo', {skip:!enabled,timeout:60000},async t=>{
 const FG=require('./fg-simulado.cjs'),http=require('node:http'),fs=require('node:fs'),crypto=require('node:crypto');const {createBridge}=require('../naval/fg/ponte.cjs'),{mount}=require('../naval/fg/navios-sync-core.js');
 const project='demo-core-draft',ns=project+'-default-rtdb',room='8'.repeat(32),gm='naval-flow-master',p=uid,q=other;
 const jwt=id=>{const n=Math.floor(Date.now()/1000),b=o=>Buffer.from(JSON.stringify(o)).toString('base64url');return b({alg:'none',typ:'JWT'})+'.'+b({iss:'demo@'+project+'.iam.gserviceaccount.com',sub:'demo@'+project+'.iam.gserviceaccount.com',aud:'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',uid:id,claims:{mesaPirataLink:true},iat:n,exp:n+3600})+'.fixture'};
 const firebase=require('firebase/compat/app').default;require('firebase/compat/auth');require('firebase/compat/database');
 const login=async id=>{const app=firebase.initializeApp({apiKey:'demo-key',projectId:project,databaseURL:'https://'+ns+'.firebaseio.com'},id+Math.random());app.auth().useEmulator('http://127.0.0.1:19599',{disableWarnings:true});app.database().useEmulator('127.0.0.1',19500);await app.auth().signInWithCustomToken(jwt(id));return app};
 const apps=await Promise.all([login(gm),login(p),login(q)]),[master,player,rival]=apps.map(x=>x.database());
 const r='forjaNaval/rooms/'+room,b='forjaNaval/coreNaval/'+room;
 const admin=(path,body)=>fetch('http://127.0.0.1:19500/forjaNaval/'+path+'.json?ns='+ns,{method:'PUT',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify(body)});
 await admin('',{ownerLinkUid:gm,campaignRoom:room,access:{[p]:{role:'player'},[q]:{role:'player'}},rooms:{[room]:{ship:{name:'Teste'}}}});
 const bridge=createBridge({setup:{mode:'campaign'},enableNavalCore:true,hold:35,limit:200});await new Promise(r=>bridge.server.listen(0,'127.0.0.1',r));const port=bridge.server.address().port;
 let stream,buf='',ticket,sessionId='',running=true,allowPoll=true,unmount,loop,keep;const errs=[],ss=[],events=new EventTarget();
 t.after(async()=>{running=false;clearInterval(keep);unmount?.();stream?.destroy();if(loop)await loop.catch(()=>{});bridge.server.closeAllConnections();bridge.server.close();for(const app of apps)app.database().goOffline();await Promise.all(apps.map(x=>x.delete()))});
 const post=async(route,body,auth=ticket)=>{const res=await fetch('http://localhost:'+port+route,{method:'POST',headers:{Origin:'http://localhost:'+port,'Content-Type':'application/json',...(auth?{'x-mp-campaign':auth}:{})},body:JSON.stringify(body)});if(!res.ok)throw Error(route+' '+res.status);return res.json()};
 const w=FG.world(port,[['id-00001','A',0],['id-00002','B',0]]);
 w.run('DB.setPublic=function(n,b) n.public=b end; DB.isPublic=function(n) return n.public==true end; DB.createNode("vehicle.id-00001"); DB.createNode("vehicle.id-00002"); DB.setValue("vehicle.id-00002","name","string","Brig Teste"); DB.createNode("npc.id-00001")');
 const script=fs.readFileSync(require.resolve('../naval/fg/extension/scripts/mesa_pirata_navios_core.lua'),'latin1');
 w.run('MesaPirataNaviosCore=setmetatable({},{__index=_G}); local _ENV=MesaPirataNaviosCore\n'+script);
 w.run(`assert(MesaPirataNaviosCore.configure({a={recordPath="vehicle.id-00001",roles={helm={kind="player",id="charsheet.id-00001"}},npcs={}},b={recordPath="vehicle.id-00002",roles={helm={kind="npc",id="npc.id-00001"}},npcs={["npc.id-00001"]=true}}},{["charsheet.id-00001"]="a",["charsheet.id-00002"]="b"}).ok)`);
 const link1={id:'id-00001',uid:p,link:'12345678',from:'forja'},link2={id:'id-00002',uid:q,link:'23456789',from:'forja'};
 w.text(link1.id,'mesapirata.ficha','a'.repeat(32));w.text(link2.id,'mesapirata.ficha','b'.repeat(32));w.command('on');await w.turn();
 ticket=(await post('/campanha/iniciar',{},null)).attempt;await w.turn();const code=w.chat.join(' ').match(/\b\d{8}\b/)[0],once=(await post('/campanha/confirmar',{code})).once;a.ok(once);
 let published=0;
 await new Promise(ok=>{stream=http.get({hostname:'localhost',family:4,port,path:'/eventos?once='+once,agent:false},res=>{res.setEncoding('utf8');res.on('data',d=>{buf+=d;for(let i;(i=buf.indexOf('\n\n'))>=0;){const x=buf.slice(0,i);buf=buf.slice(i+2);const ev=/event: ([\w-]+)\ndata: (.*)/.exec(x);if(!ev)continue;const k=ev[1],data=JSON.parse(ev[2]);if(k==='fg')ss.splice(0,ss.length,...data.sheets);if(k==='vivo'){sessionId=data.sessionId;if(Date.now()-published>1500){published=Date.now();master.ref(r+'/bridge').set({sessionId,at:firebase.database.ServerValue.TIMESTAMP}).catch(e=>errs.push(e.message))}}events.dispatchEvent(new MessageEvent(k,{data:ev[2]}));}});ok()})});
 unmount=mount({db:master,room,es:events,post,coreSession:()=>sessionId,links:()=>[link1,link2],sheets:()=>ss,players:()=>({[p]:{name:'A'},[q]:{name:'B'}}),live:()=>running,stamp:firebase.database.ServerValue.TIMESTAMP,warn:x=>errs.push(x)});
 await require('../naval/fg/map-policy.js').lockCoreMap({db:master,room,valid:()=>true});await post('/core-map-policy',{room,blocked:true});
 await post('/vinculos',{links:[link1,link2]});await post('/valores',{online:true,players:{}});keep=setInterval(()=>post('/campanha/vivo',{}).catch(e=>errs.push(e.message)),5000);
 loop=(async()=>{while(running){if(allowPoll)await w.turn();else await new Promise(r=>setTimeout(r,15))}})().catch(e=>errs.push(e.message));
 async function until(fn,label){for(let i=0;i<120;i++){const v=await fn();if(v)return v;await new Promise(r=>setTimeout(r,120))}throw Error(label+' '+JSON.stringify(errs))}
 const read=(db,path)=>db.ref(path).once('value').then(s=>s.val());
 const first=await until(()=>read(player,b+'/players/'+p),'primeira projeção');a.equal(first.revision,0);a.equal(first.shipId,'a');
 const issue=async(db,path,kind,revision,extra)=>{const q={id:crypto.randomBytes(16).toString('hex'),sessionId,kind,revision,at:firebase.database.ServerValue.TIMESTAMP,...extra};await db.ref(path).set(q);return q};
 const confirm=async(db,path,q)=>until(async()=>{const v=await read(db,path);return v?.id===q.id&&v},q.kind);
 const request=await issue(player,b+'/asks/'+p,'requestShip',0,{shipId:'b'});a.equal((await confirm(player,b+'/receipts/'+p,request)).revision,1);a.equal((await read(player,b+'/players/'+p)).shipId,'a');
 const approve=await issue(master,b+'/masterAsk','decideShipRequest',1,{requestId:request.id,approve:true});a.equal((await confirm(master,b+'/masterReceipt',approve)).revision,2);a.equal((await read(player,b+'/players/'+p)).shipId,'b');
 // Both valid writes are acknowledged by RTDB before the host processes either.
 allowPoll=false;await new Promise(r=>setTimeout(r,300));
 const [role,competing]=await Promise.all([issue(player,b+'/asks/'+p,'selectRole',2,{shipId:'b',roleId:'helm'}),issue(rival,b+'/asks/'+q,'selectRole',2,{shipId:'b',roleId:'helm'})]);
 allowPoll=true;
 const [got1,got2]=await Promise.all([confirm(player,b+'/receipts/'+p,role),confirm(rival,b+'/receipts/'+q,competing)]);
 a.equal(Number(got1.ok)+Number(got2.ok),1);
 const loser=got1.ok?rival:player,loserUid=got1.ok?q:p,winnerUid=got1.ok?p:q,lost=got1.ok?got2:got1;
 a.equal(lost.code,'conflict');a.equal(lost.revision,3);
 const next=await read(player,b+'/players/'+p);a.equal(Object.values(next.ships).find(s=>s.id==='b').roles[0].occupant.id,winnerUid);a.doesNotMatch(JSON.stringify(next),/npc\.id-|charsheet\./);
 w.run('assert(MesaPirataNaviosCore.snapshot().ships.b.npcs["npc.id-00001"]); assert(MesaPirataNaviosCore.snapshot().revision==3)');
 // The stale correlated receipt lets the loser submit a fresh retry: still occupied.
 const retry=await issue(loser,b+'/asks/'+loserUid,'selectRole',3,{shipId:'b',roleId:'helm'});
 const rejected=await confirm(loser,b+'/receipts/'+loserUid,retry);a.equal(rejected.ok,false);a.equal(rejected.code,'occupied');a.equal(rejected.revision,3);
 const stale={id:'e'.repeat(32),sessionId,kind:'selectRole',revision:2,shipId:'b',roleId:'helm',at:firebase.database.ServerValue.TIMESTAMP};
 await a.rejects(rival.ref(b+'/asks/'+q).set(stale),/permission/i);
});
test('CLI naval oferece ativação explícita apenas para modo campanha, padrão desligado',t=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{load}=require('../naval/fg/ponte.cjs');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'core-naval-optin-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 fs.writeFileSync(path.join(dir,'firebase-config.js'),'window.FORJA_NAVAL_FIREBASE={"config":{"projectId":"demo-core-draft"}};');const file=path.join(dir,'sala.txt');fs.writeFileSync(file,'a'.repeat(32));
 a.equal(load(['--campanha','--web='+dir]).enableNavalCore,false);a.equal(load(['--campanha','--navios-core','--web='+dir]).enableNavalCore,true);a.throws(()=>load(['--sala='+file,'--navios-core','--web='+dir]),/navios-core/i);
});
test('rejeição correlacionada de revisão velha exige intenção válida, sessão e vínculo próprios',()=>{
 const stale={id:'8'.repeat(32),sessionId:sid,kind:'selectRole',shipId:'one',roleId:'captain',revision:1,at:10};
 const ctx={sessionId:sid,revision:2,now:16000,bindings:[binding],staleOnly:true};
 a.equal(packageAsk(stale,uid,ctx).revision,1);
 for(const q of [{...stale,sessionId:'f'.repeat(32)},{...stale,revision:2},{...stale,revision:3},{...stale,sheet:'id-999'},{...stale,at:50000}])a.equal(packageAsk(q,uid,ctx),null);
 a.equal(packageAsk(stale,unknown,ctx),null);
});
