import test from 'node:test';
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const entry=resolve(root,'gameplay-fixture.jsx').replaceAll('\\','/');
const fixture=`
import React from 'react';
import {createRoot} from 'react-dom/client';
import MapTurn from '/src/gameplay/MapTurn.jsx';
import '/src/styles.css';
const map={connected:true,revealed:true,width:5,height:5,sessionId:'A',combat:false,blocked:false,myTurn:false,
me:{tokenId:'p',x:1,y:1,z:0},tokens:[{id:'h',name:'Nome secreto',hidden:true,x:2,y:2}],
capabilities:{height:true,exploration:true,endTurn:false},movement:{used:0,available:4},actions:[{id:'a',name:'Observar'}]};
window.calls=[];const listeners=new Set();
const result=()=>({ok:true,data:structuredClone(map)});
const late=location.search==='?late';
const api={query:async()=>late?new Promise(resolve=>{window.release=()=>resolve(result())}):result(),
subscribe:(k,p,cb)=>{listeners.add(cb);if(late)cb({ok:true,data:{...map,revealed:false}});return ()=>listeners.delete(cb);},
command:async(k,p)=>{window.calls.push(k);if(k==='move')Object.assign(map.me,p.to);listeners.forEach(cb=>cb(result()));return {ok:true,data:{requestId:p.requestId,sessionId:p.sessionId,...(p.to?{position:p.to}:{})}};}};
window.revoke=()=>{map.revealed=false;listeners.forEach(cb=>cb(result()));};
createRoot(document.querySelector('#root')).render(React.createElement(MapTurn,{api,session:{uid:'u',profileId:'p',role:'player'},onNavigate:()=>{}}));
`;
// Só o adaptador é fictício. O módulo abaixo existe no servidor de teste, nunca no build.
test('Mapa real no navegador: privacidade, D-pad, rascunho, ação e confirmação', {timeout:60000},async()=>{
  const srv=await createServer({root,configFile:false,cacheDir:'node_modules/.cache/ensaio-mapa-vite',resolve:{dedupe:['react','react-dom']},optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime']},server:{host:'127.0.0.1',port:0},
    logLevel:'error',plugins:[{name:'ensaio-isolado',resolveId(id){return id==='/gameplay-fixture.jsx'?entry:null},
      load(id){return id===entry?fixture:null},configureServer(server){server.middlewares.use((req,res,next)=>{
        if(req.url?.split('?')[0]!=='/ensaio')return next();res.setHeader('Content-Type','text/html; charset=utf-8');
        res.end('<!doctype html><html lang="pt-BR"><meta name="viewport" content="width=device-width, initial-scale=1"><div id="root"></div><script type="module" src="/gameplay-fixture.jsx"></script></html>');
    })}}],optimizeDeps:{include:['react','react-dom/client']}});
  let browser;
  try {
    await srv.listen();const executablePath=existsSync(chromium.executablePath())?undefined:
      [process.env.PROGRAMFILES+'/Google/Chrome/Application/chrome.exe','/usr/bin/chromium','/usr/bin/google-chrome'].find(existsSync);
    browser=await chromium.launch({headless:true,executablePath});
    const page=await browser.newPage({viewport:{width:390,height:844}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const url=srv.resolvedUrls.local[0]+'ensaio';await page.goto(url);
    const east=page.getByRole('button',{name:'Leste',exact:true});
    await east.waitFor({timeout:20000});await east.click();
    await page.getByRole('button',{name:'Marcar ação'}).click();
    assert.deepEqual(await page.evaluate(()=>window.calls),[]);
    assert.equal(await page.getByText('Nome secreto',{exact:true}).count(),0);
    await page.getByRole('button',{name:'Executar plano'}).click();
    const confirm=page.getByRole('button',{name:'Confirmar ação'});await confirm.waitFor();
    assert.deepEqual(await page.evaluate(()=>window.calls),['move']);await confirm.click();
    await page.waitForFunction(()=>window.calls.length===2);
    await page.getByRole('button',{name:'Agir!',exact:true}).click();await east.click();
    await page.waitForFunction(()=>window.calls.length===3);
    await page.evaluate(()=>window.revoke());await page.getByText(/Mapa indisponível:/).first().waitFor();
    assert.equal(await east.count(),0);
    await page.goto(url+'?late');await page.getByText(/Mapa indisponível:/).first().waitFor();
    await page.evaluate(async()=>{window.release();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
    assert.equal(await east.count(),0,'leitura inicial tardia não deve desfazer revogação síncrona');assert.deepEqual(errors,[]);
  }finally{await browser?.close();await srv.close();}
});
