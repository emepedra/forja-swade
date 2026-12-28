'use strict';
const {chromium}=require('playwright'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN});try{
 for(const width of [390,1440]){
  const p=await b.newPage({viewport:{width,height:844},isMobile:width===390,hasTouch:width===390,deviceScaleFactor:1});
  const origin='http://127.0.0.1:9493',route=origin+'/?keep=1#personagem';let published='0.10.5',deny=false,fetches=0,navigations=0;
  await p.route('**/*',async r=>{
   const req=r.request(),u=new URL(req.url());if(u.origin!==origin&&u.protocol!=='data:')return r.abort();if(u.protocol==='data:')return r.continue();
   if(u.pathname==='/'&&req.resourceType()==='document'){navigations++;return r.fulfill({contentType:'text/html',body:html.replaceAll('0.10.5',published)});}
   if(u.pathname==='/'&&req.resourceType()==='fetch'){fetches++;if(deny)return r.abort();a.ok(u.searchParams.has('_mp_update'));return r.fulfill({contentType:'text/html',body:html.replaceAll('0.10.5',published)});}
   const target=path.join(root,u.pathname.replace(/^\//,''));if(target.startsWith(root)&&fs.existsSync(target)&&fs.statSync(target).isFile())return r.fulfill({path:target});return r.fulfill({status:404,body:'not found'});
  });
  const ensure=async()=>{await p.waitForSelector('#appUpdateButton',{state:'attached'});await p.evaluate(()=>{document.body.classList.remove('pirate-auth-locked');const l=document.getElementById('pirateLogin');if(l)l.hidden=true;});};
  const show=async()=>{if(!(await p.locator('#appUpdateButton').isVisible()))await p.locator('#toggleFiles').click();await p.locator('#appUpdateButton').waitFor({state:'visible'});a.equal(await p.locator('#appUpdateButton').count(),1)};
  await p.goto(route);await ensure();
  await p.evaluate(()=>{S.name='Ficha fictícia PWA';renderContent();localStorage.setItem('pwa-fixture-auth','persistente');sessionStorage.setItem('pwa-fixture-session','persistente');});
  await show();const initial=await p.evaluate(()=>({name:S.name,sheet:JSON.stringify(S),key:sheetKey,auth:localStorage.getItem('pwa-fixture-auth')}));
  a.equal(initial.name,'Ficha fictícia PWA');a.equal(await p.evaluate(()=>ForjaFicha.refreshReady()),true);a.equal(await p.evaluate(()=>localStorage.getItem(sheetKey)===JSON.stringify(S)),true);
  // Alteração local ainda não persistida bloqueia recarregamento.
  await p.evaluate(()=>{S.name='rascunho temporário'});await p.locator('#appUpdateButton').click();await p.locator('#appUpdateFeedback').getByText(/ainda não está guardada/).count().then(n=>{if(!n)throw Error('draft feedback missing')});a.equal(fetches,0);a.equal(navigations,1);
  await p.evaluate(()=>{S.name='Ficha fictícia PWA';renderContent()});await show();deny=true;await p.locator('#appUpdateButton').click();await p.locator('#appUpdateFeedback').filter({hasText:'Não foi possível conferir'}).waitFor();a.equal(navigations,1);a.equal(fetches,1);
  deny=false;published='0.10.6';await show();const nav=p.waitForURL(/_mp_update=/);await p.locator('#appUpdateButton').click();await nav;await ensure();
  a.equal(new URL(p.url()).searchParams.get('keep'),'1');a.equal(new URL(p.url()).hash,'#personagem');a.match(await p.locator('.forja-brand small').textContent(),/0\.10\.6/);
  const kept=await p.evaluate(()=>({name:S.name,key:sheetKey,auth:localStorage.getItem('pwa-fixture-auth'),session:sessionStorage.getItem('pwa-fixture-session'),stored:JSON.parse(localStorage.getItem(sheetKey)).name}));a.equal(kept.name,initial.name);a.equal(kept.stored,initial.name);a.equal(kept.auth,'persistente');a.equal(kept.session,'persistente');a.equal(fetches,2);a.equal(navigations,2);
  await show();a.ok((await p.locator('#appUpdateButton').boundingBox()).height>=44||width===1440);await p.screenshot({path:path.join(root,'app-update-'+width+'.png')});console.log('PASS',width,'unique menu action, pending/offline safe, fresh version, route and draft/session retained (synthetic storage)');await p.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});