'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{
 const br=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});
 try{for(const [width,height] of (process.env.UX_ROLL_RED?[[390,844]]:[[390,844],[430,932],[686,900],[1440,900]])){
  const p=await br.newPage({viewport:{width,height}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(4000);await p.route(/^https?:/,r=>r.abort());await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  await p.evaluate(()=>{S.name='QA Rolagens';S.phase='play';renderContent()});
  const ready=p.locator('#criacao [data-k="ficha"]');if(await ready.isVisible())await ready.click();
  const button=p.locator('#emJogo').getByRole('button',{name:'Rolagens',exact:true});await button.waitFor();await button.click();
  const box=p.locator('#modoAcao');await box.waitFor();await box.getByText(/Conecte-se à mesa/).waitFor();
  const shot=async name=>{if(process.env.UX_ROLL_SHOTS){await fs.promises.mkdir(process.env.UX_ROLL_SHOTS,{recursive:true});await p.screenshot({path:path.join(process.env.UX_ROLL_SHOTS,width+'-'+name+'.png')})}};
  await shot('local');await box.getByRole('button',{name:'Ver ficha'}).click();
  await p.evaluate(()=>{
   window.qa={listeners:{},writes:[],connected:true,scene:null,state:null,players:{player:{name:'QA Rolagens',wounds:0,maxWounds:3}},reject:false};
   const db={ref(k){return{on(_,cb,fail){qa.listeners[k]={cb,fail};if(k.endsWith('/scene'))cb({val:()=>qa.scene});if(k.endsWith('/state'))cb({val:()=>qa.state});if(k==='.info/connected')cb({val:()=>qa.connected})},off(){},set(v){qa.writes.push(v);return qa.reject?Promise.reject({code:'permission-denied'}):Promise.resolve()}}}};
   qa.store={mode:'firebase',id:'qa-room',stamp:0,db,read:()=>({players:qa.players}),subscribe(cb){qa.connection=cb;cb({players:qa.players},qa.connected);return()=>{qa.connection=null}}};
   qa.update=(field,value)=>{qa[field]=value;if(field==='connected'){qa.connection?.({players:qa.players},value);qa.listeners['.info/connected']?.cb({val:()=>value})}else qa.listeners[field==='scene'?'forjaNaval/rooms/qa-room/scene':'forjaNaval/actions/qa-room/player/state'].cb({val:()=>value})};
   ForjaModoAcao.attach(qa.store,'player');
  });
  await button.click();await box.getByText(/não recebeu ações do Fantasy Grounds/i).waitFor();await box.getByText(/Enviar ao Fantasy Grounds/i).first().waitFor();await shot('aguardando-fg');
  await p.evaluate(()=>qa.update('state',{acts:[{kind:'a',item:'agility',name:'Agilidade',note:'d6'},{kind:'s',item:'skill',name:'Lutar',note:'d8'}],targets:[],hits:[]}));
  await box.getByRole('button',{name:/^Agilidade/}).click();await box.getByRole('button',{name:/^Rolar Agilidade sem alvo/}).click();
  await box.getByText(/Aguardando confirmação do Fantasy Grounds/i).waitFor();assert.equal(await box.getByText(/Rolagem feita/).count(),0);
  const id=await p.evaluate(()=>qa.writes.at(-1).id);
  await p.evaluate(()=>qa.update('state',{...qa.state,done:{id:'00000000',code:'ok'}}));assert.equal(await box.getByText(/Rolagem feita/).count(),0);
  await p.evaluate(id=>qa.update('state',{...qa.state,done:{id,code:'ok'}}),id);
  await box.getByText(/Rolagem feita.*confirmada pelo Fantasy Grounds/i).waitFor();await shot('confirmada');
  await p.evaluate(()=>{
   qa.update('scene',{round:2,list:[{id:'ct-self',uid:'player',name:'QA Rolagens',side:'aliado',turn:true},{id:'ct-visible',name:'Adversário visível',side:'inimigo'}]});
   qa.update('state',{acts:[{kind:'w',item:'sword',name:'Espada',note:'d6'},{kind:'a',item:'agility',name:'Agilidade'}],targets:['hidden-secret-uid'],hits:[{item:'hit-hidden-secret',name:'NPC OCULTO NÃO EXIBIR',target:'hidden-secret-uid',raise:true}]});
  });
  await box.getByRole('button',{name:/^Espada/}).click();
  assert.equal(await box.getByText(/NPC OCULTO NÃO EXIBIR/).count(),0);assert.equal(await box.locator('[data-foco*="hidden-secret"]').count(),0);
  await box.getByRole('button',{name:/^Rolar Espada sem alvo/}).click();assert.equal(await p.evaluate(()=>qa.writes.at(-1).target),'x');
  await shot('alvo-visivel');
  await p.evaluate(()=>qa.update('connected',false));await box.getByText(/Sem conexão com a mesa/i).waitFor();assert.equal(await box.getByRole('button',{name:/^Rolar Espada/}).count(),0);
  await box.getByText(/confirmação não recebida/i).waitFor();await shot('offline');
  const n=await p.evaluate(()=>qa.writes.length);await p.evaluate(()=>qa.update('connected',true));await box.getByRole('button',{name:/^Espada/}).waitFor();assert.equal(await p.evaluate(()=>qa.writes.length),n);
  await p.evaluate(()=>qa.update('state',null));await box.getByText(/não recebeu ações do Fantasy Grounds/i).waitFor();assert.equal(await box.getByRole('button',{name:/^Espada/}).count(),0);
  await p.evaluate(()=>{qa.reject=true;qa.update('state',{acts:[{kind:'a',item:'agility',name:'Agilidade'}],targets:[],hits:[]});qa.update('scene',null)});
  await box.getByRole('button',{name:/^Agilidade/}).click();await box.getByRole('button',{name:/^Rolar Agilidade/}).click();await box.getByText(/Sua conta não pode agir por este personagem/).waitFor();assert.equal(await box.getByText(/Rolagem feita/).count(),0);
  await p.evaluate(()=>qa.listeners['forjaNaval/actions/qa-room/player/state'].fail({code:'permission-denied'}));await box.getByText(/Sua conta não pode consultar as ações desta ficha/).waitFor();
  await box.getByRole('button',{name:'Ver ficha'}).click();await button.waitFor();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);assert.deepEqual(errors,[]);
  console.log('PASS '+width+'px: acesso visível, status local/FG/offline, ACK simulado correlacionado, dano/alvo ocultos, sem reenvio');
  await p.close();
 }}finally{await br.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
