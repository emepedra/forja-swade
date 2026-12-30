// Criacao guiada: uma etapa por vez, com os pontos que restam e o motivo de cada bloqueio.
// As mudancas passam pelas mesmas funcoes da ficha completa. As regras ficam em creation-rules.js.
globalThis.ForjaCriacao=(function(){
'use strict';
const KEY='forja-criacao-v1',$=id=>document.getElementById(id);
const make=(tag,props={},...kids)=>{const {data,aria,...rest}=props,n=Object.assign(document.createElement(tag),rest);for(const k in data)n.dataset[k]=data[k];for(const k in aria)n.setAttribute(k==='role'?k:'aria-'+k,aria[k]);n.append(...kids.flat(Infinity).filter(k=>k!=null&&k!==''));return n};
const button=(k,text,onclick,props={})=>make('button',{type:'button',textContent:text,onclick,...props,data:{k}});
const memory=(()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return {}}})();
const remember=()=>{try{localStorage.setItem(KEY,JSON.stringify(memory))}catch{}};
const store=()=>{try{localStorage.setItem(sheetKey,JSON.stringify(S))}catch{}};
const plural=(n,one,many)=>n+' '+(n===1?one:many),level=v=>v===2?'Maior':'Menor';
const BUDGET=['points-exceeded','free-edges-exceeded'];
let shell=null,shown=false,ready=null,last=null,raceError=null,search={},moved=false,blockedOpen=false,returnSpot=null;

// Primeira versão da Mesa Pirata: raça humana automática; reabra esta configuração em uma atualização futura.
const raceSelection=()=>globalThis.ForjaNivel?.races?.()===true;
const STEPS=[
 {id:'race',get name(){return raceSelection()?'Nome e raça':'Nome e conceito'},get help(){return raceSelection()?'Dê um nome e escolha a raça. Os bônus dela entram sozinhos.':'Dê um nome e descreva em poucas palavras quem é o personagem.'},draw:drawRace},
 {id:'hindrances',name:'Complicações',help:'São opcionais. Cada uma dá pontos para gastar nas próximas etapas: Menor dá 1, Maior dá 2. Até 4 pontos contam.',draw:drawHindrances},
 {id:'attributes',name:'Atributos',help:'Todos começam em d4 (1 ponto por passo). Alguns atributos são pré-requisitos para vantagens específicas e definem o custo das perícias.',draw:drawAttributes},
 {id:'skills',name:'Perícias',help:'1 ponto por passo até o atributo ligado (2 acima). Algumas perícias são pré-requisitos para vantagens específicas.',draw:drawSkills},
 {id:'edges',name:'Vantagens',help:'Cada vantagem custa 2 pontos de complicação, a não ser que a ficha tenha uma gratuita. São opcionais.',draw:drawEdges},
 {id:'powers',name:'Poderes',help:'Escolha a origem da magia e os poderes iniciais.',draw:drawPowers,when:()=>hasEdge('antecedente-arcano')},
 {id:'gear',name:'Equipamento',help:'Compre com o dinheiro inicial. O que sobrar vira Riqueza quando você finalizar, se a mesa usa essa regra.',draw:drawGear},
 {id:'review',name:'Revisão',help:'Confira a ficha antes de finalizar.',draw:drawReview}
];
const steps=()=>STEPS.filter(s=>!s.when||s.when());
// A etapa fica guardada por personagem. Uma ficha nova comeca do inicio.
function place(){if(memory.ficha!==S.characterId){memory.ficha=S.characterId;memory.etapa='race';memory.vistas=['race'];raceError=null}return steps().find(s=>s.id===memory.etapa)||steps()[0]}
function go(id){memory.etapa=id;memory.vistas=[...new Set([...(memory.vistas||[]),id])];raceError=null;search={};ForjaTrilhas.leave();moved=true;remember();render()}

const active=()=>!ForjaFicha.viewing()&&(ready===S.characterId||S.phase!=='play'&&memory.modo!=='ficha');
function mode(guided){
 if(!guided&&active()&&S.phase==='creation')returnSpot={id:S.characterId,step:memory.etapa,scroll:part('corpo')?.scrollTop||0};
 memory.modo=guided?'guiada':'ficha';ready=null;moved=true;remember();render();
 if(!guided){renderGraph();fit();$('voltarCriacao')?.focus({preventScroll:true})}
 else if(active()){
  if(returnSpot?.id===S.characterId&&returnSpot.step===memory.etapa)part('corpo').scrollTop=returnSpot.scroll;
  part('corpo').querySelector('h2')?.focus({preventScroll:true});returnSpot=null;
 }
}

// Pendencias por etapa. Pontos de complicacao sobrando se gastam em Vantagens.
function issues(){
 const list=ForjaRegras.check().issues.map(i=>i.code==='points-left'?{...i,step:'edges'}:i);
 if(!S.name.trim())list.push({severity:'pending',step:'race',message:'Dê um nome ao personagem.'});
 return list;
}
const reasons=d=>ForjaRegras.blocked(d);
const lines=list=>[...new Set(list.map(ForjaRegras.line))].join(' ');
const why=text=>make('p',{className:'criacao-motivo',textContent:text});

