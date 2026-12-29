'use strict';
const C=require('./contract.cjs');
const ISSUER='__mesa_pirata_link_issuer',WRITER='__mesa_pirata_profile_writer';
const readClaim={mesaPirataIssuer:true},writeClaim={mesaPirataProfileWriter:true};
const MIN=60000;
function base(input){
 const u=new URL(input);
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash||!/^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:firebaseio\.com|firebasedatabase\.app)$/.test(u.hostname))throw Error('Invalid database configuration');
 return u.origin;
}
function createDb({databaseURL,apiKey,mint,fetcher=globalThis.fetch,now=Date.now}){
 const origin=base(databaseURL);
 if(typeof apiKey!=='string'||!/^[A-Za-z0-9_-]{10,120}$/.test(apiKey))throw Error('Invalid API key');
 const authUrl=new URL('https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken');authUrl.searchParams.set('key',apiKey);
 const caches={};
 async function request(u,o){try{return await fetcher(u,{...o,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(5000)})}catch{throw Error('service unavailable')}}
 async function idToken(write){
  const uid=write?WRITER:ISSUER,claim=write?'mesaPirataProfileWriter':'mesaPirataIssuer',claims=write?writeClaim:readClaim;
  let c=caches[uid]??={};
  if(c.token&&c.until>now())return c.token;if(c.pending)return c.pending;
  c.pending=(async()=>{
   let res=await request(authUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:await mint(uid,claims),returnSecureToken:true})});
   if(!res.ok)throw Error('identity unavailable');
   const value=await res.json(),token=value.idToken;
   if(typeof token!=='string'||token.length>16000||token.split('.').length!==3)throw Error('invalid identity');
   let p;try{p=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString('utf8'))}catch{throw Error('invalid identity')}
   if(p.sub!==uid||p[claim]!==true||p.mesaPirataLink===true||(write?p.mesaPirataIssuer===true:p.mesaPirataProfileWriter===true)||p.firebase?.sign_in_provider!=='custom')throw Error('invalid identity');
   const t=now(),ttl=Number(value.expiresIn),until=Math.min(t+55*MIN,t+ttl*1000-MIN,p.exp*1000-MIN);
   if(!Number.isFinite(until)||until<=t)throw Error('invalid expiry');
   c.token=token;c.until=until;return token;
  })();
  try{return await c.pending}finally{c.pending=null}
 }
 async function call(path,{write=false,method='GET',body,etag=false,ifMatch}={}){
  const token=await idToken(write);
  const u=new URL(origin+'/forjaNaval'+(path?'/'+path:'')+'.json');u.searchParams.set('auth',token);
  const headers={'Accept':'application/json'};
  if(body!==undefined)headers['Content-Type']='application/json';if(etag)headers['X-Firebase-ETag']='true';if(ifMatch)headers['If-Match']=ifMatch;
  const response=await request(u,{method,headers,...(body===undefined?{}:{body:JSON.stringify(body)})});
  if(response.status===412)return {conflict:true};if(!response.ok){if([401,403].includes(response.status)){const c=caches[write?WRITER:ISSUER];if(c.token===token)c.token=null}throw Error('database operation failed')}
  return {value:await response.json(),etag:response.headers?.get('etag')};
 }
 const read=(path,etag=false)=>{
  const list=['ownerLinkUid','profileMasterPassword','profileAuth/directory'];
  if(path==='profileAuth'||(path==='profileMasterPassword'&&etag))return call(path,{write:true,etag:Boolean(etag)});
  if(list.includes(path)||/^profileAuth\/records\/mp-link-[a-f0-9]{32}$/.test(path)||/^access\/mp-link-[a-f0-9]{32}$/.test(path))return call(path);
  throw Error('read path denied');
 };
 const cas=async(path,tag,value)=>{
  if(!['profileAuth','profileMasterPassword'].includes(path)||typeof tag!=='string'||!tag)throw Error('write path denied');
  const r=await call(path,{write:true,method:'PUT',body:value,ifMatch:tag});return !r.conflict;
 };
 const finalize=async id=>{
  if(!C.UID.test(id))throw Error('invalid id');
  const row=(await read('profileAuth/records/'+id)).value,dir=(await read('profileAuth/directory')).value?.[id];
  if(!row||row.uid!==id||row.role!=='player'||row.active!==false||row.pendingGrant!==true||!dir||dir.active!==false||!C.nameInput(dir.name))throw Error('not reserved');
  // Single multi-location update; RTDB rules enforce new player grant tied to pending record.
  await call('',{write:true,method:'PATCH',body:{
   ['profileAuth/records/'+id+'/active']:true,
   ['profileAuth/records/'+id+'/pendingGrant']:null,
   ['profileAuth/directory/'+id+'/active']:true,
   ['access/'+id]:{role:'player',name:dir.name,email:''}
  }});
 };
 const renameGrant=async(id,name)=>{
  if(!C.UID.test(id)||!C.nameInput(name))throw Error('invalid rename');
  const old=await call('access/'+id,{write:true,etag:true});
  // A removed grant must never be resurrected by a rename.
  if(!old.value||old.value.role!=='player'||old.value.email!==''||!old.etag)return;
  if(old.value.name===name)return;
  const r=await call('access/'+id,{write:true,method:'PUT',ifMatch:old.etag,body:{...old.value,name}});
  if(r.conflict)throw Error('grant changed while renaming');
 };
 return {read,cas,finalize,renameGrant};
}
module.exports={createDb,ISSUER,WRITER};
