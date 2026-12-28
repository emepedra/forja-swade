'use strict';
const {createHash,timingSafeEqual,randomBytes}=require('node:crypto');
const UID=/^mp-link-[a-f0-9]{32}$/;
const HASH=/^[a-f0-9]{64}$/;
const SECRET=/^[A-Za-z0-9_-]{43}$/;
const roles=new Set(['owner','manager','player']);
const isRecord=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
function validSecret(s){
 if(typeof s!=='string'||!SECRET.test(s))return false;
 const b=Buffer.from(s,'base64url');
 if(b.length!==32)return false;
 return timingSafeEqual(Buffer.from(b.toString('base64url')),Buffer.from(s));
}
function hash(s){return createHash('sha256').update(s,'utf8').digest('hex')}
function normalizeBody(body){
 if(!isRecord(body)||Object.keys(body).length!==1||!Object.hasOwn(body,'convite')||!validSecret(body.convite))return null;
 return body.convite;
}
function authorized(record,ownerUid,grant,now=Date.now()){
 if(!isRecord(record)||record.active!==true||typeof record.uid!=='string'||!UID.test(record.uid)||!roles.has(record.role))return false;
 if(record.expiresAt!=null&&(!Number.isSafeInteger(record.expiresAt)||record.expiresAt<=now))return false;
 if(record.role==='owner')return ownerUid===record.uid;
 // Owner identity cannot be repurposed through a grant.
 return ownerUid!==record.uid&&isRecord(grant)&&grant.role===record.role;
}
function makeInvite({uid,role,expiresAt,now=Date.now(),rng=randomBytes}){
 if(!UID.test(uid)||!roles.has(role)||!Number.isSafeInteger(now)||now<0)throw Error('Invalid principal');
 if(expiresAt!=null&&(!Number.isSafeInteger(expiresAt)||expiresAt<=now))throw Error('Invalid expiry');
 const secret=rng(32).toString('base64url');if(!validSecret(secret))throw Error('Invalid randomness');
 return {secret,digest:hash(secret),record:{active:true,uid,role,createdAt:now,...(expiresAt==null?{}:{expiresAt})}};
}
// The request cannot choose uid or privilege. Storage adapter reads just these private paths.
async function issue(body,{readInvite,readOwner,readGrant,sign,now=Date.now}){
 const secret=normalizeBody(body); if(!secret)return null;
 const digest=hash(secret); const record=await readInvite(digest);
 if(!isRecord(record)||record.active!==true||!UID.test(record.uid||'')||!roles.has(record.role))return null;
 const ownerUid=await readOwner();
 const grant=record.role==='owner'?null:await readGrant(record.uid);
 if(!authorized(record,ownerUid,grant,now()))return null;
 // RTDB rules remain the authoritative check after token minting. An invite can race revocation.
 return sign(record.uid,{mesaPirataLink:true});
}
function createThrottle({windowMs=60000,perSource=12,globalLimit=120,maxSources=512,now=Date.now}={}){
 const m=new Map();let start=now(),total=0;
 return (source)=>{
  const t=now();
  if(t-start>=windowMs||t<start){m.clear();start=t;total=0}
  if(total>=globalLimit)return false;
  total++;
  const key=hash(String(source||'unknown').slice(0,128));
  if(!m.has(key)&&m.size>=maxSources)return false;
  const n=(m.get(key)||0)+1;m.set(key,n);
  return n<=perSource;
 };
}
const originSet=values=>new Set(values.filter(v=>{try{const u=new URL(v);return u.origin===v&&(u.protocol==='https:'||((u.hostname==='localhost'||u.hostname==='127.0.0.1')&&u.protocol==='http:'))}catch{return false}}));
function handler({issueToken,origins,allow=createThrottle()}){
 return async(req,res)=>{
  res.set('Cache-Control','no-store, max-age=0');res.set('Pragma','no-cache');res.set('X-Content-Type-Options','nosniff');res.set('Vary','Origin');
  const origin=req.get('origin');
  if(origin&&!origins.has(origin))return res.status(403).json({error:'request_denied'});
  if(origin){
   res.set('Access-Control-Allow-Origin',origin);res.set('Access-Control-Allow-Methods','POST, OPTIONS');res.set('Access-Control-Allow-Headers','Content-Type');res.set('Access-Control-Max-Age','600');
  }
  if(req.method==='OPTIONS')return res.status(204).end();
  if(req.method!=='POST'){res.set('Allow','POST, OPTIONS');return res.status(405).json({error:'method_not_allowed'})}
  // Cloud Functions' parser is upstream; reject oversized input before storage/signing.
  if(!req.is('application/json')||Number(req.get('content-length')||0)>512||(req.rawBody&&req.rawBody.length>512))return res.status(400).json({error:'invalid_request'});
  if(!allow(req.ip))return res.status(429).json({error:'try_later'});
  try{
   const token=await issueToken(req.body);
   if(typeof token!=='string'||!token)return res.status(401).json({error:'invalid_invite'});
   return res.status(200).json({token});
  }catch{
   // Deliberately no user-provided exception, request body, secret, digest or token logging.
   return res.status(503).json({error:'temporarily_unavailable'});
  }
 };
}
module.exports={UID,HASH,validSecret,hash,normalizeBody,authorized,makeInvite,issue,createThrottle,originSet,handler};
