// Chromium real + Lua real da extensao em FG simulado; sem Firebase e sem campanha real.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
const FG=require('./fg-simulado.cjs'),A=require('../naval/acao.js'),{dec}=require('../personagem/ficha-fg.js');
(async()=>{assert.ok(FG.available,'fengari indisponível');const w=FG.world(47841,[['id-1','Pessoa de teste',0]]);
 w.text('id-1','skills.id-00001.name','(Unskilled)');w.die('id-1','skills.id-00001.skill','d4');
 w.text('id-1','skills.id-00001.bonuslist.id-00001.name','[Untrained]');w.put('id-1','skills.id-00001.bonuslist.id-00001.bonus',-2);
 w.combatant('id-00001','Pessoa de teste',{sheet:'id-1',side:'friend'});
 let {scene,sheets}=A.read(w.eval('MesaPirataAcao.scene()'),dec);scene.list[0].uid='player';
 const browser=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});try{for(const width of [390,1440]){
 const page=await browser.newPage({viewport:{width,height:844}});try{
 await page.route('**/*',r=>r.request().url().startsWith('file:')||r.request().url().startsWith('data:')?r.continue():r.abort());
 await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
 await page.evaluate(({scene,state})=>{
   window.__reqs=[];window.__subs={};
   const db={ref(path){return{on(event,fn){window.__subs[path]=fn;if(path.endsWith('/scene'))fn({val:()=>scene});if(path.endsWith('/state'))fn({val:()=>state})},off(){},set(q){window.__reqs.push(q);return Promise.resolve()}}}};
   ForjaModoAcao.attach({mode:'firebase',subscribe(cb){cb(this.read(),true);return()=>{}},id:'testroom',stamp:0,db,read:()=>({players:{player:{wounds:0,maxWounds:3}}})},'player');
 },{scene,state:sheets['id-1']});
 const box=page.locator('#modoAcao');await box.waitFor();
 const button=box.getByRole('button',{name:/^Teste sem perícia/});await button.waitFor();
 assert.match(await button.innerText(),/d4-2|d4−2/);assert.match(await button.innerText(),/mestre/);
 await button.click();await box.getByRole('button',{name:/^Rolar Teste sem perícia/}).click();
 const req=await page.evaluate(()=>window.__reqs[0]);assert.equal(req.kind,'s');assert.equal(req.item,'id-00001');assert.ok(A.valid(req));
 w.run('MesaPirataAcao.run(DB.findNode("charsheet.id-1"),'+JSON.stringify(req.id)+','+JSON.stringify(req.target)+','+JSON.stringify(req.kind)+','+JSON.stringify(req.item)+')');
 assert.match(w.rolls(),/teste:id-1.skills.id-00001.skill>/);
 assert.match(w.get('id-1','mesapirata.acao'),/-ok$/);
 await page.evaluate(({id,state})=>window.__subs['forjaNaval/actions/testroom/player/state']({val:()=>({...state,done:{id,code:'ok'}})}),{id:req.id,state:sheets['id-1']});
 await box.getByText('Rolagem feita',{exact:false}).waitFor();
 // Sem CT, a ação fica indisponível, da mesma forma que as demais ações.
 await page.evaluate(()=>window.__subs['forjaNaval/rooms/testroom/scene']({val:()=>null}));await box.getByText(/Nenhuma rolagem disponível nesta ficha agora/).waitFor();await box.getByRole('button',{name:'Ver ficha'}).click();assert.equal(await box.isVisible(),false);
 console.log('PASS '+width+'px: FG simulado anunciou nó oficial, clique -> pedido -> Lua -> confirmação.');
 }finally{await page.close()}
 }}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
