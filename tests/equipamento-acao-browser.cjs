'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch({headless:true, ...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});try{
 for(const viewport of [{width:390,height:844},{width:1440,height:900}]){
 const p=await b.newPage({viewport});await p.setContent('<main id="host"></main>');
 await p.addScriptTag({path:path.join(__dirname,'../naval/equipamento-acao.js')});
 await p.evaluate(()=>{window.sent=[];const rows=[{kind:'e',item:'id-x',name:'Sabre',note:'Guardada · Munição não rastreada'},{kind:'g',item:'id-y',name:'Besta',note:'Em uso · Munição 2/4'}];window.draw=pending=>document.querySelector('#host').replaceChildren(ForjaEquipamentoAcao.section(document,rows,{pending,send:(...a)=>sent.push(a)}));draw(false)});
 assert.equal(await p.getByRole('button',{name:'Equipar Sabre'}).count(),1);
 await p.getByRole('button',{name:'Equipar Sabre'}).click();await p.getByRole('button',{name:'Guardar Besta'}).click();
 assert.deepEqual(await p.evaluate(()=>sent),[['-','e','id-x'],['-','g','id-y']]);
 assert(await p.getByText(/Munição 2\/4/).isVisible());await p.evaluate(()=>draw(true));
 assert(await p.getByRole('button',{name:'Equipar Sabre'}).isDisabled());assert(await p.getByRole('button',{name:'Guardar Besta'}).isDisabled());
 await p.close();console.log('Browser',viewport,'OK');
 }
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
