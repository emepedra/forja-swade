// Executar somente via firebase emulators:exec --project demo-core-servicos --only auth,database.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from 'playwright';
import fixture from '../../tests/link-auth-fixture.cjs';
import Model from '../../naval/model.js';
import catalog from '../../naval/catalog.json' with {type:'json'};

const ns='demo-core-servicos-default-rtdb',host='127.0.0.1:9000',auth='127.0.0.1:9099',enabled=process.env.CORE_SERVICES_DEMO==='1';
const root=fileURLToPath(new URL('../',import.meta.url)),uid='mp-link-'+'2'.repeat(32),room='7'.repeat(32),sid='4'.repeat(32),a='forjaNaval/actions/'+room+'/'+uid,s='forjaNaval/sheets/'+room+'/'+uid;
const rest=async(path,method='GET',value)=>{const r=await fetch('http://'+host+'/'+path+'.json?ns='+ns,{method,headers:{Authorization:'Bearer owner'},body:value===undefined?undefined:JSON.stringify(value)});assert.equal(r.status,200,'emulador '+path);return r.json()};
async function until(f){for(let i=0;i<120;i++){const x=await f();if(x)return x;await new Promise(r=>setTimeout(r,60))}throw Error('Tempo excedido no emulador.')}
test('Chromium → createApi → login/Auth+RTDB realmente emulados → criação, edição, progresso e reconciliação com ACK sintético da ponte',{skip:!enabled,timeout:75000},async ctx=>{
 assert.equal(process.env.FIREBASE_DATABASE_EMULATOR_HOST,host);assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST,auth);assert.equal(process.env.FIREBASE_STORAGE_EMULATOR_HOST,'127.0.0.1:9199');
 assert.equal(JSON.parse(process.env.FIREBASE_CONFIG).projectId,'demo-core-servicos');
 const model=Model.createModel(catalog),clock=()=>({sessionId:sid,at:Date.now()});
 await rest('forjaNaval','PUT',{campaignRoom:room,mediaKey:'9'.repeat(32),ownerLinkUid:'dono-sintetico',ownerReady:true,access:{[uid]:{role:'player',name:'Teste',email:''}},rooms:{[room]:{ship:model.initial('escuna'),bridge:clock()}}});
 const app=await createServer({root,configFile:false,logLevel:'error',server:{host:'127.0.0.1',port:0,fs:{allow:[resolve(root,'..')]}},plugins:[{name:'somente-demo-local',configureServer(vite){vite.middlewares.use(async(req,res,next)=>{
  const path=req.url?.split('?')[0];
  if(path==='/teste'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>Integração sintética</title>');return}
  if(/^\/naval\/vendor\/firebase-(app|auth|database|storage)-compat\.js$/.test(path)){res.setHeader('Content-Type','application/javascript');res.end(await readFile(resolve(root,'node_modules/firebase',path.split('/').at(-1))));return}
  if(path==='/api/mesa-pirata/acesso'){res.setHeader('Content-Type','application/json');if(req.method==='GET'){res.end(JSON.stringify({perfis:[{id:uid,name:'Teste'}]}));return}let data='';for await(const chunk of req)data+=chunk;const p=JSON.parse(data);if(p.acao==='login'&&(p.perfil===uid||p.perfil==='mestre')){res.end(JSON.stringify({token:fixture.customToken(p.perfil==='mestre'?'dono-sintetico':uid)}));return}res.statusCode=400;res.end('{}');return}
  next()})}}]});
 await app.listen();ctx.after(()=>app.close());const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});ctx.after(()=>browser.close());
 const page=await browser.newPage();page.on('pageerror',e=>console.error('Chromium:',e.message));const url=app.resolvedUrls.local[0];await page.goto(url+'teste');
 await page.evaluate(async({uid,ns})=>{const {createApi}=await import('/src/services/api.js');window.api=createApi({emulator:true,ackTimeoutMs:6500,config:{apiKey:'demo-core-key',projectId:'demo-core-servicos',databaseURL:'http://127.0.0.1:9000?ns='+ns,storageBucket:'demo-core-servicos.appspot.com'}})}, {uid,ns});
 const q=(kind,p)=>page.evaluate(([k,p])=>api.query(k,p),[kind,p]),cmd=(kind,p)=>page.evaluate(([k,p])=>api.command(k,p),[kind,p]);
 assert.equal((await q('profiles')).data.profiles[0].id,uid);
 const login=await cmd('login',{profileId:uid});assert.equal(login.ok,true,JSON.stringify(login));assert.equal(login.data.role,'player');
 assert.equal((await q('master')).ok,false);assert.deepEqual(await q('sheet'),{ok:true,data:null});
 const sheet=await page.evaluate(async()=>{const {openDraft,choose}=await import('/src/character/model.mjs');let x=openDraft({});for(const [name,value] of Object.entries({Agilidade:8,Astúcia:6,Espírito:6,Vigor:6}))x=choose(x,{type:'attribute',name,value}).sheet;
 for(const [name,value] of Object.entries({Lutar:8,Atirar:8,Navegar:8,Furtividade:6,Perceber:6,Persuadir:6}))x=choose(x,{type:'skill',name,value}).sheet;return {...choose(x,{type:'edge',id:'ambidestro'}).sheet,name:'Sintética'}});
 async function submitAndAck(payload,previousId,kind='submitSheet'){
  await rest('forjaNaval/rooms/'+room+'/bridge','PUT',clock());const job=cmd(kind,payload);let early=null;job.then(r=>{early=r});
  const req=await until(async()=>{if(early&&!early.ok)throw Error(JSON.stringify(early));const next=await rest(s+'/fg/coreRequest');return next?.id&&next.id!==previousId&&next});
  const before=await q('sheet');if(previousId){assert.equal(before.data?.readOnly,true);assert.ok(['Sintética','Renomeada'].includes(before.data?.sheet.name));assert.equal(before.data?.pendingRevision.id,req.id)}else assert.equal(before.pending,true);assert.equal(early,null);
  await rest(a+'/sheetReceipt','PUT',{...req,at:Date.now()});const result=await job;assert.equal(result.ok,true,JSON.stringify(result));return req;
 }
 const saved=await cmd('saveDraft',{sheet});assert.equal(saved.ok,true,JSON.stringify(saved));
 await page.evaluate(()=>localStorage.clear());const d0=(await q('draft')).data;assert.equal(d0.sheet.name,'Sintética');assert.match(d0.draftRevision,/^[a-f0-9]{32}$/);
 const upload=()=>page.evaluate(async()=>{const canvas=document.createElement('canvas');canvas.width=32;canvas.height=32;const g=canvas.getContext('2d');g.fillStyle='#114477';g.fillRect(0,0,32,32);const file=new File([await new Promise(r=>canvas.toBlob(r,'image/png'))],'sintetica.png',{type:'image/png'});return api.command('uploadPortrait',{file})});
 const pre=await upload();assert.equal(pre.ok,true,JSON.stringify(pre));assert.match(pre.data.ref,/^forjaNavalCore\//);assert.equal(await rest('forjaNaval/rooms/'+room+'/players/'+uid),null);
 const img=await page.evaluate(async()=>{const r=await api.query('portrait');return {ok:r.ok,ref:r.data?.ref,type:r.data?.blob?.type,error:r.error}});assert.equal(img.ok,true,JSON.stringify(img));assert.equal(img.ref,pre.data.ref);assert.equal(img.type,'image/jpeg');assert.equal((await q('draft')).data.draftRevision,d0.draftRevision);
 await new Promise(r=>setTimeout(r,20));const newEdit=await cmd('saveDraft',{sheet:{...sheet,concept:'Outra revisão'},draftRevision:d0.draftRevision});assert.equal(newEdit.ok,true,JSON.stringify(newEdit));assert.notEqual(newEdit.data.draftRevision,d0.draftRevision);
 assert.equal((await cmd('saveDraft',{sheet,draftRevision:d0.draftRevision})).ok,false);await page.evaluate(()=>localStorage.clear());assert.equal((await q('draft')).data.sheet.concept,'Outra revisão');
 const first=await submitAndAck({sheet,draftRevision:newEdit.data.draftRevision});const cardPhoto=await rest('forjaNaval/rooms/'+room+'/players/'+uid+'/portrait');assert.match(cardPhoto,/^forjaNaval\//);assert.equal(await rest('forjaNaval/coreDrafts/'+room+'/'+uid),null);
 const savedPhoto=await upload();assert.equal(savedPhoto.ok,true,JSON.stringify(savedPhoto));assert.notEqual(savedPhoto.data.ref,cardPhoto);
 await page.evaluate(()=>localStorage.clear());const after=await page.evaluate(async()=>{const r=await api.query('portrait');return {ok:r.ok,ref:r.data?.ref,type:r.data?.blob?.type,error:r.error}});assert.equal(after.ok,true,JSON.stringify(after));assert.equal(after.ref,savedPhoto.data.ref);const d=await q('draft');assert.equal(d.data.editing,true);
 await rest('forjaNaval/rooms/'+room+'/players/'+uid+'/wounds','PUT',2);
 const edited=await submitAndAck({sheet:{...d.data.sheet,name:'Renomeada'},id:first.characterId,revision:first.digest},first.id);
 assert.equal(edited.characterId,first.characterId);assert.notEqual(edited.digest,first.digest);assert.equal(await rest('forjaNaval/rooms/'+room+'/players/'+uid+'/wounds'),2);
 assert.equal((await q('sheet')).data.sheet.name,'Renomeada');await rest('forjaNaval/rooms/'+room+'/unlocks','PUT',{partyLevel:1});
 const advanced=await submitAndAck({choice:{kind:'reserve'},revision:edited.digest},edited.id,'levelUp');assert.equal((await q('sheet')).data.sheet.advances,1);
 assert.equal((await cmd('levelUp',{choice:{kind:'reserve'},revision:advanced.digest})).ok,false);
 const baseline=(await q('sheet')).data;const queued=cmd('submitSheet',{id:baseline.id,revision:baseline.revision,sheet:{...baseline.sheet,concept:'Segunda sessão'}});
 const waiting=await until(async()=>{const x=await rest(s+'/fg/coreRequest');return x?.id!==advanced.id&&x});const ts=await rest(s+'/fg/asked');await rest(s+'/fg/made','PUT',ts);
 const nextSid='c'.repeat(32);await rest('forjaNaval/rooms/'+room+'/bridge','PUT',{sessionId:nextSid,at:Date.now()});assert.equal((await queued).pending,true);
 await page.evaluate(([room,uid])=>localStorage.removeItem('mesa-pirata-core:draft:'+room+':'+uid),[room,uid]);
 assert.equal((await q('draft')).data.submitted.id,waiting.id);
 const checked=cmd('recheckSheet',{requestId:waiting.id});const rekey=await until(async()=>{const x=await rest(s+'/fg/coreRequest');return x?.sessionId===nextSid&&x});
 assert.equal(rekey.id,waiting.id);assert.equal(rekey.digest,waiting.digest);assert.equal(await rest(s+'/fg/asked'),ts);await rest(a+'/sheetReceipt','PUT',{...rekey,at:Date.now()});assert.equal((await checked).ok,true);
 await rest(a+'/state','PUT',{acts:[{kind:'a',item:'vigor',name:'Teste de Vigor'}],at:Date.now()});
 const roll=cmd('action',{id:'a:vigor',requestId:'teste-rolagem'});const ask=await until(()=>rest(a+'/ask'));assert.equal(ask.sessionId,nextSid);
 await rest(a+'/state/done','PUT',{id:ask.id,sessionId:sid,code:'ok'});await new Promise(r=>setTimeout(r,80));await rest(a+'/state/done','PUT',{id:ask.id,sessionId:nextSid,code:'ok'});assert.equal((await roll).ok,true);assert.equal((await cmd('action',{id:'a:vigor',requestId:'teste-rolagem'})).ok,true);assert.equal((await rest(a+'/ask')).id,ask.id);
 await rest(s+'/fields/name','PUT','Nome externo sem recibo');const snapshot=await q('sheet');assert.equal(snapshot.data.sheet.name,'Renomeada');assert.equal(snapshot.data.sheet.advances,1);assert.equal(snapshot.data.revision,waiting.digest);assert.equal(snapshot.data.readOnly,true);
 // O RTDB real valida os asks; fixture representa somente o retorno autoritativo da ponte.
 const navalRoot='forjaNaval/coreNaval/'+room,playerN=navalRoot+'/players/'+uid,masterN=navalRoot+'/master',
   na='barco-a',nb='barco-b',nRole='vigia',ships=[{id:na,name:'A'},{id:nb,name:'B'}],navview={configured:true,revision:1,sessionId:nextSid,at:Date.now(),ships,requests:[]};
 await rest('forjaNaval/rooms/'+room+'/bridge','PUT',{sessionId:nextSid,at:Date.now()});
 await rest(playerN,'PUT',navview);await rest(masterN,'PUT',{...navview,memberships:[]});
 const boarding=(await q('ship')).data;assert.equal(boarding.id,null);assert.equal(boarding.capabilities.requestShip,true);
 const job=cmd('requestShip',{shipId:na,sessionId:nextSid,revision:1}),askN=await until(()=>rest(navalRoot+'/asks/'+uid)),nr='b'.repeat(32);const request={id:nr,shipId:na,status:'pending'};
 await rest(playerN,'PUT',{...navview,revision:2,requests:[request]});await rest(masterN,'PUT',{...navview,revision:2,requests:[{...request,profileId:uid}]});
 await rest(navalRoot+'/receipts/'+uid,'PUT',{id:askN.id,sessionId:nextSid,revision:2,ok:true,code:'ok',at:Date.now()});assert.equal((await job).ok,true);assert.equal((await q('ship')).data.id,null);
 const masterLogin=await cmd('login',{profileId:'mestre',pin:'1234'});assert.equal(masterLogin.data?.role,'master');
 assert.equal((await q('master')).data.requests[0].profileId,uid);
 await rest(s+'/fields/name','PUT','Renomeada');const detail=await q('characterDetail',{id:uid});assert.equal(detail.ok,true,JSON.stringify(detail));assert.ok(detail.data.editableFields.find(f=>f.id==='name'));
 const edit={kind:'character',profileId:uid,id:detail.data.id,revision:detail.data.revision,patch:{name:'Renomeada pelo mestre',concept:'Conceito seguro'}};
 assert.equal((await cmd('masterEdit',{...edit,profileId:'mp-link-'+'8'.repeat(32)})).ok,false);assert.equal((await cmd('masterEdit',{...edit,patch:{advances:99}})).ok,false);
 const beforeMeta=await rest(s+'/fg/coreRequest'),mEdit=cmd('masterEdit',edit);const mRequest=await until(async()=>{const x=await rest(s+'/fg/coreRequest');return x?.id!==beforeMeta.id&&x});assert.equal((await q('characterDetail',{id:uid})).data.readOnly,true);
 assert.equal(await rest(s+'/meta/by'),'dono-sintetico');assert.equal(await rest(s+'/history/'+mRequest.id+'/by'),'dono-sintetico');assert.equal(await rest(s+'/fields/advances'),1);assert.equal(await rest('forjaNaval/rooms/'+room+'/players/'+uid+'/wounds'),2);
 await rest(a+'/sheetReceipt','PUT',{...mRequest,at:Date.now()});const editedMaster=await mEdit;assert.equal(editedMaster.ok,true,JSON.stringify(editedMaster));assert.equal((await q('characterDetail',{id:uid})).data.sheet.name,'Renomeada pelo mestre');
 const glob=(await q('master')).data;assert.equal(glob.capabilities.masterGlobalRelease,true);assert.equal(glob.globalReleases.find(x=>x.id==='partyLevel').value,1);
 const released=await cmd('masterRelease',{scope:'party',feature:'arcane',value:true,expectedValue:false});assert.equal(released.ok,true,JSON.stringify(released));assert.equal(await rest('forjaNaval/rooms/'+room+'/unlocks/arcane'),true);
 assert.equal((await cmd('masterRelease',{scope:'party',feature:'arcane',value:false,expectedValue:false})).ok,false);
 assert.equal((await cmd('masterRelease',{scope:'party',feature:'partyLevel',value:null,expectedValue:1})).ok,true);assert.equal(await rest('forjaNaval/rooms/'+room+'/unlocks/partyLevel'),null);
 assert.equal((await cmd('masterRelease',{scope:'party',feature:'arcane',value:false,expectedValue:true})).ok,true);assert.equal(await rest('forjaNaval/rooms/'+room+'/unlocks/arcane'),null);
 const decision=cmd('decideShipRequest',{requestId:nr,approve:true,sessionId:nextSid,revision:2});const mAsk=await until(()=>rest(navalRoot+'/masterAsk'));
 const rnpc={id:nRole,name:'Vigia',occupant:{id:'npc-1',name:'NPC sintético',kind:'npc'}},withRole=[{...ships[0],roles:[rnpc]},ships[1]];
 await rest(playerN,'PUT',{...navview,revision:3,shipId:na,ships:withRole,requests:[]});await rest(masterN,'PUT',{...navview,revision:3,ships:withRole,memberships:[{profileId:uid,shipId:na}]});
 await rest(navalRoot+'/masterReceipt','PUT',{id:mAsk.id,sessionId:nextSid,revision:3,ok:true,code:'ok',at:Date.now()});assert.equal((await decision).ok,true);
 assert.equal((await cmd('login',{profileId:uid})).ok,true);assert.equal((await q('ship')).data.id,na);
 assert.equal((await cmd('masterRelease',{scope:'party',feature:'arcane',value:true,expectedValue:false})).ok,false);assert.equal(await rest('forjaNaval/rooms/'+room+'/unlocks/arcane'),null);
 const role=cmd('selectRole',{shipId:na,roleId:nRole,sessionId:nextSid,revision:3}),rAsk=await until(async()=>{const x=await rest(navalRoot+'/asks/'+uid);return x?.id!==askN.id&&x});
 await rest(playerN,'PUT',{...navview,revision:4,shipId:na,ships:[{...ships[0],roles:[{...rnpc,occupant:{id:uid,name:'Teste',kind:'player'}}]},ships[1]],requests:[]});
 await rest(navalRoot+'/receipts/'+uid,'PUT',{id:rAsk.id,sessionId:nextSid,revision:4,ok:true,code:'ok',at:Date.now()});assert.equal((await role).ok,true);assert.equal((await q('ship')).data.myRoleId,nRole);
 assert.equal((await cmd('selectRole',{shipId:na,roleId:nRole,sessionId:nextSid,revision:3})).ok,false);
 await rest('forjaNaval/access/'+uid,'DELETE');assert.ok(!(await q('session')).data);
});
