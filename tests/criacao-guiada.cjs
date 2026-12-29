// Cria um personagem inteiro pela tela guiada, no celular e no computador. Uso: npm run test:criacao
const a=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const url='file://'+path.join(__dirname,'..','index.html').replace(/\\/g,'/');
const sizes={celular:{viewport:{width:390,height:844},isMobile:true,hasTouch:true},computador:{viewport:{width:1440,height:900}}};
async function run(br,name,size){
 const ctx=await br.newContext(size),p=await ctx.newPage(),errors=[],ok=t=>console.log('PASS '+name+': '+t);p.setDefaultTimeout(8000);
 p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',r=>r.request().url().startsWith('file:')||r.request().url().startsWith('blob:')?r.continue():r.abort());
 const k=s=>p.locator('[data-k="'+s+'"]'),next=()=>k('proximo').click(),saldo=()=>p.locator('.criacao-saldo').innerText(),title=()=>p.locator('.criacao-corpo h2').innerText();
 const fits=async()=>a.deepEqual(await p.evaluate(()=>['documentElement'].map(x=>document[x]).concat(document.querySelector('.criacao-corpo')).map(n=>n.scrollWidth<=n.clientWidth)),[true,true],'largura em '+await title());
 await p.goto(url);a.equal(await title(),'Nome e conceito');a.equal(await p.locator('#graph').isVisible(),false);await fits();ok('ficha nova abre na primeira etapa, sem o mapa');

 await p.fill('#criacaoNome','Ana Bonny');await p.fill('#criacaoConceito','Navegadora');a.equal(await k('raca-human').count(),0);a.equal(await p.evaluate(()=>S.race),'human');a.equal(await p.evaluate(()=>S.attrs.Agilidade+S.name+document.querySelector('#name').value),'4Ana BonnyAna Bonny');ok('nome, conceito e raça humana automática');

 await next();await fits();await k('h-curioso2').click();await k('h-leal1').click();a.match(await saldo(),/3 de 4/);
 await k('busca-h').pressSequentially('jovem');a.equal(await k('busca-h').evaluate(n=>document.activeElement===n),true);a.equal(await k('h-jovem2').isDisabled(),true);a.match(await p.locator('.criacao-lista').innerText(),/Jovem \(Maior\) vem junto com a complicação Pequeno/);ok('complicações, busca e motivo do bloqueio');

 await next();await fits();for(let i=0;i<2;i++)for(const n of ['Agilidade','Vigor'])await k('mais-'+n).click();a.match(await saldo(),/1 de 5/);await k('mais-Espírito').click();await k('mais-Força').click();a.match(await saldo(),/0 de 5[\s\S]*1\s*ponto de complicação/);
 a.equal(await k('mais-Astúcia').isDisabled(),true);a.match(await p.locator('.criacao-corpo').innerText(),/Faltam pontos/);await k('menos-Força').click();ok('atributos, pontos extras e fim dos pontos');

 await next();await fits();for(let i=0;i<4;i++)await k('mais-Lutar').click();a.equal(await p.evaluate(()=>S.skills.Lutar),10);await k('menos-Lutar').click();
 for(const [n,t] of [['Atirar',3],['Atletismo',2],['Furtividade',2],['Navegar',2]])for(let i=0;i<t;i++)await k('mais-'+n).click();a.match(await saldo(),/0 de 12/);ok('perícias');

 await next();await fits();await k('ver-lista').click();await fits();await k('v-ambidestro').click();a.equal(await p.evaluate(()=>S.edges.ambidestro),'free');a.equal(await p.evaluate(()=>S.edges['antecedente-arcano']||''),'');
 await p.locator('.criacao-bloqueadas summary').click();a.match(await p.locator('.criacao-bloqueadas').innerText(),/Carismático exige Espírito d8\+; a ficha tem Espírito d6/);
 // Tirar um requisito volta atras, com o motivo.
 await k('passo-attributes').click();await k('menos-Agilidade').click();await p.locator('#regrasAviso',{hasText:'Ambidestro exige Agilidade d8+'}).waitFor();a.equal(await p.evaluate(()=>S.attrs.Agilidade),8);await p.locator('#regrasAviso button').click();
 await k('passo-edges').click();await k('v-antecedente-arcano').click();a.equal(await p.evaluate(()=>S.edges['antecedente-arcano']),'paid');ok('vantagens, requisitos e recusa');

 await next();a.equal(await title(),'Poderes');await k('origem-Dom').click();await k('p-raio').click();a.match(await saldo(),/1 de 1/);a.match(await p.locator('.criacao-corpo').innerText(),/já escolheu todos os poderes/);await fits();ok('origem e poderes');

 await next();await k('catalogo').click();await p.locator('#catalogSearch').fill('corda');await p.locator('[data-gear-buy]').first().click();await p.locator('#confirmGearPurchase').click();await p.locator('#closeCatalog').click();a.equal(await p.locator('.criacao-corpo .criacao-dado').count(),2);await fits();ok('equipamento');

 await next();await fits();a.match(await p.locator('.criacao-corpo').innerText(),/Compre a perícia Foco/);await p.reload();a.equal(await title(),'Revisão');ok('revisão mostra o que falta e continua depois de recarregar');
 a.equal(await k('completa').count(),0);await p.evaluate(()=>ForjaCriacao.mode(false));a.equal(await p.locator('#graph').isVisible(),true);a.equal(await p.locator('#criacao').isVisible(),false);if(!await p.locator('#abrirCriacao').isVisible())await p.click('#toggleFiles');await p.click('#abrirCriacao');if(size.isMobile){a.equal(await p.locator('#fileActions:visible').count(),0,'o menu mobile fecha ao voltar à criação')}else if(await p.locator('#fileActions.mobile-visible').isVisible()){await p.click('#toggleFiles')}a.equal(await title(),'Revisão');ok('ida e volta para a ficha completa');
 await k('passo-edges').click();await k('v-antecedente-arcano').click();a.equal(await k('passo-powers').count(),0);await k('v-prontidao').click();await k('passo-review').click();a.match(await p.locator('.criacao-corpo').innerText(),/Sobra 1 ponto de complicação/);
 await k('passo-gear').click();await k('d-mais').click();await next();a.match(await p.locator('.criacao-corpo').innerText(),/Tudo certo/);a.equal(await p.evaluate(()=>ForjaRegras.check().complete),true);
 await k('finalizar').click();await p.click('#confirmFinalize');a.match(await title(),/Personagem pronto: Ana Bonny/);await fits();await k('exportar').click();await p.locator('#fgExportStatus').waitFor();a.match(await p.locator('#fgExportStatus').textContent(),/Entre no seu perfil/);a.equal(await p.getByRole('button',{name:'Baixar XML',exact:true}).count(),0);await p.locator('#fichaDialog .dialog-top button').click();await k('ficha').click();a.ok(await p.locator('#emJogo').isVisible());a.equal(await p.locator('#sheetPanel').isVisible(),false);a.equal(await p.locator('#criacao').isVisible(),false);a.equal(await p.locator('#abrirCriacao').isVisible(),false);ok('finaliza, mostra o export e abre a ficha');

 // Escolhas que nao cabem em outra raca pedem confirmacao, sem perder o personagem.
 await p.evaluate(()=>{document.querySelector('#confirmNewSheet').onclick()});a.equal(await title(),'Nome e conceito');const id=await p.evaluate(()=>{S.name='Teste';S.edges.sorte='free';render();return S.characterId});
 a.equal(await k('raca-dwarf').count(),0);a.equal(await p.locator('#race').isVisible(),false);a.deepEqual(await p.evaluate(()=>[S.race,S.name,Object.keys(S.edges).length,S.characterId]),['human','Teste',1,id]);ok('ficha nova preserva a raça humana e não apresenta seletor');
 a.deepEqual(errors,[]);await ctx.close();
}
(async()=>{const br=await chromium.launch();try{for(const [n,s] of Object.entries(sizes))await run(br,n,s)}finally{await br.close()}})().catch(e=>{console.error(e);process.exit(1)});