function build(){
 shell=make('section',{id:'criacao',aria:{label:'Criação guiada'}},
  make('div',{className:'criacao-topo',hidden:true},make('div',{id:'criacaoConta'})),
  make('nav',{className:'criacao-passos',aria:{label:'Etapas da criação'}}),
  make('div',{className:'criacao-saldo',aria:{role:'status'}}),
  make('div',{className:'criacao-corpo'}),
  make('div',{className:'criacao-rodape'}));
 const main=$('personagemWorkspace');main.prepend(shell);
 // Move status de conta/versões para o header principal (evita faixa extra pulando na criação)
 const bar=document.querySelector('.pirata-fullscreen-toolbar');
 if(bar&&!$('criacaoHeaderConta')){
  const hc=make('div',{id:'criacaoHeaderConta',className:'criacao-header-conta',hidden:true});
  const menu=$('toggleFiles');if(menu)menu.before(hc);else bar.append(hc);
 }
 // A volta precisa estar fora do menu Arquivos (recolhido no celular) e fora de qualquer painel que sobreponha o mapa.
 const back=make('div',{id:'voltarCriacaoBar',hidden:true},make('button',{id:'voltarCriacao',type:'button',className:'primary',textContent:'← Voltar à criação guiada',onclick:()=>mode(true)}));
 document.querySelector('header').after(back);
 // O catalogo e aberto pelos dois modos, entao nao pode ficar dentro do painel escondido.
 main.append($('catalogDialog'),$('budgetDialog'));
 $('fileActions').prepend(make('button',{id:'abrirCriacao',type:'button',className:'primary',textContent:'Criação guiada',onclick:()=>mode(true)}));
}
const part=k=>shell.querySelector('.criacao-'+k);

function render(){
 if(!shell)build();
 const enabled=raceSelection(),raceButton=$('race'),guide=$('guidePanel')?.querySelector('li');
 if(raceButton){raceButton.hidden=!enabled;raceButton.disabled=!enabled;}
 if(guide){guide.querySelector('strong').textContent=STEPS[0].name;guide.querySelector('p').textContent=STEPS[0].help;}
 if(!enabled&&$('raceDialog')?.open)$('raceDialog').close();
 // Finalizar pela criacao guiada mostra a tela de pronto, com o export.
 if(shown&&last?.phase==='creation'&&S.phase==='play'&&last.id===S.characterId)ready=S.characterId;
 if(ready&&(ready!==S.characterId||S.phase!=='play'))ready=null;
 last={phase:S.phase,id:S.characterId};
 $('toggleGuide').hidden=S.phase==='play';
 const on=active();$('abrirCriacao').hidden=on||S.phase==='play'||!!ForjaFicha.viewing();
 $('voltarCriacaoBar').hidden=on||S.phase!=='creation'||!!ForjaFicha.viewing();
 if(returnSpot&&returnSpot.id!==S.characterId)returnSpot=null;
 const account=$('fichaConta'),extras=$('fichaExtras');
 let hdrConta=$('criacaoHeaderConta');
 if(!hdrConta){
  const bar=document.querySelector('.pirata-fullscreen-toolbar');
  if(bar){
   hdrConta=make('div',{id:'criacaoHeaderConta',className:'criacao-header-conta',hidden:true});
   const menu=$('toggleFiles');if(menu)menu.before(hdrConta);else bar.append(hdrConta);
  }
 }
 if(on!==shown){shown=on;document.body.classList.toggle('criando',on);shell.hidden=!on;moved=on}
 if(hdrConta)hdrConta.hidden=!on;
 const topoEl=part('topo');
 if(topoEl)topoEl.hidden=!!hdrConta;
 const contaHost=hdrConta||$('criacaoConta');
 if(account){if(on&&account.parentNode!==contaHost)contaHost.append(...[account,extras].filter(Boolean));if(!on&&account.parentNode===contaHost)document.querySelector('#sheetPanel .sheet-heading').after(...[account,extras].filter(Boolean))}
 shell.hidden=!on;if(!on)return;
 const f=document.activeElement,focus=shell.contains(f)&&f.dataset.k?{k:f.dataset.k,at:f.selectionStart}:null,body=part('corpo'),top=body.scrollTop;
 // O resumo móvel recebe os próprios controles, preservando eventos e IDs.
 const topo=part('topo'),saldo=part('saldo'),passos=part('passos');
 if(body.contains(saldo)){passos.before(topo);passos.after(saldo)}
 if(ready)drawReady();else draw();
 const trilhas=body.querySelector('.trilhas-naval-layout');
 if(trilhas&&matchMedia('(max-width: 800px)').matches){
  const lateral=trilhas.querySelector('.trilhas-lateral-naval'),resumo=lateral.querySelector('.trilha-resumo');
  const rotulo=resumo.querySelector('summary');
  rotulo.textContent='Saldo';
  rotulo.setAttribute('aria-label','Saldo e resumo do personagem');
  rotulo.after(saldo,topo);
  const busca=trilhas.querySelector('.trilhas-busca'),modo=body.querySelector('.trilhas-modo');
  busca.querySelector('input').placeholder='Buscar';
  resumo.before(busca,modo);
 }else if(trilhas){
  const busca=trilhas.querySelector('.trilhas-busca');
  busca.append(body.querySelector('.trilhas-modo'));
  const ajuda=body.querySelector('.criacao-largura > .criacao-ajuda');
  ajuda.textContent='Vantagens opcionais · 2 pontos de complicação por escolha, salvo as gratuitas.';
  trilhas.querySelector('.trilhas-painel-fixo').firstElementChild.after(ajuda);
 }
 if(moved){moved=false;body.scrollTop=0;centrarEtapa();if(focus)body.querySelector('h2')?.focus({preventScroll:true});return}
 centrarEtapa(); body.scrollTop=top;
 if(focus){const n=[...shell.querySelectorAll('[data-k]')].find(n=>n.dataset.k===focus.k);if(n){(n.disabled&&[...(n.parentNode?.querySelectorAll('button')||[])].find(b=>!b.disabled)||n).focus({preventScroll:true});if(focus.at!=null)try{n.setSelectionRange(focus.at,focus.at)}catch{}}}
}

