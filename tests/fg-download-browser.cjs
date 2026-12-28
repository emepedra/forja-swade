'use strict';
// Real browser download from the local candidate, with isolated fictitious Mestre profile.
const a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto');
let chromium;for(const m of ['playwright','../design/node_modules/playwright'])try{({chromium}=require(m));break}catch{}
if(!chromium)throw Error('Playwright não disponível');
const root=path.resolve(__dirname,'..'),downloads=fs.existsSync(path.join(root,'downloads','manifesto-ponte-0.9.4.json'))?path.join(root,'downloads'):path.join(root,'firebase-public','downloads'),manifest=JSON.parse(fs.readFileSync(path.join(downloads,'manifesto-ponte-0.9.4.json'),'utf8'));
const ship=require('../naval/model.js').createModel(require('../naval/catalog.json')).initial('escuna');
const files=new Set([manifest.zip.file,manifest.extension.file,manifest.guide.file,manifest.manifest]),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1'),name=u.pathname.split('/').pop();
 if(u.pathname==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');fs.createReadStream(path.join(root,'index.html')).pipe(res);return}
 if(u.pathname==='/downloads/'+name&&files.has(name)){res.setHeader('Content-Type','application/octet-stream');res.setHeader('Content-Disposition','attachment; filename="'+name+'"');fs.createReadStream(path.join(downloads,name)).pipe(res);return}
 if(/^\/assets-gemini\/[A-Za-z0-9-]+\.(png|jpe?g)$/i.test(u.pathname)){const f=path.join(root,u.pathname.slice(1));if(fs.existsSync(f)){res.setHeader('Content-Type',name.endsWith('.png')?'image/png':'image/jpeg');fs.createReadStream(f).pipe(res);return}}
 res.writeHead(404).end();
});
(async()=>{
 await new Promise((ok,no)=>server.listen(0,'127.0.0.1',ok).on('error',no));
 const origin='http://127.0.0.1:'+server.address().port,br=await chromium.launch({headless:true});
 try{
  for(const width of [390,1440]){
   const ctx=await br.newContext({viewport:{width,height:844},isMobile:width===390,hasTouch:width===390,acceptDownloads:true});
   try{
    const page=await ctx.newPage();page.setDefaultTimeout(7000);page.on('pageerror',e=>console.error(e.message));
    await page.route(/^https?:/,r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
    await page.goto(origin+'/');
    await page.evaluate(ship=>{
     const room={players:{p0:{name:'Teste',wounds:0,maxWounds:3,play:{bennies:3}}},ship:{...ship,name:'Vento Sul',commonCrew:8,cp:2,morale:3}},db={ref:()=>({on:(event,cb)=>cb({val:()=>null}),off(){}})};
     ForjaAccess.lock('Teste','');document.body.classList.remove('pirate-auth-locked');document.querySelector('#pirateLogin').hidden=true;
     ForjaAccess.isAdmin=()=>true;ForjaMestre.attach({id:'ficticio',mode:'firebase',read:()=>room,db},true);
    },ship);
    await page.locator('#tabMestre').click();await page.locator('#ms-fg-summary').click();
    for(const [id,entry] of [['#ms-fg-zip',manifest.zip],['#ms-fg-ext',manifest.extension],['#ms-fg-guia',manifest.guide]]){
     const [download]=await Promise.all([page.waitForEvent('download'),page.locator(id).click()]);
     a.equal(download.suggestedFilename(),entry.file);a.equal(sha(fs.readFileSync(await download.path())),entry.sha256);
    }
    const overflow=await page.locator('#ms-fg-ajuda').evaluate(el=>el.scrollWidth>el.clientWidth+1);a.equal(overflow,false);
    if(process.env.FOTOS)await page.screenshot({path:path.join(process.env.FOTOS,'download-mestre-'+width+'.png')});
    console.log('PASS '+width+'px: 3 downloads HTTP e SHA256, sem overflow no guia.');
   }finally{await ctx.close()}
  }
 }finally{await br.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});

