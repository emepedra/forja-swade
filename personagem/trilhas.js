// Trilhas: as vantagens de um grupo como mapa de nos, dentro da etapa Vantagens da criacao guiada.
// Nao decide regra nenhuma: pergunta ao verificador e muda a ficha pelas funcoes da ficha completa.
globalThis.ForjaTrilhas=(function(){
'use strict';
const KEY='forja-trilhas-v1';
// Um único layout de trilhas por estágio para todos os tamanhos de tela.
const WHEN=['na criação','a partir do 4º progresso','a partir do 8º progresso','a partir do 12º progresso','a partir do 16º progresso'];
const ICONS={espada:'M20 3l1 1-1 5-9 8-4-4 8-9zM5 12l7 7M8 16l-5 5',mira:'M12 5a7 7 0 100 14 7 7 0 000-14zM12 2v6M12 16v6M2 12h6M16 12h6',escudo:'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',vida:'M12 20C5 15 3 12 3 8.500A4.500 4.500 0 0112 7a4.500 4.500 0 019 1.500C21 12 19 15 12 20z',pe:'M7 3v11l-3 3v3h16v-3l-7-3V3zM7 8h6',raio:'M13 2L5 14h6l-1 8 9-13h-7z',punho:'M6 11V7a2 2 0 014 0V5a2 2 0 014 0v2a2 2 0 014 0v7a6 6 0 01-6 6h-1a6 6 0 01-6-6v-1a2 2 0 013-2h4',estrela:'M12 3l2.500 6 6.500.5-5 4.200 1.600 6.300L12 16.500 6.400 20 8 13.700 3 9.500 9.500 9z',olho:'M2 12s4-6.500 10-6.500S22 12 22 12s-4 6.500-10 6.500S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z',moeda:'M12 3a9 9 0 100 18 9 9 0 000-18zM15 9c-1-1.500-6-1.500-6 .7 0 2.600 6 1.700 6 4.300 0 2.400-5 2.400-6 .8M12 6.500v11',bandeira:'M6 22V3M6 4h12l-3 4 3 4H6',livro:'M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v14',fala:'M4 5h16v11h-9l-5 4v-4H4z',chave:'M8 8a4 4 0 100 8 4 4 0 000-8zM12 12h9M18 12v4M15 12v3',pata:'M12 12c-3 0-5 3-5 5.500S9.500 20 12 20s5 0 5-2.500-2-5.500-5-5.500zM6 9v2M10 5v3M14 5v3M18 9v2'};
// Um grupo por aba. tracks: quantas colunas cada estagio ocupa no computador. So a raiz de cada familia
// entra nos temas: quem depende dela herda o tema e o desenho. gate: vantagem que todas as outras pedem.
const GROUPS=[
 {cat:'antecedente',name:'Antecedentes',tracks:[3,1],themes:[
  ['Corpo e reflexos',{punho:'brutamontes musculoso furioso ambidestro',vida:'cura-rapida',pe:'ligeiro',raio:'rapido',olho:'prontidao'}],
  ['Sorte e magia',{estrela:'antecedente-arcano sorte impulso',escudo:'resistencia-arcana'}],
  ['Presença e posses',{fala:'atraente carismatico famoso linguista',moeda:'rico aristocrata',escudo:'corajoso'}]]},
 {cat:'combate',name:'Combate',tracks:[1,1,1,1],skills:['Lutar','Atirar','Atletismo'],themes:[
  ['Corpo a corpo',{espada:'arma-predileta atacar-primeiro finta frenesi golpe-poderoso lutar-com-duas-armas varredura contra-ataque matador-de-gigantes impiedoso lutador-improvisador',punho:'artista-marcial brigao'}],
  ['Tiro',{mira:'atirador atirar-com-duas-armas disparo-rapido disparo-duplo rock-and-roll tiro-mortal'}],
  ['Defesa e resistência',{escudo:'bloquear esquiva',vida:'duro-de-matar nervos-de-aco queixo-de-ferro reflexos-de-combate'}],
  ['Movimento e reação',{pe:'corredor maos-firmes retirada',raio:'calculista focado instinto-assassino'}]]},
 {cat:'liderança',name:'Liderança',tracks:[1,1,1],themes:[['Comando',{bandeira:'comando'}]]},
 {cat:'poder',name:'Poder',tracks:[1,2,1],gate:'antecedente-arcano',themes:[
  ['Para qualquer origem',{estrela:'artifice canalizacao concentracao drenar-a-alma novos-poderes pontos-de-poder recarga-rapida surto-de-poder'}],
  ['De uma origem só',{livro:'engenhoqueiro esforco-extra guerreiro-sagrado-profano mago mentalista'}]]},
 {cat:'profissionais',name:'Profissionais',tracks:[3,1],themes:[
  ['Ação',{pe:'acrobata',raio:'as',espada:'assassino',escudo:'soldado'}],
  ['Ofício e saber',{livro:'erudito investigador',chave:'ladrao mcgyver pau-pra-toda-obra senhor-conserta-tudo',pata:'mateiro'}]]},
 {cat:'sociais',name:'Sociais',tracks:[3,1],themes:[
  ['Convencer e apoiar',{fala:'cativar-o-ambiente confiavel conexoes elevar-o-moral elo-comum manha'}],
  ['Provocar e resistir',{raio:'agitador ameacador humilhar provocador replica',escudo:'obstinado'}]]},
 {cat:'estranhas',name:'Estranhas',tracks:[2,1,1],themes:[
  ['Dons',{estrela:'campeao curandeiro chi',vida:'coragem-liquida',olho:'nocao-do-perigo'}],
  ['Companheiros e achados',{pata:'elo-animal senhor-das-feras',chave:'sucateiro'}]]},
 {cat:'lendárias',name:'Lendárias',tracks:[0,0,0,0,3],themes:[
  ['Corpo e armas',{escudo:'duro-na-queda',espada:'mestre-de-arma'}],['Maestria',{estrela:'profissional'}],['Companhia',{bandeira:'parceiro seguidores'}]]}];
const all=D.edges,look={};
for(const g of GROUPS){g.edges=all.filter(e=>e.cat===g.cat);g.themes.forEach(([,sets],theme)=>{for(const icon in sets)for(const id of sets[icon].split(' '))look[id]={theme,icon}})}
const groupOf=id=>GROUPS.find(g=>g.cat===edgeMap[id].cat)||GROUPS[0];
// "Qualquer um dentre A, B ou C" e um requisito so.
const terms=e=>{const req=e.req.trim().replace(/\.$/,''),any=req.match(/(?:^|,\s*)(qualquer um dentre\s+.+)$/i),rest=any?req.slice(0,any.index):req;return [...rest.split(/,\s*/),any?.[1]].filter(t=>t&&key(t)!=='carta-selvagem')};
// A vantagem que um requisito pede, se pedir uma.
function edgeIn(term){const k=key(term);if(edgeMap[k])return edgeMap[k];if(k.startsWith('antecedente-arcano'))return edgeMap['antecedente-arcano'];return k.endsWith('caracteristica-afetada')?edgeMap[k.split('-')[0]]||null:null}
const traitName=t=>{const k=key(t.replace(/\s*d\d+\+?$/,''));return k==='batalha'?'Conhecimento Batalha':[...D.attrs,...D.skills.map(s=>s.name)].find(n=>key(n)===k)};
const traitsIn=term=>/arma escolhida/i.test(term)?GROUPS[1].skills:/^perícia arcana/i.test(term)?[arcana[S.arcane]].filter(Boolean):/d\d/.test(term)?term.split(/\s+ou\s+/i).map(traitName).filter(Boolean):[];
const parents={};for(const e of all)parents[e.id]=terms(e).map(edgeIn).filter(Boolean).map(p=>p.id);
const root=id=>{const p=parents[id].find(p=>edgeMap[p].cat===edgeMap[id].cat);return p?root(p):id},styleOf=id=>look[root(id)]||{theme:groupOf(id).themes.length,icon:'raio'};

// Familias de um grupo. Quem vem de outro grupo entra so para mostrar de onde sai o fio.
for(const g of GROUPS){
 g.up={};g.more={};g.kids={};const seen=new Set(g.edges.map(e=>e.id));
 for(const e of g.edges){
  const from=parents[e.id].filter(p=>p!==g.gate),main=from.find(p=>edgeMap[p].cat===g.cat)||from[0];if(!main)continue;
  g.up[e.id]=main;(g.kids[main]??=[]).push(e.id);g.more[e.id]=from.filter(p=>p!==main);for(const p of from)seen.add(p)}
 g.guests=[...seen].filter(id=>edgeMap[id].cat!==g.cat);
 g.start=g.tracks.map((_,i)=>g.tracks.slice(0,i).reduce((a,b)=>a+b,0));g.width=g.tracks.reduce((a,b)=>a+b,0);
 const extra=new Set(Object.values(g.more).flat()),roots=[...g.guests.filter(id=>!extra.has(id)).map(id=>edgeMap[id]),...g.edges.filter(e=>!g.up[e.id])],themeOf=e=>styleOf(e.cat===g.cat?e.id:g.kids[e.id][0]).theme;
 g.families=roots.filter(e=>g.kids[e.id]);g.alone=roots.filter(e=>!g.kids[e.id]);
 g.plan=[...g.themes.map(t=>t[0]),'Outras'].map((name,i)=>[name,arrange(g,roots.filter(e=>themeOf(e)===i))]).filter(([,l])=>l.length);
}
// Posicao de cada no no computador: [vantagem, linha, coluna]. As avulsas preenchem as casas que sobram,
// sem ficar no caminho de um fio.
function arrange(g,roots){
 const busy=new Set(),out=[],col=e=>g.start[rankOf(e)],used=(l,c)=>busy.has(l+':'+c),hold=(l,c)=>busy.add(l+':'+c),put=(e,l,c)=>{hold(l,c);out.push([e,l,c])};let line=1;
 function family(e,l,c){
  put(e,l,c);let last=l,first=true;
  for(const id of [...(g.kids[e.id]||[])].sort((a,b)=>(rankOf(edgeMap[a])===rankOf(e))-(rankOf(edgeMap[b])===rankOf(e)))){
   const n=edgeMap[id],same=rankOf(n)===rankOf(e),beside=same&&first&&c+1<g.start[rankOf(e)]+g.tracks[rankOf(e)],to=same?beside?c+1:c:col(n),row=first&&(beside||!same)?l:last+1;
   for(let x=c+1;x<to;x++)hold(row,x);for(let y=l+1;y<=row;y++)hold(y,c);
   last=Math.max(last,family(n,row,to));first=false;
   for(const p of g.more[id]||[]){last++;put(edgeMap[p],last,col(edgeMap[p]));for(let x=col(edgeMap[p])+1;x<to;x++)hold(last,x)}}
  return last}
 for(const e of roots.filter(e=>g.kids[e.id]))line=family(e,line,col(e))+1;
 for(const e of roots.filter(e=>!g.kids[e.id])){const a=col(e),w=g.tracks[rankOf(e)];place:for(let l=1;;l++)for(let c=a;c<a+w;c++)if(!used(l,c)){put(e,l,c);break place}}
 return out.sort((a,b)=>a[1]-b[1]||a[2]-b[2]);
}

// Metas ficam so neste aparelho: nao fazem parte da ficha.
let memory=(()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return {}}})();
let kit=null,reveal=false,sel=null,from=null,text='',open=new Set(),took=0,focusPanel=false;
const remember=()=>{try{localStorage.setItem(KEY,JSON.stringify(memory))}catch{}};
function goals(){if(memory.ficha!==S.characterId||!Array.isArray(memory.metas)){memory={ficha:S.characterId,metas:[],grupo:memory.grupo};sel=null}return memory.metas=memory.metas.filter((id,i,l)=>all.some(e=>e.id===id)&&l.indexOf(id)===i&&!hasEdge(id))}
function goalPaths(){const ids=new Set(),traits=new Set();const visit=id=>{if(ids.has(id)||!edgeMap[id])return;ids.add(id);for(const t of terms(edgeMap[id])){const p=edgeIn(t);if(p)visit(p.id);for(const n of traitsIn(t))traits.add(n)}};for(const id of memory.metas)visit(id);return {ids,traits}}
const group=()=>GROUPS.find(g=>g.cat===memory.grupo)||GROUPS[0],shows=(g,id)=>edgeMap[id].cat===g.cat||id===g.gate||g.families.some(e=>e.id===id);
const isSkill=n=>D.skills.some(s=>s.name===n),kindOf=n=>isSkill(n)?'skills':'attrs',value=n=>S[kindOf(n)]?.[n]??0,nextDie=n=>value(n)?value(n)+2:4;
const blocked=(n,v)=>ForjaRegras.blocked({type:isSkill(n)?'skill':'attribute',name:n,value:v});
const needs=(e,s=S)=>prereqs(e,s).need,plural=(n,one,many)=>n+' '+(n===1?one:many);
const withDie=(n,v)=>{const k=kindOf(n);return {...S,[k]:{...S[k],[n]:v}}};
// Quanto a mudanca tira de cada saldo.
function price(n,v){
 const a=spend(),b=spend(withDie(n,v)),used=(x,k,cap)=>Math.min(x[k],x[cap]),parts=[[used(b,'as','ap')-used(a,'as','ap'),'de atributo'],[used(b,'sc','sp')-used(a,'sc','sp'),'de perícia'],[a.left-b.left,'de complicação']],say=l=>l.map(([c,t])=>plural(Math.abs(c),'ponto','pontos')+' '+t).join(' e '),back=say(parts.filter(([c])=>c<0));
 return (say(parts.filter(([c])=>c>0))||'sem custo')+(back?'; devolve '+back:'');
}
// Vantagens de Novato que passam a ter todos os requisitos com mais um passo.
function unlocks(n){
 const v=nextDie(n);if(blocked(n,v))return [];const after=withDie(n,v);
 return group().edges.filter(e=>rankOf(e)===0&&!hasEdge(e.id)&&needs(e).length&&!needs(e,after).length).map(e=>e.id);
}
const BUDGET=['points-exceeded','free-edges-exceeded'],why=id=>ForjaRegras.blocked({type:'edge',id});
function status(e){
 if(raceRules().edges?.includes(e.id))return ['tem','Da raça','✓'];
 if(S.edges[e.id])return ['tem','Escolhida','✓'];
 if(rankOf(e)>0)return ['fut',ranks[rankOf(e)],''];
 const need=needs(e),p=parents[e.id].find(p=>!hasEdge(p));
 if(p)return ['','Depois de '+edgeMap[p].name,''];
 const no=why(e.id);if(!no)return ['pode','Pode pegar','+'];
 const clash=need.find(t=>t.startsWith('Incompatível'));if(clash)return ['',clash,''];
 if(need.length>1)return ['','Falta '+need.length+(need.every(t=>/d\d+\+?$/.test(t))?' dados':' requisitos'),''];
 if(need.length){const t=need[0].replace(/\+$/,'');return ['',t.startsWith('Escolha a arma')?'Escolha a arma':t.startsWith('Escolha a origem')?'Escolha a origem':t.startsWith('Uma das')?'Falta complicação':t.startsWith('Antecedente Arcano:')?'Só para '+t.split(': ')[1]:t.startsWith('Perícia arcana')?'Falta '+(arcana[S.arcane]||'perícia')+' '+t.match(/d\d+$/)[0]:/ ou /.test(t)?'Falta dado '+t.match(/d\d+$/)?.[0]:'Falta '+t,'']}
 return ['',no.every(r=>BUDGET.includes(r.code))?'Faltam pontos':'Bloqueada',''];
}

