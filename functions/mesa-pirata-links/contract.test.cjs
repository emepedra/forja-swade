'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),C=require('./contract.cjs');
const owner='mp-link-'+'1'.repeat(32),player='mp-link-'+'2'.repeat(32),master='mp-link-'+'3'.repeat(32);
const invite=C.makeInvite({uid:player,role:'player',now:100,rng:n=>Buffer.alloc(n,42)});
const fixtures=(record=invite.record,ownerUid=owner,grant={role:'player'})=>{
 const log=[];return {log,readInvite:async h=>{log.push(['invite',h]);return record},readOwner:async()=>{log.push(['owner']);return ownerUid},readGrant:async uid=>{log.push(['grant',uid]);return grant},sign:async(uid,claims)=>{log.push(['sign',uid,claims]);return 'fake-custom-token'},now:()=>200}
};
test('secret is 32-byte canonical base64url; hash is fixed and never stored as plaintext',()=>{
 a.equal(invite.secret.length,43);a.equal(C.validSecret(invite.secret),true);a.equal(C.validSecret(invite.secret+'='),false);a.equal(C.validSecret(invite.secret.slice(0,-1)+'p'),false);
 a.match(invite.digest,/^[a-f0-9]{64}$/);a.equal(C.hash(invite.secret),invite.digest);a.equal(JSON.stringify(invite.record).includes(invite.secret),false);
});
test('body cannot choose uid, role, token or other fields, invalid skips all storage',async()=>{
 for(const body of [null,[],{}, {convite:'bad'}, {convite:invite.secret,uid:owner},{convite:invite.secret,role:'owner'}]){
  const f=fixtures();a.equal(await C.issue(body,f),null);a.deepEqual(f.log,[]);
 }
});
test('valid link resolves one immutable uid across devices, no role claim',async()=>{
 for(let i=0;i<2;i++){const f=fixtures();a.equal(await C.issue({convite:invite.secret},f),'fake-custom-token');
 a.deepEqual(f.log,[['invite',invite.digest],['owner'],['grant',player],['sign',player,{mesaPirataLink:true}]]);}
});
test('unknown, expired, malformed, revoked or mismatched grant cannot mint',async()=>{
 for(const [rec,grant] of [[null,null],[{...invite.record,active:false},{role:'player'}],[{...invite.record,expiresAt:200},{role:'player'}],[{...invite.record,uid:'unrelated-firebase-user'},{role:'player'}],[invite.record,null],[invite.record,{role:'manager'}],[{...invite.record,role:'manager'},{role:'player'}]]){
  const f=fixtures(rec,owner,grant);a.equal(await C.issue({convite:invite.secret},f),null);a.equal(f.log.some(x=>x[0]==='sign'),false);
 }
});
test('owner requires ownerLinkUid exactly; manager requires live role; owner cannot be demoted via grant',async()=>{
 for(const [uid,role,ownerUid,grant,ok] of [[owner,'owner',owner,null,true],[player,'owner',owner,{role:'owner'},false],[master,'manager',owner,{role:'manager'},true],[master,'manager',owner,{role:'player'},false],[owner,'player',owner,{role:'player'},false]]){
  const f=fixtures({uid,role,active:true},ownerUid,grant);a.equal(Boolean(await C.issue({convite:invite.secret},f)),ok);
 }
});
test('throttle enforces source/global cap and expires; source keys are bounded',()=>{
 let now=0;const allow=C.createThrottle({windowMs:100,perSource:2,globalLimit:4,maxSources:2,now:()=>now});
 a.equal(allow('a'),true);a.equal(allow('a'),true);a.equal(allow('a'),false);a.equal(allow('b'),true);a.equal(allow('c'),false);now=101;a.equal(allow('a'),true);
});
function req(body,{method='POST',origin='https://mesa-pirata.web.app',size=100,contentType='application/json'}={}){
 return {method,body,ip:'127.0.0.1',rawBody:Buffer.alloc(size),get:n=>n==='origin'?origin:n==='content-length'?String(size):undefined,is:t=>t===contentType};
}
function res(){return {headers:{},code:0,value:null,set(k,v){this.headers[k]=v;return this},status(v){this.code=v;return this},json(v){this.value=v;return this},end(){return this}}}
test('HTTP: no-store, exact CORS, preflight, generic denied responses and bounded input',async()=>{
 let calls=0;const h=C.handler({origins:C.originSet(['https://mesa-pirata.web.app','https://evil.example/path','http://127.0.0.1:5000']),allow:()=>true,issueToken:async b=>{calls++;return C.normalizeBody(b)?'demo-token':null}});
 for(const [r,code] of [[req({convite:invite.secret}),200],[req({convite:invite.secret},{origin:'https://mesa-pirata.web.app.evil.example'}),403],[req({convite:invite.secret},{method:'GET'}),405],[req({}, {method:'OPTIONS'}),204],[req({}, {size:513}),400],[req({}, {contentType:'text/plain'}),400],[req({convite:'bad'}),401]]){
  const s=res();await h(r,s);a.equal(s.code,code);a.match(s.headers['Cache-Control'],/no-store/);if(code===200)a.deepEqual(s.value,{token:'demo-token'});else a.equal(JSON.stringify(s.value).includes(invite.secret),false);
 }
 a.equal(calls,2);
});
test('HTTP service failure redacts secret and denies on throttling',async()=>{
 const origins=C.originSet(['https://mesa-pirata.web.app']);let s=res();
 await C.handler({origins,allow:()=>false,issueToken:()=>{throw Error('must not call')}})(req({convite:invite.secret}),s);a.equal(s.code,429);
 s=res();await C.handler({origins,allow:()=>true,issueToken:()=>{throw Error(invite.secret)}})(req({convite:invite.secret}),s);a.equal(s.code,503);a.equal(JSON.stringify(s.value).includes(invite.secret),false);
});
