const a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch({headless:true});try{for(const viewport of [{width:390,height:844},{width:1440,height:900}]){
 const p=await b.newPage({viewport});await p.route('**/*',r=>/^(file:|blob:)/.test(r.request().url())?r.continue():r.abort());await p.goto(pathToFileURL(path.join(__dirname,'..','index.html')).href);
 const k=s=>p.locator('[data-k="'+s+'"]');await p.locator('#criacaoNome').waitFor();a.equal(await p.locator('.criacao-corpo h2').innerText(),'Nome e conceito');
 a.equal(await p.locator('[data-k^="raca-"]').count(),0);a.equal(await p.evaluate(()=>S.race),'human');a.equal(await p.locator('#race').isVisible(),false);
 await p.fill('#criacaoNome','Pessoa fictícia');await p.fill('#criacaoConceito','Navegador');
 a.equal(await k('completa').count(),0);await p.evaluate(()=>ForjaCriacao.mode(false));a.equal(await p.locator('#race').isVisible(),false);a.equal(await p.evaluate(()=>S.race),'human');
 if(viewport.width===390)await p.click('#toggleFiles');await p.click('#abrirCriacao');a.equal(await p.locator('.criacao-corpo h2').innerText(),'Nome e conceito');
 a.equal(await p.locator('#criacaoNome').inputValue(),'Pessoa fictícia');await p.reload();a.equal(await p.evaluate(()=>S.race),'human');
 console.log('PASS '+viewport.width+'px: new human, no race selector in either creation mode, name/concept preserved');await p.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