function select(id,at){if(id[0]!=='#'&&!shows(group(),id)){memory.grupo=edgeMap[id].cat;text='';remember()}reveal=false;sel=id;from=at||null;focusPanel=true;kit.render()}
function close(){const back=[from,'t-'+sel,'estagio-0'].filter(Boolean);sel=null;from=null;kit.render();for(const k of back){const n=document.querySelector('.trilhas [data-k="'+CSS.escape(k)+'"]');if(n?.checkVisibility()){n.focus({preventScroll:true});return}}}
const set=(n,v)=>edit(()=>{S[kindOf(n)][n]=v});
function icon(id){const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(s.namespaceURI,'path');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');p.setAttribute('d',ICONS[styleOf(id).icon]);s.append(p);return s}

const pickGroup=g=>()=>{memory.grupo=g.cat;sel=null;from=null;remember();kit.render()};
function tabs(){
 const {make,button}=kit;return make('div',{className:'trilhas-grupos',aria:{role:'group',label:'Grupo de vantagens'}},GROUPS.map(g=>{const b=button('grupo-'+g.cat,g.name,pickGroup(g),{aria:{pressed:String(g===group())}});b.dataset.grupo=g.cat;b.append(make('small'));return b}));
}
function node(e,style){
 const {make,button}=kit,[look,label,mark]=status(e),goal=memory.metas.includes(e.id),k='t-'+e.id;
 const b=button(k,'',()=>select(e.id,k),{className:'trilha-no '+look,aria:{label:e.name+'. '+label+(goal?'. Meta':''),current:String(sel===e.id)}});
 b.dataset.no=e.id;const req=goalPaths().ids.has(e.id)&&!goal;if(goal){b.dataset.meta='true';b.classList.add('trilha-meta')}if(req){b.dataset.requisitoMeta='true';b.classList.add('trilha-meta-requisito');b.setAttribute('aria-label',b.getAttribute('aria-label')+'. Requisito de uma meta')}if(style)b.style.gridArea=style;
 b.append(make('span',{className:'trilha-medalha'},icon(e.id),goal||mark?make('i',{textContent:goal?'★':mark,aria:{hidden:'true'}}):null),make('span',{className:'trilha-nome'},make('strong',{textContent:e.name}),make('small',{textContent:label}),edgeMap[e.id].cat===group().cat||e.id===group().gate?null:make('small',{className:'trilha-origem',textContent:'de '+groupOf(e.id).name})));
 return b;
}
const wants=n=>goalPaths().traits.has(n);
// Pericias que o grupo pede. Em Poder, so a da origem escolhida.
const skillsOf=g=>g.skills||(g.gate?[arcana[S.arcane]].filter(Boolean):[...new Set(g.edges.flatMap(terms).flatMap(traitsIn).filter(isSkill))]);
function stepper(n){
 const {make,button}=kit,v=value(n),k=kindOf(n),up=nextDie(n),no=blocked(n,up),free=unlocks(n),wanted=wants(n);
 const light=on=>()=>{for(const x of document.querySelectorAll('.trilha-no'))x.classList.toggle('brilha',on&&free.includes(x.dataset.no))};
 const plus=button('mais-'+n,'+',()=>changeTrait(k,n,2),{disabled:!!no,title:no?ForjaRegras.line(no[0]):'Custa '+price(n,up),aria:{label:'Aumentar '+n},onmouseenter:light(true),onmouseleave:light(false),onfocus:light(true),onblur:light(false)});
 return make('div',{className:'trilha-dado'+(wanted?' quer':'')},make('span',{},(wanted?'★ ':'')+n,free.length?make('small',{textContent:'+ libera '+free.length}):null),
  button('menos-'+n,'−',()=>changeTrait(k,n,-2),{disabled:v<=baseTrait(k,n),aria:{label:'Diminuir '+n}}),make('b',{textContent:die(v),aria:{label:v?die(v):'sem treino'}}),plus);
}
function sheet(){
 const {make,button}=kit,b=ForjaRegras.budget(),head=(t,left,of)=>make('h3',{},t,of==null?null:make('span',{},make('b',{textContent:left}),' de '+of+' pontos'));
 const mine=[...(raceRules().edges||[]),...Object.keys(S.edges)].map(id=>edgeMap[id]).filter(Boolean),row=(e,mark)=>button('ficha-'+e.id,mark+e.name,()=>select(e.id,'ficha-'+e.id),{className:'trilha-item'}),skills=skillsOf(group());
 return make('section',{className:'trilhas-ficha',aria:{label:'Atributos, perícias e escolhas'}},
  head('Atributos',b.attributes.left,b.attributes.points),D.attrs.map(stepper),skills.length?[head('Perícias',b.skills.left,b.skills.points),skills.map(stepper)]:null,
  head('Suas vantagens'),mine.length?mine.map(e=>row(e,'✓ ')):make('p',{className:'criacao-ajuda',textContent:'Nenhuma ainda.'}),
  memory.metas.length?[head('Metas'),memory.metas.map(id=>row(edgeMap[id],'★ '))]:null);
}
function gate(g){const {make}=kit;return g.gate?[make('h4',{textContent:'Porta de entrada'}),make('div',{className:'trilhas-porta'},node(edgeMap[g.gate]),make('p',{className:'criacao-ajuda',textContent:'Todas as vantagens deste grupo pedem '+edgeMap[g.gate].name+'.'}))]:null}
function board(){
 const {make}=kit,svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','trilhas-fios');svg.setAttribute('aria-hidden','true');
 const g=group(),cols='grid-template-columns:repeat('+g.width+',minmax(0,1fr))',box=make('div',{className:'trilhas-quadro'},svg,
  make('div',{className:'trilhas-estagios',style:cols},g.tracks.map((n,i)=>n?make('div',{style:'grid-column:span '+n},make('h3',{textContent:ranks[i]}),make('small',{textContent:WHEN[i]})):null)),
  gate(g),g.plan.map(([name,list])=>[make('h4',{textContent:name}),make('div',{className:'trilhas-faixa',style:cols},list.map(([e,l,c])=>node(e,l+'/'+(c+1))))]));
 watch.disconnect();watch.observe(box);return box;
}
// Os fios dependem do tamanho final na tela, entao sao tracados depois de cada mudanca de tamanho.
function wires(){
 const box=document.querySelector('.trilhas-quadro'),svg=box?.querySelector('.trilhas-fios');if(!svg)return;const o=svg.getBoundingClientRect(),range=document.createRange();
 const at=id=>{const n=box.querySelector('[data-no="'+id+'"]'),m=n.querySelector('.trilha-medalha').getBoundingClientRect(),end=Math.max(...[...n.querySelectorAll('strong,small')].map(t=>{range.selectNodeContents(t);return range.getBoundingClientRect().right}));return {left:m.left-o.left,y:m.top+m.height/2-o.top,x:m.left+m.width/2-o.left,top:m.top-o.top,bottom:m.bottom-o.top,end:end-o.left+8}};
 // Fim da coluna de quem libera: ali o fio desce ate a linha de cada dependente.
 const turn=id=>{const n=box.querySelector('[data-no="'+id+'"]');return n.getBoundingClientRect().right-o.left+Math.max(1,parseFloat(getComputedStyle(n.parentNode).columnGap)/2)};
 const g=group(),links=Object.entries(g.up).flatMap(([id,p])=>[p,...g.more[id]].map(p=>[p,id]));
 svg.replaceChildren(...links.map(([p,id])=>{const a=at(p),b=at(id),w=document.createElementNS(svg.namespaceURI,'path');
  w.setAttribute('d',Math.abs(a.x-b.x)<2?'M'+a.x+' '+a.bottom+'V'+b.top:Math.abs(a.y-b.y)<2?'M'+a.end+' '+a.y+'H'+b.left:'M'+a.end+' '+a.y+'H'+turn(p)+'V'+b.y+'H'+b.left);
  w.dataset.liga=p+' '+id;if(hasEdge(p))w.classList.add('on');if(sel===id||sel===p)w.classList.add('foco');return w}));
 // O fio aceso ou em foco fica por cima dos que dividem o mesmo trecho.
 svg.append(...svg.querySelectorAll('.on'),...svg.querySelectorAll('.foco'));
}
const watch=new ResizeObserver(wires);
// No celular, os estagios viram secoes que abrem e fecham.
// Uma cadeia fica em coluna. Quem libera varias mostra as dependentes em lista, ligadas por um trilho.
function branch(e){
 const {make}=kit,kids=(group().kids[e.id]||[]).map(id=>edgeMap[id]);if(kids.length<2)return [node(e),...kids.flatMap(branch)];
 return [node(e),make('div',{className:'trilha-ramos'},kids.map(function rail(k){const below=(group().kids[k.id]||[]).map(id=>edgeMap[id]);return make('div',{className:'trilha-ramo'},node(k),below.length?make('div',{className:'trilha-ramos'},below.map(rail)):null)}))];
}
function stack(){
 const {make}=kit,g=group(),used=[...new Set([...D.attrs,...skillsOf(g)])],fan=e=>(g.kids[e.id]||[]).length>1;
 return [make('div',{className:'trilhas-dados'},used.map(n=>{const k='d-'+n,wanted=wants(n);const b=kit.button(k,n,()=>select('#'+n,k),{className:wanted?'quer':'',aria:{label:n+' '+(value(n)?die(value(n)):'sem treino')+(wanted?', falta para uma meta':'')}});b.append(make('b',{textContent:die(value(n))}));if(wanted)b.dataset.requisitoMeta='true';return b})),
  memory.metas.length?make('div',{className:'trilhas-metas'},memory.metas.map(id=>{const e=edgeMap[id],miss=[rankOf(e)?ranks[rankOf(e)]:'',...needs(e).map(t=>t.replace(/\+$/,''))].filter(Boolean);return kit.button('meta-'+id,'★ '+e.name+(miss.length?' · falta '+miss.join(', '):' · já pode pegar'),()=>select(id,'meta-'+id))})):null,
  gate(g),ranks.map((r,i)=>{
   const families=g.families.filter(e=>rankOf(e)===i),alone=g.alone.filter(e=>rankOf(e)===i);if(!families.length&&!alone.length)return null;
   // Um grupo que so comeca mais tarde abre no primeiro estagio que tem.
   const first=!ranks.slice(0,i).some((_,x)=>[...g.families,...g.alone].some(e=>rankOf(e)===x)),id=g.cat+i;
   const marked=[...families,...alone].some(e=>goalPaths().ids.has(e.id));const box=make('details',{className:'trilhas-estagio',open:open.has(id)||(first||marked)&&!open.has('-'+id)},make('summary',{data:{k:'estagio-'+i}},make('strong',{textContent:r}),make('span',{textContent:WHEN[i]})),
    families.length?[make('h4',{textContent:'Trilhas'}),make('div',{className:'trilhas-grade'},families.map(e=>make('div',{className:'trilha-familia'+(hasEdge(e.id)?' on':'')+(fan(e)?' leque':'')},branch(e))))]:null,
    alone.length?[make('h4',{textContent:'Avulsas'}),make('div',{className:'trilhas-grade'},alone.map(e=>node(e)))]:null);
   box.ontoggle=()=>{if(text||!box.isConnected)return;open.delete(box.open?'-'+id:id);open.add(box.open?id:'-'+id)};box.dataset.aberto=box.open?'1':'';return box;
  })];
}

function requirement(e,term){
 const {make,button}=kit,rank=ranks.findIndex(r=>key(r)===key(term)),line=(ok,t,note,action)=>make('li',{className:ok?'ok':''},make('b',{textContent:ok?'✓':'✗',aria:{hidden:'true'}}),make('div',{},make('span',{textContent:t}),make('span',{className:'trilha-oculto',textContent:ok?' (cumprido)':' (falta)'}),note?make('small',{textContent:note}):null),action);
 if(rank>=0)return line(rank===0,term,rank?WHEN[rank]:'');
 const missing=prereqs({id:e.id,req:term}).need.filter(t=>!t.startsWith('Incompatível')),p=edgeIn(term),shown=p&&edgeMap[key(term)]?p.name:(term[0].toUpperCase()+term.slice(1)).replace(/\+$/,'');const alternatives=traitsIn(term),target=Number(term.match(/d(\d+)/)?.[1]);if(/\s+ou\s+/i.test(term)&&target&&alternatives.length>1){const choices=make('div',{className:'trilha-alternativas'},make('small',{textContent:'Uma destas alternativas (OU)'}),alternatives.map(n=>{const done=value(n)>=target,no=blocked(n,target);return button('alternativa-'+n,n+' '+die(target)+' ('+(done?'cumprido':die(value(n))+' atual')+')',()=>set(n,target),{disabled:done||!!no,className:done?'trilha-alternativa-ok':'',title:no?ForjaRegras.line(no[0]):''})}));return line(!missing.length,shown,'Basta uma alternativa.',choices)}if(/^qualquer um dentre/i.test(term)){const options=term.replace(/^qualquer um dentre\s+/i,'').split(/,\s*|\s+ou\s+/i).filter(Boolean),choice=make('div',{className:'trilha-alternativas-complicacoes'},make('small',{textContent:'Uma destas complicações (OU)'}),options.map(n=>{const id=key(n),ok=!!(S.hinds[id]||raceRules().hinds?.[id]);return make('span',{className:ok?'trilha-alternativa-ok':'',data:{alternativa:id},textContent:(ok?'✓ ':'○ ')+n.replace(/\.$/,'')})}),button('complicacoes','Escolher complicações',()=>kit.go('hindrances')));return line(!missing.length,shown,'',choice)}if(!missing.length)return line(true,shown);
 if(p&&!hasEdge(p.id))return line(false,shown,'',button('ver-'+p.id,'Ver '+p.name,()=>select(p.id,'t-'+p.id)));
 if(p?.id==='antecedente-arcano')return line(false,shown,S.arcane?'A origem escolhida é '+S.arcane+'.':'Falta escolher a origem.',button('origem','Escolher a origem',()=>kit.go('powers')));
 if(p&&/afetada/i.test(term))return line(false,shown,'Escolha a característica de '+p.name+' na ficha completa.');
 if(/^qualquer um dentre/i.test(term))return line(false,shown,'',button('complicacoes','Escolher complicações',()=>kit.go('hindrances')));
 const d=Number(term.match(/d(\d+)/)?.[1]),weapon=/arma escolhida/.test(term),names=weapon?[S.edgeOptions[e.id]?.weaponSkill].filter(Boolean):traitsIn(term);
 if(!d||!names.length||!missing[0].match(/d\d/))return line(false,shown,weapon?'Escolha a arma e a perícia abaixo.':'');
 const cost=n=>spend().left-spend(withDie(n,d)).left+spend(withDie(n,d)).as+spend(withDie(n,d)).sc,n=[...names].sort((a,b)=>!!blocked(a,d)-!!blocked(b,d)||cost(a)-cost(b))[0],no=blocked(n,d);
 return line(false,shown,n+' agora: '+(value(n)?die(value(n)):'sem treino')+(no?'. '+(no.every(r=>BUDGET.includes(r.code))?'Faltam pontos: custa '+price(n,d)+'.':ForjaRegras.line(no[0])):''),button('sobe-'+n,'Subir '+n+' para '+die(d)+' ('+price(n,d)+')',()=>set(n,d),{disabled:!!no}));
}
function traitPanel(n){
 const {make}=kit,uses=group().edges.filter(e=>terms(e).some(t=>traitsIn(t).includes(n))),up=nextDie(n),no=blocked(n,up);
 return [make('p',{className:'criacao-ajuda',textContent:isSkill(n)?'Perícia ligada a '+effectiveAttr(D.skills.find(s=>s.name===n)):'Atributo'}),stepper(n),make('p',{textContent:no?no.every(r=>BUDGET.includes(r.code))?'Faltam pontos para o próximo dado.':ForjaRegras.line(no[0]):'Próximo dado: '+price(n,up)+'.'}),
  uses.length?[make('h4',{textContent:group().name+': vantagens que pedem '+n}),make('ul',{className:'trilha-requisitos'},uses.map(e=>{const ok=terms(e).filter(t=>traitsIn(t).includes(n)).every(t=>!prereqs({id:e.id,req:t}).need.some(x=>!x.startsWith('Incompatível')));return make('li',{className:ok?'ok':''},make('b',{textContent:ok?'✓':'✗'}),make('div',{},make('span',{textContent:e.name}),make('small',{textContent:e.req.replace(/\+/g,'')})))}))]:null];
}
function edgePanel(e){
 const {make,button}=kit,own=!!S.edges[e.id],racial=raceRules().edges?.includes(e.id),later=rankOf(e)>0,no=own||racial||later?null:why(e.id),poor=no?.length&&no.every(r=>BUDGET.includes(r.code)),goal=memory.metas.includes(e.id),b=spend(),clash=needs(e).filter(t=>t.startsWith('Incompatível')),next=all.filter(n=>parents[n.id].includes(e.id)&&e.id!=='antecedente-arcano'),weapon=e.id==='arma-predileta'&&!racial;
 return [make('p',{className:'criacao-ajuda',textContent:ranks[rankOf(e)]+(own?' · '+(S.edges[e.id]==='free'?'gratuita':'2 pontos de complicação'):racial?' · da raça':'')}),make('p',{className:'trilha-efeito',textContent:e.effect}),
  make('h4',{textContent:'Requisitos'}),make('ul',{className:'trilha-requisitos'},terms(e).map(t=>{const li=requirement(e,t);if(goalPaths().ids.has(e.id))li.classList.add('trilha-requisito-meta');return li}),clash.map(t=>make('li',{},make('b',{textContent:'✗'}),make('div',{textContent:t})))),
  weapon?kit.weapon(e):null,next.length?[make('h4',{textContent:'Abre caminho para'}),make('div',{className:'trilha-abre'},next.map(n=>button('abre-'+n.id,n.name+' ('+ranks[rankOf(n)]+')',()=>select(n.id,'t-'+n.id))))]:null,
  e.id==='antecedente-arcano'?[make('h4',{textContent:'Abre caminho para'}),make('div',{className:'trilha-abre'},hasEdge(e.id)?button('origem','Escolher origem e poderes',()=>kit.go('powers'),{className:S.arcane?'':'primary'}):null,group().cat==='poder'?null:button('abre-poder','Vantagens de Poder',pickGroup(GROUPS.find(g=>g.cat==='poder'))))]:null,
  own||racial?null:make('p',{className:poor?'criacao-motivo':'criacao-ajuda',textContent:later?'Não entra na criação. Marque como meta para lembrar dela quando a ficha evoluir.':poor?'Faltam pontos: uma vantagem custa 2 de complicação.':b.free>b.usedfree?'Usa a sua vantagem gratuita.':'Custa 2 pontos de complicação. '+(b.left===1?'Resta 1.':'Restam '+Math.max(0,b.left)+'.')}),
  poor&&!terms(e).some(t=>/^qualquer um dentre/i.test(t))?button('complicacoes','Escolher complicações',()=>kit.go('hindrances')):null,kit.manual('e',e.id,e.name),
  racial?null:make('div',{className:'trilha-acoes'},own?null:button('meta',goal?'Tirar da meta':'Marcar como meta',()=>{memory.metas=goal?memory.metas.filter(x=>x!==e.id):[...memory.metas,e.id];remember();kit.render()}),
   later&&!own?null:button('escolher',own?'Tirar':'Escolher',()=>{
    // Um toque duplo em Escolher nao pode desfazer a escolha.
    if(own&&Date.now()-took<600)return;if(!own)took=Date.now();buy(e.id);remember();
   },{className:own||no?'':'primary',disabled:!!no&&!weapon}))];
}
function panel(){
 const {make,button}=kit;if(!sel)return null;
 const trait=sel[0]==='#'?sel.slice(1):null,name=trait||edgeMap[sel].name,shut=button('fechar','×',close,{className:'trilha-fechar',aria:{label:'Fechar detalhes'}});
 const body=make('aside',{className:'trilhas-painel',tabIndex:-1,aria:{label:name,role:'dialog',modal:'true'}},make('div',{className:'criacao-linha'},make('h3',{textContent:name}),shut),trait?traitPanel(trait):edgePanel(edgeMap[sel]));
 return [make('div',{className:'trilhas-veu',onclick:close}),body];
}

const matches=(e,q)=>key(e.name+' '+e.req+' '+e.effect).includes(q);
// A busca apaga o que nao combina neste grupo e conta, nas abas, o que combina nos outros.
function applySearch(box,bar){
 const q=key(text),nodes=[...box.querySelectorAll('[data-no]')];for(const n of nodes)n.classList.toggle('apaga',!!q&&!matches(edgeMap[n.dataset.no],q));
 const none=box.querySelector('.trilhas-nada'),here=!q||group().edges.some(e=>matches(e,q));let others=false;
 for(const b of bar.querySelectorAll('[data-grupo]')){const g=GROUPS.find(g=>g.cat===b.dataset.grupo),n=q?g.edges.filter(e=>matches(e,q)).length:g.edges.filter(e=>hasEdge(e.id)).length;b.querySelector('small').textContent=n?' '+n:'';b.classList.toggle('vazio',!!q&&!n);if(q&&n&&g!==group())others=true;b.setAttribute('aria-label',g.name+(n?', '+n+(q?' na busca':n===1?' escolhida':' escolhidas'):''))}
 none.hidden=here;none.textContent=others?'Nada neste grupo. As abas com número têm resultados.':'Nada encontrado com essa busca.';
 for(const d of box.querySelectorAll('.trilhas-estagio')){d.open=q?!!d.querySelector('[data-no]:not(.apaga)'):!!d.dataset.aberto;d.classList.toggle('vazio',!!q&&!d.open)}
}
function draw(k){
 const held=!!document.querySelector('.trilhas')?.contains(document.activeElement);kit=k;goals();const {make}=kit,scroll=document.querySelector('.trilhas-painel')?.dataset.de===sel?document.querySelector('.trilhas-painel').scrollTop:0,side=document.querySelector('.trilhas-ficha')?.scrollTop||0;
 const bar=tabs(),box=make('div',{className:'trilhas'}),search=make('input',{type:'search',value:text,placeholder:'Buscar vantagem ou requisito',aria:{label:'Buscar vantagem ou requisito'},data:{k:'busca-t'},oninput:e=>{text=e.target.value;applySearch(box,bar)}});
 const map=make('div',{className:'trilhas-mapa'},make('div',{className:'trilhas-busca'},search),make('p',{className:'criacao-ajuda trilhas-nada',hidden:true,textContent:'Nada encontrado com essa busca.'}),stack());
 box.append(...[map,panel()].flat().filter(Boolean));applySearch(box,bar);
 box.onkeydown=keys;const p=box.querySelector('.trilhas-painel');if(p)p.dataset.de=sel||'';
 // A criacao guiada troca a tela inteira a cada mudanca. Isto devolve a rolagem dos paineis.
 queueMicrotask(()=>{const on=bar.querySelector('[aria-pressed=true]');if(bar.scrollWidth>bar.clientWidth)bar.scrollLeft=on.offsetLeft-bar.offsetLeft-20;if(reveal){reveal=false;box.querySelector('.trilhas-quadro [data-no="'+sel+'"]')?.scrollIntoView({block:'nearest'})}if(p)p.scrollTop=scroll;const s=box.querySelector('.trilhas-ficha');if(s)s.scrollTop=side;if(focusPanel){focusPanel=false;p?.querySelector('.trilha-fechar')?.focus({preventScroll:true})}
  // O botao usado pode ter sumido, como "Subir" depois de cumprir o requisito.
  else if(held&&document.activeElement===document.body)p?.focus({preventScroll:true})});

 return [bar,box];
}
function keys(ev){
 if(ev.key==='Escape'){if(sel){ev.preventDefault();close()}return}
 // Com o painel do celular aberto, o Tab nao sai dele.
 if(ev.key==='Tab'&&sel){const l=[...document.querySelectorAll('.trilhas-painel :is(button,input,select):not(:disabled)')],i=l.indexOf(document.activeElement);if(ev.shiftKey?i<=0:i===l.length-1){ev.preventDefault();l.at(ev.shiftKey?-1:0)?.focus()}return}
 const n=ev.target.closest?.('.trilhas-quadro [data-no]');if(!n||!/^Arrow/.test(ev.key))return;ev.preventDefault();
 const r=n.getBoundingClientRect(),across=/Left|Right/.test(ev.key),sign=/Right|Down/.test(ev.key)?1:-1;
 const best=[...document.querySelectorAll('.trilhas-quadro [data-no]')].map(x=>{const b=x.getBoundingClientRect(),dx=b.left-r.left,dy=b.top-r.top;return [x,(across?dx:dy)*sign,across?Math.abs(dy)*2:Math.abs(dx)*8]}).filter(x=>x[1]>8).sort((a,b)=>a[1]+a[2]-b[1]-b[2])[0]?.[0];
 if(best){best.focus({preventScroll:true});select(best.dataset.no);document.querySelector('.trilhas-quadro [data-no="'+sel+'"]').scrollIntoView({block:'nearest'})}
}

const leave=()=>{sel=null;text='';from=null};
return {draw,leave};
})();
