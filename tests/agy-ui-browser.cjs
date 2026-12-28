'use strict';
// Teste de navegador da frente agy-visual (390, 686, 1440):
// - Login AA centralizado sem gaveta inferior + diálogo de senha
// - Grid tripulação do Mestre (iniciar fechado, Vítor/Lia ancorados, retrato preservado)
// - Modais legados (paleta náutica AA, 100ms, reduced-motion, Escape/backdrop seguros)
// - Contraste AA em labels, placeholders, status e footer
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');

let chromium;
for(const mod of ['playwright','../design/node_modules/playwright']){
 try{({chromium}=require(mod));break}catch{}
}
if(!chromium)throw Error('Playwright não encontrado.');

const repo=path.resolve(__dirname,'..');
const read=rel=>fs.readFileSync(path.join(repo,rel),'utf8').replace(/^\uFEFF/,'');
const ship=require('../naval/model.js').createModel(require('../naval/catalog.json')).initial('escuna');

function composeHtml(){
 const raw=read('index.html');
 const css='/* NAVAL:CSS:START */\n'
  +['naval/panel.css','naval/room-access.css','personagem/trilhas.css','naval/equipamento-acao.css','naval/modo-acao.css','personagem/level-up.css','naval/mestre.css','naval/mestre-grid.css','personagem/em-jogo.css','naval/fullscreen.css','naval/tema-navio.css','naval/tema-mestre.css','personagem/tema-criacao.css','personagem/tema-em-jogo.css','personagem/tema-criacao-fiel.css','personagem/tema-ficha-fiel.css','naval/tema-base.css','naval/ui-modal.css'].map(read).join('\n')
  +'\n/* NAVAL:CSS:END */';
 const js='/* NAVAL:JS:START */\nconst FORJA_NAVAL_CATALOG='
  +JSON.stringify(JSON.parse(read('naval/catalog.json'))).replace(/</g,'\\u003c')+';\n'
  +'const FORJA_NAVAL_PROVISORIOS='+JSON.stringify(JSON.parse(read('naval/provisorios.json'))).replace(/</g,'\\u003c')+';\n'
  +['naval/model.js','naval/regras-navio.js','naval/acoes-navio.js','naval/recursos.js','naval/acao.js','naval/sync.js','naval/sheet.js','personagem/ficha-fg.js','personagem/creation-rules.js','personagem/liberacao.js','naval/room-access.js','naval/access.js','naval/ficha.js','personagem/verificador.js','naval/equipamento-acao.js','naval/modo-acao.js','naval/mestre-regras.js','naval/mestre-grid.js','naval/mestre.js','naval/manual-mesa.js','naval/panel.js','personagem/trilhas.js','personagem/criacao.js','personagem/progresso.js','personagem/level-up.js','personagem/level-up-host.js','personagem/em-jogo.js','naval/fullscreen.js','naval/tema-mesa.js','naval/ui-modal.js'].map(read).join('\n;\n')
  +'\n/* NAVAL:JS:END */\n';
 return raw
  .replace(/\/\* NAVAL:CSS:START \*\/[\s\S]*?\/\* NAVAL:CSS:END \*\//,()=>css)
  .replace(/\/\* NAVAL:JS:START \*\/[\s\S]*?\/\* NAVAL:JS:END \*\/\n?/,()=>js);
}

function startServer(){
 const html=read('index.html');
 const svgPortrait='<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#2c5e63"/><circle cx="48" cy="36" r="18" fill="#f5e6c7"/></svg>';
 const srv=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://127.0.0.1');
  if(u.pathname==='/fake-portrait.svg'){
   res.writeHead(200,{'Content-Type':'image/svg+xml'});
   return res.end(svgPortrait);
  }
  if(u.pathname.startsWith('/assets-gemini/')){
   const f=path.join(repo,'assets-gemini',path.basename(u.pathname));
   if(!fs.existsSync(f))return res.writeHead(404).end();
   res.writeHead(200,{'Content-Type':f.endsWith('.png')?'image/png':'image/jpeg'});
   return fs.createReadStream(f).pipe(res);
  }
  if(u.pathname==='/'||u.pathname==='/index.html'){
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
   return res.end(html);
  }
  res.writeHead(404).end();
 });
 return new Promise(resolve=>srv.listen(0,'127.0.0.1',()=>resolve(srv)));
}

