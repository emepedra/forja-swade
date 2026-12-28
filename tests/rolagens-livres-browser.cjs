const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
const FG=require('./fg-simulado.cjs'),A=require('../naval/acao.js'),{dec}=require('../personagem/ficha-fg.js');
(async()=>{assert.ok(FG.available,'fengari indisponível');const w=FG.world(47841,[['id-1','Pessoa de teste',0]]);
 w.text('id-1','skills.id-00001.name','(Unskilled)');w.die('id-1','skills.id-00001.skill','d4');
 w.text('id-1','skills.id-00002.name','Fighting');w.die('id-1','skills.id-00002.skill','d8');
 w.die('id-1','agility','d6');w.weapon('id-1','id-00001','Espada');
 const {scene,sheets}=A.read(w.eval('MesaPirataAcao.scene()'),dec);assert.equal(scene.list.length,0);
 const browser=await chromium.launch({headless:true});try{for(const width of [390,1440]){
 const page=await browser.newPage({viewport:{width,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));try{
 page.setDefaultTimeout(8500);await page.route('**/*',r=>r.request().url().startsWith('file:')||r.request().url().startsWith('data:')?r.continue():r.abort());
 await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
 await page.evaluate(()=>{S.name='Pessoa de teste';S.phase='play';renderContent()});
 const ready=page.locator('#criacao [data-k="ficha"]');if(await ready.isVisible())await ready.click();
 await page.evaluate(state=>{
   window.__reqs=[];window.__subs={};
   const db={ref(path){return{on(event,fn){window.__subs[path]=fn;if(path.endsWith('/scene'))fn({val:()=>null});if(path.endsWith('/state'))fn({val:()=>state})},off(){},set(q){window.__reqs.push(q);return Promise.resolve()}}}};
   ForjaModoAcao.attach({mode:'firebase',subscribe(cb){cb(this.read(),true);return()=>{}},id:'testroom',stamp:0,db,read:()=>({players:{player:{name:'Pessoa de teste',wounds:0,maxWounds:3}}})},'player');
 },sheets['id-1']);
 const box=page.locator('#modoAcao'),rolls=page.locator('#emJogo').getByRole('button',{name:'Rolagens',exact:true});await rolls.waitFor();assert.equal(await box.isVisible(),false);
 await rolls.click();await box.waitFor();assert.equal(await box.locator('h2').textContent(),'Rolagens');assert.equal(await box.locator('.acao-ordem').count(),0);assert.equal(await box.getByText('Espada').count(),0);
 for(const [label,kind,item] of [['Teste sem perícia','s','id-00001'],['Fighting','s','id-00002'],['Agilidade','a','agility']]){
  await box.getByRole('button',{name:new RegExp('^'+label)}).click();await box.getByRole('button',{name:new RegExp('^Rolar '+label+' sem alvo')}).click();
  const req=await page.evaluate(()=>window.__reqs.at(-1));assert.equal(req.target,'x');assert.equal(req.kind,kind);assert.equal(req.item,item);assert.ok(A.valid(req));
  w.run('MesaPirataAcao.run(DB.findNode("charsheet.id-1"),'+JSON.stringify(req.id)+','+JSON.stringify(req.target)+','+JSON.stringify(req.kind)+','+JSON.stringify(req.item)+')');assert.match(w.get('id-1','mesapirata.acao'),/-ok$/);
  await page.evaluate(({id,state})=>window.__subs['forjaNaval/actions/testroom/player/state']({val:()=>({...state,done:{id,code:'ok'}})}),{id:req.id,state:sheets['id-1']});
  await box.getByText('Rolagem feita',{exact:false}).waitFor();
 }
 await box.getByRole('button',{name:'Ver ficha'}).click();assert.equal(await box.isVisible(),false);assert.equal(await rolls.isVisible(),true);
 await page.evaluate(()=>window.__subs['forjaNaval/actions/testroom/player/state']({val:()=>null}));await rolls.waitFor();await rolls.click();await box.getByText(/não recebeu ações do Fantasy Grounds/i).waitFor();await box.getByRole('button',{name:'Ver ficha'}).click();
 assert.deepEqual(errors,[]);console.log('PASS '+width+'px: acesso normal pela ficha, três rolagens sem alvo, retorno e indisponibilidade da ponte.');
 }finally{await page.close()}
 }}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