// Mantem a etapa atual inteira na tela, mexendo so na rolagem do proprio stepper.
function centrarEtapa(){
 requestAnimationFrame(()=>{const nav=part('passos'),b=nav.querySelector('[aria-current]');if(!b)return;
  if(matchMedia('(max-width:720px)').matches){b.scrollIntoView({inline:'center',block:'nearest',behavior:'instant'});return}
  const a=b.getBoundingClientRect(),o=nav.getBoundingClientRect();
  if(a.left<o.left+18||a.right>o.right-18)nav.scrollTo({left:nav.scrollLeft+a.left-o.left-(o.width-a.width)/2,behavior:'instant'})});
}

function draw(){
 const now=place(),all=steps(),at=all.indexOf(now),list=issues();
 part('passos').replaceChildren(...all.map((s,i)=>{
  const mine=list.filter(x=>x.step===s.id),bad=mine.some(x=>x.severity==='error'),todo=mine.some(x=>x.severity==='pending'),open=!memory.vistas?.includes(s.id)||s.id==='review';
  const [mark,label,look]=bad?['!',', fora das regras','erro']:open?[String(i+1),'','']:todo?['•',', falta algo','']:['✓',', pronta','feito'];
  const b=button('passo-'+s.id,'',()=>go(s.id),{className:look,aria:{label:s.name+label,...(s===now?{current:'step'}:{})}});b.append(make('b',{textContent:mark}),make('span',{textContent:s.name}));return b;
 }));
 const b=ForjaRegras.budget();part('saldo').replaceChildren(...balance(now.id,b).map(([value,text,empty])=>make('div',{className:empty?'vazio':''},make('strong',{textContent:value}),make('span',{textContent:text}))));
 const mine=list.filter(x=>x.step===now.id&&x.severity!=='pending');
 const overCap=now.id==='hindrances'?mine.filter(i=>i.code==='points-over-cap'):[];
 const otherNotes=now.id==='hindrances'?mine.filter(i=>i.code!=='points-over-cap'):mine;
 const headRow=overCap.length?make('div',{className:'criacao-titulo-alerta'},make('h2',{textContent:now.name,tabIndex:-1}),button('alerta-comp','!',()=>showRuleHelp('Limite de pontos de Complicação',overCap.map(ForjaRegras.line).join(' ')),{className:'criacao-alerta-ico',title:overCap.map(ForjaRegras.line).join(' '),aria:{label:'Aviso sobre pontos de complicação'}})):make('h2',{textContent:now.name,tabIndex:-1});
 part('corpo').replaceChildren(make('div',{className:'criacao-largura'},
  headRow,make('p',{className:'criacao-ajuda',textContent:now.help}),
  now.id==='review'?null:notes(otherNotes),now.draw(b,list)));
 const before=all[at-1],next=all[at+1];
 part('rodape').replaceChildren(...[before?button('voltar','Voltar',()=>go(before.id)):make('span'),make('small',{textContent:(at+1)+' de '+all.length}),
  next?button('proximo','Próximo: '+next.name,()=>go(next.id),{className:'primary'}):S.campaignRules===false?button('exportar',ForjaFicha.exportLabel(),()=>ForjaFicha.exportFG(),{className:'primary'}):button('finalizar','Finalizar criação',()=>$('finalizeSheet').click(),{className:'primary'})]);
}
function notes(list){return [['error','Fora das regras'],['notice','Confira com o mestre']].map(([kind,title])=>{const l=list.filter(i=>i.severity===kind);return l.length?make('div',{className:'regras regras-'+kind},make('strong',{textContent:title}),make('ul',{},l.map(i=>make('li',{textContent:ForjaRegras.line(i)})))):null}).filter(Boolean)}

