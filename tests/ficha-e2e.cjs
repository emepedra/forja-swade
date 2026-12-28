'use strict';
// Mesma ficha no computador, no celular e na tela do mestre, com o emulador do Firebase.
const a=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
let chromium;for(const m of ['playwright','../design/node_modules/playwright'])try{({chromium}=require(m));break}catch{}
if(!chromium)throw Error('Instale o Playwright: npm --prefix design ci');
const M=require('../naval/model.js').createModel(require('../naval/catalog.json')),root=path.join(__dirname,'../firebase-public'),NS='demo-forja-naval-default-rtdb',ROOM='d'.repeat(32);
const admin=(p,body)=>fetch('http://127.0.0.1:9000/'+p+'.json?ns='+NS,{method:body===undefined?'GET':'PUT',headers:{Authorization:'Bearer owner'},body:JSON.stringify(body)}).then(r=>r.json());
const token=n=>JSON.stringify({sub:n,email:n+'@example.test',email_verified:true});
const signup=n=>fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=demo-key',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({postBody:'providerId=google.com&id_token='+encodeURIComponent(token(n)),requestUri:'http://localhost',returnSecureToken:true})}).then(r=>r.json()).then(r=>r.localId);
(async()=>{
 const site=http.createServer((q,r)=>{const u=new URL(q.url,'http://x').pathname,f=path.join(root,u==='/'?'index.html':u);if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return r.writeHead(404).end();r.writeHead(200,{'Content-Type':f.endsWith('.js')?'text/javascript':'text/html; charset=utf-8'});fs.createReadStream(f).pipe(r)});
 const port=await new Promise(r=>site.listen(0,'127.0.0.1',()=>r(site.address().port))),url='http://127.0.0.1:'+port+'/?firebaseEmulator=1&navio='+ROOM;
 const gm=await signup('mestre'),ana=await signup('ana'),duda=await signup('duda'),errors=[],br=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{});
 await admin('forjaNaval',{ownerEmail:'dono@example.test',access:{[gm]:{role:'manager'},[ana]:{role:'player'},[duda]:{role:'player'}},rooms:{[ROOM]:{ship:M.initial('escuna')}}});
 const fields=()=>admin('forjaNaval/sheets/'+ROOM+'/'+ana+'/fields'),card=()=>admin('forjaNaval/rooms/'+ROOM+'/players/'+ana);
 const until=async(f,label)=>{for(let i=0;i<100;i++){if(await f())return;await new Promise(r=>setTimeout(r,100))}throw Error('tempo esgotado: '+label)};
 const enter=async(who,o)=>{const p=await(await br.newContext(o)).newPage();await p.addInitScript(()=>{if(!localStorage.getItem('forja-criacao-v1'))localStorage.setItem('forja-criacao-v1','{"modo":"ficha"}')});p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.waitForFunction(()=>!!ForjaAccess.getSession());await p.evaluate(t=>ForjaAccess.getSession().auth.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(t)).then(()=>1),token(who));await p.waitForFunction(()=>ForjaNaval.getStore().mode==='firebase');await p.evaluate(()=>document.querySelector('#tabPersonagem').click());p.setDefaultTimeout(12000);return p};
 const phoneSize={viewport:{width:390,height:844},isMobile:true,hasTouch:true},shot=(p,n)=>process.env.FOTOS&&p.screenshot({path:process.env.FOTOS+'/'+n+'.png'});

 const pc=await enter('ana',{viewport:{width:1440,height:900}});
 await pc.fill('#name','Ana');await pc.evaluate(()=>{edit(()=>{S.attrs.Vigor=6;S.background='Filha do mar'})});
 await pc.getByRole('button',{name:'Guardar na conta'}).click();await pc.click('#navalDialogOK');
 await until(async()=>(await fields())?.attrs?.Vigor===6&&(await card())?.name==='Ana','ficha guardada');await pc.getByText('Guardada na conta.').waitFor();await shot(pc,'pc');console.log('PASS ficha guardada na conta');

 const phone=await enter('ana',phoneSize);await phone.waitForFunction(()=>S.name==='Ana'&&S.attrs.Vigor===6&&S.background==='Filha do mar'&&document.querySelector('#name').value==='Ana');console.log('PASS celular novo abre a mesma ficha');
 await phone.evaluate(()=>edit(()=>{S.attrs['Força']=6}));await pc.waitForFunction(()=>S.attrs['Força']===6);console.log('PASS mudança no celular chega ao computador');

 const boss=await enter('mestre',{viewport:{width:1280,height:800}});await boss.fill('#name','Ficha do Mestre');await boss.evaluate(()=>ForjaCriacao.mode(true));
 await boss.getByRole('button',{name:'Fichas da mesa'}).click();await boss.locator('.ficha-linha',{hasText:'Ana'}).waitFor();await shot(boss,'lista');await boss.locator('.ficha-linha',{hasText:'Ana'}).getByRole('button').click();
 await boss.waitForFunction(()=>S.name==='Ana');await boss.getByText('Ficha de Ana').waitFor();a.equal(await boss.locator('#criacao').isVisible(),false);await shot(boss,'mestre');
 await boss.evaluate(()=>edit(()=>{S.attrs['Espírito']=6}));await phone.waitForFunction(()=>S.attrs['Espírito']===6);
 await boss.getByLabel('Adicionar ferimento do personagem').click();await phone.waitForFunction(()=>S.currentWounds===1);await pc.waitForFunction(()=>S.currentWounds===1);console.log('PASS mestre edita ficha e ferimentos do jogador');
 // O mestre pode sair das regras; o jogador ve o aviso, continua editando e nao pode fazer o mesmo.
 await boss.evaluate(()=>buy('bloquear'));await boss.locator('#regrasAviso',{hasText:'você é o mestre'}).waitFor();await phone.waitForFunction(()=>!!S.edges.bloquear&&document.querySelector('#warnings .regras-error')?.textContent.includes('Bloquear'));
 await phone.evaluate(()=>changeTrait('attrs','Astúcia',2));await boss.waitForFunction(()=>S.attrs['Astúcia']===6);await phone.evaluate(()=>buy('contra-ataque'));await phone.locator('#regrasAviso',{hasText:'Não dá para fazer isso'}).waitFor();a.equal(await phone.evaluate(()=>!!S.edges['contra-ataque']),false);await shot(phone,'recusa-celular');
 await phone.evaluate(()=>{document.querySelector('#regrasAviso button').click();changeTrait('attrs','Astúcia',-2);buy('bloquear')});await boss.waitForFunction(()=>!S.edges.bloquear&&S.attrs['Astúcia']===4);await boss.locator('#regrasAviso button').click();console.log('PASS mestre fora das regras só gera aviso');
 const res=(p,name)=>p.locator('#navalRecursos').getByRole('button',{name,exact:true}),play=async()=>(await card()).play||{};
 const b0=(await play()).bennies;await res(boss,'Dar um bene').click();await until(async()=>(await play()).bennies===b0+1,'bene pelo mestre');await res(boss,'Abalado').click();await phone.waitForFunction(()=>[...document.querySelectorAll('#navalRecursos button')].find(b=>b.textContent==='Abalado')?.getAttribute('aria-pressed')==='true');
 await phone.click('#mobileSheet');await phone.locator('#navalRecursos').scrollIntoViewIfNeeded();await shot(phone,'recursos-celular');await boss.locator('#navalRecursos').scrollIntoViewIfNeeded();await shot(boss,'recursos-mestre');
 await res(phone,'Abalado').click();await until(async()=>(await play()).shaken===0,'condição retirada pelo jogador');await res(phone,'Gastar um bene').click();await until(async()=>(await play()).bennies===b0,'bene gasta pelo jogador');console.log('PASS benes e condições entre mestre e jogador');
 a.equal((await play()).pp,undefined);await boss.evaluate(()=>edit(()=>{S.edges['antecedente-arcano']='paid';S.arcane='Magia'}));await until(async()=>(await play()).pp===10,'magia nova começa com os pontos cheios');await phone.getByRole('button',{name:'Gastar um Ponto de Poder'}).click();await until(async()=>(await play()).pp===9,'ponto gasto');await boss.evaluate(()=>edit(()=>{delete S.edges['antecedente-arcano'];S.arcane=''}));await phone.waitForTimeout(600);a.equal((await play()).pp,9);console.log('PASS Pontos de Poder de quem vira mago na mesa');
 await boss.fill('#name','Ana Bonny');await until(async()=>(await card()).name==='Ana Bonny'&&(await fields()).name==='Ana Bonny','nome pelo mestre');a.equal((await card()).wounds,1);
 await boss.getByRole('button',{name:'Voltar para a minha'}).click();a.equal(await boss.evaluate(()=>S.name+'|'+JSON.parse(localStorage.getItem('swade-forja-v01')).name),'Ficha do Mestre|Ficha do Mestre');a.equal(await boss.locator('#criacao').isVisible(),true);a.equal(await admin('forjaNaval/sheets/'+ROOM+'/'+gm),null);console.log('PASS ficha do mestre intacta');

 // Digitando enquanto chega mudanca de fora.
 await pc.locator('#name').focus();await pc.keyboard.press('End');await pc.keyboard.type(' II');await phone.evaluate(()=>edit(()=>{S.attrs.Agilidade=6}));await pc.waitForFunction(()=>S.attrs.Agilidade===6);a.equal(await pc.inputValue('#name'),'Ana Bonny II');await phone.waitForFunction(()=>S.name==='Ana Bonny II');console.log('PASS digitação preservada');
 // A tela guiada usa a mesma ficha: recebe mudanca de fora sem apagar o que a pessoa digita, e envia as dela.
 await pc.evaluate(()=>ForjaCriacao.mode(true));await pc.getByText('Guardada na conta.').waitFor();await pc.locator('#criacaoNome').focus();await pc.keyboard.press('End');await pc.keyboard.type('I');await phone.evaluate(()=>edit(()=>{S.attrs['Astúcia']=6}));await pc.waitForFunction(()=>S.attrs['Astúcia']===6);a.equal(await pc.inputValue('#criacaoNome'),'Ana Bonny III');a.equal(await pc.evaluate(()=>document.activeElement.id),'criacaoNome');await phone.waitForFunction(()=>S.name==='Ana Bonny III');
 await pc.evaluate(()=>ForjaCriacao.go('attributes'));await pc.getByRole('button',{name:'Diminuir Astúcia'}).click();await phone.waitForFunction(()=>S.attrs['Astúcia']===4);await pc.evaluate(()=>ForjaCriacao.go('race'));await pc.fill('#criacaoNome','Ana Bonny II');await phone.waitForFunction(()=>S.name==='Ana Bonny II');await pc.evaluate(()=>ForjaCriacao.mode(false));console.log('PASS tela guiada sincronizada');

 await phone.context().setOffline(true);await phone.evaluate(()=>ForjaAccess.getSession().db.goOffline());await phone.getByText('Sem conexão.').first().waitFor({state:'attached'});
 await phone.evaluate(()=>edit(()=>{S.concept='Sem rede';S.attrs.Agilidade=4}));await pc.evaluate(()=>edit(()=>{S.attrs.Vigor=8}));await until(async()=>(await fields()).attrs.Vigor===8,'mudança do computador');
 await new Promise(r=>setTimeout(r,600));await phone.context().setOffline(false);await phone.reload();await phone.waitForFunction(()=>window.ForjaNaval?.getStore().mode==='firebase'&&S.attrs.Vigor===8&&S.concept==='Sem rede');
 await pc.waitForFunction(()=>S.concept==='Sem rede'&&S.attrs.Agilidade===4&&S.attrs.Vigor===8);console.log('PASS edição sem internet e app fechado');

 await pc.evaluate(()=>{document.querySelector('#confirmNewSheet').onclick()});await new Promise(r=>setTimeout(r,700));a.equal((await fields()).name,'Ana Bonny II');await pc.getByText('Ficha só neste aparelho.').waitFor();
 await pc.fill('#name','Nova');await pc.getByRole('button',{name:'Guardar na conta'}).click();await pc.click('#navalDialogOK');await phone.waitForFunction(()=>S.name==='Nova');
 await phone.evaluate(()=>[...document.querySelectorAll('#fichaConta button')].find(b=>b.textContent==='Versões').click());const row=phone.locator('.ficha-linha',{hasText:'Ana Bonny II'}).first();await row.waitFor();await shot(phone,'versoes');await row.getByRole('button',{name:'Restaurar'}).click();
 await pc.waitForFunction(()=>S.name==='Ana Bonny II'&&S.attrs.Vigor===8);console.log('PASS nova ficha não apaga a da conta e a anterior volta');

 // Aparelho que ja tinha outra ficha.
 const other=await br.newContext(phoneSize);await other.addInitScript(()=>{if(!localStorage.getItem('swade-forja-v01'))localStorage.setItem('swade-forja-v01',JSON.stringify({characterId:'c'.repeat(32),name:'Antiga'}))});const old=await other.newPage();await old.addInitScript(()=>{if(!localStorage.getItem('forja-criacao-v1'))localStorage.setItem('forja-criacao-v1','{"modo":"ficha"}')});old.on('pageerror',e=>errors.push(e.message));await old.goto(url);await old.waitForFunction(()=>!!ForjaAccess.getSession());await old.evaluate(t=>ForjaAccess.getSession().auth.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(t)).then(()=>1),token('ana'));
 old.setDefaultTimeout(12000);await old.getByText('Qual ficha vale?').waitFor();await shot(old,'escolha');a.equal((await fields()).name,'Ana Bonny II');await old.getByRole('button',{name:/Usar a da conta/}).click();await old.waitForFunction(()=>S.name==='Ana Bonny II');a.equal(await old.evaluate(()=>JSON.parse(localStorage.getItem('forja-fichas-guardadas-v1'))[0].name),'Antiga');console.log('PASS escolha entre duas fichas');
 // Duas abas no mesmo navegador, a segunda aberta antes de a ficha existir.
 const one=await enter('duda',{viewport:{width:1280,height:800}}),two=await one.context().newPage();two.on('pageerror',e=>errors.push(e.message));await two.goto(url);await two.waitForFunction(()=>window.ForjaNaval?.getStore().mode==='firebase');
 const dudas=()=>admin('forjaNaval/sheets/'+ROOM+'/'+duda+'/fields');await one.fill('#name','Duda');await one.evaluate(()=>edit(()=>{S.attrs.Vigor=8}));await one.getByRole('button',{name:'Guardar na conta'}).click();await one.click('#navalDialogOK');
 await two.waitForFunction(()=>S.name==='Duda'&&S.attrs.Vigor===8,null,{timeout:8000}).catch(()=>{});await new Promise(r=>setTimeout(r,1500));a.deepEqual([(await dudas()).name,(await dudas()).attrs.Vigor],['Duda',8]);
 await two.evaluate(()=>edit(()=>{S.attrs['Força']=6}));await one.waitForFunction(()=>S.attrs['Força']===6&&S.attrs.Vigor===8);await new Promise(r=>setTimeout(r,800));a.deepEqual([(await dudas()).attrs['Força'],(await dudas()).attrs.Vigor],[6,8]);console.log('PASS duas abas não apagam a ficha');
 a.deepEqual(errors,[]);await br.close();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
