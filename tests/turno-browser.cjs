const a=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const url='file://'+path.join(__dirname,'..','index.html').replace(/\\/g,'/');
(async()=>{const br=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});try{for(const [name,viewport] of [['mobile',{width:390,height:844}],['desktop',{width:1440,height:900}]]){
 const ctx=await br.newContext({viewport}),p=await ctx.newPage();await p.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());await p.goto(url);
 await p.evaluate(()=>{
  window.requests=[];window.turnos={scene:{round:3,list:[{id:'ct1',uid:'demo',name:'Oficial',pc:true,side:'aliado',turn:true}]},state:{targets:[],acts:[{kind:'t',item:'status',name:'Sua vez',note:'Ás de Paus'},{kind:'t',item:'pass-3',name:'Encerrar meu turno'},{kind:'t',item:'hold-3',name:'Ficar em espera (On Hold)'}]}};const callbacks={};
  const store={mode:'firebase',subscribe(cb){cb(this.read(),true);return()=>{}},id:'ficticio',stamp:0,read:()=>({players:{}}),db:{ref(path){const key=path.endsWith('/scene')?'scene':path.endsWith('/state')?'state':'ask';return {on(e,f){callbacks[key]=f;f({val:()=>window.turnos[key]})},off(){},set(x){window.requests.push(x);return Promise.resolve()}}}}};
  ForjaModoAcao.attach(store,'demo',true);window.replyTurn=()=>{window.turnos.state.done={id:window.requests[0].id,code:'ok'};callbacks.state({val:()=>window.turnos.state})};
 });
 const d=p.locator('#modoAcao');await d.waitFor();const turn=d.locator('.acao-turno');a.match(await turn.innerText(),/Ás de Paus/);
 const pass=turn.getByRole('button',{name:'Encerrar meu turno'});a.equal(await pass.isEnabled(),true);
 const b=await pass.boundingBox();a.ok(b.width>=100&&b.x>=0&&b.x+b.width<=viewport.width+1);
 await pass.click();let req=await p.evaluate(()=>window.requests[0]);a.equal(req.kind,'t');a.equal(req.item,'pass-3');a.equal(req.target,'-');a.equal(await pass.isDisabled(),true);
 await p.evaluate(()=>window.replyTurn());a.match(await d.locator('[role=status]').innerText(),/Turno atualizado/);console.log('PASS '+name);await ctx.close();
 }}finally{await br.close()}})().catch(e=>{console.error(e);process.exitCode=1});

