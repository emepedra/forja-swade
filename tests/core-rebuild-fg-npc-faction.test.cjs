'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),crypto=require('node:crypto'),{customToken}=require('./link-auth-fixture.cjs');
const enabled=process.env.MESA_CORE_PHYSICAL_DEMO==='1',room='b'.repeat(32),ns='demo-forja-naval-default-rtdb';
test('faction master NPC demo: somente friend/foe; jogador não escreve',{skip:!enabled},async()=>{
 const tok=async uid=>{let r=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=demo-key',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:customToken(uid),returnSecureToken:true})});a.equal(r.status,200);return(await r.json()).idToken};
 const [gm,p]=await Promise.all([tok('bridge-owner'),tok('mp-link-'+'a'.repeat(32))]);const id=crypto.randomBytes(16).toString('hex'),nid=crypto.randomBytes(16).toString('hex'),path='forjaNaval/master/'+room+'/scenes/'+id,stamp={'.sv':'timestamp'};
 function put(suffix,body,auth){return fetch('http://127.0.0.1:9000/'+path+suffix+'.json?ns='+ns+'&auth='+auth,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})}
 const npc={name:'Fixture sem fila',wild:false,count:1,attrs:{agility:6,smarts:6,spirit:6,strength:6,vigor:6},at:stamp,faction:'friend'};
 const scene={name:'Fixture de ACL (sem go)',at:stamp,npcs:{[nid]:npc}};
 try{await a.doesNotReject(async()=>{const res=await put('',scene,gm);a.equal(res.status,200,await res.text())});
 const fo=await put('/npcs/'+nid+'/faction','foe',gm);a.equal(fo.status,200);
 for(const [f,t] of [['neutral',gm],['player',gm],['friend',p]]){const res=await put('/npcs/'+nid+'/faction',f,t);a.ok([401,403].includes(res.status),await res.text())}
 }finally{await put('',null,gm)}
});
