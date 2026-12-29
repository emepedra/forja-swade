'use strict';
const C=require('./contract.cjs');
const HASH=/^[a-f0-9]{64}$/;
const empty=()=>({directory:{},records:{},names:{}});
function state(raw){return {...empty(),...(raw||{})}}
function createStore({read,cas,finalize,renameGrant,sign,verifyIdentity}){
 let tail=Promise.resolve();
 function serialized(fn){
  const next=tail.then(fn,fn);
  tail=next.catch(()=>{});
  return next;
 }
 async function transactionUnlocked(f){
  for(let i=0;i<16;i++){
   const {value,etag}=await read('profileAuth',true);
   if(!etag)throw Error('missing_etag');
   const s=state(value),result=f(s);if(!result.write)return result.value;
   if(await cas('profileAuth',etag,result.write))return result.value;
   if(i<15)await new Promise(r=>setTimeout(r,Math.min(120,15*(i+1))+Math.floor(Math.random()*25)));
  }
  throw Error('profile contention');
 }
 const transaction=f=>serialized(()=>transactionUnlocked(f));
 const readRecord=id=>C.UID.test(id)?read('profileAuth/records/'+id).then(x=>x.value):null;
 const readGrant=id=>C.UID.test(id)?read('access/'+id).then(x=>x.value):null;
 return {
  readOwner:()=>read('ownerLinkUid').then(x=>x.value),
  readMasterHash:()=>read('profileMasterPassword').then(x=>x.value),
  readDirectory:()=>read('profileAuth/directory').then(x=>x.value),
  readRecord,readGrant,sign,verifyIdentity,
  async setMasterPasswordCAS(uid,old,next){
   if(!C.ownerUid(uid)||typeof old!=='string'||!old||typeof next!=='string'||!/^scrypt\$v1\$[A-Za-z0-9_-]{22}\$[A-Za-z0-9_-]{43}$/.test(next))return false;
   const {value,etag}=await read('profileMasterPassword',true);
   if(!etag||value!==old||(await read('ownerLinkUid')).value!==uid)return false;
   return cas('profileMasterPassword',etag,next);
  },
  async createPlayerAtomic({name,key,uid}){
   if(!C.UID.test(uid)||!HASH.test(key)||C.nameInput(name)?.key!==key)throw Error('invalid profile');
   return serialized(async()=>{
    let orphanId=null;
    const peek=await read('profileAuth').then(x=>state(x.value));
    const pre=peek.names[key];
    if(pre&&!peek.directory[pre]&&peek.records[pre]?.pendingGrant!==true&&!await readGrant(pre))orphanId=pre;
    const result=await transactionUnlocked(s=>{
     const existing=s.names[key];
     if(existing){
      if(existing===orphanId&&!s.directory[existing]&&s.records[existing]?.pendingGrant!==true){
       delete s.records[existing];
       for(const x of Object.keys(s.names))if(s.names[x]===existing)delete s.names[x];
      }else{
       return {value:{existing,pending:s.records[existing]?.pendingGrant===true}};
      }
     }
     if(s.records[uid]||s.directory[uid])throw Error('duplicate uid');
     s.records[uid]={uid,role:'player',active:false,pendingGrant:true};
     s.directory[uid]={name,active:false};s.names[key]=uid;
     return {write:s,value:{created:uid,pending:true}};
    });
    const id=result.created||result.existing;
    if(result.pending){
     // Atomic PATCH: mark both records active and create player-only grant.
     // If concurrent creation has already finalized, verify current grant; never recreate an active revoked grant.
     const before=await readRecord(id);
     if(before?.pendingGrant===true){
      try{await finalize(id)}catch{
       if(!C.allowedPlayer(await readRecord(id),await readGrant(id),id))throw Error('profile finalize failed');
      }
     }
     if(!C.allowedPlayer(await readRecord(id),await readGrant(id),id))throw Error('profile finalize failed');
    }
    return result.created?{created:result.created}:{existing:result.existing};
   });
  },
  async setPasswordCAS(uid,old,next){
   if(!C.UID.test(uid))return false;
   return transaction(s=>{
    const r=s.records[uid];
    if(!r||r.active!==true||r.role!=='player'||(r.passwordHash??null)!==old)return {value:false};
    if(next===null)delete r.passwordHash;else r.passwordHash=next;
    return {write:s,value:true};
   });
  },
  async renamePlayerAtomic(uid,{name,key}){
   if(!C.UID.test(uid)||!HASH.test(key)||C.nameInput(name)?.key!==key)return {};
   const result=await transaction(s=>{
    if(!s.records[uid]||s.records[uid].active!==true||!s.directory[uid])return {value:{}};
    if(s.names[key]&&s.names[key]!==uid)return {value:{existing:s.names[key]}};
    for(const x of Object.keys(s.names))if(s.names[x]===uid)delete s.names[x];
    s.names[key]=uid;s.directory[uid].name=name;
    return {write:s,value:{renamed:true}};
   });
   if(result.renamed&&renameGrant)await renameGrant(uid,name);
   return result;
  },
  async deleteRevokedProfileAtomic(uid){
   if(!C.UID.test(uid))return {};
   if(await readGrant(uid))return {active:true};
   return transaction(s=>{
    if(s.records[uid]?.pendingGrant===true)return {value:{pending:true}};
    const hasName=Object.keys(s.names).some(k=>s.names[k]===uid);
    if(!s.directory[uid]&&!s.records[uid]&&!hasName)return {value:{missing:true}};
    delete s.directory[uid];
    delete s.records[uid];
    for(const k of Object.keys(s.names))if(s.names[k]===uid)delete s.names[k];
    return {write:s,value:{deleted:true}};
   });
  }
 }
}
module.exports={createStore};
