const a=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const url='file://'+path.join(__dirname,'..','index.html').replace(/\\/g,'/');
(async()=>{const br=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});try{
 for(const [name,options,patch] of [
 ['desktop',{viewport:{width:1440,height:900}},null],
 ['android',{viewport:{width:390,height:844},isMobile:true,hasTouch:true},null],
 ['iphone sem API',{viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Version/26.0 Mobile Safari/604.1'},()=>{Object.defineProperty(Document.prototype,'fullscreenEnabled',{get:()=>false});Object.defineProperty(Document.prototype,'webkitFullscreenEnabled',{get:()=>false})}],
 ['PWA',{viewport:{width:390,height:844},isMobile:true,hasTouch:true},()=>{Object.defineProperty(navigator,'standalone',{value:true})}],
 ['permission denied',{viewport:{width:390,height:844},isMobile:true,hasTouch:true},()=>{Object.defineProperty(Document.prototype,'fullscreenEnabled',{get:()=>true});Element.prototype.requestFullscreen=()=>Promise.reject(new Error('denied'))}]
 ]){
 const ctx=await br.newContext(options),p=await ctx.newPage();p.setDefaultTimeout(5000);await p.route('**/*',r=>r.request().url().startsWith('file:')||r.request().url().startsWith('blob:')?r.continue():r.abort());if(patch)await p.addInitScript(patch);
 await p.goto(url);const b=p.locator('#pirataFullscreen'),dialog=p.locator('#pirataFullscreenHelp');await b.waitFor({state:'attached'});
 if(name==='PWA'){a.equal(await b.isVisible(),false)}
 else{
 a.equal(await b.isVisible(),true);let box=await b.boundingBox();a.ok(box.height>=40);a.ok(box.x>=0&&box.x+box.width<=options.viewport.width+1);
 a.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 a.equal(await p.locator('#tabNavios').isVisible(),true);a.equal(await p.locator('#tabPersonagem').isVisible(),true);
 if(name==='desktop'||name==='android'){
  a.equal(await b.textContent(),'Tela cheia');await b.click();await p.waitForFunction(()=>document.fullscreenElement===document.documentElement);a.equal(await b.textContent(),'Sair da tela cheia');
  await b.click();await p.waitForFunction(()=>!document.fullscreenElement);a.equal(await b.textContent(),'Tela cheia');
 }else{
  await b.click();a.equal(await dialog.isVisible(),true);if(name==='iphone sem API')a.match(await dialog.innerText(),/Ocultar Barra de Ferramentas/);else a.match(await dialog.innerText(),/não autorizou/);
  await dialog.getByRole('button',{name:'Voltar ao jogo'}).click();a.equal(await dialog.isVisible(),false);a.equal(await p.evaluate(()=>!!document.fullscreenElement),false);
 }}
 console.log('PASS '+name);await ctx.close();
 }
 }finally{await br.close()}})().catch(e=>{console.error(e);process.exitCode=1});
