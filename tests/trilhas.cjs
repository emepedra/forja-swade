// Trilhas de vantagens dentro da criação guiada. Uso: node tests/trilhas.cjs [pasta para capturas]
const a=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const url='file://'+path.join(__dirname,'..','index.html').replace(/\\/g,'/'),out=process.argv[2];
const sizes={celular:{viewport:{width:390,height:844},isMobile:true,hasTouch:true},estreito:{viewport:{width:360,height:640},isMobile:true,hasTouch:true},d1024:{viewport:{width:1024,height:768}},d1280:{viewport:{width:1280,height:720}},d1440:{viewport:{width:1440,height:900}},d1920:{viewport:{width:1920,height:1080}}};
async function run(br,name,size){
 const ctx=await br.newContext(size),p=await ctx.newPage(),errors=[],mobile=!!size.isMobile;p.setDefaultTimeout(5000);
 p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
 const k=s=>p.locator('[data-k="'+s+'"]'),no=id=>p.locator('[data-no="'+id+'"]'),pan=p.locator('.trilhas-painel'),shut=async()=>{if(mobile&&await pan.count())await k('fechar').click()},S=f=>p.evaluate(f),shot=async n=>{if(out)await p.screenshot({path:path.join(out,name+'-'+n+'.png')})};
 const focus=()=>p.evaluate(()=>document.activeElement.dataset?.k||document.activeElement.tagName);
 // Nada sobreposto, cortado ou com rolagem lateral, e nenhum fio atrás de um nó alheio.
 const fits=async(what='')=>a.deepEqual(await p.evaluate(()=>{
  const bad=[],vis=n=>n.checkVisibility(),nodes=[...document.querySelectorAll('[data-no]')].filter(vis).map(n=>[n.dataset.no,n.getBoundingClientRect()]);
  nodes.forEach(([i,A],x)=>nodes.slice(0,x).forEach(([j,B])=>{if(A.left<B.right-1&&B.left<A.right-1&&A.top<B.bottom-1&&B.top<A.bottom-1)bad.push(i+' sobre '+j)}));
  for(const n of document.querySelectorAll('.trilhas :is(strong,small,button,h3)'))if(vis(n)&&n.scrollWidth>n.clientWidth+1&&getComputedStyle(n).display!=='inline')bad.push('corta '+n.textContent);
  for(const s of ['.criacao-corpo','.trilhas-ficha','.trilhas-painel']){const n=document.querySelector(s);if(n&&n.scrollWidth>n.clientWidth)bad.push(s+' rola de lado')}
  if(document.documentElement.scrollWidth>innerWidth)bad.push('página larga');
  const o=document.querySelector('.trilhas-fios')?.getBoundingClientRect();
  for(const f of document.querySelectorAll('.trilhas-fios path')){const own=f.dataset.liga.split(' '),L=f.getTotalLength(),s=f.getPointAtLength(0),e=f.getPointAtLength(L);if(!(L>0)||e.x<s.x-3)bad.push('fio ruim '+own);for(let i=0;i<=L;i+=4){const m=f.getPointAtLength(i),x=m.x+o.left,y=m.y+o.top,hit=nodes.find(([id,r])=>!own.includes(id)&&x>r.left&&x<r.right&&y>r.top&&y<r.bottom);if(hit){bad.push('fio '+own+' sob '+hit[0]);break}}}
  return bad}),[],name+' '+what);
 await p.goto(url);await k('passo-edges').click();
 // Cada vantagem do catálogo aparece no seu grupo, sem sobreposição nem corte. Os fios seguem os requisitos.
 const seen=[];for(const [cat,wires] of Object.entries({antecedente:5,'combate':14,'liderança':7,poder:1,profissionais:1,sociais:3,estranhas:2,'lendárias':4})){
  await k('grupo-'+cat).click();if(mobile)for(const s of await p.locator('.trilhas-estagio').all())if(!await s.evaluate(n=>n.open))await s.locator('summary').click();
  const ids=await p.evaluate(()=>[...document.querySelectorAll('[data-no]')].map(n=>[n.dataset.no,edgeMap[n.dataset.no].cat]));a.equal(new Set(ids.map(x=>x[0])).size,ids.length,cat+' repetida');seen.push(...ids.filter(x=>x[1]===cat).map(x=>x[0]));if(!mobile){await p.waitForFunction(()=>document.querySelector('.trilhas-fios path'));a.equal(await p.locator('.trilhas-fios path').count(),wires,cat)}await fits(cat);await shot(cat);}
 a.deepEqual(seen.sort(),await p.evaluate(()=>D.edges.map(e=>e.id).sort()));
 await k('grupo-combate').click();

 // Subir o dado pelo requisito, escolher, e toque duplo sem desfazer.
 await no('retirada').click();a.equal(await k('escolher').isDisabled(),true);await fits();await shot(2);await k('sobe-Agilidade').focus();await p.keyboard.press('Enter');a.equal(await p.evaluate(()=>!!document.activeElement.closest('.trilhas-painel')),true);a.equal(await S(()=>S.attrs.Agilidade),8);await k('escolher').click();await k('escolher').click();a.equal(await S(()=>S.edges.retirada),'free');await shut();a.match(await no('retirada').innerText(),/Escolhida/);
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
  await no('frenesi').click();a.equal(await k('escolher').count(),0);await k('meta').click();await shut();await p.reload();a.equal(await p.locator('.criacao-corpo h2').innerText(),'Vantagens');a.match(await p.locator('.trilhas').innerText(),/★ Frenesi/);a.match(await p.locator('.trilhas').innerText(),/Escolhida/);
 // Busca.
 await k('busca-t').pressSequentially('espirito d8');a.equal(await focus(),'busca-t');a.equal(await p.locator('[data-no]:not(.apaga)').count(),1);await k('busca-t').fill('zzz');a.equal(await p.locator('.trilhas-nada').isVisible(),true);await k('busca-t').fill('ladinagem');a.match(await p.locator('.trilhas-nada').innerText(),/abas com número/);a.match(await k('grupo-profissionais').innerText(),/1/);await k('busca-t').fill('');await fits();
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
 // Subir Agilidade pode devolver pontos de perícia, e o botão diz isso.
 await p.evaluate(()=>{S={...initial(),name:'Teste',characterId:S.characterId};S.skills.Lutar=8;render()});await no('retirada').click();a.match(await k('sobe-Agilidade').innerText(),/2 pontos de atributo; devolve 2 pontos de perícia/);await shut();
 // Vantagem de estágio maior que já veio na ficha pode sair por aqui.
 await p.evaluate(()=>{S.edges={frenesi:'paid'};render()});if(mobile&&!await no('frenesi').isVisible())await p.locator('.trilhas-estagio summary').nth(1).click();await no('frenesi').click();await k('escolher').click();a.equal(await S(()=>Object.keys(S.edges).length),0);await shut();
 // Fechar quando o botão de origem sumiu, e alargar com um dado aberto.
 if(mobile){await no('finta').click();await k('meta').click();await shut();await k('meta-finta').click();await k('meta').click();await k('fechar').click();a.equal(await focus(),'t-finta');await k('d-Vigor').click();await p.setViewportSize({width:1280,height:720});await p.locator('.trilhas-quadro').waitFor();a.equal(await k('mais-Vigor').count(),1);await p.setViewportSize(size.viewport);await p.locator('.trilhas-dados').waitFor()}
 // Ligação entre grupos: Sucateiro depende de Sorte, que é de Antecedentes.
 await p.evaluate(()=>{S={...initial(),name:'Teste',characterId:S.characterId,hinds:{curioso:2,leal:1,teimoso:1}};render()});await k('grupo-estranhas').click();a.match(await no('sucateiro').innerText(),/Depois de Sorte/);await no('sucateiro').click();await k('ver-sorte').click();await k('escolher').click();await shut();a.match(await no('sucateiro').innerText(),/Pode pegar/);
 // Poder: a porta de entrada, a origem e as vantagens que ela abre.
 await k('grupo-poder').click();a.match(await no('novos-poderes').innerText(),/Depois de Antecedente Arcano/);await no('novos-poderes').click();await k('ver-antecedente-arcano').click();a.equal(await k('grupo-poder').getAttribute('aria-pressed'),'true');await k('escolher').click();await k('origem').click();await k('origem-Dom').click();await k('passo-edges').click();a.match(await no('novos-poderes').innerText(),/Pode pegar/);await no('novos-poderes').click();await k('escolher').click();a.equal(await S(()=>S.edges['novos-poderes']),'paid');await shut();
 // Ameaçador pede uma de várias complicações.
 await k('grupo-sociais').click();a.match(await no('ameacador').innerText(),/Falta complicação/);await no('ameacador').click();a.equal(await k('complicacoes').count(),1);await shut();await p.evaluate(()=>{S.hinds={feio:1,curioso:2,leal:1};S.edges={};S.arcane='';S.selectedPowers=[];render()});a.match(await no('ameacador').innerText(),/Pode pegar/);
 // Brutamontes passa Atletismo para Força e devolve pontos: se o nó diz que pode, a compra acontece.
 await p.evaluate(()=>{S={...initial(),name:'Teste',characterId:S.characterId,race:'aquarian',hinds:{curioso:2},attrs:{Agilidade:4,'Astúcia':6,'Espírito':6,'Força':8,Vigor:6}};S.skills={...S.skills,Atletismo:10,Lutar:6,Perceber:6,Persuadir:6,Furtividade:6};const extra=D.skills.map(s=>s.name).filter(n=>!S.skills[n]);while(spend().left>0&&extra.length)S.skills[extra.shift()]=4;render()});
 a.deepEqual(await S(()=>[spend().left,canBuy(edgeMap.brutamontes),ForjaRegras.check().legal]),[0,false,true],'ficha sem pontos e sem erro antes da compra');
 await k('grupo-antecedente').click();a.match(await no('brutamontes').innerText(),/Pode pegar/);await no('brutamontes').click();await k('escolher').click();a.equal(await S(()=>!!S.edges.brutamontes),true);a.equal(await S(()=>spend().left>=0),true);await shut();
 // Nenhuma vantagem acima de Novato entra pela compra na criação.
 a.deepEqual(await p.evaluate(()=>D.edges.filter(e=>rankOf(e)>0&&!ForjaRegras.blocked({type:'edge',id:e.id})).map(e=>e.id)),[]);
 await k('grupo-combate').click();
 // Vantagem que vem da raça aparece marcada e não sai.
 await p.evaluate(()=>{RACAS.teste={name:'Teste',notes:[],edges:['finta']};S.race='teste';S.edges={};S.edgeOptions={};render()});a.match(await no('finta').innerText(),/Da raça/);await no('finta').click();a.equal(await k('escolher').count(),0);
 a.deepEqual(errors,[]);await ctx.close();console.log('PASS '+name);
}
(async()=>{const br=await chromium.launch(),r=await Promise.allSettled(Object.entries(sizes).map(([n,s])=>run(br,n,s)));await br.close();r.forEach((x,i)=>{if(x.status==='rejected'){console.error('FALHA '+Object.keys(sizes)[i]+': '+(x.reason.stack||x.reason).slice(0,900));process.exitCode=1}})})();
