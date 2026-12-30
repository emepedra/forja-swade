// Painel do mestre: personagens, navio e acoes rapidas de um lado; cenas e NPCs do outro.
const ForjaMestre=(function(){
'use strict';
const R=ForjaRecursos,G=ForjaMestreRegras,F=ForjaFichaFG,P=FORJA_NAVAL_PROVISORIOS,$m=id=>document.getElementById(id);
const FLAGS=R.LIST.filter(r=>r.flag),NOTE_WAIT=700;
const ICONS={bene:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/>',cond:'<path d="M12 3 22 20H2Z"/><path d="M12 10v4M12 17v.01"/>',paz:'<path d="M5 4l14 16M19 4 5 20"/><path d="M4 15l5 5M20 15l-5 5"/>',sono:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',nova:'<path d="M5 21V4M5 5h13l-3 4 3 4H5"/>',volta:'<path d="M9 7 4 12l5 5"/><path d="M4 12h10a5 5 0 0 1 0 10h-2"/>',navio:'<path d="M2 17h20l-3 5H6Z"/><path d="M11 17V2M11 4c5 1 7 5 7 9h-7M11 6c-4 1-6 4-6 7h6"/>'};
const QUICK=[['bene','Dar bene'],['cond','Condição'],['paz','Fim da luta'],['sono','Descanso 1 h'],['nova','Nova sessão'],['volta','Desfazer']];
const ATTR={agility:'Agilidade',smarts:'Astúcia',spirit:'Espírito',strength:'Força',vigor:'Vigor'};
let M,esc,go,store=null,online=false,shown=false,tab='mesa',open='',stops=[],sheets={},scenes=null,combatScene=null,fg=null,refused=false,skip=new Set(),collapsedScenes=new Set(),notes={},timers={},history=[],busy=false,last='',root=null,dlg=null,libDlg=null,tabButton=null,toastTimer,accept=null,numbers=null,crewGrid=null,initSlot=null,initKey='',notice='',clockOffset=0,queueTimer=null;
const icon=n=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+ICONS[n]+'</svg>';
const allowed=()=>!!store&&store.mode==='firebase'&&ForjaAccess.isAdmin();
const data=()=>store.read(),players=()=>data().players,first=n=>String(n||'').trim().split(/\s+/)[0];
const people=()=>Object.entries(players()).sort((a,b)=>a[1].name.localeCompare(b[1].name,'pt-BR')||(a[0]<b[0]?-1:1));
const area=(p='')=>store.db.ref('forjaNaval/master/'+store.id+p),newId=()=>ForjaNavalSync.roomId();
const failText=e=>/permission/i.test(e?.code||e?.message||'')?'A conta atual não tem permissão para esta mudança. Entre novamente como Mestre e tente de novo.':e?.message||String(e);

// Numeros calculados da ficha da conta. Quem ainda nao guardou a ficha na conta aparece sem eles.
function info(uid){
 const f=sheets[uid];if(!f)return null;if(f.done)return f.done;
 numbers??=ForjaFichaFG.createFG({catalog:D,races:RACAS,powers:POWERS,gear:GEAR}).numbers;
 const flat=ForjaSheet.fromTree(f.fields),n=numbers(flat),magic=!!flat['edges/antecedente-arcano']&&n.pp>0;
 return f.done={role:flat.concept||'',bennies:Math.max(0,n.bennies),pace:n.pace,parry:n.parry,tough:n.toughness+(n.armor?' ('+n.armor+')':''),mage:magic?{max:n.pp,hour:flat['edges/recarga-rapida-aprimorada']?20:flat['edges/recarga-rapida']?10:5}:null};
}
const start=uid=>info(uid)?.bennies??3;

// ---- Tela
const pips=(n,m,c='on')=>'<span class="ms-pips">'+Array.from({length:Math.min(m,20)},(_,i)=>'<i class="'+(i<n?c:'')+'"></i>').join('')+'</span>';
const guess='';
function step(name,v,max,kind,id,key,extra=''){const off=!online||busy;return '<div class="ms-passo"><span>'+name+' '+extra+'</span><button data-ms="passo" data-k="'+key+'" data-t="'+kind+'" data-id="'+esc(id)+'" data-d="-1" aria-label="Diminuir '+name+'" '+(v<=0||off?'disabled':'')+'>−</button><output>'+v+(max==null?'':' / '+max)+'</output><button data-ms="passo" data-k="'+key+'" data-t="'+kind+'" data-id="'+esc(id)+'" data-d="1" aria-label="Aumentar '+name+'" '+(max!=null&&v>=max||off?'disabled':'')+'>+</button></div>'}
const safe=u=>window.ForjaNaval?.imageURL?.(u)||(/^(https:\/\/|http:\/\/127\.0\.0\.1:9199\/)/.test(u||'')?u:'');
function playerCard([uid,p]){
 const [tone,word]=G.status(R,p),i=info(uid),on=open===uid,v=id=>R.read(p,id)||0,name=p.name||'Sem nome',others=FLAGS.filter(f=>v(f.id)&&f.name!==word).map(f=>f.name),pen=G.penalty(R,p),b=v('bennies'),initials=name.trim().split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase(),off=!online||busy?'disabled':'';
 const top='<button class="ms-topo" data-ms="abre" data-id="'+esc(uid)+'" aria-expanded="'+on+'"><span class="ms-av" aria-hidden="true">'+(safe(p.portrait)?'<img alt="" src="'+esc(safe(p.portrait))+'">':esc(initials))+'</span><span class="ms-nome"><strong>'+esc(name)+'</strong><small>'+esc(i?.role||'')+'</small></span><span class="ms-selo">'+word+'</span><span role="img" aria-label="Ferimentos: '+p.wounds+' de '+p.maxWounds+'" class="ms-so">'+pips(p.wounds,p.maxWounds)+'</span><span class="ms-rec"><span class="ms-bene">'+icon('bene')+'<b>'+b+'</b> '+(b===1?'bene':'benes')+'</span>'+(v('fatigue')&&!['Fatigado','Exausto'].includes(word)?'<span>Fadiga <b>'+v('fatigue')+'</b></span>':'')+'</span>'+(others.length?'<span class="ms-conds">'+others.join(', ')+'</span>':'')+'</button>';
 const more=!on?'':'<div class="ms-mais"><div class="ms-passos">'+step('Ferimentos',p.wounds,p.maxWounds,'pc',uid,'wounds')+step('Fadiga',v('fatigue'),2,'pc',uid,'fatigue')+step('Benes',b,null,'pc',uid,'bennies')+(R.read(p,'pp')!==null?step('Pontos de Poder',v('pp'),Math.max(i?.mage?.max||0,v('pp')),'pc',uid,'pp'):'')+'</div><div class="ms-chips" role="group" aria-label="Condições de '+esc(name)+'">'+FLAGS.map(f=>'<button data-ms="flag" data-id="'+esc(uid)+'" data-k="'+f.id+'" aria-pressed="'+!!v(f.id)+'" '+off+'>'+f.name+'</button>').join('')+'</div><div class="ms-fatos">'+(pen?'<span>Penalidade nos testes <b>−'+pen+'</b></span>':'')+(i?'<span>Movimentação <b>'+i.pace+'</b></span><span>Aparar <b>'+i.parry+'</b></span><span>Resistência <b>'+i.tough+'</b></span>':'<span>A ficha inteira ainda não está na conta deste jogador.</span>')+'</div><div class="ms-bots"><button data-ms="dano" data-id="'+esc(uid)+'" '+off+'>Aplicar dano</button>'+'</div></div>';
 const actions=i?'<div class="ms-bots"><button data-ms="ficha" data-id="'+esc(uid)+'">Abrir ficha</button><button class="forja-apagar" data-ms="apagar" data-id="'+esc(uid)+'">Apagar ficha</button></div>':'<div class="ms-bots"><button class="forja-apagar" data-ms="removercard" data-id="'+esc(uid)+'" '+off+'>Remover da mesa</button></div>';
 return '<article class="ms-card ms-pc '+tone+(on?' aberto':'')+'">'+top+actions+more+'</article>';
}
function shipCard(){
 const {ship:s,players:all}=data(),d=G.ship(M,P,s,all),on=open==='navio',title='<span class="ms-nome">'+icon('navio')+'<span><strong>'+esc(s.name||'Navio sem nome')+'</strong><small>'+esc(d?d.type.name:'Modelo não escolhido')+'</small></span></span>';
 if(!d)return '<article class="ms-card ms-navio"><button class="ms-topo" data-ms="navios">'+title+'<span class="ms-med">Escolha o modelo na aba Navios.</span></button></article>';
 const med=(n,v,bar,tag='')=>'<span class="ms-med"><span>'+n+' <b>'+v+'</b> '+tag+'</span>'+bar+'</span>',off=!online||busy?'disabled':'';
 const top='<button class="ms-topo" data-ms="abre" data-id="navio" aria-expanded="'+on+'">'+title+'<span class="ms-meds">'+med('Ferimentos',s.wounds+'/'+d.woundsMax,pips(s.wounds,d.woundsMax))+med('Pontos de Tripulação',s.cp+'/'+d.cp,d.cp?pips(s.cp,d.cp,'bom'):'',d.guess.cp?guess:'')+med('Moral',s.morale+'/3',pips(s.morale,3,'bom'))+med('Tripulação',d.crew,'<span>'+d.crewText+'</span>')+'</span></button>';
 const warn=[s.cp>d.cp&&'Há mais Pontos de Tripulação do que a situação permite. Ajuste se for o caso.',s.morale===0&&'Moral em zero: motim.',d.crew<d.idealMin&&'Com menos de '+d.idealMin+' a bordo, os Pontos de Tripulação caem pela metade.'].filter(Boolean).map(t=>'<p class="ms-conds">'+t+'</p>').join('');
 const crew=Object.values(s.npcs||{}).filter(n=>n.specialty),mods=Object.entries(s.upgrades||{}).filter(([id,q])=>q>0&&M.upgradeMap[id]),list=(a,none)=>'<ul>'+(a.length?a.map(x=>'<li>'+x+'</li>').join(''):'<li>'+none+'</li>')+'</ul>',fact=(n,v,tag)=>'<span>'+n+' <b>'+v+'</b> '+(tag?guess:'')+'</span>';
 const more=!on?'':'<div class="ms-mais"><div class="ms-passos">'+step('Ferimentos',s.wounds,d.woundsMax,'navio','navio','wounds')+step('Pontos de Tripulação',s.cp,d.cp,'navio','navio','cp',d.guess.cp?guess:'')+step('Moral',s.morale,3,'navio','navio','morale')+step('Tripulantes comuns',s.commonCrew,null,'navio','navio','commonCrew')+'</div>'+warn+'<div class="ms-fatos">'+fact('Resistência',d.toughness+' ('+d.armor+')')+fact('Movimentação',d.move)+fact('Cadência',d.rate)+fact('Lotação',d.maxCrew,d.guess.crew)+fact('Valor base','$'+d.base.toLocaleString('pt-BR'),d.guess.base)+fact('Espaços de Melhoria',d.emUsed+'/'+(d.em??'?'),d.guess.em)+'</div><div class="ms-duas"><div><h3>Especialistas</h3>'+list(crew.map(n=>esc(M.npcMap[n.specialty]?.name||'Especialista')+(n.name?' <small>'+esc(n.name)+'</small>':'')),'Nenhum a bordo.')+'</div><div><h3>Melhorias</h3>'+list(mods.map(([id,q])=>esc(M.upgradeMap[id].name)+(q>1?' × '+q:'')),'Nenhuma instalada.')+'</div></div><div class="ms-bots"><button data-ms="viagem" '+(s.morale?off:'disabled')+'>Fim de viagem</button><button data-ms="cpcheio" '+(s.cp>=d.cp?'disabled':off)+'>Tripulação descansou</button><button data-ms="navios">Abrir ficha do navio</button></div></div>';
 return '<article class="ms-card ms-navio'+(on?' aberto':'')+'">'+top+more+'</article>';
}
const sorted=o=>Object.entries(o||{}).sort((a,b)=>a[1].at-b[1].at||(a[0]<b[0]?-1:1));
const waiting=([id,n])=>!n.go&&!n.made&&!skip.has(id),amount=list=>list.reduce((a,[,n])=>a+n.count,0);
const delayed=n=>!!n.go&&!n.made&&online&&fg==='on'&&Date.now()+clockOffset-Number(n.go)>=30000;
function npcState(n){if(n.made)return {word:'No FG',detail:'Importação confirmada.',tone:'',retry:false};if(!n.go)return {word:'Pronto para enviar',detail:'',tone:'',retry:false};if(!online)return {word:'Na fila',detail:'Sem conexão com a mesa. O envio fica guardado.',tone:'fila',retry:false};if(fg==='denied')return {word:'Conexão não verificada',detail:'Entre novamente como Mestre e confira a conexão da ponte.',tone:'ms-queue-alert',retry:false};if(fg===null)return {word:'Verificando ponte',detail:'Aguarde a confirmação de conexão.',tone:'fila',retry:false};if(fg!=='on')return {word:'Aguardando ponte',detail:'Abra o painel local da ponte nesta sala e use /ponte on no Fantasy Grounds.',tone:'fila',retry:false};if(delayed(n))return {word:'Sem confirmação do FG',detail:'Confira o encontro no Fantasy Grounds. Se não foi importado, tente novamente.',tone:'ms-queue-alert',retry:true};return {word:'Na fila',detail:'Aguardando confirmação do Fantasy Grounds.',tone:'fila',retry:false}}
function tickQueue(){clearInterval(queueTimer);queueTimer=null;if(shown&&allowed()&&online&&tab==='prep'&&Object.values(scenes||{}).some(c=>Object.values(c.npcs||{}).some(n=>n.go&&!n.made)))queueTimer=setInterval(draw,2000)}
function sceneCard([id,c]){
 const npcs=sorted(c.npcs),n=amount(npcs.filter(waiting)),off=online&&!busy?'':'disabled',col=collapsedScenes.has(id);
 const rows=npcs.map(([nid,x])=>{const st=npcState(x),sent=!!(x.made||x.go);return '<div class="ms-npc"><label><input type="checkbox" id="ms-ck-'+nid+'" data-ck="'+nid+'" '+(skip.has(nid)&&!sent?'':'checked')+' '+(sent?'disabled':'')+'><span><strong>'+(x.count>1?x.count+' × ':'')+esc(x.name)+'</strong><small>'+(x.wild?'Carta Selvagem':'Extra')+'. '+esc(G.describe(x,F.SKILLS))+'</small></span></label><div class="ms-npc-state"><span class="ms-tag '+st.tone+'">'+st.word+'</span>'+(st.detail?'<small class="ms-npc-detail">'+st.detail+'</small>':'')+'</div><div class="ms-npc-actions">'+(st.retry?'<button data-ms="retry" data-id="'+id+'" data-n="'+nid+'" '+off+'>Tentar novamente</button>':'')+'<button data-ms="npc" data-id="'+id+'" data-n="'+nid+'" aria-label="'+(sent?'Ver ':'Editar ')+esc(x.name)+'" '+off+'>'+(sent?'Ver':'Editar')+'</button></div></div>'}).join('');
 const bodyHtml=col?'':'<label class="ms-campo">Anotações<textarea id="ms-nota-'+id+'" data-nota="'+id+'" maxlength="5000">'+esc(notes[id]??c.notes??'')+'</textarea></label><div>'+(rows||'<p class="ms-sub">Nenhum NPC nesta cena.</p>')+'</div><button class="ms-main" data-ms="enviar" data-id="'+id+'" '+(n&&online&&!busy?'':'disabled')+'>'+(n?'Enviar '+n+' ao Fantasy Grounds':'Nada para enviar')+'</button>';
 return '<article class="ms-card ms-cena'+(col?' recolhida':'')+'"><div class="ms-cab"><h2>'+esc(c.name)+'</h2><button type="button" class="ms-cena-toggle" data-ms="togglescena" data-id="'+id+'" aria-expanded="'+(!col)+'">'+(col?'Expandir ('+npcs.length+')':'Recolher')+'</button>'+(col?'':'<button data-ms="npc" data-id="'+id+'" '+off+'>Novo NPC</button><button data-ms="cena" data-id="'+id+'" '+off+'>Editar cena</button>')+'</div>'+bodyHtml+'</article>';
}
// O que os jogadores ja podem escolher na criacao. Quem le e aplica e a tela de criacao.
const releases=[
 ['movimento','movement','Movimento pelo celular',''],
 ['libera','arcane','Liberar fontes arcanas / magia',''],
 ['racas','races','Liberar outras raças','Por padrão, a criação começa como humano'],
 ['equipamentos','offEraEquipment','Liberar equipamentos fora de época','Referência histórica de 1710']
];
function partyLevelCard(){
 const raw=data().unlocks?.partyLevel;
 const lvl=Number.isInteger(raw)&&raw>=0&&raw<=20?raw:(data().unlocks?.levelUp===true?1:0);
 const dis=online&&!busy?'':'disabled';
 return '<article class="ms-card ms-libera ms-party-level"><div class="ms-party-title"><span class="ms-lvl-spark" aria-hidden="true">✦</span><strong>Nível da Party</strong></div><div class="ms-party-ctrl" role="group" aria-label="Nível da Party"><button type="button" data-ms="partyLevel" data-d="-1" aria-label="Diminuir nível da party" '+(lvl<=0?'disabled':dis)+'>−</button><strong class="ms-party-num" aria-live="polite">'+lvl+'</strong><button type="button" data-ms="partyLevel" data-d="1" aria-label="Aumentar nível da party" '+(lvl>=20?'disabled':dis)+'>+</button></div></article>';
}
function unlockCard(){
 const dis=online&&!busy?'':'disabled';
 return '<section class="ms-unlocks" aria-label="Liberações da Mesa">'+partyLevelCard()+releases.map(([action,key,title,desc])=>{
  const on=data().unlocks?.[key]===true;
  if(key==='movement'){
   return '<article class="ms-card ms-libera ms-mov-row"><div><strong>'+title+'</strong></div><div class="ms-seg" role="group" aria-label="'+title+'"><button type="button" data-ms="movimento" data-mode="turno" aria-pressed="'+(!on)+'" '+dis+'>Modo Turno</button><button type="button" data-ms="movimento" data-mode="livre" aria-pressed="'+on+'" '+dis+'>Modo Livre</button></div></article>';
  }
  return '<article class="ms-card ms-libera"><div><strong>'+title+'</strong>'+(desc?'<small>'+desc+'</small>':'')+'</div><button type="button" role="switch" aria-label="'+title+'" aria-checked="'+on+'" data-ms="'+action+'" '+dis+'>'+(on?'Sim':'Não')+'</button></article>';
 }).join('')+'</section>';
}
function renderLiberacoesDialog(){
 if(!libDlg||!libDlg.open)return;
 libDlg.innerHTML='<div class="dialog-top"><h2 id="mestreLiberacoesTitulo">Liberações da Mesa</h2><button type="button" data-ms="fechalib" aria-label="Fechar">×</button></div>'+unlockCard()+'<div class="ms-bots"><button type="button" class="ms-main" data-ms="fechalib">Fechar</button></div>';
}
function body(){
 const nav='<header class="ms-cabeca"><h1>Painel do mestre</h1><button type="button" data-ms="liberacoes">Liberações da Mesa</button><button type="button" data-ms="permissoes">Permissões</button><div class="ms-abas" role="tablist" aria-label="Área do painel">'+[['mesa','Mesa'],['prep','Preparar']].map(([k,t])=>'<button role="tab" data-ms="aba" data-v="'+k+'" aria-selected="'+(tab===k)+'">'+t+'</button>').join('')+'</div></header>';
 const bridge='<section class="ms-bridge"><h2>Ponte Fantasy Grounds</h2><span class="ms-fg'+(online&&fg==='on'?' on':'')+'" role="status">'+(!online?'Sem conexão com a mesa':fg==='on'?'Ponte Fantasy Grounds conectada':fg==='denied'?'Não foi possível verificar a ponte':fg===null?'Verificando ponte…':'Ponte não conectada nesta sala')+'</span>'+ '<details class="ms-sub ms-fg-ajuda" id="ms-fg-ajuda"><summary id="ms-fg-summary">Conectar Fantasy Grounds · versão 0.9.4</summary><ol class="ms-fg-steps"><li>Baixe e extraia o pacote ZIP no PC Windows do mestre.</li><li>Abra <b>Abrir-Ponte-Mesa-Pirata.cmd</b> e entre como Mestre na mesma sala deste site.</li><li>No Fantasy Grounds, digite <b>/ponte on</b> e confirme a campanha aberta.</li><li>Se solicitado, digite o código temporário exibido no chat do mestre.</li></ol><div class="ms-fg-downloads"><a id="ms-fg-zip" href="/downloads/mesa-pirata-ponte-0.9.4.zip" download>Baixar pacote completo (ZIP)</a><a id="ms-fg-ext" href="/downloads/mesa-pirata-ponte-0.9.4.ext" download>Baixar só extensão (.ext)</a><a id="ms-fg-guia" href="/downloads/guia-ponte-0.9.4.txt" download>Baixar guia de instalação</a><a id="ms-fg-hash" href="/downloads/manifesto-ponte-0.9.4.json" download>Conferir versão e SHA-256</a></div></details>'+'</section>';
 const feedback=notice?'<div class="ms-feedback" role="alert"><p>'+esc(notice)+'</p><button data-ms="clearnotice">Dispensar</button></div>':'';
 if(tab==='mesa'){const list=people(),off=!online||busy||!list.length;
  return nav+'<aside class="ms-settings">'+bridge+'</aside><section class="ms-roster"><h2>Tripulação &amp; Fichas</h2>'+feedback+'<div class="ms-init-slot" hidden></div><div class="ms-acoes">'+QUICK.map(([k,t])=>'<button data-ms="'+(k==='volta'?'desfazer':'rapida')+'" data-v="'+k+'" '+((k==='volta'?!history.length||!online||busy:off)?'disabled':'')+'>'+icon(k)+'<span>'+t+'</span></button>').join('')+'</div>'+shipCard()+'<section class="ms-mesa" aria-label="Personagens">'+(list.map(playerCard).join('')||'<p class="ms-sub">Nenhum personagem na mesa ainda. Eles aparecem aqui quando o jogador guarda a ficha na conta.</p>')+'</section><section class="ms-removed"><h2>Removidos da Mesa</h2><div class="ms-profiles"></div><p role="status"></p></section></section>'}
 if(refused)return nav+feedback+'<p class="ms-sub">A área privada do mestre ainda não está liberada no Firebase. Falta publicar as regras novas.</p>';
 return nav+feedback+'<p class="ms-sub ms-nota">Só o mestre vê esta parte. Dá para preparar pelo celular; o que você enviar fica na fila até o Fantasy Grounds abrir no PC.</p><div class="ms-prep">'+sorted(scenes).map(sceneCard).join('')+'</div><p><button data-ms="cena" '+(online&&scenes!==null?'':'disabled')+'>Nova cena</button></p>';
}
// So troca a tela quando algo mudou, e devolve o foco e o cursor ao mesmo lugar.
function drawInitiative(previous){
 const slot=root?.querySelector('.ms-init-slot');if(!slot)return;
 const all=players(),linked=Object.fromEntries(Object.values(combatScene?.list||{}).filter(c=>ForjaIniciativa.visible(c)&&c.uid&&Object.hasOwn(all,c.uid)).map(c=>[c.uid,all[c.uid]])),key=JSON.stringify([online,combatScene,linked]);if(initSlot===slot&&initKey===key)return;initSlot=slot;initKey=key;
 const node=online&&combatScene?ForjaIniciativa.render(document,combatScene,{players:linked,portrait:safe,resources:R,previous:previous||ForjaIniciativa.snapshot(slot.querySelector('.mp-initiative'))}):null;
 slot.hidden=!node;slot.replaceChildren(...(node?[node]:[]))
}
let stopProfiles=null;
function clearProfiles(){stopProfiles?.();stopProfiles=null}
function draw(){
 if(!shown||!allowed())return;
 renderLiberacoesDialog();
 const html=body();if(html===last){drawInitiative();return}last=html;
 const f=document.activeElement,mine=f&&root.contains(f),key=mine&&f.dataset.ms?JSON.stringify(f.dataset):'',id=mine?f.id:'',sel=id&&f.tagName==='TEXTAREA'?[f.selectionStart,f.selectionEnd,f.scrollTop]:null,top=root.scrollTop;
 const scroll=root.querySelector('.ms-roster')?.scrollTop||0,removed=root.querySelector('.ms-removed'),expanded=root.querySelector('.ms-fg-ajuda')?.open;
 const initiative=ForjaIniciativa.snapshot(root.querySelector('.mp-initiative'));root.innerHTML='<div class="ms-wrap">'+html+'</div>';const roster=root.querySelector('.ms-roster');
 if(roster){
  const section=roster.querySelector('.ms-removed');
  if(removed&&stopProfiles)section.replaceWith(removed);
  else stopProfiles=ForjaAccess.observeProfiles?.(section.querySelector('.ms-profiles'),section.querySelector('p'),()=>section.isConnected&&shown);
  root.querySelector('.ms-fg-ajuda').open=!!expanded;
 }else clearProfiles();
 drawInitiative(initiative);if(roster)roster.scrollTop=scroll;crewGrid?.render(open);root.scrollTop=top;crewGrid?.animate();
 const next=id?$m(id):key?[...root.querySelectorAll('[data-ms]')].find(b=>JSON.stringify(b.dataset)===key):null;if(next){next.focus({preventScroll:true});if(sel){next.setSelectionRange(sel[0],sel[1]);next.scrollTop=sel[2]}}
}
function toast(text,can){const a=$m('mestreAviso');a.firstElementChild.textContent=text;a.lastElementChild.hidden=!can;a.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>a.hidden=true,can?7000:5000)}

// ---- Mudancas. Uma por vez, cada uma com o seu desfazer.
async function run(text,job,{successWithoutUndo=false}={}){
 if(busy)return;if(!online){notice='Sem conexão com a mesa. Confira a rede e tente novamente.';draw();return;}busy=true;draw();
 const undo=[],keep=f=>f&&undo.push(f);let fail='';
 try{fail=await job(keep)||''}catch(e){fail=failText(e)}
 busy=false;if(undo.length){history.push({text,undo});if(history.length>40)history.shift()}
 if(fail)notice='Não foi possível completar: '+fail;else notice='';draw();toast(fail||(undo.length||successWithoutUndo?text:'Nada mudou.'),!!undo.length);
}
async function back(){
 const h=history.pop();if(!h||busy)return;busy=true;draw();const left=[];let fail='';
 for(const f of h.undo)try{await f()}catch(e){left.push(f);fail=failText(e)}
 if(left.length)history.push({...h,undo:left});busy=false;draw();toast(fail||'Desfeito: '+h.text,false);
}
// what recebe o jogador e devolve a mudanca. Se um falhar, os outros continuam valendo.
const table=(text,uids,what)=>run(text,async keep=>{
 const s=store,done=await Promise.allSettled(uids.map(async uid=>{const {before,after}=await s.tradeResources(what(uid),uid),u=G.undo(R,before,after);if(u)keep(()=>s.tradeResources(u,uid))})),bad=done.filter(x=>x.status==='rejected');
 return bad.length?(bad.length<uids.length?'Uma parte não foi gravada. ':'')+failText(bad[0].reason):'';
});
const sail=(text,fn)=>run(text,async keep=>{
 const s=store;let diff={};const ok=await s.change((ship,all)=>{const old={...ship};if(fn(ship,all)===false)return false;diff=Object.fromEntries(['wounds','cp','morale','commonCrew'].filter(k=>ship[k]!==old[k]).map(k=>[k,old[k]-ship[k]]))});
 if(ok&&Object.keys(diff).length)keep(()=>s.change(ship=>{for(const [k,v] of Object.entries(diff))ship[k]=Math.max(0,ship[k]+v)}));
});
const save=(text,job)=>run(text,async keep=>{keep(await job())});

// ---- Janelas
const who=(marked=true)=>'<div class="ms-opc" role="group" aria-label="Quem recebe">'+people().map(([uid,p])=>'<label><input type="checkbox" name="q" value="'+esc(uid)+'" '+(marked?'checked':'')+'><span>'+esc(p.name||'Sem nome')+'</span></label>').join('')+'</div>';
const radios=(name,list)=>'<div class="ms-opc">'+list.map(([v,t],i)=>'<label><input type="radio" name="'+name+'" value="'+v+'" '+(i?'':'checked')+'><span>'+t+'</span></label>').join('')+'</div>';
// check devolve um texto quando falta algo, e a janela fica aberta.
function ask(title,inner,ok,done,{check,extra=''}={}){
 accept={done,check};dlg.innerHTML='<form method="dialog"><h2 id="mestreJanelaTitulo">'+title+'</h2>'+inner+'<p class="ms-conds" role="alert"></p><div class="ms-bots"><button type="button" data-ms="fecha">'+(ok?'Cancelar':'Fechar')+'</button>'+extra+(ok?'<button class="ms-main" value="ok">'+ok+'</button>':'')+'</div></form>';dlg.showModal();
}
const chosen=fd=>fd.getAll('q').filter(uid=>players()[uid]),names=uids=>uids.map(u=>first(players()[u].name)).join(', ');
const QUICKLY={
 bene:()=>ask('Dar bene','<p>O bene deixa repetir uma rolagem ou tentar evitar um ferimento. Dê um por boa interpretação ou boa ideia, e um para todos quando um jogador tirar o Curinga na iniciativa.</p>'+who(),'Dar 1 bene',fd=>{const a=chosen(fd);table('Bene para '+names(a)+'.',a,()=>({add:{bennies:1}}))}),
 cond:()=>ask('Aplicar condição',radios('c',[['shaken','<b>Abalado</b><br><small>Só faz ações livres até se recuperar.</small>'],['distracted','<b>Distraído</b><br><small>−2 nos próprios testes.</small>'],['vulnerable','<b>Vulnerável</b><br><small>Quem ataca ganha +2.</small>'],['stunned','<b>Atordoado</b><br><small>Não age nem se move.</small>']])+who(false),'Aplicar',fd=>{const a=chosen(fd),c=fd.get('c');table(R.byId[c].name+': '+names(a)+'.',a,()=>({set:{[c]:1}}))}),
 paz:()=>ask('Fim da luta','<p>Tira Abalado, Distraído, Vulnerável, Atordoado, Enredado e Preso. Ferimentos, fadiga e benes ficam como estão.</p>'+who(),'Limpar condições',fd=>table('Condições limpas.',chosen(fd),()=>G.calm())),
 sono:()=>ask('Descanso de 1 hora','<p>Cada um recupera um nível de fadiga, e quem tem Pontos de Poder recupera 5, ou mais com Recarga Rápida. Ferimentos não saram com descanso curto. Desmarque quem ainda sofre a causa da fadiga, como fome ou frio.</p>'+who(),'Descansar',fd=>table('Uma hora de descanso.',chosen(fd),uid=>G.rest(R,info(uid)?.mage))),
 nova:()=>ask('Nova sessão','<p>Os benes voltam ao valor inicial: 3 para cada um, mais os de vantagens como Sorte. O que sobrou da sessão passada se perde. Ferimentos e fadiga continuam.</p>'+who(),'Começar sessão',fd=>table('Benes de volta ao valor inicial.',chosen(fd),uid=>({set:{bennies:start(uid)}})))
};
const field=(label,input)=>'<label class="ms-campo">'+label+input+'</label>';
function sceneForm(id){
 const c=id?scenes[id]:null;
 ask(c?'Editar cena':'Nova cena',field('Nome','<input type="text" name="nome" required maxlength="80" value="'+esc(c?.name||'')+'">')+(c?'<p class="ms-sub">Excluir tira a cena e os NPCs só daqui. O que já foi para o Fantasy Grounds continua lá.</p>':''),c?'Salvar':'Criar cena',fd=>{
  const name=fd.get('nome').trim(),key=id||newId();
  save(c?'Cena salva.':'Cena criada.',async()=>{if(!c){await area('/scenes/'+key).set({name,notes:'',at:store.stamp});return ()=>area('/scenes/'+key).remove()}if(name===c.name)return;await area('/scenes/'+key+'/name').set(name);return ()=>area('/scenes/'+key+'/name').set(c.name)});
 },{check:fd=>fd.get('nome').trim()?'':'Dê um nome à cena.',extra:c?'<button type="button" data-ms="apagacena" data-id="'+id+'">Excluir cena</button>':''});
}
let npcSkillsDraft=[];
function renderNpcSkillsUI(sent){
 const hid=dlg?.querySelector('#msNpcSkillsHidden'),box=dlg?.querySelector('#msNpcSkillChips');
 if(!hid||!box)return;
 hid.value=npcSkillsDraft.map(s=>s.name+' d'+s.die+(s.mod?'+'+s.mod:'')).join(', ');
 box.innerHTML=npcSkillsDraft.length?npcSkillsDraft.map((s,idx)=>'<span class="ms-skill-chip"><b>'+esc(s.name)+'</b> d'+s.die+(s.mod?'+'+s.mod:'')+(sent?'':'<button type="button" data-ms="remskill" data-idx="'+idx+'" aria-label="Remover '+esc(s.name)+'">×</button>')+'</span>').join(''):'<span class="ms-sub">Nenhuma perícia adicionada.</span>';
}
function npcForm(sid,nid){
 const c=scenes[sid],n=nid?c?.npcs?.[nid]:null,sent=!!(n?.go||n?.made),off=sent?' disabled':'',sel=(v,t,on)=>'<option value="'+v+'" '+(on?'selected':'')+'>'+t+'</option>';if(!c)return;
 const initialStr=n?n.skills||'':'Lutar d6, Perceber d6';
 npcSkillsDraft=G.skills(initialStr,F.SKILLS).list.map(s=>({name:s.name,die:s.die,mod:s.mod||0}));
 const skillNames=Object.keys(F.SKILLS).sort((a,b)=>a.localeCompare(b,'pt-BR'));
 const skillPicker='<div class="ms-campo"><span>Perícias</span><input type="hidden" name="p" id="msNpcSkillsHidden" value="'+esc(initialStr)+'"><div class="ms-skill-chips" id="msNpcSkillChips"></div>'+(sent?'':'<div class="ms-skill-add"><select id="msNpcSkillName" aria-label="Escolher perícia">'+skillNames.map(k=>sel(k,k,k==='Atirar')).join('')+'</select><select id="msNpcSkillDie" aria-label="Dado da perícia">'+[4,6,8,10,12].map(d=>sel(d,'d'+d,d===6)).join('')+'</select><button type="button" data-ms="addskill">+ Adicionar</button></div>')+'</div>';
 ask(n?esc(n.name):'Novo NPC',(sent?'<p>'+(n.made?'Este NPC já está no Fantasy Grounds. Depois de importado, edite lá.':'Este NPC está na fila. Tire da fila para editar.')+'</p>':'')+field('Nome','<input type="text" name="nome" required maxlength="80" value="'+esc(n?.name||'')+'"'+off+'>')+'<div class="ms-dois">'+field('Tipo','<select name="cs"'+off+'>'+sel('','Extra (cai com 1 ferimento)',!n?.wild)+sel('1','Carta Selvagem',n?.wild)+'</select>')+field('Quantidade','<input type="number" name="q" min="1" max="30" value="'+(n?.count||1)+'" required'+off+'>')+'</div><div class="ms-cinco">'+G.ATTRS.map(a=>field(ATTR[a],'<select name="'+a+'"'+off+'>'+[4,6,8,10,12].map(d=>sel(d,'d'+d,(n?.attrs?.[a]||6)===d)).join('')+'</select>')).join('')+'</div>'+skillPicker,sent?'':'Salvar NPC',fd=>{
  const next={name:fd.get('nome').trim(),wild:!!fd.get('cs'),count:Math.min(30,Math.max(1,Math.round(Number(fd.get('q')))||1)),attrs:Object.fromEntries(G.ATTRS.map(a=>[a,Number(fd.get(a))])),skills:fd.get('p').trim(),at:n?.at||store.stamp},key=nid||newId();
  save('NPC salvo.',async()=>{const ref=area('/scenes/'+sid+'/npcs/'+key);await ref.set(next);return ()=>n?ref.set(n):ref.remove()});
 },{check:fd=>{if(!fd.get('nome').trim())return 'Dê um nome ao NPC.';const {bad}=G.skills(fd.get('p'),F.SKILLS);return bad.length?'Falta o dado em "'+esc(bad[0])+'". Escreva como Lutar d6.':''},extra:!n?'':n.go&&!n.made?'<button type="button" data-ms="tirafila" data-id="'+sid+'" data-n="'+nid+'">Tirar da fila</button>':'<button type="button" data-ms="apaganpc" data-id="'+sid+'" data-n="'+nid+'">'+(n.made?'Tirar daqui':'Excluir')+'</button>'});
 renderNpcSkillsUI(sent);
}
function sendNote(id){clearTimeout(timers[id]);const text=notes[id];if(text===undefined||!online||!scenes?.[id])return;area('/scenes/'+id+'/notes').set(text).then(()=>{if(notes[id]===text)delete notes[id]},e=>toast('Não guardei a anotação. '+failText(e),false))}

const ACT={
 aba(b){tab=b.v;draw();tickQueue()},clearnotice(){notice='';draw()},abre(b){const next=open===b.id?'':b.id;crewGrid?.capture(next);open=next;draw()},rapida(b){QUICKLY[b.v]()},fecha(){dlg.close()},fechalib(){libDlg?.close()},desfazer:back,
 liberacoes(){if(!libDlg)return;if(!libDlg.open)libDlg.showModal();renderLiberacoesDialog()},
 togglescena(b){collapsedScenes.has(b.id)?collapsedScenes.delete(b.id):collapsedScenes.add(b.id);draw()},
 addskill(){const nEl=dlg?.querySelector('#msNpcSkillName'),dEl=dlg?.querySelector('#msNpcSkillDie');if(!nEl||!dEl)return;const name=nEl.value,die=Number(dEl.value)||6,idx=npcSkillsDraft.findIndex(s=>s.name===name);if(idx>=0)npcSkillsDraft[idx]={name,die,mod:0};else npcSkillsDraft.push({name,die,mod:0});renderNpcSkillsUI(false)},
 remskill(b){const idx=Number(b.idx);if(Number.isInteger(idx)&&idx>=0&&idx<npcSkillsDraft.length){npcSkillsDraft.splice(idx,1);renderNpcSkillsUI(false)}},
 removercard(b){const p=players()[b.id];if(!p)return;ask('Remover cartão da mesa','<p>Remover <b>'+esc(p.name||'Sem nome')+'</b> da lista da mesa? Esse cartão ainda não tem ficha completa vinculada nesta conta.</p>','Remover',()=>{const old=p,ref=store.db.ref('forjaNaval/rooms/'+store.id+'/players/'+b.id);save('Cartão removido: '+(old.name||'Sem nome')+'.',async()=>{await ref.remove();return ()=>ref.set(old)})})},
 apagar(b){ForjaFicha.eraseFromPanel(b.id,root.querySelector('.ms-removed p'))},
 fichas(){$m('fichasDaMesa')?.click()},
 permissoes(){$m('pirateAccessButton')?.click()},
 navios(){go('navios')},ficha(b){const origin=store,id=b.id;ForjaFicha.openView(id,{label:'Voltar ao painel do mestre',returnTo:()=>{if(store!==origin||!allowed())return;tab='mesa';open=Object.hasOwn(players(),id)?id:'';go('mestre');requestAnimationFrame(()=>{const card=[...root.querySelectorAll('.ms-topo[data-id]')].find(x=>x.dataset.id===id);card?.focus({preventScroll:true});card?.scrollIntoView({block:'nearest'})})}});go('personagens')},
 passo(b){const d=Number(b.d);
  if(b.t==='navio')return sail({wounds:'Ferimentos do navio',cp:'Pontos de Tripulação',morale:'Moral',commonCrew:'Tripulantes comuns'}[b.k]+(d>0?' +1.':' −1.'),(s,all)=>{const x=G.ship(M,P,s,all),top={wounds:x?.woundsMax,cp:x?.cp,morale:3,commonCrew:10000}[b.k],v=s[b.k]+d;if(!x||v<0||d>0&&v>top)return false;s[b.k]=v});
  table(R.byId[b.k].name+' de '+players()[b.id].name+(d>0?' +1.':' −1.'),[b.id],()=>({add:{[b.k]:d}}))},
 flag(b){const on=R.read(players()[b.id],b.k);table(players()[b.id].name+': '+(on?'sem ':'')+R.byId[b.k].name+'.',[b.id],()=>({set:{[b.k]:on?0:1}}))},
 dano(b){const p=players()[b.id],t=info(b.id)?.tough;ask('Dano em '+esc(p.name),'<p>Quanto o dano passou da Resistência'+(t?' ('+esc(t)+')':'')+'?</p>'+radios('n',[[0,'0 a 3: '+(R.read(p,'shaken')?'1 ferimento, porque já está Abalado':'fica Abalado')],[1,'4 a 7: 1 ferimento e Abalado'],[2,'8 a 11: 2 ferimentos e Abalado'],[3,'12 a 15: 3 ferimentos e Abalado']])+'<p class="ms-sub">Pelo ataque no Fantasy Grounds isso já acontece sozinho. Use aqui para queda, fogo e outros perigos.</p>','Aplicar dano',fd=>table('Dano aplicado em '+p.name+'.',[b.id],()=>G.damage(R,Number(fd.get('n')))))},
 viagem(){ask('Fim de viagem','<p>A moral da tripulação cai 1. Em zero, há motim.</p>','Baixar moral',()=>sail('Fim de viagem: moral −1.',s=>{if(!s.morale)return false;s.morale--}))},
 cpcheio(){sail('Pontos de Tripulação recuperados.',(s,all)=>{const x=G.ship(M,P,s,all);if(!x||s.cp>=x.cp)return false;s.cp=x.cp})},
 partyLevel(b){
  const raw=data().unlocks?.partyLevel;
  const cur=Number.isInteger(raw)&&raw>=0&&raw<=20?raw:(data().unlocks?.levelUp===true?1:0);
  const next=Math.max(0,Math.min(20,cur+Number(b.d||0)));
  if(next===cur)return;
  const base=store.db.ref('forjaNaval/rooms/'+store.id+'/unlocks');
  const prevRaw=data().unlocks?.partyLevel??null,prevLegacy=data().unlocks?.levelUp??null;
  save('Nível da party · '+next+(next===1?' avanço':' avanços'),async()=>{
   await base.update({partyLevel:next,levelUp:null});
   return ()=>base.update({partyLevel:prevRaw,levelUp:prevLegacy});
  });
 },
 ...Object.fromEntries(releases.map(([action,key,title])=>[action,(b)=>{
  const on=data().unlocks?.[key]===true;
  if(key==='movement'){
   const wantLivre=b?.mode?b.mode==='livre':!on;
   if(wantLivre===on)return;
   const ref=store.db.ref('forjaNaval/rooms/'+store.id+'/unlocks/'+key);
   return save('Movimento pelo celular · '+(wantLivre?'Modo Livre':'Modo Turno'),async()=>{
    await ref.set(wantLivre?true:null);
    return ()=>ref.set(wantLivre?null:true);
   });
  }
  const ref=store.db.ref('forjaNaval/rooms/'+store.id+'/unlocks/'+key);
  const go=()=>save(title+' · '+(on?'Não':'Sim'),async()=>{
   await ref.set(on?null:true);
   return ()=>ref.set(on?true:null);
  });
  if(key==='arcane'&&!on)return ask('Liberar magia e poderes','<p>Todos os jogadores passam a ver e escolher essas opções na criação.</p>','Liberar',go);
  go();
 }])),
 cena(b){sceneForm(b.id)},npc(b){npcForm(b.id,b.n)},
 retry(b){const n=scenes?.[b.id]?.npcs?.[b.n];if(!n||!delayed(n))return;const origin=store,attempt=n.go;ask('Tentar novamente','<p>Confira o encontro no Fantasy Grounds antes de repetir. O NPC será reenviado com sua chave original. Assim o Fantasy Grounds reconhece uma importação já concluída nesta campanha.</p>','Reenviar NPC',()=>run('Novo envio solicitado. Aguarde a confirmação.',async()=>{if(store!==origin||fg!=='on')return 'A ponte mudou ou está desconectada. Confira a conexão.';const ref=area('/scenes/'+b.id+'/npcs/'+b.n),result=await ref.transaction(current=>current?.go===attempt&&!current.made?{...current,go:store.stamp}:undefined,undefined,false);if(!result.committed)return 'A fila mudou. Confira o estado atual antes de tentar novamente.';return ''},{successWithoutUndo:true}))},
 apagacena(b){dlg.close();const old=scenes[b.id];clearTimeout(timers[b.id]);delete notes[b.id];save('Cena excluída: '+old.name+'.',async()=>{const ref=area('/scenes/'+b.id);await ref.remove();return ()=>ref.set(old)})},
 apaganpc(b){dlg.close();const old=scenes[b.id].npcs[b.n];save('NPC tirado: '+old.name+'.',async()=>{const ref=area('/scenes/'+b.id+'/npcs/'+b.n);await ref.remove();return ()=>ref.set(old)})},
 tirafila(b){dlg.close();save('Fora da fila.',async()=>{const ref=area('/scenes/'+b.id+'/npcs/'+b.n+'/go'),old=scenes[b.id].npcs[b.n].go;await ref.remove();return ()=>ref.set(old)})},
 enviar(b){const list=sorted(scenes[b.id].npcs).filter(waiting),n=amount(list),set=v=>area('/scenes/'+b.id+'/npcs').update(Object.fromEntries(list.map(([id])=>[id+'/go',v])));
  save(n+(n===1?' NPC na fila':' NPCs na fila')+' do Fantasy Grounds.',async()=>{const at='/scenes/'+b.id+'/npcs/';await set(store.stamp);
   // Desfazer so tira da fila o que o Fantasy Grounds ainda nao criou.
   return async()=>{const made=(await area(at).once('value')).val()||{};await area(at).update(Object.fromEntries(list.filter(([id])=>made[id]&&!made[id].made).map(([id])=>[id+'/go',null])))}})}
};
function build(){
 root=document.createElement('section');root.id='mestrePanel';root.hidden=true;root.setAttribute('role','tabpanel');root.setAttribute('aria-labelledby','tabMestre');$m('navalPanel').after(root);crewGrid=typeof ForjaMestreGrid!=='undefined'?ForjaMestreGrid.create(root):null;if(crewGrid)addEventListener('resize',()=>crewGrid.resize());dlg=document.createElement('dialog');dlg.id='mestreJanela';dlg.setAttribute('aria-labelledby','mestreJanelaTitulo');
 libDlg=document.createElement('dialog');libDlg.id='mestreLiberacoesDialog';libDlg.setAttribute('aria-labelledby','mestreLiberacoesTitulo');
 const note=document.createElement('div');note.id='mestreAviso';note.hidden=true;note.setAttribute('role','status');note.innerHTML='<span></span><button data-ms="desfazer">Desfazer</button>';document.body.append(dlg,libDlg,note);
 const click=e=>{const b=e.target.closest('[data-ms]');if(b&&!b.disabled&&allowed())ACT[b.dataset.ms]({...b.dataset})};for(const x of [root,dlg,libDlg,note])x.addEventListener('click',click);
 dlg.addEventListener('submit',e=>{const fd=new FormData(e.target),f=accept;if(e.submitter?.value!=='ok')return;const text=f.check?.(fd);if(text){e.preventDefault();e.target.querySelector('[role=alert]').innerHTML=text;return}setTimeout(()=>f.done(fd))});
 root.addEventListener('change',e=>{const id=e.target.dataset.ck;if(!id)return;e.target.checked?skip.delete(id):skip.add(id);draw()});
 root.addEventListener('input',e=>{const id=e.target.dataset.nota;if(!id)return;notes[id]=e.target.value;clearTimeout(timers[id]);timers[id]=setTimeout(()=>sendNote(id),NOTE_WAIT)});
 root.addEventListener('focusout',e=>{if(e.target.dataset.nota)sendNote(e.target.dataset.nota)});
 addEventListener('pagehide',()=>{for(const id of Object.keys(notes))sendNote(id)});
}
function detach(){clearProfiles();for(const id of Object.keys(notes))sendNote(id);for(const f of stops.splice(0))f();store=null;sheets={};scenes=combatScene=null;fg=null;initSlot=null;initKey='';notice='';clockOffset=0;clearInterval(queueTimer);queueTimer=null;refused=busy=false;history=[];notes={};skip.clear();collapsedScenes.clear();last='';open='';crewGrid?.clear();if(dlg?.open)dlg.close();if(libDlg?.open)libDlg.close();if(root)root.innerHTML='';const n=$m('mestreAviso');if(n)n.hidden=true}
function watch(path,f,bad=()=>{}){const ref=store.db.ref(path),g=s=>{f(s.val());draw();tickQueue()};ref.on('value',g,bad);stops.push(()=>ref.off('value',g))}
return {
 init(ctx){({model:M,escape:esc,activate:go}=ctx);build();tabButton=document.createElement('button');Object.assign(tabButton,{id:'tabMestre',textContent:'Mestre',hidden:true,onclick:()=>go('mestre')});tabButton.setAttribute('role','tab');tabButton.setAttribute('aria-controls','mestrePanel');tabButton.setAttribute('aria-selected','false');$m('tabNavios').after(tabButton)},
 // Chamado a cada novidade da mesa. Devolve se esta conta pode usar o painel.
 attach(next,connected){
  const can=next?.mode==='firebase'&&ForjaAccess.isAdmin();if(!root)return can;
  if(!can){if(store)detach()}else if(next!==store){if(store)detach();store=next;
   watch('forjaNaval/master/'+store.id+'/scenes',v=>{scenes=v||{};refused=false},()=>{refused=true;draw()});watch('forjaNaval/master/'+store.id+'/ponte',v=>fg=v?'on':'off',()=>{fg='denied';draw()});
   watch('forjaNaval/rooms/'+store.id+'/scene',v=>combatScene=v,()=>{combatScene=null;draw()});watch('.info/serverTimeOffset',v=>{clockOffset=Number.isFinite(v)?v:0})}
  tabButton.hidden=!can;if(!can)return false;
  const was=online;online=connected;if(online&&!was)for(const id of Object.keys(notes))sendNote(id);
  for(const uid of Object.keys(players()))if(!(uid in sheets)){sheets[uid]=null;watch('forjaNaval/sheets/'+store.id+'/'+uid+'/fields',v=>sheets[uid]=v?{fields:v}:null)}
  draw();tickQueue();return true;
 },
 allowed,show(on){shown=on;if(!root)return;root.hidden=!on;tabButton.setAttribute('aria-selected',String(on));if(on){last='';draw()}else {clearProfiles();$m('mestreAviso').hidden=true};tickQueue()}
};
})();
