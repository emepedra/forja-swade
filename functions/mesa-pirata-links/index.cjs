'use strict';
// Candidate only. Do not deploy before the user approves cost/IAM/rules.
const {onRequest}=require('firebase-functions/v2/https');
const {initializeApp,applicationDefault}=require('firebase-admin/app');
const {getDatabase}=require('firebase-admin/database');
const {getAuth}=require('firebase-admin/auth');
const C=require('./contract.cjs');
const env=name=>process.env[name]||'';
const runtimeSA=env('MP_RUNTIME_SA');if(!runtimeSA)throw Error('MP_RUNTIME_SA required for dedicated identity');
let services;
function getServices(){
 if(services)return services;
 const databaseURL=env('MP_DATABASE_URL'), signer=env('MP_SIGNER_EMAIL');
 if(!databaseURL||!signer)throw Error('Missing issuer configuration');
 const appOptions={credential:applicationDefault(),databaseURL,serviceAccountId:signer};
 const scoped=initializeApp({...appOptions,databaseAuthVariableOverride:{uid:'__mesa_pirata_link_issuer'}},'mp-scoped-reader');
 const authApp=initializeApp(appOptions,'mp-signer');
 const root=getDatabase(scoped).ref('forjaNaval');
 const get=async path=>(await root.child(path).once('value')).val();
 services={
  readInvite: h=>C.HASH.test(h)?get('linkInvites/'+h):null,
  readOwner:()=>get('ownerLinkUid'),
  readGrant: uid=>C.UID.test(uid)?get('access/'+uid):null,
  sign:(uid,claims)=>getAuth(authApp).createCustomToken(uid,claims)
 };
 return services;
}
const origins=C.originSet(['https://mesa-pirata.web.app',...env('MP_ALLOWED_ORIGINS').split(',').map(x=>x.trim()).filter(Boolean)]);
exports.mesaPirataLinkIssuer=onRequest({serviceAccount:runtimeSA,minInstances:0,maxInstances:2,concurrency:10,timeoutSeconds:10,memory:'256MiB',cors:false},C.handler({origins,issueToken:body=>C.issue(body,getServices())}));
