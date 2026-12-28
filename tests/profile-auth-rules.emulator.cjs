'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const PROJECT='demo-mesa-pirata-profiles',NS=PROJECT+'-default-rtdb';
const uid='mp-link-'+'b'.repeat(32),owner='owner-legacy',room='a'.repeat(32),issuer='__mesa_pirata_link_issuer',writer='__mesa_pirata_profile_writer',key='c'.repeat(64);
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const fake=(uid,claims)=>{const now=Math.floor(Date.now()/1000);return b64({alg:'none',typ:'JWT'})+'.'+b64({iss:'fixture@'+PROJECT+'.iam.gserviceaccount.com',sub:'fixture@'+PROJECT+'.iam.gserviceaccount.com',aud:'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',uid,claims,iat:now,exp:now+3600})+'.fixture'};
async function auth(uid,claims){const r=await fetch('http://127.0.0.1:19199/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=demo-key',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:fake(uid,claims),returnSecureToken:true})});a.equal(r.status,200);return (await r.json()).idToken}
async function db(path,{token,method='GET',body,admin=false}={}){
 const u=new URL('http://127.0.0.1:19100/'+path+'.json');u.searchParams.set('ns',NS);if(token)u.searchParams.set('auth',token);
 return fetch(u,{method,headers:admin?{Authorization:'Bearer owner','Content-Type':'application/json'}:{'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
}
const deny=async r=>{const x=await r;a.ok([401,403].includes(x.status),'denied: '+x.status)};
test('profiles rules: private hashes, exact issuer/writer, atomic player-only grant, FG own export maintained',async()=>{
 const rt=await auth(issuer,{mesaPirataIssuer:true}),wt=await auth(writer,{mesaPirataProfileWriter:true}),pt=await auth(uid,{mesaPirataLink:true}),ot=await auth(owner,{mesaPirataLink:true}),other=await auth('wrong',{mesaPirataIssuer:true});
 const data={forjaNaval:{ownerLinkUid:owner,ownerReady:true,profileMasterPassword:'scrypt$v1$'+'a'.repeat(22)+'$'+'b'.repeat(43),rooms:{[room]:{ship:{name:'Teste'}}}},bora:{a:1},tracker:{a:1}};
 a.equal((await db('',{admin:true,method:'PUT',body:data})).status,200);
 for(const token of [pt,ot,other]){await deny(db('forjaNaval/profileMasterPassword',{token}));await deny(db('forjaNaval/profileAuth',{token}))}
 a.equal((await db('forjaNaval/profileMasterPassword',{token:rt})).status,200);
 a.equal((await db('forjaNaval/profileMasterPassword',{token:wt})).status,200);
 const newHash='scrypt$v1$'+'c'.repeat(22)+'$'+'d'.repeat(43);
 await deny(db('forjaNaval/profileMasterPassword',{token:wt,method:'PUT',body:'bad'}));
 await deny(db('forjaNaval/profileMasterPassword',{token:wt,method:'DELETE'}));
 for(const token of [pt,ot,rt,other])await deny(db('forjaNaval/profileMasterPassword',{token,method:'PUT',body:newHash}));
 a.equal((await db('forjaNaval/profileMasterPassword',{token:wt,method:'PUT',body:newHash})).status,200);
 a.equal(await (await db('forjaNaval/profileMasterPassword',{token:rt})).json(),newHash);
 await deny(db('forjaNaval/ownerLinkUid',{token:wt,method:'PUT',body:uid}));
 for(const token of [rt,wt])for(const path of ['', 'bora','tracker','forjaNaval/rooms','forjaNaval/access'])await deny(db(path,{token}));
 // Writer cannot grant arbitrary player/manager before private reservation.
 await deny(db('forjaNaval/access/'+uid,{token:wt,method:'PUT',body:{role:'player',name:'Teste',email:''}}));
 const reservation={directory:{[uid]:{name:'Teste',active:false}},records:{[uid]:{uid,role:'player',active:false,pendingGrant:true}},names:{[key]:uid}};
 a.equal((await db('forjaNaval/profileAuth',{token:wt,method:'PUT',body:reservation})).status,200);
 await deny(db('forjaNaval/profileAuth',{token:rt,method:'PUT',body:reservation}));
 await deny(db('forjaNaval/access/'+uid,{token:wt,method:'PUT',body:{role:'manager',name:'Teste',email:''}}));
 const patch={
 ['profileAuth/records/'+uid+'/active']:true,['profileAuth/records/'+uid+'/pendingGrant']:null,['profileAuth/directory/'+uid+'/active']:true,
 ['access/'+uid]:{role:'player',name:'Teste',email:''}
 };
 const r=await db('forjaNaval',{token:wt,method:'PATCH',body:patch});a.equal(r.status,200,await r.text());
 a.equal((await db('forjaNaval/rooms/'+room,{token:pt})).status,200);
 const sheet={fields:{characterId:'d'.repeat(32),name:'Teste',attrs:{Vigor:4},skills:{Lutar:1}},meta:{at:Date.now(),by:uid,active:true}};
 a.equal((await db('forjaNaval/sheets/'+room+'/'+uid,{admin:true,method:'PUT',body:sheet})).status,200);
 a.equal((await db('forjaNaval/sheets/'+room+'/'+uid+'/fg/asked',{token:pt,method:'PUT',body:1})).status,200);
 await deny(db('forjaNaval/sheets/'+room+'/'+uid+'/fg/go',{token:pt,method:'PUT',body:1}));
 await deny(db('forjaNaval/sheets/'+room+'/'+uid+'/fg/asked',{token:wt,method:'PUT',body:1}));
 await deny(db('forjaNaval/sheets/'+room+'/mp-link-'+'f'.repeat(32)+'/fg/asked',{token:pt,method:'PUT',body:1}));
 await deny(db('forjaNaval/profileAuth/records/'+uid,{token:pt}));await deny(db('forjaNaval/profileAuth/{name}',{token:ot}));
 a.equal((await db('forjaNaval/profileAuth/directory',{token:rt})).status,200);await deny(db('forjaNaval/profileAuth',{token:rt}));await deny(db('forjaNaval/profileAuth/names',{token:rt}));
 a.equal((await db('forjaNaval/profileAuth/records/'+uid,{token:rt})).status,200);
 await deny(db('forjaNaval/access/'+uid,{token:wt,method:'PUT',body:{role:'manager',name:'Teste',email:''}}));
 await deny(db('forjaNaval/access/'+uid,{token:wt,method:'DELETE'}));
 await deny(db('forjaNaval/rooms/'+room,{token:wt,method:'DELETE'}));
 // Public player identity cannot modify another profile or create arbitrary grant.
 await deny(db('forjaNaval/access/mp-link-'+'f'.repeat(32),{token:pt,method:'PUT',body:{role:'player',name:'Other',email:''}}));
 const path='forjaNaval/sheets/'+room+'/',profile='forjaNaval/profileAuth/directory/'+uid;
 const del=(p,token)=>db(p,{token,method:'DELETE'});
 await deny(del(profile,ot));
 await deny(del(profile,pt));
 await deny(del(path+owner,pt));
 a.equal((await del(path+uid,pt)).status,200);
 a.equal((await db(path+uid,{admin:true,method:'PUT',body:sheet})).status,200);
 a.equal((await del(path+uid,ot)).status,200);
 a.equal((await del('forjaNaval/access/'+uid,ot)).status,200);
 await deny(del(profile,pt));
 a.equal((await del(profile,ot)).status,200);
 a.equal((await (await db('forjaNaval/profileAuth/records/'+uid,{token:rt})).json()).uid,uid);
});
