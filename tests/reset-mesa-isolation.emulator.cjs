'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const NS='demo-mesa-pirata-reset-default-rtdb',AUTH='http://127.0.0.1:19399/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=demo',DB='http://127.0.0.1:19300';
const jwt=(uid,claims)=>{const now=Math.floor(Date.now()/1000),b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');return b64({alg:'none',typ:'JWT'})+'.'+b64({iss:'fake@demo-mesa-pirata-reset.iam.gserviceaccount.com',sub:'fake@demo-mesa-pirata-reset.iam.gserviceaccount.com',aud:'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',iat:now,exp:now+3500,uid,...(claims?{claims}:{})})+'.'};
async function login(uid,claims){const r=await fetch(AUTH,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:jwt(uid,claims),returnSecureToken:true})});a.equal(r.status,200);return (await r.json()).idToken}
async function call(p,{token,admin=false,method='GET',body,etag=false,ifMatch}={}){const u=new URL(DB+'/'+p+'.json');u.searchParams.set('ns',NS);if(token)u.searchParams.set('auth',token);return fetch(u,{method,headers:{'Content-Type':'application/json',...(admin?{Authorization:'Bearer owner'}:{}),...(etag?{'X-Firebase-ETag':'true'}:{}),...(ifMatch?{'If-Match':ifMatch}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})})}
const seed=JSON.parse(fs.readFileSync(path.join(__dirname,'../mesa-pirata-seed-ficticio.json'),'utf8'));
test('reset atomic isolates old owner/data, seed validates and manual remains for authorized new users',async()=>{
 const oldUid='old-owner-test',newUid='mp-link-owner-'+ 'f'.repeat(32),oldPlayer='old-player-test',newPlayer='mp-link-'+ 'a'.repeat(32),oldRoom='a'.repeat(32),newRoom='b'.repeat(32),manual='{"e:sorte":"FICTICIO DE TESTE"}';
 const old={ownerLinkUid:oldUid,ownerReady:true,campaignRoom:oldRoom,mediaKey:'d'.repeat(32),manual,rooms:{[oldRoom]:seed},access:{[oldPlayer]:{role:'player',name:'Old',email:''}},sheets:{[oldRoom]:{fixture:{data:'old'}}}};
 a.equal((await call('forjaNaval',{admin:true,method:'PUT',body:old})).status,200);
 a.equal((await call('mesa_dnd_55e/characters',{admin:true,method:'PUT',body:{fixture:{id:'fixture',name:'Other',hp:6,maxHp:6}}})).status,200);
 const r=await call('forjaNaval',{admin:true,etag:true});a.equal(r.status,200);const tag=r.headers.get('etag');a.ok(tag);
 const next={ownerLinkUid:newUid,ownerReady:true,campaignRoom:newRoom,mediaKey:'e'.repeat(32),manual,rooms:{[newRoom]:seed},profileMasterPassword:'scrypt$v1$fixture-only'};
 a.equal((await call('forjaNaval',{admin:true,method:'PUT',ifMatch:tag,body:next})).status,200);
 const stored=await (await call('forjaNaval',{admin:true})).json();a.equal(stored.manual,manual);a.deepEqual(Object.keys(stored.rooms),[newRoom]);a.equal(stored.access,undefined);a.equal(stored.sheets,undefined);a.equal(stored.ownerLinkUid,newUid);
 const owner=await login(newUid,{mesaPirataLink:true}),oldOwner=await login(oldUid,{mesaPirataLink:true}),oldPlayerToken=await login(oldPlayer,{mesaPirataLink:true});
 for(const token of [oldOwner,oldPlayerToken])a.equal((await call('forjaNaval/rooms/'+newRoom+'/ship',{token})).status,401);
 a.equal((await call('forjaNaval/rooms/'+newRoom+'/ship',{token:owner})).status,200);
 // Write through owner token exercises live schema validations rather than admin bypass.
 a.equal((await call('forjaNaval/rooms/'+newRoom+'/ship',{token:owner,method:'PUT',body:seed.ship})).status,200);
 a.equal(await (await call('forjaNaval/manual',{token:owner})).json(),manual);
 a.equal((await call('forjaNaval/access/'+newPlayer,{admin:true,method:'PUT',body:{role:'player',name:'New',email:''}})).status,200);
 const player=await login(newPlayer,{mesaPirataLink:true});a.equal(await (await call('forjaNaval/manual',{token:player})).json(),manual);
 a.equal((await call('forjaNaval/rooms/'+newRoom+'/ship',{token:player})).status,200);
 a.equal((await call('mesa_dnd_55e/characters',{admin:true})).status,200);
});
test('other modules preserve ordinary auth, deny profiles and technical Mesa claims',async()=>{
 a.equal((await call('mesa_dnd_55e/characters',{admin:true,method:'PUT',body:{fictional:{id:'fictional',name:'Test',hp:4,maxHp:5}}})).status,200);
 a.equal((await call('salas/fixture/meta',{admin:true,method:'PUT',body:{title:'Test'}})).status,200);
 const mesa=await login('mesa-profile-test',{mesaPirataLink:true}),other=await login('outside-app-test'),falseClaim=await login('outside-false-claim',{mesaPirataLink:false}),reader=await login('mesa-reader',{mesaPirataIssuer:true}),writer=await login('mesa-writer',{mesaPirataProfileWriter:true});
 for(const p of ['mesa_dnd_55e/characters','mesa_dnd_55e/combat','mesa_dnd_55e/logs','salas/fixture/meta']){
  for(const token of [mesa,reader,writer])a.equal((await call(p,{token})).status,401,p+' mesa deny');
  for(const token of [other,falseClaim])a.equal((await call(p,{token})).status,200,p+' normal unchanged');
  a.equal((await call(p)).status,401,p+' unauth unchanged');
 }
 a.equal((await call('mesa_dnd_55e/characters/fictional',{token:mesa,method:'PUT',body:{id:'fictional',name:'Blocked',hp:6,maxHp:6}})).status,401);
 a.equal((await call('mesa_dnd_55e/characters/fictional',{token:other,method:'PUT',body:{id:'fictional',name:'Allowed',hp:6,maxHp:6}})).status,200);
});
