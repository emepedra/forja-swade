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
 assert.equal(process.env.FIREBASE_DATABASE_EMULATOR_HOST,host);assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST,auth);
 assert.equal(JSON.parse(process.env.FIREBASE_CONFIG).projectId,'demo-core-servicos');
 const model=Model.createModel(catalog),clock=()=>({sessionId:sid,at:Date.now()});
 await rest('forjaNaval','PUT',{campaignRoom:room,ownerLinkUid:'dono-sintetico',ownerReady:true,access:{[uid]:{role:'player',name:'Teste',email:''}},rooms:{[room]:{ship:model.initial('escuna'),bridge:clock()}}});
 const app=await createServer({root,configFile:false,logLevel:'error',server:{host:'127.0.0.1',port:0,fs:{allow:[resolve(root,'..')]}},plugins:[{name:'somente-demo-local',configureServer(vite){vite.middlewares.use(async(req,res,next)=>{
  const path=req.url?.split('?')[0];
  if(path==='/teste'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>Integração sintética</title>');return}
  if(/^\/naval\/vendor\/firebase-(app|auth|database|storage)-compat\.js$/.test(path)){res.setHeader('Content-Type','application/javascript');res.end(await readFile(resolve(root,'node_modules/firebase',path.split('/').at(-1))));return}
  if(path==='/api/mesa-pirata/acesso'){res.setHeader('Content-Type','application/json');if(req.method==='GET'){res.end(JSON.stringify({perfis:[{id:uid,name:'Teste'}]}));return}let data='';for await(const chunk of req)data+=chunk;const p=JSON.parse(data);if(p.acao==='login'&&p.perfil===uid){res.end(JSON.stringify({token:fixture.customToken(uid)}));return}res.statusCode=400;res.end('{}');return}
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
 const first=await submitAndAck({sheet});const d=await q('draft');assert.equal(d.data.editing,true);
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
 await rest('forjaNaval/access/'+uid,'DELETE');assert.ok(!(await q('session')).data);
});
