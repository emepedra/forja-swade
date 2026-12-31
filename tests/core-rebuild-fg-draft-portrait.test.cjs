'use strict';
const {test,after}=require('node:test'),a=require('node:assert/strict');
const run=process.env.MESA_CORE_DRAFT_EMULATOR==='1',project='demo-core-draft',ns=project+'-default-rtdb',room='a'.repeat(32),other='b'.repeat(32),p='mp-link-'+'1'.repeat(32),q='mp-link-'+'2'.repeat(32),m='master-demo';
const media=(r,u,i='d'.repeat(32))=>'forjaNavalCore/'+r+'/'+u+'/'+i+'.jpg';
const stamp={'.sv':'timestamp'};
function jwt(uid,claim=true){
 const now=Math.floor(Date.now()/1000),enc=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
 return enc({alg:'none',typ:'JWT'})+'.'+enc({iss:'test@'+project+'.iam.gserviceaccount.com',sub:'test@'+project+'.iam.gserviceaccount.com',aud:'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',uid,claims:{mesaPirataLink:claim},iat:now,exp:now+3600})+'.fixture';
}
async function token(uid,claim=true){const r=await fetch('http://127.0.0.1:19599/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=demo-key',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:jwt(uid,claim),returnSecureToken:true})});a.equal(r.status,200);return(await r.json()).idToken}
async function db(path,{method='GET',body,auth,admin=false}={}){
 const u=new URL('http://127.0.0.1:19500/forjaNaval/'+path+'.json');u.searchParams.set('ns',ns);if(auth)u.searchParams.set('auth',auth);
 return fetch(u,{method,headers:{'Content-Type':'application/json',...(admin?{Authorization:'Bearer owner'}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
}
const denied=async r=>{const v=await r;a.ok([401,403].includes(v.status),'expected permission denial, got '+v.status+': '+await v.text())};
const grants={ownerLinkUid:m,campaignRoom:room,access:{[p]:{role:'player'},[q]:{role:'player'}},rooms:{[room]:{ship:{name:'Fictício'}},[other]:{ship:{name:'Outro fictício'}}}};
test('rascunho remoto fica no próprio perfil e campanha; mestre lê, não edita; sem grants nem outros usuários',{skip:!run},async()=>{
 const [pt,qt,mt,wrong,outsider]=await Promise.all([token(p),token(q),token(m),token(p,false),token('nobody')]);
 const put=(path,body,auth)=>db(path,{method:'PUT',body,auth}),seed=(path,body)=>db(path,{method:'PUT',body,admin:true});
 a.equal((await seed('',grants)).status,200);
 const path='coreDrafts/'+room+'/'+p,body={sheetJson:'{"name":"Rascunho"}',at:stamp,portrait:media(room,p),baseCharacterId:'a'.repeat(32),baseRevision:'f'.repeat(64)};
 await denied(put(path,body,qt));await denied(put(path,body,mt));await denied(put(path,body,wrong));await denied(put(path,body,outsider));await denied(put('coreDrafts/'+other+'/'+p,{...body,portrait:media(other,p)},pt));
 a.equal((await put(path,body,pt)).status,200);
 const got=await db(path,{auth:pt});a.equal(got.status,200);a.equal((await got.json()).portrait,body.portrait);
 a.equal((await db(path,{auth:mt})).status,200);await denied(db(path,{auth:qt}));await denied(db('coreDrafts/'+room,{auth:pt}));await denied(db('coreDrafts',{auth:mt}));
 await denied(put(path,{...body,portrait:media(room,q)},pt));await denied(put(path,{...body,portrait:media(other,p)},pt));await denied(put(path,{...body,portrait:media(room,p)+'?token=public'},pt));await denied(put(path,{...body,sheetJson:'x'.repeat(200001)},pt));await denied(put(path,{...body,owner:true},pt));await denied(put(path,{...body,at:Date.now()+3600000},pt));
 await denied(put(path,{sheetJson:'null',at:stamp,baseCharacterId:body.baseCharacterId},pt));
 const without={sheetJson:'{"name":"Sem imagem"}',at:stamp};a.equal((await put(path,without,pt)).status,200);
 a.equal((await seed('access/'+p,null)).status,200);await denied(db(path,{auth:pt}));await denied(put(path,without,pt));a.equal((await db(path,{auth:mt})).status,200);
 a.equal((await seed('access/'+p,{role:'player'})).status,200);a.equal((await seed('campaignRoom',other)).status,200);await denied(db(path,{auth:pt}));await denied(db(path,{auth:mt}));a.equal((await seed('campaignRoom',room)).status,200);
 a.equal((await db(path,{method:'DELETE',auth:pt})).status,200);
});
async function storage(path,auth,{method='GET',mime='image/jpeg',body}={}){
 const url=new URL('http://127.0.0.1:19598/v0/b/'+project+'.appspot.com/o'+(method==='POST'?'':'/'+encodeURIComponent(path)));
 if(method==='POST')url.searchParams.set('name',path);if(method==='GET')url.searchParams.set('alt','media');
 return fetch(url,{method,headers:{...(auth?{Authorization:'Firebase '+auth}:{}),...(body?{'Content-Type':mime}:{})},...(body?{body}:{})});
}
test('storage privado core: somente próprio UID, claim custom, sem listagem, jpeg <= 1 MiB',{skip:!run},async()=>{
 const [pt,qt,mt,wrong]=await Promise.all([token(p),token(q),token(m),token(p,false)]);
 const firebase=require('firebase/compat/app').default;require('firebase/compat/auth');require('firebase/compat/storage');
 async function login(uid,claim=true){const app=firebase.initializeApp({apiKey:'demo-key',projectId:project,storageBucket:project+'.appspot.com'},uid+Math.random());const auth=app.auth();auth.useEmulator('http://127.0.0.1:19599',{disableWarnings:true});await auth.signInWithCustomToken(jwt(uid,claim));app.storage().useEmulator('127.0.0.1',19598);return app}
 const apps=await Promise.all([login(p),login(q),login(m),login(p,false)]);
 after(()=>Promise.all(apps.map(a=>a.delete())));
 const [ps,qs,ms,ws]=apps.map(a=>a.storage());

 const img=media(room,p),upload=(path,s,mime='image/jpeg',body=new Uint8Array([255,216,255,217]))=>s.ref(path).put(body,{contentType:mime});const no=x=>a.rejects(x,e=>/unauthorized|permission/i.test(e.code||e.message));
 await no(upload(img,qs));await no(upload(img,ms));await no(upload(img,ws));await denied(storage(img,null,{method:'POST',body:Buffer.from([255,216,255,217])}));await no(upload(media(room,p,'e'.repeat(32)),ps,'image/png'));await no(upload(media(room,p,'f'.repeat(32)),ps,'image/jpeg',Buffer.alloc(1048577)));
 await upload(img,ps);
 a.equal((await storage(img,pt)).status,200);await upload(img,ps);await denied(storage(img,wrong));await denied(storage(img,qt));await denied(storage(img,mt));await denied(storage(img,null));await denied(storage(img,qt,{method:'DELETE'}));
 await denied(fetch('http://127.0.0.1:19598/v0/b/'+project+'.appspot.com/o?prefix='+encodeURIComponent('forjaNavalCore/'+room+'/'+p+'/'),{headers:{Authorization:'Firebase '+pt}}));
 // Limite conhecido: a Storage Rules não consulta Grants/CampaignRoom no RTDB.
 // Mesmo revogado no RTDB, token vigente continua acessando somente seu próprio objeto.
 await db('access/'+p,{method:'DELETE',admin:true});
 a.equal((await storage(img,pt)).status,200);await denied(storage(img,qt));await denied(storage(img,mt));
 a.ok([200,204].includes((await storage(img,pt,{method:'DELETE'})).status));
});
