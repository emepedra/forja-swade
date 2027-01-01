import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const root=fileURLToPath(new URL('..', import.meta.url));
const entry=resolve(root,'shell-fixture.jsx').replaceAll('\\','/');
const script=`
import React from 'react'; import {createRoot} from 'react-dom/client';
import App from '/src/App.jsx'; import '/src/styles.css';
const race=new URLSearchParams(location.search).has("race"), bridgeRace=new URLSearchParams(location.search).has("bridgeRace"); let session=null; const listeners=new Set(),success=data=>({ok:true,data});
const profiles=[{id:'master-test',name:'Mestre fictício',role:'master',requiresPin:true},{id:'player-test',name:'Jogador fictício '+ 'A'.repeat(63),role:'player',requiresPin:false}];
const api={
  async query(kind){switch(kind){
    case 'profiles':return success({profiles});case 'session':if(race){await new Promise(r=>setTimeout(r,180));return success({uid:'master-test',role:'master',name:'Mestre fictício'});}return success(session);
    case 'sheet':return success(null);case 'draft':return success({sheet:null,editing:false});
    case 'bridge':if(bridgeRace){await new Promise(r=>setTimeout(r,180));return success({connected:true,status:'Conectado antigo'});}return success({connected:false,status:'FG de teste desconectado'});
    case 'master':return success({players:[],ships:[],initiative:[],requests:[],bridge:{connected:false,status:'FG de teste desconectado'},capabilities:{}});
    default:return {ok:false,error:'Fixture não dispõe desta consulta.'};}},
  subscribe(kind,params,callback){ if(kind==='session'){listeners.add(callback);if(race)setTimeout(()=>callback(success(null)),20);return()=>listeners.delete(callback);} if(kind==='bridge'&&bridgeRace)setTimeout(()=>callback(success({connected:false,status:'FG de teste desconectado'})),20); return()=>{}; },
  async command(kind,payload){
    if(kind==='logout'){session=null;for(const fn of listeners)fn(success(null));return success(null);}
    if(kind==='login'){const p=profiles.find(x=>x.id===payload.profileId);if(!p || (p.requiresPin&&payload.pin!=='1234'))return{ok:false,error:'PIN incorreto.'};
      session={uid:p.id,profileId:p.id,name:p.name,role:p.role};for(const fn of listeners)fn(success(session));return success(session);}
    return {ok:false,error:'Fixture não executa comandos de produção.'};
  }
};createRoot(document.getElementById('root')).render(React.createElement(App,{api}));
`;
test('shell real: entrada, papel, PIN, troca de perfil e navegação responsiva', {timeout:90000}, async t=>{
  const server=await createServer({root,configFile:false,cacheDir:resolve(root,"node_modules/.vite-shell-test"),esbuild:{jsx:"automatic"},resolve:{dedupe:['react','react-dom']},optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime']},logLevel:'error',server:{host:'127.0.0.1',port:0,fs:{allow:[resolve(root,'..')]}},plugins:[{
    name:'shell-fixture-local',resolveId(id){return id==='/shell-fixture.jsx'?entry:null;},load(id){return id===entry?script:null;},
    configureServer(s){s.middlewares.use((req,res,next)=>{if(req.url?.split('?')[0]!=='/__shell')return next();res.setHeader('Content-Type','text/html');res.end('<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/shell-fixture.jsx"></script>');});}
  }]});
  t.after(()=>server.close()); await server.listen();
  const options={headless:true};if(!existsSync(chromium.executablePath())){const exe=[process.env.PROGRAMFILES+'/Google/Chrome/Application/chrome.exe',process.env['PROGRAMFILES(X86)']+'/Google/Chrome/Application/chrome.exe','/usr/bin/chromium'].find(existsSync); if(exe)options.executablePath=exe;}
  const browser=await chromium.launch(options);t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1440,height:900}}); const errors=[];page.setDefaultTimeout(7000);page.on('pageerror',e=>errors.push(e.message));
  const trail=[];page.on('framenavigated',()=>trail.push('navegou'));page.on('requestfailed',r=>trail.push('falhou '+r.url().slice(-60)));page.on('console',m=>m.type()==='error'&&trail.push(m.text().slice(0,200)));
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/__shell');
  await page.getByRole('button',{name:/Mestre fictício/}).click();
  await page.getByLabel(/PIN obrigatório/).fill('0000');
  await page.getByRole('button',{name:'Entrar',exact:true}).click();
  await page.getByText('PIN incorreto.').waitFor();
  await page.getByLabel(/PIN obrigatório/).fill('1234');
  await page.getByRole('button',{name:'Entrar',exact:true}).click();
  await page.getByRole('button',{name:'Trocar perfil',exact:true}).waitFor();
  assert.equal(await page.getByRole('navigation',{name:'Áreas do jogador'}).count(),0);
  await page.getByRole('button',{name:'Trocar perfil',exact:true}).click();
  await page.getByRole('button',{name:/Jogador fictício/}).click();
  await page.getByRole('button',{name:'Entrar',exact:true}).click();
  await page.getByRole('button',{name:'Trocar perfil',exact:true}).waitFor();
  // Registra (T-CORE-18) o que estava na tela em vez de só o tempo esgotado.
  await page.getByRole('button',{name:'Salvar rascunho'}).waitFor().catch(async e=>{
    const seen=await page.evaluate(()=>document.body.innerText.slice(0,600));
    throw Error(e.message+'\nTela: '+JSON.stringify(seen)+'\nEventos: '+JSON.stringify(trail.slice(-12))+'\nErros: '+errors.join(' | '));
  });
  for (const width of [1440,686,430,390,320]) {await page.setViewportSize({width,height:844});const overflow=await page.evaluate(()=>({w:document.documentElement.scrollWidth,v:innerWidth,bad:[...document.querySelectorAll('*')].filter(el=>el.getBoundingClientRect().right>innerWidth+1).slice(0,8).map(el=>[el.tagName,el.className,Math.round(el.getBoundingClientRect().right)])}));assert.ok(overflow.w<=width+1,'Overflow em '+width+': '+JSON.stringify(overflow));}
    assert.deepEqual(errors,[]);
  // Uma consulta antiga não pode restaurar sessão/ponte revogada pela inscrição.
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/__shell?race');
  await page.waitForTimeout(450);
  assert.equal(await page.getByRole('button',{name:'Trocar perfil',exact:true}).count(),0,'Sessão revogada voltou de consulta atrasada');
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/__shell?bridgeRace');
  await page.getByRole('button',{name:/Jogador fictício/}).click();
  await page.getByRole('button',{name:'Entrar',exact:true}).click();
  await page.getByRole('button',{name:'Trocar perfil',exact:true}).waitFor();
  await page.waitForTimeout(450);
  assert.match(await page.locator('.status-line').innerText(),/desconectado/);
});
