// Verificador de legalidade da ficha. Não usa a tela. Guia: docs/regras-criacao.md
(function(root,factory){const m=factory();if(typeof module==='object'&&module.exports)module.exports=m;else root.ForjaCreationRules=m})(globalThis,function(){
'use strict';
const RANKS=['Novato','Experiente','Veterano','Heroico','Lendário'];
const RANK_CODES={N:0,E:1,V:2,H:3,L:4};
const DEFAULT_FUNDS=500;
const ARCANE={'Magia':{skill:'Conjurar',powers:3},'Milagres':{skill:'Fé',powers:3},'Psiônicos':{skill:'Psiônicos',powers:3},'Ciência Estranha':{skill:'Ciência Estranha',powers:2},'Dom':{skill:'Foco',powers:1}};
const WEAPON_SKILLS=['Atirar','Atletismo','Lutar'];
// Complicação: vantagens que ela proíbe.
const CONFLICTS={'lento':['ligeiro'],'hesitante':['rapido','focado','extremamente-focado'],'ma-sorte':['sorte','sorte-grande'],'obeso':['musculoso'],'pobreza':['rico','podre-de-rico']};
const TRAIT_BOOSTS=['profissional','especialista'];
// Páginas do livro-base brasileiro (numeração impressa).
const PAGE={hindrancePoints:9,attributes:10,skills:10,skillMax:11,funds:12,powers:177,startingPowers:178,newPowers:53};
const RACE_PAGES={dwarf:12,android:13,aquarian:14,avian:14,elf:15,halfelf:15,human:16,small:17,rakashan:17,saurian:18};
const pageIndex=text=>Object.fromEntries(text.split(' ').flatMap(g=>{const [p,ids]=g.split(':');return ids.split(',').map(id=>[id,Number(p)])}));
const EDGE_PAGES=pageIndex('42:ambidestro,antecedente-arcano,aristocrata,atraente,muito-atraente,brutamontes,carismatico,corajoso 43:cura-rapida,famoso,muito-famoso 44:furioso,impulso,ligeiro,linguista,musculoso,prontidao,rapido 45:resistencia-arcana,resistencia-arcana-aprimorada,rico,podre-de-rico,sorte,sorte-grande,arma-predileta 46:arma-predileta-aprimorada,artista-marcial,guerreiro-marcial,atacar-primeiro,atacar-primeiro-aprimorado,atirador,atirar-com-duas-armas,bloquear 47:bloquear-aprimorado,brigao,pugilista,calculista,contra-ataque,contra-ataque-aprimorado,corredor,disparo-duplo 48:disparo-rapido,disparo-rapido-aprimorado,duro-de-matar,muito-duro-de-matar,esquiva,esquiva-aprimorada,finta,focado,extremamente-focado,frenesi 49:frenesi-aprimorado,golpe-poderoso,impiedoso,instinto-assassino,lutador-improvisador,lutar-com-duas-armas,maos-firmes,matador-de-gigantes,nervos-de-aco,nervos-de-aco-aprimorados,queixo-de-ferro 50:reflexos-de-combate,retirada,retirada-aprimorada,rock-and-roll,tiro-mortal,varredura,varredura-aprimorada,comando,presenca-de-comando 51:estrategista,mestre-estrategista,fervor,inspirar,lider-nato,mantenham-a-formacao,artifice,canalizacao 52:concentracao,drenar-a-alma,engenhoqueiro,esforco-extra,guerreiro-sagrado-profano 53:mago,mentalista,novos-poderes,pontos-de-poder,recarga-rapida,recarga-rapida-aprimorada,surto-de-poder 54:acrobata,combatente-acrobata,as,assassino,erudito 55:investigador,ladrao,mateiro,mcgyver 56:pau-pra-toda-obra,senhor-conserta-tudo,soldado,ameacador,agitador,cativar-o-ambiente,cativar-a-multidao 57:conexoes,confiavel,elevar-o-moral,elo-comum,humilhar,manha,obstinado,vontade-de-ferro,provocador 58:replica,campeao,chi,coragem-liquida,curandeiro 59:elo-animal,nocao-do-perigo,senhor-das-feras,sucateiro,seguidores 60:profissional,especialista,mestre,parceiro,duro-na-queda,muito-duro-na-queda,mestre-de-arma,mestre-das-armas');
const HINDRANCE_PAGES=pageIndex('24:almofadinha,analfabeto,anemico,arrogante 25:atrapalhado,boca-grande,cauteloso,cego,codigo-de-honra,covarde,curioso,deficiente-auditivo,delirante,desagradavel,desastrado 26:desconfiado,desejo-de-morrer,excesso-de-confianca,feio,fobia,forasteiro,ganancioso,guiado 27:habito,heroico,hesitante,idoso,impulsivo,incredulo,inimigo 28:invejoso,jovem,leal,lento 29:lingua-presa,ma-sorte,mudo,nao-sabe-nadar,obeso,obrigacao,pacifista 30:peculiaridade,pequeno,pobreza,procurado,sanguinario,segredo,sem-escrupulos,sem-nocao,sensivel 31:teimoso,um-braco-so,um-olho-so,vergonha,vingativo,visao-ruim,voto');

const own=(o,k)=>o!=null&&Object.prototype.hasOwnProperty.call(o,k);
const key=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const die=v=>!v?'nenhum dado':v<=12?'d'+v:'d12+'+(v-12)/2;
const count=(n,one,many)=>n+' '+(n===1?one:many);
const byId=(list,id='id')=>new Map((list||[]).map(x=>[x[id],x]));

function createRules({catalog,races,powers=[],gear=[]}){
 const edges=byId(catalog.edges),hindrances=byId(catalog.hinds),skills=byId(catalog.skills,'name'),attrs=catalog.attrs,powerMap=byId(powers),gearMap=byId(gear);
 const traitNames=new Map([...attrs,...skills.keys()].map(n=>[key(n),n]));traitNames.set('batalha','Conhecimento Batalha');
 const requirements=new Map([...edges.values()].map(e=>[e.id,parseRequirements(e.req)]));

 // Transforma "Novato, Agilidade d8+" em condições. O que não reconhece vira "manual".
 function parseRequirements(text){
  const out=[];let rest=String(text).trim().replace(/\.$/,'');
  const any=rest.match(/(?:^|,\s*)qualquer um dentre\s+(.+)$/i);
  if(any){out.push({type:'hindrance',ids:any[1].split(/\s*,\s*|\s+ou\s+/i).map(key).filter(Boolean)});rest=rest.slice(0,any.index)}
  for(const term of rest.split(/,\s*/).map(t=>t.trim()).filter(Boolean)){
   const k=key(term),rank=RANKS.findIndex(r=>key(r)===k),d=Number(term.match(/d(\d+)/)?.[1]);
   if(rank>=0)out.push({type:'rank',rank});
   else if(k==='carta-selvagem')continue; // Personagens de jogadores são Cartas Selvagens.
   else if(k.startsWith('antecedente-arcano')){const o=term.match(/\((.*?)\)/)?.[1];out.push({type:'arcane',origin:o&&key(o)!=='qualquer-um'?o:null})}
   else if(k.startsWith('pericia-com-a-arma-escolhida'))out.push({type:'weaponSkill',die:d});
   else if(k.startsWith('pericia-arcana'))out.push({type:'arcaneSkill',die:d});
   else if(k.endsWith('caracteristica-afetada')){const id=TRAIT_BOOSTS.find(x=>k.startsWith(x));out.push(id?{type:'sameTrait',id}:{type:'traitAtMax'})}
   else if(d){
    const options=term.split(/\s+ou\s+/i).map(t=>({name:traitNames.get(key(t.replace(/d\d+\+?$/,''))),die:Number(t.match(/d(\d+)/)?.[1]||d)}));
    out.push(options.every(o=>o.name)?{type:'trait',options}:{type:'manual',text:term});
   }
   else if(edges.has(k))out.push({type:'edge',id:k});
   else if(hindrances.has(k))out.push({type:'hindrance',ids:[k]});
   else out.push({type:'manual',text:term});
  }
  return out;
 }
 const edgeRank=id=>requirements.get(id)?.find(r=>r.type==='rank')?.rank??0;

 function initialSheet(){return {phase:'creation',campaignRules:true,race:'human',heritage:'human',enemyRace:'',attrs:Object.fromEntries(attrs.map(a=>[a,4])),skills:Object.fromEntries([...skills.values()].map(s=>[s.name,s.base])),hinds:{},edges:{},edgeOptions:{},manual:{},arcane:'',selectedPowers:[],money:0,baseFunds:DEFAULT_FUNDS,spentFunds:0,inventory:{}}}
 function normalize(sheet){
  const base=initialSheet(),s={...base,...sheet};
  for(const k of ['attrs','skills'])s[k]={...base[k],...(sheet?.[k]||{})};
  for(const k of ['hinds','edges','edgeOptions','manual','inventory'])s[k]={...(sheet?.[k]||{})};
  s.selectedPowers=Array.isArray(sheet?.selectedPowers)?[...sheet.selectedPowers]:[];
  return s;
 }
 function raceRules(s){const r=own(races,s.race)?races[s.race]:{};return s.race==='halfelf'?{...r,...(s.heritage==='elf'?{attrs:{Agilidade:6}}:{free:1})}:r}
 function baseTrait(kind,name,s){const r=raceRules(s);return kind==='attrs'?r.attrs?.[name]??4:r.skills?.[name]??skills.get(name)?.base??0}
 function maxTrait(kind,name,s){
  const boosts=TRAIT_BOOSTS.filter(id=>s.edges[id]&&s.edgeOptions[id]?.trait===kind+'|'+name).length;
  return (baseTrait(kind,name,s)===6?14:12)+2*boosts;
 }
 const hasEdge=(id,s)=>!!(s.edges[id]||raceRules(s).edges?.includes(id));
 const hindranceLevel=(id,s)=>s.hinds[id]||raceRules(s).hinds?.[id]||0;
 const hindranceName=id=>hindrances.get(id)?.name||id;
 const edgeName=id=>edges.get(id)?.name||id;
 const validDie=(v,min)=>Number.isInteger(v)&&v>=min&&v%2===0&&v!==2;
 const traitValue=(name,s)=>{const v=attrs.includes(name)?s.attrs[name]:s.skills[name];return validDie(v,0)?v:0};
 const linkedAttr=(name,s)=>name==='Atletismo'&&hasEdge('brutamontes',s)?'Força':skills.get(name).attr;

 function skillCost(name,s,attr=linkedAttr(name,s)){
  let cost=0;const limit=traitValue(attr,s);
  for(let d=Math.max(4,baseTrait('skills',name,s)+2);d<=traitValue(name,s);d+=2)cost+=d<=limit?1:2;
  return cost;
 }
 function budget(sheet){
  const s=normalize(sheet),young=Number(s.hinds.jovem)||0,values=Object.values(s.edges);
  const attrPoints=5-young,skillPoints=young?10:12;
  const attrSpent=attrs.reduce((n,a)=>n+Math.max(0,(traitValue(a,s)-baseTrait('attrs',a,s))/2),0);
  let raw=0,smarts=0;for(const k of skills.values()){const c=skillCost(k.name,s);raw+=c;if(k.attr==='Astúcia')smarts+=c}
  const elderDiscount=s.hinds.idoso?Math.min(5,smarts):0,skillSpent=raw-elderDiscount;
  const taken=Object.values(s.hinds).reduce((n,v)=>n+(v===1||v===2?v:0),0),available=Math.min(4,taken);
  const paidEdges=values.filter(v=>v==='paid').length,usedFreeEdges=values.filter(v=>v==='free').length,freeEdges=(raceRules(s).free||0)+(s.hinds.cego?1:0);
  const money=Number.isInteger(s.money)&&s.money>0?s.money:0;
  const extraAttrs=Math.max(0,attrSpent-attrPoints),extraSkills=Math.max(0,skillSpent-skillPoints);
  const used=extraAttrs*2+extraSkills+paidEdges*2+money;
  return {attributes:{points:attrPoints,spent:attrSpent,left:Math.max(0,attrPoints-attrSpent),extra:extraAttrs},skills:{points:skillPoints,spent:skillSpent,left:Math.max(0,skillPoints-skillSpent),extra:extraSkills,elderDiscount},hindrances:{taken,available,used,left:available-used},edges:{free:freeEdges,usedFree:usedFreeEdges,paid:paidEdges},money};
 }
 function funds(sheet){
  const s=normalize(sheet),base=Number(s.baseFunds),money=Number.isInteger(s.money)&&s.money>0?s.money:0;
  const total=base*(s.hinds.pobreza?.5:1)*(hasEdge('podre-de-rico',s)?5:hasEdge('rico',s)?3:1)+2*base*money;
  const spent=Number(s.spentFunds||0)+Object.entries(s.inventory).reduce((n,[id,q])=>n+(gearMap.get(id)?.price||0)*(Number(q)||0),0);
  return {total,spent,left:total-spent};
 }
 const powerLimit=s=>hasEdge('antecedente-arcano',s)&&own(ARCANE,s.arcane)?ARCANE[s.arcane].powers+(hasEdge('novos-poderes',s)?2:0):0;
 function powerRank(id,s){const r=RANK_CODES[powerMap.get(id).rank]??0;return id==='cura'&&s.campaignRules!==false?Math.max(1,r):r}

 // Devolve os motivos que faltam para uma condição. Lista vazia: cumprida.
 function missing(id,req,s){
  const options=s.edgeOptions[id]||{},have=n=>traitValue(n,s)?n+' '+die(traitValue(n,s)):'nenhum dado em '+n;
  switch(req.type){
   case 'trait':return req.options.some(o=>traitValue(o.name,s)>=o.die)?null:'exige '+req.options.map(o=>o.name+' d'+o.die+'+').join(' ou ')+'; a ficha tem '+req.options.map(o=>have(o.name)).join(' e ');
   case 'edge':return hasEdge(req.id,s)?null:'exige a vantagem '+edgeName(req.id);
   case 'hindrance':return req.ids.some(h=>hindranceLevel(h,s))?null:'exige a complicação '+req.ids.map(hindranceName).join(' ou ');
   case 'arcane':if(!hasEdge('antecedente-arcano',s))return 'exige Antecedente Arcano'+(req.origin?' ('+req.origin+')':'');if(!own(ARCANE,s.arcane))return 'exige a origem arcana escolhida';return !req.origin||key(req.origin)===key(s.arcane)?null:'exige a origem arcana '+req.origin;
   case 'arcaneSkill':{if(!own(ARCANE,s.arcane))return 'exige a origem arcana escolhida';const n=ARCANE[s.arcane].skill;return traitValue(n,s)>=req.die?null:'exige '+n+' d'+req.die+'+; a ficha tem '+die(traitValue(n,s))}
   case 'weaponSkill':{
    if(!WEAPON_SKILLS.includes(options.weaponSkill)||!String(options.weaponName||'').trim())return s.manual[id]&&WEAPON_SKILLS.some(n=>traitValue(n,s)>=req.die)?null:'exige a arma e a perícia escolhidas';
    return traitValue(options.weaponSkill,s)>=req.die?null:'exige '+options.weaponSkill+' d'+req.die+'+; a ficha tem '+die(traitValue(options.weaponSkill,s))}
   case 'traitAtMax':case 'sameTrait':{
    const [kind,name]=String(options.trait||'').split('|');
    if(!['attrs','skills'].includes(kind)||!own(s[kind],name))return 'exige a característica escolhida';
    if(req.type==='traitAtMax')return s[kind][name]>=(baseTrait(kind,name,s)===6?14:12)?null:'exige '+name+' no máximo da raça';
    return hasEdge(req.id,s)&&s.edgeOptions[req.id]?.trait===options.trait?null:'exige '+edgeName(req.id)+' em '+name}
   case 'manual':return s.manual[id]?null:'exige confirmação do mestre: '+req.text;
   default:return null;
  }
 }

 function check(sheet,options={}){
  const s=normalize(sheet),creation=s.phase!=='play',issues=[];
  const rank=Number.isInteger(options.rank)?options.rank:creation?0:null;
  const add=(severity,code,step,target,message,page,amount)=>issues.push({severity,code,step,target,message,...(page?{page}:{}),...(amount?{amount}:{})});
  const error=(...a)=>add('error',...a),pending=(...a)=>add('pending',...a),notice=(...a)=>add('notice',...a);
  const race=raceRules(s),b=budget(s);

  // Raça
  if(!own(races,s.race))error('race-unknown','race',String(s.race),'Escolha uma raça da lista.');
  if(s.race==='custom')notice('race-custom','race','custom','Raça de fora do livro: confira os bônus com o mestre.');
  if(s.race==='rakashan'&&!String(s.enemyRace||'').trim())pending('race-enemy','race','rakashan','Escolha a raça inimiga do Rakashano.',RACE_PAGES.rakashan);
  if(s.race==='halfelf'&&!['human','elf'].includes(s.heritage))error('race-heritage','race','halfelf','Escolha a herança do Meio-elfo: vantagem gratuita ou Agilidade d6.',RACE_PAGES.halfelf);

  // Atributos e perícias
  for(const kind of ['attrs','skills'])for(const name of Object.keys(s[kind])){
   const step=kind==='attrs'?'attributes':'skills',v=s[kind][name];
   if(kind==='attrs'?!attrs.includes(name):!skills.has(name)){notice('trait-unknown',step,name,name+' não está no catálogo: o custo não foi contado. Confira com o mestre.');continue}
   const min=baseTrait(kind,name,s),max=maxTrait(kind,name,s);
   if(!validDie(v,kind==='attrs'?4:0)){error('trait-invalid',step,name,name+' tem um valor que não é um dado válido.');continue}
   if(v<min)(creation?error:notice)('trait-below-base',step,name,name+' começa em '+die(min)+' e não pode ficar abaixo disso na criação.',PAGE[step],min-v);
   if(v>max)error('trait-above-max',step,name,name+' chegou ao limite máximo ('+die(max)+') na criação. Atributos e perícias só passam de '+die(max)+' com vantagens especiais ou progressos avançados.',kind==='attrs'?PAGE.attributes:PAGE.skillMax,v-max);
  }

  // Complicações
  for(const [id,level] of Object.entries(s.hinds)){
   const h=hindrances.get(id),page=HINDRANCE_PAGES[id];
   if(!h){notice('hindrance-unknown','hindrances',id,id+' não está no catálogo de complicações. Confira com o mestre.');continue}
   if(!h.levels.includes(level))error('hindrance-level','hindrances',id,h.name+' só existe como '+h.levels.map(l=>l===2?'Maior':'Menor').join(' ou ')+'.',page);
   if(own(race.hinds,id))error('hindrance-racial','hindrances',id,h.name+' já vem da raça e não dá pontos.',RACE_PAGES[s.race]);
  }
  for(const [id,blocked] of Object.entries(CONFLICTS))if(hindranceLevel(id,s))for(const e of blocked)if(hasEdge(e,s))error('conflict','hindrances',id+'|'+e,hindranceName(id)+' e '+edgeName(e)+' não podem ficar juntas.',HINDRANCE_PAGES[id]);
  if(creation&&s.hinds.jovem===2&&!hindranceLevel('pequeno',s))error('young-needs-small','hindrances','jovem','Jovem (Maior) vem junto com a complicação Pequeno.',HINDRANCE_PAGES.jovem);
  if(s.hinds.jovem&&s.hinds.idoso)notice('young-and-elderly','hindrances','jovem|idoso','Jovem e Idoso juntos: o livro não proíbe, mas as idades não combinam. Confira com o mestre.',HINDRANCE_PAGES.jovem);

  // Vantagens
  for(const [id,source] of Object.entries(s.edges)){
   const e=edges.get(id),page=EDGE_PAGES[id];
   if(!e){notice('edge-unknown','edges',id,id+' não está no catálogo de vantagens. Confira com o mestre.');continue}
   if(creation&&!['free','paid'].includes(source))error('edge-source','edges',id,e.name+' precisa ser gratuita ou paga com pontos.',page);
   if(race.edges?.includes(id))error('edge-racial','edges',id,e.name+' já vem da raça.',RACE_PAGES[s.race]);
   if(rank!==null&&edgeRank(id)>rank)error('edge-rank','edges',id,e.name+' é de estágio '+RANKS[edgeRank(id)]+'; o personagem é '+RANKS[rank]+'.',page);
   for(const req of requirements.get(id)){const why=missing(id,req,s);if(why)error('edge-requirement','edges',id+'|'+(req.id||req.type+(req.options?':'+req.options[0].name:'')),e.name+' '+why+'.',page)}
  }

  // Origem arcana e poderes
  const arcane=hasEdge('antecedente-arcano',s),origin=own(ARCANE,s.arcane)?ARCANE[s.arcane]:null,limit=powerLimit(s);
  if(s.arcane&&!arcane)error('arcane-without-edge','powers',s.arcane,'A origem arcana exige a vantagem Antecedente Arcano.',PAGE.powers);
  else if(s.arcane&&!origin)error('arcane-unknown','powers',String(s.arcane),'Escolha uma origem arcana da lista.',PAGE.powers);
  else if(arcane&&!origin)pending('arcane-missing','powers','antecedente-arcano','Escolha a origem arcana.',PAGE.powers);
  if(arcane&&origin&&!traitValue(origin.skill,s))pending('arcane-skill','skills',origin.skill,'Compre a perícia '+origin.skill+', usada para ativar os poderes de '+s.arcane+'.',PAGE.powers);
  if(s.selectedPowers.length>limit)error('power-limit','powers','selectedPowers',limit?'A ficha tem '+count(s.selectedPowers.length,'poder','poderes')+' e o limite é '+limit+'.':'Poderes exigem Antecedente Arcano e uma origem escolhida.',limit?PAGE.startingPowers:PAGE.powers,s.selectedPowers.length-limit);
  else if(s.selectedPowers.length<limit)pending('power-left','powers','selectedPowers','Falta escolher '+count(limit-s.selectedPowers.length,'poder','poderes')+'.',PAGE.startingPowers);
  for(const id of new Set(s.selectedPowers)){
   if(!powerMap.has(id)){notice('power-unknown','powers',id,id+' não está no catálogo de poderes. Confira com o mestre.');continue}
   const name=powerMap.get(id).name;
   if(s.selectedPowers.filter(x=>x===id).length>1)error('power-repeated','powers',id,name+' foi escolhido mais de uma vez.',PAGE.newPowers);
   if(rank!==null&&powerRank(id,s)>rank)error('power-rank','powers',id,name+' é de estágio '+RANKS[powerRank(id,s)]+(id==='cura'&&s.campaignRules!==false?' nas regras da mesa':'')+'; o personagem é '+RANKS[rank]+'.',id==='cura'&&s.campaignRules!==false?undefined:PAGE.newPowers);
  }

  // Orçamentos: só valem na criação. Em jogo, os progressos mudam a conta.
  if(creation){
   const h=b.hindrances,parts=[b.attributes.extra&&count(b.attributes.extra,'atributo extra','atributos extras')+' ('+b.attributes.extra*2+')',b.skills.extra&&count(b.skills.extra,'ponto extra de perícia','pontos extras de perícia')+' ('+b.skills.extra+')',b.edges.paid&&count(b.edges.paid,'vantagem paga','vantagens pagas')+' ('+b.edges.paid*2+')',b.money&&'recursos extras ('+b.money+')'].filter(Boolean);
   if(h.left<0)error('points-exceeded','hindrances','points',(h.left===-1?'Falta 1 ponto':'Faltam '+-h.left+' pontos')+' de complicação. A ficha usa '+h.used+' e tem '+h.available+': '+parts.join(', ')+'.',PAGE.hindrancePoints,-h.left);
   if(b.edges.usedFree>b.edges.free)error('free-edges-exceeded','edges','free','A ficha marca '+count(b.edges.usedFree,'vantagem gratuita','vantagens gratuitas')+' e tem direito a '+b.edges.free+'.',PAGE.hindrancePoints,b.edges.usedFree-b.edges.free);
   const freeLeft=b.edges.free-b.edges.usedFree;
   if(freeLeft>0){if(b.edges.paid)notice('free-edge-swap','edges','free','Há uma vantagem gratuita sem uso e outra paga com 2 pontos. Trocar devolve os pontos.');else pending('free-edge-left','edges','free','Falta escolher '+count(freeLeft,'vantagem gratuita','vantagens gratuitas')+'.')}
   if(b.attributes.left)pending('attributes-left','attributes','points',(b.attributes.left===1?'Sobra 1 ponto':'Sobram '+b.attributes.left+' pontos')+' de atributo.',PAGE.attributes);
   if(b.skills.left)pending('skills-left','skills','points',(b.skills.left===1?'Sobra 1 ponto':'Sobram '+b.skills.left+' pontos')+' de perícia.',PAGE.skills);
   if(h.left>0)pending('points-left','hindrances','points',(h.left===1?'Sobra 1 ponto':'Sobram '+h.left+' pontos')+' de complicação.',PAGE.hindrancePoints);
   if(h.taken>4)notice('points-over-cap','hindrances','cap','A ficha tem '+h.taken+' pontos em complicações; só 4 dão benefício.',PAGE.hindrancePoints);
   if(hasEdge('brutamontes',s)){const diff=skillCost('Atletismo',s,'Agilidade')-skillCost('Atletismo',s);if(diff)notice('brawny-athletics','skills','Atletismo','O custo de Atletismo usa Força por causa de Brutamontes. Por Agilidade, a diferença seria de '+count(Math.abs(diff),'ponto','pontos')+'. O livro fala em Progresso: confira com o mestre.',EDGE_PAGES.brutamontes)}

   // Dinheiro e equipamento
   if(!Number.isInteger(s.money)||s.money<0)error('money-invalid','gear','money','Os pontos gastos em recursos extras precisam ser um número inteiro.',PAGE.hindrancePoints);
   const bad=['baseFunds','spentFunds'].filter(k=>!Number.isFinite(Number(s[k]))||Number(s[k])<0);
   for(const k of bad)error('funds-invalid','gear',k,'Os valores em dinheiro precisam ser números a partir de zero.');
   for(const [id,q] of Object.entries(s.inventory)){if(!Number.isInteger(q)||q<0)error('gear-quantity','gear',id,(gearMap.get(id)?.name||id)+' tem uma quantidade inválida.');else if(!gearMap.has(id))notice('gear-unknown','gear',id,id+' não está no catálogo: o preço não foi contado.')}
   if(!bad.length){const f=funds(s);if(f.left<0)error('funds-exceeded','gear','funds','O equipamento passa do dinheiro inicial em $'+-f.left+'.',PAGE.funds,-f.left);if(Number(s.baseFunds)!==DEFAULT_FUNDS)notice('funds-custom','gear','baseFunds','Os fundos iniciais são $'+s.baseFunds+'; o padrão é $'+DEFAULT_FUNDS+'. Confira com o mestre.',PAGE.funds)}
  }
  const legal=!issues.some(i=>i.severity==='error');
  return {legal,complete:legal&&!issues.some(i=>i.severity==='pending'),phase:creation?'creation':'play',issues,budget:b};
 }

 // Muda a raça preservando os passos comprados, como a ficha já faz.
 function withRace(s,race,heritage,enemyRace){
  const next=normalize({...s,race,heritage:heritage||'human',enemyRace:enemyRace||''});
  for(const kind of ['attrs','skills'])for(const n of Object.keys(next[kind])){
   if(kind==='skills'&&!skills.has(n))continue;
   const from=baseTrait(kind,n,s),to=baseTrait(kind,n,next),v=s[kind][n],steps=from===0?(v===0?0:(v-2)/2):(v-from)/2;
   next[kind][n]=to===0?(steps===0?0:steps*2+2):to+steps*2;
  }
  const r=raceRules(next);for(const id of Object.keys(r.hinds||{}))delete next.hinds[id];for(const id of r.edges||[])delete next.edges[id];
  return next;
 }
 function apply(s,d){
  const next=normalize(s),refuse=message=>({refused:message});
  switch(d?.type){
   case 'race':return own(races,d.race)?withRace(next,d.race,d.heritage,d.enemyRace):refuse('Raça desconhecida.');
   case 'attribute':if(!attrs.includes(d.name))return refuse('Atributo desconhecido.');next.attrs[d.name]=d.value;return next;
   case 'skill':if(!skills.has(d.name))return refuse('Perícia desconhecida.');next.skills[d.name]=d.value;return next;
   case 'hindrance':if(!hindrances.has(d.id))return refuse('Complicação desconhecida.');if(d.level)next.hinds[d.id]=d.level;else if(own(raceRules(next).hinds,d.id))return refuse(hindranceName(d.id)+' vem da raça e não pode ser removida.');else delete next.hinds[d.id];return next;
   case 'edge':
    if(!edges.has(d.id))return refuse('Vantagem desconhecida.');
    if(d.remove){if(raceRules(next).edges?.includes(d.id))return refuse(edgeName(d.id)+' vem da raça e não pode ser removida.');delete next.edges[d.id];if(d.id==='antecedente-arcano'){next.arcane='';next.selectedPowers=[]}return next}
    if(hasEdge(d.id,next))return refuse(edgeName(d.id)+' já está na ficha.');
    {const b=budget(next);next.edges[d.id]=b.edges.free>b.edges.usedFree?'free':'paid'}
    if(d.options)next.edgeOptions[d.id]={...d.options};
    return next;
   case 'arcane':next.arcane=d.origin||'';if(!next.arcane)next.selectedPowers=[];return next;
   case 'power':if(!powerMap.has(d.id))return refuse('Poder desconhecido.');if(d.remove)next.selectedPowers=next.selectedPowers.filter(x=>x!==d.id);else next.selectedPowers.push(d.id);return next;
   case 'money':next.money=d.points;return next;
   case 'gear':if(!gearMap.has(d.id))return refuse('Equipamento desconhecido.');if(d.quantity)next.inventory[d.id]=d.quantity;else delete next.inventory[d.id];return next;
   default:return refuse('Decisão desconhecida.');
  }
 }
 // Erros que a ficha nova tem e a anterior não tinha, ou que pioraram.
 function newErrors(before,after,options={}){
  const id=i=>i.code+'|'+i.target,errors=s=>check(s,options).issues.filter(i=>i.severity==='error'),old=new Map(errors(before).map(i=>[id(i),i.amount||0]));
  return errors(after).filter(i=>!old.has(id(i))||(i.amount||0)>old.get(id(i)));
 }
 // Uma decisão é legal quando não cria nem piora um erro. Assim dá para consertar uma ficha inválida aos poucos.
 function decide(sheet,decision,options={}){
  const s=normalize(sheet),next=apply(s,decision);
  if(own(next,'refused'))return {legal:false,reasons:[{severity:'error',code:'refused',step:null,target:null,message:next.refused}],sheet:null};
  const reasons=newErrors(s,next,options);
  return {legal:!reasons.length,reasons,sheet:reasons.length?null:next};
 }
 return {check,decide,newErrors,budget,funds,requirements:id=>requirements.get(id)||null,initialSheet};
}
return {createRules,RANKS};
});
