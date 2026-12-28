'use strict';
const {test,after}=require('node:test'),a=require('node:assert/strict');
const firebase=require('firebase/compat/app').default||require('firebase/compat/app');require('firebase/compat/auth');require('firebase/compat/database');require('firebase/compat/storage');
const {customToken}=require('./link-auth-fixture.cjs'),N=require('../naval/sync.js'),M=require('../naval/model.js').createModel(require('../naval/catalog.json'));
const NS='demo-forja-naval-default-rtdb',ROOM='f'.repeat(32),apps=[];
const admin=async(path,body)=>{let r=await fetch('http://127.0.0.1:9000/'+path+'.json?ns='+NS,{method:'PUT',headers:{Authorization:'Bearer owner'},body:JSON.stringify(body)});a.equal(r.status,200)};
async function login(name,claim=true,google=false){
 const app=firebase.initializeApp({apiKey:'demo-key',projectId:'demo-forja-naval',databaseURL:'http://127.0.0.1:9000?ns='+NS,storageBucket:'demo-forja-naval.appspot.com'},name+Math.random());apps.push(app);
 const auth=app.auth(),db=app.database(),storage=app.storage();auth.useEmulator('http://127.0.0.1:9099',{disableWarnings:true});storage.useEmulator('127.0.0.1',9199);
 const result=google?await auth.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(JSON.stringify({sub:name,email:name+'@example.test',email_verified:true}))):await auth.signInWithCustomToken(customToken(name,claim));
 return {uid:result.user.uid,user:result.user,db,storage};
}
const blocked=p=>a.rejects(p,e=>/permission|unauthori[sz]ed/i.test(e.code||e.message));
const ref=(x,tail='rooms/'+ROOM)=>x.db.ref('forjaNaval/'+tail);
after(()=>Promise.all(apps.map(x=>x.delete())));
test('somente custom claim + dono ou role; revogacao bloqueia banco',async()=>{
 const owner=await login('link-owner'),gm=await login('link-gm'),player=await login('link-player'),outside=await login('link-outside'),wrong=await login('wrong',false),google=await login('old-google',false,true);
 a.equal(await N.isLinkUser(owner.user),true);a.equal(await N.isLinkUser(wrong.user),false);a.equal(await N.isLinkUser(google.user),false);
 const grant=(role,name)=>({role,name,email:''});
 await admin('forjaNaval',{ownerLinkUid:owner.uid,ownerReady:true,ownerEmail:google.user.email,access:{[gm.uid]:grant('manager','Mestre'),[player.uid]:grant('player','Jogador'),[wrong.uid]:grant('player','Errado'),[google.uid]:grant('manager','Antigo')},rooms:{[ROOM]:{ship:M.initial('escuna')}}});
 a.ok((await ref(owner).once('value')).exists());a.ok((await ref(gm).once('value')).exists());a.ok((await ref(player).once('value')).exists());
 await blocked(ref(outside).once('value'));await blocked(ref(wrong).once('value'));await blocked(ref(google).once('value'));
 await blocked(ref(player,'ownerLinkUid').set(player.uid));await blocked(ref(owner,'ownerLinkUid').set(player.uid));await blocked(ref(player,'access/'+player.uid).set(grant('manager','Jogador')));
 await blocked(ref(gm,'access/'+outside.uid).set(grant('player','Novo')));await blocked(ref(owner,'access/'+outside.uid).set(grant('player','Novo')));
 await ref(owner,'access/'+player.uid).set(grant('manager','Jogador'));
 await ref(owner,'access/'+player.uid).remove();await blocked(ref(player).once('value'));
 const img='forjaNaval/'+ROOM+'/'+('a'.repeat(32))+'.jpg';
 // Storage valida claim, nao consegue consultar RTDB; credenciais revogadas devem perder claim.
 await owner.storage.ref(img).put(new Uint8Array([1,2,3]),{contentType:'image/jpeg'});
 await blocked(wrong.storage.ref(img).getMetadata());await blocked(google.storage.ref(img).getMetadata());
 await owner.storage.ref(img).delete();
});
