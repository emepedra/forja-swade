'use strict';
// Host físico: somente projeto demo, emuladores locais e PIN sintético.
// Nunca empacotar este script. Sem acesso à configuração web real ou arquivos de campanha.
const a=require('node:assert/strict'),path=require('node:path'),{createBridge}=require('../naval/fg/ponte.cjs'),{customToken}=require('./link-auth-fixture.cjs');
const M=require('../naval/model.js').createModel(require('../naval/catalog.json'));
const project='demo-forja-naval',ns=project+'-default-rtdb',room='b'.repeat(32),gm='bridge-owner',players={p:'mp-link-'+'a'.repeat(32),q:'mp-link-'+'c'.repeat(32)};
const config={apiKey:'demo-key',authDomain:project+'.firebaseapp.com',projectId:project,databaseURL:'https://'+ns+'.firebaseio.com',storageBucket:project+'.appspot.com'};
const fixture={ownerLinkUid:gm,ownerReady:true,campaignRoom:room,mediaKey:'d'.repeat(32),access:{[players.p]:{role:'player',name:'Tripulante Alfa',email:''},[players.q]:{role:'player',name:'Tripulante Beta',email:''}},rooms:{[room]:{ship:M.initial('escuna'),players:{[players.p]:M.serializePlayer({name:'Tripulante Alfa',wealth:6,wounds:0,maxWounds:3,portrait:''}),[players.q]:M.serializePlayer({name:'Tripulante Beta',wealth:6,wounds:0,maxWounds:3,portrait:''})}}}};
async function checked(u,opts){const r=await fetch(u,{...opts,signal:AbortSignal.timeout(3000)});a.equal(r.status,200,await r.clone().text());return r}
(async()=>{
 const reconnect=process.argv.includes('--map-reconnect');
 a.deepEqual(process.argv.slice(2),reconnect?['--demo-confirmado','--map-reconnect']:['--demo-confirmado'],'A execução exige --demo-confirmado (emulador somente)');
 const fgDataDir=reconnect?process.env.MP_MAP_DATA:undefined,campaignName=reconnect?process.env.MP_MAP_CAMPAIGN:undefined;
 if(reconnect){a.equal(campaignName,'Testing Grounds 2 SWAE - Pedra');a.ok(fgDataDir&&require('node:fs').existsSync(path.join(fgDataDir,'campaigns',campaignName,'db.xml')));}

 await checked('http://127.0.0.1:9099/emulator/v1/projects/'+project+'/config');
 // Verifique primeiro que o namespace demo existe apenas no endpoint local e que o Firebase Auth emulado responde.
 await checked('http://127.0.0.1:9000/forjaNaval.json?ns='+ns,{headers:{Authorization:'Bearer owner'}});
 const b=createBridge({setup:{mode:'campaign',config,emulator:true},vendor:path.resolve(__dirname,'../core-ui/dist/naval/vendor'),enableNavalCore:true,fgDataDir,campaignName,profileLogin:async body=>body.senha==='1234'?{status:200,data:{token:customToken(gm)}}:{status:401,data:{error:'invalid_credentials'}}});
 await new Promise((r,reject)=>b.server.once('error',reject).listen(47841,'127.0.0.1',r));
 try{
   if(reconnect){const v=await (await checked('http://127.0.0.1:9000/forjaNaval.json?ns='+ns,{headers:{Authorization:'Bearer owner'}})).json();a.equal(v.ownerLinkUid,gm);a.equal(v.campaignRoom,room);a.ok(v.sheets?.[room]?.[players.p]?.fields?.characterId);console.log('Reconexão de mapa; estado demo preservado.');}
   else await checked('http://127.0.0.1:9000/forjaNaval.json?ns='+ns,{method:'PUT',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify(fixture)});
 }
 catch(e){b.server.closeAllConnections();b.server.close();throw e}
 console.log('RC FISICO DEMO: painel http://localhost:47841/; projeto demo-forja-naval, Auth 9099, RTDB 9000, Storage 9199. NaviosCore habilitado só após host configurar. Esperando FG descartável.');
 const close=()=>{b.server.closeAllConnections();b.server.close(()=>process.exit(0))};process.once('SIGINT',close);process.once('SIGTERM',close);
})().catch(e=>{console.error('Ensaio indisponível: '+e.message);process.exitCode=1});
