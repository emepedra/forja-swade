'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const base=path.join(__dirname,'../naval');
async function browserPage(width){
 const browser=await chromium.launch({headless:true, ...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 const page=await browser.newPage({viewport:{width,height:900}});
 await page.setContent('<main id="gate"></main><p id="status" role="status"></p>');
 const script=path.join(base,'room-access.js');if(fs.existsSync(script))await page.addScriptTag({path:script});
 const css=path.join(base,'room-access.css');if(fs.existsSync(css))await page.addStyleTag({path:css});
 await page.evaluate(()=>{
  window.calls=[];window.tokens=[];window.protectedPlayer=true;
  window.mockFetch=async(_,options)=>{
   let b=options.body?JSON.parse(options.body):null;calls.push({method:options.method,b,auth:!!options.headers.Authorization});
   let status=200,out={};
   if(options.method==='GET')out={perfis:[{id:'mestre',name:'Mestre'},{id:'mp-link-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',name:'Ana'},{id:'mp-link-bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',name:'Bruno'}]};
   else if(b.acao==='login'){
    if(b.perfil==='mestre'||(b.perfil.endsWith('aaaa')&&protectedPlayer)){if(!b.senha){status=401;out={error:'password_required'}}else if(b.senha!=='segredo123'){status=401;out={error:'invalid_credentials'}}else out={token:'header.claim.signature'};}
    else out={token:'header.claim.signature'};
   }else if(b.acao==='criar'){if(b.nome==='Ana'){status=409;out={error:'profile_exists',id:'mp-link-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'}}else{status=201;out={id:'new',token:'header.new.signature'}}}
   else if(b.acao==='proteger'){if(!options.headers.Authorization){status=403;out={error:'request_denied'}}else out={ok:true}}
   else if(b.acao==='alterarSenhaMestre'){if(!options.headers.Authorization||b.senhaAtual!=='segredo123'){status=401;out={error:'invalid_credentials'}}else out={ok:true}}
   else if(b.acao==='resetar'){if(!options.headers.Authorization){status=403;out={error:'request_denied'}}else{protectedPlayer=false;out={ok:true}}}
   return {ok:status>=200&&status<300,status,json:async()=>out};
  };
  window.mockSession={auth:{signInWithCustomToken:async t=>tokens.push(t),currentUser:{getIdToken:async()=> 'id-token'}}};
 });
 return{browser,page};
}
async function mount(page){
 await page.evaluate(()=>{if(!window.ForjaRoomAccess)throw Error('Room UI missing');const client=window.ForjaRoomAccess.createClient({endpoint:'https://mesa-pirata-agghhhh.web.app/api/mesa-pirata/acesso',session:mockSession,fetcher:mockFetch});window.roomClient=client;window.ForjaRoomAccess.mount(document.getElementById('gate'),{client,status:document.getElementById('status')});});
 await page.getByRole('button',{name:'Ana'}).waitFor();
}
for(const width of [390,1440])test('entry profile chooser and optional password flow '+width,async t=>{
 const {browser,page}=await browserPage(width);t.after(()=>browser.close());await mount(page);
 assert.equal(await page.locator('input[type=password]').count(),0);
 await page.getByRole('button',{name:'Mestre',exact:false}).click();await page.locator('input[type=password]').fill('segredo123');await page.getByRole('button',{name:'Entrar',exact:true}).click();
 assert.deepEqual(await page.evaluate(()=>tokens),['header.claim.signature']);
 await page.evaluate(()=>{tokens=[];ForjaRoomAccess.mount(document.getElementById('gate'),{client:roomClient,status:document.getElementById('status')})});
 await page.getByRole('button',{name:'Ana'}).click();await page.locator('input[type=password]').waitFor();assert.equal(await page.evaluate(()=>tokens.length),0);
 await page.locator('input[type=password]').fill('errado');await page.getByRole('button',{name:'Entrar',exact:true}).click();await page.getByText('Senha incorreta ou perfil indisponível.').waitFor();
 await page.locator('input[type=password]').fill('segredo123');await page.getByRole('button',{name:'Entrar',exact:true}).click();assert.equal(await page.evaluate(()=>tokens.length),1);
 await page.evaluate(()=>{tokens=[];ForjaRoomAccess.mount(document.getElementById('gate'),{client:roomClient,status:document.getElementById('status')})});
 await page.getByRole('button',{name:'Bruno'}).click();assert.equal(await page.evaluate(()=>tokens.length),1);assert.equal(await page.locator('input[type=password]').count(),0);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
});
test('create profile: duplicate does not auto sign in; new profile signs in',async t=>{
 const {browser,page}=await browserPage(390);t.after(()=>browser.close());await mount(page);
 await page.getByRole('button',{name:'Novo jogador'}).click();await page.getByLabel('Nome do jogador').fill('Ana');await page.getByRole('button',{name:'Criar e entrar'}).click();
 await page.getByText('Já existe um jogador com esse nome.').waitFor();assert.equal(await page.evaluate(()=>tokens.length),0);
 await page.getByLabel('Nome do jogador').fill('Carla');await page.getByRole('button',{name:'Criar e entrar'}).click();assert.deepEqual(await page.evaluate(()=>tokens),['header.new.signature']);
});
test('own password dialog and owner reset send bearer, no local storage',async t=>{
 const {browser,page}=await browserPage(390);t.after(()=>browser.close());await mount(page);
 await page.evaluate(()=>ForjaRoomAccess.openPassword({client:roomClient}));
 await page.getByLabel('Nova senha',{exact:true}).fill('segredo456');await page.getByLabel('Confirme a nova senha').fill('segredo456');
 await page.getByRole('button',{name:'Salvar senha'}).click();await page.getByText('Senha salva.').waitFor();
 assert.equal(await page.evaluate(()=>calls.at(-1).auth),true);
 await page.evaluate(()=>ForjaRoomAccess.openReset({client:roomClient,profile:'mp-link-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',name:'Ana'}));
 await page.getByRole('button',{name:'Remover senha'}).click();await page.getByText('Senha removida.').waitFor();
 assert.equal(await page.evaluate(()=>calls.at(-1).auth),true);
 assert.equal(await page.evaluate(()=>{try{return localStorage.length}catch{return 0}}),0);
});

test('ForjaAccess integration preserves custom session entry and does not consume old link',async t=>{
 const {browser,page}=await browserPage(390);t.after(()=>browser.close());
 await page.evaluate(()=>{
  const nav=document.createElement('nav'),tab=document.createElement('button');tab.id='tabNavios';nav.append(tab);document.body.append(nav);
  window.fetch=mockFetch;
  window.denied=0;window.permitted=0;window.legacySignIn=0;
  let listener;
  const auth={currentUser:null,onAuthStateChanged(cb){listener=cb;cb(null)},async signInWithCustomToken(token){tokens.push(token);this.currentUser={uid:'mp-link-bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',getIdToken:async()=> 'id-token'};await listener(this.currentUser)},async signOut(){this.currentUser=null;await listener(null)}};
  const db={ref(p){return{once:async()=>({val:()=>false}),on(_,cb){cb({val:()=>({role:'player'})})},off(){}}}};
  window.ForjaNavalSync={connectAuth:async()=>({auth,db}),takeAccessLink:()=>({token:'old.token.invalid'}),signInLink:async()=>legacySignIn++,isLinkUser:async()=>true};
 });
 await page.addScriptTag({path:path.join(base,'access.js')});
 await page.evaluate(()=>ForjaAccess.start({accessEndpoint:'https://mesa-pirata-agghhhh.web.app/api/mesa-pirata/acesso'},()=>permitted++,()=>denied++));
 await page.getByRole('button',{name:'Bruno'}).click();
 await page.waitForFunction(()=>window.ForjaAccess.isAllowed());
 assert.equal(await page.evaluate(()=>legacySignIn),0);
 assert.equal(await page.evaluate(()=>permitted),1);
 assert.equal(await page.locator('#piratePasswordButton').getAttribute('hidden'),null);
 assert.equal(await page.locator('#pirateSignOut').getAttribute('hidden'),null);
 assert.equal(await page.locator('#pirateLinkInput').count(),0);
 await page.locator('#pirateSignOut').click();await page.getByRole('button',{name:'Ana'}).waitFor();
 assert.equal(await page.evaluate(()=>ForjaAccess.isAllowed()),false);assert.equal(await page.evaluate(()=>denied),1);
});

for(const width of [390,1440])test('owner password change requires old plus confirmation and uses bearer '+width,async t=>{
 const {browser,page}=await browserPage(width);t.after(()=>browser.close());await mount(page);
 await page.evaluate(()=>ForjaRoomAccess.openPassword({client:roomClient,owner:true}));
 await page.getByRole('heading',{name:'Alterar senha do Mestre'}).waitFor();
 assert.equal(await page.locator('#room-current-password').getAttribute('required'),'');
 await page.locator('#room-current-password').fill('segredo123');
 await page.locator('#room-new-password').fill('segredo456');
 await page.locator('#room-repeat-password').fill('segredo789');
 await page.getByRole('button',{name:'Salvar senha'}).click();
 assert.equal(await page.evaluate(()=>calls.filter(x=>x.b?.acao==='alterarSenhaMestre').length),0);
 await page.locator('#room-repeat-password').fill('segredo456');
 await page.getByRole('button',{name:'Salvar senha'}).click();
 await page.getByText('Senha salva.').waitFor();
 assert.deepEqual(await page.evaluate(()=>calls.at(-1)),{method:'POST',b:{acao:'alterarSenhaMestre',senha:'segredo456',senhaAtual:'segredo123'},auth:true});
 assert.equal(await page.locator('#room-current-password').inputValue(),'');
 assert.equal(await page.locator('#room-new-password').inputValue(),'');
 assert.equal(await page.locator('#room-repeat-password').inputValue(),'');
});
test('ForjaAccess exposes distinct master password action only for current owner',async t=>{
 const {browser,page}=await browserPage(1440);t.after(()=>browser.close());
 await page.evaluate(()=>{
   const nav=document.createElement('nav'),tab=document.createElement('button');tab.id='tabNavios';nav.append(tab);document.body.append(nav);
   window.fetch=mockFetch;
   const auth={currentUser:{uid:'owner-demo',getIdToken:async()=> 'id-token'},onAuthStateChanged(cb){cb(this.currentUser)}};
   const db={ref(p){return{once:async()=>({val:()=>p.endsWith('/ownerReady')}),on(_,cb){cb({val:()=>p.endsWith('/ownerReady')?true:null})},off(){}}}};
   window.ForjaNavalSync={connectAuth:async()=>({auth,db}),takeAccessLink:()=>null,isLinkUser:async()=>true};
 });
 await page.addScriptTag({path:path.join(base,'access.js')});
 await page.evaluate(()=>ForjaAccess.start({accessEndpoint:'https://mesa-pirata-agghhhh.web.app/api/mesa-pirata/acesso'}));
 await page.waitForFunction(()=>window.ForjaAccess.isOwner());
 await page.getByRole('button',{name:'Alterar senha',exact:true}).click();
 await page.getByRole('heading',{name:'Alterar senha do Mestre'}).waitFor();
 assert.equal(await page.locator('#room-current-password').getAttribute('required'),'');
});
