// Encadeamento completo em emuladores isolados, sem escrever nenhum ACK pelo teste.
// O host FG é simulado por Fengari, executando o Lua da extensão; não é o aplicativo FG físico.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import Bridge from '../../naval/fg/ponte.cjs';
import FG from '../../tests/fg-simulado.cjs';
import fixture from '../../tests/link-auth-fixture.cjs';
import Model from '../../naval/model.js';
import catalog from '../../naval/catalog.json' with {type:'json'};
const project='demo-core-proof',ns=project+'-default-rtdb',root=fileURLToPath(new URL('../',import.meta.url));
const host='127.0.0.1:19400',auth='127.0.0.1:19499',room='5'.repeat(32),uid='mp-link-'+'6'.repeat(32),gm='core-integrated-master';
const rp='forjaNaval/rooms/'+room,sp='forjaNaval/sheets/'+room+'/'+uid,ap='forjaNaval/actions/'+room+'/'+uid;
const base=Model.createModel(catalog);
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label){for(let i=0;i<140;i++){const v=await fn();if(v)return v;await pause(125)}throw Error('Sem confirmação: '+label)}
async function admin(path,value){const res=await fetch('http://'+host+'/'+path+'.json?ns='+ns,{method:value===undefined?'GET':'PUT',headers:{Authorization:'Bearer owner'},body:value===undefined?undefined:JSON.stringify(value)});assert.equal(res.status,200,path);return res.json()}
const patch=s=>s.replace('127.0.0.1:9099','127.0.0.1:19499').replace("'127.0.0.1',9000","'127.0.0.1',19400").replace("'127.0.0.1',9199","'127.0.0.1',19419");
const config={apiKey:'demo-key',authDomain:project+'.firebaseapp.com',projectId:project,databaseURL:'https://'+ns+'.firebaseio.com',storageBucket:project+'.appspot.com'};
test('App/Core real + Auth/RTDB Emulator + painel do host real + Lua: confirmação e revisão da mesma ficha',{skip:process.env.MESA_CORE_FULL_DEMO!=='1',timeout:120000},async t=>{
 assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST,auth);assert.equal(process.env.FIREBASE_DATABASE_EMULATOR_HOST,host);
 assert.equal(JSON.parse(process.env.FIREBASE_CONFIG).projectId,project);
 // Dados de preparação sintéticos; jamais semear recibo, pulso, estado de ação ou ficha.
 await admin('forjaNaval',{campaignRoom:room,mediaKey:'9'.repeat(32),ownerLinkUid:gm,ownerReady:true,access:{[uid]:{role:'player',name:'Jogador integrado',email:''}},rooms:{[room]:{ship:base.initial('escuna')}}});
 const vendor=process.env.MESA_CORE_VENDOR||resolve(root,'../..','mesa-fg/firebase-public/naval/vendor');
 const bridge=Bridge.createBridge({setup:{mode:'campaign',config,emulator:true},vendor,hold:90,limit:400});
 await new Promise(r=>bridge.server.listen(0,'127.0.0.1',r));const port=bridge.server.address().port;
 const source=resolve(root,'entry-integrated-browser.jsx').replaceAll('\\','/');
 const entry=`import React from 'react';import{createRoot}from'react-dom/client';import App from '/src/App.jsx';import{createApi}from'/src/services/api.js';import '/src/styles.css';window.api=createApi({emulator:true,ackTimeoutMs:28000,config:${JSON.stringify(config)}});createRoot(document.getElementById('root')).render(<App api={window.api}/>);`;
 const vite=await createServer({root,configFile:false,esbuild:{jsx:'automatic'},resolve:{dedupe:['react','react-dom']},optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime']},logLevel:'error',server:{host:'127.0.0.1',port:0,fs:{allow:[resolve(root,'..')]}},plugins:[{name:'core-local-proof',enforce:'pre',resolveId(id){if(id==='/entry-integrated-browser.jsx')return source},load(id){if(id===source)return entry},configureServer(s){s.middlewares.use(async(req,res,next)=>{
  const p=req.url?.split('?')[0];
  if(p==='/proof'){res.setHeader('Content-Type','text/html');res.end('<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/entry-integrated-browser.jsx"></script>');return}
  if(/^\/naval\/vendor\/firebase-(app|auth|database|storage)-compat\.js$/.test(p)){res.setHeader('Content-Type','application/javascript');res.end(await readFile(resolve(root,'node_modules/firebase',p.split('/').at(-1))));return}
  if(p==='/api/mesa-pirata/acesso'){res.setHeader('Content-Type','application/json');if(req.method==='GET'){res.end(JSON.stringify({perfis:[{id:uid,name:'Jogador integrado'}]}));return}let body='';for await(const c of req)body+=c;const data=JSON.parse(body);if(data.acao==='login'&&data.perfil===uid){res.end(JSON.stringify({token:fixture.customToken(uid)}));return}res.statusCode=400;res.end('{}');return}
  next()})}}]});
 await vite.listen();const browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{}),panel=await browser.newPage(),player=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];let going=true,loop;
 t.after(async()=>{going=false;if(loop)await loop.catch(()=>{});await browser.close();await vite.close();bridge.server.closeAllConnections();bridge.server.close()});
 for(const page of [panel,player]) {
  page.on('pageerror',e=>errors.push([page===panel?'painel':'jogador',e.stack||e.message]));
  await page.route('**/*',async route=>{const url=new URL(route.request().url());if(!['localhost','127.0.0.1'].includes(url.hostname))return route.abort();
   if(url.pathname==='/sync.js'){return route.fulfill({contentType:'text/javascript',body:patch(await readFile(resolve(root,'../naval/sync.js'),'utf8'))})}
   if(url.pathname.endsWith('/naval/sync.js')){const resp=await route.fetch();return route.fulfill({response:resp,body:patch(await resp.text())})}
   return route.continue()});
 }
 const w=FG.world(port,[]);w.command('on');loop=(async()=>{while(going)await w.turn()})().catch(e=>{errors.push(e.message)});
 try{
  await panel.goto('http://localhost:'+port+'/');await panel.waitForFunction(()=>!!window.PonteFG?.session());await panel.evaluate(token=>PonteFG.session().auth.signInWithCustomToken(token).then(()=>1),fixture.customToken(gm));
  const challenge=await until(()=>w.chat.map(s=>s.match(/Codigo temporario .*: (\d{8})/)).find(Boolean)?.[1],'desafio do Lua');await panel.locator('#nomeCampanhaFG').fill(challenge);await panel.locator('#conectarCampanha').click();
  const beat=await until(()=>admin(rp+'/bridge'),'pulso do painel');
  await player.goto(vite.resolvedUrls.local[0]+'proof');await player.getByRole('button',{name:/Jogador integrado/}).click();await player.getByRole('button',{name:'Entrar',exact:true}).click();
  await player.getByRole('heading',{name:'Criar personagem'}).waitFor();
  // Preenche a ficha pelo serviço e o motor real (evita depender da tradução de dezenas de seletores).
  const saved=await player.evaluate(async()=>{const {openDraft,choose}=await import('/src/character/model.mjs');let x=openDraft({});for(const [name,value] of Object.entries({Agilidade:8,'Astúcia':6,'Espírito':6,Vigor:6}))x=choose(x,{type:'attribute',name,value}).sheet;
   for(const [name,value] of Object.entries({Lutar:8,Atirar:8,Navegar:8,Furtividade:6,Perceber:6,Persuadir:6}))x=choose(x,{type:'skill',name,value}).sheet;return api.command('saveDraft',{sheet:{...choose(x,{type:'edge',id:'ambidestro'}).sheet,name:'Guarda integrada'}})});
  assert.equal(saved.ok,true,JSON.stringify(saved));
  await player.reload();await player.getByRole('heading',{name:'Criar personagem'}).waitFor();await player.getByRole('button',{name:'Concluir no FG'}).click();
  await player.getByRole('heading',{name:'Guarda integrada'}).waitFor({timeout:40000});
  const first=await admin(ap+'/sheetReceipt'),req=await admin(sp+'/fg/coreRequest');assert.equal(first.id,req.id);assert.equal(first.digest,req.digest);assert.equal(first.sessionId,beat.sessionId);
  const [id]=w.ids();assert.equal(w.ids().length,1);assert.equal(w.get(id,'name'),'Guarda integrada');
  const q=()=>player.evaluate(()=>api.query('sheet'));const previous=(await q()).data;assert.equal(previous.confirmedSubmission.id,req.id);
  await player.getByRole('button',{name:'Editar ficha'}).click();
  await player.getByLabel('Nome do personagem').fill('Capitã integrada');await player.getByRole('button',{name:'Confirmar edição no FG'}).click();
  await player.getByRole('heading',{name:'Capitã integrada'}).waitFor({timeout:40000});
  const second=await admin(ap+'/sheetReceipt');assert.notEqual(second.id,first.id);assert.equal(second.characterId,first.characterId);assert.deepEqual(w.ids(),[id]);assert.equal(w.get(id,'name'),'Capitã integrada');
  assert.equal((await q()).data.confirmedSubmission.id,second.id);
  // Também percorre ação FG real simulada, através do cliente de serviço já autenticado.
  const actions=await until(async()=>{const s=await q();const as=s.data?.actions;return as?.find(a=>a.kind==='a')},'catálogo de ações do Lua');
  const result=await player.evaluate(id=>api.command('action',{id,requestId:'core-integrated-action'}),actions.id);
  assert.equal(result.ok,true,JSON.stringify(result));const done=await admin(ap+'/state/done');assert.equal(done.id,result.data.commandId);assert.equal(done.code,'ok');
  assert.deepEqual(errors,[]);
 }catch(e){e.message+='; '+JSON.stringify({errors,player:await player.locator('body').innerText().catch(()=>''),aviso:await panel.locator('#aviso').textContent().catch(()=>''),estado:await panel.locator('#estado').textContent().catch(()=>''),fg:await admin(sp+'/fg'),ids:w.ids()});throw e;}
});
