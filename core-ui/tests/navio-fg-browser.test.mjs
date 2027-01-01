import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import {chromium} from 'playwright';

test('projeção FG somente leitura na tela Navio em quatro larguras', async()=>{
 const root=fileURLToPath(new URL('..',import.meta.url));
 const entry=`
 import React from 'react';
 import {createRoot} from 'react-dom/client';
 import Ship from '/src/ship/Ship.jsx';
 import {navalShip} from '/src/services/naval.js';
 const session={role:'player',uid:'p'},state={type:'brig',cp:2,cpLimit:3,wounds:1,woundsMax:3,commonCrew:9};
 const v={hostOnly:true,shipId:'a',ships:[{id:'a',name:'Veleiro de teste',state,roles:[{id:'leme',name:'Leme',occupant:{kind:'npc',name:'Oficial de teste'}}]}]};
 const data=navalShip(v,{session});
 const api={subscribe:()=>()=>{},query:async()=>({ok:true,data})};
 createRoot(document.getElementById('app')).render(React.createElement(Ship,{api,session}));
 `;
 const result=await build({root,configFile:false,logLevel:'silent',plugins:[{
  name:'fixture-navio',resolveId(id){if(id.endsWith('virtual:navio'))return '\0navio'},
  load(id){if(id==='\0navio')return entry}
 }],esbuild:{jsx:'automatic'},build:{write:false,lib:{entry:'virtual:navio',name:'Navio',formats:['iife']}}});
 const js=(Array.isArray(result)?result[0]:result).output.find(x=>x.type==='chunk').code;
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage();
  await page.setContent('<html lang="pt-BR"><meta charset="utf-8"><div id="app"></div></html>');
  await page.addStyleTag({path:root+'/src/styles.css'});
  await page.addScriptTag({content:'var process={env:{NODE_ENV:"production"}};'+js});
  for(const width of [390,430,686,1440]){
   await page.setViewportSize({width,height:844});
   await page.getByRole('heading',{name:'Veleiro de teste'}).waitFor();
   await page.getByText('Não definida',{exact:true}).waitFor();
   assert.equal(await page.getByText('Leme · Oficial de teste').count(),1);
   assert.equal(await page.getByRole('button').count(),1);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   if(process.env.NAVIO_EVIDENCIA){
    fs.mkdirSync(process.env.NAVIO_EVIDENCIA,{recursive:true});
    await page.screenshot({path:process.env.NAVIO_EVIDENCIA+'/navio-'+width+'.png'});
   }
  }
 }finally{await browser.close()}
});
