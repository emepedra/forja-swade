'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),C=require('./contract.cjs'),{createStore}=require('./store.cjs'),{handler,originSet}=require('./http.cjs');
const uid1='mp-link-'+'1'.repeat(32),uid2='mp-link-'+'2'.repeat(32);
function fake(){
 let state={directory:{},records:{},names:{}},v=0;const grants={},writes=[];
 const ops={
 read:async(path,etag)=>{let value=path==='profileAuth'?state:path==='profileAuth/directory'?state.directory:path==='ownerLinkUid'?'dono':path==='profileMasterPassword'?null:path.startsWith('profileAuth/records/')?state.records[path.split('/').at(-1)]:path.startsWith('access/')?grants[path.split('/').at(-1)]:null;return {value:structuredClone(value),etag:etag?String(v):undefined}},
 cas:async(path,tag,next)=>{if(path!=='profileAuth'||tag!==String(v))return false;state=structuredClone(next);v++;writes.push('cas');return true},
 finalize:async id=>{const r=state.records[id],d=state.directory[id];if(!r?.pendingGrant||grants[id])throw Error('denied');r.active=true;delete r.pendingGrant;d.active=true;grants[id]={role:'player',name:d.name,email:''};v++;writes.push('finalize')},
 renameGrant:async(id,name)=>{if(grants[id])grants[id].name=name},sign:async id=>'demo-'+id,verifyIdentity:async()=>null
 };return {grants,writes,store:createStore(ops)};
}
test('CAS prevents duplicate names even concurrently and never resurrects revoked active grant',async()=>{
 const {store,grants,writes}=fake(),n=C.nameInput('João');
 const results=await Promise.all([store.createPlayerAtomic({...n,uid:uid1}),store.createPlayerAtomic({...n,uid:uid2})]);
 a.equal(results.filter(r=>r.created).length,1);a.equal(results.filter(r=>r.existing).length,1);
 const id=results.find(r=>r.created).created;a.equal(results.find(r=>r.existing).existing,id);a.equal(writes.filter(x=>x==='finalize').length,1);
 delete grants[id];
 const dup=await store.createPlayerAtomic({...n,uid:uid2});a.equal(dup.existing,id);a.equal(grants[id],undefined);
});
test('rename preserves UID, releases old name, denies collision; concurrent password CAS only one wins',async()=>{
 const {store}=fake();await store.createPlayerAtomic({...C.nameInput('Ana'),uid:uid1});await store.createPlayerAtomic({...C.nameInput('Beto'),uid:uid2});
 a.deepEqual(await store.renamePlayerAtomic(uid1,C.nameInput('Beto')),{existing:uid2});
 a.deepEqual(await store.renamePlayerAtomic(uid1,C.nameInput('Ana Nova')),{renamed:true});a.equal((await store.readDirectory())[uid1].name,'Ana Nova');
 const p=await Promise.all([store.setPasswordCAS(uid1,null,'h1'),store.setPasswordCAS(uid1,null,'h2')]);a.equal(p.filter(Boolean).length,1);
});
function req(method,body,{auth,origin='https://mesa-pirata.web.app'}={}){return {method,body,ip:'fake-ip',rawBody:Buffer.alloc(100),get:n=>n==='origin'?origin:n==='authorization'?auth:undefined,is:()=>true}}
function res(){return {headers:{},code:0,value:null,set(k,v){this.headers[k]=v;return this},status(v){this.code=v;return this},json(v){this.value=v;return this},end(){return this}}}
test('HTTP GET exposes only list; POST fixed action, authenticated own protection rejects fake token and no-store',async()=>{
 const {store}=fake();await store.createPlayerAtomic({...C.nameInput('Ana'),uid:uid1});
 const h=handler({services:store,origins:originSet(['https://mesa-pirata.web.app']),allow:()=>true});
 for(const [r,code] of [[req('GET'),200],[req('POST',{acao:'login',perfil:uid1}),200],[req('POST',{acao:'login',perfil:'mestre'}),401],[req('POST',{acao:'proteger',senha:'senha-segura'}),403],[req('POST',{acao:'criar',nome:'Ana'}),409],[req('POST',{acao:'unknown'}),400]]){
  const s=res();await h(r,s);a.equal(s.code,code);a.match(s.headers['Cache-Control'],/no-store/);if(r.method==='GET')a.deepEqual(s.value,{perfis:[{id:'mestre',name:'Mestre'},{id:uid1,name:'Ana'}]});
 }
 const s=res();await h(req('GET',{}, {origin:'https://evil.example'}),s);a.equal(s.code,403);
});
