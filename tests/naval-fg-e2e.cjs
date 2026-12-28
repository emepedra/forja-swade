'use strict';
// Fantasy Grounds simulado (Lua real) -> ponte e painel reais -> emulador do Firebase -> ficha real no celular, e a volta.
const a=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
let chromium;for(const m of ['playwright','../design/node_modules/playwright'])try{({chromium}=require(m));break}catch{}
if(!chromium)throw Error('Instale o Playwright: npm --prefix design ci');
const {createBridge}=require('../naval/fg/ponte.cjs'),FG=require('./fg-simulado.cjs'),M=require('../naval/model.js').createModel(require('../naval/catalog.json'));
const root=path.join(__dirname,'../firebase-public'),NS='demo-forja-naval-default-rtdb',ROOM='d'.repeat(32),CAMPAIGN='e'.repeat(32);
const admin=(p,body)=>fetch('http://127.0.0.1:9000/'+p+'.json?ns='+NS,{method:body===undefined?'GET':'PUT',headers:{Authorization:'Bearer owner'},body:JSON.stringify(body)}).then(r=>r.json());
const listen=s=>new Promise(r=>s.listen(0,'127.0.0.1',()=>r(s.address().port)));
const config={apiKey:'demo-key',authDomain:'demo-forja-naval.firebaseapp.com',projectId:'demo-forja-naval',databaseURL:'https://'+NS+'.firebaseio.com',storageBucket:'demo-forja-naval.appspot.com'};
const cred=n=>`firebase.auth.GoogleAuthProvider.credential(${JSON.stringify(JSON.stringify({sub:n,email:n+'@example.test',email_verified:true}))})`;
(async()=>{
 const site=http.createServer((q,r)=>{const u=new URL(q.url,'http://x').pathname,f=path.join(root,u==='/'?'index.html':u);if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return r.writeHead(404).end();r.writeHead(200,{'Content-Type':f.endsWith('.js')?'text/javascript':'text/html; charset=utf-8'});fs.createReadStream(f).pipe(r)});
 const sitePort=await listen(site),setup={config,room:ROOM,emulator:true},b=createBridge({setup,vendor:path.join(root,'naval/vendor'),hold:150}),port=await listen(b.server);
 const br=await chromium.launch(),errors=[];const page=async o=>{const p=await(await br.newContext(o)).newPage();await p.addInitScript(()=>{if(location.protocol==='http:'&&!localStorage.getItem('forja-criacao-v1'))localStorage.setItem('forja-criacao-v1','{"modo":"ficha"}')});p.on('pageerror',e=>errors.push(e.message));return p};
 const signup=n=>fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=demo-key',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({postBody:'providerId=google.com&id_token='+encodeURIComponent(JSON.stringify({sub:n,email:n+'@example.test',email_verified:true})),requestUri:'http://localhost',returnSecureToken:true})}).then(r=>r.json()).then(r=>r.localId);
 const master=await signup('mestre'),ana=await signup('ana'),beto=await signup('beto');
 await admin('forjaNaval',{ownerEmail:'dono@example.test',campaignRoom:CAMPAIGN,access:{[master]:{role:'manager'},[ana]:{role:'player'},[beto]:{role:'player'}},rooms:{[ROOM]:{ship:M.initial('escuna')},[CAMPAIGN]:{ship:M.initial('escuna')}}});
 await admin('forjaNaval/campaignRoom',null);
 const player=()=>admin('forjaNaval/rooms/'+ROOM+'/players/'+ana);

 const phone=await page({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),url='http://127.0.0.1:'+sitePort+'/?firebaseEmulator=1&navio='+ROOM;
 await phone.goto(url);await phone.waitForFunction(()=>!!ForjaAccess.getSession());await phone.evaluate(`ForjaAccess.getSession().auth.signInWithCredential(${cred('ana')}).then(()=>1)`);
 await phone.waitForFunction(()=>ForjaNaval.getStore().mode==='firebase'&&document.querySelector('.naval-status')?.textContent==='Sincronizado');
 await phone.evaluate(()=>{S.name='Ana';S.currentWounds=2;renderContent();document.querySelector('[data-naval-action=link]').click();document.querySelector('#navalDialogOK').click()});
 const onPhone=n=>phone.waitForFunction(n=>S.currentWounds===n&&document.querySelector('#navalPersonalWounds b').textContent===n+' / 3',n);
 const until=async(f,label)=>{for(let i=0;i<80;i++){if(await f())return;await new Promise(r=>setTimeout(r,100))}throw Error('tempo esgotado: '+label)};
 await until(async()=>(await player())?.wounds===2,'ficha publicada');

 const w=FG.world(port,[['id-00001','Ana',0],['id-00002','Zé',1]]);let going=true;w.command('on');const loop=(async()=>{while(going)await w.turn()})();
 const panel=await page({viewport:{width:760,height:640}});await panel.goto('http://localhost:'+port+'/');await panel.waitForFunction(()=>!!PonteFG.session());await panel.evaluate(`PonteFG.session().auth.signInWithCredential(${cred('mestre')}).then(()=>1)`);
 await panel.getByLabel('Jogador de Ana').selectOption({label:'Ana'});await panel.getByRole('button',{name:'Começar com os valores da Forja'}).waitFor();if(process.env.FOTOS)await panel.screenshot({path:process.env.FOTOS+'/painel-vincular.png'});
 await panel.getByRole('button',{name:'Começar com os valores da Forja'}).click();await until(()=>w.wounds('id-00001')===2,'vínculo pela Forja');console.log('PASS vínculo escolhido no painel');
 w.set('id-00001',3);await onPhone(3);console.log('PASS dano no FG aparece no celular');
 await phone.evaluate(()=>document.querySelector('[aria-label="Remover ferimento do personagem"]').click());await until(()=>w.wounds('id-00001')===2,'cura no FG');console.log('PASS cura no celular chega ao FG');
 await phone.goto('about:blank');w.set('id-00001',0);await until(async()=>(await player()).wounds===0,'cura com celular fechado');await phone.goto(url);await onPhone(0);await new Promise(r=>setTimeout(r,600));a.equal((await player()).wounds,0);a.equal(w.wounds('id-00001'),0);console.log('PASS celular reaberto não devolve valor antigo');
 await until(async()=>phone.evaluate(()=>document.querySelector('.naval-status')?.textContent==='Sincronizado'),'reconexão');
 w.set('id-00001',2);await phone.waitForFunction(()=>S.currentWounds===2);w.set('id-00001',3);await phone.evaluate(()=>document.querySelector('[aria-label="Remover ferimento do personagem"]').click());await until(async()=>(await player()).wounds===2&&w.wounds('id-00001')===2,'mudanças juntas');console.log('PASS dano e cura ao mesmo tempo');
 w.put('id-00001','main.bennies',4);w.put('id-00001','main.fatigue',-1);await phone.waitForFunction(()=>{const p=ForjaNaval.read().players,k=Object.values(p)[0].play;return k.bennies===4&&k.fatigue===1});
 phone.setDefaultTimeout(8000);await phone.click('#tabPersonagem');await phone.click('#mobileSheet');await phone.getByRole('button',{name:'Gastar um bene'}).click();await until(()=>w.get('id-00001','main.bennies')===3,'bene gasta no celular');await phone.getByRole('button',{name:'Remover fadiga'}).click();await until(()=>w.get('id-00001','main.fatigue')===0,'fadiga curada no celular');a.equal(w.wounds('id-00001'),2);console.log('PASS benes e fadiga nos dois sentidos');
 w.fight('id-00001');w.effect('id-00001','Vulnerable [@Attack +2]');const cond=n=>phone.getByRole('button',{name:n,exact:true});await phone.waitForFunction(()=>[...document.querySelectorAll('.naval-condicoes button')].find(b=>b.textContent==='Vulnerável')?.getAttribute('aria-pressed')==='true');await cond('Vulnerável').click();await until(()=>w.effects('id-00001')==='','condição tirada no celular');await cond('Abalado').click();await until(()=>w.get('id-00001','shaken')===1,'Abalado no FG');console.log('PASS condições nos dois sentidos');
 a.equal(w.wounds('id-00002'),1);
 await panel.reload();await panel.getByText('Fantasy Grounds conectado').waitFor();w.set('id-00001',1);await onPhone(1);console.log('PASS painel recarregado mantém o vínculo');
 if(process.env.FOTOS)await panel.screenshot({path:process.env.FOTOS+'/painel.png'});
 // Exportar, importar pelo site do mestre e manter a ficha inteira igual.
 const S0=await page({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),enter=async(p,n)=>{p.setDefaultTimeout(9000);await p.goto(url);await p.waitForFunction(()=>!!ForjaAccess.getSession());await p.evaluate(`ForjaAccess.getSession().auth.signInWithCredential(${cred(n)}).then(()=>1)`);await p.waitForFunction(()=>ForjaNaval.getStore().mode==='firebase');await p.evaluate(()=>document.querySelector('#tabPersonagem').click())};
 await enter(S0,'beto');await S0.fill('#name','Beto Caolho');await S0.evaluate(()=>edit(()=>{S.attrs.Vigor=6;S.attrs.Agilidade=8;S.skills.Lutar=6;S.edges.ambidestro='free'}));
 const openExport=()=>S0.evaluate(()=>document.querySelector('#exportFG').click()),snap=(p,n)=>process.env.FOTOS&&p.screenshot({path:process.env.FOTOS+'/'+n+'.png'});
 await openExport();await S0.getByRole('button',{name:'Enviar para o mestre'}).waitFor();await snap(S0,'exportar');await S0.getByRole('button',{name:'Enviar para o mestre'}).click();await S0.click('#navalDialogOK');await S0.getByText('Falta o mestre importar').waitFor();await snap(S0,'exportada');
 a.equal(w.ids().length,2);const boss=await page({viewport:{width:1280,height:800}});await enter(boss,'mestre');await boss.getByRole('button',{name:'Fichas da mesa'}).click();await boss.getByText('Exportada pelo jogador').waitFor();await snap(boss,'importar');await boss.getByRole('button',{name:'Importar personagens de jogadores'}).click();
 await until(()=>w.ids().length===3,'personagem criado no FG');const id=w.ids()[2];await until(()=>w.items(id,'edges')['edges/ambidestro']&&w.die(id,'vigor')==='d6'&&w.get(id,'toughness')===5,'ficha inteira no FG');await boss.getByText('No Fantasy Grounds',{exact:false}).first().waitFor();await snap(boss,'importada');console.log('PASS jogador exporta e mestre importa pelo site');
 w.die(id,'smarts','d12');w.drop(id,'invlist','Mapa do Kraken');await S0.waitForFunction(()=>S.attrs['Astúcia']===12&&Object.keys(S.extras||{}).length===1);await S0.evaluate(()=>document.querySelector('#fichaDialog').close());await S0.click('#mobileSheet');await S0.getByText('Mapa do Kraken').waitFor();await snap(S0,'extras');
 await S0.evaluate(()=>edit(()=>{S.attrs['Força']=6}));await until(()=>w.die(id,'strength')==='d6','força no FG');w.set(id,2);await S0.waitForFunction(()=>S.currentWounds===2);console.log('PASS ficha inteira e recursos nos dois sentidos');
 await new Promise(r=>setTimeout(r,1500));const still=w.save();await new Promise(r=>setTimeout(r,1500));a.equal(w.save(),still,'tudo igual, nada mais muda');a.equal(w.ids().length,3);a.equal((await admin('forjaNaval/sheets/'+ROOM+'/'+beto+'/fields')).attrs['Astúcia'],12);await snap(panel,'painel-fichas');
 await openExport();await S0.getByText('está no Fantasy Grounds desde').waitFor();console.log('PASS sem eco e sem duplicar');
 await panel.locator('li',{hasText:'Beto Caolho'}).getByRole('button',{name:'Desvincular'}).click();w.die(id,'spirit','d8');await new Promise(r=>setTimeout(r,1500));a.equal(await S0.evaluate(()=>S.attrs['Espírito']),4);await panel.getByLabel('Jogador de Beto Caolho').selectOption({label:'Beto Caolho'});await panel.getByRole('button',{name:'Começar com os valores da Forja'}).click();await S0.waitForFunction(()=>S.attrs['Espírito']===8);console.log('PASS desvincular para tudo e vincular retoma');
 // Trocar de ficha solta o personagem antigo e deixa importar o novo, tambem com a aba da ponte escondida.
 await S0.evaluate(()=>{document.querySelector('#fichaDialog')?.close();S={...initial(),name:'Beto Novo',characterId:'cd'.repeat(16)};render()});await S0.getByRole('button',{name:'Guardar na conta'}).evaluate(b=>b.click());await S0.click('#navalDialogOK');
 await panel.locator('#exportadas li',{hasText:'Beto Novo'}).getByRole('button',{name:'Importar'}).click();await until(()=>w.ids().length===4,'ficha nova importada com a antiga vinculada');const novo=w.ids()[3];await until(()=>w.items(novo,'skills')['skills/Perceber'],'ficha nova inteira');
 await panel.evaluate(()=>{Object.defineProperty(document,'hidden',{get:()=>true});const real=window.setTimeout;window.setTimeout=(f,ms,...x)=>real(f,Math.max(ms||0,60000),...x)});
 await S0.evaluate(()=>edit(()=>{S.attrs['Vigor']=6}));await until(()=>w.die(novo,'vigor')==='d6','Forja para o FG com a ponte escondida');w.die(novo,'agility','d6');await S0.waitForFunction(()=>S.attrs.Agilidade===6);a.equal(w.die(id,'agility'),'d8');console.log('PASS troca de ficha e ponte escondida');
 await admin('forjaNaval/campaignRoom',ROOM);await panel.reload();await panel.getByText('só aceita sala de teste').waitFor();console.log('PASS sala da campanha recusada');
 a.deepEqual(errors,[]);going=false;await br.close();site.close();b.server.closeAllConnections();b.server.close();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
