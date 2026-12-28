'use strict';
// Manual physical test ONLY, never packaged. Requires running Auth+RTDB Emulator demo.
// Run only after explicit authorization, with older test bridge stopped and FG test campaign prepared.
const a=require('node:assert/strict'),path=require('node:path'),{createBridge}=require('../naval/fg/ponte.cjs'),{customToken}=require('./link-auth-fixture.cjs'),M=require('../naval/model.js').createModel(require('../naval/catalog.json'));
const NS='demo-forja-naval-default-rtdb',ROOM='b'.repeat(32),config={apiKey:'demo-key',authDomain:'demo-forja-naval.firebaseapp.com',projectId:'demo-forja-naval',databaseURL:'https://'+NS+'.firebaseio.com',storageBucket:'demo-forja-naval.appspot.com'};
const flags=process.argv.slice(2);a.deepEqual(flags,['--demo-confirmado'],'Uso manual exige --demo-confirmado (emulador somente)');
const admin=(p,data)=>fetch('http://127.0.0.1:9000/'+p+'.json?ns='+NS,{method:'PUT',headers:{Authorization:'Bearer owner'},body:JSON.stringify(data),signal:AbortSignal.timeout(3000)}).then(r=>a.equal(r.status,200));
(async()=>{
 // Auth health check. Local endpoint and demo namespace are fixed; no production service can be consulted.
 const authHealth=await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-forja-naval/config',{signal:AbortSignal.timeout(3000)});a.equal(authHealth.status,200);
 const b=createBridge({setup:{mode:'campaign',config,emulator:true},vendor:path.resolve(__dirname,'../firebase-public/naval/vendor'),profileLogin:async body=>body.senha==='senha-ficticia'?{status:200,data:{token:customToken('bridge-owner')}}:{status:401,data:{error:'invalid_credentials'}}});
 await new Promise((r,reject)=>b.server.once('error',reject).listen(47841,'127.0.0.1',r));
 try{await admin('forjaNaval',{ownerLinkUid:'bridge-owner',ownerReady:true,campaignRoom:ROOM,rooms:{[ROOM]:{ship:M.initial('escuna')}}});}
 catch(e){b.server.closeAllConnections();b.server.close();throw e}
 console.log('ENSAIO DEMO A14, sem Firebase real. Abra http://localhost:47841/ e use a senha fictícia do roteiro. Código de sessão só no chat FG.');
 const close=()=>{b.server.closeAllConnections();b.server.close(()=>process.exit(0))};process.once('SIGINT',close);process.once('SIGTERM',close);
})().catch(e=>{console.error('Ensaio indisponível: '+e.message);process.exitCode=1});
