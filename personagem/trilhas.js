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
  ['Presença e posses',{vida:'atraente',fala:'carismatico',estrela:'famoso',livro:'linguista',moeda:'rico aristocrata',escudo:'corajoso'}]]},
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

function select(id,at,showRoute=false){if(id[0]!=='#'&&!shows(group(),id)&&!group().guests.includes(id)){memory.grupo=edgeMap[id].cat;text='';remember()}if(showRoute)text='';reveal=showRoute;sel=id;from=at||null;focusPanel=true;kit.render()}
function close(){const back=[from,'t-'+sel,'estagio-0'].filter(Boolean);sel=null;from=null;kit.render();for(const k of back){const n=document.querySelector('.trilhas [data-k="'+CSS.escape(k)+'"]');if(n?.checkVisibility()){n.focus({preventScroll:true});return}}}
const set=(n,v)=>edit(()=>{S[kindOf(n)][n]=v});
function icon(id){const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(s.namespaceURI,'path');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');p.setAttribute('d',ICONS[styleOf(id).icon]);s.append(p);return s}
// Um sinal vetorial por estado, sem depender de cor ou do glifo de um sistema.
function stateIcon(state){
 const paths={lock:'M7 11V7a5 5 0 0 1 10 0v4M5 11h14v11H5zM12 15v3',check:'M5 12l4 4L19 6',plus:'M12 5v14M5 12h14'};
 const s=svgEl('svg',{class:'trilha-sinal-'+state,viewBox:'0 0 24 24','aria-hidden':'true',focusable:'false'}),p=svgEl('path',{d:paths[state],fill:'none','stroke-linecap':'round','stroke-linejoin':'round'});s.append(p);return s;
}

const pickGroup=g=>()=>{memory.grupo=g.cat;sel=null;from=null;remember();kit.render()};
function tabs(){
 const {make,button}=kit;return make('div',{className:'trilhas-grupos',aria:{role:'group',label:'Grupo de vantagens'}},GROUPS.map(g=>{const b=button('grupo-'+g.cat,g.name,pickGroup(g),{aria:{pressed:String(g===group())}});b.dataset.grupo=g.cat;b.append(make('small'));return b}));
}
function node(e,style){
 const {make,button}=kit,[look,label]=status(e),goal=memory.metas.includes(e.id),k='t-'+e.id,req=goalPaths().ids.has(e.id)&&!goal,locked=look!=='tem'&&look!=='pode',state=locked?'bloqueada':look==='tem'?'escolhida':'disponivel';
 const b=button(k,'',()=>select(e.id,k),{className:'trilha-no '+look,aria:{label:e.name+'. '+(locked?'Bloqueada. ':'')+label+(goal?'. Meta':req?'. Requisito de uma meta':''),current:String(sel===e.id)}});
 b.dataset.no=e.id;b.dataset.estado=state;if(goal){b.dataset.meta='true';b.classList.add('trilha-meta')}if(req){b.dataset.requisitoMeta='true';b.classList.add('trilha-meta-requisito')}if(style)b.style.gridArea=style;
 const signal=locked?'lock':look==='tem'?'check':'plus',tag=goal?'Meta':req?'Pré-requisito':'';
 b.append(make('span',{className:'trilha-medalha'},icon(e.id),make('i',{className:'trilha-sinal',aria:{hidden:'true'}},stateIcon(signal))),make('span',{className:'trilha-nome'},make('strong',{textContent:e.name}),make('small',{className:'trilha-estado',textContent:label}),edgeMap[e.id].cat===group().cat||e.id===group().gate?null:make('small',{className:'trilha-origem',textContent:'de '+groupOf(e.id).name}),make('small',{className:'trilha-etiqueta-meta',textContent:tag,aria:tag?{}:{hidden:'true'}})));
 return b;
}
const wants=n=>goalPaths().traits.has(n);
// Pericias que o grupo pede. Em Poder, so a da origem escolhida.
const skillsOf=g=>g.skills||(g.gate?[arcana[S.arcane]].filter(Boolean):[...new Set(g.edges.flatMap(terms).flatMap(traitsIn).filter(isSkill))]);
function stepper(n,detail=false){
 const {make,button}=kit,v=value(n),k=kindOf(n),up=nextDie(n),no=blocked(n,up),free=unlocks(n),wanted=wants(n);
 const light=on=>()=>{for(const x of document.querySelectorAll('.trilha-no'))x.classList.toggle('brilha',on&&free.includes(x.dataset.no))};
 const plus=button('mais-'+n,'+',()=>changeTrait(k,n,2),{disabled:!!no,title:no?ForjaRegras.line(no[0]):'Custa '+price(n,up),aria:{label:'Aumentar '+n},onmouseenter:light(true),onmouseleave:light(false),onfocus:light(true),onblur:light(false)});
 const label=detail?make('span',{},(wanted?'★ ':'')+n):button('d-'+n,(wanted?'★ ':'')+n,()=>select('#'+n,'d-'+n),{className:'trilha-dado-titulo',aria:{label:'Requisitos de '+n}});if(wanted)label.dataset.requisitoMeta='true';if(free.length)label.append(make('small',{textContent:'+ libera '+free.length}));return make('div',{className:'trilha-dado'+(wanted?' quer':'')},label,
  button('menos-'+n,'−',()=>changeTrait(k,n,-2),{disabled:v<=baseTrait(k,n),aria:{label:'Diminuir '+n}}),ForjaDadosVisual.decorate(make('b',{textContent:die(v),aria:{label:v?die(v):'sem treino'}}),die(v)),plus);
}
function sheet(){
 const {make,button}=kit,b=ForjaRegras.budget(),head=(t,left,of)=>make('h3',{},t,of==null?null:make('span',{},make('b',{textContent:left}),' de '+of+' pontos'));
 const mine=[...(raceRules().edges||[]),...Object.keys(S.edges)].map(id=>edgeMap[id]).filter(Boolean),row=(e,mark)=>{const k=(memory.metas.includes(e.id)?'meta-':'ficha-')+e.id;return button(k,mark+e.name,()=>select(e.id,k),{className:'trilha-item'})},skills=skillsOf(group());
 return make('section',{className:'trilhas-ficha',aria:{label:'Atributos, perícias e escolhas'}},
  head('Atributos',b.attributes.left,b.attributes.points),D.attrs.map(n=>stepper(n)),skills.length?[head('Perícias',b.skills.left,b.skills.points),skills.map(n=>stepper(n))]:null,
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
 return [make('div',{className:'trilhas-dados'},used.map(n=>{const k='d-'+n,wanted=wants(n);const b=kit.button(k,n,()=>select('#'+n,k),{className:wanted?'quer':'',aria:{label:n+' '+(value(n)?die(value(n)):'sem treino')+(wanted?', falta para uma meta':'')}});b.append(ForjaDadosVisual.decorate(make('b',{textContent:die(value(n))}),die(value(n))));if(wanted)b.dataset.requisitoMeta='true';return b})),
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
 const missing=prereqs({id:e.id,req:term}).need.filter(t=>!t.startsWith('Incompatível')),p=edgeIn(term),shown=p&&edgeMap[key(term)]?p.name:(term[0].toUpperCase()+term.slice(1)).replace(/\+$/,'');const alternatives=traitsIn(term),target=Number(term.match(/d(\d+)/)?.[1]);if(/\s+ou\s+/i.test(term)&&target&&alternatives.length>1){const choices=make('div',{className:'trilha-alternativas'},make('small',{textContent:'Uma destas alternativas (OU)'}),alternatives.map(n=>{const done=value(n)>=target,no=blocked(n,target);return ForjaDadosVisual.decorate(button('alternativa-'+n,n+' '+die(target)+' ('+(done?'cumprido':die(value(n))+' atual')+')',()=>set(n,target),{disabled:done||!!no,className:done?'trilha-alternativa-ok':'',title:no?ForjaRegras.line(no[0]):''}),die(target))}));return line(!missing.length,shown,'Basta uma alternativa.',choices)}if(/^qualquer um dentre/i.test(term)){const options=term.replace(/^qualquer um dentre\s+/i,'').split(/,\s*|\s+ou\s+/i).filter(Boolean),choice=make('div',{className:'trilha-alternativas-complicacoes'},make('small',{textContent:'Uma destas complicações (OU)'}),options.map(n=>{const id=key(n),ok=!!(S.hinds[id]||raceRules().hinds?.[id]);return make('span',{className:ok?'trilha-alternativa-ok':'',data:{alternativa:id},textContent:(ok?'✓ ':'○ ')+n.replace(/\.$/,'')})}),button('complicacoes','Escolher complicações',()=>kit.go('hindrances')));return line(!missing.length,shown,'',choice)}if(!missing.length)return line(true,shown);
 if(p&&!hasEdge(p.id))return line(false,shown,'',button('ver-'+p.id,'Ver '+p.name,()=>select(p.id,'t-'+p.id,true)));
 if(p?.id==='antecedente-arcano')return line(false,shown,S.arcane?'A origem escolhida é '+S.arcane+'.':'Falta escolher a origem.',button('origem','Escolher a origem',()=>kit.go('powers')));
 if(p&&/afetada/i.test(term))return line(false,shown,'Escolha a característica de '+p.name+' na ficha completa.');
 if(/^qualquer um dentre/i.test(term))return line(false,shown,'',button('complicacoes','Escolher complicações',()=>kit.go('hindrances')));
 const d=Number(term.match(/d(\d+)/)?.[1]),weapon=/arma escolhida/.test(term),names=weapon?[S.edgeOptions[e.id]?.weaponSkill].filter(Boolean):traitsIn(term);
 if(!d||!names.length||!missing[0].match(/d\d/))return line(false,shown,weapon?'Escolha a arma e a perícia abaixo.':'');
 const cost=n=>spend().left-spend(withDie(n,d)).left+spend(withDie(n,d)).as+spend(withDie(n,d)).sc,n=[...names].sort((a,b)=>!!blocked(a,d)-!!blocked(b,d)||cost(a)-cost(b))[0],no=blocked(n,d);
 return line(false,shown,n+' agora: '+(value(n)?die(value(n)):'sem treino')+(no?'. '+(no.every(r=>BUDGET.includes(r.code))?'Faltam pontos: custa '+price(n,d)+'.':ForjaRegras.line(no[0])):''),ForjaDadosVisual.decorate(button('sobe-'+n,'Subir '+n+' para '+die(d)+' ('+price(n,d)+')',()=>set(n,d),{disabled:!!no}),die(d)));
}
function traitPanel(n){
 const {make}=kit,uses=group().edges.filter(e=>terms(e).some(t=>traitsIn(t).includes(n))),up=nextDie(n),no=blocked(n,up);
 return [make('p',{className:'criacao-ajuda',textContent:isSkill(n)?'Perícia ligada a '+effectiveAttr(D.skills.find(s=>s.name===n)):'Atributo'}),stepper(n,true),make('p',{textContent:no?no.every(r=>BUDGET.includes(r.code))?'Faltam pontos para o próximo dado.':ForjaRegras.line(no[0]):'Próximo dado: '+price(n,up)+'.'}),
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
  racial?null:make('div',{className:'trilha-acoes'},own?null:button('meta',goal?'Tirar da meta':'Marcar como meta',()=>{memory.metas=goal?memory.metas.filter(x=>x!==e.id):[...memory.metas,e.id];remember();kit.render()},{className:!goal&&(later||no&&!weapon)?'primary':''}),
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
// Layout náutico de ensaio: um grupo, patamares verticalmente ordenados; nós e ações são os mesmos do verificador.
const mobileLayout=()=>matchMedia('(max-width: 800px)').matches;
let navalResize=null,navalRaf=0,navalObserved=null;
const svgNS='http://www.w3.org/2000/svg';
const svgEl=(tag,attrs={})=>{const n=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n};
function selectorGroup(){
 const {make}=kit,select=make('select',{data:{k:'grupo-trilha'},aria:{label:'Grupo de vantagens'}},GROUPS.map(g=>make('option',{value:g.cat,textContent:g.name+' · '+g.edges.length+' vantagens',selected:g===group()})));
 select.onchange=()=>{const g=GROUPS.find(x=>x.cat===select.value);if(g)pickGroup(g)()};return make('label',{className:'trilha-seletor'},make('span',{textContent:'Grupo de vantagens'}),select)
}
function familiesNaval(g){
 const own=new Set(g.edges.map(e=>e.id)),ids=new Set([...own,...g.guests]),links=[];
 for(const id of own)for(const p of parents[id]){if(p===g.gate)continue;ids.add(p);links.push([p,id])}
 const adj=new Map([...ids].map(id=>[id,new Set()]));for(const [p,id] of links){adj.get(p).add(id);adj.get(id).add(p)}
 const seen=new Set(),families=[],alone=[];
 for(const e of g.edges){if(seen.has(e.id))continue;const queue=[e.id],part=[];while(queue.length){const id=queue.pop();if(seen.has(id))continue;seen.add(id);part.push(edgeMap[id]);queue.push(...adj.get(id))}if(part.length===1)alone.push(part[0]);else families.push(part.sort((a,b)=>rankOf(a)-rankOf(b)||a.name.localeCompare(b.name,'pt-BR')))}
 const depth=(id,seen=new Set())=>{if(seen.has(id))return 0;seen.add(id);const ps=(parents[id]||[]).filter(p=>rankOf(edgeMap[p])===rankOf(edgeMap[id]));return ps.length?1+Math.max(...ps.map(p=>depth(p,new Set(seen)))):0};for(const part of families)part.sort((a,b)=>rankOf(a)-rankOf(b)||depth(a.id)-depth(b.id)||a.name.localeCompare(b.name,'pt-BR'));return {families,alone,links};
}
function rankRows(list){
 const {make}=kit;return ranks.map((r,i)=>{let nodes=list.filter(e=>rankOf(e)===i);return nodes.length?make('div',{className:'trilha-patamar',data:{patamar:String(i)}},make('h4',{textContent:r}),make('div',{className:'trilha-patamar-grade'},nodes.map(e=>node(e)))):null})
}
function ropeSvg(index){
 const svg=svgEl('svg',{class:'trilhas-cordas-naval','aria-hidden':'true','data-pattern':'trilhaCordaTextura'+index}),defs=svgEl('defs'),pattern=svgEl('pattern',{id:'trilhaCordaTextura'+index,patternUnits:'userSpaceOnUse',width:'9',height:'32'});
 const crop=svgEl('svg',{width:'9',height:'32',viewBox:'478 35 61 284',preserveAspectRatio:'none'}),img=svgEl('image',{href:'assets-gemini/C04-corda-canhamo-modular.png',width:'1024',height:'1024'});crop.append(img);pattern.append(crop);defs.append(pattern);svg.append(defs);return svg
}
function graphNaval(){
 const {make,button}=kit,g=group(),{families,alone,links}=familiesNaval(g),head=make('div',{className:'trilha-ribbon'},make('h3',{textContent:g.name})),desc=make('p',{className:'trilha-mapa-sub',textContent:plural(g.edges.length,'vantagem','vantagens')});
 const goRoute=()=>{const box=document.querySelector('.trilhas-naval-layout');if(!box)return;const q=box.querySelector('[data-k="busca-t"]');if(q?.value){q.value='';text='';applySearch(box,null)}requestAnimationFrame(()=>{const n=box.querySelector('.trilhas-quadro-naval [data-requisito-meta="true"]')||box.querySelector('.trilhas-quadro-naval [data-meta="true"]');if(n){n.scrollIntoView({block:'center',behavior:'auto'});n.focus({preventScroll:true})}})};
 const route=button('ver-rota','Ver rota da meta',goRoute,{className:'trilha-ver-rota'});
 const graph=make('div',{className:'trilhas-quadro trilhas-quadro-naval'},head,make('div',{className:'trilha-mapa-barra'},desc,route),gate(g),
  make('div',{className:'trilha-familias-naval'},families.map((part,index)=>{const first=part.find(e=>e.cat===g.cat)||part[0],family=make('section',{className:'trilha-familia-naval'},make('h4',{className:'trilha-familia-titulo',textContent:first.name}),ropeSvg(index),rankRows(part));family.dataset.lanes=String(Math.min(3,Math.max(...ranks.map((_,i)=>part.filter(e=>rankOf(e)===i).length))));family.dataset.ligas=JSON.stringify(links.filter(([a,b])=>part.some(e=>e.id===a)&&part.some(e=>e.id===b)));return family})),
  alone.length?make('section',{className:'trilha-familia-naval trilha-avulsas-naval'},make('h4',{className:'trilha-familia-titulo',textContent:'Vantagens independentes'}),rankRows(alone)):null,
  make('p',{className:'trilhas-nada criacao-ajuda',hidden:true,textContent:'Nada encontrado neste grupo.'}));
 for(const n of graph.querySelectorAll('[data-no]')){n.dataset.ropeIn=String(links.some(x=>x[1]===n.dataset.no));n.dataset.ropeOut=String(links.some(x=>x[0]===n.dataset.no))}
 graph.dataset.rota=String(!!graph.querySelector('[data-meta="true"],[data-requisito-meta="true"]'));route.hidden=graph.dataset.rota!=='true';
 return graph
}
// Roteamento ortogonal em corredores de cartas: nenhuma corda atravessa outro nó, mesmo em leques densos.
function routeCorda(A,B,nodes,o){
 const ar=A.getBoundingClientRect(),br=B.getBoundingClientRect(),same=Math.abs(ar.top-br.top)<10,pad=4;
 const clip=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),rect=n=>{const r=n.getBoundingClientRect();return {l:r.left-o.left-pad,r:r.right-o.left+pad,t:r.top-o.top-pad,b:r.bottom-o.top+pad}};
 const obs=nodes.map(rect);let ax=ar.left+ar.width/2-o.left,ay=ar.bottom-o.top+pad+1,bx=br.left+br.width/2-o.left,by=br.top-o.top-pad-1;
 if(same){const right=br.left>ar.left;ax=(right?ar.right+pad+1:ar.left-pad-1)-o.left;bx=(right?br.left-pad-1:br.right+pad+1)-o.left;ay=ar.top+ar.height/2-o.top;by=br.top+br.height/2-o.top;A.dataset.ropeOutSide=right?'right':'left';B.dataset.ropeInSide=right?'left':'right'}else {A.dataset.ropeOutSide='bottom';B.dataset.ropeInSide='top'}
 if(by<ay&&!same){ay=ar.top-o.top-pad-1;by=br.bottom-o.top+pad+1;A.dataset.ropeOutSide='top';B.dataset.ropeInSide='bottom'}
 const coords=(vals,lo,hi)=>[...new Set(vals.map(v=>Math.round(clip(v,lo,hi)*10)/10))].sort((a,b)=>a-b),X=coords([ax,bx,2,o.width-2,...obs.flatMap(r=>[r.l-1,r.r+1])],0,o.width),Y=coords([ay,by,2,o.height-2,...obs.flatMap(r=>[r.t-1,r.b+1])],0,o.height);
 ax=Math.round(clip(ax,0,o.width)*10)/10;ay=Math.round(clip(ay,0,o.height)*10)/10;bx=Math.round(clip(bx,0,o.width)*10)/10;by=Math.round(clip(by,0,o.height)*10)/10;
 const inside=(x,y)=>obs.some(r=>x>r.l&&x<r.r&&y>r.t&&y<r.b),blocked=(x,y,u,v)=>obs.some(r=>x===u?x>r.l&&x<r.r&&Math.max(y,v)>r.t&&Math.min(y,v)<r.b:y>r.t&&y<r.b&&Math.max(x,u)>r.l&&Math.min(x,u)<r.r);
 const id=(i,j)=>i*Y.length+j,S=id(X.indexOf(ax),Y.indexOf(ay)),T=id(X.indexOf(bx),Y.indexOf(by)),dist=new Map([[S,0]]),prev=new Map(),todo=[S],seen=new Set();
 while(todo.length){todo.sort((a,b)=>dist.get(b)-dist.get(a));const n=todo.pop();if(seen.has(n))continue;seen.add(n);if(n===T)break;const i=Math.floor(n/Y.length),j=n%Y.length,x=X[i],y=Y[j];for(const [u,v] of [[i-1,j],[i+1,j],[i,j-1],[i,j+1]]){if(u<0||v<0||u>=X.length||v>=Y.length||inside(X[u],Y[v])||blocked(x,y,X[u],Y[v]))continue;const m=id(u,v),cost=dist.get(n)+Math.abs(x-X[u])+Math.abs(y-Y[v])+0.05;if(cost<(dist.get(m)??Infinity)){dist.set(m,cost);prev.set(m,n);todo.push(m)}}}
 if(!dist.has(T))return 'M'+ax+' '+ay+' L'+bx+' '+by;const points=[];for(let n=T;;n=prev.get(n)){points.push([X[Math.floor(n/Y.length)],Y[n%Y.length]]);if(n===S)break}points.reverse();const clean=points.filter((p,i)=>i===0||i===points.length-1||!((points[i-1][0]===p[0]&&p[0]===points[i+1][0])||(points[i-1][1]===p[1]&&p[1]===points[i+1][1])));return clean.map((p,i)=>(i?'L':'M')+p.join(' ')).join(' ');
}


function positionsNaval(){
 const box=document.querySelector('.trilhas-quadro-naval');if(!box)return;const goals=goalPaths().ids;
 // O painel sticky cabe na área rolável real do wizard, não na altura do viewport inteiro.
 // O topo/rodapé podem mudar com a largura e a própria ficha.
 const root=box.closest('.trilhas-naval-layout'),body=root?.closest('.criacao-corpo');
 if(body?.clientHeight){const h=body.clientHeight+'px';if(root.style.getPropertyValue('--trilha-corpo-h')!==h)root.style.setProperty('--trilha-corpo-h',h)}
 for(const f of box.querySelectorAll('.trilha-familia-naval[data-ligas]')){
  const svg=f.querySelector('.trilhas-cordas-naval');if(!svg)continue;svg.querySelectorAll('path').forEach(p=>p.remove());const o=svg.getBoundingClientRect();
  for(const [a,b] of JSON.parse(f.dataset.ligas)){let A=f.querySelector('[data-no="'+CSS.escape(a)+'"]'),B=f.querySelector('[data-no="'+CSS.escape(b)+'"]');if(!A||!B||!A.getClientRects().length||!B.getClientRects().length)continue;
   const d=routeCorda(A,B,[...f.querySelectorAll('[data-no]')].filter(n=>n.getClientRects().length),o);
   const lit=goals.has(a)&&goals.has(b),on=hasEdge(a);for(const type of ['base','texture','fiber']){const p=svgEl('path',{d,class:'corda-'+type+(lit?' meta':'')+(on?' on':'')});if(type==='base')p.dataset.liga=a+' '+b;if(type==='texture')p.style.stroke='url(#'+svg.dataset.pattern+')';svg.append(p)}
  }
 }
}
function renderNavalSoon(){cancelAnimationFrame(navalRaf);navalRaf=requestAnimationFrame(positionsNaval)}
function detailNaval(){
 const {make,button}=kit,mobile=mobileLayout();if(!sel)return make('aside',{className:'trilhas-painel-fixo trilha-sem-detalhe'},make('h3',{textContent:'Detalhes da vantagem'}),make('div',{className:'trilha-contexto-arte'}),make('p',{className:'criacao-ajuda',textContent:'Escolha uma carta para conferir requisitos ou marcar uma meta.'}),make('div',{className:'trilha-legenda'},make('p',{textContent:'Meta: carta marcada'}),make('p',{textContent:'Pré-requisito: caminho da meta'}),make('p',{textContent:'Corda: dependência real'})));
 const trait=sel[0]==='#'?sel.slice(1):null,name=trait||edgeMap[sel].name,shut=button('fechar','×',close,{className:'trilha-fechar',aria:{label:'Fechar detalhes'}}),body=make('aside',{className:'trilhas-painel'+(mobile?'':' trilhas-painel-fixo'),tabIndex:-1,aria:mobile?{label:name,role:'dialog',modal:'true'}:{label:name,role:'region'}},
  make('div',{className:'criacao-linha'},make('h3',{textContent:name}),shut),!trait?make('div',{className:'trilha-contexto-medalha'},icon(sel)):null,trait?traitPanel(trait):edgePanel(edgeMap[sel]));
 return mobile?[make('div',{className:'trilhas-veu',onclick:close}),body]:body
}
function leftNaval(summaryOpen){
 const {make}=kit,b=ForjaRegras.budget(),mobile=mobileLayout(),summary=make('details',{className:'trilha-resumo',open:summaryOpen??!mobile},make('summary',{},make('strong',{textContent:S.name||'Personagem sem nome'}),make('small',{textContent:' · '+ranks[0]+' · '+b.attributes.left+' pontos de atributo'+(goalPaths().traits.size?' · '+goalPaths().traits.size+' requisitos de meta':'')})),make('div',{className:'trilha-resumo-personagem'},make('div',{className:'trilha-resumo-retrato'},window.ForjaNaval?.portrait?.()?make('img',{src:ForjaNaval.portrait(),alt:'Retrato do personagem'}):make('span',{textContent:(S.name||'?').trim().slice(0,1).toUpperCase()||'?',aria:{label:'Sem retrato'}})),make('div',{},make('h3',{textContent:S.name||'Personagem'}),make('p',{textContent:ranks[0]+' · '+(RACAS[S.race]?.name||'Humano')}))),sheet());
 return make('aside',{className:'trilhas-lateral-naval'},make('h3',{textContent:'Vantagens'}),selectorGroup(),summary)
}
function applySearch(box,bar){
 const q=key(text),nodes=[...box.querySelectorAll('[data-no]')],hits=new Set(nodes.filter(n=>!q||matches(edgeMap[n.dataset.no],q)).map(n=>n.dataset.no));
 // Busca mantém os requisitos anteriores de cada resultado para a trilha continuar compreensível.
 const keep=new Set(hits);if(q){const visit=id=>{for(const p of parents[id]||[])if(!keep.has(p)){keep.add(p);visit(p)}};for(const id of hits)visit(id)}
 for(const n of nodes){n.classList.toggle('apaga',!!q&&!keep.has(n.dataset.no));n.classList.toggle('contexto-busca',!!q&&keep.has(n.dataset.no)&&!hits.has(n.dataset.no))}
 for(const f of box.querySelectorAll('.trilha-familia-naval,.trilha-patamar'))f.hidden=!!q&&!f.querySelector('[data-no]:not(.apaga)');
 const none=box.querySelector('.trilhas-nada'),here=!q||group().edges.some(e=>matches(e,q));none.hidden=here;
 const select=box.querySelector('.trilha-seletor select');for(const o of select.options){const g=GROUPS.find(x=>x.cat===o.value),n=q?g.edges.filter(e=>matches(e,q)).length:g.edges.length;o.textContent=g.name+(q||!mobileLayout()?' ('+n+')':'')}
 renderNavalSoon();
}
function draw(k){
 const held=!!document.querySelector('.trilhas')?.contains(document.activeElement);kit=k;goals();const {make}=kit,scroll=document.querySelector('.trilhas-painel')?.dataset.de===sel?document.querySelector('.trilhas-painel').scrollTop:0,side=document.querySelector('.trilhas-ficha')?.scrollTop||0;
 const summaryOpen=!mobileLayout()||!!document.querySelector('.trilha-resumo')?.open;const box=make('div',{className:'trilhas trilhas-naval-layout'}),search=make('input',{type:'search',value:text,placeholder:'Buscar vantagem ou requisito',aria:{label:'Buscar vantagem ou requisito'},data:{k:'busca-t'},oninput:e=>{text=e.target.value;applySearch(box,null)}});
 const map=make('div',{className:'trilhas-mapa trilhas-centro-naval'},make('div',{className:'trilhas-busca'},search),graphNaval());
 box.append(...[leftNaval(summaryOpen),map,detailNaval()].flat().filter(Boolean));applySearch(box,null);
 box.onkeydown=keys;const p=box.querySelector('.trilhas-painel');if(p)p.dataset.de=sel||'';
 queueMicrotask(()=>{if(reveal){reveal=false;box.querySelector('[data-no="'+CSS.escape(sel)+'"]')?.scrollIntoView({block:'nearest'})}if(p)p.scrollTop=scroll;const s=box.querySelector('.trilhas-ficha');if(s)s.scrollTop=side;if(focusPanel){focusPanel=false;if(mobileLayout())p?.querySelector('.trilha-fechar')?.focus({preventScroll:true})}else if(held&&document.activeElement===document.body)p?.focus({preventScroll:true});if(navalResize)navalResize.disconnect();navalResize=new ResizeObserver(renderNavalSoon);navalObserved=box;navalResize.observe(box);const body=box.closest('.criacao-corpo');if(body)navalResize.observe(body);for(const f of box.querySelectorAll('.trilha-familia-naval'))navalResize.observe(f);renderNavalSoon()});
 return [box];
}
matchMedia('(max-width: 800px)').addEventListener('change',()=>{if(navalObserved?.isConnected)kit?.render()});

function keys(ev){
 if(ev.key==='Escape'){if(sel){ev.preventDefault();close()}return}
 // Com o painel do celular aberto, o Tab nao sai dele.
 if(ev.key==='Tab'&&sel&&mobileLayout()){const l=[...document.querySelectorAll('.trilhas-painel :is(button,input,select):not(:disabled)')],i=l.indexOf(document.activeElement);if(ev.shiftKey?i<=0:i===l.length-1){ev.preventDefault();l.at(ev.shiftKey?-1:0)?.focus()}return}
 const n=ev.target.closest?.('.trilhas-quadro [data-no]');if(!n||!/^Arrow/.test(ev.key))return;ev.preventDefault();
 const r=n.getBoundingClientRect(),across=/Left|Right/.test(ev.key),sign=/Right|Down/.test(ev.key)?1:-1;
 const best=[...document.querySelectorAll('.trilhas-quadro [data-no]')].map(x=>{const b=x.getBoundingClientRect(),dx=b.left-r.left,dy=b.top-r.top;return [x,(across?dx:dy)*sign,across?Math.abs(dy)*2:Math.abs(dx)*8]}).filter(x=>x[1]>8).sort((a,b)=>a[1]+a[2]-b[1]-b[2])[0]?.[0];
 if(best){best.focus({preventScroll:true});select(best.dataset.no);document.querySelector('.trilhas-quadro [data-no="'+sel+'"]').scrollIntoView({block:'nearest'})}
}

const leave=()=>{sel=null;text='';from=null};
return {draw,leave};
})();