async function measureContrast(page,selector){
 return page.evaluate(sel=>{
  const rgb=s=>{const m=String(s||'').match(/rgba?\(([^)]+)\)/);return m?m[1].split(',').map(Number):null};
  const lum=c=>{const lin=x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4};return .2126*lin(c[0])+.7152*lin(c[1])+.0722*lin(c[2])};
  const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
  const out=[];
  for(const e of document.querySelectorAll(sel)){
   if(!e.getClientRects().length)continue;
   const st=getComputedStyle(e);
   if(st.visibility==='hidden'||st.display==='none')continue;
   if(!e.textContent.trim()&&!e.matches('input,textarea,select'))continue;
   let b=e,bg=null;
   while(b){
    const c=rgb(getComputedStyle(b).backgroundColor);
    if(c&&(c.length<4||c[3]>0.5)){bg=c;break}
    b=b.parentElement;
   }
   if(!bg)continue;
   const fg=rgb(st.color);
   if(!fg)continue;
   out.push({text:(e.textContent.trim()||e.placeholder||e.id||e.tagName).slice(0,45),tag:e.tagName,ratio:Number(ratio(fg,bg).toFixed(2)),fg:st.color,bg:getComputedStyle(b).backgroundColor,opacity:st.opacity});
   if(e.matches('input,textarea')&&e.placeholder){
    const ps=getComputedStyle(e,'::placeholder');
    const pfg=rgb(ps.color);
    if(pfg)out.push({text:'placeholder:'+e.placeholder.slice(0,30),tag:'PLACEHOLDER',ratio:Number(ratio(pfg,bg).toFixed(2)),fg:ps.color,bg:getComputedStyle(b).backgroundColor,opacity:ps.opacity});
   }
  }
  return out;
 },selector);
}

