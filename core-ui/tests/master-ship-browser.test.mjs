import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import {chromium} from 'playwright';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
// Apenas a tela oficial e um adaptador sintético em memória. O navegador não abre servidores nem acessa a rede.
const entry=`
 import React from 'react';import {createRoot} from 'react-dom/client';
 import Master from '/src/master/Master.jsx';import Ship from '/src/ship/Ship.jsx';
 const player={id:'p',name:'Personagem de teste',wounds:0,maxWounds:3,shipId:'s',profileOperations:[{id:'rename',label:'Renomear',fields:[{id:'name',type:'text',label:'Novo nome'}]}]};
 const ship={membershipKnown:false,id:'s',name:'Navio sintético',hull:3,maxHull:4,revision:'v1',crew:[{id:'n',name:'Oficial sintético',kind:'npc'}],
 roles:[{id:'a',name:'Comando',occupant:{id:'n',kind:'npc',name:'Oficial sintético'}},{id:'b',name:'Leme',occupant:{id:'q',kind:'player'}}],
 capabilities:{selectRole:true,requestShip:true},eligibleShips:[{id:'s2',name:'Outro navio'}],requests:[],actions:[]};
 const master={players:[player],ships:[ship],bridge:{connected:true},initiative:[{id:'p',name:player.name,turn:true}],
 requests:[{id:'rq',status:'pending',name:player.name,shipName:'Outro navio'}],capabilities:{manageProfile:true,decideShipRequest:true}};
 const detail={id:'character-01',profile:{id:'p'},sheet:{name:'Ficha sindical',attrs:{vigor:8},background:'Origem de teste'},resources:[],unlocks:{levelUp:true,arcane:false}};
 window.confirmMembership=()=>{ship.membershipKnown=true;subscriptions.get('ship')?.(get('ship'));};window.publishPackage=()=>{master.bridge.package={verified:true,version:'1.0.0-teste',files:{zip:'/downloads/candidata.zip',ext:'/downloads/candidata.ext',guide:'/downloads/guia.txt',manifest:'/downloads/manifesto.json'}};subscriptions.get('master')?.(get('master'));};let view='master',reply={ok:false,error:'Vaga ocupada no servidor.'},calls=[],refresh=()=>{};const subscriptions=new Map();
 const get=k=>({ok:true,data:k==='master'?master:k==='ship'||k==='shipDetail'?ship:k==='characterDetail'?detail:null});
 const api={query:async k=>get(k),subscribe(k,p,cb){subscriptions.set(k,cb);return()=>subscriptions.delete(k);},command:async(k,p)=>{calls.push([k,p]);return reply;}};
 const mount=createRoot(document.getElementById('app'));window.draw=(type,role)=>{view=type;mount.render(React.createElement(type==='master'?Master:Ship,{key:type+'-'+role,api,session:{uid:role,role,profileId:role==='master'?'m':'p'},onNavigate:()=>{}}));};
 window.replies=r=>reply=r;window.events=()=>calls;window.draw('master','master');`;
test('Telas reais: mestre consulta jogador com IDs distintos; acesso, embarque, conflito de vaga e pendência', {timeout:60000}, async()=>{
 const out=await build({root,configFile:false,logLevel:'silent',esbuild:{jsx:'automatic'},plugins:[{name:'entrada-somente-teste',resolveId(id){if(id.endsWith('virtual:ensaio'))return '\0ensaio';},load(id){if(id==='\0ensaio')return entry;}}],build:{write:false,minify:false,lib:{entry:'virtual:ensaio',name:'Ensaio',formats:['iife']}}});
 const js=(Array.isArray(out)?out[0]:out).output.find(i=>i.type==='chunk').code;
 const browser=await chromium.launch();
 try{const page=await browser.newPage({viewport:{width:1200,height:850}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(5000);await page.route('**/*',r=>r.request().resourceType()==='document'?r.fulfill({contentType:'text/html',body:'<html lang="pt-BR"><meta charset="UTF-8"><div id="app"></div></html>'}):r.abort());await page.goto('http://ensaio.local/');await page.addScriptTag({content:'var process={env:{NODE_ENV:"production"}};'+js});
 assert.deepEqual(errors,[]);await page.getByRole('button',{name:'Abrir ficha de Personagem de teste'}).click();
 await page.getByRole('heading',{name:'Ficha sindical'}).waitFor({timeout:3500});
 await page.getByText('Origem de teste',{exact:true}).waitFor();await page.getByText('Evolução: liberada',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Voltar ao resumo'}).click();
 await page.getByRole('button',{name:'Combate e mapa'}).click();await page.getByText('· turno atual',{exact:false}).waitFor({timeout:3500});
 await page.getByRole('button',{name:'Acessos',exact:true}).click();await page.getByRole('button',{name:'Renomear',exact:true}).click();await page.getByLabel('Novo nome').fill('Nome sintético');await page.getByRole('button',{name:'Renomear · Personagem de teste'}).click();
 assert.deepEqual((await page.evaluate(()=>window.events()))[0],['manageProfile',{operation:'rename',profileId:'p',params:{name:'Nome sintético'}}]);
 await page.getByRole('button',{name:'Ponte FG'}).click();assert.equal(await page.locator('a[download]').count(),0);await page.evaluate(()=>window.publishPackage());await page.getByRole('link',{name:'Pacote completo (ZIP)'}).waitFor();assert.equal(await page.locator('a[download]').count(),4);const file=page.getByRole('link',{name:'Pacote completo (ZIP)'});assert.equal(await file.getAttribute('download'),'candidata.zip');assert.ok((await file.getAttribute('href')).length>0);
 await page.getByRole('button',{name:'Embarques'}).click();await page.getByRole('button',{name:'Recusar pedido'}).click();await page.getByRole('button',{name:'Confirmar',exact:true}).click();
 assert.deepEqual((await page.evaluate(()=>window.events()))[1],['decideShipRequest',{requestId:'rq',approve:false}]);
 await page.evaluate(()=>window.draw('ship','player'));await page.getByText('Navio da mesa. Seu embarque não foi confirmado.',{exact:true}).waitFor();await page.getByRole('button',{name:'Funções',exact:true}).click();assert.equal(await page.getByRole('button',{name:'Assumir Comando'}).isDisabled(),true);await page.evaluate(()=>window.confirmMembership());assert.equal(await page.getByRole('button',{name:'Assumir Leme'}).isDisabled(),true);
 await page.getByRole('button',{name:'Assumir Comando'}).click();await page.getByRole('button',{name:'Confirmar',exact:true}).click();await page.getByRole('alert').filter({hasText:'Vaga ocupada no servidor.'}).waitFor();
 assert.equal(await page.getByText('NPC: Oficial sintético',{exact:true}).count(),1);
 await page.getByRole('button',{name:'Embarque',exact:true}).click();await page.getByLabel('Navio de destino').selectOption('s2');await page.evaluate(()=>window.replies({ok:true,pending:true}));await page.getByRole('button',{name:'Solicitar troca de navio'}).click();await page.getByRole('status').filter({hasText:'Aguardando confirmação'}).waitFor();assert.equal(await page.getByRole('heading',{name:'Navio sintético'}).count(),1);assert.equal(await page.getByRole('button',{name:'Solicitar troca de navio'}).isDisabled(),true);
 await page.setViewportSize({width:390,height:844});await page.locator('summary').filter({hasText:/^Funções$/}).click();await page.getByRole('heading',{name:'Funções a bordo'}).waitFor();
 await page.evaluate(()=>window.draw('master','player'));await page.getByRole('alert').filter({hasText:'Somente o mestre'}).waitFor();
 assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
