'use strict';
const {randomBytes,createHash,scrypt,timingSafeEqual}=require('node:crypto');
const {promisify}=require('node:util');
const derive=promisify(scrypt);
const UID=/^mp-link-[a-f0-9]{32}$/;const OWNER=/^[A-Za-z0-9_-]{1,128}$/;const ISSUER='__mesa_pirata_link_issuer';
const MASTER='mestre';
const N=32768,R=8,P=1,KEYLEN=32,MAXMEM=64*1024*1024;
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const only=(o,required,optional=[])=>obj(o)&&required.every(k=>Object.hasOwn(o,k))&&Object.keys(o).every(k=>required.includes(k)||optional.includes(k));
function nameInput(v){
 if(typeof v!=='string'||v.length>150||/\p{C}/u.test(v))return null;
 const name=v.normalize('NFKC').trim().replace(/\s+/gu,' ');
 if(!name||Array.from(name).length>60||!/[\p{L}\p{N}]/u.test(name))return null;
 const canon=name.normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase('pt-BR');
 if(canon===MASTER)return null;
 return {name,key:createHash('sha256').update(canon).digest('hex')};
}
function validPassword(v){return typeof v==='string'&&Buffer.byteLength(v,'utf8')>=8&&Buffer.byteLength(v,'utf8')<=128&&!v.includes('\u0000')}
async function hashPassword(value,{rng=randomBytes}={}){
 if(!validPassword(value))throw Error('invalid_password');
 const salt=rng(16);if(!Buffer.isBuffer(salt)||salt.length!==16)throw Error('invalid_salt');
 const result=await derive(value,salt,KEYLEN,{N,r:R,p:P,maxmem:MAXMEM});
 return ['scrypt','v1',salt.toString('base64url'),result.toString('base64url')].join('$');
}
async function verifyPassword(value,hash){
 if(!validPassword(value)||typeof hash!=='string'||!/^scrypt\$v1\$[A-Za-z0-9_-]{22}\$[A-Za-z0-9_-]{43}$/.test(hash))return false;
 try{
  const [,,ss,hh]=hash.split('$'),salt=Buffer.from(ss,'base64url'),want=Buffer.from(hh,'base64url');
  if(salt.length!==16||want.length!==KEYLEN||salt.toString('base64url')!==ss||want.toString('base64url')!==hh)return false;
  const actual=await derive(value,salt,KEYLEN,{N,r:R,p:P,maxmem:MAXMEM});
  return timingSafeEqual(want,actual);
 }catch{return false}
}
function ownerUid(v){return typeof v==='string'&&OWNER.test(v)&&v!==ISSUER&&v!=='__mesa_pirata_profile_writer'}
function publicProfiles(directory){
 const out=[{id:MASTER,name:'Mestre'}];
 if(!obj(directory))return out;
 for(const [id,row] of Object.entries(directory)){
  if(UID.test(id)&&obj(row)&&typeof row.name==='string'&&nameInput(row.name)&&row.active===true)out.push({id,name:row.name});
 }
 return out;
}
function allowedPlayer(row,grant,id){
 return UID.test(id)&&obj(row)&&row.uid===id&&row.role==='player'&&row.active===true&&obj(grant)&&grant.role==='player';
}
async function login(body,s){
 if(!only(body,['perfil'],['senha'])||typeof body.perfil!=='string')return {status:400,error:'invalid_request'};
 if(body.perfil===MASTER){
  const uid=await s.readOwner(),hash=await s.readMasterHash();
  if(!ownerUid(uid)||typeof hash!=='string'||!hash)return {status:401,error:'invalid_credentials'};
  if(!validPassword(body.senha))return {status:401,error:'password_required'};
  if(!await verifyPassword(body.senha,hash))return {status:401,error:'invalid_credentials'};
  if(await s.readOwner()!==uid||await s.readMasterHash()!==hash)return {status:401,error:'invalid_credentials'};
  return {status:200,token:await s.sign(uid,{mesaPirataLink:true})};
 }
 const id=body.perfil;if(!UID.test(id))return {status:401,error:'invalid_credentials'};
 const [row,grant]=await Promise.all([s.readRecord(id),s.readGrant(id)]);
 if(!allowedPlayer(row,grant,id))return {status:401,error:'invalid_credentials'};
 if(row.passwordHash!=null){
  if(!validPassword(body.senha))return {status:401,error:'password_required'};
  if(!await verifyPassword(body.senha,row.passwordHash))return {status:401,error:'invalid_credentials'};
 }
 const latest=await s.readRecord(id);
 if(!allowedPlayer(latest,await s.readGrant(id),id)||latest.passwordHash!==row.passwordHash)return {status:401,error:'invalid_credentials'};
 return {status:200,token:await s.sign(id,{mesaPirataLink:true})};
}
async function createPlayer(body,s,{rng=randomBytes}={}){
 if(!only(body,['nome']))return {status:400,error:'invalid_request'};
 const normalized=nameInput(body.nome);if(!normalized)return {status:400,error:'invalid_name'};
 const id='mp-link-'+rng(16).toString('hex');
 if(!UID.test(id))throw Error('invalid_randomness');
 const result=await s.createPlayerAtomic({...normalized,uid:id});
 if(result?.existing&&UID.test(result.existing))return {status:409,error:'profile_exists',id:result.existing};
 if(!result?.created||result.created!==id)return {status:503,error:'try_later'};
 // The persistent profile and the player-only grant must both exist before minting.
 const [row,grant]=await Promise.all([s.readRecord(id),s.readGrant(id)]);
 if(!allowedPlayer(row,grant,id)||row.passwordHash!=null)return {status:503,error:'try_later'};
 return {status:201,id,token:await s.sign(id,{mesaPirataLink:true})};
}
function validSession(u){return obj(u)&&typeof u.uid==='string'&&u.mesaPirataLink===true&&u.firebase?.sign_in_provider==='custom'&&u.mesaPirataIssuer!==true}
async function protect(body,u,s){
 if(!validSession(u)||!UID.test(u.uid))return {status:403,error:'request_denied'};
 if(!only(body,['senha'],['senhaAtual'])||!validPassword(body.senha))return {status:400,error:'invalid_password'};
 const [row,grant]=await Promise.all([s.readRecord(u.uid),s.readGrant(u.uid)]);
 if(!allowedPlayer(row,grant,u.uid))return {status:403,error:'request_denied'};
 if(row.passwordHash!=null&&!await verifyPassword(body.senhaAtual,row.passwordHash))return {status:401,error:'invalid_credentials'};
 const next=await hashPassword(body.senha);
 const changed=await s.setPasswordCAS(u.uid,row.passwordHash??null,next);
 return changed?{status:200,ok:true}:{status:409,error:'profile_changed'};
}
async function alterMasterPassword(body,u,s){
 if(!validSession(u)||!ownerUid(u.uid)||u.uid!==await s.readOwner())return {status:403,error:'request_denied'};
 if(!only(body,['senha','senhaAtual'])||!validPassword(body.senha)||!validPassword(body.senhaAtual))return {status:400,error:'invalid_password'};
 const old=await s.readMasterHash();
 if(!await verifyPassword(body.senhaAtual,old))return {status:401,error:'invalid_credentials'};
 const next=await hashPassword(body.senha);
 if(u.uid!==await s.readOwner())return {status:403,error:'request_denied'};
 return await s.setMasterPasswordCAS(u.uid,old,next)?{status:200,ok:true}:{status:409,error:'profile_changed'};
}
async function rename(body,u,s){
 if(!validSession(u)||u.uid!==await s.readOwner()||!ownerUid(u.uid))return {status:403,error:'request_denied'};
 if(!only(body,['perfil','nome'])||!UID.test(body.perfil))return {status:400,error:'invalid_request'};
 const n=nameInput(body.nome);if(!n)return {status:400,error:'invalid_name'};
 const r=await s.renamePlayerAtomic(body.perfil,n);
 if(r?.existing)return {status:409,error:'profile_exists',id:r.existing};
 return r?.renamed?{status:200,ok:true}:{status:404,error:'profile_missing'};
}
async function resetPassword(body,u,s){
 if(!validSession(u)||u.uid!==await s.readOwner()||!ownerUid(u.uid))return {status:403,error:'request_denied'};
 if(!only(body,['perfil'])||!UID.test(body.perfil))return {status:400,error:'invalid_request'};
 const row=await s.readRecord(body.perfil);
 if(!obj(row)||row.uid!==body.perfil||row.role!=='player')return {status:404,error:'profile_missing'};
 return await s.setPasswordCAS(body.perfil,row.passwordHash??null,null)?{status:200,ok:true}:{status:409,error:'profile_changed'};
}
async function deleteProfile(body,u,s){
 if(!validSession(u)||u.uid!==await s.readOwner()||!ownerUid(u.uid))return {status:403,error:'request_denied'};
 if(!only(body,['perfil'])||!UID.test(body.perfil))return {status:400,error:'invalid_request'};
 if(await s.readGrant(body.perfil))return {status:409,error:'profile_active'};
 const r=await s.deleteRevokedProfileAtomic(body.perfil);
 if(r?.deleted)return {status:200,ok:true};
 if(r?.active||r?.pending)return {status:409,error:'profile_changed'};
 return {status:404,error:'profile_missing'};
}
module.exports={UID,MASTER,nameInput,validPassword,hashPassword,verifyPassword,ownerUid,publicProfiles,allowedPlayer,login,createPlayer,validSession,protect,alterMasterPassword,rename,resetPassword,deleteProfile};