async function testLogin(br,url,width,height){
 const page=await br.newPage({viewport:{width,height}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());
 await page.goto(url);
 await page.evaluate(()=>{
  document.body.dataset.temaMesa='true';
  document.body.dataset.tema='historico';
  ForjaAccess.lock('Entrar na mesa','Escolha seu perfil ou crie um novo jogador.');
  const actions=document.querySelector('#pirateLoginActions');
  const status=document.querySelector('#pirateLoginStatus');
  const mount=document.createElement('div');mount.className='room-access-mount';
  actions.replaceChildren(mount);
  const client={
   list:async()=>({ok:true,perfis:[{id:'mestre',name:'Mestre'},{id:'mp-link-'+'a'.repeat(32),name:'Ana de Teste'},{id:'mp-link-'+'b'.repeat(32),name:'Bruno de Teste'}]}),
   login:async(id,pw)=>({ok:false,error:pw?'invalid_credentials':'password_required'}),
   create:async()=>({ok:false,error:'profile_exists'}),
   protect:async()=>({ok:false,error:'invalid_password'})
  };
  window.__testClient=client;
  ForjaRoomAccess.mount(mount,{client,status});
 });
 await page.getByRole('button',{name:'Ana de Teste'}).waitFor();

 const checkGate=async stage=>{
  const rows=await measureContrast(page,'#pirateLogin h1,#pirateLogin h2,#pirateLogin h3,#pirateLogin p,#pirateLogin small,#pirateLogin button,#pirateLogin label span,#pirateLogin input');
  assert.ok(rows.length>0,`Sem elementos medidos em login ${width}/${stage}`);
  for(const r of rows){
   assert.ok(r.ratio>=4.5,`Contraste < 4.5 em ${width}/${stage}: ${JSON.stringify(r)}`);
   assert.equal(r.opacity,'1',`Opacity != 1 em ${width}/${stage}: ${JSON.stringify(r)}`);
  }
  const m=await page.evaluate(()=>{
   const gate=document.querySelector('#pirateLogin'),card=document.querySelector('.pirate-login-card'),r=card.getBoundingClientRect();
   const st=getComputedStyle(card);
   return {overflow:document.documentElement.scrollWidth>innerWidth+1,gateH:gate.getBoundingClientRect().height,vh:innerHeight,vw:innerWidth,cx:(r.left+r.right)/2,cy:(r.top+r.bottom)/2,bottom:r.bottom,anim:st.animationName,tr:st.transform};
  });
  assert.equal(m.overflow,false,`Overflow horizontal no login ${width}/${stage}`);
  assert.equal(m.anim,'none');
  assert.equal(m.tr,'none');
  assert.ok(Math.abs(m.cx-width/2)<2,`Cartão não centralizado horizontalmente em ${width}/${stage}`);
  if(m.bottom<=m.vh)assert.ok(Math.abs(m.cy-m.vh/2)<2,`Cartão não centralizado verticalmente em ${width}/${stage}`);
  return Math.min(...rows.map(x=>x.ratio));
 };

 const minPerfis=await checkGate('perfis');
 await page.getByRole('button',{name:'Mestre',exact:true}).click();
 await page.locator('#room-entry-password').fill('errada');
 await page.getByRole('button',{name:'Entrar',exact:true}).click();
 await page.getByText('Senha incorreta ou perfil indisponível.').waitFor();
 const minErro=await checkGate('erro');

 await page.evaluate(()=>{
  document.body.classList.remove('pirate-auth-locked');
  document.querySelector('#pirateLogin').hidden=true;
  ForjaRoomAccess.openPassword({client:window.__testClient});
 });
 await page.getByLabel('Nova senha',{exact:true}).waitFor();
 const dlgRows=await measureContrast(page,'.room-access-dialog h2,.room-access-dialog p,.room-access-dialog button,.room-access-dialog label span,.room-access-dialog input');
 for(const r of dlgRows)assert.ok(r.ratio>=4.5,`Contraste dialog senha ${width}: ${JSON.stringify(r)}`);
 const box=await page.locator('dialog.room-access-dialog[open]').boundingBox();
 assert.ok(Math.abs(box.x+box.width/2-width/2)<2,`Dialog senha fora do centro X em ${width}`);
 assert.ok(Math.abs(box.y+box.height/2-height/2)<2,`Dialog senha fora do centro Y em ${width}`);
 assert.deepEqual(errors,[]);
 await page.close();
 console.log(`PASS login ${width}x${height} | min AA perfis=${minPerfis} erro=${minErro} dialog=${Math.min(...dlgRows.map(x=>x.ratio))}`);
}

async function testMestreAndModals(br,url,width,height){
 const page=await br.newPage({viewport:{width,height}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());
 await page.goto(url);
 const portraitUrl=url+'fake-portrait.svg';

 await page.evaluate(({ship,portraitUrl})=>{
  document.body.dataset.temaMesa='true';
  document.body.dataset.tema='historico';
  window.ForjaNaval=window.ForjaNaval||{};
  window.ForjaNaval.imageURL=u=>u==='portrait://vitor'?portraitUrl:'';
  const names=['Aline','Lia','Vítor','Xico','Yara','Zeca'];
  const players={};
  names.forEach((name,i)=>{
   const id=name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
   players[id]={name,wounds:i%2,maxWounds:3,portrait:id==='vitor'?'portrait://vitor':'',play:{bennies:3}};
  });
  const room={players,ship:{...ship,name:'Vento Sul',commonCrew:8,cp:2,morale:3}};
  const scenes={s1:{name:'Porto',at:1,npcs:{n1:{name:'Guarda',count:2,attrs:{vigor:6},skills:'Lutar d6'}}}};
  const db={ref(key){return {on(ev,cb){cb({val:()=>key.endsWith('/scenes')?scenes:null})},off(){},async set(){}}}};
  window.__mock={id:'mock',mode:'firebase',read:()=>room,db,async tradeResources(what,id){
   const before=players[id],after=ForjaRecursos.apply(before,typeof what==='function'?what(before):what);
   players[id]=after;return {before,after};
  }};
  ForjaAccess.lock('Teste','');
  document.body.classList.remove('pirate-auth-locked');
  document.querySelector('#pirateLogin').hidden=true;
  ForjaAccess.isAdmin=()=>true;
  ForjaMestre.attach(window.__mock,true);
 },{ship,portraitUrl});

 // 1) Footer AA e menu #fileActions no app
 const footRows=await measureContrast(page,'body > .foot, body > footer');
 assert.ok(footRows.length>0);
 for(const r of footRows)assert.ok(r.ratio>=4.5,`Contraste footer ${width}: ${JSON.stringify(r)}`);

 await page.locator('#toggleFiles').click();
 await page.locator('#fileActions.mobile-visible').waitFor();
 const menuRows=await measureContrast(page,'#fileActions.mobile-visible button');
 assert.ok(menuRows.length>0,`Sem botões medidos em #fileActions ${width}`);
 for(const r of menuRows)assert.ok(r.ratio>=4.5,`Contraste menu #fileActions ${width}: ${JSON.stringify(r)}`);
 await page.locator('#toggleFiles').click();

 // 2) Aba Mestre: iniciar fechado + retrato preservado + grid ancorado
 await page.locator('#tabMestre').click();
 assert.equal(await page.locator('.ms-pc.aberto').count(),0,`Painel Mestre deve iniciar fechado em ${width}`);
 const vitorImg=await page.locator('.ms-pc [data-id="vitor"] img').getAttribute('src');
 assert.equal(vitorImg,portraitUrl,'Retrato via ForjaNaval.imageURL deve ser preservado');

 const gridState=async()=>page.evaluate(async()=>{
  const anims=document.getAnimations();
  const animDurations=anims.map(a=>a.effect?.getTiming?.().duration).filter(Boolean);
  await Promise.all(anims.map(a=>a.finished.catch(()=>{})));
  const cards=[...document.querySelectorAll('#mestrePanel .ms-mesa > .ms-pc')];
  const byId={};
  for(const c of cards){
   const id=c.querySelector('[data-ms="abre"]').dataset.id;
   const st=getComputedStyle(c);
   const r=c.getBoundingClientRect();
   byId[id]={row:st.getPropertyValue('--ms-grid-row').trim(),col:st.getPropertyValue('--ms-grid-column').trim(),left:r.left,right:r.right,top:r.top,bottom:r.bottom,open:c.classList.contains('aberto')};
  }
  const vals=Object.values(byId);
  let overlap=false;
  for(let i=0;i<vals.length;i++)for(let j=i+1;j<vals.length;j++){
   const a=vals[i],b=vals[j];
   if(a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1)overlap=true;
  }
  return {byId,overlap,animDurations,overflow:document.documentElement.scrollWidth>innerWidth+1};
 });

 const base=await gridState();
 assert.equal(base.overlap,false,`Sobreposição inicial em ${width}`);
 assert.equal(base.overflow,false,`Overflow horizontal no Mestre fechado em ${width}`);

 await page.locator('.ms-pc .ms-topo[data-id="vitor"]').click();
 const afterVitor=await gridState();
 assert.equal(afterVitor.byId.vitor.open,true);
 assert.equal(afterVitor.byId.vitor.row,base.byId.vitor.row,`Vítor mudou de linha em ${width}`);
 assert.equal(afterVitor.overlap,false,`Sobreposição com Vítor aberto em ${width}`);
 assert.equal(afterVitor.overflow,false,`Overflow horizontal com Vítor aberto em ${width}`);
 if(width===1440){
  assert.equal(afterVitor.byId.vitor.col,'2 / span 2');
  assert.equal(afterVitor.byId.aline.row,base.byId.aline.row);
  assert.notEqual(afterVitor.byId.lia.row,base.byId.lia.row,'Lia deve ser empurrada para baixo');
  assert.ok(afterVitor.animDurations.includes(250),'Animação FLIP deve ser de 250ms');
 }

 const liaBefore=afterVitor.byId.lia.row;
 await page.locator('.ms-pc .ms-topo[data-id="lia"]').click();
 const afterLia=await gridState();
 assert.equal(afterLia.byId.lia.open,true);
 assert.equal(afterLia.byId.lia.row,liaBefore,`Lia deve ancorar na linha visual atual em ${width}`);
 assert.equal(afterLia.overlap,false,`Sobreposição com Lia aberta em ${width}`);

 await page.locator('.ms-pc .ms-topo[data-id="lia"]').click();
 assert.equal(await page.locator('.ms-pc.aberto').count(),0);

 // 3) Modais legados: paleta náutica AA, 100ms, reduced-motion, Escape/click exterior seguros
 await page.evaluate(()=>document.getElementById('glossaryDialog').showModal());
 const modalCheck=await page.evaluate(()=>{
  const d=document.getElementById('glossaryDialog'),st=getComputedStyle(d);
  return {bg:st.backgroundColor,animDur:st.animationDuration,animName:st.animationName,open:d.open};
 });
 assert.equal(modalCheck.open,true);
 assert.equal(modalCheck.bg,'rgb(245, 230, 199)','Modal legado deve usar paleta náutica #f5e6c7');
 assert.equal(modalCheck.animDur,'0.1s','Modal legado deve abrir em 100ms');

 const glossRows=await measureContrast(page,'#glossaryDialog h2,#glossaryDialog button,#glossaryDialog input,#glossaryDialog select');
 for(const r of glossRows)assert.ok(r.ratio>=4.5,`Contraste glossaryDialog ${width}: ${JSON.stringify(r)}`);

 await page.locator('#glossarySearch').fill('Abalado');
 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>!document.getElementById('glossaryDialog').open,{timeout:1000});

 await page.evaluate(()=>document.getElementById('glossaryDialog').showModal());
 await page.mouse.click(2,2);
 await page.waitForFunction(()=>!document.getElementById('glossaryDialog').open,{timeout:1000});

 await page.evaluate(()=>{
  const d=document.getElementById('navalDialog');
  document.getElementById('navalDialogTitle').textContent='Editar nome';
  document.getElementById('navalDialogText').textContent='Informe o novo nome.';
  const inp=document.getElementById('navalDialogInput');
  inp.hidden=false;inp.value='';inp.placeholder='Nome do navio';
  d.showModal();
 });
 const navDlgRows=await measureContrast(page,'#navalDialog h2,#navalDialog p,#navalDialog input,#navalDialog button');
 for(const r of navDlgRows)assert.ok(r.ratio>=4.5,`Contraste navalDialog ${width}: ${JSON.stringify(r)}`);

 await page.locator('#navalDialogInput').fill('Albatroz Editado');
 await page.keyboard.press('Escape');
 await page.waitForTimeout(140);
 const afterEsc=await page.evaluate(()=>({
  open:document.getElementById('navalDialog').open,
  val:document.getElementById('navalDialogInput').value
 }));
 assert.equal(afterEsc.open,true,'Escape NÃO pode fechar modal com edição');
 assert.equal(afterEsc.val,'Albatroz Editado','Texto editado deve ser preservado');

 await page.mouse.click(2,2);
 await page.waitForTimeout(140);
 assert.equal(await page.evaluate(()=>document.getElementById('navalDialog').open),true,'Clique fora NÃO pode fechar modal com edição');
 assert.equal(await page.locator('#navalDialogInput').inputValue(),'Albatroz Editado');

 await page.locator('#navalDialogCancel').click();
 assert.equal(await page.evaluate(()=>document.getElementById('navalDialog').open),false);

 await page.emulateMedia({reducedMotion:'reduce'});
 await page.evaluate(()=>document.getElementById('campaignRulesDialog').showModal());
 const reduced=await page.evaluate(()=>{
  const d=document.getElementById('campaignRulesDialog'),st=getComputedStyle(d);
  return {dur:st.transitionDuration,anim:st.animationName};
 });
 assert.equal(reduced.dur,'0s','prefers-reduced-motion deve zerar transition-duration');
 assert.equal(reduced.anim,'none','prefers-reduced-motion deve desativar animation');
 await page.keyboard.press('Escape');
 assert.equal(await page.evaluate(()=>document.getElementById('campaignRulesDialog').open),false,'Escape em reduced-motion fecha imediatamente');

 assert.deepEqual(errors,[]);
 await page.close();
 console.log(`PASS mestre+modais+footer ${width}x${height} | footer min AA=${Math.min(...footRows.map(x=>x.ratio))} | modal min AA=${Math.min(...navDlgRows.map(x=>x.ratio))}`);
}

(async()=>{
 const srv=await startServer();
 const url='http://127.0.0.1:'+srv.address().port+'/';
 const br=await chromium.launch({headless:true});
 try{
  for(const [w,h] of [[390,844],[686,900],[1440,900]]){
   await testLogin(br,url,w,h);
   await testMestreAndModals(br,url,w,h);
  }
 }finally{
  await br.close();
  srv.closeAllConnections();
  srv.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
