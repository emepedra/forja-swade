// Roda o componente e os catálogos reais, sem login, Firebase ou dependência do FG.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright'),root=path.join(__dirname,'..');
const html=`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/personagem/level-up.css"><title>Teste da evolução</title><button id="open" disabled>Level up</button><script src="/personagem/creation-rules.js"></script><script src="/personagem/progresso.js"></script><script src="/personagem/level-up.js"></script><script>
(async()=>{const [catalog,races,powers,gear]=await Promise.all(['catalogo','racas','poderes','equipamentos'].map(n=>fetch('/'+n+'.json').then(r=>r.json())));const rules=ForjaCreationRules.createRules({catalog,races,powers,gear});window.s=JSON.parse(localStorage.getItem('demo'))||{...rules.initialSheet(),name:'Timoneira',phase:'play',currentWounds:2};const b=document.querySelector('#open');b.disabled=false;b.onclick=()=>ForjaLevelUp.open({catalog,rules,sheet:()=>s,save:n=>{localStorage.setItem('demo',JSON.stringify(n));window.s=n}})})();
</script></html>`;
test('desktop e iPhone: escolher, revisar, confirmar, reabrir, desfazer',async()=>{
 const server=http.createServer((req,res)=>{if(req.url==='/'){res.end(html);return;}
  if(!/^\/(personagem\/(creation-rules\.js|progresso\.js|level-up\.js|level-up\.css)|(catalogo|racas|poderes|equipamentos)\.json)$/.test(req.url)){res.writeHead(404).end();return;}
  res.setHeader('content-type',req.url.endsWith('css')?'text/css':req.url.endsWith('js')?'text/javascript':'application/json');res.end(fs.readFileSync(path.join(root,req.url.slice(1))));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{browser=await chromium.launch();for(const [width,height] of [[390,844],[1440,900]]){const page=await browser.newPage({viewport:{width,height}});await page.goto('http://127.0.0.1:'+server.address().port);await page.getByRole('button',{name:'Level up'}).click();await page.getByRole('button',{name:/^Atributo/}).click();await page.getByLabel('Atributo',{exact:true}).selectOption('Vigor');await page.getByRole('button',{name:'Revisar progresso'}).click();a.match(await page.locator('dialog').innerText(),/Vigor: d4 → d6/);a.equal(await page.evaluate(()=>s.attrs.Vigor),4);
  a.ok(await page.locator('dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1));await page.getByRole('button',{name:'Confirmar progresso'}).click();a.equal(await page.evaluate(()=>s.advances),1);
  await page.reload();await page.getByRole('button',{name:'Level up'}).click();await page.getByRole('button',{name:'Rever último progresso'}).click();await page.getByRole('button',{name:'Desfazer último progresso'}).click();a.deepEqual(await page.evaluate(()=>[s.advances,s.attrs.Vigor,s.currentWounds]),[0,4,2]);await page.close();}}
 finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
});
