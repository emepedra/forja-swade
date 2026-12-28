// Trilhas de Combate dentro da criação guiada. Uso: node tests/trilhas.cjs [pasta para capturas]
const a=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const url='file://'+path.join(__dirname,'..','index.html').replace(/\\/g,'/'),out=process.argv[2];
const sizes={celular:{viewport:{width:390,height:844},isMobile:true,hasTouch:true},estreito:{viewport:{width:360,height:640},isMobile:true,hasTouch:true},d1024:{viewport:{width:1024,height:768}},d1280:{viewport:{width:1280,height:720}},d1440:{viewport:{width:1440,height:900}},d1920:{viewport:{width:1920,height:1080}}};
async function run(br,name,size){
 const ctx=await br.newContext(size),p=await ctx.newPage(),errors=[],mobile=!!size.isMobile;p.setDefaultTimeout(5000);
 p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
 const k=s=>p.locator('[data-k="'+s+'"]'),no=id=>p.locator('[data-no="'+id+'"]'),pan=p.locator('.trilhas-painel'),shut=async()=>{if(mobile&&await pan.count())await k('fechar').click()},S=f=>p.evaluate(f),shot=async n=>{if(out)await p.screenshot({path:path.join(out,name+'-'+n+'.png')})};
 const focus=()=>p.evaluate(()=>document.activeElement.dataset?.k||document.activeElement.tagName);
 // Nada sobreposto, cortado ou com rolagem lateral, e nenhum fio atrás de um nó alheio.
 const fits=async()=>a.deepEqual(await p.evaluate(()=>{
  const bad=[],vis=n=>n.checkVisibility(),nodes=[...document.querySelectorAll('[data-no]')].filter(vis).map(n=>[n.dataset.no,n.getBoundingClientRect()]);
  nodes.forEach(([i,A],x)=>nodes.slice(0,x).forEach(([j,B])=>{if(A.left<B.right-1&&B.left<A.right-1&&A.top<B.bottom-1&&B.top<A.bottom-1)bad.push(i+' sobre '+j)}));
  for(const n of document.querySelectorAll('.trilhas :is(strong,small,button,h3)'))if(vis(n)&&n.scrollWidth>n.clientWidth+1&&getComputedStyle(n).display!=='inline')bad.push('corta '+n.textContent);
  for(const s of ['.criacao-corpo','.trilhas-ficha','.trilhas-painel']){const n=document.querySelector(s);if(n&&n.scrollWidth>n.clientWidth)bad.push(s+' rola de lado')}
  if(document.documentElement.scrollWidth>innerWidth)bad.push('página larga');
  const o=document.querySelector('.trilhas-fios')?.getBoundingClientRect();
  for(const f of document.querySelectorAll('.trilhas-fios path')){const own=f.dataset.liga.split(' '),L=f.getTotalLength(),s=f.getPointAtLength(0),e=f.getPointAtLength(L);if(!(L>0)||e.x<s.x-1)bad.push('fio ruim '+own);for(let i=0;i<=L;i+=4){const m=f.getPointAtLength(i),x=m.x+o.left,y=m.y+o.top,hit=nodes.find(([id,r])=>!own.includes(id)&&x>r.left&&x<r.right&&y>r.top&&y<r.bottom);if(hit){bad.push('fio '+own+' sob '+hit[0]);break}}}
  return bad}),[],name);
 await p.goto(url);await k('passo-edges').click();a.equal(await p.locator('[data-no]').count(),45);if(!mobile)a.equal(await p.locator('.trilhas-fios path').count(),14);await fits();await shot(1);

 // Subir o dado pelo requisito, escolher, e toque duplo sem desfazer.
 await no('retirada').click();a.equal(await k('escolher').isDisabled(),true);await fits();await shot(2);await k('sobe-Agilidade').click();a.equal(await S(()=>S.attrs.Agilidade),8);await k('escolher').click();await k('escolher').click();a.equal(await S(()=>S.edges.retirada),'free');await shut();a.match(await no('retirada').innerText(),/Escolhida/);
 // Baixar o dado que a vantagem exige é recusado pelo verificador da Forja.
 if(mobile)await k('d-Agilidade').click();await k('menos-Agilidade').click();await p.locator('#regrasAviso',{hasText:'Retirada exige Agilidade'}).waitFor();a.equal(await S(()=>S.attrs.Agilidade),8);await p.locator('#regrasAviso button').click();await shut();
 // Sem pontos: explica e leva às complicações.
 await no('maos-firmes').click();a.equal(await k('escolher').isDisabled(),true);a.match(await pan.innerText(),/Faltam pontos/);await k('complicacoes').click();await k('h-curioso2').click();await k('passo-edges').click();await no('maos-firmes').click();await k('escolher').click();a.equal(await S(()=>S.edges['maos-firmes']),'paid');await shut();
 // Escolhas feitas aqui valem na lista, e o contrário.
 await k('ver-lista').click();a.match(await k('v-maos-firmes').innerText(),/Tirar/);await k('v-maos-firmes').click();await k('ver-trilhas').click();a.match(await no('maos-firmes').innerText(),/Pode pegar/);
 // Arma Predileta pede a arma e a perícia.
 for(let i=0;i<3;i++){if(mobile)await k('d-Lutar').click();await k('mais-Lutar').click();await shut()}
 await no('arma-predileta').click();await k('arma').fill('Sabre');await k('arma-pericia').selectOption('Lutar');await k('escolher').click();a.equal(await S(()=>S.edges['arma-predileta']+S.edgeOptions['arma-predileta'].weaponName),'paidSabre');await shut();
 // Metas: guardadas no aparelho, com a ficha.
 if(mobile)await p.locator('.trilhas-estagio summary').nth(1).click();
 await no('frenesi').click();a.equal(await k('escolher').count(),0);await k('meta').click();await shut();await p.reload();a.equal(await p.locator('.criacao-corpo h2').innerText(),'Vantagens');a.match(await p.locator('.trilhas').innerText(),/★ Frenesi/);a.match(await p.locator('.trilhas').innerText(),/Escolhida/);
 // Busca.
 await k('busca-t').pressSequentially('espirito');a.equal(await focus(),'busca-t');a.equal(await p.locator('[data-no]:not(.apaga)').count(),1);await k('busca-t').fill('zzz');a.equal(await p.locator('.trilhas-nada').isVisible(),true);await k('busca-t').fill('');await fits();
 if(mobile){await no('finta').click();a.equal(await focus(),'fechar');await p.keyboard.press('Escape');a.equal(await pan.count(),0);a.equal(await focus(),'t-finta');await no('finta').click();for(let i=0;i<12;i++){await p.keyboard.press('Tab');a.equal(await p.evaluate(()=>!!document.activeElement.closest('.trilhas-painel')),true)}await p.locator('.trilhas-veu').click({position:{x:9,y:9}});a.equal(await pan.count(),0);
  a.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('.trilhas button')].filter(n=>n.offsetParent&&Math.min(n.offsetWidth,n.offsetHeight)<44).map(n=>n.textContent)),[])}
 else{
  // O aviso "libera" e o destaque mostram as mesmas vantagens.
  await k('mais-Vigor').click();await k('mais-Vigor').hover();const n=await p.locator('.brilha').count();a.ok(n>0);a.match(await p.locator('.trilhas-ficha').innerText(),new RegExp('Vigor\\s*\\+ libera '+n));await shot(3);
  // Teclado: o foco não se perde nem fica escondido.
  await k('mais-Força').focus();for(let i=0;i<8&&await focus()==='mais-Força';i++)await p.keyboard.press('Enter');a.equal(await focus(),'menos-Força');
  await no('retirada').focus();await p.keyboard.press('ArrowRight');a.equal(await focus(),'t-retirada-aprimorada');a.equal(await pan.locator('h3').first().innerText(),'Retirada Aprimorada');
  for(const key of ['ArrowDown','ArrowUp'])for(let i=0;i<26;i++){await p.keyboard.press(key);a.equal(await p.evaluate(()=>{const r=document.activeElement.getBoundingClientRect(),h=document.querySelector('.trilhas-estagios').getBoundingClientRect(),c=document.querySelector('.criacao-corpo').getBoundingClientRect();return r.top>=h.bottom-1&&r.bottom<=c.bottom+1}),true,name+' nó escondido')}
  await p.setViewportSize({width:390,height:844});await p.locator('.trilhas-estagio').first().waitFor();a.equal(await pan.count(),0);await p.setViewportSize(size.viewport);await p.locator('.trilhas-quadro').waitFor();await fits()}
 // Vantagem que vem da raça aparece marcada e não sai.
 await p.evaluate(()=>{RACAS.teste={name:'Teste',notes:[],edges:['finta']};S.race='teste';S.edges={};S.edgeOptions={};render()});a.match(await no('finta').innerText(),/Da raça/);await no('finta').click();a.equal(await k('escolher').count(),0);
 a.deepEqual(errors,[]);await ctx.close();console.log('PASS '+name);
}
(async()=>{const br=await chromium.launch(),r=await Promise.allSettled(Object.entries(sizes).map(([n,s])=>run(br,n,s)));await br.close();r.forEach((x,i)=>{if(x.status==='rejected'){console.error('FALHA '+Object.keys(sizes)[i]+': '+(x.reason.stack||x.reason).slice(0,900));process.exitCode=1}})})();
