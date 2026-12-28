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
async function capture(br,width,height){
 const page=await br.newPage({viewport:{width,height},isMobile:width<=686,hasTouch:width<=686});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route(/^https?:/,r=>r.abort());await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
 await page.evaluate(fakeRoom,ship);const l=s=>page.locator(s);await l('#tabMestre').click();
 await page.evaluate(()=>window.mockListeners['forjaNaval/master/mock/ponte']({val:()=>({at:123})}));
 const shots=[];const shot=async(name)=>{await page.waitForTimeout(550);const o=await page.evaluate(()=>{const root=document.querySelector('#mestrePanel');const cards=[...root.querySelectorAll('.ms-mesa > .ms-pc')].map(e=>({r:e.getBoundingClientRect().toJSON(),id:e.querySelector('.ms-topo[data-ms="abre"]')?.dataset.id||''}));const overlapping=[];for(let i=0;i<cards.length;i++)for(let j=i+1;j<cards.length;j++){const {r:a,id:A}=cards[i],{r:b,id:B}=cards[j];if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)overlapping.push([A,B])}return {overlapping,docWidth:document.documentElement.scrollWidth,viewWidth:innerWidth,openDialogs:[...document.querySelectorAll('dialog[open]')].length}});await page.screenshot({path:path.join(process.env.FOTOS,'mestre-'+width+'-'+name+'.png')});shots.push({name,...o});};
 await shot('mesa');await l('.ms-pc .ms-topo[data-id=p1]').click();await shot('personagem');await l('[data-id=navio].ms-topo').click();await l('.ms-navio .ms-prov').first().waitFor();await shot('navio');await l('[data-v=prep]').click();await shot('preparar');await l('[data-ms=npc]:not([data-n])').click();await shot('npc');await l('#mestreJanela [data-ms=fecha]').click();await l('[data-ms=libera]').click();await shot('libera');await l('#mestreJanela [data-ms=fecha]').click();assert.deepEqual(await page.evaluate(()=>writes),[]);assert.deepEqual(errors,[]);console.log(JSON.stringify({width,height,shots}));await page.close();
}
(async()=>{let br=await chromium.launch({headless:true});try{for(const [w,h] of [[390,844],[430,932],[686,1024],[1440,900]])await capture(br,w,h)}finally{await br.close()}})().catch(e=>{console.error(e);process.exitCode=1});