// [valor, texto, acabou]. So os pontos que servem para a etapa.
function balance(id,b){
 const h=b.hindrances,extra=t=>[String(h.left),plural(h.left,'ponto','pontos').replace(/^\S+ /,'')+' de complicação'+(t?' · '+t:''),!h.left];
 if(id==='hindrances')return [[Math.min(4,h.taken)+' de 4','pontos ganhos'],extra('para gastar')];
 if(id==='attributes')return [[b.attributes.left+' de '+b.attributes.points,'pontos de atributo',!b.attributes.left],extra('um passo extra custa 2')];
 if(id==='skills')return [[b.skills.left+' de '+b.skills.points,'pontos de perícia',!b.skills.left],extra('cada ponto extra custa 1')];
 if(id==='edges')return [[String(Math.max(0,b.edges.free-b.edges.usedFree)),'gratuita para escolher',b.edges.free<=b.edges.usedFree],extra('uma vantagem custa 2')];
 if(id==='powers')return [[S.selectedPowers.length+' de '+powerLimit(),'poderes escolhidos'],[String((arcaneCounts[S.arcane]?.[1]||0)+(S.arcane&&hasEdge('pontos-de-poder')?5:0)),'Pontos de Poder']];
 if(id==='gear')return [[moneyFmt(fundsAvailable()),'para gastar',fundsAvailable()<=0],extra('1 ponto rende '+moneyFmt(2*Number(S.baseFunds??500)))];
 return [];
}

function drawRace(){
 const name=make('input',{id:'criacaoNome',value:S.name,placeholder:'Ex.: Ana Bonny',maxLength:80,data:{k:'nome'},oninput:e=>{S.name=e.target.value;$('name').value=S.name;store()}});
 const concept=make('input',{id:'criacaoConceito',value:S.concept,placeholder:'Ex.: navegadora endividada',data:{k:'conceito'},oninput:e=>{S.concept=e.target.value;$('concept').value=S.concept;store()}});
 if(!raceSelection())return [make('div',{className:'criacao-identidade'},ForjaNaval.portraitControl(),
  make('div',{className:'criacao-campos'},make('label',{htmlFor:'criacaoNome',textContent:'Nome do personagem'}),name,make('label',{htmlFor:'criacaoConceito',textContent:'Conceito, em poucas palavras (opcional)'}),concept))];
 const pick=(race,heritage='human',reset=false)=>{
  const id=S.characterId,enemy=race==='rakashan'?S.enemyRace||'':'';
  if(changeRace(race,heritage,enemy,reset)){S.characterId=id;raceError=null}else raceError={race,heritage,text:lines(raceWhy||[])};
  render();
 };
 const error=race=>raceError?.race===race?make('div',{className:'criacao-recusa',aria:{role:'alert'}},why('Não dá para trocar com as escolhas atuais. '+raceError.text),button('recomecar','Trocar e recomeçar os pontos',()=>pick(raceError.race,raceError.heritage,true)),make('small',{textContent:'Recomeçar apaga atributos, perícias, complicações, vantagens e compras.'})):null;
 return [make('label',{htmlFor:'criacaoNome',textContent:'Nome do personagem'}),name,make('label',{htmlFor:'criacaoConceito',textContent:'Conceito, em poucas palavras (opcional)'}),concept,
  make('h3',{textContent:'Raça'}),make('div',{className:'criacao-lista'},Object.entries(RACAS).map(([k,r])=>{const on=S.race===k;
   return make('article',{className:'criacao-cartao'+(on?' escolhido':'')},
    make('div',{className:'criacao-linha'},make('strong',{textContent:r.name}),button('raca-'+k,on?'Escolhida':'Escolher',()=>{if(!on)pick(k,k==='halfelf'?S.heritage||'human':'human')},{className:on?'':'primary',aria:{label:(on?'Raça escolhida: ':'Escolher ')+r.name,pressed:String(on)}})),
    make('ul',{},r.notes.map(n=>make('li',{textContent:n}))),error(k),
    on&&k==='halfelf'?make('div',{className:'criacao-opcoes'},[['human','Vantagem gratuita'],['elf','Agilidade d6']].map(([h,t])=>button('heranca-'+h,t,()=>pick('halfelf',h),{aria:{pressed:String(S.heritage===h)}}))):null,
    on&&k==='rakashan'?[make('label',{htmlFor:'criacaoInimiga',textContent:'Raça inimiga'}),make('input',{id:'criacaoInimiga',value:S.enemyRace||'',placeholder:'Raça comum no cenário',data:{k:'inimiga'},oninput:e=>{S.enemyRace=e.target.value;store()}})]:null);
  }))];
}

// Busca que troca so a lista, sem mexer no campo em que a pessoa digita.
function searchable(k,label,options,fill){
 const box=make('div',{className:'criacao-lista'}),draw=()=>box.replaceChildren(...[fill(key(search.text||''),search.group||'')].flat(Infinity).filter(Boolean));
 const text=make('input',{type:'search',value:search.text||'',placeholder:label,aria:{label},data:{k:'busca-'+k},oninput:e=>{search.text=e.target.value;draw()}});
 const select=options.length?make('select',{aria:{label:'Grupo'},data:{k:'grupo-'+k},onchange:e=>{search.group=e.target.value;draw()}},make('option',{value:'',textContent:'Todos os grupos'}),options.map(o=>make('option',{value:o,textContent:o[0].toUpperCase()+o.slice(1),selected:search.group===o}))):null;
 draw();return [make('div',{className:'criacao-busca'},text,select),box];
}
const nothing=()=>make('p',{className:'criacao-ajuda',textContent:'Nada encontrado com essa busca.'});
const manual=(kind,id,name)=>fullText(kind,id)?button('manual-'+kind+id,'Ler no manual',()=>showManual(kind,id,name),{className:'criacao-manual'}):null;
const heading=text=>make('h3',{textContent:text});

