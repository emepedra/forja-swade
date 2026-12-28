'use strict';
const {customToken}=require('./link-auth-fixture.cjs');
// Fantasy Grounds simulado (Lua real) -> ponte e painel reais -> emulador do Firebase -> ficha real no celular, e a volta.
const a=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
let chromium;for(const m of ['playwright','../design/node_modules/playwright'])try{({chromium}=require(m));break}catch{}
if(!chromium)throw Error('Instale o Playwright: npm --prefix design ci');
const {createBridge}=require('../naval/fg/ponte.cjs'),FG=require('./fg-simulado.cjs'),M=require('../naval/model.js').createModel(require('../naval/catalog.json'));
const root=path.join(__dirname,'../firebase-public'),NS='demo-forja-naval-default-rtdb',ROOM='d'.repeat(32),CAMPAIGN='e'.repeat(32);
const admin=(p,body)=>fetch('http://127.0.0.1:9000/'+p+'.json?ns='+NS,{method:body===undefined?'GET':'PUT',headers:{Authorization:'Bearer owner'},body:JSON.stringify(body)}).then(r=>r.json());
const listen=s=>new Promise(r=>s.listen(0,'127.0.0.1',()=>r(s.address().port)));
const config={apiKey:'demo-key',authDomain:'demo-forja-naval.firebaseapp.com',projectId:'demo-forja-naval',databaseURL:'https://'+NS+'.firebaseio.com',storageBucket:'demo-forja-naval.appspot.com'};
const cred=n=>JSON.stringify(customToken(n));
(async()=>{
 const site=http.createServer((q,r)=>{const u=new URL(q.url,'http://x').pathname,f=path.join(root,u==='/'?'index.html':u);if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return r.writeHead(404).end();r.writeHead(200,{'Content-Type':f.endsWith('.js')?'text/javascript':'text/html; charset=utf-8'});fs.createReadStream(f).pipe(r)});
 const sitePort=await listen(site),setup={config,room:ROOM,emulator:true},b=createBridge({setup,vendor:path.join(root,'naval/vendor'),hold:150}),port=await listen(b.server);
 const br=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{}),errors=[];const page=async o=>{const p=await(await br.newContext(o)).newPage();await p.addInitScript(()=>{if(location.protocol==='http:'&&!localStorage.getItem('forja-criacao-v1'))localStorage.setItem('forja-criacao-v1','{"modo":"ficha"}')});p.on('pageerror',e=>errors.push(e.message));return p};
 const signup=async n=>n;
 const master=await signup('mestre'),ana=await signup('ana'),beto=await signup('beto');
 await admin('forjaNaval',{ownerLinkUid:'dono',ownerReady:true,campaignRoom:CAMPAIGN,access:{[master]:{role:'manager'},[ana]:{role:'player'},[beto]:{role:'player'}},rooms:{[ROOM]:{ship:M.initial('escuna')},[CAMPAIGN]:{ship:M.initial('escuna')}}});
 await admin('forjaNaval/campaignRoom',null);
 const player=()=>admin('forjaNaval/rooms/'+ROOM+'/players/'+ana);

 const phone=await page({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),url='http://127.0.0.1:'+sitePort+'/?firebaseEmulator=1&navio='+ROOM;
 await phone.goto(url);await phone.waitForFunction(()=>!!ForjaAccess.getSession());await phone.evaluate(`ForjaAccess.getSession().auth.signInWithCustomToken(${cred('ana')}).then(()=>1)`);
 await phone.waitForFunction(()=>ForjaNaval.getStore().mode==='firebase'&&document.querySelector('.naval-status')?.textContent==='Sincronizado');
 await phone.evaluate(()=>{S.name='Ana';S.currentWounds=2;renderContent();document.querySelector('[data-naval-action=link]').click();document.querySelector('#navalDialogOK').click()});
 const onPhone=n=>phone.waitForFunction(n=>S.currentWounds===n&&document.querySelector('#navalPersonalWounds b').textContent===n+' / 3',n);
 const until=async(f,label)=>{for(let i=0;i<80;i++){if(await f())return;await new Promise(r=>setTimeout(r,100))}throw Error('tempo esgotado: '+label)};
 await until(async()=>(await player())?.wounds===2,'ficha publicada');

 const w=FG.world(port,[['id-00001','Ana',0],['id-00002','Zé',1]]);let going=true;w.command('on');const loop=(async()=>{while(going)await w.turn()})();
 const panel=await page({viewport:{width:760,height:640}});await panel.goto('http://localhost:'+port+'/');await panel.waitForFunction(()=>!!PonteFG.session());await panel.evaluate(`PonteFG.session().auth.signInWithCustomToken(${cred('mestre')}).then(()=>1)`);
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
 const S0=await page({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),enter=async(p,n)=>{p.setDefaultTimeout(9000);await p.goto(url);await p.waitForFunction(()=>!!ForjaAccess.getSession());await p.evaluate(`ForjaAccess.getSession().auth.signInWithCustomToken(${cred(n)}).then(()=>1)`);await p.waitForFunction(()=>ForjaNaval.getStore().mode==='firebase');await p.evaluate(()=>document.querySelector('#tabPersonagem').click())};
 await enter(S0,'beto');await S0.fill('#name','Beto Caolho');await S0.evaluate(()=>edit(()=>{S.attrs.Vigor=6;S.attrs.Agilidade=8;S.skills.Lutar=6;S.edges.ambidestro='free'}));
 const openExport=()=>S0.evaluate(()=>document.querySelector('#exportFG').click()),snap=(p,n)=>process.env.FOTOS&&p.screenshot({path:process.env.FOTOS+'/'+n+'.png'});
 await openExport();await S0.locator('#fgExportStatus').waitFor();await snap(S0,'exportar');
 await S0.getByText('Personagem confirmado pelo Fantasy Grounds',{exact:false}).waitFor();const boss=await page({viewport:{width:1280,height:900}});await enter(boss,'mestre');await boss.click('#toggleFiles');await boss.click('#fichasDaMesa');
 await until(()=>w.ids().length===3,'personagem criado no FG');const id=w.ids()[2];await until(()=>w.items(id,'edges')['edges/ambidestro']&&w.die(id,'vigor')==='d6'&&w.get(id,'toughness')===5,'ficha inteira no FG');await boss.getByText('No Fantasy Grounds',{exact:false}).first().waitFor();await snap(boss,'importada');console.log('PASS jogador envia e FG importa automaticamente sem confirmação do mestre');
 w.die(id,'smarts','d12');w.drop(id,'invlist','Mapa do Kraken');await S0.waitForFunction(()=>S.attrs['Astúcia']===12&&Object.keys(S.extras||{}).length===1);await S0.evaluate(()=>document.querySelector('#fichaDialog').close());await S0.click('#mobileSheet');await S0.getByText('Mapa do Kraken').waitFor();await snap(S0,'extras');
 await S0.evaluate(()=>edit(()=>{S.attrs['Força']=6}));await until(()=>w.die(id,'strength')==='d6','força no FG');w.set(id,2);await S0.waitForFunction(()=>S.currentWounds===2);console.log('PASS ficha inteira e recursos nos dois sentidos');
 await new Promise(r=>setTimeout(r,1500));const still=w.save();await new Promise(r=>setTimeout(r,1500));a.equal(w.save(),still,'tudo igual, nada mais muda');a.equal(w.ids().length,3);a.equal((await admin('forjaNaval/sheets/'+ROOM+'/'+beto+'/fields')).attrs['Astúcia'],12);await snap(panel,'painel-fichas');
 await openExport();await S0.getByText('Personagem confirmado pelo Fantasy Grounds',{exact:false}).waitFor();console.log('PASS sem eco e sem duplicar');
 await panel.locator('li',{hasText:'Beto Caolho'}).getByRole('button',{name:'Desvincular'}).click();w.die(id,'spirit','d8');await new Promise(r=>setTimeout(r,1500));a.equal(await S0.evaluate(()=>S.attrs['Espírito']),4);await panel.getByLabel('Jogador de Beto Caolho').selectOption({label:'Beto Caolho'});await panel.getByRole('button',{name:'Começar com os valores da Forja'}).click();await S0.waitForFunction(()=>S.attrs['Espírito']===8);console.log('PASS desvincular para tudo e vincular retoma');
 // Trocar de ficha solta o personagem antigo e deixa importar o novo, tambem com a aba da ponte escondida.
 await S0.evaluate(()=>{document.querySelector('#fichaDialog')?.close();S={...initial(),name:'Beto Novo',characterId:'cd'.repeat(16)};render()});await S0.getByRole('button',{name:'Guardar na conta'}).evaluate(b=>b.click());await S0.click('#navalDialogOK');
 await panel.locator('#exportadas li',{hasText:'Beto Novo'}).getByRole('button',{name:'Importar'}).click();await until(()=>w.ids().length===4,'ficha nova importada com a antiga vinculada');const novo=w.ids()[3];await until(()=>w.items(novo,'skills')['skills/Perceber'],'ficha nova inteira');
 await panel.evaluate(()=>{Object.defineProperty(document,'hidden',{get:()=>true});const real=window.setTimeout;window.setTimeout=(f,ms,...x)=>real(f,Math.max(ms||0,60000),...x)});
 await S0.evaluate(()=>edit(()=>{S.attrs['Vigor']=6}));await until(()=>w.die(novo,'vigor')==='d6','Forja para o FG com a ponte escondida');w.die(novo,'agility','d6');await S0.waitForFunction(()=>S.attrs.Agilidade===6);a.equal(w.die(id,'agility'),'d8');console.log('PASS troca de ficha e ponte escondida');
 // Modo acao: abre sozinho no combate, marca o alvo, rola e mostra o dano a rolar.
 {const pic=n=>snap(phone,n),A1='id-00001';w.weapon(A1,A1,'Sabre');w.weapon(A1,'id-00002','Pistola de pederneira');w.text(A1,'skills.id-00001.name','Fighting');w.text(A1,'skills.id-00001.forja','skills/Lutar');w.die(A1,'skills.id-00001.skill','d8');for(const k of ['agility','smarts','spirit','strength','vigor'])w.die(A1,k,'d6');
 await phone.evaluate(()=>document.activeElement?.blur());w.combatant('id-00001','Ana',{sheet:A1,side:'friend'});w.combatant('id-00002','Contrabandista');w.combatant('id-00003','Vulto',{vis:0});w.combatant('id-00004','Marujo');w.ctSet('id-00001','active',1);
 const box=phone.locator('#modoAcao');await box.waitFor();
 // Com a iniciativa visível, a vez é indicada no cartão do próprio jogador.
 const current=box.locator('.mp-initiative [aria-current=step]');
 await current.locator('.mp-init-relation').filter({hasText:/^Você/}).waitFor();
 a.equal(await current.locator('.mp-init-name').textContent(),'Ana');
 a.equal(await current.locator('.mp-init-state').textContent(),'Agora');
 a.equal(await box.getByText('Vulto').count(),0);a.ok(await box.locator('.acao-rodape button').isDisabled());await pic('acao-inicio');
 await box.getByRole('button',{name:/^Contrabandista/}).click();await until(()=>w.aims(A1)==='Contrabandista','alvo no FG');await box.getByText('Alvo marcado').waitFor();
 w.run(`TargetingManager.notifyClearTargets(ct['id-00001']);TargetingManager.notifyAddTarget(ct['id-00001'],order[4])`);await phone.waitForFunction(()=>/Marujo/.test(document.querySelector('.acao-alvo[aria-pressed=true]')?.textContent));console.log('PASS alvo nos dois sentidos');
 await box.getByRole('button',{name:/^Sabre/}).click();await box.getByRole('button',{name:/^Contrabandista/}).click();await box.getByRole('button',{name:'Rolar Sabre em Contrabandista'}).click();await until(()=>w.rolls()==='ataque:id-00001.weaponlist.id-00001>Contrabandista','ataque no FG: '+w.rolls());await box.getByText('Rolagem feita').waitFor();await pic('acao-rolou');
 w.hit('id-00002',A1,'id-00001',9);await box.getByRole('button',{name:/^Sabre em Contrabandista/}).click();await pic('acao-dano');await box.getByRole('button',{name:'Rolar dano: Sabre em Contrabandista'}).click();await until(()=>/dano:/.test(w.rolls()),'dano no FG');a.equal(w.rolls().split('|').length,2);console.log('PASS ataque e dano pelo celular');
 await box.getByRole('button',{name:/^Lutar/}).waitFor();const wide=await phone.evaluate(()=>[document.querySelector('.acao-corpo').scrollWidth,innerWidth]);a.ok(wide[0]<=wide[1]);await phone.setViewportSize({width:1280,height:800});await pic('acao-desktop');await phone.setViewportSize({width:390,height:844});
 await box.getByRole('button',{name:'Ver ficha'}).click();a.equal(await box.isVisible(),false);await phone.locator('#abrirModoAcao').click();await box.waitFor();w.endFight();await phone.waitForFunction(()=>!document.querySelector('#modoAcao').open&&document.querySelector('#abrirModoAcao').hidden);console.log('PASS modo ação fecha com o combate')}
 // Regras antigas no ar: o painel avisa, e o resto continua sincronizado.
 {const rules=JSON.parse(fs.readFileSync(path.join(__dirname,'../naval/database.rules.json'),'utf8')),f=rules.rules.forjaNaval;delete f.actions;delete f.rooms.$room.scene;await admin('.settings/rules',rules);w.combatant('id-00009','Ana',{sheet:'id-00001'});await panel.reload();await panel.getByText('faltam as regras novas').waitFor();w.set('id-00001',3);await onPhone(3);a.equal(await phone.locator('#abrirModoAcao').isVisible(),false);console.log('PASS regras antigas não quebram o resto')}
 await admin('forjaNaval/campaignRoom',ROOM);await panel.reload();await panel.getByText('só aceita sala de teste').waitFor();console.log('PASS sala da campanha recusada');
 a.deepEqual(errors,[]);going=false;await br.close();site.close();b.server.closeAllConnections();b.server.close();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
