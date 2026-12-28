'use strict';
// node tests/mestre-browser.cjs após o build. Só o armazenamento é simulado.
// FOTOS aponta para uma pasta opcional de capturas.
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
let chromium;
for(const mod of ['playwright','../design/node_modules/playwright'])try{({chromium}=require(mod));break}catch{}
if(!chromium)throw Error('Instale o Playwright: npm --prefix design ci');
const ship=require('../naval/model.js').createModel(require('../naval/catalog.json')).initial('escuna');

function fakeRoom(ship){
 const players={};
 for(const [i,name] of ['Ada da Costa','Bento','Clara','Duarte','Eva','Flora'].entries())
  players['p'+i]={name,wounds:i%3,maxWounds:3,play:{bennies:3-i%3,shaken:i===1?1:0}};
 const room={players,ship:{...ship,name:'Vento Sul',commonCrew:8,cp:2,morale:3}};
 const scenes={s1:{name:'Porto',at:1,npcs:{n1:{name:'Guarda',count:2,attrs:{vigor:6},skills:'Lutar d6'}}}};
 window.writes=[];window.mockListeners={};
 const db={ref(key){return {
  on(event,cb){window.mockListeners[key]=cb;cb({val:()=>key.endsWith('/scenes')?scenes:null})},off(){},
  async set(v){
   writes.push([key,v]);
   if(key==='forjaNaval/rooms/mock/unlocks/arcane')room.unlocks=v?{arcane:v}:{};
   else throw Error('Escrita inesperada: '+key);
  }
 }}};
 window.mock={id:'mock',mode:'firebase',read:()=>room,db,
  async tradeResources(what,id){
   const before=players[id],after=ForjaRecursos.apply(before,typeof what==='function'?what(before):what);
   players[id]=after;return {before,after};
  }};
 // Inclui também as ações de conta que aparecem na barra quando o mestre está conectado.
 ForjaAccess.lock('Teste','');
 document.body.classList.remove('pirate-auth-locked');
 document.querySelector('#pirateLogin').hidden=true;
 document.querySelector('#pirateAccessButton').hidden=false;
 document.querySelector('#pirateSignOut').hidden=false;
 ForjaAccess.isAdmin=()=>true;
 ForjaMestre.attach(mock,true);
}
async function test(br,width,height){
 const mobile=width===390,errors=[];
 const page=await br.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
 page.setDefaultTimeout(5000);
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await page.route(/^https?:/,route=>route.abort());
 await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
 const loc=s=>page.locator(s),click=s=>loc(s).click();
 const shot=async name=>{
  const overflow=await page.evaluate(()=>['.app-tabs','#mestrePanel','.ms-card','.ms-passo','.ms-npc','dialog[open]']
   .flatMap(s=>[...document.querySelectorAll(s)].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[s,e.scrollWidth,e.clientWidth])));
  if(process.env.FOTOS)await page.screenshot({path:path.join(process.env.FOTOS,'mestre-'+width+'-'+name+'.png')});
  assert.deepEqual(overflow,[],name);
 };
 assert.equal(await loc('#tabMestre').isVisible(),false);
 await page.evaluate(fakeRoom,ship);
 await click('#tabMestre');
 assert.equal(await loc('.ms-fg').textContent(),'Ponte não conectada nesta sala');
 assert.match(await loc('.ms-fg-ajuda').textContent(),/mesma sala/);
 await page.evaluate(()=>window.mockListeners['forjaNaval/master/mock/ponte']({val:()=>({at:123})}));
 assert.equal(await loc('.ms-fg').textContent(),'Ponte Fantasy Grounds conectada');
 assert.equal(await loc('.ms-fg-ajuda').count(),1,'os downloads continuam disponíveis mesmo conectado');
 assert.equal(await loc('#ms-fg-zip').count(),1);
 await page.evaluate(()=>window.mockListeners['forjaNaval/master/mock/ponte']({val:()=>null}));
 assert.equal(await loc('.ms-fg').textContent(),'Ponte não conectada nesta sala');
 assert.equal(await loc('.ms-pc').count(),6);
 assert.equal(await loc('#personagemWorkspace').isVisible(),false,'A criação deve ceder a tela ao Mestre');
 assert.equal(await loc('.ms-pc.aberto').count(),0,'all cards initially collapsed');
 await shot('mesa');
 // Regression: card opens in its visual row, displaced cards move without overlap.
 const gridState=()=>page.evaluate(()=>[...document.querySelectorAll('.ms-mesa > .ms-pc')].map(e=>({id:e.querySelector('.ms-topo[data-ms="abre"]')?.dataset.id||'',row:e.style.getPropertyValue('--ms-grid-row'),col:e.style.getPropertyValue('--ms-grid-column'),top:e.offsetTop,left:e.offsetLeft,w:e.offsetWidth,h:e.offsetHeight})).filter(e=>e.id));
 const before=await gridState();
 if(!mobile){
  const picked=before.find(c=>c.id==='p1');assert.ok(picked);
  await click('.ms-pc .ms-topo[data-id=p1]');
  const after=await gridState(),expanded=after.find(c=>c.id==='p1');assert.equal(expanded.row,picked.row);assert.match(expanded.col,/span 2$/);
  for(let i=0;i<after.length;i++)for(let j=i+1;j<after.length;j++){const x=after[i],y=after[j];assert.ok(x.left+x.w<=y.left+1||y.left+y.w<=x.left+1||x.top+x.h<=y.top+1||y.top+y.h<=x.top+1,'grid overlap')}
  await click('.ms-pc .ms-topo[data-id=p1]');
  await click('.ms-pc .ms-topo[data-id=p0]');
 } 
 if(mobile)await click('.ms-pc [data-id=p0]');
 await click('[data-id=p0][data-k=bennies][data-d="1"]');
 assert.equal(await loc('.ms-pc.aberto .ms-bene b').innerText(),'4');
 await click('#mestreAviso button');
 assert.equal(await loc('.ms-pc.aberto .ms-bene b').innerText(),'3');
 if(process.env.FOTOS)await loc('#mestreAviso').waitFor({state:'hidden',timeout:8000});
 await shot('personagem');
 await click('[data-id=navio].ms-topo');
 await loc('.ms-navio .ms-prov').first().waitFor();
 await shot('navio');
 await click('[data-v=prep]');
 assert.equal(await loc('[data-ms=enviar]').innerText(),'Enviar 2 ao Fantasy Grounds');
 await shot('preparar');
 await click('[data-ms=npc]:not([data-n])');
 await shot('npc');
 await click('#mestreJanela [data-ms=fecha]');
 await click('[data-v=mesa]');
 assert.equal(await loc('.ms-unlocks [role=switch]').count(),4);
 await click('[data-ms=libera]');
 await click('#mestreJanela [data-ms=fecha]');
 assert.deepEqual(await page.evaluate(()=>writes),[]);
 await click('[data-ms=libera]');
 await click('#mestreJanela .ms-main');
 await loc('[data-ms=libera][aria-checked=true]').waitFor();
 await click('[data-ms=libera]');
 await loc('[data-ms=libera][aria-checked=false]').waitFor();
 const key='forjaNaval/rooms/mock/unlocks/arcane';
 assert.deepEqual(await page.evaluate(()=>writes),[[key,true],[key,null]]);
 await page.evaluate(()=>ForjaMestre.attach(mock,false));
 assert.ok(await loc('[data-ms=libera]').isDisabled());
 await page.evaluate(()=>{ForjaAccess.isAdmin=()=>false;ForjaMestre.attach(mock,true)});
 assert.equal(await loc('#tabMestre').isVisible(),false);
 assert.equal(await loc('#mestrePanel').innerText(),'');
 assert.deepEqual(errors,[]);
 await page.close();
 console.log('PASS painel do mestre '+width+' × '+height);
}
(async()=>{
 const br=await chromium.launch({headless:true});
 try{await test(br,390,844);await test(br,1440,900)}finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