function drawHindrances(){
 const racial=raceRules().hinds||{};
 const chip=h=>{
  const now=S.hinds[h.id],fixed=racial[h.id],lvl=fixed||now;
  return button('chip-h-'+h.id,'',()=>{
   let d=$('criacaoRuleDialog');
   if(!d){d=make('dialog',{id:'criacaoRuleDialog',className:'criacao-rule-dialog'});document.body.append(d)}
   d.replaceChildren(
    make('div',{className:'dialog-top'},make('h2',{textContent:h.name+' ('+level(lvl)+')'}),button('fechar-regra','×',()=>d.close(),{aria:{label:'Fechar'}})),
    make('p',{textContent:h.effect}),
    make('div',{className:'criacao-chip-acoes'},
     fixed?make('small',{textContent:'Concedida pela raça.'}):button('rm-h-'+h.id,'Remover complicação',()=>{chooseH(h.id,now);d.close()},{className:'primary'}),
     fullText('h',h.id)?button('man-h-'+h.id,'Ler no manual',()=>{d.close();showManual('h',h.id,h.name)}):null
    )
   );
   if(!d.open)d.showModal();
  },{className:'criacao-hind-chip',aria:{label:h.name+' '+level(lvl)+'. Toque para ver ou remover.'},title:h.effect},
   make('span',{className:'criacao-hind-badge',textContent:lvl===2?'+2':'+1'}),
   make('strong',{textContent:h.name}),
   make('small',{textContent:level(lvl)}));
 };
 const card=h=>{
  const now=S.hinds[h.id],fixed=racial[h.id],blocked=fixed?[]:h.levels.filter(v=>v!==now).map(v=>[v,reasons({type:'hindrance',id:h.id,level:v})]).filter(([,r])=>r);
  return make('article',{className:'criacao-cartao'+(now||fixed?' escolhido':'')},make('div',{className:'criacao-linha'},make('strong',{textContent:h.name}),fixed?make('small',{textContent:'Da raça · '+level(fixed)}):null),
   make('p',{textContent:h.effect}),fixed?null:make('div',{className:'criacao-opcoes'},h.levels.map(v=>button('h-'+h.id+v,(now===v?'Tirar ':'')+level(v)+(now===v?'':' +'+v),()=>chooseH(h.id,v),{disabled:blocked.some(([l])=>l===v),aria:{label:(now===v?'Tirar ':'Escolher ')+h.name+' '+level(v),pressed:String(now===v)}}))),
   ...blocked.map(([v,r])=>why((h.levels.length>1?level(v)+': ':'')+lines(r))),manual('h',h.id,h.name));
 };
 return searchable('h','Buscar complicação',[],q=>{
  const all=D.hinds.filter(h=>!q||key(h.name+' '+h.effect).includes(q)),mine=all.filter(h=>S.hinds[h.id]||racial[h.id]),rest=all.filter(h=>!mine.includes(h));
  const chosenStrip=mine.length?make('div',{className:'criacao-hind-strip'},...mine.map(chip)):null;
  return [mine.length?[heading('Escolhidas ('+mine.length+')'),chosenStrip,heading('Todas')]:null,...rest.map(card),all.length?null:nothing()].filter(Boolean);
 });
}

const ATTR_ICONS={Agilidade:'agility',Astúcia:'smarts',Espírito:'spirit',Força:'strength',Vigor:'vigor'};
function showRuleHelp(title,body){
 let d=$('criacaoRuleDialog');
 if(!d){d=make('dialog',{id:'criacaoRuleDialog',className:'criacao-rule-dialog'});document.body.append(d)}
 d.replaceChildren(make('div',{className:'dialog-top'},make('h2',{textContent:title}),button('fechar-regra','×',()=>d.close(),{aria:{label:'Fechar'}})),make('p',{textContent:body}));
 if(!d.open)d.showModal();
}
function trait(kind,name,effect,tag,cost){
 const now=S[kind][name],next=now===0?4:now+2,min=baseTrait(kind,name),no=reasons({type:kind==='attrs'?'attribute':'skill',name,value:next}),money=no?.every(r=>BUDGET.includes(r.code));
 const maxBlocked=no?.some(r=>r.code==='trait-above-max');
 const attrIco=kind==='attrs'&&ATTR_ICONS[name]?make('img',{src:'assets-uikit/lote7/icon-'+ATTR_ICONS[name]+'.png',alt:'',className:'criacao-attr-ico',aria:{hidden:'true'}}):null;
 const titleRow=make('div',{className:'criacao-trait-head'},attrIco,make('strong',{textContent:name}),tag?make('small',{textContent:' '+tag}):null);
 const maxHint=maxBlocked?button('regra-max-'+name,'Máximo (d12) ?',()=>showRuleHelp('Limite máximo de '+name,'Na criação de personagem (Savage Worlds), atributos e perícias começam no máximo em d12. Só vantagens especiais ou progressos avançados elevam acima disso.'),{className:'criacao-max-pill',title:'Na criação, o máximo é d12. Clique para ver a regra.'}):null;
 return make('article',{className:'criacao-cartao criacao-dado'},make('div',{},titleRow,make('p',{textContent:effect}),kind==='skills'?manual('s',key(name),name):null),
  make('div',{className:'criacao-contador'},button('menos-'+name,'−',()=>changeTrait(kind,name,-2),{disabled:now<=min,aria:{label:'Diminuir '+name}}),ForjaDadosVisual.decorate(make('b',{textContent:die(now),aria:{label:now?die(now):'sem treino'}}),die(now)),button('mais-'+name,'+',()=>changeTrait(kind,name,2),{disabled:!!no,aria:{label:'Aumentar '+name}}),
   maxHint||make('small',{className:no?'criacao-motivo':'',textContent:!no?cost(next):money?'Faltam pontos':''})),
  no&&!money&&!maxBlocked?why(lines(no)):null);
}
function drawAttributes(b){
 return make('div',{className:'criacao-lista'},D.attrs.map(n=>trait('attrs',n,D.attrDescriptions[n],'',()=>b.attributes.left?'custa 1':'custa 2 de complicação')));
}
function drawSkills(){
 return D.attrs.map(a=>{const list=D.skills.filter(s=>effectiveAttr(s)===a).sort((x,y)=>x.name.localeCompare(y.name,'pt-BR'));
  return list.length?[ForjaDadosVisual.decorate(make('h3',{textContent:a+' '+die(S.attrs[a])}),die(S.attrs[a])),make('div',{className:'criacao-lista'},list.map(s=>trait('skills',s.name,s.effect,s.base?'básica':'',next=>'custa '+(next<=S.attrs[a]?1:2))))]:null}).filter(Boolean).flat();
}

