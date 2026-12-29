// Browser integration, no network, no Firebase and no campaign data. Run after naval/build.cjs.
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url');
const index=pathToFileURL(process.env.FORJA_TEST_INDEX||path.resolve(__dirname,'../index.html')).href;
(async()=>{const browser=await chromium.launch({headless:true});try{
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const ctx=await browser.newContext({viewport,isMobile:viewport.width<500,hasTouch:viewport.width<500});const p=await ctx.newPage(),errors=[];
  try{
   p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8500);
   await p.route('**/*',r=>r.request().url().startsWith('file:')||r.request().url().startsWith('data:')?r.continue():r.abort());
   await p.goto(index);
   assert.equal(await p.evaluate(()=>typeof window.ForjaEmJogo?.render),'function','Build sem o componente em jogo');
   assert.equal(await p.evaluate(()=>typeof window.ForjaLevelUpHost?.open),'function','Build sem o level up real');
   // Fixture finalizada dispara a mesma transição de fase da criação. Os testes de criação cobrem o preenchimento.
   await p.evaluate(()=>{S.name='Timoneira de teste';S.concept='Pilota';S.phase='play';renderContent()});
   const ready=p.locator('#criacao [data-k="ficha"]');if(await ready.isVisible())await ready.click();
   const game=p.locator('#emJogo'),key=label=>game.getByRole('button',{name:label,exact:true});
   await game.waitFor();assert.equal(await game.locator('h2').textContent(),'Timoneira de teste');assert.equal(await p.locator('#sheetPanel').isVisible(),false);
   assert.equal(await game.locator('#fichaConta').isVisible(),true,'Estado da conta oculto');
   await key('Adicionar ferimento do personagem').click();await p.waitForFunction(()=>S.currentWounds===1);
   await key('Marcar Abalado').click();await p.waitForFunction(()=>S.recursos?.shaken===1);
   assert.equal(await key('Gastar um Ponto de Poder').count(),0);
   assert.equal(await key('Consultar ficha').count(),0);
   await p.locator('#toggleFiles').click();
   await p.locator('#fileActions').getByRole('button',{name:'Consultar ficha',exact:true}).click();
   await game.locator('summary').filter({hasText:'Equipamentos'}).click();
   assert.equal(await game.locator('.ej-consulta details[open]').count(),1);assert.equal(await game.locator('.ej-consulta input,.ej-consulta select').count(),0);
   await key('Voltar ao resumo').click();assert.equal(await game.locator('.ej-consulta').count(),0);
   await p.locator('#toggleFiles').click();await p.locator('#fileActions #forjaLevelUp').click();const dial=p.locator('dialog.forja-level-up[open]');await dial.waitFor();
   await dial.getByRole('button',{name:/^Guardar progresso/}).click();await dial.getByRole('button',{name:'Revisar progresso'}).click();await dial.getByRole('button',{name:'Confirmar progresso'}).click();
   await p.waitForFunction(()=>S.advances===1);await dial.getByRole('button',{name:'Rever último progresso'}).click();await dial.getByRole('button',{name:'Desfazer último progresso'}).click();await p.waitForFunction(()=>S.advances===0);
   await dial.getByRole('button',{name:'Fechar'}).click();assert.equal(await p.evaluate(()=>S.currentWounds),1);
   await p.evaluate(()=>{S.arcane=Object.keys(arcaneCounts)[0];S.edges['antecedente-arcano']=1;renderContent()});await key('Gastar um Ponto de Poder').waitFor();
   assert.ok((await game.boundingBox()).width<=viewport.width+1);assert.ok(await game.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
   await p.locator('#tabNavios').click();assert.equal(await game.isVisible(),false);await p.locator('#tabPersonagem').click();await game.waitFor();
   await p.evaluate(()=>{S.phase='creation';renderContent()});await p.waitForFunction(()=>!document.body.classList.contains('forja-em-jogo'));assert.equal(await game.isVisible(),false);
   assert.deepEqual(errors,[]);console.log('PASS: '+viewport.width+'px, criação → em jogo → progresso confirmado e desfeito; conta, recursos, consulta, PP condicional, navios e retorno.');
  }finally{await ctx.close()}
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
