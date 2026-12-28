(function(root,factory){const m=factory();if(typeof module==='object'&&module.exports)module.exports=m;else root.ForjaFichaFG=m})(globalThis,function(){
'use strict';
// Traduz a ficha da Forja para os campos do Fantasy Grounds e de volta. Sem tela, sem rede.
// Cada parte da ficha tem uma chave ("edges/sorte"). A mesma chave fica gravada no item do FG, em "forja".
const NAMES={"skills":{"Atirar":["shooting","Shooting"],"Atletismo":["athletics","Athletics"],"Cavalgar":["riding","Riding"],"Ciência":["science","Science"],"Ciência Estranha":["weirdscience","Weird Science"],"Conhecimento Acadêmico":["academics","Academics"],"Conhecimento Batalha":["battle","Battle"],"Conhecimento Geral":["commonknowledge","Common Knowledge"],"Conjurar":["spellcasting","Spellcasting"],"Consertar":["repair","Repair"],"Curar":["healing","Healing"],"Dirigir":["driving","Driving"],"Eletrônica":["electronics","Electronics"],"Fé":["faith","Faith"],"Foco":["focus","Focus"],"Furtividade":["stealth","Stealth"],"Hackear":["hacking","Hacking"],"Idiomas":["language","Language"],"Intimidar":["intimidation","Intimidation"],"Jogar":["gambling","Gambling"],"Ladinagem":["thievery","Thievery"],"Lutar":["fighting","Fighting"],"Navegar":["boating","Boating"],"Ocultismo":["occult","Occult"],"Perceber":["notice","Notice"],"Performance":["performance","Performance"],"Persuadir":["persuasion","Persuasion"],"Pesquisar":["research","Research"],"Pilotar":["piloting","Piloting"],"Provocar":["taunt","Taunt"],"Psiônicos":["psionics","Psionics"],"Sobrevivência":["survival","Survival"]},"edges":{"ambidestro":["ambidextrous","Ambidextrous"],"antecedente-arcano":null,"aristocrata":["aristocrat","Aristocrat"],"atraente":["attractive","Attractive"],"muito-atraente":["veryattractive","Very Attractive"],"brutamontes":["brute","Brute"],"carismatico":["charismatic","Charismatic"],"corajoso":["brave","Brave"],"cura-rapida":["fasthealer","Fast Healer"],"famoso":["fame","Fame"],"muito-famoso":["famous","Famous"],"furioso":["berserk","Berserk"],"impulso":["elan","Elan"],"ligeiro":["fleetfooted","Fleet-Footed"],"linguista":["linguist","Linguist"],"musculoso":["brawny","Brawny"],"prontidao":["alertness","Alertness"],"rapido":["quick","Quick"],"resistencia-arcana":["arcaneresistance","Arcane Resistance"],"resistencia-arcana-aprimorada":["improvedarcaneresistance","Improved Arcane Resistance"],"rico":["rich","Rich"],"podre-de-rico":["filthyrich","Filthy Rich"],"sorte":["luck","Luck"],"sorte-grande":["greatluck","Great Luck"],"arma-predileta":["trademarkweapon","Trademark Weapon"],"arma-predileta-aprimorada":["improvedtrademarkweapon","Improved Trademark Weapon"],"artista-marcial":["martialartist","Martial Artist"],"guerreiro-marcial":["martialwarrior","Martial Warrior"],"atacar-primeiro":["firststrike","First Strike"],"atacar-primeiro-aprimorado":["improvedfirststrike","Improved First Strike"],"atirador":["marksman","Marksman"],"atirar-com-duas-armas":["twogunkid","Two-Gun Kid"],"bloquear":["block","Block"],"bloquear-aprimorado":["improvedblock","Improved Block"],"brigao":["brawler","Brawler"],"calculista":["calculating","Calculating"],"contra-ataque":["counterattack","Counterattack"],"contra-ataque-aprimorado":["improvedcounterattack","Improved Counterattack"],"corredor":["freerunner","Free Runner"],"disparo-rapido":["rapidfire","Rapid Fire"],"disparo-rapido-aprimorado":["improvedrapidfire","Improved Rapid Fire"],"disparo-duplo":["doubletap","Double Tap"],"duro-de-matar":["hardtokill","Hard To Kill"],"muito-duro-de-matar":["hardertokill","Harder to Kill"],"esquiva":["dodge","Dodge"],"esquiva-aprimorada":["improveddodge","Improved Dodge"],"finta":["feint","Feint"],"focado":["levelheaded","Level Headed"],"extremamente-focado":["improvedlevelheaded","Improved Level Headed"],"frenesi":["frenzy","Frenzy"],"frenesi-aprimorado":["improvedfrenzy","Improved Frenzy"],"golpe-poderoso":["mightyblow","Mighty Blow"],"impiedoso":["nomercy","No Mercy"],"instinto-assassino":["killerinstinct","Killer Instinct"],"lutador-improvisador":["improvisationalfighter","Improvisational Fighter"],"lutar-com-duas-armas":["twofisted","Two-Fisted"],"maos-firmes":["steadyhands","Steady Hands"],"matador-de-gigantes":["giantkiller","Giant Killer"],"nervos-de-aco":["nervesofsteel","Nerves of Steel"],"nervos-de-aco-aprimorados":["improvednervesofsteel","Improved Nerves of Steel"],"pugilista":["bruiser","Bruiser"],"queixo-de-ferro":["ironjaw","Iron Jaw"],"reflexos-de-combate":["combatreflexes","Combat Reflexes"],"retirada":["extraction","Extraction"],"retirada-aprimorada":["improvedextraction","Improved Extraction"],"rock-and-roll":["rockandroll","Rock and Roll!"],"tiro-mortal":["deadshot","Dead Shot"],"varredura":["sweep","Sweep"],"varredura-aprimorada":["improvedsweep","Improved Sweep"],"campeao":["champion","Champion"],"chi":["chi","Chi"],"coragem-liquida":["liquidcourage","Liquid Courage"],"curandeiro":["healer","Healer"],"elo-animal":["beastbond","Beast Bond"],"nocao-do-perigo":["dangersense","Danger Sense"],"senhor-das-feras":["beastmaster","Beast Master"],"sucateiro":["scavenger","Scavenger"],"comando":["command","Command"],"presenca-de-comando":["commandpresence","Command Presence"],"estrategista":["tactician","Tactician"],"mestre-estrategista":["mastertactician","Master Tactician"],"fervor":["fervor","Fervor"],"inspirar":["inspire","Inspire"],"lider-nato":["naturalleader","Natural Leader"],"mantenham-a-formacao":["holdtheline","Hold the Line!"],"artifice":["artificer","Artificer"],"canalizacao":["channeling","Channeling"],"concentracao":["concentration","Concentration"],"drenar-a-alma":["souldrain","Soul Drain"],"engenhoqueiro":["gadgeteer","Gadgeteer"],"esforco-extra":["extraeffort","Extra Effort"],"guerreiro-sagrado-profano":["holyunholywarrior","Holy/Unholy Warrior"],"mago":["wizard","Wizard"],"mentalista":["mentalist","Mentalist"],"novos-poderes":["newpower","New Power"],"pontos-de-poder":["powerpoints","Power Points"],"recarga-rapida":["rapidrecharge","Rapid Recharge"],"recarga-rapida-aprimorada":["improvedrapidrecharge","Improved Rapid Recharge"],"surto-de-poder":["powersurge","Power Surge"],"acrobata":["acrobat","Acrobat"],"as":["ace","Ace"],"assassino":["assassin","Assassin"],"combatente-acrobata":["combatacrobat","Combat Acrobat"],"erudito":["scholar","Scholar"],"investigador":["investigator","Investigator"],"ladrao":["thief","Thief"],"mateiro":["woodsman","Woodsman"],"mcgyver":["mcgyver","McGyver"],"pau-pra-toda-obra":["jackofalltrades","Jack-Of-All-Trades"],"senhor-conserta-tudo":["mrfixit","Mr. Fix It"],"soldado":["soldier","Soldier"],"agitador":["rabblerouse","Rabble Rouse"],"ameacador":["menacing","Menacing"],"cativar-o-ambiente":["worktheroom","Work the Room"],"cativar-a-multidao":["workthecrowd","Work the Crowd"],"conexoes":["connections","Connections"],"confiavel":["reliable","Reliable"],"elevar-o-moral":["bolster","Bolster"],"elo-comum":["commonbond","Common Bond"],"humilhar":["humiliate","Humiliate"],"manha":["streetwise","Streetwise"],"obstinado":["strongwilled","Strong Willed"],"vontade-de-ferro":["ironwill","Iron Will"],"provocador":["provoke","Provoke"],"replica":["retort","Retort"],"duro-na-queda":["toughasnails","Tough As Nails"],"muito-duro-na-queda":["tougherthannails","Tougher Than Nails"],"mestre-de-arma":["weaponmaster","Weapon Master"],"mestre-das-armas":["masterofarms","Master of Arms"],"parceiro":["sidekick","Sidekick"],"profissional":["professional","Professional"],"especialista":["expert","Expert"],"mestre":["master","Master"],"seguidores":["followers","Followers"]},"hindrances":{"almofadinha":["mildmannered","Mild Mannered (Minor)"],"analfabeto":["illiterate","Illiterate (Minor)"],"anemico":["anemic","Anemic (Minor)"],"arrogante":["arrogant","Arrogant (Major)"],"atrapalhado":["allthumbs","All Thumbs (Minor)"],"boca-grande":["bigmouth","Big Mouth (Minor)"],"cauteloso":["cautious","Cautious (Minor)"],"cego":["blind","Blind (Major)"],"codigo-de-honra":["codeofhonor","Code of Honor (Major)"],"covarde":["yellow","Yellow (Major)"],"curioso":["curious","Curious (Major)"],"deficiente-auditivo":["hardofhearing","Hard of Hearing (Minor or Major)"],"delirante":["delusional","Delusional (Minor or Major)"],"desagradavel":["mean","Mean (Minor)"],"desastrado":["clumsy","Clumsy (Major)"],"desconfiado":["suspicious","Suspicious (Minor or Major)"],"desejo-de-morrer":["deathwish","Death Wish (Minor)"],"excesso-de-confianca":["overconfident","Overconfident (Major)"],"feio":["ugly","Ugly (Minor or Major)"],"fobia":["phobia","Phobia (Minor or Major)"],"forasteiro":["outsider","Outsider (Minor or Major)"],"ganancioso":["greedy","Greedy (Minor or Major)"],"guiado":["driven","Driven (Minor or Major)"],"habito":["habit","Habit (Minor or Major)"],"heroico":["heroic","Heroic (Major)"],"hesitante":["hesitant","Hesitant (Minor)"],"idoso":["elderly","Elderly (Major)"],"impulsivo":["impulsive","Impulsive (Major)"],"incredulo":["doubtingthomas","Doubting Thomas (Minor)"],"inimigo":["enemy","Enemy (Minor or Major)"],"invejoso":["jealous","Jealous (Minor or Major)"],"jovem":["young","Young (Minor or Major)"],"leal":["loyal","Loyal (Minor)"],"lento":["slow","Slow (Minor or Major)"],"lingua-presa":["tonguetied","Tongue-Tied (Major)"],"ma-sorte":["badluck","Bad Luck (Major)"],"mudo":["mute","Mute (Major)"],"nao-sabe-nadar":["cantswim","Can't Swim (Minor)"],"obeso":["obese","Obese (Minor)"],"obrigacao":["obligation","Obligation (Minor or Major)"],"pacifista":["pacifist","Pacifist (Minor or Major)"],"peculiaridade":["quirk","Quirk (Minor)"],"pequeno":["small","Small (Minor)"],"pobreza":["poverty","Poverty (Minor)"],"procurado":["wanted","Wanted (Minor or Major)"],"sanguinario":["bloodthirsty","Bloodthirsty (Major)"],"segredo":["secret","Secret (Minor or Major)"],"sem-escrupulos":["ruthless","Ruthless (Minor or Major)"],"sem-nocao":["clueless","Clueless (Major)"],"sensivel":["thinskinned","Thin Skinned (Minor or Major)"],"teimoso":["stubborn","Stubborn (Minor)"],"um-braco-so":["onearm","One Arm (Major)"],"um-olho-so":["oneeye","One Eye (Major)"],"vergonha":["shamed","Shamed (Minor or Major)"],"vingativo":["vengeful","Vengeful (Minor or Major)"],"visao-ruim":["badeyes","Bad Eyes (Minor or Major)"],"voto":["vow","Vow (Minor or Major)"]},"powers":{"adivinhacao":["divination","Divination"],"ajuda":["relief","Relief"],"amigo-das-feras":["beastfriend","Beast Friend"],"andar-nas-paredes":["wallwalker","Wall Walker"],"atordoar":["stun","Stun"],"aumentar-reduzir-caracteristica":["boostlowertrait","Boost/Lower Trait"],"banir":["banish","Banish"],"barreira":["barrier","Barrier"],"campo-de-dano":["damagefield","Damage Field"],"cavar":["burrow","Burrow"],"cegar":["blind","Blind"],"confusao":["confusion","Confusion"],"conjurar-aliado":["summonally","Summon Ally"],"crescimento-encolhimento":["growthshrink","Growth/Shrink"],"cura":["healing","Healing"],"dadiva-do-guerreiro":["warriorsgift","Warrior's Gift"],"deflexao":["deflection","Deflection"],"detectar-ocultar-arcano":["detectconcealarcana","Detect/Conceal Arcana"],"devastacao":["havoc","Havoc"],"disfarce":["disguise","Disguise"],"dissipar":["dispel","Dispel"],"drenar-pontos-de-poder":["drainpowerpoints","Drain Power Points"],"elo-mental":["mindlink","Mind Link"],"empatia":["empathy","Empathy"],"enredar":["entangle","Entangle"],"explosao":["blast","Blast"],"falar-idioma":["speaklanguage","Speak Language"],"fantoche":["puppet","Puppet"],"ferir":null,"iluminar-obscurecer":["lightdarkness","Light/Darkness"],"ilusao":["illusion","Illusion"],"intangibilidade":["intangibility","Intangibility"],"invisibilidade":["invisibility","Invisibility"],"leitura-de-objeto":["objectreading","Object Reading"],"leitura-mental":["mindreading","Mind Reading"],"limpeza-mental":["mindwipe","Mind Wipe"],"manipulacao-elemental":["elementalmanipulation","Elemental Manipulation"],"medo":["fear","Fear"],"morosidade-velocidade":["slothspeed","Sloth/Speed"],"mudanca-de-forma":["shapechange","Shape Change"],"protecao":["protection","Protection"],"protecao-ambiental":["environmentalprotection","Environmental Protection"],"protecao-arcana":["arcaneprotection","Arcane Protection"],"raio":["bolt","Bolt"],"rajada":["burst","Burst"],"ressurreicao":["resurrection","Resurrection"],"som-silencio":["soundsilence","Sound/Silence"],"sono":["slumber","Slumber"],"telecinese":["telekinesis","Telekinesis"],"teleporte":["teleport","Teleport"],"visao-distante":["farsight","Farsight"],"visao-sombria":["darksight","Darksight"],"voar":["fly","Fly"],"zumbi":["zombie","Zombie"]},"arcanebackgrounds":{"miracles":["miracles","Miracles"],"gifted":["gifted","Gifted"],"weirdscience":["weirdscience","Weird Science"],"psionics":["psionics","Psionics"],"magic":["magic","Magic"]}};
// Pericia que rola os poderes de cada origem.
const ARCANE_SKILL={magic:'Conjurar',miracles:'Fé',psionics:'Psiônicos',weirdscience:'Ciência Estranha',gifted:'Foco'};
const ORIGINS={'Magia':'magic','Milagres':'miracles','Psiônicos':'psionics','Ciência Estranha':'weirdscience','Dom':'gifted'},ARCANE={'Magia':10,'Milagres':10,'Psiônicos':10,'Ciência Estranha':15,'Dom':15};
const ATTRS={'Agilidade':'agility','Astúcia':'smarts','Espírito':'spirit','Força':'strength','Vigor':'vigor'};
// Listas do FG onde um item que a Forja nao conhece vira texto livre ("extras").
const OPEN=['skills','edges','hindrances','special','powerlist','invlist','weaponlist','armorlist'];
const BOOK='@SWADE Player Guide';

// Texto seguro para o endereco e para as linhas da ponte: o que nao for simples vira =XX (UTF-8).
const enc=v=>Array.from(new TextEncoder().encode(String(v??'')),b=>/[A-Za-z0-9_.\/-]/.test(String.fromCharCode(b))?String.fromCharCode(b):'='+b.toString(16).toUpperCase().padStart(2,'0')).join('');
function dec(t){
 const out=[];for(let i=0;i<t.length;i++)if(t[i]==='='){out.push(parseInt(t.slice(i+1,i+3),16)||0);i+=2}else out.push(t.charCodeAt(i)&255);
 const bytes=new Uint8Array(out);try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{return new TextDecoder('latin1').decode(bytes)}
}
const hash=t=>{let h=5381;for(const c of new TextEncoder().encode(t))h=(h*33+c)%4294967296;return h.toString(16)};
// Texto longo entra no ponto de partida so pela marca.
const mark=v=>v===null||v===undefined?null:String(v).length>24?'h'+hash(String(v)):String(v);
const packBase=b=>Object.entries(b).filter(([,v])=>v!==null).map(([k,v])=>enc(k)+'~'+enc(v)).join(',');
const readBase=t=>t?Object.fromEntries(t.split(',').map(x=>x.split('~').map(dec))):null;
const die=v=>'d'+Math.min(12,Math.max(4,v)),mod=v=>Math.max(0,(v-12)/2);

function createFG({catalog,races,powers,gear}){
 const index=a=>Object.fromEntries(a.map(x=>[x.id,x])),E=index(catalog.edges),H=index(catalog.hinds),P=index(powers),G=index(gear);
 const name=(group,id,fallback)=>NAMES[group][id]||[null,fallback];
 const plain=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\((minor|major|menor|maior|minor or major)\)/ig,'').replace(/[^a-z0-9]+/ig,' ').trim().toLowerCase();
 // Do FG para a Forja: pelo registro do livro ou pelo nome, em ingles ou portugues.
 const back={};
 for(const [list,group,ids] of [['skills','skills',catalog.skills.map(s=>[s.name,s.name])],['edges','edges',catalog.edges.map(e=>[e.id,e.name])],['hindrances','hinds',catalog.hinds.map(h=>[h.id,h.name])],['powerlist','selectedPowers',powers.map(p=>[p.id,p.name])]]){
  const b=back[list]={record:{},name:{}},maps=NAMES[list==='powerlist'?'powers':list];
  for(const [id,pt] of ids){const [rec,en]=maps[id]||[],key=group+'/'+id;if(rec)b.record[rec]=key;for(const n of [en,pt])if(n&&!b.name[plain(n)])b.name[plain(n)]=key}
 }
 back.gear={};for(const g of gear)back.gear[plain(g.name)]??='inventory/'+g.id;
 for(const o of Object.values(ORIGINS)){const r=NAMES.arcanebackgrounds[o];back.edges.record['arcanebackground'+o]='edges/antecedente-arcano';back.edges.name[plain('Arcane Background ('+r[1]+')')]='edges/antecedente-arcano'}

 // A lista plana de sheet.js ("attrs/Vigor": 8) volta a ser uma ficha.
 function sheet(flat){
  const s={attrs:{},skills:{},hinds:{},edges:{},inventory:{},extras:{},selectedPowers:{}};
  for(const [k,v] of Object.entries(flat)){const i=k.indexOf('/');if(i<0)s[k]=v;else(s[k.slice(0,i)]??={})[k.slice(i+1)]=v}
  s.powers=Object.keys(s.selectedPowers).sort((a,b)=>s.selectedPowers[a]-s.selectedPowers[b]);
  const r=races[s.race]||races.custom||{};s.r=s.race==='halfelf'?{...r,...(s.heritage==='elf'?{attrs:{Agilidade:6}}:{free:1})}:r;return s;
 }
 const half=v=>v<=12?v/2:6+Math.floor((v-12)/4);
 const link=(group,rec,cls)=>rec?[['link','link',[cls,'reference.'+group+'.'+rec+BOOK]]]:[];
 function numbers(s){
  const has=id=>!!(s.edges[id]||s.r.edges?.includes(id)),hind=id=>s.hinds[id]||s.r.hinds?.[id]||0,r=s.r,h=s.hinds;
  const worn=Math.max(0,...Object.entries(s.inventory).map(([id,q])=>q>0&&G[id]?.category==='Armaduras'&&/tronco|corpo inteiro/i.test(G[id].name)?parseInt(G[id].stats.ARMADURA)||0:0));
  const sizeRaw=(r.size||0)+(has('musculoso')?1:0)+(h.obeso?1:0)-(h.pequeno||h.jovem===2?1:0),armor=(r.armor||0)+Math.max(Number(s.armor||0),worn),rules=s.campaignRules!==false,play=rules&&s.phase==='play';
  const base=Number(s.baseFunds??500),funds=play?0:base*(h.pobreza?.5:1)*(has('podre-de-rico')?5:has('rico')?3:1)+2*base*(s.money||0)-Number(s.spentFunds||0)-Object.entries(s.inventory).reduce((n,[id,q])=>n+(G[id]?.price||0)*q,0);
  const wealth=play&&s.wealthDie!=null?s.wealthDie:hind('pobreza')?4:has('podre-de-rico')?10:has('rico')?8:6,origin=ORIGINS[s.arcane];
  // extra: o que passa da conta que o FG faz sozinho ao abrir a ficha (Vigor, Lutar e Movimentacao 6).
  const total={size:Math.max(-1,Math.min(3,sizeRaw)),armor,pace:6+(r.pace||0)+(has('ligeiro')?2:0)-(h.idoso?1:0)-(h.lento||0)-(h.obeso?1:0),
   parry:2+half(s.skills.Lutar||0)+(has('bloquear')?1:0)+(has('bloquear-aprimorado')?1:0),toughness:2+half(s.attrs.Vigor||4)+sizeRaw+(r.tough||0)+armor+(has('brigao')?1:0)+(has('pugilista')?1:0),
   run:6+2*(r.run||0)+(has('ligeiro')?2:0),bennies:3+(has('sorte-grande')?2:has('sorte')?1:0)+(h.jovem||0)-(hind('ma-sorte')?1:0),funds,rules,play,wealth:wealth<4?0:wealth,origin,pp:origin?ARCANE[s.arcane]+(has('pontos-de-poder')?5:0):0};
  total.extra={size:total.size,armor,pace:total.pace-6,parry:total.parry-2-half(s.skills.Lutar||0),toughness:total.toughness-armor-2-half(s.attrs.Vigor||4)};return total;
 }
 const weaponKind=g=>/CORPO A CORPO/.test(g.group)?'Melee':/arremess/i.test(g.name)||/^(lanca|faca|adaga|funda|rede)/.test(plain(g.name))?'Thrown':'Ranged';
 const decimal=v=>parseFloat(String(v||0).replace(',','.'))||0,money=n=>'$'+Number(n).toLocaleString('pt-BR',{maximumFractionDigits:2});
 function gearFields(g,q){
  const st=g.stats,info=g.category+' · '+money(g.price)+' · '+Object.entries(st).map(([a,b])=>a+': '+b).join('; '),same=[['name','string',g.name],['count','number',q],['weight','number',decimal(st.PESO)],['carried','number',1],['isidentified','number',1]];
  if(!(g.category==='Armas (jogo)'&&st.DANO))return {list:'invlist',f:[...same,['description','string',info]]};
  // Em uso (2): a aba Combat do FG so mostra arma em uso.
  return {list:'weaponlist',f:[...same.map(x=>x[0]==='carried'?['carried','number',2]:x),['isequipment','number',1],['traittype','string',weaponKind(g)],['damage','string',st.DANO.replace(/^\d+–/,'').replace(/For/g,'Str')],['armorpiercing','number',parseInt(st.PA)||0],['range','string',st['DIST.']||''],['rof','string',st.CDT||''],['shots','number',parseInt(st.TIROS)||0],['minstr','string',st['FORÇA MIN.']||st['FOR. MIN.']||''],['cost','string',money(g.price)],['notes','string',info]]};
 }

 // O que o FG deve ter. way: both = os dois lados mudam; out = so a Forja manda; conta = numero que o FG calcula sozinho; so vai no arquivo XML.
 function wanted(flat){
  const s=sheet(flat),n=numbers(s),w={},put=(key,v,way,where)=>{w[key]={v,way,...where}};
  const scalar=(key,v,way,...set)=>put(key,v,way,{set}),item=(key,v,way,list,f)=>put(key,v,way,{list,f});
  scalar('name',s.name||'Novo personagem','both',['name','string',s.name||'Novo personagem']);
  scalar('race',s.r.name||'','out',['race','string',s.r.name||'']);scalar('wildcard',1,'out',['wildcard','number',1]);
  const notes=[s.concept,s.background].filter(Boolean).join('\n\n');scalar('notes',notes||null,'both',['notes','string',notes]);
  if(flat.advances!=null)scalar('advances',Number(flat.advances)||0,'out',['advances','number',Number(flat.advances)||0]);
  for(const [pt,en] of Object.entries(ATTRS)){const v=s.attrs[pt]||4;scalar('attrs/'+pt,v,'both',[en,'dice',die(v)],[en+'Mod','number',mod(v)])}
  for(const k of ['size','armor','parry','toughness','pace']){scalar('calc/'+k,n[k],'conta',[k,'number',n[k]]);scalar('bonus/'+k,n.extra[k],'out',['bonus.'+k,'number',n.extra[k]])}
  scalar('calc/run',n.run,'out',['rundie','dice',die(n.run)]);
  if(n.rules)scalar('wealth',n.wealth,n.play?'both':'out',['wealth.wealth','dice',die(n.wealth)],['wealth.wealthMod','number',mod(n.wealth)],['deadbroke','number',n.wealth?0:1]);
  if(!n.play)item('coins',n.funds,'out','coins',[['name','string','$'],['amount','number',n.funds]]);
  for(const q of catalog.skills){const v=s.skills[q.name];if(!(v>0))continue;const [rec,en]=name('skills',q.name,q.name);item('skills/'+q.name,v,'both','skills',[['name','string',en],['skill','dice',die(v)],['skillmod','number',mod(v)],...link('skills',rec,'sw_referenceskill')])}
  const edge=id=>{const q=E[id],o=id==='antecedente-arcano'&&n.origin,[rec,en]=o?['arcanebackground'+o,'Arcane Background ('+NAMES.arcanebackgrounds[o][1]+')']:name('edges',id,q.name);return [['name','string',en],['description','string',q.name+' — '+q.effect],...link('edges',rec,'sw_referencefeat')]};
  const hindrance=(id,lv)=>{const q=H[id];let [rec,en]=name('hindrances',id,q.name);en=en.replace('(Minor or Major)',lv===2?'(Major)':'(Minor)');return [['name','string',en],['description','string',q.name+' ('+(lv===2?'Maior':'Menor')+') — '+q.effect],...link('hindrances',rec,'sw_referencefeat')]};
  for(const id of s.r.edges||[])if(E[id])item('raca/edges-'+id,1,'out','edges',edge(id));
  for(const [id,v] of Object.entries(s.edges))if(v&&E[id]&&!s.r.edges?.includes(id))item('edges/'+id,1,'both','edges',edge(id));
  for(const [id,v] of Object.entries(s.r.hinds||{}))if(H[id]&&!s.hinds[id])item('raca/hinds-'+id,v,'out','hindrances',hindrance(id,v));
  for(const [id,v] of Object.entries(s.hinds))if(v&&H[id])item('hinds/'+id,v,'both','hindrances',hindrance(id,v));
  (s.r.notes||[]).forEach((t,i)=>item('raca/nota-'+(i+1),s.race,'out','special',[['name','string',/^[^:]{2,40}:/.test(t)?t.split(':')[0]:s.r.name+' '+(i+1)],['description','string',t]]));
  if(n.origin){const skill=NAMES.skills[ARCANE_SKILL[n.origin]][1];item('arcano',s.arcane+' '+n.pp+' '+skill,'out','arcanebackgrounds',[['name','string',NAMES.arcanebackgrounds[n.origin][1]],['arcaneskill','string',skill],['powerpointsmax','number',n.pp],...link('arcanebackgrounds',n.origin,'arcanebackground')])}
  for(const id of s.powers){const q=P[id];if(!q)continue;const [rec,en]=name('powers',id,q.name);item('selectedPowers/'+id,1,'both','powerlist',[['name','string',en],['traittype','string',n.origin?NAMES.arcanebackgrounds[n.origin][1]:''],['powerpoints','string',q.pp],['range','string',q.range],['duration','string',q.duration],['notes','string',q.name],...link('powers',rec,'powerdesc')])}
  for(const [id,q] of Object.entries(s.inventory))if(q>0&&G[id]){const x=gearFields(G[id],q);item('inventory/'+id,q,'both',x.list,x.f)}
  for(const [id,v] of Object.entries(s.extras)){let x;try{x=JSON.parse(v)}catch{continue}const [list,label,val]=x||[];if(!OPEN.includes(list))continue;
   item('extras/'+id,v,'both',list,[['name','string',label],...(list==='skills'?[['skill','dice',die(val)],['skillmod','number',mod(val)]]:/list$/.test(list)&&list!=='powerlist'?[['count','number',val]]:[])])}
  return w;
 }

 // Le o retrato que a extensao manda: ".campo~valor" e "lista/no~chave~valor~registro~nome".
 function read(text,want={},base={}){
  const raw={},got={},num=v=>Number(v)||0,trait=(d,m)=>{const v=Number(String(d||'').match(/d(\d+)/)?.[1])||4;return v>=12&&m>0?12+2*m:v};
  const items=[];for(const row of text.split(',').filter(Boolean)){const c=row.split('~').map(dec);if(c[0][0]==='.')raw[c[0].slice(1)]=c[1]||'';else{const i=c[0].indexOf('/');items.push({list:c[0].slice(0,i),node:c[0].slice(i+1),tag:c[1],value:c[2],record:c[3]||'',name:c[4]||''})}}
  const at=(key,v)=>{got[key]={v}};
  at('name',raw.name||null);at('notes',raw.notes||null);at('race',raw.race||null);
  for(const [pt,en] of Object.entries(ATTRS))at('attrs/'+pt,!raw[en]?null:trait(raw[en],num(raw[en+'Mod'])));
  if(raw['wealth.wealth'])at('wealth',num(raw.deadbroke)?0:trait(raw['wealth.wealth'],num(raw['wealth.wealthMod'])));
  for(const x of items){
   const gearList=['invlist','weaponlist','armorlist'].includes(x.list);let key=x.tag;
   if(!key&&/^«/.test(x.name.trim()))continue;
   if(!key){const b=back[x.list],rec=x.record.replace(/@.*$/,'').split('.').pop();key=b?b.record[rec]||b.name[plain(x.name)]:gearList?back.gear[plain(x.name)]:x.list==='coins'&&x.name==='$'?'coins':'';if(key&&got[key])key='';if(x.list==='edges'&&key&&want['raca/'+key.replace('/','-')])key='raca/'+key.replace('/','-');if(x.list==='hindrances'&&key&&!want[key]&&want['raca/'+key.replace('/','-')])key='raca/'+key.replace('/','-')}
   if(!key){if(!OPEN.includes(x.list))continue;key='extras/'+x.list+'-'+x.node}
   if(got[key])continue;
   let v=1;const group=key.split('/')[0],id=key.slice(group.length+1),val=x.list==='skills'?trait(x.value.split(':')[0],num(x.value.split(':')[1])):gearList?num(x.value):1;
   if(group==='skills'||group==='inventory')v=val;
   else if(group==='extras')v=JSON.stringify([x.list,x.name,val]);
   else if(group==='hinds'){const lv=/\(major\)/i.test(x.name)?2:/\(minor\)/i.test(x.name)?1:0,ok=H[id]?.levels||[1];v=Number(base?.[key])||want[key]?.v||(ok.includes(lv)?lv:ok[0])}
   else if(key==='coins')v=num(x.value);
   got[key]={v,node:x.list+'/'+x.node,loose:!x.tag,arcane:key==='edges/antecedente-arcano'?Object.keys(ORIGINS).find(o=>x.record.includes('arcanebackground'+ORIGINS[o])||plain(x.name)===plain('Arcane Background ('+NAMES.arcanebackgrounds[ORIGINS[o]][1]+')')):null};
   // Quantidade zero e o mesmo que nao ter; a linha do FG fica onde esta.
   if(group==='inventory'&&!v)got[key].v=null;
  }
  return got;
 }

 const field=([k,type,v])=>k+':'+type+':'+(type==='link'?enc(v[0])+'!'+enc(v[1]):enc(v));
 // Muda o que veio do FG para campos da ficha. null apaga.
 function toFields(key,g,flat){
  const i=key.indexOf('/'),group=i<0?key:key.slice(0,i);
  if(key==='name')return g.v?{name:g.v.slice(0,200)}:{};
  if(key==='wealth')return {wealthDie:g.v};
  if(key==='notes'){const t=(g.v||'').slice(0,10000),c=flat.concept||'';if(c&&(t===c||t.startsWith(c+'\n')))return {background:t.slice(c.length).replace(/^\n+/,'')};
   const cut=t.search(/\n\s*\n/);return c&&cut>0&&cut<=200?{concept:t.slice(0,cut).trim(),background:t.slice(cut).trim()}:c&&flat.background?{concept:'',background:t}:{background:t,...(c?{concept:''}:{})}}
  if(group==='skills')return {[key]:g?.v||0};
  if(group==='edges')return {[key]:g.v?flat[key]||'free':null,...(g.v&&g.arcane&&!flat.arcane?{arcane:g.arcane}:{})};
  if(group==='selectedPowers')return {[key]:g.v?flat[key]||1+Object.keys(flat).filter(k=>k.startsWith('selectedPowers/')).length:null};
  return {[key]:g.v};
 }

 // Junta os dois lados. Depois do "!" do retrato vem o que os dois tinham em comum da ultima vez ('' = nunca).
 // written: chaves que acabaram de ir para a Forja e cuja confirmacao ainda nao chegou ao FG.
 function plan(flat,photo,{written={},prefer='forja'}={}){
  const cut=photo.indexOf('!'),text=cut<0?photo:photo.slice(0,cut),baseText=cut<0?'':photo.slice(cut+1);
  const base=readBase(baseText),want=wanted(flat),got=read(text,want,base),next={},lines=[],set={},wrote={};let conflict=false;
  const known=base?{...base}:null;if(known)for(const [k,v] of Object.entries(written))if(v===null)delete known[k];else known[k]=v;
  const write=(key,w,g)=>{
   if(!w){if(g?.node)lines.push('X~'+g.node);return}
   if(w.set){for(const x of w.set)lines.push('S~'+x[0]+'~'+x[1]+'~'+enc(x[2]));return}
   // Guardar ou empunhar e escolha feita no FG: so vai na criacao do item.
   const f=key==='arcano'&&!g?[...w.f,['powerpoints','number',w.f.find(x=>x[0]==='powerpointsmax')[2]]]:g?.node?w.f.filter(x=>x[0]!=='carried'):w.f;
   lines.push('I~'+(g?.node?g.node.split('/')[0]:w.list)+'~'+(g?.node?'#'+g.node.split('/')[1]:'')+'~'+enc(key)+'~'+f.map(field).join(';'));
  };
  for(const key of new Set([...Object.keys(want),...Object.keys(got),...Object.keys(base||{})])){
   const w=want[key],g=got[key],way=w?.way||(/^(raca\/|calc\/|arcano$|coins$|race$|wildcard$|advances$)/.test(key)?'out':'both'),f=w?mark(w.v):null,b=known?known[key]??null:null;
   if(way==='conta')continue;
   if(way!=='both'){
    if(w)next[key]=f;if(known&&f===b)continue;
    if(w||b!==null)write(key,w,g);
    continue;
   }
   const now=mark(g?.v);
   if(f===now){if(f!==null)next[key]=f;if(g?.loose&&w?.list&&!key.startsWith('extras/'))lines.push('I~'+g.node.split('/')[0]+'~#'+g.node.split('/')[1]+'~'+enc(key)+'~');continue}
   // Sem historico: o que a Forja tem vale, e o que so existe no FG entra na Forja. Com os dois lados mudados, vale o FG e a ficha anterior fica nas versoes.
   const fromFG=known?now!==b:f===null||(prefer==='fg'&&now!==null);
   if(fromFG){if(known&&f!==b)conflict=true;Object.assign(set,toFields(key,g||{v:null},{...flat,...set}));wrote[key]=now;if(now!==null)next[key]=now}
   else{write(key,w,g);if(f!==null)next[key]=f}
  }
  const baseNext=packBase(next);
  return {set,lines,base:baseNext,changed:baseNext!==baseText,conflict,wrote};
 }

 function xml(flat,play={}){
  const x=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'');
  const one=([n,t,v])=>t==='link'?'<'+n+' type="windowreference"><class>'+x(v[0])+'</class><recordname>'+x(v[1])+'</recordname></'+n+'>':'<'+n+' type="'+t+'">'+x(v)+'</'+n+'>';
  const s=sheet(flat),n=numbers(s),nested={main:[['bennies','number',play.bennies??n.bennies],['wounds','number',-(play.wounds||0)||0],['fatigue','number',-(play.fatigue||0)||0]]},lists={};let out='';
  for(const [key,w] of Object.entries(wanted(flat))){
   if(key.startsWith('bonus/'))continue;
   for(const f of w.set||[]){const i=f[0].indexOf('.');if(i<0)out+=one(f);else(nested[f[0].slice(0,i)]??=[]).push([f[0].slice(i+1),f[1],f[2]])}
   if(w.list)(lists[w.list]??=[]).push([['forja','string',key],...w.f,...(key==='arcano'?[['powerpoints','number',play.pp??n.pp]]:[])].map(one).join(''));
  }
  for(const [k,v] of Object.entries(nested))out+='<'+k+'>'+v.map(one).join('')+'</'+k+'>';
  const row=(id,label,v)=>v?'<'+id+'>'+[['name','string',label],['bonus','number',v],['enabled','number',1],['readonly','number',1]].map(one).join('')+'</'+id+'>':'';
  out+='<bonuslist>'+Object.entries(n.extra).map(([k,v])=>'<'+k+'>'+row('id-00001','Forja',v)+(k==='toughness'?row('id-00002','[Armor]',n.armor):'')+'</'+k+'>').join('')+'</bonuslist>';
  for(const [k,v] of Object.entries(lists))out+='<'+k+'>'+v.map((r,i)=>{const id='id-'+String(i+1).padStart(5,'0');return '<'+id+'>'+r+'</'+id+'>'}).join('')+'</'+k+'>';
  if(flat.characterId)out+='<mesapirata>'+one(['ficha','string',flat.characterId])+'</mesapirata>';
  return '<?xml version="1.0" encoding="utf-8"?>\n<root version="5.1" dataversion="20260124" release="5.20|CoreRPG:8"><character>'+out+'</character></root>';
 }
 return {wanted,read,plan,xml,numbers:flat=>numbers(sheet(flat))};
}
return {createFG,enc,dec,packBase,readBase,OPEN,SKILLS:NAMES.skills,BOOK};
});