// As mesmas vantagens em trilhas ou lista, sempre dentro do mesmo layout 3 colunas com laterais preservadas.
function drawEdges(){
 const list=memory.vantagens==='lista',pick=v=>()=>{memory.vantagens=v;ForjaTrilhas.leave();remember();render()};
 return [make('div',{className:'trilhas-modo',aria:{role:'group',label:'Como ver as vantagens'}},button('ver-trilhas','Trilhas',pick('trilhas'),{aria:{pressed:String(!list)}}),button('ver-lista','Lista',pick('lista'),{aria:{pressed:String(list)}})),
  ...ForjaTrilhas.draw({make,button,render,go,manual,weapon:weaponPicker,mode:list?'lista':'trilhas'})];
}
const weaponPicker=e=>{const o=S.edgeOptions[e.id]||{};return make('div',{className:'criacao-busca'},make('input',{value:o.weaponName||'',placeholder:'Nome da arma',aria:{label:'Nome da arma predileta'},data:{k:'arma'},oninput:x=>{S.edgeOptions[e.id]={...(S.edgeOptions[e.id]||{}),weaponName:x.target.value};store()}}),
 make('select',{aria:{label:'Perícia da arma'},data:{k:'arma-pericia'},onchange:x=>edit(()=>{S.edgeOptions[e.id]={...(S.edgeOptions[e.id]||{}),weaponSkill:x.target.value}})},make('option',{value:'',textContent:'Perícia da arma'}),['Atirar','Atletismo','Lutar'].map(n=>make('option',{value:n,textContent:n+' '+die(S.skills[n]),selected:o.weaponSkill===n}))))};
function drawEdgeList(){
 const racial=raceRules().edges||[],open=D.edges.filter(e=>rankOf(e)===0||S.edges[e.id]),groups=[...new Set(open.map(e=>e.cat))];
 const card=e=>{
  const on=!!S.edges[e.id],fixed=racial.includes(e.id),no=on||fixed?null:reasons({type:'edge',id:e.id}),other=no?.filter(r=>!BUDGET.includes(r.code))||[],weapon=e.id==='arma-predileta';
  const node=make('article',{className:'criacao-cartao'+(on||fixed?' escolhido':'')},make('div',{className:'criacao-linha'},make('strong',{textContent:e.name}),
    fixed?make('small',{textContent:'Da raça'}):button('v-'+e.id,on?'Tirar':'Escolher',()=>buy(e.id),{className:on||no?'':'primary',disabled:!!no&&!weapon,aria:{label:(on?'Tirar ':'Escolher ')+e.name}})),
   make('small',{textContent:e.req+(on?' · '+(S.edges[e.id]==='free'?'gratuita':'2 pontos'):'')}),make('p',{textContent:e.effect}),
   weapon&&!fixed?weaponPicker(e):null,
   other.length?why(lines(other)):no?why('Faltam pontos: custa 2 de complicação.'):null,manual('e',e.id,e.name));
  return {node,blocked:!!other.length,on:on||fixed};
 };
 const later=D.edges.length-open.length;
 return [searchable('v','Buscar vantagem ou requisito',groups,(q,g)=>{
  const all=open.filter(e=>(!g||e.cat===g)&&(!q||key(e.name+' '+e.req+' '+e.effect).includes(q))).map(card),mine=all.filter(c=>c.on),free=all.filter(c=>!c.on&&!c.blocked),shut=all.filter(c=>!c.on&&c.blocked);
  const box=shut.length?make('details',{className:'criacao-bloqueadas',open:blockedOpen||!!q},make('summary',{textContent:'Ainda bloqueadas ('+shut.length+')',data:{k:'bloqueadas'}}),make('div',{className:'criacao-lista'},shut.map(c=>c.node))):null;
  if(box)box.ontoggle=()=>{if(!q)blockedOpen=box.open};
  return [mine.length?[heading('Escolhidas'),...mine.map(c=>c.node)]:null,free.length?[heading('Requisitos atendidos'),...free.map(c=>c.node)]:null,box,all.length?null:nothing()].filter(Boolean);
 }),hasEdge('antecedente-arcano')?make('p',{className:'criacao-ajuda',textContent:'A origem arcana e os poderes são a próxima etapa.'}):null,
 make('p',{className:'criacao-ajuda',textContent:'Outras '+later+' vantagens são de estágios acima de Novato e não entram na criação.'})].flat();
}

