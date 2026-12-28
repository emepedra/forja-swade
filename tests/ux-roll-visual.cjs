'use strict';
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),a=require('node:assert/strict');
const current=path.resolve(__dirname,'..'),before=process.env.UX_ROLL_BASE||'C:/Users/Mateus/Documents/mesa-pirata-release-candidato-integrado-20261228',out=path.join(current,'capturas-comparacao');
fs.mkdirSync(out,{recursive:true});
async function serve(dir){
 const root=path.resolve(dir), server=http.createServer((q,r)=>{
 const u=new URL(q.url,'http://localhost').pathname;
 const name=u==='/'?'index.html':u.startsWith('/assets-gemini/')?u.slice(1):null;
 if(!name){r.writeHead(404).end();return}
 const f=path.resolve(root,name);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){r.writeHead(404).end();return}
 const mime=({'.html':'text/html; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'})[path.extname(f)]||'application/octet-stream';r.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-store'});fs.createReadStream(f).pipe(r)
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));return{url:'http://127.0.0.1:'+server.address().port+'/',close:()=>new Promise(r=>server.close(r))}
}
(async()=>{const br=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})}), report=[];
try{for(const [phase,root] of [['antes',before],['depois',current]]){const site=await serve(root);
try{for(const [w,h] of [[390,844],[430,932],[686,900],[1440,900]])for(const theme of ['historico','fantasia']){
 const p=await br.newPage({viewport:{width:w,height:h}}),assets=[],errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().includes('/assets-gemini/'))assets.push({name:new URL(r.url()).pathname.split('/').at(-1),status:r.status()})});
 await p.route('**/*',r=>r.request().url().startsWith(site.url)||r.request().url().startsWith('data:')||r.request().url().startsWith('blob:')?r.continue():r.abort());
 await p.goto(site.url);await p.evaluate(t=>{S.name='Personagem QA';S.phase='play';document.body.dataset.tema=t;renderContent();},theme);const ready=p.locator('#criacao [data-k="ficha"]');if(await ready.isVisible())await ready.click();
 await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
 const hero=p.locator('#emJogo .ej-hero');await hero.waitFor();await hero.screenshot({path:path.join(out,phase+'-'+theme+'-'+w+'-entrada.png')});
 const entry=await p.locator('#emJogo').getByRole('button',{name:'Rolagens',exact:true}).count();if(phase==='depois')a.equal(entry,1);
 const geo=await p.evaluate(()=>{const b=document.querySelector('#emJogo .ej-roll-entry button');if(!b)return null;const r=b.getBoundingClientRect(),s=getComputedStyle(b);return {width:r.width,height:r.height,fg:s.color,bg:s.backgroundColor,visible:r.x>=0&&r.right<=innerWidth+1}});
 if(phase==='depois'){a.ok(geo.height>=44&&geo.visible);a.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true)}
 a.ok(assets.every(x=>x.status===200));a.deepEqual(errors,[]);
 report.push({phase,w,h,theme,entry,geo,assetCount:assets.length,assetStatuses:[...new Set(assets.map(x=>x.status))],errors});
 await p.close();
}}finally{await site.close()}}
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log('PASS',report.length,'capturas comparáveis; assets carregados HTTP200; 0 erros JS');
}finally{await br.close()}})().catch(e=>{console.error(e);process.exitCode=1});
