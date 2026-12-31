'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),http=require('node:http'),{createBridge}=require('../naval/fg/ponte.cjs');
const room='a'.repeat(32),uid='mp-link-'+'b'.repeat(32),master='owner-policy';
test('Core limpa só movimento legado após marcador monotônico; outros estados ficam',async()=>{
 const {lockCoreMap}=require('../naval/fg/map-policy.js'),calls=[],action='forjaNaval/actions/'+room,policy='forjaNaval/coreMapPolicy/'+room;
 const db={ref:p=>({set:async v=>calls.push(['set',p,v]),once:async()=>({val:()=>p===policy?true:{[uid]:{movement:{secret:'bitmap'},moveAsk:{id:1},state:{ok:true}},other:{state:{ok:true}}}}),update:async v=>calls.push(['update',p,v])})};
 await lockCoreMap({db,room,valid:()=>true});a.deepEqual(calls,[['set',policy,true],['update',action,{[uid+'/movement']:null,[uid+'/moveAsk']:null}]]);
 const old={ref:()=>({set:async()=>{throw Error('rule absent')},once:async()=>{throw Error('must not read old raw')}})};
 await a.rejects(lockCoreMap({db:old,room,valid:()=>true}),/rule absent/);
});
test('servidor Core exige atestação de política antes de servir sync; compat explícito não exige',async t=>{
 const b=createBridge({setup:{room,mode:'test',coreMode:true},hold:10,limit:100});await new Promise(r=>b.server.listen(0,'127.0.0.1',r));const port=b.server.address().port;
 let stream;t.after(()=>{stream?.destroy();b.server.closeAllConnections();b.server.close()});
 await new Promise(r=>{stream=http.get({hostname:'localhost',family:4,port,path:'/eventos'},res=>{res.resume();r()})});
 const post=async(route,body)=>fetch('http://localhost:'+port+route,{method:'POST',headers:{Origin:'http://localhost:'+port,'Content-Type':'application/json'},body:JSON.stringify(body)});
 const setup=await fetch('http://localhost:'+port+'/setup').then(r=>r.json());a.equal(setup.coreMode,true);
 await post('/vinculos',{links:[]});await post('/valores',{online:true,players:{}});
 const poll=()=>new Promise((resolve,reject)=>http.get('http://127.0.0.1:'+port+'/fg/sync?f=',r=>{let b='';r.on('data',d=>b+=d);r.on('end',()=>resolve(b))}).on('error',reject));
 a.equal(await poll(),'mesapirata4;espera');a.equal((await post('/core-map-policy',{room:'f'.repeat(32),blocked:true})).status,400);a.equal((await post('/core-map-policy',{room,blocked:false})).status,400);
 a.equal((await post('/core-map-policy',{room,blocked:true})).status,200);a.match(await poll(),/^mesapirata4;pronto/);
 const compat=createBridge({setup:{mode:'test',room,coreMode:false}});await new Promise(r=>compat.server.listen(0,'127.0.0.1',r));t.after(()=>{compat.server.closeAllConnections();compat.server.close()});a.equal((await fetch('http://localhost:'+compat.server.address().port+'/setup').then(r=>r.json())).coreMode,false);
});
const em=process.env.MESA_CORE_MAP_POLICY_EMULATOR==='1';
test('Auth/Rules: sala Core revoga pai/filhos legacy mesmo com dados antigos e unlock; próprio state/ask/receipt preservado',{skip:!em},async()=>{
 const project='demo-core-map-policy',ns=project+'-default-rtdb',other='mp-link-'+'c'.repeat(32),compat='d'.repeat(32),now=Date.now(),stamp={'.sv':'timestamp'};
 const makeToken=uid=>{const t=Math.floor(Date.now()/1000),b=o=>Buffer.from(JSON.stringify(o)).toString('base64url');return b({alg:'none',typ:'JWT'})+'.'+b({iss:'demo@'+project+'.iam.gserviceaccount.com',sub:'demo@'+project+'.iam.gserviceaccount.com',aud:'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',uid,claims:{mesaPirataLink:true},iat:t,exp:t+3600})+'.fixture'};
 const tok=async who=>{const r=await fetch('http://127.0.0.1:19699/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=demo-key',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:makeToken(who),returnSecureToken:true})});a.equal(r.status,200);return(await r.json()).idToken};
 const db=(p,{method='GET',auth,body,admin=false}={})=>fetch('http://127.0.0.1:19600/forjaNaval/'+p+'.json?ns='+ns+(auth?'&auth='+auth:''),{method,headers:{'Content-Type':'application/json',...(admin?{Authorization:'Bearer owner'}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const [mt,pt,qt]=await Promise.all([tok(master),tok(uid),tok(other)]),seed=(p,body)=>db(p,{method:'PUT',body,admin:true}),put=(p,body,auth)=>db(p,{method:'PUT',body,auth}),deny=async r=>a.ok([401,403].includes((await r).status)),allow=async r=>a.equal((await r).status,200);
 const move={map:{mapImageUrl:'RAW-NOT-FOR-CORE'},tokens:[{x:17,y:19}],at:now},ask={revision:'f'.repeat(36),gx:1,gy:1,at:stamp},action={state:{at:now},ask:{id:'abcd1234',kind:'a',item:'agility',target:'x',at:now},sheetReceipt:{id:'r'},movement:move,moveAsk:{...ask,at:now}};
 await allow(seed('',{ownerLinkUid:master,campaignRoom:room,access:{[uid]:{role:'player'},[other]:{role:'player'}},rooms:{[room]:{ship:{name:'Teste'},unlocks:{movement:true}},[compat]:{ship:{name:'Legacy'},unlocks:{movement:true}}},actions:{[room]:{[uid]:action},[compat]:{[uid]:action}}}));
 const p='actions/'+room+'/'+uid,lp='actions/'+compat+'/'+uid,marker='coreMapPolicy/'+room,unlock='rooms/'+room+'/unlocks/movement';
 await allow(db(p,{auth:pt}));await allow(db(p+'/movement',{auth:pt}));await deny(put(marker,true,pt));await allow(put(marker,true,mt));
 for(const k of ['', '/movement','/moveAsk'])await deny(db(p+k,{auth:pt}));for(const k of ['/state','/ask','/sheetReceipt'])await allow(db(p+k,{auth:pt}));
 await deny(db(p+'/state',{auth:qt}));await deny(put(marker,false,mt));await deny(put(marker,null,mt));await deny(put(unlock,true,mt));await deny(put(p+'/movement',move,mt));await deny(put(p+'/moveAsk',ask,pt));await deny(put(p+'/moveAsk',ask,mt));
 await allow(put(p+'/movement',null,mt));await allow(put(p+'/moveAsk',null,mt));await allow(put(p+'/ask',{id:'feedcafe',at:stamp,kind:'a',item:'agility',target:'x'},pt));
 await allow(db(lp,{auth:pt}));await allow(db(lp+'/movement',{auth:pt}));await allow(put(lp+'/movement',move,mt));await allow(put(lp+'/moveAsk',ask,pt));
});