function drawPowers(){
 const origins=[heading('Origem arcana'),make('div',{className:'criacao-opcoes'},Object.keys(arcana).map(a=>button('origem-'+a,a,()=>{if(S.arcane!==a)setArcaneOrigin(a)},{aria:{pressed:String(S.arcane===a)}}))),
  make('p',{className:'criacao-ajuda',textContent:arcaneCounts[S.arcane]?plural(arcaneCounts[S.arcane][0],'poder inicial','poderes iniciais')+'. Os poderes são ativados com a perícia '+arcana[S.arcane]+(S.skills[arcana[S.arcane]]?', que está em '+die(S.skills[arcana[S.arcane]]):', que a ficha ainda não tem')+'.':'Confirme com o mestre quais origens existem no cenário.'})];
 if(!arcaneCounts[S.arcane])return origins;
 const open=POWERS.filter(p=>p.rank==='N'||S.selectedPowers.includes(p.id));
 return [...origins,...searchable('p','Buscar poder',[],q=>{
  const all=open.filter(p=>!q||key(p.name).includes(q)),card=p=>{const on=S.selectedPowers.includes(p.id),no=on?null:reasons({type:'power',id:p.id});
   return make('article',{className:'criacao-cartao'+(on?' escolhido':'')},make('div',{className:'criacao-linha'},make('strong',{textContent:p.name}),button('p-'+p.id,on?'Tirar':'Escolher',()=>choosePower(p.id),{className:on||no?'':'primary',disabled:!!no,aria:{label:(on?'Tirar ':'Escolher ')+p.name}})),make('small',{textContent:'Custo '+p.pp+' PP · Alcance '+p.range+' · Duração '+p.duration}),no?why(no.every(r=>r.code==='power-limit')?'Você já escolheu todos os poderes. Tire um para trocar.':lines(no)):null,manual('p',p.id,p.name))};
  const mine=all.filter(p=>S.selectedPowers.includes(p.id)),rest=all.filter(p=>!mine.includes(p));
  return [mine.length?[heading('Escolhidos'),...mine.map(card),heading('Disponíveis')]:null,rest.map(card),all.length?null:nothing()].filter(Boolean);
 }),make('p',{className:'criacao-ajuda',textContent:'Só poderes de Novato entram na criação.'})];
}

function drawGear(){
 const no=reasons({type:'money',points:S.money+1}),items=Object.entries(S.inventory).filter(([id])=>gearMap[id]);
 return [button('catalogo','Abrir catálogo de equipamentos',()=>openCatalog('gear'),{className:'primary criacao-inteiro'}),
  make('div',{className:'criacao-lista'},items.map(([id,q])=>{const x=gearMap[id],poor=fundsAvailable()<x.price;return make('article',{className:'criacao-cartao criacao-dado'},make('div',{},make('strong',{textContent:x.name}),make('p',{textContent:moneyFmt(x.price*q)})),make('div',{className:'criacao-contador'},button('g-menos-'+id,'−',()=>purchaseGear(id,-1),{aria:{label:'Tirar '+x.name}}),make('b',{textContent:q}),button('g-mais-'+id,'+',()=>purchaseGear(id,1),{disabled:poor,aria:{label:'Comprar mais '+x.name}}),make('small',{className:poor?'criacao-motivo':'',textContent:poor?'Falta dinheiro':''})))})),
  items.length?null:make('p',{className:'criacao-ajuda',textContent:'Nada comprado ainda.'}),
  heading('Mais dinheiro'),make('article',{className:'criacao-cartao criacao-dado criacao-fundos-card'},make('div',{className:'criacao-fundos-info'},make('img',{src:'assets-uikit/lote8/icon-fundos.png',alt:'',className:'criacao-ico-pintado',aria:{hidden:'true'}}),make('div',{},make('strong',{textContent:'Fundos extras'}),make('p',{textContent:'Regra: você pode gastar pontos de Complicação para começar com mais dinheiro. Cada 1 ponto de complicação rende +'+moneyFmt(2*Number(S.baseFunds??500))+' extras para gastar em equipamentos.'}))),
   make('div',{className:'criacao-contador'},button('d-menos','−',()=>edit(()=>S.money=Math.max(0,S.money-1)),{disabled:S.money<=0,aria:{label:'Desfazer troca por dinheiro'}}),make('b',{textContent:S.money}),button('d-mais','+',()=>edit(()=>S.money++),{disabled:!!no,aria:{label:'Trocar um ponto por dinheiro'}}),make('small',{className:no?'criacao-motivo':'',textContent:no?'Faltam pontos':'custa 1'})))].filter(Boolean);
}

