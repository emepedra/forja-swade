'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const project='demo-core-proof',ns=project+'-default-rtdb',room='a'.repeat(32),request={id:'b'.repeat(32),sessionId:'c'.repeat(32),characterId:'d'.repeat(32),digest:'e'.repeat(64)};
const run=process.env.MESA_CORE_RULES_EMULATOR==='1';
const signed=uid=>{let now=Math.floor(Date.now()/1000),enc=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
 return enc({alg:'none',typ:'JWT'})+'.'+enc({iss:'demo@'+project+'.iam.gserviceaccount.com',sub:'demo@'+project+'.iam.gserviceaccount.com',aud:'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',uid,claims:{mesaPirataLink:true},iat:now,exp:now+3600})+'.fixture'};
async function token(uid){const r=await fetch('http://127.0.0.1:19499/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=demo-key',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:signed(uid),returnSecureToken:true})});a.equal(r.status,200);return(await r.json()).idToken}
async function db(path,{method='GET',body,auth,admin=false}={}){
 const u=new URL('http://127.0.0.1:19400/forjaNaval/'+path+'.json');u.searchParams.set('ns',ns);if(auth)u.searchParams.set('auth',auth);
 const r=await fetch(u,{method,headers:{'Content-Type':'application/json',...(admin?{Authorization:'Bearer owner'}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});return r.status;
}
test('emulador: só mestre publica pulso e recibo, sessão fresca e mesma requisição; sem permissão cruzada', {skip:!run&&'execute no emulador demo-core-proof'},async()=>{
 const m=await token('m'),p=await token('p'),q=await token('q'),roomBase='rooms/'+room+'/',sheet='sheets/'+room+'/p',proof='actions/'+room+'/p/sheetReceipt';
 const put=(path,body,auth)=>db(path,{method:'PUT',body,auth}),seed=(path,body)=>db(path,{method:'PUT',body,admin:true}),denied=c=>a.ok([401,403].includes(c),'expected denial; got '+c);
 await seed('ownerLinkUid','m');await seed('access/p',{role:'player',name:'P',email:''});await seed('access/q',{role:'player',name:'Q',email:''});await seed(roomBase+'ship',{name:'Sintético'});
 const beat={sessionId:request.sessionId,at:Date.now()};
 denied(await put(roomBase+'bridge',beat,p));a.equal(await put(roomBase+'bridge',beat,m),200);a.equal(await db(roomBase+'bridge',{auth:p}),200);
 denied(await put(roomBase+'bridge',{...beat,at:Date.now()-60000},m));denied(await put(roomBase+'bridge',{...beat,pin:'never'},m));
 const state='actions/'+room+'/p/state',done={id:'1234abcd',code:'ok',sessionId:beat.sessionId,roll:{total:8,outcome:'raise'}};
 const result={at:Date.now(),done};
 a.equal(await put(state,result,m),200);a.equal(await db(state,{auth:p}),200);
 denied(await db(state,{auth:q}));denied(await put(state,result,p));
 denied(await put(state,{...result,done:{...done,roll:{...done.roll,parry:5}}},m));
 const fields={characterId:request.characterId,name:'Teste',attrs:{Vigor:4},skills:{Lutar:1}},meta={at:Date.now(),by:'p',active:true};
 await seed(sheet,null);
 a.equal(await put(sheet,{fields,meta,fg:{coreRequest:request,asked:Date.now(),requestedCharacterId:request.characterId}},p),200);
 denied(await put(sheet+'/fg/coreRequest',request,q));denied(await put(sheet+'/fg/coreRequest',{...request,sessionId:'a'.repeat(32)},p));a.equal(await put(sheet+'/fg/coreRequest',request,p),200);
 const receipt={...request,at:Date.now()};denied(await put(proof,receipt,p));denied(await put(proof,{...receipt,digest:'a'.repeat(64)},m));
 a.equal(await put(proof,receipt,m),200);a.equal(await db(proof,{auth:p}),200);denied(await db(proof,{auth:q}));
 await seed(roomBase+'bridge',{...beat,at:Date.now()-20000});denied(await put(proof,{...receipt,at:Date.now()},m));
 await seed(roomBase+'bridge',{...beat,sessionId:'a'.repeat(32),at:Date.now()});denied(await put(proof,{...receipt,at:Date.now()},m));
});
test('progresso Core: mestre libera, limite prevalece, +1 e revisão únicos ligados ao último recibo e ficha', {skip:!run&&'execute no emulador'},async()=>{
 const r='6'.repeat(32),m=await token('m'),p=await token('p'),sheet='sheets/'+r+'/p',base='rooms/'+r+'/',ack='actions/'+r+'/p/sheetReceipt';
 const seed=(path,body)=>db(path,{method:'PUT',body,admin:true}),put=(path,body,auth)=>db(path,{method:'PUT',body,auth}),deny=c=>a.ok([401,403].includes(c),'expected denial; got '+c);
 await seed('ownerLinkUid','m');await seed('access/p',{role:'player',name:'P',email:''});
 await seed(base+'ship',{name:'Teste'});await seed(base+'bridge',{at:Date.now(),sessionId:request.sessionId});await seed(base+'unlocks',null);await seed(ack,null);
 const s={fields:{phase:'play',characterId:request.characterId,name:'P',attrs:{Vigor:4},skills:{Lutar:4},advances:0},meta:{active:true,by:'p',at:Date.now()},fg:{coreRequest:request}};
 await seed(sheet,s);
 const id='7'.repeat(32),next={...s,fields:{...s.fields,advances:1,progressRevision:id,advanceLog:{1:'evento sintético'}},fg:{coreRequest:{...request,id,digest:'8'.repeat(64)}}};
 deny(await put(sheet,next,p));a.equal(await put(base+'unlocks/levelUp',true,m),200);deny(await put(sheet,next,p)); // sem recibo anterior
 a.equal(await put(ack,{...request,at:Date.now()},m),200);
 deny(await put(sheet,{...next,fields:{...next.fields,progressRevision:'1'.repeat(32)}},p));deny(await put(sheet,{...next,fields:{...next.fields,advances:2}},p));
 a.equal(await put(base+'unlocks/partyLevel',0,m),200);deny(await put(sheet,next,p));deny(await put(base+'unlocks/partyLevel',2,p));
 a.equal(await put(base+'unlocks/partyLevel',1,m),200);a.equal(await put(sheet,next,p),200);
 const next2={...next,fields:{...next.fields,advances:2,progressRevision:'9'.repeat(32)},fg:{coreRequest:{...request,id:'9'.repeat(32)}}};
 deny(await put(sheet,next2,p)); // teto da party e ainda sem recibo do primeiro avanço
});
