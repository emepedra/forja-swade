'use strict';
const {onRequest}=require('firebase-functions/v2/https');
const {initializeApp,applicationDefault}=require('firebase-admin/app');
const {getAuth}=require('firebase-admin/auth');
const {createDb}=require('./db-rest.cjs'),{createStore}=require('./store.cjs'),{handler,originSet}=require('./http.cjs');
const env=n=>process.env[n]||'';
const runtimeSA=env('MP_RUNTIME_SA')||'mesa-pirata-link-runtime@arcane-focus-e6e0c.iam.gserviceaccount.com';
let proxy;
function services(){
 if(proxy)return proxy;
 const signer=env('MP_SIGNER_EMAIL'),projectId=env('MP_PROJECT_ID')||env('GCLOUD_PROJECT');
 if(!signer||!projectId)throw Error('Missing signer configuration');
 const auth=getAuth(initializeApp({credential:applicationDefault(),serviceAccountId:signer,projectId},'mesa-pirata-profiles'));
 const mint=(uid,claim)=>auth.createCustomToken(uid,claim);
 proxy=createStore({...createDb({databaseURL:env('MP_DATABASE_URL'),apiKey:env('MP_WEB_API_KEY'),mint}),sign:mint,verifyIdentity:t=>auth.verifyIdToken(t)});
 return proxy;
}
const origins=originSet(['https://mesa-pirata.web.app',...env('MP_ALLOWED_ORIGINS').split(',').map(x=>x.trim()).filter(Boolean)]);
const facade={};for(const name of ['readDirectory','readOwner','readMasterHash','readRecord','readGrant','sign','verifyIdentity','createPlayerAtomic','setPasswordCAS','setMasterPasswordCAS','renamePlayerAtomic','deleteRevokedProfileAtomic'])facade[name]=(...args)=>services()[name](...args);
exports.mesaPirataProfiles=onRequest({region:'us-central1',serviceAccount:runtimeSA,minInstances:0,maxInstances:1,invoker:'public',concurrency:20,timeoutSeconds:60,memory:'256MiB',cors:false},handler({origins,services:facade}));