function summary(){
 const r=raceRules(),names=(o,map)=>Object.keys(o||{}).map(id=>map[id]?.name||id),join=l=>l.length?l.join(', '):'Nada escolhido';
 return {race:(S.name||'Sem nome')+' · '+r.name,hindrances:join([...names(r.hinds,hindMap),...Object.entries(S.hinds).map(([id,v])=>(hindMap[id]?.name||id)+' ('+level(v)+')')]),
  attributes:D.attrs.map(a=>a+' '+die(S.attrs[a])).join(', '),skills:D.skills.filter(s=>S.skills[s.name]).map(s=>s.name+' '+die(S.skills[s.name])).join(', '),
  edges:join([...(r.edges||[]).map(id=>edgeMap[id]?.name||id),...names(S.edges,edgeMap)]),powers:(S.arcane||'Sem origem')+(S.selectedPowers.length?': '+S.selectedPowers.map(id=>powerMap[id]?.name||id).join(', '):''),
  gear:join(Object.entries(S.inventory).map(([id,q])=>(q>1?q+' × ':'')+(gearMap[id]?.name||id)))};
}
const stats=()=>make('dl',{className:'criacao-numeros'},[...document.querySelectorAll('#derived .metric')].map(m=>{
 const label=m.querySelector('small').textContent,val=m.querySelector('strong').textContent;
 const btn=make('button',{type:'button',className:'criacao-num-btn',data:{infoKind:'derived',infoName:label},aria:{label:label+': '+val+'. Clique para explicação.'}},make('dt',{textContent:label}),make('dd',{textContent:val}),make('span',{className:'criacao-num-q',textContent:'?',aria:{hidden:'true'}}));
 btn.onpointerenter=ev=>{if(ev.pointerType!=='touch'&&typeof traitTooltip==='function')traitTooltip('derived',label,btn)};
 btn.onpointerleave=()=>{if(typeof hideTooltip==='function')hideTooltip()};
 btn.onclick=()=>{if(typeof traitTooltip==='function')traitTooltip('derived',label,btn)};
 return make('div',{},btn);
}));
function drawReview(b,list){
 const text=summary(),pendingItems=list.filter(i=>i.severity!=='notice'),left=pendingItems.length;
 const summaryLine=left?'Falta concluir: '+pendingItems.map(i=>ForjaRegras.line(i)).join(' · '):'Tudo certo: a ficha segue as regras e não falta nada.';
 return [make('p',{className:left?'criacao-motivo':'criacao-certo',textContent:summaryLine}),
  make('div',{className:'criacao-lista'},steps().filter(s=>s.id!=='review').map(s=>{const mine=list.filter(i=>i.step===s.id);return make('article',{className:'criacao-cartao'},make('div',{className:'criacao-linha'},make('strong',{textContent:s.name}),button('mudar-'+s.id,'Mudar',()=>go(s.id),{aria:{label:'Mudar '+s.name}})),make('p',{textContent:text[s.id]}),...mine.filter(i=>i.severity!=='notice').map(i=>why(ForjaRegras.line(i))),...mine.filter(i=>i.severity==='notice').map(i=>make('p',{className:'criacao-ajuda',textContent:'Confira com o mestre: '+ForjaRegras.line(i)})))})),
  heading('Números de jogo'),stats(),
  S.campaignRules===false?make('p',{className:'criacao-ajuda',textContent:'Com as regras padrão, a ficha não tem o passo de finalizar. Ela já pode ser exportada.'}):null].filter(Boolean);
}
function drawReady(){
 part('passos').replaceChildren();part('saldo').replaceChildren();
 const openSheet=()=> {ready=null;render();window.ForjaEmJogo.render();renderGraph();fit()};
 part('corpo').replaceChildren(make('div',{className:'criacao-largura criacao-pronto'},make('img',{src:'assets-uikit/lote8/icon-pronto-selo.png',alt:'',className:'criacao-pronto-selo',aria:{hidden:'true'}}),make('h2',{textContent:'Personagem pronto'+(S.name?': '+S.name:''),tabIndex:-1}),make('p',{className:'criacao-ajuda',textContent:'Seu personagem está pronto para jogar! Envie a ficha ao Fantasy Grounds pela ponte do mestre ou abra sua ficha agora.'}),
  make('div',{className:'criacao-pronto-acoes'},
   button('exportar',ForjaFicha.exportLabel(),()=>ForjaFicha.exportFG(),{className:'primary criacao-pronto-btn'}),
   button('ficha-pronta','Abrir a ficha',openSheet,{className:'criacao-pronto-btn'})
  ),stats()));
 part('rodape').replaceChildren(make('span'),button('ficha','Abrir a ficha',openSheet));
}
function refreshUnlocks(){
 render();
 if($('catalogDialog')?.open&&catalogMode==='gear'){
  hideCatalogTooltip();
  openCatalog('gear');
 }
}
return {render,go,mode,active,refreshUnlocks};
})();
ForjaCriacao.render();
