'use strict';
const a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const url=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
(async()=>{const br=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});try{
 for(const [name,width,height] of [['desktop',1440,900],['mobile',390,844]]){const p=await br.newPage({viewport:{width,height},isMobile:width<500,hasTouch:width<500}),errors=[];p.setDefaultTimeout(8500);p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',r=>r.request().url().startsWith('file:')||r.request().url().startsWith('data:')||r.request().url().startsWith('blob:')?r.continue():r.abort());
 await p.goto(url);const k=s=>p.locator('[data-k="'+s+'"]'),title=()=>p.locator('.criacao-corpo h2'),back=p.getByRole('button',{name:'← Voltar à criação guiada'});
 await title().waitFor();await p.fill('#criacaoNome','Lia de teste');await p.fill('#criacaoConceito','Navegadora');
 await k('passo-hindrances').click();await k('h-curioso2').click();await k('passo-attributes').click();await k('mais-Agilidade').click();
 const original=await p.evaluate(()=>({id:S.characterId,name:S.name,agi:S.attrs.Agilidade,hind:S.hindrances,concept:S.concept}));a.equal(original.agi,6);
 a.equal(await k('completa').count(),0);await p.evaluate(()=>ForjaCriacao.mode(false));await back.waitFor();a.equal(await p.locator('#criacao').isVisible(),false);a.equal(await p.locator('#graph').isVisible(),true);
 let box=await back.boundingBox();a.ok(box.y>=0&&box.y+box.height<=height&&box.x>=0&&box.x+box.width<=width+1&&box.height>=44);
 a.equal(await p.evaluate(()=>document.activeElement.id),'voltarCriacao');
 await p.screenshot({path:path.resolve(__dirname,'../voltar-'+name+'.png')});
 await p.locator('#name').fill('Lia do Porto');a.equal(await p.evaluate(()=>S.name),'Lia do Porto');
 await back.click();await title().waitFor();a.equal(await title().textContent(),'Atributos');a.equal(await back.isVisible(),false);
 let after=await p.evaluate(()=>({id:S.characterId,name:S.name,agi:S.attrs.Agilidade,hind:S.hindrances,concept:S.concept}));a.deepEqual(after,{...original,name:'Lia do Porto'});a.equal(await p.evaluate(()=>document.activeElement.tagName),'H2');
 await k('mais-Vigor').click();a.equal(await k('completa').count(),0);await p.evaluate(()=>ForjaCriacao.mode(false));await back.waitFor();await p.reload();await back.waitFor();a.equal(await p.evaluate(()=>S.attrs.Vigor),6);a.equal(await p.evaluate(()=>S.characterId),original.id);
 // Na outra aba, o controle de Personagem não deve aparecer.
 await p.locator('#tabNavios').click();a.equal(await back.isVisible(),false);await p.locator('#tabPersonagem').click();await back.waitFor();
 await back.click();a.equal(await title().textContent(),'Atributos');a.equal(await p.evaluate(()=>S.attrs.Vigor),6);
 // Uma ficha finalizada em jogo jamais é levada de volta ao modo de criação.
 await p.evaluate(()=>{S.phase='play';renderContent()});const ready=k('ficha');if(await ready.isVisible())await ready.click();await p.locator('#emJogo').waitFor();a.equal(await back.isVisible(),false);a.equal(await p.evaluate(()=>S.characterId),original.id);
 await p.locator('#toggleFiles').click();
 await p.locator('#fileActions').getByRole('button',{name:'Consultar ficha'}).click();await p.getByRole('button',{name:'Voltar ao resumo'}).click();a.equal(await p.locator('.ej-consulta').count(),0);a.deepEqual(errors,[]);
 console.log('PASS '+name+': volta visível, edição compartilhada, etapa e id preservados, reload, navios e fase em jogo protegidos.');await p.close();
 }
 }finally{await br.close()}})().catch(e=>{console.error(e);process.exitCode=1});
