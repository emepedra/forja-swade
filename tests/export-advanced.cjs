const a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright'),fs=require('node:fs');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});try{for(const width of [390,1440]){const p=await b.newPage({viewport:{width,height:844},acceptDownloads:true});try{let downloads=0;p.on('download',()=>downloads++);await p.route(/^https?:/,r=>r.abort());await p.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
 const menu=p.locator('#fileActions'),toggle=p.locator('#toggleFiles');a.equal(await menu.isVisible(),false);a.equal(await p.locator('#criacao .ficha-arquivos-avancados').count(),0);
 await toggle.click();
 a.ok(await menu.locator('#toggleGuide').isVisible());
 a.equal(await menu.locator(':is(#importManual,#campaignRulesButton,#consultarFicha,#finalizeSheet):visible').count(),0);
 await toggle.click();await p.evaluate(()=>ForjaCriacao.mode(false));await toggle.click();a.equal(await menu.locator('#exportFG').isVisible(),true);a.equal(await p.getByRole('button',{name:'Enviar ao Fantasy Grounds',exact:true}).count(),1);
 // Pedra, 29/12/2026: PDF direto e backups recolhidos.
 const backup=menu.locator('details.menu-backup');
 a.ok(await menu.locator(':scope > #pdfSheet').isVisible());
 a.equal(await backup.evaluate(d=>d.open),false);
 await backup.locator('summary').click();
 for(const id of ['importSheet','export'])a.ok(await backup.locator('#'+id).isVisible());
 a.ok(await backup.getByRole('button',{name:'Baixar XML',exact:true}).isVisible());await toggle.click();
 await p.evaluate(()=>{S.name='Teste exportação';S.phase='play';renderContent()});const game=p.locator('#emJogo');await game.waitFor();a.equal(await game.getByRole('button',{name:'Enviar ao Fantasy Grounds',exact:true}).count(),0);await toggle.click();a.equal(await menu.locator('#toggleGuide').isVisible(),false);await menu.locator('#exportFG').click();// C9
await p.locator('#fgExportStatus').waitFor();a.match(await p.locator('#fgExportStatus').textContent(),/Entre no seu perfil/);a.equal(downloads,0);await p.locator('#fichaDialog .dialog-top button').click();a.equal(await game.locator('.ficha-arquivos-avancados').count(),0);
 await toggle.click();const [json]=await Promise.all([p.waitForEvent('download'),menu.locator('#export').click()]);a.match(json.suggestedFilename(),/\.json$/);const data=JSON.parse(fs.readFileSync(await json.path(),'utf8'));a.match(JSON.stringify(data),/Teste exporta/);a.equal(await menu.isVisible(),false);
 await toggle.click();const [xml]=await Promise.all([p.waitForEvent('download'),menu.getByRole('button',{name:'Baixar XML',exact:true}).click()]);a.match(xml.suggestedFilename(),/Fantasy-Grounds\.xml$/);a.match(fs.readFileSync(await xml.path(),'utf8'),/<root|<character/);a.equal(await menu.isVisible(),false);
 await toggle.click();const [chooser]=await Promise.all([p.waitForEvent('filechooser'),menu.locator('#importSheet').click()]);a.equal(await chooser.element().getAttribute('id'),'sheetFile');a.equal(await menu.isVisible(),false);
 console.log('PASS '+width+'px menu com backup, FG sem download automático, JSON/XML real, import original');
 }finally{await p.close()}}}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
