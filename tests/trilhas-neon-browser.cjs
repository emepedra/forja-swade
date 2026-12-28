const {chromium}=require('playwright'),a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const cases=[[390,844],[430,932],[686,900],[1440,900]];
const rgba=s=>s.match(/[\d.]+/g).slice(0,3).map(Number);
const lum=v=>v.map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);
const contrast=(a,b)=>(Math.max(lum(rgba(a)),lum(rgba(b)))+.05)/(Math.min(lum(rgba(a)),lum(rgba(b)))+.05);
(async()=>{const b=await chromium.launch({headless:true});try{
for(const [w,h] of cases){const p=await b.newPage({viewport:{width:w,height:h},hasTouch:w<=686,isMobile:w<=430}),errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',r=>{if(/^(file:|data:|blob:)/.test(r.request().url()))return r.continue();external.push(r.request().url());return r.abort()});
await p.goto(pathToFileURL(path.join(__dirname,'..','index.html')).href);const k=s=>p.locator('[data-k="'+s+'"]'),no=id=>p.locator('[data-no="'+id+'"]');
await k('passo-edges').click();await k('grupo-trilha').selectOption('liderança');
const lock=no('mestre-estrategista');a.equal(await lock.getAttribute('data-estado'),'bloqueada','Bloqueio deve ter estado semântico');a.equal(await lock.locator('svg.trilha-sinal-lock').count(),1,'Ícone SVG de bloqueio');a.match(await lock.getAttribute('aria-label'),/Bloqueada/i);
if(w<=686)await lock.tap();else await lock.click();a.equal(await k('escolher').count(),0,'Meta futura não pode ser escolhida agora');await k('meta').click();await p.waitForFunction(()=>document.querySelectorAll('.corda-base.meta').length>=2);
a.equal(await lock.locator('.trilha-etiqueta-meta').innerText(),'Meta');a.equal(await no('estrategista').locator('.trilha-etiqueta-meta').innerText(),'Pré-requisito');a.equal(await no('comando').getAttribute('data-requisito-meta'),'true');
a.equal(await lock.locator('svg.trilha-sinal-lock').count(),1,'Meta bloqueada conserva o cadeado');
const paths=await p.locator('.corda-base.meta').evaluateAll(xs=>xs.map(x=>x.dataset.liga));a.ok(paths.includes('comando estrategista')&&paths.includes('estrategista mestre-estrategista'),'Corda apenas da cadeia real');
const style=await lock.evaluate(n=>({filter:getComputedStyle(n).filter,shadow:getComputedStyle(n).boxShadow,outline:getComputedStyle(n).outlineStyle,rope:getComputedStyle(document.querySelector('.corda-base.meta')).stroke,gradient:getComputedStyle(document.querySelector('.corda-base.meta')).filter}));
a.equal(style.shadow,'none','Meta não deve usar glow');a.equal(style.gradient,'none','Corda sem glow');
if(process.env.FOTOS)await p.screenshot({path:path.join(process.env.FOTOS,'meta-detalhe-'+w+'.png')});
await k('fechar').click();a.equal(await k('ver-rota').isVisible(),true);await k('ver-rota').click();await p.waitForFunction(()=>document.activeElement?.dataset?.no==='comando');
if(process.env.FOTOS)await p.screenshot({path:path.join(process.env.FOTOS,'lideranca-meta-'+w+'.png')});
const categories=await k('grupo-trilha').locator('option').evaluateAll(xs=>xs.map(x=>x.value));let total=0;
for(const cat of categories){await k('grupo-trilha').selectOption(cat);
await p.waitForTimeout(130);
const m=await p.evaluate(()=>{const nodes=[...document.querySelectorAll('.trilhas-quadro-naval [data-no]')].filter(x=>x.getClientRects().length);const own=nodes.filter(x=>edgeMap[x.dataset.no].cat===document.querySelector('[data-k="grupo-trilha"]').value);const cont=document.querySelector('.trilhas-centro-naval'),families=[...document.querySelectorAll('.trilha-familias-naval>.trilha-familia-naval')];const sizes=nodes.map(n=>{const b=n.getBoundingClientRect(),name=n.querySelector('.trilha-nome strong'),s=getComputedStyle(name);return {id:n.dataset.no,w:b.width,h:b.height,size:parseFloat(s.fontSize),text:s.color,bg:getComputedStyle(name.parentElement).backgroundColor,reason:getComputedStyle(n.querySelector('.trilha-estado')).color}});const bounds=families.map(x=>x.getBoundingClientRect());return {ids:nodes.map(x=>x.dataset.no),own:own.length,sizes,overflow:document.documentElement.scrollWidth>innerWidth||cont.scrollWidth>cont.clientWidth+2,bounds:bounds.map(x=>({x:x.x,y:x.y,width:x.width}))}});
a.equal(new Set(m.ids).size,m.ids.length,cat+' nós únicos');a.equal(m.overflow,false,cat+' sem overflow '+w);a.ok(m.sizes.every(s=>s.w>=44&&s.h>=44&&s.size>=12),cat+' legibilidade e toque');a.ok(m.sizes.every(s=>contrast(s.text,s.bg)>=4.5&&contrast(s.reason,s.bg)>=4.5),cat+' AA em título/estado');if(w<=686&&m.bounds.length>1)a.ok(m.bounds.every(q=>Math.abs(q.x-m.bounds[0].x)<2),cat+' famílias verticais no celular');total+=m.own;
if(cat==='combate'&&process.env.FOTOS)await p.screenshot({path:path.join(process.env.FOTOS,'combate-'+w+'.png')});
}
a.equal(total,await p.evaluate(()=>D.edges.length),'nenhuma vantagem perdida');a.deepEqual(errors,[]); // External requests aborted by fixture and not asserted as absent because build references Firebase.
console.log('PASS',w,h,'nós='+total,'estado+lock+meta+rota+sem glow+layout+touch');await p.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
